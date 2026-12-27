// SPDX-License-Identifier: GPL-2.0-or-later
// Private, disposable x64 cache. Only the source PNGs and manifests are
// authoritative. A frame holds 16 indexed bytes or 64 packed inks per cell.
#pragma once
#include <windows.h>
#include <zstd.h>
#include <array>
#include <cstdint>
#include <filesystem>
#include <string>
#include <unordered_map>
#include <vector>

namespace Hd_art_cache {
using Bytes = std::vector<unsigned char>;
using Path = std::filesystem::path;
constexpr std::uint64_t magic(bool si) {
	return si ? 0x0149534344483755ULL : 0x0147424344483755ULL;
}
constexpr std::size_t max_pixels = 320 * 256;
constexpr std::size_t max_chunk = 22 * 1024 * 1024;

// Fetch every file's length and last-write time in two directory scans.
// A stat/open for each of the 30,000+ images would defeat the cache.
struct Inventory {
	struct Stamp {
		std::uint64_t size, time;
	};
	std::unordered_map<std::string, Stamp> indexed, color;

	explicit Inventory(const Path& root) {
		for (bool rgb : {false, true}) {
			auto& files = rgb ? color : indexed;
			const Path glob = (rgb ? root / "color" : root) / "*.png";
			WIN32_FIND_DATAW info{};
			HANDLE search = FindFirstFileExW(glob.c_str(), FindExInfoBasic, &info, FindExSearchNameMatch, nullptr,
											FIND_FIRST_EX_LARGE_FETCH);
			if (search == INVALID_HANDLE_VALUE) continue;
			do {
				if (info.dwFileAttributes & (FILE_ATTRIBUTE_DIRECTORY | FILE_ATTRIBUTE_REPARSE_POINT)) continue;
				const auto time = info.ftLastWriteTime;
				const auto bytes = (std::uint64_t(info.nFileSizeHigh) << 32) | info.nFileSizeLow;
				files.emplace(Path(info.cFileName).u8string(), Stamp{bytes, (std::uint64_t(time.dwHighDateTime) << 32) | time.dwLowDateTime});
			} while (FindNextFileW(search, &info));
			FindClose(search);
		}
	}

	// These six words are inside the checksummed Zstandard frame. No C++
	// objects, pointer values or mutable renderer flags are serialized.
	using Tag = std::array<std::uint64_t, 6>;
	bool tag(Tag& out, const std::string& name, const std::string& row, int w, int h, int sampling, bool rgb) const {
		const auto a = indexed.find(name), b = color.find(name);
		if (a == indexed.end() || (rgb && b == color.end())) return false;
		std::uint64_t key = 14695981039346656037ULL;
		for (const auto* str : {&name, &row}) {
			for (const unsigned char c : *str) key = (key ^ c) * 1099511628211ULL;
		}
		out = {key, std::uint64_t(w) | (std::uint64_t(h) << 16) | (std::uint64_t(sampling) << 32),
			   a->second.size, a->second.time, rgb ? b->second.size : 0, rgb ? b->second.time : 0};
		return true;
	}
};
}    // namespace Hd_art_cache
