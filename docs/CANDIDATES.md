# Active tool and dependency register

Default: use the existing runtime and tools. **Do not research, install, invoke or load external repositories by default.** A candidate requires a concrete missing capability, a small compatibility test, a measurable benefit, licence and security checks, owner approval, pinned versions and rollback.

| Capability | Keep/use now | Optional only when needed |
| --- | --- | --- |
| Rendering, materials, physics-style collision, effects, audio, animation | Babylon.js core 9.40.0, existing custom fixed-step movement, native AI/collision and procedural rig code | Native Babylon skeletal animations, IK and blending for Phase 14.3; no second engine |
| Terrain | FastNoise Lite 1.1.1 (seeded generation) | No new terrain engine |
| Build and regressions | TypeScript 5.9.3, Vite 8.4.6, Node's built-in test runner | Existing host Playwright/Chromium for live WebGL QA; don't auto-install |
| Art authoring | Headless Blender Python, original project scripts, procedural assets | GLB preview/optimisation with current isolated `tools/character` lock (Babylon loaders/core, gltfpack); not runtime dependencies |
| Imported model validation | Inspect geometry, UVs, materials, rig and licensing; use native Blender tools first | Evaluate Khronos glTF Validator or glTF Transform only if a valid imported asset needs it |
| Asset animation | Original rigs and shared procedural movement, then compatible licensed clip review under 14.3 | Investigate retargeting libraries only for specific unresolved compatibility needs |

Retired: speculative Babylon graph MCP/Sculta authoring package, legacy WASM xatlas experiment, unused standalone meshoptimizer JS package and the large list of overlapping physics/AI/audio/animation/testing/Blender agent tools. No runtime dependency was removed because both current production dependencies are used. No external repo/account has been deleted or connected. Existing source/licence evidence is preserved.

Engineering constraints: no new providers/services or additional frameworks without approval; no second physics engine, unmeasured codecs, duplicate audio engines, persistent external editor servers or user-local downloads. Keep rendering/simulation/UI separate, native assets and bounded fixed steps, profile before introducing new systems. Reuse project-native tools. See [toolkit](TOOLKIT.md) and [character workflow](CHARACTER-WORKFLOW.md).

[Full prior 31-repository research and historical version/licence observations](https://github.com/harryjski10-dotcom/game-creation/blob/72211e8779829d430b42417177a5042298189f36/docs/CANDIDATES.md) remains recoverable. It is historical research, not a setup task or instruction to revisit all of them.
