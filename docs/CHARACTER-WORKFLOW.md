# Original character authoring workflow

Authoring only, in a prepared remote environment. Do not install software on the user's computer or connect paid providers. Preserve approved V3 native geometry and instanced runtime as a fallback. The seven original enemy sources are generated from src/rendering/enemies.ts; no downloaded character assets.

| Tool | Status and role |
| --- | --- |
| Blender 4.3.2 | Direct, headless Blender Python used for weights, animation validation, materials and GLB export. |
| [Blender MCP](https://github.com/ahujasid/mcp-for-blender) | Optional GPL-3.0 server/add-on. Direct Blender Python is sufficient here; no persistent MCP or external API connection installed. |
| [Blender Skills](https://github.com/EL4CTEO/blender-skills) | MIT workflow reference (reviewed pinned revision d26a1324ab74b5e1b952b1f7d5e776231d3aae8e). Adapted ideas to Blender 4.3; no external skill code executed. |
| [AutoRemesher](https://github.com/huxingyi/autoremesher) | MIT; native tool requires additional dependencies. Defer for sculpted meshes; V3 mesh is already low-poly. Native Blender QuadriFlow passed an isolated test: 1,536 source faces to 304 quad faces, with 1,216 finite UV corners. |
| [xatlas](https://github.com/jpcy/xatlas) | Isolated xatlas-web 0.1.0; generated and validated Hollowling body atlas, with 2,832 matching indices and 1,386 seam-split vertices. Future texture baking only; retain authored UVs in current GLBs. |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | Pinned gltfpack / meshoptimizer 1.3.0, MIT; tested vertex/index optimisation and quantization. No decoder-dependent compression in current GLBs. |
| Babylon 9.40.0 loaders | Isolated dev-only import and preview; not shipped in game. |

## Repeat in a prepared remote environment

Run from the repo root; Node, pinned root dependencies, Blender 4.3+, Playwright and a compatible Chromium are prerequisites. Check versions first and never silently install missing system tools. The approved isolated package lock is installed using `npm ci --prefix tools/character --ignore-scripts --no-audit --no-fund`. Use a writable temporary directory outside the game for generated source and screenshots.

```sh
OUT=/tmp/ash-character
mkdir -p "$OUT"
node tools/character/source.mjs "$OUT/v3.json"
blender -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 --python tools/character/rig.py -- "$OUT/v3.json" "$OUT"
for f in "$OUT"/*.glb; do
  case "$f" in *-opt.glb) continue;; esac
  tools/character/node_modules/.bin/gltfpack -i "$f" -o "${f%.glb}-opt.glb" -kn -vpf
done
node tools/character/inspect.mjs "$OUT" "$OUT"/*-opt.glb
node tools/character/atlas-check.mjs "$OUT/v3.json"
blender -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 --python tools/character/retopo-check.py
```

If necessary set ASH_CHROMIUM to the trusted existing browser executable. Run inspect on unoptimized and optimized GLBs and compare stills and a moving joint pose. Check indicated skeleton, color and weights; inspect limb roots at gameplay scale and in close-up; inspect silhouette, bow orientation, foot contacts, UV seams, invalid indices and material color; reject missing tracks or distorted joints. Preserve originals and regenerate editable .blend sources from the script. Exported JointCheck is a short validation clip, not completed production locomotion/combat rig; weighting is approximate and the topology is not a continuous anatomical quad mesh. Do not remesh an already rigged model without preserving weights, UVs, normals, textures and silhouette. Add individual locomotion clips and compare with native animations before using the GLBs in game.

The committed assets are review GLBs only. All seven loaded with joints, colours and the test clip in headless Chromium/Babylon. Combined GLB size decreased from 769,796 bytes to 408,972 bytes (46.9%). No new game runtime dependencies, no asset service fees. Do not move authoring files into the app bundle or replace the instanced crowd renderer without a measured performance comparison. Use existing toolkit browser and simulation tests.

![Seven optimized rigged models](stage5-rig-lineup.jpg)
