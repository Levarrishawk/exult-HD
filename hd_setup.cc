// SPDX-License-Identifier: GPL-2.0-or-later
#ifdef HAVE_CONFIG_H
#	include <config.h>
#endif

#include "hd_setup.h"

#include "data/exult_flx.h"
#include "font.h"
#include "game.h"
#include "gamewin.h"
#include "hd_pack.h"
#include "shapeid.h"
#include "utils.h"

#include <array>
#include <iostream>
#include <map>

namespace Hd_setup {
	Session::Session(Game_window* win, Resolver resolver) : window(win), resolve(resolver) {
		load();
	}

	void Session::load() {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
		if (active || in_game) {
			return;
		}
		const auto dir = get_system_path("<DATA>/exult-menu/setup") + "/";
		std::ifstream manifest(dir + "setup.txt");
		std::string header;
		if (!(manifest >> header) || header != "exult-setup-4x-v1") {
			return;
		}
		small = fontManager.get_font("SMALL_BLACK_FONT");
		tiny  = fontManager.get_font("TINY_BLACK_FONT");
		if (!small || !tiny) {
			return;
		}

		// BG and SI have the same art for these controls, at different
		// archive indices. Validate the actual frame selected by the game.
		constexpr std::array names{"gumps/check", "gumps/yesnobox", "gumps/yesbtn", "gumps/nobtn"};
		Hd_pack::Budget budget(resolve ? "6" : "32");
		std::unique_ptr<Hd_frame> sky, ankh;
		decltype(frames) pending;
		for (const auto& line : Hd_pack::read_rows(manifest)) {
			std::istringstream row(line);
			std::string kind;
			int id, n, left, above;
			std::uint32_t hash;
			if (!(row >> kind >> id >> n >> left >> above >> std::hex >> hash) || n < 0) {
				continue;
			}
			Shape_frame* shape = nullptr;
			const bool background = kind == "sky" && id == EXULT_FLX_EXULT_LOGO_SHP && n == 0;
			const bool ornament = kind == "crest" && id == EXULT_FLX_CHECKMARK_BACKGROUND_SHP && n == 0;
			if (resolve && (background || ornament)) {
				continue;
			}
			if (kind == "glyph" && (id == 2 || id == 4) && n >= 33 && n <= 126) {
				shape = (id == 2 ? small : tiny)->get_glyph(static_cast<unsigned char>(n));
			} else {
				const bool control = kind == "control" && id >= 0 && id < int(names.size());
				const bool ui = kind == "ui" && (id == EXULT_FLX_CHECKMARK_BACKGROUND_SHP
						|| (id >= EXULT_FLX_SAV_DOWNDOWN_SHP && id <= EXULT_FLX_SAV_SLIDER_SHP)
						|| id == EXULT_FLX_SCROLL_LEFT_SHP || id == EXULT_FLX_SCROLL_RIGHT_SHP);
				if (n > 1 || !(control || background || ornament || ui)) {
					continue;
				}
				auto& file = Shape_manager::get_instance()->get_file(control ? SF_GUMPS_VGA : SF_EXULT_FLX);
				const int index = control ? game->get_shape(names[id]) : id;
				if (index >= 0 && index < file.get_num_shapes() && n < file.get_num_frames(index)) {
					shape = file.get_shape(index, n);
				}
			}
			if (!shape || !shape->is_rle() || shape->get_xleft() != left || shape->get_yabove() != above) {
				continue;
			}
			const auto name = kind + std::to_string(id) + "_" + std::to_string(n) + ".png";
			auto art = Hd_pack::load_frame(dir + name, *shape, hash, 1, 2, budget, background);
			if (!art || !Hd_pack::load_color(dir + "color/" + name, *art)) {
				continue;
			}
			if (background) {
				sky = std::move(art);
				continue;
			}
			if (ornament) {
				ankh = std::move(art);
				continue;
			}
			art->sampled_opacity = true;
			pending.emplace(shape, std::move(art));
		}
		// Original black lettering cannot sit on a dark panel. Fall back as
		// a unit if either small font or any required trim failed validation.
		constexpr int glyphs = 2 * (126 - 33 + 1);
		constexpr int controls = 7, trim = 15;
		if (pending.size() != glyphs + controls + trim) {
			return;
		}
		if (resolve) {
			if (Hd_pack::gumps.pin_menu(budget.used, resolve)) {
				pinned = budget.used;
				frames.swap(pending);
				in_game = this;
			}
			return;
		}
		if (!sky || !ankh) {
			return;
		}
		backdrop = window->create_layer("Setup", sky->width, sky->height, 255, 0, -1);
		if (auto* buf = window->get_layer_ibuf(backdrop)) {
			window->layer_set_ui_kind(backdrop, Image_window::UiLayerModalGumps);
			// There is no indexed art behind the sky. Mark this layer
			// opaque so the compositor doesn't skip it as an empty overlay.
			window->layer_set_opaque(backdrop, true);
			buf->fill8(0);
			buf->enable_detail();
			buf->paint_detail(0, 0, *sky);
			window->layer_set_dirty(backdrop);
			window->layer_set_visible(backdrop, true);
		}
		crest = window->create_layer("Setup ankh", ankh->width, ankh->height, 255, 0, 0);
		if (auto* buf = window->get_layer_ibuf(crest)) {
			window->layer_set_ui_kind(crest, Image_window::UiLayerModalGumps);
			buf->enable_detail();
			buf->paint_detail(ankh->left, ankh->above, *ankh);
			window->layer_set_dirty(crest);
		}
		frames.swap(pending);
		swap_frames();
		active = this;
		std::cout << "HD: " << frames.size() + 2 << " setup frames, " << budget.used << " bytes." << std::endl;
#endif
	}

	// The checkmark, arrows and confirmation buttons can already have
	// inventory art attached. Borrow their slots only for the draw call.
	void Session::swap_frames() noexcept {
		for (auto& [shape, art] : frames) {
			shape->swap_detail(art);
		}
	}

	Session::Paint::Paint(bool modal) : owner(modal && !active ? in_game : nullptr) {
		if (owner) {
			owner->swap_frames();
			active = owner;
		}
	}

	Session::Paint::~Paint() {
		if (owner) {
			active = nullptr;
			owner->swap_frames();
		}
	}

	Session::~Session() {
		clear();
	}

	void Session::clear() {
		if (in_game == this) {
			in_game = nullptr;
			Hd_pack::gumps.unpin_menu(pinned);
			pinned = 0;
		}
		if (active == this) {
			active = nullptr;
			swap_frames();
		}
		if (crest >= 0) {
			window->destroy_layer(crest);
			crest = -1;
		}
		if (backdrop >= 0) {
			window->destroy_layer(backdrop);
			backdrop = -1;
		}
		frames.clear();
	}

	void Session::refresh_fonts() {
		// Applying Game Display settings can replace both Font objects
		// even when the player kept the same typeface. Revalidate before
		// drawing the newly translated buttons against the dark panel.
		if (small != fontManager.get_font("SMALL_BLACK_FONT") || tiny != fontManager.get_font("TINY_BLACK_FONT")) {
			clear();
			load();
		}
	}

	void Session::place_crest(int panel_top) {
		if (crest < 0) {
			return;
		}
		const int height = window->get_win()->get_display_height();
		const int width  = window->get_win()->get_display_width();
		const int h = std::min(height / 6, panel_top * 2 / 3);
		const int w = h * 30 / 35;
		window->layer_set_visible(crest, h >= std::max(32, height / 10));
		if (h > 0) {
			window->layer_set_dest(crest, (width - w) / 2, (panel_top - h) * 2 / 3, w, h);
		}
	}

	// A fixed-width cast brass moulding around a field of blue enamel.
	// Repeat only the central grain, so short translated options and large
	// panels retain the same edge width and corner detail.
	void paint(Image_buffer8* dst, int x, int y, int w, int h, Surface surface) {
		if (!active || w < 5 || h < 4 || w > 1024 || h > 1024) {
			return;
		}
		const bool down  = surface == Surface::pressed;
		const bool panel = surface == Surface::panel;
		const bool track = surface == Surface::track;
		constexpr int s = Hd_samples::side;
		Hd_frame row{w, 1, 0, 0, std::vector<Hd_cell>(w)};
		row.samples.resize(w);
		for (auto& c : row.cells) {
			c.valid = true;
		}
		auto color = [](int r, int g, int b, int shade) {
			return hd_color(140, std::clamp(r + shade, 0, 255), std::clamp(g + shade, 0, 255), std::clamp(b + shade, 0, 255));
		};
		const int width = w * s, height = h * s;
		for (int j = 0; j < h; ++j) {
			for (int i = 0; i < w; ++i) {
				if (i >= 21 && i < w - 5) {
					row.samples[i] = row.samples[i - 16];
					continue;
				}
				for (int k = 0; k < s * s; ++k) {
					const int u = i * s + k % s, v = j * s + k / s;
					const int a = std::min(u, width - 1 - u), b = std::min(v, height - 1 - v);
					const int edge = std::min({a, b, (a + b - (panel ? 12 : 6)) * 3 / 4});
					const bool lit = ((a <= b ? u : v) < (a <= b ? width : height) / 2) != down;
					const int grain = ((u * 23 + v * 31 + (u * v >> 3)) & 7) - 3;
					const int sheen = 12 - 24 * v / height;
					auto& c = row.samples[i].pixels[k];
					if (surface == Surface::field) {
						c = color(20, 38, 68, grain + sheen / 3);
					} else if (surface == Surface::selected) {
						c = color(112, 65, 25, grain + sheen);
					} else if (surface == Surface::arrow) {
						const bool inside = v >= 5 && v < height - 4 && std::abs(2 * u - width) < width - v * 3 / 2;
						c = inside ? color(254, 217, 139, sheen) : color(27, 49, 89, grain + sheen);
					} else if (track) {
						const int mid = std::abs(v - height / 2);
						c = mid < 5 ? color(5, 8, 19, grain)
							: mid < 8 ? color(178, 128, 67, grain)
							: (u % 96 < 3 && mid < 16) ? color(109, 126, 156, grain) : color(12, 24, 46, grain);
					} else if (edge < 3) {
						c = color(4, 7, 13, 0);
					} else if (edge < 5) {
						c = lit ? color(255, 228, 151, grain) : color(155, 103, 42, grain);
					} else if (edge < (panel ? 11 : 8)) {
						c = lit ? color(186, 129, 62, grain + (8 - edge) * 9) : color(85, 48, 26, grain);
					} else if (panel) {
						const int facet = std::abs(a - 21) + std::abs(b - 21);
						if (facet <= 10) {
							c = a > b ? color(252, 216, 139, grain) : color(163, 103, 52, grain);
						} else if (edge == 15 || edge == 16) {
							c = color(167, 126, 78, grain);
						} else {
							c = color(13, 26, 48, grain + sheen / 2 - std::max(0, 24 - edge));
						}
					} else if (edge < 10) {
						c = color(6, 12, 26, grain);
					} else {
						const int glint = std::max(0, 12 - std::abs(v - 13)) * 2;
						c = down ? color(89, 54, 29, grain - sheen)
								 : color(30, 57, 103, grain + sheen + glint - std::max(0, 16 - edge) * 3);
					}
				}
			}
			dst->paint_detail(x, y + j, row);
		}
	}
}
