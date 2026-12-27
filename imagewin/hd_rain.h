// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_RAIN_H
#define EXULT_HD_RAIN_H

#include "hd_shadows.h"

// An HD view of Exult's existing rain effect. No additional time queue,
// gameplay randomness or per-tile state in saves. A full-sized map cell
// holds one material, the wet sheen and reflected light for this frame.
class Hd_rain {
public:
	enum Ground : unsigned char { shelter, soil, grass, stone, wood, water, solid };

private:
	static constexpr int k = Hd_cell::scale;
	struct Cell {
		Ground map = shelter;
		Ground ground = shelter;
		unsigned char film = 0;
		unsigned char glint = 0;
	};
	int width = 0, height = 0, scroll_x = 0, scroll_y = 0;
	int drops = 0, damp = 0, peak = 0, exposure = 0;
	std::uint64_t last = 0;
	std::vector<Cell> field;
	std::vector<unsigned char> spray;

	// Both the pattern and the 16-pixel impact grid repeat at world wrap.
	static unsigned noise(int x, int y, unsigned seed = 0) {
		unsigned n = (unsigned(x) & 511) * 0x85ebca6bu ^ (unsigned(y) & 511) * 0x9e3779b1u ^ seed;
		n ^= n >> 16;
		n *= 0x7feb352du;
		n ^= n >> 15;
		return n * 0x846ca68bu;
	}

	static int patch(int x, int y, int scale) {
		const int dx = x & (scale - 1), dy = y & (scale - 1);
		x = (x - dx) / scale;
		y = (y - dy) / scale;
		auto row = [&](int j) {
			return int(noise(x, j) >> 24) * (scale - dx) + int(noise(x + 1, j) >> 24) * dx;
		};
		return (row(y) * (scale - dy) + row(y + 1) * dy) / (scale * scale);
	}

	void dot(int x, int y, int alpha, bool impact) {
		if (x < 0 || y < 0 || x >= width * k || y >= height * k) {
			return;
		}
		const auto surface = field[(y / k) * width + x / k].ground;
		if (surface == shelter || (impact && surface == solid)) {
			return;
		}
		auto& sample = spray[size_t(y) * width * k + x];
		sample = static_cast<unsigned char>(std::max(int(sample), alpha));
	}

	// Each world-space landing point owns one falling trail and one brief
	// impact. Reposition only after impact. Adjacent cells run out of phase.
	void shower(std::uint64_t ticks) {
		spray.assign(size_t(width) * height * k * k, 0);
		const int x0 = scroll_x - (scroll_x & 15), y0 = scroll_y - (scroll_y & 15);
		for (int y = y0 - 16; y < scroll_y + height + 80; y += 16) {
			for (int x = x0 - 16; x < scroll_x + width + 64; x += 16) {
				const unsigned seed = noise(x / 16, y / 16, 41);
				if (int(seed % 200) >= drops) {
					continue;
				}
				const int duration = 510 + ((seed >> 8) & 255);
				const auto clock = ticks + (seed >> 16);
				const int age = int(clock % duration);
				const unsigned p = noise(x / 16, y / 16, unsigned(clock / duration) ^ seed);
				const int px = (x - scroll_x) * k + int(p & 63);
				const int py = (y - scroll_y) * k + int((p >> 6) & 63);
				const int impact = duration - 138;
				const int bright = (123 + int((p >> 12) & 127)) * exposure / 256;
				if (age < impact) {
					// Shallow crosswind and a tapered, subpixel-width streak.
					const int len = 21 + int((p >> 19) % 24);
					const int slope = 130 + int((p >> 24) & 63);
					const int travel = (impact - age) * (147 + len * 3) / impact;
					const int fade = std::min(64, age);
					for (int j = 0; j < len; ++j) {
						const int dx = slope * (travel + j);
						const int sx = px - (dx >> 8), sy = py - travel - j;
						const int a = bright * fade * (len - j) / (64 * len);
						dot(sx, sy, a * (320 - (dx & 255)) / 320, false);
						dot(sx - 1, sy, a * (65 + (dx & 255)) / 320, false);
					}
				} else if (px >= 0 && py >= 0 && px < width * k && py < height * k) {
					const Ground ground = field[(py / k) * width + px / k].ground;
					if (ground == shelter || ground == solid) {
						continue;
					}
					const int t = (age - impact) / 14;
					const int a = bright * (10 - t) / (ground == grass ? 17 : 10);
					const int r = 3 + (ground == water ? t * 2 : t);
					// A broken oval and two beads kicked up by the impact.
					for (int j = -r; j <= r; ++j) {
						const int dy = (r * r - j * j) / (3 * r);
						dot(px + j, py + dy, a * 2 / 3, true);
						if (std::abs(j) * 2 > r) {
							dot(px + j, py - dy, a / 2, true);
						}
					}
					const int lift = t * (10 - t) / 4;
					dot(px - t, py - lift, a, true);
					dot(px - t, py - lift + 1, a / 2, true);
					dot(px + t / 2 + 1, py - lift - 2, a, true);
					dot(px + t / 2 + 1, py - lift - 1, a / 2, true);
				}
			}
		}
	}

public:
	void reset() {
		width = height = drops = damp = peak = 0;
		last = 0;
	}

	bool raining() const { return drops > 0; }
	bool active() const { return width > 0 && (drops || peak); }
	int wetness() const { return damp; }

	// Short-lived cool reflections use the same broken film as lamplight.
	int sheen(int x, int y) const {
		const auto& c = field[y * width + x];
		if (c.ground == water) return 180;
		if (c.ground == stone) return c.film;
		return c.ground == wood ? c.film / 2 : 0;
	}

	void begin(int w, int h, int origin_x, int origin_y, int count) {
		width = w;
		height = h;
		scroll_x = origin_x;
		scroll_y = origin_y;
		drops = std::clamp(count, 0, 200);
		if (active()) {
			field.assign(size_t(w) * h, {});
		}
	}

	static Ground terrain(int id, bool liquid) {
		if (liquid) return water;
		if (id == 1 || id == 18 || id == 21 || id == 24) return stone;
		if (id == 35 || (id >= 146 && id <= 148)) return grass;
		if (id == 17) return wood;
		return soil;
	}

	void rectangle(int x, int y, int w, int h, Ground type) {
		const int left = std::max(0, x), right = std::min(width, x + w);
		if (right <= left || !active()) {
			return;
		}
		for (int j = std::max(0, y); j < std::min(height, y + h); ++j) {
			std::fill_n(field.data() + j * width + left, right - left, Cell{type});
		}
	}

	bool prepare(const Hd_cell* first, int pitch, int w, int h, const Hd_shadows& scene,
				 std::uint64_t ticks, int brightness) {
		if (!active() || w != width || h != height || !scene.active()) {
			return false;
		}
		// Rain builds a film quickly. After the last drop it retreats into
		// the low spots and evaporates over eighteen seconds.
		const int age = static_cast<int>(std::min<std::uint64_t>(18000, ticks - last));
		damp = std::max(0, peak - age * 256 / 18000);
		if (drops) {
			damp = std::max(damp, std::min(256, 30 + drops * 2));
			peak = damp;
			last = ticks;
		} else if (!damp) {
			peak = 0;
			return false;
		}
		exposure = brightness;
		for (int y = 0; y < height; ++y) {
			for (int x = 0; x < width; ++x) {
				auto& cell = field[y * width + x];
				// Multiple presentations can reuse one map paint. Test
				// against the original roof mask each time.
				cell.ground = cell.map;
				cell.glint = cell.film = 0;
				const auto& art = first[y * pitch + x];
				if (cell.ground == shelter) {
					continue;
				}
				const int z = scene.surface(x, y);
				// A wall or actor projects northwest of its supporting tile.
				// Test the roof over the receiving point as well as the floor.
				if (z > 0 && x + z < width && y + z < height && field[(y + z) * width + x + z].map == shelter) {
					cell.ground = shelter;
				} else if (z || art.height() || !art.valid) {
					cell.ground = solid;
				} else if (scene.covered(x, y)) {
					cell.ground = shelter;
				} else if (cell.ground != water) {
					const int wx = x + scroll_x, wy = y + scroll_y;
					const int hollows = (patch(wx, wy, 16) * 3 + patch(wx, wy, 4) * 2) / 5;
					cell.film = static_cast<unsigned char>(std::clamp(4 * hollows + damp - 550, 0, damp - 1));
				}
			}
		}
		if (drops) {
			shower(ticks);
		}
		return true;
	}

	// Only the portion of a light that actually reached this surface can
	// reflect. Break its vertical band at the seams of the wet paving.
	void reflect(int x, int y, int dx, int dy, int energy) {
		if (dy < 0 || !energy) {
			return;
		}
		auto& cell = field[y * width + x];
		if (cell.ground != stone && cell.ground != wood && cell.ground != soil) {
			return;
		}
		const int spread = 7 + dy / 7;
		const int bend = int(noise(x + scroll_x, y + scroll_y) >> 30) - 2;
		const int side = std::abs(dx - dy / 7 + bend);
		if (side < spread) {
			const int spark = energy * (spread - side) * 2 / spread;
			cell.glint = static_cast<unsigned char>(std::min(255, int(cell.glint) + spark));
		}
	}

	Hd_lighting::Color apply(int x, int y, int u, int v, Hd_lighting::Color c) const {
		const auto& cell = field[y * width + x];
		const int sx = k * x + u, sy = k * y + v;
		const int rain = drops ? spray[size_t(sy) * width * k + sx] : 0;
		const auto byte = [](int value) { return static_cast<unsigned char>(std::min(255, value)); };
		if (cell.ground != shelter && cell.ground != water && cell.ground != solid) {
			const int reflectivity = cell.ground == stone ? 256 : cell.ground == wood ? 130 : cell.ground == soil ? 72 : 18;
			const int absorb = damp * (cell.ground == grass ? 35 : 62) / 256;
			const int wx = sx + k * scroll_x, wy = sy + k * scroll_y;
			const int ripple = int(noise((wx + int(noise(0, wy >> 1) >> 27)) >> 3, wy >> 1) >> 24);
			const int grain = int(noise(wx, wy) >> 24);
			const int shine = (ripple * 3 + grain) / 4;
			const int wet = cell.film * reflectivity / 256;
			const int gloss = wet * (19 + std::max(0, shine - 146) / 2) * exposure / 65536;
			const int streak = (cell.glint * (wet + damp / 3) / 256) * std::max(0, shine - 68) / 220;
			const int gain = 256 - absorb - wet / 9;
			c = {byte(c.r * gain / 256 + gloss * 2 / 3 + streak),
				 byte(c.g * (gain + absorb / 6) / 256 + gloss + streak * 2 / 3),
				 byte(c.b * (gain + absorb / 4) / 256 + gloss * 5 / 4 + streak / 4)};
		}
		if (rain) {
			// Silver in open air, warm highlights inside pools of firelight.
			const int warm = std::clamp((int(c.r) - c.b) * 2, 0, 130);
			const auto blend = [&](int base, int tint) {
				return byte(base + std::max(0, tint - base) * rain / 256);
			};
			c = {blend(c.r, std::min(255, 181 + warm)), blend(c.g, 210), blend(c.b, 239 - warm)};
		}
		return c;
	}
};

inline Hd_rain hd_rain;
#endif
