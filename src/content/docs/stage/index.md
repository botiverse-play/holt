---
title: "@holtjs/stage — Getting Started"
description: Zero-dependency, tracing-native WebGPU / WebGL2 / Canvas2D 2D game, UI & 60 FPS video engine in strict TypeScript (15 tree-shakeable subpaths).
---

`@holtjs/stage` (`v0.4.1`) is a **zero-dependency, tracing-native WebGPU / WebGL2 / Canvas2D 2D game, UI & 60 FPS headless video engine** written in strict TypeScript. Extracted from production interactive 2D multiplayer worlds and canvas-native UI suites, it pairs high-FPS GPU rendering (`InstancedBatch`, `RenderTarget`, analytical SDF) with `StageKernel` plugins, `InputTimeline` semantic automation, deterministic simulation primitives, and zero-PII structural observability.

:::tip[Try it live in WebGL2]
Launch the full 2-tab interactive <a href="./showcase/index.html"><strong>2D Game Engine Lab &amp; UI Showcase</strong></a> running directly in your browser.
:::

## Installation

```bash
pnpm add @holtjs/stage
# or: npm install @holtjs/stage
# or: bun add @holtjs/stage
```

## Subpath Exports (15 Modular Subpaths)

Every subpath declares `"sideEffects": false` with zero runtime dependencies. Pure simulation and math subpaths run identically in browsers, Web Workers, Cloudflare Workers, and Node.js (`>= 22`).

| Import Path | Minified | Gzip | Zero DOM? | What it provides |
|---|---:|---:|:---:|---|
| `@holtjs/stage` | `176.4 kB` | `48.2 kB` | Browser | WebGL2 / Canvas2D renderers, `Game`, `Scene`, `InstancedBatch`, `RenderTarget`, `Panel`, `Graphics`, `Container`, `Text`, `StageKernel`, `TweenManager`, `VirtualJoystick`, `SurfaceTree`, `buildSceneDigest` |
| `@holtjs/stage/webgpu` | `25.6 kB` | `7.4 kB` | Browser | Zero-dependency `RendererWebGpu` + `requestWebGpuDevice()` (WGSL batch + WGSL analytical SDF) |
| `@holtjs/stage/kernel` | `15.4 kB` | `4.8 kB` | Yes | `StageKernel`, `StagePlugin`, `ActionMap`, `createInputTimeline()`, `createInputRecorder()`, `createInputReplay()` |
| `@holtjs/stage/headless` | `9.8 kB` | `3.2 kB` | Yes | Zero-browser Node `createHeadlessStage()`, `fastForward()`, `renderStoryboard()`, 60 FPS video/audio timeline |
| `@holtjs/stage/flex` | `5.8 kB` | `2.3 kB` | Yes | `computeFlexLayout`, `computeWrapLayout`, `resolvePadding` |
| `@holtjs/stage/tween` | `3.9 kB` | `1.4 kB` | Yes | `TweenManager` (`to` / `add` / `spring`), `Easings`, sub-stepped damped springs |
| `@holtjs/stage/joystick` | `15.1 kB` | `4.4 kB` | Math: Yes | Multi-touch `VirtualJoystick` + 4/8-way D-pad quantization |
| `@holtjs/stage/surfaces` | `7.4 kB` | `2.2 kB` | Yes | Godot-inspired `SurfaceTree` input barrier & DOM `z-index` solver |
| `@holtjs/stage/trace` | `4.4 kB` | `1.9 kB` | Yes | Zero-PII `buildSceneDigest()` & `sanitizeTrackToken()` |
| `@holtjs/stage/spatial` | `3.0 kB` | `1.2 kB` | Yes | Zero-GC CSR uniform `SpatialHashGrid` for broadphase queries & separation |
| `@holtjs/stage/hit` | `2.4 kB` | `1.1 kB` | Yes | IEEE-754 swept circles, melee arcs, capsules, AABB/circle push-out, knockback |
| `@holtjs/stage/nav` | `5.0 kB` | `2.3 kB` | Yes | Multi-target `FlowFieldGrid`, bounded 8-neighbor A* + LOS string-pulling |
| `@holtjs/stage/particles` | `7.8 kB` | `3.0 kB` | Yes | Zero-GC `ParticlePool`, `AmbientEmitterPool`, `JuiceController` (hitstop + trauma shake) |
| `@holtjs/stage/audio` | `9.4 kB` | `4.0 kB` | Yes | Procedural foley DSP (`renderFoley`), `spatialMix`, sfxr voices, PCM16 WAV |
| `@holtjs/stage/ecs` | `9.9 kB` | `3.5 kB` | Yes | Dense `TypedArray` `SoaWorld` ECS, spatial sync, depth sort (`tieCol`), 2.5D `DepthBand`s |

## Quick Start

```ts
import {
  AUTO,
  Game,
  Scene,
  Scale,
  buildSceneDigest,
  computeFlexLayout,
} from '@holtjs/stage';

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

new Game({
  type: AUTO,
  parent: document.getElementById('app')!,
  width: 640,
  height: 360,
  backgroundColor: '#236e9c',
  scale: { mode: Scale.NONE },
  scene: [DemoScene],
});
```

## HiDPI / DPR Camera Setup

```ts
const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
const dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
const vw = Math.round(parentEl.clientWidth || 640);
const vh = Math.round(parentEl.clientHeight || 480);

this.game.scale.zoom = 1 / dpr;
this.game.scale.resize(Math.round(vw * dpr), Math.round(vh * dpr));
this.game.canvas.style.width = `${vw}px`;
this.game.canvas.style.height = `${vh}px`;

const cam = this.cameras.main;
cam.setZoom(dpr);
cam.setScroll(cam.width / 2 / dpr - cam.width / 2, cam.height / 2 / dpr - cam.height / 2);
```
