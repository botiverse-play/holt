---
title: Architecture Deep Dive
description: WebGPU & WebGL2 GPU batching invariants, StageKernel lifecycle, 2.5D projection math, LIFO disposal, and tracing-native observability.
---

Stage (`@holtjs/stage`) is a zero-dependency WebGPU / WebGL2 / Canvas2D 2D & 2.5D engine designed around six first-principles pillars:

1. **Deterministic Clock & Zero-GC Hot Path**: Monotonic `EngineClock` (`frameSeq`, clamped `simTimeMs <= 100 ms`), `Game.stepSimOnly()` fast-forward, zero per-frame closure allocations in rendering/hit loops, and zero GPU pipeline stalls.
2. **Multi-Backend GPU Parity (WebGPU + WebGL2 + Canvas2D + Node Headless)**: One retained display graph renders identically across `RendererWebGpu` (WGSL), `RendererGl` (WebGL2 uber-batcher + instancing + FBOs), `Renderer2D` (Canvas2D), and pure-Node 60 FPS video pipelines (`@napi-rs/canvas`).
3. **Unified `StageKernel` & `InputProvider` Bus**: Hardware pointer/keyboard, automated `InputTimeline` (`trackId` semantic clicks + virtual cursor), and deterministic replay share one `StageKernel` (`setup` / `prestep` / `update` / `postrender` / LIFO `dispose`).
4. **Unified Visual = Input Barrier Tree (`SurfaceTree`)**: A Godot-inspired priority band tree (`SURFACE_BAND`) owns modal/fullscreen barriers, scoped occlusion, cancel/key/focus routing, and strictly monotonic companion DOM `z-index` assignment.
5. **Composable 2.5D Survival Sandbox Primitives**: Pure zero-DOM subpaths for 2D cutout skeletal rigs (`./rig2d`), sparse Dual-Grid chunked tilemaps (`./tilemap`), rotatable oblique 2.5D camera + upright cylindrical billboards (`./projection`), normal-mapped 2D point lighting (`./lighting`), and binary chunk delta saves + offline workstation schedulers (`./world`).
6. **Tracing-First Observability (`buildSceneDigest`)**: Privacy-safe semantic metadata (`trackId`, `role`, `alt`, `surface`), active kernel plugin telemetry (`plugins`), and structured JSON snapshots directly inside the engine core.

---

## 1. Layered Module Map (20 Subpaths)

| Module | Subpath | Responsibility |
|---|---|---|
| `src/types.ts` | `.` | Constants (`AUTO`/`WEBGPU`/`WEBGL`/`CANVAS`/`BlendModes`/`FilterMode`), `EventEmitter`, `Matrix2D`, color math |
| `src/game.ts` | `.` | `Game`, `Scene`, `SceneManager`, `ScaleManager`, `LoaderPlugin`, `GameLoop`, `EngineClock`, `GameObjectFactory` |
| `src/display.ts` | `.` | `DisplayList`, `Image`, `NineSlice`, `TileSprite`, `Rectangle`, `Panel` (GPU SDF), `MsdfIcon`, `Text`, `Graphics`, `Blitter`, `InstancedBatchObject`, `Container` (`zIndex` + clip), `CustomPassObject`; LIFO `onDispose()` |
| `src/renderer-webgpu.ts` | `./webgpu` | Zero-dependency native WebGPU renderer (`RendererWebGpu`, `requestWebGpuDevice`): WGSL quad/poly batcher + WGSL analytical SDF `PanelObject` pipelines across `NORMAL`, `ADD`, `MULTIPLY`, `SCREEN` |
| `src/renderer-gl.ts` | `.` | WebGL2 uber-batcher: 1-sampler zero-branch + 8-unit multi-texture shaders, `drawElementsInstanced`, `StageRenderTarget` FBOs, `restoreState()` isolation |
| `src/renderer-2d.ts` | `.` | Isomorphic Canvas2D fallback renderer (including `Panel`, `InstancedBatch`, `RenderTarget`, `MULTIPLY`/`SCREEN`) |
| `src/kernel.ts` | `./kernel` | `StageKernel` (`game.kernel`), `StagePlugin` lifecycle, `ActionMap`, `InputProvider` bus, `createInputTimeline()`, `createInputRecorder()`, `createInputReplay()` |
| `src/headless.ts` | `./headless` | Pure-Node 60 FPS `createHeadlessStage()`, `fastForward()`, `renderStoryboard()`, and `createAudioTimeline()` stereo PCM16 WAV mixer |
| `src/rig2d.ts` | `./rig2d` | 2D cutout/slot skeletal rig (`defineRig2DSkeleton`, `Rig2DInstance`, `mountRig2D`, `bakeCutoutAtlas`), O(1) slot/skin swap, 2-layer base + bone-masked overlay mixer |
| `src/tilemap.ts` | `./tilemap` | Sparse `ChunkedTilemap`, 16-tile Oskar Stålberg Dual-Grid & 47-tile Blob autotilers, island biome generator, `mountChunkedTilemap` |
| `src/projection.ts` | `./projection` | Rotatable `Camera25D` (`worldToScreen` ↔ `screenToGround`) + `mountStage25D` (3-stage nested ground plane + upright cylindrical depth-sorted billboards) |
| `src/lighting.ts` | `./lighting` | `DayNightCycle`, Sobel 3×3 `bakeNormalMapCanvas`, `Lighting2DSystem` (`MULTIPLY` lightmap FBO + flickering torches), WebGL2 `createNormalLitSpritePass` |
| `src/world.ts` | `./world` | `ItemRegistry`, `InventoryContainer` (freshness spoilage), `RecipeRegistry`, `WorkstationScheduler` (offline catch-up), `HWLD` binary `WorldDeltaSave` |
| `src/sdf-panel.ts`, `src/pixel-aa-batch.ts`, `src/msdf-batch.ts` | `.` | Specialized WebGL2 batchers for analytical SDF rounded/stepped panels, Sharp-Bilinear pixel art, and MTSDF vector icons |
| `src/flex.ts`, `src/tween.ts`, `src/joystick.ts`, `src/surfaces.ts`, `src/trace.ts` | `./flex`, `./tween`, `./joystick`, `./surfaces`, `./trace` | Pure Flexbox/Wrap solvers, deterministic springs/tweens, multi-touch `VirtualJoystick`, `SurfaceTree` barriers, zero-PII `buildSceneDigest()` |
| `src/spatial.ts`, `src/hit.ts`, `src/nav.ts`, `src/particles.ts`, `src/audio.ts`, `src/ecs.ts` | `./spatial`, `./hit`, `./nav`, `./particles`, `./audio`, `./ecs` | CSR `SpatialHashGrid`, swept-circle/arc `hit` + knockback, `FlowFieldGrid` + A*, `ParticlePool` + `JuiceController`, procedural WebAudio foley, `SoaWorld` ECS |

---

## 2. GPU Rendering & State Hygiene Invariants

1. **No `bufferSubData(0)` stalls**: Dynamic vertex buffers orphan via exact-size `gl.bufferData(gl.ARRAY_BUFFER, subarray, gl.STREAM_DRAW)` on WebGL2 and ring-buffered `queue.writeBuffer` uploads on WebGPU.
2. **Active Texture & Unpack State Hygiene**: `RendererGl.bindTextureAt(unit, tex)` always synchronizes `gl.activeTexture(gl.TEXTURE0 + unit)` even on texture cache hits; `TextObject` and `uploadTextureSource()` immediately reset `UNPACK_PREMULTIPLY_ALPHA_WEBGL = false` after premultiplied DOM canvas uploads; `CustomPassObject` invokes `renderer.restoreState()` by default (`UNPACK_PREMULTIPLY_ALPHA_WEBGL = false`, `UNPACK_FLIP_Y_WEBGL = false`, `UNPACK_ALIGNMENT = 4`, `UNPACK_ROW_LENGTH = 0`, and `activeFbo`).
3. **GPU SDF Partition-of-Unity Blending**: Both `SdfPanelBatcher` (GLSL) and `RendererWebGpu` (WGSL) evaluate independent 4-corner rounded-rect SDFs with `fillCov + borderCov === outerCov` premultiplied blending (`pixelStep > 0` switches to crisp stepped-pixel corners).
4. **Shader-Free 2.5D Ground + Upright Billboards (`mountStage25D`)**: Three nested Stage `Container`s (`tiltStage` with `scaleX = zoom, scaleY = zoom * sin(pitch)` → `yawStage` with `rotation = -yaw` → `groundWorld` at `(-focusX, -focusY)`) project chunked tilemaps onto an exact rotatable 2.5D ground plane across WebGPU, WebGL2, Canvas2D, and Node Headless, while sibling `billboardLayer` keeps characters/trees upright and sorted by camera-depth `ry = -dx * sin(yaw) + dy * cos(yaw)`.

---

## 3. Tracing-First Design (`buildSceneDigest`)

`buildSceneDigest(scene, opts)` builds a bounded, PII-free JSON digest suitable for bug reports, automated `InputTimeline` targeting, and live debugging:

- **`clock`**: `{ frameSeq, simTimeMs, lastDeltaMs, wallTimeMs, startedAtMs }` from `EngineClock`.
- **`renderer`**: backend type (`webgpu` | `webgl2` | `webgl` | `canvas2d`), `drawCalls`, `flushes`, `tris`, `culled`, `texBinds`, `sdfPanels`, `msdfIcons`, `pixelAaIcons`.
- **`plugins`**: registered `StageKernel` plugin IDs and per-plugin structural status snapshots.
- **`lifecycle` & `tweens`**: active node/disposer counts, `disposerErrors`, and active tweens/springs.
- **`surfaces`**: live `SurfaceTree` snapshot (`active` stack, `topBarrier`, `worldBlocked`, `domZ` map, sanitized `activeFocus`).
- **`nodes`**: bounded (`maxNodes`, default 120) list of semantic nodes carrying ONLY whitelisted `sanitizeTrackToken()` identifiers (`^[\w:.\-/>]+$`), `role`, explicit `alt`, `surface`, visibility, enabled flag, `zIndex`, `depth`, `alpha`, and rounded screen bounds. Arbitrary `TextObject.text` is never read.
