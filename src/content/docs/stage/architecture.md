---
title: Architecture
description: Complete architecture reference for @holtjs/stage — unified 2D/3D Entity-Component-Script scene graph, WebGPU PBR & physical glass pipeline, glTF 2.0 loader, XPBD soft-rope physics, StageKernel input bus, and SurfaceTree barriers.
---

`@holtjs/stage` (`v0.26.0`) decouples simulation, scene hierarchy, and input routing from the underlying GPU API so identical scenes execute interactively in browsers (`WebGPU` → `WebGL2` → `Canvas2D`) and headlessly in **Bun** and **Node.js** (`wgpu-native` Metal/Vulkan/DX12 FFI, Dawn, and `@napi-rs/canvas`).

## 1. Frame Lifecycle: Deterministic Simulation vs. Presentation

Every tick separates fixed-step simulation from GPU rasterization:

1. **`StageKernel.prestep(dtMs)`** — Polls active `InputProvider`s (hardware pointer/keyboard, virtual joysticks, `createInputTimeline` scripts, or `createInputReplay` logs) and updates `ActionMap` edge states (`isDown`, `justPressed`, `justReleased`).
2. **Simulation & `Entity` Lifecycle (`Scene.update` / `Engine.update`)** — Flushes `Script.onStart()` once, runs `Script.onUpdate(dt)` and `Animator` keyframe evaluation (`STEP`, `LINEAR`, `CUBICSPLINE`), runs `Script.onLateUpdate(dt)` (camera follow, manifold orientation, IK), and propagates dirty-flagged `Transform` world matrices. During `stage.fastForward(ticks)` or `runHeadlessRollouts()`, **only** simulation steps execute with zero GPU overhead.
3. **`StageKernel.update(dtMs)`** — Runs per-frame kernel plugins (`CameraDirector`, `RollbackSession`).
4. **Render Preparation & GPU Pass** — Compiles visible 2D/2.5D batches or 3D `Entity` render nodes into the active backend (`RendererWebGpu`, `RendererGl`, `Renderer2D`, or 4-pass HDR `createWebGpuPbrRenderer`).
5. **`StageKernel.postrender()`** — Dispatches frame-capture, layout QA (`validateStageLayout`), or FFmpeg raw-frame streaming hooks.

---

## 2. Unified 2D + 3D `Entity-Component-Script` Scene Graph (`@holtjs/stage/entity`)

Rather than splitting 2D sprites and 3D models across separate trees, `@holtjs/stage/entity` makes **`Entity`** (paired with an always-present quaternion/Euler **`Transform`**) the single spatial unit of the engine:

- **Hierarchy & Cloning**: `scene.createRootEntity(name)`, `entity.createChild(name)`, slash-delimited `findByPath('Rig/Arm/Hand')`, hierarchical `isActive` / `isActiveInHierarchy` activation, and deep subtree `entity.clone()` (automatically re-binding cloned `Animator` tracks to their cloned child entities).
- **Deterministic `Script` Lifecycle**: Custom behavior classes extend `Script` and hook `onAwake()` (once) → `onEnable()` → `onStart()` (once before first update) → `onUpdate(dt)` → `onLateUpdate(dt)` → `onDisable()` → `onDestroy()`.
- **2D `SpriteRenderer` & 3D `MeshRenderer` in One Scene Graph**:
  - `SpriteRenderer` mounts 2D textured quads and sprite-sheet regions (`setPixelRegion`, bottom-center feet `pivot: [0.5, 0]`, `flipX`/`flipY`, `'y-axis'` cylindrical HD-2D or `'spherical'` camera billboarding) directly alongside 3D `MeshRenderer` and `LineRenderer` entities.
  - Because `SpriteRenderer` participates in the hardware depth and shadow passes (`alphaMode: 'MASK' | 'BLEND'`), 2D pixel-art characters and foliage cast exact pixel-silhouette shadows onto 3D floors and meshes while receiving directional and point lighting (`lit: true`) or crisp unlit rendering (`lit: false`).
- **Singularity-Free Manifold Rigging**: `Transform.orientOnManifold(point, forwardHint, manifold, normalOffset)` projects any entity onto an implicit curved 3D surface (`Sphere`, `Torus`, or custom `ManifoldEvaluator3D`) using a right-handed `det = +1` Darboux frame (`setBasis`), eliminating Euler gimbal lock at poles and inside torus holes.

```ts
import {
  Camera,
  DirectLight,
  MeshRenderer,
  PhysicalMaterial3D,
  Script,
  SpriteRenderer,
  createEngine,
} from '@holtjs/stage/entity';
import { loadGltfIntoScene } from '@holtjs/stage/gltf';
import { createSphereGeometry } from '@holtjs/stage/pbr3d';

class HoverSpin extends Script {
  override onUpdate(dt: number): void {
    this.transform.rotateY(dt * 1.2);
  }
}

const engine = await createEngine({ width: 1280, height: 720, msaaSamples: 4 });
const scene = engine.activeScene;

const cam = scene.createRootEntity('Camera');
cam.transform.setPosition(0, 3.2, 7.8);
cam.addComponent(Camera).lookAtTarget = [0, 1.0, 0];

const sun = scene.createRootEntity('Sun');
sun.transform.setPosition(5, 7, 4).lookAt([0, 0, 0]);
sun.addComponent(DirectLight).castShadow = true;

// 1. Instantiate a Blender .glb hierarchy directly into the Entity tree:
const shrine = await loadGltfIntoScene(scene, './assets/shrine.glb');
shrine.root.addComponent(HoverSpin);

// 2. Place a 2D pixel-art character sprite in the same 3D scene with silhouette shadows:
const hero = scene.createRootEntity('Hero2D');
hero.transform.setPosition(-1.6, 0, 1.5);
const spr = hero.addComponent(SpriteRenderer);
spr.texture = { width: 32, height: 32, data: heroRgba8, filter: 'nearest' };
spr.pivot = [0.5, 0.0];
spr.billboard = 'y-axis';

// 3. Place a 2-pass refractive crystal orb next to them:
const orb = scene.createRootEntity('CrystalOrb');
orb.transform.setPosition(1.6, 0.9, 0.5);
const mr = orb.addComponent(MeshRenderer);
mr.geometry = createSphereGeometry(0.65, 48, 32);
mr.material = new PhysicalMaterial3D({ color: 0x7dd3fc, transmission: 0.92, ior: 1.42, roughness: 0.05 });

engine.update(1 / 60);
const pixels = await engine.renderFrameAsync();
```

---

## 3. Zero-Dependency glTF 2.0 & Binary `.glb` Pipeline (`@holtjs/stage/gltf`)

`@holtjs/stage/gltf` (`14.0 kB` gzip, zero runtime dependencies, zero static `node:*` imports) parses and encodes standard glTF 2.0 assets across browsers, Bun, and Node.js:

- **Containers & Built-In PNG Codec**: Parses binary `.glb` chunks (`parseGlb`), `.gltf` JSON with `data:` base64 URIs, and external `.bin`/texture files (`loadGltfFile`, `loadGltfUrl`, `loadGltfFromBytes`), plus `encodeGlb` and a synchronous pure-TypeScript RFC-2083 PNG encoder/decoder (`encodePngRgba8`, `decodePngRgba8`, with automatic `createImageBitmap` and `@napi-rs/canvas` fallbacks for JPEG/WebP).
- **Blender Principled BSDF & Extension Support**:
  - `pbrMetallicRoughness` (`baseColorTexture`, `metallicRoughnessTexture`), `emissiveTexture`, `alphaMode` (`OPAQUE`, `MASK`, `BLEND`), `doubleSided`, interleaved `byteStride` & `sparse` accessors, `TRIANGLE_STRIP` / `TRIANGLE_FAN` / `LINES`, automatic smooth vertex normal synthesis when `NORMAL` is omitted, and linear `COLOR_0` vertex color baking.
  - Material & scene extensions: `KHR_materials_transmission`, `KHR_materials_ior`, `KHR_materials_volume`, `KHR_materials_clearcoat`, `KHR_materials_emissive_strength`, `KHR_materials_unlit`, `KHR_texture_transform`, `KHR_lights_punctual` (`DirectLight` / `PointLight`), `cameras`, and `Animator` TRS clips (`STEP`, `LINEAR`, `CUBICSPLINE`).

---

## 4. 4-Pass HDR WebGPU PBR, Physical Glass & Headless Native FFI (`@holtjs/stage/pbr3d` & `sdf3d`)

`createWebGpuPbrRenderer` executes an energy-conserving 16-bit linear HDR (`rgba16float` + `4× MSAA` + `depth32float`) pipeline identically on browser `navigator.gpu` and zero-browser `wgpu-native` C-FFI (`bun:ffi` / Node `koffi` / Dawn):

1. **Pass 0 — `1024×1024` Orthographic Directional Shadow Map**: Renders light-space depth with alpha-cutout discard (`MASK` & transparent `BLEND` sprites cast exact silhouette shadows), sampled via 9-tap PCF across opaque meshes, sprites, and the procedural studio floor.
2. **Pass 1 — Studio HDRI Background, Shadowed Floor, Opaque/Cutout PBR & Concave Glass Back-Faces**: Evaluates Cook-Torrance GGX + Clearcoat BRDF across 3 directional lights, 4 attenuated point lights, and a pre-integrated 4-softbox `RoomEnvironment` IBL, storing linear camera distance `distCam` in `opaqueResolveTex.a` (using hardware `min` blending on concave glass back-faces so non-convex manifolds such as crystal tori never self-overlap).
3. **Pass 2 — Snell's Law Physical Glass Front-Faces, Sorted Alpha-Blend & 3D Lines**: Refracts rays (`refract(-V, N, 1 / ior)`) through `opaqueResolveTex` with Beer-Lambert optical volume absorption (`exp(-sigma * pathLength)`), chromatic/roughness 5-tap dispersion, and smooth 8-tap foreground occluder rejection (`rSafeW` preventing foreground objects from bleeding ghost halos into background glass).
4. **Pass 3 — ACES Filmic Tone-Mapping & sRGB Output**: Maps linear HDR to sRGB for zero-copy `<canvas>` presentation or synchronous staging-buffer readback into `ffmpeg` (`renderPbrSceneToMp4` / `engine.renderToMp4`).

For deformable filaments and implicit manifolds, `@holtjs/stage/sdf3d` provides a variational **3D XPBD soft-rope solver** (`createXpbdRopeSolver3D` with asymmetric zero-compression cord compliance, Cosserat bending suppleness, Signorini unilateral SDF contact, Coulomb static/kinetic friction cone, and continuous winch payout) coupled directly to `createBraidedRopeGeometry` and `deformGeometryByRopeContact`.

---

## 5. Unified Input Bus (`StageKernel`) & `SurfaceTree` Barriers

- **Deterministic Input (`@holtjs/stage/kernel`)**: `game.kernel` routes physical devices, virtual touch joysticks, automated scripts (`createInputTimeline().click('hud.craft')`), `RollbackSession` netcode prediction, and recorded logs (`createInputReplay`) through one semantic `ActionMap`.
- **Modal Stacking & Input Barriers (`@holtjs/stage/surfaces`)**: `SurfaceTree` orders UI layers across priority bands (`world` → `hud` → `workspace` → `popover` → `modal` → `system`) so modal dialogs block world input (`surfaces.isWorldBlocked()`), route `Escape` to the topmost active surface, and compute deterministic companion DOM `z-index` values (`computeSurfaceDomZ`).
- **Privacy-Safe Observability (`@holtjs/stage/trace`)**: `buildSceneDigest()` snapshots active bounds, semantic `trackId`s, camera viewports, and renderer counters without scraping user-entered text. See [Debugging & Snapshots](../tracing/) and [Getting Started → Modular Imports](../#modular-imports).
