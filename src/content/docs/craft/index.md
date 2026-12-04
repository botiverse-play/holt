---
title: "@holtjs/craft — Procedural Pixel, Rig3D & Autotiles"
description: Zero-dependency procedural pixel-art, analytical 3D-to-2D character/prop/socket baker, Dual-Grid/Blob tileset & normal-map generator, atlas packer, and 4x AI visual contact-sheet inspector.
---

`@holtjs/craft` (`v0.1.0`, [GitHub `botiverse-play/craft`](https://github.com/botiverse-play/craft)) is the **zero-dependency procedural asset, character, prop, and tileset companion** to `@holtjs/stage` — built in pure zero-DOM ES2022 TypeScript (`"lib": ["ES2022"]`, zero native addons, zero browser required).

## Why `@holtjs/craft`?

AI coding agents write solid game logic and shaders, yet hit a wall when a game needs **frame-coherent multi-direction pixel characters, 26°-oblique stone/wood props, seamless Dual-Grid cobblestone/grass transitions, and tangent-space normal maps**. `@holtjs/craft` generates all of them deterministically in milliseconds on CPU:

| Subpath | Gzip | Zero DOM? | What it provides |
|---|---:|:---:|---|
| `@holtjs/craft` | `32.1 kB` | Yes | Full barrel (`Craft` namespace + all 5 modular subpaths) |
| `@holtjs/craft/pixel` | `3.7 kB` | Yes | `PixelCanvas`, hue-shifted 4-shade `derivePixelRamp`, 16-variant `derivePaletteVariants`, `compilePixelGrid`, pure-TS Fixed-Huffman LZ77 `encodePngRgba` |
| `@holtjs/craft/rig3d` | `24.6 kB` | Yes | Zero-Three.js analytical 3D→2D character, humanoid, monster & `26°` oblique prop rasterizer (~0.4 ms/frame), 9 projected 2D sockets, `GRAVEYARD_PRESETS` |
| `@holtjs/craft/tilemap` | `4.9 kB` | Yes | Textured 16-tile Oskar Stålberg Dual-Grid (`bakePixelDualGridSheet`), 47-tile Blob (`bakePixelBlob47Sheet`), 3×3 Sobel `bakeNormalMapRgba` |
| `@holtjs/craft/atlas` | `2.5 kB` | Yes | Shelf sprite & synchronized normal-map atlas packer (`packSpriteAtlas`) + one-line `registerAtlasOnStage` |
| `@holtjs/craft/inspect` | `4.1 kB` | Yes | 4× nearest-neighbor checkerboard contact sheet (`renderContactSheet`) with `3×5` bitmap labels, cell grids, ground baselines & socket crosshairs |

---

## 1. Bake Multi-Direction Pixel Characters & Oblique Props (`@holtjs/craft/rig3d`)

```ts
import {
  GRAVEYARD_PRESETS,
  bakeDirectionalCharacterSheet,
  renderDecorPropSheet,
} from '@holtjs/craft/rig3d';

// 1. 4-direction (S/E/N/W) walk + axe-chop spritesheet + Sobel normal map + 9-socket table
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

// 2. 26-degree oblique pixel-art world props with 4-shade crescent ramps & 1px colored outlines
const tombstone = renderDecorPropSheet(GRAVEYARD_PRESETS.props.tombstone);
const stoneFurnace = renderDecorPropSheet(GRAVEYARD_PRESETS.props.stoneFurnace);
const arrowTower = renderDecorPropSheet(GRAVEYARD_PRESETS.props.arrowTower);
```

---

## 2. Bake Textured Dual-Grid & 47-Tile Blob Sheets (`@holtjs/craft/tilemap`)

```ts
import { bakePixelDualGridSheet, bakePixelBlob47Sheet } from '@holtjs/craft/tilemap';

const cobble = bakePixelDualGridSheet({
  id: 'graveyard_cobble',
  tileSize: 32,
  baseColor: '#64748b',
  style: 'cobble', // 'cobble' | 'stone_brick' | 'grass' | 'dirt' | 'water' | 'sand'
});

const ironFence = bakePixelBlob47Sheet({
  id: 'wrought_iron_fence',
  tileSize: 32,
  capColor: '#475569',
  style: 'iron_fence', // 'stone_wall' | 'iron_fence' | 'wood_fence'
});
```

---

## 3. Pack Atlases & Inspect at 4× (`@holtjs/craft/atlas` + `/inspect`)

```ts
import fs from 'node:fs';
import { packSpriteAtlas, registerAtlasOnStage } from '@holtjs/craft/atlas';
import { renderContactSheet } from '@holtjs/craft/inspect';

const qa = renderContactSheet(
  [
    { label: 'KEEPER 4-DIR', sprite: keeper, cellW: 32, cellH: 32 },
    { label: 'TOMBSTONE 4-DIR', sprite: tombstone, cellW: 32, baseY: 36 },
    { label: 'COBBLE DUAL-GRID', sprite: cobble, cellW: 32, cellH: 32 },
  ],
  { scale: 4, columns: 3, title: 'CRAFT QA' },
);

// Pure zero-dependency PNG encoder — ready for single-image visual inspection!
fs.writeFileSync('craft-qa.png', qa.png);
```
