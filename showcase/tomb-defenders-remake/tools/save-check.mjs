// Checks the saved games (src/saves.js, src/sim/save.js; docs/original-behaviour.md §7j).
//
//   node tools/save-check.mjs [--node]     (--node: the first half only, no browser)
//
// In Node, on the battle map and on a story map: a game is written as a `.dl` sheet, small enough for the browser's
// storage, and read back: the same things in the same places with the same life, holding the same items, on the
// same cells; it runs on; the wave that was on is not called twice. A sheet that is broken, edited or of another map
// is no game; the copy before it is. A full storage is told, not thrown. The menu goes on, resets, and starts battles anew.
// In the page: a game is there again after a refresh, with its backpack and its objectives; 200 seconds write it; the
// menu's battle is a new one; the Story dialog goes on and resets; a tool's query (a seed) keeps nothing.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { TEXT, actionsOf, readMenu } from '../src/menu.js';
import { AUTOSAVE, Saves } from '../src/saves.js';
import { isSave, loadSimulation, saveSimulation } from '../src/sim/save.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';
import { CHROME_ARGS, chromePath, servePage } from './serve.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(root, 'data', `${n}.dl`), 'utf8')])));
const problems = [];
const expect = (ok, msg) => {
  if (!ok) problems.push(msg);
};
const run = (sim, seconds) => {
  for (let i = 0; i < seconds * 60; i++) sim.step(1 / 60);
};
const storage = (full = false) => {
  const map = new Map();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      if (full) throw new Error('QuotaExceededError');
      map.set(k, v);
    },
    removeItem: (k) => map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
};
const KEY = (map) => `tomb-defenders-remake:save:${map}`;
const items = (sim) => sim.player.container.all().map((i) => `${i.id}:${i.dna.id}@${i.slot}`).sort().join(' ');

// ───────────────────────────── there and back ─────────────────────────────
let storySheet = null;
for (const [map, seconds] of [['battle_island', 45], ['archipelago', 10]]) {
  const sim = createSimulation(sheets, map, { player: true });
  run(sim, seconds);
  const p = sim.player;
  p.health = 123.456;
  sim.give(p, sim.spawn(sim.registry.get('wood_log'), p.x, p.y));
  const disk = storage();
  const saves = new Saves(disk);
  expect(!saves.has(map), `${map}: there is a game before one is saved`);
  expect(saves.save(sim, ['one']), `${map}: the game cannot be saved: ${saves.failed}`);
  expect(saves.has(map), `${map}: the saved game is not there`);
  const text = disk.map.get(KEY(map)) ?? '';
  expect(text.startsWith('# stage-save') && /\nformat : "stage-save"/.test(text) && /\nthings :/.test(text), `${map}: what is stored is not a .dl sheet`);
  expect(text.length < 1.2e6, `${map}: the sheet is ${text.length} characters long`);
  if (map === 'archipelago') storySheet = text;
  const back = saves.load(sheets, map);
  expect(back !== null, `${map}: the saved game does not load`);
  if (!back) continue;
  const again = back.sim;
  expect(isDeepStrictEqual(back.objectives, ['one']), `${map}: the objectives come back as ${JSON.stringify(back.objectives)}`);
  expect(isDeepStrictEqual(saveSimulation(again), saveSimulation(sim)), `${map}: the game that comes back is not the one that was saved`);
  expect(again.time === sim.time && again.state.waveIndex === sim.state.waveIndex && again.hour === sim.hour, `${map}: the clock or the wave is another`);
  expect(again.player?.id === p.id && again.player.x === Math.round(p.x * 1000) / 1000 && again.player.health === 123.456, `${map}: the player is not where it was, or not as hurt`);
  expect(items(again) === items(sim) && items(sim).includes('wood_log'), `${map}: the backpack held ${items(sim)}, now ${items(again)}`);
  let cells = 0;
  for (let y = 0; y < sim.size; y++) for (let x = 0; x < sim.size; x++) if (sim.grid.dnaAt(x, y)?.dnaId !== again.grid.dnaAt(x, y)?.dnaId) cells++;
  expect(cells === 0, `${map}: ${cells} cells are taken by something else`);
  expect([...sim.counts].every(([dna, n]) => (again.counts.get(again.registry.get(dna.id)) ?? 0) === n), `${map}: the counts the population caps use are others`);
  const first = again.nextId;
  expect(again.spawn(again.registry.get('wood_log'), 1, 1).id === first && ![...again.entities].slice(0, -1).some((e) => e.id === first), `${map}: a new thing gets a number that is taken`);
  // …and it goes on; what is left of the wave comes once
  const spawned = (s, from) => s.events.filter((e) => e.type === 'spawn' && e.seq >= from).length;
  const at = [sim.eventSeq, again.eventSeq];
  const enemies = again.entities.filter((e) => e.waveFlag && e.dna.speed > 0).map((e) => [e, e.x, e.y]);
  run(sim, 15);
  run(again, 15);
  const called = [spawned(sim, at[0]), spawned(again, at[1])];
  expect(called[0] === called[1], `${map}: the wave calls ${called[0]} more, after loading ${called[1]}`);
  if (map === 'battle_island') {
    expect(enemies.length > 0 && enemies.some(([e, x, y]) => e.x !== x || e.y !== y), `${map}: after loading, none of ${enemies.length} enemies moves`);
    expect(!again.events.some((e) => e.type === 'battleStart'), `${map}: loading starts the battle again`);
  }
}

// ───────────────────────────── broken, edited, full ─────────────────────────────
{
  const sim = createSimulation(sheets, 'battle_island', { player: true });
  const disk = storage();
  const saves = new Saves(disk);
  run(sim, 3);
  saves.save(sim);
  const early = sim.time;
  run(sim, 3);
  saves.save(sim);
  const key = KEY('battle_island');
  const text = disk.map.get(key);
  disk.map.set(key, text.slice(0, text.length / 2));
  expect(saves.load(sheets, 'battle_island')?.sim.time === early, 'with the last sheet broken, the one before it does not load');
  expect(saves.load(sheets, 'coast') === null, 'a map without a game has one');
  disk.map.set(KEY('coast'), text);
  expect(saves.load(sheets, 'coast') === null, "another map's game loads");
  const data = saveSimulation(sim);
  expect(isSave(data), 'a game is not taken for one');
  expect(!isSave({ ...data, things: { ...data.things, x: data.things.x.slice(1) } }), 'a column that is too short is let in');
  expect(!isSave({ ...data, things: { ...data.things, record: data.things.record.map(() => 999) } }), 'a record that is not listed is let in');
  const arrow = data.records.indexOf('arrow');
  const other = loadSimulation(sheets, { ...data, records: data.records.map((r, i) => (i === arrow ? 'no_such_record' : r)) });
  expect(arrow >= 0 && other.player !== null && !other.entities.some((e) => e.dna.id === 'arrow'), 'a record the sheets do not have breaks the game');
  const full = new Saves(storage(true));
  expect(full.save(sim) === false && full.failed !== null, 'a full storage is not told');
  sim.over = true;
  saves.save(sim);
  expect(!saves.has('battle_island'), 'a battle that is over is kept');
}

// ───────────────────────────── the menu ─────────────────────────────
{
  const menu = readMenu(sheets);
  const entry = (tag) => menu.entries.find((e) => e.tag === tag);
  const saves = new Saves(storage());
  const labels = () => actionsOf(entry('fortress'), sheets, menu, undefined, saves).map((a) => a.label).join(' ');
  expect(labels() === TEXT.start.zh, `without a game the Story dialog offers "${labels()}"`);
  saves.save(createSimulation(sheets, 'archipelago', { player: true, generate: false }));
  expect(labels() === `${TEXT.resume.zh} ${TEXT.reset.zh}`, `with a game the Story dialog offers "${labels()}"`);
  expect(actionsOf(entry('battle'), sheets, menu, undefined, saves)[0].fresh === 'battle_island', "the menu's battle does not start anew");
}
if (problems.length === 0) console.log(`in Node: a battle and a story game come back as they were (the story's sheet is ${Math.round(storySheet.length / 1000)} thousand characters); broken, edited and full are handled`);

// ───────────────────────────── the page ─────────────────────────────
if (!args.includes('--node')) {
  const site = await servePage();
  const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_ARGS });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    page.setDefaultNavigationTimeout(180000); // the story's page is long in loading on a busy machine
    const consoleErrors = [];
    page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    const started = async (what) => {
      await page.waitForFunction((name) => window[name] || window.__RENDER_ERROR__, what, { timeout: 180000 });
      const error = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
      if (error) throw new Error(`the page did not start: ${error.split('\n')[0]}`);
    };
    const look = () => page.evaluate(() => ({ time: window.__play.state().time, items: window.__play.state().items.sort().join(' '), done: window.__game.objectives?.progress[0] ?? -1 }));
    const stored = (map) => page.evaluate((k) => localStorage.getItem(k) !== null, KEY(map));
    const battle = `${site.url}?map=battle_island&w=320&h=180`;

    // a refresh goes on
    await page.goto(battle);
    await started('__play');
    await page.waitForFunction(() => window.__game.objectives?.next, null, { timeout: 60000 });
    await page.evaluate(() => {
      window.__play.give('wood_log', 3);
      window.__sim.advance(20);
      const o = window.__game.objectives.next;
      window.__game.sim.emit('objective', o.on, o.dnaIds[0] ?? 0);
    });
    await page.waitForFunction(() => window.__game.objectives.progress[0] > 0, null, { timeout: 60000 });
    const before = await look();
    await page.reload();
    await started('__play');
    await page.waitForFunction(() => window.__game.objectives, null, { timeout: 60000 });
    const after = await look();
    expect(after.time >= before.time && before.time >= 19.9, `after a refresh the battle is at ${after.time.toFixed(1)} s, it was at ${before.time.toFixed(1)} s`);
    expect(after.items === before.items && before.items.includes('wood_log'), `the backpack held ${before.items}, after a refresh ${after.items}`);
    expect(after.done === before.done, `${before.done} objectives were complete, after a refresh ${after.done}`);

    // 200 seconds of play write it, with nobody leaving the page
    await page.evaluate((k) => localStorage.removeItem(k), KEY('battle_island'));
    await page.evaluate((seconds) => {
      window.__game.sim.time += seconds - 50;
    }, AUTOSAVE);
    const then = await page.evaluate(() => window.__game.sim.time);
    await page.waitForFunction((t) => window.__game.sim.time > t + 0.05, then, { timeout: 120000 }); // a frame or two later
    expect(!(await stored('battle_island')), 'the game is written before 200 seconds are over');
    await page.evaluate(() => {
      window.__game.sim.time += 50;
    });
    await page.waitForFunction((k) => localStorage.getItem(k) !== null, KEY('battle_island'), { timeout: 120000 }).catch(() => problems.push('200 seconds of play do not write the game'));

    // 「再来一局」 is a new game, and so is what a refresh then finds
    await page.evaluate(() => window.__sim.restart());
    const fresh = await look();
    expect(fresh.time < 10 && !fresh.items.includes('wood_log'), `a new battle starts at ${fresh.time} s with ${fresh.items}`);
    await page.reload();
    await started('__play');
    const refreshed = await look();
    expect(refreshed.time < 60 && !refreshed.items.includes('wood_log'), 'a refresh after a new battle brings the old one back');

    // the menu's battle starts anew
    await page.evaluate(() => window.__play.give('wood_log', 2));
    await page.goto(site.url);
    await started('__menu');
    expect(await stored('battle_island'), 'leaving the battle does not write it');
    await page.evaluate(() => {
      window.__menu.tap('battle');
      window.__menu.press({ kind: 'go' });
    });
    await started('__play');
    expect(!(await look()).items.includes('wood_log'), "the menu's battle goes on with the old one");

    // the story: go on, reset
    await page.goto(site.url);
    await started('__menu');
    await page.evaluate(([k, text]) => localStorage.setItem(k, text), [KEY('archipelago'), storySheet]);
    const dialog = () => page.evaluate(() => window.__menu.state().buttons.map((b) => b.text).join(' '));
    await page.evaluate(() => window.__menu.tap('fortress'));
    expect((await dialog()) === '继续游戏 重新开始 关闭', `with a game the Story dialog shows ${await dialog()}`);
    await page.goto(`${site.url}?map=archipelago&w=320&h=180`);
    await started('__play');
    const went = await page.evaluate(() => ({ ...window.__play.state().player, time: window.__play.state().time, things: window.__game.sim.entities.length }));
    expect(went.time >= 10 && Math.abs(went.health - 123) < 5, `the story goes on at ${went.time.toFixed(1)} s with health ${went.health}`);
    await page.goto(site.url);
    await started('__menu');
    await page.evaluate(() => {
      window.__menu.tap('fortress');
      window.__menu.press({ kind: 'reset' });
    });
    expect((await page.textContent('#ui .mdialog p')) === TEXT.resetConfirm.zh && (await dialog()) === '重新开始 取消', `「重新开始」 asks nothing: ${await dialog()}`);
    await page.evaluate(() => window.__menu.press({ kind: 'reset-no' }));
    expect(await stored('archipelago'), '「取消」 throws the game away');
    await page.evaluate(() => {
      window.__menu.press({ kind: 'reset' });
      window.__menu.press({ kind: 'reset-yes' });
    });
    expect(!(await stored('archipelago')) && (await dialog()) === '开始游戏 关闭', `after the reset the dialog shows ${await dialog()}`);

    // a tool's query keeps nothing
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${battle}&seed=1`);
    await started('__play');
    await page.goto(site.url);
    await started('__menu');
    expect(!(await stored('battle_island')), 'a run with a seed is written down');
    expect(consoleErrors.length === 0, `the console shows ${consoleErrors[0]?.slice(0, 200)}`);
    if (problems.length === 0) console.log(`the page: a refresh goes on at ${after.time.toFixed(0)} s with the same backpack; ${AUTOSAVE} s write the game; the menu goes on, resets and starts battles anew`);
  } catch (err) {
    problems.push(`the page check stopped: ${String(err?.message ?? err).split('\n')[0]}`);
  } finally {
    await browser.close();
    await site.close();
  }
}

if (problems.length) {
  for (const p of problems) console.error(`save-check: ${p}`);
  process.exit(1);
}
console.log('saved games hold');
