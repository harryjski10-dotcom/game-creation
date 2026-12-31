# ASHWROUGHT

Original browser-first, single-player medieval fantasy survival roguelite. Current vertical slice: Eldergrove, Ironclad, ordinary enemy roster, two boss encounters, XP, automatic abilities, exploration rewards, mastery, cinematic sequences, menus and isolated development workshops. Future content remains deferred.

## Start in the remote development environment
Node 24+ and npm; no user-local installation required.

```sh
npm ci
npm run dev -- --host 0.0.0.0
node --test --test-concurrency=1 tests/*.test.mjs
npm run build
node tools/ash/check-entry.mjs
npm run preview -- --host 0.0.0.0
```

Production static files are in `dist/` (relative asset URLs); a functioning WebGL browser is required for gameplay, not for Developer Lab navigation. Add `?test=dev` for the navigation-only isolated developer hub, `?test=visual` for graphics comparison and 200-enemy test, `?test=bosses` for encounters, and `?test=movement` for movement. Never use workshop rewards in campaign saves.

Current bindings: WASD/arrow keys movement, Shift sprint, Space jump, E dash, V roll, X slide/drift, F/left click sword, Q Shieldquake, B interact, C camera switch, RMB/Alt-LMB drag in Close for orbit and scroll zoom. Phase 14.5 proposes revised remappable/controller bindings; these are not yet implemented.

## Source and handover
- `src/core`, `src/gameplay`: bounded clock, deterministic simulation, progression and data.
- `src/rendering`, `src/ui`, `src/styles`: Babylon scene, UI, audio and visuals.
- `tests`: simulation, graphics, UI, persistence and regression checks.
- `tools`: scoped offline authoring and diagnostics only; not in runtime bundle.
- [Current handover](HANDOVER.md), [Mind Bank](AI_MEMORY/INDEX.md), [Phase 14](AI_MEMORY/Phase-14.md), [toolkit](docs/TOOLKIT.md). Read only relevant notes.
- [Master specification](ASHWROUGHT-Master-Specification.md) and earlier [architecture](ASHWROUGHT-Codex-001-Architecture.md) contain historical design, not current control or deployment instructions.

Work on the review branch; verify, commit and stop for owner approval. No unsolicited deployment, merge, extra frameworks, provider installations or future realm development.
