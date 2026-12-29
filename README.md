# game-creation

## ASHWROUGHT

Original single-player medieval fantasy survival roguelite. This branch is **Task 001: technical foundation only**.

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

Vite produces static files in `dist/`. The relative base supports a repository subpath on static hosting. No deployment has been configured. The placeholder green ground and rotating gold cube are solely an engine smoke test, not final artwork or gameplay. A supported WebGL browser is required.

## Structure

- `src/core/`: deterministic fixed-step clock and runtime lifecycle state.
- `src/rendering/`: Babylon engine, temporary scene and render lifecycle.
- `src/ui/`, `src/styles/`: minimal accessible status and error interface.
- `tests/`: non-WebGL unit tests.
- Future gameplay, content data and persistence modules will be introduced in their approved phases.

Read `ASHWROUGHT-Master-Specification.md` and `ASHWROUGHT-Codex-001-Architecture.md` for scope. No additional phase libraries are installed yet. Later phases will add player camera/movement, original assets, combat, enemies, map generation, reward systems and saves in order. Do not merge until reviewed.
