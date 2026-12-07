---
title: 3D PBR, glTF & Entity Graph
description: Unified 2D/3D Entity-Component-Script scene graph (@holtjs/stage/entity), zero-dependency glTF 2.0 & binary .glb pipeline (@holtjs/stage/gltf), 4-pass HDR WebGPU PBR & physical glass refraction (@holtjs/stage/pbr3d), and WGSL 3D SDF & XPBD soft-rope physics (@holtjs/stage/sdf3d).
---

`@holtjs/stage` ships a zero-dependency 3D rendering, asset, and simulation stack that runs identically in browser `navigator.gpu` and headlessly in **Bun** and **Node.js** via native WebGPU (`wgpu-native` Metal / Vulkan / DX12 and Dawn).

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
