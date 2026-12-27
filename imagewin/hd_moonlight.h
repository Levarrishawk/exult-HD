// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_MOONLIGHT_H
#define EXULT_HD_MOONLIGHT_H

#include "hd.h"
#include <cmath>

// A visual calendar for Black Gate. The saved game clock is the only
// input to the orbits. Neither the orrery nor the gates use this state.
class Hd_moonlight {
	static double smooth(double t) {
		t = std::clamp(t, 0., 1.);
		return t * t * (3. - 2. * t);
	}

	int weight = 0, diffuse = 0;

public:
	struct Disc {
		int x = 0, y = 0, z = 0;    // Direction in world space.
		int power = 0;              // Direct incident light, before local shadows.
	};
	Disc trammel, felucca;

	void sample(int day, double minutes, int cloud, int fog) {
		*this = {};
		if (day < 0 || minutes < 0 || minutes >= 1440 || (minutes >= 300 && minutes <= 1200)) return;
		// Crossfade over the blue end of sunrise and sunset. Use the
		// fractional day for both phase and elevation, even at midnight.
		const double night = smooth((minutes < 300 ? 300 - minutes : minutes - 1200) / 60.);
		weight = int(std::round(256 * night));
		if (!weight) return;
		const double hour = minutes / 1440.;
		const double days = day % 28 - 1 + hour;
		const int veil = std::clamp(std::max(cloud, fog), 0, 256);
		const auto orbit = [&](int turns, int energy, int north) {
			constexpr double circle = 6.283185307179586;
			const double phase = circle * days * turns / 28.;
			const double transit = hour * circle - phase;
			const double height = std::cos(transit);
			const double lit = .5 + .5 * std::cos(phase);
			const double flux = lit * smooth(height);
			// The sky retains a little scattered light through cloud.
			diffuse += int(std::round(energy * flux * (1. - veil / 450.)));
			const int direct = int(std::round(energy * flux * night * (1. - veil / 290.)));
			return Disc{int(std::round(-69 * std::sin(transit))), north,
						20 + int(std::round(33 * std::max(0., height))), direct};
		};
		// Both moons crest on the first midnight. Three circuits for
		// Trammel and two for Felucca return to that alignment in 28 days.
		trammel = orbit(3, 86, -40);
		felucca = orbit(2, 62, 23);
	}

	bool active() const { return weight != 0; }
	int direct() const { return trammel.power + felucca.power; }
	struct Gains { int r, g, b; };

	// Trammel contributes a warmer silver, Felucca a cooler blue.
	// Gains use 1024 as unity. The same weights remove light in shadow.
	static Gains gains(int t, int f) { return {7 * t + 3 * f, 4 * (t + f), 2 * t + 5 * f}; }
	int blend(int original, int target) const {
		return (original * (256 - weight) + target * weight + 128) / 256;
	}

	void grade(Hd_lighting& lighting) const {
		if (!weight) return;
		// Cool diffuse starlight is still present on a moonless night.
		// Scale the live ramp so original fades, black and light tiers survive.
		const auto clear = gains(trammel.power, felucca.power);
		for (auto& c : lighting.curve) {
			const auto scale = [&](int value, int gain, int direct) {
				const int base = blend(value, (value * gain + 128) / 256);
				return static_cast<unsigned char>(std::min(255, (base * (1024 + direct) + 512) / 1024));
			};
			c = {scale(c.r, 193 + diffuse * 2 / 5, clear.r), scale(c.g, 201 + diffuse / 4, clear.g),
				 scale(c.b, 217 + diffuse / 5, clear.b)};
		}
		lighting.moonlight = blend(lighting.moonlight, 100 - diffuse / 5);
	}
};
#endif
