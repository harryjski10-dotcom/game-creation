# Playable character asset register — Phase 15
Status: provisional development models; approved asset selections retained in [Character Design](Character-Design.md#implementation-gate-and-source-register). That table includes source URLs and creator names; no external assets have been acquired, redistributed or relicensed. Link and exact licence must be checked at acquisition.

| Form | Approved reference | Integrated runtime art | Status |
|---|---|---|---|
| Ironclad | Strong Knight | Approved existing original Ironclad (silver armour, red plume, sword and shield) | Unchanged |
| Embermage | Lunara the Arcane Flame, Ar3Designer | `src/rendering/expansion-rig.ts`, original flame-staff development rig | Selected external file not present; provisional |
| Thornwalker | Forest Warrior, annclid | `src/rendering/expansion-rig.ts`, original longbow development rig | Selected external file not present; provisional |
| Rift Rider | Stylized Fantasy Character + selected hoverboard | Not integrated | Next |
| Runegolem | Volcanic Golem; blue fissures | Not integrated | Planned |
| Gravecaller | Mint Lich Undead Sorcerer | Not integrated | Planned |
| Bloodforged | Crimson Templar; differentiated silhouette | Not integrated | Planned |
| Scrapling | Barrel Robot | Not integrated | Planned |
| Rootkeeper | Treeman | Not integrated | Planned |
| Runesmith | Dwarf Blacksmith | Not integrated | Planned |
| Windstrider | Approved original custom monk; recover image | Not integrated | Planned |
| Frostweaver | Sorceress Character; precise source unresolved | Not integrated | Planned |

Prototype provenance: original purpose-built mesh geometry, UV charts, transform-joint animation and existing original surface atlas, authored for this repository. No new third-party dependencies, downloaded models, textures, motion clips or protected game assets. Both modes share native Babylon geometry/materials; selected models cannot be called integrated or production-approved until actual files, licence and fit are verified. Review pipeline: `tools/ash/phase15-rig-review.mjs` exports rig geometry for existing Blender offline inspector, `tools/ash/phase15-character-check.mjs` checks real browser where available. Offline evidence is not equivalent to in-game WebGL.
