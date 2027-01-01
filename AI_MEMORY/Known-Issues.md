# V5 issue register

[Phase 17](Phase-17.md) · [Evidence](Playtest-Evidence.md). Reproduction baseline 4e178f0. Fixed means the stated cases passed, with broader acceptance still open.

| ID | Severity, environment | Reproduction and cause | Acceptance and status |
|---|---|---|---|
| V5-01 | Major, NullEngine | Kill three of four on wave 1. Remaining quota limits live foes to one. Replacing the swarm clears survivors and attacks. | Refill to cap, retain living actors and hazards. Fixed. |
| V5-02 | Major, simulation | Kill 22 with one left on wave 40. Quota clamp drops surplus and can skip a draft. | Wave 42 with one kill and three offers. Fixed. |
| V5-03 | Major, fresh journal | Jump in Endless, abandon and start campaign. Shared profile persists abandoned counters and stale mastery. | Zero abandoned progress before and after reload. Fixed. |
| V5-04 | Major, fresh journal | Earn frost abilities then die in Endless. Early return skips discovery. | Bank earned frost once, exclude borrowed, preserve campaign. Fixed. |
| V5-05 | Major, synthetic navigation | On 0.94 m corridor wide leader retries starve wave 3, 7 or 80. | Spawn reachable small enemies after wide attempts, preserve open-land roster. Fixed in fixture. Actual map coverage pending. |
| V5-06 | Major, Retro preview | Shield and chest panels join nine-wide rows in a thirteen-wide mesh. Overlapping outlines darken plume and shield. | All vertices referenced, visible heraldry and crest. Fixed in tested views. |
| V5-07 | Medium, Retro preview | Ironclad feet lack convincing contact shadow and limb outlines remain heavy. | Open. Check grounded poses and contact in both modes. |
| V5-08 | Major, 8bda24d simulation | Finish a roaming boss and fourth wave on one tick. The open draft suppresses the second reward. | Keep both choices where inventory permits. Fixed, clears on reset. |
| V5-09 | Major, 8bda24d NullEngine | Charge through a wall into a player. Checking only animated positions allows movement and damage beyond a blocked lane. | Clip warning and damage. Check diagonal cover inside damage radius and open controls. Fixed in fixture. |
| V5-10 | Investigate, 8bda24d scripted simulation | One boss remained active across many minute samples. The automated path did not target the boss. | Open. Trace boss distance, line of sight, position and damage before attributing to pathfinding. |
