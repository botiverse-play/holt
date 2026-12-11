// A scripted stretch of play, for the checks and for the clip: what the player taps, in order, and when.
//
// The script is built by playing it in Node against the same simulation the page runs (same seed, same start
// time), so the page and Node make the same moves and must end in the same state. A step is
//   { t, click: [x, y] }   a tap on that cell of the map: here the tap goes through the same rules as the page's
//                          (src/taps.js) — it selects what stands there and walks to it, a second one within
//                          200 ms does the first action
//   { t, body: [x, y] }    a tap on the body of what stands at (x, y)
//   { t, press: { kind, … } }  a click on the HUD button with those data-*; a button of the row of actions
//                          (kind 'action') is done here as the page does it, any other comes to `node`
//   { t, give: [id, n] }   n items of a record put into the backpack — the battle map has no sticks or vines
//                          near the fort to pick up, so a clip that shows crafting starts with some
//   { t, cmd: { type, … } }  a command sent straight to the simulation
// `node` is never sent to the page: it is the command the page's own tap or click is expected to produce.
import { actionsFor, command, messageFor, tappable } from '../src/sim/player.js';
import { PICK_REACH, Taps, nearestTo } from '../src/taps.js';
import { Slots, bagTap } from '../src/slots.js';

const DT = 1 / 60;

export function direct(sim, { seconds }) {
  const p = sim.player;
  const t0 = sim.time;
  const steps = [];
  const queue = [];
  const at = (t, step) => queue.push({ t, ...step });
  const find = (id) => sim.entities.find((e) => e.dna.id === id && e.valid() && e.parent < 0);
  const nearest = (list) => list.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0] ?? null;
  const id = (name) => sim.registry.get(name);
  const arrows = () => sim.itemsOf(p).filter((i) => i.dna.id === 'arrow').length;
  const marks = []; // the simulation's digest at every whole second
  const notes = { shots: 0, kills: 0, crafted: 0, picked: 0, crate: null, loot: null, missed: [] };

  // The page's taps, without the page: a tap takes the nearest thing within a cell of it (the page also takes the
  // body under the pixel when that takes nothing; the script taps cells that hold something).
  let crafting = -1; // the entity whose craft window is open
  const pickNear = (pt) => nearestTo(sim.near(pt.x - 0.5, pt.y - 0.5, PICK_REACH + 1).filter((e) => tappable(p, e)), pt.x, pt.y);
  const actions = (e) => actionsFor(p, e, { crafting });
  const act = (action, e) => {
    const message = messageFor(action, e);
    if (message) command(p, message);
    else if (action.id === 'craft') {
      crafting = e.id;
      if (e.id !== p.id) command(p, { type: 'move', x: e.cellX, y: e.cellY });
    }
  };
  const taps = new Taps({
    now: () => sim.time * 1000,
    entity: (id) => sim.entity(id),
    selectable: (e) => tappable(p, e),
    pick: pickNear,
    repick: pickNear,
    first: (e) => actions(e).find((a) => !a.todo) ?? null,
    act,
    walk: (pt) => command(p, { type: 'move', x: Math.floor(pt.x), y: Math.floor(pt.y) }),
    settled: () => {
      crafting = -1;
    },
  });

  // the taps on a slot of the backpack, as the page counts them (src/slots.js)
  const slots = new Slots({
    now: () => sim.time,
    count: (where, slot) => (where === 'bag' ? p.container.count(slot) : 0),
    fire: (where, slot, n) => {
      const message = where === 'bag' && p.valid() ? bagTap(p, slot, n, null) : null;
      if (message) command(p, message);
    },
  });

  // 1. at the table: a tap selects it and walks there, its row of actions opens the recipes, two planks out of eight sticks
  const table = find('wood_table');
  at(0.5, { give: ['stick', 8] });
  at(0.5, { give: ['vine', 2] });
  at(1.0, { click: [table.cellX, table.cellY] });
  at(1.8, { press: { kind: 'action', id: 'craft' } });
  at(2.6, { press: { kind: 'craft', product: id('plank').dnaId, index: 0, all: '1' }, node: { type: 'craft', stationId: table.id, productId: id('plank').dnaId, recipeIndex: 0, count: 2, pick: true, x: table.cellX, y: table.cellY } });
  at(3.6, { press: { kind: 'close' } });
  // 2. a crate: a double tap punches it open (the first tap selects it, the second does its first action)
  // (not one beside the table: a tap within a cell of the last one is still a tap on the table)
  const crate = nearest(sim.entities.filter((e) => e.dna.id === 'crate' && e.valid() && Math.hypot(e.x - table.x, e.y - table.y) > 2));
  if (crate) {
    at(4.5, { click: [crate.cellX, crate.cellY] });
    at(4.6, { click: [crate.cellX, crate.cellY] });
    notes.crate = crate.id;
  }
  // 3. the bow in the hand — once the loot is in the backpack
  const bow = sim.itemsOf(p).find((i) => i.dna.id === 'bow');
  let picked = 8.5; // when the loot is picked up, or when there is none
  let bowQueued = false;
  let shooting = 10.8;

  const apply = (step) => {
    steps.push(step);
    if (step.give) for (let i = 0; i < step.give[1]; i++) sim.give(p, sim.spawn(id(step.give[0]), p.x, p.y));
    if (step.click || step.body) {
      const [x, y] = step.click ?? step.body;
      taps.tap({ x: x + 0.5, y: y + 0.5 });
    }
    if (step.press?.kind === 'action') {
      const e = taps.selected();
      const action = e ? actions(e).find((a) => a.id === step.press.id) : null;
      if (action && action.id === 'pick') notes.loot = e.dna.id; // what the tap took of the things in that cell
      if (action) act(action, e);
      else notes.missed.push(`${step.press.id} at ${step.t.toFixed(1)} s`);
    }
    if (step.press?.kind === 'close') crafting = -1;
    if (step.press?.kind === 'item') slots.tap('bag', step.press.slot);
    if (step.node) command(p, step.node);
    if (step.cmd) command(p, step.cmd);
  };

  let frame = 0;
  let lootDone = !crate;
  for (;;) {
    sim.step(DT);
    frame++;
    const t = sim.time - t0;
    if (p.valid()) taps.tick(); // as the page: before the steps that are due
    slots.tick();
    while (queue.length > 0 && queue[0].t <= t + 1e-9) {
      queue.sort((a, b) => a.t - b.t);
      apply(queue.shift());
    }
    // the crate's loot, once it is on the ground
    if (!lootDone && crate.removed) {
      lootDone = true;
      const loot = nearest(sim.entities.filter((e) => e.parent < 0 && e.valid() && (e.dna.actions & 2) !== 0 && e !== p && Math.hypot(e.x - crate.x, e.y - crate.y) < 2));
      if (loot) {
        notes.loot = loot.dna.id;
        at(t + 0.9, { click: [loot.cellX, loot.cellY] });
        at(t + 1.5, { press: { kind: 'action', id: 'pick' } });
        picked = t + 1.5;
      }
    }
    if (!bowQueued && t >= picked) {
      bowQueued = true;
      at(t + 0.6, { press: { kind: 'item', slot: bow.slot } }); // Hud$e.a: a tap on what equips puts it in the hand
      shooting = t + 1.8;
    }
    // 4. the wave: shoot what comes within reach, whenever the player is free and has arrows
    if (t >= shooting && frame % 15 === 0 && p.valid() && p.task === null && arrows() > 0) {
      const enemy = nearest(sim.entities.filter((e) => e.waveFlag && e.valid() && Math.hypot(e.x - p.x, e.y - p.y) < 7.5));
      if (enemy) at(t, { cmd: { type: 'attack', entityId: enemy.id } });
    }
    // what was decided at this moment is due at this moment: the page applies the whole list after every step
    while (queue.length > 0 && queue[0].t <= t + 1e-9) {
      queue.sort((a, b) => a.t - b.t);
      apply(queue.shift());
    }
    if (frame % 60 === 0) marks.push(sim.digest());
    if (t >= seconds - 1e-9) break;
  }
  for (const ev of sim.events) {
    if (ev.type === 'shoot' && ev.a === bow.id) notes.shots++;
    if (ev.type === 'kill' && ev.a === p.id) notes.kills++;
    if (ev.type === 'craft' && ev.t >= t0) notes.crafted++;
    if (ev.type === 'pick' && ev.a === p.id && ev.t >= t0) notes.picked++;
  }
  return {
    steps,
    marks,
    notes,
    items: sim.itemsOf(p).map((i) => `${i.dna.id}@${i.slot}`),
    end: { time: sim.time, health: p.valid() ? p.health : null, arrows: arrows(), over: sim.over },
  };
}
