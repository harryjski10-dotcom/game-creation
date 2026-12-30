# Stage 10 · Eldergrove boss workshop
Review branch ashwrought/stage10-boss-workshop. Restore from the latest commit here after interruption. Stage 9 remains independently playable at commit 637d43f. Do not merge until player review.

## Approved direction
Manual workshop triggers replace wave prerequisites for now. Rootbound Sentinel rises in a clearing, 500 HP, two phases at 50%, no more than two ordinary foes. Ancient Forest Beast enters the dark open arena after walking through the rising north gate. 1000 HP, three phases at 65% and 30%, 300 base player HP, six single-use 25 HP crystals. Retain abilities, upgrades and forging. Smaller exit after victory leads to Demo Complete. The new bosses supersede Timber Tyrant and Hollow King in the original design. Prioritise articulated silhouettes, grounded movement, readable anticipation, recovery openings, and physical transformations. No final wave balance, story, audio, UI polish or Realm Two yet.

## Checkpoint 1
Inspected the existing 70 m arena and two animated gates. Preserve the gate traversal state machine. Implementation and verification pending. Use node --test --test-concurrency=1 tests/*.test.mjs and npm run build. Keep player review pending until visuals and timing have been played.

## Checkpoint 2 — integrated workshop
Both original articulated models have move and phase pose functions; improved arena reuses the gate state machine and includes six crystal clusters. The opt-in ?test=bosses#bosses workshop spawns the Sentinel in Foxglove Downs or transports the player to the north gate; activating the gate still requires walking through it. Boss HP and player base HP are adjustable. Ability selection includes compatible forged combinations, damage multiplier, AI/invincibility, animation and phase controls. Crystal healing is +25 and single-use. Phase thresholds, invulnerable transitions and vulnerability windows are simulated. Fixed health and timing values remain provisional. The current animation set is procedural with articulated meshes; visual quality must be reviewed. Normal gameplay keeps the old preview until wave triggers are integrated in a later combat tuning pass.
Targeted validation: typecheck and four boss tests passed, including finite transforms for all poses, phase locks, damage and recovery, actual fireball/sword damage, gate crossings, crystal single-use and exit after victory. Full regressions and live rendering review pending.

## Checkpoint 3 — regression and review
- PASS: production build (including TypeScript check); Vite reports an existing large-chunk warning.
- PASS: all 103 serial regression tests, including four dedicated boss tests; the gate test now also verifies recovery from a defeated player without losing equipped relics.
- PASS: headless scene setup, all boss phase/move pose transforms finite, actual damage, healing, gate and exit state transitions.
- PASS: existing 200-agent simulation benchmark in regression suite, median 1.69 ms / p95 3.11 ms (simulation only, not browser rendering).
- NOT VERIFIED: real WebGL rendering, screenshots, animation aesthetic, GPU/frame-rate and player feel; the Chromium executable is unavailable in this environment. A browser capture script is retained at tools/ash/boss-check.mjs for an environment with Playwright and Chromium already available. No dependency installed.
- NOT VERIFIED: full-run boss wave scheduling and late-run balance (deliberately deferred). No changes to existing Stage 9 release; do not merge until user review.
- Next: player reviews the separate Boss Workshop preview, reports visual/timing issues, and explicitly approves Stage 10 before the AI Memory migration. No Stage 11.

Private review deployment succeeded: https://ashwrought-boss-workshop-hs.cutemerit1024.chatgpt.site/?test=bosses#bosses . Deployment is not evidence of rendering quality.

## Review feedback and revision 2
User approved the working core, not the visual execution: substantially improve both boss models, animation impact and weight, open sanctuary detail and brightness, zoom out the main boss camera, and add actual in-game cutscenes. Do not begin Stage 11 or the Mind Bank until revised bosses are approved.
- Cinematic director now uses authored eased camera paths for Sentinel emergence, gate rise, Beast arrival, and exit gate reveal. Movement and combat are suspended during each short shot; gate and emergence timelines continue. Skip button / Escape; honours reduced motion. Normal movement and legacy stage 9 mode remain unchanged.
- Main view frames the player and nearby boss together, with wider Beast framing and extended far plane; close view stays closer. Added contact shadow, impact-synchronised rings and pooled fragments, and boss shadow casters.
- Rechecked existing animation candidates: [ai-3d-animator-skill](https://github.com/matinsizen/ai-3d-animator-skill) (reference for key poses and anticipation, not an installed runtime); [glTF-Validator](https://github.com/KhronosGroup/glTF-Validator) (future rigged asset validation). Native procedural articulation remains compatible; a second rendering engine or unapproved add-ons would not improve authored creature motions by themselves.
- Targeted boss suite 5/5 PASS after camera/cinematic work. Art, full regression, and deployment pending.
