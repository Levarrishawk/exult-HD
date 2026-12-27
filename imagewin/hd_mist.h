// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_MIST_H
#define EXULT_HD_MIST_H

#include "hd_lightmap.h"

// Low banks gather in damp hollows. A separate layer tracks Exult's
// actual fog event. Both are sampled in world pixels, before UI composition.
class Hd_mist {
	// Sparse sources deposit moisture on the world tile lattice. Sample
	// between nodes so there are no straight edges at the shore.
	struct Node {
		int damp = 0, trees = 0, graves = 0;
	};
	struct Sample {
		int gain = 256, r = 0, g = 0, b = 0;
	};
	std::vector<Node> grid;
	std::vector<unsigned char> drift;
	std::vector<unsigned char> roof;
	std::vector<Sample> field;
	int width = 0, height = 0, stride = 0, ox = 0, oy = 0;
	int chill = 0, strength = 0, previous = 0;
	bool fog = false, rising = false, local = false;
	std::uint64_t changed = 0;

	void deposit(int x, int y, int radius, int weight, int Node::*channel) {
		x += ox & 7;
		y += oy & 7;
		const int r = radius * 8;
		for (int j = std::max(0, (y - r) / 8); j <= std::min((height + 14) / 8, (y + r) / 8); ++j) {
			for (int i = std::max(0, (x - r) / 8); i <= std::min(stride - 1, (x + r) / 8); ++i) {
				const int dx = i * 8 - x, dy = j * 8 - y;
				const int falloff = std::max(0, r * r - dx * dx - dy * dy) * 256 / (r * r);
				int& value = grid[j * stride + i].*channel;
				value += weight * falloff * falloff / 65536;
				if (value > (channel == &Node::trees ? 96 : 0)) {
					local = true;
				}
			}
		}
	}

	int moisture(int x, int y) const {
		x += ox & 7;
		y += oy & 7;
		const auto* p = &grid[(y >> 3) * stride + (x >> 3)];
		auto density = [](const Node& n) {
			return std::min(256, n.damp + std::min(185, std::max(0, n.trees - 96)) + n.graves);
		};
		const int u = x & 7, v = y & 7;
		const int top = density(*p) * (8 - u) + density(p[1]) * u;
		const int bottom = density(p[stride]) * (8 - u) + density(p[stride + 1]) * u;
		return (top * (8 - v) + bottom * v) * chill / 16384;
	}

	// The noise lattice repeats at the Britannia seam (24,576 pixels).
	// Cubic interpolation keeps drift continuous across lattice boundaries.
	static float noise(float x, float y, unsigned seed) {
		const int i = int(std::floor(x)), j = int(std::floor(y));
		auto smooth = [](float t) { return t * t * (3 - 2 * t); };
		const float u = smooth(x - i), v = smooth(y - j);
		auto hash = [seed](int a, int b) {
			unsigned n = (unsigned(a) & 63) * 0x9e3779b9u ^ (unsigned(b) & 63) * 0x85ebca6bu ^ seed;
			n ^= n >> 16;
			n *= 0x7feb352du;
			n ^= n >> 15;
			return float((n * 0x846ca68bu) >> 16) / 65535.f;
		};
		auto row = [&](int b) { return hash(i, b) * (1 - u) + hash(i + 1, b) * u; };
		return row(j) * (1 - v) + row(j + 1) * v;
	}

	static int wisp(int wx, int wy, float t) {
		const float x = float(wx & 8191), y = float(wy & 8191);
		const float warp = noise(x / 64 - t / 32, y / 32 + t / 64, 17) - .5f;
		const float a = noise(x / 128 - t / 32, y / 64 - t / 64, 61);
		const float b = noise(x / 64 - t / 8, y / 16 + warp, 833);
		const float c = noise(x / 32 - t / 4, y / 8 + 2 * warp - t / 16, 923);
		const float d = noise(x / 16 - t / 2, y / 4 + 4 * warp - t / 8, 35);
		return std::clamp(int(158 * a + 184 * b + 102 * c + 56 * d) - 128, 0, 255);
	}

public:
	static constexpr int margin = 64;

	void reset() {
		width = height = chill = strength = previous = 0;
		fog = rising = local = false;
	}

	bool foggy() const { return fog; }
	bool regional() const { return chill > 0; }
	bool collecting() const { return regional() || fog || strength; }
	bool active() const { return local || fog || strength; }

	void begin(int w, int h, int origin_x, int origin_y, int minutes, bool event) {
		width = w;
		height = h;
		ox = origin_x;
		oy = origin_y;
		fog = event;
		if (!fog && !strength) {
			rising = false;
			previous = 0;
		}
		local = false;
		roof.clear();
		// Mist builds after sunset, peaks at first light and burns away
		// through the morning. The two sides of midnight meet exactly.
		const int m = minutes < 720 ? minutes + 1440 : minutes;
		chill = std::clamp(std::min({m - 1140, 256, 2 * (1950 - m)}), 0, 256);
		if (regional()) {
			stride = (width + 7) / 8 + 2;
			grid.assign(size_t(stride) * ((height + 7) / 8 + 2), {});
		}
	}

	static bool marsh_tile(int id, int frame) {
		return id == 22 || id == 67 || (id == 8 && (frame == 9 || frame == 10)) || (id >= 113 && id <= 117);
	}

	void terrain(int x, int y, int id, int frame, bool water) {
		const bool marsh = marsh_tile(id, frame);
		if (marsh || water) {
			deposit(x + 4, y + 4, 6, marsh ? 23 : 9, &Node::damp);
		}
	}

	static bool source(int id) {
		// BG tree trunks, crowns, silverleaf trees and grave markers.
		switch (id) {
		case 181: case 185: case 306: case 310: case 325: case 328:
		case 332: case 453: case 631: case 643: case 670: case 674:
		case 683: case 715: case 826: case 932:
			return true;
		default:
			return false;
		}
	}

	void object(int x, int y, int id) {
		if (id == 715) {
			deposit(x - 5, y - 5, 9, 148, &Node::graves);
		} else {
			deposit(x - 16, y - 16, 12, 96, &Node::trees);
		}
	}

	void shelter(int x, int y, int w, int h) {
		if (x + w <= 0 || x >= width || y + h <= 0 || y >= height) {
			return;
		}
		if (roof.empty()) {
			roof.resize(size_t(width) * height);
		}
		for (int j = std::max(0, y); j < std::min(height, y + h); ++j) {
			auto* row = roof.data() + j * width;
			std::fill(row + std::max(0, x), row + std::min(width, x + w), 1);
		}
	}

	// Also used by lightning, which can arrive between two map paints.
	bool sheltered(int x, int y, Hd_shadows::Point p) const {
		return !roof.empty() && (roof[y * width + x] || (p.x < width && p.y < height && roof[p.y * width + p.x]));
	}

	bool prepare(const Hd_cell* first, int pitch, int w, int h, const Hd_shadows& scene, const Hd_atmosphere& sky,
				 const Hd_lightmap& lights, std::uint64_t ticks, int brightness) {
		if (!active() || !sky.enabled() || !scene.active() || width != w || height != h) {
			return false;
		}
		if (rising != fog) {
			previous = strength;
			rising = fog;
			changed = ticks;
		}
		const int elapsed = int(std::min<std::uint64_t>(ticks - changed, 3000));
		strength = previous + ((fog ? 256 : 0) - previous) * elapsed / 3000;
		if (!strength && !local) {
			return false;
		}
		const float seconds = float(ticks % 4096000) / 1000.f;
		// Evaluate the layered wind field at half resolution. Align it
		// to even world pixels, including for odd camera offsets.
		const int step = width / 2 + 2;
		const int rows = height / 2 + 2;
		drift.resize(size_t(rows) * step);
		for (int j = 0; j < rows; ++j) {
			for (int i = 0; i < step; ++i) {
				drift[j * step + i] = static_cast<unsigned char>(wisp((ox & ~1) + i * 2, (oy & ~1) + j * 2, seconds));
			}
		}
		field.resize(size_t(width) * height);
		const auto air = sky.mist_color(brightness);
		const int lift = sky.fog_lift() * strength / 256;
		for (int y = 0; y < height; ++y) {
			const auto* row = &drift[((y + (oy & 1)) / 2) * step];
			const int dy = ((y + oy) & 1) * step;
			for (int x = 0; x < width; ++x) {
				auto& out = field[y * width + x];
				out = {};
				const auto& art = first[y * pitch + x];
				const auto p = scene.receiver(x, y);
				if (!art.valid || sheltered(x, y, p)) {
					continue;
				}
				const int bank = local ? moisture(x, y) : 0;
				if (!strength && !bank) {
					continue;
				}
				// The ray through a raised object crosses less low mist.
				// Separate the broader airborne layer from ground wisps.
				const int z = std::max(p.z, art.height() == 2 ? 28 : art.height() ? 8 : 0);
				const int air_path = std::max(64, 256 - 6 * z);
				const int ground_path = std::max(42, 256 - 9 * z);
				const auto* s = row + (x + (ox & 1)) / 2;
				const int dx = (x + ox) & 1;
				const int wisps = (s[0] + s[dx] + s[dy] + s[dx + dy] + 2) / 4;
				const int high = strength * (22 + wisps * 3 / 8) * air_path / 65536;
				const int low = std::max(bank, strength / 2) * std::max(0, wisps - 52) * ground_path / 114688;
				const int light = lights.incident(x, y);
				const int alpha = std::min(154, high + low) * (512 - std::min(180, light)) / 512;
				if (!alpha) {
					continue;
				}
				// Remove part of the uniform fog already present in BG's
				// palette before applying the depth-dependent airlight.
				out.gain = (256 - alpha) * (256 + lift) / 256;
				auto scatter = [&](int base, int warm, int gray) {
					const int tint = base + (warm - base) * std::min(256, light * 3 / 2) / 256;
					return tint * alpha - gray * lift * out.gain / 256;
				};
				out.r = scatter(air.r, 255, 135);
				out.g = scatter(air.g, 191, 146);
				out.b = scatter(air.b, 112, 153);
			}
		}
		return true;
	}

	Hd_lighting::Color apply(int x, int y, Hd_lighting::Color c) const {
		const auto& f = field[y * width + x];
		auto channel = [&](int base, int air) {
			return static_cast<unsigned char>(std::clamp((base * f.gain + air + 128) / 256, 0, 255));
		};
		return {channel(c.r, f.r), channel(c.g, f.g), channel(c.b, f.b)};
	}
};

inline Hd_mist hd_mist;
#endif
