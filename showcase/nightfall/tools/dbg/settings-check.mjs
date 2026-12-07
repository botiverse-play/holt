// Probe for the settings page, the help page and touch (2026-12-04): the help page from the title screen, the settings
// page from the pause menu (sound, volume, vibration, stick side, goal markers, language, save now, clear and restart), what a
// reload keeps, the M key, holding a pack slot with a finger to drop the stack, and the vibration setting.
// Usage: node tools/dbg/settings-check.mjs [--html other-build.html]   (after node build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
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

// Every click goes to the middle of a button of the dialog that is open: 0 is the big button at the bottom, then the
// corner buttons (settings, menu, help on pause), then the rows of the settings page. On the title, which is the main
// menu, the buttons are its six (Continue, New game, Levels, Free play, Settings, How to play) and its language switch.
const at = (i) => page.evaluate((k) => { const b = window.__game.modal.buttons[k]; return [b.x + b.w / 2, b.y + b.h / 2]; }, i);
const HELP_CHIP = () => at(5);
const SETTINGS_CHIP = () => at(1);
const BACK = () => at(0);
const row = (i) => at(1 + i);

const open = async (query) => {
  await page.goto(`${base}?${query}`);
  await page.waitForFunction(() => window.__game && (window.__game.mode === 'play' || window.__game.modal));
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); }; // only the script advances the world
  });
};
const modal = () => page.evaluate(() => {
  const g = window.__game;
  if (!g.modal) return null;
  return { kind: g.modal.kind, back: g.modal.back ?? null, texts: g.modal.root.list[1].list.filter((c) => c.text !== undefined).map((c) => c.text), buttons: g.modal.buttons.length };
});
const settings = () => page.evaluate(() => ({ ...(window.__game.settings ?? {}), muted: window.__game.sfx.muted, stored: JSON.parse(localStorage.getItem('nightfall-v4-settings') ?? 'null'), zone: window.__game.joystick?.zone ?? null }));
const click = (p) => page.mouse.click(p[0], p[1]);

await open('lang=en');
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open('lang=en');

// Where the lines of How to play lie: their extent, the dialog's, and where its way back ends.
const measureHelp = () => page.evaluate(() => {
  const g = window.__game;
  const box = g.modal.root.list[1];
  const bg = box.list[0];
  const rows = box.list.filter((c) => c.text !== undefined).map((c) => ({ l: box.x + c.x - c.width * c.originX, r: box.x + c.x - c.width * c.originX + c.width, t: box.y + c.y - c.height * c.originY, b: box.y + c.y - c.height * c.originY + c.height }));
  const span = (k, f) => Math[f](...rows.map((r) => r[k]));
  const back = g.modal.buttons[0];
  return { boxW: bg.width ?? bg.w ?? 0, boxX: box.x, boxY: box.y, left: span('l', 'min'), right: span('r', 'max'), top: span('t', 'min'), bottom: span('b', 'max'), back: back.y + back.h, lines: rows.length };
});
// Every line inside the dialog, and the dialog, with its way back, inside the screen.
const helpFits = (fit) => fit.left >= fit.boxX + 16 && fit.right <= fit.boxX + fit.boxW - 16 && fit.top >= 0 && fit.bottom <= 720 && fit.back <= 720 && fit.boxY >= 0;

// ---- 1. the help page from the title screen
await step('the title screen has a Help button that opens How to play, and Back returns', async () => {
  const t0 = await modal();
  await click(await HELP_CHIP());
  const h = await modal();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'out/dbg/settings-1-help.png' });
  // every line must fit inside the dialog, and the dialog, with its way back, inside the screen
  const fit = await measureHelp();
  const fits = helpFits(fit);
  await click(await BACK());
  const t1 = await modal();
  check(t0?.kind === 'title' && h?.kind === 'help' && h.back === 'title' && h.texts[0] === 'How to play' && h.texts.length >= 11 && /touch screen, hold the slot/.test(h.texts.join(' ')) && fits && t1?.kind === 'title',
    'the title screen has a Help button that opens How to play, and Back returns',
    `title → ${h?.kind} ("${h?.texts[0]}", ${h.texts.length - 1} lines, text from x=${Math.round(fit.left)} to ${Math.round(fit.right)} in a ${fit.boxW}-wide dialog that starts at y=${Math.round(fit.boxY)}; the lines run from y=${Math.round(fit.top)} to ${Math.round(fit.bottom)} and Back ends at y=${Math.round(fit.back)}) → ${t1?.kind}`);
});

// ---- 1b. the same page in Chinese
await step('How to play fits the screen in Chinese too', async () => {
  await open('lang=zh');
  const z0 = await modal();
  await click(await HELP_CHIP());
  const h = await modal();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'out/dbg/settings-1-help-zh.png' });
  const fit = await measureHelp();
  const fits = helpFits(fit);
  await click(await BACK());
  const z1 = await modal();
  await open('lang=en'); // the steps that follow read the English page
  check(z0?.kind === 'title' && h?.kind === 'help' && h.texts[0] === '玩法说明' && /触屏/.test(h.texts.join(' ')) && fits && z1?.kind === 'title',
    'How to play fits the screen in Chinese too',
    `${z0?.kind} → ${h?.kind} ("${h?.texts[0]}", ${h.texts.length - 1} lines, text from x=${Math.round(fit.left)} to ${Math.round(fit.right)} in a ${fit.boxW}-wide dialog that starts at y=${Math.round(fit.boxY)}; the lines run from y=${Math.round(fit.top)} to ${Math.round(fit.bottom)} and Back ends at y=${Math.round(fit.back)}) → ${z1?.kind}`);
});

// ---- 2. the settings page from the pause menu
await step('Esc pauses, and the pause menu has a Settings button that opens the settings', async () => {
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game.mode === 'play');
  await page.keyboard.press('Escape');
  const p = await modal();
  await click(await SETTINGS_CHIP());
  const s = await modal();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'out/dbg/settings-2-settings.png' });
  check(p?.kind === 'pause' && s?.kind === 'settings' && s.back === 'pause' && s.texts[0] === 'Settings' && s.buttons === 9 && s.texts.includes('Sound') && s.texts.includes('Clear and restart'),
    'Esc pauses, and the pause menu has a Settings button that opens the settings',
    `pause → ${s?.kind} ("${s?.texts[0]}", ${s?.buttons - 1} rows and Back: ${s?.texts.filter((x) => x !== 'Settings' && x !== 'Back').join(' · ')})`);
});
await step('each setting flips with a click, shows its new value and is written to storage', async () => {
  await click(await row(0)); // sound off
  const a = await settings();
  const ta = await modal();
  await click(await row(0)); // sound on again
  const b = await settings();
  await click(await row(2)); // vibration off
  await click(await row(3)); // stick to the right side
  const c = await settings();
  await click(await row(4)); // goal markers off
  const d = await settings();
  check(a.sound === false && a.muted === true && a.stored?.sound === false && ta.texts.includes('Off') && b.sound === true && b.muted === false
    && c.vibrate === false && c.leftHand === false && c.stored?.leftHand === false && c.zone?.left === 0.45 && d.markers === false && d.stored?.markers === false,
    'each setting flips with a click, shows its new value and is written to storage',
    `sound off: setting ${a.sound}, muted ${a.muted}, stored ${a.stored?.sound}, row shows "${ta.texts[ta.texts.indexOf('Sound') + 1]}"; back on: ${b.sound}; vibration ${c.vibrate}; stick side ${c.leftHand} (zone starts at ${c.zone?.left}); markers ${d.markers}`);
});
await step('the language row switches the page itself, and Save now writes the save', async () => {
  await click(await row(5));
  const zh = await modal();
  await click(await row(5));
  const en = await modal();
  await page.evaluate(() => { try { localStorage.removeItem('nightfall-v4-save'); } catch { /* storage unavailable */ } });
  await click(await row(6));
  const saved = await page.evaluate(() => ({ key: !!localStorage.getItem('nightfall-v4-save'), toast: window.__game.lastToast }));
  check(zh.texts[0] === '设置' && zh.texts.includes('清除并重开') && en.texts[0] === 'Settings' && saved.key && saved.toast === 'Progress saved',
    'the language row switches the page itself, and Save now writes the save',
    `language row → "${zh.texts[0]}" (${zh.texts[zh.texts.length - 2]}) → "${en.texts[0]}"; Save now → save written: ${saved.key}, toast "${saved.toast}"`);
});
await step('Esc goes back from the settings to the pause menu, and again to the game', async () => {
  await page.keyboard.press('Escape');
  const p = await modal();
  await page.keyboard.press('Escape');
  const m = await page.evaluate(() => ({ mode: window.__game.mode, modal: !!window.__game.modal }));
  check(p?.kind === 'pause' && m.mode === 'play' && !m.modal, 'Esc goes back from the settings to the pause menu, and again to the game', `settings → ${p?.kind} → mode ${m.mode}, dialog open: ${m.modal}`);
});

// ---- 3. goal markers off
await step('with goal markers off nothing points at the goal in the world', async () => {
  const r = await page.evaluate(() => { const g = window.__game; return { markers: g.settings.markers, target: !!g.objectiveTarget(), text: g.ui.markerText.text }; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'out/dbg/settings-3-markers-off.png' });
  await page.evaluate(() => window.__game.setSetting('markers', true));
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'out/dbg/settings-3-markers-on.png' });
  check(r.markers === false && r.target === true && r.text === '',
    'with goal markers off nothing points at the goal in the world', `markers ${r.markers}, a goal target exists: ${r.target}; see out/dbg/settings-3-markers-{off,on}.png`);
});

// ---- 4. the M key
await step('M mutes and unmutes, and the setting follows', async () => {
  await page.keyboard.press('KeyM');
  const a = await settings();
  await page.keyboard.press('KeyM');
  const b = await settings();
  check(a.sound === false && a.muted === true && a.stored?.sound === false && b.sound === true && b.muted === false && b.stored?.sound === true,
    'M mutes and unmutes, and the setting follows', `M → sound ${a.sound} (stored ${a.stored?.sound}); M → sound ${b.sound} (stored ${b.stored?.sound})`);
});

// ---- 5. a reload
await step('the settings survive a reload', async () => {
  await page.evaluate(() => { const g = window.__game; g.setSetting('sound', false); g.setSetting('leftHand', false); g.setSetting('markers', false); g.setSetting('vibrate', false); });
  await open('autostart=1&lang=en');
  const s = await settings();
  check(s.sound === false && s.muted === true && s.leftHand === false && s.markers === false && s.vibrate === false && s.zone?.left === 0.45,
    'the settings survive a reload', `after reloading: sound ${s.sound} (muted ${s.muted}), stick side ${s.leftHand}, markers ${s.markers}, vibration ${s.vibrate}`);
});

// ---- 6. clear and restart
await step('Clear and restart wipes the save and starts a new run', async () => {
  await page.evaluate(() => { const g = window.__game; g.debug.give('axe', 1); g.debug.save(); });
  const before = await page.evaluate(() => !!localStorage.getItem('nightfall-v4-save'));
  await page.keyboard.press('Escape');
  await click(await SETTINGS_CHIP());
  await Promise.all([page.waitForNavigation(), click(await row(7))]);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  const after = await page.evaluate(() => ({ save: !!localStorage.getItem('nightfall-v4-save'), axe: window.__game.countItem('axe'), url: location.search }));
  check(before && !after.save && after.axe === 0 && /autostart=1/.test(after.url),
    'Clear and restart wipes the save and starts a new run', `save before: ${before}; after: save ${after.save}, axe in the pack ${after.axe}, url "${after.url}"`);
});

// ---- 7. touch: hold a slot to drop, tap to use
await step('a finger held on a pack slot drops the stack, a tap uses it', async () => {
  await page.evaluate(() => { const g = window.__game; g.debug.give('twigs', 3); g.debug.give('berries', 2); });
  const at = await page.evaluate(() => { const g = window.__game; const of = (id) => { const u = g.ui.slots[g.player.inv.findIndex((s) => s && s.itemId === id)]; return [u.x + 25, u.y + 25]; }; return { twigs: of('twigs'), berries: of('berries') }; });
  const touch = (type, p, target) => page.evaluate(([t, x, y, el]) => {
    const ev = new PointerEvent(t, { pointerType: 'touch', pointerId: 7, clientX: x, clientY: y, bubbles: true, buttons: t === 'pointerup' ? 0 : 1 });
    (el === 'window' ? window : window.__game.game.canvas).dispatchEvent(ev);
  }, [type, p[0], p[1], target]);
  await touch('pointerdown', at.twigs, 'canvas');
  await page.waitForTimeout(750);
  await touch('pointerup', at.twigs, 'window');
  const held = await page.evaluate(() => { const g = window.__game; const it = g.ground.find((i) => i.id === 'twigs'); return { twigs: g.countItem('twigs'), ground: it ? `${it.id}x${it.n}` : 'nothing', dropped: !!it?.dropped }; });
  await touch('pointerdown', at.berries, 'canvas');
  await page.waitForTimeout(80);
  await touch('pointerup', at.berries, 'window');
  const tapped = await page.evaluate(() => ({ berries: window.__game.countItem('berries'), toast: window.__game.lastToast }));
  check(held.twigs === 0 && held.ground === 'twigsx3' && held.dropped && tapped.berries === 1, // a tap eats one
    'a finger held on a pack slot drops the stack, a tap uses it',
    `held 0.75 s: twigs in the pack ${held.twigs}, on the ground ${held.ground} (not picked straight back up: ${held.dropped}); tapped: berries left ${tapped.berries}`);
});

// ---- 8. vibration
await step('a hurt survivor buzzes when vibration is on, and not when it is off', async () => {
  const r = await page.evaluate(() => {
    const g = window.__game;
    window.__buzz = [];
    navigator.vibrate = (ms) => { window.__buzz.push(ms); return true; };
    g.setSetting('vibrate', true);
    g.hurtPlayer(5, g.player.x + 20, g.player.y);
    const on = window.__buzz.length;
    g.setSetting('vibrate', false);
    g.hurtPlayer(5, g.player.x + 20, g.player.y);
    const off = window.__buzz.length - on;
    g.setSetting('vibrate', true);
    return { on, off };
  });
  check(r.on === 1 && r.off === 0, 'a hurt survivor buzzes when vibration is on, and not when it is off', `buzzes with vibration on: ${r.on}; with it off: ${r.off}`);
});

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? '\nall checks passed, no page errors' : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
