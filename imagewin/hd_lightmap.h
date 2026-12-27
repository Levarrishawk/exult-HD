// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_LIGHTMAP_H
#define EXULT_HD_LIGHTMAP_H
#include "hd.h"
#include "hd_atmosphere.h"
#include "hd_clouds.h"
#include "hd_interior.h"
#include "hd_rain.h"

// Blend world emitters with the final painted surfaces. Contact shadows
// remain local to the visible layer, including restored or clipped sprites.
class Hd_lightmap {
	struct Light {
		int shade = 0, warm = 0, direct = 0, ambient = 0;
		// Pack the two losses to shadow into 16-bit lanes. The
		// largest bilinear intermediate is 16 * 86 in either lane.
		int moons = 0;
		bool active() const { return shade || warm || direct || moons || ambient; }
	};
	std::vector<Light> field;
	int stride;
	int cool_shadow = 0;
	int trammel = 0, felucca = 0;
	Hd_moonlight::Gains inverse{};
	const Hd_clouds* clouds;

	void cast_moon(const Hd_moonlight::Disc& disc, int shift, const Hd_shadows& scene,
				   const Hd_cell* first, int pitch, int w, int h) {
		if (!disc.power) return;
		const Hd_shadows::Point direction{disc.x, disc.y, disc.z};
		const auto* mask = scene.highest() ? scene.moon_shadow(shift != 0, direction).data() : nullptr;
		Hd_rows::renderer().run(h, [&](int y) noexcept {
			for (int x = 0; x < w; ++x) {
				const auto& c = first[y * pitch + x];
				if (!c.valid) continue;
				const int shadow = c.glow ? 255 : mask ? mask[y * w + x] : 0;
				const int cover = std::min(256, cloud(x, y) * 5 / 4);
				const int power = (disc.power * (256 - cover) * (255 - shadow) + 32640) / 65280;
				field[y * stride + x].moons |= (disc.power - power) << shift;
			}
		});
	}

public:
	Hd_lightmap(const Hd_cell* first, int pitch, int width, int height, const Hd_lighting& lighting,
				Hd_atmosphere* sky = nullptr, std::uint64_t ticks = 0, const Hd_world_lights* view = nullptr,
				Hd_rain* rain = nullptr, const Hd_clouds* weather = nullptr, const Hd_interior* interior = nullptr,
				bool contact = false)
			: field((width + 1) * (height + 1)), stride(width + 1), clouds(weather) {
		if (width <= 0 || height <= 0) {
			return;
		}
		if (sky) {
			sky->project(view, first, pitch, width, height);
		}
		const auto white = lighting.curve[239];
		const auto* scene = contact && sky && sky->enabled() && view && view->matches(width, height)
									&& view->geometry.active() ? &view->geometry : nullptr;
		const auto* occlusion = scene && scene->highest() ? scene->ambient_occlusion().data() : nullptr;
		// BG's blue night palette separates the gray ramp channels. Their
		// difference also tends to zero during fades and in monochrome.
		const int night = lighting.monochrome ? 0 : std::clamp(int(white.b) - white.r, 0, 150);
		for (int y = 0; y < height; ++y) {
			for (int x = 0; x < width; ++x) {
				const auto& cell = first[y * pitch + x];
				const auto covers = [&](int dx, int dy) {
					const int i = std::clamp(x + dx, 0, width - 1);
					const int j = std::clamp(y + dy, 0, height - 1);
					return first[j * pitch + i].height() > cell.height();
				};
				auto& here = field[y * stride + x];
				if (scene && cell.valid && cell.height() < 2 && !cell.glow && !cell.light_source()
					&& cell.material() != Hd_cell::water && cell.material() != Hd_cell::basin
					&& cell.material() < Hd_cell::evergreen) {
					int loss = occlusion ? occlusion[y * width + x] : 0;
					// A sprite extending beyond its collision volume can
					// cover the floor and its shadow (e.g. a cliff face).
					if (cell.height() == 1 && !scene->surface(x, y)) loss = 0;
					// Low props with no collision height have no volume.
					// Keep a short contact under their painted lower edge,
					// but avoid tracing the outlines of foliage or heads.
					if (cell.height() == 0 && !scene->surface(x, y) && x && y) {
						const auto base = [&](int i, int j) {
							const auto& c = first[j * pitch + i];
							return c.valid && c.height() == 1 && c.material() < Hd_cell::reeds
								   && !c.glow && !scene->surface(i, j);
						};
						const int edge = base(x - 1, y) + base(x, y - 1) + base(x - 1, y - 1);
						const int fringe = x >= 2 && y >= 2 && base(x - 2, y - 2);
						loss = std::max(loss, edge * 17 + fringe * 13);
					}
					here.ambient = loss;
				} else if (!scene && cell.valid && cell.height() < 2) {
					const int contact = covers(-1, 0) + covers(1, 0) + covers(0, 1) + covers(0, -1);
					const int overhang = covers(-1, -1) + covers(-1, -2) + covers(0, -2)
									 + covers(-2, 0) + covers(-2, -1) + covers(1, -2);
					here.shade = std::min(103, 27 * contact + 10 * overhang);
					if (sky && sky->enabled()) {
						const int canopy = covers(-2,-3) + covers(-3,-2) + covers(-2,-4) + covers(-4,-2)
										+ covers(-3,-4) + covers(-4,-3);
						here.shade = std::min(115, here.shade * 3 / 4 + canopy * (2 + sky->sun() / 60));
					}
				}
				if (sky && cell.light_source()) {
					if (cell.valid && cell.glow) {
						sky->gather(x, y, cell);
						here.warm = sky->emission(cell.glow);
					}
					continue;
				}
				if (!night || !cell.glow) {
					continue;
				}
				// Pool the warm light over neighboring materials. Bound
				// accumulation so adjacent panes behave as one light.
				const int power = night * cell.glow;
				here.warm = std::min(216, here.warm + power / 235);
				for (int j = std::max(-11, -y); j <= std::min(11, height - y - 1); ++j) {
					for (int i = std::max(-11, -x); i <= std::min(11, width - x - 1); ++i) {
						const int falloff = 121 - i * i - j * j;
						if (falloff <= 0) {
							continue;
						}
						auto& target = field[(y + j) * stride + x + i].warm;
						target = std::min(216, target + ((power * falloff * falloff) >> 26));
					}
				}
			}
		}
		if (sky) {
			const auto& moons = sky->moons();
			if (moons.direct() && view && view->matches(width, height) && view->geometry.outdoors()) {
				trammel = moons.trammel.power;
				felucca = moons.felucca.power;
				const auto clear = Hd_moonlight::gains(trammel, felucca);
				inverse = {65536 / (1024 + clear.r), 65536 / (1024 + clear.g), 65536 / (1024 + clear.b)};
				cast_moon(moons.trammel, 0, view->geometry, first, pitch, width, height);
				cast_moon(moons.felucca, 16, view->geometry, first, pitch, width, height);
			}
			const int direct_sun = sky->sun();
			if (direct_sun > 0 && view && view->matches(width, height) && view->geometry.sunlit()) {
				const auto& scene = view->geometry;
				std::vector<unsigned char> shade(width * height);
				const int low = sky->low_sun();
				cool_shadow = std::min(low, std::max(sky->twilight(), sky->afterglow()));
				Hd_rows::renderer().run(height, [&](int y) noexcept {
					for (int x = 0; x < width; ++x) {
						shade[y * width + x] = scene.sun_shadow(x, y) ? 255 : 0;
					}
				});
				Hd_rows::renderer().run(height, [&](int y) noexcept {
					for (int x = 0; x < width; ++x) {
						auto& here = field[y * stride + x];
						const int amount = scene.filtered(shade.data(), width, x, y, 0, 0, width - 1, height - 1, low);
						// Only the direct sun casts this shadow. Contact and
						// torch shadows persist under a diffuse sky.
						const int sun = direct_sun * (256 - cloud(x, y) * 3 / 4) / 256;
						here.shade += (256 - here.shade) * sun * amount / (256 * 256 * 4);
					}
				});
			}
			sky->illuminate(first, pitch, width, height, ticks, [&](int x, int y, int direct, int glow, int dx, int dy) {
				if (interior) {
					// Daytime emitters have more visible contrast under a roof.
					const int shade = interior->shade(x, y);
					direct += direct * shade / 56;
					glow += glow * shade / 56;
				}
				if (rain) {
					rain->reflect(x, y, dx, dy, direct);
				}
				auto& cell = field[y * stride + x];
				cell.direct += direct;
				cell.warm = std::min(190, cell.warm + glow);
			});
			// Compress the sum once so overlapping flames keep their
			// gradients, independent of the order of the emitters.
			for (auto& cell : field) {
				if (cell.direct > 276) {
					const int excess = cell.direct - 276;
					cell.direct = 276 + 74 * excess / (74 + excess);
				}
			}
		}
		// Clamp the last column after the final light contributions.
		for (int y = 0; y < height; ++y) {
			field[y * stride + width] = field[y * stride + width - 1];
		}
		std::copy_n(field.data() + (height - 1) * stride, stride, field.data() + height * stride);
	}

	bool active(int x, int y) const {
		const auto* p = &field[y * stride + x];
		return p->active() || p[1].active() || p[stride].active() || p[stride + 1].active();
	}

	bool direct(int x, int y) const {
		const auto* p = &field[y * stride + x];
		return p->direct || p[1].direct || p[stride].direct || p[stride + 1].direct;
	}

	int incident(int x, int y) const { return field[y * stride + x].direct; }
	int shade(int x, int y) const {
		const auto& light = field[y * stride + x];
		return light.shade + (256 - light.shade) * light.ambient / 256;
	}
	int moonlight(int x, int y) const {
		const int pair = field[y * stride + x].moons;
		return trammel + felucca - (pair & 255) - (pair >> 16);
	}
	int cloud(int x, int y) const { return clouds ? clouds->at(x, y) : 0; }

	Hd_lighting::Color apply(int x, int y, int u, int v, Hd_lighting::Color color, Hd_lighting::Color paint = {}) const {
		const auto* p = &field[y * stride + x];
		const auto interpolate = [&](int Light::*member) {
			const int top = p[0].*member * (4 - u) + p[1].*member * u;
			const int bottom = p[stride].*member * (4 - u) + p[stride + 1].*member * u;
			return (top * (4 - v) + bottom * v + 8) / 16;
		};
		const int brightness = 256 - interpolate(&Light::shade);
		// In shade, keep the cooler contribution from the open sky.
		// The glow of a local emitter is added after this split.
		const int shift = (256 - brightness) * cool_shadow / 256;
		int red = brightness - shift / 2, green = brightness, blue = brightness + shift * 3 / 4;
		const int glow = interpolate(&Light::warm);
		const int incident = interpolate(&Light::direct);
		if (trammel || felucca) {
			// The ambient ramp already includes both moons. Remove only
			// the missing light before adding the local fire or lamplight.
			const int pair = interpolate(&Light::moons);
			const int local = std::min(256, incident);
			const auto loss = [local](int total, int shadow) { return shadow + (total - shadow) * local / 256; };
			const auto dim = Hd_moonlight::gains(loss(trammel, pair & 255), loss(felucca, (pair + 2048) >> 16));
			color.r -= (color.r * dim.r * inverse.r + 32768) >> 16;
			color.g -= (color.g * dim.g * inverse.g + 32768) >> 16;
			color.b -= (color.b * dim.b * inverse.b + 32768) >> 16;
		}
		if (p->ambient) {
			// Occlude diffuse sky and room light only. Preserve the energy
			// of direct firelight, which already has its own shadow rays.
			const int amount = (p->ambient + interpolate(&Light::ambient) + 1) / 2;
			color.r = (color.r * (256 - amount) + 128) >> 8;
			color.g = (color.g * (256 - amount) + 128) >> 8;
			color.b = (color.b * (256 - amount) + 128) >> 8;
		}
		if (incident) {
			// Diffuse reflection uses each surface's original RGB. The small
			// additive component is reserved for the flame and its soft halo.
			const auto lit = [&](int ambient, int pigment, int gain, int emission, int level) {
				const int diffuse = (pigment * gain + 128) / 256;
				const int mixed = ambient * (256 - incident / 2) + incident * diffuse;
				return static_cast<unsigned char>(std::min(255, (mixed * level / 256 + glow * emission + 128) / 256));
			};
			return {lit(color.r, paint.r, 283, 221, red), lit(color.g, paint.g, 175, 135, green),
					lit(color.b, paint.b, 71, 45, blue)};
		}
		const auto channel = [&](int c, int strength, int level) {
			return static_cast<unsigned char>(std::min(255, (c * level + glow * strength + 128) / 256));
		};
		return {channel(color.r, 204, red), channel(color.g, 72, green), channel(color.b, 14, blue)};
	}
};
#endif
