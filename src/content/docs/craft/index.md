---
title: "@holtjs/craft — Smooth HD 3D, Pixel & Autotiles"
description: Zero-dependency smooth 2:1 isometric HD 3D sprite baker (3x3 SSAA + dark ink outlines + true 3D normal maps), procedural pixel-art, 9-socket rig baker, Dual-Grid/Blob autotiler, atlas packer, and AI visual contact-sheet inspector.
---

`@holtjs/craft` (`v0.2.0`, [npm `@holtjs/craft`](https://www.npmjs.com/package/@holtjs/craft) · [GitHub `botiverse-play/craft`](https://github.com/botiverse-play/craft)) is the **zero-dependency procedural 3D & 2D asset, character, prop, and tileset companion** to `@holtjs/stage` — built in pure zero-DOM ES2022 TypeScript (`"lib": ["ES2022"]`, zero Three.js, zero native addons, zero browser required).

## Why `@holtjs/craft`?

AI coding agents write solid game logic and shaders, yet hit a wall when a game needs **frame-coherent multi-direction sprites, defense turrets, ancient tomb/fortress props, seamless Dual-Grid transitions, and tangent-space normal maps**. `@holtjs/craft` gives agents **two complete zero-DOM baking pipelines** in one lightweight package:

1. **Smooth 2:1 Isometric HD 3D (`@holtjs/craft/hd3d`)**: Vibrant, saturated *Krafteers: Tomb Defenders* / *Clash*-style `96×96` characters, `4-dir` turrets/obelisks/walls, seamless painted `64×64` Dual-Grid terrain, 3×3 SSAA anti-aliasing, smooth Euclidean dark ink outlines, soft ground AO shadows, and **true 3D camera-space tangent normal maps**.
2. **Crisp Low-Res Pixel Art (`@holtjs/craft/rig3d` + `/tilemap` + `/pixel`)**: *Graveyard Keeper* / *Eastward*-style `32×32` characters, `26°` oblique props, 9 projected equipment sockets, 4-shade crescent lighting, colored 1px outlines, and textured Dual-Grid / Blob47 tilesets.

| Subpath | Gzip | Zero DOM? | What it provides |
|---|---:|:---:|---|
| `@holtjs/craft` | `37.6 kB` | Yes | Full barrel (`Craft` namespace + all 6 modular subpaths) |
| `@holtjs/craft/hd3d` | `19.3 kB` | Yes | Smooth `45°/30°` 2:1 isometric 3×3 SSAA HD 3D character, prop & painted Dual-Grid terrain baker + true 3D normal maps + `KRAFTEERS_PRESETS` |
| `@holtjs/craft/pixel` | `3.7 kB` | Yes | `PixelCanvas`, hue-shifted 4-shade `derivePixelRamp`, 16-variant `derivePaletteVariants`, `compilePixelGrid`, pure-TS Fixed-Huffman LZ77 `encodePngRgba` |
| `@holtjs/craft/rig3d` | `24.6 kB` | Yes | Crisp pixel 3D→2D character, humanoid, monster & `26°` oblique prop rasterizer (~0.4 ms/frame), 9 projected 2D sockets, `GRAVEYARD_PRESETS` |
| `@holtjs/craft/tilemap` | `4.9 kB` | Yes | Textured pixel 16-tile Oskar Stålberg Dual-Grid (`bakePixelDualGridSheet`), 47-tile Blob (`bakePixelBlob47Sheet`), 3×3 Sobel `bakeNormalMapRgba` |
| `@holtjs/craft/atlas` | `2.5 kB` | Yes | Shelf sprite & synchronized normal-map atlas packer (`packSpriteAtlas`) + one-line `registerAtlasOnStage` |
| `@holtjs/craft/inspect` | `4.1 kB` | Yes | Native `1×` HD or `4×` pixel checkerboard contact sheet (`renderContactSheet`) with `3×5` bitmap labels, cell grids, ground baselines & socket crosshairs |

---

## 1. Bake Smooth 2:1 Isometric HD 3D Characters, Turrets & Terrain (`@holtjs/craft/hd3d`)

```ts
import {
  KRAFTEERS_PRESETS,
  bakeHdCharacterSheet,
  bakeHdDualGridSheet,
  renderHdPropSheet,
} from '@holtjs/craft/hd3d';

// 1. Smooth 96x96 2:1 isometric (45°/135°/225°/315°) walk + swing sheet + true 3D normal map!
const explorer = bakeHdCharacterSheet(KRAFTEERS_PRESETS.explorerBody, {
  cellSize: 96,
  ss: 3,
  dirs: 4,
  rows: [
    { clip: 'walk', name: 'walk' },
    { clip: KRAFTEERS_PRESETS.clips.swing, name: 'swing' },
  ],
  cosmetics: [
    KRAFTEERS_PRESETS.cosmetics.goldenPickaxe,
    KRAFTEERS_PRESETS.cosmetics.expeditionTorch,
  ],
  bakeNormals: true,
});

// 2. Smooth 4-dir defense ballista turret, ancient obelisk & seamless painted 64x64 Dual-Grid turf
const ballista = renderHdPropSheet(KRAFTEERS_PRESETS.props.ballistaTurret, { resolutionScale: 2.25, ss: 3 });
const obelisk = renderHdPropSheet(KRAFTEERS_PRESETS.props.pharaohObelisk, { resolutionScale: 2.25, ss: 3 });
const lushTurf = bakeHdDualGridSheet({
  id: 'lush_turf',
  tileSize: 64,
  baseColor: '#22c55e',
  accentColor: '#86efac',
  style: 'grass',
});
```

---

## 2. Bake Crisp Multi-Direction Pixel Characters & Autotiles (`@holtjs/craft/rig3d` + `/tilemap`)

```ts
import {
  GRAVEYARD_PRESETS,
  bakeDirectionalCharacterSheet,
  renderDecorPropSheet,
} from '@holtjs/craft/rig3d';
import { bakePixelDualGridSheet, bakePixelBlob47Sheet } from '@holtjs/craft/tilemap';

const keeper = bakeDirectionalCharacterSheet(GRAVEYARD_PRESETS.keeperBody, {
  dirs: 4,
  rows: [
    { clip: 'walk', name: 'walk' },
    { clip: GRAVEYARD_PRESETS.clips.chop, name: 'chop' },
  ],
  cosmetics: [
    GRAVEYARD_PRESETS.cosmetics.ironAxe,
    GRAVEYARD_PRESETS.cosmetics.blazingTorch,
  ],
});

const tombstone = renderDecorPropSheet(GRAVEYARD_PRESETS.props.tombstone);
const cobble = bakePixelDualGridSheet({ id: 'graveyard_cobble', tileSize: 32, baseColor: '#64748b', style: 'cobble' });
const ironFence = bakePixelBlob47Sheet({ id: 'wrought_iron_fence', tileSize: 32, capColor: '#475569', style: 'iron_fence' });
```

---

## 3. Pack Atlases & Inspect Visually (`@holtjs/craft/atlas` + `/inspect`)

```ts
import fs from 'node:fs';
import { packSpriteAtlas, registerAtlasOnStage } from '@holtjs/craft/atlas';
import { renderContactSheet } from '@holtjs/craft/inspect';

const qa = renderContactSheet(
  [
    { label: 'EXPLORER ISO 4-DIR', sprite: explorer, cellW: 96, cellH: 96 },
    { label: 'BALLISTA TURRET 4-DIR', sprite: ballista, cellW: ballista.frameW },
    { label: 'SMOOTH DUAL-GRID TURF', sprite: lushTurf, cellW: 64, cellH: 64 },
  ],
  { scale: 1, columns: 3, title: 'KRAFTEERS HD 3D QA' },
);

// Pure zero-dependency PNG encoder — ready for single-image visual inspection!
fs.writeFileSync('craft-hd-qa.png', qa.png);
```
