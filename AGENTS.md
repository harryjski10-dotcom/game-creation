# ASHWROUGHT / Game Creation
- At session start read HANDOVER.md when present; verify the current branch and checkpoint. Update handover and commit after each verified increment.
- Read ASHWROUGHT-Master-Specification.md and the numbered task for each phase. Respect approved scope and review gates.
- Original single-player medieval fantasy roguelite, browser first; Babylon.js, TypeScript, Vite. No user-local installation, multiplayer, or backend in the vertical slice. Remote Blender authoring is approved; gameplay stays Babylon.js. See docs/CHARACTER-WORKFLOW.md.
- Old SHIFT prototype is unrelated. Never use protected music, copied game assets, or unlicensed textures. Track original asset provenance and dependency licenses.
- Use remote npm workflow with pinned dependencies and committed lockfile. Add approved libraries only at their relevant phase after compatibility tests.
- Keep simulation separated from rendering/UI; bounded timestep, responsive input, pooled entities and measured performance when gameplay arrives.
- Run typecheck, tests and production build for each phase. Browser QA if available; report limitations honestly. Keep changes on a review branch. Do not merge or deploy unapproved changes.
- For development diagnostics read docs/TOOLKIT.md and tools/ash/AGENTS.md. Check docs/CANDIDATES.md before recommending dependencies. Use the isolated lab for visual work. Never ship lab files or silently install missing tools.
