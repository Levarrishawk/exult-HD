// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_WORLD_LIGHTS_H
#define EXULT_HD_WORLD_LIGHTS_H

#include "hd.h"
#include "hd_shadows.h"

#include <bitset>

// BG rules refer to particular frames, not just shape numbers. In SI
// only opt in after the pack loader verifies a matching source record.
struct Hd_environment {
	bool enabled = false;
	bool britannia = false;
	std::bitset<1024 * 32> world;
	std::bitset<256 * 64> sprites;

	bool shared(int id, int frame, bool sprite = false) const {
		if (!enabled) return false;
		if (britannia) return true;
		if (id < 0 || frame < 0 || frame >= 64) return false;
		if (sprite) return id < 256 && sprites[id * 64 + frame];
		return id < 1024 && world[id * 32 + (frame & 31)];
	}

	void accept(int id, int frame, bool sprite) {
		if (sprite && id >= 0 && id < 256 && frame >= 0 && frame < 64) sprites.set(id * 64 + frame);
		if (!sprite && id >= 0 && id < 1024 && frame >= 0 && frame < 32) world.set(id * 32 + frame);
	}
};
inline Hd_environment hd_environment;

// A projection of live map objects for one world view. Coordinates here are
// logical world pixels relative to the camera, including negative positions.
// No object or sprite pointers survive the map paint.
class Hd_world_lights {
public:
	// In logical pixels (eight per tile). Include the full reach of a
	// hearth so scrolling past the edge cannot switch its light off.
	static constexpr int margin = 192;

	static int reach(Hd_cell::Material kind) {
		switch (kind) {
		case Hd_cell::hearth: return margin;
		case Hd_cell::lamp: return 160;
		case Hd_cell::sconce: return 128;
		case Hd_cell::torch: return 104;
		case Hd_cell::candle: return 80;    // Maximum for a group.
		default: return 0;
		}
	}
	struct Emitter {
		Hd_cell::Material kind;
		int x, y, weight;
		int left, top, right, bottom;
		Hd_shadows::Point origin;
		int wicks = 1;

		bool contains(int px, int py) const {
			return px >= left && px <= right && py >= top && py <= bottom;
		}
	};

private:
	int width = 0, height = 0;
	std::vector<Emitter> lamps;
	std::vector<unsigned char> outside;
	bool fringe = false;

	int index(int x, int y) const {
		return (y + margin) * (width + 2 * margin) + x + margin;
	}

public:
	Hd_shadows geometry;

	// Cheap prefilter for map objects. The individual frame's material
	// remains authoritative (e.g. a stove can have a cold and a hot frame).
	inline static std::bitset<1024> shapes;
	static bool candidate(int id) {
		return static_cast<unsigned int>(id) < shapes.size() && shapes[id];
	}

	void begin(int w, int h) {
		width = w;
		height = h;
		lamps.clear();
		fringe = false;
		geometry.clear();
	}

	bool matches(int w, int h) const {
		return w == width && h == height && (!lamps.empty() || geometry.active());
	}

	const auto& emitters() const { return lamps; }

	bool needs_fringe() const { return fringe; }

	bool nearby(int x, int y, const Hd_frame& f) const {
		x -= f.left;
		y -= f.above;
		return x + f.width > -margin && y + f.height > -margin && x < width + margin && y < height + margin;
	}

	// Measure the whole emitter once, before clipping. In particular a lamp
	// crossing the edge keeps the same center and output down to its last pane.
	// The result is valid until the next placement or map paint.
	const Emitter* place(int x, int y, const Hd_frame& f, int base = 0, int frame = 0,
						 const Hd_shadows::Point* carrier = nullptr) {
		if (f.cells.empty() || !nearby(x, y, f) || lamps.size() >= 96) {
			return nullptr;
		}
		const auto kind = f.cells.front().material();
		if (!f.cells.front().light_source()) {
			return nullptr;
		}
		int left = f.width, right = 0, top = f.height, bottom = 0, weight = 0;
		std::int64_t sum_x = 0, sum_y = 0;
		for (int j = 0; j < f.height; ++j) {
			for (int i = 0; i < f.width; ++i) {
				const auto& cell = f.cells[j * f.width + i];
				if (cell.glow < 4 || !cell.valid) {
					continue;
				}
				sum_x += i * cell.glow;
				sum_y += j * cell.glow;
				weight += cell.glow;
				left = std::min(left, i);
				right = std::max(right, i);
				top = std::min(top, j);
				bottom = std::max(bottom, j);
			}
		}
		if (!weight) {
			return nullptr;
		}
		// BG's lit light source (338) has three five-wick stands and
		// a bare flame (16). The laboratory burner only has frame 1.
		const int pose = frame & 31;
		int wicks = 1;
		if (kind == Hd_cell::candle) {
			if (pose == 16) wicks = 0;
			else if (pose >= 3 && pose <= 5) wicks = 5;
		}
		const int ax = x, ay = y;
		x -= f.left;
		y -= f.above;
		const int cx = x + static_cast<int>((sum_x + weight / 2) / weight);
		const int cy = y + static_cast<int>((sum_y + weight / 2) / weight);
		// Include potential neighbors just beyond the candle's own range.
		const int range = !wicks ? margin : reach(kind) + (kind == Hd_cell::candle ? 24 : 0);
		if (cx <= -range || cy <= -range || cx >= width + range || cy >= height + range) {
			return nullptr;
		}
		// Recover the flame above its supporting tile. The luminous glass
		// need not be exactly centered on the base of a lantern.
		const int height_hint = (ax - cx + ay - cy) / 2 - 3;
		const int rise = carrier ? 13 : kind == Hd_cell::lamp ? std::clamp(height_hint, 12, 28)
						 : kind == Hd_cell::sconce ? 12 : kind == Hd_cell::torch ? 10
						 : kind == Hd_cell::hearth || !wicks ? 7 : wicks > 1 ? std::clamp(height_hint, 6, 22) : 4;
		const int z = base + rise;
		Hd_shadows::Point origin{cx + z, cy + z, z};
		if (carrier) {
			// Some weapon poses overlap the torso in projection. Keep the
			// flame a hand's reach out along the arm, even in those poses.
			const int dx = origin.x - carrier->x, dy = origin.y - carrier->y;
			const double distance = std::hypot(dx, dy);
			if (distance < 10) {
				origin.x = carrier->x + (distance ? int(std::round(dx * 10 / distance)) : 0);
				origin.y = carrier->y + (distance ? int(std::round(dy * 10 / distance)) : 10);
			}
		} else if (kind == Hd_cell::sconce) {
			// BG's two wall mounts occupy the same tile as the masonry.
			// Offset into the room along the normal of the mounted face.
			if (frame & 1) {
				origin.x = ax + base + 4;
			} else {
				origin.y = ay + base + 4;
			}
		}
		lamps.push_back({kind, cx, cy, std::min(512, weight), left + x, top + y, right + x, bottom + y, origin, wicks});
		if (!fringe && (cx < 25 || cy < 25 || cx >= width - 25 || cy >= height - 25)) {
			fringe = true;
			outside.assign((width + 2 * margin) * (height + 2 * margin), 0);
		}
		return &lamps.back();
	}

	// Project just the silhouettes of nearby architecture outside the
	// viewport. The actual composited surface is always used inside it.
	void block(int x, int y, const Hd_frame& f) {
		if (!fringe || f.cells.empty()) {
			return;
		}
		const auto& surface = f.cells.front();
		if (surface.height() != 2 && surface.material() != Hd_cell::wall) {
			return;
		}
		x -= f.left;
		y -= f.above;
		const int x0 = std::max(-margin, x), x1 = std::min(width + margin, x + f.width);
		const int y0 = std::max(-margin, y), y1 = std::min(height + margin, y + f.height);
		for (int j = y0; j < y1; ++j) {
			for (int i = x0; i < x1; ++i) {
				if (i >= 0 && j >= 0 && i < width && j < height) {
					continue;
				}
				const auto& c = f.cells[(j - y) * f.width + (i - x)];
				if (c.valid) {
					auto& v = outside[index(i, j)];
					if ((v & 3) != 2) {
						v = c.elevation;
					}
				}
			}
		}
	}

	unsigned char edge(int x, int y) const {
		if (!fringe || x < -margin || y < -margin || x >= width + margin || y >= height + margin) {
			return 0;
		}
		return outside[index(x, y)];
	}
};

// Exult paints one game world at a time, including alternate camera views.
inline Hd_world_lights hd_world_lights;
#endif
