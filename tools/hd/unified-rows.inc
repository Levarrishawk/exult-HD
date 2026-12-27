// SPDX-License-Identifier: GPL-2.0-or-later
// Included only by unified-probe.mjs --compare-rows <previous imagewin.cc>.
	extern std::string test_frame;
	if (!test_frame.empty() && (test_frame.find("-hd") != std::string::npos
			|| test_frame.find("-storm") != std::string::npos || test_frame.find("-zoom") != std::string::npos)) {
		const auto render = [&](const auto& row) {
			const auto begin = SDL_GetTicksNS();
			if (rgb888 && width * height >= 16000) Hd_rows::renderer().run(height, row);
			else for (int y = 0; y < height; ++y) row(y);
			return (SDL_GetTicksNS() - begin) / 1000000.0;
		};
		const int w = width * k, h = height * k;
		const auto line = [&](int y) { return static_cast<Uint8*>(pixels) + y * pitch; };
		std::vector<Uint32> reference(w * h);
		render(previous_row);
		for (int y = 0; y < h; ++y) {
			std::memcpy(reference.data() + y * w, line(y), w * sizeof(Uint32));
			std::memset(line(y), 0xcd, w * sizeof(Uint32));
		}
		render(draw_row);
		for (int y = 0; y < h; ++y) {
			if (std::memcmp(reference.data() + y * w, line(y), w * sizeof(Uint32))) {
				std::ofstream("test.log", std::ios::app) << "Pixel mismatch " << test_frame << " row " << y << std::endl;
				std::_Exit(27);
			}
		}
		constexpr int rounds = 21;
		std::array<double, rounds> old_ms{}, new_ms{};
		for (int i = 0; i < rounds; ++i) {
			if (i % 2) old_ms[i] = render(previous_row);
			new_ms[i] = render(draw_row);
			if (!(i % 2)) old_ms[i] = render(previous_row);
		}
		std::sort(old_ms.begin(), old_ms.end());
		std::sort(new_ms.begin(), new_ms.end());
		std::ofstream("test.log", std::ios::app) << "Identical rows " << test_frame << " " << w << "x" << h
			<< " median ms " << old_ms[rounds / 2] << " " << new_ms[rounds / 2] << std::endl;
	}
