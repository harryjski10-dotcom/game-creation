# ASHWROUGHT — Enemy Design

Status: PROPOSED / planning only. No game code, repository or Phase 10 changes.

## Established constraints

Eldergrove remains unchanged, including its existing enemies and bosses. Five subsequent realms follow the established order. 40 invisible waves, approximately 300 × 300 game units, 10–15 minutes excluding boss encounters; upgrades carry forward. Ashen Echoes support replay. Seventh Gate excluded. Exact existing enemy IDs, character asset register and engine specifications were not recovered; reconcile against repository before implementation. Realm histories below are proposed interpretations, not replacements for Story-Lore.md.

## Roster and custom model register

All 50 entries below are original proposed designs. Each has a custom-model fallback; candidate asset packs are not confirmed individual matches. Wave numbers are first eligible appearance, not mandatory spawn events. Rewards are provisional normalized XP/coin units.

### Realm 2: The Fallen Crown

Royal enchantments corrupted into restless guardians. Palette: antique gold, slate, burgundy.

| Enemy | Tier | First wave | Model silhouette / rig | Fictional behaviour | XP / coins |

|---|---|---:|---|---|---:|

| Crown Husk | Basic | 1 | broken crown and narrow armour; humanoid | Steady pursuit with clear contact feedback. | 1 / 1 |

| Court Wisp | Basic | 4 | floating lantern and torn pennant; floating | Slow drifting or rolling approach; easily cleared. | 1 / 1 |

| Royal Hound | Advanced | 7 | bronze collar and angular body; quadruped | Quick movement in short readable bursts with recovery pauses. | 2 / 1 |

| Bannerbound | Advanced | 10 | tall trailing banner; humanoid | Alternates movement and stationary magical pulses with visible anticipation. | 2 / 2 |

| Bell Keeper | Specialist | 13 | bell-shaped torso; humanoid | Creates temporary marked magical zones that expire automatically. | 3 / 2 |

| Gilded Shell | Advanced | 16 | wide plated shoulders; construct | Slow durable presence; clear stagger and recovery. | 3 / 2 |

| Rune Herald | Specialist | 22 | ring of royal sigils; floating | Periodic visible aura affecting nearby fictional enemies; effect capped and non-stacking. | 4 / 2 |

| Throne Fragment | Specialist | 27 | asymmetric carved stone; construct | Alternates active and dormant states; obvious colour and pose changes. | 4 / 3 |

| Crown Revenant | Elite | 31 | oversized crown and ivory trim; humanoid | Enhanced version of its base family; distinct outline and longer recovery. | 12 / 6 |

| Palace Colossus | Elite | 36 | ornate broad stone frame; construct | Durable elite with slow movement and a clearly marked magical pulse. | 18 / 9 |

Elite variants reuse the corresponding humanoid or construct rig. Keep palette accents and outline distinctive; do not rely on colour alone.

### Realm 3: Hollowmere

Marsh life transformed by submerged runes. Palette: teal, moss, amber.

| Enemy | Tier | First wave | Model silhouette / rig | Fictional behaviour | XP / coins |

|---|---|---:|---|---|---:|

| Mireling | Basic | 1 | reed-covered narrow body; humanoid | Steady pursuit with clear contact feedback. | 1 / 1 |

| Bog Glob | Basic | 4 | rounded translucent moss shell; blob | Slow drifting or rolling approach; easily cleared. | 1 / 1 |

| Reed Hopper | Advanced | 7 | long frog-like legs; quadruped | Quick movement in short readable bursts with recovery pauses. | 2 / 1 |

| Fen Lantern | Advanced | 10 | hanging luminous seed pod; floating | Alternates movement and stationary magical pulses with visible anticipation. | 2 / 2 |

| Sporecap | Specialist | 13 | wide mushroom cap; humanoid | Creates temporary marked magical zones that expire automatically. | 3 / 2 |

| Mud Shell | Advanced | 16 | rounded clay plates; construct | Slow durable presence; clear stagger and recovery. | 3 / 2 |

| Mist Weaver | Specialist | 22 | layered mist ribbons; floating | Periodic visible aura affecting nearby fictional enemies; effect capped and non-stacking. | 4 / 2 |

| Marsh Crawler | Specialist | 27 | low segmented reed shell; crawler | Alternates active and dormant states; obvious colour and pose changes. | 4 / 3 |

| Ancient Sporecap | Elite | 31 | layered giant cap; humanoid | Enhanced version of its base family; distinct outline and longer recovery. | 12 / 6 |

| Mireheart | Elite | 36 | broad root and mud body; construct | Durable elite with slow movement and a clearly marked magical pulse. | 18 / 9 |

Elite variants reuse the corresponding humanoid or construct rig. Keep palette accents and outline distinctive; do not rely on colour alone.

### Realm 4: Frostpeak

Ancient mountain guardians frozen around corrupted runes. Palette: ice blue, ivory, dark navy.

| Enemy | Tier | First wave | Model silhouette / rig | Fictional behaviour | XP / coins |

|---|---|---:|---|---|---:|

| Rime Husk | Basic | 1 | thin frost-covered coat; humanoid | Steady pursuit with clear contact feedback. | 1 / 1 |

| Snow Wisp | Basic | 4 | snowflake halo; floating | Slow drifting or rolling approach; easily cleared. | 1 / 1 |

| Glacier Lynx | Advanced | 7 | angular feline silhouette; quadruped | Quick movement in short readable bursts with recovery pauses. | 2 / 1 |

| Icicle Hopper | Advanced | 10 | pointed crystal legs; crawler | Alternates movement and stationary magical pulses with visible anticipation. | 2 / 2 |

| Frost Bell | Specialist | 13 | inverted crystal bell; floating | Creates temporary marked magical zones that expire automatically. | 3 / 2 |

| Icebound | Advanced | 16 | wide translucent ice plates; construct | Slow durable presence; clear stagger and recovery. | 3 / 2 |

| Drift Spirit | Specialist | 22 | long drifting scarf; floating | Periodic visible aura affecting nearby fictional enemies; effect capped and non-stacking. | 4 / 2 |

| Avalanche Shell | Specialist | 27 | rounded layered snowstone; construct | Alternates active and dormant states; obvious colour and pose changes. | 4 / 3 |

| Aurora Warden | Elite | 31 | prismatic crest; humanoid | Enhanced version of its base family; distinct outline and longer recovery. | 12 / 6 |

| Glacier Titan | Elite | 36 | towering stepped ice slabs; construct | Durable elite with slow movement and a clearly marked magical pulse. | 18 / 9 |

Elite variants reuse the corresponding humanoid or construct rig. Keep palette accents and outline distinctive; do not rely on colour alone.

### Realm 5: The Deep Below

Mineral life altered by the ancient rune network. Palette: violet, charcoal, copper.

| Enemy | Tier | First wave | Model silhouette / rig | Fictional behaviour | XP / coins |

|---|---|---:|---|---|---:|

| Shardling | Basic | 1 | small crystal crown; humanoid | Steady pursuit with clear contact feedback. | 1 / 1 |

| Cave Glob | Basic | 4 | rounded mineral gel; blob | Slow drifting or rolling approach; easily cleared. | 1 / 1 |

| Quartz Skitter | Advanced | 7 | low six-legged crystal body; crawler | Quick movement in short readable bursts with recovery pauses. | 2 / 1 |

| Echo Moth | Advanced | 10 | broad angular wings; floating | Alternates movement and stationary magical pulses with visible anticipation. | 2 / 2 |

| Rune Lens | Specialist | 13 | single faceted central lens; floating | Creates temporary marked magical zones that expire automatically. | 3 / 2 |

| Basalt Shell | Advanced | 16 | heavy dark rock plates; construct | Slow durable presence; clear stagger and recovery. | 3 / 2 |

| Resonator | Specialist | 22 | tall tuning-fork silhouette; construct | Periodic visible aura affecting nearby fictional enemies; effect capped and non-stacking. | 4 / 2 |

| Geode Walker | Specialist | 27 | open geode torso; humanoid | Alternates active and dormant states; obvious colour and pose changes. | 4 / 3 |

| Prism Warden | Elite | 31 | large refracting crest; humanoid | Enhanced version of its base family; distinct outline and longer recovery. | 12 / 6 |

| Deep Monolith | Elite | 36 | stacked basalt pillars; construct | Durable elite with slow movement and a clearly marked magical pulse. | 18 / 9 |

Elite variants reuse the corresponding humanoid or construct rig. Keep palette accents and outline distinctive; do not rely on colour alone.

### Realm 6: Ashenreach

Prison enchantments and ash animated by the imprisoned god. Palette: obsidian, ember orange, pale ash.

| Enemy | Tier | First wave | Model silhouette / rig | Fictional behaviour | XP / coins |

|---|---|---:|---|---|---:|

| Ash Husk | Basic | 1 | cracked charcoal mask; humanoid | Steady pursuit with clear contact feedback. | 1 / 1 |

| Cinder Glob | Basic | 4 | rounded ember core; blob | Slow drifting or rolling approach; easily cleared. | 1 / 1 |

| Ember Hound | Advanced | 7 | dark angular body and glowing seams; quadruped | Quick movement in short readable bursts with recovery pauses. | 2 / 1 |

| Ash Moth | Advanced | 10 | ragged ash wings; floating | Alternates movement and stationary magical pulses with visible anticipation. | 2 / 2 |

| Seal Lantern | Specialist | 13 | broken rune ring; floating | Creates temporary marked magical zones that expire automatically. | 3 / 2 |

| Obsidian Shell | Advanced | 16 | wide black glass plates; construct | Slow durable presence; clear stagger and recovery. | 3 / 2 |

| Cinder Choir | Specialist | 22 | three orbiting masks; floating | Periodic visible aura affecting nearby fictional enemies; effect capped and non-stacking. | 4 / 2 |

| Prison Fragment | Specialist | 27 | floating architectural slabs; construct | Alternates active and dormant states; obvious colour and pose changes. | 4 / 3 |

| Seal Revenant | Elite | 31 | large fractured halo; humanoid | Enhanced version of its base family; distinct outline and longer recovery. | 12 / 6 |

| Ashen Monolith | Elite | 36 | massive prison-stone frame; construct | Durable elite with slow movement and a clearly marked magical pulse. | 18 / 9 |

Elite variants reuse the corresponding humanoid or construct rig. Keep palette accents and outline distinctive; do not rely on colour alone.

## Universal wave schedule

1–5: basic introduction; begin with one weak enemy and gradually build density. 6–10: introduce mobility. 11–15: introduce clearly telegraphed magical specialists. 16–20: mixed groups and durable enemies. 21–25: introduce aura specialists; preserve existing mid-round unlock threshold. 26–30: all standard families eligible. 31–35: first elite. 36–40: second elite and mixed roster. Preserve existing gateway and boss activation logic; reduce ordinary spawns during boss encounters as established. No new boss designs.

## Rewards and scaling

XP/coin values are relative units, not final economy values. Calibrate against Eldergrove and existing upgrade curves. Start realm difficulty from current player progression rather than resetting upgrades. Increase variety before density; cap concurrent specialists and elites. Use deterministic test seeds and measure frame time, reward rate, visibility and completion time. Do not multiply rewards and health blindly between realms.

## Candidate public asset pack listings (reverification required)

Creator: Quaternius. Previously recorded candidate packs reportedly advertise CC0 and free commercial use, animated models and download controls. Actual archive downloads, exact included model names, individual clips, rigs and engine import have not been verified. OBJ does not retain skeletal animation. Prefer FBX or glTF where supplied.

| ID | Pack / exact listing URL | Advertised formats | Advertised animation | Candidate use |

|---|---|---|---|---|

| A | [Ultimate Monsters](https://quaternius.com/packs/ultimatemonsters.html) | FBX, OBJ, Blend; glTF listed in metadata | 50 animated monsters; exact clips unknown | All monster families |

| B | [Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html) | FBX, OBJ, glTF, Blend | 12 animals, 12+ animations each, including walk, jump and gallop | Quadrupeds |

| C | [Ultimate Animated Character Pack](https://quaternius.com/packs/ultimatedanimatedcharacter) | FBX, OBJ, Blend | 50+ animated characters; exact clips unknown | Humanoids |


| E | [Easy Enemy Pack](https://quaternius.com/packs/easyenemy.html) | FBX, OBJ, Blend | 5 animated enemies; exact clips unknown | Alternative monster bases |

## Per-enemy candidate asset mapping

Every entry is assigned candidate packs by its rig in the roster above. Humanoid: C/A; quadruped: B/A; floating: A/E; blob: A or custom; crawler: A/E; construct: A or custom. These are pack-level candidates, not verified individual assets. No individual model is marked approved.

## Custom model specifications and adaptation

For every enemy, use its named silhouette, realm palette and rig from the roster. Humanoid: shared biped skeleton, distinct head and torso meshes. Quadruped: four-leg rig, articulated neck and tail where appropriate. Crawler: low body and paired articulated legs. Floating: central root, optional orbiting attachments. Blob: squash/stretch mesh with central pivot. Construct: segmented rigid plates and shared root or biped rig.

Provisional scale relative to player height: basic 0.65–1.0; advanced 0.8–1.3; specialist 0.8–1.4; elite 1.5–2.0. Use grounded feet or intentional floating offsets. Suggested texture starting point 64–128 px per standard enemy atlas, 128–256 for elites, subject to existing pixel-rendering pipeline. Use crisp texel density, limited emissive accents, readable silhouettes, consistent material response and no excessive particles.

Required animation set: idle, locomotion, magical action anticipation/active/recovery, reaction and disappearance. Add rig-specific hop, float or squash only where necessary. Reuse compatible clips and verify loop seams, pivots, scale and animation retargeting. No graphic injury effects.

## Outstanding checks before implementation

- Retrieve exact Eldergrove enemy IDs, character design register, round/map document and engine specifications.
- Inspect individual asset pack contents and actual download access; record exact filenames, creator, licence evidence and clip list for each selected model.
- Verify commercial licence at download time, import, rig compatibility, textures, performance and visual match.
- Replace unsuitable candidates with the custom model specification.
- Reconcile wave thresholds, rewards, enemy cap and progression with existing code.
- Do not implement or change Phase 10.

## Integration

Suggested destination AI_MEMORY/Enemy-Design.md. Add index entry only when authorised to integrate into repository. Preserve existing files and resolve conflicts before future implementation.

## Binding revision: serious enemies and low-effort production

Exclude cute, chibi, mascot-like and cartoonish models, including the previously suggested Cute Animated Monsters pack. Serious dark fantasy is mandatory; pixelisation alone does not make an unsuitable model acceptable. Prefer existing animated, commercially usable models with minimal mesh edits. Adapt proposed enemy designs to suitable assets while preserving realm lore and gameplay identity. Target 12–18 shared base models, not a hard quota.

Use data-driven fictional moveset presets: melee, heavy, ranged magic, charge, swarm, caster, support, summoner, floating and elite modifier. Reuse compatible animation clips and controllers; vary magical effect, cadence, movement speed, size and recovery. Avoid bespoke animation or AI unless necessary. Each enemy requires a separate configuration record. Ranged enemies should share a common magical projectile controller.

### Per-enemy provisional configuration

| Enemy | Relative height | Preset | Required animation variation |
|---|---:|---|---|
| Crown Husk | 0.90× | Melee | Short action and recovery |
| Court Wisp | 0.55× | Swarm / floating | Drift or roll loop |
| Royal Hound | 0.80× | Charge | Burst locomotion and rest |
| Bannerbound | 1.10× | Ranged magic | Shared cast and projectile effect |
| Bell Keeper | 1.20× | Caster | Cast and persistent magical zone |
| Gilded Shell | 1.60× | Heavy | Slow action and stagger |
| Rune Herald | 1.00× | Support | Aura pulse and idle |
| Throne Fragment | 1.30× | Caster / dormant | Dormant-to-active pose and pulse |
| Crown Revenant | 1.60× | Elite melee | Base melee clips with distinct magical pulse |
| Palace Colossus | 2.00× | Elite heavy | Base heavy clips with extended magical pulse |
| Mireling | 0.90× | Melee | Short action and recovery |
| Bog Glob | 0.55× | Swarm / floating | Drift or roll loop |
| Reed Hopper | 0.80× | Charge | Burst locomotion and rest |
| Fen Lantern | 1.10× | Ranged magic | Shared cast and projectile effect |
| Sporecap | 1.20× | Caster | Cast and persistent magical zone |
| Mud Shell | 1.60× | Heavy | Slow action and stagger |
| Mist Weaver | 1.00× | Support | Aura pulse and idle |
| Marsh Crawler | 1.30× | Caster / dormant | Dormant-to-active pose and pulse |
| Ancient Sporecap | 1.60× | Elite melee | Base melee clips with distinct magical pulse |
| Mireheart | 2.00× | Elite heavy | Base heavy clips with extended magical pulse |
| Rime Husk | 0.90× | Melee | Short action and recovery |
| Snow Wisp | 0.55× | Swarm / floating | Drift or roll loop |
| Glacier Lynx | 0.80× | Charge | Burst locomotion and rest |
| Icicle Hopper | 1.10× | Ranged magic | Shared cast and projectile effect |
| Frost Bell | 1.20× | Caster | Cast and persistent magical zone |
| Icebound | 1.60× | Heavy | Slow action and stagger |
| Drift Spirit | 1.00× | Support | Aura pulse and idle |
| Avalanche Shell | 1.30× | Caster / dormant | Dormant-to-active pose and pulse |
| Aurora Warden | 1.60× | Elite melee | Base melee clips with distinct magical pulse |
| Glacier Titan | 2.00× | Elite heavy | Base heavy clips with extended magical pulse |
| Shardling | 0.90× | Melee | Short action and recovery |
| Cave Glob | 0.55× | Swarm / floating | Drift or roll loop |
| Quartz Skitter | 0.80× | Charge | Burst locomotion and rest |
| Echo Moth | 1.10× | Ranged magic | Shared cast and projectile effect |
| Rune Lens | 1.20× | Caster | Cast and persistent magical zone |
| Basalt Shell | 1.60× | Heavy | Slow action and stagger |
| Resonator | 1.00× | Support | Aura pulse and idle |
| Geode Walker | 1.30× | Caster / dormant | Dormant-to-active pose and pulse |
| Prism Warden | 1.60× | Elite melee | Base melee clips with distinct magical pulse |
| Deep Monolith | 2.00× | Elite heavy | Base heavy clips with extended magical pulse |
| Ash Husk | 0.90× | Melee | Short action and recovery |
| Cinder Glob | 0.55× | Swarm / floating | Drift or roll loop |
| Ember Hound | 0.80× | Charge | Burst locomotion and rest |
| Ash Moth | 1.10× | Ranged magic | Shared cast and projectile effect |
| Seal Lantern | 1.20× | Caster | Cast and persistent magical zone |
| Obsidian Shell | 1.60× | Heavy | Slow action and stagger |
| Cinder Choir | 1.00× | Support | Aura pulse and idle |
| Prison Fragment | 1.30× | Caster / dormant | Dormant-to-active pose and pulse |
| Seal Revenant | 1.60× | Elite melee | Base melee clips with distinct magical pulse |
| Ashen Monolith | 2.00× | Elite heavy | Base heavy clips with extended magical pulse |

All values are proposed relative to player height; quadrupeds use shoulder height and floating entities use body extent. Preserve each roster entry’s distinct silhouette and lore. The configuration table supplements, not replaces, the original roster.

### Asset acceptance gate

Individual model assignments remain outstanding for all 50 enemies. For each, record exact model name and URL, creator, commercial licence, downloadable format, actual available animation clips, shared rig, required edits and import test status. Do not label pack-level candidates as verified individual models. If no serious compatible asset exists, retain the custom specification and defer bespoke production until approved. No implementation or repository changes during Phase 10.