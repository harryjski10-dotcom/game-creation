# CODEX 001 — ASHWROUGHT: Project foundation
Send this task to Codex in the game-creation repository. Only implement phase 1, not the complete game.

You are building ASHWROUGHT, an original single-player browser-based medieval fantasy survival roguelite. The approved master specification is ASHWROUGHT-Master-Specification.md. If it is available in the repo, read it first; otherwise use the scope below and do not invent later gameplay. The old SHIFT prototype is unrelated and must not be used. Preserve any unconnected existing files; report conflicts. The user cannot install local software, so perform all toolchain work in the remote Codex development environment.

## Scope: foundation ONLY
1. Inspect the repository and existing instructions. If empty, scaffold an npm/Vite/TypeScript app with Babylon.js as a pinned compatible package dependency; commit a generated lockfile. Do not use a floating runtime CDN, add a backend, or use Blender. No online multiplayer or account system.
2. Use a clear directory layout, e.g. src/core (lifecycle, timing, game state), src/rendering (engine/scene), src/game (future domain logic), src/ui (DOM/CSS), src/data (typed content definitions), src/persistence (future), src/styles, tests; keep empty future folders as documented placeholders rather than empty modules. Add README and/or AGENTS.md with original-game scope, no local user install, static web hosting, approval gates, asset provenance, and test expectations.
3. Create a minimal runnable desktop-browser shell with an accessible full-viewport canvas, simple temporary engine test scene (floor, camera, a lit mesh) and branded ASHWROUGHT loading/error message. It is a technical smoke test, not the intended final 3D visual quality. Clearly label it as such. Handle unsupported WebGL with an honest visible error. No real character models, map generation, gameplay, combat, reward systems or visual menus yet.
4. Implement a clean start/stop/dispose engine lifecycle and resize handling; establish a bounded timestep/loop abstraction that can later separate simulation from rendering. Pause/handle hidden tab appropriately. Do not add speculative ECS or complex dependencies at this stage.
5. Support deployment as a static Vite build at a GitHub project subpath (e.g. relative base, verify asset URL behavior). Do not configure public deployment or change visibility at this stage. Never store tokens/secrets, add analytics or fetch protected music/art. All eventual assets original and no local Blender requirement.
6. Add scripts for dev, build, typecheck, test, and preview. Include small deterministic non-WebGL tests for core timing/state logic. If feasible, verify engine initialization and screen rendering in a real browser; don't claim browser QA was done if environment lacks WebGL/browser. Document commands and how to run them remotely.
7. Use separate readable files rather than one monolithic script. Avoid filler decorative screens; visual designs are handled in later phases.

## Acceptance criteria
- Fresh dependency install using lockfile succeeds in remote environment (if network/package installation blocked, report exact blocker; don't silently substitute dependencies).
- Typecheck, tests, production build succeed and output is static.
- App loads a technical smoke scene, renders and resizes cleanly if real WebGL is available; no unexpected console errors or misleading unfinished controls.
- Error message if WebGL unavailable, cleanup/reset not leaking event listeners or engine instances.
- Exact files and commands tested are reported; clear any limitations (especially no browser QA or no performance testing).
- No gameplay systems, public deployment, other phases, or unnecessary dependencies added.
- End with concise summary, changed file list, test results, what is and isn't working, and await review. Work on a feature branch/PR if supported by Codex rather than overwriting unrelated main-branch changes. Do not merge without review.

Do not begin phase 2 until the user approves phase 1.
