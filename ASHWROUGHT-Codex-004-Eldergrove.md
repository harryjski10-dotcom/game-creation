# Stage 4 · Eldergrove

![South bank in Classic mode](docs/eldergrove.png)

From the crossroads, head north across the central bridge to find the ruined chapel. Continue north to the gate or explore the east and west roads for alternative crossings. Use Shift to sprint and R to return to the crossroads.

The 300 × 300 metre realm uses seed 7341. FastNoise Lite 1.1.1 (MIT) generates the base elevations. Project code creates the map layout, cliff rim, modular masonry, wildflowers, grass, trees, trail textures, baked shade and river. No external game art is included.

The controller samples the same triangles as the rendered land. Bridge decks replace the bed height over crossings. Elsewhere the river blocks movement. The renderer keeps up to 25 adjacent 20 metre chunks and fades tall props in the camera line. Collision candidates are selected by proximity and include long water barriers.

Three bridges, a chapel, a northern gate, 12 chests, three shrines and two stalls mark locations. Reward, shop, encounter and gate interactions are deferred. The water is static. The ruins, hillside rocks and trunks use approximate box collision. Some foliage can overlap. Navigation tests cover the fixed seed and sample routes on a one metre grid. Crowd navigation and device performance still need testing.

The automated suite includes terrain repeatability, bridge traversal, water blocking, path reachability and headless scene checks. Chromium captures use Classic at 1080 × 720. The desktop keyboard setup remains unchanged.
