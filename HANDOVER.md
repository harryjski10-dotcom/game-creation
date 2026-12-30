# ASHWROUGHT handover

**Current checkpoint — Phase 13 first implementation, verification incomplete (30 December 2026).** Owner confirmed Phase 12.5 complete and authorised graphics/environment/camera/audio overhaul. Read [consolidated specification, implementation ledger, asset register and next action](AI_MEMORY/Art-Direction-Overhaul.md). All 135 automated tests and production build passed. New native Smooth/Realistic profiles and 540p Retro, original enhanced materials/terrain/vegetation, two genuine perspectives, water traversal, living effects and four original music tracks. Existing realm layout, gates, content, UI and cinematics retained. Offline six-view geometry evidence is not live screenshots. Headless timings and triangle counts recorded; actual WebGL, audio listening and complete art verification still outstanding. Stay on `ashwrought/stage11-eldergrove`, do not mark Phase 13 complete or begin Phase 14. Normal game: https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/ ; dev lab: https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/?test=dev ; comparison lab: https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/?test=visual . No public sharing or merge.

Current checkpoint — [Phase 12.5 third UI increment](AI_MEMORY/Stage-12.5-UI.md), owner instructed continued UI work. All main/character menu changes published with horizontal upgrade cards, skippable chest reveal, persistent actual ability discoveries, defeat/victory results, last-run records, shared real settings and HUD/accessibility controls. Extra UI test triggers in isolated HUD sandbox. Run mechanics and content preserved. 130/130 sequential tests passed and TypeScript/Vite build succeeded; private publication succeeded. Browser visual review unavailable (missing browser binary); await owner playtest before Phase 13. Audio, remappable bindings and remaining advanced dev controls deferred. Normal game: https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/ ; Development Lab: https://ashwrought-eldergrove.cutemerit1024.chatgpt.site/?test=dev . No merge or public sharing.

Previous checkpoint — [Phase 12.5 second UI increment](AI_MEMORY/Stage-12.5-UI.md), authorised by owner review. Main menu with five working pages, actual twelve-character roster (only Ironclad playable), rotatable live rig, approved concept portrait crop, actual mastery/kit controls, improved save confirmation, Codex, Records, Settings and bundled OFL serif/sans fonts. TypeScript and Vite build passed (existing chunk warning); 126/126 sequential automated tests passed. Browser/WebGL visual verification unavailable (missing browser executable). Normal game and isolated Development Lab remain supported. Owner-approved concept visuals retained in Mind Bank. Full reward/results/settings UI scope and Phase 13 graphics/models/animations/VFX/sound deferred; no merge or future content. Prior checkpoints below.

Latest update: original Ironclad redesign built and tested. See [model revision](AI_MEMORY/Stage-11.md). Stage 12 authorised. Earlier asset hold superseded.

## Current checkpoint · Stage 11 review

Player confirmed Stage 10 complete. This supersedes the approval holds in the historical notes below and the Stage 10 instructions. Review branch `ashwrought/stage11-eldergrove` starts at `e8851ef` on `ashwrought/stage10-boss-workshop`. Read [Stage 11](AI_MEMORY/Stage-11.md) and the [index](AI_MEMORY/INDEX.md). No merge or deployment.

Open the normal game and choose Play / Continue. Check Save & leave, reload and Continue, then test both encounters, Ascension, death and first clear. The production build passed with the existing chunk warning. Chromium launcher lacked its executable and the separate browser could not reach the local preview. Live testing and Strong Knight import remain outstanding.

Sequential regression suite passed 112 of 112. The expanded campaign suite passed 5 of 5 separately, including mid-boss resume and mastery thresholds.

## Historical Stage 10 notes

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

### Latest Stage 10 revision 3 review state
- Model checkpoint a0e7894 followed by a presentation pass. See [visual follow-up](AI_MEMORY/Visual-Overhaul.md) and [Art Bible](AI_MEMORY/Art-Bible.md). Retained the approved raster and simulation. No audio expansion, publication, dependencies or merge.
- TypeScript, production build and 108/108 sequential tests passed. After enabling Sentinel back-face culling, rebuilt with TypeScript and reran the 9 boss tests successfully. Existing Vite chunk warning. No hardware GPU signoff.
- Original baseline 8a8af59 vs revised in Chromium 156 SwiftShader, isolated fixed camera at 576×360, idle three-quarter pose, 15 warm-up and 60 measured frames per run in old/new/new/old order. Median / p95 milliseconds across 120 samples per model per version. Sentinel 44.7 / 93.9 → 31.1 / 76.9. Beast 33.9 / 82.1 → 23.0 / 73.8. High run variance. Prior two-sided revision sample 51.1 / 109.7 and 22.3 / 57.9 respectively. These are model-only presentation intervals. Profile the full encounter on target hardware before drawing speed conclusions.
- Review capture uses the real Babylon scene in a temporary fixture with invincibility, 480×270, 5 fixed simulation ticks per frame, 12 fps, separate workshop triggers. Sentinel, gate and Beast through first attacks. No DOM or audio in the clip. Return gate sampled separately through a forced victory state. Actual progression through defeat, crystals and exit covered by regression tests. Capture files stay outside the shipped project.
- Next: inspect fast turns and charge feet, workshop preview exits, phase transformations and defeat in live play. Refine joints, foliage, light and gate composition per visual follow-up. Stage 10 open for player review. Do not start Stage 11.
