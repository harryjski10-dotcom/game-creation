# game-creation

## ASHWROUGHT

Original single-player medieval fantasy survival roguelite. Task 001 established the technical foundation. Task 002 adds a temporary Ironclad movement and camera course, not final gameplay or artwork.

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
- R: reset to the starting position.

Try jumping onto the staggered platforms, sprinting into the ruins, dodging away from a wall, and moving behind a tall obstruction. The placeholder armour silhouette and course are intentionally temporary. Controls and movement values are tuning defaults, not locked balance.

## Structure

- `src/core/`: deterministic fixed-step clock and runtime lifecycle state.
- `src/gameplay/`: input, adjustable movement simulation and authoritative course colliders.
- `src/rendering/`: Babylon engine, elevated follow camera, temporary scene and render lifecycle.
- `src/ui/`, `src/styles/`: minimal accessible status and error interface.
- `tests/`: unit tests and headless Babylon scene integration test.
- Future gameplay, content data and persistence modules will be introduced in their approved phases.

Read `ASHWROUGHT-Master-Specification.md`, `ASHWROUGHT-Codex-001-Architecture.md` and `ASHWROUGHT-Codex-002-Movement.md` for scope. No additional runtime dependencies are installed yet. Real WebGL and human movement feel need verification before declaring the controller final. Do not merge until reviewed.
