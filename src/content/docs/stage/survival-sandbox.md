---
title: 2.5D Survival Sandbox Pillars
description: Cutout skeletal rigs (@holtjs/stage/rig2d), Dual-Grid chunked tilemaps (@holtjs/stage/tilemap), rotatable 2.5D projection (@holtjs/stage/projection), 2D normal-map lighting (@holtjs/stage/lighting), and binary delta saves (@holtjs/stage/world).
---

`@holtjs/stage` (`v0.5.0+`) includes **five zero-dependency, tree-shakeable subpaths** purpose-built for *Don't Starve* and *Graveyard Keeper*-style 2.5D survival, crafting, and colony simulation games:

| Subpath | Gzip | Core Capability |
|---|---:|---|
| `@holtjs/stage/rig2d` | `5.7 kB` | 2D cutout/slot skeletal hierarchy, O(1) weapon/hat/skin swapping, 2-layer bone-masked animation mixer, procedural `bakeCutoutAtlas()` |
| `@holtjs/stage/tilemap` | `3.5 kB` | Sparse `ChunkedTilemap` (`±1,000,000` coords), 16-tile Oskar Stålberg Dual-Grid & 47-tile Blob autotilers, island biome generator |
| `@holtjs/stage/projection` | `1.6 kB` | Rotatable oblique `Camera25D` (`worldToScreen` ↔ `screenToGround`) + `mountStage25D()` upright cylindrical depth-sorted billboards |
| `@holtjs/stage/lighting` | `4.1 kB` | `DayNightCycle`, 3×3 Sobel normal-map baker, `Lighting2DSystem` (`MULTIPLY` lightmap FBO + flickering torches), WebGL2 normal-lit sprite pass |
| `@holtjs/stage/world` | `2.8 kB` | `ItemRegistry`, `InventoryContainer` (freshness spoilage), `RecipeRegistry`, `WorkstationScheduler` (offline catch-up), `HWLD` binary delta save |

---

## 1. 2D Cutout Skeletal Rig & Equipment Swapping (`@holtjs/stage/rig2d`)

Instead of baking $N_{\text{hats}} \times N_{\text{tools}} \times N_{\text{armors}} \times N_{\text{clips}}$ sprite sheets, `Rig2DInstance` solves topological forward kinematics over bones and slots in real time:

- **O(1) Attachment & Skin Swapping**: `rig.setAttachment('tool', 'axe_iron')` or `rig.applySkin('miner')` swaps equipment mid-stride **without resetting animation phase**.
- **Two-Layer Bone-Masked Mixer**: Run a looping `walk` clip on the base track while playing a `chop` clip masked to `['arm_r', 'hand_r', 'torso']` on the overlay track so characters chop or carry torches while walking.
- **Keyframe Events**: `rig.onEvent((name) => ...)` fires deterministic `'step'` / `'axe_hit'` triggers for procedural foley and hit detection.

```ts
import { bakeCutoutAtlas, defineRig2DSkeleton, Rig2DInstance, mountRig2D } from '@holtjs/stage/rig2d';

const atlas = bakeCutoutAtlas('survivor', [
  { id: 'torso_tunic', width: 24, height: 28, ops: [{ kind: 'roundRect', x: 2, y: 2, w: 20, h: 24, r: 6, fill: 0x3b82f6 }] },
  { id: 'axe_iron', width: 28, height: 28, ops: [{ kind: 'rect', x: 12, y: 4, w: 4, h: 22, fill: 0x92400e }] },
]);
atlas.registerOnScene(scene);

const rig = new Rig2DInstance(survivorSkeleton);
rig.play('walk');
rig.setAttachment('tool', 'axe_iron');
rig.playOverlay('chop', { maskBones: ['arm_r', 'hand_r'] });

const view = mountRig2D(scene, rig, { depth: 20, trackId: 'actor.survivor' });
// In Scene.update(_t, deltaMs): view.update(deltaMs);
```

---

## 2. Sparse Chunked Tilemap & Dual-Grid Autotiling (`@holtjs/stage/tilemap`)

`ChunkedTilemap` stores streaming `chunkSize × chunkSize` chunks in a sparse integer-keyed map supporting `±1,000,000` tile coordinates with automatic cross-chunk border dirty propagation when neighbor tiles mutate:

- **16-Tile Oskar Stålberg Dual-Grid (`computeDualGridMask`, `bakeDualGridTileset`)**: Offsets visual tiles by `(-0.5, -0.5)` relative to logical terrain cells so rounded shorelines, forest edges, and roads require **only 16 tiles per layer instead of 47 or 256**.
- **47-Tile Blob Autotiler (`computeBlob47Index`)**: Diagonal-gated 8-neighbor bitmask mapped onto canonical 0..46 indices for walls, fences, and trenches.
- **Navigation Integration**: `tilemap.extractWalkGrid(...)` feeds directly into `@holtjs/stage/nav` (`FlowFieldGrid` and `findGridPath`).

```ts
import {
  ChunkedTilemap,
  SurvivalBiomes,
  bakeDualGridTileset,
  createIslandBiomeGenerator,
  mountChunkedTilemap,
} from '@holtjs/stage/tilemap';

const tilemap = new ChunkedTilemap({
  chunkSize: 16,
  tileSize: 36,
  generator: createIslandBiomeGenerator({ seed: 42, islandRadiusTiles: 24 }),
});

const dgAtlas = bakeDualGridTileset('island_dg', 36, [
  { id: 'beach', fillColor: 0xe6c88c, edgeColor: 0xfef3c7, matches: (t) => t >= SurvivalBiomes.BEACH },
  { id: 'meadow', fillColor: 0x5c8d3e, edgeColor: 0x3f6212, matches: (t) => t >= SurvivalBiomes.MEADOW },
  { id: 'forest', fillColor: 0x2d5a36, edgeColor: 0x14532d, matches: (t) => t === SurvivalBiomes.FOREST },
]);

const mountedMap = mountChunkedTilemap(scene, tilemap, dgAtlas);
```

:::caution[Procedural Texture Guard]
`scene.textures.get(key)` returns the 1×1 fallback `__DEFAULT` texture when `key` is unregistered. Always check `if (!scene.textures.exists(key))` when registering custom procedural atlases.
:::

---

## 3. Rotatable 2.5D Oblique Camera & Upright Billboards (`@holtjs/stage/projection`)

`Camera25D` and `mountStage25D()` deliver *Don't Starve*'s signature rotatable 2.5D paper-cutout look across **WebGPU, WebGL2, Canvas2D, and Node Headless** without requiring custom 3D meshes:

- `stage25.groundWorld` projects the entire `ChunkedTilemap` through three nested containers (`tiltStage` foreshortened by `sin(pitch)` → `yawStage` rotated by `-yaw` → `groundWorld` centered on `(-focusX, -focusY)`).
- `stage25.billboardLayer` keeps trees, tombstones, furnaces, and `Rig2D` characters standing upright facing the camera while continuously depth-sorting them by rotated camera-space depth.
- `cam25.screenToGround(sx, sy)` is the exact analytical inverse of `cam25.worldToScreen(wx, wy, 0)` at every 360° `yaw` angle, so mouse picking on the tilted ground is pixel-exact.

```ts
import { Camera25D, mountStage25D } from '@holtjs/stage/projection';

const cam25 = new Camera25D({
  viewportWidth: 1280,
  viewportHeight: 720,
  pitch: 0.84,
  zoom: 1.45,
});

const stage25 = mountStage25D(scene, cam25, { depth: 10, trackId: 'world.stage25d' });
mountedMap.container.removeFromDisplayList();
stage25.groundWorld.add(mountedMap.container);

stage25.registerBillboard(pineTreeSprite, 112, -16);
stage25.registerBillboard(view.container, heroWx, heroWy);

// Press Q / E to smoothly spin the world in 45° steps:
// cam25.rotateSteps(1);
```

---

## 4. Day/Night Cycle & 2D Normal-Mapped Point Lighting (`@holtjs/stage/lighting`)

Combine atmospheric Charlie-style darkness (`Lighting2DSystem` offscreen `MULTIPLY` lightmap FBO) with *Graveyard Keeper*-style per-pixel normal-mapped stone/foliage relief:

```ts
import {
  DayNightCycle,
  Lighting2DSystem,
  bakeNormalMapCanvas,
  createNormalLitSpritePass,
} from '@holtjs/stage/lighting';

const dayNight = new DayNightCycle({ dayLengthMs: 480_000, initialTime01: 0.72 });
const lighting = new Lighting2DSystem(scene, { width: 1280, height: 720, depth: 500 });

lighting.addLight({
  id: 'campfire',
  x: 8,
  y: 8,
  z: 18,
  radius: 260,
  color: 0xffa94d,
  intensity: 1.0,
  flicker: 0.2,
});

// Inside Scene.update(_t, deltaMs):
const env = dayNight.step(deltaMs);
lighting.update(env, scene.clock.simTimeMs, (wx, wy, wz, out) => cam25.worldToScreen(wx, wy, wz, out));
```

---

## 5. Offline Workstation Scheduler & `HWLD` Binary Delta Save (`@holtjs/stage/world`)

Procedural worlds shouldn't serialize unchanged chunks. `captureWorldDelta()` + `encodeWorldDeltaBytes()` pack only **player-modified tiles, inventories (with `freshness01` food spoilage → `'rot'`), and active furnaces/workstations** into a compact binary `HWLD` buffer (typically `< 1 kB` for an entire camp):

```ts
import {
  InventoryContainer,
  ItemRegistry,
  RecipeRegistry,
  WorkstationInstance,
  WorkstationScheduler,
  applyWorldDelta,
  captureWorldDelta,
  decodeWorldDeltaBytes,
  encodeWorldDeltaBytes,
} from '@holtjs/stage/world';

const items = new ItemRegistry().registerAll([
  { id: 'log', maxStack: 20, fuelValueMs: 15_000 },
  { id: 'charcoal', maxStack: 20 },
  { id: 'berries', maxStack: 40, spoilDurationMs: 180_000, spoiledItemId: 'rot' },
  { id: 'rot', maxStack: 40 },
]);

const recipes = new RecipeRegistry(items).register({
  id: 'smelt_charcoal',
  stationKind: 'furnace',
  durationMs: 4_000,
  ingredients: [{ itemId: 'log', count: 1 }],
  outputs: [{ itemId: 'charcoal', count: 1 }],
  requiresFuel: true,
});

const scheduler = new WorkstationScheduler(items, recipes);
const furnace = scheduler.addStation(new WorkstationInstance('camp_furnace', 'furnace', items, -72, -24));
furnace.fuelInventory.addItem('log', 2);
furnace.inputInventory.addItem('log', 4);
furnace.enqueue(recipes.get('smelt_charcoal')!, 4);

// Deterministic catch-up when returning to an unloaded base (e.g. 20 seconds elapsed):
scheduler.stepAll(20_000);

// Compact binary save & restore:
const bytes = encodeWorldDeltaBytes(captureWorldDelta({
  seed: 42,
  simTimeMs: 120_000,
  tilemap,
  inventories: { backpack: playerInv },
  scheduler,
}));
const restored = decodeWorldDeltaBytes(bytes);
```
