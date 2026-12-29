# ASHWROUGHT — Task 002: Movement and camera

## Scope
Implement Ironclad's movement on a small bounded 3D technical course before introducing combat, final assets, or procedural terrain. Preserve Task 001's setup and deterministic fixed timestep.

## Implemented
- Keyboard WASD/arrows, sprint (Shift), jump (Space), directional dodge (E), reset (R); key edges consumed once per fixed update; blur and visibility clear input.
- Responsive acceleration/braking, diagonal normalization, gravity, buffered ground jump with short coyote time, air control, directional dash/cooldown, tunable knockback and distinct light/balanced/heavy profiles.
- Ironclad uses heavy profile. Values are provisional: walk/run 5.8 m/s, sprint 8 m/s, jump initial velocity 7.6 m/s, dodge 15 m/s. Light/balanced profiles are foundations, not selectable characters yet.
- Swept axis-aligned box collision with conservative square player footprint; vertical landing, underside collision, boundaries, shared visual/collider geometry. No slopes, arbitrary triangle meshes or full rigid-body physics in this prototype.
- Elevated camera approximately 47 degrees downward, smoothed follow, interpolated position, fixed world-relative keyboard directions, fade blocking obstacles. No camera orbit/zoom or final camera tuning yet.
- Original placeholder articulated Ironclad silhouette and test obstacles, temporary feedback for speed and dodge cooldown. No final model, texture art or polish.

## Jolt evaluation
The isolated single-threaded `jolt-physics@1.1.2` WASM compatibility runtime initialized in Node; vector allocation, reads and destruction passed. The queried community Babylon adapter package name was not found in the npm registry; version-compatible integration, native browser WASM loading and rigid-body collision remain unverified. Do not install the candidate in the game merely because WASM initializes. The simple deterministic controller is adequate for the flat bounded test course, with integration reconsidered when sloped terrain/complex colliders are necessary. No Jolt dependency in the lockfile.

## Validation
- npm test: 17 tests, including frame-rate independence (30/60/120 Hz), normalized diagonals, acceleration, jump, cooldown, wall collision, platform/underside collision, bounds, input edge/release, differentiated profiles, and Babylon NullEngine scene rendering/follow/reset/occlusion.
- npm run build: passed TypeScript and Vite production compilation. Existing large-chunk warning remains (~1.26 MB minified).
- NullEngine tests exercise scene logic without WebGL pixels; actual hardware browser and keyboard playtest remain outstanding. No public deployment is configured.

## Review gate
User approval of branch merge. Before finalizing movement feel, run the course in an actual desktop browser and adjust camera, responsiveness, jumping, dodging and collision based on playtest. Task 003 is original Ironclad model and animations, not additional characters or combat.
