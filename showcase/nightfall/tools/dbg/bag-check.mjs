// Probe for the pack and the armor slot:
//   bag    — a hide bag is crafted from hide and rope, and using it from the pack adds four slots (twelve → twenty-four
//            at most); what the pack holds stays where it was; the added slots take and drop things like the first
//            twelve; a fourth bag is refused and kept
//   armor  — armor is worn from the pack into the armor slot (the slot it was in takes what was worn), soaks up 30 %
//            of a blow there, comes off with a click on the slot, and stays in the pack when the pack is full; armor
//            lying in the pack still soaks up blows, as it did before
//   saves  — a grown pack and worn armor come back with a saved run
//   ui     — the second row of slots and the armor slot answer real clicks
// Usage: node tools/dbg/bag-check.mjs [--html other-build.html] [--shots]   (after node build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import fs from 'node:fs';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const shots = process.argv.includes('--shots');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const base = pathToFileURL(html).href;
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const step = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    check(false, name, `threw: ${String(err.message).split('\n')[0]}`);
  }
};
const shot = async (name) => {
  if (!shots) return;
  fs.mkdirSync('out/dbg', { recursive: true });
  await page.screenshot({ path: `out/dbg/bag-${name}.png` });
};

const open = async (query = '?autostart=1&lang=en') => {
  await page.goto(base + query);
  await page.waitForFunction(() => window.__game && window.__game.player && window.__game.world);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    window.__ff = false;
    g.nightSpawned = 999; // no wave
  });
};
const ff = (seconds) => page.evaluate((s) => {
  window.__ff = true;
  const g = window.__game;
  for (let i = 0; i < Math.round(s * 60); i++) g.step(1 / 60, g.clock.simTimeMs + i * (1000 / 60));
  window.__ff = false;
}, seconds);
const click = async (x, y) => {
  await page.mouse.click(x, y);
  await page.waitForTimeout(250);
};
// The pack as the player sees it: how many slots, and what is in each.
const pack = () => page.evaluate(() => {
  const g = window.__game;
  return { n: g.player.inv.length, items: g.player.inv.map((s) => (s ? `${s.itemId}x${s.count}` : '-')).join(' '), armor: g.player.armor ? `${g.player.armor.itemId}@${g.player.armor.durability01.toFixed(3)}` : null, toast: g.lastToast };
});
// Give the materials and craft `id`; returns whether the pack got it.
const craft = (id, cost) => page.evaluate(([item, mats]) => {
  const g = window.__game;
  for (const [m, n] of Object.entries(mats)) g.debug.give(m, n);
  g.debug.craft(item);
  return g.countItem(item);
}, [id, cost]);
const useItem = (id) => page.evaluate((item) => {
  const g = window.__game;
  const i = g.player.inv.findIndex((s) => s && s.itemId === item);
  g.useSlot(i);
  return i;
}, id);
// One blow of 10 on the survivor: what it took off, and from which armor.
const blow = () => page.evaluate(() => {
  const g = window.__game;
  const p = g.player;
  const before = p.hp;
  const worn = p.armor ? p.armor.durability01 : null;
  const inBag = p.inv.find((s) => s && s.itemId === 'hide_armor');
  const bagBefore = inBag ? inBag.durability01 : null;
  g.hurtPlayer(10, p.x + 60, p.y);
  return { lost: +(before - p.hp).toFixed(2), worn: worn === null ? null : +worn.toFixed(3), wornAfter: p.armor ? +p.armor.durability01.toFixed(3) : null, bag: bagBefore === null ? null : +bagBefore.toFixed(3), bagAfter: inBag ? +inBag.durability01.toFixed(3) : null };
});

// An icon with nothing to show must be hidden: an image with no frame is drawn as the whole atlas.
const strayIcons = () => page.evaluate(() => {
  const g = window.__game;
  const ui = g.ui;
  const inv = g.player.inv;
  const stray = [];
  for (let i = 12; i < 24; i++) if (ui.slots[i]?.icon.visible && !inv[i]) stray.push(`slot ${i}`);
  if (ui.armorIcon?.visible && !g.player.armor) stray.push('armor');
  return stray;
});

await step('a fresh pack has twelve slots', async () => {
  await open();
  const r = await pack();
  check((await strayIcons()).length === 0 && r.n === 12 && r.items.split(' ').length === 12 && r.items.startsWith('corn_seedsx3') && r.items.split(' ').slice(1).every((x) => x === '-') && r.armor === null, 'a fresh pack has twelve slots', JSON.stringify(r));
});

await step('a hide bag is crafted and adds four slots', async () => {
  await open();
  const got = await craft('bag', { hide: 2, rope: 1 });
  await page.evaluate(() => { const g = window.__game; g.debug.give('log', 3); g.debug.give('axe', 1); });
  const before = await pack();
  const i = await useItem('bag');
  const after = await pack();
  const stray = await strayIcons();
  const kept = before.items.split(' ').every((s, k) => k === i || s === after.items.split(' ')[k]);
  check(stray.length === 0 && got === 1 && before.n === 12 && after.n === 16 && after.items.split(' ')[i] === '-' && kept && after.items.includes('logx3') && after.items.includes('axex1') && after.toast === 'The pack holds 16 slots now',
    'a hide bag is crafted and adds four slots; the rest of the pack stays where it was', `crafted ${got}; ${before.n} → ${after.n}; ${after.items}`);
});

await step('three bags make twenty-four slots; a fourth is refused and kept', async () => {
  await open();
  const sizes = [];
  for (let k = 0; k < 4; k++) {
    await craft('bag', { hide: 2, rope: 1 });
    await useItem('bag');
    sizes.push(await page.evaluate(() => ({ n: window.__game.player.inv.length, bags: window.__game.countItem('bag'), toast: window.__game.lastToast })));
  }
  check(sizes.map((s) => s.n).join() === '16,20,24,24' && sizes[3].bags === 1 && sizes[3].toast === 'The pack cannot grow any more',
    'three bags make twenty-four slots; a fourth is refused and kept', JSON.stringify(sizes));
});

await step('the added slots take and drop things like the first twelve', async () => {
  await open();
  await craft('bag', { hide: 2, rope: 1 });
  await useItem('bag');
  const r = await page.evaluate(() => {
    const g = window.__game;
    for (const id of ['log', 'rock', 'grass', 'flint', 'twigs', 'berries', 'clay', 'ore', 'planks', 'rope', 'arrows']) g.debug.give(id, 1); // the first twelve slots are full
    const left = g.debug.give('hide', 5); // so the hide goes to the first added slot, and nothing is left over
    const at = g.player.inv.findIndex((s) => s && s.itemId === 'hide');
    const dropped = g.dropSlot(at);
    return { left, at, dropped, onGround: g.ground.filter((x) => x.id === 'hide' && !x.gone).length, still: g.countItem('hide') };
  });
  check(r.left === 0 && r.at === 12 && r.dropped === true && r.onGround === 1 && r.still === 0, 'the added slots take and drop things like the first twelve', JSON.stringify(r));
  // A click on the first slot of the second row puts the tool there in hand.
  await page.evaluate(() => { const g = window.__game; g.debug.give('axe', 1); g.player.inv[12] = g.player.inv[g.player.inv.findIndex((s) => s && s.itemId === 'axe')]; g.player.inv[g.player.inv.findIndex((s, k) => s && s.itemId === 'axe' && k !== 12)] = null; });
  await click(307 + 25, 604 + 25);
  const hand = await page.evaluate(() => ({ hand: window.__game.player.hand, slots: window.__game.player.inv.length }));
  const stray = await strayIcons();
  check(stray.length === 0 && hand.hand === 12 && hand.slots === 16, 'a click on a slot of the second row takes what is in it', `${JSON.stringify(hand)} stray ${JSON.stringify(stray)}`);
  await shot('grown');
});

await step('armor is worn from the pack into the armor slot', async () => {
  await open();
  await craft('hide_armor', { hide: 3, rope: 1 });
  const before = await pack();
  await useItem('hide_armor');
  const after = await pack();
  check(before.items.includes('hide_armor') && after.armor === 'hide_armor@1.000' && !after.items.includes('hide_armor') && after.toast === 'Armor on',
    'armor is worn from the pack into the armor slot', `${before.items} → ${after.items} | armor ${after.armor}`);
  const stray = await strayIcons();
  const b = await blow();
  check(stray.length === 0 && Math.abs(b.lost - 7) < 0.01 && Math.abs(b.wornAfter - (1 - 1 / 24)) < 0.002, 'worn armor soaks up 30 % of a blow and wears', JSON.stringify(b));
  const r = await page.evaluate(() => { const g = window.__game; return { ok: g.unequipArmor(), armor: g.player.armor, inPack: g.countItem('hide_armor') }; });
  check(r.ok === true && r.armor === null && r.inPack === 1, 'a click on the armor slot takes the armor off', JSON.stringify(r));
  const c = await blow();
  check(Math.abs(c.lost - 7) < 0.01 && Math.abs(c.bagAfter - (1 - 2 / 24)) < 0.002, 'armor lying in the pack still soaks up blows', JSON.stringify(c));
});

await step('wearing a second armor puts the first back in the pack', async () => {
  await open();
  await craft('hide_armor', { hide: 3, rope: 1 });
  await useItem('hide_armor');
  await page.evaluate(() => { const g = window.__game; g.player.armor.durability01 = 0.5; });
  await craft('hide_armor', { hide: 3, rope: 1 });
  const i = await useItem('hide_armor');
  const r = await page.evaluate((slot) => { const g = window.__game; const s = g.player.inv[slot]; return { worn: g.player.armor?.durability01, back: s ? `${s.itemId}@${s.durability01}` : null }; }, i);
  check(r.worn === 1 && r.back === 'hide_armor@0.5', 'wearing a second armor puts the first back in the pack', JSON.stringify(r));
});

await step('armor stays on when the pack is full', async () => {
  await open();
  await craft('hide_armor', { hide: 3, rope: 1 });
  await useItem('hide_armor');
  await page.evaluate(() => { const g = window.__game; for (let k = 0; k < 12; k++) g.debug.give(['log', 'rock', 'grass', 'flint', 'twigs', 'berries', 'clay', 'ore', 'planks', 'rope', 'arrows', 'hide'][k], 2); });
  const r = await page.evaluate(() => { const g = window.__game; return { ok: g.unequipArmor(), armor: !!g.player.armor, full: g.player.inv.every(Boolean), toast: g.lastToast }; });
  check(r.ok === false && r.armor === true && r.full === true && r.toast === 'The bag is full: the rest is on the ground', 'armor stays on when the pack is full', JSON.stringify(r));
  // A real click on the armor slot (beside the hotbar) takes it off when there is room.
  await page.evaluate(() => { const g = window.__game; g.dropSlot(11); });
  await click(992 + 25, 660 + 25);
  const c = await page.evaluate(() => ({ armor: window.__game.player.armor, inPack: window.__game.countItem('hide_armor') }));
  check(c.armor === null && c.inPack === 1, 'a real click on the armor slot takes the armor off', JSON.stringify(c));
  await shot('armor');
});

await step('a grown pack and worn armor come back with a saved run', async () => {
  await open();
  await page.evaluate(() => localStorage.clear());
  await open();
  await craft('bag', { hide: 2, rope: 1 });
  await useItem('bag');
  await craft('bag', { hide: 2, rope: 1 });
  await useItem('bag');
  await craft('hide_armor', { hide: 3, rope: 1 });
  await useItem('hide_armor');
  await page.evaluate(() => { const g = window.__game; g.player.armor.durability01 = 0.75; g.debug.give('log', 4); g.saveRun(); });
  const before = await pack();
  await open();
  const after = await pack();
  check(after.n === 20 && after.items === before.items && after.armor === 'hide_armor@0.750', 'a grown pack and worn armor come back with a saved run', `${before.n} slots ${before.items} | ${after.n} slots ${after.items} | armor ${after.armor}`);
});

check(problems.length === 0, 'no page errors', problems.slice(0, 3).join(' | ') || 'none');
await browser.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
