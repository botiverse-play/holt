// 孤岛守夜 v4 — the scene: state, rules and simulation. Rendering lives in render.js, the HUD in ui.js.
// World coordinates are ground pixels (x right-up on screen, y right-down); height is a third value where it matters.
import { Scene, buildSceneDigest, createSurfaceTree } from '@holtjs/stage';
import { SoaWorld, defineComponent } from '@holtjs/stage/ecs';
import { resolveCircleObstacles, resolveCircleAabb, arcSweepTouches, circleOverlapsCircle, knockbackDecay, stepKnockback } from '@holtjs/stage/hit';
import { FlowFieldGrid, findGridPath } from '@holtjs/stage/nav';
import { ParticlePool, JuiceController, PARTICLE_SPARKLE, PARTICLE_RECT, PARTICLE_BUBBLE, FADE_PUNCH } from '@holtjs/stage/particles';
import { buildStepGrassFoley, buildStepSandFoley, buildStepStoneFoley } from '@holtjs/stage/audio';
import { VIEW_W, VIEW_H, MONO, TILE, GRID, WORLD, ISO, CHAR_SCALE, MELEE_ARC, CLICK_MARK, ITEM_HOVER, ITEM_PAD } from './config.js';
import { ItemRegistry, InventoryContainer, RecipeRegistry, captureWorldDelta, applyWorldDelta, encodeWorldDeltaBytes, decodeWorldDeltaBytes } from '@holtjs/stage/world';
import { Sfx, hz } from './sfx.js';
import { generateWorld, mapById, MAPS, BIOME } from './world.js';
import { ITEMS, RECIPES, RECIPE_CATS, STRUCTURES, NODE_TYPES, FUEL, MOBS, CROP, DAY_LEN, PHASES, phaseAt, waveSize, waveLevel, mobHp, mobDmg, RIFTS, RIFT_RANGE, SIEGE_EVERY, LEADER_EVERY, LEVEL_CAP, xpForLevel, XP, xpForKill, xpForWave, UPGRADE, SCORCH_DPS, CHILL_SLOW, PALS, TAME_FOOD, RECRUIT_FOOD, FISHING, PIECES, RAFT, SHARK, WEATHER } from './data.js';
import { t, saveLang, getLang } from './i18n.js';
import { OBJECTIVES, YIELD, need, counts } from './objectives.js';
import { LEVELS, levelById, levelIndex } from './levels.js';
import { dist, clamp, isTouch } from './util.js';
import { pwa } from './pwa.js';
import { initRender, drawWorld } from './render.js';
import { atlasPages } from './atlas.js';
import { initUi, updateUi, uiPointerDown, uiPointerMove, uiMenuTap, showBanner, showToast, openModal, closeModal, refreshTexts, tipHover, BACK_KINDS, SLOT } from './ui.js';
import { makePad, stepPad } from './pad.js';
import { makeSave, parseSave } from './savefile.js';
import { openSavePanel } from './savepanel.js';


const PLAYER_R = 9;
const PLAYER_SPEED = 178;
const REACH = 26; // how far beyond a target's radius the player can work on it
const MELEE_REACH = 48;
const INV_SLOTS = 12; // the pack a run starts with
const BAG_MAX = 24; // …and what three hide bags make of it
const PLACE_RANGE = 360;
const RESPAWN_HP = 60; // health after waking at a shelter
const RESPAWN_SAFE = 3; // seconds nothing can hurt the survivor after waking
const RESPAWN_CLEAR = 170; // the dead this close to the shelter are thrown back and dazed when the survivor wakes
// Where the survivor steps out of the shelter: the first of these tiles with land under it (the open side faces the camera).
const RESPAWN_SPOTS = [[0, 1], [-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]];
const TECH_RANGE = 300;
const STATION_KIND = [null, 'workbench', 'forge']; // recipe tier → the engine's workstation kind
const SAVE_KEY = 'nightfall-v4-save';
const MAP_KEY = 'nightfall-v4-map';
const LEVEL_KEY = 'nightfall-v4-levels'; // the levels finished so far
const SETTINGS_KEY = 'nightfall-v4-settings';
const DEFAULT_SETTINGS = { sound: true, volume: 1, vibrate: true, markers: true };
const SWIM_SPEED = 0.55; // swimming is this much slower than walking
const DROP_DIST = 36; // a dropped stack lands this far from the survivor
const DROP_THROW = 240; // how far from the survivor a stack dragged out of the pack can be put down
const DROP_ARM = 46; // …and is picked up again only after the survivor has been this far away from it
const PICK_R = 26; // how near the survivor stands to take something from the ground
const DROP_CELL = { x: 60, y: 50 }; // the room one thing's picture takes on the screen (the widest is 57 px, the tallest 48)
/**
 * How far apart two points of the ground are on the screen, in picture-widths (the view is turned by `ISO.yaw` and
 * tilted by `ISO.pitch`): 1 or more means that two pictures standing there do not overlap.
 */
function apart(x1, y1, x2, y2) {
  const c = Math.cos(ISO.yaw);
  const s = Math.sin(ISO.yaw);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const across = (dx * c + dy * s) * ISO.zoom;
  const down = (-dx * s + dy * c) * Math.sin(ISO.pitch) * ISO.zoom;
  return Math.max(Math.abs(across) / DROP_CELL.x, Math.abs(down) / DROP_CELL.y);
}

const HEAVY_TOOL_BONUS = 2; // an axe or a pick in hand hits the dead for this many times its damage, and a guard's plate does not turn it
const PICK_STEP = 10; // how near he walks to a thing he was told to fetch (what he passes on the way is swept up from PICK_R away)
const PICK_ARM = 44; // …and how far the hand reaches for something he cannot walk up to (it lies inside a wall or a rock)
const STEP_MAX = 4; // a body never moves further than this in one go, so that nothing is skipped over
const FENCE_HALF = 7; // half the thickness of a fence's post and rails
const WORK_IMPACT = 0.64; // where in the 6-frame work clip the tool meets its target: the hand is down from frame 3 on
const BOW_SPEED = 640; // px/s of an arrow the survivor looses
const BOW_RELEASE = 0.5; // where in the 4-frame shoot clip the string is let go: the drawn frame ends there
const ARCHER_KIND = MOBS.findIndex((m) => m.archer);
const LEADER_KIND = MOBS.findIndex((m) => m.leader);
const GUARD_KIND = MOBS.findIndex((m) => m.armor);
const HEALER_KIND = MOBS.findIndex((m) => m.healer);
const GHOST_KIND = MOBS.findIndex((m) => m.ghost);
const WOLF_KIND = MOBS.findIndex((m) => m.tame);
const VILLAGER_KIND = MOBS.findIndex((m) => m.ally);
const nodeId = (n) => `n${n.tx}_${n.ty}`;

const ZPos = defineComponent('ZPos', { x: 'f32', y: 'f32' });
const ZVel = defineComponent('ZVel', { vx: 'f32', vy: 'f32', kx: 'f32', ky: 'f32' });
const ZStat = defineComponent('ZStat', {
  hp: 'f32', r: 'f32', speed: 'f32', dmg: 'f32', cd: 'f32', flash: 'f32', poison: 'f32', burn: 'f32', anim: 'f32', atk: 'f32',
  kind: 'u8', dir: 'u8', mode: 'u8', hx: 'f32', hy: 'f32', wx: 'f32', wy: 'f32', wait: 'f32', stun: 'f32', rage: 'f32',
  lvl: 'u8', // the creature's level: scales its health, its blows and what it is worth
  fired: 'u8', // an archer in its wind-up: has the arrow of this draw left yet?
  buff: 'u8', // roused by a leader this step (it moves and hits harder)
  scorch: 'f32', // seconds it stays alight after a fire tower's arrow
  chill: 'f32', // seconds it stays slowed after an ice tower's arrow
  cast: 'f32', // a mender: seconds until its next heal
  stance: 'u8', // a companion: 0 follows the survivor, 1 stays where it was told to
  hurt: 'f32', // a companion: seconds since it last took a blow (it mends after a while)
  fed: 'f32', // a wolf: seconds of food left (it follows only while it is fed)
});

/** Facing direction index 0..7 for a ground vector (matches the baker: d × 45° from +X toward +Y). */
const dir8 = (fx, fy) => ((Math.round(Math.atan2(fy, fx) / (Math.PI / 4)) % 8) + 8) % 8;

/** Letterbox the fixed 1280x720 view into the window. */
function fitCanvas(canvas) {
  if (!canvas.style) return; // a headless canvas has no page to fit into
  canvas.style.width = `${VIEW_W}px`;
  canvas.style.height = `${VIEW_H}px`;
  const stageEl = canvas.parentElement;
  // The game is landscape. A touch screen held upright gets the stage turned a quarter, so that it fills the screen
  // sideways instead of sitting as a strip in the middle; anything else is letterboxed as before. The room the stage
  // has is the window less what the page keeps clear of a notch or a rounded corner (see #stage in nightfall.html).
  const fit = () => {
    const css = stageEl && window.getComputedStyle ? window.getComputedStyle(stageEl) : null;
    const px = (v) => (css ? parseFloat(v) || 0 : 0);
    const w = Math.max(1, window.innerWidth - px(css?.paddingLeft) - px(css?.paddingRight));
    const h = Math.max(1, window.innerHeight - px(css?.paddingTop) - px(css?.paddingBottom));
    const turned = h > w && isTouch();
    const k = Math.min((turned ? h : w) / VIEW_W, (turned ? w : h) / VIEW_H);
    stageEl?.classList.toggle('turned', turned);
    canvas.style.transform = turned ? `rotate(90deg) scale(${k})` : `scale(${k})`;
  };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  // While the stage is turned, a pointer position on screen is not where the game draws: the event is stopped on its
  // way in and a copy with the position mapped into the turned stage is sent to the canvas instead.
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    window.addEventListener(type, (e) => {
      if (!stageEl?.classList.contains('turned') || !e.isTrusted) return; // the copy made here is not remapped again
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      e.stopImmediatePropagation();
      canvas.dispatchEvent(new PointerEvent(e.type, {
        bubbles: true, cancelable: true, composed: true, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary,
        clientX: cx + (VIEW_H / VIEW_W) * (e.clientY - cy), clientY: cy - (VIEW_W / VIEW_H) * (e.clientX - cx),
        button: e.button, buttons: e.buttons, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey,
      }));
    }, true);
  }
}

/** A thing that can be worked on: standing, or the stump of a tree (which the axe clears). */
const workable = (n) => !n.gone && !n.def.decor && (!n.empty || n.def.empty === 'stump');

function makePlayer(x, y, bag) {
  return {
    x, y, r: PLAYER_R, face: 0, dir: 2, moving: false, stride: 0, stepT: 0,
    hp: 100, hunger: 100,
    bag, get inv() { return this.bag.slots; }, hand: -1, armor: null, // `armor` is the armor slot: what is worn there
    order: null, path: null, pathI: 0, pathKey: '', stuckT: 0,
    swingT: 0, swingDur: 0.4, swingHit: true, swingKind: '', workT: 0, useCd: 0, shotAt: null,
    hurtT: 0, dead: false, swim: false, raft: false,
  };
}

export class Nightfall extends Scene {
  constructor() {
    super({ key: 'nightfall' });
  }

  create() {
    const q = new URLSearchParams(window.location.search);
    window.__game = this;
    // The screen or the install state changing (the banner's buttons, the browser's own controls) redraws the settings page.
    pwa.onChange(() => this.pwaChanged());
    // Logical 1280x720 on a DPR-scaled backing canvas (the engine's HiDPI camera recipe), letterboxed to the window.
    this.dpr = this.cameras.main.configureHiDpi(this.scale, VIEW_W, VIEW_H, window.devicePixelRatio || 1, 2);
    fitCanvas(this.game.canvas);
    this.seed = Number(q.get('seed') ?? 20261203);
    let savedMap = null;
    try { savedMap = localStorage.getItem(MAP_KEY); } catch { /* storage unavailable */ }
    // A level (the campaign) brings its own map and its own chain of objectives; without one it is free play.
    const lvl = levelById(q.get('level'));
    this.levelId = lvl ? lvl.id : null;
    this.mapId = lvl ? lvl.map : mapById(q.get('map') ?? savedMap ?? 'island').id;
    this.settings = { ...DEFAULT_SETTINGS };
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')); } catch { /* storage unavailable */ }
    this.hold = null; // a finger resting on a pack slot (see uiPointerDown)
    this.press = null; // a pointer pressed on a pack slot: it acts when lifted (a click uses the slot, a drag out of it drops it)
    this.slotMenu = null; // the menu a finger held on a pack slot opens over it
    this.clickMark = null; // where the last order was given: { x, y, t } (see markOrder)
    this.world = generateWorld(this.seed, this.mapId);
    this.rand = this.world.rand;
    this.nodes = this.world.nodes;
    this.buckets = new Array(GRID * GRID).fill(null);
    for (const n of this.nodes) {
      n.r = n.def.r;
      (this.buckets[n.ty * GRID + n.tx] ??= []).push(n);
    }
    this.structures = [];
    this.structSeq = 0;
    this.ground = [];
    this.shots = [];
    this.fishing = null; // the line that is out: { x, y, state: 'cast' | 'wait' | 'bite', t, biteAt }
    this.corpses = []; // the dead, briefly: they play their fall before they are gone
    this.day = 1;
    this.dayT = 0;
    this.elapsed = 0;
    this.kills = 0;
    this.deaths = 0;
    this.safeT = 0;
    this.wave = 0; // nights called so far: the next night is wave + 1
    this.xp = 0;
    this.level = 1;
    this.rifts = []; // where the dead come out tonight: { x, y, open, n }
    this.met = new Set(); // kinds of the dead already met this run (the first of each is announced)
    this.siege = new FlowFieldGrid({ cols: GRID, rows: GRID, cellSize: TILE, free: new Uint8Array(GRID * GRID), maxTargets: 1 }); // leads to the camp
    this.siegeAt = -1e9;
    this.hungryWarned = false;
    this.nightSpawned = 0;
    this.spawnT = 0;
    this.leaderDue = false; // tonight's wave brings a leader
    this.obj = { i: 0, n: 0 }; // the current step of the objective chain, and how far along it is
    this.objectives = lvl ? lvl.steps : OBJECTIVES; // the chain being followed: a level's, or the long one of free play
    this.waveBase = lvl ? lvl.base : 0; // a level's nights are counted from here
    this.wonNext = null; // the level offered after this one is won
    this.ever = {}; // what has happened, by kind: so a step that was done early is skipped at once
    this.objTarget = null;
    this.objTargetAt = -1e9;
    this.mode = 'title';
    this.phase = 'day';
    this.weather = 'clear'; // what the sky is doing today
    this.weatherNext = 'clear'; // what it does tomorrow, rolled at each dawn
    this.wet = 0; // how hard it is raining right now, easing toward the weather's `drops`
    this.boltT = 0; // seconds until the next bolt of a storm
    this.bolt = null; // the bolt being drawn: { x, y, t }
    this.flashT = 0; // how much of the lightning's flash is left
    this.thunderT = 0; // seconds until the thunder that follows a bolt
    this.rainBed = 0; // the level the rain's sound is at
    this.vseed = 0x2f6e2b1; // the seed of `vrand`
    this.mouse = { x: VIEW_W / 2, y: VIEW_H / 2, inside: false, touch: false };
    this.showMap = true;
    this.maskDirty = true;
    this.placing = null;
    this.placingMade = false; // the thing being placed was made for it (a chest), and is not in the pack
    this.openChest = null;
    this.hover = null;
    this.fullWarnAt = -1e9;
    this.lastToast = '';
    // Items, recipes and containers come from the engine's world module: one registry, one recipe table.
    this.items = new ItemRegistry().registerAll(Object.entries(ITEMS).map(([id, d]) => ({ id, name: d.name, maxStack: d.stack, ...(d.tool ? { maxUses: d.tool.dur } : {}) })));
    this.recipes = new RecipeRegistry().registerAll(RECIPES.map((r) => ({
      id: r.id, stationKind: STATION_KIND[r.tech] ?? null,
      inputs: Object.entries(r.cost).map(([itemId, count]) => ({ itemId, count })),
      outputs: [{ itemId: r.id, count: r.out }],
    })));
    this.player = makePlayer(this.world.spawn.x, this.world.spawn.y, new InventoryContainer(this.items, INV_SLOTS));
    this.addItem('corn_seeds', 3); // enough to start a farm
    if (lvl) for (const [id, n] of Object.entries(lvl.kit ?? {})) this.addItem(id, n); // what a level starts with

    this.particles = new ParticlePool({ capacity: 1200 });
    this.juice = new JuiceController({ level: 2, shakePx: [0, 3, 6] });
    this.surfaces = createSurfaceTree();
    this.sfx = new Sfx();
    this.soundsLoaded = false;
    this.pad = makePad(); // a gamepad, when one is connected
    this.flow = new FlowFieldGrid({ cols: GRID, rows: GRID, cellSize: TILE, free: new Uint8Array(GRID * GRID), maxTargets: 1 });
    // The living walk their own field: the dead's, with the doors open.
    this.flowAlly = new FlowFieldGrid({ cols: GRID, rows: GRID, cellSize: TILE, free: new Uint8Array(GRID * GRID), maxTargets: 1 });
    this.structAt = new Array(GRID * GRID).fill(null); // the structure standing on each tile, if any
    this.roadMask = new Uint8Array(GRID * GRID); // the tiles paved with a stone path
    this.tileOk = (tx, ty) => this.world.tileOk(tx, ty, true); // what the survivor's own walks may cross
    this.navCell = -1;
    this.navAt = -1e9;
    this.navDirty = true;
    this.zworld = new SoaWorld(128);
    this.zpos = this.zworld.store(ZPos);
    this.zvel = this.zworld.store(ZVel);
    this.zstat = this.zworld.store(ZStat);
    this.zCap = this.zworld.capacity;
    this.tmp = { x: 0, y: 0 };
    this.tmp2 = { x: 0, y: 0 };
    this.sep = { x: 0, y: 0 };
    this.flowOut = [0, 0];
    this.solids = [];
    this.palRoutes = new Map(); // how each companion goes round what bars its way to its foe (by entity)
    this.pops = []; // floating damage numbers
    this.impacts = []; // flashes where blows landed
    this.kick = { x: 0, y: 0 }; // camera kick, in screen px
    this.hurtFlash = 0;
    this.sharks = []; // the sharks hunting the swimmer: none until one comes
    this.sharkCalm = 0; // seconds before the next shark may come
    this.dropMasks = new Map(); // the pixels of each kind of thing on the ground, for telling which one a click is on

    this.world.reveal(this.player.x, this.player.y, 6);
    this.syncNav();
    initRender(this);
    initUi(this);
    this.spawnAnimals();
    this.spawnCastaways();
    this.initInput();
    this.applySettings();
    this.updateCamera(0, true);
    if (q.get('autostart')) this.start();
    else openModal(this, 'title');
  }

  // =================================================================== particles (ground x, y and height z)

  /** A burst of chips flying out and up from a point `z` px above the ground. */
  burst(x, y, z, { count = 6, speed = 80, up = 70, color, color2, size = 2.4, life = 0.45, shape = PARTICLE_RECT }) {
    for (let i = 0; i < count; i++) {
      const a = this.rand() * 6.283;
      const s = speed * (0.35 + this.rand() * 0.65);
      this.particles.spawn({
        x, y, z: z + this.rand() * 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: up * (0.4 + this.rand() * 0.8),
        gravityZ: 240, life: life * (0.7 + this.rand() * 0.6), color: this.rand() < 0.5 ? color : color2 ?? color, size, shape, fade: FADE_PUNCH,
      });
    }
  }

  /** One soft puff of dust that swells and fades. */
  puff(x, y, z, { life = 0.5, color, size = 8, alpha = 0.5, grow = 20 }) {
    this.particles.spawn({ x, y, z, life, color, size, alpha, grow, shape: PARTICLE_BUBBLE, fade: FADE_PUNCH });
  }

  /** A number that floats up from a hit. */
  pop(x, y, z, text, color = 0xffffff, big = false) {
    this.pops.push({ x, y, z, text, color, big, t: 0 });
    if (this.pops.length > 24) this.pops.shift();
  }

  /** A flash where a blow landed. */
  impact(x, y, z, color = 0xffffff) {
    this.impacts.push({ x, y, z, color, t: 0 });
    if (this.impacts.length > 16) this.impacts.shift();
  }

  /** A short camera kick along a ground direction (the survivor's facing). */
  kickDir(face, px) {
    this.kick.x += (Math.cos(face) + Math.sin(face)) * 0.7071 * px;
    this.kick.y += (Math.sin(face) - Math.cos(face)) * 0.3536 * px;
  }

  // =================================================================== lifecycle

  start({ fresh = false } = {}) {
    this.mode = 'play';
    closeModal(this);
    if (fresh) this.clearSave();
    const resumed = !fresh && !this.started && this.loadRun(); // the first start continues a saved run, when there is one
    this.started = true;
    const lvl = levelById(this.levelId);
    if (lvl) showBanner(this, t('banner.level', { n: levelIndex(lvl.id) + 1, name: t(`lvl.${lvl.id}`) }), t(`obj.${this.objectives[0].id}`));
    else showBanner(this, t('banner.day', { day: this.day }), t(resumed ? 'banner.resumed' : 'banner.daySub'));
    this.announceObjective(true);
  }

  /** Change one setting, remember it, and make it take effect. */
  setSetting(key, value) {
    this.settings[key] = value;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch { /* storage unavailable */ }
    this.applySettings();
  }

  /** The screen or the install state changed: the settings page shows what they are now. */
  pwaChanged() {
    if (this.modal?.kind === 'settings') openModal(this, 'settings', this.modal.back ?? 'pause', true);
  }

  applySettings() {
    this.sfx.muted = !this.settings.sound;
    this.sfx.volume = this.settings.volume ?? 1;
    if (this.rainBed) this.sfx.bed('rain', this.rainBed); // a bed already playing takes the new level at once
  }

  /** An island's name in the current language. */
  mapName(id) {
    return MAPS.find((m) => m.id === id)?.name[getLang()] ?? id;
  }

  /** What the saved run says about itself, for the menu: its island, day and survivor level. Null when there is none. */
  savedRun() {
    if (typeof localStorage === 'undefined') return null;
    try {
      const text = localStorage.getItem(SAVE_KEY);
      if (!text) return null;
      const bin = atob(text);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const snap = decodeWorldDeltaBytes(bytes);
      const pl = snap.spawnedOrModifiedEntities.find((e) => e.id === 'player');
      const mapId = localStorage.getItem(MAP_KEY) ?? this.mapId;
      if (!pl || !MAPS.some((m) => m.id === mapId)) return null;
      return { mapId, day: snap.dayCount, level: pl.state.level ?? 1 };
    } catch {
      return null;
    }
  }

  /** The menu's first button: back to the run in hand (the menu was opened from pause), or on with the saved one. */
  continueRun() {
    if (this.started) {
      this.mode = 'play';
      closeModal(this);
      return true;
    }
    const save = this.savedRun();
    if (!save) {
      this.toast(t('menu.noSave'));
      return false;
    }
    // The save lies on another island, or a level is loaded: free play is where it continues.
    if (this.levelId || save.mapId !== this.mapId) this.goto({ map: save.mapId, autostart: true });
    else this.start();
    return true;
  }

  /** A fresh free-play run on an island. It replaces the saved run (or the one in hand), so the menu asks first. */
  newGame(mapId = this.mapId, asked = false) {
    if (!asked && (this.started || this.savedRun())) {
      const save = this.savedRun();
      const lines = [];
      if (this.started) lines.push(t('confirm.inHand'));
      if (save) lines.push(t('confirm.new', { map: this.mapName(save.mapId), day: save.day, lv: save.level }));
      openModal(this, 'confirm', 'title', false, { lines, act: () => this.newGame(mapId, true) });
      return;
    }
    if (this.started || this.levelId || mapId !== this.mapId) {
      // The world is generated at start-up: a run in hand, a level or another island is left by loading the page.
      this.clearSave();
      this.goto({ map: mapId, autostart: true });
      return;
    }
    this.start({ fresh: true });
  }

  /** Load the page onto an island or a level: the world is generated at start-up, so this is a reload. */
  goto({ map = null, level = null, autostart = false }) {
    const url = new URL(window.location.href);
    if (map) {
      url.searchParams.set('map', map);
      url.searchParams.delete('level');
      try { localStorage.setItem(MAP_KEY, map); } catch { /* storage unavailable */ }
    }
    if (level) {
      url.searchParams.set('level', level);
      url.searchParams.delete('map');
    }
    if (autostart) url.searchParams.set('autostart', '1');
    else url.searchParams.delete('autostart');
    window.location.href = url.toString();
  }

  /** A short buzz on a phone, when the player wants it. */
  buzz(ms) {
    if (!this.settings.vibrate) return;
    if (typeof navigator !== 'undefined') navigator.vibrate?.(ms);
    // A pad rumbles for the same things a phone does.
    try {
      const done = this.pad?.device?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: 0.7, weakMagnitude: 0.4 });
      done?.catch?.(() => {});
    } catch { /* this pad cannot rumble */ }
  }

  /** Leave the settings or the help page for wherever it was opened from. */
  modalBack() {
    openModal(this, this.modal?.back ?? 'title');
  }

  pause() {
    if (this.mode !== 'play') return;
    this.mode = 'pause';
    this.saveRun();
    openModal(this, 'pause');
  }

  resume() {
    if (this.mode !== 'pause') return;
    this.mode = 'play';
    closeModal(this);
  }

  /**
   * The survivor's health reached zero. With a shelter standing this is a fall, not the end: the run waits on a dialog
   * until they wake there. Without one the run is over and the save is gone, as before.
   */
  die() {
    this.player.dead = true;
    this.deadT = 0;
    if (this.findShelter()) {
      this.mode = 'down';
      this.deaths++;
      openModal(this, 'down');
    } else {
      this.mode = 'over';
      if (!this.levelId) this.clearSave(); // a level run is not saved, and must not take the free-play save with it
      openModal(this, 'over');
    }
  }

  // =================================================================== waves, levels

  /** Health a survivor of this level can have. */
  maxHp() {
    return 100 + 5 * (this.level - 1);
  }

  /** What this level adds to every blow the survivor lands. */
  damageMul() {
    return 1 + 0.04 * (this.level - 1);
  }

  /** Experience: levels raise health and damage, and a level-up heals to full. */
  gainXp(n) {
    if (!(n > 0) || this.mode !== 'play') return;
    this.xp += n;
    while (this.level < LEVEL_CAP && this.xp >= xpForLevel(this.level)) {
      this.xp -= xpForLevel(this.level);
      this.level++;
      this.player.hp = this.maxHp();
      this.toast(t('toast.levelUp', { n: this.level }), 3200);
      this.sfx.play('craft', { vol: 0.6 });
      this.burst(this.player.x, this.player.y, 30, { count: 18, speed: 120, up: 120, color: 0xffe066, color2: 0xffffff, size: 2.6, life: 0.6, shape: PARTICLE_SPARKLE });
    }
    if (this.level >= LEVEL_CAP) this.xp = 0;
  }

  /** Seconds until night falls; 0 while it is night. */
  timeToNight() {
    return this.phase === 'night' ? 0 : Math.max(0, PHASES[2].from - this.dayT);
  }

  /** How many of the dead of the current wave are still to come or still standing. */
  waveLeft() {
    if (this.phase !== 'night') return 0;
    let alive = 0;
    for (let s = 0; s < this.zworld.count; s++) if (MOBS[this.zstat.kind[s]].undead) alive++;
    return waveSize(this.wave + this.waveBase) - this.nightSpawned + alive;
  }

  /** The leader abroad tonight, if any: its health, its level and where it stands. */
  leaderInfo() {
    for (let s = 0; s < this.zworld.count; s++) {
      const def = MOBS[this.zstat.kind[s]];
      if (!def.leader) continue;
      const lvl = this.zstat.lvl[s] || 1;
      return { hp: Math.max(0, this.zstat.hp[s]), max: def.hp * mobHp(lvl), lvl, x: this.zpos.x[s], y: this.zpos.y[s] };
    }
    return null;
  }

  /** Skip what is left of the day: the night, and the wave it brings, starts now. */
  callNight() {
    if (this.mode !== 'play' || this.phase === 'night' || this.modal) return false;
    this.dayT = PHASES[2].from;
    this.phase = 'night';
    this.onPhase('night');
    return true;
  }

  /** What the dead besiege: the building nearest to the survivor, or null when nothing is built. */
  campPoint() {
    const p = this.player;
    let best = null;
    for (const s of this.structures) {
      if (s.dead) continue;
      if (!best || dist(s.x, s.y, p.x, p.y) < dist(best.x, best.y, p.x, p.y)) best = s;
    }
    return best ? { x: best.x, y: best.y } : null;
  }

  /** Choose where tonight's rifts open: around the camp, on open land, one in each of three directions. */
  stirRifts() {
    const c = this.campPoint() ?? { x: this.player.x, y: this.player.y };
    const out = [];
    const a0 = this.rand() * 6.283;
    for (let i = 0; i < RIFTS; i++) {
      for (let tries = 0; tries < 30; tries++) {
        const a = a0 + (i / RIFTS) * 6.283 + (tries ? (this.rand() - 0.5) * 1.4 : 0);
        const d = RIFT_RANGE[0] + this.rand() * (RIFT_RANGE[1] - RIFT_RANGE[0]);
        const x = c.x + Math.cos(a) * d;
        const y = c.y + Math.sin(a) * d;
        if (x < 80 || y < 80 || x > WORLD - 80 || y > WORLD - 80) continue;
        if (!this.world.isLand(x, y) || this.world.blocked[Math.floor(y / TILE) * GRID + Math.floor(x / TILE)]) continue;
        if (out.some((r) => dist(r.x, r.y, x, y) < 150) || dist(x, y, this.player.x, this.player.y) < 150) continue;
        if (this.structures.some((s) => !s.dead && dist(s.x, s.y, x, y) < 80)) continue;
        out.push({ x, y, open: false, n: 0 });
        break;
      }
    }
    this.rifts = out;
  }

  /** The nearest shelter still standing, or null. */
  findShelter() {
    const p = this.player;
    let best = null;
    for (const s of this.structures) {
      if (s.dead || !s.def.shelter) continue;
      if (!best || dist(s.x, s.y, p.x, p.y) < dist(best.x, best.y, p.x, p.y)) best = s;
    }
    return best;
  }

  /** Wake at the shelter after a fall: same day, same pack. The dead around it are thrown back and dazed. */
  respawn() {
    if (this.mode !== 'down') return;
    const shelter = this.findShelter();
    if (!shelter) { // nothing can be built while the survivor is down, but never wake with nowhere to wake
      this.mode = 'over';
      if (!this.levelId) this.clearSave();
      openModal(this, 'over');
      return;
    }
    const p = this.player;
    p.dead = false;
    p.hp = Math.min(RESPAWN_HP, this.maxHp());
    p.hunger = Math.max(20, p.hunger - 15);
    p.order = null;
    p.path = null;
    p.pathKey = '';
    p.workT = 0;
    p.swingT = 0;
    p.hurtT = 0;
    p.moving = false;
    if (this.openChest) this.closeChest();
    this.cancelPlacing();
    const spot = RESPAWN_SPOTS.map(([dx, dy]) => [shelter.x + dx * TILE, shelter.y + dy * TILE])
      .find(([x, y]) => this.world.isLand(x, y) && this.world.isLand(shelter.x + (x - shelter.x) * 0.55, shelter.y + (y - shelter.y) * 0.55));
    if (spot) {
      p.x = spot[0];
      p.y = spot[1];
    } else {
      p.x = shelter.x;
      p.y = shelter.y + shelter.r + p.r + 4;
    }
    this.movePlayer(0, 0); // out of anything solid that stands on the spot
    this.safeT = RESPAWN_SAFE;
    for (let s = 0; s < this.zworld.count; s++) {
      const d = dist(this.zpos.x[s], this.zpos.y[s], p.x, p.y);
      if (d > RESPAWN_CLEAR) continue;
      const nx = d > 1 ? (this.zpos.x[s] - p.x) / d : 1;
      const ny = d > 1 ? (this.zpos.y[s] - p.y) / d : 0;
      this.zvel.kx[s] = nx * 260;
      this.zvel.ky[s] = ny * 260;
      this.zstat.stun[s] = Math.max(this.zstat.stun[s], 3);
    }
    this.mode = 'play';
    closeModal(this);
    this.updateCamera(0, true);
    showBanner(this, t('banner.respawn'), t('banner.respawnSub'));
    this.saveRun();
  }

  restart() {
    this.goto({ autostart: true });
  }

  modalAction() {
    if (!this.modal) return;
    if (this.modal.kind === 'title') { if (this.started || this.savedRun()) this.continueRun(); else this.newGame(); } // Enter: go on with what there is
    else if (this.modal.kind === 'confirm') this.confirm?.act?.();
    else if (this.modal.kind === 'pause') this.resume();
    else if (this.modal.kind === 'down') this.respawn();
    else if (this.modal.kind === 'over') this.restart();
    else if (this.modal.kind === 'won') this.nextLevel();
    else this.modalBack(); // settings, help
  }

  toast(message, ms) {
    this.lastToast = message;
    showToast(this, message, ms);
  }

  /** A toast from a table key. The lookup lives here, away from the long methods whose own `x` and `y` the bundler
   *  may give the same name as the `t` import. */
  say(key, ms, params) {
    this.toast(t(key, params), ms);
  }

  // =================================================================== input

  initInput() {
    this.input.keyboard?.on('keydown', (e) => this.onKeyDown(e));
    // Semantic bindings for anything that drives the game without a DOM (headless timelines, replays).
    this.game.kernel.actions
      .bind('left', ['KeyA', 'ArrowLeft']).bind('right', ['KeyD', 'ArrowRight'])
      .bind('up', ['KeyW', 'ArrowUp']).bind('down', ['KeyS', 'ArrowDown'])
      .bind('act', ['Space', 'KeyJ']);
    this.input.on('pointermove', (p) => this.onPointerMove(p));
    this.input.on('pointerdown', (p) => this.onPointerDown(p));
    this.input.on('pointerup', () => this.onPointerUp());
    // The pointer left the page: nothing is under it any more, so nothing is lit up.
    this.input.on('gameout', () => { this.mouse.inside = false; });
    this.game.canvas.addEventListener?.('contextmenu', (e) => e.preventDefault());
  }

  onKeyDown(e) {
    this.sfx.unlock();
    this.loadSounds();
    if (this.savePanel) return; // the keys are going into the save panel's text field
    if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    if (this.modal) {
      // Space is the attack key: mashing it over a death screen must not restart the run.
      if (e.code === 'Enter' || (e.code === 'Space' && this.modal.kind === 'title')) this.modalAction();
      else if (e.code === 'Escape' && this.modal.kind === 'pause') this.resume();
      else if (e.code === 'Escape' && BACK_KINDS.includes(this.modal.kind)) this.modalBack();
      return;
    }
    if (e.code === 'Escape') {
      if (this.placing) this.cancelPlacing();
      else if (this.openChest) this.closeChest();
      else this.pause();
      return;
    }
    if (e.code === 'KeyM') {
      this.setSetting('sound', !this.settings.sound);
      this.toast(t(this.settings.sound ? 'toast.unmuted' : 'toast.muted'));
    }
    if (e.code === 'KeyT') this.toggleDigest();
    if (e.code === 'KeyR' && e.shiftKey) { this.clearSave(); this.restart(); return; }
    if (this.mode !== 'play') return;
    if (e.code === 'Space' || e.code === 'KeyJ') this.smartAction();
    else if (/^Digit[0-9]$/.test(e.code)) this.useSlot(e.code === 'Digit0' ? 9 : Number(e.code.slice(5)) - 1, e.shiftKey);
    else if (e.code === 'Minus') this.useSlot(10, e.shiftKey);
    else if (e.code === 'Equal') this.useSlot(11, e.shiftKey);
    else if (e.code === 'KeyQ') this.cancelPlacing();
    else if (e.code === 'KeyC') this.craftCat = (this.craftCat + 1) % RECIPE_CATS.length;
    else if (e.code === 'KeyN') this.showMap = !this.showMap;
    else if (e.code === 'KeyF') this.toggleAllStances();
  }

  onPointerMove(p) {
    const x = p.x / this.dpr;
    const y = p.y / this.dpr;
    this.mouse.x = x;
    this.mouse.y = y;
    this.mouse.inside = true;
    this.mouse.touch = p.event?.pointerType === 'touch'; // a finger has nothing to hover with
    // The layer listens to the browser's pointer itself. The pointers the game makes up (the pad's, and the ones the
    // offline bots move) are told to it here, in game pixels; a real pointer is told twice, which changes nothing.
    if (!p.isDown) this.tooltips.setPointer(x, y, p.event?.pointerType === 'gamepad' ? 'gamepad' : 'mouse');
    if (p.event?.pointerType !== 'gamepad') this.pad.cursor.visible = false; // a real pointer takes the screen back
    // A finger that slides off the slot it was holding is no longer holding it.
    if (this.hold && !this.hold.fired && Math.hypot(x - this.hold.x, y - this.hold.y) > 14) this.endHold();
    if (this.press) {
      this.press.x = x;
      this.press.y = y;
      if (!this.press.moved && Math.hypot(x - this.press.x0, y - this.press.y0) > 10) {
        this.press.moved = true; // out of the slot: the stack is being dragged
        this.endHold();
      }
    }
    if (this.mode !== 'play' || this.modal || uiPointerMove(this, x, y) || this.placing) {
      this.hover = null;
      tipHover(this, null);
      return;
    }
    const { hit, hint } = this.hoverAt(x, y);
    this.hover = hint;
    tipHover(this, hit);
  }

  onPointerDown(p) {
    this.sfx.unlock();
    this.loadSounds();
    const x = p.x / this.dpr;
    const y = p.y / this.dpr;
    this.mouse.x = x;
    this.mouse.y = y;
    this.mouse.touch = p.event?.pointerType === 'touch';
    this.tooltips.hide(); // a click puts the tooltip away at once
    if (this.modal) {
      for (const b of this.modal.buttons ?? []) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) b.onClick();
      return;
    }
    if (this.mode !== 'play') return;
    const menu = this.slotMenu;
    this.slotMenu = null;
    if (menu && uiMenuTap(this, menu, x, y)) return; // a tap on the menu over a pack slot; any other tap only closes it
    this.endHold();
    this.press = null;
    if (uiPointerDown(this, x, y, p.button === 0, p.event?.pointerType === 'touch', !!p.event?.shiftKey)) return; // a right-click on the hotbar drops the stack
    if (this.fishing) {
      // While the line is out, a click is for the rod: it strikes at a bite, and reels in otherwise.
      if (p.button === 2) this.reelIn();
      else this.strike();
      return;
    }
    if (p.button === 2) {
      this.cancelPlacing();
      if (this.openChest) this.closeChest();
      return;
    }
    // Screen → ground through the 2.5D camera (the exact inverse of the projection the sprites were baked with).
    const g = this.cam25.screenToGround(x, y, 0, this.tmp2);
    const wx = g.x;
    const wy = g.y;
    if (this.placing) {
      this.tryPlace(wx, wy);
      return;
    }
    const hit = this.pickAt(x, y);
    // An axe in the hand takes a building piece back down: hold the pointer on it. A short click is left alone, so
    // that clicking a path to walk on it does not pull it up.
    const under = this.structAt[Math.floor(wy / TILE) * GRID + Math.floor(wx / TILE)];
    const piece = hit ? (hit.kind === 'struct' && (hit.s.def.piece || hit.s.id === 'chest') ? hit.s : null) : under && (under.def.piece || under.id === 'chest') ? under : null;
    if (piece && this.handTool()?.kind === 'axe') {
      this.hold = { x, y, fired: false, timer: setTimeout(() => { this.setOrder({ kind: 'struct', s: piece, take: true }); }, PIECES.hold * 1000) };
    }
    // With the raft in hand, a click that means crossing water is a crossing, whatever stands on the far shore.
    if (this.handTool()?.kind === 'raft' && this.sailCrosses(wx, wy)) {
      this.setOrder({ kind: 'sail', x: wx, y: wy });
      return;
    }
    if (!hit) {
      // With the rod in hand, a click on the water is a cast.
      if (!this.world.isLand(wx, wy) && this.handTool()?.kind === 'rod') this.setOrder({ kind: 'fish', x: wx, y: wy });
      else this.setOrder({ kind: 'move', x: wx, y: wy });
      return;
    }
    if (hit.kind === 'shark') this.setOrder({ kind: 'shark', shark: hit.shark });
    else if (hit.kind === 'mob') {
      // A companion takes orders, it is not attacked; a wolf or a castaway is fed when it will take food.
      const slot = this.zworld.slotOf(hit.entity);
      if (this.zstat.mode[slot] === 4) {
        // A hungry wolf takes meat from your hand; any other companion is told to stay or to follow.
        if (MOBS[this.zstat.kind[slot]].tame && this.zstat.fed[slot] <= 0) {
          if (this.foodSlot(TAME_FOOD) >= 0) this.setOrder({ kind: 'feed', entity: hit.entity });
          else {
            this.say('toast.palNeedRaw', 2600, { name: this.palName(MOBS[this.zstat.kind[slot]].sprite) });
            this.sfx.play('deny');
          }
        } else this.toggleStance(hit.entity);
      } else this.setOrder(this.mobOrder(hit.entity));
    }
    else if (hit.kind === 'item') this.setOrder({ kind: 'item', item: hit.item });
    else if (hit.kind === 'struct') this.setOrder({ kind: 'struct', s: hit.s });
    else {
      // A thing that needs a tool the survivor has not got is refused on the spot, with the reason: no walk to
      // nothing.
      const need = hit.node.def.tool;
      if (need && !this.player.inv.some((s) => s && ITEMS[s.itemId].tool?.kind === need)) {
        this.say('toast.noTool', 2200, { tool: t(`item.${need}`) });
        this.sfx.play('deny');
        return;
      }
      this.setOrder({ kind: 'node', node: hit.node });
    }
  }

  endHold() {
    if (!this.hold) return;
    clearTimeout(this.hold.timer);
    this.hold = null;
  }

  /**
   * A pointer lifted: a slot that was clicked is used; one that was dragged out of the pack is put down where it was
   * let go (unless that is over the HUD, which puts it back). A finger that was held has opened the menu over its slot.
   */
  onPointerUp() {
    const hold = this.hold;
    const press = this.press;
    this.endHold();
    this.press = null;
    if (press) {
      if (hold?.fired) return;
      if (!press.moved) press.r.onClick?.(this, press.x0, press.y0, false);
      else if (!uiPointerMove(this, press.x, press.y)) {
        const g = this.cam25.screenToGround(press.x, press.y, 0, this.tmp2);
        this.dropSlot(press.i, Infinity, [g.x, g.y]);
      }
      return;
    }
    if (!hold) return;
    if (!hold.fired) hold.r?.onClick?.(this, hold.x, hold.y, false);
  }

  // =================================================================== frame

  update(time, deltaMs) {
    // The page's loading screen goes once a frame is on the canvas.
    if (this.bootFrames === undefined) this.bootFrames = 0;
    else if (++this.bootFrames === 2 && typeof document !== 'undefined') {
      const screen = document.getElementById('boot');
      if (screen) {
        screen.classList.add('done');
        setTimeout(() => screen.remove(), 300);
      }
    }
    const now = this.clock.simTimeMs;
    stepPad(this, deltaMs / 1000); // real time: the pointer moves even while the world is paused
    const dt = Math.min(0.05, this.juice.tick(deltaMs, now, this.mode !== 'play'));
    if (this.mode === 'play') this.step(dt, now);
    else if (this.mode === 'over' || this.mode === 'down') this.deadT += Math.min(0.05, deltaMs / 1000);
    this.particles.step(this.mode === 'play' ? dt : 0, now);
    // What is under a resting pointer changes too (corn ripens, a creature dies): refresh the hint a few times a second.
    this.hoverT = (this.hoverT ?? 0) + deltaMs;
    if (this.hoverT > 250) {
      this.hoverT = 0;
      if (this.mode === 'play' && !this.modal && !this.placing && !this.ui.hover) {
        const { hit, hint } = this.hoverAt(this.mouse.x, this.mouse.y, true);
        this.hover = hint;
        tipHover(this, hit);
      }
    }
    const settle = Math.exp(-dt * 14);
    this.kick.x *= settle;
    this.kick.y *= settle;
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.4);
    this.updateCamera(dt);
    drawWorld(this, now, dt);
    updateUi(this, now, dt);
  }

  /** One simulation step. Deterministic: the same inputs and clock give the same world. */
  step(dt, now) {
    this.elapsed += dt;
    if (this.clickMark && (this.clickMark.t += dt) >= CLICK_MARK) this.clickMark = null;
    if (this.safeT > 0) this.safeT -= dt;
    if ((this.objTick = ((this.objTick ?? 0) + 1) % 12) === 0) this.checkObjective();
    if (this.storyFor && now >= this.storyAt) { // the next step's story line, once the "done" notice has had a moment
      const id = this.storyFor;
      this.storyFor = null;
      this.toast(t(`obj.${id}.story`), 6000);
    }
    this.saveT = (this.saveT ?? 0) + dt;
    if (this.saveT > 15) { this.saveT = 0; this.saveRun(); }
    for (let i = this.corpses.length - 1; i >= 0; i--) if ((this.corpses[i].t += dt) > 0.7) this.corpses.splice(i, 1);
    for (let i = this.pops.length - 1; i >= 0; i--) if ((this.pops[i].t += dt) > 0.9) this.pops.splice(i, 1);
    for (let i = this.impacts.length - 1; i >= 0; i--) if ((this.impacts[i].t += dt) > 0.18) this.impacts.splice(i, 1);
    if (this.phase === 'night') {
      for (const r of this.rifts) {
        if (this.rand() < dt * 9) {
          this.particles.spawn({ x: r.x + (this.rand() - 0.5) * 24, y: r.y + (this.rand() - 0.5) * 16, z: 3, vx: 0, vy: 0, vz: 30 + this.rand() * 50, life: 0.7, color: this.rand() < 0.5 ? 0xc8ff6a : 0x9a5cff, size: 2.4, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
        }
      }
    }
    this.stepClock(dt);
    this.stepWeather(dt);
    this.stepDoors();
    this.stepPlayer(dt, now);
    this.stepFishing(dt);
    this.stepStructures(dt, now);
    this.stepMobs(dt, now);
    this.stepSharks(dt);
    this.stepShots(dt);
    if (this.openChest && dist(this.player.x, this.player.y, this.openChest.x, this.openChest.y) > 110) this.closeChest();
  }

  stepClock(dt) {
    const before = phaseAt(this.dayT).id;
    this.dayT += dt;
    if (this.dayT >= DAY_LEN) {
      this.dayT -= DAY_LEN;
      this.day++;
      this.onDawn();
    }
    this.phase = phaseAt(this.dayT).id;
    if (this.phase !== before) this.onPhase(this.phase);
  }

  // =================================================================== weather

  /** The weather of the day `day`: clear for the first days, after that by the odds. */
  rollWeather(day) {
    if (day <= WEATHER.clearDays) return 'clear';
    let r = this.rand();
    for (const [kind, p] of WEATHER.odds) {
      if (r < p) return kind;
      r -= p;
    }
    return 'clear';
  }

  /** A repeatable number in [0, 1) that is not the game's own dice: what only the eye sees must not shift the world. */
  vrand() {
    this.vseed = (Math.imul(this.vseed, 1664525) + 1013904223) | 0;
    return (this.vseed >>> 0) / 4294967296;
  }

  /** One step of the sky: the rain eases in and out, and a storm lets its bolts fall. */
  stepWeather(dt) {
    const w = WEATHER.kinds[this.weather];
    this.wet += (w.drops - this.wet) * Math.min(1, dt * 0.7);
    if (this.flashT > 0) this.flashT -= dt;
    if (this.bolt && (this.bolt.t -= dt) <= 0) this.bolt = null;
    if (this.thunderT > 0 && (this.thunderT -= dt) <= 0) this.sfx.play('thunder', { vol: 0.9 });
    const bed = Math.min(1, this.wet) * (this.mode === 'play' ? 0.5 : 0.12);
    if (bed !== this.rainBed) { this.rainBed = bed; this.sfx.bed('rain', bed); }
    // splashes where the drops land: a few a step, on the ground in view
    for (let n = this.wet * 2 + this.vrand(); n >= 1; n--) {
      const g = this.cam25.screenToGround(40 + this.vrand() * (VIEW_W - 80), 70 + this.vrand() * (VIEW_H - 150));
      this.particles.spawn({ x: g.x, y: g.y, z: 1, vx: 0, vy: 0, vz: 16, life: 0.22, color: 0xd4e4ff, size: 2.2, alpha: 0.5, grow: 5, shape: PARTICLE_BUBBLE, fade: FADE_PUNCH });
    }
    if (!w.bolt || this.mode !== 'play') return;
    if ((this.boltT -= dt) > 0) return;
    const [lo, hi] = w.bolt.every;
    this.boltT = lo + this.rand() * (hi - lo);
    // Open ground in view: a point of the screen, clear of the panels, that is land.
    for (let tries = 0; tries < 8; tries++) {
      const g = this.cam25.screenToGround(70 + this.rand() * (VIEW_W - 140), 100 + this.rand() * (VIEW_H - 230));
      if (this.world.isLand(g.x, g.y)) { this.strikeBolt(g.x, g.y); break; }
    }
  }

  /** Lightning at (x, y): whoever stands within the radius is hurt — the survivor, companions, animals and the dead alike. Buildings are not. */
  strikeBolt(x, y) {
    const b = WEATHER.kinds.storm.bolt;
    this.bolt = { x, y, t: 0.18 };
    this.flashT = 0.32;
    this.thunderT = 0.2 + this.rand() * 0.6;
    this.burst(x, y, 6, { count: 18, speed: 200, up: 130, color: 0xfff6c8, color2: 0xffffff, size: 2.6, life: 0.4, shape: PARTICLE_SPARKLE });
    this.impact(x, y, 4, 0xfff6c8);
    this.sfx.play('crack', { gapMs: 150 });
    const p = this.player;
    if (dist(x, y, p.x, p.y) <= b.radius) this.hurtPlayer(b.dmg, x, y);
    for (let s = 0; s < this.zworld.count; s++) {
      const mode = this.zstat.mode[s];
      if (mode >= 5 || dist(x, y, this.zpos.x[s], this.zpos.y[s]) > b.radius) continue;
      if (mode === 4) this.hurtCompanion(s, b.dmg, x, y);
      else this.damageMob(s, b.dmg, x, y, 160);
    }
  }

  onPhase(phase) {
    if (phase === 'dusk') {
      showBanner(this, t('banner.dusk'), t('banner.duskSub'));
      this.stirRifts(); // they show where the dead will come from, in time to get ready
      this.sfx.play('dusk');
    } else if (phase === 'night') {
      showBanner(this, t('banner.night'), t('banner.nightSub'));
      this.wave++;
      if (!this.rifts.length) this.stirRifts(); // night called without a dusk (the button, a skip)
      for (const r of this.rifts) r.open = true;
      this.nightSpawned = 0;
      this.spawnT = 1.5;
      this.leaderDue = (this.wave + this.waveBase) % LEADER_EVERY === 0;
      this.sfx.play('horn');
    }
  }

  onDawn() {
    showBanner(this, t('banner.dawn', { day: this.day }), t('banner.dawnSub'));
    // The weather turns with the day: today's is what was forecast, tomorrow's is rolled.
    this.weather = this.weatherNext;
    this.weatherNext = this.rollWeather(this.day + 1);
    this.boltT = 4 + this.rand() * 4; // the first bolt of a storm comes a few seconds after it breaks
    if (this.weather !== 'clear') this.toast(t(`toast.weather.${this.weather}`), 4200);
    this.onEvent('wave');
    this.rifts = [];
    if (this.wave > 0) {
      const held = this.wave + this.waveBase; // the wave that was held, counted from the level's base
      const bonus = xpForWave(held);
      this.gainXp(bonus);
      this.toast(t('toast.waveCleared', { n: held, xp: bonus }), 3200);
    }
    this.sfx.play('dawn');
    for (let s = 0; s < this.zworld.count; s++) if (MOBS[this.zstat.kind[s]].undead) this.zstat.burn[s] = 2.5;
    for (let s = 0; s < this.zworld.count; s++) {
      if (this.zstat.mode[s] !== 5) continue;
      const def = MOBS[this.zstat.kind[s]];
      this.zstat.mode[s] = 4;
      this.zstat.hp[s] = def.hp * mobHp(this.zstat.lvl[s]) * 0.5;
      this.zstat.hurt[s] = 0;
      this.say('toast.palUp', 3200, { name: this.palName(def.sprite) });
    }
    this.respawnAnimals();
    for (const n of this.nodes) {
      if (n.empty && n.regrowDay <= this.day) {
        n.empty = false;
        n.hp = n.def.hp;
      }
    }
  }

  /** Keep the 2.5D camera on the player and reveal the map around them. */
  updateCamera(dt, snap = false) {
    const p = this.player;
    const cam = this.cam25;
    if (snap || !cam.followTarget) {
      cam.stopFollow();
      cam.setFocus(p.x, p.y);
      cam.startFollow(p, 0.14);
    }
    const cell = Math.floor(p.y / TILE) * GRID + Math.floor(p.x / TILE);
    if (cell !== this.revealCell) {
      this.revealCell = cell;
      this.world.reveal(p.x, p.y, 6);
      this.maskDirty = true;
    }
  }

  // =================================================================== inventory

  /** Add to the backpack; returns how many did not fit. `dur` = uses left on a tool (full when 0). */
  addItem(id, n = 1, dur = 0) {
    const tool = ITEMS[id].tool;
    return this.player.bag.addItem(id, n, 1, tool ? (dur > 0 ? Math.min(1, dur / tool.dur) : 1) : 1);
  }

  countItem(id) {
    return this.player.bag.countItem(id);
  }

  removeItem(id, n) {
    const ok = this.player.bag.removeItem(id, n);
    this.syncHand();
    return ok;
  }

  /** The hand follows its slot: when the stack it held is gone, nothing is held. */
  syncHand() {
    const p = this.player;
    if (p.hand >= 0 && !p.inv[p.hand]) p.hand = -1;
  }

  handTool() {
    const p = this.player;
    const s = p.hand >= 0 ? p.inv[p.hand] : null;
    return s ? ITEMS[s.itemId].tool ?? null : null;
  }

  /** Put the best tool of a kind in hand; returns it, or null when the player owns none. */
  equipFor(kind) {
    const p = this.player;
    const cur = this.handTool();
    if (cur && cur.kind === kind) return cur;
    let best = -1;
    for (let i = 0; i < p.inv.length; i++) {
      const s = p.inv[i];
      if (s && ITEMS[s.itemId].tool?.kind === kind && (best < 0 || s.durability01 > p.inv[best].durability01)) best = i;
    }
    p.hand = best;
    return best >= 0 ? ITEMS[p.inv[best].itemId].tool : null;
  }

  wearTool() {
    const p = this.player;
    const s = p.hand >= 0 ? p.inv[p.hand] : null;
    const tool = s ? ITEMS[s.itemId].tool : null;
    if (!tool) return;
    s.durability01 -= 1 / tool.dur;
    if (s.durability01 <= 1e-6) {
      this.toast(t('toast.broken', { name: ITEMS[s.itemId].name }));
      p.inv[p.hand] = null;
      p.hand = -1;
      this.sfx.play('thunk');
    }
  }

  /** LB / RB: the next tool to the left or right of the one in hand goes into the hand. */
  cycleHand(dir) {
    const p = this.player;
    const n = p.inv.length;
    const from = p.hand < 0 ? (dir > 0 ? -1 : n) : p.hand;
    for (let k = 1; k <= n; k++) {
      const i = (((from + dir * k) % n) + n) % n;
      const s = p.inv[i];
      if (!s || !ITEMS[s.itemId].tool || i === p.hand) continue;
      p.hand = i;
      this.cancelPlacing();
      this.sfx.play('pickup');
      return true;
    }
    return false;
  }

  /** Click or number key on an inventory slot. */
  useSlot(i, shift = false) {
    const p = this.player;
    if (i < 0 || i >= p.inv.length) return;
    const slot = p.inv[i];
    if (this.openChest) {
      if (slot) this.chestPut(i, shift ? Math.ceil(slot.count / 2) : slot.count);
      return;
    }
    if (!slot) {
      p.hand = -1;
      return;
    }
    const def = ITEMS[slot.itemId];
    if (def.food) this.eat(i);
    else if (def.bag) this.useBag(i);
    else if (def.armor) this.equipArmor(i);
    else if (def.tool) {
      p.hand = p.hand === i ? -1 : i;
      this.cancelPlacing();
      this.sfx.play('pickup');
    } else if (def.place) {
      // Tapping the slot again is the way to give up placing on a touch screen (there is no right-click or Q there),
      // so it goes through cancelPlacing like the other ways do: a chest made for placing gives its materials back.
      if (this.placing === slot.itemId) this.cancelPlacing();
      else this.placing = slot.itemId;
      p.hand = -1;
    }
  }

  /** Use a hide bag from the pack: the pack grows by four slots, up to twenty-four. The bag is used up. */
  useBag(i) {
    const p = this.player;
    const slot = p.inv[i];
    if (!slot || !ITEMS[slot.itemId].bag) return false;
    if (p.inv.length >= BAG_MAX) {
      this.say('toast.bagMax', 2600);
      return false;
    }
    const grown = new InventoryContainer(this.items, Math.min(BAG_MAX, p.inv.length + ITEMS[slot.itemId].bag));
    for (let k = 0; k < p.inv.length; k++) grown.slots[k] = p.inv[k];
    p.bag = grown;
    p.inv[i] = null;
    this.syncHand();
    this.say('toast.bagGrown', 2600, { n: p.inv.length });
    this.sfx.play('craft', { vol: 0.5 });
    return true;
  }

  /** Wear the armor in pack slot `i`: it moves to the armor slot, and what was worn goes back into that slot. */
  equipArmor(i) {
    const p = this.player;
    const slot = p.inv[i];
    if (!slot || !ITEMS[slot.itemId].armor) return false;
    const worn = p.armor;
    p.armor = slot;
    p.inv[i] = worn ?? null;
    if (p.hand === i) p.hand = -1;
    this.sfx.play('pickup');
    this.say('toast.armorOn', 1600);
    return true;
  }

  /** Take the armor off: it goes back into the pack, if there is room. */
  unequipArmor() {
    const p = this.player;
    if (!p.armor) return false;
    const left = p.bag.addItem(p.armor.itemId, 1, p.armor.freshness01, p.armor.durability01);
    if (left > 0) {
      this.say('toast.bagFull');
      return false;
    }
    p.armor = null;
    this.sfx.play('pickup');
    this.say('toast.armorOff', 1600);
    return true;
  }

  /**
   * Right-click on a backpack slot: the stack leaves the bag and lies on the ground in front of the survivor.
   * It is not destroyed, and it is not picked straight back up: it waits there until the survivor has walked away
   * from it and come back (or clicks it).
   */
  /**
   * Put `n` of what is in pack slot `i` on the ground: all of it by default, `'half'` for half (rounded up), a number
   * for that many. It lands at `at` when a point is given and that is open ground within throwing distance, otherwise
   * in front of the survivor.
   */
  dropSlot(i, n = Infinity, at = null) {
    const p = this.player;
    const slot = p.inv[i];
    if (!slot) return false;
    const take = n === 'half' ? Math.ceil(slot.count / 2) : Math.min(slot.count, n);
    if (take <= 0) return false;
    const thrown = at ? this.throwPoint(at) : null;
    let x = thrown ? thrown[0] : p.x;
    let y = thrown ? thrown[1] : p.y;
    if (!thrown) {
      // It lands in front of the survivor when that is open ground he can see (a point behind him on screen would
      // be hidden by his body), otherwise in the next direction round that has ground, otherwise at his feet.
      for (let k = 0; k < 8; k++) {
        const a = p.face + (k % 2 ? (k + 1) / 2 : -k / 2) * (Math.PI / 4);
        if (Math.sin(a) < -0.2) continue;
        const tx = p.x + Math.cos(a) * DROP_DIST;
        const ty = p.y + Math.sin(a) * DROP_DIST;
        if (this.world.isLand(tx, ty)) { x = tx; y = ty; break; }
      }
    }
    // Side by side with what is already lying there, not in a heap.
    if (this.ground.some((o) => apart(o.x, o.y, x, y) < 1)) {
      const spot = this.dropSpot(x, y);
      if (spot) { x = spot[0]; y = spot[1]; }
    }
    const tool = ITEMS[slot.itemId].tool;
    this.ground.push({ id: slot.itemId, n: take, x, y, bob: this.rand() * 6, gone: false, dropped: true, dur01: tool ? slot.durability01 : undefined });
    slot.count -= take;
    if (slot.count <= 0) {
      p.inv[i] = null;
      if (p.hand === i) p.hand = -1;
      if (this.placing === slot.itemId) this.cancelPlacing();
    }
    this.sfx.play('thunk', { vol: 0.5 });
    return true;
  }

  /** Where a stack let go at the point `at` lands: there when that is open ground within throwing distance, else as
   *  far along the way as it can get. Null when that is not ground either. */
  throwPoint(at) {
    const p = this.player;
    const d = dist(p.x, p.y, at[0], at[1]);
    const k = d > DROP_THROW ? DROP_THROW / d : 1;
    const x = p.x + (at[0] - p.x) * k;
    const y = p.y + (at[1] - p.y) * k;
    return this.world.isLand(x, y) ? [x, y] : null;
  }

  /** Where a stack dragged out of the pack would be put down if it were let go now (null when it would not be). */
  dropTarget() {
    const press = this.press;
    if (!press?.moved || this.hold?.fired || uiPointerMove(this, press.x, press.y)) return null;
    const g = this.cam25.screenToGround(press.x, press.y, 0, this.tmp2);
    return this.throwPoint([g.x, g.y]);
  }

  /** The first time a pack slot is pressed: say what can be done with it (once). */
  packHint() {
    if (this.settings.packHint) return;
    this.setSetting('packHint', true);
    this.say(this.pad.active ? 'toast.packHintPad' : isTouch() ? 'toast.packHintTouch' : 'toast.packHint', 7000);
  }

  /** A finger held on a pack slot: a menu over it — drop one, half or all. */
  openSlotMenu(i) {
    const s = this.ui.slots[i];
    if (!s || !this.player.inv[i]) return;
    const w = 112;
    const rowH = 30;
    const h = rowH * 3 + 14;
    this.slotMenu = { i, x: clamp(s.x + SLOT / 2 - w / 2, 8, VIEW_W - w - 8), y: Math.max(8, s.y - h - 10), w, h, rowH, rows: ['one', 'half', 'all'] };
  }

  eat(i) {
    const p = this.player;
    const slot = p.inv[i];
    const food = ITEMS[slot.itemId].food;
    this.onEvent('eat', slot.itemId);
    p.hunger = clamp(p.hunger + food.hunger, 0, 100);
    if (food.hp < 0) this.hurtPlayer(-food.hp, p.x, p.y);
    else p.hp = Math.min(this.maxHp(), p.hp + food.hp);
    if (--slot.count <= 0) p.inv[i] = null;
    this.sfx.play('eat');
    this.burst(p.x, p.y, 30, { count: 6, speed: 50, color: 0xe9c9a0, color2: 0xb8324a, size: 2.2, life: 0.4, shape: PARTICLE_RECT });
  }

  /** Move `n` of inventory slot `i` into the open chest (the whole stack when `n` is not given). */
  chestPut(i, n) {
    const p = this.player;
    const s = this.openChest;
    const slot = p.inv[i];
    if (!s || !slot) return;
    if (n === undefined) n = slot.count;
    if (!(n > 0)) return;
    const left = s.bag.addItem(slot.itemId, n, slot.freshness01, slot.durability01);
    slot.count -= n - left;
    if (slot.count <= 0) {
      p.inv[i] = null;
      if (p.hand === i) p.hand = -1;
    }
    this.sfx.play('pickup');
  }

  /** Move `n` of chest slot `j` into the inventory (the whole stack when `n` is not given). */
  chestTake(j, n) {
    const p = this.player;
    const slot = this.openChest?.bag.slots[j];
    if (!slot) return;
    if (n === undefined) n = slot.count;
    if (!(n > 0)) return;
    const left = this.addItem(slot.itemId, n, Math.round(slot.durability01 * (ITEMS[slot.itemId].tool?.dur ?? 1)));
    slot.count -= n - left;
    if (slot.count <= 0) this.openChest.bag.slots[j] = null;
    this.sfx.play('pickup');
  }

  closeChest() {
    if (this.openChest) this.openChest.open = false;
    this.openChest = null;
  }

  // =================================================================== crafting

  techLevel() {
    let level = 0;
    const p = this.player;
    for (const s of this.structures) {
      if (!s.dead && s.def.tech && dist(p.x, p.y, s.x, s.y) < TECH_RANGE) level = Math.max(level, s.def.tech);
    }
    return level;
  }

  /** Workstation kinds the player stands next to (the engine's proximity-gated crafting). */
  stationKinds() {
    const kinds = new Set();
    const p = this.player;
    for (const s of this.structures) {
      if (!s.dead && s.def.station && dist(p.x, p.y, s.x, s.y) < TECH_RANGE) kinds.add(s.def.station);
    }
    return kinds;
  }

  /** '' when craftable, otherwise 'tech' | 'cost' | 'full'. */
  whyNotCraft(r) {
    const recipe = this.recipes.get(r.id);
    const bag = this.player.bag;
    if (recipe.stationKind && !this.stationKinds().has(recipe.stationKind)) return 'tech';
    if (!bag.hasItems(recipe.inputs)) return 'cost';
    if (r.places) return ''; // it goes on the ground, not into the pack
    const inv = bag.slots;
    const def = ITEMS[r.id];
    // Slots that become empty once the ingredients are paid for (a stack only frees its slot when it is used up).
    let freed = 0;
    for (const { itemId, count } of recipe.inputs) {
      const have = bag.countItem(itemId);
      freed += Math.max(0, Math.ceil(count / ITEMS[itemId].stack) - Math.ceil(have / ITEMS[itemId].stack));
    }
    let room = inv.filter((s) => !s).length + freed;
    if (def.stack > 1) {
      room *= def.stack;
      for (const s of inv) if (s && s.itemId === r.id) room += def.stack - s.count;
    }
    return room >= r.out ? '' : 'full';
  }

  craft(r) {
    if (!r) return false;
    const why = this.whyNotCraft(r);
    if (why) {
      this.toast(why === 'tech' ? t('toast.needTech', { tech: t(`tech.${r.tech}`) }) : why === 'cost' ? t('toast.needCost') : t('toast.needRoom'));
      this.sfx.play('deny');
      return false;
    }
    if (r.places) {
      // A chest is never a thing in the pack: making it spends the materials and starts placing it.
      if (this.placingMade) {
        this.toast(t('toast.setChestFirst'));
        this.sfx.play('deny');
        return false;
      }
      for (const { itemId, count } of this.recipes.get(r.id).inputs) this.player.bag.removeItem(itemId, count);
      this.placing = r.places;
      this.placingMade = true;
      this.player.hand = -1;
    } else if (!this.recipes.craftInstant(r.id, this.player.bag, this.stationKinds())) return false;
    this.syncHand();
    this.sfx.play('craft');
    this.toast(t('toast.crafted', { name: `${ITEMS[r.id].name}${r.out > 1 ? ` ×${r.out}` : ''}` }));
    this.onEvent('craft', r.id, r.out);
    this.gainXp(XP.craft);
    return true;
  }

  // =================================================================== placement

  /** A fresh building on a tile: placed by the player, or put back by a loaded save. */
  makeStructure(id, tx, ty) {
    const def = STRUCTURES[id];
    return {
      id, def, x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, tx, ty, r: def.r, hp: def.hp,
      fuel: def.fire ? def.fuel * 0.6 : 0, ammo: 0, cd: this.rand() * 0.5,
      bag: def.slots ? new InventoryContainer(this.items, def.slots) : null,
      get slots() { return this.bag ? this.bag.slots : null; },
      open: false, uid: ++this.structSeq, level: 1,
      anim: this.rand() * 10, hitT: 0, warnAt: -1e9, dead: false,
    };
  }

  whyNot(id, tx, ty) {
    const p = this.player;
    if (tx < 1 || ty < 1 || tx >= GRID - 1 || ty >= GRID - 1) return t('toast.tooEdge');
    if (dist(p.x, p.y, (tx + 0.5) * TILE, (ty + 0.5) * TILE) > PLACE_RANGE) return t('toast.tooFar');
    const i = ty * GRID + tx;
    const sea = this.world.biome[i] === BIOME.SEA;
    if (sea !== !!STRUCTURES[id].bridge) return sea ? t('toast.inWater') : t('toast.bridgeOnLand');
    if (this.world.occupied[i]) return t('toast.occupied');
    if (this.structures.some((s) => !s.dead && s.tx === tx && s.ty === ty)) return t('toast.built');
    if (STRUCTURES[id].bridge && !this.bridgeAnchored(tx, ty)) return t('toast.bridgeNeedsShore');
    return '';
  }

  /** A bridge section can be built where the water beside it is shore or another section. */
  bridgeAnchored(tx, ty) {
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cx = tx + ox;
      const cy = ty + oy;
      if (cx < 0 || cy < 0 || cx >= GRID || cy >= GRID) continue;
      if (this.world.biome[cy * GRID + cx] !== BIOME.SEA) return true;
      if (this.structures.some((s) => !s.dead && s.def.bridge && s.tx === cx && s.ty === cy)) return true;
    }
    return false;
  }

  tryPlace(wx, wy) {
    const id = this.placing;
    const tx = Math.floor(wx / TILE);
    const ty = Math.floor(wy / TILE);
    const why = this.whyNot(id, tx, ty);
    if (why) {
      this.toast(why);
      this.sfx.play('deny');
      return false;
    }
    const def = STRUCTURES[id];
    const s = this.makeStructure(id, tx, ty);
    this.structures.push(s);
    this.world.rebuildBlocked(this.structures);
    this.syncNav();
    if (this.placingMade) this.placingMade = false; // it was made for placing: there is nothing in the pack to take
    else this.removeItem(id, 1);
    this.placing = null;
    this.sfx.play('build');
    this.puff(s.x, s.y, 4, { life: 0.5, color: 0xe9dcb4, size: 10, alpha: 0.55, grow: 22 });
    this.onEvent('build', id);
    this.gainXp(XP.build);
    return true;
  }

  /**
   * Give up placing. A chest that was made for placing is not lost: its materials go back (to the ground when the
   * pack is full), so that a chest is never a thing to pick up.
   */
  cancelPlacing() {
    if (!this.placing) return;
    const made = this.placingMade;
    const r = made ? RECIPES.find((q) => q.places === this.placing) : null;
    this.placing = null;
    this.placingMade = false;
    if (r) {
      this.give(r.cost);
      this.toast(t('toast.chestBack'));
    }
  }

  /**
   * An axe takes a chest down: what it held goes back to the pack (to the ground where the pack is full), and the
   * chest is in hand to set down again. It is not a thing in the pack, so there is nothing to pick up.
   */
  takeChest(s) {
    if (this.placingMade) {
      this.toast(t('toast.setChestFirst'));
      this.sfx.play('deny');
      return;
    }
    const p = this.player;
    if (this.openChest === s) this.closeChest();
    for (let j = 0; j < s.bag.slots.length; j++) {
      const slot = s.bag.slots[j];
      if (!slot) continue;
      const left = this.addItem(slot.itemId, slot.count, Math.round(slot.durability01 * (ITEMS[slot.itemId].tool?.dur ?? 1)));
      if (left > 0) this.dropItem(slot.itemId, left, s.x, s.y);
      s.bag.slots[j] = null; // it is out of the chest: nothing is left for the breaking of it to spill
    }
    this.destroyStructure(s, true);
    this.puff(s.x, s.y, 8, { life: 0.4, color: 0xe9dcb4, size: 8, alpha: 0.5, grow: 18 });
    this.placing = 'chest';
    this.placingMade = true;
    p.hand = -1;
    this.sfx.play('pickup', { ...this.sight(s.x, s.y) });
    this.toast(t('toast.chestTaken'));
  }

  syncNav() {
    const free = this.flow.free;
    const allyFree = this.flowAlly.free;
    const { biome, blocked, doors, deck } = this.world;
    const { structAt, roadMask } = this;
    structAt.fill(null);
    roadMask.fill(0);
    for (const s of this.structures) {
      if (s.dead) continue;
      structAt[s.ty * GRID + s.tx] = s;
      if (s.def.road) roadMask[s.ty * GRID + s.tx] = 1;
    }
    for (let i = 0; i < free.length; i++) {
      // The dead keep to the land: a bridge is not for them. The living walk its deck.
      const land = biome[i] !== BIOME.SEA;
      free[i] = land && !blocked[i] ? 1 : 0;
      allyFree[i] = (land || deck[i] === 1) && (!blocked[i] || doors[i] === 1) ? 1 : 0;
    }
    this.siege.free.set(free);
    this.siegeAt = -1e9;
    this.navDirty = true;
  }

  // =================================================================== player

  /** The trees, rocks and bushes round (x, y) that a body cannot stand in. Buildings are kept out of by `pushOutOfBuildings`. */
  solidsNear(x, y) {
    const list = this.solids;
    list.length = 0;
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const bucket = this.buckets[(ty + oy) * GRID + tx + ox];
        if (bucket) for (const n of bucket) if (!n.gone && n.def.solid) list.push(n);
      }
    }
    return list;
  }

  /** Whether something solid is built on a tile (the join a fence rail runs to). */
  joined(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= GRID || ty >= GRID) return false;
    const o = this.structAt[ty * GRID + tx];
    return !!o && !o.dead && o.def.solid;
  }

  /**
   * Keep a body of radius `r` at `t` out of the buildings round it. A building takes its whole tile, so that walls
   * that stand side by side are one wall with no way through; a fence takes its post and the rails that run to its
   * neighbours. A door is shut against the dead and open to the survivor and the companions.
   */
  pushOutOfBuildings(t, r, friendly = false) {
    const tx = Math.floor(t.x / TILE);
    const ty = Math.floor(t.y / TILE);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const cx = tx + ox;
        const cy = ty + oy;
        if (cx < 0 || cy < 0 || cx >= GRID || cy >= GRID) continue;
        const s = this.structAt[cy * GRID + cx];
        if (!s || s.dead || !s.def.solid || (friendly && s.def.door)) continue;
        const x0 = cx * TILE;
        const y0 = cy * TILE;
        if (!s.def.fence) {
          resolveCircleAabb(t, r, x0, y0, x0 + TILE, y0 + TILE);
          continue;
        }
        const mx = x0 + TILE / 2;
        const my = y0 + TILE / 2;
        const h = FENCE_HALF;
        const [w, e, n, so] = this.fenceRails(cx, cy);
        resolveCircleAabb(t, r, mx - h, my - h, mx + h, my + h);
        if (w || e) resolveCircleAabb(t, r, w ? x0 : mx, my - h, e ? x0 + TILE : mx, my + h);
        if (n || so) resolveCircleAabb(t, r, mx - h, n ? y0 : my, mx + h, so ? y0 + TILE : my);
      }
    }
  }

  /** Which sides of the fence on a tile have a rail: towards each solid neighbour, or, with none, right across (as it is drawn). */
  fenceRails(tx, ty) {
    const w = this.joined(tx - 1, ty);
    const e = this.joined(tx + 1, ty);
    const n = this.joined(tx, ty - 1);
    const so = this.joined(tx, ty + 1);
    if (w || e || n || so) return [w, e, n, so];
    return [true, true, false, false];
  }

  /** How far the point (x, y) is from the part of the building `s` that a creature touches: its solid shape, or its round body. */
  touchDist(x, y, s) {
    return s.def.solid ? this.buildingDist(x, y, s) : Math.max(0, dist(x, y, s.x, s.y) - s.r);
  }

  /** How far the point (x, y) is from the solid shape of the building `s` (0 inside it). */
  buildingDist(x, y, s) {
    const x0 = s.tx * TILE;
    const y0 = s.ty * TILE;
    const dx = Math.max(x0 - x, 0, x - (x0 + TILE));
    const dy = Math.max(y0 - y, 0, y - (y0 + TILE));
    if (!s.def.fence) return Math.hypot(dx, dy);
    const h = FENCE_HALF;
    const mx = x0 + TILE / 2;
    const my = y0 + TILE / 2;
    const box = (ax, ay, bx, by) => Math.hypot(Math.max(ax - x, 0, x - bx), Math.max(ay - y, 0, y - by));
    let d = box(mx - h, my - h, mx + h, my + h);
    const [w, e, n, so] = this.fenceRails(s.tx, s.ty);
    if (w || e) d = Math.min(d, box(w ? x0 : mx, my - h, e ? x0 + TILE : mx, my + h));
    if (n || so) d = Math.min(d, box(mx - h, n ? y0 : my, mx + h, so ? y0 + TILE : my));
    return d;
  }

  /**
   * Move the body `t` (radius `r`) by (dx, dy), in steps short enough that it cannot skip over anything thin, and
   * keep it out of the trees, the rocks and the buildings on the way.
   */
  slide(t, dx, dy, r, friendly = false) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / STEP_MAX));
    for (let i = 0; i < n; i++) {
      t.x += dx / n;
      t.y += dy / n;
      resolveCircleObstacles(t, r, this.solidsNear(t.x, t.y));
      this.pushOutOfBuildings(t, r, friendly);
    }
  }

  /** How fast the survivor moves: slower in the water, quicker on a stone path. */
  moveSpeed() {
    const p = this.player;
    if (p.swim) return PLAYER_SPEED * (p.raft ? RAFT.speed : SWIM_SPEED);
    return this.roadMask[Math.floor(p.y / TILE) * GRID + Math.floor(p.x / TILE)] ? PLAYER_SPEED * PIECES.roadSpeed : PLAYER_SPEED;
  }

  /** Move by (dx, dy). Anything but solid things and the edge of the map is passable, water included. */
  movePlayer(dx, dy) {
    const p = this.player;
    const lim = TILE * 1.5;
    const t = this.tmp;
    t.x = p.x;
    t.y = p.y;
    this.slide(t, dx, dy, p.r, true);
    p.x = clamp(t.x, lim, WORLD - lim);
    p.y = clamp(t.y, lim, WORLD - lim);
  }
  stepPlayer(dt, now) {
    const p = this.player;
    if (p.dead) return;
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.useCd = Math.max(0, p.useCd - dt);
    p.swim = !this.world.isLand(p.x, p.y);
    // With the raft in hand the survivor never swims: stepping into the water launches it, reaching a shore stows it.
    if (p.swim && !p.raft && this.handTool()?.kind === 'raft') this.launchRaft();
    else if (p.raft && (!p.swim || this.handTool()?.kind !== 'raft')) {
      // He has reached a shore, or put the raft away: either way he is on his own feet (or in the water) again.
      p.raft = false;
      this.puff(p.x, p.y, 2, { life: 0.5, color: 0xdff4ff, size: 8, alpha: 0.5, grow: 20 });
    }

    // Screen-relative input (keys, stick) → a ground direction through the camera, so W is always "up the screen".
    let ix = 0;
    let iy = 0;
    const k = this.input.keyboard;
    if (k?.isDown('KeyW') || k?.isDown('ArrowUp')) iy -= 1;
    if (k?.isDown('KeyS') || k?.isDown('ArrowDown')) iy += 1;
    if (k?.isDown('KeyA') || k?.isDown('ArrowLeft')) ix -= 1;
    if (k?.isDown('KeyD') || k?.isDown('ArrowRight')) ix += 1;
    if (this.pad.move.x || this.pad.move.y) {
      ix = this.pad.move.x;
      iy = this.pad.move.y;
    }
    let moving = false;
    if (ix || iy) {
      const l = Math.hypot(ix, iy) || 1;
      const speed = this.moveSpeed() * Math.min(1, l);
      const w = this.cam25.cameraInputToWorld(ix / l, iy / l, this.tmp2);
      this.movePlayer(w.x * speed * dt, w.y * speed * dt);
      p.face = Math.atan2(w.y, w.x);
      p.order = null;
      p.path = null;
      p.pathKey = '';
      p.workT = 0;
      moving = true;
    } else if (p.order) {
      moving = this.runOrder(dt);
    }
    p.moving = moving;
    // Footsteps are not timed here: the walk animation fires them on its footfall frames (see `footstep`).
    p.dir = dir8(Math.cos(p.face), Math.sin(p.face));

    if (p.swim) {
      // No working with the hands while swimming: a swing in progress stops. An order still stands, so the
      // survivor keeps swimming toward its target; `runOrder` drops it once there is something to do.
      if (p.swingT > 0) p.swingT = 0;
      p.workT = 0;
    } else if (p.swingT > 0) {
      p.swingT -= dt;
      // Only a fight swing lands here; a work swing lands in `workNode`, on the frame the tool comes down.
      if (!p.swingHit && p.swingKind === 'attack' && p.swingT <= p.swingDur * 0.45) {
        p.swingHit = true;
        this.applySwing();
      } else if (!p.swingHit && p.swingKind === 'shoot' && p.swingT <= p.swingDur * (1 - BOW_RELEASE)) {
        p.swingHit = true;
        this.looseArrow();
      }
    }

    const held = p.hand >= 0 ? p.inv[p.hand] : null;
    const torch = held ? ITEMS[held.itemId].tool : null;
    if (torch?.kind === 'light') {
      held.durability01 -= (dt * WEATHER.kinds[this.weather].fuel) / torch.dur;
      if (held.durability01 <= 1e-6) {
        p.inv[p.hand] = null;
        p.hand = -1;
        this.toast(t('toast.torchOut'));
      }
    }
    this.stepMeters(dt);
    this.stepPickup();
  }
  /** Carry out the standing order. Returns true while it moves the player. */
  runOrder(dt) {
    const p = this.player;
    const o = p.order;
    if (o.kind === 'move') {
      if (this.followPath(o.x, o.y, dt, this.world.isLand(o.x, o.y))) p.order = null;
      return true;
    }
    if (o.kind === 'fish') return this.runCastOrder(o, dt);
    if (o.kind === 'sail') return this.runSailOrder(o, dt);
    let tx;
    let ty;
    let tr;
    if (o.kind === 'node') {
      const n = o.node;
      if (!workable(n)) { p.order = null; return false; }
      tx = n.x; ty = n.y; tr = n.r;
    } else if (o.kind === 'struct') {
      if (o.s.dead) { p.order = null; return false; }
      tx = o.s.x; ty = o.s.y; tr = o.s.r;
    } else if (o.kind === 'item') {
      if (o.item.gone) { p.order = null; return false; }
      tx = o.item.x; ty = o.item.y; tr = 4;
    } else if (o.kind === 'tame' || o.kind === 'recruit' || o.kind === 'feed') {
      if (!this.zworld.alive(o.entity)) { p.order = null; return false; }
      const s = this.zworld.slotOf(o.entity);
      const mode = this.zstat.mode[s];
      // It is not the creature it was: it is yours already (or gone), or it is no longer hungry.
      if (o.kind === 'feed' ? mode !== 4 || this.zstat.fed[s] > 0 : o.kind === 'tame' ? mode > 2 : mode !== 6) {
        p.order = null;
        return false;
      }
      tx = this.zpos.x[s]; ty = this.zpos.y[s]; tr = this.zstat.r[s];
    } else if (o.kind === 'shark') {
      if (o.shark.gone) { p.order = null; return false; }
      tx = o.shark.x; ty = o.shark.y; tr = SHARK.r;
    } else {
      if (!this.zworld.alive(o.entity)) { p.order = null; return false; }
      const s = this.zworld.slotOf(o.entity);
      tx = this.zpos.x[s]; ty = this.zpos.y[s]; tr = this.zstat.r[s];
    }
    // With a bow in hand a creature is shot at from afar: walk only until it is in range. A thing on the ground that
    // was clicked is walked right up to; what he passes on the way is swept up from PICK_R away.
    const bow = o.kind === 'mob' ? this.handTool() : null;
    const reach = bow?.kind === 'bow' ? bow.range : o.kind === 'item' ? PICK_STEP : tr + p.r + (o.kind === 'mob' ? MELEE_REACH - 20 : REACH);
    const away = dist(p.x, p.y, tx, ty);
    if (away > reach) {
      p.workT = 0;
      const bx = p.x;
      const by = p.y;
      this.followPath(tx, ty, dt, o.kind === 'shark' || away > reach + 34); // a shark lies in the water: walk round to the bank nearest it
      if (o.kind === 'item') {
        // The feet cannot get nearer (it lies where he cannot stand): the hand takes what is within its reach.
        if (dist(bx, by, p.x, p.y) < this.moveSpeed() * dt * 0.3) {
          o.stuck = (o.stuck ?? 0) + dt;
          if (o.stuck > 0.25 && away <= PICK_ARM) {
            o.item.dropped = false;
            this.stepPickup(PICK_ARM, o.item);
            if (o.item.gone) p.order = null;
          }
        } else o.stuck = 0;
      }
      return true;
    }
    if (p.swim) {
      // Within reach, but in the water: the hands are busy. The order ends here.
      p.order = null;
      return false;
    }
    p.face = Math.atan2(ty - p.y, tx - p.x);
    if (o.kind === 'node') this.workNode(o.node, dt);
    else if (o.kind === 'struct') this.useStructure(o.s, o.take);
    else if (o.kind === 'item') { o.item.dropped = false; this.stepPickup(); if (o.item.gone) p.order = null; } // asked for by name
    else if (o.kind === 'tame') { p.order = null; this.tameWolf(o.entity); }
    else if (o.kind === 'feed') { p.order = null; this.feedWolf(o.entity); }
    else if (o.kind === 'recruit') { p.order = null; this.recruit(o.entity); }
    else if (bow?.kind === 'bow') this.tryShoot(o.entity);
    else {
      // What is in hand is used as it is when it can fight (a weapon, or a heavy tool); anything else gives way to a weapon.
      const inHand = this.handTool()?.kind;
      if (inHand !== 'weapon' && inHand !== 'axe' && inHand !== 'pick') this.equipFor('weapon');
      this.trySwing();
    }
    return false;
  }
  followPath(tx, ty, dt, useGrid) {
    const p = this.player;
    if (dist(p.x, p.y, tx, ty) < 6) return true;
    // Grid paths are for walking on land; in the water, or to a point in the water, swim straight at it.
    if (useGrid && (!this.world.isLand(p.x, p.y) || !this.world.isLand(tx, ty))) useGrid = false;
    let gx = tx;
    let gy = ty;
    if (useGrid) {
      const goal = [Math.floor(tx / TILE), Math.floor(ty / TILE)];
      const key = goal[0] * 1000 + goal[1];
      if (p.pathKey !== key) {
        p.pathKey = key;
        const free = this.freeTileNear(goal[0], goal[1]);
        p.path = free
          ? findGridPath(this.tileOk, p.x / TILE, p.y / TILE, free[0] + 0.5, free[1] + 0.5, { offset: 0, maxRadius: 48, maxExpand: 9000 })
          : null;
        p.pathI = 0;
      }
      while (p.path && p.pathI < p.path.length && dist(p.x, p.y, p.path[p.pathI][0] * TILE, p.path[p.pathI][1] * TILE) < 10) p.pathI++;
      if (p.path && p.pathI < p.path.length) {
        gx = p.path[p.pathI][0] * TILE;
        gy = p.path[p.pathI][1] * TILE;
      }
    }
    const dx = gx - p.x;
    const dy = gy - p.y;
    const l = Math.hypot(dx, dy) || 1;
    const step = Math.min(l, this.moveSpeed() * dt);
    const bx = p.x;
    const by = p.y;
    this.movePlayer((dx / l) * step, (dy / l) * step);
    p.face = Math.atan2(dy, dx);
    p.stuckT = dist(bx, by, p.x, p.y) < step * 0.3 ? p.stuckT + dt : 0;
    if (p.stuckT > 1.2) {
      p.stuckT = 0;
      p.path = null;
      p.pathKey = '';
      if (!useGrid) p.order = null;
    }
    return false;
  }

  /** The free tile nearest to (tx, ty), counting from (fromX, fromY): the one to walk to when the target itself is not free. */
  freeTileNear(tx, ty, fromX = this.player.x, fromY = this.player.y) {
    for (let r = 0; r <= 3; r++) {
      let best = null;
      let bestD = Infinity;
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r || !this.world.tileOk(tx + ox, ty + oy)) continue;
          const d = Math.hypot((tx + ox + 0.5) * TILE - fromX, (ty + oy + 0.5) * TILE - fromY);
          if (d < bestD) { bestD = d; best = [tx + ox, ty + oy]; }
        }
      }
      if (best) return best;
    }
    return null;
  }

  /** Show where an order was given: a ring on the ground at the thing it is about, which spreads and fades. */
  markOrder(order) {
    if (!order) return; // clearing the order
    const at = order.kind === 'move' || order.kind === 'fish' || order.kind === 'sail' ? order
      : order.kind === 'node' ? order.node
        : order.kind === 'item' ? order.item
          : order.kind === 'struct' ? order.s
            : null;
    if (at) this.clickMark = { x: at.x, y: at.y, t: 0 };
    else if (order.entity !== undefined && this.zworld.alive(order.entity)) {
      const s = this.zworld.slotOf(order.entity);
      this.clickMark = { x: this.zpos.x[s], y: this.zpos.y[s], t: 0 };
    }
  }

  setOrder(order) {
    this.markOrder(order);
    const p = this.player;
    const cur = p.order;
    // Repeating the order that is already being carried out does not restart it: the walk goes on and the swing
    // in progress still lands. Clicking the same rock ten times must not push the blow back ten times.
    const same = !!cur && cur.kind === order.kind && (
      order.kind === 'node' ? cur.node === order.node
        : order.kind === 'struct' ? cur.s === order.s
          : order.kind === 'item' ? cur.item === order.item
            : order.kind === 'move' ? false
              : cur.entity === order.entity);
    p.order = order;
    if (same) return;
    this.sfx.play('tick'); // the click is heard at once, wherever the survivor is
    p.path = null;
    p.pathKey = '';
    p.stuckT = 0;
    p.workT = 0;
  }

  /** Space: hit what is close, otherwise work on the nearest thing, otherwise swing at the air. */
  smartAction() {
    const p = this.player;
    const bow = this.handTool();
    if (this.fishing) {
      // The line is out: Space strikes at a bite, and does nothing while the float is only waiting.
      if (this.fishing.state === 'bite') this.strike();
      return;
    }
    if (bow?.kind === 'rod') {
      // The rod in hand: cast toward the pointer when it is on the water, else straight ahead.
      if (p.swim) {
        this.say('toast.castSwim');
        return;
      }
      const g = this.cam25.screenToGround(this.mouse.x, this.mouse.y, 0, this.tmp2);
      const spot = this.world.isLand(g.x, g.y)
        ? this.waterToward(p.x + Math.cos(p.face) * 80, p.y + Math.sin(p.face) * 80) // straight ahead
        : this.castSpot(g.x, g.y) ?? this.waterToward(g.x, g.y); // at the pointer, or as far toward it as the rod reaches
      if (spot) this.cast(spot[0], spot[1]);
      else this.say('toast.castFar');
      return;
    }
    if (bow?.kind === 'bow') {
      // A bow in hand: loose at the nearest thing that is hunting the survivor, else where the pointer is.
      let best = -1;
      let bestD = bow.range;
      for (let s = 0; s < this.zworld.count; s++) {
        if (this.zstat.mode[s] !== 0 && this.zstat.mode[s] !== 3) continue;
        const d = dist(p.x, p.y, this.zpos.x[s], this.zpos.y[s]);
        if (d < bestD) { bestD = d; best = s; }
      }
      if (best >= 0) this.tryShoot(this.zworld.entityAt(best));
      else {
        const g = this.cam25.screenToGround(this.mouse.x, this.mouse.y, 0, this.tmp2);
        this.tryShoot(-1, g.x, g.y);
      }
      return;
    }
    const z = this.nearestMob(p.x, p.y, MELEE_REACH + 26);
    if (z >= 0) {
      this.setOrder({ kind: 'mob', entity: this.zworld.entityAt(z) });
      this.trySwing();
      return;
    }
    // Already at work on a node within reach: Space keeps at it, as a second click on the same rock would. Without
    // this, a blade of grass nearer than the rock would take the order and the swing on the rock would start over.
    const o = p.order;
    if (o && o.kind === 'node' && workable(o.node) && dist(p.x, p.y, o.node.x, o.node.y) <= o.node.r + p.r + REACH) return;
    let best = null;
    let bestD = REACH + p.r + 16;
    const consider = (order, x, y, r) => {
      const d = dist(p.x, p.y, x, y) - r;
      if (d < bestD) { bestD = d; best = order; }
    };
    for (const it of this.ground) consider({ kind: 'item', item: it }, it.x, it.y, 4);
    for (const s of this.structures) consider({ kind: 'struct', s }, s.x, s.y, s.r);
    const tx = Math.floor(p.x / TILE);
    const ty = Math.floor(p.y / TILE);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const bucket = this.buckets[(ty + oy) * GRID + tx + ox];
        if (!bucket) continue;
        for (const n of bucket) if (workable(n)) consider({ kind: 'node', node: n }, n.x, n.y, n.r);
      }
    }
    if (best) this.setOrder(best);
    else this.trySwing();
  }

  /** A footstep: the survivor's walk clip fires this on its footfall frames, so sound and dust match the legs. */
  /** A footstep: the survivor's walk clip fires this on its footfall frames, so sound and dust match the legs. */
  footstep() {
    const p = this.player;
    if (!p.moving || p.dead || this.mode !== 'play') return;
    if (p.swim) {
      this.sfx.play('swim', { vol: 0.45 });
      this.puff(p.x, p.y + 2, 2, { life: 0.45, color: 0xdff4ff, size: 4, alpha: 0.5, grow: 9 });
      return;
    }
    const b = this.world.biomeAt(p.x, p.y);
    this.sfx.play(b === BIOME.BEACH ? 'stepSand' : b === BIOME.ROCK ? 'stepStone' : 'stepGrass', { vol: 0.5 });
    if (b === BIOME.BEACH) this.puff(p.x, p.y + 4, 4, { life: 0.3, color: 0xe9dcb4, size: 3, alpha: 0.45, grow: 4 });
  }
  trySwing() {
    const p = this.player;
    if (p.useCd > 0 || p.swingT > 0) return;
    const tool = this.handTool();
    const dur = tool ? tool.speed : 0.4;
    p.swingDur = dur;
    p.swingT = dur;
    p.useCd = dur + 0.06;
    p.swingHit = false;
    p.swingKind = 'attack';
    this.sfx.play('slash', { vol: 0.45 });
  }

  applySwing() {
    const p = this.player;
    const tool = this.handTool();
    // An axe or a pick is a heavy tool: against the dead it hits for double, and a guard's plate does not turn it.
    const heavy = tool?.kind === 'axe' || tool?.kind === 'pick';
    const dmg = tool ? tool.dmg : 4;
    const reach = MELEE_REACH + (tool?.kind === 'weapon' ? 16 : 0);
    const knock = tool?.kind === 'weapon' ? 320 : 220;
    let hit = false;
    for (let s = this.zworld.count - 1; s >= 0; s--) {
      if (this.zstat.mode[s] >= 4) continue; // a companion is never hurt by the survivor's own hand
      if (!arcSweepTouches(p.x, p.y, reach, p.face - MELEE_ARC / 2, MELEE_ARC, 1, 49, this.zpos.x[s], this.zpos.y[s], this.zstat.r[s])) continue;
      const undead = MOBS[this.zstat.kind[s]].undead;
      this.damageMob(s, dmg * this.damageMul() * (heavy && undead ? HEAVY_TOOL_BONUS : 1), p.x, p.y, knock, true, heavy);
      hit = true;
    }
    for (const sh of this.sharks) {
      if (sh.state === 'dead' || !arcSweepTouches(p.x, p.y, reach, p.face - MELEE_ARC / 2, MELEE_ARC, 1, 49, sh.x, sh.y, SHARK.r)) continue;
      this.hitShark(sh, dmg * this.damageMul());
      hit = true;
    }
    if (hit) {
      // The blow lands: the frame holds, the camera shakes and kicks along the swing, the tool wears.
      this.wearTool();
      this.sfx.play('impact', { gapMs: 50 });
      this.juice.hitstop(42, this.clock.simTimeMs, 90);
      this.juice.shake(0.3);
      this.kickDir(p.face, 5);
    }
  }
  /**
   * Draw the bow on a creature (an entity) or on a point. The arrow leaves at the top of the draw, half-way through
   * the shot. The bow must be in hand and the pack must hold an arrow. Returns false when no shot was started.
   */
  tryShoot(entity = -1, x = 0, y = 0) {
    const p = this.player;
    if (p.dead || p.swim || p.useCd > 0 || p.swingT > 0) return false;
    const tool = this.handTool();
    if (!tool || tool.kind !== 'bow') return false;
    if (this.countItem(tool.ammo) <= 0) {
      this.say('toast.noArrows');
      this.sfx.play('deny');
      p.order = null;
      return false;
    }
    if (entity >= 0) {
      if (!this.zworld.alive(entity)) { p.order = null; return false; }
      const s = this.zworld.slotOf(entity);
      x = this.zpos.x[s];
      y = this.zpos.y[s];
    }
    p.face = Math.atan2(y - p.y, x - p.x);
    p.dir = dir8(Math.cos(p.face), Math.sin(p.face));
    p.swingDur = tool.speed;
    p.swingT = tool.speed;
    p.useCd = tool.speed + 0.08;
    p.swingHit = false;
    p.swingKind = 'shoot';
    p.shotAt = { entity, x, y };
    return true;
  }

  /** The string is let go: the arrow leaves toward whatever the shot was aimed at. */
  looseArrow() {
    const p = this.player;
    const tool = this.handTool();
    if (!tool || tool.kind !== 'bow' || !p.shotAt) return;
    if (!this.removeItem(tool.ammo, 1)) return;
    const a = p.shotAt;
    const alive = a.entity >= 0 && this.zworld.alive(a.entity);
    this.shots.push({
      kind: 'arrow', mine: true, x: p.x + Math.cos(p.face) * 12, y: p.y + Math.sin(p.face) * 12, z: 26,
      entity: alive ? a.entity : -1, tx: a.x, ty: a.y, tz: alive ? this.zstat.r[this.zworld.slotOf(a.entity)] * 1.6 : 8,
      speed: BOW_SPEED, delay: 0, dmg: tool.dmg, poison: 0, life: 1.6,
    });
    this.wearTool();
    this.sfx.play('bow', { gapMs: 40 });
    this.onEvent('shoot');
  }

  /** An archer lets fly: the arrow goes to where the survivor stands at this moment, so moving aside dodges it. */
  mobShoot(s) {
    const p = this.player;
    const x = this.zpos.x[s];
    const y = this.zpos.y[s];
    const A = MOBS[this.zstat.kind[s]].archer;
    this.shots.push({ kind: 'arrow', foe: true, x, y, z: 26, entity: -1, tx: p.x, ty: p.y, tz: 14, speed: A.speed, delay: 0, dmg: this.zstat.dmg[s], life: 1.5, fromX: x, fromY: y });
    this.sfx.play('bow', { ...this.sight(x, y), gapMs: 40 });
  }

  workNode(node, dt) {
    const p = this.player;
    const def = node.def;
    if (node.empty) {
      this.workStump(node, dt);
      return;
    }
    if (def.pick) {
      // Hand-picked plants: one swing per pick. The swing starts on the click and the plant comes away on the frame
      // the hand closes on it, not before the hand has moved.
      if (p.swingT > 0 && p.swingKind === 'hand') {
        if (!p.swingHit && p.swingT <= p.swingDur * (1 - WORK_IMPACT)) {
          p.swingHit = true;
          this.harvest(node);
        }
        return;
      }
      if (p.useCd > 0) return;
      p.useCd = 0.28;
      p.swingDur = 0.28;
      p.swingT = 0.28;
      p.swingHit = false;
      p.swingKind = 'hand';
      return;
    }
    const tool = this.equipFor(def.tool);
    if (!tool) {
      this.toast(t('toast.needTool', { tool: t(`tool.${def.tool}`) }));
      this.sfx.play('deny');
      p.order = null;
      return;
    }
    if (this.swingTool(tool, def.tool, dt)) this.strikeNode(node);
    if (p.workT > 0) return;
    p.workT = 0;
  }

  /** Start a swing with `tool` if none is under way; true on the frame the blow lands. */
  swingTool(tool, kind, dt) {
    const p = this.player;
    if (p.workT <= 0) {
      p.workT = tool.speed;
      p.swingDur = tool.speed;
      p.swingT = tool.speed;
      p.swingHit = false;
      p.swingKind = kind;
    }
    p.workT -= dt;
    // The blow lands on the frame where the tool comes down, not when the clip has ended: the hold, the shake and
    // the sparks arrive with the picture.
    if (!p.swingHit && p.workT <= tool.speed * (1 - WORK_IMPACT)) {
      p.swingHit = true;
      return true;
    }
    return false;
  }

  /** A stump goes with one blow of the axe; without an axe it stays. */
  workStump(node, dt) {
    const p = this.player;
    const tool = this.equipFor('axe');
    if (!tool) {
      this.toast(t('toast.needTool', { tool: t('tool.axe') }));
      this.sfx.play('deny');
      p.order = null;
      return;
    }
    if (!this.swingTool(tool, 'axe', dt)) {
      if (p.workT > 0) return;
      p.workT = 0;
      return;
    }
    node.shakeAt = this.clock.simTimeMs;
    this.sfx.play('chop', { ...this.sight(node.x, node.y) });
    this.juice.hitstop(26, this.clock.simTimeMs, 70);
    this.juice.shake(0.16);
    this.kickDir(p.face, 2.5);
    this.impact(node.x, node.y, 12);
    this.burst(node.x, node.y, 8, { count: 12, speed: 110, color: 0x8a6a45, color2: 0x5b4634, size: 2.8, life: 0.5, shape: PARTICLE_RECT });
    this.wearTool();
    this.removeNode(node); // the ground it stood on is free, and nothing grows back there
    p.order = null;
  }

  /** One blow of a tool on a node: the frame holds, the camera shakes and kicks, the node wobbles, chips fly. */
  strikeNode(node) {
    const p = this.player;
    const def = node.def;
    node.shakeAt = this.clock.simTimeMs;
    this.sfx.play(def.tool === 'axe' ? 'chop' : 'mine', { ...this.sight(node.x, node.y) });
    this.juice.hitstop(26, this.clock.simTimeMs, 70);
    this.juice.shake(0.16);
    this.kickDir(p.face, 2.5);
    this.impact(node.x, node.y, def.tool === 'axe' ? 18 : 12);
    if (def.tool === 'axe') {
      this.burst(node.x, node.y, 26, { count: 7, speed: 90, color: 0x8a6a45, color2: 0x5b4634, size: 2.6, life: 0.5, shape: PARTICLE_RECT });
    } else {
      this.burst(node.x, node.y, 14, { count: 6, speed: 150, up: 50, color: 0xfff2c0, color2: 0xc9ced4, size: 2, life: 0.28, shape: PARTICLE_SPARKLE });
    }
    this.wearTool();
    this.give(def.drops);
    if (--node.hp <= 0) {
      this.deplete(node);
      p.order = null;
    }
  }

  harvest(node) {
    const p = this.player;
    const def = node.def;
    node.shakeAt = this.clock.simTimeMs;
    this.give(def.drops);
    if (node.type === 'grass' && this.rand() < CROP.seedChance) this.give({ corn_seeds: 1 }); // a seed sometimes comes up with the grass
    this.burst(node.x, node.y, 10, { count: 6, speed: 70, color: 0x9bb05a, color2: 0x5f8a3e, size: 2.4, life: 0.4, shape: PARTICLE_RECT });
    this.sfx.play('pick', { ...this.sight(node.x, node.y), gapMs: 50 });
    if (--node.hp > 0) return;
    if (def.regrow) {
      node.empty = true;
      node.regrowDay = this.day + def.regrow;
    } else {
      this.removeNode(node);
    }
    p.order = null;
  }

  deplete(node) {
    if (node.def.regrow) {
      node.empty = true;
      node.regrowDay = this.day + node.def.regrow;
      this.puff(node.x, node.y, 20, { life: 0.5, color: 0xcdbb95, size: 9, alpha: 0.5, grow: 20 });
    } else {
      this.burst(node.x, node.y, 14, { count: 18, speed: 150, color: 0x9a9890, color2: 0x77756f, size: 3.2, life: 0.55, shape: PARTICLE_RECT });
      this.removeNode(node);
    }
  }

  removeNode(node) {
    node.gone = true;
    node.empty = false; // nothing is left to grow back
    this.world.occupied[node.ty * GRID + node.tx] = 0;
    if (node.def.solid) {
      this.world.rebuildBlocked(this.structures);
      this.syncNav();
    }
  }

  give(drops) {
    if (!drops) return;
    const p = this.player;
    for (const [id, n] of Object.entries(drops)) {
      const left = this.addItem(id, n);
      if (left > 0) {
        this.dropItem(id, left, p.x + (this.rand() - 0.5) * 34, p.y + 6 + this.rand() * 12);
        if (this.clock.simTimeMs - this.fullWarnAt > 5000) {
          this.fullWarnAt = this.clock.simTimeMs;
          this.toast(t('toast.bagFull'));
        }
      }
    }
  }

  dropItem(id, n, x, y) {
    const p = this.player;
    if (!this.world.isLand(x, y)) {
      x = p.x;
      y = p.y;
    }
    // Nothing is left inside a wall, a tree or a rock: it is set down on the nearest free tile, at the spot of that
    // tile nearest to where it fell, so that the survivor can always walk up to it.
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (!this.world.tileOk(tx, ty, true)) {
      let best = null;
      let bd = Infinity;
      for (let oy = -2; oy <= 2; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          if (!this.world.tileOk(tx + ox, ty + oy, true)) continue;
          const d = Math.hypot((tx + ox + 0.5) * TILE - x, (ty + oy + 0.5) * TILE - y);
          if (d < bd) {
            bd = d;
            best = [tx + ox, ty + oy];
          }
        }
      }
      if (best) {
        x = clamp(x, best[0] * TILE + 6, (best[0] + 1) * TILE - 6);
        y = clamp(y, best[1] * TILE + 6, (best[1] + 1) * TILE - 6);
      }
    }
    // Things that fall together are set down side by side, not in a heap: a heap hides all but the one in front, and
    // a click can only take what it can see.
    if (this.ground.some((o) => apart(o.x, o.y, x, y) < 1)) {
      const spot = this.dropSpot(x, y);
      if (spot) {
        x = spot[0];
        y = spot[1];
      }
    }
    this.ground.push({ id, n, x, y, bob: this.rand() * 6, gone: false });
  }

  /**
   * A free place for one more thing beside (x, y): the nearest cell of a honeycomb laid out on the screen (the view
   * is turned 45°, so a cell is not a square on the ground) that is on open ground and clear of everything else lying
   * there. Null when there is none close by.
   */
  dropSpot(x, y) {
    const c = Math.cos(ISO.yaw);
    const s = Math.sin(ISO.yaw);
    const cells = [];
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const sx = (i + (j & 1 ? 0.5 : 0)) * DROP_CELL.x;
        const sy = j * DROP_CELL.y;
        cells.push([sx, sy, Math.hypot(sx, sy)]);
      }
    }
    cells.sort((a, b) => a[2] - b[2]);
    for (const [sx, sy] of cells) {
      const rx = sx / ISO.zoom;
      const ry = sy / (Math.sin(ISO.pitch) * ISO.zoom);
      const wx = x + rx * c - ry * s;
      const wy = y + rx * s + ry * c;
      if (!this.world.isLand(wx, wy) || !this.world.tileOk(Math.floor(wx / TILE), Math.floor(wy / TILE), true)) continue;
      if (this.ground.some((o) => apart(o.x, o.y, wx, wy) < 1)) continue; // a cell whose picture would cover another thing's
      return [wx, wy];
    }
    return null;
  }

  /**
   * Take what lies within `maxD` of the survivor (or only the one thing `only`, when it is named). A stack he has
   * just put down is not swept up again until he has walked away from it.
   */
  stepPickup(maxD = PICK_R, only = null) {
    const p = this.player;
    for (let i = this.ground.length - 1; i >= 0; i--) {
      const it = this.ground[i];
      if (only && it !== only) continue;
      const d = dist(p.x, p.y, it.x, it.y);
      // The thing he was told to fetch is left for the order, which walks him right up to it.
      if (!only && p.order?.kind === 'item' && p.order.item === it && d > PICK_STEP) continue;
      if (it.dropped) {
        if (d > DROP_ARM) it.dropped = false;
        else continue;
      }
      if (d > maxD) continue;
      // A dropped tool is the same tool: it keeps the wear it had.
      const left = it.dur01 === undefined ? this.addItem(it.id, it.n) : this.player.bag.addItem(it.id, it.n, 1, it.dur01);
      if (left < it.n) this.sfx.play('pickup', { gapMs: 70 });
      else if (this.clock.simTimeMs - this.fullWarnAt > 5000) {
        // There is no room for it, and nothing to show for the walk: say so.
        this.fullWarnAt = this.clock.simTimeMs;
        this.toast(t('toast.bagFull'));
      }
      if (left === 0) {
        it.gone = true;
        this.ground.splice(i, 1);
      } else {
        it.n = left;
      }
    }
  }

  useStructure(s, take = false) {
    const p = this.player;
    const def = s.def;
    if (def.piece) {
      // A building piece does nothing but stand there, unless the order was to take it back down.
      p.order = null;
      if (take && this.handTool()?.kind === 'axe') this.takePiece(s);
      return;
    }
    if (s.id === 'chest') {
      // Clicking the open chest again closes it. Either way the order ends here, or it would reopen the chest next step.
      p.order = null;
      if (take && this.handTool()?.kind === 'axe') { this.takeChest(s); return; }
      if (this.openChest === s) { this.closeChest(); return; }
      this.closeChest();
      this.openChest = s;
      s.open = true;
      this.sfx.play('open');
      return;
    }
    if (def.farm) {
      // A plot: plant a seed when it is empty, harvest when the corn is ripe.
      p.order = null;
      if (p.useCd > 0) return;
      p.useCd = 0.3;
      const inv = p.inv;
      if (!s.crop) {
        const si = inv.findIndex((x) => x && x.itemId === 'corn_seeds');
        if (si < 0) {
          this.toast(t('toast.farmNeedSeeds'));
          this.sfx.play('deny');
          return;
        }
        if (--inv[si].count <= 0) inv[si] = null;
        s.crop = { t: 0 };
        this.onEvent('plant');
        this.sfx.play('pick', { ...this.sight(s.x, s.y) });
        this.burst(s.x, s.y, 6, { count: 8, speed: 60, up: 50, color: 0x8f6238, color2: 0x7a5234, size: 2.4, life: 0.4, shape: PARTICLE_RECT });
        this.toast(t('toast.farmPlanted', { s: CROP.time }));
        return;
      }
      if (s.crop.t < CROP.time) {
        this.toast(t('toast.farmGrowing', { s: Math.ceil(CROP.time - s.crop.t) }));
        return;
      }
      s.crop = null;
      for (const [id, [min, max]] of Object.entries(CROP.drops)) this.give({ [id]: min + Math.floor(this.rand() * (max - min + 1)) });
      this.burst(s.x, s.y, 26, { count: 12, speed: 90, up: 80, color: 0xf2c230, color2: 0x9ccc48, size: 2.6, life: 0.5, shape: PARTICLE_RECT });
      this.puff(s.x, s.y, 10, { life: 0.5, color: 0xe9dcb4, size: 9, alpha: 0.5, grow: 20 });
      this.sfx.play('pickup');
      return;
    }
    if (def.fire) {
      if (p.useCd > 0) return;
      p.useCd = 0.3;
      const inv = p.inv;
      const hand = p.hand >= 0 ? inv[p.hand] : null;
      const cook = (slot) => {
        slot.itemId = ITEMS[slot.itemId].cook;
        this.onEvent('cook', slot.itemId);
        this.sfx.play('ignite');
        this.burst(s.x, s.y, 30, { count: 8, speed: 60, color: 0xffb347, color2: 0xffe9a0, size: 2.2, life: 0.5, shape: PARTICLE_SPARKLE });
        this.toast(t('toast.cooked', { name: ITEMS[slot.itemId].name }));
      };
      // One click, one action: cook what is in hand (or the first raw food), otherwise feed the fire.
      const ci = hand && ITEMS[hand.itemId].cook ? p.hand : inv.findIndex((x) => x && ITEMS[x.itemId].cook);
      if (ci >= 0) {
        cook(inv[ci]);
        p.order = null;
        return;
      }
      const fi = hand && FUEL[hand.itemId] ? p.hand : inv.findIndex((x) => x && FUEL[x.itemId]);
      if (fi >= 0) {
        this.addFuel(s, fi);
        p.order = null;
        return;
      }
      this.toast(s.fuel > 0 ? t('toast.noCook') : t('toast.fireOut'));
      p.order = null;
      return;
    }
    // An upgrade kit in the pack goes onto the tower that was clicked, before anything else is done to it.
    if (def.ammo && s.level < 2 && this.countItem(`up_${s.id}`) > 0) {
      this.removeItem(`up_${s.id}`, 1);
      this.upgradeStructure(s);
      p.order = null;
      return;
    }
    if (def.ammo) {
      const have = this.countItem(def.ammo);
      if (have <= 0) this.toast(t('toast.needAmmo', { name: def.name, ammo: ITEMS[def.ammo].name }));
      else {
        const n = Math.min(have, this.towerStat(s, 'cap') - s.ammo);
        this.removeItem(def.ammo, n);
        s.ammo += n;
        this.toast(t('toast.loaded', { name: def.name, n, have: s.ammo }));
        this.sfx.play('build');
      }
      p.order = null;
      return;
    }
    if (def.tech) this.toast(t('toast.techHint', { name: def.name }));
    p.order = null;
  }
  /** A tower's number for `key` at its level: the second level hits harder, reaches further and fires faster. */
  towerStat(s, key) {
    const v = s.def[key] ?? 0;
    return s.level > 1 ? v * UPGRADE[key] : v;
  }

  /** An upgrade kit was used: the tower becomes its second level. */
  upgradeStructure(s) {
    s.level = 2;
    s.hp = Math.max(s.hp, s.def.hp * UPGRADE.hp);
    this.puff(s.x, s.y, 40, { life: 0.7, color: 0xffe066, size: 18, alpha: 0.7, grow: 44 });
    this.burst(s.x, s.y, 70, { count: 24, speed: 160, up: 150, color: 0xffe066, color2: 0xffffff, size: 2.8, life: 0.7, shape: PARTICLE_SPARKLE });
    this.sfx.play('build');
    this.toast(t('toast.upgraded', { name: s.def.name }));
    this.onEvent('upgrade', s.id);
    this.gainXp(XP.build * 2);
  }

  addFuel(s, i) {
    const p = this.player;
    const slot = p.inv[i];
    s.fuel = Math.min(s.def.fuel, s.fuel + FUEL[slot.itemId]);
    if (--slot.count <= 0) {
      p.inv[i] = null;
      if (p.hand === i) p.hand = -1;
    }
    this.sfx.play('ignite');
    this.burst(s.x, s.y, 24, { count: 10, speed: 70, color: 0xffb347, color2: 0xff7a2a, size: 2.4, life: 0.6, shape: PARTICLE_SPARKLE });
  }

  stepMeters(dt) {
    const p = this.player;
    p.hunger = Math.max(0, p.hunger - 0.25 * dt);
    if (p.hunger <= 0) this.hurtPlayer(dt, p.x, p.y, true);
    if (p.hunger < 20 && !this.hungryWarned) {
      this.hungryWarned = true;
      this.toast(t('toast.hungry'), 3200);
    } else if (p.hunger >= 30) this.hungryWarned = false;
    // Healing: a fed survivor mends by day and slower at night, and a lit fire warms anyone. Hunger stops it.
    const night = this.phase === 'night';
    let fire = 0;
    for (const s of this.structures) {
      if (s.def.fire && s.fuel > 0 && dist(p.x, p.y, s.x, s.y) < s.def.light * 0.7) {
        fire = night ? 0.5 : 0.3;
        break;
      }
    }
    const rate = (p.hunger >= 50 ? (night ? 0.35 : 0.7) : 0) + fire;
    if (rate > 0 && p.hp < this.maxHp()) p.hp = Math.min(this.maxHp(), p.hp + rate * dt);
  }

  hurtPlayer(dmg, fromX, fromY, silent = false) {
    const p = this.player;
    if (p.dead || this.safeT > 0) return;
    if (!silent) {
      this.fishing = null; // a blow makes the survivor drop the line
      // Armor soaks up part of every blow until it wears out: the armor worn in the armor slot, or, as before, any
      // in the pack.
      const worn = p.armor ?? p.inv.find((s) => s && ITEMS[s.itemId].armor);
      if (worn) {
        const armor = ITEMS[worn.itemId].armor;
        dmg *= 1 - armor.reduce;
        worn.durability01 -= 1 / armor.dur;
        if (worn.durability01 <= 1e-6) {
          if (p.armor === worn) p.armor = null;
          else p.inv[p.inv.indexOf(worn)] = null;
          this.toast(t('toast.armorBroken'));
        }
      }
      p.hurtT = 0.35;
      this.hurtFlash = 1;
      this.buzz(60);
      this.juice.hitstop(55, this.clock.simTimeMs, 120);
      this.juice.shake(0.5);
      this.sfx.play('hurt', { gapMs: 120 });
      this.burst(p.x, p.y, 24, { count: 8, speed: 110, color: 0xb8324a, color2: 0xffd0c0, size: 2.4, life: 0.35, shape: PARTICLE_RECT });
      this.impact(p.x, p.y, 22, 0xff6a5a);
      // Knocked back from the blow.
      const d = dist(fromX, fromY, p.x, p.y) || 1;
      this.movePlayer(((p.x - fromX) / d) * 14, ((p.y - fromY) / d) * 14);
    }
    p.hp -= dmg;
    if (p.hp <= 0) {
      p.hp = 0;
      this.die();
    }
  }
  // =================================================================== the sea

  /** True when going straight from the survivor to (x, y) means crossing open water. */
  sailCrosses(x, y) {
    const p = this.player;
    if (p.raft) return true;
    const d = dist(p.x, p.y, x, y);
    if (d < 12) return false;
    for (let s = 12; s < d; s += 8) if (this.world.isWater(p.x + ((x - p.x) / d) * s, p.y + ((y - p.y) / d) * s)) return true;
    return false;
  }

  /** What the pointer says when the raft is in hand and a click there would mean a crossing (null otherwise). */
  sailHint(sx, sy) {
    if (this.handTool()?.kind !== 'raft') return null;
    const g = this.cam25.screenToGround(sx, sy, 0, this.tmp2);
    return this.sailCrosses(g.x, g.y) ? { text: t('ui.sail') } : null;
  }

  /** The last dry point before the first water on the straight line from the survivor toward (x, y). Null when there is no water on it. */
  shoreToward(x, y) {
    const p = this.player;
    const d = dist(p.x, p.y, x, y);
    if (d < 12) return null;
    let last = [p.x, p.y];
    for (let s = 8; s < d; s += 4) {
      const px = p.x + ((x - p.x) / d) * s;
      const py = p.y + ((y - p.y) / d) * s;
      if (this.world.isWater(px, py)) return last;
      last = [px, py];
    }
    return null;
  }

  /**
   * Cross the water toward (o.x, o.y) with the raft: walk to the water's edge, then go straight across. The raft
   * grounds on the first shore it touches, which may be an islet on the way, and the order ends there.
   */
  runSailOrder(o, dt) {
    const p = this.player;
    if (this.handTool()?.kind !== 'raft') {
      p.order = null;
      return false;
    }
    if (p.swim && !p.raft) {
      p.order = null;
      this.say('toast.raftSwim');
      return false;
    }
    if (!o.afloat) {
      if (o.shore === undefined) o.shore = this.shoreToward(o.x, o.y);
      if (!o.shore || this.followPath(o.shore[0], o.shore[1], dt, true)) o.afloat = true; // no water on the way, or at its edge
      return true;
    }
    const was = p.raft;
    const there = this.followPath(o.x, o.y, dt, false);
    if (there || (was && !p.raft)) p.order = null; // at the mark, or run aground
    return !there;
  }

  /** The raft goes into the water under the survivor's feet: one use of its twelve. */
  launchRaft() {
    const p = this.player;
    p.raft = true;
    this.puff(p.x, p.y, 2, { life: 0.5, color: 0xdff4ff, size: 9, alpha: 0.55, grow: 24 });
    this.sfx.play('plop', { vol: 0.7 });
    this.wearTool();
    if (this.handTool()?.kind !== 'raft') {
      // That was its last use: it breaks up, and the survivor is swimming.
      p.raft = false;
      this.say('toast.raftBroke', 2600);
    }
  }

  /** True when (x, y) is so far from anywhere to stand that a shark will come for a swimmer. */
  deepWater(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    const R = SHARK.deep;
    for (let oy = -R; oy <= R; oy++) {
      for (let ox = -R; ox <= R; ox++) {
        const cx = tx + ox;
        const cy = ty + oy;
        if (cx < 0 || cy < 0 || cx >= GRID || cy >= GRID) continue;
        if (this.world.biome[cy * GRID + cx] !== BIOME.SEA || this.world.deck[cy * GRID + cx] === 1) return false;
      }
    }
    return true;
  }

  /** The open water nearest to a point of land, within reach of the bank (null when there is none that close). */
  waterNear(x, y) {
    for (const r of [34, 58]) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const wx = x + Math.cos(a) * r;
        const wy = y + Math.sin(a) * r;
        if (this.world.isWater(wx, wy)) return [wx, wy];
      }
    }
    return null;
  }

  /** A shark surfaces out of sight of the bank and starts for the swimmer. */
  spawnShark() {
    const p = this.player;
    for (let i = 0; i < 16; i++) {
      const a = this.rand() * Math.PI * 2;
      const x = p.x + Math.cos(a) * SHARK.spawn;
      const y = p.y + Math.sin(a) * SHARK.spawn;
      if (x < 80 || y < 80 || x > WORLD - 80 || y > WORLD - 80) continue;
      if (!this.world.isWater(x, y) || !this.world.isWater((x + p.x) / 2, (y + p.y) / 2)) continue;
      this.sharks.push({ x, y, cx: x, cy: y, dir: dir8(p.x - x, p.y - y), state: 'hunt', t: 0, bite: SHARK.first, atk: 0, hp: SHARK.hp, hurt: 0, alpha: 0, gone: false });
      this.say('toast.shark', 2600);
      this.sfx.play('growl', { vol: 0.9, rate: 0.7 });
      return true;
    }
    return false;
  }

  /** Move a shark toward (tx, ty) without ever leaving the water. */
  sharkMove(sh, tx, ty, speed, dt) {
    const dx = tx - sh.x;
    const dy = ty - sh.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) return;
    const step = Math.min(d, speed * dt);
    const nx = sh.x + (dx / d) * step;
    const ny = sh.y + (dy / d) * step;
    if (this.world.isWater(nx, ny)) { sh.x = nx; sh.y = ny; }
    else if (this.world.isWater(nx, sh.y)) sh.x = nx;
    else if (this.world.isWater(sh.x, ny)) sh.y = ny;
    sh.dir = dir8(dx, dy);
  }

  /** A blow lands on a shark: it can be killed from the shore or a bridge. */
  hitShark(sh, dmg) {
    sh.hp -= dmg;
    sh.hurt = 0.25;
    this.pop(sh.x, sh.y, 20, `-${Math.round(dmg)}`, 0xffffff);
    this.burst(sh.x, sh.y, 4, { count: 8, speed: 100, up: 120, color: 0xdff4ff, color2: 0xb8324a, size: 2.4, life: 0.4 });
    this.sfx.play('splat', { vol: 0.7 });
    if (sh.hp > 0) return;
    sh.state = 'dead';
    sh.t = 0;
    this.say('toast.sharkDead', 2200);
    this.gainXp(XP.shark);
    // What it was carrying is washed up on the nearest bank.
    const at = this.shoreNear(sh.x, sh.y) ?? [sh.x, sh.y];
    for (const [id, min, max, chance] of SHARK.drops) {
      if (this.rand() < chance) this.dropItem(id, min + Math.floor(this.rand() * (max - min + 1)), at[0], at[1]);
    }
  }

  /**
   * The sharks: one comes for a swimmer in deep water, bites after a warning and then at intervals, circles where
   * the swimmer left the water for a few seconds, and goes. A rafter is never bitten.
   */
  stepSharks(dt) {
    const p = this.player;
    this.sharkCalm = Math.max(0, this.sharkCalm - dt);
    const prey = p.swim && !p.raft && !p.dead;
    if (this.sharks.length === 0 && prey && this.sharkCalm <= 0 && this.deepWater(p.x, p.y)) this.spawnShark();
    for (let i = this.sharks.length - 1; i >= 0; i--) {
      const sh = this.sharks[i];
      sh.t += dt;
      sh.alpha = Math.min(1, sh.alpha + dt * 1.6);
      sh.hurt = Math.max(0, sh.hurt - dt);
      sh.atk = Math.max(0, sh.atk - dt);
      if (sh.state === 'dead') {
        if (sh.t > 0.9) sh.alpha = Math.max(0, 1 - (sh.t - 0.9) / 0.5);
        if (sh.t > 1.4) {
          sh.gone = true;
          this.sharks.splice(i, 1);
          this.sharkCalm = SHARK.calm;
        }
        continue;
      }
      if (sh.state === 'hunt') {
        if (!prey) {
          // The swimmer is out of the water: it comes to where they left it, and circles there.
          sh.state = 'linger';
          sh.t = 0;
          const w = this.waterNear(p.x, p.y);
          sh.cx = w ? w[0] : sh.x;
          sh.cy = w ? w[1] : sh.y;
          continue;
        }
        const d = dist(sh.x, sh.y, p.x, p.y);
        if (d > SHARK.reach) this.sharkMove(sh, p.x, p.y, SHARK.speed, dt);
        else sh.dir = dir8(p.x - sh.x, p.y - sh.y);
        sh.bite -= dt;
        if (sh.bite <= 0 && d <= SHARK.reach + 8) {
          sh.bite = SHARK.every;
          sh.atk = 0.5;
          this.hurtPlayer(SHARK.dmg, sh.x, sh.y);
          this.burst(p.x, p.y, 4, { count: 14, speed: 120, up: 140, color: 0xdff4ff, color2: 0xffffff, size: 2.6, life: 0.5 });
          this.sfx.play('bite', { vol: 0.9 });
        }
      } else if (sh.state === 'linger') {
        if (prey && this.deepWater(p.x, p.y)) {
          // The swimmer is back in deep water: it turns on them again, with a moment before the next bite.
          sh.state = 'hunt';
          sh.bite = Math.max(sh.bite, 1);
          continue;
        }
        const a = sh.t * 1.3;
        this.sharkMove(sh, sh.cx + Math.cos(a) * 26, sh.cy + Math.sin(a) * 26, SHARK.speed * 0.35, dt);
        if (sh.t > SHARK.linger) {
          sh.state = 'leave';
          sh.t = 0;
          this.say('toast.sharkGone', 2000);
        }
      } else {
        this.sharkMove(sh, sh.x + (sh.x - p.x), sh.y + (sh.y - p.y), SHARK.speed * 0.8, dt); // away from the survivor
        if (sh.t > SHARK.leave - 1) sh.alpha = Math.max(0, SHARK.leave - sh.t);
        if (sh.t > SHARK.leave || dist(sh.x, sh.y, p.x, p.y) > 520) {
          sh.gone = true;
          this.sharks.splice(i, 1);
          this.sharkCalm = SHARK.calm;
        }
      }
    }
  }

  // =================================================================== fishing

  /** What the pointer says when it is over open water with the rod in hand (null otherwise). */
  castHint(sx, sy) {
    if (this.fishing || this.handTool()?.kind !== 'rod') return null;
    const g = this.cam25.screenToGround(sx, sy, 0, this.tmp2);
    return this.world.isLand(g.x, g.y) ? null : { text: t('ui.cast') };
  }

  /** Where the float lands for a cast at (x, y): the point itself when it is water within reach, else null. */
  castSpot(x, y) {
    const p = this.player;
    if (this.world.isLand(x, y) || dist(p.x, p.y, x, y) > FISHING.range) return null;
    return [x, y];
  }

  /** The first water on the straight line from the survivor toward (x, y), within reach. Null when there is none. */
  waterToward(x, y) {
    const p = this.player;
    const dx = x - p.x;
    const dy = y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    for (let s = 14; s <= FISHING.range; s += 4) {
      const px = p.x + (dx / d) * s;
      const py = p.y + (dy / d) * s;
      if (!this.world.isLand(px, py)) return [px, py];
    }
    return null;
  }

  /** The tile of land nearest to a point of water, within three tiles of it. Null when there is none that close. */
  shoreNear(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    let best = null;
    let bestD = Infinity;
    for (let oy = -3; oy <= 3; oy++) {
      for (let ox = -3; ox <= 3; ox++) {
        const cx = (tx + ox + 0.5) * TILE;
        const cy = (ty + oy + 0.5) * TILE;
        if (!this.world.isLand(cx, cy)) continue;
        const d = Math.hypot(cx - x, cy - y);
        if (d < bestD) { bestD = d; best = [cx, cy]; }
      }
    }
    return best;
  }

  /** Walk to the shore nearest the water that was clicked at (o.x, o.y), and cast as soon as that water is within reach. */
  runCastOrder(o, dt) {
    const p = this.player;
    if (this.handTool()?.kind !== 'rod') {
      p.order = null;
      return false;
    }
    if (p.swim) {
      p.order = null;
      this.say('toast.castSwim');
      return false;
    }
    if (this.castSpot(o.x, o.y)) {
      // The water that was clicked is within reach: the float lands on it.
      if (this.cast(o.x, o.y)) p.order = null;
      else if ((o.wait = (o.wait ?? 0) + dt) > 0.6) p.order = null; // the rod is still busy from the last cast
      return false;
    }
    o.t = (o.t ?? 0) + dt;
    if (o.shore === undefined) o.shore = this.shoreNear(o.x, o.y);
    if (!o.shore || o.t > 12 || this.followPath(o.shore[0], o.shore[1], dt, true)) {
      // No shore that close, or the shore is reached and the water is still out of reach.
      p.order = null;
      this.say('toast.castFar');
      return false;
    }
    return true;
  }

  /** Cast the line: the float flies out to (x, y), then waits there for a bite. */
  cast(x, y) {
    const p = this.player;
    if (this.fishing || p.dead || p.swim || p.useCd > 0) return false;
    const tool = this.handTool();
    if (tool?.kind !== 'rod') return false;
    this.fishing = { x, y, state: 'cast', t: 0, biteAt: FISHING.wait[0] + this.rand() * (FISHING.wait[1] - FISHING.wait[0]) };
    p.face = Math.atan2(y - p.y, x - p.x);
    p.dir = dir8(Math.cos(p.face), Math.sin(p.face));
    p.swingDur = 0.55;
    p.swingT = 0.55;
    p.swingHit = true; // the swing of a cast hits nothing
    p.swingKind = 'attack';
    p.useCd = 0.3; // a moment before the next cast: enough that a click right after reeling in does not recast by accident
    this.wearTool();
    this.sfx.play('slash', { vol: 0.35 });
    return true;
  }

  /** A click or Space while the line is out: it strikes at a bite, and reels in empty otherwise. */
  strike() {
    const f = this.fishing;
    if (!f) return;
    if (f.state !== 'bite') {
      this.reelIn();
      return;
    }
    this.fishing = null;
    const p = this.player;
    if (this.addItem('fish', 1) > 0) this.dropItem('fish', 1, p.x + Math.cos(p.face) * 26, p.y + Math.sin(p.face) * 26);
    this.burst(f.x, f.y, 4, { count: 16, speed: 130, up: 150, color: 0xdff4ff, color2: 0xffffff, size: 2.6, life: 0.5 });
    this.puff(f.x, f.y, 4, { life: 0.5, color: 0xdff4ff, size: 8, alpha: 0.55, grow: 22 });
    this.pop(f.x, f.y, 22, '+1', 0x9fd8ff);
    this.sfx.play('plop', { ...this.sight(f.x, f.y) });
    this.sfx.play('pickup', { gapMs: 80 });
    this.say('toast.fishCaught', 2200);
    this.onEvent('fish', 'fish');
    this.gainXp(XP.fish);
  }

  /** Reel the line in without a catch. */
  reelIn() {
    if (!this.fishing) return;
    this.fishing = null;
    this.sfx.play('pickup', { vol: 0.4 });
  }

  /** The line that is out: the float flies, floats, and dips when a fish takes it. */
  stepFishing(dt) {
    const f = this.fishing;
    if (!f) return;
    const p = this.player;
    // Anything but standing still with the rod in hand reels the line in.
    if (p.dead || p.swim || p.moving || this.handTool()?.kind !== 'rod') {
      this.reelIn();
      return;
    }
    f.t += dt;
    if (f.state === 'cast') {
      if (f.t < FISHING.cast) return;
      f.state = 'wait';
      f.t = 0;
      this.puff(f.x, f.y, 2, { life: 0.5, color: 0xdff4ff, size: 6, alpha: 0.5, grow: 18 });
      this.sfx.play('plop', { ...this.sight(f.x, f.y), vol: 0.7 });
    } else if (f.state === 'wait') {
      if (f.t < f.biteAt) return;
      f.state = 'bite';
      f.t = 0;
      this.burst(f.x, f.y, 4, { count: 10, speed: 90, up: 110, color: 0xdff4ff, color2: 0xffffff, size: 2.4, life: 0.4 });
      this.sfx.play('plop', { ...this.sight(f.x, f.y) });
      this.sfx.play('bite', { vol: 0.8 });
    } else if (f.t > FISHING.window) {
      this.fishing = null;
      this.say('toast.fishGotAway', 2200);
    }
  }

  // =================================================================== structures

  /** A door stands open while the survivor or a companion is at it. The dead never get through: they break it like a wall. */
  stepDoors() {
    const { structAt, zworld, zstat, zpos } = this;
    const open = (x, y) => {
      const cx = Math.floor(x / TILE);
      const cy = Math.floor(y / TILE);
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const tx = cx + ox;
          const ty = cy + oy;
          if (tx < 0 || ty < 0 || tx >= GRID || ty >= GRID) continue;
          const s = structAt[ty * GRID + tx];
          if (s && s.def.door && dist(x, y, s.x, s.y) < PIECES.doorRange) s.open = true;
        }
      }
    };
    for (const s of this.structures) if (s.def.door) s.open = false;
    open(this.player.x, this.player.y);
    for (let s = 0; s < zworld.count; s++) if (zstat.mode[s] === 4) open(zpos.x[s], zpos.y[s]);
  }

  stepStructures(dt, now) {
    const sky = WEATHER.kinds[this.weather];
    for (const s of this.structures) {
      if (s.dead) continue;
      if (s.hitT > 0) s.hitT -= dt;
      const def = s.def;
      s.anim += dt;
      if (s.crop && s.crop.t < CROP.time) {
        s.crop.t = Math.min(CROP.time, s.crop.t + dt * sky.growth);
        if (s.crop.t >= CROP.time) this.toast(t('toast.farmRipe'));
      }
      if (def.fire && s.fuel > 0) {
        s.fuel = Math.max(0, s.fuel - dt * sky.fuel);
        if (this.rand() < dt * 7 && dist(s.x, s.y, this.player.x, this.player.y) < 900) {
          this.particles.spawn({ x: s.x + (this.rand() - 0.5) * 16, y: s.y + (this.rand() - 0.5) * 10, z: 20, vx: (this.rand() - 0.5) * 14, vy: (this.rand() - 0.5) * 14, vz: 40 + this.rand() * 40, life: 0.6, color: 0xffb347, size: 2, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
        }
        if (s.fuel === 0) this.toast(t('toast.fireDied', { name: def.name }));
      }
      if (def.trap) {
        s.cd -= dt;
        if (s.cd <= 0) {
          for (let z = 0; z < this.zworld.count; z++) {
            if (this.zstat.mode[z] >= 4 || !circleOverlapsCircle(this.zpos.x[z], this.zpos.y[z], this.zstat.r[z], s.x, s.y, s.r + 2)) continue;
            this.damageMob(z, def.dmg, s.x, s.y, 40);
            s.cd = 0.7;
            this.sfx.play('hit', { ...this.sight(s.x, s.y), gapMs: 80 });
            if (--s.hp <= 0) this.destroyStructure(s);
            break;
          }
        }
      }
      if (def.range) {
        s.cd -= dt;
        if (s.cd > 0 || this.zworld.count === 0) continue;
        const target = this.nearestMob(s.x, s.y, this.towerStat(s, 'range'), true);
        if (target < 0) continue;
        if (s.ammo <= 0) {
          if (now - s.warnAt > 6000) {
            s.warnAt = now;
            this.toast(t('toast.noAmmo', { name: def.name }));
          }
          continue;
        }
        s.cd = this.towerStat(s, 'cd');
        this.fire(s, target);
      }
    }
  }

  fire(s, target) {
    const def = s.def;
    const z = this.zworld;
    const zx = this.zpos.x[target];
    const zy = this.zpos.y[target];
    s.ammo--;
    this.sfx.play(def.splash ? 'thunk' : 'bow', { ...this.sight(s.x, s.y), gapMs: 40 });
    if (def.splash) {
      const T = Math.max(0.45, dist(s.x, s.y, zx, zy) / 420);
      this.shots.push({ kind: 'stone', x: s.x, y: s.y, z: s.def.muzzle, sx: s.x, sy: s.y, sz: s.def.muzzle, tx: zx, ty: zy, t: 0, T, dmg: this.towerStat(s, 'dmg'), splash: this.towerStat(s, 'splash') });
      return;
    }
    for (let i = 0; i < (def.volley ?? 1); i++) {
      this.shots.push({
        kind: 'arrow', x: s.x, y: s.y, z: s.def.muzzle, entity: z.entityAt(target), tx: zx, ty: zy, tz: this.zstat.r[target] * 1.6, speed: 560, delay: i * 0.09,
        dmg: this.towerStat(s, 'dmg'), poison: this.towerStat(s, 'poison'), scorch: def.scorch ?? 0, chill: def.chill ?? 0, life: 2.2,
      });
    }
  }

  /** Arrows fly straight over the ground plane, dropping from muzzle height to chest height; stones lob. */
  stepShots(dt) {
    const z = this.zworld;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const sh = this.shots[i];
      if (sh.kind === 'stone') {
        sh.t += dt;
        const k = Math.min(1, sh.t / sh.T);
        sh.x = sh.sx + (sh.tx - sh.sx) * k;
        sh.y = sh.sy + (sh.ty - sh.sy) * k;
        sh.z = sh.sz * (1 - k) + Math.sin(k * Math.PI) * 90;
        if (k < 1) continue;
        for (let s = z.count - 1; s >= 0; s--) {
          if (this.zstat.mode[s] < 4 && dist(this.zpos.x[s], this.zpos.y[s], sh.tx, sh.ty) < sh.splash + this.zstat.r[s]) this.damageMob(s, sh.dmg, sh.tx, sh.ty, 160);
        }
        this.burst(sh.tx, sh.ty, 4, { count: 22, speed: 190, up: 110, color: 0xcdbb95, color2: 0x77756f, size: 3.4, life: 0.5 });
        this.puff(sh.tx, sh.ty, 6, { life: 0.6, color: 0xe9dcb4, size: 12, alpha: 0.55, grow: 26 });
        this.juice.shake(0.3);
        this.sfx.play('boom', { ...this.sight(sh.tx, sh.ty) });
        this.shots.splice(i, 1);
        continue;
      }
      if (sh.delay > 0) {
        sh.delay -= dt;
        continue;
      }
      sh.life -= dt;
      if (sh.foe) {
        // An arrow from the dead flies to where the survivor stood when it was loosed: keep moving and it misses.
        const p = this.player;
        const dx = sh.tx - sh.x;
        const dy = sh.ty - sh.y;
        const k = Math.min(1, (sh.speed * dt) / (Math.hypot(dx, dy) || 1));
        sh.x += dx * k;
        sh.y += dy * k;
        sh.z += (sh.tz - sh.z) * k;
        if (dist(sh.x, sh.y, p.x, p.y) < PLAYER_R + 8) {
          this.hurtPlayer(sh.dmg, sh.fromX, sh.fromY);
          this.shots.splice(i, 1);
        } else if (k >= 1 || sh.life <= 0) {
          this.burst(sh.tx, sh.ty, 4, { count: 4, speed: 60, up: 40, color: 0xcdbb95, color2: 0x8a6a45, size: 2, life: 0.3 });
          this.shots.splice(i, 1);
        }
        continue;
      }
      if (z.alive(sh.entity)) {
        const s = z.slotOf(sh.entity);
        sh.tx = this.zpos.x[s];
        sh.ty = this.zpos.y[s];
        sh.tz = this.zstat.r[s] * 1.6;
      }
      const dx = sh.tx - sh.x;
      const dy = sh.ty - sh.y;
      const d = Math.hypot(dx, dy) || 1;
      const step = sh.speed * dt;
      if (d <= step + 6) {
        if (z.alive(sh.entity)) {
          const s = z.slotOf(sh.entity);
          if (sh.poison) this.zstat.poison[s] = Math.max(this.zstat.poison[s], sh.poison);
          if (sh.scorch) this.zstat.scorch[s] = Math.max(this.zstat.scorch[s], sh.scorch);
          if (sh.chill) this.zstat.chill[s] = Math.max(this.zstat.chill[s], sh.chill);
          this.damageMob(s, sh.mine ? sh.dmg * this.damageMul() : sh.dmg, sh.x - dx, sh.y - dy, sh.mine ? 110 : 70, sh.mine);
        } else if (sh.mine) {
          // A shot aimed at the ground, or at a creature that has since died, hits whatever stands where it lands.
          for (let s = z.count - 1; s >= 0; s--) {
            if (this.zstat.mode[s] >= 4 || dist(this.zpos.x[s], this.zpos.y[s], sh.tx, sh.ty) > this.zstat.r[s] + 12) continue;
            this.damageMob(s, sh.dmg * this.damageMul(), sh.x - dx, sh.y - dy, 110, true);
            break;
          }
        }
        this.burst(sh.tx, sh.ty, sh.tz, { count: 4, speed: 120, up: 40, color: sh.poison ? 0x7fbf4a : 0xfff2c0, color2: sh.poison ? 0x4f8a2e : 0xff9f6b, size: 2, life: 0.22, shape: PARTICLE_SPARKLE });
        this.shots.splice(i, 1);
      } else if (sh.life <= 0) {
        this.shots.splice(i, 1);
      } else {
        const k = step / d;
        sh.x += dx * k;
        sh.y += dy * k;
        sh.z += (sh.tz - sh.z) * k;
      }
    }
  }

  damageStructure(s, dmg) {
    if (s.dead) return;
    s.hp -= dmg;
    s.hitT = 0.2;
    this.burst(s.x, s.y, 16, { count: 6, speed: 90, color: 0x8a6a45, color2: 0x5b4634, size: 2.6, life: 0.4, shape: PARTICLE_RECT });
    this.sfx.play('thunk', { ...this.sight(s.x, s.y), gapMs: 120 });
    if (s.hp <= 0) this.destroyStructure(s);
  }

  /** `taken` is a piece its owner took back down: it comes apart quietly, without the crash of a thing broken. */
  destroyStructure(s, taken = false) {
    s.dead = true;
    if (this.openChest === s) this.openChest = null;
    // What a chest held falls where it stood (a chest taken down by its owner is emptied first).
    if (s.bag) {
      for (const slot of s.bag.slots) if (slot) this.dropItem(slot.itemId, slot.count, s.x, s.y);
      if (!taken) this.toast(t('toast.chestSmashed'));
    }
    if (!taken) {
      this.burst(s.x, s.y, 20, { count: 26, speed: 180, color: 0x8a6a45, color2: 0x5b4634, size: 3.4, life: 0.6, shape: PARTICLE_RECT });
      this.puff(s.x, s.y, 4, { life: 0.6, color: 0xe9dcb4, size: 12, alpha: 0.55, grow: 26 });
      this.sfx.play('boom', { ...this.sight(s.x, s.y), vol: 0.7 });
    }
    this.structures.splice(this.structures.indexOf(s), 1);
    // A path or a floor changes no blocking, but the maps that know the pieces are rebuilt all the same.
    this.world.rebuildBlocked(this.structures);
    this.syncNav();
  }

  /** A building piece taken back down: the piece itself goes back into the pack. */
  takePiece(s) {
    this.destroyStructure(s, true);
    this.puff(s.x, s.y, 8, { life: 0.4, color: 0xe9dcb4, size: 8, alpha: 0.5, grow: 18 });
    this.give({ [s.id]: 1 });
    this.sfx.play('pickup', { ...this.sight(s.x, s.y) });
    this.toast(t('toast.takenBack', { name: s.def.name }));
  }

  // =================================================================== the dead

  /** Put one creature into the store: an undead hunter, or an animal that keeps to its home until roused. */
  spawnMob(kind, x, y, level = 1) {
    const z = this.zworld;
    const k = MOBS[kind];
    const e = z.spawn();
    z.add(e, ZPos, { x, y });
    z.add(e, ZVel, { vx: 0, vy: 0, kx: 0, ky: 0 });
    z.add(e, ZStat, {
      hp: k.hp * mobHp(level), r: k.r, speed: k.speed * (0.9 + this.rand() * 0.2), dmg: k.dmg * mobDmg(level), cd: 0.6, flash: 0, poison: 0, burn: 0,
      anim: this.rand() * 10, atk: 0, kind, dir: 0,
      mode: k.undead ? 0 : k.ally ? 6 : 1, hx: x, hy: y, wx: x, wy: y, wait: this.rand() * 4, stun: 0, rage: 0, lvl: level, fired: 0, buff: 0, scorch: 0, chill: 0,
      stance: 0, hurt: 99, fed: 0,
      cast: k.healer ? k.healer.every * (0.5 + this.rand() * 0.5) : 0,
    });
    if (z.capacity !== this.zCap) {
      this.zCap = z.capacity;
      this.zpos = z.store(ZPos);
      this.zvel = z.store(ZVel);
      this.zstat = z.store(ZStat);
    }
    return e;
  }

  /** The name the test hooks use. */
  spawnZombie(kind, x, y) {
    return this.spawnMob(kind, x, y);
  }

  /** The animals this map starts with. */
  spawnAnimals() {
    for (const [name, homes] of Object.entries(this.world.animalSpawns)) {
      const kind = MOBS.findIndex((m) => m.sprite === name);
      for (const [x, y] of homes) this.spawnMob(kind, x, y);
    }
  }

  /** The castaways of this map, waiting where they were washed up; `only` limits it to some of them (by index). */
  spawnCastaways(only = null) {
    this.world.castaways.forEach(([x, y], i) => {
      if (!only || only.includes(i)) this.spawnMob(VILLAGER_KIND, x, y);
    });
  }

  /** Each dawn the animals a night of hunting took come back, away from the player. */
  respawnAnimals() {
    for (const [name, homes] of Object.entries(this.world.animalSpawns)) {
      const kind = MOBS.findIndex((m) => m.sprite === name);
      let have = 0;
      for (let s = 0; s < this.zworld.count; s++) if (this.zstat.kind[s] === kind) have++;
      for (let i = have; i < this.world.map.animals[name] && homes.length > 0; i++) {
        const h = homes[Math.floor(this.rand() * homes.length)];
        if (dist(h[0], h[1], this.player.x, this.player.y) > 420) this.spawnMob(kind, h[0], h[1]);
      }
    }
  }
  rollKind() {
    // One roll of the die picks the kind from fixed bands, so that a kind keeps its share once it has come in: each
    // band is only open from the wave its kind first appears in.
    const r = this.rand();
    const w = this.wave + this.waveBase; // a level's first night brings what its base says it should
    if (w >= 6 && r < 0.08) return HEALER_KIND; // menders from the sixth wave
    if (w >= 5 && r >= 0.08 && r < 0.18) return GUARD_KIND; // guards from the fifth
    if (w >= 4 && r >= 0.18 && r < 0.30) return 2; // brutes from the fourth wave
    if (w >= 3 && r >= 0.30 && r < 0.40) return GHOST_KIND; // wraiths from the third
    if (w >= 3 && r >= 0.40 && r < 0.55) return ARCHER_KIND; // archers from the third
    if (w >= 2 && r >= 0.55 && r < 0.80) return 1; // runners from the second
    return 0;
  }

  pickShore() {
    const p = this.player;
    const shore = this.world.shore;
    for (let tries = 0; tries < 14; tries++) {
      const s = shore[Math.floor(this.rand() * shore.length)];
      const d = dist(s[0], s[1], p.x, p.y);
      if (d > 380 && d < 980) return s;
    }
    return null;
  }

  /** The creature nearest to a point; `hostileOnly` leaves out animals that are not hunting. */
  nearestMob(x, y, range, hostileOnly = false) {
    let best = -1;
    let bestD = range;
    for (let s = 0; s < this.zworld.count; s++) {
      if (this.zstat.mode[s] >= 4 || (hostileOnly && this.zstat.mode[s] !== 0)) continue;
      const d = dist(x, y, this.zpos.x[s], this.zpos.y[s]);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }
  damageMob(s, dmg, fromX, fromY, knock, byPlayer = false, heavy = false) {
    const st = this.zstat;
    if (st.mode[s] >= 4) return; // companions are not targets: `hurtCompanion` is how they take a blow
    const def = MOBS[st.kind[s]];
    const turned = def.armor && !heavy; // a heavy blow (an axe or a pick in the survivor's hand) goes through plate
    if (turned) {
      // Plate turns a light blow: the blow loses `armor` of its damage, never all of it, and it barely moves the wearer.
      dmg = Math.max(1, dmg - def.armor);
      knock *= 0.4;
    }
    st.hp[s] -= dmg;
    st.flash[s] = 1;
    st.stun[s] = def.undead ? (def.heavy ? 0.04 : 0.2) : 0.14;
    const x = this.zpos.x[s];
    const y = this.zpos.y[s];
    const d = dist(fromX, fromY, x, y) || 1;
    const nx = (x - fromX) / d;
    const ny = (y - fromY) / d;
    this.zvel.kx[s] += nx * knock;
    this.zvel.ky[s] += ny * knock;
    // The blow: chips fly away from the attacker, sparks along the blow, a flash where it landed.
    const gore = def.undead ? [0x5f7a52, 0x2f3a2a] : [0xb8324a, 0xffd0c0];
    this.burst(x, y, 22, { count: 9, speed: 170, up: 90, color: gore[0], color2: gore[1], size: 2.8, life: 0.4, shape: PARTICLE_RECT });
    for (let i = 0; i < 5; i++) {
      const a = Math.atan2(ny, nx) + (this.rand() - 0.5) * 1.2;
      const sp = 120 + this.rand() * 160;
      this.particles.spawn({ x, y, z: 22, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 40 + this.rand() * 80, gravityZ: 200, life: 0.25, color: 0xfff2c0, size: 2.2, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
    }
    this.impact(x, y, 20);
    if (turned) this.sfx.play('clang', { ...this.sight(x, y), gapMs: 120 });
    this.pop(x, y, 34, String(Math.round(dmg)), byPlayer ? 0xffffff : 0xffe08a, dmg >= 18);
    // A wounded animal fights back, and its pack with it.
    if (!def.undead && st.mode[s] !== 0) {
      st.mode[s] = 0;
      st.rage[s] = 10;
      if (def.pack) {
        for (let j = 0; j < this.zworld.count; j++) {
          if (j !== s && MOBS[st.kind[j]].sprite === def.sprite && dist(x, y, this.zpos.x[j], this.zpos.y[j]) < def.pack) {
            st.mode[j] = 0;
            st.rage[j] = 10;
          }
        }
      }
    }
    if (st.hp[s] <= 0) {
      // A killing blow holds the frame longer and shakes harder.
      this.juice.hitstop(80, this.clock.simTimeMs, 140);
      this.juice.shake(0.42);
      this.killMob(s);
    }
  }
  killMob(s, quiet = false, xp = true) {
    const z = this.zworld;
    this.palRoutes.delete(z.entityAt(s));
    const kind = this.zstat.kind[s];
    const def = MOBS[kind];
    const x = this.zpos.x[s];
    const y = this.zpos.y[s];
    this.corpses.push({ x, y, kind, dir: this.zstat.dir[s], mode: this.zstat.mode[s], t: 0 });
    z.despawn(z.entityAt(s));
    if (quiet) return;
    this.burst(x, y, 22, { count: 16, speed: 150, color: def.undead ? 0x7f9a6a : 0xc24a4a, color2: def.undead ? 0x3a4a34 : 0x7a1f1f, size: 3, life: 0.5, shape: PARTICLE_RECT });
    this.sfx.play('splat', { ...this.sight(x, y), gapMs: 90 });
    this.kills++;
    this.onEvent('kill', def.sprite);
    if (xp) this.gainXp(xpForKill(def.sprite, this.zstat.lvl[s]));
    for (const [id, min, max, chance] of def.drops) {
      if (this.rand() >= chance) continue;
      for (let i = min + Math.floor(this.rand() * (max - min + 1)); i > 0; i--) {
        this.dropItem(id, 1, x + (this.rand() - 0.5) * 24, y + (this.rand() - 0.5) * 16);
      }
    }
    if (def.leader) {
      // The dead lose heart: those near the fallen leader are dazed.
      for (let j = 0; j < z.count; j++) {
        if (MOBS[this.zstat.kind[j]].undead && dist(x, y, this.zpos.x[j], this.zpos.y[j]) < 260) this.zstat.stun[j] = Math.max(this.zstat.stun[j], 2.5);
      }
      this.say('toast.leaderDown', 3200);
      this.juice.shake(0.5);
    }
  }
  // =================================================================== companions

  /** The character drawn for a creature in a mode: a companion's own look, or the stand-in while the atlas has none. */
  actorOf(def, mode = 0) {
    const name = mode === 4 || mode === 5 ? def.allySprite ?? def.sprite : def.sprite;
    return this.atlas.frames[`chars/${name}/walk/d0/f0`] ? name : def.fallback ?? def.sprite;
  }

  /** The companions: what they are, where they stand, how they are, and what they were told. */
  pals() {
    const out = [];
    for (let s = 0; s < this.zworld.count; s++) {
      if (this.zstat.mode[s] !== 4) continue;
      const def = MOBS[this.zstat.kind[s]];
      out.push({
        slot: s, entity: this.zworld.entityAt(s), kind: this.zstat.kind[s], sprite: def.sprite, x: this.zpos.x[s], y: this.zpos.y[s],
        hp: this.zstat.hp[s], max: def.hp * mobHp(this.zstat.lvl[s]), stance: this.zstat.stance[s], lvl: this.zstat.lvl[s],
        fed: this.zstat.fed[s], hungry: !!def.tame && this.zstat.fed[s] <= 0,
      });
    }
    return out;
  }

  /** How many companions there are, how many were told to follow, and how many wolves are hungry (they wait for meat). */
  palTally() {
    let n = 0;
    let follow = 0;
    let hungry = 0;
    for (let s = 0; s < this.zworld.count; s++) {
      if (this.zstat.mode[s] !== 4) continue;
      n++;
      if (this.zstat.stance[s] === 0) follow++;
      if (MOBS[this.zstat.kind[s]].tame && this.zstat.fed[s] <= 0) hungry++;
    }
    return { n, follow, stay: n - follow, hungry };
  }

  /** The castaways still waiting to be found: where they stand, and which of the map's spots it is. */
  castaways() {
    const out = [];
    for (let s = 0; s < this.zworld.count; s++) {
      if (this.zstat.mode[s] !== 6) continue;
      const x = this.zpos.x[s];
      const y = this.zpos.y[s];
      // The spot is the one they were put on (crowds may shove them about, but they walk back to it).
      const hx = this.zstat.hx[s];
      const hy = this.zstat.hy[s];
      out.push({ slot: s, entity: this.zworld.entityAt(s), x, y, home: this.world.castaways.findIndex(([cx, cy]) => Math.abs(cx - hx) < 2 && Math.abs(cy - hy) < 2) });
    }
    return out;
  }

  /** The pack slot holding something from `list`: the one in hand, else the first. -1 when there is none. */
  foodSlot(list) {
    const p = this.player;
    if (p.hand >= 0 && p.inv[p.hand] && list.includes(p.inv[p.hand].itemId)) return p.hand;
    return p.inv.findIndex((s) => s && list.includes(s.itemId));
  }

  /** Eat one item from `list` out of the pack; returns its id, or null when the pack holds none. */
  takeFood(list) {
    const p = this.player;
    const i = this.foodSlot(list);
    if (i < 0) return null;
    const id = p.inv[i].itemId;
    if (--p.inv[i].count <= 0) {
      p.inv[i] = null;
      if (p.hand === i) p.hand = -1;
    }
    return id;
  }

  /** What a click on a creature means: feed a wolf or a castaway when they will take food, else fight. */
  mobOrder(entity) {
    const s = this.zworld.slotOf(entity);
    const mode = this.zstat.mode[s];
    if (mode === 6) return { kind: 'recruit', entity };
    // A wild wolf that smells raw meat in the pack takes it from you instead of fighting.
    if (MOBS[this.zstat.kind[s]].tame && this.foodSlot(TAME_FOOD) >= 0) return { kind: 'tame', entity };
    return { kind: 'mob', entity };
  }

  /** A creature becomes a companion: it follows, fights, and mends. */
  join(s) {
    const st = this.zstat;
    const def = MOBS[st.kind[s]];
    st.mode[s] = 4;
    st.stance[s] = 0;
    st.rage[s] = 0;
    st.stun[s] = 0;
    st.atk[s] = 0;
    st.lvl[s] = this.level;
    st.hp[s] = def.hp * mobHp(this.level);
    st.dmg[s] = def.dmg * mobDmg(this.level);
    st.hx[s] = this.zpos.x[s];
    st.hy[s] = this.zpos.y[s];
    st.hurt[s] = 0;
    st.fed[s] = PALS.fedFor; // the meal it has just taken
    st.cd[s] = 0.5;
    this.burst(st.hx[s], st.hy[s], 26, { count: 12, speed: 90, up: 110, color: 0xff8fb0, color2: 0xffffff, size: 2.6, life: 0.7, shape: PARTICLE_SPARKLE });
    this.sfx.play('craft', { vol: 0.7 });
  }

  /** Feed a wild wolf: it becomes a companion. */
  tameWolf(entity) {
    if (!this.zworld.alive(entity)) return false;
    const s = this.zworld.slotOf(entity);
    const st = this.zstat;
    if (!MOBS[st.kind[s]].tame) return false;
    if (this.palTally().n >= PALS.max || this.pals().filter((c) => c.kind === WOLF_KIND).length >= PALS.maxWolves) {
      this.say('toast.palFull');
      this.sfx.play('deny');
      return false;
    }
    if (!this.takeFood(TAME_FOOD)) {
      this.say('toast.needRaw');
      this.sfx.play('deny');
      return false;
    }
    this.join(s);
    this.say('toast.tamed', 3200);
    this.onEvent('tame');
    this.gainXp(XP.tame);
    return true;
  }

  /** Feed a hungry wolf of yours: it eats, and goes back to following. */
  feedWolf(entity) {
    if (!this.zworld.alive(entity)) return false;
    const s = this.zworld.slotOf(entity);
    const st = this.zstat;
    if (st.mode[s] !== 4 || !MOBS[st.kind[s]].tame || st.fed[s] > 0) return false;
    if (!this.takeFood(TAME_FOOD)) {
      this.say('toast.palNeedRaw', 2600, { name: this.palName(MOBS[st.kind[s]].sprite) });
      this.sfx.play('deny');
      return false;
    }
    st.fed[s] = PALS.fedFor;
    this.burst(this.zpos.x[s], this.zpos.y[s], 26, { count: 12, speed: 90, up: 110, color: 0xff8fb0, color2: 0xffffff, size: 2.6, life: 0.7, shape: PARTICLE_SPARKLE });
    this.say('toast.palFed', 2600, { name: this.palName(MOBS[st.kind[s]].sprite) });
    this.sfx.play('pickup', { vol: 0.6 });
    return true;
  }

  /** The nearest raw meat or meat lying on the ground within `reach` of (x, y), or null. */
  meatOnGround(x, y, reach) {
    let best = null;
    let bd = reach;
    for (const o of this.ground) {
      if (o.gone || !TAME_FOOD.includes(o.id)) continue;
      const d = dist(o.x, o.y, x, y);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  /**
   * A companion or a castaway never stands inside the survivor: it steps out of his way, as a body would. He is not
   * blocked by it (being held in a doorway by a wolf would be worse than the overlap). Walking into one (his heading
   * this step is (hx, hy); (0, 0) when he is standing), it steps out to one side of his line; standing beside one, it
   * is simply put at arm's length.
   */
  giveWay(t, r, slot, hx = 0, hy = 0) {
    const p = this.player;
    const dx = t.x - p.x;
    const dy = t.y - p.y;
    const min = r + PLAYER_R + PALS.gap;
    const d = Math.hypot(dx, dy);
    if (d >= min) return;
    // Straight out from him (dead on top of him: out to one side).
    let mx = d > 0.5 ? (dx / d) * (min - d) : min;
    let my = d > 0.5 ? (dy / d) * (min - d) : 0;
    if (hx || hy) {
      // The side is the one it is already on; dead ahead, the one its place among the creatures says.
      const along = dx * hx + dy * hy;
      const side = dx * -hy + dy * hx;
      if (along > 0.5 * d || d <= 0.5) {
        const sgn = Math.abs(side) > 2 ? Math.sign(side) : slot % 2 ? 1 : -1;
        const need = min - Math.abs(side);
        if (need > 0) { mx = -hy * sgn * need; my = hx * sgn * need; }
      }
    }
    const need = Math.hypot(mx, my);
    if (need < 1e-6) return;
    const step = Math.min(need, 8); // a quick step, not a jump
    this.slide(t, (mx / need) * step, (my / need) * step, r, true);
  }

  /** Share cooked food with a castaway: they become a companion. */
  recruit(entity) {
    if (!this.zworld.alive(entity)) return false;
    const s = this.zworld.slotOf(entity);
    if (this.zstat.mode[s] !== 6) return false;
    if (this.palTally().n >= PALS.max) {
      this.say('toast.palFull');
      this.sfx.play('deny');
      return false;
    }
    if (!this.takeFood(RECRUIT_FOOD)) {
      this.say('toast.needCooked');
      this.sfx.play('deny');
      return false;
    }
    this.join(s);
    this.say('toast.recruited', 3200);
    this.onEvent('recruit');
    this.gainXp(XP.recruit);
    return true;
  }

  /** A companion changes its orders: follow the survivor, or stay where it stands. */
  toggleStance(entity) {
    if (!this.zworld.alive(entity)) return;
    const s = this.zworld.slotOf(entity);
    const st = this.zstat;
    if (st.mode[s] !== 4) return;
    const stay = st.stance[s] === 0;
    st.stance[s] = stay ? 1 : 0;
    st.hx[s] = this.zpos.x[s];
    st.hy[s] = this.zpos.y[s];
    this.say(stay ? 'toast.palStay' : 'toast.palFollow', 2200, { name: this.palName(st.kind[s]) });
    this.sfx.play('pickup', { vol: 0.6 });
  }

  /** F, or the panel: if any companion is following, they all stay where they are; otherwise they all follow. */
  toggleAllStances() {
    const st = this.zstat;
    let any = false;
    let stay = false;
    for (let s = 0; s < this.zworld.count; s++) {
      if (st.mode[s] !== 4) continue;
      any = true;
      if (st.stance[s] === 0) stay = true;
    }
    if (!any) return;
    for (let s = 0; s < this.zworld.count; s++) {
      if (st.mode[s] !== 4) continue;
      st.stance[s] = stay ? 1 : 0;
      st.hx[s] = this.zpos.x[s];
      st.hy[s] = this.zpos.y[s];
    }
    this.say(stay ? 'toast.palsStay' : 'toast.palsFollow', 2200);
    this.sfx.play('pickup', { vol: 0.6 });
  }

  /** The creature a companion in slot `s` goes for: the nearest thing hunting or breaking the camp, within its reach. -1 when there is none. */
  allyTarget(s, x, y) {
    const st = this.zstat;
    // One told to stay holds its ground: it strikes only what comes near its post (the dead that come to break the
    // camp included) and goes back to it between blows, so a fight cannot drag it away. One that follows goes out
    // to meet whatever is hunting you or breaking the camp. A hungry wolf holds its ground too: it is waiting for meat.
    const stay = st.stance[s] === 1 || (MOBS[st.kind[s]].tame && st.fed[s] <= 0);
    const cx = stay ? st.hx[s] : x;
    const cy = stay ? st.hy[s] : y;
    const reach = stay ? PALS.hold : PALS.guard;
    let best = -1;
    let bestD = reach;
    for (let j = 0; j < this.zworld.count; j++) {
      const mode = st.mode[j];
      if (mode !== 0 && mode !== 3) continue;
      const d = dist(cx, cy, this.zpos.x[j], this.zpos.y[j]);
      if (d < bestD) { bestD = d; best = j; }
    }
    return best;
  }

  /**
   * A companion's way round what bars its straight line to a foe at (fx, fy): the survivor's own pathfinding, through
   * the gates. The route is worked out again when the foe has moved to another tile, and every half second.
   */
  palRoute(ent, x, y, fx, fy, now) {
    let c = this.palRoutes.get(ent);
    if (!c) {
      c = { key: -1, at: -1e9, path: null, i: 0, target: -1, near: Infinity, since: now };
      this.palRoutes.set(ent, c);
    }
    const key = Math.floor(fx / TILE) * 1000 + Math.floor(fy / TILE);
    if (c.key !== key || now - c.at > 500) {
      c.key = key;
      c.at = now;
      const free = this.freeTileNear(Math.floor(fx / TILE), Math.floor(fy / TILE), x, y);
      // It may be standing in the tile of a tree or a rock (round things leave room round their foot): start from the free tile beside it.
      const sx = Math.floor(x / TILE);
      const sy = Math.floor(y / TILE);
      const from = this.world.tileOk(sx, sy, true) ? [x / TILE, y / TILE] : this.freeTileNear(sx, sy, x, y)?.map((t) => t + 0.5) ?? null;
      c.path = free && from ? findGridPath(this.tileOk, from[0], from[1], free[0] + 0.5, free[1] + 0.5, { offset: 0, maxRadius: 48, maxExpand: 9000 }) : null;
      c.i = c.path && c.path.length > 1 ? 1 : 0; // the first waypoint is where it stood when the route was worked out
    }
    while (c.path && c.i < c.path.length && dist(x, y, c.path[c.i][0] * TILE, c.path[c.i][1] * TILE) < 12) c.i++;
    return c;
  }

  /** A companion took a blow. A wolf that falls is lost; a villager is knocked out and comes round at dawn. */
  hurtCompanion(s, dmg) {
    const st = this.zstat;
    if (st.mode[s] !== 4) return;
    const def = MOBS[st.kind[s]];
    st.hp[s] -= dmg;
    st.flash[s] = 1;
    st.hurt[s] = 0;
    this.burst(this.zpos.x[s], this.zpos.y[s], 22, { count: 7, speed: 120, color: 0xb8324a, color2: 0xffd0c0, size: 2.4, life: 0.35, shape: PARTICLE_RECT });
    this.pop(this.zpos.x[s], this.zpos.y[s], 34, String(Math.round(dmg)), 0xff9a8a);
    this.sfx.play('hurt', { ...this.sight(this.zpos.x[s], this.zpos.y[s]), gapMs: 150, vol: 0.6 });
    if (st.hp[s] > 0) return;
    st.hp[s] = 0;
    st.atk[s] = 0;
    if (def.ally) {
      st.mode[s] = 5;
      this.say('toast.palDown', 3200, { name: this.palName(def.sprite) });
    } else {
      this.killMob(s, true); // quiet: no experience, no drops, no kill counted
      this.say('toast.palLost', 3200);
    }
  }

  /** A companion's name in the current language. The lookup lives here, away from the methods whose own short
   *  variable names the bundler may give to the `t` import (see `say`). */
  palName(sprite) {
    return t(`pal.${sprite}`);
  }

  /** A short line about a companion, a castaway, or a wild wolf that could be fed. */
  describePal(slot) {
    const st = this.zstat;
    const def = MOBS[st.kind[slot]];
    const mode = st.mode[slot];
    if (mode === 4 || mode === 5) {
      const name = this.palName(def.sprite);
      if (mode === 5) return { text: t('hint.palDown', { name }) };
      const hp = { name, hp: Math.ceil(st.hp[slot]), max: Math.round(def.hp * mobHp(st.lvl[slot])) };
      // A hungry wolf waits for meat: it will not follow until it has eaten.
      if (def.tame && st.fed[slot] <= 0) return { text: t(this.foodSlot(TAME_FOOD) >= 0 ? 'hint.palHungry' : 'hint.palHungryNoFood', hp) };
      return { text: t(st.stance[slot] ? 'hint.palStay' : 'hint.palFollow', hp) };
    }
    if (mode === 6) return { text: t(this.foodSlot(RECRUIT_FOOD) >= 0 ? 'hint.castaway' : 'hint.castawayHungry') };
    return { text: t(this.foodSlot(TAME_FOOD) >= 0 ? 'hint.wolfTame' : 'hint.wolfWild') };
  }

  stepMobs(dt, now) {
    const z = this.zworld;
    const p = this.player;
    const camp = this.campPoint();
    // Which way the survivor walked this step, for the living who are his to step out of his way. A stride of more
    // than a few steps is a leap or a teleport, not a walk.
    const stepX = p.x - (this.wasX ?? p.x);
    const stepY = p.y - (this.wasY ?? p.y);
    const stride = Math.hypot(stepX, stepY);
    this.wasX = p.x;
    this.wasY = p.y;
    const hx = stride > 0.4 && stride < 14 * Math.max(1, dt * 60) ? stepX / stride : 0;
    const hy = stride > 0.4 && stride < 14 * Math.max(1, dt * 60) ? stepY / stride : 0;
    if (this.phase === 'night' && this.nightSpawned < waveSize(this.wave + this.waveBase)) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = Math.max(0.9, 2 - 0.06 * (this.wave + this.waveBase));
        const rift = this.rifts.length ? this.rifts[this.nightSpawned % this.rifts.length] : null;
        const at = rift ? [rift.x + (this.rand() - 0.5) * 22, rift.y + (this.rand() - 0.5) * 22] : this.pickShore();
        if (at) {
          const kind = this.rollKind();
          const def = MOBS[kind];
          // Two in five of the plain dead go for the camp's buildings; archers, menders, wraiths and the leader hunt the survivor.
          const siege = !!camp && !def.archer && !def.leader && !def.healer && !def.ghost && this.nightSpawned % SIEGE_EVERY < 2;
          const e = this.spawnMob(kind, at[0], at[1], waveLevel(this.wave + this.waveBase));
          if (siege) this.zstat.mode[this.zworld.slotOf(e)] = 3;
          if (!this.met.has(def.sprite)) {
            // The first of a new kind comes with a word on what makes it different.
            this.met.add(def.sprite);
            if (def.armor) this.say('toast.guard', 4200);
            else if (def.healer) this.say('toast.healer', 4200);
            else if (def.ghost) this.say('toast.ghost', 4200);
          }
          if (rift) rift.n++;
          this.nightSpawned++;
        }
      }
      if (this.leaderDue && this.nightSpawned >= Math.min(3, waveSize(this.wave + this.waveBase))) {
        // Every fifth wave a leader comes out of the first rift, once the wave has begun to arrive.
        const rift = this.rifts[0] ?? null;
        const at = rift ? [rift.x, rift.y] : this.pickShore();
        if (at) {
          this.spawnMob(LEADER_KIND, at[0], at[1], waveLevel(this.wave + this.waveBase));
          if (rift) rift.n++;
          this.leaderDue = false;
          this.say('toast.leader', 3200);
          this.sfx.play('horn', { vol: 0.7 });
        }
      }
    }
    let leaderEntity = -1;
    for (let s = 0; s < z.count; s++) {
      if (MOBS[this.zstat.kind[s]].leader) { leaderEntity = z.entityAt(s); break; }
    }
    const cell = Math.floor(p.y / TILE) * GRID + Math.floor(p.x / TILE);
    if ((cell !== this.navCell || this.navDirty) && now - this.navAt > 220) {
      this.navCell = cell;
      this.navAt = now;
      this.navDirty = false;
      this.flow.compute(0, p.x, p.y);
      this.flowAlly.compute(0, p.x, p.y);
    }
    if (camp && now - this.siegeAt > 500) {
      this.siegeAt = now;
      this.siege.compute(0, camp.x, camp.y);
    }
    if (z.count === 0) return;
    const { zpos, zvel, zstat } = this;
    const grid = z.syncSpatial(zpos.x, zpos.y, { originX: 0, originY: 0, width: WORLD, height: WORLD, cellSize: 48 });
    const decay = knockbackDecay(dt, 0.12);
    const steer = Math.min(1, 5 * dt);
    const t = this.tmp;
    for (let s = z.count - 1; s >= 0; s--) {
      if (zstat.poison[s] > 0) {
        zstat.poison[s] -= dt;
        zstat.hp[s] -= 5 * dt;
        if (zstat.hp[s] <= 0) {
          this.killMob(s);
          continue;
        }
      }
      if (zstat.scorch[s] > 0) {
        // Alight from a fire tower: it burns at a steady rate until the fire goes out.
        zstat.scorch[s] -= dt;
        zstat.hp[s] -= SCORCH_DPS * dt;
        if (this.rand() < dt * 9) {
          this.particles.spawn({ x: zpos.x[s], y: zpos.y[s], z: 24, vx: (this.rand() - 0.5) * 16, vy: (this.rand() - 0.5) * 16, vz: 50 + this.rand() * 40, life: 0.45, color: 0xffb347, size: 2.4, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
        }
        if (zstat.hp[s] <= 0) {
          this.killMob(s);
          continue;
        }
      }
      if (zstat.chill[s] > 0) zstat.chill[s] -= dt;
      if (zstat.burn[s] > 0) {
        zstat.burn[s] -= dt;
        zstat.hp[s] -= 45 * dt;
        if (this.rand() < dt * 8) {
          this.particles.spawn({ x: zpos.x[s], y: zpos.y[s], z: 24, vx: (this.rand() - 0.5) * 16, vy: (this.rand() - 0.5) * 16, vz: 50 + this.rand() * 40, life: 0.5, color: 0xffb347, size: 2.4, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
        }
        if (zstat.hp[s] <= 0 || zstat.burn[s] <= 0) {
          this.killMob(s, false, false); // burned by the dawn: a kill, but none of the experience
          continue;
        }
      }
      zstat.flash[s] = Math.max(0, zstat.flash[s] - dt * 5);
      zstat.cd[s] -= dt;
      if (zstat.stun[s] > 0) zstat.stun[s] -= dt;
      if (zstat.rage[s] > 0) zstat.rage[s] -= dt;
      const x = zpos.x[s];
      const y = zpos.y[s];
      const r = zstat.r[s];
      const def = MOBS[zstat.kind[s]];
      if (def.healer) zstat.cast[s] -= dt; // counted here, so that a cooldown on its bite does not stretch the wait
      // A blow spoils an archer's draw: the shot waits.
      if (def.archer && zstat.stun[s] > 0 && zstat.atk[s] > 0) {
        zstat.atk[s] = 0;
        zstat.cd[s] = Math.max(zstat.cd[s], 0.9);
      }
      // The leader rouses the dead around it: they move and hit harder while it stands.
      const ls = leaderEntity >= 0 && z.alive(leaderEntity) ? z.slotOf(leaderEntity) : -1;
      const leader = ls >= 0 && MOBS[zstat.kind[ls]].leader ? MOBS[zstat.kind[ls]].leader : null;
      const buffed = !!leader && s !== ls && def.undead && dist(x, y, zpos.x[ls], zpos.y[ls]) < leader.aura;
      zstat.buff[s] = buffed ? 1 : 0;
      const dmgMul = buffed ? leader.dmg : 1;
      // The dead fear fire: stepping into a lit fire's embers burns them. A campfire is also a weapon.
      let scorched = false;
      for (const b of this.structures) {
        if (zstat.mode[s] < 4 && b.def.fire && b.fuel > 0 && dist(x, y, b.x, b.y) < 40) {
          scorched = true;
          break;
        }
      }
      if (scorched) {
        zstat.hp[s] -= 18 * dt;
        zstat.flash[s] = Math.max(zstat.flash[s], 0.55);
        if (this.rand() < dt * 10) {
          this.particles.spawn({ x, y, z: 16, vx: (this.rand() - 0.5) * 24, vy: (this.rand() - 0.5) * 24, vz: 50 + this.rand() * 40, life: 0.45, color: 0xffb347, size: 2.4, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
        }
        if (zstat.hp[s] <= 0) {
          this.killMob(s);
          continue;
        }
      }
      zstat.anim[s] += dt * (0.7 + zstat.speed[s] / 55);
      if (zstat.atk[s] > 0) zstat.atk[s] -= dt;

      // Where to go. The undead hunt the player, or besiege the camp when they were sent to (mode 3). An animal hunts
      // only while roused (mode 0); otherwise it wanders near its home (mode 1) or walks back to it (mode 2).
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      let gx = 0;
      let gy = 0;
      let speed = zstat.speed[s] * (buffed ? leader.speed : 1);
      let chase = true;
      // A companion (mode 4), one knocked out (5) or a castaway waiting to be found (6) is not a hunter.
      const ally = zstat.mode[s] >= 4;
      if (ally && this.roadMask[Math.floor(y / TILE) * GRID + Math.floor(x / TILE)]) speed *= PIECES.roadSpeed; // a companion keeps up on a path
      let foe = -1; // the creature a companion goes for
      let leap = null; // where a companion left far behind turns up
      if (def.undead && zstat.mode[s] === 3) {
        // Besieging the camp: the nearest building, reached along the flow field that leads to the camp.
        let best = null;
        let bd = Infinity;
        for (const b of this.structures) {
          if (b.dead) continue;
          const dd = dist(x, y, b.x, b.y);
          if (dd < bd) { bd = dd; best = b; }
        }
        if (!best) zstat.mode[s] = 0; // nothing left to besiege: hunt the survivor
        else {
          chase = false;
          if (bd > 64 && camp) {
            const wp = this.siege.sample(0, x, y, camp.x, camp.y, 520, { out: this.flowOut });
            const tx = wp ? wp[0] : camp.x;
            const ty = wp ? wp[1] : camp.y;
            const wd = Math.hypot(tx - x, ty - y) || 1;
            gx = (tx - x) / wd;
            gy = (ty - y) / wd;
          } else {
            gx = (best.x - x) / (bd || 1);
            gy = (best.y - y) / (bd || 1);
            if (this.touchDist(x, y, best) <= r + 2) speed = 0;
          }
        }
      }
      if (!def.undead && !ally) {
        const dh = dist(x, y, zstat.hx[s], zstat.hy[s]);
        // A wolf that smells raw meat in the pack keeps its distance.
        const roused = def.aggro > 0 && d < def.aggro && !p.dead && !(def.tame && this.foodSlot(TAME_FOOD) >= 0);
        if (zstat.mode[s] === 0) {
          // Lost interest: too far from home, or the player has gone well out of sight.
          if (p.dead || dh > def.leash || (zstat.rage[s] <= 0 && d > def.aggro * 2.4)) {
            zstat.mode[s] = 2;
            zstat.wait[s] = 0; // time spent on the way home
          }
        } else if (roused && (zstat.mode[s] === 1 || d < def.aggro * 0.6)) {
          zstat.mode[s] = 0;
          zstat.rage[s] = 6;
          this.sfx.play('growl', { ...this.sight(x, y), gapMs: 900 });
        }
        chase = zstat.mode[s] === 0;
        if (!chase) {
          let tx = zstat.hx[s];
          let ty = zstat.hy[s];
          let sp = speed * 0.7;
          if (zstat.mode[s] === 2) {
            // Walking home. Water or a thicket may bar the way: after a while it settles where it stands.
            zstat.wait[s] += dt;
            if (zstat.wait[s] > 8) {
              zstat.hx[s] = x;
              zstat.hy[s] = y;
              zstat.wx[s] = x;
              zstat.wy[s] = y;
              zstat.mode[s] = 1;
              zstat.wait[s] = 2;
            }
          } else {
            zstat.wait[s] -= dt;
            if (zstat.wait[s] <= 0) {
              // Somewhere new to graze: a short walk from home.
              const a = this.rand() * 6.283;
              const rr = 30 + this.rand() * 110;
              zstat.wx[s] = zstat.hx[s] + Math.cos(a) * rr;
              zstat.wy[s] = zstat.hy[s] + Math.sin(a) * rr;
              zstat.wait[s] = 3 + this.rand() * 5;
            }
            tx = zstat.wx[s];
            ty = zstat.wy[s];
            sp = speed * 0.3;
          }
          const ex = tx - x;
          const ey = ty - y;
          const ed = Math.hypot(ex, ey);
          if (ed < 12) {
            if (zstat.mode[s] === 2) {
              zstat.mode[s] = 1;
              zstat.wait[s] = this.rand() * 3;
            }
            speed = 0;
          } else {
            gx = ex / ed;
            gy = ey / ed;
            speed = sp;
          }
        }
      }
      if (ally) {
        chase = false;
        const mode = zstat.mode[s];
        zstat.hurt[s] += dt;
        if (mode === 4) {
          // A companion mends out of a fight, goes for whatever is hunting nearby, and otherwise keeps at the
          // survivor's heel (or at its post, when told to stay). A wolf follows only while it is fed.
          const top = def.hp * mobHp(zstat.lvl[s]);
          if (zstat.hurt[s] > PALS.regenAfter && zstat.hp[s] < top) zstat.hp[s] = Math.min(top, zstat.hp[s] + (this.phase === 'night' ? PALS.regenNight : PALS.regen) * dt);
          const hungry = def.tame && zstat.fed[s] <= 0;
          if (def.tame && !hungry) {
            zstat.fed[s] = Math.max(0, zstat.fed[s] - dt);
            if (zstat.fed[s] === 0) {
              // Its meal is gone: it stops where it stands and waits for meat.
              zstat.hx[s] = x;
              zstat.hy[s] = y;
              this.say('toast.palHungry', 3200, { name: this.palName(def.sprite) });
            }
          }
          foe = this.allyTarget(s, x, y);
          if (foe >= 0) {
            const fx = zpos.x[foe] - x;
            const fy = zpos.y[foe] - y;
            const fd = Math.hypot(fx, fy) || 1;
            gx = fx / fd;
            gy = fy / fd;
            if (fd <= r + zstat.r[foe] + 8) speed = 0; // it strikes from just outside the crowd's pushing distance
            else if (zstat.stance[s] !== 1) {
              // Something bars the straight way (a wall, a rock): it goes round and through the gates, as the survivor would.
              const ent = z.entityAt(s);
              const target = z.entityAt(foe);
              const c = this.palRoutes.get(ent) ?? this.palRoute(ent, x, y, zpos.x[foe], zpos.y[foe], now);
              if (c.target !== target) {
                c.target = target;
                c.near = Infinity;
                c.since = now;
              }
              if (fd < c.near - 3) {
                c.near = fd;
                c.since = now;
              } else if (now - c.since > 350) {
                const route = this.palRoute(ent, x, y, zpos.x[foe], zpos.y[foe], now);
                if (route.path && route.i < route.path.length) {
                  const wx = route.path[route.i][0] * TILE - x;
                  const wy = route.path[route.i][1] * TILE - y;
                  const wd = Math.hypot(wx, wy) || 1;
                  gx = wx / wd;
                  gy = wy / wd;
                } else speed = 0; // no way round: it waits where it stands
              }
            }
          } else {
            const stay = zstat.stance[s] === 1 || hungry;
            // A hungry wolf looks for meat on the ground; there is none in reach, so it waits at its post.
            const food = hungry ? this.meatOnGround(x, y, PALS.forage) : null;
            const tx = food ? food.x : stay ? zstat.hx[s] : p.x;
            const ty = food ? food.y : stay ? zstat.hy[s] : p.y;
            const hd = Math.hypot(tx - x, ty - y);
            if (!stay && hd > PALS.catchUp && this.world.isLand(p.x, p.y)) {
              const pt = this.cam25.worldToScreen(x, y, 0, this.tmp2);
              if (pt.x < -80 || pt.x > VIEW_W + 80 || pt.y < -80 || pt.y > VIEW_H + 80) {
                const free = this.freeTileNear(Math.floor(p.x / TILE), Math.floor(p.y / TILE));
                if (free) leap = [(free[0] + 0.5) * TILE, (free[1] + 0.5) * TILE];
              }
            }
            // Its post is where the survivor stands: it stays where it was pushed to, and goes back when he leaves.
            const held = stay && !food && dist(tx, ty, p.x, p.y) < r + PLAYER_R + PALS.gap;
            if (leap) speed = 0;
            else if (food && hd < 14) {
              if (--food.n <= 0) food.gone = true;
              zstat.fed[s] = PALS.fedFor;
              this.say('toast.palAte', 2600, { name: this.palName(def.sprite) });
              this.sfx.play('pickup', { vol: 0.6 });
              speed = 0;
            } else if (held) speed = 0;
            else if (food || hd > (stay ? 10 : PALS.follow + (s % 3) * 12 + 0.5)) {
              gx = (tx - x) / hd;
              gy = (ty - y) / hd;
              if (!stay) {
                if (hd > 120) speed = Math.max(speed, PLAYER_SPEED * 1.12); // run to catch up
                // …and slow as it comes up to where it stops, so that it ends there and not a tile or two closer: what
                // is left to go, less the ground its own speed still carries it over as it slows (a fifth of a second).
                const brake = Math.hypot(zvel.vx[s], zvel.vy[s]) * (1 - steer) / 5;
                speed = Math.min(speed, 3 * Math.max(0, hd - PALS.follow - (s % 3) * 12 - brake));
                // Round the walls and through the doors: the field the living walk by gives the next step whenever
                // the straight line to the survivor is blocked.
                const wp = this.flowAlly.sample(0, x, y, p.x, p.y, 520, { out: this.flowOut });
                if (wp) {
                  const wx = wp[0] - x;
                  const wy = wp[1] - y;
                  const wd = Math.hypot(wx, wy) || 1;
                  gx = wx / wd;
                  gy = wy / wd;
                }
              }
            } else if (!stay && hd > 1) zstat.dir[s] = dir8(p.x - x, p.y - y);
          }
        } else if (mode === 6) {
          // A castaway stands where they were washed up (and does not walk back into the survivor to get there).
          const hd = Math.hypot(zstat.hx[s] - x, zstat.hy[s] - y);
          if (hd > 4 && dist(zstat.hx[s], zstat.hy[s], p.x, p.y) >= r + PLAYER_R + PALS.gap) {
            gx = (zstat.hx[s] - x) / hd;
            gy = (zstat.hy[s] - y) / hd;
            speed = def.speed * 0.5;
          } else speed = 0;
        } else speed = 0; // knocked out
      }
      if (chase && def.undead && zstat.mode[s] === 0) {
        // A companion within reach is nearer prey than the survivor: the dead turn on it.
        let prey = -1;
        let pd = PALS.lure;
        for (let j = 0; j < z.count; j++) {
          if (zstat.mode[j] !== 4) continue;
          const dj = dist(x, y, zpos.x[j], zpos.y[j]);
          if (dj < pd) { pd = dj; prey = j; }
        }
        if (prey >= 0) {
          chase = false;
          gx = (zpos.x[prey] - x) / pd;
          gy = (zpos.y[prey] - y) / pd;
        }
      }
      if (chase && def.undead && !def.ghost && !p.dead && this.world.deck[Math.floor(p.y / TILE) * GRID + Math.floor(p.x / TILE)] === 1) {
        // The survivor is out on a bridge, which the dead cannot cross: they tear at the section nearest to them.
        let best = null;
        let bd = 200;
        for (const b of this.structures) {
          if (b.dead || !b.def.bridge) continue;
          const dd = dist(x, y, b.x, b.y);
          if (dd < bd) { bd = dd; best = b; }
        }
        if (best) {
          chase = false;
          gx = (best.x - x) / (bd || 1);
          gy = (best.y - y) / (bd || 1);
          if (this.touchDist(x, y, best) <= r + 2) speed = 0;
        }
      }
      if (def.archer && zstat.mode[s] === 0) {
        // An archer keeps its distance: it closes in until the survivor is in range, then stands and shoots.
        chase = false;
        const A = def.archer;
        if (d > A.range) {
          const wp = this.flow.sample(0, x, y, p.x, p.y, 520, { out: this.flowOut });
          const wx = wp ? wp[0] - x : dx;
          const wy = wp ? wp[1] - y : dy;
          const wd = Math.hypot(wx, wy) || 1;
          gx = wx / wd;
          gy = wy / wd;
        } else if (d < A.near && !p.dead) {
          gx = -dx / d; // too close for a bow: back away
          gy = -dy / d;
          speed *= 0.75;
        } else speed = 0;
        if (d <= A.range) zstat.dir[s] = dir8(dx, dy);
      }
      if (def.healer && zstat.mode[s] === 0) {
        // A mender keeps behind the dead: it goes to the most wounded of them and stops short; with nobody to mend it
        // trails the survivor along the flow field and stops well short of them.
        let best = -1;
        let low = 0.95;
        for (let j = 0; j < z.count; j++) {
          if (j === s || !MOBS[zstat.kind[j]].undead) continue;
          const frac = zstat.hp[j] / (MOBS[zstat.kind[j]].hp * mobHp(zstat.lvl[j]));
          if (frac < low && dist(x, y, zpos.x[j], zpos.y[j]) < 260) { low = frac; best = j; }
        }
        if (best >= 0) {
          chase = false;
          const hx = zpos.x[best] - x;
          const hy = zpos.y[best] - y;
          const hd = Math.hypot(hx, hy) || 1;
          if (hd > def.healer.near) { gx = hx / hd; gy = hy / hd; } else speed = 0;
        } else if (d <= 180) {
          chase = false;
          speed = 0;
        }
      }
      if (chase) {
        gx = dx / d;
        gy = dy / d;
        // The flow field yields the next waypoint around obstacles, or null when the straight line is clear. A wraith
        // has no need of it: it drifts straight at the survivor.
        if (!def.ghost && d > 34) {
          const wp = this.flow.sample(0, x, y, p.x, p.y, 520, { out: this.flowOut });
          if (wp) {
            const wx = wp[0] - x;
            const wy = wp[1] - y;
            const wd = Math.hypot(wx, wy) || 1;
            gx = wx / wd;
            gy = wy / wd;
          }
        }
        if (def.swimmer && !this.world.isLand(x, y)) speed *= def.swimmer;
      }
      if (zstat.chill[s] > 0 && !def.ghost) speed *= CHILL_SLOW; // a wraith is already as cold as they come
      if (zstat.stun[s] > 0) speed = 0;
      let vx = zvel.vx[s];
      let vy = zvel.vy[s];
      vx += (gx * speed - vx) * steer;
      vy += (gy * speed - vy) * steer;
      this.sep.x = 0;
      this.sep.y = 0;
      grid.accumulateSeparation(s, x, y, r * 2 + 2, zpos.x, zpos.y, this.sep);
      vx += this.sep.x * 210 * dt;
      vy += this.sep.y * 210 * dt;
      t.x = zvel.kx[s];
      t.y = zvel.ky[s];
      if (stepKnockback(t, decay, 4)) {
        zvel.kx[s] = t.x;
        zvel.ky[s] = t.y;
      } else {
        zvel.kx[s] = 0;
        zvel.ky[s] = 0;
      }
      t.x = x;
      t.y = y;
      // A wraith passes through walls, trees and rocks.
      if (!def.ghost) this.slide(t, (vx + zvel.kx[s]) * dt, (vy + zvel.ky[s]) * dt, r, ally);
      else {
        t.x += (vx + zvel.kx[s]) * dt;
        t.y += (vy + zvel.ky[s]) * dt;
      }
      // The dead keep to the land itself: they do not follow a swimmer into the water, and a bridge is not for them.
      // Animals that do not swim stay out of the water; the living walk the bridges.
      if (def.undead ? !this.world.isGround(t.x, t.y) : !def.swimmer && !this.world.isLand(t.x, t.y)) {
        t.x = x;
        t.y = y;
      }
      // The living who are yours never stand inside the survivor: they step out of his way.
      if (zstat.mode[s] === 4 || zstat.mode[s] === 6) this.giveWay(t, r, s, hx, hy);
      zpos.x[s] = t.x;
      zpos.y[s] = t.y;
      zvel.vx[s] = vx;
      zvel.vy[s] = vy;
      if (gx || gy) zstat.dir[s] = dir8(gx, gy);
      if (ally) {
        if (leap) {
          zpos.x[s] = leap[0];
          zpos.y[s] = leap[1];
          zvel.vx[s] = 0;
          zvel.vy[s] = 0;
        }
        if (foe >= 0 && zstat.mode[s] === 4 && zstat.cd[s] <= 0 && circleOverlapsCircle(t.x, t.y, r + 12, zpos.x[foe], zpos.y[foe], zstat.r[foe])) {
          // A companion's blow lands like anyone else's: the creature is knocked back, and fights back.
          zstat.cd[s] = def.cd;
          zstat.atk[s] = 0.45;
          this.damageMob(foe, zstat.dmg[s], t.x, t.y, 150);
          // Bitten while it was breaking the camp, it turns on what bit it.
          if (zstat.mode[foe] === 3) zstat.mode[foe] = 0;
          this.sfx.play('impact', { ...this.sight(t.x, t.y), gapMs: 60, vol: 0.5 });
        }
        continue;
      }
      if (def.archer && zstat.mode[s] === 0 && d <= def.archer.range && !p.dead) {
        // In range: draw, and let go half-way through the wind-up. An archer in range does not bite.
        if (zstat.atk[s] > 0) {
          if (!zstat.fired[s] && zstat.atk[s] <= def.archer.windup * 0.5) {
            zstat.fired[s] = 1;
            this.mobShoot(s);
          }
        } else if (zstat.cd[s] <= 0 && zstat.stun[s] <= 0) {
          zstat.cd[s] = def.cd;
          zstat.atk[s] = def.archer.windup;
          zstat.fired[s] = 0;
        }
        continue;
      }
      if (zstat.cd[s] > 0) continue;
      if (circleOverlapsCircle(t.x, t.y, r, p.x, p.y, PLAYER_R + 2)) {
        // Only a few may strike at once; the rest shove and wait their turn, so a swarm is a siege, not a wall.
        let attackers = 0;
        for (let j = 0; j < z.count; j++) if (zstat.mode[j] < 4 && zstat.cd[j] > 0.25) attackers++;
        if (attackers < 3) {
          zstat.cd[s] = def.cd;
          zstat.atk[s] = 0.45;
          this.hurtPlayer(zstat.dmg[s] * dmgMul, t.x, t.y);
        }
        continue;
      }
      // A companion in the way is bitten instead of the survivor.
      let pal = -1;
      for (let j = 0; j < z.count; j++) {
        if (zstat.mode[j] === 4 && circleOverlapsCircle(t.x, t.y, r + 6, zpos.x[j], zpos.y[j], zstat.r[j])) { pal = j; break; }
      }
      if (pal >= 0) {
        let attackers = 0;
        for (let j = 0; j < z.count; j++) if (zstat.mode[j] < 4 && zstat.cd[j] > 0.25) attackers++;
        if (attackers < 3) {
          zstat.cd[s] = def.cd;
          zstat.atk[s] = 0.45;
          this.hurtCompanion(pal, zstat.dmg[s] * dmgMul, t.x, t.y);
        }
        continue;
      }
      if (!def.undead || def.ghost) continue; // a wraith does not break things: it passes through them
      for (const b of this.structures) {
        // Whatever the dead touch, they break: the walls and chests in their way, and the fires and fields they walk
        // over, whether they came to besiege the camp or to hunt the survivor. A trap is stepped on, not smashed: it
        // is spent by what it catches.
        if (b.def.trap || (b.def.floor && !b.def.bridge) || this.touchDist(t.x, t.y, b) > r + 3) continue;
        zstat.cd[s] = 1.1;
        zstat.atk[s] = 0.45;
        this.damageStructure(b, zstat.dmg[s] * dmgMul);
        break;
      }
      if (def.healer) {
        // A mender heals the most wounded of the dead within its reach, itself excepted.
        if (zstat.cast[s] <= 0 && zstat.stun[s] <= 0) {
          let best = -1;
          let low = 1;
          for (let j = 0; j < z.count; j++) {
            if (j === s || !MOBS[zstat.kind[j]].undead) continue;
            const frac = zstat.hp[j] / (MOBS[zstat.kind[j]].hp * mobHp(zstat.lvl[j]));
            if (frac < low && dist(x, y, zpos.x[j], zpos.y[j]) <= def.healer.range) { low = frac; best = j; }
          }
          if (best >= 0) {
            const top = MOBS[zstat.kind[best]].hp * mobHp(zstat.lvl[best]);
            const amt = Math.min(top - zstat.hp[best], def.healer.heal * mobHp(zstat.lvl[s]));
            zstat.hp[best] += amt;
            zstat.cast[s] = def.healer.every;
            zstat.atk[s] = 0.6; // the casting gesture
            zstat.cd[s] = Math.max(zstat.cd[s], 0.8);
            this.pop(x, y, 46, `+${Math.round(amt)}`, 0x8ff0a0);
            this.puff(x, y, 10, { life: 0.7, color: 0x6fe08a, size: 16, alpha: 0.5, grow: 70 });
            const mendX = zpos.x[best];
            const mendY = zpos.y[best];
            for (let i = 0; i < 8; i++) {
              this.particles.spawn({ x: mendX + (this.rand() - 0.5) * 16, y: mendY + (this.rand() - 0.5) * 10, z: 10 + this.rand() * 20, vx: 0, vy: 0, vz: 40 + this.rand() * 40, life: 0.6, color: 0x9dffb0, size: 2.4, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
            }
            this.sfx.play('mend', { ...this.sight(x, y), gapMs: 300, vol: 0.7 });
          } else zstat.cast[s] = 0.4; // nobody is wounded: look again shortly
        }
      }
    }
  }
  // =================================================================== picking, hints, audio

  /**
   * What is under a screen point: the candidate nearest to the camera whose sprite box contains it.
   * Boxes come from the atlas frames, so what you can click is exactly what you can see.
   */
  /** The opaque shape of a thing's picture, read once from the atlas (null where the pixels cannot be read). */
  dropMask(id) {
    let m = this.dropMasks.get(id);
    if (m === undefined) {
      m = null;
      try {
        const f = this.atlas.frames[ITEMS[id].icon];
        const pages = atlasPages();
        const page = Array.isArray(pages) ? pages[f.page ?? 0] : pages;
        m = { w: f.w, h: f.h, ax: f.ax, ay: f.ay, data: page.getContext('2d').getImageData(f.x, f.y, f.w, f.h).data };
      } catch { /* no pixels to read: the box round the picture stands in for it */ }
      this.dropMasks.set(id, m);
    }
    return m;
  }

  /**
   * The thing on the ground that a click at (sx, sy) lands on, or null. Things on the ground are clicked apart from
   * everything else, by their own pictures: where pictures overlap, the one drawn in front is the one that is there;
   * where the click is beside every picture, the one it is nearest the middle of (within ITEM_PAD of it).
   */
  pickDrop(sx, sy) {
    const pt = this.tmp2;
    const k = this.atlas.scale / ISO.zoom; // atlas pixels per screen pixel (see `put` in the renderer)
    let drawn = null;
    let drawnDepth = -Infinity;
    let near = null;
    let nearD = Infinity;
    for (const it of this.ground) {
      const f = this.spriteSize(ITEMS[it.id].icon);
      if (!f) continue;
      this.cam25.worldToScreen(it.x, it.y, ITEM_HOVER, pt);
      const dx = sx - pt.x;
      const dy = sy - pt.y;
      const hw = (f.w * ISO.zoom) / 2 + ITEM_PAD; // half the picture's width on screen, and the pad round it
      const hh = (f.h * ISO.zoom) / 2 + ITEM_PAD;
      if (Math.abs(dx) > hw || Math.abs(dy) > hh) continue;
      const m = this.dropMask(it.id);
      const lx = Math.floor(dx * k + (m ? m.ax : 0));
      const ly = Math.floor(dy * k + (m ? m.ay : 0));
      if (m && lx >= 0 && ly >= 0 && lx < m.w && ly < m.h && m.data[(ly * m.w + lx) * 4 + 3] > 32) {
        if (pt.depth > drawnDepth) {
          drawnDepth = pt.depth;
          drawn = it;
        }
      } else {
        const d = Math.hypot(dx / hw, dy / hh);
        if (d < nearD) {
          nearD = d;
          near = it;
        }
      }
    }
    return drawn ?? near;
  }

  pickAt(sx, sy) {
    let best = null;
    let bestDepth = -Infinity;
    const pt = this.tmp2;
    const test = (x, y, name, hit, pad = 4, scale = 1) => {
      const f = this.spriteSize(name);
      if (!f) return;
      const w = f.w * scale;
      const h = f.h * scale;
      this.cam25.worldToScreen(x, y, 0, pt);
      if (sx < pt.x - w / 2 - pad || sx > pt.x + w / 2 + pad || sy < pt.y - h - pad || sy > pt.y + pad) return;
      if (pt.depth > bestDepth) {
        bestDepth = pt.depth;
        hit.box = { x: pt.x - w / 2 - pad, y: pt.y - h - pad, width: w + pad * 2, height: h + pad * 2 }; // where it was found
        best = hit;
      }
    };
    const drop = this.pickDrop(sx, sy);
    const dropDepth = drop ? this.cam25.worldToScreen(drop.x, drop.y, 0, pt).depth : -Infinity;
    const { zworld, zpos, zstat } = this;
    for (let s = 0; s < zworld.count; s++) {
      const def = MOBS[zstat.kind[s]];
      test(zpos.x[s], zpos.y[s], `chars/${this.actorOf(def, zstat.mode[s])}/walk/d0/f0`, { kind: 'mob', entity: zworld.entityAt(s) }, 4, CHAR_SCALE * (def.scale ?? 1));
    }
    for (const sh of this.sharks) if (sh.state !== 'dead') test(sh.x, sh.y, 'chars/shark/walk/d0/f0', { kind: 'shark', shark: sh }, 10, SHARK.scale);
    for (const s of this.structures) if (!s.dead && !s.def.floor) test(s.x, s.y, this.pickFrame(s), { kind: 'struct', s }); // a floor lies flat: it is not clicked like a building
    const g = this.cam25.screenToGround(sx, sy, 0, pt);
    const tx = Math.floor(g.x / TILE);
    const ty = Math.floor(g.y / TILE);
    for (let oy = -3; oy <= 3; oy++) {
      for (let ox = -3; ox <= 3; ox++) {
        const cx = tx + ox;
        const cy = ty + oy;
        if (cx < 0 || cy < 0 || cx >= GRID || cy >= GRID) continue;
        const bucket = this.buckets[cy * GRID + cx];
        if (!bucket) continue;
        // Only what can still be worked is clickable: a cut plant, a picked bush, a stump and plain scenery are
        // not targets, so a click on one goes to whatever is behind it, or to the ground.
        for (const n of bucket) if (workable(n)) test(n.x, n.y, this.nodeFrame(n), { kind: 'node', node: n });
      }
    }
    if (!(drop && dropDepth >= bestDepth)) return best;
    const f = this.spriteSize(ITEMS[drop.id].icon);
    this.cam25.worldToScreen(drop.x, drop.y, ITEM_HOVER, pt);
    const hw = (f.w * ISO.zoom) / 2 + ITEM_PAD; // the picture's half width on screen, and the pad round it
    const hh = (f.h * ISO.zoom) / 2 + ITEM_PAD;
    return { kind: 'item', item: drop, box: { x: pt.x - hw, y: pt.y - hh, width: hw * 2, height: hh * 2 } };
  }

  /** What the pointer at (x, y) is over: the hit, and the hint for it with the box it was found in. */
  hoverAt(x, y, floors = false) {
    const hit = this.pickAt(x, y) ?? (floors ? this.floorAt(x, y) : null);
    const hint = hit ? this.describe(hit) : this.castHint(x, y) ?? this.sailHint(x, y);
    // Water under a rod or a raft has no box of its own: the pointer is what it was found by.
    if (hint) hint.box = hit?.box ?? { x: x - 1, y: y - 1, width: 2, height: 2 };
    return { hit, hint };
  }

  /** Atlas frame name of a node in its current state. */
  nodeFrame(n) {
    const sprite = n.empty ? n.def.empty ?? n.def.sprite : n.def.sprite;
    const base = `env/${sprite}#${n.variant % (this.atlas.variants[sprite] ?? 1)}`;
    // A thing that has taken blows shows it: one frame per blow, while it stands.
    const hurt = !n.empty && n.def.hp > 1 ? n.def.hp - (n.hp ?? n.def.hp) : 0;
    const frame = `${base}.h${hurt}`;
    return hurt > 0 && this.atlas.frames[frame] ? frame : base;
  }

  /** Atlas frame name of a structure in its current state. */
  structFrame(s) {
    const d = s.def;
    if (d.door) return `${d.sprite}_${this.doorAxis(s)}${s.open ? '_open' : ''}`;
    if (s.level > 1 && d.sprite2) return d.sprite2;
    if (d.fire && s.fuel <= 0) return d.spriteOut;
    if (s.open && d.spriteOpen) return d.spriteOpen;
    return d.sprite;
  }

  /** Which way a door lies: along the wall it stands in, which is the way its neighbours run. */
  doorAxis(s) {
    const joins = (tx, ty) => {
      const o = this.structAt[ty * GRID + tx];
      return !!o && o.def.solid;
    };
    return joins(s.tx - 1, s.ty) || joins(s.tx + 1, s.ty) || (!joins(s.tx, s.ty - 1) && !joins(s.tx, s.ty + 1)) ? 'x' : 'z';
  }

  /** The floor or path under a screen point, for the hint line: it lies flat, so it is not picked like a building. */
  floorAt(x, y) {
    const g = this.cam25.screenToGround(x, y, 0, this.tmp2);
    const s = this.structAt[Math.floor(g.y / TILE) * GRID + Math.floor(g.x / TILE)];
    return s && s.def.floor ? { kind: 'struct', s } : null;
  }

  /**
   * The sprites a fence is drawn from: the straight section on its own, or a post with a pair of rails towards each
   * fence, wall or door beside it.
   */
  fenceParts(s) {
    const joins = (tx, ty) => {
      const o = this.structAt[ty * GRID + tx];
      return !!o && o.def.solid;
    };
    const parts = [];
    if (joins(s.tx + 1, s.ty)) parts.push('e');
    if (joins(s.tx - 1, s.ty)) parts.push('w');
    if (joins(s.tx, s.ty + 1)) parts.push('s');
    if (joins(s.tx, s.ty - 1)) parts.push('n');
    return parts.length ? ['post', ...parts] : [''];
  }

  /** The frame a structure's click box comes from. A burning fire is drawn as one of its animated frames, and its box is that frame's. */
  pickFrame(s) {
    return s.def.fire && s.fuel > 0 ? `${this.structFrame(s)}#0` : this.structFrame(s);
  }

  /** A short line for the HUD about a thing. */
  /** A short line for the HUD about a thing. */
  describe(hit) {
    if (hit.kind === 'shark') return hit.shark.gone ? null : { text: t('hint.shark'), hostile: true };
    if (hit.kind === 'mob') {
      if (!this.zworld.alive(hit.entity)) return null;
      const s = this.zworld.slotOf(hit.entity);
      const k = this.zstat.kind[s];
      const lvl = this.zstat.lvl[s] || 1;
      const bow = this.handTool()?.kind === 'bow';
      const def = MOBS[k];
      // Companions, castaways and wild wolves have a line of their own.
      if (this.zstat.mode[s] >= 4 || def.tame) return this.describePal(s);
      // What makes the kind different is spelled out on the hint, so the player can tell what to do about it.
      const trait = def.armor ? t('hint.armor', { n: def.armor }) : def.healer ? t('hint.healer') : def.ghost ? t('hint.ghost') : '';
      return { text: `${t(bow ? 'hint.shoot' : 'hint.attack', { name: def.name })}${trait}${lvl > 1 ? ` · ${t('ui.level')} ${lvl}` : ''}`, hostile: def.undead || this.zstat.mode[s] === 0 || this.zstat.mode[s] === 3 };
    }
    if (hit.kind === 'item') return { text: t('hint.pickup', { name: ITEMS[hit.item.id].name, n: hit.item.n }), item: hit.item };
    if (hit.kind === 'struct') {
      const s = hit.s;
      const d = s.def;
      if (d.farm) {
        if (!s.crop) return { text: t('hint.farmEmpty', { name: d.name }) };
        return { text: t(s.crop.t >= CROP.time ? 'hint.farmRipe' : 'hint.farmGrowing', { name: d.name, s: Math.ceil(CROP.time - s.crop.t) }) };
      }
      if (d.fire) return { text: t(s.fuel > 0 ? 'hint.fire' : 'hint.fireOut', { name: d.name, s: Math.ceil(s.fuel) }) };
      if (d.shelter) return { text: t('hint.shelter', { name: d.name }) };
      if (d.ammo) {
        const kit = ITEMS[`up_${s.id}`].name;
        const up = s.level > 1 ? ` · ${t('hint.level2')}` : this.countItem(`up_${s.id}`) > 0 ? ` · ${t('hint.upgradeNow', { name: kit })}` : ` · ${t('hint.upgrade', { name: kit })}`;
        return { text: t('hint.ammo', { name: d.name, have: s.ammo, cap: this.towerStat(s, 'cap') }) + up };
      }
      if (s.id === 'chest') return { text: t(this.handTool()?.kind === 'axe' ? 'hint.chestAxe' : 'hint.chest', { name: d.name }) };
      if (d.tech) return { text: t('hint.tech', { name: d.name, hp: Math.ceil(s.hp) }) };
      if (d.piece) return { text: t(this.handTool()?.kind === 'axe' ? 'hint.pieceAxe' : 'hint.piece', { name: d.name, hp: Math.ceil(s.hp) }) };
      return { text: t('hint.hp', { name: d.name, hp: Math.ceil(s.hp) }) };
    }
    const n = hit.node;
    const d = n.def;
    if (n.empty) return { text: t(this.handTool()?.kind === 'axe' ? 'hint.stumpAxe' : 'hint.stump') };
    let text = t('hint.work', { name: d.name, verb: d.verb });
    // The tool is named only while it is not in hand: with the axe in hand the line is just what a click does.
    if (d.tool && this.handTool()?.kind !== d.tool) text += t(d.tool === 'axe' ? 'hint.needAxe' : 'hint.needPick');
    return { text };
  }
  sight(x, y) {
    return { dx: (x - this.player.x) / TILE, dy: (y - this.player.y) / TILE };
  }

  loadSounds() {
    const s = this.sfx;
    if (this.soundsLoaded || !s.ac) return;
    this.soundsLoaded = true;
    s.foley('stepGrass', buildStepGrassFoley, 4);
    s.foley('stepSand', buildStepSandFoley, 4);
    s.foley('stepStone', buildStepStoneFoley, 4);
    s.foley('chop', (v) => [
      { kind: 'modal', f: 190 + v * 14, f1: 120, slide: 0.05, a: 0.002, d: 0.09, vol: 0.5, harm2: 0.2 },
      { kind: 'noise', color: 'pink', a: 0.002, h: 0.004, d: 0.05, vol: 0.35, bp: 1800, bp1: 700, q: 1.2, seed: 11 + v },
    ], 4);
    s.foley('mine', (v) => [
      { kind: 'modal', f: 1250 + v * 90, a: 0.001, d: 0.05, vol: 0.4 },
      { kind: 'modal', f: 2100 + v * 120, a: 0.001, d: 0.03, vol: 0.25 },
      { kind: 'noise', color: 'white', a: 0.001, h: 0.002, d: 0.03, vol: 0.3, hp: 3000, seed: 5 + v },
    ], 4);
    s.foley('pick', (v) => [
      { kind: 'noise', color: 'pink', a: 0.004, h: 0.01, d: 0.09, vol: 0.3, bp: 2400 + v * 300, bp1: 1200, q: 0.9, seed: 31 + v },
    ], 3);
    s.foley('bow', (v) => [
      { kind: 'noise', color: 'white', a: 0.004, h: 0.01, d: 0.09, vol: 0.3, bp: 900, bp1: 2600, q: 2.2, seed: 3 + v },
      { kind: 'modal', f: 320 + v * 20, f1: 180, slide: 0.06, a: 0.002, d: 0.07, vol: 0.25 },
    ], 3);
    s.foley('thunk', (v) => [
      { kind: 'modal', f: 110, f1: 60, slide: 0.12, a: 0.003, d: 0.18, vol: 0.6 },
      { kind: 'noise', color: 'brown', a: 0.004, h: 0.01, d: 0.12, vol: 0.4, lp: 900, seed: 9 + v },
    ], 3);
    s.foley('boom', (v) => [
      { kind: 'noise', color: 'brown', a: 0.003, h: 0.02, d: 0.32, vol: 0.7, lp: 700, lp1: 120, seed: 21 + v },
      { kind: 'modal', f: 80, f1: 38, slide: 0.2, a: 0.003, d: 0.3, vol: 0.6 },
    ], 3);
    s.foley('ignite', (v) => [
      { kind: 'noise', color: 'pink', a: 0.02, h: 0.05, d: 0.3, vol: 0.35, bp: 600, bp1: 1800, q: 0.7, seed: 41 + v },
    ], 2);
    s.foley('impact', (v) => [
      { kind: 'modal', f: 150 + v * 12, f1: 70, slide: 0.07, a: 0.002, d: 0.12, vol: 0.6 },
      { kind: 'noise', color: 'white', a: 0.001, h: 0.002, d: 0.04, vol: 0.4, hp: 2500, seed: 3 + v },
    ], 4);
    s.foley('swim', (v) => [
      { kind: 'noise', color: 'pink', a: 0.03, h: 0.05, d: 0.25, vol: 0.3, bp: 700 + v * 120, bp1: 1500, q: 0.8, seed: 51 + v },
    ], 3);
    s.foley('clang', (v) => [
      { kind: 'modal', f: 1500 + v * 140, a: 0.001, d: 0.07, vol: 0.3 },
      { kind: 'modal', f: 2350 + v * 190, a: 0.001, d: 0.05, vol: 0.2 },
      { kind: 'noise', color: 'white', a: 0.001, h: 0.002, d: 0.03, vol: 0.3, hp: 3000, seed: 5 + v },
    ], 3);
    s.voices('mend', [
      { w: 'sin', f: hz('e5'), d: 0.1, vol: 0.2 },
      { w: 'sin', f: hz('a5'), t: 0.08, d: 0.16, vol: 0.2 },
    ]);
    s.voices('hit', [{ w: 'sq', f: 520, f1: 260, slide: 0.05, d: 0.06, vol: 0.25 }]);
    s.foley('plop', (v) => [
      { kind: 'noise', color: 'white', a: 0.002, h: 0.01, d: 0.14, vol: 0.35, bp: 900 + v * 160, bp1: 300, q: 1.4, seed: 61 + v },
      { kind: 'modal', f: 430 + v * 40, f1: 150, slide: 0.09, a: 0.002, d: 0.12, vol: 0.3 },
    ], 3);
    s.voices('bite', [{ w: 'tri', f: hz('a5'), d: 0.06, vol: 0.25 }, { w: 'tri', f: hz('e6'), t: 0.06, d: 0.1, vol: 0.25 }]);
    s.voices('splat', [
      { w: 'saw', f: 180, f1: 60, slide: 0.12, d: 0.14, vol: 0.3, lp: 1200 },
      { w: 'sq', f: 90, f1: 45, slide: 0.1, d: 0.12, vol: 0.2 },
    ]);
    s.voices('slash', [{ w: 'tri', f: 700, f1: 180, slide: 0.08, d: 0.1, vol: 0.3 }]);
    s.voices('hurt', [{ w: 'saw', f: 220, f1: 110, slide: 0.18, d: 0.22, vol: 0.35, lp: 900 }]);
    s.voices('craft', [{ w: 'tri', f: 660, f1: 880, slide: 0.04, d: 0.05, vol: 0.18 }]);
    s.voices('eat', [{ w: 'sin', f: 520, f1: 780, slide: 0.08, d: 0.1, vol: 0.25 }]);
    s.voices('pickup', [{ w: 'tri', f: 880, f1: 1320, slide: 0.05, d: 0.07, vol: 0.15 }]);
    s.voices('tick', [{ w: 'tri', f: 1400, f1: 1000, slide: 0.03, d: 0.045, vol: 0.13 }]);
    s.voices('open', [{ w: 'sq', f: 220, f1: 330, slide: 0.06, d: 0.08, vol: 0.15 }]);
    s.voices('growl', [
      { w: 'saw', f: 70, f1: 45, slide: 0.5, d: 0.6, vol: 0.4, lp: 500 },
      { w: 'saw', f: 73, f1: 47, slide: 0.5, d: 0.6, vol: 0.3, lp: 400 },
    ]);
    s.voices('build', [
      { w: 'tri', f: hz('c5'), d: 0.08, vol: 0.28 },
      { w: 'tri', f: hz('e5'), t: 0.07, d: 0.08, vol: 0.28 },
      { w: 'tri', f: hz('g5'), t: 0.14, d: 0.16, vol: 0.3 },
    ]);
    s.voices('deny', [{ w: 'sq', f: 160, d: 0.08, vol: 0.22 }, { w: 'sq', f: 120, t: 0.09, d: 0.12, vol: 0.22 }]);
    s.voices('horn', [
      { w: 'saw', f: hz('c3'), d: 1.1, vol: 0.3, a: 0.12, lp: 700 },
      { w: 'saw', f: hz('g2'), d: 1.1, vol: 0.25, a: 0.12, lp: 600 },
      { w: 'sin', f: hz('c2'), d: 1.2, vol: 0.35, a: 0.1 },
    ]);
    s.voices('dawn', [
      { w: 'tri', f: hz('g4'), d: 0.14, vol: 0.26 },
      { w: 'tri', f: hz('c5'), t: 0.12, d: 0.14, vol: 0.26 },
      { w: 'tri', f: hz('e5'), t: 0.24, d: 0.14, vol: 0.26 },
      { w: 'tri', f: hz('g5'), t: 0.36, d: 0.4, vol: 0.3 },
    ]);
    s.voices('dusk', [{ w: 'sin', f: hz('e4'), d: 0.3, vol: 0.25 }, { w: 'sin', f: hz('c4'), t: 0.25, d: 0.45, vol: 0.25 }]);
    s.foley('rain', () => [
      { kind: 'noise', color: 'pink', a: 0.05, h: 5.9, d: 0.05, vol: 0.5, lp: 6000, hp: 400, seed: 71 },
    ], 1);
    s.foley('thunder', (v) => [
      { kind: 'noise', color: 'brown', a: 0.01, h: 0.3, d: 1.7, vol: 0.9, lp: 420, lp1: 60, seed: 81 + v },
      { kind: 'modal', f: 52 + v * 4, f1: 30, slide: 0.5, a: 0.01, d: 1.0, vol: 0.5 },
    ], 3);
    s.foley('crack', (v) => [
      { kind: 'noise', color: 'white', a: 0.001, h: 0.012, d: 0.14, vol: 0.6, hp: 1400, seed: 91 + v },
    ], 2);
    this.rainBed = -1; // the rain's sound starts with the next step
  }

  // =================================================================== scene digest (T)

  toggleDigest() {
    this.showDigest = !this.showDigest;
    const el = document.getElementById('digest');
    if (!el) return;
    el.hidden = !this.showDigest;
    if (el.style.fontFamily !== MONO) el.style.fontFamily = MONO;
  }

  refreshDigest() {
    const el = document.getElementById('digest');
    if (!el || !this.showDigest) return;
    const d = buildSceneDigest(this, {
      traceId: 'nightfall', dpr: this.dpr, maxNodes: 40,
      surfaces: {
        active: () => this.surfaces.active(),
        topBarrier: () => this.surfaces.topBarrier(),
        isWorldBlocked: () => this.surfaces.isWorldBlocked(),
      },
    });
    const p = this.player;
    const game = {
      mode: this.mode, phase: this.phase, day: this.day, dayT: Math.round(this.dayT),
      hp: Math.round(p.hp), hunger: Math.round(p.hunger),
      inv: p.inv.map((s) => (s ? `${s.itemId}×${s.count}` : '-')), hand: p.hand,
      structures: this.structures.map((s) => s.id), zombies: this.zworld.count, kills: this.kills,
    };
    el.textContent = `buildSceneDigest() + game state — text content is never read\n${JSON.stringify(game)}\n${JSON.stringify(d, null, 1)}`;
  }

  // =================================================================== save / load (@holtjs/stage/world)

  /** The whole run as a world delta: everything the seed can no longer reproduce. */
  snapshotRun() {
    const p = this.player;
    const entities = [];
    const removed = [];
    for (const n of this.nodes) {
      const id = nodeId(n);
      if (n.gone) { removed.push(id); continue; }
      if (n.empty || n.regrowDay > 0 || n.hp !== (n.def.hp ?? 0)) {
        entities.push({ id, kind: 'node', x: n.x, y: n.y, state: { type: n.type, tx: n.tx, ty: n.ty, variant: n.variant, hp: n.hp, empty: n.empty, regrowDay: n.regrowDay } });
      }
    }
    for (const s of this.structures) {
      if (s.dead) continue;
      entities.push({ id: `s${s.uid}`, kind: 'struct', x: s.x, y: s.y, state: { id: s.id, hp: s.hp, fuel: s.fuel, ammo: s.ammo, cd: s.cd, level: s.level, crop: s.crop ? s.crop.t : -1, chest: s.bag ? JSON.stringify(s.bag.toJSON()) : '' } });
    }
    entities.push({ id: 'player', kind: 'player', x: p.x, y: p.y, state: { hp: p.hp, hunger: p.hunger, hand: p.hand, armor: p.armor ? { ...p.armor } : null, kills: this.kills, elapsed: this.elapsed, nightSpawned: this.nightSpawned, spawnT: this.spawnT, structSeq: this.structSeq, obj: [this.obj.i, this.obj.n], weather: this.weather, weatherNext: this.weatherNext, deaths: this.deaths, wave: this.wave, xp: this.xp, level: this.level, leaderDue: this.leaderDue ? 1 : 0, rifts: this.rifts.map((r) => [Math.round(r.x), Math.round(r.y), r.open ? 1 : 0]), pals: this.pals().map((c) => [c.kind, Math.round(c.x), Math.round(c.y), Math.round(c.hp), c.stance, c.lvl, Math.round(c.fed)]), cast: this.castaways().map((c) => c.home).filter((i) => i >= 0) } });
    return captureWorldDelta({ seed: this.seed, dayCount: this.day, time01: this.dayT / DAY_LEN, tilemap: this.world.tilemap, spawnedOrModifiedEntities: entities, removedSeedEntityIds: removed, playerInventory: p.bag });
  }

  /** Put a snapshot back onto a freshly generated world. Returns false when it belongs to another world. */
  restoreRun(snap) {
    if (snap.seed !== this.seed) return false;
    // A grown pack is saved as a longer row of slots: the pack takes that size before the slots are put back.
    const savedSlots = snap.playerInventory?.length ?? 0;
    if (savedSlots > INV_SLOTS) this.player.bag = new InventoryContainer(this.items, Math.min(BAG_MAX, savedSlots));
    applyWorldDelta(snap, { tilemap: this.world.tilemap, playerInventory: this.player.bag });
    const byId = new Map(snap.spawnedOrModifiedEntities.map((e) => [e.id, e]));
    const gone = new Set(snap.removedSeedEntityIds);
    for (const n of this.nodes) {
      const id = nodeId(n);
      if (gone.has(id)) { n.gone = true; continue; }
      const e = byId.get(id);
      if (!e) continue;
      n.hp = e.state.hp;
      n.empty = e.state.empty;
      n.regrowDay = e.state.regrowDay;
    }
    const pl = byId.get('player');
    if (pl) this.structSeq = pl.state.structSeq;
    for (const e of snap.spawnedOrModifiedEntities) {
      if (e.kind !== 'struct') continue;
      const s = this.makeStructure(e.state.id, Math.floor(e.x / TILE), Math.floor(e.y / TILE));
      s.hp = e.state.hp;
      s.fuel = e.state.fuel;
      s.ammo = e.state.ammo;
      s.cd = e.state.cd;
      s.level = e.state.level ?? 1;
      if (e.state.crop >= 0) s.crop = { t: e.state.crop };
      if (s.bag && e.state.chest) s.bag.loadJSON(JSON.parse(e.state.chest));
      this.structures.push(s);
    }
    this.day = snap.dayCount;
    this.dayT = snap.time01 * DAY_LEN;
    this.phase = phaseAt(this.dayT).id;
    this.weather = pl?.state.weather ?? 'clear';
    this.weatherNext = pl?.state.weatherNext ?? 'clear';
    this.wet = WEATHER.kinds[this.weather].drops;
    this.boltT = 5;
    if (pl) {
      const p = this.player;
      p.x = pl.x;
      p.y = pl.y;
      p.hp = pl.state.hp;
      p.hunger = pl.state.hunger;
      p.hand = pl.state.hand;
    p.armor = pl.state.armor ?? null;
      this.kills = pl.state.kills;
      this.elapsed = pl.state.elapsed;
      this.nightSpawned = pl.state.nightSpawned;
      this.spawnT = pl.state.spawnT;
      this.deaths = pl.state.deaths ?? 0;
      this.wave = pl.state.wave ?? 0;
      this.xp = pl.state.xp ?? 0;
      this.level = pl.state.level ?? 1;
      this.leaderDue = !!pl.state.leaderDue;
      this.rifts = (pl.state.rifts ?? []).map(([x, y, open]) => ({ x, y, open: !!open, n: 0 }));
      if (pl.state.obj) {
        this.obj.i = pl.state.obj[0];
        this.obj.n = pl.state.obj[1];
      } else {
        this.seedObjectivesFromWorld(); // a save from before the chain: take what the world shows as done
      }
      this.syncHand();
    }
    // Companions and castaways are not part of the seed: put back the ones the save had.
    for (let s = this.zworld.count - 1; s >= 0; s--) if (this.zstat.mode[s] >= 4) this.zworld.despawn(this.zworld.entityAt(s));
    for (const [kind, x, y, hp, stance, lvl, fed] of pl?.state.pals ?? []) {
      const s = this.zworld.slotOf(this.spawnMob(kind, x, y, lvl));
      this.zstat.mode[s] = 4;
      this.zstat.hp[s] = hp;
      this.zstat.stance[s] = stance;
      this.zstat.hx[s] = x;
      this.zstat.hy[s] = y;
      this.zstat.hurt[s] = 0;
      this.zstat.fed[s] = fed ?? PALS.fedFor; // a save from before wolves got hungry: it has just eaten
    }
    this.spawnCastaways(pl?.state.cast ?? this.world.castaways.map((_, i) => i));
    this.world.rebuildBlocked(this.structures);
    this.syncNav();
    this.updateCamera(0, true);
    this.maskDirty = true;
    return true;
  }

  /** Autosave entry point: the delta, framed by the engine, as base64 in localStorage. */
  saveRun() {
    if (typeof localStorage === 'undefined' || this.levelId || (this.mode !== 'play' && this.mode !== 'pause') || this.player.dead) return false; // a level run is one attempt: it is not saved
    try {
      const bytes = encodeWorldDeltaBytes(this.snapshotRun());
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      localStorage.setItem(SAVE_KEY, btoa(bin));
      localStorage.setItem(MAP_KEY, this.mapId);
      return true;
    } catch {
      return false;
    }
  }

  /** Continue a saved run; false when there is none, or it does not fit this world. */
  loadRun() {
    if (typeof localStorage === 'undefined' || this.levelId) return false;
    try {
      const savedMap = localStorage.getItem(MAP_KEY);
      if (savedMap && savedMap !== this.mapId) return false; // the save belongs to another map
      const text = localStorage.getItem(SAVE_KEY);
      if (!text) return false;
      const bin = atob(text);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return this.restoreRun(decodeWorldDeltaBytes(bytes));
    } catch {
      return false;
    }
  }

  clearSave() {
    if (typeof localStorage === 'undefined') return;
    try { localStorage.removeItem(SAVE_KEY); } catch { /* storage unavailable */ }
  }

  /** The save as a document: the run in hand (saved first, as it is now), the map it is on, the levels finished. */
  exportSave() {
    this.saveRun(); // the run in hand, as it is now
    const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
    return makeSave({ run: read(SAVE_KEY), map: read(MAP_KEY) ?? this.mapId, levels: this.levelsDone() });
  }

  /**
   * Take a save document as the save, and go to its map. The run in it is decoded here, so a damaged one is refused
   * now and not at the next start. Returns null when it was taken, or the reason it was refused.
   */
  importSave(text) {
    const read = parseSave(text);
    if (!read.ok) return read.why;
    const { map, run, levels } = read.save;
    if (run) {
      try {
        const bin = atob(run);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        decodeWorldDeltaBytes(bytes);
      } catch { return 'run'; }
    }
    try {
      if (run) localStorage.setItem(SAVE_KEY, run);
      else localStorage.removeItem(SAVE_KEY);
      localStorage.setItem(MAP_KEY, map);
      localStorage.setItem(LEVEL_KEY, JSON.stringify(levels));
    } catch { return 'storage'; }
    this.goto({ map });
    return null;
  }

  /** Offer the save as a file, and as text to copy. */
  exportSaveFile() {
    const text = this.exportSave();
    const d = new Date();
    const two = (n) => String(n).padStart(2, '0');
    const name = `nightfall-save-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`;
    this.savePanel?.close();
    this.savePanel = openSavePanel({ mode: 'export', text, name, t, onClose: () => { this.savePanel = null; } });
    if (!this.savePanel) this.toast(t('save.made', { kb: Math.max(1, Math.round(text.length / 1024)) }));
  }

  /** Ask for a save to import: a file, or text pasted in. */
  importSaveFile() {
    this.savePanel?.close();
    this.savePanel = openSavePanel({ mode: 'import', t, onImport: (text) => this.importSave(text), why: (code) => t(`save.err.${code}`), onClose: () => { this.savePanel = null; } });
    if (!this.savePanel) this.toast(t('save.noPage'));
  }

  /** Switch to another map: the world is generated at start-up, so this reloads the page onto it. */
  setMap(id) {
    this.goto({ map: id });
  }

  /** Switch the language of every text on screen. */
  setLanguage(lang) {
    saveLang(lang);
    refreshTexts(this);
    if (this.modal) openModal(this, this.modal.kind, this.modal.back); // the dialog shows its texts in the new language
  }

  // =================================================================== objectives

  /** Something the chain can count happened (`kind`, about `id`, `n` times). */
  onEvent(kind, id, n = 1) {
    if (!this.obj || this.mode !== 'play') return;
    const seen = (this.ever[kind] ??= new Map());
    seen.set(id, (seen.get(id) ?? 0) + n);
    const o = this.objectives[this.obj.i];
    if (!o || !counts(o, kind, id)) return;
    this.obj.n += n;
    if (this.obj.n >= need(o)) this.advanceObjective();
  }

  /** A step whose requirement is a state (the pack holds something) is checked now and then, not by events. */
  checkObjective() {
    const o = this.objectives[this.obj.i];
    if (o && o.kind === 'have' && this.mode === 'play' && this.countItem(o.item) >= need(o)) this.advanceObjective();
  }

  /** The current step is done: say so, and move on. */
  advanceObjective() {
    const done = this.objectives[this.obj.i];
    this.obj.i++;
    this.obj.n = 0;
    if (this.levelId && this.obj.i >= this.objectives.length) {
      this.completeLevel();
      return;
    }
    this.gainXp(XP.step);
    this.objTargetAt = -1e9;
    this.toast(t('toast.objectiveDone', { what: t(`obj.${done.id}`) }), 2600);
    this.sfx.play('craft', { vol: 0.5 });
    this.announceObjective();
  }

  /** The last step of a level is done: remember it, and offer the next one. */
  completeLevel() {
    const next = LEVELS[levelIndex(this.levelId) + 1] ?? null;
    this.levelDone(this.levelId);
    this.wonNext = next ? next.id : null;
    this.mode = 'won';
    openModal(this, 'won');
  }

  /** The levels finished so far (an empty list where there is no storage). */
  levelsDone() {
    try {
      const list = JSON.parse(localStorage.getItem(LEVEL_KEY) ?? '[]');
      return Array.isArray(list) ? list.filter((id) => levelById(id)) : [];
    } catch {
      return [];
    }
  }

  levelDone(id) {
    const done = this.levelsDone();
    if (!done.includes(id)) done.push(id);
    try { localStorage.setItem(LEVEL_KEY, JSON.stringify(done)); } catch { /* storage unavailable */ }
    return done;
  }

  /** Is a level open? The first one always is, and every finished level opens the next. */
  levelOpen(id) {
    const i = levelIndex(id);
    if (i < 0) return false;
    const done = this.levelsDone();
    return i === 0 || done.includes(id) || done.includes(LEVELS[i - 1].id);
  }

  /** Start a level: the page is loaded onto it, as switching the map is (the world is generated at start-up). */
  setLevel(id, autostart = false) {
    if (!this.levelOpen(id)) {
      this.toast(t('toast.locked'));
      return false;
    }
    this.goto({ level: id, autostart });
    return true;
  }

  /** The dialog's button after a level is won: on to the next level, which starts at once, or stay and keep playing. */
  nextLevel() {
    if (!this.wonNext) { this.stayAfterWin(); return; }
    this.goto({ level: this.wonNext, autostart: true });
  }

  /** The main menu, from the pause dialog or the one that comes up when a level is won. */
  toLevels() {
    openModal(this, 'title');
  }

  stayAfterWin() {
    closeModal(this);
    this.mode = 'play';
  }

  /** Enter the current step: skip it at once when it was already done, else say what it is. */
  announceObjective(atOnce = false) {
    const o = this.objectives[this.obj.i];
    if (!o || o.kind === 'end' || this.mode !== 'play') return;
    // The nights already survived count toward a step of nights: the chain asks for the fourth night, not four more.
    if (o.kind === 'wave') this.obj.n = Math.min(need(o), this.day - 1);
    if (this.alreadyDone(o)) { this.advanceObjective(); return; }
    const story = t(`obj.${o.id}.story`);
    if (story === `obj.${o.id}.story`) return;
    if (atOnce) this.toast(story, 6000);
    else { this.storyFor = o.id; this.storyAt = this.clock.simTimeMs + 1400; }
  }

  /** Was this step's requirement met before it became current? */
  alreadyDone(o) {
    if (o.kind === 'have') return this.countItem(o.item) >= need(o);
    if (o.kind === 'wave') return this.day - 1 >= need(o); // a night survived is a night survived, however many the step asks for
    const seen = this.ever[o.kind];
    if (!seen) return false;
    if (o.kind === 'kill') return o.mob === 'animal' ? MOBS.some((m) => !m.undead && seen.get(m.sprite)) : !!seen.get(o.mob);
    return (seen.get(o.item) ?? 0) >= need(o);
  }

  /** What the objective panel shows: the step, its text and icon, and how far along it is. */
  objectiveView() {
    const o = this.objectives[this.obj.i];
    if (!o) return null;
    const n = o.kind === 'have' ? this.countItem(o.item) : this.obj.n;
    return {
      index: this.obj.i, total: this.levelId ? this.objectives.length : OBJECTIVES.length - 1, id: o.id, title: t(`obj.${o.id}`), icon: o.icon, level: this.levelId,
      n: Math.min(need(o), n), need: need(o),
      recipe: o.kind === 'craft' || o.kind === 'build' ? o.item : null, // the recipe row to point out
      slot: o.kind === 'eat' || o.kind === 'build' ? o.item : null, // the pack slot to point out
    };
  }

  /** Where the current step points in the world: { x, y, h } (a ground point and the sprite height above it), or null. */
  objectiveTarget() {
    const now = this.clock.simTimeMs;
    if (now - this.objTargetAt < 400) return this.objTarget;
    this.objTargetAt = now;
    this.objTarget = this.findObjectiveTarget();
    return this.objTarget;
  }

  findObjectiveTarget() {
    const o = this.objectives[this.obj.i];
    if (!o || this.mode !== 'play') return null;
    const p = this.player;
    const nearest = (list) => list.reduce((best, n) => (!best || dist(n.x, n.y, p.x, p.y) < dist(best.x, best.y, p.x, p.y) ? n : best), null);
    const node = (types) => {
      const n = nearest(this.nodes.filter((x) => types.includes(x.type) && !x.gone && !x.empty));
      return n ? { x: n.x, y: n.y, h: this.spriteSize(this.nodeFrame(n))?.h ?? 40 } : null;
    };
    const struct = (test) => {
      const s = nearest(this.structures.filter((x) => !x.dead && test(x)));
      return s ? { x: s.x, y: s.y, h: this.spriteSize(this.structFrame(s))?.h ?? 40 } : null;
    };
    if (o.kind === 'have') {
      if (o.node) return node(o.node);
      if (o.drop) {
        const it = nearest(this.ground.filter((x) => x.id === o.drop && !x.gone));
        return it ? { x: it.x, y: it.y, h: 26 } : null;
      }
      return null;
    }
    if (o.kind === 'craft' || o.kind === 'build') {
      const r = RECIPES.find((x) => x.id === o.item);
      if (!r) return null;
      const missing = Object.entries(r.cost).find(([id, n]) => this.countItem(id) < n);
      if (missing) return YIELD[missing[0]] ? node(YIELD[missing[0]]) : null; // where the missing ingredient comes from
      if (r.tech > this.techLevel()) return struct((s) => s.def.tech === r.tech); // the station it needs
      return null;
    }
    if (o.kind === 'kill') {
      let best = null;
      let bestD = Infinity;
      for (let s = 0; s < this.zworld.count; s++) {
        const m = MOBS[this.zstat.kind[s]];
        if (o.mob === 'animal' ? m.undead : m.sprite !== o.mob) continue;
        const d = dist(this.zpos.x[s], this.zpos.y[s], p.x, p.y);
        if (d < bestD) { bestD = d; best = { x: this.zpos.x[s], y: this.zpos.y[s], h: 56 }; }
      }
      return best;
    }
    if (o.kind === 'tame' || o.kind === 'recruit' || o.kind === 'feed') {
      // A wild wolf that is not hunting, a castaway, or a hungry wolf of yours.
      let best = null;
      let bestD = Infinity;
      for (let s = 0; s < this.zworld.count; s++) {
        const mode = this.zstat.mode[s];
        if (o.kind === 'feed' ? mode !== 4 || this.zstat.fed[s] > 0 || !MOBS[this.zstat.kind[s]].tame
          : o.kind === 'tame' ? (mode !== 1 && mode !== 2) || !MOBS[this.zstat.kind[s]].tame : mode !== 6) continue;
        const d = dist(this.zpos.x[s], this.zpos.y[s], p.x, p.y);
        if (d < bestD) { bestD = d; best = { x: this.zpos.x[s], y: this.zpos.y[s], h: 56 }; }
      }
      return best;
    }
    if (o.kind === 'fish') {
      // The nearest open water.
      const tx = Math.floor(p.x / TILE);
      const ty = Math.floor(p.y / TILE);
      for (let r = 1; r <= 30; r++) {
        let best = null;
        let bestD = Infinity;
        for (let oy = -r; oy <= r; oy++) {
          for (let ox = -r; ox <= r; ox++) {
            if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
            const x = tx + ox;
            const y = ty + oy;
            if (x < 0 || y < 0 || x >= GRID || y >= GRID || this.world.biome[y * GRID + x] !== BIOME.SEA) continue;
            const d = dist((x + 0.5) * TILE, (y + 0.5) * TILE, p.x, p.y);
            if (d < bestD) { bestD = d; best = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, h: 14 }; }
          }
        }
        if (best) return best;
      }
      return null;
    }
    if (o.station === 'fire') return struct((s) => !!s.def.fire);
    if (o.station === 'farm') return struct((s) => !!s.def.farm && !s.crop);
    return null;
  }

  /** A save from before the chain has no position in it: take what the world already shows as done. */
  seedObjectivesFromWorld() {
    for (const s of this.structures) if (!s.dead) this.onEvent('build', s.id);
    for (const slot of this.player.inv) {
      if (slot && (ITEMS[slot.itemId].tool || ITEMS[slot.itemId].place)) this.onEvent('craft', slot.itemId);
    }
  }

  // =================================================================== test hooks

  /** Hooks for automated play-throughs (tools/scenarios.mjs, tools/record.mjs); not used by the game itself. */
  get debug() {
    return {
      skipTo: (phase) => {
        this.dayT = PHASES.find((p) => p.id === phase).from + 0.5;
        this.phase = phaseAt(this.dayT).id;
        if (phase === 'day') { this.nightSpawned = 0; this.rifts = []; } // as a real dawn does, so a skipped night still spawns its wave
        else if (phase === 'night') this.onPhase('night'); // opens the rifts and counts the wave, as a real nightfall does
      },
      give: (id, n = 1) => this.addItem(id, n),
      objective: () => this.objectiveView(),
      level: () => ({ id: this.levelId, map: this.mapId, base: this.waveBase, steps: this.objectives.length, done: this.levelsDone(), open: LEVELS.map((l) => this.levelOpen(l.id)) }),
      objectiveTarget: () => this.objectiveTarget(),
      objectives: this.objectives,
      recipes: RECIPES,
      structs: STRUCTURES,
      nodeTypes: NODE_TYPES,
      items: ITEMS,
      charScale: CHAR_SCALE,
      teleport: (x, y) => {
        this.player.x = x;
        this.player.y = y;
        this.updateCamera(0, true);
      },
      nearestNode: (type) => this.nodes.filter((n) => n.type === type && !n.gone && !n.empty)
        .sort((a, b) => dist(a.x, a.y, this.player.x, this.player.y) - dist(b.x, b.y, this.player.x, this.player.y))[0],
      hurt: (hp) => { this.player.hp = hp; if (hp <= 0 && this.mode === 'play') this.die(); },
      respawn: () => this.respawn(),
      gainXp: (n) => this.gainXp(n),
      callNight: () => this.callNight(),
      wave: () => ({
        wave: this.wave, level: this.level, xp: this.xp, need: xpForLevel(this.level), maxHp: this.maxHp(),
        rifts: this.rifts.map((r) => ({ x: r.x, y: r.y, open: r.open, n: r.n })), left: this.waveLeft(), size: waveSize(Math.max(1, this.wave + this.waveBase)), timeToNight: this.timeToNight(),
      }),
      shelter: () => this.findShelter(),
      towers: () => this.structures.filter((s) => !s.dead && s.def.ammo).map((s) => ({ id: s.id, level: s.level, hp: s.hp, ammo: s.ammo, frame: this.structFrame(s) })),
      leader: () => this.leaderInfo(),
      shots: () => this.shots.map((sh) => ({ kind: sh.kind, mine: !!sh.mine, foe: !!sh.foe, x: sh.x, y: sh.y, tx: sh.tx, ty: sh.ty })),
      set: (key, value) => { this.player[key] = value; },
      weather: (kind) => {
        if (WEATHER.kinds[kind] && kind !== this.weather) { this.weather = kind; this.boltT = 3; }
        return this.weather;
      },
      weatherInfo: () => ({ now: this.weather, next: this.weatherNext, in: DAY_LEN - this.dayT, wet: this.wet, boltT: this.boltT }),
      rollWeather: (day) => this.rollWeather(day),
      strikeBolt: (x, y) => this.strikeBolt(x, y),
      craft: (id) => this.craft(RECIPES.find((r) => r.id === id)),
      build: (id, x, y) => {
        this.placing = id;
        return this.tryPlace(x, y);
      },
      spawnZombie: (kind, x, y, level) => this.spawnMob(kind, x, y, level),
      spawnMob: (name, x, y) => this.spawnMob(MOBS.findIndex((m) => m.sprite === name), x, y),
      mobs: () => Array.from({ length: this.zworld.count }, (_, s) => ({ name: MOBS[this.zstat.kind[s]].name, sprite: MOBS[this.zstat.kind[s]].sprite, scale: MOBS[this.zstat.kind[s]].scale, x: this.zpos.x[s], y: this.zpos.y[s], hp: this.zstat.hp[s], mode: this.zstat.mode[s] })),
      kinds: () => MOBS.map((m) => ({ sprite: m.sprite, fallback: m.fallback ?? null, allySprite: m.allySprite ?? null, undead: !!m.undead, heavy: !!m.heavy, armor: m.armor ?? 0, healer: m.healer ?? null, ghost: !!m.ghost, tame: !!m.tame, ally: !!m.ally, xp: XP[m.sprite] ?? 0 })),
      pals: () => this.pals(),
      fishing: () => (this.fishing ? { ...this.fishing } : null),
      cast: (x, y) => { const spot = this.castSpot(x, y); return spot ? this.cast(spot[0], spot[1]) : false; },
      castaways: () => this.castaways(),
      tame: (entity) => this.tameWolf(entity),
      feed: (entity) => this.feedWolf(entity),
      recruit: (entity) => this.recruit(entity),
      stance: (entity) => this.toggleStance(entity),
      title: () => openModal(this, 'title'),
      settings: () => ({ ...this.settings }),
      modal: (kind, back) => openModal(this, kind, back),
      save: () => this.saveRun(),
      load: () => this.loadRun(),
      clearSave: () => this.clearSave(),
      /** Fast-forward without waiting for real time or drawing: the engine's simulate-only tick. */
      ff: (seconds) => {
        const g = this.game;
        const ms = 1000 / 60;
        this.simOnly = true;
        try {
          for (let t = 0; t < seconds * 1000; t += ms) g.stepSimOnly(g.clock.wallTimeMs + ms, ms);
        } finally {
          this.simOnly = false;
        }
      },
      /** Screen position of a ground point (for scripted clicks). */
      screenOf: (x, y, z = 0) => {
        const p = this.cam25.worldToScreen(x, y, z);
        return { x: p.x, y: p.y };
      },
    };
  }
}
