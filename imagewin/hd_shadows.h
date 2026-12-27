// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_SHADOWS_H
#define EXULT_HD_SHADOWS_H

#include "hd.h"
#include "hd_rows.h"

#include <cmath>
#include <cstring>

// One logical pixel across, half a lift high. Each column records all
// occupied intervals, so rays can pass both over a sill and under a lintel.
// World coordinates are local to the camera. In Exult a point (X,Y,Z)
// projects to (X-Z,Y-Z), with eight pixels per tile and four per lift.
class Hd_shadows {
public:
	struct Point {
		int x, y, z;
	};

private:
	static constexpr int ceiling = 128;
	int width = 0, height = 0, pad = 0, pitch = 0, peak = 0;
	std::vector<std::uint64_t> columns;
	std::vector<unsigned char> depth;
	// The same projection can hit a top, a vertical face or an actor.
	// A face must not count the mass behind it as ambient occlusion.
	enum Face : unsigned char { horizontal = 0, east = 1, south = 2, unshaded = 4 };
	std::vector<unsigned char> faces;
	mutable std::vector<unsigned char> ambient;
	Point daylight{};
	struct Sky_mask {
		Point direction{};
		std::vector<unsigned char> shade;
	};
	mutable std::array<Sky_mask, 2> moon_masks;

	void changed() {
		for (auto& mask : moon_masks) mask.direction = {};
		ambient.clear();
	}

	bool inside(int x, int y) const {
		return x >= -pad && y >= -pad && x < width + pad + ceiling && y < height + pad + ceiling;
	}

	int index(int x, int y) const {
		return (y + pad) * pitch + x + pad;
	}

public:
	void clear() {
		changed();
		width = height = peak = 0;
		daylight = {};
	}

	void begin(int w, int h, int margin, int minutes = -1) {
		clear();
		width = w;
		height = h;
		pad = margin;
		pitch = w + 2 * pad + ceiling;
		columns.assign(size_t(pitch) * (h + 2 * pad + ceiling), 0);
		depth.assign(size_t(w) * h, 0);
		faces.assign(depth.size(), horizontal);
		if (minutes >= 0) {
			daylight = sun_direction(minutes, 0);
		}
	}

	// Lower the ray elevation near the horizon without increasing its
	// horizontal reach past the mapped fringe. Cutaways stay unlit.
	static Point sun_direction(double minutes, int low) {
		const double phase = std::clamp((minutes - 720) / 360., -1., 1.) * 1.5707963267948966;
		return {int(std::round(-73 * std::sin(phase))), -29, 52 - 25 * low / 256};
	}
	void update_sun(double minutes, int low) {
		if (daylight.z && minutes >= 0) daylight = sun_direction(minutes, low);
	}

	bool active() const { return width > 0; }
	bool outdoors() const { return daylight.z != 0; }
	bool sunlit() const { return outdoors() && peak; }

	// Trace the sun ray through a raised receiver back to ground level.
	// Two points on the same ray must see the same part of a cloud.
	Point cloud_offset(int z) const {
		if (!daylight.z) return {z, z, z};
		return {z - z * daylight.x / daylight.z, z - z * daylight.y / daylight.z, z};
	}
	int highest() const { return peak; }

	bool covered(int x, int y) const {
		return active() && inside(x, y) && (columns[index(x, y)] >> 4) != 0;
	}

	// The autumn tree's one-tile footprint describes its trunk. Its wide
	// crown sits above the branches. Use the painted leaf coverage for
	// the overhead layer so a lamp can shine beneath the tree.
	void crown(int ax, int ay, int base, const Hd_frame& f) {
		changed();
		const int z = base + 32;
		if (z >= ceiling) {
			return;
		}
		peak = std::max(peak, z + 2);
		for (int j = 0; j < f.height; ++j) {
			const int y = ay - f.above + j;
			for (int i = 0; i < f.width && i + j < 88; ++i) {
				const int x = ax - f.left + i;
				if (!f.cells[j * f.width + i].valid || !inside(x + z, y + z)) {
					continue;
				}
				columns[index(x + z, y + z)] |= std::uint64_t(1) << (z >> 1);
				if (x >= 0 && x < width && y >= 0 && y < height) {
					auto& level = depth[y * width + x];
					if (z > level) {
						level = static_cast<unsigned char>(z);
						// This thin leaf layer starts at z, so a ray from
						// its painted surface would hit the crown itself.
						faces[y * width + x] = unshaded;
					}
				}
			}
		}
	}

	// The southeast anchor is inclusive. Carve the volume with the
	// current frame's actual opaque spans, including rotated door leaves.
	// The frontmost intersection of the same view ray is the receiver.
	void add(int ax, int ay, int base, int w, int h, int tall, const Hd_frame& f, bool actor = false) {
		changed();
		if (base < 0 || base >= ceiling || w <= 0 || h <= 0 || f.cells.empty()) {
			return;
		}
		const int x1 = ax + base + 1, y1 = ay + base + 1;
		const int x0 = x1 - w, y0 = y1 - h;
		const int high = std::min(ceiling, base + tall);
		// A raised zero-height platform is a thin surface, not a column
		// of solid rock extending down to the ground.
		const int low = tall ? base : std::max(0, base - 2);
		const int left = ax - f.left, top = ay - f.above;
		const int u0 = std::max({left, x0 - high, -pad});
		const int v0 = std::max({top, y0 - high, -pad});
		const int u1 = std::min({left + f.width, x1 - low, width + pad});
		const int v1 = std::min({top + f.height, y1 - low, height + pad});
		if (u0 >= u1 || v0 >= v1) {
			return;
		}
		peak = std::max(peak, high);
		for (int v = v0; v < v1; ++v) {
			const auto* row = f.cells.data() + (v - top) * f.width;
			for (int u = u0; u < u1; ++u) {
				if (!row[u - left].valid) {
					continue;
				}
				const int near = std::min({high, x1 - u, y1 - v});
				const int far = std::max({low, x0 - u, y0 - v});
				if (near <= far) {
					continue;
				}
				if (u >= 0 && v >= 0 && u < width && v < height) {
					auto& z = depth[v * width + u];
					if (near >= z) {
						z = static_cast<unsigned char>(near);
						faces[v * width + u] = actor ? unshaded : near == high ? horizontal
								: (near == x1 - u ? east : 0) | (near == y1 - v ? south : 0);
					}
				}
				for (int z = far | 1; z < near; z += 2) {
					// Round a human-sized footprint and taper towards the head.
					if (actor && w == 8 && h == 8) {
						const int dx = 2 * (u + z - x0) - 7, dy = 2 * (v + z - y0) - 7;
						if (dx * dx + dy * dy > (high - z <= 4 ? 34 : 64)) {
							continue;
						}
					}
					columns[index(u + z, v + z)] |= std::uint64_t(1) << (z >> 1);
				}
			}
		}
	}

	int surface(int x, int y) const {
		return x >= 0 && y >= 0 && x < width && y < height ? depth[y * width + x] : 0;
	}

	Point receiver(int x, int y) const {
		const int z = surface(x, y);
		return {x + z, y + z, z};
	}

	// Walk a finite segment in 3D. A small bias at each end avoids
	// intersecting the receiving surface or the light's own fixture.
	bool blocked(Point p, Point light) const {
		if (!peak || std::min(p.z, light.z) >= peak) {
			return false;
		}
		const int dx = light.x - p.x, dy = light.y - p.y, dz = light.z - p.z;
		const int steps = (std::max({std::abs(dx), std::abs(dy), std::abs(dz)}) + 1) / 2;
		if (steps < 2) {
			return false;
		}
		const int ix = dx * 256 / steps, iy = dy * 256 / steps, iz = dz * 256 / steps;
		int x = p.x * 256 + 128, y = p.y * 256 + 128, z = p.z * 256;
		for (int i = 1; i < steps; ++i) {
			x += ix;
			y += iy;
			z += iz;
			if (z >= peak * 256 && iz >= 0) {
				break;
			}
			if (static_cast<unsigned int>(z) < ceiling * 256 && inside(x >> 8, y >> 8)
				&& (columns[index(x >> 8, y >> 8)] & (std::uint64_t(1) << (z >> 9)))) {
				return true;
			}
		}
		return false;
	}

	bool sky_shadow(int x, int y, Point direction) const {
		auto p = receiver(x, y);
		++p.z;
		return blocked(p, {p.x + direction.x, p.y + direction.y, p.z + direction.z});
	}

	bool sun_shadow(int x, int y) const { return sky_shadow(x, y, daylight); }

private:
	// Sample a short horizon in eight sectors around the actual world
	// surface. Each column contains two-pixel height intervals. A gap
	// underneath a shelf admits ambient light even at its closest edge.
	int horizon(int x, int y) const {
		const auto p = receiver(x, y);
		const int side = faces[y * width + x];
		const int level = (p.z + 1) / 2;
		if (side == unshaded || level >= ceiling / 2) return 0;
		const int foot = side ? std::max(0, 8 - p.z) * 5 : 0;
		if (p.z >= peak) return foot;
		const auto sample = [&](int u, int v) {
			const int i = p.x + u, j = p.y + v;
			return inside(i, j) ? unsigned((columns[index(i, j)] >> level) & 255) : 0u;
		};
		int sum = 0;
		for (int v = -1; v <= 1; ++v) {
			for (int u = -1; u <= 1; ++u) {
				if ((!u && !v) || ((side & east) && u <= 0) || ((side & south) && v <= 0)) continue;
				const bool diagonal = u && v;
				const auto at = [&](int r) { return sample(u * r, v * r); };
				const unsigned touch = at(1), near = at(2), mid = at(diagonal ? 3 : 4);
				// Only the closest, highest obstruction in each sector
				// contributes. Adjacent wall sections cannot stack to black.
				int loss = (touch & 1) ? ((touch & 12) ? 226 : 158) : (touch & 2) ? 128 : (touch & 12) ? 54 : 0;
				if (loss < 172) loss = std::max(loss, (near & 3) ? ((near & 12) ? 172 : 104) : (near & 12) ? 75 : 0);
				if (loss < 106) loss = std::max(loss, (mid & 12) ? 106 : (mid & 19) ? 52 : 0);
				if (loss < 60) {
					const auto far = at(diagonal ? 5 : 7);
					loss = std::max(loss, (far & 28) ? 56 : (far & 99) ? 23 : 0);
				}
				if (loss < 26 && (at(diagonal ? 8 : 11) & 120)) loss = 26;
				if (loss < 10 && (at(diagonal ? 11 : 15) & 240)) loss = 10;
				sum += loss;
			}
		}
		// Ground under a raised top sees less sky, but a lintel leaves
		// a much softer imprint than a post resting on the ground.
		const unsigned over = sample(0, 0);
		const int shelter = (over & 15) ? 20 : (over & 48) ? 9 : 0;
		return std::min(127, foot + shelter + (sum + 4) / 8);
	}

public:
	// Only geometry changes this mask. Lamp animation, weather and time
	// of day can all reuse it until the next map paint.
	const std::vector<unsigned char>& ambient_occlusion() const {
		if (!ambient.empty() || !active() || !peak) return ambient;
		std::vector<unsigned char> raw(depth.size());
		ambient.resize(raw.size());
		Hd_rows::renderer().run(height, [&](int y) noexcept {
			for (int x = 0; x < width; ++x) {
				raw[y * width + x] = static_cast<unsigned char>(horizon(x, y));
			}
		});
		Hd_rows::renderer().run(height, [&](int y) noexcept {
			for (int x = 0; x < width; ++x) {
				const auto i = y * width + x;
				if (faces[i] == unshaded) {
					ambient[i] = 0;
					continue;
				}
				const int soft = filtered(raw.data(), width, x, y, 0, 0, width - 1, height - 1, 256);
				ambient[i] = static_cast<unsigned char>((3 * soft + raw[i] + 2) / 4);
			}
		});
		return ambient;
	}

	// A stationary map can receive many presentations while water,
	// clouds and lamps animate. Only geometry or direction changes
	// require new rays. Keep weather and phase out of this cache.
	const std::vector<unsigned char>& moon_shadow(bool second, Point direction) const {
		auto& mask = moon_masks[second];
		const auto& prev = mask.direction;
		if (prev.x == direction.x && prev.y == direction.y && prev.z == direction.z) return mask.shade;
		std::vector<unsigned char> blocked_pixels(width * height);
		mask.shade.resize(blocked_pixels.size());
		Hd_rows::renderer().run(height, [&](int y) noexcept {
			for (int x = 0; x < width; ++x)
				blocked_pixels[y * width + x] = sky_shadow(x, y, direction) ? 255 : 0;
		});
		Hd_rows::renderer().run(height, [&](int y) noexcept {
			for (int x = 0; x < width; ++x) {
				mask.shade[y * width + x] = static_cast<unsigned char>(
						filtered(blocked_pixels.data(), width, x, y, 0, 0, width - 1, height - 1, 144));
			}
		});
		mask.direction = direction;
		return mask.shade;
	}

	// Filter each light separately, rejecting samples across a depth step.
	// The low sun widens the penumbra from one to two logical pixels.
	int filtered(const unsigned char* mask, int stride, int x, int y, int x0, int y0, int x1, int y1,
				 int softness = 0) const {
		// Only a boundary needs the depth-aware filter. For a uniform
		// patch every possible weighted average gives the center value.
		if (softness && x >= x0 + 2 && x <= x1 - 2 && y >= y0 + 2 && y <= y1 - 2) {
			const auto* center = mask + (y - y0) * stride + (x - x0);
			const auto c = *center;
			const unsigned char row[] = {c, c, c, c, c};
			int j = -2;
			while (j <= 2 && !std::memcmp(center + j * stride - 2, row, sizeof(row))) ++j;
			if (j > 2) return c;
		}
		const int z = surface(x, y);
		const int radius = softness ? 2 : 1;
		int sum = 0, weight = 0;
		for (int j = std::max(y0, y - radius); j <= std::min(y1, y + radius); ++j) {
			for (int i = std::max(x0, x - radius); i <= std::min(x1, x + radius); ++i) {
				if (std::abs(z - surface(i, j)) <= 2) {
					const int a = 2 - std::abs(i - x), b = 2 - std::abs(j - y);
					const int k = softness ? a * b * (256 - softness) + (a + 1) * (b + 1) * softness : a * b;
					sum += k * mask[(j - y0) * stride + i - x0];
					weight += k;
				}
			}
		}
		return weight ? sum / weight : 0;
	}
};

#endif
