// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_ICE_H
#define EXULT_HD_ICE_H

#include "hd.h"

#include <cmath>
#include <list>

// A mountain uses the same drawings many times. Vary the interior relief
// in projected world coordinates, before the normal lighting and overlays.
// All distances here are in original pixels unless marked as samples.
namespace Hd_ice {
struct View {
	inline static thread_local const View* current = nullptr;
	const View* previous = current;
	int x, y;
	View(int x, int y) : x(x), y(y) { current = this; }
	~View() { current = previous; }
	View(const View&) = delete;
	View& operator=(const View&) = delete;
};

struct Field {
	float dx, dy, light;
};

inline Field blend(Field a, Field b, float t) {
	return {a.dx + t * (b.dx - a.dx), a.dy + t * (b.dy - a.dy), a.light + t * (b.light - a.light)};
}

// Each octave wraps at the edge of the 3072-tile map. Three channels
// from one lattice lookup drive the two offsets and the depth of snow.
inline Field noise(int x, int y, int step) {
	constexpr int wrap = 3072 * 8;
	const auto point = [step](int i, int j) {
		std::uint32_t h = (i % (wrap / step)) + 8192u * (j % (wrap / step)) + 0x91ac83u * step;
		h ^= h >> 16;
		h *= 0x7feb352du;
		h ^= h >> 15;
		h *= 0x846ca68bu;
		h ^= h >> 16;
		const auto value = [](unsigned n) { return float(n & 1023) / 511.5f - 1; };
		return Field{value(h), value(h >> 10), value(h >> 20)};
	};
	const auto smooth = [](float a) { return a * a * (3 - 2 * a); };
	x = (x % wrap + wrap) % wrap;
	y = (y % wrap + wrap) % wrap;
	const int i = x / step, j = y / step;
	const float u = smooth(float(x % step) / step), v = smooth(float(y % step) / step);
	return blend(blend(point(i, j), point(i + 1, j), u), blend(point(i, j + 1), point(i + 1, j + 1), u), v);
}

inline Field field(int x, int y) {
	const auto a = noise(x, y, 48);
	const auto b = noise(x - y, y, 16);
	const auto c = noise(x, y + x, 6);
	return {5.4f * a.dx + 1.65f * b.dx,
			5.7f * a.dy + 1.73f * b.dy,
			31 * a.light + 21 * b.light + 10 * c.light};
}

// Keep the original sample's palette index and coverage, even where the
// displaced point falls outside the silhouette. Cool the recesses and
// taper the highlight as the ice approaches the white end of its ramp.
inline Hd_ink shade(Hd_ink original, Hd_ink src, float light) {
	if (original < 256) return original;
	if (src < 256) src = original;
	const int r = src >> 24, g = (src >> 16) & 255, b = (src >> 8) & 255;
	const float amount = light * std::clamp((255 - r) / 86.f, .22f, 1.f);
	const auto tone = [](float value) { return static_cast<unsigned char>(std::clamp(value + .5f, 0.f, 255.f)); };
	return hd_color(static_cast<unsigned char>(original), tone(r + amount), tone(g + .68f * amount), tone(b + .39f * amount));
}

class Brush {
	static constexpr int s = Hd_samples::side;
	std::vector<Field> top, bottom;
	bool solid = false;

public:
	// Interpolate between two rows of the displacement field.
	void begin(const Hd_frame& frame, int x, int y, int count) {
		// A diagonal cut or open channel can meet another piece in the
		// middle of the drawing. Only shift relief on intact panels.
		solid = std::all_of(frame.cells.begin(), frame.cells.end(), [](const Hd_cell& cell) { return cell.valid; });
		top.resize(count + 1);
		bottom.resize(count + 1);
		for (int i = 0; i <= count; ++i) bottom[i] = field(x + i, y);
	}

	void draw(Hd_samples* line, const Hd_frame& frame, int sx, int sy, int x, int y, int count) {
		top.swap(bottom);
		for (int i = 0; i <= count; ++i) bottom[i] = field(x + i, y + 1);
		for (int i = 0; i < count; ++i) {
			const int col = sx + i, index = sy * frame.width + col;
			if (!frame.cells[index].valid) continue;
			const auto& original = frame.samples[index].pixels;
			// Leave the outer ring registered to the shared edge. The
			// cross-panel snow cover continues even through that ring.
			const auto corner = [&](Field f, int u, int v) {
				const int d = std::min({u, frame.width - u, v, frame.height - v});
				// Both displacements stay below d, even at maximum amplitude.
				const float taper = solid ? std::clamp((d - 1) / 16.f, 0.f, 1.f) : 0;
				return Field{f.dx * taper, f.dy * taper, f.light};
			};
			const auto tl = corner(top[i], col, sy), tr = corner(top[i + 1], col + 1, sy);
			const auto bl = corner(bottom[i], col, sy + 1), br = corner(bottom[i + 1], col + 1, sy + 1);
			for (int v = 0; v < s; ++v) {
				const float ty = (v + .5f) / s;
				const auto left = blend(tl, bl, ty);
				const auto right = blend(tr, br, ty);
				for (int u = 0; u < s; ++u) {
					const auto f = blend(left, right, (u + .5f) / s);
					const int a = col * s + u + int(std::round(f.dx * s));
					const int b = sy * s + v + int(std::round(f.dy * s));
					const auto src = frame.samples[b / s * frame.width + a / s].pixels[b % s * s + a % s];
					line[i].pixels[v * s + u] = shade(original[v * s + u], src, f.light);
				}
			}
		}
	}
};

// Keep recently painted placements, not screen rectangles. Stored RGB
// still passes through the live palette and lighting on every display.
// A new pack clears the list before any source addresses can be reused.
class Cache {
	struct Panel {
		const Hd_frame* source;
		int x, y;
		std::vector<Hd_samples> data;
	};
	std::list<Panel> panels;
	std::size_t capacity = 0, used = 0;
	Brush brush;
	std::vector<Hd_samples> line;
	const Hd_samples* cached = nullptr;

public:
	void reset(std::size_t bytes) {
		panels.clear();
		cached = nullptr;
		capacity = bytes / sizeof(Hd_samples);
		used = 0;
	}

	void begin(const Hd_frame& frame, int x, int y, int sx, int sy, int w) {
		const auto count = frame.samples.size();
		if (count > capacity) {
			// With a tight pack budget paint only the clipped scanlines.
			cached = nullptr;
			line.resize(w);
			brush.begin(frame, x + sx, y + sy, w);
			return;
		}
		for (auto it = panels.begin(); it != panels.end(); ++it) {
			if (it->source == &frame && it->x == x && it->y == y) {
				cached = it->data.data();
				panels.splice(panels.begin(), panels, it);
				return;
			}
		}
		while (used + count > capacity) {
			used -= panels.back().data.size();
			panels.pop_back();
		}
		panels.push_front({&frame, x, y, std::vector<Hd_samples>(count)});
		used += count;
		auto* dst = panels.front().data.data();
		brush.begin(frame, x, y, frame.width);
		for (int i = 0; i < frame.height; ++i)
			brush.draw(dst + i * frame.width, frame, 0, i, x, y + i, frame.width);
		cached = dst;
	}

	const Hd_samples* row(const Hd_frame& frame, int sx, int sy, int x, int y, int count) {
		if (cached) return cached + sy * frame.width + sx;
		brush.draw(line.data(), frame, sx, sy, x, y, count);
		return line.data();
	}
};

inline Cache& cache() {
	static thread_local Cache instance;
	return instance;
}
} // namespace Hd_ice
#endif
