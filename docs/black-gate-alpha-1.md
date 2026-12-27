# Black Gate Alpha 1 artwork review

The candidate is a local review build of The Black Gate with Forge of Virtue. It uses the unified Black Gate PNG pack as the comparison point, including the existing furniture corrections. The standalone and unified installations, engine, settings and player saves are unchanged.

## Inspect the candidate

Open `.hd-work/bg-alpha1-review/Compare.html` in the workspace. Seven panels compare artwork and eleven captures show the game running in the test player. The pose sheets combine the registered artwork with the original game offsets. Use the Forge comparison to judge the new carvings in the chamber at gameplay scale.

| Area | Frames changed | What to look for |
| --- | ---: | --- |
| Avatar bodies 721 and 989, Iolo 465, Shamino 487, Dupre 488 | 110 | Gauntlets at the weapon grip, plate joints, cloak stitching and leather seams across poses. Shamino's overhead pose 487/9 recovers four samples inside the original outline to meet the stock. |
| Ranged weapons 597, 598 and 606 | 9 | Firing frames 2–4 have continuous stocks, curved limbs and more consistent grips. Resting artwork stays in place. |
| Black Sword 707 | 5 | A longer pommel meets the hand in frame 1. The opening between the two sections and the cycling blue accent remain visible. |
| Casting effect 859 | 8 | Strands of light and spark centers follow the original transparent gaps. |
| Forge carvings 854 | 3 | Frames 14–16 distinguish the face, hood, sword, armor and fabric folds in the stone. |

## Evidence and limits

- The source audit matched 12,309 world frames, 5,892 NPC frames, 302 portraits and 220 sprites to the game data. This count excludes separate interface packs and on-demand Avatar variants. Low coverage in spray, glass, narrow panes and spell effects was reviewed before deciding to preserve the transparency.
- Staged grip checks found 40 misses in the reference, with 32 on shape 598, one on 606 and seven on 707. The candidate passes all 230 checks. The test uses the engine's weapon frame mapping and the original `WIHH.DAT` offsets. It looks for contact within one supersample in a 4.25 logical pixel radius, limiting the Black Sword check to the pommel side of the opening in frame 1. Some combinations are equipped for testing only. This checks local contact, not the timing of a complete attack.
- The 66 Black Gate suites passed, including party silhouettes and head alignment, equipment, artifacts, effects, portraits, curb orientations, paving, wheel ruts, caves, coastal transitions and roofs. Sampled street, inn, dock and forest scenes did not show a repeatable terrain defect that warranted repainting.
- A disposable copy of the instrumented unified player ran with dummy SDL drivers and a private profile. It loaded 18,723 frames from PNGs with zero cache hits and zero skips, restored an isolated save, exercised audio, cursor movement, zoom and reset, and rendered daytime, night, storm and Forge scenes. These are automated gameplay captures at selected camera positions. There was no interactive playthrough.
- The player emitted `Shape::store_frame: framenum >= frames.size() (8 >= 5)` in the test runs. The warning at `shapes/vgafile.cc` does not identify the affected shape. The scene run completed. Integration should trace the caller and shape in a reference run before attributing it to any pack.
- Still to inspect in live play are reflected attack directions, rapid weapon swaps, casting timing in battle, additional party variants and a complete Forge quest run.

## Recheck and handoff

From the repository root, with the last argument pointing to the installation containing `STATIC`, run

```powershell
node tools/hd/audit-bg-grips.mjs .hd-work/bg-alpha1-review/candidate "C:\Program Files\GOG Galaxy\Games\Ultima 7"
```

The review directory is ignored by Git. It holds the following local outputs.

| Path under `.hd-work/bg-alpha1-review/` | Contents |
| --- | --- |
| `candidate/` | Complete PNG pack for integration review. It deliberately omits `world.hdc`. |
| `trial8/` | Only the 135 changed indexed and color pairs, 270 PNGs in total. |
| `verified.csv` | Per-frame sample differences, alpha changes and SHA-256 hashes of both images. |
| `audit-summary.txt`, `baseline-grips.log`, `suite.log`, `alpha1/` | Source audit, reference failures, test suite log and isolated player evidence. |

All 18 text files match the reference byte for byte. Of the 135 changed pairs, 124 preserve alpha exactly. The nine firing frames, the Black Sword pommel and Shamino's overhead pose account for the other eleven. All 228 reserved palette samples checked in the changed artwork retain their indices.

For integration, verify the candidate or apply the hashed delta to a matching reference in staging. Generate a fresh cache from the approved PNGs and repeat the player checks with that cache. The standalone pack does not contain this candidate.
