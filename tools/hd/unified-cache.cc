// SPDX-License-Identifier: GPL-2.0-or-later
// Offline compiler. Run in the staged pack directory, never in a source pack.
#include "imagewin/hd.h"
#include "win32/hd_cache_format.h"
#include <png.h>
#include <deque>
#include <fstream>
#include <future>
#include <iostream>
#include <memory>
#include <sstream>
#include <stdexcept>

using namespace Hd_art_cache;
struct Job {
	std::string name, row;
	int sampling;
	bool rgb;
};

static std::vector<Job> jobs(bool si) {
	std::vector<Job> out;
	for (const std::string type : {"frames", "npcs", "sprites", "faces"}) {
		std::ifstream manifest(type + ".txt");
		std::string row;
		const std::string prefix = si ? "exult-si-" : "exult-bg-";
		if (!std::getline(manifest, row) || row.compare(0, prefix.size(), prefix) != 0)
			throw std::runtime_error("Wrong or missing " + type + " manifest");
		while (std::getline(manifest, row)) {
			const auto p = row.find_first_not_of(" \t\r");
			if (p == std::string::npos || row[p] == '#') continue;
			std::istringstream fields(row);
			int id, n, x, y, npc, tiles, sampling = 1;
			std::string hash, mode;
			if (type == "npcs" && !(fields >> npc)) throw std::runtime_error(row);
			if (!(fields >> id >> n >> x >> y >> hash)) throw std::runtime_error(row);
			if (fields >> tiles >> sampling) fields >> mode;
			const std::string stem = type == "npcs" ? "npc" + std::to_string(npc) + "_"
					: type == "sprites" ? "sprite" : type == "faces" ? "face" : "";
			out.push_back({stem + std::to_string(id) + "_" + std::to_string(n) + ".png", row, sampling, mode == "rgb"});
		}
	}
	return out;
}

static Bytes png(const std::string& name, int& w, int& h, bool color) {
	png_image image{};
	image.version = PNG_IMAGE_VERSION;
	std::unique_ptr<png_image, decltype(&png_image_free)> guard(&image, png_image_free);
	if (!png_image_begin_read_from_file(&image, name.c_str()) ||
		image.width > 320 * 8 || image.height > 256 * 8 ||
		(color && (image.width != unsigned(w) || image.height != unsigned(h) ||
				   (image.format & PNG_FORMAT_FLAG_COLORMAP) || !(image.format & PNG_FORMAT_FLAG_COLOR))) ||
		(!color && (!(image.format & PNG_FORMAT_FLAG_COLORMAP) || image.colormap_entries != 256)))
		throw std::runtime_error("Unexpected PNG " + name);
	w = image.width;
	h = image.height;
	image.format = color ? PNG_FORMAT_RGBA : PNG_FORMAT_RGBA_COLORMAP;
	unsigned char palette[1024];
	Bytes data(w * h * (color ? 4 : 1));
	if (!png_image_finish_read(&image, nullptr, data.data(), 0, color ? nullptr : palette))
		throw std::runtime_error("Cannot decode " + name);
	return data;
}

static Bytes encode(const Job& job, const Inventory& inventory, ZSTD_CCtx* ctx) {
	int width = 0, height = 0;
	const auto indices = png(job.name, width, height, false);
	const auto colors = job.rgb ? png("color/" + job.name, width, height, true) : Bytes{};
	const int k = job.sampling * Hd_cell::scale;
	if ((k != 4 && k != 8) || (job.rgb && k != 8) || width % k || height % k)
		throw std::runtime_error("Unsupported sampling " + job.name);
	const int w = width / k, h = height / k;
	Inventory::Tag tag;
	if (!inventory.tag(tag, job.name, job.row, w, h, job.sampling, job.rgb))
		throw std::runtime_error("Missing image " + job.name);
	Bytes raw(sizeof(tag) + indices.size() * (k == 8 ? 4 : 1));
	std::memcpy(raw.data(), tag.data(), sizeof(tag));
	auto* payload = raw.data() + sizeof(tag);
	for (int y = 0; y < height; ++y) {
		for (int x = 0; x < width; ++x) {
			const int src = y * width + x;
			const int dst = (y / k * w + x / k) * k * k + (y % k) * k + x % k;
			const auto index = indices[src];
			if (k == 4) {
				payload[dst] = index;
			} else {
				Hd_ink ink = index;
				if (job.rgb) {
					const auto* c = &colors[4 * src];
					if (c[3] != (index == 255 ? 0 : 255)) throw std::runtime_error("Alpha mismatch " + job.name);
					ink = hd_color(index, c[0], c[1], c[2]);
				}
				std::memcpy(payload + 4 * dst, &ink, 4);
			}
		}
	}
	Bytes result(ZSTD_compressBound(raw.size()));
	const auto size = ZSTD_compress2(ctx, result.data(), result.size(), raw.data(), raw.size());
	if (ZSTD_isError(size) || size > max_chunk) throw std::runtime_error("Cannot compress " + job.name);
	result.resize(size);
	return result;
}

static void compile_artwork(bool si, const Path& destination) {
	const Inventory inventory(".");
	const auto work = jobs(si);
	std::ofstream output;
	output.exceptions(std::ios::failbit | std::ios::badbit);
	output.open(destination, std::ios::binary);
	const auto header = magic(si);
	output.write(reinterpret_cast<const char*>(&header), sizeof(header));

	// Read and compress in bounded batches, write strictly in manifest order.
	// Only the build tool needs workers. Gameplay reads one sequential stream.
	using Batch = std::vector<Bytes>;
	std::deque<std::future<Batch>> pending;
	const auto flush = [&] {
		const auto blocks = pending.front().get();
		pending.pop_front();
		for (const auto& chunk : blocks) {
			const std::uint32_t bytes = chunk.size();
			output.write(reinterpret_cast<const char*>(&bytes), sizeof(bytes));
			output.write(reinterpret_cast<const char*>(chunk.data()), bytes);
		}
	};
	constexpr std::size_t batch = 48;
	for (std::size_t begin = 0; begin < work.size(); begin += batch) {
		pending.push_back(std::async(std::launch::async, [&, begin] {
			std::unique_ptr<ZSTD_CCtx, decltype(&ZSTD_freeCCtx)> ctx(ZSTD_createCCtx(), ZSTD_freeCCtx);
			if (!ctx || ZSTD_isError(ZSTD_CCtx_setParameter(ctx.get(), ZSTD_c_compressionLevel, 1))
				|| ZSTD_isError(ZSTD_CCtx_setParameter(ctx.get(), ZSTD_c_checksumFlag, 1)))
				throw std::runtime_error("Zstandard initialization failed");
			Batch blocks;
			for (auto i = begin; i < std::min(work.size(), begin + batch); ++i)
				blocks.push_back(encode(work[i], inventory, ctx.get()));
			return blocks;
		}));
		if (pending.size() >= 5) flush();
	}
	while (!pending.empty()) flush();
	output.flush();
	std::cout << (si ? "SI" : "BG") << " cache: " << work.size() << " frames, "
			  << output.tellp() / (1024 * 1024) << " MiB" << std::endl;
	output.close();
}

#ifndef HD_SETUP
int wmain(int argc, wchar_t** argv) try {
	if (argc != 3 || (std::wstring(argv[1]) != L"bg" && std::wstring(argv[1]) != L"si")) return 2;
	compile_artwork(std::wstring(argv[1]) == L"si", Path(argv[2]));
	return 0;
} catch (const std::exception& e) {
	std::cerr << e.what() << std::endl;
	return 1;
}
#endif
