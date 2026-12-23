# 2D & 2.5D Rigs, Projection & Lighting

> Cutout 2D skeletal rigs & equipment layering (@holtjs/stage/rig2d), rotatable oblique 2.5D camera & upright billboards (@holtjs/stage/projection), and day/night cycle with normal-mapped point lighting (@holtjs/stage/lighting).

- Canonical URL: https://holt.js.org/stage/rigs-projection-lighting/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/rigs-projection-lighting.md

---

`@holtjs/stage` separates 2D character rigging, rotatable 2.5D oblique projection, and dynamic normal-mapped lighting into three composable subpaths (`./rig2d`, `./projection`, and `./lighting`) that work across WebGPU, WebGL2, Canvas2D, and headless Bun / Node.js.

---

## 1. 2D Cutout Skeletal Rigs & Equipment (`@holtjs/stage/rig2d`)

Instead of pre-baking combinatorial `hats × tools × armors × animations` sprite sheets, `Rig2DInstance` evaluates forward kinematics over 2D bones and attachment slots at runtime:

- **Instant Equipment & Skin Swaps**: `rig.setAttachment('tool', 'axe_iron')` or `rig.applySkin('miner')` swaps gear mid-stride without resetting the active animation phase.
- **Two-Layer Bone-Masked Mixer**: Run a looping `walk` animation on the base track while layering `chop` onto `['arm_r', 'hand_r', 'torso']` so characters swing tools or hold torches while moving.
- **Keyframe Events**: `rig.onEvent((name) => ...)` fires deterministic `'step'` or `'hit'` callbacks synchronized to simulation time.

```ts
import { Rig2DInstance, bakeCutoutAtlas, mountRig2D } from '@holtjs/stage/rig2d';

const atlas = bakeCutoutAtlas('adventurer', [
  { id: 'torso_tunic', width: 24, height: 28, ops: [{ kind: 'roundRect', x: 2, y: 2, w: 20, h: 24, r: 6, fill: 0x3b82f6 }] },
  { id: 'axe_iron', width: 28, height: 28, ops: [{ kind: 'rect', x: 12, y: 4, w: 4, h: 22, fill: 0x92400e }] },
]);
atlas.registerOnScene(scene);

const rig = new Rig2DInstance(adventurerSkeleton);
rig.play('walk');
rig.setAttachment('tool', 'axe_iron');
rig.playOverlay('chop', { maskBones: ['arm_r', 'hand_r'] });

const view = mountRig2D(scene, rig, { depth: 20, trackId: 'actor.hero' });
// Inside Scene.update(_t, deltaMs): view.update(deltaMs);
```

### Pre-Baked 3D→2D Equipment Layering & Hand Sockets

When pairing `SpriteObject` with isometric atlases baked via [`@holtjs/craft`](../../craft/), attach equipment using either:

1. **Depth-Masked Equipment Atlases (`SpriteObject.bindEquipment`)**: Bake `<tool>/<clip>/d<dir>/f<frame>` sheets with `baker.bakeEquipment(charDef, tools)` so hands and torsos naturally occlude held items. At runtime, `bindEquipment` syncs frames and transforms automatically (hiding `<= 64×64` transparent placeholder frames when an item is occluded):
   ```ts
   const equipSlot = heroSprite.bindEquipment(equipImage, 'equip/axe');
   equipSlot.setPrefix('equip/spear'); // swap item mid-animation; pass null to unequip
   ```
2. **Single-Sprite Hand Sockets (`ImageObject.syncAttachment`)**: Export a projected 2×2 hand basis from `charKit.handBasisSocket(rig)` and call `weaponImg.syncAttachment(heroSprite, 'hand_r', { clipAngles })` each frame to track hand position, foreshortening, and wrist angles from a single item sprite.

---

## 2. Rotatable 2.5D Camera & Upright Billboards (`@holtjs/stage/projection`)

`Camera25D` and `mountStage25D()` project flat 2D world coordinates onto a rotatable oblique ground plane while keeping characters, trees, and structures standing upright:

- **`stage25.groundWorld`**: Rotates and foreshortens terrain chunks around the camera focus at any continuous `yaw` and `pitch`.
- **`stage25.billboardLayer`**: Keeps registered sprites upright facing the camera, sorted continuously by rotated depth, with optional oblique sun-cast ground shadows (`shadows: true`).
- **Exact Ground Picking**: `cam25.screenToGround(sx, sy)` analytically inverts `cam25.worldToScreen(wx, wy, 0)` at any 360° camera rotation.

```ts
import { Camera25D, mountStage25D } from '@holtjs/stage/projection';

const cam25 = new Camera25D({
  viewportWidth: 1280,
  viewportHeight: 720,
  pitch: 0.84,
  zoom: 1.45,
});

const stage25 = mountStage25D(scene, cam25, {
  depth: 10,
  trackId: 'world.stage25d',
  shadows: true,
});

// Place flat terrain chunks into groundWorld, and upright actors/props as billboards:
stage25.groundWorld.add(terrainContainer);
stage25.registerBillboard(pineTreeSprite, 112, -16);
stage25.registerBillboard(view.container, heroWx, heroWy);

// Smooth or stepped 45° camera rotation (e.g. on Q / E):
// cam25.rotateSteps(1);
```

---

## 3. Day/Night Cycle, Emissive Glow & Normal-Mapped Lighting (`@holtjs/stage/lighting`)

Combine smooth ambient night darkness and flickering torches/campfires (`Lighting2DSystem` + `bindEmissive`) with directional normal-mapped surface relief (`createSceneNormalLitPass`):

```ts
import {
  DayNightCycle,
  Lighting2DSystem,
  createSceneNormalLitPass,
} from '@holtjs/stage/lighting';

const dayNight = new DayNightCycle({ dayLengthMs: 480_000, initialTime01: 0.72 });
const lighting = new Lighting2DSystem(scene, {
  width: 1280,
  height: 720,
  depth: 500,
  cycle: dayNight,
});

// Attaches a flickering radial point light and renders `${key}_emissive` flames above night darkness:
lighting.bindEmissive(campfireSprite, {
  radius: 260,
  color: 0xffa94d,
  intensity: 1.2,
  flicker: 0.16,
});

// Directional normal-map rim lighting across billboards (graceful no-op fallback on Canvas2D):
createSceneNormalLitPass(scene, { source: stage25.billboardLayer, lighting, mode: 'rim' });

// Inside Scene.update(_t, deltaMs):
const dnState = lighting.update(deltaMs, (wx, wy, wz, out) => {
  const p = cam25.worldToScreen(wx, wy, wz);
  out.x = p.x;
  out.y = p.y;
  out.scale = p.scale;
});
stage25.syncDayNight(dnState); // rotates oblique sun shadows & fades them smoothly at dusk
```
