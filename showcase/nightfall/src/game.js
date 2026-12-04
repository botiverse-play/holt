// 孤岛守夜 v4 — the scene: state, rules and simulation. Rendering lives in render.js, the HUD in ui.js.
// World coordinates are ground pixels (x right-up on screen, y right-down); height is a third value where it matters.
import { Scene, VirtualJoystick, buildSceneDigest, createSurfaceTree } from '@holtjs/stage';
import { SoaWorld, defineComponent } from '@holtjs/stage/ecs';
import { resolveCircleObstacles, arcSweepTouches, circleOverlapsCircle, knockbackDecay, stepKnockback } from '@holtjs/stage/hit';
import { FlowFieldGrid, findGridPath } from '@holtjs/stage/nav';
import { ParticlePool, JuiceController, PARTICLE_SPARKLE, PARTICLE_RECT, PARTICLE_BUBBLE, FADE_PUNCH } from '@holtjs/stage/particles';
import { buildStepGrassFoley, buildStepSandFoley, buildStepStoneFoley } from '@holtjs/stage/audio';
import { VIEW_W, VIEW_H, MONO, TILE, GRID, WORLD, CHAR_SCALE } from './config.js';
import { ItemRegistry, InventoryContainer, RecipeRegistry, captureWorldDelta, applyWorldDelta, encodeWorldDeltaBytes, decodeWorldDeltaBytes } from '@holtjs/stage/world';
import { Sfx, hz } from './sfx.js';
import { generateWorld, BIOME } from './world.js';
import { ITEMS, RECIPES, RECIPE_CATS, STRUCTURES, FUEL, ZOMBIES, TECH, DAY_LEN, PHASES, phaseAt, zombiesForNight } from './data.js';
import { dist, clamp } from './util.js';
import { initRender, drawWorld } from './render.js';
import { initUi, updateUi, uiPointerDown, uiPointerMove, showBanner, showToast, openModal, closeModal } from './ui.js';


const PLAYER_R = 9;
const PLAYER_SPEED = 178;
const REACH = 26; // how far beyond a target's radius the player can work on it
const MELEE_REACH = 48;
const MELEE_ARC = 2.0;
const INV_SLOTS = 12;
const PLACE_RANGE = 360;
const TECH_RANGE = 300;
const STATION_KIND = [null, 'workbench', 'forge']; // recipe tier → the engine's workstation kind
const SAVE_KEY = 'nightfall-v4-save';
const nodeId = (n) => `n${n.tx}_${n.ty}`;

const ZPos = defineComponent('ZPos', { x: 'f32', y: 'f32' });
const ZVel = defineComponent('ZVel', { vx: 'f32', vy: 'f32', kx: 'f32', ky: 'f32' });
const ZStat = defineComponent('ZStat', { hp: 'f32', r: 'f32', speed: 'f32', dmg: 'f32', cd: 'f32', flash: 'f32', poison: 'f32', burn: 'f32', anim: 'f32', atk: 'f32', kind: 'u8', dir: 'u8' });

/** Facing direction index 0..7 for a ground vector (matches the baker: d × 45° from +X toward +Y). */
const dir8 = (fx, fy) => ((Math.round(Math.atan2(fy, fx) / (Math.PI / 4)) % 8) + 8) % 8;

/** Letterbox the fixed 1280x720 view into the window. */
function fitCanvas(canvas) {
  if (!canvas.style) return; // a headless canvas has no page to fit into
  canvas.style.width = `${VIEW_W}px`;
  canvas.style.height = `${VIEW_H}px`;
  const fit = () => { canvas.style.transform = `scale(${Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H)})`; };
  fit();
  window.addEventListener('resize', fit);
}

function makePlayer(x, y, bag) {
  return {
    x, y, r: PLAYER_R, face: 0, dir: 2, moving: false, stride: 0, stepT: 0,
    hp: 100, hunger: 100,
    bag, get inv() { return this.bag.slots; }, hand: -1,
    order: null, path: null, pathI: 0, pathKey: '', stuckT: 0,
    swingT: 0, swingDur: 0.4, swingHit: true, swingKind: '', workT: 0, useCd: 0,
    hurtT: 0, dead: false,
  };
}

export class Nightfall extends Scene {
  constructor() {
    super({ key: 'nightfall' });
  }

  create() {
    const q = new URLSearchParams(window.location.search);
    window.__game = this;
    // Logical 1280x720 on a DPR-scaled backing canvas (the engine's HiDPI camera recipe), letterboxed to the window.
    this.dpr = this.cameras.main.configureHiDpi(this.scale, VIEW_W, VIEW_H, window.devicePixelRatio || 1, 2);
    fitCanvas(this.game.canvas);
    this.seed = Number(q.get('seed') ?? 20261203);
    this.world = generateWorld(this.seed);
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
    this.corpses = []; // the dead, briefly: they play their fall before they are gone
    this.day = 1;
    this.dayT = 0;
    this.elapsed = 0;
    this.kills = 0;
    this.nightSpawned = 0;
    this.spawnT = 0;
    this.mode = 'title';
    this.phase = 'day';
    this.mouse = { x: VIEW_W / 2, y: VIEW_H / 2 };
    this.showMap = true;
    this.maskDirty = true;
    this.placing = null;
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

    this.particles = new ParticlePool({ capacity: 1200 });
    this.juice = new JuiceController({ level: 2, shakePx: [0, 3, 6] });
    this.surfaces = createSurfaceTree();
    this.sfx = new Sfx();
    this.soundsLoaded = false;
    this.flow = new FlowFieldGrid({ cols: GRID, rows: GRID, cellSize: TILE, free: new Uint8Array(GRID * GRID), maxTargets: 1 });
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

    this.world.reveal(this.player.x, this.player.y, 6);
    this.syncNav();
    initRender(this);
    initUi(this);
    this.initInput();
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

  // =================================================================== lifecycle

  start() {
    this.mode = 'play';
    closeModal(this);
    const resumed = !this.started && this.loadRun(); // the first start continues a saved run, when there is one
    this.started = true;
    showBanner(this, `第 ${this.day} 天`, resumed ? '进度已读取' : '趁天亮，收集树枝、燧石和草');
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

  die() {
    this.player.dead = true;
    this.mode = 'over';
    this.clearSave();
    this.deadT = 0;
    openModal(this, 'over');
  }

  restart() {
    const url = new URL(window.location.href);
    url.searchParams.set('autostart', '1');
    window.location.href = url.toString();
  }

  modalAction() {
    if (!this.modal) return;
    if (this.modal.kind === 'title') this.start();
    else if (this.modal.kind === 'pause') this.resume();
    else if (this.modal.kind === 'over') this.restart();
  }

  toast(message) {
    this.lastToast = message;
    showToast(this, message);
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
    this.game.canvas.addEventListener?.('contextmenu', (e) => e.preventDefault());
    this.joystick = new VirtualJoystick(this, {
      mode: 'floating', follow: true, touchOnly: true, baseRadius: 46, knobRadius: 19,
      coordScale: () => this.dpr,
      viewport: () => ({ w: VIEW_W, h: VIEW_H }),
      zone: { left: 0, top: 0.25, right: 0.55, bottom: 0.8 },
      canCapture: () => this.mode === 'play' && !this.modal && !this.placing,
      style: { baseFill: 0x2c241d, baseAlpha: 0.4, knobFill: 0xe9dcc0, knobAlpha: 0.8 },
    });
  }

  onKeyDown(e) {
    this.sfx.unlock();
    this.loadSounds();
    if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    if (this.modal) {
      // Space is the attack key: mashing it over a death screen must not restart the run.
      if (e.code === 'Enter' || (e.code === 'Space' && this.modal.kind === 'title')) this.modalAction();
      else if (e.code === 'Escape' && this.modal.kind === 'pause') this.resume();
      return;
    }
    if (e.code === 'Escape') {
      if (this.placing) this.placing = null;
      else if (this.openChest) this.closeChest();
      else this.pause();
      return;
    }
    if (e.code === 'KeyM') {
      this.sfx.muted = !this.sfx.muted;
      this.toast(this.sfx.muted ? '已静音' : '声音已打开');
    }
    if (e.code === 'KeyT') this.toggleDigest();
    if (e.code === 'KeyR' && e.shiftKey) { this.clearSave(); this.restart(); return; }
    if (this.mode !== 'play') return;
    if (e.code === 'Space' || e.code === 'KeyJ') this.smartAction();
    else if (/^Digit[0-9]$/.test(e.code)) this.useSlot(e.code === 'Digit0' ? 9 : Number(e.code.slice(5)) - 1, e.shiftKey);
    else if (e.code === 'Minus') this.useSlot(10, e.shiftKey);
    else if (e.code === 'Equal') this.useSlot(11, e.shiftKey);
    else if (e.code === 'KeyQ') this.placing = null;
    else if (e.code === 'KeyC') this.craftCat = (this.craftCat + 1) % RECIPE_CATS.length;
    else if (e.code === 'KeyN') this.showMap = !this.showMap;
  }

  onPointerMove(p) {
    const x = p.x / this.dpr;
    const y = p.y / this.dpr;
    this.mouse.x = x;
    this.mouse.y = y;
    this.hover = null;
    if (this.mode !== 'play' || this.modal) return;
    if (uiPointerMove(this, x, y)) return;
    if (!this.placing) {
      const hit = this.pickAt(x, y);
      this.hover = hit ? this.describe(hit) : null;
    }
  }

  onPointerDown(p) {
    this.sfx.unlock();
    this.loadSounds();
    const x = p.x / this.dpr;
    const y = p.y / this.dpr;
    this.mouse.x = x;
    this.mouse.y = y;
    if (this.modal) {
      for (const b of this.modal.buttons ?? []) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) b.onClick();
      return;
    }
    if (this.mode !== 'play') return;
    if (uiPointerDown(this, x, y, p.button === 0, p.button === 2)) return;
    if (p.button === 2) {
      this.placing = null;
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
    if (!hit) {
      this.setOrder({ kind: 'move', x: wx, y: wy });
      return;
    }
    if (hit.kind === 'zombie') this.setOrder({ kind: 'zombie', entity: hit.entity });
    else if (hit.kind === 'item') this.setOrder({ kind: 'item', item: hit.item });
    else if (hit.kind === 'struct') this.setOrder({ kind: 'struct', s: hit.s });
    else this.setOrder({ kind: 'node', node: hit.node });
  }

  // =================================================================== frame

  update(time, deltaMs) {
    const now = this.clock.simTimeMs;
    const dt = Math.min(0.05, this.juice.tick(deltaMs, now, this.mode !== 'play'));
    if (this.mode === 'play') this.step(dt, now);
    else if (this.mode === 'over') this.deadT += Math.min(0.05, deltaMs / 1000);
    this.particles.step(this.mode === 'play' ? dt : 0, now);
    this.updateCamera(dt);
    drawWorld(this, now, dt);
    updateUi(this, now, dt);
  }

  /** One simulation step. Deterministic: the same inputs and clock give the same world. */
  step(dt, now) {
    this.elapsed += dt;
    this.saveT = (this.saveT ?? 0) + dt;
    if (this.saveT > 15) { this.saveT = 0; this.saveRun(); }
    for (let i = this.corpses.length - 1; i >= 0; i--) if ((this.corpses[i].t += dt) > 0.7) this.corpses.splice(i, 1);
    this.stepClock(dt);
    this.stepPlayer(dt, now);
    this.stepStructures(dt, now);
    this.stepZombies(dt, now);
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

  onPhase(phase) {
    if (phase === 'dusk') {
      showBanner(this, '黄昏', '天快黑了，回营火旁');
      this.sfx.play('dusk');
    } else if (phase === 'night') {
      showBanner(this, '黑夜', '僵尸从海里爬上来了，守住营地');
      this.nightSpawned = 0;
      this.spawnT = 1.5;
      this.sfx.play('horn');
    }
  }

  onDawn() {
    showBanner(this, `第 ${this.day} 天`, '天亮了，僵尸被晒死了');
    this.sfx.play('dawn');
    for (let s = 0; s < this.zworld.count; s++) this.zstat.burn[s] = 2.5;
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
      this.toast(`${ITEMS[s.itemId].name}用坏了`);
      p.inv[p.hand] = null;
      p.hand = -1;
      this.sfx.play('thunk');
    }
  }

  /** Click or number key on an inventory slot. */
  useSlot(i, shift = false) {
    const p = this.player;
    if (i < 0 || i >= INV_SLOTS) return;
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
    else if (def.tool) {
      p.hand = p.hand === i ? -1 : i;
      this.placing = null;
      this.sfx.play('pickup');
    } else if (def.place) {
      this.placing = this.placing === slot.itemId ? null : slot.itemId;
      p.hand = -1;
    }
  }

  eat(i) {
    const p = this.player;
    const slot = p.inv[i];
    const food = ITEMS[slot.itemId].food;
    p.hunger = clamp(p.hunger + food.hunger, 0, 100);
    if (food.hp < 0) this.hurtPlayer(-food.hp, p.x, p.y);
    else p.hp = Math.min(100, p.hp + food.hp);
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
      this.toast(why === 'tech' ? `需要靠近${TECH[r.tech]}` : why === 'cost' ? '材料不够' : '背包满了');
      this.sfx.play('deny');
      return false;
    }
    if (!this.recipes.craftInstant(r.id, this.player.bag, this.stationKinds())) return false;
    this.syncHand();
    this.sfx.play('craft');
    this.toast(`做好了：${ITEMS[r.id].name}${r.out > 1 ? ` ×${r.out}` : ''}`);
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
      open: false, uid: ++this.structSeq,
      anim: this.rand() * 10, hitT: 0, warnAt: -1e9, dead: false,
    };
  }

  whyNot(id, tx, ty) {
    const p = this.player;
    if (tx < 1 || ty < 1 || tx >= GRID - 1 || ty >= GRID - 1) return '太靠近世界边缘';
    if (dist(p.x, p.y, (tx + 0.5) * TILE, (ty + 0.5) * TILE) > PLACE_RANGE) return '太远了，走近一点';
    const i = ty * GRID + tx;
    if (this.world.biome[i] === BIOME.SEA) return '不能建在水里';
    if (this.world.occupied[i]) return '这里已经有东西了';
    if (this.structures.some((s) => !s.dead && s.tx === tx && s.ty === ty)) return '这里已经有建筑了';
    return '';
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
    this.removeItem(id, 1);
    this.placing = null;
    this.sfx.play('build');
    this.puff(s.x, s.y, 4, { life: 0.5, color: 0xe9dcb4, size: 10, alpha: 0.55, grow: 22 });
    return true;
  }

  syncNav() {
    const free = this.flow.free;
    const { biome, blocked } = this.world;
    for (let i = 0; i < free.length; i++) free[i] = biome[i] !== BIOME.SEA && !blocked[i] ? 1 : 0;
    this.navDirty = true;
  }

  // =================================================================== player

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
    for (const s of this.structures) {
      if (!s.dead && s.def.solid && Math.abs(s.x - x) < 90 && Math.abs(s.y - y) < 90) list.push(s);
    }
    return list;
  }

  onLand(x, y) {
    const w = this.world;
    return w.isLand(x, y) && w.isLand(x - 7, y - 3) && w.isLand(x + 7, y - 3) && w.isLand(x - 7, y + 3) && w.isLand(x + 7, y + 3);
  }

  movePlayer(dx, dy) {
    const p = this.player;
    let nx = p.x + dx;
    let ny = p.y + dy;
    if (!this.onLand(nx, ny)) {
      if (this.onLand(nx, p.y)) ny = p.y;
      else if (this.onLand(p.x, ny)) nx = p.x;
      else return;
    }
    const t = this.tmp;
    t.x = nx;
    t.y = ny;
    resolveCircleObstacles(t, p.r, this.solidsNear(nx, ny));
    if (this.onLand(t.x, t.y)) {
      p.x = t.x;
      p.y = t.y;
    }
  }

  stepPlayer(dt, now) {
    const p = this.player;
    if (p.dead) return;
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.useCd = Math.max(0, p.useCd - dt);

    // Screen-relative input (keys, stick) → a ground direction through the camera, so W is always "up the screen".
    let ix = 0;
    let iy = 0;
    const k = this.input.keyboard;
    if (k?.isDown('KeyW') || k?.isDown('ArrowUp')) iy -= 1;
    if (k?.isDown('KeyS') || k?.isDown('ArrowDown')) iy += 1;
    if (k?.isDown('KeyA') || k?.isDown('ArrowLeft')) ix -= 1;
    if (k?.isDown('KeyD') || k?.isDown('ArrowRight')) ix += 1;
    if (this.joystick.active) {
      ix = this.joystick.x;
      iy = this.joystick.y;
    }
    let moving = false;
    if (ix || iy) {
      const l = Math.hypot(ix, iy) || 1;
      const speed = PLAYER_SPEED * Math.min(1, l);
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

    if (p.swingT > 0) {
      p.swingT -= dt;
      if (!p.swingHit && p.swingT <= p.swingDur * 0.45) {
        p.swingHit = true;
        this.applySwing();
      }
    }

    const held = p.hand >= 0 ? p.inv[p.hand] : null;
    const torch = held ? ITEMS[held.itemId].tool : null;
    if (torch?.kind === 'light') {
      held.durability01 -= dt / torch.dur;
      if (held.durability01 <= 1e-6) {
        p.inv[p.hand] = null;
        p.hand = -1;
        this.toast('火炬烧完了');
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
      if (this.followPath(o.x, o.y, dt, true)) p.order = null;
      return true;
    }
    let tx;
    let ty;
    let tr;
    if (o.kind === 'node') {
      const n = o.node;
      if (n.gone || n.empty || n.def.decor) { p.order = null; return false; }
      tx = n.x; ty = n.y; tr = n.r;
    } else if (o.kind === 'struct') {
      if (o.s.dead) { p.order = null; return false; }
      tx = o.s.x; ty = o.s.y; tr = o.s.r;
    } else if (o.kind === 'item') {
      if (o.item.gone) { p.order = null; return false; }
      tx = o.item.x; ty = o.item.y; tr = 4;
    } else {
      if (!this.zworld.alive(o.entity)) { p.order = null; return false; }
      const s = this.zworld.slotOf(o.entity);
      tx = this.zpos.x[s]; ty = this.zpos.y[s]; tr = this.zstat.r[s];
    }
    const reach = tr + p.r + (o.kind === 'zombie' ? MELEE_REACH - 20 : REACH);
    if (dist(p.x, p.y, tx, ty) > reach) {
      p.workT = 0;
      this.followPath(tx, ty, dt, dist(p.x, p.y, tx, ty) > reach + 34);
      return true;
    }
    p.face = Math.atan2(ty - p.y, tx - p.x);
    if (o.kind === 'node') this.workNode(o.node, dt);
    else if (o.kind === 'struct') this.useStructure(o.s);
    else if (o.kind === 'item') { this.stepPickup(); if (o.item.gone) p.order = null; }
    else {
      if (!this.handTool() || this.handTool().kind !== 'weapon') this.equipFor('weapon');
      this.trySwing();
    }
    return false;
  }

  /** Walk toward a point, around obstacles when `useGrid`. Returns true on arrival. */
  followPath(tx, ty, dt, useGrid) {
    const p = this.player;
    if (dist(p.x, p.y, tx, ty) < 6) return true;
    let gx = tx;
    let gy = ty;
    if (useGrid) {
      const goal = [Math.floor(tx / TILE), Math.floor(ty / TILE)];
      const key = goal[0] * 1000 + goal[1];
      if (p.pathKey !== key) {
        p.pathKey = key;
        const free = this.freeTileNear(goal[0], goal[1]);
        p.path = free
          ? findGridPath(this.world.tileOk, p.x / TILE, p.y / TILE, free[0] + 0.5, free[1] + 0.5, { offset: 0, maxRadius: 48, maxExpand: 9000 })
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
    const step = Math.min(l, PLAYER_SPEED * dt);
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

  freeTileNear(tx, ty) {
    for (let r = 0; r <= 3; r++) {
      let best = null;
      let bestD = Infinity;
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r || !this.world.tileOk(tx + ox, ty + oy)) continue;
          const d = Math.hypot((tx + ox + 0.5) * TILE - this.player.x, (ty + oy + 0.5) * TILE - this.player.y);
          if (d < bestD) { bestD = d; best = [tx + ox, ty + oy]; }
        }
      }
      if (best) return best;
    }
    return null;
  }

  setOrder(order) {
    const p = this.player;
    p.order = order;
    p.path = null;
    p.pathKey = '';
    p.stuckT = 0;
    p.workT = 0;
  }

  /** Space: hit what is close, otherwise work on the nearest thing, otherwise swing at the air. */
  smartAction() {
    const p = this.player;
    const z = this.nearestZombie(p.x, p.y, MELEE_REACH + 26);
    if (z >= 0) {
      this.setOrder({ kind: 'zombie', entity: this.zworld.entityAt(z) });
      this.trySwing();
      return;
    }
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
        for (const n of bucket) if (!n.gone && !n.empty && !n.def.decor) consider({ kind: 'node', node: n }, n.x, n.y, n.r);
      }
    }
    if (best) this.setOrder(best);
    else this.trySwing();
  }

  /** A footstep: the survivor's walk clip fires this on its footfall frames, so sound and dust match the legs. */
  footstep() {
    const p = this.player;
    if (!p.moving || p.dead || this.mode !== 'play') return;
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
    const dmg = tool ? tool.dmg : 4;
    const reach = MELEE_REACH + (tool?.kind === 'weapon' ? 16 : 0);
    let hit = false;
    for (let s = this.zworld.count - 1; s >= 0; s--) {
      if (!arcSweepTouches(p.x, p.y, reach, p.face - MELEE_ARC / 2, MELEE_ARC, 1, 49, this.zpos.x[s], this.zpos.y[s], this.zstat.r[s])) continue;
      this.damageZombie(s, dmg, p.x, p.y, 200);
      hit = true;
    }
    if (hit) {
      this.wearTool();
      this.sfx.play('hit', { gapMs: 60 });
      this.juice.hitstop(22, this.clock.simTimeMs, 90);
      this.juice.shake(0.2);
    }
  }

  workNode(node, dt) {
    const p = this.player;
    const def = node.def;
    if (def.pick) {
      if (p.useCd > 0) return;
      p.useCd = 0.28;
      p.swingDur = 0.28;
      p.swingT = 0.28;
      p.swingHit = true;
      p.swingKind = 'pick';
      this.harvest(node);
      return;
    }
    const tool = this.equipFor(def.tool);
    if (!tool) {
      this.toast(`需要${def.tool === 'axe' ? '斧头' : '镐子'}（按 C 切换配方制作）`);
      this.sfx.play('deny');
      p.order = null;
      return;
    }
    if (p.workT <= 0) {
      p.workT = tool.speed;
      p.swingDur = tool.speed;
      p.swingT = tool.speed;
      p.swingHit = true;
      p.swingKind = def.tool;
    }
    p.workT -= dt;
    if (p.workT > 0) return;
    p.workT = 0;
    node.shakeAt = this.clock.simTimeMs;
    this.sfx.play(def.tool === 'axe' ? 'chop' : 'mine', { ...this.sight(node.x, node.y) });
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
          this.toast('背包满了，多的掉在了地上');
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
    this.ground.push({ id, n, x, y, bob: this.rand() * 6, gone: false });
  }

  stepPickup() {
    const p = this.player;
    for (let i = this.ground.length - 1; i >= 0; i--) {
      const it = this.ground[i];
      if (dist(p.x, p.y, it.x, it.y) > 26) continue;
      const left = this.addItem(it.id, it.n);
      if (left < it.n) this.sfx.play('pickup', { gapMs: 70 });
      if (left === 0) {
        it.gone = true;
        this.ground.splice(i, 1);
      } else {
        it.n = left;
      }
    }
  }

  useStructure(s) {
    const p = this.player;
    const def = s.def;
    if (s.id === 'chest') {
      // Clicking the open chest again closes it. Either way the order ends here, or it would reopen the chest next step.
      p.order = null;
      if (this.openChest === s) { this.closeChest(); return; }
      this.closeChest();
      this.openChest = s;
      s.open = true;
      p.order = null;
      this.sfx.play('open');
      return;
    }
    if (def.fire) {
      if (p.useCd > 0) return;
      p.useCd = 0.3;
      const inv = p.inv;
      const hand = p.hand >= 0 ? inv[p.hand] : null;
      const cook = (slot) => {
        slot.itemId = ITEMS[slot.itemId].cook;
        this.sfx.play('ignite');
        this.burst(s.x, s.y, 30, { count: 8, speed: 60, color: 0xffb347, color2: 0xffe9a0, size: 2.2, life: 0.5, shape: PARTICLE_SPARKLE });
        this.toast(`烤好了：${ITEMS[slot.itemId].name}`);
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
      this.toast(s.fuel > 0 ? '没有可以烤的食物，也没有柴火' : '火灭了，需要添柴：木材、树枝或草');
      p.order = null;
      return;
    }
    if (def.ammo) {
      const have = this.countItem(def.ammo);
      if (have <= 0) this.toast(`${def.name}需要${ITEMS[def.ammo].name}`);
      else {
        const n = Math.min(have, def.cap - s.ammo);
        this.removeItem(def.ammo, n);
        s.ammo += n;
        this.toast(`${def.name}装填了 ${n}，现有 ${s.ammo}`);
        this.sfx.play('build');
      }
      p.order = null;
      return;
    }
    if (def.tech) this.toast(`站在${def.name}旁边就能解锁新配方`);
    p.order = null;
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
    const night = this.phase === 'night';
    for (const s of this.structures) {
      if (s.def.fire && s.fuel > 0 && dist(p.x, p.y, s.x, s.y) < s.def.light * 0.7) {
        p.hp = Math.min(100, p.hp + (night ? 0.5 : 0.3) * dt);
        break;
      }
    }
  }

  hurtPlayer(dmg, fromX, fromY, silent = false) {
    const p = this.player;
    if (p.dead) return;
    p.hp -= dmg;
    if (!silent) {
      p.hurtT = 0.35;
      this.juice.shake(0.45);
      this.sfx.play('hurt', { gapMs: 120 });
      this.burst(p.x, p.y, 24, { count: 8, speed: 110, color: 0xb8324a, color2: 0xffd0c0, size: 2.4, life: 0.35, shape: PARTICLE_RECT });
    }
    if (p.hp <= 0) {
      p.hp = 0;
      this.die();
    }
  }

  // =================================================================== structures

  stepStructures(dt, now) {
    for (const s of this.structures) {
      if (s.dead) continue;
      if (s.hitT > 0) s.hitT -= dt;
      const def = s.def;
      s.anim += dt;
      if (def.fire && s.fuel > 0) {
        s.fuel = Math.max(0, s.fuel - dt);
        if (this.rand() < dt * 7 && dist(s.x, s.y, this.player.x, this.player.y) < 900) {
          this.particles.spawn({ x: s.x + (this.rand() - 0.5) * 16, y: s.y + (this.rand() - 0.5) * 10, z: 20, vx: (this.rand() - 0.5) * 14, vy: (this.rand() - 0.5) * 14, vz: 40 + this.rand() * 40, life: 0.6, color: 0xffb347, size: 2, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
        }
        if (s.fuel === 0) this.toast(`${def.name}熄灭了`);
      }
      if (def.trap) {
        s.cd -= dt;
        if (s.cd <= 0) {
          for (let z = 0; z < this.zworld.count; z++) {
            if (!circleOverlapsCircle(this.zpos.x[z], this.zpos.y[z], this.zstat.r[z], s.x, s.y, s.r + 2)) continue;
            this.damageZombie(z, def.dmg, s.x, s.y, 40);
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
        const target = this.nearestZombie(s.x, s.y, def.range);
        if (target < 0) continue;
        if (s.ammo <= 0) {
          if (now - s.warnAt > 6000) {
            s.warnAt = now;
            this.toast(`${def.name}没有弹药了，点击它装填`);
          }
          continue;
        }
        s.cd = def.cd;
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
      this.shots.push({ kind: 'stone', x: s.x, y: s.y, z: s.def.muzzle, sx: s.x, sy: s.y, sz: s.def.muzzle, tx: zx, ty: zy, t: 0, T, dmg: def.dmg, splash: def.splash });
      return;
    }
    for (let i = 0; i < (def.volley ?? 1); i++) {
      this.shots.push({ kind: 'arrow', x: s.x, y: s.y, z: s.def.muzzle, entity: z.entityAt(target), tx: zx, ty: zy, tz: this.zstat.r[target] * 1.6, speed: 560, delay: i * 0.09, dmg: def.dmg, poison: def.poison ?? 0, life: 2.2 });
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
          if (dist(this.zpos.x[s], this.zpos.y[s], sh.tx, sh.ty) < sh.splash + this.zstat.r[s]) this.damageZombie(s, sh.dmg, sh.tx, sh.ty, 160);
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
          this.damageZombie(s, sh.dmg, sh.x - dx, sh.y - dy, 70);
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

  destroyStructure(s) {
    s.dead = true;
    if (this.openChest === s) this.openChest = null;
    this.burst(s.x, s.y, 20, { count: 26, speed: 180, color: 0x8a6a45, color2: 0x5b4634, size: 3.4, life: 0.6, shape: PARTICLE_RECT });
    this.puff(s.x, s.y, 4, { life: 0.6, color: 0xe9dcb4, size: 12, alpha: 0.55, grow: 26 });
    this.sfx.play('boom', { ...this.sight(s.x, s.y), vol: 0.7 });
    this.structures.splice(this.structures.indexOf(s), 1);
    if (s.def.solid) {
      this.world.rebuildBlocked(this.structures);
      this.syncNav();
    }
  }

  // =================================================================== the dead

  spawnZombie(kind, x, y) {
    const z = this.zworld;
    const k = ZOMBIES[kind];
    const e = z.spawn();
    z.add(e, ZPos, { x, y });
    z.add(e, ZVel, { vx: 0, vy: 0, kx: 0, ky: 0 });
    z.add(e, ZStat, {
      hp: k.hp, r: k.r, speed: k.speed * (0.9 + this.rand() * 0.2), dmg: k.dmg, cd: 0.6, flash: 0, poison: 0, burn: 0,
      anim: this.rand() * 10, atk: 0, kind, dir: 0,
    });
    if (z.capacity !== this.zCap) {
      this.zCap = z.capacity;
      this.zpos = z.store(ZPos);
      this.zvel = z.store(ZVel);
      this.zstat = z.store(ZStat);
    }
    return e;
  }

  rollKind() {
    const r = this.rand();
    if (this.day >= 3 && r < 0.12) return 2;
    if (this.day >= 2 && r < 0.37) return 1;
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

  nearestZombie(x, y, range) {
    let best = -1;
    let bestD = range;
    for (let s = 0; s < this.zworld.count; s++) {
      const d = dist(x, y, this.zpos.x[s], this.zpos.y[s]);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  damageZombie(s, dmg, fromX, fromY, knock) {
    const st = this.zstat;
    st.hp[s] -= dmg;
    st.flash[s] = 1;
    const x = this.zpos.x[s];
    const y = this.zpos.y[s];
    const d = dist(fromX, fromY, x, y) || 1;
    this.zvel.kx[s] += ((x - fromX) / d) * knock;
    this.zvel.ky[s] += ((y - fromY) / d) * knock;
    this.burst(x, y, 20, { count: 6, speed: 100, color: 0x5f7a52, color2: 0x2f3a2a, size: 2.6, life: 0.35, shape: PARTICLE_RECT });
    if (st.hp[s] <= 0) this.killZombie(s);
  }

  killZombie(s, quiet = false) {
    const z = this.zworld;
    const kind = this.zstat.kind[s];
    const x = this.zpos.x[s];
    const y = this.zpos.y[s];
    this.corpses.push({ x, y, kind, dir: this.zstat.dir[s], t: 0 });
    z.despawn(z.entityAt(s));
    if (quiet) return;
    this.burst(x, y, 22, { count: 14, speed: 130, color: 0x7f9a6a, color2: 0x3a4a34, size: 3, life: 0.45, shape: PARTICLE_RECT });
    this.sfx.play('splat', { ...this.sight(x, y), gapMs: 90 });
    this.kills++;
    if (this.rand() < (kind === 2 ? 1 : kind === 1 ? 0.25 : 0.35)) this.dropItem('meat', 1, x, y);
  }

  stepZombies(dt, now) {
    const z = this.zworld;
    const p = this.player;
    if (this.phase === 'night' && this.nightSpawned < zombiesForNight(this.day)) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = 2;
        const s = this.pickShore();
        if (s) {
          this.nightSpawned++;
          this.spawnZombie(this.rollKind(), s[0], s[1]);
        }
      }
    }
    const cell = Math.floor(p.y / TILE) * GRID + Math.floor(p.x / TILE);
    if ((cell !== this.navCell || this.navDirty) && now - this.navAt > 220) {
      this.navCell = cell;
      this.navAt = now;
      this.navDirty = false;
      this.flow.compute(0, p.x, p.y);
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
          this.killZombie(s);
          continue;
        }
      }
      if (zstat.burn[s] > 0) {
        zstat.burn[s] -= dt;
        zstat.hp[s] -= 45 * dt;
        if (this.rand() < dt * 8) {
          this.particles.spawn({ x: zpos.x[s], y: zpos.y[s], z: 24, vx: (this.rand() - 0.5) * 16, vy: (this.rand() - 0.5) * 16, vz: 50 + this.rand() * 40, life: 0.5, color: 0xffb347, size: 2.4, shape: PARTICLE_SPARKLE, fade: FADE_PUNCH });
        }
        if (zstat.hp[s] <= 0 || zstat.burn[s] <= 0) {
          this.killZombie(s);
          continue;
        }
      }
      zstat.flash[s] = Math.max(0, zstat.flash[s] - dt * 6);
      zstat.cd[s] -= dt;
      const x = zpos.x[s];
      const y = zpos.y[s];
      const r = zstat.r[s];
      // The dead fear fire: stepping into a lit fire's embers burns them. A campfire is also a weapon.
      let scorched = false;
      for (const b of this.structures) {
        if (b.def.fire && b.fuel > 0 && dist(x, y, b.x, b.y) < 40) {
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
          this.killZombie(s);
          continue;
        }
      }
      zstat.anim[s] += dt * (0.7 + zstat.speed[s] / 55);
      if (zstat.atk[s] > 0) zstat.atk[s] -= dt;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      let gx = dx / d;
      let gy = dy / d;
      if (d > 34) {
        // The flow field yields the next waypoint around obstacles, or null when the straight line is clear.
        const wp = this.flow.sample(0, x, y, p.x, p.y, 520, { out: this.flowOut });
        if (wp) {
          const wx = wp[0] - x;
          const wy = wp[1] - y;
          const wd = Math.hypot(wx, wy) || 1;
          gx = wx / wd;
          gy = wy / wd;
        }
      }
      let vx = zvel.vx[s];
      let vy = zvel.vy[s];
      vx += (gx * zstat.speed[s] - vx) * steer;
      vy += (gy * zstat.speed[s] - vy) * steer;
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
      t.x = x + (vx + zvel.kx[s]) * dt;
      t.y = y + (vy + zvel.ky[s]) * dt;
      resolveCircleObstacles(t, r, this.solidsNear(t.x, t.y));
      zpos.x[s] = t.x;
      zpos.y[s] = t.y;
      zvel.vx[s] = vx;
      zvel.vy[s] = vy;
      zstat.dir[s] = dir8(gx, gy);
      if (zstat.cd[s] > 0) continue;
      if (circleOverlapsCircle(t.x, t.y, r, p.x, p.y, PLAYER_R + 2)) {
        // Only two of the dead may strike at once; the rest shove and wait their turn, so a swarm is a siege, not a wall.
        let attackers = 0;
        for (let j = 0; j < z.count; j++) if (zstat.cd[j] > 0.25) attackers++;
        if (attackers < 2) {
          zstat.cd[s] = 1.8;
          zstat.atk[s] = 0.45;
          this.hurtPlayer(zstat.dmg[s], t.x, t.y);
        }
        continue;
      }
      for (const b of this.structures) {
        if (!b.def.solid || !circleOverlapsCircle(t.x, t.y, r + 3, b.x, b.y, b.r)) continue;
        zstat.cd[s] = 1.1;
        zstat.atk[s] = 0.45;
        this.damageStructure(b, zstat.dmg[s]);
        break;
      }
    }
  }

  // =================================================================== picking, hints, audio

  /**
   * What is under a screen point: the candidate nearest to the camera whose sprite box contains it.
   * Boxes come from the atlas frames, so what you can click is exactly what you can see.
   */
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
        best = hit;
      }
    };
    const { zworld, zpos, zstat } = this;
    for (let s = 0; s < zworld.count; s++) test(zpos.x[s], zpos.y[s], `chars/${ZOMBIES[zstat.kind[s]].sprite}/walk/d0/f0`, { kind: 'zombie', entity: zworld.entityAt(s) }, 4, CHAR_SCALE);
    for (const it of this.ground) test(it.x, it.y, ITEMS[it.id].icon, { kind: 'item', item: it }, 8);
    for (const s of this.structures) if (!s.dead) test(s.x, s.y, this.structFrame(s), { kind: 'struct', s });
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
        for (const n of bucket) if (!n.gone) test(n.x, n.y, this.nodeFrame(n), { kind: 'node', node: n });
      }
    }
    return best;
  }

  /** Atlas frame name of a node in its current state. */
  nodeFrame(n) {
    const sprite = n.empty ? n.def.empty ?? n.def.sprite : n.def.sprite;
    return `env/${sprite}#${n.variant % (this.atlas.variants[sprite] ?? 1)}`;
  }

  /** Atlas frame name of a structure in its current state. */
  structFrame(s) {
    const d = s.def;
    if (d.fire && s.fuel <= 0) return d.spriteOut;
    if (s.open && d.spriteOpen) return d.spriteOpen;
    return d.sprite;
  }

  /** A short line for the HUD about a thing. */
  describe(hit) {
    if (hit.kind === 'zombie') {
      if (!this.zworld.alive(hit.entity)) return null;
      const k = this.zstat.kind[this.zworld.slotOf(hit.entity)];
      return { text: `${ZOMBIES[k].name} · 点击攻击`, hostile: true };
    }
    if (hit.kind === 'item') return { text: `${ITEMS[hit.item.id].name} ×${hit.item.n} · 走过去捡起` };
    if (hit.kind === 'struct') {
      const s = hit.s;
      const d = s.def;
      let text = d.name;
      if (d.fire) text += s.fuel > 0 ? ` · 还能烧 ${Math.ceil(s.fuel)} 秒 · 点击添柴或烤食物` : ' · 已熄灭 · 点击添柴';
      else if (d.ammo) text += ` · 弹药 ${s.ammo}/${d.cap} · 点击装填`;
      else if (s.id === 'chest') text += ' · 点击打开';
      else if (d.tech) text += ` · 耐久 ${Math.ceil(s.hp)} · 站在旁边解锁配方`;
      else text += ` · 耐久 ${Math.ceil(s.hp)}`;
      return { text };
    }
    const n = hit.node;
    const d = n.def;
    if (d.decor) return { text: d.name };
    if (n.empty) return { text: `${d.name} · 过几天会重新长出来` };
    let text = `${d.name} · 点击${d.verb}`;
    if (d.tool) text += `（需要${d.tool === 'axe' ? '斧头' : '镐子'}）`;
    return { text };
  }

  /** Stereo position of a world point relative to the player, in tiles. */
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
    s.voices('hit', [{ w: 'sq', f: 520, f1: 260, slide: 0.05, d: 0.06, vol: 0.25 }]);
    s.voices('splat', [
      { w: 'saw', f: 180, f1: 60, slide: 0.12, d: 0.14, vol: 0.3, lp: 1200 },
      { w: 'sq', f: 90, f1: 45, slide: 0.1, d: 0.12, vol: 0.2 },
    ]);
    s.voices('slash', [{ w: 'tri', f: 700, f1: 180, slide: 0.08, d: 0.1, vol: 0.3 }]);
    s.voices('hurt', [{ w: 'saw', f: 220, f1: 110, slide: 0.18, d: 0.22, vol: 0.35, lp: 900 }]);
    s.voices('craft', [{ w: 'tri', f: 660, f1: 880, slide: 0.04, d: 0.05, vol: 0.18 }]);
    s.voices('eat', [{ w: 'sin', f: 520, f1: 780, slide: 0.08, d: 0.1, vol: 0.25 }]);
    s.voices('pickup', [{ w: 'tri', f: 880, f1: 1320, slide: 0.05, d: 0.07, vol: 0.15 }]);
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
      entities.push({ id: `s${s.uid}`, kind: 'struct', x: s.x, y: s.y, state: { id: s.id, hp: s.hp, fuel: s.fuel, ammo: s.ammo, cd: s.cd, chest: s.bag ? JSON.stringify(s.bag.toJSON()) : '' } });
    }
    entities.push({ id: 'player', kind: 'player', x: p.x, y: p.y, state: { hp: p.hp, hunger: p.hunger, hand: p.hand, kills: this.kills, elapsed: this.elapsed, nightSpawned: this.nightSpawned, spawnT: this.spawnT, structSeq: this.structSeq } });
    return captureWorldDelta({ seed: this.seed, dayCount: this.day, time01: this.dayT / DAY_LEN, tilemap: this.world.tilemap, spawnedOrModifiedEntities: entities, removedSeedEntityIds: removed, playerInventory: p.bag });
  }

  /** Put a snapshot back onto a freshly generated world. Returns false when it belongs to another world. */
  restoreRun(snap) {
    if (snap.seed !== this.seed) return false;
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
      if (s.bag && e.state.chest) s.bag.loadJSON(JSON.parse(e.state.chest));
      this.structures.push(s);
    }
    this.day = snap.dayCount;
    this.dayT = snap.time01 * DAY_LEN;
    this.phase = phaseAt(this.dayT).id;
    if (pl) {
      const p = this.player;
      p.x = pl.x;
      p.y = pl.y;
      p.hp = pl.state.hp;
      p.hunger = pl.state.hunger;
      p.hand = pl.state.hand;
      this.kills = pl.state.kills;
      this.elapsed = pl.state.elapsed;
      this.nightSpawned = pl.state.nightSpawned;
      this.spawnT = pl.state.spawnT;
      this.syncHand();
    }
    this.world.rebuildBlocked(this.structures);
    this.syncNav();
    this.updateCamera(0, true);
    this.maskDirty = true;
    return true;
  }

  /** Autosave entry point: the delta, framed by the engine, as base64 in localStorage. */
  saveRun() {
    if (typeof localStorage === 'undefined' || this.mode !== 'play' || this.player.dead) return false;
    try {
      const bytes = encodeWorldDeltaBytes(this.snapshotRun());
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      localStorage.setItem(SAVE_KEY, btoa(bin));
      return true;
    } catch {
      return false;
    }
  }

  /** Continue a saved run; false when there is none, or it does not fit this world. */
  loadRun() {
    if (typeof localStorage === 'undefined') return false;
    try {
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

  // =================================================================== test hooks

  /** Hooks for automated play-throughs (tools/scenarios.mjs, tools/record.mjs); not used by the game itself. */
  get debug() {
    return {
      skipTo: (phase) => {
        this.dayT = PHASES.find((p) => p.id === phase).from + 0.5;
        this.phase = phaseAt(this.dayT).id;
        if (phase === 'day') this.nightSpawned = 0; // as a real dawn does, so a skipped night still spawns its wave
      },
      give: (id, n = 1) => this.addItem(id, n),
      teleport: (x, y) => {
        this.player.x = x;
        this.player.y = y;
        this.updateCamera(0, true);
      },
      nearestNode: (type) => this.nodes.filter((n) => n.type === type && !n.gone && !n.empty)
        .sort((a, b) => dist(a.x, a.y, this.player.x, this.player.y) - dist(b.x, b.y, this.player.x, this.player.y))[0],
      hurt: (hp) => { this.player.hp = hp; if (hp <= 0 && this.mode === 'play') this.die(); },
      set: (key, value) => { this.player[key] = value; },
      craft: (id) => this.craft(RECIPES.find((r) => r.id === id)),
      build: (id, x, y) => {
        this.placing = id;
        return this.tryPlace(x, y);
      },
      spawnZombie: (kind, x, y) => this.spawnZombie(kind, x, y),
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
