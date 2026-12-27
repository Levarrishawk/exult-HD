// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_WILDERNESS_H
#define EXULT_HD_WILDERNESS_H

#include "hd_lightmap.h"

// Black Gate outdoor details. The final painted material decides what can
// move. Nothing in this pass owns a sprite, advances game time or uses rand().
class Hd_wilderness {
	using Color = Hd_lighting::Color;
	using Mat = Hd_cell::Material;
	static constexpr int k = Hd_cell::scale;
	static constexpr int period = 3072 * 8;
	int width = 0, height = 0, ox = 0, oy = 0;
	int dx = 0, dy = 0;
	struct Site {
		int x, y;
		unsigned seed;
	};
	std::vector<Site> wet;

	static unsigned hash(unsigned n) {
		n ^= n >> 16;
		n *= 0x7feb352du;
		n ^= n >> 15;
		n *= 0x846ca68bu;
		return n ^ (n >> 16);
	}
	static double unit(unsigned n) { return double(hash(n) >> 8) / 16777216.; }
	static double smooth(double n) {
		n = std::clamp(n, 0., 1.);
		return n * n * (3 - 2 * n);
	}
	unsigned seed(int x, int y) const {
		const int a = (x + ox + period) % period, b = (y + oy + period) % period;
		return hash(unsigned(b * period + a));
	}
	static Color mix(Color a, Color b, int t) {
		const auto channel = [t](int x, int y) {
			return static_cast<unsigned char>((x * (256 - t) + y * t + 128) >> 8);
		};
		return {channel(a.r, b.r), channel(a.g, b.g), channel(a.b, b.b)};
	}
	static Mat plant(int id, int n) {
		switch (id) {
		case 453:
			if (n < 2) return Hd_cell::autumn;
			if (n < 4 || n >= 6) return Hd_cell::evergreen;
			return Hd_cell::leaves;
		case 306: case 327: case 326: return Hd_cell::evergreen;
		case 181: case 310: case 328: case 332: case 631: case 643: case 670: case 783: return Hd_cell::leaves;
		case 683: case 932: return n == 0 ? Hd_cell::silverleaf : Hd_cell::leaves;
		case 674: case 826: return Hd_cell::silverleaf;
		case 321: case 619: case 672: case 673: case 922: case 999: return Hd_cell::reeds;
		default: return Hd_cell::ordinary;
		}
	}

public:
	// Classify once, before any lighting. The upper bits follow sprite
	// coverage through clipping, reflection, occlusion and camera scrolls.
	static void tag(Hd_frame& art, int id, int frame) {
		if (id == 4 || (id >= 31 && id <= 44) || id == 66 || (id >= 146 && id <= 148)) {
			for (auto& c : art.cells) {
				if (!c.valid || c.elevation) continue;
				const int tips = std::count_if(c.pixels.begin(), c.pixels.end(), [](int p) { return p == 165 || p == 166; });
				c.elevation = id == 4 ? Hd_cell::flowers : tips >= 2 ? Hd_cell::tuft : Hd_cell::meadow;
			}
			return;
		}
		const auto kind = plant(id, frame & 31);
		if (kind == Hd_cell::ordinary || art.samples.empty()) return;
		for (int y = 0; y < art.height; ++y) {
			for (int x = 0; x < art.width; ++x) {
				auto& cell = art.cells[y * art.width + x];
				if (!cell.valid || cell.material() != Hd_cell::ordinary) continue;
				// Keep stems and the southeast roots planted. A majority
				// of the samples must be foliage, not bark or empty space.
				if (kind == Hd_cell::reeds ? y * 4 >= art.height * 3
						: x * art.height + y * art.width > art.width * art.height * 1.43) continue;
				const auto& samples = art.samples[y * art.width + x].pixels;
				int green = 0, amber = 0, silver = 0;
				for (int j = 0; j < Hd_samples::side; j += 2) {
					for (int i = 0; i < Hd_samples::side; i += 2) {
						const auto ink = samples[j * Hd_samples::side + i];
						const int r = ink >> 24, g = (ink >> 16) & 255, b = (ink >> 8) & 255;
						if (g > 25 && g > b * 1.25 && g * 1.14 > r) ++green;
						if (r >= 94 && r > g && g > 41 && g > 2 * b && g * 3 > r) ++amber;
						if (g > 51 && b > r && g > r) ++silver;
					}
				}
				if (kind == Hd_cell::silverleaf && silver >= 8) cell.elevation |= kind;
				else if (kind >= Hd_cell::leaves && amber >= 8) cell.elevation |= Hd_cell::autumn;
				else if (green >= 8) cell.elevation |= kind;
			}
		}
	}

	void clear() {
		width = height = 0;
		wet.clear();
	}
	void begin(int w, int h, int x, int y, int wind_x, int wind_y) {
		clear();
		width = w;
		height = h;
		ox = x;
		oy = y;
		dx = std::clamp(wind_x, -3, 3);
		dy = std::clamp(wind_y, -3, 3);
	}
	bool matches(int w, int h) const { return width > 0 && height > 0 && width == w && height == h; }
	void marsh(int x, int y) {
		if (!width) return;
		const unsigned s = seed(x, y);
		if (s % 28 == 0) wet.push_back({x + 4, y + 4, s});
	}

	// Minutes wrap around midnight. The two populations have separate
	// fades, leaving a quiet interval in the early twilight.
	static double firefly_level(double m) {
		if (m < 720) m += 1440;
		return smooth((m - 1140) / 83.) * smooth((1770 - m) / 77.);
	}
	static double pollen_level(double m) { return smooth((m - 370) / 110.) * smooth((1100 - m) / 100.); }

private:
	// Evaluate the wind on the one-pixel world grid and move strands by
	// fractions of an HD pixel within their painted outline. A long gust
	// crosses several treetops. Shorter waves turn individual clusters.
	template<class Read, class Write>
	void breeze(const Hd_cell* cells, int pitch, double t, bool rain, Read read, Write write, bool parallel) const {
		std::array<int, 256> gust{}, flutter{};
		const int strength = std::min(100, 30 + 15 * (std::abs(dx) + std::abs(dy)) + 22 * rain);
		const int wx = dx || dy ? dx : 1, wy = dx || dy ? dy : 1;
		for (int i = 0; i < 256; ++i) {
			const double phase = i * .02454369260617;
			gust[i] = int(strength * (1.44 * std::sin(phase - t * (1.06 + strength * .009)) + wx * .27));
			flutter[i] = int(strength * .76 * std::sin(phase - t * 3.27));
		}
		const auto paint = [&](int y) {
			const auto* row = cells + y * pitch;
			std::array<Color, k> previous{};
			for (int x = 0; x < width; ++x) {
				const auto kind = row[x].material();
				if (kind < Hd_cell::tuft || !row[x].valid) continue;
				const bool left = x > 0 && row[x - 1].material() == kind && row[x - 1].valid;
				const bool right = x + 1 < width && row[x + 1].material() == kind && row[x + 1].valid;
				const int a = wx * (ox + x) + wy * (oy + y);
				const int b = 3 * (ox + x) - 5 * (oy + y);
				const int sway = gust[(2 * a + b) & 255] + flutter[(7 * a - 3 * b) & 255];
				const int weight = std::min(256, std::abs(sway) * (kind == Hd_cell::reeds ? 2 : 1));
				for (int j = 0; j < k; ++j) {
					const int v = y * k + j;
					auto last = previous[j];
					for (int i = 0; i < k; ++i) {
						const int u = x * k + i;
						const auto old = read(u, v);
						if (sway > 0 && (i || left)) write(u, v, mix(old, last, weight));
						else if (sway < 0 && (i + 1 < k || right)) write(u, v, mix(old, read(u + 1, v), weight));
						last = old;
					}
					previous[j] = last;
				}
			}
		};
		if (parallel && width * height >= 16000) Hd_rows::renderer().run(height, paint);
		else for (int y = 0; y < height; ++y) paint(y);
	}

public:
	template<class Read, class Write>
	void draw(const Hd_cell* cells, int pitch, const Hd_shadows& scene, const Hd_lightmap& lights,
			  const Hd_atmosphere& sky, std::uint64_t ticks, double minutes, int peak, bool rain,
			  Read read, Write write, bool parallel = false) const {
		if (!width || !height || peak <= 0 || minutes < 0 || !sky.enabled()) return;
		const double t = double(ticks) / 1000., fade = std::min(1., peak / 228.);
		breeze(cells, pitch, t, rain, read, write, parallel);
		const double flies = rain ? 0 : firefly_level(minutes) * fade;
		const double dust = rain ? 0 : pollen_level(minutes) * fade * sky.sun() / 256.;
		const double wind = dx || dy ? dx * .57 : .34;
		const double cross = dy * .4;
		const auto open = [&](int x, int y, int z, bool falling = false) {
			if (x < 0 || y < 0 || x >= width || y >= height) return false;
			const auto& c = cells[y * pitch + x];
			if (!c.valid || c.height() == 2 || c.light_source() || c.material() == Hd_cell::wall) return false;
			if (falling && c.material() >= Hd_cell::evergreen) return true;
			return scene.surface(x, y) <= z && (!c.height() || c.material() == Hd_cell::reeds);
		};

		// A soft local halo and a tiny gold-green core. Nothing is added
		// to the world light-source list or the player's visibility radius.
		const auto glow = [&](double x, double y, double power, bool insect, double focus = 1.) {
			if (power < .015 || x < -5 || y < -5 || x >= width + 5 || y >= height + 5) return;
			// A halo outlives its center as it scrolls off the screen.
			const int cx = std::clamp(int(x), 0, width - 1), cy = std::clamp(int(y), 0, height - 1);
			if (!open(cx, cy, 9)) return;
			if (insect) power *= 1 - std::min(.84, lights.incident(cx, cy) / 230.);
			else power *= (1 - lights.cloud(cx, cy) / 290.) * (1 - std::min(.94, lights.shade(cx, cy) / 80.));
			const int radius = insect ? 18 : int(8 * focus);
			x *= k;
			y *= k;
			for (int j = std::max(0, int(y) - radius); j <= std::min(height * k - 1, int(y) + radius); ++j) {
				for (int i = std::max(0, int(x) - radius); i <= std::min(width * k - 1, int(x) + radius); ++i) {
					const double u = i + .5 - x, v = j + .5 - y, r2 = u * u + v * v;
					if (r2 >= radius * radius || !open(i / k, j / k, 9)) continue;
					const double core = smooth(1 - r2 / (insect ? 6.5 : 5.6 * focus * focus));
					const double halo = 1 - r2 / (radius * radius);
					const double rim = halo * halo * (insect ? .37 : .32) / (1 + r2 * .047);
					const auto c = read(i, j);
					const auto add = [&](int value, double spill) {
						return static_cast<unsigned char>(std::min(255., value + (255 - value) * power * spill));
					};
					const double light = (core + rim) * power;
					if (light > .006) {
						write(i, j, {add(c.r, core + rim * (insect ? .79 : 1.24)), add(c.g, (core + rim) * (insect ? 1.1 : .84)),
									 add(c.b, core * (insect ? .46 : .50) + rim * .09)});
					}
				}
			}
		};
		const auto firefly = [&](int x, int y, unsigned s, double strength) {
			if (flies <= 0) return;
			const double phase = unit(s + 13) * 6.2831853;
			const double a = t * (.72 + unit(s + 6) * .61) + phase;
			const double pulse = .5 + .5 * std::sin(t * (1.82 + unit(s) * 1.35) + phase * 3 + .43 * std::sin(a));
			const double light = smooth((pulse - .25) * 1.4);
			const double lift = 4 + 2 * std::sin(a * 1.14 + phase);
			glow(x + 8 * std::sin(.66 * a) + 2 * std::cos(1.83 * a) - lift,
				 y + 6 * std::cos(.84 * a + phase) + 1.5 * std::sin(a * 2.16) - lift,
				 strength * flies * (.07 + .93 * light), true);
		};
		if (flies > 0) {
			for (const auto& m : wet) firefly(m.x, m.y, m.seed, 1.);
		}

		// A jittered lattice repeats across the world seam. Each visible
		// opening, reed bed or crown contributes according to its own art.
		for (int y = -(oy & 15); y < height; y += 16) {
			for (int x = -(ox & 15); x < width; x += 16) {
				const unsigned s = seed(x, y);
				const int ax = x + int(s & 15), ay = y + int((s >> 4) & 15);
				if (ax < 0 || ay < 0 || ax >= width || ay >= height) continue;
				const auto& c = cells[ay * pitch + ax];
				const auto m = c.material();
				if (!c.valid || m < Hd_cell::meadow) continue;
				const double edge = smooth(std::min({ax + 1, ay + 1, width - ax, height - ay}) / 10.);
				const bool canopy = m >= Hd_cell::evergreen;
				const double chance = unit(s + 7);
				if (chance < (m == Hd_cell::reeds ? .71 : canopy ? .38 : .053)) {
					firefly(ax, ay, s, edge);
				}
				if (dust > 0 && !canopy && chance < (m == Hd_cell::flowers ? .81 : .24)) {
					const double cycle = t * (.12 + .09 * unit(s + 1)) + unit(s + 4);
					const double f = cycle - std::floor(cycle);
					const double phase = 5.73 * f + unit(s + 5) * 6.28;
					glow(ax + (f - .5) * 26 * wind + 2 * std::sin(phase),
						 ay + (f - .5) * (26 * cross - 10) + 2 * std::cos(phase * 1.4),
						 dust * edge * smooth(4 * std::min(f, 1 - f)) * (.53 + .44 * unit(s + 2)),
						 false, .68 + .84 * unit(s + 3));
				}
				if (m < Hd_cell::leaves || chance > (m == Hd_cell::autumn ? .37 : .16)) continue;

				// Moving from the crown to the ground projects down and
				// right. Rocking and rotation vary with each falling leaf.
				const double cycle = t / (4.3 + 3.8 * unit(s + 4)) + unit(s + 22);
				const unsigned id = hash(s + unsigned(cycle));
				const double f = (cycle - std::floor(cycle)) * 1.62;
				if (f >= 1) continue;
				const double angle = 6.28 * unit(id) + 11 * f;
				const double z = (1 - f) * 32;
				const double drop = 32 - z;
				const double px = ax + drop * (1 + wind * .68) + 4.6 * std::sin(angle);
				const double py = ay + drop * (1 + cross * .78) + 2.3 * std::sin(angle * 1.6);
				const double face = std::cos(1.55 * angle);
				const double opacity = fade * edge * smooth(f * 8) * smooth((1 - f) * 7);
				const Color lit = m == Hd_cell::autumn ? Color{255, static_cast<unsigned char>(132 + id % 65), 42}
								  : m == Hd_cell::silverleaf ? Color{183, 208, 164} : Color{170, 177, 73};
				const Color dark = m == Hd_cell::autumn ? Color{124, 50, 19} : Color{65, 80, 35};
				const auto tint = mix(dark, lit, int(131 + 108 * face));
				const double sun = .45 + .55 * std::clamp(sky.skylight() / 245., 0., 1.);
				const auto leaf = mix({0, 0, 0}, tint, int(256 * sun));
				const double co = std::cos(angle), si = std::sin(angle);
				// Near the ground the shadow converges on the leaf, with
				// a little extra reach on the far side of a low sun.
				if (z < 15 && sky.sun() > 0) {
					const double sx = (px + z * (1 + std::clamp((720 - minutes) / 320., -1., 1.))) * k;
					const double sy = (py + z * .78) * k;
					const double strength = sky.sun() * .35 * smooth(1 - z / 15) * opacity;
					for (int j = int(sy) - 5; j <= int(sy) + 5; ++j) {
						for (int i = int(sx) - 9; i <= int(sx) + 9; ++i) {
							if (i < 0 || j < 0 || !open(i / k, j / k, 0)) continue;
							const double u = (i + .5 - sx) / 9, v = (j + .5 - sy) / 5;
							const int amount = int(strength * smooth(1 - u * u - v * v));
							if (amount) write(i, j, mix(read(i, j), {12, 9, 7}, amount));
						}
					}
				}
				const double length = 5.2 + 2.5 * unit(id + 2), breadth = 1 + 3.5 * std::abs(face);
				const auto vein = mix(leaf, {247, 195, 98}, int(98 * sun));
				for (int j = int(py * k) - 11; j <= int(py * k) + 11; ++j) {
					for (int i = int(px * k) - 11; i <= int(px * k) + 11; ++i) {
						if (i < 0 || j < 0 || !open(i / k, j / k, int(z) + 3, true)) continue;
						const double u = i + .5 - px * k, v = j + .5 - py * k;
						const double l = (u * co + v * si) / length, a = v * co - u * si - l * l;
						const double lobes = m == Hd_cell::autumn ? .20 * std::cos(11 * l) : 0;
						const double profile = breadth * (1 - std::abs(l) * (.78 + .22 * std::abs(l))) * (1 - lobes);
						if (l < -.66 && l >= -1.42 && std::abs(a) < .63) {
							write(i, j, mix(read(i, j), dark, int(215 * opacity)));
							continue;
						}
						const double alpha = std::clamp(profile - std::abs(a) + .45, 0., 1.);
						if (alpha <= 0) continue;
						const auto ink = std::abs(a) < .48 ? vein : a > 0 ? mix(leaf, {28, 22, 9}, 105) : leaf;
						write(i, j, mix(read(i, j), ink, int(256 * opacity * alpha)));
					}
				}
			}
		}
	}
};

inline Hd_wilderness hd_wilderness;
#endif
