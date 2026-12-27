// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_WATER_H
#define EXULT_HD_WATER_H

#include "hd_lightmap.h"
#include "hd_rows.h"

#include <cmath>

// Coordinates are logical pixels in the painted view. The wave phase uses
// the world origin, even during the fractional part of a camera step.
class Hd_water {
	using Color = Hd_lighting::Color;
	static constexpr int k = Hd_cell::scale;
	static constexpr int far_bank = 96;

	struct Surface {
		std::uint16_t mask = 0;
		unsigned char shore = far_bank;    // Distance in quarter pixels.
		unsigned char span = 0;            // Distance along the reflected view ray.
		unsigned char opacity = 0;
		unsigned char lamp = 0;
		unsigned char glitter = 0;
		unsigned char froth = 0;
		bool pool = false;
		Color mirror{};
	};
	struct Wave {
		short crest, drift, spark;
		std::uint64_t tint;
	};

	struct Wheel { int x, y; };
	std::vector<Wheel> wheels;
	std::vector<Surface> field;
	std::vector<Wave> waves;
	std::vector<unsigned char> banks;
	int width = 0, height = 0, ox = 0, oy = 0, minutes = 0;
	int phase = 0, exposure = 0, sun = 0, warm = 0, swell = 0, glint = 0;
	int low_gold = 0, rose = 0;
	bool visible = false, outside = false;

	static bool liquid(unsigned char slot) {
		return (slot >= 73 && slot <= 87) || (slot >= 224 && slot <= 231);
	}

	// Periods divide Britannia's 24,576-pixel circumference. All four
	// edges therefore join even when the view crosses a world boundary.
	static int sine(int phase) {
		static const auto table = [] {
			std::array<short, 1024> s{};
			for (int i = 0; i < 1024; ++i) {
				s[i] = static_cast<short>(std::round(128 * std::sin(i * 6.283185307179586 / 1024)));
			}
			return s;
		}();
		return table[phase & 1023];
	}

	void ripple_field(std::uint64_t ticks) {
		phase = int((ticks * 13 / 100) & 1023);
		const int t = int((ticks * (swell ? 19 : 11) / 100) & 1023);
		const int u = int((ticks * (swell ? 13 : 7) / 100) & 1023);
		const int v = int((ticks * 3 / 100) & 1023);
		waves.resize(size_t(width + 1) * (height + 1));
		Hd_rows::renderer().run(height, [&](int y) noexcept {
			const int b = y + oy;
			auto* line = waves.data() + y * (width + 1);
			for (int x = 0; x <= width; ++x) {
				const int a = x + ox;
				const int warp = sine(9 * a - 13 * b + v) + sine(19 * b + 3 * a - u);
				const int roll = sine(25 * a + 71 * b - t + warp);
				const int crest = sine(17 * a + 113 * b - t + roll)
								  + sine(49 * a - 91 * b + u + warp) * 5 / 8
								  + sine(31 * a + 199 * b + t + warp) / 3;
				line[x].crest = short(crest);
				line[x].drift = short(roll + warp / 2);
			}
		});
	}

	// An advancing wash is only possible at a natural bank. A jetty,
	// a hull or a temporarily obscuring actor must not seed a new beach.
	void shore_distance() {
		for (int direction : {1, -1}) {
			for (int j = 0; j < height; ++j) {
				const int y = direction == 1 ? j : height - j - 1;
				for (int i = 0; i < width; ++i) {
					const int x = direction == 1 ? i : width - i - 1;
					auto* at = &field[y * width + x];
					if (!at->mask || at->pool) continue;
					int d = at->shore;
					if (i) d = std::min(d, 4 + at[-direction].shore);
					if (j) {
						const auto* prev = at - direction * width;
						d = std::min(d, 4 + prev->shore);
						if (x) d = std::min(d, 6 + prev[-1].shore);
						if (x + 1 < width) d = std::min(d, 6 + prev[1].shore);
					}
					at->shore = static_cast<unsigned char>(d);
				}
			}
		}
	}

	// The image of a point (X,Y,Z) in the water plane projects to
	// (X+Z,Y+Z). Use the visible waterline to estimate Z at the base of
	// a hull or pier, and the shadow volume to bound taller silhouettes.
	template <class Entry>
	void reflect(const Hd_cell* first, const Hd_samples* samples, int pitch, const Hd_shadows& scene,
				 const Hd_lighting& lighting, const Entry* palette) {
		for (int y = 1; y < height; ++y) {
			for (int x = 1; x < width; ++x) {
				auto& here = field[y * width + x];
				if (!here.mask || here.pool) continue;
				const auto& prev = field[(y - 1) * width + x - 1];
				if (prev.mask && !prev.span) continue;
				if (!prev.mask && (!prev.shore || !first[(y - 1) * pitch + x - 1].valid)) continue;
				const int d = prev.span + 1;
				if (d > 40) continue;
				here.span = static_cast<unsigned char>(d);
				const auto wave = waves[y * (width + 1) + x];
				const int distortion = (d + 5) * (swell ? 2 : 1);
				const int sx = x - 2 * d + 1 + wave.crest * distortion / 1050;
				const int sy = y - 2 * d + 1 + wave.drift * distortion / 1344;
				if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
				const auto& src = first[sy * pitch + sx];
				const auto& surface = field[sy * width + sx];
				if (!src.valid || surface.mask || !surface.shore) continue;
				const int reach = std::clamp(9 + scene.surface(sx, sy), 10, 41);
				if (d >= reach) continue;
				const Hd_ink ink = src.sampled && samples ? samples[sy * pitch + sx].pixels[36] : src.ink(10);
				if (ink == 255) continue;
				here.mirror = lighting.resolve(ink, palette);
				const int fade = (reach - d) * 148 / reach;
				here.opacity = static_cast<unsigned char>(std::clamp(fade + wave.crest / 7, 0, 158));
			}
		}
	}

	void reflect_lamps(const Hd_atmosphere& sky, const Hd_lightmap& lights, const Hd_shadows& scene) {
		sky.reflected_lights([&](int sx, int sy, int z, Hd_cell::Material kind) {
			const int rise = z ? z : kind == Hd_cell::candle ? 4 : 10;
			const int cx = sx + 2 * rise, cy = sy + 2 * rise;
			const int reach = kind == Hd_cell::candle ? 14 : kind == Hd_cell::lamp ? 46 : 32;
			for (int y = std::max(0, cy - reach); y < std::min(height, cy + reach + 1); ++y) {
				for (int x = std::max(0, cx - reach); x < std::min(width, cx + reach + 1); ++x) {
					auto& cell = field[y * width + x];
					if (!cell.mask) continue;
					const int dx = x - cx, dy = y - cy;
					const int drift = waves[y * (width + 1) + x].drift;
					const int cross = dx - dy + drift / 34;
					const int along = (dx + dy) / 2;
					const int distance = 9 * cross * cross + along * along;
					if (distance >= reach * reach) continue;
					const int weight = 256 - 256 * distance / (reach * reach);
					// The virtual image may lie beyond the diffuse light radius.
					// Test the physical path from the flame in that case.
					if (!lights.incident(x, y) && scene.blocked({x, y, 0}, {sx + rise, sy + rise, rise})) continue;
					const int energy = std::min(250, 196 + lights.incident(x, y)) * (256 - sun / 2) / 256;
					const int light = weight * weight * energy / 65536;
					cell.lamp = static_cast<unsigned char>(std::max(int(cell.lamp), light));
				}
			}
		});
	}

public:
	// Match Black Gate's indexed coastal sheets, surf, deltas and jets.
	// Palette numbers alone would also select blue clothing and roofs.
	static bool water_art(int id) {
		if ((id >= 83 && id <= 133) || (id >= 64 && id <= 65)) return true;
		switch (id) {
		case 2: case 7: case 8: case 10: case 13: case 14: case 15: case 19: case 20:
		case 22: case 26: case 28: case 29: case 30: case 67:
		case 612: case 613: case 632: case 699: case 736: case 737: case 751: case 808:
		case 834: case 875: case 907: case 911: case 918: case 1012: case 1020: case 1022:
		case 256: case 419: case 516: case 610: case 926: case 927: case 930: case 938:
		case 384: case 985: case 1008: case 1009: case 893:
			return true;
		default: return false;
		}
	}

	static void tag(Hd_cell& cell, int id) {
		if (!cell.valid) return;
		const bool wet = std::any_of(cell.pixels.begin(), cell.pixels.end(), liquid);
		if (id == 893) {
			if (wet) cell.elevation = Hd_cell::basin;
		} else {
			cell.elevation = wet ? Hd_cell::water : Hd_cell::bank;
		}
	}

	void reset() {
		wheels.clear();
		width = height = 0;
		visible = false;
	}

	void begin(int w, int h, int origin_x, int origin_y, int time, bool open) {
		width = w;
		height = h;
		ox = origin_x;
		oy = origin_y;
		minutes = time;
		outside = open;
	}

	// Lower halves of the two Black Gate mill wheels share a hub and
	// waterline. Keep the wash confined to visible water under the rim.
	void mill(int x, int y) {
		if (x >= 0 && y >= 0 && x < width + 48 && y < height + 32) wheels.push_back({x - 19, y - 11});
	}

	bool active() const { return visible; }

	template <class Entry>
	bool prepare(const Hd_cell* first, const Hd_samples* samples, int pitch, int w, int h,
				 const Hd_atmosphere& sky, const Hd_lightmap& lights, const Hd_shadows& scene,
				 const Hd_lighting& lighting, const Entry* palette, std::uint64_t ticks,
				 bool rain, int flash, int white) {
		visible = false;
		if (w <= 0 || h <= 0 || !sky.enabled() || !scene.active() || !white || width != w || height != h) return false;
		for (int y = 0; y < height && !visible; ++y) {
			const auto* row = first + y * pitch;
			visible = std::any_of(row, row + width, [](const Hd_cell& c) {
				return c.valid && (c.material() == Hd_cell::water || c.material() == Hd_cell::basin);
			});
		}
		if (!visible) return false;

		exposure = std::min(256, white * 2);
		sun = outside ? std::min(256, sky.sun()) : 0;
		warm = outside ? sky.twilight() : 0;
		low_gold = warm * sky.low_sun() / 256;
		rose = outside ? sky.afterglow() : 0;
		swell = rain && outside;
		const auto& moons = sky.moons();
		const int sky_glint = moons.blend(116 + sun / 5, 28);
		glint = !outside ? 0 : std::min(242, (rain ? 28 : sky_glint) + flash);
		glint = glint * (256 - sky.fog_lift()) / 256;
		const int axis = minutes * 1024 / 1440;
		field.resize(size_t(w) * h);
		banks.assign(h, 0);
		Hd_rows::renderer().run(h, [&](int y) {
			std::fill_n(field.data() + y * width, width, Surface{});
			for (int x = 0; x < w; ++x) {
				const int index = y * pitch + x;
				const auto& src = first[index];
				if (!src.valid) continue;
				auto& c = field[y * width + x];
				if (src.material() == Hd_cell::bank) {
					c.shore = 0;
					banks[y] = 1;
					continue;
				}
				c.pool = src.material() == Hd_cell::basin;
				if (!c.pool && src.material() != Hd_cell::water) continue;
				// Adopt only the still-visible subpixels of a partially covered
				// cell. Leave opaque edges, froth and anti-aliased rigging alone.
				for (int j = 0; j < k * k; ++j) {
					if (!liquid(src.pixels[j])) continue;
					if (src.sampled) {
						if (!samples) continue;
						constexpr int s = Hd_samples::side;
						const auto* p = samples[index].pixels.data() + 2 * (j % k + (j / k) * s);
						const auto original = src.ink(j);
						if (p[0] != original || p[1] != original || p[s] != original || p[s + 1] != original) continue;
					}
					c.mask |= 1u << j;
				}
				if (!c.mask) continue;
				const int a = ox + x, b = oy + y;
				const int path = sine(3 * a - b + 2 * axis + sine(3 * b + axis) / 2);
				const int patches = sine(7 * a + 5 * b - axis) + sine(9 * b - 3 * a + axis);
				c.glitter = static_cast<unsigned char>(std::clamp(91 + path + patches / 3, 12, 252));
			}
		});
		ripple_field(ticks);
		if (std::find(banks.begin(), banks.end(), 1) != banks.end()) shore_distance();
		reflect(first, samples, pitch, scene, lighting, palette);
		reflect_lamps(sky, lights, scene);
		for (const auto& wheel : wheels) {
			for (int y = std::max(0, wheel.y - 8); y < std::min(h, wheel.y + 25); ++y) {
				for (int x = std::max(0, wheel.x - 22); x < std::min(w, wheel.x + 22); ++x) {
					const int dx = x - wheel.x, dy = y - wheel.y;
					const int d = dx * dx + dy * dy;
					if (d < 420) {
						const int churn = sine(16 * d - phase * 2) + waves[y * (w + 1) + x].crest;
						const int wash = (420 - d) * std::max(0, 135 + churn) / 1024;
						field[y * width + x].froth = static_cast<unsigned char>(wash);
					}
				}
			}
		}
		shade_field(lights, flash, outside && moons.direct());
		return true;
	}

private:
	// A bilinear blend has a weight sum of 16. Store gain and three
	// additive channels in separate 16-bit lanes so the four weights
	// can be applied together without a carry into the next channel.
	static std::uint64_t tint(int gain, int r, int g, int b) {
		return std::uint64_t(gain) | (std::uint64_t(r) << 16) | (std::uint64_t(g) << 32) | (std::uint64_t(b) << 48);
	}

	void shade_field(const Hd_lightmap& lights, int flash, bool moonlit) {
		Hd_rows::renderer().run(height, [&](int y) noexcept {
			auto* line = waves.data() + y * (width + 1);
			for (int x = 0; x < width; ++x) {
				const auto& c = field[y * width + x];
				auto& node = line[x];
				node.tint = tint(256, 0, 0, 0);
				node.spark = 0;
				if (!c.mask) continue;
				const int wave = node.crest, roll = node.drift;
				int gain = 256 + roll / (swell ? 6 : 13) + wave / (swell ? 8 : 17);
				int light = std::max(0, wave - 78) * c.glitter / 1792;
				int spark = std::max(0, wave + roll / 3 - 59) * c.glitter / 256;
				int aqua = 0, foam = 0, amber = 0, sunset = 0;
				if (c.pool) {
					light = std::max(0, wave - 73) / 4;
					spark = std::max(0, wave + roll / 3 - 46);
				} else {
					if (c.shore < far_bank) {
						const int depth = std::max(0, far_bank - int(c.shore) + (roll + wave) / 28);
						aqua = depth * depth * (74 + sun) / 65536;
						const int lace = std::max(0, 48 - std::abs(wave - roll / 2));
						aqua += lace * depth * sun / 65536;
						const int edge = 11 - std::abs(int(c.shore) - 6 - roll / 26);
						foam = std::max(0, edge) * std::max(0, wave + 34) * (80 + sun) / 12288;
					}
					if (c.span) {
						gain -= std::max(0, 64 - 7 * c.span);
						spark = spark * std::min(18, int(c.span)) / 18;
					}
					// Only attenuate sky glitter, preserving streaks of
					// lamplight, whitewater and lightning under the cloud.
					const int shade = lights.cloud(x, y);
					const int shine = glint - std::max(0, glint - flash) * shade / 320;
					light = light * shine / 192;
					spark = spark * shine / 192;
					aqua = aqua * (512 - shade) / 512;
					if (moonlit && !flash) {
						// A broken silver track on the moving crests. The
						// shadow map already accounts for piers and clouds.
						const int moon = lights.moonlight(x, y) * (256 - c.opacity) / 256;
						const int chop = sine(51 * (x + ox) - 29 * (y + oy) + phase);
						const int face = std::max(0, wave + roll / 3 + chop / 3 - 36);
						const int silver = face * c.glitter * moon / 122880;
						light += silver;
						spark += 2 * silver;
					}
					// A low sky reflects across many more wave faces than
					// the high sun. Keep the ship and pier reflections intact.
					if ((low_gold || rose) && !flash) {
						const int sky = std::max(0, wave + 55) * c.glitter * (256 - c.opacity) / 65536;
						sunset = sky * (low_gold + rose) * shine / 131072;
					}
					if (c.lamp) {
						const int streak = std::max(0, wave + roll / 3 - 20);
						amber = c.lamp * (27 + streak) / 256;
					}
				}
				foam += c.froth / 2;
				spark += c.froth;
				const auto channel = [&](int reflection, int added) {
					return (reflection * c.opacity + added * exposure) / 256;
				};
				const int red = light * (148 + sun / 2 + warm / 3 + rose / 2) / 256 + foam + aqua / 3 + amber + sunset;
				const int green = light * (212 + sun / 8 - warm / 6) / 256 + foam + aqua + amber * 5 / 8
								+ sunset * (154 - rose / 3) / 256;
				const int blue = light * (255 - warm / 2) / 256 + foam + aqua / 2 + amber / 5
							   + sunset * (42 + rose / 2) / 256;
				node.tint = tint(gain * (256 - c.opacity) / 256, channel(c.mirror.r, red),
								 channel(c.mirror.g, green), channel(c.mirror.b, blue));
				node.spark = short(std::min(220, spark) * exposure / 256);
			}
			line[width] = line[width - 1];
		});
		std::copy_n(waves.data() + (height - 1) * (width + 1), width + 1, waves.data() + height * (width + 1));
	}

public:
	bool covers(int x, int y) const { return field[y * width + x].mask != 0; }

	Color apply(int x, int y, int u, int v, Color color, bool cavern = false) const {
		const auto& c = field[y * width + x];
		if (!(c.mask & (1u << (v * k + u)))) return color;
		const auto* p = &waves[y * (width + 1) + x];
		const auto* q = p + width + 1;
		const auto a = p[0].tint * (4 - u) + p[1].tint * u;
		const auto b = q[0].tint * (4 - u) + q[1].tint * u;
		const auto terms = a * (4 - v) + b * v;
		// Break specular highlights into fine, short windblown strokes
		// inside the larger rolling waves. Avoid a grid of bright spots.
		int glimmer = 0, gold = 0;
		if (c.lamp || p[0].spark + p[1].spark + q[0].spark + q[1].spark > 50) {
			const int top = p[0].spark * (4 - u) + p[1].spark * u;
			const int bottom = q[0].spark * (4 - u) + q[1].spark * u;
			const int slope = (top * (4 - v) + bottom * v) / 16;
			const int sx = (x + ox) * k + u, sy = (y + oy) * k + v;
			const int chop = sine(23 * sx + 113 * sy - phase) + sine(31 * sx - 69 * sy + phase) / 2;
			const int facet = sine(12 * sx + 215 * sy + phase + chop);
			glimmer = std::max(0, facet + slope - 127) * slope / 128;
			if (c.lamp) {
				gold = c.lamp * std::max(0, facet + chop / 3 - 41) * exposure / 40960;
			}
		}
		// The sky is absent underground. Keep the ripple contrast low
		// while retaining the warm reflected streaks of nearby flames.
		if (cavern) glimmer /= 5;
		const int gain = int(terms & 65535);
		const auto channel = [=](int base, int shift, int specular) {
			const int add = int((terms >> shift) & 65535);
			return static_cast<unsigned char>(std::min(255, (base * gain + 256 * add + 2048) / 4096 + specular));
		};
		return {channel(color.r, 16, gold + glimmer * (154 + sun / 2 + warm / 4 + rose / 2) / 256),
				channel(color.g, 32, gold * 5 / 8 + glimmer * (217 - warm / 4) / 256),
				channel(color.b, 48, gold / 4 + glimmer * (252 - warm / 2) / 256)};
	}
};

inline Hd_water hd_water;

#endif
