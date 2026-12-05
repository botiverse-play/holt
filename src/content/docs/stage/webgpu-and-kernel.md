---
title: WebGPU, Input & Video
description: WebGPU rendering (@holtjs/stage/webgpu), StageKernel plugins & scripted InputTimeline (@holtjs/stage/kernel), and Bun / Node.js storyboard editing & direct FFmpeg 60 FPS video export (@holtjs/stage/headless).
---

`@holtjs/stage` provides dedicated modules for native WebGPU rendering, action-based input plugins and replay, and headless storyboard editing and direct `ffmpeg` 60 FPS video export in **Bun** and **Node.js**.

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

## 2. Plugins, `ActionMap` & `InputTimeline` (`@holtjs/stage/kernel`)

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
  cursorColor: 0xffe066,
});

timeline
  .moveTo(640, 360, 0, 200)
  .click('craft.axe', 500, { moveDurationMs: 260 }) // clicks node with trackId === 'craft.axe'
  .pressKey('KeyE', 1100, 650)                      // holds KeyE for 650ms ('rotateCW')
  .drag('inventory.slot.0', { x: 640, y: 360 }, 2000, 350);

game.kernel.use(timeline);

// Record live player inputs for deterministic replay:
const recorder = createInputRecorder();
game.kernel.use(recorder);
// Later: const entries = recorder.exportEntries();
// game.kernel.use(createInputReplay(entries));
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
