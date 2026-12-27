// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_TEXT_H
#define EXULT_HD_TEXT_H

#include <algorithm>
#include <cstdint>

// Reconstruct the strokes of the game's bitmap lettering at 4x, after
// layout and palette remapping. Each 2x2 corner is evaluated against its
// horizontal, vertical and diagonal neighbours. Keep thin stems intact,
// round isolated corners and carry a slanted stroke across a pixel boundary.
namespace Hd_text {
	using Color = std::uint32_t;
	constexpr int scale = 4;

	inline int coverage(bool center, bool across, bool along, bool diagonal, int i, int j) {
		const int x = 3 - 2 * i, y = 3 - 2 * j;
		int area = center * (8 - x) * (8 - y) + across * x * (8 - y) + along * y * (8 - x) + diagonal * x * y;
		// Bridge diagonals without widening parallel stems or closing counters.
		if (center == diagonal && across == along && center != across) {
			area += 9;
		}
		return std::clamp(14 * (area - 21), 0, 255);
	}

	// Pick out the lit upper edge of the gilt dialogue font. Derive both
	// shades from the live palette so a dimmed window stays dim.
	inline Color edge(Color c, int dir) {
		const int r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
		if (r < 32 || r < b || g < b) {
			return c;
		}
		if (dir < 0) {
			return (c & 0xff000000u) | (std::min(255, r + r / 6) << 16) | (std::min(255, g + g / 6) << 8)
				   | std::min(255, b + g / 2);
		}
		return (c & 0xff000000u) | ((r * 9 / 10) << 16) | ((g * 3 / 4) << 8) | (b * 3 / 4);
	}

	inline Color blend(Color ink, Color paper, int weight) {
		if (!weight || ink == paper) {
			return paper;
		}
		if (weight == 255) {
			return ink;
		}
		const unsigned a = (ink >> 24) * weight;
		const unsigned b = (paper >> 24) * (255 - weight);
		if (!a && !b) {
			return 0;
		}
		Color result = ((a + b + 127) / 255) << 24;
		for (int shift : {0, 8, 16}) {
			result |= ((((ink >> shift) & 255) * a + ((paper >> shift) & 255) * b) / (a + b)) << shift;
		}
		return result;
	}

	inline void render(const unsigned char* src, const unsigned char* mask, int width, int height, int pitch,
					   const Color* palette, Color* dst, int stride, Color clear) {
		// 0 = surrounding artwork, 1 = outline, 2 = letter. A black glyph
		// in the small book/stats fonts is itself ink, never an outline.
		// The tiny book font uses two gray indices to hint curved corners.
		// Rebuild those joins from the adjacent strokes instead of enlarging
		// the gray dots. Remapped text is tagged separately by Font.
		const auto hint = [&](int p) { return mask[p] == 3 && (src[p] == 154 || src[p] == 156); };
		const auto kind = [&](int p) { return !mask[p] || hint(p) ? 0 : mask[p] == 2 && !src[p] ? 1 : 2; };
		for (int y = 0; y < height; ++y) {
			for (int x = 0; x < width; ++x) {
				const int p = y * pitch + x;
				const bool corner = hint(p);
				const Color color = corner ? blend(palette[0], palette[src[p]], 108) : palette[src[p]];
				Color* block = dst + scale * (y * stride + x);
				if (!mask[p] && !((x && mask[p - 1]) || (x + 1 < width && mask[p + 1]))) {
					for (int j = 0; j < scale; ++j) {
						std::fill_n(block + j * stride, scale, color);
					}
					continue;
				}
				const int c = kind(p);
				for (int dy : {-1, 1}) {
					for (int dx : {-1, 1}) {
						const bool col = x + dx >= 0 && x + dx < width;
						const bool row = y + dy >= 0 && y + dy < height;
						const int h = col ? kind(p + dx) : 0;
						const int v = row ? kind(p + dy * pitch) : 0;
						const int d = row && col ? kind(p + dx + dy * pitch) : 0;
						const Color ink = c == 2 ? color : h == 2 ? palette[src[p + dx]]
												: v == 2 ? palette[src[p + dy * pitch]] : color;
						const Color paper = !c ? color : mask[p] == 2 ? palette[0] :
								col && !h ? palette[src[p + dx]] : row && !v ? palette[src[p + dy * pitch]] : clear;
						for (int j = 0; j < 2; ++j) {
							for (int i = 0; i < 2; ++i) {
								int amount = coverage(c == 2, h == 2, v == 2, d == 2, i, j);
								if (corner && (h == 2 || v == 2)) {
									amount = std::max(amount, (h == 2 ? 87 - 55 * i : 0) + (v == 2 ? 87 - 55 * j : 0));
								}
								const Color face = c == 2 && mask[p] == 2 && !j && v != 2 ? edge(ink, dy) : ink;
								Color pixel = blend(face, paper, amount);
								if (c == 1) {
									// Fade the heavy VGA shadow toward its outer contour.
									int alpha = coverage(c, h, v, d, i, j);
									if (h != 2 && v != 2 && d != 2 && !amount) {
										alpha = alpha * (h && v ? 214 : 150) / 255;
									}
									pixel = blend(pixel, clear, alpha);
								} else if (!c && h == 1 && v == 1) {
									pixel = blend(palette[0], color, coverage(false, true, true, d, i, j));
								}
								block[(dy < 0 ? j : 3 - j) * stride + (dx < 0 ? i : 3 - i)] = pixel;
							}
						}
					}
				}
			}
		}
	}
}    // namespace Hd_text
#endif
