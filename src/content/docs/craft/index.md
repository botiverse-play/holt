---
title: "@holtjs/craft — 3D & Pixel Asset Baker"
description: Build-time asset baker turning Three.js scenes, smooth isometric 3D models, and pixel art into packed sprite atlases, normal maps, and tilesets for @holtjs/stage.
---

`@holtjs/craft` (`v0.10.1`, **11 subpaths + `craft` CLI**, [npm `@holtjs/craft`](https://www.npmjs.com/package/@holtjs/craft) · [GitHub `botiverse-play/craft`](https://github.com/botiverse-play/craft)) is a zero-dependency 3D & 2.5D character/asset pipeline, reproducible command-line baker (`npx @holtjs/craft`), and build-time sprite baker for `@holtjs/stage`. It turns single character portraits (`PNG` or `JPEG`) into 17-layer (`9` body + `8` zoomed `2×` head) deformable 2.5D talking portraits with 21-vertex 5-vowel (`A/I/U/E/O`) mouth morphs & 12-gate extreme-pose QA (`@holtjs/craft/portrait25d`), turns reference photos or text prompts into normalized, rigged stylized 3D `.glb` characters (`@holtjs/craft/ai3d`), and bakes single- or multi-page sprite sheets with automatic edge-texel extrusion, normal maps, emissive masks, indexed `PNG8` atlases, and autotile sheets offline via either its zero-context-tax `craft` CLI (`@holtjs/craft/cli`) or TypeScript APIs.

## Quick CLI Asset Workflow (`npx @holtjs/craft`)

AI coding agents (paired with `skills/craft/SKILL.md`) and `package.json` build scripts can bake HD 2.5D sprites, pixel art, Dual-Grid / Blob47 autotiles, rigged `.glb` characters, and visual QA contact sheets directly from the command line without spinning up an MCP daemon:

```bash
npx @holtjs/craft presets --json
npx @holtjs/craft rig-25d --help
npx @holtjs/craft rig-25d --in ./portrait.png --api-key "<token>" --model gemini-nano-banana-3 --out-dir ./assets/hero25d --json
npx @holtjs/craft rig-25d --preset scholar-mage --name Lyra --contact-sheet --out-dir ./assets/lyra25d
npx @holtjs/craft bake-hd --preset explorerBody --normals --contact-sheet --out-dir ./assets/explorer
npx @holtjs/craft bake-pixel --tileset blob47 --base-color "#94a3b8" --out-dir ./assets/walls
npx @holtjs/craft ai3d --name Clover --headwear straw-hat --outfit "#6ab089" --out ./assets/clover.glb
npx @holtjs/craft inspect-glb ./assets/clover.glb --normalize --out ./assets/clover-norm.glb --json
```

## Five Asset Workflows

1. **Single-Image → 17-Layer Deformable 2.5D Auto-Rigged Portrait & 5-Vowel Lip-Sync (`@holtjs/craft/portrait25d`)**: Orchestrates dual-scale 2-request multimodal layer decomposition (`9` body layers + `8` zoomed `2×` head layers via `createMultimodalPortraitDecomposer25D`, with deterministic offline `createProceduralPortraitLayers25D` fallback), exact 2D Euclidean Distance Transform alpha cleanup (`cleanPortraitLayerAlpha25D`), adaptive Bowyer-Watson Delaunay triangulation (`triangulatePortraitLayer25D`), 21-vertex `A/I/U/E/O` mouth morph synthesis (`synthesizeMouthVowelMorphs25D`), `C^1` 3D cranial-dome & jaw perspective projection, 6-strand spring-pendulum hair inertia, and a 12-gate extreme-pose self-healing QA verifier (`verifyPortraitBundle25D`, `renderPortraitQaSheet25D`) outputting `holt.portrait25d.v1` bundles directly playable by `PortraitRigRenderer25D` in `@holtjs/stage/entity`.
2. **Reference Photo / Prompt → Stylized Cozy-Chibi & Quadruped Rigged 3D `.glb` Pipeline (`@holtjs/craft/ai3d`)**: Prepares user reference portraits (`prepareReferenceImageFor3D` auto-cropping, `1:1` square studio padding & 5-region palette extraction), builds A-pose Auto-Rig-ready prompts (`STYLE_PRESETS_3D['cozy-island-chibi']`, `'stylized-quadruped-companion'`), parses multimodal character design JSON cleanly (`parseChibiCharacterDesignSpec3D`), orchestrates OpenAPI `v3`/`v2` Image/Text-to-3D + Auto-Rig + Retarget tasks (`createTripo3DClient`, `runStylizedCharacterPipeline3D`), normalizes binary `.glb` height/grounding/matte-clay PBR without disturbing skin `inverseBindMatrices` (`inspectGlbBytes3D`, `normalizeGlbBytes3D`), and synthesizes instant offline 19-bone cozy chibi villager & 16-bone quadruped companion `.glb` models (`createCozyChibiVillagerGlb`, `createStylizedQuadrupedGlb`).
3. **Three.js Isometric Mesh, Equipment & GLB Baker (`@holtjs/craft/three`)**: Renders polygon meshes, `.glb` models, and rigged characters from a 2:1 isometric camera (`45°` yaw / `30°` pitch, matching `@holtjs/stage/projection`), including depth-masked equipment layers (`baker.bakeEquipment`) so held weapons never clip through hands or torsos, tight transparent-border cropping, camera-space normal maps, and night emissive glow masks (`three` is an optional peer dependency).
4. **Pure-CPU Smooth Isometric 3D (`@holtjs/craft/hd3d`)**: Renders anti-aliased `96×96` characters, 4-direction props, painted `64×64` Dual-Grid terrain tiles, dark ink outlines, and camera-space normal maps in Node.js without a GPU or browser.
5. **Pixel Art & Autotiles (`@holtjs/craft/rig3d` + `/tilemap` + `/pixel`)**: Renders `32×32` pixel characters, `26°` oblique props with equipment attachment sockets, 16-variant color ramps, and 16-tile Dual-Grid / 47-tile Blob tilesets.

## Modules

| Import Path | Gzip | Purpose |
|---|---:|---|
| `@holtjs/craft` | `87.7 kB` | Full barrel (`Craft` namespace and all modules below) |
| `@holtjs/craft/cli` | `68.2 kB` | Zero-dependency `craft` CLI runner (`runCraftCli`, `parseCraftCliArgs`, `createInMemoryCraftCliIo`) powering `npx @holtjs/craft` (`presets`, `bake-hd`, `bake-pixel`, `ai3d`, `rig-25d`, `inspect-glb`) |
| `@holtjs/craft/portrait25d` | `25.8 kB` | Single-image 17-layer (`9` body + `8` zoomed head) 2.5D deformable portrait auto-rig pipeline, pure-TS PNG/JPEG decoder, chroma-key despill, Delaunay meshing, 21-vertex `A/I/U/E/O` mouth morphs & 12-gate QA (`runPortraitAutoRigPipeline25D`, `verifyPortraitBundle25D`) |
| `@holtjs/craft/ai3d` | `13.3 kB` | Stylized cozy-chibi & quadruped Image/Prompt → Auto-Rig `.glb` pipeline, `.glb` normalizer, procedural skinned `.glb` generators & `parseChibiCharacterDesignSpec3D` |
| `@holtjs/craft/three` | `13.0 kB` | Three.js 2:1 isometric mesh, rig, GLB & equipment baker (`three` optional peer) |
| `@holtjs/craft/hd3d` | `19.3 kB` | CPU smooth isometric 3D character, prop & Dual-Grid terrain baker + normal maps |
| `@holtjs/craft/pixel` | `5.0 kB` | `PixelCanvas`, 4-shade color ramps, palette variants, RGBA `PNG` & Median-Cut indexed `PNG8` (`PLTE`+`tRNS`) encoders |
| `@holtjs/craft/rig3d` | `24.6 kB` | Pixel 3D→2D character, creature & oblique prop rasterizer with projected sockets |
| `@holtjs/craft/tilemap` | `5.1 kB` | Pixel 16-tile Dual-Grid (`bakePixelDualGridSheet` with `extrude`), 47-tile Blob (`bakePixelBlob47Sheet`), normal-map generator |
| `@holtjs/craft/atlas` | `4.7 kB` | Single & multi-page edge-extruded sprite/normal-map atlas packer (`packSpriteAtlas`, `packMultiSpriteAtlas`, `extrudeRectRgba`) + `registerMultiAtlasOnStage` |
| `@holtjs/craft/inspect` | `4.1 kB` | Checkerboard QA contact-sheet renderer (`renderContactSheet`) with frame labels and baselines |

---

## 0A. Single-Image 2D Portrait → 17-Layer Deformable 2.5D Rig (`npx @holtjs/craft rig-25d`)

`craft rig-25d` converts a single 2D character portrait (`PNG` or `JPEG`) into an edge-extruded texture atlas (`atlas.png`), a serialized 17-layer deformable mesh & 5-vowel mouth-morph bundle (`portrait25d.json`, format `holt.portrait25d.v1`), and a 6-pose extreme-angle QA contact sheet (`contact-sheet.png`).

By default it calls the native Gemini `v1beta` `generateContent` endpoint (`https://generativelanguage.googleapis.com/v1beta/models/gemini-nano-banana-3:generateContent`) in two passes (`3×3` body sprite sheet + `4×2` zoomed `2×` head sprite sheet on an auto-contrasted studio chroma backdrop), decodes `image/jpeg` or `image/png` in pure TypeScript (`0` external binaries), extracts despilled RGBA alpha silhouettes, triangulates all 17 semantic layers, and validates **12/12 geometric & extreme-pose QA gates**:

```bash
# Inspect all CLI flags:
npx @holtjs/craft@0.10.1 rig-25d --help

# Decompose & auto-rig a real 2D character portrait (PNG or JPEG) with native gemini-nano-banana-3:
npx @holtjs/craft@0.10.1 rig-25d \
  --in ./portrait.png \
  --api-key "<token>" \
  --model gemini-nano-banana-3 \
  --name Hero \
  --out-dir ./assets/hero25d \
  --json

# Or pass the token via a local file path instead of command-line argv:
npx @holtjs/craft@0.10.1 rig-25d \
  --in ./portrait.jpg \
  --api-key-file ./token.txt \
  --model gemini-nano-banana-3 \
  --out-dir ./assets/hero25d \
  --json

# Zero-network offline procedural 17-layer character synthesis:
npx @holtjs/craft@0.10.1 rig-25d --preset scholar-mage --name Lyra --out-dir ./assets/lyra25d --json
```

**Generated files in `--out-dir`**:
- `atlas.png`: Edge-bled RGBA8 GPU texture atlas packing all 17 semantic layers (`back_hair` .. `front_hair`).
- `portrait25d.json`: `holt.portrait25d.v1` mesh bundle (`restPositions`, `uvs`, CCW `indices`, `[skullW, jawW, strandId, strandT]` weights, 21-vertex `A/I/U/E/O` `vowelMorphs`, eye containment pivots, and the 12-gate `verification` report).
- `contact-sheet.png`: 6-pose extreme-angle & vowel stress-test QA sheet (`01 REST POSE`, `02 YAW+28 VOWEL A`, `03 YAW-28 GAZE`, `04 BLINK VOWEL I`, `05 PITCH+18 VOWEL O`, `06 HAIR WHIP`).

Load the resulting bundle directly into `PortraitRigRenderer25D` in `@holtjs/stage/entity` (see [Live WebGPU Example 47 →](/stage/examples/3d/47-portrait-rig-25d-lip-sync-cel-shade.html)):

```ts
import { deserializePortraitBundle25D, decodeImageRgbaAsync25D } from '@holtjs/craft/portrait25d';
import { PortraitRigRenderer25D } from '@holtjs/stage/entity';

const meta = await fetch('/assets/hero25d/portrait25d.json').then((r) => r.json());
const atlasBytes = new Uint8Array(await fetch('/assets/hero25d/atlas.png').then((r) => r.arrayBuffer()));
const decodedAtlas = await decodeImageRgbaAsync25D(atlasBytes);
const bundle = deserializePortraitBundle25D(meta, decodedAtlas.rgba);

const actor = scene.createRootEntity('Hero25D');
const rig = actor.addComponent(PortraitRigRenderer25D);
rig.setBundle(bundle);
rig.speakLine('Hello from a single 2D portrait!', 0);
```

---

## 0B. Reference Photo / Prompt → Cozy-Chibi Rigged `.glb` (`@holtjs/craft/ai3d`)

```ts
import {
  prepareReferenceImageFor3D,
  createCozyChibiVillagerGlb,
  createStylizedQuadrupedGlb,
  runStylizedCharacterPipeline3D,
  parseChibiCharacterDesignSpec3D,
} from '@holtjs/craft/ai3d';
import { loadGltfIntoScene, normalizeCharacterEntity3D } from '@holtjs/stage/gltf';

// 1. Auto-crop & pad a reference portrait to a 1:1 studio PNG + extract 5 regional color swatches
const prep = prepareReferenceImageFor3D(portraitRgba, width, height, { targetSize: 512 });

// 2A. Instant zero-network 19-bone cozy-chibi villager .glb (or 16-bone quadruped companion .glb)
const chibiGlb = createCozyChibiVillagerGlb({
  name: 'IslandGardener',
  headwear: 'straw-hat',
  palette: prep.palette,
  targetHeightMeters: 1.35,
});
const wolfGlb = createStylizedQuadrupedGlb({ name: 'WolfCompanion', targetHeightMeters: 0.76 });

// 2B. Or run full Image-to-3D -> Auto-Rig -> Retarget -> Grounded .glb normalization (with offline fallback)
const result = await runStylizedCharacterPipeline3D({
  referenceImage: { rgba: portraitRgba, width, height },
  preset: 'cozy-island-chibi',
  client: tripoClient, // optional; falls back to procedural rigged .glb when omitted
});

// 3. Load directly into @holtjs/stage with cozy matte clay/subsurface PBR calibration
const loaded = await loadGltfIntoScene(scene, result.glb);
normalizeCharacterEntity3D(loaded.root, { targetHeight: 1.35, stylizedPreset: 'cozy-chibi' });
```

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
  HD_ISO_PRESETS,
  bakeHdCharacterSheet,
  bakeHdDualGridSheet,
  renderHdPropSheet,
} from '@holtjs/craft/hd3d';
import { PIXEL_FANTASY_PRESETS, bakeDirectionalCharacterSheet } from '@holtjs/craft/rig3d';

const explorer = bakeHdCharacterSheet(HD_ISO_PRESETS.explorerBody, {
  cellSize: 96,
  ss: 3,
  dirs: 4,
  cosmetics: [HD_ISO_PRESETS.cosmetics.goldenPickaxe, HD_ISO_PRESETS.cosmetics.expeditionTorch],
  bakeNormals: true,
});
const ballista = renderHdPropSheet(HD_ISO_PRESETS.props.ballistaTurret, { resolutionScale: 2.25, ss: 3 });
const lushTurf = bakeHdDualGridSheet({ id: 'lush_turf', tileSize: 64, baseColor: '#22c55e', accentColor: '#86efac', style: 'grass' });
const keeperPx = bakeDirectionalCharacterSheet(PIXEL_FANTASY_PRESETS.keeperBody, { dirs: 4 });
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
