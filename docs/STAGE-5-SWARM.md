# Stage 5 — movement and swarm preview

**Updated:** see [Full horde and retro presentation](HORDE-PRESENTATION.md) for current H/J controls, batching and 200-enemy verification. The following is the earlier preview checkpoint.
Opt-in prototype, not release: press H to toggle the enemy swarm in sealed Eldergrove; C switches camera. R resets; gate progression clears the preview. Existing map, camera and player locomotion remain intact. Enemies currently use the original native V3 instanced models with pose refinements; the new Blender GLBs are offline art-review assets, not the crowd render path.

| Enemy | Behaviour |
| --- | --- |
| Hollowling | Quick pursuit, weaving and a short attack |
| Barkbound | Slow heavy approach, long slam wind-up |
| Thornstalker | Ranged spacing, strafe and aimed shot cue |
| Ruinboar | Telegraph, committed charge and recovery |
| Blightwisp | Floating orbit and rally cue |
| Sporekeeper | Slow approach and area cloud cue |
| Duskfang | Fast flanking and two strike events |

Shared topology-aware local flow grid, terrain and obstacle checks, ray/line-of-attack guards, spatial hash separation, 200-actor cap, deterministic fixed-step simulation. Rendered attack cues are temporary debug visuals. No player damage, enemy HP, hit reactions, projectiles, status effects, Ironclad attacks, loot or progression integration yet. The local flow grid is not a full global pathfinder. Stress-test long traversal, stuck agents, spawn/despawn and heterogeneous crowds before promotion. Keep attack and movement states distinct and reuse simulation for eventual combat.

## Verification

- Production build and typecheck passed; existing bundle-size warning.
- 40 automated tests passed, including original movement/map/camera tests, all seven enemy behaviours, land and collider avoidance, wall routing and 200-agent bounded fixed-step simulation.
- This host measured median 0.70 ms / p95 2.60 ms per simulation update for 200 actors over 240 measured ticks. CPU simulation only, not FPS or rendering performance.
- Browser smoke check: real game loaded, H spawned 14 enemies, C switched view, player moved, H cleared and R reset. No browser console/page error assertions failed.
- Reproduce browser check: `node tools/ash/graphics-check.mjs /tmp/ash-graphics` with existing Chromium/Playwright; screenshots go to /tmp. Inspect before enabling by default.
- Open tasks: benchmark rendered 200-agent crowds on target hardware, complete production motion clips and compact cue visual design, validate full enemy AI and spawn pacing, implement Ironclad combat and connect enemy hits, health, recovery and death. No live deployment or merge.

![Browser capture of H-key preview](stage5-swarm-preview.jpg)
