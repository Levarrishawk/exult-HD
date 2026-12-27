// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_INTERIOR_H
#define EXULT_HD_INTERIOR_H

#include "hd_clouds.h"

// Buildings are collected in ground coordinates during the normal map paint.
// Hidden ceilings define the room. The current wall and door footprints
// determine which parts of its perimeter can admit light.
class Hd_interior {
	static constexpr int tile = 8, margin = 80;
	enum Pane : unsigned char { none, paired, single, shutters };
	struct Tile {
		bool roof = false, wall = false;
		Pane pane = none;
		bool vertical = false;
	};
	struct Opening {
		int x, y, nx, ny, radius;    // Inner edge, inward normal, half width.
		Pane pane;
	};
	struct Light {
		unsigned char shade = 0, diffuse = 0, beam = 0, air = 0;
	};
	int width = 0, height = 0, cols = 0, rows = 0, left = 0, top = 0;
	int floor_z = 0, minutes = 0, ox = 0, oy = 0;
	int daylight = 0, warmth = 0;
	bool roofed = false, moving = false;
	std::vector<Tile> tiles;
	std::vector<Opening> openings;
	std::vector<Light> field;
	std::vector<std::uint64_t> blend;

	bool inside(int x, int y) const {
		return x >= 0 && y >= 0 && x < cols && y < rows;
	}

	bool sheltered(int x, int y) const {
		x -= left;
		y -= top;
		return x >= 0 && y >= 0 && x / tile < cols && y / tile < rows
				&& tiles[y / tile * cols + x / tile].roof;
	}

	// Scan a run along the roof edge. A window sits on a short sill.
	// An empty run between jambs is a doorway, including a swung leaf
	// whose current footprint is perpendicular to its original wall.
	void opening(int x, int y, int nx, int ny) {
		const int i = y * cols + x, normal = nx + ny * cols;
		const int along = nx ? cols : 1;
		const auto& start = tiles[i];
		if (tiles[i - normal].roof || !tiles[i + normal].roof) return;
		if (start.pane ? start.vertical != bool(nx) : start.wall) return;
		const auto match = [&](int a) {
			const auto& t = tiles[a];
			return t.roof && !tiles[a - normal].roof && t.pane == start.pane
					&& (t.pane ? t.vertical == start.vertical : !t.wall);
		};
		if (match(i - along)) return;
		int n = 1;
		while (n <= 6 && inside(x + n * std::abs(ny), y + n * std::abs(nx)) && match(i + n * along)) ++n;
		if (n > 6 || !inside(x + n * std::abs(ny), y + n * std::abs(nx))) return;
		if (!start.pane && (!tiles[i - along].wall || !tiles[i + n * along].wall)) return;
		const int cx = left + tile * x + (nx ? 4 + 4 * nx : 4 * n);
		const int cy = top + tile * y + (ny ? 4 + 4 * ny : 4 * n);
		openings.push_back({cx, cy, nx, ny, n * 4, start.pane});
	}

	static float ramp(float amount) { return std::clamp(amount, 0.f, 1.f); }

	// A ray enters through the inner face of an exterior opening. The
	// wall itself is solid in the normal shadow volume, even for glass.
	struct Shaft {
		Opening a;
		int tx, ty, aperture, sill, lintel;
		float along, inverse, direct, ambient;

		float transmission(float u, float z) const {
			const float blur = 1.6f + z * .08f;
			float span = ramp(.5f + (aperture - std::abs(u)) / (2 * blur));
			if (a.pane == paired) span *= ramp(.5f + (std::abs(u) - 3.f) / (2 * blur));
			const float rise = std::min(z - sill, lintel - z);
			return span * ramp(.5f + rise / (2 * blur));
		}
	};
	std::vector<Shaft> shafts;

	void project(const Opening& a, const Hd_clouds* clouds, float dx, float dy, int sun) {
		const int tx = std::abs(a.ny), ty = std::abs(a.nx);
		const float inward = dx * a.nx + dy * a.ny;
		const int cloud = clouds ? clouds->obscurity(a.x, a.y) : 0;
		const bool glass = a.pane == paired || a.pane == single;
		const float direct = ramp((inward - .12f) * 1.6f) * float(sun) / 256
						   * (1.f - cloud / 272.f) * (glass ? .84f : 1.f);
		const float ambient = float(daylight) / 256 * (1.f - cloud / 600.f) * (glass ? .8f : 1.f);
		shafts.push_back({a, tx, ty, std::max(1, a.radius - (glass ? 5 : 1)), a.pane ? 8 : 0,
						  glass ? 17 : 20, dx * tx + dy * ty, direct > 0 ? 1.f / inward : 0.f, direct, ambient});
	}

	void cast_row(int y, const Shaft& shaft, const Hd_shadows& scene) {
		const auto& a = shaft.a;
		const int cx = a.x - floor_z, cy = a.y - floor_z;
		const int reach = 80;
		if (y < cy - reach || y >= cy + reach) return;
		const int x0 = std::max(0, cx - reach), x1 = std::min(width, cx + reach);
		const auto source = [&](int u, int z) {
			return Hd_shadows::Point{a.x + shaft.tx * u + a.nx, a.y + shaft.ty * u + a.ny, floor_z + z};
		};
		for (int x = x0; x < x1; ++x) {
			auto& out = field[y * width + x];
			if (!out.shade) continue;
			auto p = scene.receiver(x, y);
			const int z = p.z - floor_z;
			const int d = (p.x - a.x) * a.nx + (p.y - a.y) * a.ny;
			const int u = (p.x - a.x) * shaft.tx + (p.y - a.y) * shaft.ty;
			if (z >= shaft.lintel || d < -20 || d > 65 || std::abs(u) > 80) continue;
			++p.z;
			const int offset = std::max(0, std::abs(u) - shaft.aperture);
			const int r2 = d * d + offset * offset * 2;
			if (d >= 0 && r2 < 48 * 48) {
				const float decay = 1.f - r2 / float(48 * 48);
				const auto point = source(std::clamp(u, -shaft.aperture, shaft.aperture), 13);
				if (!scene.blocked(p, point)) {
					const int wash = int(shaft.ambient * 94 * decay * decay);
					out.diffuse = static_cast<unsigned char>(std::min(146, out.diffuse + wash));
				}
			}
			if (!shaft.direct) continue;
			if (d >= 0) {
				const float drop = d * shaft.inverse;
				const float pane_u = u - drop * shaft.along;
				const float light = shaft.transmission(pane_u, z + drop);
				if (light && !scene.blocked(p, source(int(pane_u), int(z + drop)))) {
					out.beam = std::max(out.beam, static_cast<unsigned char>(light * shaft.direct * 214));
				}
			}
			// Integrate a thin veil of suspended dust between the nearest
			// opaque surface and the top of the shaft, along the view ray.
			float volume = 0;
			for (int dz = 2; dz + z < shaft.lintel; dz += 3) {
				const int dist = d + dz * (a.nx + a.ny);
				if (dist < 0) continue;
				const float drop = dist * shaft.inverse;
				const float pane_u = u + dz - drop * shaft.along;
				const float light = shaft.transmission(pane_u, z + dz + drop);
				if (!light) continue;
				const Hd_shadows::Point sample{p.x + dz, p.y + dz, p.z + dz};
				if (!scene.blocked(sample, source(int(pane_u), int(z + dz + drop)))) volume += light;
			}
			out.air = std::max(out.air, static_cast<unsigned char>(volume * shaft.direct * 9));
		}
	}

	void motes(const Shaft& shaft, const Hd_shadows& scene, float dx, float dy, std::uint64_t ticks) {
		const auto& a = shaft.a;
		const int cx = a.x - floor_z, cy = a.y - floor_z;
		if (shaft.direct < .16f || cx < -80 || cy < -80 || cx >= width + 80 || cy >= height + 80) return;
		// Stable phase per opening, including when the map wraps.
		const unsigned seed = unsigned((ox + a.x + 24576) % 24576) * 13
							+ unsigned((oy + a.y + 24576) % 24576) * 23;
		for (int i = 0; i < 10; ++i) {
			const double phase = (seed % 127) + i * 13.7 + (ticks % 120000) * (7 + i % 3) * (6.28318530718 / 120000);
			const float u = shaft.aperture * float(.78 * std::sin(phase + i * 3));
			const float head = shaft.lintel - 3.f - i % 5;
			const float drop = head * float(.45 + .36 * std::sin(2 * phase + i));
			const float z = head - drop;
			const float fx = cx + shaft.tx * u + dx * drop - z, fy = cy + shaft.ty * u + dy * drop - z;
			const int x = int(std::floor(fx)), y = int(std::floor(fy));
			const float sparkle = shaft.direct * 54 * float(.5 + .5 * std::sin(4 * phase)) * shaft.transmission(u, head);
			// Split each mote across its four nearest nodes for smooth subpixel motion.
			for (int j = y; j <= y + 1; ++j) {
				for (int k = x; k <= x + 1; ++k) {
					if (k < 0 || j < 0 || k >= width || j >= height || scene.surface(k, j) >= z + floor_z) continue;
					auto& out = field[j * width + k];
					if (out.air < 3) continue;
					const int glow = int(sparkle * (1 - std::abs(k - fx)) * (1 - std::abs(j - fy)));
					out.air = static_cast<unsigned char>(std::min(110, out.air + glow));
					moving = true;
				}
			}
		}
	}

public:
	bool cutaway() const { return width > 0; }
	bool active() const { return moving; }

	void reset() {
		width = height = 0;
		roofed = moving = false;
		openings.clear();
	}

	void begin(int w, int h, int origin_x, int origin_y, int time, int cutoff) {
		reset();
		if (cutoff < 4 || cutoff >= 31 || w <= 0 || h <= 0) return;
		width = w;
		height = h;
		minutes = time;
		ox = origin_x;
		oy = origin_y;
		floor_z = std::max(0, (cutoff - 5) * 4);
		left = -margin - (ox % tile + tile) % tile;
		top = -margin - (oy % tile + tile) % tile;
		cols = (w + margin + floor_z - left) / tile + 2;
		rows = (h + margin + floor_z - top) / tile + 2;
		tiles.assign(size_t(cols) * rows, {});
	}

	// Top-left and footprint are in ground pixels, before the lift offset.
	void rectangle(int x, int y, int w, int h, int id, int frame, bool ceiling = false) {
		if (!cutaway()) return;
		const int x0 = x - left, y0 = y - top;
		for (int j = y0; j < y0 + h; j += tile) {
			for (int i = x0; i < x0 + w; i += tile) {
				if (i < 0 || j < 0 || !inside(i / tile, j / tile)) continue;
				auto& t = tiles[j / tile * cols + i / tile];
				if (ceiling) {
					t.roof = roofed = true;
					continue;
				}
				t.wall = true;
				if (id == 438 || id == 732 || id == 322 || id == 372) {
					t.vertical = h > w;
					t.pane = id == 322 || id == 372 ? shutters : frame < 2 ? paired : single;
				}
			}
		}
	}

	bool prepare(std::uint64_t ticks, int w, int h, const Hd_shadows& scene,
				 const Hd_atmosphere& sky, const Hd_clouds* clouds) {
		moving = false;
		openings.clear();
		if (!roofed || !sky.enabled() || w != width || h != height || minutes <= 300 || minutes >= 1200) return false;
		const int horizon = std::clamp(std::min(minutes - 300, 1200 - minutes) * 256 / 60, 0, 256);
		daylight = sky.skylight() * horizon / 256;
		if (daylight < 8) return false;
		const int sun = std::min(daylight, sky.sun());
		const double phase = std::clamp((minutes - 720) / 360., -1., 1.) * 1.5707963267948966;
		const float dx = float(3.12 * std::sin(phase)), dy = 1.38f;
		warmth = int(std::abs(dx) * 18);
		for (int y = 1; y < rows - 1; ++y) {
			for (int x = 1; x < cols - 1; ++x) {
				if (!tiles[y * cols + x].roof) continue;
				opening(x, y, 1, 0);
				opening(x, y, -1, 0);
				opening(x, y, 0, 1);
				opening(x, y, 0, -1);
			}
		}
		shafts.clear();
		for (const auto& a : openings) project(a, clouds, dx, dy, sun);
		field.resize(size_t(w) * h);
		Hd_rows::renderer().run(h, [&](int y) noexcept {
			for (int x = 0; x < w; ++x) {
				auto& out = field[y * w + x];
				out = {};
				const auto p = scene.receiver(x, y);
				if (p.z < floor_z || p.z >= floor_z + 20 || !sheltered(p.x, p.y)) continue;
				const int border = sheltered(p.x - 4, p.y) + sheltered(p.x + 4, p.y)
								+ sheltered(p.x, p.y - 4) + sheltered(p.x, p.y + 4);
				out.shade = static_cast<unsigned char>(daylight * (16 + 17 * border) / 256);
			}
			for (const auto& shaft : shafts) cast_row(y, shaft, scene);
		});
		for (const auto& shaft : shafts) motes(shaft, scene, dx, dy, ticks);

		// Pack four separate 16-bit lanes for bilinear sampling in the HD pass.
		blend.resize(size_t(w + 1) * (h + 1));
		for (int y = 0; y < h; ++y) {
			auto* row = &blend[y * (w + 1)];
			for (int x = 0; x < w; ++x) {
				const auto& c = field[y * w + x];
				row[x] = c.shade | (std::uint64_t(c.diffuse) << 16) | (std::uint64_t(c.beam) << 32)
						| (std::uint64_t(c.air) << 48);
			}
			row[w] = row[w - 1];
		}
		std::copy_n(&blend[(h - 1) * (w + 1)], w + 1, &blend[h * (w + 1)]);
		return true;
	}

	int shade(int x, int y) const { return field[y * width + x].shade; }

	Hd_lighting::Color apply(int x, int y, int u, int v, Hd_lighting::Color c) const {
		const auto* p = &blend[y * (width + 1) + x];
		const auto light = ((4 - u) * p[0] + u * p[1]) * (4 - v)
						 + ((4 - u) * p[width + 1] + u * p[width + 2]) * v;
		const int shade = (light >> 4) & 255, diffuse = (light >> 20) & 255;
		const int sun = (light >> 36) & 255, air = light >> 52;
		const auto channel = [&](int pigment, int gain, int scatter) {
			return static_cast<unsigned char>(std::min(255, (pigment * gain + scatter + 128) / 256));
		};
		return {channel(c.r, 256 - shade + diffuse + sun * (138 + warmth) / 256, sun * 35 + air * 245),
				channel(c.g, 256 - shade * 4 / 5 + diffuse + sun * 109 / 256, sun * 25 + air * 204),
				channel(c.b, 256 - shade / 2 + diffuse + sun * (75 - warmth) / 256, sun * 12 + air * 133)};
	}
};

inline Hd_interior hd_interior;
#endif
