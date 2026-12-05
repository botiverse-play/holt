---
title: WebGPU, Input & Video
description: WebGPU rendering (@holtjs/stage/webgpu), StageKernel plugins, InputTimeline & RollbackSession (@holtjs/stage/kernel), and Bun / Node.js storyboard editing, 60 FPS FFmpeg video export & batch balance rollouts (@holtjs/stage/headless).
---

`@holtjs/stage` provides dedicated modules for native WebGPU rendering, action-based input plugins, deterministic rollback netcode and time-travel debugging, and headless storyboard editing, 60 FPS `ffmpeg` video export, and zero-rasterization balance sweeps in **Bun** and **Node.js**.

---

## 1. WebGPU Renderer (`@holtjs/stage/webgpu`)

Call `requestWebGpuDevice()` to initialize `navigator.gpu` when supported and fall back cleanly to `AUTO` (WebGL2 → Canvas2D) otherwise:

```ts
import { AUTO, BlendModes, Game, Scene, Scale, WEBGPU } from '@holtjs/stage';
import { requestWebGpuDevice } from '@holtjs/stage/webgpu';

class WebGpuHudScene extends Scene {
  create() {
    // Rounded panel rendered directly in a fragment shader without nine-slice textures
    const card = this.add.panel(48, 48, 360, 128, {
      fillColor: 0x1e293b,
      borderColor: 0xa6e236,
      borderWidth: 2,
      radius: [18, 18, 8, 8],
    });
    card.trackId = 'hud.webgpu.card';
    card.role = 'panel';

    const glow = this.add.rectangle(228, 112, 180, 44, 0x38bdf8, 0.35);
    glow.setBlendMode(BlendModes.ADD);
  }
}

const canvas = document.createElement('canvas');
document.getElementById('app')!.appendChild(canvas);

const gpu = await requestWebGpuDevice(canvas, { powerPreference: 'high-performance' });

new Game({
  type: gpu ? WEBGPU : AUTO,
  canvas,
  gpuDevice: gpu?.device,
  gpuContext: gpu?.context,
  gpuFormat: gpu?.format,
  width: 960,
  height: 540,
  backgroundColor: '#0f172a',
  scale: { mode: Scale.NONE },
  scene: [WebGpuHudScene],
});
```

`RendererWebGpu` supports batched sprites, polygons, shader-rendered rounded and stepped-pixel `PanelObject`s, and `NORMAL`, `ADD`, `MULTIPLY`, and `SCREEN` blend modes.

---

## 2. Plugins, `ActionMap`, `InputTimeline` & `RollbackSession` (`@holtjs/stage/kernel`)

Keyboard/mouse input, virtual joysticks, scripted timelines, and deterministic replays all feed `game.kernel`.

### Writing a `StagePlugin`

```ts
import type { StagePlugin } from '@holtjs/stage/kernel';

const autosavePlugin: StagePlugin = {
  id: 'world.autosave',
  setup(kernel) {
    kernel.actions
      .bind('rotateCCW', ['KeyQ'])
      .bind('rotateCW', ['KeyE'])
      .bind('interact', ['Space', 'KeyF']);
  },
  prestep(_dtMs, kernel) {
    if (kernel.actions.justPressed('interact')) {
      // Handle interaction before Scene.update runs
    }
  },
  update(_dtMs) {},
  postrender() {},
  dispose() {
    // Clean up listeners or timers when removed or when Game destroys
  },
};

game.kernel.use(autosavePlugin);
```

### Automating Input by `trackId` (`createInputTimeline`)

Instead of hardcoding pixel coordinates in automated playtests or recorded trailers, `createInputTimeline()` looks up live node bounds by `trackId`, moves an optional rendered cursor (`showCursor: true`), and dispatches pointer and keyboard events through the input bus:

```ts
import { createInputTimeline, createInputRecorder } from '@holtjs/stage/kernel';

const timeline = createInputTimeline({
  showCursor: true,
});

timeline
  .moveTo({ x: 640, y: 360 }, { atMs: 0, durationMs: 200 })
  .click('craft.axe', { atMs: 500, moveDurationMs: 260 }) // clicks node with trackId === 'craft.axe'
  .pressKey('KeyE', { atMs: 1100, durationMs: 650 })      // holds KeyE for 650 ms ('rotateCW')
  .drag({ from: 'inventory.slot.0', to: { x: 640, y: 360 }, atMs: 2000, durationMs: 350 });

game.kernel.use(timeline);

// Record live player inputs for deterministic replay:
const recorder = createInputRecorder();
game.kernel.use(recorder);
// Later: const entries = recorder.toJSON();
// game.kernel.use(createInputReplay(entries));
```

### Rollback Netcode & Time-Travel Debugging (`RollbackSession`)

`RollbackSession<TInput>` (`RollbackSession.fromSoaWorld` or `createRollbackSession`) maintains a preallocated ring buffer of `windowFrames` binary state snapshots (`default = 120` frames = 2.0 s at 60 Hz) and frame inputs with zero steady-state heap allocations:

- **Prediction & Authoritative Correction (`applyAuthoritativeInput`)** — simulate forward immediately with predicted remote inputs (`session.advance(predicted)`). When an authoritative packet arrives for past frame `f`, `applyAuthoritativeInput(f, actualInput)` returns `{ rolledBack: false, framesResimulated: 0 }` at zero cost if prediction matched (`inputEquals`), or restores snapshot `f` and re-simulates `[f .. currentFrame - 1]` deterministically within the same tick.
- **Interactive Time-Travel Scrubber (`rewindTo`) & State Checksums (`checksumAt`)** — jump backward to any frame in `[session.oldestFrame .. session.currentFrame]` in `< 0.1 ms` to inspect or branch simulation timelines, and compare 32-bit FNV-1a checksums across peers to pinpoint desync frames.

```ts
import { RollbackSession } from '@holtjs/stage/kernel';

interface FrameInput {
  readonly p1MoveX: number;
  readonly p2MoveX: number;
}

const session = RollbackSession.fromSoaWorld<FrameInput>(
  world,
  (_frame, input) => {
    stepCombatSimulation(world, input, 1 / 60);
  },
  {
    windowFrames: 180, // 3.0s rollback & time-travel history @ 60 Hz
    inputEquals: (a, b) => a.p1MoveX === b.p1MoveX && a.p2MoveX === b.p2MoveX,
  },
);

// Local tick loop: advance immediately using predicted remote input
session.advance({ p1MoveX: 1, p2MoveX: 0 });
session.advance({ p1MoveX: 1, p2MoveX: 0 });

// Late authoritative packet arrives for frame 0: restores frame 0 & re-simulates [0..1]
const res = session.applyAuthoritativeInput(0, { p1MoveX: 1, p2MoveX: -1 });
// res -> { rolledBack: true, targetFrame: 0, framesResimulated: 2, checksum: 0x... }

// Time-travel scrubber: rewind live SoaWorld back to frame 0 and branch
const hashAt0 = session.checksumAt(0);
session.rewindTo(0);
console.assert(session.currentChecksum() === hashAt0);
```

---

## 3. Headless WebGPU, Storyboard Editing & Direct FFmpeg Video Export (`@holtjs/stage/headless`)

`createHeadlessStageAsync()` (`openHeadlessStage`) boots any `Scene` in **Bun**, **Node.js**, or **Deno** with no browser:

```ts
import fs from 'node:fs';
import {
  createAudioTimeline,
  createHeadlessStageAsync,
  renderStoryboard,
} from '@holtjs/stage/headless';
import { buildStepWoodFoley, renderFoley } from '@holtjs/stage/audio';

const stage = await createHeadlessStageAsync({
  renderer: 'auto', // 'auto' (WebGPU -> Canvas2D) | 'webgpu' | 'canvas'
  width: 1280,
  height: 720,
  fps: 60,
  backgroundColor: '#131722',
  scene: MyTrailerScene,
});
console.log('Active headless backend:', stage.backend);

// 1. Advance simulation ticks without rasterizing intermediate frames
stage.fastForward(120);

// 2. Capture a single PNG frame (works even without @napi-rs/canvas on pure GPU scenes)
fs.writeFileSync('frame.png', await stage.toPngAsync());

// 3. Mix frame-accurate stereo WAV audio & stream raw RGBA8888 frames directly into ffmpeg
const audio = createAudioTimeline({ sampleRate: 44100 });
audio.addAtFrame(45, 60, renderFoley(buildStepWoodFoley(1), 44100), { pan: -0.35, gain: 0.8 });

await stage.encodeVideo({
  outputPath: 'trailer.mp4',
  frames: 720, // 12.0s @ 60 FPS
  audio,
});

stage.destroy(); // releases both Game and native GPUDevice resources
```

### Runtime & Backend Matrix

`@holtjs/stage` contains zero static runtime-specific imports (`bun:ffi`, `koffi`, `webgpu`, and `@napi-rs/canvas` are probed dynamically at runtime), so the same package bundles cleanly in Vite, browsers, Bun, Node.js, and Deno:

| `stage.backend` | Runtime | Setup | Readback |
|---|---|---|---|
| `'wgpu-bun-ffi'` | **Bun** (`>= 1.2`) | `wgpu-native` (`>= v29.0.1.1`) in `~/.cache/holt-stage/wgpu/lib` or `STAGE_WGPU_LIB` (auto-discovers Linux SwiftShader Vulkan ICD when `/usr/share/vulkan/icd.d` is absent) | Synchronous (`toRgba()`) & Async |
| `'wgpu-node-koffi'` | **Node.js** (`>= 22`) | `pnpm add -D koffi` + `wgpu-native` (`>= v29.0.1.1`) in `~/.cache/holt-stage/wgpu/lib` or `STAGE_WGPU_LIB` | Synchronous (`toRgba()`) & Async |
| `'dawn'` | **Bun** & **Node.js** | `pnpm add -D webgpu` (prebuilt Google Dawn package, no external `.so`/`.dylib`) | Async (`toRgbaAsync()`, `encodeVideo()`) |
| `'navigator'` | **Deno** | Run with `deno run --unstable-webgpu` | Async (`toRgbaAsync()`, `encodeVideo()`) |
| `'canvas2d'` | **Bun** & **Node.js** | `pnpm add -D @napi-rs/canvas` (used automatically when `renderer: 'canvas'` or when `'auto'` finds no GPU driver) | Synchronous (`toRgba()`) & Async |

:::note[FFmpeg Auto-Discovery & Trimmed Binary Fallback]
`stage.encodeVideo()` streams zero-copy `-f rawvideo -pix_fmt rgba` (`libx264` MP4) when full `ffmpeg` is available. On runners where only Playwright's trimmed `ffmpeg` binary is installed (`~/.cache/ms-playwright/ffmpeg-*`), `encodeVideo()` discovers the binary automatically and switches to `-f image2pipe -vcodec mjpeg` + `libvpx-vp9` WebM (`inputFormat: 'auto' | 'rawvideo' | 'mjpeg' | 'png'`), using `@napi-rs/canvas` JPEG encoding when present or a built-in zero-dependency pure-TypeScript baseline JPEG encoder.
:::

:::note[Text & Image Decoding in Headless Scripts]
Pure GPU primitives (`PanelObject`, `ShapeBatch`, `Graphics`, `Rectangle`, and `RawRgbaTextureSource` `{ width, height, data }`) require zero npm packages beyond the WebGPU backend. When your scene uses `TextObject` or decodes `.png`/`.webp` files on the CPU, install `@napi-rs/canvas` — `createHeadlessStageAsync` discovers `createCanvas` and `Path2D` automatically.
:::

---

## 4. Zero-Rasterization Batch Balance Sweeps (`runHeadlessRollouts`)

For automated combat tuning, wave survival curve checks, and AI policy evaluation, `runHeadlessRollouts()` runs `N` seeded `Scene` simulations inside a single **Bun**, **Node.js**, or **Deno** process using `stepSimOnly` (`fastForward`) on a zero-allocation stub canvas — skipping GPU drivers and pixel rasterization completely while computing `min`, `max`, `mean`, `p50`, `p95`, and `sum` distributions across every metric:

```ts
import { runHeadlessRollouts } from '@holtjs/stage/headless';

const report = runHeadlessRollouts({
  runs: 100,
  baseSeed: 1000,
  ticksPerRun: 3600, // up to 60s @ 60 Hz per encounter
  fps: 60,
  createScene: (_runIndex, seed) => new ArenaBalanceScene(seed),
  onTick: (stage) => {
    const sc = stage.scene as ArenaBalanceScene;
    sc.stepBotPolicy();
    return !sc.isFinished; // return false to stop early once won or defeated
  },
  extractMetrics: (scene, clock) => ({
    survived: scene.heroHp > 0 ? 1 : 0,
    hpRemaining: Math.max(0, scene.heroHp),
    clearTimeSec: clock.simTimeMs / 1000,
  }),
});

console.log(`Throughput: ${report.ticksPerSecond} sim ticks/s across ${report.runsCompleted} runs`);
console.log('Win rate:', report.summary.survived.mean);
console.log('Median HP:', report.summary.hpRemaining.p50, 'P95 clear (s):', report.summary.clearTimeSec.p95);
```
