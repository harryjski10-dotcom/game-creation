# V5 issue register

[Phase 17](Phase-17.md) · [Evidence](Playtest-Evidence.md). Reproduction baseline 4e178f0. Fixed means the stated cases passed, with broader acceptance still open.

| ID | Severity, environment | Reproduction and cause | Acceptance and status |
|---|---|---|---|
| V5-01 | Major, NullEngine | Kill three of four on wave 1. Remaining quota limits live foes to one. Replacing the swarm clears survivors and attacks. | Refill to cap, retain living actors and hazards. Fixed. |
| V5-02 | Major, simulation | Kill 22 with one left on wave 40. Quota clamp drops surplus and can skip a draft. | Wave 42 with one kill and three offers. Fixed. |
| V5-03 | Major, fresh journal | Jump in Endless, abandon and start campaign. Shared profile persists abandoned counters and stale mastery. | Superseded by Phase 16.5 resumable Endless: bank live counters once and keep distinct saves. Integrated and verified. |
| V5-04 | Major, fresh journal | Earn frost abilities then die in Endless. Early return skips discovery. | Bank earned frost once, exclude borrowed, preserve campaign. Fixed. |
| V5-05 | Major, synthetic navigation | On 0.94 m corridor wide leader retries starve wave 3, 7 or 80. | Spawn reachable small enemies after wide attempts, preserve open-land roster. Fixed in fixture. Actual map coverage pending. |
| V5-06 | Major, Retro preview | Shield and chest panels join nine-wide rows in a thirteen-wide mesh. Overlapping outlines darken plume and shield. | All vertices referenced, visible heraldry and crest. Fixed in tested views. |
| V5-07 | Medium, Retro preview | Ironclad feet lack convincing contact shadow and limb outlines remain heavy. | Partially addressed: planted guard and sword contact verified; shadow, evolved attack blend and rendered artistic review remain open. |
| V5-08 | Major, 8bda24d simulation | Finish a roaming boss and fourth wave on one tick. The open draft suppresses the second reward. | Keep all earned choices where inventory permits, including two bosses + wave. Fixed; persists in survival checkpoint. |
| V5-09 | Major, 8bda24d NullEngine | Charge through a wall into a player. Checking only animated positions allows movement and damage beyond a blocked lane. | Clip warning and damage. Check diagonal cover inside damage radius and open controls. Fixed in fixture. |
| V5-10 | Investigate, 8bda24d scripted simulation | One boss remained active across many minute samples. The automated path did not target the boss. | Deferred to representative gameplay review; do not repeat synthetic soak without new failure evidence. |
| V5-11 | Major, repository/host mismatch | Approved centered menu and Phase 16.5 content existed only in hosted source; stale GitHub baseline lost them. | Recovered actual source and merged V5 fixes; max menu browser checked. Keep source and release lineage aligned. |
| V5-12 | Major, combat | Held guard was equivalent to passive block; boss frontal attacks bypass guard. | Stronger active frontal block; area/rear unaffected. API and integration callback checked; live balance remains open. |
| V5-13 | Major, combat | Sentinel repeatedly cast vines at range or attempted forbidden leaps; archer shots ignored height. | Varied target spells, preserve melee rotation, ranged aim uses elevation; independent fixture passed. |
| V5-14 | Major, pooling | Gravecaller green and critical flags leaked into reused Ironclad projectiles. | Reset optional flags on launch; cross-form fixture passed. |
| V5-15 | Major, production art | Shield faced wrong direction; strike blade behind hero at contact; feet penetrated ground. | Geometry/pose checks passed; evolved moves and rendered motion quality remain open. |
