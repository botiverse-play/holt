// The 3D view of a world: the terrain, the water, the placed things in one batched draw, the figures in one
// crowd draw, the original's camera and a sun.
import {
  BatchedMeshRenderer3D,
  Camera,
  DirectLight,
  InstancedCrowdRenderer3D,
  MeshRenderer,
  PhysicalMaterial3D,
  bakeSkinnedCrowd3D,
} from '@holtjs/stage/entity';
import { computeVertexNormals } from '@holtjs/stage/pbr3d';
import { BEAST_KINDS, buildBeast } from './beasts.js';
import { BONES, CLIPS, FIGURE_KINDS, SAMPLE_FPS, buildFigure, evaluateJointMatrix } from './figure.js';
import { yawOf } from './menu.js';
import { patrolOf, poseAt } from './motion.js';
import { joinedShape, runCells, runYaw, tones } from './props.js';
import { buildShapes } from './shapes.js';
import { WATER_LEVEL } from './world.js';

const IDLE = CLIPS.find((c) => c.name === 'idle').duration;

/**
 * The original's camera: perspective, an 18.18° vertical field of view with 18.18 tiles across the view. The
 * pitch and the turn are read off its screenshots (the map shows as a diamond, a little flattened).
 */
export const VIEW = { fovDeg: 18.18, tilesAcross: 18.18, yawDeg: 45, pitchDeg: 58 };

/** Where the camera stands to look at `target` with `zoom` (1 = the original's framing). */
export function cameraPose(target, aspect, zoom = 1) {
  const half = (VIEW.fovDeg * Math.PI) / 360;
  const distance = VIEW.tilesAcross / (2 * Math.tan(half) * Math.min(16 / 9, aspect)) / zoom; // a longer screen shows more, not the same larger
  const yaw = (VIEW.yawDeg * Math.PI) / 180;
  const pitch = (VIEW.pitchDeg * Math.PI) / 180;
  const dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  return { position: [target[0] + dir[0] * distance, target[1] + dir[1] * distance, target[2] + dir[2] * distance], distance };
}

/** A flat square at `y` from -margin to size + margin: the water surface, or the sea bed under it. */
function flatSquare(size, y, margin) {
  const a = -margin;
  const b = size + margin;
  return {
    vertices: new Float32Array([
      a, y, a, 0, 1, 0, 0, 0,
      b, y, a, 0, 1, 0, 1, 0,
      a, y, b, 0, 1, 0, 0, 1,
      b, y, b, 0, 1, 0, 1, 1,
    ]),
    indices: new Uint32Array([0, 2, 1, 1, 2, 3]),
    version: 1,
  };
}

/** One height per grid corner, one texel of colour per cell (the original's terrain colour). */
function terrainGeometry(world) {
  const n = world.size + 1;
  const vertices = new Float32Array(n * n * 8);
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const i = (z * n + x) * 8;
      vertices[i] = x;
      vertices[i + 1] = world.heights[z * n + x];
      vertices[i + 2] = z;
      vertices[i + 4] = 1;
      vertices[i + 6] = x / world.size;
      vertices[i + 7] = z / world.size;
    }
  }
  const indices = new Uint32Array(world.size * world.size * 6);
  let k = 0;
  for (let z = 0; z < world.size; z++) {
    for (let x = 0; x < world.size; x++) {
      const a = z * n + x;
      const b = a + 1;
      const c = a + n;
      const d = c + 1;
      indices[k++] = a; indices[k++] = c; indices[k++] = b;
      indices[k++] = b; indices[k++] = c; indices[k++] = d;
    }
  }
  return computeVertexNormals({ vertices, indices, version: 1 });
}

function terrainTexture(world) {
  const n = world.size;
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const [r, g, b] = world.terrains[world.cells[i]].rgb;
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return { width: n, height: n, data, filter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' };
}

/** A strip of colours, one texel each: a figure's palette, which its mesh's `uv` points into. */
function paletteTexture(colors) {
  const data = new Uint8Array(colors.length * 4);
  colors.forEach((hex, i) => {
    data[i * 4] = (hex >> 16) & 255;
    data[i * 4 + 1] = (hex >> 8) & 255;
    data[i * 4 + 2] = hex & 255;
    data[i * 4 + 3] = 255;
  });
  return { width: colors.length, height: 1, data, filter: 'nearest', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' };
}

/** A repeatable 0..1 from two integers: which way a tree or a stone is turned. */
function turn(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const NATURAL = new Set(['tree', 'deadTree', 'boulder', 'pebble', 'sprout', 'stick', 'straw', 'gravel', 'bush', 'stone', 'coconut', 'flower', 'palm', 'coral']);

/** The middle of what the map places, or of the map when it places nothing. */
export function focusOf(world) {
  if (!world.things.length) return [world.size / 2, 0, world.size / 2];
  let x = 0;
  let y = 0;
  for (const t of world.things) {
    x += t.x + 0.5;
    y += t.y + 0.5;
  }
  return [x / world.things.length, 0, y / world.things.length];
}

/**
 * Builds the scene for `world` and returns the handles the page drives it with.
 * `setView(target, zoom)` aims the camera and the shadow frustum; `setFigures(t)` puts every figure where
 * motion.js has it at time `t`, and `figurePose(i, t)` is where figure `i` is then.
 *
 * `things` is what stands on the map (the map's own add list by default). The page passes `things: []` and
 * `slots` (how many figures each kind's crowd can show) when a simulation is shown instead (src/show.js): then
 * the simulation's entities are what gets drawn, as they come.
 *
 * Every kind of figure gets a crowd (an empty crowd draws nothing), so any map can show any kind.
 */
export function buildScene(engine, world, { aspect, things = world.things, slots = 0, capacity = Math.max(64, things.length * 2) }) {
  const scene = engine.activeScene;
  scene.floor = { enabled: false };
  scene.fogDensity = 0; // the engine's legacy distance fog is on by default (0.025) and washed the map out

  const terrain = scene.createRootEntity('Terrain').addComponent(MeshRenderer);
  terrain.geometry = terrainGeometry(world);
  terrain.material = new PhysicalMaterial3D({ map: terrainTexture(world), roughness: 1, metalness: 0, specularIntensity: 0 });

  const bed = scene.createRootEntity('SeaBed').addComponent(MeshRenderer);
  bed.geometry = flatSquare(world.size, -3, 64); // well under the deepest terrain (-1), so the two never fight for depth
  bed.material = new PhysicalMaterial3D({ color: 0x0c4a6e, roughness: 1, metalness: 0 });

  const water = scene.createRootEntity('Water').addComponent(MeshRenderer);
  water.geometry = flatSquare(world.size, WATER_LEVEL, 64);
  water.material = new PhysicalMaterial3D({ color: 0x2f7fb8, roughness: 0.12, metalness: 0, opacity: 0.8, alphaMode: 'BLEND' });
  water.castShadow = false;

  const shapes = buildShapes();
  const batch = scene.createRootEntity('Things').addComponent(BatchedMeshRenderer3D).configure({
    material: new PhysicalMaterial3D({ color: 0xffffff, roughness: 0.8, metalness: 0 }),
    initialInstanceCapacity: capacity,
  });
  const geometryIds = new Map();
  /** The batch's geometry ids of a shape, added to the batch the first time the shape is drawn. */
  const shapeIds = (shape) => {
    let ids = geometryIds.get(shape);
    if (!ids) {
      ids = shapes[shape].map((part) => batch.addGeometry(part.geometry));
      geometryIds.set(shape, ids);
    }
    return ids;
  };
  const runs = runCells(things);
  for (const t of things) {
    if (t.shape === 'figure') continue; // drawn by the crowd below
    // a tree or a stone is turned any way; a wall, fence or door runs the way its neighbours are
    const joined = joinedShape(t.id, t.shape, Math.floor(t.x), Math.floor(t.y), runs);
    const shape = joined ?? t.shape;
    const yawRad = NATURAL.has(t.shape) ? turn(t.x, t.y) * Math.PI * 2 : joined ? 0 : runYaw(t.id, t.x, t.y, runs);
    const colors = tones(shapes[shape], t.colors);
    shapeIds(shape).forEach((id, i) => {
      batch.addInstance(id, { position: [t.x + 0.5, t.base, t.y + 0.5], yawRad, color: colors[i] });
    });
  }

  // The figures: one crowd draw for each kind of figure, every agent posed by motion.js (or by the simulation,
  // through src/show.js). A kind's mesh is painted from its own palette, which its crowd's material carries.
  const figures = world.things.filter((t) => t.shape === 'figure');
  const patrols = figures.map((f) => (f.rotation === undefined ? patrolOf(world, f) : null));
  // a thing the sheet turns (the menu scene's players) stands where it is, turned that way; the rest patrol
  const figurePose = (i, t) =>
    figures[i].rotation === undefined
      ? poseAt(world, figures[i], patrols[i], t + i * 2.3)
      : { position: [figures[i].x + 0.5, figures[i].base, figures[i].y + 0.5], yaw: yawOf(figures[i].rotation), clip: 'idle', phase: ((t + i * 0.9) / IDLE) % 1 };
  const crowds = new Map(); // kind -> { crowd, scale, slots }
  for (const kind of [...FIGURE_KINDS, ...BEAST_KINDS]) {
    // the people share one skeleton; each kind of animal has its own
    const figure = BEAST_KINDS.includes(kind) ? buildBeast(kind) : { ...buildFigure(kind), bones: BONES.length, evaluate: evaluateJointMatrix };
    const baked = bakeSkinnedCrowd3D({
      bindGeometry: figure.geometry,
      jointIndices: figure.jointIndices,
      jointWeights: figure.jointWeights,
      jointCount: figure.bones,
      clips: CLIPS.map((c) => ({ name: c.name, duration: c.duration, sampleFps: SAMPLE_FPS, loop: true })),
      evaluateJointMatrix: figure.evaluate,
      autoTimeAdvance: false, // every agent's phase is set below, frame by frame
    });
    const crowd = scene.createRootEntity(`Figures:${kind}`).addComponent(InstancedCrowdRenderer3D).configure({
      crowd: baked,
      capacity: slots > 0 ? slots : Math.max(1, figures.filter((f) => f.figure === kind).length),
      material: new PhysicalMaterial3D({ map: paletteTexture(figure.palette), roughness: 0.85, metalness: 0 }),
    });
    crowd.count = 0;
    const mine = figures.map((f, i) => (f.figure === kind ? i : -1)).filter((i) => i >= 0);
    crowds.set(kind, { crowd, scale: figure.scale, slots: mine });
  }
  const setFigures = (t) => {
    for (const entry of crowds.values()) {
      entry.slots.forEach((i, slot) => {
        const pose = figurePose(i, t);
        entry.crowd.setAgent(slot, { position: pose.position, yawRad: pose.yaw, color: 0xffffff, scale: entry.scale, clip: pose.clip, phase: pose.phase });
      });
      entry.crowd.count = entry.slots.length;
    }
  };
  setFigures(0);

  const cameraEntity = scene.createRootEntity('Camera');
  const camera = cameraEntity.addComponent(Camera);
  camera.fovDeg = VIEW.fovDeg;
  camera.near = 1;
  camera.far = 2500; // far enough to look at the whole of the 512-tile map

  // The light is set so that flat ground shows in the colour the sheet gives its terrain: a white sun from the
  // side, a fill (the engine's own), the neutral tone mapper (ACES shifted and greyed every colour). Measured
  // on eight terrains of the Archipelago map: each reads within 10 of the sheet's colour at a sun of 3.25; the
  // render check probes one terrain per map.
  scene.sky = { mode: 'gradient' };
  scene.environmentIntensity = 0.55; // engine 0.89.17's neutral fill; with 0.89.15 and before, whose fill was another, 0.15 gave the same picture
  scene.exposure = 1.0;
  scene.postProcessing = { toneMapping: 'neutral' };
  const sun = scene.createRootEntity('Sun').addComponent(DirectLight);
  sun.direction = [0.37, 0.77, -0.53]; // from the side, so that the camera does not look into its reflection
  sun.color = 0xffffff;
  sun.intensity = 3.25;
  sun.castShadow = true;
  scene.shadows = { enabled: true, cascades: 2, frustumSize: 48, near: 1, far: 220, focusTarget: [0, 0, 0] };

  let pose = null; // where the camera stands and what it looks at (the page's pointer maths reads it)
  const setView = (target, zoom = 1) => {
    pose = { ...cameraPose(target, aspect, zoom), target: [target[0], target[1], target[2]] };
    cameraEntity.transform.setPosition(pose.position[0], pose.position[1], pose.position[2]);
    camera.near = Math.max(1, pose.distance * 0.05); // far views need the near plane out, or the shore and the water fight for depth
    camera.lookAtTarget = [target[0], target[1], target[2]];
    scene.shadows.focusTarget = [target[0], target[1], target[2]];
    return pose;
  };
  setView(focusOf(world));

  return {
    scene,
    camera,
    get pose() {
      return pose;
    },
    batch,
    crowds,
    sun,
    setView,
    setFigures,
    figurePose,
    shapeIds,
    parts: (shape) => shapes[shape],
    counts: { instances: batch.instanceCount, geometries: batch.geometryCount, get shapes() { return geometryIds.size; }, agents: figures.length, kinds: new Set(figures.map((f) => f.figure)).size },
  };
}
