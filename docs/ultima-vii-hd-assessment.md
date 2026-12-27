# Ultima VII HD · Native 2D artwork in Exult

**Architecture review for The Black Gate · 13 December 2026**

Unofficial, noncommercial fan project. This project is not endorsed by or affiliated with EA or its licensors. No Origin Systems endorsement is implied.

**Decision requested** — Authorize phases 0–1 of a limited 4× feasibility study with original test patterns. Reserve the Trinsic art budget until the renderer, compatibility tests and rights review pass. Keep 8× as a supported asset density in the design and a stress test in the study.

## Recommendation

Native HD artwork looks feasible in this revision. Exult knows the original frame, its anchor, the order of overlapping objects and which roofs to omit. By the time a scaler runs, most of that information has disappeared into one byte per pixel. **Resolve replacements while painting, then compose them at high resolution before display.** Keep Exult's indexed image intact as the source for game behavior, classic output and difficult effects.

Three findings determine the design.

1. **A shape hook alone misses the ground.** Flat terrain is cached as a whole chunk before the screen draw. Capture the chosen tile identities when building that cache, including substitute tiles under run-length encoded scenery.
2. **A second render can change the game.** An NPC paint can resume a schedule. Animated object paints request animation. Capture the existing traversal once. Compare two presentations of its result without calling game paint routines again.
3. **Colors have behavior.** Some indices rotate. Others transform the previous pixel when a particular paint mode is active. A full-color PNG alone cannot describe those operations. Keep actual palette indices for animated regions and an exact indexed fallback for unvalidated effects.

The first deliverable after review should be a diagnostic build that can explain any visible pixel and prove that an empty pack leaves Classic unchanged. The highest-risk experiment is a mixed stack of HD terrain, a partially transparent HD object, an original foreground object and a palette effect while scrolling. A standalone HD portrait would prove much less.

**Measured starting point.** The [installed game survey](#measured-gog-archives) found 12,464 nonempty world frames in Black Gate with Forge of Virtue. Just three shape/frame pairs account for 423 of 1,000 terrain cells in the [Trinsic starting sample](#trinsic-starting-sample). Start there before scaling production.

**Effort estimate.** The first decision point requires 3–6 engineering and QA person-weeks. The integrated pilot totals 10–19 engineering and QA person-weeks plus 4–9 art and review person-weeks, including that first stage. Full production depends on actual frame counts, artist throughput, permission and measured performance.

**Reading guide** — [Source findings](#source-findings) · [Prior work](#prior-work) · [Pack contract](#pack-contract) · [Rendering](#rendering) · [Effects](#color-animation-and-effects) · [Inventory](#artwork-inventory) · [Workflow](#production-workflow) · [Art direction](#art-direction) · [Pilot](#proof-of-concept) · [Tests](#acceptance-tests) · [Costs](#performance-and-memory) · [Roadmap](#roadmap-and-effort) · [Rights](#distribution-and-rights) · [Model](#independent-compositing-check)

**Scope and evidence.** I reviewed the Windows checkout of `Levarrishawk/exult-HD` on `master`, [commit 36a930a737fefc5de29d2ea1e89200fb1123fdb9](https://github.com/exult/exult/commit/36a930a737fefc5de29d2ea1e89200fb1123fdb9), the same commit as upstream `exult/exult` master at inspection. The configure version is `1.13.1git` ([configure.ac:3][]). Source links below are pinned to that revision. I inspected the reachable Git history, upstream heads, selected branch changes, public issue searches, documentation and community reports. I counted metadata in repository files and ran the independent model in the appendix. In a subsequent read-only survey I checked the two supplied GOG installations and measured physical archives and Trinsic placements. I did not build or run the game, measure a GPU, modify the engine or produce game art.

**Evidence convention** — Source findings and prior work describe observed code, history or explicitly attributed claims. The inventory separates counts from estimates. The design, budgets, thresholds and schedule in the other sections are proposals for review. They describe work still to be proven.

## Source findings

### From installed data to a draw call

| Stage | Verified behavior and source | Engineering consequence |
|---|---|---|
| Game and mod selection | `BaseGameInfo::setup_game_paths` assigns static, patch, save and game-data aliases. BG, FoV, SI and SS are distinct recognized configurations. [gamemgr/modmgr.cc:56–88][] · [gamemgr/modmgr.cc:1240–1243][] · [fnames.h:39–59][] | Keep graphics selection outside the mod and save namespace. A graphics toggle must never switch a gameplay mod. |
| Archive resolution | `Shapes_vga_file::init` loads the base and optional patch. `Vga_file::load` handles FLEX sources or a single shape. `Shape::read` scans sources in reverse for a populated shape directory entry. [shapes/shapevga.cc:974–981][] · [shapes/vgafile.cc:1240–1278][] · [shapes/vgafile.cc:910–974][] · [files/Flex.cc:100–145][] | Classic patches operate at shape granularity. Apply an HD decision per frame **after** normal resolution. Respect the engine’s missing-frame result even if an earlier archive contains more frames. |
| Archive identity | `ShapeFile` distinguishes shapes, gumps, paperdolls, sprites, faces, engine/game FLEX and shortcut art. `Shape_manager::load` also sets up optional SI imports, additional faces and selectable font sources. [shapeid.h:39–52][] · [shapeid.cc:150–304][] · [data/bg/shape_files.txt:11–71][] | A number such as 4 is ambiguous without its namespace. Imported slots can map to another real number. Fonts need their own identifier. |
| Frame identity and caching | `ShapeID` holds file, shape, frame and transform. `Shape_manager::cache_shape` uses a per-file map keyed by the number pair and caches a frame pointer and translucency flag. Imported lookups can fail. [shapeid.h:228–283][] · [shapeid.cc:552–587][] · [shapes/vgafile.h:357–381][] | This is a useful key boundary. A pointer alone loses identity and can expire after a reload. Preserve the original null/empty outcome. |
| Frame decoding | `Shape_frame::read` recognizes run-length encoded (RLE) frames via length and header, otherwise reads raw 8×8 tiles. It accepts a padding case. Bad RLE can become a blank. RLE contains positioned literal and repeat spans. [shapes/vgafile.cc:398–449][] · [shapes/vgafile.cc:501–553][] · [imagewin/ibuf8.cc:516–596][] | Reuse the decoder. Retain span coverage separately from color. Classify flats from data, including modded IDs outside the historical range. [shapes/vgafile.h:417–423][] · [docs/flat_shapes.md:1–9][] |
| Reflection | Flat frame numbers are masked to five bits. For RLE, a request beyond the stored count with bit 5 set can synthesize a diagonal reflection. `reflect` swaps the pairs of extents and transposes the image. [shapes/vgafile.cc:68–125][] · [shapes/vgafile.cc:857–877][] · [shapes/vgafile.cc:967–974][] | Resolve a real frame 32 first. A blanket horizontal flip or a universal `frame & 31` corrupts results. Validate asymmetric images and origins. |
| Geometry | The tile is 8 logical pixels, the chunk 16×16 tiles. `Shape_info` has separate footprint and lift data, including a reflection exception. `Map_chunk` and pathfinder clients check world blocking. [exult_constants.h:27–38][] · [shapes/shapevga.cc:748–811][] · [shapes/shapeinf.h:752–767][] · [objs/chunks.cc:1027–1089][] · [paths.cc:105–131][] | Keep constants, TFA data, volume, path costs, map formats and scripts unchanged. Replacement bounds cannot drive physics. |

### Terrain, world and interaction

**The ground has two paths.** `Game_map` reads terrain definitions and chunk references ([gamemap.cc:110–133][], [gamemap.cc:206–238][]). `Chunk_terrain::paint_tile` copies flat pixels into a 128×128 indexed buffer. Under RLE terrain it may choose a nearby flat, excluding one void case during the neighbor search, then search the whole chunk. `render_flats` uses a bounded queue ([objs/chunkter.cc:86–133][], [objs/chunkter.cc:248–267][]). `Map_chunk::set_terrain` also creates objects for RLE entries, including animated ones ([objs/chunks.cc:702–741][]). A second independent pass over the map's nominal tile IDs would miss the selected underlay and risk drawing RLE terrain twice.

**The draw order is already computed.** `Game_render::paint_map` paints cached flats, flat RLE objects, then nonflat chunks on diagonals. `Map_chunk::add_dependencies` establishes ordering, including neighboring chunks. `paint_object` applies the lift cut, stamps `render_seq`, visits dependencies, then paints the object. The camera's roof check and the minimum of two skip levels control visibility. Dungeon blackness is a later fill, with a distinct ice case. [gamerend.cc:220–278][] · [gamerend.cc:520–617][] · [objs/chunks.cc:747–869][] · [objs/chunks.cc:905–928][] · [gamewin.cc:1114][] · [gamewin.h:622–633][] · [gamerend.cc:648–708][]

**Placement and selection share the original frame.** Width and height are inclusive sums of opposing signed extents. `Get_shape_location` projects the tile relative to scrolling, including wrapping, a one-pixel bias and four pixels per lift on both axes. Actor, barge and smooth-scroll adjustments follow. `find_object` checks visibility, rectangle, findability, `has_point` and ordering/transparency. The RLE test even tolerates one horizontal pixel beyond a run. Replacing it with an alpha threshold would change clicks. [shapes/vgafile.h:124–147][] · [gamewin.cc:1226–1310][] · [gamewin.cc:2091–2144][] · [shapes/vgafile.cc:761–797][]

**Painting has side effects.** Ordinary objects forward their computed anchor to `paint_shape`. Actors may disappear, undergo transformation, force translucent painting, add separately positioned equipment, then receive status outlines. A dormant `Npc_actor::paint` can queue a schedule and register proximity. `Animated_object::paint` calls `want_animation`. Full-window paints also update lighting. This rules out speculative extra traversals, even for benchmarking. [objs/objs.cc:959–964][] · [actors.cc:2089–2155][] · [actors.cc:5144–5158][] · [objs/animate.cc:592–595][] · [gamerend.cc:394–410][]

**There are two animation mechanisms plus palette cycling.** Walking steps consume `Frames_sequence` selected by the actor. Frame zero in a sequence is the rest entry and the loop returns to entry one. Object animators support time-synced, hourly, non-looping, looping and random choices. BG reads animation data from TFA even though the text override section is empty. Never infer a loop just from consecutive stored frames. [actors.h:849–855][] · [actions.cc:294–309][] · [frameseq.h:36–48][] · [objs/animate.cc:320–451][] · [shapes/shapevga.cc:784–805][] · [data/bg/shape_info.txt:231–272][]

### From paint to display

| Subsystem | Verified implementation | What to preserve or extend |
|---|---|---|
| World buffer | `Game_window` installs `Image_window8` and a static shape target. `Image_buffer8` writes bytes directly in optimized loops. Some calls are explicitly class-qualified. [gamewin.cc:327–332][] · [imagewin/iwin8.h:92–145][] · [imagewin/ibuf8.cc:516–596][] | An RGBA loader or a subclass overriding `copy8` cannot intercept every writer. Add an optional observer inside the actual write paths. |
| Damage and scrolling | `paint` sets clips and uses guard bands. `paint_dirty` repaints a box. A one-tile scroll can copy existing pixels and repaint only a strip. [gamerend.cc:328–393][] · [gamerend.cc:624–632][] · [gamewin.cc:1652–1739][] · [imagewin/imagewin.cc:1223–1305][] | Retain visible HD state between calls. Handle copies, partial clips, offsets and surface resets. A fresh list of draws on each `show` is insufficient. |
| CPU and GPU scaling | Point, Bilinear, SaI, HQ, xBR and ScaleFX are among the choices. `show` can use a GPU path or CPU conversion and fill. `show_scaled_gpu` consumes `draw_surface` plus a damage rectangle. [imagewin/imagewin.cc:82–98][] · [imagewin/imagewin.cc:947–1026][] · [imagewin/imagewin.cc:1045–1121][] · [imagewin/imagewin.cc:2438–2527][] | These filters see a flattened indexed scene. Preserve them for Classic. Feed already resolved HD pixels into presentation before the world is drawn to screen. |
| Hardware | This checkout checks for SDL3. It requests high pixel density, attempts an SDL GPU renderer under a version and capability guard and falls back to `SDL_CreateRenderer`. [configure.ac:479–503][] · [imagewin/imagewin.cc:616–718][] · [SDL GPU renderer API](https://wiki.libsdl.org/SDL3/SDL_CreateGPURenderer) | Native HD need not depend on the optional SDL 3.4 GPU scaler. Reuse the renderer, resource lifetime, resize handling and display transforms. |
| Layers | `push_render_target` changes both window and shape destinations. `create_layer` still allocates INDEX8. Layers are ordered by stable z sort, can have independent scale, palette, alpha and destinations, and are drawn after the world. [gamewin.cc:544–553][] · [imagewin/imagewin.cc:1656–1678][] · [imagewin/imagewin.cc:1906–2007][] · [imagewin/imagewin.cc:2181–2340][] | Support a high-density texture per selected layer inside the current compositor. The z order of a world sprite cannot be expressed by putting all HD art in a top layer. |
| Portraits and conversation | Faces, text and choices use a 320×200 layout and separate background. Both Avatar and NPC portrait sites eventually pass a raw frame to `sman->paint_shape`. [usecode/conversation.cc:205–328][] · [usecode/conversation.cc:733–768][] · [usecode/conversation.cc:912–924][] | Pass the known face ID at both call sites. Preserve the current forced paint flags, layout, text and input mapping. A `ShapeID`-only interception misses these faces. |
| Other UI and effects | Gumps have layer-aware input and composition. Paperdolls combine multiple shapes. Dragged items, cursor and text can use distinct layers. World effects precede later UI work. [gumps/Gump_manager.cc:181–214][] · [gumps/Gump_manager.cc:287–339][] · [gumps/Gump.cc:265–290][] · [gumps/Paperdoll_gump.cc:379–410][] · [drag.cc:297–342][] · [mouse.cc:214–226][] · [effects.cc:1307–1356][] | Key by target role. Initially limit inventory, pointer, effects text and paperdolls to Classic. Test an HD item as it moves into and out of those targets. |
| Fonts and scenes | `Fonts_vga_file` selects shape fonts with leads. `Font` paints glyph spans directly. The optional FreeType generator produces shape frames. Full-screen scenes redirect rendering. [shapes/fontvga.cc:61–84][] · [shapes/font.cc:255–319][] · [shapes/fontgen.cc:355–399][] · [scene_layer.h:213–252][] · [playscene.cc:393–416][] | Defer fonts, movie frames, menus and intros. Preserve wrapping, character mapping, baselines and choice hit boxes. Inventory these separately. |
| Input and captures | `screen_to_game` handles scene mode and fast mouse, with separate layer transforms. Screenshots can read indexed pixels or the composed renderer. Save previews render a 96×60 shape. [imagewin/imagewin.cc:1335–1395][] · [imagewin/imagewin.cc:2136–2166][] · [gamewin.cc:3146–3162][] · [gamedat.cc:175–208][] | Do not multiply input by asset density. Keep indexed screenshots and save previews compatible. Route full-color captures through the same final composite as display. |

## Prior work

| Evidence | What it establishes | Decision |
|---|---|---|
| [Exult video documentation, sections 5.1–5.4](https://exult.info/docs.html) and [README:708–735][] | The game area, display size, scaler and aspect correction are distinct. Changing the game area can expose more of the world. | Lock a 320×200 reference viewport for comparisons. Respect the user's existing game area in normal use. |
| [2008 High-Resolution Project discussion](https://www.oldgamesitalia.net/forum/index.php?showtopic=14840) | Indexed excerpts from this secondary archive attribute an earlier effort to Marzo and mention difficulty testing without replacement flats. I could not verify a released implementation from that thread. | Contact maintainers about surviving experiments before production. Start with generated calibration patterns so early engineering is independent of art availability. |
| [2009 base tile change](https://github.com/exult/exult/commit/3f64c0cdf79e528fdc82379902091eed548423ab) and [follow-up](https://github.com/exult/exult/commit/eb09bc5a03a0b93079ccaf18580f9b8280dc664c) | History shows work separating base tile constants and byte counts. Today both tile sizes are 8 and there are still fixed 128-pixel chunk assumptions. | A change to the global tile size would couple graphics to the world and on-disk data. |
| [Historical GL shape code](https://github.com/exult/exult/blob/e23877357f30f1815a0e596fb9933eff49324790/shapes/glshape.cc) and [2018 removal](https://github.com/exult/exult/commit/7c2340111073d06d1c84acb31f4f8dc9c752aefa) | `GL_manager` and `GL_texshape` once handled frame textures, transforms and outlines. The removal touched menus, terrain, palette and many other paths. | Use that history as a checklist for parity. The active SDL code is the integration point. |
| [Independent UI layers](https://github.com/exult/exult/commit/1bb40d03dd9f3c307e28d3d7b833265ab6450ad8), [real frames above 31](https://github.com/exult/exult/commit/ac51a7985f3a9ed65006f230fbd41e30d7176046), [flat handling](https://github.com/exult/exult/commit/4daa56042813b74f2fa03ab9784239e65717993a) and [accelerated scalers](https://github.com/exult/exult/commit/c7208afc3c1d1b515bb5ebcda91fb1e20eba1dcd) | Recent changes already solve much UI placement, distinguish more real frames and support accelerated filtering. [Damage caching](https://github.com/exult/exult/commit/1af8307b8ceb20dfdbcec959acf30707757bd744) illustrates the cost of refreshing unchanged images. | Build on this revision. Preserve its capability checks, tests and Classic path. |
| [Font RFC #561](https://github.com/exult/exult/issues/561) and [branch comparison](https://github.com/exult/exult/compare/36a930a737fefc5de29d2ea1e89200fb1123fdb9...19d481a86526f2a66a3fdd02d9ec0cf78de02ebe) | The RFC considers high-density text. The three branch-specific commits changed build dependencies and a font map. I found no general sprite override there. | Coordinate later text work with upstream and test localized fonts. |
| [Exult mod collection](https://github.com/exult/exult/discussions/260), [Enhanced Sprites Patch](https://wiki.ultimacodex.com/wiki/Ultima_VII_Enhanced_Sprites_Patch) and [docs/art.txt:1–22][] | Established content and sprite mods already replace or add art. The documented sprite patch involves actor, portrait and paperdoll consistency, including offsets. | Use BG Keyring and changed character art as compatibility cases where permitted. Preserve authorship and allow a patch to win. |
| [Britannia Relit developer account](https://github.com/exult/exult/discussions/1049) and [Quest of the Companions](https://xcast3d.com/u7-quest-of-the-companions/) | Authors describe GPU lighting, water or shadow work in Exult forks. These are useful leads for mixed-color scenes. Their lighting and gameplay choices exceed this brief. | Seek implementation lessons on time, water and roof transitions. Keep the original palette behavior as the visual reference. |

**Search limits.** `git ls-remote --heads upstream` returned ten heads, including four maintenance lines, `master`, `561-rfc-true-type-fonts`, `issue-25`, `merged-devel`, `stringview` and `imgbot`. The last commits inspected for [issue-25](https://github.com/exult/exult/commit/afee7a71931699e507f4430ca9a06e3bd961b0b8) and [merged-devel](https://github.com/exult/exult/commit/ae96f32587258772cdb9d881408a91ba796d29e0) concern Android and a startup screen. Public issue searches included “high resolution”, “higher resolution”, “replacement graphics”, “true color” and “HD graphics”. I found no complete, active, general-purpose per-frame RGBA pack loader in the examined material. This leaves open unindexed forks, old patches and unpublished work.

## Pack contract

**Separate identity from presentation.** Run the ordinary game/mod lookup. For each valid original draw, retain the requested archive, shape and frame, the resolved source and actual stored frame, reflection state, target role, active transform and signed extents. Use stable symbolic namespaces so C++ enum changes preserve pack compatibility. Key a small immutable lookup table by game, expansion, mod profile, namespace, requested ID pair and role. Check a digest of the effective source frame and any relevant animation, palette and transform profile before accepting a match.

**Proposed authoring record.** This example uses the measured cobblestone at the BG/FoV starting tile. The schema, file names and digests are illustrative. The placeholders must be replaced before validation. All units except source image texels are logical pixels.

```json
{
  "schema": 1,
  "pack": "local.terrain-study",
  "version": "0.1.0",
  "target": {"game": "bg", "expansion": "fov", "mod": "base"},
  "frames": [{
    "archive": "shapes.vga", "shape": 24, "frame": 1, "role": "world.flat",
    "source": {
      "kind": "flat", "size": [8, 8], "origin": [8, 8],
      "sha256": "<effective-frame-digest>", "paletteProfile": "<profile-digest>"
    },
    "variants": [
      {"density": 4, "png": "terrain/0024/01.4.png", "sha256": "<file-digest>"},
      {"density": 8, "png": "terrain/0024/01.8.png", "sha256": "<file-digest>"}
    ],
    "color": "palette-guided", "reflection": "exact", "sequence": null
  }]
}
```

| Rule | Proposed behavior |
|---|---|
| Location and selection | Use a separate user-selected graphics directory and configuration per game/profile. Keep `<STATIC>`, `<PATCH>` and saves untouched. Default off. Support an explicit ordered list of enabled packs, with first compatible match winning. Show conflicts, selected source, rejected candidates and reason for fallback. |
| Frame fingerprint | Standardize a versioned byte encoding of kind, source identity, stored frame, signed extents, coverage bits and decoded index plane in row order. Normalize uncovered indices to zero. Include import and reflection metadata in resolution. Hash once per effective source generation. This tolerates harmless RLE repacking. A digest is a compatibility check, never proof of rights. |
| Resolution | Start with lossless, non-interlaced PNG, 8 bits/channel straight RGBA, sRGB, top down. Require `width = logicalWidth × density` and the same rule for height. No trimming, padding, repositioning or changed logical extents in v1. Select exact density, then smallest higher, then largest lower if allowed. Pre-filter higher densities once with alpha-aware area sampling. Use point sampling for integer magnification. |
| Effects and animation | An optional lossless data plane per variant identifies ordinary texels, palette slots or effect-controlled regions. Use a separate coverage/type channel so all 256 indices remain available. Never color-correct a data plane. Sequence IDs group review and atomic activation only. The current engine frame and timer always win. |
| Reflection | Prefer an explicit match for the requested frame. Only when Exult generated a reflection and the pack opted in, transpose the validated stored art and masks, swap extents and recheck. No implicit reuse for missing frames, alternate skins or unknown imports. |
| Safety and failure | Reject ambiguous duplicate keys within a pack, unsafe paths or symlink escapes, unsupported schema, invalid dimensions, overflow, huge decoded allocations, bad alpha coverage and file hash mismatches. Apply byte and entry limits before allocation. Fall through to a compatible lower pack or the original. Log once per key and reason. Never block a game load for artwork. |
| Build and reload | Start with loose files for review. Validate JSON offline and, if avoiding a new engine JSON dependency, compile a deterministic versioned index with bounded records and relative paths. Use the same validator for preview and release. Swap immutable generations between frames and retire old references after use. Bump on game/mod change, resource reload or Studio edits. Device loss invalidates GPU handles independently. |

**Existing PNG support.** [shapes/pngio.cc:267–353][] includes `Import_png32` with orientation and pixel offsets. Its transformations vary with input type. Check final channels, row pitch, dimensions and allocation size explicitly. A palette PNG without transparency or a grayscale input should never be assumed to produce four bytes per pixel. [shapes/Makefile.am:13–20][] and [configure.ac:491–503][] show how PNG support is built. Gate HD decoding on that capability and verify engine linkage in each build system. Keep PNG-free Classic builds usable.

## Rendering

### One world paint, two possible presentations

Start with a CPU reference compositor alongside the current indexed renderer. This makes alpha, palette and clipping errors inspectable on every desktop platform. Keep the indexed path authoritative even when HD is enabled. Use SDL to present the finished image. Defer new shaders until measurements justify them.

```text
original game data + selected mod
             ↓
existing frame selection, projection, visibility and dependency order
             ↓ one traversal with a scoped draw identity
             ├── existing indexed target ──→ Classic, readbacks and saves
             └── optional per-target record of visible writes
                            + validated artwork + current palette
                                      ↓
                           4× RGBA world texture
                                      ↓
                  existing SDL viewport, ordered UI layers, present
```

**Proposed representation.** For each target, maintain a grid at logical resolution. A cell normally means “show the index already in the original buffer”. An HD cell points to a validated image and a local sample position. Only cells containing partial alpha need a reference to what was visible below. Keep those small stacks in a bounded pool. They store indices and immutable image references, so a palette change can resolve the same scene again. Avoid recording a growing history of whole frames.

1. **Identify the draw.** In `ShapeID::paint_shape` and its outline/invisibility siblings, attach a short-lived context to the active destination. Include the actual forced mode, remap, resolved ID, origin, clip and target generation. Pass a key explicitly from raw-pointer portrait sites. Copy any needed transform data by value. The local remap array in [shapeid.h:348–356][] does not outlive the call. [shapeid.h:170–196][] shows the dispatch order.
2. **Observe the writes.** In the existing clipped loops, emit spans with their original destination index available before overwrite. Strictly limit HD coverage to the painted logical cells in the pilot. An RLE gap leaves the previous cell intact. An ordinary opaque original write clears any older HD record **even if the byte is unchanged**. A color-difference mask would fail here. Cover raw and compressed RLE, remaps, individual pixel writes, fills, lines, clear, transparent copies, `get/put` and overlapping moves. [imagewin/ibuf8.cc:43–109][] · [imagewin/ibuf8.cc:360–516][] · [imagewin/ibuf8.cc:672–716][] · [imagewin/ibuf8.h:103–110][]
3. **Replace only eligible color spans.** A fully opaque HD sample block discards older visible layers. For a partial block, preserve the previous cell or the old indexed value before the original sprite writes. Evaluate back to front. A zero-alpha sample reveals that earlier content, never the just-painted low-resolution sprite. Keep the indexed write unchanged in all cases. An unhandled destination transform collapses the affected cell to its exact post-transform index. Conservatively use Classic for an unsupported target or stack overflow, and report it.
4. **Handle flats at the cache boundary.** Store the chosen raw tile's ID next to each occupied cache slot in `Chunk_terrain::paint_tile`. When `paint_chunk_flats` copies the cache, first account for that base write and then tag matching clipped tile cells from the companion IDs. Skip RLE objects here. Invalidate alongside edits, undo and eviction. Reuse terrain definitions across map locations. Never cache a whole world of colorized chunks.
5. **Keep damage synchronized.** Copy cell references and local sample offsets with the same overlap semantics as the indexed buffer. Include border and guard-band origin, negative logical coordinates and scrolling strips. Untouched regions persist. Suppress capture on temporary extraction, thumbnail and unrelated offscreen buffers. Treat raw buffer access as an audit requirement. An unwatched write can leave stale HD art. Compare a diagnostic coverage trace against the original buffer and explicitly test identical-index overwrites.
6. **Resolve and present.** On `show`, materialize the affected region at target density. Use a dedicated, correctly sized texture and source rectangle. Preserve `get_start_x/y`, viewport, borders, aspect and final fill. Integrate before the normal scaler dispatch and share the world-blit, screenshot and layer tail of `UpdateRect`. Avoid reusing a smaller scaler texture by assumption. Retain the CPU image or rewrite every locked region in full, since [SDL texture locks](https://wiki.libsdl.org/SDL3/SDL_LockTexture) are write-only. Initially resolve the whole visible HD output on change, without a second world paint.
7. **Keep the existing UI stack.** Use a separate observer for each selected layer, identified by handle and lifetime generation. Respect local translation, clip, transparent index, palette override, z, alpha and destination. Resolve the conversation layer within its own compositing slot, including later glyphs and choices. Pass unmodified layers through the existing renderer. In v1 use point sampling for unresolved classic pixels inside an HD target and keep existing UI settings for untouched targets.

**Coordinate contract.** For RLE, with final Exult anchor `(x,y)`, signed original extents `L,R,A,B` and target density `D`, the logical rectangle is `[x−L, x+R+1) × [y−A, y+B+1)`. Subtract the target's logical origin, then multiply both boundaries by `D`. Scale clips the same way. As a check, anchor (100,80) with extents (3,4,6,1) gives [97,105) × [74,82), or [388,420) × [296,328) at 4× with zero target origin. An 8× variant uses 64×64 source texels for the same 8×8 logical box. An individually painted raw tile uses (8,8) as its origin with right and below equal to −1. A cached terrain tile already has a top-left position. Never subtract the origin twice. [shapes/vgafile.cc:443–449][] · [shapes/vgafile.cc:580–589][] · [gamewin.h:829–837][]

**Mode switching is plausible with conditions.** Offer Classic and Remastered separately from the scaler selector. In a comparison session keep capture active across both modes and change only presentation at a frame boundary. Keep the same palette epoch, layers and state. On cold enable wait for complete coverage from a normal full draw and affected layer rebuilds. If requesting extra damage would wake NPCs or change light evaluation, defer the transition to a naturally complete frame. Show Classic until ready. A fresh resource generation must never reuse stale cells. Defer switching through full-screen movies and loading screens. On failure present the intact Classic target with a diagnostic. Store preferences in config only. Relevant entry points are [gumps/VideoOptions_gump.cc:386–410][], [gumps/VideoOptions_gump.cc:552–590][] and [conf/Configuration.h:44–74][]. A seamless toggle remains a test objective.

### Alternatives considered

| Option | Advantage | Limitation and disposition |
|---|---|---|
| Existing scalers or bigger game area | Available today and low implementation cost | Filtering cannot restore independent detail inside a pixel. Enlarging the area changes framing. Keep as a Classic baseline. |
| Larger original shapes or changing `c_tilesize` | Uses familiar editing and archive tools | Couples visual size to offsets, bounds, map assumptions and clicks. Classic storage also lacks RGBA. Reject. |
| Draw all replacements over the scaled world | Very fast demonstration on a single exposed object | An original foreground fence would be covered by a replacement behind it. Alpha also exposes the low-resolution copy. Restrict to isolated diagnostic previews. |
| Retained visible writes with CPU resolution | Keeps the game's own ordering and indexed operations, enables A/B and bounded incremental updates | More low-level instrumentation, copy handling and CPU bandwidth. Recommended reference design, conditional on tests. |
| Ordered GPU sprite and span commands | Higher potential throughput at 8×, atlas reuse and shader palette lookups | Must preserve every writer, target, blend and read-modify-write dependency. Reuse the same capture contract if CPU budgets fail. Batch only adjacent compatible operations. |
| Replace the renderer wholesale | Maximum control over new effects | High parity and porting cost across UI, movies and palette behavior. No demonstrated need for a 3D engine. |

## Color, animation and effects

**Verified.** `Game_clock::set_time_palette` considers time, dungeon, fog, overcast, light levels, special light, invisibility and infravision. `Palette` drives fades and transitions. `Image_window8` applies brightness and gamma and rotates the current colors. Ordinary rotation touches six ranges, `E0–E7`, `E8–EF`, `F0–F3`, `F4–F7`, `F8–FB` and `FC–FE` in hexadecimal. The game loop can also rotate during input waits. [gameclk.cc:56–165][] · [palette.cc:169–194][] · [palette.cc:391–495][] · [palette.cc:726–758][] · [gamewin.cc:1057–1081][] · [exult.cc:2351–2361][] · [imagewin/iwin8.cc:97–174][]

**A crucial distinction.** `Shape_manager` loads blend data and lookup tables. In a translucent RLE draw, indices from `0xff − xform_count` through `0xfe` can map the **destination** through an indexed table. A remap can instead translate source colors. Dedicated invisibility and outline paths differ again. UI layers already support special straight-alpha ARGB entries, transparency keys and fixed palettes. The same numeric index has different meanings depending on the paint call. [shapeid.cc:306–381][] · [shapeid.cc:608–646][] · [shapes/vgafile.cc:595–707][] · [imagewin/ibuf8.cc:408–461][] · [imagewin/iwin8.cc:232–251][]

| Case | Pilot policy | Required check |
|---|---|---|
| Classic pixels | Read the live indexed palette exactly. A transparent gap makes no write. A layer's transparent key is local to that layer. | Bit-exact indexed buffer and exact point-expanded RGB where no HD contribution survives. |
| Ordinary RGBA | Decode straight alpha. Use a documented working space, initially linear-light premultiplied source-over for HD color, with conversion at boundaries. Preserve original bytes on fully classic regions. Match SDL blend mode to the uploaded representation. | Colored edges over black, white, grass and transparent UI, with no double alpha, dark fringe or duplicate gamma. |
| Daylight through darkness | Associate each logical cell or material region with the original base index. Trial an HD detail residual around its reference color, added to its live palette color with attenuation as light fades. Evaluate before display gamma and apply brightness/gamma once. Bound residuals, pin full black to black, and switch unapproved palette states to Classic. | Exact palette anchors for zero detail, no luminous outlines at night, no residual at fade endpoints. Artist review at intermediate steps. The mapping for arbitrary RGBA is approximate. |
| Water, surf and magic colors | Use a mask of actual indices derived from the frame or a reviewed HD index map. Resolve those texels with the engine's current palette phase. Keep noncycling details separate. Sample after a rotation batch, including waits, with no independent timer. | Compare each phase and direction, stationary camera, pause/input wait and mixed HD/classic shoreline. Identify the actual cycle from data before authoring. |
| Transform over HD | Pilot uses the post-transform Classic value for every affected logical cell, even on an HD background. Preserve the untransformed surroundings. Later test a material-specific color transform against all 256 indexed inputs. | Exact transformed index and correct footprint. Expect a local loss of detail. Never silently substitute a global opacity for a table. |
| Forced translucent actor, remap or status | Process ordinary spans of a forced draw as eligible. Use the exact effect policy on special spans. Unknown remaps or invisibility default to original output. Preserve outlines and equipment ordering. | Include an actor with no special pixels, one with special pixels, an invisible party member and one hidden NPC. |
| Overlay palettes | Apply the layer's palette selection and optional special ARGB table before global layer opacity. Do not night-tint a fixed daytime UI. | Compare text, choices and portraits through a world palette change. |

Track separate generations for source data, art, palette, display and target lifetime. Rotation should trigger re-resolution of affected regions even if the game damage rectangle is empty. First invalidate all affected targets on palette change. Optimize by per-region palette usage only after the behavior is correct. A global RGB multiply cannot distinguish identical daylight RGB values with different cycling or transform meanings.

## Artwork inventory

### Measured GOG archives

**Pilot profile — English Black Gate with Forge of Virtue.** I checked both user-specified installations read-only. The identity in `STATIC/INITGAME.DAT` and the Exult-style `MAINSHP.FLX` checksum agree with the expansion releases below. The checksum uses a zero-initialized accumulator without a final complement. These checks identify the game profile. They do not authenticate every installed file. [gamemgr/modmgr.cc:319–355][] · [gamemgr/modmgr.cc:459–464][] · [gamemgr/modmgr.cc:509–520][] · [gamemgr/modmgr.cc:556–567][] · [files/crc.cc:85–96][]

| Installed profile | Identity | Exult checksum | World shape slots | Slots with a visible frame |
|---|---|---|---:|---:|
| The Black Gate + Forge of Virtue (BG/FoV) | `FORGE` | `0x8a74c26b` | 1,024 | 1,021 |
| Serpent Isle + The Silver Seed (SI/SS) | `SILVER SEED` | `0x3e18f9a0` | 1,124 | 1,034 |

**The earlier 3,222–11,140 world-frame estimate was too low.** BG/FoV stores 14,171 world frame slots, of which 12,464 contain drawing data. The 150 flat shapes alone average 25.9 frames each, above the planning assumption of 4–16. SI/SS has 15,702 populated world frames. A second pass over the headers independently reproduced both counts.

| Physical source | BG/FoV slots | BG/FoV populated | SI/SS slots | SI/SS populated |
|---|---:|---:|---:|---:|
| `SHAPES.VGA` raw tiles | 3,885 | 3,885 | 4,690 | 4,690 |
| `SHAPES.VGA` RLE | 10,286 | 8,579 | 13,081 | 11,012 |
| `FACES.VGA` | 296 | 296 | 184 | 181 |
| `GUMPS.VGA` | 175 | 174 | 267 | 266 |
| `SPRITES.VGA` | 230 | 220 | 520 | 500 |
| `FONTS.VGA` | 1,012 | 652 | 1,317 | 798 |
| `PAPERDOL.VGA` | absent | absent | 458 | 440 |
| `POINTERS.SHP` | 50 | 49 | 50 | 49 |
| `MAINSHP.FLX` recognized RLE entries | 285 | 205 | 163 | 130 |
| `ENDSHAPE.FLX` recognized RLE entries | 96 | 92 | absent | absent |
| **Total for these sources** | **16,315** | **14,152** | **20,730** | **18,066** |

**Method and limits.** For the physical archives above, I read FLEX directories and standalone pointer shapes, accepted the loader's size and padding cases, split raw tiles into 64-byte frames, checked RLE spans and decoded indices and coverage in memory. Populated means a complete raw tile or a frame containing a nonempty drawing span. Empty directory entries contribute zero frames. No PNGs or game content were exported. Totals exclude runtime reflections, optional imports, Exult resources, mod overrides, movies, the separate SI `FONT0000.VGA` and unclassified mixed-archive entries. The two GOG installs include the expansions, so they cannot establish the base-only deltas. The BG paperdoll source list can draw on SI and bundled resources even though this BG directory has no standalone paperdoll archive.

**Reuse potential.** I compared the decoded width, height, signed origin and a SHA-256 digest of the coverage and palette-index planes. Blank frames were excluded. BG/FoV has **11,162 distinct world signatures** and SI/SS has **13,699**. They share **6,736** signatures, leaving 18,125 in the union. Ignoring only the origin reduces BG/FoV to 10,996, which suggests an additional 166 opportunities to share a drawing while retaining separate placement metadata. Preserve every ID and check palette, special effects and artistic roles before sharing masters. These are exact matches in indexed data. They cannot establish how many independent illustrations will need approval.

### Trinsic starting sample

I read the first actor record inside the original `INITGAME.DAT` and centered a 40×25 tile sample on (1079, 2214), matching the 320×200 camera calculation. The inclusive bounds are x 1059–1098 and y 2202–2226. I joined `U7MAP` to `U7CHUNKS` and separately checked fixed and movable object records. This is a static placement sample before scripts, camera movement, substitution of terrain underlays, clipping and occlusion. [readnpcs.cc:56–82][] · [actorio.cc:68–76][] · [actorio.cc:466–485][] · [gamewin.cc:1124–1142][] · [gamemap.cc:220–239][] · [objs/chunkter.cc:139–161][] · [gamemap.cc:601–627][] · [gamemap.cc:912–1004][]

**Start with cobblestone 24/1 and 24/0.** Shape/frame 24/1 occurs 163 times, including the Avatar's starting tile. Its immediate eastern neighbor is 24/0, which occurs 133 times. Together they exercise 296 of 1,000 nominal terrain cells with just two 32×32 files. Adding floor 18/16 covers another 127 cells. That gives the three-frame experiment **42.3% of the sampled terrain positions**. The visible fraction needs an in-engine trace.

| Candidate shape/frame | Local finding | Original size and left/above origin | 4× size |
|---|---|---|---|
| Cobblestone 24/1 and 24/0 | (1079, 2214) and (1080, 2214) | 8×8 at (8, 8) | 32×32 |
| Grass 148/21 | (1077, 2210) | 8×8 at (8, 8) | 32×32 |
| Tree 453/1 | (1060, 2209) | 67×66 at (63, 63) | 268×264 |
| Wall 497/9 | (1080, 2207) | 28×28 at (27, 27) | 112×112 |
| Roof 170/1 | (1063, 2203), lift 5 | 33×35 at (32, 32) | 132×140 |
| Door 376/9 | (1071, 2207), lift 0 | 26×53 at (25, 51) | 104×212 |
| Table 1018/0 | (1061, 2204), lift 0 | 41×25 at (40, 24) | 164×100 |
| Barrel 819/0 | Separate test location (1004, 1818) | 21×21 at (17, 17) | 84×84 |
| Avatar 721/0, 1, 2 | North rest and two steps | 29×25, 29×30, 28×32 at (28, 24), (28, 29), (27, 31) | 116×100, 116×120, 112×128 |

The small sample contains **178 terrain shape/frame pairs** and **13 fixed-object pairs** across 26 fixed placements. The fixed-object count excludes movable objects and actors. The stored Avatar record requests 721/32, while 721 has 32 stored frames numbered 0–31. That makes the initial record a useful diagonal-reflection test. Verify the effective skin and frame after game initialization.

**Water needs three checks.** In the wider 128×128 region x 1015–1142, y 2150–2277, all 1,044 placements of shape 8 select frame 8. That frame has no indices in the ordinary cycling bands. Use 8/8 near (1117, 2192) as the static control. Use 8/11 from the archive as a separate cycling fixture because it includes indices 226 and 229. Surf 736 and 737 both have the animation flag and 11 populated frames each. Test one whole sequence, starting with 736/0 near (1119, 2175). Verify the actual loop timing and palette phase in the running engine. [shapes/shapeinf.h:792–795][] · [docs/bgitems.txt:737–738][]

### Repository reference counts

**BG name slots.** In [docs/bgitems.txt:1–46][] through [docs/bgitems.txt:1018–1028][], decimal IDs 0–1023 occur once each. Message strings begin at 1024, consistent with [shapes/items.cc:210–229][]. Splitting at the historical tile boundary gives the counts below. These counts describe the name table only.

| ID range | IDs | Nonblank names | Distinct trimmed, lower-case nonblank names |
|---|---:|---:|---:|
| 0–149 | 150 | 141 | 41 |
| 150–1023 | 874 | 866 | 561 |
| Total | 1,024 | 1,007 | Count distinct per group only |

There are 47 labels exactly matching “wall”, 20 “grass”, 16 “surf”, 11 “table” and 9 “tree”. A repeated label can refer to visibly different art. A blank label can still have frames. [docs/u7tech.txt:303–326][] describes a broader slot arrangement including extra Avatar variants. Neither this historical account nor the largest ID is a BG production count. A sparse extra face at slot 5000 illustrates the problem ([data/bg/bg_mr_faces.in:1–2][]).

**Repository measurements.** I followed direct `.shp` lines in these lists and inspected the headers of the named files. These counts cover bundled Exult resources, including optional and cross-game art. They do not count retail BG frames. “With data” means a frame of at least 10 bytes whose first RLE scan word after the extents was nonzero. The area column sums rectangular logical bounds for those frames, including internal gaps.

| Input list | SHP files | Frame slots | With data | Logical pixels in bounds |
|---|---:|---:|---:|---:|
| [data/bg/bg_paperdol.in:1–54][] | 53 | 167 | 153 | 236,855 |
| [data/bg/bg_mr_faces.in:1–2][] | 1 | 6 | 6 | 12,792 |
| [data/shortcutbar.in:1–12][] | 11 | 22 | 22 | 6,126 |
| [data/flx.in:1–34][] direct shapes | 20 | 36 | 35 | 287,750 |
| [data/bg/flx.in:1–19][] direct shapes | 2 | 6 | 6 | 156,668 |
| [data/fonts/original.in:1–23][] | 22 | 2,909 | 2,399 | 265,335 |
| [data/fonts/serif.in:1–23][] | 22 | 2,909 | 2,399 | 243,995 |

**Reproduction.** Strip optional `:number:` prefixes in each list and resolve filenames relative to the list. For these RLE files the little-endian second 32-bit word is the header length. Count `(headerLength − 4) / 4` offsets starting at byte four. Bound each frame by the next offset or declared file end. Sum `(left + right + 1) × (above + below + 1)` from signed 16-bit extents for frames passing the data test. No pixels need exporting. See [shapes/vgafile.cc:411–439][] and [shapes/vgafile.cc:506–511][]. This is a header census, without full decoding or similarity analysis. The font lists share 15 filenames. Do not add them together as independent assignments.

## Production workflow

**Reuse Exult Studio for inspection. Build a small companion catalog and validator first.** Studio already provides contextual browsing, frame and tiled export, external editor refresh, terrain placement and metadata editing. Its standard PNG path is indexed and maps incoming colors back to a game palette. Round-tripping a master there would lose the very detail being commissioned. Keep game-data editing and HD production separate. [docs/exult_studio.txt:685–708][] · [mapedit/shapelst.cc:678–694][] · [mapedit/shapelst.cc:718–789][] · [mapedit/shapelst.cc:964–987][] · [mapedit/shapelst.cc:1079–1127][]

**An offset trap.** Studio and `ipack` write RLE PNG offsets as `(−xright, −ybelow)`. On reimport the original left distance is `width + xoff − 1`. Treating PNG offsets as the top-left-to-anchor distances would misregister the art. Flat exports use different handling. Save all four extents in a machine-readable sidecar before involving any editor. [tools/ipack.cc:449–465][] · [tools/ipack.cc:629–645][]

| Step | Proposed local process and output |
|---|---|
| 1. Discover | On an authorized dataset, identify the active game, edition, language, patch and optional imports. Walk a typed resource list covering VGA, standalone SHP, mixed and nested FLEX, fonts, pointers, minimaps, `mainshp.flx`, `endshape.flx` and scene media. Report skipped, unknown and corrupt entries explicitly. A FLEX can contain sound, text and palettes. Do not decode every entry as an image. [fnames.h:39–81][] · [fnames.h:141–172][] · [data/bg/flx.in:1–19][] |
| 2. Catalog | Reuse `Vga_file`, `Shape_frame` and `Shape_info` in a read-only command-line utility. Inventory physical entries and the effective resolved view separately. Keep file hashes, alias mapping, kind, frame count, signed extents, original size, span coverage, indices, palette/transform hints, animation evidence, group, language and status. Report absent sources separately from empty frames. |
| 3. Prepare references | Where authorized, render into a local transparent reference using actual span coverage, keep untouched indices and a separate mask, and export a daylight preview. Produce numbered contact sheets with anchor crosses, bounds, adjacent tiles, facing and same-scale comparison panels. Explicitly label neutral mockups. Do not upload game files or references by default. |
| 4. Group and prioritize | Join TFA, shape metadata, item names, paperdoll mappings, animation tables and observed draw traces. `Game_map::find_unused_shapes` is a useful clue, but it scans objects and adds possible references. A script-only asset may never appear on a route. Mark “unobserved”, never discard automatically. [gamemap.cc:1521–1575][] · [docs/exult_studio.txt:632][] |
| 5. Deduplicate | Hash normalized coverage, extents and indices for exact duplicates. Also group visually similar frames by masked silhouette, quantized color and texture distance, testing transpose separately. Keep gameplay aliases and review recolors, origin shifts, effect flags and movement phases manually. |
| 6. Produce | Use layered masters with locked reference, guide, alpha, color, detail and cycle/effect masks. Assign whole families to one artist. Track source revision, author, license, approval, generator/version and permitted inputs, review notes, dependencies and superseded outputs. |
| 7. Validate | Reject mismatched dimensions, signed origin, masks, indices, role or profile. Downsample coverage to the logical grid. Compare edge continuity, anchor, center of mass, color relationships and frame-to-frame motion against the original. Flag silhouette changes and new highlights. Generate onion-skin, animated loop and neighboring-tile previews for review. |
| 8. Register | Advance through inventoried → cleared → drafted → technical pass → art approval → in-game pass → releasable. Automatically build a stable index from approved entries, with deterministic ordering, conflicts and checksums. Publish families atomically. Roll back to the previous manifest on failure. Do not repackage original archives. |

**Tool boundaries.** `ipack -x` already supports `all:basename` extraction and indexed PNG. `expack` handles FLEX, and `splitshp` separates frames. The bundled Aseprite plug-in preserves offsets as cel data, while its palette conversion intentionally changes colors. The GIMP plug-in ([tools/gimp_plugin/u7shp.cc:1–10][]) is another existing shape interchange route. [tools/ipack.cc:95–121][] · [tools/ipack.cc:209–225][] · [tools/expack.txt:21–33][] · [tools/splitshp.txt:21–26][] · [tools/aseprite_plugin/Readme.txt:5–23][]

Start with a local SQLite work database and portable JSON exports, plus static review sheets. Add a Studio command to open the selected frame in the companion only if artists need it. A later preview pane can share the actual renderer and provide alignment guides, looping, bulk import, category filtering, status and an in-game inspector. An alignment tool should register art within the fixed canvas, never edit gameplay offsets. A dedicated editor is justified only if repeatable tasks remain slow after the pilot.

## Art direction

**Acceptance standard.** Preserve the oblique camera, proportions, silhouette, facing, color hierarchy, light direction, materials, clothing, object design and motion. Detail should be visible at 4× and read as the same object at logical size. Reject photorealism, bevel-heavy modern UI, 3D lighting, softened edges, extra ornaments, altered anatomy and added cast shadows. Use a new neutral calibration set for engineering and obtain clearance before using any proprietary reference for production.

**Shared template for cleared references.** “Use the approved reference and family sheet for {asset}, {direction}, {pose}. Work within {width × height} at {density} with the anchor at {guide}. Match the original viewing angle, contour, proportions, value groups and palette relationships. Add restrained hand-drawn detail inside existing forms. Preserve the supplied transparency and protected regions. Return only the requested frame on its registered canvas.” Append the appropriate brief below.

| Family | Specialist brief | Human review |
|---|---|---|
| Terrain | “Follow the neighboring edge samples and transition mask. Keep the dominant dirt, grass or stone value. Break up repetition inside each patch. Isolate moving color bands.” | View a repeated 5×5 field, mixed transitions, chunk seams and every water phase. |
| Architecture | “Extend the existing courses, seams and timber direction. Preserve the wall's projected top line, roof pitch, corners and opening. Keep door pivots fixed across states.” | Assemble adjacent segments, floors, thresholds and roof removal at multiple lifts. |
| Objects | “Keep the contact point, outline and material boundaries. Add only grain, wear or small highlights supported by the reference. Retain the same count and placement of handles and fittings.” | Check against nearby hands, furniture, containers and the area where clicks register. |
| Characters | “Use the approved turn sheet and previous and next poses. Hold head size, limb lengths, garment seams, color blocks and equipment anchors steady. Preserve footfall and pose timing.” | Review complete loops at game speed, slowed and overlaid. Reject foot sliding, silhouette pumping and swapped sides. |
| Creatures | “Lock the species' joint layout and mass. Follow the supplied gait, eye line, markings, limb contacts and tail motion across all directions. Keep fur or scales subordinate to the pose.” | Compare body volume, planted feet, shadow limits and reflected asymmetries. |
| Portraits | “Retain the expression, age cues, facial proportions, costume, crop and limited painted value range. Preserve the original gaze and surrounding dialogue space.” | Review at actual conversation sizes, with long localized text and alternate expressions. |
| Interface | “Preserve the original border rhythm, icon symbols, text baselines, spacing and control states. Refine strokes and small textures within the existing control bounds.” | Compare pressed states, readable glyphs, wrapping, click targets and the smallest UI size. |

**Consistency controls.** Maintain approved exemplars by material and scale, a negative-example sheet, named color ramps and a versioned style guide. When generative assistance is permitted, lock composition with masks and guides, record settings and reference versions, and work on related poses together. Reuse approved details across the sequence with hand correction. A matching seed cannot guarantee temporal consistency. Require an artist and a reviewer familiar with BG to sign off on the complete family in context. Record rejection reasons and time per approved family before expanding.

## Proof of concept

**Smallest decisive sequence.** Build the first three steps with original geometric patterns and synthetic shapes. Use licensed game data locally for the integrated tests only after the relevant use is cleared. Keep all new code behind an opt-in setting. Do not commit game files or captured frames.

| Order | Candidate change locations | Demonstration and exit condition |
|---|---|---|
| A. Trace | `shapeid.h/.cc`, `shapes/vgafile.cc`, `objs/chunkter.cc`, `gamerend.cc`, `gamewin.cc`, `imagewin/ibuf8.h/.cc` | For one draw record the resolved key, reflection, anchor, clip, mode, target, covered cells and order. Confirm zero changes to indexed output, visit counts, schedules and animation requests with capture on. |
| B. Resolve | Proposed `HdPackIndex` and `HdImageCache`, `shapes/pngio.cc`, config and build files | Accept one validated 4× frame, one mixed-density pair and one mismatch. Verify fallback for missing, corrupt, stale, empty and conflicting entries. Exercise source reload via [shapeid.cc:420–486][]. |
| C. Composite | Proposed `HdTarget` and `HdCompositor`, `imagewin/iwin8.cc`, `imagewin/imagewin.cc` and [imagewin/tests/test_gpu_lifecycle.cc:27–74][] as test precedent | Draw a non-palette micro-pattern inside one logical pixel. Move an original occluder ahead of it, then behind it. Include an identical-index overwrite, clipped alpha, a transform and an overlapping scroll. Compare to a simple full reference replay of captured writes. |
| D. Integrate BG | `objs/chunkter.cc`, `gamerend.cc`, `actors.cc`, `effects.cc`, `usecode/conversation.cc` and UI target dispatch | Trace and validate the eleven asset families below. Check daylight, dusk, water, input, interiors and saves. Instrument those paths without altering actor stepping or clock decisions. |
| E. Compare | `gumps/VideoOptions_gump.cc`, input binding, layer invalidation and screenshot presentation | Switch identical captured state, including a live dialogue. Test device reset and Classic recovery. Declare a deferred switch if a complete frame is unavailable. |
| F. Decide | New headless tests, existing platform test runners, local game-data integration harness and performance logs | Proceed only when the [acceptance tests](#acceptance-tests) pass. A failure of capture parity calls for a narrower observer or different compositor before more artwork. |

### Eleven representative families

The [starting sample](#trinsic-starting-sample) identifies candidate shape/frame pairs for the installed BG/FoV profile. Confirm material, visibility, alternate states, timing and neighboring art in the running game. Vehicle, character and object logic stays untouched.

| Family | Initial lookup | What it must prove |
|---|---|---|
| Grass | [docs/bgitems.txt:147–149][], 148/21 | A genuinely detailed 32×32 raw tile in an 8×8 space, including a chunk boundary. |
| Cobblestone | [docs/bgitems.txt:25][], 24/1 and 24/0 | Repetition, path edges, point-filter fallback and one 64×64 source variant. |
| Water plus edge | [docs/bgitems.txt:9][], 8/8 and 8/11, plus [docs/bgitems.txt:737–738][], surf 736 | Live palette phase and any separately animated shoreline objects. Include every observed phase of one edge. |
| Tree | [docs/bgitems.txt:454][], 453/1 | Sparse canopy over moving originals, holes, clipping, edge alpha and matching click results. |
| Stone wall | [docs/bgitems.txt:498][], 497/9 if stone | Occlusion across chunks, including an original object in front and a replacement behind. |
| Roof section | [docs/bgitems.txt:171][], 170/1 | Enter, leave and re-enter a building while the camera follows. No residual roof. |
| Wooden door | [docs/bgitems.txt:377][], 376/9 if wooden | All observed open and closed states, correct hinge, activation, blocked and traversable paths. |
| Barrel | [docs/bgitems.txt:820][], ID 819 | Original anchor and interaction at the rim, ground and revealed background. Test pickup only where originally allowed. |
| Furniture | [docs/bgitems.txt:1019][], 1018/0 table | Items behind, on and in front of a multitile object. No dependency reorder. |
| Dialogue portrait | Trace the first ordinary NPC face, with [data/bg/avatar_data.txt:10–18][] as an additional face check | Registered conversation layer under choices and text, including a long localized reply. |
| Avatar, one full direction | Default body 721 or 989 if selected, otherwise the actual resolved skin. [data/bg/avatar_data.txt:29–51][] · [actors.cc:142–147][] | North rest 0 and steps 1, 2, repeat 1, 2, return to rest. Confirm actual requests and overlay attachments. Exercise west 32–34 as a reflection or fallback check. |

A partial animation pack should use the complete Classic family until its required poses validate. The engine still selects the resting pose, direction, timing, skipped/empty poses and state transitions. Preserve the fallback frame substitutions in [actors.cc:115–134][] and [actors.cc:808–825][]. Set a provisional limit of 20–40 authored test images, subject to the trace. The count is a budget, with complete states taking priority over including a second variant.

## Acceptance tests

**Reproducible baseline.** Record build ID, game and patch digests, pack digest, logical viewport, output pixels, UI settings, palette sequence, camera, time, seeds where controllable and recorded inputs. Use the same indexed frame and visible-write snapshot for visual A/B. Separately compare an unmodified build and a capture-enabled build with equivalent controlled inputs and time. Paired screenshots alone cannot reveal observer side effects.

| Test set | Pass condition proposed for the pilot |
|---|---|
| Classic and empty pack | With capture disabled or no eligible entries, identical indexed buffers, same palette/layer state and same final output under the same deterministic backend and scaler. Keep cross-driver rounding differences isolated from logical parity. |
| Native detail and color | A deliberately nonuniform 4×4 block survives inside one logical pixel at integer output. A test color outside the current 256 colors survives, and an 8× source changes no bounds. A conventional scaler cannot pass the authored-pattern check. |
| Anchors and ordering | Zero logical displacement at all four corners, including negative extents, reflected frames, stored frames ≥32, lifts, offscreen clips, smooth movement, wraparound, cached underlays and multiple overlapping objects. Compare a visible-owner map and indexed shadow, including same-index writes. |
| Terrain and interiors | No uncovered cracks across mixed densities and chunk borders. Verify after scrolling, cache eviction, terrain edit and undo. Match roof cut, lights and normal/ice dungeon blackness on entry and exit. |
| Effects and animation | Exact frame IDs, event counts, rotation phases and transform indices. Include random, time-based and non-looping fixtures. Test day, dusk, night, fog, torch, lightning, gamma, fade to black, remap, magic, invisibility and outlines. Review approximation visually. |
| Interaction and game state | Sweep logical click locations around edges, holes and overlapping objects. Compare stable selected IDs, drop location, reach, action, path steps, collision, schedules, inventory, combat outcomes and script flags. Test cursor hotspots, fast mouse and independently scaled gumps. Any gameplay divergence blocks progression. |
| Save compatibility | Load an existing Exult save in both modes, switch mid-session, save and reopen on unmodified same-revision Exult with the same data. Compare normalized world state and preview dimensions, excluding timestamps. No graphics-pack requirement in the save. |
| Resilience | Remove individual files and complete packs. Test wrong game, modified frame, duplicate keys, broken PNG, oversized inputs, unsupported effect, missing optional SI assets, device loss, renderer fallback, scene entry/exit and repeated toggles. Recover without stale pixels or a crash. |
| Display and ports | 320×200 logical at 1280×800 integer output, 1920×1080 and 3840×2160 with fit, corrected aspect and borders. Include one larger logical area, high-DPI window, resize, fullscreen, touch and UI-scale variants. Exercise Windows, macOS and Linux first. Check iOS, Android and supported Unix builds before claiming broader support. |
| Performance | Meet the proposed budgets below or produce a profile showing the limiting stage and revise the plan. Report skipped platform cases separately. |

**Automation.** Add small hand-authored indexed fixtures and synthetic PNGs to CI. Capture the indexed target, palette, logical cell ownership, intermediate RGBA and final screenshot. For exact tests compare every pixel. For resampling compare to a CPU reference with a declared tolerance, initially one 8-bit channel level for rounding. Emit a heatmap, first differing coordinates, key and draw order on failure. For changed art compare masks, anchors and surrounding unchanged regions, then use human review. Follow the existing [image-window tests](https://github.com/exult/exult/tree/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/tests), especially GPU fallback, lifecycle, UI alpha and comparison tooling. Run retail route captures privately. Keep public regression fixtures original and independently distributable.

## Performance and memory

**Calculated costs.** For one tightly packed RGBA8 image at linear density `D`, bytes = `4 × width × height × D²`. At 4× the pixel count is 16 times the original. Compared with a one-byte uncompressed index plane, storage is 64 times as large. At 8× it is 256 times as large. PNG compression reduces file size while decoded memory depends on pixel count.

| Logical source | 4× RGBA8 | 8× RGBA8 |
|---|---:|---:|
| 8×8 tile | 4 KiB | 16 KiB |
| 32×48 example actor | 96 KiB | 384 KiB |
| 64×96 example tree | 384 KiB | 1.5 MiB |
| 128×128 terrain chunk | 1 MiB | 4 MiB |
| 320×200 world | 3.91 MiB | 15.63 MiB |
| 640×400 world | 15.63 MiB | 62.50 MiB |

A CPU image and a matching GPU texture double the quoted surface payload. A second buffer, masks, row padding, UI, guard bands, layer caches, staging copies and driver allocations add more. A 320×200 logical visibility grid at 16 bytes per cell would be about 0.98 MiB plus partial-alpha storage. The measured 236,855 pixels of bundled BG paperdoll bounds would take about 14.46 MiB at 4× if all populated bounds were resident. The measured BG/FoV world frames cover 8,986,871 logical pixels of rectangular bounds. Loading every nonempty frame would require 548.5 MiB at 4× or 2,194.1 MiB at 8×. Exact deduplication lowers the 4× figure to 501.9 MiB. Yet the entire raw tile set costs only 15.2 MiB at 4×. Preloading flats and streaming larger frames is worth testing. SI/SS world frames total 672.1 MiB at 4× before deduplication.

**Bandwidth.** At 60 presentations/s a full 320×200 RGBA upload per presentation costs about 234 MiB/s at 4× or 938 MiB/s at 8× before blending, reads and extra copies. A 3840×2160 final target alone is 31.64 MiB. Do not multiply the physical display size by the art density again. Meet user-selected frame timing independently of game ticks.

**Proposed starting limits.** On the pilot desktop cap decoded art at 128 MiB, optional GPU art at 128 MiB and retained alpha history at 8 MiB. Account separately for required output targets and report both process and GPU peaks. Pin visible and immediately upcoming animation frames. Evict other entries by least recent use and byte cost. On pressure, release speculative content, lower the chosen density or show Classic. Never evict a referenced image mid-draw. Make smaller devices opt in after separate profiling.

**Measurement protocol.** Record CPU, GPU, RAM, SDL version, driver, backend and settings. Compare unchanged Classic, capture-only, mixed, dense synthetic 4× and 8×. Run three 60-second repetitions after warm-up and a cold pass, including idle water, rapid scroll, a crowded doorway, conversation, fade and cache churn. Measure capture, lookup, decoding, resolution, upload and presentation separately with [perf.cc:35–69][] and high-resolution timers. Count bytes, evictions, hits, peak alpha depth, missed deadlines and fallbacks. Test both default presentation pacing and uncapped diagnostic runs.

Provisional desktop goal at 320×200 logical, 4× output and a 60 Hz presentation target is a 16.67 ms budget with p95 HD overhead ≤4 ms, p99 total work ≤16.67 ms excluding intentional waits, no pack I/O on the warm render path and no unbounded memory growth over a 30-minute loop. Compare Classic's own baseline before attributing a miss to HD. These are proposed go/no-go criteria. No Exult performance results were measured.

**Optimize in order.** Preload the small pilot pack. Then add bounded worker decoding with immutable results, cancellation by generation and renderer-thread uploads. Measure palette-only invalidation, cache hits and damage area. If CPU resolution dominates, trial an SDL GPU palette/material pass against the CPU reference. If submission dominates, use padded atlas pages with isolated sampling and adjacent compatible batches. Preserve original overlap order. Avoid async access to mutable game archives or static paint targets.

## Roadmap and effort

**Planning assumptions.** One person-week means five focused working days. Ranges are incremental engineering plus technical QA except the separate art column. They assume familiarity with Exult, available test machines and access to permitted test data. They exclude permission lead time, volunteer availability, upstream review delays and unrelated game fixes. Parallel work changes elapsed time. Re-estimate after measuring coverage and approval throughput.

| Phase | Deliverable and condition to advance | Engineering and QA | Art and review |
|---|---|---:|---:|
| 0. Baselines | Reproduce the build, profile Classic, define compatible game profiles, start clearance review and establish original fixtures. | 1–2 weeks | 0.5–1 week |
| 1. Capture and catalog | Effective source census, trace inspector, manifest validator, original frame parity and same-index coverage tests. | 2–4 weeks | 0.5–1 week |
| 2. Mixed renderer | 4× CPU reference for terrain and RLE, alpha, ordering, scroll, 8× sampling and safe fallback. Stop if paint or game state diverges. | 3–5 weeks | 1–2 weeks |
| 3. Integrated pilot | Eleven families, one walk cycle, portrait, water, lighting and effect fallbacks, save checks, toggle and measured desktop results. | 4–8 weeks | 2–5 weeks |
| 4. Production readiness | Stable catalog, regression harness, cross-platform checks, cache tuning, pack recovery and rights records. GPU expansion only if profiling warrants it. | 4–8 weeks | 2–4 weeks |
| 5. Trinsic demonstration | Approved route, coherent art sets and complete functional A/B report. Example art budget assumes 100–300 accepted family equivalents at one day each. | 4–8 weeks | 20–60 weeks |
| 6. Wider BG | Regional batches, remaining actor states, effects, UI, localization, repeatable sign-off and release support. Separate scene-media decision. | 12–30 weeks | Estimate per measured census below |
| 7. Expansions and SI | Verify base-only BG against the FoV pilot, then SI and SS. Revalidate imports, palettes, scenes, animations and saves per profile. | 3–6 weeks FoV, 8–16 SI, 3–6 SS | Use newly required families per profile |

**Decision-sized commitment.** Through phase 3 the estimate is **10–19 engineering/QA person-weeks plus 4–9 art/review person-weeks**. Fund phases 0–1 first. The next decision comes after 3–6 engineering/QA weeks, with evidence on side effects and inventory. A dedicated GPU implementation, if necessary beyond tuning, warrants a separate 4–10 engineering week estimate. The farther phases have much lower confidence.

**Artwork economics.** For each category multiply unique approved-frame equivalents by the measured hours including revisions, then divide by 40 for person-weeks. Track setup per family separately where significant. For a sensitivity check, 5,000 unique frames at 1, 3 or 8 hours each cost 125, 375 or 1,000 person-weeks before additional family setup. This is why Trinsic should measure accepted output per artist-day and why raw generation speed is a poor planning metric.

**Trinsic after validation.** Define the demonstration as the first playable town sequence. Preserve the introductory movie and menu in Classic until the scene path has its own scope. Record arrival, opening conversation and choices, street and shoreline, an interior threshold, furniture inspection, actor movement, scripted events and exit/re-entry. Capture day and night from separate controlled states. Rank unique visible frames and draw dependencies for the route. Commission connected ground and buildings first, then props, actors, complete motion sets and faces. Include adjacent areas visible at the agreed viewport. Proposed finish line is at least 95% of visible world-area time covered by approved art, all named foreground interactions and story close-ups reviewed, all fallbacks listed, and no functional discrepancies. Count post-occlusion pixels over time and report actors and portraits separately so ground coverage cannot conceal missing characters.

### Principal risks and decision triggers

| Risk | Early signal | Response |
|---|---|---|
| Game behavior changes | Different NPC wake, light update, path step, scripted event or extra paint | Block the change and trace the first differing call. Never compensate by editing scripts or AI. |
| Untracked draws or presentation lifetime | Ghosts after scrolling, changing layers, dialogue or resize | Audit raw accesses and guard bands. Disable HD for the affected target until complete coverage is proven. |
| Color mismatch | Frozen water, incorrect xform or bright night sprite | Narrow the eligible mask, use original indices and retain paired palette-state evidence. |
| Disagreeing packs | Wrong face, equipment or variant after a mod update | Match resolved digests, report conflicts, invalidate stale entries and fall back. |
| Art volume and rights | Rework rises, incomplete animation sets or unclear permissions | Pause that family, prioritize cleared material, retain Classic and rescope before commissioning more. |
| Sustained performance | High tail latency, oversized caches or many alpha chains | Profile the bottleneck, bound memory and compare CPU and GPU reference results before changing backends. |

## Distribution and rights

**Risk assessment for review, primarily under US law.** The project should be independent, noncommercial and clearly labeled as unofficial. Require users to provide legitimately acquired compatible game data. No game archives, extracted reference sheets, original palettes, save files or proprietary art should enter the public pack, sample projects, issue attachments or public CI. Keep local reference and build-output folders separate. Confirm the applicable edition's license terms and relevant jurisdictions with qualified counsel.

**Engine code.** [COPYING:1–17][] contains GPLv2. Individual files such as [shapes/vgafile.cc:1–19][] offer version 2 or later. Verify file-specific notices, third-party dependencies and licenses across each distributed target. Preserve authorship, copyright, license and warranty notices, mark changed files with dates and satisfy the applicable GPL terms for the modified program. The straightforward distribution plan is to accompany binaries with the complete corresponding source, including required build and installation scripts, and matching license text. See [COPYING:76–164][] and [GPLv2 sections 1–3](https://opensource.org/license/gpl-2.0). Keep incompatible restrictions off GPL code. Project noncommercial intent does not withdraw recipients' GPL rights.

**Game artwork.** Exult's software license provides no demonstrated clearance for EA's underlying expression. A faithful redraw can still adapt protected material. [17 USC sections 101 and 106](https://www.copyright.gov/title17/92chap1.html#106) address adaptations and the copyright owner's exclusive rights. [Section 107](https://www.copyright.gov/title17/92chap1.html#107) calls for a fact-specific fair-use assessment. Charging nothing and verifying ownership do not settle it. Review characters, portraits, branding, third-party content and contributor permissions individually. A standalone pack should have its own rights record.

**Publisher policy.** [EA's current content policy](https://help.ea.com/en/articles/security-and-rules/ea-content-policy/) allows certain personal fan uses under conditions. It also warns about obtaining assets by data mining, redistributing content, fan games and revivals, commercial uses and implied affiliation. I found no explicit Ultima VII remaster authorization there. The classification of a data-dependent mod and any extraction workflow needs review. Seek written, project-specific clearance covering processing, reference handling, public demonstrations and distribution before relying on those activities. Silence is not approval. Use EA's requested disclaimer where applicable and avoid official logos in project branding.

**Production and release options, from lowest dependency on game art to highest.**

1. Release the compatible engine changes and tools with independently created test patterns and permissively licensed examples. This is the recommended initial public deliverable.
2. Where permitted, let owners build locally from their own installation and cleared inputs. Share only reviewed processing instructions and independently authored material. Local processing reduces redistribution exposure. It does not establish permission for extraction, adaptation or use of external AI services.
3. Distribute reviewed replacement packs only under appropriate permissions, with asset-level provenance, contributor terms, credits and a removal process. Deltas and ownership checks still need a rights assessment.

For AI-assisted work retain the permitted source basis, tool terms, human sketches, authored edits and review history. Verify provider retention and training terms before submitting any protected reference. The [US Copyright Office's AI copyrightability findings](https://www.copyright.gov/newsnet/2025/1060.html) distinguish human creative contributions from purely generated output. Copyright in new contributions would still leave the underlying rights question unresolved.

**Recommendation for review.** Approve only the baseline, catalog design and single-pass capture experiment with cleared fixtures. Continue to the native compositor after indexed and gameplay parity are demonstrated. Defer broad art commissioning, release commitments and Trinsic production until the technical and rights decisions are independently resolved.

## Independent compositing check

I ran the JavaScript below as an in-memory design check. It exhausts all 1,296 four-operation sequences drawn from six cases, two palettes and 80 subpixel positions across 4× and 8×. **207,360 comparisons passed.** The reference immediately draws each operation. The alternative retains only the visible base and unresolved layers, then resolves them against a palette. A classic same-index write must erase prior HD detail, and a transformed cell intentionally falls back to the indexed result.

This is a one-channel, one-cell algebra check using arbitrary values. It does not exercise Exult, SDL, spatial clipping, decoded files, material lighting, performance or the quality of the proposed effect fallback. It is reproducible in a JavaScript console.

```js
const mix = (src, dst, a) => Math.round((src*a + dst*(255-a))/255)
let checks = 0
for (let seq = 0; seq < 6**4; ++seq) {
  const ops = Array.from({length:4}, (_,i) => Math.floor(seq/6**i)%6)
  // 0 gap, 1 classic index 1, 2 classic index 2, 3 HD opaque with
  // original index 1, 4 HD edge with original index 2, 5 transform
  let index = 0, base = 0, layers = []
  for (const op of ops) {
    if (op === 0) continue
    index = op === 5 ? (index+1)%3 : (op%2 ? 1 : 2)
    if (op === 4) layers.push(op)
    else if (op === 3) layers = [op]
    else { base = index; layers = [] }
  }
  for (const pal of [[0,52,199],[3,199,52]]) for (const s of [4,8]) {
    for (let k = 0; k < s*s; ++k) {
      const a = (k%4)*85, edge = 210-k, solid = 90+k
      let ref = pal[0], original = 0
      for (const op of ops) {
        switch (op) {
          case 1: original = 1; ref = pal[1]; break
          case 2: original = 2; ref = pal[2]; break
          case 3: original = 1; ref = solid; break
          case 4: original = 2; ref = mix(edge, ref, a); break
          case 5: original = (original+1)%3; ref = pal[original]; break
        }
      }
      let result = pal[base]
      for (const op of layers)
        result = op === 3 ? solid : mix(edge, result, a)
      if (index !== original || ref !== result) throw Error([seq,s,k])
      ++checks
    }
  }
}
console.log(checks)
```

[configure.ac:3]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/configure.ac#L3
[gamemgr/modmgr.cc:56–88]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemgr/modmgr.cc#L56-L88
[gamemgr/modmgr.cc:1240–1243]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemgr/modmgr.cc#L1240-L1243
[fnames.h:39–59]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/fnames.h#L39-L59
[shapes/shapevga.cc:974–981]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/shapevga.cc#L974-L981
[shapes/vgafile.cc:1240–1278]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L1240-L1278
[shapes/vgafile.cc:910–974]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L910-L974
[files/Flex.cc:100–145]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/files/Flex.cc#L100-L145
[shapeid.h:39–52]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.h#L39-L52
[shapeid.cc:150–304]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.cc#L150-L304
[data/bg/shape_files.txt:11–71]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/bg/shape_files.txt#L11-L71
[shapeid.h:228–283]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.h#L228-L283
[shapeid.cc:552–587]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.cc#L552-L587
[shapes/vgafile.h:357–381]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.h#L357-L381
[shapes/vgafile.cc:398–449]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L398-L449
[shapes/vgafile.cc:501–553]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L501-L553
[imagewin/ibuf8.cc:516–596]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/ibuf8.cc#L516-L596
[shapes/vgafile.h:417–423]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.h#L417-L423
[docs/flat_shapes.md:1–9]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/flat_shapes.md#L1-L9
[shapes/vgafile.cc:68–125]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L68-L125
[shapes/vgafile.cc:857–877]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L857-L877
[shapes/vgafile.cc:967–974]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L967-L974
[exult_constants.h:27–38]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/exult_constants.h#L27-L38
[shapes/shapevga.cc:748–811]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/shapevga.cc#L748-L811
[shapes/shapeinf.h:752–767]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/shapeinf.h#L752-L767
[objs/chunks.cc:1027–1089]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/chunks.cc#L1027-L1089
[paths.cc:105–131]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/paths.cc#L105-L131
[gamemap.cc:110–133]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemap.cc#L110-L133
[gamemap.cc:206–238]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemap.cc#L206-L238
[objs/chunkter.cc:86–133]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/chunkter.cc#L86-L133
[objs/chunkter.cc:248–267]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/chunkter.cc#L248-L267
[objs/chunks.cc:702–741]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/chunks.cc#L702-L741
[gamerend.cc:220–278]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamerend.cc#L220-L278
[gamerend.cc:520–617]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamerend.cc#L520-L617
[objs/chunks.cc:747–869]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/chunks.cc#L747-L869
[objs/chunks.cc:905–928]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/chunks.cc#L905-L928
[gamewin.cc:1114]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L1114
[gamewin.h:622–633]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.h#L622-L633
[gamerend.cc:648–708]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamerend.cc#L648-L708
[shapes/vgafile.h:124–147]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.h#L124-L147
[gamewin.cc:1226–1310]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L1226-L1310
[gamewin.cc:2091–2144]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L2091-L2144
[shapes/vgafile.cc:761–797]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L761-L797
[objs/objs.cc:959–964]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/objs.cc#L959-L964
[actors.cc:2089–2155]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actors.cc#L2089-L2155
[actors.cc:5144–5158]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actors.cc#L5144-L5158
[objs/animate.cc:592–595]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/animate.cc#L592-L595
[gamerend.cc:394–410]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamerend.cc#L394-L410
[actors.h:849–855]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actors.h#L849-L855
[actions.cc:294–309]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actions.cc#L294-L309
[frameseq.h:36–48]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/frameseq.h#L36-L48
[objs/animate.cc:320–451]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/animate.cc#L320-L451
[shapes/shapevga.cc:784–805]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/shapevga.cc#L784-L805
[data/bg/shape_info.txt:231–272]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/bg/shape_info.txt#L231-L272
[gamewin.cc:327–332]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L327-L332
[imagewin/iwin8.h:92–145]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/iwin8.h#L92-L145
[gamerend.cc:328–393]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamerend.cc#L328-L393
[gamerend.cc:624–632]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamerend.cc#L624-L632
[gamewin.cc:1652–1739]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L1652-L1739
[imagewin/imagewin.cc:1223–1305]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L1223-L1305
[imagewin/imagewin.cc:82–98]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L82-L98
[imagewin/imagewin.cc:947–1026]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L947-L1026
[imagewin/imagewin.cc:1045–1121]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L1045-L1121
[imagewin/imagewin.cc:2438–2527]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L2438-L2527
[configure.ac:479–503]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/configure.ac#L479-L503
[imagewin/imagewin.cc:616–718]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L616-L718
[gamewin.cc:544–553]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L544-L553
[imagewin/imagewin.cc:1656–1678]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L1656-L1678
[imagewin/imagewin.cc:1906–2007]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L1906-L2007
[imagewin/imagewin.cc:2181–2340]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L2181-L2340
[usecode/conversation.cc:205–328]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/usecode/conversation.cc#L205-L328
[usecode/conversation.cc:733–768]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/usecode/conversation.cc#L733-L768
[usecode/conversation.cc:912–924]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/usecode/conversation.cc#L912-L924
[gumps/Gump_manager.cc:181–214]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gumps/Gump_manager.cc#L181-L214
[gumps/Gump_manager.cc:287–339]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gumps/Gump_manager.cc#L287-L339
[gumps/Gump.cc:265–290]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gumps/Gump.cc#L265-L290
[gumps/Paperdoll_gump.cc:379–410]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gumps/Paperdoll_gump.cc#L379-L410
[drag.cc:297–342]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/drag.cc#L297-L342
[mouse.cc:214–226]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/mouse.cc#L214-L226
[effects.cc:1307–1356]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/effects.cc#L1307-L1356
[shapes/fontvga.cc:61–84]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/fontvga.cc#L61-L84
[shapes/font.cc:255–319]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/font.cc#L255-L319
[shapes/fontgen.cc:355–399]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/fontgen.cc#L355-L399
[scene_layer.h:213–252]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/scene_layer.h#L213-L252
[playscene.cc:393–416]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/playscene.cc#L393-L416
[imagewin/imagewin.cc:1335–1395]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L1335-L1395
[imagewin/imagewin.cc:2136–2166]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/imagewin.cc#L2136-L2166
[gamewin.cc:3146–3162]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L3146-L3162
[gamedat.cc:175–208]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamedat.cc#L175-L208
[README:708–735]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/README#L708-L735
[docs/art.txt:1–22]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/art.txt#L1-L22
[shapes/pngio.cc:267–353]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/pngio.cc#L267-L353
[shapes/Makefile.am:13–20]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/Makefile.am#L13-L20
[configure.ac:491–503]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/configure.ac#L491-L503
[shapeid.h:348–356]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.h#L348-L356
[shapeid.h:170–196]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.h#L170-L196
[imagewin/ibuf8.cc:43–109]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/ibuf8.cc#L43-L109
[imagewin/ibuf8.cc:360–516]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/ibuf8.cc#L360-L516
[imagewin/ibuf8.cc:672–716]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/ibuf8.cc#L672-L716
[imagewin/ibuf8.h:103–110]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/ibuf8.h#L103-L110
[shapes/vgafile.cc:443–449]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L443-L449
[shapes/vgafile.cc:580–589]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L580-L589
[gamewin.h:829–837]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.h#L829-L837
[gumps/VideoOptions_gump.cc:386–410]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gumps/VideoOptions_gump.cc#L386-L410
[gumps/VideoOptions_gump.cc:552–590]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gumps/VideoOptions_gump.cc#L552-L590
[conf/Configuration.h:44–74]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/conf/Configuration.h#L44-L74
[gameclk.cc:56–165]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gameclk.cc#L56-L165
[palette.cc:169–194]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/palette.cc#L169-L194
[palette.cc:391–495]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/palette.cc#L391-L495
[palette.cc:726–758]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/palette.cc#L726-L758
[gamewin.cc:1057–1081]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L1057-L1081
[exult.cc:2351–2361]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/exult.cc#L2351-L2361
[imagewin/iwin8.cc:97–174]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/iwin8.cc#L97-L174
[shapeid.cc:306–381]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.cc#L306-L381
[shapeid.cc:608–646]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.cc#L608-L646
[shapes/vgafile.cc:595–707]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L595-L707
[imagewin/ibuf8.cc:408–461]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/ibuf8.cc#L408-L461
[imagewin/iwin8.cc:232–251]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/iwin8.cc#L232-L251
[gamemgr/modmgr.cc:319–355]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemgr/modmgr.cc#L319-L355
[gamemgr/modmgr.cc:459–464]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemgr/modmgr.cc#L459-L464
[gamemgr/modmgr.cc:509–520]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemgr/modmgr.cc#L509-L520
[gamemgr/modmgr.cc:556–567]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemgr/modmgr.cc#L556-L567
[files/crc.cc:85–96]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/files/crc.cc#L85-L96
[readnpcs.cc:56–82]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/readnpcs.cc#L56-L82
[actorio.cc:68–76]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actorio.cc#L68-L76
[actorio.cc:466–485]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actorio.cc#L466-L485
[gamewin.cc:1124–1142]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamewin.cc#L1124-L1142
[gamemap.cc:220–239]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemap.cc#L220-L239
[objs/chunkter.cc:139–161]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/objs/chunkter.cc#L139-L161
[gamemap.cc:601–627]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemap.cc#L601-L627
[gamemap.cc:912–1004]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemap.cc#L912-L1004
[shapes/shapeinf.h:792–795]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/shapeinf.h#L792-L795
[docs/bgitems.txt:737–738]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L737-L738
[docs/bgitems.txt:1–46]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L1-L46
[docs/bgitems.txt:1018–1028]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L1018-L1028
[shapes/items.cc:210–229]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/items.cc#L210-L229
[docs/u7tech.txt:303–326]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/u7tech.txt#L303-L326
[data/bg/bg_mr_faces.in:1–2]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/bg/bg_mr_faces.in#L1-L2
[data/bg/bg_paperdol.in:1–54]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/bg/bg_paperdol.in#L1-L54
[data/shortcutbar.in:1–12]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/shortcutbar.in#L1-L12
[data/flx.in:1–34]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/flx.in#L1-L34
[data/bg/flx.in:1–19]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/bg/flx.in#L1-L19
[data/fonts/original.in:1–23]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/fonts/original.in#L1-L23
[data/fonts/serif.in:1–23]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/fonts/serif.in#L1-L23
[shapes/vgafile.cc:411–439]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L411-L439
[shapes/vgafile.cc:506–511]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L506-L511
[docs/exult_studio.txt:685–708]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/exult_studio.txt#L685-L708
[mapedit/shapelst.cc:678–694]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/mapedit/shapelst.cc#L678-L694
[mapedit/shapelst.cc:718–789]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/mapedit/shapelst.cc#L718-L789
[mapedit/shapelst.cc:964–987]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/mapedit/shapelst.cc#L964-L987
[mapedit/shapelst.cc:1079–1127]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/mapedit/shapelst.cc#L1079-L1127
[tools/ipack.cc:449–465]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/tools/ipack.cc#L449-L465
[tools/ipack.cc:629–645]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/tools/ipack.cc#L629-L645
[fnames.h:39–81]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/fnames.h#L39-L81
[fnames.h:141–172]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/fnames.h#L141-L172
[gamemap.cc:1521–1575]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/gamemap.cc#L1521-L1575
[docs/exult_studio.txt:632]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/exult_studio.txt#L632
[tools/gimp_plugin/u7shp.cc:1–10]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/tools/gimp_plugin/u7shp.cc#L1-L10
[tools/ipack.cc:95–121]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/tools/ipack.cc#L95-L121
[tools/ipack.cc:209–225]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/tools/ipack.cc#L209-L225
[tools/expack.txt:21–33]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/tools/expack.txt#L21-L33
[tools/splitshp.txt:21–26]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/tools/splitshp.txt#L21-L26
[tools/aseprite_plugin/Readme.txt:5–23]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/tools/aseprite_plugin/Readme.txt#L5-L23
[shapeid.cc:420–486]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapeid.cc#L420-L486
[imagewin/tests/test_gpu_lifecycle.cc:27–74]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/imagewin/tests/test_gpu_lifecycle.cc#L27-L74
[docs/bgitems.txt:147–149]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L147-L149
[docs/bgitems.txt:25]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L25
[docs/bgitems.txt:9]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L9
[docs/bgitems.txt:454]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L454
[docs/bgitems.txt:498]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L498
[docs/bgitems.txt:171]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L171
[docs/bgitems.txt:377]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L377
[docs/bgitems.txt:820]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L820
[docs/bgitems.txt:1019]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/docs/bgitems.txt#L1019
[data/bg/avatar_data.txt:10–18]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/bg/avatar_data.txt#L10-L18
[data/bg/avatar_data.txt:29–51]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/data/bg/avatar_data.txt#L29-L51
[actors.cc:142–147]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actors.cc#L142-L147
[actors.cc:115–134]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actors.cc#L115-L134
[actors.cc:808–825]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/actors.cc#L808-L825
[perf.cc:35–69]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/perf.cc#L35-L69
[COPYING:1–17]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/COPYING#L1-L17
[shapes/vgafile.cc:1–19]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/shapes/vgafile.cc#L1-L19
[COPYING:76–164]: https://github.com/exult/exult/blob/36a930a737fefc5de29d2ea1e89200fb1123fdb9/COPYING#L76-L164
