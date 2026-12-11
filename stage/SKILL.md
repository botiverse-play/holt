---
name: stage
description: Build zero-dependency WebGPU/WebGL2/Canvas2D 2D, 2.5D & 3D games, GPU SDF UIs, 3D open-world physics/vehicles & sandboxed 3D Mod Prefabs, StageKernel plugins, survival sandboxes, and zero-browser 60 FPS programmable videos/images with @holtjs/stage.
---

# Building 2D/2.5D/3D Games, WebGPU UI & 60 FPS Motion Compositing with `@holtjs/stage`

Use this skill whenever creating or modifying a browser 2D/2.5D/3D game, WebGPU/WebGL2 canvas UI, isomorphic Web + native `SDL3` GPUI desktop app or handheld game, 3D open-world / 4-biome splat-blended `TerrainRenderer3D` / biome-aware GPU wind-animated & trample-reactive `FoliageRenderer3D` (`createMeshSurfaceSampler3D`, `scatterTerrainFoliage3D`) / depth-refracted Gerstner `WaterRenderer3D` / zero-CPU camera-wrapped 3D rain, snow & splash `WeatherRenderer3D` / 5-ray aperture-occluded cinematic `LensFlare3D` / flat-TypedArray 8-bin SAH `O(log T)` `MeshBVH3D` (`buildMeshBvh3D`, `raycastMeshBvh3D`) / multi-material 3D CSG solid booleans (`csgUnion3D`, `csgSubtract3D`, `csgIntersect3D`) / 3D Voronoi convex mesh destruction (`fractureGeometry3D`, `DestructibleMesh3D`, `spawnVoronoiDebris3D`) / zero-WASM 3D iso-surface & metaball polygonizer (`MarchingCubesRenderer3D`, `extractIsoSurfaceGeometry3D`, `createMetaballGeometry3D`) / zero-MRT depth-reprojected camera `Scene.postProcessing.motionBlur` / `VRMSpringBone`-class 3D secondary hair, ear, tail & cape bone physics (`SpringBone3D`) / procedural 2D-profile spline sweep & multi-material 3D road/causeway/wall builder (`SplineTrackRenderer3D`, `createProfileSweepGeometry3D`, `createRoadTrackGeometry3D`) / Three.js `r17x`-parity `AgX` & Khronos PBR `Neutral` filmic tone-mapping (`postProcessing.toneMapping = 'agx' | 'neutral'`) / screen-space anti-aliased & dashed `FatLineRenderer3D` / zero-WASM compliant XPBD 3D cloth/flag/cape `ClothRenderer3D` (`createClothSimulation3D`) / Garland-Heckbert QEM 3D mesh simplification & Auto-LOD (`simplifyGeometry3D`, `generateAutoLodChain3D`, `LODGroup.buildAutoLod`) / zero-UV-stretch 3-axis Triplanar PBR (`createTriplanarMaterial3D`, `PhysicalMaterial3D.triplanar`) / single-draw GPU-instanced 3D sprite/impostor `BillboardBatchRenderer3D` / horizon-based `GTAO` (`ssao.mode = 'gtao'`) + Jimenez multi-bounce color bleeding / Fresnel-softened `VolumetricSpotCone3D` Tyndall beams & 360° capsule `TubeLight` / zero-extra-pass cinema `chromaticAberration` + `splitToning` + `filmGrain` / automatic 3-tier `Engine.create()` 3D backend negotiation (`WebGPU` → hardware `#version 300 es` `WebGL2` `createWebGl2PbrRenderer` → zero-black-screen Canvas2D 3D software fallback `renderScene3DFallbackRgba`) / 3D Catmull-Rom motion ribbon `TrailRenderer3D` / L2 9-band Spherical Harmonics `LightProbe3D` & per-pixel trilinear `LightProbeVolume3D` GI / vehicle / humanoid or quadruped character (hardware GPU vertex skinning & morph storage via `SkinnedMeshRenderer.gpuSkinning = true`) / GPU-driven animated skeletal crowd (`InstancedCrowdRenderer3D`) / live AI agent NPC (`@holtjs/stage/agent`) / multi-floor `NavMesh3D` sandbox, multi-material `Geometry3D.groups` (`mergeSubMeshGeometries3D`) + conservative solid-box `Occluder3D` culling / custom WGSL shader / WebGPU compute / GPU-driven `drawIndexedIndirect` instance culling / glTF `EXT_mesh_gpu_instancing` / `anisotropy`+`sheen`+`iridescence`+`subsurface` PBR / physical Rayleigh+Mie atmospheric sky & volumetric FBM cloud dome (`Scene.sky`) / per-entity & per-instance silhouette selection `Outline3D` (with occluded X-ray & depth-edge ink) / live box-parallax `ReflectionProbe3D` / zero-MRT Screen-Space Reflections (`SSR`) & physical atmospheric height-fog (`Scene.fog`) / physical thin-lens Bokeh `DoF` / 3D beveled extruded & analytical SDF `TextRenderer3D` / interactive 3D `TransformControls3D` & debug gizmo helpers / screen-space post-processing / offscreen `RenderTarget3D` portal / `PlanarReflector3D` mirror / 3D binaural spatial audio simulation, `.dl` branching story / dialogue / quest sequence, survival sandbox, automated `InputTimeline` / `CameraDirector` sequence, or headless 60 FPS alpha-overlay & video compositing pipeline built on `@holtjs/stage` (`v0.87.0`, 39 subpaths). For end-to-end programmatic/explainer video production, also load `stage-video`.

For the exhaustive exported symbol list across all 40 subpaths, see [references/subpaths.md](references/subpaths.md).

## 1. Install & Choose from the 39 Subpaths

```bash
pnpm add @holtjs/stage
```

`@holtjs/stage` is pure ESM, `sideEffects: false`, zero runtime dependencies:

| Need | Import path | Works in Node/Worker (no DOM)? |
|---|---|---|
| Core engine (`Game`, `Scene`, `SpriteObject`, `AnimationManager`, `ShapeBatch`, `InstancedBatch`, `Panel`, `Graphics`, `Container`, `Text`) | `@holtjs/stage` | Browser (Headless via `./headless`) |
| Sprite-sheet & 4/8-directional atlas animation (`AnimationManager`, `createFromAtlas`) | `@holtjs/stage/anims` | Yes |
| Native WebGPU WGSL batch & analytical SDF renderer (`RendererWebGpu`, `requestWebGpuDevice`) | `@holtjs/stage/webgpu` | Browser WebGPU |
| `StageKernel` plugins, `ActionMap`, `createInputTimeline`, `createCameraDirector`, `RollbackSession` | `@holtjs/stage/kernel` | Yes |
| Headless WebGPU/Canvas2D 60 FPS PNG, Alpha Overlays, `composeVideoLayers` & `runHeadlessRollouts` | `@holtjs/stage/headless` | Yes (Bun / Node / Deno) |
| 2D cutout skeletal rig, O(1) equipment/skin swap, 2-layer bone-masked mixer | `@holtjs/stage/rig2d` | Yes |
| Sparse `ChunkedTilemap`, 16-tile Dual-Grid & 47-tile Blob autotilers, island generator | `@holtjs/stage/tilemap` | Yes |
| Rotatable oblique `Camera25D` + `mountStage25D` upright cylindrical billboards | `@holtjs/stage/projection` | Yes |
| `DayNightCycle`, Sobel normal-map baker, `Lighting2DSystem`, WebGL2 normal-lit sprite pass | `@holtjs/stage/lighting` | Yes |
| `ItemRegistry`, `InventoryContainer` (spoilage), `RecipeRegistry`, `WorkstationScheduler`, `HWLD` delta save | `@holtjs/stage/world` | Yes |
| Structured `DataSheet` (`.dl`), versioned CRC-32 `defineSaveCodec`, `v1->vN` migrations, `remapWorldDeltaIds`, `SoaWorld` ECS snapshots & rolling `.bak` save slots | `@holtjs/stage/save` | Yes |
| Compositional `$(clause)` localization, CLDR `plural`/`select`, `[action:...]` gamepad/key rich prompts + `drawRichTextLine`, declarative `bindTable`/`viewTable` field translation & `audit()` | `@holtjs/stage/i18n` | Yes |
| Pure Flexbox & Wrap layout | `@holtjs/stage/flex` | Yes |
| Deterministic tweens & damped springs | `@holtjs/stage/tween` | Yes |
| Multi-touch joystick & 4/8-way D-pad math | `@holtjs/stage/joystick` | Math helpers: Yes |
| Input barrier & DOM `z-index` tree (`createSurfaceTree`, `SURFACE_BAND`) | `@holtjs/stage/surfaces` | Yes |
| Viewport-singleton `TooltipLayer`, edge-flipping `computeTooltipPlacement` & CJK/Latin `wrapTooltipText` | `@holtjs/stage/tooltip` | Yes |
| Engine-level `GamepadPlugin` (W3C/`SDL_Gamepad` backends, hotplug, unplug auto-release, radial deadzone, triggers, rumble, virtual pointer, D-pad `findNextSpatialFocus`) | `@holtjs/stage/gamepad` | Yes |
| Unified custom game cursor & virtual pointer `CursorLayer` (`mountCursorLayer`, `scene.cursor`, OS cursor auto-hide/restore, vector shapes, atlas `defineSkin` & mouse/gamepad button hover ring) | `@holtjs/stage/cursor` | Yes |
| Declarative `hover / pressed / disabled` button states (`InteractionLayer`, `DisplayObject.setButton`, `FlexNodeSpec.states`, composite `Container` bounds, touch anti-sticky-hover & `SceneDigest` `interactionState`) | `@holtjs/stage/interaction` | Yes |
| Zero-PII scene diagnostics (`buildSceneDigest`) | `@holtjs/stage/trace` | Yes |
| O(N) CSR spatial hash grid & crowd separation | `@holtjs/stage/spatial` | Yes |
| Swept circles, melee arcs, obstacle push-out, knockback | `@holtjs/stage/hit` | Yes |
| Multi-target FlowField & bounded A* + LOS string-pull | `@holtjs/stage/nav` | Yes |
| Zero-GC particles, ambient emitters, hitstop + trauma shake | `@holtjs/stage/particles` | Yes |
| Procedural WebAudio foley DSP, 3D binaural ITD/ILD + Doppler + raycast wall-occlusion spatial audio (`SpatialAudioMixer3D`), sfxr voices, mono/stereo WAV | `@holtjs/stage/audio` | Yes |
| Playing sound in the browser: one-shots, looping music with cross-fade, volume / pan / pitch, `master` / `music` / `sfx` buses with a kept mute, positional `AudioSource3D`s heard live (`createAudioOutput`, `audio.play`, `audio.music`, `audio.follow(engine)`); the wait-for-a-press rule, hidden tabs and lost devices are handled inside | `@holtjs/stage/audio-output` | Yes |
| Dense TypedArray `SoaWorld` ECS, depth sort, 2.5D `DepthBand`s | `@holtjs/stage/ecs` | Yes |
| Single-row prosodic subtitle splitter, RMS waveform breath-valley aligner & boxless `mountSubtitleOverlay` | `@holtjs/stage/subtitles` | Yes |
| WebGPU 3D SDF ray-marcher & XPBD soft-rope solver (`createXpbdRopeSolver3D`) | `@holtjs/stage/sdf3d` | Yes |
| Declarative 3D PBR (`WebGPU` + Tier-2 hardware `WebGL2` `1024×1024` PCF shadows, zero-CPU single-draw `RGBA32F` GPU vertex-pulling `BatchedMesh3D`, 16-target `RGBA32F` GPU `MorphTarget3D` BlendShapes, 4-biome splat-blended `TerrainRenderer3D` + GPU wind/trampled `FoliageRenderer3D` + toroidal 3D `WeatherRenderer3D`, zero-vertex-uniform `RGBA32F` `texelFetch` `InstancedCrowdRenderer3D` GPU crowd skinning, analytic `RectAreaLight` & `TubeLight` softboxes, 3-axis `createTriplanarMaterial3D` + anisotropic GGX, lazy `RGBA16F`/`RGBA8` linear-HDR FBO + soft-knee anamorphic `Scene.bloom` & cinema composite, 2-pass mipmapped Snell glass refraction/dispersion, mipmapped `.hdr` `environmentMap` IBL, L2 `ambientSh` GI, exact `SpotLight` penumbra cones & Principled PBR + `2D Software` with 3-tier `evaluateIgnTriangularDither3D` anti-banding), Three.js `MeshToonMaterial` / VRM `MToon`-parity per-material stylized ramp shading & single-pass inverted-hull ink outlines (`PhysicalMaterial3D.toon`, `toonGradientMap`, `outlineWidth`, `outlineColor`, `createProceduralToonRampTexture3D`, `evaluateToonShading3D`, `TOON_RAMP_PRESETS_3D`), Three.js `MeshMatcapMaterial`-parity spherical studio `PhysicalMaterial3D.matcap` (`createProceduralMatcapTexture3D`, `evaluateMatcapUv3D`, `MATCAP_PRESETS_3D`), custom WGSL `ShaderMaterial3D` & `PhysicalMaterial3D.shaderHook`, two-bogie 3D railway chord tracking & 1-VBO 2-material railway kit (`evaluateBogieChordTrack3D`, `createProceduralRailwayKitGeometry3D`, `computeRailwayFocalPointLocal3D`), zero-extra-pass wet-pavement rain-ripples & reflection streaks (`Scene.postProcessing.wetSurface`, `evaluateWetSurfaceRipple3D`, `evaluateWetSurfaceCPU3D`), 17-layer 2.5D deformable character portrait auto-rig & vowel lip-sync (`createProceduralPortraitBundle25D`, `createPortraitCompositeGeometry25D`, `updatePortraitCompositeGeometry25D`, `stepPortraitPhysics25D`, `evaluateVisemeWeightsFromSpeech25D`), zero-extra-pass anime/cel-shaded luminance-band & Sobel depth-ink filter (`Scene.postProcessing.celShade`, `evaluateCelShadeCPU3D`), 4-biome splat-blended heightfield terrain (`createTerrainGeometry3D`, `createTerrainMaterial3D`, `raycastTerrain3D`), depth-refracted Trochoidal Gerstner water (`createWaterMaterial3D`, `evaluateGerstnerWave3D`), multi-material sub-meshes (`Geometry3D.groups`, `mergeSubMeshGeometries3D`), conservative 5-plane solid-box occlusion culling (`OccluderBox3D`, `isSphereOccludedByBox3D`), heterogeneous multi-geometry single-draw GPU `BatchedMesh3D`, studio `RectAreaLight3D` (`computeRectAreaLight3D`), zero-MRT Contact Shadows & Volumetric God-Rays (`computeSunScreenProjection3D`), WebGPU `@compute` (`createComputeKernel3D`, `StorageBuffer3D`, zero-copy `gpuInstanceBuffer`/`gpuVertexBuffer`), `normalMap` (`bakeNormalMapFromHeight3D`) & `aoMap`, `InstancedMesh3D`, `mergeStaticMeshes3D` HLOD, Dual-Cascade (`cascades: 2`) PCF shadows, 64 `PointLight3D`/`SpotLight3D`s, HDR `Bloom`, 2-pass physical glass, `deformGeometryByImpact3D`, `gc()` & `renderPbrSceneToMp4` | `@holtjs/stage/pbr3d` | Yes |
| Unified 2D+3D `Entity`/`Component`/`Script` (with 3D `onPointerEnter`/`Leave`/`Move`/`Down`/`Up`/`onClick` bubbling + `UICanvas` barrier), zero-GC 3D multi-carriage railway/tram consist (`RailConsist3D`, `RailCarriage3D`, `ProceduralRailwayKitRenderer3D`), 1-VBO 17-layer 2.5D deformable character portrait renderer (`PortraitRigRenderer25D` with `lookAtWorldPoint`, `speakLine`, `setAudioViseme`, 6-strand hair inertia & 5-vowel `A/I/U/E/O` lip-sync), `TerrainRenderer3D` (`sculptCircle`, `paintSplatCircle`, `toHeightfieldOptions`), `WaterRenderer3D` (`sampleWave`, `sampleSurfaceY`), `Occluder3D`, `MeshRenderer` (`materials` sub-meshes), engine-level `CameraDirector3D` (OTS dialogue rigs, Catmull-Rom spline dollies, trauma shake, `2.39:1` letterbox, smooth gameplay handoff) & damped `OrbitControls3D` + `TransformControls3D`, `scene.pick3D`/`raycast3D`, `engine.createComputeKernel`/`createStorageBuffer`, `ShaderMaterial3D`, `SpotLight`, `RectAreaLight` + `RectAreaLightHelper3D`, `BatchedMeshRenderer3D`, `InstancedCrowdRenderer3D`, `Scene.shadows.contactShadows`, `Scene.postProcessing.godRays`/`ssr`/`dof`/`outline`/`celShade`, `Scene.sky`, `Scene.fog`, `Scene.bloom`, `InstancedMeshRenderer` (`gpuInstanceBuffer`), GPU-skinned `SkinnedMeshRenderer` + 19-bone humanoid & 20-bone quadruped retargeting, analytical `solveTwoBoneIk3D`, `Animator` (`crossFadeTo`, bone-masked `setLayer`), batched `SpriteRenderer`, 3-mode `UICanvas` & `engine.gc()` | `@holtjs/stage/entity` | Yes |
| Zero-dependency glTF 2.0 / `.glb` loader (with `normalTexture`, `occlusionTexture`, `skins` skeletal skinning, `KHR_lights_punctual` `spot` lights & built-in `KHR_meshopt_compression` / `EXT_meshopt_compression` decoding), encoder & pure-TS PNG codec (`loadGltfIntoScene`) | `@holtjs/stage/gltf` | Yes |
| A custom surface material or full-screen pass written once for WebGPU and WebGL2 (`compileSharedSurfaceShader3D`, `compileSharedPostShader3D`: one GLSL-ES-3.00-subset source, both shader texts out; `docs/architecture.md` section 7) | `@holtjs/stage/shader3d` | Yes |
| 3D `PhysicsWorld3D` (`box` OBB, `sphere`, `capsule`, `heightfield`, `raycast`, `moveAndSlideCapsule`, `RigidBody3D`, `onCollision` impact events, 3×3 `BallSocketJoint3D`) + composable `CharacterMotor3D`, `Ragdoll3D` (`createHumanoidRagdoll3D`), 4-wheel `RaycastVehicle3D` (`bindImpactDeformation`) & `SpringArmCamera3D` | `@holtjs/stage/physics3d` | Yes |
| Declarative 3D `PrefabRegistry3D`, `.dl` `parsePrefabDataSheet3D`, `ProximityPrompt`, `Seat` occupancy, zero-reset hot-reload, velocity-lookahead `ChunkStreamer3D` (live `invalidateChunk` / `markPositionDirty`) & capability-sandboxed `ModHost3D` | `@holtjs/stage/mod3d` | Yes |
| Composable `.dl` `DataSheet` branching dialogue (`parseStoryDataSheet`, `StoryRunner`, safe zero-`eval` `evaluateStoryCondition`, `{var}` & inline `@{word:cue}` `./subtitles` sync, optional `CameraDirector3D` shot transitions), multi-stage `QuestJournal` & named `StoryCheckpointManager` (`captureCheckpoint` / `rollbackToCheckpoint` + CRC-32 `./save` codec) | `@holtjs/stage/story` | Yes |
| LÖVE-style orthogonal subsystem adapters (`window`, `event` + `ime`, `gamepad` `GamepadBackend`, `cursor` `CursorHostBackend`, `system`, `audio`) & isomorphic Web + native `SDL3 + wgpu-native` `StageAppHost` (`host.env` `StagePlatformInfo`, `'continuous' | 'on-demand'` `0%` idle GPUI desktop UI loop, `SDL_SetTextInputArea` CJK IME, file drop, `SDL_CreatePopupWindow` & `packWgpuSurfaceDescriptor`) | `@holtjs/stage/sdl3` | Yes |
| Provider-independent `@botiverse/oar` (`Session`, `Event`, `HostTool`, `serveMcpTools`) AI agent runtime & live 3D NPC conversation bridge (`AgentNpcController`, `AgentNpcScript`, `createStageWorldMcpTools`, `createOarBridgeHost`, `createRemoteOarSession`, `createScriptedOarSession`) — streaming `text_delta` -> bubbles & `./subtitles`, procedural lip-sync, `Animator` emotes, `CameraDirector3D` dialogue framing & MCP world tools | `@holtjs/stage/agent` | Yes |

## 2. WebGPU-First + HiDPI Camera Bootstrap

```ts
import { Scene, Scale, WEBGL, WEBGPU, createGame } from '@holtjs/stage';

class MyScene extends Scene {
  dpr = 1;
  vw = 960;
  vh = 540;

  create() {
    const parentEl = document.getElementById('stage')!;
    const maxDpr = this.game.renderer?.type === WEBGL || this.game.renderer?.type === WEBGPU ? 2 : 1;
    this.vw = Math.max(320, Math.round(parentEl.clientWidth || 960));
    this.vh = Math.max(240, Math.round(parentEl.clientHeight || 540));
    this.dpr = this.cameras.main.configureHiDpi(this.scale, this.vw, this.vh, window.devicePixelRatio || 1, maxDpr, { fit: true });
    // Optional smooth camera follow clamped to world bounds:
    // this.cameras.main.startFollow(player, { lerpX: 0.12, lerpY: 0.12, deadzoneWidth: 64, deadzoneHeight: 48, bounds: { x: 0, y: 0, width: 3200, height: 2400 } });
  }
  update(_t: number, dtMs: number) {
    // Pure simulation logic (runs on both live frames AND HeadlessStage.fastForward!)
  }
  preRender() {
    // Presentation-only buffer updates (automatically skipped during stepSimOnly / fastForward!)
  }
}

await createGame({
  parent: '#stage',
  width: 960,
  height: 540,
  backgroundColor: '#131722',
  scale: { mode: Scale.NONE },
  scene: [MyScene],
});
```

## 3. `StageKernel` Plugins, `ActionMap` & Semantic `InputTimeline` (`@holtjs/stage/kernel`)

Never hardcode separate input paths for gameplay vs. tests/trailers. Bind actions on `game.kernel.actions` and drive automated clicks by `trackId`:

```ts
import { createInputTimeline, type StagePlugin } from '@holtjs/stage/kernel';

// 1. Semantic key bindings
game.kernel.actions
  .bind('rotateCCW', ['KeyQ'])
  .bind('rotateCW', ['KeyE'])
  .bind('chop', ['Space']);

// 2. Composable kernel plugin with LIFO cleanup & SceneDigest telemetry
const autosavePlugin: StagePlugin = {
  id: 'world.autosave',
  update(_dtMs, kernel) {
    // runs deterministically every frame before Scene.update
  },
  digest() {
    return { ok: true };
  },
};
game.kernel.use(autosavePlugin);

// 3. Scripted InputTimeline (clicks HUD buttons by trackId, renders virtual cursor + ripples)
const timeline = createInputTimeline({ showCursor: true });
timeline
  .click('craft.axe', 400, { moveDurationMs: 250 })
  .pressKey('KeyE', 900, 600);
game.kernel.use(timeline);
```

## 4. 2.5D Survival Sandbox Recipe (`rig2d` + `tilemap` + `projection` + `lighting` + `world`)

```ts
import { bakeCutoutAtlas, defineRig2DSkeleton, Rig2DInstance, mountRig2D } from '@holtjs/stage/rig2d';
import {
  ChunkedTilemap, SurvivalBiomes, bakeDualGridTileset, createIslandBiomeGenerator, mountChunkedTilemap,
} from '@holtjs/stage/tilemap';
import { Camera25D, mountStage25D } from '@holtjs/stage/projection';
import { DayNightCycle, Lighting2DSystem } from '@holtjs/stage/lighting';
import {
  ItemRegistry, InventoryContainer, RecipeRegistry, WorkstationInstance, WorkstationScheduler,
  captureWorldDelta, encodeWorldDeltaBytes,
} from '@holtjs/stage/world';

// 1. Infinite/Island Chunked Tilemap + 16-tile Dual-Grid Autotiler
const tilemap = new ChunkedTilemap({
  chunkSize: 16,
  tileSize: 36,
  generator: createIslandBiomeGenerator({ seed: 1337, islandRadiusTiles: 24 }),
});
const dgAtlas = bakeDualGridTileset('island_dg', 36, [
  { id: 'beach', fillColor: 0xe6c88c, edgeColor: 0xfef3c7, matches: (t) => t >= SurvivalBiomes.BEACH },
  { id: 'meadow', fillColor: 0x5c8d3e, edgeColor: 0x3f6212, matches: (t) => t >= SurvivalBiomes.MEADOW },
]);

// 2. Rotatable 2.5D Oblique Camera + Upright Cylindrical Billboards + True Oblique Sun Silhouette Shadows (`shadows: true`)
const cam25 = new Camera25D({ viewportWidth: 1280, viewportHeight: 720, pitch: 0.84, zoom: 1.4 });
const stage25 = mountStage25D(scene, cam25, { depth: 10, shadows: true });
const mountedTerrain = mountChunkedTilemap(scene, tilemap, dgAtlas);
mountedTerrain.container.removeFromDisplayList();
stage25.groundWorld.add(mountedTerrain.container);

// 3A. Baked 3D->2D Atlas Sprite (`@holtjs/craft/three` / `textures.addAtlas` + `scene.anims.createFromAtlas`):
// Automatically aligns trimmed per-frame `ax/ay` pivots, transforms `hand` sockets, preserves walk phase across turns, & fires `footstep` events!
scene.textures.addAtlas('actors', bakedCanvas, bakedAtlasJson);
scene.anims.createFromAtlas('actors', {
  inheritFrom: { 'held/*': 'survivor' }, // optional cross-actor rule inheritance (`bakeEquipment` also inherits via `baseChar`!)
  clips: {
    'survivor/walk': { frameRate: 10, events: { 1: 'footstep', 4: 'footstep' } },
    'survivor/attack': { frameRate: 14, repeat: 0, events: { 2: 'hit' } },
  },
});
const survivor = scene.make.sprite(0, 0, 'actors', 'chars/survivor/idle/d0/f0');
survivor.trackId = 'actor.survivor';
survivor.onAnimEvent((ev) => { if (ev === 'footstep') playStepSfx(); });
stage25.registerBillboard(survivor, 0, 0);
// Inside update(): survivor.playDirectional('survivor/walk', Math.atan2(vy, vx), { cameraYaw: cam25.yaw, startFrame });
// Option 1 (exact per-pixel hand/body occlusion via `@holtjs/craft/three` `bakeEquipment`):
// const equipSlot = survivor.bindEquipment(equipImage, 'equip/axe'); // O(1) swap via equipSlot.setPrefix('equip/spear'), auto-hides 1x1/2x2 empty frames!
// Option 2 (single-PNG procedural weapon via 8-tuple `handBasisSocket`):
// survivor.syncAttachment(axeSprite, 'hand', { restAngle: -Math.PI / 2, clipAngles: { walk: 0.66, thrust: 0 } });

// 3B. Or 2D Cutout Skeletal Rig: O(1) equipment swap + 2-layer bone-masked overlay animation
const rig = new Rig2DInstance(heroSkeleton);
rig.play('walk');
rig.setAttachment('tool', 'axe_iron'); // swaps weapon slot in O(1) without resetting walk phase!
rig.playOverlay('chop', { maskBones: ['arm_r', 'hand_r', 'torso'] }); // chops while legs keep walking!
const heroView = mountRig2D(scene, rig, { depth: 20, trackId: 'actor.survivor' });
stage25.registerBillboard(heroView.container, 0, 0);

// 4. Day/Night Cycle + Zero-Band Radial Lightmap + Self-Lit Emissive Glow + Scene Normal-Map Rim Pass
const dayNight = new DayNightCycle({ dayLengthMs: 60_000, initialTime01: 0.72 }); // dusk -> night
const lighting = new Lighting2DSystem(scene, { width: 1280, height: 720, depth: 500 });
// Auto-drive flickering point light from `Frame.emissiveCenter` AND render `actors_emissive` above night darkness:
lighting.bindEmissive(campfireSprite, { radius: 220, color: 0xffa94d, intensity: 1.2, flicker: 0.14 });
createSceneNormalLitPass(scene, { source: stage25.billboardLayer, lighting, mode: 'rim' });

// Inside Scene.update(_t, deltaMs):
if (scene.game.kernel.actions.justPressed('rotateCW')) cam25.rotateSteps(1);
stage25.update(deltaMs);
mountedTerrain.update(cam25.getGroundViewportBounds());
heroView.update(deltaMs);
const dnState = lighting.update(deltaMs, (wx, wy, wz, out) => { const p = cam25.worldToScreen(wx, wy, wz); out.x = p.x; out.y = p.y; out.scale = p.scale; });
stage25.syncDayNight(dnState); // updates oblique sun shadow angle & auto-fades sun shadows out at night!

// 5. Compact Binary World Delta Save (only modified tiles + inventories + workstations)
const deltaBytes = encodeWorldDeltaBytes(captureWorldDelta({ seed: 1337, simTimeMs: 42_000, tilemap }));
```

## 5. Zero-GC 2D Crowd Loop (`ecs` + `spatial` + `nav` + `hit` + `particles`)

```ts
import { SoaWorld, defineComponent, sortSlotsByDepth } from '@holtjs/stage/ecs';
import { resolveCircleObstacles, knockbackDecay, stepKnockback } from '@holtjs/stage/hit';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage/nav';
import { ParticlePool, JuiceController, drawParticlePool } from '@holtjs/stage/particles';

// IMPORTANT: flowField.sample(slot, x, y, tx, ty, dist, { out }) returns WORLD WAYPOINT [wx, wy] when an
// obstacle blocks LOS, or null when direct LOS is clear (steer straight toward tx, ty).

// Zero-texture GPU analytical SDF crowd/particle rendering (1 quad = 2 tris per circle/pill, no atlas needed):
const dots = scene.add.shapeBatch(5000, { width: 10, height: 10, radius: 5 });
dots.setColumns({ count: world.count, x: pos.x, y: pos.y, fillColor: col.rgb });
```

## 6. Canvas UI, Layout, Springs & `SurfaceTree` Barrier Recipe

```ts
import { computeFlexLayout, createSurfaceTree } from '@holtjs/stage';

const surfaces = createSurfaceTree();
const row = computeFlexLayout(
  { dir: 'row', w: 480, h: 96, gap: 12, padding: 12, align: 'stretch' },
  [{ w: 0, h: 72, grow: 1 }, { w: 0, h: 72, grow: 1 }],
);

const card = scene.add.panel(row.rects[0].x, row.rects[0].y, row.rects[0].w, row.rects[0].h, {
  fillColor: 0xfff8e7,
  borderColor: 0x2c241d,
  borderWidth: 2,
  radius: 14,
});
card.trackId = 'hud.card.primary';
card.role = 'button';

scene.tweens.spring({
  from: card.y + 16,
  to: card.y,
  stiffness: 260,
  damping: 16,
  owner: card,
  onUpdate: (y) => { card.y = y; },
});
// Or duration-based tween (`scene.tweens.to(...)` / `scene.tweens.add(...)`):
scene.tweens.to({ targets: card, alpha: { from: 0, to: 1 }, duration: 180, ease: 'outCubic' });
```

## 7. Headless 60 FPS Alpha Overlays, `CameraDirector` & `composeVideoLayers` (`@holtjs/stage/headless`)

```ts
import { createCameraDirector } from '@holtjs/stage/kernel';
import {
  composeVideoLayers,
  createHeadlessStageAsync,
  renderStoryboard,
} from '@holtjs/stage/headless';

const director = createCameraDirector();
const stage = await createHeadlessStageAsync({
  renderer: 'auto',
  width: 1280,
  height: 720,
  fps: 60,
  transparent: true, // straight-alpha RGBA readback (`unpremultiplyRgbaInPlace`)
  plugins: [director],
  scene: OverlayScene,
});

// 1. Visual QA keyframe contact sheet + paired SceneDigest array:
const qa = renderStoryboard(stage, { frames: [0, 120, 240, 360], columns: 2, tileScale: 0.5 });

// 2. Encode 60 FPS transparent Alpha Overlay (`libvpx-vp9` `yuva420p` on .webm, `qtrle` on .mov):
await stage.encodeVideo({ outputPath: 'overlay.webm', frames: 600, alpha: true });
stage.destroy();

// 3. Composite external video cuts + Stage Alpha Overlay + voiceover segments + ducked BGM:
await composeVideoLayers({
  outputPath: 'final.mp4',
  fps: 60,
  cuts: [
    { path: 'shot1.mp4', startSec: 2, durationSec: 5, zoom: 1.25, cropY: 0 },
    { path: 'shot2.mp4', startSec: 0, durationSec: 5 },
  ],
  overlays: [{ path: 'overlay.webm', startSec: 0 }],
  voiceoverSegments: [{ path: 'seg0.mp3', startSec: 0.4 }],
  bgmPath: 'bgm.wav',
  ducking: true,
});
```

## 8. High-Value Gotchas (Avoid These Mistakes!)

1. **Use `scene.textures.exists(key)` (NOT `!scene.textures.get(key)`) to check whether a texture is registered**:
   - `scene.textures.get(key)` returns the 1×1 fallback `__DEFAULT` texture when `key` is missing so sprite creation never crashes. Always guard procedural atlas registration with `if (!scene.textures.exists(key))`.
2. **`FlowFieldGrid.sample()` returns world coordinates `[wx, wy] | null`, NOT a unit direction vector**:
   - When an obstacle blocks line-of-sight, it returns `[wx, wy]`; compute `dx = wx - x; dy = wy - y;` and normalize. When LOS is clear, it returns `null` — steer straight toward `(targetX, targetY)`.
3. **Re-fetch `world.store(Comp)` after spawning past initial `SoaWorld` capacity**:
   - Growing `SoaWorld` reallocates TypedArray columns; re-bind `pos = world.store(Pos)` after bulk spawns.
4. **Always pass `onUpdate` to `tweens.spring({ from, to, onUpdate, owner })` and register cleanup via `node.onDispose(fn)`**:
   - Destroying a parent `Container` unwinds children and disposers in strict LIFO order.
5. **Respect `SurfaceTree` barriers everywhere & keep `trackId` PII-free**:
   - Gate world input on `!surfaces.isWorldBlocked()` and keep `trackId` static semantic tokens (`'craft.torch'`, `'hud.inventory'`). `buildSceneDigest()` never scrapes `TextObject.text`.
6. **`StageRenderTarget` owns a default 1:1 transparent `rt.camera` and top-down `rt.readPixels()`**:
   - Call `renderer.renderToTarget(rt, content)` with `camera` omitted for 1:1 offscreen passes (pass `scene.cameras.main` only when you intentionally want world scroll/zoom), and call `rt.readPixels()` for cross-backend `RGBA8` inspection.

## 9. Unified `Entity-Component-Script` Scene Graph, 2D `SpriteRenderer`, Shadows & Blender `.glb` / `.gltf` (`@holtjs/stage/entity` + `@holtjs/stage/gltf`)

Place 2D sprites (`SpriteRenderer`), 3D PBR & refractive glass meshes (`MeshRenderer`), `DirectLight` / `PointLight` with hardware 1024×1024 PCF directional shadows, `Script` behaviors, and Blender-exported `.glb` / `.gltf` models inside a single unified `Entity` hierarchy:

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

class SpinScript extends Script {
  override onUpdate(dt: number): void {
    this.transform.rotateY(dt * 1.2);
  }
}

// The one way to start 3D: createEngine() picks WebGPU, else WebGL2, else the software rasterizer.
// Never request a WebGPU adapter / device yourself: that page stops in every browser without WebGPU.
const engine = await createEngine({ msaaSamples: 4 });
const scene = engine.activeScene;

const cam = scene.createRootEntity('Camera');
cam.transform.setPosition(0, 3.2, 7.5);
cam.addComponent(Camera).lookAtTarget = [0, 0.8, 0];

const sun = scene.createRootEntity('Sun');
sun.transform.setPosition(5, 7, 4).lookAt([0, 0, 0]);
sun.addComponent(DirectLight).castShadow = true; // 1024x1024 PCF shadows on floor, meshes, and sprites

// 1. Load a Blender-exported .glb or .gltf asset (meshes, PBR textures, glass extensions, lights, TRS animations):
const gltf = await loadGltfIntoScene(scene, './assets/shrine.glb');
gltf.root.addComponent(SpinScript);
// Compressed models: KHR_meshopt_compression and EXT_meshopt_compression load as is. KHR_draco_mesh_compression and ETC1S / UASTC textures
// (KHR_texture_basisu) need your own decoder, passed as { decodeDraco } / { transcodeKtx2 }; without it the load
// rejects with a message that names the extension (it never loads a model as something else).

// 2. Add a 2D SpriteRenderer into the exact same 3D Entity scene graph (with HD-2D cylindrical billboard + silhouette shadow):
const hero = scene.createRootEntity('HeroSprite');
hero.transform.setPosition(-1.6, 0, 1.4);
const spr = hero.addComponent(SpriteRenderer);
spr.texture = { width: 32, height: 32, data: heroRgba8, filter: 'nearest' };
spr.pivot = [0.5, 0.0]; // bottom-center feet anchor on floor y = 0
spr.billboard = 'y-axis';

// 3. Add a refractive glass orb next to them:
const orb = scene.createRootEntity('CrystalOrb');
orb.transform.setPosition(1.6, 0.9, 0.4);
const mr = orb.addComponent(MeshRenderer);
mr.geometry = createSphereGeometry(0.65, 48, 32);
mr.material = new PhysicalMaterial3D({ color: 0x7dd3fc, transmission: 0.92, ior: 1.42, roughness: 0.05 });

// On a page: the engine inserts the canvas for the backend it picked into #stage and runs the loop.
engine.attach(document.getElementById('stage')); // #stage needs a CSS size, e.g. position: fixed; inset: 0
engine.start((dt, time) => { /* per-frame game code; engine.update(dt) and the render follow */ });

// Without a page (Node, video): createEngine({ width: 1280, height: 720 }), then drive it yourself:
//   engine.update(1 / 60); const rgba = await engine.renderFrameAsync();
//   or await engine.renderToMp4({ outputPath: 'out.mp4', durationSec: 4 })
```

`engine.backend` is `'webgpu' | 'webgl2' | 'software'` and `engine.supports(feature)` says what that backend draws; the complete page is `examples/3d/58-minimal-attach-loop.html`.

## 10. 3D Open-World Architecture: Engine Core vs. Composable Framework Kits (`physics3d` + `mod3d` + `ChunkStreamer3D` + `SpotLight` + `Ragdoll3D`)

Respect the strict 3-tier boundary when building 3D open-world games and live AI-editable 3D worlds:
1. **Engine Core (`pbr3d`, `entity`, `gltf`, `physics3d` Tier 1)**: Pure math, GPU pipelines, WebGPU `[0, 1]`-Z 6-plane frustum culling, `InstancedMeshRenderer` & `mergeStaticMeshes3D` static HLOD merging, Dual-Cascade (`cascades: 2`, `cascadeSplitRatio`) 3-axis texel-snapped directional shadows, 64 dynamic punctual lights (`PointLight` + cone `SpotLight`, `MAX_PUNCTUAL_LIGHTS_3D = 64`), half-res soft-knee HDR `Bloom` (`scene.bloom = { enabled: true }`), glTF `skins` `SkinnedMeshRenderer` + `Animator` (`crossFadeTo`, bone-masked `setLayer`) + analytical `solveTwoBoneIk3D` + 19-bone `retargetHumanoidClip` + `attachToHumanoidSocket`, `PhysicsWorld3D` (`raycast`, `overlapSphere`, crease-safe `moveAndSlideCapsule`, `RigidBody3D`, deduplicated `onCollision` impact events, 3×3 `BallSocketJoint3D`), non-destructive `deformGeometryByImpact3D`, and `engine.gc()` VRAM reclamation.
2. **Composable Framework Kits (`physics3d` Tier 2, `pbr3d` ocean helpers, `mod3d`)**: Replaceable building blocks built strictly on Tier 1 primitives — `CharacterMotor3D`, articulated 11-body humanoid `Ragdoll3D` (`createHumanoidRagdoll3D`), 4-wheel `RaycastVehicle3D` (`rollInfluence` anti-roll, `handbrakeSlipMultiplier` rear drift & `bindImpactDeformation` chassis denting), collision-aware `SpringArmCamera3D`, `evalGerstnerOcean3D` / `updateGerstnerOceanGeometry`, velocity-lookahead `ChunkStreamer3D` (streaming near `'active'` chunks and distant `'hlod'` merged blocks, with single-chunk `invalidateChunk` / `markPositionDirty` hot-rebuilds when dynamic models are spawned at runtime!), and `.dl` `DataSheet`-driven `PrefabRegistry3D` + capability-sandboxed `ModHost3D`.
3. **Game Business Logic**: Enter/exit state machines, weapon/combat mods, traffic/NPC AI, inventory/missions, and world rules live purely in game/mod code.

```ts
import {
  Camera, DirectLight, Entity, MeshRenderer, PhysicalMaterial3D,
  SpotLight, createEngine, solveTwoBoneIk3D,
} from '@holtjs/stage/entity';
import { createBoxGeometry } from '@holtjs/stage/pbr3d';
import {
  CharacterMotor3D, PhysicsWorld3D, RaycastVehicle3D, SpringArmCamera3D, createHumanoidRagdoll3D,
} from '@holtjs/stage/physics3d';
import { ChunkStreamer3D, ModHost3D, PrefabRegistry3D, mergeStaticMeshes3D } from '@holtjs/stage/mod3d';

const engine = await createEngine({ msaaSamples: 4 }); // then engine.attach(container) + engine.start(onFrame), as in section 9
const scene = engine.activeScene;
scene.sky = { sunGlow: 1.0 };
scene.bloom = { enabled: true, threshold: 0.95, intensity: 0.42, radius: 1.8 };
scene.shadows = { enabled: true, cascades: 2, frustumSize: 28, cascadeSplitRatio: 3.4, snapToTexels: true };
// Or, for an outdoor place 100-300 m across, one call instead of setting fog / camera.far / shadows by hand
// (the studio defaults hide everything past ~100 m; `SCENE_DEFAULTS_3D` lists every default with its value):
//   applyOutdoorScenePreset3D(scene, { follow: playerEntity });   // from '@holtjs/stage/entity'
// Scene kits (`Procedural...Renderer3D`) report where they are: `kit.describeShape({ space: 'world' })` gives bounds plus
// box / cylinder colliders; `kit.getPresetFacts()` gives real size, `baseY` (lowest point vs. origin) and `front` of the preset
// (`SCENE_KIT_PRESET_FACTS_3D` has all 90). `seed` varies camp / forge / harbor / market / observatory / quarry / siege.

// 1. Live-invalidatable ChunkStreamer3D (streams near active chunks + single-draw HLOD blocks; hot-rebuilds dirty chunks!):
const streamer = new ChunkStreamer3D({
  scene, engine, chunkSize: 48, activeRadius: 64, hlodRadius: 192,
  loadActiveChunk(coord) {
    const root = new Entity(`Chunk_${coord.key}`);
    return { root };
  },
  loadHlodChunk(coord) {
    const root = new Entity(`Hlod_${coord.key}`);
    root.addComponent(MeshRenderer).geometry = mergeStaticMeshes3D([
      { geometry: createBoxGeometry(8, 18, 8), position: [coord.centerX, 9, coord.centerZ] },
    ]);
    return { root };
  },
});
streamer.update([0, 0, 0], [0, 0, -12]);
// When an Agent or runtime tool spawns a new building at (x, z), rebuild ONLY that 1 chunk on the fly:
streamer.markPositionDirty(12, -36);

// 2. PhysicsWorld3D + 4-Wheel RaycastVehicle3D + SpotLight Headlights + Automatic Impact Chassis Denting:
const world = new PhysicsWorld3D();
world.addCollider({ id: 'ground', shape: { kind: 'box', halfExtents: [200, 0.5, 200] }, position: [0, -0.5, 0] });

const carRoot = scene.createRootEntity('Roadster');
const chassisMr = carRoot.addComponent(MeshRenderer);
chassisMr.geometry = createBoxGeometry(1.9, 0.7, 4.2);
chassisMr.material = new PhysicalMaterial3D({ color: 0xe11d48, metalness: 0.55, roughness: 0.24 });

const headlight = carRoot.createChild('HeadlightL').addComponent(SpotLight);
headlight.color = 0xfef9c3;
headlight.intensity = 18;
headlight.range = 34;
headlight.outerConeAngle = Math.PI / 5;

const vehicle = new RaycastVehicle3D({
  world, position: [0, 1.1, 0], chassisEntity: carRoot, rollInfluence: 0.2, handbrakeSlipMultiplier: 0.18,
  wheels: [
    { connectionPointLocal: [-0.9, -0.2, -1.3], radius: 0.34, restLength: 0.42, isFrontSteer: true, isDriven: true },
    { connectionPointLocal: [ 0.9, -0.2, -1.3], radius: 0.34, restLength: 0.42, isFrontSteer: true, isDriven: true },
    { connectionPointLocal: [-0.9, -0.2,  1.3], radius: 0.34, restLength: 0.42, isFrontSteer: false, isDriven: true, hasHandbrake: true },
    { connectionPointLocal: [ 0.9, -0.2,  1.3], radius: 0.34, restLength: 0.42, isFrontSteer: false, isDriven: true, hasHandbrake: true },
  ],
});
vehicle.bindImpactDeformation(carRoot, { maxDisplacement: 0.28, radius: 1.1 });

// 3. Declarative .dl Prefabs + Proximity Prompts + Seats + Sandboxed ModHost3D:
const prefabs = new PrefabRegistry3D({ scene, physicsWorld: world });
const modHost = new ModHost3D({ engine, scene, physicsWorld: world, prefabs });
```

**Rigid bodies (`RigidBody3D`, since `0.89.1`).** `world.addRigidBody({ shape, mass, position, velocity, friction, restitution })` with a `box`, `sphere` or `capsule` shape; step with `world.step(dt)` once per frame (it sub-steps at `1 / 120` s or finer by itself).

- A body loses energy at every contact, comes to rest and falls asleep (`body.isSleeping`); a sleeping body costs nothing. A contact, `applyImpulse` / `applyForce`, a velocity or pose you set, a removed or moved support, or `body.wake()` wakes it. `canSleep: false` on a body or `allowSleep: false` on the world switches sleeping off.
- The bounce of a pair is the *smaller* `restitution` of the two colliders (static colliders default to `0.15`, bodies to `0.2`), and only hits faster than `restitutionThreshold` (`1` m/s) bounce. To make a ball bouncy, raise the floor's `restitution` too.
- Friction of a pair is `sqrt(frictionA * frictionB)`. Spheres and capsules also have `rollingFriction` (`0.05`) so they stop rolling; set it to `0` for a ball that should roll on.
- Boxes collide with their real corners and faces and stack; a capsule collides as a capsule along its local `Y` axis.
- `world.onCollision(ev => ...)` reports each impact once, with the summed `impulse` and the pre-impact `relativeSpeed`.
