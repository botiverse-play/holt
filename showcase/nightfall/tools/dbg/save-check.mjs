// Probe for the save file (2026-12-07): a save exported from the settings is a document that carries the run in hand,
// its map and the levels finished; it downloads as a file and copies as text; importing it (pasted, or chosen from
// disk) takes it as the save, and the page goes to its map with the run there; what is not a save, is from another
// version, names a map the game does not have or has a damaged run is refused with its reason, and changes nothing;
// a save with no run in it clears the run and keeps the levels.
// Usage: bun tools/dbg/save-check.mjs [--html other-build.html]   (after bun build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
const base = pathToFileURL(html).href;
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const step = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    const where = String(err.stack).split('\n').find((l) => l.includes('save-check.mjs'))?.trim() ?? '';
    check(false, name, `threw: ${String(err.message).split('\n')[0]} ${where}`);
  }
};

const open = async (query) => {
  await page.goto(`${base}?${query}`);
  await page.waitForFunction(() => window.__game && (window.__game.mode === 'play' || window.__game.mode === 'title'));
  await page.waitForTimeout(400);
};
/** The middle of a button of the dialog that is open: 0 is Back, then the rows of the settings page. */
const at = (i) => page.evaluate((k) => { const b = window.__game.modal.buttons[k]; return [b.x + b.w / 2, b.y + b.h / 2]; }, i);
const click = (p) => page.mouse.click(p[0], p[1]);
const row = (i) => at(1 + i);
const rows = () => page.evaluate(() => window.__game.modal.buttons.length - 1);
/**
 * A dialog springs up into place (its box starts 46 px low), while its buttons are already at their final places: a
 * click aimed at one right after the dialog opens can land on the button below it. Wait until the box has stopped
 * moving — four frames at the same height — before clicking anything.
 */
const settle = () => page.evaluate(() => new Promise((done) => {
  const box = window.__game.modal?.root?.list?.[1];
  if (!box) return done();
  let last = box.y;
  let still = 0;
  const tick = () => {
    if (box.y !== last) { last = box.y; still = 0; } else if (++still >= 4) return done();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}));
/** From play: pause, then the settings page. */
const settings = async () => {
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__game.modal?.kind === 'pause');
  await settle();
  await click(await at(1));
  await page.waitForFunction(() => window.__game.modal?.kind === 'settings');
  await settle();
};
// sound, volume, vibration, markers, language, save now, clear and restart, export, import, full screen, add to home
// (the phone step took the stick row away and put the two screen rows at the end)
const EXPORT = 7;
const IMPORT = 8;
const storage = () => page.evaluate(() => ({ run: localStorage.getItem('nightfall-v4-save'), map: localStorage.getItem('nightfall-v4-map'), levels: localStorage.getItem('nightfall-v4-levels') }));
const panel = (mode) => page.waitForSelector(`[data-save-panel="${mode}"]`, { timeout: 3000 });
const field = () => page.$eval('[data-save-text]', (e) => e.value);
const errorLine = () => page.$eval('[data-save-error]', (e) => e.textContent);
/** The title menu's Continue, then the pack. */
const resume = async () => {
  await settle();
  await click(await at(0));
  await page.waitForFunction(() => window.__game.mode === 'play');
  await page.waitForTimeout(200);
  return page.evaluate(() => { const g = window.__game; return { berries: g.countItem('berries'), flint: g.countItem('flint'), axe: g.countItem('axe'), map: g.mapId }; });
};
fs.mkdirSync('out/dbg', { recursive: true });
const file = path.resolve('out/dbg/save-export.json');
let text = '';
let doc = null;

// ---- 1. export: a document, a file, text on the clipboard
await step('the save is exported as a document, a file and text', async () => {
  await open('autostart=1&lang=en');
  await page.evaluate(() => { const g = window.__game; g.nightSpawned = 999; g.debug.give('axe', 1); g.debug.give('berries', 7); g.levelDone('isle'); g.saveRun(); });
  await settings();
  const n = await rows();
  await click(await row(EXPORT));
  await panel('export');
  text = await field();
  doc = JSON.parse(text);
  const stored = await storage();
  check(n === 11 && doc.game === 'nightfall-save' && doc.version === 1 && doc.map === 'island' && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(doc.savedAt) && Array.isArray(doc.levels) && doc.levels.includes('isle') && doc.run === stored.run,
    'the save is exported as a document that carries the run, its map and the levels finished',
    `${n} rows on the settings page; document ${text.length} chars: game ${doc.game} v${doc.version}, map ${doc.map}, levels [${doc.levels}], run ${doc.run ? `${doc.run.length} chars of base64, the same as the stored save` : 'none'}`);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-save-download]')]);
  await download.saveAs(file);
  const saved = fs.readFileSync(file, 'utf8');
  check(/^nightfall-save-\d{8}-\d{4}\.json$/.test(download.suggestedFilename()) && saved === text,
    'the document downloads as a file', `${download.suggestedFilename()}, ${saved.length} chars, the same as the text on the panel`);
  await page.click('[data-save-copy]');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const label = await page.$eval('[data-save-copy]', (e) => e.textContent);
  check(clip === text && label === 'Copied', 'the document is copied to the clipboard', `clipboard ${clip.length} chars, the same as the text; the button says "${label}"`);
  await page.keyboard.press('Escape');
  const gone = (await page.$('[data-save-panel]')) === null;
  const still = await page.evaluate(() => window.__game.modal?.kind);
  check(gone && still === 'settings', 'Escape closes the panel and nothing behind it moves', `panel ${gone ? 'gone' : 'still there'}; behind it: ${still}`);
});

// ---- 2. import what was exported: pasted in
await step('a save pasted in is taken: the page goes to its map and the run is there', async () => {
  await page.keyboard.press('Escape'); // settings → pause
  await page.keyboard.press('Escape'); // pause → play
  await page.waitForFunction(() => window.__game.mode === 'play' && !window.__game.modal);
  await page.evaluate(() => { const g = window.__game; g.debug.give('flint', 9); g.saveRun(); });
  const before = await page.evaluate(() => { const p = window.__game.player; return { x: p.x, y: p.y, flint: window.__game.countItem('flint') }; });
  await settings();
  await click(await row(IMPORT));
  await panel('import');
  await page.keyboard.type('wasd'); // typed into the text field, not to the survivor
  const typed = await page.evaluate(() => { const p = window.__game.player; return { x: p.x, y: p.y, modal: window.__game.modal?.kind }; });
  await page.fill('[data-save-text]', text);
  await Promise.all([page.waitForNavigation(), page.click('[data-save-import]')]);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'title');
  const s = await storage();
  const pack = await resume();
  check(typed.x === before.x && typed.y === before.y && typed.modal === 'settings' && before.flint === 9 && s.run === doc.run && s.map === 'island' && JSON.parse(s.levels).includes('isle') && pack.berries === 7 && pack.axe === 1 && pack.flint === 0 && pack.map === 'island',
    'a save pasted in is taken: the page goes to its map and the run is there',
    `before: ${before.flint} flint in the pack; typing in the panel moved him ${Math.hypot(typed.x - before.x, typed.y - before.y).toFixed(1)} px; after: map ${pack.map}, levels ${s.levels}, pack has berries ${pack.berries}, axe ${pack.axe}, flint ${pack.flint}`);
});

// ---- 3. import from a file
await step('a save chosen from disk is taken', async () => {
  await page.evaluate(() => { const g = window.__game; g.debug.give('flint', 4); g.saveRun(); });
  await settings();
  await click(await row(IMPORT));
  await panel('import');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-save-choose]')]);
  await chooser.setFiles(file);
  await page.waitForFunction((want) => document.querySelector('[data-save-text]').value === want, text);
  await Promise.all([page.waitForNavigation(), page.click('[data-save-import]')]);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'title');
  const pack = await resume();
  check(pack.berries === 7 && pack.flint === 0 && pack.map === 'island', 'a save chosen from disk is taken', `the file filled the panel; after: map ${pack.map}, berries ${pack.berries}, flint ${pack.flint}`);
});

// ---- 4. what is not a save is refused, and nothing changes
await step('what is not a save is refused with its reason, and nothing changes', async () => {
  await page.evaluate(() => { const g = window.__game; g.debug.give('flint', 4); g.saveRun(); });
  const before = await storage();
  const good = { game: 'nightfall-save', version: 1, savedAt: '2026-12-07T00:00:00.000Z', map: 'island', run: before.run, levels: ['isle'] };
  const cases = [
    ['hello', 'This is not a save file.'],
    [JSON.stringify({ game: 'other' }), 'This is not a Nightfall save.'],
    [JSON.stringify({ ...good, version: 99 }), 'This save is from another version of the game.'],
    [JSON.stringify({ ...good, map: 'moon' }), 'The save names a map this game does not have.'],
    [JSON.stringify({ ...good, run: '!!!' }), 'The run in this save is damaged.'],
    [JSON.stringify({ ...good, run: 'AAAA' }), 'The run in this save is damaged.'],
    ['x'.repeat(5 * 1024 * 1024), 'This file is too large to be a save.'],
  ];
  const seen = [];
  let ok = true;
  for (const [bad, want] of cases) {
    if ((await page.evaluate(() => window.__game.modal?.kind)) !== 'settings') await settings();
    await click(await row(IMPORT));
    await panel('import');
    await page.fill('[data-save-text]', bad);
    await page.click('[data-save-import]');
    const got = await errorLine();
    const after = await storage();
    const open = (await page.$('[data-save-panel]')) !== null;
    ok = ok && got === want && after.run === before.run && after.map === before.map && after.levels === before.levels && open;
    seen.push(`${bad.length} chars → "${got}"`);
    await page.keyboard.press('Escape');
  }
  check(ok, 'what is not a save is refused with its reason, and nothing changes', `${seen.join('; ')}; the stored save is ${before.run.length} chars, unchanged`);
});

// ---- 5. a save with no run in it
await step('a save with no run clears the run and keeps the levels', async () => {
  await settings();
  await click(await row(IMPORT));
  await panel('import');
  await page.fill('[data-save-text]', JSON.stringify({ game: 'nightfall-save', version: 1, savedAt: '2026-12-07T00:00:00.000Z', map: 'island', run: null, levels: ['isle', 'coast', 'nowhere'] }));
  await Promise.all([page.waitForNavigation(), page.click('[data-save-import]')]);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'title');
  const s = await storage();
  const done = await page.evaluate(() => window.__game.levelsDone());
  const menu = await page.evaluate(() => window.__game.modal.buttons.length);
  await settle();
  await click(await at(0)); // Continue, with nothing to continue: it stays on the menu
  await page.waitForTimeout(300);
  const stayed = await page.evaluate(() => window.__game.mode);
  await click(await at(1)); // New game
  await page.waitForFunction(() => window.__game.mode === 'play');
  const berries = await page.evaluate(() => window.__game.countItem('berries'));
  check(s.run === null && JSON.stringify(done) === '["isle","coast"]' && menu === 7 && stayed === 'title' && berries === 0, 'a save with no run clears the run and keeps the levels', `run in storage: ${s.run}; levels finished: ${JSON.stringify(done)}; Continue left the menu on the ${stayed} screen; New game started a fresh run (berries in the pack: ${berries})`);
});

// ---- 6. a save from another map
await step('a save from another map brings the page to that map', async () => {
  await open('autostart=1&lang=en&map=woods');
  const other = await page.evaluate(() => { const g = window.__game; g.nightSpawned = 999; g.debug.give('pick', 1); g.saveRun(); return g.exportSave(); });
  await open('autostart=1&lang=en');
  await page.evaluate(() => { const g = window.__game; g.debug.give('axe', 1); g.saveRun(); });
  await settings();
  await click(await row(IMPORT));
  await panel('import');
  await page.fill('[data-save-text]', other);
  await Promise.all([page.waitForNavigation(), page.click('[data-save-import]')]);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'title');
  const search = await page.evaluate(() => location.search);
  const pack = await resume();
  check(/map=woods/.test(search) && pack.map === 'woods' && pack.axe === 0 && (await page.evaluate(() => window.__game.countItem('pick'))) === 1,
    'a save from another map brings the page to that map', `the page is at "${search}"; the run on ${pack.map} has the pick and not the axe`);
});

await browser.close();
for (const p of problems) console.log(`PAGE ERROR  ${p}`);
const failed = results.filter((r) => !r).length + problems.length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
