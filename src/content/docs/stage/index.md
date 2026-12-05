---
title: "@holtjs/stage — Getting Started"
description: Open-source 2D & 2.5D TypeScript game and motion-compositing engine for browsers (WebGPU, WebGL2, Canvas2D), Bun, and Node.js with transparent alpha overlays and 60 FPS FFmpeg compositing.
---

`@holtjs/stage` (`v0.20.0`) is an open-source 2D and 2.5D game and motion-compositing engine written in TypeScript with zero runtime dependencies. It runs the same scene graph interactively in browsers (WebGPU, WebGL2, Canvas2D) and headlessly in **Bun**, **Node.js**, and **Deno** (`createHeadlessStageAsync` across native WebGPU and atlas-sliced Canvas2D), covering multi-page sprite atlases, immediate-mode `DrawStream` batching, skeletal animation, deterministic generator coroutines (`scene.script(function*)`), sub-millisecond `'HSOA'` binary ECS state snapshots & `RollbackSession` prediction/time-travel debugging, single-process `runHeadlessRollouts` balance sweeps, velocity-driven `LocomotionFeel` squash/stretch, seamless neighbor-apron chunked tilemaps, rotatable 2.5D projection, dynamic lighting, responsive `Scale.RESIZE` / `Scale.FIT` viewports, nested Flexbox UI flattening (`mountFlexUi`), `CameraDirector` focus & spotlight choreography, single-source `<Display | spoken>` & `@{word}` semantic anchors + single-row cinema subtitles (`@holtjs/stage/subtitles`), automated B-roll cut/flash scanning & pre-encode layout safe-zone validation (`auditVideoCuts`, `validateStageLayout`), straight-alpha transparent overlay export (`alpha: true`), and declarative 60 FPS `ffmpeg` layer compositing with timeline-preserving `xfade` transitions (`composeVideoLayers`).

:::tip[Guides & Demos]
- **[2.5D Survival Worlds →](./survival-sandbox/)** — Cutout skeletal rigs, Dual-Grid autotiled maps, rotatable 2.5D camera, night lighting, and delta saves.
- **[2D Game Systems →](./game-primitives/)** — TypedArray ECS with `'HSOA'` binary snapshots, spatial hashing, flow-field pathfinding, swept hit tests, particles, procedural `LocomotionFeel`, and synthesized audio.
- **[WebGPU, Input & Video →](./webgpu-and-kernel/)** — WebGPU setup, plugins, `CameraDirector` spotlight/focus, `RollbackSession` prediction & time-travel debugging, scripted input timelines, transparent Alpha Overlays (`alpha: true`), `composeVideoLayers` FFmpeg compositing, and `runHeadlessRollouts` balance sweeps.
- **[Video Production SOP →](./video-workflow/)** — Seven-stage `stage-video` SOP combining continuous prose scripting (`script.md`), quantitative shot-duration budgets, timeline-preserving `xfade` transitions, Manim & MathJax pre-baked math layers, and `1.0x` waveform-aligned single-row subtitles.
- **[Showcase & Examples →](./examples/)** — Playable browser demos and runnable Bun / Node.js scripts.
:::

## Installation

```bash
pnpm add @holtjs/stage
# or: npm install @holtjs/stage
# or: bun add @holtjs/stage
```

## Quick Start

Use `requestWebGpuDevice()` when you want WebGPU with automatic fallback to `AUTO` (WebGL2 → Canvas2D):

```ts
import {
  AUTO,
  Game,
  Scene,
  Scale,
  WEBGPU,
  computeFlexLayout,
} from '@holtjs/stage';
import { requestWebGpuDevice } from '@holtjs/stage/webgpu';

class DemoScene extends Scene {
  create() {
    const layout = computeFlexLayout(
      { dir: 'row', w: 480, h: 120, gap: 12, padding: 16, align: 'center' },
      [
        { w: 140, h: 80 },
        { w: 0, h: 80, grow: 1 },
      ],
    );

    const card = this.add.panel(layout.rects[0].x, layout.rects[0].y, layout.rects[0].w, layout.rects[0].h, {
      fillColor: 0xfff8e7,
      borderColor: 0x2c241d,
      borderWidth: 2,
      radius: 14,
    });

    this.tweens.spring({
      from: card.y + 14,
      to: card.y,
      stiffness: 240,
      damping: 18,
      owner: card,
      onUpdate: (y) => { card.y = y; },
    });
  }
}

const canvas = document.createElement('canvas');
document.getElementById('app')!.appendChild(canvas);
const gpu = await requestWebGpuDevice(canvas);

new Game({
  type: gpu ? WEBGPU : AUTO,
  canvas,
  gpuDevice: gpu?.device,
  gpuContext: gpu?.context,
  gpuFormat: gpu?.format,
  width: 640,
  height: 360,
  backgroundColor: '#236e9c',
  scale: { mode: Scale.NONE },
  scene: [DemoScene],
});
```

## Multi-Page Texture Atlases & Immediate-Mode `DrawStream`

When sprite frames grow past a single `4096 × 4096` GPU texture, pass an array of page images to `textures.addAtlas(key, [page0, page1, ...], atlasJson)` (frames on page 0 omit `page` or set `"page": 0`; subsequent pages carry `"page": 1`, `"page": 2`, or use TexturePacker `textures: [...]`). `SpriteObject`, `AnimationManager.createFromAtlas`, `bindEquipment`, `InstancedBatchObject`, and `DrawStreamObject` switch GPU texture pages per frame automatically:

```ts
// Register a two-page lossless WebP or PNG8 atlas under one logical key:
this.textures.addAtlas('world', [atlasPage0, atlasPage1], atlasJson);
this.anims.createFromAtlas('world');

// Draw thousands of transient projectiles, drops, or foliage per frame with zero retained nodes:
const atlas = this.textures.get('world');
const arrowFrameId = atlas.frameIdOf('items/arrow'); // O(1) integer handle

// Inside Scene.update(): cursor resets to 0 automatically at the start of every frame
const stream = this.drawStream('world', { depthSort: true });
for (let i = 0; i < arrows.count; i++) {
  stream.sprite(arrowFrameId, arrows.x[i], arrows.y[i], {
    rotation: arrows.angle[i],
    depth: arrows.y[i],
  });
}
```

## Responsive `Scale.RESIZE` & HiDPI Viewport Setup

Pass `scale: { mode: Scale.RESIZE }` to automatically attach a container `ResizeObserver` and orientation/window listeners, resizing the canvas, `scene.cameras.main`, and `mountStage25D` (`autoResize: true`) across portrait and landscape mobile viewports without letterboxing:

```ts
const game = new Game({
  type: AUTO,
  parent: 'app',
  scale: { mode: Scale.RESIZE },
  scene: [ResponsiveScene],
});
```

For explicit HiDPI backing-buffer control:

```ts
const maxDpr = this.game.renderer?.type === WEBGL || this.game.renderer?.type === WEBGPU ? 2 : 1;
const vw = Math.round(parentEl.clientWidth || 640);
const vh = Math.round(parentEl.clientHeight || 480);
const dpr = this.cameras.main.configureHiDpi(this.scale, vw, vh, window.devicePixelRatio || 1, maxDpr);
```

## Modular Imports

Import the main `@holtjs/stage` entry point, or import individual modules directly (`"sideEffects": false`). Pure math, simulation, and headless rendering modules run identically across browsers, Web Workers, **Bun**, and **Node.js** (`>= 22`).

| Import Path | Minified | Gzip | Environment | Purpose |
|---|---:|---:|:---:|---|
| `@holtjs/stage` | `328.4 kB` | `90.2 kB` | Browser / Bun / Node | `Game`, `Scene`, `SpriteObject`, `ImageObject`, `DrawStreamObject`, `ScriptScheduler`, `AnimationManager`, `ShapeBatch`, `InstancedBatch`, `RenderTarget`, `Panel`, `Graphics`, `Container`, `Text`, `StageKernel`, `RollbackSession`, `LocomotionFeel`, `TweenManager`, `VirtualJoystick`, `SurfaceTree`, `buildSceneDigest` |
| `@holtjs/stage/anims` | `9.2 kB` | `3.2 kB` | Browser / Bun / Node | `AnimationManager`, `createFromAtlas()`, `generateFrameNames()`, `generateFrameNumbers()` |
| `@holtjs/stage/coroutine` | `4.4 kB` | `1.6 kB` | Browser / Bun / Node | `ScriptScheduler` & `scene.script(function* (co) { ... })` deterministic `EngineClock` coroutines |
| `@holtjs/stage/webgpu` | `98.8 kB` | `27.9 kB` | Browser / Bun / Node | `RendererWebGpu`, `requestWebGpuDevice()`, and headless `requestHeadlessWebGpu()` (`bun:ffi` / `koffi` `wgpu-native` + Dawn `webgpu` + `navigator.gpu`) |
| `@holtjs/stage/kernel` | `29.1 kB` | `7.9 kB` | Browser / Bun / Node | `StageKernel`, `StagePlugin`, `ActionMap`, `createCameraDirector()` (`cutTo`, `panTo`, `follow`, `spotlight`), `RollbackSession` (`fromSoaWorld`, `applyAuthoritativeInput`, `rewindTo`), `bindCatalog()` / `reloadCatalog()`, `createInputTimeline()`, `createInputRecorder()`, `createInputReplay()` |
| `@holtjs/stage/headless` | `264.8 kB` | `73.1 kB` | Bun / Node / Deno | `createHeadlessStageAsync()`, `composeVideoLayers()`, `auditVideoCuts()`, `detectVideoCutBoundaries()`, `renderVideoContactSheet()`, `validateStageLayout()`, `resolveScriptAnchorsFromAudioFile()`, `computeSubtitleCuesFromAudioFiles()`, `runHeadlessRollouts()`, `encodeVideoWithFfmpeg()`, `fastForward()`, `renderStoryboard()` |
| `@holtjs/stage/rig2d` | `16.8 kB` | `5.7 kB` | Browser / Node | 2D cutout skeletal rigs (`defineRig2DSkeleton`, `Rig2DInstance`, `mountRig2D`, `bakeCutoutAtlas`) |
| `@holtjs/stage/tilemap` | `10.5 kB` | `4.2 kB` | Browser / Node | Sparse `ChunkedTilemap`, 16-tile Dual-Grid & 47-tile Blob autotilers, island biome generator, `mountChunkedTilemap` |
| `@holtjs/stage/projection` | `7.5 kB` | `2.8 kB` | Browser / Node | Rotatable `Camera25D` (`worldToScreen` ↔ `screenToGround`) and `mountStage25D` upright billboards & sun shadows |
| `@holtjs/stage/lighting` | `25.9 kB` | `9.2 kB` | Browser / Node | `DayNightCycle`, normal-map baker, `Lighting2DSystem`, `createSceneNormalLitPass` |
| `@holtjs/stage/world` | `10.3 kB` | `3.6 kB` | Browser / Node | `ItemRegistry`, `InventoryContainer`, `RecipeRegistry`, `WorkstationScheduler`, `defineWorldCatalog` zero-reset hot-reload, `HWLD` binary delta saves |
| `@holtjs/stage/flex` | `10.8 kB` | `4.2 kB` | Browser / Node | `computeFlexLayout`, `computeWrapLayout`, `flattenFlexTree`, `mountFlexUi` |
| `@holtjs/stage/tween` | `3.9 kB` | `1.4 kB` | Browser / Node | `TweenManager` (`to` / `add` / `spring`) and `Easings` |
| `@holtjs/stage/joystick` | `15.1 kB` | `4.4 kB` | Browser / Node | Multi-touch `VirtualJoystick` and 4/8-way D-pad quantization |
| `@holtjs/stage/surfaces` | `7.4 kB` | `2.2 kB` | Browser / Node | `SurfaceTree` modal input barriers and companion DOM `z-index` solver |
| `@holtjs/stage/trace` | `4.7 kB` | `2.0 kB` | Browser / Node | `buildSceneDigest()` scene state snapshots |
| `@holtjs/stage/spatial` | `3.0 kB` | `1.2 kB` | Browser / Node | `SpatialHashGrid` broadphase queries and crowd separation |
| `@holtjs/stage/hit` | `2.4 kB` | `1.1 kB` | Browser / Node | Swept circles, melee arcs, capsules, obstacle push-out, knockback |
| `@holtjs/stage/nav` | `5.0 kB` | `2.3 kB` | Browser / Node | Multi-target `FlowFieldGrid`, 8-neighbor A*, line-of-sight string-pulling |
| `@holtjs/stage/particles` | `9.6 kB` | `3.6 kB` | Browser / Node | `ParticlePool`, `AmbientEmitterPool`, `JuiceController` (hitstop + camera shake), `LocomotionFeel` (area-preserving squash/stretch + lean) |
| `@holtjs/stage/audio` | `9.4 kB` | `4.0 kB` | Browser / Node | Procedural sound effects (`renderFoley`), `spatialMix`, `renderVoices`, WAV export |
| `@holtjs/stage/ecs` | `15.4 kB` | `5.1 kB` | Browser / Node | `TypedArray` `SoaWorld` relational ECS (`query`, `defineTag`, `defineEvent`, `'HSOA'` binary `snapshot`/`restore`/`checksum`), spatial sync, and 2.5D depth sorting |
| `@holtjs/stage/subtitles` | `24.2 kB` | `7.6 kB` | Browser / Bun / Node | `parseAnnotatedScript()` (`<Display | spoken>`, `@{word}` anchors), `resolveScriptAnchors()`, `segmentSubtitleClauses()` (paired-quote preserving), `computeSubtitleCues()`, `computeShotTimingBudget()`, `validateShotTimings()`, `mountSubtitleOverlay()` |
