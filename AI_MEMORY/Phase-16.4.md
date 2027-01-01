# Phase 16.4 • Character mastery

Based on the Phase 16.3 hosted source f8b0234. Existing form XP is retained. Read src/gameplay/mastery-arts.ts for the unlock table and descriptions.

## Checkpoints

- A. Five level gates at 5, 10, 15, 20 and 25. Four equipped, saved omission per form. Starting at 25 the default omission is slot one for new profiles. Existing choices take precedence. Character level 30 grants a permanent evolution. Smaller stat increases at 3, 7, 12, 17, 23 and 27.
- B. Camera-relative aim, lateral steps and backward strides. Movement tracks velocity in the facing frame. Attacks still turn to the target.
- C. Frostweaver has metal runners, alternating pushes, brake and turn poses, lean, momentum and fading ice trails from level one.
- D. Form-dependent attack chain length and unlocked attacks. Click or hold to chain, jump and click to dive.
- E. Signature action on R or LB/L1. Q/RB retained. P replaces R for reset and D-pad left replaces LB for slide. Cooldowns and cast count persist in campaign checkpoints. Temporary summons and ground zones clear at scene transitions.
- F. Raise the Dead summons 3 warriors for 20 seconds. Every fifth eligible cast launches a single green projectile. Regular enemies retain their rig, remaining HP and attack timings. Recruitment gives one wave credit, with no duplicate death drops. Two converts maximum for 15 seconds. Bosses and elites resist. At 30 the limits rise to 5 warriors and 3 converts.
- G. Spins on Ironclad, Bloodforged, Windstrider, Rift Rider, Runegolem, Rootkeeper, Runesmith and Frostweaver.
- H. Seven new recipes join eight existing ones. Glacial Orbit, Solar Collapse and Thermal Cycle retained. Venom Edge uses Briar Halo and Gale Edge uses Wind Wake. Contact and orbit visuals share coordinates.
- I. Roster shows level requirements, specialisations and combo preview. HUD shows cooldown and ally timers. Figma board yrUrF6IXPUGLVj9Kj1SQ1M frame 2:2. Visual lab has an isolated level picker.
- J. Run node tests/run.mjs and npm run build. Tests cover all forms and levels, eight directions, special input and cooldowns, fifth projectile conversion and limits, recipes, campaign logic and Endless beyond 10000. Chromium checks include roster, combo preview and campaign intro. Babylon NullEngine tests/scene.js checks player sockets, jump attacks, summons, Titan pulses, two roaming bosses and accelerated gate transitions.

Balance, detailed foot placement, physical controllers and extended school-laptop performance remain playtest items. Allies use lightweight local steering. Converted ranged attacks resolve on their attack event. Summons and conversions do not implement a full enemy aggro system.
