---
title: "@holtjs/stage — Getting Started"
description: Zero-dependency, tracing-native WebGPU / WebGL2 / Canvas2D 2D & 2.5D game, UI & 60 FPS video engine in strict TypeScript (21 tree-shakeable subpaths).
---

`@holtjs/stage` (`v0.10.1`) is a **zero-dependency, tracing-native WebGPU / WebGL2 / Canvas2D 2D & 2.5D game, UI & 60 FPS headless video engine** written in strict TypeScript. Extracted from production interactive multiplayer worlds and canvas-native UI suites, it pairs high-FPS GPU rendering (`RendererWebGpu`, `SpriteObject` + `bindEquipment` 3D Z-holdout layering + `scene.anims`, 6-DOF affine `syncAttachment` with 8-tuple `2x2` projected basis & per-clip `clipAngles`, `skewX`/`skewY`, `mountStage25D` oblique sun silhouette shadows, `bindEmissive` + batched normal-lit sprites, `ShapeBatch`, `InstancedBatch`, self-contained `RenderTarget`, analytical SDF) with `StageKernel` plugins, `Scene.preRender()` simulation/presentation separation, `InputTimeline` semantic automation, 2.5D survival sandbox primitives, and zero-PII structural observability.

:::tip[Explore New Guides]
- **[WebGPU, StageKernel & 60 FPS Video →](./webgpu-and-kernel/)** — `requestWebGpuDevice()`, `StagePlugin`, `ActionMap`, `createInputTimeline()` (`trackId` semantic clicks), and zero-browser Node video pipelines.
- **[2.5D Survival Sandbox Pillars →](./survival-sandbox/)** — `rig2d` cutout skeletons, `tilemap` Dual-Grid autotiler, `projection` rotatable `Camera25D`, `lighting` normal-map + `MULTIPLY` lightmap, and `world` `HWLD` delta saves.
- Launch the 2-tab interactive <a href="./showcase/index.html"><strong>2D Game Engine Lab &amp; UI Showcase</strong></a> in your browser.
:::

## Installation

```bash
pnpm add @holtjs/stage
# or: npm install @holtjs/stage
# or: bun add @holtjs/stage
```

## Subpath Exports (21 Modular Subpaths)

Every subpath declares `"sideEffects": false` with zero runtime dependencies. Pure simulation and math subpaths run identically in browsers, Web Workers, Cloudflare Workers, and Node.js (`>= 22`).

| Import Path | Minified | Gzip | Zero DOM? | What it provides |
|---|---:|---:|:---:|---|
| `@holtjs/stage` | `261.1 kB` | `71.6 kB` | Browser | WebGPU / WebGL2 / Canvas2D renderers, `Game`, `Scene`, `SpriteObject` (`bindEquipment`, `playDirectional`), `ImageObject` (6-DOF `syncAttachment`), `DisplayObject` (`skewX`/`skewY`), `AnimationManager`, `ShapeBatch`, `InstancedBatch`, `RenderTarget`, `Panel`, `Graphics`, `Container`, `Text`, `StageKernel`, `TweenManager`, `VirtualJoystick`, `SurfaceTree`, `buildSceneDigest` |
| `@holtjs/stage/anims` | `9.2 kB` | `3.2 kB` | Yes | `AnimationManager`, `createFromAtlas()` (`inheritFrom` + `baseChar` cross-actor rules, `prefix` namespace, bare aliases & 4/8-directional clips), `generateFrameNames()`, `generateFrameNumbers()` |
| `@holtjs/stage/webgpu` | `54.4 kB` | `15.9 kB` | Browser | Zero-dependency `RendererWebGpu` + `requestWebGpuDevice()` (WGSL batch + WGSL analytical SDF) |
| `@holtjs/stage/kernel` | `14.4 kB` | `4.9 kB` | Yes | `StageKernel`, `StagePlugin`, `ActionMap`, `createInputTimeline()`, `createInputRecorder()`, `createInputReplay()` |
| `@holtjs/stage/headless` | `184.5 kB` | `50.8 kB` | Yes | Zero-browser Node `createHeadlessStage()`, `fastForward()`, `toRgbaInto()`, `renderStoryboard()`, 60 FPS video/audio timeline |
| `@holtjs/stage/rig2d` | `16.8 kB` | `5.7 kB` | Yes | 2D cutout skeletal rig (`defineRig2DSkeleton`, `Rig2DInstance`, `mountRig2D`, `bakeCutoutAtlas`), O(1) slot swap & 2-layer mixer |
| `@holtjs/stage/tilemap` | `10.0 kB` | `4.0 kB` | Yes | Sparse `ChunkedTilemap`, 16-tile Dual-Grid & 47-tile Blob autotilers, island biome generator, `mountChunkedTilemap` |
| `@holtjs/stage/projection` | `7.4 kB` | `2.8 kB` | Yes | Rotatable oblique `Camera25D` (`worldToScreen` ↔ `screenToGround`) + `mountStage25D` upright billboards & oblique sun silhouette shadows |
| `@holtjs/stage/lighting` | `26.0 kB` | `9.2 kB` | Yes | `DayNightCycle`, Sobel normal-map baker, `Lighting2DSystem` (zero-band glow + `bindEmissive`), batched `createSceneNormalLitPass` |
| `@holtjs/stage/world` | `7.8 kB` | `2.8 kB` | Yes | `ItemRegistry`, `InventoryContainer` (spoilage), `RecipeRegistry`, `WorkstationScheduler`, `HWLD` binary `WorldDeltaSave` |
| `@holtjs/stage/flex` | `5.8 kB` | `2.3 kB` | Yes | `computeFlexLayout`, `computeWrapLayout`, `resolvePadding` |
| `@holtjs/stage/tween` | `3.9 kB` | `1.4 kB` | Yes | `TweenManager` (`to` / `add` / `spring`), `Easings`, sub-stepped damped springs |
| `@holtjs/stage/joystick` | `15.1 kB` | `4.4 kB` | Math: Yes | Multi-touch `VirtualJoystick` + 4/8-way D-pad quantization |
| `@holtjs/stage/surfaces` | `7.4 kB` | `2.2 kB` | Yes | Godot-inspired `SurfaceTree` input barrier & DOM `z-index` solver |
| `@holtjs/stage/trace` | `4.6 kB` | `1.9 kB` | Yes | Zero-PII `buildSceneDigest()` & `sanitizeTrackToken()` |
| `@holtjs/stage/spatial` | `3.0 kB` | `1.2 kB` | Yes | Zero-GC CSR uniform `SpatialHashGrid` for broadphase queries & separation |
| `@holtjs/stage/hit` | `2.4 kB` | `1.1 kB` | Yes | IEEE-754 swept circles, melee arcs, capsules, AABB/circle push-out, knockback |
| `@holtjs/stage/nav` | `5.0 kB` | `2.3 kB` | Yes | Multi-target `FlowFieldGrid`, bounded 8-neighbor A* + LOS string-pulling |
| `@holtjs/stage/particles` | `7.8 kB` | `3.0 kB` | Yes | Zero-GC `ParticlePool`, `AmbientEmitterPool`, `JuiceController` (hitstop + trauma shake) |
| `@holtjs/stage/audio` | `9.4 kB` | `4.0 kB` | Yes | Procedural foley DSP (`renderFoley`), `spatialMix`, sfxr voices, PCM16 WAV |
| `@holtjs/stage/ecs` | `9.9 kB` | `3.5 kB` | Yes | Dense `TypedArray` `SoaWorld` ECS, spatial sync, depth sort (`tieCol`), 2.5D `DepthBand`s |

## Quick Start (WebGPU-First + Automatic WebGL2 / Canvas2D Fallback)

```ts
import {
  AUTO,
  Game,
  Scene,
  Scale,
  WEBGPU,
  buildSceneDigest,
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
    card.trackId = 'demo.card';
    card.role = 'panel';

    // Damped spring driven by EngineClock, auto-canceled when `card` is destroyed
    this.tweens.spring({
      from: card.y + 14,
      to: card.y,
      stiffness: 240,
      damping: 18,
      owner: card,
      onUpdate: (y) => { card.y = y; },
    });

    // Privacy-safe structural trace snapshot (zero PII)
    console.log(buildSceneDigest(this, { traceId: 'demo-trace-01' }));
  }
}

const canvas = document.createElement('canvas');
document.getElementById('app')!.appendChild(canvas);
const gpu = await requestWebGpuDevice(canvas);

new Game({
  type: gpu ? WEBGPU : AUTO,
  canvas,
  webgpu: gpu ?? undefined,
  width: 640,
  height: 360,
  backgroundColor: '#236e9c',
  scale: { mode: Scale.NONE },
  scene: [DemoScene],
});
```

## One-Line HiDPI / DPR Camera Setup

```ts
const maxDpr = this.game.renderer?.type === WEBGL || this.game.renderer?.type === WEBGPU ? 2 : 1;
const vw = Math.round(parentEl.clientWidth || 640);
const vh = Math.round(parentEl.clientHeight || 480);
const dpr = this.cameras.main.configureHiDpi(this.scale, vw, vh, window.devicePixelRatio || 1, maxDpr);
```
