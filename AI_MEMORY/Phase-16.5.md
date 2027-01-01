# Phase 16.5 playtest

Source is the Phase 16 Site, based on b2e2d5e. Preserve the existing save namespace. No progress reset required.

- A–B. Shift sprint, Ctrl dodge or character roll, X slide, G / RS hook, Y / D-pad down arsenal. Aim at the gold ring for Scrapling’s enemy hook. Use terrain to swing. The pull has a five-second cooldown and uses collision sweeps. Elite pull is halved and bosses stay put.
- C–G. All five earned slots are active. Character mastery remains independent of run level. Level 50 takes 110,000 XP and unlocks a second R choice. The 27 mastery bonus applies to both cooldowns. Select appearance and R in Characters. Only previews may show locked colours. See gameplay/expansion.ts for progression, palette and unlock data, combat.ts and signature.ts for effects.
- H. Runesmith unlocks weapons at run levels 1, 3, 5, 8, 12, 16, 20 and 25. Wheel pauses combat. Current weapon and hook cooldown are saved with campaign checkpoints. Death clears run equipment.
- I–K. 241 collectible abilities in the current source, 15 recipes. Search and filter from pause. The highest-load test staggers first casts, shares enemy lookups and caps decorative sparks. The interface is implemented directly in the game. The external Figma board remains at 16.4.
- L. Open ?test=hud for independent load tests. Choose a load to start a level 50 Endless sandbox with durable enemies. The largest load requests two roaming bosses. The sandbox does not update campaign progression. Use ?test=visual for individual movement and animation checks.

Run npm test and npm run build. tests/scene.js covers the campaign and tests/bench.js exports bench() for a browser Vite session using Babylon NullEngine. These simulations do not measure rendered graphics performance. Verify controller hardware, long-session memory, animation polish, movement on irregular ground and real GPU frame rates during playtesting. Several transformations, weapon finishers and summoned copies use shared procedural effects and simplified rigs.
