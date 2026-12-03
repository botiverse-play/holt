---
title: Architecture Deep Dive
description: GPU batching invariants, VBO orphaning, SDF shader math, coordinate contracts, LIFO disposal, and tracing-native observability.
---


Stage2D (`@holtjs/stage2d`) is a zero-dependency WebGL2/Canvas2D 2D engine designed around five first-principles pillars:

1. **Deterministic Clock & Zero-GC Hot Path**: Monotonic `EngineClock` (`frameSeq`, clamped `simTimeMs <= 100 ms`), zero per-frame closure allocations in rendering/hit loops, and zero GPU pipeline stalls.
2. **Unified Coordinates & Multi-DPR Sharpness**: World space, CSS logical screen pixels, and 1×/2×/3× physical device pixels follow one consistent transform contract, with visual `zIndex` order guaranteed to match input routing order.
3. **Retained Scene Tree & LIFO Cascading Disposal**: Every `DisplayObject` and `Container` carries a lazily allocated `onDispose()` stack so tearing down any subtree deterministically releases listeners, textures, tweens, and signals with per-disposer error isolation.
4. **Unified Visual = Input Barrier Tree (`SurfaceTree`)**: A Godot/CommonUI-inspired priority band tree (`SURFACE_BAND`) owns modal/fullscreen barriers, scoped occlusion, cancel/key/focus routing, and strictly monotonic companion DOM `z-index` assignment.
5. **Tracing-First Observability**: Canvas apps lack a native browser DOM tree; Stage2D embeds privacy-safe semantic metadata (`trackId`, `role`, `alt`, `surface`), deterministic frame sequence correlation, and structured `buildSceneDigest()` snapshots directly into the engine core.

---

## 1. Layered Module Map

| Module | Responsibility |
|---|---|
| `src/types.ts` | Constants (`AUTO`/`WEBGL`/`CANVAS`/`BlendModes`/`FilterMode`), allocation-conscious `EventEmitter`, `Matrix2D`, color parsing & ABGR packing |
| `src/game.ts` | `Game`, `Scene`, `SceneManager`, `ScaleManager`, `LoaderPlugin`, `GameLoop`, **`EngineClock`**, `GameObjectFactory`, scene lifecycle & tween stats |
| `src/display.ts` | `DisplayList` and display objects: `Image`, `NineSlice`, `TileSprite`, `Rectangle`, `Panel` (GPU SDF), `MsdfIcon` (GPU MTSDF), `Text`, `Graphics` (cached triangulated mesh), `Blitter`, `Container` (`zIndex` + scissor clip), `CustomPass`; semantic fields & LIFO `onDispose()` |
| `src/renderer-gl.ts` | WebGL2 (with WebGL1 fallback) uber-batcher: 1-sampler zero-branch shader + 8-unit multi-texture shader, static Quad IBO + exact-size `STREAM_DRAW` VBO orphaning, unified GL state cache, frustum/scissor culling, in-place `texSubImage2D`, `webglcontextlost` recovery |
| `src/renderer-2d.ts` | Canvas2D fallback renderer with isomorphic support for all display objects (including `Panel` and `zIndex`) |
| `src/sdf-panel.ts` | Batched GPU SDF rounded/pill/stepped-pixel panel renderer (independent 4-corner radii, Partition-of-Unity inner border blending, zero texture baking) |
| `src/pixel-aa-batch.ts` | Batched GPU Sharp-Bilinear pixel-art anti-aliasing renderer using shared `LINEAR` `WebGLSampler` on WebGL2 (4-tap fallback on WebGL1) |
| `src/msdf-batch.ts` | Batched GPU MTSDF vector icon renderer (RGB multi-channel sharp corners + Alpha true-SDF border stroke, per-vertex `screenPxRange`) |
| `src/texture.ts` | `Texture`, `CanvasTexture` (`{ willReadFrequently: true }`), `TextureSource`, `Frame` UVs, `TextureManager` |
| `src/camera.ts` | 2D camera transform matrix, scroll/zoom/origin/bounds, viewport & background clearing |
| `src/input.ts` | Native `PointerEvent` mouse/pen/multi-touch/wheel/keyboard input with cached `getBoundingClientRect()`, `data-stage2d-keep-focus` editable guard, and zero-allocation `getCoalescedEvents()` sub-sample pool |
| `src/flex.ts` | Pure zero-DOM 1D Flex & Wrap layout solvers (`computeFlexLayout`, `computeWrapLayout`, `resolvePadding`) |
| `src/tween.ts` | Deterministic `EngineClock`-driven `TweenManager`, `Easings`, and sub-stepped damped springs with `owner.onDispose()` cleanup |
| `src/joystick.ts` | Multi-touch finger-isolated (`pointer.id`) `VirtualJoystick` (`fixed`/`floating`/`dynamic`) + pure vector/deadzone/D-pad helpers |
| `src/surfaces.ts` | Pure zero-DOM `SurfaceTree` input barrier, scoped occlusion, cancel/key/focus router, and monotonic DOM `z-index` solver |
| `src/trace.ts` | Privacy-safe structural scene snapshot `buildSceneDigest()` (`clock`, `viewport`, `renderer`, `lifecycle`, `tweens`, `overlays`, `surfaces`, `sandbox`, `nodes`) and `sanitizeTrackToken()` |

---

## 2. GPU Rendering & Performance Invariants

1. **No `bufferSubData(0)` stalls**: Dynamic vertex buffers always orphan via exact-size `gl.bufferData(gl.ARRAY_BUFFER, subarray, gl.STREAM_DRAW)`, paired with a startup-allocated `STATIC_DRAW` Quad IBO.
2. **No 16-sampler branching uber-shader**: Single-texture batches route through a zero-branch 1-sampler program; multi-texture batches cap at `BATCH_MAX_UNITS = 8`.
3. **No Chromium `ReadPixels` GPU stalls**: Every 2D `<canvas>` created for WebGL texture upload (`TextObject`, `CanvasTexture`) requests `{ willReadFrequently: true }`.
4. **Shared GL State Cache**: `RendererGl`, `SdfPanelBatcher`, `PixelAaBatcher`, `MsdfIconBatcher`, and user `CustomPass` renderers coordinate via `bindTextureAt()`, `ensureTexUnitsValid()`, `ensureNormalBlend()`, and `invalidateProgramState()`.
5. **GPU SDF Partition-of-Unity Blending**: `SdfPanelBatcher` evaluates independent 4-corner rounded-rect SDFs (Inigo Quilez formulation) with `fillCov + borderCov === outerCov` premultiplied blending to eliminate seam halos between fill and border. `pixelStep > 0` switches to crisp stepped-pixel corners on the GPU.
6. **Cull Before Upload**: `isOffscreen()` tightens against the active `scissorStack` before emitting vertices or uploading dirty canvases; matching-size texture updates use `gl.texSubImage2D` in place.

---

## 3. Tracing-First Design (`buildSceneDigest`)

`buildSceneDigest(scene, opts)` builds a bounded, PII-free JSON digest suitable for bug reports, rage-click diagnostics, automated E2E gates, and live debugging:

- **`clock`**: `{ frameSeq, simTimeMs, lastDeltaMs, wallTimeMs, startedAtMs }` from `EngineClock`.
- **`renderer`**: backend type (`webgl2` | `webgl` | `canvas2d`), `drawCalls`, `flushes`, `tris`, `culled`, `texBinds`, `sdfPanels`, `msdfIcons`, `pixelAaIcons`.
- **`lifecycle` & `tweens`**: active node/disposer counts, `disposerErrors`, and active tweens/springs to surface memory/listener leaks immediately.
- **`surfaces`**: optional live `SurfaceTree` snapshot (`active` stack, `topBarrier`, `worldBlocked`, `domZ` map, sanitized `activeFocus`) to diagnose blocked clicks, focus loss, or z-index mismatches in one call.
- **`sandbox`**: optional host-supplied isolated sandbox telemetry (frames, long frames, renderer, error/violation counts).
- **`nodes`**: bounded (`maxNodes`, default 120) list of semantic nodes carrying ONLY whitelisted `sanitizeTrackToken()` identifiers (`^[\w:.\-/>]+$`), `role`, explicit `alt`, `surface`, visibility, enabled flag, `zIndex`, `depth`, `alpha`, and rounded screen bounds. Arbitrary `TextObject.text` is never read.

---

## 4. Cascading Lifecycle (`onDispose`)

Calling `container.destroy(true)` executes in strict LIFO order:

1. Recursively destroy children in reverse order (`list.length - 1` down to `0`).
2. Run own `onDispose()` callbacks in reverse registration order, each wrapped in `try/catch` (errors increment `scene.lifecycle.disposerErrors` without aborting sibling cleanup).
3. Emit `'destroy'`, clear listeners, and detach from the display list.
