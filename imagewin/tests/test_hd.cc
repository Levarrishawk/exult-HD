// SPDX-License-Identifier: GPL-2.0-or-later
// No SDL window, external assets or game state required.
#include "ibuf8.h"
#include "hd_lightmap.h"
#include "hd_fire.h"
#include "hd_wilderness.h"
#include "hd_cavern.h"
#include "hd_rows.h"
#include "hd_mist.h"
#include "hd_lightning.h"
#include "hd_water.h"
#include "hd_ice.h"
#include "hd_map.h"
#include "hd_speech.h"
#include "hd_text.h"
#include "hd_pack.h"

#include <cassert>
#include <cstring>
#include <iostream>
#include <sstream>

class Surface : public Image_buffer8 {
public:
	using Image_buffer8::Image_buffer8;

	Hd_cell& cell(int x, int y) {
		return *hd->at(bits + y * line_width + x);
	}

	const Hd_samples& samples(int x, int y) {
		assert(cell(x, y).sampled);
		return *hd->samples_at(bits + y * line_width + x);
	}
};

static void check_actor_slots() {
	Shape_frame body, other_pose;
	assert(!body.get_detail() && !body.get_detail(7));
	body.set_detail(std::make_unique<Hd_frame>(), 7);
	const auto* sentri = body.get_detail(7);
	assert(sentri && !body.get_detail() && !body.get_detail(20));
	assert(!other_pose.get_detail(7));
	body.set_detail(std::make_unique<Hd_frame>());
	const auto* shared = body.get_detail();
	// Exact slot lookup must distinguish an unoccupied actor slot from
	// the shared fallback when loading a pack that contains both.
	assert(shared && shared != sentri && !body.get_detail(20));
	body.set_detail(std::make_unique<Hd_frame>(), 20);
	assert(body.get_detail(20) && body.get_detail(20) != sentri);
	assert(body.get_detail(7) == sentri && body.get_detail() == shared);
}

static void check_pack_rows() {
	using Hd_pack::Game;
	for (const auto* type : {"indexed", "npc", "sprites", "faces", "gumps"}) {
		for (const auto game : {Game::black_gate, Game::serpent_isle}) {
			const std::string prefix = game == Game::black_gate ? "exult-bg-" : "exult-si-";
			const auto other = game == Game::black_gate ? Game::serpent_isle : Game::black_gate;
			std::istringstream header(prefix + type + "-4x-v1\r\n42\n");
			assert(Hd_pack::read_header(header, game, type));
			assert(Hd_pack::read_rows(header) == std::vector<std::string>{"42"});
			std::istringstream wrong_game(prefix + type + "-4x-v1\n");
			assert(!Hd_pack::read_header(wrong_game, other, type));
			std::istringstream wrong_archive(prefix + type + "-4x-v1\n");
			assert(!Hd_pack::read_header(wrong_archive, game, std::string(type) == "npc" ? "faces" : "npc"));
		}
	}
	// Include rejected records and an unterminated final row, skipping
	// comments and blank lines in both Windows and Unix text files.
	std::istringstream world("# format\r\n35 0 8 8 2ddb7958 8\r\n\t\r\ninvalid\r\n");
	std::istringstream actors("  # format\n\n7 462 0 28 24 d94e6ff0 1 2 rgb");
	const auto shared = Hd_pack::read_rows(world);
	const auto npcs   = Hd_pack::read_rows(actors);
	assert(shared.size() == 2 && npcs.size() == 1);
	assert(shared[0] == "35 0 8 8 2ddb7958 8\r" && shared[1] == "invalid\r");
	assert(npcs[0] == "7 462 0 28 24 d94e6ff0 1 2 rgb");
	std::istringstream empty("# no entries\n");
	assert(Hd_pack::read_rows(empty).empty());

#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
	// Only SI's panel, teeth and checkmark should reach the resolver.
	Hd_pack::Gump_cache cache;
	std::istringstream windows("exult-si-gumps-4x-v1\n"
							   "gump 56 0 0 0 01\ngump 56 1 0 0 02\ngump 57 17 0 0 03\n"
							   "gump 57 18 0 0 04\ngump 43 0 0 0 05\nbutton 56 0 0 0 06\n"
							   "button 2 0 20 20 07\nbutton 2 1 20 20 08\nbutton 2 2 20 20 09\n");
	cache.configure(windows, "", Hd_pack::Budget::mib, Game::serpent_isle);
	int calls = 0;
	auto resolve = [&](std::string_view kind, int id, int frame) -> Shape_frame* {
		assert((kind == "gump" && ((id == 56 && frame == 0) || (id == 57 && frame == 17)))
			   || (kind == "button" && id == 2 && frame < 2));
		++calls;
		return nullptr;
	};
	cache.prepare("gump", 56, 0, resolve);
	cache.prepare("gump", 56, 1, resolve);
	cache.prepare("gump", 57, 17, resolve, true);
	cache.prepare("gump", 57, 18, resolve, true);
	cache.prepare("gump", 43, 0, resolve);
	assert(calls == 4);
#endif
}

static void check_pack_budget() {
	// Old profiles have no key. A positive decimal value overrides the
	// default without allocating the budget. Values in MiB must fit bytes.
	using Hd_pack::Budget;
	constexpr auto mib = Budget::mib;
	assert(Budget("").limit == 512 * mib);
	assert(Budget("256").limit == 256 * mib);
	assert(Budget(std::to_string(Budget::max_mib)).limit == Budget::max_mib * mib);
	if constexpr (sizeof(std::size_t) >= 8) {
		Budget large("8192");
		assert(large.limit == 8192ULL * mib);
		large.used = 4097ULL * mib;
		assert(large.fits(4095ULL * mib));
		assert(!large.fits(4095ULL * mib + 1));
	}
	std::ostringstream warnings;
	auto* saved = std::cerr.rdbuf(warnings.rdbuf());
	assert(Budget(std::to_string(Budget::max_mib + 1)).limit == Budget::default_mib * mib);
	for (const auto* bad : {"0", "-1", "1.5", "256MB", "8193", "99999999999999999999999"}) {
		assert(Budget(bad).limit == Budget::default_mib * mib);
	}
	std::cerr.rdbuf(saved);
	assert(!warnings.str().empty());
	Budget pack("512");
	pack.used = 256 * mib;
	assert(pack.fits(256 * mib));
	assert(!pack.fits(256 * mib + 1));
	pack.used = pack.limit - sizeof(Hd_cell);
	assert(!pack.fits(sizeof(Hd_cell) + sizeof(Hd_samples)));
	assert(pack.fits(sizeof(Hd_cell)));
	pack.used += sizeof(Hd_cell);
	assert(!pack.fits(1));
}

static void check_tints() {
	Hd_frame tile{1, 1, 0, 0, std::vector<Hd_cell>(1)};
	auto& src = tile.cells[0];
	src.valid = true;
	src.pixels.fill(255);
	src.pixels[1] = src.pixels[2] = 80;
	src.tinted = 1u << 1;
	const auto wave = hd_color(80, 34, 115, 149);
	Hd_cell::ramp[80] = wave;
	assert(tile.reflected().cells[0].ink(4) == wave);
	assert(tile.reflected().reflected().cells[0].tinted == src.tinted);

	unsigned char bg = 80;
	Hd_plane plane(&bg, 1);
	plane.paint(&bg, &src, 1);
	auto& dst = *plane.at(&bg);
	assert(dst.ink(0) == 80 && dst.ink(1) == wave && dst.ink(2) == 80);
	unsigned char table[256];
	for (int i = 0; i < 256; ++i) {
		table[i] = i;
	}
	plane.transform(&bg, table);
	assert(dst.ink(1) == wave);
	table[80] = 81;
	plane.transform(&bg, table);
	assert(!dst.tinted && dst.ink(1) == 81);
	plane.paint(&bg, &src, 1);
	Hd_frame leaves{1, 1, 0, 0, {src}};
	leaves.cells[0].tinted = 0;
	leaves.samples.resize(1);
	leaves.samples[0].pixels.fill(255);
	leaves.samples[0].pixels[0] = 170;
	plane.paint_samples(&bg, leaves, 0, 1);
	assert(plane.samples_at(&bg)->pixels[2] == wave);
	plane.paint(&bg, leaves.cells.data(), 1);
	assert(plane.samples_at(&bg)->pixels[2] == 80);
	plane.paint(&bg, &src, 1);
	assert(plane.samples_at(&bg)->pixels[2] == wave);
	assert(plane.samples_at(&bg)->pixels[0] == 170);
	Hd_cell::ramp.fill(0);
}

static void check_letters() {
	Surface layer(8, 6), classic(8, 6);
	layer.track_text();
	layer.fill8(255);
	classic.fill8(255);
	// Raw and repeated runs of the dialogue face, plus a remapped
	// single-color glyph. The original layer must still be byte-identical.
	const unsigned char row[]{6, 0, 0, 0, 0, 0, 0, 51, 0, 0, 0};
	const unsigned char run[]{7, 0, 0, 0, 0, 0, 7, 51, 0, 0};
	unsigned char colors[256]{};
	const unsigned char* trans = colors;
	for (auto* buf : {&layer, &classic}) {
		const Image_buffer::Text_scope outlined(true);
		buf->paint_rle(1, 1, row);
		buf->paint_rle(1, 2, run);
		const Image_buffer::Text_scope plain(false);
		buf->paint_rle_remapped(4, 4, run, trans);
	}
	assert(!classic.text_mask());
	assert(!std::memcmp(layer.get_bits(), classic.get_bits(), 48));
	assert(layer.text_mask()[9] == 2 && layer.text_mask()[17] == 2 && layer.text_mask()[36] == 1);
	std::uint32_t pal[256]{};
	pal[51] = 0xffd9a811;
	pal[0]  = 0xff000000;
	std::uint32_t out[24][32]{};
	Hd_text::render(layer.get_bits(), layer.text_mask(), 8, 6, 8, pal, &out[0][0], 32, 0);
	assert(out[0][0] == 0 && out[5][9] == pal[51] && out[17][18] == pal[0]);
	assert(out[4][4] >> 24 && (out[4][4] >> 24) < 255);
	assert(out[4][9] != out[7][9]);
	layer.copy(1, 1, 3, 1, 2, 1);
	assert(layer.text_mask()[12] == 2);
	layer.paint_rle(2, 1, run);
	assert(!layer.text_mask()[12]);
	layer.fill8(255);
	assert(std::none_of(layer.text_mask(), layer.text_mask() + 48, [](unsigned char c) { return c; }));
}

static void check_map_layer() {
	// A padded layer with a transparent corner and an indexed location
	// mark painted over the original sample plane.
	unsigned char src[] = {255, 255, 255, 0, 0, 6, 6, 6, 0, 0};
	Hd_plane      plane(src, sizeof(src));
	Hd_frame      map;
	map.cells.resize(2);
	map.samples.resize(2);
	for (int i = 0; i < 2; ++i) {
		map.cells[i].valid = true;
		map.samples[i].pixels.fill(6);
	}
	map.samples[0].pixels[0] = 255;
	plane.paint_samples(src, map, 0, 2);
	src[0] = 6;
	src[1] = 50;
	plane.clear(src + 1, 1);
	std::uint32_t colors[256]{};
	colors[6]  = 0xffd0a022;
	colors[50] = 0xffff3333;
	std::uint32_t out[8][14]{};
	Hd_map::render(plane, src, 3, 2, 5, colors, &out[0][0], 14);
	assert(out[0][0] == 0xbfd0a022 && out[1][1] == colors[6]);
	assert(out[0][4] == colors[50] && out[3][7] == colors[50]);
	assert(!out[0][8] && !out[7][12] && out[7][11] == colors[6]);
}

static void check_menu_fade() {
	// INTROPAL uses blue in the gameplay lighting slots. Only its live
	// white point should affect the title, and indexed overlays stay live.
	unsigned char src[] = {130, 42};
	Hd_plane      plane(src, 2);
	Hd_frame      title;
	title.cells.resize(1);
	title.cells[0].valid = true;
	title.samples.resize(1);
	title.samples[0].pixels.fill(hd_color(130, 80, 120, 240));
	plane.paint_samples(src, title, 0, 1);
	std::uint32_t palette[256]{}, dst[32]{};
	palette[118] = 0xff0000ff;
	palette[42]  = 0xff102030;
	for (auto white : {0xffffffffu, 0xff808080u, 0xff000000u}) {
		palette[15] = white;
		Hd_map::render(plane, src, 2, 1, 2, palette, dst, 8, false, 0, true);
		const auto expected = white == 0xffffffffu ? 0xff5078f0u : white == 0xff808080u ? 0xff283c78u : 0xff000000u;
		assert(dst[0] == expected && dst[27] == expected);
		assert(dst[4] == palette[42] && dst[31] == palette[42]);
	}
}

static void check_dialogue_layer() {
	// A portrait over transparency, an adjacent letter and a live
	// translucency ink. Repainting a face must leave the glyph alone.
	unsigned char src[] = {255, 255, 255};
	Hd_plane      plane(src, 3);
	Hd_frame      face;
	face.cells.resize(3);
	face.samples.resize(3);
	for (int i = 0; i < 3; ++i) {
		face.cells[i].valid = true;
		face.samples[i].pixels.fill(31);
	}
	face.samples[0].pixels[0] = 255;
	face.samples[2].pixels.fill(hd_color(247, 190, 0, 90));
	Hd_pack::restore_cycles(face.samples[2], true);
	plane.paint_samples(src, face, 0, 3);
	plane.clear(src + 1, 1);
	std::uint32_t palette[256]{};
	palette[31]  = 0xffca9040;
	palette[247] = 0x80551133;
	std::uint32_t out[4 * 12];
	std::fill_n(out, 48, 0xfffedd32);
	Hd_map::render(plane, src, 3, 1, 3, palette, out, 12, true);
	assert(out[0] == 0xbfca9040 && out[1] == palette[31]);
	assert(out[4] == 0xfffedd32 && out[43] == 0xfffedd32);
	assert(out[8] == palette[247] && out[47] == palette[247]);
	plane.clear(src, 3);
	std::fill_n(out, 48, 0);
	Hd_map::render(plane, src, 3, 1, 3, palette, out, 12, true);
	assert(std::all_of(out, out + 48, [](auto c) { return !c; }));
}

static void check_firelight() {
	Hd_environment si;
	si.enabled = true;
	si.accept(701, 2, false);
	si.accept(1, 7, true);
	assert(si.shared(701, 2) && si.shared(701, 34) && !si.shared(701, 3));
	assert(si.shared(1, 7, true) && !si.shared(1, 7) && !si.shared(701, 2, true));
	assert(!si.shared(-1, 0) && !si.shared(1, 64) && !si.shared(1024, 0));
	si.enabled = false;
	assert(!si.shared(701, 2));
	Hd_pack::Light_materials imported;
	std::istringstream shared("exult-si-lights-4x-v1\n701 2 abc torch\n1 7 a1 sprite\n22 1 d1 shared\n");
	imported.read(shared, Hd_pack::Game::serpent_isle);
	assert(imported.matches(1, 7, 0xa1, true) && !imported.matches(1, 7, 0xa1, false));
	assert(imported.matches(22, 1, 0xd1, false) && !imported.matches(22, 1, 0xd2, false));
	assert(imported.find(701, 2, 0xabc, "lit") == Hd_cell::torch);
	std::istringstream wrong("exult-bg-lights-4x-v1\n345 1 123 wall\n");
	imported.read(wrong, Hd_pack::Game::serpent_isle);
	assert(!imported.matches(345, 1, 0x123, false));
	Hd_pack::Light_materials materials;
	std::istringstream roles("exult-bg-lights-4x-v1\n526 0 abc lamp\n345 2 111 wall\n435 1 234 sconce\n");
	materials.read(roles);
	assert(materials.find(526, 0, 0xabc, "lit") == Hd_cell::lamp);
	assert(materials.find(526, 0, 0xabc, "solid") == Hd_cell::ordinary);
	assert(materials.find(526, 0, 0xabd, "lit") == Hd_cell::ordinary);
	assert(materials.find(345, 2, 0x111, "solid") == Hd_cell::wall);
	assert(materials.find(435, 1, 0x234, "lit") == Hd_cell::sconce);
	Hd_lighting::Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	const Hd_lighting night(pal);
	assert(!Hd_atmosphere(night, false).enabled());
	constexpr int w = 104, h = 48, pitch = w + 3;
	std::vector<Hd_cell> room(h * pitch);
	for (auto& c : room) c.valid = true;
	const auto at = [&](int x, int y) -> Hd_cell& { return room[y * pitch + x]; };
	const auto render = [&](int ticks) {
		Hd_atmosphere sky(night);
		return Hd_lightmap(room.data(), pitch, w, h, night, &sky, ticks);
	};
	const auto source = [&](int x, int y, Hd_cell::Material role) {
		for (int i = -1; i <= 1; ++i) {
			auto& c = at(x + i, y);
			c.elevation = role | 1;
			c.glow = 220;
		}
	};
	source(12, 20, Hd_cell::candle);
	assert(render(0).direct(40, 20));
	assert(!render(0).direct(48, 20));
	source(12, 20, Hd_cell::hearth);
	const auto open = render(0);
	assert(open.direct(40, 20));
	assert(open.direct(70, 20));
	// A large fire still reaches stone beyond the former 82-pixel limit.
	assert(open.incident(98, 20) >= 52);
	const auto red = [](const Hd_lightmap& light, int x, int y, int pigment) {
		return light.apply(x, y, 0, 0, {32, 45, 54}, {static_cast<unsigned char>(pigment), 81, 70}).r;
	};
	assert(red(open, 23, 20, 128) > red(open, 23, 20, 32));
	assert(red(open, 23, 20, 128) > red(open, 38, 20, 128));
	assert(red(open, 23, 20, 128) != red(render(157), 23, 20, 128));
	// A wall catches light on its near side. A doorway admits it.
	for (int y = 0; y < h; ++y) {
		for (int x = 22; x < 30; ++x) at(x, y).elevation = Hd_cell::wall | 1;
	}
	const auto wall = render(0);
	assert(wall.direct(22, 20));
	assert(red(wall, 34, 20, 128) < red(open, 34, 20, 128) / 2);
	for (int y = 17; y < 24; ++y) {
		for (int x = 22; x < 30; ++x) at(x, y).elevation = 0;
	}
	assert(red(render(0), 34, 20, 128) == red(open, 34, 20, 128));
	for (int y = 0; y < h; ++y) at(24, y).elevation = 2;
	assert(!render(0).direct(34, 20));
	for (int i = 11; i <= 13; ++i) at(i, 20).glow = 0;
	assert(!render(0).direct(13, 20));
	// Exercise all four clipped quadrants, including source positions
	// on the first and last scanline of a padded surface.
	source(1, 0, Hd_cell::torch);
	source(w - 2, h - 1, Hd_cell::lamp);
	assert(render(0).direct(0, 0) && render(0).direct(w - 1, h - 1));
	pal[5] = {};
	assert(!Hd_atmosphere(Hd_lighting(pal)).enabled());
	pal[118] = pal[123] = {};
	assert(!Hd_atmosphere(Hd_lighting(pal)).enabled());
}

static void check_light_reach() {
	constexpr int w = 260, h = 80, pitch = w + 5;
	Hd_lighting::Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	const Hd_lighting night(pal);
	std::vector<Hd_cell> room(pitch * h);
	Hd_world_lights view;
	Hd_frame fixture{};
	fixture.width = 3;
	fixture.height = 1;
	fixture.left = 1;
	fixture.cells.resize(3);
	Hd_frame wall{};
	wall.width = wall.height = 96;
	wall.above = wall.left = 95;
	wall.cells.resize(96 * 96);
	for (auto& c : wall.cells) c.valid = true;
	const auto reset = [&] {
		view.begin(w, h);
		view.geometry.begin(w, h, Hd_world_lights::margin);
		for (auto& c : room) {
			c = {};
			c.valid = true;
		}
	};
	const auto add = [&](int x, Hd_cell::Material kind, int frame = 0, bool hidden = false) {
		for (int i = 0; i < 3; ++i) {
			auto& c = fixture.cells[i];
			c.valid = true;
			c.elevation = kind | 1;
			c.glow = 200;
			const int px = x + i - 1;
			if (px >= 0 && px < w && !hidden) room[40 * pitch + px] = c;
		}
		view.place(x, 40, fixture, 0, frame);
	};
	const auto draw = [&] {
		Hd_atmosphere sky(night);
		return Hd_lightmap(room.data(), pitch, w, h, night, &sky, 0, &view);
	};
	// Follow a patch of floor 12 tiles from the fire as it leaves the screen.
	reset();
	add(40, Hd_cell::hearth);
	const auto camp = draw();
	const int floor = camp.incident(136, 40);
	assert(floor > 72 && camp.incident(168, 40) > 24 && !camp.incident(232, 40));
	for (int x : {-41, -83, -91, -96}) {
		reset();
		add(x, Hd_cell::hearth);
		assert(draw().incident(96 + x, 40) == floor);
	}
	// Light reaches the near face of a tall wall, not the room beyond.
	reset();
	add(40, Hd_cell::hearth);
	view.geometry.add(143, 79, 0, 8, 80, 24, wall);
	const auto hall = draw();
	assert(hall.incident(116, 40) > 0 && !hall.incident(164, 40));
	reset();
	add(40, Hd_cell::lamp);
	const auto street = draw();
	assert(street.incident(136, 40) > 32 && street.incident(136, 40) < floor);
	assert(!street.incident(201, 40));
	reset();
	add(40, Hd_cell::candle, 6);
	const auto single = draw();
	assert(single.incident(60, 40) > 0 && !single.incident(80, 40));
	add(48, Hd_cell::candle, 6, true);
	assert(!draw().incident(80, 40));
	reset();
	add(40, Hd_cell::candle, 6);
	add(48, Hd_cell::candle, 6);
	const auto pair = draw();
	assert(pair.incident(60, 40) > single.incident(60, 40));
	assert(pair.incident(92, 40) > 0);
	for (int i : {3, 4, 5}) {
		reset();
		add(40, Hd_cell::candle, i);
		const auto stand = draw();
		assert(stand.incident(92, 40) > pair.incident(92, 40));
		assert(stand.incident(92, 40) < camp.incident(92, 40));
		assert(!stand.incident(121, 40));
	}
	reset();
	add(40, Hd_cell::candle, 6);
	add(56, Hd_cell::candle, 6);
	view.geometry.add(51, 79, 0, 8, 80, 24, wall);
	assert(!draw().incident(0, 40) && !draw().incident(96, 40));
	reset();
	add(40, Hd_cell::candle, 6);
	add(90, Hd_cell::candle, 6);
	assert(!draw().incident(0, 40) && !draw().incident(130, 40));
}

static void check_world_lights() {
	Hd_lighting::Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	const Hd_lighting night(pal);
	constexpr int w = 64, h = 64, pitch = w + 3;
	Hd_frame lamp{};
	lamp.width = 9;
	lamp.height = 1;
	lamp.left = 4;
	lamp.cells.resize(9);
	for (auto& c : lamp.cells) {
		c.valid = true;
		c.elevation = Hd_cell::lamp | 1;
		c.glow = 160;
	}
	Hd_frame wall{};
	wall.width = 10;
	wall.height = h;
	wall.cells.resize(wall.width * h);
	for (auto& c : wall.cells) {
		c.valid = true;
		c.elevation = Hd_cell::wall | 1;
	}
	Hd_world_lights view;
	std::vector<Hd_cell> room(h * pitch);
	auto render = [&](int cx, int cy, bool registered, bool covered, bool blocked) {
		view.begin(w, h);
		for (auto& c : room) {
			c = Hd_cell{};
			c.valid = true;
		}
		if (registered) {
			view.place(cx, cy, lamp);
		}
		if (blocked) {
			view.block(-13, 0, wall);
		}
		if (!covered && cy >= 0 && cy < h) {
			for (int x = 0; x < lamp.width; ++x) {
				const int sx = cx - lamp.left + x;
				if (sx >= 0 && sx < w) room[cy * pitch + sx] = lamp.cells[x];
			}
		}
		Hd_atmosphere sky(night);
		return Hd_lightmap(room.data(), pitch, w, h, night, &sky, 123, &view);
	};
	const auto red = [](const Hd_lightmap& lights, int x, int y) {
		return lights.apply(x, y, 0, 0, {24, 34, 45}, {76, 92, 80}).r;
	};
	// Pan past a lamp, following one stone 32 world pixels to its east.
	// Partial clipping must neither dim the glass nor count it twice.
	const int expected = red(render(16, 28, false, false, false), 48, 28);
	assert(expected > 24);
	for (int x : {16, 4, 1, 0, -1, -4, -20, -30}) {
		assert(red(render(x, 28, true, false, false), x + 32, 28) == expected);
	}
	assert(red(render(-20, 28, true, false, true), 12, 28) < expected / 2);
	assert(red(render(w + 10, 28, true, false, false), w - 22, 28) == expected);
	assert(red(render(32, -10, true, false, false), 32, 22) == expected);
	assert(red(render(32, h + 10, true, false, false), 32, h - 22) == expected);
	assert(red(render(-8, -8, true, false, false), 0, 0) > 24);
	assert(red(render(20, 28, true, true, false), 52, 28) == 24);
	assert(red(render(-20, 28, false, true, false), 12, 28) == 24);
	assert(!render(-Hd_world_lights::margin, 28, true, false, false).direct(0, 28));

	// Trace two independent lamps through the actual compositor. A wall
	// hides only the far lamp, and a low wall lets it reach the ground.
	Hd_frame slab{};
	slab.width = slab.height = 64;
	slab.left = slab.above = 63;
	slab.cells.resize(64 * 64);
	for (auto& cell : slab.cells) cell.valid = true;
	const auto sample = [&](int tall, bool left, bool right) {
		view.begin(w, h);
		view.geometry.begin(w, h, Hd_world_lights::margin);
		if (left) view.place(-12, 20, lamp);
		if (right) view.place(w + 4, 20, lamp);
		if (tall) view.geometry.add(23, 55, 0, 8, 48, tall, slab);
		Hd_atmosphere sky(night);
		const Hd_lightmap lights(room.data(), pitch, w, h, night, &sky, 123, &view);
		return red(lights, 48, 32);
	};
	assert(sample(0, true, false) > 24);
	assert(sample(4, true, false) == sample(0, true, false));
	assert(sample(24, true, false) == 24);
	assert(sample(24, false, true) > 24);
	assert(sample(24, true, true) == sample(24, false, true));
}

static void check_contacts() {
	using Color = Hd_lighting::Color;
	constexpr int w = 96, h = 80, pitch = w + 2;
	Hd_frame slab{};
	slab.width = slab.height = 96;
	slab.left = slab.above = 95;
	slab.cells.resize(96 * 96);
	for (auto& c : slab.cells) c.valid = true;
	Hd_world_lights view;
	auto& scene = view.geometry;
	const auto reset = [&] {
		view.begin(w, h);
		scene.begin(w, h, 32);
	};
	const auto at = [&](int x, int y) {
		const auto& field = scene.ambient_occlusion();
		return field.empty() ? 0 : int(field[y * w + x]);
	};
	reset();
	assert(at(48, 40) == 0);
	scene.add(47, 79, 0, 8, 80, 20, slab);
	const int floor = at(48, 40);
	assert(floor > 48 && floor > at(51, 40) && at(51, 40) > at(56, 40));
	assert(at(56, 40) > 0 && at(66, 40) == 0);
	assert(at(25, 40) == 0);    // Flat top, open to the sky.
	assert(at(47, 40) > at(37, 40));    // Foot of the exposed wall face.
	scene.update_sun(540, 205);
	assert(at(48, 40) == floor);    // Cached horizon is independent of time.
	scene.add(95, 47, 0, 80, 8, 20, slab);
	assert(at(48, 48) > floor && at(48, 48) <= 127);
	reset();
	assert(at(48, 48) == 0);
	scene.add(31, 63, 16, 8, 80, 8, slab);
	assert(at(48, 40) == 0);    // Clear floor below a high lintel.
	scene.add(47, 79, 0, 8, 80, 4, slab);
	assert(at(48, 40) > 0 && at(48, 40) < floor);
	reset();
	scene.crown(95, 79, 0, slab);
	assert(scene.surface(20, 20) == 32 && at(20, 20) == 0);
	reset();
	scene.add(47, 79, 120, 8, 80, 8, slab);
	assert(scene.surface(39, 40) == 128 && at(39, 40) == 0);
	reset();
	scene.add(47, 79, 0, 8, 80, 20, slab);
	scene.add(69, 39, 0, 8, 8, 16, slab, true);
	assert(at(68, 38) == 0);    // No darkening on the actor itself.
	std::vector<Hd_cell> cells(h * pitch);
	for (auto& c : cells) c.valid = true;
	Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {239, 239, 239};
	pal[123] = {158, 158, 158};
	const Hd_lighting light(pal);
	const auto render = [&](bool enabled) {
		Hd_atmosphere ambient(light);
		return Hd_lightmap(cells.data(), pitch, w, h, light, &ambient, 1500, &view, nullptr, nullptr, nullptr, enabled);
	};
	const Color stone{135, 130, 125};
	const auto lit = render(true);
	assert(lit.apply(48, 40, 0, 0, stone).r < render(false).apply(48, 40, 0, 0, stone).r);
	cells[40 * pitch + 48].elevation = Hd_cell::water;
	cells[41 * pitch + 48].elevation = 2;
	cells[42 * pitch + 48].valid = false;
	cells[43 * pitch + 48].elevation = Hd_cell::torch;
	cells[43 * pitch + 48].glow = 171;
	const auto on = render(true), off = render(false);
	for (int y = 40; y <= 43; ++y) assert(on.shade(48, y) == 0);
	assert(on.incident(49, 43) > 0 && on.incident(49, 43) == off.incident(49, 43));
	// Total darkness isolates the contribution from the torch itself.
	assert(on.apply(49, 43, 2, 1, {}, stone).r == off.apply(49, 43, 2, 1, {}, stone).r);
	// A low painted prop without a solid footprint leaves no stale
	// shadow after it moves, and does not obstruct a ray.
	reset();
	cells[20 * pitch + 20].elevation = 1;
	assert(render(true).shade(21, 21) > 0);
	assert(render(true).shade(19, 19) == 0);
	assert(!scene.blocked({15, 20, 1}, {25, 20, 1}));
	cells[20 * pitch + 20].elevation = 0;
	cells[20 * pitch + 30].elevation = 1;
	const auto moved = render(true);
	assert(moved.shade(21, 21) == 0 && moved.shade(31, 21) > 0);
	cells[20 * pitch + 30].elevation = Hd_cell::leaves | 1;
	assert(render(true).shade(31, 21) == 0);
}

static void check_dimensional_shadows() {
	Hd_frame panel{};
	panel.width = panel.height = 64;
	panel.left = panel.above = 63;
	panel.cells.resize(64 * 64);
	for (auto& cell : panel.cells) {
		cell.valid = true;
	}
	Hd_shadows scene;
	auto reset = [&](int time = -1) { scene.begin(96, 80, Hd_world_lights::margin, time); };
	reset();
	// A four-pixel sill and an elevated lintel share the same footprint.
	scene.add(47, 55, 0, 8, 32, 4, panel);
	scene.add(31, 39, 16, 8, 32, 8, panel);
	assert(scene.blocked({12, 40, 2}, {72, 40, 2}));
	assert(!scene.blocked({12, 40, 10}, {72, 40, 10}));
	assert(scene.blocked({12, 40, 20}, {72, 40, 20}));
	assert(!scene.blocked({12, 40, 26}, {72, 40, 26}));
	// A high light clears a stool. A low one leaves the same stone dark.
	assert(!scene.blocked({12, 40, 0}, {72, 40, 22}));
	assert(scene.blocked({12, 40, 0}, {72, 40, 6}));
	assert(!scene.blocked({12, 40, 0}, {30, 40, 6}));
	assert(!scene.blocked({12, 64, 0}, {72, 64, 6}));
	// Reconstruct the top surface and the near face from the oblique view.
	assert(scene.surface(20, 20) == 24);
	assert(scene.surface(27, 20) == 21);
	assert(scene.surface(4, 4) == 0);
	reset();
	scene.add(43, 47, 12, 32, 32, 0, panel);
	assert(scene.surface(31, 32) == 12);
	assert(scene.blocked({36, 40, 0}, {36, 40, 28}));
	assert(!scene.blocked({8, 40, 6}, {70, 40, 6}));
	assert(!scene.blocked({36, 40, 12}, {36, 40, 28}));
	// Light and wall both outside the viewport. An opening in the current
	// frame transmits light even if the collision box spans the gap.
	reset();
	scene.add(-9, 55, 0, 8, 32, 20, panel);
	assert(scene.blocked({22, 40, 0}, {-36, 40, 14}));
	for (auto& cell : panel.cells) {
		cell.valid = false;
	}
	reset();
	scene.add(-9, 55, 0, 8, 32, 20, panel);
	assert(!scene.blocked({22, 40, 0}, {-36, 40, 14}));
	for (auto& cell : panel.cells) {
		cell.valid = true;
	}
	// The sun crosses the same post from east to west. Interiors receive
	// no directional pass, and a new paint clears the previous geometry.
	for (int time : {-1, 420, 1020}) {
		reset(time);
		scene.add(47, 47, 0, 8, 8, 20, panel);
		assert(scene.sunlit() == (time >= 0));
		assert(scene.sun_shadow(28, 50) == (time == 420));
		assert(scene.sun_shadow(60, 50) == (time == 1020));
		scene.update_sun(420, 256);
		assert(scene.sunlit() == (time >= 0));
		if (time >= 0) {
			assert(scene.sun_shadow(4, 59));
			scene.update_sun(420, 0);
			assert(!scene.sun_shadow(4, 59));
		}
	}
	reset();
	assert(!scene.blocked({12, 40, 2}, {72, 40, 2}));
	// A flat patch can bypass the wide filter, but a single shaded
	// pixel even in the far corner still contributes to the penumbra.
	std::array<unsigned char, 25> mask{};
	const auto soft = [&] { return scene.filtered(mask.data(), 5, 21, 22, 19, 20, 23, 24, 256); };
	assert(soft() == 0);
	mask[24] = 255;
	assert(soft() == 255 / 81);
	mask.fill(255);
	assert(soft() == 255);
	scene.crown(63, 63, 0, panel);
	assert(scene.blocked({40, 40, 8}, {40, 40, 52}));
	assert(!scene.blocked({10, 40, 16}, {60, 40, 16}));
}

static void check_lightning() {
	constexpr int w = 128, h = 96;
	Hd_lighting::Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	const Hd_lighting night(pal);
	const Hd_atmosphere sky(night);
	Hd_mist cover;
	Hd_shadows scene;
	Hd_lightning storm;
	auto view = [&](int x, int y) {
		scene.begin(w, h, Hd_world_lights::margin);
		cover.begin(w, h, x, y, 720, false);
		storm.begin(w, h, x, y);
	};
	auto draw = [&](int t) { return storm.prepare(t, w, h, scene, cover, sky, 198); };
	auto blue = [&](int x, int y) {
		return storm.apply(x, y, 1, 2, {32, 40, 50}, {100, 104, 109}, nullptr).b;
	};
	view(0, 0);
	assert(!draw(0));
	const auto boom = storm.strike(1000, 1, scene, cover);
	assert(boom.delay > 0 && boom.delay < 400 && boom.balance > 0);
	assert(draw(1050));
	const int peak = blue(85, 80);
	assert(peak > 50);
	std::vector<int> original;
	for (int y = 0; y < h; ++y) {
		for (int x = 0; x < w; ++x) original.push_back(blue(x, y));
	}
	assert(std::count(original.begin(), original.end(), 255) > 8);
	// A camera pan across the seam must carry both the bolt and its light.
	view(24576 - 3, 5);
	assert(draw(1050));
	for (int y = 0; y < h - 5; ++y) {
		for (int x = 3; x < w; ++x) assert(blue(x, y) == original[(y + 5) * w + x - 3]);
	}
	view(0, 0);
	cover.shelter(0, 0, 45, h);
	assert(draw(1050) && blue(22, 44) == 50);
	assert(!storm.strike(1130, 2, scene, cover).delay);
	assert(draw(1240) && blue(85, 80) > 50 && blue(85, 80) < peak);
	assert(!draw(1620) && !storm.active());

	// A remote flash from the opposite bank reverses a wall's shadow.
	view(0, 0);
	Hd_frame wall{};
	wall.width = wall.height = 128;
	wall.left = wall.above = 127;
	wall.cells.resize(128 * 128);
	for (auto& cell : wall.cells) cell.valid = true;
	scene.add(67, 95, 0, 8, 96, 18, wall);
	const auto far = storm.strike(2000, 8, scene, cover);
	assert(far.delay > 600 && far.balance < 0 && far.percent < boom.percent);
	assert(draw(2050) && blue(41, 45) > blue(87, 45));
	storm.strike(3000, 9, scene, cover);
	assert(draw(3050) && blue(41, 45) < blue(87, 45));
	const int normal = blue(87, 45);
	// A crowd or a cutaway room in the path forces a remote strike.
	view(0, 0);
	wall.height = 12;
	wall.above = 11;
	storm.avoid_actor(127, 17, wall);
	assert(storm.strike(3700, 1, scene, cover).delay > 600);
	view(0, 0);
	cover.shelter(0, 6, w, 12);
	assert(storm.strike(4400, 1, scene, cover).delay > 600);
	storm.configure(35);
	view(0, 0);
	storm.strike(5000, 9, scene, cover);
	assert(draw(5050) && blue(87, 45) > 50 && blue(87, 45) < normal);
	storm.configure(0);
	view(0, 0);
	assert(storm.strike(6000, 9, scene, cover).delay && !draw(6050));
	storm.reset();
	assert(!storm.active());
}

static void check_mist() {
	constexpr int w = 111, h = 71, pitch = w + 3;
	Hd_lighting::Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	const Hd_lighting night(pal);
	Hd_atmosphere sky(night);
	std::vector<Hd_cell> road(h * pitch);
	for (auto& c : road) c.valid = true;
	Hd_shadows scene;
	scene.begin(w, h, Hd_world_lights::margin);
	Hd_lightmap lights(road.data(), pitch, w, h, night, &sky);
	Hd_mist mist;
	auto draw = [&](int t) {
		return mist.prepare(road.data(), pitch, w, h, scene, sky, lights, t, 198);
	};
	auto blue = [&](int x, int y) { return mist.apply(x, y, {}).b; };
	mist.begin(w, h, 0, 0, 720, false);
	assert(!mist.collecting() && !draw(0));
	mist.begin(w, h, 0, 0, 720, true);
	assert(mist.foggy() && !draw(1000));
	assert(draw(2500));
	const int partial = blue(20, 20);
	assert(draw(4000) && blue(20, 20) > partial);
	std::vector<int> initial;
	for (int y = 0; y < h; ++y) {
		for (int x = 0; x < w; ++x) initial.push_back(blue(x, y));
	}
	assert(draw(5000));
	int moving = 0;
	for (int i = 0; i < w * h; ++i) moving += initial[i] != blue(i % w, i / w);
	assert(moving > w * h / 2);
	// Smooth scrolling across the map seam must not slide the banks.
	mist.begin(w, h, 24576 - 3, 5, 720, true);
	mist.shelter(-1, -1, 17, h + 4);
	assert(draw(4000));
	for (int y = 0; y < h - 5; ++y) {
		for (int x = 0; x < w; ++x) {
			assert(blue(x, y) == (x < 16 ? 0 : initial[(y + 5) * w + x - 3]));
		}
	}
	mist.begin(w, h, 0, 0, 720, true);
	road[20 * pitch + 20].elevation = 2;
	assert(draw(4000) && blue(20, 20) < initial[20 * w + 20]);
	mist.begin(w, h, 0, 0, 720, false);
	assert(draw(5000) && !mist.foggy());
	assert(!draw(8000) && !mist.active());

	// At dawn an isolated street tree leaves the pavement clear.
	mist.begin(w, h, 0, 0, 330, false);
	assert(mist.regional());
	mist.object(64, 48, 453);
	assert(!mist.active());
	mist.object(78, 55, 674);
	assert(draw(9500));
	mist.begin(w, h, 0, 0, 330, false);
	mist.object(49, 34, 715);
	assert(draw(9500));
	auto shore = [&](int scroll) {
		mist.begin(w, h, scroll, 0, 330, false);
		for (int j = -6; j < 16; ++j) {
			for (int i = -6; i < 6; ++i) mist.terrain(i * 8 - scroll, j * 8, 22, 0, false);
		}
		assert(draw(9500));
	};
	shore(0);
	int near = 0, far = 0;
	for (int y = 0; y < h; ++y) {
		near += blue(8, y);
		far += blue(w - 1, y);
	}
	assert(near > 0 && !far);
	shore(5);
	for (int y = 0; y < h; ++y) near -= blue(3, y);
	assert(!near);
	mist.reset();
	assert(!mist.active() && !draw(10000));
}

static void check_rain() {
	constexpr int width = 96, height = 64, pitch = width + 3;
	constexpr Hd_lighting::Color gray{120, 120, 120};
	std::vector<Hd_cell> road(height * pitch);
	for (auto& c : road) c.valid = true;
	Hd_shadows scene;
	scene.begin(width, height, Hd_world_lights::margin);
	Hd_rain rain;
	auto render = [&](int x, int drops, int ticks, bool cutaway) {
		rain.begin(width, height, x, 0, drops);
		rain.rectangle(-8, -8, width + 16, height + 16, Hd_rain::stone);
		if (cutaway) rain.rectangle(0, 0, 48, height, Hd_rain::shelter);
		return rain.prepare(road.data(), pitch, width, height, scene, ticks, 240);
	};
	assert(!render(0, 0, 1500, false));
	assert(Hd_rain::terrain(24, false) == Hd_rain::stone);
	assert(Hd_rain::terrain(35, false) == Hd_rain::grass);
	assert(Hd_rain::terrain(24, true) == Hd_rain::water);
	assert(render(0, 200, 2000, true));
	assert(rain.raining() && rain.wetness() == 256);
	const auto sample = [&](int x, int y) {
		return rain.apply(x / 4, y / 4, x % 4, y % 4, gray).r;
	};
	// A concealed roof intercepts both streaks and ground impacts.
	for (int y = 0; y < height * 4; ++y) {
		for (int x = 0; x < 48 * 4; ++x) assert(sample(x, y) == 120);
	}
	assert(render(-11, 200, 2210, false));
	std::vector<unsigned char> reference;
	for (int y = 0; y < height * 4; ++y) {
		for (int x = 44; x < width * 4; ++x) reference.push_back(sample(x, y));
	}
	// Follow the same stones and airborne drops through a sub-tile pan.
	assert(render(0, 200, 2210, false));
	size_t pos = 0;
	for (int y = 0; y < height * 4; ++y) {
		for (int x = 0; x < width * 4 - 44; ++x) assert(reference[pos++] == sample(x, y));
	}
	assert(render(0, 200, 2270, false));
	pos = 0;
	int changed = 0;
	for (int y = 0; y < height * 4; ++y) {
		for (int x = 0; x < width * 4 - 44; ++x) changed += reference[pos++] != sample(x, y);
	}
	assert(changed > 100);
	assert(render(0, 0, 2270, false));
	assert(!rain.raining() && rain.wetness() == 256);
	int highlights = 0;
	for (int y = 0; y < height; ++y) {
		const int x = 30 + y / 5;
		const int dim = sample(4 * x, 4 * y);
		rain.reflect(x, y, y / 5, y, 0);
		assert(dim == sample(4 * x, 4 * y));
		rain.reflect(x, y, y / 5, y, 255);
		highlights += dim < sample(4 * x, 4 * y);
	}
	assert(highlights > 0);
	assert(render(0, 0, 11270, false) && rain.wetness() == 128);
	assert(!render(0, 0, 20270, false));
	assert(!rain.active());
	// Weather is drawn on the Classic plane even when the HD compositor
	// replaces the drops. Neither the original HD stone nor its neighbors
	// should be lost when switching back and forth.
	Surface surface(8, 8);
	surface.enable_detail();
	surface.fill8(18);
	Hd_frame stone{};
	stone.width = stone.height = 1;
	stone.cells.resize(1);
	stone.cells.front().valid = true;
	stone.samples.resize(1);
	stone.samples.front().pixels.fill(32);
	surface.paint_detail(4, 3, stone);
	assert(surface.samples(4, 3).pixels[0] == 32);
	{
		Image_buffer8::Indexed_weather_scope indexed(surface, true);
		surface.put_pixel8(224, 4, 3);
	}
	assert(surface.get_pixel8(4, 3) == 224);
	assert(surface.samples(4, 3).pixels[0] == 32);
	surface.put_pixel8(15, 4, 3);
	assert(!surface.cell(4, 3).valid);
}

static void check_apparition() {
	unsigned char src[]{251, 0};
	Hd_plane plane(src, 2);
	Hd_frame face;
	face.cells.resize(1);
	face.cells[0].valid = true;
	face.cells[0].glow = 42;
	face.samples.resize(1);
	auto& inks = face.samples.front().pixels;
	inks.fill(hd_color(22, 240, 12, 8));
	inks[1] = inks[8] = 251;
	std::uint32_t pal[256]{}, dst[32]{};
	pal[23] = 0xff180004;
	pal[251] = 0x96ff0808;
	pal[118] = 0xff3cacc0;
	pal[5] = 0xff113377;
	assert(Hd_map::apparition_light(plane, src, 2, 1, 2, pal) == 0);
	plane.paint_samples(src, face, 0, 1);
	const int light = Hd_map::apparition_light(plane, src, 2, 1, 2, pal);
	assert(light > 0 && pal[23] > 0xff900000 && pal[251] == 0x96ff0808);
	Hd_map::render(plane, src, 2, 1, 2, pal, dst, 8, false, light);
	assert((dst[0] >> 24) == 203 && ((dst[0] >> 16) & 255) > 150);
	pal[118] = 0xffefefef;
	assert(Hd_map::apparition_light(plane, src, 2, 1, 2, pal) == 0);
	pal[118] = 0xff3cacc0;
	plane.clear(src, 2);
	assert(Hd_map::apparition_light(plane, src, 2, 1, 2, pal) == 0);
}

static void check_speech() {
	using namespace Hd_speech;
	struct Test_frame {
		bool rle = true, empty = true;
		int width = 1, bytes = 2;
		bool is_rle() const { return rle; }
		bool is_empty() const { return empty; }
		int get_width() const { return width; }
		int get_size() const { return bytes; }
	} marker;
	assert(blank_marker('*', &marker));
	assert(blank_marker('|', &marker));
	assert(!blank_marker(' ', &marker));
	assert(!blank_marker('A', &marker));
	assert(!blank_marker(0, &marker));
	assert(!blank_marker(128, &marker));
	assert(!blank_marker<Test_frame>('*', nullptr));
	marker.empty = false;
	assert(!blank_marker('*', &marker));
	marker.empty = true;
	marker.width = 12;
	assert(!blank_marker('%', &marker));
	marker.width = 1;
	marker.rle = false;
	assert(!blank_marker('*', &marker));
	marker.rle = true;
	marker.bytes = 1;
	assert(!blank_marker('*', &marker));
	assert(Scope::active == Style::none);
	{
		const Scope npc(speaker(false, 1));
		assert(Scope::active == Style::ordinary);
		{
			const Scope guardian(speaker(true, 277));
			assert(Scope::active == Style::guardian);
		}
		assert(Scope::active == Style::ordinary);
		assert(speaker(true, 23) == Style::none);
		assert(speaker(true, 277, true) == Style::none);
		for (int id : {293, 294, 295, 300}) {
			assert(speaker(true, id, true) == Style::guardian);
			assert(speaker(true, id, false) == Style::none);
		}
	}
	assert(Scope::active == Style::none);

	std::ostringstream data;
	data << "exult-bg-speech-4x-v1\n";
	for (int i = 0; i < 30; ++i) {
		data << 0xffd330 << ' ';
	}
	for (int font : {0, 7}) {
		for (int c = 32; c < 128; ++c) {
			data << font << ' ' << c << " 1 2 40 0 -72 " << (c == 32 ? "0 0 -" : "3 1 1f0") << '\n';
		}
	}
	const auto sheet = data.str() + "end\n";
	auto serpent = sheet;
	serpent.replace(serpent.find("-bg-"), 4, "-si-");
	std::istringstream si_sheet(serpent), wrong_game(serpent);
	assert(Hd_speech::read(si_sheet, 65536, true));
	assert(!Hd_speech::read(wrong_game, 65536));
	// Both game fonts omit the invisible '*' from their HD sheets.
	auto marked = sheet;
	for (const auto* row : {"\n0 42 ", "\n7 42 "}) {
		const auto pos = marked.find(row);
		assert(pos != std::string::npos);
		marked.erase(pos, marked.find('\n', pos + 1) - pos);
	}
	std::istringstream with_markers(marked);
	assert(Hd_speech::read(with_markers, 65536));
	assert(!(*book)[0].glyphs['*'].advance && !(*book)[1].glyphs['*'].advance);
	auto broken = marked;
	const auto pos = broken.find("\n0 65 ");
	broken.erase(pos, broken.find('\n', pos + 1) - pos);
	std::istringstream missing_letter(broken);
	assert(!Hd_speech::read(missing_letter, 65536) && !book);
	std::istringstream valid(sheet);
	const auto bytes = Hd_speech::read(valid, 65536);
	assert(bytes == sizeof(Book) + 2 * 95 * 2);
	const auto& glyph = (*book)[1].glyphs['H'];
	assert(glyph.pixel(0) == 1 && glyph.pixel(1) == 15 && glyph.pixel(2) == 0);

	unsigned char src[]{255};
	Hd_plane plane(src, 1);
	Hd_frame text{};
	text.cells.resize(1);
	text.cells[0].valid = true;
	text.samples.resize(1);
	text.samples[0].pixels.fill((*book)[0].ink[1]);
	plane.paint_samples(src, text, 0, 1);
	std::uint32_t pal[256]{}, dst[16]{};
	pal[5] = 0xff101123;
	pal[118] = 0xff3cacc0;
	pal[15] = 0xffffffff;
	Hd_map::render(plane, src, 1, 1, 1, pal, dst, 4);
	assert(dst[0] == 0xffffd330);
	pal[15] = 0xff000000;
	Hd_map::render(plane, src, 1, 1, 1, pal, dst, 4);
	assert(dst[0] == 0xff000000);
	std::istringstream tight(sheet), incomplete(data.str()), trailing(sheet + "bad");
	assert(!Hd_speech::read(tight, bytes - 1) && !book);
	assert(!Hd_speech::read(incomplete, bytes) && !book);
	assert(!Hd_speech::read(trailing, bytes) && !book);
}

static void check_inventory_letters() {
	Hd_glyphs atlas;
	Hd_frame glyph{};
	unsigned char original[]{0};
	// One logical column. A bit at either end of the top row and one
	// in the last row check both byte order and vertical cell order.
	const auto rows = "81" + std::string(124, '0') + "02";
	const auto entry = "65 1 50c5d1f " + rows + "\n";
	std::istringstream input("127 1 0 0\n66 1 0 xx\n" + entry + entry);
	assert(atlas.read(input, 128) == 64);
	assert(atlas.expand(65, 1, original, 1, glyph));
	assert(glyph.samples[0].pixels[0] == 0 && glyph.samples[0].pixels[7] == 0);
	assert(glyph.samples[0].pixels[1] == 255 && glyph.samples[7].pixels[62] == 0);
	assert(!atlas.expand(65, 2, original, 1, glyph));
	assert(!atlas.expand(66, 1, original, 1, glyph));
	original[0] = 1;
	assert(!atlas.expand(65, 1, original, 1, glyph));
	std::istringstream tiny(entry);
	assert(!atlas.read(tiny, 63));
	// Font 5 uses six logical rows and a four-pixel baseline.
	const auto small = "65 1 50c5d1f 81" + std::string(92, '0') + "02\n";
	std::istringstream spell(entry + small + "57" + small.substr(2));
	assert(atlas.read(spell, 96, Hd_glyphs::Style::spell) == 96);
	original[0] = 0;
	assert(atlas.expand(65, 1, original, 1, glyph));
	assert(glyph.height == 6 && glyph.above == 4 && glyph.samples.size() == 6);
	assert(glyph.samples[5].pixels[62] == 0);
	assert(atlas.expand(57, 1, original, 1, glyph));
	assert(glyph.height == 6 && glyph.above == 7);
	// Page numbers keep their baseline. The same runes on a wooden
	// board and on a scroll share a mask, but only wood has a bevel.
	std::istringstream page("57" + small.substr(2));
	assert(atlas.read(page, 48, Hd_glyphs::Style::page) == 48);
	assert(atlas.expand(57, 1, original, 1, glyph));
	assert(glyph.above == 4 && glyph.samples[0].pixels[0] == hd_color(0, 43, 24, 17));
	const auto rune = "97 1 50c5d1f 80" + std::string(350, '0') + "\n";
	std::istringstream board(rune);
	assert(atlas.read(board, 176, Hd_glyphs::Style::wood) == 176);
	assert(atlas.expand(97, 1, original, 1, glyph));
	assert(glyph.above == 19 && glyph.height == 22 && glyph.samples[0].pixels[26] != 255);
	assert(atlas.expand(97, 1, original, 1, glyph, true));
	assert(glyph.samples[0].pixels[26] == 255);
	for (auto material : {Hd_glyphs::Style::stone, Hd_glyphs::Style::brass}) {
		std::istringstream sign("97 1 50c5d1f 80" + std::string(222, '0') + "\n");
		assert(atlas.read(sign, 112, material) == 112);
		assert(atlas.expand(97, 1, original, 1, glyph));
		assert(glyph.height == 14 && glyph.above == 13 && glyph.samples[0].pixels[26] != 255);
	}
	std::istringstream short_budget(small);
	assert(!atlas.read(short_budget, 47, Hd_glyphs::Style::spell));
}

static void check_water() {
	using Color = Hd_lighting::Color;
	auto same = [](Color a, Color b) { return a.r == b.r && a.g == b.g && a.b == b.b; };
	assert(Hd_water::water_art(8) && Hd_water::water_art(893) && Hd_water::water_art(1020));
	assert(!Hd_water::water_art(367) && !Hd_water::water_art(889));
	constexpr int w = 54, h = 42, pitch = w + 5;
	Color pal[256]{};
	pal[5] = {72, 99, 131};
	pal[118] = {239, 239, 239};
	pal[123] = {158, 158, 158};
	pal[35] = {182, 81, 32};
	pal[82] = {17, 75, 119};
	Hd_lighting lighting(pal);
	Hd_atmosphere sky(lighting);
	Hd_world_lights world;
	world.begin(w, h);
	world.geometry.begin(w, h, 8, 750);
	std::vector<Hd_cell> grid(h * pitch);
	for (auto& pixel : grid) {
		pixel.valid = true;
		pixel.pixels.fill(82);
	}
	Hd_water surface;
	auto paint = [&](int x, int y, int ticks = 6200, bool rain = false, bool flash = false) {
		surface.begin(w, h, x, y, 750, true);
		const Hd_lightmap lights(grid.data(), pitch, w, h, lighting, &sky, ticks, &world);
		return surface.prepare(grid.data(), nullptr, pitch, w, h, sky, lights, world.geometry,
							   lighting, pal, ticks, rain, flash, 239);
	};
	// Untagged blue surfaces should cost no ongoing presentations.
	assert(!paint(0, 0) && !surface.active());
	for (auto& pixel : grid) Hd_water::tag(pixel, 8);
	assert(paint(0, 0) && surface.active());
	auto sample = [&](int x, int y) { return surface.apply(x, y, 1, 2, pal[82]); };
	std::vector<Color> original;
	for (int x = 8; x < 50; ++x) original.push_back(sample(x, 16));
	paint(5, 2);
	for (int x = 8; x < 50; ++x) assert(same(original[x - 8], sample(x - 5, 14)));
	paint(24576, -24576);
	for (int x = 8; x < 50; ++x) assert(same(original[x - 8], sample(x, 16)));
	auto changed = [&]() {
		int n = 0;
		for (int x = 8; x < 50; ++x) n += !same(original[x - 8], sample(x, 16));
		return n;
	};
	paint(0, 0, 6650);
	assert(changed() > 15);
	paint(0, 0, 6200, true);
	assert(changed() > 15);
	for (int y = 6; y <= 13; ++y) {
		for (int x = 0; x < w; ++x) {
			auto& planks = grid[y * pitch + x];
			planks.elevation = 0;
			planks.pixels.fill(35);
		}
	}
	auto& edge = grid[27 * pitch + 21];
	edge.pixels[9] = 136;
	paint(0, 0);
	assert(!surface.covers(26, 13) && sample(26, 16).r > original[18].r);
	assert(same(pal[82], sample(21, 27)));
	for (auto& c : grid) c.valid = false;
	assert(!paint(0, 0) && !surface.active());
	surface.reset();
	assert(!surface.active());
}

static void check_caverns() {
	using Color = Hd_lighting::Color;
	using Cave = Hd_cavern;
	Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {238, 238, 238};
	pal[123] = {157, 157, 157};
	const Hd_lighting original(pal);
	Cave cave;
	const auto grade = [&](Cave::Level level, int time, bool normal = true, int peak = 238) {
		auto lighting = original;
		cave.grade(lighting, level, peak, time, normal);
		return lighting.curve[158];
	};
	const Color day = grade(Cave::outside, 100);
	assert(grade(Cave::dark, 200).r == day.r && cave.active());
	const Color halfway = grade(Cave::dark, 600);
	const Color night = grade(Cave::dark, 1000);
	assert(!cave.active() && night.b > night.g && night.g > night.r);
	assert(night.r < halfway.r && halfway.r < day.r);
	const Color candle = grade(Cave::candle, 1100);
	const Color torch = grade(Cave::single, 1200);
	const Color party = grade(Cave::many, 1300);
	assert(night.g < candle.g && candle.g < torch.g && torch.g < party.g && party.g < day.g);
	assert(grade(Cave::outside, 1400).b == party.b && cave.active());
	assert(grade(Cave::outside, 1960).b == day.b && !cave.active());
	assert(grade(Cave::dark, 2000, false).r == day.r && !cave.active());
	assert(grade(Cave::dark, 2010, true, 99).b < night.b);
	assert(grade(Cave::dark, 2020).b == night.b);

	constexpr int w = 96, h = 64;
	std::vector<Hd_cell> cells(w * h);
	std::vector<Hd_samples> samples(w * h);
	for (auto& c : cells) c.valid = true;
	Hd_shadows scene;
	scene.begin(w, h, 16);
	const Hd_lightmap lights(cells.data(), w, w, h, original);
	const auto paint = [&](int t) {
		assert(cave.prepare(cells.data(), samples.data(), w, w, h, scene, lights, t));
	};
	const auto at = [&](int x, int y) { return cave.apply(x, y, 0, 0, {52, 52, 52}); };
	cave.begin(w, h, 0, 0);
	paint(0);
	assert(!cave.active() && at(32, 32).r == 52);
	Hd_frame crystal{};
	crystal.width = crystal.height = 1;
	crystal.cells.resize(1);
	crystal.cells[0].valid = true;
	crystal.samples.resize(1);
	crystal.samples[0].pixels.fill(hd_color(37, 90, 186, 230));
	assert(Cave::source(746, 0) && Cave::source(895, 11) && !Cave::source(825, 0));
	assert(!Cave::source(990, 0) && Cave::source(990, 1));
	cave.object(32, 32, 0, 746, crystal);
	paint(10);    // Covered crystal.
	assert(!cave.active() && !cave.luminous(32, 32) && at(32, 32).b == 52);
	cells[32 * w + 32].sampled = true;
	samples[32 * w + 32] = crystal.samples[0];
	paint(20);
	assert(cave.active() && at(36, 32).b > at(36, 32).r && at(64, 32).b == 52);
	assert(cave.luminous(32, 32) && !cave.luminous(36, 32));
	assert(cave.apply(32, 32, 0, 0, {30, 50, 70}, {90, 186, 230}).b == 230);
	assert(cave.apply(32, 32, 0, 0, {}).b == 0);
	cave.begin(w, h, 0, 0);
	cave.object(32, 32, 0, 895, crystal);
	paint(30);
	const Color fire = at(48, 32);
	assert(fire.r > fire.g && fire.g > fire.b);
	for (int i = 0; i < 64; ++i) cave.object(32, 32, 0, 895, crystal);
	paint(30);
	assert(at(48, 32).r == fire.r);
	Hd_frame wall{};
	wall.width = wall.height = 64;
	wall.above = wall.left = 63;
	wall.cells.assign(64 * 64, cells[0]);
	scene.add(43, 63, 0, 4, 64, 20, wall);
	paint(30);
	assert(at(48, 32).r < fire.r && at(48, 32).r == at(48, 32).b);
	scene.begin(w, h, 16);
	cave.begin(w, h, 0, 0);
	cells[32 * w + 32].elevation = Hd_cell::basin;
	paint(450);
	const Color pool = at(36, 32);
	assert(cave.active() && pool.b > pool.r && at(95, 32).b == 52);
	assert(cave.affects(36, 32) && !cave.affects(95, 32));
	// An odd scroll offset must move the wet edge along with the pool.
	cells[32 * w + 32].elevation = 0;
	cells[29 * w + 27].elevation = Hd_cell::basin;
	cave.begin(w, h, 5, 3);
	paint(450);
	assert(at(31, 29).b == pool.b && at(31, 29).r == pool.r);
	assert(!cave.prepare(cells.data(), nullptr, w, w - 1, h, scene, lights, 450));
	// Open-air fire fields retain the glow without bringing cavern mist
	// to the pool. Daylight reduces the contrast of the same flame.
	assert(Cave::source(895, 10, false) && Cave::source(746, 0, false));
	grade(Cave::outside, 3000);
	grade(Cave::outside, 3600);
	cave.begin(w, h, 0, 0);
	assert(!cave.prepare(cells.data(), samples.data(), w, w, h, scene, lights, 30));
	cave.object(32, 32, 0, 895, crystal);
	paint(30);
	const auto lit = at(88, 32);
	assert(lit.r > lit.g && lit.g >= lit.b);
	assert(cave.prepare(cells.data(), samples.data(), w, w, h, scene, lights, 30, false, 64));
	assert(at(88, 32).r < lit.r && at(31, 29).r > at(31, 29).b);
}

static void check_magic() {
	using Color = Hd_lighting::Color;
	using namespace Hd_magic;
	// The two archives overlap numerically. Smoke, notes, ordinary
	// weapons, inactive machinery and mundane ammunition stay dark.
	assert(!world(1, 0) && sprite(1, 0) && !sprite(3, 0) && !sprite(24, 0));
	assert(!equipment(599) && equipment(707) && equipment(551) && equipment(859));
	assert(!world(990, 0) && world(990, 1) && !world(856, 12));
	assert(!projectile(722) && !projectile(723) && projectile(856));
	assert(world(779, 0).power < world(779, 4).power && world(157, 2).radius < world(157, 6).radius);
	assert(sprite(1, 3).power > sprite(1, 0).power && sprite(4, 12).power < sprite(4, 6).power);
	constexpr int w = 156, h = 80, pitch = w + 5;
	Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	Hd_lighting lighting(pal);
	std::vector<Hd_cell> cells(pitch * h);
	std::vector<Hd_samples> samples(pitch * h);
	for (auto& c : cells) c.valid = true;
	Hd_frame art{};
	art.width = art.height = 1;
	art.cells.assign(1, cells.front());
	art.samples.resize(1);
	art.samples.front().pixels.fill(hd_color(41, 155, 128, 240));
	Hd_cavern local;
	Hd_shadows scene;
	scene.begin(w, h, 192);
	Hd_lightmap lights(cells.data(), pitch, w, h, lighting);
	auto start = [&](int origin = 0) {
		local.begin(w, h, origin, 0);
		local.grade(lighting, Hd_cavern::outside, 239, 0, true);
	};
	auto add = [&](int x, Light light) {
		local.object(x, 40, 0, 0, art, light);
		if (x >= 0) {
			cells[40 * pitch + x].sampled = true;
			samples[40 * pitch + x] = art.samples.front();
		}
	};
	auto render = [&](int strength = 256) {
		return local.prepare(cells.data(), samples.data(), pitch, w, h, scene, lights, 0, false, strength);
	};
	auto at = [&](int x) { return local.apply(x, 40, 0, 0, {29,29,29}, {135,135,135}); };
	start();
	add(32, world(777, 6));
	assert(render() && local.active() && local.luminous(32, 40));
	const Color gate_light = at(80);
	assert(gate_light.b > gate_light.g && gate_light.g > gate_light.r && at(141).b < gate_light.b);
	assert(local.apply(80, 40, 0, 0, {}, {200,200,200}).b == 0);
	assert(render(40) && at(80).b < gate_light.b);
	// Scroll through the viewport boundary with a sub-grid offset.
	start(39);
	add(-7, world(777, 6));
	assert(render() && at(41).b == gate_light.b);
	start();
	add(32, world(776, 4));
	assert(render() && at(80).r > at(80).b);
	cells[40 * pitch + 32].sampled = false;
	assert(render() && !local.active() && !local.affects(80, 40));
	start();
	add(24, projectile(856));
	assert(render() && at(36).r > at(36).b);
	start();
	add(127, projectile(856));
	assert(render() && at(36).r == 29 && at(128).r > 29);
	start();
	assert(!render());
	// A small sparkle illuminates only its own HD samples. A covered
	// corner of the same cell should retain the surrounding floor.
	start();
	art.samples[0].pixels.fill(255);
	art.samples[0].cover(0, hd_color(41, 155, 128, 240));
	add(32, sprite(13, 3));
	assert(render() && local.luminous(32, 40));
	assert(local.apply(32, 40, 0, 0, {20, 20, 20}, {200, 200, 200}).r == 200);
	assert(local.apply(32, 40, 3, 3, {20, 20, 20}, {200, 200, 200}).r < 200);
	art.samples[0].pixels.fill(hd_color(41, 155, 128, 240));
	start();
	Hd_frame wall{};
	wall.width = wall.height = 80;
	wall.above = wall.left = 79;
	wall.cells.assign(80 * 80, cells.front());
	scene.add(87, 79, 0, 8, h, 24, wall);
	add(42, world(777, 5));
	assert(render() && at(62).b > 29 && at(108).b == 29);
	// An energy barrier emits from its top, clear of its own volume.
	start();
	scene.begin(w, h, 192);
	scene.add(55, 53, 0, 24, 24, 20, wall);
	local.object(40, 40, 0, 768, art, world(768, 1), 20);
	cells[40 * pitch + 40].sampled = true;
	samples[40 * pitch + 40] = art.samples.front();
	assert(render() && at(68).r > 29 && at(84).r > 29);
	local.grade(lighting, Hd_cavern::outside, 239, 100, false);
	assert(!render());
}

static void check_wilderness() {
	using Air = Hd_wilderness;
	using Color = Hd_lighting::Color;
	assert(Air::pollen_level(720) == 1 && Air::pollen_level(1200) == 0);
	assert(Air::firefly_level(1240) == 1 && Air::firefly_level(720) == 0);
	assert(Air::firefly_level(1439.99) == Air::firefly_level(0));
	assert(Air::firefly_level(1200) > 0 && Air::firefly_level(1200) < 1);
	Hd_frame art{};
	art.width = art.height = 4;
	art.samples.resize(16);
	art.cells.resize(16);
	for (auto& c : art.cells) c.valid = true;
	for (auto& a : art.samples) a.pixels.fill(hd_color(170, 62, 122, 33));
	art.samples[1].pixels.fill(hd_color(65, 69, 46, 32));
	art.samples[2].pixels.fill(hd_color(35, 211, 114, 24));
	art.cells[0].elevation = 1;
	Air::tag(art, 185, 0);    // Dead trees and wood stay still.
	assert(art.cells[0].material() == Hd_cell::ordinary);
	Air::tag(art, 670, 0);
	assert(art.cells[0].material() == Hd_cell::leaves && art.cells[0].height() == 1);
	assert(art.cells[1].material() == Hd_cell::ordinary && art.cells[2].material() == Hd_cell::autumn);
	assert(art.cells.back().material() == Hd_cell::ordinary && !art.cells[0].light_source());
	Hd_world_lights world;
	constexpr int w = 128, h = 128, pitch = w + 3, k = Hd_cell::scale;
	world.begin(w, h);
	world.geometry.begin(w, h, 12, 720);
	assert(!world.place(40, 45, art));
	std::vector<Hd_cell> cells(h * pitch);
	for (auto& c : cells) c.valid = true;
	Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	const Hd_lighting lighting(pal);
	Hd_atmosphere sky(lighting, true, 0, 0, 6);
	assert(sky.enabled());
	const Hd_lightmap lights(cells.data(), pitch, w, h, lighting);
	Air air;
	pal[118] = {239, 239, 239};
	pal[123] = {158, 158, 158};
	const Hd_atmosphere day(Hd_lighting(pal), true, 720, 0, 6);
	assert(day.sun() > 0);
	const auto render = [&](int minute, int ticks, bool rain = false, bool parallel = false, bool pattern = false) {
		std::vector<unsigned> pixels(w * h * k * k, 0x1a2635);
		if (pattern) for (unsigned i = 0; i < pixels.size(); ++i) pixels[i] = (i * 232131u) & 0xffffffu;
		const auto read = [&](int x, int y) {
			assert(x >= 0 && y >= 0 && x < w * k && y < h * k);
			const auto c = pixels[y * w * k + x];
			return Color{static_cast<unsigned char>(c >> 16), static_cast<unsigned char>(c >> 8), static_cast<unsigned char>(c)};
		};
		const auto write = [&](int x, int y, Color c) {
			assert(x >= 0 && y >= 0 && x < w * k && y < h * k);
			pixels[y * w * k + x] = (c.r << 16) | (c.g << 8) | c.b;
		};
		air.draw(cells.data(), pitch, world.geometry, lights, minute == 720 ? day : sky,
				 ticks, minute, 235, rain, read, write, parallel);
		return pixels;
	};
	const auto empty = render(0, 2470);
	const auto bog = [&](int scroll) {
		air.begin(w, h, scroll, 0, 0, 0);
		for (int y = -16; y < h + 16; y += 8) for (int x = -16; x < w + 16; x += 8) {
			air.marsh(x - (scroll & 7), y);
		}
	};
	bog(0);
	const auto still = render(0, 2470);
	assert(still != empty && render(0, 2580) != still);
	assert(render(720, 2470) == empty && render(0, 2470, true) == empty);
	bog(3072 * 8);
	assert(render(0, 2470) == still);
	bog(2);
	const auto moved = render(0, 2470);
	for (int j = 0; j < h * k; ++j) for (int i = 0; i < (w - 2) * k; ++i) {
		assert(moved[j * w * k + i] == still[j * w * k + i + 2 * k]);
	}
	for (auto& c : cells) c.elevation = 2;
	assert(render(0, 2470) == empty);
	air.begin(w, h, 0, 0, 2, -1);
	for (auto& c : cells) c.elevation = Hd_cell::flowers;
	assert(render(720, 2470) != empty && render(720, 2470, true) == empty);
	for (auto& c : cells) c.elevation = Hd_cell::evergreen;
	assert(render(720, 2470) == empty);    // No broad leaves from conifers.
	const auto pine = render(720, 2470, false, false, true);
	assert(pine != render(720, 2670, false, false, true));
	assert(pine == render(720, 2470, false, true, true));
	for (auto& c : cells) c.elevation = Hd_cell::autumn;
	assert(render(720, 2470) != empty && render(720, 2470) == render(720, 2470, false, true));
	air.clear();
	assert(!air.matches(w, h) && render(0, 2470) == empty);
}

static void check_fire() {
	using Color = Hd_lighting::Color;
	constexpr int w = 80, h = 80, pitch = w + 3, k = Hd_cell::scale, stride = w * k;
	Hd_world_lights view;
	view.begin(w, h);
	view.geometry.begin(w, h, 12);
	std::vector<Hd_cell> cells(pitch * h);
	std::vector<Hd_samples> samples(pitch * h);
	for (auto& cell : cells) cell.valid = true;
	Hd_fire fire;
	const auto render = [&](int ticks, bool rain = false, int peak = 240, bool parallel = false) {
		std::vector<unsigned> pixels(stride * h * k, 0x292738);
		const auto read = [&](int x, int y) {
			assert(x >= 0 && x < stride && y >= 0 && y < h * k);
			const auto p = pixels[y * stride + x];
			return Color{static_cast<unsigned char>(p >> 16), static_cast<unsigned char>(p >> 8), static_cast<unsigned char>(p)};
		};
		const auto write = [&](int x, int y, Color c) {
			assert(x >= 0 && x < stride && y >= 0 && y < h * k);
			pixels[y * stride + x] = (c.r << 16) | (c.g << 8) | c.b;
		};
		fire.draw({cells.data(), samples.data(), pitch, w, h, view.geometry}, ticks, {175, 194, 210},
				  peak, rain, read, write, parallel);
		return pixels;
	};
	Hd_frame art{};
	art.width = art.height = 1;
	art.cells.resize(1);
	assert(!view.place(56, 64, art));
	auto& c = art.cells[0];
	c.valid = true;
	c.elevation = Hd_cell::hearth;
	c.glow = 160;
	const auto lamp = *view.place(56, 64, art);
	const auto empty = render(1200);
	fire.source(lamp, 825, 0, 56, 64, 0, 10);
	fire.source(lamp, 739, 4, 56, 64, 0, 10);
	fire.source(lamp, 526, 0, 56, 64, 0, 10);
	fire.source(lamp, 338, 3, 56, 64, 0, 10);
	assert(!fire.active());
	fire.source(lamp, 825, 5, 56, 64, 0, 10);
	assert(render(1200) == empty);    // Hidden under a roof.
	cells[64 * pitch + 56] = c;
	const auto still = render(1200);
	assert(still != empty && render(1250) != still && render(1200) == still);
	assert(still == render(1200, false, 240, true));
	assert(render(1200, true) == still && render(1200, false, 0) == empty);
	fire.outdoors(2, -1);
	assert(render(1200) != still && render(1200, true) != render(1200));

	// Moving the camera translates the same plume without reseeding it.
	fire.clear();
	cells[64 * pitch + 56].glow = 0;
	cells[64 * pitch + 58] = c;
	fire.source(*view.place(58, 64, art), 825, 5, 58, 64, 0, 10);
	const auto shifted = render(1200);
	for (int j = 0; j < h * k; ++j) {
		for (int i = 0; i < stride - 2 * k; ++i) {
			assert(still[j * stride + i] == shifted[j * stride + i + 2 * k]);
		}
	}

	// A visible roof vent above a hidden fire uses ground coordinates.
	// An unlit building or a foreground sprite covering the vent stays clear.
	fire.clear();
	fire.outdoors(-1, 0);
	Hd_frame cap{};
	cap.left = 25;
	cap.above = 11;
	cap.width = 26;
	cap.height = 12;
	cap.samples.resize(cap.width * cap.height);
	cap.samples.back().pixels[0] = 12345;
	const int mouth = 28 * pitch + 40;
	cells[mouth].sampled = true;
	samples[mouth].pixels[0] = 12345;
	fire.stack(40, 28, 24, 982, 1, cap);
	assert(render(1200) == empty);
	fire.source(lamp, 739, 3, 56, 64, 0, 10);
	assert(render(1200) != empty);
	samples[mouth].pixels[0] = 45678;
	assert(render(1200) == empty);
	fire.clear();
	assert(render(1200) == empty);

	// All four edges including the hot refraction and spark halos.
	for (int x : {0, w - 1}) for (int y : {0, h - 1}) {
		cells[y * pitch + x] = c;
		fire.source(*view.place(x, y, art), 825, 5, x, y, 0, 22);
	}
	assert(render(3170) != empty);
}

static void check_moonlight() {
	using Color = Hd_lighting::Color;
	Color pal[256]{};
	pal[5] = {44, 55, 77};
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	const Hd_lighting night(pal);
	const auto at = [&](int d, double time, int cloud = 0, bool fog = false) {
		return Hd_atmosphere(night, true, time, cloud, d, fog);
	};
	auto full = at(1, 0), rose = at(10, 0), blue = at(15, 0), dark = at(6, 0);
	assert(full.moons().direct() == 148);
	assert(!rose.moons().felucca.power && rose.moons().trammel.power > 80);
	assert(!blue.moons().trammel.power && blue.moons().felucca.power == 62);
	assert(!dark.moons().direct() && dark.moons().active());
	assert(!at(-1, 0).moons().active() && !at(1, 720).moons().active());
	assert(!at(0, 1200).moons().active() && !at(1, 300).moons().active());
	assert(!Hd_atmosphere(night, false, 0, 0, 1).moons().active());
	assert(at(1, 0, 256).moons().direct() < 24 && at(1, 0, 0, true).moons().direct() < 38);
	assert(full.emission(180) == dark.emission(180));
	assert(at(0, 1320).moons().trammel.x > 0 && at(1, 120).moons().trammel.x < 0);
	for (int d = 0; d < 28; ++d) {
		auto a = at(d, 1439.96), b = at(d + 1, 0);
		assert(std::abs(a.moons().direct() - b.moons().direct()) <= 2);
		for (int t = 0; t < 1440; t += 17) {
			auto s = at(d, t), next = at(d + 28, t);
			assert(s.moons().direct() == next.moons().direct());
			assert(s.moons().trammel.x == next.moons().trammel.x && s.moons().felucca.z == next.moons().felucca.z);
			assert(s.moons().direct() >= 0 && s.moons().direct() <= 148);
		}
	}
	auto ambient = [&](const Hd_atmosphere& sky) {
		auto light = night;
		sky.ambient(light);
		assert(!light.curve[0].b);
		return light.curve[158];
	};
	assert(ambient(full).r > ambient(dark).r && ambient(dark).b > 80);
	constexpr int w = 80, h = 72, pitch = w + 3;
	std::vector<Hd_cell> cells(pitch * h);
	for (auto& c : cells) c.valid = true;
	Hd_world_lights view;
	view.begin(w, h);
	auto draw = [&](Hd_atmosphere& sky, const Hd_clouds* clouds = nullptr) {
		return Hd_lightmap(cells.data(), pitch, w, h, night, &sky, 0, &view, nullptr, clouds);
	};
	view.geometry.begin(w, h, 128);
	assert(!draw(full).moonlight(20, 20));    // Roof cutaway.
	view.geometry.begin(w, h, 128, 0);
	// Open sea has no occluders but still reflects both moons.
	assert(draw(full).moonlight(20, 20) == 148 && !draw(dark).moonlight(20, 20));
	Hd_clouds clouds;
	clouds.begin(w, h, 0, 0, {4, 2, 5, true});
	clouds.advance(100, w, h);
	assert(clouds.prepare(6100, w, h, view.geometry, full));
	assert(draw(full, &clouds).moonlight(20, 20) < 148);
	const auto warmer = ambient(rose), cooler = ambient(blue);
	assert(warmer.r > cooler.r && warmer.b < cooler.b);
	assert(!draw(full).active(20, 20));    // Unobstructed light is already in the ramp.
	Hd_frame wall{};
	wall.width = wall.height = w;
	wall.above = wall.left = w - 1;
	wall.cells.assign(w * w, cells.front());
	view.geometry.add(w - 1, 39, 0, w, 8, 32, wall);
	const auto shadow = draw(full);
	// This wall blocks Trammel alone. The other moon still reaches
	// the floor, and the two shadow footprints point in opposite directions.
	assert(shadow.moonlight(32, 49) == 62 && shadow.moonlight(32, 70) == 148);
	assert(!draw(rose).moonlight(32, 49) && draw(blue).moonlight(32, 49) == 62);
	const auto lit = ambient(full);
	const auto shaded = shadow.apply(32, 49, 0, 0, lit);
	assert(shaded.r < lit.r && shaded.r * lit.b < shaded.b * lit.r);
	// A stationary view can reuse the masks as clouds pass. Adding a
	// new blocker and then repainting must each invalidate that cache.
	assert(draw(full).moonlight(32, 49) == 62);
	view.geometry.add(w - 1, 63, 0, w, 8, 32, wall);
	// The new wall covers the old sample in projection. Test the
	// previously unobstructed floor just south of the second wall.
	assert(draw(full).moonlight(32, 70) == 62);
	view.geometry.begin(w, h, 128, 0);
	view.geometry.add(w - 1, 8, 0, w, 8, 10, wall);
	assert(draw(full).moonlight(32, 49) == 148 && draw(full).moonlight(32, 70) == 148);
}

static void check_sunlight() {
	using Color = Hd_lighting::Color;
	const auto sample = [](int minute) {
		// Representative non-cycling ramp entries for the same palette
		// transition in opposite directions on either side of midday.
		const auto pair = [](int hour) {
			if (hour == 5 || hour == 20) return std::array<Color, 2>{{{142, 110, 110}, {206, 190, 190}}};
			if (hour < 5 || hour >= 21) return std::array<Color, 2>{{{0, 101, 117}, {60, 182, 198}}};
			return std::array<Color, 2>{{{158, 158, 158}, {239, 239, 239}}};
		};
		const auto a = pair(minute / 60), b = pair(minute / 60 + 1);
		Color pal[256]{};
		pal[5] = {44, 55, 77};
		const auto mix = [&](int i, unsigned char Color::*member) {
			return static_cast<unsigned char>(a[i].*member + (b[i].*member - a[i].*member) * (minute % 60) / 60);
		};
		for (int i = 0; i < 2; ++i) {
			pal[i ? 118 : 123] = {mix(i, &Color::r), mix(i, &Color::g), mix(i, &Color::b)};
		}
		return Hd_lighting(pal);
	};
	const auto painted = [&](int minute, int cloud = 0) {
		auto lighting = sample(minute);
		const Hd_atmosphere sky(lighting, true, minute, cloud);
		assert(sky.enabled());
		sky.ambient(lighting);
		return lighting.curve[158];
	};
	for (int minute : {0, 240, 480, 720, 1020, 1260, 1380}) {
		auto original = sample(minute);
		Hd_atmosphere sky(original);
		sky.ambient(original);
		const auto a = original.curve[158], b = painted(minute);
		assert(a.r == b.r && a.g == b.g && a.b == b.b);
	}
	const auto blue = painted(275), dawn = painted(300), dusk = painted(1200);
	assert(blue.b > blue.r && blue.b > blue.g);
	assert(dawn.r > dawn.b && dawn.b > dawn.g && dawn.g > dusk.g);
	const auto gold = painted(1125), grey = painted(1125, 256);
	assert(gold.r > gold.g && gold.g > gold.b && grey.r < gold.r && grey.b > gold.b);
	const Hd_atmosphere noon(sample(720), true, 720), low(sample(1125), true, 1125);
	const Hd_atmosphere evening(sample(1180), true, 1180), night(sample(1220), true, 1220);
	assert(noon.emission(180) < low.emission(180) && low.emission(180) < evening.emission(180));
	assert(night.emission(180) > evening.emission(180) && night.sun() == 0);
	assert(low.twilight() > 190 && evening.afterglow() > low.afterglow());
	assert(Hd_atmosphere(sample(1125), true, 1125, 256).sun() == 0);
	assert(!Hd_atmosphere(sample(1125), false, 1125).enabled());

	// Sweep through each minute, including the intermediate blue-green
	// ramps that overlap the light spell's white point.
	for (int start : {240, 1020}) {
		auto previous = painted(start);
		for (int t = start + 1; t <= start + 240; ++t) {
			const auto c = painted(t);
			if (t <= 275 || t >= 1215) {
				const Hd_atmosphere sky(sample(t), true, t);
				assert(sky.sun() == 0 && sky.emission(180) >= 157);
			}
			assert(std::abs(c.r - previous.r) <= 5 && std::abs(c.g - previous.g) <= 5 && std::abs(c.b - previous.b) <= 5);
			previous = c;
		}
	}
	auto special = sample(720);
	special.curve[0] = {0, 8, 16};
	special.curve[239] = {176, 232, 244};
	assert(!Hd_atmosphere(special, true, 300).enabled());
	special.curve[0] = {164, 0, 0};
	assert(!Hd_atmosphere(special, true, 1140).enabled());
	special.curve[0] = {};
	special.curve[239] = {};
	assert(!Hd_atmosphere(special, true, 1140).enabled());
	special = sample(720);
	special.monochrome = true;
	assert(!Hd_atmosphere(special, true, 300).enabled());
}

static void check_clouds() {
	constexpr int w = 176, h = 112;
	Hd_lighting::Color pal[256]{};
	pal[5] = {72, 99, 131};
	pal[118] = {239, 239, 239};
	pal[123] = {158, 158, 158};
	Hd_lighting light(pal);
	Hd_atmosphere sky(light);
	Hd_shadows scene;
	scene.begin(w, h, 8, 720);
	Hd_clouds clouds;
	const Hd_cloud_wind broken{2, -1, 5, false}, heavy{2, -1, 5, true};
	const auto paint = [&](int time, int x, int y, Hd_cloud_wind wind) {
		clouds.begin(w, h, x, y, wind);
		return clouds.prepare(time, w, h, scene, sky);
	};
	assert(!paint(100, 0, 0, {}) && !clouds.active());
	assert(!paint(200, 0, 0, broken) && clouds.active());
	assert(paint(700, 0, 0, broken));
	assert(clouds.at(0, 0) <= 43);
	assert(paint(5200, 0, 0, broken));
	std::vector<int> reference;
	for (int y = 0; y < h; ++y) {
		for (int x = 0; x < w; ++x) reference.push_back(clouds.at(x, y));
	}
	const auto range = std::minmax_element(reference.begin(), reference.end());
	assert(*range.second - *range.first > 100);
	// Same instant, different camera and map seam. Even a fractional
	// tile scroll must leave the light on each world point unchanged.
	assert(paint(5200, 24576 + 7, -24576 - 3, broken));
	for (int y = 3; y < h; ++y) {
		for (int x = 0; x < w - 7; ++x) assert(clouds.at(x, y) == reference[(y - 3) * w + x + 7]);
	}
	assert(paint(6200, 0, 0, broken));
	int drift = 0, still = 0;
	for (int y = 0; y < h - 4; ++y) {
		for (int x = 8; x < w; ++x) {
			const int depth = clouds.at(x, y);
			still += std::abs(depth - reference[y * w + x]);
			drift += std::abs(depth - reference[(y + 4) * w + x - 8]);
		}
	}
	assert(still > 0 && drift * 2 < still);
	assert(paint(12200, 0, 0, heavy));
	assert(clouds.at(0, 0) >= 72);
	const auto shaded = Hd_clouds::filter({180, 180, 180}, clouds.at(0, 0));
	assert(shaded.r < shaded.g && shaded.g < shaded.b && shaded.b < 180);
	// Compensate only in breaks in the actual overcast palette.
	pal[123] = {130, 110, 145};
	const Hd_atmosphere grey{Hd_lighting(pal)};
	assert(grey.overcast() == 256 && clouds.prepare(12200, w, h, scene, grey));
	bool brighter = false, darker = false;
	for (int y = 0; y < h; ++y) {
		for (int x = 0; x < w; ++x) {
			const int tint = clouds.tint(x, y);
			brighter |= tint < 0;
			darker |= tint > 128;
			assert(Hd_clouds::filter({255, 255, 255}, tint).r >= 175);
		}
	}
	assert(brighter && darker);
	// Test the return to moonlight and the independence of local sources.
	pal[118] = {60, 182, 198};
	pal[123] = {0, 101, 117};
	const Hd_lighting night(pal);
	Hd_atmosphere moon(night);
	assert(clouds.prepare(12200, w, h, scene, moon));
	assert(clouds.at(0, 0) < 55);
	std::vector<Hd_cell> ground(w * h);
	for (auto& cell : ground) cell.valid = true;
	for (int i = 0; i < 3; ++i) {
		auto& fire = ground[w * 45 + 40 + i];
		fire.elevation = Hd_cell::torch | 1;
		fire.glow = 210;
	}
	const Hd_lightmap clear(ground.data(), w, w, h, night, &moon, 300);
	const Hd_lightmap dim(ground.data(), w, w, h, night, &moon, 300, nullptr, nullptr, &clouds);
	assert(dim.incident(36, 45) > 0 && dim.incident(36, 45) == clear.incident(36, 45));
	// The projected roof and its shadow on the ground share a light ray.
	Hd_frame panel{};
	panel.width = panel.height = 64;
	panel.left = panel.above = 63;
	panel.cells.resize(64 * 64);
	for (auto& cell : panel.cells) cell.valid = true;
	for (int minutes : {420, 720, 1020}) {
		scene.begin(w, h, 8, minutes);
		scene.add(87, 47, 0, 8, 8, 20, panel);
		assert(paint(12200, 0, 0, heavy));
		const auto shift = scene.cloud_offset(scene.surface(64, 24));
		assert(shift.z == 20 && clouds.at(64, 24) == clouds.at(64 + shift.x, 24 + shift.y));
	}
	light.monochrome = true;
	assert(!clouds.prepare(12200, w, h, scene, Hd_atmosphere(light)));
	assert(!clouds.prepare(12200, w - 1, h, scene, sky));
	assert(paint(12200, 0, 0, heavy));
	assert(paint(13200, 0, 0, {}));
	assert(!paint(17200, 0, 0, {}) && !clouds.active());
	assert(!paint(18200, 0, 0, broken));
	clouds.reset();
	assert(!clouds.active());
}

static void check_interior_light() {
	constexpr int w = 144, h = 128;
	Hd_lighting::Color palette[256]{};
	palette[5] = {44, 55, 77};
	palette[118] = {239, 239, 239};
	palette[123] = {158, 158, 158};
	Hd_lighting light(palette);
	Hd_atmosphere sky(light);
	Hd_shadows scene;
	scene.begin(w, h, 82);
	Hd_interior room;
	const auto paint = [&](int id, int frame = 0, int time = 720, int scroll = 0, const Hd_clouds* clouds = nullptr) {
		room.begin(w, h, scroll, 0, time, 5);
		room.rectangle(8 - scroll, 8, 128, 112, 0, 0, true);
		room.rectangle(8 - scroll, 8, 48, 8, 355, 0);
		room.rectangle(88 - scroll, 8, 48, 8, 355, 0);
		if (id) room.rectangle(56 - scroll, 8, 32, 8, id, frame);
		return room.prepare(800, w, h, scene, sky, clouds);
	};
	const auto sample = [&](int x, int y) {
		return room.apply(x, y, 0, 0, {140, 140, 140}).r;
	};
	room.begin(w, h, 0, 0, 720, 31);
	assert(!room.cutaway() && !room.prepare(0, w, h, scene, sky, nullptr));
	assert(paint(270) && !room.active());    // Closed door.
	const int shade = sample(65, 30);
	assert(shade < 140 && sample(2, 30) == 140);
	assert(paint(290) && sample(65, 30) == shade);    // Closed shutters.
	assert(paint(372) && sample(65, 30) > 140);       // Open shutters.
	assert(paint(0) && sample(72, 20) > 140);         // Clear doorway.
	assert(paint(438) && room.active());
	const int pane = sample(65, 30);
	assert(pane > sample(72, 30) + 20);    // Central mullion.
	assert(paint(438, 3) && sample(72, 30) > 140);
	std::vector<int> reference;
	for (int y = 0; y < h; ++y) {
		for (int x = 0; x < w; ++x) reference.push_back(sample(x, y));
	}
	// With the clock and camera fixed, only sparse dust motes move.
	assert(room.prepare(2700, w, h, scene, sky, nullptr));
	int changed = 0;
	for (int y = 0; y < h; ++y) {
		for (int x = 0; x < w; ++x) changed += sample(x, y) != reference[y * w + x];
	}
	assert(changed > 0 && changed <= 80);
	// A lit candle keeps its own warm pool in a shaded room.
	std::vector<Hd_cell> floor(w * h);
	for (auto& cell : floor) cell.valid = true;
	for (int i = 0; i < 3; ++i) {
		auto& candle = floor[78 * w + 60 + i];
		candle.elevation = Hd_cell::candle | 1;
		candle.glow = 230;
	}
	const Hd_lightmap full(floor.data(), w, w, h, light, &sky, 2400);
	const Hd_lightmap lit(floor.data(), w, w, h, light, &sky, 2400, nullptr, nullptr, nullptr, &room);
	assert(lit.incident(64, 78) > full.incident(64, 78));
	assert(paint(438, 0, 720, 5) && sample(60, 30) == pane);
	// Light moves west in the morning and east in the afternoon.
	assert(paint(438, 3, 480) && sample(44, 30) > sample(100, 30));
	assert(paint(438, 3, 960) && sample(44, 30) < sample(100, 30));
	assert(!paint(438, 3, 1320) && !room.active());
	Hd_clouds clouds;
	clouds.begin(w, h, 0, 0, {1, 0, 6, true});
	assert(!clouds.prepare(200, w, h, scene, sky, true));
	assert(clouds.prepare(6000, w, h, scene, sky, true));
	assert(paint(438, 0, 720, 0, &clouds) && sample(65, 30) < pane);
	// An opaque partition blocks both the daylight patch and sky fill.
	Hd_frame partition{};
	partition.width = partition.height = 64;
	partition.left = partition.above = 63;
	partition.cells.resize(64 * 64);
	for (auto& cell : partition.cells) cell.valid = true;
	scene.add(95, 25, 0, 48, 4, 20, partition);
	assert(paint(438) && sample(65, 30) == shade);
	room.reset();
	assert(!room.active() && !room.cutaway());
}

static void check_hd_rows() {
	std::array<std::atomic<int>, 263> hits{};
	int frame = 0;
	const auto draw = [&](int y) { hits[y].fetch_add(frame); };
	Hd_rows rows;
	for (frame = 1; frame <= 128; ++frame) {
		const int height = (frame * 71) % 264;
		for (auto& hit : hits) {
			hit.store(0);
		}
		rows.run(height, draw);
		for (int y = 0; y < 263; ++y) {
			assert(hits[y].load() == (y < height ? frame : 0));
		}
	}
}

static void check_glacier() {
	// The same ice drawing occurs on both sides of a map seam. Repaint
	// only a clipped portion after moving by a fractional tile.
	Surface full(48, 48), part(48, 48);
	full.enable_detail();
	part.enable_detail();
	full.fill8(31);
	part.fill8(31);
	Hd_frame f{40, 40, 39, 39, std::vector<Hd_cell>(1600)};
	f.samples.resize(f.cells.size());
	for (size_t i = 0; i < f.cells.size(); ++i) {
		f.cells[i].valid = true;
		f.cells[i].elevation = Hd_cell::glacier;
		f.samples[i].pixels.fill(hd_color(74, static_cast<unsigned char>(100 + i % 85), 190, 230));
	}
	const auto original = f.samples[820].pixels;
	{
		const Hd_ice::View view(24570, 300);
		// Exercise both the scanline fallback and a one-panel cache.
		full.paint_detail(42, 43, f);
		Hd_ice::cache().reset(f.samples.size() * sizeof(Hd_samples));
		{
			const Hd_ice::View moved(-3, 302);
			part.set_clip(6, 8, 30, 29);
			part.paint_detail(39, 41, f);
		}
		int changed = 0;
		for (int y = 8; y < 37; ++y) {
			for (int x = 6; x < 36; ++x) {
				const auto& row = part.samples(x, y).pixels;
				assert(row == full.samples(x + 3, y + 2).pixels);
				assert(part.get_pixel8(x, y) == 31);
				for (auto ink : row) assert((ink & 255) == 74);
			}
		}
		assert(!part.cell(5, 8).valid);
		// Paint the same shape 128 original pixels down the ridge.
		const Hd_ice::View further(-3, 302 + 128);
		part.paint_detail(39, 41, f);
		for (int y = 8; y < 37; ++y)
			for (int x = 6; x < 36; ++x)
				changed += part.samples(x, y).pixels != full.samples(x + 3, y + 2).pixels;
		assert(changed > 800);
		const auto shifted = part.samples(20, 20).pixels;
		part.paint_detail(39, 41, f);
		assert(part.samples(20, 20).pixels == shifted);
	}
	assert(!Hd_ice::View::current);
	Hd_ice::cache().reset(0);
	assert(f.samples[820].pixels == original);
	full.paint_detail(39, 39, f);
	assert(full.samples(20, 20).pixels == original);
	// Mixed coverage must preserve the underpainting and live indices.
	f.cells[819].valid = false;
	f.samples[820].pixels[0] = 255;
	f.samples[820].pixels[1] = 228;
	full.fill8(31);
	const Hd_ice::View view(0, 0);
	full.paint_detail(39, 39, f);
	assert(!full.cell(19, 20).valid);
	assert(full.samples(20, 20).pixels[0] == 31 && full.samples(20, 20).pixels[1] == 228);
	f.cells[820].elevation = f.cells[0].elevation = Hd_cell::ordinary;
	full.paint_detail(39, 39, f);
	assert(full.samples(20, 20).pixels[2] == original[2]);
}

int main() {
	check_glacier();
	check_hd_rows();
	check_sunlight();
	check_moonlight();
	check_fire();
	check_wilderness();
	check_caverns();
	check_magic();
	check_interior_light();
	check_clouds();
	check_water();
	check_inventory_letters();
	check_apparition();
	check_firelight();
	check_light_reach();
	check_world_lights();
	check_dimensional_shadows();
	check_contacts();
	check_rain();
	check_mist();
	check_lightning();
	check_speech();
	check_dialogue_layer();
	check_menu_fade();
	check_map_layer();
	check_letters();
	check_pack_rows();
	check_actor_slots();
	check_pack_budget();
	check_tints();
	Surface world(12, 8), classic(12, 8), terrain(8, 8);
	world.enable_detail();
	terrain.enable_detail();
	terrain.fill8(42);
	Hd_frame tile{8, 8, 8, 8, std::vector<Hd_cell>(64)};
	for (size_t i = 0; i < tile.cells.size(); ++i) {
		tile.cells[i].valid = true;
		tile.cells[i].pixels.fill(static_cast<unsigned char>(i));
	}
	terrain.paint_flat_detail(tile, 0, 0);

	// A 2x2 sheet selects tiles by chunk position before clipping. Changing
	// the screen offset or wrapping into the next chunk must not change them.
	Hd_frame sheet{2, 2, 2, 2, std::vector<Hd_cell>(16), 2};
	std::copy_n(tile.cells.begin(), 16, sheet.cells.begin());
	world.fill8(42);
	world.paint_flat_detail(sheet, -1, 0, 15, 15);
	world.paint_flat_detail(sheet, 4, 3, 1, 1);
	world.paint_flat_detail(sheet, 6, 3, 0, 1);
	assert(world.cell(0, 0).pixels[0] == 11 && world.cell(0, 1).pixels[0] == 15);
	assert(world.cell(5, 3).pixels[0] == 11 && world.cell(6, 3).pixels[0] == 8);
	assert(!world.cell(1, 0).valid && world.get_pixel8(0, 0) == 42);

	// Raw run to the left of the hotspot, hole, encoded repeat + literal.
	const unsigned char sprite[]{
		4, 0, 254, 255, 255, 255, 42, 42,
		7, 0, 1, 0, 255, 255, 5, 42, 2, 42,
		0, 0};
	Hd_frame replacement{6, 1, 2, 1, std::vector<Hd_cell>(6)};
	for (int i = 0; i < 6; ++i) {
		replacement.cells[i].pixels.fill(static_cast<unsigned char>(90 + i));
		replacement.cells[i].pixels[2] = 255;
	}
	assert(!replacement.span(-3, -1, 2) && !replacement.span(3, -1, 2));
	replacement.highest_index = 189;
	const auto reflected = replacement.reflected();
	assert(reflected.width == 1 && reflected.height == 6 && reflected.left == 1 && reflected.above == 2);
	assert(reflected.highest_index == 189 && reflected.span(-1, 1, 1)->pixels[8] == 255);
	const auto restored = reflected.reflected();
	for (size_t i = 0; i < replacement.cells.size(); ++i) {
		assert(restored.cells[i].pixels == replacement.cells[i].pixels);
	}
	for (auto* dst : {&world, &classic}) {
		dst->fill8(30);
		dst->put(&terrain, -1, 0);
		dst->set_clip(2, 1, 4, 5);
		dst->paint_rle(3, 3, sprite, &replacement);
		dst->clear_clip();
	}
	assert(!std::memcmp(world.get_bits(), classic.get_bits(), 96));
	assert(world.cell(1, 2).pixels[0] == 18);    // clipped left
	assert(world.cell(2, 2).pixels[0] == 91);
	assert(world.cell(2, 2).pixels[2] == 19);    // exposed subpixel
	assert(world.cell(3, 2).pixels[0] == 20);    // untouched hole
	assert(world.cell(4, 2).pixels[0] == 93);
	assert(world.cell(5, 2).pixels[0] == 94);
	assert(world.cell(6, 2).pixels[0] == 23);    // clipped right

	// An opaque classic sprite with matching indices must still occlude detail.
	world.paint_rle(3, 3, sprite);
	assert(!world.cell(1, 2).valid && !world.cell(6, 2).valid);
	assert(world.cell(3, 2).valid && world.get_pixel8(3, 2) == 42);
	world.paint_rle(9, 4, sprite, &replacement);
	assert(world.cell(7, 3).pixels[2] == 30);    // classic background
	assert(world.cell(11, 3).pixels[0] == 94);

	// Overlapping copies must obey memmove order in both axes.
	world.put(&terrain, 0, 0);
	world.copy(0, 0, 7, 7, 1, 1);
	assert(world.cell(7, 7).pixels[0] == 54 && world.cell(2, 2).pixels[0] == 9);
	world.copy(1, 1, 7, 7, 0, 0);
	assert(world.cell(6, 6).pixels[0] == 54 && world.cell(1, 1).pixels[0] == 9);
	Surface saved(3, 3);
	world.get(&saved, 1, 1);
	world.fill8(42, 3, 3, 1, 1);
	assert(!world.cell(1, 1).valid);
	world.put(&saved, 1, 1);
	assert(world.cell(1, 1).pixels[0] == 9);

	Xform_palette invert;
	for (int i = 0; i < 256; ++i) {
		invert.colors[i] = 255 - i;
	}
	world.fill_translucent8(0, 1, 1, 1, 1, invert);
	assert(world.get_pixel8(1, 1) == 213 && world.cell(1, 1).pixels[0] == 246);
	const unsigned char mixed[]{0, 42, 0};
	world.copy_transparent8(mixed, 3, 1, 1, 1);
	assert(world.cell(1, 1).valid && !world.cell(2, 1).valid && world.cell(3, 1).valid);
	world.put_pixel8(42, 1, 1);
	assert(!world.cell(1, 1).valid);
	world.fill8(0);
	assert(!world.cell(6, 6).valid);

	// An antialiased corner can enter a hole between RLE spans, but must
	// not change the logical buffer or escape the clipping rectangle.
	auto smooth = replacement;
	smooth.samples.resize(smooth.cells.size());
	for (size_t i = 0; i < smooth.cells.size(); ++i) {
		smooth.cells[i].valid = true;
		smooth.samples[i].pixels.fill(255);
		smooth.samples[i].pixels[1] = static_cast<unsigned char>(80 + i);
	}
	const auto turned = smooth.reflected();
	assert(turned.samples[2].pixels[8] == 82);
	assert(turned.reflected().samples[2].pixels == smooth.samples[2].pixels);
	for (auto* dst : {&world, &classic}) {
		dst->fill8(30);
		dst->put(&terrain, -1, 0);
		dst->set_clip(2, 1, 4, 5);
		dst->paint_rle(3, 3, sprite, &smooth);
		dst->clear_clip();
	}
	assert(!std::memcmp(world.get_bits(), classic.get_bits(), 96));
	assert(!world.cell(1, 2).sampled && !world.cell(6, 2).sampled);
	assert(world.samples(3, 2).pixels[0] == 20 && world.samples(3, 2).pixels[1] == 82);
	smooth.samples[1].pixels[1] = 255;
	smooth.samples[1].pixels[4] = 111;
	world.paint_rle(3, 3, sprite, &smooth);
	assert(world.samples(2, 2).pixels[1] == 81 && world.samples(2, 2).pixels[4] == 111);
	world.paint_rle(3, 3, sprite, &replacement);
	assert(world.samples(2, 2).pixels[1] == 91 && world.samples(2, 2).pixels[4] == 111);
	assert(world.samples(2, 2).pixels[12] == 19);
	world.copy(1, 2, 5, 1, 2, 2);
	world.get(&saved, 3, 2);
	world.fill8(42);
	world.put(&saved, 0, 0);
	assert(world.samples(0, 0).pixels[4] == 111);
	world.fill_translucent8(0, 1, 1, 0, 0, invert);
	assert(world.samples(0, 0).pixels[4] == 144);
	world.put(&terrain, 0, 0);
	assert(!world.cell(0, 0).sampled && world.cell(0, 0).pixels[0] == 0);
	world.paint_rle(9, 5, sprite, &smooth);
	assert(world.samples(9, 4).pixels[0] == 42 && world.samples(9, 4).pixels[1] == 82);

	// A daylight ramp passes arbitrary RGB through exactly. Channel tints,
	// grayscale and a full fade are resolved from the current live palette.
	Hd_lighting::Color palette[256]{};
	const unsigned char gray[]{239, 223, 206, 190, 174, 158, 142, 125, 109, 97, 81, 69, 53, 36, 24, 8};
	for (int i = 0; i < 16; ++i) {
		palette[118 + i] = {gray[i], gray[i], gray[i]};
	}
	palette[15] = {255, 255, 255};
	palette[22] = {255, 28, 53};
	const Hd_ink gold = hd_color(22, 207, 139, 44);
	Hd_samples hearth{};
	for (int slot = 223; slot <= 240; ++slot) {
		hearth.pixels[slot - 223] = hd_color(slot, 207, 139, 44);
	}
	hearth.pixels[18] = 255;
	Hd_pack::restore_cycles(hearth);
	for (int slot = 223; slot <= 240; ++slot) {
		const Hd_ink expected = slot >= 224 && slot < 240 ? Hd_ink(slot) : hd_color(slot, 207, 139, 44);
		assert(hearth.pixels[slot - 223] == expected);
	}
	assert(hearth.pixels[18] == 255);
	Hd_samples enchanted{};
	for (int slot = 223; slot <= 255; ++slot) {
		enchanted.pixels[slot - 223] = hd_color(slot, 207, 139, 44);
	}
	Hd_pack::restore_cycles(enchanted, true);
	assert(enchanted.pixels[0] == hd_color(223, 207, 139, 44));
	for (int slot = 224; slot <= 255; ++slot) {
		assert(enchanted.pixels[slot - 223] == Hd_ink(slot));
	}
	palette[232] = {255, 192, 54};
	const Hd_lighting firelight(palette);
	assert(firelight.resolve(hearth.pixels[9], palette).g == 192);
	palette[232] = {247, 110, 40};
	assert(firelight.resolve(hearth.pixels[9], palette).g == 110);
	assert(hd_color(255, 207, 139, 44) == 255);
	auto color = Hd_lighting(palette).resolve(gold, palette);
	assert(color.r == 207 && color.g == 139 && color.b == 44);
	// Soft contacts affect lower surfaces and leave the caster intact.
	Hd_cell street[25]{};
	for (auto& c : street) c.valid = true;
	street[12].elevation = 2;
	street[12].glow = 180;
	const Hd_lightmap day(street, 5, 5, 5, Hd_lighting(palette));
	const Hd_lighting::Color stone{120,120,120};
	assert(day.apply(2, 3, 0, 0, stone).r < 120);
	assert(day.apply(2, 2, 0, 0, stone).r == 120);
	assert(day.apply(0, 0, 0, 0, stone).r == 120);
	palette[118] = {60, 180, 196};
	const Hd_lightmap night(street, 5, 5, 5, Hd_lighting(palette));
	Hd_lighting moon(palette);
	assert(moon.moonlight > 0);
	assert(moon.resolve(gold, palette).b > 44);
	const auto flame = night.apply(2, 2, 0, 0, stone);
	assert(flame.r > flame.g && flame.g > flame.b);
	assert(night.apply(4, 4, 3, 3, stone).r > 120);
	street[12].glow = 0;
	assert(Hd_lightmap(street, 5, 5, 5, Hd_lighting(palette)).apply(2, 2, 0, 0, stone).r == 120);
	palette[118] = {239, 239, 239};
	for (auto& c : palette) {
		c.b = 0;
	}
	color = Hd_lighting(palette).resolve(gold, palette);
	assert(color.r == 207 && color.g == 139 && color.b == 0);
	for (auto& c : palette) {
		c.b = c.r;
	}
	palette[22] = {80, 80, 80};
	color = Hd_lighting(palette).resolve(gold, palette);
	assert(color.r == color.g && color.g == color.b && color.g > 0);
	for (auto& c : palette) {
		c = {};
	}
	color = Hd_lighting(palette).resolve(gold, palette);
	assert(color.r == 0 && color.g == 0 && color.b == 0);
	street[12].glow = 215;
	assert(Hd_lightmap(street, 5, 5, 5, Hd_lighting(palette)).apply(2, 2, 0, 0, color).r == 0);
	smooth.samples[2].pixels[1] = gold;
	assert(smooth.reflected().samples[2].pixels[8] == gold);
	world.paint_rle(9, 5, sprite, &smooth);
	assert(world.samples(9, 4).pixels[1] == gold);
	world.fill_translucent8(0, 1, 1, 9, 4, invert);
	assert(world.samples(9, 4).pixels[1] == 233);
	smooth.cells[2].elevation = 2;
	smooth.cells[2].glow = 184;
	smooth.samples[2].pixels.fill(gold);
	assert(smooth.reflected().cells[2].glow == 184);
	world.paint_rle(9, 5, sprite, &smooth);
	assert(world.cell(9, 4).glow == 184 && world.cell(9, 4).elevation == 2);
	world.fill8(17);
	assert(!world.cell(9, 4).glow && !world.cell(9, 4).elevation);
	// The window overlay must leave the original transformed pixel and
	// its unobstructed subpixels visible through the diamond leading.
	world.fill_translucent8(0, 1, 1, 9, 4, invert);
	smooth.over_transforms = true;
	smooth.samples[2].pixels.fill(255);
	smooth.samples[2].pixels[1] = gold;
	assert(smooth.reflected().over_transforms);
	world.paint_detail(9, 5, smooth);
	assert(world.get_pixel8(9, 4) == 238);
	assert(world.samples(9, 4).pixels[0] == 238 && world.samples(9, 4).pixels[1] == gold);
	assert(!world.cell(9, 4).glow);
	// Clear shop glass uses the same logical transform as stained
	// glass. Slot 254 gets a cool wash in the sampled layer.
	smooth.clear_glass = true;
	assert(smooth.reflected().clear_glass);
	const unsigned char pane[]{254};
	const auto washed = hd_color(22, 197, 144, 63);
	world.copy_hline_translucent8(pane, 1, 9, 4, 254, 254, &invert, true);
	assert(world.get_pixel8(9, 4) == 17);
	assert(world.samples(9, 4).pixels[1] == washed);
	world.paint_detail(9, 5, smooth);
	world.fill_hline_translucent8(254, 1, 9, 4, invert, true);
	assert(world.get_pixel8(9, 4) == 238);
	assert(world.samples(9, 4).pixels[1] == washed);
	world.fill_hline_translucent8(253, 1, 9, 4, invert, true);
	assert(world.samples(9, 4).pixels[1] == 233);
	// Verify both forms of RLE and the normal (untagged) 249 table.
	const unsigned char cast[]{249};
	const auto          blue_cast = hd_color(22, 145, 110, 120);
	auto                reflection = smooth;
	reflection.highest_index = 249;
	reflection.samples[2].pixels[1] = hd_color(22, 20, 35, 96);
	world.paint_detail(9, 5, smooth);
	world.copy_hline_translucent8(cast, 1, 9, 4, 249, 249, &invert, true);
	assert(world.get_pixel8(9, 4) == 238);
	assert(world.samples(9, 4).pixels[1] == gold);
	world.paint_detail(9, 5, reflection);
	assert(world.samples(9, 4).pixels[1] == blue_cast);
	world.paint_detail(9, 5, smooth);
	world.fill_hline_translucent8(249, 1, 9, 4, invert, true);
	assert(world.get_pixel8(9, 4) == 17);
	world.paint_detail(9, 5, reflection);
	assert(world.samples(9, 4).pixels[1] == blue_cast);
	world.fill_hline_translucent8(249, 1, 9, 4, invert);
	assert(world.samples(9, 4).pixels[1] == 233);
	// A spirit leaves the backing ink visible in its open samples.
	// Both solid and transformed writes must still update Classic.
	smooth.clear_glass = smooth.over_transforms = false;
	smooth.sampled_opacity = true;
	assert(smooth.reflected().sampled_opacity);
	world.fill8(17);
	smooth.samples[2].pixels.fill(255);
	smooth.samples[2].pixels[1] = gold;
	{
		Image_buffer8::Sampled_opacity_scope ghost(world, 9, 5, &smooth);
		world.copy_hline_translucent8(pane, 1, 9, 4, 254, 254, &invert);
		assert(world.get_pixel8(9, 4) == 238);
		world.fill_hline8(51, 1, 9, 4);
	}
	assert(world.get_pixel8(9, 4) == 51);
	assert(world.samples(9, 4).pixels[0] == 17 && world.samples(9, 4).pixels[1] == gold);
	world.put_pixel8(10, 9, 4);
	assert(!world.cell(9, 4).valid);
	std::cout << "HD coverage, indexed parity, clipping, scroll, restore, transforms, lighting, contact shadows, caverns, interiors, clouds, water, rain, mist, lightning, fire and wilderness passed\n";
}
