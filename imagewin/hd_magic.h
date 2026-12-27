// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_MAGIC_H
#define EXULT_HD_MAGIC_H

#include <algorithm>

// Black Gate only. The two archives reuse shape numbers. Keep flight
// poses separate from inventory art and from effects in SPRITES.VGA.
namespace Hd_magic {
	enum Kind { steady, pulse, gate, strike, burst, weapon, barrier };
	struct Light {
		unsigned rgb = 0;
		int radius = 0, power = 0;
		Kind kind = steady;
		explicit operator bool() const { return radius != 0; }
	};

	inline Light equipment(int id) {
		switch (id) {
		case 547: case 552: case 606: return {0x68cfff, 32, 94, weapon};
		case 549: return {0xffe67b, 48, 145, weapon};
		case 550: return {0xff6635, 34, 105, weapon};
		case 551: case 553: return {0xff7023, 72, 186, weapon};
		case 629: case 771: return {0xcb69ff, 35, 125, weapon};
		case 630: return {0xff7920, 38, 136, weapon};
		case 707: return {0x6561ff, 46, 143, weapon};    // Black Sword
		case 859: return {0x9188ff, 55, 161};    // Casting poses
		default: return {};
		}
	}

	inline Light world(int id, int frame) {
		switch (id) {
		case 157: case 779: {    // The first four poses open the gate.
			const int opening = std::min(frame & 31, 4);
			return {0xff2545, 64 + 16 * opening, 86 + 42 * opening, gate};
		}
		case 776: return {0xff2545, 128, 254, gate};
		case 777: return {0x387dff, 128, 262, gate};
		case 168: return {0x54baff, 60, 176, pulse};     // Gate beam
		case 179: return {0x889aff, 62, 148, pulse};
		case 768: return {0xffc062, 64, 172, barrier};
		case 900: return {0x94d544, 46, 110, pulse};
		case 902: return {0x9484ff, 46, 121, pulse};
		case 746: return {0x8e9cff, 52, 162, pulse};     // Orrery crystal
		case 785: return {0x9470ff, 36, 108, pulse};     // Orb of the Moons
		case 786: case 981: return {0x53caff, 40, 142, pulse};
		case 990: return frame > 0 ? Light{0x69bbff, 72, 204, pulse} : Light{};
		default: return equipment(id);
		}
	}

	inline Light projectile(int id) {
		switch (id) {
		case 280: case 676: case 856: return {0xff6414, 82, 242};
		case 731: case 807: return {0x809dff, 84, 235};
		case 281: case 397: case 527: return {0xae40dd, 58, 168};
		case 339: case 398: case 408: case 566: return {0xff65d8, 56, 166};
		case 443: case 540: return {0x617fff, 52, 166};
		case 424: return {0x50e858, 46, 152};
		case 287: return {0xb2d4ff, 44, 135};
		case 554: case 556: return {0xff9631, 32, 128};
		case 417: case 558: return {0x70ffa6, 32, 114};
		case 560: return {0xff608c, 32, 114};
		case 568: return {0xa381ff, 32, 114};
		default: return equipment(id);
		}
	}

	inline Light sprite(int id, int frame) {
		switch (id) {
		case 1: case 4: case 5: {
			// Painted blast lobes expand to frame four, then cool to embers.
			// Time is the actual animation pose, independent of frame rate.
			constexpr int heat[] = {155, 222, 249, 256, 251, 228, 198, 161, 125, 91, 61, 34, 14, 5};
			const int energy = heat[std::clamp(frame, 0, 13)];
			const int size = id == 1 ? 170 : id == 4 ? 144 : 96;
			return {frame < 4 ? 0xffaf49u : frame < 8 ? 0xff7024u : 0xff4115u,
					size * (224 + energy) / 480, energy * 3 / 2, burst};
		}
		case 7: return {0xada3ff, 65, 134};
		case 8: return {0x4169ff, 88, 211, pulse};    // Vortex
		case 9: return {0x59c9f4, 58, 118};
		case 12: return {0x8bebce, 48, 110};
		case 13: return {0x74ffa7, 61, 158};
		case 15: return {0xffdf77, 70, 139};
		case 16: return {0x9daaff, 46, 114};
		case 17: return {0xabbfff, 126, 320, strike};
		case 21: return {0xf083ff, 60, 161};
		default: return {};
		}
	}
}
#endif
