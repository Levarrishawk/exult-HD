// SPDX-License-Identifier: GPL-2.0-or-later
// Local game movies. Decode in process, using Exult's SDL window.
#include "intro_movie.h"

#include "Audio.h"
#include "Configuration.h"
#include "exceptions.h"
#include "files/utils.h"
#include "game.h"
#include "gamewin.h"

#include <SDL3/SDL.h>
#include <windows.h>
#include <mfapi.h>
#include <mfidl.h>
#include <mfreadwrite.h>
#include <wrl/client.h>

#include <algorithm>
#include <filesystem>
#include <iostream>
#include <memory>
#include <string>

namespace {
	using Microsoft::WRL::ComPtr;
	using Texture = std::unique_ptr<SDL_Texture, decltype(&SDL_DestroyTexture)>;
	using Stream  = std::unique_ptr<SDL_AudioStream, decltype(&SDL_DestroyAudioStream)>;

	const char* movie_label() {
		return GAME_SI ? "SI movie" : "BG movie";
	}

	// Windows N installations can lack Media Foundation altogether. Loading it
	// on demand keeps Exult usable without a codec installation.
	struct Media {
		HRESULT com      = CoInitializeEx(nullptr, COINIT_MULTITHREADED);
		HMODULE platform = LoadLibraryExW(L"mfplat.dll", nullptr, LOAD_LIBRARY_SEARCH_SYSTEM32);
		HMODULE reader   = LoadLibraryExW(L"mfreadwrite.dll", nullptr, LOAD_LIBRARY_SEARCH_SYSTEM32);

		template <typename T>
		static T symbol(HMODULE dll, const char* name) {
			return dll ? reinterpret_cast<T>(reinterpret_cast<void (*)()>(GetProcAddress(dll, name))) : nullptr;
		}

		decltype(&MFStartup)                   startup = symbol<decltype(startup)>(platform, "MFStartup");
		decltype(&MFShutdown)                  shutdown = symbol<decltype(shutdown)>(platform, "MFShutdown");
		decltype(&MFCreateMediaType)           new_type = symbol<decltype(new_type)>(platform, "MFCreateMediaType");
		decltype(&MFCreateSourceReaderFromURL) open     = symbol<decltype(open)>(reader, "MFCreateSourceReaderFromURL");
		bool started = false;

		bool start() {
			started = (SUCCEEDED(com) || com == RPC_E_CHANGED_MODE) && startup && shutdown && new_type && open
					  && SUCCEEDED(startup(MF_VERSION, MFSTARTUP_LITE));
			return started;
		}

		~Media() {
			if (started) {
				shutdown();
			}
			if (reader) {
				FreeLibrary(reader);
			}
			if (platform) {
				FreeLibrary(platform);
			}
			if (SUCCEEDED(com)) {
				CoUninitialize();
			}
		}
	};

	constexpr DWORD video_id = MF_SOURCE_READER_FIRST_VIDEO_STREAM;
	constexpr DWORD audio_id = MF_SOURCE_READER_FIRST_AUDIO_STREAM;

	bool configure(Media& media, IMFSourceReader* source, DWORD id, REFGUID major, REFGUID subtype, IMFMediaType** format) {
		ComPtr<IMFMediaType> request;
		return SUCCEEDED(media.new_type(&request)) && SUCCEEDED(request->SetGUID(MF_MT_MAJOR_TYPE, major))
			   && SUCCEEDED(request->SetGUID(MF_MT_SUBTYPE, subtype)) && SUCCEEDED(source->SetStreamSelection(id, TRUE))
			   && SUCCEEDED(source->SetCurrentMediaType(id, nullptr, request.Get()))
			   && SUCCEEDED(source->GetCurrentMediaType(id, format));
	}

	// SDL owns the renderer. Leave its presentation mode, target and clear
	// colour exactly as the menu expects, including on a skip or exception.
	struct Display {
		SDL_Renderer*                   renderer;
		SDL_Texture*                    target;
		int                             width = 0, height = 0;
		SDL_RendererLogicalPresentation mode = SDL_LOGICAL_PRESENTATION_DISABLED;
		SDL_Color                       colour{};

		explicit Display(SDL_Renderer* r) : renderer(r), target(SDL_GetRenderTarget(r)) {
			SDL_SetRenderTarget(renderer, nullptr);
			SDL_GetRenderLogicalPresentation(renderer, &width, &height, &mode);
			SDL_GetRenderDrawColor(renderer, &colour.r, &colour.g, &colour.b, &colour.a);
			SDL_SetRenderDrawColor(renderer, 0, 0, 0, 255);
		}

		~Display() {
			SDL_SetRenderLogicalPresentation(renderer, width, height, mode);
			SDL_SetRenderDrawColor(renderer, colour.r, colour.g, colour.b, colour.a);
			SDL_SetRenderTarget(renderer, target);
		}
	};

	bool skip_requested() {
		SDL_Event event;
		while (SDL_PollEvent(&event)) {
			switch (event.type) {
			case SDL_EVENT_QUIT:
			case SDL_EVENT_WINDOW_CLOSE_REQUESTED:
				throw quit_exception();
			case SDL_EVENT_KEY_DOWN:
				if (!event.key.repeat && (event.key.key == SDLK_ESCAPE || event.key.key == SDLK_SPACE
										  || event.key.key == SDLK_RETURN || event.key.key == SDLK_KP_ENTER)) {
					return true;
				}
				break;
			case SDL_EVENT_MOUSE_BUTTON_UP:
				if (event.button.button == SDL_BUTTON_LEFT || event.button.button == SDL_BUTTON_RIGHT) {
					return true;
				}
				break;
			case SDL_EVENT_GAMEPAD_BUTTON_DOWN:
			case SDL_EVENT_FINGER_UP:
				return true;
			default:
				break;
			}
		}
		return false;
	}

	// Lock only while copying. SDL retains its own audio and texture data.
	struct Sample {
		ComPtr<IMFMediaBuffer> buffer;
		BYTE*                  data = nullptr;
		DWORD                  bytes = 0;
		bool                   format_changed = false;

		bool lock(IMFSample* sample) {
			return SUCCEEDED(sample->ConvertToContiguousBuffer(&buffer))
				   && SUCCEEDED(buffer->Lock(&data, nullptr, &bytes));
		}
		~Sample() {
			if (data) {
				buffer->Unlock();
			}
		}
	};

	bool read_sample(IMFSourceReader* source, DWORD id, Sample& sample, LONGLONG& pts) {
		for (;;) {
			DWORD             flags = 0;
			ComPtr<IMFSample> next;
			const HRESULT     result = source->ReadSample(id, 0, nullptr, &flags, &pts, &next);
			if (FAILED(result) || (flags & MF_SOURCE_READERF_ERROR)) {
				return false;
			}
			sample.format_changed |= (flags & MF_SOURCE_READERF_CURRENTMEDIATYPECHANGED) != 0;
			if (next) {
				return sample.lock(next.Get());
			}
			if (flags & MF_SOURCE_READERF_ENDOFSTREAM) {
				return true;
			}
		}
	}

	struct Soundtrack {
		Stream stream{nullptr, SDL_DestroyAudioStream};
		int    rate = 0;
		bool   done = false;
		Sint64 submitted = 0;

		bool init(Media& media, IMFSourceReader* source) {
			ComPtr<IMFMediaType> format;
			UINT32               freq, channels, bits;
			if (!configure(media, source, audio_id, MFMediaType_Audio, MFAudioFormat_PCM, &format)
				|| FAILED(format->GetUINT32(MF_MT_AUDIO_SAMPLES_PER_SECOND, &freq))
				|| FAILED(format->GetUINT32(MF_MT_AUDIO_NUM_CHANNELS, &channels))
				|| FAILED(format->GetUINT32(MF_MT_AUDIO_BITS_PER_SAMPLE, &bits))
				|| channels != 2 || bits != 16 || freq < 8000 || freq > 192000) {
				return false;
			}
			rate = static_cast<int>(freq) * 4;
			const SDL_AudioSpec spec{SDL_AUDIO_S16, 2, static_cast<int>(freq)};
			stream.reset(SDL_OpenAudioDeviceStream(SDL_AUDIO_DEVICE_DEFAULT_PLAYBACK, &spec, nullptr, nullptr));
			return stream != nullptr;
		}

		bool fill(IMFSourceReader* source) {
			while (stream && !done && SDL_GetAudioStreamQueued(stream.get()) < rate / 3) {
				LONGLONG stamp;
				Sample   sample;
				if (!read_sample(source, audio_id, sample, stamp) || sample.format_changed) {
					return false;
				}
				if (!sample.data) {
					done = true;
					return SDL_FlushAudioStream(stream.get());
				}
				if (!SDL_PutAudioStreamData(stream.get(), sample.data, static_cast<int>(sample.bytes))) {
					return false;
				}
				submitted += sample.bytes;
			}
			return true;
		}
	};

	Texture video_texture(SDL_Renderer* renderer, int width, int height) {
		const SDL_PropertiesID props = SDL_CreateProperties();
		SDL_SetNumberProperty(props, SDL_PROP_TEXTURE_CREATE_WIDTH_NUMBER, width);
		SDL_SetNumberProperty(props, SDL_PROP_TEXTURE_CREATE_HEIGHT_NUMBER, height);
		SDL_SetNumberProperty(props, SDL_PROP_TEXTURE_CREATE_ACCESS_NUMBER, SDL_TEXTUREACCESS_STREAMING);
		SDL_SetNumberProperty(props, SDL_PROP_TEXTURE_CREATE_FORMAT_NUMBER, SDL_PIXELFORMAT_NV12);
		SDL_SetNumberProperty(props, SDL_PROP_TEXTURE_CREATE_COLORSPACE_NUMBER, SDL_COLORSPACE_BT709_LIMITED);
		Texture result(SDL_CreateTextureWithProperties(renderer, props), SDL_DestroyTexture);
		SDL_DestroyProperties(props);
		return result;
	}

	Movie_result run(Media& media, IMFSourceReader* source, SDL_Renderer* renderer, bool sound) {
		ComPtr<IMFMediaType> video;
		UINT64               size;
		if (FAILED(source->SetStreamSelection(MF_SOURCE_READER_ALL_STREAMS, FALSE))
			|| !configure(media, source, video_id, MFMediaType_Video, MFVideoFormat_NV12, &video)
			|| FAILED(video->GetUINT64(MF_MT_FRAME_SIZE, &size))) {
			return Movie_result::unavailable;
		}
		const int w = static_cast<int>(size >> 32), h = static_cast<int>(size & 0xffffffff);
		if (w <= 0 || h <= 0 || w > 8192 || h > 8192 || (w & 1) || (h & 1)) {
			return Movie_result::unavailable;
		}
		auto       texture = video_texture(renderer, w, h);
		Soundtrack audio;
		if (!texture || (sound && !audio.init(media, source))) {
			return Movie_result::unavailable;
		}
		Display display(renderer);
		if (!SDL_SetRenderLogicalPresentation(renderer, w, h, SDL_LOGICAL_PRESENTATION_LETTERBOX)) {
			return Movie_result::unavailable;
		}

		int    stride = w, rows = h;
		Sint64 start = 0;
		int    shown = 0, dropped = 0;
		for (;;) {
			if (skip_requested()) {
				std::cout << movie_label() << " skipped after " << shown << " frames" << std::endl;
				return Movie_result::skipped;
			}
			if (!audio.fill(source)) {
				return Movie_result::unavailable;
			}
			Sample   frame;
			LONGLONG pts = 0;
			if (!read_sample(source, video_id, frame, pts)) {
				return Movie_result::unavailable;
			}
			if (!frame.data) {
				std::cout << movie_label() << " finished: " << shown << " frames shown, " << dropped << " dropped" << std::endl;
				return shown ? Movie_result::finished : Movie_result::unavailable;
			}
			// The H.264 decoder can announce a padded surface with its first
			// frame (1088 rows for 1080 visible). UV starts after the padding.
			if (!shown || frame.format_changed) {
				ComPtr<IMFMediaType> current;
				UINT64               actual;
				UINT32               pitch;
				GUID                 subtype;
				if (FAILED(source->GetCurrentMediaType(video_id, &current))
					|| FAILED(current->GetGUID(MF_MT_SUBTYPE, &subtype)) || subtype != MFVideoFormat_NV12
					|| FAILED(current->GetUINT64(MF_MT_FRAME_SIZE, &actual))) {
					return Movie_result::unavailable;
				}
				const int columns = static_cast<int>(actual >> 32);
				rows              = static_cast<int>(actual & 0xffffffff);
				stride = SUCCEEDED(current->GetUINT32(MF_MT_DEFAULT_STRIDE, &pitch)) ? static_cast<int>(pitch) : columns;
				if (columns < w || columns > w + 64 || rows < h || rows > h + 64 || stride < columns || stride > 16384) {
					return Movie_result::unavailable;
				}
			}
			const auto luma = static_cast<DWORD>(stride * rows);
			if (frame.bytes < luma + luma / 2) {
				return Movie_result::unavailable;
			}
			// Use the monotonic clock between device callbacks and correct for
			// drift or underruns using the amount of PCM actually consumed.
			const auto ticks = static_cast<Sint64>(SDL_GetTicksNS());
			if (shown && audio.stream && !audio.done) {
				const Sint64 played = audio.submitted - SDL_GetAudioStreamQueued(audio.stream.get());
				const Sint64 drift  = ticks - start - played * 1000000000 / audio.rate;
				if (std::abs(drift) > 35000000) {
					start += drift;
				}
			}
			const Sint64 due = shown ? start + pts * 100 : ticks;
			if (shown && due < ticks - 40000000) {
				++dropped;
				continue;
			}
			if (!SDL_UpdateNVTexture(texture.get(), nullptr, frame.data, stride, frame.data + luma, stride)
				|| !SDL_RenderClear(renderer) || !SDL_RenderTexture(renderer, texture.get(), nullptr, nullptr)) {
				return Movie_result::unavailable;
			}
			for (;;) {
				const Sint64 wait = due - static_cast<Sint64>(SDL_GetTicksNS());
				if (wait <= 0) {
					break;
				}
				if (skip_requested()) {
					std::cout << movie_label() << " skipped after " << shown << " frames" << std::endl;
					return Movie_result::skipped;
				}
				SDL_DelayNS(std::min<Sint64>(wait, 8000000));
			}
			if (!SDL_RenderPresent(renderer)) {
				return Movie_result::unavailable;
			}
			// The first GPU upload can also compile a colour conversion shader.
			// Start both clocks only once that cost is behind us.
			if (!shown) {
				std::cout << movie_label() << ": " << w << "x" << h << (sound ? " with audio" : " muted") << std::endl;
				start = static_cast<Sint64>(SDL_GetTicksNS());
				if (audio.stream && !SDL_ResumeAudioStreamDevice(audio.stream.get())) {
					return Movie_result::unavailable;
				}
			}
			++shown;
		}
	}
}    // namespace

Movie_result play_game_movie(Game_movie movie, Game_window* gwin, Audio* audio) {
	const bool si_intro = GAME_SI && !GAME_SIB && movie == Game_movie::intro;
	if ((!GAME_BG && !si_intro) || !Game::get_modtitle().empty()) {
		return Movie_result::unavailable;
	}
	const char* key = movie == Game_movie::intro ? "intro_movie" : "endgame_movie";
	std::string setting;
	config->value("config/disk/game/" + Game::get_gametitle() + "/" + key, setting, "");
	if (setting.empty()) {
		return Movie_result::unavailable;
	}
	const auto      filename = get_system_path(setting);
	auto*           window = gwin->get_win()->get_screen_window();
	const auto      path = std::filesystem::u8path(filename);
	std::error_code error;
	if (window && std::filesystem::is_regular_file(path, error)) {
		SDL_Renderer*           renderer = SDL_GetRenderer(window);
		Media                   media;
		ComPtr<IMFSourceReader> source;
		const auto              absolute = std::filesystem::absolute(path, error);
		if (!error && renderer && media.start() && SUCCEEDED(media.open(absolute.c_str(), nullptr, &source))) {
			const auto result = run(media, source.Get(), renderer, audio->is_audio_enabled());
			if (result != Movie_result::unavailable) {
				gwin->clear_screen(true);
				if (movie == Game_movie::intro) {
					audio->cancel_streams();
				}
				return result;
			}
		}
	}
	std::cerr << "Unable to play " << movie_label() << " '" << filename << "', using the original sequence." << std::endl;
	return Movie_result::unavailable;
}
