# Stage 4 · Eldergrove

![South bank in Classic mode](docs/eldergrove.png)

From South Bank, head north across the central bridge to find the ruined chapel. Continue north to the gate or explore the east and west roads for alternative crossings. Use Shift to sprint and R to return to the crossroads.

The valley within the 300 × 300 metre terrain grid uses seed 7341. FastNoise Lite 1.1.1 (MIT) generates the base elevations. Project code creates the map layout, cliff rim, modular masonry, wildflowers, grass, trees, trail textures, baked shade and river. No external game art is included.

Classic uses 432 vertical pixels and a cooler, darker palette. The tallest walkable ridge is about 12 metres above the crossings. Oaks have branching trunks and layered crowns, while pines have tapered boughs. Six additional chest markers sit away from the crossroads.

![Chapel approach](docs/chapel.png)

The controller samples the same triangles as the rendered land. Bridge decks replace the bed height over crossings. Elsewhere the river blocks movement. The renderer keeps up to 25 adjacent 20 metre chunks and fades tall props in the camera line. Collision candidates are selected by proximity and include one-metre river segments.

Three bridges, a chapel, a northern gate, 18 chests, four shrines, two stalls, three fountains, two forge sites and two reserved combat clearings mark locations. Reward, shop, encounter and gate interactions are deferred. The river uses a procedural current shader with bank ripples and bridge shade. The ruins, hillside rocks and trunks use approximate box collision. Some foliage can overlap. Navigation tests cover the fixed seed and sample routes on a one metre grid. Crowd navigation and device performance still need testing.

The automated suite includes terrain repeatability, bridge traversal, water blocking, path reachability and headless scene checks. Chromium captures use Classic at 1080 × 720. The desktop keyboard setup remains unchanged.

## Valley layout

![Whole valley](docs/Valley-preview.jpg)
![Overhead map](docs/Ridges-preview.jpg)

The aerial captures use the same seed with all chunks visible, fog disabled, a high-resolution orthographic camera and no HUD. Normal gameplay uses the elevated follow camera.

The Blackwater has three staggered crossings. Branching paths lead through dense oak and pine groves and past Stag Meadow and Foxglove Downs. Look for Moonstone Circle, Hollow of the Cairns and Twin Beacons off the main paths. Each has a chest marker. Location names appear as you approach. No loot or discovery progress is saved yet.

The visible perimeter follows an irregular radial curve with layered rock peaks. The corners of the simulation grid are outside the playable boundary. Tests check for reachable landmark approaches, perimeter leaks, the three bridge decks and water coverage. Full-map screenshots are for review only.

### North Gate and arena preview

The aerial images above predate this pass. The western woodland road and main north road converge at a permanent stone court between two towers. The southern roads finish at a lodge and a mill. The arch lies underground until the encounter unlocks. The intended trigger is wave progression plus Essence. Only victory over the Hollow King should raise the exit inside the 70 m arena.

From South Bank press G to visit the court, then G to simulate unlocking it. Walk forward through the amber arch with W. In the arena press G to preview victory and walk through the turquoise exit. R resets the preview. Waves, Essence, the boss encounter and travel to the next realm remain future work.

![Sealed court](docs/sealed.png)
![Raised North Gate](docs/entrance.png)
![Arena exit](docs/exit.png)

### Southern road landmarks

From South Bank follow the road south past the fork to the terracotta roof of Ranger Lodge. For Windfall Mill, head southwest towards the fork near (-54, -72) and take the spur towards (-51, -112). The slate mill has turning cloth sails. Both exteriors use original batched geometry, shared materials and a camera fade. They remain scenery. Their interiors are not playable.

![Mill and lodge from elevated inspection cameras](docs/settlements.jpg)

The heightfield now checks a 0.28 m upward step at each fixed tick. Walk, sprint and dash cannot climb the three-metre synthetic ledge. A jump can clear the one-metre test ledge. A general continuous slope limit is still separate.
