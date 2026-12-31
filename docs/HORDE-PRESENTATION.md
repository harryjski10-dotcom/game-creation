# Stage 5 — full horde and retro presentation pass

Visual direction: original pixel-fantasy models and nearest-sampled art, not photorealism or a reproduction of another title. No change to map layout, player movement, camera settings, run balance or Blender review assets. No new dependency or paid service.

## Playtest controls in the review build

- H: start a real swarm (approximately 60 initial foes, space permitting); increases continuously to a cap of 200. Press H again to clear.
- J: explicit full-horde stress preview in the existing Foxglove Downs combat clearing (relocates player, does not change map or gate progress). All 200 seeded immediately. C switches the normal and close-up cameras, R resets and clears the preview. Gates continue to clear the swarm when progressing.
- Still **movement-only/attack-cue preview**. Ironclad attacks, damage, hit reactions, projectiles, deaths and enemy effects are not active. The player can become surrounded if standing still.

All seven distinct enemy behaviours remain; ordinary swarms now mix more small common enemies with less frequent specialists and large foes. Connected-grid spawning avoids disconnected locations, with offscreen recycling beyond 43 m during traversal and a hard 200 cap. Personal-space steering plus two capped, symmetric spatial-hash correction passes reduce crowd pile-up without per-actor pathfinding or rigid body physics. Interpolation applies to position and yaw, floor elevation follows interpolated X/Z, and gait slows when travel is blocked. Dense attacks still need tuned reservation/visibility rules before the combat milestone.

## Render approach

The native V3 procedural geometry is still the live art; the seven previously exported GLBs are review/authoring assets. Shared per-kind articulated pieces are batched via Babylon thin instances (fixed-capacity transforms, reused matrices, frustum/distance rejection, reuse on reset). The same pose function is used by the native rig and batched crowd. A limited native rig fallback remains for environments lacking instancing; it has reduced material and cue detail. This avoids creating a thousand separate animated scene meshes. Only the twelve closest active attacks display temporary, thinner cues; this is debug presentation, not a final damage-warning system.

## Applying cinematic graphics to pixel art

| Technique | Current implementation / next step |
|---|---|
| Detailed geometry | Keep approved silhouettes; correct normals after reshape, remove collapsed triangles and fix winding for one-sided surfaces. Future higher-detail armor, architecture and foliage only where gameplay view benefits. |
| Texture/material response | Original 4-tile nearest-sampled material atlas with chipped metal, grain, cloth and organic flecks. Material-specific specular/gloss response keeps hard armor and soft surfaces distinct. This is **not full PBR**. Future physically based albedo/normal/roughness/metallic maps with restrained lighting, validated against the existing scene. |
| Soft shadows and depth | Batched slope-following enemy contact patches plus softer existing baked environment shadows. No 200 shadow-casting rigs. Preserve player shadow. |
| Scattered detail | Retain original flower, grass, stone and structure geometry, add subtle material-scale road/soil texture variation; no extra collision objects. |
| Atmospheric lighting / cinematic grade | Cooler haze, restrained warm highlights, subtle cool shadows and gentler edge ink. Preserve Classic/Retro/Smooth modes and current pixel buffer sizing. |
| Reflections / bloom / beams | Existing animated river retained. Plan selective water and metal reflections, emissive magical highlights and inexpensive fog/shaft approximations after combat performance budget is known. Do not force wet asphalt, heavy planar reflections, full-screen fog or bloom everywhere. |
| Particles / depth of field / sound | Weather and magic particles within measured caps; optional menu/cinematic DOF only (not blurring enemy silhouettes during combat). Purpose-built original sound later alongside actual attack event timing. |

The purpose is to improve real pixels/geometry/lighting, not postprocess a screenshot into a photo or substitute an AI video for interactive gameplay.

## QA

- Actual game browser review: H loaded and reached 98 enemies in South Bank; J loaded an actual 200-actor horde in Foxglove Downs; camera switch, movement, clear and reset completed with no browser page/console errors from the checks.
- 42 automated tests passed (including connected full spawn, offscreen recycling, bounds/collision, distinct enemy behaviour, original movement/map/camera and atlas mesh validation). Production build/typecheck passed. Existing bundle warning and test-server port warning remain.
- 200-agent CPU simulation measured median 1.62 ms / p95 2.86 ms on this host across 240 ticks during tests. Increased work from separation correction; not rendering FPS.
- Reproduce with prepared Node, Chromium and Playwright: `ASH_CHROMIUM=/absolute/existing/chromium node tools/ash/graphics-check.mjs /tmp/ash-graphics`. Run `ASH_CHROMIUM=/absolute/existing/chromium node tools/ash/horde-check.mjs /tmp/horde` for a repeatable 200-body visual fixture with identical roster cycle, seed, viewport and camera. Fixture runs real map and camera/render path at controlled fixed pose, not a fabricated screenshot or real-time combat benchmark. It reports projected actor centres (not guaranteed unoccluded), submitted actors, active mesh count, JS submit intervals and requestAnimationFrame intervals. Compare only matched graphics configuration/hardware.
- Software Chromium SwiftShader at 960×540 display, Classic 768×432 internal buffer; first baseline 200 actors, 176 centres in view, 1,002 active meshes and 1,675 total scene meshes. Baseline 24 samples median RAF interval 468.6 ms, p95 569.6 ms, JS median submission 10.3 ms. See final measurement below. This CPU software renderer cannot establish FPS on the user's hardware. Do not claim a 60 FPS release readiness target has passed. Changes in exact movement and visuals mean this is a representative before/after, not an isolated benchmark.

### Final 200-body fixture measurement

| Metric | Before | After |
|---|---:|---:|
| Simulated enemies | 200 | 200 |
| Actor centres projected inside viewport | 176 | 176 |
| Actors submitted by horde renderer | not recorded | 187 |
| Active scene meshes | 1,002 | 166 |
| Total scene meshes | 1,675 | 532 |
| Median RAF interval | 468.6 ms | 340.6 ms |
| p95 RAF interval | 569.6 ms | 443.1 ms |
| Median JS submit | 10.3 ms | 4.4 ms |

Active meshes down 83.4%; representative median software frame interval down 27.3%. One 24-frame run per configuration, not a guarantee. Browser reports WebGL2 ANGLE SwiftShader (Chromium 158.0.8127.0); error assertions passed. Hardware GPU benchmark and full combat effects still outstanding.

![Actual in-game full 200-horde preview](horde-200.jpg)

![Close-up camera with the same crowd](horde-close.jpg)

**Subsequent graphics review:** [Stage 5 graphics overhaul](STAGE-5-GRAPHICS.md) supersedes the material and atmosphere descriptions above; this document preserves the earlier horde baseline.
