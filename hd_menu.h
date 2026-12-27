// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_MENU_H
#define EXULT_HD_MENU_H

#include "hd_pack.h"
#include "font.h"

// The original menu owns its own pointer, fonts and faces, before the
// gameplay archives are loaded. Bind only to those specific frame objects.
// Release all attached samples on normal exit, menu cancellation or unwind.
namespace Hd_menu {
	class Bindings {
		std::vector<Shape_frame*> attached;

	public:
		Bindings() = default;
		Bindings(const Bindings&) = delete;
		Bindings& operator=(const Bindings&) = delete;
		~Bindings() {
			for (auto* shape : attached) {
				shape->set_detail(nullptr);
			}
		}

		// SI's six full-size Avatar choices and name font need just over 9 MiB.
		void load(const std::string& dir, Vga_file& file, Shape_frame* pointer, Font* font = nullptr,
				  Hd_pack::Game edition = Hd_pack::Game::black_gate) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
			if (dir.empty()) {
				return;
			}
			const bool creation = font != nullptr;
			const bool si = edition == Hd_pack::Game::serpent_isle;
			Hd_pack::Budget budget(creation ? (si ? "10" : "8") : "24");
			auto bind = [&](const char* archive) {
				std::ifstream input(dir + "/" + archive + ".txt");
				if (!Hd_pack::read_header(input, edition, archive)) {
					return;
				}
				const bool faces = std::string_view(archive) == "faces";
				for (const auto& line : Hd_pack::read_rows(input)) {
					std::istringstream row(line);
					std::string kind = "face";
					int id, n, left, above;
					std::uint32_t hash;
					if ((!faces && !(row >> kind)) || !(row >> id >> n >> left >> above >> std::hex >> hash) || n < 0) {
						continue;
					}
					Shape_frame* shape = nullptr;
					if (faces) {
						if (si ? !(id == 0 && n < 6) : !((id == 0 && n < 2) || (id == 5000 && n < 6))) {
							continue;
						}
					} else if (creation) {
						if ((kind != "letter" && kind != "glyph") || id != 0 || n < 33 || n > 126) {
							continue;
						}
						shape = font->get_glyph(static_cast<unsigned char>(n));
					} else if (kind == "arrow" && id == 19 && n == 0) {
						shape = pointer;
					} else if (kind != "menu" || !((id == 2 && n == 0) || (id >= 4 && id <= 8 && n < 2)
												 || (id >= (si ? 12 : 10) && id <= 12 && n < 2)
												 || ((id == 17 || id == 18 || (si && id == 25)) && n < 2))) {
						continue;
					}
					if (faces || (!creation && kind == "menu")) {
						if (id < 0 || id >= file.get_num_shapes() || n >= file.get_num_frames(id)) {
							continue;
						}
						shape = file.get_shape(id, n);
					}
					if (!shape || !shape->is_rle() || shape->get_detail() || shape->get_xleft() != left || shape->get_yabove() != above) {
						continue;
					}
					const auto name = kind + std::to_string(id) + "_" + std::to_string(n) + ".png";
					auto art = Hd_pack::load_frame(dir + "/" + name, *shape, hash, 1, 2, budget, kind == "menu" && id == 2);
					if (art && Hd_pack::load_color(dir + "/color/" + name, *art)) {
						// Palette remapping still runs on the original indexed surface.
						art->sampled_opacity = !faces;
						attached.push_back(shape);
						shape->set_detail(std::move(art));
					}
				}
			};
			bind("menu");
			if (creation) {
				bind("faces");
			}
			std::cout << "HD: " << attached.size() << (creation ? " creation" : " menu") << " frames, "
					  << budget.used << " bytes." << std::endl;
#else
			(void)dir; (void)file; (void)pointer; (void)font;
			(void)edition;
#endif
		}
	};
}
#endif
