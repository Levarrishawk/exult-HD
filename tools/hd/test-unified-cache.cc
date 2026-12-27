// SPDX-License-Identifier: GPL-2.0-or-later
// Run only against the tiny disposable pack made by unified-build.mjs.
#include "imagewin/hd.h"
#include "win32/hd_cache.h"
#include <cassert>
#include <chrono>
#include <filesystem>
#include <fstream>
#include <iostream>

using Hd_art_cache::Reader;

int main() {
	namespace fs = std::filesystem;
	const auto indexed = [](Reader& cache, std::string record = "1 0 0 0 a") {
		Hd_frame frame{};
		frame.cells.resize(1);
		if (!cache.restore(0, "1_0.png", record, false, 1, false, 1, 1, frame)) {
			assert(!frame.cells[0].valid);
			return false;
		}
		assert(frame.cells[0].valid);
		for (int i = 0; i < 16; ++i) assert(frame.cells[0].pixels[i] == i);
		return true;
	};
	const auto portrait = [](Reader& cache) {
		Hd_frame frame{};
		frame.cells.resize(3);
		frame.cells[2].valid = true; // Shape coverage survives fully transparent ink.
		frame.samples.resize(3);
		if (!cache.restore(1, "face2_0.png", "2 0 0 0 b 1 2 rgb", true, 2, true, 3, 1, frame)) {
			assert(!frame.cells[0].valid && frame.cells[2].valid);
			return false;
		}
		assert(frame.cells[0].valid && !frame.cells[1].valid && frame.cells[2].valid);
		for (unsigned i = 0; i < 64; ++i) {
			assert(frame.samples[0].pixels[i] == (i ? hd_color(5, i, 0, 0) : 0));
			assert(frame.samples[1].pixels[i] == 255 && frame.samples[2].pixels[i] == 255);
		}
		return true;
	};
	const auto read_first = [&] { Reader cache(".", false); return indexed(cache); };
	const auto read_second = [&] { Reader cache(".", false); return portrait(cache); };
	assert(fs::file_size("world.hdc") < 2048);
	{
		Reader cache(".", false), wrong(".", true), changed(".", false);
		assert(indexed(cache) && portrait(cache));
		assert(!indexed(wrong) && !indexed(changed, "1 0 0 0 f"));
		assert(portrait(changed) && read_second());
	}
	// Preserve the original NTFS stamp. Some filesystem implementations
	// round file times down to whole seconds on a write.
	fs::rename("1_0.png", "original.png");
	fs::copy_file("original.png", "1_0.png");
	fs::last_write_time("1_0.png", fs::last_write_time("original.png") + std::chrono::seconds(2));
	assert(!read_first() && read_second());
	fs::rename("1_0.png", "changed.png");
	fs::rename("original.png", "1_0.png");
	assert(read_first());
	std::ofstream("color/face2_0.png", std::ios::app | std::ios::binary).put('x');
	assert(!read_second());
	std::fstream file("world.hdc", std::ios::in | std::ios::out | std::ios::binary);
	std::uint32_t length;
	file.seekg(8);
	file.read(reinterpret_cast<char*>(&length), sizeof(length));
	assert(file && length && length < 1024);
	file.seekg(12 + length - 1);
	const int byte = file.get();
	file.seekp(12 + length - 1);
	file.put(static_cast<char>(byte ^ 1)); // Damage the first frame's checksum.
	file.close();
	assert(!read_first());
	fs::resize_file("world.hdc", 13);
	assert(!read_first() && !read_second());
	fs::rename("world.hdc", "bad.hdc");
	assert(!read_first());
	std::cout << "Artwork cache coverage, skipping, invalidation, corruption and fallback checks passed.\n";
}
