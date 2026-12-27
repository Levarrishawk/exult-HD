// SPDX-License-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_FIRE_H
#define EXULT_HD_FIRE_H

#include "hd_world_lights.h"
#include "hd_rows.h"

#include <cmath>

// The collector lives for one map paint. Motion is evaluated at display time
// so a partial repaint, a save or an extra cursor update cannot emit a burst.
class Hd_fire {
	using Color = Hd_lighting::Color;
	using Emitter = Hd_world_lights::Emitter;
	static constexpr int k = Hd_cell::scale;

public:
	struct View {
		const Hd_cell* cells;
		const Hd_samples* samples;
		int pitch, width, height;
		const Hd_shadows& scene;

		bool contains(int x, int y) const {
			return x >= 0 && y >= 0 && x < width && y < height;
		}

		bool exposed(const Emitter& e) const {
			for (int y = std::max(e.top, 0); y <= std::min(e.bottom, height - 1); ++y) {
				for (int x = std::max(e.left, 0); x <= std::min(e.right, width - 1); ++x) {
					const auto& c = cells[y * pitch + x];
					if (c.valid && c.glow >= 4 && c.material() == e.kind) return true;
				}
			}
			return false;
		}

		bool clear(int x, int y, int z) const {
			return cells[y / k * pitch + x / k].valid && scene.surface(x / k, y / k) <= z;
		}
	};

private:
	struct Plume {
		// Distances in logical pixels. Soot and shimmer are peak opacities.
		double rise, radius, soot, shimmer;
		int sparks;
	};
	struct Fire {
		Emitter light;
		Plume plume;
		int x, y, base;
		unsigned seed;
		bool vented, stove;
	};
	struct Stack {
		int x, y, base, mouth_x, mouth_y;
		bool roof, wide;
		Hd_ink ink;
	};
	std::vector<Fire> fires;
	std::vector<Stack> stacks;
	int wind_x = 0, wind_y = 0;
	bool outside = false;

	static unsigned hash(unsigned n) {
		n ^= n >> 16;
		n *= 0x7feb352du;
		n ^= n >> 15;
		n *= 0x846ca68bu;
		return n ^ (n >> 16);
	}
	static double random_unit(unsigned n) { return double(hash(n) >> 8) / 16777216.; }
	static double unit(double a) { return std::clamp(a, 0., 1.); }
	static double smooth(double a) {
		a = unit(a);
		return a * a * (3 - 2 * a);
	}

	// Continuous noise carried upwards with the smoke. Only the birth time
	// and world anchor seed the eddies, never a camera or game RNG value.
	static double noise(double x, double y) {
		const int i = int(std::floor(x)), j = int(std::floor(y));
		const double u = smooth(x - i), v = smooth(y - j);
		const unsigned h = unsigned(i) + unsigned(j) * 65537u;
		const auto line = [&](unsigned n) {
			return (1 - u) * random_unit(n) + u * random_unit(n + 1);
		};
		return (1 - v) * line(h) + v * line(h + 65537u);
	}

	static Color mix(Color a, Color b, double weight) {
		const int t = int(unit(weight) * 256 + .5);
		const auto channel = [t](int u, int v) { return static_cast<unsigned char>((u * (256 - t) + v * t + 128) / 256); };
		return {channel(a.r, b.r), channel(a.g, b.g), channel(a.b, b.b)};
	}

	// A covered fire vents only via its own opening. Match in ground space,
	// since lift offsets the roof by several tiles in both screen axes.
	const Stack* vent(const Fire& f, const View& view) const {
		if (!f.vented || !view.samples) return nullptr;
		const Stack* found = nullptr;
		int best = 25 * 25;
		for (const auto& s : stacks) {
			if ((!s.roof && !f.stove) || s.base < f.base || (s.roof && s.base == f.base)) continue;
			const int dx = s.x - f.x, dy = s.y - f.y;
			const int d = dx * dx + dy * dy;
			if (d >= best || !view.contains(s.mouth_x, s.mouth_y)) continue;
			const int pos = s.mouth_y * view.pitch + s.mouth_x;
			if (!view.cells[pos].sampled || view.samples[pos].pixels[0] != s.ink) continue;
			best = d;
			found = &s;
		}
		return found;
	}

public:
	void clear() {
		fires.clear();
		stacks.clear();
		outside = false;
		wind_x = wind_y = 0;
	}
	void outdoors(int dx, int dy) {
		outside = true;
		wind_x = std::clamp(dx, -3, 3);
		wind_y = std::clamp(dy, -3, 3);
	}
	bool active() const { return !fires.empty(); }

	void stack(int x, int y, int base, int shape, int frame, const Hd_frame& art) {
		if (art.samples.empty() || stacks.size() >= 96) return;
		// Centers of the painted apertures in fixtures.mjs. 439 is a course
		// of bricks, not a flue. The two iron stove hoods are transposes.
		const bool roof = shape == 982;
		const int n = frame & 31;
		if (roof && (!outside || n > 2)) return;
		int i = !roof ? 5 : n == 2 ? 10 : n == 1 ? 25 : 21;
		int j = !roof ? 5 : n == 2 ? 8 : n == 1 ? 11 : 9;
		if (frame & 32) std::swap(i, j);
		if (i >= art.width || j >= art.height) return;
		const auto ink = art.samples[j * art.width + i].pixels[0];
		if (ink == 255) return;
		stacks.push_back({x + base, y + base, base, x - art.left + i, y - art.above + j, roof, roof && n != 2, ink});
	}

	void source(const Emitter& light, int shape, int frame, int x, int y, int base, unsigned anchor) {
		const int n = frame & 31;
		Plume p{};
		switch (shape) {
		case 739:    // Forge. The second set of four has a different rim.
			if (!(n & 3)) return;
			p = (n & 3) == 1 ? Plume{20, 4, .25, .21, 2} : Plume{34, 6, .43, .96, (n & 3) == 3 ? 18 : 9};
			break;
		case 825:    // Cold ashes have no glow. Smaller fires shed less ash.
			if (!n) return;
			p = n == 5 ? Plume{43, 4, .54, .86, 12} : Plume{29, 3, .39, .46, 5};
			break;
		case 831: p = {13, 5, .23, .47, 5}; break;    // Recessed baking hearth.
		case 664: case 872:
			if (n != 1) return;
			p = {7, 3, .06, .24, 0};    // Grated stove door.
			break;
		case 338:
			if (n != 16) return;    // Loose flame, never a candlestick.
			p = {26, 2.7, .24, .42, 4};
			break;
		case 701: case 435: p = {22, 1.55, .39, 0, 1}; break;
		default: return;    // No smoke on lanterns, candles or magical lights.
		}
		const bool stove = shape == 664 || shape == 872;
		fires.push_back({light, p, x + base, y + base, base, hash(anchor ^ (unsigned(shape) << 20)),
						 stove || shape == 739 || shape == 831, stove});
	}

	template<class Read, class Write>
	void draw(const View& view, std::uint64_t ticks, Color air, int peak, bool raining, Read read, Write write,
			  bool parallel = false) const {
		if (peak <= 0 || view.width <= 0 || view.height <= 0) return;
		const double time = double(ticks) / 1000.;
		const double fade = unit(peak / 230.);
		const double rain = outside && raining ? .56 : 1.;
		for (const auto& f : fires) {
			const auto* cap = vent(f, view);
			const bool flue = cap != nullptr;
			if (!flue && !view.exposed(f.light)) continue;
			const double x = .5 + (flue ? cap->mouth_x : f.light.x);
			const double y = .5 + (flue ? cap->mouth_y : f.light.y);
			const int z = flue ? cap->base + 16 : f.light.origin.z;
			const Plume p = !flue ? f.plume : cap->wide ? Plume{64, 10, .91, 0, 0}
							: cap->roof ? Plume{48, 3.2, .77, 0, 0} : Plume{16, 1.8, .31, 0, 0};
			const double height = p.rise * (outside ? 1 - .1 * wind_y : 1);
			const double drift = .32 * wind_x - .12 * wind_y;
			const double seed = random_unit(f.seed) * 85.;
			// In Britannia a rising point projects towards the north-west.
			// Wind bends the cooler tip more than the hot column at its foot.
			const auto axis = [&](double h) {
				return x - .78 * h + drift * h * (h / height)
					   + h * .11 * std::sin(.19 * h - time * 2.3 + seed)
					   + h * .053 * std::sin(.42 * h - time * 3.8 + seed);
			};
			const double speed = flue ? 12 : 17;
			const int top = std::max(0, int((y - height) * k));
			const int bottom = std::min(view.height * k, int(y * k));
			const auto row = [&](int offset) {
				const int j = top + offset;
				const double h = y - (j + .5) / k, u = h / height;
				const double center = axis(h);
				const double radius = p.radius + h * (.25 + .15 * u);
				const int left = std::max(0, int((center - radius * 1.5) * k));
				const int right = std::min(view.width * k, int((center + radius * 1.5) * k + 1));
				if (left >= right) return;
				const int level = z + int(h) + 2;
				const double opacity = rain * p.soot * smooth(h / (flue ? 2 : 7)) * smooth((1 - u) * 1.8);
				const double heat = rain * p.shimmer * smooth(h / 4) * smooth(1 - 1.65 * u);
				const double stretch = 1. / (3 + .35 * p.radius + h * .035);
				const double v = (h - time * speed) * .16;
				const double bend = (center - x + .78 * h - drift * h * u) * stretch;
				const double phase = .76 * h - 10 * time + seed;
				const double curl = 1.45 * std::sin(phase * .54 + std::sin(.5 * phase + time));
				const double lean = std::sin(phase);
				const double warmth = flue ? 0 : smooth(1 - u * 2.1);
				Color previous = read(left, j);
				for (int i = left; i < right; ++i) {
					const auto original = read(i, j);
					const auto before = previous;
					previous = original;
					if (!view.clear(i, j, level)) continue;
					const double dx = (i + .5) / k - center;
					const double a = dx * stretch + seed + bend * .8;
					const double roll = noise(a * .64 + curl * .31, v * .73 + a * .24) - .5;
					const double b = dx / radius + .69 * roll;
					if (std::abs(b) >= 1) continue;
					const double fine = noise(a * 1.6 - roll, v * 1.8 - a * .47 + roll * 2 + lean * .18);
					const double body = 1 - b * b;
					auto c = original;
					if (heat > .01) {
						// Fractional, at most one HD pixel. Use the original
						// neighbor even when reading back from the left.
						const double shift = heat * body * (lean + 1.7 * (fine - .5));
						const int next = i + (shift < 0 ? -1 : 1);
						if (next >= left && next < right && view.clear(next, j, level)) {
							c = mix(c, shift < 0 ? before : read(next, j), std::abs(shift));
						}
					}
					const double detail = noise(a * 4 + fine * 2, v * 4.7 + roll * 3);
					const double density = smooth(.38 + 1.12 * roll + .69 * (fine - .5) + .36 * detail);
					// Dense soot obscures ambient light. Wind-torn edges and
					// the tops of the eddies catch the current sky color.
					const double rim = 1 - body * .9 + .29 * u - .47 * roll;
					const double scatter = .83 * fine + .34 * detail + rim - .29;
					const auto shade = mix({37, 33, 34}, air, smooth(scatter) * .9);
					const auto smoke = mix(shade, {201, 129, 73}, warmth * .83);
					const double alpha = opacity * body * (.23 + .85 * density);
					write(i, j, mix(c, mix({0, 0, 0}, smoke, fade), alpha));
				}
			};
			// Refraction only samples horizontal neighbors. Finish each
			// plume before layering its sparks or the next overlapping fire.
			if (parallel && bottom - top >= 96 && p.radius >= 3) {
				Hd_rows::renderer().run(bottom - top, row);
			} else {
				for (int j = 0; j < bottom - top; ++j) row(j);
			}

			// Each ember has its own birth, finite flight and cooling curve.
			// The faint halo outlives the tiny yellow-white core.
			for (int n = 0; n < p.sparks; ++n) {
				const unsigned id = f.seed + n * 257u;
				const double t = time / (1.12 + random_unit(id) * 1.21) + random_unit(id + 1);
				const unsigned birth = hash(id ^ unsigned(std::floor(t)));
				const double age = (t - std::floor(t)) / (.62 + .29 * random_unit(birth));
				if (age >= 1 || random_unit(birth + 1) > rain) continue;
				const double h = height * (.44 + .48 * random_unit(birth + 2)) * age * (1.63 - .63 * age);
				const double spread = (random_unit(birth + 3) - .5) * (1.67 * p.radius + h * .36);
				const double cx = (axis(h) + spread + age * 1.5 * std::sin(13 * age + n)) * k;
				const double cy = (y - h) * k;
				const double bright = smooth(age * 9) * smooth((1 - age) * 2.3);
				const double size = (.98 + .8 * random_unit(birth + 4)) * (1 - .39 * age);
				const int level = z + int(h) + 2;
				for (int j = std::max(0, int(cy) - 6); j <= std::min(view.height * k - 1, int(cy) + 6); ++j) {
					for (int i = std::max(0, int(cx) - 6); i <= std::min(view.width * k - 1, int(cx) + 6); ++i) {
						if (!view.clear(i, j, level)) continue;
						const double dx = i + .5 - cx, dy = j + .5 - cy;
						const double across = dx - dy * .58;
						const double d = (across * across + dy * dy * .43) / (size * size);
						const double halo = unit(1 - (dx * dx + dy * dy) / 36.);
						const double core = smooth(1 - d / 2.);
						const auto tint = mix({243, 66, 11}, {255, 230, 120}, core * (1 - age * age));
						write(i, j, mix(read(i, j), mix({0, 0, 0}, tint, fade), bright * (core + .29 * halo * halo)));
					}
				}
			}
		}
	}
};

inline Hd_fire hd_fire;
#endif
