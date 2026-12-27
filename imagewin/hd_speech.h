/*
 * Optional HD speech lettering. The indexed font remains responsible
 * for layout, word wrapping, keyword hit areas and the Classic surface.
 */
#ifndef EXULT_HD_SPEECH_H
#define EXULT_HD_SPEECH_H

#include "hd_map.h"

#include <array>
#include <cstdint>
#include <cstring>
#include <iomanip>
#include <istream>
#include <memory>
#include <string>
#include <vector>

namespace Hd_speech {
	enum class Style { ordinary, guardian, none };
	inline Style speaker(bool large, int face, bool serpent = false) {
		// SI uses the red typeface for full-screen serpent visions.
		const bool red = serpent ? ((face >= 293 && face <= 295) || face == 300) : face == 277;
		return !large ? Style::ordinary : red ? Style::guardian : Style::none;
	}

	class Scope {
		Style previous;
	public:
		inline static thread_local Style active = Style::none;
		explicit Scope(Style style) : previous(active) {
			active = style;
		}
		~Scope() {
			active = previous;
		}
	};

	struct Glyph {
		std::uint32_t hash, alternate;
		int advance, left, top, width, height;
		std::vector<unsigned char> bitmap;

		int pixel(int i) const {
			return (bitmap[i / 2] >> (i % 2 ? 0 : 4)) & 15;
		}
	};
	struct Face {
		std::array<Hd_ink, 16> ink;
		std::array<Glyph, 128> glyphs;
	};
	using Book = std::array<Face, 2>;
	inline std::unique_ptr<Book> book;

	inline bool blank_slot(int ch) {
		return ch >= 32 && ch < 128 && std::strchr("#%*+/<=>[\\]^_{|}~", ch);
	}

	// A usecode marker can be attached to the last word of a line.
	// Only skip a verified empty placeholder. A mod may draw a real
	// character in the same slot, or reserve extra space there.
	template<class Frame>
	bool blank_marker(int ch, const Frame* frame) {
		return blank_slot(ch) && frame && frame->is_rle() && frame->get_size() >= 2
			   && frame->get_width() == 1 && frame->is_empty();
	}

	// A partial or incompatible sheet must never mix two styles in one line.
	// Keep the nibble-packed glyphs resident and expand only visible lines.
	inline std::size_t read(std::istream& input, std::size_t available, bool serpent = false) {
		book.reset();
		std::string token;
		std::size_t used = sizeof(Book);
		if (used > available || !(input >> std::setw(32) >> token)
			|| token != (serpent ? "exult-si-speech-4x-v1" : "exult-bg-speech-4x-v1")) {
			return 0;
		}
		auto pending = std::make_unique<Book>();
		for (auto& face : *pending) {
			face.ink[0] = 255;
			for (int i = 1; i <= 15; ++i) {
				unsigned int rgb;
				if (!(input >> rgb) || !rgb || rgb > 0xffffff) {
					return 0;
				}
				face.ink[i] = Hd_map::lettering(rgb);
			}
		}
		while (input >> std::setw(8) >> token && token != "end") {
			int ch;
			if ((token != "0" && token != "7") || !(input >> ch) || ch < 32 || ch > 127) {
				return 0;
			}
			auto& g = (*pending)[token == "7"].glyphs[ch];
			if (g.advance || !(input >> g.hash >> g.alternate >> g.advance
								>> g.left >> g.top >> g.width >> g.height >> std::setw(32769) >> token)
				|| g.advance < 1 || g.advance > 192 || g.left < -64 || g.left > 64 || g.top < -144 || g.top > 32
				|| g.width < 0 || g.width > 192 || g.height < 0 || g.height > 160) {
				return 0;
			}
			if (ch == ' ') {
				if (g.width || g.height || token != "-") {
					return 0;
				}
				continue;
			}
			const std::size_t n = g.width * g.height;
			used += (n + 1) / 2;
			if (!n || n != token.size() || used > available) {
				return 0;
			}
			g.bitmap.resize((n + 1) / 2);
			for (std::size_t i = 0; i < n; ++i) {
				const char c = token[i];
				if (c >= '0' && c <= '9') {
					g.bitmap[i / 2] |= (c - '0') << (i % 2 ? 0 : 4);
				} else if (c >= 'a' && c <= 'f') {
					g.bitmap[i / 2] |= (c - 'a' + 10) << (i % 2 ? 0 : 4);
				} else {
					return 0;
				}
			}
		}
		if (!input || token != "end" || input >> token) {
			return 0;
		}
		for (const auto& face : *pending) {
			for (int ch = 32; ch <= 127; ++ch) {
				if (!face.glyphs[ch].advance && !blank_slot(ch)) {
					return 0;
				}
			}
		}
		book = std::move(pending);
		return used;
	}
}

#endif
