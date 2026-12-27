// SPDX-License-Identifier: GPL-2.0-or-later
#pragma once
#include "hd.h"

// Resolve maps and dialogue portraits through the UI palette, including its gamma and fade.
// The usecode marker is an indexed overlay. Its fill clears the sampled
// flag, so those cells must always come from the current layer pixels.
namespace Hd_map {
	// hd_color never assigns a nonzero RGB value to transparent slot
	// 255. Use that combination for UI lettering with its own light.
	constexpr Hd_ink lettering(std::uint32_t rgb) {
		return (rgb << 8) | 255u;
	}

	// A "lit" dialogue portrait emits its own light. Only the Guardian
	// uses this material. Keep his red font and the painted samples warm
	// under moonlight, without changing any of the four live alpha inks.
	inline int apparition_light(Hd_plane& plane, const unsigned char* src, int width, int height, int pitch,
								std::uint32_t* palette) {
		const auto gray = palette[118];
		const int blue = gray & 255, red = (gray >> 16) & 255;
		const int light = std::clamp((blue - red - 30) * 2, 0, 210);
		if (!light) {
			return 0;
		}
		for (int y = 0; y < height; ++y, src += pitch) {
			const auto* cells = plane.at(src);
			for (int x = 0; x < width; ++x) {
				if (!cells[x].sampled || !cells[x].glow) {
					continue;
				}
				// Original BG font 7, light to dark. This palette is local
				// to the texture upload, never written to the game palette.
				constexpr std::uint32_t reds[]{0xdf1428, 0xc20c1c, 0xa60814, 0x8a040c, 0x6d0004, 0x510000, 0x350000};
				for (int i = 0; i < 7; ++i) {
					auto& ink = palette[23 + i];
					for (int shift : {0, 8, 16}) {
						const auto c = (((ink >> shift) & 255) * (255 - light) + ((reds[i] >> shift) & 255) * light) / 255;
						ink = (ink & ~(255u << shift)) | (c << shift);
					}
				}
				return light;
			}
		}
		return 0;
	}

	inline void render(Hd_plane& plane, const unsigned char* src, int width, int height, int pitch,
					   const std::uint32_t* argb, std::uint32_t* dst, int stride, bool preserve_text = false, int light = 0,
					   bool menu = false) {
		constexpr int k = Hd_cell::scale, s = Hd_samples::side;
		static_assert(s == k * 2);
		Hd_lighting::Color palette[256];
		for (int j = 0; j < 256; ++j) {
			palette[j] = {static_cast<unsigned char>(argb[j] >> 16), static_cast<unsigned char>(argb[j] >> 8),
						  static_cast<unsigned char>(argb[j])};
		}
		Hd_lighting lighting(palette);
		const int white_point = std::max({palette[15].r, palette[15].g, palette[15].b});
		if (menu) {
			// Slots 118-133 are blue in INTROPAL. Both versions of the
			// menu palette fade their white point at slot 15 to black.
			const auto white = palette[15];
			lighting.monochrome = false;
			lighting.moonlight = 0;
			for (int i = 0; i < 256; ++i) {
				const auto fade = [i](int c) { return static_cast<unsigned char>((i * c + 127) / 255); };
				lighting.curve[i] = {fade(white.r), fade(white.g), fade(white.b)};
			}
		}
		if (light && !lighting.monochrome) {
			for (int i = 0; i < 256; ++i) {
				auto& c = lighting.curve[i];
				const auto lit = [=](int v) { return static_cast<unsigned char>((v * (255 - light) + i * light) / 255); };
				c = {lit(c.r), lit(c.g), lit(c.b)};
			}
			lighting.moonlight = lighting.moonlight * (255 - light) / 255;
		}
		for (int y = 0; y < height; ++y, src += pitch) {
			const auto* cells   = plane.at(src);
			const auto* samples = plane.samples_at(src);
			for (int v = 0; v < k; ++v, dst += stride) {
				for (int x = 0; x < width; ++x) {
					auto* out = dst + k * x;
					if (!samples || !cells[x].sampled) {
						if (!preserve_text) {
							std::fill_n(out, k, argb[src[x]]);
						}
						continue;
					}
					const auto* p = samples[x].pixels.data() + 2 * v * s;
					for (int u = 0; u < k; ++u, p += 2) {
						unsigned r = 0, g = 0, b = 0, alpha = 0;
						for (const auto index : {0, 1, s, s + 1}) {
							const auto ink = p[index];
							const auto a   = ink < 256 ? argb[ink] >> 24 : 255u;
							auto c = lighting.resolve(ink, palette);
							if (ink > 255 && (ink & 255) == 255 && !lighting.monochrome) {
								// Keep the gold and vermilion readable in moonlight,
								// following the UI white point through a fade.
								const auto channel = [=](int shift) {
									return static_cast<unsigned char>((((ink >> shift) & 255) * white_point + 127) / 255);
								};
								c = {channel(24), channel(16), channel(8)};
							}
							r += a * c.r;
							g += a * c.g;
							b += a * c.b;
							alpha += a;
						}
						out[u] = alpha ? (((alpha + 2) / 4) << 24) | ((r / alpha) << 16) | ((g / alpha) << 8)
											 | (b / alpha)
									   : 0;
					}
				}
			}
		}
	}
}    // namespace Hd_map
