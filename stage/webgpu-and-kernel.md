# WebGPU, Input & Video Compositing

> WebGPU rendering (@holtjs/stage/webgpu), StageKernel plugins, CameraDirector, InputTimeline & RollbackSession (@holtjs/stage/kernel), and Bun / Node.js transparent alpha overlays, FFmpeg layer compositing & batch balance rollouts (@holtjs/stage/headless).

- Canonical URL: https://holt.js.org/stage/webgpu-and-kernel/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/webgpu-and-kernel.md

---

`@holtjs/stage` provides dedicated modules for native WebGPU rendering, action-based input and virtual camera choreography, deterministic rollback netcode and time-travel debugging, headless 60 FPS transparent Alpha Overlays, declarative multi-layer `ffmpeg` video compositing, and zero-rasterization balance sweeps in **Bun** and **Node.js**.

---

## 1. WebGPU Renderer (`@holtjs/stage/webgpu`)

`await createGame()` probes `navigator.gpu` automatically and falls back cleanly to WebGL2 or Canvas2D when WebGPU is unavailable:

```ts
import { BlendModes, Scene, Scale, createGame } from '@holtjs/stage';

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

await createGame({
  parent: '#app',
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

### Engine Gamepad, Virtual Pointer & Seamless Active-Device Switching (`@holtjs/stage/gamepad`)

`createGamepadPlugin()` bridges standard W3C and `SDL_Gamepad` controllers into `game.kernel.actions`, automatically switching `game.kernel.activeInputDevice` (`'keyboard-mouse' | 'gamepad' | 'touch'`) and controller glyph family (`'xbox' | 'playstation' | 'nintendo' | 'steam-deck'`) with `6 px` anti-jitter mouse hysteresis, radial deadzones, unplug auto-release, dual-motor `rumble()`, HiDPI virtual pointer (`RT`/`LT`/drag/modifiers), and D-pad spatial focus:

```ts
import { createGamepadPlugin } from '@holtjs/stage/gamepad';

const pad = game.kernel.use(
  createGamepadPlugin({
    deadzone: 0.22,
    surfaces,
    focusCandidates: () => (modalOpen ? activeModalButtons : []),
  }),
);

game.kernel.actions
  .bind('moveLeft', ['KeyA', 'ArrowLeft', 'PadLeftStickLeft'])
  .bind('moveRight', ['KeyD', 'ArrowRight', 'PadLeftStickRight'])
  .bind('moveUp', ['KeyW', 'ArrowUp', 'PadLeftStickUp'])
  .bind('moveDown', ['KeyS', 'ArrowDown', 'PadLeftStickDown'])
  .bind('attack', ['Space', 'PadA']);

// Inside Scene.update(): continuous unit-clamped 2D movement + live device-aware button prompts
const move = game.kernel.actions.vector('moveLeft', 'moveRight', 'moveUp', 'moveDown');
const attackHint = game.kernel.actions.promptFor('attack'); // 'Space' | 'A' | 'Cross' | 'B'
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

### Virtual Camera & Spotlight Choreography (`createCameraDirector`)

`createCameraDirector()` registers a `StagePlugin` (`id: 'stage.cameraDirector'`) that resolves live display-object targets by semantic `trackId` or `{ x, y }` world coordinates, driving deterministic camera cuts, eased pans/zooms, smooth target tracking, and screen-space focus spotlights:

```ts
import { createCameraDirector } from '@holtjs/stage/kernel';

const director = createCameraDirector();
game.kernel.use(director);

// 1. Instant cut or eased world-space pan + zoom to a semantic trackId or coordinate:
director.cutTo('actor.scientist', { zoom: 1.25 });
director.panTo('diagram.interferometer', {
  durationMs: 650,
  zoom: 1.5,
  ease: 'inOutCubic',
});

// 2. Smooth exponential target follow (`stopFollow()` releases):
director.follow('actor.photonPulse', { lerp: 0.14 });

// 3. Dim surrounding pixels & frame a live target bounds with a high-contrast border:
director.spotlight('diagram.movingClock', {
  padding: 6,
  dimAlpha: 0.28,
  borderColor: 0xb6ef48,
  borderWidth: 2.5,
});
// Later: director.clearSpotlight();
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

## 3. Motion Overlays, Visual QA Sheets & Layer Compositing (`@holtjs/stage/headless`)

In automated video pipelines, `@holtjs/stage` focuses on **real-time simulation, animated diagrams, GPU SDF panels, and transparent Alpha Overlays**, while delegating external footage demuxing, timeline cuts, voiceover synchronization, and audio sidechain compression to `ffmpeg`:

1. **In-Engine Motion & Transparent Alpha Overlays (`transparent: true` + `alpha: true`)** — boot any `Scene` in **Bun**, **Node.js**, or **Deno** via `createHeadlessStageAsync()`. When `transparent: true` is active (`cameras.main.setBackgroundColor('rgba(0,0,0,0)')`), `RendererWebGpu` automatically un-premultiplies GPU readback (`unpremultiplyRgbaInPlace`) into straight `RGBA8888` so semi-transparent panels and anti-aliased edges composite over external video without dark halos. Passing `alpha: true` to `stage.encodeVideo()` encodes `libvpx-vp9` `yuva420p` (`-auto-alt-ref 0`) for `.webm` or lossless `qtrle` (`argb`) for `.mov`.
2. **Visual QA Contact Sheets (`renderStoryboard`)** — sample arbitrary keyframe indices into a single multi-column PNG grid alongside paired `SceneDigest` telemetry to inspect layout alignment, typography, and spotlight framing before encoding full 60 FPS sequences.
3. **Declarative Multi-Layer & Audio Compositing (`composeVideoLayers`)** — compile external footage cuts (`startSec`, `durationSec`, `zoom`, `cropY`), transparent Stage Alpha Overlays (preserving VP9 `yuva420p` alpha planes via explicit `-c:v libvpx-vp9` input decoding), sample-accurate `adelay` voiceover segments, and `sidechaincompress` BGM ducking into a single-pass `60 FPS` H.264 MP4 or VP9 WebM output.

```ts
import fs from 'node:fs';
import { createCameraDirector } from '@holtjs/stage/kernel';
import {
  composeVideoLayers,
  createHeadlessStageAsync,
  renderStoryboard,
} from '@holtjs/stage/headless';

const director = createCameraDirector();

const stage = await createHeadlessStageAsync({
  renderer: 'auto', // 'auto' (WebGPU -> Canvas2D) | 'webgpu' | 'canvas'
  width: 1280,
  height: 720,
  fps: 60,
  transparent: true, // straight-alpha RGBA8888 readback
  plugins: [director],
  scene: PhysicsOverlayScene,
});

// 1. Render a 2-column visual QA contact sheet across key moments before full encoding
const qaSheet = renderStoryboard(stage, {
  frames: [120, 600, 1200, 2040],
  columns: 2,
  tileScale: 0.5,
});
fs.writeFileSync('overlay-qa.png', qaSheet.png!);

// 2. Encode a 60 FPS transparent Alpha Overlay (`yuva420p` VP9 WebM)
await stage.encodeVideo({
  outputPath: 'overlay.webm',
  frames: 1800, // 30.0s @ 60 FPS
  alpha: true,
});
stage.destroy(); // releases both Game and native GPUDevice resources

// 3. Composite external footage cuts + Stage Alpha Overlay + timed voiceover + ducked BGM
await composeVideoLayers({
  outputPath: 'explainer.mp4',
  width: 1280,
  height: 720,
  fps: 60,
  cuts: [
    { path: 'train-beam.mp4', startSec: 0, durationSec: 10 },
    { path: 'lab-bench.mp4', startSec: 18, durationSec: 12, zoom: 1.28, cropY: 0 },
    { path: 'spacetime-cone.mp4', startSec: 4, durationSec: 8 },
  ],
  overlays: [{ path: 'overlay.webm', startSec: 0 }],
  voiceoverSegments: [
    { path: 'vo-01.mp3', startSec: 0.4, gain: 1.1 },
    { path: 'vo-02.mp3', startSec: 10.4, gain: 1.1 },
    { path: 'vo-03.mp3', startSec: 22.6, gain: 1.1 },
  ],
  bgmPath: 'ambient-pad.wav',
  bgmVolume: 0.2,
  ducking: true, // sidechaincompress ducks BGM automatically under speech
});
```

For standalone in-engine captures without external video cuts, `createAudioTimeline()` mixes procedural `@holtjs/stage/audio` foley/music into frame-accurate stereo WAV and streams directly into `stage.encodeVideo({ outputPath: 'trailer.mp4', frames: 720, audio })`.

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

---

## 5. Isomorphic Web + Native `SDL3 + wgpu-native` App Host (`@holtjs/stage/sdl3`)

`@holtjs/stage/sdl3` (`11.5 kB` gz) unifies browser `<canvas>` apps and zero-Electron native `Bun` (`bun:ffi`) / `Node.js` (`koffi`) + `libSDL3` + `wgpu-native` desktop UI tools and handheld games behind LÖVE-style orthogonal subsystem adapters (`window`, `event` + `ime`, `gamepad`, `cursor`, `system`, `audio`) and `createStageAppHost`:

```ts
import {
  createStageAppHost,
  isPrimaryShortcut,
  packWgpuSurfaceDescriptor,
} from '@holtjs/stage/sdl3';

const host = await createStageAppHost({
  // Auto-selects createWebSubsystems({ canvas }) in browsers or createSdl3Subsystems() on Bun/Node:
  canvas: typeof document !== 'undefined' ? document.querySelector('#app') : null,
  sdl3: { title: 'Holt Studio', width: 1280, height: 800, borderlessTitlebar: true },
  // 'on-demand' sleeps at 0% CPU/GPU when idle; use 'continuous' for 60/120Hz action games:
  presentMode: 'on-demand',
  scene, // automatically forwards 3D pointer events to Scene.dispatchPointerEvent3D!
  hasActiveAnimations: () => uiTweens.stats().active > 0,
  onEvent(ev, h) {
    // Platform-aware Cmd+S (macOS/iOS) vs Ctrl+S (Windows/Linux):
    if (ev.type === 'key-down' && isPrimaryShortcut(ev, 'KeyS', h.env)) {
      saveProject();
    }
    if (ev.type === 'file-drop') {
      importDroppedAsset(ev.files[0].path);
    }
  },
  onUpdate(dtSec) {
    engine.update(dtSec);
  },
  async onRender() {
    await engine.renderFrameAsync();
  },
});

// Safe custom titlebar padding (e.g. { left: 76, right: 0, top: 28 } on borderless macOS):
const { left: safeLeftPx } = host.env.titlebarSafeInset;

// Position OS PinYin/Kana IME candidate popup directly below a GPU SDF text field caret:
host.subsystems.event.startTextInput({ x: safeLeftPx + 240, y: 64, width: 220, height: 24 });

// On native SDL3, pack the OS window handle into a 64-bit wgpu-native v29+ WGPUSurfaceDescriptor:
const nativeHandle = host.subsystems.window.getNativeSurfaceHandle?.();
const packedSurface = nativeHandle ? packWgpuSurfaceDescriptor(nativeHandle) : null;

await host.run();
```
