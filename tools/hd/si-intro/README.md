# Serpent Isle introduction

The movie follows the original retail sequence. The clock starts on black before the signature. The overnight storm, the report in the hall, the scroll, the Guardian's message and the three views of the crossing lead into the blue Ultima VII / PART TWO card. The longer Exult intro option is off for this capture.

## Play in Exult on Windows

Open `.hd-work/Serpent-Isle/Game-Menu.cmd` to watch the introduction and continue to the menu. Press **Esc**, **Space**, **Enter** or click to skip. Choose **View Introduction** to play it again. The menu launcher passes `--show-intro` for this launch only. With the profile's default **Skip Splash** setting, `Play-Serpent-Isle.cmd` starts the game directly.

The MinGW build uses Windows Media Foundation to decode the local MP4 in Exult's window. The master audio switch controls its mixed stereo track. The captions are part of the movie. The extended intro setting still applies when Exult plays the original sequence.

To refresh the installed copy after rendering, use the shared installer from the repository root with a movie-capable build of Exult in the profile.

```powershell
& .\tools\hd\intro\install.ps1 -SerpentIsle
```

The installer checks the copied file against the master and sets `<intro_movie>./data/si-intro.mp4</intro_movie>` under `config/disk/game/silverseed` or `config/disk/game/serpentisle` in `serpent-isle.cfg`. Supply `-Movie` to select a different export. When staging a fresh profile with `tools/hd/stage.ps1 -BuildSerpentIsle`, supply `-IntroMovie` with the local movie path. Restaging an existing profile preserves the installed intro.

Remove the `intro_movie` element to restore the original sequence. Exult falls back automatically if the file is missing or cannot be decoded. Mods and the SI beta keep their own introductions.

## Viewing and timing

Open `.hd-work/si-intro/output/Serpent Isle - Introduction.mp4` for the master or `Serpent Isle - Review.mp4` for a smaller copy. Both are 1920 × 1080, 60 fps, Rec. 709 H.264 with stereo AAC and nine chapters. English captions are part of the picture and follow the spoken lines, including words the game's short captions omit.

`cues.py` reads the frame delays from the local INTRO.DAT and uses the retail counts and holds from Exult's SI intro. The resulting 84.565 seconds round to 5,074 frames. The mix ends with 80 extra silent samples per channel to reach the same boundary. Cues.csv lists nominal times, nearest video frames and audio sample positions. Individual game playback times can vary with scheduling. The camera, gestures and mouth animation are new performances.

## Local workflow

Run from the repository root on the existing Windows production machine. The Python runtime needs NumPy, Pillow, ModernGL and imageio-ffmpeg. The render scripts also search the Black Gate workspace's Python packages. The graphics path uses OpenGL 3.3 with 4× multisampling and NVIDIA H.264 encoding. Fonts are Victorian Std, Vladimir Script, Bodoni MT Black, Century Gothic Bold and Garamond Bold.

```powershell
$py = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
& $py -B tools/hd/si-intro/render.py 5.38 24.8 36.6 43 62 76.6 81.6
& $py -B -u tools/hd/si-intro/render.py --movie
& $py -B -u tools/hd/si-intro/verify.py
```

The first line after the runtime selection makes proof frames at the specified seconds. The second renders both movies. Verification decodes all frames and checks the audio against the uncompressed mix at 15 positions. It also checks the chapter names, captions, motion, lighting, white flash and final fade. It saves Verification.json and a contact sheet made from the encoded master.

## Inputs

- The local game path is in `cues.py`. Keep the GOG Serpent Isle installation available when rendering.
- Three original background paintings from the built-in image generation tool are in `.hd-work/si-intro/art` alongside prompts.json. Keep that folder with the project. The animated figures, scroll, table, ship and helical pillars use procedural geometry. The Guardian uses the portrait and fitted head from the Black Gate project, driven here by the SI recording. The title uses that project's hand-drawn VII.
- The local Exult capture provides the thunder and voices on one bus and R_SINTRO on another. It uses FluidSynth with the existing GeneralUser GS soundfont. The export applies gain changes and a soft peak limiter. No speech edits or tempo changes are required.
- Existing capture/voices.pcm and capture/score.pcm under `.hd-work/si-intro` can be reused. To regenerate both, run `& $py -B tools/hd/si-intro/capture.py --build` and then `& $py -B tools/hd/si-intro/capture.py --run`. This requires the existing MinGW engine objects, local MSYS2 installation, Serpent-Isle/data, the Black Gate offline mixer in `.hd-work/intro/build/mix.cc` and its capture-gs/intro.cfg. The private capture executable uses dummy SDL drivers and writes under the SI work directory.

The movies, inputs and intermediate files live in the ignored .hd-work directory. Back them up separately from these scripts.
