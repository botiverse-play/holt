---
name: stage
description: Build zero-dependency WebGL2/Canvas2D 2D games, GPU SDF UIs, simulations, and zero-browser 60 FPS programmable videos/images with @holtjs/stage (PanelObject, Flex/Wrap layout, damped springs, VirtualJoystick, SurfaceTree barriers, SoaWorld ECS, SpatialHashGrid, FlowFieldGrid/A* nav, deterministic hit/knockback, ParticlePool/JuiceController, procedural audio DSP, headless 60 FPS frame/video recorder, and zero-PII buildSceneDigest tracing).
---

# Building Games, UI & Programmable 60 FPS Video with `@holtjs/stage`

Use this skill whenever creating or modifying a browser 2D game, canvas UI, interactive simulation, or pure-Node headless image/storyboard/60 FPS video pipeline built on `@holtjs/stage`.

For the exhaustive exported symbol list across all 13 subpaths, see [references/subpaths.md](references/subpaths.md).

## 1. Install & Choose the Right Subpaths

```bash
pnpm add @holtjs/stage
```

`@holtjs/stage` is pure ESM, `sideEffects: false`, zero runtime dependencies. Import only what you need:

| Need | Import path | Works in Node/Worker (no DOM)? |
|---|---|---|
| Canvas engine, `Game`, `Scene`, `Panel`, `Graphics`, `Container`, `Text`, `InputPlugin` | `@holtjs/stage` | Browser |
| Pure Flexbox & Wrap layout | `@holtjs/stage/flex` | Yes |
| Deterministic tweens & damped springs | `@holtjs/stage/tween` | Yes |
| Multi-touch joystick & 4/8-way D-pad math | `@holtjs/stage/joystick` | Math helpers: Yes |
| Godot-style input barrier & DOM `z-index` tree | `@holtjs/stage/surfaces` | Yes |
| Zero-PII scene diagnostics (`buildSceneDigest`) | `@holtjs/stage/trace` | Yes |
| O(N) CSR spatial hash grid & crowd separation | `@holtjs/stage/spatial` | Yes |
| Swept circles, melee arcs, obstacle push-out, knockback | `@holtjs/stage/hit` | Yes |
| Multi-target FlowField & bounded A* + LOS string-pull | `@holtjs/stage/nav` | Yes |
| Zero-GC particles, ambient emitters, hitstop + trauma shake | `@holtjs/stage/particles` | Yes |
| Procedural WebAudio foley DSP, stereo pan, sfxr voices, WAV | `@holtjs/stage/audio` | Yes |
| Dense TypedArray `SoaWorld` ECS, depth sort, 2.5D `DepthBand`s | `@holtjs/stage/ecs` | Yes |
| Deterministic 60 FPS headless Node PNG, storyboard & stereo video | `@holtjs/stage/headless` | Yes (with `@napi-rs/canvas`) |

## 2. HiDPI / DPR Camera Setup Recipe (Logical CSS Pixels)

Always run game/UI coordinates in logical CSS pixels while backing the canvas at `dpr` (`Math.min(2, window.devicePixelRatio || 1)` for WebGL2, `1` for Canvas2D fallback):

```ts
import { AUTO, Game, Scene, Scale, WEBGL } from '@holtjs/stage';

class MyScene extends Scene {
  dpr = 1;
  vw = 640;
  vh = 480;

  create() {
    this.applyDprCamera(document.getElementById('stage')!);
  }

  applyDprCamera(parentEl: HTMLElement) {
    const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
    this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
    this.vw = Math.max(300, Math.round(parentEl.clientWidth || 640));
    this.vh = Math.max(280, Math.round(parentEl.clientHeight || 480));
    this.game.scale.zoom = 1 / this.dpr;
    this.game.scale.resize(Math.round(this.vw * this.dpr), Math.round(this.vh * this.dpr));
    if (this.game.canvas) {
      this.game.canvas.style.width = `${this.vw}px`;
      this.game.canvas.style.height = `${this.vh}px`;
    }
    const cam = this.cameras.main;
    const ox = cam.width / 2;
    const oy = cam.height / 2;
    cam.setZoom(this.dpr);
    cam.setScroll(ox / this.dpr - ox, oy / this.dpr - oy);
  }
}

new Game({
  type: AUTO,
  parent: document.getElementById('stage')!,
  width: 640,
  height: 480,
  backgroundColor: '#236e9c',
  scale: { mode: Scale.NONE },
  scene: [MyScene],
});
```

Pointer coordinates in `this.input.on('pointerdown', (p) => ...)` are in backing pixels: divide by `this.dpr` (`const x = p.x / this.dpr; const y = p.y / this.dpr;`) to convert into logical scene coordinates, and pass `resolution: this.dpr` to `this.add.text(...)`.

## 3. Zero-GC 2D Game Loop Recipe (`ecs` + `spatial` + `nav` + `hit` + `particles`)

```ts
import { SoaWorld, defineComponent, sortSlotsByDepth } from '@holtjs/stage/ecs';
import { resolveCircleObstacles, knockbackDecay, stepKnockback } from '@holtjs/stage/hit';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage/nav';
import { ParticlePool, JuiceController, drawParticlePool, PARTICLE_SPARKLE, FADE_PUNCH } from '@holtjs/stage/particles';

const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
const Vel = defineComponent('Vel', { vx: 'f32', vy: 'f32' });
const Knock = defineComponent('Knock', { kx: 'f32', ky: 'f32' });

const world = new SoaWorld(256);
let pos = world.store(Pos);
let vel = world.store(Vel);
let knock = world.store(Knock);
const sortBuf = new Int32Array(256);

const obstacles = [{ x: 240, y: 200, r: 42 }];
const flowField = new FlowFieldGrid(
  buildCircleObstacleGrid(obstacles, { width: 640, height: 480, cellSize: 28, wallMargin: 12, obstacleMargin: 8 }),
);
flowField.compute(0, 520, 260);

const particles = new ParticlePool({ capacity: 256 });
const juice = new JuiceController({ level: 2, shakePx: [0, 3, 7] });
const flowOut: [number, number] = [0, 0];
const sepOut = { x: 0, y: 0 };
const tmpPos = { x: 0, y: 0 };
const tmpVel = { x: 0, y: 0 };

// Inside Scene.update(_time, deltaMs):
const effDt = juice.tick(deltaMs, scene.clock.simTimeMs);
const dt = Math.min(0.05, effDt);
if (dt > 0 && world.count > 0) {
  const grid = world.syncSpatial(pos.x, pos.y, { originX: 0, originY: 0, width: 640, height: 480, cellSize: 28 });
  const kbDecay = knockbackDecay(dt, 0.14);

  for (let s = 0; s < world.count; s++) {
    let x = pos.x[s], y = pos.y[s], vx = vel.vx[s], vy = vel.vy[s];

    // IMPORTANT: flowField.sample() returns WORLD WAYPOINT [wx, wy] when an obstacle blocks LOS, or null when LOS is clear!
    const wp = flowField.sample(0, x, y, targetX, targetY, undefined, { out: flowOut });
    const gx = wp ? wp[0] : targetX;
    const gy = wp ? wp[1] : targetY;
    const dx = gx - x, dy = gy - y, d = Math.hypot(dx, dy);
    if (d > 4) { vx += (dx / d) * 260 * dt; vy += (dy / d) * 260 * dt; }

    sepOut.x = 0; sepOut.y = 0;
    grid.accumulateSeparation(s, x, y, 16, pos.x, pos.y, sepOut);
    vx += sepOut.x * 240 * dt; vy += sepOut.y * 240 * dt;

    tmpVel.x = knock.kx[s]; tmpVel.y = knock.ky[s];
    if (stepKnockback(tmpVel, kbDecay, 4)) { knock.kx[s] = tmpVel.x; knock.ky[s] = tmpVel.y; }
    else { knock.kx[s] = 0; knock.ky[s] = 0; }

    tmpPos.x = x + (vx + knock.kx[s]) * dt;
    tmpPos.y = y + (vy + knock.ky[s]) * dt;
    resolveCircleObstacles(tmpPos, 6, obstacles);
    pos.x[s] = tmpPos.x; pos.y[s] = tmpPos.y; pos.depth[s] = tmpPos.y;
    vel.vx[s] = vx * Math.exp(-3 * dt); vel.vy[s] = vy * Math.exp(-3 * dt);
  }
}

for (let s = 0; s < world.count; s++) sortBuf[s] = s;
sortSlotsByDepth(sortBuf, world.count, pos.depth);
// Render using juice.ox / juice.oy camera shake offset, then drawParticlePool(particleGfx, particles)
```

## 4. Canvas UI, Layout, Springs & SurfaceTree Barrier Recipe

```ts
import { computeFlexLayout, createSurfaceTree } from '@holtjs/stage';

const surfaces = createSurfaceTree();

// 1. Pure Flexbox layout (no DOM)
const row = computeFlexLayout(
  { dir: 'row', w: 480, h: 96, gap: 12, padding: 12, align: 'stretch' },
  [{ w: 0, h: 72, grow: 1 }, { w: 0, h: 72, grow: 1 }],
);

// 2. Analytic GPU SDF rounded panel (zero texture baking)
const card = scene.add.panel(row.rects[0].x, row.rects[0].y, row.rects[0].w, row.rects[0].h, {
  fillColor: 0xfff8e7,
  borderColor: 0x2c241d,
  borderWidth: 2,
  radius: 14, // or [tl, tr, br, bl], plus optional pixelStep: 2 for crisp pixel-art corners
});
card.trackId = 'hud.card.primary';
card.role = 'button';

// 3. Damped spring auto-cancelled when `card` is destroyed
scene.tweens.spring({
  from: card.y + 16,
  to: card.y,
  stiffness: 260,
  damping: 16,
  owner: card,
  onUpdate: (y) => { card.y = y; },
});

// 4. Unified visual stacking == input barrier (never scatter ad-hoc modal booleans)
const disposeModal = surfaces.register({
  id: 'shop.modal',
  band: 'modal',
  barrier: 'modal',
  onCancel: () => { closeShop(); return true; },
});
// Gate world clicks/joysticks on `!surfaces.isWorldBlocked()` and dispatch Escape via `surfaces.dispatchCancel(...)`.
```

## 5. Procedural WebAudio Foley Recipe (Zero Audio Asset Files)

```ts
import { renderFoley, buildStepWoodFoley, renderVoices, hz, spatialMix } from '@holtjs/stage/audio';

const ac = new AudioContext();
const pcm = renderFoley(buildStepWoodFoley(0), ac.sampleRate);
const buf = ac.createBuffer(1, pcm.length, ac.sampleRate);
buf.getChannelData(0).set(pcm);

const chimePcm = renderVoices([
  { w: 'tri', f: hz('e5'), d: 0.09, vol: 0.24 },
  { w: 'sin', f: hz('b5'), t: 0.035, d: 0.14, vol: 0.18 },
], ac.sampleRate);
const mix = spatialMix(dx, dy, 2, 12); // { vol, pan } | null when out of hearing range
```

## 6. Tracing-First Debugging Loop

Always attach semantic `trackId` and `role` to key panels/actors/dialogs, and inspect runtime state via `buildSceneDigest()` instead of ad-hoc DOM queries:

```ts
import { buildSceneDigest } from '@holtjs/stage/trace';

const digest = buildSceneDigest(scene, {
  traceId: 'playtest-01',
  dpr: scene.dpr,
  surfaces: {
    active: () => surfaces.active(),
    topBarrier: () => surfaces.topBarrier(),
    isWorldBlocked: () => surfaces.isWorldBlocked(),
  },
});
// Contains clock.frameSeq, renderer.{type,drawCalls,tris,sdfPanels}, tweens.active, surfaces, and sanitized nodes (zero PII).
```

## 7. Zero-Browser 60 FPS Image, Storyboard & Video Rendering (`@holtjs/stage/headless`)

AI agents and CI jobs can draw scenes, inspect `buildSceneDigest()` bounds, export multi-frame storyboard contact sheets, and pipe 60 FPS raw RGBA + stereo WAV audio into `ffmpeg` in pure Node (`pnpm add -D @napi-rs/canvas`) — **zero Chromium / zero DOM required**:

```ts
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { Scene } from '@holtjs/stage';
import { createHeadlessStage, renderStoryboard, createAudioTimeline } from '@holtjs/stage/headless';
import { renderFoley, buildStepWoodFoley } from '@holtjs/stage/audio';

const stage = createHeadlessStage({
  createCanvas,
  Path2D,
  width: 1280,
  height: 720,
  fps: 60,
  backgroundColor: '#131722',
  scene: MyMotionScene,
});

// 1. Export a 3x2 keyframe storyboard PNG + paired zero-PII SceneDigest array for visual self-review
const board = renderStoryboard(stage, {
  frames: [0, 30, 60, 90, 120, 150],
  columns: 3,
  tileScale: 0.5,
  createCanvas,
});

// 2. Mix frame-accurate stereo WAV audio & stream raw 60 FPS RGBA frames to ffmpeg
const audio = createAudioTimeline({ sampleRate: 44100 });
audio.addAtFrame(12, 60, renderFoley(buildStepWoodFoley(0), 44100), { pan: -0.4, gain: 0.7 });
const wavBytes = audio.toWav(4000);
stage.destroy();
```

## 8. High-Value Gotchas (Avoid These Mistakes!)

1. **`FlowFieldGrid.sample()` returns world coordinates `[wx, wy] | null`, NOT a unit direction vector**:
   - When an obstacle blocks line-of-sight, it returns `[wx, wy]` (center of the next BFS cell). Compute `dx = wx - x; dy = wy - y;` and normalize!
   - When direct LOS is clear, it returns `null` — steer straight toward `(targetX, targetY)`.
   - Pass `{ out: reusableTuple }` in hot loops to keep allocations at zero.
2. **Re-fetch `world.store(Comp)` after spawning past initial `SoaWorld` capacity**:
   - Growing `SoaWorld` reallocates its TypedArray backing stores. After bulk `spawn()` calls that may grow capacity, re-bind `pos = world.store(Pos)` and resize any parallel `sortBuf`.
3. **Push spawned entities and FlowField targets out of obstacles**:
   - Call `resolveCircleObstacles(pt, radius, obstacles)` on spawn positions and interactive targets so `flowField.compute()` always seeds from a walkable cell.
4. **Always register cleanup via `node.onDispose(fn)` and pass `owner` to `tweens.add()` / `tweens.spring()`**:
   - Destroying a parent `Container` unwinds children and disposers in strict LIFO order, preventing zombie callbacks on screen transitions.
5. **Respect `SurfaceTree` barriers everywhere**:
   - Pass `canCapture: () => !surfaces.isWorldBlocked()` to `VirtualJoystick` and check `!surfaces.isWorldBlocked()` in world pointer handlers. Never invent parallel `isModalOpen` flags or hardcoded CSS `z-index` values — use `computeSurfaceDomZ()`.
6. **Never scrape user text into `trackId` / `alt`**:
   - Keep `trackId` static semantic tokens (`'hud.shop.buy'`, `'world.boss'`). `buildSceneDigest()` intentionally never reads `TextObject.text`.
