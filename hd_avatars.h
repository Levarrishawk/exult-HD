// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_AVATARS_H
#define EXULT_HD_AVATARS_H

#include "hd_pack.h"

// Optional Black Gate imports. The SI shape is a stable archive key, while
// the high number used by the actor can change with Exult's import table.
namespace Hd_avatars {
	class Cache {
		struct Entry {
			int source, left, above;
			std::uint32_t hash;
			bool failed = false;
		};
		struct Pose {
			int shape, frame;
			std::size_t bytes;
			std::unique_ptr<Hd_frame> art;
		};
		std::string directory;
		std::map<std::pair<int, int>, Entry> entries;
		std::list<Pose> poses;
		std::size_t limit = 0, used = 0;

	public:
		void configure(const std::string& dir, const std::vector<std::pair<int, int>>& imports, std::size_t spare) {
			std::ifstream input(dir + "/avatars.txt");
			if (!spare || !Hd_pack::read_header(input, Hd_pack::Game::black_gate, "avatars")) {
				return;
			}
			directory = dir;
			limit = std::min(spare, 2 * Hd_pack::Budget::mib);
			for (const auto& line : Hd_pack::read_rows(input)) {
				std::istringstream row(line);
				Entry e{};
				int n;
				if (!(row >> e.source >> n >> e.left >> e.above >> std::hex >> e.hash)
					|| e.source < 1024 || e.source > 1029 || n < 0 || n >= 32) {
					continue;
				}
				for (const auto& [local, source] : imports) {
					if (source == e.source && local >= 1024) {
						entries.emplace(std::make_pair(local, n), e);
					}
				}
			}
			std::cout << "HD: " << entries.size() << " imported Avatar poses registered, " << limit / 1024
					  << " KiB cache." << std::endl;
		}

		std::size_t resident_bytes() const {
			return used;
		}

		const Hd_frame* resolve(Vga_file& shapes, int id, int frame) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
			if (frame < 0 || frame >= 64 || entries.empty()) {
				return nullptr;
			}
			const int n = frame & 31;
			auto it = entries.find({id, n});
			if (it == entries.end() || it->second.failed) {
				return nullptr;
			}
			for (auto p = poses.begin(); p != poses.end(); ++p) {
				if (p->shape == id && p->frame == frame) {
					poses.splice(poses.begin(), poses, p);
					return poses.front().art.get();
				}
			}
			auto& e = it->second;
			auto* shape = shapes.get_shape(id, n);
			if (!shape || !shape->is_rle() || shape->get_xleft() != e.left || shape->get_yabove() != e.above) {
				e.failed = true;
				return nullptr;
			}
			const auto bytes = std::size_t(shape->get_width()) * shape->get_height() * (sizeof(Hd_cell) + sizeof(Hd_samples));
			// Count both orientations while making a diagonal reflection.
			const auto required = frame == n ? bytes : bytes * 2;
			if (!bytes || required > limit) {
				return nullptr;
			}
			while (required > limit - used) {
				used -= poses.back().bytes;
				poses.pop_back();
			}
			// The two blond bodies are exact copies of the BG defaults.
			const auto base = e.source == 1028 ? "721" : e.source == 1029 ? "989" : "avatar" + std::to_string(e.source);
			const auto file = base + "_" + std::to_string(n) + ".png";
			Hd_pack::Budget budget("2");
			auto art = Hd_pack::load_frame(directory + "/" + file, *shape, e.hash, 1, 2, budget);
			if (!art || art->highest_index >= 224 || !Hd_pack::load_color(directory + "/color/" + file, *art)) {
				e.failed = true;
				return nullptr;
			}
			if (frame != n) {
				art = std::make_unique<Hd_frame>(art->reflected());
			}
			art->sampled_opacity = true;
			poses.push_front({id, frame, bytes, std::move(art)});
			used += bytes;
			return poses.front().art.get();
#else
			(void)shapes;
			(void)id;
			(void)frame;
			return nullptr;
#endif
		}
	};

	inline Cache cache;
}    // namespace Hd_avatars
#endif
