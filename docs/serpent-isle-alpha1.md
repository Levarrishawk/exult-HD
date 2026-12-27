# Serpent Isle and The Silver Seed | Alpha 1 artwork

The first candidate is in `.hd-work/si-alpha1`. Open `proof/index.html` for the comparisons and `proof/audit.html` for the inventory. The comparisons are offline composites. The audit links to the unified PNGs in their original locations, so keep the current workspace layout when using that page.

## What changed

The `candidate` directory contains 84 pairs of indexed and full-color PNGs with existing SI keys. The `color` subdirectory holds the full-color partners. The indexed files retain the original masks. All names, positions, dialogue, counters, inventory contents, hit tests and game scripts come from the existing game.

| Art | SI keys | Treatment |
| --- | --- | --- |
| Six portraits | Faces 1, 2, 3, 149, 207 and 211, frame 0 | Dupré, Shamino, Iolo, Gwenno, Karnax and Thoxa. The paintings use the SI poses, clothing and 67 × 75 portrait outlines. |
| Nine spellbook circles | Gumps 28–35, frames 0–8 | Each entry has its own title, printed runes and illustration. The set uses 44 manuscript illustrations and 28 new motifs. Each backing is sampled at its own position on SI gump 38. |
| Reading | Gumps 27 and 46 | The book has a higher top edge. The plaque has a wider writing area with the corner screw proportions preserved. |
| Body container | Gump 48 | The skull and blackwood frame use SI's dark sockets. The BG source has two bright cycle pixels here. |
| Peace and combat | Button 41, both frames | Spread-winged dove and flaming sword, drawn inside SI's two different button outlines. |
| Blocked path | Pointer 0, frame 49 | “Can't get there” stays on three lines around the original (15, 9) hotspot. |

The separate `screens` directory contains 212 PNG pairs, two manifests, the roll type atlas and the loading atlas. These files need shared player support. The Silver Seed plate leaves space for live menu options and the creation screen. Both label states, the arrow, two sets of 94 name glyphs and all four credit pictures are included. The blue field uses circular interpolation of the original SI plasma indices with finer turbulence. Progress controls occupy the bottom 400 rows, copied from the unified loader. The four previews are samples from one cycle.

## Audit of the pre-installation reference

* `faces.tsv` covers all 175 registered regular portraits. The source hashes include nine repeated frames and no exact BG matches. Twenty-nine use indices 224–254, which require palette review. Four full-screen serpent images (293–295, 300) have HD art. Arcadion (256, slot 253) and Guardian (296, slot 246) remain Classic. Treat these as composites until the renderer handles their special ink.
* `interface.tsv` covers 692 controls and 21 Jawbone-related entries. Of the 713, 445 share a BG source fingerprint and both PNG files byte for byte. The 268 others comprise 172 doll layers, 71 spells, 19 Jawbone layers, three panels, two combat buttons and one cursor. Conjure alone matched the BG manuscript before this pass. The whole spellbook now follows one layout.
* `gaps.tsv` classifies 445 unregistered frames independently of the interface count. It records 165 solid fills, 51 effect markers, 32 path markers, eight triggers, seven cutaways, four wall transforms, two registrations, two light masks, one script container, nine retail sprite fragments and two full-screen composites. Fifteen further shapes use only high slots and 32 use a single ink. Those observations do not establish their purpose. The other 115 need contextual review. No gap was promoted to visible art here.

## Rebuild and verify

Use the English GOG installation with The Silver Seed, the pre-installation unified reference and the original local masters. Run in the repository root. The tested environment used Node 26.15.0, sharp 0.35.5 and the Windows fonts used by the existing artwork tools. Set `NODE_PATH` only if sharp is outside the Node search path.

```powershell
$env:NODE_PATH = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
$game = 'C:/Program Files/GOG Galaxy/Games/Ultima 7 - Serpent Isle'
node tools/hd/si-alpha1.mjs $game audit
node tools/hd/si-alpha1.mjs $game paint
node tools/hd/si-alpha-screens.mjs $game
node tools/hd/si-alpha1.mjs $game test
```

Keep the following local inputs with the working copy. The painted masters are outside source control.

* `.hd-work/si-alpha1/sources` holds six portrait PNGs and the title painting produced with built-in ImageGen using the local game art. It includes `prompts.json` and `title-prompt.json`.
* `.hd-work/{spellbook,readables,containers,rolls}/masters` supplies the shared paintings. The builders read `.hd-work/Ultima-VII-HD/packs` and `.hd-work/Ultima-VII-HD/data/exult.flx`. They only write under `.hd-work/si-alpha1`.
* Run the audit against the original unified reference. Its assertions deliberately detect changed masks, palette coverage and counts. A later promoted pack will have different artwork. Keep the pre-installation reference for comparisons.

`candidate.tsv` and `screens.tsv` record output fingerprints. Tests match source fingerprints and origins, PNG dimensions, indexed coverage and alpha, all 42 Soul Prism ink centers and the 19 × 6 counter area on every spell. Mass Awaken is a 15-row frame with a lower origin. The screen build checks the SI label signatures, both credit font sources, logo order, all six Avatar positions, four distinct phases, the 96-step wrap and the decoded loading controls.

## Integration handoff

1. Apply the contents of `candidate` over a disposable SI pack **after** unified interface generation and **before** cache generation. Preserve the existing SI manifests. The overlay has no `world.hdc`. Running the normal interface builder after the overlay would overwrite the spell and panel refinements. The six face replacements go through the world loader. The other 78 frames use the interface loader.
2. In `hd_pack.h`, consider restoring cycles for SI gump 31 frame 3 only. Its indexed runes retain slots 224–231. Until the player restores these, the color partner displays cobalt ink. Do not enable cycles globally.
3. Stage `screens` separately once the shared code accepts SI. `Game::show_menu` and `Hd_menu::Bindings` currently select BG. Use the SI path and header, accept shape 25 in both states, and bind SI face 0 frames 0–5 for `SI_Game::new_game`. SI uses built-in menu font **17** or local MAINSHP 9. The existing BG font 16 differs in its ink signatures.
4. The estimated decoded menu size is 21,046,824 bytes. Creation needs **9,493,144 bytes** for six Avatar frames and one name font, above the current 8 MiB allowance. Allow 10 MiB for SI creation or bind just the selected portrait. Credit pictures fit in 22,990,044 bytes. Estimates use the current 22-byte cell and 64 four-byte samples per pixel.
5. In `gamewin.cc` and `hd_loading.h`, retain SI's palette 1 and rotate slots 16–111 over 96 steps. Preserve Classic and beta loading, fades and the no-progress save-restore path. The file keeps the existing 1280 × 1200 RGBA phase/brightness and controls format.
6. In `txtscroll.cc` and `hd_rolls.h`, accept the SI rolls header and SI picture 2. SI's credits request pictures **3, 1, 2, 0** from MAINSHP 20. The English copyright escape ends in MCMXCIII. Keep source text, special-character remapping, timing and unlocks live.
7. After integration, test the menu, character entry, credits, loading, conversation, books, plaque, body, combat toggle and blocked pointer. Check the spellbook with counters, bookmarks and the Soul Prism cycle. Verify Classic fallback, save isolation and the regenerated cache. The isolated artwork checks do not cover in-game rendering.

## Remaining 169 regular portrait frames

[The portrait builder](../tools/hd/si-portraits.mjs) produces a second overlay under `.hd-work/si-alpha1/portraits`. It leaves the first 84 pairs untouched. Open `portraits/proof/index.html` to search all 175 regular portraits, filter the two passes or compare both versions of a frame. The six full-screen scene entries are outside this count.

| File under `portraits/proof` | Contents |
| --- | --- |
| `avatars.png` and `tattoos.png` | The six original Avatar choices and the same paintings with the Monitor cheek diamonds. Each group shows the unified reference above the candidate. |
| `cantra.png` | Retail face 64 with nearest-neighbor enlargement, unified reference and new portrait. The child's off-center pose, headband, high steel collar and auburn hair follow the SI original. |
| `lydia.png` | Unified face 72 and corrected pose. The torso turns toward the viewer's left. The green tattoos follow the skin over her collarbone and nearer shoulder. The original draft is excluded from the overlay. |
| `runes.png` | Blank automaton and seven separate forehead insignia. |
| `effects.png` | Six daylight examples with palette steps 0, 2, 4 and 6 from left to right. The static gallery shows the full-color partners without palette rotation. |

The 169 entries use 139 selected painted masters plus individual ink work and one procedurally drawn Wisp. Nine duplicate registrations reuse identical PNG pairs, including the three companion clones. The six tattooed Avatars, seven marked automatons, three pikemen and four Black Sword states share paintings within each group. The registration step preserves the original source hashes, signed positions, pre-installation transparency masks and all 6,669 source cells with live inks across 29 frames. It reserves each cell's center sample for the original palette index and varies the surrounding coverage to keep the underlying brushwork visible. The check covers a 24-step combined palette period. Head and garment changes for Frigidazzi and Batlin share the same facial pixels between costume states.

Run from the repository root with the same Node environment and `$game` as above.

```powershell
node tools/hd/si-portraits.mjs $game avatars
node tools/hd/si-portraits.mjs $game build
node tools/hd/si-portraits.mjs $game test
```

The optional `avatars` command builds only the first six choices in `portraits/avatar-check`. The full build reads the initial `faces.tsv`, first candidate, unified SI pack, GOG archives and `portraits/masters`. Keep the master PNGs and their per-image JSON files. Built-in ImageGen supplied the paintings from the local SI portraits and style references. `portraits/prompts.json` groups the selected prompts. `masters/lydia.png` is the corrected source for face 72. `masters/face72_0.png` is the earlier draft used as its facial reference. The separate `test` command verifies the PNGs, source registrations and `portraits/candidate.tsv` against the saved results.

### Portrait integration

Apply **only** `.hd-work/si-alpha1/portraits/candidate/` over a disposable SI pack together with the initial `.hd-work/si-alpha1/candidate/` overlay. Their 169 and 84 PNG pairs have disjoint keys. Preserve the existing manifests, then let integration regenerate the cache. The first and second passes together supply 175 regular portraits and 78 interface frames. No screen artwork, settings, saves or cache files are included in either overlay. The regular portrait loader already supports these keys. The separate front-end work above is still needed for HD character creation.

Before promoting the result, check the six Avatar choices, Monitor tattoos, Cantra, Lydia, the automaton clues, the Wisp, the Black Sword and the Silver Seed portraits in the player. The offline gallery cannot verify live dialogue layout, fading or game-specific transitions.

## Remaining art

Review the SI paperdoll layers, Jawbone and teeth in play. Use the source review to investigate world shapes in their original locations, especially creature poses, magic and quest items in Silver Seed areas. Keep the remaining full-screen composites and endgame scenes separate from the portrait pipeline.
