# ASHWROUGHT active development toolkit

Start at [handover](../HANDOVER.md), [index](../AI_MEMORY/INDEX.md), [active phase](../AI_MEMORY/Phase-14.md) and relevant source. Do not read the historical development logs or [candidate register](CANDIDATES.md) unless needed. Run from repository root in the prepared remote environment; no auto-install.

## Every verified checkpoint

```sh
node --test --test-concurrency=1 tests/*.test.mjs
npm run build
node tools/ash/check-entry.mjs
```

Use affected tests and optional standalone `npm run typecheck` while iterating; run full sequential regression and production build (which includes typecheck) once for the checkpoint. A build warning is not a fail or performance proof. Keep isolated diagnostics out of production. Use Node/Vite and the existing root lockfile.

## Current objective-specific tools

| Task | Command |
| --- | --- |
| Movement/collision and mesh preflight | `node tools/ash/probe.mjs` |
| Matched nine-mode/camera CPU scene and horde benchmark | `node tools/ash/phase13-bench.mjs` |
| 200-actor CPU phase split (streaming vs settled) | `node tools/ash/phase14-horde-profile.mjs` |
| Navigation-only ABBA parity and timing | `node tools/ash/phase14-nav-bench.mjs` |
| Offline geometry and texel evidence | `tools/ash/phase13-offline.mjs`, `phase13-offline.py`, `phase13-texels.mjs` |
| Isolated rig pose/mesh/FX checks | `node tools/ash/check.mjs` |
| Production all-mode visual lab/horde browser checks | `node tools/ash/graphics-check.mjs /tmp/ash-graphics` |
| Production combat and boss workshops | `node tools/ash/combat-check.mjs`, `node tools/ash/boss-check.mjs` |
| Isolated 200-actor render submission/presentation timing | `node tools/ash/horde-check.mjs` |
| Original character modelling, GLB validation | [Character workflow](CHARACTER-WORKFLOW.md) and `tools/character` |

Browser scripts require existing host Playwright and compatible Chromium; set `ASH_CHROMIUM` to its trusted path if necessary. A missing browser means live QA is blocked, not passed. The visual check covers current Retro/Smooth, Normal/Close/Tactical and 200-actor lab. Older H/J-only standalone swarm check and pre-campaign gate sequence were retired; no in-game labs removed. For rig lab, use `ASH_BASELINE=/absolute/path/to/idle.png` for a matched pixel comparison; sample fixed poses and check bounds/UVs/geometry, inspect full render.

## Boundaries and evidence
- Keep original terrain, models and material detail, deterministic gameplay sim, clear telegraphs, bounded effects and appropriate shared/cached resources. Test pathfinding at ridges, bridges, water, walls, gates and crowded spaces.
- Compare on matched hardware/renderer, resolution, mode, camera, seed, actor count and warmup/sample size; identify CPU NullEngine, browser presentation and GPU timings separately. Do not call CPU ms actual FPS. Keep temporary captures outside shipped files.
- Keep original local authoring tools and mesh validators; only import trusted, licensed assets with explicit provenance and compatibility. No external MCP or paid service; no second renderer/physics system.
- Keep final tests and evidence in the phase checkpoint and short handover. Prior screenshots and the historical [toolkit](https://github.com/harryjski10-dotcom/game-creation/blob/72211e8779829d430b42417177a5042298189f36/docs/TOOLKIT.md) preserve earlier validated decisions and scripts. The four experimental graph/Sculta packages have been removed from active checkout.

Phase 14: run `node tools/ash/phase14-final-check.mjs` for the full-residency 200-actor two-mode camera matrix and sandbox checks; `node tools/ash/phase14-pose-evidence.mjs BASE_SHA /tmp/ash-evidence` records actual joint and material data. CPU headless evidence is not live GPU verification.
