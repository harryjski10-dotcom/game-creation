# Phase 16 — Eldergrove playtest
31 December 2026 · [Private build](https://ashwrought-phase16.cutemerit1024.chatgpt.site/) · GitHub branch ashwrought/stage11-eldergrove

## 16A–B · Scope and abilities
Use the Phase 15E models. The owner's later count supersedes the 240 proposal. 23 existing powers plus 217 additional register entries and Banana Boomerang give 241. The 218 additions use family rules and ten attack patterns in inscriptions.ts and resonance.ts. The original effect column is provisional. Many names now describe simplified combat variations instead of bespoke effects. Each paired new ability gains 35% damage when its indicated partner is owned. Rewards weight complementary picks. Eight forge recipes retain both ingredients. No purchases or new dependencies.

## 16C · Forms
Two starters and ten unlocks. Choose which one of five passives to omit before play. Each form has one signature effect with five shared trigger and bonus combinations. Triggers share a two-second recovery. Manual actions remain on existing controls. Mastery adds four HP every five levels. Original models retained. Attack easing, guard transitions and turning adjusted.

## 16D–E · Campaign and Endless
Campaign keeps the existing terrain, 40 quotas, Sentinel after wave 20, sanctuary, north gate, Beast and fragment exit. Endless uses the same world with no quota breaks, up to 22 active foes, elite health and damage buffs, increasing pace and HP, a reward every four waves and alternating Sentinel and Beast encounters every eight. Death records time and form XP. Leaving early abandons Endless. A campaign checkpoint survives an Endless run. Both use browser-local storage. The private playtest origin has its own saves separate from v12.

## 16F–G · Progression and presentation
Choose one stat and one relic every three run levels. Merchant scrolls cost 14 run coins. Player level aggregates permanent form XP in 500 XP steps. Discoveries unlock Codex entries. There is no separate permanent ability shop. Retro and Smooth retained. Original procedural banana mesh and glyphs authored here, no external asset licence needed. Magic cues modify the existing original Web Audio synthesis. Existing music, fonts and model provenance remain in Audio-Design, public/licenses and Character-Assets.

## 16H · Evidence and limits
- npm run build passed with the existing large chunk warning. Node regression suite passed 176/176. Two further targeted tests passed for 10,000 director waves and 600 simulation ticks with every power equipped. These are bounds checks, not long WebGL sessions.
- Babylon NullEngine exercised forms, cameras, checkpoints, campaign completion, two Endless bosses, defeat, records and reload. Progression tests accelerate waves and boss damage. Catalogue test checks names and icons for 241, individual triggered casts for all 218 new entries, plus existing regression coverage. It does not certify every combination.
- Owner-only Sites deployment succeeded. Cloud Chrome loaded the page but reported WebGL unavailable. Local Chromium executable missing. Full live menu-to-results QA, physical controls, visual and audio acceptance, real-time balance and 10–15 minute pacing remain open.
- Future polish includes aligning simplified effects with the design register, richer per-form talents, further map and navigation refinement and testing extended runs on hardware. No new realm or replacement models. No changes to the previous private site.
