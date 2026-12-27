// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_EXULT_ROLLS_H
#define EXULT_HD_EXULT_ROLLS_H

#include "hd_pack.h"
#include "imagewin.h"

#include <array>

// The ornament and the soft black fades sit in front of the scrolling text.
// Use a scene layer so palette fades, scaling and renderer resets match the
// launcher. Its lifetime ends before the menu is repainted, even on a skip.
class Hd_roll_border {
	Image_window* window = nullptr;
	int handle = -1;

public:
	Hd_roll_border() = default;
	Hd_roll_border(const Hd_roll_border&) = delete;
	Hd_roll_border& operator=(const Hd_roll_border&) = delete;
	~Hd_roll_border() {
		if (handle >= 0) {
			window->destroy_layer(handle);
		}
	}

	void show(Image_window& win, int w, int h, const std::string& path) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
		constexpr int width = 1440, height = 900, k = Hd_samples::side;
		png_image png{};
		png.version = PNG_IMAGE_VERSION;
		if (!png_image_begin_read_from_file(&png, path.c_str()) || png.width != width || png.height != height) {
			png_image_free(&png);
			return;
		}
		png.format = PNG_FORMAT_RGBA;
		std::vector<unsigned char> pixels(PNG_IMAGE_SIZE(png));
		const bool ok = png_image_finish_read(&png, nullptr, pixels.data(), 0, nullptr);
		png_image_free(&png);
		if (!ok) {
			return;
		}

		window = &win;
		handle = win.create_layer("launcher scroll border", w, h, 255, 0, (1 << 19) + 1);
		if (handle < 0) {
			return;
		}
		win.layer_set_ui_kind(handle, Image_window::UiLayerFullScreenScene);
		// Partial coverage in the frame is always black. Leave slot 15
		// for the scene white point, 0 for solid black and 255 for clear.
		std::array<uint32, 256> ramp{};
		for (unsigned i = 1; i < 255; ++i) {
			if (i != 15) {
				ramp[i] = i << 24;
			}
		}
		win.layer_set_index_argb(handle, ramp.data());
		auto* dst = static_cast<Image_buffer8*>(win.get_layer_ibuf(handle));
		dst->enable_detail();
		Hd_frame row{w, 1, 0, 0, std::vector<Hd_cell>(w)};
		row.samples.resize(w);
		for (auto& cell : row.cells) {
			cell.valid = true;
		}
		for (int y = 0; y < h; ++y) {
			for (int v = 0; v < k; ++v) {
				const int sy = (y * k + v) * height / (h * k);
				for (int u = 0; u < w * k; ++u) {
					const int sx = u * width / (w * k);
					const auto* p = &pixels[(sy * width + sx) * 4];
					const int a = p[3];
					row.samples[u / k].pixels[v * k + u % k]
							= a == 255 ? hd_color(0, p[0], p[1], p[2]) : a == 0 ? 255 : a == 15 ? 16 : a;
				}
			}
			dst->paint_detail(0, y, row);
		}
		win.layer_set_dirty(handle);
		win.layer_set_visible(handle, true);
#else
		(void)win; (void)w; (void)h; (void)path;
#endif
	}
};

#endif
