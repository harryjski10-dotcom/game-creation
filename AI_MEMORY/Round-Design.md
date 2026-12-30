# ASHWROUGHT — Round & Map Design
Status: planning baseline; no implementation. Asset listings verified 2026-12-30; downloads and engine imports not tested. Map choices delegated by user. Read existing roadmap, Story-Lore and character specifications before implementation.

**Eldergrove revision:** [Stage 12 player feedback](Stage-12.md) supersedes the invisible/time-driven wave rule for the active realm. Future realms still unimplemented.

## Locked rules
Preserve Eldergrove map, enemies and bosses. Match its actual map footprint (provisional 300 × 300 world units). All five new maps use fixed terrain with randomised loot and eligible encounter locations. Continuous invisible waves: start with one basic enemy type, increase density and introduce existing or future enemy varieties gradually. Around wave 20 pause ordinary spawning, play a short midway encounter introduction, resolve encounter, award rewards and allow upgrades in a brief peaceful interval. Resume waves 21–40, then unlock the discoverable main gateway when requirements are met. Main encounter is a separate future design dependency. On completion collect fragment, show brief Seal transition, carry XP, coins and upgrades forward. Target 10–15 minutes excluding main encounter; tune thresholds rather than force deadlines. XP and coin drops use existing systems. Do not invent enemy types, bosses, arenas, abilities or a seventh realm.

## Map construction standard
Use coordinates x,z in [0,300] as provisional planning grid, north = increasing z; rescale to actual Eldergrove footprint. All locations below are proposed design anchors, not existing geometry. Provide broad connected loops, multiple routes to landmarks, readable boundaries, optional elevation and ground-level access for all characters. Hoverboard routes should be continuous and smooth; optional wall-running surfaces must not gate progression. Preserve camera visibility. Use existing renderer, material conventions and collision systems. Build terrain to fit gameplay; do not simply scale decorative models to 300 units. Reserve encounter-compatible clearings without designing arenas. Arrival sequence is short and skippable; use approved lore. Gate visible or discoverable early, locked until progression. Environmental cues lead to midway encounter; marker fallback if needed. Randomise within tested reachable sockets. Support revisits and Endless Survival, including future roaming boss integration, without replaying campaign unlocks.

## Realm 1 — Eldergrove
Existing content unchanged. Reuse current layout and models. Verify current progression implementation against global rules; do not change existing assets or encounter designs. If progression changes are needed, isolate them in shared systems and respect roadmap.

## Realm 2 — The Fallen Crown
Ruined medieval capital; ochre stone, faded banners, muted green overgrowth. Arrival (150,25), central royal plaza (150,150), western market (65,145), eastern residential district (235,150), elevated northern ramparts (150,250). Gate anchor (150,275). Midway candidate clearings in market, plaza and outer courtyard. Broad ring road plus cross streets; optional ramps to rooftops and walls. Keep buildings mostly exterior, with open sightlines. Use A1/A2/A3; create damaged variants, rubble and royal architecture from modules. No complete city map is claimed. Story: united kingdom history through existing lore motifs.

## Realm 3 — Hollowmere
Flooded settlement, muted teal water, moss and weathered wood. Arrival (35,35), central raised village (150,150), western reed islands (55,170), eastern flooded settlement (235,155), northern ancient waterway (150,250). Gate (260,265). Midway sockets on broad dry islands and village square. Multiple wide bridges and shallow traversable routes; avoid narrow mandatory crossings or forced swimming. Use A2/A3/A4/A5. Create custom water plane, island terrain, raised foundations and bridge variants. Story: spread of corruption.

## Realm 4 — Frostpeak
Snowy mountain province; cool blue shadows, white snow and warm sanctuary lights. Arrival (150,25), lower valley (150,85), western switchback (55,155), eastern frozen terraces (235,150), upper sanctuary (150,245). Gate (150,275). Midway sockets on valley and broad terraces. Two gradual routes to upper plateau, optional steep shortcuts, no mandatory jumping. Use A4/A5/A6; custom snow terrain, ice and rune sanctuary meshes. Story: imprisoned god and guardian history.

## Realm 5 — The Deep Below
Large cavern system; dark slate, violet and cyan crystals, clear illuminated paths. Arrival (150,25), central crystal chamber (150,150), west gallery (55,150), east rune chamber (245,150), north passage (150,245). Gate (150,275). Midway sockets in wide chambers. Ring of wide connecting passages and alternate links; ceilings fade or hide if camera is obstructed. Use A6/A7/A5; custom crystal clusters and large cavern shell, avoid repetitive small tiles. Story: route towards prison.

## Realm 6 — Ashenreach
Volcanic plains and monumental prison architecture; charcoal basalt, warm amber and ash-grey. Arrival (150,25), central ash plain (150,140), western basalt terraces (55,150), eastern ruined causeway (245,150), northern prison approach (150,245). Gate (150,275). Midway sockets on stable broad platforms. Multiple safe ground routes around lava; optional elevated basalt paths. Use A8/A6/A5; custom monumental prison exterior only, no boss arena. Remove modern survey props from A8. Campaign completion frees guardian, unlocks additional playable form, revisits and Endless Survival. Seventh Gate remains locked.

## Asset register
All listed licences are CC0 according to source listings; verify included licence before importing. Prefer free downloads; no paid tier without approval. glTF/GLB preferred, FBX/OBJ/Blend convert if necessary. Source URLs are listing pages, not guaranteed direct archive URLs.

- A1 Quaternius Medieval Village MegaKit — https://quaternius.com/packs/medievalvillagemegakit.html — free subset; glTF/FBX/OBJ; modular architecture. Full kit paid; do not assume all 304 models free.
- A2 Quaternius Medieval Village Pack — https://quaternius.com/packs/medievalvillage.html — 44 models; FBX/OBJ/Blend; buildings and props.
- A3 Quaternius Fantasy Props MegaKit — https://quaternius.com/packs/fantasypropsmegakit.html — free subset; glTF/FBX/OBJ; environmental props only.
- A4 Quaternius Ultimate Nature Pack — https://quaternius.itch.io/150-lowpoly-nature-models — name-your-price download, 21 MB listed; FBX/OBJ/Blend; trees, rocks, snowy vegetation.
- A5 Quaternius Ultimate Stylized Nature Pack — https://quaternius.com/packs/ultimatestylizednature.html — 63 models; glTF/FBX/OBJ/Blend; rocks and vegetation. Alternate download https://poly.pizza/bundle/Ultimate-Stylized-Nature-Pack-zyIyYd9yGr
- A6 Quaternius Modular Dungeon Pack — https://quaternius.com/packs/medievaldungeon.html — 41 models; FBX/OBJ/Blend; stone architecture.
- A7 Kenney Modular Cave Kit — https://getassetpack.com/asset/oga-modular-cave-kit — third-party listing, 40 models, glTF/FBX/OBJ; follow original creator download link and verify licence.
- A8 3dassets.dev Volcano and Lava Fields — https://3dassets.dev/packs/volcano-and-lava-fields — 58 models, GLB starter scene and individual pieces; AI-generated as disclosed by provider. Demo https://3dassets.dev/demos/volcano-and-lava-fields has a 66 × 58 m walkable area; use modules to build full map, not direct scaling. If visual quality fails, create custom basalt and lava terrain using existing tools.

## Import and acceptance gates
1. Verify correct repository, roadmap stage and existing map dimensions. Read lore and character memory files.
2. Download selected free assets, record exact archive URL, creator, licence, version/hash and local path; inspect archive safely. Do not claim success if inaccessible. Use fallback modules or custom geometry; no unlicensed substitutes.
3. Import a representative asset from each pack; check scale, orientation, textures, normals, collision and renderer compatibility. Apply pixel-art materials consistent with Eldergrove, not generic low-poly appearance.
4. Build only requested realm. Greybox and test traversal before decoration. Instance repeated props, use LOD/culling and simple colliders; profile against Eldergrove on same hardware and enemy load. Avoid arbitrary performance guarantees.
5. Test all available movement presets, arrival, random sockets, encounter pause/resume, XP/coins, gateway activation, fragment transition, carried upgrades and revisit/endless hooks. Use placeholders for unimplemented enemies/bosses only in test mode; never claim complete encounters.
6. Report test results, remaining dependencies, asset register and screenshots. Update mind bank and stop at requested scope. Do not advance roadmap automatically.