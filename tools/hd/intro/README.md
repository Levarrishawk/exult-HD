# The Black Gate opening

The standalone edit runs from the first fade of “Lord British Presents” to the title. Each edition includes a 1920 × 1080 master and a smaller review encode with the same frames, seven chapters and 48 kHz stereo mix at 60 fps. Opening a movie does not require Exult.

## Play in Exult on Windows

Open `.hd-work/Trinsic/Game-Menu.cmd` to watch the installed film and continue to the game menu. Press **Esc**, **Space**, **Enter** or click to skip. Select **View Introduction** to replay it. `Play-Trinsic.cmd` still starts the game directly with the portable profile's default **Skip Splash** setting.

The MinGW build (`Makefile.mingw`) decodes the local H.264 MP4 with Windows Media Foundation. Exult presents it in the game window at its original aspect ratio. The stereo soundtrack follows Exult's master audio switch. Speech, music and effects are mixed into one track, so their separate game volume controls have no effect on the film.

After rebuilding the film, close Exult and refresh the copy from the repository root with

~~~powershell
& .\tools\hd\intro\install.ps1
~~~

The installer expects a movie-capable Exult build in the existing portable profile. It copies the Britannia master to `data/bg-intro.mp4`, verifies the copy, sets `<intro_movie>./data/bg-intro.mp4</intro_movie>` under `config/disk/game/forgeofvirtue` in `trinsic.cfg`, and adds `--show-intro` to the menu launcher. The flag overrides **Skip Splash** for that launch only. To choose another export, pass `-Movie` to the installer or `-IntroMovie` to `tools/hd/stage.ps1` when staging a profile.

Remove the `intro_movie` entry to restore the original sequence. Exult also falls back to that sequence if the movie is missing or cannot be decoded. [Serpent Isle](../si-intro/README.md#play-in-exult-on-windows) has a separate movie setting. Mods keep their own introductions. The offline capture script always records the original sequence.

## Britannia revision

The latest exports live in `.hd-work/intro/output/Britannia`. The Guardian and apparition editions remain available in their original folders. The same capture, chapter times and GeneralUser GS mix drive the two Guardian performances.

The original Exult woodland and study were used for visual comparison. The built-in image generator made four new plates under `.hd-work/intro/art`. See `woodland-desk-prompts.json` in that folder for the prompts.

* `meadow.png` frames the hills and sky in oak leaves. `monarch.png` supplies the wing markings. The renderer follows the flight coordinates, integrates the wing motion over a half-frame shutter and settles the butterfly on the VII.
* `workstation.png` provides the CRT, keyboard, mouse and shelving. The monitor, brass tacks, hanging chart and stone are composited in `woodland.glsl` with a single camera track. The hand strikes follow the sound effect cues.
* `moonstone.png` is the irregular stone. The close-up brings up the silver-blue light in its veins, with a contact shadow and a soft pool of light on the wood. The Orb captions move to the top during this part of the shot.
* `chart.py` draws `britannia.png` from original cartographic linework, place names and terrain symbols. Positions are approximate, checked against the starting locations of residents in the local game. Its decorative coastline and cotton folds are specific to this film.

To render this revision from the repository root, keep both audio captures and the art directory in place. Use Victorian Std Regular and Windows Garamond Bold.

~~~powershell
$python = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
& $python -B tools/hd/intro/chart.py
& $python -B tools/hd/intro/render.py --britannia 15 20.45 30 105.65 117.6 125
& $python -B tools/hd/intro/render.py --britannia --movie --both
& $python -B tools/hd/intro/verify.py --britannia
& $python -B tools/hd/intro/verify.py --britannia --review
~~~

## Guardian edition

Use `.hd-work/intro/output/Guardian/The Black Gate.mp4` or `The Black Gate - Review.mp4`. The folder also contains the PCM mix, cue sheet, title still and verification results. The earlier apparition edition remains in the parent directory.

The built-in image generator adapted the supplied screenshot in `.hd-work/intro/source/Guardian.png` into the transparent portrait in `.hd-work/intro/art/guardian.png`. Its prompt is in `art/guardian-prompt.txt`. The portrait fits a perspective mesh with separate brow, upper face, hinged jaw, dental arches and inner mouth. The mesh is specific to this portrait. The face presses against the surface twice before breaking through. The shader uses the depth of the mesh to displace the blue screen. The facial performance uses Exult's mouth and expression events and the level of the original speech. See `face.py`, `head.vert`, `head.frag` and `glass.glsl`.

`lettering.py` loads the installed Victorian Std Regular font from the Windows user or system font folder. The Roman VII uses separately drawn vector strokes. The closing title has three blue lines on black. “HD Remaster” appears only on this card. The earlier forest and monitor titles retain their own settings. In the stone circle, `world.glsl` keeps the red moongate rectangular while the fire moves inside. The short `Ending.mp4` excerpt starts at 02:18 and goes through the final frame.

The second capture uses the installed game's Roland MIDI through Exult's GS conversion and FluidSynth with S. Christian Collins' [GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS). The local `GeneralUser-GS.sf2` has SHA-256 `9575028C7A1F589F5770FCCC8CFF2734566AF40CD26ED836944E9A5152688CFE`. The new forest cue lasts 200 ms longer. The extra release overlaps the static, then the reverb tails crossfade during the gap before the next music cue. The original Exult clock and the speech and effects stem stay in place. The capture uses its own configuration.

To rebuild this edition with the prepared local inputs, run the following commands from the repository root in PowerShell. If refreshing both captures, first run `capture.py` as described below and then `capture.py --run-only --soundfont .hd-work/intro/GeneralUser-GS.sf2`. The render uses the saved capture folders and can run without redoing this step.

~~~powershell
$python = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
& $python -B tools/hd/intro/render.py --guardian 1.4 16 41.74 48.5 78.88 103.9 146
& $python -B tools/hd/intro/render.py --guardian --movie --both
& $python -B tools/hd/intro/verify.py --guardian
& $python -B tools/hd/intro/verify.py --guardian --review
~~~

Use `--movie` for the master, `--movie --review` for the compact file or `--movie --both` to feed both encoders from the same render. Verification also checks all four edges of the red moongate, the three blue lines and the black margins of the closing card.

## Timing and sound

The reference is this checkout's `BG_Game::play_intro` and `BG_Game::top_menu`, with the local English Forge of Virtue installation and Exult's FMOpl driver. The timings describe an offline Exult run. Hardware MIDI, the DOS release, a different language, and recordings made on other machines can have different durations. The YouTube link was not used as an audio or timing source.

The disposable build uses SDL dummy devices. It calls Exult's mixer for exactly 48 stereo samples per millisecond. It records the music output before mixing the other channels and then captures those channels separately. Exult plays the installed AdLib intro music and timbres, the voice from INTROSND.DAT, and the intro effects embedded in the local Exult data. No replacement audio was generated.

The scene clock preserves the wait intervals and rounding in `game.cc`, the inclusive 20 ms palette steps in `palette.cc`, the track-completion waits, and the speech playback test. Rendering time, input, frame skips and operating system delays are excluded. The 1.5 seconds before the credit are omitted. The quiet interval before the forest is preserved. The complete title holds for six seconds with a one-second audio fade at the end. Volume adjustments and peak control leave the audio on the same timeline.

| Scene | Start |
| --- | ---: |
| Opening credit | 00:00.000 |
| Forest music | 00:03.242 |
| Forest fade | 00:07.742 |
| Butterfly flight | 00:19.463 |
| Signal interruption | 00:32.718 |
| Speech | 00:48.064 |
| Computer | 01:41.627 |
| Circle of stones | 02:07.388 |
| Rush into the portal | 02:20.889 |
| Title fade | 02:22.315 |
| Full title | 02:23.536 |
| End of mix | 02:29.536 |

`Cue sheet.csv` includes the audio sample and nearest video frame for each major event. A frame at 60 fps spans 16.67 ms. The nearest presentation timestamp can be up to 8.33 ms from a cue. The CSV in `capture/events.csv` also records individual flight points, monitor operations and expression events.

## Visuals

The imagery is an original widescreen interpretation. The built-in image generator produced the six source plates under `.hd-work/intro/art`. The complete prompts are in `art/prompts.json`. Keep the files in that directory to preserve the framing and masks.

* `base.glsl` handles noise fields, dust, the lettering finish and the interference.
* `world.glsl` animates the butterfly, study, stone circle and title. The narrative text adapts the script cues in `gamemgr/bggame.cc`.
* `astral.glsl` draws the apparition and its orbital streams. The inner light follows the recorded voice level. The three appearances and the withdrawal use Exult's effects cues.
* `film.glsl` selects the active scene and applies the final grade.
* `render.py` prepares text masks, camera cues, audio and chapter data, then sends frames directly to FFmpeg.

## Local dependencies and rebuilding the earlier apparition edition

Use the repository root as the working directory. The render needs Python with NumPy, Pillow, ModernGL and imageio-ffmpeg, Windows Garamond, and an OpenGL 3.3 context. The local packages folder is included automatically. The default encoder uses NVIDIA H.264. Add `--cpu` to use libx264. The graphics still require OpenGL.

With the existing capture and art, run these commands in PowerShell. The first command draws stills in `.hd-work/intro/review` at the specified times in seconds. The movie commands replace the corresponding exports.

~~~powershell
$python = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
& $python -B tools/hd/intro/render.py 1.4 22 49.1 106 139 146
& $python -B tools/hd/intro/render.py --movie
& $python -B tools/hd/intro/verify.py
& $python -B tools/hd/intro/render.py --movie --review
& $python -B tools/hd/intro/verify.py --review
~~~

To refresh the timing or sound after engine changes, run `& $python -B tools/hd/intro/capture.py` before rendering. This optional step needs the local UCRT64 toolchain under `.hd-work/msys64`, a compatible built Exult tree, and the portable Trinsic profile and data. It generates two instrumented C++ files in the ignored build directory and links an independent capture executable. The source substitutions check for the expected script layout and can require review after an engine update. `--run-only` reuses the compiled probe.

Each verification decodes the full video, checks the count and selected cuts, and compares eleven audio windows to the WAV by cross-correlation. See the two verification JSON files in the output folder. These checks measure the exports against the local mix.
