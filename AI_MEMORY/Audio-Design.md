# ASHWROUGHT — Audio & Music Design
Status: Phase 13 Eldergrove audio authorised; see [implementation and asset register](Art-Direction-Overhaul.md). This document retains the full proposed six-realm register and later expansion plans. No future realm audio implemented.

## Context and constraints
Recovered master specification, Character-Design.md, Enemy-Design.md and Boss-Design.md. Story context: Ashen Seal, six fragments, corrupted Worldheart, Ashen Echoes, final prison, legendary guardian. Full Story-Lore and Round-Map files were not independently retrieved; reconcile before implementation. Preserve existing Eldergrove audio if approved. Browser-based TypeScript/Babylon.js, serious pixel-textured dark fantasy, no voice acting requirement. All names, tempos, budgets and cues below are proposals, not existing recordings.

## Music direction and register
Original four-note Ashen Seal motif: rising minor third, falling step, rising fourth; use as a compositional seed, not a reference to existing music. Restrained medieval instrumentation, orchestral textures and subtle electronic accents. Avoid cartoon and constant chiptune sounds. Each realm has a 90–150 second seamless base loop and three synchronized stems (rhythm, harmonic tension, climax). All stems share tempo, meter and loop length. Boss suites can reuse realm instrumentation but need distinct motifs.

| ID | Context / proposed title | Tempo target | Palette and progression |
|---|---|---:|---|
| M00 | Main menu — The Ashen Seal | 72 | Solo cello, lute, soft choir; hopeful motif emerging from dark drone; 2–3 min loop |
| M01 | Eldergrove — Whispers of the Ancient Wood | 84 | Flute, bowed strings, wooden drums; forest mystery to urgent rhythm |
| M02 | Fallen Crown — Kingdom of Ashes | 96 | Bells, brass, restrained ceremonial drums; fallen royal grandeur |
| M03 | Hollowmere — Beneath Still Waters | 78 | Breath-like choir, low strings, watery resonances; unsettling syncopation |
| M04 | Frostpeak — The Frozen Silence | 88 | Glass chimes, cello, wind textures; increasingly sharp rhythmic accents |
| M05 | Deep Below — Heart of the Abyss | 100 | Resonant metal, low drums, cavern drones; subterranean pulse |
| M06 | Ashenreach — The Last Ember | 112 | Choir, orchestral percussion, distorted magical textures; motif nearly resolved |
| M07 | Endless — Echoes Without End | 120 | Medieval/electronic fusion, alternating realm motifs and three intensity stems |
| M08 | Worldheart restored | 72 | Original menu motif resolved warmly; 20–40 sec ending, no elaborate cinematic |

## Encounter suites
One mid-round and one main-boss cue per realm (12 total). Production-efficient approach: six mid-round arrangements built from realm stems plus a distinct lead, six main-boss loops with phase layers. Existing boss phase events authoritative; never change mechanics for music. Mid-round cues must allow ordinary enemy feedback. Names below are music titles, not new bosses.
| Realm | Mid-round cue | Main cue |
|---|---|---|
| Eldergrove | Timber Tyrant — Roots Awaken: wooden thuds, low strings | Hollow King — Crown of Thorns: ominous choir, three intensity layers |
| Fallen Crown | Gilded Sentinel — Broken Ceremony: bell and measured rhythm | Crownless Regent — The Empty Throne: royal brass, spectral choir, three layers |
| Hollowmere | Miremaw — Stirring Waters: low bubbling texture | Drowned Oracle — Sunken Prophecy: watery choir and evolving string layers |
| Frostpeak | Avalanche Hymn: icy percussion | Winter's Dominion: cold strings, rising brass |
| Deep Below | Stone Awakens: resonant stone rhythm | Beneath the World: deep choir and metallic accents |
| Ashenreach | Furnace Oath: ember percussion | The Final Seal: unique full orchestral motif, corruption motif, final resolution; strongest musical climax |
Later boss names/phase counts must be bound to Boss-Design.md, not inferred from cue titles. Each boss has arrival accent, anticipation cue family, phase accent and release cadence; no extra phase invented. Phase changes add layers, not full restarts. Final boss receives bespoke theme and ending, not merely louder generic music.

## Environmental ambience
Eldergrove: leaves, birds, distant branches, chapel wind, bridge water. Fallen Crown: wind through ruins, cloth, occasional bell. Hollowmere: water laps, reeds, bubbles, distant insects. Frostpeak: gusts, snow crunch, ice resonance. Deep Below: drips, cavern resonance, stone settling. Ashenreach: distant volcanic rumble, ash wind, ember crackle. Use one seamless stereo bed per realm, 3–5 sparse landmark emitters, randomized intervals and distance fades. Avoid loud jump scares. Ambience remains beneath warning cues.

## Character sound register
Use shared surface footsteps (grass, stone, mud, snow, gravel), light/medium/heavy movement profiles, jump/land, dash/slide and hover families. 3–5 variations per common sound. Character signature layers:
| Form | Movement | Signature ability texture |
|---|---|---|
| Ironclad | heavy armour, measured footfall | metallic ring, shield resonance, Bastion Blade and Shieldquake distinct |
| Embermage | cloth and soft steps | warm crackle and magical swell |
| Thornwalker | light leather, foliage | airy flick and woody resonance |
| Rift Rider | smooth hover hum, glide | spatial shimmer, short pulse |
| Runegolem | stone footfall, rune hum | crystalline low resonance |
| Gravecaller | soft robes, hollow air | spectral whisper without intelligible speech |
| Bloodforged | heavy armour, dark resonance | deep magical pulse |
| Scrapling | small mechanical ticks | springy mechanical chime, serious not comedic |
| Rootkeeper | wood creak, leaves | growth rustle and earthy resonance |
| Runesmith | boots and metal tools | forge ring and harmonic rune chime |
| Windstrider | light steps and air | wind sweep and bell overtone |
| Frostweaver | light cloth, frost texture | ice chime and crystalline swell |
Legendary guardian: bespoke resolved Seal motif, radiant resonance; do not change roster/unlock design. Transformation: short original Seal flourish, shared base with form-specific tail. No full voice packs needed.

## Enemy and ability audio
Eldergrove: Hollowling dry rustle; Barkbound wood creak; Thornstalker airy magical cue; Ruinboar hoof rhythm; Blightwisp airy aura; Sporekeeper soft bubbling cue. Preserve existing assets. Other realms: reuse humanoid, floating, quadruped, construct and blob families where appropriate; Fallen Crown metallic/bell accents, Hollowmere water/reed, Frostpeak ice/wind, Deep Below stone/crystal, Ashenreach ember/rumble. Basic enemies quiet; specialists have identifiable anticipation sound; elites add a low signature layer. Bosses have unique signature and phase cue. Use animation/event bindings, not audio-driven mechanics. Ability catalogue maps to reusable fire, frost, nature, arcane, gravity, wind, lightning, physical, shield, healing, movement and utility families; add bespoke sound for defining abilities and Rune Forging. Avoid 240 individually produced packs. Common event set: start, sustain if needed, contact, end; variations and pitch jitter kept subtle. Automatic repeated effects are rate-limited and aggregated.

## Feedback and UI register
| Event | Sound brief |
|---|---|
| XP pickup | soft ascending crystal tick, aggregate rapid pickups |
| Coin pickup | short metallic clink, distinct from XP |
| Level up | warm two-part flourish; music briefly ducks |
| Chest opening | latch then magical shimmer; no casino sounds |
| Rarity | progressively richer harmonic accent; never rely on sound alone |
| Selection / hover / back | restrained click, soft tick, descending tap |
| Invalid action | muted low tap |
| Upgrade confirm | concise rising chime |
| Forge | resonant strike plus two blended elemental tails |
| Shrine / fountain | stone resonance / water chime |
| Character unlock | original Seal motif, 2–4 seconds |
| Achievement / mastery | short distinct cadence |
| Boss arrival / clear | signature accent / resolved cadence |
| Fragment collection | recurring Seal motif with realm-specific instrument |
| Realm transition | short portal swell, crossfade to next ambience |
| Run end / continue | subdued closure / gentle reprise |
| Low health | optional restrained pulse, cooldown and visual counterpart |

## Dynamic playback
State priority: paused/choice overlay > cinematic > main boss > mid-round boss > realm intensity > menu. Preserve underlying musical position when possible. Director intensity normalized 0–1 from existing game state; proposed thresholds .25/.50/.75 with hysteresis .08 and 8–12 s dwell. Add stems at bar boundaries; 1–2 bar crossfade, immediate short warning cues. No audible wave counting. Boss phase events trigger stingers and next-bar layer changes. Boss end releases tension, then returns to realm or transition. Choice overlays reduce music and ambient level, preserve position; pause/focus loss suspends gameplay sounds. Cinematics skippable, no voice acting; skip cancels queued cues and resolves music state. Endless uses rotating realm colors and recurring boss cues, with periodic lower-intensity musical passages to reduce fatigue; no gameplay changes.

## Browser implementation targets (future only)
Web Audio API or existing engine audio abstraction; unlock via explicit Play interaction, handle blocked audio gracefully. Buses: master, music, ambience, gameplay, UI; independent saved sliders and mute. Suggested initial gains 80/55/45/75/65 percent, tune by listening. Limit simultaneous gameplay voices to 24–32, reserve 4 for critical cues, prioritize player and boss signals, distance-cull minor enemies, aggregate repeated pickups and impacts in 80–150 ms windows. Use gentle ducking for rewards and warnings, avoid clipping; no mandatory stereo positioning for important cues. Source masters WAV PCM 48 kHz 24-bit; short effects mono where suitable, music/ambience stereo; deploy compressed Ogg/Opus or AAC with tested browser fallback; retain loop points and verify seamless decoding. Stream or load music per realm, preload critical effects only, unload unused buffers. Target initial audio download under 8 MB and active decoded buffers under 40 MB; provisional, profile actual hardware. No new paid dependency. Respect reduced sensory settings, visual equivalents, mute and volume controls.

## Asset sourcing and licence register (library-level candidates)
Checked 30 December 2026. No files acquired, auditioned or approved. Exact individual filenames, creators and formats must be recorded at acquisition; do not treat library listing as verification of individual files.
| Source | Creator | Licence / attribution | Format / purpose |
|---|---|---|---|
| https://sonniss.com/gameaudiogdc/ | Sonniss and individual contributing vendors | https://sonniss.com/gdc-bundle-license/ — royalty-free commercial synchronization; no attribution required; no standalone redistribution or AI/ML training | Archive ZIP; individual audio formats not checked, verify WAV availability; ambience and general fantasy Foley candidates |
| https://gdc.sonniss.com/ | Sonniss and contributing vendors | Same bundle EULA, verify applicable version at download | ZIP collections; individual formats unverified; select only necessary effects |
| https://www.incompetech.com/music/royalty-free/music.html | Kevin MacLeod | CC BY 4.0 for listed licensed tracks; visible title, creator, source, licence link and modification notice | Music downloads, exact format per track not verified; temporary music candidates only |
| https://creativecommons.org/licenses/by/4.0/ | Creative Commons | CC BY 4.0 terms | Licence reference, not audio |
| https://av.incompetech.com/ | Kevin MacLeod | Site describes instruments as CC0; verify specific package and dependencies | Instrument software, exact format unverified; optional original composition tool, not ready-made soundtrack |
Kenney and OpenGameArt source access was blocked during verification; not approved or relied upon. Do not use commercial game soundtrack recordings. Royalty-free does not mean public domain. Prefer original compositions for final music, use sourced Foley selectively. For Sonniss, verify browser deployment and repository distribution terms before including any files; never publish raw library archives. Do not train models on restricted samples. For CC BY assets include credit in accessible in-game credits and asset manifest. Example: [track title] — Kevin MacLeod (incompetech.com), CC BY 4.0, https://creativecommons.org/licenses/by/4.0/; edited/looped if applicable.

## Original asset priorities and low-effort production
P0: main motif, menu, Eldergrove loop and stems, two existing boss suites, core XP/coin/level/UI cues, Ironclad signature, Seal transition, forest ambience. P1: five realm loops, ten boss suites, five ambience beds, other form signature layers, shared enemy and ability families. P2: Endless suite, guardian, final restoration cue, extra variations. Proposed full music scope: 9 main-context compositions plus 12 encounter arrangements (21 total), with shared stems and short stingers. Start with 40–60 reusable effects for vertical slice, expand to 100–150 source effects only if necessary. Commission or compose original music under documented commercial rights; retain stems and source project. Do not generate sound-alikes. Original priority: Seal motif, final boss, main menu, progression signatures, transformation, Rune Forging and Endless. Generic footsteps, ambience and material Foley can be licensed.

## Acquisition manifest and QA
For every asset record stable ID, event, exact source URL, filename, creator, licence/version, download date, attribution text, modification notes, original format/sample rate/channels, runtime format, duration/loop points, checksum, approval status and repository distribution restrictions. Keep licence evidence alongside manifest. Test all cues against animation timing, repeated swarms, 200-enemy benchmark, simultaneous rewards, muted music, browser autoplay, focus/pause, save/continue, cinematic skip, phase changes, loop seams, transitions, mono playback, clipping, memory and download budgets. Verify music never masks essential cues. Test all six realm identities independently and ensure final theme feels distinct. No audio imported or tested in this planning pass.

## Integration gate
Place this document at AI_MEMORY/Audio-Design.md and index it when repository access is available. Compare against existing docs and report conflicts (including historical wave-count and unlock discrepancies); do not change mechanics, code, Phase 10, or roadmap. This is a standalone planning artifact, not a repository commit. No exact individual asset approvals or listening tests have occurred.
### Recovered existing playtest tracks

Phase 16.5 private source version 11 (`5314c46da2626e32dc2fc9f787c80bd8412f6fd7`) already used `public/audio/armoury.ogg`, `endless.ogg`, and `onslaught.ogg` for character selection, survival, and later campaign combat. Recovered byte-for-byte from the user's existing project, not regenerated or fetched from external music sources. Original generation/licence evidence for these three tracks has not been located in the recovered notes; verify before public distribution. Audio mix and transitions still need listening acceptance.
