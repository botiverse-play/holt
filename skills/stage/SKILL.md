---
name: stage
description: Build zero-dependency WebGPU/WebGL2/Canvas2D 2D, 2.5D & 3D games, GPU SDF UIs, 3D open-world physics/vehicles & sandboxed 3D Mod Prefabs, StageKernel plugins, survival sandboxes, and zero-browser 60 FPS programmable videos/images with @holtjs/stage.
---

# Building 2D/2.5D/3D Games, WebGPU UI & 60 FPS Motion Compositing with `@holtjs/stage`

Use this skill whenever creating or modifying a browser 2D/2.5D/3D game, WebGPU/WebGL2 canvas UI, isomorphic Web + native `SDL3` GPUI desktop app or handheld game, 3D open-world / 4-biome splat-blended `TerrainRenderer3D` / biome-aware GPU wind-animated & trample-reactive `FoliageRenderer3D` (`createMeshSurfaceSampler3D`, `scatterTerrainFoliage3D`) / depth-refracted Gerstner `WaterRenderer3D` / zero-CPU camera-wrapped 3D rain, snow & splash `WeatherRenderer3D` / 5-ray aperture-occluded cinematic `LensFlare3D` / flat-TypedArray 8-bin SAH `O(log T)` `MeshBVH3D` (`buildMeshBvh3D`, `raycastMeshBvh3D`) / multi-material 3D CSG solid booleans (`csgUnion3D`, `csgSubtract3D`, `csgIntersect3D`) / 3D Voronoi convex mesh destruction (`fractureGeometry3D`, `DestructibleMesh3D`, `spawnVoronoiDebris3D`) / zero-WASM 3D iso-surface & metaball polygonizer (`MarchingCubesRenderer3D`, `extractIsoSurfaceGeometry3D`, `createMetaballGeometry3D`) / zero-MRT depth-reprojected camera `Scene.postProcessing.motionBlur` / `VRMSpringBone`-class 3D secondary hair, ear, tail & cape bone physics (`SpringBone3D`) / Newtonian 3D skeletal hit-reaction & off-center `(r × F)` recoil twist pose blending (`HitReaction3D`, `computeHitImpulseTorqueAxis3D`) / zero-GC 6-DOF 3D helicopter & VTOL rotorcraft cyclic flight, Cheeseman-Bennett ground-effect (`IGE`) & precision rooftop helipad auto-land controller (`HelicopterFlight3D`, `evaluateGroundEffectGain3D`, `createHelicopterFlightState3D`, `evaluateHelicopterFlightStep3D`) / parameterized 1-VBO 2-material 3D urban aviation & emergency service fleet kit (`ProceduralServiceCraftRenderer3D`, `createProceduralServiceCraftGeometry3D`, `computeServiceCraftFocalPointLocal3D` across `rescue-helicopter`, `patrol-cruiser`, `ambulance-van`, `delivery-scooter` & `broadcast-van`) / zero-extra-pass High-Velocity Radial Speed-Lines & Action Boost Streaks (`Scene.postProcessing.speedLines`, `evaluateSpeedLinesPattern3D`, `evaluateSpeedLinesCPU3D`) / zero-GC 3D Helbing & Molnár social-force sidewalk crowd & crosswalk signal-yielding pedestrian simulator (`PedestrianCrowd3D`, `PedestrianAgent3D`, `evaluateSocialForceSteering3D`) / parameterized 1-VBO 2-material 3D civic street furniture & rooftop helipad kit (`ProceduralCivicKitRenderer3D`, `createProceduralCivicKitGeometry3D`, `computeCivicFocalPointLocal3D` across `fire-hydrant-callbox`, `newsstand-vending`, `police-barricade-lightbar`, `phone-booth-kiosk` & `rooftop-helipad-beacon`) / zero-extra-pass convex Rain-On-Lens water droplet IOR refraction, sliding rivulets & oscillating windshield-wiper sweep (`Scene.postProcessing.rainLens`, `evaluateRainLensDroplet3D`, `evaluateRainLensCPU3D`) / zero-GC 3D multi-lane city road intersection, 6-stage synchronized traffic-signal cycle & Treiber Intelligent Driver Model (`IDM`) collision-free vehicle platoon controller (`TrafficNetwork3D`, `TrafficAgent3D`, `evaluateIdmCarFollowing3D`, `evaluateTrafficSignalCycle3D`) / parameterized 1-VBO 2-material 3D metro highway, overpass & transit intersection kit (`ProceduralTransitRenderer3D`, `createProceduralTransitGeometry3D`, `computeTransitFocalPointLocal3D` across `traffic-gantry`, `bus-shelter`, `toll-booth-barrier`, `overpass-pier` & `subway-entrance`) / zero-extra-pass Gen-3 P43 Night-Vision, FLIR Ironbow Thermal & 3D World-Depth LiDAR Rangefinder Scanner (`Scene.postProcessing.tacticalVision`, `evaluateTacticalVisionCPU3D`) / zero-GC 3D destructible structural support & gravity-cascade collapse graph (`StructuralSupportGraph3D`, `StructuralPiece3D`, `evaluateStructuralLoadPropagation3D`) / parameterized 1-VBO 2-material 3D East Asian pagoda, torii & courtyard sanctuary kit (`ProceduralPagodaRenderer3D`, `createProceduralPagodaGeometry3D`, `computePagodaFocalPointLocal3D` across `tiered-pagoda`, `torii-archway`, `bell-belfry`, `stone-lantern` & `koi-bridge`) / zero-extra-pass Edo Ukiyo-e polychrome woodblock & Sumi-e carbon ink-wash print stylization (`Scene.postProcessing.woodblock`, `evaluateWoodblockQuantize3D`, `evaluateWoodblockPrintCPU3D`) / EEVEE-style zero-MRT 1-bounce diffuse Screen-Space Global Illumination (`Scene.postProcessing.ssgi`, `evaluateScreenSpaceGiBounce3D`) / zero-GC 3D interactive hinged/sliding door, security shutter, elevator & proximity sensor actuator system (`SpatialActuator3D`, `SpatialTrigger3D`, `evaluateActuatorMotion3D`) / parameterized 1-VBO 2-material 3D nighttime cross-section apartment, fire-escape & neon urban block kit (`ProceduralUrbanBlockRenderer3D`, `createProceduralUrbanBlockGeometry3D`, `computeUrbanBlockFocalPointLocal3D` across `cutaway-apartment`, `fire-escape-stair`, `rooftop-hvac-watertank`, `neon-storefront` & `streetlamp-kiosk`) / zero-GC 3D conveyor-belt, inclined escalator, rotating turntable & moving-platform surface velocity carrier system (`SurfaceCarrier3D`, `SurfaceRider3D`, `Scene.sampleSurfaceCarriers3D`, `evaluateSurfaceCarrierMotion3D`, `evaluateSceneSurfaceCarriers3D`) / parameterized 1-VBO 2-material 3D clockwork library, scriptorium & grand archive kit (`ProceduralArchiveRenderer3D`, `createProceduralArchiveGeometry3D`, `computeArchiveFocalPointLocal3D` across `spiral-bookcase`, `lectern-codex`, `celestial-globe`, `printing-press` & `chandelier-candelabra`) / zero-extra-pass cathedral stained-glass & Voronoi mosaic tesserae stylization (`Scene.postProcessing.stainedGlass`, `evaluateVoronoiFacet3D`, `evaluateStainedGlassCPU3D`) / zero-GC 3D spatial force-field, vortex tornado, thermal updraft & directional wind-zone system (`ForceField3D`, `ForceFieldReceiver3D`, `Scene.sampleForceFields3D`, `evaluateForceFieldVector3D`, `evaluateSceneForceFields3D`) / parameterized 1-VBO 2-material 3D sky-port, airship gondola & mooring mast kit (`ProceduralAirshipPortRenderer3D`, `createProceduralAirshipPortGeometry3D`, `computeAirshipPortFocalPointLocal3D` across `zephyr-gondola`, `mooring-mast`, `wind-turbine-tower`, `aether-gasometer` & `boarding-gangway`) / zero-extra-pass rotated CMYK (`15°/75°/0°/45°`) comic-book & monochrome newspaper halftone dot screen (`Scene.postProcessing.halftone`, `evaluateHalftoneDotCoverage3D`, `evaluateHalftoneScreenCPU3D`) / zero-GC multi-pontoon 3D Archimedes hydrodynamic buoyancy & metacentric roll/pitch righting rig (`BuoyancyRig3D`, `evaluateSphericalCapSubmergence3D`, `evaluateMultiPontoonBuoyancy3D`) / parameterized 1-VBO 2-material 3D botanical conservatory & apothecary kit (`ProceduralConservatoryRenderer3D`, `createProceduralConservatoryGeometry3D`, `computeConservatoryFocalPointLocal3D` across `glasshouse-pavilion`, `alembic-distillery`, `raised-planter`, `apothecary-shelf` & `sundial-birdbath`) / zero-extra-pass 4-tier copperplate engraving & pen-and-ink crosshatching (`Scene.postProcessing.crosshatch`, `evaluateCrosshatchDensity3D`, `evaluateCrosshatchInkCPU3D`) / zero-GC analytical 3D mechanical linkage, gear-train, slider-crank piston & pendulum rig (`MechanicalLinkage3D`, `evaluateGearTrainAngle3D`, `evaluateSliderCrank3D`, `evaluateCamLifter3D`, `evaluatePendulumEscapement3D`) / parameterized 1-VBO 2-material 3D quarry, minecart railway & industrial derrick kit (`ProceduralQuarryRenderer3D`, `createProceduralQuarryGeometry3D`, `computeQuarryFocalPointLocal3D` across `minecart-ore`, `timber-trestle`, `crane-derrick`, `ore-crusher-hopper` & `signal-semaphore`) / zero-extra-pass 4-quadrant overlap Kuwahara oil-paint & watercolor stylization (`Scene.postProcessing.kuwahara`, `evaluateKuwaharaSectorWeights3D`) / 1-VBO 2-material analytical hyperbolic catenary cable, suspension-rope & strung-lantern system (`CatenaryCableRenderer3D`, `evaluateCatenaryPoint3D`, `computeCatenaryAttachmentPointsLocal3D`, `createCatenaryCableGeometry3D`) / parameterized 1-VBO 2-material 3D marketplace, tavern & town-square kit (`ProceduralMarketRenderer3D`, `createProceduralMarketGeometry3D`, `computeMarketFocalPointLocal3D` across `awning-stall`, `merchant-cart`, `fountain-basin`, `signpost-lantern` & `amphora-rack`) / zero-extra-pass 12-tap Gaussian-tapered Golden-Angle Vogel Tilt-Shift miniature diorama lens (`Scene.postProcessing.tiltShift`, `evaluateTiltShiftFactor3D`) / zero-GC SoA ballistic, homing & single-draw instanced 3D projectile system (`ProjectileSystem3D`, `solveBallisticLaunchVelocity3D`, `createProjectilePool3D`, `stepProjectiles3D` syncing hardware `InstancedMeshRenderer`) / parameterized 1-VBO 2-material 3D homestead, survival camp & village kit (`ProceduralCampRenderer3D`, `createProceduralCampGeometry3D`, `computeCampFocalPointLocal3D` across `campfire-tripod`, `ridge-tent`, `stone-well`, `work-bench` & `windmill-tower`) / zero-extra-pass HD-2D virtual pixelation & energy-compensated CRT scanline / Trinitron phosphor mask (`Scene.postProcessing.retroCrt`, `evaluateRetroCrtCPU3D`) / zero-GC centripetal arc-length 3D spline path-following, convoy & V-formation controller (`SplinePathFollower3D`, `createArcLengthSplineTable3D`, `evaluateSplineFrenetFrame3D`) / parameterized 1-VBO 2-material 3D medieval siege, castle defense & battlefield kit (`ProceduralSiegeRenderer3D`, `createProceduralSiegeGeometry3D`, `computeSiegeMuzzlePointLocal3D` across `ballista-turret`, `trebuchet-arm`, `battering-ram`, `watchtower-brazier` & `palisade-barricade`) / zero-extra-pass Kodak Vision3 / CineStill 800T red-phosphor emulsion film halation (`Scene.postProcessing.halation`, `evaluateFilmHalationCPU3D`) / zero-drift 3D procedural breathing, dihedral wing-flap & tail-undulation secondary vitality rig (`ProceduralVitality3D`, `evaluateVitalityWave3D`) / parameterized 1-VBO 2-material 3D steampunk foundry, forge & industrial alchemy kit (`ProceduralForgeRenderer3D`, `createProceduralForgeGeometry3D`, `computeForgeHearthPointLocal3D` across `anvil-block`, `blast-furnace`, `bellows-station`, `crucible-cauldron` & `waterwheel-mill`) / zero-extra-pass Technicolor ENR Bleach-Bypass, Sepia & Duotone film print grading (`Scene.postProcessing.duotone`, `evaluateDuotonePrintCPU3D`) / zero-GC SoA `O(N)` spatial-grid 3D Boids flocking, schooling & aerial swarm controller (`FlockController3D`, `createBoidsFlock3D`, `stepBoidsFlock3D` syncing hardware `InstancedMeshRenderer`) / parameterized 1-VBO 2-material 3D celestial observatory & astral apparatus kit (`ProceduralObservatoryRenderer3D`, `createProceduralObservatoryGeometry3D`, `computeObservatoryFocalPointLocal3D` across `armillary-sphere`, `brass-telescope`, `orrery-planetarium`, `sundial-pedestal` & `astrolabe-monolith`) / zero-extra-pass `8×8` Bayer ordered dithering & stylized color quantization (`Scene.postProcessing.dithering`, `evaluateBayer8x8Threshold3D`, `evaluateOrderedDitherCPU3D`) / zero-keyframe phase-locked multi-leg creature, arachnid & mech terrain-stepping gait (`ProceduralGait3D`, `computeCanonicalGaitPhases3D`, `evaluateGaitPhaseFootTarget3D`) / parameterized 1-VBO 2-material 3D nautical & dockside harbor kit (`ProceduralHarborRenderer3D`, `createProceduralHarborGeometry3D`, `computeHarborAnchorPointLocal3D` across `wooden-pier`, `sailboat-hull`, `lighthouse-beacon`, `iron-anchor` & `mooring-bollard`) / zero-extra-pass accessibility Color-Vision Deficiency simulation & opponent-channel Daltonization (`Scene.postProcessing.colorBlindness`, `evaluateColorBlindnessCPU3D`) / arbitrary-length `N`-bone constrained FABRIK chain IK (`ChainIk3D`, `solveFabrikChain3D`) / parameterized 1-VBO 2-material 3D bioluminescent & botanical flora kit (`ProceduralFloraRenderer3D`, `createProceduralFloraGeometry3D`, `computeFloraApexPointLocal3D` across `glowing-mushroom`, `coral-cluster`, `bamboo-clump`, `desert-cactus` & `crystal-lotus`) / zero-extra-pass 5-tap headroom-clamped Contrast-Adaptive Sharpening (`Scene.postProcessing.sharpen`, `evaluateCasSharpenCPU3D`) / upper-body two-bone hand reach & wrist grip alignment IK (`HandReachIk3D`, `evaluateArmReachIk3D`) / parameterized 1-VBO 2-material 3D dungeon & mechanical interactive prop kit (`ProceduralMechanismRenderer3D`, `createProceduralMechanismGeometry3D`, `computeMechanismHandlePointLocal3D` across `treasure-chest`, `lever-pedestal`, `cogwheel-gear`, `portcullis-gate` & `obelisk-totem`) / zero-extra-pass Brown-Conrady cinema barrel/pincushion lens distortion (`Scene.postProcessing.lensDistortion`, `evaluateBrownConradyUv3D`) / constrained multi-bone skeletal Look-At & Aim-Twist tracking (`LookAtIk3D`, `evaluateConstrainedLookAtQuat3D`) / procedural 1-VBO 2-material 3D sanctuary & ruin environment prop kit (`ProceduralPropRenderer3D`, `createProceduralPropGeometry3D` across `stone-bridge`, `fluted-column`, `ruined-pillar`, `brazier-pedestal` & `barrel-crate`) / zero-extra-pass 2-tap trilinear 3D Color-Grading `.cube` LUTs & cinema presets (`parseCubeLut3D`, `encodeCubeLut3D`, `createCinemaLut3D`, `Scene.postProcessing.colorGrading.lut`) / uneven-terrain & staircase two-bone foot/pelvis ground-snap IK (`FootGroundIk3D`, `evaluateFootGroundIk3D`, `computeFootSlopeAlignmentQuat3D`) / procedural 1-VBO 2-material 3D geological rock, stratified cliff, slate, hexagonal columnar basalt & radiating crystal cluster kit (`ProceduralRockRenderer3D`, `createProceduralRockGeometry3D`) / zero-extra-pass log-luminance camera eye-adaptation `AutoExposure` (`Scene.postProcessing.autoExposure`, `evaluateSceneMeteredLuminance3D`, `stepAutoExposureEv3D`) / procedural 1-VBO 3-material modular building, vaulted archway, colonnade & staircase kit (`ModularBuildingRenderer3D`, `createModularBuildingGeometry3D`, `createStaircaseGeometry3D`) / zero-extra-pass anamorphic cinema streak & 21-bit tinted HDR `Bloom` (`Scene.bloom.anamorphic`, `Scene.bloom.tint`) / procedural 2D-profile spline sweep & multi-material 3D road/causeway/wall builder (`SplineTrackRenderer3D`, `createProfileSweepGeometry3D`, `createRoadTrackGeometry3D`) / Three.js `r17x`-parity `AgX` & Khronos PBR `Neutral` filmic tone-mapping (`postProcessing.toneMapping = 'agx' | 'neutral'`) / zero-MRT Halton `(2, 3)` subpixel Temporal Anti-Aliasing (`Scene.postProcessing.taa` with `YCoCg` 3×3 variance clamping & Catmull-Rom history reprojection) / deterministic Golden-Angle (`137.5°`) 1-VBO multi-material 3D botanical tree & deadwood generator (`ProceduralTreeRenderer3D`, `createProceduralTreeGeometry3D`) / zero-DOM 3D spatial world-to-viewport HUD, nameplate & offscreen compass waypoint projector (`SpatialHudAnchor3D`, `computeSpatialHudAnchor3D`, `Scene.evaluateSpatialHudAnchors3D`) / screen-space anti-aliased & dashed `FatLineRenderer3D` / zero-WASM compliant XPBD 3D cloth/flag/cape `ClothRenderer3D` (`createClothSimulation3D`) / Garland-Heckbert QEM 3D mesh simplification & Auto-LOD (`simplifyGeometry3D`, `generateAutoLodChain3D`, `LODGroup.buildAutoLod`) / zero-UV-stretch 3-axis Triplanar PBR (`createTriplanarMaterial3D`, `PhysicalMaterial3D.triplanar`) / single-draw GPU-instanced 3D sprite/impostor `BillboardBatchRenderer3D` / horizon-based `GTAO` (`ssao.mode = 'gtao'`) + Jimenez multi-bounce color bleeding / Fresnel-softened `VolumetricSpotCone3D` Tyndall beams & 360° capsule `TubeLight` / zero-extra-pass cinema `chromaticAberration` + `splitToning` + `filmGrain` / automatic zero-black-screen Canvas2D 3D software fallback (`renderScene3DFallbackRgba`) / 3D Catmull-Rom motion ribbon `TrailRenderer3D` / L2 9-band Spherical Harmonics `LightProbe3D` & per-pixel trilinear `LightProbeVolume3D` GI / vehicle / humanoid or quadruped character (hardware GPU vertex skinning & morph storage via `SkinnedMeshRenderer.gpuSkinning = true`) / GPU-driven animated skeletal crowd (`InstancedCrowdRenderer3D`) / live AI agent NPC (`@holtjs/stage/agent`) / multi-floor `NavMesh3D` sandbox, multi-material `Geometry3D.groups` (`mergeSubMeshGeometries3D`) + conservative solid-box `Occluder3D` culling / custom WGSL shader / WebGPU compute / GPU-driven `drawIndexedIndirect` instance culling / glTF `EXT_mesh_gpu_instancing` / `anisotropy`+`sheen`+`iridescence`+`subsurface` PBR / physical Rayleigh+Mie atmospheric sky & volumetric FBM cloud dome (`Scene.sky`) / per-entity & per-instance silhouette selection `Outline3D` (with occluded X-ray & depth-edge ink) / live box-parallax `ReflectionProbe3D` / zero-MRT Screen-Space Reflections (`SSR`) & physical atmospheric height-fog (`Scene.fog`) / physical thin-lens Bokeh `DoF` / 3D beveled extruded & analytical SDF `TextRenderer3D` / interactive 3D `TransformControls3D` & debug gizmo helpers / screen-space post-processing / offscreen `RenderTarget3D` portal / `PlanarReflector3D` mirror / 3D binaural spatial audio simulation, `.dl` branching story / dialogue / quest sequence, survival sandbox, automated `InputTimeline` / `CameraDirector` sequence, or headless 60 FPS alpha-overlay & video compositing pipeline built on `@holtjs/stage` (`v0.74.0`, 38 subpaths). For end-to-end programmatic/explainer video production, also load `stage-video`.

For the exhaustive exported symbol list across all 38 subpaths, see [references/subpaths.md](references/subpaths.md).

## 1. Install & Choose from the 38 Subpaths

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
| Dense TypedArray `SoaWorld` ECS, depth sort, 2.5D `DepthBand`s | `@holtjs/stage/ecs` | Yes |
| Single-row prosodic subtitle splitter, RMS waveform breath-valley aligner & boxless `mountSubtitleOverlay` | `@holtjs/stage/subtitles` | Yes |
| WebGPU 3D SDF ray-marcher & XPBD soft-rope solver (`createXpbdRopeSolver3D`) | `@holtjs/stage/sdf3d` | Yes |
| Declarative 3D PBR, custom WGSL `ShaderMaterial3D` & `PhysicalMaterial3D.shaderHook`, 4-biome splat-blended heightfield terrain (`createTerrainGeometry3D`, `createTerrainMaterial3D`, `raycastTerrain3D`), depth-refracted Trochoidal Gerstner water (`createWaterMaterial3D`, `evaluateGerstnerWave3D`), multi-material sub-meshes (`Geometry3D.groups`, `mergeSubMeshGeometries3D`), conservative 5-plane solid-box occlusion culling (`OccluderBox3D`, `isSphereOccludedByBox3D`), heterogeneous multi-geometry single-draw GPU `BatchedMesh3D`, studio `RectAreaLight3D` (`computeRectAreaLight3D`), zero-MRT Contact Shadows & Volumetric God-Rays (`computeSunScreenProjection3D`), WebGPU `@compute` (`createComputeKernel3D`, `StorageBuffer3D`, zero-copy `gpuInstanceBuffer`/`gpuVertexBuffer`), `normalMap` (`bakeNormalMapFromHeight3D`) & `aoMap`, `InstancedMesh3D`, `mergeStaticMeshes3D` HLOD, Dual-Cascade (`cascades: 2`) PCF shadows, 64 `PointLight3D`/`SpotLight3D`s, HDR `Bloom`, 2-pass physical glass, `deformGeometryByImpact3D`, `gc()` & `renderPbrSceneToMp4` | `@holtjs/stage/pbr3d` | Yes |
| Unified 2D+3D `Entity`/`Component`/`Script` (with 3D `onPointerEnter`/`Leave`/`Move`/`Down`/`Up`/`onClick` bubbling + `UICanvas` barrier), `TerrainRenderer3D` (`sculptCircle`, `paintSplatCircle`, `toHeightfieldOptions`), `WaterRenderer3D` (`sampleWave`, `sampleSurfaceY`), `Occluder3D`, `MeshRenderer` (`materials` sub-meshes), engine-level `CameraDirector3D` (OTS dialogue rigs, Catmull-Rom spline dollies, trauma shake, `2.39:1` letterbox, smooth gameplay handoff) & damped `OrbitControls3D` + `TransformControls3D`, `scene.pick3D`/`raycast3D`, `engine.createComputeKernel`/`createStorageBuffer`, `ShaderMaterial3D`, `SpotLight`, `RectAreaLight` + `RectAreaLightHelper3D`, `BatchedMeshRenderer3D`, `InstancedCrowdRenderer3D`, `Scene.shadows.contactShadows`, `Scene.postProcessing.godRays`/`ssr`/`dof`/`outline`, `Scene.sky`, `Scene.fog`, `Scene.bloom`, `InstancedMeshRenderer` (`gpuInstanceBuffer`), GPU-skinned `SkinnedMeshRenderer` + 19-bone humanoid & 20-bone quadruped retargeting, analytical `solveTwoBoneIk3D`, `Animator` (`crossFadeTo`, bone-masked `setLayer`), batched `SpriteRenderer`, 3-mode `UICanvas` & `engine.gc()` | `@holtjs/stage/entity` | Yes |
| Zero-dependency glTF 2.0 / `.glb` loader (with `normalTexture`, `occlusionTexture`, `skins` skeletal skinning & `KHR_lights_punctual` `spot` lights), encoder & pure-TS PNG codec (`loadGltfIntoScene`) | `@holtjs/stage/gltf` | Yes |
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

const engine = await createEngine({ width: 1280, height: 720, msaaSamples: 4 });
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

engine.update(1 / 60);
const rgba = await engine.renderFrameAsync(); // or await engine.renderToMp4({ outputPath: 'out.mp4', durationSec: 4 })
```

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

const engine = await createEngine({ width: 1280, height: 720, msaaSamples: 4 });
const scene = engine.activeScene;
scene.sky = { sunGlow: 1.0 };
scene.bloom = { enabled: true, threshold: 0.95, intensity: 0.42, radius: 1.8 };
scene.shadows = { enabled: true, cascades: 2, frustumSize: 28, cascadeSplitRatio: 3.4, snapToTexels: true };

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
