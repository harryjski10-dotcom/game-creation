# Phase 14 — Optimisation, Combat, Animations, Controls & Visual Polish
Status: owner-authorised 30 December 2026; checkpointed implementation, not complete.
Branch: `ashwrought/stage11-eldergrove`. GitHub Phase 13 head `567035aa3b463818e1146965c83b6b1b39b7fe9c`; full tree `f0c9a59c94de8def8b1c3b04428d42e822ae1aca` verified identical to the local Phase 13 checkpoint `55766ed`. Use current GitHub head on resumption, never overwrite concurrent edits.

## Owner review rule (supersedes the autonomous-execution language)
Complete **one checkpoint at a time**. Verify and commit it, update this note and the handover, report scope/evidence and unresolved limitations, then STOP. Advance only after the owner explicitly approves/ says Continue. No automatic progression through Phase 14. Do not mark an entire section complete merely because one sub-checkpoint passed. Phase 13 remaining art, WebGL/audio and hardware performance checks carry forward; owner explicitly authorised starting Phase 14 without asserting they passed.

## Ordered checkpoints
| Checkpoint | Scope | Status |
|---|---|---|
| 14.1A | Matched performance baseline, static navigation and local collision optimisation, exact behaviour parity; diagnose remaining full-scene hitches. | Implemented and verified (150/150 tests, build passed); awaiting owner approval. |
| 14.1B | Profile terrain streaming, allocations and disposal; instancing, crowd rendering, visibility/LOD, lighting/shadows and particles, preserve visual fidelity. | Await approval after 14.1A. |
| 14.1C | Loading and 200-actor matrix: three modes, all three camera presets, before/after timing and real device verification. | Pending. |
| 14.2 | Textures/materials, geometry and proportion, visible surface detail across Retro/Smooth/Realistic, subtle outlines, environmental lighting. Original art first; appropriately licensed external models/textures only if compatible and clearly beneficial. | Pending. |
| 14.3 | Natural idle, walk/run/sprint, turn, jump/land/dodge/slide, attack, block, hit, cast, enemy/boss and defeat motion. Research compatible licensed skeletal clips; blending/layering/retargeting and model import capability; record licences and limitations. | Pending. |
| 14.4 | Ironclad manual attacks/combos and defence, shield raise/hold/walk/impact/release, readable enemy/boss telegraphs, synchronised hits/sound/effects, reusable combat/movement presets. Preserve approved moves and balance; automatic universal abilities unchanged. | Pending. |
| 14.5 | Shared remappable action input for keyboard/mouse, trackpad and Xbox/other supported controllers; prompts/device switching, sensitivity/deadzones, menu and upgrade navigation, persisted settings, instant camera switching, no shake. | Pending. |
| 14.6 | Full Eldergrove gameplay polish: navigation, waves, xp/progression, abilities, water, terrain, chests/shrines, cinematics, feedback and regression fixes. | Pending. |
| 14.7 | Developer Lab: individual enemies/hordes, bosses/phases, weapons, animations, movement, abilities, graphics, cameras/inputs, performance metrics; save isolation. | Pending. |
| 14.8 | Complete playable vertical slice, updated lab; paired performance, art and motion evidence, input matrix, regression tests, documented limitations; owner review. | Pending. |

Subdivide larger checkpoints if needed while preserving review gates and recording the exact next action. No new realms, forms, expansion content, paid services, dependency changes or copying existing game assets. Preserve current approved systems. Main and lab URLs already recorded in handover; do not publish or merge an unapproved increment.

## Controls (owner's provisional reference, not finalised)
Keyboard/mouse: WASD move, mouse rotate, LMB primary attack, hold RMB block, Q active ability, L Shift dodge, Space jump, E interact, C instant camera swap, scroll zoom, Tab map, Esc pause. Preserve automatic universal abilities. Resolve sprint and any existing binding conflicts before locking the layout. Provide keyboard alternatives for trackpads and players who cannot hold two mouse buttons.

Xbox: left stick move, right stick camera; RT primary, LT block, RB active ability, LB secondary ability, A jump, B dodge, X interact, Y camera switch, D-pad ability selection or zoom, View map, Menu pause. Shared action system, not device-specific combat logic. Test menu navigation and input switching. Confirm actual controller support rather than claiming physical hardware tests from synthetic input.

## Asset and animation integration
Inspect Babylon rig and animation/model transport before implementation; prefer GLB/glTF after validating compatible loaders, skeletons and assets. Investigate FBX/OBJ conversion and licensed animation libraries (including Mixamo where authorised), verify redistribution and commercial-use terms and rig compatibility, retain original sources in allowed workflows. Do not bypass school-device restrictions. Use permitted personal computer workflow if necessary. No external asset imported or asset register changes required during 14.1A. Existing project asset register: [Phase 13](Art-Direction-Overhaul.md#asset-register-and-provenance). See [art standards](Art-Bible.md), [toolkit](../docs/TOOLKIT.md) and [candidate register](../docs/CANDIDATES.md).

## 14.1A — baseline and first navigation optimisation
- Baseline verified against complete GitHub tree. The actual 200-actor Retro Tactical fixture reproduces the prior severe CPU time spikes.
- Retain the same two-radius flow fields, exact current target-to-seed checks, 18-cell BFS depth and deterministic neighbour order. Reuse a field only on unchanged static geometry and identical selected seed. Directed edge results use known/clear bit masks per grid cell and radius; cap at 16,384 cells per radius, clear on reset. Dynamic-terrain callers can opt out.
- Local crowd tests avoid square roots for clearly nonoverlapping neighbours, without changing resolved contact distances or the two collision-resolution passes. Reuse immutable empty lookup arrays; no gameplay/stat/visual changes.
- Added paired cached/uncached exact trajectory and attack-event parity tests, stationary/reseed/reset geometry-probe regression, repeatable ABBA navigation benchmark and split full-scene diagnostic. All changes remain within 14.1A.

### Evidence and limitations (30 December 2026)
- Baseline and revised `node tools/ash/phase13-bench.mjs` ran separately on the same Node 24 / Babylon 9.40 NullEngine, 960×540, fixed seeds, warmups and sample count (all nine unloaded scene mode/camera combinations, wave 40, then 200-actor Retro Tactical fixture, 15 warmup and 30 measured update+render calls). No actual GPU, display FPS, audio or hardware signoff.
- 200 actors: CPU median 17.14 → 13.27 ms; p95 264.17 → 262.97 ms. Same 2,148 meshes, 1,229 active meshes, 795,367 active triangles on the non-instanced fallback. The single-run median reduction is indicative only; the severe p95 issue is essentially unchanged. Unloaded mode/camera timings vary; no broad speed improvement claim.
- Independent ABBA navigation-only test (`node tools/ash/phase14-nav-bench.mjs`): 200 actual actors, 20 warmups, 120 fixed-step samples per run. Same map/seed/resolution, stationary then moving target. Four exact actor snapshots match. Uncached terrain calls 819,403 in both runs, cached 709,828 in both (109,575 fewer, 13.37%). Uncached median/p95 4.65/10.13 and 2.78/7.17 ms; cached 2.81/6.30 and 3.06/9.94 ms. Timings vary; reduced redundant checks are reproducible. No behaviour loss in sampled trajectories/attack events.
- Split CPU profile (`node tools/ash/phase14-horde-profile.mjs`, same real 200-actor fixture, 90 ticks): first 30 streaming frames update median/p95 5.57/13.19 ms, render 277.42/439.04 ms, total 286.63/450.14 ms; final 60 settled frames update 5.53/11.55, render 11.83/18.49, total 17.54/26.11 ms. First frame add 1,037 meshes and takes 2,946 ms rendering, and later streaming hitches coincide with mesh creation. Confirms CPU fallback rendering/streaming dominates in this environment; real hardware path uses thin instances. Not a hardware FPS claim.
- Browser executable wrapper exists but its actual Chromium binary is absent. The inherited Phase 13 live GPU/audio/visual verification is still outstanding. Do not install missing tools or claim physical-device testing.
- Verification: all 23 targeted tests passed, including both new navigation tests; full sequential regression **150/150 passed**, no failures or skips (163.3 s). TypeScript and Vite production build passed; existing oversized entry-chunk warning remains. Toolkit movement/mesh probe passed.
- Asset provenance unchanged; no imports, visual changes, new dependencies, new realms, economy changes or control changes. Existing private playtest remains on Phase 13 until owner approves publication of a verified update.

### Exact next action after owner approval
14.1B: isolate `woodland.refresh/loadOne/build` construction cost, initial horde fallback rig creation, verify chunk disposal and retention (existing onDispose callbacks remove canopy/sway/roof/rotor/lid map entries; measure rather than assume leaks), budgeted chunk streaming and retention, and compare native instanced actor path. Preserve geometry/materials and collision. Profile against these same fixtures plus a moving-player streaming fixture; measure memory and time; test visibility, geometry, particle/shadow quality and disposal. Do not start 14.2 until 14.1 is completed/verified. Wait for explicit Continue after this checkpoint.
