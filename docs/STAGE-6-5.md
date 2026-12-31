# Stage 6.5 — movement playtest

Implemented for review. Awaiting player approval. Use the movement lab link in exploration, or open the game with ?test=movement. Exit lab loads ordinary Stage 6. This is a temporary test course in Foxglove Downs. Starting the lab reloads the page, so finish a survival test before entering. The lab disables combat and gates. No character assignment or saved settings.

## Suggested test route

Choose a preset and practice area independently. WASD or arrows steer, Shift sprints, Space jumps, E dashes, V rolls, X slides on any walkable surface, C changes camera. R returns to the current station. Defaults restores the current preset's values. Edits are temporary. Click the scene after keyboard navigation of a menu control.

- Compare Ironclad, Runner, Momentum and Frost skate in Downhill. Hold X even from rest. Downhill adds speed. Roll and dash share a cooldown. Keep all three actions universal for future characters. Compare speed after releasing movement.
- Rune board in Drift gates. Hold X at speed and turn sharply for over 0.22 seconds, then release X for a burst. The hovering deck is visual and shares the existing player collider.
- Wall runner in Wall lane. Move forward between the walls, jump sideways into one, keep forward input to run along the wall for up to 1.2 seconds. Press towards it alone to glide or tap Space to kick away.
- Acrobat and Swiftstep in Jump steps. Tap Space again while airborne. Compare their dodge speed and cooldown with Tumbler's longer dash.
- Juggernaut uses airborne Q to dive and strike on landing. Initial tuning gives 65 damage within four metres plus enemy radius, subject to line of sight and height, with a three-second recharge. Ground Q remains Shieldquake in combat. Springfoot rebounds until you hold X on contact. Sky dancer slows descent while holding Space. Levitation provides limited upward thrust before slow fall.
- Mechanics contains 18 flags. Slope boost acts during sliding, drifting, skating or riding, and airtime actions require a jump or drop. Fine tuning exposes nine profile values. Change preset to clear overrides. Player position and velocity carry across preset changes. R clears both.

## Combat handoff

Test preset + mechanics in combat starts survival in the valley with the selected kit and toggles. Fine-tuning sliders stay in the lab. Use ?test=combat&kit=Juggernaut for a direct check. On combined kits board visuals take precedence over skates, wall kick takes precedence over double jump and smash overrides float. No permanent character assignments. Ironclad remains the test rig. Automatic and manual swings now connect at 0.15 s and end at 0.52 s. Further Stage 6.75 additions await approval.

## Technical notes

The existing fixed-step controller owns all movement and collision. The opt-in Traversal component adds input, steering, vertical and landing behaviour. Kit definitions are copied before editing. The course uses the same box definitions as collision and samples the bank function for its ramp mesh. The underlying character collider stays upright during slides and rolls. Wall detection uses box faces. Hoverboard, roll and airborne poses are procedural and provisional. No new package, engine or external assets.

Research references include [Rapier ground snapping](https://rapier.rs/docs/user_guides/javascript/character_controller_snap_to_ground/) and [Godot CharacterBody3D](https://docs.godotengine.org/en/stable/classes/class_characterbody3d.html). The existing bounded ground snap suits this heightfield. We use a sampled downhill gradient and adjustable steering friction. Consider a timed landing boost or a short wind-assisted vault after feedback.

## Continuation gates

The master specification remains authoritative. Stage 6.5 requires player review. Next propose Stage 6.75 attack variants, animation previews, automatic and optional manual controls, Shieldquake, sound and adjustable camera and effect feedback for approval. Provide a separate combat playtest and wait for acceptance. Only then resume stages 7–14 in order, one approval at a time. Keep universal abilities for Stage 8. Build, type-check, test regressions, measure relevant performance, commit and offer a playtest after each stage. Record actual results, unresolved issues and approval separately. Ask before major design or architecture changes.

Stage 14 is the polished first slice. After approval, propose an ordered expansion plan covering all 12 characters, movement assignments, individual animations and abilities, 240 universal abilities, six realms, further enemies and bosses, mastery and Ascensions, Rune Forging and elemental interactions, living biomes, endless survival, balance and optimisation. Wait for roadmap and stage approvals.

## Verification

Typecheck and production build passed. 66 tests passed, including the existing combat checks, all four stations, 13 preset configurations and procedural board visibility under Babylon NullEngine. The incline test originally started on a flat crest and now starts on the slope. The 46,800 mixed-input simulation ticks took 371.27 ms during the full suite. The separate 200-enemy movement simulation measured 4.23 ms median / 9.22 ms p95 on this host. These CPU timings exclude graphics. This environment's preview browser reported WebGL unavailable. Rendered animations, menu interaction, hardware FPS and player feel remain unverified. The existing Vite port and bundle-size warnings remain.

## Review evidence

Type-check and Vite build succeeded with a large chunk warning. The Node suite passed 70 tests, including the 200-actor scenario. A further headless scene check verified two enabled moving ribbons on both the board and skates, two skate blades and trail suppression with reduced effects. The isolated mixed-input benchmark took 222.47 ms for 46,800 simulation ticks on this runner. This excludes GPU rendering. Browser frame rate, clipping, feel and visual quality still require player review.
