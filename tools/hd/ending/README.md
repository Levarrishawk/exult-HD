# The Black Gate ending

The HD movie covers the victory sequence through the Serpent Isle epilogue. It runs 116.4 seconds at 1920 × 1080, 60 fps with 48 kHz stereo. The film, cue sheet, validation report and preview sheet are under `.hd-work/ending/output`. The movie works both as a standalone file and inside the Windows MinGW build of Exult.

The timing follows the opening hold of 240 frames at 70 ms and the score and speech entrances of the first animation in `BG_Game::end_game`. The first two recordings start at 27.161 and 30.941 seconds. The final speech starts at 46.4 seconds. The edit gives the last recording room to decay and holds the epilogue cards for 12, 10, 10 and 8 seconds including fades. The verification script compares the encoded track with this edit's stereo mix. It does not measure synchronization against a particular real-time playthrough.

## Play in Exult

Both Trinsic launchers use the same ending. Winning The Black Gate plays the HD movie, followed by the live completion-time screen and normal credits. Press **Esc**, **Space**, **Enter** or click to skip the movie and the time screen. The original failure sequence stays separate. **End Game** in the game menu replays the film after the normal unlock and returns to the menu without displaying a play time. The installer never creates or changes the unlock flag.

The player follows the master audio switch. Subtitles are part of the picture and the soundtrack is premixed, so separate speech, effects and music controls do not affect the movie. The original ending remains available automatically if the file or decoder is unavailable. Mods and Serpent Isle keep their own sequences.

To refresh the movie, close Exult and run the installer from the repository root after exporting and checking the new master.

~~~powershell
& .\tools\hd\ending\install.ps1
~~~

The installer expects a movie-capable build in the existing Trinsic profile. It adds `<endgame_movie>./data/bg-endgame.mp4</endgame_movie>` under `config/disk/game/forgeofvirtue` in `trinsic.cfg`. Remove this entry to restore the classic ending. To choose another export, pass `-Movie` to the installer or `-EndingMovie` to `tools/hd/stage.ps1`. On the same NTFS volume, the file in `data` and the master are hard links to the same bytes. Editing either file in place changes both. A source on a different drive is copied.

## Local assets

* `.hd-work/ending/art/hall.png` and `parts.png` were created with the built-in image generator. `prompts.json` records the prompts. The hall provides the background for the stone floor, pillars and torch lighting. The Black Gate is separate geometry in front of the wall.
* The portrait texture in `.hd-work/intro/art/guardian.png`, the rig in `tools/hd/intro` and installed Victorian Std and Garamond fonts are shared with the opening.
* The local Exult mixer supplies the Guardian speech from the installed `ENDGAME.DAT` and two tracks from `ENDSCORE.XMI` via FluidSynth and the opening's GeneralUser GS instrument bank. `sound.py` adds air, impacts, falling stone and distant surf. `sequence.py` checks the story text against `data/exultmsg.txt`.
* The source also uses the local Python runtime, packages in `.hd-work/intro/packages`, OpenGL 3.3 and FFmpeg with the NVIDIA H.264 encoder. Local art, renders and capture products stay in the ignored work directory.

## Rebuild

Run the following in PowerShell at the repository root. The first command after setting the Python path is only needed to recapture the two PCM stems. It uses the existing local menu build, `.hd-work/intro/build/mix.o` and the FluidSynth capture profile from the opening.

~~~powershell
$python = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
& $python -B tools/hd/ending/capture.py
& $python -B tools/hd/ending/render.py 3 19.5 23.8 27.6 31.88 48.5 82 111
& $python -B tools/hd/ending/render.py --movie
& $python -B tools/hd/ending/verify.py
~~~

The stills pass writes only to `.hd-work/ending/proof`. The movie pass regenerates the mix, chapters and cue sheet and replaces the standalone MP4. The verifier decodes the whole film, checks the rectangular silhouette and transitions, then measures audio offsets at 13 points.

