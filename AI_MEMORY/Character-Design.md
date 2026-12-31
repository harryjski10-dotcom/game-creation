# ASHWROUGHT — Character Design Register

Version 1.1 | Design only | 12 playable characters

Ironclad and all equipment choices are user-approved. Remaining gameplay specifications are delegated design proposals, subject to playtesting. This document does not authorize implementation or changes to the development roadmap.

## Implementation gate and source register

Ironclad only: implement in the earlier authorised phase. Remaining eleven: Phase 15 is now explicitly authorized. This register remains the design authority, not an implementation status claim. See [Phase 15](Phase-15.md) and [Character Assets](Character-Assets.md).

Source pages (download listings checked, actual files not imported). Sketchfab entries list CC Attribution; retain creator credits, source URL, licence and modification notes. Mint lists CC0. Recheck terms at acquisition.

| Character | Source | Notes |
|---|---|---|
| Ironclad | https://sketchfab.com/3d-models/strong-knight-9d912e0fedb44b619fbd2a083bbf174f | DJMaesen; rigged, 12.9k triangles |
| Embermage | https://sketchfab.com/3d-models/lunara-the-arcane-flame-076680370472403aa00f4a90b6fc9033 | Ar3Designer; unrigged, 120k; optimise |
| Thornwalker | https://sketchfab.com/3d-models/forest-warrior-527429928e0349168aa7c29e14a8c1c8 | annclid; 28,858 triangles character and original prop; remove scenery |
| Rift Rider | https://sketchfab.com/3d-models/stylized-fantasy-character-82b0b774bcc145ada95e3af222896838 | jia0; unrigged |
| Hoverboard | https://sketchfab.com/3d-models/sci-fi-hoverboard-28f5794c789140259a9078a89f24b703 | soykanmg; separate prop |
| Runegolem | https://sketchfab.com/3d-models/golem-9df7bc38f59446e69efe598064e3508d | OscarLomas3D; change orange fissures to blue |
| Gravecaller | https://mint.gg/free-3d-models/lich-undead-sorcerer | Approved replacement; CC0; check rig |
| Bloodforged | https://sketchfab.com/3d-models/crimson-templar-low-poly-red-knight-fa6e3b02979e4e0cb7396d21efa0176b | CrunchCaptain; distinguish silhouette from Ironclad |
| Scrapling | https://sketchfab.com/3d-models/barrel-robot-steampunk-255737471eaf4773916d6212fc1723f6 | dj_ruska |
| Rootkeeper | https://sketchfab.com/3d-models/treeman-e3a094316a8c4820a94d271afffe497c | DJMaesen |
| Runesmith | https://sketchfab.com/3d-models/dwarf-blacksmith-e48bfff956ef483cb987890dc856c8b5 | JanPohl; optimise as needed |
| Windstrider | Original custom model | Elderly fantasy monk, long grey beard, pointed ears, purple trousers with gold details, rope belt, sandals. Approved image recovered from private Game Creation Library (see Windstrider section). |
| Frostweaver | https://sketchfab.com/3d-models/sorceress-character-42f68cb8517c43d0a9dfd1a7a8dbd9fb | Sorceress Character, Karin.Granlund, 10.8k triangles; matching listing recovered during Phase 15B; verify actual files before acquisition. |

## Shared animation and optimisation plan

Reuse existing licensed animation clips and movement controllers first; retarget compatible rigs, adjust timing and posture, and create custom clips only when necessary. Standard humanoid family: Ironclad, Bloodforged, Runesmith. Casting family: Embermage, Gravecaller, Frostweaver. Agile family: Thornwalker, Windstrider. Heavy family: Runegolem, Rootkeeper. Mechanical and hoverboard families: Scrapling and Rift Rider respectively. Include idle, walk, run, turn, jump, landing, roll, slide, dash, basic attack variants, guard transitions, hit reaction, recovery and non-graphic defeat collapse to ground. Windstrider needs wall running; Rift Rider needs board-specific equivalents. Reuse equipment meshes where suitable; otherwise create stylised in-game props. Preserve model silhouette and approved visual adjustments. Use GLB/glTF, shared materials where practical, compressed textures and measured LODs; benchmark Babylon.js before setting budgets. Do not claim rig compatibility before testing. No special abilities or progression implementation yet.

| Character | Range | Animation weight |
|---|---|---|
| Ironclad | Short | Heavy |
| Embermage | Long | Flowing casting |
| Thornwalker | Long | Light |
| Rift Rider | Mixed | Fast |
| Runegolem | Short | Very heavy |
| Gravecaller | Long | Slow casting |
| Bloodforged | Short | Heavy |
| Scrapling | Long | Rapid mechanical |
| Rootkeeper | Short | Heavy organic |
| Runesmith | Short | Medium-heavy |
| Windstrider | Melee and wind | Light acrobatic |
| Frostweaver | Long | Controlled casting |

## Global systems

- Preserve selected models and previously approved visual changes. Character-Assets.md remains the authority for asset URLs, licences and exact visual requirements; do not substitute assets. Exact links and imported files are not verified by this document. Windstrider must be created as an original model from the approved monk reference.
- Apply the established 3D pixel-art rendering style.
- One basic attack action, selectable automatic or manual operation, with rotating character-specific animation variants. One defensive action per character. No complex combo inputs.
- Every character supports jump, roll, slide and dash, with character-appropriate presentation. Additional traversal is specified below; existing preset compatibility must be tested.
- Automatic surrounding abilities in the style of Megabonk are reserved for later design, as are special, passive and ultimate abilities, progression, upgrades and unlocks. Innate statistical differences are not additional passive abilities.
- All damage, movement, attack speed and defence ratings are percentages of the standard baseline. Defence rating is not percentage damage reduction. Knockback resistance and critical chance are percentages; health is HP; regeneration is HP/s. Exact formulas, ranges, timings and balance require testing.
- Shared animation quality: smooth transitions, readable silhouettes, pixel-art effects and floating damage numbers. All actions below describe fictional game mechanics only.

## Starting statistics

| Character | HP | Damage % | Move % | Attack speed % | Defence % | Knockback resist % | Crit % | Regen HP/s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Ironclad | 160 | 115 | 85 | 85 | 140 | 40 | 7 | 0 |
| Embermage | 90 | 120 | 110 | 100 | 75 | 10 | 8 | 0 |
| Thornwalker | 95 | 105 | 125 | 110 | 80 | 10 | 12 | 0 |
| Rift Rider | 100 | 95 | 140 | 115 | 80 | 15 | 6 | 0 |
| Runegolem | 210 | 130 | 65 | 65 | 160 | 60 | 4 | 0 |
| Gravecaller | 85 | 115 | 95 | 90 | 70 | 10 | 9 | 0 |
| Bloodforged | 130 | 135 | 105 | 100 | 100 | 25 | 10 | 0 |
| Scrapling | 105 | 90 | 120 | 135 | 90 | 20 | 8 | 0 |
| Rootkeeper | 185 | 110 | 70 | 75 | 150 | 50 | 4 | 0 |
| Runesmith | 145 | 120 | 90 | 95 | 125 | 35 | 6 | 0 |
| Windstrider | 80 | 90 | 135 | 130 | 70 | 5 | 10 | 0 |
| Frostweaver | 90 | 110 | 115 | 95 | 80 | 10 | 8 | 0 |

## 01 — Ironclad

**Model:** Strong Knight.

**Equipment:** Longsword and original curved shield.

**Identity:** Heavy-hitting warrior.

**Movement:** Standard grounded; medium agility; smooth acceleration and deceleration. Powerful armoured running, heavy footsteps, standard jump, heavy roll, grounded slide, short weighty dash. No additional traversal.

**Basic gameplay and defence:** Five rotating attack animations; moderate, impactful rhythm; slightly reduced movement during attacks. Hold shield guard; reduced movement while guarding.

**Animation and feedback:** Smooth, heavy animations; shield sparks, subtle sword trails, floating damage numbers and pixel-art impacts.

**Strengths:** High health, strong defence, consistent damage, high knockback resistance, easy to learn.

**Weaknesses:** Below-average movement and attack speed, limited range, reduced guarding mobility, no natural regeneration.

**Distinctive mechanics and asset notes:** Consistent damage and strong defensive rating. Preserve silver armour, barred helmet, long red plume, taller body, slimmer legs, no cape, slimmer sword and curved shield.

**Starting statistics:** HP 160, damage % 115, movement % 85, attack speed % 85, defence % 140, knockback resistance % 40, critical chance % 7, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 02 — Embermage

**Model:** Lunara the Arcane Flame.

**Equipment:** Flame staff.

**Identity:** Ranged fire mage.

**Movement:** Light grounded; medium-high agility; smooth responsive acceleration; light jump, roll, slide and dash. No advanced traversal.

**Basic gameplay and defence:** Five magical casting animation variants for the same basic fire projectile; moderate rhythm; slight movement reduction while casting. Hold magical ward; reduced movement.

**Animation and feedback:** Flowing staff gestures, restrained ember trails and warm pixel flashes.

**Strengths:** Strong ranged damage, good mobility, readable attacks.

**Weaknesses:** Low health and defence, low knockback resistance.

**Distinctive mechanics and asset notes:** Ranged fire presentation with consistent basic projectile behaviour; preserve selected model.

**Starting statistics:** HP 90, damage % 120, movement % 110, attack speed % 100, defence % 75, knockback resistance % 10, critical chance % 8, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 03 — Thornwalker

**Model:** Forest Warrior.

**Equipment:** Longbow.

**Identity:** Agile ranged specialist.

**Movement:** Agile grounded; high agility; quick acceleration; light jump, roll, slide and dash. No extra traversal by default.

**Basic gameplay and defence:** Five stylised bow animation variants; brisk rhythm; slight movement reduction during basic attack. Hold nature ward; reduced movement.

**Animation and feedback:** Light footwork, leaf-like pixel trails and clean projectile feedback.

**Strengths:** Fast movement, ranged play, higher critical chance.

**Weaknesses:** Low health, defence and knockback resistance.

**Distinctive mechanics and asset notes:** Precision-themed ranged identity; critical chance differentiates from Embermage without extra abilities.

**Starting statistics:** HP 95, damage % 105, movement % 125, attack speed % 110, defence % 80, knockback resistance % 10, critical chance % 12, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 04 — Rift Rider

**Model:** Stylized Fantasy Character; selected hoverboard asset.

**Equipment:** Energy gauntlets.

**Identity:** High-mobility hoverboard rider.

**Movement:** Hoverboard preset; very high agility; smooth momentum and carving turns. Jump becomes board hop; roll uses a stylised board dodge, slide a board glide, dash a board boost. Continuous board traversal.

**Basic gameplay and defence:** Five energy pulse animation variants; brisk rhythm; near-normal movement during attacks. Hold energy barrier; reduced board speed.

**Animation and feedback:** Board banking, hover effects and restrained energy trails.

**Strengths:** Highest travel speed, fluid movement, accessible ranged energy effects.

**Weaknesses:** Lower defence, momentum makes precise positioning less immediate.

**Distinctive mechanics and asset notes:** Board remains the defining traversal mechanic; preserve approved board and character assets.

**Starting statistics:** HP 100, damage % 95, movement % 140, attack speed % 115, defence % 80, knockback resistance % 15, critical chance % 6, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 05 — Runegolem

**Model:** Volcanic Golem.

**Equipment:** Enchanted stone hammer.

**Identity:** Heavy defensive tank.

**Movement:** Heavy grounded; low agility; smooth weighty acceleration. Heavy jump, roll, slide and short dash; no extra traversal.

**Basic gameplay and defence:** Five weighty magical hammer animation variants; slow rhythm; reduced movement during attacks. Hold stone ward; reduced movement.

**Animation and feedback:** Stone movement, blue runic pixel effects, strong impact feedback.

**Strengths:** Highest health, defence and knockback resistance; high damage rating.

**Weaknesses:** Lowest speed and attack speed, limited range.

**Distinctive mechanics and asset notes:** Extreme durability and deliberate pacing. Preserve magical blue fissures replacing orange.

**Starting statistics:** HP 210, damage % 130, movement % 65, attack speed % 65, defence % 160, knockback resistance % 60, critical chance % 4, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 06 — Gravecaller

**Model:** Lich Undead Sorcerer (Mint), approved replacement.

**Equipment:** Necromancer staff.

**Identity:** Dark magic specialist.

**Movement:** Light grounded with floating visual presentation where supported; medium agility; smooth acceleration. Spectral-themed jump, roll, slide and dash; no extra traversal.

**Basic gameplay and defence:** Five spectral casting variants for the same basic magic projectile; moderate-slow rhythm; slight movement reduction. Hold spectral ward; reduced movement.

**Animation and feedback:** Floating cloth, restrained spectral trails and muted violet pixel effects.

**Strengths:** Ranged magic, good damage rating.

**Weaknesses:** Low health and defence, below-average speed.

**Distinctive mechanics and asset notes:** Spectral visual identity; actual summoning mechanics deferred to ability phase.

**Starting statistics:** HP 85, damage % 115, movement % 95, attack speed % 90, defence % 70, knockback resistance % 10, critical chance % 9, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 07 — Bloodforged

**Model:** Crimson Templar.

**Equipment:** Crimson battle axe.

**Identity:** Aggressive fantasy warrior.

**Movement:** Athletic grounded; medium-high agility; responsive smooth acceleration. Strong jump, roll, slide and dash; no extra traversal.

**Basic gameplay and defence:** Five exaggerated fantasy axe animation variants; moderate rhythm; slight movement reduction. Hold crimson energy guard; reduced movement.

**Animation and feedback:** Bold crimson pixel trails and energetic transitions; non-graphic effects.

**Strengths:** High damage, better mobility than Ironclad, good critical chance.

**Weaknesses:** Lower durability than Ironclad, limited range, no regeneration.

**Distinctive mechanics and asset notes:** Offensive statistical profile rather than Ironclad-style tank. Preserve requested differentiation from Ironclad; exact visual adjustments governed by asset register.

**Starting statistics:** HP 130, damage % 135, movement % 105, attack speed % 100, defence % 100, knockback resistance % 25, critical chance % 10, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 08 — Scrapling

**Model:** Barrel Robot.

**Equipment:** Scrap launcher.

**Identity:** Mobile mechanical specialist.

**Movement:** Mechanical grounded; high agility; quick smooth acceleration. Spring-like jump, compact roll, mechanical knee slide and dash. On 31 December 2026 the owner superseded the earlier traversal restriction. Scrapling fires his claw as a grappling hook, swings from scenery and carries momentum on release. Keep the launcher and retractable guard.

**Basic gameplay and defence:** Five mechanical launcher animation variants with identical basic projectile behaviour; fast rhythm; near-normal movement. Hold retractable mechanical guard; reduced movement.

**Animation and feedback:** Mechanical recoil animation, rattling parts, small stylised pixel sparks.

**Strengths:** Fast attack cadence, good movement, ranged play.

**Weaknesses:** Lower damage per attack and below-average defence.

**Distinctive mechanics and asset notes:** Mechanical animation personality and rapid basic attack cadence; no random damage gimmick.

**Starting statistics:** HP 105, damage % 90, movement % 120, attack speed % 135, defence % 90, knockback resistance % 20, critical chance % 8, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 09 — Rootkeeper

**Model:** Treeman.

**Equipment:** Natural wooden arms.

**Identity:** Durable nature guardian.

**Movement:** Heavy grounded; low agility; smooth acceleration. Root-themed jump, roll, slide and short dash; no extra traversal.

**Basic gameplay and defence:** Five stylised nature-energy arm animation variants; slow rhythm; reduced movement. Hold bark ward; reduced movement.

**Animation and feedback:** Branch sway, leaf particles, earthy pixel effects.

**Strengths:** High health, defence and knockback resistance.

**Weaknesses:** Slow movement and attacks, limited range.

**Distinctive mechanics and asset notes:** Durable nature identity with slightly greater mobility than Runegolem; no extra healing or rooting abilities yet.

**Starting statistics:** HP 185, damage % 110, movement % 70, attack speed % 75, defence % 150, knockback resistance % 50, critical chance % 4, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 10 — Runesmith

**Model:** Dwarf Blacksmith.

**Equipment:** Runic forge hammer.

**Identity:** Balanced runic warrior.

**Movement:** Standard grounded; medium agility; smooth acceleration. Sturdy jump, roll, slide and dash; no extra traversal.

**Basic gameplay and defence:** Five stylised runic hammer animation variants; moderate rhythm; slight movement reduction. Hold rune barrier; reduced movement.

**Animation and feedback:** Forge-inspired pixel sparks, subtle rune illumination and sturdy animations.

**Strengths:** Good health, defence and damage; more balanced speed than Runegolem.

**Weaknesses:** Below-average movement, limited range, less durable than tanks.

**Distinctive mechanics and asset notes:** Balanced heavy equipment identity; crafting and rune upgrades deferred.

**Starting statistics:** HP 145, damage % 120, movement % 90, attack speed % 95, defence % 125, knockback resistance % 35, critical chance % 6, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## 11 — Windstrider

**Model:** Owner-selected fantasy monk image recovered 31 December 2026 from the private Game Creation Library, `image(2).webp` (472 × 550). SHA-256 `8dc5a19eff7645cd47509cbc86283d0a4683827175d570cafd52ce20aca9d356`. Keep the recognizable bald elderly head, long pointed ears, sweeping grey eyebrows, layered angular grey beard, broad silhouette, oversized dark-purple trousers with gold decoration, thick knotted rope belt, wrist bands, foot wraps and sandals. Use the recovered image as the proportions and colour reference for an original custom rig. Hidden side/back details require interpretation. The image stays in the owner's Library; its bytes are not redistributed in Git.

**Equipment:** Bō staff, replacing the earlier unarmed basic attacks at the owner's request. Preserve the wind-element identity.

**Identity:** Agile acrobatic elemental monk.

**Movement:** The owner confirmed the acrobatic moveset on 31 December. Use the existing Wall runner kit with an extra jump. Moving jumps frontflip, backwards dodges backflip, side dodges twist and second jumps tuck. Run along a wall and jump away or reach its edge to flip off. Sprint uses the distance-driven gait. A knee slide brings the staff across both knees. Landing and interrupted flips blend using the accepted movement state.

**Basic attack:** Tap the existing attack input for each beat or hold it through the chain. Horizontal sweep, reverse strike, forward thrust, spinning sweep, airborne spinning finish. The first two hit the forward arc, the third reaches further in a narrow lane and the last two cover a full circle. The fifth launches the player into a physical hop. The shared contact clock drives the weapon, damage, wind effects and audio. Auto attack uses the same sequence.

**Character actions:** These are part of the form's controls. No new universal abilities or loadout slots.

| Action | Default input | Playable behaviour |
| --- | --- | --- |
| Cyclone Vault | Q | Leap, then burst once on landing. Initial tuning is 51 damage over 4.8 m with a five-second base cooldown. |
| Gale Step | Left Shift and direction | Dodge at 26 m/s for 0.16 s, with a directional flip and a 0.68 s cooldown. |
| Whirlwind Guard | Hold block | Spin the bō with wind ribbons. Intercept frontal projectiles and reduce guardable frontal damage. Rear attacks remain dangerous. |
| Tempest Sweep | Block + attack | Separate circular attack with 61 base damage, 4.35 m reach and a five-second cooldown. Preserves the regular combo index. |

**Art and animation:** See [Character Assets](Character-Assets.md). The original articulated model adds a sleeveless copper wrap with a diagonal sash, a hip pouch and an inlaid staff. An arm solver connects both hands to the moving shaft. The beard and rope knot follow the stance. Hidden angles and clothing details are interpretations awaiting review against the single image.

**Strengths:** Excellent agility, fast movement and attack cadence, mobile staff play.

**Weaknesses:** Lowest health, low defence and knockback resistance, lower damage rating.

**Starting statistics:** HP 80, damage % 90, movement % 135, attack speed % 130, defence % 70, knockback resistance % 5, critical chance % 10, regeneration HP/s 0. Preserve the approved unlock for clearing a realm within ten minutes.

**Status:** Playable development form in [Phase 15E](Phase-15.md#checkpoint-15e). Owner confirmed the move list and stats. Input mapping, timing, ranges, balance and art are pending play and visual review.

## 12 — Frostweaver

**Model:** Sorceress Character.

**Equipment:** Floating frost crystals.

**Identity:** Ranged frost controller.

**Movement:** Light grounded; medium-high agility; smooth acceleration. Light jump, roll, slide and dash with frost presentation; no extra traversal.

**Basic gameplay and defence:** Five crystal casting animation variants for the same basic frost projectile; moderate rhythm; slight movement reduction. Hold crystal ward; reduced movement.

**Animation and feedback:** Floating crystal motion, cool pixel trails and restrained frost flashes.

**Strengths:** Good ranged damage and mobility.

**Weaknesses:** Low health and defence, modest attack speed.

**Distinctive mechanics and asset notes:** Crystal-based ranged presentation; actual slowing and control abilities deferred.

**Starting statistics:** HP 90, damage % 110, movement % 115, attack speed % 95, defence % 80, knockback resistance % 10, critical chance % 8, regeneration HP/s 0.

**Deferred:** Special, passive and ultimate abilities; progression, upgrades and unlocks.

## Future validation

Confirm asset register and licences, import and rig compatibility, movement preset availability, animation coverage, defence formulas, projectile behaviour, guard balance, and comparative playtesting. Guard effects for characters other than Ironclad are proposed visual and gameplay concepts, not verified existing features. No implementation performed.