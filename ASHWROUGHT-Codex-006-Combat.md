# Stage 6 — Ironclad combat playtest

Open Eldergrove in a desktop browser with WebGL and select **Start survival**. The first group has 18 enemies. The population target increases with survival time up to 200. H toggles survival at your current position and J starts a fresh 200-enemy stress test in Foxglove Downs. R returns to free exploration. A defeat gives a choice of retrying normal survival or exploring. Runs are temporary.

Move with WASD or arrows. Shift sprints, Space jumps, E dodges and C changes the camera. The sword automatically selects nearby enemies. Hold F or left click to practise without a target. Q or the Shieldquake button triggers a defensive shockwave. G remains the separate gate preview control.

## Playtest values

Ironclad starts at 160 HP. The Bastion Blade hits up to six targets in a forward arc for 32 damage. Frontal protection is automatic. Three blocks charge a stronger 45-damage sweep. The charge lasts until a hit connects. Shieldquake deals 48 damage, interrupts and pushes nearby opponents, and removes nearby projectiles. It has a five-second cooldown. These are provisional values.

| Enemy | Combat behaviour |
|---|---|
| Hollowling | Short directional cut |
| Barkbound | Area slam |
| Thornstalker | Aimed thorn projectile |
| Ruinboar | Locked charge with one contact per rush |
| Blightwisp | Temporary damage boost for nearby allies |
| Sporekeeper | Lingering violet hazard |
| Duskfang | Two strike opportunities during a lunge |

Eight opponents can prepare or attack at once. Projectile, hazard, impact and floating number counts are limited. Damage, targeting and movement use the existing fixed timestep. Geometry and collisions are shared with the prior map. The new effects and rig poses are original and use the existing dependencies.

## Checks and scope

Run npm run typecheck, npm test and npm run build. With a prepared WebGL Chromium and Playwright in the development lab, use node tools/ash/combat-check.mjs after building. The script exercises practice, survival, camera, horde combat, defeat and restart.

The production build and 58 automated tests passed. The scene test covers full-horde combat through defeat and a fresh survival run. The 200-agent simulation test measured 1.50 ms median and 2.95 ms p95 for movement alone on the test host. The first WebGL browser run reached the defeat screen in the full horde. The later preview browser lacked WebGL, so the final HUD and charge adjustments still need a visual check on player hardware. Existing large bundle and Vite test port warnings remain. Hardware FPS is unverified.

The playtest is for combat balance and readability. XP, persistent mastery, loot, bosses and the audio pass are later milestones. The review branch is separate from main.
