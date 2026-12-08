---
title: "@holtjs/stage — Getting Started"
description: Open-source 2D, 2.5D & 3D TypeScript game and motion-compositing engine for browsers (WebGPU, WebGL2, Canvas2D), Bun, and Node.js with PBR & glTF 2.0, transparent alpha overlays, and 60 FPS FFmpeg compositing.
---

`@holtjs/stage` (`v0.57.0`, **38 subpaths**) is an open-source 2D, 2.5D, and 3D WebGPU PBR / SDF game, GPUI desktop UI, and motion-compositing engine written in TypeScript with zero runtime dependencies. It runs the same scene graph interactively in browsers (`createGame` auto-negotiating WebGPU, WebGL2, and Canvas2D, plus `createEngine` with automatic zero-black-screen Z-buffered CPU/Canvas2D 3D software fallback when WebGPU is unavailable or blocked), natively on desktop & handheld OSes via LÖVE-style subsystem adapters & isomorphic `StageAppHost` (`@holtjs/stage/sdl3` across Web and `Bun`/`Node.js` + `libSDL3` + `wgpu-native` with `host.env` platform introspection, `'continuous'` 120Hz game loops & `'on-demand'` `0%` idle GPUI desktop UI sleep, `SDL_SetTextInputArea` CJK IME, native file drop & `packWgpuSurfaceDescriptor`), and headlessly in **Bun**, **Node.js**, and **Deno** (`createHeadlessStageAsync` and `createEngine` across native `wgpu-native` Metal/Vulkan/DX12 WebGPU, Dawn, and atlas-sliced Canvas2D), covering unified `Entity-Component-Script` O(1) `DisorderedArray` component pools, constrained multi-bone skeletal Look-At & Aim-Twist tracking (`LookAtIk3D`, `evaluateConstrainedLookAtQuat3D`), procedural 1-VBO 2-material 3D sanctuary & ruin environment props (`ProceduralPropRenderer3D`, `createProceduralPropGeometry3D`), zero-extra-pass 2-tap trilinear 3D Color-Grading `.cube` LUTs & cinema presets (`parseCubeLut3D`, `encodeCubeLut3D`, `createCinemaLut3D`, `Scene.postProcessing.colorGrading.lut`), zero-drift uneven-terrain & staircase two-bone foot/pelvis ground-snap IK (`FootGroundIk3D`, `evaluateFootGroundIk3D`, `computeFootSlopeAlignmentQuat3D`), procedural 1-VBO 2-material 3D geological rock, stratified cliff, slate, hexagonal columnar basalt & radiating crystal cluster kit (`ProceduralRockRenderer3D`, `createProceduralRockGeometry3D`), zero-extra-pass log-luminance camera eye-adaptation `AutoExposure` (`Scene.postProcessing.autoExposure`, `evaluateSceneMeteredLuminance3D`, `stepAutoExposureEv3D`), Newtonian 3D skeletal hit-reaction & off-center `(r × F)` recoil twist pose blending (`HitReaction3D`, `computeHitImpulseTorqueAxis3D`), procedural 1-VBO 3-material modular building, vaulted archway, colonnade & staircase kit (`ModularBuildingRenderer3D`, `createModularBuildingGeometry3D`, `createStaircaseGeometry3D`), zero-extra-pass anamorphic cinema streak & 21-bit tinted HDR `Bloom` (`Scene.bloom.anamorphic`, `Scene.bloom.tint`), zero-MRT Halton `(2, 3)` subpixel Temporal Anti-Aliasing (`Scene.postProcessing.taa` with `YCoCg` 3×3 neighborhood variance clamping, 5-tap closest-depth velocity dilation, 5-tap Catmull-Rom bicubic history reprojection & unsharpened-history CAS), deterministic Golden-Angle (`137.5°`) 1-VBO multi-material 3D botanical tree & deadwood generator (`ProceduralTreeRenderer3D`, `createProceduralTreeGeometry3D`, `createTreeCanopyWindHook3D`), zero-DOM 3D spatial world-to-viewport HUD, nameplate & offscreen compass waypoint projector (`SpatialHudAnchor3D`, `computeSpatialHudAnchor3D`, `Scene.evaluateSpatialHudAnchors3D`), zero-dependency `VRMSpringBone`-class 3D secondary hair, ear, tail & cape bone chain physics (`SpringBone3D`), procedural 2D-profile spline sweep & multi-material 3D road/viaduct/wall builder (`SplineTrackRenderer3D`, `createProfileSweepGeometry3D`, `createRoadTrackGeometry3D`), Three.js `r17x`-parity `AgX` & Khronos PBR `Neutral` filmic tone-mapping (`Scene.postProcessing.toneMapping`), zero-dependency volume-conserving 3D Voronoi convex mesh destruction (`fractureGeometry3D`, `DestructibleMesh3D`, `spawnVoronoiDebris3D`), zero-WASM Dual Surface-Net 3D iso-surface & Wyvill metaball polygonization (`MarchingCubesRenderer3D`, `extractIsoSurfaceGeometry3D`, `createMetaballGeometry3D`), zero-MRT depth-reprojected screen-space camera `MotionBlur` (`Scene.postProcessing.motionBlur`), zero-dependency Garland-Heckbert QEM 3D mesh simplification & 4-tier distance-hysteresis Auto-LOD (`simplifyGeometry3D`, `generateAutoLodChain3D`, `LODGroup.buildAutoLod`), zero-UV-stretch 3-axis Triplanar world/local PBR + UDN normal mapping (`createTriplanarMaterial3D`, `PhysicalMaterial3D.triplanar`), single-draw hardware-instanced 3D sprite & distant impostor billboards (`BillboardBatchRenderer3D`), zero-WASM compliant XPBD 3D cloth/flag/cape simulation (`ClothRenderer3D`, `createClothSimulation3D`), Three.js `GTAOPass`-parity horizon-based `GTAO` with Jimenez 2016 multi-bounce albedo color bleeding (`ssao.mode = 'gtao'`), Fresnel/floor-feathered `VolumetricSpotCone3D` Tyndall beams & 360° analytic capsule `TubeLight`s, zero-dependency multi-material 3D CSG solid booleans (`csgUnion3D`, `csgSubtract3D`, `csgIntersect3D` preserving `Geometry3D.groups` `cutMaterialIndex`), Three.js `Line2`-parity screen-space anti-aliased & dashed `FatLineRenderer3D`, zero-extra-pass cinema `chromaticAberration` / `splitToning` / `filmGrain`, zero-dependency flat-TypedArray 8-bin SAH `MeshBVH3D` (`buildMeshBvh3D`, `raycastMeshBvh3D`, `30×..3,200×` triangle pruning & `firstHitOnly` occlusion early-out), zero-CPU camera-wrapped toroidal 3D `WeatherRenderer3D` (rain streaks, 6-petal snowflakes & ground/water splash rings in 1 draw), 5-ray aperture-occluded cinematic `LensFlare3D`, biome-aware GPU wind-animated & entity-trampled `FoliageRenderer3D` (`createMeshSurfaceSampler3D`, `scatterTerrainFoliage3D`), Catmull-Rom 3D motion ribbon `TrailRenderer3D`, L2 9-band Spherical Harmonics `LightProbe3D` & spatial 3D trilinear `LightProbeVolume3D` GI (`bakeFromScene` with optional `raycastOcclusion`), 4-biome splat-blended 3D heightfield terrains (`TerrainRenderer3D`, live `sculptCircle` & `paintSplatCircle`, crack-free `lodStep` skirts, `O(rows + cols)` 2D Grid-DDA `raycastTerrain3D` & zero-copy `PhysicsWorld3D` heightfield sharing), multi-material sub-meshes (`Geometry3D.groups`, `mergeSubMeshGeometries3D`, `MeshRenderer.materials` & `SkinnedMeshRenderer.materials` drawing `[start, count, materialIndex]` from 1 shared VBO/IBO with `materialIndex` raycasting) + conservative 5-plane solid-box `Occluder3D` culling (`isSphereOccludedByBox3D`), depth-refracted 3D Trochoidal Gerstner ocean/lagoon water (`WaterRenderer3D`, Beer-Lambert optical absorption, shoreline depth-intersection surf foam, CSM directional shadows & 1:1 CPU `sampleWave` buoyancy), hardware GPU vertex skinning & Morph-before-Skin storage for hero characters (`SkinnedMesh3D`, `SkinnedMeshRenderer.gpuSkinning = true`, `vsSkinnedPbr` / `vsSkinnedShadow`, `0` CPU per-vertex loops & `0` per-frame VBO re-uploads), exact per-entity & per-instance screen-space silhouette selection `Outline3D` (visible rings + behind-wall X-ray silhouettes across `MeshRenderer`, `SkinnedMeshRenderer`, `InstancedMeshRenderer` & single `[firstIndex, indexCount]` slices of `BatchedMeshRenderer3D` + stylized depth-discontinuity ink contours via `Scene.postProcessing.outline`), physical Rayleigh + Cornette-Shanks/Henyey-Greenstein Mie atmospheric sky (`Scene.sky.mode = 'physical'`) & dual-layer procedural volumetric FBM cumulus cloud dome (`Scene.sky.clouds`, `computeAtmosphericSkyColor3D`), zero-Entity per-instance 3D raycasting (`raycastInstancedMesh3D`, `raycastBatchedMesh3D`, `Scene.raycast3D()` returning exact `instanceId` & `geometryId`), live 360° `ReflectionProbe3D` (`bakeAsync` 6-face cubemap -> 5-mip `HdrImage3D` + WGSL indoor AABB Parallax-Corrected Box Projection), zero-stride-bloat `PhysicalMaterial3D` subsurface wrap/back-scattering (`subsurface`, `subsurfaceColor`, `subsurfacePower`) + lossless glTF 2.0 `KHR_materials_specular` round-trip, VRM/Tripo/Unreal/Rigify humanoid + chibi leg-length retargeting + 20-bone quadruped companion rigs (`QUADRUPED_BONES_3D`, `detectQuadrupedBoneMap`, `retargetQuadrupedClip`, `normalizeCharacterEntity3D`), live AI agent NPC runtime binding (`@holtjs/stage/agent` structurally compatible 1:1 with `@botiverse/oar` `Session`, streaming `text_delta` speech bubbles & `./subtitles`, procedural lip-sync, `CameraDirector3D` dialog framing, `createStageWorldMcpTools` `HostTool[]` & browser↔host JSON wire bridge), heterogeneous multi-geometry single-draw GPU `BatchedMesh3D` & `BatchedMeshRenderer3D` (`1,000+` dynamic open-world props across distinct geometries in `1` `drawIndexed` call via `(instanceId << 18) | poolVertexIdx` WGSL vertex pulling with `0` VBOs bound & `0` CPU vertex re-baking), Three.js-parity studio `RectAreaLight3D` / `RectAreaLight` + `RectAreaLightHelper3D` (`computeRectAreaLight3D`), zero-extra-MRT Screen-Space Contact Shadows (`Scene.shadows.contactShadows`) & Crepuscular Volumetric Sun God-Rays (`Scene.postProcessing.godRays`, `computeSunScreenProjection3D`), GPU-driven animated skeletal crowd instancing (`InstancedCrowdRenderer3D` / `bakeSkinnedCrowdFromEntity3D` — `1,000+` independently phased skeletal characters in `1` `drawIndexedIndirect` call with `0` CPU bone loops), zero-extra-MRT linear-HDR Screen-Space Reflections (`Scene.postProcessing.ssr`), physical atmospheric height-fog (`Scene.fog`, `computeAtmosphericFogFactor3D`), Three.js-parity interactive 3D `TransformControls3D` (`translate | rotate | scale` gizmos with snapping & rotated-parent compensation), glTF 2.0 `EXT_mesh_gpu_instancing` direct hardware `InstancedMeshRenderer` loading & 16-bit `.glb` encoding (`0` per-instance child `Entity` allocations + exact isotropic `KHR_mesh_quantization` TRS folding), physical thin-lens linear-HDR Vogel-disk Bokeh Depth-of-Field (`Scene.postProcessing.dof`, `computeThinLensCoc3D`, zero-extra-MRT `opaqueResolveTex.a` depth gather), zero-DOM 3D extruded & 45°-beveled geometric typography (`createText3DGeometry`) + analytical Vector-SDF `TextRenderer3D` (`'sdf' | 'extruded'`), GPU-driven `drawIndexedIndirect` + WGSL `@compute` 6-plane frustum & distance instance compaction (`createGpuIndirectCuller3D` — `10,000+` instances culled on GPU with `0` CPU instance loops & `0` GPU->CPU readbacks), Principled PBR `anisotropy` / `sheen` / `iridescence` (+ glTF `KHR_materials_anisotropy` / `sheen` / `iridescence` round-trip), live 3D visual debug & gizmo helpers (`AxesHelper3D`, `GridHelper3D`, `BoxHelper3D`, `SkeletonHelper3D`, `CameraHelper3D`, `SpotLightHelper3D`, `DirectionalLightHelper3D`, `NavMeshHelper3D`), 6-plane frustum punctual light culling (`computeSpotLightBoundingSphere3D`, `culledPunctualLights` for 256+ open-world lights), Three.js-parity `PlanarReflector3D` mirrors & wet floors (`computeReflectionCamera3D` + exact algebraic inverse-ACES 1:1 HDR reflection), zero-WASM 3D multi-floor `NavMesh3D` (`bakeNavMeshFromScene3D`, Simple Stupid Funnel `findPath` & `NavAgent3D`), 3D binaural spatial audio (`AudioListener3D`, `AudioSource3D`, `Scene.mixSpatialAudio3D` with Woodworth ITD/ILD, radial velocity Doppler & raycast wall-occlusion LPF), `PerspectiveCamera3D` & `OrthographicCamera3D` (`Camera.projectionMode = 'perspective' | 'orthographic'`, `orthoSize`), zero-copy offscreen `RenderTarget3D` (`engine.renderToTarget`), composable WGSL post-processing (`SSAO`, `ColorGrading`, `Vignette`, `FXAA`, `createPostProcessPass3D`), Radiance `.hdr` (`RGBE`) 5-mip GGX IBL (`parseHdrRgbe`), zero-GC SoA hardware-instanced `ParticleSystem3D` (with `tilesX`/`tilesY` flipbook sub-UV sprite sheets) & 6-plane OBB `DecalProjector3D`, Three.js-parity procedural geometries & arc-length 3D curves, `±8%` hysteresis `LODGroup`, glTF `BlendShape` morph targets & `KHR_mesh_quantization` 50% vertex compression, public `Scene` extension hooks, exact 3D `Raycaster3D`/`pick3D` + `Script.onPointer*` bubbling, damped `OrbitControls3D` & engine-level cinematic `CameraDirector3D` (Over-The-Shoulder dialogue rigs, Catmull-Rom spline dollies, trauma shake, `2.39:1` letterbox, smooth gameplay handoff), composable `.dl` `DataSheet` branching dialogue, `QuestJournal` & deterministic world-checkpoint rollback (`@holtjs/stage/story`), dynamically batched 2D `SpriteRenderer` (`simple`, `sliced`, `tiled`), zero-DOM 3-mode `UICanvas` (`screen-overlay`, `screen-camera`, `world-space`), 3D `MeshRenderer` + custom WGSL `ShaderMaterial3D` & `PhysicalMaterial3D.shaderHook` + WebGPU `@compute` (`createComputeKernel3D`, `StorageBuffer3D`, zero-copy `gpuInstanceBuffer`/`gpuVertexBuffer`) + tangent-space `normalMap` (`bakeNormalMapFromHeight3D`) & `aoMap` + hardware `InstancedMeshRenderer` + `mergeStaticMeshes3D` HLOD + Dual-Cascade (`cascades: 2`) texel-snapped PCF shadows + 64 `PointLight`/`SpotLight`s + half-res HDR `Bloom` + glTF 2.0 `.glb` `skins` skeletal skinning (`Animator` crossfade, bone-masked layers, analytical `solveTwoBoneIk3D` & 19-bone humanoid retargeting) (`@holtjs/stage/entity`, `@holtjs/stage/gltf`, `@holtjs/stage/pbr3d`), 3D `PhysicsWorld3D` (`box` OBB, `sphere`, `capsule`, `heightfield`, `raycast`, `moveAndSlideCapsule`, `RigidBody3D`, `onCollision`, `BallSocketJoint3D`) + composable `CharacterMotor3D`, 11-body `Ragdoll3D`, 4-wheel `RaycastVehicle3D` (`bindImpactDeformation` chassis denting) & collision-aware `SpringArmCamera3D` (`@holtjs/stage/physics3d`), `.dl` `DataSheet` 3D prefabs, `ProximityPrompt`, `Seat` occupancy, zero-reset hot-reload, velocity-lookahead `ChunkStreamer3D` (live `invalidateChunk` / `markPositionDirty`) & capability-sandboxed `ModHost3D` (`@holtjs/stage/mod3d`), engine-level W3C / `SDL_Gamepad`-ready controller input, rumble, HiDPI virtual pointer & D-pad spatial focus (`@holtjs/stage/gamepad`), real-time multi-device active input switching (`StageKernel.activeInputDevice` across `keyboard-mouse` ↔ `gamepad` `xbox/playstation/nintendo/steam-deck` ↔ `touch`), unified custom game cursor & mouse/gamepad hover focus-ring layer (`@holtjs/stage/cursor`), declarative `hover / pressed / disabled` button states (`@holtjs/stage/interaction`), structured `DataSheet` game data & versioned CRC-32 savegame envelopes with O(header) slot previews, `v1->vN` migrations, content ID alias remapping & rolling `.bak` crash recovery (`@holtjs/stage/save`), compositional `$(clause)` localization, CLDR `plural`/`select`, device-aware `[action:...]` rich prompts & declarative data-table field translation (`@holtjs/stage/i18n`), viewport-singleton `TooltipLayer` hover/focus cards (`@holtjs/stage/tooltip`), 3D XPBD soft-rope physics (`@holtjs/stage/sdf3d`), multi-page sprite atlases, immediate-mode `DrawStream` batching, skeletal animation, deterministic generator coroutines (`scene.script(function*)`), sub-millisecond `'HSOA'` binary ECS state snapshots & `RollbackSession` prediction/time-travel debugging, single-process `runHeadlessRollouts` balance sweeps, velocity-driven `LocomotionFeel` squash/stretch, seamless neighbor-apron chunked tilemaps, rotatable 2.5D projection, dynamic lighting, responsive `Scale.RESIZE` / `Scale.FIT` viewports, nested Flexbox UI flattening (`mountFlexUi`), `CameraDirector` focus & spotlight choreography, single-source `<Display | spoken>` & `@{word}` semantic anchors + single-row cinema subtitles (`@holtjs/stage/subtitles`), automated B-roll cut/flash scanning & pre-encode layout safe-zone validation (`auditVideoCuts`, `validateStageLayout`), straight-alpha transparent overlay export (`alpha: true`), and declarative 60 FPS `ffmpeg` layer compositing with timeline-preserving `xfade` transitions (`composeVideoLayers`).

:::tip[Core Modules & Guides]
- **[3D PBR, glTF, Physics & Mod-Kernel →](./3d-and-gltf/)** — 3-tier Engine Core vs. Composable Framework Kits boundary, unified 2D/3D `Entity-Component-Script` hierarchy, Dual-Cascade `cascades: 2` shadows, 64 `PointLight`/`SpotLight`s + HDR `Bloom`, `InstancedMeshRenderer` + live-invalidatable `ChunkStreamer3D` HLOD, `.glb` `skins` + `Animator` crossfade/masked layers + `solveTwoBoneIk3D` + 11-body `Ragdoll3D`, `PhysicsWorld3D` + 4-wheel `RaycastVehicle3D` (`bindImpactDeformation`), and `.dl` 3D Prefabs & `ModHost3D`.
- **[2D & 2.5D Rigs, Projection & Lighting →](./rigs-projection-lighting/)** — Cutout skeletal rigs, Z-holdout equipment layering, rotatable 2.5D camera & sun shadows, and normal-mapped day/night lighting.
- **[Tilemaps, Inventories & World →](./tilemaps-and-world/)** — Streaming `ChunkedTilemap`, 16-tile Dual-Grid & 47-tile Blob autotiling, workstation crafting queues, zero-reset `WorldCatalog` hot-reload, and `HWLD` world deltas.
- **[Saves, DataSheets & I18n →](./save-and-i18n/)** — `.dl` `DataSheet` game data, versioned CRC-32 savegame codecs with `v1->vN` migrations & rolling `.bak` slots, and compositional `$(clause)` localization with `[action:...]` device prompts.
- **[Game Systems & ECS →](./game-primitives/)** — TypedArray ECS with `'HSOA'` binary snapshots, spatial hashing, flow-field pathfinding, swept hit tests, particles, `LocomotionFeel`, and synthesized audio.
- **[WebGPU, Input & Video →](./webgpu-and-kernel/)** — WebGPU setup, plugins, `GamepadPlugin`, `CameraDirector`, `RollbackSession`, scripted input timelines, transparent Alpha Overlays, and `composeVideoLayers` FFmpeg compositing.
- **[Guide: Building a 2.5D Survival Game →](./survival-sandbox/)** & **[Video Production SOP →](./video-workflow/)** — End-to-end architecture recipes and playable **[Showcase & Examples →](./examples/)**.
:::

## Installation

```bash
pnpm add @holtjs/stage
# or: npm install @holtjs/stage
# or: bun add @holtjs/stage
```

## Quick Start

`await createGame()` mounts `<canvas>` into `parent` and negotiates `WebGPU → WebGL2 → Canvas2D` automatically with zero manual GPU setup:

```ts
import {
  Scene,
  Scale,
  computeFlexLayout,
  createGame,
} from '@holtjs/stage';

class DemoScene extends Scene {
  create() {
    const layout = computeFlexLayout(
      { dir: 'row', w: 480, h: 120, gap: 12, padding: 16, align: 'center' },
      [
        { w: 140, h: 80 },
        { w: 0, h: 80, grow: 1 },
      ],
    );

    const card = this.add.panel(layout.rects[0].x, layout.rects[0].y, layout.rects[0].w, layout.rects[0].h, {
      fillColor: 0xfff8e7,
      borderColor: 0x2c241d,
      borderWidth: 2,
      radius: 14,
    });

    this.tweens.spring({
      from: card.y + 14,
      to: card.y,
      stiffness: 240,
      damping: 18,
      owner: card,
      onUpdate: (y) => { card.y = y; },
    });
  }
}

await createGame({
  parent: '#app',
  width: 640,
  height: 360,
  backgroundColor: '#236e9c',
  scale: { mode: Scale.NONE },
  scene: [DemoScene],
});
```

## Multi-Page Texture Atlases & Immediate-Mode `DrawStream`

When sprite frames grow past a single `4096 × 4096` GPU texture, pass an array of page images to `textures.addAtlas(key, [page0, page1, ...], atlasJson)` (frames on page 0 omit `page` or set `"page": 0`; subsequent pages carry `"page": 1`, `"page": 2`, or use TexturePacker `textures: [...]`). `SpriteObject`, `AnimationManager.createFromAtlas`, `bindEquipment`, `InstancedBatchObject`, and `DrawStreamObject` switch GPU texture pages per frame automatically:

```ts
// Register a two-page lossless WebP or PNG8 atlas under one logical key:
this.textures.addAtlas('world', [atlasPage0, atlasPage1], atlasJson);
this.anims.createFromAtlas('world');

// Draw thousands of transient projectiles, drops, or foliage per frame with zero retained nodes:
const atlas = this.textures.get('world');
const arrowFrameId = atlas.frameIdOf('items/arrow'); // O(1) integer handle

// Inside Scene.update(): cursor resets to 0 automatically at the start of every frame
const stream = this.drawStream('world', { depthSort: true });
for (let i = 0; i < arrows.count; i++) {
  stream.sprite(arrowFrameId, arrows.x[i], arrows.y[i], {
    rotation: arrows.angle[i],
    depth: arrows.y[i],
  });
}
```

## Responsive `Scale.RESIZE` & HiDPI Viewport Setup

Pass `scale: { mode: Scale.RESIZE }` to automatically attach a container `ResizeObserver` and orientation/window listeners, resizing the canvas, `scene.cameras.main`, and `mountStage25D` (`autoResize: true`) across portrait and landscape mobile viewports without letterboxing:

```ts
const game = new Game({
  type: AUTO,
  parent: 'app',
  scale: { mode: Scale.RESIZE },
  scene: [ResponsiveScene],
});
```

For explicit HiDPI backing-buffer control:

```ts
const maxDpr = this.game.renderer?.type === WEBGL || this.game.renderer?.type === WEBGPU ? 2 : 1;
const vw = Math.round(parentEl.clientWidth || 640);
const vh = Math.round(parentEl.clientHeight || 480);
const dpr = this.cameras.main.configureHiDpi(this.scale, vw, vh, window.devicePixelRatio || 1, maxDpr);
```

## Modular Imports

Import the main `@holtjs/stage` entry point, or import individual modules directly (`"sideEffects": false`). Pure math, simulation, and headless rendering modules run identically across browsers, Web Workers, **Bun**, and **Node.js** (`>= 22`).

| Import Path | Minified | Gzip | Environment | Purpose |
|---|---:|---:|:---:|---|
| `@holtjs/stage` | `234.9 kB` | `65.7 kB` | Browser / Bun / Node | Core engine (`Game`, `createGame`, `Scene`, `SpriteObject`, `ImageObject`, `DrawStreamObject`, `ScriptScheduler`, `AnimationManager`, `ShapeBatch`, `InstancedBatch`, `RenderTarget`, `Panel`, `Graphics`, `Container`, `Text`, `StageKernel`, `ActionMap`, `TweenManager`, `VirtualJoystick`, `SurfaceTree`, `TooltipLayer`, `CursorLayer`, `InteractionLayer`, `buildSceneDigest`; WebGPU lazy-loaded on demand) |
| `@holtjs/stage/anims` | `9.2 kB` | `3.2 kB` | Browser / Bun / Node | `AnimationManager`, `createFromAtlas()`, `generateFrameNames()`, `generateFrameNumbers()` |
| `@holtjs/stage/coroutine` | `4.4 kB` | `1.6 kB` | Browser / Bun / Node | `ScriptScheduler` & `scene.script(function* (co) { ... })` deterministic `EngineClock` coroutines |
| `@holtjs/stage/webgpu` | `67.0 kB` | `20.0 kB` | Browser / Bun / Node | `RendererWebGpu`, `requestWebGpuDevice()`, and `unpremultiplyRgbaInPlace()` WGSL batch & analytical SDF pipelines |
| `@holtjs/stage/kernel` | `26.9 kB` | `8.8 kB` | Browser / Bun / Node | `StageKernel`, `StagePlugin`, `ActionMap`, `createCameraDirector()` (`cutTo`, `panTo`, `follow`, `spotlight`), `RollbackSession` (`fromSoaWorld`, `applyAuthoritativeInput`, `rewindTo`), `bindCatalog()` / `reloadCatalog()`, `createInputTimeline()`, `createInputRecorder()`, `createInputReplay()` |
| `@holtjs/stage/headless` | `296.0 kB` | `87.4 kB` | Bun / Node / Deno | `createHeadlessStageAsync()`, `requestHeadlessWebGpu()` (`bun:ffi` / `koffi` `wgpu-native` + Dawn `webgpu`), `composeVideoLayers()`, `auditVideoCuts()`, `renderVideoContactSheet()`, `validateStageLayout()`, `resolveScriptAnchorsFromAudioFile()`, `runHeadlessRollouts()`, `encodeVideoWithFfmpeg()`, `fastForward()`, `renderStoryboard()` |
| `@holtjs/stage/rig2d` | `16.8 kB` | `5.7 kB` | Browser / Bun / Node | 2D cutout skeletal rigs (`defineRig2DSkeleton`, `Rig2DInstance`, `mountRig2D`, `bakeCutoutAtlas`) |
| `@holtjs/stage/tilemap` | `13.0 kB` | `5.2 kB` | Browser / Bun / Node | Sparse `ChunkedTilemap`, 16-tile Dual-Grid & 47-tile Blob autotilers, island biome generator, `mountChunkedTilemap` |
| `@holtjs/stage/projection` | `7.7 kB` | `2.9 kB` | Browser / Bun / Node | Rotatable `Camera25D` (`worldToScreen` ↔ `screenToGround`) and `mountStage25D` upright billboards & sun shadows |
| `@holtjs/stage/lighting` | `26.2 kB` | `9.4 kB` | Browser / Bun / Node | `DayNightCycle`, normal-map baker, `Lighting2DSystem`, `createSceneNormalLitPass` |
| `@holtjs/stage/world` | `10.3 kB` | `3.6 kB` | Browser / Bun / Node | `ItemRegistry`, `InventoryContainer`, `RecipeRegistry`, `WorkstationScheduler`, `defineWorldCatalog` zero-reset hot-reload, `HWLD` binary delta saves |
| `@holtjs/stage/save` | `31.5 kB` | `10.1 kB` | Browser / Bun / Node | One-pass `DataSheet` (`parseDataSheet`, `formatDataSheet`, exact IEEE-754 hex floats, `&id`/`*id` graph refs), versioned CRC-32 `defineSaveCodec` (`datasheet`/`json`/`binary`, O(header) `inspect`, `v1->vN` migrations), `createIdRemapper` + `remapWorldDeltaIds`, `SoaWorld` `captureEcsSnapshot`/`restoreEcsSnapshot` & rolling backup `createSaveSlotStore` |
| `@holtjs/stage/i18n` | `29.8 kB` | `10.0 kB` | Browser / Bun / Node | Compositional `createI18n` (`.dl` `parseLocaleDataSheet`, recursive `$(clause)` cross-refs, `${var}`/`{var}` pipes, CLDR `plural`/`select`), `StageKernel`-linked `[action:...]`/`[key:...]`/`[icon:...]` rich-text AST + `drawRichTextLine`, declarative `bindTable` / frozen-safe `viewTable` field translation & `audit()` |
| `@holtjs/stage/flex` | `10.8 kB` | `4.2 kB` | Browser / Bun / Node | `computeFlexLayout`, `computeWrapLayout`, `flattenFlexTree`, `mountFlexUi` |
| `@holtjs/stage/tween` | `3.9 kB` | `1.4 kB` | Browser / Bun / Node | `TweenManager` (`to` / `add` / `spring`) and `Easings` |
| `@holtjs/stage/joystick` | `15.1 kB` | `4.4 kB` | Browser / Bun / Node | Multi-touch `VirtualJoystick` and 4/8-way D-pad quantization |
| `@holtjs/stage/surfaces` | `7.4 kB` | `2.2 kB` | Browser / Bun / Node | `SurfaceTree` modal input barriers and companion DOM `z-index` solver |
| `@holtjs/stage/tooltip` | `15.1 kB` | `5.0 kB` | Browser / Bun / Node | Viewport-singleton `TooltipLayer`, `mountTooltipLayer`, smart edge-flipping `computeTooltipPlacement`, font-measured CJK/Latin `wrapTooltipText`, stalled-frame `maxStepDeltaMs` anti-flicker clamp, unified mouse/gamepad/focus hover, and `SceneDigest` `role="tooltip"` |
| `@holtjs/stage/gamepad` | `14.0 kB` | `5.1 kB` | Browser / Bun / Node | Zero-DOM W3C / `SDL_Gamepad`-ready `createGamepadPlugin`, hotplug & unplug auto-release, `applyRadialDeadzone`, analog triggers, dual-rumble haptics, HiDPI virtual pointer (`RT`/`LT`/drag/modifiers), and `findNextSpatialFocus` D-pad UI navigation |
| `@holtjs/stage/cursor` | `14.1 kB` | `4.7 kB` | Browser / Bun / Node | Unified custom game cursor & virtual pointer `CursorLayer` (`mountCursorLayer`, `scene.cursor`), zero-DOM `CursorHostBackend` (auto-hides native OS cursor, restores on `<input>`/leave/touch), procedural vector shapes, atlas `defineSkin`, and mouse/gamepad button hover rings |
| `@holtjs/stage/interaction` | `18.9 kB` | `5.5 kB` | Browser / Bun / Node | Declarative `hover / pressed / disabled` button states (`InteractionLayer`, `mountInteractionLayer`, `DisplayObject.setButton`, `FlexNodeSpec.states`), composite `Container` child-panel hit bounds, touch anti-sticky-hover, `SurfaceTree` barrier gating, and `SceneDigest` `interactionState` |
| `@holtjs/stage/trace` | `4.9 kB` | `2.1 kB` | Browser / Bun / Node | `buildSceneDigest()` scene state snapshots |
| `@holtjs/stage/spatial` | `3.0 kB` | `1.2 kB` | Browser / Bun / Node | `SpatialHashGrid` broadphase queries and crowd separation |
| `@holtjs/stage/hit` | `2.4 kB` | `1.1 kB` | Browser / Bun / Node | Swept circles, melee arcs, capsules, obstacle push-out, knockback |
| `@holtjs/stage/nav` | `5.0 kB` | `2.3 kB` | Browser / Bun / Node | Multi-target `FlowFieldGrid`, 8-neighbor A*, line-of-sight string-pulling |
| `@holtjs/stage/particles` | `10.2 kB` | `3.8 kB` | Browser / Bun / Node | `ParticlePool`, `AmbientEmitterPool`, `JuiceController` (hitstop + camera shake), `LocomotionFeel` (area-preserving squash/stretch + lean) |
| `@holtjs/stage/audio` | `9.4 kB` | `4.0 kB` | Browser / Bun / Node | Procedural sound effects (`renderFoley`), `spatialMix`, `renderVoices`, WAV export |
| `@holtjs/stage/ecs` | `15.8 kB` | `5.2 kB` | Browser / Bun / Node | `TypedArray` `SoaWorld` relational ECS (`query`, `defineTag`, `defineEvent`, `'HSOA'` binary `snapshot`/`restore`/`checksum`), spatial sync, and 2.5D depth sorting |
| `@holtjs/stage/subtitles` | `20.9 kB` | `8.9 kB` | Browser / Bun / Node | `parseAnnotatedScript()` (`<Display | spoken>`, `@{word}` anchors), `resolveScriptAnchors()`, `segmentSubtitleClauses()` (paired-quote preserving), `computeSubtitleCues()`, `computeShotTimingBudget()`, `validateShotTimings()`, `mountSubtitleOverlay()` |
| `@holtjs/stage/sdf3d` | `25.0 kB` | `9.5 kB` | Browser / Bun / Node | WebGPU WGSL 3D SDF ray-marching (`createWebGpuSdfRenderer`, `renderSdfSceneToMp4`), 2-level analytical ray-capsule BVH (`traceSoftRopeBvh`), 3-ply braided cord shader (`shadeBraidedSoftRope`), and first-principles 3D XPBD constrained soft-rope solver (`createXpbdRopeSolver3D` with Signorini SDF contact & Coulomb static/kinetic friction cone) |
| `@holtjs/stage/pbr3d` | `351.8 kB` | `102.9 kB` | Browser / Bun / Node | Declarative 3D `Scene3D` / `Mesh3D` (`Geometry3D.groups` multi-material sub-meshes) / `SkinnedMesh3D` / `BatchedMesh3D` / `InstancedMesh3D` / `OccluderBox3D` / `PhysicalMaterial3D` / `ShaderMaterial3D` with 4-layer splat terrain (`createTerrainGeometry3D`, `createTerrainMaterial3D`, `raycastTerrain3D`), depth-refracted Gerstner water (`createWaterMaterial3D`, `evaluateGerstnerWave3D`), 6-plane frustum + solid-box occlusion culling, Dual-Cascade (`cascades: 2`) texel-snapped PCF shadows, 64 `PointLight3D`/`SpotLight3D`s + 8 `RectAreaLight3D`s, physical Rayleigh/Mie sky & FBM clouds, `Outline3D`, `SSR`, `DoF`, `ContactShadows`, `GodRays`, `Bloom`, 2-pass Snell glass, `gc()` & zero-browser `renderPbrSceneToMp4` |
| `@holtjs/stage/entity` | `541.2 kB` | `162.6 kB` | Browser / Bun / Node | Unified `Entity-Component-Script` scene graph (`Engine`, `createEngine`, `Scene`, `Entity`, `Transform`, `Script`, O(1) `DisorderedArray` `ComponentsManager`) hosting 2D `SpriteRenderer`, zero-DOM 3-mode `UICanvas`, 3D `MeshRenderer` (`materials` sub-meshes), `TerrainRenderer3D`, `WaterRenderer3D`, `Occluder3D`, `BatchedMeshRenderer3D`, `InstancedMeshRenderer`, `InstancedCrowdRenderer3D`, GPU-skinned `SkinnedMeshRenderer` + 19-bone humanoid & 20-bone quadruped retargeting, `ReflectionProbe3D`, `PlanarReflector3D`, `CameraDirector3D`, `OrbitControls3D`, `TransformControls3D`, `TextRenderer3D`, `Animator` & 3D entity tooltips |
| `@holtjs/stage/gltf` | `55.6 kB` | `17.5 kB` | Browser / Bun / Node | Zero-dependency glTF 2.0 & binary `.glb` loader/encoder (`loadGltfIntoScene`, `loadGltfFile`, `loadGltfUrl`, `encodeGlb`, pure-TS PNG codec, `skins` `JOINTS_0`/`WEIGHTS_0` -> `SkinnedMeshRenderer`, `COLOR_0` vertex colors, `KHR_materials_transmission`/`ior`/`volume`/`clearcoat`/`unlit`, `KHR_lights_punctual` `directional`/`point`/`spot`, TRS animations) |
| `@holtjs/stage/physics3d` | `74.0 kB` | `22.6 kB` | Browser / Bun / Node | Tier 1 `PhysicsWorld3D` (`box` AABB/OBB, `sphere`, `capsule`, `heightfield`, `raycast`, `overlapSphere`, crease-safe `moveAndSlideCapsule`, `RigidBody3D`, deduplicated `onCollision` contact events, 3×3 `BallSocketJoint3D`) + Tier 2 `CharacterMotor3D`, 11-body humanoid `Ragdoll3D` (`createHumanoidRagdoll3D`), 4-wheel `RaycastVehicle3D` (`rollInfluence`, drift slip, `bindImpactDeformation`) & `SpringArmCamera3D` |
| `@holtjs/stage/mod3d` | `73.5 kB` | `21.7 kB` | Browser / Bun / Node | Declarative 3D `PrefabRegistry3D`, `.dl` `parsePrefabDataSheet3D`, `ProximityPrompt` triggers, `Seat` occupancy, zero-reset hot-reload, velocity-lookahead `ChunkStreamer3D` (near `'active'` ↔ `'hlod'` + live `invalidateChunk` / `markPositionDirty`) & capability-sandboxed `ModHost3D` (`defineMod3D`, `mountMod`, `unmountMod` LIFO teardown + `engine.gc(0)`) |
| `@holtjs/stage/story` | `68.6 kB` | `22.1 kB` | Browser / Bun / Node | Composable `.dl` `DataSheet` branching dialogue (`parseStoryDataSheet`, `StoryRunner`, zero-`eval` `evaluateStoryCondition`, `{var}` & `@{word:cue}` `./subtitles` sync, optional `CameraDirector3D` shot binding), multi-stage `QuestJournal`, and deterministic `StoryCheckpointManager` (`captureCheckpoint` / `rollbackToCheckpoint` + CRC-32 `./save` codec) |
| `@holtjs/stage/sdl3` | `36.3 kB` | `11.5 kB` | Browser / Bun / Node | LÖVE-style orthogonal subsystem adapters (`window`, `event` + `ime`, `gamepad` `GamepadBackend`, `cursor` `CursorHostBackend`, `system`, `audio`) & isomorphic Web + native `SDL3 + wgpu-native` `StageAppHost` (`host.env` `StagePlatformInfo`, `'continuous' | 'on-demand'` `0%` idle GPUI desktop UI loop, `SDL_SetTextInputArea` CJK IME, file drop, `SDL_CreatePopupWindow` & `packWgpuSurfaceDescriptor`) |
