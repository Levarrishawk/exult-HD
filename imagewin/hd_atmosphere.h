// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_ATMOSPHERE_H
#define EXULT_HD_ATMOSPHERE_H

#include "hd.h"
#include "hd_rows.h"
#include "hd_sunlight.h"
#include "hd_moonlight.h"
#include "hd_world_lights.h"
#include <cmath>

// Black Gate world lighting, evaluated from the palette already selected
// by the game. No independent clock, weather state or visibility radius.
class Hd_atmosphere {
	int power = 0;
	int daylight = 0;
	int haze = 0;
	int cool = 0;
	int indoor = 0;
	int room = 0;
	int dusk = 0;
	int rain = 0;
	Hd_sunlight solar;
	Hd_moonlight lunar;

	struct Source {
		Hd_cell::Material material;
		int sum_x, sum_y, weight;
		Hd_shadows::Point origin{};
		int wicks = 1;
		int x() const { return (sum_x + (sum_x < 0 ? -weight : weight) / 2) / weight; }
		int y() const { return (sum_y + (sum_y < 0 ? -weight : weight) / 2) / weight; }
	};
	std::vector<Source> sources;
	const Hd_world_lights* world = nullptr;
	std::size_t placed = 0;

	static int limit(int n) {
		return std::clamp(n, 0, 256);
	}

	// Only visible candles sharing open space strengthen one another.
	// Fade the extra light out between one and three tiles of separation.
	int neighbors(const Source& src) const {
		int count = src.wicks > 1 ? 256 : 0;
		for (const auto& other : sources) {
			if (count >= 256) break;
			if (&other == &src || other.material != Hd_cell::candle || !other.wicks) continue;
			const int dx = other.x() - src.x(), dy = other.y() - src.y();
			const int d2 = dx * dx + dy * dy;
			if (d2 >= 24 * 24) continue;
			if (world && src.origin.z && other.origin.z && world->geometry.blocked(src.origin, other.origin)) continue;
			count += other.wicks * limit((24 * 24 - d2) / 2);
		}
		return limit(count);
	}

	// The sharp core and wider reflected light have independent falloff.
	// Both reach zero with a horizontal tangent at the edge.
	static int attenuate(int d2, int radius2, int slope) {
		if (d2 >= radius2) return 0;
		const int edge = 256 * (radius2 - d2) / radius2;
		return edge * edge / (256 + slope * d2 / radius2);
	}

public:
	// Non-cycling palette slots can provide daylight reflectance for
	// indexed floors and roads, even when a night channel is pure black.
	inline static std::array<Hd_ink, 224> swatches{};

	template<class Entry>
	void grade_indexed(Entry* palette, const Hd_lighting& ambient, bool cavern = false) const {
		const int mix = cavern ? 256 : solar.blend(std::max({cool, dusk, rain, haze}), 256);
		if (!mix) {
			return;
		}
		for (std::size_t i = 0; i < swatches.size(); ++i) {
			if (swatches[i]) {
				const auto c = ambient.resolve(swatches[i], palette);
				const auto blend = [=](int a, int b) {
					return static_cast<unsigned char>((a * (256 - mix) + b * mix + 128) / 256);
				};
				auto& dst = palette[i];
				dst.r = blend(dst.r, c.r);
				dst.g = blend(dst.g, c.g);
				dst.b = blend(dst.b, c.b);
			}
		}
	}

	template<class Entry>
	static Hd_lighting::Color pigment(Hd_ink ink, const Entry* palette) {
		if (ink < swatches.size() && swatches[ink]) {
			ink = swatches[ink];
		}
		if (ink < 256) {
			const auto c = palette[ink];
			return {c.r, c.g, c.b};
		}
		return {static_cast<unsigned char>(ink >> 24), static_cast<unsigned char>(ink >> 16),
				static_cast<unsigned char>(ink >> 8)};
	}

	template<class Entry>
	static Hd_lighting::Color reflectance(const Hd_ink* p, int stride, const Entry* palette) {
		const auto a = pigment(p[0], palette), b = pigment(p[1], palette);
		const auto c = pigment(p[stride], palette), d = pigment(p[stride + 1], palette);
		const auto avg = [](int sum) { return static_cast<unsigned char>((sum + 2) / 4); };
		return {avg(a.r + b.r + c.r + d.r), avg(a.g + b.g + c.g + d.g), avg(a.b + b.b + c.b + d.b)};
	}

	explicit Hd_atmosphere(const Hd_lighting& live, bool enabled = true, double minutes = -1, int cloud = 0,
						   int day = -1, bool foggy = false) {
		if (!enabled || live.monochrome) {
			return;
		}
		const auto black = live.curve[0];
		const auto mid = live.curve[158];
		const auto high = live.curve[239];
		const int peak = std::max({high.r, high.g, high.b});
		// Preserve hit flashes, the light spell, lightning and full fades.
		// The night/dusk interpolation briefly has the same blue/green
		// ratio as the light spell, but only the spell raises black to blue.
		const bool natural = Hd_sunlight::interval(minutes) && !black.b;
		if (!peak || black.r > black.b + 38 || (mid.g > 214 && black.b > black.r + 14)
			|| (!natural && high.g - high.r > 24 && 4 * (high.g - high.r) < high.b)) {
			return;
		}
		// Use channel differences rather than exact palette numbers, so
		// dawn and weather interpolations work at intermediate intensities.
		const int blue = limit((4 * (high.g - high.r) - high.b) * 256 / 290);
		const int warm = std::max(0, mid.r - mid.g);
		const int violet = std::max(0, mid.b - mid.g);
		dusk = limit((warm - 2 * violet) * 8);
		rain = limit(std::min(16 * warm, 22 * (mid.b - mid.r)));
		haze = limit(2 * std::min({black.r, black.g, black.b}));
		indoor = limit(std::min(warm * 5, violet * 11)) * (256 - rain) / 256;
		room = std::clamp(2 * (int(high.r) - 218), 0, 36);
		cool = std::max(blue, indoor);
		daylight = limit(peak - cool - dusk - rain - haze);
		power = std::max({cool, dusk * 3 / 4, rain / 3, haze / 2, daylight / 7});
		solar.sample(minutes, peak, std::max(cloud, rain), haze);
		power = solar.illumination(power, solar.lamps);
		if (cool || indoor || haze || rain || natural) {
			lunar.sample(day, minutes, std::max(cloud, rain), foggy ? 224 : haze);
		}
	}

	// Relight the original paint before screen-space shadows. The default
	// cyan and purple gray ramps have already lost most low red values.
	void ambient(Hd_lighting& light) const {
		const int mix = std::max({cool, dusk, rain, haze});
		if (!mix) {
			solar.grade(light);
			lunar.grade(light);
			return;
		}
		const int r = cool * 86 + indoor * (42 + room) + dusk * 235 + rain * 198 + haze * 148;
		const int g = cool * 137 + indoor * (10 + room * 3 / 4) + dusk * 177 + rain * 214 + haze * 157;
		const int b = cool * 192 + indoor * (room / 2 - 13) + dusk * 151 + rain * 231 + haze * 164;
		const int total = cool + dusk + rain + haze;
		for (int i = 0; i < 256; ++i) {
			auto& c = light.curve[i];
			const auto channel = [&](int original, int gain, int mist) {
				const int target = i * gain / (256 * total) + mist * haze / total;
				return static_cast<unsigned char>(std::min(255, (target * mix + original * (256 - mix) + 128) / 256));
			};
			c = {channel(c.r, r, 77), channel(c.g, g, 84), channel(c.b, b, 88)};
		}
		light.moonlight = (light.moonlight * (256 - mix) + 87 * cool - 35 * indoor + 44 * rain + 34 * haze) / 256;
		solar.grade(light);
		lunar.grade(light);
	}

	bool enabled() const { return power > 0; }
	const Hd_moonlight& moons() const { return lunar; }
	int fog_lift() const { return haze * 108 / 256; }

	Hd_lighting::Color mist_color(int exposure) const {
		// Pearl daylight, soft rose at sunrise and silver-blue moonlight.
		auto channel = [&](int day, int sunset, int night) {
			const int warm = day + (sunset - day) * dusk / 256;
			const int air = night + (day - night) * solar.diffuse / 256;
			const int glow = air + (sunset - air) * std::max(solar.gold, solar.rose) / 256;
			const int color = solar.blend(warm + (night - warm) * cool / 256, glow);
			const int moon = night * (202 + lunar.direct() / 2) / 256;
			return static_cast<unsigned char>(lunar.blend(color, moon) * exposure / 255);
		};
		return {channel(223, 246, 111), channel(235, 222, 157), channel(240, 202, 193)};
	}
	int sun() const { return lunar.blend(solar.illumination(daylight + dusk, solar.sun), 0); }
	int twilight() const { return solar.blend(dusk, solar.gold); }
	int afterglow() const { return solar.blend(0, solar.rose); }
	int low_sun() const { return solar.length; }
	int overcast() const { return solar.blend(rain, solar.overcast); }
	// The overcast palette has diffuse daylight even with no direct sun.
	// A passing cloud blocks much less of the blue night sky.
	int skylight() const {
		const int sky = solar.illumination(limit(daylight + (dusk + rain) * 3 / 4 + haze / 2 + cool / 5), solar.diffuse);
		return lunar.blend(sky, 56 + lunar.direct());
	}

	// Share the visible emitters, including temporary and carried lights.
	// Fully hidden flames must not reappear in a reflection.
	template <class Visit>
	void reflected_lights(Visit visit) const {
		for (const auto& src : sources) {
			visit(src.x(), src.y(), src.origin.z, src.material);
		}
	}
	int emission(int glow) const { return std::min(glow, 182) * power / 256; }

	// Use full-frame centers for map lights, even when only a sliver of
	// the lamp survives clipping. A fully obscured lamp in the viewport
	// must not shine through the floor or roof hiding it.
	void project(const Hd_world_lights* view, const Hd_cell* first, int pitch, int width, int height) {
		sources.clear();
		placed = 0;
		world = view && view->matches(width, height) ? view : nullptr;
		if (!world) {
			return;
		}
		for (const auto& lamp : world->emitters()) {
			bool visible = lamp.x < 0 || lamp.y < 0 || lamp.x >= width || lamp.y >= height;
			if (visible && (world->edge(lamp.x, lamp.y) & 3) == 2) {
				continue;
			}
			for (int j = std::max(0, lamp.top); !visible && j <= std::min(height - 1, lamp.bottom); ++j) {
				for (int i = std::max(0, lamp.left); i <= std::min(width - 1, lamp.right); ++i) {
					const auto& c = first[j * pitch + i];
					if (c.valid && c.material() == lamp.kind && c.glow >= 4) {
						visible = true;
						break;
					}
				}
			}
			if (visible) {
				sources.push_back({lamp.kind, lamp.x * lamp.weight, lamp.y * lamp.weight, lamp.weight, lamp.origin, lamp.wicks});
			}
		}
		placed = sources.size();
	}

	// Keep a fallback for effects drawn directly rather than by map objects.
	// Never count a projected light twice or recenter it on its visible pixels.
	void gather(int x, int y, const Hd_cell& cell) {
		if (!power || cell.glow < 4 || !cell.light_source()) {
			return;
		}
		if (world) {
			for (const auto& lamp : world->emitters()) {
				if (lamp.kind == cell.material() && lamp.contains(x, y)) {
					return;
				}
			}
		}
		const int reach = cell.material() == Hd_cell::hearth ? 15 : 10;
		for (auto it = sources.rbegin(); it != sources.rend() - placed; ++it) {
			if (it->material == cell.material() && std::abs(it->x() - x) <= reach && std::abs(it->y() - y) <= reach) {
				it->sum_x += x * cell.glow;
				it->sum_y += y * cell.glow;
				it->weight += cell.glow;
				return;
			}
		}
		if (sources.size() < 96) {
			sources.push_back({cell.material(), x * cell.glow, y * cell.glow, cell.glow});
		}
	}

	template<class Add>
	void illuminate(const Hd_cell* first, int pitch, int width, int height, std::uint64_t ticks, Add add) const {
		if (sources.empty()) {
			return;
		}
		// A small oscillation in emitted power, never in origin, radius or
		// the world palette. A glass lamp burns steadier than an open fire.
		const double time = static_cast<double>(ticks % 600000) * (6.283185307179586 / 600000);
		std::vector<unsigned short> rays;
		std::vector<unsigned char> shadow;
		std::vector<unsigned char> spill;
		const auto inside = [=](int x, int y) { return x >= 0 && y >= 0 && x < width && y < height; };
		const auto elevation = [&](int x, int y) -> unsigned char {
			if (inside(x, y)) {
				return first[y * pitch + x].elevation;
			}
			return world ? world->edge(x, y) : 0;
		};
		for (const auto& src : sources) {
			const bool lamp = src.material == Hd_cell::lamp;
			const bool candle = src.material == Hd_cell::candle && src.wicks;
			const bool fire = src.material == Hd_cell::hearth || !src.wicks;
			const bool mounted = src.material == Hd_cell::sconce;
			const int group = candle ? neighbors(src) : 0;
			const int core = lamp ? 76 : candle ? 34 : fire ? 82 : mounted ? 72 : 60;
			const int radius = candle && !group ? core : Hd_world_lights::reach(fire ? Hd_cell::hearth : src.material);
			const int base = lamp ? 254 : candle ? 220 : fire ? 298 : 257;
			const double phase = .39 * src.material;
			const double flicker = .55 * std::sin(1009 * time + phase) + .3 * std::sin(1811 * time - phase)
								 + .15 * std::sin(2821 * time + phase);
			const int wave = static_cast<int>(flicker * (lamp ? 4 : candle ? 14 : fire ? 23 : 17));
			const int strength = (base + wave) * power / 256 * std::min(512, src.weight) / 512;
			// Preserve the original peak of a single flame. Each wick on
			// a stand contributes to the wide pool, just like separate tapers.
			const int share = lamp ? 152 : candle ? 0 : fire ? 174 : mounted ? 135 : 112;
			const int wide = candle ? strength * src.wicks * group / 1024 : strength * share / 256;
			const int close = candle ? strength : strength - wide;
			const int core2 = core * core;
			const int cx = src.x(), cy = src.y();
			if (cx <= -radius || cy <= -radius || cx >= width + radius || cy >= height + radius) {
				continue;
			}
			if (world && world->geometry.active()) {
				const auto& scene = world->geometry;
				auto origin = src.origin;
				if (!origin.z) {
					// A temporary painted effect has no map object. Infer a
					// short flame above the closest visible supporting surface.
					const int z = scene.surface(cx, cy) + (candle ? 4 : fire ? 7 : 10);
					origin = {cx + z, cy + z, z};
				}
				const int x0 = std::max(0, cx - radius), x1 = std::min(width - 1, cx + radius);
				const int y0 = std::max(0, cy - radius), y1 = std::min(height - 1, cy + radius);
				const int r2 = radius * radius;
				// Keep the fine shadow rays close to the flame. The wider
				// light samples a layer just above the floor, clear of low
				// stones but still stopped by walls and closed doors. Anchor
				// its four-pixel lattice to the emitter, even off screen.
				const int left = std::max(x0, cx - core), right = std::min(x1, cx + core);
				const int top = std::max(y0, cy - core), bottom = std::min(y1, cy + core);
				const int pitch_core = std::max(0, right - left + 1);
				const int fine = pitch_core ? std::max(0, bottom - top + 1) : 0;
				shadow.resize(pitch_core * fine);
				const int sx = x0 - ((x0 - cx) & 3), sy = y0 - ((y0 - cy) & 3);
				const int cols = (x1 - sx) / 4 + 2;
				const int coarse = wide ? (y1 - sy) / 4 + 2 : 0;
				spill.resize(coarse * cols);
				auto upper = origin;
				upper.z += fire ? 6 : 2;
				// A campfire has a broad bed of coals. Sample its sides so
				// a single narrow blocker cannot eclipse the entire flame.
				// Discard any offset that would put a source through masonry.
				std::array<Hd_shadows::Point, 5> flame{upper};
				int count = 1;
				if (fire) {
					for (int d : {-6, 6}) {
						for (auto q : {Hd_shadows::Point{upper.x + d, upper.y, upper.z},
									   Hd_shadows::Point{upper.x, upper.y + d, upper.z}}) {
							if (!scene.blocked(upper, q)) flame[count++] = q;
						}
					}
				}
				Hd_rows::renderer().run(fine + coarse, [&](int row) noexcept {
					if (row >= fine) {
						const int j = row - fine, y = sy + j * 4;
						for (int i = 0; i < cols; ++i) {
							const int x = sx + i * 4, dx = x - cx, dy = y - cy;
							const int falloff = attenuate(dx * dx + dy * dy, r2, 204);
							auto& value = spill[j * cols + i];
							value = 0;
							if (!falloff) continue;
							auto p = scene.receiver(x, y);
							p.z += 5;
							int clear = 0;
							for (int k = 0; k < count; ++k) clear += !scene.blocked(p, flame[k]);
							value = static_cast<unsigned char>(std::min(255, falloff * clear / count));
						}
						return;
					}
					const int y = top + row;
					for (int x = left; x <= right; ++x) {
						const int dx = x - cx, dy = y - cy;
						const bool hit = dx * dx + dy * dy < core2 && scene.blocked(scene.receiver(x, y), origin);
						shadow[row * pitch_core + x - left] = hit ? 255 : 0;
					}
				});
				for (int y = y0; y <= y1; ++y) {
					for (int x = x0; x <= x1; ++x) {
						const int dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
						if (d2 >= r2) {
							continue;
						}
						const int blocked = d2 < core2
								? scene.filtered(shadow.data(), pitch_core, x, y, left, top, right, bottom) : 0;
						int flux = close * attenuate(d2, core2, 365) * (256 - blocked) / 65536;
						if (wide) {
							const int u = (x - sx) & 3, v = (y - sy) & 3;
							const auto* p = spill.data() + (y - sy) / 4 * cols + (x - sx) / 4;
							const int a = p[0] * (4 - u) + p[1] * u;
							const int b = p[cols] * (4 - u) + p[cols + 1] * u;
							flux += wide * (a * (4 - v) + b * v) / 4096;
						}
						const int halo = std::max(0, 144 - d2);
						const int glow = strength * halo * halo / 110000;
						const bool roof = first[y * pitch + x].height() == 2;
						add(x, y, roof ? flux / 6 : flux, glow * (256 - blocked) / 256, dx, dy);
					}
				}
				continue;
			}
			// The head of a wall torch projects up and left over its own
			// masonry. Find the room-facing edge along the two map axes.
			auto opening = [&](int dx, int dy) {
				for (int d = 5; d <= 24; ++d) {
					const int x = cx + dx * d, y = cy + dy * d;
					const int material = elevation(x, y) & ~3;
					if (material != Hd_cell::wall && material != Hd_cell::sconce) {
						return d;
					}
				}
				return 25;
			};
			const int east = mounted ? opening(1, 0) : 0;
			const int south = mounted ? opening(0, 1) : 0;
			const int face = std::min(east, south);
			const int r2 = radius * radius;
			// Always traverse from zero (the world source), including any
			// intervening offscreen walls. Only write to onscreen receivers.
			const int xmin = std::clamp(-cx, -radius, 0), xmax = std::clamp(width - 1 - cx, 0, radius);
			const int ymin = std::clamp(-cy, -radius, 0), ymax = std::clamp(height - 1 - cy, 0, radius);
			const int size = 2 * radius + 1;
			rays.resize(size * size);
			auto* center = rays.data() + size * radius + radius;
			// Traverse outwards from the source. Each cell receives a blend of
			// the two nearest incoming rays. The wall face receives light and
			// reduces transmission *behind* it. Gaps transmit normally.
			for (int j = 0; j <= ymax - ymin; ++j) {
				const int y = j <= ymax ? j : ymax - j;
				const int ay = std::abs(y), sy = y < 0 ? -size : size;
				for (int i = 0; i <= xmax - xmin; ++i) {
					const int x = i <= xmax ? i : xmax - i;
					const int ax = std::abs(x), sx = x < 0 ? -1 : 1;
					auto* ray = center + size * y + x;
					const int d2 = x * x + y * y;
					if (d2 >= r2) {
						*ray = 0;
						continue;
					}
					int incoming = 256;
					if (ax || ay) {
						const int major = std::max(ax, ay), minor = std::min(ax, ay);
						const int straight = ax >= ay ? sx : sy;
						incoming = ray[-straight];
						if (minor) {
							incoming += (ray[-sx - sy] - incoming) * minor / major;
						}
					}
					const int px = cx + x, py = cy + y;
					const auto hit = elevation(px, py);
					const bool roof = (hit & 3) == 2;
					const bool wall = (hit & ~3) == Hd_cell::wall;
					const int depth = east < south ? x : y;
					const bool front = mounted && face < 25 && depth >= -4 && depth < face;
					*ray = roof ? 0 : wall && !front && d2 > 4 ? incoming * 3 / 5 : incoming;
					if (!incoming || !inside(px, py)) {
						continue;
					}
					const int flux = (close * attenuate(d2, core2, 365) + wide * attenuate(d2, r2, 204)) * incoming / 65536;
					const int halo = std::max(0, 144 - d2);
					const int glow = strength * halo * halo / 110000;
					add(px, py, roof ? flux / 6 : flux, glow * incoming / 256, x, y);
				}
			}
		}
	}
};
#endif
