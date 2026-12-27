// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_CAVERN_H
#define EXULT_HD_CAVERN_H

#include "hd_lightmap.h"
#include "hd_magic.h"

// Black Gate cavern shading and local fields. The native palette still selects
// visibility. Only the world image is shaded, after map blacking and
// before the cursor, lettering, conversation and inventory layers.
class Hd_cavern {
public:
	enum Level { outside, dark, candle, single, many };

private:
	using Color = Hd_lighting::Color;
	using Curve = std::array<Color, 256>;
	Curve previous{}, start{};
	int previous_moon = 0, start_moon = 0;
	std::uint64_t change = 0;
	bool known = false, below = false, adapting = false, moving = false;

	// One sample per original pixel. Keep the relief calculation out
	// of the 4x loop and store no additional data in the sprite pack.
	struct Sample {
		int shade = 0, gleam = 0, mist = 0;
		int heat = 0, magic = 0;
		Color tint{};
		std::uint16_t luminous = 0;
	};
	struct Mark {
		int x, y, offset;
		Hd_ink ink;
		std::uint16_t coverage = 0xffff;
	};
	struct Source {
		int x, y, z, radius;
		bool fire;
		Hd_magic::Light light{};
		int clearance = 0;
		std::size_t first = 0, last = 0;
		std::array<Mark, 8> marks{};
		int count = 0;
	};
	std::vector<Sample> field;
	std::vector<Source> sources;
	std::vector<Mark> highlights;
	int width = 0, height = 0, ox = 0, oy = 0, exposure = 0;

	static int shimmer(int x, int y) {
		std::uint32_t a = std::uint32_t(x) * 0x9e3779b1u + std::uint32_t(y) * 0x85ebca77u;
		a = (a ^ (a >> 16)) * 0x7feb352du;
		return int((a ^ (a >> 15)) >> 24);
	}

	// Sample the visible frame itself. A field or gem under another
	// object must not illuminate the wall through the covering sprite.
	bool visible(const Mark& m, const Hd_cell* cells, const Hd_samples* samples, int pitch) const {
		if (m.x < 0 || m.y < 0 || m.x >= width || m.y >= height) return false;
		const int k = m.y * pitch + m.x;
		return cells[k].valid && cells[k].sampled && samples && samples[k].pixels[m.offset] == m.ink;
	}

	bool visible(const Source& s, const Hd_cell* cells, const Hd_samples* samples, int pitch) const {
		if (s.x < 0 || s.y < 0 || s.x >= width || s.y >= height) return true;
		for (int i = 0; i < s.count; ++i) {
			if (visible(s.marks[i], cells, samples, pitch)) return true;
		}
		return false;
	}

	// A fire field can consist of scores of overlapping animated objects.
	// Trace through the same volumes as lamps on a world-aligned lattice.
	// Take the strongest contribution per color so a whole room of fire
	// doesn't saturate to white.
	struct Node {
		int heat = 0, magic = 0, damp = 0, r = 0, g = 0, b = 0;
		bool receiver = false;
	};
	std::vector<Node> grid;
	static constexpr int step = 4;
	int stride = 0, rows = 0;

	void spread(int x, int y, int z, int radius, int power, int Node::*channel, const Hd_shadows& scene,
				unsigned rgb = 0, int extent = 0, int clearance = 0) {
		const int x0 = std::max(0, (x + (ox & 3) - radius) / step);
		const int y0 = std::max(0, (y + (oy & 3) - radius) / step);
		const int x1 = std::min(stride - 1, (x + (ox & 3) + radius) / step);
		const int y1 = std::min(rows - 1, (y + (oy & 3) + radius) / step);
		const Hd_shadows::Point origin{x + z, y + z, z + clearance};
		std::array<Hd_shadows::Point, 5> rays{origin};
		int count = 1;
		if (extent) {
			// A gate spans several tiles. Sample its footprint without
			// moving an emitter through a wall to soften a shadow.
			for (int d : {-extent, extent}) {
				for (auto q : {Hd_shadows::Point{origin.x + d, origin.y, origin.z},
							   Hd_shadows::Point{origin.x, origin.y + d, origin.z}}) {
					if (!scene.blocked(origin, q)) rays[count++] = q;
				}
			}
		}
		const auto row = [&](int index) noexcept {
			const int j = y0 + index;
			for (int i = x0; i <= x1; ++i) {
				auto& node = grid[j * stride + i];
				if (rgb && !node.receiver) continue;
				const int px = i * step - (ox & 3), py = j * step - (oy & 3);
				const int dx = px - x, dy = py - y;
				const int d = dx * dx + dy * dy, radius2 = radius * radius;
				if (d >= radius2) continue;
				const int edge = 256 - 256 * d / radius2;
				int flux = power * edge * edge / (256 * (256 + d * 475 / radius2));
				if (!flux || (!rgb && flux <= node.*channel)) continue;
				if (rgb && node.r >= flux * int(rgb >> 16) / 255 && node.g >= flux * int((rgb >> 8) & 255) / 255
					&& node.b >= flux * int(rgb & 255) / 255) continue;
				auto p = scene.receiver(px, py);
				p.z += rgb ? 3 : 1;
				if (count == 1) {
					if (scene.blocked(p, origin)) continue;
				} else {
					int clear = 0;
					for (int k = 0; k < count; ++k) clear += !scene.blocked(p, rays[k]);
					flux = flux * clear / count;
					if (!flux) continue;
				}
				if (rgb) {
					// Combine overlapping colors without blowing out a row
					// of identical fields. All three share a single shadow ray.
					node.r = std::max(node.r, flux * int(rgb >> 16) / 255);
					node.g = std::max(node.g, flux * int((rgb >> 8) & 255) / 255);
					node.b = std::max(node.b, flux * int(rgb & 255) / 255);
				} else {
					node.*channel = flux;
				}
			}
		};
		// Each worker owns complete rows. Finish one emitter before
		// combining the next so the color maxima never race.
		if (extent && (x1 - x0) * (y1 - y0) >= 800) {
			Hd_rows::renderer().run(y1 - y0 + 1, row);
		} else {
			for (int j = 0; j <= y1 - y0; ++j) row(j);
		}
	}

public:
	// Projection data lasts one map paint. Adaptation spans repaints.
	void begin(int w, int h, int origin_x, int origin_y) {
		width = w;
		height = h;
		ox = origin_x;
		oy = origin_y;
		sources.clear();
		highlights.clear();
		moving = false;
	}

	bool active() const { return adapting || moving; }
	bool transitioning() const { return adapting; }
	bool luminous(int x, int y) const { return field[y * width + x].luminous; }
	bool reflects(int x, int y) const {
		const auto& f = field[y * width + x];
		return f.luminous || (f.tint.r | f.tint.g | f.tint.b);
	}
	bool affects(int x, int y) const {
		const auto& f = field[y * width + x];
		return reflects(x, y) || (f.shade | f.gleam | f.mist | f.heat | f.magic);
	}

	static bool source(int id, int frame, bool underground = true) {
		return id == 895 || (underground && id == 1010) || Hd_magic::world(id, frame);
	}

	void object(int ax, int ay, int base, int id, const Hd_frame& art, Hd_magic::Light light = {}, int height_hint = 0) {
		if (!width || art.samples.empty() || art.samples.size() != art.cells.size()) return;
		const int left = ax - art.left, top = ay - art.above;
		const bool fire = !light && id == 895;
		const int radius = light ? light.radius : fire ? 96 : 23;
		const int x = left + art.width / 2, y = top + art.height / 2;
		if (x <= -radius || y <= -radius || x >= width + radius || y >= height + radius) return;
		const int rise = light.kind == Hd_magic::burst ? std::clamp(art.height / 4, 6, 22)
						 : light.kind == Hd_magic::gate ? 12 : light.kind == Hd_magic::weapon ? 8
						 : std::clamp(art.height / 3, 3, 12);
		Source s{x, y, base + rise, radius, fire, light};
		// A solid barrier or artifact must emit from its top surface
		// rather than from inside its own obstruction volume.
		if (light) s.clearance = std::max(0, height_hint + 4 - rise);
		s.first = highlights.size();
		int bottom = -1, sum = 0, hits = 0;
		// Keep one opaque subpixel per cell for the emission mask and
		// eight distributed samples for the light. No frame pointers survive.
		for (int i = 0; i < 8; ++i) {
			const int before = s.count;
			const auto last = art.cells.size() * (i + 1) / 8;
			for (auto j = art.cells.size() * i / 8; j < last; ++j) {
				if (!art.cells[j].valid) continue;
				const auto& p = art.samples[j].pixels;
				const auto it = std::find_if(p.begin(), p.end(), [](Hd_ink ink) { return ink > 255; });
				if (it == p.end()) continue;
				Mark m{left + int(j) % art.width, top + int(j) / art.width, int(it - p.begin()), *it};
				// Lightning occupies a mostly empty screen-sized frame.
				// Light its impact point, not the center of the canvas.
				if (light.kind == Hd_magic::strike) {
					if (bottom != m.y) {
						bottom = m.y;
						sum = hits = 0;
					}
					sum += m.x;
					++hits;
				}
				if (before == s.count) s.marks[s.count++] = m;
				if (m.x < 0 || m.y < 0 || m.x >= width || m.y >= height) continue;
				if (light) {
					// Mask the HD silhouette. A spark in one corner must
					// not make the entire floor pixel underneath self-lit.
					m.coverage = 0;
					for (int v = 0; v < 4; ++v) {
						for (int u = 0; u < 4; ++u) {
							const auto* a = &p[16 * v + 2 * u];
							if ((a[0] > 255) + (a[1] > 255) + (a[8] > 255) + (a[9] > 255) >= 2)
								m.coverage |= 1u << (4 * v + u);
						}
					}
				}
				if (m.coverage) highlights.push_back(m);
			}
		}
		if (hits) {
			s.x = sum / hits;
			s.y = bottom;
		}
		s.last = highlights.size();
		if (s.count) sources.push_back(s);
	}

	// Interpolate the palette response, never the previous screen image.
	// This keeps moving sprites sharp and blacked-out tiles completely hidden.
	void grade(Hd_lighting& light, Level level, int peak, std::uint64_t ticks, bool normal) {
		moving = false;
		if (!normal || !peak || light.monochrome) {
			known = adapting = false;
			return;
		}
		const bool underground = level != outside;
		if (underground) {
			struct Ramp { int r, g, b, grey, peak; };
			static constexpr Ramp levels[] = {
				{57, 83, 116, 87, 198}, {76, 93, 120, 71, 218},
				{91, 106, 133, 60, 226}, {117, 128, 150, 49, 234}
			};
			const auto& r = levels[level - 1];
			exposure = std::min(256, peak * 256 / r.peak);
			for (int i = 0; i < 256; ++i) {
				// Preserve the deepest crevices and pick up pale mineral edges.
				const int value = i * (222 + i / 4) * exposure / 65536;
				auto channel = [=](int gain) { return static_cast<unsigned char>((value * gain + 128) / 256); };
				light.curve[i] = {channel(r.r), channel(r.g), channel(r.b)};
			}
			light.moonlight = r.grey;
		} else {
			exposure = std::min(256, peak * 256 / 190);
		}
		if (known && underground != below && peak >= 180) {
			start = previous;
			start_moon = previous_moon;
			change = ticks;
			adapting = true;
		}
		if (peak < 180) adapting = false;
		known = true;
		below = underground;
		if (adapting) {
			const auto elapsed = ticks - change;
			const unsigned duration = below ? 800 : 560;
			adapting = elapsed < duration;
			if (adapting) {
				const int t = int(elapsed * 256 / duration);
				const int mix = t * t * (768 - 2 * t) / 65536;
				auto fade = [=](int a, int b) { return static_cast<unsigned char>((a * (256 - mix) + b * mix + 128) / 256); };
				for (int i = 0; i < 256; ++i) {
					const Color a = start[i], b = light.curve[i];
					light.curve[i] = {fade(a.r, b.r), fade(a.g, b.g), fade(a.b, b.b)};
				}
				light.moonlight = fade(start_moon, light.moonlight);
			}
		}
		previous = light.curve;
		previous_moon = light.moonlight;
	}

	bool prepare(const Hd_cell* cells, const Hd_samples* samples, int pitch, int w, int h, const Hd_shadows& scene,
				 const Hd_lightmap& lights, std::uint64_t ticks, bool flames = false, int exterior_power = 256) {
		if ((!below && sources.empty()) || !known || width != w || height != h || w <= 0 || h <= 0 || !scene.active()) return false;
		moving = flames;
		field.assign(size_t(w) * h, {});
		stride = (w + 6) / step + 1;
		rows = (h + 6) / step + 1;
		grid.assign(size_t(stride) * rows, {});
		const double time = double(ticks % 628319) * .001;
		bool colored = false;
		for (const auto& s : sources) {
			if (!visible(s, cells, samples, pitch)) continue;
			for (auto index = s.first; index < s.last; ++index) {
				const auto& m = highlights[index];
				if (visible(m, cells, samples, pitch)) field[m.y * w + m.x].luminous |= m.coverage;
			}
			if (s.light) {
				if (!colored) {
					// Mark the four corners of each visible grid square.
					// Skip rays into the void and the blacked-out cutaway.
					for (int y = 0; y < h; ++y) {
						auto* line = grid.data() + (y + (oy & 3)) / step * stride;
						for (int x = 0; x < w; ++x) {
							if (!cells[y * pitch + x].valid) continue;
							const int i = (x + (ox & 3)) / step;
							line[i].receiver = line[i + 1].receiver = true;
							line[i + stride].receiver = line[i + stride + 1].receiver = true;
						}
					}
				}
				const auto& l = s.light;
				int power = l.power;
				if (l.kind == Hd_magic::gate || l.kind == Hd_magic::pulse || l.kind == Hd_magic::barrier) {
					const double phase = time * 2.45 + shimmer(ox + s.x, oy + s.y);
					power += int(power * (.072 * std::sin(phase) + .026 * std::sin(2 * phase)));
					moving = true;
				}
				// A blast remains visible in sunlight. The quieter glows
				// are strongest by night and in the depths of a dungeon.
				const int floor = l.kind == Hd_magic::burst || l.kind == Hd_magic::strike ? 96 : 12;
				if (!below) power = power * (floor + (256 - floor) * exterior_power / 256) / 256;
				// The energy field encloses a three-tile square. Its
				// edges can light the floor right next to the barrier.
				const int extent = l.kind == Hd_magic::barrier ? 12 : l.kind == Hd_magic::gate ? 8
								   : l.kind == Hd_magic::burst ? s.radius / 10 : 0;
				spread(s.x, s.y, s.z, s.radius, power, nullptr, scene, l.rgb, extent, s.clearance);
				colored = true;
				continue;
			}
			const double phase = time * (s.fire ? 6.2 : 2.1) + shimmer(ox + s.x, oy + s.y);
			const int power = 192 + int(26 * std::sin(phase) + 10 * std::sin(2.3 * phase));
			spread(s.x, s.y, s.z, s.radius, below ? power : power * exterior_power / 256,
				   s.fire ? &Node::heat : &Node::magic, scene);
			moving = true;
		}
		// Wetness follows the actual pool, including the edges revealed
		// when actors move. Sample sparsely to bound the work on large lakes.
		for (int y = (-oy) & 7; below && y < h; y += 8) {
			for (int x = (-ox) & 7; x < w; x += 8) {
				const auto& c = cells[y * pitch + x];
				if (c.valid && (c.material() == Hd_cell::basin || c.material() == Hd_cell::water)) {
					// Mist spills over a raised basin's lip. A source at
					// ground level would be buried inside its masonry.
					spread(x, y, scene.surface(x, y) + 7, 58, 240, &Node::damp, scene);
					moving = true;
				}
			}
		}
		Hd_rows::renderer().run(h, [&](int y) noexcept {
			for (int x = 0; x < w; ++x) {
				const auto& cell = cells[y * pitch + x];
				if (!cell.valid || cell.glow) continue;
				auto& out = field[y * w + x];
				const int a = ox + x, b = oy + y;
				const int u = a & 3, v = b & 3;
				const Node* p = grid.data() + ((y + (oy & 3)) / step) * stride + (x + (ox & 3)) / step;
				const auto sample = [&](int Node::*channel) {
					const int top = p[0].*channel * (4 - u) + p[1].*channel * u;
					const int base = p[stride].*channel * (4 - u) + p[stride + 1].*channel * u;
					return (top * (4 - v) + base * v + 8) / 16;
				};
				out.heat = sample(&Node::heat) * exposure / 256;
				if (colored) {
					const auto tint = [&](int Node::*channel) {
						const int flux = sample(channel) * exposure / 256;
						return static_cast<unsigned char>(flux * 320 / (flux + 256));
					};
					out.tint = {tint(&Node::r), tint(&Node::g), tint(&Node::b)};
				}
				if (!below) continue;
				out.magic = sample(&Node::magic) * exposure / 256;
				const int wet = sample(&Node::damp) * exposure / 256;
				const int z = scene.surface(x, y);
				const int direct = lights.incident(x, y);
				// A cutaway is not a flat blue floor. Occlude the base of
				// ledges and darken recesses without shading the actor above.
				const auto high = [&](int i, int j) {
					if (i < 0 || i >= w || j < 0 || j >= h) return 0;
					return !cells[j * pitch + i].valid ? 10 : std::clamp(scene.surface(i, j) - z, 0, 10);
				};
				const int recess = high(x - 4, y) + high(x + 4, y) + high(x, y - 4) + high(x, y + 4)
								 + high(x - 8, y - 8) + high(x + 8, y + 8);
				out.shade = recess * (256 - std::min(220, direct + out.heat + out.magic)) / 256;
				const bool floor = z <= 2 && !cell.height();
				const int grain = shimmer(a, b);
				const int light = std::min(255, direct + out.heat / 2);
				if (light && (floor || z > 2 || cell.material() == Hd_cell::wall)) {
					// Narrow highlights pick up existing ridges in the art.
					// Light falloff and occlusion come from the flame's 3D rays.
					out.gleam = light * (24 + wet / 3 + std::max(0, grain - 191)) / 256;
				}
				if (wet && (floor || cell.material() == Hd_cell::basin)) {
					const double wisp = std::sin(a * .075 + b * .09 - .7 * time)
							+ std::sin(b * .25 + .047 * a + .5 * time) + .55 * std::sin(b * .42 - a * .11 - time);
					out.mist = wet * std::clamp(26 + int(18 * wisp), 0, 62) / 256;
					out.magic += wet / 4;
				}
			}
		});
		return true;
	}

	Color apply(int x, int y, int u, int v, Color c, Color pigment = {}) const {
		const auto& f = field[y * width + x];
		if (f.luminous & (1u << (4 * v + u))) {
			const auto emit = [&](int color, int paint) {
				return static_cast<unsigned char>(std::max(color, paint * exposure / 256));
			};
			return {emit(c.r, pigment.r), emit(c.g, pigment.g), emit(c.b, pigment.b)};
		}
		if (!(c.r || c.g || c.b)) return c;
		// Reflections break along the grain of the stone. The grain
		// stays registered to the map during a scroll or a zoom.
		const int bright = std::max({c.r, c.g, c.b});
		int glint = 0;
		if (f.gleam) {
			const int grain = shimmer((ox + x) * 4 + u, (oy + y) * 4 + v);
			glint = f.gleam * std::max(0, bright + grain / 3 - 102) / 256;
		}
		const int heat = f.heat * (54 + bright) / 256;
		const int magic = f.magic * (42 + bright) / 256;
		const auto channel = [&](int value, int warm, int cool, int mist, int tint, int paint) {
			const int color = value * (256 - f.shade) / 256;
			// Recover the material's own color under a colored light.
			// The pigment term keeps folds, mortar lines and armor readable.
			const int boost = ((heat + glint) * warm + magic * cool + tint * (41 + paint + bright / 2)) / 256;
			const int lit = color + (255 - color) * std::min(255, boost) / 256;
			return static_cast<unsigned char>((lit * (256 - f.mist) + mist * f.mist + 128) / 256);
		};
		return {channel(c.r, 332, 69, 112, f.tint.r, pigment.r), channel(c.g, 120, 189, 147, f.tint.g, pigment.g),
				channel(c.b, 25, 338, 171, f.tint.b, pigment.b)};
	}
};

inline Hd_cavern hd_cavern;
#endif
