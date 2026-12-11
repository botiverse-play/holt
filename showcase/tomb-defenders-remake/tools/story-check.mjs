// Checks the story maps in Node: no browser.
//   1. the world generator (World.f, WorldEntityGenerator): what it makes, its caps, that a seed gives one world;
//   2. what the Archipelago starts with: the player at the map's start position, the camp, the krafteer who is down;
//   3. the start of the Archipelago's story, played through the player's commands: the objective chain moves on;
//   4. the search grid (World.near) finds what a search over everything finds, and a second of the map is quick;
//   5. the other story maps start; every record a story map can grow has something to draw.
//
//   node tools/story-check.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookOf } from '../src/props.js';
import { ON, Objectives } from '../src/sim/objectives.js';
import { bracketSize } from '../src/markers.js';
import { actionsFor, command, messageFor, tappable } from '../src/sim/player.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const expect = (ok, msg) => {
  if (!ok) problems.push(msg);
};
const said = [];
const countOf = (sim) => {
  const c = new Map();
  for (const e of sim.entities) if (!e.removed) c.set(e.dna, (c.get(e.dna) ?? 0) + 1);
  return c;
};

// ───────────────────────────── 1. the generator ─────────────────────────────
const t0 = Date.now();
// The player of section 3 walks the wild and can be killed there, as a real one can: in this world it lives.
const SEED = 4;
const sim = createSimulation(sheets, 'archipelago', { seed: SEED, player: true });
const built = Date.now() - t0;
{
  const g = sim.generated;
  expect(g !== null, 'a story map is generated');
  expect(g && g.statics > 3000, `the first passes make the things that stand (${g?.statics})`);
  expect(g && g.all > g.evolved, `the last passes make the things that move (${g?.evolved} → ${g?.all})`);
  const bare = createSimulation(sheets, 'archipelago', { seed: 1, generate: false });
  expect(bare.generated === null && bare.entities.length < 200, `without the generator the map holds only what it places (${bare.entities.length})`);
  // the caps: the generator makes no more of a record than its population cap (what the thousand minutes grow
  // and turn into is counted by the world, not by the generator), and it does reach the cap of a common record
  const n = sim.size;
  const capOf = (dna) => (dna.populationRatio <= 0 ? Infinity : Math.trunc(((0.002 * n * n + n) / 80) * dna.populationRatio));
  const over = [...g.made].filter(([id, count]) => count > capOf(sim.registry.get(id))).map(([id]) => id);
  expect(over.length === 0, `the generator made more than the cap of: ${over.join(', ')}`);
  expect(g.made.get('forest_tree') === capOf(sim.registry.get('forest_tree')), `the generator makes forest trees up to their cap (${g.made.get('forest_tree')} of ${capOf(sim.registry.get('forest_tree'))})`);
  // what is generated comes from its cell's terrain
  const lists = new Map();
  for (const t of new Set(sim.terrain)) if (t?.generate) lists.set(t, new Set(t.generate.dnas));
  expect(lists.size >= 8, `the Archipelago's terrains that generate: ${lists.size}`);
  const kinds = new Set([...countOf(sim).keys()].map((d) => d.id));
  for (const id of ['forest_tree', 'pine_tree', 'palmtree', 'flint', 'stick', 'vine', 'straw', 'rabbit', 'hog', 'fish', 'iron_mine', 'water_spring', 'dead_tree']) expect(kinds.has(id), `the generated Archipelago has no ${id}`);
  // one seed, one world; another seed, another
  const again = createSimulation(sheets, 'archipelago', { seed: SEED, player: true });
  const other = createSimulation(sheets, 'archipelago', { seed: 2, player: true });
  expect(again.digest() === sim.digest(), 'the same seed generates the same world');
  expect(other.digest() !== sim.digest(), 'another seed generates another world');
  // SessionManager.m: only what is within the player's range lives, and what its record calls `always`
  {
    const p = again.player;
    const far = (e) => Math.hypot(e.x - p.x, e.y - p.y);
    const r = p.dna.range;
    const beast = again.entities.find((e) => e.dna.speed > 0 && !e.dna.always && far(e) > r + 60);
    const tame = again.create(beast.dna, p.x + 6, p.y + 6);
    const soldier = again.create(again.registry.get('enemy_soldier'), beast.x, beast.y);
    const edge = [r - 0.5, r + 0.5].map((d) => again.live({ dna: beast.dna, x: p.x + d, y: p.y, id: -5 }));
    expect(r === 20 && edge[0] && !edge[1], `what is ${r} cells from the player is awake, what is further sleeps (${edge})`);
    for (const e of [beast, tame, soldier]) e.temperature = 100;
    const age = beast.age;
    const before = again.entities.filter((e) => !again.live(e) && e.dna.speed > 0).map((e) => [e, e.x, e.y]);
    for (let i = 0; i < 62 * 60; i++) again.step(1 / 60);
    expect(beast.temperature === 100 && beast.age > age, `a beast far away sleeps, but ages (temperature ${beast.temperature}, age ${age} → ${beast.age})`);
    expect(tame.removed || tame.temperature < 100, 'a beast near the player is awake');
    expect(soldier.removed || soldier.temperature < 100, 'an enemy is awake wherever it is');
    const gone = before.filter(([e, x, y]) => !e.removed && !again.live(e) && (e.x !== x || e.y !== y)).length;
    expect(before.length > 500 && gone === 0, `${gone} of ${before.length} sleepers moved`);
  }
  expect(sim.events.length === 0, 'making the world leaves no events behind');
  // World.m asks for no mode: the battle map is generated too, and keeps what its sheet places
  {
    const make = (seed, options) => createSimulation(sheets, 'battle_island', { seed, player: true, ...options });
    const field = make(1);
    const plain = make(1, { generate: false });
    const made = [...(field.generated?.made ?? [])].reduce((a, [, count]) => a + count, 0);
    expect(made > 150 && field.entities.length > plain.entities.length + 150, `the battle map is generated (${made} things made, ${field.entities.length} in all, ${plain.entities.length} without)`);
    const has = countOf(field);
    for (const id of ['apple_tree', 'palmtree', 'flint', 'boulder', 'coconut', 'fish', 'portal', 'leaf_shelter', 'battle_krafteer']) expect((has.get(field.registry.get(id)) ?? 0) > 0, `the generated battle map has no ${id}`);
    expect(field.player !== null && field.grid.walkable(field.player.dna, field.player.cellX, field.player.cellY), 'the player of the battle stands on a free cell');
    expect(make(1).digest() === field.digest() && make(2).digest() !== field.digest(), 'one seed, one battle map; another seed, another');
    expect(make(1, { placed: false }).entities.filter((e) => e.parent < 0 && !e.player).length === 0, 'a map asked for empty is empty');
    said.push(`the battle map: ${made} things made, ${field.entities.length} at the start (${plain.entities.length} without the generator)`);
  }
  said.push(`the generator: ${g.statics} standing things, ${g.evolved} after 1000 minutes, ${g.all} with what moves; ${kinds.size} kinds; built in ${built} ms`);
}

// ───────────────────────────── 2. the start ─────────────────────────────
const p = sim.player;
{
  const start = sim.map.settings.startPosition;
  expect(p.x === Number(start.x) && p.y === Number(start.y), `the player starts at the map's start position (${p.x},${p.y})`);
  expect(p.container !== null && sim.itemsOf(p).length === 0, 'the player starts with an empty backpack');
  const krafteers = sim.entities.filter((e) => e.dna.id === 'krafteer');
  expect(krafteers.length === 4, `the camp has four krafteers (${krafteers.length})`);
  expect(krafteers.filter((e) => e.health === 0).length === 1, 'one of them is placed with no health');
  const weak = sim.entities.filter((e) => e.dna.id === 'enemy_soldier' && e.health < e.dna.maxHealth * 0.6);
  expect(weak.length >= 5, `the soldiers round the camp are placed wounded (${weak.length})`);
  expect(sim.missing.length === 0, `the Archipelago places records the content sheet has not: ${sim.missing}`);
}

// ───────────────────────────── 3. the story's first steps ─────────────────────────────
{
  const m = new Objectives(sim.map.objectives, sim.registry);
  let seen = -1;
  const mateHit = new Set(); // whom what comes along with the player has struck
  let last = null; // the last command of the story's own
  const send = (msg) => {
    last = msg;
    return command(p, msg);
  };
  let fending = false;
  const run = (seconds) => {
    for (let i = 0; i < seconds * 60; i++) {
      if (i % 60 === 59 && !fending) {
        // whatever the player was doing is taken up again after the fight
        const busy = p.task !== null || p.reach !== null;
        if (fend() && busy && last && !p.dead) command(p, last);
      }
      sim.step(1 / 60);
      m.setWave(sim.state.waveActive);
      for (const ev of sim.events) {
        if (ev.seq <= seen) continue;
        seen = ev.seq;
        if (ev.type === 'objective') m.event(p, ev.a, ev.b);
        if (ev.type === 'hit' && sim.entity(ev.b)?.principal().linkOwner === p.id) mateHit.add(ev.a);
      }
    }
  };
  const current = () => m.chain.find((o) => !o.complete)?.id ?? null;
  const dist = (e) => Math.hypot(e.x - p.x, e.y - p.y);
  const nearest = (...ids) => sim.entities.filter((e) => e.valid() && e.parent < 0 && ids.includes(e.dna.id)).sort((a, b) => dist(a) - dist(b))[0] ?? null;
  // What comes at the player is dealt with first, as a player would: tap it, and take the blow its row of actions
  // offers. (A hog goes for a krafteer on sight — its chase filter has FLESH.)
  let fights = 0;
  let helped = 0; // of those, the ones in which what comes along with the player struck too
  const fend = () => {
    let fought = false;
    fending = true;
    for (let n = 0; n < 4; n++) {
      const foe = sim.entities.filter((e) => e.valid() && !e.dead && e.task?.target === p && e.dna.modifyHealth < 0 && dist(e) < 6).sort((a, b) => dist(a) - dist(b))[0];
      if (!foe) break;
      fights++;
      fought = true;
      let struck = 0;
      for (let t = 0; t < 90 && foe.valid() && !foe.dead && !p.dead; t++) {
        if (p.task?.target !== foe) {
          const blow = actionsFor(p, foe, {}).find((a) => a.id === 'modify');
          if (!blow) break;
          command(p, messageFor(blow, foe));
        }
        run(1);
        if (mateHit.has(foe.id) && !struck) struck = ++helped;
      }
    }
    fending = false;
    return fought;
  };
  const step = (want, what, act) => {
    fend();
    expect(current() === want, `before ${what} the chain is at ${current()}, not ${want}`);
    const r = act();
    if (r && r.ok === false) expect(false, `${what}: refused (${r.reason})`);
  };
  const pick = (id) => {
    const e = nearest(id);
    if (!e) return { ok: false, reason: `no ${id} on the map` };
    const r = send({ type: 'pick', entityId: e.id });
    run(dist(e) + 3);
    return r;
  };
  const craft = (id, station, place) => {
    const r = send({ type: 'craft', stationId: (station ?? p).id, productId: sim.registry.get(id).dnaId, recipeIndex: 0, count: 1, pick: !place, x: p.cellX + 1, y: p.cellY + 1 });
    run(8);
    return r;
  };
  run(0.1);
  expect(sim.entities.some((e) => e.down && e.dna.id === 'krafteer'), 'the krafteer placed with no health is down, not gone');
  expect(m.current?.id === 'Wave' || current() === 'Pick.Medicine', `the story opens on its first wave (${m.current?.id})`);
  for (let t = 0; t < 180 && !nearest('medicine'); t++) run(1);
  step('Pick.Medicine', 'picking up medicine', () => pick('medicine'));
  step('Castaway.Intro', 'healing the krafteer who is down', () => {
    const down = sim.entities.find((e) => e.dna.id === 'krafteer' && e.down);
    const med = sim.itemsOf(p).find((i) => i.dna.id === 'medicine');
    if (!down || !med) return { ok: false, reason: 'no krafteer down, or no medicine' };
    // PlayerAction.x / .e: the medicine of the backpack stands in the krafteer's row of actions (an Apply), after
    // the actions of the krafteer's own record (so a double tap on the krafteer is Link, as in the original)
    const row = actionsFor(p, down);
    expect(row.map((a) => a.id + (a.todo ? '?' : '')).join(' ') === 'link guard label? apply' && row[3].itemId === med.id, `the krafteer who is down offers link, guard, label and the medicine (${row.map((a) => a.id).join(' ')})`);
    const first = row.find((a) => a.id === 'apply');
    if (!first) return { ok: false, reason: 'the krafteer offers no medicine' };
    const r = send(messageFor(first, down));
    run(dist(down) + 8);
    expect(!down.down && down.health > 0, 'the medicine puts the krafteer back on its feet');
    return r;
  });
  // LinkTask: the krafteer who is back on its feet comes along, and from then on goes for whatever goes for the player
  const mate = sim.entities.find((e) => e.dna.id === 'krafteer' && e.valid() && !e.dead);
  if (mate) {
    const r = send(messageFor(actionsFor(p, mate)[0], mate));
    run(dist(mate) + 3);
    expect(r.ok && mate.following && mate.linkOwner === p.id, `the first action on the krafteer who stands takes it along (${JSON.stringify(r)}, mode ${mate.linkMode})`);
    expect(actionsFor(p, mate).map((a) => a.label).slice(0, 2).join(' ') === '解散 驻守', 'what comes along can be let go, or posted as a guard');
    // a soldier comes at the player, who does nothing: whoever comes along goes for it
    const foe = sim.create(sim.registry.get('enemy_soldier'), p.x + 3, p.y);
    fending = true;
    for (let t = 0; t < 60 && !mateHit.has(foe.id); t++) {
      p.health = p.dna.maxHealth;
      if (foe.valid()) foe.health = foe.dna.maxHealth; // until it has been struck by the one who comes along: others here strike it too
      run(1);
    }
    fending = false;
    expect(mateHit.has(foe.id), 'the krafteer who comes along strikes what goes for the player');
  } else expect(false, 'a krafteer stands after the medicine');
  // what a tap takes (EntityPicker.b, Entity.O): the selectable and alive, and the krafteer who is down; not blood, not a body
  {
    const one = (id, f = () => true) => sim.entities.find((e) => !e.removed && e.parent < 0 && e.dna.id === id && f(e));
    const k = sim.registry.get('krafteer');
    expect(k.selectable && k.savable, 'a krafteer who is down can still be tapped: the record is selectable and savable');
    for (const id of ['blood_splatter', 'dead_enemy_soldier']) {
      const e = one(id);
      expect(e !== undefined, `there is a ${id} after the first fight`);
      if (e) expect(!tappable(p, e), `a ${id} cannot be tapped`);
    }
    for (const id of ['medicine', 'flower', 'monolith']) {
      const e = one(id);
      if (e) expect(tappable(p, e), `a ${id} can be tapped`);
    }
    expect(!tappable(p, p), 'the player does not tap itself');
    // the brackets are as wide as the sprite, plus 0.1 (EntityRenderer.i)
    const size = (id) => Math.round(bracketSize(sim.registry.get(id)) * 100) / 100;
    expect(size('medicine') === 0.6 && size('flower') === 1.1, `the brackets round a medicine are 0.6 wide and round a flower 1.1 (${size('medicine')}, ${size('flower')})`);
  }
  // a tap on the cell beside the player walks there (InputActions.c: the tapped point, rounded, is where to go)
  {
    const from = [p.cellX, p.cellY];
    const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => sim.grid.walkable(p.dna, from[0] + dx, from[1] + dy) && !sim.entities.some((e) => !e.removed && e.parent < 0 && e.cellX === from[0] + dx && e.cellY === from[1] + dy));
    expect(side !== undefined, 'there is an empty cell beside the player');
    if (side) {
      const r = send({ type: 'move', x: from[0] + side[0], y: from[1] + side[1] });
      run(2);
      expect(r.ok && p.cellX === from[0] + side[0] && p.cellY === from[1] + side[1], `a move to the next cell goes there (from ${from} by ${side} to ${p.cellX},${p.cellY}; ${JSON.stringify(r)}; path ${p.path?.steps?.length}; task ${p.task?.constructor.name})`);
    }
  }
  // bare hands break a flower: the attacker's mobility is held against the ground the target is on (Entity.z)
  {
    const flower = nearest('flower');
    expect(flower !== null, 'there is a flower on the map');
    if (flower) {
      const r = send({ type: 'attack', entityId: flower.id });
      for (let t = 0; t < dist(flower) + 20 && !flower.removed; t++) run(1);
      expect(r.ok && flower.removed, `the player breaks a flower by hand (health ${flower.health})`);
    }
  }
  step('Pick.FirstStick', 'picking up a stick', () => pick('stick'));
  step('Pick.Flint', 'picking up a flint', () => pick('flint'));
  step('Pick.Vine', 'picking up a vine', () => pick('vine'));
  step('Craft.StoneAxe', 'crafting a stone axe', () => craft('stone_axe'));
  step('Break.Tree', 'cutting a dead tree', () => {
    const axe = sim.itemsOf(p).find((i) => i.dna.id === 'stone_axe');
    if (!axe) return { ok: false, reason: 'no axe' };
    send({ type: 'equip', itemId: axe.id });
    run(2);
    const tree = nearest('dead_tree', 'dead_pine_tree', 'dead_palm_tree');
    if (!tree) return { ok: false, reason: 'no dead tree on the map' };
    const r = send({ type: 'attack', entityId: tree.id });
    for (let t = 0; t < dist(tree) + 90 && !tree.removed; t++) run(1);
    expect(tree.removed, 'the axe fells the dead tree');
    return r;
  });
  step('Pick.WoodLog', 'picking up a log', () => pick('wood_log'));
  step('Pick.Straw', 'picking up straw', () => pick('straw'));
  step('Pick.Flint2', 'picking up a second flint', () => pick('flint'));
  step('Craft.Campfire', 'crafting a campfire', () => craft('campfire', null, true));
  expect(current() === 'Pick.WoodLog2', `after the campfire the chain is at ${current()}`);
  // the hunt: a table, a spear, an animal, its body, the meat, the fire. What is done to the animal and to its
  // body is taken from the row of actions (PlayerAction.x), as a tap on them offers it.
  const held = (id) => sim.itemsOf(p).find((i) => i.dna.id === id) ?? null;
  const rowOf = (e) => actionsFor(p, e).map((a) => a.id + (a.itemId === undefined ? '' : `:${sim.entity(a.itemId).dna.id}`));
  const use = (e, itemId) => {
    const action = actionsFor(p, e).find((a) => a.id === 'modify' && a.itemId === itemId);
    return action ? send(messageFor(action, e)) : { ok: false, reason: `the row of ${e.dna.id} has no such action (${rowOf(e).join(' ')})` };
  };
  step('Pick.WoodLog2', 'cutting a second tree for its log', () => {
    const tree = nearest('dead_tree', 'dead_pine_tree', 'dead_palm_tree');
    if (!tree) return { ok: false, reason: 'no second dead tree on the map' };
    const r = use(tree, held('stone_axe')?.id);
    for (let t = 0; t < dist(tree) + 90 && !tree.removed; t++) run(1);
    if (r.ok === false) return r;
    return pick('wood_log');
  });
  step('Craft.Table', 'crafting a table', () => craft('wood_table', null, true));
  step('Craft.StoneSpear', 'crafting a stone spear at the table', () => {
    for (const id of ['flint', 'stick', 'vine']) {
      const r = pick(id);
      if (r.ok === false) return r;
    }
    const table = nearest('wood_table');
    return table ? craft('stone_spear', table) : { ok: false, reason: 'no table stands' };
  });
  let prey = null;
  let body = null; // what the animal leaves where it dies
  step('Hunt', 'hunting with the spear', () => {
    const spear = held('stone_spear');
    // a rabbit, which runs; a hog bites back, and at this point of the story it wins
    prey = nearest('rabbit') ?? nearest('hog');
    if (!spear || !prey) return { ok: false, reason: 'no spear, or nothing to hunt' };
    const r = use(prey, spear.id);
    expect(spear.slot === -4, `the spear of the backpack is in the hand once the hunt starts (slot ${spear.slot})`);
    for (let t = 0; t < 180 && !prey.removed; t++) {
      run(1);
      if (p.task === null && !prey.removed) use(prey, spear.id); // it ran: after it again
    }
    expect(prey.removed, `the animal is dead after the hunt (${prey.dna?.id}, health ${prey.health})`);
    body = nearest('dead_rabbit', 'dead_hog');
    return r;
  });
  step('Extract.Meat', 'taking the meat off the body', () => {
    const spear = held('stone_spear');
    if (!body || dist(body) > 12) return { ok: false, reason: 'no body lies where the animal died' };
    expect(tappable(p, body), 'the body of the animal can be tapped');
    expect(rowOf(body).join(' ') === 'modify:stone_spear', `the body offers the spear and nothing else — hands do not cut meat (${rowOf(body).join(' ')})`);
    const r = use(body, spear.id);
    for (let t = 0; t < 60 && !body.removed; t++) run(1);
    expect(body.removed && !!nearest('meat'), 'the body is gone and meat lies there');
    return r;
  });
  step('Pick.Meat', 'picking up the meat', () => pick('meat'));
  step('Craft.CookedMeat', 'cooking the meat at the campfire', () => {
    // a campfire burns down to an ember (its record's morph, 40 minutes): by now the first one has, so another is lit
    if (!nearest('campfire')) {
      const tree = nearest('dead_tree', 'dead_pine_tree', 'dead_palm_tree');
      if (!tree) return { ok: false, reason: 'no campfire burns and no dead tree is left for a log' };
      use(tree, held('stone_axe')?.id);
      for (let t = 0; t < dist(tree) + 90 && !tree.removed; t++) run(1);
      for (const id of ['wood_log', 'straw', 'flint']) {
        const r = pick(id);
        if (r.ok === false) return r;
      }
      const r = craft('campfire', null, true);
      if (r.ok === false) return r;
    }
    const fire = nearest('campfire');
    return fire ? craft('cooked_meat', fire) : { ok: false, reason: 'no campfire burns' };
  });
  step('Consume.CookedMeat', 'eating the cooked meat', () => {
    const food = held('cooked_meat');
    if (!food) return { ok: false, reason: 'no cooked meat in the backpack' };
    const r = send({ type: 'consume', itemId: food.id });
    run(3);
    return r;
  });
  expect(current() === 'Pick.Fur', `after the meal the chain is at ${current()}`);
  const done = m.chain.filter((o) => o.complete).length;
  expect(!p.down && p.health > 0, `the player is alive after those steps (health ${Math.round(p.health)})`);
  said.push(`the story: ${done} of ${m.chain.length} objectives done through the player's commands in ${Math.round(sim.time)} s, the chain is at ${current()}; ${fights} fights on the way, the krafteer who comes along struck in ${helped}`);
  void ON;
}

// ───────────────────────────── 4. the search grid, and speed ─────────────────────────────
{
  let missed = 0;
  let asked = 0;
  for (const e of sim.entities) {
    if (e.removed || e.id % 37 !== 0) continue;
    for (const r of [3, 9, 20]) {
      asked++;
      const got = new Set(sim.near(e.x, e.y, r));
      for (const o of sim.entities) if (!o.removed && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= r * r && !got.has(o)) missed++;
      const list = sim.near(e.x, e.y, r);
      for (let i = 1; i < list.length; i++) if (list[i - 1].id >= list[i].id) missed++;
    }
  }
  expect(missed === 0, `the search grid missed ${missed} things in ${asked} searches`);
  const t = Date.now();
  for (let i = 0; i < 600; i++) sim.step(1 / 60);
  const ms = (Date.now() - t) / 10;
  expect(ms < 500, `a second of the Archipelago takes ${ms.toFixed(0)} ms`);
  said.push(`${asked} searches of the grid miss nothing; a second of the map (${sim.entities.length} things) takes ${ms.toFixed(0)} ms`);
}

// ───────────────────────────── 5. the other maps, and what is drawn ─────────────────────────────
{
  for (const key of ['coast', 'bridge']) {
    let other = null;
    try {
      other = createSimulation(sheets, key, { seed: 1, player: true });
      for (let i = 0; i < 600; i++) other.step(1 / 60);
    } catch (err) {
      expect(false, `${key}: ${err.message}`);
      continue;
    }
    const start = other.map.settings.startPosition;
    expect(other.player && Math.hypot(other.playerStart.x - Number(start.x), other.playerStart.y - Number(start.y)) === 0, `${key}: the player's start is the map's`);
    expect(other.generated !== null, `${key} is generated`);
    said.push(`${key}: ${other.entities.length} things after ten seconds${other.missing.length ? `; not placed (no such record): ${[...new Set(other.missing)].join(', ')}` : ''}`);
  }
  // every record a terrain can generate, and what those grow into or leave, has a look
  const seen = new Set();
  const walk = (dna) => {
    if (!dna || seen.has(dna)) return;
    seen.add(dna);
    for (const d of dna.interval?.dnas ?? []) walk(d);
    for (const d of dna.morph?.dnas ?? []) walk(d);
    for (const d of dna.drop ?? []) walk(d.item);
    for (const piece of dna.split?.pieces ?? []) walk(piece.item);
  };
  for (const t of sim.registry.dnas.values()) if (t.record.terrainLevel !== undefined) for (const d of t.generate?.dnas ?? []) walk(d);
  const blind = [...seen].filter((d) => !lookOf(d.id, d.record)).map((d) => d.id);
  expect(blind.length === 0, `records a story map grows that nothing is drawn for: ${blind.join(', ')}`);
  said.push(`${seen.size} records the terrains grow (and what they turn into) all have something to draw`);
}

if (problems.length > 0) {
  console.error(`${problems.length} problem(s):`);
  for (const q of problems) console.error(`  - ${q}`);
  process.exit(1);
}
for (const s of said) console.log(s);
console.log('\nthe story maps: generated, started, and the Archipelago\'s story begins');
