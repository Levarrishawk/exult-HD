// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_CONTROLS_H
#define EXULT_HD_CONTROLS_H

#include "hd_glyphs.h"
#include "ibuf8.h"

// Exult sizes its own buttons around the translated caption. Draw a
// walnut edge and a brass bevel at that size, before painting the label.
// Keep the indexed underpainting intact for Classic and palette remaps.
namespace Hd_controls {
	enum class Surface { panel, raised, pressed };

	inline void bevel(Image_buffer8* dst, int x, int y, int w, int h, Surface style) {
		const auto* scope = Hd_glyphs::Scope::active;
		if (!scope || !scope->button_font || scope->target != dst || w < 7 || h < 6 || w > 1024 || h > 1024) {
			return;
		}
		const bool panel = style == Surface::panel;
		const bool down = style == Surface::pressed;
		// One row of logical cells, with a fixed-width moulding and a
		// repeating grain in the middle. No full-size temporary surface.
		Hd_frame row{};
		row.width = w;
		row.height = 1;
		row.cells.resize(w);
		row.samples.resize(w);
		for (auto& c : row.cells) {
			c.valid = true;
		}
		const auto ink = [](int r, int g, int b, int shade) {
			return hd_color(140, std::clamp(r + shade, 0, 255), std::clamp(g + shade, 0, 255),
							std::clamp(b + shade * 2 / 3, 0, 255));
		};
		constexpr int side = Hd_samples::side;
		for (int j = 0; j < h; ++j) {
			for (int i = 0; i < w; ++i) {
				if (i >= 19 && i < w - 3) {
					row.samples[i] = row.samples[i - 16];
					continue;
				}
				for (int k = 0; k < side * side; ++k) {
					const int u = i * side + k % side, v = j * side + k / side;
					const int a = std::min(u, v), b = std::min(w * side - 1 - u, h * side - 1 - v);
					const int edge = std::min(a, b);
					const bool lit = (a < b) != down;
					const int grain = (u * 17 + v * 37 + (v * v + (u >> 3)) * 7) % 13 - 6;
					const int light = grain + 16 - 32 * v / (h * side);
					auto& c = row.samples[i].pixels[k];
					if (edge < 5) {
						c = ink(31, 16, 10, grain);
					} else if (edge < 8) {
						c = lit ? ink(245, 198, 116, grain) : ink(98, 51, 24, grain);
					} else if (edge < 14) {
						c = lit ? ink(178, 118, 62, 4 * (14 - edge) + grain) : ink(64, 32, 17, grain);
					} else if (panel) {
						c = ink(99, 52, 26, light + (v % 21 < 3 ? -8 : 0));
					} else {
						const int shade = light - (down ? 24 : 0) - std::max(0, 19 - edge) * 5;
						c = ink(190, 137, 78, shade);
					}
				}
			}
			dst->paint_detail(x, y + j, row);
		}
	}
}    // namespace Hd_controls
#endif
