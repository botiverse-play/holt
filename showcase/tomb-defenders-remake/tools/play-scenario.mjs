// A scripted stretch of play, for the checks and for the clip: what the player taps, in order, and when.
//
// The script is built by playing it in Node against the same simulation the page runs (same seed, same start
// time), so the page and Node make the same moves and must end in the same state. A step is
//   { t, click: [x, y] }   a tap on that cell of the map            (the page taps; `node` is what that tap comes to)
//   { t, body: [x, y] }    a tap on the body of what stands at (x, y) — for things that share a cell, like loot
//   { t, press: { kind, … } }  a click on the HUD button with those data-*  (the page clicks; `node` is what it comes to)
//   { t, give: [id, n] }   n items of a record put into the backpack — the battle map has no sticks or vines
//                          near the fort to pick up, so a clip that shows crafting starts with some
//   { t, cmd: { type, … } }  a command sent straight to the simulation
// `node` is never sent to the page: it is the command the page's own tap or click is expected to produce.
import { command } from '../src/sim/player.js';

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
  const notes = { shots: 0, kills: 0, crafted: 0, picked: 0, crate: null, loot: null };

  // 1. at the table: the menu, the recipes, two planks out of eight sticks
  const table = find('wood_table');
  at(0.5, { give: ['stick', 8] });
  at(0.5, { give: ['vine', 2] });
  at(1.0, { click: [table.cellX, table.cellY] });
  at(1.8, { press: { kind: 'action', id: 'craft' } });
  at(2.6, { press: { kind: 'craft', product: id('plank').dnaId, index: 0, all: '1' }, node: { type: 'craft', stationId: table.id, productId: id('plank').dnaId, recipeIndex: 0, count: 2, pick: true, x: table.cellX, y: table.cellY } });
  at(3.6, { press: { kind: 'close' } });
  // 2. a crate: punch it open, pick up what falls out
  const crate = nearest(sim.entities.filter((e) => e.dna.id === 'crate' && e.valid()));
  if (crate) {
    at(4.5, { click: [crate.cellX, crate.cellY] });
    at(5.1, { press: { kind: 'action', id: 'attack' }, node: { type: 'attack', entityId: crate.id } });
    notes.crate = crate.id;
  }
  // 3. the bow in the hand — once the loot is in the backpack (the item's menu replaces the loot's)
  const bow = sim.itemsOf(p).find((i) => i.dna.id === 'bow');
  let picked = 8.5; // when the loot is picked up, or when there is none
  let bowQueued = false;
  let shooting = 10.8;

  const apply = (step) => {
    steps.push(step);
    if (step.give) for (let i = 0; i < step.give[1]; i++) sim.give(p, sim.spawn(id(step.give[0]), p.x, p.y));
    if (step.node) command(p, step.node);
    if (step.cmd) command(p, step.cmd);
  };

  let frame = 0;
  let lootDone = !crate;
  for (;;) {
    sim.step(DT);
    frame++;
    const t = sim.time - t0;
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
        at(t + 0.9, { body: [loot.x, loot.y] });
        at(t + 1.5, { press: { kind: 'action', id: 'pick' }, node: { type: 'pick', entityId: loot.id } });
        picked = t + 1.5;
      }
    }
    if (!bowQueued && t >= picked) {
      bowQueued = true;
      at(t + 0.6, { press: { kind: 'item', slot: bow.slot } });
      at(t + 1.2, { press: { kind: 'itemAction', action: 'equip', item: bow.id }, node: { type: 'equip', itemId: bow.id } });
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
