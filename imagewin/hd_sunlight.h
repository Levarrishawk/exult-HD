// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_SUNLIGHT_H
#define EXULT_HD_SUNLIGHT_H

#include "hd.h"
#include <cmath>

// The original dawn and dusk share one palette. Sample the game clock
// once per presentation to separate the two, even when only the palette
// changes and the map hasn't been repainted.
class Hd_sunlight {
	struct Key {
		int minute;
		int red, green, blue;    // Daylight reflectance, 256 = unchanged.
		int direct, lamps;       // Directional sun and local source visibility.
		int gold, rose;          // Low sun and the cooler afterglow.
	};
	static constexpr Key keys[] = {
		{ 240,  86, 137, 192,   0, 256,   0,   0},    // 04:00
		{ 275, 121, 128, 187,   0, 238,   0,  85},
		{ 302, 195, 149, 171,  68, 183,  64, 199},
		{ 332, 245, 191, 163, 173, 108, 176,  92},
		{ 375, 265, 225, 187, 228,  58, 182,  19},
		{ 420, 261, 245, 222, 239,  40,  75,   0},
		{ 480, 256, 256, 256, 239,  34,   0,   0},    // 08:00
		{1020, 256, 256, 256, 239,  34,   0,   0},    // 17:00
		{1080, 267, 232, 194, 235,  46, 148,   0},
		{1125, 272, 202, 149, 207,  74, 242,  29},
		{1160, 253, 159, 123, 155, 117, 213, 110},
		{1190, 211, 119, 128,  70, 180, 105, 224},
		{1215, 160, 118, 166,   0, 224,  12, 163},
		{1240, 112, 127, 185,   0, 250,   0,  64},
		{1260,  86, 137, 192,   0, 256,   0,   0}     // 21:00
	};

	int weight = 0, exposure = 0;
	int red = 0, green = 0, blue = 0;
	int split = 0, desaturate = 0;
	bool horizon = false;

	static double smooth(double t) {
		t = std::clamp(t, 0., 1.);
		return t * t * (3. - 2. * t);
	}

public:
	int sun = 0, lamps = 0, gold = 0, rose = 0, diffuse = 0, overcast = 0;
	int length = 0;    // Low sun shadow extension, 0..256.

	static bool interval(double minute) {
		return (minute > 240 && minute < 480) || (minute > 1020 && minute < 1260);
	}

	void sample(double minute, int peak, int cloud, int fog) {
		*this = {};
		if (!interval(minute) || !peak) return;
		const bool morning = minute < 720;
		const double edge = morning ? std::min((minute - 240) / 30, (480 - minute) / 60)
									: std::min((minute - 1020) / 60, (1260 - minute) / 30);
		weight = std::max(1, int(std::round(256 * smooth(edge))));
		horizon = minute < 300 || minute > 1200;
		// Preserve fades to black. Never lift a black pixel with a tint.
		exposure = std::min(256, peak * 256 / 190);
		const Key* b = keys + 1;
		while (minute > b->minute) ++b;
		const auto& a = *(b - 1);
		const double t = smooth((minute - a.minute) / (b->minute - a.minute));
		const auto value = [&](int Key::*member) {
			return int(std::round(a.*member + (b->*member - a.*member) * t));
		};
		overcast = std::clamp(cloud, 0, 256);
		const int veil = std::max(overcast, std::clamp(fog, 0, 256));
		const int strength = (256 - veil) * exposure / 256;
		const int day = value(&Key::direct);
		const int sky = 132 + day * 90 / 239;
		const auto color = [&](int clear, int grey) {
			return (clear * (256 - veil) + grey * veil) / 256;
		};
		red = color(value(&Key::red), sky - 18);
		green = color(value(&Key::green), sky - 2);
		blue = color(value(&Key::blue), sky + 22);
		sun = day * strength / 256;
		diffuse = color(51 + day * 204 / 239, 51 + day * 138 / 239) * exposure / 256;
		lamps = (value(&Key::lamps) + veil * day / 1280) * exposure / 256;
		gold = value(&Key::gold) * strength / 256;
		rose = value(&Key::rose) * strength / 256;
		split = std::max(gold, rose);
		desaturate = std::max(0, 87 - day / 2);
		length = blend(0, int(std::round(256 * smooth((morning ? 455 - minute : minute - 1020) / 130))));
	}

	bool active() const { return weight != 0; }

	int blend(int original, int target) const {
		return (original * (256 - weight) + target * weight + 128) / 256;
	}

	// Night and twilight share some bright palette entries. Crossfade
	// the colors, but don't let those entries bring back a sun below the
	// horizon or briefly dim the lamps at either end of the night.
	int illumination(int original, int target) const {
		return horizon ? target : blend(original, target);
	}

	void grade(Hd_lighting& light) const {
		if (!weight) return;
		// Keep dark wood and stone cool while brighter surfaces pick up
		// the sky color. Work on 256 entries, never per sprite or subpixel.
		for (int i = 0; i < 256; ++i) {
			auto& c = light.curve[i];
			const int tilt = (i - 106) * split / 1024;
			const auto channel = [&](int original, int gain) {
				const int target = std::min(255, (i * gain * exposure + 32768) / 65536);
				return static_cast<unsigned char>(blend(original, target));
			};
			c = {channel(c.r, red + tilt), channel(c.g, green + tilt / 3), channel(c.b, blue - tilt)};
		}
		light.moonlight = blend(light.moonlight, desaturate);
	}
};
#endif
