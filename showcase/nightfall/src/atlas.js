// The sprite atlas, embedded in the bundle (the images as data URLs, JSON as an object). It has two pages: the
// second holds the companions, so that no single texture grows past 4096 px.
import atlasUrl from '../assets/atlas.webp';
import atlasUrl1 from '../assets/atlas-1.webp';
import atlasJson from '../assets/atlas.json';

/** Decode the embedded atlas pages into canvases. Call once, before the game boots. */
export async function loadAtlas() {
  const pages = [];
  for (const url of [atlasUrl, atlasUrl1]) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d').drawImage(img, 0, 0);
    pages.push(canvas);
  }
  return pages;
}

let atlasCanvas = null;

/** Hand the decoded atlas to the scene before the game boots. */
export function setAtlasCanvas(canvas) {
  atlasCanvas = canvas;
}

/** The decoded atlas pages (canvases), for reading the pixels of a frame. */
export function atlasPages() {
  return atlasCanvas;
}

/**
 * Playback rates (frames per second) and frame events for the character clips, keyed `<character>/<clip>`.
 * Clip names, directions and frame counts are read from the atlas itself by the engine; only timing lives here.
 */
const SURVIVOR = {
  idle: { frameRate: 2.2 },
  walk: { frameRate: 8.5, events: { 1: 'footstep', 4: 'footstep' } },
  work: { frameRate: 12 },
  attack: { frameRate: 9.5 },
  shoot: { frameRate: 9 },
  die: { frameRate: 6.25 },
  swim: { frameRate: 5, events: { 0: 'footstep', 2: 'footstep' } }, // each stroke throws up a splash
};
const CLIPS = {};
for (const [clip, rule] of Object.entries(SURVIVOR)) CLIPS[`survivor/${clip}`] = rule;
for (const who of ['zombie', 'zombie_runner', 'zombie_brute', 'zombie_leader', 'zombie_guard', 'zombie_ghost']) {
  CLIPS[`${who}/attack`] = { frameRate: 4 / 0.45 }; // one strike
  CLIPS[`${who}/die`] = { frameRate: 4 / 0.7 }; // the fall, then gone
}
// A mender's "attack" is a heal: its clip plays over the whole cast.
CLIPS['zombie_healer/attack'] = { frameRate: 4 / 0.6 };
CLIPS['zombie_healer/die'] = { frameRate: 4 / 0.7 };
// The archer's "attack" is a shot: its clip plays over the whole wind-up, the arrow leaving as the draw is let go.
CLIPS['zombie_archer/attack'] = { frameRate: 4 / 0.7 };
CLIPS['zombie_archer/die'] = { frameRate: 4 / 0.7 };
// The villager moves like the survivor (only these four clips are baked).
for (const clip of ['idle', 'walk', 'attack', 'die']) CLIPS[`villager/${clip}`] = SURVIVOR[clip];
// The animals stand and graze, amble or charge, and bite. The tamed wolf is the wild wolf in another coat.
for (const who of ['wolf', 'wolf_ally', 'boar', 'crocodile']) {
  CLIPS[`${who}/idle`] = { frameRate: 2.5 };
  CLIPS[`${who}/walk`] = { frameRate: 8 };
  CLIPS[`${who}/attack`] = { frameRate: 4 / 0.45 };
  CLIPS[`${who}/die`] = { frameRate: 4 / 0.7 };
}
// The tool layers are actors of their own (`held/<tool>`). The game does not play them: the engine binds them to the
// survivor's current frame. They inherit the body's rates so that playing one directly (a debug close-up) is in step.
const INHERIT = { 'held/*': 'survivor' };

/**
 * Register the atlas texture and its frames on a scene, and compile its character clips into `scene.anims`:
 * `<character>/<clip>` plays in eight directions, so the game asks for a clip by name and a heading.
 * `scene.atlas` = { scale, frames, variants, texture }, `scene.spriteSize(name)` = size in world px (or null).
 */
export function registerAtlas(scene) {
  const tex = scene.textures.addAtlas('atlas', atlasCanvas, atlasJson);
  scene.anims.createFromAtlas('atlas', { clips: CLIPS, inheritFrom: INHERIT });
  const frames = atlasJson.frames;
  const variants = {};
  for (const name of Object.keys(frames)) {
    const v = /^env\/(.+)#(\d+)$/.exec(name);
    if (v) variants[v[1]] = Math.max(variants[v[1]] ?? 0, Number(v[2]) + 1);
  }
  const scale = atlasJson.scale;
  const sizes = new Map();
  scene.atlas = { scale, frames, variants, texture: tex };
  scene.spriteSize = (name) => {
    let s = sizes.get(name);
    if (s === undefined) {
      const f = frames[name];
      s = f ? { w: f.w / scale, h: f.h / scale } : null;
      sizes.set(name, s);
    }
    return s;
  };
}
