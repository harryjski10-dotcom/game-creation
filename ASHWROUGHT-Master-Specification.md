# ASHWROUGHT — Master game specification
Version 0.2 · approved foundation and library strategy · 29 December 2026

## 1. Product vision
An original browser-based, single-player medieval dark-fantasy survival roguelite. Fast, responsive movement, automatically triggered combat and controllable character abilities, exploration under constant enemy pressure, powerful build combinations and persistent character mastery. The game should feel like a polished independent game, not a generic website or a primitive-geometry demo. Inspiration is the broad survivors-like genre, not a reproduction of any existing game's art, maps, characters, UI, audio or exact progression.

Working title: ASHWROUGHT (availability not checked). Tagline: Forge your power. Defy the darkness. An ancient magical kingdom fractured into six corrupted realms. Rune-wielding warriors grow in power and discover new forms.

Non-goals: online multiplayer, accounts/backend for the initial milestone, photorealism, open-world RPG systems, Blender or any locally installed user software, paid random rewards, casino-like reward presentation. No compulsory lengthy reward animations.

## 2. Art, audio and experience
- Polished low-poly 3D geometry with consistent pixelated textures and retro aesthetic; dark medieval fantasy, atmospheric lighting, intentional shapes, readable silhouettes. Render at an intentional low internal resolution or use a tasteful pixelation shader; maintain UI readability and smooth simulation separately.
- Palette: charcoal #151515, ancient gold #C49A55, ember #E76F32, forest #52634A, arcane #7655A5. Each realm introduces its own palette and sound.
- Original art pipeline: approved original concept references, programmatic meshes/custom geometry, original textures and icons, skeletal or procedural animation, GLB/glTF if useful. No Blender. Do not substitute copied assets or treat reference images as game-ready assets. Keep asset manifest and provenance. Placeholder geometry is permitted in technical tests only, clearly identified and replaced before the polished milestone.
- Atmospheric full-screen main menu with integrated title/text, animated scene, subtle particles/fog, readable medieval typography, smooth transitions. Character selection uses animated 3D preview. Menus must not look like a generic website.
- Feedback progression: restrained ordinary impacts, distinct critical hits, readable magic, strong major reward and achievement celebrations, late-game effects scale with power while preserving visibility. Accessible settings for reduced motion, camera shake, particle intensity, audio volume and graphics quality.
- Original dynamic music: atmospheric medieval early game; stronger percussion in mid-game; dramatic bosses; medieval/electronic fusion for endless survival. Distinctive effects for combat, movement, XP, rarity, selection, unlocks. No copyrighted music.

## 3. Run flow
1. Main menu: Play or Continue. Select character and up to four unlocked character-specific abilities.
2. Load a single hybrid-procedural realm, with immediate exploration and enemy pressure. Swarms spawn continuously. Invisible wave director—not a displayed wave counter and not a rhythm of forced breaks.
3. Collect enemy XP and coins; acquire universal abilities from free chests and other encounters. Choose temporary run level-up enhancements. Explore merchants, shrines, fountains, secrets and landmarks.
4. Mini-boss appears around invisible wave 10; ordinary enemies continue spawning.
5. Increase difficulty by time, objective progression and bosses. Provisional 20-wave target unlocks boss gateway, subject to sufficient Realm Essence (working objective resource name; exact earning formula unapproved).
6. Walk through the gateway into a dedicated boss arena. Defeat the main boss.
7. Offer continue to next realm or return to menu; save resumable checkpoint and mastery. After six realms, unlock endless survival. Runs have no fixed forced expiry.
8. A completed or failed run finalizes persistent XP/stats; run-only power resets for a new run. Continuing an existing run retains temporary build and progress.

Target: first polished vertical slice = Ironclad, Eldergrove, six enemies, mini-boss and main boss, 20 universal abilities, three forging interactions, working saves and polished presentation. Full game starts with Ironclad and Embermage, then unlocks ten more characters. Other realms and endless are later. Do not implement the whole roadmap during initial phase.

## 4. Movement and camera
Elevated third-person camera, between conventional third person and isometric: above and behind/out from character, tracking player with enough awareness of swarms. Exact angle/zoom tune during phase 2; camera collision/occluder transparency, no visual obstructions. Input and movement are independent of frame rate. Desktop keyboard/mouse first; exact bindings remain to approve. Running, sprinting, jumping, dodging/dashing, momentum, knockback reactions, acceleration/deceleration, jump height, air control, dash cooldown, knockback resistance; unlockable double jump/chained dashes and character-specific traversal. Light = quick acceleration/turn, high jump/air control, long dash, low knockback resistance. Heavy = slower acceleration/turn, low jump and air control, short dash, high resistance. Balanced between. Movement must feel good before adding content.

## 5. Character roster
HP is an absolute starting target; speed, damage and attack speed are indexes where 100 = standard. Values provisional, no fixed damage formulas assumed. Light/Balanced/Heavy abbreviated L/B/H.

| Character | Weight | HP | Speed | Damage | Attack rate | Unlock |
|---|---|---:|---:|---:|---:|---|
| Ironclad | H | 160 | 85 | 115 | 85 | Initial |
| Embermage | B | 85 | 100 | 125 | 85 | Initial |
| Thornwalker | L | 95 | 115 | 95 | 120 | Discover 15 chests in completed runs |
| Rift Rider | L | 70 | 145 | 80 | 110 | Travel 10,000 game metres |
| Runegolem | H | 220 | 65 | 140 | 60 | Defeat first mini-boss |
| Gravecaller | B | 90 | 95 | 100 | 95 | Defeat 1,000 enemies total |
| Bloodforged | H | 175 | 80 | 130 | 95 | Complete Eldergrove |
| Scrapling | L | 65 | 125 | 85 | 125 | Perform 250 jumps |
| Rootkeeper | B | 115 | 90 | 95 | 95 | Activate 20 shrines |
| Runesmith | H | 135 | 85 | 110 | 90 | Discover five Rune Forging combinations |
| Windstrider | L | 75 | 135 | 85 | 140 | Complete a realm within 10 minutes |
| Frostweaver | B | 90 | 95 | 115 | 90 | Acquire five different frost abilities |

| Character | Innate starting attack | Passive | Initial active | Ascension A / B |
|---|---|---|---|---|
| Ironclad | Bastion Blade | Blocking charges retaliation | Shieldquake: defensive shockwave | Fortress (defence) / Warlord (retaliation) |
| Embermage | Cinder Staff | Burning spreads embers | Inferno: firestorm | Infernal / Sunweaver |
| Thornwalker | Briarbow | Consecutive hits increase precision | Volley: wide barrage | Deadeye / Wildshot |
| Rift Rider | Rift Discs | Momentum increases attack power | Overdrive: boost speed and wall glide | Phantom Rider / Rift Surfer |
| Runegolem | Stone Fists | Armour while moving slowly | Earthshatter: grounding shockwave | Mountainheart / Earthbreaker |
| Gravecaller | Hollow Sceptre | Defeats charge summoning energy | Undying Legion: spectral guardians | Soulkeeper / Legionmaster |
| Bloodforged | War Axe | Power increases as health decreases | Fury: faster, stronger attacks | Juggernaut / Ravager |
| Scrapling | Scrap Launcher | Airborne attacks gain effects | Springstorm: leap and constructs | Inventor / Skybound |
| Rootkeeper | Thorn Staff | Movement leaves roots | Overgrowth: entangling vines | Ancient Grove / Wildgrowth |
| Runesmith | Forge Hammer | Upgrades strengthen enchantments | Overforge: empower weapons | Master Forger / Runelord |
| Windstrider | Gale Gauntlets | Dodging speeds attacks | Tempest: moving wind vortex | Stormfist / Galewalker |
| Frostweaver | Glacier Wand | Repeated hits freeze enemies | Absolute Zero: freezing pulse | Glacial / Shattermage |

Rift Rider rides an original enchanted floating stone rune board; momentum, wall-gliding and launching, low HP. Runegolem is a rune-animated stone construct with heavy landings. Scrapling is a small magical inventor with bouncing and aerial contraptions. Wispwalker is a future idea, not a 13th confirmed character.

Each character has an innate weapon/movement identity and a mastery-unlocked catalogue. Max four configurable character-specific abilities equipped before a run; innate starting weapon separate. Permanently upgrade character-specific abilities. Final catalogue of all mastery abilities, cooldowns and controls still to design; implement Ironclad first. Ascension choices evolve the character during runs and are permanently unlocked through mastery, not permanent mid-run power carried into future runs.

## 6. Two progression tracks
- Permanent: per-character mastery XP/level persists even after a run ends. Level 1 starting kit, 3 and 5 new character abilities, 8 enhancement, 10 first Ascension path eligibility, 15 enhancement, 20 second Ascension path, 25 exclusive ability, 30 mastery cosmetic. Unlock character-specific content, not large unfair permanent raw-stat increases. Save on earned progress, not only on completed run.
- Temporary: enemy XP contributes to run level as well as mastery; every fifth run level (5, 10, 15, ...) pauses the action and presents three offered attributes or small enhancements (speed, health, damage, Swift Step, etc.). Intermediate run levels advance without interruption; XP awards and thresholds are unchanged. Unlock additional choices/skips/exclusions later. Universal ability catalogue distinct from character-only; free found chests give choice of three eligible universal abilities. No duplicate acquisition, no individual levelling of universal abilities. Temporary attributes can stack and improve universal effects. No small fixed universal ability slot limit; use simulation caps for workload without silently discarding rewards. Synergies add effects.
- Enemy drops coins and XP. Coins may buy temporary abilities, relics, healing or upgrades from merchants; free chests cost nothing. Coins and temporary abilities reset on new run; persist in continuing run. No real-money purchases, paid random items, or betting.
- Upgradeable attributes: HP, regeneration, armour, move speed, attack damage/rate, critical chance/damage, ability cooldown, projectile count, area, collection radius, XP gain, luck, jump height, dash cooldown.
- Rarities per offered eligible item at early stage: common 40%, uncommon 30%, rare 17%, epic 9%, legendary 3.5%, mythic 0.5%. Improve eligibility/weights later in the run. Renormalize for available/unowned pool. Offers distinct, clear and selectable, no paid random rewards. If pool empty show meaningful attribute alternatives. Actual frequencies are balancing targets; show clear descriptions.

## 7. Universal catalogue
Target full catalogue 240: 40 elemental, 40 projectile/attack effects, 30 movement, 30 defence/healing, 25 summoning, 35 attributes, 25 relic/special, 15 mythic. Category totals are planning buckets; define IDs and tags to avoid duplicates. Prototype uses 20:
| ID / name | Tier | Effect |
|---|---|---|
| Fireball | Common | Automatic fire projectile |
| Swift Step | Common | Movement speed |
| Vitality | Common | Max HP |
| Iron Skin | Common | Armour |
| Arcane Magnet | Common | Collection radius |
| Fury | Uncommon | Attack rate |
| Frostbolt | Uncommon | Slowing projectile |
| Crescent Blade | Uncommon | Orbiting blade |
| Regrowth | Uncommon | Gradual healing |
| Featherstep | Uncommon | Jump height |
| Frost Storm | Rare | Freezing damage area |
| Chain Lightning | Rare | Jumps between targets |
| Solar Orb | Rare | Orbiting magical orb |
| Entanglement | Rare | Restrictive root areas |
| Spectral Guardian | Epic | Companion |
| Ember Trail | Epic | Magical trail |
| Gravity Well | Epic | Groups nearby enemies |
| Thunderheart | Legendary | Periodic lightning storm |
| Guardian's Oath | Legendary | Protective barrier |
| Arcane Echo | Mythic | Occasionally repeats eligible magical attack |

Use stable namespaced IDs (character Fury vs universal Fury, e.g.) and explicitly prevent recursive echo/forging chains. No final numerical ability mechanics yet; balance after baseline tests. Use generic target selection, area/status, projectile/orbit/summon and modifier components. Ability visuals remain original.

## 8. Rune Forging & unique systems
Discover forge locations and combine compatible owned universal abilities; retain source abilities, grant a distinct additional interaction, once per recipe per run. Record discovery permanently in Rune Codex; effect is run-only.
- Fireball + Gravity Well → Solar Collapse: grouped enemies receive expanding fireburst.
- Frost Storm + Crescent Blade → Glacial Orbit: frost blades slow targets.
- Swift Step + Ember Trail → Blazing Velocity: faster movement powers the trail.
Additional systems later: living biomes (evolving environment while preserving valid navigation); elemental reactions (tag-driven, readable, bounded triggers); unique character Ascension. First slice: only three forging combinations and Ironclad's two Ascensions.

## 9. Realms and world
Ordered progression, one map per realm: Eldergrove (enchanted forest), The Fallen Crown (fallen kingdom), Hollowmere (swamp), Frostpeak (snow), The Deep Below (caverns), Ashenreach (volcanic). Then endless survival.

Eldergrove initial targets: 300×300 game metres; open clearings, gentle slopes, forest, ruins, abandoned chapel, stone bridge. 12–18 free chests, 3–5 shrines, 1–2 merchants, 2–3 healing fountains, optional secrets, forge locations, accessible mini-boss spaces and boss gate. Hybrid generation: modular authored landmarks + seeded placement/terrain; validate traversal, chest/portal access, sufficiently open areas, navigation reachability, camera occluders. No vast empty areas. Deterministic seed for debugging. Later realms have distinct colour, music, enemies, boss, terrain, optional goals, environmental transformations and traversal.

### Later combat-balancing feedback (30 December 2026)
At the future tuning pass, begin each run with one weak enemy, then groups of that type and progressively introduce mixed types and ranged enemies. The innate starter sword requires multiple hits initially and can reach single-hit defeats against weaker enemies through progression. Start the innate attack in manual mode; the player may toggle auto-attack at any time. Universal abilities still work automatically. Verify ranged enemy attacks and keep wave numbers off-screen. This is a recorded future requirement, not a Stage 9 combat modification. The current playable prototype remains Ironclad-only; do not silently change the approved full-game starting roster.

## 10. Eldergrove enemies and bosses
| Enemy | HP | Damage | Speed index | XP | Behaviour |
|---|---:|---:|---:|---:|---|
| Hollowling | 25 | 5 | 85 | 5 | Small swarm |
| Barkbound | 100 | 15 | 45 | 15 | Slow durable |
| Thornstalker | 40 | 8 | 65 | 10 | Ranged, maintain distance |
| Ruinboar | 80 | 20 | 95 | 15 | Telegraphed charge |
| Blightwisp | 55 | 5 | 75 | 20 | Strengthen nearby enemies |
| Sporekeeper | 90 | 10 | 40 | 20 | Temporary hazard areas |

Early Hollowlings → mixed ranged, chargers → full swarm and elite variants. Spawn beyond immediate view but safely reachable, director escalates by elapsed time and objectives. No enemies materializing on player. Start benchmark at 200 simultaneous active enemies; adjust based on real performance.
Mini-boss: Timber Tyrant, HP 1800, damage 25, speed 55, rare-or-higher eligible reward; Root Surge (telegraph), Timber Slam (shockwave), Blight Summoning, Ancient Rage at low HP.
Main boss: Hollow King, HP 6000, damage 35, speed 75, dedicated ~70m diameter arena; phase 1 100–65% wide attacks/shockwaves, phase 2 65–30% magical hazards/summons/roots, phase 3 below 30% quicker patterns. Clear telegraphs, readable hit areas, bounded enemy/projectile workload. Reward realm completion, mastery and special choice. Character-specific variants later, not 72 bosses in first release.

## 11. Interfaces and saves
Full-screen visual main menu: Play, Continue, Characters, Rune Codex, Achievements, Statistics, Settings. Continue disabled/no-load when no valid checkpoint. Character screen shows animated models, stats, locked requirements, four configurable abilities & start. HUD: health, temporary level, XP progress, coins, time, equipped active abilities/cooldowns, boss bar when relevant. No wave counter; separate stats panel. Gameplay paused during choice overlays; chest 3 illustrated cards, level-up 3 enhancement choices. Support keyboard navigation, clear focus, reduced effects. No slot-machine-style chest presentation.
IndexedDB primary durable save with schema versions; localStorage small settings/fallback if appropriate. Per-character XP/unlocks/loadouts, Rune Codex, achievements, cosmetics, statistics, realm completion, resumable checkpoint, settings. Autosave earned permanent progress; continue preserves run-only state. Save version/migration, validation, error handling and backup/export option recommended for a public browser build. Browser-local initially: clearing site data or switching browser/device can lose/access different saves. No cloud accounts promise.

## 12. Engineering architecture
TypeScript + Babylon.js via pinned compatible dependency, Vite static output; HTML/CSS overlay UI. GitHub, Codex remote environment, no user-local install; static hosting compatible with a project subpath. Separate game simulation/data, rendering, UI and persistence. Use deterministic seeded RNG for reproducible procedural maps/rewards; stable entity IDs. Simulation fixed timestep with bounded catch-up; rendering interpolates where beneficial; handle focus/visibility pause; input remapping later.
Performance: pool enemies/projectiles/particles, shared geometry/materials, instances/thin instances where practical (avoid per-instance behavior tied to render mesh), spatial partition broad phase, stagger expensive AI, cap cosmetic particles, quality settings, budget active VFX and trigger recursion. Aim for 60 FPS on supported desktop, test at 200 active enemies with actual recorded browser/hardware/settings metrics; no guaranteed FPS. Handle WebGL initialization failure visibly. No secrets, analytics, paid dependencies or unnecessary external services.

## 13. Ordered Codex development roadmap
Each phase: separate small task(s), review diff, build/typecheck, automated targeted tests, playable browser QA where available, performance/known limitations documented; do not merge unreviewed changes or skip gates.
1. Architecture: Vite+TS+Babylon, lifecycle, static build, repository docs, minimal engine smoke scene, scripts, tests. No gameplay yet.
2. Camera + movement: input, collision, physics, sprint/jump/dodge, camera follow/tuning, test course using temporary geometry.
3. Ironclad model + animation: original stylized silhouette, procedural mesh/texture, animation states; confirm fidelity.
4. Eldergrove environment: terrain/landmarks, seed generator, traversal, retro shader, environmental visual benchmark.
5. Enemy spawning + AI: first Hollowling then other five, pooling, director, simulation and performance QA.
6. Combat: automatic Bastion Blade, Shieldquake, health, damage, targeting and telegraphs.
7. XP + levels: enemy drops, XP/mastery split, coins, choices, temporary modifiers.
8. Chests + universal abilities: free chest interaction, 3 distinct offers, rarity weighting, initial 20, build display.
9. Exploration + forging: merchants, shrines, fountains, secrets, gate prerequisites, three recipes and Rune Codex.
10. Boss encounters: Timber Tyrant, Hollow King, arena, phase transitions, return/continue.
11. Persistence + character progression: versioned saves, checkpoints, Ironclad mastery/loadout and two Ascensions; second starter after slice validation.
12. Interfaces: polished main menu, animated character preview, HUD, chest/level cards, Rune Codex, settings, clear UX.
13. Visual effects + original audio: art polish and readable effects, original soundtrack and sound cues, adjustable effect intensity.
14. Optimization + polish: benchmark 200 enemies and stress, compatibility, accessibility, bug fixes, verify full slice and publish only when approved.
After slice: Embermage, remaining roster, ability catalogue, additional realms, boss variants, six-realm path, endless. Build expansion incrementally.

## 14. Verification and outstanding decisions
Approved design is not equivalent to implemented functionality. Initial numbers (sizes, HP, damage, speed indexes, waves, rarity, XP thresholds) are balancing hypotheses. Need exact controls/camera, movement tuning, simulation model, actual Realm Essence earning/gate conditions, character ability rank formulas and loadout catalogue, actual duration/level curve, precise ability effects, item interaction UX, asset art review, and browser performance benchmarks. Name availability not checked. Full UI examples previously shared are layout wireframes, not final art.

## 15. Approved third-party library and terrain strategy (v0.2)
Approved on 29 December 2026: retain Babylon.js + TypeScript + Vite, add or evaluate compatible software only when its relevant development phase begins. Do not install all ten repositories, replace the engine, or require desktop software on the player's computer. These are research-based recommendations, not tested integrations. Pin compatible releases, audit dependency/asset provenance, preserve all required license/NOTICE files, verify builds and browser performance, and report rejected alternatives. Phase 1 remains the minimal foundation; do **not** pull in later-phase libraries during Task 001.

| Project / upstream | Decision and phase |
|---|---|
| [Jolt Physics](https://github.com/jrouwe/JoltPhysics) / [JoltPhysics.js](https://github.com/jrouwe/JoltPhysics.js) | Phase 2 candidate for deterministic collision/movement. MIT upstream. Test the WebAssembly runtime and a version-compatible adapter in a separate small prototype before adopting. Babylon's official modern physics integration is Havok; a [community Jolt adapter](https://github.com/PhoenixIllusion/babylonjs-jolt-physics-plugin) needs version/license/maintenance review, not assumed supported. Use single-threaded WASM first for static hosting, keep fallback to simpler Babylon collision/movement if appropriate. Do not simulate every enemy as a full rigid body. |
| [FastNoise Lite](https://github.com/Auburn/FastNoiseLite) | Phase 4: approved candidate for seeded height and biome noise; JavaScript/TypeScript, MIT. |
| [Babylon native terrain mesh](https://doc.babylonjs.com/features/featuresDeepDive/mesh/creation/set/ground_hmap) and [Mix Material](https://doc.babylonjs.com/toolsAndResources/assetLibraries/materialsLibrary/mixMat) | Phase 4: primary first-map terrain approach, stable world-space finite terrain using native terrain or indexed vertex data; use compatible Babylon materials module / blend maps and original pixel textures. Apache-2.0 upstream. |
| [Babylon Dynamic Terrain](https://github.com/BabylonJS/Extensions/tree/master/DynamicTerrain) | Phase 4 or 14 evaluation only if later realms require substantially larger/streamed terrain. Camera-following morphing mesh is unnecessary for the initial bounded arena and needs separate collision/navigation alignment and exact license/version review. |
| [Recast Navigation](https://github.com/recastnavigation/recastnavigation) / [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js) | Phase 5: use a compatible Babylon Recast navigation integration, zlib upstream and MIT JS wrapper. Generate navmeshes from actual final terrain/obstacle geometry, avoid one full expensive path search per enemy per frame, validate crowd movement with 200 enemies; stagger path updates/use direct steering and local avoidance when appropriate. |
| [Meshoptimizer](https://github.com/zeux/meshoptimizer) | Phase 3/14: use when appropriate for original generated assets, glTF/GLB optimization and compression; MIT. Preserve animation bindings and silhouettes. Test decoder compatibility, loading cost and fidelity. Babylon may already bundle relevant decoder components; avoid a redundant dependency. |
| [Effekseer for Web](https://github.com/effekseer/EffekseerForWeb) / [Effekseer](https://github.com/effekseer/Effekseer) | Phase 13: optional WebGL/WebGPU VFX runtime, MIT. Test version-compatible Babylon render-state integration, performance and ability to author original effects remotely before adoption. Keep Babylon particles/custom shaders as the default/fallback. No desktop editor needed by the user. |
| [Ozz Animation](https://github.com/guillaumeblanc/ozz-animation) | Phase 3/14: evaluate only if profiling finds Babylon skeletal or procedural animation inadequate. MIT, C++/WASM, custom integration, not a mandatory dependency. |
| [Material Maker](https://github.com/RodZill4/material-maker) | Phase 3/4: optional remote/offline art-authoring aid, MIT project, not a Babylon runtime dependency. If editor/export unavailable remotely, generate original textures programmatically or with suitable asset tools. |
| [Terrain3D](https://github.com/TokisanGames/Terrain3D) and [Voxel Tools](https://github.com/Zylann/godot_voxel) | Not selected: Godot-specific, MIT. Keep architecture browser-native. |
| [The Forge](https://github.com/ConfettiFX/The-Forge) | Not selected: separate native renderer/framework, Apache-2.0. Babylon remains the renderer. |

### Eldergrove terrain implementation gate
- Generate seeded base heightfields using FastNoise Lite; make the approved 300×300m bounded terrain with stable meshes/chunks. Flatten spawn, wide combat clearings, landmarks, bridge entrances and boss gate approaches. Clamp slopes and protect route connectivity.
- Generate both render and collision/navigation geometry from the same authoritative heightfield. No moving render-only ground with desynchronized physics. Create original grass, soil, rock, moss and path textures; use consistent texel density and blended pixelated materials. Layer handcrafted meshes for chapel, ruins, stone bridge, trees, rivers and props rather than relying on noise to generate the entire world. Validate placement with a seed repeatability/reachability test.
- Benchmark the bounded map with the elevated camera. Use mesh reuse/instances, shared materials, chunk culling and appropriate detail before introducing camera-following streaming. Evaluate larger-terrain extension only if measurements justify it.
- Phase 4 outputs: navigable original-looking Eldergrove test environment, deterministic seed, collision correctness, water/obstacle handling, visibility of landmarks, reachable chest/merchant/shrine/gate placeholders, and technical performance/visual acceptance review. No procedural content may become inaccessible.
