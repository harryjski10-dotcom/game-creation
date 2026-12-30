# Engineering and verification
Status: active | tags: architecture, dependencies, tests
Babylon.js TypeScript Vite browser-first; remote Blender approved, no user-local installation. Original assets and licensed dependencies only. Preserve lockfile, separate simulation/render/UI. [Stage 10](../docs/STAGE-10.md) records 104 passing tests and build at revision 2; live WebGL unavailable, visual approval rejected. Run node --test --test-concurrency=1 tests/*.test.mjs and npm run build; actual browser QA required for art. Keep incremental verified commits on review branch. No merge without approval. Existing large chunk warning. Inspect [toolkit](../docs/TOOLKIT.md), [candidates](../docs/CANDIDATES.md), [character workflow](../docs/CHARACTER-WORKFLOW.md) when relevant.
Backlink: [index](INDEX.md).

Default to one lead. Retrieve only relevant notes and source. Reuse existing assets, tools and tests. Batch checks, use independent parallel work only where it saves effort, and record evidence and next actions at recoverable checkpoints. Follow [Art Bible](Art-Bible.md) for character work. Chromium SwiftShader works for isolated WebGL inspection as of revision 3.
