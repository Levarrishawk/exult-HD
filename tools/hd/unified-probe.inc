// SPDX-License-Identifier: GPL-2.0-or-later
// Test-only body included by unified-probe.mjs in a separate copy of Play().
// Only the generated, disposable profile may reach this code.
{
	std::ofstream trace("test.log", std::ios::app);
	auto* win = gwin->get_win();
	const std::string name = GAME_BG ? "bg" : "si";
	if (!hd_environment.enabled || !win->using_world_detail()) std::_Exit(3);
	trace << name << " ready " << hd_environment.world.count() << " " << hd_environment.sprites.count() << std::endl;
	const auto input = [](SDL_Keycode key) {
		SDL_Event event{};
		event.type = SDL_EVENT_KEY_DOWN;
		event.key.key = key;
		event.key.mod = SDL_KMOD_CTRL | SDL_KMOD_SHIFT;
		Handle_event(event);
	};
	const auto grab = [&](const std::string& scene) {
		test_frame = name + "-" + scene;
		gwin->show(true);
		test_frame.clear();
		SDL_Surface* shot = SDL_RenderReadPixels(SDL_GetRenderer(win->get_screen_window()), nullptr);
		if (!shot || !SDL_SavePNG(shot, (name + "-" + scene + ".png").c_str())) std::_Exit(4);
		// After zoom and reset, the default point-scaled Classic viewport must
		// still contain uniform 4x4 pixels. Exclude the cursor and HUD edges.
		if ((scene == "street-classic" || scene == "northgate-classic")
			&& shot->w == 1280 && shot->h == 800 && win->get_game_width() == 320) {
			for (int y = 80; y < 720; y += 4) {
				for (int x = 80; x < 1200; x += 4) {
					Uint8 r, g, b, a, r2, g2, b2, a2;
					if (!SDL_ReadSurfacePixel(shot, x, y, &r, &g, &b, &a)
						|| !SDL_ReadSurfacePixel(shot, x + 3, y + 3, &r2, &g2, &b2, &a2)
						|| r != r2 || g != g2 || b != b2) std::_Exit(19);
				}
			}
			trace << name << " Classic 4x point scaling after reset" << std::endl;
		}
		SDL_DestroySurface(shot);
	};
	// Exercise Exult's actual save format and restore path before staging the map.
	const auto pos = gwin->get_main_actor()->get_tile();
	gwin->write();
	gwin->save_gamedat(0, name.c_str());
	gwin->restore_gamedat(0);
	gwin->read();
	if (gwin->get_main_actor()->get_tile() != pos) std::_Exit(5);
	trace << name << " restored slot zero" << std::endl;
	// The last SI sound is outside the range of the BG archive.
	if (Audio::get_ptr()->play_sound_effect(GAME_SI ? 136 : 116) < 0) std::_Exit(9);
	trace << name << " digital effect played" << std::endl;
	Mouse::mouse()->hide();
	Face_stats::RemoveGump();
	gwin->paint();
	if (!Hd_speech::book) std::_Exit(12);
	auto* pointer = Mouse::mouse();
	for (int frame : {0, 49}) {
		pointer->set_shape(frame);
		if (!pointer->current_frame()->get_detail()) std::_Exit(13);
	}
	int last = -1;
	for (int i = 0; i < 2; ++i) {
		int x, y;
		win->screen_to_game(640 + i, 400, false, x, y);
		if (i && last != x) std::_Exit(14);
		last = x;
		pointer->move(x, y, 640 + i, 400);
		pointer->show();
		grab("pointer" + std::to_string(i));
		pointer->hide();
	}
	trace << name << " pointer advanced one display pixel at logical x " << last << std::endl;
	gwin->get_main_actor()->show_inventory();
	gwin->paint();
	grab("inventory");
	const int width = win->get_game_width();
	if (!gwin->zoom_world(-2) || win->get_game_width() <= width) std::_Exit(15);
	grab("zoom");
	trace << name << " zoom " << width << " -> " << win->get_game_width() << std::endl;
	if (!gwin->zoom_world(0) || win->get_game_width() != width) std::_Exit(16);
	gwin->get_gump_man()->close_all_gumps();
	if (GAME_SI) {
		auto jaw = std::make_shared<Jawbone_object>(555, 0, 0, 0, 0);
		auto* panel = new Jawbone_gump(jaw.get(), 95, 42);
		gwin->get_gump_man()->add_gump(panel);
		gwin->paint();
		if (!panel->get_shape()->get_detail()) std::_Exit(17);
		grab("jawbone");
		gwin->get_gump_man()->close_all_gumps();
	}
	const bool combat = gwin->in_combat();
	gwin->toggle_combat();
	if (gwin->in_combat() == combat) std::_Exit(11);
	gwin->paint();
	grab("combat");
	gwin->toggle_combat();
	{
		unsigned char circles[9] = {255,255,255,255,255,255,255,255,255};
		auto book = std::make_shared<Spellbook_object>(761, 0, 0, 0, 0, circles, 8);
		auto* panel = new Spellbook_gump(book.get());
		gwin->get_gump_man()->add_gump(panel);
		gwin->paint();
		if (!panel->get_shape()->get_detail()) std::_Exit(18);
		grab("spellbook");
		panel->change_page(1);
		panel->select_spell(16);
		gwin->paint();
		grab("bookmark");
		if (GAME_SI && SDL_getenv("HD_TEST_ALPHA")) {
			panel->change_page(1);
			panel->select_spell(27);
			gwin->paint();
			auto* prism = ShapeID(31, 3, SF_GUMPS_VGA).get_shape();
			if (!prism || !prism->get_detail()) std::_Exit(38);
			int runes = 0;
			for (const auto& cell : prism->get_detail()->samples) {
				for (const auto ink : cell.pixels) {
					if (ink >= 224 && ink <= 231) ++runes;
				}
			}
			trace << "SI Soul Prism live rune samples " << runes << std::endl;
			if (runes < 42) std::_Exit(39);
			grab("soul-prism");
		}
		gwin->get_gump_man()->close_all_gumps();
	}
	{
		gwin->paint();
		Conversation test;
		test.init_faces();
		test.show_face(GAME_BG ? 286 : 1, 0);
		test.show_npc_message("I know thee, Avatar. Keep thy wits about thee. Use the key.");
		grab("dialogue");
		test.clear_text_pending();
		test.init_faces();
		if (GAME_SI) {
			if (SDL_getenv("HD_TEST_ALPHA")) {
				auto& faces = Shape_manager::get_instance()->get_file(SF_FACES_VGA);
				int regular = 0;
				for (int id = 0; id < faces.get_num_shapes(); ++id)
					for (int n = 0; n < faces.get_num_frames(id); ++n) {
						auto* f = faces.get_shape(id,n);
						// Exclude the four full-screen serpent composites. Zhelkas,
						// Rotoluncia's scroll and Draxinar have their own native sizes.
						if (f && f->get_detail() && !(id>=293 && id<=295) && id!=300) ++regular;
					}
				trace << "SI regular portraits " << regular << std::endl;
				if (regular != 175) std::_Exit(37);
				for (int id : {0, 299, 64, 72, 170, 302, 310, 298, 259, 257, 306, 314}) {
					const int count = (id == 0 || id == 299) ? 6 : 1;
					for (int n = 0; n < count; ++n) {
						gwin->paint();
						test.show_face(id,n);
						test.show_npc_message("I await thee.");
						grab("face"+std::to_string(id)+"_"+std::to_string(n));
						test.clear_text_pending();
						test.init_faces();
					}
				}
			}
			test.show_face(293, 0);
			test.show_npc_message("I await thee.");
			grab("vision");
			test.clear_text_pending();
			test.init_faces();
		}
	}
	Face_stats::RemoveGump();
	const auto scene = [&](std::string label, int x, int y, int z, int hour, int palette) {
		win->get_ib8()->clear_clip();
		gwin->set_in_dungeon(z < 0 ? 5 : 0);
		gwin->set_above_main_actor(std::abs(z));
		auto* clock = gwin->get_clock();
		clock->set_day(6);
		clock->set_hour(hour);
		clock->set_minute(0);
		clock->set_ticks(0);
		gwin->get_pal()->set(palette, 100, false);
		const auto paint = [&] { gwin->paint_map_at_tile(0, 0, 320, 200, x, y, std::abs(z)); };
		if (GAME_SI) {
			hd_environment.enabled = false;
			paint();
			grab(label + "-previous");
			hd_environment.enabled = true;
		}
		paint();
		grab(label + "-hd");
		input(SDLK_H);
		if (!win->using_classic_art()) std::_Exit(6);
		grab(label + "-classic");
		input(SDLK_H);
		if (!win->using_world_detail()) std::_Exit(7);
		trace << name << " scene " << label << std::endl;
	};
	// Inject only the weather observations used by the renderer. Keep real
	// game scripts and schedules out of this fixed-view comparison.
	const auto weather = [&](int x, int y) {
		gwin->set_in_dungeon(0);
		gwin->set_above_main_actor(31);
		gwin->get_clock()->set_hour(12);
		gwin->get_pal()->set(0, 100, false);
		test_weather = 1;
		for (int i = 0; i < 3; ++i) {
			gwin->paint_map_at_tile(0, 0, 320, 200, x, y, 31);
			gwin->show(true);
			if (i < 2) SDL_Delay(1400);
		}
		grab("storm");
		trace << name << " weather passes " << test_passes << std::endl;
		test_weather = 0;
	};
	if (GAME_BG) {
		scene("street", 1059, 2202, 31, 12, 0);
		scene("inn", 1052, 2236, 5, 9, 0);
		scene("docks", 953, 1461, 31, 12, 0);
		scene("night", 1059, 2202, 31, 23, 2);
		scene("forest", 1639, 1838, 31, 12, 0);
		// Forge of Virtue return coordinates are pushed y then x in usecode.
		scene("forge", 2167, 1475, 5, 12, 0);
		scene("flash", 1059, 2202, 31, 12, 8);
		weather(1059, 2202);
		if (play_game_movie(Game_movie::endgame, gwin, Audio::get_ptr()) == Movie_result::unavailable)
			trace << "ending unavailable" << std::endl;
		// Test the real confirmation dialog and exit status used by the GUI launcher.
		gwin->paint();
		SDL_AddTimer(350, [](void*, SDL_TimerID, Uint32) -> Uint32 {
			SDL_Event event{};
			event.type = SDL_EVENT_KEY_DOWN;
			event.key.key = SDLK_Y;
			SDL_PushEvent(&event);
			return 0;
		}, nullptr);
		input(SDLK_M);
		if (!return_to_launcher) std::_Exit(8);
		trace << "confirmed switch" << std::endl;
	} else {
		scene("northgate", 1105, 2440, 31, 12, 0);
		scene("night", 1105, 2440, 31, 23, 2);
		scene("tavern", 1027, 2620, 5, 9, 0);
		scene("fawn", 996, 1776, 31, 12, 0);
		scene("moonshade", 2254, 1893, 31, 12, 0);
		scene("gorlab", 1512, 1496, 31, 5, 1);
		scene("dream", 2952, 1292, 31, 12, 0);
		scene("gwani", 925, 878, 31, 12, 0);
		scene("furnace", 1813, 2598, -5, 12, 0);
		scene("ice", 676, 300, -10, 12, 0);
		// Match the SI survey. The solid roof at lift 5 hides the shrine.
		scene("seed", 2628, 2573, 5, 12, 0);
		scene("sunrise", 1652, 12, 12, 12, 0);
		scene("flash", 1105, 2440, 31, 12, 8);
		weather(1105, 2440);
	}
	trace << name << " completed" << std::endl;
	quitting_time = QUIT_TIME_YES;
}
