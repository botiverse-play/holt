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

## 3. Bun & Node.js Headless WebGPU, Storyboard Editing & Direct FFmpeg Export (`@holtjs/stage/headless`)

Acquire an isomorphic Headless WebGPU device via `requestHeadlessWebGpu()` (automatically discovering Bun `bun:ffi` + `libwgpu_native`, Node.js `koffi` + `libwgpu_native`, Google Dawn `'webgpu'`, or `navigator.gpu`, and cleanly returning `null` to fall back to atlas-sliced Canvas2D when no GPU driver is present), compose multi-cut timelines (`fastForward` + `createInputTimeline`), render keyframe storyboards, mix frame-accurate stereo WAV audio, and stream 60 FPS RGBA frames straight into `ffmpeg` via `stage.encodeVideo()`:

```ts
import fs from 'node:fs';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import {
  createAudioTimeline,
  createHeadlessStage,
  renderStoryboard,
  requestHeadlessWebGpu,
} from '@holtjs/stage/headless';
import { buildStepWoodFoley, renderFoley } from '@holtjs/stage/audio';

const gpu = await requestHeadlessWebGpu(); // Bun FFI / Node Koffi wgpu-native / Dawn / null -> Canvas2D

const stage = createHeadlessStage({
  createCanvas,
  Path2D,
  width: 1280,
  height: 720,
  fps: 60,
  backgroundColor: '#131722',
  gpuDevice: gpu?.device,
  gpuFormat: gpu?.format,
  scene: MyTrailerScene,
});

// 1. Advance simulation ticks without rasterizing frames
stage.fastForward(120);

// 2. Render a 3x2 keyframe contact sheet PNG
const board = renderStoryboard(stage, {
  frames: [0, 60, 120, 180, 240, 300],
  columns: 3,
  tileScale: 0.5,
  createCanvas,
});
fs.writeFileSync('storyboard.png', board.png!);

// 3. Mix frame-accurate stereo WAV audio & encode 60 FPS H.264 MP4 directly via raw RGBA pipe
const audio = createAudioTimeline({ sampleRate: 44100 });
audio.addAtFrame(45, 60, renderFoley(buildStepWoodFoley(1), 44100), { pan: -0.35, gain: 0.8 });

await stage.encodeVideo({
  outputPath: 'trailer.mp4',
  frames: 720, // 12.0s @ 60 FPS
  audio,
});

stage.destroy();
gpu?.destroy();
```
