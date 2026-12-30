# ASHWROUGHT — Ability Design
Status: planning only; proposed additions, not implemented. Existing code and approved definitions override this register. Do not interrupt Phase 10.
## Retrieval index
Read only the requested family heading and the shared rules. For reliable partial retrieval, Codex should use heading search or line ranges; do not load the entire file by default.
## Shared rules
240 universal abilities; automatic; any playable form; no fixed slot limit, duplicate rewards or individual levels. Character-specific abilities are permanent, maximum four equipped, upgrade opportunities every five levels. Preserve existing XP and coin rules, sword manual/auto toggle, and existing chest behavior. Original 20 names retained; their effects below are provisional descriptions, not replacements for code.
Forms: Ironclad, Embermage, Thornwalker, Nightblade, Dawnwarden, Gravecaller, Bloodforged, Brewmaster, Rootkeeper, Runesmith, Windstrider, Frostweaver. Scrapling and other later design names require reconciliation with the character register; do not remove or rename any form. Universal effects use form-independent anchors and never require a specific weapon or new input.
Proposed rarity: Common (simple standalone), Uncommon (conditional), Rare (complex), Epic (cross-family), Legendary (late-game capstone). Rarity is provisional; existing rarity tables override. Unlock tiers: C/U available from initial pool after tutorial; R after first realm clear; E after three realm clears; L after story completion. Existing abilities retain their actual unlocks. Unlocks are permanent eligibility, acquisition temporary. Existing reward UI and choice count unchanged; filter owned IDs, unavailable prerequisites and incompatible mode effects; if exhausted use existing fallback or coins if approved.
Rune Forging: proposed non-levelled evolutions activate when named complementary abilities are owned and a forge interaction is available. Preserve both source IDs; evolution is a capped modifier, not a 241st ability. No extra input during combat. If existing forging differs, adapt these recipes rather than changing it. All balance values provisional.
Technical: shared projectile/orbit/field/pulse/companion/pickup/buff/echo systems; pooled pixel sprites, limited active instances, batched queries, capped repeats, no recursive triggers, boss control resistance, clear telegraphs, no full-screen flashes. Use existing locomotion and casting anchors; no bespoke character animations required for universal abilities. Sound uses family cue with pitch variation and concurrency limits. Visual palette is family-specific, shape follows effect (ring, trail, mote, field, glyph).
## Family index
- F01: Ember — U001–U010
- F02: Frost — U011–U020
- F03: Storm — U021–U030
- F04: Nature — U031–U040
- F05: Light — U041–U050
- F06: Shadow — U051–U060
- F07: Arcane — U061–U070
- F08: Force — U071–U080
- F09: Guard — U081–U090
- F10: Vitality — U091–U100
- F11: Motion — U101–U110
- F12: Fury — U111–U120
- F13: Companion — U121–U130
- F14: Orbit — U131–U140
- F15: Field — U141–U150
- F16: Echo — U151–U160
- F17: Fortune — U161–U170
- F18: Time — U171–U180
- F19: Water — U181–U190
- F20: Earth — U191–U200
- F21: Astral — U201–U210
- F22: Alchemy — U211–U220
- F23: Forge — U221–U230
- F24: Worldheart — U231–U240
## F01 — Ember
Visual/audio kit: orange cinders; soft crackle. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U001 | Fireball (legacy) | Offensive/control | Common | seeking flame sphere | Ash Bloom |
| U002 | Ember Trail (legacy) | Offensive/control | Common | lingering path behind movement | Phoenix Spark |
| U003 | Cinder Ring | Offensive/control | Uncommon | periodic expanding heat ring | Kiln Heart |
| U004 | Ash Bloom | Offensive/control | Uncommon | delayed blossom at expired effects | Coal Comet |
| U005 | Phoenix Spark | Offensive/control | Rare | flare on recovering health | Flame Wisp |
| U006 | Kiln Heart | Offensive/control | Rare | stationary warm zone after standing briefly | Smoulder |
| U007 | Coal Comet | Offensive/control | Rare | slow falling ember at distant foe | Hearth Pact |
| U008 | Flame Wisp | Offensive/control | Epic | orbiting flame that periodically departs | Fireball |
| U009 | Smoulder | Offensive/control | Epic | heat mark that fades into a pulse | Ember Trail |
| U010 | Hearth Pact | Support | Legendary | healing pickups emit warmth | Cinder Ring |

## F02 — Frost
Visual/audio kit: blue crystalline pixels; glass chime. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U011 | Frostbolt (legacy) | Offensive/control | Common | seeking slowing shard | Ice Halo |
| U012 | Frost Storm (legacy) | Offensive/control | Common | mobile snowfall field | Snowdrift |
| U013 | Rime Path | Offensive/control | Uncommon | temporary slowing ground behind player | Glacial Bell |
| U014 | Ice Halo | Offensive/control | Uncommon | rotating chill aura | Thaw Gift |
| U015 | Snowdrift | Offensive/control | Rare | field expands when foes gather | Crystal Seed |
| U016 | Glacial Bell | Offensive/control | Rare | periodic freeze pulse on minor foes | Winter Veil |
| U017 | Thaw Gift | Defensive | Rare | expired chill grants brief ward | Permafrost |
| U018 | Crystal Seed | Offensive/control | Epic | delayed crystal bloom | Frostbolt |
| U019 | Winter Veil | Defensive | Epic | chill nearby foes when ward expires | Frost Storm |
| U020 | Permafrost | Passive | Legendary | extends existing frost zones | Rime Path |

## F03 — Storm
Visual/audio kit: violet lightning ribbons; electric snap. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U021 | Chain Lightning (legacy) | Offensive/control | Common | arc between nearby foes | Storm Lantern |
| U022 | Thunderheart (legacy) | Offensive/control | Common | periodic pulse centered on player | Cloudstep |
| U023 | Static Crown | Offensive/control | Uncommon | charge while moving then release | Raincall |
| U024 | Storm Lantern | Offensive/control | Uncommon | floating source of arcs | Conductive Rune |
| U025 | Cloudstep | Movement | Rare | short speed boost after lightning proc | Sky Bell |
| U026 | Raincall | Offensive/control | Rare | scattered small storm zones | Tempest Loop |
| U027 | Conductive Rune | Offensive/control | Rare | marked foes link nearby targets | Grounding |
| U028 | Sky Bell | Offensive/control | Epic | periodic distant thunder pulse | Chain Lightning |
| U029 | Tempest Loop | Offensive/control | Epic | storm effects alternate between near and far | Thunderheart |
| U030 | Grounding | Defensive | Legendary | ward on storm field expiry | Static Crown |

## F04 — Nature
Visual/audio kit: green vines and leaves; rustle. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U031 | Entanglement (legacy) | Offensive/control | Common | temporary root field for minor foes | Seedfall |
| U032 | Regrowth (legacy) | Support | Common | gradual health recovery | Canopy |
| U033 | Briar Halo | Offensive/control | Uncommon | orbiting thorn motes | Mosswalk |
| U034 | Seedfall | Utility | Uncommon | plant seeds on pickup collection | Wild Bloom |
| U035 | Canopy | Offensive/control | Rare | protective leaf field | Pollen Drift |
| U036 | Mosswalk | Support | Rare | movement leaves restorative patches | Grove Bond |
| U037 | Wild Bloom | Offensive/control | Rare | seeds mature into expanding pulses | Evergreen |
| U038 | Pollen Drift | Offensive/control | Epic | slow drifting cloud | Entanglement |
| U039 | Grove Bond | Offensive/control | Epic | nearby summons share nature aura | Regrowth |
| U040 | Evergreen | Passive | Legendary | extends nature field duration | Briar Halo |

## F05 — Light
Visual/audio kit: gold rays; bell tone. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U041 | Solar Orb (legacy) | Offensive/control | Common | orbiting radiant sphere | Sunrise |
| U042 | Dawn Ray | Offensive/control | Common | periodic beam of light | Prism Halo |
| U043 | Beacon | Offensive/control | Uncommon | stationary radiant zone | Daybreak |
| U044 | Sunrise | Offensive/control | Uncommon | expanding pulse at encounter start | Golden Hour |
| U045 | Prism Halo | Offensive/control | Rare | split light into colored motes | Lumen Trail |
| U046 | Daybreak | Defensive | Rare | light pulse when ward restored | Radiant Pact |
| U047 | Golden Hour | Offensive/control | Rare | light zones persist briefly after leaving | Afterglow |
| U048 | Lumen Trail | Utility | Epic | glowing pickup guidance path | Solar Orb |
| U049 | Radiant Pact | Defensive | Epic | light effects grant occasional ward | Dawn Ray |
| U050 | Afterglow | Offensive/control | Legendary | expired light fields leave faint aura | Beacon |

## F06 — Shadow
Visual/audio kit: indigo silhouettes; low whisper. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U051 | Spectral Guardian (legacy) | Offensive/control | Common | temporary protective spirit | Echo Shade |
| U052 | Night Orb | Offensive/control | Common | orbiting shadow mote | Umbral Pool |
| U053 | Dusk Veil | Defensive | Uncommon | brief evasion buff on ward loss | Moon Gate |
| U054 | Echo Shade | Offensive/control | Uncommon | delayed copy of player position emits pulse | Silent Bell |
| U055 | Umbral Pool | Offensive/control | Rare | slow field beneath clustered foes | Twilight Thread |
| U056 | Moon Gate | Movement | Rare | short automatic reposition to safe nearby space | Shade Lantern |
| U057 | Silent Bell | Offensive/control | Rare | periodic shadow pulse | Nightfall |
| U058 | Twilight Thread | Offensive/control | Epic | links shadow fields visually and mechanically | Spectral Guardian |
| U059 | Shade Lantern | Utility | Epic | spirit follows and reveals pickups | Night Orb |
| U060 | Nightfall | Offensive/control | Legendary | shadow zones grow in low health state | Dusk Veil |

## F07 — Arcane
Visual/audio kit: purple glyphs; rune hum. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U061 | Arcane Magnet (legacy) | Utility | Common | increases pickup collection radius | Glyph Seed |
| U062 | Arcane Echo (legacy) | Offensive/control | Common | occasionally repeats eligible automatic effect | Mana Tide |
| U063 | Rune Orbit | Offensive/control | Uncommon | rotating glyphs pulse | Sigil Mirror |
| U064 | Glyph Seed | Offensive/control | Uncommon | places delayed rune at intervals | Rune Compass |
| U065 | Mana Tide | Passive | Rare | alternates cooldown and duration buffs | Aether Knot |
| U066 | Sigil Mirror | Passive | Rare | copies a field at reduced strength | Spell Loom |
| U067 | Rune Compass | Defensive | Rare | points toward unexplored reward | Glyph Ward |
| U068 | Aether Knot | Offensive/control | Epic | combines overlapping glyph fields | Arcane Magnet |
| U069 | Spell Loom | Offensive/control | Epic | alternates two owned effect families | Arcane Echo |
| U070 | Glyph Ward | Defensive | Legendary | grants ward after rune activation streak | Rune Orbit |

## F08 — Force
Visual/audio kit: silver crescents; airy thump. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U071 | Crescent Blade (legacy) | Offensive/control | Common | periodic magical crescent sweep | Orbit Shift |
| U072 | Gravity Well (legacy) | Offensive/control | Common | pulls minor foes into temporary field | Mass Anchor |
| U073 | Repulse | Offensive/control | Uncommon | pushes nearby minor foes away | Ripple |
| U074 | Orbit Shift | Offensive/control | Uncommon | changes orbit radius periodically | Tidal Knot |
| U075 | Mass Anchor | Offensive/control | Rare | resists displacement | Vector Halo |
| U076 | Ripple | Offensive/control | Rare | expanding force wave | Weightless Field |
| U077 | Tidal Knot | Offensive/control | Rare | alternates pull and release | Force Lens |
| U078 | Vector Halo | Offensive/control | Epic | rotating directional pulse | Crescent Blade |
| U079 | Weightless Field | Offensive/control | Epic | slows foes inside zone | Gravity Well |
| U080 | Force Lens | Passive | Legendary | extends range of nearby fields | Repulse |

## F09 — Guard
Visual/audio kit: steel blue plates; shield tone. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U081 | Iron Skin (legacy) | Offensive/control | Common | reduces incoming damage | Bulwark |
| U082 | Guardian's Oath (legacy) | Defensive | Common | periodic protective ward | Moving Bastion |
| U083 | Aegis Ring | Offensive/control | Uncommon | temporary shield around player | Second Shell |
| U084 | Bulwark | Defensive | Uncommon | guard improves while stationary | Stone Mantle |
| U085 | Moving Bastion | Defensive | Rare | ward charges during movement | Ward Relay |
| U086 | Second Shell | Defensive | Rare | brief protection after ward expires | Shelter Rune |
| U087 | Stone Mantle | Defensive | Rare | resists stagger | Last Lantern |
| U088 | Ward Relay | Defensive | Epic | ward expiry emits protective pulse | Iron Skin |
| U089 | Shelter Rune | Defensive | Epic | standing in own fields improves protection | Guardian's Oath |
| U090 | Last Lantern | Defensive | Legendary | limited emergency ward at low health | Aegis Ring |

## F10 — Vitality
Visual/audio kit: warm green hearts; soft pulse. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U091 | Vitality (legacy) | Offensive/control | Common | increases maximum health | Renewal |
| U092 | Life Spring | Support | Common | periodic restorative mote | Overflow |
| U093 | Restful Aura | Support | Uncommon | recovery improves outside nearby foe pressure | Mending Circle |
| U094 | Renewal | Support | Uncommon | healing after encounter milestone | Heart Seed |
| U095 | Overflow | Support | Rare | excess healing becomes temporary ward | Resilience |
| U096 | Mending Circle | Support | Rare | restorative field at intervals | Vital Link |
| U097 | Heart Seed | Support | Rare | pickup streak grants recovery | Balance Bloom |
| U098 | Resilience | Support | Epic | short protection after healing | Vitality |
| U099 | Vital Link | Support | Epic | summon expiry grants recovery | Life Spring |
| U100 | Balance Bloom | Support | Legendary | alternates healing and ward | Restful Aura |

## F11 — Motion
Visual/audio kit: white wind streaks; swish. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U101 | Swift Step (legacy) | Movement | Common | increases movement speed | Flow State |
| U102 | Featherstep (legacy) | Movement | Common | improves movement handling | Pivot Rune |
| U103 | Wind Wake | Offensive/control | Uncommon | brief wind field behind movement | Drift Halo |
| U104 | Flow State | Passive | Uncommon | continuous movement grants cooldown buff | Wayfarer |
| U105 | Pivot Rune | Movement | Rare | direction change grants brief speed | Slipstream |
| U106 | Drift Halo | Offensive/control | Rare | orbit expands with movement | Momentum Bank |
| U107 | Wayfarer | Movement | Rare | exploration milestones grant speed | Stillpoint |
| U108 | Slipstream | Offensive/control | Epic | own fields grant movement boost | Swift Step |
| U109 | Momentum Bank | Offensive/control | Epic | stores movement for next automatic pulse | Featherstep |
| U110 | Stillpoint | Defensive | Legendary | brief guard after stopping | Wind Wake |

## F12 — Fury
Visual/audio kit: red rune sparks; drum beat. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U111 | Fury (legacy) | Passive | Common | increases offensive effect strength | Rally Pulse |
| U112 | Battle Rhythm | Passive | Common | alternating effect activations build temporary buff | Steady Flame |
| U113 | Resolve | Defensive | Uncommon | nearby foe pressure grants guard | Rebound |
| U114 | Rally Pulse | Offensive/control | Uncommon | encounter milestone grants temporary haste | Focus |
| U115 | Steady Flame | Passive | Rare | buff grows while health remains stable | Crowd Song |
| U116 | Rebound | Defensive | Rare | ward loss grants short effect boost | Tempo Shift |
| U117 | Focus | Offensive/control | Rare | isolated targets receive enhanced magical effects | Final Chorus |
| U118 | Crowd Song | Offensive/control | Epic | nearby groups increase area briefly | Fury |
| U119 | Tempo Shift | Passive | Epic | alternates haste and strength | Battle Rhythm |
| U120 | Final Chorus | Passive | Legendary | late encounter grants capped buff | Resolve |

## F13 — Companion
Visual/audio kit: pale spirit sprites; soft call. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U121 | Wisp Squire | Offensive/control | Common | follows and emits periodic pulse | Bloom Familiar |
| U122 | Stone Familiar | Offensive/control | Common | slow protective companion | Rune Familiar |
| U123 | Wind Familiar | Utility | Uncommon | collects nearby pickups | Lantern Familiar |
| U124 | Bloom Familiar | Support | Uncommon | plants restorative seeds | Twin Echo |
| U125 | Rune Familiar | Offensive/control | Rare | places glyphs | Homeward Spirit |
| U126 | Lantern Familiar | Defensive | Rare | reveals nearby rewards | Spirit Choir |
| U127 | Twin Echo | Offensive/control | Rare | paired orbiting spirits | Keeper Bond |
| U128 | Homeward Spirit | Defensive | Epic | returns to player and grants ward | Wisp Squire |
| U129 | Spirit Choir | Offensive/control | Epic | companions periodically synchronize | Stone Familiar |
| U130 | Keeper Bond | Passive | Legendary | companion expiry extends owned fields | Wind Familiar |

## F14 — Orbit
Visual/audio kit: colored geometric motes; rotating hum. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U131 | Moonwheel | Offensive/control | Common | slow wide orbit pulse | Twin Axis |
| U132 | Starwheel | Offensive/control | Common | fast close orbit pulse | Orbit Gate |
| U133 | Elliptic Rune | Offensive/control | Uncommon | oval orbit path | Halo Bloom |
| U134 | Twin Axis | Offensive/control | Uncommon | alternating orbit planes visually | Satellite Link |
| U135 | Orbit Gate | Defensive | Rare | motes periodically return inward | Ringkeeper |
| U136 | Halo Bloom | Offensive/control | Rare | orbit completion emits field | Spiral Seed |
| U137 | Satellite Link | Offensive/control | Rare | orbit motes share a pulse | Constellation |
| U138 | Ringkeeper | Offensive/control | Epic | orbit effects persist through form switch | Moonwheel |
| U139 | Spiral Seed | Offensive/control | Epic | orbit radius grows then resets | Starwheel |
| U140 | Constellation | Offensive/control | Legendary | distinct orbit families grant capped synergy | Elliptic Rune |

## F15 — Field
Visual/audio kit: translucent tiled circles; ambient hum. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U141 | Sanctum | Defensive | Common | stationary ward field | Field Stitch |
| U142 | Drifting Shrine | Offensive/control | Common | field slowly follows player | Pulse Garden |
| U143 | Crossroads | Offensive/control | Uncommon | field at explored junction | Quiet Zone |
| U144 | Field Stitch | Passive | Uncommon | overlapping fields extend duration | Field Anchor |
| U145 | Pulse Garden | Offensive/control | Rare | fields emit periodic pulses | Wandering Rune |
| U146 | Quiet Zone | Offensive/control | Rare | minor foes slow inside | Boundary Light |
| U147 | Field Anchor | Offensive/control | Rare | stationary fields resist displacement | Sanctuary Chain |
| U148 | Wandering Rune | Offensive/control | Epic | field relocates on expiry | Sanctum |
| U149 | Boundary Light | Movement | Epic | crossing own field edge grants speed | Drifting Shrine |
| U150 | Sanctuary Chain | Support | Legendary | successive fields grant recovery | Crossroads |

## F16 — Echo
Visual/audio kit: faint afterimages; reversed chime. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U151 | Delayed Spark | Offensive/control | Common | eligible effect leaves delayed pulse | Memory Orb |
| U152 | Mirror Step | Offensive/control | Common | movement leaves harmless decoy spirit | Refrain |
| U153 | Echo Field | Offensive/control | Uncommon | expired field leaves weaker copy | Quiet Echo |
| U154 | Memory Orb | Offensive/control | Uncommon | records last eligible effect family for pulse | Twin Note |
| U155 | Refrain | Offensive/control | Rare | every few activations grants haste | Echo Harvest |
| U156 | Quiet Echo | Defensive | Rare | repeat effects grant ward instead of extra pulse | Memory Seal |
| U157 | Twin Note | Passive | Rare | alternating families grant duration | Resonance |
| U158 | Echo Harvest | Utility | Epic | echo expiry attracts pickups | Delayed Spark |
| U159 | Memory Seal | Passive | Epic | retains temporary buff through form switch | Mirror Step |
| U160 | Resonance | Passive | Legendary | distinct echo effects grant capped strength | Echo Field |

## F17 — Fortune
Visual/audio kit: amber coins and stars; coin chime. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U161 | Coin Sense | Utility | Common | reveals nearby coin drops | Treasure Light |
| U162 | Gilded Trail | Movement | Common | coin collection grants speed | Merchant Echo |
| U163 | Lucky Rune | Defensive | Uncommon | occasional extra reward choice subject to existing rules | Fortune Ward |
| U164 | Treasure Light | Utility | Uncommon | highlights nearby chest | Golden Seed |
| U165 | Merchant Echo | Utility | Rare | proposed discount where shops exist | Collector |
| U166 | Fortune Ward | Defensive | Rare | coin streak grants ward | Relic Compass |
| U167 | Golden Seed | Support | Rare | coin milestone creates restorative field | Prosperity |
| U168 | Collector | Utility | Epic | pickup radius grows briefly on collection | Coin Sense |
| U169 | Relic Compass | Defensive | Epic | guides toward realm reward | Gilded Trail |
| U170 | Prosperity | Utility | Legendary | coin milestone grants capped temporary buff | Lucky Rune |

## F18 — Time
Visual/audio kit: teal clock glyphs; ticking. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U171 | Quickening | Passive | Common | reduces eligible cooldowns | Time Bank |
| U172 | Long Moment | Passive | Common | extends temporary buff duration | Hourglass |
| U173 | Slow Hour | Offensive/control | Uncommon | periodic minor foe slow field | Second Dawn |
| U174 | Time Bank | Passive | Uncommon | unused cooldown opportunity stores capped charge | Clockwork Halo |
| U175 | Hourglass | Defensive | Rare | alternates haste and guard | Pause Rune |
| U176 | Second Dawn | Defensive | Rare | limited refresh of expired ward | Late Bloom |
| U177 | Clockwork Halo | Offensive/control | Rare | orbit pulse on fixed cadence | Chronicle |
| U178 | Pause Rune | Passive | Epic | briefly preserves owned field duration | Quickening |
| U179 | Late Bloom | Passive | Epic | delayed effects gain duration | Long Moment |
| U180 | Chronicle | Passive | Legendary | encounter milestones grant temporary cooldown buff | Slow Hour |

## F19 — Water
Visual/audio kit: cyan droplets; ripple sound. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U181 | Tide Orb | Offensive/control | Common | orbiting water sphere | Wavelet |
| U182 | Rain Garden | Support | Common | restorative rain field | Stream Path |
| U183 | Mist Mantle | Defensive | Uncommon | temporary guard aura | Poolkeeper |
| U184 | Wavelet | Offensive/control | Uncommon | expanding water ripple | Dew Gift |
| U185 | Stream Path | Offensive/control | Rare | movement leaves slowing stream | Tide Return |
| U186 | Poolkeeper | Support | Rare | stationary restorative pool | River Bond |
| U187 | Dew Gift | Utility | Rare | pickup collection creates dew mote | Floodplain |
| U188 | Tide Return | Offensive/control | Epic | expired water field returns as small pulse | Tide Orb |
| U189 | River Bond | Offensive/control | Epic | water fields improve movement | Rain Garden |
| U190 | Floodplain | Passive | Legendary | overlapping water zones extend duration | Mist Mantle |

## F20 — Earth
Visual/audio kit: ochre stones; low rumble. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U191 | Pebble Halo | Offensive/control | Common | orbiting stone motes | Mountain Heart |
| U192 | Stone Bloom | Offensive/control | Common | delayed earth pulse | Clay Seal |
| U193 | Dust Veil | Offensive/control | Uncommon | minor foe slow cloud | Fault Rune |
| U194 | Mountain Heart | Defensive | Uncommon | guard improves in own earth fields | Terrace |
| U195 | Clay Seal | Support | Rare | ward recovery after earth activation | Sand Drift |
| U196 | Fault Rune | Offensive/control | Rare | periodic ground ripple | Bedrock |
| U197 | Terrace | Offensive/control | Rare | stationary protective zone | Geode Gift |
| U198 | Sand Drift | Offensive/control | Epic | slow moving dust field | Pebble Halo |
| U199 | Bedrock | Defensive | Epic | reduces stagger while moving slowly | Stone Bloom |
| U200 | Geode Gift | Utility | Legendary | earth field expiry creates pickup attraction | Dust Veil |

## F21 — Astral
Visual/audio kit: navy stars; celestial chime. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U201 | Starfall | Offensive/control | Common | periodic falling star effect | Lunar Ward |
| U202 | Comet Tail | Offensive/control | Common | movement leaves star trail | Starlight Compass |
| U203 | Nebula | Offensive/control | Uncommon | drifting astral field | Eclipse |
| U204 | Lunar Ward | Offensive/control | Uncommon | periodic moon shield | Astral Thread |
| U205 | Starlight Compass | Defensive | Rare | reveals unexplored rewards | Cosmic Seed |
| U206 | Eclipse | Passive | Rare | alternates light and shadow buffs | Zenith |
| U207 | Astral Thread | Offensive/control | Rare | links nearby orbit motes | Horizon |
| U208 | Cosmic Seed | Offensive/control | Epic | delayed star bloom | Starfall |
| U209 | Zenith | Passive | Epic | encounter milestone grants area buff | Comet Tail |
| U210 | Horizon | Offensive/control | Legendary | astral fields expand then fade | Nebula |

## F22 — Alchemy
Visual/audio kit: muted colored vapors; bubbling. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U211 | Restorative Mist | Support | Common | periodic recovery cloud | Verdant Tonic |
| U212 | Amber Tonic | Movement | Common | temporary speed buff on pickup | Catalyst |
| U213 | Azure Tonic | Defensive | Uncommon | temporary ward on pickup | Vapor Trail |
| U214 | Verdant Tonic | Support | Uncommon | temporary recovery on pickup | Brew Cycle |
| U215 | Catalyst | Offensive/control | Rare | alternating effect families grant haste | Distillation |
| U216 | Vapor Trail | Offensive/control | Rare | movement leaves slowing vapor | Essence Collector |
| U217 | Brew Cycle | Passive | Rare | rotates three temporary buffs | Elixir Pact |
| U218 | Distillation | Support | Epic | expired fields grant small recovery | Restorative Mist |
| U219 | Essence Collector | Utility | Epic | pickup streak extends buffs | Amber Tonic |
| U220 | Elixir Pact | Support | Legendary | healing and ward effects alternate bonus | Azure Tonic |

## F23 — Forge
Visual/audio kit: bronze glyphs; metallic ring. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U221 | Forge Spark | Offensive/control | Common | periodic rune pulse | Anvil Echo |
| U222 | Tempered Ward | Defensive | Common | ward duration improves | Rune Temper |
| U223 | Alloy Halo | Defensive | Uncommon | orbit effects grant occasional guard | Ember Anvil |
| U224 | Anvil Echo | Offensive/control | Uncommon | field expiry emits forge pulse | Cold Steel |
| U225 | Rune Temper | Passive | Rare | distinct families grant capped duration | Gilded Seal |
| U226 | Ember Anvil | Defensive | Rare | fire and forge overlap grants ward | Smith's Rhythm |
| U227 | Cold Steel | Defensive | Rare | frost and forge overlap grants guard | Eternal Mark |
| U228 | Gilded Seal | Utility | Epic | coin milestone grants forge field | Forge Spark |
| U229 | Smith's Rhythm | Passive | Epic | alternating activations grant cooldown buff | Tempered Ward |
| U230 | Eternal Mark | Offensive/control | Legendary | forged synergies persist through form switch | Alloy Halo |

## F24 — Worldheart
Visual/audio kit: white gold roots; resonant chord. Compatibility: all forms; automatic; shared anchors. Upgrade column lists complementary acquisition/forge candidates, not levels.
| ID | Ability | Role | Rarity | Effect / visual shape | Synergy / evolution partner |
|---|---|---|---|---|---|
| U231 | Heart Pulse | Offensive/control | Common | periodic broad magical pulse | Root of Dawn |
| U232 | Realm Echo | Passive | Common | cycles cosmetic realm themes and corresponding minor buffs | Ashen Memory |
| U233 | Seal Fragment | Defensive | Uncommon | encounter milestone grants ward | Frozen Star |
| U234 | Root of Dawn | Support | Uncommon | light and nature overlap grants recovery | Deep Resonance |
| U235 | Ashen Memory | Passive | Rare | shadow and ember overlap grants duration | Crown Restored |
| U236 | Frozen Star | Offensive/control | Rare | frost and astral overlap grants area | Worldsong |
| U237 | Deep Resonance | Defensive | Rare | earth and water overlap grants guard | Ashen Accord |
| U238 | Crown Restored | Offensive/control | Epic | light and forge overlap grants haste | Heart Pulse |
| U239 | Worldsong | Passive | Epic | distinct families grant capped support buff | Realm Echo |
| U240 | Ashen Accord | Offensive/control | Legendary | periodic support pulse based on owned families | Seal Fragment |

## Proposed cross-family forge recipes
- Fireball + Frostbolt: thermal alternation, alternating elemental pulses rather than additional projectiles.
- Gravity Well + Frost Storm: slow field follows the gravity field, capped control.
- Solar Orb + Guardian's Oath: orbit grants occasional ward.
- Arcane Magnet + Coin Sense: collection guidance and capped pickup radius.
- Regrowth + Overflow: excess recovery becomes ward.
- Swift Step + Wind Wake: movement leaves a longer wind field.
- Arcane Echo + Refrain: repeat events grant capped haste; repeats cannot trigger repeats.
## Character-specific planning
Do not replace approved character abilities. Proposed affinity hooks only, pending comparison with the character register: Ironclad guard/force; Embermage ember; Thornwalker nature; Nightblade shadow/motion; Dawnwarden light/guard; Gravecaller companions/shadow; Bloodforged vitality/fury; Brewmaster alchemy; Rootkeeper nature/earth; Runesmith forge/arcane; Windstrider motion/storm; Frostweaver frost. Each form can equip up to four existing permanent abilities; no universal exclusions.
## Implementation handoff (future only)
Before implementation compare names and IDs against existing source, preserve legacy IDs via aliases, verify current forging and reward contracts, reconcile final character list, test all forms, validate no duplicate acquisition, no recursive effects, bounded active objects, readability in mixed swarms and boss encounters. Balance after playtesting. Do not modify code or roadmap during documentation integration.