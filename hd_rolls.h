// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_ROLLS_H
#define EXULT_HD_ROLLS_H

#include "font.h"
#include "hd_pack.h"
#include <array>

// The scene is black and each line occupies its own band. Lay the new type
// over the original font after Exult has interpreted the alignment commands.
// Keep no text or modified font frames in the shared game resources.
class Hd_rolls {
	static constexpr int k = Hd_samples::side, cell = 88, height = 72, pitch = 16 * cell;
	using Widths = std::array<int, 96>;
	Widths advance{}, bold{}, italic{};
	std::vector<unsigned char> coverage;
	std::array<std::unique_ptr<Hd_frame>, 5> plates;
	bool credits = false;
	bool serpent = false;
	bool launcher = false;
	Hd_frame strip{};

	static bool matches(Font& font, int code, std::uint32_t hash) {
		auto* glyph = font.get_glyph(static_cast<unsigned char>(code));
		if (!glyph || !glyph->is_rle() || !glyph->get_data()) {
			return false;
		}
		std::uint32_t actual = 2166136261u;
		for (int i = 0; i < glyph->get_size(); ++i) {
			actual = (actual ^ glyph->get_data()[i]) * 16777619u;
		}
		return actual == hash;
	}

public:
	bool active() const {
		return !coverage.empty() || std::any_of(plates.begin(), plates.end(), [](const auto& p) { return bool(p); });
	}

	void load_launcher(const std::string& dir, Font& font, Shape& pictures, bool with_pictures) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
		std::ifstream input(dir + "/rolls.txt");
		std::string header;
		if (!(input >> header) || header != "exult-rolls-4x-v1" || font.get_text_height() != height / k) {
			return;
		}
		credits = with_pictures;
		for (const auto& line : Hd_pack::read_rows(input)) {
			std::istringstream row(line);
			std::string kind;
			int n;
			std::uint32_t hash;
			if (!(row >> kind >> n)) {
				continue;
			}
			if (kind == "glyph" && n >= 32 && n <= 126) {
				int a, b, i;
				if (!(row >> a >> b >> i >> std::hex >> hash) || std::min({a, b, i}) < 4 || std::max({a, b, i}) > cell) {
					return;
				}
				if (!matches(font, n, hash)) {
					return;
				}
				advance[n - 32] = a;
				bold[n - 32] = b;
				italic[n - 32] = i;
			}
		}
		if (std::count(advance.begin(), advance.end(), 0) != 1) {
			return;
		}
		png_image png{};
		png.version = PNG_IMAGE_VERSION;
		if (png_image_begin_read_from_file(&png, (dir + "/type.png").c_str()) && png.width == pitch && png.height == height * 18) {
			png.format = PNG_FORMAT_GRAY;
			coverage.resize(PNG_IMAGE_SIZE(png));
			if (!png_image_finish_read(&png, nullptr, coverage.data(), 0, nullptr)) {
				coverage.clear();
			}
		}
		png_image_free(&png);
		if (coverage.empty()) {
			return;
		}
		launcher = true;
		if (credits && pictures.get_num_frames() > 0) {
			auto* frame = pictures.get_frame(0);
			if (frame && frame->get_xleft() == 0 && frame->get_yabove() == 0) {
				Hd_pack::Budget budget("2");
				auto plate = Hd_pack::load_frame(dir + "/badge.png", *frame, 0x51091370u, 1, 2, budget, true);
				if (plate && Hd_pack::load_color(dir + "/color/badge.png", *plate)) {
					plates[0] = std::move(plate);
				}
			}
		}
		std::cout << "HD: Exult " << (credits ? "credits" : "quotes") << ", 3 typefaces"
				  << (plates[0] ? ", badge" : "") << "." << std::endl;
#else
		(void)dir; (void)font; (void)pictures; (void)with_pictures;
#endif
	}

	void load(const std::string& dir, Font& font, Shape& pictures, bool with_pictures, bool builtin,
			  Hd_pack::Game edition = Hd_pack::Game::black_gate) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
		std::ifstream input(dir + "/rolls.txt");
		if (!Hd_pack::read_header(input, edition, "rolls")) {
			return;
		}
		serpent = edition == Hd_pack::Game::serpent_isle;
		credits = with_pictures;
		Hd_pack::Budget budget("26");
		for (const auto& line : Hd_pack::read_rows(input)) {
			std::istringstream row(line);
			std::string kind;
			int n;
			if (!(row >> kind >> n)) {
				continue;
			}
			if (kind == "glyph" && n >= 32 && n <= 127) {
				int width;
				std::uint32_t exult, game;
				if (!(row >> width >> std::hex >> exult >> game) || width < 4 || width > cell) {
					continue;
				}
				const int code = n == 127 ? (builtin ? 141 : 2) : n;
				if (matches(font, code, builtin ? exult : game)) {
					advance[n - 32] = width;
				}
			} else if (kind == "plate" && credits && n >= 0 && n < 5 && (serpent ? n < 4 : n != 2)
					   && n < pictures.get_num_frames() && !plates[n]) {
				int left, above;
				std::uint32_t hash;
				auto* frame = pictures.get_frame(n);
				if (!(row >> left >> above >> std::hex >> hash) || !frame || frame->get_xleft() != left || frame->get_yabove() != above) {
					continue;
				}
				const auto file = "roll20_" + std::to_string(n) + ".png";
				auto art = Hd_pack::load_frame(dir + "/" + file, *frame, hash, 1, 2, budget, true);
				if (art && Hd_pack::load_color(dir + "/color/" + file, *art)) {
					plates[n] = std::move(art);
				}
			}
		}
		png_image png{};
		png.version = PNG_IMAGE_VERSION;
		if (font.get_text_height() == height / k && png_image_begin_read_from_file(&png, (dir + "/rolltype.png").c_str())
			&& png.width == pitch && png.height == height * 6) {
			png.format = PNG_FORMAT_GRAY;
			coverage.resize(pitch * height * 6);
			if (!png_image_finish_read(&png, nullptr, coverage.data(), 0, nullptr)
				|| std::none_of(advance.begin(), advance.end(), [](int w) { return w > 0; })) {
				coverage.clear();
			}
		}
		png_image_free(&png);
		std::cout << "HD: " << (credits ? "credits" : "quotes") << ", "
				  << std::count_if(plates.begin(), plates.end(), [](const auto& p) { return bool(p); }) << " plates, "
				  << (coverage.empty() ? 0 : std::count_if(advance.begin(), advance.end(), [](int w) { return w > 0; }))
				  << " glyphs." << std::endl;
#else
		(void)dir;
		(void)font;
		(void)pictures;
		(void)with_pictures;
		(void)builtin;
		(void)edition;
#endif
	}

	void picture(Image_buffer8& dst, int n, int x, int y) const {
		if (n >= 0 && n < 5 && plates[n]) {
			dst.paint_detail(x, y, *plates[n]);
		}
	}

	// Credit entries follow a blank line or a picture. The closing group
	// lists several names on separate lines joined with commas.
	bool starts_entry(const std::vector<std::string>& lines, int index) const {
		if (!launcher) {
			return false;
		}
		while (index && !lines[index - 1].empty() && lines[index - 1].back() == ',') {
			--index;
		}
		return !index || lines[index - 1].empty() || lines[index - 1].rfind("\\P", 0) == 0;
	}

	void text(Image_buffer8& dst, std::string_view s, int x, int y, int align, int center, int old_width, bool first = false) {
		if (coverage.empty() || s.empty() || s.size() > 256 || old_width > 640 || y + height / k <= 0
			|| y >= int(dst.get_height())) {
			return;
		}
		// The English credits end with the original #2 copyright escape.
		// Keep Exult's parser and its indexed surface untouched.
		if (!launcher && credits && s == (serpent ? "2 MCMXCIII" : "2 MCMXCII")) {
			s = serpent ? "\177 MCMXCIII" : "\177 MCMXCII";
		}
		bool capitals = true;
		for (unsigned char c : s) {
			if (c < 32 || c > 127 || !advance[c - 32]) {
				return; // A patched or untranslated line stays entirely Classic.
			}
			capitals &= c < 'a' || c > 'z';
		}
		const bool heading = launcher && capitals && first && align == 0;
		const bool speaker = launcher && !credits && align == 1;
		const bool name = launcher && credits && first && align == 0 && s.front() >= 'A' && s.front() <= 'Z';
		const int face = speaker ? 2 : (name || heading) ? 1 : 0;
		const auto& widths = speaker ? italic : face ? bold : advance;
		const int tracking = heading ? 9 : 0;
		int length = 0;
		for (unsigned char c : s) {
			length += widths[c - 32] + tracking;
		}
		const bool accent = credits ? (align == 1 || (align == 0 && capitals)) : (s.front() == '-' || capitals);
		// Anchor both columns independently. Fit exceptionally wide lines
		// between the original margins without wrapping or changing timing.
		const int margin = launcher ? center * 5 / 6 : 154;
		const int limit = align == 0 ? 2 * margin : align == -2 ? 300 : margin;
		const int extent = std::min(length, limit * k);
		const int start = align == 0 ? center * k - extent / 2 : align == -1 ? center * k - extent : x * k;
		const int pad = launcher ? 2 : 0;
		const int left = std::max(0, std::min(x, start / k - pad));
		const int right = std::min(2 * center, std::max(x + old_width, (start + extent + k - 1) / k + pad));
		if (left >= right) {
			return;
		}
		strip.width = right - left;
		strip.height = height / k;
		Hd_cell ink{};
		ink.valid = true;
		strip.cells.assign(strip.width * strip.height, ink);
		strip.samples.assign(strip.cells.size(), Hd_samples{});
		int offset = 0;
		for (unsigned char c : s) {
			const int glyph = c - 32;
			const int a = offset * extent / length;
			offset += widths[glyph] + tracking;
			const int b = offset * extent / length;
			if (c == ' ') {
				continue;
			}
			// The launcher atlas centers the entire ink box on the advance,
			// keeping italic overhangs. The game atlas is packed flush left.
			const int span = launcher ? cell * extent / length : b - a;
			const int origin = launcher ? (a + b - span) / 2 : a;
			const int source = launcher ? cell : widths[glyph];
			for (int v = 0; v < height; ++v) {
				const auto* mask = coverage.data() + ((face * 6 + glyph / 16) * height + v) * pitch + (glyph % 16) * cell;
				const int shade = std::min(v, 53);
				int r = accent ? 230 - shade : 151 - shade;
				int g = accent ? 244 - shade * 2 / 3 : 191 - shade;
				int blue = accent ? 255 : 255 - shade / 3;
				if (launcher) {
					const int t = std::abs(shade - 19);
					r = face ? 255 - t / 2 : 228 - t;
					g = face ? 232 - t * 3 / 2 : 242 - t * 3 / 4;
					blue = face ? 170 - t * 2 : 255;
				}
				for (int u = 0; u < span; ++u) {
					const int px = start + origin + u - left * k;
					if (px < 0 || px >= strip.width * k) {
						continue;
					}
					const int alpha = mask[u * source / span];
					if (alpha) {
						auto& pixel = strip.samples[(v / k) * strip.width + px / k].pixels[(v % k) * k + px % k];
						pixel = std::max(pixel, hd_color(132, r * alpha / 255, g * alpha / 255, blue * alpha / 255));
					}
				}
			}
		}
		dst.paint_detail(left, y, strip);
	}
};

#endif
