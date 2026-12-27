// SPDX-License-Identifier: GPL-2.0-or-later
// Optional HD plasma. The indexed plasma continues to run
// underneath so a missing plate or a renderer change needs no recovery.
#ifndef EXULT_HD_LOADING_H
#define EXULT_HD_LOADING_H

#include <SDL3/SDL.h>
#ifdef HAVE_PNG_H
#	include <png.h>
#endif

#include <algorithm>
#include <array>
#include <cstddef>
#include <memory>
#include <string>
#include <vector>

namespace Hd_loading {
// Atlas coordinates are shared with tools/hd/import-loading.mjs.
class Screen {
	static constexpr int width = 1280, height = 800, controls = 400;
	using Texture = std::unique_ptr<SDL_Texture, decltype(&SDL_DestroyTexture)>;
	SDL_Renderer* renderer;
	const int start, range;
	Texture plasma{nullptr, SDL_DestroyTexture}, art{nullptr, SDL_DestroyTexture};
	std::vector<Uint16> field;
	std::array<SDL_Color, 65536> lut{};
	std::size_t done = 0, total = 0;

	// BG cycles 80 reds, SI cycles 96 blues. Interpolate around the cycle
	// (including the wrap) so sharp palette changes don't cause banding.
	bool paint_plasma(const SDL_Color* colors) {
		for (int i = 0; i < 256; ++i) {
			const int step = i * range / 256;
			const int sub = (i * range) % 256;
			auto channel = [&](Uint8 SDL_Color::*c) {
				auto at = [&](int d) { return colors[(step + d + range) % range].*c; };
				const int a = at(-2) + 2 * at(-1) + 3 * at(0) + 2 * at(1) + at(2);
				const int b = at(-1) + 2 * at(0) + 3 * at(1) + 2 * at(2) + at(3);
				return (a * (256 - sub) + b * sub) / 9;
			};
			const int r = channel(&SDL_Color::r), g = channel(&SDL_Color::g), b = channel(&SDL_Color::b);
			// Brightness 192 is unity. Keep the interpolated colors in
			// fixed point (8 fractional bits) until the final lookup.
			for (int j = 0; j < 256; ++j) {
				const auto ink = [j](int v) { return static_cast<Uint8>(std::min(255, (v * j + 24576) / 49152)); };
				lut[i * 256 + j] = {ink(r), ink(g), ink(b), 255};
			}
		}
		void* data = nullptr;
		int pitch = 0;
		if (!SDL_LockTexture(plasma.get(), nullptr, &data, &pitch)) {
			return false;
		}
		auto* row = static_cast<Uint8*>(data);
		auto pixel = field.begin();
		for (int y = 0; y < height; ++y, row += pitch) {
			auto* out = reinterpret_cast<SDL_Color*>(row);
			for (int x = 0; x < width; ++x) {
				out[x] = lut[*pixel++];
			}
		}
		SDL_UnlockTexture(plasma.get());
		return SDL_RenderTexture(renderer, plasma.get(), nullptr, nullptr);
	}

public:
	Screen(SDL_Renderer* target, int first, int count) : renderer(target), start(first), range(count) {}

	bool load(const std::string& file) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
		png_image png{};
		png.version = PNG_IMAGE_VERSION;
		if (!renderer || !png_image_begin_read_from_file(&png, file.c_str())
				|| png.width != width || png.height != height + controls || png.format != PNG_FORMAT_RGBA) {
			png_image_free(&png);
			return false;
		}
		std::vector<Uint8> rgba(PNG_IMAGE_SIZE(png));
		if (!png_image_finish_read(&png, nullptr, rgba.data(), 0, nullptr)) {
			png_image_free(&png);
			return false;
		}
		field.resize(width * height);
		for (std::size_t i = 0; i < field.size(); ++i) {
			field[i] = static_cast<Uint16>((rgba[4 * i] << 8) | rgba[4 * i + 1]);
		}
		plasma.reset(SDL_CreateTexture(renderer, SDL_PIXELFORMAT_RGBA32, SDL_TEXTUREACCESS_STREAMING, width, height));
		art.reset(SDL_CreateTexture(renderer, SDL_PIXELFORMAT_RGBA32, SDL_TEXTUREACCESS_STATIC, width, controls));
		return plasma && art && SDL_UpdateTexture(art.get(), nullptr, rgba.data() + width * height * 4, width * 4)
			   && SDL_SetTextureScaleMode(plasma.get(), SDL_SCALEMODE_LINEAR)
			   && SDL_SetTextureScaleMode(art.get(), SDL_SCALEMODE_LINEAR)
			   && SDL_SetTextureBlendMode(plasma.get(), SDL_BLENDMODE_NONE)
			   && SDL_SetTextureBlendMode(art.get(), SDL_BLENDMODE_BLEND);
#else
		(void)file;
		return false;
#endif
	}

	bool owns(SDL_Renderer* target) const {
		return renderer == target;
	}

	void update(std::size_t count, std::size_t size) {
		done = std::min(count, size);
		total = size;
	}

	bool present(int display_width, int display_height, const SDL_Color* colors) {
		if (!SDL_RenderClear(renderer) || !paint_plasma(colors + start)) {
			return false;
		}
		// Save restores can use the plasma without an HD pack read.
		if (!total) {
			return SDL_RenderPresent(renderer);
		}
		// Match the original panel's position. Use a noncycling gold
		// entry to follow the same fade as the plasma and the Classic UI.
		const Uint8 fade = colors[251].r;
		if (!SDL_SetTextureColorMod(art.get(), fade, fade, fade)) {
			return false;
		}
		const auto w = static_cast<float>(display_width), h = static_cast<float>(display_height);
		const float unit = w <= 480 ? std::min(w / 1240, h / 800) : std::min(w / 1390, h / 1000);
		const float left = w * .5f - 600 * unit, top = h * (2.f / 3) - 110 * unit;
		auto part = [&](SDL_FRect src, float x, float y) {
			const SDL_FRect dst{left + x * unit, top + y * unit, src.w * unit, src.h * unit};
			return SDL_RenderTexture(renderer, art.get(), &src, &dst);
		};
		if (!part({0, 0, 1200, 220}, 0, 0)) {
			return false;
		}
		const auto percent = static_cast<unsigned int>(100ULL * done / total);
		const auto digits = std::to_string(percent) + "%";
		float x = 852 - 26 * static_cast<float>(digits.size());
		for (char ch : digits) {
			const float glyph = 44.f * (ch == '%' ? 10 : ch - '0');
			if (!part({glyph, 230, 44, 76}, x + (ch == '%' ? 5 : 0), 20)) {
				return false;
			}
			x += 26;
		}
		const float fill = static_cast<float>(952.0 * static_cast<double>(done) / static_cast<double>(total));
		if (fill > 0 && (!part({0, 320, fill, 24}, 124, 121) || !part({1000, 300, 80, 64}, 84 + fill, 101))) {
			return false;
		}
		return SDL_RenderPresent(renderer);
	}
};

// Like the pack, the loading picture belongs to the active game. Drop it
// before the first world frame, or earlier if its renderer goes away.
inline std::unique_ptr<Screen> current;

inline void release(SDL_Renderer* renderer) {
	if (current && current->owns(renderer)) {
		current.reset();
	}
}
}    // namespace Hd_loading
#endif
