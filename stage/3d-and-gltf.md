# 3D PBR, glTF, Physics & Mod-Kernel

> Unified 2D/3D Entity-Component-Script scene graph (@holtjs/stage/entity), Dual-Cascade CSM shadows, 64 dynamic PointLight/SpotLights & HDR Bloom (@holtjs/stage/pbr3d), zero-dependency glTF 2.0 & skins skeletal pipeline (@holtjs/stage/gltf), Animator crossfades, bone-masked layers, Two-Bone IK & 11-body Ragdoll3D, 3D PhysicsWorld3D + RaycastVehicle3D impact denting (@holtjs/stage/physics3d), and live-invalidatable ChunkStreamer3D HLOD & sandboxed 3D Prefab Mod-Kernel (@holtjs/stage/mod3d).

- Canonical URL: https://holt.js.org/stage/3d-and-gltf/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/3d-and-gltf.md

---

`@holtjs/stage` (`v0.89.32`) ships a zero-dependency 3D rendering, zero-copy 60/120Hz `GPUCanvasContext` swapchain presentation (`engine.renderToCanvas`), automatic `WebGPU → WebGL2 → 2D Software` 3-tier negotiation, custom WGSL & `#version 300 es` GLSL shader & WebGPU `@compute`, glTF 2.0 asset, physics, and live agent-editable world-streaming stack that runs identically in browser `navigator.gpu` / `WebGL2` and headlessly in **Bun** and **Node.js** via native WebGPU (`wgpu-native` Metal / Vulkan / DX12 and Dawn), while adding **`0.0 kB`** to the core 2D root barrel when unused.

## Architectural Boundary: Engine Core vs. Composable Framework Kits vs. Game Logic

`@holtjs/stage` separates low-level 3D engine guarantees from optional gameplay building blocks across three strict tiers:

| Tier | Subpaths & Primitives | Responsibility |
|---|---|---|
| **1. Engine Core** | `./pbr3d`, `./entity`, `./gltf`, `./physics3d` (`PhysicsWorld3D`, `PhysicsCollider3D`, `RigidBody3D`, `BallSocketJoint3D`) | Pure math, WGSL pipelines, WebGPU `[0, 1]`-Z 6-plane frustum culling, hardware `InstancedMeshRenderer` & `mergeStaticMeshes3D` single-draw HLOD merging, Dual-Cascade (`cascades: 2`) 3-axis texel-snapped PCF shadows, 64 dynamic `PointLight` + cone `SpotLight`s + half-res HDR `Bloom`, glTF `skins` `SkinnedMeshRenderer` + `Animator` crossfade/masked layers + analytical `solveTwoBoneIk3D` + 19-bone `retargetHumanoidClip` & sockets, `raycast` / `overlapSphere` / crease-safe `moveAndSlideCapsule`, `RigidBody3D` + deduplicated `onCollision` impact events, 3×3 `BallSocketJoint3D`, non-destructive `deformGeometryByImpact3D`, and `engine.gc()` GPU VRAM reclamation. |
| **2. Composable Framework Kits** | `./physics3d` (`CharacterMotor3D`, `Ragdoll3D`, `RaycastVehicle3D`, `SpringArmCamera3D`), `./pbr3d` (`evalGerstnerOcean3D`, `updateGerstnerOceanGeometry`), `./mod3d` (`ChunkStreamer3D`, `PrefabRegistry3D`, `ModHost3D`) | Thin, tree-shakeable, replaceable kits built strictly on Tier 1 primitives: capsule locomotion, 11-body / 10-joint humanoid `Ragdoll3D` (`createHumanoidRagdoll3D`), 4-wheel raycast suspension vehicles (`rollInfluence` anti-roll, rear handbrake slip & `bindImpactDeformation` chassis denting), wall-pull-in orbit cameras, analytical Gerstner ocean surface/buoyancy helpers, velocity-lookahead `ChunkStreamer3D` (with live single-chunk `invalidateChunk` / `markPositionDirty` hot-rebuilds), and `.dl` `DataSheet` 3D prefabs (`ProximityPrompt`, `Seat`, zero-reset hot-reload, capability-sandboxed `ModHost3D`). |
| **3. Game Business Logic** | User application & Mod code | Enter/exit vehicle state machines, weapon/combat mods, traffic/pedestrian AI, inventory/missions, minimaps, and genre gameplay rules. |

---

## 1. Unified 2D + 3D `Entity-Component-Script` Scene Graph (`@holtjs/stage/entity`)

Rather than separating 2D sprites, 3D meshes, and in-world UI across incompatible trees, `@holtjs/stage/entity` makes **`Entity`** (paired with an always-present quaternion/Euler **`Transform`**) the single spatial unit of the engine:

- **Hierarchy & Deep Cloning**: `scene.createRootEntity(name)`, `entity.createChild(name)`, slash-delimited `findByPath('Rig/Arm/Hand')`, hierarchical `isActive` / `isActiveInHierarchy`, and `entity.clone()` (automatically re-binding cloned `Animator` tracks to cloned child entities).
- **Deterministic `Script` Lifecycle**: Extend `Script` and hook `onAwake()` → `onEnable()` → `onStart()` → `onUpdate(dt)` → `onLateUpdate(dt)` → `onDisable()` → `onDestroy()`. Active components live in O(1) `DisorderedArray<T>` swap-remove pools with zero per-frame recursive hierarchy walks.
- **Mixed 3D `MeshRenderer` + 2D `SpriteRenderer` + 3-Mode `UICanvas`**:
  - `MeshRenderer` and `LineRenderer` render 3D PBR geometry and debug/wireframe primitives.
  - `SpriteRenderer` (`'simple' | 'sliced' | 'tiled'`) places 2D sprites and HD-2D billboards (`billboard: 'y-axis' | 'spherical'`) directly inside 3D space, dynamically batching compatible world sprites (`SpriteBatchPool`) and casting exact pixel-silhouette shadows onto 3D floors (`alphaMode: 'MASK' | 'BLEND'`).
  - `UICanvas` renders declarative `./flex` trees in `'screen-overlay'`, `'screen-camera'`, or diegetic 3D `'world-space'` mode with dirty-flag texture caching.

```ts
import {
  Camera,
  DirectLight,
  MeshRenderer,
  PhysicalMaterial3D,
  PointLight,
  Script,
  SpriteRenderer,
  createEngine,
} from '@holtjs/stage/entity';
import { createBoxGeometry, createSphereGeometry } from '@holtjs/stage/pbr3d';

class Turntable extends Script {
  override onUpdate(dt: number): void {
    this.transform.rotateY(dt * 0.8);
  }
}

const engine = await createEngine({ width: 1280, height: 720, msaaSamples: 4 });
const scene = engine.activeScene;

// Camera & directional shadow-casting sun
const cam = scene.createRootEntity('MainCamera');
cam.transform.setPosition(0, 3.4, 7.6);
cam.addComponent(Camera).lookAtTarget = [0, 1.0, 0];

const sun = scene.createRootEntity('Sun');
sun.transform.setPosition(5, 8, 4).lookAt([0, 0, 0]);
const sunLight = sun.addComponent(DirectLight);
sunLight.castShadow = true;
sunLight.intensity = 2.4;

// Warm accent point light
const lantern = scene.createRootEntity('Lantern');
lantern.transform.setPosition(-2.0, 1.8, 1.2);
const pt = lantern.addComponent(PointLight);
pt.color = 0xffa94d;
pt.intensity = 3.2;
pt.range = 8.0;

// Pedestal + refractive glass sphere
const pedestal = scene.createRootEntity('Pedestal');
pedestal.transform.setPosition(0, 0.5, 0);
pedestal.addComponent(Turntable);
const boxMr = pedestal.addComponent(MeshRenderer);
boxMr.geometry = createBoxGeometry(1.6, 1.0, 1.6);
boxMr.material = new PhysicalMaterial3D({ color: 0x334155, roughness: 0.42, metalness: 0.15 });

const orb = pedestal.createChild('GlassOrb');
orb.transform.setPosition(0, 1.2, 0);
const orbMr = orb.addComponent(MeshRenderer);
orbMr.geometry = createSphereGeometry(0.62, 48, 32);
orbMr.material = new PhysicalMaterial3D({
  color: 0x7dd3fc,
  transmission: 0.94,
  ior: 1.45,
  roughness: 0.04,
  thickness: 1.1,
});

// Optional 2D billboard sprite standing in the same shadowed 3D scene
const guard = scene.createRootEntity('Guard2D');
guard.transform.setPosition(-1.8, 0, 1.4);
const spr = guard.addComponent(SpriteRenderer);
spr.texture = { width: 32, height: 32, data: guardRgba8, filter: 'nearest' };
spr.pivot = [0.5, 0];
spr.billboard = 'y-axis';

engine.update(1 / 60);
const rgbaPixels = await engine.renderFrameAsync();
```

---

## 2. Zero-Dependency glTF 2.0 & Binary `.glb` Pipeline (`@holtjs/stage/gltf`)

`@holtjs/stage/gltf` loads and encodes standard glTF 2.0 scenes across browsers, Bun, and Node.js with zero external dependencies and a built-in pure-TypeScript RFC-2083 PNG encoder/decoder:

- **Loading & Instantiation**: `loadGltfIntoScene(scene, urlOrPath)`, `loadGltfFromBytes(bytes)`, `loadGltfUrl(url)`, `loadGltfFile(path)`, `instantiateGltf(scene, doc)`, plus binary `parseGlb` and `encodeGlb` round-tripping.
- **PBR Materials & Extensions**: Supports `pbrMetallicRoughness` (`baseColorTexture`, `metallicRoughnessTexture`), `emissiveTexture`, `OPAQUE` / `MASK` / `BLEND` alpha modes, `doubleSided`, interleaved `byteStride` & `sparse` accessors, `COLOR_0` vertex colors, automatic smooth normal synthesis, and `KHR_materials_transmission`, `KHR_materials_ior`, `KHR_materials_volume`, `KHR_materials_clearcoat`, `KHR_materials_emissive_strength`, `KHR_materials_unlit`, `KHR_texture_transform`, and `KHR_lights_punctual`.
- **Keyframe Animation**: Instantiates glTF `animations` into `Animator` components supporting `STEP`, `LINEAR`, and `CUBICSPLINE` TRS tracks.

```ts
import { encodeGlb, loadGltfIntoScene } from '@holtjs/stage/gltf';

const loaded = await loadGltfIntoScene(scene, './assets/vehicle.glb');
loaded.root.transform.setPosition(0, 0, -2.5);

// Play embedded glTF TRS animation clips if present:
loaded.animator?.play(loaded.clipNames[0]);

// Clone an entire instantiated hierarchy (re-binding cloned Animator tracks automatically):
const secondVehicle = loaded.root.clone();
secondVehicle.transform.setPosition(3.2, 0, -2.5);
```

---

## 3. 4-Pass HDR WebGPU PBR, Glass Refraction & Procedural Geometry (`@holtjs/stage/pbr3d`)

Underneath `@holtjs/stage/entity` (or usable directly via declarative `Scene3D` / `Mesh3D`), `createWebGpuPbrRenderer` runs a 16-bit linear HDR (`rgba16float` + `4× MSAA` + `depth32float`) pipeline:

1. **Pass 0 — Directional PCF Shadow Map (`1024×1024`)**: Light-space depth pass with alpha-cutout discard so `MASK` meshes and 2D billboard sprites cast crisp silhouette shadows, sampled via 9-tap PCF.
2. **Pass 1 — Studio IBL, Opaque/Cutout Cook-Torrance GGX & Concave Glass Back-Faces**: Evaluates metallic-roughness + Clearcoat BRDF across directional lights, attenuated point lights, and a pre-integrated `RoomEnvironment` IBL, recording linear camera depth for transmission rays.
3. **Pass 2 — Snell's Law Physical Glass Front-Faces, Alpha-Blend & 3D Lines**: Refracts view rays (`refract(-V, N, 1 / ior)`) with Beer-Lambert volume absorption, 5-tap dispersion, and 8-tap foreground occluder halo rejection.
4. **Pass 3 — ACES Filmic Tone-Mapping & sRGB Output**: Presents directly to `<canvas>` or streams synchronous readback frames into `ffmpeg` (`renderPbrSceneToMp4`).

Built-in procedural generators include `createBoxGeometry`, `createSphereGeometry`, `createCapsuleGeometry`, `createPlaneGeometry`, `createTorusGeometry`, `createTorusKnotGeometry`, `createTubeGeometry`, `createParametricSurfaceGeometry`, `createBraidedRopeGeometry`, `createGeodesicCageLines`, and `createWireBoxLines3D`, plus singularity-free Darboux surface rigging via `transform.orientOnManifold(point, forwardHint, manifold, normalOffset)`.

---

## 4. WGSL 3D SDF Ray-Marching & XPBD Soft-Rope Physics (`@holtjs/stage/sdf3d`)

For smooth implicit booleans and deformable cables, `@holtjs/stage/sdf3d` provides:

- **GPU 3D SDF Ray-Marcher (`createWebGpuSdfRenderer`, `renderSdfSceneToMp4`)**: Composable WGSL signed-distance primitives, smooth booleans, analytical normals, soft shadows, ambient occlusion, and a 2-level ray-capsule BVH (`traceSoftRopeBvh`) with 3-ply braided cord shading (`shadeBraidedSoftRope`).
- **First-Principles 3D XPBD Soft-Rope Solver (`createXpbdRopeSolver3D`)**: Zero-compression asymmetric stretch compliance, Cosserat bending suppleness, Signorini unilateral SDF contact projection, Coulomb static/kinetic friction cone, continuous winch payout, and coupled mesh indentation (`deformGeometryByRopeContact`).

```ts
import { createBraidedRopeGeometry } from '@holtjs/stage/pbr3d';
import { createXpbdRopeSolver3D, evalSdfSphere, finiteDifferenceSdfSample } from '@holtjs/stage/sdf3d';

const rope = createXpbdRopeSolver3D({
  particleCount: 40,
  restLength: 2.8,
  substeps: 8,
  constraintIterations: 12,
  radius: 0.045,
  staticFriction: 0.42,
  kineticFriction: 0.28,
  sdf: (x, y, z) => finiteDifferenceSdfSample((px, py, pz) => evalSdfSphere(px, py, pz, [0, 0.8, 0], 0.75), x, y, z),
});

rope.pin(0, [-1.2, 1.8, 0]);
rope.step(1 / 60);

const ropeMeshGeometry = createBraidedRopeGeometry(rope.positions, { radius: 0.045, radialSegments: 12 });
```

---

## 5. Dual-Cascade Shadows, 64 Dynamic Lights, HDR `Bloom`, `InstancedMeshRenderer` & `engine.gc()`

For large outdoor worlds, nighttime city boulevards, and urban blocks, `@holtjs/stage/pbr3d` and `@holtjs/stage/entity` eliminate draw-call bottlenecks, shadow swimming, and punctual light caps:

- **Dual-Cascade Directional Shadow Maps (`cascades: 1 | 2`, `cascadeSplitRatio`)**: Renders both a tight near-field `1024×1024` orthographic cascade (`Pass 0A`) for crisp character/vehicle contact shadows and a wide far-field `1024×1024` cascade (`Pass 0B` `shadowColorFarTex`) for distant city skylines. All 3 light-space axes `(u, v, w)` snap to exact `2 * frustumSize / 1024` shadow-texel steps (`0.0` sub-texel swimming under moving cameras), blending smoothly across the cascade seam via `smoothstep` 9-tap PCF.
- **64 Dynamic Punctual Lights (`PointLight` + Cone `SpotLight`, `MAX_PUNCTUAL_LIGHTS_3D = 64`) & Half-Res Soft-Knee HDR `Bloom` (`scene.bloom`)**:
  - Packs up to 64 active omnidirectional `PointLight`s (neon storefronts, brake lights, explosions) and directional cone `SpotLight`s (car headlight beams, streetlamps, flashlights — `direction`, `innerConeAngle`, `outerConeAngle`, also auto-instantiated from glTF `KHR_lights_punctual` `'spot'`) into an auxiliary `extFrameUbo` uniform buffer.
  - `scene.bloom = { enabled: true, threshold: 0.9, knee: 0.45, intensity: 0.48, radius: 1.8 }` runs 3 half-resolution (`width/2 × height/2`) soft-knee luminance prefilter and separable 9-tap Gaussian blur passes prior to ACES Filmic sRGB tone-mapping.
- **WebGPU `[0, 1]`-Z 6-Plane Frustum Culling & Hardware `InstancedMeshRenderer`**: Culls off-camera meshes and per-instance bounding spheres while packing off-camera shadow casters into the tail `[camVis..totalPacked)` of the instance VBO so tall towers behind the camera still cast shadows onto the street ahead.
- **Gerstner Ocean Surface &Deterministic GPU VRAM `engine.gc(maxIdleFrames)`**: Evaluates multi-swell trochoidal waves (`evalGerstnerOcean3D`, `updateGerstnerOceanGeometry`, `createOceanMaterial3D`) and reclaims idle GPU buffers/textures via `WeakRef` + frame-stamp tracking.

---

## 6. glTF 2.0 `skins`, `Animator` Crossfade & Masked Layers, Analytical Two-Bone IK & Humanoid Retargeting

`@holtjs/stage/gltf` and `@holtjs/stage/entity` natively support full multi-layer character animation and runtime procedural IK:

- **`SkinnedMeshRenderer` & `.glb` `skins`**: `loadGltfIntoScene` parses `JOINTS_0`, `WEIGHTS_0`, and `gltf.skins` (`inverseBindMatrices`, `joints`, `skeleton`), evaluates 4-weight linear-blend skinning with dirty-pose skipping, and automatically re-binds cloned `SkinnedMeshRenderer` joints onto cloned skeletons during `entity.clone()`.
- **Clip Crossfading & Bone-Masked Multi-Layer Animation (`Animator.crossFadeTo`, `setLayer`, `crossFadeLayer`)**: Blends locomotion transitions smoothly via shortest-arc `quatSlerp` (`anim.crossFadeTo('run', 0.25)`) and overlays independent upper-body aiming, waving, or recoil clips onto specific bone subtrees (`anim.setLayer(1, { clipName: 'aimUpper', maskSubtree: spineBone, weight: 1.0 })`) without disturbing lower-body stride phase.
- **Orientation-Agnostic Analytical Two-Bone IK (`solveTwoBoneIk3D`)**: Solves exact law-of-cosines root/mid joint world and local rotations (`solveTwoBoneIk3D(upperArm, lowerArm, hand, targetWorldPos, poleWorldPos)`) for foot-on-stair planting and two-handed steering-wheel / foregrip alignment across any rig bind-pose bone axis (`+X`, `-Y`, `+Y`, `+Z`).
- **19-Bone Humanoid Auto-Detection, Retargeting & Sockets (`detectHumanoidBoneMap`, `retargetHumanoidClip`, `attachToHumanoidSocket`)**: Recognizes standard humanoid joints across DCC, VRM, and mocap naming conventions, scales hip stride proportionally without stretching limbs, and attaches props directly to named bone sockets (`'hand_r'`, `'head'`, `'chest'`).

---

## 7. 3D Physics Core, Joints, 11-Body `Ragdoll3D`, Impact Events & Vehicle Chassis Denting (`@holtjs/stage/physics3d`)

`@holtjs/stage/physics3d` (`22.6 kB` gzip, zero DOM) pairs a Tier 1 collision/joint/dynamics solver with Tier 2 locomotion, ragdoll, vehicle, and chase-camera kits:

- **Tier 1 `PhysicsWorld3D`, `onCollision` Contact Events & `BallSocketJoint3D`**:
  - Supports `box` (axis-aligned & arbitrary quaternion OBB), `sphere`, `capsule`, and bilinear `heightfield` colliders, `raycast`, `overlapSphere`, multi-plane crease-safe `moveAndSlideCapsule` (`maxSlopeDeg`, `stepOffset`, `groundSnap`), and sequential-impulse `RigidBody3D` dynamics.
  - Emits deduplicated per-pair `CollisionContactEvent3D` callbacks (`world.onCollision`, `body.onCollision` -> `worldPoint`, `worldNormal`, `impulse`, `relativeSpeed`) above `minCollisionEventSpeed`.
  - Solves analytical `3×3` coupled translational + rotational `BallSocketJoint3D` constraints (`world.addJoint`) with anatomical swing-cone limits (`maxConeAngleRad`) and `collideConnected: false` adjacent-limb filtering.
- **Tier 2 `CharacterMotor3D`, Articulated Humanoid `Ragdoll3D`, `RaycastVehicle3D` (`bindImpactDeformation`) & `SpringArmCamera3D`**:
  - `createHumanoidRagdoll3D({ world, rootEntity })`: Auto-builds an **11-body / 10-joint** articulated humanoid ragdoll directly from any `detectHumanoidBoneMap` rig — transitioning seamlessly from animated gameplay on impact (`ragdoll.activate({ initialVelocity, hitImpulse, hitWorldPoint })`), writing simulated poses back to the hierarchical skeleton (`ragdoll.syncToSkeleton()`), and recovering back to upright gameplay (`ragdoll.deactivate({ snapRootToPelvisXZ: true })`).
  - `RaycastVehicle3D` + `bindImpactDeformation`: 4-wheel raycast suspension with continuous rigid-body velocity damping, axle anti-roll sway bars, `rollInfluence` anti-roll, `handbrakeSlipMultiplier` rear drift, and non-destructive chassis mesh denting (`vehicle.bindImpactDeformation(carRoot, { radius: 1.2, maxDisplacement: 0.35 })` + `resetDeformedGeometry3D` repair, leaving physics OBB colliders 100% intact).
  - `SpringArmCamera3D`: Collision-probed orbit chase camera with instant occlusion pull-in and smooth exponential recovery.

```ts
import { Camera, MeshRenderer, PhysicalMaterial3D, SpotLight, createEngine } from '@holtjs/stage/entity';
import { createSphereGeometry, resetDeformedGeometry3D } from '@holtjs/stage/pbr3d';
import {
  CharacterMotor3D, PhysicsWorld3D, RaycastVehicle3D, SpringArmCamera3D, createHumanoidRagdoll3D,
} from '@holtjs/stage/physics3d';

const engine = await createEngine({ width: 1280, height: 720 });
const scene = engine.activeScene;
scene.bloom = { enabled: true, threshold: 0.9, intensity: 0.46, radius: 1.8 };
scene.shadows = { enabled: true, cascades: 2, frustumSize: 22, cascadeSplitRatio: 3.8, snapToTexels: true };

const world = new PhysicsWorld3D({ substeps: 3, solverIterations: 8 });
world.addCollider({ id: 'asphalt', shape: { kind: 'box', halfExtents: [200, 0.5, 200] }, position: [0, -0.5, 0] });

const carRoot = scene.createRootEntity('Roadster');
const bodyMr = carRoot.createChild('Shell').addComponent(MeshRenderer);
bodyMr.geometry = createSphereGeometry(1.0, 24, 16);
bodyMr.material = new PhysicalMaterial3D({ color: 0xe11d48, roughness: 0.22, metalness: 0.6 });

const beamL = carRoot.createChild('HeadlightL').addComponent(SpotLight);
beamL.color = 0xfff3b0;
beamL.intensity = 140;
beamL.range = 36;
beamL.direction = [0, -0.25, -0.97];
beamL.outerConeAngle = 0.45;

const vehicle = new RaycastVehicle3D({
  world,
  position: [0, 0.9, 0],
  chassisEntity: carRoot,
  rollInfluence: 0.18,
  handbrakeSlipMultiplier: 0.2,
});
// Automatically dent chassis visual vertices on high-speed collisions (repair anytime via resetDeformedGeometry3D):
vehicle.bindImpactDeformation(carRoot, { minImpactSpeed: 3.0, radius: 1.2, maxDisplacement: 0.36 });
vehicle.setControls({ throttle: 0.85, steer: -0.15, handbrake: false });

const camEnt = scene.createRootEntity('ChaseCam');
const camComp = camEnt.addComponent(Camera);
const springCam = new SpringArmCamera3D({
  world,
  cameraEntity: camEnt,
  cameraComponent: camComp,
  target: carRoot,
  targetDistance: 7.5,
  ignoreBody: vehicle.body,
});

vehicle.updateSuspensionAndTires(1 / 60);
world.step(1 / 60);
springCam.step(1 / 60);
```

---

## 8. Live Dynamic Agent World-Building: `ChunkStreamer3D` Hot-Invalidation, Static HLOD & Sandboxed `ModHost3D` (`@holtjs/stage/mod3d`)

Traditional offline-editor 3D engines bake static HLOD clusters, lightmaps, and navmeshes ahead of time — meaning adding a new building or interactive vehicle requires an offline re-import, rebake, and level reload. `@holtjs/stage/mod3d` (`21.6 kB` gzip, zero DOM) is designed from first principles for **live runtime world-building by AI Agents, players, and hot-mounted mods**:

- **Velocity-Lookahead `ChunkStreamer3D` + Static HLOD Merger (`mergeStaticMeshes3D`) + Single-Chunk Live Hot-Rebuild (`invalidateChunk` / `markPositionDirty`)**:
  - Streams full-detail interactive entities & physics colliders in `'active'` near chunks while merging distant city blocks into single-draw-call `'hlod'` static meshes (`mergeStaticMeshes3D`), pre-promoting chunks ahead of fast-moving vehicles via velocity-capsule lookahead and preventing boundary thrashing via `unloadMargin` hysteresis.
  - When an AI Agent or runtime editor spawns or modifies a `.glb` model or `.dl` prefab at `(x, z)`, calling **`streamer.markPositionDirty(x, z)`** (or `streamer.invalidateChunk(cx, cz)`) hot-rebuilds **only that single resident active or HLOD chunk** in place and reclaims old GPU buffers (`engine.gc()`) — zero full-world rebake, zero frame-loop interruption.
- **Declarative `.dl` `DataSheet` Prefabs & Zero-Reset Hot-Reload (`PrefabRegistry3D`, `parsePrefabDataSheet3D`)**: Assemble multi-part 3D vehicles, buildings, and interactive props (`parts`, `colliders`, `prompts`, `seats`, `sockets`) in diff-friendly `.dl` sheets. Re-registering a spec hot-rebuilds live instances in-place without resetting world transforms or ejecting seated occupants.
- **Capability-Sandboxed `ModHost3D` (`defineMod3D`, `mountMod`, `unmountMod`)**: Enforces explicit permissions (`'prefabs' | 'entities' | 'physics' | 'prompts' | 'storage'`), isolates `mod:<id>` state persistence (`exportModStorage` / `importModStorage`), routes `ProximityPrompt` triggers (`occupySeat` / `vacateSeat`), and guarantees deterministic LIFO cleanup of all mod entities, physics colliders, seats, prompts, and idle GPU buffers (`engine.gc(0)`) on `unmountMod()`.

```ts
import { Entity, MeshRenderer, PhysicalMaterial3D } from '@holtjs/stage/entity';
import { ChunkStreamer3D, mergeStaticMeshes3D } from '@holtjs/stage/mod3d';
import { createBoxGeometry } from '@holtjs/stage/pbr3d';

const blockBuildings = new Map<string, Array<{ pos: [number, number, number]; size: [number, number, number]; color: number }>>();

const streamer = new ChunkStreamer3D({
  scene,
  engine,
  physicsWorld: world,
  chunkSize: 48,
  activeRadius: 64,
  hlodRadius: 192,
  unloadMargin: 14,
  lookaheadSec: 1.0,
  loadActiveChunk(coord) {
    const root = new Entity(`Active_${coord.key}`);
    for (const b of blockBuildings.get(coord.key) ?? []) {
      const ent = root.createChild('Building');
      ent.transform.setPosition(...b.pos);
      const mr = ent.addComponent(MeshRenderer);
      mr.geometry = createBoxGeometry(...b.size);
      mr.material = new PhysicalMaterial3D({ color: b.color, roughness: 0.5 });
    }
    return { root };
  },
  loadHlodChunk(coord) {
    const root = new Entity(`Hlod_${coord.key}`);
    const list = blockBuildings.get(coord.key) ?? [];
    if (list.length > 0) {
      root.addComponent(MeshRenderer).geometry = mergeStaticMeshes3D(
        list.map((b) => ({ geometry: createBoxGeometry(...b.size), position: b.pos, color: b.color })),
      );
    }
    return { root };
  },
});

streamer.update(playerPos, playerVel);

// Live AI Agent hot-injects a new landmark into block (0, -1) while the world is running:
blockBuildings.set('0:-1', [{ pos: [12, 9, -24], size: [8, 18, 8], color: 0x38bdf8 }]);
streamer.markPositionDirty(12, -24); // hot-rebuilds ONLY block (0, -1) in place!
```

---

## 9. Custom WGSL `ShaderMaterial3D`, PBR `shaderHook`, WebGPU `@compute` & Tangent-Space `normalMap` / `aoMap`

When a 3D scene needs custom holographic shields, GPU-simulated particle/flock swarms, vertex-displaced foliage casting animated CSM shadows, or micro-surface masonry relief without inflating vertex stride:

- **Custom WGSL `ShaderMaterial3D` (`'opaque' | 'alpha' | 'additive'`, `36` uniforms, `5` textures)**: Compiles and caches custom vertex/fragment WGSL shaders directly into Stage's 16-bit HDR 4× MSAA + Bloom render graph while sharing the `256`-byte `meshUboPool` (`customU.params[0..8]`, `stageTime()`, `frame`, `extFrame` 64 punctual lights, and `tex0..tex4`).
- **PBR Surface & Shadow-Casting Vertex Hooks (`PhysicalMaterial3D.shaderHook`)**: Injects `declarationsWgsl`, `vertexBodyWgsl` (`localPos`, `localNormal`, `uv`), and `fragmentBodyWgsl` (`albedo`, `roughness`, `metalness`, `emissiveRgb`, `alphaOut`, `n`, `ao`) + live `meshU.hookParams` into `PhysicalMaterial3D`, automatically compiling vertex-displaced shadow-map pipelines (`Pass 0A`/`Pass 0B`).
- **WebGPU `@compute` Kernels & Zero-Copy `StorageBuffer3D` (`engine.createComputeKernel`, `engine.createStorageBuffer`)**: Dispatches WGSL `@compute` workgroups directly into `StorageBuffer3D` and binds `InstancedMeshRenderer.gpuInstanceBuffer` (or `Geometry3D.gpuVertexBuffer`) so tens of thousands of GPU-simulated instances draw straight from VRAM with **0 CPU loops** and **0 per-frame `queue.writeBuffer` transfers**.
- **Tangent-Space `normalMap`, `aoMap` & Sobel `bakeNormalMapFromHeight3D`**: Reconstructs OpenGL/glTF (`+X = +u`, `+Y = -v`) tangent frames via exact 2×2 UV-Jacobian `dpdx`/`dpdy` inversion in W3C Dawn uniform control flow (0 extra vertex-attribute bytes), applies Lagarde specular occlusion, and auto-wires glTF 2.0 `normalTexture` (`scale`) & `occlusionTexture` (`strength`).
- **Squeezed WebGPU Hot-Path (`engine.lastRenderStats`)**: Coalesces all draw uniforms into **1 bulk `meshUboPool` upload**, caches per-slot `GPUBindGroup`s (`0` warm allocations), sorts opaque draws by `(pipeline, frontToBackDist2)` for hardware Early-Z rejection, deduplicates VBO/IBO binds, and skips static `InstancedMesh3D` uploads.

```ts
import {
  InstancedMeshRenderer,
  MeshRenderer,
  PhysicalMaterial3D,
  ShaderMaterial3D,
  bakeNormalMapFromHeight3D,
} from '@holtjs/stage/entity';
import { createBoxGeometry, createPlaneGeometry, createSphereGeometry } from '@holtjs/stage/pbr3d';

// 1. Procedural Sobel tangent-space normal map + PBR surface hook
const cobbleNormals = bakeNormalMapFromHeight3D(128, 128, (u, v) => Math.sin(u * Math.PI * 16) * Math.sin(v * Math.PI * 16), 2.4);
const plaza = scene.createRootEntity('Plaza').addComponent(MeshRenderer);
plaza.geometry = createPlaneGeometry(32, 32, 2, 2);
plaza.material = new PhysicalMaterial3D({
  color: 0x334155,
  normalMap: cobbleNormals,
  normalScale: 2.0,
  roughness: 0.25,
  uvScale: [8, 8],
});

// 2. Custom WGSL Holographic Fresnel Shield (ShaderMaterial3D)
const shield = scene.createRootEntity('HoloShield').addComponent(MeshRenderer);
shield.geometry = createSphereGeometry(1.8, 32, 24);
const shieldMat = new ShaderMaterial3D({
  blendMode: 'additive',
  cullMode: 'back',
  fragmentWgsl: /* wgsl */ `
    @fragment
    fn fsMain(in: ShaderVsOut) -> @location(0) vec4<f32> {
      let v = normalize(frame.camPosAndFog.xyz - in.worldPos);
      let fres = pow(1.0 - abs(dot(normalize(in.worldNormal), v)), 2.6);
      let scan = smoothstep(0.85, 1.0, sin(in.worldPos.y * 8.0 - stageTime() * 4.0));
      return vec4<f32>(customU.params[0].rgb * (fres * 1.5 + scan * 0.4), 0.85);
    }
  `,
});
shieldMat.setUniformColor(0, 0x38bdf8);
shield.material = shieldMat;

// 3. Zero-copy WebGPU @compute swarm -> InstancedMeshRenderer.gpuInstanceBuffer (0 CPU uploads!)
const COUNT = 2048;
const gpuInstances = await engine.createStorageBuffer({ byteLength: COUNT * 80 });
const simParams = await engine.createStorageBuffer({
  initialData: new Float32Array([0, COUNT, 0, 0]),
  uniformUsable: true,
  vertexUsable: false,
});
const swarmKernel = await engine.createComputeKernel({
  entryPoint: 'csSwarm',
  bindings: [
    { binding: 0, kind: 'storage' },
    { binding: 1, kind: 'uniform' },
  ],
  code: /* wgsl */ `
    struct Inst { c0: vec4<f32>, c1: vec4<f32>, c2: vec4<f32>, c3: vec4<f32>, color: vec4<f32> };
    @group(0) @binding(0) var<storage, read_write> outInst: array<Inst>;
    @group(0) @binding(1) var<uniform> sim: vec4<f32>;

    @compute @workgroup_size(64)
    fn csSwarm(@builtin(global_invocation_id) gid: vec3<u32>) {
      let i = gid.x;
      if (f32(i) >= sim.y) { return; }
      let a = f32(i) * 0.05 + sim.x;
      outInst[i].c0 = vec4<f32>(0.1, 0.0, 0.0, 0.0);
      outInst[i].c1 = vec4<f32>(0.0, 0.1, 0.0, 0.0);
      outInst[i].c2 = vec4<f32>(0.0, 0.0, 0.1, 0.0);
      outInst[i].c3 = vec4<f32>(cos(a) * 4.0, 1.5 + sin(a * 2.0), sin(a) * 4.0, 1.0);
      outInst[i].color = vec4<f32>(0.2, 0.9, 1.6, 1.0);
    }
  `,
});

const swarm = scene.createRootEntity('Swarm').addComponent(InstancedMeshRenderer);
swarm.configure(createBoxGeometry(1, 1, 1), new PhysicalMaterial3D({ unlit: true }), COUNT, COUNT);
swarm.gpuInstanceBuffer = gpuInstances;

simParams.write(new Float32Array([engine.time.totalTime, COUNT, 0, 0]));
swarmKernel.dispatch([gpuInstances, simParams], Math.ceil(COUNT / 64));
```

---

## 10. Cinematic `CameraDirector3D`, `OrbitControls3D`, 3D `Raycaster3D` (`Script.onPointer*`) & Composable `@holtjs/stage/story`

`@holtjs/stage/entity` exposes clean, zero-backdoor public extension contracts (`scene.getActiveCamera`, `captureCameraPose3D`, `onBeforeUpdate` / `onAfterUpdate`, `onEvent` / `emitEvent`, `registerStateAdapter`, and `Scene.letterbox`) so camera rigs, interactive 3D picking, and standalone story/quest kits compose cleanly without touching private engine fields:

- **Exact 3D Raycasting & `Script` Pointer Bubbling (`scene.pick3D`, `scene.dispatchPointerEvent3D`, `screenToRay3D`, `raycastMesh3D`)**:
  - Performs O(1) AABB slab early-out + Möller–Trumbore triangle picking across `MeshRenderer` (supporting non-uniform scale), `InstancedMeshRenderer` (`instanceIndex`), and deformed `SkinnedMeshRenderer` with interpolated surface normals and UVs.
  - Enforces `'screen-overlay'` `UICanvas` HUD panels/buttons as an input barrier first, then bubbles `onPointerEnter`, `onPointerLeave`, `onPointerMove`, `onPointerDown`, `onPointerUp`, and `onClick` (`event.stopPropagation()`) across `Script` components.
- **Zero-DOM Damped `OrbitControls3D` & Engine-Level `CameraDirector3D`**:
  - `OrbitControls3D`: Frame-rate-independent damped spherical orbit, screen-plane pan, wheel dolly, polar/azimuth/distance clamps, and `focusOn`.
  - `CameraDirector3D`: Priority-arbiter virtual camera rigs (`defineShot`), one-call shot-reverse-shot Over-The-Shoulder dialogue framing (`CameraDirector3D.overTheShoulder` with rule-of-thirds screen composition and `2.39:1` anamorphic `scene.letterbox` cinema bars), `C1` 3D Catmull-Rom spline dolly rails (`evalCatmullRom3D`), quadratic `addTrauma` camera shake, and zero-jump `blendTo` / `releaseToGameplay` handoffs with live gameplay cameras.
- **Standalone `.dl` Branching Story, Quest & World-Checkpoint Kit (`@holtjs/stage/story`)**:
  - Built 100% strictly on public Stage extension APIs (`0.0 kB` root barrel impact).
  - `parseStoryDataSheet` + `StoryRunner`: Compiles `.dl` `DataSheet` story scripts (`vars`, `quests`, `nodes`) with a zero-`eval` boolean/comparison condition parser (`trust >= 3 && quest.gate.stage == 'calibrate' && !alarm`), `{var}` text interpolation, inline `@{word:cue}` word-level stage directions synchronized with prosodic `SubtitleCue`s (`./subtitles`), and automatic `CameraDirector3D` shot cuts/blends/releases.
  - `QuestJournal` + `StoryCheckpointManager`: Multi-stage quest objective state machine and named checkpoints (`captureCheckpoint` / `rollbackToCheckpoint`, exportable via CRC-32 `./save` codecs) that atomically rewind story flags, dialogue cursors, quest progress, tracked 3D `Entity` transforms, and `Scene` state adapters.

```ts
import {
  Camera,
  CameraDirector3D,
  OrbitControls3D,
  Script,
  createEngine,
  type PointerEvent3D,
} from '@holtjs/stage/entity';
import {
  StoryCheckpointManager,
  StoryRunner,
  parseStoryDataSheet,
} from '@holtjs/stage/story';

const engine = await createEngine({ width: 1280, height: 720 });
const scene = engine.activeScene;

// 1. Gameplay camera + zero-DOM damped OrbitControls3D (priority 0)
const gameCam = scene.createRootEntity('GameplayCam').addComponent(Camera);
const orbit = new OrbitControls3D({ camera: gameCam, target: [0, 1.2, 0], distance: 6.0 });

// 2. 3D Pointer interaction script (bubbled via scene.dispatchPointerEvent3D)
class BeaconSwitch extends Script {
  override onClick(ev: PointerEvent3D) {
    console.log('Clicked 3D mesh at', ev.hit?.point, 'distance=', ev.hit?.distance);
    ev.stopPropagation();
  }
}

// 3. Engine-level CameraDirector3D (priority 100) + Over-The-Shoulder dialogue shots
const captain = scene.createRootEntity('Captain');
captain.transform.setPosition(-1.0, 0, -0.8);
const pilot = scene.createRootEntity('Pilot');
pilot.transform.setPosition(1.0, 0, 0.8);

const director = new CameraDirector3D({ scene });
director.defineShot(CameraDirector3D.overTheShoulder('ots_captain', captain, pilot, { shoulder: 'right' }));
director.defineShot(CameraDirector3D.overTheShoulder('ots_pilot', pilot, captain, { shoulder: 'left' }));

// 4. Standalone .dl DataSheet StoryRunner + World Checkpoint Rollback
const graph = parseStoryDataSheet(`
id: reef_gate
startNode: intro
vars:
  playerName: Aria
  trust: 3
nodes:
  - id: intro
    speaker: "Captain Vance"
    shot: ots_captain
    text: "Hold position, {playerName} — @{conduit:pulse}verify the beacon first."
    choices:
      - id: key
        text: "Transmit Patrol Key"
        when: "trust >= 3"
        next: END
`);

const runner = new StoryRunner({ graph, scene, cameraDirector: director });
const checkpoints = new StoryCheckpointManager({ runner, scene }).trackEntity('pilot', pilot);

runner.start(); // Blends into 'ots_captain' + 2.39:1 cinema letterbox
checkpoints.captureCheckpoint('before_gate_choice');
runner.choose('key'); // Conversation ends -> smoothly blends back to OrbitControls3D gameplay camera!
```

---

## 11. Three.js Procedural Geometries & Constant-Speed 3D Curves, `LODGroup`, glTF `BlendShape` Morphs & `KHR_mesh_quantization` (`v0.36.0`)

`@holtjs/stage` (`v0.36.0`) expands `./pbr3d`, `./entity`, and `./gltf` with full Three.js-parity procedural geometry builders, arc-length parameterized 3D splines, distance-hysteresis `LODGroup` detail switching, glTF 2.0 `BlendShape` morph targets (`targets` & `'weights'` animation tracks), and 16-bit `KHR_mesh_quantization` vertex compression (`0.0 kB` added to the 2D root barrel):

- **Procedural Geometry Suite (`./pbr3d` & `./entity`)**:
  - `createCylinderGeometry(radiusTop, radiusBottom, height, radialSegments, heightSegments, openEnded, thetaStart, thetaLength)` (analytical frustum slope normals + crisp separate-normal disk caps), `createConeGeometry`, `createRingGeometry`, `createIcosphereGeometry(radius, detail)` (`20 * 4^detail` uniform geodesic faces + seam-unwrapped equirectangular UVs), `createLatheGeometry(points, segments)` (direction-invariant outward CCW normals), and **`createExtrudeSplineGeometry(shape2D, curve, options)`** (sweeping arbitrary concave/convex 2D polygons along singularity-free Rotation-Minimizing Parallel-Transport Bishop frames with `twistRad`, `scaleProfile`, crisp or smooth normals, and ear-clipped planar end caps).
- **Constant-Speed Arc-Length 3D Curves (`CubicBezierCurve3D`, `CatmullRomCurve3D`)**:
  - Cached cumulative arc-length LUTs + binary search (`uToT`, `getPointAt(u)`, `getTangentAt(u)`, `getSpacedPoints(divisions)`, `computeFrames(segments, closed)`) guarantee uniform world-space velocity and seamless closed-loop holonomy closure.
- **Distance-Hysteresis `LODGroup` Component (`./entity`)**:
  - Switches child `Entity` tiers (`LOD0` -> `LOD1` -> `LOD2` -> optional far cull) automatically against the active 3D camera with a configurable `±hysteresisMargin` deadband (`default = 0.08`, i.e., `±8%`) so cameras hovering near a transition threshold never ping-pong between detail levels.
- **glTF 2.0 `BlendShape` Morph Targets & `KHR_mesh_quantization` (`./entity` & `./gltf`)**:
  - `MeshRenderer.setMorphWeight(nameOrIdx, weight)` (dirty-weight memoized, `0` cost on static frames + exact 3D `raycast3D` parity) and `SkinnedMeshRenderer.setMorphWeight(...)` (evaluated in local bind space prior to linear-blend skeletal skinning per glTF 2.0 spec), plus `Animator` `'weights'` keyframe tracks (`STEP`, `LINEAR`, `CUBICSPLINE`).
  - `loadGltfFromBytes` validates `KHR_mesh_quantization` in `extensionsRequired` and re-normalizes quantized `BYTE`/`SHORT` normals; `encodeMeshToGlb(items, { quantize16Bit: true })` packs `32 B/vtx` down to **`16 B/vtx` (`50.0%` vertex byte savings)** using `SHORT` normalized positions with isotropic dequantization node transforms, `BYTE` normalized normals, and `UNSIGNED_SHORT` normalized UVs.

```ts
import {
  CatmullRomCurve3D,
  LODGroup,
  MeshRenderer,
  createConeGeometry,
  createExtrudeSplineGeometry,
  createIcosphereGeometry,
  createLatheGeometry,
} from '@holtjs/stage/entity';
import { encodeMeshToGlb, loadGltfIntoScene } from '@holtjs/stage/gltf';

// 1. Extrude a 2D rail cross-section along a closed 3D Catmull-Rom loop (holonomy-closed Bishop frames)
const railLoop = new CatmullRomCurve3D(
  [[4, 0, 0], [0, 1.5, 4], [-4, 0, 0], [0, -1.5, -4]],
  true,
);
const railGeom = createExtrudeSplineGeometry(
  [[-0.18, -0.08], [0.18, -0.08], [0.18, 0.08], [-0.18, 0.08]],
  railLoop,
  { tubularSegments: 72, twistRad: Math.PI },
);

// 2. Attach a ±8% hysteresis LODGroup to an outdoor landmark
const beacon = scene.createRootEntity('Beacon');
const lod0 = beacon.createChild('LOD0');
lod0.addComponent(MeshRenderer).geometry = createIcosphereGeometry(0.9, 3);
const lod1 = beacon.createChild('LOD1');
lod1.addComponent(MeshRenderer).geometry = createConeGeometry(0.9, 1.8, 16);

beacon.addComponent(LODGroup).addLevel(18, lod0).addLevel(45, lod1);

// 3. Export a 16-bit KHR_mesh_quantization .glb (-50.0% vertex bytes) & drive BlendShape morphs
const glbBytes = encodeMeshToGlb([{ name: 'Vase', geometry: createLatheGeometry([[0.2, 0], [0.5, 0.6], [0.3, 1.2]], 36) }], {
  quantize16Bit: true,
});
const loaded = await loadGltfIntoScene(scene, glbBytes);
```

---

## 12. Offscreen `RenderTarget3D` Portals, Composable WGSL Post-Processing (`SSAO`/`FXAA`/`ColorGrading`), Radiance `.hdr` IBL, `ParticleSystem3D` & `DecalProjector3D` (`v0.37.0`)

`@holtjs/stage` (`v0.37.0`) brings zero-copy offscreen 3D render targets, a composable WGSL post-processing chain, zero-dependency Radiance `.hdr` (`RGBE`) 5-mip equirectangular IBL, hardware-instanced 3D particles, and 6-plane OBB-clipped 3D decals to `./pbr3d` and `./entity` (`0.0 kB` added to the 2D root barrel):

- **Zero-Copy Offscreen `RenderTarget3D` (`createRenderTarget3D`, `engine.renderToTarget`, `engine.renderToTargetAsync`)**:
  - Renders any `Scene` / `Scene3D` from an arbitrary `Camera`, `Entity`, or `PerspectiveCamera3D` into a dedicated 16-bit HDR 4× MSAA offscreen target (`renderToTarget` with `0` CPU readback, or `renderToTargetAsync` with optional `RGBA8` pixel readback).
  - Bind `rt.texture` directly onto any `PhysicalMaterial3D` (`map`, `emissiveMap`) or `ShaderMaterial3D` (`textures`) for live in-world portals, CCTV monitors, and rear-view mirrors, with automatic WebGPU read-write feedback hazard protection if a monitor is visible inside its own camera view.
- **Composable WGSL Post-Processing Stack (`Scene.postProcessing`) & Quarter-Res Frosted Rough-Glass Pyramid**:
  - **Zero-MRT World-Space `SSAO` (`ssao: { enabled, intensity, radius, bias }`)**: Reconstructs exact 3D world coordinates and min-derivative camera-facing normals from `opaqueResolveTex.a` Euclidean ray distance (`0` extra G-Buffer MRT cost on 4× MSAA Pass 1), evaluates a 12-sample rotated cosine-hemisphere Vogel spiral with range falloff, and applies a 9-tap depth-bilateral half-res blur + self-emissive highlight bypass.
  - **`ColorGrading`, `Vignette`, Lottes `FXAA` & Custom WGSL `createPostProcessPass3D` Ping-Pong Chain**: Linear HDR white-balance (`temperature`, `tint`), perceptual `gamma`, midtone `contrast`, luma-preserving `saturation`, radial `vignette`, directional `FXAA`, and arbitrary multi-pass custom WGSL `PostProcessPass3D` shaders (`postU.params[0..3]` in a `256`-byte strided `postUboPool`). Adds `0` extra GPU passes when disabled.
  - **Depth-Guarded Frosted Rough-Glass Pyramid**: Whenever any transmissive glass material has `roughness > 0.08`, automatically builds a quarter-resolution tent-filtered opaque pyramid preserving foreground occluder `min(.a)` depth to blend crisp Snell refraction smoothly into frosted glass.
- **Radiance `.hdr` (`RGBE`) Codec & 5-Mip `rgba16float` GGX IBL (`parseHdrRgbe`, `encodeHdrRgbe`, `createProceduralStudioHdr3D`, `Scene.environmentMap`)**:
  - Decodes and encodes uncompressed or 4-channel adaptive RLE `#?RADIANCE`/`#?RGBE` panoramas, prefilters 5 spherical solid-angle-weighted (`1 / sin(theta)` pole-compensated) `rgba16float` mip levels, and samples explicit-LOD `textureSampleLevel` reflections + optional rotated/blurred skybox backdrops (`environmentBackground`, `environmentBackgroundBlur`, `environmentRotation`) with zero `atan2` `2π` wrap-seam artifacts.
- **Zero-GC SoA Hardware-Instanced `ParticleSystem3D` & 6-Plane OBB `DecalProjector3D`**:
  - `ParticleSystem3D`: Contiguous `Float32Array` pools (`'point' | 'sphere' | 'cone' | 'box'` emitters, `burst()`, `emissionRate`, `gravity`, exponential `drag`, `'billboard' | 'velocity-stretched' | 'mesh'` orientation, `sizeOverLifetime`, `colorOverLifetime`) rendered in **1 WebGPU instanced draw call**.
  - `DecalProjector3D` (`projectDecalGeometry3D`): 6-plane Sutherland-Hodgman OBB triangle clipper with `normalAngleLimitDeg` back-face rejection, planar UV mapping, and `+normalOffset` Z-fighting prevention — wrapping scorch marks, paint splatters, and reticles cleanly across 90° corners and curved geometry.

```ts
import {
  Camera,
  DecalProjector3D,
  MeshRenderer,
  ParticleSystem3D,
  PhysicalMaterial3D,
  createEngine,
  createPlaneGeometry,
  createPostProcessPass3D,
  createRenderTarget3D,
  parseHdrRgbe,
} from '@holtjs/stage/entity';

const engine = await createEngine({ width: 1280, height: 720, msaaSamples: 4 });
const scene = engine.activeScene;

// 1. Load a Radiance .hdr (RGBE) equirectangular panorama into 5-mip GGX IBL + skybox
const hdrBytes = new Uint8Array(await (await fetch('/assets/sunset_studio_1k.hdr')).arrayBuffer());
scene.environmentMap = parseHdrRgbe(hdrBytes);
scene.environmentBackground = true;
scene.environmentBackgroundBlur = 0.06;

// 2. Configure World-Space SSAO + ColorGrading + Vignette + FXAA + Custom WGSL Post-Pass
const dispersionPass = createPostProcessPass3D({
  name: 'EdgeDispersion',
  uniforms: [0.0012, 0, 0, 0],
  fragmentWgsl: /* wgsl */ `
    let d = (uv - vec2<f32>(0.5)) * postU.params[0].x;
    let r = textureSampleLevel(inputTex, linearSamp, clamp(uv + d, vec2<f32>(0.0), vec2<f32>(1.0)), 0.0).r;
    let g = textureSampleLevel(inputTex, linearSamp, uv, 0.0).g;
    let b = textureSampleLevel(inputTex, linearSamp, clamp(uv - d, vec2<f32>(0.0), vec2<f32>(1.0)), 0.0).b;
    return vec4<f32>(r, g, b, 1.0);
  `,
});
scene.postProcessing = {
  ssao: { enabled: true, intensity: 0.95, radius: 0.5 },
  colorGrading: { contrast: 1.06, saturation: 1.1, temperature: 0.08 },
  vignette: { intensity: 0.25, smoothness: 0.48 },
  fxaa: { enabled: true },
  passes: [dispersionPass],
};

// 3. Zero-copy Offscreen RenderTarget3D bound onto an in-world portal/monitor mesh
const portalRt = createRenderTarget3D(640, 360, { msaaSamples: 4 });
const portalCam = scene.createRootEntity('PortalCam').addComponent(Camera);
portalCam.priority = 0;

const screen = scene.createRootEntity('Monitor');
const screenMr = screen.addComponent(MeshRenderer);
screenMr.geometry = createPlaneGeometry(1.92, 1.08);
screenMr.material = new PhysicalMaterial3D({ map: portalRt.texture, unlit: true });

// 4. Hardware-instanced 3D sparks (1 draw call) + 6-plane OBB corner DecalProjector3D
const sparks = scene.createRootEntity('Sparks').addComponent(ParticleSystem3D);
sparks.configure({ maxParticles: 256, shape: 'cone', orientation: 'velocity-stretched', blendMode: 'additive' }).burst(80);

const decal = scene.createRootEntity('CornerScorch').addComponent(DecalProjector3D);
decal.size = [1.4, 1.4, 1.2];
decal.rebake();

// Per-frame render loop: offscreen portal target -> main hero canvas
engine.renderToTarget(portalRt, portalCam);
await engine.renderFrameAsync();
```

## 13. 3D Binaural Spatial Audio (ITD/ILD, Doppler & Raycast Wall Occlusion), `OrthographicCamera3D` & Flipbook Sub-UV Particles (`v0.38.0`)

`@holtjs/stage` (`v0.38.0`) adds zero-DOM 3D binaural spatial audio mixing, first-class orthographic 3D camera projection across the full HDR/SSAO/picking render graph, and zero-extra-VBO-stride sprite-sheet flipbook animation on `ParticleSystem3D` (`0.0 kB` added to the `65.8 kB` gz 2D root barrel):

- **3D Binaural Spatial Audio (`computeSpatialAudio3D`, `SpatialAudioMixer3D`, `AudioListener3D`, `AudioSource3D`, `Scene.mixSpatialAudio3D`, `encodeStereoWavPcm16`)**:
  - Evaluates Woodworth spherical-head Interaural Time Difference (`ITD`) ear delays, head-shadowed constant-power stereo panning (`ILD`) with near-field spread softening, W3C `'inverse' | 'linear' | 'exponential'` distance attenuation, directional emitter cones, radial velocity Doppler pitch ratios (`SPEED_OF_SOUND_3D = 343.3` m/s), and 2-pole (`12 dB/oct`) wall-occlusion + atmospheric absorption low-pass filtering (`20 kHz → 520 Hz`).
  - `AudioListener3D` and `AudioSource3D` automatically track world-space velocity across `Scene.update(dt)`, while `scene.mixSpatialAudio3D(frameCount, sampleRate)` raycasts 3D obstacle `MeshRenderer`s (or custom `PhysicsWorld3D.raycast` probes) and streams click-free interleaved stereo `Float32Array` frames (`[L0, R0, ...]`) via 4-point cubic-Hermite Doppler resampling — ready for `@holtjs/stage/sdl3` `queueAudio`, Web Audio `AudioWorklet`, or deterministic headless WAV/MP4 soundtracks.
- **First-Class 3D Orthographic Projection (`OrthographicCamera3D`, `Camera.projectionMode = 'perspective' | 'orthographic'`, `Camera.orthoSize`)**:
  - Switches seamlessly between `'perspective'` and `'orthographic'` across `mat4OrthoZO`, studio grid background ray-marching, parallel PBR specular/refraction view vectors, orthographic-aware 12-tap world-space `SSAO`, exact parallel-ray `screenToRay3D` & `scene.pick3D`, and damped `OrbitControls3D` wheel `orthoSize` zoom + world-unit panning.
- **Sprite-Sheet Flipbook Sub-UV Particles (`ParticleSystem3D.tilesX` / `tilesY`, `flipbookCycles`, `frameOverLifetime`, `createFlipbookParticleTexture3D`)**:
  - Packs per-particle integer frame indices (`0 .. tilesX * tilesY - 1`) into the unused `instCol0.w` slot of the hardware instance matrix buffer (`vsParticleInstanced` with sub-texel atlas bleed protection), animating 16+ frame explosion/smoke sprite sheets across thousands of particles in **1 WebGPU instanced draw call**.

```ts
import {
  AudioListener3D,
  AudioSource3D,
  Camera,
  OrbitControls3D,
  ParticleSystem3D,
  createEngine,
  createFlipbookParticleTexture3D,
  encodeStereoWavPcm16,
} from '@holtjs/stage/entity';
import { buildStepStoneFoley, renderFoley } from '@holtjs/stage/audio';

const engine = await createEngine({ width: 1280, height: 720, msaaSamples: 4 });
const scene = engine.activeScene;

// 1. Isometric Orthographic Camera + Damped Ortho Zoom/Pan Controls
const camEnt = scene.createRootEntity('IsoOrthoCam');
camEnt.transform.setPosition(-8, 8, 10);
const cam = camEnt.addComponent(Camera);
cam.projectionMode = 'orthographic';
cam.orthoSize = 4.5;
cam.lookAtTarget = [0, 0.8, 0];
const controls = new OrbitControls3D({ camera: cam, target: [0, 0.8, 0] });

// 2. 4x4 (16-Frame) Flipbook Sub-UV Explosion Plume (1 instanced GPU draw call)
const plume = scene.createRootEntity('ForgePlume').addComponent(ParticleSystem3D);
plume.configure({
  maxParticles: 256,
  texture: createFlipbookParticleTexture3D(48, 4, 4),
  tilesX: 4,
  tilesY: 4,
  emissionRate: 60,
  blendMode: 'additive',
});

// 3. 3D Binaural Spatial Audio with Automatic Velocity Doppler & Raycast Wall Occlusion
const head = scene.createRootEntity('Listener');
head.addComponent(AudioListener3D);

const drone = scene.createRootEntity('SirenEmitter');
drone.transform.setPosition(-6, 1.4, -4);
const src = drone.addComponent(AudioSource3D);
src.loop = true;
src.play(renderFoley(buildStepStoneFoley(0), 44100));

scene.update(1 / 60);
controls.update(1 / 60);
const stereoPcm = scene.mixSpatialAudio3D(1024, 44100); // auto-raycasts scene walls!
const wavBytes = encodeStereoWavPcm16(stereoPcm, 44100);
```

## 14. Frustum Punctual Light Culling, `PlanarReflector3D` Mirrors / Wet Floors & Zero-WASM 3D Multi-Floor `NavMesh3D` (`v0.39.0`)

- **6-Plane Frustum Punctual Light Culling & Analytical `SpotLight` Cone Bounding Spheres (`./pbr3d`)**:
  - `computeSpotLightBoundingSphere3D(pos, dir, range, outerAngle)` computes the exact minimum circumsphere enclosing a cone + spherical cap (`r = range / (2 * cos(outerAngle))` for `< 45°` narrow spotlights, shrinking bounding volume by up to **85%** vs. a naive `range`-radius sphere).
  - Inside `submitFrame`, off-frustum `PointLight3D` and `SpotLight3D` emitters are culled against `camFrustumPlanes` (`testSphereFrustum3D`), while visible lights beyond the `MAX_PUNCTUAL_LIGHTS_3D = 64` shader UBO budget are ranked by attenuated camera salience (`intensity * range / (dist + 1)`), giving scenes with `256+` open-world lights **`0` fragment loop iterations** for off-screen rooms (`PbrRenderStats3D.totalPunctualLights`, `culledPunctualLights`, `activePunctualLights`).
- **Three.js-Parity `PlanarReflector3D` Mirrors & Wet Floors (`./pbr3d` + `./entity`)**:
  - `computeReflectionCamera3D(cam, planePoint, planeNormal, aspect)` mirrors any `'perspective' | 'orthographic'` camera across an arbitrary world plane `(X - P0) · N = 0` while preserving `CCW` mesh winding (`det(View) = +1`) and computing the projective `viewProjMatrix`.
  - Attaching `PlanarReflector3D` to any plane/floor/wall `Entity` automatically renders the reflected pass inside `engine.renderToCanvas()` / `renderFrameAsync()` (with `_renderingReflectors` re-entrancy protection, `clipBehindPlane` + `backCullMargin` backing-frame hiding, exact algebraic quadratic `invAcesFilmic` 1:1 HDR luminance restoration, 5-tap roughness blur, Schlick Fresnel, optional animated surface ripples, directional shadow reception, and `distCam` alpha output for `SSAO` parity).
- **Zero-WASM 3D Multi-Floor `NavMesh3D` + Funnel Portal String-Pulling + `NavAgent3D` (`./physics3d`)**:
  - `bakeNavMeshFromScene3D` / `bakeNavMeshFromGeometries3D` extracts walkable sloped and multi-story triangle adjacency graphs directly from `Geometry3D` or `Scene` entities (`maxSlopeDeg`, O(N) spatial-hash vertex welding + Pass 2 collinear T-junction & `maxStepHeight` stair-riser boundary linking so modular box platforms, ramps, and bridges stitch seamlessly without shared vertices).
  - `navMesh.findPath(start, goal, { agentRadius })` runs binary-heap A* triangle corridor search followed by the right-handed `+Y`-up Simple Stupid Funnel portal string-pulling algorithm with `agentRadius` corner inset and 3D Ramer-Douglas-Peucker ramp/crest elevation preservation; `NavAgent3D` steers 3D entities across multi-floor paths with neighbor crowd separation.

```ts
import {
  Camera,
  MeshRenderer,
  PlanarReflector3D,
  createEngine,
} from '@holtjs/stage/entity';
import { createBoxGeometry, createPlaneGeometry } from '@holtjs/stage/pbr3d';
import { NavAgent3D, bakeNavMeshFromScene3D } from '@holtjs/stage/physics3d';

const engine = await createEngine({ width: 1280, height: 720 });
const scene = engine.activeScene;
const cam = scene.createRootEntity('Cam');
cam.transform.setPosition(0, 4.5, 9.0);
cam.addComponent(Camera).lookAtTarget = [0, 1.0, 0];

// 1. Wet obsidian floor with automatic offscreen PlanarReflector3D
const floor = scene.createRootEntity('WetFloor');
floor.addComponent(MeshRenderer).geometry = createPlaneGeometry(16, 16);
const reflector = floor.addComponent(PlanarReflector3D);
reflector.resolutionScale = 0.5;
reflector.reflectivity = 0.72;
reflector.roughnessBlur = 0.25;
reflector.rippleStrength = 0.12;

// 2. Multi-floor platforms + ramp -> zero-WASM 3D NavMesh3D + NavAgent3D
const bridge = scene.createRootEntity('UpperBridge');
bridge.transform.setPosition(0, 1.5, -4);
bridge.addComponent(MeshRenderer).geometry = createBoxGeometry(6, 0.3, 3);

scene.update(0);
const navMesh = bakeNavMeshFromScene3D(scene, { maxSlopeDeg: 48, maxStepHeight: 0.35 });
const npc = scene.createRootEntity('PatrolAgent');
npc.transform.setPosition(-2, 0.0, 3);
const agent = npc.addComponent(NavAgent3D);
agent.navMesh = navMesh;
agent.agentRadius = 0.35;
agent.setDestination([2, 1.65, -4]);
```

## 15. GPU-Driven `drawIndexedIndirect` Instance Culling, Principled PBR (`Anisotropy`, `Sheen`, `Iridescence`) & 3D Debug Gizmo Helpers (`v0.40.0`)

- **True GPU-Driven `drawIndexedIndirect` + WGSL `@compute` Frustum & Distance Compaction (`./pbr3d`, `./entity`)**:
  - `engine.createGpuIndirectCuller({ capacity, indexCount, boundingRadius, maxDistance })` allocates GPU-resident source, compacted-visible, and `GPUBufferUsage.INDIRECT` argument buffers (`DrawIndexedIndirectArgs`).
  - Every frame, `culler.cullFromCamera(camera3d, aspect, count, worldMatrix)` runs two back-to-back WGSL `@compute` passes (`csResetIndirect` + `csCullInstances`), testing `10,000+` instances against the 6 camera frustum planes + optional `maxDistance` and atomically appending visible `80`-byte instance transforms (`atomicAdd(&indirect.instanceCount, 1u)`).
  - Shadow, opaque, and transparent passes then execute hardware `pass.drawIndexedIndirect(...)` (including native `wgpuRenderPassEncoderDrawIndexedIndirect` C-FFI bindings on `bun:ffi` and Node `koffi`) with **`0` CPU per-instance loops**, **`0` per-frame instance buffer uploads**, and **`0` GPU->CPU readback stalls** (`PbrRenderStats3D.gpuIndirectBatches`).
- **Principled PBR Extensions + Lossless glTF 2.0 Round-Trip (`./pbr3d`, `./gltf`)**:
  - `PhysicalMaterial3D` adds **`anisotropy` (`[-1, 1]`) & `anisotropyRotation`** (`KHR_materials_anisotropy` correlated anisotropic GGX + bent-normal IBL reflections for brushed metals), **Charlie cloth/velvet `sheen`, `sheenRoughness` & `sheenColor`** (`KHR_materials_sheen`), and **3-wavelength (`650/510/475 nm`) Airy thin-film `iridescence`, `iridescenceIor` & `iridescenceThicknessRange`** (`KHR_materials_iridescence`), packed into the unused `.w` padding lanes of `normCol0..2` so `MeshUniforms` stays at **`256` bytes** (`0` overhead when unused), with full `.glb` round-trip support in `encodeMeshToGlb` & `loadGltfFromBytes`.
- **Three.js & Galacean-Parity Live 3D Visual Debug & Gizmo Helpers (`./entity`, `./physics3d`)**:
  - `AxesHelper3D`, `GridHelper3D`, `BoxHelper3D`, `SkeletonHelper3D`, `CameraHelper3D`, `SpotLightHelper3D`, `DirectionalLightHelper3D`, `NavMeshHelper3D`, and `LineBuilder3D` update `LineGeometry3D` buffers in-place with zero per-frame allocations and automatic `inv(this.transform.worldMatrix)` compensation so attaching `BoxHelper3D` or `SkeletonHelper3D` directly onto rotated/animated entities never double-transforms.

```ts
import {
  BoxHelper3D,
  Camera,
  CameraHelper3D,
  InstancedMeshRenderer,
  MeshRenderer,
  PhysicalMaterial3D,
  SkeletonHelper3D,
  createEngine,
} from '@holtjs/stage/entity';
import { computeGeometryBounds3D, createIcosphereGeometry, createSphereGeometry } from '@holtjs/stage/pbr3d';

const engine = await createEngine({ width: 1280, height: 720 });
const scene = engine.activeScene;
const camEnt = scene.createRootEntity('MainCam');
camEnt.transform.setPosition(0, 2.4, 6.0);
const cam = camEnt.addComponent(Camera);
cam.lookAtTarget = [0, 0.9, 0];

// 1. GPU-driven drawIndexedIndirect + WGSL @compute culling over 12,288 instances (0 CPU uploads/readbacks!)
const shardGeom = createIcosphereGeometry(0.08, 0);
const bounds = computeGeometryBounds3D(shardGeom);
const culler = await engine.createGpuIndirectCuller({
  capacity: 12288,
  indexCount: shardGeom.indices.length,
  boundingRadius: bounds.radius,
  maxDistance: 24.0,
});
culler.writeInstances(initialMatricesFloat32, initialColorsFloat32, 12288);

const belt = scene.createRootEntity('AsteroidBelt');
const imr = belt.addComponent(InstancedMeshRenderer);
imr.geometry = shardGeom;
imr.bindGpuIndirectCuller(culler, 12288);

// 2. Anodized TiO2 Thin-Film Iridescence + Live 3D BoxHelper3D / CameraHelper3D / SkeletonHelper3D
const orb = scene.createRootEntity('IridescentTitanium');
orb.addComponent(MeshRenderer).geometry = createSphereGeometry(0.6, 48, 32);
orb.getComponent(MeshRenderer)!.material = new PhysicalMaterial3D({
  color: 0x111827,
  metalness: 0.48,
  roughness: 0.09,
  iridescence: 1.0,
  iridescenceIor: 2.15,
  iridescenceThicknessRange: [220, 560],
});
orb.addComponent(BoxHelper3D).configure({ color: 0xfacc15 });
scene.createRootEntity('CamFrustumViz').addComponent(CameraHelper3D).configure({ camera: cam, maxVisualFar: 8 });
scene.createRootEntity('RigBonesViz').addComponent(SkeletonHelper3D).configure({ target: characterRoot });

engine.update(1 / 60);
culler.cullFromCamera(scene.resolveCamera3D(cam), 1280 / 720, 12288, belt.transform.worldMatrix);
```

## 16. glTF `EXT_mesh_gpu_instancing`, Physical Thin-Lens Bokeh `DoF` & Zero-DOM 3D Extruded / SDF Typography (`v0.41.0`)

- **glTF 2.0 `EXT_mesh_gpu_instancing` Direct Hardware Loader & 16-Bit `.glb` Encoder (`./gltf`, `./pbr3d`, `./entity`)**:
  - `loadGltfFromBytes` / `instantiateGltf` parses `EXT_mesh_gpu_instancing` node attributes (`TRANSLATION`, `ROTATION` including normalized `BYTE`/`SHORT` with unit-quaternion re-normalization, `SCALE`, `_COLOR_0` / `COLOR_0`, `_ID`) and mounts a single hardware `InstancedMeshRenderer` per mesh primitive (`result.instancedRenderers`) with **`0` per-instance child `Entity` allocations** — feeding straight into `engine.createGpuIndirectCuller({ geometry, capacity, maxDistance })` (which auto-derives `indexCount` and bounding spheres directly from `geometry`).
  - `encodeMeshToGlb` serializes `instances` (`matrices` auto-decomposed via `decomposeMat4TRS`, or explicit `translations` / `rotations` / `scales` / `colors`, plus `quantizeRotation16Bit`) with exact isotropic `KHR_mesh_quantization` transform folding (`t' = t + R * (s * c)`, `s' = hMax * s`), packing thousands of instanced props into tiny 16-bit `.glb` payloads.
- **Physical Thin-Lens Linear-HDR Vogel-Disk Bokeh Depth-of-Field (`./pbr3d`, `./entity`)**:
  - `Scene.postProcessing.dof` (`focusDistance`, `focusRange`, `maxBlur`, `focalLength`, `fStop`, `sensorHeight`, `highlightGain`, `enabled`) and `computeThinLensCoc3D` evaluate physical signed Circle-of-Confusion directly from `opaqueResolveTex.a` linear camera ray distance (`distCam`) with **zero extra MRT render targets** and lazy `dofHdrTex` allocation (`0` GPU cost when disabled).
  - Pre-folds screen-space `SSAO` into linear HDR before the 20-tap golden-angle (`2.39996323 rad`) Vogel-disk bokeh gather pass (`fsDofBokeh`), preserves `Transform.lookAt(target)` focus distance automatically on `Camera`, amplifies specular bokeh highlights via `highlightGain`, and prevents sharp foreground silhouettes from bleeding onto out-of-focus backgrounds.
- **Zero-DOM 3D Extruded & 45°-Beveled Typography + Analytical Vector-SDF `TextRenderer3D` (`./pbr3d`, `./entity`)**:
  - Built-in procedural vector & quadratic-Bezier glyph engine (`measureVectorText3D`) drives both watertight outward-CCW 8-face 45°-beveled 3D polygonal mesh extrusion (`createText3DGeometry` — casting real Dual-Cascade PCF shadows and supporting full metallic/iridescent/refractive glass `PhysicalMaterial3D`) and 16px-band-accelerated analytical Vector-SDF texture rasterization (`createSdfTextTexture3D`).
  - `TextRenderer3D` unifies `'sdf'` (crisp world/billboard badges defaulting to `alphaMode = 'MASK'` so Pass 1 writes exact `distCam` for razor-sharp DoF focus & Z-occlusion) and `'extruded'` 3D lettering with `billboard: 'none' | 'y-axis' | 'spherical'`, `BoxHelper3D` bounds, `Entity.clone()`, and exact `scene.raycast3D` picking.

```ts
import {
  Camera,
  PhysicalMaterial3D,
  TextRenderer3D,
  createEngine,
} from '@holtjs/stage/entity';
import { encodeMeshToGlb, instantiateGltf, loadGltfFromBytes } from '@holtjs/stage/gltf';
import { createOctahedronGeometry } from '@holtjs/stage/pbr3d';

const engine = await createEngine({ width: 1280, height: 720 });
const scene = engine.activeScene;
const cam = scene.createRootEntity('MainCam');
cam.transform.setPosition(0, 1.8, 7.5);
cam.transform.lookAt([0, 1.1, 0]);
cam.addComponent(Camera);

// 1. Encode & load 3,072 16-bit quantized EXT_mesh_gpu_instancing shards -> GPU drawIndexedIndirect culler
const shardGeom = createOctahedronGeometry(0.11, 0);
const glb = encodeMeshToGlb(
  [{ name: 'CrystalRing', geometry: shardGeom, instances: { matrices: ringMatrices, colors: ringColors, quantizeRotation16Bit: true } }],
  { quantize16Bit: true },
);
const { instancedRenderers } = instantiateGltf(await loadGltfFromBytes(glb), scene);
const imr = instancedRenderers[0]!;
const culler = await engine.createGpuIndirectCuller({
  geometry: imr.geometry!,
  capacity: imr.instanceCount,
  maxDistance: 42,
});
culler.writeInstances(imr.instanceMatrices!, imr.instanceColors, imr.instanceCount);
imr.bindGpuIndirectCuller(culler, imr.instanceCount);

// 2. Zero-DOM 3D 45-deg beveled gold hero title + crisp SDF world badge under thin-lens Bokeh DoF
const heroTitle = scene.createRootEntity('HeroTitle');
heroTitle.transform.setPosition(0, 1.2, 0);
heroTitle.addComponent(TextRenderer3D).configure({
  text: 'STAGE 0.41',
  mode: 'extruded',
  size: 0.72,
  depth: 0.22,
  bevelSize: 0.03,
  bevelSegments: 2,
  material: new PhysicalMaterial3D({ color: 0xfbbf24, metalness: 0.92, roughness: 0.14, clearcoat: 0.7 }),
});

const badge = scene.createRootEntity('SpecBadge');
badge.transform.setPosition(0, 0.42, 0.25);
badge.addComponent(TextRenderer3D).configure({
  text: 'EXT_mesh_gpu_instancing + Thin-Lens Bokeh DoF',
  mode: 'sdf',
  worldHeight: 0.24,
  color: '#f8fafc',
  backgroundColor: 'rgba(15, 23, 42, 0.84)',
  outlineWidth: 0.16,
  paddingPx: 14,
});

scene.postProcessing = {
  ssao: { radius: 0.55, intensity: 1.05 },
  dof: { focusDistance: 7.52, focusRange: 1.85, focalLength: 55, fStop: 1.4, maxBlur: 14, highlightGain: 1.65 },
  fxaa: true,
};
```

## 17. GPU-Driven Skeletal Crowd Instancing, Zero-MRT Screen-Space Reflections (`SSR`), Atmospheric Height-Fog & Interactive `TransformControls3D` (`v0.42.0`)

- **GPU-Driven Animated Skeletal Crowd Instancing (`bakeSkinnedCrowd3D`, `bakeSkinnedCrowdFromEntity3D`, `InstancedCrowdRenderer3D`, `encodeCrowdAnimParam3D`, `decodeCrowdAnimParam3D`, `GpuIndirectCullerOptions3D.crowd`)**:
  - Bakes up to `15` looping or one-shot `AnimationClip3D`s from any live or `.glb` `SkinnedMeshRenderer` hierarchy into a compact GPU `read-only-storage` joint-matrix palette (`crowdPalette`, `@group(2) @binding(0)`) without mutating the source `Entity`.
  - Evaluates 4-weight linear-blend skeletal skinning with sub-frame matrix interpolation (`mix(m0 * pos, m1 * pos, fLerp)`) directly inside `vsCrowdShadow`, `vsCrowdShadowFar`, and `vsCrowdPbr` (`0` per-frame CPU bone loops across `1,000+` characters).
  - Packs `(clipIndex, phase01)` into `instanceColors[i * 4 + 3]` (`encodeCrowdAnimParam3D(clip, phase) = 1 + clip + phase >= 1.0`, reserving `0.0` for `hideAgent()` GPU culling) while preserving `instanceColors[i * 4 + 0..2]` RGB team/outfit tint and the exact `80 B` (`20`-float) instance stride — so `engine.createGpuIndirectCuller({ crowd, capacity })` (`drawIndexedIndirect`) culls and compacts animated crowds on GPU in a single indirect draw call!
- **Zero-Extra-MRT Linear-HDR Screen-Space Reflections (`Scene.postProcessing.ssr`) & Physical Atmospheric Height-Fog (`Scene.fog`, `computeAtmosphericFogFactor3D`)**:
  - `fsSsr` reconstructs world position and geometric surface normals (`dpdx` / `dpdy` screen-space cross product) directly from `opaqueResolveTex.a` linear camera ray distance (`0` extra G-buffer MRTs; `ssrHdrTex` is lazily allocated only when `ssr.enabled` is true), tracing a 24..48-step quadratic ray march followed by 4-step binary-search hit refinement with Schlick-Fresnel grazing boost and screen-edge vignette fade before feeding into `DoF` + `Bloom` + `FXAA`.
  - `Scene.fog` extends Three.js `'linear' | 'exp' | 'exp2'` with `'height-exp'`, analytically integrating exponential vertical density decay (`rho(y) = rho0 * exp(-k * (y - baseHeight))`, Taylor-continuous `(1 - 0.5 * k * dy)` when `|k * dy| < 1e-3`) and forward solar Mie in-scattering (`sunScatterIntensity`, `sunScatterExponent`) across opaque, transparent, glass, and sky passes.
- **Three.js-Parity Interactive 3D `TransformControls3D` Gizmo (`./entity`)**:
  - Zero-DOM, zero-GC camera-adaptive `'world' | 'local'` `translate | rotate | scale` 3D manipulation gizmo (double-ribbed RGB shafts, 4-sided pyramidal arrowheads, `XY`/`XZ`/`YZ` plane quads, 3D wireframe scale end-cubes + uniform `XYZ` center octahedron, and 48-segment arcball rotation rings with active sweep sector indicators).
  - Performs analytical ray-segment/plane/ring picking (`pickAxisFromRay`) and constrained dragging (`pointerDown` / `pointerMove` / `pointerUp`) with `translationSnap` / `rotationSnapDeg` / `scaleSnap`, automatic rotated-parent transform compensation (`inv(parentWorld)`), linked `OrbitControls3D` auto-lock during drag, and atomic `cancelDrag()` rollback.

```ts
import {
  Camera,
  InstancedCrowdRenderer3D,
  OrbitControls3D,
  PhysicalMaterial3D,
  TransformControls3D,
  bakeSkinnedCrowdFromEntity3D,
  createEngine,
} from '@holtjs/stage/entity';

const engine = await createEngine({ width: 1280, height: 720 });
const scene = engine.activeScene;
const camEnt = scene.createRootEntity('EditorCam');
camEnt.transform.setPosition(0, 3.4, 12);
const cam = camEnt.addComponent(Camera);
camEnt.transform.lookAt([0, 1.3, -3]);
const orbit = new OrbitControls3D({ camera: cam, target: [0, 1.3, -3] });

// 1. Bake 3 skeletal clips once -> render 1,024 independently phased characters in 1 GPU indirect draw!
const bakedCrowd = bakeSkinnedCrowdFromEntity3D(soldierPrefab, [marchClip, cheerClip, runClip], { sampleFps: 24 });
const crowd = scene.createRootEntity('PlazaCrowd').addComponent(InstancedCrowdRenderer3D).configure({
  crowd: bakedCrowd,
  capacity: 1024,
  material: new PhysicalMaterial3D({ color: 0xffffff, roughness: 0.34, metalness: 0.25 }),
});
for (let i = 0; i < 1024; i++) {
  crowd.setAgent(i, {
    position: [(i % 32) * 0.6 - 9.3, 0, -Math.floor(i / 32) * 0.85],
    color: i % 2 === 0 ? 0x38bdf8 : 0xfbbf24,
    clip: i % 3 === 0 ? 'cheer' : 'march',
    phase: (i * 0.137) % 1,
  });
}
const culler = await engine.createGpuIndirectCuller({ crowd: bakedCrowd, capacity: 1024 });
culler.writeInstances(crowd.instanceMatrices, crowd.instanceColors, 1024);
crowd.bindGpuIndirectCuller(culler, 1024);

// 2. Zero-MRT Screen-Space Reflections + Physical Atmospheric Height-Fog + Interactive TransformControls3D
scene.fog = {
  enabled: true,
  mode: 'height-exp',
  color: 0x243e63,
  density: 0.038,
  baseHeight: 1.4,
  heightFalloff: 0.3,
  sunScatterIntensity: 0.6,
};
scene.postProcessing = {
  ssao: { radius: 0.55, intensity: 0.75 },
  ssr: { enabled: true, intensity: 0.9, maxDistance: 24, thickness: 0.45, steps: 28 },
  fxaa: { enabled: true },
};

const gizmo = scene.createRootEntity('PropGizmo').addComponent(TransformControls3D).configure({
  target: heroPropEntity,
  camera: cam,
  orbitControls: orbit,
  mode: 'translate',
  space: 'world',
  translationSnap: 0.25,
  rotationSnapDeg: 15,
});
```

## 18. Heterogeneous Multi-Geometry Single-Draw `BatchedMesh3D`, Studio `RectAreaLight` & Zero-MRT Contact Shadows + Volumetric God-Rays (`v0.43.0`)

`v0.43.0` brings Three.js `BatchedMesh` multi-geometry dynamic batching, analytical studio `RectAreaLight` softboxes, and zero-extra-render-target screen-space Contact Shadows + Crepuscular Volumetric God-Rays into `@holtjs/stage/pbr3d` and `@holtjs/stage/entity`:

1. **Heterogeneous Multi-Geometry Single-Draw GPU `BatchedMesh3D` & `BatchedMeshRenderer3D`**:
   - Unlike `InstancedMeshRenderer` (1 geometry × `N` instances) or `mergeStaticMeshes3D` (static CPU vertex baking), `BatchedMesh3D` packs up to `262,144` unique template vertices across **distinct `Geometry3D` meshes** (pillars, rocks, streetlamps, crates, signs) into one non-duplicated GPU `read-only-storage` pool (`batchPoolVerts`) and packs `(instanceId << 18) | poolVertexIdx` into `uint32` draw indices.
   - Renders up to `16,384` heterogeneous instances in **1 single `drawIndexed` call** (`0` VBOs bound, preserving GPU post-transform vertex caching). Moving, rotating, recoloring, or hiding any prop (`setPoseAt`, `setMatrixAt`, `setColorAt`, `setVisibleAt`) updates only its `80 B` instance slot with **`0` CPU geometry re-baking and `0` vertex/index buffer re-uploads** (`deleteInstance()` + `setGeometryIdAt()` + `optimize()` compact the index stream on demand).
2. **Three.js-Parity Studio Rectangular Area Lights (`RectAreaLight3D`, `RectAreaLight`, `RectAreaLightHelper3D`, `computeRectAreaLight3D`)**:
   - Evaluates 5-point stratified rectangular solid-angle diffuse irradiance + Karis representative-point glossy rectangular area specular across up to `8` 6-plane frustum-culled and power/distance-ranked `RectAreaLight` panels per frame (`twoSided` or single-sided, oriented along `-Z` `worldForward` so `transform.lookAt(target)` aims the softbox directly at `target`).
3. **Zero-Extra-MRT Screen-Space Contact Shadows (`Scene.shadows.contactShadows`) & Crepuscular Volumetric Sun God-Rays (`Scene.postProcessing.godRays`, `computeSunScreenProjection3D`)**:
   - Packs fine-detail `0.05..2.0 m` screen-space contact shadow visibility and jittered solar-corona-weighted radial sun-shaft scattering directly into the `.b` and `.a` channels of the half-resolution depth-bilateral `ssaoTexA` / `ssaoTexB` pipeline (**`0` extra `GPUTexture`s, `0` extra passes**).

```ts
import {
  BatchedMeshRenderer3D,
  PhysicalMaterial3D,
  RectAreaLight,
  RectAreaLightHelper3D,
  createBoxGeometry,
  createCylinderGeometry,
  createIcosphereGeometry,
} from '@holtjs/stage/entity';

// 1. 1,000+ heterogeneous props across distinct geometries in 1 single drawIndexed call (0 VBOs bound!)
const worldBatch = scene.createRootEntity('PlazaProps').addComponent(BatchedMeshRenderer3D).configure({
  material: new PhysicalMaterial3D({ color: 0xffffff, roughness: 0.3, metalness: 0.45 }),
  initialInstanceCapacity: 1024,
});
const gPillar = worldBatch.addGeometry(createCylinderGeometry(0.28, 0.34, 4.2, 16));
const gCrate = worldBatch.addGeometry(createBoxGeometry(0.9, 0.9, 0.9, 0.04, 2));
const gCrystal = worldBatch.addGeometry(createIcosphereGeometry(0.35, 1));

const prop0 = worldBatch.addInstance(gPillar, { position: [-3.2, 2.1, -6.0], color: 0x94a3b8 });
const prop1 = worldBatch.addInstance(gCrystal, { position: [1.4, 0.9, -2.5], yawRad: 0.8, color: 0x38bdf8 });
// Dynamic transform, tint & O(1) GPU visibility toggle with 0 vertex/index buffer re-uploads!
worldBatch.setPoseAt(prop1, { position: [1.4, 1.35, -2.5], yawRad: 1.4, scale: 1.15 });
worldBatch.setVisibleAt(prop0, true);

// 2. Studio RectAreaLight softbox + wireframe RectAreaLightHelper3D
const softbox = scene.createRootEntity('StudioSoftbox');
softbox.transform.setPosition(-4.0, 2.0, 1.5).lookAt([0, 0.4, 3.0]);
softbox.addComponent(RectAreaLight).configure({
  color: 0x22d3ee,
  intensity: 11.5,
  width: 2.8,
  height: 2.0,
  range: 24,
  twoSided: true,
});
softbox.addComponent(RectAreaLightHelper3D);

// 3. Zero-MRT Screen-Space Contact Shadows + Crepuscular Volumetric God-Rays (0 extra render targets!)
scene.shadows.contactShadows = { enabled: true, intensity: 0.88, maxDistance: 0.52, thickness: 0.14, steps: 20 };
scene.postProcessing = {
  ...scene.postProcessing,
  godRays: { enabled: true, intensity: 0.92, decay: 0.96, color: 0xfde68a, steps: 36, skyThreshold: 72 },
};
```

## 19. Zero-Entity Per-Instance 3D Raycasting, Live 360° `ReflectionProbe3D` Box-Parallax, Subsurface + `KHR_materials_specular`, Chibi/Quadruped Auto-Rig & `@holtjs/stage/agent` (`v0.44.1`)

`v0.44.1` closes Three.js / Galacean gaps across hardware-instanced & batched 3D picking, indoor reflection probes, subsurface material scattering, stylized chibi & quadruped Auto-Rig retargeting, and live AI agent NPC dialogue (`@botiverse/oar`):

1. **Zero-Entity Per-Instance 3D Raycasting (`raycastInstancedMesh3D`, `raycastBatchedMesh3D`, `MeshRaycastHit3D.instanceId` / `geometryId`)**:
   - `Scene.raycast3D()`, `Scene.pick3D()`, and `Script.onClick()` now pick across `10,000+` `InstancedMeshRenderer`, `InstancedCrowdRenderer3D`, and heterogeneous `BatchedMeshRenderer3D` instances with **`0` child `Entity` allocations**.
   - Uses `O(1)` world bounding-sphere broadphase culling before inverting any `4×4` instance matrix and raycasts directly against `BatchedMesh3D`'s non-duplicated template vertex pool (`_poolVerts`), automatically skipping hidden (`setVisibleAt(id, false)`) and deleted slots and returning exact `instanceId` + `geometryId`.
2. **Live 360° `ReflectionProbe3D` with Indoor AABB Parallax-Corrected Box Projection (`bakeAsync`, `bakeEquirectHdrFromCubemapFaces3D`, `computeBoxParallaxDirection3D`)**:
   - Captures surrounding 3D scenes across 6 `90°` cubemap directions via `engine.renderToTargetAsync`, algebraically inverts ACES Filmic tone mapping into a 5-mip linear-HDR `HdrImage3D`, and intersects reflected rays against `[boxMin, boxMax]` in WGSL (`parallaxCorrectReflDir3D`, `ExtFrameUniforms` `3968 B < 4096 B`) for spatially accurate indoor wall/window reflection parallax.
3. **Zero-Stride-Bloat Subsurface Translucency & glTF 2.0 `KHR_materials_specular` (`256 B` `MeshUniforms` preserved)**:
   - Packs `PhysicalMaterial3D.subsurface`, `subsurfaceColor`, `subsurfacePower`, `specularIntensity`, and `specularColor` into unused sign/bit lanes of `shadeCfg.xy` (`256 B` UBO stride unchanged), illuminating backlit jade, cozy chibi skin, and foliage leaves while supporting lossless `KHR_materials_specular` `.glb` round-trip and zero-bleed `4×4`-padded `COLOR_0` palette cell baking.
4. **Stylized Chibi & 20-Bone Quadruped Auto-Rig Retargeting + `@holtjs/stage/agent` (`@botiverse/oar` Runtime Bridge)**:
   - Expands `detectHumanoidBoneMap` across VRM (`J_Bip_*`), Character Creator (`CC_Base_*`), Unreal (`*_01_l`), Rigify (`DEF-*`), and AI Auto-Rig hierarchies with `strideScaleMode: 'leg-length'` + `anchorHipsToTargetBind`; adds 20-bone `QUADRUPED_BONES_3D` (`detectQuadrupedBoneMap`, `retargetQuadrupedClip`, `attachToQuadrupedSocket`) and `normalizeCharacterEntity3D` (`stylizedPreset: 'cozy-chibi'`).
   - New `@holtjs/stage/agent` subpath binds any `@botiverse/oar` `Session` (`claude`, `codex`, `grok`, `antigravity`, `pi`, `cursor`, `kimi`, `dsh`) to a 3D/2.5D character `Entity` (`AgentNpcScript`, streaming `text_delta` speech bubbles & `./subtitles`, procedural lip-sync, `CameraDirector3D` framing, `createStageWorldMcpTools` `HostTool[]`, and `createOarBridgeHost` ↔ `createRemoteOarSession`).

```ts
import { ReflectionProbe3D, PhysicalMaterial3D, detectQuadrupedBoneMap } from '@holtjs/stage/entity';
import { loadGltfIntoScene, normalizeCharacterEntity3D } from '@holtjs/stage/gltf';
import { AgentNpcScript, createStageWorldMcpTools } from '@holtjs/stage/agent';

// 1. Bake live 6-face indoor ReflectionProbe3D with AABB Box-Parallax
const probe = scene.createRootEntity('RoomProbe').addComponent(ReflectionProbe3D).configure({
  resolution: 64,
  equirectWidth: 256,
  boxProjection: true,
  boxSize: [10, 4.8, 12],
  intensity: 1.25,
});
await probe.bakeAsync(engine);

// 2. Load & normalize a stylized cozy-chibi villager .glb (grounds minY=0, 1.35m height, matte clay subsurface PBR)
const villager = await loadGltfIntoScene(scene, chibiGlbBytes);
normalizeCharacterEntity3D(villager.root, { targetHeight: 1.35, stylizedPreset: 'cozy-chibi' });

// 3. Bind @botiverse/oar Session + MCP world HostTools to the 3D character
const npc = villager.root.addComponent(AgentNpcScript).bindSession(oarSession, { displayName: 'Sprout' });
const worldTools = createStageWorldMcpTools({ scene, controller: npc });
await npc.say('Hello! Check who is standing nearby and wave!');
```

## 20. Hardware GPU Vertex Skinning & Morph Storage, Per-Instance Selection `Outline3D` (with X-Ray) & Physical Rayleigh/Mie Sky + Volumetric Cloud Dome (`v0.45.0`)

`v0.45.0` completes Three.js and Galacean parity across zero-CPU-loop hero skeletal deformation, single-instance silhouette selection outlines (even inside merged `BatchedMeshRenderer3D` pools), and physical atmospheric sky & volumetric cumulus cloud rendering:

1. **Hardware GPU Vertex Skinning & Morph-Target Storage (`SkinnedMesh3D`, `evaluateGpuSkinVertexCPU3D`, `SkinnedMeshRenderer.gpuSkinning = true`)**:
   - Uploads static bind-pose vertices (`JOINTS_0`, `WEIGHTS_0`) and up to `16` BlendShape `MorphTarget3D[]` delta vectors (automatically synthesizing tangent-accurate normal deltas at bind time when `normalDeltas` are omitted) **once** into GPU buffers.
   - Evaluates Morph-before-Skin linear-blend skeletal deformation 100% on the GPU across `vsSkinnedShadow`, `vsSkinnedShadowFar`, and `vsSkinnedPbr` (`0` CPU per-vertex loops, `0` per-frame VBO re-uploads), uploading only the compact `20 + nJoints * 16` float `heroSkinPose` storage buffer when bone transforms or morph weights change, while gating on-demand CPU `scene.raycast3D()` behind an `O(1)` conservative bounding-sphere broadphase check.
2. **Exact Per-Entity & Per-Instance Screen-Space Silhouette Selection `Outline3D` (Visible + Behind-Wall X-Ray) & Stylized Depth-Discontinuity Ink (`OutlineOptions3D`, `Scene.postProcessing.outline`, `Scene.setEntityOutline`)**:
   - Draws targeted `(groupId, linearRayDist)` silhouette masks across `MeshRenderer`, GPU-skinned `SkinnedMeshRenderer`, single `firstInstance` slots of `InstancedMeshRenderer` (`setOutlineInstance(id, 1 | 2)`), and single `[firstIndex, indexCount]` slices of `BatchedMeshRenderer3D` (`0` geometry cloning, `0` extra passes when inactive).
   - Composites crisp display-sRGB primary/secondary selection rings, FP16-safe integer-fetched (`textureLoad`) behind-wall X-ray contours & hologram fills (`hiddenColor`, `hiddenOpacity`), and zero-draw stylized cel/cozy depth-discontinuity ink contours (`inkStrength`, `inkColor`).
3. **Physical Rayleigh + Cornette-Shanks/Henyey-Greenstein Mie Atmospheric Sky (`Scene.sky.mode = 'physical'`) & Dual-Layer Procedural Volumetric FBM Cumulus Cloud Dome (`Scene.sky.clouds`, `computeAtmosphericSkyColor3D`)**:
   - Evaluates spherical-shell Chapman optical air-mass extinction across wavelength-dependent Rayleigh + forward Mie phase functions — shifting naturally from deep midday azure zeniths (`B > G > R`) to golden-crimson sunsets (`R > G > B`) — alongside wind-advected 4-octave dual-layer FBM cumulus clouds with sun-stepped self-shadowing and golden silver-linings (`ExtFrameUniforms` `4064 B <= 4096 B`), reflected automatically in `ReflectionProbe3D`, `PlanarReflector3D`, and `SSR`.

```ts
// 1. Physical Rayleigh + Mie golden-hour sky & self-shadowed volumetric FBM cumulus cloud dome
scene.sky = {
  mode: 'physical',
  sunDirection: [0.54, 0.24, -0.806],
  rayleigh: 1.45,
  turbidity: 2.35,
  mieCoefficient: 0.014,
  mieDirectionalG: 0.84,
  sunGlow: 1.25,
  clouds: {
    enabled: true,
    coverage: 0.62,
    density: 0.95,
    altitude: 340,
    speed: 1.2,
    silverLining: 0.92,
  },
};

// 2. Raycast-pick a single prop inside BatchedMeshRenderer3D & outline both a GPU-skinned hero + that 1 prop!
scene.setEntityOutline(heroVillagerRoot, 1); // Primary golden ring + cyan behind-wall X-ray silhouette
const hit = scene.pick3D(pointerX, pointerY);
if (hit?.renderer === worldBatch && hit.instanceId !== undefined) {
  worldBatch.setOutlineInstance(hit.instanceId, 2); // Outlines ONLY hit.instanceId inside the batch!
}

scene.postProcessing = {
  ...scene.postProcessing,
  outline: {
    enabled: true,
    color: 0xfde047,
    secondaryColor: 0x38bdf8,
    thickness: 3.0,
    hiddenColor: 0x38bdf8,
    hiddenOpacity: 0.55,
    inkStrength: 0.28,
  },
};
```

## 21. 4-Layer Splat-Blended 3D `TerrainRenderer3D` (LOD Skirts & Physics Sync), Multi-Material `Geometry3D.groups` + `Occluder3D` Culling & Depth-Aware 3D `WaterRenderer3D` (`v0.46.0`)

`v0.46.0` closes Three.js and Galacean open-world parity across 4-biome splat-blended heightfield terrains, single-VBO/IBO multi-material sub-meshes (`BufferGeometry.groups` / `SubMesh`), conservative solid-box occlusion culling, and depth-refracted 3D ocean/lagoon water:

1. **4-Layer Splat-Blended 3D Heightfield Terrain (`TerrainRenderer3D`, `createTerrainGeometry3D`, `updateTerrainGeometry3D`, `createTerrainMaterial3D`, `createProceduralTerrainAtlas3D`, `raycastTerrain3D`)**:
   - Evaluates altitude- and slope-driven 4-biome splat weights (`Sand -> Meadow Grass -> Cliff Rock -> Alpine Snow`) plus shoreline wet-sand darkening & gloss across a `2×2` seamless periodic biome detail atlas (`[0.04..0.46]` quadrant inset preventing bilinear/mip seam bleed).
   - Supports live circular terrain sculpting (`sculptCircle` `raise | lower | smooth | flatten`) and 4-channel RGBA8 splat-brush painting (`paintSplatCircle`), crack-free `lodStep` perimeter snapping & downward `skirtDepth` strips (preserving border smooth normals), `O(rows + cols)` 2D Grid-DDA `raycastTerrain3D` (`Scene.raycast3D` / `Scene.pick3D`), and 1:1 zero-copy `Float32Array` sharing with `@holtjs/stage/physics3d` (`createGridHeightfieldShape3D(terrain.toHeightfieldOptions())`).
2. **Multi-Material Sub-Meshes (`GeometrySubMesh3D`, `Geometry3D.groups`, `addGeometryGroup3D`, `mergeSubMeshGeometries3D`, `MeshRenderer.materials`, `SkinnedMeshRenderer.materials`) & Conservative `Occluder3D` Culling (`OccluderBox3D`, `isSphereOccludedByBox3D`)**:
   - Draws multiple `Material3D` slots (`[start, count, materialIndex]` via WebGPU `firstIndex`) from **1 shared VBO/IBO** across shadow cascades, opaque PBR, 2-pass refractive glass, alpha-blend, GPU-skinned `SkinnedMeshRenderer`, and `Outline3D` silhouette passes, returning exact `groupIndex` and `materialIndex` on `raycastMesh3D`.
   - `Occluder3D` builds analytical 5-plane convex shadow frustums from solid boxes (`Scene3D.occluders`, perspective & orthographic cameras, with non-self-occluding sphere-box overlap guard) to cull hidden meshes and individual `InstancedMesh3D` instances before GPU submission (`occlusionCulledMeshes`, `occlusionCulledInstances`).
3. **Depth-Aware 3D Gerstner Ocean & Shoreline Surf Foam (`WaterRenderer3D`, `createWaterMaterial3D`, `evaluateGerstnerWave3D`)**:
   - Displaces water vertices via 4-component 3D Trochoidal Gerstner swells matching CPU `sampleWave` / `sampleSurfaceY` 1:1 for boat/character buoyancy, refracts the underwater seabed via depth-guarded `opaqueResolveTex` reads, applies Beer-Lambert shallow-turquoise-to-deep-sapphire optical absorption, and renders animated shoreline/obstacle depth-intersection surf foam rings + crest whitecaps, Dual-Cascade CSM directional shadows, Fresnel sky/HDRI reflections, GGX solar glitter, and `Scene.fog`.

```ts
import {
  MeshRenderer,
  Occluder3D,
  PhysicalMaterial3D,
  TerrainRenderer3D,
  WaterRenderer3D,
  createBoxGeometry,
  createCylinderGeometry,
  mergeSubMeshGeometries3D,
} from '@holtjs/stage/entity';
import { PhysicsWorld3D, createGridHeightfieldShape3D } from '@holtjs/stage/physics3d';

// 1. 4-biome splat-blended heightfield terrain + live brush sculpting & 1:1 zero-copy PhysicsWorld3D collider
const terrain = scene.createRootEntity('IslandTerrain').addComponent(TerrainRenderer3D).configure({
  width: 64,
  depth: 64,
  cols: 129,
  rows: 129,
  waterLevel: 0.0,
  skirtDepth: 2.5,
  heightFn: (x, z) => 5.8 * Math.exp(-(x * x + z * z) / 260) - 2.4,
});
terrain.sculptCircle(4.0, 2.5, 3.2, 0.85, 'flatten', 0);
terrain.paintSplatCircle(0, 0, 5.0, [0.85, 0.15, 0, 0], 0.6); // Paint sandy trail

const physics = new PhysicsWorld3D();
physics.addCollider({ shape: createGridHeightfieldShape3D(terrain.toHeightfieldOptions()) });

// 2. Multi-material lighthouse (1 shared VBO/IBO, 3 Material3D slots) + solid-box Occluder3D wall
const lighthouseGeo = mergeSubMeshGeometries3D([
  { geometry: createCylinderGeometry(1.1, 1.35, 4.4, 24), materialIndex: 0 },
  { geometry: createBoxGeometry(1.6, 1.2, 1.6), materialIndex: 1 },
]);
const lighthouse = scene.createRootEntity('Lighthouse').addComponent(MeshRenderer);
lighthouse.geometry = lighthouseGeo;
lighthouse.setMaterials([
  new PhysicalMaterial3D({ color: 0xf8fafc, roughness: 0.55 }),
  new PhysicalMaterial3D({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 }),
]);

const seawall = scene.createRootEntity('Seawall');
seawall.transform.setPosition(0, 1.8, -6.0);
seawall.addComponent(Occluder3D).configure({ halfExtents: [5.0, 1.8, 0.6] });

// 3. Depth-refracted 3D Gerstner ocean water with shoreline surf foam & 1:1 CPU boat buoyancy
const ocean = scene.createRootEntity('LagoonWater').addComponent(WaterRenderer3D).configure({
  width: 140,
  depth: 140,
  cols: 128,
  rows: 128,
  waterLevel: 0.0,
  shallowColor: 0x2dd4bf,
  deepColor: 0x0c4a6e,
  foamWidth: 1.15,
});
const wave = ocean.sampleWave(boatX, boatZ, engine.time.totalTime); // 1:1 with WGSL vertex shader
```

## 22. Biome-Aware GPU `FoliageRenderer3D` (`MeshSurfaceSampler3D`), 3D Motion Ribbon `TrailRenderer3D` & L2 Spherical Harmonics + `LightProbeVolume3D` GI (`v0.47.0`)

`v0.47.0` adds Three.js- and Galacean-parity GPU vegetation scattering, Catmull-Rom 3D motion ribbon trails, and energy-conserving L2 Spherical Harmonics + spatial 3D trilinear `LightProbeVolume3D` global illumination (`0.0 kB` 2D root barrel impact):

1. **Biome-Aware GPU Wind-Animated & Trample-Reactive Vegetation (`FoliageRenderer3D`, `createMeshSurfaceSampler3D`, `createGrassBladeGeometry3D`, `scatterTerrainFoliage3D`, `createFoliageMaterial3D`, `updateFoliageTrample3D`)**:
   - **Three.js `MeshSurfaceSampler` Parity (`O(T)` CDF + `O(log T)` Binary Search)**: `createMeshSurfaceSampler3D(geometry, { groupIndex, minNormalY, seed })` uniformly samples area-weighted surface points, normals, and UVs across any 3D `Geometry3D` — supporting `Geometry3D.groups` `groupIndex` sub-mesh isolation and `minNormalY` horizontal roof/shelf filtering (for example, scattering rooftop moss strictly onto upward architrave slabs).
   - **Single-Draw Biome Terrain Scattering & `O(1)` Live Entity Trample**: `FoliageRenderer3D.scatterOnTerrain(terrain, opts)` rejects underwater beaches (`waterLevel` + `minHeightAboveWater`), steep cliffs (`maxSlopeDeg`), non-matching splat channels (`biomeChannel`), and building `excludeCircles`, packing thousands of grass/wildflower tufts into 1 `InstancedMesh3D` (`0` child `Entity` overhead). Coherent world-space wind gusts and radial `trampleTarget` (`Entity | Vec3`) push/sag displacement project onto each randomly yawed blade's local basis (`hookWorldOrigin`, `hookWorldRight`, `hookWorldFwd`) across Dual-Cascade shadow and PBR passes (`0` CPU blade loops, `0` pipeline recompilation).
2. **Galacean-Parity 3D Motion Ribbon Trails (`TrailRenderer3D`, `buildTrailGeometry3D`, `createTrailMaterial3D`, `updateTrailMaterial3D`)**:
   - Tracks moving 3D entities or `localOffset` blade/wand tips with `minVertexDistance` knot capture, `lifetime` tail pruning, Catmull-Rom `cornerSubdivisions`, `'view' | 'world-up' | 'point-up'` cross-axis orientation, HDR emissive inner-core + Bloom `'additive'` or `'alpha'` WGSL shading, and zero-GC in-place `Geometry3D` buffer reuse.
3. **Three.js `LightProbe` / Galacean `SphericalHarmonics3` L2 9-Band Spherical Harmonics & Spatial `LightProbeVolume3D` GI (`LightProbe3D`, `LightProbeVolume3D`, `projectHdrToSh3D`, `projectAtmosphericSkyToSh3D`, `evaluateShIrradiance3D`, `packL1ProbeExitanceCorners3D`)**:
   - `LightProbe3D` projects `.hdr` panoramas (`fromHdr`), physical Rayleigh/Mie `Scene.sky` atmospheres (`fromSky`), or analytical directional lights (`addDirectionalLight`) onto `27`-float L2 SH9 coefficients evaluated per-pixel via Ramamoorthi & Hanrahan cosine convolution.
   - `LightProbeVolume3D` bakes spatially varying `PointLight`, `SpotLight`, sky, and sun-bounce radiance across an `nx × ny × nz` 3D SH9 grid (with optional `raycastOcclusion: true` so walls block indirect light bleed!) and evaluates per-pixel trilinear L1 diffuse exitance in `fsMeshPbr` via a dedicated zero-idle-upload `GiProbeUniforms` UBO (`688 B`), keeping `ExtFrameUniforms` strictly within a single 4 KB uniform page (`4064 B <= 4096 B`).

```ts
import {
  FoliageRenderer3D,
  LightProbe3D,
  LightProbeVolume3D,
  TrailRenderer3D,
} from '@holtjs/stage/entity';

// 1. L2 9-band sky Spherical Harmonics + baked 3D trilinear LightProbeVolume3D GI
scene.createRootEntity('SkySH').addComponent(LightProbe3D).fromSky(scene.sky, { intensity: 0.65 });

const giVol = scene.createRootEntity('ShrineGI').addComponent(LightProbeVolume3D).configure({
  size: [16, 6, 10],
  resolution: [4, 2, 3],
  intensity: 1.3,
});
giVol.bakeFromScene({ punctualLightScale: 1.5, raycastOcclusion: true });

// 2. Biome-filtered GPU wind-animated meadow grass parted in O(1) by a moving player/orb Entity
const grass = scene.createRootEntity('MeadowGrass').addComponent(FoliageRenderer3D).configure({
  windStrength: 0.26,
  trampleTarget: heroEntity,
  trampleRadius: 2.1,
});
grass.scatterOnTerrain(terrain, {
  count: 3600,
  biomeChannel: 'grass',
  waterLevel: 0.0,
  maxSlopeDeg: 32,
  excludeCircles: [[0, -2, 3.0]],
});

// 3. Catmull-Rom smoothed 3D HDR motion ribbon attached to a sword/wand tip
heroEntity.addComponent(TrailRenderer3D).configure({
  lifetime: 0.85,
  widthStart: 0.48,
  widthEnd: 0.03,
  localOffset: [0, 1.15, 0],
  cornerSubdivisions: 3,
  colorStart: 0x7dd3fc,
  colorEnd: 0x6366f1,
  emissiveIntensity: 2.6,
});
```

## 23. Flat-TypedArray 8-Bin SAH `MeshBVH3D`, Zero-CPU 3D Weather & 5-Ray Occluded Lens Flares (`v0.48.0`)

`@holtjs/stage` (`v0.48.0`) brings `three-mesh-bvh`-class `O(log T)` spatial triangle acceleration, zero-CPU camera-wrapped 3D storm precipitation, and 5-ray aperture-occluded cinematic lens flares directly into `@holtjs/stage/pbr3d` and `@holtjs/stage/entity` (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` preserved at `4064 B <= 4096 B`):

1. **Flat-TypedArray 8-Bin SAH `MeshBVH3D` (`buildMeshBvh3D`, `clearMeshBvh3D`, `raycastMeshBvh3D`, `Geometry3D.bvh`, `MeshRenderer.buildBvh` / `clearBvh`)**:
   - Packs `nodeBounds` (`Float32Array`, `6` floats/node), `nodeMeta` (`Int32Array`, `2` ints/node), `triOrder` (`Uint32Array`), and `triGroupIndices` (`Int16Array | null`, preserving `Geometry3D.groups` `groupIndex` and `materialIndex` 1:1 with brute-force `raycastGeometry3D`) with **`0` per-node JS heap objects** and a zero-allocation front-to-back ordered stack raycaster.
   - Prunes **`97%..99.7%`** of triangles (`6` triangles tested on a `19,328`-triangle astrolabe = `3,221×` pruning), rebuilds lazily on `geometry.version++`, and supports `{ firstHitOnly: true }` early-out across `Scene.raycast3D()`, `Scene.mixSpatialAudio3D()`, `LightProbeVolume3D.bakeFromScene()`, and `LensFlare3D` occlusion checks.
2. **Zero-CPU Camera-Wrapped 3D Precipitation (`WeatherRenderer3D`, `createWeatherGeometry3D`, `createWeatherMaterial3D`, `updateWeatherMaterial3D`, `evaluateWeatherParticlePosition3D`)**:
   - Packs thousands of motion-blurred 3D rain streaks or tumbling 6-petal snowflakes plus expanding double-ripple ground/water splash rings into `1` static `Geometry3D` (`1` `drawIndexed` call, `0` per-frame CPU particle simulation loops, `0` VBO re-uploads), wrapping seamlessly around the active camera inside a toroidal `boxSize` modulo volume and switching `'rain' <-> 'snow'` in `O(1)` via `weather.setMode('snow')`.
3. **5-Ray Aperture-Occluded Screen-Space `LensFlare3D` (`LensFlare3D`, `computeLensFlareElements3D`, `createLensFlareGeometry3D`, `createLensFlareMaterial3D`, `updateLensFlareMaterial3D`)**:
   - Renders a 12-ray starburst solar/beacon corona, horizontal cinema anamorphic streak, chromatic hexagonal iris ghosts, and dispersion halo rings in `1` additive `drawIndexed` call (`8` quads), attenuated smoothly across `[0.0 .. 1.0]` by 5-ray `O(log T)` `MeshBVH3D` aperture penumbra occlusion (automatically ignoring self, descendant, and `tag === 'flare-transparent'` meshes).

```ts
import {
  LensFlare3D,
  MeshRenderer,
  WeatherRenderer3D,
  createTorusKnotGeometry,
} from '@holtjs/stage/entity';

// 1. Precompute flat-TypedArray 8-bin SAH MeshBVH3D on a high-poly 3D mesh (>3,000x triangle pruning)
const astro = scene.createRootEntity('Astrolabe').addComponent(MeshRenderer);
astro.geometry = createTorusKnotGeometry(1.2, 0.28, 240, 28, 3, 5);
astro.buildBvh({ maxLeafTris: 6, strategy: 'sah' });

// 2. Zero-CPU camera-wrapped 3D storm rain streaks + expanding harbor water splash rings (1 draw call)
const storm = scene.createRootEntity('Storm').addComponent(WeatherRenderer3D).configure({
  mode: 'rain',
  count: 3500,
  splashCount: 1000,
  boxSize: [28, 18, 28],
  wind: [3.4, 1.15],
  groundY: 0.05,
});

// 3. 5-ray MeshBVH3D aperture-occluded lighthouse beacon LensFlare3D
beaconEntity.addComponent(LensFlare3D).configure({
  sourceMode: 'point',
  intensity: 1.5,
  color: 0xfff7ed,
  streakColor: 0x38bdf8,
  apertureRadius: 0.38,
  occludeByScene: true,
});
```

## 24. Multi-Material 3D CSG Booleans, Screen-Space `FatLineRenderer3D`, Cinema Post-FX & Zero-Black-Screen 3D Fallback (`v0.49.0`)

`@holtjs/stage` (`v0.49.0`) adds zero-dependency multi-material 3D solid boolean operations, Three.js `Line2`-parity anti-aliased & dashed wide 3D lines, zero-extra-pass cinema post-processing, and universal two-tier zero-black-screen 3D software fallback (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` held strictly at `4064 B <= 4096 B`):

1. **Zero-Dependency Multi-Material 3D CSG Solid Booleans (`csgBoolean3D`, `csgUnion3D`, `csgSubtract3D`, `csgIntersect3D`, `CsgBooleanOptions3D`)**:
   - Coplanar-safe 3D BSP solid boolean operations (`A ∪ B`, `A \ B`, `A ∩ B`) supporting `4×4` `transformA` / `transformB` matrices (with negative-determinant winding inversion), `O(N)` disjoint-AABB fast paths, smooth vertex normal & UV edge interpolation, automatic multi-material `Geometry3D.groups` compaction (`cutMaterialIndex` assigns a distinct material to carved archway/window/crater interior faces), and `{ buildBvh: true }` flat-TypedArray SAH `MeshBVH3D` attachment.
2. **Three.js `Line2`-Parity Screen-Space Anti-Aliased & Dashed `FatLineRenderer3D` (`createFatLineGeometry3D`, `createFatLineMaterial3D`, `updateFatLineMaterial3D`, `FatLineRenderer3D`)**:
   - Overcomes WebGPU's hardware `1px` `line-list` width cap using a single `8`-float stride `Geometry3D` (`4` vertices / `6` indices per segment, `22`-bit exact IEEE-754 `f32` per-vertex `RGB555` color stops + width taper + cumulative 3D arc-length), homogeneous `w = 0.05` near-plane clipping, constant screen-pixel or physical `worldUnits: true` meter thickness, analytical 2D capsule SDF rounded joins & sub-pixel AA, and GPU-animated `dashSize` / `gapSize` / `dashSpeed`.
3. **Zero-Extra-Pass Cinema Post-FX (`chromaticAberration`, `splitToning`, `filmGrain`) & Two-Tier Zero-Black-Screen 3D Fallback (`isRgbaFrameBlank3D`, `createSoftwareFallbackGpuDeviceShim3D`, `renderScene3DFallbackRgba`, `renderScene3DFallbackCanvas2D`, `Engine.isSoftwareFallback`)**:
   - Evaluates radial lens `chromaticAberration`, perceptual shadow/highlight `splitToning`, and highlight-protected silver-halide `filmGrain` directly inside `fsToneMapSrgb` using 6 previously reserved float lanes (`ExtFrameUniforms = 4064 B`, `0` extra render passes).
   - Automatically detects missing WebGPU or empty/zero WebView readback frames (`isRgbaFrameBlank3D`), retries once at `1× MSAA`, and seamlessly engages Stage's built-in Z-buffered CPU/Canvas2D 3D software fallback rasterizer (preserving interactive `OrbitControls3D` across all 20 bundled `examples/3d/*.html` demos).

```ts
import {
  FatLineRenderer3D,
  MeshRenderer,
  PhysicalMaterial3D,
  createBoxGeometry,
  createCylinderGeometry,
  csgSubtract3D,
} from '@holtjs/stage/entity';

// 1. Carve a vaulted tunnel straight through a stone wall with gilded brass cut-face trim + SAH MeshBVH3D
const archGeo = csgSubtract3D(createBoxGeometry(4.2, 3.6, 1.2), tunnelCutterGeo, {
  cutMaterialIndex: 1,
  buildBvh: true,
});
const arch = scene.createRootEntity('SanctumArch').addComponent(MeshRenderer);
arch.geometry = archGeo;
arch.setMaterials([
  new PhysicalMaterial3D({ color: 0xdbe4f0, roughness: 0.34 }),
  new PhysicalMaterial3D({ color: 0xfbbf24, metalness: 0.88, roughness: 0.19 }),
]);

// 2. 6px screen-space anti-aliased & dashed 3D trajectory ribbon (overcomes WebGPU 1px line cap)
scene.createRootEntity('Trajectory').addComponent(FatLineRenderer3D).configure({
  points: [[-3, 1.4, 2], [0, 2.2, 0], [3, 1.4, -2]],
  colors: [0x38bdf8, 0xa3e635, 0xfbbf24],
  lineWidth: 6.0,
  dashSize: 0.35,
  gapSize: 0.18,
  dashSpeed: 1.2,
});

// 3. Zero-extra-pass Cinema Post-FX evaluated inside fsToneMapSrgb (ExtFrameUniforms = 4064 B)
scene.postProcessing = {
  chromaticAberration: { enabled: true, intensity: 0.0038, radialPower: 1.85 },
  splitToning: { enabled: true, shadowColor: 0x163a5f, highlightColor: 0xfde68a, intensity: 0.26 },
  filmGrain: { enabled: true, intensity: 0.02, luminanceResponse: 0.8 },
};
```

## 25. XPBD 3D Cloth Simulation (`ClothRenderer3D`), Horizon Multi-Bounce `GTAO`, Volumetric Spotlight Cones & Analytic Capsule `TubeLight` (`v0.50.0`)

`@holtjs/stage` (`v0.50.0`) adds zero-WASM compliant XPBD 3D cloth/flag/cape simulation, Three.js `GTAOPass`-parity horizon-based ambient occlusion with Jimenez 2016 analytical multi-bounce color bleeding, depth- & Fresnel-softened volumetric spotlight shafts, and 360° analytic capsule `TubeLight` area lighting (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` held strictly at `4064 B <= 4096 B`):

1. **Zero-Dependency XPBD 3D Cloth, Cape, Curtain & Banner Simulation (`ClothSimulation3D`, `createClothSimulation3D`, `createClothGeometry3D`, `stepClothSimulation3D`, `ClothRenderer3D`)**:
   - Solves Symplectic Verlet + Macklin 2016 compliant XPBD distance constraints (`structuralCompliance`, `shearCompliance`, 2-hop `bendCompliance`) across `'vertical-xy'`, `'flag-xy'`, and `'horizontal-xz'` sheets (`'top-edge' | 'top-corners' | 'left-edge' | 'four-corners' | 'none'` pin presets, live `pinVertex`, `unpinVertex`, `setPinnedPosition`, and `applyImpulse`) with **`0` per-frame heap allocations**.
   - Evaluates aerodynamic normal-projected wind drag & travelling gust waves, repels analytical `'sphere'`, `'capsule'`, and `floorY` colliders without tunneling, updates smooth area-weighted vertex normals in-place, casts Dual-Cascade CSM shadows, and participates in double-sided `Scene.raycast3D()` picking and `Outline3D`.
2. **Three.js `GTAOPass`-Parity Ground-Truth Ambient Occlusion & Jimenez Multi-Bounce Albedo Bleed (`SsaoOptions3D.mode = 'ssao' | 'gtao'`, `SsaoOptions3D.multiBounce`, `evaluateMultiBounceAo3D`)**:
   - Integrates 3 interleaved azimuthal slice planes × bidirectional horizon search against projected-normal cosine visibility (`0.25 * (-cos(2h - gamma) + cos(gamma) + 2h * sin(gamma))`) inside `fsSsao`, paired with Jimenez et al. (SIGGRAPH 2016) cubic multi-bounce albedo inter-reflection (`0` extra MRTs, `0` extra passes, `0` bytes added to `ExtFrameUniforms`) so marble, cloth, gold, and skin creases retain warm chromatic bounce instead of grey dirt-halos.
3. **Fresnel/Floor-Feathered Volumetric 3D Spotlight Cones (`VolumetricSpotCone3D`, `createVolumetricSpotConeGeometry3D`, `createVolumetricSpotConeMaterial3D`) & 360° Capsule `TubeLight` (`TubeLight`, `TubeLightHelper3D`, `computeTubeLight3D`)**:
   - Open-ended truncated spotlight cones (`'-z'` aligned 1:1 with `SpotLight` + `transform.lookAt`) combine grazing-limb Fresnel softness, animated 3D Tyndall dust-mote caustics, and smooth `floorY` receiver contact feathering.
   - `TubeLight` packs capsule radius into `ExtFrameUniforms.rectLights[i].upAndHalfH.w = -radius` (`0` extra uniform bytes), evaluating 3-point Gauss-Legendre capsule diffuse irradiance + Picott/Karis closest-segment elongated GGX specular reflections across `360°`.

```ts
import {
  ClothRenderer3D,
  SpotLight,
  TubeLight,
  VolumetricSpotCone3D,
} from '@holtjs/stage/entity';

// 1. Horizon-based GTAO + Jimenez multi-bounce warm crease inter-reflection (0 extra MRTs)
scene.postProcessing = {
  ssao: { enabled: true, mode: 'gtao', multiBounce: true, intensity: 1.05, radius: 0.68 },
};

// 2. XPBD 3D velvet banner draping dynamically over a sphere collider in gusty wind
const banner = scene.createRootEntity('RoyalBanner');
banner.transform.setPosition(0, 3.8, 0);
banner.addComponent(ClothRenderer3D).configure({
  width: 2.2,
  height: 2.7,
  cols: 28,
  rows: 22,
  pinMode: 'top-edge',
  color: 0xc83745,
  sheen: 0.82,
  subsurface: 0.30,
  wind: [0.85, 0.15, 2.85],
  colliders: [{ type: 'sphere', center: [0, -1.92, 0.33], radius: 0.5 }],
  warmupSeconds: 1.2,
});

// 3. 360-degree analytic capsule TubeLight + Fresnel/floor-feathered VolumetricSpotCone3D
scene.createRootEntity('NeonTube').addComponent(TubeLight).configure({
  color: 0x38bdf8,
  intensity: 10.5,
  length: 2.0,
  radius: 0.065,
});

const spot = scene.createRootEntity('StageSpot');
spot.transform.setPosition(0, 5.15, 1.35);
spot.transform.lookAt([0, 1.25, 0.12]);
spot.addComponent(SpotLight).configure({ color: 0xffdfa0, intensity: 28 });
spot.addComponent(VolumetricSpotCone3D).configure({
  topRadius: 0.16,
  bottomRadius: 1.65,
  length: 4.95,
  color: 0xffdfa0,
  floorY: 0.44,
  floorSoftness: 0.65,
});
```

## 26. Garland-Heckbert QEM 3D Mesh Simplification & Auto-LOD (`simplifyGeometry3D`, `LODGroup.buildAutoLod`), 3-Axis Triplanar PBR & `BillboardBatchRenderer3D` (`v0.51.0`)

`@holtjs/stage` (`v0.51.0`) adds zero-WASM Garland-Heckbert Quadric Error Metrics (QEM) 3D mesh decimation & one-call distance-hysteresis Auto-LOD chains, zero-UV-stretch 3-axis Triplanar world/local PBR projection with UDN normal blending, and single-draw hardware-instanced 3D sprite/impostor billboards (`0` runtime dependencies, `0.0 kB` root `.` impact):

1. **Garland-Heckbert QEM 3D Mesh Simplification & Auto-LOD (`simplifyGeometry3D`, `simplifyGeometryWithStats3D`, `generateAutoLodChain3D`, `LODGroup.buildAutoLod`)**:
   - Flat-TypedArray `O(E log E)` binary min-heap edge-collapse decimator across position-welded topological clusters with per-corner wedge chart UV & normal interpolation (preventing wrap-around UV smearing on spheres, cylinders, and `.glb` charts), topological Link-Condition non-manifold pinching guards, face-normal flip & sliver rejection, open boundary silhouette locking (`lockBoundary: true`), and contiguous `Geometry3D.groups` multi-material border preservation (`preserveMaterialGroups: true`).
   - `LODGroup.buildAutoLod(geometry, material, options)` generates a 4-tier `LOD0 -> LOD1 -> LOD2 -> LOD3` distance-hysteresis child entity hierarchy (`5×..15×` far-field triangle reduction) in a single call.
2. **Zero-UV-Stretch 3-Axis Triplanar World-Space / Local-Space PBR (`createTriplanarShaderHook3D`, `createTriplanarMaterial3D`, `updateTriplanarMaterial3D`, `createProceduralTriplanarTextures3D`, `PhysicalMaterial3DOptions.triplanar`)**:
   - Projects `baseColorTex`, UDN 3-axis tangent `normalTex` (`n == geomWorldN` exact identity on flat normal maps), `mrTex`, and `aoTex` seamlessly across `(YZ, XZ, XY)` world or object-local axes (`0` extra vertex attributes), eliminating UV stretching on steep cliffs, caves, and carved 3D CSG boolean tunnels, with optional upward-facing `topColor` / `topRoughness` moss/snow ledge blending.
3. **Single-Draw Hardware-Instanced 3D Sprite & Distant Impostor Billboards (`BillboardBatchRenderer3D`, `createBillboardMaterial3D`, `createProceduralBillboardAtlas3D`, `encodeBillboardTileOpacity3D`)**:
   - Renders `10,000+` camera-facing `'y-axis'` or `'spherical'` forest tree impostors, torches, and floating waypoint crystals in `1` `InstancedMesh3D` draw call (`0` child `Entity`s, `0` per-frame CPU billboard matrix updates) with sub-UV sprite-sheet `tileIndex` packing, `scatterOnTerrain`, Dual-Cascade CSM alpha-cutout shadows, camera-oriented alpha-cutout `Scene.raycast3D` (`instanceId`), and hooked alpha-discard `Outline3D` silhouettes.

```ts
import {
  BillboardBatchRenderer3D,
  createTriplanarMaterial3D,
  LODGroup,
} from '@holtjs/stage/entity';

// 1. One-call 4-tier Garland-Heckbert QEM Auto-LOD (100% -> 45% -> 18% -> 8% triangles)
const relicEnt = scene.createRootEntity('GuardianRelic');
relicEnt.addComponent(LODGroup).buildAutoLod(highPolyRelicGeom, relicMat, {
  ratios: [1.0, 0.45, 0.18, 0.08],
  distances: [8, 15, 26, 45],
});

// 2. Zero-UV-stretch 3-axis Triplanar PBR + UDN normal mapping + mossy top ledges on CSG arches
const archMat = createTriplanarMaterial3D({
  scale: 0.36,
  sharpness: 4.5,
  normalScale: 1.25,
  topColor: 0x4d8c32,
  topBlend: 0.85,
  topThreshold: 0.50,
});

// 3. Single-draw GPU-instanced forest/beacon billboards with alpha-cutout raycast3D & Outline3D
const forest = scene.createRootEntity('ValleyForest').addComponent(BillboardBatchRenderer3D).configure({
  mode: 'y-axis',
  windStrength: 0.14,
});
forest.scatterOnTerrain(terrain, { count: 350, minRadiusFromCenter: 10 });
forest.setInstanceOutline(0, 1);
```

## 27. 3D Voronoi Convex Mesh Destruction (`fractureGeometry3D`, `DestructibleMesh3D`), Iso-Surface & Metaball Polygonizer (`MarchingCubesRenderer3D`) & Zero-MRT Depth-Reprojected `MotionBlur` (`v0.52.0`)

`@holtjs/stage` (`v0.52.0`) adds volume-conserving multi-material 3D Voronoi mesh destruction, zero-WASM 3D SDF & Wyvill metaball iso-surface polygonization, and zero-MRT depth-reprojected screen-space camera motion blur (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Dependency 3D Voronoi Convex Mesh Destruction (`fractureGeometry3D`, `clipGeometryByPlane3D`, `computeSignedMeshVolume3D`, `DestructibleMesh3D`, `DebrisShardScript`, `spawnVoronoiDebris3D`)**:
   - Slices any closed 3D solid against nearest-neighbor-ordered 3D Voronoi bisector planes with exact 3D volume conservation (`sum(fragments.volume) == originalVolume` when `fractureGap === 0`), supporting `impactPoint` + power-law `radialConcentration` clustering around hits, outward-CCW planar cap sealing (`cutMaterialIndex` multi-material `Geometry3D.groups` for glowing magma/gold/stone inner fracture surfaces), center-of-mass local vertex recentering (`recenterFragments`), zero-ms runtime impact caching (`DestructibleMesh3D.prefracture()`), and ballistic + `floorY` bounce simulation (`DestructibleMesh3D.shatter()`).
2. **Zero-WASM 3D Iso-Surface & Metaball Polygonizer (`MarchingCubesRenderer3D`, `extractIsoSurfaceGeometry3D`, `createMetaballGeometry3D`, `evaluateMetaballField3D`, `createIsoSurfaceScratch3D`)**:
   - Zero-table Dual Surface Nets polygonizer converting any 3D Signed Distance Field (`@holtjs/stage/sdf3d`), `C^2`-continuous Wyvill `Metaball3D[]` liquid/clay blob field (including negative `subtract: true` cavity carving), or 3D scalar voxel grid into a 100% watertight outward-CCW `Geometry3D` mesh with analytical central-difference gradient normals, gentle tangential Laplacian relaxation, zero-GC in-place `IsoSurfaceScratch3D` + `target` `Geometry3D` buffer reuse (`0` per-frame heap allocations at 60fps), `Scene.raycast3D` picking, and `Outline3D` selection silhouettes.
3. **Zero-MRT Depth-Reprojected Screen-Space Camera `MotionBlur` (`Scene.postProcessing.motionBlur`, `MotionBlurOptions3D`, `computeReprojectedMotionVector3D`, `PbrRenderStats3D.motionBlurActive`)**:
   - Dedicated `176 B` lazy pipeline (`0` bytes added to `ExtFrameUniforms`) reconstructing 3D world positions directly from `opaqueResolveTex.a` ray distance (`0` velocity MRT attachments), reprojecting through `prevViewProj` (automatic frame-to-frame camera history with `cutDistanceThreshold` hard-cut guard, explicit `prevViewProj`, or synthesized `cameraVelocity` + `angularVelocity`), and integrating interleaved-gradient-noise shutter samples with foreground depth-bleed protection and `centerSafeRadius` hero clarity.

```ts
import {
  DestructibleMesh3D,
  MarchingCubesRenderer3D,
} from '@holtjs/stage/entity';

// 1. Pre-fracture or shatter any 3D MeshRenderer into multi-material Voronoi debris shards
const shatter = obeliskEnt.addComponent(DestructibleMesh3D).configure({
  fragmentCount: 24,
  cutMaterial: moltenGoldCutMat,
  radialImpulse: 3.6,
  floorY: 0.0,
}).shatter({ impactPoint: [0.2, 0.0, 0.3] });

// 2. Live zero-GC 3D Wyvill metaball & SDF iso-surface (with negative cavity carving)
const metaballs = scene.createRootEntity('LiquidSculpture').addComponent(MarchingCubesRenderer3D).configure({
  resolution: 36,
  material: iridescentJadeMat,
  blobs: [
    { center: [-0.45, 0, 0], radius: 0.78 },
    { center: [0.45, 0.25, 0], radius: 0.65 },
    { center: [0.0, 0.05, 0.55], radius: 0.45, strength: 1.35, subtract: true },
  ],
});

// 3. Zero-MRT 180° shutter depth-reprojected MotionBlur with center-safe hero clarity
scene.postProcessing = {
  motionBlur: { enabled: true, intensity: 0.95, shutterAngleDeg: 180, centerSafeRadius: 0.34 },
};
```

## 28. `VRMSpringBone` 3D Secondary Bone Chain Physics (`SpringBone3D`), Multi-Material 2D-Profile Spline Road / Wall Sweep (`SplineTrackRenderer3D`) & `AgX` / Khronos `Neutral` Filmic Tone-Mapping (`v0.53.0`)

`@holtjs/stage` (`v0.53.0`) adds zero-dependency `VRMSpringBone`-class 3D secondary hair/ear/tail/cape bone dynamics, procedural 2D-profile spline lofting & multi-material road/viaduct sweeping, and Three.js `r17x`-parity `AgX` + Khronos PBR `Neutral` filmic tone-mapping (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Dependency `VRMSpringBone`-Class 3D Secondary Bone Chain Physics (`SpringBone3D`, `rotateVec3ByQuat3D`, `quatFromUnitVectors3D`)**:
   - Framerate-independent sub-stepped velocity-Verlet inertia, rest-pose stiffness (`followAnimatedRestPose` optional), gravity sag, travelling sinusoidal wind gusts, and `Entity`-attached or world-space `'sphere' | 'capsule'` body-collider repulsion running automatically in `onLateUpdate(dt)` after `Animator` while preserving `100.0%` inextensible bone lengths (`|tail - head| === boneLength`, `0` per-frame heap allocations).
2. **Procedural 2D-Profile Loft & Multi-Material 3D Spline Road / Viaduct / Wall Sweep Builder (`createProfileSweepGeometry3D`, `createRoadTrackGeometry3D`, `SplineTrackRenderer3D`)**:
   - Sweeps any closed or open 2D `[x, y]` cross-section profile (auto-normalizing CW/CCW closed polygons to outward-CCW 3D triangles) or the built-in 3-material `'road'` viaduct preset (`[carriageway, raisedCurbs, deckStructure]` drawn from `1` shared VBO/IBO via `Geometry3D.groups`) along any `Curve3D` or 3D polyline with upright turn banking (`bankAngle`), profile tapering (`scaleProfile`), stretch-free cumulative 3D arc-length `V` UVs, watertight end caps, `Scene.raycast3D` sub-mesh `materialIndex` picking, and `Outline3D`.
3. **Three.js `r17x`-Parity `AgX` & Khronos PBR `Neutral` Filmic Tone-Mapping (`ToneMappingMode3D = 'aces' | 'agx' | 'neutral' | 'reinhard' | 'linear'`, `PostProcessingOptions3D.toneMapping`, `evaluateToneMappingCPU3D`)**:
   - Zero-extra-pass Troy Sobotka / Benjamin Wrensch `AgX` Base Contrast (`3×3` inset gamut compression + `log2` 6th-order polynomial sigmoid + `3×3` outset, eliminating ACES 6-primary bright-fire/neon hue skew) and the official Khronos Group PBR `Neutral` (`Commerce`) color-accurate tone mapper inside `fsToneMapSrgb` (`0` bytes added to `ExtFrameUniforms`) and CPU/Canvas2D 3D fallback (`renderScene3DFallbackRgba`).

```ts
import {
  SplineTrackRenderer3D,
  SpringBone3D,
} from '@holtjs/stage/entity';

// 1. Secondary hair twin-tails / cape bone chain repelled by character Head & Torso colliders
ponytailRoot.addComponent(SpringBone3D).configure({
  stiffness: 22.0,
  drag: 4.5,
  gravityPower: 5.5,
  wind: [8.5, 1.0, 2.0],
  windTurbulence: 3.0,
  colliders: [
    { shape: 'sphere', entity: headEntity, radius: 0.41 },
    { shape: 'capsule', entity: torsoEntity, offset: [0, -0.35, 0], tailOffset: [0, 0.45, 0], radius: 0.46 },
  ],
});

// 2. Single-VBO 3-material banked S-curve skyway viaduct ([asphaltMat, goldCurbMat, stoneDeckMat])
scene.createRootEntity('Skyway').addComponent(SplineTrackRenderer3D).configure({
  mode: 'road',
  points: [[3.3, 0.4, 5.0], [4.2, 0.9, 1.4], [2.5, 1.5, -2.5], [-1.5, 2.0, -6.3]],
  bankAngle: (t) => Math.sin(t * Math.PI * 2) * 0.2,
  materials: [asphaltMat, goldCurbMat, stoneDeckMat],
  buildBvh: true,
});

// 3. Three.js r17x-parity AgX filmic tone-mapping (smooth incandescent core roll-off, zero hue skew)
scene.postProcessing = { toneMapping: 'agx' };
```

## 29. Zero-MRT Halton Subpixel `TAA` (`YCoCg` Clamping), Golden-Angle 3D Botanical Trees (`ProceduralTreeRenderer3D`) & Zero-DOM 3D Spatial HUD (`SpatialHudAnchor3D`) (`v0.54.0`)

`@holtjs/stage` (`v0.54.0`) adds zero-MRT subpixel temporal anti-aliasing, deterministic multi-material 3D botanical tree & deadwood synthesis, and zero-DOM world-to-viewport spatial HUD / compass waypoints (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-MRT Halton `(2, 3)` Subpixel Temporal Anti-Aliasing (`Scene.postProcessing.taa`, `computeHaltonJitter2D`, `rgbToYCoCg3D`, `yCoCgToRgb3D`, `evaluateTaaYCoCgClampCPU3D`)**:
   - Applies unified column-major subpixel NDC projection jitter across both perspective and orthographic cameras (`8` Halton phases by default), supersampling specular GGX highlights, procedural shaders, and `alphaMode: 'MASK'` foliage cutouts that hardware `4× MSAA` cannot reach.
   - Resolves temporal accumulation via single-attachment Zero-MRT ping-pong history buffers (`176 B` lazy UBO) with 5-tap closest-depth velocity dilation, 5-tap Catmull-Rom bicubic history sampling, `YCoCg` `3×3` neighborhood variance clipping (`0` disocclusion ghosting), and unsharpened-history Contrast-Adaptive Sharpening (`0` multi-frame ringing accumulation).
2. **Deterministic Golden-Angle (`137.5°`) 1-VBO Multi-Material 3D Botanical Tree & Deadwood Generator (`createProceduralTreeGeometry3D`, `ProceduralTreeRenderer3D`, `createTreeCanopyWindHook3D`)**:
   - Synthesizes watertight outward-CCW 1-VBO 2-material (`[bark (0), canopy (1)]`) trees across `'oak' | 'pine' | 'sakura' | 'birch' | 'deadwood'` presets with fluted basal root buttress flare, Da Vinci cross-sectional area-conserving limb taper, crown-spherized botanical foliage normals (`foliageNormalSpherize`), `Scene.raycast3D` sub-mesh `materialIndex` picking, `LODGroup.buildAutoLod`, `Outline3D`, and zero-CPU WGSL canopy wind sway.
3. **Zero-DOM 3D Spatial World-to-Viewport HUD, Nameplate & Offscreen Compass Waypoints (`computeSpatialHudAnchor3D`, `SpatialHudAnchor3D`, `Scene.evaluateSpatialHudAnchors3D`)**:
   - Replaces browser-only, layout-thrashing `CSS2DRenderer` across WebGPU, Canvas2D software fallback, headless MP4 capture, and `@holtjs/stage/sdl3` with `C^∞`-continuous camera-space `(xCam, -yCam)` behind-camera compass edge clamping (`'rect' | 'ellipse'`, zero center-inversion flip), Hermite distance fade, and `O(log T)` `MeshBVH3D` line-of-sight wall-occlusion dimming.

```ts
import {
  ProceduralTreeRenderer3D,
  SpatialHudAnchor3D,
} from '@holtjs/stage/entity';

// 1. Enable 8-phase Halton subpixel TAA with YCoCg 3x3 variance clamping & unsharpened-history CAS
scene.postProcessing = {
  taa: { enabled: true, samplePhases: 8, blendAlpha: 0.14, varianceGamma: 1.25, sharpness: 0.22 },
  toneMapping: 'agx',
};

// 2. Spawn a 1-VBO 2-material ([bark, canopy]) Sakura Shrine tree with zero-CPU WGSL canopy wind sway
const sakura = scene.createRootEntity('SakuraShrine');
sakura.addComponent(ProceduralTreeRenderer3D).configure({
  preset: 'sakura',
  seed: 2027,
  height: 4.6,
  windSwayAmplitude: 0.07,
  buildBvh: true,
});

// 3. Attach a zero-DOM 3D spatial HUD anchor with automatic MeshBVH3D wall-occlusion & offscreen compass clamping
sakura.addComponent(SpatialHudAnchor3D).configure({
  label: 'SAKURA SHRINE',
  worldOffset: [0, 3.85, 0],
  checkOcclusion: true,
  clampToViewport: true,
  edgeMarginPx: 84,
});
const hudMarkers = scene.evaluateSpatialHudAnchors3D(1600, 900);
```

## 30. Newtonian 3D Skeletal `HitReaction3D`, 1-VBO 3-Material Modular Architecture Kit (`ModularBuildingRenderer3D`) & Zero-Extra-Pass Anamorphic Cinema HDR `Bloom` (`v0.55.0`)

`@holtjs/stage` (`v0.55.0`) adds zero-dependency Newtonian 3D skeletal hit-reaction & off-center `(r × F)` recoil twist dynamics, procedural 1-VBO 3-material modular buildings / vaulted archways / colonnades / staircases, and zero-extra-pass anamorphic cinema streak & 21-bit tinted HDR `Bloom` (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Dependency Newtonian 3D Skeletal Hit-Reaction & Physical Impulse Dynamics (`HitReaction3D`, `computeHitImpulseTorqueAxis3D`, `stepDampedAngularSpring3D`, `angularVectorToQuat3D`)**:
   - Layers damped 2nd-order angular-spring flinch, shield-block, and off-center `(r × F)` shoulder/torso twist impulses directly onto active `Animator` poses in `onLateUpdate(dt)` (`0` full-ragdoll takeover required), while tracking `1 - |dot(curQ, lastTotalQ)| > 1e-6` so un-animated bones recover to their exact rest pose with **`0` drift**.
   - Propagates secondary whip impulses automatically up `propagateToParents` (`parentFactor`) and down `propagateToChildren` (`childFactor`) chains.
2. **Procedural 1-VBO 3-Material Modular Building, Vaulted Archway, Colonnade & Staircase Kit (`createModularBuildingGeometry3D`, `createStaircaseGeometry3D`, `ModularBuildingRenderer3D`)**:
   - Synthesizes watertight outward-CCW 1-VBO 3-material (`[wallStone (0), trimPillars (1), roofAndFloor (2)]`) architectural structures across `'sanctuary' | 'pavilion' | 'room' | 'archway' | 'watchtower'` presets, supporting per-side `'archway' | 'doorway' | 'window' | 'colonnade' | 'solid' | 'open'` walls with multi-segment semicircular curved voussoir arches, corner pilasters, `'gable' | 'hip' | 'flat' | 'none'` roofs, 4-sided perimeter water-table trim rings (preserving clean interior floor `materialIndex === 2`), integrated entry stairs, standalone `createStaircaseGeometry3D` flights, `Scene.raycastAll3D()` sub-mesh `materialIndex` picking, `MeshBVH3D`, and `Outline3D`.
3. **Zero-Extra-Pass Anamorphic Cinema Streak & 21-Bit Tinted HDR `Bloom` (`BloomOptions3D.anamorphic`, `BloomOptions3D.tint`, `encodeBloomTintPacked3D`, `decodeBloomTintPacked3D`, `computeAnamorphicBloomStepUv3D`, `PbrRenderStats3D.anamorphicBloomActive`)**:
   - Evaluates a 13-tap Nyquist-overlapping Gaussian anamorphic ribbon (`anamorphic: -1..+1`) inside the existing half-res `sampleBloomTent9` upsample shader (eliminating tap beading across wide Panavision horizontal streaks with `0` extra render passes) and packs 21-bit (`7:7:7`) `bloom.tint` losslessly as an exact IEEE-754 integer inside `extFrame.bloomCfg.w` (`0` bytes added to `ExtFrameUniforms`, `4064 B <= 4096 B`).

```ts
import {
  HitReaction3D,
  ModularBuildingRenderer3D,
} from '@holtjs/stage/entity';

// 1. Layer Newtonian bend + off-center (r x F) twist recoil & spine/head whip onto a character bone
torsoBone.addComponent(HitReaction3D).configure({
  stiffness: 155,
  damping: 12.5,
  twistGain: 1.65,
  propagateToParents: 1,
  propagateToChildren: [headBone, rightShoulderBone],
});
torsoBone.getComponent(HitReaction3D)!.applyHitImpulse({
  hitPointWorld: [hitX, hitY, hitZ],
  forceWorld: [fx, fy, fz],
  impulse: 8.8,
});

// 2. Spawn a 1-VBO 3-material ([wallStone, goldTrim, slateRoofFloor]) vaulted sanctuary with entry stairs
const sanctuary = scene.createRootEntity('Sanctuary');
sanctuary.addComponent(ModularBuildingRenderer3D).configure({
  preset: 'sanctuary',
  width: 5.4,
  height: 3.3,
  depth: 4.4,
  frontWall: 'archway',
  backWall: 'window',
  roofStyle: 'gable',
  entryStairs: true,
  materials: [limestoneMat, gildedTrimMat, darkSlateMat],
  buildBvh: true,
});

// 3. Zero-extra-pass Panavision horizontal Anamorphic Cinema HDR Bloom + lossless 21-bit cyan-ice tint
scene.bloom = {
  enabled: true,
  threshold: 0.76,
  intensity: 1.38,
  radius: 1.45,
  anamorphic: 0.90,
  tint: 0xd8f3ff,
};
```

## 31. Uneven-Terrain & Staircase `FootGroundIk3D`, 1-VBO 2-Material Geological Rocks & Crystals (`ProceduralRockRenderer3D`) & Zero-Extra-Pass Camera `AutoExposure` (`v0.56.0`)

`@holtjs/stage` (`v0.56.0`) adds zero-dependency uneven-terrain & staircase two-bone foot/pelvis ground-snap IK, deterministic 1-VBO 2-material geological rock/cliff/basalt/crystal synthesis, and zero-extra-pass log-luminance camera eye-adaptation `AutoExposure` (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Dependency, Zero-Drift Uneven-Terrain & Staircase Two-Bone Foot/Pelvis Ground-Snap IK (`FootGroundIk3D`, `evaluateFootGroundIk3D`, `computeFootSlopeAlignmentQuat3D`)**:
   - Runs automatically in `onLateUpdate(dt)` after `Animator`, auto-discovering humanoid leg chains via `detectHumanoidBoneMap` (`hips`, `upper_leg_*`, `lower_leg_*`, `foot_*`) or accepting explicit `{ pelvis, leftLeg, rightLeg }` while restoring un-IK'd base poses when un-animated (`0` multi-frame drift).
   - Probes uneven `TerrainRenderer3D` slopes and `ModularBuildingRenderer3D` / `createStaircaseGeometry3D` steps beneath each foot (automatically excluding the character's own subtree), sinks the pelvis (`pelvisOffsetY <= 0`) so the lower leg reaches lower treads without hyperextension, solves two-bone knee flexion onto higher steps via `solveTwoBoneIk3D`, and tilts each foot sole flush onto sloped surface normals (`maxFootTiltDeg`).
2. **Deterministic 1-VBO 2-Material 3D Geological Rock, Cliff, Slate, Columnar Basalt & Crystal Cluster Kit (`createProceduralRockGeometry3D`, `ProceduralRockRenderer3D`)**:
   - Synthesizes 100% watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[rockMaterial (0), accentMaterial (1)]`) geological formations across `'boulder' | 'cliff' | 'slate' | 'columnar-basalt' | 'crystal'` presets — combining Voronoi cleavage-plane faceting, sedimentary strata terraces, hexagonal Giant's-Causeway basalt prisms, and radiating hexagonal quartz/amethyst crystal spires with flat-TypedArray SAH `MeshBVH3D`, sub-mesh `materialIndex` raycasting, `LODGroup.buildAutoLod`, and `Outline3D`.
3. **Zero-Extra-Pass Physiological Log-Luminance Camera Eye-Adaptation `AutoExposure` (`Scene.postProcessing.autoExposure`, `AutoExposureOptions3D`, `evaluateSceneMeteredLuminance3D`, `stepAutoExposureEv3D`, `meterRgbaLuminance3D`, `evToExposureLinear3D`)**:
   - Evaluates view-cone sky/sun/punctual-light radiance (automatically detecting indoor roof/occluder enclosures) with `0` GPU readback stalls, adapts asymmetrically in log-luminance (`EV`) space (`adaptSpeedBright` fast pupil constriction vs. `adaptSpeedDark` slower dark adaptation), and folds directly into linear exposure (`0` extra render passes, `0` bytes added to `ExtFrameUniforms = 4064 B`).

```ts
import {
  FootGroundIk3D,
  ProceduralRockRenderer3D,
} from '@holtjs/stage/entity';

// 1. Attach uneven-terrain & staircase FootGroundIk3D (auto-discovers humanoid hips & leg chains!)
heroEntity.addComponent(FootGroundIk3D).configure({
  footHeightOffset: 0.095,
  maxStepUp: 0.75,
  maxStepDown: 0.75,
  maxFootTiltDeg: 42,
});

// 2. Spawn 1-VBO 2-material ([obsidianMatrix, iridescentCrystalSpires]) radiating crystal cluster & basalt pillars
scene.createRootEntity('CrystalShrine').addComponent(ProceduralRockRenderer3D).configure({
  preset: 'crystal',
  seed: 2027,
  radius: 1.35,
  clusterCount: 10,
  materials: [obsidianMatrixMat, glowingCyanCrystalMat],
  buildBvh: true,
});

// 3. Enable zero-extra-pass log-EV asymmetric camera eye-adaptation AutoExposure
scene.postProcessing = {
  toneMapping: 'agx',
  autoExposure: {
    enabled: true,
    keyValue: 0.31,
    minExposure: 0.55,
    maxExposure: 2.4,
    adaptSpeedBright: 3.2,
    adaptSpeedDark: 1.2,
  },
};
```

## 32. Constrained Multi-Bone `LookAtIk3D`, 1-VBO 2-Material Sanctuary Props & Ruins (`ProceduralPropRenderer3D`) & Zero-Extra-Pass 3D `.cube` Color-Grading LUT (`v0.57.0`)

`@holtjs/stage` (`v0.57.0`) adds zero-dependency constrained multi-bone skeletal Look-At & Aim-Twist tracking, deterministic 1-VBO 2-material sanctuary & ruin environment prop synthesis, and zero-extra-pass 2-tap trilinear 3D Color-Grading `.cube` LUTs & cinema presets (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Dependency, Zero-Drift Constrained Multi-Bone Look-At & Aim-Twist IK (`LookAtIk3D`, `evaluateConstrainedLookAtQuat3D`)**:
   - Runs automatically in `onLateUpdate(dt)` after `Animator`, auto-discovering humanoid `spine → chest → neck → head` chains via `detectHumanoidBoneMap` (or accepting explicit `bones`) while restoring pre-IK base poses on static rigs (`0` multi-frame drift).
   - Decomposes target gaze into twist-free 2-DOF spherical azimuth (`yaw`) and elevation (`pitch`) rotations (`0` horizon roll!), converts additive chain weights into exact sequential remaining-angle shares so the head's gaze ray (`getTipGazeRayWorld()`) converges 100% dead-on targets inside anatomical yaw/pitch cones, smoothly fades out across the rear blind-spot (`deadzoneBackCos`), and filters target motion with exponential angular slerp damping (`trackSpeed`).
2. **Deterministic 1-VBO 2-Material 3D Sanctuary Prop & Ruin Kit (`createProceduralPropGeometry3D`, `ProceduralPropRenderer3D`)**:
   - Synthesizes 100% watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial (0), trimMaterial (1)]`) architectural & adventure props across `'stone-bridge' | 'fluted-column' | 'ruined-pillar' | 'brazier-pedestal' | 'barrel-crate'` — including 11-voussoir arched masonry bridges with protruding central keystones and walkable cambered decks, classical entasis columns with concave flutes & Corinthian/Doric capitals, obliquely fractured ruined pillars with fallen fluted drums, glowing ember fire braziers, and coopered stave barrels + iron-bound crates with flat-TypedArray SAH `MeshBVH3D`, sub-mesh `materialIndex` picking, and `Outline3D`.
3. **Zero-Extra-Pass 2-Tap Trilinear 3D Color-Grading `.cube` LUT & Cinema Presets (`parseCubeLut3D`, `encodeCubeLut3D`, `createCinemaLut3D`, `evaluateColorLut3D`, `packLutToHaldRgba8_3D`, `Scene.postProcessing.colorGrading.lut`)**:
   - Parses Adobe / DaVinci Resolve 3D & 1D `.cube` LUT files or synthesizes colorist-grade `16³` cinema presets (`'kodak-2383' | 'teal-orange' | 'bleach-bypass' | 'cyber-neon' | 'warm-vintage' | 'identity'`), packs them into a `256 × 16` (`16 KB`) Hald strip bound at the unused `@binding(7)` slot of `fsToneMapSrgb` (plus 1:1 CPU/Canvas2D 3D fallback parity), and packs `lutIntensity` losslessly into `extFrame.gradeCfg1.x` (`0` extra render passes, `0` bytes added to `ExtFrameUniforms = 4064 B`).

```ts
import {
  LookAtIk3D,
  ProceduralPropRenderer3D,
  parseCubeLut3D,
} from '@holtjs/stage/entity';

// 1. Attach 4-bone LookAtIk3D (auto-discovers spine -> chest -> neck -> head with 0 horizon roll & 0 static drift!)
sentinelEntity.addComponent(LookAtIk3D).configure({
  targetEntity: floatingRelicOrb,
  weight: 1.0,
  trackSpeed: 10,
  deadzoneBackCos: -0.65,
});

// 2. Spawn 1-VBO 2-material ([ashlarStone, ivoryKeystoneTrim]) arched masonry bridge with SAH MeshBVH3D
scene.createRootEntity('SanctuaryBridge').addComponent(ProceduralPropRenderer3D).configure({
  preset: 'stone-bridge',
  span: 5.6,
  width: 2.05,
  height: 1.52,
  buildBvh: true,
});

// 3. Apply zero-extra-pass Kodak-2383 (or custom parsed .cube) 3D Color-Grading LUT inside fsToneMapSrgb
scene.postProcessing = {
  toneMapping: 'agx',
  colorGrading: {
    lut: 'kodak-2383', // or parseCubeLut3D(resolveCubeText)
    lutIntensity: 0.86,
  },
};
```

## 33. Upper-Body Two-Bone `HandReachIk3D`, Parameterized 1-VBO 2-Material Dungeon Mechanisms (`ProceduralMechanismRenderer3D`) & Zero-Extra-Pass Brown-Conrady `LensDistortion` (`v0.58.0`)

`@holtjs/stage` (`v0.58.0`) adds zero-dependency upper-body two-bone hand reach & wrist grip alignment IK, parameterized 1-VBO 2-material dungeon & mechanical interactive props, and zero-extra-pass Brown-Conrady cinema barrel/pincushion lens distortion (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Dependency, Zero-Drift Upper-Body Two-Bone Hand Reach & Wrist Grip Alignment IK (`HandReachIk3D`, `evaluateArmReachIk3D`)**:
   - Runs automatically in `onLateUpdate(dt)` after `Animator` (and after `LookAtIk3D` when torso gaze precedes arm solve), auto-discovering humanoid left & right arm chains (`shoulder → upper_arm → lower_arm → hand`) via `detectHumanoidBoneMap` while restoring pre-IK base poses on static rigs (`0` multi-frame drift).
   - Applies subtle clavicle protraction (`clavicleAssistWeight`), solves two-bone elbow flexion from the post-clavicle shoulder joint onto soft-clamped targets (`maxReachFraction: 0.996`) with coordinate-agnostic outward-rear-downward elbow pole vectors, aligns hand/wrist grip quaternions (`alignHandRotation`) to lever handles, chest clasps, or torches, and smoothly Hermite-fades out-of-range targets (`autoFadeOutOfRange`, `fadeMargin`).
2. **Parameterized 1-VBO 2-Material 3D Dungeon & Mechanical Interactive Prop Kit (`createProceduralMechanismGeometry3D`, `computeMechanismHandlePointLocal3D`, `ProceduralMechanismRenderer3D`)**:
   - Synthesizes 100% watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[frameMaterial (0), accentMaterial (1)]`) articulated mechanisms across `'treasure-chest' | 'lever-pedestal' | 'cogwheel-gear' | 'portcullis-gate' | 'obelisk-totem'` — exposing `openAngleDeg` (`0°..115°` barrel-vaulted chest lid revealing a faceted gold hoard), `leverAngleDeg` (`-55°..+55°` pivoting floor switch), `openFraction` (`0..0.85` raised spiked wrought-iron portcullis), `teeth` + `phaseDeg` interlocking gear wheels, and `getHandleWorldPosition()` grip points with flat-TypedArray SAH `MeshBVH3D` and `Outline3D`.
3. **Zero-Extra-Pass Brown-Conrady Cinema Lens Distortion (`Scene.postProcessing.lensDistortion`, `LensDistortionOptions3D`, `computeBrownConradyAutoScale3D`, `evaluateBrownConradyUv3D`)**:
   - Evaluates aspect-circular radial barrel (`k1 > 0`) and pincushion (`k1 < 0`) curvature (`1 + k1·r² + k2·r⁴`) with exact boundary optical zoom compensation (`autoScale: true` guaranteeing `0` black borders and `0` clamped-edge smears across all 4 edges & corners), packed bit-exactly as 20-bit/24-bit IEEE-754 integers into `extFrame.gradeCfg1.yz` inside `fsToneMapSrgb` and CPU/Canvas2D 3D fallback (`0` extra passes, `0` bytes added to `ExtFrameUniforms = 4064 B`).

```ts
import {
  HandReachIk3D,
  ProceduralMechanismRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn an articulated 1-VBO 2-material floor lever pedestal & query its exact 3D brass pommel coordinate
const lever = scene.createRootEntity('GateLever').addComponent(ProceduralMechanismRenderer3D).configure({
  preset: 'lever-pedestal',
  height: 1.18,
  leverAngleDeg: -16,
  buildBvh: true,
});
const pommelWorldPos = lever.getHandleWorldPosition();

// 2. Attach dual-arm HandReachIk3D (auto-discovers humanoid shoulder -> upper_arm -> lower_arm -> hand chains!)
heroEntity.addComponent(HandReachIk3D).configure({
  rightTargetPosition: pommelWorldPos,
  leftTargetEntity: chestClaspAnchor,
  clavicleAssistWeight: 0.18,
  reachSpeed: 14,
});

// 3. Enable zero-extra-pass Brown-Conrady cinema wide-angle barrel lens distortion (0 black borders!)
scene.postProcessing = {
  toneMapping: 'agx',
  lensDistortion: {
    enabled: true,
    k1: 0.15,
    k2: 0.03,
    autoScale: true,
  },
};
```

## 34. Arbitrary-Length `N`-Bone Constrained FABRIK `ChainIk3D`, Parameterized 1-VBO 2-Material Bioluminescent Flora (`ProceduralFloraRenderer3D`) & Zero-Extra-Pass Perceptual `CAS` Sharpening (`v0.59.0`)

`@holtjs/stage` (`v0.59.0`) adds zero-dependency arbitrary-length `N`-bone constrained FABRIK chain inverse kinematics, parameterized 1-VBO 2-material bioluminescent & botanical flora synthesis, and zero-extra-pass 5-tap headroom-clamped Contrast-Adaptive Sharpening (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Dependency, Zero-Drift Arbitrary-Length `N`-Bone Constrained FABRIK Chain IK (`ChainIk3D`, `solveFabrikChain3D`)**:
   - Solves `2..64`-joint (`1..63`-segment) Forward-And-Backward Reaching Inverse Kinematics (`FABRIK`) for creature tentacles, tails, whips, suspension chains, and multi-axis robotic manipulators in `onLateUpdate(dt)` after `Animator` — auto-discovering linear descendant hierarchies (`autoDiscoverLinearChain()`) while restoring pre-IK base poses on static rigs (`0` multi-frame drift).
   - Enforces spherical cone limits (`maxConeAngleRad`, uniform scalar or per-interior-joint array) and optional root socket cone limits (`rootConeAngleRad` + `rootForwardAxisLocal`), applies pole-plane anti-kink pre-biasing (`poleEntity` / `polePosition`, `poleWeight`) and automatic collinear-foldback arch recovery, preserves `100.0%` inextensible bone segment lengths across both full and partial spherical slerp blends, and maps world segment swings top-down into exact parent-space local quaternions (`Tip Δ0mm`).
2. **Parameterized 1-VBO 2-Material 3D Bioluminescent & Botanical Flora Kit (`createProceduralFloraGeometry3D`, `computeFloraApexPointLocal3D`, `ProceduralFloraRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[stemMaterial, accentMaterial]`) organic flora meshes across 5 presets: `'glowing-mushroom'`, `'coral-cluster'`, `'bamboo-clump'`, `'desert-cactus'`, and `'crystal-lotus'`.
   - Exposes `getApexWorldPosition()` / `getApexLocalPosition()` crown target coordinates for `ChainIk3D` / `HandReachIk3D`, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh `materialIndex` picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass 5-Tap Perceptual Contrast-Adaptive Sharpening (`Scene.postProcessing.sharpen`, `evaluateCasSharpenCPU3D`)**:
   - Evaluates AMD FidelityFX-style 5-tap headroom-clamped Contrast-Adaptive Sharpening (`intensity`, `clampLimit`) inside `fsToneMapSrgb` (and `renderScene3DFallbackRgba` CPU 3D software fallback) by packing `(contrast, intensity, clampLimit)` losslessly as a 23-bit integer into `extFrame.gradeCfg0.x` (`0` extra render passes, `0` halo ringing on saturated `[0, 1]` silhouette edges or HDR bloom).

```ts
import {
  ChainIk3D,
  ProceduralFloraRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material bioluminescent mushroom cluster & query its exact crown apex
const mushroom = scene.createRootEntity('GlowMushroom').addComponent(ProceduralFloraRenderer3D).configure({
  preset: 'glowing-mushroom',
  radius: 0.54,
  height: 1.24,
  clusterCount: 4,
  bloomRatio: 0.78,
  buildBvh: true,
});
const crownWorldPos = mushroom.getApexWorldPosition();

// 2. Drive an arbitrary N-bone tentacle or robotic crane hierarchy toward the flora crown (Tip Δ0mm!)
craneMountEntity.addComponent(ChainIk3D).configure({
  targetPosition: crownWorldPos,
  polePosition: [-0.9, 2.7, 0.4],
  maxConeAngleRad: 0.95,
  tolerance: 1e-4,
  maxIterations: 20,
});

// 3. Enable zero-extra-pass 5-tap headroom-clamped Contrast-Adaptive Sharpening
scene.postProcessing = {
  toneMapping: 'agx',
  sharpen: {
    enabled: true,
    intensity: 0.85,
    clampLimit: 0.16,
  },
};
```

## 35. Phase-Locked Multi-Leg Creature, Arachnid & Mech Terrain-Stepping Gait (`ProceduralGait3D`), Parameterized 1-VBO 2-Material Nautical Harbor Kit (`ProceduralHarborRenderer3D`) & Zero-Extra-Pass Accessibility Color-Vision Deficiency Daltonization (`v0.60.0`)

`@holtjs/stage` (`v0.60.0`) adds zero-keyframe phase-locked multi-leg creature/arachnid/mech terrain-stepping locomotion, parameterized 1-VBO 2-material nautical & dockside harbor asset synthesis, and zero-extra-pass physiological Color-Vision Deficiency (`CVD`) simulation & opponent-channel Daltonization (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Dependency, Zero-Keyframe Phase-Locked Multi-Leg Creature, Arachnid & Mech Terrain-Stepping Gait (`ProceduralGait3D`, `computeCanonicalGaitPhases3D`, `evaluateGaitPhaseFootTarget3D`)**:
   - Drives 2-, 4-, 6-, and 8-legged walkers (`2..16` limbs) across flat ground, wooden piers, steps, and arbitrary heightfield terrains (`groundSampler`) in `onLateUpdate(dt)` across `'tripod' | 'trot' | 'ripple' | 'biped'` phase presets.
   - Latches planted footholds in world space throughout stance (`0.0mm` foot slip) and triggers `C^1` Hermite horizontal + sinusoidal vertical swing clearance arcs toward velocity-predicted ground footholds upon liftoff.
   - Restores clean base poses across articulated limb hierarchies (`0` multi-frame quaternion drift) and solves `N`-bone FABRIK leg chains (`solveFabrikChain3D` with chord-to-pole upward-outward knee arch initialization and `maxConeAngleRad = 2.65` ~ `152°` spider/mech knee flexion) for `< 0.1mm` footpad placement accuracy (`Foot Δ0mm`).
2. **Parameterized 1-VBO 2-Material 3D Nautical & Dockside Harbor Kit (`createProceduralHarborGeometry3D`, `computeHarborAnchorPointLocal3D`, `ProceduralHarborRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) maritime & harbor props across 5 presets: `'wooden-pier'`, `'sailboat-hull'`, `'lighthouse-beacon'`, `'iron-anchor'`, and `'mooring-bollard'`.
   - Exposes `getAnchorWorldPosition()` / `getAnchorLocalPosition()` canonical deck, masthead, shackle, hawser, and Fresnel-lantern focal coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh `materialIndex` picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass Accessibility Color-Vision Deficiency Simulation & Daltonization (`Scene.postProcessing.colorBlindness`, `evaluateColorBlindnessCPU3D`)**:
   - Evaluates row-normalized physiological `'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia'` simulation (`0.000000` neutral gray tint shift) and opponent-channel assistive Daltonization (`daltonize: true`, boosting Deuteranope red/green signal separability `> 2.5×`) directly inside `fsToneMapSrgb` and CPU 3D software fallback (`renderScene3DFallbackRgba`) by packing `(mode, daltonize, intensity)` bit-exactly as a 22-bit integer into `extFrame.gradeCfg0.y` (`0` extra render passes).

```ts
import {
  ProceduralGait3D,
  ProceduralHarborRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material wooden harbor pier & sample its walkable top plank deck
const pier = scene.createRootEntity('HarborPier').addComponent(ProceduralHarborRenderer3D).configure({
  preset: 'wooden-pier',
  width: 2.8,
  height: 0.95,
  length: 4.8,
  plankCount: 9,
  buildBvh: true,
});
const deckTopY = pier.getAnchorWorldPosition()[1];

// 2. Drive a 6-legged articulated 4-bone hexapod walker across the pier deck (0.0mm stance slip, Foot Δ0mm!)
walkerEntity.addComponent(ProceduralGait3D).configure({
  pattern: 'tripod',
  dutyFactor: 0.62,
  stepHeight: 0.22,
  strideLength: 0.88,
  groundSampler: (_wx, _wz) => deckTopY,
  kneeArchHeight: 0.72,
  legs: hexapodLegConfigs, // 6 × { homeOffsetLocal, bones: [coxa, femur, tibia, footTip] }
});

// 3. Enable zero-extra-pass Deuteranopia assistive Daltonization (Port vs. Starboard signal clarity!)
scene.postProcessing = {
  toneMapping: 'agx',
  colorBlindness: {
    enabled: true,
    mode: 'deuteranopia',
    daltonize: true,
    intensity: 0.9,
  },
};
```

## 36. Zero-GC SoA 3D Boids Flocking, Schooling & Aerial Swarm Controller (`FlockController3D`), Parameterized 1-VBO 2-Material Celestial Observatory Kit (`ProceduralObservatoryRenderer3D`) & Zero-Extra-Pass `8×8` Bayer Ordered Dithering (`v0.61.0`)

`@holtjs/stage` (`v0.61.0`) adds zero-GC `O(N)` spatial-grid 3D Boids flocking & aerial/aquatic swarm simulation, parameterized 1-VBO 2-material celestial observatory & astral apparatus synthesis, and zero-extra-pass bit-interleaved `8×8` Bayer ordered dithering & stylized color quantization (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC Structure-of-Arrays 3D Boids Flocking, Schooling & Aerial Swarm Controller (`FlockController3D`, `createBoidsFlock3D`, `stepBoidsFlock3D`, `computeAerodynamicFlightQuat3D`, `createBoidAgentGeometry3D`, `writeBoidsFlockToInstancedMesh3D`)**:
   - Simulates `1..4096` 3D aerial or aquatic agents in `O(N)` using preallocated `Float32Array` Structure-of-Arrays buffers and an `Int32Array` spatial hash grid (`0` heap allocations per tick).
   - Enforces Reynolds separation, velocity alignment, local centroid cohesion, tangential orbital goal streaming (`orbitRadius`, `orbitSwirlWeight`), soft bounding/altitude envelopes, and analytical sphere obstacle repulsion (`obstacles`, `obstacleEntities`) with non-penetration surface projection.
   - Computes gimbal-lock-free aerodynamic flight orientation quaternions (`computeAerodynamicFlightQuat3D`) banking each agent inward proportional to horizontal centripetal turn acceleration, and packs transform-invariant `4×4` TRS matrices directly into a hardware-instanced `InstancedMeshRenderer` (`1` GPU draw call).
2. **Parameterized 1-VBO 2-Material 3D Celestial Observatory & Astral Apparatus Kit (`createProceduralObservatoryGeometry3D`, `computeObservatoryFocalPointLocal3D`, `ProceduralObservatoryRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) precision astronomical & alchemical props across 5 presets: `'armillary-sphere'`, `'brass-telescope'`, `'orrery-planetarium'`, `'sundial-pedestal'`, and `'astrolabe-monolith'`.
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()` canonical celestial core, objective lens, and gnomon apex coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh `materialIndex` picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass `8×8` Bayer Ordered Dithering & Stylized Color Quantization (`Scene.postProcessing.dithering`, `evaluateBayer8x8Threshold3D`, `evaluateOrderedDitherCPU3D`)**:
   - Evaluates bit-interleaved zero-mean `8×8` Bayer ordered threshold dithering (`0` LUT textures) + `levels` (`2..256`) per-channel quantization (`100%` noise-free pure black `[0, 0, 0]` & pure white `[1, 1, 1]`, unbiased gradient reproduction) directly inside `fsToneMapSrgb` and CPU 3D software fallback (`renderScene3DFallbackRgba`) by packing `(temperature, levels, scale, strength)` losslessly as an exact IEEE-754 integer into `extFrame.gradeCfg0.z` (`0` extra render passes).

```ts
import {
  FlockController3D,
  ProceduralObservatoryRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material interlocking brass Armillary Sphere & query its glowing solar core
const armillary = scene.createRootEntity('ArmillarySphere').addComponent(ProceduralObservatoryRenderer3D).configure({
  preset: 'armillary-sphere',
  radius: 0.92,
  height: 2.65,
  ringCount: 3,
  buildBvh: true,
});
const corePos = armillary.getFocalWorldPosition();

// 2. Wheel 72 aerodynamically banked 3D starlings around the observatory in 1 GPU draw call (0 GC!)
scene.createRootEntity('StarlingSwarm').addComponent(FlockController3D).configure({
  count: 72,
  goalEntity: armillary.entity,
  goalOffsetWorld: [0, 2.38, 0],
  orbitRadius: 2.35,
  orbitSwirlWeight: 1.3,
  obstacles: [{ center: corePos, radius: 1.04, margin: 0.52 }],
});

// 3. Enable zero-extra-pass 8x8 Bayer ordered dithering & stylized color quantization
scene.postProcessing = {
  toneMapping: 'agx',
  dithering: {
    enabled: true,
    levels: 14,
    strength: 0.95,
    scale: 1,
  },
};
```

## 37. Zero-Drift 3D Procedural Breathing, Wing-Flap & Tail-Undulation Vitality Rig (`ProceduralVitality3D`), Parameterized 1-VBO 2-Material Steampunk Foundry & Forge Kit (`ProceduralForgeRenderer3D`) & Zero-Extra-Pass Duotone / Technicolor Bleach-Bypass Film Print Grading (`v0.62.0`)

`@holtjs/stage` (`v0.62.0`) adds zero-drift procedural biomechanical breathing, paired dihedral wing-flap & tail-undulation secondary vitality, parameterized 1-VBO 2-material steampunk foundry & industrial alchemy asset synthesis, and zero-extra-pass Technicolor ENR Bleach-Bypass, Sepia & custom Duotone film print grading (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Drift 3D Procedural Breathing, Wing-Flap & Tail-Undulation Vitality Rig (`ProceduralVitality3D`, `evaluateVitalityWave3D`)**:
   - Evaluates smooth `C^∞`-periodic biomechanical waves (`'breath' | 'flap' | 'undulate'`) with monotonic phase-warp asymmetry (faster inhalation / crisp power downstroke), quadrature velocity (`sample.velocity`) driving aerodynamic wing-feather pronation/supination pitch twist, and proximal-to-distal whip lag (`phaseLagCycles`).
   - Auto-discovers chest/thorax, paired left/right wing chains, and tail/fin/spine chains by semantic bone naming (or accepts explicit `Entity[]` chains), executing in `onLateUpdate(dt)` with zero heap allocations and automatic `savedBaseLocalQuat` & `savedBaseLocalScale` tracking so it layers seamlessly onto live `Animator` clips and accumulates `0` drift over `10,000+` frames on static hierarchies.
2. **Parameterized 1-VBO 2-Material 3D Steampunk Foundry, Forge & Industrial Alchemy Kit (`createProceduralForgeGeometry3D`, `computeForgeHearthPointLocal3D`, `ProceduralForgeRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) foundry & blacksmith apparatus across 5 presets: `'anvil-block'`, `'blast-furnace'`, `'bellows-station'`, `'crucible-cauldron'`, and `'waterwheel-mill'`.
   - Exposes `getHearthWorldPosition()` / `getHearthLocalPosition()` canonical anvil striking face, molten hearth mouth, tuyere blast nozzle, tilted crucible pool, and waterwheel drive-axle coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh `materialIndex` picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass Duotone / Technicolor ENR Bleach-Bypass & Sepia Film Print Grading (`Scene.postProcessing.duotone`, `evaluateDuotonePrintCPU3D`)**:
   - Evaluates `'bleach-bypass'` (Technicolor ENR silver-retention contrast overlay) and dual-ink `'sepia' | 'cyanotype' | 'amber-forge' | 'emerald-noir' | 'crimson-ink' | 'custom'` print curves directly inside `fsToneMapSrgb` and CPU 3D software fallback (`renderScene3DFallbackRgba`) by packing `(tint, duotoneMode, intensity, silverRetention / customInk66)` losslessly as an exact IEEE-754 integer into `extFrame.gradeCfg0.w` (`0` extra UBO bytes, `0` extra render passes).

```ts
import {
  ProceduralForgeRenderer3D,
  ProceduralVitality3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material domed Smelting Blast Furnace & query its glowing molten hearth mouth
const furnace = scene.createRootEntity('BlastFurnace').addComponent(ProceduralForgeRenderer3D).configure({
  preset: 'blast-furnace',
  radius: 1.02,
  height: 2.92,
  buildBvh: true,
});
const hearthPos = furnace.getHearthWorldPosition();

// 2. Attach zero-drift respiration, mirror-symmetric dihedral wingbeats & tail wave to an articulated creature
creatureEntity.addComponent(ProceduralVitality3D).configure({
  breathRateHz: 0.42,
  exertion: 0.35,
  wingFlapRateHz: 1.65,
  wingFlapAngleRad: 0.48,
  wingFeatherPitchRad: 0.22,
  tailRateHz: 1.25,
  tailAngleRad: 0.28,
});

// 3. Enable zero-extra-pass Technicolor ENR Bleach-Bypass film print grading
scene.postProcessing = {
  toneMapping: 'agx',
  duotone: {
    enabled: true,
    mode: 'bleach-bypass',
    intensity: 0.54,
    silverRetention: 0.44,
  },
};
```

## 38. Zero-GC Centripetal Arc-Length 3D Spline Path-Following, Convoy & Formation Controller (`SplinePathFollower3D`), Parameterized 1-VBO 2-Material Medieval Siege & Defense Kit (`ProceduralSiegeRenderer3D`) & Zero-Extra-Pass Cinema Red-Phosphor Film Halation (`v0.63.0`)

`@holtjs/stage` (`v0.63.0`) adds zero-GC cusp-free Barry-Goldman centripetal arc-length 3D spline locomotion & V-formation convoy control, parameterized 1-VBO 2-material medieval siege, castle defense & battlefield asset synthesis, and zero-extra-pass Kodak Vision3 / CineStill 800T red-phosphor emulsion film halation (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC Centripetal Arc-Length 3D Spline Path-Following, Convoy & Formation Controller (`SplinePathFollower3D`, `createArcLengthSplineTable3D`, `evaluateSplineFrenetFrame3D`)**:
   - Precomputes cusp-free Barry-Goldman centripetal Catmull-Rom (`knotAlpha = 0.5`) arc-length tables, parallel-stabilized upright `(right, up, tangent)` frames, and signed horizontal turn curvatures (`dYaw / ds`) in preallocated `Float32Array` buffers (`0` heap allocations per tick).
   - Evaluates constant-speed world travel via `O(log N)` binary search on cumulative arc length (eliminating uniform-knot Catmull-Rom speed surges & hairpin self-loops across `20×..1,000×` uneven control spans), banks smoothly inward into turns (`bankFactor`, `maxBankRad`), supports 50+ units in V-formations or evenly spaced convoys sharing `1` `ArcLengthSplineTable3D` (`formationOffset: [right, up, back]`), and handles `'loop' | 'ping-pong' | 'clamp'` modes.
2. **Parameterized 1-VBO 2-Material 3D Medieval Siege, Castle Defense & Battlefield Kit (`createProceduralSiegeGeometry3D`, `computeSiegeMuzzlePointLocal3D`, `ProceduralSiegeRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) artillery & fortification props across 5 presets: `'ballista-turret'`, `'trebuchet-arm'`, `'battering-ram'`, `'watchtower-brazier'`, and `'palisade-barricade'`.
   - Exposes `getMuzzleWorldPosition()` / `getMuzzleLocalPosition()` canonical loaded ballista bolt tip, trebuchet sling apex, battering ram impact head, watchtower signal-fire beacon, and palisade spike crest coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh `materialIndex` picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass Cinema Red-Phosphor Emulsion Film Halation (`Scene.postProcessing.halation`, `evaluateFilmHalationCPU3D`)**:
   - Evaluates 8-tap dual-ring contrast-gated ruby-vermilion emulsion back-scatter around high-contrast HDR bright edges directly inside `fsToneMapSrgb` and CPU 3D software fallback (`renderScene3DFallbackRgba`) by packing `(bloomKnee, intensity, radiusPx, threshold, warmth)` losslessly as a 23-bit IEEE-754 integer into `extFrame.bloomCfg.y` (`0` extra UBO bytes, `0` extra render passes).

```ts
import {
  ProceduralSiegeRenderer3D,
  SplinePathFollower3D,
  createArcLengthSplineTable3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material Watchtower with blazing signal brazier & query its world beacon core
const watchtower = scene.createRootEntity('Watchtower').addComponent(ProceduralSiegeRenderer3D).configure({
  preset: 'watchtower-brazier',
  radius: 0.84,
  height: 2.88,
  buildBvh: true,
});
const beaconPos = watchtower.getMuzzleWorldPosition();

// 2. Share one cusp-free centripetal arc-length spline table across a banked V-formation squadron (0 GC!)
const skyRoute = createArcLengthSplineTable3D(patrolWaypoints, { closed: true, knotAlpha: 0.5 });
leadEntity.addComponent(SplinePathFollower3D).configure({ table: skyRoute, speed: 3.15, bankFactor: 0.28 });
wingEntity.addComponent(SplinePathFollower3D).configure({
  table: skyRoute,
  speed: 3.15,
  formationOffset: [0.68, 0.10, 0.62],
  bankFactor: 0.28,
});

// 3. Enable zero-extra-pass Kodak Vision3 / CineStill 800T ruby-phosphor cinema film halation
scene.postProcessing = {
  toneMapping: 'agx',
  halation: {
    enabled: true,
    intensity: 0.78,
    radiusPx: 7,
    threshold: 0.80,
    warmth: 0.34,
  },
};
```

## 39. Zero-GC SoA Ballistic, Homing & Single-Draw Instanced 3D Projectile System (`ProjectileSystem3D`), Parameterized 1-VBO 2-Material Survival Camp & Village Kit (`ProceduralCampRenderer3D`) & Zero-Extra-Pass HD-2D Retro CRT (`v0.64.0`)

`@holtjs/stage` (`v0.64.0`) adds zero-GC Structure-of-Arrays parabolic ballistic interception, bounded-rate homing pursuit & single-draw instanced 3D projectile volleys, parameterized 1-VBO 2-material homestead, survival camp & village asset synthesis, and zero-extra-pass HD-2D virtual pixelation + discrete-Fourier CRT scanline / Trinitron subpixel phosphor post-FX (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC SoA Ballistic, Homing & Single-Draw Instanced 3D Projectile System (`ProjectileSystem3D`, `solveBallisticLaunchVelocity3D`, `createProjectilePool3D`, `stepProjectiles3D`, `createProjectileGeometry3D`)**:
   - Solves exact 3D parabolic ballistic launch velocities (`'low'` direct trajectory & `'high'` plunging mortar trajectory, iterative moving-target predictive lead interception, and analytical maximum-range elevation clamping `tan(theta_max) = v / sqrt(v^2 - 2 * g * dy)`).
   - Simulates up to `8,192` arrows, siege ballista bolts, fireballs, or boulders in a compact Structure-of-Arrays pool (`[0 .. activeCount - 1]` swap-on-retire) with gravity, aerodynamic drag, bounded-turn-rate pursuit homing onto live `Entity` targets, velocity-tangent + axial-spin quaternion orientation, tunnel-free swept segment collision (`groundSampler` / spheres / `Scene.raycast3D`), and single-draw `InstancedMeshRenderer` matrix + per-instance RGBA color packing (`0` steady-state GC).
2. **Parameterized 1-VBO 2-Material 3D Homestead, Survival Camp & Village Resource Kit (`createProceduralCampGeometry3D`, `computeCampFocalPointLocal3D`, `ProceduralCampRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) homestead & camp props across 5 presets: `'campfire-tripod'`, `'ridge-tent'`, `'stone-well'`, `'work-bench'`, and `'windmill-tower'`.
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()` canonical cauldron cooking hearth, doorway lantern hook, suspended draw-bucket, workbench crafting tabletop, and windmill rotor hub coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh `materialIndex` picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass HD-2D Virtual Pixelation & Trinitron CRT Scanline / Phosphor Mask (`Scene.postProcessing.retroCrt`, `evaluateRetroCrtCPU3D`)**:
   - Snaps screen sampling coordinates to virtual `pixelSize × pixelSize` blocks (`1..32 px`) and evaluates Nyquist-safe discrete-Fourier horizontal electron-beam scanlines (`scanlinePitchPx = 2 | 3 | 4 | 6`) plus luminance-conserving `[1.22, 0.89, 0.89]` RGB Trinitron subpixel aperture-grille triads inside `fsToneMapSrgb` and CPU 3D software fallback (`renderScene3DFallbackRgba`) by packing `(bloomThreshold, pixelSize, scanlineIntensity, phosphorMask, scanlinePitchPx)` losslessly as a 23-bit IEEE-754 integer into `extFrame.bloomCfg.x` (`0` extra UBO bytes, `0` extra render passes).

```ts
import {
  ProceduralCampRenderer3D,
  ProjectileSystem3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material Campfire Tripod with suspended iron cauldron & query its hearth world focal point
const campfire = scene.createRootEntity('Campfire').addComponent(ProceduralCampRenderer3D).configure({
  preset: 'campfire-tripod',
  radius: 0.80,
  height: 1.44,
  buildBvh: true,
});
const hearthPos = campfire.getFocalWorldPosition();

// 2. Drive 128+ ballistic & homing bolts in 1 GPU draw call with per-instance color tints (0 steady-state GC!)
const volley = scene.createRootEntity('Volley').addComponent(ProjectileSystem3D).configure({
  capacity: 128,
  preset: 'bolt',
  targetEntities: [{ id: 1, entity: targetBeacon, radius: 0.32 }],
});
volley.fireBallistic({
  origin: [-1.9, 1.05, 1.2],
  targetPosition: [2.65, 1.18, 0.92],
  speed: 7.55,
  arc: 'high',
  color: [1.85, 1.22, 0.16],
});

// 3. Enable zero-extra-pass HD-2D 2px virtual pixelation + energy-compensated CRT scanlines & Trinitron mask
scene.postProcessing = {
  toneMapping: 'agx',
  retroCrt: {
    enabled: true,
    pixelSize: 2,
    scanlineIntensity: 0.26,
    scanlinePitchPx: 3,
    phosphorMask: 0.22,
  },
};
```

## 40. 1-VBO 2-Material Analytical Hyperbolic Catenary Cable & Strung-Lantern System (`CatenaryCableRenderer3D`), Parameterized 1-VBO 2-Material Marketplace & Town-Square Kit (`ProceduralMarketRenderer3D`) & Zero-Extra-Pass Tilt-Shift Miniature Diorama Lens (`v0.65.0`)

`@holtjs/stage` (`v0.65.0`) adds 1-VBO 2-material analytical hyperbolic catenary suspension cables & strung festival lanterns, parameterized 1-VBO 2-material marketplace, tavern & town-square asset synthesis, and a zero-extra-pass 12-tap Gaussian-tapered Golden-Angle Vogel Tilt-Shift miniature diorama lens (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **1-VBO 2-Material Analytical Hyperbolic Catenary Cable, Suspension-Rope & Strung-Lantern System (`CatenaryCableRenderer3D`, `evaluateCatenaryPoint3D`, `computeCatenaryAttachmentPointsLocal3D`, `createCatenaryCableGeometry3D`)**:
   - Solves exact pinned-endpoint hyperbolic cosine sag (`(cosh(kappa * (2u - 1)) - cosh(kappa)) / (1 - cosh(kappa))`, zeroing endpoint displacement at `u = 0` and `u = 1` while hitting exact midspan `sag` at `u = 0.5`), concentrated point-load Green's piecewise-linear deflection, and pinned-endpoint harmonic wind sway (`sin(pi * u)`).
   - Extrudes multi-span cylindrical ropes/cables (`materialIndex: 0`) together with watertight outward-CCW (`computeSignedMeshVolume3D > 0`) hanging paper/glass lanterns, triangular bunting pennants, or ceramic bell insulators (`materialIndex: 1`) into **1 VBO/IBO** (`<= 2` GPU draw calls across an entire festival plaza or harbor rigging canopy), exposing `sampleCableWorldPosition(spanIndex, u)` and `getAttachmentWorldPositions()` for live `PointLight` binding.
2. **Parameterized 1-VBO 2-Material 3D Marketplace, Tavern & Town-Square Kit (`createProceduralMarketGeometry3D`, `computeMarketFocalPointLocal3D`, `ProceduralMarketRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) bazaar & town-square props across 5 presets: `'awning-stall'`, `'merchant-cart'`, `'fountain-basin'`, `'signpost-lantern'`, and `'amphora-rack'`.
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()` canonical counter display, cargo bed, fountain water-jet apex, hanging crossroads lantern, and upper amphora coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh `materialIndex` picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass 12-Tap Gaussian-Tapered Golden-Angle Vogel Tilt-Shift Miniature Diorama Lens (`Scene.postProcessing.tiltShift`, `evaluateTiltShiftFactor3D`)**:
   - Evaluates a rotatable Scheimpflug screen-space sharp focal band (`focusPos`, `bandHalfWidth`, `feather`, `angleRad`) and gathers a 12-tap Gaussian-tapered Golden-Angle (`2.39996323 rad`) Vogel disk blur (`blurRadiusPx`) plus miniature toy-diorama chroma boost (`saturationBoost`) inside `fsToneMapSrgb` and CPU 3D software fallback (`renderScene3DFallbackRgba`) by packing `(chromaticAberration, focusPos, bandHalfWidth, feather, blurRadiusPx, angleRad, saturationBoost)` losslessly into negative `extFrame.ssrExtra.z` and 24-bit integer `extFrame.ssrExtra.w` (`0` extra UBO bytes, `0` extra render passes).

```ts
import {
  CatenaryCableRenderer3D,
  PointLight,
  ProceduralMarketRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material Town-Square Fountain & query its water-jet focal point
const fountain = scene.createRootEntity('PlazaFountain').addComponent(ProceduralMarketRenderer3D).configure({
  preset: 'fountain-basin',
  radius: 1.24,
  height: 1.86,
  buildBvh: true,
});
const jetApex = fountain.getFocalWorldPosition();

// 2. String multi-span hyperbolic catenary cables + 12 glowing lanterns in 1 VBO (<= 2 draw calls!)
const canopy = scene.createRootEntity('LanternCanopy').addComponent(CatenaryCableRenderer3D).configure({
  cableRadius: 0.032,
  spans: [
    { start: [-3.05, 2.88, -2.05], end: [3.42, 2.88, 1.38], sag: 0.78, attachmentKind: 'lantern', attachmentCount: 5, windSway: 0.08 },
    { start: [-3.05, 2.88, -2.05], end: [1.55, 2.74, -1.95], sag: 0.56, attachmentKind: 'lantern', attachmentCount: 4, windSway: 0.06 },
  ],
});
for (const pos of canopy.getAttachmentWorldPositions()) {
  const light = scene.createRootEntity('LanternGlow');
  light.transform.setPosition(pos[0], pos[1], pos[2]);
  light.addComponent(PointLight).intensity = 2.4;
}

// 3. Enable zero-extra-pass 12-tap Golden-Angle Vogel Tilt-Shift miniature diorama lens
scene.postProcessing = {
  toneMapping: 'agx',
  tiltShift: {
    enabled: true,
    focusPos: 0.54,
    bandHalfWidth: 0.16,
    feather: 0.22,
    blurRadiusPx: 7.5,
    saturationBoost: 0.24,
  },
};
```

## 41. Zero-GC Analytical 3D Mechanical Linkage, Gear-Train, Slider-Crank Piston & Pendulum Rig (`MechanicalLinkage3D`), Parameterized 1-VBO 2-Material Quarry & Minecart Kit (`ProceduralQuarryRenderer3D`) & Zero-Extra-Pass Kuwahara Oil-Paint Stylization (`v0.66.0`)

`@holtjs/stage` (`v0.66.0`) adds zero-GC closed-form 3D mechanical linkage kinematics (meshing gear trains, exact slider-crank connecting rods & pistons, cam lifters & pendulum escapements), parameterized 1-VBO 2-material quarry, minecart railway & industrial derrick synthesis, and zero-extra-pass 4-quadrant overlap Kuwahara oil-paint & watercolor stylization (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC Analytical 3D Mechanical Linkage, Gear-Train, Slider-Crank Piston & Pendulum Rig (`MechanicalLinkage3D`, `evaluateGearTrainAngle3D`, `evaluateSliderCrank3D`, `evaluateCamLifter3D`, `evaluatePendulumEscapement3D`)**:
   - Solves exact tooth-velocity-conserving gear ratios (`omega_driven * drivenTeeth = -omega_driver * driverTeeth`), closed-form slider-crank piston displacement (`r * cos(theta) + sqrt(L^2 - r^2 * sin^2(theta))`) and connecting-rod tilt (`-asin((r / L) * sin(theta))`, closing pin-to-piston length `L` across all 6 orthogonal `(slideAxis, lateralAxis)` pairs via `rotAxis = slideAxis × lateralAxis`), multi-lobe cam lifters, and clockwork or exponentially damped pendulums.
   - Applies transforms directly from `(driverAngleRad, elapsedSec)` against captured rest-pose transforms (`savedBaseLocalPos`, `savedBaseLocalQuat`) in `onLateUpdate(dt)` with **`0.0` cumulative drift over `100,000+` frames** and **`0` steady-state heap allocations**.
2. **Parameterized 1-VBO 2-Material 3D Quarry, Minecart Railway & Industrial Derrick Kit (`createProceduralQuarryGeometry3D`, `computeQuarryFocalPointLocal3D`, `ProceduralQuarryRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) mining & industrial props across 5 presets: `'minecart-ore'`, `'timber-trestle'`, `'crane-derrick'`, `'ore-crusher-hopper'`, and `'signal-semaphore'`.
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()` canonical crystal ore apex, twin-rail trestle deck center, suspended crane cargo hook, crusher hopper throat, and semaphore signal lantern coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh `materialIndex` picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass 4-Quadrant Overlap Kuwahara Oil-Paint & Watercolor Stylization (`Scene.postProcessing.kuwahara`, `evaluateKuwaharaSectorWeights3D`)**:
   - Samples 4 center-inclusive overlapping screen quadrants (`(0, 0)` + 4 stratified quadrant taps per sector) in compressed perceptual luminance variance space (`1 / (1 + pow(variance * 1600, sharpness * 0.5))`) so edge-straddling quadrants vanish (`> 99%` silhouette step-edge preservation) while homogeneous interior quadrants flatten surface grain into painterly oil/watercolor brushstrokes + woven artist-linen canvas relief (`canvasTexture`), packed losslessly as a 23-bit IEEE-754 integer into negative `extFrame.rectAreaCfg.w` while preserving `filmGrain.luminanceResponse` (`0` extra UBO bytes, `0` extra render passes, 1:1 CPU 3D software fallback parity).

```ts
import {
  MechanicalLinkage3D,
  ProceduralQuarryRenderer3D,
} from '@holtjs/stage/entity';

// 1. Mount a 1-VBO 2-material Timber Railway Trestle & place a Crystal Ore Minecart directly atop its rail deck
const trestle = scene.createRootEntity('Trestle').addComponent(ProceduralQuarryRenderer3D).configure({
  preset: 'timber-trestle',
  radius: 1.48,
  height: 1.36,
  buildBvh: true,
});
const railDeck = trestle.getFocalWorldPosition();
const minecartEnt = scene.createRootEntity('Minecart');
minecartEnt.transform.setPosition(railDeck[0], railDeck[1], railDeck[2]);
minecartEnt.addComponent(ProceduralQuarryRenderer3D).configure({ preset: 'minecart-ore' });

// 2. Drive a meshing 12:24 gear train + closed-form slider-crank connecting rod & piston + pendulum with 0.0 drift
rigRoot.addComponent(MechanicalLinkage3D).configure({
  driverSpeedRadPerSec: 2.6,
  joints: [
    { kind: 'driver', target: pinion12T, axis: 'z' },
    { kind: 'gear', target: gear24T, axis: 'z', driverTeeth: 12, drivenTeeth: 24, reverse: true },
    { kind: 'connecting-rod', target: conRod, axis: 'x', lateralAxis: 'y', crankRadius: 0.28, rodLength: 0.92 },
    { kind: 'piston', target: pistonHead, axis: 'x', crankRadius: 0.28, rodLength: 0.92 },
    { kind: 'pendulum', target: pendulumPivot, axis: 'z', maxAngleRad: 0.44, lengthMeters: 1.08 },
  ],
});

// 3. Enable zero-extra-pass 4-quadrant overlap Kuwahara oil-paint & watercolor stylization
scene.postProcessing = {
  toneMapping: 'agx',
  kuwahara: {
    enabled: true,
    radiusPx: 3.5,
    sharpness: 10,
    blend: 0.92,
    canvasTexture: 0.035,
  },
};
```

## 42. Zero-GC Multi-Pontoon 3D Hydrodynamic Buoyancy Rig (`BuoyancyRig3D`), Parameterized 1-VBO 2-Material Botanical Conservatory & Apothecary Kit (`ProceduralConservatoryRenderer3D`) & Zero-Extra-Pass Copperplate Crosshatching (`v0.67.0`)

`@holtjs/stage` (`v0.67.0`) adds zero-GC multi-pontoon 3D Archimedes hydrodynamic buoyancy & metacentric roll/pitch righting, parameterized 1-VBO 2-material botanical conservatory & apothecary asset synthesis, and zero-extra-pass 4-tier copperplate engraving & pen-and-ink crosshatching (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC Multi-Pontoon 3D Archimedes Hydrodynamic Buoyancy & Metacentric Roll/Pitch Righting (`BuoyancyRig3D`, `evaluateSphericalCapSubmergence3D`, `evaluateMultiPontoonBuoyancy3D`)**:
   - Evaluates exact `C^1` Archimedes spherical-cap displaced volume fractions (`V_cap / V_sphere = h^2 * (3 - 2h)`), point-velocity linear & quadratic hydrodynamic drag (`v_i = v + w × r_world`), and `(r_world × F)` metacentric roll/pitch righting torque across `N` hull-local pontoons with **`0` steady-state heap allocations**.
   - Integrates 6-DOF hull motion via sub-stepped exponential-map quaternion updates (`q_next = exp(0.5 * w * subDt) * q`), supporting flat `waterLevel`, custom `waterSampler(worldX, worldZ, timeSec)` wave functions, or 1-call `bindWaterRenderer(waterRenderer)` CPU evaluation of live 4-octave GPU `WaterRenderer3D` Gerstner wave swells.
2. **Parameterized 1-VBO 2-Material 3D Botanical Conservatory & Apothecary Kit (`createProceduralConservatoryGeometry3D`, `computeConservatoryFocalPointLocal3D`, `ProceduralConservatoryRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) props across 5 presets: `'glasshouse-pavilion'`, `'alembic-distillery'`, `'raised-planter'`, `'apothecary-shelf'`, and `'sundial-birdbath'`.
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()` canonical dome lantern, alembic retort bulb, central botanical crown, middle reagent shelf, and sundial gnomon coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass 4-Tier Copperplate Engraving & Pen-and-Ink Crosshatching (`Scene.postProcessing.crosshatch`, `evaluateCrosshatchDensity3D`, `evaluateCrosshatchInkCPU3D`)**:
   - Evaluates 4 progressive perceptual-luminance engraving tiers inside `fsToneMapSrgb` (`xLuma >= 0.72` clean archival cotton-rag highlight paper -> `< 0.72` `+45°` primary strokes -> `< 0.50` `-45°` orthogonal crosshatch -> `< 0.32` `0°` horizontal contour lines -> `< 0.16` half-pitch interleaved deep-shadow strokes), packed losslessly as a 23-bit IEEE-754 integer into negative `extFrame.bloomCfg.z` while preserving `bloom.intensity` (`0` extra UBO bytes, `0` extra render passes, 1:1 CPU 3D software fallback parity).

```ts
import {
  BuoyancyRig3D,
  ProceduralConservatoryRenderer3D,
  WaterRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material Octagonal Glasshouse Pavilion & Alchemical Copper Alembic Distillery
const pavilion = scene.createRootEntity('Glasshouse').addComponent(ProceduralConservatoryRenderer3D).configure({
  preset: 'glasshouse-pavilion',
  radius: 1.65,
  height: 2.75,
  buildBvh: true,
});

// 2. Float a 4-pontoon cargo skiff directly on a live 4-octave GPU Gerstner WaterRenderer3D lagoon
const lagoon = scene.createRootEntity('Lagoon').addComponent(WaterRenderer3D).configure({
  waveAmplitude: 0.12,
  waveFrequency: 0.95,
});
skiffEntity.addComponent(BuoyancyRig3D).configure({
  waterRenderer: lagoon,
  mass: 135,
  buoyancyRatio: 2.1,
});

// 3. Enable zero-extra-pass 4-tier copperplate engraving & pen-and-ink crosshatching
scene.postProcessing = {
  toneMapping: 'agx',
  crosshatch: {
    enabled: true,
    linePitchPx: 5,
    inkStrength: 0.72,
    paperWarmth: 0.32,
  },
};
```

## 43. Zero-GC 3D Spatial Force-Field, Vortex Tornado & Wind-Zone System (`ForceField3D`), Parameterized 1-VBO 2-Material Sky-Port & Airship Kit (`ProceduralAirshipPortRenderer3D`) & Zero-Extra-Pass CMYK Halftone Dot Screen (`v0.68.0`)

`@holtjs/stage` (`v0.68.0`) adds zero-GC 3D spatial force-fields (directional wind corridors, softened point attractors/repulsors, cylindrical vortex cyclones & thermal updraft columns), parameterized 1-VBO 2-material sky-port, airship gondola & mooring mast asset synthesis, and zero-extra-pass rotated CMYK (`15°/75°/0°/45°`) comic-book & monochrome newspaper halftone dot screens (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC 3D Spatial Force-Field, Vortex Tornado, Updraft & Directional Wind-Zone System (`ForceField3D`, `ForceFieldReceiver3D`, `Scene.sampleForceFields3D`, `evaluateForceFieldVector3D`, `evaluateSceneForceFields3D`)**:
   - Evaluates `'directional'` wind tunnels, singularity-free softened `'point'` gravity/repulsion wells (`softeningRadius`), cylindrical `'vortex'` cyclones (`axis × u_radial` tangential swirl + inward centripetal suction `radialPull` + vertical chimney `axialLift`), and `'updraft'` thermal columns with deterministic 3-axis harmonic gust turbulence and **`0` steady-state heap allocations**.
   - `ForceFieldReceiver3D` integrates active `scene.sampleForceFields3D(worldPoint)` accelerations onto sky-craft, weather probes, and floating props with optional inextensible mooring-mast tether constraints (`tetherAnchor`, `maxTetherLength`).
2. **Parameterized 1-VBO 2-Material 3D Sky-Port, Airship Gondola & Mooring Mast Kit (`createProceduralAirshipPortGeometry3D`, `computeAirshipPortFocalPointLocal3D`, `ProceduralAirshipPortRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) aerial dockyard props across 5 presets: `'zephyr-gondola'`, `'mooring-mast'`, `'wind-turbine-tower'`, `'aether-gasometer'`, and `'boarding-gangway'`.
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()` canonical bow mooring nose-cone, mast docking cup apex, turbine rotor hub, gasometer crown valve, and gangway boarding threshold coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass Rotated CMYK Comic-Book & Monochrome Newspaper Halftone Dot Screen (`Scene.postProcessing.halftone`, `evaluateHalftoneDotCoverage3D`, `evaluateHalftoneScreenCPU3D`)**:
   - Separates display `sRGB` via Grey-Component-Replacement (`GCR = 0.65`) onto classic rotated offset-lithography CMYK screen angles (`C = 15°`, `M = 75°`, `Y = 0°`, `K = 45°`, or `'monochrome'` `45°` newsprint) with area-proportional dot radii (`mix(0.5642, 0.71 + aa, cov^2) * sqrt(cov)`), packed losslessly as a 23-bit IEEE-754 integer into negative `extFrame.dofCfg.w` while preserving `dof.inFocusDeadband` (`0` extra UBO bytes, `0` extra render passes, 1:1 CPU 3D software fallback parity).

```ts
import {
  ForceField3D,
  ForceFieldReceiver3D,
  ProceduralAirshipPortRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material Lattice Iron Mooring Mast & tether a Zephyr Airship Gondola to its docking cup
const mast = scene.createRootEntity('MooringMast').addComponent(ProceduralAirshipPortRenderer3D).configure({
  preset: 'mooring-mast',
  height: 3.15,
  buildBvh: true,
});
const airshipEnt = scene.createRootEntity('ZephyrAirship');
airshipEnt.addComponent(ProceduralAirshipPortRenderer3D).configure({ preset: 'zephyr-gondola' });
airshipEnt.addComponent(ForceFieldReceiver3D).configure({
  tetherAnchor: mast.getFocalWorldPosition(),
  maxTetherLength: 2.0,
});

// 2. Add a cylindrical Vortex Cyclone & Directional Trade-Wind ForceField3D
scene.createRootEntity('Cyclone').addComponent(ForceField3D).configure({
  kind: 'vortex',
  strength: 11.5,
  radialPull: 4.5,
  axialLift: 3.8,
  outerRadius: 2.4,
});

// 3. Enable zero-extra-pass rotated CMYK (15° / 75° / 0° / 45°) comic-book halftone dot screen
scene.postProcessing = {
  toneMapping: 'agx',
  halftone: {
    enabled: true,
    mode: 'cmyk',
    dotPitchPx: 4,
    blend: 0.56,
  },
};
```

## 44. Zero-GC 3D Conveyor-Belt, Escalator, Turntable & Moving-Platform Carrier System (`SurfaceCarrier3D`), Parameterized 1-VBO 2-Material Clockwork Library & Grand Archive Kit (`ProceduralArchiveRenderer3D`) & Zero-Extra-Pass Cathedral Stained-Glass Mosaic (`v0.69.0`)

`@holtjs/stage` (`v0.69.0`) adds zero-GC 3D conveyor belts, inclined escalators, rotating turntables & frame-to-frame SO(3) moving platforms, parameterized 1-VBO 2-material clockwork library, scriptorium & grand archive asset synthesis, and zero-extra-pass cathedral stained-glass & Voronoi mosaic tesserae stylization (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC 3D Conveyor-Belt, Escalator, Turntable & Moving-Platform Surface Velocity Carrier System (`SurfaceCarrier3D`, `SurfaceRider3D`, `Scene.sampleSurfaceCarriers3D`, `evaluateSurfaceCarrierMotion3D`, `evaluateSceneSurfaceCarriers3D`)**:
   - Evaluates oriented `'conveyor'` belts & inclined escalators (with exact tilted deck-plane `Y` intersection and optional lateral self-centering guide rails `centeringStrength`), rotating `'turntable'` platters (`ω × r` tangential velocity, yaw angular transport `ω`, and optional spiral `radialSpeed`), and `'platform'` moving decks (differentiating frame-to-frame `Entity.transform.worldMatrix` linear velocity and SO(3) logarithmic angular velocity right before `Script.onLateUpdate`) with **`0` steady-state heap allocations**.
   - `SurfaceRider3D` couples crates, codices, and actors onto flat/inclined/spinning carriers in `onLateUpdate` with exponential friction traction, ramp surface snapping, and automatic turntable yaw rotation.
2. **Parameterized 1-VBO 2-Material 3D Clockwork Library, Scriptorium & Grand Archive Kit (`createProceduralArchiveGeometry3D`, `computeArchiveFocalPointLocal3D`, `ProceduralArchiveRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) scholarly & clockwork archive props across 5 presets: `'spiral-bookcase'`, `'lectern-codex'`, `'celestial-globe'`, `'printing-press'`, and `'chandelier-candelabra'`.
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()` canonical crown finial, open double-folio codex, celestial globe center, printing-press platen hub, and chandelier pendant coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass Cathedral Stained-Glass & Voronoi Mosaic Tesserae Stylization (`Scene.postProcessing.stainedGlass`, `evaluateVoronoiFacet3D`, `evaluateStainedGlassCPU3D`)**:
   - Evaluates bit-identical 32-bit unsigned integer cellular Voronoi shards (`u32` Murmur hash matching WGSL & TypeScript 1:1 with zero `sin()` GPU precision drift) and centers the 8-neighbor perpendicular Euclidean bisector pass on the winning cell (`dot(0.5 * (S1 + S2) - G, normalize(S2 - S1)) * cellSizePx`) for seam-free, constant-width soldered pewter lead cames, directional beveled glass rim catchlights, and jewel-toned shard refraction — packed losslessly as a 23-bit IEEE-754 integer into negative `extFrame.dofExtra.x` while preserving `dof.highlightGain` (`0` extra UBO bytes, `0` extra render passes, 1:1 CPU 3D software fallback parity).

```ts
import {
  ProceduralArchiveRenderer3D,
  SurfaceCarrier3D,
  SurfaceRider3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material Spiral Book Tower & Tilted 23.4° Celestial Globe
scene.createRootEntity('SpiralBookTower').addComponent(ProceduralArchiveRenderer3D).configure({
  preset: 'spiral-bookcase',
  height: 2.88,
  buildBvh: true,
});

// 2. Build an Inclined Escalator feeding a Rotating Brass Sorting Turntable
const turntable = scene.createRootEntity('SortingTurntable');
turntable.transform.setPosition(0, 0.5, 0);
turntable.addComponent(SurfaceCarrier3D).configure({
  kind: 'turntable',
  radius: 1.2,
  angularSpeed: -1.35,
  radialSpeed: 0.16,
});
parcelEntity.addComponent(SurfaceRider3D).configure({
  rideOffsetY: 0.12,
  traction: 18.0,
  inheritAngularVelocity: true,
});

// 3. Enable zero-extra-pass cathedral stained-glass & Voronoi mosaic tesserae
scene.postProcessing = {
  toneMapping: 'agx',
  stainedGlass: {
    enabled: true,
    cellSizePx: 8,
    leadWidthPx: 1.0,
    bevelStrength: 0.52,
    blend: 0.44,
  },
};
```

## 45. EEVEE-Style Zero-MRT 1-Bounce Diffuse Screen-Space Global Illumination (`Scene.postProcessing.ssgi`), Zero-GC 3D Hinged/Sliding Door, Shutter & Sensor Actuators (`SpatialActuator3D`, `SpatialTrigger3D`) & Parameterized 1-VBO 2-Material Nighttime Cutaway Apartment & Urban Block Kit (`ProceduralUrbanBlockRenderer3D`) (`v0.70.0`)

`@holtjs/stage` (`v0.70.0`) adds EEVEE-style zero-MRT 1-bounce diffuse Screen-Space Global Illumination (`SSGI`), zero-GC 3D interactive hinged/sliding door, security shutter, elevator & proximity sensor actuators, and parameterized 1-VBO 2-material nighttime cross-section apartment, fire-escape & neon urban block asset synthesis (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **EEVEE-Style Zero-MRT 1-Bounce Diffuse Screen-Space Global Illumination (`Scene.postProcessing.ssgi`, `SsgiOptions3D`, `evaluateScreenSpaceGiBounce3D`, `PbrRenderStats3D.ssgiActive`)**:
   - Evaluates Golden-Angle Vogel hemisphere diffuse indirect bounce inside the shared linear-HDR `fsSsr` pass (`ssrPassActive = ssrActive || ssgiActive`) *before* `DoF`, `Bloom`, and `AgX`/`Neutral`/`ACES` tone-mapping (`0` extra MRT buffers, `0` GPU bytes allocated when inactive), with Interleaved Gradient Noise (`IGN`) per-pixel spiral rotation (eliminating concentric disk rings around high-contrast neon emitters), soft Reinhard highlight shoulder compression (`(E * M) / (E + M)`), coplanar/behind-wall/sky rejection (`cosRecv > 0.04`, `tapD < 80.0`), and receiver chromaticity tint.
   - Packs `(ssrFresnelExp, ssgiIntensity, ssgiRadius, ssgiSteps, ssgiMaxBrightness, ssgiSaturation)` losslessly as a 23-bit IEEE-754 integer (`<= 8,388,609 <= 2^24`) into negative `extFrame.ssrExtra.x` (`ExtFrameUniforms = 4064 B <= 4096 B`, `0` bytes added) while preserving `ssr.fresnelExp` when `SSR` and `SSGI` execute together, plus matching 3D `zbuf` + `mat4Invert3D(vpMat)` world-reconstructed `SSGI` in CPU/Canvas2D 3D software fallback.
2. **Zero-GC 3D Hinged/Sliding Door, Security Shutter, Elevator & Proximity Sensor Actuator System (`SpatialActuator3D`, `SpatialTrigger3D`, `evaluateActuatorMotion3D`, `createActuatorMotionSample3D`)**:
   - Drives `'hinge' | 'slide' | 'dual'` doors, shutters, and lifts across `'spring' | 'smoothstep' | 'linear'` motion profiles with adaptive spring sub-stepping, off-center `hingePivotOffset` pin kinematics (`P_piv - R(q) * P_piv`), and **`0` cumulative rest-pose drift**.
   - `SpatialTrigger3D` monitors `watchEntities` inside `'sphere' | 'box'` proximity and pressure-plate volumes in `onUpdate` and automatically opens/closes `linkedActuators` with zero steady-state heap allocations.
3. **Parameterized 1-VBO 2-Material 3D Nighttime Cross-Section Apartment & Neon Urban Block Kit (`createProceduralUrbanBlockGeometry3D`, `computeUrbanBlockFocalPointLocal3D`, `ProceduralUrbanBlockRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) architectural structures across 5 presets: `'cutaway-apartment'`, `'fire-escape-stair'`, `'rooftop-hvac-watertank'`, `'neon-storefront'`, and `'streetlamp-kiosk'`.
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()` canonical ceiling luminaire, bulkhead lamp, water-tank roof finial, corner blade neon sign, and streetlamp cross-arm coordinates, optional flat-TypedArray SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh picking, and `Scene.setEntityOutline()`.

```ts
import {
  ProceduralUrbanBlockRenderer3D,
  SpatialActuator3D,
  SpatialTrigger3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 2-Story Cutaway Tactical Apartment & Neon Corner Storefront (1 VBO, 2 materials each)
scene.createRootEntity('CutawayApartment').addComponent(ProceduralUrbanBlockRenderer3D).configure({
  preset: 'cutaway-apartment',
  radius: 2.38,
  height: 3.48,
  buildBvh: true,
});

// 2. Attach an off-center hinged pivot door automatically opened by a SpatialTrigger3D sensor
const doorAct = doorEntity.addComponent(SpatialActuator3D).configure({
  kind: 'hinge',
  easeMode: 'spring',
  openAngleDeg: -96,
  hingePivotOffset: [0, 0, -0.32],
});
sensorEntity.addComponent(SpatialTrigger3D).configure({
  shape: 'sphere',
  radius: 1.15,
  watchEntities: [playerEntity],
  linkedActuators: [doorAct],
});

// 3. Enable EEVEE-style zero-MRT 1-bounce diffuse Screen-Space Global Illumination (SSGI)
scene.postProcessing = {
  toneMapping: 'agx',
  ssgi: {
    enabled: true,
    intensity: 1.55,
    radius: 3.5,
    steps: 28,
    maxBrightness: 4.5,
    saturation: 1.35,
  },
};
```

## 46. Zero-GC 3D Destructible Structural Support & Gravity-Cascade Collapse Graph (`StructuralSupportGraph3D`, `StructuralPiece3D`), Parameterized 1-VBO 2-Material 3D Pagoda, Torii & Courtyard Sanctuary Kit (`ProceduralPagodaRenderer3D`) & Zero-Extra-Pass Edo Ukiyo-e Woodblock / Sumi-e Print (`Scene.postProcessing.woodblock`) (`v0.71.0`)

`@holtjs/stage` (`v0.71.0`) adds zero-GC 3D structural statics & progressive gravity-cascade destruction, parameterized 1-VBO 2-material East Asian pagoda, torii & courtyard sanctuary asset synthesis, and zero-extra-pass Edo Ukiyo-e polychrome woodblock & Sumi-e ink-wash print stylization (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC 3D Destructible Structural Support & Gravity-Cascade Collapse Graph (`StructuralSupportGraph3D`, `StructuralPiece3D`, `evaluateStructuralLoadPropagation3D`, `createStructuralPropagationScratch3D`, `structuralFailureCodeToReason3D`)**:
   - Evaluates Bellman-Ford shortest-loss foundation stability propagation (`verticalLoss`, `horizontalLoss`, `minStability`, `maxMaterialStability`) AND acyclic `(stability, -hopDistance)` top-down dead-weight load routing across bidirectional or compression-only (`'a-to-b'`) joints with **zero steady-state heap allocations** (`StructuralPropagationScratch3D` typed-array reuse).
   - Captures all four architectural failure modes — direct impact (`'damaged'`), lost foundation path (`'disconnected'`), over-extended horizontal cantilevers (`'span-limit'`), and **compressive load-redistribution buckling (`'overloaded'`)** when fracturing one pillar routes excess superstructure dead-weight onto surviving partner columns (`supportedLoad > maxLoadCapacity`) — scheduling staggered domino collapse waves (`waveIndex * waveIntervalSec`), ballistic topple/floor-bounce kinematics, and **`0`-drift `resetStructure()`** restoration.
2. **Parameterized 1-VBO 2-Material 3D Pagoda, Torii & Courtyard Sanctuary Kit (`createProceduralPagodaGeometry3D`, `computePagodaFocalPointLocal3D`, `ProceduralPagodaRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) East Asian architectural landmarks across 5 presets: `'tiered-pagoda'` (3-tier hipped pagoda with upturned corner eave rafters & 9-ring `sorin` finial), `'torii-archway'` (`kasagi` upturned wing cap, `nuki` wedges & shrine plaque), `'bell-belfry'` (`irimoya` pavilion & profile-lofted bronze `bonshō` temple bell + `shumoku` ram), `'stone-lantern'` (hexagonal `tōrō` granite lantern & glowing `hibukuro` shoji light box), and `'koi-bridge'` (arched `taiko-bashi` moon bridge with vermilion handrails & `giboshi` finials).
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()`, optional flat-TypedArray 8-bin SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass Edo Ukiyo-e Woodblock & Sumi-e Ink-Wash Print Stylization (`Scene.postProcessing.woodblock`, `WoodblockOptions3D`, `evaluateWoodblockQuantize3D`, `evaluateWoodblockPrintCPU3D`, `PbrRenderStats3D.woodblockActive`)**:
   - Combines 4-tap luminance + chromatic *omohan* cherry-wood sumi key-block contour ink (`inkStrength`), `2..9` carved mineral-pigment tonal plates (`colorBlocks`) with adjustable Hiroshige *bokashi* hand-wiped gradation (`bokashi`), polychrome `'ukiyo-e'` (*Nishiki-e*) & monochrome `'sumi-e'` carbon ink-wash modes, and WGSL/TS bit-exact 32-bit `u32` *kōzo washi* mulberry long-fiber grain + *baren* dry-ink skip (`paperWarmth`, `paperGrain`).
   - Packs `(ssrRoughnessBlur, mode, colorBlocks, inkStrength, bokashi, paperWarmth, paperGrain, blend)` losslessly as a 23-bit IEEE-754 integer (`<= 8,388,609 <= 2^24`) into negative `extFrame.dofExtra.w` inside `fsToneMapSrgb` (`ExtFrameUniforms = 4064 B <= 4096 B`, `0` extra passes) while preserving `ssr.roughnessBlur` in bits `0..4`, plus 1:1 parity in CPU/Canvas2D 3D software fallback.

```ts
import {
  ProceduralPagodaRenderer3D,
  StructuralPiece3D,
  StructuralSupportGraph3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 3-Tier Sanctuary Pagoda & Arched Koi Moon Bridge (1 VBO, 2 materials each)
scene.createRootEntity('SanctuaryPagoda').addComponent(ProceduralPagodaRenderer3D).configure({
  preset: 'tiered-pagoda',
  radius: 1.50,
  height: 4.10,
  buildBvh: true,
});

// 2. Build a load-bearing scaffold with automatic bounds adjacency & overload cascade
const graph = towerRoot.addComponent(StructuralSupportGraph3D).configure({
  contactTolerance: 0.18,
  waveIntervalSec: 0.08,
  floorY: 0.0,
});
pillarLeftEntity.addComponent(StructuralPiece3D).configure({
  deadWeight: 1.0,
  maxLoadCapacity: 7.2,
  verticalLoss: 0.08,
});
// Fracturing pillarLeft re-routes superstructure weight onto partner pillars and triggers domino waves!
pillarLeftEntity.getComponent(StructuralPiece3D)!.destroySupport();

// 3. Enable zero-extra-pass Edo Ukiyo-e polychrome woodblock (or 'sumi-e' ink-wash) print
scene.postProcessing = {
  toneMapping: 'agx',
  woodblock: {
    enabled: true,
    mode: 'ukiyo-e',
    colorBlocks: 6,
    inkStrength: 0.86,
    bokashi: 0.30,
    paperWarmth: 0.46,
    paperGrain: 0.26,
    blend: 0.92,
  },
};
```

## 47. Zero-GC 3D Multi-Lane City Traffic-Signal & Treiber IDM Car-Following System (`TrafficNetwork3D`, `TrafficAgent3D`), Parameterized 1-VBO 2-Material 3D Metro Highway, Overpass & Transit Kit (`ProceduralTransitRenderer3D`) & Zero-Extra-Pass Tactical Night-Vision / FLIR Thermal / 3D World-Depth LiDAR Scanner (`Scene.postProcessing.tacticalVision`) (`v0.72.0`)

`@holtjs/stage` (`v0.72.0`) adds zero-GC 3D urban intersection signal & car-following simulation, parameterized 1-VBO 2-material metropolitan highway, overpass & subway infrastructure synthesis, and zero-extra-pass tactical Night-Vision, FLIR Thermal & 3D World-Depth LiDAR Scanner post-processing (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC 3D Multi-Lane City Traffic-Signal & Treiber IDM Car-Following Platoon System (`TrafficNetwork3D`, `TrafficAgent3D`, `evaluateIdmCarFollowing3D`, `evaluateTrafficSignalCycle3D`, `createTrafficSignalCycleSample3D`)**:
   - Solves Treiber's Intelligent Driver Model (`IDM`) longitudinal car-following acceleration `a * (1 - (v / v0)^4 - (s* / s)^2)` with desired dynamic headway `s* = s0 + max(0, v*T + v*(v - v_lead) / (2 * sqrt(a * b)))`, 6-stage synchronized 4-way intersection signal cycles (`NS-green -> NS-amber -> all-red-1 -> EW-green -> EW-amber -> all-red-2`), collision-free red/amber stop-line braking (`isBraking`, `isStoppedAtSignal`), longitudinal suspension dive/squat pitch, and multi-branch intersection turns (`nextLaneIds`, `routeSeed`) with zero steady-state heap allocations.
2. **Parameterized 1-VBO 2-Material 3D Metro Highway, Overpass & Transit Intersection Kit (`createProceduralTransitGeometry3D`, `computeTransitFocalPointLocal3D`, `ProceduralTransitRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) urban transit & road infrastructure across 5 presets: `'traffic-gantry'` (cantilevered highway sign & twin 3-aspect traffic-signal gantry), `'bus-shelter'` (cantilevered passenger waiting canopy, bench & illuminated route-map lightbox), `'toll-booth-barrier'` (crash island, attendant booth & pivoting `phaseDeg` barrier boom), `'overpass-pier'` (octagonal hammerhead viaduct pier, box-girder highway deck, Jersey barriers & clearance collar), and `'subway-entrance'` (descending tiled stairwell, glass-steel hood & illuminated metro portal totem).
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()`, optional flat-TypedArray 8-bin SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass Gen-3 P43 Night-Vision, FLIR Ironbow Thermal & 3D World-Depth LiDAR Rangefinder Scanner (`Scene.postProcessing.tacticalVision`, `TacticalVisionOptions3D`, `evaluateTacticalVisionCPU3D`, `PbrRenderStats3D.tacticalVisionActive`)**:
   - Evaluates three optical & rangefinder modes directly inside `fsToneMapSrgb`: `'nvg-green'` (Gen-3 P43 green phosphor image-intensifier gain curve, highlight core bloom, tube vignette & bit-exact 32-bit `u32` shot noise), `'thermal-flir'` (radiometric Ironbow indigo -> magenta -> crimson -> orange -> white-hot false-color LUT), and `'lidar-pulse'` (3D metric camera-distance iso-contour rings every `contourSpacingMeters` + expanding sonar/LiDAR rangefinder wave `pulseRadiusMeters` driven directly by linear 3D ray distance `distCam` preserved across `fsBlitCopy`, `fsSsr` & `fsDofBokeh` in `opaqueSceneTex.a`, ignoring `85.0m` sky pixels).
   - Packs `(mieG, mode, intensity, contourOrScanline, pulseRadius, blend)` losslessly as a 23-bit IEEE-754 integer into negative `extFrame.dofExtra.y` (`ExtFrameUniforms = 4064 B <= 4096 B`, `0` extra passes) while preserving `sky.mieG` in bits `0..6`, plus 1:1 parity in CPU/Canvas2D 3D software fallback.

```ts
import {
  ProceduralTransitRenderer3D,
  TrafficAgent3D,
  TrafficNetwork3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material Cantilevered Highway Traffic-Signal Gantry & Metro Entrance
scene.createRootEntity('GantryNS').addComponent(ProceduralTransitRenderer3D).configure({
  preset: 'traffic-gantry',
  radius: 2.15,
  height: 3.55,
  buildBvh: true,
});

// 2. Configure a 4-way synchronized traffic-signal & IDM vehicle platoon network
const network = cityRoot.addComponent(TrafficNetwork3D).configure({
  greenDurationSec: 5.5,
  amberDurationSec: 1.4,
  allRedClearanceSec: 0.6,
  lanes: [
    { id: 'ew_in', points: [[-16, 0, 1.75], [0, 0, 1.75]], signalGroup: 'EW', stopLineDistance: 10.8, nextLaneIds: ['ew_out'] },
    { id: 'ew_out', points: [[0, 0, 1.75], [16, 0, 1.75]], loop: false },
  ],
});
carEntity.addComponent(TrafficAgent3D).configure({
  laneId: 'ew_in',
  distanceOnLane: 3.0,
  desiredSpeed: 9.0,
  minJamGap: 1.4,
});

// 3. Enable zero-extra-pass 3D World-Depth LiDAR Scanner ('lidar-pulse' | 'nvg-green' | 'thermal-flir')
scene.postProcessing = {
  toneMapping: 'agx',
  tacticalVision: {
    enabled: true,
    mode: 'lidar-pulse',
    intensity: 1.85,
    contourSpacingMeters: 2.0,
    pulseRadiusMeters: 18.0,
    blend: 0.74,
  },
};
```

## 48. Zero-GC 3D Helbing Social-Force Sidewalk Crowd & Crosswalk Signal-Yielding Pedestrian Simulator (`PedestrianCrowd3D`, `PedestrianAgent3D`), Parameterized 1-VBO 2-Material 3D Civic Street & Rooftop Helipad Kit (`ProceduralCivicKitRenderer3D`) & Zero-Extra-Pass Convex Rain-On-Lens Droplet Refraction / Wiper Sweep (`Scene.postProcessing.rainLens`) (`v0.73.0`)

`@holtjs/stage` (`v0.73.0`) adds zero-GC 3D sidewalk & crosswalk pedestrian social-force crowd dynamics coupled directly to intersection traffic signals, parameterized 1-VBO 2-material urban street furniture & rooftop helipad synthesis, and zero-extra-pass convex Rain-On-Lens droplet refraction & windshield-wiper post-processing (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC 3D Helbing Social-Force Sidewalk Crowd & Crosswalk Signal-Yielding Pedestrian Simulator (`PedestrianCrowd3D`, `PedestrianAgent3D`, `evaluateSocialForceSteering3D`)**:
   - Solves Helbing & Molnár horizontal velocity relaxation `(v0 * e0 - v) / tau`, anisotropic field-of-view personal-space repulsion, predictive right-hand bi-directional lane-formation passing bias (so opposing crosswalk streams self-organize into non-colliding lanes), tangential skirting around static street-furniture obstacles & live `TrafficNetwork3D` vehicles, `"WALK / DON'T WALK"` curb wait-line yielding (`isWaitingAtCrosswalk`) + brisk mid-crosswalk clearance (`isClearingCrosswalk`), sidewalk curb lateral containment, and procedural walking stride bobbing/sway (`stridePhase`) with zero steady-state heap allocations.
2. **Parameterized 1-VBO 2-Material 3D Civic Street Furniture & Rooftop Helipad Kit (`createProceduralCivicKitGeometry3D`, `computeCivicFocalPointLocal3D`, `ProceduralCivicKitRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) urban street & rooftop landmarks across 5 presets: `'fire-hydrant-callbox'` (flanged octagonal fire hydrant + curbside emergency SOS callbox stanchion), `'newsstand-vending'` (pitched-canopy street-corner newsstand kiosk with 3 tiered magazine racks & side backlit beverage vending machine), `'police-barricade-lightbar'` (A-frame steel roadblock trestles, traffic cones & rotating `phaseDeg` dual-pod emergency strobe lightbar), `'phone-booth-kiosk'` (glazed smart-city telephone & info booth with 4-sided crown friezes & 5G spire), and `'rooftop-helipad-beacon'` (elevated octagonal flight deck, access stairs, glowing `'H'` touchdown emblem, 8 perimeter approach beacons & `phaseDeg`-oriented aviation windsock).
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()`, optional flat-TypedArray 8-bin SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass Convex Rain-On-Lens Droplet Refraction & Oscillating Windshield-Wiper Sweep (`Scene.postProcessing.rainLens`, `RainLensOptions3D`, `evaluateRainLensDroplet3D`, `evaluateRainLensCPU3D`, `PbrRenderStats3D.rainLensActive`)**:
   - Analytically refracts primary linear-HDR `uv` (`opaqueSceneTex` + `bloomTex`) inside `fsToneMapSrgb` with **zero extra texture fetches** through dual-layer gravity-sliding teardrop macro droplets, rivulet wake trails, fine condensed micro-beads, Fresnel meniscus borders, sky catchlight specular highlights, and an optional `C^0`-turnaround continuous oscillating windshield-wiper arm (`wiper: true`) that wipes a dry arc and re-accumulates droplets behind its wake.
   - Packs `(fogSunScatterExponent, intensity, refraction, dropletScale, speed, wiper, blend)` losslessly as a 23-bit IEEE-754 integer into negative `extFrame.dofExtra.z` (`ExtFrameUniforms = 4064 B <= 4096 B`, `0` extra passes) while preserving `fog.sunScatterExponent` in bits `0..4`, plus 1:1 bilinear parity in CPU/Canvas2D 3D software fallback.

```ts
import {
  PedestrianAgent3D,
  PedestrianCrowd3D,
  ProceduralCivicKitRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn a 1-VBO 2-material Rooftop Helipad Deck & Street-Corner Newsstand
scene.createRootEntity('HelipadNE').addComponent(ProceduralCivicKitRenderer3D).configure({
  preset: 'rooftop-helipad-beacon',
  radius: 2.35,
  phaseDeg: 28,
  buildBvh: true,
});

// 2. Phase-lock a zero-GC Helbing Social-Force Pedestrian Crowd to `TrafficNetwork3D`
const crowd = cityRoot.addComponent(PedestrianCrowd3D).configure({
  trafficNetwork: network,
  rightHandPassingBias: 1.75,
  walkways: [
    {
      id: 'west_xw_north',
      points: [[-4.25, 0.16, 8.0], [-4.25, 0.03, 3.3], [-4.25, 0.03, -3.3], [-4.25, 0.16, -8.0]],
      halfWidth: 0.92,
      loop: true,
      crosswalkGates: [{ curbWaitDistance: 4.5, clearDistance: 11.5, signalGroup: 'NS' }],
    },
  ],
});
walkerEntity.addComponent(PedestrianAgent3D).configure({
  walkwayId: 'west_xw_north',
  distanceOnWalkway: 3.2,
  desiredSpeed: 1.45,
});

// 3. Enable zero-extra-pass Convex Rain-On-Lens Droplet Refraction (or `wiper: true` Windshield Wiper)
scene.postProcessing = {
  toneMapping: 'agx',
  rainLens: {
    enabled: true,
    intensity: 0.56,
    refraction: 0.62,
    dropletScale: 1.0,
    speed: 0.9,
    wiper: false,
    blend: 1.0,
  },
};
```

## 49. Zero-GC 6-DOF 3D Helicopter & VTOL Rotorcraft Cyclic Flight, Cheeseman-Bennett Ground-Effect & Rooftop Helipad Auto-Land Controller (`HelicopterFlight3D`), Parameterized 1-VBO 2-Material 3D Urban Aviation & Emergency Service Fleet Kit (`ProceduralServiceCraftRenderer3D`) & Zero-Extra-Pass High-Velocity Radial Speed-Lines (`Scene.postProcessing.speedLines`) (`v0.74.0`)

`@holtjs/stage` (`v0.74.0`) adds zero-GC 6-DOF 3D helicopter & VTOL rotorcraft aerodynamics with Cheeseman-Bennett ground-effect cushion & precision rooftop helipad auto-landing, parameterized 1-VBO 2-material urban aviation & emergency service vehicle synthesis, and zero-extra-pass High-Velocity Radial Speed-Lines & Action Boost Streaks (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-GC 6-DOF 3D Helicopter & VTOL Rotorcraft Cyclic Flight, Cheeseman-Bennett Ground-Effect & Rooftop Helipad Auto-Land Controller (`HelicopterFlight3D`, `evaluateGroundEffectGain3D`, `createHelicopterFlightState3D`, `evaluateHelicopterFlightStep3D`)**:
   - Solves swashplate collective lift, cyclic forward/lateral disk tilt (`forwardTiltRad`, `rightBankRad`), tail-rotor pedal yaw rate (`yawRateRadPerSec`), aerodynamic linear drag, and the **Cheeseman-Bennett (`1955`) In-Ground-Effect (`IGE`) thrust cushion** `1 / (1 - (R / (4 * z))^2)` as the rotor disk approaches ground or an elevated rooftop helipad deck, composing gimbal-lock-free intrinsic `(Yaw -> local Pitch -> local Roll)` entity quaternions and automatically spinning optional `mainRotorEntity` (`+Y`) & `tailRotorEntity` (`+X`) child hierarchies with zero steady-state heap allocations.
   - Supports 4 seamless flight modes (`'manual' | 'hover' | 'patrol' | 'auto-land'`): direct pilot inputs (`setControls()`), waypoint aerial circuits (`mode: 'patrol'`), station-keeping (`hoverAt()`), and two-stage rooftop helipad touchdown (`landOnHelipad(helipadFocalWorldPos, yawRad)` holding safe horizontal approach clearance until inside `padCaptureRadius`, then flaring gently through the `IGE` cushion to zero-bounce `isLanded === true`).
2. **Parameterized 1-VBO 2-Material 3D Urban Aviation & Emergency Service Fleet Kit (`createProceduralServiceCraftGeometry3D`, `computeServiceCraftFocalPointLocal3D`, `ProceduralServiceCraftRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) urban aircraft & emergency/municipal vehicles across 5 presets: `'rescue-helicopter'` (streamlined cockpit cabin, twin tubular landing skids, tail boom + vertical fin, 4-blade `phaseDeg` main rotor & 4-blade tail rotor), `'patrol-cruiser'` (three-box pursuit sedan with front push-bumper, wheels & roof dual-pod strobe lightbar), `'ambulance-van'` (high-roof emergency medical box ambulance with cab visor beacons & rear rescue cross emblems), `'delivery-scooter'` (urban courier moped with handlebar headlight, floorboard & rear insulated cargo box), and `'broadcast-van'` (news satellite uplink truck with roof mast & aimed parabolic microwave dish).
   - Exposes `getFocalWorldPosition()` / `getFocalLocalPosition()`, optional flat-TypedArray 8-bin SAH `MeshBVH3D` (`buildBvh: true`), `Scene.raycast3D()` sub-mesh picking, and `Scene.setEntityOutline()`.
3. **Zero-Extra-Pass High-Velocity Radial Speed-Lines & Action Boost Streaks (`Scene.postProcessing.speedLines`, `SpeedLinesOptions3D`, `evaluateSpeedLinesPattern3D`, `evaluateSpeedLinesCPU3D`, `PbrRenderStats3D.speedLinesActive`)**:
   - Analytically composites aspect-corrected, dual-octave tapered angular rays & animated radial velocity streaks around a configurable `centerSafeRadius` hero focal window inside `fsToneMapSrgb` (`0` extra passes, `0` extra texture fetches) across `'light-streaks'` (`'ice-white' | 'nitro-cyan' | 'afterburner-amber' | 'crimson-boost'` additive boost energy) and `'ink-manga'` (high-contrast Japanese action-comic ink concentration wedges).
   - Packs `(contactSteps, mode, intensity, centerSafeRadius, density, speed, tintPreset)` losslessly as a 23-bit IEEE-754 integer into negative `extFrame.contactCfg.w` (`ExtFrameUniforms = 4064 B <= 4096 B`) while preserving `Scene.shadows.contactShadows.steps` (`4..32`) bit-exact in bits `0..4`, plus 1:1 parity in CPU/Canvas2D 3D software fallback.

```ts
import {
  HelicopterFlight3D,
  ProceduralCivicKitRenderer3D,
  ProceduralServiceCraftRenderer3D,
} from '@holtjs/stage/entity';

// 1. Spawn a Rooftop Helipad & query its exact world-space `'H'` touchdown focal point
const helipad = scene.createRootEntity('HelipadNE').addComponent(ProceduralCivicKitRenderer3D).configure({
  preset: 'rooftop-helipad-beacon',
  radius: 2.35,
  buildBvh: true,
});
helipad.entity.transform.setPosition(5.6, 1.88, -5.6);
const padTouchdownPos = helipad.getFocalWorldPosition();

// 2. Spawn a 1-VBO 2-material Rescue Helicopter & command autonomous IGE rooftop auto-landing
const chopper = scene.createRootEntity('RescueChopper');
chopper.transform.setPosition(-12, 8.5, 10);
chopper.addComponent(ProceduralServiceCraftRenderer3D).configure({
  preset: 'rescue-helicopter',
  scale: 1.0,
  buildBvh: true,
});
const flight = chopper.addComponent(HelicopterFlight3D).configure({
  rotorRadius: 2.1,
  skidClearance: 0.02,
});
flight.landOnHelipad(padTouchdownPos, Math.PI * 0.25);

// 3. Enable zero-extra-pass High-Velocity Radial Speed-Lines ('light-streaks' or 'ink-manga')
scene.postProcessing = {
  toneMapping: 'agx',
  speedLines: {
    enabled: true,
    mode: 'light-streaks',
    tintPreset: 'nitro-cyan',
    intensity: 0.62,
    centerSafeRadius: 0.42,
    density: 0.58,
    speed: 1.25,
  },
};
```

## 50. Zero-Copy 60/120Hz Swapchain Presentation (`Engine.renderToCanvas`), Zero-GC 3D Ackermann Drift & Predictive Lead-Intercept Vehicle Pursuit (`VehiclePursuit3D`), Parameterized 1-VBO 2-Material 3D Highway Roadside Plaza Kit (`ProceduralRoadsideKitRenderer3D`) & Zero-Extra-Pass Depth-Gated Mirage / Asphalt Heat-Haze (`Scene.postProcessing.heatHaze`) (`v0.75.0`)

`@holtjs/stage` (`v0.75.0`) adds zero-copy 60/120Hz `GPUCanvasContext` swapchain presentation + zero-allocation in-place procedural geometry updates, zero-GC 3D Ackermann bicycle-model vehicle pursuit & handbrake oversteer drift kinematics, parameterized 1-VBO 2-material highway roadside & commercial service plaza synthesis, and zero-extra-pass depth-gated Mirage / Asphalt / Jet-Exhaust `HeatHaze` refraction shimmer (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **Zero-Copy 60/120Hz Swapchain Presentation (`Engine.renderToCanvas`, `WebGpuPbrRendererHandle.renderToCanvas`) & Zero-Allocation In-Place Procedural Rebuilds**:
   - Configures any `<canvas>` or `GPUCanvasContext` dynamically and renders `fsToneMapSrgb` directly into native `'bgra8unorm'` GPU swapchains (`0` `copyTextureToBuffer` / `mapAsync` / `ImageData` / `putImageData` stalls per frame), while `Procedural*Renderer3D.rebuild()` reuses existing `Geometry3D` TypedArrays in-place via `geom.version++` (`queue.writeBuffer` with `0` per-frame `GPUBuffer` allocations).
2. **Zero-GC 3D Ackermann Bicycle-Model Vehicle Pursuit, Handbrake Oversteer Drift & Predictive Lead-Intercept Controller (`VehiclePursuit3D`, `createBicycleDriftState3D`, `evaluateBicycleDriftStep3D`, `evaluatePursuitInterceptSteering3D`)**:
   - Solves kinematic-dynamic bicycle steering (`wheelbase`), rear-axle handbrake lateral slip angle (`betaRad`, oversteer drift & counter-steer recovery), speed-dependent steering authority, aerodynamic & rolling drag, predictive moving-target lead interception (`targetPos + targetVel * tLead`), pit-maneuver lateral offset, and chassis suspension roll/pitch squat with zero steady-state heap allocations across `'evade-circuit' | 'pursuit-intercept' | 'patrol-cruise' | 'manual'` modes.
3. **Parameterized 1-VBO 2-Material 3D Highway Roadside & Commercial Service Plaza Kit (`createProceduralRoadsideKitGeometry3D`, `computeRoadsideFocalPointLocal3D`, `ProceduralRoadsideKitRenderer3D`)**:
   - Synthesizes deterministic, watertight outward-CCW (`computeSignedMeshVolume3D > 0`) 1-VBO 2-material (`[primaryMaterial, accentMaterial]`) commercial highway structures across 5 presets: `'gas-station-canopy'` (twin fuel-pump island, elevated fascia canopy & illuminated price totem), `'auto-repair-garage'` (service bay with articulated overhead roll-up door & hydraulic 2-post car lift), `'drive-thru-diner'` (retro roadside diner booth, cantilevered awning & rotating rooftop neon sign), `'billboard-gantry'` (steel truss highway sign gantry with dual catwalk floodlights), and `'car-wash-tunnel'` (drive-through portal arch with dual spinning vertical wash brushes via `phaseDeg`).
4. **Zero-Extra-Pass Depth-Gated Mirage / Asphalt / Jet-Exhaust Heat-Haze Shimmer (`Scene.postProcessing.heatHaze`, `HeatHazeOptions3D`, `evaluateHeatHazeOffset3D`, `evaluateHeatHazeCPU3D`, `PbrRenderStats3D.heatHazeActive`)**:
   - Evaluates rising dual-octave buoyant thermal convection turbulence inside `fsToneMapSrgb` (`0` extra render passes), gating UV refraction strictly against linear world ray distance (`opaqueResolveTex.a >= startDistance`) with occluder-rejection depth clamping so foreground hero vehicles stay razor-sharp while distant desert highways and hot tarmac shimmer realistically (packed losslessly into 23-bit negative `extFrame.godRayColor.w`, `ExtFrameUniforms = 4064 B <= 4096 B`, with 1:1 CPU/Canvas2D fallback parity).

```ts
import {
  ProceduralRoadsideKitRenderer3D,
  VehiclePursuit3D,
} from '@holtjs/stage/entity';

// 1. Spawn a Route-66 Gas Station Canopy & a Drifting Evader + Lead-Intercept Patrol Cruiser
const station = scene.createRootEntity('GasStation').addComponent(ProceduralRoadsideKitRenderer3D).configure({
  preset: 'gas-station-canopy',
  buildBvh: true,
});
station.entity.transform.setPosition(-8, 0, -6);

const racer = scene.createRootEntity('StreetRacer').addComponent(VehiclePursuit3D).configure({
  mode: 'evade-circuit',
  maxSpeed: 16.5,
  driftGripLoss: 0.62,
  waypoints: [[-10, 0, 8], [10, 0, 8], [12, 0, -8], [-10, 0, -8]],
});
const interceptor = scene.createRootEntity('Interceptor').addComponent(VehiclePursuit3D).configure({
  mode: 'pursuit-intercept',
  targetEntity: racer.entity,
  maxSpeed: 17.8,
  leadPredictionSec: 0.85,
});

// 2. Enable depth-gated Highway Asphalt Heat-Haze & present zero-copy to a WebGPU canvas
scene.postProcessing = {
  toneMapping: 'agx',
  heatHaze: { enabled: true, intensity: 0.58, startDistance: 12, fullDistance: 36, riseSpeed: 1.3 },
};
engine.renderToCanvas(canvas);
```

## 51. 1-VBO 17-Layer 2.5D Deformable Character Portrait Runtime (`PortraitRigRenderer25D`, `@holtjs/craft/portrait25d` Compatibility) & Zero-Extra-Pass Anime Cel-Shade Post-FX (`Scene.postProcessing.celShade`) (`v0.76.0`)

`@holtjs/stage` (`v0.76.0`) pairs directly with `@holtjs/craft@0.10.0` (`@holtjs/craft/portrait25d` & `npx @holtjs/craft rig-25d`) to bring Live2D-class 17-layer 2.5D talking character portraits and zero-extra-pass Anime Cel-Shading into any 3D WebGPU scene or 60fps headless video stage (`0` runtime dependencies, `0.0 kB` root `.` impact, `ExtFrameUniforms` strictly `4064 B <= 4096 B`):

1. **1-VBO 17-Layer (`9` Body + `8` Zoomed Head) Deformable 2.5D Portrait Runtime (`PortraitRigRenderer25D`, `createProceduralPortraitBundle25D`, `createPortraitCompositeGeometry25D`, `updatePortraitCompositeGeometry25D`, `stepPortraitPhysics25D`, `evaluateVisemeWeightsFromSpeech25D`)**:
   - Deforms all 17 depth-ordered character layers (`back_hair`, `cloak_back`, `arm_left`, `arm_right`, `neck`, `torso`, `outfit_front`, `collar_ribbon`, `shoulder_accessories`, `face_base`, `eye_sclera`, `iris_left`, `iris_right`, `eye_catchlight`, `mouth`, `eyebrows`, `front_hair`) in-place inside a single merged `Geometry3D` (`1` VBO/IBO, `1` GPU draw call per character, `0` per-frame `GPUBuffer` allocations via `geom.version++`).
   - Combines `C^1` cosine 3D cranial-dome & jaw perspective projection (`±32°` yaw, `±22°` pitch, `±18°` roll), sclera-clamped anti-convergence binocular gaze (`lookAtWorldPoint()`), automatic natural blink & chest breathing, 6-strand damped spring-pendulum hair/ribbon/cape secondary inertia, 21-vertex 5-vowel (`A/I/U/E/O`) lip-sync (`speakLine()` & `setAudioViseme()`), `'none' | 'y-axis' | 'spherical'` billboarding, 3D `Scene.raycast3D` / `setEntityOutline`, and deterministic bit-exact `resetRig()` for 60fps video presenters.
2. **Zero-Extra-Pass Anime Cel-Shade Luminance Banding, Depth Silhouette Ink & Directional Rim Highlights (`Scene.postProcessing.celShade`, `CelShadeOptions3D`, `evaluateCelShadeBand3D`, `evaluateCelShadeCPU3D`, `PbrRenderStats3D.celShadeActive`)**:
   - Evaluates smooth-stepped `2..6`-band anime luminance quantization, `opaqueResolveTex.a` linear-depth Sobel silhouette ink outlines, and upper-left directional rim highlights (`'warm-sun' | 'moon-cyan' | 'sakura-pink' | 'emerald-glow'`) inside `fsToneMapSrgb` (`0` extra passes), packed losslessly into 23-bit negative `extFrame.rectAreaCfg.y` (`ExtFrameUniforms = 4064 B <= 4096 B`) while preserving `godRays.skyThreshold` bit-exact, with 1:1 CPU/Canvas2D 3D fallback parity.

```ts
import { PortraitRigRenderer25D } from '@holtjs/stage/entity';

const presenter = scene.createRootEntity('Lyra');
presenter.transform.setPosition(0, 0.14, 0.32);
const rig = presenter.addComponent(PortraitRigRenderer25D).configure({
  name: 'Lyra',
  preset: 'scholar-mage', // or pass a `holt.portrait25d.v1` bundle from `npx @holtjs/craft rig-25d`
  width: 1.82,
  height: 1.82,
  billboard: 'y-axis',
});
rig.lookAtWorldPoint([0.65, 1.42, 3.6]);
rig.speakLine('Two API passes split 9 body + 8 zoomed head layers with zero cross-bleed!', 3.4);

scene.postProcessing = {
  toneMapping: 'agx',
  celShade: { enabled: true, bands: 4, softness: 0.22, rimIntensity: 0.55, rimTintPreset: 'sakura-pink', inkStrength: 0.72 },
};
```

## 52. Real-Time Browser Webcam → WebGPU Live2D Motion-Capture Studio (`WebcamMocapController25D`, `OneEuroFilter25D`, `solveArkitBlendshapesToLive2D25D`, `deserializeCraftPortraitBundle25D`) (`v0.78.0`)

`@holtjs/stage` (`v0.78.0`) upgrades `PortraitRigRenderer25D` with smooth anti-aliased `BLEND` compositing, `studioAperture` 49-vertex dual-zone mouth (`smileMorph`) + 80-vertex Painter's-Aperture independent left/right wink (`blinkLeft`, `blinkRight`) & gaze curtains, crown-locked 3D hair parallax, and a zero-GC real-time browser webcam → WebGPU Live2D motion-capture component (`0` runtime dependencies, works directly with MediaPipe `FaceLandmarker` 52 ARKit blendshapes + `4×4` `facialTransformationMatrixes`):

1. **Zero-GC Adaptive 1€ Filter (`OneEuroFilter25D`) & 52-Blendshape Solver (`solveArkitBlendshapesToLive2D25D`, `extractHeadEulerFromTransformMatrix25D`, `captureMocapNeutralCalibration25D`)**:
   - Eliminates webcam micro-jitter while keeping fast winks, head turns, and vowel transitions lag-free (`minCutoff`, `beta`), extracts selfie-mirrored head `yaw / pitch / roll` + chest lean from column-major `4×4` matrices, decouples mirrored left/right eye winks (`eyeBlinkLeft` / `eyeBlinkRight` + `eyeSquint*` smile-wink boost), maps 8 eye-look blendshapes to sclera-clamped binocular gaze, and solves `jawOpen / mouthFunnel / mouthPucker / mouthSmile* / mouthStretch*` into 5-vowel (`A/I/U/E/O`) + `smile` weights with 1-click neutral posture calibration (`calibrateNeutral()`).
2. **One-Call `@holtjs/craft` Bundle Hydration (`deserializeCraftPortraitBundle25D`) & `WebcamMocapController25D`**:
   - Hydrates `portrait25d.json` + `atlas.png` from `npx @holtjs/craft@0.11.0 rig-25d` directly into a live `PortraitBundle25D` and drives `PortraitRigRenderer25D` every frame (`applyTrackingFrame(frame, dt)`). See **[Live Example 49 →](/stage/examples/3d/49-webgpu-live2d-webcam-mocap.html)**.

```ts
import {
  PortraitRigRenderer25D,
  WebcamMocapController25D,
  deserializeCraftPortraitBundle25D,
} from '@holtjs/stage/entity';

const actor = scene.createRootEntity('Live2DAvatar');
const rig = actor.addComponent(PortraitRigRenderer25D).configure({
  preset: 'scholar-mage',
  studioAperture: true,
  alphaMode: 'BLEND', // smooth anti-aliased cutout edges on WebGPU
});
const mocap = actor.addComponent(WebcamMocapController25D).configure({
  targetRig: rig,
  mirror: true,
  minCutoff: 1.5,
  beta: 0.14,
});
// Each webcam frame from @mediapipe/tasks-vision FaceLandmarker:
// mocap.applyTrackingFrame({ categories: res.faceBlendshapes[0]?.categories, matrix: res.facialTransformationMatrixes?.[0]?.data }, dt);
```

## 53. 3D Action-Combat *Ma-ai* Spacing, LBS 90° Joint-Volume Preservation, 1-VBO Dojo Kit & 4,800 Chibi Facial Decals (`CombatSpacingAgent3D`, `JointVolumeCompensator3D`, `ProceduralDojoKitRenderer3D`, `FacialDecalComposer3D`) (`v0.79.0`)

`@holtjs/stage` (`v0.79.0`) adds zero-GC 3D action-combat *Ma-ai* spacing & simultaneous blade-clash resolution (`CombatSpacingAgent3D`, `evaluateCombatMaaiDecision3D`, `evaluateBladeClashOutcome3D` with `<1.38m` sheathed CQC fist mixup and order-independent simultaneous clash hit-stop), zero-drift `onLateUpdate` LBS 90° elbow/knee joint-volume preservation (`JointVolumeCompensator3D`), a 5-preset watertight outward-CCW 1-VBO 2-material martial-arts dojo & wooden Mook-Jong dummy kit (`ProceduralDojoKitRenderer3D` across `'wing-chun-dummy' | 'weapon-katana-rack' | 'tatami-ring-platform' | 'taiko-war-drum' | 'shoji-screen-wall'`), and a zero-mesh-rebuild `4,800`-combination (`10×8×10×6`) multi-layer UV chibi facial decal compositor (`FacialDecalComposer3D`, `composeChibiFaceTextureRgba3D`). See **[Live Milestone Example 50 →](/stage/examples/3d/50-dojo-maai-combat-joint-volume-chibi-faces.html)**.

## 54. Hardware `WebGL2` `1024×1024` 9-Tap PCF Directional Shadows, Principled PBR Parity & Spherical Studio Material-Capture (`createWebGl2PbrRenderer`, `PhysicalMaterial3D.matcap`, `MATCAP_PRESETS_3D`, `createProceduralMatcapTexture3D`) (`v0.80.0`–`v0.81.0`)

`@holtjs/stage` (`v0.80.0`–`v0.81.0`) makes `Engine.create()` (`@holtjs/stage/entity`) automatically negotiate **`WebGPU` → hardware `#version 300 es` `WebGL2` (`createWebGl2PbrRenderer`) → zero-black-screen `2D Software` (`renderScene3DFallbackRgba`)** (with ES2019 / Chrome 78+ bundle compatibility for mobile WebViews), and brings directional PCF shadow mapping, Principled PBR micro-surface shading, and Three.js `MeshMatcapMaterial`-parity spherical studio Material-Capture (`matcap`) to all 3 tiers:

1. **Tier-2 Hardware `WebGL2` `1024×1024` `DEPTH_COMPONENT24` 9-Tap PCF Shadow Maps & Principled PBR Parity (`createWebGl2PbrRenderer`)**:
   - Lazily allocates a `1024×1024` `DEPTH_COMPONENT24` light-space FBO when `scene.shadows.enabled !== false`, rendering static `Mesh3D`, hardware-instanced `InstancedMesh3D` (`gl.drawElementsInstanced`), `BatchedMesh3D`, `MASK` alpha-cutouts, and `48..64`-joint hardware-skinned `SkinnedMesh3D` casters with texel-snapped orthographic light bounds (`0.0` sub-texel shadow swimming) and slope-scaled normal bias, sampled via 9-tap `(3×3)` Percentage-Closer Filtering across both opaque/transparent meshes and the `gl_FragDepth` studio floor grid (`stats.shadowDraws`).
   - Evaluates zero-attribute-bloat screen-space `dFdx`/`dFdy` cotangent-frame `normalMap` perturbation (`perturbNormalCotangent`, keeping the existing 32-byte `pos3+norm3+uv2` VBO layout untouched), glTF `metallicRoughnessMap` (`G = roughness`, `B = metalness`), `aoMap`, dual-lobe `clearcoat` (`clearcoatRoughness`, `F0 = 0.04`), grazing Charlie velvet `sheen` (`sheenColor`, `sheenRoughness`), and `subsurface` wrap translucency (`subsurfaceColor`, `subsurfacePower`), accelerated by 6-plane camera frustum + 5-plane `Occluder3D` culling, Early-Z front-to-back opaque sorting, a zero-GC `GlDrawCmd` pool, and VAO/texture/`cullMode` state caching.
2. **Spherical Studio Material-Capture Shading Across WebGPU, WebGL2 & 2D Software (`PhysicalMaterial3D.matcap`, `matcapMix`, `MATCAP_PRESETS_3D`, `createProceduralMatcapTexture3D`, `evaluateMatcapUv3D`, `sampleMatcapTextureLinear3D`)**:
   - Projects perturbed world normals into camera view space `n_v = normalize((V * vec4(N_world, 0)).xyz)` and maps `uv = (0.5 + 0.492 * n_v.x, 0.5 - 0.492 * n_v.y)` directly into either a custom `TextureRgba8_3D` sphere capture or any of 6 zero-asset procedural presets (`'sculpt-terracotta' | 'polished-jade' | 'chrome-studio' | 'gilded-bronze' | 'porcelain-rim' | 'obsidian-velvet'`), blending seamlessly with dynamic PBR + shadows via `matcapMix` (`1.0` = pure light-free MatCap; `0..1` = hybrid studio MatCap + live PCF shadow ground contact). See **[Live Example 51 →](/stage/examples/3d/51-matcap-sculpt-gallery-webgl2-pcf-shadows.html)**.

```ts
import {
  Engine,
  MeshRenderer,
  PhysicalMaterial3D,
  bakeNormalMapFromHeight3D,
  createProceduralMatcapTexture3D,
} from '@holtjs/stage/entity';

const engine = await Engine.create({ width: 1280, height: 720 }); // WebGPU -> WebGL2 -> 2D Software
const jadeMatcap = createProceduralMatcapTexture3D({ preset: 'polished-jade', size: 128 });
const reliefNormal = bakeNormalMapFromHeight3D(64, 64, heightField, 2.4);

const statue = engine.activeScene.createRootEntity('JadeSculpture');
const mr = statue.addComponent(MeshRenderer);
mr.material = new PhysicalMaterial3D({
  color: 0xffffff,
  matcap: jadeMatcap,
  matcapMix: 0.92, // 92% zero-light MatCap + 8% live directional PCF shadow grounding
  normalMap: reliefNormal,
  normalScale: 1.1,
});
```

## 55. Hardware `WebGL2` Two-Pass Screen-Grab Mipmapped Snell Glass Refraction, Cauchy RGB Dispersion (`KHR_materials_dispersion`) & 3-Tier `MToon` Stylized Ramp Shading + Single-Pass Ink Outlines (`v0.82.0`)

`@holtjs/stage` (`v0.82.0`) brings physical two-pass refractive & dispersive optical glass to Tier-2 hardware `WebGL2` (`createWebGl2PbrRenderer`), while adding Three.js `MeshToonMaterial` / VRM `MToon`-parity per-material stylized ramp shading and single-pass inverted-hull comic ink outlines across all 3 tiers (`WebGPU`, `WebGL2`, `2D Software`) so anime/stylized characters and realistic refractive crystal glass coexist naturally inside the same 3D scene:

1. **Tier-2 Hardware `WebGL2` Two-Pass `opaqueGrabTex` Mipmapped Snell Glass Refraction, Beer-Lambert Absorption & Cauchy RGB Chromatic Dispersion (`PhysicalMaterial3D.dispersion`, `KHR_materials_dispersion`)**:
   - Partitions opaque/masked draws into Pass 1 and `transmission > 0.05` transmissive glass draws into Pass 2 (`stats.transmissiveDraws`), lazily snapshotting the Pass 1 framebuffer via `gl.copyTexSubImage2D` + `gl.generateMipmap` and sampling `textureLod(u_grabMap, refrUv, roughness * maxMip)` for frosted rough-glass blur, Beer-Lambert optical volume absorption (`attenuationColor`, `attenuationDistance`, `thickness`), Cauchy 3-wavelength RGB chromatic dispersion (`dispersion`, also round-tripped losslessly in glTF 2.0 `.glb` via `KHR_materials_dispersion`), 4-mode `Scene.fog` (`'linear' | 'exp' | 'exp2' | 'height-exp'`), and Airy thin-film `iridescence` — all within mobile `256`-vertex / `224`-fragment uniform vector budgets.
2. **Per-Material `MToon` Stylized Ramp Shading & Zero-Duplicate-VBO Single-Pass Inverted-Hull Silhouette Ink Outlines (`PhysicalMaterial3D.toon`, `toonGradientMap`, `outlineWidth`, `outlineColor`, `TOON_RAMP_PRESETS_3D`, `createProceduralToonRampTexture3D`, `evaluateToonShading3D`)**:
   - Evaluates quantized or 1D-ramp cel terminators, artist-tinted shadow bands (`toonShadowColor`), view-angle Fresnel catchlights (`toonRimColor`, `toonRimIntensity`, `toonRimPower`), and crisp anime specular dots (`toonSpecularSize`) across `WebGPU` (`0` bytes added to `256 B` `MeshUniforms`), `WebGL2`, and `2D Software`, paired with 6 procedural 1D ramp presets (`'cel-2band' | 'anime-skin-warm' | 'ghibli-soft-3band' | 'comic-ink-4band' | 'pastel-peach' | 'cyber-neon-cel'`).
   - Renders single-pass front-culled (`cullMode: 'front'` / `gl.FRONT`) normal-extruded comic ink silhouettes (`outlineWidth`, `outlineColor`, `stats.outlineDraws`) with `0` duplicate VBOs across static `Mesh3D`, hardware-instanced `InstancedMesh3D`, `BatchedMesh3D`, `InstancedCrowdRenderer3D`, and GPU-skinned `SkinnedMesh3D`. See **[Live Example 52 →](/stage/examples/3d/52-mtoon-outlines-webgl2-refractive-glass.html)**.

## 56. Hardware `WebGL2` Mipmapped `.hdr` Equirectangular IBL, L2 9-Band Spherical Harmonics GI, Exact `SpotLight3D` Penumbra Cones & 3-Tier Jimenez IGN Anti-Banding Dithering (`v0.83.0`)

`@holtjs/stage` (`v0.83.0`) completes full lighting and global-illumination parity on Tier-2 hardware `WebGL2` (`createWebGl2PbrRenderer`, `#version 300 es`) while eliminating 8-bit sky and fog Mach-band stripes across all 3 tiers:

1. **Tier-2 Hardware `WebGL2` Mipmapped Equirectangular `Scene.environmentMap` (`HdrImage3D` & `Texture2DData`) GGX IBL & L2 `ambientSh` Diffuse GI**:
   - Uploads `HdrImage3D` (`[0..16]` `sqrt`-compressed into mobile-universal trilinear `RGBA8` `gl.generateMipmap` on texture unit `8` without requiring `OES_texture_float_linear`) or sRGB `Texture2DData` once per `(hdrRef, width, height)` / `(texData, version)` and evaluates roughness-dependent `textureLod(u_envMap, equirectUv, roughness * maxMip)` GGX specular + `clearcoat` reflections, `environmentRotation`, `environmentIntensity`, optional blurred equirectangular HDR skybox (`environmentBackground`, `environmentBackgroundBlur`), and L2 9-band Spherical Harmonics diffuse irradiance (`Scene.ambientSh`, `ambientShIntensity`) within `88 <= 224` mobile fragment uniform vectors and `9 <= 16` texture units.
2. **Exact glTF `KHR_lights_punctual` `SpotLight3D` Inner/Outer Penumbra Cones in `WebGL2`**:
   - Packs each punctual light's normalized cone axis, `1 / max(1e-4, cosInner - cosOuter)` inverse angular span, and `cosOuter` cutoff (`-2.0` sentinel for `PointLight3D`) into a single `vec4` (`u_ptLightSpotCone[12]`), matching WebGPU `SpotLight3D` quadratic angular penumbra attenuation 1:1.
3. **3-Tier Jimenez Interleaved Gradient Noise (`IGN`) Triangular-PDF 8-Bit Anti-Banding Dithering (`evaluateIgnTriangularDither3D`)**:
   - Applies zero-mean `[-1/255, +1/255]` triangular-PDF blue-noise-like screen-space dithering prior to 8-bit quantization across `WebGPU` (`fsToneMapSrgb`), `WebGL2` (`WEBGL2_SKY_FLOOR_FS_3D` & `WEBGL2_PBR_MESH_FS_3D`), and `2D Software` (`renderScene3DFallbackRgba`), eliminating dusk sky and height-fog scanline stripes with `0` extra render passes. See **[Live Example 53 →](/stage/examples/3d/53-lantern-courtyard-webgl2-ibl-spotlights.html)**.

## 57. Hardware `WebGL2` Zero-Vertex-Uniform `RGBA32F` `texelFetch` GPU Crowd Skinning, Analytic `RectAreaLight` & `TubeLight`, 3-Axis `Triplanar` PBR & Linear-HDR Anamorphic `Bloom` (`v0.84.0`)

`@holtjs/stage` (`v0.84.0`) brings GPU-driven skeletal crowd animation, studio area lighting, zero-stretch Triplanar & anisotropic materials, and linear-HDR cinema bloom to Tier-2 hardware `WebGL2` (`createWebGl2PbrRenderer`, `#version 300 es`) under strict mobile uniform and sampler budgets:

1. **Zero-Vertex-Uniform `RGBA32F` `texelFetch` `InstancedCrowdRenderer3D` (`bakeSkinnedCrowd3D`) & Zero-Reupload `instanceVersion` Caching**:
   - Uploads `BakedSkinnedCrowd3D.paletteFloats` into a core WebGL 2.0 / OpenGL ES 3.0 `gl.RGBA32F` `gl.NEAREST` 2D bone-matrix palette texture (`u_crowdPaletteMap` on texture unit `9`, `0` extensions required and `0` `MAX_VERTEX_UNIFORM_VECTORS` consumed!), evaluating sub-frame matrix interpolation, per-instance `(clipIndex, phase01)` decoding, `hideAgent()` (`a_instColor.w <= 0.001`) culling, `1024×1024` directional PCF shadow casting, and single-pass `gl.FRONT` MToon comic ink outlines in `1` `gl.drawElementsInstanced` call (`stats.crowdBatches`), while `mesh.instanceVersion` caching keeps `stats.instanceBufferUploads === 0` on static/warm frames.
2. **Analytic Studio `RectAreaLight` & 360° Capsule `TubeLight`, 3-Axis `Triplanar` UDN Normals (`createTriplanarMaterial3D`) & Anisotropic GGX**:
   - Frustum-culls and power-ranks active `RectAreaLight` (1/2-sided softboxes) and `TubeLight` (capsule light bars) emitters into the top `6` slots (`u_areaLightPosRange[6]` .. `u_areaLightColors[6]`, `stats.totalRectAreaLights` & `activeRectAreaLights`) within `116 <= 224` mobile fragment uniform vectors and `10 <= 16` texture units, paired with `(YZ, XZ, XY)` Triplanar projection + `+Y` `topColor` moss/snow ledge blending and Burley `distAnisoGGXGl2` brushed-metal highlights.
3. **Lazy Linear-HDR Offscreen Scene FBO (`RGBA16F` + Automatic `RGBA8` `sqrt`-HDR Fallback), Half-Res Soft-Knee Anamorphic `Scene.bloom` & Cinema Composite**:
   - Probes `EXT_color_buffer_float` + `OES_texture_float_linear` FBO completeness once (`RGBA16F` linear float HDR with automatic `[0..16]` `sqrt`-encoded `RGBA8` HDR fallback), preserves double-tonemap-free 2-pass refractive glass (`hdrGrabBlitProg` + `gl.generateMipmap`), and executes a half-res 13-tap Karis soft-knee prefilter + 9-tap separable Panavision `anamorphic` tinted Gaussian blur + `ChromaticAberration` / `AgX` / `Vignette` / `FilmGrain` / `IGN` dithering composite (`stats.bloomActive`, `anamorphicBloomActive`). See **[Live Example 54 →](/stage/examples/3d/54-lantern-festival-webgl2-crowd-bloom-arealights.html)**.

## 58. Hardware `WebGL2` Zero-CPU `RGBA32F` GPU Vertex-Pulling `BatchedMesh3D`, 16-Target GPU `MorphTarget3D` BlendShapes & Open-World Environment Parity (`v0.85.0`)

`@holtjs/stage` (`v0.85.0`) completes zero-CPU heterogeneous multi-geometry batching, GPU BlendShape deformation, and open-world terrain/foliage/weather parity on Tier-2 hardware `WebGL2` (`createWebGl2PbrRenderer`, `#version 300 es`):

1. **Zero-CPU Single-Draw `RGBA32F` GPU Vertex-Pulling `BatchedMesh3D` / `BatchedMeshRenderer3D` (`u_isSkinned == 3`)**:
   - Eliminates the per-frame JavaScript CPU triangle-transform loop and per-frame `gl.bufferData` VBO re-upload by caching `BatchedMesh3D._poolVertFloats` (`geometryVersion`) in a `256`-wide `gl.RGBA32F` 2D vertex pool texture (unit `9`), `_instanceFloats` (`instanceVersion`) in a `256`-wide `gl.RGBA32F` instance transform/color/visibility texture (`u_auxDataMap` on unit `10`), and unpacked `(instId, poolVid)` pairs (`indexVersion`) in a cached 1-attribute VBO (`a_uv`), drawing heterogeneous multi-geometry props in `1` `gl.drawArrays` call with `0` CPU per-frame vertex loops, `0` uploads on static frames, restored texture `UV`s & per-instance `RGB` colors, `setVisibleAt(id, false)` culling, `1024×1024` directional PCF shadows, and single-pass `gl.FRONT` MToon ink outlines (`stats.batchedMeshBatches`).
2. **16-Target `RGBA32F` Hardware GPU `MorphTarget3D` / glTF BlendShape Deformation (`stats.gpuMorphedMeshes`)**:
   - Uploads up to `16` `MorphTarget3D` position & normal deltas (`resolveMorphNormalDeltas3D`) once per `geometry.version` into `u_auxDataMap` (unit `10`, `u_morphWeights[4]`, `u_morphMeta`) and evaluates Morph-before-Skin 100% on GPU via `gl_VertexID` (`evalMorphDeltasGl2`) across both `SkinnedMeshRenderer` (`hasCpuDeformedCache === false`) and static `MeshRenderer` (`hasCpuMorphedCache === false`) in main PBR, `1024×1024` PCF shadows, and single-pass MToon outlines.
3. **4-Biome Splat-Blended `TerrainRenderer3D`, GPU Wind & Entity-Trampled `FoliageRenderer3D` & Zero-CPU Toroidal 3D `WeatherRenderer3D`**:
   - Evaluates seam-free `textureLod(u_albedoMap, atlasUv, 0.0)` `2×2` `[0.04..0.46]` quadrant-inset Sand/Grass/Rock/Snow terrain detail splatting + live painted RGBA8 `splatMap` (`paintSplatCircle`) + wet-sand shoreline specular gloss (`u_specialMode == 1`), dual-sine wind gusts + radial 3D `trampleTarget` grass parting across main PBR & PCF shadow passes (`u_specialMode == 4`), and toroidal 3D rain streaks, tumbling 6-petal snowflakes & ground splash rings (`weatherProg`). See **[Live Example 55 →](/stage/examples/3d/55-alpine-village-webgl2-terrain-batched-morph-weather.html)**.

## 59. Hardware `WebGL2` Core ES 3.0 Sampleable `DEPTH_COMPONENT24` Depth Post-FX (`GTAO`, `ContactShadows`, `GodRays`, `SSR`, `DoF`) & 4-Wave Gerstner `WaterRenderer3D` (`v0.86.0`)

`@holtjs/stage` (`v0.86.0`) upgrades Tier-2 hardware `WebGL2` (`createWebGl2PbrRenderer`, `#version 300 es`) with a sampleable core OpenGL ES 3.0 `DEPTH_COMPONENT24` scene depth attachment (`sceneHdrDepthTex`) — requiring **`0` WebGL extensions, `0` extra geometry passes, `0` G-buffer MRTs, and `0` uniform/texture pressure on `meshProg`**:

1. **Half-Resolution `GTAO` / `SSAO`, Screen-Space `ContactShadows` & Crepuscular Volumetric Sun `GodRays` (`aoRaysProg`)**:
   - Evaluates 3-slice bidirectional horizon-integrated `GTAO` (`Scene.postProcessing.ssao` `mode: 'gtao'`) or 12-tap Golden-Angle Vogel `SSAO` (`mode: 'ssao'`), short-range ray-marched screen-space `ContactShadows` (`Scene.shadows.contactShadows`), and `computeSunScreenProjection3D`-projected radial crepuscular `GodRays` (`Scene.postProcessing.godRays`, with behind-camera auto-culling) in a single half-resolution pass (`aoRaysFbo`), upsampled via a 5-tap depth-aware bilateral filter with **Jimenez 2016 analytical multi-bounce albedo color-bleeding** (`stats.ssaoActive`, `gtaoActive`, `multiBounceAoActive`, `contactShadowsActive`, `godRaysActive`).
2. **Linear-HDR Screen-Space Reflections (`SSR`) & Physical Thin-Lens Vogel-Disk Bokeh Depth-of-Field (`DoF`) (`postCompositeProg`)**:
   - Reconstructs 3D world positions and 5-tap min-difference normals directly from `sceneHdrDepthTex` to march quadratic + 3-step binary-refined `SSR` (`Scene.postProcessing.ssr`, honoring `maxSurfaceY`, Schlick `fresnelExponent`, `thickness`, and `roughnessBlur`) and 16-tap Golden-Angle Vogel-disk Bokeh `DoF` (`Scene.postProcessing.dof`) with foreground bleed protection and specular `highlightGain` (`stats.ssrActive`, `dofActive`).
3. **4-Wave Trochoidal Gerstner `WaterRenderer3D` (`waterProg`) with Feedback-Free `gl.blitFramebuffer` Seabed Depth**:
   - Snapshots `sceneHdrFbo` seabed color (`opaqueGrabTex`) and `DEPTH_COMPONENT24` (`opaqueDepthGrabFbo` / `opaqueDepthGrabTex` via core WebGL2 `gl.blitFramebuffer(..., gl.DEPTH_BUFFER_BIT, gl.NEAREST)`) prior to transparent water draws (`0` FBO feedback-loop hazards!), evaluating 4-octave Trochoidal Gerstner vertex waves (1:1 synchronized with `WaterRenderer3D.sampleWave` & `BuoyancyRig3D`), depth-guarded underwater seabed refraction, Beer-Lambert shallow-turquoise-to-deep-sapphire absorption, back-lit wave-crest turquoise SSS, 5-tap PCF directional water shadows, Fresnel sky/HDRI reflections + GGX solar glitter, `0..8.5 cm` physical contact meniscus + animated shoreline/piling/hull surf foam rings, and `0..3.5 cm` shoreline feathering. See **[Live Example 56 →](/stage/examples/3d/56-coastal-harbor-webgl2-gerstner-water-gtao-ssr-godrays.html)**.

## 60. Hardware `WebGL2` Dual-Cascade CSM (`cascades: 2`), Native `sampler3D` 3D Color-Grading `LUT` + `SplitToning` + `CAS` `Sharpen` + `FXAA`, & Custom `#version 300 es` `ShaderMaterial3D` (`v0.87.0`)

`@holtjs/stage` (`v0.87.0`) closes three major remaining WebGPU ↔ Tier-2 hardware `WebGL2` (`createWebGl2PbrRenderer`, `#version 300 es`) parity gaps while keeping `0.0 kB` root `.` impact and fitting within strict mobile `256`-vertex / `224`-fragment uniform vector budgets:

1. **Dual-Cascade Directional Shadow Maps (`Scene.shadows.cascades = 2`)**:
   - Lazily allocates a second `1024×1024` `gl.DEPTH_COMPONENT24` far shadow cascade (`shadowFarFbo` + `shadowFarDepthTex` on texture unit `11`) texel-snapped at `frustumSize * Math.max(1.5, cascadeSplitRatio ?? 4.0)` alongside the near cascade (`shadowFbo` + `shadowDepthTex` on unit `6`), performs independent per-cascade frustum culling across `Mesh3D`, `SkinnedMesh3D`, `InstancedMesh3D`, and `BatchedMesh3D`, and evaluates smooth `[0.01..0.08]` border cross-fade across `WEBGL2_PBR_MESH_FS_3D`, `WEBGL2_SKY_FLOOR_FS_3D`, and `WEBGL2_WATER_FS_3D` (`stats.shadowCascades = 2`).
2. **Native Core ES 3.0 `sampler3D` (`gl.TEXTURE_3D`) Trilinear 3D Color-Grading `.cube` / Cinema `LUT`, `SplitToning`, 5-Tap `CAS` `Sharpen` & Luma `FXAA 3.11` (`0` extra passes)**:
   - Uploads `CinemaLutPreset3D` (`'teal-orange'`, `'kodak-2383'`, `'bleach-bypass'`, `'cyber-neon'`, `'warm-vintage'`, `'identity'`) and `parseCubeLut3D` `.cube` 3D LUTs (`domainMin`/`domainMax`, live `lut.version` hot-reload, `gc()` reclamation) into `gl.TEXTURE_3D` (`RGBA8`, `LINEAR`, `CLAMP_TO_EDGE` on `S/T/R`, unit `4` with `precision highp sampler3D;`) and evaluates trilinear 3D LUT grading, `SplitToning`, DoF-gated 5-tap headroom-clamped `CAS` `Sharpen`, and luma-edge `FXAA 3.11` inside `WEBGL2_POST_COMPOSITE_FS_3D` (`stats.lutActive`, `splitToningActive`, `sharpenActive`, `fxaaActive`).
3. **Dual-Backend Custom `#version 300 es` `ShaderMaterial3D` (`vertexGlsl` / `fragmentGlsl`) & Built-In `FatLineRenderer3D`, `LensFlare3D`, `VolumetricSpotCone3D` Parity**:
   - Compiles and caches user GLSL ES 3.00 shaders (`customProgCache` with automatic `#version 300 es` preamble, `u_params[9]`, `u_tex0..u_tex4`, `u_grabDepthTex`, `stageEncodeHdrGl2`, `'premultiplied'` blend, and hardware `InstancedMesh3D` `a_instCol0..3` support) alongside dedicated WebGL2 programs for screen-px/world-meter dashed capsule-SDF `FatLineRenderer3D` (`fatLineProg`), 12-ray anamorphic `LensFlare3D` (`lensFlareProg` with `depthTest: false` restore), and `opaqueDepthGrabTex`-feathered Fresnel Tyndall `VolumetricSpotCone3D` (`volConeProg`). See **[Live Example 57 →](/stage/examples/3d/57-observatory-summit-webgl2-csm-lut-volumetrics-fatlines.html)**.

## 61. Head-to-Head Engine Matrix: `@holtjs/stage` (`v0.87.0`) vs. Three.js vs. Galacean / Oasis Engine (`v1.6.14`)

`@holtjs/stage` combines Galacean-style unified `Entity-Component-Script` ergonomics (`O(1)` `DisorderedArray` component pools) with Three.js-grade procedural geometry, zero-copy 60/120Hz `GPUCanvasContext` swapchain presentation (`Engine.renderToCanvas`), zero-GC browser webcam / 52-blendshape → WebGPU Live2D motion-capture (`WebcamMocapController25D`, `OneEuroFilter25D`, `solveArkitBlendshapesToLive2D25D`, `deserializeCraftPortraitBundle25D`), zero-GC `RailConsist3D` / `ProceduralRailwayKitRenderer3D` / `wetSurface` rain-ripples, 1-VBO 17-layer 2.5D deformable character portrait auto-rig & 5-vowel lip-sync (`PortraitRigRenderer25D`, `createProceduralPortraitBundle25D`, `updatePortraitCompositeGeometry25D`, `evaluateVisemeWeightsFromSpeech25D`), zero-extra-pass Anime Cel-Shade luminance banding, depth silhouette ink & directional rim highlights (`Scene.postProcessing.celShade`, `evaluateCelShadeBand3D`, `evaluateCelShadeCPU3D`), zero-GC 3D Ackermann bicycle-model vehicle pursuit, handbrake oversteer drift & predictive lead-intercept controllers (`VehiclePursuit3D`, `createBicycleDriftState3D`, `evaluateBicycleDriftStep3D`, `evaluatePursuitInterceptSteering3D`), parameterized 1-VBO 2-material highway roadside & commercial service plaza synthesis (`ProceduralRoadsideKitRenderer3D`, `createProceduralRoadsideKitGeometry3D`, `computeRoadsideFocalPointLocal3D`), zero-extra-pass depth-gated Mirage / Asphalt / Jet-Exhaust `HeatHaze` shimmer (`Scene.postProcessing.heatHaze`, `evaluateHeatHazeOffset3D`, `evaluateHeatHazeCPU3D`), zero-GC 6-DOF 3D helicopter & VTOL rotorcraft cyclic flight, Cheeseman-Bennett ground-effect (`IGE`) & rooftop helipad auto-land controllers (`HelicopterFlight3D`, `evaluateGroundEffectGain3D`, `createHelicopterFlightState3D`, `evaluateHelicopterFlightStep3D`), parameterized 1-VBO 2-material urban aviation & emergency service fleet synthesis (`ProceduralServiceCraftRenderer3D`, `createProceduralServiceCraftGeometry3D`, `computeServiceCraftFocalPointLocal3D`), zero-extra-pass High-Velocity Radial Speed-Lines & Action Boost Streaks (`Scene.postProcessing.speedLines`, `evaluateSpeedLinesPattern3D`, `evaluateSpeedLinesCPU3D`), zero-GC 3D Helbing & Molnár social-force sidewalk crowd & crosswalk signal-yielding pedestrian simulators (`PedestrianCrowd3D`, `PedestrianAgent3D`, `evaluateSocialForceSteering3D`), parameterized 1-VBO 2-material civic street furniture & rooftop helipad asset synthesis (`ProceduralCivicKitRenderer3D`, `createProceduralCivicKitGeometry3D`, `computeCivicFocalPointLocal3D`), zero-extra-pass convex Rain-On-Lens droplet refraction, sliding rivulets & oscillating windshield-wiper wake clearing (`Scene.postProcessing.rainLens`, `evaluateRainLensDroplet3D`, `evaluateRainLensCPU3D`), zero-GC 3D multi-lane city traffic-signal & Treiber IDM car-following vehicle platoon controllers (`TrafficNetwork3D`, `TrafficAgent3D`, `evaluateIdmCarFollowing3D`, `evaluateTrafficSignalCycle3D`), parameterized 1-VBO 2-material metro highway, overpass & transit intersection asset synthesis (`ProceduralTransitRenderer3D`, `createProceduralTransitGeometry3D`, `computeTransitFocalPointLocal3D`), zero-extra-pass Gen-3 P43 Night-Vision, FLIR Ironbow Thermal & 3D World-Depth LiDAR Rangefinder Scanner (`Scene.postProcessing.tacticalVision`, `evaluateTacticalVisionCPU3D`), zero-GC 3D destructible structural support & gravity-cascade collapse graphs (`StructuralSupportGraph3D`, `StructuralPiece3D`, `evaluateStructuralLoadPropagation3D`), parameterized 1-VBO 2-material East Asian pagoda, torii & courtyard sanctuary asset synthesis (`ProceduralPagodaRenderer3D`, `createProceduralPagodaGeometry3D`, `computePagodaFocalPointLocal3D`), zero-extra-pass Edo Ukiyo-e polychrome woodblock & Sumi-e carbon ink-wash print stylization (`Scene.postProcessing.woodblock`, `evaluateWoodblockQuantize3D`, `evaluateWoodblockPrintCPU3D`), EEVEE-style zero-MRT 1-bounce diffuse Screen-Space Global Illumination (`Scene.postProcessing.ssgi`, `evaluateScreenSpaceGiBounce3D`), zero-GC 3D interactive hinged/sliding door, security shutter, elevator & proximity sensor actuators (`SpatialActuator3D`, `SpatialTrigger3D`, `evaluateActuatorMotion3D`), parameterized 1-VBO 2-material nighttime cross-section apartment, fire-escape & neon urban block asset synthesis (`ProceduralUrbanBlockRenderer3D`, `createProceduralUrbanBlockGeometry3D`, `computeUrbanBlockFocalPointLocal3D`), zero-GC 3D conveyor-belt, inclined escalator, rotating turntable & SO(3) moving-platform surface velocity carriers (`SurfaceCarrier3D`, `SurfaceRider3D`, `Scene.sampleSurfaceCarriers3D`, `evaluateSurfaceCarrierMotion3D`), parameterized 1-VBO 2-material clockwork library, scriptorium & grand archive asset synthesis (`ProceduralArchiveRenderer3D`, `createProceduralArchiveGeometry3D`, `computeArchiveFocalPointLocal3D`), zero-extra-pass cathedral stained-glass & Voronoi mosaic tesserae stylization (`Scene.postProcessing.stainedGlass`, `evaluateVoronoiFacet3D`, `evaluateStainedGlassCPU3D`), zero-GC 3D spatial force-fields, vortex cyclones, thermal updrafts & directional wind-zones (`ForceField3D`, `ForceFieldReceiver3D`, `Scene.sampleForceFields3D`, `evaluateForceFieldVector3D`), parameterized 1-VBO 2-material sky-port, airship gondola & mooring mast asset synthesis (`ProceduralAirshipPortRenderer3D`, `createProceduralAirshipPortGeometry3D`, `computeAirshipPortFocalPointLocal3D`), zero-extra-pass rotated CMYK (`15°/75°/0°/45°`) comic-book & monochrome newspaper halftone dot screens (`Scene.postProcessing.halftone`, `evaluateHalftoneDotCoverage3D`, `evaluateHalftoneScreenCPU3D`), zero-GC multi-pontoon 3D Archimedes hydrodynamic buoyancy & metacentric roll/pitch righting (`BuoyancyRig3D`, `evaluateSphericalCapSubmergence3D`, `evaluateMultiPontoonBuoyancy3D`), parameterized 1-VBO 2-material botanical conservatory & apothecary asset synthesis (`ProceduralConservatoryRenderer3D`, `createProceduralConservatoryGeometry3D`, `computeConservatoryFocalPointLocal3D`), zero-extra-pass 4-tier copperplate engraving & pen-and-ink crosshatching (`Scene.postProcessing.crosshatch`, `evaluateCrosshatchDensity3D`, `evaluateCrosshatchInkCPU3D`), zero-GC analytical 3D mechanical linkage, gear-train, slider-crank piston & pendulum kinematics (`MechanicalLinkage3D`, `evaluateGearTrainAngle3D`, `evaluateSliderCrank3D`, `evaluatePendulumEscapement3D`), parameterized 1-VBO 2-material quarry, minecart railway & industrial derrick synthesis (`ProceduralQuarryRenderer3D`, `createProceduralQuarryGeometry3D`, `computeQuarryFocalPointLocal3D`), zero-extra-pass 4-quadrant overlap Kuwahara oil-paint & watercolor stylization (`Scene.postProcessing.kuwahara`, `evaluateKuwaharaSectorWeights3D`), 1-VBO 2-material analytical hyperbolic catenary suspension cables & strung festival lanterns (`CatenaryCableRenderer3D`, `evaluateCatenaryPoint3D`, `createCatenaryCableGeometry3D`), parameterized 1-VBO 2-material marketplace, tavern & town-square asset synthesis (`ProceduralMarketRenderer3D`, `createProceduralMarketGeometry3D`, `computeMarketFocalPointLocal3D`), zero-extra-pass 12-tap Golden-Angle Vogel Tilt-Shift miniature diorama lens (`Scene.postProcessing.tiltShift`, `evaluateTiltShiftFactor3D`), zero-GC SoA parabolic ballistic interception, homing pursuit & single-draw instanced 3D projectile volleys (`ProjectileSystem3D`, `solveBallisticLaunchVelocity3D`, `createProjectilePool3D`, `stepProjectiles3D`), parameterized 1-VBO 2-material homestead, survival camp & village asset synthesis (`ProceduralCampRenderer3D`, `createProceduralCampGeometry3D`, `computeCampFocalPointLocal3D`), zero-extra-pass HD-2D virtual pixelation & discrete-Fourier CRT scanline / Trinitron phosphor mask (`Scene.postProcessing.retroCrt`, `evaluateRetroCrtCPU3D`), zero-GC centripetal arc-length 3D spline path-following, convoy & V-formation steering (`SplinePathFollower3D`, `createArcLengthSplineTable3D`, `evaluateSplineFrenetFrame3D`), parameterized 1-VBO 2-material medieval siege, castle defense & battlefield asset synthesis (`ProceduralSiegeRenderer3D`, `createProceduralSiegeGeometry3D`, `computeSiegeMuzzlePointLocal3D`), zero-extra-pass Kodak Vision3 / CineStill 800T red-phosphor emulsion film halation (`Scene.postProcessing.halation`, `evaluateFilmHalationCPU3D`), zero-drift 3D procedural breathing, dihedral wing-flap & tail-undulation secondary vitality (`ProceduralVitality3D`, `evaluateVitalityWave3D`), parameterized 1-VBO 2-material steampunk foundry, forge & industrial alchemy asset synthesis (`ProceduralForgeRenderer3D`, `createProceduralForgeGeometry3D`, `computeForgeHearthPointLocal3D`), zero-extra-pass Technicolor ENR Bleach-Bypass, Sepia & Duotone film print grading (`Scene.postProcessing.duotone`, `evaluateDuotonePrintCPU3D`), zero-GC SoA `O(N)` spatial-grid 3D Boids flocking, schooling & aerial swarm steering (`FlockController3D`, `createBoidsFlock3D`, `stepBoidsFlock3D`), parameterized 1-VBO 2-material celestial observatory & astral apparatus synthesis (`ProceduralObservatoryRenderer3D`, `createProceduralObservatoryGeometry3D`, `computeObservatoryFocalPointLocal3D`), zero-extra-pass `8×8` Bayer ordered dithering & stylized color quantization (`Scene.postProcessing.dithering`, `evaluateBayer8x8Threshold3D`, `evaluateOrderedDitherCPU3D`), zero-keyframe phase-locked multi-leg creature, arachnid & mech terrain-stepping gait (`ProceduralGait3D`, `computeCanonicalGaitPhases3D`, `evaluateGaitPhaseFootTarget3D`), parameterized 1-VBO 2-material nautical & dockside harbor asset synthesis (`ProceduralHarborRenderer3D`, `createProceduralHarborGeometry3D`, `computeHarborAnchorPointLocal3D`), zero-extra-pass accessibility Color-Vision Deficiency simulation & opponent-channel Daltonization (`Scene.postProcessing.colorBlindness`, `evaluateColorBlindnessCPU3D`), arbitrary-length `N`-bone constrained FABRIK chain IK (`ChainIk3D`, `solveFabrikChain3D`), parameterized 1-VBO 2-material bioluminescent & botanical flora synthesis (`ProceduralFloraRenderer3D`, `createProceduralFloraGeometry3D`, `computeFloraApexPointLocal3D`), zero-extra-pass 5-tap headroom-clamped Contrast-Adaptive Sharpening (`Scene.postProcessing.sharpen`, `evaluateCasSharpenCPU3D`), upper-body two-bone hand reach & wrist grip alignment IK (`HandReachIk3D`), parameterized 1-VBO 2-material dungeon & mechanical interactive prop synthesis (`ProceduralMechanismRenderer3D`, `createProceduralMechanismGeometry3D`, `computeMechanismHandlePointLocal3D`), zero-extra-pass Brown-Conrady cinema barrel/pincushion lens distortion (`Scene.postProcessing.lensDistortion`, `evaluateBrownConradyUv3D`), constrained multi-bone Look-At & Aim-Twist tracking (`LookAtIk3D`), 1-VBO 2-material sanctuary & ruin environment prop synthesis (`ProceduralPropRenderer3D`, `createProceduralPropGeometry3D`), zero-extra-pass 2-tap trilinear 3D Color-Grading `.cube` LUTs & cinema presets (`parseCubeLut3D`, `createCinemaLut3D`, `Scene.postProcessing.colorGrading.lut`), uneven-terrain & staircase two-bone foot/pelvis ground-snap IK (`FootGroundIk3D`), 1-VBO 2-material geological rock/cliff/columnar-basalt/crystal-cluster synthesis (`ProceduralRockRenderer3D`, `createProceduralRockGeometry3D`), zero-extra-pass log-EV camera eye-adaptation `AutoExposure` (`Scene.postProcessing.autoExposure`), Newtonian 3D skeletal hit-reaction & `(r × F)` twist recoil pose blending (`HitReaction3D`), 1-VBO 3-material modular architectural sanctuary/archway/colonnade/staircase synthesis (`ModularBuildingRenderer3D`, `createStaircaseGeometry3D`), zero-extra-pass 13-tap Gaussian anamorphic cinema streak & 21-bit tinted HDR `Bloom` (`Scene.bloom.anamorphic`, `Scene.bloom.tint`), zero-MRT Halton `(2, 3)` subpixel `TAA` (`YCoCg` variance clamping & Catmull-Rom history reprojection), Golden-Angle (`137.5°`) 1-VBO multi-material 3D botanical trees (`ProceduralTreeRenderer3D`), zero-DOM 3D spatial world-to-viewport HUD & offscreen compass waypoints (`SpatialHudAnchor3D`), `VRMSpringBone`-class 3D secondary hair/ear/tail/cape bone dynamics (`SpringBone3D`), 2D-profile spline lofting & 1-VBO multi-material road/viaduct sweeping (`SplineTrackRenderer3D`, `createProfileSweepGeometry3D`), `AgX` & Khronos PBR `Neutral` filmic tone-mapping (`postProcessing.toneMapping`), volume-conserving 3D Voronoi convex mesh destruction (`fractureGeometry3D`, `DestructibleMesh3D`), zero-WASM 3D iso-surface & Wyvill metaball polygonization (`MarchingCubesRenderer3D`, `extractIsoSurfaceGeometry3D`), zero-MRT depth-reprojected screen-space camera `MotionBlur` (`Scene.postProcessing.motionBlur`), zero-dependency Garland-Heckbert QEM 3D mesh simplification & one-call Auto-LOD (`simplifyGeometry3D`, `LODGroup.buildAutoLod`), zero-UV-stretch 3-axis Triplanar PBR + UDN normal blending (`createTriplanarMaterial3D`), single-draw GPU-instanced 3D sprite/impostor `BillboardBatchRenderer3D` (with camera-oriented alpha-cutout `raycast3D` & `Outline3D`), zero-WASM compliant XPBD 3D cloth/flag/cape simulation (`ClothRenderer3D`), `GTAOPass`-parity horizon-based `GTAO` with Jimenez multi-bounce color bleeding, Fresnel/floor-feathered `VolumetricSpotCone3D` Tyndall beams & 360° analytic capsule `TubeLight`s, zero-dependency multi-material 3D CSG solid booleans (`csgUnion3D`, `csgSubtract3D`, `csgIntersect3D`), `Line2`-parity anti-aliased & dashed `FatLineRenderer3D`, custom WGSL shaders, WebGPU compute + `drawIndexedIndirect` GPU culling, zero-dependency flat-TypedArray 8-bin SAH `MeshBVH3D` (`three-mesh-bvh`-class `O(log T)` picking & wall occlusion), zero-CPU camera-wrapped 3D `WeatherRenderer3D` (toroidal rain, snow & splash rings), 5-ray aperture-occluded cinematic `LensFlare3D`, biome-aware GPU wind-animated & trample-reactive `FoliageRenderer3D` (`createMeshSurfaceSampler3D`), Catmull-Rom 3D motion ribbon `TrailRenderer3D`, L2 9-band Spherical Harmonics `LightProbe3D` & per-pixel trilinear `LightProbeVolume3D` GI, 4-biome splat-blended 3D `TerrainRenderer3D` (crack-free LOD skirts, `raycastTerrain3D` & zero-copy `PhysicsWorld3D` heightfield sync), multi-material `Geometry3D.groups` (`SubMesh`) + conservative `Occluder3D` solid-box culling, depth-refracted Gerstner 3D `WaterRenderer3D` with shoreline surf foam, hardware GPU vertex skinning & Morph-before-Skin storage, heterogeneous multi-geometry single-draw `BatchedMesh3D` (with zero-Entity per-instance 3D raycasting & single-instance `Outline3D`), live 6-face `ReflectionProbe3D` box-parallax, physical Rayleigh/Mie sky & volumetric FBM cumulus clouds, GPU-driven animated skeletal crowd instancing, glTF `EXT_mesh_gpu_instancing` & `KHR_materials_specular`, studio `RectAreaLight`s, principled BSDF + subsurface scattering, zero-MRT Contact Shadows, Volumetric God-Rays, Screen-Space Reflections (`SSR`), physical atmospheric height-fog, thin-lens Bokeh DoF, zero-extra-pass `ChromaticAberration` / `SplitToning` / `FilmGrain`, automatic zero-black-screen Z-buffered CPU/Canvas2D 3D software fallback, interactive `TransformControls3D`, zero-DOM 3D extruded/SDF typography, chibi/quadruped Auto-Rig retargeting, and `@botiverse/oar` AI NPC runtime integration — while maintaining strict subpath isolation (`0.0 kB` 3D cost for 2D games) and zero-browser native/headless parity:

| Capability / Architecture Axis | `@holtjs/stage` (`v0.87.0`) | Three.js (`r17x`) | Galacean / Oasis Engine (`v1.6.14`) |
| --- | --- | --- | --- |
| **Runtime Dependencies & 2D/3D Bundle Isolation** | **`0` dependencies**, 38 tree-shaken ES2019 (`chrome78`) subpaths + **57 bundled 3D WebGPU/WebGL2 examples (with borderless game-first 3-pane Studio Shell, top-bar `🎛 Controls` popover, zero-copy 60/120Hz swapchain presentation, built-in Source Inspector & automatic `WebGPU → WebGL2 → 2D Software` 3-tier negotiation)**: 2D root `.` is **`65.8 kB` gz** (`0.0 kB` 3D bloat); `./pbr3d` `348 kB` gz; `./entity` `483 kB` gz standalone; `./gltf` `31.8 kB` gz; `./agent` `30.9 kB` gz; `./physics3d` `36.5 kB` gz | `0` core dependencies; monolithic `three` core (`~170+ kB` gz) + `three/addons/*` | Multi-package `@galacean/engine*` monorepo (`gl-matrix` / loader / physics packages) |
| **Primary GPU Backend, `PortraitRigRenderer25D`, `CelShade`, `HeatHaze`, `SpeedLines`, `RainLens`, `TacticalVision`, `VehiclePursuit3D`, `HelicopterFlight3D`, `PedestrianCrowd3D`, `TrafficNetwork3D` & Fallback** | **Native WebGPU-first** (`16-bit HDR 4× MSAA`, **zero-copy `Engine.renderToCanvas` swapchain presentation**, **1-VBO 17-layer 2.5D deformable character portrait runtime (`PortraitRigRenderer25D` + `A/I/U/E/O` vowel lip-sync)**, **zero-extra-pass Anime `celShade` luminance banding, depth Sobel ink & directional rim highlights**, **zero-extra-pass depth-gated Mirage / Asphalt `heatHaze` refraction shimmer (occluder-safe via `opaqueResolveTex.a`)**, **zero-extra-pass High-Velocity Radial `speedLines` (`'light-streaks'` & `'ink-manga'`, `0` extra texture taps)**, **zero-extra-pass convex `rainLens` water droplet IOR refraction & oscillating windshield-wiper sweep (`0` extra texture taps)**, **zero-extra-pass Gen-3 P43 `tacticalVision` Night-Vision / FLIR Ironbow Thermal / 3D World-Depth LiDAR Rangefinder Scanner**, **zero-extra-pass Edo Ukiyo-e polychrome `woodblock` & `sumi-e` ink-wash print stylization**, **EEVEE-style zero-MRT 1-bounce diffuse `ssgi` Screen-Space Global Illumination**, **zero-extra-pass cathedral `stainedGlass` & Voronoi mosaic tesserae stylization**, **zero-extra-pass rotated CMYK (`15°/75°/0°/45°`) comic-book & newspaper `halftone` dot screen**, **zero-extra-pass 4-tier copperplate engraving & pen-and-ink `crosshatch`**, **zero-extra-pass 4-quadrant overlap `kuwahara` oil-paint & watercolor stylization**, **zero-extra-pass 12-tap Golden-Angle Vogel `tiltShift` miniature diorama lens**, **zero-extra-pass HD-2D virtual pixelation & CRT scanline / Trinitron phosphor mask (`retroCrt`)**, **zero-extra-pass Kodak Vision3 / CineStill 800T ruby-phosphor `halation`**, **zero-extra-pass `duotone` / Technicolor ENR Bleach-Bypass & Sepia**, **zero-extra-pass `8×8` Bayer `dithering`**, **zero-extra-pass `colorBlindness` CVD Daltonization**, **zero-extra-pass 5-tap headroom-clamped `CAS` `sharpen`**, **zero-extra-pass Brown-Conrady `lensDistortion`**, **zero-extra-pass `256×16` Hald 3D `.cube` LUT**, **zero-extra-pass log-EV `AutoExposure`**, **13-tap Anamorphic & 21-bit Tinted HDR `Bloom`**, **Zero-MRT 8-phase Halton `TAA` with `YCoCg` clamping + CAS**, **`AgX` & Khronos `Neutral` + `ACES`**) + **automatic CPU/Canvas2D 3D fallback**, **zero-GC 3D `SpatialActuator3D` / `SpatialTrigger3D` (hinged pivot doors, sliding shutters, elevators & proximity sensors)**, **zero-GC 3D `SurfaceCarrier3D` / `SurfaceRider3D` (conveyors, inclined escalators, yaw-coupled turntables & SO(3) moving platforms)**, **zero-GC 3D `ForceField3D` / `ForceFieldReceiver3D` (wind corridors, point wells, vortex cyclones, thermal updrafts & mooring tethers)**, **zero-GC multi-pontoon Archimedes `BuoyancyRig3D`**, **zero-GC analytical `MechanicalLinkage3D`**, **1-VBO 2-mat hyperbolic `CatenaryCableRenderer3D`**, **zero-GC SoA ballistic & homing 1-draw `ProjectileSystem3D`**, **zero-GC centripetal arc-length `SplinePathFollower3D`**, **zero-drift `ProceduralVitality3D`**, **zero-GC `O(N)` 3D Boids `FlockController3D`**, **multi-leg `ProceduralGait3D`**, **`N`-bone FABRIK `ChainIk3D`**, **`HandReachIk3D`**, **`LookAtIk3D`**, **`FootGroundIk3D`**, **`HitReaction3D`**, **1-VBO 2-mat `ProceduralUrbanBlockRenderer3D` (`cutaway-apartment / fire-escape / rooftop-watertank / neon-storefront / streetlamp-kiosk`)**, **`ProceduralArchiveRenderer3D`**, **`ProceduralAirshipPortRenderer3D`**, **`ProceduralConservatoryRenderer3D`**, **`ProceduralQuarryRenderer3D`**, **`ProceduralMarketRenderer3D`**, **`ProceduralCampRenderer3D`**, **`ProceduralSiegeRenderer3D`**, **`ProceduralForgeRenderer3D`**, **`ProceduralObservatoryRenderer3D`**, **`ProceduralHarborRenderer3D`**, **`ProceduralFloraRenderer3D`**, **`ProceduralMechanismRenderer3D`**, **`ProceduralPropRenderer3D`**, **`ProceduralRockRenderer3D`**, **`ModularBuildingRenderer3D`**, **`ProceduralTreeRenderer3D`**, **zero-DOM `SpatialHudAnchor3D`**, **`SplineTrackRenderer3D`**, **3D Voronoi destruction**, **`MarchingCubesRenderer3D`**, **3D CSG**, **`MeshBVH3D`**, **`BatchedMesh3D` (`0` VBOs)** | WebGL2 + `WebGPURenderer` (TSL `SSGINode` requires separate MRT normal/velocity buffers; no built-in zero-MRT `ssgi`, zero-pass `stainedGlass` / `halftone` / `crosshatch` / `kuwahara`, `SpatialActuator3D`, `SurfaceCarrier3D`, `ForceField3D`, `BuoyancyRig3D`, `MechanicalLinkage3D`, 1-VBO hyperbolic `CatenaryCableRenderer3D`, `ProjectileSystem3D`, `SplinePathFollower3D`, `ProceduralVitality3D`, `FlockController3D`, `ProceduralGait3D`, `ChainIk3D`, or 1-VBO urban/archive/sky-port/conservatory/quarry/market/camp/siege/foundry/observatory/harbor/flora kits; no CPU/Canvas2D 3D fallback) | WebGL1 / WebGL2 (no built-in `ssgi`, `stainedGlass`, `halftone`, `crosshatch`, `kuwahara`, `SpatialActuator3D`, `SurfaceCarrier3D`, `ForceField3D`, `BuoyancyRig3D`, `MechanicalLinkage3D`, `CatenaryCableRenderer3D`, `ProjectileSystem3D`, `SplinePathFollower3D`, `ProceduralVitality3D`, `FlockController3D`, `ProceduralGait3D`, `ChainIk3D`, 1-VBO urban/archive/sky-port/conservatory/quarry/market/camp/siege/foundry/observatory/harbor/flora kits, `tiltShift`, `retroCrt`, `halation`, `duotone`, `8×8` Bayer `dithering`, CVD Daltonization, `CAS` `sharpen`, `AutoExposure`, `Anamorphic Bloom`, `YCoCg`-clamped `TAA`, `AgX`, or CPU/Canvas2D 3D fallback) |
| **3D Splat Terrain (`TerrainRenderer3D`), GPU Foliage (`FoliageRenderer3D`), Zero-CPU Weather (`WeatherRenderer3D`), Ribbon Trails & 3D Ocean (`WaterRenderer3D`)** | **4-biome splat `TerrainRenderer3D`** (`sculptCircle`, `paintSplatCircle`, LOD skirts, Grid-DDA `raycastTerrain3D` & `PhysicsWorld3D` heightfield sync) + **GPU wind-animated & entity-trampled `FoliageRenderer3D` (`createMeshSurfaceSampler3D` `groupIndex`/`minNormalY` + `scatterTerrainFoliage3D`)** + **Zero-CPU toroidal camera-wrapped `WeatherRenderer3D` (3D rain, 6-petal snow & splash rings in 1 draw)** + **Catmull-Rom 3D `TrailRenderer3D`** + **Depth-refracted Gerstner `WaterRenderer3D`** | `MeshSurfaceSampler` addon (no built-in biome terrain scatterer, WGSL trample foliage, toroidal GPU `WeatherRenderer3D`, or Catmull-Rom `TrailRenderer`); `Water` planar-mirror addon lacks depth Beer-Lambert refraction & surf foam | `TrailRenderer` ecosystem/particle component; no built-in `MeshSurfaceSampler`, GPU wind/trample `FoliageRenderer3D`, zero-CPU toroidal `WeatherRenderer3D`, 4-layer splat terrain sculptor, or depth-refracted Gerstner water in core |
| **Custom WGSL Shaders & GPU `@compute`** | **`ShaderMaterial3D`** (`36` uniforms, `5` textures), **`PhysicalMaterial3D.shaderHook`** (exposes `hookWorldOrigin` / `hookWorldRight` / `hookWorldFwd` and inherits Dual-Cascade CSM + 64 punctual lights + **8 `RectAreaLight`s** + **L2 `LightProbe3D` / `LightProbeVolume3D` GI** + **Box-Parallax `ReflectionProbe3D`** + height-fog), **`createComputeKernel3D`**, **`createGpuIndirectCuller3D`** | `ShaderMaterial` (GLSL) / `NodeMaterial` (TSL) + WebGPU compute nodes | Custom GLSL `Shader.create`; no WebGPU `@compute` or storage buffers in `v1.6.14` |
| **L2 Spherical Harmonics (`LightProbe3D`), Spatial `LightProbeVolume3D` GI, Occluded `LensFlare3D`, Principled BSDF, Physical Sky & Post-FX** | **L2 9-band `LightProbe3D` + Spatial `nx×ny×nz` `LightProbeVolume3D` (`bakeFromScene` with `MeshBVH3D` `raycastOcclusion` + per-pixel trilinear WGSL GI)**, **5-ray aperture-occluded `LensFlare3D` (12-ray starburst + cinema anamorphic streak + chromatic hex ghosts)**, **Physical Rayleigh/Mie `Scene.sky` + Volumetric FBM Cloud Dome**, **Live 6-face `ReflectionProbe3D` (`boxProjection`)**, **`Subsurface` + `KHR_materials_specular`**, **Studio `RectAreaLight`**, **zero-MRT `ContactShadows`, `GodRays`, `SSR` & Thin-Lens `DoF`**, **Anisotropy / `Sheen` / `Iridescence` / Clearcoat**, **2-pass Snell glass**, `SSAO`, `Bloom` | `Lensflare` addon (multi-texture draw calls without 5-ray `MeshBVH` soft penumbra), `LightProbe` (single-probe L2 SH9; no spatial trilinear `LightProbeVolume3D` baker), `Sky` (`Preetham`, no FBM cloud dome), `CubeCamera`, `RectAreaLight` | `AmbientLight.diffuseSphericalHarmonics` (`SphericalHarmonics3` L2 SH9; no built-in spatial trilinear `LightProbeVolume3D` baker or 5-ray aperture-occluded `LensFlare3D`), `PBRMaterial`, `ProceduralSkyMaterial` |
| **3D Extruded / SDF Typography, `TransformControls3D` & Debug Gizmos** | **Interactive 3D `TransformControls3D` (`translate / rotate / scale`, snapping, rotated-parent safe)**, **zero-DOM 3D 45°-beveled `createText3DGeometry` & Vector-SDF `TextRenderer3D`**, **`PerspectiveCamera3D` & `OrthographicCamera3D`**, **`Raycaster3D`**, **`OrbitControls3D`**, **`CameraDirector3D`**, **`SkeletonHelper3D` / `BoxHelper3D` / `CameraHelper3D` / `SpotLightHelper3D` / `NavMeshHelper3D`** | `TransformControls` (DOM-coupled addon), `TextGeometry` (`FontLoader` external JSON) + external `troika-three-text` SDF; `Raycaster`, `OrbitControls`, debug helpers | `@galacean/engine-toolkit-gizmo` (separate toolkit package), `TextRenderer` (browser Canvas2D atlas; no 3D beveled mesh extrusion); `OrbitControl` |
| **glTF 2.0, Hardware GPU Vertex Skinning & Morph Storage, Chibi/Quadruped Auto-Rig & AI NPCs (`./agent`)** | **Hardware GPU Vertex Skinning & `16`-Target Morph-before-Skin Storage (`vsSkinnedPbr` / `vsSkinnedShadow`, `0` CPU vertex loops & `O(1)` ray-sphere broadphase picking)**, zero-dep `.gltf`/`.glb` parser + encoder (**`EXT_mesh_gpu_instancing`**, **`KHR_materials_specular` / `anisotropy` / `sheen` / `iridescence`**, zero-bleed `COLOR_0` palette baking), **VRM/Tripo/Rigify humanoid + chibi `'leg-length'` retargeting**, **20-bone `QUADRUPED_BONES_3D`**, **`normalizeCharacterEntity3D`**, **`solveTwoBoneIk3D`**, **`@holtjs/stage/agent` (`@botiverse/oar` `Session` + MCP `HostTool`s)** | `SkinnedMesh` GPU bone texture + morph target Texture2DArray; `GLTFLoader` / `GLTFExporter` + external `three-vrm`; no built-in quadruped auto-rig or AI agent runtime bridge | `SkinnedMeshRenderer` GPU joint texture/UBO + `BlendShape` texture array; no built-in humanoid/quadruped auto-rig retargeter, `.glb` encoder, IK, or AI agent runtime bridge |
| **Built-In 3D Physics, `NavMesh3D`, Vehicles, Ragdolls & Mod HLOD** | Zero-WASM **`PhysicsWorld3D`** (`OBB`, `sphere`, `capsule`, `heightfield`), **multi-floor `NavMesh3D` + Funnel string-pulling + `NavAgent3D`**, `CharacterMotor3D`, **4-wheel `RaycastVehicle3D` + impact denting**, 11-body **`Ragdoll3D`**, `LODGroup`, **`ChunkStreamer3D` live HLOD**, sandboxed `.dl` **`ModHost3D`** | External physics (`Rapier` / `Ammo.js`) & external navmesh (`recast-navigation` WASM / `three-pathfinding`); built-in `LOD` | `@galacean/engine-physics-physx` (WASM PhysX) / `physics-lite`; external navmesh |
| **3D Spatial Audio, Native Desktop (`SDL3`) & Headless Video** | Zero-DOM **Woodworth binaural ITD/ILD + velocity Doppler + raycast wall-occlusion LPF** (`Scene.mixSpatialAudio3D`), isomorphic **`@holtjs/stage/sdl3`** (`'on-demand'` `0%` idle GPUI desktop + CJK IME), zero-browser **60 FPS MP4/WAV export** | Web Audio `PositionalAudio` (browser DOM only; no raycast wall-occlusion or native `SDL3` host) | Browser Web Audio wrapper; no native `SDL3` desktop host or headless Node/Bun MP4 pipeline |
