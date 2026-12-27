// SPDX-License-Identifier: GPL-2.0-or-later
// Native indexed detail for the 4x world renderer.
#ifndef EXULT_HD_H
#define EXULT_HD_H

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <vector>

using Hd_ink = std::uint32_t;

// Keep the subpixels of one logical pixel together. Copying the values makes
// scrolls, mouse saves and chunk eviction independent of the source lifetime.
struct Hd_cell {
	static constexpr int scale = 4;
	std::array<unsigned char, scale * scale> pixels{};
	bool valid = false;
	bool sampled = false;
	// Screen-space occlusion and emission for the visible material only.
	// The low two bits hold the contact height. Upper bits identify a
	// light or blocker without growing the resident sprite cache.
	enum Material : unsigned char {
		ordinary = 0, wall = 4, lamp = 8, candle = 12, torch = 16, hearth = 20, sconce = 24,
		water = 28, bank = 32, basin = 36, glacier = 40,
		meadow = 44, flowers = 48, tuft = 52, reeds = 56, evergreen = 60, leaves = 64, autumn = 68, silverleaf = 72
	};
	int height() const { return elevation & 3; }
	Material material() const { return static_cast<Material>(elevation & ~3); }
	bool light_source() const { return material() >= lamp && material() <= sconce; }
	unsigned char elevation = 0;
	unsigned char glow = 0;

	// An optional pack-wide daylight ramp for indexed artwork. A mask lets
	// two layers use the same slot differently, even within one cell.
	inline static std::array<Hd_ink, 256> ramp{};
	std::uint16_t tinted = 0;

	Hd_ink ink(int pos) const {
		const auto index = pixels[pos];
		return (tinted & (1u << pos)) ? ramp[index] : index;
	}

	void transform(const unsigned char* table) {
		if (valid) {
			for (int i = 0; i < scale * scale; ++i) {
				auto& pixel = pixels[i];
				if (table[pixel] != pixel) {
					tinted &= ~(1u << i);
					pixel = table[pixel];
				}
			}
		}
	}
};

// Low byte is the original palette slot. The high bytes optionally carry
// daylight RGB. Pure black uses the engine's own black slot.

constexpr Hd_ink hd_color(unsigned char index, unsigned char r, unsigned char g, unsigned char b) {
	const Hd_ink color = (Hd_ink(r) << 24) | (Hd_ink(g) << 16) | (Hd_ink(b) << 8);
	return index == 255 ? 255 : color ? color | index : 0;
}

// Reconstruct the live channel response from BG's gray ramp. This lets
// full-color strokes follow torchlight, fades and tint changes at display
// time, without baking one particular time of day into the artwork.
struct Hd_lighting {
	struct Color {
		unsigned char r, g, b;
	};
	std::array<Color, 256> curve;
	bool monochrome;
	int moonlight;

	template <class Entry>
	explicit Hd_lighting(const Entry* palette) {
		constexpr int level[]{0, 8, 24, 36, 53, 69, 81, 97, 109, 125, 142, 158, 174, 190, 206, 223, 239, 255};
		constexpr int slot[]{0, 133, 132, 131, 130, 129, 128, 127, 126, 125, 124, 123, 122, 121, 120, 119, 118, 15};
		for (int i = 1; i < 18; ++i) {
			const int step = level[i] - level[i - 1];
			const auto& a = palette[slot[i - 1]];
			const auto& b = palette[slot[i]];
			for (int k = 0; k <= step; ++k) {
				const auto interpolate = [k, step](int lo, int hi) {
					return static_cast<unsigned char>((lo * (step - k) + hi * k + step / 2) / step);
				};
				curve[level[i - 1] + k] = {interpolate(a.r, b.r), interpolate(a.g, b.g), interpolate(a.b, b.b)};
			}
		}
		const auto gray = [&](int i) { return palette[i].r == palette[i].g && palette[i].g == palette[i].b; };
		monochrome = gray(22) && gray(5);
		moonlight = std::clamp(int(curve[239].b) - curve[239].r - 30, 0, 132);
	}

	template <class Entry>
	Color resolve(Hd_ink pixel, const Entry* palette) const {
		if (pixel < 256) {
			const auto& c = palette[pixel];
			return {c.r, c.g, c.b};
		}
		const int r = pixel >> 24, g = (pixel >> 16) & 255, b = (pixel >> 8) & 255;
		if (monochrome) {
			return curve[(77 * r + 150 * g + 29 * b + 128) >> 8];
		}
		Color result{curve[r].r, curve[g].g, curve[b].b};
		// Treat part of the light as diffuse under the blue night ramp.
		// Otherwise a brown board loses both red and blue and turns green.
		if (moonlight) {
			const auto ambient = curve[(77 * r + 150 * g + 29 * b + 128) >> 8];
			const auto tint = [this](int a, int b) {
				return static_cast<unsigned char>((a * (160 - moonlight) + b * moonlight + 80) / 160);
			};
			result = {tint(result.r, ambient.r), tint(result.g, ambient.g), tint(result.b, ambient.b)};
		}
		return result;
	}
};

// Four independent samples per output pixel, allocated only for sprites
// and the buffers that receive them.
struct Hd_samples {
	static constexpr int side = 2 * Hd_cell::scale;
	std::array<Hd_ink, side * side> pixels{};

	void expand(const Hd_cell& cell, unsigned char background) {
		for (int y = 0; y < side; ++y) {
			for (int x = 0; x < side; ++x) {
				pixels[y * side + x] = cell.valid ? cell.ink((y / 2) * Hd_cell::scale + x / 2) : background;
			}
		}
	}

	void cover(int pos, Hd_ink ink) {
		const int i = 2 * (pos % Hd_cell::scale + side * (pos / Hd_cell::scale));
		pixels[i] = pixels[i + 1] = pixels[i + side] = pixels[i + side + 1] = ink;
	}
};

struct Hd_frame {
	int width, height, left, above;
	std::vector<Hd_cell> cells;
	// Flats can use a square sheet of tiles. Extents stay in logical pixels
	// of one tile, and cells follow the scanline order of the whole sheet.
	int tiles = 1;
	// Highest index painted by the original RLE source, excluding holes.
	// Default conservatively to the classic path for effects.
	int highest_index = 255;
	std::vector<Hd_samples> samples{};
	bool over_transforms = false;
	bool clear_glass = false;
	// Partial sample coverage supplies the opacity instead of an indexed
	// palette transform. The logical buffer still uses the original RLE.
	bool sampled_opacity = false;

	// Exult's direction bit reflects across the diagonal. Both the origin
	// and the detail inside each logical cell must follow that transform.
	Hd_frame reflected() const {
		constexpr int k = Hd_cell::scale;
		Hd_frame out{height, width, above, left, std::vector<Hd_cell>(cells.size()), 1, highest_index};
		out.samples.resize(samples.size());
		out.over_transforms = over_transforms;
		out.clear_glass = clear_glass;
		out.sampled_opacity = sampled_opacity;
		for (int y = 0; y < height; ++y) {
			for (int x = 0; x < width; ++x) {
				const auto& from = cells[y * width + x];
				auto& to = out.cells[x * height + y];
				to = from;
				to.tinted = 0;
				if (!samples.empty()) {
					constexpr int s = Hd_samples::side;
					const auto& src = samples[y * width + x].pixels;
					auto& dst = out.samples[x * height + y].pixels;
					for (int v = 0; v < s; ++v) {
						for (int u = 0; u < s; ++u) {
							dst[u * s + v] = src[v * s + u];
						}
					}
					continue;
				}
				for (int v = 0; v < k; ++v) {
					for (int u = 0; u < k; ++u) {
						to.pixels[u * k + v] = from.pixels[v * k + u];
						if (from.tinted & (1u << (v * k + u))) {
							to.tinted |= 1u << (u * k + v);
						}
					}
				}
			}
		}
		return out;
	}

	const Hd_cell* span(int x, int y, int length) const {
		x += left;
		y += above;
		if (x < 0 || length <= 0 || x > width - length || y < 0 || y >= height) {
			return nullptr;
		}
		return cells.data() + y * width + x;
	}
};

// Exactly the same addressing and pitch as the indexed backing store,
// including the window guard band. Only allocated for participating buffers.
class Hd_plane {
	const unsigned char* base;
	std::vector<Hd_cell> cells;
	std::vector<Hd_samples> samples;

	Hd_samples* writable_samples(const unsigned char* p) {
		if (samples.empty()) {
			samples.resize(cells.size());
		}
		return samples.data() + (p - base);
	}

public:
	Hd_plane(const unsigned char* base, std::size_t size) : base(base), cells(size) {}

	Hd_cell* at(const unsigned char* p) {
		return cells.data() + (p - base);
	}

	const Hd_samples* samples_at(const unsigned char* p) const {
		return samples.empty() ? nullptr : samples.data() + (p - base);
	}

	void clear(const unsigned char* p, int count) {
		std::fill_n(at(p), count, Hd_cell{});
	}

	void move(const unsigned char* to, const unsigned char* from, int count) {
		std::memmove(at(to), at(from), count * sizeof(Hd_cell));
		if (!samples.empty()) {
			std::memmove(writable_samples(to), samples_at(from), count * sizeof(Hd_samples));
		}
	}

	void copy_from(const unsigned char* to, Hd_plane& other, const unsigned char* from, int count) {
		std::copy_n(other.at(from), count, at(to));
		if (const auto* source = other.samples_at(from)) {
			std::copy_n(source, count, writable_samples(to));
		}
	}

	void transform(const unsigned char* p, const unsigned char* table, unsigned char clear_slot = 0) {
		// Keep detailed stone for the sampled light cast below. The
		// caller still applies the original table to the Classic layer.
		if (clear_slot == 0xf9 && at(p)->valid) {
			return;
		}
		// A faint wash under clear shop glass.
		if (clear_slot == 0xfe && at(p)->valid) {
			auto& layer = *writable_samples(p);
			if (!at(p)->sampled) {
				layer.expand(*at(p), *p);
				at(p)->sampled = true;
			}
			for (auto& ink : layer.pixels) {
				if (ink > 255) {
					const auto r = (7 * (ink >> 24) + 134) / 8;
					const auto g = (7 * ((ink >> 16) & 255) + 183) / 8;
					const auto b = (7 * ((ink >> 8) & 255) + 202) / 8;
					ink = hd_color(static_cast<unsigned char>(ink), r, g, b);
				}
			}
			return;
		}
		if (at(p)->sampled) {
			for (auto& ink : writable_samples(p)->pixels) {
				const auto index = ink & 255;
				if (table[index] != index) {
					ink = table[index];
				}
			}
		} else {
			at(p)->transform(table);
		}
	}

	// Composite the clipped sprite bounds once, before the logical RLE
	// painter runs. The smooth outline can cross a corner between spans.
	void paint_samples(const unsigned char* dst, const Hd_frame& frame, int offset, int count,
					   const Hd_samples* row = nullptr) {
		auto* out = at(dst);
		auto* layers = writable_samples(dst);
		if (!row) row = frame.samples.data() + offset;
		for (int i = 0; i < count; ++i) {
			if (!frame.cells[offset + i].valid) {
				continue;
			}
			if (!out[i].sampled) {
				layers[i].expand(out[i], dst[i]);
			}
			const auto& src = row[i].pixels;
			if (frame.clear_glass && frame.highest_index == 0xf9) {
				// The blue channel of the Black Gate reflection encodes
				// intensity. Preserve the stone's lighting and palette key.
				for (std::size_t j = 0; j < src.size(); ++j) {
					auto& ink = layers[i].pixels[j];
					if (ink > 255 && src[j] > 255) {
						const auto a = (src[j] >> 8) & 255;
						const auto r = ((256 - a) * (ink >> 24) + a * 44) / 256;
						const auto g = ((256 - a) * ((ink >> 16) & 255) + a * 64) / 256;
						const auto b = ((256 - a) * ((ink >> 8) & 255) + a * 248) / 256;
						ink = hd_color(static_cast<unsigned char>(ink), r, g, b);
					}
				}
				out[i].sampled = out[i].valid;
				continue;
			}
			int covered = 0;
			for (std::size_t j = 0; j < src.size(); ++j) {
				if (src[j] != 255) {
					layers[i].pixels[j] = src[j];
					++covered;
				}
			}
			if (covered >= int(src.size() / 2)) {
				out[i].elevation = frame.cells[offset + i].elevation;
				out[i].glow = frame.cells[offset + i].glow;
			}
			out[i].valid = out[i].sampled = true;
		}
	}

	// Called once per clipped RLE span before the classic painter writes.
	// Holes between spans are untouched. Index 255 in the HD source exposes
	// the previous subpixel, even when the indexed foreground has the same color.
	void paint(const unsigned char* dst, const Hd_cell* src, int count) {
		if (!src) {
			clear(dst, count);
			return;
		}
		auto* out = at(dst);
		for (int i = 0; i < count; ++i) {
			int covered = 0;
			for (std::size_t j = 0; j < out[i].pixels.size(); ++j) {
				const auto ink = src[i].pixels[j];
				if (ink != 255) {
					++covered;
					out[i].pixels[j] = ink;
					const unsigned bit = 1u << j;
					out[i].tinted = (out[i].tinted & ~bit) | (src[i].tinted & bit);
					if (out[i].sampled) {
						writable_samples(dst)[i].cover(j, src[i].ink(j));
					}
				} else if (!out[i].valid) {
					out[i].pixels[j] = dst[i];
				}
			}
			if (covered >= int(out[i].pixels.size() / 2)) {
				out[i].elevation = src[i].elevation;
				out[i].glow = src[i].glow;
			}
			out[i].valid = true;
		}
	}
};

#endif
