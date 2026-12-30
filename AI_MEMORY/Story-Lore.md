# ASHWROUGHT — Story & Lore

Status: approved narrative direction and delegated creative decisions. Planning reference, not an implementation specification.

## Core identity
ASHWROUGHT is a gameplay-first, Megabonk-inspired survival roguelite with high-detail 3D pixel art. Lore supports exploration, progression and replayability; it must not interrupt the core loop. All playable forms share one protagonist and campaign.

## History and magic
Six provinces once formed a kingdom sustained by the Worldheart. Primordial Runes shape its energy; Rune Forging combines powers. A legendary guardian imprisoned an ancient god beneath Ashenreach using the Ashen Seal. Six fragments were entrusted to regional guardians. As the god awakened, corruption spread through the rune network, severed realm connections and trapped the legendary guardian alongside the Worldheart.

## Protagonist and forms
An ordinary adventurer discovers the incomplete Ashen Seal in Eldergrove. The relic contains magical imprints of ancient warriors and creatures, allowing transformation into playable forms. Ironclad is the initial form; the ordinary adventurer need not be a separate playable class. Existing XP and character unlock systems awaken additional forms. Switching forms during play is the same protagonist changing form, not a new story. Preserve existing character designs, abilities, progression and switching rules; this lore does not prescribe new mechanical restrictions. Permanent form unlocks remain separate from run-specific seal fragment collection. Phase 13 owner clarification: the opening adventurer is a distinct, original detailed travelling character in a layered cloak, hood and travelling gear; not Ironclad before transformation, not a new selectable form. See the [art-direction checkpoint](Art-Direction-Overhaul.md#fourth-revision--blackwater-traversal-and-original-wayfarer-30-december-2026). The rescued guardian becomes an additional unlockable form after campaign completion; identity and mechanics remain for Character Design.

## Realm progression
Each main boss yields one fragment. Fragments 1–5 restore successive passages and access to the final prison; fragment 6 completes the relic after the final encounter. Fragment names are working names. Mid-round encounters provide optional environmental clues. Existing wave, checkpoint and gateway systems remain authoritative; this document does not set thresholds.

| Realm | History and map direction | Fragment | Narrative reveal | Encounter context |
|---|---|---|---|---|
| Eldergrove | Existing map; enchanted outer woodland, ruins and ancient rune network; adapt lore to existing geometry, not vice versa | Verdant | Discover relic and first hints of corruption | Existing bosses unchanged |
| The Fallen Crown | Ruined capital; open plazas, broken streets, courtyards and royal architecture | Royal | Six provinces once united; murals hint at god | Royal protector / capital guardian |
| Hollowmere | Flooded settlements, raised paths, marsh islands, bridges and ruined waterways | Hollow | Corruption travels through the kingdom's foundations | Marsh creature / waterway guardian |
| Frostpeak | Snowy mountain terraces, broad passes, frozen ruins and rune sanctuary | Glacial | Records reveal god's prison and missing guardian | Mountain sentinel / sanctuary guardian |
| The Deep Below | Broad cavern chambers, crystal fields, ancient rune structures and connecting tunnels | Abyssal | Discover route to prison and trapped guardian | Ancient construct / subterranean seal guardian |
| Ashenreach | Volcanic plains, basalt formations, ash-covered ruins and ancient prison landmarks | Ashen | Confront god, restore Worldheart, rescue guardian | Prison sentinel / imprisoned god |

Encounter context is narrative only; no new boss designs, names, models, attacks or arenas are specified. Keep the god's foreshadowing gradual: distant silhouette, murals, magical projection, historical records, prison imagery, final reveal. Map concepts are directions, not approved layouts. Existing Eldergrove geometry and bosses must not be redesigned for lore.

## Presentation
First opening: briefly show the kingdom, the seal breaking, the adventurer finding the relic and awakening Ironclad. Example text: 'The Ashen Seal remembers the forms of ancient champions. As your power grows, more awaken.' Realm arrival: short camera sweep of actual map with title and one or two lines of text. Main boss completion: show fragment joining relic, then passage opening. Final ending: complete seal, restore Worldheart, free guardian, show character unlock and post-story options. Use simple in-engine cameras, text, music and existing effects. No voice acting or lengthy dialogue. Suggested timings: opening 15–25s, arrivals 4–6s, optional midpoint 1–3s, fragments 3–5s, ending 15–25s. All skippable; minimize repeats. Timings are flexible.

## Post-story
The god's defeat ends the source of corruption, but Ashen Echoes remain, allowing enemies and bosses to manifest again. Unlock independent realm revisits, Endless Survival with bosses roaming normal maps, campaign replay and the rescued guardian form. The Seventh Gate is revealed but remains locked; it is not needed to access post-story modes. Do not develop a seventh realm or future story now. The title means a world reforged from its ashes.

## Integration constraints
Use this reference for future maps, UI text, transitions, gameplay context and character unlock presentation. Do not replace existing systems or alter active development merely to match lore. Verify against repository state and flag conflicts. Preserve the established art style and performance. Detailed boss/enemy designs, arenas, map layouts, guardian identity and implementation remain separate workstreams.

## Current Eldergrove implementation reference
The approved narrative remains unchanged. Phase 13 maps the opening and guardian scenes to actual Eldergrove geometry using the [latest storyboard and implementation checkpoint](Art-Direction-Overhaul.md). The ordinary adventurer appears only as a cinematic prop; no new playable form or mechanical lore restrictions. The 30-second first-run opening and skippable boss transformation films are owner-authorised timing refinements.
