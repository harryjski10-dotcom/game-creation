# Stage 9 — Exploration and Rune Forging

Implemented for player review; Stage 10 is not started. Preserve the original Eldergrove terrain, all 18 free chest sites, movement presets, XP values, milestone interval, enemy stats, spawn director and innate sword controls. Original landmark geometry improved without relocating the four landmark categories.

## Normal run

Approach a station within 3.8 m, on the same accessible height and with line of sight. Press B or click the contextual button. Chests take priority if both prompts coincide. Station and Codex dialogs pause the simulation; the actual nearby station is revalidated on each action. Close the panel to continue. Prices use earned run coins only. All purchases are deterministic.

| Location | Count | Current provisional effect |
| --- | ---: | --- |
| Shrine | 4 | One free blessing at each: attack damage, max HP, speed or pickup radius. |
| Forge | 2 | 12 coins per recipe; requires both earned sources; each recipe once per run globally. |
| Healing spring | 3 | Free full heal once per spring per run; cannot waste it at full health. |
| Merchant | 2 | 6-coin 50 HP draught; 10-coin +15% damage rank; 10-coin +30 max/current HP. One purchase of each item per stall. |
| Hidden landmark | 3 | Discover within 4 m with clear sight, receive five coins once per run. |

Rune interactions are automatic (no additional combat controls):
- Solar Collapse — Fireball + Gravity Well: the original well gathers enemies then emits an expanding fireburst, striking each eligible enemy once; echo copy cannot generate another collapse.
- Glacial Orbit — Frost Storm + Crescent Blade: extra opposing frost blade; both slow enemies.
- Blazing Velocity — Swift Step + Ember Trail: trail damage and radius increase proportionally as movement rises between 5 and 11 m/s.

The six original ingredients remain owned. No permanent run-power increase or random paid reward. Codex discovery uses a small validated browser-local record separate from mastery; Stage 11 should migrate it into durable saves and add checkpoints. Clearing browser data may lose the record. Practice/ability tests do not save progress. Normal reset clears temporary run benefits, purchases, forge powers and discoveries; permanent Codex entries remain.

## Isolated exploration lab

Open ?test=exploration#exploration. Ironclad begins wounded, beside Ember Anvil, with 100 test coins and six recipe ingredients. Use B to open the forge, click recipes, then Return to game. Select any of the 11 stations or three secrets and Visit location to inspect the existing world. Test forged effects moves to Foxglove Downs and starts a 30-enemy combat fixture without clearing your test build. Reset trial restores starter test resources. No trial teleports, seeded resources or saved trial progress in normal gameplay.

## Validation

99 serial Node tests passed, zero failed or skipped. Type-check and production build passed (existing Vite chunk-size warning). Tests cover all 11 station and three discovery approaches in the actual map, blocked sight/height, double-spend prevention, missing ingredients, borrowed abilities, healing, merchant transactions, codex persistence, all three synergies, controlled recursion, and run reset. Existing chest, progression, combat and movement regression tests passed. 200-agent simulation median/p95 1.71/3.85 ms (CPU simulation only; not frame rate).

Temporary managed browser NullEngine build: successfully forged all three (100 → 64 coins; six source abilities retained), verified Codex marks all three active and practice is not saved, travelled to Wayfarer's Stall, bought herbal draught once (64 → 58 coins, 90 → 140 HP), used Silver Spring free (160/160 HP), and launched a 30-enemy test while preserving all three runes. Workshop layout inspected; renderer fallback is excluded from production. Actual WebGL visuals, play feel and live FPS remain player-review items. No dependencies added.

## Recorded future combat feedback — not implemented in Stage 9

The future run director should start with a single low-threat Hollowling encounter, then build into groups of that same enemy and later introduce mixed types, including ranged Thornstalkers. Early sword damage should require several hits against a baseline enemy; progression should eventually enable one-hit defeats against weaker enemies. Innate attack starts in manual mode and may be toggled to automatic whenever desired; universal abilities continue to activate on their own. Existing ranged attack logic is present and must be verified in the future tuning pass. Do not change Stage 9 combat to implement this yet. The initial playable prototype retains Ironclad; the previously agreed full-game roster is unchanged until reviewed.
