// Checks what the HUD shows (src/hud.js) in Node: no browser. The HUD is plain DOM, so it is rendered here
// against a stand-in root and its markup is read — every state the player can be in must render, and must
// show what the simulation holds.
//
//   node tools/hud-check.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Hud } from '../src/hud.js';
import { actionsFor, command, recipesFor } from '../src/sim/player.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);

const sim = createSimulation(sheets, 'battle_island', { seed: 3, player: true });
const p = sim.player;
const state = { sim, player: p, panel: null, pending: null, toasts: [], cool: 0, slots: null };
const parts = {};
const root = {
  innerHTML: '',
  addEventListener() {},
  querySelector: (selector) => parts[selector] ?? (parts[selector] = { innerHTML: '' }),
  querySelectorAll: () => [],
};
const hud = new Hud(root, () => {});
const show = () => {
  try {
    hud.render(state);
  } catch (err) {
    fail(`render: ${err.message}`);
  }
  return Object.fromEntries(Object.entries(parts).map(([k, v]) => [k.match(/data-part="(\w+)"/)[1], v.innerHTML]));
};
const count = (html, what) => html.split(what).length - 1;
const step = (seconds) => {
  for (let i = 0; i < seconds * 60; i++) sim.step(1 / 60);
};

// 1. the start: bars, the wave, the backpack with what the map starts with
let html = show();
if (count(html.hotbar, 'class="tile') !== 25) fail(`hotbar: ${count(html.hotbar, 'class="tile')} tiles, not 5 equipment slots and 20 backpack slots`);
if (!/生命 \d+\/250/.test(html.bars) || !/耐力 \d+\/200/.test(html.bars)) fail(`bars: "${html.bars}"`);
if (!/第 \d+ 波/.test(html.wave) || !/敌人 0/.test(html.wave) || !/守夜者 500\/500/.test(html.wave)) fail(`wave: "${html.wave}"`);
if (!html.hotbar.includes('data-kind="held"') || !html.hotbar.includes('>10</b>')) fail('hotbar: the machete in the hand or the ten arrows are not shown');
if (html.panel || html.banner) fail('start: a panel or a banner is open');
// the slots: the hand is a button and a place to drop, every slot of the backpack a place to drop, a slot that
// holds something a button that can be dragged (src/slots.js)
if (!/data-kind="held" data-drag="hand" data-drop="hand"/.test(html.hotbar)) fail('hotbar: the hand\'s slot is not a button that can be dragged and dropped on');
if (count(html.hotbar, 'data-drop="bag"') !== 20) fail(`hotbar: ${count(html.hotbar, 'data-drop="bag"')} slots of the backpack take a drop, not 20`);
if (count(html.hotbar, 'data-kind="item" data-drag="bag"') !== sim.itemsOf(p).filter((i) => i.slot >= 0 && p.container.first(i.slot) === i).length) fail('hotbar: not every slot that holds something is a button that can be dragged');
// while taps on a slot wait, its number is what the original's label shows
state.slots = { shown: (where, slot, n) => (where === 'bag' && n === 10 ? 8 : n) };
html = show();
if (!html.hotbar.includes('>8</b>') || html.hotbar.includes('>10</b>')) fail('hotbar: the arrows\' slot does not show the number its taps leave');
state.slots = null;
html = show();

// 2. the table's recipes: one row per recipe, with what is held and what is needed
const table = sim.entities.find((e) => e.dna.id === 'wood_table');
for (let i = 0; i < 8; i++) sim.give(p, sim.spawn(sim.registry.get('stick'), p.x, p.y));
state.panel = { kind: 'recipes', stationId: table.id, x: table.cellX, y: table.cellY };
html = show();
const rows = recipesFor(p, table).length;
if (count(html.panel, 'class="row') !== rows || rows < 8) fail(`panel: ${count(html.panel, 'class="row')} rows for ${rows} recipes`);
if (!/木棍 8\/4/.test(html.panel) || !/data-all="1">×2</.test(html.panel)) fail('panel: the plank row does not show 8/4 sticks and ×2');
if (count(html.panel, 'disabled') !== rows - 1) fail(`panel: ${count(html.panel, 'disabled')} of ${rows} rows are disabled, expected all but the plank`);
state.panel = { kind: 'recipes', stationId: p.id, x: p.cellX, y: p.cellY };
html = show();
if (!/合成（随身）/.test(html.panel) || !/放置</.test(html.panel)) fail('panel: the hand recipes are not shown');
if (!/放在 \d+,\d+ · 点地面换一格/.test(html.panel)) fail('panel: the hand recipes do not say where a product goes');
state.panel = null;

// 3. the row of actions for what is selected
const crate = sim.entities.find((e) => e.dna.id === 'crate');
state.actions = () => ({ entity: crate, items: actionsFor(p, crate) });
html = show();
if (!/data-kind="action" data-index="0" data-id="modify"[^>]*>动手</.test(html.actions) || !/木箱/.test(html.actions)) fail(`actions: the crate's row is "${html.actions}"`);
const hero = sim.entities.find((e) => e.dna.id === 'battle_krafteer');
state.actions = () => ({ entity: hero, items: actionsFor(p, hero) });
html = show();
if (!/data-id="apply"[^>]*>用急救包</.test(html.actions)) fail(`actions: the krafteer's row does not offer the med kit: "${html.actions}"`);
state.actions = () => ({ entity: hero, items: [{ id: 'enter', label: '进入', todo: true }] });
html = show();
if (!/class="todo"[^>]*>进入</.test(html.actions)) fail(`actions: an action the remake does not have is not marked: "${html.actions}"`);
// extract: the tool of the hand, selected by a tap on its ground, offers Extract alone
{
  const cup = sim.spawn(sim.registry.get('bamboo_cup'), p.x, p.y);
  sim.give(p, cup);
  state.actions = () => ({ entity: cup, items: actionsFor(p, cup) });
  html = show();
  if (cup.slot !== -4 || !/data-index="0" data-id="extract">采集</.test(html.actions) || (html.actions.match(/<button/g) ?? []).length !== 1) fail(`actions: the row of the cup in the hand is "${html.actions}"`);
  sim.remove(cup);
}
// link and guard: a krafteer's own actions, and the card says what is linked (EntityStats.S1)
{
  const mate = sim.spawn(sim.registry.get('krafteer'), p.x + 2, p.y);
  state.actions = () => ({ entity: mate, items: actionsFor(p, mate) });
  html = show();
  if (!/data-index="0" data-id="link">同行<.*data-index="1" data-id="guard">驻守</.test(html.actions) || /同行中|驻守中/.test(html.actions)) fail(`actions: a free krafteer's row is "${html.actions}"`);
  mate.linkMode = 1;
  mate.linkOwner = p.id;
  html = show();
  if (!/<i class="link">同行中<\/i>/.test(html.actions) || !/data-id="link">解散<.*data-id="guard">驻守</.test(html.actions)) fail(`actions: the row of what follows is "${html.actions}"`);
  mate.linkMode = 2;
  html = show();
  if (!/<i class="link">驻守中<\/i>/.test(html.actions) || !/data-id="link">解散</.test(html.actions) || /data-id="guard"/.test(html.actions)) fail(`actions: the row of what guards is "${html.actions}"`);
  sim.remove(mate);
}
state.actions = () => null;
html = show();
if (html.actions) fail('actions: a row with nothing selected');
// ActionButton$a.l: for a second after a press the row takes none, and shows it
state.actions = () => ({ entity: crate, items: actionsFor(p, crate) });
state.cool = 0.4;
html = show();
if (!/class="card cool"/.test(html.actions)) fail(`actions: the row does not show that it waits: "${html.actions}"`);
state.cool = 0;
html = show();
if (/cool/.test(html.actions)) fail('actions: the row still waits');
state.actions = () => null;

// 4. looking into a stash
const stash = sim.spawn(sim.registry.get('stash'), p.x + 1, p.y);
for (let i = 0; i < 3; i++) sim.give(stash, sim.spawn(sim.registry.get('stone'), stash.x, stash.y));
command(p, { type: 'view', containerId: stash.id });
step(2);
html = show();
if (!/查看 · 储物箱/.test(html.panel) || !/data-kind="take" data-drag="view" data-slot="0" data-drop="view"/.test(html.panel)) fail(`panel: the stash is not shown (${html.panel.slice(0, 80)})`);
if (count(html.panel, 'data-drop="view"') !== stash.container.size) fail(`panel: ${count(html.panel, 'data-drop="view"')} slots of the stash take a drop, it has ${stash.container.size}`);
command(p, { type: 'view', containerId: -1 });
html = show();
if (html.panel) fail('panel: the stash is still shown after closing it');

// 5. a toast, a pending tap, the end of the battle
state.toasts = [{ text: '背包满了', until: sim.time + 1 }];
state.pending = { kind: 'drag', entityId: crate.id };
html = show();
if (!/背包满了/.test(html.toasts) || !/点地面上的一个格子/.test(html.hint)) fail('toasts or hint: not shown');
state.toasts = [];
state.pending = null;
sim.over = true;
sim.state.gameState = 2;
html = show();
if (!/失守了/.test(html.banner) || !/data-kind="restart"/.test(html.banner)) fail(`banner: "${html.banner}"`);
sim.state.gameState = 1;
html = show();
if (!/守住了/.test(html.banner)) fail('banner: the win is not shown');

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const x of problems) console.log(`  - ${x}`);
  process.exit(1);
}
console.log(`the HUD renders every state: ${rows} recipes at the table, the backpack and its slots, the row of actions, a stash, the end of a battle — the HUD holds`);
