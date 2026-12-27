// SPDX-License-Identifier: GPL-2.0-or-later
#pragma once

class Audio;
class Game_window;

enum class Game_movie { intro, endgame };
// A skip bypasses the victory summary too. Only an unavailable movie should
// fall through to the original Exult sequence.
enum class Movie_result { unavailable, skipped, finished };
Movie_result play_game_movie(Game_movie movie, Game_window* gwin, Audio* audio);
