# Phase 12.5 — Major UI overhaul
Status: owner authorised continued UI work on 30 December 2026. HUD, main menu/character selection and reward/results/settings increments implemented. Owner live review and remaining control/audio/developer tooling scope are open. Phase 13 remains deferred.

## Scope and references
Phase 12 is the verified playable baseline (120/120 automated tests, deployed privately). Implement this UI pass before Phase 13 graphics, models, animations, VFX and audio. Preserve Eldergrove, Ironclad, run upgrades every third level, permanent character mastery, existing abilities and shrine/chest economy, wave and boss mechanics, movement and camera modes. Do not implement future realms, forms, abilities or Phase 13 assets in this pass. Use original ASHWROUGHT graphics and layouts: Megabonk is the functional reference for run progression and build visibility; Elden Ring is the secondary reference for readable boss health and serious fantasy presentation. No copied assets or near-identical proprietary interfaces.
- Megabonk: https://store.steampowered.com/app/3405340/ and https://steamcommunity.com/app/3405340/allnews/
- Elden Ring official interface guide: https://en.bandainamcoent.eu/elden-ring/news/elden-ring-starter-guide-tips-know-playing-the-game

## Owner-approved selections
| Decision | Answer | Requirement |
|---|---|---|
| 1 | B | Player health bottom centre |
| 2 | A | Run level and XP bar across top |
| 3 | A | Acquired ability section bottom left |
| 4 | B | Ability icons and names |
| 5 | A | Wave objective top centre with countdown and remaining enemies |
| 6 | A | Large boss health bar at bottom |
| 7 | B | Small health bars above damaged enemies only |
| 8 | B | Map on Tab, not a permanent minimap |
| 9 | B | Permanent Ironclad mastery in menus only |
| 10 | C | Main menu combines animated selected character with cinematic Eldergrove background |
| 11 | A | Character grid with live 3D character preview |
| 12 | B | Compact horizontal level-up upgrade cards |
| 13 | B | Simple readable upgrade descriptions, no dense before/after comparison |
| 14 | B | Animated chest reveal followed by choices |
| 15 | A | Pause menu displays entire build and detailed run statistics |
| 16 | A | Ability encyclopedia includes undiscovered abilities |
| 17 | A | Detailed end-of-run statistics and earned rewards |
| 18 | C | Combined dark fantasy pixel-art presentation and medieval metal frames |
| 19 | A | Smooth, satisfying UI transitions |
| 20 | A | Graphics, audio, controls, camera, HUD and accessibility settings |

## Screen layout and behaviour
- Top: a full-width run XP indicator with clear current run level, followed by a compact centred wave objective/countdown. Show completed wave prominently; boss encounter name and phase remain readable.
- Bottom centre: player health and vital controls; when a boss is active, place its wide health/phase bar immediately above the player bar with a visible gap. Never obscure the player, telegraphs or the ability section. Use responsive stacking when the viewport is narrow. Bottom left: owned abilities with original icons and names; innate active abilities include essential ready/cooldown state, automatic/passive status where meaningful. Overflow is inspectable in pause menu; no invented ability-slot cap. Preserve separate live health status and all existing controls. Enemy overhead bars are damaged-enemies only, with the player status available in the designated health area.
- Tab opens map (map presentation and exact pause/toggle behaviour to confirm during implementation); no permanent minimap. Use existing realm geography and landmark markers, not a copied map or invented content. Main menu and pause menu must make the distinction between temporary run level and permanent Ironclad level clear.
- Menu combines live character preview and existing cinematic environment. Character selection is a grid with a 3D preview; only Ironclad is playable for this slice, planned forms may be identified as unimplemented/locked, without implying production-ready models. Continue and new run respect existing checkpoints.
- Compact horizontal upgrade cards, clear one-line effects, rarity and choice keys; animate the chest reveal and offer the existing eligible choices, including 1–2 remaining options. Reveals are skippable and respect reduced-motion settings. Preserve actual single-choice and reward logic, no paid or repeat claims.
- Pause menu: build, equipped innate kit, automatic and passive abilities, forged runes, run stats, permanent character level/XP separately, resume, settings, save-and-leave. Encyclopedia shows implemented abilities and clearly distinguishes undiscovered vs unavailable future content. Do not create 240 icons or imply unimplemented ability effects.
- Results: survived time/wave, kills, run level, earned XP, earned coins, abilities and rank highlights, discoveries and mastery earned where accurately tracked; distinguish completed run vs defeat. Existing saves must remain compatible.
- Settings categories: Graphics, Sound, Controls, Camera, HUD and Accessibility. Wire available settings to real effects (graphics quality, volume if audio exists, key bindings when implemented, camera selection, meaningful HUD toggles, reduced motion and readable labels). Do not claim audio content or features that are not implemented; show clearly unavailable settings or defer until Phase 13.

## Permanent developer-build requirement
For every future playable release, provide two clearly labelled destinations for the same verified game version: Normal Game and Development Lab. Developer controls exist only in the lab; isolate its saves/rewards and prevent test actions from granting campaign mastery, unlocks, achievements, fragments or codex entries. Reuse the existing workshop routes and simulation rather than duplicating the game. Plan a unified lab navigation with:
- Toggle/begin or instantly select waves, spawn any implemented ordinary enemy, configure count and reset crowd.
- Instantly spawn Sentinel or Beast in their intended locations, select phase, preview every existing animation/attack, inspect health, adjust player/boss health and damage, invincibility, toggle AI.
- Equip and test any implemented ability, forge test runes, grant sandbox XP/coins and trigger upgrade/chest/shrine tests.
- Teleport to implemented landmarks, practice movement presets, test all three cameras, visual quality and effects, reset sandbox.
- Normal Game remains free of debug controls. Do not alter normal progression balance to accommodate developer tests. No future realm content, cheats outside own game or external services.

## Implementation order and verification (when authorised)
1. Audit existing UI state and rendering hooks and create original responsive visual layout/design tokens; HUD and pause menu first.
2. Main menu, character preview, settings, upgrade/chest cards, map, encyclopedia and results. Bind every interaction to the actual existing systems. Test keyboard, pointer and conflict-free Esc/Tab/1–3 controls; prevent unintended combat input while menus open. Preserve save compatibility and pixel rendering.
3. Unified developer lab entry point, isolate all persistence and verify ordinary/boss spawn, phase review, ability, wave, camera and teleport controls end-to-end.
4. Regression suite, type-check, production build, browser visual checks if available (desktop and narrow viewport, boss HUD, crowded waves, menus, reduced motion). Compare against Phase 12 baseline and record limitations. Publish separately labelled normal and dev links from matching source. Owner playtests before Phase 13.

## Approved visual reference (30 December 2026)
Owner liked the concept images and explicitly authorised HUD coding. Preserve the same atmosphere and model design direction for the future graphics/model phase, without treating concept art as shipped assets.
- [Wave HUD concept](references/hud-wave-concept.jpg)
- [Boss HUD concept](references/hud-boss-concept.jpg)
- [Character menu concept](references/character-menu-concept.jpg)
Original generated mock-ups, downscaled reference copies stored in the Mind Bank; full-size originals were presented to the owner. Concept values, text and positions are illustrative, not gameplay balance changes. See [Art Bible](Art-Bible.md).

## First HUD increment
- Live HUD uses antique brass-framed dark steel panels, gold run XP, vermilion health, a top-centre wave quota/remaining/countdown with completion, bottom-centre HP and boss bar, bottom-left original ability sigils and names/real cooldown state. Permanent character mastery moved into menus. Ordinary health tags only appear for living damaged enemies. Existing combat simulation, wave timings and progression unchanged.
- Pause (Esc) freezes simulation and exposes real build, run stats and ranks, separate permanent character stats, graphics quality and camera cycling. Tab map freezes gameplay and renders actual Eldergrove terrain, trails, river, landmarks and consumed sites; separate boss arena map. Secret locations are not explicitly marked. All normal save-and-leave behaviour preserved; input cleared at transitions.
- Unified Development Lab links existing workshops plus live HUD sandbox (select any wave 1–40, spawn Sentinel or Beast instantly, invincibility). HUD sandbox uses a separate in-memory journal; gameplay and rune mastery writes are disabled in practice. Boss workshop also has direct Beast spawn. Not all future debug controls described above have been built.
- No Phase 13 geometry, textures, graphics, sound or animations changed; concept art is a reference, not an in-engine screenshot. Remaining full menu, character grid, chest animation, results, encyclopedia and complete settings work belongs to later authorised UI increments.

Verification: TypeScript and Vite production build pass (existing bundle-size warning); 123/123 regression tests pass. Live WebGL browser QA unavailable: local Chromium executable wrapper lacks its binary. Reference screenshots are concept art, not live-game evidence. Owner review required.

Published privately as Eldergrove site version 5, deployment succeeded. [Normal Game](https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/) · [Development Lab](https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/?test=dev) · [Live HUD sandbox](https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/?test=hud). Verified implementation commit: 4b5b95395824dc2d2d2dec8d9b13d5f649d6ca20. No debug controls in normal campaign.


## Second increment — main menu, character selection and typography
Owner asked to fix the missing main/character menus and replace generic-looking text. Screen hierarchy now follows the previously approved [character concept](references/character-menu-concept.jpg), with serious fantasy presentation and compact game-first readability inspired by the references, not a reproduction of the proprietary interfaces.
- Home, Characters, Codex, Records and Settings are functional navigable pages. Home exposes new run, continue and saved checkpoint; replacing an existing run requires explicit confirmation. No campaign mechanics changed.
- Character screen shows the actual twelve-form planning roster, only Ironclad selectable, eleven future forms clearly marked unavailable with muted existing original sigils. Ironclad portrait is a cropped part of the owner-approved original concept, distinct from the rotatable live rig in the rendered Eldergrove scene. Model framing adjusted; no model or animation assets changed. Pointer drag and accessible rotation buttons work through the existing rig preview. Mastery progress uses the authoritative thresholds, and kit options use real mastery gates.
- Codex lists the 20 implemented universal abilities, with actual descriptions and rarities, and current rune discoveries. Records combines real achievements and checkpoint statistics. Settings exposes existing graphics quality, camera and controls; no fake audio or accessibility options.
- Bundled SIL OFL 1.1 Noto Serif Display and Noto Sans WOFF subsets (original system package /usr/share/fonts/truetype/noto, license in public/licenses/noto-fonts.txt), applied across menu, HUD and rewards; no external font service. Restrained brass and charcoal panels; clear hierarchy and fewer decorative all-caps labels.
- TypeScript + final Vite production build pass; 126/126 sequential regression tests pass, including the existing live-scene camera regression and new roster/kit/mastery threshold checks. Browser WebGL QA unavailable because no browser executable is installed. Owner review still required. The full Phase 12.5 reward/results/settings feature scope remains open. Phase 13 remains deferred.


## Third increment — reward, results and accessibility UI
- Existing run upgrade choices now appear as compact horizontal cards with original sigils, actual effects, next rank and number keys. Chests use the real free single-choice reward, with a short skippable opening animation and immediate reveal under reduced motion; the cards handle fewer than three eligible options. No altered upgrade cadence, rewards, prices or wave/boss balance.
- Campaign defeat and completion open a dedicated results screen with cleared wave count, survived time, damage, kills, run level and XP, actual collected and remaining coins, earned character XP, level, chest/discovery counts, owned abilities, runes, rank upgrades and first-fragment status. Last result is saved in the existing journal and summarised in Records. New run returns to character selection; Main menu returns to Home. Old checkpoint counters default to unknown and display “Not tracked” rather than invented totals.
- Ability discovery records actual acquired implemented abilities persistently, never grants abilities; borrowed/sandbox abilities cannot add discoveries. Codex distinguishes discovered and undiscovered implemented abilities.
- Main and pause settings share functional graphics, camera presets, damage-number toggle, enemy health labels toggle, ability-panel toggle, larger interface text, and reduced motion; UI preferences persist locally. Audio controls remain deferred to Phase 13; current controls are shown without pretending remapping or controller support exists.
- HUD sandbox now offers real upgrade and chest tests and isolated defeat/victory result demos in addition to wave selection, boss spawning and invincibility. It uses the same gameplay and UI, no campaign saves or progression writes. Other workshop routes remain available.
- No new character models, maps, music, animation assets or future abilities. Phase 13 must wait for owner UI review. Additional full developer controls from the original plan and configurable bindings/audio remain outstanding.

Verification: TypeScript and production Vite build passed (existing large-chunk warning); **130/130** sequential automated tests passed. New targeted tests covered one remaining chest ability, one-choice behaviour, legacy checkpoint counters, results history, discovery and settings persistence, and normal-game denial of sandbox controls. Full campaign clear and both sandbox result routes exercised with Babylon NullEngine. Live WebGL visual inspection still unavailable (Chromium wrapper missing browser binary); owner needs to review rendered menus, cards, scaling and animation.

Private playtest version 6 deployment succeeded, source commit `e1c243fc4a0a977f82388d5a11935ec18a36b2e5` in the separate Site repository. [Normal Game](https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/) · [Characters](https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/?menu=characters) · [Development Lab](https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/?test=dev) · [HUD and UI sandbox](https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/?test=hud). Both routes use the same shipped build. No public sharing changes.
