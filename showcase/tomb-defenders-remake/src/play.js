// Playing: the pointer, the camera that follows the player, and what the HUD's buttons mean.
//
// Taps follow the original's InputActions (Lr6/j;), docs/original-behaviour.md "What a tap does": a tap selects
// what is under it and walks to the tapped cell (not when it selected something that moves and does harm); what
// can be done to the selected thing stands in a row at the bottom (PlayerAction.x, src/sim/player.js); a second
// tap within 200 ms does the first of them. The slots of the backpack follow src/slots.js: taps on a slot act on
// what it holds, a drag moves it.
// Every choice is one command to the simulation, which runs the original's task for it.
import { ACTION, SLOT } from './sim/dna.js';
import { actionsFor, command, messageFor, recipesFor, tappable, toolFor } from './sim/player.js';
import { Hud, labelOf, usePictures } from './hud.js';
import { basisOf, canvasPoint, fitOver, groundUnder, pickBody, projectTo } from './pointer.js';
import { groundAt } from './show.js';
import { PICK_REACH, Taps, nearestTo } from './taps.js';
import { MiniMap } from './minimap.js';
import { GuideView } from './guide.js';
import { Icons } from './icons.js';
import { Slots, bagTap, dragTo, handTap, viewTap } from './slots.js';
import { ON, Objectives, highlightOf } from './sim/objectives.js';

/** How thick a body is to a tap, in tiles from its middle: a figure is slim, a thing fills most of its cell. */
const DRAG_PIXELS = 8; // a press that moves further than this is a drag, not a tap
const ACTION_WAIT = 1; // ActionButton$a.l: a button of the row of actions takes no press for this long after one (Ld6/a;->S)
const DROP_ABOVE = 10; // DropPanel.h: what is dragged out lands this many pixels above the finger
const LOOK_REACH = 14; // how far from the player a drag can look, in cells (what is drawn reaches 28)
export const FIGURE_RADIUS = 0.3;
export const THING_RADIUS = 0.42;
const REFUSED = { dead: '你倒下了：等人来治疗，或者点「重生」', gone: '它已经不在了', refused: '现在做不了', unknown: '现在做不了' };

export class Play {
  constructor({ canvas, ui, view, world, live, restart, toMenu = null, markers = null, speaker = null, done = [] }) {
    this.speaker = speaker; // the page's loudspeaker (src/audio.js): the HUD's two switches turn it
    this.done = new Set(done); // the ids of the objectives that are complete: they are saved with the game
    this.toMenu = toMenu; // leaves the battle for the main menu
    this.canvas = canvas;
    this.markers = markers; // the ripple of a tap, the brackets round what is selected, the mark on what is attacked (src/markers.js)
    this.aimId = -1; // what the player was last told to attack
    this.view = view;
    this.world = world;
    this.live = live;
    this.restart = restart;
    this.hud = new Hud(ui, (data) => this.onUi(data), (from, slot) => this.canDrag(from, slot));
    this.cool = 0; // seconds until the row of actions takes a press again
    this.scripted = false;
    this.now = () => performance.now(); // a script runs on the simulation's clock instead (setScript)
    // what a tap selects and when it acts (src/taps.js); a point is { x, y } on the ground and the pixel { cx, cy }
    this.taps = new Taps({
      now: () => this.now(),
      entity: (id) => this.sim.entity(id),
      // …and the tool a tap on its ground selected, while it is in the hand (InputActions.a)
      selectable: (e) => !!this.player && (tappable(this.player, e) || (!!e.dna?.extract && this.player.container?.first(-4) === e)),
      tool: (pt) => (this.player ? toolFor(this.player, pt.x, pt.y) : null),
      pick: (pt) => this.pick(pt.cx, pt.cy, [pt.x, 0, pt.y]),
      repick: (pt) => (this.player ? this.pickNear(pt.x, pt.y) : null),
      first: (e) => this.actionsOf(e).find((a) => !a.todo) ?? null, // the original's first; the remake skips what it does not have yet
      act: (action, e, pt) => this.act(action, e, pt),
      walk: (pt, hit) => {
        const message = { type: 'move', x: Math.floor(pt.x), y: Math.floor(pt.y) };
        if (hit) command(this.player, message); // towards what was selected: a cell that cannot be stood on is no news
        else this.run(message);
      },
      settled: () => {
        this.panel = null; // InputActions.c: the craft window closes
      },
    });
    this.panel = null; // { kind: 'recipes', stationId, x, y }
    // the taps on the slots of the backpack and of the container that is open (src/slots.js)
    this.slots = new Slots({
      now: () => this.sim.time, // the original counts frames' time; the simulation's clock repeats exactly
      count: (where, slot) => this.holder(where)?.container?.count(Number(slot)) ?? 0,
      fire: (where, slot, taps) => {
        const p = this.player;
        if (!p?.valid()) return;
        const viewed = this.viewed();
        const message = where === 'bag' ? bagTap(p, slot, taps, viewed) : viewed ? viewTap(p, viewed, slot, taps) : null;
        if (message) this.run(message);
      },
    });
    this.pending = null; // waiting for a tap: { kind: 'drag', entityId }
    this.toasts = [];
    this.queue = []; // commands that wait for the one before to finish (taking a stack out of a chest)
    this.seen = -1;
    this.cam = null;
    this.zoom = 1.7;
    this.held = null; // the pointer that is down: { id, x, y, dragged }
    this.look = [0, 0]; // how far the camera looks from the player, in cells (a drag sets it)
    this.lookHeld = false; // the look stays until the player walks
    this.lastTime = 0;
    this.script = [];
    this.scriptT0 = 0;
    const icons = new Icons();
    usePictures(icons);
    this.map = new MiniMap(world, (dna) => icons.of(dna));
    this.objectives = null; // the map's chain of objectives (src/sim/objectives.js), for the simulation that is running
    this.objectivesOf = null;
    this.pointer = null; // what the current objective points at: { entity } | { button } | null
    this.pointerAt = -1;
    // A press that does not move is a tap; one that moves is a drag, and a drag looks elsewhere: the ground under the
    // pointer stays under it. The look goes back to the player when the player next walks. (The remake's own.)
    canvas.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      this.held = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dragged: false };
      canvas.setPointerCapture?.(ev.pointerId);
    });
    canvas.addEventListener('pointermove', (ev) => {
      const press = this.held;
      if (!press || press.id !== ev.pointerId) return;
      if (!press.dragged && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) < DRAG_PIXELS) return;
      const from = this.ground(...canvasPoint(this.canvas, press.x, press.y));
      const to = this.ground(...canvasPoint(this.canvas, ev.clientX, ev.clientY));
      press.dragged = true;
      press.x = ev.clientX;
      press.y = ev.clientY;
      if (from && to) this.lookBy(from[0] - to[0], from[2] - to[2]);
    });
    const release = (ev) => {
      const press = this.held;
      if (!press || press.id !== ev.pointerId) return;
      this.held = null;
      if (!press.dragged && ev.type === 'pointerup') this.clickClient(ev.clientX, ev.clientY);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    this.guide = new GuideView(ui, this.done);
    this.listenToKeys();
    window.addEventListener('resize', () => this.layout());
    this.layout();
    canvas.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      this.zoom = Math.min(3, Math.max(0.8, this.zoom * (ev.deltaY > 0 ? 0.9 : 1.1)));
    }, { passive: false });
  }

  /** The keys and the stick that walk the player (the original's JoyPad, Ly6/v;). */
  listenToKeys() {
    const WAY = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
    const down = new Set();
    this.stick = [0, 0]; // to the right and up the screen
    const keys = () => {
      const sum = [0, 0];
      for (const k of down) for (let i = 0; i < 2; i++) sum[i] += WAY[k][i];
      this.stick = sum;
    };
    window.addEventListener('keydown', (ev) => {
      if (!WAY[ev.code] || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      ev.preventDefault();
      down.add(ev.code);
      keys();
    });
    window.addEventListener('keyup', (ev) => down.delete(ev.code) && keys());
    window.addEventListener('blur', () => {
      down.clear();
      keys();
    });
    const pad = this.hud.root.querySelector('.stick');
    const move = (ev) => {
      const r = pad.getBoundingClientRect();
      const dx = (ev.clientX - r.left) / r.width - 0.5;
      const dy = (ev.clientY - r.top) / r.height - 0.5;
      const k = Math.min(1, 0.5 / (Math.hypot(dx, dy) || 1));
      pad.firstElementChild.style.transform = `translate(${dx * k * 100}px, ${dy * k * 100}px)`;
      this.stick = Math.hypot(dx, dy) > 0.08 ? [dx, -dy] : [0, 0];
    };
    let finger = null;
    pad?.addEventListener('pointerdown', (ev) => {
      finger = ev.pointerId;
      pad.setPointerCapture?.(finger);
      move(ev);
    });
    pad?.addEventListener('pointermove', (ev) => ev.pointerId === finger && move(ev));
    for (const type of ['pointerup', 'pointercancel']) {
      pad?.addEventListener(type, (ev) => {
        if (ev.pointerId !== finger) return;
        finger = null;
        pad.firstElementChild.style.transform = '';
        this.stick = [0, 0];
      });
    }
  }

  /** Every frame: the player walks the way the keys or the stick push, as the camera sees it. */
  steer() {
    const p = this.player;
    if (!p) return;
    const [x, y] = this.stick;
    if (x === 0 && y === 0) {
      if (p.steer) command(p, { type: 'steer', x: 0, y: 0 });
      return;
    }
    const { f, r } = this.basis();
    const l = Math.hypot(f[0], f[2]) || 1;
    command(p, { type: 'steer', x: r[0] * x + (f[0] / l) * y, y: r[2] * x + (f[2] / l) * y });
  }

  /** Moves the look by (dx, dz) cells from where the player is; never further than LOOK_REACH cells from the player. */
  lookBy(dx, dz) {
    const x = this.look[0] + dx;
    const z = this.look[1] + dz;
    const far = Math.hypot(x, z);
    const k = far > LOOK_REACH ? LOOK_REACH / far : 1;
    this.look = [x * k, z * k];
    this.lookHeld = true;
  }

  /** Puts the HUD over the canvas and scales it with it: the HUD is laid out in the canvas's own pixels. */
  layout() {
    fitOver(this.canvas, this.hud.root);
  }

  get sim() {
    return this.live.sim;
  }

  get player() {
    return this.sim.player;
  }

  reset() {
    this.cool = 0;
    this.slots.reset();
    this.taps.reset();
    this.panel = null;
    this.pending = null;
    this.toasts = [];
    this.queue = [];
    this.seen = -1;
    this.cam = null;
    this.script = [];
    this.aimId = -1;
    this.objectivesOf = null;
    this.done.clear();
    this.pointer = null;
    this.pointerAt = -1;
    this.markers?.reset();
    this.guide.reset();
  }

  toast(text, seconds = 2.2) {
    this.toasts.push({ text, until: this.sim.time + seconds });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  /** Runs a command; says why when the simulation refuses it. */
  run(message) {
    if (message.type === 'attack' || message.type === 'modify') this.aimId = message.entityId;
    const result = command(this.player, message);
    if (!result.ok) this.toast(REFUSED[result.reason] ?? '现在做不了');
    return result;
  }

  // ───────────────────────────── where a tap lands ─────────────────────────────

  /** The camera's axes (src/pointer.js). */
  basis() {
    return basisOf(this.view);
  }

  /** A point of the world in the canvas's pixels. */
  project(p) {
    return projectTo(this.view, this.canvas, p);
  }

  /** The point on the ground under a pixel of the canvas. */
  ground(cx, cy) {
    return groundUnder(this.view, this.canvas, this.world, cx, cy);
  }

  /**
   * What a tap takes. EntityPicker.b (Lr6/b;) with Entity.O (Lp6/a;): of what its record calls selectable and is
   * alive — or can be saved (a krafteer who is down) — the nearest within one cell of the tapped point of the
   * ground. The original taps flat sprites; here things stand up in 3D, and a tap on the head of a figure meets
   * the ground behind it: when the point of the ground takes nothing, the body under the pixel is taken
   * (src/pointer.js — the remake's own addition).
   */
  pick(cx, cy, ground = this.ground(cx, cy)) {
    const near = this.player ? this.sim.near(this.player.x, this.player.y, 40) : this.sim.entities;
    const shown = near.filter((e) => tappable(this.player, e));
    const nearest = ground ? this.pickNear(ground[0], ground[2], shown) : null;
    return nearest ?? pickBody(this.view, this.canvas, this.world, shown, cx, cy, {
      heightOf: (e) => this.live.bodyHeight(e) * 2, // bodyHeight is the middle of the body
      radiusOf: (e) => (this.live.isFigure(e) ? FIGURE_RADIUS : THING_RADIUS),
    });
  }

  /** EntityPicker.b: the nearest thing a tap may take within PICK_REACH of a point of the ground. */
  pickNear(x, z, among = null) {
    return nearestTo(among ?? this.sim.near(x - 0.5, z - 0.5, PICK_REACH + 1).filter((e) => tappable(this.player, e)), x, z);
  }

  /** What is selected, while it can still be acted on. */
  selected() {
    return this.taps.selected();
  }

  /** PlayerAction.x for an entity, with the craft window that is open. */
  actionsOf(e) {
    return actionsFor(this.player, e, { crafting: this.panel?.kind === 'recipes' ? this.panel.stationId : -1 });
  }

  /** ActionsPanel (Ly6/b;): what can be done to the selected thing — not while something is being dragged. */
  actions() {
    const e = this.selected();
    if (!e || this.pending?.kind === 'drag') return null;
    return { entity: e, items: this.actionsOf(e) };
  }

  // ───────────────────────────── taps ─────────────────────────────

  /** A tap at a pixel of the page. */
  clickClient(clientX, clientY) {
    this.tap(...canvasPoint(this.canvas, clientX, clientY));
  }

  /** A tap at a pixel of the canvas: a pending drag, drop or use takes it; else it selects and acts (src/taps.js). */
  tap(cx, cy) {
    const p = this.player;
    if (!p?.valid()) return;
    this.queue.length = 0;
    const ground = this.ground(cx, cy);
    if (!ground) return;
    this.markers?.tap(ground[0], ground[2], this.sim.time);
    const cellX = Math.floor(ground[0]);
    const cellY = Math.floor(ground[2]);
    if (this.pending) {
      const pending = this.pending;
      this.pending = null;
      if (pending.kind === 'drag') this.run({ type: 'drag', entityId: pending.entityId, x: cellX, y: cellY });
      return;
    }
    // The remake's own, until the placing rules are read (#115): with the hand recipes open, a tap on bare ground
    // says where a product that cannot be carried goes.
    if (this.panel?.kind === 'recipes' && this.panel.stationId === p.id && !this.pick(cx, cy, ground)) {
      this.panel.x = cellX;
      this.panel.y = cellY;
      return;
    }
    this.taps.tap({ x: ground[0], y: ground[2], cx, cy });
  }

  /** A tap on the ground at a cell of the map (what the tools script). */
  clickCell(x, y) {
    const [cx, cy] = this.project([x + 0.5, groundAt(this.world, x + 0.5, y + 0.5), y + 0.5]);
    this.tap(cx, cy);
  }

  /** A tap on the body of whatever stands at (x, y): where the tools aim when several things share a cell. */
  clickBody(x, y) {
    let best = null;
    let bestD = 0.7;
    for (const e of this.sim.entities) {
      if (!e.active || e.removed || e.dna === null || e.parent >= 0) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (!best) return this.clickCell(Math.floor(x), Math.floor(y));
    const [cx, cy] = this.project([best.x + 0.5, groundAt(this.world, best.x + 0.5, best.y + 0.5) + this.live.bodyHeight(best), best.y + 0.5]);
    this.tap(cx, cy);
  }

  /** A button of the HUD was clicked. */
  onUi(d) {
    if (d.kind === 'sound') {
      this.speaker?.toggle(d.what);
      return;
    }
    if (d.kind === 'hold') this.speaker?.play('LongPress1'); // Sounds.k
    if (d.kind === 'menu') {
      this.toMenu?.();
      return;
    }
    const p = this.player;
    if (!p) return;
    switch (d.kind) {
      case 'action':
        this.choose(Number(d.index), d.id);
        break;
      case 'craft':
        this.craft(Number(d.product), Number(d.index), d.all === '1');
        break;
      case 'item': // a slot of the backpack
        this.slots.tap('bag', Number(d.slot));
        break;
      case 'take': // a slot of the container that is open
        this.slots.tap('view', Number(d.slot));
        break;
      case 'held': {
        const message = handTap(p);
        if (message) {
          this.panel = null;
          this.run(message);
        }
        break;
      }
      case 'hold':
        this.slots.hold(d.from, Number(d.slot));
        break;
      case 'drag':
        this.drag(d);
        break;
      case 'close':
        this.panel = null;
        if (p.viewing >= 0) this.run({ type: 'view', containerId: -1 });
        break;
      case 'hand':
        this.panel = { kind: 'recipes', stationId: p.id, x: p.cellX, y: p.cellY };
        break;
      case 'guide':
        this.guide.toggle();
        break;
      case 'wave': // WaveButton$a.l
        if (this.sim.canCallWave()) this.sim.startWaveNow();
        break;
      case 'respawn':
        this.pending = null;
        this.queue.length = 0;
        this.run({ type: 'respawn' });
        break;
      case 'restart':
        this.restart();
        break;
      default:
        break;
    }
  }

  /** The entity whose slots those are: the player ('bag', 'hand') or the container that is open ('view'). */
  holder(where) {
    return where === 'view' ? this.viewed() : (this.player ?? null);
  }

  /** The container whose window is open (Hud.S): what the player looks into, when it is not the player. */
  viewed() {
    const p = this.player;
    const e = p && p.viewing >= 0 && p.viewing !== p.id ? this.sim.entity(p.viewing) : null;
    return e?.container ? e : null;
  }

  /** May a drag of that slot start? (the HUD asks before it lifts the tile) */
  canDrag(from, slot) {
    if (!this.player?.valid()) return false;
    if (from === 'hand') return !!this.player.container.first(SLOT.hand); // EquippedItemButton$a.e: whenever it holds something
    return this.slots.canDrag(from, Number(slot));
  }

  /**
   * A tile was dragged and let go (src/slots.js, dragTo): onto a slot, onto the hand, or out into the world —
   * there it lands on the ground under a point a little above the finger (DropPanel.h).
   */
  drag(d) {
    const p = this.player;
    if (!p?.valid()) return;
    const holder = this.holder(d.from);
    if (!holder) return;
    const slot = d.from === 'hand' ? SLOT.hand : Number(d.slot);
    const from = { holder, slot, count: d.from === 'hand' ? 1 : this.slots.dragCount(d.from, slot) };
    let to = null;
    if (d.to === 'world') {
      const ground = this.ground(...canvasPoint(this.canvas, Number(d.clientX), Number(d.clientY) - DROP_ABOVE));
      if (ground) to = { kind: 'world', x: ground[0], y: ground[2] };
    } else if (d.to === 'hand') to = { kind: 'hand' };
    else if (d.to === 'bag' || d.to === 'view') to = { kind: 'slot', holder: this.holder(d.to), slot: Number(d.toSlot) };
    const message = dragTo(p, from, to);
    if (message) this.run(message);
  }

  /**
   * A button of the row of actions was pressed: the action at that place, if it is still the one the button
   * showed. ActionButton$a.l: a press within a second of the one before is refused (the original plays a sound).
   */
  choose(index, id) {
    const actions = this.actions();
    const action = actions?.items[index];
    if (!action || action.id !== id) return;
    if (this.cool > 0) return;
    this.cool = ACTION_WAIT;
    this.act(action, actions.entity);
  }

  /** Does one action of PlayerAction.x on an entity: one message of the original's (messageFor), or a state of the page. */
  act(action, e, point = this.taps.point) {
    const p = this.player;
    // (an action gets a point: the tap's for a double tap, the last tap's — Ld6/a;->z — for a button)
    const message = messageFor(action, e, point);
    if (message && action.id === 'extract') this.cool = e.dna.rate; // ExtractAction.k: the wait is the tool's rate, a double tap's too
    if (message) {
      if (action.id === 'view') this.panel = null;
      this.run(message);
    } else if (action.id === 'craft') {
      // CraftAction.k: the window opens, and the player walks to the station
      this.panel = { kind: 'recipes', stationId: e.id, x: e.cellX, y: e.cellY };
      if (e.id !== p.id) command(p, { type: 'move', x: e.cellX, y: e.cellY });
    } else if (action.id === 'drag') this.pending = { kind: 'drag', entityId: e.id }; // DragAction.k: the next tap says where to
    else if (action.id === 'recipe') this.toast('材料不够');
    else if (action.todo) this.toast('这个动作还没有复刻');
  }

  /** A recipe's button was pressed: make one, or as many as the backpack allows. */
  craft(productId, index, all) {
    const p = this.player;
    const panel = this.panel;
    if (panel?.kind !== 'recipes') return;
    const station = this.sim.entity(panel.stationId);
    const product = this.sim.registry.byDnaId.get(productId);
    if (!station?.valid() || !product) return;
    const recipe = recipesFor(p, station).find((r) => r.product.dnaId === productId && r.index === index);
    const count = all && recipe ? Math.max(1, recipe.craftable) : 1;
    this.run({ type: 'craft', stationId: station.id, productId, recipeIndex: index, count, pick: (product.actions & ACTION.pick) !== 0, x: panel.x, y: panel.y });
  }

  // ───────────────────────────── per frame ─────────────────────────────

  /** What the simulation told the player since the last frame. */
  listen() {
    this.followObjectives();
    for (const ev of this.sim.events) {
      if (ev.seq <= this.seen) continue;
      this.seen = ev.seq;
      if (ev.type === 'objective') {
        this.objectives.event(this.player ?? null, ev.a, ev.b);
        // in the backpack a torch gives no light (GameScene.N): say what to do with it
        if (ev.a === ON.Pick && this.sim.registry.byDnaId.get(ev.b)?.record.light) this.toast('收进背包了：点背包里的它，拿到手上才会亮', 5);
        continue;
      }
      if (ev.a !== this.player?.id && ev.type !== 'battleEnd') continue;
      if (ev.type === 'inventoryFull') this.toast('背包满了');
      else if (ev.type === 'noAmmo') this.toast('没有箭了');
      else if (ev.type === 'toolBroken') this.toast('工具用坏了');
      else if (ev.type === 'toolFull') this.toast('装满了');
      else if (ev.type === 'extractFailed') this.toast('什么也没采到');
      else if (ev.type === 'extract') {
        const got = this.sim.entity(ev.b);
        if (got?.dna) this.toast(`采到了${labelOf(got.dna)}`);
      }
      else if (ev.type === 'denied') this.toast('现在做不了');
    }
  }

  /**
   * The objectives of the simulation that is running. What is complete is saved with the game; a new game starts
   * the chain again (the original keeps it per map and forgets it with the map's saved world: C.d, GameManager.a).
   */
  followObjectives() {
    const sim = this.sim;
    if (this.objectivesOf !== sim) {
      this.objectivesOf = sim;
      this.objectives = new Objectives(sim.map.objectives ?? [], sim.registry, {
        get: (id) => this.done.has(id),
        set: (id, complete) => (complete ? this.done.add(id) : this.done.delete(id)),
        remove: (id) => this.done.delete(id),
      });
      this.pointerAt = -1;
    }
    this.objectives.setWave(sim.state.waveActive);
  }

  /** Highlight.g1: once a second, what the current objective points at — the nearest such thing, or a button. */
  aimPointer() {
    const sim = this.sim;
    if (sim.time - this.pointerAt < 1 && sim.time >= this.pointerAt) return;
    this.pointerAt = sim.time;
    const p = this.player;
    const o = this.objectives?.enabled && p?.valid() ? this.objectives.current : null;
    this.pointer = highlightOf(o, (dnas) => {
      let best = null;
      let bestD = Infinity;
      for (const e of sim.entities) {
        if (!e.valid() || e.inContainer || e === p || !dnas.includes(e.dna)) continue;
        const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
        if (d < bestD) [best, bestD] = [e, d];
      }
      return best;
    });
  }

  /** Where on the canvas a thing is: the middle of its foot, and of its top. */
  onScreen(e) {
    const at = this.live.spot?.(e) ?? e;
    const x = at.x + 0.5;
    const z = at.y + 0.5;
    const y = groundAt(this.world, x, z);
    return { foot: this.project([x, y, z]), top: this.project([x, y + Math.max(0.5, this.live.bodyHeight(e) * 2.2), z]) };
  }

  /** The card of what is selected stands over it, as long as it is in the picture, and else at the picture's edge. */
  placeCard() {
    const part = this.hud.root.querySelector('[data-part="actions"]');
    const card = part?.firstElementChild;
    if (!card) return;
    const e = this.selected();
    if (!e) return;
    const held = e.parent >= 0 && this.taps.pickPoint; // the hand's tool, on the ground that was tapped
    const { top, foot } = held ? { top: this.project([held.x, groundAt(this.world, held.x, held.y), held.y]), foot: null } : this.onScreen(e);
    const w = card.offsetWidth / 2 + 8;
    const h = card.offsetHeight;
    const x = Math.min(this.canvas.width - w, Math.max(w, top[0]));
    let y = top[1] - 14;
    if (y - h < 60 && foot) y = foot[1] + h + 26; // no room over it: under it
    y = Math.min(this.canvas.height - 140, Math.max(60 + h, y));
    part.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    const bar = card.querySelector('.life i');
    if (bar) bar.style.width = `${Math.max(0, Math.min(100, (e.health / e.dna.maxHealth) * 100)).toFixed(1)}%`;
  }

  /** What the player is busy with on that thing: on the way to it ('walk'), at it ('work'), or not (null). */
  busyWith(e) {
    const p = this.player;
    const on = p?.task && (p.task.target?.id === e.id || p.reach?.target?.id === e.id);
    return on ? (p.reach && !p.reach.inReach() ? 'walk' : 'work') : null;
  }

  /** Follows the player with the camera and brings the HUD up to date. */
  frame() {
    const now = this.live.clock ?? this.sim.time;
    const dt = Math.max(0, now - this.lastTime);
    this.lastTime = now;
    this.listen();
    this.aimPointer();
    this.steer();
    if (this.player?.valid()) this.taps.tick();
    this.slots.tick();
    if (this.cool > 0) this.cool -= dt; // GameScreen.d 0x0045
    if (this.queue.length > 0 && this.player?.valid() && this.player.task === null) this.run(this.queue.shift());
    const subject = this.live.subject();
    if (subject) {
      if (!this.cam) this.cam = subject.slice();
      const k = Math.min(1, dt * 6);
      for (let i = 0; i < 3; i++) this.cam[i] += (subject[i] - this.cam[i]) * k;
      // a drag's look holds while the player stands; once the player walks, the camera comes back to the player
      if (this.lookHeld && !this.held && (this.player?.hasPath() || this.player?.steer)) this.lookHeld = false;
      if (!this.lookHeld && !this.held) {
        const back = Math.max(0, 1 - dt * 4);
        this.look = [this.look[0] * back, this.look[1] * back];
      }
      this.view.setView([this.cam[0] + this.look[0] + this.live.shakeX, this.cam[1] + 0.45, this.cam[2] + this.look[1] + this.live.shakeZ], this.zoom);
    }
    if (this.markers) {
      // brackets round what is selected; the mark and arrow on what the player is attacking, until that is over
      const selected = this.selected();
      const aimed = this.aimId >= 0 && this.player?.task !== null ? this.sim.entity(this.aimId) : null;
      if (this.aimId >= 0 && (this.player?.task === null || !aimed?.valid())) this.aimId = -1;
      this.markers.show(selected, aimed, this.guide.step?.entity ?? (this.guide.off ? null : this.pointer?.entity) ?? null);
      this.markers.update(this.sim);
    }
    this.hud.render(this);
    this.placeCard();
    const way = this.guide.update(this, labelOf);
    this.markers?.trail(way);
    const map = this.hud.root.querySelector('[data-part="map"] canvas');
    if (map && this.player) this.map.paint(map, this.sim, this.player);
  }

  // ───────────────────────────── scripted play (the tools) ─────────────────────────────

  /**
   * Steps to run at given seconds of simulation time, for a clip or a check:
   *   { t, click: [x, y] }  a tap on that cell · { t, body: [x, y] }  a tap on the body of what stands at (x, y)
   *   { t, press: { kind, … } }  a click on the HUD button with those data-*
   *   { t, give: [id, n] }  n items of a record into the backpack · { t, cmd: { type, … } }  a command, straight to the simulation
   * (tools/play-scenario.mjs writes such a script by playing it in Node.)
   */
  setScript(list) {
    this.script = list.map((s) => ({ ...s })).sort((a, b) => a.t - b.t);
    this.scriptT0 = this.sim.time;
    this.scripted = true;
    this.now = () => this.sim.time * 1000; // scripted taps are timed by the simulation, so a run repeats exactly
  }

  /** Runs the scripted steps that are due. */
  runDue() {
    if (this.scripted && this.player?.valid()) this.taps.tick(); // a tap that waits settles at the step it is due, not at the next frame
    if (this.scripted) this.slots.tick(); // …and so do the taps on a slot
    while (this.script.length > 0 && this.sim.time - this.scriptT0 >= this.script[0].t - 1e-9) {
      const step = this.script.shift();
      if (step.click) this.clickCell(step.click[0], step.click[1]);
      else if (step.body) this.clickBody(step.body[0], step.body[1]);
      else if (step.press) this.press(step.press);
      else if (step.give) {
        const dna = this.sim.registry.get(step.give[0]);
        for (let i = 0; i < step.give[1]; i++) this.sim.give(this.player, this.sim.spawn(dna, this.player.x, this.player.y));
      } else if (step.cmd) this.run(step.cmd);
    }
  }

  /** Clicks the HUD button whose data-* are `data`. False when there is no such button. */
  press(data) {
    this.hud.render(this); // the button is there when the step is due, whatever the frames between two steps
    const el = [...this.hud.root.querySelectorAll('[data-kind]')].find((n) => Object.entries(data).every(([k, v]) => n.dataset[k] === String(v)));
    if (!el || el.disabled) return false;
    el.click();
    return true;
  }
}
