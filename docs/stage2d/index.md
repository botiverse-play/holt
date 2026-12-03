# `@holtjs/stage2d` — Getting Started

`@holtjs/stage2d` (`v0.2.2`) is a **zero-dependency, tracing-first WebGL2 / Canvas2D 2D game & UI engine** written in strict TypeScript. Extracted from production interactive 2D multiplayer worlds and canvas-native UI suites, it combines high-FPS GPU rendering with deterministic simulation primitives and privacy-safe observability.

::: tip Try it live right now
Open the full 2-tab interactive <a href="/stage2d/showcase/index.html" target="_self"><strong>2D Game Engine Lab &amp; UI Showcase</strong></a> running WebGL2 directly in your browser.
:::

## Installation

::: code-group

```bash [pnpm]
pnpm add @holtjs/stage2d
```

```bash [npm]
npm install @holtjs/stage2d
```

```bash [yarn]
yarn add @holtjs/stage2d
```

:::

## Subpath Exports

All 12 subpaths declare `"sideEffects": false` and carry zero runtime dependencies. Pure simulation and math subpaths run identically in browsers, Web Workers, Cloudflare Workers, and Node.js (`>= 22`).

| Import Path | Minified | Gzip | Zero DOM? | What it provides |
|---|---:|---:|:---:|---|
| `@holtjs/stage2d` | `164.8 kB` | `44.7 kB` | Browser | Full WebGL2 / Canvas2D engine, `Game`, `Scene`, `Panel`, `Graphics`, `Container`, `Text`, `InputPlugin`, `EngineClock`, `TweenManager`, `VirtualJoystick`, `SurfaceTree`, `buildSceneDigest` |
| `@holtjs/stage2d/flex` | `5.8 kB` | `2.3 kB` | Yes | `computeFlexLayout`, `computeWrapLayout`, `resolvePadding` |
| `@holtjs/stage2d/tween` | `3.9 kB` | `1.4 kB` | Yes | `TweenManager`, `Easings`, sub-stepped damped springs |
| `@holtjs/stage2d/joystick` | `15.1 kB` | `4.4 kB` | Math: Yes | Multi-touch `VirtualJoystick` + 4/8-way D-pad quantization |
| `@holtjs/stage2d/surfaces` | `7.4 kB` | `2.2 kB` | Yes | Godot-inspired `SurfaceTree` input barrier & DOM `z-index` solver |
| `@holtjs/stage2d/trace` | `4.4 kB` | `1.9 kB` | Yes | Privacy-safe `buildSceneDigest()` & `sanitizeTrackToken()` |
| `@holtjs/stage2d/spatial` | `3.0 kB` | `1.2 kB` | Yes | Zero-GC CSR uniform `SpatialHashGrid` for broadphase queries & separation |
| `@holtjs/stage2d/hit` | `2.4 kB` | `1.1 kB` | Yes | IEEE-754 swept circles, melee arcs, capsules, AABB/circle obstacle push-out, knockback |
| `@holtjs/stage2d/nav` | `5.0 kB` | `2.3 kB` | Yes | Multi-target `FlowFieldGrid`, bounded 8-neighbor A* + LOS string-pulling (`findGridPath`) |
| `@holtjs/stage2d/particles` | `7.8 kB` | `3.0 kB` | Yes | Zero-GC `ParticlePool`, `AmbientEmitterPool`, `JuiceController` (hitstop + trauma shake) |
| `@holtjs/stage2d/audio` | `9.4 kB` | `4.0 kB` | Yes | Procedural foley DSP (`renderFoley`), stereo panning (`spatialMix`), sfxr voices, PCM16 WAV |
| `@holtjs/stage2d/ecs` | `9.9 kB` | `3.5 kB` | Yes | Dense `TypedArray` `SoaWorld` ECS, spatial sync, depth sort (`tieCol`), 2.5D `DepthBand`s |

## Minimal Scene Quick Start

```ts
import {
  AUTO,
  Game,
  Scene,
  Scale,
  buildSceneDigest,
  computeFlexLayout,
} from '@holtjs/stage2d';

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

    // Privacy-safe structural trace snapshot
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

Run scene logic in logical CSS pixels while backing WebGL2 at up to `2×` DPR:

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

When handling pointer events (`this.input.on('pointerdown', (p) => ...)`), divide `p.x` and `p.y` by `dpr` to get logical coordinates, and pass `resolution: dpr` to `this.add.text(...)`.
