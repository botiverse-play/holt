---
title: 3D PBR, glTF, Physics & Mod-Kernel
description: Unified 2D/3D Entity-Component-Script scene graph (@holtjs/stage/entity), hardware InstancedMeshRenderer & frustum culling, zero-dependency glTF 2.0 & skins skeletal pipeline (@holtjs/stage/gltf), 3D PhysicsWorld3D + RaycastVehicle3D + SpringArmCamera3D (@holtjs/stage/physics3d), sandboxed 3D Prefab Mod-Kernel (@holtjs/stage/mod3d), 4-pass HDR WebGPU PBR & glass/ocean refraction (@holtjs/stage/pbr3d), and WGSL 3D SDF & XPBD soft-rope physics (@holtjs/stage/sdf3d).
---

`@holtjs/stage` (`v0.31.0`) ships a zero-dependency 3D rendering, asset, physics, and composable mod-prefab stack that runs identically in browser `navigator.gpu` and headlessly in **Bun** and **Node.js** via native WebGPU (`wgpu-native` Metal / Vulkan / DX12 and Dawn), while adding **`0.0 kB`** to the core 2D root barrel when unused.

## Architectural Boundary: Engine Core vs. Composable Framework Kits vs. Game Logic

`@holtjs/stage` separates low-level 3D engine guarantees from optional gameplay building blocks across three strict tiers:

| Tier | Subpaths & Primitives | Responsibility |
|---|---|---|
| **1. Engine Core** | `./pbr3d`, `./entity`, `./gltf`, `./physics3d` (`PhysicsWorld3D`, `PhysicsCollider3D`, `RigidBody3D`) | Pure math, WGSL pipelines, WebGPU `[0, 1]`-Z 6-plane frustum culling, hardware `InstancedMeshRenderer` (retaining off-screen shadow casters), texel-snapped PCF shadows, glTF `skins` `SkinnedMeshRenderer` + 19-bone `retargetHumanoidClip` + sockets, `raycast` / `overlapSphere` / crease-safe `moveAndSlideCapsule`, impulse dynamics, and `engine.gc()` GPU VRAM reclamation. Zero knowledge of vehicles, oceans, or game genres. |
| **2. Composable Framework Kits** | `./physics3d` (`CharacterMotor3D`, `RaycastVehicle3D`, `SpringArmCamera3D`), `./pbr3d` (`evalGerstnerOcean3D`, `updateGerstnerOceanGeometry`), `./mod3d` (`PrefabRegistry3D`, `ModHost3D`) | Thin, tree-shakeable, replaceable kits built strictly on Tier 1 primitives: capsule locomotion, 4-wheel raycast suspension vehicles (`rollInfluence` anti-roll + rear handbrake slip), wall-pull-in orbit cameras, analytical Gerstner ocean surface/buoyancy helpers, and `.dl` `DataSheet` 3D prefabs (`ProximityPrompt`, `Seat`, zero-reset hot-reload, capability-sandboxed `ModHost3D`). |
| **3. Game Business Logic** | User application code | Enter/exit vehicle state machines, traffic/pedestrian AI, inventory/missions, combat rules, minimaps, and world chunk streaming policies. |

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

## 5. Hardware `InstancedMeshRenderer`, Frustum Culling, Texel-Snapped Shadows, Ocean & `engine.gc()`

For large outdoor worlds and urban blocks, `@holtjs/stage/pbr3d` and `@holtjs/stage/entity` eliminate draw-call bottlenecks and moving-camera shadow shimmer:

- **WebGPU `[0, 1]`-Z 6-Plane Frustum Culling & Off-Screen Shadow Preservation (`extractFrustumPlanes3D`, `testSphereFrustum3D`, `engine.lastRenderStats`)**: Culls off-camera meshes and per-instance bounding spheres against WebGPU's `0 <= z <= w` clip space while packing off-camera shadow casters into the tail `[camVis..totalPacked)` of the instance VBO so tall towers behind the camera still cast directional shadows onto the street ahead.
- **Hardware `InstancedMeshRenderer` (`allocate`, `configure`, `setTRSAt`, `setMatrixAt`, `setColorAt`)**: Draws hundreds or thousands of buildings, trees, bollards, or lane markings with per-instance RGB tint multipliers in a single `drawIndexed(indexCount, instanceCount)` call across both shadow and main PBR passes.
- **Texel-Snapped Camera-Following Shadows & Sun Sky (`scene.shadows`, `scene.sky`)**: `snapToTexels: true` (`default`) + `focusTarget` quantizes the orthographic shadow camera center to exact `2 * frustumSize / 1024` shadow-texel steps (`0.0` sub-texel shadow swimming during smooth camera follow), while `scene.sky = { sunGlow: 1.0 }` adds a directional solar disk and horizon Mie glow.
- **Gerstner Ocean Surface & CPU Buoyancy (`evalGerstnerOcean3D`, `updateGerstnerOceanGeometry`, `createOceanMaterial3D`)**: Evaluates multi-swell trochoidal waves and analytical normals for both transmissive/refractive GPU ocean surfaces and deterministic CPU boat/swimmer buoyancy queries.
- **Deterministic GPU VRAM Garbage Collection (`engine.gc(maxIdleFrames)`)**: Reclaims GPU vertex/index/instance buffers and textures belonging to destroyed entities or unmounted mods via `WeakRef` + frame-stamp tracking.

---

## 6. glTF 2.0 `skins` Skeletal Skinning, 19-Bone Humanoid Retargeting & Sockets

`@holtjs/stage/gltf` and `@holtjs/stage/entity` natively support rigged characters and cross-rig animation sharing:

- **`SkinnedMeshRenderer` & `.glb` `skins`**: `loadGltfIntoScene` parses `JOINTS_0`, `WEIGHTS_0`, and `gltf.skins` (`inverseBindMatrices`, `joints`, `skeleton`), evaluates 4-weight linear-blend skinning `inv(meshWorld) * jointWorld[j] * IBM[j]` with dirty-pose skipping (zero vertex math on static poses), and automatically re-binds cloned `SkinnedMeshRenderer` joints onto cloned skeletons during `entity.clone()`.
- **19-Bone Humanoid Auto-Detection, Retargeting & Sockets (`detectHumanoidBoneMap`, `retargetHumanoidClip`, `attachToHumanoidSocket`)**: Recognizes standard humanoid joints (`hips`, `spine`, `chest`, `neck`, `head`, shoulders, arms, hands, legs, feet) across common DCC, VRM, and mocap naming conventions, scales hip root-motion stride proportionally (`targetHipsHeight / sourceHipsHeight`), strips non-hip bone translations to preserve target limb lengths, compensates rest bind-pose rotations, and attaches tools/props directly to named bone sockets (`'hand_r'`, `'head'`, `'chest'`).

---

## 7. 3D Physics Core, `CharacterMotor3D`, 4-Wheel `RaycastVehicle3D` & `SpringArmCamera3D` (`@holtjs/stage/physics3d`)

`@holtjs/stage/physics3d` (`9.9 kB` gzip, zero DOM) pairs a Tier 1 collision/dynamics solver with Tier 2 locomotion, vehicle, and chase-camera kits:

- **Tier 1 `PhysicsWorld3D`**: Supports `box` (axis-aligned & arbitrary quaternion OBB), `sphere`, `capsule`, and bilinear `heightfield` (`createGridHeightfieldShape3D`) colliders, `raycast`, `overlapSphere`, multi-plane crease-safe `moveAndSlideCapsule` (`maxSlopeDeg`, `stepOffset` curb auto-stepping, `groundSnap`), and sequential-impulse `RigidBody3D` dynamics.
- **Tier 2 `CharacterMotor3D`, `RaycastVehicle3D` & `SpringArmCamera3D`**:
  - `CharacterMotor3D`: Walkable slopes, street-curb auto-stepping, acute wall-crease sliding, coyote-time jump, and smooth heading alignment.
  - `RaycastVehicle3D`: 4-wheel unilateral spring-damper raycast suspension using continuous rigid-body velocity damping (`-dot(vWheel - vSupport, normal)` — eliminating discontinuous curb/prop damping spikes), axle anti-roll sway bars, lowered `rollInfluence` lateral force height preventing high-speed rollover, speed-attenuated steering, `handbrakeSlipMultiplier` rear drift slip, and automatic visual wheel spin/steer `Entity` sync.
  - `SpringArmCamera3D`: Casts a collision probe from target pivot to camera eye — pulling in immediately on building/wall occlusion (`0` wall clipping) and relaxing smoothly when clear.

```ts
import { Camera, createEngine } from '@holtjs/stage/entity';
import { CharacterMotor3D, PhysicsWorld3D, RaycastVehicle3D, SpringArmCamera3D } from '@holtjs/stage/physics3d';

const engine = await createEngine({ width: 1280, height: 720 });
const scene = engine.activeScene;
const world = new PhysicsWorld3D();
world.addCollider({ id: 'asphalt', shape: { kind: 'box', halfExtents: [200, 0.5, 200] }, position: [0, -0.5, 0] });

const hero = scene.createRootEntity('Hero');
const motor = new CharacterMotor3D({ world, entity: hero, position: [-3, 0.1, 0], stepOffset: 0.35 });

const carRoot = scene.createRootEntity('Roadster');
const vehicle = new RaycastVehicle3D({
  world,
  position: [0, 0.9, 0],
  chassisEntity: carRoot,
  rollInfluence: 0.18,
  handbrakeSlipMultiplier: 0.2,
});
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

// Fixed-step simulation tick:
motor.step(1 / 60, [0, -1]);
vehicle.updateSuspensionAndTires(1 / 60);
world.step(1 / 60);
springCam.step(1 / 60);
```

---

## 8. Composable 3D Prefab DataSheets, Prompts, Seats & Sandboxed `ModHost3D` (`@holtjs/stage/mod3d`)

`@holtjs/stage/mod3d` (`18.4 kB` gzip, zero DOM) brings declarative `.dl` `DataSheet` prefabs and capability-sandboxed live mods to 3D worlds:

- **Declarative `.dl` `DataSheet` Prefabs & Zero-Reset Hot-Reload (`PrefabRegistry3D`, `parsePrefabDataSheet3D`)**: Assemble multi-part 3D vehicles, buildings, and interactive props (`parts`, `colliders`, `prompts`, `seats`, `sockets`) in diff-friendly `.dl` sheets. Re-registering a spec hot-rebuilds live instances in-place without resetting world transforms or ejecting seated occupants.
- **Capability-Sandboxed `ModHost3D` (`defineMod3D`, `mountMod`, `unmountMod`)**: Enforces explicit permissions (`'prefabs' | 'entities' | 'physics' | 'prompts' | 'storage'`), isolates `mod:<id>` state persistence (`exportModStorage` / `importModStorage`), routes `ProximityPrompt` triggers (`occupySeat` / `vacateSeat`), and guarantees deterministic LIFO cleanup of all mod entities, physics colliders, seats, prompts, and idle GPU buffers (`engine.gc(0)`) on `unmountMod()`.

