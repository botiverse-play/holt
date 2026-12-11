// Checks the main menu: what src/menu.js reads from game.dl (Node), then the page itself in headless Chromium.
//
//   node tools/menu-check.mjs [--node] [--shots <dir>]     (--node: the first half only, no browser)
//
// In Node: the menu names a map that maps.dl has; all it places are records, drawn as shapes whose parts all
// have a colour; the four entries (player, fortress, battle, join) stand on dry land; the four players face
// the campfire; the levels are the sheet's three with the Story chain of LevelManager.e; the battle entry
// starts a Battle level and the Story entry starts the level the menu's world names; a map's own things are what they were.
// In the page: with no query the menu shows, lit and not blank, each label inside the frame and over its
// thing; a tap on a thing opens its dialog and a tap on bare ground closes it; "开始游戏" in the battle dialog
// opens the battle, which is played; the battle's "主菜单" comes back; the Story dialog's start opens its
// map; a game's query opens the game and not the menu.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { ENTRIES, MENU_ZOOM, actionsOf, levelsOf, menuTarget, readMenu, yawOf } from '../src/menu.js';
import { SHAPES, lookOf } from '../src/props.js';
import { WATER_LEVEL, buildWorld, readSheets, recordsOf } from '../src/world.js';
import { CHROME_ARGS, chromePath, servePage } from './serve.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const shots = args.includes('--shots') ? path.resolve(args[args.indexOf('--shots') + 1]) : null;
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(root, 'data', `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);

// ───────────────────────────── the sheet ─────────────────────────────
const menu = readMenu(sheets);
const raw = sheets.game.menu[0];
const byId = new Map(recordsOf(sheets.content).map((r) => [r.id, r]));
if (menu.mapKey !== 'coast' || menu.mapName !== raw.map) fail(`the menu stands on "${menu.mapKey}", the sheet says ${raw.map}`);
if (menu.world !== 'Archipelago') fail(`the Story entry starts "${menu.world}", not the original's default Archipelago`);
if (menu.time !== raw.time || menu.camera[0] !== raw.cameraX || menu.camera[1] !== raw.cameraY) fail('the menu does not hold the sheet\'s time and camera offset');
if (menu.adds.length !== raw.children.length) fail(`the sheet places ${raw.children.length} things, the menu has ${menu.adds.length}`);
for (const add of menu.adds) {
  if (!byId.has(add.dna)) fail(`the menu places "${add.dna}", which is not a record`);
  const look = lookOf(add.dna, byId.get(add.dna));
  if (!look) fail(`nothing is drawn for the menu's ${add.dna}`);
  else if (look.shape === 'pouch') fail(`the menu's ${add.dna} has no shape of its own (it is drawn as a bundle)`);
  else if (look.shape !== 'figure') {
    if (!SHAPES[look.shape]) fail(`the menu's ${add.dna} is drawn as "${look.shape}", which is not a shape`);
    else SHAPES[look.shape].forEach((part, i) => {
      if ((part[part.length - 1].color ?? look.colors[i]) === undefined) fail(`part ${i} of ${look.shape} has no colour`);
    });
  }
}
const tags = menu.entries.map((e) => e.tag).sort().join(' ');
if (tags !== Object.keys(ENTRIES).sort().join(' ')) fail(`the entries are "${tags}"`);
for (const tag of Object.keys(ENTRIES)) if (raw.children.filter((c) => c.tag === tag).length !== 1) fail(`the sheet has not exactly one "${tag}"`);

const own = buildWorld(sheets, menu.mapKey);
const world = buildWorld(sheets, menu.mapKey, menu.adds);
if (world.things.length !== own.things.length + menu.adds.length) fail(`the scene has ${world.things.length} things: the map's ${own.things.length} and the menu's ${menu.adds.length} do not add up`);
if (world.loose.length) fail(`nothing is drawn for ${world.loose.join(', ')}`);
// the maps' own lists have a `rotation` of their own (26 entries): it must not make their figures stand still
for (const key of Object.keys(sheets.maps).filter((k) => sheets.maps[k]?.terrain)) {
  if (buildWorld(sheets, key).things.some((t) => 'tag' in t || 'rotation' in t || 'h' in t)) fail(`${key}: a thing the map places itself carries a key of the menu (tag, rotation, h)`);
}
if (world.things.slice(0, own.things.length).some((t) => 'tag' in t || 'rotation' in t)) fail('with the menu in the scene, the map\'s own things carry the menu\'s keys');
for (const e of menu.entries) {
  const t = world.things.find((x) => x.tag === e.tag);
  if (!t) fail(`the entry ${e.tag} has no thing in the scene`);
  else if (world.terrainAt(t.x, t.y).height < WATER_LEVEL) fail(`the entry ${e.tag} stands in the water`);
  if (!(e.h >= 1)) fail(`the label of ${e.tag} stands ${e.h} over it`);
}
// the four players face the fire between them
const fire = menu.adds.find((a) => a.dna === 'campfire');
const players = menu.adds.filter((a) => a.dna === 'player_male');
if (players.length !== 4) fail(`the scene has ${players.length} players, not four`);
for (const p of players) {
  const yaw = yawOf(p.rotation);
  const to = [fire.x - p.x, fire.y - p.y];
  const facing = (Math.sin(yaw) * to[0] + Math.cos(yaw) * to[1]) / Math.hypot(...to);
  if (!(facing > 0.7)) fail(`the player at ${p.x},${p.y} (rotation ${p.rotation}) does not face the fire (cos ${facing.toFixed(2)})`);
}
const [tx, ty] = menuTarget(menu);
const me = menu.adds.find((a) => a.tag === 'player');
if (Math.abs(tx - (me.x + 0.5 + raw.cameraX)) > 1e-9 || Math.abs(ty - (me.y + 0.5 + raw.cameraY)) > 1e-9) fail('the camera does not look at the player\'s cell and the sheet\'s offset');

// the levels and what the entries start
const levels = levelsOf(sheets);
if (levels.map((l) => `${l.id}:${l.mode}:${l.key}:${l.unlocked}`).join(' ') !== 'BattleIsland:Battle:battle_island:true Archipelago:Story:archipelago:true Coast:Story:coast:false') fail(`the levels are ${JSON.stringify(levels)}`);
if (!levelsOf(sheets, new Set(['Archipelago'])).find((l) => l.id === 'Coast').unlocked) fail('Coast does not open when Archipelago is completed');
const entry = (tag) => menu.entries.find((e) => e.tag === tag);
for (const pick of [(l) => l[0], (l) => l[l.length - 1]]) {
  const a = actionsOf(entry('battle'), sheets, menu, pick);
  if (a.length !== 1 || a[0].go !== '?map=battle_island') fail(`the battle entry does ${JSON.stringify(a)}`);
}
const story = actionsOf(entry('fortress'), sheets, menu);
if (story.length !== 1 || story[0]?.disabled || story[0]?.go !== '?map=archipelago') fail(`the Story entry does ${JSON.stringify(story)}`);
for (const tag of ['player', 'join']) if (actionsOf(entry(tag), sheets, menu).length !== 0) fail(`the ${tag} entry starts something`);
console.log(`the menu: ${menu.adds.length} things on ${menu.mapName}, entries ${menu.entries.map((e) => e.tag).join(' ')}, ${levels.length} levels`);

// ───────────────────────────── the page ─────────────────────────────
if (!args.includes('--node')) {
  const site = await servePage();
  const browser = await chromium.launch({ executablePath: chromePath(), args: CHROME_ARGS });
  const W = 1280;
  const H = 720;
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    page.setDefaultTimeout(180000); // a busy machine draws a frame in seconds
    const consoleErrors = [];
    page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    const started = async (what) => {
      await page.waitForFunction((name) => window[name] || window.__RENDER_ERROR__, what, { timeout: 120000 });
      const error = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
      if (error) throw new Error(`the page did not start: ${error.split('\n')[0]}`);
    };

    // one frame of the menu, as the tools draw it
    await page.goto(`${site.url}?screen=menu&capture=1`);
    await started('__RENDER_DONE__');
    const done = await page.evaluate(() => window.__RENDER_DONE__);
    if (done.stats.blank) fail('the menu\'s frame is blank');
    if (done.stats.errors?.length) fail(`WebGPU reported ${done.stats.errors[0]} while drawing the menu`);
    if (done.world.key !== 'coast' || done.world.things !== world.things.length) fail(`the menu's scene is ${done.world.key} with ${done.world.things} things, Node has ${world.things.length}`);
    if (done.world.agents !== world.things.filter((t) => t.shape === 'figure').length) fail(`the menu draws ${done.world.agents} figures`);
    const state = await page.evaluate(() => window.__menu.state());
    for (const l of state.labels) {
      if (!(l.at[0] > 60 && l.at[0] < W - 60 && l.at[1] > 40 && l.at[1] < H - 20)) fail(`the label of ${l.tag} is at ${l.at.map((v) => v.toFixed(0))}, not inside the frame`);
    }
    const dom = await page.evaluate(() => [...document.querySelectorAll('#ui .mlabel')].map((b) => ({ tag: b.dataset.tag, text: b.textContent, box: b.getBoundingClientRect().toJSON() })));
    if (dom.length !== 4) fail(`the page shows ${dom.length} labels`);
    for (let i = 0; i < dom.length; i++) {
      for (let j = i + 1; j < dom.length; j++) {
        const a = dom[i].box;
        const b = dom[j].box;
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) fail(`the labels of ${dom[i].tag} and ${dom[j].tag} overlap`);
      }
    }
    if (shots) await page.screenshot({ path: path.join(shots, 'menu.png') });
    // the scene is lit and has things in it: many colours, not one flat one
    const colours = await page.evaluate(() => {
      const c = document.getElementById('view');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 4 * 97) seen.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3));
      return seen.size;
    });
    if (colours < 60) fail(`the menu's frame has ${colours} colours`);

    // a tap on each thing opens its dialog; a tap on bare ground closes it
    for (const e of menu.entries) {
      const open = await page.evaluate((tag) => window.__menu.tap(tag), e.tag);
      const s = await page.evaluate(() => window.__menu.state());
      if (open !== e.tag || s.dialog !== e.title) fail(`a tap on the ${e.tag} thing opens "${s.dialog}"`);
      const want = actionsOf(e, sheets, menu).map((a) => `${a.label}:${a.disabled ? 'off' : a.go}`).join(' ');
      const got = s.buttons.filter((b) => b.text !== '关闭').map((b) => `${b.text}:${b.disabled ? 'off' : b.query}`).join(' ');
      if (want !== got) fail(`the ${e.tag} dialog has the buttons "${got}", not "${want}"`);
      if (shots) await page.screenshot({ path: path.join(shots, `menu-${e.tag}.png`) });
      if (!(await page.evaluate(() => window.__menu.press({ kind: 'close' })))) fail(`the ${e.tag} dialog has no close button`);
      if ((await page.evaluate(() => window.__menu.state())).open !== null) fail(`the ${e.tag} dialog does not close`);
    }
    // a real click on a label does the same as a tap on the thing
    await page.click('#ui .mlabel[data-tag="fortress"]');
    if ((await page.evaluate(() => window.__menu.state())).dialog !== ENTRIES.fortress.title) fail('a click on the Story label does not open its dialog');
    if (await page.evaluate(() => window.__menu.press({ kind: 'go', query: '?map=battle_island' }))) fail('the Story dialog starts a battle');
    await page.evaluate(() => window.__menu.press({ kind: 'close' }));
    if (consoleErrors.length) fail(`the console shows ${consoleErrors[0].slice(0, 200)} on the menu`);

    // with no query: the menu, running; its battle entry opens the battle, and the battle comes back
    consoleErrors.length = 0;
    await page.goto(site.url);
    await started('__menu');
    if (await page.evaluate(() => Boolean(window.__play))) fail('with no query the page is a game, not the menu');
    await page.waitForSelector('#ui .mlabel[data-tag="battle"]', { timeout: 120000 });
    await page.click('#ui .mlabel[data-tag="battle"]');
    await page.waitForSelector('#ui .mdialog button[data-kind="go"]', { timeout: 120000 });
    await Promise.all([page.waitForNavigation({ timeout: 120000 }), page.click('#ui .mdialog button[data-kind="go"]')]);
    if (new URL(page.url()).search !== '?map=battle_island') fail(`"开始游戏" opened ${page.url()}`);
    await started('__play');
    const playing = await page.evaluate(() => ({ menu: Boolean(window.__menu), player: window.__play.state().player !== null, key: window.__world.key }));
    if (playing.menu || !playing.player || playing.key !== 'battle_island') fail(`after "开始游戏" the page holds ${JSON.stringify(playing)}`);
    await page.waitForSelector('#ui .wave button[data-kind="menu"]', { timeout: 120000 });
    if (shots) await page.screenshot({ path: path.join(shots, 'menu-battle.png') });
    await Promise.all([page.waitForNavigation({ timeout: 120000 }), page.click('#ui .wave button[data-kind="menu"]')]);
    if (new URL(page.url()).search !== '') fail(`"主菜单" opened ${page.url()}`);
    await started('__menu');
    if (consoleErrors.length) fail(`the console shows ${consoleErrors[0].slice(0, 200)} between the menu and the battle`);

    // a game's query is a game: the map alone, without the menu's things
    // (`play=0`: the map as placed; played, a story map is generated and holds hundreds of things)
    await page.goto(`${site.url}?capture=1&map=coast&play=0`);
    await started('__RENDER_DONE__');
    const plain = await page.evaluate(() => ({ menu: Boolean(window.__menu), things: window.__world.things }));
    if (plain.menu || plain.things !== own.things.length) fail(`?map=coast shows ${plain.things} things${plain.menu ? ' and the menu' : ''}, the map places ${own.things.length}`);
    console.log(`the page: the menu at zoom ${MENU_ZOOM} with ${dom.map((d) => d.text).join(' · ')}, ${colours} colours; every dialog opens and closes; the battle starts from the menu and comes back`);
  } catch (err) {
    // a step that never happens (a label that cannot be clicked, a page that never starts) is a problem like the others
    fail(`the page check stopped: ${String(err?.message ?? err).split('\n')[0]}`);
  } finally {
    await browser.close();
    await site.close();
  }
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems.slice(0, 20)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('the menu holds');
