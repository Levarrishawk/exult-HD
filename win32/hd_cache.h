// SPDX-License-Identifier: GPL-2.0-or-later
#pragma once
#include <cstddef>
#include <memory>
#include <string>

struct Hd_frame;
namespace Hd_art_cache {
// One reader per pack load. No open stream or decompression workspace
// remains once the game's frames are registered.
class Reader {
	struct State;
	std::unique_ptr<State> state;
public:
	Reader(const std::string& directory, bool si);
	~Reader();
	bool restore(std::size_t ordinal, const std::string& name, const std::string& row, bool rgb,
				 int sampling, bool rle, int width, int height, Hd_frame& frame);
};
}    // namespace Hd_art_cache
