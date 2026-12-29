# Ironclad model and animation

Press C to toggle between the elevated course view and a fixed close-up facing the starting position. Press R to reset the character. This view is for checking art and poses. Use the elevated view for directional traversal.

![Chromium WebGL capture of Ironclad](docs/ironclad.png)

## Original asset manifest

All character geometry, brass and blue steel armour, ember crest, shield, Bastion Blade, helmet plume, cloth and movement poses are generated in src/rendering/ironclad.ts. The 16 × 16 textures use nearest sampling. There are no imported art files or new game dependencies. The screenshot is a capture from the production build.

The fixed-step rig combines idle breathing, stride, sprint lean, airborne pose, landing compression and dodge. It reads movement state without changing physics. Weapon and shield are visual only. The plume and sword extend outside the original controller bounds. The test course remains temporary. Review the silhouette and animation feel before adding further characters.
