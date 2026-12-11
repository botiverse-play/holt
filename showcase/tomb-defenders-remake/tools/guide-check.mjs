// Checks, in Node, how the player gets about and what the guide says:  node tools/guide-check.mjs
//   1. a walk goes forward: never a step back and forth, and at the player's pace; keys push, and slide along walls
//   2. fences and walls turn corners by themselves
//   3. the guide: which tap comes next, for what the objective asks and what the player has
//   4. the arrows of the way
//   5. a lit torch lights where it is held, and not from the backpack; it does not look like an unlit one
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { aimOf, nextStep, stepsAlong, wayTo } from '../src/guide.js';
import { labelOf } from '../src/hud.js';
import { lightsOf } from '../src/night.js';
import { heldLookOf, joinedShape, lookOf } from '../src/props.js';
import { PLAYER_PACE } from '../src/sim/entity.js';
import { readObjective } from '../src/sim/objectives.js';
import { actionsFor, command } from '../src/sim/player.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const expect = (ok, what) => ok || problems.push(what);
const DT = 1 / 60;

// ── 1. the walk ──
{
  const sim = createSimulation(sheets, 'battle_island', { seed: 3, player: true });
  const p = sim.player;
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let back = 0;
  let turnedAt = -100;
  let steps = 0;
  let wrong = 0;
  for (let i = 0; i < 180; i++) sim.step(DT); // the first vitals tick sets the pace
  const speed = p.dna.speed * 0.3 * PLAYER_PACE;
  for (let k = 0; k < 60; k++) {
    command(p, { type: 'move', x: p.cellX + Math.floor(random() * 13 - 6), y: p.cellY + Math.floor(random() * 13 - 6) });
    let last = null;
    for (let i = 20 + Math.floor(random() * 120); i > 0; i--) {
      const { x, y } = p;
      sim.step(DT);
      p.health = p.dna.maxHealth;
      p.stamina = p.dna.maxStamina;
      const way = [p.x - x, p.y - y];
      const l = Math.hypot(...way);
      if (l < 1e-9) continue;
      steps++;
      if (last && (way[0] * last[0] + way[1] * last[1]) / l < -0.2) {
        // one turn back is a new way round something; two close together are the twitch
        if (steps - turnedAt < 20) back++;
        turnedAt = steps;
      }
      if (l > speed * DT * 1.01) wrong++;
      last = way.map((v) => v / l);
    }
  }
  expect(steps > 1500, `the player took only ${steps} steps`);
  expect(Math.abs(speed - 2.4) < 1e-9, `the player walks ${speed} cells a second`);
  expect(back === 0, `of ${steps} steps of a walk ${back} went back and forth`);
  expect(wrong === 0, `${wrong} steps of a walk are longer than the player's pace`);

  const stand = [p.x, p.y];
  command(p, { type: 'steer', x: 3, y: 0 });
  for (let i = 0; i < 30; i++) sim.step(DT);
  expect(p.x >= stand[0] && p.y === stand[1], 'a push to the east does not go east');
  command(p, { type: 'steer', x: 0, y: 0 });
  sim.step(DT);
  const still = p.x;
  sim.step(DT);
  expect(p.x === still, 'the player walks on after the push is over');
  // something in the way: a wall of crates to the east; a push to the south-east slides south along it
  const x0 = p.cellX;
  const y0 = p.cellY;
  p.x = x0;
  p.y = y0;
  const open = (x, y) => sim.grid.walkable(p.dna, x, y);
  const free = [0, 1, 2].every((d) => open(x0, y0 + d));
  for (let d = -1; d < 6; d++) if (open(x0 + 1, y0 + d)) sim.create(sim.registry.get('stone_wall'), x0 + 1, y0 + d);
  command(p, { type: 'steer', x: 1, y: 1 });
  for (let i = 0; i < 30; i++) sim.step(DT);
  expect(!free || (p.x < x0 + 0.5 && p.y > y0 + 0.3), `a push at a wall goes to ${p.x - x0}, ${p.y - y0} from where it began`);
  command(p, { type: 'move', x: x0, y: y0 });
  expect(p.steer === null, 'a tap does not end the push');
}

// ── 2. corners ──
{
  const cells = new Set(['0,0', '1,0', '2,0', '2,1', '2,2', '9,9']);
  const at = (x, y, id = 'wood_fence', shape = 'fence') => joinedShape(id, shape, x, y, cells);
  expect(at(1, 0) === null && at(0, 0) === null && at(2, 2) === null, 'a straight run of fence is not a whole piece');
  expect(at(2, 0) === 'fence6', `the fence that turns from west to south is ${at(2, 0)}`);
  expect(at(2, 0, 'stone_wall', 'wall') === 'wall6', 'a wall does not turn a corner');
  expect(at(9, 9, 'corner_wood_fence', 'cornerFence') === 'fence5', 'a corner alone has not two arms');
  expect(at(2, 0, 'crate', 'crate') === null, 'a crate joins the fence');
}

// ── 3. the guide ──
{
  const sim = createSimulation(sheets, 'archipelago', { seed: 1, player: true });
  for (let i = 0; i < 120; i++) sim.step(DT);
  const p = sim.player;
  const play = { sim, player: p, panel: null, chosen: null, selected: () => play.chosen, busyWith: () => null, actionsOf: (e) => actionsFor(p, e) };
  const all = sim.map.objectives.map((e) => readObjective(e, sim.registry));
  const of = (id) => all.find((o) => o.id === id);
  const next = (id) => nextStep(play, aimOf(play, of(id)), labelOf);
  const give = (...ids) => ids.forEach((id) => sim.give(p, sim.spawn(sim.registry.get(id), p.x, p.y)));

  const stick = next('Pick.FirstStick');
  expect(stick?.lesson === 'tap' && stick.entity.dna.id === 'stick', 'the guide does not point at a stick to pick');
  play.chosen = stick.entity;
  const pick = next('Pick.FirstStick');
  expect(pick?.lesson === 'pick' && pick.find === '.actions [data-index="0"]', `with the stick selected the next tap is ${pick?.find}`);
  play.busyWith = () => 'walk';
  expect(next('Pick.FirstStick')?.lesson === 'busy', 'the guide asks for a tap while the player is on the way');
  play.busyWith = () => null;
  play.chosen = null;
  expect(next('Break.Tree')?.entity.dna.id.startsWith('dead_'), 'the guide does not point at a dead tree');
  expect(next('Pick.WoodLog')?.entity?.dna.id === 'forest_tree' || next('Pick.WoodLog')?.entity?.dna.id === 'wood_log', 'for a log the guide points neither at one nor at a tree');

  expect(['flint', 'vine', 'stick'].includes(next('Craft.StoneAxe')?.entity?.dna.id), 'without its parts the axe sends the player elsewhere than to them');
  give('stick', 'flint', 'vine');
  expect(next('Craft.StoneAxe')?.lesson === 'hand', 'with all its parts the axe is not made by hand');
  play.panel = { kind: 'recipes', stationId: p.id };
  expect(next('Craft.StoneAxe')?.find.includes(`data-product="${sim.registry.get('stone_axe').dnaId}"`), 'in the recipes the guide does not point at the axe');
  play.panel = null;
  give('cooked_meat');
  expect(/^\.hotbar .*data-slot="\d+"/.test(next('Consume.CookedMeat')?.find ?? ''), 'the guide does not point at the meat in the backpack');
  expect(next('Wave.PowerGem')?.find === '[data-kind="wave"]', 'the guide does not point at the wave button');
  const known = all.filter((o) => !o.wave && aimOf(play, o)).length;
  expect(known >= 55, `the guide knows what to do for only ${known} of ${all.length} objectives`);
  for (const o of [...all, readObjective({ id: 'Shark', on: 'Dead', dnas: ['shark', 'baby_shark', 'coral'] }, sim.registry)]) {
    const aim = aimOf(play, o);
    if (aim?.entity) expect([-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => sim.grid.walkable(p.dna, aim.entity.cellX + dx, aim.entity.cellY + dy))), `${o.id} sends the player to a ${aim.entity.dna.id} that cannot be come near`);
  }

  // ── 5. torches ──
  give('lighted_torch');
  const torch = p.container.all().find((i) => i.dna.id === 'lighted_torch');
  command(p, { type: 'unequip', itemId: torch.id });
  const here = () => lightsOf(sim.entities.filter((e) => e.parent === p.id || Math.hypot(e.x - p.x, e.y - p.y) < 25)).filter((l) => Math.hypot(l.x - 0.5 - p.x, l.z - 0.5 - p.y) < 0.01).length;
  for (let i = 0; i < 10; i++) sim.step(DT);
  p.x += 60;
  sim.step(DT);
  const bag = here();
  command(p, { type: 'equip', itemId: torch.id, slot: -4 });
  for (let i = 0; i < 10; i++) sim.step(DT);
  expect(torch.equipped && here() === bag + 1, `the torch lights ${bag} times from the backpack and ${here()} from the hand`);
  expect(heldLookOf('torch').shape !== heldLookOf('lighted_torch').shape && lookOf('torch').shape !== lookOf('lighted_torch').shape, 'a lit torch looks like an unlit one');
}

// ── 4. the way ──
{
  const blocked = new Set(['2,0', '2,1', '2,2', '2,3']);
  const grid = { size: 9, inside: (x, y) => x >= 0 && y >= 0 && x < 9 && y < 9, walkable: (dna, x, y) => !blocked.has(`${x},${y}`) };
  const way = wayTo(grid, {}, 0, 0, 5, 0);
  expect(way[0].join() === '0,0' && !way.some((c) => blocked.has(c.join())) && Math.hypot(way.at(-1)[0] - 5, way.at(-1)[1]) < 1.5, `the way round a wall is ${way.join(' ')}`);
  expect(way.every(([x, y], i) => i === 0 || Math.max(Math.abs(x - way[i - 1][0]), Math.abs(y - way[i - 1][1])) === 1), 'the way jumps');
  const steps = stepsAlong([[0, 0], [10, 0]], 1, 0, 4);
  expect(steps.length === 4 && steps.every((s) => s.y === 0.5 && Math.abs(s.yaw - Math.PI / 2) < 1e-9), `the arrows east are ${JSON.stringify(steps)}`);
}

if (problems.length) {
  console.error(`${problems.length} problem(s):`);
  for (const q of problems) console.error(`  - ${q}`);
  process.exit(1);
}
console.log('a walk goes forward, keys push, corners join, the guide knows the next tap, a torch lights from the hand');
