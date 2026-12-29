# Camera review

C switches between main and close-up. The main horizontal offset is 15.8 metres (previously 13.4), and its height offset is 13.9 metres (previously 11.8). Close-up trails the rendered player heading at 11.2 metres back and 8.45 metres high. Both views remain elevated. Gate framing and reset are retained. Movement input remains world-relative; changing this is a separate gameplay decision. View changes switch presets immediately; continuous tracking is smoothed. Close view loads the surrounding woodland chunks for turning in every direction.

Verification: production TypeScript/Vite build succeeded (existing chunk-size warning). 36/36 tests passed; tests cover zoom bounds, rear tracking in multiple directions and reset. Browser captures at 960x540 Classic mode show main, close-up, side turn, reset and gate preview. Software/browser performance on user hardware and all terrain crossings with the close camera are not established. Existing public site was not deployed.
