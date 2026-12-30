# ASHWROUGHT development toolkit

Stage 4 baseline b874677. Read the master specification, root instructions and current task. See [candidate register](CANDIDATES.md). No plugin or provider setup is assumed. These scripts require a prepared Node 24 workspace with the project lockfile dependencies. They do not install anything.

## Run from repository root

```sh
npm run typecheck
npm test
npm run build
node tools/ash/probe.mjs
node tools/ash/check.mjs --lab-only
node tools/ash/check.mjs
```

The last two require a host with resolvable Playwright and a compatible Chromium. Check with node -p "require.resolve('playwright')". If the host already supplies a separate trusted executable, set ASH_CHROMIUM to its absolute path. A temporary executable path from an old session may disappear. Report missing tools as blocked. Do not auto-download. No browser package is bundled with the game.

The check builds a temporary two-entry fixture, opens a loopback Vite preview, blocks external page requests, records browser errors and removes its temporary site. npm run build remains the single-entry Pages artifact. No secrets or live project directory should be served. The diagnostic build has different chunk boundaries, so repeat a normal production preview before release.

## Visual feedback

1. Run the lab and retain its printed evidence directory. Inspect idle.png, jump.png, land.png and repeat.png. Look for clipped plumes, foot contact, unstable highlights, missing UVs and silhouettes lost behind magic. Fixed poses use ticks 0, 22 and 82 at 60 Hz. The real rig runs in place. This is a fixture, not game art.
2. Change one parameter in tools/ash/lab.js. Rerun with ASH_BASELINE=/absolute/path/to/idle.png node tools/ash/check.mjs --lab-only. Use matching browsers and graphics settings. A changed pixel exceeds 12 in at least one RGB channel. A replay must change fewer than 520 pixels. Motion must change more than 1,000. Cross-run counts are informational. Review changes before approving a baseline.
3. Full check covers South Bank, both gate previews, completion and reset. Inspect bank through reset images for obstructions. report.json contains browser version, mesh and active-triangle diagnostics, errors and 40 post-warmup animation-frame intervals at 960×540. These are presentation intervals, not GPU times. Compare three runs on matching hardware. Record GPU, renderer, browser, mode, seed and enemy count. Compare median and p95 against a 16.7 ms frame target. Test 200 enemies only when a real crowd exists. No WebGPU or hardware parity claim.

## Build and validate original art

Generate modular arches, walls and trees with Babylon builders or indexed VertexData. Use one metre units, a ground pivot, separate collision boxes, flat colour ramps and nearest-sampled texture atlases. For articulated creatures, name joints, separate limbs and test idle, jump and contact poses. Keep a source and licence record for each asset. Replace only the lab specimen while exploring. Build from proportions, inspect front, side and gameplay-scale views, then refine silhouettes. Never execute downloaded skill scripts by default.

The lab exports seal.json with positions, indices, normals and UVs. Run `node tools/ash/import.mjs /absolute/path/to/seal.json` for a headless import check. Parse trusted JSON, run checkMesh from mesh.mjs, assign these fields to a Babylon VertexData (rename uv to uvs), and call applyToMesh on a new Mesh. Recreate materials separately. Check counts, bounds, seams, winding, scale, collisions and camera clearance. The preflight catches invalid attributes, indices and zero area, not rig or UV quality. It is not a GLB exporter. For future GLB, first approve matching Babylon loaders and offline Khronos validation. Reject untrusted external URIs, validate in isolation, check skeleton and clip names, compare size and rendering before compression. Keep original sources. Serve assets with Vite relative URLs.

## Simulation and effects

Use tests/movement.test.mjs for blocking, landing, jumps, profiles and dash. probe.mjs isolates a ramp and vertical discontinuity. The settlement pass blocks the 3 m rise using a 0.28 m grounded step allowance per fixed tick. This is a discontinuity guard. A continuous slope-angle limit is still a separate design decision. Test diagonal approach, high-speed dash, downward snap, ledges, bridge undersides and knockback at fixed ticks. Crouch and slide need explicit intent, clearance and transitions. No second physics engine.

Use the lab's procedural ring and ShaderMaterial as a starting point for runes. Keep phase deterministic. Compare effect off, normal and reduced motion, plus saturated combat when available. Use pooled CPU particles first, GPU only with capability checks and a fallback. Test trails and beams at the gameplay camera. Cap lights, transparency and distortion. Verify no shader errors or new resource growth after repeated disposal. Use Babylon animation groups for future clips and IK only where foot placement demands it.

For UI use the existing DOM, keyboard focus, visible contrast, reduced motion and responsive CSS. For audio prototype Babylon spatial emitters, surface-tagged step events, pooled voices and separate ambience, music and effects buses after user interaction. Use original or authorised assets. Neither is part of the current lab.

## Handoff and removal

Keep one short record of branch, aim, touched files, checks, measurements and blockers. No permanent third-party skill imports. Revert the toolkit commit to remove the lab. Temporary evidence can be discarded separately. No changes to the game or its dependency graph are required.

## First verification · 29 December 2026

![Idle, jump and grounded poses from Chromium](rig-review.jpg)

Typecheck, all 30 Node tests and production build passed. The final Chromium 158.0.8127.0 run reached every preview stop with no recorded browser errors. The 578-triangle seal round-tripped with 289 vertices. The repeat idle capture differed by 0 pixels and the jump by 26,710. Reducing the original ring from 4,802 triangles changed 1,700 pixels versus its earlier baseline. This measures geometry and image differences, not a frame rate improvement. The cloud browser's 40 South Bank samples in Classic measured 100.1 ms median and 133.4 ms p95. This is slow, not a target desktop benchmark. GPU performance, WebGPU, browser diversity, audio, imported character animation and swarm scale remain unverified.


## Optional cloud authoring tools · settlement pass

These four pinned packages are isolated in tools/author. Run only in the development workspace. They are excluded from the runtime dependency tree. With the approved lockfile, restore with `npm ci --prefix tools/author --ignore-scripts --no-audit`. Run `npm test --prefix tools/author` to check them. No global Codex registration is required. Never start a live editor server or send project assets externally without further approval.

- Babylon 9.40.0 NGE, NME and NPE match the engine. Use check.mjs as the stdio client pattern. Use tools/list for schemas and work on local geometry, material or particle graphs. The smoke test creates and describes one empty graph per tool. Export and validate real graphs separately before gameplay integration.
- Sculta 0.6.0 produces a bevelled masonry block in a temporary directory. Reuse the local CLI for hard-surface studies. Confirm GLB dimensions, scale, materials and licence before importing. The buildings use the game's existing procedural renderer. The test GLB is not shipped.
- No API keys, subscription services or background daemons. To disable these checks omit the authoring step. Remove only the isolated tools/author/node_modules directory to reclaim space. Do not alter the game lockfile.

## Stage 5 character authoring and crowds

See [Character workflow](CHARACTER-WORKFLOW.md) for the approved remote Blender and isolated GLB toolchain. See [Stage 5 swarm preview](STAGE-5-SWARM.md) for the opt-in swarm prototype and checks. Neither the Blender toolchain nor GLB loader is a runtime requirement.

The [full horde and retro presentation pass](HORDE-PRESENTATION.md) adds a browser-only, repeatable 200-body fixture and production H/J review controls. Reuse the same preset, seed, heights and viewport before increasing graphics load.

## Graphics review baseline

See [Stage 5 Eldergrove graphics overhaul](STAGE-5-GRAPHICS.md) for material selection, visual budgets, actual browser checks and matched crowd-fixture measurements. Start Stage 6 VFX work from this baseline; preserve the adaptive crowd material and atmospheric caps.
