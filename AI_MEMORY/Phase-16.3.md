# Phase 16.3

The hosted playtest uses the existing Babylon.js rigs and Eldergrove. Keep Retro and Smooth. Preserve the separate campaign checkpoint when playing Endless.

## Combat

Click to attack, repeat or hold to chain, right click to block. Jump then press attack for an aerial strike. Keyboard and gamepad use the same attack action. A fresh press prevents the automatic Windstrider combo hop from cancelling its own attack. The existing Q skills and automatic relics remain available. Traversal owns the plunge and sends one landing event. Combat resolves damage. Movement scene samples weapon sockets in world coordinates and removes the arena offset. Six heavy contact markers cover Ironclad, Embermage, Runegolem, Bloodforged, Rootkeeper and Runesmith. Other dive centres use the landing position.

Five choices per form, four active. Omitted slot is stored per form in local storage and in campaign checkpoints. Mastery increases damage, speed and max health. Form level 30 enables additional combo effects. Overall player level and run upgrades remain separate.

## Endless

Persistent swarm with a cap of 22 regular enemies and up to two simultaneous roaming bosses from wave 16. Health increases past 40. No gateway, opening film, boss arena or campaign finish. Higher waves can change attack balance significantly. The large Babylon runtime is still the main loading cost.

## Verification

Run node tests/run.mjs and npm run build. In a browser served by Vite, run `await (await import("/tests/scene.js")).default()` on a blank same-origin page. It uses Babylon NullEngine and sandbox saves. It accelerates kills and boss damage to test transitions. The simulation checks all forms, wave 10001, campaign phases, merchant, chest, rune and gate logic. Browser smoke checks included the live menu, roster and entering Endless locally. Flat-ground tip positions were measured using rig world matrices. Full-speed balance, slopes, input hardware and sustained low-end performance need human playtesting. No external models or paid generation.
