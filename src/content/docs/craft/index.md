---
title: "@holtjs/craft — 3D & Pixel Asset Baker"
description: Build-time asset baker turning Three.js scenes, smooth isometric 3D models, and pixel art into packed sprite atlases, normal maps, and tilesets for @holtjs/stage.
---

`@holtjs/craft` (`v0.6.1`, [npm `@holtjs/craft`](https://www.npmjs.com/package/@holtjs/craft) · [GitHub `botiverse-play/craft`](https://github.com/botiverse-play/craft)) is a build-time asset baker for `@holtjs/stage` with zero required runtime dependencies. It generates single- or multi-page sprite sheets with automatic edge-texel extrusion, normal maps, emissive masks, indexed `PNG8` atlases, and autotile sheets offline so your game runtime stays small and fast.

## Three Baking Workflows

1. **Three.js Isometric Mesh, Equipment & GLB Baker (`@holtjs/craft/three`)**: Renders polygon meshes, `.glb` models, and rigged characters from a 2:1 isometric camera (`45°` yaw / `30°` pitch, matching `@holtjs/stage/projection`), including depth-masked equipment layers (`baker.bakeEquipment`) so held weapons never clip through hands or torsos, tight transparent-border cropping, camera-space normal maps, and night emissive glow masks (`three` is an optional peer dependency).
2. **Pure-CPU Smooth Isometric 3D (`@holtjs/craft/hd3d`)**: Renders anti-aliased `96×96` characters, 4-direction props, painted `64×64` Dual-Grid terrain tiles, dark ink outlines, and camera-space normal maps in Node.js without a GPU or browser.
3. **Pixel Art & Autotiles (`@holtjs/craft/rig3d` + `/tilemap` + `/pixel`)**: Renders `32×32` pixel characters, `26°` oblique props with equipment attachment sockets, 16-variant color ramps, and 16-tile Dual-Grid / 47-tile Blob tilesets.

## Modules

| Import Path | Gzip | Purpose |
|---|---:|---|
| `@holtjs/craft` | `48.2 kB` | Full barrel (`Craft` namespace and all modules below) |
| `@holtjs/craft/three` | `11.5 kB` | Three.js 2:1 isometric mesh, rig, GLB & equipment baker (`three` optional peer) |
| `@holtjs/craft/hd3d` | `19.3 kB` | CPU smooth isometric 3D character, prop & Dual-Grid terrain baker + normal maps |
| `@holtjs/craft/pixel` | `4.8 kB` | `PixelCanvas`, 4-shade color ramps, palette variants, RGBA `PNG` & Median-Cut indexed `PNG8` (`PLTE`+`tRNS`) encoders |
| `@holtjs/craft/rig3d` | `24.6 kB` | Pixel 3D→2D character, creature & oblique prop rasterizer with projected sockets |
| `@holtjs/craft/tilemap` | `5.0 kB` | Pixel 16-tile Dual-Grid (`bakePixelDualGridSheet` with `extrude`), 47-tile Blob (`bakePixelBlob47Sheet`), normal-map generator |
| `@holtjs/craft/atlas` | `3.6 kB` | Single & multi-page edge-extruded sprite/normal-map atlas packer (`packSpriteAtlas`, `packMultiSpriteAtlas`, `extrudeRectRgba`) + `registerMultiAtlasOnStage` |
| `@holtjs/craft/inspect` | `4.1 kB` | Checkerboard QA contact-sheet renderer (`renderContactSheet`) with frame labels and baselines |

---

## 1. Bake Three.js Isometric Props, Equipment & Normal Maps (`@holtjs/craft/three`)

```ts
import * as THREE from 'three';
import {
  createThreeBaker,
  createThreeKit,
} from '@holtjs/craft/three';

const kit = createThreeKit(THREE);

const baker = createThreeBaker(THREE, {
  scale: 2,          // 2x HiDPI sprites matching Camera25D (45° yaw, 30° pitch)
  trim: true,        // crops transparent borders while keeping pivots & sockets aligned
  bakeNormals: true, // camera-space normal map for @holtjs/stage/lighting
  bakeEmissive: true // isolates flames/lanterns into an emissive glow atlas
});

const { atlas } = baker.bakeGroups({
  struct: [{
    name: 'struct/campfire#0',
    build: () => kit.group(kit.log(3, 18), kit.flame(28, 9, kit.C.fireOrange, { bend: 2 })),
  }],
});

// Optional: bake depth-masked equipment sheets (`equip/spear`) for `SpriteObject.bindEquipment`:
// const { atlas: equipAtlas } = baker.bakeEquipment(survivorDef, [
//   { name: 'equip/spear', build: () => spearMesh, grip: (_t, clip) => ({ rx: clip === 'walk' ? 0.66 : 0 }) },
// ]);

const pngBytes = atlas.toPng();
const normalPngBytes = atlas.toNormalPng();
const emissivePngBytes = atlas.toEmissivePng();
baker.dispose();
```

---

## 2. Bake CPU Isometric 3D (`@holtjs/craft/hd3d`) & Pixel Art (`@holtjs/craft/rig3d`)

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

## 3. Multi-Page `<= 4096×4096` Pagination & Indexed `PNG8` Compression

When a project's animated characters, towers, and items exceed a single `4096 × 4096` GPU texture, `packMultiSpriteAtlas()` (or `baker.packAtlas(entries, { width: 4096, maxHeight: 4096 })`) splits frames across multiple pages automatically, emitting `"page"` indices ready for `scene.textures.addAtlas(key, pages, json)`. Pair with `encodePng8Rgba()` (or `page.toPng8()`) for zero-dependency 256-color Median-Cut quantization with full alpha transparency (`PLTE` + `tRNS`), shrinking toon-shaded atlases ~3–5×:

```ts
import fs from 'node:fs';
import { packMultiSpriteAtlas } from '@holtjs/craft/atlas';
import { encodePng8Rgba } from '@holtjs/craft/pixel';

const multi = packMultiSpriteAtlas(sprites, {
  maxWidth: 4096,
  maxHeight: 4096,
  padding: 2, // extrudes 1px per side automatically; pass extrude: 2 for a 4px gutter
});

multi.pages.forEach((page, i) => {
  const png8 = encodePng8Rgba(page.rgba, page.width, page.height, { maxColors: 256, dither: true });
  fs.writeFileSync(`atlas-${i}.png`, png8);
});
fs.writeFileSync('atlas.json', JSON.stringify({ pages: multi.pages.map((p) => ({ width: p.width, height: p.height })), frames: multi.frames }));
```

---

## 4. Generate QA Contact Sheets (`@holtjs/craft/inspect`)

```ts
import fs from 'node:fs';
import { renderContactSheet } from '@holtjs/craft/inspect';

const qa = renderContactSheet(
  [
    { label: 'COLOR ATLAS', sprite: atlas },
    { label: 'NORMAL ATLAS', sprite: { width: atlas.width, height: atlas.height, rgba: atlas.normalRgba! } },
    { label: 'EMISSIVE ATLAS', sprite: { width: atlas.width, height: atlas.height, rgba: atlas.emissiveRgba! } },
  ],
  { scale: 1, columns: 3, title: 'CAMPFIRE ATLAS QA' },
);
fs.writeFileSync('campfire-qa.png', qa.png);
```
