---
title: WebGPU, StageKernel & 60 FPS Video
description: Native WGSL WebGPU rendering (@holtjs/stage/webgpu), Godot-style StageKernel plugins & semantic InputTimeline (@holtjs/stage/kernel), and zero-browser 60 FPS Node video pipelines (@holtjs/stage/headless).
---

`@holtjs/stage` is designed from first principles around **one retained scene graph and one unified input bus** running across four execution targets:

1. **WebGPU (`@holtjs/stage/webgpu`, `7.4 kB` gz)** — Zero-dependency native WGSL quad/polygon batching and WGSL analytical 4-corner SDF `PanelObject` pipelines.
2. **WebGL2 (`RendererGl`, core)** — 8-unit multi-texture uber-batcher, hardware `InstancedBatchObject` (`drawElementsInstanced`), offscreen `StageRenderTarget` FBOs, Sharp-Bilinear Pixel-AA, MTSDF vector icons, and state-isolated `CustomPassObject`.
3. **Canvas2D (`Renderer2D`, core)** — Isomorphic fallback supporting `PanelObject`, `InstancedBatchObject`, `RenderTarget`, and `MULTIPLY` / `SCREEN` blends.
4. **Pure-Node 60 FPS Headless (`@holtjs/stage/headless`, `38.6 kB` gz)** — Deterministic zero-browser PNG, multi-panel storyboard, and 60 FPS H.264 MP4 + stereo PCM16 WAV rendering via `@napi-rs/canvas` + `ffmpeg` (no Chromium or `Xvfb` required).

---

## 1. Native WebGPU Renderer (`@holtjs/stage/webgpu`)

Use `requestWebGpuDevice()` to probe `navigator.gpu` cleanly and fall back automatically to `AUTO` (WebGL2 → Canvas2D) when WebGPU is unavailable or blocked:

```ts
import { AUTO, BlendModes, Game, Scene, Scale, WEBGPU } from '@holtjs/stage';
import { requestWebGpuDevice } from '@holtjs/stage/webgpu';

class WebGpuHudScene extends Scene {
  create() {
    // Analytical SDF rounded panel rendered natively via WGSL fragment shader (zero texture baking)
    const card = this.add.panel(48, 48, 360, 128, {
      fillColor: 0x1e293b,
      borderColor: 0xa6e236,
      borderWidth: 2,
      radius: [18, 18, 8, 8],
    });
    card.trackId = 'hud.webgpu.card';
    card.role = 'panel';

    // Additive glow sprite / particle pass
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
  webgpu: gpu ?? undefined,
  width: 960,
  height: 540,
  backgroundColor: '#0f172a',
  scale: { mode: Scale.NONE },
  scene: [WebGpuHudScene],
});
```

### WebGPU Architecture Highlights
- **Dual WGSL Pipelines**:
  - **Textured Quad / Polygon Batcher**: Ring-buffered vertex uploads (`queue.writeBuffer`) with per-vertex premultiplied tinting and dynamic `GPUTexture` / `GPUSampler` bind groups.
  - **Analytical WGSL SDF `PanelObject` Pipeline**: Evaluates independent 4-corner Inigo Quilez rounded-rect SDFs (plus `pixelStep > 0` stepped pixel-art corners) with Partition-of-Unity inner border anti-aliasing (`fillCov + borderCov === outerCov`).
- **Blend Parity**: Pre-built pipeline states for `BlendModes.NORMAL`, `BlendModes.ADD`, `BlendModes.MULTIPLY`, and `BlendModes.SCREEN`.
- **Observability**: `buildSceneDigest(scene).renderer.type` reports `'webgpu'` alongside live `drawCalls`, `tris`, and `sdfPanels` counters.

---

## 2. `StageKernel`, `ActionMap` & Semantic `InputTimeline` (`@holtjs/stage/kernel`)

Physical keyboard/mouse, scripted gameplay timelines, deterministic replay, and sandboxed mods all feed the exact same `InputProvider` bus on `game.kernel`.

### Composable `StagePlugin` Contract

Every plugin hooks deterministically into the frame loop and automatically publishes sanitized telemetry under `buildSceneDigest(scene).plugins`:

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
      // Trigger interaction before Scene.update runs
    }
  },
  update(_dtMs) {},
  postrender() {},
  digest() {
    return { status: 'ready' };
  },
  dispose() {
    // Invoked in strict LIFO order when removed or when Game destroys
  },
};

game.kernel.use(autosavePlugin);
```

### Clicking Directly by `trackId` (`createInputTimeline`)

Instead of hardcoding brittle pixel coordinates in automated playtests or trailers, `createInputTimeline()` resolves live screen bounds from `buildSceneDigest(scene)` by `trackId`, glides an optional rendered virtual cursor (`showCursor: true`), emits click ripples, and dispatches real pointer/keyboard events through `InputPlugin`:

```ts
import { createInputTimeline, createInputRecorder, createInputReplay } from '@holtjs/stage/kernel';

// 1. Scripted semantic timeline
const timeline = createInputTimeline({
  showCursor: true,
  cursorColor: 0xffe066,
});

timeline
  .moveTo(640, 360, 0, 200)
  .click('craft.axe', 500, { moveDurationMs: 260 })   // locates node with trackId === 'craft.axe'
  .pressKey('KeyE', 1100, 650)                        // holds KeyE for 650ms (triggers ActionMap 'rotateCW')
  .drag('inventory.slot.0', { x: 640, y: 360 }, 2000, 350);

game.kernel.use(timeline);

// 2. Deterministic frame-accurate input recording & replay
const recorder = createInputRecorder();
game.kernel.use(recorder);
// Later: const entries = recorder.exportEntries();
// game.kernel.use(createInputReplay(entries));
```

---

## 3. Zero-Browser 60 FPS Video & Storyboard Pipeline (`@holtjs/stage/headless`)

Render multi-panel PNG storyboards (ideal for single-image AI agent visual inspection) or full 1080p/720p 60 FPS MP4 trailers with frame-accurate stereo foley audio in pure Node.js (`pnpm add -D @napi-rs/canvas`):

```ts
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { createAudioTimeline, createHeadlessStage, renderStoryboard } from '@holtjs/stage/headless';
import { buildStepWoodFoley, renderFoley } from '@holtjs/stage/audio';

const stage = createHeadlessStage({
  createCanvas,
  Path2D,
  width: 1280,
  height: 720,
  fps: 60,
  backgroundColor: '#131722',
  scene: MyTrailerScene,
});

// 1. Fast-forward simulation ticks without rasterizing pixels
stage.fastForward(120);

// 2. Render a 3x2 keyframe contact sheet PNG + paired SceneDigest[] array
const board = renderStoryboard(stage, {
  frames: [0, 60, 120, 180, 240, 300],
  columns: 3,
  tileScale: 0.5,
  createCanvas,
});
fs.writeFileSync('storyboard.png', board.png!);

// 3. Stream raw 60 FPS RGBA frames directly into ffmpeg with backpressure handling
const ff = spawn('ffmpeg', [
  '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1280x720', '-r', '60', '-i', 'pipe:0',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', 'trailer.mp4',
]);

await stage.recordFrames({
  frames: 720, // 12.0s @ 60 FPS
  onFrame: async ({ rgba }) => {
    if (!ff.stdin.write(rgba)) await new Promise((r) => ff.stdin.once('drain', r));
  },
});
ff.stdin.end();

// 4. Frame-accurate stereo PCM16 WAV soundtrack & foley mixer
const audio = createAudioTimeline({ sampleRate: 44100 });
audio.addAtFrame(45, 60, renderFoley(buildStepWoodFoley(1), 44100), { pan: -0.35, gain: 0.8 });
fs.writeFileSync('soundtrack.wav', audio.toWav(12_000));

stage.destroy();
```
