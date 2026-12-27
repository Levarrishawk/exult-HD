# Ultima VII HD Remaster

## Install Alpha 1 on another Windows PC

Copy [Ultima-VII-HD-Remaster-Alpha-1-Setup.exe](../.hd-work/Ultima-VII-HD-Remaster-Alpha-1-Setup.exe) to a 64-bit Windows PC. This is a single unsigned offline installer. Leave at least 8 GB free on the installation drive after copying it.

1. Install your English PC copies of The Black Gate with Forge of Virtue and Serpent Isle with The Silver Seed. Keep both installed.
2. Run Setup. Check the two detected game folders or browse to the folders containing `STATIC`. Setup checks the expansion identities before writing the remaster.
3. Choose a **new** writable folder, select the optional desktop shortcut and click **Install**. Setup prepares both local artwork caches. The default destination is under `%LOCALAPPDATA%`.
4. Open the shortcut or run `Ultima-VII-HD.exe`. Both digital sound packs are included and selected automatically. The Black Gate uses `data/sqsfxbg.flx` with 117 effects. Serpent Isle uses `data/sqsfxsi.flx` with 137.

The installer includes the native player and launchers, libraries, HD packs, selector, sound effects, two introduction movies and the Black Gate ending. It creates fresh, separate game and save directories. It excludes original retail archives, personal settings, saves, developer tools and prebuilt artwork caches. To remove it, back up the saves and settings, then remove the installed folder and its optional shortcut.

The tested installer is 3,993,538,094 bytes. Its SHA-256 is `CAC4288380D7A88FF0B519E6EA6CE40A7F3B1544A142826D5D4FACF5E13E52A6`. Rebuilt executables can have different digests.

## Play on Windows

Open [Ultima-VII-HD.exe](../.hd-work/Ultima-VII-HD/Ultima-VII-HD.exe) to select a game. The direct launchers [Play-Black-Gate.exe](../.hd-work/Ultima-VII-HD/Play-Black-Gate.exe) and [Play-Serpent-Isle.exe](../.hd-work/Ultima-VII-HD/Play-Serpent-Isle.exe) select Forge of Virtue and The Silver Seed explicitly and retain each game's intro and title menu. Use **Start New Game** for character creation. Use **Journey Onwards** after creating a game.

All three launchers are native 64-bit Windows GUI programs. They display the existing graphical selector or game intro without a command prompt. Keep them beside `Exult.exe` and `exult.cfg`. Point desktop shortcuts at the new launchers. The former batch launchers are archived outside the player folder. `Exult.exe` is the engine and running it alone bypasses the launcher's portable configuration and game switching.

Press **Ctrl+Shift+H** to compare HD and Classic in play. Save first, close any open panels and press **Ctrl+Shift+M** to switch games. Confirming discards unsaved progress. The launcher waits for Exult to finish normal shutdown, then starts the selector again on exit code 42. This frees all world art, UI caches, audio and game state before loading the next game. Ordinary Quit exits. The switch shortcut requires the supplied launcher. The title menu also has its original return option.

The launcher locates the game relative to its own executable, sets `EXULT_HD_LAUNCHER` for the child and calls `CreateProcessW` directly with `-p -c exult.cfg`. Only the first direct launch adds `--fov` or `--ss`. There is no shell or intermediate window. Windows startup errors use a dialog. Exult's existing portable log handling sends diagnostics to `stdout.txt` and `stderr.txt` when available.

The mouse wheel zooms the map. **Ctrl+0** restores the configured game area with panels closed. Controls that use the wheel get the event first. Both games use Black Gate's resizable window and dynamic logical map resolution. This changes how much of the map is visible. There is no frame-rate-based automatic resolution adjustment. Keep Fast Mouse off for display-pixel cursor movement. The unified profile starts with smooth scrolling at 100, matching Trinsic.

One portable profile points to the two locally installed GOG directories. Keep those directories installed. When moving the portable folder to another PC, update the two `path` entries in `exult.cfg`. Original game archives are never copied. The unified profile starts with empty `gamedat/black-gate`, `gamedat/serpent-isle`, `saves/black-gate` and `saves/serpent-isle`. No standalone games or saves are migrated.

## Responsibilities and build inputs

On 27 December 2026 both remaster chats confirmed the shared code handoff in this checkout. Black Gate Remaster owns the Trinsic art, UI and movie sources. Serpent Isle Remaster owns its regional art, effects, characters, inventory and cinematics. Both retain their generators and standalone profiles. Integration owns shared engine changes, the renderer, launcher, unified tooling and cross-game tests. The two projects have extensive uncommitted work, including headers required to compile the player. Keep the full working tree.

| Input | Purpose |
| --- | --- |
| `.hd-work/Trinsic` | Verified BG pack, common launcher art under `data/exult-menu`, BG sound effects, intro and ending |
| `.hd-work/Serpent-Isle` | Verified SI pack and intro |
| `.hd-work/unified-sfx` | Simon Quinn's Serpent Isle Roland MT-32 effects v1.1, the downloaded archive and its readme |
| `STATIC/INITGAME.DAT` in each GOG directory | Must identify as `FORGE` or `SILVER SEED` respectively |
| `.hd-work/msys64` | MSYS2 UCRT64, GCC 16.2, Make, binutils, SDL3, libpng, zlib, Zstandard (static), Ogg/Vorbis, FreeType, libtimidity, FluidSynth and mt32emu |
| Node.js 26.15, Git, PowerShell 7 | Packaging, generation and tests. The rolls test and selector renderer use `sharp` |
| Python with Pillow and NumPy, Victorian Std Regular | Typesetting the unified logo on a fresh install or when redrawing it. Play and ordinary refreshes use the installed artwork |
| Windows Media Foundation | MP4 playback with original game sequences as fallback |

Set `HD_MSYS` to use another MSYS2 root. Optional pkg-config lookups for SDL3-image, GTK and ICU report missing packages on this machine. The engine and native tests build without those editor dependencies. The staged runtime contains the x64 player and the 23 DLLs found by following its imports. The four generated FLX files match both standalone copies byte for byte.

## Build, install and refresh

Run from the checkout root. Close the unified player before replacing installed files. For a first install with complete standalone packs, run these commands in PowerShell 7.

```powershell
# Local tool locations on this workstation
$env:NODE_PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"
$env:HD_PYTHON="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
./tools/hd/unified-sfx.ps1
node tools/hd/unified-build.mjs
node tools/hd/unified.mjs stage
node tools/hd/unified.mjs validate
```

The sound script downloads the individual [Serpent Isle MT-32 effects archive from Exult](https://exult.info/download.html) once, checks its SHA-256 and extracts two named files. The pinned hashes identify the downloads used for this build. Both games use their own `waves` entry in the expansion profile. The digital effects are enabled by default. See [Exult's sound setup](https://www.exult.info/docs.html) for the in-game audio controls. Keep the two FLX files separate because the effect numbers differ by game.

The builder uses UCRT64 GCC and windres for the native launchers. It copies current engine sources including untracked headers to `.hd-work/unified-build`. It builds FLX headers before parallel compiles and runs the native HD tests. The UCRT64 makefile handles the `bin/../include` form returned by pkg-config. Use `--clean` to build in a fresh, uniquely named directory. Set `$env:HD_BUILD` to the printed directory when staging or probing that clean build.

The unified build sets `HD_REMASTER=1` for the **Ultima VII HD Remaster** window title and Windows file properties. The three native launchers and player embed [the custom crest](../win32/ultima-vii-hd.ico). Its silver ankh, blue enamel dial and eight gold compass points follow the game selector. The 16, 20 and 24 pixel variants simplify the rim. Standard Exult builds keep their original branding.

To redraw the icon after editing its vector source, run `node tools/hd/unified-icon.mjs` with sharp available. Rebuild with `node tools/hd/unified-build.mjs` and install all four executables together with `node tools/hd/unified.mjs app`. This keeps the shell, caption and task switcher in sync. The icon is included in the repository so ordinary builds do not require sharp.

For a launcher-only update, close the unified game and run the following from the checkout. The first migration moves the old scripts into `.hd-work/unified-history` and leaves configuration, game files and saves in place. Subsequent launcher updates retain the prior native executables for rollback.

```powershell
node tools/hd/unified-build.mjs --launchers-only
node tools/hd/unified.mjs launchers
node tools/hd/unified.mjs validate
```

| Command after `node tools/hd/unified.mjs` | Operation |
| --- | --- |
| `stage` | Refresh runtime, shared data, launchers, movies and both packs. Create the config only when missing |
| `engine` | Refresh executable, DLL dependencies, matching data files and shared launcher art |
| `exe` | Replace only Exult.exe after checking the installed DLLs and FLX files still match |
| `app` | Replace the player and all three launchers in one transaction, retaining the installed libraries, data and profile |
| `launchers` | Refresh the three native GUI launchers and retire the earlier scripts |
| `menu` | Redraw the unified selector wordmark and its dimmed variant in a staging folder, verify them and install the menu |
| `bg` or `si` | Refresh the selected pack. SI also rebuilds its material, interface and font tables against the installed BG pack and current engine data |
| `cache`, `cache bg` or `cache si` | Recompile both artwork caches or just one, using the installed manifests and PNGs |
| `generate-bg` or `generate-si` | Run that generator in a fresh ignored directory and print its path |
| `bg "C:\path\to\pack"` or `si "C:\path\to\pack"` | Install a specific local candidate, leaving the other pack alone |
| `movies` | Refresh the two intros and BG ending from the standalone data folders |
| `sfx` | Verify and refresh the two Roland sound banks in data, preserving the rest of the folder |
| `rollback` | Restore the previous versions from the last replacement transaction |
| `test` | Validate the distribution and run the artwork suites including imported Avatar poses |

Updates prepare independent copies under `.hd-work/unified-next-*`. Prior components are retained in `.hd-work/unified-history`. A failed rename reverses earlier replacements in that transaction. Check the result with `validate` and the smoke test. Use `rollback` after a failed post-install check. The initial install has no prior version. The configuration, saves and current games are outside the replacement list.

Generation depends on local source art. BG starts with the existing pack to keep independent title and credits assets, runs `build.mjs` using the local portrait and UI masters, then builds the six imported Avatar sets from SI. SI uses `build-si.mjs` with the verified Trinsic pack and both original archives, preserving its palette, pixel, origin, transparency and remap checks. Neither generation step updates a standalone pack. See [the BG source notes](trinsic-hd-pilot.md) and [SI source notes](serpent-isle-hd.md).

Both generators ran in separate directories for this integration. SI's original manifest files matched exactly. The BG world manifest had 44 rows in different positions, with identical registrations and options after sorting. All other BG manifest files matched. A sample of 419 SI PNGs showed eight encoding differences with identical decoded pixels. The BG sampling exposed the older carved furniture issue. The BG team confirmed the existing `furniture.mjs` fix for the 8× input coordinates. On staging, only the affected 21 slots with roughly quarter-area coverage are drawn again using that brush. All 42 resulting indexed and full-color files matched a clean generation byte for byte. The new check measures painted coverage over visible source pixels. No standalone image was overwritten.

## Alpha 1 integration and packaging

The [Black Gate review](black-gate-alpha-1.md) supplies 135 revised frames for party poses, weapons, spell effects and Forge carvings. The [Serpent Isle handoff](serpent-isle-alpha1.md) supplies 175 regular portraits, 78 interface frames and 212 screen frames, plus the loading and credits atlases. Keep the two review directories under `.hd-work`. The integration tool checks their fingerprints, registrations, dimensions and distinct keys before building each cache. Serpent Isle's interface generator runs **before** the reviewed overlay.

The player now loads Serpent Isle's title and menu labels, six Avatar choices and name lettering, scrolling credits and quotes, and the 96-step loading palette. The spellbook restores the live blue runes on Create Soul Prism. The two original full-screen composites for Arcadion and the Guardian remain Classic. They are outside the regular portrait set.

For a new release candidate, build from the installed unified packs. Replace the example stage name with the directory name printed by the staging command. Run from PowerShell with the local tools configured as above. Stop on any failed check.

```powershell
node tools/hd/unified-build.mjs
node tools/hd/unified.mjs alpha1
$candidate = 'alpha1-stage-XXXXXX'
$env:HD_STAGE = $candidate
node tools/hd/unified.mjs test
node tools/hd/unified-probe.mjs
node tools/hd/unified-probe.mjs --run --alpha1
Remove-Item Env:HD_STAGE
node tools/hd/unified.mjs promote-alpha1 $candidate
node tools/hd/unified.mjs validate
node tools/hd/package-alpha1.mjs
```

Promotion replaces the player, three launchers and both packs together. The previous files go to `.hd-work/unified-history`. Existing data, movies, configuration and save directories stay in place. To package a verified candidate before promotion, run the packaging command while `HD_STAGE` still names that candidate. The compiler uses the same MSYS2 UCRT64 toolchain as the player. The setup program verifies the embedded payload, unpacks to a temporary sibling of the target, creates a new configuration and compiles caches against the installed PNGs before renaming the folder.

For an isolated installer test, run the setup executable with `--install-test` and three quoted, absolute paths in order, for The Black Gate, Serpent Isle and a new destination. This mode exercises the dialog and installer worker with no desktop shortcut. For a test destination under `.hd-work`, run `./tools/hd/unified-smoke.ps1 -Stage 'Alpha 1 final check' -Menu -RequireCache -Sfx -DefaultAudio` with the matching folder name. This checks the packaged sound selections without overriding the audio configuration.

The integrated build passed [68 checks](../.hd-work/alpha1-live-checks.log). The [clean installation test](../.hd-work/alpha1-installed.log) opened both digital sound packs with the shipped settings and loaded 18,723 BG and 21,066 SI frames from the locally generated caches with zero skips. The executables, libraries, movies and FLX files matched the live player byte for byte. Setup rejected swapped game folders and an occupied destination. The test used a fresh folder on the build machine with virtual audio output and disabled shortcut creation.

The [Alpha 1 probe](../.hd-work/alpha1-extra-play.log) verified the [SI menu](../.hd-work/unified-scenes-7pQsvZ/si-title.png), six [creation choices](../.hd-work/unified-scenes-7pQsvZ/si-create-0.png), 175 regular SI portrait registrations, 2,906 live [rune samples](../.hd-work/unified-scenes-7pQsvZ/si-soul-prism.png) and both digital effects mixers. The earlier BG frame warning was traced to the map terrain loader requesting frame 8 of shape 48, which has five frames. The same warning occurred before this update. The SI map survey reported five type-zero egg warnings, also present in the earlier survey. These checks use scripted scenes and separate test saves. They do not cover complete quest playthroughs.

## Alpha 1 performance

The Windows player reads a sequential, compressed `world.hdc` inside the selected game's pack. This replaces 33,070 small image reads in Black Gate and 37,218 in Serpent Isle. The two optional files occupy 2.63 GiB combined. The games retain their decoded artwork in memory with the same 8 GiB pack limit. The selector, movies, interface cache and saves are independent.

The development build creates `hd-cache.exe` and checks it against a disposable pack. The `stage`, `bg` and `si` commands rebuild the relevant cache automatically **after** copying the artwork. Keep the PNGs and text manifests. Leave `world.hdc` out of art candidates. Queuing one pack update at a time keeps the two campaigns and rollback history consistent.

Each record checks the game and format version, manifest row, filename, dimensions, sampling, file lengths and modification times. The engine still validates each original archive shape and its memory budget before accepting the cached pixels. A missing or incompatible cache uses the PNG loader. Invalid or stale records fall back to PNGs and a truncated stream falls back for the remainder. The player regenerates live effects, color cycling and masks from the original game data and artwork.

After a move that changes file times, or an edit that preserves **both** size and timestamp, run `node tools/hd/unified.mjs cache` with the player closed. The timestamp check avoids reopening every PNG on each start. Cache files are local build products. Keep only trusted packs. Backups in `.hd-work/unified-history` can contain older copies of the caches.

Use these commands from the project root with an installed build. The last command decodes the original artwork a second time to check every palette index, color sample and coverage mask, so its elapsed time measures verification work.

```powershell
./tools/hd/unified-smoke.ps1 -Menu -Reload -Sfx -RequireCache
./tools/hd/unified-smoke.ps1 -Sfx -NoCache
./tools/hd/unified-smoke.ps1 -Sfx -VerifyCache
```

For development, setting `EXULT_HD_NO_CACHE=1` disables the cache in the player. Setting `EXULT_HD_VERIFY_CACHE=1` checks restored frames against their source PNGs. Unset these variables for normal play. The smoke tests restore their caller's environment.

### 27 December 2026 timings

The [original player](../.hd-work/alpha1-before.log) and [first cache-enabled player](../.hd-work/alpha1-after.log) were timed from process start to `Game resumed` with digital effects enabled, dummy SDL drivers and disposable profiles. The test skips the title and movies. These are individual local measurements. Disk caching and concurrent work affect the results.

| Campaign | Before | With cache | With cache on restart | Cache hits |
| --- | ---: | ---: | ---: | ---: |
| The Black Gate | 47.86 s | 6.89 s | 6.86 s | 18,723 / 18,723 |
| Serpent Isle | 55.21 s | 9.05 s | 7.82 s | 21,066 / 21,066 |

The [final installed player](../.hd-work/alpha1-final.log) reached the selector in 1.06 s. Black Gate took 8.77 s to start and 9.06 s to restart. Serpent Isle took 12.27 s and 8.77 s respectively. The final start times were 82% and 78% lower than the original run. Process private memory at startup was about 4.1 GiB for BG and 5.5 GiB for SI. The [independent PNG comparison](../.hd-work/alpha1-verify.log) passed all 39,789 frames. The profile and 159 player files retained their original hashes.

The installed Alpha 1 performance build of `Exult.exe` has SHA-256 `E9FAC69AEC28777DE3B71B1C8AC9AB23D137E4658FDEBE486083CAF62B9D1649`.

In the [paired renderer test](../.hd-work/unified-scenes-SnJAlM/test.log), both versions shaded the same locked texture using the same lighting, weather and samples. Every output pixel matched in 24 views including zoom, storms, both expansions and scripted palettes. The median reduction in CPU shading time across the views was 6.5%. Each view used 21 timed runs per version with alternating order. This test excludes other frame work, GPU presentation and display synchronization. The [capture gallery](../.hd-work/unified-scenes-SnJAlM/Compare.html) shows the tested areas.

To repeat the comparison, run `node tools/hd/unified-probe.mjs --compare-rows .hd-work/alpha1-before-imagewin.cc` with a compatible pre-change copy of `imagewin/imagewin.cc`, then `node tools/hd/unified-probe.mjs --run`. The probe compares only the CPU drawing loop. Rebuilding it without the option removes timing code.

## Selector artwork

The [unified game selection screen](../.hd-work/unified-scenes-jE6N1v/selector.png) uses the same Victorian Std Regular lettering and hand-drawn Roman VII as the intros. The optional `--remaster-logo` branch of `tools/hd/build-exult-menu.mjs` calls `unified-wordmark.mjs`. It typesets the closing card with `intro/lettering.py`, takes the Ultima VII and HD Remaster lines, and applies the blue gradient and bevel from `intro/film.glsl`. Gold ornaments flank the subtitle. The splash and two-game menu use the full-color title. Longer lists and the mod picker use the 21% brightness version.

Use `node tools/hd/unified.mjs menu` to redraw after changing the typography. The renderer uses `HD_PYTHON` or `python.exe`. The regular `stage` and `engine` commands retain the four verified PNGs when the engine archive matches. The installer checks both logo registrations and the digest in `data/exult-menu/remaster.sha256`.

The 27 December check compared the regenerated default selector to all 763 original files including the manifest. All matched. The unified indexed and full-color variants changed only inside the title area, preserving the silver ankh, stars and brass dial. The [launch test](../.hd-work/unified-scenes-jE6N1v/test.log) verified both intros and returns to the selector. Exult loaded all 381 menu frames. The 160 player and configuration files retained their prior hashes.

## Renderer decisions

The common configuration starts at 320×200, point scaling at 4× in a 1280×800 window, with separate `hd_pack` and `hd_pack_si` and an 8192 MiB decoded-art ceiling. The selector uses only launcher assets. Each game section supports `hd_environment` and an optional `hd_lightning_percent` override. Set the former to `no` to compare with ungraded HD art. Legacy SI profiles default to their previous rendering. Mods and SI beta keep their original exclusions.

The installer writes a fingerprint-bound `lights.txt` in the unified SI copy. Shared rules require the same archive, shape, frame, offsets, dimensions, source data, decoded pixels, transform interpretation and manifest options. The engine checks the SI archive fingerprint before accepting a record. The installed set contains 6,390 ordinary matches, 254 walls, 15 candles, 13 hearths, eight lamps, five torch frames, one sconce and 201 sprite matches. Remapped or unmatched SI assets retain their own materials. No BG world pack is opened during SI play.

- Normal sky, daylight and twilight, geometry shadows, interior openings, cavern adaptation, moving clouds, precipitation, fog, water reflections and lightning share the renderer. The two-moon calendar remains specific to Britannia.
- Fire, smoke, embers, fireflies, pollen, falling leaves, magical emitters and equipment lights use verified shared artwork. Ice cliffs and shelf joins, animated palette slots, glass, apparitions, weather type 3 sparkles, snow and scripted lightning keep their existing paths.
- The games retain separate title art, portraits, NPC overrides, equipment, spellbooks and game-specific UI. SI keeps its original Jawbone manifest. No gameplay data, collision rules, scripts or schedules were edited.

## Serpent Isle feature inventory

The comparison is against the working Black Gate player and its installed Trinsic profile. The unified player loads all runtime dependencies from the selected game pack and common engine data. Generating the SI pack also requires the BG source material.

| Feature | Serpent Isle integration | Differences kept intentionally |
| --- | --- | --- |
| Dialogue, response choices and floating text | 158 gold and red glyphs. The native SI signatures include I, K, T and U in both faces. The bundled original font is the default | SI's full-screen faces 293–295 and 300 select red. Wrapping, click targets, placeholders and unsupported letters still use the original metrics |
| Pointer, camera and resolution | 49 HD pointers. Subpixel movement uses physical display coordinates. The compositor reuses the last world texture for cursor-only redraws. Smooth scrolling, resize, wheel zoom and reset are shared | The blocked cursor at frame 49 uses SI art and its own anchor. Frame 48 stays empty. Zoom changes the logical view and keeps the world at 4× detail |
| Daylight, night, light sources, shadows, ambient occlusion | Shared sky, indoor cutaways, light through openings, contact shadows, object shadows and underground adaptation | Britannia's moons remain in BG. SI scripted palettes, special vision and flash overrides bypass natural grading |
| Fog, clouds, rain and storms | Shared morning mist, wind, drifting cloud cover, rain impacts, wet ground and lightning. Scattered clouds leave an overlapping storm's overcast reference alone | SI snow, magical sparkles and usecode lightning keep their own behavior |
| Water, fire, vegetation, spells and equipment | Verified material matches enable reflections, firelight, embers, smoke, heat, leaf movement, pollen, fireflies and magic lights | No use of unverified BG shape numbers in SI. Per-game ice cache remains capped at 48 MiB |
| Inventory and HUD | Paperdoll background, 439 doll layers, status and health controls, containers, character panels, party portraits, shortcut bar and notebook | SI keeps its own shape mappings. Its original 21 Jawbone, tooth and checkmark entries are retained separately |
| Books, signs and spellbook | Reading fonts, stats text, page turns, bookmarks, SI spell artwork and circle labels. Shared Escape theme, confirmation controls and save browser | SI spells, charges, infinity marker and different circle numbering retain game behavior |
| Launcher and movies | Common HD selector, player, scaling, audio, intro playback and progress reporting | The painted BG title, loading artwork, credits, map and ending are game-specific. SI retains its own corresponding screens and original ending |

`tools/hd/unified-interface.mjs` emits an SI-only controls manifest in the staged copy. It resolves SI GUMPS.VGA and PAPERDOL.VGA, POINTERS.SHP, common FLX resources and the shortcut bar separately. It uses BG artwork only with matching source registration and fingerprints. For the remaining slots it runs the existing edge-aware renderer over SI pixels and its palette. The first parity build has 443 matching frames and 249 SI-derived frames. The 692 on-demand entries are outside the main world frame totals. The 26 MiB UI cache and 3 MiB pointer reservation come out of the same overall budget as the world, ice and lettering.

## Verification

The `test` command uses the local Node installation. If sharp is in the Codex runtime here, set `$env:NODE_PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules"` before running it.

```powershell
node tools/hd/unified.mjs test
./tools/hd/unified-smoke.ps1 -Baseline -Reload
./tools/hd/unified-smoke.ps1 -Game menu -Sfx
./tools/hd/unified-smoke.ps1 -Menu -Reload
./tools/hd/unified-smoke.ps1 -Menu -Sfx
node tools/hd/unified-probe.mjs
node tools/hd/unified-probe.mjs --run --brand
node tools/hd/unified-probe.mjs --run --direct
node tools/hd/unified-probe.mjs --run
```

The smoke test starts the actual executables with SDL dummy video and audio, software rendering and fresh profiles under `.hd-work/unified-test-*`. It uses `--nomenu` to initialize a disposable game and stops the process after `Game resumed`. Reload restarts against that test's current game. The probe links separate test objects, uses copied launchers, injects SDL input, bypasses the individual title menus and limits MP4 playback to three frames. It writes only test saves and captures under `.hd-work/unified-scenes-*`. Open `Compare.html` there after a successful run. Add `--reference .hd-work/unified-scenes-fkTn5r` to the full probe to include four earlier SI interface views on this checkout. Never ship `Probe.exe`.

Use `node tools/hd/unified-captures.mjs <capture-directory>` with sharp to check every display pixel in the central Classic test area and measure cursor displacement against eight other offsets. The optional second argument `.hd-work/si-check` compares five SI scenes to the standalone survey. The tests assume the initial 320×200 game area and 4× point scaling. Leave the live profile alone if it has been customized.

### Native Windows launcher checks

The [hidden Windows test](../.hd-work/unified-scenes-zbhhUR/test.log) uses the native Windows video driver. It read the exact title **Ultima VII HD Remaster** from both SDL and the Win32 window and found a 24×24 caption icon and a 48×48 application icon at the tested display scale. Windows extracted the same 32×32 image from all four executables. The installer checks all ten embedded sizes from 16 to 256 pixels. The [direct launch tests after the title change](../.hd-work/unified-scenes-b9WpEK/test.log) checked the SDL title at every start and passed both expansion intros and returns to the selector. The configuration and 159 player data files matched their pre-update hashes.

The native launchers and the player all report PE32+ x64 with subsystem 2 (Windows GUI). A disposable copy of the release in a folder containing spaces and an accented character opened both expansion listings and loaded all 381 selector frames. The observed parent of `Exult.exe` was `Ultima-VII-HD.exe`. The launcher exited when the test player closed. The release executable hash stayed unchanged.

The [native direct test](../.hd-work/unified-scenes-Wc5wBA/test.log) starts all three entry points from outside the installation directory. After each direct intro the test player requests exit 42 and checks that the common selector returns. The [in-game test](../.hd-work/unified-scenes-en4BQe/test.log) sends Ctrl+Shift+M and confirms the real dialog in BG, waits for the launcher to restart the selector, then selects SI. Both tests check the launcher's environment flag and call `GetConsoleWindow` and `GetConsoleCP` after Exult's log setup in every player process. They use SDL dummy video and audio.

### 27 December 2026 checkpoint

The [comparison gallery](../.hd-work/unified-scenes-K66dTD/Compare.html) includes seven BG views, thirteen SI views and four earlier SI interface comparisons. Each game's extra links open the staged weather, dialogue, zoom and panel captures. The [probe log](../.hd-work/unified-scenes-K66dTD/test.log) and the gallery are local files under the ignored work directory.

All three executables report Exult 1.13.1git, x86-64. The unified build uses working tree sources based on `36a930a73`. Both earlier executables reported the same build timestamp but their binaries differ. The Trinsic executable matches the root player with the recent BG shadow, fire and wilderness work. The older SI build covers its separate art, ice, NPCs, Jawbone and movie paths. Features were assessed from the handoff, source and runtime checks. The exact earlier source snapshots are unavailable.

| Player | SHA-256 of Exult.exe |
| --- | --- |
| Trinsic | `D8E7ECD3527B19F58EB85084D443B7C201457DA55EBA7F44A7121045F8F3F784` |
| Serpent Isle | `8AEF4E192F4F321BDEFA624A9ED235AD05FACA2090B7F8CFDF81B27C8E37672C` |
| Unified before SI interface parity | `898DA96252D21F159EDF07E01B9A4BD5C99379BA51050F9B4BC9580161E658E0` |
| Unified with SI interface parity | `4627D2E90804BCCA388FBFF46645D7BA8EA81235C4C9A2064163A55C69EF101D` |
| Unified with Classic zoom reset fix | `56DF0929D94B0FDB62DD748BFFC24C72189833AAD6506157532C9B09DB7FF342` |
| Unified with remaster title and icon | `86C8DDDDA211CF5276B241A625361C79362BF98C5D6975217407EA32839697FD` |

| Game | HD frames | Full color | Skipped | Decoded MiB | Standalone first / reload | Unified first / reload | Unified with SFX | Private MiB with SFX |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| FORGE | 18,723 | 14,347 | 0 | 4,064 | 94.95 / 44.21 s | 41.11 / 42.83 s | 55.25 s | 4,181 |
| SILVER SEED | 21,066 | 16,152 | 0 | 5,577 | 63.72 / 57.98 s | 219.68 / 64.94 s | 61.09 s | 5,672 |

Coverage and decoded sizes were identical across the standalone and unified tests. Only the selected game loaded. The selector took 1.82 s with audio disabled, loading 381 launcher frames and using 80 MiB of private memory. With audio enabled it took 4.45 s in the initial test and 1.09 s in the final executable. The two games opened `sqsfxbg.flx` (117 WAVE records) and `sqsfxsi.flx` (137) respectively at 44.1 kHz stereo. Both speaker icons are blue. The test uses a dummy audio output.

Times run from process launch to the first reported resume, excluding movies and title menus. Compilation, generation and concurrent test sessions affected disk and memory pressure. One earlier BG run exceeded the initial 180 s timeout, so the test now allows 420 s. Expect around a minute for a warm load on this machine and potentially several minutes on a cold start or under load. With two simultaneous SI test processes, one took 231.77 s. These observations cannot establish frame rates or a speedup.

The native HD suite and 68 artwork checks passed. The suite includes source and registration checks, palette behavior, illumination, interiors, weather, contact shadows, equipment, UI, SI overrides and the 192 imported Avatar poses. An executable refresh followed by rollback preserved executable, config and manifest hashes. A candidate with SI headers in the BG slot was rejected before installation. All four live save and current-game folders remained empty.

### Automated in-engine checks

The interface probe opens the inventory, checks both spellbook spreads and a bookmark, and renders a scripted line containing the SI-specific letter variants. It also checks the SI Jawbone and a full-screen vision. In both games a single display-pixel pointer move changed the image while the logical horizontal position stayed at 160. The test zoomed the game width from 320 to 384 and back. With simulated rain, fog and wind, the renderer reported all four expected passes for both games, covering contact occlusion, wet ground, mist and clouds.

The zoom check exposed a second scaling step after returning to Classic. The renderer kept a larger texture for reuse and treated its capacity as the current output size. The CPU and GPU fill operations now use the active presentation dimensions. The software probe checks the corners of 44,800 Classic pixel blocks in each game's first outdoor view after zoom reset.

The final capture check confirmed every pixel in all 44,800 blocks for each game. The same check failed on the earlier blurry BG image. In the hotspot region, 1,164 BG pixels and 2,647 SI pixels uniquely matched a one-pixel movement to the right. The strongest other offsets matched only 8 and 52 pixels respectively. The final probe took approximately 209 s from the end of the BG intro sample to the first pointer capture and 67 s for SI. These intervals include initialization and a save and restore. The executable smoke test measures startup alone.

```powershell
node tools/hd/unified-captures.mjs .hd-work/unified-scenes-K66dTD .hd-work/si-check
```

The copied selector launcher entered BG, selected the FOV intro, initialized a new current game and saved and restored slot zero. The confirmed switch exited the process and relaunched the menu. Selecting SI played the Silver Seed intro and successfully used slot zero again. The files were `exult00bg.sav` and `exult00si.sav` in distinct test directories. The restored actor positions matched. Both direct launchers selected the expected movie. The probe decoded three frames each of the BG intro, BG endgame and SI intro at 1920×1080. It exercised the digital mixer with effect 116 in BG and 136 in SI.

The staged map tests cover Trinsic, Britain, open country, the Isle of Fire, Monitor, Fawn, Moonshade, Gorlab Swamp, the Dream Realm, the Gwani wilderness, Furnace, the Ice Dragon Caves, the Silver Seed chamber and Sunrise Isle. Tests set the camera, clock, lift cutoff and palette directly. SI's **HD without environment** images are a control in the same engine, using the same loaded art. The Classic comparison uses the real shortcut. The original test camera included the solid roof of the Seed chamber. The nonidentical-frame assertion caught a blank image. The corrected view uses the SI team's (2628, 2573) and lift 5. The Forge view uses the expansion's (2187, 1487) map location.

The original BG street, docks and flash captures were 1920×1200. Averaging each logical pixel for comparison with 1280×800 gave mean absolute channel differences of 2.01, 3.69 and 1.63 on a 0–255 scale. The inn had a larger difference of 11.38 with different staged times. After zoom reset, the final SI Classic captures for Monitor, its tavern, Furnace, the ice caves and the Silver Seed chamber matched the standalone captures pixel for pixel outside the top-left 40×31 cursor area. The environment comparison preserved the scripted flash and the staged special dungeon palettes. Dawn mist, night grading and indoor lighting are visible changes.

### Remaining play checks

The tests do not cover a full campaign, character creation through every menu, dialogue decisions, live combat outcomes, casting and damage, quest progression, scripted endings, all possible weather combinations, hardware audio quality or continuous movie synchronization. Inventory, combat mode, dialogue, spellbook pages and map scenes are staged checks. SI-only artwork remains under the SI team's ownership. Keep the original game and expansion installed for each side.
