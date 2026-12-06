// A bot that plays the game by the rules: it only does what a player can do — click things in the world (through the
// game's own pointer handling, so the same hit-testing and refusals apply), click a pack slot to use or hold what is
// in it, and craft from the recipe list. It is never given anything through the debug API.
// It follows the objective chain step by step, gathers what a recipe needs, fights what comes at night, eats when
// hungry, and says where it got stuck when it cannot go on.
// Used by tools/playbot.mjs (headless, no rendering) for balance evaluation and soak runs.
import { RECIPES, ITEMS, MOBS } from '../src/data.js';
import { YIELD, need } from '../src/objectives.js';

const T = 40;
const FOOD = ['meat_cooked', 'corn_cooked', 'berries_cooked', 'berries', 'raw_meat', 'meat'];
const SOURCES = { ...YIELD, berries: ['berry_bush'] }; // what can be gathered where
const STATION = [null, 'workbench', 'forge']; // the place a recipe of each tier is made at (as in game.js)

export function playBot(g) {
  const p = g.player;
  const tmp = { x: 0, y: 0 };
  const log = []; // { step, t }: the game time at which each step was reached
  const state = { won: false, died: false, stuck: '', lastStep: -1, lastProgress: 0, orderAge: 0, lastOrder: null, notes: {} };
  const trace = []; // what it tried, for --trace
  const bad = new Map(); // nodes an order could not be carried out on: not tried again for a while
  const note = (msg) => { if (trace.length < 400) trace.push(`${Math.round(g.clock.simTimeMs / 100) / 10}s ${msg}`); };

  const click = (sx, sy) => g.onPointerDown({ x: sx * g.dpr, y: sy * g.dpr, button: 0, event: { pointerType: 'mouse' } });
  const screenOf = (x, y) => { g.cam25.worldToScreen(x, y, 0, tmp); return [tmp.x, tmp.y]; };
  // Click a thing in the world: a few points on its sprite are tried until the game's own pick returns that thing.
  const clickThing = (x, y, frame, isIt, lift = [0.4, 0.2, 0.6, 0.8]) => {
    const f = g.spriteSize(frame);
    if (!f) return false;
    const [sx, sy] = screenOf(x, y);
    for (const k of lift) {
      for (const dx of [0, -0.22, 0.22]) {
        const hit = g.pickAt(sx + f.w * dx, sy - f.h * k);
        if (hit && isIt(hit)) { click(sx + f.w * dx, sy - f.h * k); note(`click ${frame}`); return true; }
      }
    }
    return false;
  };
  const clickNode = (n) => (bad.get(n) ?? 0) > g.clock.simTimeMs / 1000 ? false : clickThing(n.x, n.y, g.nodeFrame(n), (h) => h.kind === 'node' && h.node === n);
  const clickStruct = (s) => clickThing(s.x, s.y, g.structFrame(s), (h) => h.kind === 'struct' && h.s === s);
  const clickItem = (it) => clickThing(it.x, it.y, ITEMS[it.id].icon, (h) => h.kind === 'item' && h.item === it);
  const clickMob = (s) => {
    const e = g.zworld.entityAt(s);
    const def = MOBS[g.zstat.kind[s]];
    return clickThing(g.zpos.x[s], g.zpos.y[s], `chars/${g.actorOf(def, g.zstat.mode[s])}/walk/d0/f0`, (h) => h.kind === 'mob' && h.entity === e, [0.5, 0.3, 0.7]);
  };
  const slotOf = (id) => p.inv.findIndex((s) => s && s.itemId === id);
  const ownsTool = (kind) => p.inv.some((s) => s && ITEMS[s.itemId].tool?.kind === kind);
  const hold = (slot) => { if (slot >= 0 && p.hand !== slot) g.useSlot(slot); };
  const holdWeapon = () => {
    if (p.hand >= 0 && ITEMS[p.inv[p.hand]?.itemId]?.tool?.kind === 'weapon') return;
    const i = p.inv.findIndex((s) => s && ITEMS[s.itemId].tool?.kind === 'weapon');
    if (i >= 0) hold(i);
  };
  const dist = (x, y) => Math.hypot(x - p.x, y - p.y);

  // The nearest node that gives `item` and can be worked with what the survivor owns.
  const source = (item) => {
    const types = SOURCES[item] ?? [];
    const nodes = [];
    let tool = null;
    for (const n of g.nodes) {
      if (n.gone || n.empty || n.def.decor || !types.includes(n.type)) continue;
      if (n.def.drops && n.def.drops[item] === undefined) continue;
      if ((bad.get(n) ?? 0) > g.clock.simTimeMs / 1000) continue;
      if (n.def.tool && !ownsTool(n.def.tool)) { tool = tool ?? n.def.tool; continue; }
      nodes.push(n);
    }
    nodes.sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y));
    return { nodes, tool };
  };
  // The tool of a kind the survivor would make: the first recipe whose item is such a tool.
  const toolItem = (kind) => RECIPES.find((r) => ITEMS[r.id].tool?.kind === kind)?.id ?? null;

  // Get `n` of `item` into the pack: craft it when the recipe can be paid for, else gather the first thing that is
  // missing. Returns true when the survivor is busy with it (or already has it).
  const ensure = (item, n) => {
    if (g.countItem(item) >= n) return true;
    const onGround = g.ground.find((it) => !it.gone && it.id === item && dist(it.x, it.y) < 400);
    if (onGround && clickItem(onGround)) return true;
    const r = RECIPES.find((x) => x.id === item);
    if (r) {
      if (!g.whyNotCraft(r)) { g.craft(r); note(`craft ${item}`); return true; }
      // Made at a bench or a forge: when it is too far away, walk up to it.
      const st = r.tech > 0 ? g.structures.find((s) => !s.dead && s.def.station === STATION[r.tech]) : null;
      if (st && dist(st.x, st.y) > 150 && walkTo(st)) return true;
      for (const [id, k] of Object.entries(r.cost)) if (g.countItem(id) < k) return ensure(id, k);
      if (!st && r.tech > 0) { state.stuck = `no place to make ${item}`; return false; }
      return false;
    }
    const { nodes, tool } = source(item);
    // The nearest ones first; a thing that cannot be clicked (another stands in front of it) is passed over, as a
    // player would look for one they can see.
    for (const n of nodes.slice(0, 10)) if (clickNode(n)) return true;
    note(`no workable source of ${item}${tool ? ` (needs a ${tool})` : ''}`);
    if (tool) { const t = toolItem(tool); return t ? ensure(t, 1) : (state.stuck = `no way to make a ${tool}`, false); }
    state.stuck = `no source of ${item}`;
    return false;
  };

  // Walk up beside a building: a click on the ground next to it.
  const walkTo = (s) => {
    const tx = Math.floor(s.x / T);
    const ty = Math.floor(s.y / T);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!g.world.tileOk(tx + dx, ty + dy, true)) continue;
      const [sx, sy] = screenOf((tx + dx + 0.5) * T, (ty + dy + 0.5) * T);
      if (g.pickAt(sx, sy)) continue;
      click(sx, sy);
      note(`walk to the ${s.id}`);
      return true;
    }
    return false;
  };

  // Put the thing in pack slot `slot` on a free tile by the survivor.
  const place = (item) => {
    const slot = slotOf(item);
    if (slot < 0) return false;
    const px = Math.floor(p.x / T);
    const py = Math.floor(p.y / T);
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) {
      if (g.whyNot(item, px + dx, py + dy)) continue;
      if (g.placing !== item) g.useSlot(slot);
      const [sx, sy] = screenOf((px + dx + 0.5) * T, (py + dy + 0.5) * T);
      click(sx, sy);
      return true;
    }
    return false;
  };

  // Anything that is hunting the survivor, and at night the dead wherever they are headed.
  const nearestUndead = (range) => {
    let best = -1;
    let bd = range;
    for (let s = 0; s < g.zworld.count; s++) {
      const mode = g.zstat.mode[s];
      if (mode >= 4 || !(mode === 0 || (MOBS[g.zstat.kind[s]].undead && g.phase === 'night'))) continue;
      const d = dist(g.zpos.x[s], g.zpos.y[s]);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };
  const nearestAnimal = () => {
    let best = -1;
    let bd = Infinity;
    for (let s = 0; s < g.zworld.count; s++) {
      const def = MOBS[g.zstat.kind[s]];
      if (def.undead || def.ally || g.zstat.mode[s] >= 4) continue;
      const d = dist(g.zpos.x[s], g.zpos.y[s]);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };
  const fire = () => g.structures.find((s) => !s.dead && s.def.fire && s.fuel > 0) ?? g.structures.find((s) => !s.dead && s.def.fire) ?? null;

  // What the current step asks for.
  const act = (o) => {
    const n = need(o);
    if (o.kind === 'have') return ensure(o.item, n);
    if (o.kind === 'craft') return g.countItem(o.item) >= n ? true : ensure(o.item, n);
    if (o.kind === 'build') return g.countItem(o.item) > 0 ? place(o.item) : ensure(o.item, 1);
    if (o.kind === 'eat') return g.countItem(o.item) > 0 ? (g.useSlot(slotOf(o.item)), true) : ensure(o.item, 1);
    if (o.kind === 'cook') {
      const raw = p.inv.find((s) => s && ITEMS[s.itemId].cook === o.item);
      const f = fire();
      if (raw && f) return clickStruct(f);
      if (!f) return g.countItem('campfire') > 0 ? place('campfire') : ensure('campfire', 1);
      return ensure(ITEMS[raw?.itemId]?.cook ? Object.keys(ITEMS).find((id) => ITEMS[id].cook === o.item) : 'raw_meat', 1);
    }
    if (o.kind === 'kill') {
      if (o.mob !== 'animal') { state.stuck = `cannot hunt ${o.mob} yet`; return false; }
      holdWeapon();
      const s = nearestAnimal();
      return s >= 0 ? clickMob(s) : (state.stuck = 'no animal in reach', false);
    }
    if (o.kind === 'wave') {
      // Nothing to do but get through the nights: by day, keep a weapon and some food in the pack.
      if (!ownsTool('weapon')) return ensure('spear', 1);
      if (g.countItem('berries') + g.countItem('meat_cooked') < 6) {
        const bush = g.nodes.filter((n) => !n.gone && !n.empty && n.def.drops?.berries).sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y))[0];
        if (bush) return clickNode(bush);
      }
      return true;
    }
    if (o.kind === 'plant') {
      const plot = g.structures.find((s) => !s.dead && s.def.farm && !s.crop);
      if (!g.countItem('corn_seeds')) { state.stuck = 'no seeds'; return false; }
      return plot ? clickStruct(plot) : (state.stuck = 'no empty plot', false);
    }
    if (o.kind === 'shoot') {
      hold(slotOf('bow'));
      const s = nearestUndead(400) >= 0 ? nearestUndead(400) : nearestAnimal();
      return s >= 0 ? clickMob(s) : (state.stuck = 'nothing to shoot', false);
    }
    if (o.kind === 'upgrade') {
      const kit = RECIPES.find((r) => ITEMS[r.id].upgrade === 'tower_arrow')?.id ?? 'up_tower_arrow';
      const tower = g.structures.find((s) => !s.dead && s.id === 'tower_arrow' && (s.level ?? 1) < 2);
      if (g.countItem(kit) > 0 && tower) return clickStruct(tower);
      return tower ? ensure(kit, 1) : (state.stuck = 'no tower to upgrade', false);
    }
    if (o.kind === 'tame' || o.kind === 'recruit') {
      const food = (o.kind === 'tame' ? ['raw_meat', 'meat'] : ['meat_cooked', 'corn_cooked', 'berries_cooked']).find((id) => g.countItem(id) > 0);
      let best = -1;
      let bd = Infinity;
      for (let s = 0; s < g.zworld.count; s++) {
        const mode = g.zstat.mode[s];
        if (o.kind === 'tame' ? (mode !== 1 && mode !== 2) || !MOBS[g.zstat.kind[s]].tame : mode !== 6) continue;
        const d = dist(g.zpos.x[s], g.zpos.y[s]);
        if (d < bd) { bd = d; best = s; }
      }
      if (best >= 0 && food) return clickMob(best);
      if (best < 0) { state.stuck = `no one to ${o.kind}`; return false; }
      return ensure(o.kind === 'tame' ? 'raw_meat' : 'meat_cooked', 1);
    }
    if (o.kind === 'fish') {
      state.stuck = 'does not fish yet';
      return false;
    }
    state.stuck = `unsupported step ${o.id}`;
    return false;
  };

  let tick = 0;
  const think = () => {
    const now = g.clock.simTimeMs / 1000;
    if (g.mode === 'won') { state.won = true; return false; }
    if (g.mode === 'over') { state.died = true; return false; }
    if (g.modal) { g.modalAction(); return true; } // Enter on the dialog: wake up at the shelter
    if (g.mode !== 'play') return true;
    if (g.obj.i !== state.lastStep) { state.lastStep = g.obj.i; log.push({ step: g.obj.i, id: g.objectives[g.obj.i]?.id ?? 'end', t: Math.round(now) }); }
    if (g.obj.i !== state.lastStep || g.obj.n !== state.lastN) { state.lastStep = g.obj.i; state.lastN = g.obj.n; state.lastProgress = now; }
    if (now - state.lastProgress > (g.objectives[g.obj.i]?.kind === 'wave' ? 420 : 150)) { state.stuck = `no progress at ${g.objectives[g.obj.i]?.id}`; return false; }
    // An order that has not been carried out for a long time is dropped, as a player would click elsewhere.
    if (p.order) {
      state.orderAge = p.order === state.lastOrder ? state.orderAge + 1 : 0;
      state.lastOrder = p.order;
      if (state.orderAge < 60 * 14) return true;
      p.order = null;
      state.notes.dropped = (state.notes.dropped ?? 0) + 1;
    }
    // An order that is gone while its thing is still there was not carried out (it cannot be reached): leave that
    // thing alone for a while and try another.
    if (state.lastOrder && state.lastOrder.kind === 'node' && !state.lastOrder.node.gone && !state.lastOrder.node.empty) {
      bad.set(state.lastOrder.node, now + 90);
      state.notes.dropped = (state.notes.dropped ?? 0) + 1;
      note('gave up on a thing it could not get to');
    }
    state.orderAge = 0;
    state.lastOrder = null;
    const foe = nearestUndead(g.phase === 'night' ? 260 : 140);
    if (foe >= 0) { holdWeapon(); clickMob(foe); return true; }
    if (p.hunger < 45) {
      // What the current step is counting is not eaten, unless there is nothing else and hunger is pressing.
      const keep = g.objectives[g.obj.i]?.kind === 'have' ? g.objectives[g.obj.i].item : null;
      const food = FOOD.find((id) => g.countItem(id) > 0 && (id !== keep || p.hunger < 20));
      if (food) { g.useSlot(slotOf(food)); return true; }
      const bush = g.nodes.filter((n) => !n.gone && !n.empty && n.def.drops?.berries).sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y))[0];
      if (bush) { clickNode(bush); return true; }
    }
    if (p.hp < g.maxHp() * 0.5 && FOOD.some((id) => g.countItem(id) > 0) && p.hunger < 85) { g.useSlot(slotOf(FOOD.find((id) => g.countItem(id) > 0))); return true; }
    const o = g.objectives[g.obj.i];
    if (!o || o.kind === 'end') { state.won = true; return false; }
    // A weapon before the dead come, whatever the step is.
    if (g.phase !== 'day' && !ownsTool('weapon') && ensure('spear', 1)) return true;
    const before = state.stuck;
    state.stuck = '';
    const busy = act(o);
    if (!busy && state.stuck) { state.lastProgress = now; if (state.stuck !== before) state.notes.stuck = state.stuck; return true; }
    if (busy) state.lastProgress = now;
    return true;
  };

  return {
    state,
    log,
    trace,
    tick() {
      tick++;
      return tick % 6 === 0 ? think() : true; // ten decisions a second
    },
    metrics() {
      return {
        won: state.won ? 1 : 0,
        died: state.died ? 1 : 0,
        stuck: state.stuck ? 1 : 0,
        reached: state.lastStep + 1,
        seconds: Math.round(g.clock.simTimeMs / 1000),
        day: g.day,
        kills: g.kills,
        deaths: g.deaths,
        dropped: state.notes.dropped ?? 0,
      };
    },
  };
}
