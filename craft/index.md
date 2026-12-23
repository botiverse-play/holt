# @holtjs/craft — 3D & Pixel Asset Baker

> Build-time asset baker turning Three.js scenes, smooth isometric 3D models, and pixel art into packed sprite atlases, normal maps, and tilesets for @holtjs/stage.

- Canonical URL: https://holt.js.org/craft/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/craft/index.md

---

`@holtjs/craft` (`v0.12.2`, **11 subpaths + `craft` CLI**, [npm `@holtjs/craft`](https://www.npmjs.com/package/@holtjs/craft) · [GitHub `botiverse-play/craft`](https://github.com/botiverse-play/craft)) is a zero-dependency 3D & 2.5D character/asset pipeline, reproducible command-line baker (`npx @holtjs/craft`), and build-time sprite baker for `@holtjs/stage`. It turns single character portraits (`PNG` or `JPEG`) into studio-fidelity 17..19-layer (`10` full-canvas `2K` native-alpha `RGBA PNG` body layers + `10` zoomed `1K` native-alpha `RGBA PNG` facial layers via Gemini `POST /v1beta/interactions` with `0.0px` registration error, `alpha < 20` noise floor, real-artist `upper_lashes`/`lower_lashes`/`mouth`, and 3D `ears` `-0.02` & `nose` `+0.215` parallax) deformable 2.5D Live2D portraits with 2D orthographic face-centered deformation (`0.0px` horizontal-yaw eye shear, `faceRy`-proportional subtle jaw follow, collar-seated pitch foreshortening), co-registered zero-notch 49-vertex 2-submesh oral-cavity/closed-lip 5-vowel (`A/I/U/E/O`) + `smile` mouth morphs, 80-vertex constant-thickness parallel-ribbon smooth-crescent independent left/right wink (`blinkLeft`, `blinkRight`) & gaze-clipping eye rig, crown-locked 3D head parallax, 13-gate extreme-pose & silhouette-IoU QA, and idempotent zero-API local fine-tuning (`--repack` / `--tweak` / `--tune` / `--rekey` / `--only-pass`, `@holtjs/craft/portrait25d`), turns reference photos or text prompts into normalized, rigged stylized 3D `.glb` characters (`@holtjs/craft/ai3d`), and bakes single- or multi-page sprite sheets with automatic edge-texel extrusion, normal maps, emissive masks, indexed `PNG8` atlases, and autotile sheets offline via either its zero-context-tax `craft` CLI (`@holtjs/craft/cli`) or TypeScript APIs.

## Quick CLI Asset Workflow (`npx @holtjs/craft`)

AI coding agents (paired with `skills/craft/SKILL.md`) and `package.json` build scripts can bake HD 2.5D sprites, pixel art, Dual-Grid / Blob47 autotiles, rigged `.glb` characters, and visual QA contact sheets directly from the command line without spinning up an MCP daemon:

```bash
npx @holtjs/craft presets --json
npx @holtjs/craft rig-25d --help
npx @holtjs/craft rig-25d --in ./portrait.jpg --api-key-file ./token.txt --model gemini-nano-banana-3 --out-dir ./assets/hero25d --json
npx @holtjs/craft rig-25d --out-dir ./assets/hero25d --repack --tweak "collar_ribbon:dy=0.03,scale=1.12;back_hair:sy=0.90" --tune "turnScale=1.1,jawDrop=0.6"
npx @holtjs/craft rig-25d --preset scholar-mage --name Lyra --out-dir ./assets/lyra25d
npx @holtjs/craft bake-hd --preset explorerBody --normals --contact-sheet --out-dir ./assets/explorer
npx @holtjs/craft bake-pixel --tileset blob47 --base-color "#94a3b8" --out-dir ./assets/walls
npx @holtjs/craft ai3d --name Clover --headwear straw-hat --outfit "#6ab089" --out ./assets/clover.glb
npx @holtjs/craft inspect-glb ./assets/clover.glb --normalize --out ./assets/clover-norm.glb --json
```

## Five Asset Workflows

1. **Single-Image → 17..19-Layer Native-Alpha Studio Live2D Auto-Rigged Portrait, Wink/Smile & 5-Vowel Lip-Sync (`@holtjs/craft/portrait25d`)**: Orchestrates 2-pass native transparent `RGBA PNG` layer decomposition via the Gemini `Interactions API` (`POST /v1beta/interactions`, `Api-Revision: 2026-05-20`, `response_format: { type: "image", mime_type: "image/png", background: "transparent" }` — `10` full-canvas `2K` registered body layers + `10` zoomed `1K` `1024×1024` facial layers with `0.0px` registration offset, `alpha < 16` noise floor, real-artist `upper_lashes`/`lower_lashes`/`mouth` preservation, 3D `ears` `-0.02` & `nose` `+0.215` depth parallax, and deterministic offline `createProceduralPortraitLayers25D` / legacy `--api-mode generate-content` support), adaptive Bowyer-Watson Delaunay triangulation (`triangulatePortraitLayer25D`), 49-vertex 2-submesh anatomical `A/I/U/E/O` + `smile` mouth morph synthesis (`synthesizeMouthVowelMorphs25D`), 80-vertex Painter's-Aperture independent left/right wink & gaze-clipping eye rig, crown-locked `C^1` 3D cranial-dome & jaw perspective projection, 6-strand spring-pendulum hair inertia, and a **13-gate** extreme-pose & reference-IoU QA verifier (`verifyPortraitBundle25D`, `renderPortraitQaSheet25D`) outputting `holt.portrait25d.v1` bundles directly playable by `PortraitRigRenderer25D` + `WebcamMocapController25D` in `@holtjs/stage/entity`.
2. **Reference Photo / Prompt → Stylized Cozy-Chibi & Quadruped Rigged 3D `.glb` Pipeline (`@holtjs/craft/ai3d`)**: Prepares user reference portraits (`prepareReferenceImageFor3D` auto-cropping, `1:1` square studio padding & 5-region palette extraction), builds A-pose Auto-Rig-ready prompts (`STYLE_PRESETS_3D['cozy-island-chibi']`, `'stylized-quadruped-companion'`), parses multimodal character design JSON cleanly (`parseChibiCharacterDesignSpec3D`), orchestrates OpenAPI `v3`/`v2` Image/Text-to-3D + Auto-Rig + Retarget tasks (`createTripo3DClient`, `runStylizedCharacterPipeline3D`), normalizes binary `.glb` height/grounding/matte-clay PBR without disturbing skin `inverseBindMatrices` (`inspectGlbBytes3D`, `normalizeGlbBytes3D`), and synthesizes instant offline 19-bone cozy chibi villager & 16-bone quadruped companion `.glb` models (`createCozyChibiVillagerGlb`, `createStylizedQuadrupedGlb`).
3. **Three.js Isometric Mesh, Equipment & GLB Baker (`@holtjs/craft/three`)**: Renders polygon meshes, `.glb` models, and rigged characters from a 2:1 isometric camera (`45°` yaw / `30°` pitch, matching `@holtjs/stage/projection`), including depth-masked equipment layers (`baker.bakeEquipment`) so held weapons never clip through hands or torsos, tight transparent-border cropping, camera-space normal maps, and night emissive glow masks (`three` is an optional peer dependency).
4. **Pure-CPU Smooth Isometric 3D (`@holtjs/craft/hd3d`)**: Renders anti-aliased `96×96` characters, 4-direction props, painted `64×64` Dual-Grid terrain tiles, dark ink outlines, and camera-space normal maps in Node.js without a GPU or browser.
5. **Pixel Art & Autotiles (`@holtjs/craft/rig3d` + `/tilemap` + `/pixel`)**: Renders `32×32` pixel characters, `26°` oblique props with equipment attachment sockets, 16-variant color ramps, and 16-tile Dual-Grid / 47-tile Blob tilesets.

## Modules

| Import Path | Gzip | Purpose |
|---|---:|---|
| `@holtjs/craft` | `87.7 kB` | Full barrel (`Craft` namespace and all modules below) |
| `@holtjs/craft/cli` | `68.2 kB` | Zero-dependency `craft` CLI runner (`runCraftCli`, `parseCraftCliArgs`, `createInMemoryCraftCliIo`) powering `npx @holtjs/craft` (`presets`, `bake-hd`, `bake-pixel`, `ai3d`, `rig-25d`, `inspect-glb`) |
| `@holtjs/craft/portrait25d` | `31.8 kB` | Single-image 17..19-layer native-alpha `RGBA PNG` (`POST /v1beta/interactions`, `2K` body + `1K` zoomed face, `0.0px` registration offset, `ears` & `nose` 3D parallax) studio 2.5D Live2D auto-rig pipeline, real-artist `upper_lashes`/`lower_lashes`/`mouth` preservation, 49-vertex 2-submesh `A/I/U/E/O` + `smile` mouth morphs, 80-vertex Painter's-Aperture wink/blink eye rig & 13-gate QA (`runPortraitAutoRigPipeline25D`, `verifyPortraitBundle25D`) |
| `@holtjs/craft/ai3d` | `13.3 kB` | Stylized cozy-chibi & quadruped Image/Prompt → Auto-Rig `.glb` pipeline, `.glb` normalizer, procedural skinned `.glb` generators & `parseChibiCharacterDesignSpec3D` |
| `@holtjs/craft/three` | `13.0 kB` | Three.js 2:1 isometric mesh, rig, GLB & equipment baker (`three` optional peer) |
| `@holtjs/craft/hd3d` | `19.3 kB` | CPU smooth isometric 3D character, prop & Dual-Grid terrain baker + normal maps |
| `@holtjs/craft/pixel` | `5.0 kB` | `PixelCanvas`, 4-shade color ramps, palette variants, RGBA `PNG` & Median-Cut indexed `PNG8` (`PLTE`+`tRNS`) encoders |
| `@holtjs/craft/rig3d` | `24.6 kB` | Pixel 3D→2D character, creature & oblique prop rasterizer with projected sockets |
| `@holtjs/craft/tilemap` | `5.1 kB` | Pixel 16-tile Dual-Grid (`bakePixelDualGridSheet` with `extrude`), 47-tile Blob (`bakePixelBlob47Sheet`), normal-map generator |
| `@holtjs/craft/atlas` | `4.7 kB` | Single & multi-page edge-extruded sprite/normal-map atlas packer (`packSpriteAtlas`, `packMultiSpriteAtlas`, `extrudeRectRgba`) + `registerMultiAtlasOnStage` |
| `@holtjs/craft/inspect` | `4.1 kB` | Checkerboard QA contact-sheet renderer (`renderContactSheet`) with frame labels and baselines |

---

## 0A. Single-Image 2D Portrait → 17..19-Layer Native-Alpha Deformable 2.5D Rig & Zero-API Local Fine-Tuning (`npx @holtjs/craft rig-25d`)

`craft rig-25d` converts a single 2D character portrait (`PNG` or `JPEG`) into an edge-extruded texture atlas (`atlas.png`), a serialized 17..19-layer deformable mesh & 5-vowel mouth-morph bundle (`portrait25d.json`, format `holt.portrait25d.v1`), an editable layer workspace (`layers/*.png` + `raw/*` + `rig-layout.json`), and a `2×`-supersampled `384×384` 6-pose extreme-angle QA contact sheet (`contact-sheet.png`).

By default (`--api-mode interactions`) it calls the native Gemini `Interactions API` (`POST https://generativelanguage.googleapis.com/v1beta/interactions` with `Api-Revision: 2026-05-20`, `response_format: { type: "image", mime_type: "image/png", background: "transparent" }`, `thinking_level: "high"`, `360s` timeout, automatic retries, and live `stderr` stage timing logs) in two registered native-transparent passes (**Pass 1**: `10` full-canvas `2K` `RGBA PNG` body & hair layers stacked directly at `(0, 0)` with `0.0px` registration error; **Pass 2**: `10` zoomed `1K` `1024×1024` `RGBA PNG` facial layers mapped back via the exact measured head bounding box, preserving real artist `upper_lashes`, `lower_lashes`, `mouth`, `ears`, and `nose`), applies an `alpha < 20` transparency noise floor, derives every joint/eye/jaw pivot directly from real foreground alpha bounds, evaluates pure 2D orthographic face-centered Live2D deformation (`0.0px` horizontal-yaw eye shear, `faceRy`-proportional subtle jaw follow, collar-seated upper-dome pitch foreshortening, and 12-knob `PortraitDeformTune25D`), and validates **13/13 geometric, extreme-pose & reference-silhouette-IoU QA gates**:

```bash
# Inspect all CLI flags (including --api-mode, --repack, --tweak, --tune, --rekey, --alpha-trim, --only-pass & --no-contact-sheet):
npx @holtjs/craft@0.12.2 rig-25d --help

# 1. Decompose & auto-rig a 2D character portrait (PNG or JPEG) via native Interactions API transparent RGBA PNGs:
#    Pass credentials safely via --api-key-file, --api-key-env <VAR>, or --api-key-stdin (or --api-key <token>):
npx @holtjs/craft@0.12.2 rig-25d \
  --in ./portrait.jpg \
  --api-key-file ./token.txt \
  --model gemini-nano-banana-3 \
  --name Hero \
  --out-dir ./assets/hero25d \
  --json

# Or read the token from any environment variable you name (without exposing tokens in argv/history):
npx @holtjs/craft@0.12.2 rig-25d \
  --in ./portrait.jpg \
  --api-key-env MY_IMAGE_TOKEN \
  --model gemini-nano-banana-3 \
  --out-dir ./assets/hero25d \
  --json

# 2. Zero-API instant local layer & 12-knob deformer fine-tuning (< 0.5s, 0 network calls):
#    --tweak: dx > 0 shifts right, dy > 0 shifts UP (idempotent over placementBoxNorm; writes offset/scale/visible).
#    --tune: 12 multipliers (1.0 = default, 0..3): turnScale, nodScale, rollScale, depthParallax,
#            cheekProfile, jawDrop, mouthOpenScale, mouthWidthScale, eyeGazeScale, browScale, hairSway, bodyFollow.
npx @holtjs/craft@0.12.2 rig-25d \
  --out-dir ./assets/hero25d \
  --repack \
  --tweak "collar_ribbon:dy=0.03,scale=1.12;ears:dx=-0.008;cloak_back:visible=false" \
  --tune "turnScale=1.15,jawDrop=0.6,mouthOpenScale=1.05,hairSway=1.2" \
  --json

# 3. Zero-API instant local alpha-floor re-assembly (< 1s, 0 network calls, 0.0px registration drift):
#    Re-crops cached ./assets/hero25d/raw/interactions-{body,head}-*.png (or legacy raw sheets) without disturbing coordinate lock:
npx @holtjs/craft@0.12.2 rig-25d \
  --out-dir ./assets/hero25d \
  --repack \
  --rekey \
  --alpha-trim 1.1 \
  --json

# 4. Single-pass partial re-decomposition (1 API call — re-runs ONLY body OR head pass, reusing the 10 cached native PNG layers of the other pass):
npx @holtjs/craft@0.12.2 rig-25d \
  --out-dir ./assets/hero25d \
  --only-pass head \
  --api-key-file ./token.txt \
  --hint "bare oval face skin without side-hair or scarf" \
  --json

# 5. Zero-network offline procedural character synthesis (use --no-contact-sheet to skip PNG preview):
npx @holtjs/craft@0.12.2 rig-25d --preset scholar-mage --name Lyra --out-dir ./assets/lyra25d --json
```

**Generated files in `--out-dir`**:
- `atlas.png`: Edge-bled RGBA8 GPU texture atlas packing all 17..19 semantic layers (`back_hair` .. `front_hair`, plus `ears` at `Z = -0.02` and `nose` at `Z = +0.215` when detected), preserving crisp native RGBA alpha, real-artist upper/lower eyelashes, dual-zone oral-cavity/lip-flap mouth, and Painter's-Aperture wink curtains.
- `portrait25d.json`: `holt.portrait25d.v1` mesh bundle (`preset: "custom"` for `--in` portraits, `restPositions`, `uvs`, CCW `indices`, `[skullW, jawW, strandId, strandT]` weights, 49-vertex `A/I/U/E/O` `vowelMorphs` + `smileMorph`, 80-vertex `eyeMorphs: { blinkLeft, blinkRight, smile }`, alpha-measured eye/jaw pivots, and the 13-gate `verification` report).
- `rig-layout.json` & `layers/<layerId>.png`: Editable per-layer PNGs and normalized manifest (`placementBoxNorm` immutable base alignment + idempotent `offset` / `scale` / `visible` user tweaks where `dx > 0 = right, dy > 0 = up`) for `< 0.5s` zero-API `--repack` fine-tuning.
- `raw/interactions-body-00..09.png`, `raw/interactions-head-00..09.png` & `raw/reference.png`: Cached native-transparent `RGBA PNG` decomposition layers enabling `< 1s` zero-API `--repack --rekey` alpha-trim adjustments (`0.0px` drift) and single-pass `--only-pass body|head` partial re-runs.
- `contact-sheet.png`: `2×`-supersampled `384×384` per-cell 6-pose extreme-angle & vowel stress-test QA sheet (`01 REST POSE`, `02 YAW+28 VOWEL A`, `03 YAW-28 GAZE`, `04 BLINK VOWEL I`, `05 PITCH+18 VOWEL O`, `06 HAIR WHIP`; disable via `--no-contact-sheet`).

Load the resulting bundle directly into `PortraitRigRenderer25D` + `WebcamMocapController25D` in `@holtjs/stage/entity` — or drag-and-drop `portrait25d.json` + `atlas.png` directly onto **[Live WebGPU Example 49: Browser Webcam → Live2D Motion Capture →](/stage/examples/3d/49-webgpu-live2d-webcam-mocap.html)** (and see [Example 47 →](/stage/examples/3d/47-portrait-rig-25d-lip-sync-cel-shade.html)):

```ts
import {
  PortraitRigRenderer25D,
  WebcamMocapController25D,
  deserializeCraftPortraitBundle25D,
} from '@holtjs/stage/entity';

const meta = await fetch('/assets/hero25d/portrait25d.json').then((r) => r.json());
const bmp = await createImageBitmap(await fetch('/assets/hero25d/atlas.png').then((r) => r.blob()));
const off = new OffscreenCanvas(bmp.width, bmp.height);
const ctx = off.getContext('2d')!;
ctx.drawImage(bmp, 0, 0);
const atlasPixels = ctx.getImageData(0, 0, bmp.width, bmp.height).data;
const bundle = deserializeCraftPortraitBundle25D(meta, atlasPixels, bmp.width, bmp.height);

const actor = scene.createRootEntity('Hero25D');
const rig = actor.addComponent(PortraitRigRenderer25D).configure({ bundle, alphaMode: 'BLEND' });
// Optional runtime 60fps customer fine-tuning & 1-click JSON export (also built into Example 49's 🎛 Fine-Tune drawer):
rig.setTune({ turnScale: 1.1, jawDrop: 0.65, mouthOpenScale: 1.05 });
// const tunedPortraitJson = rig.exportBundleJson();
const mocap = actor.addComponent(WebcamMocapController25D).configure({ targetRig: rig, mirror: true });
// Feed MediaPipe FaceLandmarker 52 ARKit blendshapes + 4x4 head matrix every webcam frame:
// mocap.applyTrackingFrame(faceLandmarkerResult, dt);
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
