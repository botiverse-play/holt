---
title: "@holtjs/craft — Three.js, CPU HD 3D, Pixel & Autotiles"
description: Zero-dependency smooth 2:1 isometric 3D sprite baker (Three.js /three + CPU /hd3d with tight silhouette crop, normal maps & night emissive masks), procedural pixel-art, 9-socket rig baker, Dual-Grid/Blob autotiler, atlas packer, and AI visual contact-sheet inspector.
---

`@holtjs/craft` (`v0.5.0`, [npm `@holtjs/craft`](https://www.npmjs.com/package/@holtjs/craft) · [GitHub `botiverse-play/craft`](https://github.com/botiverse-play/craft)) is the **zero-forced-dependency procedural 3D & 2D asset, character, prop, and tileset factory** for `@holtjs/stage` — keeping the `@holtjs/stage` runtime 100% lightweight (`71.3 kB` gz, `0` deps) while automating build-time / offline sprite baking.

## Why `@holtjs/craft`?

`@holtjs/craft` provides **three complementary baking pipelines** under one unified `@holtjs/stage` atlas contract:

1. **Three.js 2:1 Isometric Mesh, Z-Holdout Equipment & GLB Baker (`@holtjs/craft/three`)**: Full polygon / `LatheGeometry` / `ExtrudeGeometry` / `.glb` turntable baker (`three` as an optional peer dependency) aligned 1:1 with `@holtjs/stage/projection` (`Camera25D` `45°` yaw / `30°` pitch), procedural `createThreeKit` & `createThreeCharKit` (2-bone leg IK + `handBasisSocket` 8-tuple `2×2` projected basis), **3D depth-holdout equipment layering (`baker.bakeEquipment` & `renderSprite(..., { holdout })`)** for zero-clipping hand/torso weapon occlusion, **automatic tight alpha silhouette cropping** (`~50–94%` smaller atlases while shifting `ax/ay` & `anchors` in exact lockstep), **camera-space GPU normal maps**, and **self-lit emissive glow masks** (`emissiveCenter`).
2. **Pure-CPU Zero-Browser Smooth HD 3D (`@holtjs/craft/hd3d`)**: Vibrant *Krafteers: Tomb Defenders*-style `96×96` characters, `4-dir` turrets/obelisks/walls, seamless painted `64×64` Dual-Grid terrain, 3×3 SSAA anti-aliasing, smooth Euclidean dark ink outlines, and **true 3D camera-space normal maps** — runs in pure Node with zero GPU/browser.
3. **Crisp Low-Res Pixel Art (`@holtjs/craft/rig3d` + `/tilemap` + `/pixel`)**: *Graveyard Keeper*-style `32×32` characters, `26°` oblique props, 9 projected equipment sockets, 4-shade crescent lighting, colored 1px outlines, and textured Dual-Grid / Blob47 tilesets.

| Subpath | Gzip | Zero Forced Deps? | What it provides |
|---|---:|:---:|---|
| `@holtjs/craft` | `48.2 kB` | Yes | Full barrel (`Craft` namespace + all 7 modular subpaths) |
| `@holtjs/craft/three` | `11.5 kB` | Yes | Three.js `45°/30°` 2:1 isometric mesh/rig/GLB baker, `bakeEquipment` 3D depth-holdout layering, `handBasisSocket` 8-tuple `2×2` basis, tight alpha trim, GPU normal & emissive atlases (`three` optional peer) |
| `@holtjs/craft/hd3d` | `19.3 kB` | Yes | Pure-CPU `45°/30°` 2:1 isometric 3×3 SSAA HD 3D character, prop & painted Dual-Grid terrain baker + true 3D normal maps + `KRAFTEERS_PRESETS` |
| `@holtjs/craft/pixel` | `3.7 kB` | Yes | `PixelCanvas`, hue-shifted 4-shade `derivePixelRamp`, 16-variant `derivePaletteVariants`, `compilePixelGrid`, pure-TS Fixed-Huffman LZ77 `encodePngRgba` |
| `@holtjs/craft/rig3d` | `24.6 kB` | Yes | Crisp pixel 3D→2D character, humanoid, monster & `26°` oblique prop rasterizer (~0.4 ms/frame), 9 projected 2D sockets, `GRAVEYARD_PRESETS` |
| `@holtjs/craft/tilemap` | `4.9 kB` | Yes | Textured pixel 16-tile Oskar Stålberg Dual-Grid (`bakePixelDualGridSheet`), 47-tile Blob (`bakePixelBlob47Sheet`), 3×3 Sobel `bakeNormalMapRgba` |
| `@holtjs/craft/atlas` | `2.5 kB` | Yes | Shelf sprite & synchronized normal-map atlas packer (`packSpriteAtlas`) + one-line `registerAtlasOnStage` |
| `@holtjs/craft/inspect` | `4.1 kB` | Yes | Native `1×` HD or `4×` pixel checkerboard contact sheet (`renderContactSheet`) with `3×5` bitmap labels, cell grids, ground baselines & socket crosshairs |

---

## 1. Bake Three.js 2:1 Isometric Meshes, Rigs & Night Emissive Masks (`@holtjs/craft/three`)

```ts
import * as THREE from 'three';
import {
  createThreeBaker,
  createThreeCharKit,
  createThreeKit,
  registerThreeAtlasOnStage,
} from '@holtjs/craft/three';

const kit = createThreeKit(THREE);
const ck = createThreeCharKit(THREE);

const baker = createThreeBaker(THREE, {
  scale: 2,          // 2x HiDPI sprites matching Camera25D (45° yaw, 30° pitch)
  trim: true,        // 50-75% smaller atlas; shifts ax/ay & hand anchors automatically!
  bakeNormals: true, // camera-space GPU normal map for @holtjs/stage/lighting
  bakeEmissive: true // isolates flames/lanterns/eyes + records frame.emissiveCenter!
});

const { atlas } = baker.bakeGroups({
  struct: [{
    name: 'struct/campfire#0',
    build: () => kit.group(kit.log(3, 18), kit.flame(28, 9, kit.C.fireOrange, { bend: 2 })),
  }],
});

// Optional: Bake zero-clipping 3D Z-holdout equipment layers (`equip/axe`, `equip/spear`) for `SpriteObject.bindEquipment`:
// const { atlas: equipAtlas } = baker.bakeEquipment(survivorDef, [
//   { name: 'equip/spear', build: () => spearMesh, grip: (_t, clip) => ({ rx: clip === 'walk' ? 0.66 : 0 }) },
// ]);

// Register color + _normal + _emissive atlases directly onto a @holtjs/stage Scene:
// registerThreeAtlasOnStage(scene, 'world_atlas', atlas, (w, h) => document.createElement('canvas'));
const pngBytes = atlas.toPng();
const normalPngBytes = atlas.toNormalPng();
const emissivePngBytes = atlas.toEmissivePng();
baker.dispose();
```

---

## 2. Bake Pure-CPU Zero-Browser HD 3D (`@holtjs/craft/hd3d`) & Pixel Art (`@holtjs/craft/rig3d`)

```ts
import {
  KRAFTEERS_PRESETS,
  bakeHdCharacterSheet,
  bakeHdDualGridSheet,
  renderHdPropSheet,
} from '@holtjs/craft/hd3d';
import { GRAVEYARD_PRESETS, bakeDirectionalCharacterSheet } from '@holtjs/craft/rig3d';

const explorer = bakeHdCharacterSheet(KRAFTEERS_PRESETS.explorerBody, {
  cellSize: 96,
  ss: 3,
  dirs: 4,
  cosmetics: [KRAFTEERS_PRESETS.cosmetics.goldenPickaxe, KRAFTEERS_PRESETS.cosmetics.expeditionTorch],
  bakeNormals: true,
});
const ballista = renderHdPropSheet(KRAFTEERS_PRESETS.props.ballistaTurret, { resolutionScale: 2.25, ss: 3 });
const lushTurf = bakeHdDualGridSheet({ id: 'lush_turf', tileSize: 64, baseColor: '#22c55e', accentColor: '#86efac', style: 'grass' });
const keeperPx = bakeDirectionalCharacterSheet(GRAVEYARD_PRESETS.keeperBody, { dirs: 4 });
```

---

## 3. Visually Inspect Every Atlas (`@holtjs/craft/inspect`)

```ts
import fs from 'node:fs';
import { renderContactSheet } from '@holtjs/craft/inspect';

const qa = renderContactSheet(
  [
    { label: 'THREE TIGHT ATLAS', sprite: atlas },
    { label: 'GPU NORMAL ATLAS', sprite: { width: atlas.width, height: atlas.height, rgba: atlas.normalRgba! } },
    { label: 'EMISSIVE GLOW ATLAS', sprite: { width: atlas.width, height: atlas.height, rgba: atlas.emissiveRgba! } },
  ],
  { scale: 1, columns: 3, title: 'THREE.JS BAKER QA' },
);
fs.writeFileSync('three-baker-qa.png', qa.png);
```
