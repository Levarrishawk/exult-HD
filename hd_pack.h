// SPDX-License-Identifier: GPL-2.0-or-later
// Local packs. Each entry is bound to a game and a resolved archive frame.
#ifndef EXULT_HD_PACK_H
#define EXULT_HD_PACK_H

#include "ibuf8.h"
#include "hd_glyphs.h"
#include "hd_world_lights.h"
#include "hd_water.h"
#include "hd_wilderness.h"
#include "hd_ice.h"
#include "vgafile.h"

#ifdef EXULT_HD_REMASTER
#	include "win32/hd_cache.h"
#	include <chrono>
#	include <cstdlib>
#endif

#ifdef HAVE_PNG_H
#	include <png.h>
#endif

#include <charconv>
#include <cstdint>
#include <fstream>
#include <functional>
#include <iostream>
#include <list>
#include <map>
#include <sstream>
#include <string>
#include <string_view>
#include <vector>

namespace Hd_pack {
// This budget covers the resident arrays of accepted manifest entries.
// It does not reserve memory up front or limit the rest of the renderer.
struct Budget {
	static constexpr std::size_t mib = 1024 * 1024;
	static constexpr std::size_t default_mib = 512;
	static constexpr std::size_t max_mib = sizeof(std::size_t) >= 8 ? 8192 : 1024;

	static std::size_t parse_mib(std::string_view setting) {
		if (setting.empty()) {
			return default_mib;
		}
		std::size_t value = 0;
		const auto* end = setting.data() + setting.size();
		const auto result = std::from_chars(setting.data(), end, value);
		if (result.ec != std::errc{} || result.ptr != end || value == 0 || value > max_mib) {
			std::cerr << "HD: hd_pack_limit_mib must be an integer from 1 to " << max_mib
					  << ". Using " << default_mib << " MiB." << std::endl;
			return default_mib;
		}
		return value;
	}

	explicit Budget(std::string_view setting) : limit(parse_mib(setting) * mib) {}

	const std::size_t limit;
	std::size_t used = 0;
	int skipped = 0;

	bool fits(std::size_t bytes) const {
		return bytes <= limit - used;
	}
};

// RGB ink retains its indexed fallback in the low byte. Only explicitly
// marked frames mix live palette slots into the color artwork. Slots
// 240-254 are colors on ordinary items but commands on translucent art.
inline void restore_cycles(Hd_samples& samples, bool all_colors = false) {
	for (auto& ink : samples.pixels) {
		const auto slot = static_cast<unsigned char>(ink);
		if (slot >= 224 && slot < (all_colors ? 255 : 240)) {
			ink = slot;
		}
	}
}

#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
// The indexed partner remains authoritative for shape registration,
// transparency and effect tables. Ignore an inconsistent RGB companion
// as a whole so that a bad file cannot leave a half-colored sprite.
inline bool load_color(const std::string& file, Hd_frame& frame) {
	if (frame.samples.empty()) {
		return false;
	}
	constexpr int s = Hd_samples::side;
	const int w = frame.width * s, h = frame.height * s;
	png_image png{};
	png.version = PNG_IMAGE_VERSION;
	if (!png_image_begin_read_from_file(&png, file.c_str()) || png.width != unsigned(w) || png.height != unsigned(h)
			|| (png.format & PNG_FORMAT_FLAG_COLORMAP) || !(png.format & PNG_FORMAT_FLAG_COLOR)) {
		png_image_free(&png);
		return false;
	}
	png.format = PNG_FORMAT_RGBA;
	std::vector<unsigned char> data(w * h * 4);
	if (!png_image_finish_read(&png, nullptr, data.data(), 0, nullptr)) {
		png_image_free(&png);
		return false;
	}
	const auto sample = [&](int x, int y) -> Hd_ink& {
		return frame.samples[(y / s) * frame.width + x / s].pixels[(y % s) * s + x % s];
	};
	for (int y = 0; y < h; ++y) {
		for (int x = 0; x < w; ++x) {
			if (data[(y * w + x) * 4 + 3] != (sample(x, y) == 255 ? 0 : 255)) {
				return false;
			}
		}
	}
	for (int y = 0; y < h; ++y) {
		for (int x = 0; x < w; ++x) {
			const auto* rgb = data.data() + (y * w + x) * 4;
			auto& ink = sample(x, y);
			ink = hd_color(static_cast<unsigned char>(ink), rgb[0], rgb[1], rgb[2]);
		}
	}
	return true;
}

using Restore = std::function<bool(Hd_frame&, int, int)>;
inline std::unique_ptr<Hd_frame> load_frame(
		const std::string& file, Shape_frame& shape, std::uint32_t hash, int tiles, int sampling, Budget& budget,
		bool wide = false, const Restore& restore = {}) {
	if (sampling != 1 && !(sampling == 2 && shape.is_rle())) {
		return {};
	}
	const int k = Hd_cell::scale * sampling;
	if (tiles < 1 || c_tiles_per_chunk % tiles != 0 || (tiles != 1 && shape.is_rle())) {
		return {};
	}
	const int w = shape.get_width() * tiles, h = shape.get_height() * tiles;
	// The Exult save browser includes a checkmark tab beyond the viewport.
	const bool save_browser = wide && w == 354 && h == 204;
	if (w < 1 || h < 1 || (!save_browser && w > (wide ? 320 : 256)) || h > 256 || !shape.get_data()) {
		return {};
	}
	std::uint32_t actual = 2166136261u;
	for (int i = 0; i < shape.get_size(); ++i) {
		actual = (actual ^ shape.get_data()[i]) * 16777619u;
	}
	if (actual != hash) {
		return {};
	}
	// Check the validated sheet dimensions before opening either PNG. RGB
	// replaces inks in the sample array, so it needs no second allocation.
	const auto bytes = std::size_t(w) * h * (sizeof(Hd_cell) + (sampling == 2 ? sizeof(Hd_samples) : 0));
	if (!budget.fits(bytes)) {
		++budget.skipped;
		return {};
	}
	auto frame = std::make_unique<Hd_frame>();
	frame->width = shape.get_width();
	frame->height = shape.get_height();
	frame->tiles = tiles;
	frame->left = shape.get_xleft();
	frame->above = shape.get_yabove();
	frame->cells.resize(w * h);
	if (shape.is_rle()) {
		// Actors always request translucency. Decode once into a private
		// buffer to distinguish ordinary ink from palette effect commands.
		Image_buffer8 source(w, h);
		source.fill8(255);
		shape.paint_rle(&source, frame->left, frame->above);
		frame->highest_index = 0;
		for (int i = 0; i < w * h; ++i) {
			const int c = source.get_bits()[i];
			if (c != 255) {
				frame->highest_index = std::max(frame->highest_index, c);
				frame->cells[i].valid = true;
			}
		}
	}
	if (sampling == 2) {
		frame->samples.resize(w * h);
	}
	// Only restore the ink planes after validating the original archive,
	// dimensions and budget. Source hit masks and live materials stay local.
	if (restore && restore(*frame, w, h)) {
		budget.used += bytes;
		return frame;
	}
	png_image png{};
	png.version = PNG_IMAGE_VERSION;
	if (!png_image_begin_read_from_file(&png, file.c_str())) {
		png_image_free(&png);
		return {};
	}
	if (png.width != unsigned(w * k) || png.height != unsigned(h * k)
			|| !(png.format & PNG_FORMAT_FLAG_COLORMAP) || png.colormap_entries != 256) {
		png_image_free(&png);
		return {};
	}
	// Palette slots are the game indices. PNG colors are for preview only.
	png.format = PNG_FORMAT_RGBA_COLORMAP;
	unsigned char colors[256 * 4];
	std::vector<unsigned char> data(w * h * k * k);
	if (!png_image_finish_read(&png, nullptr, data.data(), 0, colors)) {
		png_image_free(&png);
		return {};
	}
	for (int y = 0; y < h * k; ++y) {
		for (int x = 0; x < w * k; ++x) {
			const auto pixel = data[y * w * k + x];
			if (!shape.is_rle() && pixel == 255) {
				return {};
			}
			const int pos = (y / k) * w + x / k;
			const int sub = (y % k) * k + x % k;
			auto& cell = frame->cells[pos];
			if (sampling == 2) {
				frame->samples[pos].pixels[sub] = pixel;
				cell.valid = cell.valid || pixel != 255;
			} else {
				cell.pixels[sub] = pixel;
				cell.valid = true;
			}
		}
	}
	budget.used += bytes;
	return frame;
}
#endif

using Progress = std::function<void(std::size_t done, std::size_t total)>;

enum class Game { black_gate, serpent_isle };

// Shape and actor numbers overlap across games, even on identical bodies.
// Check every archive's header before looking at any of its records.
inline bool read_header(std::istream& input, Game game, const char* archive) {
	std::string line;
	const std::string prefix = game == Game::serpent_isle ? "exult-si-" : "exult-bg-";
	if (!std::getline(input, line)) {
		return false;
	}
	if (!line.empty() && line.back() == '\r') {
		line.pop_back();
	}
	return line == prefix + archive + "-4x-v1";
}

// Keep the small text manifests in order during loading. Counting and
// decoding use the same records, without seeking in Windows text streams.
inline std::vector<std::string> read_rows(std::istream& input) {
	std::vector<std::string> rows;
	std::string line;
	while (std::getline(input, line)) {
		const auto first = line.find_first_not_of(" \t\r");
		if (first != std::string::npos && line[first] != '#') {
			rows.push_back(line);
		}
	}
	return rows;
}

// Optional world material overrides. Bind them to the same original art
// as the HD frame and release the lookup table at the end of loading.
struct Light_materials {
	struct Record {
		std::uint32_t hash;
		Hd_cell::Material kind;
	};
	std::map<std::pair<int, int>, Record> entries;

	void read(std::istream& input, Game game = Game::black_gate) {
		if (!read_header(input, game, "lights")) {
			return;
		}
		for (const auto& record : read_rows(input)) {
			std::istringstream row(record);
			int id, frame;
			std::uint32_t hash;
			std::string role;
			if (!(row >> id >> frame >> std::hex >> hash >> role) || id < 0 || frame < 0) {
				continue;
			}
			if (game == Game::serpent_isle && (role == "shared" || role == "sprite")) {
				entries[{role == "sprite" ? ~id : id, frame}] = {hash, Hd_cell::ordinary};
				continue;
			}
			constexpr std::pair<std::string_view, Hd_cell::Material> types[] = {
				{"wall", Hd_cell::wall}, {"lamp", Hd_cell::lamp}, {"candle", Hd_cell::candle},
				{"torch", Hd_cell::torch}, {"hearth", Hd_cell::hearth}, {"sconce", Hd_cell::sconce}
			};
			for (auto [name, kind] : types) {
				if (role == name) {
					entries[{id, frame}] = {hash, kind};
					break;
				}
			}
		}
	}

	bool matches(int id, int frame, std::uint32_t hash, bool sprite) const {
		const auto it = entries.find({sprite ? ~id : id, frame});
		return it != entries.end() && it->second.hash == hash;
	}

	Hd_cell::Material find(int id, int frame, std::uint32_t hash, std::string_view surface) const {
		const auto it = entries.find({id, frame});
		if (it == entries.end() || it->second.hash != hash) {
			return Hd_cell::ordinary;
		}
		const auto kind = it->second.kind;
		return surface == (kind == Hd_cell::wall ? "solid" : "lit") ? kind : Hd_cell::ordinary;
	}
};

// Inventory surfaces are only needed while a window is open. The decoded
// samples are copied into its layer, so an older panel can be evicted even
// while it is visible. The cache stores archive keys, never frame pointers.
class Gump_cache {
	// Allow the Avatar, stats and both containers to stay open together
	// without alternating evictions. Never exceed the unused pack budget.
	static constexpr std::size_t cache_mib = 26;
	struct Entry {
		std::string kind;
		int id, frame, left, above;
		std::uint32_t hash;
		std::size_t bytes = 0;
		bool failed = false;
	};
	std::string directory;
	std::list<Entry> entries;
	std::vector<Entry> pointers;
	std::size_t pointer_space = 0;
	std::size_t limit = 0, used = 0;
	Hd_glyphs letters, spell_letters;
	std::map<int, Hd_glyphs> reading_letters;
	bool checked_letters = false;
	Game edition = Game::black_gate;

	template <class Resolve>
	bool make_room(std::size_t bytes, Resolve resolve) {
		if (bytes > limit) {
			return false;
		}
		while (used + bytes > limit) {
			auto old = std::find_if(entries.begin(), entries.end(), [](const Entry& a) { return a.bytes != 0; });
			if (old == entries.end()) {
				return false;
			}
			if (auto* victim = resolve(old->kind, old->id, old->frame)) {
				victim->set_detail(nullptr);
			}
			used -= old->bytes;
			old->bytes = 0;
		}
		return true;
	}

public:
	// The in-game menu shares this allowance with inventory art. Its
	// controls stay pinned until the last nested dialog has closed.
	template <class Resolve>
	bool pin_menu(std::size_t bytes, Resolve resolve) {
		if (!make_room(bytes, resolve)) {
			return false;
		}
		used += bytes;
		return true;
	}

	void unpin_menu(std::size_t bytes) {
		used -= bytes;
	}

	void configure(std::istream& input, const std::string& dir, std::size_t available, Game game) {
		entries.clear();
		pointers.clear();
		pointer_space = 0;
		letters = {};
		spell_letters = {};
		reading_letters.clear();
		edition = game;
		checked_letters = false;
		directory = dir;
		used = 0;
		limit = std::min(available, 20 * Budget::mib);
		if (!read_header(input, game, "gumps")) {
			return;
		}
		for (const auto& record : read_rows(input)) {
			std::istringstream row(record);
			Entry e{};
			if (row >> e.kind >> e.id >> e.frame >> e.left >> e.above >> std::hex >> e.hash
				&& (e.kind == "gump" || e.kind == "paper" || e.kind == "doll" || e.kind == "button" || e.kind == "journal"
					|| (e.kind == "chart" && e.id == 0 && (e.frame == 0 || e.frame == 1)))
				&& e.id >= 0 && e.id < 1024 && e.frame >= 0 && e.frame < 32) {
				if (game == Game::serpent_isle) {
					// SI has its own inventory numbering. Only accept
					// the jawbone, its tooth layers and its checkmark.
					const bool jaw = e.kind == "gump" && ((e.id == 56 && e.frame == 0) || (e.id == 57 && e.frame < 18));
					const bool check = e.kind == "button" && e.id == 2 && e.frame < 2;
					if (!jaw && !check) {
						continue;
					}
				}
				entries.push_back(e);
			}
		}
		std::ifstream controls(dir + "/controls.txt");
		if (!read_header(controls, game, "controls")) {
			return;
		}
		// The 354x204 browser needs more room than a book. Leave space
		// for the cursor set, which belongs to Mouse and cannot be evicted.
		pointer_space = std::min(available / 2, 3 * Budget::mib);
		limit = std::min(available - pointer_space, cache_mib * Budget::mib);
		for (const auto& record : read_rows(controls)) {
			std::istringstream row(record);
			Entry e{};
			if (!(row >> e.kind >> e.id >> e.frame >> e.left >> e.above >> std::hex >> e.hash)
				|| e.id < 0 || e.id >= 1024 || e.frame < 0 || e.frame >= 64) {
				continue;
			}
			// SI's additional interface is separate from its own Jawbone
			// manifest. Never substitute a BG shape number for an SI panel.
			if (game == Game::serpent_isle && e.frame < 32 &&
				(e.kind == "doll" || (e.kind == "paper" && e.id == 123)
				 || (e.kind == "journal" && e.id == 16)
				 || (e.kind == "gump" && e.id <= 49)
				 || (e.kind == "button" && e.id != 2 && e.id <= 41))) {
				entries.push_back(e);
				continue;
			}
			if (e.id > 71) continue;
			if (e.kind == "pointer" && e.id == 0 && e.frame < 50 && e.frame != 48) {
				pointers.push_back(e);
			} else if (e.frame < 32 && (e.kind == "panel" || e.kind == "ctrl" || e.kind == "exui"
										 || e.kind == "browser" || e.kind == "shortcut" || e.kind == "badge")) {
				entries.push_back(e);
			}
		}
	}

	// Called only by the game pointer constructor. Menu pointers are a
	// separate shape file. No cursor movement ever needs to read a PNG.
	void load_pointers(Shape_file& shapes) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
		if (!pointer_space) {
			return;
		}
		Budget budget("3");
		budget.used = budget.limit - pointer_space;
		int count = 0;
		for (const auto& e : pointers) {
			auto* frame = shapes.get_frame(e.frame);
			if (!frame || frame->get_detail() || !frame->is_rle() || frame->get_xleft() != e.left || frame->get_yabove() != e.above) {
				continue;
			}
			const auto name = "pointer0_" + std::to_string(e.frame) + ".png";
			auto art = load_frame(directory + "/" + name, *frame, e.hash, 1, 2, budget);
			if (art && load_color(directory + "/color/" + name, *art)) {
				frame->set_detail(std::move(art));
				++count;
			}
		}
		pointer_space = budget.limit - budget.used;
		std::cout << "HD: " << count << " game pointers loaded." << std::endl;
#else
		(void)shapes;
#endif
	}

	std::size_t resident_bytes() const {
		return used;
	}

	std::size_t reserved_bytes() const {
		return limit + pointer_space;
	}

	const Hd_glyphs& font(bool spellbook = false) const {
		return spellbook ? spell_letters : letters;
	}

	const Hd_glyphs& reading_font(int id) const {
		static const Hd_glyphs empty;
		const auto it = reading_letters.find(id);
		return it == reading_letters.end() ? empty : it->second;
	}

	bool readable(int id) const {
		if (edition == Game::serpent_isle) {
			return id == 27 || id == 44 || id == 45 || id == 46 || id == 49;
		}
		return id == 32 || id == 49 || id == 50 || id == 51 || id == 55;
	}

	template <class Resolve>
	bool prepare(std::string_view kind, int id, int frame, Resolve resolve, bool part = false) {
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
		const bool group = id == -1 && part;
		auto panel = std::find_if(entries.begin(), entries.end(), [&](const Entry& e) {
			return e.kind == kind && (group ? !e.failed : (e.id == id && e.frame == frame));
		});
		if (panel == entries.end() || panel->failed || !limit) {
			return false;
		}
		const bool reading = kind == "gump" && readable(id);
		if ((!part || reading || kind == "browser") && !checked_letters) {
			checked_letters = true;
			std::ifstream input(directory + "/gump-font.txt");
			if (read_header(input, edition, "gump-font")) {
				used += letters.read(input, limit - used);
			}
			std::ifstream small(directory + "/spell-font.txt");
			if (read_header(small, edition, "spell-font")) {
				used += spell_letters.read(small, limit - used, Hd_glyphs::Style::spell);
			}
			using Style = Hd_glyphs::Style;
			for (auto [number, style] : {std::pair{1, Style::wood}, {3, Style::stone}, {4, Style::page}, {6, Style::brass}}) {
				const std::string name = "read-font-" + std::to_string(number);
				std::ifstream file(directory + "/" + name + ".txt");
				if (read_header(file, edition, name.c_str())) {
					used += reading_letters[number].read(file, limit - used, style);
				}
			}
		}
		auto acquire = [&](auto it) {
			auto& e = *it;
			auto* shape = resolve(e.kind, e.id, e.frame);
			if (!shape || shape->get_xleft() != e.left || shape->get_yabove() != e.above || !shape->is_rle()) {
				e.failed = true;
				return false;
			}
			if (!shape->get_detail()) {
				used -= e.bytes;
				e.bytes = 0;
				const std::size_t bytes = std::size_t(shape->get_width()) * shape->get_height() * (sizeof(Hd_cell) + sizeof(Hd_samples));
				if (bytes > limit) {
					e.failed = true;
					return false;
				}
				if (!make_room(bytes, resolve)) {
					return false;
				}
				Budget budget(std::to_string(cache_mib));
				const auto name = e.kind + std::to_string(e.id) + "_" + std::to_string(e.frame) + ".png";
				auto art = load_frame(directory + "/" + name, *shape, e.hash, 1, 2, budget,
									  (e.kind == "gump" && e.id == (edition == Game::serpent_isle ? 27 : 32)) || e.kind == "browser" || e.kind == "journal");
				if (!art || !load_color(directory + "/color/" + name, *art)) {
					std::cerr << "HD: keeping original " << name << std::endl;
					e.failed = true;
					return false;
				}
				// Use the painting's own coverage for paperdoll layers.
				// A stray transform pixel in the polearm glove frames would
				// otherwise send the whole layer through the Classic painter.
				// The indexed buffer still receives the original transforms.
				art->sampled_opacity = e.kind == "doll" || e.kind == "shortcut" || e.kind == "journal";
				// The long bookmark marks the current spell. Put its HD silk
				// in the right margin of either page, clear of names and counts.
				// Frame zero is the clickable tab for a different spread.
				// The logical RLE, including Classic placement, never moves.
				if (e.kind == "gump" && e.id == (edition == Game::serpent_isle ? 37 : 42) && e.frame >= 1 && e.frame <= 4) {
					art->left -= 21;
				}
				// The indexed companion selects the live highlights in a doll
				// painting (e.g. a gemstone or flame). Normal RGB samples
				// use indices below 224 and retain their full detail.
				// Create Soul Prism's runes use SI's live blue cycle.
				if (e.kind == "doll" || (e.kind == "button" && e.id == (edition == Game::serpent_isle ? 23 : 28))
					|| (edition == Game::serpent_isle && e.kind == "gump" && e.id == 31 && e.frame == 3)) {
					for (auto& samples : art->samples) {
						restore_cycles(samples, true);
					}
				}
				shape->set_detail(std::move(art));
				e.bytes = budget.used;
				used += e.bytes;
			}
			entries.splice(entries.end(), entries, it);
			return true;
		};
		// Doll parts and spellbook leaves request one frame at draw time.
		// Only the parent window needs to prepare the shared buttons.
		if (part && !group) {
			return acquire(panel);
		}
		// Snapshot the iteration count because acquire moves a hit to the back.
		bool ready = false;
		auto it = entries.begin();
		for (auto n = entries.size(); n; --n) {
			auto button = it++;
			if (button->kind == (group ? kind : "button") && !button->failed) {
				ready |= acquire(button);
			}
		}
		return group ? ready : acquire(panel);
#else
		(void)kind; (void)id; (void)frame; (void)resolve; (void)part;
		return false;
#endif
	}
};

inline Gump_cache gumps;

inline bool load(Game game, const std::string& dir, Vga_file& shapes, Vga_file& sprites, Vga_file& faces, std::string_view limit_mib,
				 const Progress& progress = {}, std::size_t* spare = nullptr, bool environment = true) {
	hd_environment = {};
	Hd_world_lights::shapes.reset();
	Hd_ice::cache().reset(0);
	hd_world_lights.begin(0, 0);
	if (spare) {
		*spare = 0;
	}
#if defined(PNG_SIMPLIFIED_READ_SUPPORTED)
	gumps = Gump_cache{};
	std::ifstream manifest(dir + "/frames.txt");
	if (!read_header(manifest, game, "indexed")) {
		std::cerr << "HD: missing or unsupported manifest in " << dir << std::endl;
		return false;
	}
	int loaded = 0, rejected = 0, colored = 0;
	Budget budget(limit_mib);
	// Only tagged sheets use the shared daylight colors. Never replace
	// live palette cycles, transform slots or transparency.
	Hd_cell::ramp.fill(0);
	std::ifstream ramp(dir + "/tints.txt");
	unsigned int index, rgb;
	while (ramp >> std::dec >> index >> std::hex >> rgb) {
		if (index < 224 && rgb && rgb <= 0xffffff) {
			Hd_cell::ramp[index] = (rgb << 8) | index;
		}
	}
	// Load individual actors after the shared art, against the same budget.
	// A separate manifest also keeps old readers from treating an override
	// as a replacement for every NPC using that shape.
	std::ifstream actors(dir + "/npcs.txt");
	if (actors && !read_header(actors, game, "npc")) {
		std::cerr << "HD: ignoring unsupported NPC manifest in " << dir << std::endl;
		actors.close();
	}
	// Shape numbers overlap between archives. Keep the optional lists
	// separate, but charge them to the same budget and progress meter.
	std::ifstream effects(dir + "/sprites.txt");
	if (effects && !read_header(effects, game, "sprites")) {
		std::cerr << "HD: ignoring unsupported sprite manifest in " << dir << std::endl;
		effects.close();
	}
	std::ifstream portraits(dir + "/faces.txt");
	if (portraits && !read_header(portraits, game, "faces")) {
		std::cerr << "HD: ignoring unsupported face manifest in " << dir << std::endl;
		portraits.close();
	}
	Light_materials materials;
	if (environment) {
		std::ifstream lights(dir + "/lights.txt");
		materials.read(lights, game);
		hd_environment.britannia = game == Game::black_gate;
		hd_environment.enabled = hd_environment.britannia || !materials.entries.empty();
	}
	const auto shared_rows = read_rows(manifest);
	const auto actor_rows  = read_rows(actors);
	const auto sprite_rows = read_rows(effects);
	const auto face_rows   = read_rows(portraits);
	const auto total       = shared_rows.size() + actor_rows.size() + sprite_rows.size() + face_rows.size();
#ifdef EXULT_HD_REMASTER
	const auto started = std::chrono::steady_clock::now();
	Hd_art_cache::Reader cache(dir, game == Game::serpent_isle);
	const bool verify_cache = std::getenv("EXULT_HD_VERIFY_CACHE") != nullptr;
	std::size_t hits = 0;
#endif
	const auto load_rows   = [&](const std::vector<std::string>& rows, Vga_file& archive, bool individual) {
		const bool sprite = &archive == &sprites;
		const bool face   = &archive == &faces;
		for (const auto& record : rows) {
			// Count rejected records too, including those over the memory limit.
			if (progress) {
				progress(loaded + rejected, total);
			}
			std::istringstream row(record);
			int id, frame, left, above, npc = -1;
			if (individual && (!(row >> npc) || npc <= 0 || npc > 32767)) {
				++rejected;
				continue;
			}
			std::uint32_t hash;
			if (!(row >> id >> frame >> left >> above >> std::hex >> hash) || id < 0 || id >= archive.get_num_shapes()
					|| frame < 0 || frame >= archive.get_num_frames(id)) {
				++rejected;
				continue;
			}
			auto* shape = archive.get_shape(id, frame);
			if (!shape || (individual && !shape->is_rle()) || shape->get_detail(npc)
					|| shape->get_xleft() != left || shape->get_yabove() != above) {
				++rejected;
				continue;
			}
			const std::string prefix = individual ? "npc" + std::to_string(npc) + "_" : face ? "face" : sprite ? "sprite" : "";
			const auto name = prefix + std::to_string(id) + "_" + std::to_string(frame) + ".png";
			int tiles = 1;
			row >> std::ws;
			if (!row.eof() && !(row >> std::dec >> tiles)) {
				++rejected;
				continue;
			}
			int sampling = 1;
			row >> std::ws;
			if (!row.eof() && !(row >> std::dec >> sampling)) {
				++rejected;
				continue;
			}
			if (face && (tiles != 1 || sampling != 2)) {
				++rejected;
				continue;
			}
			// SI's three Serpents and the translucent Earth Serpent occupy
			// the full conversation layer. Keep the regular portrait limit
			// for other slots, including full-screen scenes in FACES.VGA.
			const bool serpent = face && game == Game::serpent_isle && frame == 0
					&& ((id >= 293 && id <= 295) || id == 300)
					&& shape->get_width() == 320 && shape->get_height() == 200;
			std::string mode;
			row >> mode;
			bool cached = false;
			Restore restore;
#ifdef EXULT_HD_REMASTER
			restore = [&](Hd_frame& art, int w, int h) {
				cached = cache.restore(loaded + rejected, name, record, mode == "rgb", sampling, shape->is_rle(), w, h, art);
				// Development check only. Decode from source with an independent
				// budget and compare every ink and coverage bit before tagging.
				if (cached && verify_cache) {
					Budget check("64");
					auto png = load_frame(dir + "/" + name, *shape, hash, tiles, sampling, check, sprite || serpent);
					if (!png || (mode == "rgb" && !load_color(dir + "/color/" + name, *png))
						|| !std::equal(art.cells.begin(), art.cells.end(), png->cells.begin(), png->cells.end(),
							[](const Hd_cell& a, const Hd_cell& b) { return a.valid == b.valid && a.pixels == b.pixels; })
						|| !std::equal(art.samples.begin(), art.samples.end(), png->samples.begin(), png->samples.end(),
							[](const Hd_samples& a, const Hd_samples& b) { return a.pixels == b.pixels; })) {
						std::cerr << "HD: cache mismatch for " << name << std::endl;
						// Recreate the source masks before taking the normal PNG path.
						for (std::size_t i = 0; i < art.cells.size(); ++i)
							art.cells[i].valid = png && png->cells[i].valid;
						cached = false;
					}
				}
				if (cached) ++hits;
				return cached;
			};
#endif
			auto detail = load_frame(dir + "/" + name, *shape, hash, tiles, sampling, budget, sprite || serpent, restore);
			if (!detail) {
				++rejected;
				continue;
			}
			if (!face && !individual && game == Game::serpent_isle && materials.matches(id, frame, hash, sprite)) {
				hd_environment.accept(id, frame, sprite);
			}
			const bool shared = !face && !sprite && !individual && hd_environment.shared(id, frame);
			if (mode == "tint" && sampling == 1) {
				const bool water_art = shared && Hd_water::water_art(id);
				for (auto& cell : detail->cells) {
					if (water_art) {
						Hd_water::tag(cell, id);
					}
					for (std::size_t j = 0; j < cell.pixels.size(); ++j) {
						if (Hd_cell::ramp[cell.pixels[j]]) {
							cell.tinted |= 1u << j;
						}
					}
				}
			} else if (mode == "rgb") {
				if (cached || load_color(dir + "/color/" + name, *detail)) {
					++colored;
					std::string surface, animation;
					row >> surface >> animation;
					detail->clear_glass = surface == "clear";
					detail->over_transforms = surface == "glass" || detail->clear_glass;
					detail->sampled_opacity = surface == "spirit";
					if (surface == "glacier" && game == Game::serpent_isle && !face && !sprite && !individual
						&& shape->is_rle() && animation.empty()) {
						for (auto& cell : detail->cells) cell.elevation = Hd_cell::glacier;
					}
					if (surface == "solid" || surface == "roof" || surface == "lit" || detail->over_transforms) {
						const auto material = face || sprite || individual ? Hd_cell::ordinary : materials.find(id, frame, hash, surface);
						if (hd_environment.enabled && !face && !sprite && !individual
							&& static_cast<unsigned int>(id) < Hd_world_lights::shapes.size()
							&& (material != Hd_cell::ordinary || surface == "roof")) {
							Hd_world_lights::shapes.set(id);
						}
						for (std::size_t i = 0; i < detail->cells.size(); ++i) {
							auto& cell = detail->cells[i];
							cell.elevation = (surface == "roof" ? 2 : 1) | material;
							if (surface == "lit") {
								int light = 0;
								for (const auto ink : detail->samples[i].pixels) {
									const int red = ink >> 24, green = (ink >> 16) & 255;
									if (red > 197 && green > 116) {
										light += red - 197;
									}
								}
								cell.glow = static_cast<unsigned char>(light / 16);
							}
						}
					}
					// Resolve live ink after measuring daylight emission. Sea
					// glints on SI ice shelves cycle even at ground level.
					if (animation == "cycle" || animation == "cycle-all") {
						for (auto& samples : detail->samples) {
							restore_cycles(samples, animation == "cycle-all");
						}
					}
				} else {
					std::cerr << "HD: using indexed fallback for " << name << std::endl;
				}
			}
			if (shared) {
				Hd_wilderness::tag(*detail, id, frame);
			}
			// The conversation layer supplies its own translucency colors.
			// Keep those indices live even in a full-color portrait.
			if (face) {
				for (auto& samples : detail->samples) {
					restore_cycles(samples, true);
				}
			}
			shape->set_detail(std::move(detail), npc);
			++loaded;
		}
	};
	load_rows(shared_rows, shapes, false);
	load_rows(actor_rows, shapes, true);
	load_rows(sprite_rows, sprites, false);
	load_rows(face_rows, faces, false);
#ifdef EXULT_HD_REMASTER
	const auto elapsed = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - started);
	std::cout << "HD: Artwork cache " << hits << "/" << total << " frames. World load " << elapsed.count() << " ms." << std::endl;
#endif
	if (Hd_world_lights::shapes.none() || (game == Game::serpent_isle && hd_environment.world.none())) {
		hd_environment.enabled = false;
	}
	if (hd_environment.enabled) {
		std::cout << "HD: Environment enabled for " << (hd_environment.britannia ? "BG" : "SI") << "." << std::endl;
	}
	if (std::ifstream windows{dir + "/gumps.txt"}) {
		gumps.configure(windows, dir, budget.limit - budget.used, game);
	}
	auto free = budget.limit - budget.used - gumps.reserved_bytes();
	if (game == Game::serpent_isle) {
		const auto ice = std::min(free, 48 * Budget::mib);
		Hd_ice::cache().reset(ice);
		free -= ice;
	}
	if (spare) *spare = free;
	if (progress && total) {
		progress(total, total);
	}
	std::cout << "HD: " << loaded << " frames loaded, " << rejected << " skipped." << std::endl;
	std::cout << "HD: " << colored << " full-color frames, " << budget.used / Budget::mib
			  << " MiB decoded. Pack limit " << budget.limit / Budget::mib << " MiB." << std::endl;
	if (budget.skipped) {
		std::cerr << "HD: " << budget.skipped << " frames skipped for lack of space under hd_pack_limit_mib."
				  << std::endl;
	}
	return loaded != 0;
#else
	(void)game;
	(void)dir;
	(void)shapes;
	(void)sprites;
	(void)faces;
	(void)limit_mib;
	(void)progress;
	(void)environment;
	std::cerr << "HD requires libpng with simplified read support." << std::endl;
	return false;
#endif
}
}    // namespace Hd_pack
#endif
