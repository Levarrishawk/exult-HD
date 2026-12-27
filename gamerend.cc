/*
 *  gamerend.cc - Rendering methods.
 *
 *  Copyright (C) 1998-1999  Jeffrey S. Freedman
 *  Copyright (C) 2000-2025  The Exult Team
 *
 *  This program is free software; you can redistribute it and/or modify
 *  it under the terms of the GNU General Public License as published by
 *  the Free Software Foundation; either version 2 of the License, or
 *  (at your option) any later version.
 *
 *  This program is distributed in the hope that it will be useful,
 *  but WITHOUT ANY WARRANTY; without even the implied warranty of
 *  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 *  GNU General Public License for more details.
 *
 *  You should have received a copy of the GNU General Public License
 *  along with this program; if not, write to the Free Software
 *  Foundation, Inc., 59 Temple Place - Suite 330, Boston, MA 02111-1307, USA.
 */

#ifdef HAVE_CONFIG_H
#	include <config.h>
#endif

#include "gamerend.h"

#include "Gump.h"
#include "Gump_manager.h"
#include "actors.h"
#include "cheat.h"
#include "chunks.h"
#include "drag.h"
#include "effects.h"
#include "font.h"
#include "gameclk.h"
#include "gamemap.h"
#include "gamewin.h"
#include "game.h"
#include "hd_avatars.h"
#include "hd_rain.h"
#include "hd_mist.h"
#include "hd_lightning.h"
#include "hd_world_lights.h"
#include "hd_fire.h"
#include "hd_wilderness.h"
#include "hd_water.h"
#include "hd_ice.h"
#include "hd_clouds.h"
#include "hd_interior.h"
#include "hd_cavern.h"
#include "ignore_unused_variable_warning.h"
#include "objiter.h"
#include "perf.h"

#include <algorithm>
#include <cstdio>

/*
 *  Paint just the map with given top-left-corner tile.
 */

void Game_window::paint_map_at_tile(
		int x, int y, int w, int h,    // Clip to this area.
		int toptx, int topty,
		int skip_above    // Don't display above this lift.
) {
	const int savescrolltx = scrolltx;
	const int savescrollty = scrollty;
	const int saveskip     = skip_lift;
	scrolltx               = toptx;
	scrollty               = topty;
	skip_lift              = skip_above;
	map->read_map_data();    // Gather in all objs., etc.
	win->set_clip(x, y, w, h);
	render->paint_map(0, 0, get_width(), get_height());
	win->clear_clip();
	scrolltx  = savescrolltx;
	scrollty  = savescrollty;
	skip_lift = saveskip;
}

/*
 *  Figure offsets on screen.
 */

inline int Figure_screen_offset(
		int ch,       // Chunk #
		int scroll    // Top/left tile of screen.
) {
	// Watch for wrapping.
	int t = ch * c_tiles_per_chunk - scroll;
	if (t < -c_num_tiles / 2) {
		t += c_num_tiles;
	}
	t %= c_num_tiles;
	return t * c_tilesize;
}

/*
 *  Show the outline around a chunk.
 */

inline void Paint_chunk_outline(
		Game_window* gwin,
		int          pixel,    // Pixel value to use.
		int cx, int cy,        // Chunk coords.
		int tnum,              // Terrain #.
		int xoff, int yoff     // Where chunk was painted.
) {
	gwin->get_win()->fill8(pixel, c_chunksize, 1, xoff, yoff);
	gwin->get_win()->fill8(pixel, 1, c_chunksize, xoff, yoff);
	char text[40];    // Show chunk #.
	snprintf(text, sizeof(text), "(%d,%d)T%d", cx, cy, tnum);
	Shape_manager::get_instance()->paint_text(2, text, xoff + 2, yoff + 2);
}

/*
 *  Paint tile grid.
 */

static void Paint_grid(
		Game_window*   gwin,
		Xform_palette& xform    // For transparency.
) {
	Image_window8* win = gwin->get_win();
	// Paint grid at edit height.
	const int xtiles     = gwin->get_width() / c_tilesize;
	const int ytiles     = gwin->get_height() / c_tilesize;
	const int lift       = cheat.get_edit_lift();
	const int liftpixels = lift * (c_tilesize / 2) + 1;
	for (int y = 0; y < ytiles; y++) {
		win->fill_translucent8(0, xtiles * c_tilesize, 1, -liftpixels, y * c_tilesize - liftpixels, xform);
	}
	for (int x = 0; x < xtiles; x++) {
		win->fill_translucent8(0, 1, ytiles * c_tilesize, x * c_tilesize - liftpixels, -liftpixels, xform);
	}
}

/*
 *  Highlight selected chunks.
 */

static void Paint_selected_chunks(
		Game_window*   gwin,
		Xform_palette& xform,    // For transparency.
		int start_chunkx, int start_chunky, int stop_chunkx, int stop_chunky) {
	Game_map*      map = gwin->get_map();
	Image_window8* win = gwin->get_win();
	int            cx;
	int            cy;    // Chunk #'s.
	// Paint all the flat scenery.
	for (cy = start_chunky; cy != stop_chunky; cy = INCR_CHUNK(cy)) {
		const int yoff = Figure_screen_offset(cy, gwin->get_scrollty()) - gwin->get_scrollty_lo();
		for (cx = start_chunkx; cx != stop_chunkx; cx = INCR_CHUNK(cx)) {
			Map_chunk* chunk = map->get_chunk(cx, cy);
			if (!chunk->is_selected()) {
				continue;
			}
			const int xoff = Figure_screen_offset(cx, gwin->get_scrolltx()) - gwin->get_scrolltx_lo();
			win->fill_translucent8(0, c_chunksize, c_chunksize, xoff, yoff, xform);
		}
	}
}

/*
 *  Just paint terrain.  This is for terrain_editing mode.
 */

void Game_render::paint_terrain_only(int start_chunkx, int start_chunky, int stop_chunkx, int stop_chunky) {
	Game_window*   gwin = Game_window::get_instance();
	Game_map*      map  = gwin->map;
	Shape_manager* sman = Shape_manager::get_instance();
	int            cx;
	int            cy;    // Chunk #'s.
	// Paint all the flat scenery.
	for (int pass = 1; pass <= 3; pass++) {
		for (cy = start_chunky; cy != stop_chunky; cy = INCR_CHUNK(cy)) {
			const int yoff = Figure_screen_offset(cy, gwin->scrollty) - gwin->get_scrollty_lo();
			for (cx = start_chunkx; cx != stop_chunkx; cx = INCR_CHUNK(cx)) {
				const int xoff = Figure_screen_offset(cx, gwin->scrolltx) - gwin->get_scrolltx_lo();
				if (pass < 3) {
					Map_chunk* chunk = map->get_chunk(cx, cy);
					chunk->get_terrain()->render_all(cx, cy, pass);
				}
				if (cheat.in_map_editor() && pass == 3) {
					Paint_chunk_outline(gwin, sman->get_special_pixel(HIT_PIXEL), cx, cy, map->get_terrain_num(cx, cy), xoff, yoff);
				}
			}
		}
	}
	// Paint tile grid if desired.
	if (cheat.show_tile_grid()) {
		Paint_grid(gwin, sman->get_xform(16));
	}
}

// Sample the same loaded terrain as the map painter, including smooth
// scrolling and the seam between the last and first tiles of Britannia.
static void project_weather(Game_window* gwin, int width, int height) {
	auto* win = gwin->get_win();
	const int ox = gwin->get_scrolltx() * c_tilesize + gwin->get_scrolltx_lo() + win->get_start_x();
	const int oy = gwin->get_scrollty() * c_tilesize + gwin->get_scrollty_lo() + win->get_start_y();
	hd_cavern.begin(width, height, ox, oy);
	if (gwin->is_in_dungeon()) {
		hd_water.begin(width, height, ox, oy, 0, false);
		hd_clouds.reset();
		hd_rain.reset();
		hd_mist.reset();
		hd_lightning.reset();
		return;
	}
	const auto* clock = gwin->get_clock();
	const auto* effects = gwin->get_effects();
	const int minutes = clock ? clock->get_hour() * 60 + clock->get_minute() : 720;
	hd_interior.begin(width, height, ox, oy, minutes, gwin->get_render_skip_lift());
	const auto wind = effects->cloud_wind();
	hd_clouds.begin(width, height, ox, oy, wind);
	if (gwin->get_render_skip_lift() >= 31) {
		hd_fire.outdoors(wind.dx, wind.dy);
		hd_wilderness.begin(width, height, ox, oy, wind.dx, wind.dy);
	}
	hd_water.begin(width, height, ox, oy, minutes, gwin->get_render_skip_lift() >= 31);
	hd_lightning.begin(width, height, ox, oy);
	hd_rain.begin(width, height, ox, oy, effects->rain_drops());
	hd_mist.begin(width, height, ox, oy, clock ? clock->get_hour() * 60 + clock->get_minute() : 720,
				  effects->has_fog());
	if (!hd_rain.active() && !hd_mist.regional()) {
		return;
	}
	constexpr int wrap = c_num_tiles * c_tilesize;
	const int pad = hd_mist.regional() ? Hd_mist::margin : 0;
	for (int y = -((oy + wrap) % c_tilesize) - pad; y < height + pad; y += c_tilesize) {
		const int ty = ((oy + y + wrap) % wrap) / c_tilesize;
		for (int x = -((ox + wrap) % c_tilesize) - pad; x < width + pad; x += c_tilesize) {
			const int tx = ((ox + x + wrap) % wrap) / c_tilesize;
			auto* chunk = gwin->get_map()->get_chunk_unsafe(tx / c_tiles_per_chunk, ty / c_tiles_per_chunk);
			if (chunk && chunk->get_terrain()) {
				auto tile = chunk->get_flat(tx % c_tiles_per_chunk, ty % c_tiles_per_chunk);
				if (!tile.is_invalid()) {
					// Unmatched SI terrain keeps the native water flag, but
					// never inherits a BG marsh, paving or meadow classification.
					const int id = hd_environment.shared(tile.get_shapenum(), tile.get_framenum()) ? tile.get_shapenum() : -1;
					const bool water = tile.get_info().is_water();
					if (hd_rain.active()) {
						hd_rain.rectangle(x, y, c_tilesize, c_tilesize, Hd_rain::terrain(id, water));
					}
					if (hd_mist.regional()) {
						hd_mist.terrain(x, y, id, tile.get_framenum(), water);
						if (Hd_mist::marsh_tile(id, tile.get_framenum())) hd_wilderness.marsh(x, y);
					}
				}
			}
		}
	}
}

// Resolve nearby lights while the map's own camera, lift cutoff and
// interpolation offsets are active. Even a partial repaint needs the
// emitters for the entire viewport, including the surrounding chunks.
static void project_world_lights(Game_window* gwin) {
	auto* win = gwin->get_win();
	auto& view = hd_world_lights;
	const int width = win->get_full_width(), height = win->get_full_height();
	view.begin(width, height);
	hd_fire.clear();
	hd_wilderness.clear();
	hd_water.reset();
	hd_interior.reset();
	hd_cavern.begin(0, 0, 0, 0);
	if (!hd_environment.enabled || !gwin->get_render_skip_lift()) {
		hd_clouds.reset();
		hd_rain.reset();
		hd_mist.reset();
		hd_lightning.reset();
		return;
	}
	project_weather(gwin, width, height);
	auto* map = gwin->get_map();
	struct Blocker {
		int x, y;
		const Hd_frame* frame;
	};
	std::vector<Blocker> blockers;
	const int cutoff = gwin->get_render_skip_lift();
	const auto* clock = gwin->get_clock();
	const int minutes = cutoff < 31 || gwin->is_in_dungeon() || !clock ? -1
						: clock->get_hour() * 60 + clock->get_minute();
	view.geometry.begin(width, height, Hd_world_lights::margin, minutes);
	const int cx0 = gwin->get_scrolltx() / c_tiles_per_chunk;
	const int cy0 = gwin->get_scrollty() / c_tiles_per_chunk;
	// The anchor is at the south-east corner and lift moves the art
	// towards the north-west. Never load a chunk just to light the view.
	const int extra = Hd_world_lights::margin + 4 * std::min(cutoff, 31) + 64;
	const int nx = 1 + (width + extra) / c_chunksize;
	const int ny = 1 + (height + extra) / c_chunksize;
	for (int dy = -2; dy <= ny; ++dy) {
		for (int dx = -2; dx <= nx; ++dx) {
			const int cx = (cx0 + dx + c_num_chunks) % c_num_chunks;
			const int cy = (cy0 + dy + c_num_chunks) % c_num_chunks;
			auto* chunk = map->get_chunk_unsafe(cx, cy);
			if (!chunk) {
				continue;
			}
			Object_iterator objects(chunk->get_objects());
			while (auto* obj = objects.get_next()) {
				if (obj->get_flag(Obj_flags::invisible)) {
					continue;
				}
				// A cutaway hides the roof from the camera but the roof
				// still shelters the room above its true ground footprint.
				if (obj->get_lift() >= cutoff) {
					if ((cutoff < 31 || hd_rain.active() || hd_mist.collecting())
						&& (obj->get_info().occludes() || obj->get_info().is_solid())) {
						const auto& cover = obj->get_info();
						const int w = c_tilesize * cover.get_3d_xtiles(obj->get_framenum());
						const int h = c_tilesize * cover.get_3d_ytiles(obj->get_framenum());
						auto ground = obj->get_tile();
						ground.tz = 0;
						int x, y;
						gwin->get_shape_location(ground, x, y);
						constexpr int wrap = c_num_tiles * c_tilesize;
						if (x > wrap / 2) x -= wrap;
						if (y > wrap / 2) y -= wrap;
						x -= win->get_start_x() + w - 1;
						y -= win->get_start_y() + h - 1;
						hd_rain.rectangle(x, y, w, h, Hd_rain::shelter);
						hd_mist.shelter(x, y, w, h);
						if (obj->get_lift() == cutoff && cover.occludes() && cover.get_3d_height() <= 2) {
							hd_interior.rectangle(x, y, w, h, 0, 0, true);
						}
					}
					continue;
				}
				auto* actor = obj->as_actor();
				if (actor && actor->get_flag(GAME_BG ? Obj_flags::bg_dont_render : Obj_flags::dont_render) && !cheat.in_map_editor()) {
					continue;
				}
				const auto& info = obj->get_info();
				const int frame = obj->get_framenum();
				const int base = 4 * obj->get_lift();
				const int tall = 4 * info.get_3d_height();
				const bool solid = actor || info.is_door() || info.occludes() || (info.is_solid() && (tall || base));
				const int shape_id = obj->get_shapenum();
				const bool shared = !actor && hd_environment.shared(shape_id, frame);
				const bool bank = shared && hd_mist.regional() && Hd_mist::source(shape_id);
				const bool wheel = shared && (shape_id == 941 || shape_id == 934);
				const bool chimney = shared && (shape_id == 982 || shape_id == 712 || shape_id == 986);
				const bool luminous = shared && Hd_cavern::source(shape_id, frame, gwin->is_in_dungeon());
				// Open shutters are not solid. A swung door blocks only its
				// present footprint, leaving the opening between the jambs.
				const bool fixture = hd_interior.cutaway() && !actor && base >= (cutoff - 6) * 4
						&& (info.occludes() || info.is_door() || (shared && (shape_id == 438 || shape_id == 732
							|| shape_id == 290 || shape_id == 291 || shape_id == 322 || shape_id == 372)));
				if (!solid && !fixture && !Hd_world_lights::candidate(shape_id) && !bank && !wheel && !luminous && !chimney) {
					continue;
				}
				const bool dungeon = chunk->has_dungeon() && chunk->is_dungeon(obj->get_tx(), obj->get_ty());
				if (dungeon != bool(gwin->is_in_dungeon())) {
					continue;
				}
				int x, y;
				gwin->get_shape_location(obj, x, y);
				constexpr int world = c_num_tiles * c_tilesize;
				if (x > world / 2) x -= world;
				if (y > world / 2) y -= world;
				x -= win->get_start_x();
				y -= win->get_start_y();
				if (fixture) {
					const int w = c_tilesize * info.get_3d_xtiles(frame);
					const int h = c_tilesize * info.get_3d_ytiles(frame);
					hd_interior.rectangle(x + base + 1 - w, y + base + 1 - h, w, h, shared ? shape_id : -1, frame);
				}
				if (bank) {
					hd_mist.object(x + base, y + base, shape_id);
				}
				if (wheel) {
					hd_water.mill(x, y);
				}
				constexpr int border = Hd_world_lights::margin;
				if (x < -border - 32 || y < -border - 32 || x > width + border + 96 || y > height + border + 96) {
					continue;
				}
				const auto* shape = obj->get_shape();
				const auto* art = shape && actor ? shape->get_detail(actor->get_npc_num()) : nullptr;
				if (GAME_BG && !art && actor && obj->get_shapenum() >= 1024) {
					art = Hd_avatars::cache.resolve(Shape_manager::get_instance()->get_shapes(), obj->get_shapenum(), frame);
				}
				if (!art && shape) {
					art = shape->get_detail();
				}
				if (art && !art->cells.empty() && view.nearby(x, y, *art)) {
					if (luminous) {
						hd_cavern.object(x, y, base, shape_id, *art, Hd_magic::world(shape_id, frame), solid ? tall : 0);
					}
					if (actor) hd_lightning.avoid_actor(x, y, *art);
					if (chimney) hd_fire.stack(x, y, base, shape_id, frame, *art);
					const auto& surface = art->cells.front();
					if (surface.light_source()) {
						const auto* light = view.place(x, y, *art, base, frame);
						if (shared && light) {
							const auto tile = obj->get_tile();
							hd_fire.source(*light, shape_id, frame, x, y, base, tile.tx + tile.ty * c_num_tiles);
						}
					} else if (solid || surface.material() == Hd_cell::wall || surface.height() == 2) {
						view.geometry.add(x, y, base, c_tilesize * info.get_3d_xtiles(frame),
										  c_tilesize * info.get_3d_ytiles(frame), tall, *art, actor != nullptr);
						if (shared && shape_id == 453) {
							view.geometry.crown(x, y, base, *art);
						}
						if ((surface.material() == Hd_cell::wall || surface.height() == 2)
							&& (x < art->left || y < art->above || x - art->left + art->width > width
								|| y - art->above + art->height > height)) {
							blockers.push_back({x, y, art});
						}
					}
				}
				if (actor) {
					int wx, wy, weapon_frame;
					if (actor->is_dead() || !actor->figure_weapon_pos(wx, wy, weapon_frame)) {
						continue;
					}
					const int id = actor->get_effective_weapon_shape();
					const auto magic = hd_environment.shared(id, weapon_frame) ? Hd_magic::equipment(id) : Hd_magic::Light{};
					const bool lamp = actor->get_light_source() > 0 && Hd_world_lights::candidate(id);
					if (!magic && !lamp) {
						continue;
					}
					const auto* weapon = ShapeID(id, weapon_frame).get_shape();
					if (weapon && weapon->get_detail()) {
						if (magic) hd_cavern.object(x + wx, y + wy, base, id, *weapon->get_detail(), magic);
						if (lamp) {
							const Hd_shadows::Point center{x + base - 3, y + base - 3, base};
							const auto* light = view.place(x + wx, y + wy, *weapon->get_detail(), base, weapon_frame, &center);
							if (light && id == 701 && hd_environment.shared(id, weapon_frame)) {
								hd_fire.source(*light, id, weapon_frame, x, y, base, actor->get_npc_num());
							}
						}
					}
				}
			}
		}
	}
	if (view.needs_fringe()) {
		for (const auto& b : blockers) {
			view.block(b.x, b.y, *b.frame);
		}
	}
}

/*
 *  Paint just the map and its objects (no gumps, effects).
 *  (The caller should set/clear clip area.)
 *
 *  Output: # light-sources found.
 */

int Game_render::paint_map(
		int x, int y, int w, int h    // Rectangle to cover.
) {
	Game_window*   gwin = Game_window::get_instance();
	Game_map*      map  = gwin->map;
	Shape_manager* sman = gwin->shape_man;
	render_seq++;    // Increment sequence #.
	gwin->painted = true;

	const int scrolltx      = gwin->scrolltx;
	const int scrollty      = gwin->scrollty;
	const Hd_ice::View ice_view(scrolltx * c_tilesize + gwin->get_scrolltx_lo(),
								scrollty * c_tilesize + gwin->get_scrollty_lo());
	project_world_lights(gwin);
	int       light_sources = 0;    // Count light sources found.
	// Get chunks to start with, starting
	//   1 tile left/above.
	int start_chunkx = (scrolltx + x / c_tilesize - 1) / c_tiles_per_chunk;
	// Wrap around.
	start_chunkx     = (start_chunkx + c_num_chunks) % c_num_chunks;
	int start_chunky = (scrollty + y / c_tilesize - 1) / c_tiles_per_chunk;
	start_chunky     = (start_chunky + c_num_chunks) % c_num_chunks;
	// End 8 tiles to right.
	// The chunk limits were increased by 1 to support the Smooth Scrolling.
	// The same increase had to be added into the Game_map::read_map_data
	//   which builds the chunk cache that the Edit Terrain mode relies on.
	int stop_chunkx = 2 + (scrolltx + (x + w + c_tilesize - 2) / c_tilesize + c_tiles_per_chunk / 2) / c_tiles_per_chunk;
	int stop_chunky = 2 + (scrollty + (y + h + c_tilesize - 2) / c_tilesize + c_tiles_per_chunk / 2) / c_tiles_per_chunk;
	// Wrap around the world:
	stop_chunkx = (stop_chunkx + c_num_chunks) % c_num_chunks;
	stop_chunky = (stop_chunky + c_num_chunks) % c_num_chunks;
	if (!gwin->skip_lift) {    // Special mode for editing?
		paint_terrain_only(start_chunkx, start_chunky, stop_chunkx, stop_chunky);
		return 10;    // Pretend there's lots of light!
	}
	int cx;
	int cy;    // Chunk #'s.
	// Paint all the flat scenery.
	for (cy = start_chunky; cy != stop_chunky; cy = INCR_CHUNK(cy)) {
		const int yoff = Figure_screen_offset(cy, scrollty) - gwin->get_scrollty_lo();
		for (cx = start_chunkx; cx != stop_chunkx; cx = INCR_CHUNK(cx)) {
			const int xoff = Figure_screen_offset(cx, scrolltx) - gwin->get_scrolltx_lo();
			paint_chunk_flats(cx, cy, xoff, yoff);
		}
	}
	// Now the flat RLE terrain.
	for (cy = start_chunky; cy != stop_chunky; cy = INCR_CHUNK(cy)) {
		const int yoff = Figure_screen_offset(cy, scrollty) - gwin->get_scrollty_lo();
		for (cx = start_chunkx; cx != stop_chunkx; cx = INCR_CHUNK(cx)) {
			const int xoff = Figure_screen_offset(cx, scrolltx) - gwin->get_scrolltx_lo();
			paint_chunk_flat_rles(cx, cy, xoff, yoff);
		}
	}
	// Draw the chunk grid in Map editor cheat mode.
	if (cheat.in_map_editor()) {
		for (cy = start_chunky; cy != stop_chunky; cy = INCR_CHUNK(cy)) {
			const int yoff = Figure_screen_offset(cy, scrollty) - gwin->get_scrollty_lo();
			for (cx = start_chunkx; cx != stop_chunkx; cx = INCR_CHUNK(cx)) {
				const int xoff = Figure_screen_offset(cx, scrolltx) - gwin->get_scrolltx_lo();
				Paint_chunk_outline(gwin, sman->get_special_pixel(HIT_PIXEL), cx, cy, map->get_terrain_num(cx, cy), xoff, yoff);
			}
		}
	}
	// Draw the chunks' objects
	//   diagonally NE.
	const int tmp_stopy = DECR_CHUNK(start_chunky);
	for (cy = start_chunky; cy != stop_chunky; cy = INCR_CHUNK(cy)) {
		for (int dx = start_chunkx, dy = cy; dx != stop_chunkx && dy != tmp_stopy; dx = INCR_CHUNK(dx), dy = DECR_CHUNK(dy)) {
			light_sources += paint_chunk_objects(dx, dy);
		}
	}
	for (cx = (start_chunkx + 1) % c_num_chunks; cx != stop_chunkx; cx = INCR_CHUNK(cx)) {
		for (int dx = cx, dy = (stop_chunky - 1 + c_num_chunks) % c_num_chunks; dx != stop_chunkx && dy != tmp_stopy;
			 dx = INCR_CHUNK(dx), dy = DECR_CHUNK(dy)) {
			light_sources += paint_chunk_objects(dx, dy);
		}
	}
	/// Dungeon Blackness (but disable in map editor mode)
	if (static_cast<int>(gwin->in_dungeon) >= gwin->skip_above_actor && !cheat.in_map_editor()) {
		paint_blackness(start_chunkx, start_chunky, stop_chunkx, stop_chunky, gwin->ice_dungeon ? 73 : 0);
	}

	// Outline selected objects.
	const Game_object_shared_vector& sel         = cheat.get_selected();
	const int                        render_skip = gwin->get_render_skip_lift();
	for (const auto& it : sel) {
		Game_object* obj = it.get();
		if (!obj->get_owner() && obj->get_lift() < render_skip) {
			obj->paint_outline(HIT_PIXEL);
		}
	}

	// Paint tile grid if desired.
	if (cheat.in_map_editor()) {
		if (cheat.show_tile_grid()) {
			Paint_grid(gwin, sman->get_xform(16));
		}
		if (cheat.get_edit_mode() == Cheat::select_chunks) {
			Paint_selected_chunks(gwin, sman->get_xform(13), start_chunkx, start_chunky, stop_chunkx, stop_chunky);
		}
	}
	return light_sources;
}

static int Get_light_strength(const Game_object* obj, const Game_object* av, int brightness) {
	// Note: originals do not seem to use center tile.
	const Tile_coord t1 = obj->get_center_tile();
	const Tile_coord t2 = av->get_center_tile();
	// Note: originals do not care about distance in Z. Maybe we should?
	const int dx = std::abs(Tile_coord::delta(t1.tx, t2.tx));
	const int dy = std::abs(Tile_coord::delta(t1.ty, t2.ty));
	// This seems to match the originals as far as distance effects go.
	const int dist_decay_factor = std::max(0, 75 - 2 * dx - 3 * dy);
	// Finally, return how bright this light is.
	return dist_decay_factor * brightness;
}

int Game_render::get_light_strength(const Game_object* obj, const Game_object* av) const {
	const Shape_info& info = obj->get_info();
	return Get_light_strength(obj, av, info.get_object_light(obj->get_framenum()));
}

void Game_render::increment_bbox_index() {
	int  bbox_indices[] = {15, 0, 22, 38, 5, 64, 80, 94, -1};
	auto start          = bbox_indices;
	auto end            = bbox_indices + std::size(bbox_indices);

	size_t found = std::find(start, end, bbox_palindex) - start;

	if (found < std::size(bbox_indices)) {
		bbox_palindex = bbox_indices[(found + 1) % std::size(bbox_indices)];
	}
	Game_window::get_instance()->set_all_dirty();
}

/*
 *  Paint a rectangle in the window by pulling in vga chunks.
 */

void Game_window::paint(
		int x, int y, int w, int h    // Rectangle to cover.
) {
	auto perftimer = PerformanceTimer::GetScopedPerfTimer(__func__);

	if (!win->ready()) {
		return;
	}
	// This will adjust and clip the rectangle as appropriate, it may end up
	// bigger or smaller
	win->BeginPaintIntoGuardBand(&x, &y, &w, &h);
	int gx = x;
	int gy = y;
	int gw = w;
	int gh = h;
	if (gx < 0) {
		gw += x;
		gx = 0;
	}
	if ((gx + gw) > get_width()) {
		gw = get_width() - gx;
	}
	if (gy < 0) {
		gh += gy;
		gy = 0;
	}
	if ((gy + gh) > get_height()) {
		gh = get_height() - gy;
	}
	win->set_clip(gx, gy, gw, gh);    // Clip to this area.

	int light_sources = 0;

	if (main_actor) {
		light_sources = render->paint_map(gx, gy, gw, gh);
	} else {
		win->fill8(0);
	}

	effects->paint();    // Draw sprites.

	win->set_clip(x, y, w, h);    // Clip to this area.
	// Fill black into unpainted regions
	if (y < 0) {
		win->fill8(pal->get_border_index(), w, -y, x, y);    // Region above window
	}
	if (x < 0) {
		win->fill8(pal->get_border_index(), -x, get_height(), x,
				   0);    // Region left of window
	}
	if ((x + w) > get_width()) {
		win->fill8(pal->get_border_index(), (x + w) - get_width(), get_height(), get_width(), 0);    // Region right of window
	}
	if ((y + h) > get_height()) {
		win->fill8(pal->get_border_index(), w, (y + h) - get_height(), x,
				   get_height());    // below window
	}

	gump_man->paint(false);
	if (dragging) {
		dragging->paint();    // Paint what user is dragging.
	}
	effects->paint_text();
	gump_man->paint(true);

	// Complete repaint?
	if (!gx && !gy && gw == get_width() && gh == get_height() && main_actor) {
		// Look for lights.
		Actor*    party[9];    // Get party, including Avatar.
		const int cnt           = get_party(party, 1);
		int       carried_light = 0;
		for (int i = 0; i < cnt; i++) {
			carried_light += Get_light_strength(party[i], main_actor, party[i]->get_light_source());
		}
		// Also check light spell.
		if (special_light && clock->get_total_minutes() > special_light) {
			// Just expired.
			special_light = 0;
			clock->set_palette();
		}
		// Set palette for lights.
		clock->set_light_source(carried_light + light_sources, in_dungeon);
	}

	win->EndPaintIntoGuardBand();
	win->clear_clip();
}

/*
 *  Paint whole window.
 */
void Game_window::paint() {
	if (main_actor != nullptr) {
		map->read_map_data();    // Gather in all objs., etc.
	}
	set_all_dirty();
	paint_dirty();
}

void Game_window::lerp_reset() {
	scrolltx_lp = scrolltx_l;
	scrollty_lp = scrollty_l;
	scrolltx_l  = scrolltx;
	scrollty_l  = scrollty;
}

void Game_window::paint_lerped(int factor) {
	if (factor < 0) {
		factor = 0;
	}
	if (factor > 0x10000) {
		factor = 0x10000;
	}

	const int saved_scrolltx = scrolltx;
	const int saved_scrollty = scrollty;

	scrolltx = scrolltx_l;
	scrollty = scrollty_l;

	int dx = (scrolltx_lp - scrolltx);
	int dy = (scrollty_lp - scrollty);

	// wrap around fixing...
	while (dx < -c_num_tiles / 2) {
		dx += c_num_tiles;
	}
	while (dx > c_num_tiles / 2) {
		dx -= c_num_tiles;
	}
	while (dy < -c_num_tiles / 2) {
		dy += c_num_tiles;
	}
	while (dy > c_num_tiles / 2) {
		dy -= c_num_tiles;
	}

	// Only allow lerping to occur within say a 4 tile limit
	if (dx > -4 && dx < 4 && dy > -4 && dy < 4) {
		dx *= c_tilesize;
		dy *= c_tilesize;
		scrolltx *= c_tilesize;
		scrollty *= c_tilesize;

		scrolltx = scrolltx + (dx * (0x10000 - factor)) / 0x10000;
		scrollty = scrollty + (dy * (0x10000 - factor)) / 0x10000;

		dx = scrolltx % c_tilesize;
		dy = scrollty % c_tilesize;

		avposx_ld = scrolltx - saved_scrolltx * c_tilesize;
		avposy_ld = scrollty - saved_scrollty * c_tilesize;

		while (avposx_ld < -c_num_tiles * c_tilesize / 2) {
			avposx_ld += c_num_tiles * c_tilesize;
		}
		while (avposx_ld > c_num_tiles * c_tilesize / 2) {
			avposx_ld -= c_num_tiles * c_tilesize;
		}
		while (avposy_ld < -c_num_tiles * c_tilesize / 2) {
			avposy_ld += c_num_tiles * c_tilesize;
		}
		while (avposy_ld > c_num_tiles * c_tilesize / 2) {
			avposy_ld -= c_num_tiles * c_tilesize;
		}

		scrolltx = ((scrolltx / c_tilesize) + c_num_tiles) % c_num_tiles;
		scrollty = ((scrollty / c_tilesize) + c_num_tiles) % c_num_tiles;

		// printf ("f %05x %i-%i %i.%i\n", factor, scrolltx_lp, scrolltx_l,
		// scrolltx, dx);
	} else {
		dx = 0;
		dy = 0;
	}

	// Set pixel offset needed for lerping
	scrolltx_lo = dx;
	scrollty_lo = dy;

	paint();

	scrolltx    = saved_scrolltx;
	scrollty    = saved_scrollty;
	scrolltx_lo = scrollty_lo = 0;
	avposx_ld = avposy_ld = 0;
}

/*
 *  Paint the flat (non-rle) shapes in a chunk.
 */

void Game_render::paint_chunk_flats(
		int cx, int cy,       // Chunk coords (0 - 12*16).
		int xoff, int yoff    // Pixel offset of top-of-screen.
) {
	Game_window* gwin  = Game_window::get_instance();
	Map_chunk*   olist = gwin->map->get_chunk(cx, cy);
	// Paint flat tiles.
	Image_buffer8* cflats = olist->get_rendered_flats();
	if (cflats) {
		gwin->win->get_ib8()->put(cflats, xoff, yoff);
	}
}

/*
 *  Paint the flat RLE (terrain) shapes in a chunk.
 */

void Game_render::paint_chunk_flat_rles(
		int cx, int cy,       // Chunk coords (0 - 12*16).
		int xoff, int yoff    // Pixel offset of top-of-screen.
) {
	ignore_unused_variable_warning(xoff, yoff);
	Game_window*         gwin  = Game_window::get_instance();
	Map_chunk*           olist = gwin->map->get_chunk(cx, cy);
	Flat_object_iterator next(olist);    // Do flat RLE objects.
	Game_object*         obj;
	while ((obj = next.get_next()) != nullptr) {
		obj->paint();
	}
}

/*
 *  Paint a chunk's objects, left-to-right, top-to-bottom.
 *
 *  Output: # light sources found.
 */

int Game_render::paint_chunk_objects(
		int cx, int cy    // Chunk coords (0 - 12*16).
) {
	Game_object*      obj;
	Game_window*      gwin          = Game_window::get_instance();
	Map_chunk*        olist         = gwin->map->get_chunk(cx, cy);
	int               light_sources = 0;    // Also check for light sources.
	Main_actor* const main_actor    = gwin->get_main_actor();
	if (main_actor != nullptr) {
		const auto& lights = gwin->is_in_dungeon() ? olist->get_dungeon_lights() : olist->get_non_dungeon_lights();
		for (const auto& light_obj : lights) {
			const Shape_info& info = light_obj->get_info();
			if (info.get_object_light(light_obj->get_framenum()) > 0) {
				// Count light sources.
				light_sources += get_light_strength(light_obj, main_actor);
			}
		}
	}
	skip = gwin->get_render_skip_lift();
	Nonflat_object_iterator next(olist);

	while ((obj = next.get_next()) != nullptr) {
		if (obj->render_seq != render_seq) {
			paint_object(obj);
		}
	}

	skip = 255;    // Back to a safe #.
	return light_sources;
}

/*
 *  Render an object after first rendering any that it depends on.
 */

void Game_render::paint_object(Game_object* obj) {
	const int lift = obj->get_lift();
	if (lift >= skip) {
		return;
	}
	obj->render_seq                          = render_seq;
	const Game_object::Game_object_set& deps = obj->get_dependencies();
	for (auto* dep : deps) {
		if (dep && dep->render_seq != render_seq) {
			paint_object(dep);
		}
	}
	int bbox_x, bbox_y;
	Game_window::get_instance()->get_shape_location(obj, bbox_x, bbox_y);

	// paint bbox back
	if (bbox_palindex != -1) {
		obj->get_info().paint_bbox(
				bbox_x, bbox_y, obj->get_framenum(), Game_window::get_instance()->get_win()->get_ib8(), bbox_palindex, 2);
	}
	obj->paint();    // Finally, paint this one.
	// paint bbox front
	if (bbox_palindex != -1) {
		obj->get_info().paint_bbox(
				bbox_x, bbox_y, obj->get_framenum(), Game_window::get_instance()->get_win()->get_ib8(), bbox_palindex, 1);
	}
}

/*
 *  Paint 'dirty' rectangle.
 */

void Game_window::paint_dirty() {
	effects->update_dirty_text();

	TileRect box = clip_to_win(dirty);
	if (box.w > 0 && box.h > 0) {
		paint(box);    // (Could create new dirty rects.)
	}
	clear_dirty();
}

/*
 *  Dungeon Blacking
 *
 *  This is really simple. If there is a dungeon roof over our head we
 *  black out every tile on screen that doens't have a roof at the height
 *  of the roof that is directly over our head. The tiles are blacked out
 *  at the height of the the roof.
 *
 *  I've done some simple optimizations. Generally all the blackness will
 *  cover entire chunks. So, instead of drawing each tile individually, I
 *  work out home many tiles in a row that need to be blacked out, and then
 *  black them all out at the same time.
 */

void Game_render::paint_blackness(int start_chunkx, int start_chunky, int stop_chunkx, int stop_chunky, int index) {
	Game_window* gwin = Game_window::get_instance();
	// Calculate the offset due to the lift (4x the lift).
	const int off = gwin->in_dungeon << 2;

	// For each chunk that might be renderable
	for (int cy = start_chunky; cy != stop_chunky; cy = INCR_CHUNK(cy)) {
		for (int cx = start_chunkx; cx != stop_chunkx; cx = INCR_CHUNK(cx)) {
			// Coord of the left edge
			const int xoff = Figure_screen_offset(cx, gwin->scrolltx) - off - gwin->get_scrolltx_lo();
			// Coord of the top edge
			int y = Figure_screen_offset(cy, gwin->scrollty) - off - gwin->get_scrollty_lo();

			// Need the chunk cache (needs to be setup!)
			Map_chunk* mc = gwin->map->get_chunk(cx, cy);
			if (!mc->has_dungeon()) {
				gwin->win->fill8(index, c_tilesize * c_tiles_per_chunk, c_tilesize * c_tiles_per_chunk, xoff, y);
				continue;
			}
			// For each line in the chunk
			for (int tiley = 0; tiley < c_tiles_per_chunk; tiley++) {
				// Start and width of the area to black out
				int x = xoff;
				int w = 0;

				// For each tile in the line
				for (int tilex = 0; tilex < c_tiles_per_chunk; tilex++) {
					// If the tile is blocked by 'roof'
					if (!mc->is_dungeon(tilex, tiley)) {
						// Add to the width of the area
						w += c_tilesize;
					}
					// If not blocked and have area,
					else if (w) {
						// Draw blackness
						gwin->win->fill8(index, w, c_tilesize, x, y);

						// Set the start of the area to the next tile
						x += w + c_tilesize;

						// Clear the width
						w = 0;
					}
					// Not blocked, and no area
					else {
						// Increment the start of the area to the next tile
						x += c_tilesize;
					}
				}

				// If we have an area, paint it.
				if (w) {
					gwin->win->fill8(index, w, c_tilesize, x, y);
				}

				// Increment the y coord for the next line
				y += c_tilesize;
			}
		}
	}
}
