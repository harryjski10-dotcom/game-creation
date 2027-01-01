# V5 · Phase 17 · 1 January 2027

[Directive](V5-Final-Full-Directive.md) §§1–89 read on activation. [Index](INDEX.md) · [Handover](../HANDOVER.md) · [Prior baseline](Phase-16.md) · [Evidence](Playtest-Evidence.md) · [Issues](Known-Issues.md) · [Scorecard](Quality-Scorecard.md)

Rollback at 4e178f0 on ashwrought/stage11-eldergrove. Work on ashwrought/v5-continuous-improvement. Lead handled save lifecycle, Ironclad, browser QA and asset adaptation. Separate specialists handled director and navigation, original GLB checks, and independent verification. Keep testing saves isolated. Continue on activation only.

## Implemented

- Retain active foes and attacks across Endless quotas. Carry excess kills, grant healing per wave and offer drafts on crossing a fourth wave. Fall back to a small foe when the preferred wide role cannot reach the player. Preserve campaign breaks, gates and boss sequencing.
- Stage jump, travel, enemy, shrine and forge unlock counters during Endless. Defeat banks them and earned frost abilities. Abandonment discards staged progress and restores mastery. Codex sightings remain separate. No save format changes.
- Ironclad level 3 targeted mesh repair. Original ASHWROUGHT geometry in src/rendering/ironclad.ts. Corrected indices and UVs for 13 shield and cuirass panels without increasing vertex or triangle counts. Keep outlines off overlapping shield layers and plume strands. Menu uses close outline widths independent of play camera. Existing movement rig, PBR atlas, red crest, sword and gameplay identifiers retained. See [Art Bible](Art-Bible.md).

## Isolated asset experiments

Reuse [character workflow](../docs/CHARACTER-WORKFLOW.md), [asset register](Character-Assets.md) and §49 findings. Night Striker accessory and Blockbench experiments remain prior evidence only. The earlier organic goblin is not approved. [Khronos skinning](https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_020_Skins.html) explains weighted joint transforms and inverse binds. Check the same vertex in actor space and via weighted bone sockets to catch drift. NullEngine checks cannot assess clothing clipping or draw cost.

- Run `node tools/character/phase17-skin.mjs` with the isolated tools/character lockfile installed. Seven original review rigs only. Production animation is separate.
- Kay Lousberg, [KayKit Skeletons 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0/tree/15b62b9bad122f72926c10fb14d622c73819fa54), [CC0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0/blob/15b62b9bad122f72926c10fb14d622c73819fa54/LICENSE.txt). Commercial use, modification and redistribution permitted. Temporary Git checkout. Run `node tools/character/phase17-warrior.mjs /path/to/checkout /tmp/warrior.glb` against that revision. Script checks three input digests. No asset binaries shipped. Level 2 test adds the matching pack blade to handslot.r, reusing the embedded PNG atlas. No changes to weights, animations or UVs. Technical candidate only. Serious styling, grip orientation, retargeting, transitions, LOD and gameplay cost remain unapproved.
- [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) listed as CC0, screened as an alternative only. Avoid extra downloads until a concrete need emerges.

Phase 17 remains open. No ratings, human playtest, release or realm expansion authorised by this checkpoint.

## Second increment over 8bda24d

- Clip roaming Beast charge warnings and movement at the first obstructed sample. Use overlapping ground-level clearance samples for splash reach from the nearest point of the charge. Preserve open lanes and campaign behaviour.
- Simultaneous roaming boss and wave rewards now offer the second selection after the first, subject to remaining inventory. The simulation pauses for a pick, so only one pending extra pick is needed. No new campaign save fields.
- [Ryan, Rigby and Przybylski](https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf) associate autonomy and competence with enjoyment. Apply this as a hypothesis about keeping both earned choices and allowing deliberate use of cover. [GameFlow heuristics](https://ojs.aut.ac.nz/journal-of-creative-technologies/index.php/JCT/article/view/16) motivate specific checks. Compare where the charge warning ends with where damage lands, and whether players can predict both rewards. Mechanism tests cannot establish perceived fairness or enjoyment.
- Run `node --expose-gc tools/ash/endless-soak.mjs 15` for a short stress benchmark. Fixed movement and input seed, no render, invincible Ironclad, auto attack, simulated choices, forced defeat. This is an isolated executable. Never import it into the game. Changing scene setup or random consumption can change results. See [evidence](Playtest-Evidence.md).

## Third increment — recovered private playtest and combat/rig improvement

- Owner reported missing approved centered menu. Root cause: hosted private Site Phase 16 version 11 (source `5314c46da2626e32dc2fc9f787c80bd8412f6fd7`) advanced beyond the GitHub checkpoint. Read-only recovery, three-way source integration; retain both V5 fixes and actual owner-approved content. Preserve [16.3](Phase-16.3.md), [16.4](Phase-16.4.md), [16.5](Phase-16.5.md) and separate max-playtest save prefix. No publication.
- The newer survivals are resumable, so prior abandonment semantics are superseded. Persist independent campaign and survival checkpoints (including up to two simultaneous bosses and pending draft count), bank live permanent counters, prevent duplicate conclusion rewards, preserve charge clearance on restored bosses. Keep original campaign progression.
- Restore centered home menu, clean shared styles, mastery and designer choices, 12 forms with 50 levels, five passive slots, two signatures, detailed material-channel skins, updated controls, weapon arsenal, enemy grappling, 15 recipes and three existing situation-specific score tracks. Codex search and accurate mastery HP/Endless records. Existing audio recovered from the user's own hosted source; track provenance is recorded separately from new composition.
- Combat specialist: frontal active guard reduces damage to 25% and push to 25%, Fortress stronger; rear and area attacks require movement. Campaign Sentinel ranged rotation avoids impossible leaps; Thornstalker projectile height follows intended aim. Pooled projectile flags cleared across forms.
- Rig specialist: corrected shield orientation, recoil and bash, foot contact, forward blade timing and arm compensation. No replacement of approved form identity. Independent sampled pose evidence is technical, not animation acceptance.
- Independent QA created [89-section register](V5-Traceability.md). See [third increment](Playtest-Evidence.md#third-increment). The owner explicitly wants 4→8+ and every category target, with research/create/review/move on rather than perfectionist testing. This increment does not establish any numerical rating.


## Fourth increment — visible combat and character individuality

- Applied the [consolidated supplement](V5-Artistic-Production-Supplement.md) alongside the 89 sections. Recovered integration checkpoint on GitHub: `9e958b574963c47137cead7239cff6f8f89f936d` (identical source tree to local `6ceab2e`).
- [Ground Crack](https://particlefx.studio/effects/ground-crack) page inspected in browser: thin branching fissures, cut rims, dust and chips. Free commercial game use is advertised; PNG-sheet download requires sign-in. No asset bytes acquired, no account created, no raw asset redistribution assumption. Original `ground-impact.ts` integrates terrain-following branching cracks, irregular shaded 3D rubble in ballistic motion, volumetric-looking soft crossed dust cards and a reduced-motion path into the existing batched mesh. Uses actual Ironclad Shieldquake and selected physical hits (not unrelated fire/ice abilities). Removed the unnecessary ordinary Ironclad slash ring. Initial Chromium scene render showed too-dark, thick fractures; reduced width, improved muted stone colours and soft dust. Ground impact audio uses separate low body and grit cues, not yet listened to.
- Windstrider: W front, S back, A left, D right, neutral upright. Camera-relative inputs and diagonal tie rule; dive/roll do not stack with the flip. Six targeted tests, including real scene pose matrices, keyboard and simulated controller. Physical controller and rendered motion review open.
- Gravecaller: idle recruits had chased the exact player centre; summoned archers stayed behind. Formation slots, shared target claims, cover-aware routing, independent following and three-pass separation now maintain spacing; skeleton locomotion reacts to actual motion. Three formation tests passed; live crowd visual review open.
- Native Smooth default for new saves, explicit Retro remains preserved. Canvas/HUD text selection suppressed during play.
- Build/typecheck passed; existing large runtime chunk warning remains. Initial actual Chromium Shieldquake stages rendered in Eldergrove (Normal camera, 4.6m event, 10/42/82% normalized life). The effect is a representative VFX foundation, not final artistic approval; terrain realism, wider camera profiles, texture/dust quality and listening assessment remain open. No broad regression rerun or Endless soak.

Independent review found and corrected converted melee range at release and high-density impact budget. Refined visuals pending image verification after a screenshot timeout. Preserve this as a working foundation rather than finished artistry.
