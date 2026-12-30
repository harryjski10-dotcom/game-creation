# Stage 10 · Eldergrove boss workshop
Review branch ashwrought/stage10-boss-workshop. Restore from the latest commit here after interruption. Stage 9 remains independently playable at commit 637d43f. Do not merge until player review.

## Approved direction
Manual workshop triggers replace wave prerequisites for now. Rootbound Sentinel rises in a clearing, 500 HP, two phases at 50%, no more than two ordinary foes. Ancient Forest Beast enters the dark open arena after walking through the rising north gate. 1000 HP, three phases at 65% and 30%, 300 base player HP, six single-use 25 HP crystals. Retain abilities, upgrades and forging. Smaller exit after victory leads to Demo Complete. The new bosses supersede Timber Tyrant and Hollow King in the original design. Prioritise articulated silhouettes, grounded movement, readable anticipation, recovery openings, and physical transformations. No final wave balance, story, audio, UI polish or Realm Two yet.

## Checkpoint 1
Inspected the existing 70 m arena and two animated gates. Preserve the gate traversal state machine. Implementation and verification pending. Use node --test --test-concurrency=1 tests/*.test.mjs and npm run build. Keep player review pending until visuals and timing have been played.
