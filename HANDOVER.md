# ASHWROUGHT handover

- Branch: `ashwrought/stage10-boss-workshop`. Stage 9 baseline `637d43f6ff6f7f68d9fe0b71697b156766a9b9fb` and prior Stage 9 private playtest remain intact.
- Current stage: Stage 10 revision 2 implemented and automated checks passed; **player approval pending** (first review approved encounter core only, requested major art/animation/arena/camera/cinematic improvements). Latest branch HEAD is the recovery checkpoint.
- Requirements and verification: [Stage 10](docs/STAGE-10.md). Original roadmap: [Master specification](ASHWROUGHT-Master-Specification.md); Stage 10 supersedes older boss concepts.
- Implemented: Sentinel/Beast remodelling, articulated IK attack poses, phase details, brighter detailed sanctuary and gates, camera framing, four skippable real-time cinematics, synchronized impact/spell FX, workshop, health bars, abilities, crystal/exit flow. No wave schedule tuning yet.
- Relevant sources: `src/gameplay/{boss,boss-cinematic}.ts`, `src/rendering/{sentinel,beast,boss-view,gates,movement-scene}.ts`, `src/ui/boss-menu.ts`, `tests/boss.test.mjs`.
- Testing: production build and 104/104 regression PASS. Offline Blender inspection performed on actual generated geometry; cloud browser WebGL unavailable, final live visual/animation/framerate NOT VERIFIED. No new dependencies. Existing large chunk warning remains.
- Private playtest: https://ashwrought-boss-workshop-hs.cutemerit1024.chatgpt.site/?test=bosses#bosses (revision 2 publication succeeded, 30 December 2026).
- Next action: implement [revision 3 visual overhaul](AI_MEMORY/Visual-Overhaul.md), design first, then actual rendered QA and player approval. Revision 2 visual execution rejected; functional core retained.
- Mind Bank foundation created early with user approval. Start at [index](AI_MEMORY/INDEX.md). Complete migration and fresh-session verification as needed. **Do not begin Stage 11 before Stage 10 approval.**

### Revision 3 in progress (supersedes revision 2 status above)
Started from 41c1630. See [visual overhaul](AI_MEMORY/Visual-Overhaul.md) for staged camera and sanctuary work. Typecheck, production build (chunk warning), 104 existing tests and new director test passed. Isolated WebGL samples now possible via system Chromium SwiftShader. Published playtest still revision 2. Keep Stage 10 open.

### Latest Stage 10 revision 3 checkpoint
- Follow-up to c82c804. See [visual overhaul](AI_MEMORY/Visual-Overhaul.md) for model revisions, cinematic framing, sanctuary fixes, sound provenance, QA and remaining tasks. No gameplay balance edits, new packages, merge or publication.
- Final TypeScript check and Vite build passed with existing chunk warning. 105/105 regression tests passed including camera lens reset and ground texture wrap. Production Chromium 156 Classic Sentinel title and Escape verified.
- Single isolated Chromium 156 SwiftShader WebGL sample at 640×360, fixed Beast gameplay camera, no ordinary enemies, 10 warmup and 40 measured frame intervals. Median 206.65 ms, p95 426.5 ms, far above 16.7 ms. No hardware GPU signoff. Profile on target hardware. Player approval remains pending. Stay in Stage 10.

### Stage 10 revision 3 · model checkpoint following 8a8af59
Read [Art Bible](AI_MEMORY/Art-Bible.md) and [model notes](AI_MEMORY/Visual-Overhaul.md). Both faces rebuilt with original Blender cages, both rigs use indexed curved surfaces and displacement-driven stance. TypeScript, production build, 105 regressions and two additional topology/stride checks passed. Matched WebGL model views inspected. Continue cinematic and moving gameplay review. Keep audio unchanged. Player approval pending.
