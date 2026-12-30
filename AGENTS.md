# ASHWROUGHT / Game Creation
- At session start read HANDOVER.md when present; verify the current branch and checkpoint. Update handover and commit after each verified increment.
- Read AI_MEMORY/INDEX.md and only task-relevant notes; consult specific sections of the master specification and source as needed. Respect approved scope and review gates.
- Original single-player medieval fantasy roguelite, browser first; Babylon.js, TypeScript, Vite. No user-local installation, multiplayer, or backend in the vertical slice. Remote Blender authoring is approved; gameplay stays Babylon.js. See docs/CHARACTER-WORKFLOW.md.
- Old SHIFT prototype is unrelated. Never use protected music, copied game assets, or unlicensed textures. Track original asset provenance and dependency licenses.
- Use remote npm workflow with pinned dependencies and committed lockfile. Add approved libraries only at their relevant phase after compatibility tests.
- Keep simulation separated from rendering/UI; bounded timestep, responsive input, pooled entities and measured performance when gameplay arrives.
- Run typecheck, tests and production build for each phase. Browser QA if available; report limitations honestly. Keep changes on a review branch. Do not merge or deploy unapproved changes.
- For development diagnostics read docs/TOOLKIT.md and tools/ash/AGENTS.md. Check docs/CANDIDATES.md before recommending dependencies. Use the isolated lab for visual work. Never ship lab files or silently install missing tools.

## Mind Bank maintenance
After significant decisions or verified increments, update only relevant atomic notes, status, links/backlinks and HANDOVER.md. Archive superseded decisions; distinguish proposed, implemented, tested and approved. Never store secrets. Search locally with `git grep -in 'topic' -- AI_MEMORY` or the GitHub file search; no extra dependencies. Check relative links resolve and wiki names match note paths. Do not load the entire bank by default. Maintenance occurs during active sessions, not autonomously. Historical Stage 10 approval has been superseded by the owner. For Phase 14, follow the owner-approved review gates in AI_MEMORY/Phase-14.md: complete, verify, commit and stop after each checkpoint until explicit approval/Continue. Do not automatically progress.

## Development practice
Use [Art Bible](AI_MEMORY/Art-Bible.md) for all character work. Default to one lead, scoped Mind Bank retrieval and existing tools. Scale analysis to risk, batch related checks, and parallelise only independent work with a clear benefit and distinct ownership. Avoid duplicate research, broad scans and management infrastructure. Keep verified checkpoints with precise remaining work. No additional frameworks or paid services without approval.
