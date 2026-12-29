# Development capability register · 29 December 2026

All 31 submitted URLs resolved through GitHub metadata. Reviewed upstream descriptions and README files, including moved projects. Identity here means owner and repository resolution. It does not establish signed provenance, continued support or a comprehensive security review. Archived entries are excluded. Nothing in this list authorises installation.

| Upstream | Decision and integration boundary |
|---|---|
| [jrouwe/JoltPhysics.js](https://github.com/jrouwe/JoltPhysics.js) | Runtime later · MIT. Single-thread WASM sandbox only for moving structures or dynamic props. Check community Babylon adapter version and fixed timestep first. |
| [dimforge/rapier.js](https://github.com/dimforge/rapier.js) | Archived. JS work moved to [dimforge/rapier](https://github.com/dimforge/rapier/tree/master/typescript). Alternative WASM controller only if Jolt trial is ruled out. |
| [pmndrs/cannon-es](https://github.com/pmndrs/cannon-es) | Skip. JavaScript rigid bodies overlap a future solver. No evidence it improves current movement. |
| [kripken/ammo.js](https://github.com/kripken/ammo.js) | Skip. Bullet port introduces WASM lifecycle and binding overhead for static scenery. |
| [recastnavigation/recastnavigation](https://github.com/recastnavigation/recastnavigation) | Reference · zlib. Use terrain triangles and simplified building blockers. Do not compile native C++ into this project. |
| [isaac-mason/recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js) | Runtime later · MIT wrapper. First NPC trial with Babylon navigation, verify WASM URL and version. Use a shared crowd and stagger paths. |
| [Mugen87/yuka](https://github.com/Mugen87/yuka) | Later only for richer steering or decisions. Start with direct pursuit, separation and spatial buckets. |
| [statelyai/xstate](https://github.com/statelyai/xstate) | Skip for now. Typed state transitions suffice for gates and movement. Revisit for complex interacting NPC states. |
| [effekseer/EffekseerForWeb](https://github.com/effekseer/EffekseerForWeb) | Later only for effects beyond Babylon. Check WebGL state isolation, authoring and disposal. Do not assume WebGPU support. |
| [ahujasid/blender-mcp](https://github.com/ahujasid/blender-mcp) | Redirects to [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender). Blender add-on and command bridge outside scope. |
| [webita/blender-codex-mcp](https://github.com/webita/blender-codex-mcp) | Skip. Codex connection still requires Blender. |
| [CheshireJCat/create-3d-model-skill](https://github.com/CheshireJCat/create-3d-model-skill) | Study only. Adapt proportions, reference views and iterative silhouette review. No external skill execution. |
| [directed-games/forma-directed](https://github.com/directed-games/forma-directed) | Archived fork. Check current Sculta project below for offline modelling. |
| [matinsizen/ai-3d-animator-skill](https://github.com/matinsizen/ai-3d-animator-skill) | Study only. Adapt anticipation, pose and settle review. Avoid introducing a Three.js renderer. |
| [CurioCrafter/codex-blender-agent](https://github.com/CurioCrafter/codex-blender-agent) | Skip. Blender agent bridge outside scope. |
| [Muhrashya/Blender-kit](https://github.com/Muhrashya/Blender-kit) | Skip. Blender automation conflicts with existing authoring constraint. |
| [guillaumeblanc/ozz-animation](https://github.com/guillaumeblanc/ozz-animation) | Skip. Native C++ pipeline and runtime duplication. Prefer Babylon skeletons and procedural joints. |
| [tweenjs/tween.js](https://github.com/tweenjs/tween.js) | Skip. Interpolation and Babylon animation groups already cover current transitions. |
| [Auburn/FastNoiseLite](https://github.com/Auburn/FastNoiseLite) | Existing runtime · MIT. Keep seeded terrain and repeatable elevation tests. |
| [zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) | Development later · MIT. Compare simplified GLB silhouettes, skinning, UV seams and load cost before enabling any decoder. |
| [RodZill4/material-maker](https://github.com/RodZill4/material-maker) | Skip desktop editor. Prefer generated texture data and Babylon node materials. |
| [donmccurdy/glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | Development later · MIT upstream. Batch prune and deduplicate once GLB files exist. Check exact Node dependencies first. |
| [google/draco](https://github.com/google/draco) | Defer. Compression needs a decoder, offline hosting and measured transfer benefit. Do not stack codecs. |
| [goldfire/howler.js](https://github.com/goldfire/howler.js) | Skip. Native Babylon audio handles spatial emitters and buses. |
| [Tonejs/Tone.js](https://github.com/Tonejs/Tone.js) | Skip. No present requirement for a separate musical scheduling layer. |
| [microsoft/playwright](https://github.com/microsoft/playwright) | Host development · Apache-2.0. Capture deterministic frames and verify keyboard workflows. No game import. |
| [opencv/opencv](https://github.com/opencv/opencv) | Skip. Browser canvas pixel comparison is sufficient for this test. |
| [vitest-dev/vitest](https://github.com/vitest-dev/vitest) | Skip. Existing Node tests and Vite scene harness work. |
| [mrdoob/stats.js](https://github.com/mrdoob/stats.js) | Skip. Sample frame intervals and use Babylon instrumentation for detailed profiling when required. |
| [FFmpeg/FFmpeg](https://github.com/FFmpeg/FFmpeg) | Optional offline capture conversion only. Review build-specific LGPL/GPL and codec obligations first. |
| [BabylonJS/Babylon.js](https://github.com/BabylonJS/Babylon.js) | Existing runtime · Apache-2.0. Geometry, procedural animation, rendering, audio, GUI options and shader pipeline. |

## Additional options investigated

- [Babylon graph MCP servers](https://github.com/BabylonJS/Babylon.js/tree/master/packages/public/%40babylonjs/mcp-servers) are the strongest authoring match. For a future approved spike, choose one standalone geometry, material or particle server. Pin the package, inspect scripts and transitive dependencies, restrict access to disposable fixtures, avoid external live sync, validate exported graphs in 9.40.0 and compare against hand-authored code. No server configured.
- [Sculta](https://github.com/wrong-nebula/sculta) resolves from wrong-nebula/forma. MIT, offline hard-surface candidate for armour and masonry, not a rigging system. A separate authoritative Sculptor or Blender Relay product was not established from those names. Do not install ambiguous names. [FreeCAD MCP](https://github.com/neka-nat/freecad-mcp) requires a CAD host and can run scripts. Excluded.
- [Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) Apache-2.0 is the first development candidate when external GLB appears. The current project does not have a glTF loader. [Pixelmatch](https://github.com/mapbox/pixelmatch) can wait until anti-alias-aware diffs are necessary.
- [Community Jolt adapter](https://github.com/PhoenixIllusion/babylonjs-jolt-physics-plugin) is not proven compatible. Evaluate only in an isolated fixture. Load WASM locally with Vite-managed relative URLs and test a nested Pages path, MIME, cold start and failure fallback. Avoid shared-memory requirements.

## Current engineering decisions

Movement uses 60 Hz bounded updates, vector acceleration and braking, capped steering, air control, gravity, a 100 ms coyote window, 120 ms jump buffering, directional dash with cooldown, knockback resistance, three profiles, per-axis box collision and height sampling. The rig blends running, airborne, landing and dodge procedurally. Camera damping, gate framing and occluder fading are separate. Keep these. Missing crouch, slide, slope limits and moving-platform carry are design gaps. Avoid replacing the working controller to fix one floor boundary.

Retain seeded terrain, native mesh builders and existing procedural vegetation. Use shared materials and thin instances for repeated distant detail after profiling. Preserve collision data separately. Test LOD transitions, fog and shadow contrast in Classic, Retro and Smooth. Compare PBR against the pixel palette selectively. Try depth tint and scrolling normals for water before reflections. Limit bloom and distortion with masks, avoid full-screen blur. Evaluate CPU and [GPU particles](https://doc.babylonjs.com/features/featuresDeepDive/particles/particle_system/gpu_particles) separately. Use ShaderMaterial or [particle graphs](https://doc.babylonjs.com/features/featuresDeepDive/materials/node_material/NMEParticleShaders) for fire, frost, aura and beam variants. Keep the UI layer sharp.

Rig creatures with transform hierarchies first. For imported skeletons evaluate [retargeting](https://doc.babylonjs.com/features/featuresDeepDive/animation/animationRetargeting), BoneIKController and blended clips. Use animation tracks for casts, environmental loops and short camera sequences. Keep simulation authoritative. Stagger NPC awareness and animation updates. Test navigation at bridges, tight bends and moving gates before committing to a crowd library.

## Dependency and security boundary

Checked local package metadata. Babylon core 9.40.0 and FastNoise Lite 1.1.1 declare no direct runtime dependencies. Development uses TypeScript 5.9.3 and Vite 8.4.6. Host Playwright 1.62.1 uses playwright-core, outside the game lockfile. It is above the fixed version for [GHSA-7mvr-c777-76hp](https://github.com/advisories/GHSA-7mvr-c777-76hp). No blanket vulnerability clearance. For any subsequent addition check ownership, current maintenance, precise release, licence and notices, lockfile changes, postinstall hooks, runtime network calls and advisories. Obtain approval before installing. Prove standalone benefit and rollback before integration. Do not give an MCP server credentials or unrestricted execution.

### Character authoring follow-up

The user identified five tools for future character modelling. Keep the browser game and the authoring environment separate. No third-party code was installed in this follow-up.

| Tool | Recommendation |
|---|---|
| [MCP for Blender](https://github.com/ahujasid/mcp-for-blender) | Optional bridge for an interactive Blender session; review the add-on, permissions and scripts before enabling. Direct background Blender Python is sufficient for an isolated authoring experiment. |
| [Blender Skills](https://github.com/EL4CTEO/blender-skills) | High-priority reference for modelling, UVs, rigging, export and QA. Current README targets Blender 5.2/5.3; existing remote 4.3.2 needs version-specific API checks. Review and pin the relevant skills before use. |
| [AutoRemesher](https://github.com/huxingyi/autoremesher) | Optional quad retopology tool. Test only for heavy meshes. Compare Blender native remeshing first; inspect edge loops and bending around shoulders, hips, knees and elbows. |
| [xatlas](https://github.com/jpcy/xatlas) | Optional MIT UV unwrapping and packing library. Blender native UV tools are the first option; consider xatlas for repeatable atlas generation. |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | Prioritise offline GLB optimisation once imported assets exist. Check silhouette, scale, bones, animation and loading before enabling compression. |

Verified in the existing remote environment: Blender 4.3.2 is available, and exported an uncompressed test cube as GLB using factory settings and disabled autoexec. Draco compression was unavailable in that test. Babylon animated import, external add-ons, and revised character rigs are not verified. Do not replace the seven approved V3 models automatically or add paid services. First review one original skinned prototype with the approved art direction, then evaluate game-sized render, joint deformation, UVs, and browser loading.
