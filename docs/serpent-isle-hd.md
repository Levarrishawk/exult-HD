# Serpent Isle at 4×

This local Exult profile targets unmodded Serpent Isle. The first pass was tested with the GOG installation of The Silver Seed. Keep game data, generated art, captures and portable profiles in the ignored `.hd-work/` directory.

## Play

Open `.hd-work/Serpent-Isle/Play-Serpent-Isle.cmd` to start in the world. **Game-Menu.cmd** plays the [installed HD introduction](../tools/hd/si-intro/README.md#play-in-exult-on-windows) before opening the menu for character creation or loading. Press **Esc** to skip it or choose **View Introduction** to replay it. Both launchers use `serpent-isle.cfg` and the same local `si-gamedat/` and `si-saves/`. The Trinsic profile and saves are separate.

The profile uses Point at 4× and a 1280 × 800 window. During normal play, press **Ctrl + Shift + H** to compare the world, dialogue portraits and lettering with Classic. Close modal windows first. Remove `hd_pack_si` under `<video>` to disable this pack. Black Gate still uses `hd_pack`. Both settings can coexist.

## Monitor

The Monitor pass adds 346 world frames and revises three existing brick tiles. The local `.hd-work/Serpent-Isle/Monitor.html` gallery compares the same locations in Classic and HD. These captures are local test outputs and are separate from the pack build.

* Check the north gate at (1129, 2456) and the west gate at (791, 2745). Each arch has two unequal halves in shapes 212 or 213. The final stone at lift 4 comes from shape 931 or 959. The opening beneath the span should stay clear.
* Follow the brick walks south. Shape 18 supplies the running bond and shape 62 supplies the four diagonal joins against the cobbles. The weathered paths by the ruins use shapes 1 and 62.
* Compare the raised flagstones at the fountain garden around (927, 2580), the well at (1033, 2601) and the stone knights near (862, 2628). The well has eight parts and poses under a single SI shape. The fountains use three groups of six animation frames.

### Interiors and inhabitants

The interior pass adds 581 shared world frames and 520 personal poses for 20 character appearances. The local `.hd-work/Serpent-Isle/Interiors.html` gallery has 13 Classic and HD comparisons. **Residents** shows a staged lineup with the original dialogue portraits as a key. **Poses** shows five of the characters from several directions. These two views are for visual checks. The game still controls locations, schedules and equipment.

* Visit the tavern near (1052, 2645). Look for Lucilla and the knights around the tables. Shape 300 includes cutlery pointing in four directions, with separate handles and blades.
* Check the banquet hall around (1055, 2682). The four sections of the long table should join under the plates and glasses. The SI builder repaints the polished tables, carved counter corners and stone furniture to correct the sampling scale in older BG packs.
* Compare Cellia's pelts and cloaks near (908, 2518), the blue quilts near (1097, 2549) and Renfry's crematorium near (819, 2603). The furnace, bellows and conveyor retain their individual animation frames.

The Silver Seed map test covers the rectangle from (768, 2448) through (1151, 2783), including the waterfront and approaches. It verified 124,375 terrain placements, 2,646 fixed objects and 1,664 visible top-level movable placements. The scan reads the starting map and skips voids, empty masks, invisible eggs, path markers and container contents. It does not predict objects introduced by scripts, inventories or later saves.

Personal poses are generated from SI artwork for NPCs 62–80 and 150, including two appearances of Simon. The world figures use portrait details such as Shazzana's eye patch, Spektor's cap and Brendann's helmet badge. Unnamed pikemen and characters elsewhere who share a body retain their own generic version. Empty poses stay empty. Exult generates mirrored poses from the corresponding stored frame.

## Knight's Test and the surrounding wilderness

This pass adds 303 world frames, including 208 creature and character poses. Open `.hd-work/Serpent-Isle/Knights-Test.html` for 14 Classic and HD comparisons of the rooms, forest, coast and mountain pass. The gallery includes staged views of creatures and activated effects. The game controls when and where encounters occur.

* Follow the road north from Shmed's lodge at (808, 2266). Check the entrance against the rock face and the snow line where the four mountain sections meet.
* In the fountain chamber, look for the green and gold hangings and thirteen pillars. The two fountains retain their moving highlights. Further inside, check the monolith near (911, 2188), the loose rubble and the claw and scroll near (885, 2104). The flame jet has 16 active frames with a common nozzle position. The ring, trap, glowing spheres and blue inlay keep their original palette animation.
* Outside, compare the cypresses, undergrowth and pond reeds. The wildlife artwork covers brown and white bears, timberwolves, snow leopards and winged vipers. The two additional goblin bodies use their own colors and do not inherit Simon's personal appearance.

The Silver Seed scan covers (736, 2032) through (1183, 2447), immediately north of the Monitor survey. It verified 167,895 terrain placements, 613 fixed objects, 343 top-level movable placements and every populated pose for the 14 shapes referenced by local creature generators. Like the town scan, it excludes voids, cutaways, registration marks, container contents and scripted changes. Across the island, the new terrain frames cover another 3,684 placements.

## Fawn's canals, bridges and architecture

The Fawn pass adds 428 world frames and revises 23 paving tiles. Open `.hd-work/Serpent-Isle/Fawn.html` for 14 Classic and HD comparisons, including cutaways of the gatehouse, west bridge and sanctuary.

* Enter from the south at (1033, 1946). The timber drawbridge sits between the two towers. Follow the road past the blue pennants and the gardens to the double doors. Each leaf has separate upper and lower parts.
* At the west bridge near (1000, 1671), compare the pale parapet, flowerpots and checked stone deck. The six stone crossings use two orientations. Each has four unequal arch pieces and eight floor panels at lift 5. The low cutaway shows the springers underneath.
* The canal banks share the open sea's wave pattern. Shapes 14, 38 and 39 combine masonry and water on individual tiles. Shape 15 supplies the running bond, checks and trim. The same paving changes apply wherever the game uses those frames.
* In the fountain court near (1032, 1791), three pieces form the unicorn on the island. The spouts have six frames per side. Exult still applies the water reflections and the transforms in the lamp panes and temple windows. The six reflection-only frames of shape 153 stay in Classic.

The Silver Seed scan runs from (848, 1616) through (1151, 1999). It verified 115,092 terrain placements, 3,833 fixed objects and 1,763 top-level movable objects. The scan excludes voids, damage cells, trigger and path markers, container contents and later scripted changes. Native captures use a separate game directory. They verify rendering at the starting state and leave the player's saves untouched.

### Fawn's interiors and inhabitants

Open `.hd-work/Serpent-Isle/Fawn-Interiors.html` for 16 Classic and HD comparisons. **Residents** shows a staged lineup with a matching portrait key. **Poses** shows several directions and gestures, including four views of Buster. The other comparisons are cutaways of the starting world. Locations, schedules, equipment and dialogue still come from the game.

* At Jendon's inn around (945, 1765), a blue counter runs between two corners and turns toward the door. Check the gold edging at both bends and the red checks on the dining tables. The other comparisons include Delin's workshop, the gem cases, the audience chamber and the easel on the terrace.
* The pack adds 265 shared frames and revises 18 furnishings and decorations. It covers all nine creature shapes called by the area's encounter generators. The guard uses the matching 28 poses of Black Gate shape 485. Frame 25 of the glass counter top (518) remains a pure palette transform.
* There are 420 personal poses for NPCs 46–61 and Buster (260). Garth, Joth and Voldin share captain shape 855. Their hair, beards and moustaches distinguish them in the world. Kylista wears a white veil and pearls, Yelinda has a jeweled circlet, and Jorvin's helmet bears a red stone. Only Buster gets the red collar and brass tag. His key uses the dog body because face slot 260 contains a compass.

## Moonshade's streets, gardens and architecture

The Moonshade pass adds 325 world frames. Of these, 35 use matching Black Gate frames and 290 use the Serpent Isle artwork. Open `.hd-work/Serpent-Isle/Moonshade.html` for 18 Classic and HD comparisons of the streets, gardens, waterfront and palace.

* Start at the vineyard west of town. The 64 trellis panels at lift 6 are separate from the 26 grapevines below them. Lowering the cutaway reveals the vines and posts. The wine press at (2179, 1875) keeps the same wood grain across all 14 frames, including the wider pouring frames.
* Follow the cobbles to the palace. The black and plum diamonds use all four diagonal cuts. Each of the five steps near (2307, 1834) consists of two overlapping pieces. The gold trim follows the folds of the plum runner.
* At the waterfront, check the steps down to the barge at (2315, 1883) and the timber bridge near (2302, 1919). The timber sides in shapes 212 and 213 match frames of Black Gate shapes 214 and 215.
* Visit the brick flower beds at (2467, 1961) and the palms by the telescope at (2488, 2040). The glass retains the original palette transforms. Farther south, the four pieces of the serpent gate at (2456, 2087) share a single carved surface. The steps beyond the gate lead down to tall grass.

The Silver Seed survey covers (2032, 1712) through (2527, 2159). It verified 193,237 terrain placements, 2,945 fixed objects and 2,055 top-level movable objects. The scan excludes voids, cutaway masks, the barge registration marker, triggers, paths, container contents and changes after the starting state. Personal poses are checked separately.

### Moonshade's interiors and inhabitants

Open `.hd-work/Serpent-Isle/Moonshade-Interiors.html` for 20 Classic and HD comparisons. **Residents** has a portrait key for the twenty residents with individual dialogue portraits. **Automata** identifies the eighteen machines that share shape 747, followed by the goblin messenger and Petra. **Poses** shows different directions and gestures. These three lineups are staged. The room views show the starting world in a separate test profile.

* Look for the three musicians in the Blue Boar near (2228, 1795). The harpsichord has individual keys and strings. The floor shows through the harp strings. Compare the studs on the xylophone bars, the lute strings and the clock dial above the hearth.
* Visit Torrissio's workshop near (2325, 1994). The two dismantled automatons on the benches face opposite ways. Their metalwork follows the original gaps between parts. The flasks beside them also appear on the laboratory desks and counters.
* Check the colored tubes and cauldron beside Gustacio's glasshouse, the mirror and music box by Frigidazzi's bed, and the books and scrolls in the Seminarium. The apparatus retains its cycling palette indices.

This pass adds 437 shared frames and revises 50 existing ones. All populated frames for the 15 shapes referenced by the local encounter generators are covered, including boars, ratmen and nagas. The bed and bucket registration blocks remain in Classic.

The 1,028 personal poses follow the 39 entries in [the Moonshade NPC list](../content/sifixes/src/header/si/si_npcs.uc). They include NPCs 4–33, 191–194, 198–200, 206 and 216. The enamel colors and brass pins are artistic choices that distinguish the automatons by household or duty. Petra uses her own body (658) and silver braid. No changes to schedules, dialogue or equipment are required.

## Mountains of Freedom and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Freedom.html` for 24 Classic and HD comparisons. **Residents**, **Poses** and **Encounters** are staged lineups. The other views show the starting world, including cutaways, in a separate test profile.

* Start at Stefano's fire near (2192, 1385). Compare the narrow carpet border, brickwork and dishes. The mine passages include webs in four orientations. The sliding doors farther east have separate horizontal and vertical frames.
* At (2488, 1381), the winch overlooks two drawbridge sections. Eighty rock sections across shapes 840, 843 and 844 meet the unpainted dark floor of the chasm. The small solid-color masks at the end of each series remain in Classic.
* Compare **Catwalk** and **Underneath** near (2361, 1490). Eight boards in two columns meet the supports at lift 10. The winch and levers sit at lift 11. Look southwest for the vine-covered timber structure and the rope descending into a sinkhole.
* At (2486, 1651), look for the Infinity Bow beside the spider statue. Four monoliths stand among the autumn trees. Compare the clearing in daylight and at night, then check the snow line and northern beach.

The pass adds 403 shared frames, including 23 verified Black Gate matches and 380 drawn from Serpent Isle. The new terrain frames cover 5,980 placements across the island. The pack builder now writes the lighting surface before the animation flag on every cycling frame. This also restores live colors on seven dream creature poses and ten strange plant frames.

The 374 personal poses cover the three jailers, the four prisoners, Stefano, Lorthondo, Teldrono, the pirate, Sabrina, the Gargoyle prisoner and Watson. The different enamel colors and pins on the jailers are artistic choices. DeathMare uses the shared nightmare body with live fire colors. The pack leaves dialogue, schedules and quest behavior to the game.

The Silver Seed survey covers (2160, 1296) through (2687, 1407) and (2000, 1408) through (2687, 1823). These bands include the six [Freedom regions](../content/sifixes/src/misc/location_ids.uc) and their approaches, leaving out the Isle of the Mad Mage. The checks verified 236,055 terrain placements, 1,816 fixed objects, 1,740 top-level movable objects and every populated pose for 24 encounter shapes. The counts exclude voids, unpainted chasm fills, damage cells, cutaways, paths, triggers, container contents and later scripted changes.

## Gorlab Swamp and the Dream Realm

Open `.hd-work/Serpent-Isle/Dream-Realm.html` for 27 Classic and HD comparisons. **Dreamers** and **Poses** are staged in Exult. **Encounters** and **Dream Crystal** compare individual frames from the archives and the installed pack. The other 23 views come from the starting world in a separate test profile.

* Follow the marsh trail to the burned ruins near (1561, 1417). Three fires burn at lift 6. Compare **Burned ruins** and **Nightfall**, then check the bubbles among the reeds. The bubble frames follow Serpent Isle's animation order.
* In Siranush's cottage near (2918, 1079), nine panels form the red and gold carpet. South of the cottage, the fountain sits above a sheer drop. Follow the blue stars and rings across the gap. **Map seam** spans the wrap from x = 3071 to x = 0.
* Look for Lord British near (168, 1092), then follow the broken ledges to the standing stones near (88, 1299). Each of the five pulse colors has six frames. The intact Dream Crystal and its fragments retain their cycling highlights.
* The Wall of Lights at (164, 1408) starts with a palette transform. Exult draws that frame in Classic. In the other nine frames only the light points receive new artwork, leaving the scene visible through the wall.
* Rabindrinath stands beside the fire near (2876, 1463). East of the hearth the two leaves of the castle doors meet at x = 2927. The upper sections sit five lifts above the lower ones.

This pass adds 639 shared frames, including 91 verified Black Gate matches and 548 built from Serpent Isle. The terrain art covers another 25,405 placements across the island. The single-color fill beneath the ice stays in Classic.

The 218 personal poses cover Siranush, Rabindrinath, Iolo, Lord British, Stefano, Cantra, Byrin, Ensorcio and Filbercio in the Dream Realm. Cooler highlights on the dream doubles are an artistic choice. The personal poses use separate NPC numbers, so the waking characters keep their existing appearances. Smith uses the shared nightmare body with live fire colors.

The Silver Seed survey covers the [Gorlab and Dream World regions](../content/sifixes/src/misc/location_ids.uc) and their approaches. Gorlab spans (1328, 1360) through (1775, 1663). Both sides of the Dream Realm span y = 1024 through 1551, with x = 2800 through 3071 and x = 0 through 255. Counts exclude voids, solid fills left in Classic, cutaways, markers, triggers, container contents and later scripted changes.

| Region | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Gorlab Swamp | 135,251 | 786 | 449 | 16 |
| Dream Realm | 158,630 | 1,450 | 944 | 11 |

## Monk Isle and the monastery

Open `.hd-work/Serpent-Isle/Monk-Isle.html` for 31 Classic and HD comparisons. **The order** and **Poses** show staged characters in Exult. **Bells and berries** and **Manuscripts** show individual archive frames alongside their HD counterparts. The other views show the starting world, including cutaways, in a separate test profile.

* The three bells at (2453, 1065), (2456, 1065) and (2459, 1065) hang at lift 13. Each has eight frames. Five different views of the casting repeat as it swings back and forth. The yoke stays attached even as the frame dimensions change.
* At the south entrance, the doors meet at lifts 0 and 5 under a two-piece stone lintel at lift 9. Follow the aisle to the stone ankh at (2408, 1138). The open book of prophecies rests on the altar at (2409, 1141), two lifts above the floor.
* East of the aisle, the library holds a magic lens at (2423, 1171), a blue book and loose scrolls. The three views of the lens have different glass outlines. The last scroll frame keeps its live palette highlights.
* The eastern orchard has 18 berry bushes. The four harvest states show nine berries, four, two and finally bare foliage. Below the island, look for the iron-faced drawbridge near (2744, 1085), the two serpent statues and the four sections of the Serpent Gate.

This pass adds 141 shared frames, including five verified Black Gate matches and 136 built from Serpent Isle. The new frames cover another 527 terrain placements across Serpent Isle.

The 234 personal poses cover Karnax, Miggim, Thoxa, Braccus, Draxta, the three silent monks and Xenka. The first eight share body 250. Xenka uses body 392. The six available portraits guide the faces. The silent monks have no portraits, so their shadowed hoods and distinct edging are artistic choices. The lineup shows all nine together regardless of their starting positions or quest state.

The Silver Seed survey covers [Monk Isle and its underground passages](../content/sifixes/src/misc/location_ids.uc), rounded out to whole chunks. The island spans (2240, 928) through (2559, 1279) and the passages span (2592, 1024) through (2815, 1247). Counts exclude cutaways, voids, markers, triggers, container contents and later scripted changes.

| Region | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Monk Isle | 112,581 | 610 | 571 | 3 |
| Underground passages | 12,177 | 119 | 134 | 2 |

## The Sleeping Bull Inn and surrounding wilderness

Open `.hd-work/Serpent-Isle/Sleeping-Bull.html` for 33 Classic and HD comparisons. Start at **Bull sign**, then follow the steps into the **Common room**. **Whole inn**, **Ground floor** and **Upstairs** each combine sixteen adjoining captures and include links to the 3840 × 2400 images. **Company** and **Poses** are staged in Exult. **Parrots** and **Details** compare individual frames. The other views show the starting world with different floors exposed and the common room under two lighting conditions.

* At (1315, 2228), the hanging sign uses the ironwork from the Black Gate stable sign. Serpent Isle has its own horned silhouette in frame 360.7. The bronze finish and brass nose ring are artistic choices.
* At lift 11, eleven panels finish the east side of the inn roof. Three panels fill the join between the wings and another three cover the western outbuilding. Look for the thirteen beds upstairs, the bar at (1287, 2230) and the five steps just inside the east entrance.
* West of the inn, two dirt tiles meet at (1223, 2256) and (1224, 2256). Three sections of thatch shelter the animal pens to the south. Follow the trail past the trees to the timber platforms. A stack of boards conceals monetari at (1379, 2381). The pack includes all eight coin piles and both orientations of the pale rock outcrops.
* Hawk starts at (2803, 196) in the northern cell of a separate jail. The [location definitions](../content/sifixes/src/misc/location_ids.uc) group this small map with the inn.

This pass adds 54 shared frames and 300 personal poses for Devra, Argus, Byrin, Kane, Hawk, Flindo, Selina, Ensorcio, Wilfred, Ale and two goblins. The nine human appearances draw on the original dialogue portraits. Ale has blue tips on the flight feathers to distinguish the inn's parrot from the shared green bird. The two goblins use individual colors and markings because their face slots are blank or unrelated. Miggim keeps his Monk Isle appearance. The lineup includes Wilfred regardless of quest state.

The survey extends beyond the inn to the northern watchtower, western pond, animal pens and southeastern shoreline. It checks the original terrain, fixed scenery, top-level movable objects and encounter generators. Counts exclude markers, cutaways, container contents and later scripted changes.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Inn and approaches (1024, 2016) to (1407, 2431) | 157,491 | 1,300 | 859 | 11 |
| Southeast coast (1408, 2320) to (1567, 2431) | 11,269 | 66 | 7 | 0 |
| Hawk's jail (2800, 192) to (2815, 223) | 512 | 4 | 16 | 0 |

## The Goblin King's camp and surrounding wilderness

Open `.hd-work/Serpent-Isle/Goblin-Camp.html` for 37 Classic and HD comparisons. **The camp**, **Inside the huts** and **Northern huts** each combine sixteen in-game captures with links to the 3840 × 2400 images. **Inhabitants**, **Poses** and **Crown** show staged figures. **Details** compares individual frames from the archives.

* At (747, 1431), Pomdirgun stands beside the bed in the long hall. The gold band, pointed ears, hoop earrings and linked chains follow [portrait 270](../content/sifixes/src/header/si/si_faces.uc). His NPC number is 265 and his body is shape 354. The nearby crowned red statue at (783, 1499) is a separate shape, 854.9. Its pixels and registration match Black Gate's lich, frame 354.16.
* The timber walls have tall and low sections in both orientations. Compare the lashings at the hall and the gaps between the vine-covered rails near the northern huts. Johnson starts in the eastern hut at (760, 1304). Chuck stands near the well at (713, 1340), beside three fire rings.
* South of the camp, the serpent dagger at (701, 1510) retains its live green highlight. Along the western shore, nineteen magic plants grow among the trees. The cave to the north holds a magic helm and jewelry.
* The guard at (591, 1832) stands west of the hollow tree. Look for the stairs at (603, 1832) and the pumice just north of them. The cave survey includes the underground chessboard, Firedoom staff, barred passages and chambers surrounded by water. The stairs at (682, 1593) lead out near the camp.

This pass adds 94 shared frames, including one verified Black Gate match and 93 built from Serpent Isle. They cover another 558 terrain placements. The 624 personal poses cover the [camp residents](../content/sifixes/src/header/si/si_npcs.uc) and the tree guard. The eighteen numbered goblins share two bodies. Their individual sashes, markings and ornaments are artistic choices. Johnson uses the pikeman's green and white. The king's pose sheet includes all 26 stored frames and two reflections.

The Silver Seed survey covers the following inclusive tile bounds. It excludes voids, cutaways, registration markers, triggers, container contents and later scripted changes. Some of the 17 encounter shapes occur in more than one area.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Camp and forest (576, 1168) to (799, 1599) | 74,552 | 665 | 511 | 4 |
| Western shore (480, 1168) to (575, 1599) | 29,640 | 179 | 82 | 5 |
| Hollow tree (544, 1792) to (639, 1887) | 9,214 | 0 | 8 | 3 |
| Lower caves (288, 1824) to (543, 2047) | 17,127 | 111 | 137 | 9 |
| Upper caves (432, 1632) to (607, 1791) | 10,218 | 29 | 69 | 3 |

## Gwani village and the frozen wilderness

Open `.hd-work/Serpent-Isle/Gwani.html` for 39 Classic and HD comparisons. **West caves**, **East caves** and **Ice cliffs** each combine sixteen captures. Follow the full-size links to inspect the 3840 × 2400 views. **Inhabitants** and **Poses** show staged figures. **Wildlife**, **Frost serpent** and **Details** compare individual frames from the archives.

* Myauri and Bwundiai stand outside the western cave. Inside, Yenani starts beside the table at (950, 862). Neyobi rests on the pelt at (1013, 874), beside the fire. Her smaller body has 20 stored poses, including the resting frame 13.
* Baiyanda stands below the eastern caves and Mwaerno starts north of the village. Look for Gilwoyai and Kapyundi on the ice near (997, 693) and (996, 666). Three fishing rods lie in the nearby cave. The ice raft sits to the west at (975, 638).
* At the northern camp, Hazard stands among benches and crates. The gloves at (1224, 455) match Black Gate frame 579.0. The two trappers share a body but use different portraits, 280 for Hazard and 289 for Fitch. Fitch starts in the covered southern passage at (871, 1335).
* The western floes have an ice corpser encounter. Penguin encounters line the shore and surround the wreck. The frost serpent uses blue for both the highlights on its scales and the spray around its neck. The brush separates them so the water shows through the wake.

The pass adds 213 shared frames, including one Black Gate match, and covers another 4,014 terrain placements. It also revises 32 existing snow transitions so the snowfield continues into the cave entrances. The 296 personal poses cover the [eight village residents and two trappers](../content/sifixes/src/header/si/si_npcs.uc). The individual coat tones and shoulder straps interpret the original portraits. The shared adult bodies retain matching poses for other Gwani.

The Silver Seed survey covers the following inclusive bounds. It excludes registration markers, cutaways, solid fills, triggers, container contents and later scripted changes. Eight distinct encounter shapes occur across these areas.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Village and ice field (816, 816) to (1135, 975) | 28,996 | 229 | 84 | 3 |
| Eastern caves (1136, 736) to (1167, 911) | 2,555 | 17 | 23 | 1 |
| Northern hunting grounds (960, 608) to (1135, 815) | 22,706 | 116 | 130 | 4 |
| Western ice floes (752, 432) to (959, 815) | 74,459 | 0 | 19 | 3 |
| Shipwreck and sea ice (960, 432) to (1135, 607) | 26,023 | 0 | 97 | 2 |
| Trapper camp and ice plains (1136, 416) to (1343, 607) | 26,735 | 144 | 129 | 3 |
| Southern cave mouths (896, 1088) to (1007, 1119) | 2,018 | 29 | 0 | 0 |
| Southern ice trail (880, 1120) to (943, 1215) | 5,332 | 8 | 0 | 0 |
| Ice Plains passage (848, 1216) to (943, 1359) | 7,011 | 103 | 53 | 2 |

## Skullcrusher and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Skullcrusher.html` for 48 Classic and HD comparisons in six groups. The three panoramas have full-size links. The lineup, pose sheets, creatures, relics and coffin sequence are staged for inspection. In play, Exult supplies the encounters and controls the timing of Vasculio's appearance.

* Start at the rune stones west of the gate. Follow the cobbled path past the stream to the cell and laboratory. The flux analyzer at (1090, 1011) has twelve frames. Look for the thin edges of the transparent field at (1111, 996) and the orb beside it.
* In the coffin room, the [awakening effect](../content/sifixes/src/header/si/si_sprites.uc) uses sprite 61. Its twenty frames include the open lid, the dissolving blue figure and the spark that travels around the coffin. The image grows to the right and down while the lid stays in place.
* Check the sixteen pieces of red carpet starting at (1187, 1043). Farther east the road meets the lava river. Shapes 177 and 184 supply 36 ground frames. The fire elemental uses its own cycling highlights.
* South of the entrance, the two serpent basins at (1007, 1231) and (1037, 1239) face different directions. Compare the flowing water and the dry states. Continue south to the woods and the lodge near (1218, 1300).
* North of the pools, follow the mushroom-lined paths to the broken stone enclosure in the ice maze. The frozen shore has ice creatures and an ice dragon. The woods and lower passages also use the wildman, magic gremlin and undead.
* The underground map wraps from x = 3071 to x = 0. Look for the Serpent Swords among the skeletons at (201, 2180) and on the table at (58, 1915).

This pass adds 324 shared world frames, including two Black Gate matches, 20 effect frames and 258 personal poses for [nine residents](../content/sifixes/src/header/si/si_npcs.uc). It covers another 5,223 terrain placements. Vasculio uses NPC 294, body 588 and [portrait 264](../content/sifixes/src/header/si/si_faces.uc). The five automatons and three Gwani have no individual portraits. Enamel colors, brass pins, coat tones and straps distinguish them from other characters with the same bodies.

The Silver Seed starting-map survey checks 369,256 terrain placements, 2,401 fixed objects, 3,329 top-level movable objects and 32 distinct encounter shapes across these inclusive bounds. It excludes solid fills, cutaways, markers, container contents and later scripted changes. Exult reports two type-zero trigger warnings in these views. The original triggers and quest scripts are unchanged.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Western gates and Vasculio's house (928, 976) to (1103, 1103) | 13,515 | 152 | 110 | 3 |
| Southern shrine (944, 1104) to (1103, 1327) | 16,710 | 285 | 89 | 1 |
| Coffin chamber (1104, 912) to (1183, 1007) | 4,088 | 46 | 16 | 0 |
| Lava river and halls (1104, 1008) to (1391, 1183) | 37,012 | 186 | 517 | 3 |
| Serpent gate and pools (1184, 768) to (1295, 1007) | 17,997 | 178 | 200 | 5 |
| Northern maze (1104, 608) to (1295, 767) | 13,469 | 186 | 212 | 5 |
| Ice labyrinth (1296, 608) to (1583, 831) | 41,381 | 563 | 76 | 4 |
| Exit guard and cliff (1296, 832) to (1391, 1007) | 9,325 | 68 | 17 | 0 |
| Frozen shore and ruins (1392, 832) to (1583, 1007) | 26,987 | 154 | 144 | 5 |
| East gate and maze (1392, 1008) to (1583, 1135) | 12,581 | 220 | 142 | 0 |
| South tunnels and woods (1104, 1184) to (1391, 1375) | 50,744 | 179 | 219 | 8 |
| Eastern forest (1392, 1136) to (1551, 1375) | 37,383 | 66 | 62 | 9 |
| Western ice (1104, 768) to (1183, 911) | 5,031 | 38 | 33 | 1 |
| Southern passage (944, 1328) to (1103, 1375) | 4,249 | 29 | 61 | 2 |
| Western catacombs (2832, 2048) to (3071, 2287) | 23,710 | 20 | 425 | 3 |
| Eastern catacombs (0, 2048) to (239, 2287) | 28,912 | 18 | 583 | 7 |
| Northern catacombs (0, 1792) to (191, 2047) | 26,162 | 13 | 423 | 3 |

## Spinebreaker and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Spinebreaker.html` for 51 Classic and HD comparisons. **Overview** includes full-size panoramas of the Grand Shrine of Order, the central courts and the antechamber. The lineup, wilderness encounters and active Wall of Lights are staged views. The game controls their timing and location.

* Start at the snow-covered doors around (1897, 736). Four pieces of the mountain span the opening. Look for the password guard at (1894, 630), the automaton with Batlin's voice at (1897, 663) and the hierophant's butler by the blue bed at (1974, 614).
* At the carpet hall, the four blue and gold sections meet between (2073, 663) and (2078, 668). Two smaller brown rugs repeat the central motif. Continue past the stone courts to Deadeye's passage and the Metal Man at (2343, 661).
* In the northern cave, the brass shield lies among the bones at (2232, 429). Follow the blue flames along y = 415. There are 27 flame objects on 26 tiles, including two at x = 2265. Shape 561 has sixteen frames, three of which tint the background through palette index 248.
* In the Grand Shrine, blue columns rise in two sections beside the carpet. The channels have four different triangular edge tiles. The [blue Wall of Lights](../content/sifixes/src/header/si/si_shapes.uc) uses nine placements of shape 473. The resting frame uses the original translucency effect. The nine active frames keep the blue palette cycle and the gaps between the bands.
* On the ridge, the rod at (2342, 340) uses SI shape 489. In The Black Gate that number belongs to a companion. On the western snowfields look for the stump at (1591, 522) and the scattered ruins farther south.

This pass adds 48 shared frames, including one Black Gate match, and covers another 498 terrain placements. The 196 personal poses cover four [automatons](../content/sifixes/src/header/si/si_npcs.uc), Brunt, Deadeye and Palos. The enamel and pin combinations distinguish the four machines. Palos uses NPC 272 and [face 273](../content/sifixes/src/header/si/si_faces.uc). Selina retains her Sleeping Bull artwork. Batlin uses the existing shared creature shape 318.

The Silver Seed starting-map survey checks 290,998 terrain placements, 2,399 fixed objects, 1,640 top-level movable objects and 13 distinct encounter shapes across these inclusive bounds. It excludes voids, cutaways, markers, container contents and later scripted changes. Exult logged two type-zero trigger warnings during the captures. No trigger records or quest scripts changed.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Western doors and halls (1840, 512) to (1983, 767) | 14,192 | 135 | 256 | 0 |
| Serpent gate and carpet hall (1984, 512) to (2095, 767) | 13,600 | 436 | 391 | 2 |
| Central courts (2096, 592) to (2207, 751) | 12,530 | 333 | 248 | 3 |
| Northern galleries (2096, 512) to (2207, 591) | 2,855 | 161 | 67 | 1 |
| Antechamber and east halls (2208, 512) to (2351, 751) | 16,217 | 261 | 354 | 0 |
| Eastern passage (2352, 512) to (2399, 751) | 4,296 | 60 | 0 | 1 |
| Blue flame cavern (2160, 336) to (2303, 511) | 9,987 | 106 | 89 | 4 |
| Grand Shrine and ridge (2304, 336) to (2399, 511) | 9,450 | 381 | 176 | 1 |
| Northwestern ice (1840, 416) to (2159, 511) | 23,556 | 45 | 0 | 2 |
| Western snowfields (1584, 480) to (1839, 591) | 21,155 | 34 | 0 | 2 |
| Glacier trail (1584, 592) to (1759, 687) | 10,908 | 46 | 20 | 1 |
| Southwest ruins (1584, 688) to (1839, 879) | 39,279 | 87 | 10 | 2 |
| Southern wilderness (1840, 768) to (2095, 879) | 19,394 | 119 | 5 | 4 |
| Southern caves (2096, 752) to (2223, 879) | 10,937 | 59 | 24 | 1 |
| Southeastern slope (2224, 752) to (2399, 783) | 5,101 | 0 | 0 | 0 |
| Eastern ice (2400, 336) to (2543, 783) | 52,318 | 44 | 0 | 2 |
| Southern ice flats (1744, 880) to (2399, 927) | 17,347 | 76 | 0 | 2 |
| Northern shore (2032, 336) to (2159, 415) | 7,876 | 16 | 0 | 0 |

## Isle of Crypts and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Isle-of-Crypts.html` for 52 Classic and HD comparisons. The three panoramas follow the western corridors, the lower tombs and the approach from the east. The staged views separate the inhabitants and individual objects from their surroundings so you can compare poses and see pieces normally hidden under other artwork.

* The four sections of the serpent gate meet around (229, 841). A ruined study stands to the south, near the western tombs. In the chamber at (279, 918), a brass rim surrounds the cycling floor. The red object at (269, 925) has its own live pink highlights.
* The [skeletal dragon and mummy](../content/sifixes/src/header/si/si_shapes.uc) have encounter triggers at (266, 940) and (428, 946). The dragon has 16 populated poses, including the blue spell and green eye. The mummy has 26, with a slit between the linen wraps that follows the moving head.
* Look for the raised stone slabs at (349, 920), (424, 953) and (440, 990). The final wall section at (393, 1036) stands between the benches and the chest. The pack includes the four blackrock serpent frames, Serpent Staff and Serpent Armour used by the original scripts.
* On the northern island, Magebane and a blue egg share (601, 597) at lift 1. The 28 nests and 24 eggs are separate objects. The seventh nest frame carries the cycling pink egg. All five Magebane poses match Black Gate shape 559.
* Five blue floor panels lie between the posts in the western caves. The curved heater shield lies at (227, 727). Two fallen dragons use the same bone shading as the moving creature. The pass also includes the scale armour and lightning whip inside containers and the remaining filari piles.

This pass adds 87 shared frames, including five Black Gate matches. The Silver Seed starting-map survey checks 292,415 terrain placements, 906 fixed objects, 546 top-level movable objects and ten distinct encounter shapes. Counts exclude solid fills, cutaways, markers, container contents and later scripted changes. The survey stops short of the Dream Realm and the Maze. Exult logged two type-zero trigger warnings during capture. The original map contains a type-zero record at (598, 589) near Magebane. The pack leaves the original triggers and quest scripts unchanged.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest landing (112, 800) to (255, 895) | 9,133 | 51 | 33 | 0 |
| Western tombs (112, 896) to (255, 1023) | 10,994 | 70 | 8 | 0 |
| Northern chambers (256, 800) to (447, 943) | 19,900 | 111 | 52 | 2 |
| Eastern approach (448, 800) to (591, 943) | 18,840 | 12 | 0 | 1 |
| Inner tombs (256, 944) to (447, 1055) | 10,534 | 138 | 202 | 3 |
| Entrance and stairs (448, 944) to (591, 1055) | 10,996 | 54 | 2 | 1 |
| Southern floes (256, 1056) to (591, 1135) | 22,178 | 24 | 0 | 0 |
| North channel (256, 432) to (495, 799) | 80,904 | 0 | 0 | 2 |
| Northern penguin island (496, 432) to (751, 687) | 61,000 | 0 | 53 | 2 |
| Iceberg passage (496, 688) to (751, 799) | 26,871 | 0 | 0 | 1 |
| Western ice caves (0, 672) to (255, 799) | 8,677 | 233 | 94 | 3 |
| Western tunnels (0, 800) to (111, 1023) | 8,585 | 213 | 102 | 4 |
| Northeast strait (592, 800) to (751, 831) | 3,803 | 0 | 0 | 0 |

## The Maze and surrounding wilderness

Open `.hd-work/Serpent-Isle/Maze.html` for 62 Classic and HD comparisons. Each of the four grids has a full-size 3,328 by 3,328 view of the starting layout. The other panoramas show Serpent's Fang, the south gate and the separate cave passages east of the Isle of Crypts. The pose and equipment sheets are staged for inspection.

* Each grid contains six rows of six rooms. The moving walls share the stone courses of the stationary blocks. The scripts use the stone frames of shapes 728 and 475, along with the short wall 534. The archive names for the first two shapes also describe magical effects in other frames.
* Across the four grids, 150 horizontal sections, 138 vertical sections and 48 short walls occupy 335 positions. Two sections overlap at (2511, 2745). A different wall end at (2527, 2585) completes the northeast grid. The southeast grid has two platforms at (2504, 2744).
* The northwest grid contains the bow, two-handed axe and serpent arrows. Look for the serpent sword in the southwest. The northeast grid has the Helm of Light inside a fallen guard's inventory. The four bodies retain the original palette effect through index 251.
* At Serpent's Fang, the two sections of the portcullis meet at the south gate. Follow the bridge past the moat to the path around the perimeter. The gold automatons use all 28 populated poses of shape 734.
* The cave labyrinth east of the Isle of Crypts is a separate location. The red statue stands at (760, 868) and the orange floor panel at (681, 919). The animated suit of armour uses 28 copper poses. The ice and shore lead toward the Gwani hunting grounds and the coast of the western forest.

This pass adds 97 shared frames. The Silver Seed starting-map survey covers 148,834 terrain placements, 1,689 fixed objects, 1,412 top-level movable objects and nine distinct encounter shapes. It excludes solid fills, markers, cutaways, container contents and later scripted changes. The test checks the Helm of Light separately inside its container. The original scripts determine when the Maze changes. Exult logged two type-zero trigger warnings during capture. The original map has a type-zero record at (2502, 2742) beside the overlapping platforms. The pack leaves the trigger data unchanged.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest grid (2304, 2560) to (2431, 2687) | 9,400 | 3 | 127 | 0 |
| Northeast grid (2432, 2560) to (2559, 2687) | 9,400 | 3 | 123 | 0 |
| Southwest grid (2304, 2688) to (2431, 2815) | 9,368 | 3 | 124 | 0 |
| Southeast grid (2432, 2688) to (2559, 2815) | 9,485 | 7 | 127 | 0 |
| Maze approach (2560, 2560) to (2687, 2687) | 3,221 | 37 | 44 | 0 |
| Eastern paths (2688, 2560) to (2815, 2687) | 5,335 | 30 | 71 | 0 |
| Northern earthworks (2560, 2688) to (2815, 2719) | 5,866 | 44 | 16 | 0 |
| Western slope (2560, 2720) to (2623, 2911) | 8,734 | 52 | 16 | 0 |
| Eastern slope (2752, 2720) to (2815, 2911) | 8,240 | 54 | 18 | 0 |
| Southern field (2560, 2912) to (2815, 2943) | 2,841 | 0 | 0 | 0 |
| Keep gate and drawbridge (2624, 2832) to (2751, 2911) | 10,022 | 394 | 88 | 0 |
| North bank (2624, 2720) to (2751, 2751) | 3,829 | 0 | 1 | 0 |
| Courtyard (2672, 2784) to (2719, 2831) | 2,304 | 29 | 35 | 0 |
| Western watch (2624, 2752) to (2671, 2831) | 3,748 | 312 | 111 | 1 |
| Eastern watch (2720, 2752) to (2751, 2831) | 2,560 | 321 | 131 | 1 |
| Central watch (2672, 2752) to (2719, 2783) | 1,536 | 195 | 37 | 0 |
| Northern cells (592, 832) to (815, 895) | 2,186 | 84 | 57 | 0 |
| Shrine (592, 896) to (719, 959) | 2,682 | 28 | 158 | 1 |
| Eastern passages (720, 896) to (815, 975) | 1,896 | 4 | 21 | 1 |
| Crossings (592, 960) to (719, 1039) | 2,870 | 3 | 29 | 1 |
| Lower east (720, 976) to (815, 1039) | 1,854 | 0 | 14 | 2 |
| Lower passages (592, 1040) to (815, 1151) | 6,976 | 10 | 57 | 3 |
| Ice strait (816, 816) to (911, 975) | 11,702 | 24 | 0 | 2 |
| Outer coast (816, 976) to (943, 1087) | 9,336 | 52 | 7 | 0 |
| South channel (816, 1088) to (879, 1183) | 4,844 | 0 | 0 | 0 |
| Western strait (576, 1136) to (815, 1183) | 8,599 | 0 | 0 | 0 |

## Aram-Dol's Lair and surrounding wilderness

Open `.hd-work/Serpent-Isle/Aram-Dol.html` for 54 Classic and HD comparisons. The three 3,840 by 2,400 panoramas cover the vault, the western maze of passages and the northern spider cavern. The five pose and equipment sheets are staged for inspection.

* The east side of Serpent's Fang leads into rock passages. Two stair links cross the edge of the map from (2791, 2583) to (347, 2903) and from (2791, 2958) to (24, 3028). The two connections back from the lair at (2936, 2790) and (3030, 2663) land at (55, 3002) and (419, 2871).
* The cave passages contain rats, scorpions, spiders and manspiders. The manspider has 14 populated poses. Its abdomen, legs, torso and venom use separate shading. The cat carving at (278, 3023) keeps the animated eye. The remains at (362, 2870) use the matching Black Gate frame 762.2 with its original translucency.
* Watch for the floor plate by the southern steps, the fire crossing, the skeletal dragon caverns, the mummy galleries and the hall of animated armour. The raised and pressed plates keep their original outlines.
* The encounter at (3015, 2565) uses function `0x769`. Aram-Dol has 32 poses, including six with a bare skull. The crown follows the gold in the source frames as it falls. The eight carpet sections below the throne use the same thread colours across both rows.
* The Gauntlets of Quickness and Erinon's Axe sit on the west and east display tables at (3031, 2521) and (3047, 2521). The middle locked chest at (3040, 2518) contains magic armour. The axe and gauntlets retain the upper palette cycles. The armour uses the blue and white cycle.

This pass adds 63 world frames. The Silver Seed starting map has 83,371 covered terrain placements, 345 fixed objects, 586 top-level movable objects and nine distinct encounter shapes across the regions below. The three approach regions overlap the Serpent's Fang survey above. The counts exclude solid fills, markers, cutaways, nested items and later scripted changes. The tests check the summoning trigger and the contents of the armour chest separately.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Treasure vault (2976, 2496) to (3071, 2559) | 1,574 | 3 | 24 | 0 |
| Lich chamber (2976, 2560) to (3071, 2671) | 4,768 | 34 | 23 | 0 |
| Hall of armour (2928, 2544) to (2975, 2655) | 3,217 | 77 | 49 | 1 |
| Dragon caverns (2816, 2560) to (2927, 2655) | 3,563 | 11 | 11 | 1 |
| Fire crossing (2896, 2656) to (2975, 2719) | 809 | 11 | 42 | 0 |
| Mummy galleries (2976, 2672) to (3071, 2815) | 4,062 | 8 | 66 | 1 |
| Fire tunnels (2816, 2656) to (2895, 2815) | 3,628 | 21 | 62 | 2 |
| Southern steps (2896, 2720) to (2975, 2815) | 1,709 | 23 | 69 | 0 |
| Connecting stairs (0, 2816) to (127, 3071) | 3,236 | 26 | 20 | 1 |
| Western maze (128, 2816) to (255, 3007) | 9,834 | 2 | 6 | 3 |
| Lower route (128, 3008) to (255, 3071) | 1,461 | 0 | 10 | 2 |
| Rocky paths (256, 2816) to (351, 3007) | 7,715 | 21 | 34 | 2 |
| Northern cavern (352, 2816) to (511, 2911) | 8,385 | 0 | 16 | 1 |
| East tunnels (352, 2912) to (511, 3007) | 6,781 | 3 | 2 | 1 |
| Southern caves (256, 3008) to (511, 3071) | 6,367 | 7 | 36 | 2 |
| Northern approach (2688, 2560) to (2815, 2687) | 5,335 | 30 | 71 | 0 |
| Eastern perimeter (2752, 2688) to (2815, 2943) | 9,784 | 62 | 23 | 0 |
| South ravine (2752, 2944) to (2815, 3071) | 1,143 | 6 | 22 | 0 |

## The Fiend's Domain and surrounding wilderness

Open `.hd-work/Serpent-Isle/Fiends-Domain.html` for 60 Classic and HD comparisons. Four 3,840 by 2,400 panoramas show the laboratory and statue gallery, the saw corridor, the linked caves and the rooms south of Serpent's Fang. Six staged sheets show the Fiend, moving blades, fire and missiles, armour, creatures and objects.

* Follow the path east of the keep into the brown tunnels. Seven gold automaton bodies lie along the northern passages. Two overlap at (2919, 2842) at different heights. The missile corridor has seven launch triggers.
* The laboratory has a well, two worktables, five pieces of alchemical apparatus and nine glowing spheres. The Fiend uses shape 975. All 28 populated poses match Black Gate shape 462. The original encounter script controls his appearance. Look for the Ring of Reagents among the rocks at (3031, 2969).
* Five wall saws line the western passage. Five flamers occupy the narrow approach to the laboratory. The trap script uses 11 wall saw frames, nine floor saw frames and 16 visible flame frames. The flamer's two one-pixel registration frames stay in Classic.
* The copper effigies use the same plate finish as the animated suits. The four winged carvings stand in pairs by the square openings. A second pair of copper guards stands between the stair alcoves at (2950, 2985) and (2953, 2985).
* The stairs at (2932, 2983) and (2965, 2983) lead to (827, 2856) and (853, 2855) in a separate cave network. The whistle lies at (870, 2869). Farther east, a serpent sword and a brass shield lie among four missile triggers. A trail of gold coins winds through the lower caves.
* The chambers south of the keep have seven red and amber wall shields. Check both orientations above the weapon tables. The eastern cells have iron maidens, racks and straw bedding.

This pass adds 63 world frames. The builder verified 34 Black Gate matches and painted 29 from Serpent Isle sources. The Silver Seed survey covers 77,592 terrain placements, 229 fixed objects, 706 top-level movable objects and 12 distinct encounter shapes. The approaches overlap earlier surveys of Serpent's Fang. Counts exclude solid fills, markers, cutaways, nested items and later scripted changes.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest tunnels (2816, 2816) to (2911, 2879) | 2,432 | 0 | 8 | 2 |
| Northern dens (2912, 2816) to (2991, 2879) | 2,297 | 0 | 16 | 2 |
| Missile corridor (2992, 2816) to (3071, 2879) | 1,512 | 3 | 12 | 1 |
| Scorched cave (2816, 2880) to (2879, 2943) | 2,466 | 7 | 36 | 2 |
| Saw corridor (2880, 2880) to (2943, 2943) | 3,147 | 0 | 9 | 0 |
| Statue gallery (2944, 2880) to (3007, 2943) | 3,057 | 11 | 29 | 0 |
| Laboratory (3008, 2880) to (3071, 2943) | 3,037 | 17 | 99 | 1 |
| Western halls (2816, 2944) to (2911, 3007) | 3,976 | 6 | 9 | 3 |
| Central stairs (2912, 2944) to (2991, 3007) | 3,557 | 9 | 15 | 1 |
| Ring chamber (2992, 2944) to (3071, 3007) | 3,632 | 1 | 18 | 1 |
| Southern passages (2816, 3008) to (2911, 3071) | 1,346 | 0 | 11 | 0 |
| Chest room (2912, 3008) to (2991, 3071) | 1,441 | 0 | 15 | 0 |
| Southeast (2992, 3008) to (3071, 3071) | 2,809 | 0 | 11 | 1 |
| Eastern causeway (2752, 2816) to (2815, 2927) | 4,867 | 30 | 13 | 0 |
| Southern bank (2560, 2896) to (2751, 2975) | 6,204 | 36 | 39 | 0 |
| Keep chambers (2560, 2976) to (2703, 3071) | 4,128 | 69 | 152 | 0 |
| Cells (2704, 2976) to (2751, 3071) | 2,190 | 7 | 28 | 0 |
| South ravine (2752, 2928) to (2815, 3071) | 1,143 | 6 | 22 | 0 |
| Western landing (784, 2832) to (847, 2927) | 2,562 | 4 | 10 | 0 |
| Whistle cavern (848, 2832) to (895, 2927) | 2,929 | 7 | 29 | 1 |
| Eastern landing (896, 2832) to (1007, 2879) | 2,097 | 0 | 6 | 0 |
| Trapped passage (896, 2880) to (1007, 2943) | 3,719 | 6 | 40 | 1 |
| Lower western caves (784, 2928) to (895, 2991) | 4,515 | 0 | 43 | 1 |
| Lower eastern caves (896, 2944) to (1007, 2991) | 2,581 | 7 | 13 | 2 |
| Southern caverns (784, 2992) to (1007, 3055) | 5,948 | 3 | 23 | 1 |

## The Abandoned Outpost and surrounding wilderness

Open `.hd-work/Serpent-Isle/Abandoned-Outpost.html` for 60 Classic and HD comparisons. Six 3,840 by 2,400 panoramas cover the upper hall, southern barracks, well chambers, pressure plates, ice caves and northwest approach. The open map and five sheets of items, traps and creatures are staged views.

* Look for the cloth map and key on the fallen soldier at (2462, 2966). The folded map uses world shape 178, frame 5. Opening it displays sprite 52, frame 0. The parchment retains the ink lines and transparent tears. The locked chest at (2457, 2998) holds two red shields.
* Three brass wells stand at (2351, 2927), (2335, 2975) and (2383, 3007). The four well frames share the same rim detail, including the rope states. The stairs at (2437, 2837) lead to an isolated landing. The rope is on the body at (1452, 2943).
* Check the four missile launchers around the poison hall, the golden platform at (2489, 2910) and the pair of barred openings to the south. Two force walls cross the passage at (2391, 3027) and (2395, 3027). Their gold lines stay opaque while the four palette transforms act on the background.
* Two pressure plates lie in the east gallery. Three more sit in the western chambers between the sleep field and the mushroom chamber. The stairs near the golden platform lead to the ice caves. The Belt of Strength at (1559, 2975) keeps the moving blue highlights along the strap.

* Follow the western wall of Serpent's Fang past the hollow tree at (2585, 2734). The two drawbridge sections at (2601, 2639) and (2601, 2647) cross the gap on the way to the shrine. Three gold pedestals stand between the burning urns at its entrance.

This pass builds 19 world frames and one sprite from Serpent Isle sources. The 32 survey regions cover 51,462 terrain placements, 221 fixed objects, 919 top-level movable objects and nine distinct encounter shapes. The approaches overlap earlier surveys of Serpent's Fang. Counts exclude solid fills, markers, cutaways, nested items and later scripted changes.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Lava crossing (2304, 2816) to (2367, 2879) | 1,171 | 12 | 14 | 1 |
| North passages (2368, 2816) to (2431, 2879) | 454 | 0 | 1 | 0 |
| Collapsed arch (2432, 2816) to (2495, 2879) | 616 | 1 | 24 | 0 |
| Eastern steps (2496, 2816) to (2559, 2879) | 1,128 | 1 | 8 | 0 |
| First well (2304, 2880) to (2367, 2943) | 1,175 | 0 | 40 | 1 |
| Poison hall (2368, 2880) to (2447, 2959) | 1,983 | 0 | 13 | 1 |
| Library (2448, 2880) to (2479, 2927) | 1,186 | 13 | 43 | 0 |
| Golden platform (2480, 2880) to (2527, 2927) | 1,158 | 5 | 24 | 1 |
| Eastern trap (2528, 2880) to (2559, 2959) | 716 | 4 | 14 | 0 |
| Ruined crossing (2448, 2928) to (2527, 2959) | 1,482 | 0 | 75 | 0 |
| Second well (2304, 2944) to (2367, 3023) | 694 | 0 | 14 | 0 |
| Third well (2368, 2960) to (2447, 3023) | 720 | 0 | 26 | 0 |
| Force walls (2304, 3024) to (2447, 3071) | 768 | 2 | 3 | 0 |
| South barracks (2448, 2960) to (2527, 3023) | 2,850 | 0 | 78 | 1 |
| East gallery (2528, 2960) to (2559, 3071) | 710 | 0 | 15 | 1 |
| Entry hall (2448, 3024) to (2527, 3071) | 1,726 | 0 | 32 | 1 |
| West chamber (1280, 2896) to (1375, 2975) | 1,387 | 20 | 21 | 0 |
| Isolated landing (1376, 2896) to (1535, 2975) | 986 | 2 | 19 | 0 |
| Western passage (1280, 2976) to (1375, 3039) | 1,920 | 0 | 19 | 1 |
| Pressure plates (1376, 2976) to (1439, 3039) | 1,121 | 0 | 5 | 0 |
| Mushroom chamber (1440, 2976) to (1535, 3039) | 722 | 3 | 15 | 0 |
| Cave entrance (1536, 2848) to (1599, 2927) | 1,228 | 0 | 25 | 2 |
| Ruined columns (1600, 2848) to (1663, 2927) | 1,682 | 0 | 11 | 0 |
| Split stairs (1664, 2848) to (1759, 2927) | 1,216 | 13 | 42 | 0 |
| Belt chamber (1536, 2928) to (1599, 3007) | 1,925 | 2 | 105 | 1 |
| Blue fire (1600, 2928) to (1663, 3007) | 1,980 | 0 | 67 | 2 |
| East cave (1664, 2928) to (1759, 2975) | 337 | 0 | 6 | 0 |
| Return stairs (1664, 2976) to (1759, 3039) | 674 | 0 | 16 | 0 |
| Outpost approach (2560, 2944) to (2623, 3055) | 2,154 | 34 | 77 | 0 |
| Western wall (2560, 2720) to (2623, 2943) | 9,300 | 52 | 16 | 0 |
| Northwest trail (2560, 2560) to (2623, 2719) | 2,928 | 18 | 24 | 0 |
| Shrine approach (2624, 2560) to (2687, 2719) | 3,365 | 39 | 27 | 0 |

## Serpent's Fang and surrounding wilderness

Open `.hd-work/Serpent-Isle/Serpents-Fang.html` for 66 Classic and HD comparisons. Six 3,840 by 2,400 panoramas cover the keep, the south gate, the cellar, the shrine, the library and the cells. The cast and orb placements are staged in the game renderer. The separate pose sheets show multiple frames at once.

* Start at the courtyard's Serpent Gate. Twenty sections form its floor. The banquet hall to the north seats eight. Compare the gold automatons with their commander Isstanar, who has a blue cloak, silver mask and recessed red lenses.
* The west tower steps at (2648, 2754) lead to (2583, 2981). The cellar cask at (2584, 2998) hides the route to the upper landing. The stair beside it leads to (2665, 2661). The other side of the keep has a kitchen, an anvil and stairs to the food stores.
* Look for the hollow tree at (2585, 2734) and the two bridge sections over the northwest ravine. At the south gate, two portcullis panels span the exit. Four sections make up the drawbridge beyond them.
* The three gold pedestals at (2643, 2596), (2648, 2596) and (2653, 2596) and the stone one at (2648, 2600) carry the four orb triggers. The Silver Seed rests at lift 2 on a separate pedestal at (2648, 2584). Its halo retains the live colour slots. The orbs have four active colours and one spent state.

The Silver Seed script creates the cast by shape. Portrait numbers 305 to 314 do not identify residents in NPC.DAT. The pack therefore uses shared world frames for these characters. The original scripts control their appearances and conversations.

| Character | Shape | Poses | Scripted starting tile |
| --- | ---: | ---: | --- |
| Isstanar | 945 | 28 | (2681, 2764) |
| Elissa | 1015 | 26 | (2597, 2985) |
| Surok | 946 | 22 | (2736, 2793) |
| Tsandar | 947 | 28 | (2736, 3038) |
| Shal | 975 | 28 | (3040, 2891) |
| Yurel | 957 | 32 | (2502, 2629) |
| Draxinar | 978 | 16 | (288, 3024) |

The 158 new world frames cover 152 poses, five fallen forms and the magic key ring. Shal already has 28 poses from the Fiend's Domain pass. Rieya, Solaria and Drusilla share the 26 poses of shape 665. The builder also repaints eight existing frames for the pedestals, orbs and seed. These changes apply wherever those same frames appear.

The 34 regions include 75,984 terrain placements, 1,564 fixed objects and 958 top-level movable objects. There are two distinct generated encounter shapes. The survey includes the three outlying locations for the scripted cast and overlaps the earlier Silver Seed surveys. Counts exclude solid fills, markers, cutaways, container contents and later scripted changes.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest cliff (2560, 2560) to (2623, 2623) | 718 | 0 | 7 | 0 |
| Seed chamber (2624, 2560) to (2687, 2623) | 1,139 | 19 | 14 | 0 |
| Northern library (2688, 2560) to (2751, 2623) | 959 | 7 | 32 | 0 |
| Northeast stair (2752, 2560) to (2815, 2623) | 1,454 | 3 | 2 | 0 |
| Ravine drawbridge (2560, 2624) to (2623, 2687) | 950 | 14 | 15 | 0 |
| Upper landing (2624, 2624) to (2687, 2687) | 414 | 4 | 8 | 0 |
| North stair pair (2688, 2624) to (2751, 2687) | 1,279 | 12 | 29 | 0 |
| East trail (2752, 2624) to (2815, 2687) | 1,643 | 8 | 8 | 0 |
| North approaches (2560, 2688) to (2815, 2719) | 5,866 | 44 | 16 | 0 |
| Hollow tree (2560, 2720) to (2623, 2799) | 3,553 | 22 | 7 | 0 |
| Northern moat (2624, 2720) to (2751, 2751) | 3,829 | 0 | 1 | 0 |
| East approach (2752, 2720) to (2815, 2799) | 3,325 | 20 | 4 | 0 |
| West tower (2624, 2752) to (2671, 2783) | 1,497 | 138 | 48 | 1 |
| Banquet hall (2672, 2752) to (2719, 2783) | 1,536 | 195 | 37 | 0 |
| East tower (2720, 2752) to (2751, 2783) | 1,024 | 145 | 77 | 1 |
| West rooms (2624, 2784) to (2671, 2831) | 2,251 | 174 | 63 | 0 |
| Courtyard (2672, 2784) to (2719, 2831) | 2,304 | 29 | 35 | 0 |
| East rooms (2720, 2784) to (2751, 2831) | 1,536 | 176 | 54 | 1 |
| Southwest path (2560, 2800) to (2623, 2943) | 5,747 | 30 | 9 | 0 |
| West rampart (2624, 2832) to (2671, 2879) | 2,204 | 119 | 23 | 0 |
| Portcullis (2672, 2832) to (2719, 2879) | 2,304 | 123 | 30 | 0 |
| East rampart (2720, 2832) to (2751, 2879) | 1,536 | 117 | 18 | 0 |
| Eastern slope (2752, 2800) to (2815, 2943) | 5,510 | 34 | 14 | 0 |
| South bridge (2624, 2880) to (2751, 2943) | 5,658 | 35 | 17 | 0 |
| Upper west rooms (2560, 2944) to (2623, 2975) | 381 | 1 | 13 | 0 |
| Upper east rooms (2624, 2944) to (2703, 2975) | 256 | 4 | 11 | 0 |
| Cask and cellar (2560, 2976) to (2623, 3047) | 1,773 | 33 | 64 | 0 |
| Stores (2624, 2976) to (2703, 3047) | 2,355 | 36 | 88 | 0 |
| Cells (2704, 2944) to (2751, 3047) | 2,754 | 7 | 24 | 0 |
| Lower ravine (2752, 2944) to (2815, 3071) | 1,143 | 6 | 22 | 0 |
| South edge (2560, 3048) to (2751, 3071) | 525 | 0 | 4 | 0 |
| Maze passage (2464, 2592) to (2527, 2655) | 4,096 | 0 | 48 | 0 |
| Dragon cavern (256, 3008) to (335, 3055) | 2,199 | 7 | 22 | 0 |
| Laboratory (3008, 2864) to (3071, 2927) | 2,266 | 2 | 94 | 1 |

## Isle of the Mad Mage and surrounding wilderness

Open `.hd-work/Serpent-Isle/Isle-of-the-Mad-Mage.html` for 70 Classic and HD comparisons. Four 3,840 by 2,400 panoramas show the estate, the western rooms, the northern forest and the eastern caves. The inventory examples, phoenix flight, pose sheets and equipment displays are staged in Exult. Map views use the starting layout.

* Follow the jetty south to the laboratory. The assimilation machine at (2072, 1320) has six states. The engine behind it at (2074, 1317) has twelve. Boydon's living head uses portrait 301 before his restoration.
* Upstairs, the telescope at (2056, 1332) sits at lift 11. Look for the sextant and reagents on the desk at lift 14. The rooms inside the western cliff hold four statues, the armour chests, a room full of weapons and an oracle surrounded by instruments.
* The Jawbone and its pickup trigger share tile (2035, 1349) in the cobwebbed shed. The Serpent Gate south of the shed has four paving sections. The closed Jawbone uses 19 world frames for the number of teeth. Each loose tooth has its own world frame.
* On the northern island, follow the stream through the woods to the cave passages. The switch at (2140, 1191) and the remains at (2147, 1199) mark the fire chambers. The phoenix has six flight frames with cycling colours. The return platform at (2071, 1237) leads back to (2067, 1318) beside the machine.

| Character | NPC | Shape | Personal poses | Starting position |
| --- | ---: | ---: | ---: | --- |
| Boydon | 34 | 815 | 28 | Off the island until restored |
| Erstam | 35 | 226 | 26 | (2068, 1323) |
| Vasel | 36 | 304 | 32 | (2054, 1330) |

This pass adds 169 world frames and 86 personal poses. The 14 regions cover 56,499 terrain placements, 500 fixed objects, 329 top-level movable objects and 12 distinct encounter shapes. The counts exclude solid fills, cutaways, markers, nested items and later scripted changes. The tests check all 102 nested items separately. Both pairs of stockings in the drawers have HD art. Frame 677.2 contains a 16 by 15 block of palette index 247 over most of its extent and remains in Classic.

| Starting map region | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Mushroom cave (1984, 1088) to (2047, 1167) | 3,916 | 16 | 12 | 1 |
| Northern cave (2048, 1088) to (2127, 1151) | 4,027 | 21 | 11 | 1 |
| Western forest (1984, 1168) to (2047, 1263) | 4,897 | 20 | 4 | 1 |
| Stream and woods (2048, 1152) to (2127, 1215) | 3,286 | 31 | 1 | 4 |
| Return platform (2048, 1216) to (2127, 1263) | 2,628 | 28 | 3 | 2 |
| Fire chambers (2128, 1088) to (2191, 1263) | 9,293 | 24 | 25 | 0 |
| Western quarters (1920, 1264) to (1999, 1311) | 3,281 | 27 | 48 | 2 |
| Armoury (2000, 1264) to (2047, 1311) | 1,912 | 18 | 21 | 1 |
| Landing and jetty (2048, 1264) to (2143, 1311) | 4,608 | 8 | 0 | 0 |
| Treasure and music rooms (1920, 1312) to (1999, 1359) | 2,931 | 40 | 49 | 3 |
| Jawbone chamber (2000, 1312) to (2047, 1359) | 1,615 | 42 | 27 | 0 |
| Laboratory and lookout (2048, 1312) to (2143, 1359) | 4,540 | 184 | 119 | 1 |
| Southern cliffs (1920, 1360) to (1999, 1407) | 3,106 | 13 | 1 | 0 |
| Southern shore (2000, 1360) to (2143, 1407) | 6,459 | 28 | 8 | 0 |

The open Jawbone uses `pack/gumps.txt` with header `exult-si-gumps-4x-v1`. Exult loads the plate (56), two checkmark states (2) and individual teeth (57) from the remaining pack budget as needed. The builder reuses the Black Gate checkmark paintings when the source archive entries and manifest match. Each tooth retains its original offset, shape mask and stacking order. The engine still handles insertion, removal and travel.


## Serpent Highway and connected gateways

Open `.hd-work/Serpent-Isle/Serpent-Highway.html` to follow any of the 18 routes. Select a numbered gate to trace the approach, inspect the door and compare the Highway gate with the destination by day or night. The star marks the central hall. The gallery has 82 Classic and HD comparisons plus a 7,680 by 7,296 map assembled from 96 Exult views per mode. The door and equipment sheets are staged. The map and rooms use the starting layout with roofs cut away.

* The 19 Highway platforms and 18 destination platforms share one carving. The builder works across all four stones before splitting the relief back into frames. At the Temple of Enthusiasm it turns the relief to match the second arrangement of stones.
* The new art covers 17 causeway tiles, four lamp orientations, six scale positions and nine other frames, including the walls, rug and cloth map near the landings. The ten Highway lamps retain their light response. These 36 additional frames and eight revised gate sections leave map data, door timing and travel scripts unchanged.
* The two direct routes run north to Balance and south to Monitor. Six shared doors serve the other 16 routes. Each tooth also has its own door. In the Sleeping Bull passage, the exit at (421, 1544) leads to (1276, 2199) in the inn.

Numbers follow the tooth frames starting with frame 0 as route 1. The approach column includes the shared door number where applicable. The Highway coordinates mark the local path trigger. Landing coordinates give the tile and lift used by the original travel script. All destinations return to (2808, 504, 1). The location names follow [G. Brensinger's Serpent Gates diagram](https://gamefaqs.gamespot.com/pc/564593-ultima-vii-part-two-serpent-isle/faqs/1819).

| Route | Destination | Approach | Highway x, y | Landing x, y, z | Terrain | Fixed | Movable |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: |
| Hub | Central hall | All routes | 2808, 503 | 2808, 504, 1 | 25,932 | 55 | 178 |
| 1 | Temple of Balance | North | 2808, 423 | 1679, 271, 6 | 4,096 | 143 | 28 |
| 2 | Temple of Emotion | Northwest 19 | 2728, 440 | 1431, 959, 1 | 2,011 | 70 | 62 |
| 3 | Shrine of Chaos | Northwest 19 | 2760, 407 | 1227, 907, 1 | 4,096 | 102 | 73 |
| 4 | Shrine of Order | Northeast 20 | 2856, 408 | 2128, 664, 3 | 4,096 | 98 | 13 |
| 5 | Temple of Discipline | Northeast 20 | 2888, 440 | 1784, 648, 1 | 2,218 | 212 | 102 |
| 6 | Monk Isle | East 22 | 2872, 472 | 2743, 1143, 1 | 1,829 | 20 | 9 |
| 7 | Isle of Crypts | East 22 | 2904, 471 | 227, 840, 1 | 2,451 | 20 | 26 |
| 8 | Fawn | East 22 | 2872, 537 | 1079, 1559, 1 | 1,648 | 0 | 14 |
| 9 | White Dragon ruins | East 22 | 2904, 537 | 1712, 1176, 1 | 4,096 | 0 | 4 |
| 10 | Sleeping Bull passage | West 21 | 2712, 472 | 399, 1551, 1 | 1,019 | 6 | 12 |
| 11 | Furnace | West 21 | 2744, 471 | 2902, 1636, 1 | 1,207 | 142 | 28 |
| 12 | Erstam's island | West 21 | 2712, 536 | 2037, 1384, 1 | 3,643 | 28 | 8 |
| 13 | Moonshade | West 21 | 2744, 536 | 2456, 2087, 1 | 4,081 | 14 | 12 |
| 14 | Temple of Enthusiasm | Southwest 23 | 2728, 568 | 2344, 311, 1 | 3,444 | 144 | 66 |
| 15 | Temple of Tolerance | Southwest 23 | 2760, 600 | 1575, 501, 1 | 4,095 | 139 | 51 |
| 16 | Monitor crypts | South | 2808, 584 | 719, 2609, 1 | 1,733 | 24 | 12 |
| 17 | Temple of Ethicality | Southeast 24 | 2856, 600 | 2639, 955, 1 | 1,445 | 7 | 35 |
| 18 | Temple of Logic | Southeast 24 | 2888, 567 | 1586, 841, 1 | 2,645 | 62 | 24 |

The survey covers (2688, 384) through (2927, 623) and one 64 by 64 tile area around each landing, centred on the nearest chunk boundary. Its 75,785 terrain placements, 1,286 fixed objects and 757 top-level movable objects exclude solid fills, cutaways, markers and nested items. Some of these areas overlap earlier regional passes. The tests check all 21 nested items separately.

## Temple of Balance and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Temple-of-Balance.html` to explore Sunrise Isle. The gallery has 89 Classic and HD comparisons. Its island map links to 11 landmarks. Open the temple, puzzle chambers and Grand Shrine panoramas for a closer look. The views use the starting layout, with roofs or upper floors cut away. The relic displays and the 20-step Wall of Lights sequence are staged in Exult. The sequence has its own playback speed.

* The gate at (1679, 271) stands on a platform at lift 5. The four glass serpents occupy the corners of the hall. The scale mechanisms run along the north and south walls. Outside, the book to the west and the four pillars to the east mark the wilderness trails.
* The western route reaches a spring, a ring of eight monoliths and a grove of dead trees. Follow the southern path to the garden and its four-piece green serpent rug. The eastern branches lead to the marsh, the chamber over the void and the sand shrine. The gallery identifies the six shrines using the pedestal triggers and the virtue pairings in [Origin's Serpent Isle walkthrough](https://bootstrike.com/Ultima7si/Online/walk12.php).
* The pairs of obelisks north of the temple mark the two crossings. Beyond them, the ice wall and lava chamber flank the bronze doors. The two-storey rooms hold four linked teleporters, the fire and ice cubes and the central pit. The container at (1683, 139) includes the Ophidian sword, both rings and the three blackrock serpents.
* In the Grand Shrine, follow the channels past the blue and gold serpents to the black statue at (1672, 23). The red and blue inlays use matching diagonal cuts. The wall behind the statue spans two levels. Its first frame tints the scene. The other nine keep the original cycling bands and transparent gaps.

This pass adds 64 world frames, including 12 statue poses, eight stages of the statue breaking, the active wall panels and five sword frames. Two existing terrain frames now preserve the solid shadow at the foot of the cliffs. These two frames occur 136,350 times in the surveyed regions.

The 19 areas cover 298,529 terrain placements, 1,117 fixed objects and 427 top-level movable objects. Counts exclude unpainted fills, masks, markers, nested inventory and scripted changes. They overlap the earlier gate survey. All 50 nested items and the ten distinct encounter shapes are checked separately.

| Starting map region | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwestern spring (1280, 0) to (1535, 111) | 27,500 | 1 | 4 | 2 |
| Monolith circle (1280, 112) to (1535, 255) | 34,151 | 9 | 2 | 0 |
| Western grove (1280, 256) to (1535, 415) | 38,463 | 1 | 5 | 1 |
| Western sanctum (1536, 0) to (1647, 95) | 10,378 | 162 | 10 | 0 |
| Grand Shrine (1648, 0) to (1695, 95) | 4,289 | 130 | 58 | 0 |
| Eastern sanctum (1696, 0) to (1791, 95) | 8,922 | 164 | 10 | 0 |
| Ice chamber (1536, 96) to (1631, 175) | 7,235 | 81 | 29 | 0 |
| West puzzle rooms (1632, 96) to (1663, 175) | 2,556 | 161 | 69 | 0 |
| Central stair (1664, 96) to (1695, 175) | 2,510 | 57 | 33 | 0 |
| East puzzle rooms (1696, 96) to (1727, 175) | 2,334 | 121 | 46 | 0 |
| Lava chamber (1728, 96) to (1791, 175) | 4,182 | 73 | 81 | 0 |
| Flame crossings (1536, 176) to (1791, 239) | 14,850 | 0 | 6 | 0 |
| Temple of Balance (1616, 240) to (1743, 319) | 9,967 | 147 | 41 | 0 |
| Western book (1536, 240) to (1615, 319) | 5,934 | 1 | 2 | 0 |
| Eastern trail (1744, 240) to (1791, 319) | 3,508 | 0 | 0 | 0 |
| Garden shrine (1536, 320) to (1791, 415) | 23,482 | 1 | 20 | 2 |
| Northeastern swamp (1792, 0) to (2047, 159) | 37,346 | 1 | 3 | 2 |
| Void shrine (1792, 160) to (2047, 287) | 29,585 | 6 | 3 | 1 |
| Southeastern sands (1792, 288) to (2047, 415) | 31,337 | 1 | 5 | 2 |

## Temple of Emotion and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Temple-of-Emotion.html` for 55 Classic and HD comparisons. The atlas combines 80 views and links to 11 landmarks. The three larger panoramas show the cutaway sanctuary, the frozen pool and the ice labyrinth. The field notes stage the four lodestones, temple furnishings, wall and snow panels alongside five local encounters. The gallery plays the six poses of the gold-veined serpent on its original pedestal. Playback uses independent timing.

* At the southern edge of the pool, the breach at (1447, 917) leads to the golden doors. Switch between the entrance and the roof view to inspect the snow drifts across 56 panels. The cliffs northeast of the pool lead to the ice dragon encounter at (1520, 847).
* Inside, the green stone of Hate sits on a pedestal at (1431, 940). The yellow stone of Happiness rests on the western altar at (1417, 954). The pink stone of Despair stands between the banquet tables at (1421, 999). The fourth stone, blue Love, has no starting placement in the temple.
* The gate marker lies at (1432, 960). The glow in the wall to its south disappears after release. Both states share the same relief treatment. In the banquet chamber, look for the serpent carving on the gold altar and the scroll on the eastern table.
* The four channels start at x = 1447 and y = 995, 998, 1001 and 1004. Follow them east to the Moon's Eye at (1464, 994), then north to the coiled serpent at (1464, 983). The Eye and all four stones retain their cycling highlights.

This pass adds the Love lodestone (`209_13`) and the cleared wall (`728_2`) and revises 21 existing frames. Shared shapes use the same artwork wherever they appear. The 15 regions cover 39,344 terrain placements, 280 fixed objects and 156 top-level movable objects. The counts exclude plain fills, masks, triggers, path markers and scripted changes. They overlap the earlier gate survey.

| Starting map region | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Western shore (1328, 800) to (1391, 911) | 6,154 | 18 | 0 | 0 |
| Northwestern ice (1392, 800) to (1455, 847) | 2,664 | 8 | 0 | 0 |
| Ice dragon (1456, 800) to (1535, 863) | 3,190 | 60 | 23 | 2 |
| Eastern ridge (1536, 800) to (1583, 863) | 1,909 | 50 | 20 | 1 |
| Frozen inlet (1392, 848) to (1455, 911) | 3,287 | 0 | 0 | 1 |
| Eastern ice (1456, 864) to (1583, 911) | 5,344 | 14 | 3 | 0 |
| Western cliffs (1328, 912) to (1391, 1007) | 2,488 | 36 | 7 | 0 |
| Threshold (1392, 912) to (1455, 943) | 1,424 | 41 | 20 | 2 |
| Gate and altar (1392, 944) to (1455, 959) | 655 | 17 | 12 | 1 |
| Rubble chambers (1392, 960) to (1439, 991) | 836 | 8 | 38 | 0 |
| Banquet (1392, 992) to (1439, 1007) | 512 | 2 | 27 | 0 |
| Serpent statue (1440, 960) to (1487, 991) | 268 | 18 | 2 | 0 |
| Four channels (1440, 992) to (1487, 1007) | 516 | 4 | 4 | 0 |
| East approach (1456, 912) to (1487, 959) | 1,427 | 0 | 0 | 0 |
| Eastern cliffs (1488, 912) to (1583, 1007) | 8,670 | 4 | 0 | 0 |

## Temple of Logic and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Temple-of-Logic.html` for 72 Classic and HD comparisons. The temple and glacial maze maps combine 127 captures and link to 19 landmarks. Three larger panoramas cover the gate, the camps and the northern circle. The gallery includes the six automaton portraits, staged encounters and two players for the blue serpent and energy field. The players use independent timing.

* The gate at (1586, 841) lies in the southeast corner of the ice maze. Follow the passages past the ice dragon, the eastern camp and the western loop. The seven chests occupy a side passage west of the frozen travellers.
* The five ice blocks around (1448, 677) contain the expedition's equipment and Dolfo's journal. The book shares its blue cover with the Black Gate pack. Four pillars surround the coloured platforms to the northeast.
* The temple occupies separate map space. The return pad lies at the south end of the entrance chamber. Four inscribed tablets start on pedestals to either side. Beyond the doors, a six-pose blue serpent stands on a plinth in the channel. Follow the water north between the dormitory and study to the fountain and basin.
* The west room contains six small blue stones and a key behind an energy field. The opposite chamber holds the broken prison. The renderer assembles its four sections using their original offsets before shading the stone and the edges of the break.

The route and object names follow the local Silver Seed data and [Origin's Serpent Isle walkthrough](https://bootstrike.com/Ultima7si/Online/walk12.php). The gallery shows the starting layout with separate views of the staged puzzles.

This pass adds the four pieces of the broken prison (`562_0` through `562_3`) and a body inside the ice (`400_6`). It revises 21 frames across the platforms, tablets, blue stones, ice, pillars, statues, spout and basin. Shared artwork also appears elsewhere in the world.

The 26 regions contain 54,790 covered terrain placements, 606 fixed objects and 185 top-level movable objects. The counts exclude plain fills, masks, triggers, nested items and scripted changes. They overlap the Highway and Emotion surveys. The tests check all 83 nested items separately.

| Starting map region | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest passage (1376, 576) to (1455, 639) | 3,107 | 68 | 3 | 0 |
| North ice sheet (1456, 576) to (1599, 639) | 8,541 | 0 | 0 | 0 |
| West trap (1376, 640) to (1439, 687) | 1,684 | 48 | 12 | 0 |
| Frozen camp (1440, 640) to (1455, 687) | 235 | 12 | 5 | 0 |
| Coloured platforms (1456, 640) to (1503, 671) | 637 | 28 | 4 | 0 |
| Troll camp (1456, 672) to (1519, 703) | 1,455 | 32 | 4 | 1 |
| Northeast shelf (1504, 640) to (1519, 671) | 205 | 4 | 0 | 0 |
| Eastern snow (1520, 640) to (1599, 703) | 4,784 | 0 | 0 | 0 |
| West loop (1376, 688) to (1439, 783) | 3,939 | 60 | 15 | 1 |
| Caltrops (1440, 688) to (1455, 703) | 158 | 4 | 0 | 0 |
| Central maze (1440, 704) to (1519, 783) | 3,285 | 100 | 16 | 2 |
| Eastern camp (1520, 704) to (1599, 783) | 4,813 | 44 | 8 | 1 |
| Southern ice (1376, 784) to (1455, 895) | 7,679 | 16 | 0 | 1 |
| Lower labyrinth (1456, 784) to (1519, 831) | 1,559 | 48 | 2 | 1 |
| Ice dragon (1456, 832) to (1551, 895) | 4,956 | 28 | 25 | 2 |
| Frozen passage (1520, 784) to (1599, 831) | 2,093 | 48 | 6 | 1 |
| Logic gate (1552, 832) to (1599, 895) | 2,328 | 51 | 21 | 0 |
| Fountain (2720, 80) to (2767, 95) | 260 | 2 | 5 | 0 |
| Dormitory (2720, 96) to (2735, 111) | 256 | 0 | 6 | 0 |
| Northern channel (2736, 96) to (2751, 111) | 256 | 2 | 2 | 0 |
| Study (2752, 96) to (2767, 111) | 256 | 0 | 6 | 0 |
| Six stones (2704, 112) to (2719, 127) | 256 | 1 | 10 | 0 |
| Serpent hall (2720, 112) to (2767, 127) | 768 | 2 | 6 | 0 |
| Broken prison (2768, 112) to (2783, 127) | 256 | 0 | 9 | 0 |
| Statue rooms (2720, 128) to (2767, 143) | 768 | 4 | 9 | 0 |
| Rune entrance (2736, 144) to (2751, 159) | 256 | 4 | 11 | 0 |

## Temple of Discipline and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Temple-of-Discipline.html` for 75 Classic and HD comparisons. Four interactive maps combine 169 Exult views and link to 34 landmarks. Two closer panoramas show the western lodge and the ruins south of the temple. The underground map places three separate areas side by side. The actors, objects, guard barrier and bridge sequence are staged. The four bridge frames play at independent timing.

* The frozen inlet separates the ruined lodge at (1629, 666) from the temple. Follow the eastern shore past the ice cliffs to the mountain entrance. The gate at (1784, 648) opens into the western wing. The wilderness uses the existing snow, rock, ice, water and ruin artwork. The local encounters include a trapper, penguins, timberwolves, a leopard and a bear.
* Two green stands face the serpent in the water. The two Y-shaped pieces start upstairs, one in a chest at (1810, 610) and one in the desk at (1821, 649) with a brass key. The quartz piece fits the right socket. The obsidian piece on the left calls up the gold bridge. The gold Y-piece in the comparison is a frame variant, absent from the starting layout.
* The kitchen and beds occupy the west side upstairs. Below them, the Lord of Discipline stands beside three grey platforms. The automaton opposite is by the desk at (1815, 616). Six guards occupy the broken prison to the east.
* The side stairs lead to two crypts with eighteen coffin lids between them. The western vault holds a key in a chest at (2831, 137). Eighteen urns line the eastern chamber. Look for snakes near the western stairs and rats in the blue key room.
* The passage beyond the bridge has a blue key at (2951, 124), a scroll and fifteen acid triggers. The north stair returns to the fountain and the long basin at (1800, 604).

The route and puzzle names follow the local Silver Seed data and [Origin's Serpent Isle walkthrough](https://bootstrike.com/Ultima7si/Online/walk12.php).

This pass adds the quartz and gold inserts (`209_14` and `209_16`), grey platform (`210_4`) and north-south guard barrier (`748_10`). It revises 21 frames across the obsidian insert, socket, bridge paving, serpent carvings, coffin lids, urns, chests, blue key, switches, furnishings, acid residue and basin. These frames are shared wherever the same objects appear.

The 31 regions contain 63,708 covered terrain placements, 674 fixed objects and 326 top-level movable objects. These counts exclude plain fills, masks, triggers, nested items and scripted changes. They overlap earlier surveys. The tests check the 25 nested items separately and cover all seven distinct encounter shapes.

| Starting map region | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwestern ice (1600, 480) to (1711, 575) | 8,440 | 0 | 0 | 0 |
| Northern inlet (1712, 480) to (1791, 575) | 5,789 | 12 | 0 | 2 |
| Eastern headland (1792, 480) to (1855, 575) | 4,620 | 16 | 0 | 0 |
| Western shore (1600, 576) to (1663, 639) | 3,742 | 0 | 0 | 0 |
| Ice channel (1664, 576) to (1743, 703) | 5,363 | 42 | 0 | 1 |
| Ruined lodge (1600, 640) to (1663, 703) | 3,740 | 0 | 20 | 0 |
| Western foothills (1744, 576) to (1775, 703) | 680 | 36 | 3 | 0 |
| Northern spring (1776, 576) to (1823, 607) | 258 | 3 | 10 | 0 |
| Western chambers (1776, 608) to (1791, 623) | 256 | 45 | 28 | 0 |
| Water channel (1792, 608) to (1807, 623) | 256 | 34 | 2 | 0 |
| Eastern chambers (1808, 608) to (1823, 623) | 256 | 34 | 16 | 0 |
| West stair (1776, 624) to (1791, 639) | 256 | 35 | 26 | 0 |
| Bridge (1792, 624) to (1807, 639) | 256 | 7 | 3 | 0 |
| East stair (1808, 624) to (1823, 639) | 256 | 35 | 22 | 0 |
| Serpent Gate (1776, 640) to (1791, 655) | 256 | 31 | 14 | 0 |
| Altar and library (1792, 640) to (1807, 655) | 256 | 31 | 18 | 0 |
| The study (1808, 640) to (1823, 655) | 256 | 34 | 13 | 0 |
| Guard chamber (1824, 576) to (1855, 655) | 620 | 16 | 55 | 0 |
| Entrance hall (1776, 656) to (1855, 703) | 1,048 | 34 | 3 | 1 |
| Southern ice (1600, 704) to (1711, 815) | 10,731 | 0 | 0 | 0 |
| Frozen narrows (1712, 704) to (1775, 815) | 6,828 | 0 | 0 | 1 |
| Southern ruins (1776, 704) to (1855, 815) | 4,165 | 60 | 0 | 1 |
| Coffin gallery (2816, 80) to (2847, 111) | 1,024 | 35 | 15 | 0 |
| West landing (2816, 112) to (2847, 127) | 256 | 5 | 5 | 1 |
| Concealed chest (2816, 128) to (2847, 159) | 1,024 | 31 | 14 | 0 |
| Eastern gallery (2880, 80) to (2911, 111) | 1,024 | 39 | 13 | 0 |
| East landing (2880, 112) to (2911, 127) | 260 | 6 | 5 | 0 |
| Hall of urns (2880, 128) to (2911, 159) | 1,024 | 34 | 21 | 0 |
| Acid corridor (2944, 80) to (2959, 95) | 256 | 7 | 11 | 0 |
| Lower landing (2944, 96) to (2959, 111) | 256 | 8 | 6 | 0 |
| Blue key (2944, 112) to (2959, 127) | 256 | 4 | 3 | 1 |

## Temple of Ethicality and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Temple-of-Ethicality.html` for 92 Classic and HD comparisons. Six maps combine 124 Exult views and link to 42 landmarks. The gallery includes the dry and flowing fountain, the temple below the snow, the Educator, the three trials and five outdoor encounters. The fire player synchronizes the sixteen frames for inspection. Its timing is independent of the game.

* The frost serpent inlet lies northeast of the ruins. Leopards roam the snow around the sanctuary. Follow the coast southwest past the penguins to the trapper, the two pedestals in the western ruins and the timberwolves.
* The two posts to the south mark the approach to the pool. Fourteen broken columns surround the ruins. A blue serpent stands on the plinth at (2263, 824). The stairs on its right lead down to the gate. Follow the water north to the spout at (2264, 790), the basin at (2264, 798) and the bucket nearby.
* Four gold pillars flank the Serpent Gate. Nine bodies lie in the eight alcoves east of the gate. Seven scrolls start on the bodies. An eighth lies in the room with the meditation mat at (2723, 963). The Educator waits in a separate room.
* The first trial starts in a cave with a supply chest and a book on a pedestal. Sconces mark the path to the fire chamber. The switch at (2524, 815) and the man at (2533, 815) are inside separate rings of fire when the trap is active.
* In the second trial a gold pedestal stands at (2621, 807). Two chests in opposing niches hold matching serpent carvings. Seventeen traps line the passage to the switch at (2801, 803). Six statues face across the room of the final trial.

The route and trial names follow the local Silver Seed data and [Origin's Serpent Isle walkthrough](https://bootstrike.com/Ultima7si/Online/walk12.php).

This pass adds two broken columns (`544_14` and `544_15`) and an intact snowy pillar (`687_9`). Only `544_15` appears in the starting ruins, at (2267, 835). The comparison sheet also shows the two related variants. The 25 revised frames cover the pillars and debris, plinth, fountain, rugs, scrolls, plaques, gold pedestal, serpent carving and the three orientations of the green lamps. The lamps keep their four original cycling inks. The empty basin and the filled one share the stonework of Discipline and Logic.

The 33 regions contain 48,306 covered terrain placements, 63 fixed objects and 256 top-level movable objects. The counts exclude plain fills, masks, triggers, nested items and scripted changes. They overlap earlier surveys. The tests check 18 nested items separately and cover all five distinct outdoor encounter shapes.

| Starting map region | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northern ice shelf (2304, 704) to (2399, 735) | 2,158 | 12 | 0 | 0 |
| Frost serpent inlet (2256, 736) to (2399, 767) | 3,108 | 12 | 0 | 1 |
| Western ice wall (2208, 768) to (2255, 815) | 2,300 | 0 | 8 | 1 |
| Fountain ruins (2256, 768) to (2303, 815) | 2,304 | 1 | 15 | 0 |
| Eastern cliffs (2304, 768) to (2399, 815) | 4,133 | 0 | 0 | 0 |
| Western snowfield (2112, 816) to (2207, 879) | 4,879 | 4 | 0 | 0 |
| Fallen columns (2208, 816) to (2255, 863) | 2,276 | 0 | 17 | 1 |
| Serpent pool (2256, 816) to (2271, 863) | 768 | 2 | 16 | 0 |
| Ruined stair (2272, 816) to (2303, 863) | 1,536 | 0 | 19 | 1 |
| Eastern ice (2304, 816) to (2351, 863) | 1,808 | 0 | 1 | 0 |
| Trapper and ruins (2096, 880) to (2175, 927) | 3,840 | 2 | 0 | 1 |
| Timberwolf coast (2096, 928) to (2175, 959) | 2,305 | 0 | 0 | 1 |
| Penguin shore (2176, 880) to (2255, 927) | 3,475 | 0 | 0 | 1 |
| South of the fountain (2256, 864) to (2319, 911) | 2,413 | 0 | 0 | 0 |
| Southern ice field (2208, 864) to (2255, 879) | 768 | 0 | 0 | 0 |
| Stair passage (2592, 960) to (2623, 975) | 282 | 4 | 13 | 0 |
| Gate chamber (2624, 944) to (2655, 975) | 759 | 4 | 12 | 0 |
| North alcoves (2656, 928) to (2703, 959) | 875 | 4 | 21 | 0 |
| Crossing (2656, 960) to (2703, 975) | 547 | 0 | 12 | 0 |
| South alcoves (2656, 976) to (2703, 1007) | 873 | 4 | 21 | 0 |
| Meditation mat (2704, 944) to (2735, 975) | 728 | 5 | 27 | 0 |
| Educator (2592, 880) to (2623, 911) | 256 | 0 | 4 | 0 |
| Cave entrance (2464, 848) to (2495, 895) | 1,008 | 1 | 7 | 0 |
| Lit passage (2496, 848) to (2543, 863) | 131 | 0 | 2 | 0 |
| First trial door (2512, 832) to (2559, 847) | 138 | 0 | 1 | 0 |
| Fire chamber (2512, 800) to (2559, 831) | 1,142 | 1 | 12 | 0 |
| Gold pedestal (2592, 800) to (2639, 815) | 445 | 1 | 6 | 0 |
| Two carvings (2640, 784) to (2655, 831) | 377 | 0 | 4 | 0 |
| First traps (2656, 784) to (2703, 831) | 582 | 0 | 9 | 0 |
| Middle traps (2704, 784) to (2751, 831) | 693 | 0 | 9 | 0 |
| Last traps (2752, 784) to (2783, 831) | 435 | 0 | 6 | 0 |
| Far switch (2784, 784) to (2815, 831) | 270 | 0 | 6 | 0 |
| Final trial (2736, 880) to (2767, 911) | 694 | 6 | 8 | 0 |

## Temple of Enthusiasm and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Temple-of-Enthusiasm.html` for 77 Classic and HD comparisons. Nine maps combine 183 Exult views with 54 links to details. Select a maze map and use the up and down arrows to change floors without moving the camera. The well player steps through the empty bucket, the water and the infused soul prism.

* Follow the pack ice past the penguins on the western shore and the northern cape. Timberwolves roam the snow east of the garden. The frost serpent encounter lies off the southeast coast.
* The Serpent Gate at (2344, 311) faces across the frozen garden. The remains at (2359, 309) lie west of the lantern among the trees. The southern path leads to the maze door at (2337, 328).
* The lower maze has a chest of boots at (2313, 329) and two flights of stairs. A third flight leads up from the middle floor at (2318, 316). On the top floor follow the passage west to the stair above the checkerboard. The maze has 117 sections of railing.
* Broken columns interrupt the checkerboard. Two traps guard the western end, where the chest at (2244, 328) holds a key and a wand. A skeleton encounter is set in the hall.
* Seven books and two magic scrolls lie in the library. Read Svenjaja's *My Life and My Beliefs* at (2252, 309) for the fate of the Great Hierophant of Chaos. Beyond the sceptre on the altar, look for the blue glass at (2246, 301) and the Hammer of Dedication at (2242, 295).
* In the courtyard the Well of Enthusiasm stands at (2279, 313), west of the lens pedestal. Draw water with a bucket and use it on a clear soul prism.

The route follows the local Silver Seed data and [Origin's Serpent Isle walkthrough](https://bootstrike.com/Ultima7si/Online/walk12.php). The guide describes the resulting prism as green. The installed game selects the red-orange frame in both Classic and HD.

This pass adds 18 frames. The well, five hammer frames and eight soul prism frames include the broken hammer parts and all three translucent prism halos. Four terrain frames cover the red paving, red and black damage tiles and a purple diagonal edge. The 12 revised frames cover the sceptre, wand, boots, glass, scroll, tapestries, serpent carvings and broken columns. The surrounding ice, snow, trees, sea and wildlife reuse existing HD artwork.

The 35 regions contain 53,863 covered terrain placements, 547 fixed objects and 232 top-level movable objects. The counts exclude plain fills, masks, triggers, nested items and scripted changes. They overlap the Highway and Spinebreaker surveys. Tests check the three chest contents separately and cover four distinct encounter shapes.

| Starting map region | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Far western pack ice (2080, 256) to (2159, 335) | 5,662 | 0 | 0 | 0 |
| Western inlet (2160, 256) to (2239, 335) | 5,758 | 0 | 0 | 0 |
| Western snowfield (2080, 336) to (2175, 415) | 4,951 | 20 | 0 | 0 |
| Penguin shore (2176, 336) to (2239, 383) | 2,527 | 0 | 0 | 1 |
| Open water and floes (2240, 256) to (2319, 287) | 2,304 | 0 | 0 | 0 |
| Ice above the maze (2320, 256) to (2399, 287) | 2,220 | 0 | 0 | 0 |
| Northern cape (2400, 256) to (2495, 303) | 4,038 | 0 | 0 | 1 |
| Gallery of relics (2240, 288) to (2255, 303) | 256 | 12 | 24 | 0 |
| Snow behind the library (2256, 288) to (2303, 303) | 579 | 0 | 1 | 0 |
| North walk (2304, 288) to (2335, 303) | 323 | 0 | 0 | 0 |
| North garden (2336, 288) to (2367, 303) | 389 | 0 | 0 | 0 |
| Eastern headland (2368, 288) to (2399, 303) | 382 | 0 | 0 | 0 |
| Library (2240, 304) to (2255, 319) | 256 | 25 | 26 | 0 |
| Courtyard approach (2256, 304) to (2271, 319) | 256 | 7 | 10 | 0 |
| Well of Enthusiasm (2272, 304) to (2287, 319) | 256 | 0 | 1 | 0 |
| Lens pedestal (2288, 304) to (2303, 319) | 256 | 23 | 3 | 0 |
| Western maze (2304, 304) to (2319, 319) | 256 | 45 | 26 | 0 |
| Eastern maze (2320, 304) to (2335, 319) | 256 | 47 | 25 | 0 |
| Serpent Gate (2336, 304) to (2351, 319) | 197 | 25 | 6 | 0 |
| Garden (2352, 304) to (2367, 319) | 256 | 0 | 5 | 0 |
| Trap chamber (2240, 320) to (2255, 335) | 256 | 28 | 13 | 0 |
| Western checkerboard (2256, 320) to (2271, 335) | 256 | 23 | 8 | 1 |
| Middle checkerboard (2272, 320) to (2287, 335) | 256 | 24 | 4 | 0 |
| Upper landing (2288, 320) to (2303, 335) | 253 | 58 | 24 | 0 |
| Boots and stair (2304, 320) to (2319, 335) | 256 | 42 | 20 | 0 |
| Maze entrance (2320, 320) to (2335, 335) | 256 | 46 | 18 | 0 |
| Southern garden (2336, 320) to (2367, 335) | 512 | 26 | 12 | 0 |
| Wolf trail (2368, 304) to (2399, 335) | 1,024 | 0 | 0 | 1 |
| Southern wall (2240, 336) to (2319, 367) | 1,566 | 12 | 0 | 0 |
| Shrine approach (2320, 336) to (2367, 351) | 594 | 36 | 5 | 0 |
| Southern ledge (2368, 336) to (2399, 367) | 403 | 8 | 1 | 0 |
| East snowfield (2400, 304) to (2463, 367) | 3,353 | 4 | 0 | 0 |
| Eastern floes (2464, 304) to (2527, 367) | 3,681 | 0 | 0 | 0 |
| Frost serpent coast (2400, 368) to (2527, 399) | 2,925 | 8 | 0 | 1 |
| Southern peninsula (2400, 400) to (2527, 479) | 6,894 | 28 | 0 | 0 |

## Temple of Tolerance and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Temple-of-Tolerance.html` for 95 Classic and HD comparisons. Nine maps combine 296 Exult views and link to 58 details. Select the temple floor, upper walk or parapets and use the up and down arrows to compare levels. The coastal maps use a cutaway to show the dungeon under the glacier. The two players show the Web of Fate and the drawbridge at inspection speed.

* The coast runs from a frost serpent inlet in the west to the trapper and penguins on the eastern shore. Three traps lie south of the dungeon in the glacier. Timberwolves roam the headland north of the ruins. A wall switch and a locked chest with a scroll survive in the ruins.
* The Serpent Highway arrives east of the temple at (1575, 501). Enter through the double doors by the skeleton encounter. The drawbridge stands at the north end of the pool. Six stone serpents face each other in the gallery to the west. A larger serpent coils on the pedestal at (1528, 510).
* Look for the yellow key at (1493, 514) in the room with the gold lectern. The chamber to the south holds four fires and thirteen scorch marks. The stairs at (1527, 498) lead to the cells below the ice.
* The yellow key fits six dungeon locks. Yearl, Brenda, Meelose and Emmit occupy cells along the passage to Sethys at (1396, 522). The small opening to his west leads to a rat passage with seven pieces of debris. Serpent Bond gives access to the passage. The key at (1362, 517) fits the winch room door at (1561, 507).
* The treasure room contains a lever, two gold altars and a locked chest with a serpent sword. The Web of Fate is in a separate chamber to the north at (1365, 490). Back upstairs, the winch at (1554, 501) lowers the bridge to Mortegro's island.

The route follows the local Silver Seed data and [Origin's Serpent Isle walkthrough](https://bootstrike.com/Ultima7si/Online/walk12.php). The prisoner names follow `content/sifixes/src/header/si/si_npcs.uc`. Mortegro starts in Moonshade. His island appearance in the gallery is staged.

The nine new world frames cover the six states of the Web, the small stone piece beside Sethys and two wall variants. The ten revisions cover two matching wall frames, three serpent carvings, the pedestal, altar, lectern and both lever positions. The generator keeps the openings between the threads transparent. It leaves the solid black companion of the stone piece and the glacier registration masks in Classic.

Sethys has 26 personal poses with dark curls, a grey tunic and a gold pendant. Other characters using body 817 keep their own appearances. Mortegro retains his Moonshade poses. The four other prisoners use the existing snow leopard, naga, wildman and ratman artwork.

The 43 regions contain 91,142 covered terrain placements, 780 fixed objects and 268 top-level movable objects. The counts exclude plain fills, masks, triggers, nested items and scripted changes. They overlap the Highway survey. Tests check both chest contents separately and cover six distinct encounter shapes.

| Starting map region | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Western frost serpent inlet (1280, 400) to (1311, 511) | 3,147 | 0 | 0 | 1 |
| Sea above the glacier (1312, 400) to (1423, 447) | 4,635 | 0 | 0 | 0 |
| Northwest pack ice (1424, 400) to (1503, 447) | 3,804 | 0 | 0 | 0 |
| Northern ice edge (1504, 416) to (1615, 447) | 3,584 | 0 | 0 | 0 |
| Northeast cape (1616, 416) to (1711, 479) | 6,028 | 0 | 0 | 0 |
| Far eastern pack ice (1712, 432) to (1791, 511) | 6,215 | 0 | 0 | 0 |
| Western pass (1312, 448) to (1343, 543) | 2,395 | 0 | 0 | 0 |
| Glacier ridge (1344, 448) to (1423, 463) | 407 | 12 | 0 | 0 |
| West cavern wall (1344, 464) to (1359, 527) | 796 | 0 | 0 | 0 |
| Dungeon landing (1360, 464) to (1423, 479) | 458 | 4 | 13 | 0 |
| Web chamber (1360, 480) to (1375, 495) | 200 | 0 | 6 | 0 |
| Upper rat passage (1376, 480) to (1391, 495) | 138 | 0 | 6 | 0 |
| Northern cells (1392, 480) to (1423, 495) | 389 | 8 | 5 | 0 |
| Treasure room (1360, 496) to (1375, 511) | 222 | 6 | 37 | 1 |
| Middle rat passage (1376, 496) to (1391, 511) | 88 | 0 | 1 | 0 |
| Middle cells (1392, 496) to (1423, 511) | 439 | 4 | 3 | 0 |
| Hidden key (1360, 512) to (1375, 527) | 138 | 0 | 7 | 0 |
| Lower rat passage (1376, 512) to (1391, 527) | 86 | 0 | 5 | 0 |
| Southern cells (1392, 512) to (1423, 527) | 459 | 8 | 4 | 0 |
| Glacier lip (1344, 528) to (1423, 543) | 458 | 12 | 0 | 0 |
| West snowfield (1424, 448) to (1471, 543) | 4,360 | 0 | 0 | 0 |
| North grove (1472, 448) to (1615, 479) | 4,005 | 0 | 0 | 0 |
| Outer west grove (1472, 480) to (1487, 543) | 1,024 | 0 | 0 | 0 |
| Sleeping quarters (1488, 480) to (1519, 495) | 512 | 33 | 5 | 0 |
| Upper stair (1520, 480) to (1535, 511) | 512 | 55 | 21 | 0 |
| West hall (1488, 496) to (1519, 511) | 512 | 61 | 15 | 0 |
| Winch room (1536, 480) to (1567, 511) | 1,024 | 52 | 16 | 0 |
| Serpent Gate (1568, 480) to (1583, 511) | 512 | 0 | 4 | 0 |
| East grove (1584, 480) to (1615, 543) | 2,048 | 0 | 0 | 0 |
| Key and table (1488, 512) to (1519, 527) | 512 | 53 | 12 | 0 |
| Burned chamber (1488, 528) to (1503, 543) | 256 | 33 | 34 | 0 |
| Scroll room (1504, 528) to (1519, 543) | 256 | 27 | 8 | 0 |
| Statue gallery (1520, 512) to (1535, 543) | 512 | 88 | 2 | 0 |
| Pool and drawbridge (1536, 512) to (1567, 543) | 1,023 | 187 | 41 | 0 |
| Main entrance (1568, 512) to (1583, 543) | 512 | 0 | 0 | 1 |
| Eastern trail (1616, 480) to (1711, 575) | 6,904 | 0 | 0 | 0 |
| Penguin and trapper shore (1712, 512) to (1791, 575) | 3,414 | 12 | 0 | 2 |
| Southern trees (1472, 544) to (1615, 575) | 4,135 | 0 | 0 | 0 |
| Western glacier traps (1312, 544) to (1423, 623) | 4,744 | 101 | 3 | 0 |
| Lower western slope (1424, 544) to (1471, 639) | 2,841 | 24 | 0 | 0 |
| Southern snowfield (1472, 576) to (1599, 639) | 7,599 | 0 | 0 | 0 |
| Timberwolf headland (1600, 576) to (1711, 639) | 6,099 | 0 | 0 | 1 |
| Southeast ruins (1600, 640) to (1663, 703) | 3,740 | 0 | 20 | 0 |

## Temple of the Great Earth Serpent and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Great-Earth-Serpent.html` for 82 Classic and HD comparisons. This pass focuses on the Grand Shrine of Balance on northern Sunrise Isle. The earlier [Temple of Balance gallery](#temple-of-balance-and-the-surrounding-wilderness) covers the entire island and the statue breaking apart. The new gallery has nine maps assembled from 114 Exult views with 51 links to details.

* Start at the statue at (1672, 23). The three slots lie five tiles to the south. The **Offering** player shows the blackrock serpents, the Wall of Lights opening and the eyes on the altar. The sequence follows [the Sunrise Isle walkthrough](https://strategywiki.org/wiki/Ultima_VII_Part_Two%3A_Serpent_Isle/Sunrise_Isle). These views are staged with original game objects.
* **Serpents** shows the Great Earth Serpent, its spectral form, Chaos and Order in Exult's conversation layer. The three color portraits retain the live veil over the map. The spectral form uses only the original five translucency operations and transparent space. Compare the daylight and night views over the same wall.
* Follow the western channel to six scrolls and three stones. Across the aisle, five more scrolls surround the infinity bow. The **Encounters** views show both ranks of the ice ambush. The spring, marsh, grove and fire encounters are staged near their map triggers.
* In the west, the spring plaque sits one tile south of the pedestal. Eight monoliths form a circle farther south. In the northeast the plaque sits southwest of the marsh pedestal.

The pack adds four portraits and one loose eye frame. It revises 43 world frames, including 22 ice creature poses, four blackrock serpents, eight empty and occupied slots, both colored eyes, and seven shrine and wilderness details. The world frames are shared wherever the same art occurs.

These 17 sections subdivide the earlier island survey. They contain 122,586 terrain placements, 467 fixed objects and 87 top-level movable objects. Do not add them to the island totals. The encounter column counts distinct creature shapes from map triggers. The scripted ambush is checked separately.

| Area and inclusive tile bounds | Terrain | Fixed | Movable | Encounters |
| --- | ---: | ---: | ---: | ---: |
| Spring banks (1280, 0) to (1343, 111) | 6,900 | 0 | 0 | 0 |
| Spring pool (1344, 0) to (1407, 111) | 6,766 | 1 | 4 | 2 |
| Spring trail (1408, 0) to (1535, 111) | 13,834 | 0 | 0 | 0 |
| Monolith circle (1280, 112) to (1407, 255) | 16,839 | 9 | 2 | 0 |
| Western woods (1408, 112) to (1535, 255) | 17,312 | 0 | 0 | 0 |
| Western stones (1536, 0) to (1599, 95) | 5,837 | 59 | 3 | 0 |
| Scroll rooms (1600, 0) to (1631, 95) | 3,028 | 80 | 6 | 0 |
| West fountain (1632, 0) to (1647, 95) | 1,513 | 23 | 1 | 0 |
| Grand Shrine altar (1648, 0) to (1695, 31) | 1,386 | 74 | 31 | 0 |
| Braziers (1648, 32) to (1695, 63) | 1,430 | 41 | 16 | 0 |
| Ice ambush (1648, 64) to (1695, 95) | 1,473 | 15 | 11 | 0 |
| East fountain (1696, 0) to (1727, 95) | 3,046 | 48 | 1 | 0 |
| Bow and relics (1728, 0) to (1759, 95) | 3,028 | 116 | 9 | 0 |
| Eastern walls (1760, 0) to (1791, 95) | 2,848 | 0 | 0 | 0 |
| Eastern wetlands (1792, 0) to (1935, 159) | 22,411 | 0 | 0 | 0 |
| Marsh shrine (1936, 0) to (1983, 159) | 7,566 | 1 | 3 | 2 |
| Outer marsh (1984, 0) to (2047, 159) | 7,369 | 0 | 0 | 0 |

## Castle of the White Dragon and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Castle-of-the-White-Dragon.html` for 100 Classic and HD comparisons. Nine maps combine 261 Exult views and have 55 numbered links. Switch among the cutaway, upper walls and roof with the up and down arrows. The Banes player compares eleven corresponding frames at inspection speed. The six pose sheets include all 82 poses.

* The Highway opens in the ruins at (1712, 1176). Follow the road southeast through the woods to the bend, then south past the fallen trees. The castle stands between the marsh and the eastern shore. Compare the damaged masonry along the road with the intact curtain walls and four corner towers.
* In the great hall, four triangular paving tiles meet to form the dark diamonds. The eight raised pieces under the instruments use five floor frames. The diamonds on the dais follow the original drawing origins. Look for two white dragon trophies at the west end of the blue carpet and a third near the banquet table.
* The western stair leads to the curtained bedchambers, torture chamber and lower gallery. The charcoal carpet keeps its original narrow gold stripes, including the turns. The staff at (2461, 70) has five frames.
* In the lower hall, the original starting positions put Shamino, Iolo and Dupre beside three thrones. Their possessed bodies have distinct shape numbers, so the shared world frames cover both actor draws and scripted appearances. Shamino's outline preserves palette slots 224 and 228. The eye highlights are artistic details. The gallery stages the encounter and pose comparisons separately from the starting layout.

This pass adds 109 world frames. The 82 poses comprise 26 for Iolo (880), 28 for Shamino (317) and 28 for Dupre (906). The other 27 are four paving tiles, thirteen carpet border tiles, five raised floor pieces and five staff frames. The pass revises 16 existing frames for the forest ruins, tapestries, dragon head, pillars and thrones. The new terrain covers 886 paving placements and 58 border placements. The solid charcoal fill stays in Classic.

The 32 survey areas include 137,495 terrain placements, 2,276 fixed objects, 978 top-level movable objects and 17 distinct encounter shapes. The survey overlaps the earlier Highway gate check. It excludes unpainted fills, cutaway masks, triggers, paths, nested items and scripted changes.

| Area and inclusive tile bounds | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest ruin (1600, 1152) to (1663, 1231) | 5,120 | 0 | 0 | 2 |
| Ruin gate (1664, 1152) to (1743, 1199) | 3,840 | 0 | 4 | 1 |
| Eastern ruins (1744, 1152) to (1807, 1199) | 3,072 | 0 | 0 | 0 |
| Deer trail (1664, 1200) to (1743, 1247) | 3,840 | 0 | 0 | 1 |
| Eastern forest (1744, 1200) to (1807, 1263) | 4,096 | 0 | 0 | 0 |
| Wolf woods (1808, 1152) to (1871, 1215) | 4,096 | 0 | 0 | 1 |
| Fox coast (1872, 1152) to (1951, 1215) | 5,120 | 0 | 0 | 2 |
| Northern bay (1808, 1216) to (1951, 1263) | 6,912 | 0 | 0 | 0 |
| Western road (1600, 1232) to (1663, 1311) | 5,120 | 0 | 0 | 0 |
| Fallen trees (1664, 1248) to (1743, 1311) | 5,120 | 0 | 0 | 1 |
| Coastal path (1744, 1264) to (1807, 1311) | 3,072 | 0 | 0 | 0 |
| Shore below the bay (1808, 1264) to (1951, 1311) | 6,788 | 0 | 0 | 0 |
| Western wilderness (1600, 1312) to (1695, 1439) | 12,288 | 0 | 1 | 0 |
| North curtain wall (1696, 1312) to (1887, 1359) | 9,216 | 279 | 31 | 0 |
| West court (1696, 1360) to (1759, 1439) | 5,120 | 317 | 101 | 2 |
| Throne room (1760, 1360) to (1823, 1391) | 2,048 | 221 | 99 | 1 |
| Banquet hall (1824, 1360) to (1887, 1391) | 1,926 | 94 | 96 | 1 |
| Trophy room (1760, 1392) to (1791, 1423) | 1,024 | 135 | 53 | 1 |
| Southeast rooms (1792, 1392) to (1887, 1423) | 2,950 | 293 | 112 | 0 |
| Inner gate (1760, 1424) to (1887, 1439) | 1,797 | 279 | 80 | 0 |
| Western marsh (1600, 1440) to (1695, 1519) | 7,680 | 0 | 4 | 2 |
| South towers and bridge (1696, 1440) to (1887, 1471) | 6,083 | 475 | 118 | 2 |
| South shore (1696, 1472) to (1887, 1519) | 9,216 | 0 | 1 | 0 |
| East coast (1888, 1312) to (1951, 1519) | 13,166 | 0 | 1 | 0 |
| West bedchambers (2432, 16) to (2479, 63) | 1,339 | 14 | 53 | 0 |
| Cellar stair (2480, 16) to (2495, 63) | 580 | 12 | 15 | 1 |
| East bedchambers (2496, 16) to (2543, 63) | 1,316 | 28 | 64 | 0 |
| Torture chamber (2432, 64) to (2479, 95) | 1,176 | 4 | 54 | 1 |
| Lower passage (2480, 64) to (2511, 95) | 864 | 24 | 40 | 0 |
| Green curtains (2512, 64) to (2543, 95) | 648 | 16 | 17 | 1 |
| Three thrones (2432, 96) to (2479, 143) | 1,177 | 35 | 24 | 0 |
| Statue gallery (2480, 96) to (2543, 143) | 1,685 | 50 | 10 | 0 |

## Shamino's Castle and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Shaminos-Castle.html` for 149 Classic and HD comparisons. Nine maps combine 250 Exult views and offer 56 numbered links. Use the up and down arrows on the first three maps to see the ground floor, upper rooms and roofs. The three players show Beatrix, the henchmen and the outer portcullis at inspection speed.

* Approach from the southern forest. The two pennants stand at lift 9 above the gate. The outer winch at (1917, 1091) shares quality 61 with the portcullis at (1929, 1096). The inner pair at (1906, 1068) and (1913, 1071) use quality 62. The armory has ten levers and eight locked chests.
* Compare the numbered rooms on the original parchment with the castle cutaway. The 311 by 191 chart (SPRITES 60) preserves the ink, key, stair symbols and transparent margins. In the chapel, the six copper effigies retain the resting artwork of the animated suits from the Fiend's Domain.
* Four sections of blue light span the keep entrance. Upstairs, Beatrix's body lies at (1886, 1011, 6), southwest of the amulet at (1889, 1006, 6). Her gown and the barrier leave open samples for the carpet and stone underneath. The ghost, conversation portrait and encounters are staged in the gallery.
* Of the three henchmen, only NPC 205 starts in the keep, at (1861, 1013). NPCs 203 and 204 begin at the House of the Dead. The gallery brings all three together. Their hair, mail and trim use personal overrides on bodies 816, 464 and 805 in NPC order. The numbered face slots are unrelated. Beatrix keeps her existing conversation portrait (286).
* The well stair and the stair south of the chapel connect to opposite ends of the tunnels. The cutaways expose the passage through the rock. The surrounding survey runs from the ice ridge across the western crags and eastern glacier to the woods and southeast coast.

This pass adds 40 world frames (22 poses of Beatrix, 16 barrier frames and two bodies), one chart and 84 personal poses. It revises 34 existing world frames for ledges, walls, pennants, tapestries, seats, chests, pillars, the upper statue, wall mounts and amulet. The 28 former Black Gate matches among these revisions now use SI artwork. The ledge and wall changes apply wherever the same frames occur.

The 32 survey areas include 69,299 terrain placements, 1,845 fixed objects, 715 top-level movable objects and 15 distinct encounter shapes. The counts exclude single-color fills, cutaway masks, triggers, paths, nested items and scripted changes.

| Area and inclusive tile bounds | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest ridge (1728, 848) to (1823, 943) | 2,430 | 58 | 1 | 0 |
| Northern frost line (1824, 848) to (1951, 943) | 2,154 | 86 | 0 | 2 |
| Eastern ice (1952, 848) to (2047, 943) | 5,669 | 26 | 0 | 1 |
| West of the castle (1728, 944) to (1791, 1039) | 0 | 24 | 0 | 0 |
| Western slopes (1728, 1040) to (1791, 1119) | 1,965 | 54 | 23 | 2 |
| Northwest guard room (1792, 944) to (1823, 991) | 1,241 | 53 | 30 | 0 |
| Well and stairs (1824, 944) to (1855, 991) | 1,326 | 72 | 18 | 0 |
| Mess hall (1856, 944) to (1903, 991) | 2,042 | 81 | 35 | 2 |
| Armory (1904, 944) to (1951, 991) | 1,791 | 79 | 37 | 0 |
| West barracks (1792, 992) to (1839, 1039) | 2,077 | 81 | 38 | 1 |
| Keep entrance (1840, 992) to (1871, 1039) | 1,536 | 283 | 135 | 1 |
| Upper chambers (1872, 992) to (1903, 1039) | 1,536 | 326 | 114 | 1 |
| East barracks (1904, 992) to (1951, 1039) | 2,020 | 81 | 27 | 1 |
| Chapel (1792, 1040) to (1855, 1087) | 2,616 | 138 | 72 | 0 |
| Library and stores (1856, 1040) to (1903, 1087) | 2,044 | 94 | 44 | 0 |
| Inner gate (1904, 1040) to (1951, 1087) | 2,197 | 92 | 25 | 0 |
| Southern passage (1792, 1088) to (1887, 1119) | 988 | 38 | 1 | 1 |
| Outer gate (1888, 1088) to (1951, 1119) | 1,519 | 32 | 8 | 1 |
| Glacier (1952, 944) to (2047, 1039) | 3,727 | 60 | 0 | 0 |
| Cliff and shore (1952, 1040) to (2047, 1119) | 6,619 | 26 | 5 | 0 |
| Western treeline (1728, 1120) to (1839, 1183) | 6,271 | 12 | 0 | 2 |
| Southern woods (1840, 1120) to (1951, 1183) | 5,903 | 16 | 0 | 2 |
| Southeastern promontory (1952, 1120) to (2047, 1183) | 4,704 | 20 | 12 | 1 |
| Upper tunnel (2960, 64) to (2991, 127) | 0 | 0 | 0 | 0 |
| Well landing (2992, 64) to (3023, 127) | 868 | 7 | 9 | 1 |
| Cyclops chamber (3024, 64) to (3055, 127) | 917 | 0 | 41 | 1 |
| Western bend (2960, 128) to (2991, 175) | 234 | 0 | 0 | 1 |
| Cross passage (2992, 128) to (3023, 175) | 860 | 0 | 8 | 0 |
| Eastern tunnel (3024, 128) to (3055, 175) | 869 | 0 | 20 | 0 |
| Bear passage (2960, 176) to (2991, 239) | 975 | 0 | 1 | 1 |
| Southern loop (2992, 176) to (3023, 239) | 1,077 | 0 | 0 | 0 |
| Southern stairs (3024, 176) to (3055, 239) | 1,124 | 6 | 11 | 0 |

## Furnace and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Furnace.html` for 197 Classic and HD comparisons. Eleven maps combine 385 Exult views with 48 numbered links. Use the up and down arrows to move between the first bridge, the river and the eastern lake. Select a marker to inspect a detail, then use Back to map to return. Five sequences show Zhelkas, the automatons and thieves, the key bearer, the moongate and the twin portcullises.

* Follow the north passage to the drawbridge and Zhelkas at (1482, 2461). The smithy and alchemy tables lie to the east. Each of the three main stone bridges has two rows of six pieces. The approaches rise from lift 0 to lift 1 and the paired center blocks meet at lift 4. The Highway chamber has a longer span of 22 pieces.
* The west tunnels contain the troll with the key. The thieves start in a separate cave to the south. The four automatons stand along the north side of the eastern hall. Six levers line its eastern end. A winch and two portcullises share quality 2.
* At the Test of Purity, the red moongate lies between two serpent statues at (105, 1603). The hammer is in the room at (156, 1645). All five hammer drawings retain their original outlines. The portal cycles six frames of concentric red bands. The five test figures and three companion doubles keep all 202 existing shared poses.
* The northwest woods, western pasture, southern beaches and eastern mushroom cavern surround the city. The small clusters have new cap and gill detail. Larger mushrooms, glowing spheres, lava and fire elementals retain their existing palette cycles.

This pass adds 18 world frames. They cover the shared winged gargoyle's missing stance, five brass hammer drawings, six red moongate frames, four cave wall pieces, the portcullis and one body. Another 40 frames refine the six stone bridge pieces, ten paving slabs, eighteen mushroom clusters, three pieces of broken column and three iron maiden frames. Fourteen former Black Gate matches now use SI brushes. These shared changes apply wherever the same frame is drawn.

The 242 personal poses cover Zhelkas (26), four automatons (112), three thieves (84) and the troll carrying the key (20). Zhelkas's crown, horns and eyes follow portrait 170. The automatons have individual enamel colors. The thieves and troll use costume details that distinguish them from the shared bodies. The numbered portrait slots for the thieves and troll are unrelated. The pose, portrait, object and encounter views are staged in Exult.

The 53 survey areas cover 373,325 terrain placements, 4,599 fixed objects, 2,456 top-level movable objects and 15 distinct encounter shapes. This includes the previously checked Highway destination. The counts exclude unpainted fills, cutaway masks, hidden triggers, paths, nested items and scripted changes.

| Area and inclusive tile bounds | Terrain | Fixed | Movable | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest woods (1152, 2320) to (1375, 2415) | 21,504 | 55 | 34 | 1 |
| Northern doorway (1376, 2320) to (1535, 2415) | 11,746 | 40 | 19 | 0 |
| North shore (1536, 2320) to (1743, 2415) | 17,427 | 36 | 0 | 0 |
| Viper pedestal (1744, 2320) to (1823, 2415) | 6,554 | 33 | 4 | 1 |
| Northern platforms (1824, 2320) to (1951, 2415) | 8,792 | 42 | 3 | 0 |
| Northeast coast (1952, 2320) to (2079, 2415) | 11,447 | 8 | 0 | 0 |
| Western caves (1152, 2416) to (1279, 2543) | 14,680 | 41 | 6 | 1 |
| Western farm (1280, 2416) to (1375, 2543) | 12,041 | 226 | 159 | 3 |
| Troll approach (1376, 2416) to (1455, 2543) | 2,848 | 86 | 6 | 0 |
| Hall of Zhelkas (1456, 2416) to (1503, 2543) | 3,284 | 135 | 51 | 0 |
| First bridge (1504, 2416) to (1567, 2543) | 1,910 | 56 | 36 | 0 |
| Smithy (1568, 2416) to (1679, 2543) | 7,372 | 49 | 136 | 1 |
| Western cells (1680, 2416) to (1759, 2543) | 6,820 | 274 | 169 | 1 |
| Central chamber (1760, 2416) to (1823, 2543) | 2,079 | 131 | 39 | 0 |
| Serpent hall (1824, 2416) to (1935, 2543) | 10,265 | 683 | 165 | 1 |
| Eastern headland (1936, 2416) to (2079, 2543) | 12,469 | 32 | 0 | 0 |
| Western tunnels (1152, 2544) to (1279, 2655) | 4,475 | 196 | 26 | 1 |
| Key bearer (1280, 2544) to (1375, 2655) | 6,508 | 104 | 75 | 1 |
| Western lava (1376, 2544) to (1455, 2655) | 3,389 | 78 | 35 | 2 |
| Lava islands (1456, 2544) to (1567, 2655) | 5,048 | 288 | 128 | 0 |
| Raised crossings (1568, 2544) to (1647, 2655) | 5,614 | 128 | 96 | 0 |
| Gargoyle quarter (1648, 2544) to (1711, 2655) | 6,299 | 267 | 128 | 1 |
| Fountain and stair (1712, 2544) to (1791, 2655) | 7,597 | 206 | 121 | 1 |
| Eastern lava (1792, 2544) to (1887, 2655) | 5,242 | 13 | 46 | 2 |
| Eastern passage (1888, 2544) to (1951, 2655) | 2,439 | 4 | 3 | 1 |
| Eastern route (1952, 2544) to (2079, 2655) | 9,478 | 38 | 1 | 0 |
| West shore (1152, 2656) to (1279, 2751) | 5,422 | 177 | 6 | 0 |
| Southern troll caves (1280, 2656) to (1407, 2751) | 8,270 | 90 | 78 | 1 |
| Cavern bends (1408, 2656) to (1535, 2751) | 6,989 | 56 | 40 | 1 |
| Thieves (1536, 2656) to (1615, 2751) | 3,781 | 28 | 58 | 1 |
| South of the city (1616, 2656) to (1727, 2751) | 3,780 | 99 | 20 | 1 |
| South shore (1728, 2656) to (1791, 2751) | 1,740 | 29 | 12 | 0 |
| Automaton hall (1792, 2656) to (1887, 2751) | 6,060 | 194 | 133 | 0 |
| Twin portcullises (1888, 2656) to (1935, 2751) | 2,793 | 47 | 18 | 1 |
| Mushroom cavern (1936, 2656) to (2079, 2751) | 9,345 | 54 | 176 | 1 |
| Southwest bay (1152, 2752) to (1455, 2863) | 32,598 | 16 | 1 | 0 |
| Southern inlet (1456, 2752) to (1695, 2863) | 23,688 | 0 | 0 | 0 |
| Southern waters (1696, 2752) to (1887, 2863) | 17,092 | 28 | 0 | 0 |
| Eastern beach (1888, 2752) to (1935, 2863) | 4,662 | 4 | 0 | 0 |
| Mushroom altar (1936, 2752) to (2031, 2863) | 9,337 | 108 | 115 | 0 |
| Southeastern rocks (2032, 2752) to (2079, 2863) | 4,821 | 12 | 17 | 0 |
| Northern landing (2176, 2128) to (2287, 2223) | 4,898 | 17 | 7 | 1 |
| Highway stairs (2832, 1552) to (2943, 1599) | 93 | 32 | 5 | 0 |
| Highway lava chamber (2832, 1600) to (2943, 1679) | 1,655 | 224 | 41 | 0 |
| Gallery stair (2832, 1808) to (2959, 1855) | 2,318 | 7 | 17 | 0 |
| Coffin gallery (2832, 1856) to (2959, 1935) | 4,713 | 0 | 30 | 0 |
| Western test room (0, 1568) to (79, 1679) | 1,304 | 30 | 32 | 0 |
| Moongate (80, 1568) to (127, 1679) | 1,616 | 16 | 14 | 0 |
| Hammer room (128, 1568) to (191, 1679) | 1,951 | 10 | 32 | 0 |
| Upper stair landing (2560, 80) to (2623, 127) | 1,536 | 20 | 35 | 0 |
| Lower stair landing (2592, 144) to (2655, 175) | 556 | 4 | 15 | 1 |
| Western stair landing (64, 1808) to (127, 1855) | 1,908 | 2 | 39 | 1 |
| Eastern stair landing (800, 2384) to (863, 2431) | 3,072 | 46 | 29 | 0 |

## Great Northern Forest and its inhabitants

Open `.hd-work/Serpent-Isle/Great-Northern-Forest.html` for 232 Classic and HD comparisons. The nine maps combine 198 Exult views. Select a numbered marker or its text label to visit one of 48 details. Back to map returns to the same map. The first three maps have shortcuts for the camp, spring and grove. Six sequences cover the eight residents in archive order.

* Draygan's camp sits against the mountain. Beryl stands near the well at (1604, 1098). Draygan and Hurd start south of her, across from Ivor in the kitchen. The western rooms have a writing desk, archery bench, spinning wheel and wool.
* The hunting lodge has trophies and a chest on the upper floor. Follow the trail east to the cattails and spring at (1326, 1312). Two hollow trees at (1375, 1336) and (1432, 1289) hold items. Use the woodland interiors map to see the beds, tools, cauldron and spinning wheel under the thatch.
* Morghrim's cottage stands among silverleaf trees on the coast. A tree grows through the central opening in the roof. Windrunner starts south of Morghrim, between the garden and the well. This grove and the two main tracts follow the [location definitions](../content/sifixes/src/misc/location_ids.uc).
* The eastern Serpent Gate shares the White Dragon ruins destination. The mountain stair to the northwest leads to a separate passage. The map shows the tunnels below the ice.

The pass adds 18 world frames, including all 16 poses of the Hound of Doskar (874) and the two remaining tree frames (674.5 and 932.2). It revises 40 existing drawings of the silverleaf and garden trees, fallen and hollow trees, stumps, cattails, plants, pipes and whistles. The changes apply throughout SI. The cycling plant drawings at 673.9 through 673.18 retain their previous artwork.

| Resident | NPC | Shape | Personal poses | Reference |
| --- | ---: | ---: | ---: | --- |
| Beryl | 155 | 742 | 22 | Face 155, auburn hair and amethyst |
| Draygan | 156 | 816 | 28 | Face 156, beard, brow mark and mail |
| Hurd | 157 | 462 | 28 | Original armor with red trim |
| Ivor | 158 | 720 | 28 | Original helmet and purple tunic |
| Morghrim | 159 | 581 | 32 | Face 159, silver hair and green eyes |
| Hound of Doskar | 269 | 874 | 16 | Face 279, dark ears and white blaze |
| Windrunner | 276 | 447 | 16 | Timberwolf named Sonar in the actor data |
| Hazard | 275 | 917 | 26 | Face 280, existing Gwani pass |

The first seven entries add 170 personal poses. The guard details, Beryl's bodice and Windrunner's silver coat are artistic choices. Hurd and Ivor have empty face slots. The [face list](../content/sifixes/src/header/si/si_faces.uc) identifies the Hound and Hazard separately from their NPC numbers. The [forest roster](../content/sifixes/src/header/si/si_npcs.uc) includes Hazard, who starts at the northern camp. The comparison sequences, encounters, portraits, item displays and group poses are staged in Exult. They leave the original actor locations, schedules and quest logic intact.

The 33 survey areas cover 158,933 terrain placements, 480 fixed objects, 353 top-level movable objects and 15 distinct encounter shapes. Counts exclude fills, masks, hidden paths, triggers and nested contents. The checks cover all 46 nested items separately.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Northwest ridge (1520, 1008) to (1647, 1087) | 2,940 | 65 | 1 | 0 |
| Northern caverns (1648, 1008) to (1727, 1087) | 1,563 | 16 | 7 | 1 |
| Northeast chambers (1728, 1008) to (1791, 1087) | 802 | 40 | 21 | 1 |
| Mountain path (1520, 1088) to (1567, 1151) | 1,541 | 16 | 5 | 0 |
| Draygan's camp (1568, 1088) to (1631, 1151) | 3,751 | 47 | 80 | 0 |
| East gate (1632, 1088) to (1727, 1151) | 3,733 | 29 | 1 | 0 |
| Scorpion den (1728, 1088) to (1791, 1151) | 2,908 | 22 | 2 | 1 |
| Timber trail (1520, 1152) to (1615, 1215) | 6,144 | 0 | 0 | 1 |
| Deer clearing (1616, 1152) to (1695, 1215) | 5,120 | 0 | 0 | 2 |
| Serpent Gate (1696, 1152) to (1791, 1215) | 6,144 | 0 | 4 | 1 |
| Western foothills (1104, 1216) to (1279, 1263) | 6,835 | 6 | 0 | 1 |
| North of the spring (1280, 1216) to (1391, 1263) | 5,361 | 0 | 0 | 0 |
| Wolf trail (1392, 1216) to (1535, 1263) | 6,912 | 0 | 0 | 2 |
| Fox clearing (1536, 1216) to (1647, 1263) | 5,376 | 0 | 0 | 1 |
| Eastern ruins (1648, 1216) to (1695, 1263) | 2,304 | 0 | 0 | 0 |
| West woods (1104, 1264) to (1199, 1375) | 10,317 | 0 | 1 | 2 |
| Trapper lodge (1200, 1264) to (1247, 1311) | 2,304 | 129 | 118 | 3 |
| Hollow trees (1200, 1312) to (1247, 1375) | 3,072 | 0 | 1 | 0 |
| Reaper woods (1248, 1264) to (1311, 1375) | 7,168 | 0 | 1 | 2 |
| Cattail spring (1312, 1264) to (1359, 1343) | 3,840 | 0 | 4 | 3 |
| Double doors (1312, 1344) to (1359, 1375) | 1,536 | 16 | 18 | 1 |
| Boar trail (1360, 1264) to (1407, 1375) | 5,376 | 0 | 1 | 1 |
| Naga clearing (1408, 1264) to (1487, 1327) | 5,120 | 0 | 1 | 1 |
| Spider ruins (1408, 1328) to (1487, 1375) | 3,840 | 62 | 49 | 2 |
| Southern trail (1488, 1264) to (1583, 1375) | 10,752 | 0 | 0 | 1 |
| Marsh edge (1584, 1264) to (1695, 1375) | 12,544 | 0 | 0 | 0 |
| West bay (560, 1600) to (639, 1727) | 8,012 | 0 | 0 | 2 |
| Rabbit trail (640, 1600) to (687, 1727) | 5,890 | 0 | 0 | 2 |
| Silverleaf grove (688, 1600) to (735, 1647) | 2,289 | 0 | 0 | 0 |
| Morghrim's cottage (688, 1648) to (735, 1695) | 2,304 | 32 | 33 | 0 |
| Bear trail (688, 1696) to (735, 1727) | 1,536 | 0 | 0 | 1 |
| East beach (736, 1600) to (815, 1727) | 10,240 | 0 | 0 | 1 |
| Lower stair (2160, 80) to (2223, 143) | 1,359 | 0 | 5 | 0 |

## Western Forest and the surrounding wilderness

Open `.hd-work/Serpent-Isle/Western-Forest.html` for 125 Classic and HD comparisons. Eleven maps combine 226 Exult views. Select a numbered marker or one of the 51 text links, then use **Back to map** to return. The first three maps have shortcuts for the forest, mushrooms and standing stones. Five sequences show the caps in daylight and at night, the surf at the burning ship, the serpent dagger and a ghost crossing the cave.

The [Western Forest location](../content/sifixes/src/misc/location_ids.uc) spans the woodland and much of the Goblin King's camp. The survey extends west to the ship and beach, east to Fitch's passage, and south through the cliffs. It includes the connected stair landings. The camp residents and Fitch keep their existing personal artwork. The encounter scenes, portrait, object studies and ghost movement are staged in Exult. The map, spawns, inventories and schedules are unchanged.

* On the northern trail, compare the leaves at (650, 1236) with the broken branches east of them. A hollow tree at (669, 1325) holds a scroll. South of the hall another hollow tree stands near (686, 1480).
* The west cave has a chest inside six standing stones at (544, 1327). Two more stones stand near the eastern stair. The mushroom chamber under the ridge at (607, 1326) has three red caps. On the southwest shore look for green caps among the nineteen magic plants.
* The music hut has two xylophones. The third lies beside the long hall at (735, 1436). The cutaway south of the hall shows 26 broken wall sections around the chessboard and its crowned statue.

This pass revises 69 world frames. The 16 tree and deadwood drawings use shapes 181, 185, 310 and 325. The 29 stone drawings cover rocks, standing stones and both orientations of the masonry. The remaining 24 frames include 17 mushrooms and seven views of the instruments and accessories. The leaf highlights, moss, stone veins and fine ribs on the caps are artistic choices. Sixteen mushroom frames preserve cycling colors.

Of the 69 revisions, 39 replace Black Gate matches and 30 refine previous SI drawings. These frames occur in 833 terrain placements and 61 placed objects within the survey. The artwork is shared across Serpent Isle and affects 6,654 terrain placements island-wide. The total frame count stays the same.

There are also two refreshed Black Gate matches. The treasure cave holds the brass sextant at (569, 1240, 2). The installed pack now shares both the silver and brass versions of shape 650 with the current Black Gate cartography pass. This brings the total to 71 updated frames in the installed pack.

The 38 survey areas cover 168,822 terrain placements, 1,146 fixed objects, 887 top-level movable objects and 13 distinct encounter shapes. The checks cover 109 nested items separately. Counts exclude solid fills, masks, hidden markers and triggers. These areas overlap earlier surveys of the camp and the surrounding country.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Outer strait (416, 1136) to (479, 1247) | 7,168 | 0 | 58 | 0 |
| Northern shore (480, 1136) to (591, 1215) | 4,594 | 38 | 0 | 0 |
| Northern camp (592, 1136) to (687, 1231) | 8,175 | 16 | 29 | 0 |
| Northern huts (688, 1136) to (799, 1231) | 8,735 | 16 | 15 | 0 |
| Mountain ridge (800, 1136) to (911, 1215) | 6,034 | 22 | 0 | 0 |
| Western inlet (416, 1248) to (479, 1391) | 6,656 | 0 | 0 | 0 |
| Gem cave (480, 1216) to (591, 1279) | 3,798 | 56 | 59 | 1 |
| West trail (592, 1232) to (687, 1295) | 5,534 | 10 | 2 | 0 |
| Pine ridge (688, 1232) to (799, 1279) | 5,376 | 0 | 2 | 0 |
| Ghost cave (800, 1216) to (863, 1279) | 1,398 | 29 | 88 | 1 |
| Eastern crags (864, 1216) to (911, 1279) | 1,799 | 22 | 3 | 0 |
| Standing stones (480, 1280) to (591, 1391) | 6,913 | 51 | 8 | 0 |
| West forest (592, 1296) to (687, 1391) | 7,338 | 52 | 39 | 1 |
| North well (688, 1280) to (751, 1359) | 5,120 | 107 | 130 | 0 |
| Eastern huts (752, 1280) to (799, 1359) | 3,840 | 48 | 28 | 0 |
| Eastern trail (800, 1280) to (863, 1359) | 3,096 | 38 | 0 | 1 |
| Fitch's passage (864, 1280) to (911, 1359) | 2,299 | 30 | 6 | 1 |
| Southern inlet (416, 1392) to (479, 1535) | 4,608 | 0 | 0 | 0 |
| West headland (480, 1392) to (591, 1455) | 4,977 | 31 | 0 | 2 |
| West fire ring (592, 1392) to (687, 1455) | 3,999 | 28 | 12 | 1 |
| Camp center (688, 1360) to (751, 1407) | 3,072 | 48 | 57 | 0 |
| Outer stockade (752, 1360) to (815, 1407) | 2,931 | 33 | 34 | 0 |
| Eastern stair (816, 1360) to (911, 1439) | 2,222 | 61 | 33 | 1 |
| Mushroom woods (480, 1456) to (591, 1535) | 6,984 | 30 | 39 | 1 |
| Southern woods (592, 1456) to (687, 1535) | 4,329 | 29 | 1 | 0 |
| Hall (688, 1408) to (767, 1487) | 6,392 | 96 | 111 | 0 |
| East woods (768, 1408) to (815, 1487) | 2,355 | 24 | 3 | 0 |
| Eastern coast (816, 1440) to (911, 1535) | 7,975 | 32 | 57 | 1 |
| Statue ruins (688, 1488) to (815, 1535) | 3,892 | 62 | 23 | 1 |
| Southwest shore (480, 1536) to (591, 1599) | 6,219 | 14 | 7 | 2 |
| South clearing (592, 1536) to (671, 1599) | 1,795 | 44 | 0 | 1 |
| Hillside stair (672, 1536) to (735, 1599) | 2,371 | 45 | 18 | 1 |
| Southern cliffs (736, 1536) to (815, 1599) | 3,671 | 20 | 0 | 0 |
| Southeast beach (816, 1536) to (911, 1599) | 5,632 | 0 | 0 | 0 |
| Mountain landing (608, 1088) to (687, 1135) | 357 | 4 | 5 | 0 |
| Hollow tree crossing (560, 1792) to (639, 1871) | 6,398 | 0 | 8 | 3 |
| Upper landing (432, 1664) to (479, 1711) | 331 | 4 | 6 | 0 |
| Lower tree landing (496, 2016) to (543, 2047) | 439 | 6 | 6 | 0 |

## Ice Dragon Caves and the surrounding frozen wilderness

Open `.hd-work/Serpent-Isle/Ice-Dragon-Caves.html` for 155 Classic and HD comparisons. Eleven maps combine 322 Exult captures with 68 links to details. The first three maps switch between the hoard, the adult dragons and the snow above the caves. **All six crossings** shows the connected tunnels. Select a marker to see the route and use **Back to map** to return.

The two pose players show the hatchlings and adults in archive order, including repeated frames. The other three players show eight steps of the water palette on the southern floes by day and night and on the northern shore by day. Creature scenes and object studies are staged in Exult. The locations, encounter triggers and quest logic are unchanged.

* Three hatchling encounters surround the hoard. The western wall has two locked chests, a fire sword and a bucket at (725, 207). The southern locked chest holds three brass sextants. Look for the magic axe and serpent sword across the room. The bucket is a reminder of [Baiyanda's request](../content/sifixes/src/npcs/baiyanda.uc) for ice dragon blood to cure Neyobi.
* Four adult encounters guard the passage and the clearing to the south. Follow the frozen trail west, past the dead tree and onto the snow. The three small boulders at the southern end of the island overlook the floes.
* The eastern passages have ten traps. The crossing at (940, 262) carries the party west. The blue chest farther east at (1019, 262) contains a magic axe. The cutaway and surface views near (1040, 200) show how the ice door meets the cliff.

The pass adds 17 shared frames. All 16 populated [baby ice dragon](../content/sifixes/src/header/si/si_shapes.uc) poses (798) have smaller scales, pale horns and amber eyes. The eye positions follow the red markings in each pose. The adult dragon (877) keeps the artwork from the Skullcrusher pass. The two sizes share a blue palette. The seventeenth addition is the body at (874, 262), frame 892.7, which uses the same translucency treatment as the other remains.

The 99 revisions cover 24 edges of floating ice, 20 drifts, 39 snow mountain panels, 11 cavern faces, two ice door pieces and three boulders. They preserve the openings, cutaway masks and cycling water. The rock veins, frost lines and scale highlights are artistic choices. Shared drawings update 3,068 terrain placements and 298 fixed objects inside the survey. They occur in 17,703 terrain placements across Serpent Isle.

The follow-up color pass updates 540 terrain tiles and 218 scenery frames shared across 821,298 map placements. The snowfields, ice floes, outcrops and snow on the southern boulders use the same blue-white shades as the cliffs. Fifteen tint slots are reserved for the ice in the SI pack. The sea retains its coastal colors and cycling highlights. On the mountain slopes, the grain continues across the joins between small and large panels. The panels use ground lighting to keep their rectangular edges from casting shadows on the snow. Compare the daylight and night views of the dragon family along the western shore.

The cliff pass revises 160 shared frames. [The builder](../tools/hd/ice-cliffs.mjs) projects slopes and raised summit pieces into the same coordinates so that ridges and shading continue across their edges. It fills a single missing pixel on a slope only if ice covers the gap or lies directly across it in every placement of that drawing. The cave arches keep their inner outlines. The changes affect HD artwork and lighting only.

The texture pass changes 142 drawings, including 139 marked `rgb glacier` in the SI world manifest. The builder breaks up the regular cracks and varies the grain within each drawing. [Exult](../imagewin/hd_ice.h) then uses the map position to vary the snow cover each time the same drawing appears along a ridge. On solid panels it also shifts the interior relief, tapering the shift to zero along the rim. On diagonal pieces it keeps the relief fixed. The three entrance pieces use the new grain but keep ordinary ground lighting.

Exult caches recent ice panels before lighting so the same artwork follows the daylight and night palettes. The cache uses at most 48 MiB of the remaining pack budget after the inventory reservation. If a panel cannot fit, Exult paints just the visible rows. Older executables display the updated artwork without the variation by map position.

The 38 survey areas cover 221,772 terrain placements, 520 fixed objects, 134 top-level movable objects and nine distinct encounter shapes. The 50 items inside containers and bodies are checked separately. The table excludes solid fills, hidden markers, palette masks and triggers. Area names describe the survey bounds.

| Region and inclusive tile bounds | Terrain | Fixed objects | Top-level movable objects | Encounter shapes |
| --- | ---: | ---: | ---: | ---: |
| Western pack ice (512, 0) to (671, 111) | 16,017 | 0 | 0 | 2 |
| Northwest floes (672, 0) to (799, 111) | 13,333 | 0 | 0 | 2 |
| Northern strait (800, 0) to (959, 111) | 16,769 | 0 | 0 | 1 |
| Northeast shelf (960, 0) to (1071, 111) | 11,387 | 0 | 0 | 0 |
| Far north sea (1072, 0) to (1151, 111) | 8,247 | 0 | 0 | 1 |
| Frost serpent shore (512, 112) to (671, 175) | 9,569 | 0 | 0 | 0 |
| Penguin beach (672, 112) to (767, 175) | 3,864 | 24 | 3 | 2 |
| Northern ridge (768, 112) to (831, 175) | 2,500 | 24 | 5 | 1 |
| High landing (832, 112) to (911, 175) | 3,241 | 28 | 4 | 1 |
| Eastern landing (912, 112) to (991, 175) | 3,214 | 28 | 0 | 0 |
| Eastern headland (992, 112) to (1087, 175) | 4,421 | 12 | 0 | 3 |
| Outer floes (1088, 112) to (1151, 175) | 3,913 | 0 | 0 | 0 |
| Western sound (512, 176) to (671, 239) | 10,015 | 0 | 0 | 0 |
| Ice cave mouth (672, 176) to (719, 239) | 2,370 | 0 | 0 | 0 |
| Hatchling cavern (720, 176) to (767, 239) | 1,792 | 48 | 63 | 2 |
| West passage (768, 176) to (847, 239) | 1,204 | 42 | 1 | 0 |
| Corpser shelf (848, 176) to (911, 239) | 744 | 26 | 2 | 1 |
| Trapped path (912, 176) to (975, 239) | 1,079 | 34 | 8 | 2 |
| Ice door (976, 176) to (1071, 239) | 2,739 | 47 | 0 | 1 |
| Eastern sound (1072, 176) to (1151, 239) | 4,975 | 0 | 0 | 0 |
| Southern inlet (512, 240) to (671, 303) | 9,698 | 0 | 0 | 0 |
| West ice ridge (672, 240) to (703, 303) | 2,048 | 0 | 0 | 2 |
| Dragon cavern (704, 240) to (767, 303) | 3,258 | 17 | 24 | 1 |
| Lower passage (768, 240) to (847, 303) | 802 | 54 | 3 | 1 |
| Eastern remains (848, 240) to (911, 303) | 1,190 | 36 | 2 | 1 |
| Southern landing (912, 240) to (991, 303) | 1,438 | 44 | 7 | 1 |
| Snowfield (992, 240) to (1087, 303) | 3,137 | 32 | 2 | 1 |
| East sea (1088, 240) to (1151, 303) | 3,956 | 0 | 0 | 0 |
| Southwest ice (512, 304) to (671, 367) | 9,697 | 0 | 0 | 1 |
| Boulders (672, 304) to (767, 367) | 4,868 | 8 | 0 | 1 |
| South bank (768, 304) to (879, 367) | 5,787 | 16 | 9 | 2 |
| Southern cave mouth (880, 304) to (991, 367) | 6,035 | 0 | 1 | 0 |
| Leopard trail (992, 304) to (1087, 367) | 5,648 | 0 | 0 | 2 |
| Ice shelf (1088, 304) to (1151, 367) | 4,054 | 0 | 0 | 0 |
| Western floes (512, 368) to (671, 431) | 9,689 | 0 | 0 | 0 |
| Southern sea (672, 368) to (831, 431) | 9,648 | 0 | 0 | 1 |
| Southern floes (832, 368) to (991, 431) | 9,829 | 0 | 0 | 0 |
| Southeast shore (992, 368) to (1151, 431) | 9,597 | 0 | 0 | 2 |

## Wilderness, waterfalls and scattered ruins

This pass adds 77 world frames and revises six. Open `.hd-work/Serpent-Isle/Waterfalls-and-Ruins.html` for 25 views in Classic, previous HD and current HD. The water player steps through eight palette phases captured in Exult. Select **Split** and drag the divider to compare the same phase.

At (567, 2983) the spring starts on a summit five lifts above the valley. The [waterfall renderer](../tools/hd/waterfalls-and-ruins.mjs) registers four raised panels, two sloping cliff faces and 64 pool tiles on one grid. Its north and east edges share the adjacent snow field. The pool meets the stream in the coastal palette. Highlights still use the original rotating slots 224–231.

| Landmark | Original world coordinates | Artwork |
| --- | --- | --- |
| Spring and cliff | (567, 2983) to (575, 2995) | Four summit panels and both sides of the falling water |
| Plunge pool | (560, 2996) to (575, 2999) | Two adjoining sheets of 32 tiles each |
| Brambles | (1701, 1878) and (657, 2662) | Fallen branches and the tall red thicket |
| Red arch | (1287, 1584) and (1291, 1584) | Four movable wall panels at lifts 0 and 5. The light at (1290, 1589) retains its palette transform. |
| Ruined hall | (1440, 1824) to (1471, 1847) | Two orientations of bars at ground level and lift 6, plus a raised floor end |
| Cave bend and wall slit | (2005, 2208) and (951, 1603) | Verified matches to Black Gate frames 393.2 and 845.0 |

The original map, triggers, collision data, object placements and saves are unchanged.

## Quest artifacts and maps

Open `.hd-work/Serpent-Isle/Quest-Artifacts-and-Maps.html` to compare the six open maps, the carried artifacts and their animation frames. The gallery has 41 views. **Throw and turn** shows the axe and compass in frame order. **Live colors** steps through the palette changes on Dragonslayer and the axe. Both players use staged captures with illustrative timing.

The [artifact renderer](../tools/hd/quest-artifacts.mjs) adds 52 world frames and four map sprites. It also repaints the resting magic axe and three shared spellbook poses. The eight compass bearings start at north and advance clockwise. The blade poses keep the gaps for the wielder's hand. The spellbook changes apply to the book as a world object. Its reading interface has separate artwork.

| Artifact | Shape | Populated frames |
| --- | ---: | --- |
| Cloth maps | 178 | 0–5 |
| Magic harp | 506 | 0–1 |
| Wooden sword | 520 | 0–4 |
| Dragonslayer | 535 | 0–4 |
| Magic axe | 552 | 0–4 and 8–23 |
| Spellbook | 761 | 0–5 |
| Black Sword | 806 | 0–4 |
| Magic compass | 988 | 0–7 |

For the harp, look beside the stairs at (1950, 1698, 2). The magic axe can be seen on the island at (1952, 1474, 0) and on display at (2290, 1898, 2). The weapon and book lineups in the gallery use temporary arrangements in a separate test profile.

| Cloth map frame | Open map sprite | Chart |
| ---: | ---: | --- |
| 0 | 22 | Serpent Isle |
| 1 | 57 | Dark Path |
| 2 | 58 | Silverpate's treasure |
| 3 | 59 | Hawk's treasure |
| 4 | 60 | Shamino's Castle, from the castle pass |
| 5 | 52 | Abandoned Outpost, from the outpost pass |

The world map uses the original 201 × 200 coordinate system. The [map display code](../usecode/intrinsics.cc) draws the party marker on a separate layer when the party has a sextant outdoors. The other charts keep their original tears, text, route markings and registration. Silverpate's chart retains palette slot 253. No coordinates, quest scripts or item statistics changed.

## Characters and creatures

Open `.hd-work/Serpent-Isle/Characters-and-Creatures.html` for 102 staged Classic and HD comparisons. **Encounters** starts at the pier with Iolo, Gwenno and the Avatar. **Pose sheets** includes Yelinda's transformation and other story spoilers. **Alternate forms** shows the unarmored character sets. The five players use illustrative timing and allow frame-by-frame inspection.

| World art | Shape IDs | New frames |
| --- | --- | ---: |
| Gwenno and transformed Yelinda | 669, 660 | 52 |
| Short alternate sets | 229, 891, 893, 921, 930 | 86 |
| Six extended Avatar sets | 1030–1035 | 192 |
| Additional body poses | 400, 402, 414, 762, 778, 892 | 65 |
| Turtle head and four shell panels | 215, 219, 221, 252, 459 | 30 |
| Worm and remaining cradle sequence | 512, 987 | 15 |
| Occupied bird cage and open door | 838 | 2 |

The [actor renderer](../tools/hd/serpent-actors.mjs) adds 26 personal poses each for Gwenno (149) and transformed Yelinda (55). The roster uses the pair of NPC and shape so Yelinda retains her earlier Fawn appearance on 274. The shared fall 669.13 and body 400.8 have matching artwork. Exult generates the reflected directions. The original empty slots remain empty. The hood stitching, clasp, color choices and shell detailing are artistic additions.

The [turtle renderer](../tools/hd/sea-turtle.mjs) uses the placements in SI usecode 0x2f7. The four shell panels meet at eight-tile intervals, with the head at (2232, 1273, 1) and the southeast panel at (2244, 1279, 0). It shades each complete pose before separating the five pieces. The 22-frame rise leaves the underlying HD water visible through the original flat blue background. Frames 11 and 12 retain the original pause. The six swimming frames include the blink.

The 81 added sprite frames cover the blue mummy (36), turtle rise (46), serpent pedestal (48), Frigidazzi (50) and Petra's vision (53). The next pass handles the serpent overlay (39). Movement, triggers, NPC schedules and quest logic are unchanged.

## Magic and environmental effects

Open `.hd-work/Serpent-Isle/Magic-and-Effects.html` to compare 234 staged views at 1280 × 800. Use **Split** or drag the divider. The arrow keys step through individual frames. **Play** loops the selected sequence at illustrative speed. The four full-screen lightning colors are manual only. The weather previews show four sample steps each.

The [spell renderer](../tools/hd/serpent-effects.mjs) adds 183 sprite frames. They cover the trap cloud, departing teleport, three explosions, red spiral, spinning sparks, poison, serpent apparition, four lightning colors, Blink, gold circles, the Amulet of Balance and two more light sequences. The lightning follows the original branches. The white filament follows the center of the surrounding ink, with the colored glow extending into the gaps. The serpent's eyes and coils use partial coverage so the background shows through.

The same renderer repaints 20 previously shared weather frames in sprite 0. Rain follows the direction of travel in `Basicdrop`. Snow keeps the original drifting offsets. The seven sparkling frames also serve as particles in fog. The engine still controls weather, spell timing, damage and movement.

| World effect | Shape and frames | Added |
| --- | --- | ---: |
| Fire and violet lightning | 397.0, 397.8–23, 807.0–4, 807.8–23 | 38 |
| Fountain ripples and pale scorch marks | 153.12–17, 207.4–7 | 10 |
| Two moving panels | 332.9–18 | 10 |
| Green Wall of Lights | 475.1–9 | 9 |
| Five planetary groups | 655.0–29 | 30 |
| Melting door | 884.0–3 | 4 |
| Silver Tree | 1023.0–5 | 6 |

The [environment renderer](../tools/hd/serpent-environment.mjs) joins the four mature Silver Tree pieces using the tile positions and lifts in Silver Seed function `0x618`. It shades the entire crown before cutting the pieces back out. The sapling and young tree have separate frames.

The nine fragments of [sprite 35](../content/sifixes/src/header/si/si_sprites.uc) are the only populated sprite frames left in Classic. The retail archive contains incomplete pieces of other animations there. In the world archive, the 2 × 2 markers for energy mist, delayed explosion and death vortex (399, 621, 639) stay with the original painter. The visible effects use separate sprites. The transform-only resting frames of the Walls of Lights and the arch light masks also stay in Classic.

## Pack coverage

| Archive | Populated frames | Reused from BG | Built from SI | Classic |
| --- | ---: | ---: | ---: | ---: |
| SHAPES.VGA | 15,702 | 7,081 | 8,187 | 434 |
| SPRITES.VGA | 500 | 181 | 310 | 9 |
| FACES.VGA | 181 | 0 | 179 | 2 |

The archive table excludes 5,128 personal poses for 193 appearances across 192 NPCs. Together the 21,066 entries include 16,152 full-color frames. They use 5,577 MiB of decoded artwork, plus the game and screen buffers. The 21 Jawbone inventory layers load separately on demand. The 64-bit profile allows 8,192 MiB (8 GiB). Exult allocates memory as it accepts frames. Keep the loading window open while the counter advances. A lower budget leaves some artwork in Classic.

For an existing 64-bit installation, rebuild and stage the executable first. Then set `<hd_pack_limit_mib>8192</hd_pack_limit_mib>` under `<video>` in `.hd-work/Serpent-Isle/serpent-isle.cfg`. Staging preserves existing settings. Earlier 4 GiB executables reject 8192 and fall back to 512 MiB. New 32-bit profiles retain their 1,024 MiB ceiling.

The landing uses the original map and ship. The horse prow belongs to SI shape 248. The three companions retain their shared poses. The six clothed Avatar variants use shapes 1024–1029, including separate hair and skin shading. Watch the transitions from grass to sand, animated surf, the ice shelf, snowdrifts, frozen cave entrances, and the Serpent Highway.

The 175 regular portraits use the edge-aware filter on the original SI artwork. Only face IDs 293, 294, 295 and 300 at frame zero can use the 320 by 200 layout. The two remaining full-screen images stay in Classic. The HD introduction is configured separately from the art pack. Personal NPC overrides from Britannia are excluded.

`pack/gaps.tsv` lists each remaining populated frame in the three archives above once. Sort by archive and terrain uses to plan the next pass. Coordinates mark the first occurrence in the expanded U7MAP and U7CHUNKS data. Counts exclude fixed objects, inventories, moving actors and scripted appearances. A zero does not establish that a frame is unused. Solid fills have their own category for intentional backgrounds and palette commands.

The map contains 9,437,184 terrain placements. HD frames cover 6,629,380. Another 2,795,596 use untouched single-color tiles, including the black void. The remaining 12,208 placements use seven cave cutaway masks. This count covers terrain only. The gaps report still includes shapes from the other layers and archives.

## Rebuild on Windows

Use Node 22.15 or newer and a 64-bit build of Exult with libpng. From the repository root, follow the [Trinsic build instructions](trinsic-hd-pilot.md#rebuild-on-windows) to compile the updated executable. The SI builder reads both local installations and a completed `.hd-work/Trinsic/pack/`. To create that source pack if missing, run the first command below. The second builds and stages SI.

```powershell
node tools/hd/build.mjs 'C:\Games\Ultima 7' .hd-work/Trinsic/pack
.\tools\hd\stage.ps1 -BuildSerpentIsle -BlackGate 'C:\Games\Ultima 7' -SerpentIsle 'C:\Games\Ultima 7 - Serpent Isle'
```

Use the paths containing each game's STATIC directory. The staging script accepts `-BinDir` and `-Node`. It preserves the portable configuration on subsequent runs. Keep custom paintings outside the generated pack. Rebuild just the SI pack and check it with

```powershell
node tools/hd/build-si.mjs 'C:\Games\Ultima 7 - Serpent Isle' 'C:\Games\Ultima 7' .hd-work/Trinsic/pack .hd-work/Serpent-Isle/pack
node tools/hd/test-si.mjs 'C:\Games\Ultima 7 - Serpent Isle' .hd-work/Serpent-Isle/pack
```

Run `node tools/hd/test-si.mjs` without arguments for synthetic tests. The full check inventories each archive, checks frame registrations, fingerprints and PNG dimensions, and reconciles the gap report with the manifests. It also checks the personal poses against their shared bodies, scans the starting IREG objects and tests the banquet table joins at three depths. The Knight's Test checks include creature generators, trap states and the positions of cycling palette indices in the generated art.

The Fawn checks inspect the six bridge decks, both sets of door leaves, the drawbridge, roof pieces, quay edges, lamp states and the transparency of the fountain spray and glass. They also check the joins in the inn counter, alternate furniture frames, encounter shapes and live palette highlights. Each personal pose in Fawn must have a connected silhouette. The three captains must remain distinct in standing, walking and seated poses.

The Moonshade checks cover the paving diagonals and repeat periods, vine and trellis heights, gate seams, staircase overlaps, glass transforms, cycling highlights and the wine press's return to its resting frame.

The interior tests verify the harp openings, clock sequences, both orientations of the dismantled automatons, alchemy highlights and alternate furnishings. They check every Moonshade pose for a connected silhouette and compare the eighteen front-facing automatons against each other. They also check for distinct appearances where residents in different towns share a body.

The Freedom checks verify the drawbridge sections, winch and catwalk heights, shrine corners and openings in the cobwebs. They also check the exact live palette indices for the campfires, bow, guilders, jester and nightmare, the order of the animation fields and the distinction between the jailers and Moonshade's automatons.

The Gorlab and Dream Realm checks cover the three fires, the carpet layout, stacked doors, floating ledges, star colors, all 30 pulse frames, the crystal's cycling colors and the transparency of the Wall of Lights. They verify every populated pose for creatures generated in both regions and check that the dream doubles remain distinct from characters sharing their bodies.

The Monk Isle checks cover the bell sequence, ankh opening, altar book, library, doors, bridge surfaces and gate layout. They count the individual berries in each harvest state and compare five poses across all eight monks who use the same body. The original underground map contains type-zero triggers near the gate and burial chamber. Exult logs a warning when reading them. The pack leaves the trigger records and quest scripts unchanged.

The Sleeping Bull checks cover the sign silhouette, roof joins, bar, guest beds and blankets, steps, ferry sails, jail, timber platforms and eight coin piles. They verify every parrot pose and every populated frame for the eleven encounter shapes along the roads and coast.

The goblin camp checks compare wall outlines against the source pixels, including the holes between the rails. They verify well heights, fires, stair locations, the chess piece, ghost transparency, the encounter poses and the exact palette indices of the dagger, jewelry, magic plants and Firedoom staff.

The Gwani checks verify the hearths, pelt, beds, fishing rods, southern passage entrances, cliff silhouettes and all eight encounter shapes. They also check that the snow pattern continues across cave entrances, that the serpent's spray has transparent gaps and that the seven adults have distinct appearances in five poses.

The Skullcrusher checks cover the rune stones, paving, carpet joins, basins, shrine pillars, field transparency, cycling highlights and lava opacity. They verify every populated pose for all 32 encounter shapes and check the coffin lid, traveling spark and individual particles through the full effect.

The Spinebreaker checks cover the entrance, carpets, shrine columns, channel borders, overlapping flames, rod, Selina's key and each phase of the blue Wall of Lights. They compare the new inhabitants against other characters with the same bodies and check every populated pose for the 13 encounter shapes.

The Isle of Crypts checks cover all ten encounter shapes, including the dragon's eye and spell, and verify that the mummy's eye slit stays open in five poses. They check the slab edges, wall and ice panel silhouettes, live highlights on the mechanisms and weapons, the nest and egg counts, and the shared location of Magebane and an egg.

The Maze checks verify the 336 positions along the room boundaries, the 139 room triggers using function 0x6ca, the seven transport triggers and the overlapping platforms. They check both portcullis panels, the helmets and weapons on the starting map, all 29 serpent arrow frames, the panel's orange cycle and every populated pose of the nine encounter shapes. The scripted suit of armour and dark monk are checked separately.

The lair tests check four stair links and nearby return triggers, the eight fitted carpet pieces and stone edging, every populated pose of the nine encounter shapes, all 32 Aram-Dol poses, all four pressure plate states and all five axe frames. They also check the live colours of the axe, gauntlets, armour and cat statue. The headless capture logged seven type-zero trigger warnings. The original starting map has no such trigger inside the 18 regions above. The separate launch of the installed executable reached gameplay without those warnings. The artwork pack leaves map data and scripts untouched.

The Fiend's Domain checks cover both cave landings and return links, the Ring of Reagents, the whistle, the laboratory lights, four missile types and the saw, field, statue and keg triggers. They verify the original slot and blade outlines at each source pixel centre. The indexed and full-colour copper statues must match the resting suit frames byte for byte. The capture run logged seven type-zero trigger warnings. There are no type-zero records in the surveyed areas of the starting map. A separate headless launch of the installed executable reached gameplay without those warnings.

The Abandoned Outpost checks cover seven stair links, the three wells and their four frames, the rope, the shields, all surveyed container contents and every populated pose for nine encounter shapes. They match the five pressure plates to their triggers and check the four missile launchers. The tests compare the gate and both map outlines at each source pixel centre, verify the belt's cycling highlights and check the gold edges and transparent areas of the force walls. Each of the two capture runs logged one type-zero trigger warning. The starting map has no such record in the 32 surveyed regions. The installed executable reached gameplay in a separate headless run without that warning.

The Serpent's Fang checks verify twelve stair links, six drawbridge sections, the cask, the hollow tree, the contents of the surveyed containers, all four orb triggers and the location of the Silver Seed above its pedestal. They check the ten dialogue portraits, the outlines and live colours of the relics, and the silhouettes of all 152 new poses. The first capture logged eight type-zero trigger warnings. The starting map has no type-zero trigger inside the 34 regions above. The second capture and the separate headless launch of the installed executable reached gameplay without those warnings.

The island checks cover the return link, pickup trigger, four gate sections, nested inventory, actor silhouettes, machine, engine, nest and phoenix frames. They match the Jawbone and each tooth to its complete source mask in both the indexed and colour images. A native test opened the inventory with 0, 1, 3, 9 and 18 teeth and checked every filled socket through the original hit test. The capture logged one type-zero trigger warning. The only type-zero record in the four map superchunks containing these regions was at (2275, 1427), outside the survey. The separate headless launch reached gameplay without the warning. These checks do not play through the quest.

The Highway checks match all 24 doors to their triggers, verify the six shared door conditions in function `0x8c9`, check the gate sections and markers at both ends of each route and compare every overlapping colour sample in the two gate orientations. They check all six encounter shapes and the populated door, barrier, lamp and scale frames. A separate native test placed the party at each Highway gate and invoked the original travel function `0x7e0` in both directions. All 18 landings and returns matched the table. The test bypasses tooth collection and progression through the doors. The captures and travel run each logged five type-zero trigger warnings. The original map has one such record inside these survey regions, at (2748, 1148) near Monk Isle. The installed executable reached gameplay separately without those warnings.

The Sunrise Isle checks verify the glass serpents and scales, the six shrine triggers, the four crossing markers, the ice wall, both chamber teleporters in each direction, the serpent slots and the two rows of wall panels. They compare each live colour at the source pixel centres and check every transparent sample of the wall's transform cells. The native capture probe stepped through the wall and statue frames in place using isolated game data. One long run of the probe stopped during the map sweep. Both smaller batches completed, including the same location. The installed game reached gameplay in a separate headless launch. The captures do not play through the puzzles or the ending.

The Emotion checks cover the gate marker, four channel triggers, 27 path markers, roof panels, altar furnishings, stone placements and all populated poses of the five encounter shapes. They check the original colour slots on the stones and the Eye, including isolated pixels on the rim. An isolated native probe placed each stone at its channel and invoked the original trigger function `0x763`. Each stone disappeared and the four flags accumulated in sequence. The probe also displayed both wall states and all six serpent poses in place. It logged one type-zero trigger warning. The surveyed area contains no type-zero trigger. The installed game reached gameplay in a separate headless launch without that warning. The probe bypassed stone collection and the rest of the quest.

The Logic checks cover the platform colours and triggers, the return pad, tablets, six stone positions, basin, spout, automaton portraits, encounter poses, field transparency and the joins between the four prison sections. An isolated probe invoked the original platform function `0x71c` in red, yellow, blue, red, white order and recorded the landing at (2743, 148, 0). Placing the four runes in B, C, O, W order let `0x71a` change the door from frame 14 to 12. Function `0x71b` left the field intact at first and removed it after the westernmost stone moved onto the centre stone. These staged checks bypassed the journey and the automaton investigation. The capture logged seven type-zero trigger warnings. The original map contains no such trigger in the surveyed regions. A separate headless launch of the installed game reached gameplay without those warnings.

The Discipline checks cover the two sockets, inserts, bridge, platforms, spout, basin, crypts, keys, stair destinations, acid triggers and guard barrier transparency. An isolated Exult probe fired all eight stair triggers directly and verified each landing. After staging both pieces, the probe recorded the original left socket function `0x711` creating bridge frame `160_8` at (1796, 632, 0). It then selected frames 8 through 11 for comparison. The acid function `0x710` lowered health from 16 to 11 and set flag `0x226`. These tests bypassed normal travel and did not exercise Petra's body transfer or the full quest. The capture logged 35 type-zero trigger warnings. The starting map contains no type-zero triggers in the surveyed regions. A separate headless launch of the installed game reached gameplay without those warnings.

The Ethicality checks cover both stair destinations, the gate approach, alcoves, meditation mat, trial triggers, chest contents, scrolls and cycling lamp inks. An isolated probe fired the two stair triggers directly and landed at (2604, 967, 0) and (2280, 828, 0). With flag `0x21b` clear, function `0x6b0` kept basin frame 6 and spout frame 3. Setting the flag and invoking it again changed the frames to 0 and 1. Function `0x6a5` created 69 fire fields. The probe placed one of each of the seven treasure types on the gold pedestal. Function `0x6a7` moved all seven to the Educator's room. These staged checks bypassed the dialogue, timed rescue, passage traversal and final confrontation. The main capture logged seven type-zero trigger warnings and the additional close-ups logged two. The surveyed regions have no such triggers in the original map. A separate headless launch of the installed game reached gameplay without those warnings.

The Enthusiasm checks cover the rotated gate, four flights of stairs, railings, chest contents, traps, library book quality 213, relics, floor tiles and prism transparency. An isolated Exult probe called gate function `0x7e0` on the Highway at (2728, 568, 1), arrived at (2344, 311, 1) and returned to the hub at (2808, 504, 1). Near the well, function `0x269` filled a staged bucket with water of quality 11. A double click on a clear soul prism invoked `0x1bd` with that bucket as the target. The bucket emptied and the prism changed from frame 1 to frame 3. These checks used the original game scripts. They did not include a continuous maze traversal or the later capture of a Bane. The final capture and a separate headless launch of the installed game logged no invalid trigger warnings.

The Tolerance checks cover the two keys, six cell locks, winch room lock, stairs, gallery, chest contents, active bridge shapes and frame transparency. An isolated Exult probe called the original gate function on the Highway at (2760, 600, 1), arrived at (1575, 501, 1) and returned to the hub at (2808, 504, 1). Firing the two stair triggers landed at (1400, 472, 0) and (1530, 498, 0). With the party by the winch, the probe invoked function `0x3b6` with the internal execution event and advanced the scheduled script. The winch turned through frames 0, 1 and 2. The raised bridge (shape 515) at (1551, 514) changed to the lowered bridge (shape 870) at (1551, 521). Both kept quality 181. The six Web frames were selected directly. The probes did not play through Serpent Bond, key retrieval, the prisoner conversations or Mortegro's rescue. The installed game also reached gameplay in a separate headless launch.

For the Great Earth Serpent pass, an isolated Exult run used the Highway gate at (2808, 423, 1), arrived at (1679, 271, 6) and returned to (2808, 504, 1). The four chamber pads led to (1709, 135, 7), (1635, 119, 1), (1635, 134, 7) and (1708, 114, 1). Calling the original encounter function `0x733` with the proximity event at (1671, 70) spawned eight ice creatures in two ranks at y = 58 and 90. All four full-screen portraits loaded HD detail. The pack tests check the centers of the live palette cells and every transform in the spectral portrait. The installed executable reached gameplay with zero skipped frames in a separate headless launch. The offering and apparition views use selected object states and portrait calls. The checks do not complete the final quest.

The White Dragon tests check all 82 populated poses, both live outline colors, floor and carpet joins, eight raised floor placements, three trophies, three thrones, the staff and all 17 encounter shapes. In an isolated game, Exult used the Highway gate at (2904, 537, 1), arrived at (1712, 1176, 1) and returned to the hub at (2808, 504, 1). The stair triggers at (1766, 1361, 0) and (2485, 33, 4) led to (2489, 34, 0) and (1763, 1361, 0). The east coast link at (1949, 1470, 1) was checked from map data only. NPCs 262, 263 and 264 all resolved to HD detail in the lower hall. The installed executable reached gameplay with zero skipped frames in a separate headless profile. These checks do not play through the Bane confrontation or the companions' restoration.

The Shamino's Castle checks cover the chart's transparency, all 22 ghost poses, all 16 barrier frames, the henchmen, the four apparition triggers and the 15 encounter shapes. In isolated Exult runs, the well stair at (1841, 961, 0) led to (3015, 81, 0) and the return stair at (3016, 86, 3) led to (1840, 965, 0). The southern stair at (1846, 1111, 0) led to (3037, 231, 0) and the return stair at (3030, 232, 5) led to (1844, 1111, 0). Invoking the outer winch's internal event and advancing the queued scripts raised the gate from lift 0 to 4 and lowered it back to 0. This bypassed the walk to the winch. The probes logged type-zero egg warnings. The source data contains such markers near the southern stairs, including (3054, 220). The installed executable reached gameplay with zero skipped frames in an isolated profile. These checks do not play through Beatrix's story.

The Furnace tests check all 58 bridge pieces, the five guard triggers, the two gates, the original alpha masks of the six portal frames and five hammer frames, and coverage for the residents, test figures and encounter shapes. Exult ran the Highway pad at (2744, 471, 1), reached (2902, 1636, 1) and returned to (2808, 504, 1). The isolated probes activated the 13 stair and passage triggers listed below. The adjacent marker at (2612, 167, 5) has a zero destination and was checked in the data only.

| Trigger (x, y, lift) | Arrival (x, y, lift) |
| --- | --- |
| 87, 1831, 1 | 1315, 2454, 0 |
| 1325, 2455, 1 | 102, 1826, 0 |
| 1494, 2391, 0 | 2221, 2167, 0 |
| 1724, 2578, 0 | 2619, 166, 0 |
| 1909, 2434, 0 | 2885, 1575, 0 |
| 1910, 2407, 0 | 2583, 98, 0 |
| 1997, 2597, 1 | 834, 2407, 0 |
| 2218, 2167, 1 | 1490, 2391, 0 |
| 2579, 98, 3 | 1905, 2407, 0 |
| 2589, 98, 0 | 2896, 1818, 0 |
| 2613, 167, 4 | 1720, 2578, 0 |
| 2883, 1591, 7 | 1906, 2437, 0 |
| 2891, 1818, 4 | 2585, 98, 0 |

Invoking the internal winch event at (1890, 2674) and stepping its scripts raised both portcullises at (1888, 2678) and (1888, 2684) from lift 0 to 4 and lowered them together. This bypassed walking to the mechanism. The capture probes logged type-zero egg warnings while loading the map. The installed executable reached gameplay with all 19,863 frames loaded. These checks do not complete the Test of Purity or play through the conversations.

The Great Northern Forest tests check the resident poses, both Hound masks, plant cycles, silverleaf frames, cabin and lodge details, nested items, stair assemblies, gate and encounter coverage. In isolated Exult runs, the pad at (2904, 537, 1) reached the forest gate at (1712, 1176, 1) and returned to (2808, 504, 1). The stone stair at (1655, 1083, 0) led to (2184, 104, 0), and the wooden stair at (2184, 99, 5) returned to (1656, 1079, 0). Both the clean build and installed pack passed. The installed executable reached gameplay with all 20,051 frames and zero skipped. Isolated captures logged a type-zero egg warning. The headless runs reported no fullscreen modes and a missing digital sound effects file with audio disabled. These checks do not cover the full conversations, Hound summoning or tracking quests.

The Western Forest tests check the 69 forest drawings, both sextant records, the 109 nested objects, 13 encounter shapes, the ship, standing stones, statue, instruments and six stair records. For each mushroom, the tests check the original palette index at every sample of a cycling spot and the positions of transparent cells. Both the clean build and the installed pack passed. An isolated Exult run activated each trigger and checked the party's arrival.

| Stair | Trigger (x, y, lift) | Arrival (x, y, lift) |
| --- | --- | --- |
| Eastern stair | 843, 1399, 0 | 650, 1111, 0 |
| Mountain landing | 645, 1112, 5 | 838, 1399, 0 |
| Hillside stair | 682, 1592, 0 | 457, 1687, 0 |
| Upper landing | 452, 1687, 5 | 678, 1592, 0 |
| Hollow tree crossing | 600, 1831, 0 | 517, 2038, 0 |
| Lower tree landing | 523, 2038, 5 | 603, 1830, 0 |

The installed executable reached gameplay with 20,051 frames and zero skipped. The capture runs logged a type-zero egg warning. The original game data contains a type-zero egg at (751, 1186). The headless profile reported no fullscreen modes and a missing digital sound effects file with audio disabled. The checks cover the initial layout and stair destinations. They do not exercise combat or the full quests.

The ice color tests compare the average daylight colors of the same source shades across floes, snow, slopes and cliffs. They also check that adjoining mountain panels blend at their edges, that live sea glints retain their palette indices and that no unrelated tinted frame uses an ice slot. The cliff tests check that a slope reused at an open edge stays transparent there. They also reconstruct the two diagonal joins in the dragon family view at (685, 145) and verify full HD coverage of all 26 gaps. The [native tests](../imagewin/tests/test_hd.cc) compare clipped and cached paints across the world boundary, check that a second placement changes the relief and verify that empty pixels and live palette indices survive. In Exult, compare the summit from (706, 185) and (707, 186) at lift cutoff 10. The overlapping ice should match after a shift of 32 HD pixels on each axis.

The Ice Dragon Caves tests check every stored pose of the nine encounter shapes, the hatchlings' eye positions, the body beside the trap, the hoard, the 50 nested items, the outlines of all 99 scenery frames and the water indices along the ice. In a separate Exult profile the party activated all six crossing triggers. Coordinates below include lift.

| Passage | Trigger | Arrival |
| --- | --- | --- |
| High landing | 838, 165, 0 | 939, 198, 0 |
| Eastern landing | 969, 168, 4 | 933, 198, 0 |
| Eastern passage | 995, 230, 0 | 995, 294, 0 |
| Western passage | 797, 262, 0 | 861, 294, 0 |
| Central crossing | 940, 262, 0 | 801, 230, 0 |
| Southern passage | 930, 294, 0 | 850, 198, 0 |

The clean build and installed pack passed the color checks. The 528 file differences in that comparison affected only PNG preview palettes and their checksums. The cliff pass rebuilt the affected drawings and passed the full installed pack tests. The installed executable reached gameplay with 20,068 frames and none skipped. Of the 155 comparison pairs, 111 HD images changed and all Classic images stayed identical.

The capture runs logged a type-zero egg warning. The headless runs reported no fullscreen modes and a missing digital sound effects file with audio disabled. These checks do not cover combat or completion of Neyobi's quest.

The waterfall and ruins tests survey nine areas. They check the 68 newly covered terrain positions, the four raised panels, the removable arch sections, the paired windows, the two reused walls and the retained cutaway masks. Both the installed pack and the separate build with the final bramble update passed. The 528 existing PNG preview palette differences leave the indexed pixels unchanged.

The isolated capture run checked all eight water phases. Moving from (547, 2977) to (548, 2978) at lift cutoff 10 shifted the view by 32 HD pixels on both axes. The overlapping waterfall matched exactly. The captures logged two type-zero trigger warnings. The installed executable reached gameplay separately with 20,145 frames, none skipped and no such warning. Headless runs reported no fullscreen modes and a missing digital sound effects file with audio disabled. These visual checks leave quest progression untested.

The artifact tests check 58 world drawings and six map overlays for the original silhouettes, live palette indices and coverage. The isolated Exult run used the map painters with and without the marker at party tile (478, 2483). The cross was centred at the same location in Classic and HD within one display pixel. All six Classic chart captures matched their baselines. The staged axe had 16 distinct throwing poses, and the combined axe and Dragonslayer display showed eight different palette steps. The capture logged four type-zero trigger warnings. The installed executable separately reached gameplay with 20,201 frames loaded, none skipped and no trigger warnings. Headless tests reported no fullscreen modes and a missing digital effects file with audio disabled. These checks do not exercise the quests to acquire the items.

The character tests check the populated human and monster classes, extended Avatar sets, body frames, connected silhouettes, overlapping turtle samples, sprite coverage and blank animation slots. The capture harness checked both personal appearances, mirrored poses, day and night colors, all six distinct swims and both cage frames. The two captures of the riders by the pier matched before and after the cage update. Each capture run logged one type-zero trigger warning. The portable executable separately reached gameplay with 20,776 frames loaded, none skipped and no trigger warning. The hidden sessions reported no fullscreen modes and missing digital effects with audio disabled. These were staged rendering checks. They did not play through the story events or steer the turtle.

The effects tests check every populated sprite, the 107 additional world frames, animated ink, transform masks, weather offsets and all 222 shared source pixels in the mature Silver Tree. All four palette steps produced different captures in both modes. The gold circles show eight distinct poses over 15 frames, matching the original forward and reverse sequence. The gallery checks covered 468 images and 19 playable sequences.

The portable executable reached gameplay with 21,066 frames loaded and none skipped. The isolated capture runs logged a type-zero trigger warning that did not appear in the portable gameplay check. Hidden sessions reported no fullscreen modes and missing digital sound effects with audio disabled. These checks used staged placements and separate saves. They did not run the full quest scripts or a complete weather cycle.

## Reuse rules

The builder checks the two game identities and daylight palettes. A candidate must match the original BG pack entry, dimensions, signed origin, encoding class, decoded pixel indices and translucency interpretation. The only normalized pixels are in the unused registration block beneath four wave animations. The original brush makes that block transparent. Reviewed remaps cover Batlin, two Avatar skins, prow carvings and specific architectural frames. For example, SI wall 256 matches BG wall 253 in its first three frames. SI floors 1014 and 1016 have a different translucency flag, so the builder renders them again from the SI archive.

Every SI record uses the SI frame's own fingerprint. Runtime headers use the `exult-si-` prefix for each archive. The `npcs.txt` manifest uses `exult-si-npc-4x-v1` and keys poses by NPC, shape and frame. This prevents old BG profiles and SI profiles from accepting each other's manifests. Live highlights on the ice use `rgb ground cycle` so palette rotation does not grant them the elevation of a solid object. Exult falls back to Classic for missing or mismatched records. Mods and the SI beta keep the standard renderer.
