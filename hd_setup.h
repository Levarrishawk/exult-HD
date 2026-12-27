// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_SETUP_H
#define EXULT_HD_SETUP_H

#include <map>
#include <memory>
#include <string_view>

class Font;
class Game_window;
struct Hd_frame;
class Image_buffer8;
class Shape_frame;

namespace Hd_setup {
	// Launcher Setup owns the screen. In a running game the theme is only
	// active during a modal paint, never while drawing the world or HUD.
	class Session;
	inline thread_local Session* active = nullptr;
	inline thread_local Session* in_game = nullptr;
	enum class Surface { panel, raised, pressed, track, field, selected, arrow };
	void paint(Image_buffer8* dst, int x, int y, int w, int h, Surface surface);

	class Session {
	public:
		using Resolver = Shape_frame* (*)(std::string_view, int, int);

	private:
		Game_window* window;
		Resolver resolve;
		int backdrop = -1;
		int crest = -1;
		std::map<Shape_frame*, std::unique_ptr<Hd_frame>> frames;
		std::shared_ptr<Font> small, tiny;
		std::size_t pinned = 0;
		void load();
		void clear();
		void swap_frames() noexcept;

	public:
		explicit Session(Game_window* win, Resolver resolver = nullptr);
		~Session();
		void refresh_fonts();
		void place_crest(int panel_top);
		Session(const Session&) = delete;
		Session& operator=(const Session&) = delete;

		class Paint {
			Session* owner;

		public:
			explicit Paint(bool modal);
			~Paint();
			Paint(const Paint&) = delete;
			Paint& operator=(const Paint&) = delete;
		};
	};
}
#endif
