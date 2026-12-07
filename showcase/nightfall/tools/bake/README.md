# Sprite baker

Renders the game's 3D models into one atlas with an orthographic camera that matches the in-game `Camera25D`
(yaw 45°, pitch 30° → 2:1 isometric diamonds), a fixed sun, and a dark silhouette outline. The result is the
pre-rendered, saturated look of *Krafteers: Tomb Defenders* — not hand-drawn, not pixel art.

```bash
bun tools/bake/run.mjs                         # every group but the style samples → assets/atlas.{png,json}, review sheets in out/bake/
bun tools/bake/run.mjs --only sample --out out/bake-sample   # the style samples on their own (never bake them into the game's atlas)
bun tools/bake/run.mjs --only env,items --out out/bake-mine   # some groups, to another folder
```

## Files

| File | What it is |
|---|---|
| `core.js` | Camera, lights, outline, packing, review sheets. Shared: do not change the look from a model file. |
| `kit.js` | Modelling helpers (`box`, `cyl`, `cone`, `ball`, `limb`, `blob`, `tube`, `blade`, `mat`, `at`, `group`, `rng`). Add new helpers in your own model file. |
| `models/*.js` | One file per group, each exporting an array of definitions. |
| `page.js`, `run.mjs` | Browser entry and the runner (`bun tools/bake/run.mjs`, or `node …`). |

## Conventions

- **Units** are world pixels. One ground tile is 40×40. +Y is up, the ground is XZ, and the game's ground `(wx, wy)` is three.js `(x, z)`.
- **Origin** is the footprint centre on the ground. The baker records where the origin lands in each frame (`ax`, `ay`); the game pins the sprite there.
- **Static model**: `{ name: 'env/tree_a#0', build: () => Object3D }`. Use `#0`, `#1`, … for variants (each is its own definition).
- **Character**: `{ name: 'chars/survivor', build: () => ({ root, rig, anchors(rig) }), dirs: 8, motion, clips: { walk: { frames: 6 } }, pose(rig, clip, phase, frame) }`.
  Frames are named `chars/<name>/<clip>/d<dir>/f<frame>`. The model's front is +Z. Direction `d` faces the ground
  direction `d × 45°` measured from +X toward +Z, so the game uses `d = round(atan2(fy, fx) / (π/4)) mod 8` for a facing vector `(fx, fy)`.
  `anchors(rig)` returns named world points (e.g. the right hand) that are stored in frame pixels.
- **Name prefixes**: `env/` world nodes and decor, `struct/` buildings, `items/` inventory icons, `tools/` tools held in the hand
  (built upright along +Y with the grip at the origin), `chars/` characters, `fx/` effects.

## Style rules

- Matte, saturated colours; two or three tones per material (light top, mid, dark underside) come from the lighting, so pick base colours bright enough to survive shade.
- Chunky shapes with clear silhouettes. Anything thinner than about 2 px disappears at game size (sprites are baked at 2× and drawn at half size).
- Slightly exaggerated proportions: big heads on characters, fat trunks, oversized leaves and stones.
- Details that matter at game size only: a door and a window on a hut, not individual bricks.
- Compare against the style samples (`bun tools/bake/run.mjs --only sample --out out/bake-sample`, then `out/bake-sample/preview-sample.png`) and the reference sheet `../../research/krafteers-sheet.jpg`.
  Read your own review sheet after every bake and fix what looks thin, dark, noisy or off-model.

## Things the baker does that are easy to miss

- **Camera**: one orthographic camera for everything, matching the in-game `Camera25D` exactly (yaw 45°, pitch 30°,
  2× supersampling). World `(x, z)` → screen `rx = dx·cos(yaw) + dz·sin(yaw)`, `ry = −dx·sin(yaw) + dz·cos(yaw)`,
  screen `= (cx + rx·zoom, cy + (ry·sin(pitch) − y·cos(pitch))·zoom)`. Depth for sorting is `ry`.
- **Look**: sun + hemisphere + fill light, soft shadow maps, then a post-process silhouette outline (`outlinePx`,
  `outlineColor` in `core.js`). No ground is rendered: the game draws its own blob shadows.
- **Frames** come from the projected bounding box, so round and diagonal models get frames 40–60 % larger than their
  pixels; trimming to the silhouette would shrink the atlas noticeably.
- **Output**: `atlas.webp` (lossless) + `atlas.json` = `{ scale, yaw, pitch, size, sizes, frames: { name: { x, y, w, h, ax, ay, anchors?, char?, clip?, dir?, frame?, frames?, loop?, page?, meta? } } }`.
  A definition marked `page: 1` is packed on a second page (`atlas-1.webp`, its frames carry `"page": 1`), so that no single
  texture grows past 4096 px; the engine switches pages per frame (`textures.addAtlas(key, [page0, page1], json)`). The
  companions (the villager and the tamed dog) live there. To re-pack the first page differently, bake with `--only`.
  `ax, ay` is where the model's origin landed, in frame pixels; character frames carry their clip metadata and anchors.
- **Harness**: `run.mjs` bundles the model files with esbuild and runs them in headless Chromium (Playwright,
  software WebGL2 via SwiftShader). `--only a,b` bundles just those groups, so a half-written group cannot break another bake.
  The default run leaves out `sample`: its `sample/survivor` would be a second actor named `survivor` next to `chars/survivor`,
  the engine would drop the bare `survivor/<clip>` alias, and the game would throw on its first frame. The bake fails if two
  actor paths share a name.
- **Pitfall**: `kit.at(obj, x, y, z)` sets a mesh's position *and overwrites its rotation*.
