// Checks what a tap does (src/taps.js) against the original's InputActions, in Node, with a clock the check moves:
//   node tools/taps-check.mjs
// A tap selects and walks; an enemy is selected and not walked into; the second tap of a double tap does the
// first action, but not a recipe; a tap beside the last pick waits 200 ms; what is gone gives way to what is there.
import { DOUBLE_TAP_MS, PICK_REACH, Taps, nearestTo } from '../src/taps.js';

const problems = [];
const expect = (what, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${what} — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};

function scene() {
  const s = { now: 0, log: [], things: [] };
  const thing = (id, x, y, dna = {}) => {
    const e = { id, x, y, gone: false, dna: { modifyHealth: 0, speed: 0, ...dna }, first: { id: 'pick' } };
    s.things.push(e);
    return e;
  };
  const near = (pt) => nearestTo(s.things.filter((e) => !e.gone), pt.x, pt.y);
  s.thing = thing;
  s.taps = new Taps({
    now: () => s.now,
    entity: (id) => s.things.find((e) => e.id === id) ?? null,
    selectable: (e) => !e.gone,
    pick: near,
    repick: near,
    first: (e) => e.first,
    act: (action, e, pt) => s.log.push(`act ${action.id} ${e.id}${action.id === 'extract' ? ` at ${pt.x},${pt.y}` : ''}`),
    tool: (pt) => (s.water && s.water(pt) ? s.tool : null),
    walk: (pt) => s.log.push(`walk ${Math.floor(pt.x)},${Math.floor(pt.y)}`),
    settled: () => s.log.push('settled'),
  });
  s.tap = (x, y) => s.taps.tap({ x, y });
  s.take = () => s.log.splice(0);
  return s;
}

// 1. a tap with nothing selected settles at once: it selects and walks to the tapped cell
{
  const s = scene();
  const tree = s.thing(7, 10, 10);
  s.tap(10.5, 10.5);
  expect('a tap on a tree selects it and walks to its cell', [s.taps.selectedId, s.take()], [tree.id, ['settled', 'walk 10,10']]);
  s.now = 5000;
  s.tap(20.2, 20.7);
  expect('a tap on bare ground far away selects nothing and walks there', [s.taps.selectedId, s.take()], [-1, ['settled', 'walk 20,20']]);
}

// 2. what moves and does harm is selected, not walked into
{
  const s = scene();
  const foe = s.thing(3, 4, 4, { modifyHealth: -2, speed: 4 });
  const tower = s.thing(4, 8, 8, { modifyHealth: -9, speed: 0 });
  const healer = s.thing(5, 12, 12, { modifyHealth: 6, speed: 4 });
  s.tap(4.5, 4.5);
  expect('a tap on an enemy selects it and does not walk', [s.taps.selectedId, s.take()], [foe.id, ['settled']]);
  s.now = 1000;
  s.tap(8.5, 8.5);
  expect('a tower does harm but does not move: walked to', [s.taps.selectedId, s.take()], [tower.id, ['settled', 'walk 8,8']]);
  s.now = 2000;
  s.tap(12.5, 12.5);
  expect('what moves and heals is walked to', [s.taps.selectedId, s.take()], [healer.id, ['settled', 'walk 12,12']]);
}

// 3. a double tap: the second tap, less than 200 ms after the first, does the first action
{
  const s = scene();
  const crate = s.thing(9, 6, 6);
  crate.first = { id: 'modify' };
  s.tap(6.5, 6.5);
  s.take();
  s.now = DOUBLE_TAP_MS - 1;
  s.tap(6.5, 6.5);
  expect('the second tap does the first action and does not walk again', s.take(), ['act modify 9']);
  s.now += DOUBLE_TAP_MS; // exactly 200 ms later: not a double tap
  s.tap(6.5, 6.5);
  expect('a tap 200 ms after the last is not a second tap: it waits', [s.take(), s.taps.waits], [[], true]);
  // a recipe is not made by a double tap, and with no action the tap settles
  const s2 = scene();
  const fire = s2.thing(1, 2, 2);
  fire.first = { id: 'recipe' };
  s2.tap(2.5, 2.5);
  s2.take();
  s2.now = 50;
  s2.tap(2.5, 2.5);
  expect('a double tap on what offers a recipe first settles instead', s2.take(), ['settled', 'walk 2,2']);
  fire.first = null;
  s2.now = 100;
  s2.tap(2.5, 2.5);
  expect('a double tap on what offers nothing settles', s2.take(), ['settled', 'walk 2,2']);
}

// 4. with something selected, a tap within a cell of the last pick waits for a second one; any other settles at once
{
  const s = scene();
  const a = s.thing(1, 5, 5);
  const b = s.thing(2, 15, 5);
  s.tap(5.5, 5.5);
  s.take();
  s.now = 1000;
  s.tap(5.5 + PICK_REACH, 5.5);
  expect('a tap one cell from the last pick waits', [s.take(), s.taps.waits], [[], true]);
  s.now = 1000 + DOUBLE_TAP_MS;
  s.taps.tick();
  expect('…still at 200 ms', s.take(), []);
  s.now = 1001 + DOUBLE_TAP_MS;
  s.taps.tick();
  expect('…and settles after 200 ms: what is nearest to it is selected, the player walks', [s.take(), s.taps.selectedId, s.taps.waits], [['settled', 'walk 6,5'], a.id, false]);
  s.now = 3000;
  s.tap(15.5, 5.5);
  expect('a tap far from the last pick settles at once', [s.take(), s.taps.selectedId], [['settled', 'walk 15,5'], b.id]);
}

// 5. what is selected and gone gives way to what is now at the point that picked it
{
  const s = scene();
  const crate = s.thing(1, 5, 5);
  s.tap(5.5, 5.5);
  s.take();
  crate.gone = true;
  const loot = s.thing(2, 5, 5);
  s.taps.tick();
  expect('the crate is gone: its loot, in the same cell, is selected', s.taps.selectedId, loot.id);
  loot.gone = true;
  s.taps.tick();
  expect('nothing left there: nothing is selected', [s.taps.selectedId, s.taps.selected(), s.take()], [-1, null, []]);
}

// 6. EntityPicker.b: the nearest within a cell; of things equally near, the last of the list
{
  const list = [{ id: 4, x: 5, y: 5 }, { id: 9, x: 5, y: 5 }, { id: 6, x: 5, y: 5 }, { id: 2, x: 6, y: 5 }];
  expect('of three things in one cell, the one with the highest id', nearestTo(list, 5.5, 5.5).id, 9);
  expect('the same whatever the order', nearestTo(list.slice().reverse(), 5.5, 5.5).id, 9);
  expect('nearer wins over a higher id', nearestTo(list, 6.4, 5.5).id, 2);
  expect('exactly one cell away is taken', nearestTo([{ id: 1, x: 5, y: 5 }], 6.5, 5.5)?.id, 1);
  expect('further than a cell is not', nearestTo([{ id: 1, x: 5, y: 5 }], 6.51, 5.5), null);
}

// 7. InputActions.e / .a: a tap that takes nothing selects the tool of the hand on the ground it works on, and
//    walks there; a second tap does its Extract at the tapped point; something under the tap comes first
{
  const s = scene();
  s.tool = { id: 50, x: 0, y: 0, gone: false, dna: { modifyHealth: 0, speed: 0 }, first: { id: 'extract' } };
  s.things.push(s.tool);
  s.tool.x = -100; // in the hand: never the nearest thing to a tap
  s.water = (pt) => pt.x >= 30;
  s.tap(20.5, 20.5);
  expect('bare ground that is not the tool\'s: nothing selected', [s.taps.selectedId, s.take()], [-1, ['settled', 'walk 20,20']]);
  s.now = 1000;
  s.tap(31.5, 20.5);
  expect('the tool\'s ground: the tool is selected, and the player walks there', [s.taps.selectedId, s.take()], [50, ['settled', 'walk 31,20']]);
  s.now = 1100;
  s.tap(31.6, 20.4);
  expect('the second tap of a double tap extracts at its own point', s.take(), ['act extract 50 at 31.6,20.4']);
  const reed = s.thing(60, 33, 20);
  s.now = 5000;
  s.tap(33.5, 20.5);
  expect('a thing under the tap is taken before the tool', [s.taps.selectedId, s.take()], [reed.id, ['settled', 'walk 33,20']]);
}

if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('a tap selects and walks, an enemy is not walked into, a double tap does the first action, a tap beside the last pick waits 200 ms, a tap on its ground selects the tool of the hand — the taps hold');
