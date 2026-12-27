// SPDX-License-Identifier: GPL-2.0-or-later
#include "hd_cache.h"
#include "hd.h"
#include "hd_cache_format.h"
#include <cstdlib>
#include <fstream>

namespace Hd_art_cache {
struct Reader::State {
	std::ifstream input;
	Inventory files;
	std::unique_ptr<ZSTD_DCtx, decltype(&ZSTD_freeDCtx)> decoder{ZSTD_createDCtx(), ZSTD_freeDCtx};
	Bytes packed, raw;
	std::size_t next = 0;

	State(std::ifstream in, const Path& root) : input(std::move(in)), files(root) {}

	bool read(std::size_t ordinal) {
		if (!decoder || !input || ordinal < next) return false;
		while (next <= ordinal) {
			std::uint32_t length = 0;
			if (!input.read(reinterpret_cast<char*>(&length), sizeof(length)) || !length || length > max_chunk) {
				input.setstate(std::ios::failbit);
				return false;
			}
			// A rejected registration or an exhausted memory budget must
			// not move the next frame onto the wrong cached image.
			if (next++ != ordinal) {
				input.seekg(length, std::ios::cur);
				continue;
			}
			packed.resize(length);
			return bool(input.read(reinterpret_cast<char*>(packed.data()), length));
		}
		return false;
	}
};

Reader::Reader(const std::string& directory, bool si) {
	if (std::getenv("EXULT_HD_NO_CACHE")) return;
	const Path root = std::filesystem::u8path(directory);
	std::ifstream input(root / "world.hdc", std::ios::binary);
	std::uint64_t header;
	if (input.read(reinterpret_cast<char*>(&header), sizeof(header)) && header == magic(si))
		state = std::make_unique<State>(std::move(input), root);
}
Reader::~Reader() = default;

bool Reader::restore(std::size_t ordinal, const std::string& name, const std::string& row, bool rgb,
					 int sampling, bool rle, int width, int height, Hd_frame& frame) {
	if (!state || width <= 0 || height <= 0 || (sampling != 1 && sampling != 2)) return false;
	const auto count = std::size_t(width) * height;
	if (count > max_pixels || frame.cells.size() != count || (rgb && sampling != 2)
		|| (sampling == 2 && frame.samples.size() != count) || !state->read(ordinal)) return false;
	Inventory::Tag tag;
	if (!state->files.tag(tag, name, row, width, height, sampling, rgb)) return false;
	const auto& src = state->packed;
	auto& raw = state->raw;
	static_assert(sizeof(Hd_samples) == 64 * sizeof(std::uint32_t));
	const auto bytes = count * (sampling == 2 ? sizeof(Hd_samples) : 16);
	// Never allocate from values in the compressed stream. Require the
	// checksummed frame descriptor, expected length and full source identity.
	if (src.size() < 5 || !(src[4] & 4) || ZSTD_getFrameContentSize(src.data(), src.size()) != sizeof(tag) + bytes)
		return false;
	raw.resize(sizeof(tag) + bytes);
	if (ZSTD_decompressDCtx(state->decoder.get(), raw.data(), raw.size(), src.data(), src.size()) != raw.size() ||
		std::memcmp(raw.data(), tag.data(), sizeof(tag)) != 0) return false;
	const auto* data = raw.data() + sizeof(tag);
	if (sampling == 2) {
		std::memcpy(frame.samples.data(), data, bytes);
		for (std::size_t i = 0; i < count; ++i) {
			const auto& pixels = frame.samples[i].pixels;
			frame.cells[i].valid = frame.cells[i].valid ||
				std::any_of(pixels.begin(), pixels.end(), [](Hd_ink ink) { return ink != 255; });
		}
	} else {
		if (!rle && std::memchr(data, 255, bytes)) return false;
		for (std::size_t i = 0; i < count; ++i) {
			std::memcpy(frame.cells[i].pixels.data(), data + 16 * i, 16);
			frame.cells[i].valid = true;
		}
	}
	return true;
}
}    // namespace Hd_art_cache
