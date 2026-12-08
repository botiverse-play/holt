// Probe for the levels (the campaign): five levels on the five maps, each with its own chain of steps, its own
// starting difficulty and its own starting kit, opened one after the other as each is finished.
//   list     — a fresh player sees only the first level open; a locked level says so and does nothing; a click on an
//              open level starts it at once, on that level's map and with that level's first step
//   chain    — every level's steps can be done in order, the last one wins the level, and the win is remembered
//   next     — the win dialog leads to the next level (Enter), to staying on (chip) or to the level list (chip)
//   waves    — a level's nights are counted from its base: the last level's first night is the fourth wave, and its
//              second night is the fifth and brings the leader, whose death is that level's first step
//   nights   — a level is won after the nights its last step asks for, however late its other steps are done: the
//              nights already survived count toward that step, and a step whose nights are all survived is done at once
//   kit      — each level starts with its kit (and nothing else, beyond the seeds every run starts with)
//   maps     — each level's map has what its steps need: ore on the crags, wolves on the coast, a castaway in the mire
//   saves    — a level run is one attempt: it writes no save, loads none, and a fall in it leaves the free-play save
//              alone; free play still has the long chain
// Usage: bun tools/dbg/levels-check.mjs [--html other-build.html] [--shots]   (after bun build.mjs)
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
  await page.screenshot({ path: `out/dbg/levels-${name}.png` });
};

// What the campaign is meant to be. Written out here, not read from src/levels.js, so that a change to the data
// that was not meant is caught.
const LEVELS = [
  { id: 'isle', map: 'island', base: 0, steps: ['campfire', 'shelter', 'shelterUp', 'nights3'], kit: {} },
  { id: 'coast', map: 'archipelago', base: 0, steps: ['rod', 'fish2', 'tame', 'nights4'], kit: { axe: 1, spear: 1, torch: 1 } },
  { id: 'crag', map: 'highlands', base: 1, steps: ['ore', 'towerUp', 'upgrade', 'nights4'], kit: { axe: 1, pick: 1, spear: 1, torch: 1, planks: 14, rock: 10, clay: 4, flint: 2, arrows: 10 } },
  { id: 'mire', map: 'mire', base: 2, steps: ['sow3', 'recruit', 'nights5'], kit: { axe: 1, pick: 1, spear: 1, torch: 1, bow: 1, arrows: 24, farm_plot: 1, meat_cooked: 3 } },
  { id: 'wood', map: 'woods', base: 3, steps: ['leader', 'nights5'], kit: { axe: 1, pick: 1, spear: 1, torch: 1, bow: 1, arrows: 40, meat_cooked: 4 } },
];
const SAVE_KEY = 'nightfall-v4-save';

// The left edge of a 700 px dialog on a 1280×720 view (the main menu's width).
const DLG = { x: (1280 - 700) / 2 };
// A real click on the k-th button of the dialog that is up. On the main menu the buttons are its six (Continue, New
// game, Levels, Free play, Settings, How to play) and its language switch; on the page of levels, Back and the five.
const press = async (k) => {
  const at = await page.evaluate((i) => { const b = window.__game.modal?.buttons[i]; return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : null; }, k);
  if (!at) throw new Error(`no button ${k} on the dialog`);
  await click(at);
};
// The small buttons in the top corners of the win dialog, which is 340 px high (the default).
const chip = (right) => ({ x: DLG.x + (right ? 700 - 104 - 16 : 16) + 52, y: (720 - 340) / 2 - 10 + 16 + 15 });
// The pause dialog's second chip (620 px wide, 340 px high): the main menu.
const pauseLevels = { x: (1280 - 620) / 2 + 16 + 104 + 8 + 52, y: (720 - 340) / 2 - 10 + 16 + 15 };

// Load the page. Real time passes between the scripted steps; stop it from advancing the world (the game only steps
// while `__ff` is set), so that nothing happens that the script did not ask for.
const open = async (query = '') => {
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
};
const ff = (seconds) => page.evaluate((s) => {
  window.__ff = true;
  const g = window.__game;
  for (let i = 0; i < Math.round(s * 60); i++) g.step(1 / 60, g.clock.simTimeMs + i * (1000 / 60));
  window.__ff = false;
}, seconds);
const search = () => page.evaluate(() => window.location.search);
const click = async (at) => {
  await page.mouse.click(at.x, at.y);
  await page.waitForTimeout(250);
};
// A navigation started from inside the page (a button that loads another level): wait for the new page to be there.
const afterNav = async (fn, match) => {
  try { await fn(); } catch { /* the page went away under the call */ }
  await page.waitForFunction((m) => window.__game && window.__game.player && new RegExp(m).test(window.location.search), match, { timeout: 8000 });
  await page.waitForTimeout(250);
};
const level = () => page.evaluate(() => window.__game.debug.level());
const view = () => page.evaluate(() => window.__game.debug.objective());

// Do the current step of a level's chain through the game's own event handler, and say what it was.
const doStep = (i) => page.evaluate((index) => {
  const g = window.__game;
  const o = g.debug.objectives[index];
  if (!o) return null;
  const n = o.n ?? 1;
  if (o.kind === 'craft' || o.kind === 'build' || o.kind === 'cook' || o.kind === 'eat') for (let k = 0; k < n; k++) g.onEvent(o.kind, o.item);
  else if (o.kind === 'have') { g.debug.give(o.item, n); g.checkObjective(); }
  else if (o.kind === 'kill') {
    // For real: the creature is spawned beside the survivor and killed through killMob.
    g.debug.spawnMob(o.mob, g.player.x + 60, g.player.y);
    g.killMob(g.zworld.count - 1, false, true);
  } else for (let k = 0; k < n; k++) g.onEvent(o.kind);
  return { id: o.id, kind: o.kind, index: g.obj.i, mode: g.mode, modal: g.modal?.kind ?? null };
}, i);

// =================================================================== the level list and the title dialog
await step('fresh player: only the first level is open', async () => {
  await open('?lang=en');
  await page.evaluate(() => localStorage.clear());
  await open('?lang=en');
  const l = await level();
  check(l.id === null && l.done.length === 0 && l.open.join() === 'true,false,false,false,false', 'fresh player: only the first level is open', JSON.stringify(l));
  const modal = await page.evaluate(() => window.__game.modal?.kind);
  check(modal === 'title', 'the title dialog is up before a run', `modal ${modal}`);
  await shot('title-en');
  await open('?lang=zh');
  await shot('title-zh');
});

await step('a locked level says so and does nothing', async () => {
  await open('?lang=en');
  await press(2); // Levels
  await press(2); // the second level
  const r = await page.evaluate(() => ({ toast: window.__game.lastToast, modal: window.__game.modal?.kind, level: window.__game.levelId }));
  check(r.modal === 'levels' && r.level === null && r.toast === 'Finish the level before it first' && !(await search()).includes('level='), 'a locked level says so and does nothing', JSON.stringify(r));
});

await step('a click on the first level starts it', async () => {
  await open('?lang=en');
  await press(2);
  await afterNav(() => press(1), 'level=isle');
  const l = await level();
  const r = await page.evaluate(() => ({ modal: window.__game.modal?.kind ?? null, mode: window.__game.mode }));
  check(l.id === 'isle' && l.map === 'island' && l.base === 0 && l.steps === 4 && r.mode === 'play' && r.modal === null && /autostart=1/.test(await search()), 'a click on the first level starts it at once', `${JSON.stringify(l)} ${await search()} ${JSON.stringify(r)}`);
  const v = await view();
  const banner = await page.evaluate(() => ({ title: window.__game.ui.bannerTitle.text, sub: window.__game.ui.bannerSub.text }));
  check(v && v.level === 'isle' && v.total === 4 && v.id === 'campfire', 'it begins at its first step', JSON.stringify(v));
  check(banner.title === 'Level 1 · Lone Isle' && banner.sub === 'Craft a campfire', 'the banner names the level and its first step', JSON.stringify(banner));
});

// =================================================================== every level: chain, kit, map
for (const [i, L] of LEVELS.entries()) {
  await step(`level ${i + 1} (${L.id}): kit`, async () => {
    await open(`?level=${L.id}&autostart=1&lang=en`);
    const r = await page.evaluate(() => {
      const g = window.__game;
      const pack = {};
      for (const s of g.player.inv) if (s) pack[s.itemId] = (pack[s.itemId] ?? 0) + s.count;
      return { pack, level: g.debug.level(), mode: g.mode, view: g.debug.objective() };
    });
    const want = { corn_seeds: 3, ...L.kit };
    check(JSON.stringify(Object.keys(r.pack).sort()) === JSON.stringify(Object.keys(want).sort()) && Object.entries(want).every(([id, n]) => r.pack[id] === n),
      `level ${i + 1} (${L.id}): starts with its kit`, `${JSON.stringify(r.pack)}`);
    check(r.level.id === L.id && r.level.map === L.map && r.level.base === L.base && r.level.steps === L.steps.length && r.mode === 'play' && r.view.id === L.steps[0] && r.view.total === L.steps.length,
      `level ${i + 1} (${L.id}): its map, its base and its first step`, `${JSON.stringify(r.level)} ${JSON.stringify(r.view)}`);
  });

  await step(`level ${i + 1} (${L.id}): chain`, async () => {
    await open(`?level=${L.id}&autostart=1&lang=en`);
    const done = [];
    for (let s = 0; s < L.steps.length; s++) {
      const r = await doStep(s);
      if (!r) { check(false, `level ${i + 1} (${L.id}): step ${L.steps[s]}`, 'no such step'); return; }
      done.push(`${r.id}:${r.index}`);
      if (s < L.steps.length - 1 && (r.index !== s + 1 || r.mode !== 'play')) { check(false, `level ${i + 1} (${L.id}): step ${L.steps[s]} advances`, JSON.stringify(r)); return; }
      if (s === L.steps.length - 1 && (r.index !== L.steps.length || r.mode !== 'won' || r.modal !== 'won')) { check(false, `level ${i + 1} (${L.id}): last step wins`, JSON.stringify(r)); return; }
    }
    const l = await level();
    const open2 = l.open.slice(0, i + 2).every(Boolean) && l.open.slice(i + 2).every((o) => !o);
    check(open2 && l.done.includes(L.id), `level ${i + 1} (${L.id}): chain`, `${done.join(' ')} → won; done ${JSON.stringify(l.done)} open ${JSON.stringify(l.open)}`);
    if (i === 0 || i === LEVELS.length - 1) await shot(`won-${L.id}`);
  });
}

await step('each map has what its level needs', async () => {
  const need = [
    ['isle', 'island', (w) => ({ logs: w.nodes.filter((n) => ['tree_a', 'tree_b', 'palm', 'tree_dead'].includes(n.type)).length, grass: w.nodes.filter((n) => n.type === 'grass').length })],
    ['coast', 'archipelago', (w) => ({ wolves: w.animals.filter((a) => a.sprite === 'wolf' || a.name === 'wolf').length, shore: w.shore?.length ?? -1 })],
    ['crag', 'highlands', (w) => ({ ore: w.nodes.filter((n) => n.type === 'ore').length, logs: w.nodes.filter((n) => ['tree_a', 'tree_b', 'palm', 'tree_dead'].includes(n.type)).length, clay: w.nodes.filter((n) => n.type === 'clay').length })],
    ['mire', 'mire', (w) => ({ castaways: w.castaways.length, grass: w.nodes.filter((n) => n.type === 'grass').length })],
    ['wood', 'woods', null],
  ];
  for (const [id, map, test] of need) {
    await open(`?level=${id}&autostart=1&lang=en`);
    const r = await page.evaluate((fn) => {
      const g = window.__game;
      const w = g.world;
      const wolves = Array.from({ length: g.zworld.count }, (_, s) => g.debug.mobs()[s]).filter((m) => m.sprite === 'wolf').length;
      const nodes = (types) => w.nodes.filter((n) => types.includes(n.type)).length;
      return {
        map: g.mapId, wolves, castaways: w.castaways.length, shore: w.shore?.length ?? -1,
        ore: nodes(['ore']), logs: nodes(['tree_a', 'tree_b', 'palm', 'tree_dead']), grass: nodes(['grass']), clay: nodes(['clay']),
      };
    }, null);
    const ok = r.map === map && (id === 'isle' ? r.logs >= 4 && r.grass >= 9
      : id === 'coast' ? r.wolves >= 1 && r.shore > 0
        : id === 'crag' ? r.ore >= 6 && r.logs >= 4 && r.clay >= 1
          : id === 'mire' ? r.castaways >= 1 && r.grass >= 6
            : r.wolves >= 1);
    check(ok, `the ${map} map has what level ${id} needs`, JSON.stringify(r));
  }
});

// =================================================================== the waves of a level
await step('a level\'s nights are counted from its base', async () => {
  await open('?level=wood&autostart=1&lang=en');
  const before = await page.evaluate(() => { const g = window.__game; g.debug.set('hp', 1e6); return g.debug.wave(); });
  await page.evaluate(() => window.__game.debug.skipTo('night'));
  const night = await page.evaluate(() => { const g = window.__game; return { wave: g.wave, base: g.waveBase, due: g.leaderDue, size: g.debug.wave().size, left: g.waveLeft() }; });
  check(before.size === 9 && night.wave === 1 && night.base === 3 && night.due === false && night.size === 11 && night.left === 11,
    'the last level: night 1 is wave 4, and no leader yet', `${JSON.stringify(before)} ${JSON.stringify(night)}`);
  await page.evaluate(() => { const g = window.__game; g.hurtPlayer = () => {}; g.damageStructure = () => {}; }); // the first night is lived through, not fought
  await ff(72);
  await page.evaluate(() => window.__game.debug.skipTo('night'));
  const second = await page.evaluate(() => { const g = window.__game; return { day: g.day, wave: g.wave, due: g.leaderDue, size: g.debug.wave().size }; });
  check(second.day === 2 && second.wave === 2 && second.due === true && second.size === 13,
    'its second night is wave 5, with the leader', JSON.stringify(second));
  await ff(12);
  const lead = await page.evaluate(() => ({ leader: window.__game.debug.leader(), step: window.__game.debug.objective().id }));
  check(!!lead.leader && lead.step === 'leader', 'the leader is out on that night and the step points at it', JSON.stringify(lead));
  const r = await doStep(0);
  check(r.id === 'leader' && r.index === 1 && r.mode === 'play', 'killing the leader completes the step', JSON.stringify(r));
  await open('?autostart=1&lang=en');
  await page.evaluate(() => window.__game.debug.skipTo('night'));
  const free = await page.evaluate(() => { const g = window.__game; return { wave: g.wave, base: g.waveBase, due: g.leaderDue, size: g.debug.wave().size }; });
  check(free.wave === 1 && free.base === 0 && free.due === false && free.size === 5, 'free play: night 1 is wave 1, no leader', JSON.stringify(free));
});

// =================================================================== the nights a level asks for
// A step of nights is not won by reaching it after the first dawn: the nights already survived count toward it, and
// the level is won when their number reaches what the step asks for. (Found by the play bot: it finished the coast's
// rod, fish and wolf on the second day, and the level was won on the spot.)
const liveNight = async () => {
  await page.evaluate(() => { const g = window.__game; g.hurtPlayer = () => {}; g.damageStructure = () => {}; }); // lived through, not fought
  await page.evaluate(() => window.__game.debug.skipTo('night'));
  await ff(72); // the night is 70 s long: this stops two seconds into the next day
  return page.evaluate(() => { const g = window.__game; return { day: g.day, phase: g.phase, mode: g.mode, modal: g.modal?.kind ?? null, view: g.debug.objective() }; });
};
await step('a level is won after its nights, however late its other steps are done', async () => {
  await open('?level=coast&autostart=1&lang=en');
  const first = await liveNight();
  check(first.day === 2 && first.phase === 'day' && first.mode === 'play', 'the first night is lived through', JSON.stringify(first));
  for (let s = 0; s < 3; s++) await doStep(s);
  const v = await page.evaluate(() => ({ mode: window.__game.mode, modal: window.__game.modal?.kind ?? null, view: window.__game.debug.objective() }));
  check(v.mode === 'play' && v.modal === null && v.view.id === 'nights4' && v.view.index === 3 && v.view.n === 1 && v.view.need === 4,
    'the step of nights is current, and counts the night already survived', JSON.stringify(v));
  const second = await liveNight();
  const third = await liveNight();
  check(second.mode === 'play' && second.view.n === 2 && third.mode === 'play' && third.view.n === 3 && third.view.need === 4,
    'two more nights: three of four, still not won', `${JSON.stringify(second.view)} ${JSON.stringify(third.view)}`);
  const fourth = await liveNight();
  check(fourth.mode === 'won' && fourth.modal === 'won', 'the fourth night wins the level', JSON.stringify(fourth));
});
await step('a step of nights is done at once when its nights were all survived first', async () => {
  // Level 4: five nights are lived through first; then the sowing and the castaway are done, and nothing is left.
  await open('?level=mire&autostart=1&lang=en');
  let last = null;
  for (let k = 0; k < 5; k++) last = await liveNight();
  check(last.day === 6 && last.mode === 'play' && last.view.id === 'sow3', 'five nights are lived through with the first step still open', JSON.stringify(last));
  await doStep(0);
  const r = await doStep(1);
  const after = await page.evaluate(() => ({ mode: window.__game.mode, modal: window.__game.modal?.kind ?? null }));
  check(r.id === 'recruit' && after.mode === 'won' && after.modal === 'won', 'the last step before the nights is done: the nights are all survived, the level is won', `${JSON.stringify(r)} ${JSON.stringify(after)}`);
});
await step('free play: the one night of the long chain is still skipped once it was survived', async () => {
  await open('?autostart=1&lang=en');
  const night = await liveNight();
  await page.evaluate(() => { window.__game.obj.i = 31; }); // the step before the night, without walking the whole chain
  const r = await doStep(31); // wallsUp
  const v = await view();
  check(night.day === 2 && r.id === 'wallsUp' && v.id === 'farm' && v.index === 33, 'the night step is passed over on the second day', `${JSON.stringify(r)} ${JSON.stringify(v)}`);
});

// =================================================================== the win dialog
await step('the win dialog: next level, stay, level list', async () => {
  await open('?level=isle&autostart=1&lang=en');
  for (let s = 0; s < 4; s++) await doStep(s);
  const won = await page.evaluate(() => { const g = window.__game; return { mode: g.mode, modal: g.modal?.kind, next: g.wonNext }; });
  check(won.mode === 'won' && won.modal === 'won' && won.next === 'coast', 'winning level 1 opens the win dialog and offers the coast', JSON.stringify(won));
  await shot('won-isle');
  await click(chip(true)); // "Stay here"
  await page.waitForTimeout(300);
  const stay = await page.evaluate(() => { const g = window.__game; return { mode: g.mode, modal: g.modal?.kind ?? null, view: g.debug.objective(), panel: g.ui.goalText.text, sub: g.ui.goalSub.text }; });
  check(stay.mode === 'play' && stay.modal === null && stay.view === null && stay.panel === 'Level complete' && stay.sub === 'Lone Isle', '"Stay here" keeps playing with no step left', JSON.stringify(stay));
  await ff(1);
  const errs = problems.length;
  check(errs === 0, 'no error while playing on after the win', `${errs} errors`);
  await page.evaluate(() => window.__game.pause());
  await page.evaluate(() => window.__game.debug.title());
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  const back = await page.evaluate(() => ({ mode: window.__game.mode, modal: window.__game.modal?.kind ?? null }));
  check(back.mode === 'play' && back.modal === null, 'the menu\'s first button (Enter) goes back to the run', JSON.stringify(back));
  // Win again and take the main menu, then the list of levels.
  await page.evaluate(() => { const g = window.__game; g.obj.i = 0; g.obj.n = 0; });
  for (let s = 0; s < 4; s++) await doStep(s);
  await click(chip(false)); // "Menu"
  const list = await page.evaluate(() => ({ modal: window.__game.modal?.kind, mode: window.__game.mode }));
  check(list.modal === 'title' && list.mode === 'won', '"Menu" opens the main menu', JSON.stringify(list));
  await shot('title-after-win');
  // And from there the next level, which was opened by the win.
  await press(2);
  await afterNav(() => press(2), 'level=coast');
  const l = await level();
  const started = await page.evaluate(() => window.__game.mode);
  check(l.id === 'coast' && l.map === 'archipelago' && l.base === 0 && started === 'play', 'the coast is open in the list now, and a click starts it', `${JSON.stringify(l)} mode ${started}`);
});

await step('the pause dialog leads to the main menu', async () => {
  await open('?level=isle&autostart=1&lang=en');
  await page.evaluate(() => window.__game.pause());
  const paused = await page.evaluate(() => ({ mode: window.__game.mode, modal: window.__game.modal?.kind }));
  await click(pauseLevels);
  const list = await page.evaluate(() => ({ modal: window.__game.modal?.kind }));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  const back = await page.evaluate(() => ({ mode: window.__game.mode, modal: window.__game.modal?.kind ?? null, view: window.__game.debug.objective()?.id }));
  check(paused.mode === 'pause' && paused.modal === 'pause' && list.modal === 'title' && back.mode === 'play' && back.modal === null && back.view === 'campfire',
    'the pause dialog leads to the main menu, and Enter goes back to the run', `${JSON.stringify(paused)} ${JSON.stringify(list)} ${JSON.stringify(back)}`);
  await open('?autostart=1&lang=en');
  await page.evaluate(() => window.__game.pause());
  await click(pauseLevels);
  const free = await page.evaluate(() => ({ modal: window.__game.modal?.kind, level: window.__game.levelId }));
  check(free.modal === 'title' && free.level === null, '…in free play too', JSON.stringify(free));
});

await step('Enter on the win dialog starts the next level at once', async () => {
  await open('?level=isle&autostart=1&lang=en');
  for (let s = 0; s < 4; s++) await doStep(s);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game && /level=coast/.test(window.location.search) && window.__game.mode === 'play', null, { timeout: 8000 });
  await page.waitForTimeout(250);
  const r = await page.evaluate(() => { const g = window.__game; return { level: g.debug.level(), mode: g.mode, modal: g.modal?.kind ?? null, view: g.debug.objective(), pack: g.player.inv.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' ') }; });
  check(r.level.id === 'coast' && r.mode === 'play' && r.modal === null && r.view.id === 'rod' && r.view.total === 4 && r.pack.includes('axe') && r.pack.includes('spear'),
    'Enter on the win dialog starts the next level at once', JSON.stringify(r));
});

await step('the last level: no next level, the button stays', async () => {
  await open('?level=wood&autostart=1&lang=en');
  for (let s = 0; s < 2; s++) await doStep(s);
  const won = await page.evaluate(() => { const g = window.__game; return { mode: g.mode, modal: g.modal?.kind, next: g.wonNext }; });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  const r = await page.evaluate(() => { const g = window.__game; return { mode: g.mode, modal: g.modal?.kind ?? null, search: window.location.search }; });
  check(won.mode === 'won' && won.next === null && r.mode === 'play' && r.modal === null && /level=wood/.test(r.search), 'the last level: no next level, the button stays', `${JSON.stringify(won)} ${JSON.stringify(r)}`);
});

await step('progress is remembered across reloads', async () => {
  await open('?lang=en');
  const l = await level();
  check(l.id === null && l.done.includes('isle') && l.done.includes('coast') && l.done.includes('crag') && l.done.includes('mire') && l.done.includes('wood') && l.open.every(Boolean),
    'progress is remembered across reloads', JSON.stringify(l));
  const v = await view();
  check(v && v.level === null && v.total === 43 && v.id === 'twigs', 'free play still has the long chain', JSON.stringify(v));
});

// =================================================================== saves
await step('a level run writes no save and leaves the free-play save alone', async () => {
  await open('?autostart=1&lang=en');
  const saved = await page.evaluate(() => {
    const g = window.__game;
    g.debug.give('campfire', 1);
    const wrote = g.saveRun();
    return { wrote, raw: localStorage.getItem('nightfall-v4-save') };
  });
  check(saved.wrote === true && !!saved.raw && saved.raw.length > 100, 'free play saves', `${saved.wrote} ${saved.raw?.length}`);
  await open('?level=isle&autostart=1&lang=en');
  const r = await page.evaluate(() => {
    const g = window.__game;
    const before = localStorage.getItem('nightfall-v4-save');
    const wrote = g.saveRun();
    const loaded = g.loadRun();
    g.debug.hurt(0); // no shelter in a fresh level run: the run is over
    return { before, after: localStorage.getItem('nightfall-v4-save'), wrote, loaded, mode: g.mode, modal: g.modal?.kind, pack: g.player.inv.filter(Boolean).map((s) => s.itemId).join(' ') };
  });
  check(r.wrote === false && r.loaded === false && r.before === r.after && r.mode === 'over' && r.modal === 'over' && r.pack === 'corn_seeds',
    'a level run writes no save, loads none, and a fall in it leaves the free-play save alone', JSON.stringify({ ...r, before: r.before?.length, after: r.after?.length }));
  await page.keyboard.press('Enter'); // "Play again"
  await page.waitForFunction(() => window.__game && /level=isle/.test(window.location.search) && window.__game.mode === 'play', null, { timeout: 8000 });
  await page.waitForTimeout(250);
  const again = await page.evaluate(() => { const g = window.__game; return { level: g.debug.level(), day: g.day, view: g.debug.objective().id, mode: g.mode }; });
  check(again.level.id === 'isle' && again.day === 1 && again.view === 'campfire' && again.mode === 'play', '"Play again" restarts the level from its first step', JSON.stringify(again));
  await open('?autostart=1&lang=en');
  const back = await page.evaluate(() => ({ campfire: window.__game.countItem('campfire'), level: window.__game.levelId }));
  check(back.campfire === 1 && back.level === null, 'the free-play save is still there', JSON.stringify(back));
});

check(problems.length === 0, 'no page errors', problems.slice(0, 3).join(' | ') || 'none');
await browser.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
