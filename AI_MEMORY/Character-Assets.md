# Playable character asset register — Phase 15
Status: provisional development models; approved asset selections retained in [Character Design](Character-Design.md#implementation-gate-and-source-register). That table includes source URLs and creator names; no external assets have been acquired, redistributed or relicensed. Link and exact licence must be checked at acquisition.

| Form | Approved reference | Integrated runtime art | Status |
|---|---|---|---|
| Ironclad | Strong Knight | Approved existing original Ironclad (silver armour, red plume, sword and shield) | Design preserved, shared gait and knee slide updated |
| Embermage | Lunara the Arcane Flame, Ar3Designer | `src/rendering/expansion-rig.ts`, original flame-staff development rig | Selected external file not present; provisional |
| Thornwalker | Forest Warrior, annclid | `src/rendering/expansion-rig.ts`, original longbow development rig | Selected external file not present; provisional |
| Rift Rider | Stylized Fantasy Character + selected hoverboard | `src/rendering/expansion-rig.ts`, original energy-gauntlet rider and board | Selected files not present; provisional |
| Runegolem | Volcanic Golem; blue fissures | `src/rendering/golem-rig.ts`, original stone anatomy and blue runic hammer | Selected file not present; provisional |
| Gravecaller | Mint Lich Undead Sorcerer | Original src/rendering/gravecaller.ts shroud, ivory mask, crozier and spectral seal, 6,060 idle triangles | Provisional, selected file pending |
| Bloodforged | Crimson Templar; differentiated silhouette | Original src/rendering/bloodforged.ts asymmetric oxblood plates, crescent axe and guard, 6,816 idle triangles | Provisional, selected file pending |
| Scrapling | Barrel Robot | Original src/rendering/scrapling.ts staves, coils, launcher, detachable grappling claw, cable and shutters, 8,764 idle triangles | Provisional, selected file pending |
| Rootkeeper | Treeman | Original `src/rendering/rootkeeper.ts` bark, sap channels, branch crown and timber fists, 6,096 idle triangles | Provisional, selected file pending |
| Runesmith | Dwarf Blacksmith | Original `src/rendering/runesmith.ts` short armour, beard, apron, hammer and rune barrier, 4,380 idle triangles | Provisional, selected file pending |
| Windstrider | Approved original custom monk; recovered private reference image(2).webp (472 × 550) | Original `src/rendering/windstrider.ts`, 20,786 idle triangles and 21,282 with guard ribbons | Playable development rig, visual approval pending |
| Frostweaver | [Sorceress Character](https://sketchfab.com/3d-models/sorceress-character-42f68cb8517c43d0a9dfd1a7a8dbd9fb), Karin.Granlund | Original `src/rendering/frostweaver.ts` braid, split train, crystal crown and five orbiting shards, 5,066 idle triangles | Provisional, selected file pending |

[Windstrider, 15E](Character-Design.md#11--windstrider) uses the owner's private image for visual guidance only. Original game geometry, surface atlas, joint poses and synthesised wind cue. No third-party asset or clip imported and no source image redistributed. The mesh uses the shared Seal skeleton, sculpted facial and ear profiles, beard locks, a copper wrap, braided belt, embroidered plum trousers, sandals and a gold and jade banded bō. The arm solver in `src/rendering/wind-pose.ts` binds both grips to the shaft. The hip pouch, staff detailing, clothing and unseen angles are interpretations. Blender review uses exported game geometry. The separate motion preview uses offline lighting and a tracked studio camera.

The 15D additions reuse `src/rendering/seal-rig.ts` and `rig-mesh.ts`. The claw adds a 28-triangle cable while extended. The new movements are original joint animation driven by movement and attack timing. Blender review uses the real mesh positions, textures and camera poses exported by the development tool.

Prototype provenance: original purpose-built mesh geometry, UV charts, transform-joint animation and existing original surface atlas, authored for this repository. No new third-party dependencies, downloaded models, textures, motion clips or protected game assets. Both modes share native Babylon geometry/materials; selected models cannot be called integrated or production-approved until actual files, licence and fit are verified. Review pipeline: `tools/ash/phase15-rig-review.mjs` exports rig geometry for existing Blender offline inspector, `tools/ash/phase15-character-check.mjs` checks real browser where available. Offline evidence is not equivalent to in-game WebGL.

## Source listing verification — 31 December 2026
The approved source pages were checked again; each Sketchfab listing below reports CC Attribution and downloadable status. Actual archive formats, rig validation, attribution files and licence version must still be checked at acquisition. No file has been downloaded.

| Form / part | Source listing | Listed mesh / constraints |
|---|---|---|
| Ironclad | [Strong Knight](https://sketchfab.com/3d-models/strong-knight-9d912e0fedb44b619fbd2a083bbf174f), DJMaesen | 12.9k tris; rigged; existing original approved model untouched |
| Embermage | [Lunara](https://sketchfab.com/3d-models/lunara-the-arcane-flame-076680370472403aa00f4a90b6fc9033), Ar3Designer | 120k tris; unrigged; retopology, rig and texture optimisation required |
| Thornwalker | [Forest Warrior](https://sketchfab.com/3d-models/forest-warrior-527429928e0349168aa7c29e14a8c1c8), annclid | 49.2k all, 28,858 character and spear; strip display scenery and replace spear with original bow |
| Rift Rider | [Stylized Fantasy Character](https://sketchfab.com/3d-models/stylized-fantasy-character-82b0b774bcc145ada95e3af222896838), jia0 | 11.2k tris; unrigged |
| Hoverboard | [Sci-fi Hoverboard](https://sketchfab.com/3d-models/sci-fi-hoverboard-28f5794c789140259a9078a89f24b703), soykanmg | 26.4k tris; optimise separately; check board animations |
| Runegolem | [Golem](https://sketchfab.com/3d-models/golem-9df7bc38f59446e69efe598064e3508d), OscarLomas3D | 13.1k tris, 4k textures; recolour red/orange fissures blue |
| Gravecaller | [Lich Undead Sorcerer](https://mint.gg/free-3d-models/lich-undead-sorcerer), Mint | Listing states CC0, 19,820 tris, 1.8 MB GLB with embedded textures; rig unknown. First priority for next acquisition. |
| Bloodforged | [Crimson Templar](https://sketchfab.com/3d-models/crimson-templar-low-poly-red-knight-fa6e3b02979e4e0cb7396d21efa0176b), CrunchCaptain | 982 tris; major silhouette/geometry refinement needed, not Ironclad recolour |
| Scrapling | [Barrel robot](https://sketchfab.com/3d-models/barrel-robot-steampunk-255737471eaf4773916d6212fc1723f6), dj_ruska | 10.7k tris; mechanical rig |
| Rootkeeper | [Treeman](https://sketchfab.com/3d-models/treeman-e3a094316a8c4820a94d271afffe497c), DJMaesen | 8.6k tris; 2k maps; verify botanical rig |
| Runesmith | [Dwarf Blacksmith](https://sketchfab.com/3d-models/dwarf-blacksmith-e48bfff956ef483cb987890dc856c8b5), JanPohl | 46.6k tris; optimise and provide unique forge-hammer rig |
| Frostweaver | [Sorceress Character](https://sketchfab.com/3d-models/sorceress-character-42f68cb8517c43d0a9dfd1a7a8dbd9fb), Karin.Granlund | 10.8k tris; matching author, title and count resolve earlier missing URL |

[Adobe Mixamo FAQ](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) confirms royalty-free game use and bipedal humanoid-only rig/animation support; use properly authorized files and verify terms before committing raw assets to the public repository. No Mixamo files used or account accessed. The Blender 4.3.2 inspection and the prior tested offline retarget tool remain available. External model downloads were not available in the restricted execution environment. Do not replace approved references with other assets merely because a listing is downloadable.
