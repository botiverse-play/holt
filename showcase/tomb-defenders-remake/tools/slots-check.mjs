// Checks the slots of the backpack in the page itself, with a real pointer in headless Chromium: the rules are
// src/slots.js (checked in Node by tools/sim-check.mjs); this is the part Node cannot see — that a click on a tile
// is a tap, that a press which moves is a drag, where a drag ends, and that the row of actions waits.
//
// The page is opened as the other tools open it (`capture=1`): it draws a frame when asked, so the clock of the
// simulation is the check's and a slow software renderer cannot turn a press into a long press.
//
//   node tools/slots-check.mjs
import { chromium } from 'playwright-core';
import { CHROME_ARGS, chromePath, servePage } from './serve.mjs';

const problems = [];
const fail = (msg) => problems.push(msg);
const site = await servePage();
const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_ARGS });
const notes = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${site.url}?capture=1&map=battle_island&play=1`);
  await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__, null, { timeout: 240000 });
  const error = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
  if (error) throw new Error(`the page did not start: ${error.split('\n')[0]}`);
  let clock = 0;
  /** The simulation runs on for that long, and the page draws what it holds. */
  const pass = async (seconds) => {
    for (let left = seconds; left > 1e-9; left -= 0.25) {
      clock += Math.min(0.25, left);
      await page.evaluate((t) => window.__renderFrame(t, 20), clock);
    }
  };
  await pass(0.25);
  await page.waitForSelector('#ui [data-kind="item"]', { timeout: 120000 });

  const items = () => page.evaluate(() => window.__play.state().items);
  const slotOf = async (id) => Number((await items()).find((i) => i.startsWith(`${id}@`))?.split('@')[1] ?? NaN);
  const countOf = async (id) => (await items()).filter((i) => i.startsWith(`${id}@`)).length;
  /** Runs the simulation on until the page holds that, for at most ten seconds of it. */
  const until = async (what, fn, arg) => {
    for (let i = 0; i < 40; i++) {
      if (await page.evaluate(fn, arg)) return;
      await pass(0.25);
    }
    // what follows needs it: the check stops here
    throw new Error(`${what}: not within ten seconds (the backpack holds ${await items()})`);
  };
  const centre = async (selector) => {
    const box = await page.locator(selector).first().boundingBox();
    if (!box) throw new Error(`no ${selector} on the page`);
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  /** A press on a tile that moves to a point and lets go; `hold` ms of stillness first (a long press). */
  const drag = async (from, to, hold = 0) => {
    const [x0, y0] = await centre(from);
    const [x1, y1] = Array.isArray(to) ? to : await centre(to);
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    if (hold) await page.waitForTimeout(hold);
    for (let i = 1; i <= 8; i++) await page.mouse.move(x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8);
    const ghost = await page.locator('.tile.ghost').count();
    await page.mouse.up();
    return ghost;
  };
  const bag = (slot) => `#ui .hotbar [data-drop="bag"][data-slot="${slot}"]`;
  const hand = '#ui .hotbar [data-drop="hand"]';

  // 1. a click on the bow's tile is a tap: it goes to the hand, with no menu in between
  const bow = await slotOf('bow');
  if (!(bow >= 0) || (await slotOf('machete')) !== -4) fail(`start: the bow is in slot ${bow}, the machete in ${await slotOf('machete')}`);
  await page.click(bag(bow));
  if (await page.locator('#ui [data-part="menu"]').count()) fail('the page still has a menu for an item');
  await until('a tap on the bow', () => window.__play.state().items.includes('bow@-4'));
  if ((await slotOf('machete')) !== bow) fail(`after the tap the machete is in slot ${await slotOf('machete')}, not where the bow was`);

  // 2. the hand's tile dragged onto an empty slot: the bow comes off into that slot; a tile follows the pointer
  const ghost = await drag(hand, bag(15));
  if (ghost !== 1) fail(`while the hand's tile is dragged ${ghost} tiles follow the pointer`);
  await until('the bow dragged off', () => window.__play.state().items.includes('bow@15'));
  if ((await items()).some((i) => i.endsWith('@-4'))) fail(`after the drag the hand still holds something (${await items()})`);
  if (await page.locator('.tile.ghost').count()) fail('the tile that followed the pointer is still there after the drag');
  // …and the click that ends a drag is not a tap: the bow stays in its slot
  await pass(1);
  if (!(await items()).includes('bow@15')) fail('letting go of a drag was taken as a tap on the slot');
  // back onto the hand by a drag
  await drag(bag(15), hand);
  await until('the bow dragged onto the hand', () => window.__play.state().items.includes('bow@-4'));

  // 3. a drag out over the world drops one arrow there; after a long press it drops the whole slot
  const arrows = await slotOf('arrow');
  const before = await countOf('arrow');
  await drag(bag(arrows), [640, 300]);
  await until('one arrow dragged out', (n) => window.__play.state().items.filter((i) => i.startsWith('arrow@')).length === n, before - 1);
  await pass(1); // …and no tap follows the drag: the rest of the slot stays
  const lying = await page.evaluate(() => window.__game.sim.entities.filter((e) => e.dna?.id === 'arrow' && e.parent < 0 && e.valid()).length);
  if (lying !== 1 || (await countOf('arrow')) !== before - 1) fail(`${lying} arrows lie on the ground and ${await countOf('arrow')} are kept after one of ${before} was dragged out`);
  await drag(bag(arrows), [640, 300], 1400);
  await until('the slot dragged out after a long press', () => !window.__play.state().items.some((i) => i.startsWith('arrow@')));

  // 4. taps add up: two clicks on three stones with nothing open drop the whole slot, half a second after the last
  await page.evaluate(() => window.__play.give('stone', 3));
  await pass(0.25);
  const stones = await slotOf('stone');
  await page.click(bag(stones));
  await page.click(bag(stones));
  await pass(0.25);
  if ((await countOf('stone')) !== 3) fail('the taps on the stones acted before their wait was over');
  await until('the taps on the stones', () => !window.__play.state().items.some((i) => i.startsWith('stone@')));

  // 5. the row of actions takes one press a second (ActionButton$a.l)
  const table = await page.evaluate(() => {
    const e = window.__game.sim.entities.find((x) => x.dna?.id === 'wood_table' && x.valid());
    return e ? [e.cellX, e.cellY] : null;
  });
  if (!table) fail('the battle map has no table');
  else {
    await page.evaluate(([x, y]) => window.__play.click(x, y), table);
    await pass(0.5);
    await page.waitForSelector('#ui .actions button[data-id="craft"]', { timeout: 60000 });
    await page.click('#ui .actions button[data-id="craft"]');
    if ((await page.evaluate(() => window.__play.state().panel)) !== 'recipes') fail('the table\'s Craft does not open its recipes');
    await pass(0.25);
    await page.click('#ui .panel button[data-kind="close"]');
    await pass(0.25);
    const waits = await page.locator('#ui .actions .card.cool').count();
    await page.click('#ui .actions button[data-id="craft"]');
    if (waits !== 1 || (await page.evaluate(() => window.__play.state().panel)) !== null) fail(`a second press of the row half a second after the first was not refused (the row shows that it waits: ${waits === 1})`);
    await pass(0.75);
    if (await page.locator('#ui .actions .card.cool').count()) fail('the row of actions still waits after more than a second');
    await page.click('#ui .actions button[data-id="craft"]');
    if ((await page.evaluate(() => window.__play.state().panel)) !== 'recipes') fail('after its wait the row does not take a press');
  }
  if (errors.length) fail(`the console shows ${errors[0].slice(0, 200)}`);
  notes.push('a tap equips, a drag takes off and puts on, a drag out drops one — the whole slot after a long press —, taps add up, the row of actions waits a second');
} catch (err) {
  fail(`stopped — ${String(err?.message ?? err).split('\n').slice(0, 4).join(' / ')}`);
} finally {
  await browser.close();
  await site.close();
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const x of problems) console.log(`  - ${x}`);
  process.exit(1);
}
console.log(`the slots in the page: ${notes.join('; ')} — the slots hold`);
