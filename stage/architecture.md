# Architecture

> Complete architecture reference for @holtjs/stage — unified 2D/3D Entity-Component-Script scene graph, O(1) DisorderedArray component pools, 3-mode UICanvas, viewport-singleton TooltipLayer, WebGPU PBR & physical glass pipeline, glTF 2.0 loader, XPBD soft-rope physics, StageKernel input bus, and SurfaceTree barriers.

- Canonical URL: https://holt.js.org/stage/architecture/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/architecture.md

---

`@holtjs/stage` (`v0.89.32`, **38 subpaths**) decouples simulation, scene hierarchy, windowing, and input routing from the underlying GPU and OS APIs so identical 2D, 2.5D, and 3D applications execute interactively in browsers (`createGame` and 3D `Engine.create()` both auto-negotiating **`WebGPU` → hardware `#version 300 es` `WebGL2` (`createWebGl2PbrRenderer` with Dual-Cascade `cascades: 2` directional shadow maps, native `sampler3D` `gl.TEXTURE_3D` trilinear 3D `.cube`/Cinema `LUT` + `SplitToning` + 5-tap `CAS` `Sharpen` + Luma `FXAA`, dual-backend custom `#version 300 es` `ShaderMaterial3D` `vertexGlsl`/`fragmentGlsl` + `FatLineRenderer3D`/`LensFlare3D`/depth-softened `VolumetricSpotCone3D`, sampleable `DEPTH_COMPONENT24` `sceneHdrDepthTex` zero-MRT `GTAO`/`SSAO` + `ContactShadows` + `GodRays` + `SSR` + Bokeh `DoF`, 4-wave Trochoidal Gerstner `WaterRenderer3D` with shoreline surf foam & Beer-Lambert absorption, zero-CPU single-draw `RGBA32F` GPU vertex-pulling `BatchedMesh3D`, 16-target `RGBA32F` GPU `MorphTarget3D` BlendShapes, 4-biome `TerrainRenderer3D` + wind/trampled `FoliageRenderer3D` + toroidal 3D `WeatherRenderer3D`, zero-vertex-uniform `RGBA32F` `texelFetch` `InstancedCrowdRenderer3D` GPU crowd skinning, analytic `RectAreaLight`/`TubeLight`, 3-axis `Triplanar` & anisotropic GGX, lazy linear-HDR `RGBA16F`/`RGBA8` FBO + soft-knee anamorphic `Scene.bloom`, mipmapped `.hdr` `environmentMap` IBL, L2 `ambientSh` GI, exact `SpotLight` cones, `1024×1024` PCF shadows & 2-pass refractive glass) → zero-black-screen `2D Software` (`renderScene3DFallbackRgba`)** with zero-copy 60/120Hz swapchain presentation via `engine.renderToCanvas()`, Jimenez IGN triangular-PDF 8-bit anti-banding dithering, and ES2019 / Chrome 78+ syntax compatibility), natively on desktop/handheld OSes via LÖVE-style subsystem adapters & isomorphic `StageAppHost` (`@holtjs/stage/sdl3` across Web and `Bun`/`Node.js` + `libSDL3` + `wgpu-native`), and headlessly in **Bun** and **Node.js** (`wgpu-native` Metal/Vulkan/DX12 FFI, Dawn, and `@napi-rs/canvas`).

### Clean 3-Tier Boundary: Engine Core vs. Composable Framework Kits vs. Game Logic

To keep the core engine genre-agnostic and `0.0 kB` lean when unused, `@holtjs/stage` enforces a strict 3-tier boundary:

1. **Tier 1 — Engine Core (`./pbr3d`, `./entity`, `./gltf`, `./physics3d` core, `./webgpu`, `./ecs`)**: Pure spatial math, zero-dependency multi-material 3D CSG solid booleans (`csgUnion3D`, `csgSubtract3D`, `csgIntersect3D`), zero-dependency flat-TypedArray 8-bin SAH `MeshBVH3D` (`buildMeshBvh3D`, `raycastMeshBvh3D`, `O(log T)` `30×..3,200×` triangle pruning & `firstHitOnly` occlusion early-out), zero-black-screen Z-buffered 3D software fallback (`renderScene3DFallbackRgba`, `isRgbaFrameBlank3D`), custom WGSL `ShaderMaterial3D` & `PhysicalMaterial3D.shaderHook` surface/vertex injection, WebGPU `@compute` pipelines (`createComputeKernel3D`, `StorageBuffer3D`, zero-copy `gpuInstanceBuffer`/`gpuVertexBuffer`), multi-material sub-meshes (`Geometry3D.groups`, `mergeSubMeshGeometries3D`, `MeshRenderer.materials`, `SkinnedMeshRenderer.materials`), conservative 5-plane solid-box occlusion culling (`OccluderBox3D`, `Occluder3D`, `isSphereOccludedByBox3D`), tangent-space `normalMap` (`bakeNormalMapFromHeight3D`) & `aoMap`, single-bulk-UBO + bounded per-slot `GPUBindGroup` cache + pipeline/Early-Z draw sorting, WebGPU `[0, 1]`-Z 6-plane frustum culling, hardware-instanced `InstancedMesh3D` / `InstancedMeshRenderer`, multi-geometry `BatchedMesh3D` & `mergeStaticMeshes3D` single-draw HLOD batching, Dual-Cascade (`cascades: 2`) 3-axis texel-snapped PCF shadows, 64 dynamic `PointLight` + cone `SpotLight`s + 8 `RectAreaLight`s (`extFrameUbo`) + 3-pass half-res HDR `Bloom`, hardware GPU vertex skinning `SkinnedMeshRenderer` + `Animator` crossfade/masked layers + analytical `solveTwoBoneIk3D` & 19-bone humanoid / 20-bone quadruped retargeting, `PhysicsWorld3D` (`raycast`, `overlapSphere`, multi-plane crease-safe `moveAndSlideCapsule`, `RigidBody3D`, deduplicated `onCollision` impact events, 3×3 `BallSocketJoint3D`), non-destructive `deformGeometryByImpact3D`, and `engine.gc()` VRAM reclamation — zero knowledge of vehicles, oceans, or game genres.
2. **Tier 2 — Composable Framework Kits (`./physics3d` kits, `./pbr3d` & `./entity` terrain/foliage/weather/flare/trail/GI/ocean kits, `./mod3d`, `./agent`, `./world`)**: Thin, tree-shakeable, replaceable building blocks built strictly on Tier 1 public primitives — 4-biome splat-blended `TerrainRenderer3D` (`sculptCircle`, `paintSplatCircle`, crack-free `lodStep` skirts, `raycastTerrain3D` & zero-copy `PhysicsWorld3D` heightfield sync), biome-aware GPU wind-animated & entity-trampled `FoliageRenderer3D` (`createMeshSurfaceSampler3D`, `scatterTerrainFoliage3D`), zero-CPU camera-wrapped toroidal 3D `WeatherRenderer3D` (rain streaks, 6-petal snowflakes & ground/water splash rings), 5-ray aperture-occluded cinematic `LensFlare3D`, Catmull-Rom 3D motion ribbon `TrailRenderer3D`, L2 9-band Spherical Harmonics `LightProbe3D` & spatial 3D trilinear `LightProbeVolume3D` GI (`bakeFromScene` with optional `raycastOcclusion`), depth-refracted 3D Trochoidal Gerstner `WaterRenderer3D` (Beer-Lambert absorption, shoreline surf foam & 1:1 CPU `sampleWave` buoyancy), `CharacterMotor3D`, 11-body / 10-joint humanoid `Ragdoll3D` (`createHumanoidRagdoll3D`), 4-wheel `RaycastVehicle3D` (continuous rigid-body velocity suspension damping, axle sway bars, `rollInfluence` anti-roll, `handbrakeSlipMultiplier` rear drift & `bindImpactDeformation` chassis denting), collision-aware `SpringArmCamera3D`, `evalGerstnerOcean3D` / `updateGerstnerOceanGeometry`, velocity-lookahead `ChunkStreamer3D` (streaming `'active'` ↔ `'hlod'` tiers with live single-chunk `invalidateChunk` / `markPositionDirty` hot-rebuilds), `.dl` `DataSheet`-driven `PrefabRegistry3D` + capability-sandboxed `ModHost3D`, and `@holtjs/stage/agent` (`AgentNpcScript` / `createStageWorldMcpTools` binding `@botiverse/oar` `Session` streams & MCP `HostTool`s to 3D/2.5D character entities).
3. **Tier 3 — Game Business Logic**: Enter/exit state machines, weapon/combat mods, traffic/NPC AI, missions, UI flows, and world streaming policies live 100% in application code.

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
- **Zero-Tree-Walk `ComponentsManager` & `DisorderedArray<T>`**: Active components (`scripts`, `pendingStartScripts`, `cameras`, `directLights`, `pointLights`, `meshRenderers`, `spriteRenderers`, `lineRenderers`, and `uiCanvases`) register and unregister in O(1) swap-with-tail unordered pools (`DisorderedArray<T>`). Mid-iteration deletions adjust the active loop cursor safely without `Array.from` snapshot allocations or recursive per-frame hierarchy walks.
- **2D `SpriteRenderer` (`'simple' | 'sliced' | 'tiled'`), Dynamic Batching & 3D `MeshRenderer` in One Scene Graph**:
  - `SpriteRenderer` mounts 2D textured quads, 9-slice UI panels (`drawMode: 'sliced'`, `sliceBorder`), and repeating grids (`drawMode: 'tiled'`, `tileSize`) with sprite-sheet regions (`setPixelRegion`), bottom-center feet `pivot: [0.5, 0]`, `flipX`/`flipY`, and `'y-axis'` cylindrical HD-2D or `'spherical'` camera billboarding alongside 3D `MeshRenderer` and `LineRenderer` entities.
  - Compatible world/billboard sprites sharing texture and material state (`batchable = true`) are dynamically merged into a single world-space `Mesh3D` draw call by `SpriteBatchPool` (`scene.lastSpriteBatchStats`).
  - Because `SpriteRenderer` participates in the hardware depth and shadow passes (`alphaMode: 'MASK' | 'BLEND'`), 2D pixel-art characters and foliage cast exact pixel-silhouette shadows onto 3D floors and meshes while receiving directional and point lighting (`lit: true`) or crisp unlit rendering (`lit: false`).
- **Zero-DOM 3-Mode `UICanvas` (`'screen-overlay' | 'screen-camera' | 'world-space'`)**:
  - Evaluates declarative `./flex` trees (`flattenFlexTree`) into a dirty-flag cached pure-TypeScript RGBA8 SDF panel & bitmap-glyph texture (`rasterCount` skips unchanged frames):
    1. `'screen-overlay'`: Crisp pixel-locked screen-space HUD composited directly over the framebuffer (`sortOrder`, `hitTest`, `dispatchClick`).
    2. `'screen-camera'`: Camera-frustum-locked plane `planeDistance` ahead of the active `Camera`, participating naturally in 3D depth occlusion.
    3. `'world-space'`: Diegetic 3D world panel/nameplate/healthbar living on an `Entity` transform (`pixelsPerUnit`, optional `'y-axis'` / `'spherical'` billboarding).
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

`@holtjs/stage/gltf` (`17.5 kB` gzip, zero runtime dependencies, zero static `node:*` imports) parses and encodes standard glTF 2.0 assets across browsers, Bun, and Node.js:

- **Containers & Built-In PNG Codec**: Parses binary `.glb` chunks (`parseGlb`), `.gltf` JSON with `data:` base64 URIs, and external `.bin`/texture files (`loadGltfFile`, `loadGltfUrl`, `loadGltfFromBytes`), plus `encodeGlb` and a synchronous pure-TypeScript RFC-2083 PNG encoder/decoder (`encodePngRgba8`, `decodePngRgba8`, with automatic `createImageBitmap` and `@napi-rs/canvas` fallbacks for JPEG/WebP).
- **Blender Principled BSDF, `skins` & Extension Support**:
  - `pbrMetallicRoughness` (`baseColorTexture`, `metallicRoughnessTexture`), `emissiveTexture`, `alphaMode` (`OPAQUE`, `MASK`, `BLEND`), `doubleSided`, interleaved `byteStride` & `sparse` accessors, `TRIANGLE_STRIP` / `TRIANGLE_FAN` / `LINES`, automatic smooth vertex normal synthesis when `NORMAL` is omitted, linear `COLOR_0` vertex color baking, and `skins` (`JOINTS_0`, `WEIGHTS_0`, `inverseBindMatrices` -> `SkinnedMeshRenderer`).
  - Material & scene extensions: `KHR_materials_transmission`, `KHR_materials_ior`, `KHR_materials_volume`, `KHR_materials_clearcoat`, `KHR_materials_emissive_strength`, `KHR_materials_unlit`, `KHR_texture_transform`, `KHR_lights_punctual` (`DirectLight` / `PointLight` / `SpotLight`), `cameras`, and `Animator` TRS clips (`STEP`, `LINEAR`, `CUBICSPLINE`).

---

## 4. Multi-Pass HDR WebGPU PBR, Dual-Cascade CSM, 64 Lights, HDR Bloom & Physical Glass (`@holtjs/stage/pbr3d` & `sdf3d`)

`createWebGpuPbrRenderer` executes an energy-conserving 16-bit linear HDR (`rgba16float` + `4× MSAA` + `depth32float`) pipeline identically on browser `navigator.gpu` and zero-browser `wgpu-native` C-FFI (`bun:ffi` / Node `koffi` / Dawn):

1. **Pass 0A & Pass 0B — Dual-Cascade `1024×1024` Orthographic Directional Shadow Maps (`cascades: 1 | 2`)**: Renders near-field (`Pass 0A` `shadowColorTex`) and optional far-field (`Pass 0B` `shadowColorFarTex`, `cascadeSplitRatio`) light-space depth with 3-axis `(u, v, w)` shadow-texel quantization (`0.0` sub-texel shadow swimming) and smooth cross-cascade 9-tap PCF blending.
2. **Pass 1 — Studio HDRI Background, Shadowed Floor, Opaque/Cutout PBR & Concave Glass Back-Faces**: Evaluates Cook-Torrance GGX + Clearcoat BRDF across 3 directional lights, up to **64 mixed `PointLight` + directional cone `SpotLight`s** (`extFrameUbo`), and a pre-integrated 4-softbox `RoomEnvironment` IBL, storing linear camera distance `distCam` in `opaqueResolveTex.a` (using hardware `min` blending on concave glass back-faces so non-convex manifolds such as crystal tori never self-overlap).
3. **Pass 2 — Snell's Law Physical Glass Front-Faces, Sorted Alpha-Blend & 3D Lines**: Refracts rays (`refract(-V, N, 1 / ior)`) through `opaqueResolveTex` with Beer-Lambert optical volume absorption (`exp(-sigma * pathLength)`), chromatic/roughness 5-tap dispersion, and smooth 8-tap foreground occluder rejection (`rSafeW` preventing foreground objects from bleeding ghost halos into background glass).
4. **Pass 3A–3C (Optional) & Pass 4 — Half-Resolution Soft-Knee HDR `Bloom` & ACES Filmic Tone-Mapping**: When `scene.bloom.enabled` is true, prefilters linear HDR highlights at `width/2 × height/2` (`fsBloomPrefilter`), runs separable horizontal/vertical 9-tap Gaussian blurs (`fsBloomBlur1`, `fsBloomBlur2`), and composites the soft HDR halo prior to ACES / AgX / Khronos Neutral sRGB tone-mapping (`renderPbrSceneToMp4` / `engine.renderToMp4`).
5. **3-Module WGSL Isolation & Parallel `createRenderPipelineAsync` Compilation (`v0.74.2`)**: Splits `stage-pbr-mesh` (lean opaque/cutout/blend/shadow/line shaders with zero post-FX passes, zero glass refraction taps, zero nested loops, zero mutable local stack arrays, and zero constant-trip `SCEV` unroll caps for instant macOS Apple Silicon `MTLCompilerService` compilation), `stage-postfx-main` (fullscreen sky, SSAO/GTAO, DoF, SSR, Bloom & Tone-Mapping), and lazy `stage-pbr-glass` (`fsMeshGlass`, compiled on demand only when `transmission > 0` glass is drawn), pre-warming core pipelines in parallel across driver worker threads via `device.createRenderPipelineAsync`.
6. **Zero-Copy 60/120Hz Swapchain Presentation & Zero-Alloc In-Place Procedural Rebuilds (`v0.75.0`)**: Interactive browser viewports present directly into native `'bgra8unorm'` `GPUCanvasContext` / Metal `IOSurface` swapchains (or directly onto hardware `WebGL2` default framebuffers) via `engine.renderToCanvas(canvasOrContext?)` (`0` `copyTextureToBuffer` / `mapAsync` / `ImageData` / `putImageData` stalls per frame), while animated `Procedural*Renderer3D.rebuild()` updates mutate `Geometry3D` vertex buffers in-place via `geom.version++` (`queue.writeBuffer` reuse with `0` per-frame `GPUBuffer` churn and periodic 128-frame automatic idle VBO GC).
7. **Automatic 3-Tier 3D Engine Backend Negotiation (`WebGPU` → `WebGL2` → `2D Software`, `v0.80.0`–`v0.86.0`)**: `Engine.create()` (`@holtjs/stage/entity`) automatically negotiates Tier-1 hardware `WebGPU` (`createWebGpuPbrRenderer`) → Tier-2 hardware `#version 300 es` `WebGL2` (`createWebGl2PbrRenderer`, featuring a sampleable core ES 3.0 `DEPTH_COMPONENT24` scene depth attachment `sceneHdrDepthTex` driving zero-MRT half-res `GTAO`/`SSAO` with 5-tap depth-aware bilateral upsampling & Jimenez 2016 multi-bounce color-bleeding, screen-space `ContactShadows`, crepuscular volumetric sun `GodRays`, linear-HDR Screen-Space Reflections `SSR` & thin-lens Vogel-disk Bokeh `DoF`; a 4-wave Trochoidal Gerstner `WaterRenderer3D` `waterProg` with `gl.blitFramebuffer` feedback-free seabed depth snapshot, Beer-Lambert absorption & shoreline surf foam; a lazy `1024×1024` `DEPTH_COMPONENT24` 9-tap PCF directional shadow map pass across static `Mesh3D`, hardware-instanced `InstancedMesh3D`, zero-CPU single-draw `RGBA32F` GPU vertex-pulling `BatchedMesh3D`, zero-vertex-uniform `RGBA32F` `texelFetch` `InstancedCrowdRenderer3D`, `MASK` alpha cutouts, 16-target `RGBA32F` GPU-morphed & `48..64`-joint GPU-skinned `SkinnedMesh3D`, GPU wind/trampled `FoliageRenderer3D`, and the `gl_FragDepth` floor grid; 4-biome splat-blended `TerrainRenderer3D` + toroidal 3D `WeatherRenderer3D`; analytic studio `RectAreaLight` & 360° capsule `TubeLight` softboxes; zero-UV-stretch 3-axis `Triplanar` UDN normal mapping (`createTriplanarMaterial3D`) & Burley anisotropic GGX brushed metal; lazy linear-HDR offscreen FBO (`RGBA16F` + automatic `RGBA8` `sqrt`-HDR fallback) with half-res soft-knee Panavision `anamorphic` `Scene.bloom` & cinema composite; trilinear-mipmapped equirectangular `Scene.environmentMap` (`HdrImage3D` & `Texture2DData`) GGX IBL specular/diffuse reflections + `environmentBackground`/`Blur`/`Rotation`/`Intensity` and L2 9-band Spherical Harmonics diffuse GI (`Scene.ambientSh`, `ambientShIntensity`); exact glTF `SpotLight3D` inner/outer penumbra cones (`u_ptLightSpotCone[12]`); two-pass `gl.copyTexSubImage2D` / `hdrGrabBlitProg` + `gl.generateMipmap` + `textureLod` physical Snell glass refraction, Beer-Lambert optical volume absorption, and Cauchy 3-wavelength RGB chromatic dispersion (`PhysicalMaterial3D.dispersion` + `KHR_materials_dispersion`); Cook-Torrance GGX Principled PBR across 4 directional + 12 punctual lights with screen-space `dFdx`/`dFdy` cotangent TBN `normalMap`, `metallicRoughnessMap`, `aoMap`, dual-lobe `clearcoat`, Charlie velvet `sheen`, Airy thin-film `iridescence`, `subsurface` wrap translucency, Three.js-parity spherical studio `PhysicalMaterial3D.matcap`, and per-material `MToon` ramp shading (`PhysicalMaterial3D.toon`, `toonGradientMap`) + zero-duplicate-VBO single-pass `gl.FRONT` inverted-hull ink outlines (`outlineWidth`, `outlineColor`); 4-mode `Scene.fog` (`linear`, `exp`, `exp2`, `height-exp`); Jimenez IGN triangular-PDF 8-bit anti-banding dithering (`evaluateIgnTriangularDither3D`); OpenGL `[-1, +1]` `NO` clip-space depth conversion `z_NO = 2*z_ZO - w`; physical Rayleigh/Mie sky + FBM clouds; 6-plane camera frustum + 5-plane `Occluder3D` culling; Early-Z front-to-back opaque sorting, zero-GC `GlDrawCmd` command pooling & GL VAO/texture/`cullMode` state caching; unlit exact-sRGB `BLEND` `PortraitRigRenderer25D`; ACES/AgX/Neutral/Reinhard tone-mapping; `RenderTarget3D` FBOs; and Frame-0 WebGPU-to-WebGL2 hot-swap) → Tier-3 zero-dependency Z-buffered `2D Software` (`renderScene3DFallbackRgba`), exposing `engine.backend` (`'webgpu' | 'webgl2' | 'software'`), `engine.backendLabel`, and `engine.isWebGl2` with zero application code changes.

For deformable filaments and implicit manifolds, `@holtjs/stage/sdf3d` provides a variational **3D XPBD soft-rope solver** (`createXpbdRopeSolver3D` with asymmetric zero-compression cord compliance, Cosserat bending suppleness, Signorini unilateral SDF contact, Coulomb static/kinetic friction cone, and continuous winch payout) coupled directly to `createBraidedRopeGeometry` and `deformGeometryByRopeContact`.

---

## 5. Unified Input Bus (`StageKernel`), `GamepadPlugin`, `CursorLayer`, `SurfaceTree` & `TooltipLayer`

- **Deterministic Input & Real-Time Active Device Switching (`@holtjs/stage/kernel` + `@holtjs/stage/gamepad`)**:
  - `game.kernel` routes physical keyboards/mice, W3C / `SDL_Gamepad` controllers (`createGamepadPlugin`), touchscreens, automated scripts (`createInputTimeline().click('hud.craft')`), `RollbackSession` netcode prediction, and recorded logs (`createInputReplay`) through one semantic `ActionMap` (`bind`, `isDown`, `justPressed`, `justReleased`, continuous analog `value`, `axis`, unit-clamped 2D `vector`, and device-aware `promptFor`).
  - `kernel.activeInputDevice` seamlessly switches across `'keyboard-mouse'`, `'gamepad'` (`kernel.gamepadProfile` auto-detecting `'xbox' | 'playstation' | 'nintendo' | 'steam-deck' | 'generic'`), and `'touch'` with `mouseSwitchThresholdPx = 6` anti-jitter hysteresis so desk micro-jitter never flickers controller prompts.
  - `@holtjs/stage/gamepad` (`5.1 kB` gz, zero DOM) exposes a hardware-agnostic `GamepadBackend` (`createBrowserGamepadBackend`, `createMockGamepadBackend`, `SDL_Gamepad`-ready) with hotplug, unplug auto-release (`justReleased` + synthetic `pointerup`), circular `applyRadialDeadzone`, analog triggers, `rumble()` with master toggle, HiDPI virtual pointer (`RT`/`LT`/drag/`shiftKey`), and directional-cone `findNextSpatialFocus` D-pad UI navigation.
- **Unified Custom Game Cursor & Focus Ring (`@holtjs/stage/cursor` & `scene.cursor`)**:
  - `CursorLayer` / `mountCursorLayer` (`4.1 kB` gz, zero-DOM `CursorHostBackend`, `SDL_HideCursor`-ready) hides the native OS pointer inside the game canvas, restores it automatically on canvas leave / editable `<input>` focus / `'touch'`, unifies the mouse custom cursor with the gamepad virtual pointer and D-pad focus highlight ring above tooltips and modals (`depth = 1_800_000`) for screenshot and 60 FPS video capture, and renders crisp procedural shapes (`default`, `pointer`, `crosshair`, `grab`, `grabbing`, `not-allowed`, `hidden`) or custom atlas hotspot skins (`defineSkin`, `DisplayObject.setCursor`, `FlexNodeSpec.cursor`).
- **Modal Stacking & Input Barriers (`@holtjs/stage/surfaces`)**: `SurfaceTree` orders UI layers across priority bands (`world` → `hud` → `workspace` → `popover` → `modal` → `confirm` → `cover`) so modal dialogs block world input (`surfaces.isWorldBlocked()`), route `Escape` and Gamepad `B` cancel to the topmost active surface, and compute deterministic companion DOM `z-index` values (`computeSurfaceDomZ`).
- **Viewport-Singleton Engine `TooltipLayer` (`@holtjs/stage/tooltip` & `scene.tooltips`)**:
  - **Base-Node Ergonomics**: Any 2D `DisplayObject` (`obj.setTooltip(...)`), declarative `mountFlexUi` node (`FlexNodeSpec.tooltip`), or 3D `Entity` (`entity.setTooltip(...)`) declares its hover/focus card (`string`, `{ title, text, maxWidth, anchor, makeCustom }`, or dynamic callback) directly on the node without manual z-index or hover-timer management.
  - **Dwell, Stalled-Frame Anti-Flicker & Edge Flipping**: Enforces a deterministic `200 ms` dwell timer (with per-step `maxStepDeltaMs = 50` clamp so single-frame CPU stalls never pop cards open on sweep), `0 ms` instant dismissal on leave/click/deactivation/modal `SurfaceTree` barrier, bottom-right pointer or target-rect anchoring with right/bottom viewport edge flipping (`computeTooltipPlacement`), font-measured mixed CJK & Latin word wrap (`wrapTooltipText`), and unified mouse + gamepad virtual cursor + discrete `setFocusTarget` navigation.
  - **HiDPI (`Camera.configureHiDpi`) Logical Coordinate Normalization**: Automatically divides physical `InputPlugin` canvas coordinates by `camera.dpr`, projects both `scrollFactor = 0` HUD widgets and `scrollFactor = 1` scrolled world targets into logical viewport space (`matrixForScrollFactor(...) / dpr`), and resolves edge-flipping boundaries against `scale.logicalWidth / logicalHeight` alongside `mountFlexUi` click normalization and `buildSceneDigest()` `dpr` auto-inheritance.
- **Privacy-Safe Observability (`@holtjs/stage/trace`)**: `buildSceneDigest()` snapshots active bounds, semantic `trackId`s, open tooltip cards (`role: "tooltip"`, `alt`, and `overlays.tooltipVisible`), button `interactionState` (`normal | hover | pressed | disabled`), camera viewports, and renderer counters without scraping user-entered text. See [Debugging & Snapshots](../tracing/) and [Getting Started → Modular Imports](../#modular-imports).

---

## 6. Structured Game Data (`DataSheet`), Versioned Save Envelopes & Compositional Localization (`@holtjs/stage/save` & `@holtjs/stage/i18n`)

- **One-Pass `DataSheet` Format (`parseDataSheet`, `formatDataSheet`, `formatHexFloat`, `parseHexFloat`)**:
  - Designed for game balance tables, localization files (`.dl`), and debuggable savegames without JSON's lack of comments, mandatory key quotes, decimal float drift, or inability to express graphs.
  - Supports `#` comments, indentation-nested maps, inline `{...}` / `[...]` containers, `---` multi-section record lists, `-` dash lists, triple-quoted `"""..."""` multiline strings, `@b64"..."` binary `Uint8Array` blobs, hex integers (`0xffaa00`), **exact IEEE-754 hexadecimal floating-point literals** (`0x1.921fb54442d18p+1` preserving physics/simulation floats with 0-ULP bit fidelity), and **`&id` / `*id` graph anchor/reference tags** for shared DAG and cyclic object graphs.
- **Versioned Save Envelope, O(Header) Previews, Migrations & Crash-Safe Slots (`defineSaveCodec`, `createSaveSlotStore`)**:
  - Encodes and auto-detects `'datasheet'` (two-section `---` text envelope), `'json'`, and `'binary'` (`STGB` binary frame) saves; authenticates both header `summary` and `payload` with IEEE 802.3 CRC-32; exposes sub-millisecond `codec.inspect()` slot previews (`day`, `level`, `map`) without deserializing heavy world payloads; chains `v1 -> vN` schema migrations; and returns typed `SaveErrorCode` diagnostics (`empty`, `too_large`, `syntax_error`, `not_a_save`, `wrong_game`, `checksum_mismatch`, `newer_version`, `unsupported_version`, `migration_failed`, `validation_failed`).
  - Prevents save invalidation across content patches via 32-bit FNV-1a symbolic hashing (`hashContentId`), multi-hop rename/retire alias tables (`createIdRemapper`, `remapWorldDeltaIds`), `SoaWorld` generational `EntityId` handle remapping (`captureEcsSnapshot`, `restoreEcsSnapshot`), and rolling `.bak.1 .. .bak.N` slot backups (`createSaveSlotStore`).
- **Compositional Clause-Reference Localization & Declarative Data-Table Field Translation (`createI18n`)**:
  - Loads nested, flat, or `.dl` `DataSheet` catalogs (`parseLocaleDataSheet`) with BCP-47 fallback chains; composes dynamic sentences via recursive **`$(clause.key)` / `$(verb.${kind}|cap)`** morpheme cross-references (with cycle guards), **`${var}` / `{var}`** pipe transforms (`cap`, `upper`, `lower`, `num`, `pct`), and nestable CLDR **`{count, plural, ...}` / `{flag, select, ...}`** branches.
  - Parses device-aware **`[action:interact]`**, `[key:Shift]`, `[icon:items/log|Wood]`, `[b]`, and `[color:#hex]` into `RichTextSegment`s (`formatRich`, `drawRichTextLine`) coupled directly to `ActionMap` + `StageKernel` (`bindActionPrompts`) so UI prompts switch between keyboard/mouse and controller glyphs automatically.
  - Synchronizes localized fields across mutable `Record`, `Array` (custom `idField`), and `[id, label][]` tuple tables (`bindTable`), projects zero-mutation localized Proxy views over `Object.freeze`d `defineWorldCatalog` tables (`viewTable`), and runs static CI parity checks (`audit()`).

---

## 7. LÖVE-Style Orthogonal Subsystem Adapters & Isomorphic Web / `SDL3` App Host (`@holtjs/stage/sdl3`)

To run both **60/120Hz games** and **zero-Electron GPUI-grade desktop UI applications** from a single codebase without `window` or `SDL_*` branches, `@holtjs/stage/sdl3` (`11.5 kB` gz, `0.0 kB` root `.` impact) separates host integration into six independently swappable adapters (`StageSubsystemAdapters`):

1. **`window` (`WindowSubsystemAdapter`)**: Logical vs. HiDPI pixel dimensions (`getLogicalSize`, `getPixelSize`, `getPixelDensity`), fullscreen, focus, `SDL_CreatePopupWindow` menus/tooltips, and `NativeWindowSurfaceHandle` extraction (`packWgpuSurfaceDescriptor` packing 64-bit `webgpu.h` `wgpu-native` v29+ `WGPUSurfaceSourceMetalLayer` / `WindowsHWND` / `WaylandSurface` / `XlibWindow` descriptors).
2. **`event` + `ime` (`EventImeSubsystemAdapter`)**: Non-blocking `pollEvents()`, `0%` CPU blocking `waitEvents(timeoutMs)` (`SDL_WaitEventTimeout` / DOM wakeup) + `wake()`, W3C `KeyboardEvent.code` mapping (`translateSdlScancode`), `SDL_EVENT_DROP_FILE` native file drag-and-drop, and **`SDL_SetTextInputArea` CJK IME cursor candidate positioning** (`startTextInput` / `setTextInputArea`, mirrored on the Web via a positioned hidden `<textarea>`).
3. **`gamepad` (`GamepadBackend`)**: Plugs `SDL_Gamepad` axes, 17 standard buttons, and `SDL_RumbleGamepad` directly into `@holtjs/stage/gamepad` (`createGamepadPlugin`).
4. **`cursor` (`DesktopCursorSubsystemAdapter`)**: Extends `@holtjs/stage/cursor`'s `CursorHostBackend` with native OS cursor visibility and resize/text cursor shapes (`ew-resize`, `ns-resize`, `text`, `grab`).
5. **`system` (`SystemSubsystemAdapter`)** & **`audio` (`AudioSubsystemAdapter`)**: System clipboard (`SDL_GetClipboardText` / `navigator.clipboard`), battery/power telemetry (`SDL_GetPowerInfo`), and interleaved `Float32Array` PCM streaming (`SDL_PutAudioStreamData` / WebAudio).

On top of these adapters, `createStageAppHost` exposes **`host.env` (`StagePlatformInfo`)** — normalized `runtime`, `os`, `arch`, `formFactor`, `primaryModifier` (`'meta'` vs `'ctrl'` via `isPrimaryShortcut`), borderless `titlebarSafeInset` (`76 px` left macOS traffic lights / `138 px` right Windows caption buttons), `pixelDensity`, `colorScheme`, and `capabilities` — alongside dual frame scheduling:
- **`presentMode: 'continuous'`**: 60/120Hz continuous game loop.
- **`presentMode: 'on-demand'`**: GPUI desktop UI loop sleeping at **`0%` idle CPU/GPU** inside `event.waitEvents()`, waking immediately to full frame rate on user/window input, `host.requestRedraw()`, active `host.retainAnimation()` leases, or `hasActiveAnimations()` spring predicates, while automatically forwarding 3D pointer events into `Scene.dispatchPointerEvent3D`.
