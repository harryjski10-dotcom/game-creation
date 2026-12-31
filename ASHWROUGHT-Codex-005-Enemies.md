# Eldergrove · enemy model review

![Seven enemy rigs with Ironclad at the same scale in the lower strip](docs/enemy-models.jpg)

Seven original procedural meshes and a shared generated texture. No downloaded assets, plugins or new packages. Babylon instances share geometry by type and scene. Dispose the instance root on removal. Source meshes live until scene disposal.

In the existing remote lab run `npm run typecheck`, `npm test`, `npm run build`, then `node tools/ash/render-lineup.mjs` from the project root with Playwright and Chromium available. ASH_CHROMIUM can select an existing browser executable. Set ASH_FRAMES to an existing empty temporary folder for 75 JPEG frames at 15 fps. The portraits follow each actor for pose review. The lower strip alone compares sizes.

Use EnemyMotion.tick at 60 Hz with target X/Z and the blocked flag supplied by the world. Yaw faces +Z at zero. Feed walk, wind and strike to the rig pose with time in seconds. Movement prototypes emit attack cues only.

| Actor | Behaviour | Planned effect |
|---|---|---|
| Hollowling | weaving approach | short knife cut |
| Barkbound | slow stride and raised fists | radial slam |
| Thornstalker | retreat and strafe | thorn projectile |
| Ruinboar | locked rush with wall recovery | swept tusk hit |
| Blightwisp | hover and orbit | strengthen allies |
| Sporekeeper | waddle and compress | lingering poison |
| Duskfang | flank and lunge | two blade hits |

Before gameplay integration, add world collision, target selection, pooling, attack volumes, effect lifetimes, damage and swarm load tests. No bosses or live map changes in this review.
