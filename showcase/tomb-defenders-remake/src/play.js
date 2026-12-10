// Playing: the pointer, the camera that follows the player, and what the HUD's buttons mean.
//
// A tap on the ground walks there; a tap on something opens what can be done to it (src/sim/player.js lists
// the actions, from the record's own `actions`); a tap on a backpack tile opens what can be done with the item.
// Every choice is one command to the simulation, which runs the original's task for it.
import { ACTION } from './sim/dna.js';
import { actionsFor, command, recipesFor, tappable } from './sim/player.js';
import { Hud, labelOf } from './hud.js';
import { basisOf, canvasPoint, fitOver, groundUnder, pickBody, projectTo } from './pointer.js';
import { groundAt } from './show.js';
import { Objectives, highlightOf } from './sim/objectives.js';

/** How thick a body is to a tap, in tiles from its middle: a figure is slim, a thing fills most of its cell. */
const DRAG_PIXELS = 8; // a press that moves further than this is a drag, not a tap
const LOOK_REACH = 14; // how far from the player a drag can look, in cells (what is drawn reaches 28)
export const FIGURE_RADIUS = 0.3;
export const THING_RADIUS = 0.42;
const REFUSED = { dead: '你倒下了：等人来治疗，或者点「重生」', gone: '它已经不在了', refused: '现在做不了', unknown: '现在做不了' };

export class Play {
  constructor({ canvas, ui, view, world, live, restart, toMenu = null, markers = null }) {
    this.toMenu = toMenu; // leaves the battle for the main menu
    this.canvas = canvas;
    this.markers = markers; // the ripple of a tap, the brackets round what is selected, the mark on what is attacked (src/markers.js)
    this.aimId = -1; // what the player was last told to attack
    this.view = view;
    this.world = world;
    this.live = live;
    this.restart = restart;
    this.hud = new Hud(ui, (data) => this.onUi(data));
    this.menu = null; // { kind: 'entity', x, y, title, items, entityId } | { kind: 'item', x, y, title, itemId }
    this.panel = null; // { kind: 'recipes', stationId, x, y }
    this.pending = null; // waiting for a tap: { kind: 'drag', entityId } | { kind: 'apply', itemId } | { kind: 'drop', slot, count }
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
    window.addEventListener('resize', () => this.layout());
    this.layout();
    canvas.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      this.zoom = Math.min(3, Math.max(0.8, this.zoom * (ev.deltaY > 0 ? 0.9 : 1.1)));
    }, { passive: false });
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
    this.menu = null;
    this.panel = null;
    this.pending = null;
    this.toasts = [];
    this.queue = [];
    this.seen = -1;
    this.cam = null;
    this.script = [];
    this.aimId = -1;
    this.objectivesOf = null;
    this.pointer = null;
    this.pointerAt = -1;
    this.markers?.reset();
  }

  toast(text) {
    this.toasts.push({ text, until: this.sim.time + 2.2 });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  /** Runs a command; says why when the simulation refuses it. */
  run(message) {
    if (message.type === 'attack') this.aimId = message.entityId;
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

  /** What a tap at a pixel hits: the entity whose body is under the pixel (src/pointer.js), or nothing. */
  pick(cx, cy) {
    // EntityPicker.b (Lr6/b;) and Entity.O (Lp6/a;): a tap takes only what its record calls selectable, and of that
    // only what is alive — or what can be saved (a krafteer who is down). Blood, bodies and the like are not taken.
    const near = this.player ? this.sim.near(this.player.x, this.player.y, 40) : this.sim.entities;
    const shown = near.filter((e) => tappable(this.player, e));
    return pickBody(this.view, this.canvas, this.world, shown, cx, cy, {
      heightOf: (e) => this.live.bodyHeight(e) * 2, // bodyHeight is the middle of the body
      radiusOf: (e) => (this.live.isFigure(e) ? FIGURE_RADIUS : THING_RADIUS),
    });
  }

  // ───────────────────────────── taps ─────────────────────────────

  /** A tap at a pixel of the page. */
  clickClient(clientX, clientY) {
    this.tap(...canvasPoint(this.canvas, clientX, clientY));
  }

  /** A tap at a pixel of the canvas. */
  tap(cx, cy) {
    const p = this.player;
    if (!p?.valid()) return;
    this.queue.length = 0;
    const ground = this.ground(cx, cy);
    if (!ground) return;
    this.markers?.tap(ground[0], ground[2], this.sim.time);
    const cellX = Math.floor(ground[0]);
    const cellY = Math.floor(ground[2]);
    const hit = this.pick(cx, cy);
    if (this.pending) {
      const pending = this.pending;
      this.pending = null;
      if (pending.kind === 'drag') this.run({ type: 'drag', entityId: pending.entityId, x: cellX, y: cellY });
      else if (pending.kind === 'drop') this.run({ type: 'drop', slot: pending.slot, count: pending.count, x: cellX, y: cellY });
      else if (pending.kind === 'apply') {
        if (hit) this.run({ type: 'apply', itemId: pending.itemId, entityId: hit.id });
        else this.toast('点一个目标');
      }
      return;
    }
    this.menu = null;
    if (!hit) {
      // with the hand recipes open, a tap on the ground says where a product that cannot be carried goes
      if (this.panel?.kind === 'recipes' && this.panel.stationId === p.id) {
        this.panel.x = cellX;
        this.panel.y = cellY;
        return;
      }
      this.panel = null;
      this.run({ type: 'move', x: cellX, y: cellY });
      return;
    }
    this.panel = null;
    const items = actionsFor(p, hit);
    if (items.length === 0) {
      this.toast('对它做不了什么');
      return;
    }
    const [px, py] = this.project([hit.x + 0.5, groundAt(this.world, hit.x + 0.5, hit.y + 0.5) + 1, hit.y + 0.5]);
    this.menu = { kind: 'entity', x: Math.min(this.canvas.width - 150, px), y: Math.max(8, py - 20), title: labelOf(hit.dna), items, entityId: hit.id };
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
    if (d.kind === 'menu') {
      this.toMenu?.();
      return;
    }
    const p = this.player;
    if (!p) return;
    switch (d.kind) {
      case 'action':
        this.choose(d.id);
        break;
      case 'craft':
        this.craft(Number(d.product), Number(d.index), d.all === '1');
        break;
      case 'item': {
        const item = p.container.first(Number(d.slot));
        if (!item) break;
        this.menu = { kind: 'item', x: this.canvas.width / 2 - 90, y: this.canvas.height - 250, title: labelOf(item.dna), itemId: item.id };
        break;
      }
      case 'itemAction':
        this.itemAction(d.action, Number(d.item));
        break;
      case 'take': {
        // Everything in the slot goes into the backpack, in as many transfers as the original's rule takes:
        // an empty slot takes one entity, a stack takes what it has room for.
        const viewed = this.sim.entity(p.viewing);
        const list = viewed?.container.list(Number(d.slot)) ?? [];
        this.queue.length = 0;
        let left = list.length;
        while (left > 0) {
          const slot = p.container.find(list[0].dna);
          if (slot === -128) break;
          const n = Math.min(left, p.container.room(slot));
          this.queue.push({ type: 'transfer', sourceId: viewed.id, slot: Number(d.slot), count: n, targetId: p.id });
          left -= n;
        }
        if (left > 0) this.toast('背包满了');
        break;
      }
      case 'close':
        this.panel = null;
        if (p.viewing >= 0) this.run({ type: 'view', containerId: -1 });
        break;
      case 'hand':
        this.panel = { kind: 'recipes', stationId: p.id, x: p.cellX, y: p.cellY };
        this.menu = null;
        break;
      case 'respawn':
        this.menu = null;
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

  /** An action of an entity's menu was chosen. */
  choose(id) {
    const menu = this.menu;
    this.menu = null;
    const e = menu?.kind === 'entity' ? this.sim.entity(menu.entityId) : null;
    if (!e?.valid()) return;
    if (id === 'craft') this.panel = { kind: 'recipes', stationId: e.id, x: e.cellX, y: e.cellY };
    else if (id === 'view' && e.id === this.player.id) this.toast('背包在下方');
    else if (id === 'view') {
      this.panel = null;
      this.run({ type: 'view', containerId: e.id });
    }
    else if (id === 'drag') this.pending = { kind: 'drag', entityId: e.id };
    else this.run({ type: id, entityId: e.id });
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

  itemAction(action, itemId) {
    const item = this.sim.entity(itemId);
    this.menu = null;
    if (!item || item.parent !== this.player.id) return;
    if (action === 'apply') this.pending = { kind: 'apply', itemId };
    else if (action === 'drop') this.pending = { kind: 'drop', slot: item.slot, count: 1 };
    else this.run({ type: action, itemId });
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
        continue;
      }
      if (ev.a !== this.player?.id && ev.type !== 'battleEnd') continue;
      if (ev.type === 'inventoryFull') this.toast('背包满了');
      else if (ev.type === 'noAmmo') this.toast('没有箭了');
      else if (ev.type === 'toolBroken') this.toast('工具用坏了');
      else if (ev.type === 'denied') this.toast('现在做不了');
    }
  }

  /**
   * The objectives of the simulation that is running. A battle has no saved game, so each one starts its chain
   * again (the original keeps what is complete per map, for the saved worlds of its story maps).
   */
  followObjectives() {
    const sim = this.sim;
    if (this.objectivesOf !== sim) {
      this.objectivesOf = sim;
      this.objectives = new Objectives(sim.map.objectives ?? [], sim.registry, null);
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

  /** Follows the player with the camera and brings the HUD up to date. */
  frame() {
    const dt = Math.max(0, this.sim.time - this.lastTime);
    this.lastTime = this.sim.time;
    this.listen();
    this.aimPointer();
    if (this.queue.length > 0 && this.player?.valid() && this.player.task === null) this.run(this.queue.shift());
    const subject = this.live.subject();
    if (subject) {
      if (!this.cam) this.cam = subject.slice();
      const k = Math.min(1, dt * 6);
      for (let i = 0; i < 3; i++) this.cam[i] += (subject[i] - this.cam[i]) * k;
      // a drag's look holds while the player stands; once the player walks, the camera comes back to the player
      if (this.lookHeld && !this.held && this.player?.hasPath()) this.lookHeld = false;
      if (!this.lookHeld && !this.held) {
        const back = Math.max(0, 1 - dt * 4);
        this.look = [this.look[0] * back, this.look[1] * back];
      }
      this.view.setView([this.cam[0] + this.look[0] + this.live.shakeX, this.cam[1] + 0.45, this.cam[2] + this.look[1] + this.live.shakeZ], this.zoom);
    }
    if (this.menu?.kind === 'entity' && !this.sim.entity(this.menu.entityId)?.valid()) this.menu = null;
    if (this.menu?.kind === 'item' && this.sim.entity(this.menu.itemId)?.parent !== this.player?.id) this.menu = null;
    if (this.markers) {
      // brackets round what the open menu is for; the mark and arrow on what the player is attacking, until that is over
      const selected = this.menu?.kind === 'entity' ? this.sim.entity(this.menu.entityId) : null;
      const aimed = this.aimId >= 0 && this.player?.task !== null ? this.sim.entity(this.aimId) : null;
      if (this.aimId >= 0 && (this.player?.task === null || !aimed?.valid())) this.aimId = -1;
      this.markers.show(selected, aimed, this.pointer?.entity ?? null);
      this.markers.update(this.sim);
    }
    this.hud.render(this);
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
  }

  /** Runs the scripted steps that are due. */
  runDue() {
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
