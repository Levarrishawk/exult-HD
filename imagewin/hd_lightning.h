// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_LIGHTNING_H
#define EXULT_HD_LIGHTNING_H

#include "hd_mist.h"

// One transient world-space discharge, driven by Lightning_effect. The
// map projection can change many times during a strike. Keep the channel
// geometry and the light source fixed in Britannia until the last glow.
class Hd_lightning {
public:
	struct Thunder {
		int delay, balance, percent;
	};

private:
	static constexpr int k = Hd_cell::scale;
	static constexpr int duration = 620;
	static constexpr int wrap = 24576; // Black Gate map in logical pixels.
	struct Point { float x, y; };
	struct Segment { Point a, b; float power; };
	struct Bounds { int x0, y0, x1, y1; };
	struct Light {
		unsigned char direct = 0, air = 0, highlight = 0;
		bool sheltered = false;
	};

	int width = 0, height = 0, ox = 0, oy = 0;
	int wx = 0, wy = 0, side = 0, slope = 0;
	int intensity = 100, flash = 0, filament = 0;
	bool live = false, close = false, cached = false;
	std::uint64_t start = 0;
	std::vector<Bounds> actors;
	std::vector<Segment> arcs;
	std::vector<unsigned char> channel, shadow;
	std::vector<Light> field;

	static int delta(int d) {
		return (d % wrap + wrap + wrap / 2) % wrap - wrap / 2;
	}

	// Derive all the offsets from the event's existing random roll. Do
	// not advance the gameplay random stream when drawing or scrolling.
	void fork(unsigned seed) {
		auto roll = [&]() {
			seed = seed * 1664525u + 1013904223u;
			return float(seed >> 16) / 65536.f;
		};
		auto split = [&](auto& self, Point a, Point b, float power, int depth) -> void {
			if (!depth) {
				arcs.push_back({a, b, power});
				return;
			}
			const float shift = (roll() - .5f) * .49f;
			const Point mid{(a.x + b.x) * .5f + (b.y - a.y) * shift,
							(a.y + b.y) * .5f - (b.x - a.x) * shift};
			self(self, a, mid, power, depth - 1);
			self(self, mid, b, power, depth - 1);
		};
		Point tip{0, 0};
		const float lean = .39f + .34f * roll();
		const int rise = std::max(280, height + 90);
		for (int i = 0; tip.y > -rise; ++i) {
			const float step = 9 + 14 * roll();
			const Point next{tip.x - lean * step + (roll() - .5f) * 24, tip.y - step};
			split(split, tip, next, 1.f, 3);
			tip = next;
			if (i < 1 || roll() < .28f) continue;
			const float direction = roll() < .5f ? -1.f : 1.f;
			const float extent = 15 + 32 * roll();
			const Point end{tip.x + direction * extent, tip.y + extent * (.23f + .65f * roll())};
			const size_t first = arcs.size();
			split(split, tip, end, .63f, 4);
			for (size_t j = 0; j < 16; ++j) arcs[first + j].power *= 1.f - float(j) / 19;
			const Point base = arcs[first + 6].a;
			split(split, base, {base.x + direction * (6 + 12 * roll()), base.y + 12 * roll()}, .26f, 3);
		}
	}

	// Test the visible path, not just the ground contact. A stroke that
	// crosses someone's head looks like a hit even if it lands far away.
	bool clear_path(int x, int y, const Hd_shadows& scene, const Hd_mist& cover) const {
		for (const auto& arc : arcs) {
			const int u = x + int(arc.a.x), v = y + int(arc.a.y);
			if (u < 0 || v < 0 || u >= width || v >= height) continue;
			if (cover.sheltered(u, v, scene.receiver(u, v))) return false;
			for (const auto& actor : actors) {
				if (u >= actor.x0 && u <= actor.x1 && v >= actor.y0 && v <= actor.y1) return false;
			}
		}
		return true;
	}

	// Distance to each tapered branch at artwork resolution. Retain
	// the brightest contribution at joins so the bends don't bead up.
	void trace(int x, int y) {
		const int stride = width * k;
		channel.assign(size_t(stride) * height * k, 0);
		for (const auto& arc : arcs) {
			const float ax = (x + arc.a.x) * k, ay = (y + arc.a.y) * k;
			const float bx = (x + arc.b.x) * k, by = (y + arc.b.y) * k;
			const float dx = bx - ax, dy = by - ay;
			const float inv = 1.f / std::max(.001f, dx * dx + dy * dy);
			const float radius = 1.f + 1.5f * arc.power;
			const int pad = int(radius * 9);
			const int left = std::max(0, int(std::min(ax, bx)) - pad);
			const int right = std::min(stride, int(std::max(ax, bx)) + pad + 1);
			const int top = std::max(0, int(std::min(ay, by)) - pad);
			const int bottom = std::min(height * k, int(std::max(ay, by)) + pad + 1);
			for (int j = top; j < bottom; ++j) {
				for (int i = left; i < right; ++i) {
					const float u = i + .5f - ax, v = j + .5f - ay;
					const float t = std::clamp((u * dx + v * dy) * inv, 0.f, 1.f);
					const float a = u - dx * t, b = v - dy * t;
					const float d = (a * a + b * b) / (radius * radius);
					const float corona = 91.f / (1.f + d * .19f) - 6;
					const float core = 210.f / (1.f + d * d * 2.f);
					const int value = std::clamp(int((core + corona) * arc.power), 0, 255);
					auto& pixel = channel[size_t(j) * stride + i];
					pixel = std::max(pixel, static_cast<unsigned char>(value));
				}
			}
		}
	}

	void illuminate(const Hd_shadows& scene, const Hd_mist& cover) {
		const int cx = delta(wx - ox), cy = delta(wy - oy);
		if (close) trace(cx, cy);
		field.assign(size_t(width) * height, {});
		shadow.resize(field.size());
		for (int y = 0; y < height; ++y) {
			for (int x = 0; x < width; ++x) {
				const int i = y * width + x;
				auto p = scene.receiver(x, y);
				field[i].sheltered = cover.sheltered(x, y, p);
				++p.z;
				// The bright lower channel is a finite source. Distant
				// cloud flashes cast nearly parallel shadows across a town.
				const Hd_shadows::Point source = close ? Hd_shadows::Point{cx, cy, 94}
													   : Hd_shadows::Point{p.x + side * 79, p.y + slope, p.z + 63};
				shadow[i] = scene.blocked(p, source) ? 255 : 0;
			}
		}
		for (int y = 0; y < height; ++y) {
			for (int x = 0; x < width; ++x) {
				auto& l = field[y * width + x];
				if (l.sheltered) continue;
				const int blocked = scene.filtered(shadow.data(), width, x, y, 0, 0, width - 1, height - 1);
				const auto p = scene.receiver(x, y);
				const int dx = cx - p.x, dy = cy - p.y;
				const int d2 = dx * dx + dy * dy;
				const int energy = close ? 36 + 1900000 / (9600 + d2) : 106;
				l.direct = static_cast<unsigned char>(energy * (256 - blocked * 7 / 8) / 256);
				l.air = static_cast<unsigned char>(close ? 12 + 4900 / (51 + d2) : 11);
				// Narrow foreshortened reflection towards the viewer.
				if (close && dy < 0 && dy > -95) {
					const int spread = 6 - dy / 6;
					const int gap = std::abs(dx - dy / 8);
					l.highlight = static_cast<unsigned char>(l.direct * std::max(0, spread - gap) / spread);
				}
			}
		}
		cached = true;
	}

public:
	void reset() {
		width = height = 0;
		live = cached = false;
	}

	void configure(int percent) {
		reset();
		intensity = std::clamp(percent, 0, 100);
	}

	void begin(int w, int h, int origin_x, int origin_y) {
		actors.clear();
		width = w;
		height = h;
		ox = origin_x;
		oy = origin_y;
		cached = false;
	}

	void avoid_actor(int x, int y, const Hd_frame& f) {
		x -= f.left;
		y -= f.above;
		if (x < width && y < height && x + f.width > 0 && y + f.height > 0) {
			actors.push_back({x - 4, y - 4, x + f.width + 4, y + f.height + 4});
		}
	}

	bool active() const { return live; }
	int brightness() const { return flash; }

	Thunder strike(std::uint64_t ticks, unsigned roll, const Hd_shadows& scene, const Hd_mist& cover) {
		// Treat Exult's occasional rapid repeat as part of one flash.
		if (live && ticks - start < duration) return {};
		start = ticks;
		const unsigned seed = (roll + 1) * 0x9e3779b9u;
		side = (roll & 1) ? 1 : -1;
		slope = int((seed >> 4) % 77) - 53;
		const int edge = 12 + int((seed >> 6) % 23);
		int x = width * (side > 0 ? 100 - edge : edge) / 100;
		int y = height * (50 + int((seed >> 8) % 31)) / 100;
		close = false;
		arcs.clear();
		// Most lightning stays outside the view. For a nearby strike,
		// search for open ground to either side of the party.
		if (roll % 10 < 4 && scene.active()) {
			fork(seed);
			int best = 100000;
			const int ax = x, ay = y;
			for (int v = std::max(4, ay - 42); v < std::min(height - 4, ay + 42); v += 3) {
				for (int u = std::max(4, ax - 36); u < std::min(width - 4, ax + 36); u += 3) {
					const int cost = (u - ax) * (u - ax) + (v - ay) * (v - ay);
					if (cost >= best) continue;
					bool clear = true;
					for (int j = v - 4; j <= v + 4 && clear; j += 2) {
						for (int i = u - 4; i <= u + 4; i += 2) {
							if (scene.surface(i, j) || scene.covered(i, j) || cover.sheltered(i, j, scene.receiver(i, j))) {
								clear = false;
								break;
							}
						}
					}
					if (clear && clear_path(u, v, scene, cover)) {
						best = cost;
						x = u;
						y = v;
						close = true;
					}
				}
			}
		}
		wx = ox + x;
		wy = oy + y;
		cached = false;
		live = intensity && width > 0 && height > 0;
		const int delay = close ? 160 + int(seed % 176) : 680 + int(seed % 811);
		return {delay, side * (close ? 50 : 83), close ? 100 : 76};
	}

	bool prepare(std::uint64_t ticks, int w, int h, const Hd_shadows& scene, const Hd_mist& cover,
				 const Hd_atmosphere& sky, int exposure) {
		if (!live) return false;
		const auto age = ticks - start;
		if (age >= duration || (close && (std::abs(delta(wx - ox)) > width + 256
										 || std::abs(delta(wy - oy)) > height + 256))) {
			live = false;
			return false;
		}
		if (!sky.enabled() || !scene.active() || w != width || h != height) return false;
		if (!cached) illuminate(scene, cover);
		// One quick rise and a much longer decay. The ionized path dies
		// away first, leaving a cool wash across wet ground and cloud.
		const int t = int(age);
		const int rise = std::min(256, 92 + t * 5);
		const int tail = std::min(256, (duration - t) * 256 / (duration - 75));
		const int scale = intensity * std::min(255, exposure * 4 / 3) / 100;
		flash = rise * tail * tail / 65536 * scale / 255;
		filament = rise * std::clamp((218 - t) * 256 / 144, 0, 256) / 256 * scale / 255;
		return flash > 0;
	}

	Hd_lighting::Color apply(int x, int y, int u, int v, Hd_lighting::Color color, Hd_lighting::Color paint,
							 const Hd_rain* rain) const {
		const auto& l = field[y * width + x];
		if (l.sheltered) return color;
		const int sx = x * k + u, sy = y * k + v;
		int arc = 0;
		if (close && filament) arc = channel[size_t(sy) * width * k + sx] * filament / 256;
		int reflected = 0;
		if (rain && l.highlight) {
			const unsigned ripple = unsigned(sy + oy * k) * 0x9e3779b9u ^ unsigned((sx + ox * k) >> 3) * 0x85ebca6bu;
			reflected = rain->sheen(x, y) * l.highlight * int(ripple >> 24) / 131072;
		}
		const int direct = flash * l.direct / 256;
		const int air = (l.air + reflected) * flash / 256;
		const auto light = [&](int c, int pigment, int tint, int glow) {
			const int diffuse = direct * (pigment + 39) / 256;
			const int scatter = (diffuse + air) * tint / 256;
			const int lit = c + scatter * (330 - c) / 330;
			return static_cast<unsigned char>(std::min(255, lit + arc * glow / 256));
		};
		return {light(color.r, paint.r, 175, 242), light(color.g, paint.g, 216, 300), light(color.b, paint.b, 292, 510)};
	}
};

inline Hd_lightning hd_lightning;
#endif
