// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_EXULT_MENU_H
#define EXULT_HD_EXULT_MENU_H

#include "data/exult_flx.h"
#include "font.h"
#include "hd_pack.h"

#include <array>

// The launcher precedes game selection. Its artwork belongs to exult.flx,
// independently of which (if any) of the games has a gameplay pack.
class Hd_exult_menu {
	std::vector<Shape_frame*> attached;

public:
	Hd_exult_menu(const Hd_exult_menu&) = delete;
	Hd_exult_menu& operator=(const Hd_exult_menu&) = delete;

	Hd_exult_menu(const std::string& dir, Vga_file& file, Shape_frame* pointer, std::array<Font*, 4> fonts) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
		std::ifstream input(dir + "/launcher.txt");
		std::string header;
		if (!(input >> header) || header != "exult-launcher-4x-v1") {
			return;
		}
		Hd_pack::Budget budget("48");
		for (const auto& line : Hd_pack::read_rows(input)) {
			std::istringstream row(line);
			std::string kind;
			int id, n, left, above;
			std::uint32_t hash;
			if (!(row >> kind >> id >> n >> left >> above >> std::hex >> hash) || n < 0) {
				continue;
			}
			Shape_frame* shape = nullptr;
			const bool logo = kind == "logo" && id == EXULT_FLX_EXULT_LOGO_SHP;
			if ((logo || (kind == "sound" && id == EXULT_FLX_SFX_ICON_SHP)) && n < 2
					&& id < file.get_num_shapes() && n < file.get_num_frames(id)) {
				shape = file.get_shape(id, n);
			} else if (kind == "arrow" && id == EXULT_FLX_POINTERS_SHP && n == 0) {
				shape = pointer;
			} else if (kind == "glyph" && id >= 18 && id <= 21 && n >= 33 && n <= 126 && fonts[id - 18]) {
				shape = fonts[id - 18]->get_glyph(static_cast<unsigned char>(n));
			}
			if (!shape || !shape->is_rle() || shape->get_detail() || shape->get_xleft() != left || shape->get_yabove() != above) {
				continue;
			}
			const auto name = kind + std::to_string(id) + "_" + std::to_string(n) + ".png";
			auto art = Hd_pack::load_frame(dir + "/" + name, *shape, hash, 1, 2, budget, logo);
			if (art && Hd_pack::load_color(dir + "/color/" + name, *art)) {
				art->sampled_opacity = true;
				attached.push_back(shape);
				shape->set_detail(std::move(art));
			}
		}
		std::cout << "HD: " << attached.size() << " launcher frames, " << budget.used << " bytes." << std::endl;
#else
		(void)dir; (void)file; (void)pointer; (void)fonts;
#endif
	}

	~Hd_exult_menu() {
		for (auto* shape : attached) {
			shape->set_detail(nullptr);
		}
	}

	// Keep the build string live. Reuse the loaded letters at a smaller
	// scale on the black footer without changing the indexed text below.
	static void paint_version(Image_buffer8* dst, Font& font, int right, int bottom, const char* version) {
		const int w = font.get_text_width(version), h = font.get_text_height();
		const int x = right - w, y = bottom - h - 5;
		font.draw_text(dst, x, y, version);
		if (w < 24 || h != 9) {
			return;
		}
		constexpr int s = Hd_samples::side, k = 5;
		Hd_frame strip{w, h, 0, 0, std::vector<Hd_cell>(w * h)};
		strip.samples.resize(w * h);
		for (auto& cell : strip.cells) {
			cell.valid = true;
		}
		int pen = (s - k) * w - 8 * s;
		for (const char* p = version; *p; ++p) {
			const auto* shape = font.get_glyph(static_cast<unsigned char>(*p));
			const auto* glyph = shape ? shape->get_detail() : nullptr;
			if (!glyph || glyph->samples.empty() || glyph->height != h || pen + k * glyph->width > s * w) {
				return;
			}
			for (int v = 0; v < h * k; ++v) {
				for (int u = 0; u < glyph->width * k; ++u) {
					const int sx = (u * s + s / 2) / k, sy = (v * s + s / 2) / k;
					const auto ink = glyph->samples[sy / s * glyph->width + sx / s].pixels[sy % s * s + sx % s];
					if (ink > 255) {
						const int dx = pen + u, dy = (s - k) * h / 2 + v;
						auto& sample = strip.samples[dy / s * w + dx / s].pixels[dy % s * s + dx % s];
						sample = hd_color(0, (ink >> 24) * 2 / 3, (ink >> 16 & 255) * 2 / 3, (ink >> 8 & 255) * 2 / 3);
					}
				}
			}
			pen += k * (glyph->width + 1);
		}
		dst->paint_detail(x, y, strip);
	}
};

#endif
