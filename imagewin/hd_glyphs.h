// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_GLYPHS_H
#define EXULT_HD_GLYPHS_H

#include "hd.h"

#include <istream>
#include <map>
#include <string>
#include <utility>

class Image_buffer8;
class Font;

// One byte per horizontal row of eight samples. Keep the atlas packed,
// expanding only the current letter. The original RLE still paints into
// the logical layer, with the font's own advance, baseline and clipping.
class Hd_glyphs {
public:
	enum class Style { inventory, spell, page, wood, stone, brass };

private:
	struct Glyph {
		std::uint32_t hash;
		int width;
		std::vector<std::uint8_t> rows;
	};
	std::map<int, Glyph> letters;
	int height = 8;
	Style style = Style::inventory;

public:
	int cell_height() const {
		return height;
	}
	int baseline() const {
		if (style == Style::wood) {
			return 19;
		}
		return height == 14 ? 13 : height - 2;
	}
	std::size_t read(std::istream& input, std::size_t available, Style face = Style::inventory) {
		letters.clear();
		style = face;
		switch (style) {
		case Style::inventory: height = 8; break;
		case Style::page:
		case Style::spell: height = 6; break;
		case Style::wood: height = 22; break;
		case Style::stone:
		case Style::brass: height = 14; break;
		}
		const std::size_t rows = 8 * height;
		std::size_t bytes = 0;
		int ch, w;
		std::uint32_t hash;
		std::string hex;
		while (input >> std::dec >> ch >> w >> std::hex >> hash >> hex) {
			if (ch < 33 || ch > 126 || w < 1 || w > (height > 8 ? 24 : 9) || hex.size() != 2 * rows * w
				|| hex.find_first_not_of("0123456789abcdef") != std::string::npos || letters.count(ch)) {
				continue;
			}
			if (bytes + rows * w > available) {
				break;
			}
			Glyph glyph{hash, w, {}};
			glyph.rows.reserve(rows * w);
			const auto digit = [](char c) { return c <= '9' ? c - '0' : c - 'a' + 10; };
			for (std::size_t i = 0; i < hex.size(); i += 2) {
				glyph.rows.push_back(digit(hex[i]) * 16 + digit(hex[i + 1]));
			}
			bytes += glyph.rows.size();
			letters.emplace(ch, std::move(glyph));
		}
		return bytes;
	}

	bool expand(int ch, int width, const unsigned char* data, int len, Hd_frame& out, bool parchment = false) const {
		const auto it = letters.find(ch);
		if (it == letters.end() || it->second.width != width) {
			return false;
		}
		std::uint32_t hash = 2166136261u;
		for (int i = 0; i < len; ++i) {
			hash = (hash ^ data[i]) * 16777619u;
		}
		if (hash != it->second.hash) {
			return false;
		}
		out.width = width;
		out.height = height;
		out.left   = 0;
		// The next 16-pixel spell button is painted after this quantity.
		// Keep the lining figures above its top edge. This shifts only the
		// HD samples, preserving the original font baseline in Classic.
		const bool quantity = style == Style::spell && ch >= '0' && ch <= '9';
		out.above = baseline() + (quantity ? 3 : 0);
		out.cells.resize(height * width);
		out.samples.resize(height * width);
		// A sign drawn on a scroll uses the wood font, in ordinary ink.
		// On hard surfaces a thin lower lip catches the light beneath the cut.
		Hd_ink ink = 0, lip = 255;
		if (parchment || style == Style::page) {
			ink = hd_color(0, 43, 24, 17);
		} else if (style == Style::wood) {
			// Pale ochre in the cuts stays legible under the night palette.
			ink = hd_color(119, 242, 202, 140);
			lip = hd_color(0, 27, 12, 5);
		} else if (style == Style::stone) {
			ink = hd_color(132, 34, 32, 29);
			lip = hd_color(118, 223, 218, 199);
		} else if (style == Style::brass) {
			ink = hd_color(0, 70, 34, 8);
			lip = hd_color(15, 255, 239, 150);
		}
		const auto marked = [&](int x, int y) {
			return x >= 0 && y >= 0 && (it->second.rows[y * width + x / 8] & (128 >> (x % 8)));
		};
		for (int i = 0; i < height * width; ++i) {
			out.cells[i].valid = true;
			for (int k = 0; k < 64; ++k) {
				const int x = i % width * 8 + k % 8, y = i / width * 8 + k / 8;
				out.samples[i].pixels[k] = marked(x, y) ? ink : lip != 255 && marked(x - 2, y - 3) ? lip : 255;
			}
		}
		return true;
	}

	// Limit overrides to the selected font while painting one matched gump. Other
	// instances of the font, including dialogs, remain untouched.
	struct Scope {
		inline static thread_local const Scope* active = nullptr;
		const Scope* previous = active;
		const Font* font;
		Image_buffer8* target;
		const Hd_glyphs& atlas;
		bool parchment;
		// Modal buttons use a separately loaded copy of the small black
		// font. Its glyphs must pass the same size and fingerprint checks.
		const Font* button_font = nullptr;
		const Font* caption_font = nullptr;
		const Hd_glyphs* captions = nullptr;
		Scope(const Scope&) = delete;
		Scope(const Font* f, Image_buffer8* dst, const Hd_glyphs& a, bool paper = false)
				: font(f), target(dst), atlas(a), parchment(paper) {
			active = this;
		}
		~Scope() {
			active = previous;
		}
	};
};
#endif
