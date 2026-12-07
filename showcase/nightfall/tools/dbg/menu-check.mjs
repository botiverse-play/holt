// Probe for the main menu (2026-12-06): the title is the menu — what there is to go on with, a way to start over,
// and the way to the levels, the islands, the settings and the help.
//   first    — with nothing saved, Continue says so and does nothing, New game starts a run on day 1, Enter starts it too
//   save     — a saved run: Continue names it and goes on with it; New game asks first, Back keeps the save, Start
//              over replaces it
//   pages    — Levels, Free play, Settings and How to play open from the menu and come back to it (button, Escape)
//   levels   — a locked level says so and does nothing; an open one starts at once, on its own map and first step
//   islands  — a click on an island starts a free-play run there
//   settings — the volume steps, the sound switch and the language are changed from the menu and remembered
//   pause    — pause → Menu → the first button goes back to the run in hand
// Usage: bun tools/dbg/menu-check.mjs [--html other-build.html] [--shots]   (after bun build.mjs)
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
  await page.screenshot({ path: `out/dbg/menu-${name}.png` });
};

const SAVE_KEY = 'nightfall-v4-save';
const LEVEL_KEY = 'nightfall-v4-levels';
const SETTINGS_KEY = 'nightfall-v4-settings';

// Load the page. Real time passes between the scripted steps; stop it from advancing the world (the game only steps
// while `__ff` is set), so that nothing happens that the script did not ask for.
const open = async (query = '', { wipe = false } = {}) => {
  await page.goto(base + query);
  await page.waitForFunction(() => window.__game && window.__game.player && window.__game.world);
  // The engine attaches its input and draws its first frames after the scene is made: wait until it is running, or a
  // click right after the load is lost.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    window.__ff = false;
  });
  if (wipe) {
    await page.evaluate(() => localStorage.clear());
    await open(query);
  }
};
const ff = (seconds) => page.evaluate((s) => {
  window.__ff = true;
  const g = window.__game;
  for (let i = 0; i < Math.round(s * 60); i++) g.step(1 / 60, g.clock.simTimeMs + i * (1000 / 60));
  window.__ff = false;
}, seconds);
// The dialog that is up: its kind, where it steps back to, and the texts in it, in order.
const modal = () => page.evaluate(() => {
  const g = window.__game;
  if (!g.modal) return null;
  const box = g.modal.root.list[1];
  return {
    kind: g.modal.kind, back: g.modal.back ?? null, mode: g.mode,
    texts: box.list.filter((c) => c.text !== undefined).map((c) => c.text),
    buttons: g.modal.buttons.map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h })),
    // the large buttons (a container whose first part is the panel): their fill colour and their texts
    cells: box.list.filter((c) => c.list && c.list[0] && c.list[0].fillColor !== undefined).map((c) => ({ fill: c.list[0].fillColor, texts: c.list.filter((p) => p.text !== undefined).map((p) => p.text) })),
  };
});
const state = () => page.evaluate(() => {
  const g = window.__game;
  return {
    mode: g.mode, modal: g.modal?.kind ?? null, day: g.day, level: g.levelId, map: g.mapId, started: g.started,
    pack: g.player.inv.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' '), toast: g.lastToast ?? null,
    save: localStorage.getItem('nightfall-v4-save') !== null, search: window.location.search,
  };
});
// A real click on the k-th button of the dialog that is up.
const press = async (k) => {
  const m = await modal();
  if (!m || !m.buttons[k]) throw new Error(`no button ${k} on ${m?.kind}`);
  await page.mouse.click(m.buttons[k].x, m.buttons[k].y);
  await page.waitForTimeout(250);
};
const key = async (code) => {
  await page.keyboard.press(code);
  await page.waitForTimeout(250);
};
// A navigation started from inside the page (a button that loads a level or an island): wait for the new page.
const afterNav = async (fn, match) => {
  try { await fn(); } catch { /* the page went away under the call */ }
  await page.waitForFunction((m) => window.__game && window.__game.player && new RegExp(m).test(window.location.search), match, { timeout: 8000 });
  await page.waitForTimeout(250);
};
// A saved free-play run with something in the pack that a fresh one does not have.
const makeSave = async () => {
  await open('?autostart=1&lang=en', { wipe: true });
  await page.evaluate(() => { const g = window.__game; g.debug.give('log', 3); });
  await ff(1);
  const saved = await page.evaluate(() => window.__game.saveRun());
  if (!saved) throw new Error('the run did not save');
  await open('?lang=en');
};

// =================================================================== nothing saved
await step('with nothing saved, Continue says so and does nothing; New game starts a run', async () => {
  await open('?lang=en', { wipe: true });
  const m = await modal();
  await shot('first');
  const labels = m.cells.map((c) => c.texts[0]).join('|');
  check(m?.kind === 'title' && m.mode === 'title' && m.buttons.length === 7 && labels === 'Continue|New game|Levels|Free play|Settings|How to play' && /中文/.test(m.texts[5]),
    'the menu is up before a run, with its six buttons and the language switch', `${m?.kind}, ${m?.buttons.length} buttons: ${labels} / ${m?.texts[5]}`);
  check(m.cells[0].texts[1] === 'No saved run yet' && m.cells[0].fill === 0xa9a394 && m.cells[1].fill === 0x74b559 && m.cells[2].texts[1] === '0 of 5 held',
    'Continue is closed, New game is the way on, and Levels says how many are held', `"${m.cells[0].texts[1]}", "${m.cells[2].texts[1]}", fills ${m.cells.slice(0, 2).map((c) => c.fill.toString(16))}`);
  await press(0);
  const s0 = await state();
  check(s0.mode === 'title' && s0.modal === 'title' && s0.toast === 'There is no saved run yet', 'a click on Continue says there is nothing to go on with', JSON.stringify({ mode: s0.mode, toast: s0.toast }));
  await press(1);
  const s1 = await state();
  check(s1.mode === 'play' && s1.modal === null && s1.day === 1 && s1.started && !s1.save, 'New game starts a run on day 1', JSON.stringify(s1));
  await open('?lang=en', { wipe: true });
  await key('Enter');
  const s2 = await state();
  check(s2.mode === 'play' && s2.modal === null, 'Enter on the menu starts a run too', JSON.stringify({ mode: s2.mode, modal: s2.modal }));
});

// =================================================================== a saved run
await step('a saved run: Continue names it and goes on with it; New game asks first', async () => {
  await makeSave();
  const m = await modal();
  await shot('saved');
  check(m?.kind === 'title' && /^Day 1 · Lv 1 · /.test(m.cells[0].texts[1]) && m.cells[0].fill === 0x74b559 && m.cells[1].fill === 0xcfc8b6, 'the menu names the saved run on Continue', `"${m?.cells[0].texts[0]}" / "${m?.cells[0].texts[1]}"`);
  await press(1); // New game
  const c = await modal();
  await shot('confirm');
  check(c?.kind === 'confirm' && c.back === 'title' && /The saved run on .* \(day 1, level 1\) will be gone\./.test(c.texts[1]) && c.buttons.length === 2, 'New game says what it replaces, and asks', `${c?.kind}: ${c?.texts.join(' | ')}`);
  await press(1); // the way back
  const back = await modal();
  const kept = await state();
  check(back?.kind === 'title' && kept.save && kept.mode === 'title', 'the way back keeps the save', `${back?.kind}, saved ${kept.save}`);
  await press(1);
  await press(0); // Start over
  const s = await state();
  check(s.mode === 'play' && s.modal === null && s.day === 1 && !s.save && !/log/.test(s.pack), 'Start over begins a fresh run and the save is gone', JSON.stringify(s));
  await makeSave();
  await press(0); // Continue
  const r = await state();
  check(r.mode === 'play' && r.modal === null && /logx3/.test(r.pack) && r.save, 'Continue goes on with the saved run, pack and all', JSON.stringify(r));
});

// =================================================================== the pages of the menu
await step('Levels, Free play, Settings and How to play open from the menu and come back to it', async () => {
  await open('?lang=en', { wipe: true });
  await press(2);
  const lv = await modal();
  await shot('levels');
  check(lv?.kind === 'levels' && lv.back === 'title' && lv.buttons.length === 6 && /Lone Isle/.test(lv.texts[2]) && /The Hunt/.test(lv.texts[6]), 'Levels opens the list of the five levels', `${lv?.kind}: ${lv?.texts.join(' | ')}`);
  await key('Escape');
  check((await modal())?.kind === 'title', 'Escape steps back from Levels to the menu', '');
  await press(3);
  const mp = await modal();
  await shot('maps');
  check(mp?.kind === 'maps' && mp.back === 'title' && mp.buttons.length === 6 && mp.texts.length >= 8, 'Free play opens the list of the islands', `${mp?.kind}: ${mp?.texts.join(' | ')}`);
  await press(0); // Back
  check((await modal())?.kind === 'title', 'Back steps back from Free play to the menu', '');
  await press(4);
  const st = await modal();
  await shot('settings');
  // The save rows are on every settings page; "Save now" and "Clear and restart" need a free-play run in hand.
  // Full screen and Add to Home screen are on every settings page too (the phone step); there is no stick row any more.
  const stText = st?.texts.join(' ') ?? '';
  check(st?.kind === 'settings' && st.back === 'title' && st.buttons.length === 10 && /Volume/.test(st.texts[3]) && /100%/.test(st.texts[4]) && /Export save/.test(stText) && /Import save/.test(stText)
    && /Full screen/.test(stText) && /Add to Home screen/.test(stText) && !/Touch stick/.test(stText) && !/Save now/.test(stText),
    'Settings opens from the menu, with a volume, the save rows and without the rows that need a run in hand', `${st?.kind}: ${st?.texts.join(' | ')}`);
  await key('Escape');
  check((await modal())?.kind === 'title', 'Escape steps back from Settings to the menu', '');
  await press(5);
  const hp = await modal();
  check(hp?.kind === 'help' && hp.back === 'title', 'How to play opens from the menu', `${hp?.kind}`);
  await press(0);
  check((await modal())?.kind === 'title', 'Back steps back from How to play to the menu', '');
});

// =================================================================== the levels
await step('a locked level says so; an open one starts at once', async () => {
  await open('?lang=en', { wipe: true });
  await press(2);
  await press(2); // the second level
  const s0 = await state();
  check(s0.modal === 'levels' && s0.level === null && s0.toast === 'Finish the level before it first' && !/level=/.test(s0.search), 'a locked level says so and does nothing', JSON.stringify(s0));
  await page.evaluate((k) => localStorage.setItem(k, '["isle"]'), LEVEL_KEY);
  await open('?lang=en');
  await press(2);
  await afterNav(() => press(2), 'level=coast');
  const s1 = await page.evaluate(() => { const g = window.__game; return { mode: g.mode, modal: g.modal?.kind ?? null, level: g.debug.level(), view: g.debug.objective(), search: window.location.search }; });
  check(s1.mode === 'play' && s1.modal === null && s1.level.id === 'coast' && s1.level.map === 'archipelago' && s1.view.id === 'rod' && /autostart=1/.test(s1.search),
    'a click on an open level starts it at once, on its own map and first step', JSON.stringify(s1));
});

// =================================================================== the islands
await step('a click on an island starts a free-play run there', async () => {
  await open('?lang=en', { wipe: true });
  await press(3);
  await afterNav(() => press(3), 'map=mire');
  const s = await page.evaluate(() => { const g = window.__game; return { mode: g.mode, modal: g.modal?.kind ?? null, level: g.levelId, map: g.mapId, view: g.debug.objective(), search: window.location.search }; });
  check(s.mode === 'play' && s.modal === null && s.level === null && s.map === 'mire' && s.view.id === 'twigs' && /autostart=1/.test(s.search), 'the run is free play on the island that was clicked', JSON.stringify(s));
  // With a save on another island the click asks first.
  await page.evaluate(() => { const g = window.__game; g.debug.give('log', 2); g.saveRun(); });
  await open('?lang=en');
  await press(3);
  await press(4); // the fourth island
  const c = await modal();
  check(c?.kind === 'confirm' && /The saved run on .* will be gone\./.test(c.texts[1]), 'with a saved run, a click on an island asks first', `${c?.kind}: ${c?.texts.join(' | ')}`);
});

// =================================================================== the settings
await step('the volume, the sound and the language are changed from the menu and remembered', async () => {
  await open('?lang=en', { wipe: true });
  await press(4);
  await press(2); // the volume: 100 → 75
  await press(1); // the sound: on → off
  const st = await modal();
  const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SETTINGS_KEY);
  check(st?.kind === 'settings' && st.texts[4] === '75%' && st.texts[2] === 'Off' && stored.volume === 0.75 && stored.sound === false, 'the volume steps down and the sound switches off, and both are stored', `${st?.texts.slice(1, 5).join(' | ')}; ${JSON.stringify(stored)}`);
  await key('Escape');
  await press(6); // the language switch
  const zh = await modal();
  const zhStored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SETTINGS_KEY);
  check(zh?.kind === 'title' && zh.texts[0] === '孤岛守夜' && zh.cells[0].texts[0] === '继续' && zh.cells[1].texts[0] === '新游戏' && zhStored.volume === 0.75 && zhStored.sound === false,
    'the language switch shows the menu in Chinese and keeps the settings', `${zh?.texts[0]} / ${zh?.cells.map((c) => c.texts[0]).join(' | ')}`);
  await open('?lang=en');
  await press(4);
  const again = await modal();
  check(again?.kind === 'settings' && again.texts[4] === '75%' && again.texts[2] === 'Off', 'a reload shows the menu again, and the settings are what was saved', `${again?.texts.slice(1, 5).join(' | ')}`);
});

// =================================================================== from pause
await step('pause → Menu → the first button goes back to the run in hand', async () => {
  await open('?autostart=1&lang=en', { wipe: true });
  await page.evaluate(() => { const g = window.__game; g.debug.give('log', 5); });
  await ff(1);
  await key('Escape');
  const p = await modal();
  await shot('pause');
  check(p?.kind === 'pause' && p.buttons.length === 4 && p.texts[5] === 'Menu', 'Esc pauses, and the pause dialog has a Menu button', `${p?.kind}: ${p?.texts.join(' | ')}`);
  await press(2);
  const m = await modal();
  check(m?.kind === 'title' && m.mode === 'pause' && m.cells[0].texts[0] === 'Back to the run' && m.cells[0].texts[1] === 'The run you paused' && m.cells[0].fill === 0x74b559,
    'the menu opens over the paused run, and its first button is the way back to it', `${m?.cells[0].texts[0]} / ${m?.cells[0].texts[1]}`);
  await press(0);
  const s = await state();
  check(s.mode === 'play' && s.modal === null && /logx5/.test(s.pack), 'it goes back to the run, with its pack', JSON.stringify(s));
  await key('Escape');
  await press(2);
  await press(1); // New game, with a run in hand: it asks, and says so
  const c = await modal();
  await press(0);
  await afterNav(() => {}, 'autostart=1');
  const f = await state();
  check(c?.kind === 'confirm' && c.texts[1] === 'The run you are playing will be left behind.' && /The saved run on .* will be gone\./.test(c.texts[2]) && f.mode === 'play' && f.day === 1 && !/log/.test(f.pack) && !f.save,
    'New game from there says what is left behind, and starts a fresh one', `${c?.texts.slice(1).join(' ')} → ${JSON.stringify(f)}`);
});

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
if (problems.length) console.log(`page problems:\n  ${problems.join('\n  ')}`);
await browser.close();
process.exit(failed || problems.length ? 1 : 0);
