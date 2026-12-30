# Stage 12 · Interfaces in review

[Mind Bank](INDEX.md) · [Roadmap](Roadmap.md) · [Campaign](Stage-11.md)

The owner requested a private playable build before the original Ironclad revision and then authorised Stage 12. Both private deployments succeeded at https://ashwrought-eldergrove.cutemerit1024.chatgpt.site . The second includes the revised character and menu.

- Main route opens a live, rotatable Ironclad preview. Preview frames advance the idle rig without stepping the campaign. Play → Begin run. Save & leave or H returns to the menu. Continue restores a valid local checkpoint.
- Characters offers the existing three kit choices and mastery requirements. Statistics show mastery, first fragment and active checkpoint. Achievements reflect existing milestones. Rune Codex uses discovered recipes. Settings controls graphics and links to workshops. Existing reward cards retained with new borders. The encounter HUD adds boss health.
- No additional forms, maps, music or new abilities. Four independent ability slots remain dependent on the character ability catalogue. No Stage 13 work.
- Production build passed with pre-existing chunk warning. Sequential 113/113 including model normals and preview camera checks. Headless simulation only. Private sign-in blocked cloud browser review. Next verify menu layout, loadout, reload, encounter HUD and combat readability on the player's browser.

## Player feedback revision · 30 December 2026

Owner requested clear, easier waves, better enemy introductions and movement, two-hit goblins, health bars above names, working sword upgrades and abilities, and an updated playable build. Keep the existing bosses and map as-is. This explicitly supersedes hidden/time-driven waves in Stage 11 and earlier round design.

- Eldergrove has 40 finite defeat-counted waves; quota starts at 4 and rises by 1 per wave to a cap of 20. Early waves have at most three concurrent enemies, slower actions, reduced damage, and one attack reservation. Four-second respite and +10 HP after every completed wave. Existing Sentinel after 20, 12-second sanctuary and Beast gateway after 40 remain.
- Wave introductions: Hollowling (goblin), Duskfang, Barkbound, Thornstalker, Blightwisp, Ruinboar, Sporekeeper; one added each wave from 1 to 7, with the new role seeded first. Later waves mix them. The objective displays quota, remaining enemies, completed wave, countdown and each new role.
- Two normal base sword hits defeat the 50 HP campaign Hollowling. Existing workshops retain their earlier enemy HP and progression settings. Guaranteed free automatic ability choice after wave one if none owned; campaign blessings every two levels (previously five). Innate damage, upgrade rank, automatic skills and cooldowns are visible in the expanded ability panel. Passive/cooldown effects tick during peace.
- Shared small/large-agent flow grids check traversable links, including diagonals, with local obstacle steering and attack gating. Stranded campaign actors are moved to a reachable nearby position after prolonged lack of progress or excessive distance; identity, HP and type preserved. Boss patterns and models unchanged.
- World-projected health bars above names for Ironclad, nearby foes and bosses; bounded display and overlap handling. Existing checkpoints migrate old elapsed-wave offsets to finite-wave boundaries; save current defeat count and respite. Resume reconstructs remaining foes rather than their exact positions.
- Verification: TypeScript and production build passed (existing large-chunk warning); 116/116 sequential regressions. Actual first wave cleared in NullEngine with four defeats, health above 100, free ability choice and resumed intermission; unit tests cover two-hit Hollowling, Warborn damage, all seven introductions, single early attack slot, wall routing and recovery without lost HP. Existing boss traversal and all workshop regressions pass. Browser visual/framerate and full naturally played 40-wave difficulty remain owner playtest items; local Chromium launcher has no executable. No Stage 13 work or new assets.
