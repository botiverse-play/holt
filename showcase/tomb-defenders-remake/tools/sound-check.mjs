// Checks what is heard: the recipes (src/sounds.js), the loudspeaker (src/audio.js), who is heard when (src/fx.js),
// then the page itself in headless Chromium.
//
//   node tools/sound-check.mjs [--node]     (--node: the first half only, no browser)
//
// Nobody listens here: that a grunt sounds like one is not checked.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { Country, Loudspeaker, loudness, seasonOf, soundButtons } from '../src/audio.js';
import { Effects, readEffects } from '../src/fx.js';
import { MUSIC, RECIPES, renderSound } from '../src/sounds.js';
import { SimulationView } from '../src/show.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';
import { CHROME_ARGS, chromePath, servePage } from './serve.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(root, 'data', `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);
process.on('uncaughtException', (err) => {
  for (const p of [...problems, err.message]) console.error(`✗ ${p}`);
  process.exit(1);
});
const same = (what, got, want) => JSON.stringify(got) === JSON.stringify(want) || fail(`${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);

// ───────────────────────────── the recipes ─────────────────────────────
const WEATHER = ['Thunder1', 'Thunder2', 'Thunder3']; // the remake has no weather
const asked = new Set();
for (const fx of [...sheets.game.fx, ...sheets.game.environment[0].children]) for (const c of fx.children ?? []) for (const name of String(c.sounds ?? '').split(/\s+/).filter(Boolean)) asked.add(name);
for (const name of asked) if (!RECIPES[name] && !WEATHER.includes(name)) fail(`the sheet plays "${name}", which has no recipe`);
for (const name of Object.keys(RECIPES)) if (!asked.has(name) && !['Click1', 'LongPress1'].includes(name)) fail(`the recipe "${name}" is played by nothing`);
const prints = new Map();
for (const name of [...Object.keys(RECIPES), ...Object.keys(MUSIC)]) {
  const [peak] = RECIPES[name] ?? MUSIC[name];
  const x = renderSound(name);
  let most = 0;
  let sum = 0;
  for (const s of x) {
    if (!Number.isFinite(s)) most = NaN;
    most = Math.max(most, Math.abs(s));
    sum += s * s;
  }
  if (!(Math.abs(most - peak) < 1e-4)) fail(`${name}: its peak is ${most}, its recipe says ${peak}`);
  if (Math.abs(x[x.length - 1]) > 0.02) fail(`${name}: ends with a click (${x[x.length - 1].toFixed(3)})`);
  const print = `${x.length} ${sum}`;
  if (prints.has(print)) fail(`${name} is the same sound as ${prints.get(print)}`);
  prints.set(print, name);
}
same('a sound repeats exactly', Buffer.from(renderSound('Undead1').buffer).equals(Buffer.from(renderSound('Undead1').buffer)), true);

// ───────────────────────────── the loudspeaker ─────────────────────────────
same('loudness by distance', [0, 3, 4.5, 9, 12].map((d) => loudness(d)), [1, 1 - 9 / 81, 0.75, 0, 1 - 144 / 81]);
same('loudness never passes 1', loudness(0, 3), 1);

/** A stand-in for an AudioContext that writes down what is played. */
function stand() {
  const log = [];
  let running = true;
  const param = (at) => ({
    value: 0,
    setValueAtTime: (v, t) => at.push(['set', v, t]),
    linearRampToValueAtTime: (v, t) => at.push(['ramp', v, t]),
    cancelScheduledValues: () => at.push(['cancel']),
  });
  return {
    log,
    currentTime: 10,
    get state() {
      return running ? 'running' : 'suspended';
    },
    suspend: () => (running = false),
    resume: () => (running = true),
    destination: {},
    createBuffer: (channels, length, rate) => ({ length, rate, copyToChannel() {} }),
    createGain: () => {
      const at = [];
      return { at, gain: param(at), connect() {} };
    },
    createBufferSource: () => {
      const one = { connect: (gain) => (one.gain = gain), start: () => log.push(one), stop: (t) => (one.stopped = t) };
      return one;
    },
  };
}
const shelf = () => {
  const kept = new Map();
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
};
{
  const context = stand();
  let now = 0;
  const store = shelf();
  const s = new Loudspeaker({ make: () => context, now: () => now, store });
  s.play('Drop1');
  same('before the page is touched nothing sounds', context.log.length, 0);
  s.unlock();
  now = 1000;
  same('a sound', [s.play('Drop1', 0.5), context.log.length, context.log[0]?.gain.gain.value], [true, 1, 0.5]);
  now = 1100;
  same('100 ms later it is too early', s.play('Drop1'), false);
  same('another sound is not', s.play('Click1'), true);
  now = 1101;
  same('101 ms later it is not', s.play('Drop1'), true);
  now = 2000;
  same('silence, an unknown name', [s.play('Drop1', 0), s.play('Drop1', -1), s.play('NoSuch')], [false, false, false]);
  s.toggle('sounds');
  same('the sounds are off', s.play('Drop1'), false);
  same('and stay off', new Loudspeaker({ make: () => context, store }).sounds, false);
  s.toggle('sounds');
  s.sleep(true);
  now = 3000;
  same('out of sight nothing sounds', s.play('Drop1'), false);
  s.sleep(false);

  const music = () => context.log.filter((x) => x.gain.at.length > 0);
  const made = async () => {
    for (let i = 0; i < 500 && s.making; i++) await new Promise((resolve) => setTimeout(resolve, 10));
  };
  now = 0;
  s.now = () => performance.now();
  s.listen('Day', false);
  await made();
  same('the music rises from nothing to a fifth in four seconds', [music().length, music()[0]?.loop, music()[0]?.gain.at], [1, false, [['set', 0, 10], ['ramp', 0.2, 14]]]);
  s.listen('Wave', true);
  await made();
  same('the next piece loops', [music().length, music()[1]?.loop], [2, true]);
  same('and the one before falls silent and stops', [music()[0].gain.at.slice(-1)[0], music()[0].stopped], [['ramp', 0, 14], 14]);
  s.listen('Wave', true);
  same('the same again is nothing new', music().length, 2);
  s.toggle('music');
  same('the music is off', [s.piece, music()[1].stopped], [null, 14]);
  same('the two switches', soundButtons(s).match(/data-what="\w+">[^<]+/g), ['data-what="music">音乐：关', 'data-what="sounds">音效：开']);
}

// ───────────────────────────── the country ─────────────────────────────
{
  const at = (minute, waveActive = false) => ({ config: { startTime: minute }, state: { total: 0, waveActive } });
  same('day and night', [0, 287, 288, 1079, 1080, 1439].map((m) => seasonOf(at(m))), ['Night', 'Night', 'Day', 'Day', 'Night', 'Night']);
  same('a wave is neither', seasonOf(at(700, true)), 'Wave');
  same('the clock goes round', seasonOf({ config: { startTime: 1400 }, state: { total: 700, waveActive: false } }), 'Day');
  const heard = [];
  const speaker = { listen: (name, loop) => heard.push(`${name} ${loop}`), play: (name) => heard.push(name) };
  const c = new Country(sheets.game.environment, speaker, () => 0);
  const run = (seconds, sim) => {
    for (let i = 0; i < seconds * 10; i++) c.update(0.1, sim);
    return heard.splice(0);
  };
  same('the day: its music once, a bird every 15 s at the soonest', run(31, at(700)), ['Day false', 'Day1', 'Day1']);
  same('the night: its music, crickets every 15 s, an owl every 30', run(31, at(0)).sort(), ['Night false', 'Night1', 'Night1', 'Night3']);
  same('a wave: drums over and over', run(14, at(0, true)), ['Wave true']);
}

// ───────────────────────────── who is heard ─────────────────────────────
{
  const sim = createSimulation(sheets, 'battle_island', { seed: 3, player: true });
  const view = Object.create(SimulationView.prototype);
  Object.assign(view, { sim, world: { size: sim.size, heights: new Float32Array((sim.size + 1) ** 2) }, flash: new Map(), ghosts: [], wobbles: new Map() });
  const particles = { spawn() {}, clear() {}, live: [] };
  const effects = new Effects(readEffects(sheets.game), particles, {});
  view.attachEffects(effects, particles);
  effects.onEvent = null; // the picture is not looked at here
  let heard = [];
  view.speaker = { play: (name, volume) => heard.push([name, volume]) };
  const player = sim.player;
  const after = (what, names, act) => {
    effects.consume(sim);
    heard = [];
    act();
    effects.consume(sim);
    const got = [...new Set(heard.map(([name]) => name.replace(/\d+$/, '')))].sort();
    same(what, got, [...names].sort());
    return heard;
  };
  const give = (id, slot) => {
    const item = sim.spawn(sim.registry.get(id), player.x, player.y);
    player.putItem(item, slot);
    return item;
  };
  for (const item of sim.itemsOf(player)) sim.remove(item); // its hands are empty
  const axe = give('stone_axe', -4);
  axe.x += 6; // where it was made says nothing: it is in the hand
  const tree = sim.spawn(sim.registry.get('palmtree'), player.x + 3, player.y);
  const sound = after('an axe in the hand that strikes a tree', ['WoodHit'], () => sim.emit('attack', axe.id, tree.id));
  same('is heard where its holder is', sound[0]?.[1], 1);
  sim.detach(axe, player.x + 3, player.y);
  same('what lies three cells off is fainter', after('an axe dropped', ['Drop'], () => sim.emit('dropItem', player.id, axe.id))[0]?.[1], 1 - 9 / 81);
  const hammer = give('hammer', -4);
  const wall = sim.spawn(sim.registry.get('wood_fence'), player.x + 1, player.y);
  // the hammer rings (one of two sounds) and the fence is heard under it
  after('a fence mended', ['AnvilCraft', 'Hammering'], () => {
    for (let i = 0; i < 40; i++) sim.emit('heal', wall.id, hammer.id);
  });
  const bag = give('machete', 3);
  after('a machete in the backpack is not heard', [], () => sim.emit('craft', bag.id, bag.id));
  after('nor is one that strikes from there', [], () => sim.emit('attack', bag.id, tree.id));
  sim.detach(hammer, player.x, player.y);
  const cup = give('bamboo_cup', -4);
  after('a cup that draws water', ['Water'], () => sim.emit('extract', player.id, tree.id));
  after('a cup that draws none', ['Rotate'], () => sim.emit('extractFailed', player.id, cup.id));
  after('a full cup: its holder is refused', ['Denied'], () => sim.emit('toolFull', player.id, cup.id));
  const mine = sim.spawn(sim.registry.get('land_mine'), player.x, player.y + 1);
  after('a bomb that says twice it bursts is heard once', ['Explosion'], () => {
    sim.emit('explode', mine.id, mine.id);
    sim.emit('explode', mine.id, mine.id);
  });
  same('once', heard.length, 1);
  same('a companion joins', after('linking', ['Equip'], () => sim.emit('link', player.id, tree.id)).length, 1);

  // two minutes of battle, as they come
  heard = [];
  for (let i = 0; i < 120 * 60; i++) {
    sim.step(1 / 60);
    effects.consume(sim);
    effects.update(1 / 60, sim);
  }
  const names = [...new Set(heard.map(([name]) => name.replace(/\d+$/, '')))];
  const unknown = heard.filter(([name]) => !RECIPES[name]);
  if (unknown.length) fail(`the battle plays ${unknown[0][0]}, which has no recipe`);
  for (const want of ['Punch', 'ArrowHit']) if (!names.includes(want)) fail(`two minutes of battle without one ${want} (${names.join(' ')})`);
  if (!names.some((n) => n.startsWith('DeadEnemy')) || heard.some(([, v]) => Number.isNaN(v) || v > 1)) fail(`two minutes of battle: ${names.join(' ')}`);
  console.log(`${asked.size} sounds of the sheet, ${Object.keys(RECIPES).length} recipes, ${Object.keys(MUSIC).length} pieces of music; two minutes of battle: ${heard.length} sounds of ${names.length} kinds — ${names.sort().join(' ')}`);
}

// ───────────────────────────── the page ─────────────────────────────
if (!process.argv.includes('--node') && problems.length === 0) {
  const site = await servePage();
  const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_ARGS });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    const state = () => page.evaluate(() => ({ context: __sound.context?.state ?? null, piece: __sound.piece?.name ?? null, played: Object.fromEntries(__sound.played), buttons: [...document.querySelectorAll('#ui .sound button')].map((b) => b.textContent) }));
    const until = (what, fn, arg) => page.waitForFunction(fn, arg, { timeout: 120000 }).catch(() => fail(`the page: ${what} never came`));

    page.setDefaultNavigationTimeout(180000); // as in save-check: the page is long in loading on a busy machine
    await page.goto(`${site.url}?screen=menu`);
    await until('the menu', () => window.__sound && document.querySelector('#ui .sound button'));
    same('the menu, untouched', (await state()).context, null);
    await page.mouse.click(640, 690);
    await until('the menu\'s music', () => __sound.piece?.name === 'Menu' && __sound.context.state === 'running');

    await page.goto(`${site.url}?map=battle_island`);
    await until('the battle', () => window.__play && document.querySelector('#ui .sound button'));
    // a real click, where a person's would land: nothing may lie over the two switches
    await page.mouse.click(...(await page.evaluate(() => { const b = document.querySelector('#ui [data-what="sounds"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })));
    await until('the sounds switched off', () => document.querySelector('#ui [data-what="sounds"]').textContent === '音效：关');
    await until('the battle\'s music', () => ['Day', 'Night', 'Wave'].includes(__sound.piece?.name));
    await page.reload();
    await until('the battle again', () => window.__play && document.querySelector('#ui .sound button'));
    same('the switch is remembered', (await state()).buttons, ['音乐：开', '音效：关']);
    await page.mouse.click(...(await page.evaluate(() => { const b = document.querySelector('#ui [data-what="sounds"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })));
    await until('the sounds switched on', () => document.querySelector('#ui [data-what="sounds"]').textContent === '音效：开');
    await page.evaluate(() => document.querySelector('#ui [data-kind="hand"]').click());
    await until('a click', () => __sound.played.get('Click1') > 0 && __sound.context.state === 'running');
    await until('something of the battle', () => [...__sound.played.keys()].some((n) => /^(Arrow|Punch|Undead|Footsteps|Fire|Active)/.test(n)));
    if (errors.length) fail(`the page logged ${errors[0]}`);
    console.log(`the page: ${JSON.stringify(await state())}`);
  } catch (err) {
    fail(`the page: ${err.message}`);
  } finally {
    await browser.close();
    await site.close();
  }
}

if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  process.exit(1);
}
console.log('what is heard holds');
