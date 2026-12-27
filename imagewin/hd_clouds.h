// SPDX-License-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_CLOUDS_H
#define EXULT_HD_CLOUDS_H

#include "hd_atmosphere.h"
#include "hd_rows.h"

#include <cmath>

// A snapshot of a running Clouds_effect. No object pointers survive a paint.
struct Hd_cloud_wind {
	int dx = 0, dy = 0, count = 0;
	bool overcast = false;
};

class Hd_clouds {
	static constexpr int period = 24576;    // 3072 tiles of eight pixels.
	static constexpr int step = 4;
	int width = 0, height = 0, ox = 0, oy = 0;
	Hd_cloud_wind wind;
	std::uint64_t last = 0;
	bool started = false;
	double drift_x = 0, drift_y = 0;
	double cover = 0, deck = 0;
	int breaks = 0;
	std::vector<unsigned char> nodes, field;

	static double smooth(double x) {
		x = std::clamp(x, 0., 1.);
		return x * x * (3 - 2 * x);
	}

	// Every octave tiles across the map seam. Signed coordinates also
	// occur in the guard band and when projecting tall objects at dawn.
	static double noise(double x, double y, int spacing) {
		const int n = period / spacing;
		x /= spacing;
		y /= spacing;
		const int a = int(std::floor(x)), b = int(std::floor(y));
		const auto corner = [n](int i, int j) {
			unsigned h = unsigned((i % n + n) % n) * 0x8da6b343u ^ unsigned((j % n + n) % n) * 0xd8163841u;
			h = (h ^ (h >> 16)) * 0x7feb352du;
			h = (h ^ (h >> 15)) * 0x846ca68bu;
			return double(h >> 16) / 65535.;
		};
		const double u = smooth(x - a), v = smooth(y - b);
		const double top = corner(a, b) * (1 - u) + corner(a + 1, b) * u;
		const double bottom = corner(a, b + 1) * (1 - u) + corner(a + 1, b + 1) * u;
		return top + (bottom - top) * v;
	}

	int density(int wx, int wy) const {
		// Slowly shearing layers keep the edges changing as the bank moves.
		// Integer transforms preserve the period even on the diagonal.
		const double x = wx - drift_x, y = wy - drift_y;
		const double veil = noise(x + drift_x / 4 + 73, y + drift_y / 4 - 47, 128);
		const double body = noise(2 * x + y + 38 * veil, 2 * y - x - 51 * veil, 192);
		const double edge = noise(x - y - 19 * body, x + y + 31 * veil, 48);
		const double wisp = noise(x - drift_x / 8, y - drift_y / 8, 16);
		const double mass = .25 * veil + .44 * body + .22 * edge + .09 * wisp;
		const double shade = smooth((mass - .405 + cover * .075 - deck * .015) * 3.6);
		return int(cover * (shade * (255 - 58 * deck) + 58 * deck) + .5);
	}

public:
	void reset() {
		width = height = 0;
		wind = {};
		started = false;
		cover = deck = drift_x = drift_y = 0;
	}

	void begin(int w, int h, int x, int y, Hd_cloud_wind weather) {
		width = w;
		height = h;
		ox = x;
		oy = y;
		// Continue in the last wind direction while the sky clears.
		if (!weather.count) {
			weather.dx = wind.dx;
			weather.dy = wind.dy;
		}
		wind = weather;
	}

	bool active() const { return wind.count || cover > 0; }
	int obscurity(int x, int y) const { return density(ox + x, oy + y); }

	// Advance once before grading the sky. Repeated queries at the same
	// timestamp (including preparation of the shadow field) are idempotent.
	int advance(std::uint64_t ticks, int w, int h) {
		if (!active() || w != width || h != height || w <= 0 || h <= 0) {
			started = false;
			return 0;
		}
		if (started && last == ticks) return int(deck * 256);
		const double dt = started && ticks > last ? double(ticks - last) / 1000 : 0.;
		started = true;
		last = ticks;
		// Bound the accumulated displacement without a jump in either of
		// the secondary layers. Never advance based on the number of paints.
		drift_x = std::fmod(drift_x + wind.dx * dt * 4, period * 8.);
		drift_y = std::fmod(drift_y + wind.dy * dt * 4, period * 8.);
		const double target = wind.overcast ? 1. : wind.count ? .65 + .05 * std::min(wind.count, 6) : 0.;
		cover += std::clamp(target - cover, -dt / 4, dt / 3);
		deck += std::clamp(double(wind.overcast) - deck, -dt / 4, dt / 5);
		if (!active()) {
			started = false;
			deck = 0;
		}
		return int(deck * 256);
	}

	bool prepare(std::uint64_t ticks, int w, int h, const Hd_shadows& scene, const Hd_atmosphere& sky,
				 bool openings_only = false) {
		advance(ticks, w, h);
		if (!started) return false;
		const int power = sky.skylight();
		if (!cover || !power || !sky.enabled()) return false;
		// Cutaways sample the sky at the exterior openings only.
		if (openings_only) return true;
		breaks = int(cover * deck * sky.overcast() * .42);

		// Sample on a world-aligned lattice. Include the projected height
		// of the tallest blocker, even if its base is outside the viewport.
		const auto extent = scene.cloud_offset(scene.highest());
		const int left = ox + std::min(0, extent.x);
		const int x0 = left - (left % step + step) % step;
		const int y0 = oy - (oy % step + step) % step;
		const int cols = (ox - x0 + w + std::max(0, extent.x)) / step + 2;
		const int rows = (oy - y0 + h + extent.y) / step + 2;
		nodes.resize(size_t(cols) * rows);
		field.resize(size_t(w) * h);
		Hd_rows::renderer().run(rows, [&](int y) noexcept {
			for (int x = 0; x < cols; ++x) {
				nodes[y * cols + x] = static_cast<unsigned char>(density(x0 + x * step, y0 + y * step));
			}
		});
		Hd_rows::renderer().run(h, [&](int y) noexcept {
			for (int x = 0; x < w; ++x) {
				const auto p = scene.cloud_offset(scene.surface(x, y));
				const int i = ox - x0 + x + p.x, j = oy - y0 + y + p.y;
				const auto* a = &nodes[(j / step) * cols + i / step];
				const int u = i % step, v = j % step;
				const int top = (step - u) * a[0] + u * a[1];
				const int bottom = (step - u) * a[cols] + u * a[cols + 1];
				const int value = ((step - v) * top + v * bottom) * power;
				field[y * w + x] = static_cast<unsigned char>((value + 2048) / 4096);
			}
		});
		return true;
	}

	int at(int x, int y) const { return field[y * width + x]; }

	// The stock overcast palette already cools everything uniformly.
	// Restore a little warmth where a thinner layer lets sunlight through.
	int tint(int x, int y) const {
		const int depth = at(x, y);
		return depth - breaks * std::max(0, 128 - depth) / 128;
	}

	// Keep diffuse skylight slightly cool. Apply before direct firelight,
	// wet reflections, lightning, mist and the separate interface layers.
	static Hd_lighting::Color filter(Hd_lighting::Color c, int depth) {
		const auto scale = [depth](int channel, int weight) {
			return static_cast<unsigned char>(std::min(255, (channel * (4096 - depth * weight) + 2048) >> 12));
		};
		return {scale(c.r, 5), scale(c.g, 4), scale(c.b, 2)};
	}
};

inline Hd_clouds hd_clouds;
#endif
