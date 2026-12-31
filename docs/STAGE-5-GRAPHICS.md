# Stage 5 — Eldergrove graphics overhaul (B/B/B)

Approved direction: moderately pixelated, detailed original fantasy assets; moody woodland with warm sunlight; restrained atmospheric effects so a large swarm stays readable. The map layout, colliders, seven enemy geometries, movement routines, camera and gate progression are unchanged. This is the last visual review pass in Stage 5, not the Stage 6 combat implementation.

## Rendering decisions

- Eight original pixel material tiles share albedo, normal and packed occlusion/roughness/metallic textures. Ironclad, scenery props and lower-density crowds use Babylon PBR with nearest sampling and distinct material response for steel, bark, cloth, stone, foliage, clay, brass and organic surfaces. A small procedural sky cubemap supplies approximate indirect illumination and reflection colour; this is not a photographic HDRI.
- Dense batched enemy groups switch at 96 actors to a matching cheaper material with texture, vertex colour and material-specific specular response, returning to PBR below 72. Geometry, posed thin instances and simulation stay the same. The fallback for devices lacking instancing remains less detailed.
- Terrain uses a stylised baked texture and colour variation, dirt paths, softened shaded areas and contact patches, rather than heavy displacement or full PBR everywhere. Existing trees receive additional leaf clusters. Soft baked shadows avoid hundreds of dynamic shadow casters.
- River uses a pixel-quantised depth gradient, analytic waves, animated highlights, Fresnel sky sheen and fog; no planar reflection render target. Light shafts, atmospheric motes and emissive halos use bounded depth-tested quads, not a full volumetric renderer or global bloom. Retro and reduced-motion modes suppress atmospheric motion; large crowds reduce atmospheric effects further.
- The pixel pass uses cooler shadows, warm highlights, subtler outlines and a slight vignette with the existing Classic/Retro pixel buffer sizes. Smooth keeps full resolution. No gameplay depth of field or heavy screen blur.
- Added a small gold player locator visible only when several enemies surround Ironclad, to help tracking the player. This is a review decision, not a change to the design or controls.
- No new dependency, external asset, paid API, local install or new combat feature. Original audio and full combat effects will be considered together with attack timing in Stage 6.

## Verification and budgets

Run `npm test`, `npm run build` and, using the prepared development browser and Playwright, `ASH_CHROMIUM=/absolute/existing/chromium node tools/ash/graphics-check.mjs /tmp/ash-graphics` after the build. The browser smoke test runs the actual production game, captures main and close cameras, cycles graphics modes, checks H/J and 200 enemies, exercises movement, reduced motion and reset, and reports browser errors. Use `tools/ash/horde-check.mjs` for matched repeatable fixed 200-actor render fixtures. Future Stage 6 effect changes should be checked against this density and preserve readable warning cues.

45 Node tests (including material maps, UV bounds, crowd hysteresis and visual caps) passed. Typecheck and production build passed. Existing Vite test server port and bundle size warnings remain.

| Matched 200-actor fixture | Prior Stage 5 | All-PBR experiment | Final adaptive version |
|---|---:|---:|---:|
| Median requestAnimationFrame interval (ms) | 340.6 | 589.3 | 336.0 |
| p95 requestAnimationFrame interval (ms) | 443.1 | 704.6 | 462.8 |
| Median JS submit (ms) | 4.4 | 5.8 | 6.0 |
| Active meshes | 166 | 167 | 167 |
| Actors | 200 | 200 | 200 |
| Projected actor centres in view | 176 | 176 | 176 |

Each is one 24-frame run on software WebGL2 (Chromium 158.0.8127.0 ANGLE SwiftShader), viewport 960×540, Classic 768×432 internal. Final run submitted 187 crowd actors and reported no browser errors. Adaptive median is approximately 43% lower than the all-PBR experiment, and broadly comparable to the pre-overhaul median, with modestly worse p95 and JS submission. This is not evidence of release FPS on a physical GPU. Hardware/browser diversity and actual combat-scale performance remain unverified. CPU simulation test independently measured median 1.94 ms / p95 3.51 ms per 200-agent simulation tick.

The new visual review is separate from [the earlier horde presentation baseline](HORDE-PRESENTATION.md). Stage 6 combat, actual damage, projectiles, feedback, deaths and balanced encounter timings remain outstanding. No merge or deployment during this review.

Production game browser smoke: PASS, 98 ordinary swarm actors observed and exactly 200 in full-horde preview. All eleven captures completed (main, close, Retro, Smooth, Classic, ordinary swarm, full horde, close horde, moving horde, reduced motion, reset). No recorded page or console errors. This confirms the modes and controls work in the tested browser, not that all accessibility or hardware targets are met.

![Classic, actual game](graphics-main.jpg)

![Close camera, actual game](graphics-close.jpg)

![200 enemies, actual game](graphics-horde.jpg)
