# game-creation

## ASHWROUGHT

Original single-player medieval fantasy survival roguelite. Task 001 established the technical foundation. Task 002 adds the movement course. Task 003 adds the original Ironclad rig and procedural animation. See [the model and browser capture](ASHWROUGHT-Codex-003-Ironclad.md).

Stage 4 opens in [Eldergrove](ASHWROUGHT-Codex-004-Eldergrove.md). Walk north to cross the bridge and visit the ruined chapel.

## Run in the remote development environment

Node 24+ and npm. These commands run inside Codex's remote environment, not on the player's computer.

```sh
npm ci
npm run dev -- --host 0.0.0.0
npm run typecheck
npm test
npm run build
npm run preview -- --host 0.0.0.0
```

Vite produces static files in `dist/`. The relative base supports a repository subpath on static hosting. No deployment has been configured. A supported WebGL browser and keyboard are required for the interactive course.

## Movement controls

- WASD / arrow keys: movement relative to the fixed elevated camera.
- Shift: sprint.
- Space: jump.
- E: directional dodge (cooldown).
- C: toggle character close-up.
- R: reset to the starting position.

Explore the three river crossings and woodland paths. The landmarks are currently scenery.

## Structure

- `src/core/`: deterministic fixed-step clock and runtime lifecycle state.
- `src/gameplay/`: input, adjustable movement simulation and authoritative course colliders.
- `src/rendering/`: Babylon engine, elevated follow camera, temporary scene and render lifecycle.
- `src/ui/`, `src/styles/`: minimal accessible status and error interface.
- `tests/`: unit tests and headless Babylon scene integration test.
- Future gameplay, content data and persistence modules will be introduced in their approved phases.

Read `ASHWROUGHT-Master-Specification.md`, `ASHWROUGHT-Codex-001-Architecture.md` and `ASHWROUGHT-Codex-002-Movement.md` for scope. No additional runtime dependencies are installed yet. Chromium WebGL smoke testing passed. Human movement feel needs verification before declaring the controller final. Do not merge until reviewed.

## Stage 6 combat playtest

See [Ironclad combat](ASHWROUGHT-Codex-006-Combat.md) for the survival controls, current balance and validation notes.

[Stage 6.5 movement lab and development handover](docs/STAGE-6-5.md) — awaiting player review.
