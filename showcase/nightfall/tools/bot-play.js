// A bot that plays the game by the rules: it only does what a player can do — click things in the world (through the
// game's own pointer handling, so the same hit-testing, HUD and refusals apply), click a pack slot to use, hold or
// drop what is in it, and craft from the recipe list. It is never given anything through the debug API.
// It follows the objective chain step by step, gathers what a recipe needs, walks to the bench or forge (and builds
// one when the dead have broken it), puts something down when the pack is full, fishes, eats when hungry, and says
// where it got stuck when it cannot go on.
// It keeps to the land it is on (a flood over the walkable tiles tells what is across the water), gets ready for the
// night when the step has nothing to do just now (a blade, food, a fire, and in a level an arrow tower by the
// shelter), fights what comes at it with the bow at range and a blade at hand, stepping back when the dead are on
// him, and walks to where there is room when a building cannot be put down beside him.
// It does not build walls, and it does not guard the camp: it fights what comes within reach of itself.
// Used by tools/playbot.mjs (headless, no rendering) for balance evaluation and soak runs.
import { RECIPES, ITEMS, MOBS } from '../src/data.js';
import { VIEW_W, VIEW_H, GRID } from '../src/config.js';
import { YIELD, need } from '../src/objectives.js';
import { t } from '../src/i18n.js';

const T = 40;
const FOOD = ['meat_cooked', 'corn_cooked', 'fish_cooked', 'berries_cooked', 'berries', 'corn', 'fish', 'raw_meat', 'meat'];
const RAW = ['raw_meat', 'meat', 'fish', 'corn', 'berries']; // what a fire turns into a meal
const SOURCES = { ...YIELD, berries: ['berry_bush'] }; // what can be gathered where
const STATION = [null, 'workbench', 'forge']; // the place a recipe of each tier is made at (as in game.js)
const STATION_ITEM = [null, 'science', 'workshop']; // the building each of those places is
const HUNTED = { raw_meat: true }; // what only an animal gives
const COOK_FROM = { meat_cooked: 'raw_meat', berries_cooked: 'berries', corn_cooked: 'corn', fish_cooked: 'fish' };
// What a player would part with first when the pack is full: stock no step asks for, then building material.
const DROP_FIRST = ['hide', 'corn_seeds', 'clay', 'rock', 'log', 'planks', 'grass', 'ore', 'rope', 'arrows', 'twigs', 'flint'];
const OPEN = [VIEW_W / 2, VIEW_H * 0.42]; // a point of the view that is never under the HUD

export function playBot(g) {
  const p = g.player;
  const tmp = { x: 0, y: 0 };
  const now = () => g.clock.simTimeMs / 1000;
  const log = []; // { step, id, t }: the game time at which each step was reached
  const state = {
    won: false, died: false, stuck: '', why: '', lastStep: -1, lastN: 0, lastProgress: 0,
    still: 0, atX: 0, atY: 0, backAt: -1e9, lastForage: -1e9, fallsAt: [], notes: {},
  };
  const trace = []; // what it tried, for --trace
  const timeline = []; // why each decision was taken, for --tail
  const bad = new Map(); // things it could not click or get to: left alone for a while
  const badSpots = []; // ground it could not walk to, when a walk was given up on
  const note = (msg) => { if (trace.length >= 400) trace.splice(0, 100); trace.push(`${Math.round(now() * 10) / 10}s ${msg}`); }; // the latest 400

  const click = (sx, sy, button = 0) => g.onPointerDown({ x: sx * g.dpr, y: sy * g.dpr, button, event: { pointerType: 'mouse' } });
  const screenOf = (x, y) => { g.cam25.worldToScreen(x, y, 0, tmp); return [tmp.x, tmp.y]; };
  const onScreen = (sx, sy) => sx >= 0 && sy >= 0 && sx <= VIEW_W && sy <= VIEW_H;
  const inView = (x, y) => { const [sx, sy] = screenOf(x, y); return onScreen(sx, sy); };
  // By night he does not set out for anything far: a trip across the island in the dark is how one dies.
  const tooFarAtNight = (x, y) => g.phase === 'night' && dist(x, y) > 320;
  // Would the HUD take a click here? The bot looks before it clicks, as a player does.
  const hudAt = (sx, sy) => (g.ui?.regions ?? []).some((r) => sx >= r.x && sx <= r.x + r.w && sy >= r.y && sy <= r.y + r.h && (!r.active || r.active()));
  const dist = (x, y) => Math.hypot(x - p.x, y - p.y);
  // What can be walked to from where he stands. The game finds its own way round trees and walls on land, and swims
  // straight at what is not on this land; a flood over the walkable tiles tells the two apart, so that he does not
  // set out for a bush across the water when there is one behind him.
  const reachSet = new Uint8Array(GRID * GRID);
  let reachKey = '';
  let reachAt = -1e9;
  const survey = () => {
    const t = now();
    const key = `${Math.floor(p.x / T)}:${Math.floor(p.y / T)}`;
    if (key === reachKey && t - reachAt < 12) return;
    reachKey = key;
    reachAt = t;
    reachSet.fill(0);
    const sx = Math.floor(p.x / T);
    const sy = Math.floor(p.y / T);
    let start = -1;
    let best = Infinity;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const tx = sx + dx;
        const ty = sy + dy;
        const d = dx * dx + dy * dy;
        if (d < best && tx >= 0 && ty >= 0 && tx < GRID && ty < GRID && g.world.tileOk(tx, ty, true)) { best = d; start = ty * GRID + tx; }
      }
    }
    if (start < 0) return;
    const queue = new Int32Array(GRID * GRID);
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    reachSet[start] = 1;
    while (head < tail) {
      const i = queue[head++];
      const tx = i % GRID;
      const ty = (i - tx) / GRID;
      if (tx + 1 < GRID && !reachSet[i + 1] && g.world.tileOk(tx + 1, ty, true)) { reachSet[i + 1] = 1; queue[tail++] = i + 1; }
      if (tx > 0 && !reachSet[i - 1] && g.world.tileOk(tx - 1, ty, true)) { reachSet[i - 1] = 1; queue[tail++] = i - 1; }
      if (ty + 1 < GRID && !reachSet[i + GRID] && g.world.tileOk(tx, ty + 1, true)) { reachSet[i + GRID] = 1; queue[tail++] = i + GRID; }
      if (ty > 0 && !reachSet[i - GRID] && g.world.tileOk(tx, ty - 1, true)) { reachSet[i - GRID] = 1; queue[tail++] = i - GRID; }
    }
  };
  const onLand = (tx, ty) => tx >= 0 && ty >= 0 && tx < GRID && ty < GRID && reachSet[ty * GRID + tx] === 1;
  // Can he walk to (x, y)? A solid thing is worked from the tile beside it, so the tiles round it count too.
  const canReach = (x, y) => {
    const tx = Math.floor(x / T);
    const ty = Math.floor(y / T);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (onLand(tx + dx, ty + dy)) return true;
    return false;
  };
  const way = (x, y) => (canReach(x, y) ? 0 : 1e6); // what a walk to (x, y) adds to the order things are tried in

  // Click a thing in the world: a few points on its sprite are tried until the game's own pick returns that thing,
  // and the click must leave an order for it (a thing that needs a tool the survivor has not got is refused).
  const clickThing = (x, y, frame, isIt, lift = [0.4, 0.2, 0.6, 0.8]) => {
    const f = g.spriteSize(frame);
    if (!f || tooFarAtNight(x, y)) return false;
    if (!canReach(x, y) && g.phase !== 'day') return false; // across the water in the dark: no
    const [sx, sy] = screenOf(x, y);
    for (const k of lift) {
      for (const dx of [0, -0.22, 0.22]) {
        const px = sx + f.w * dx;
        const py = sy - f.h * k;
        if (!onScreen(px, py) || hudAt(px, py)) continue;
        const hit = g.pickAt(px, py);
        if (!hit || !isIt(hit)) continue;
        click(px, py);
        if (p.order && isIt(p.order)) { note(`click ${frame}`); return true; }
      }
    }
    return false;
  };
  const clickNode = (n) => (bad.get(n) ?? 0) > now() ? false : clickThing(n.x, n.y, g.nodeFrame(n), (h) => h.kind === 'node' && h.node === n);
  const clickStruct = (s) => clickThing(s.x, s.y, g.structFrame(s), (h) => h.kind === 'struct' && h.s === s);
  const clickItem = (it) => clickThing(it.x, it.y, ITEMS[it.id].icon, (h) => h.kind === 'item' && h.item === it);
  const clickMob = (s) => {
    const e = g.zworld.entityAt(s);
    const def = MOBS[g.zstat.kind[s]];
    return clickThing(g.zpos.x[s], g.zpos.y[s], `chars/${g.actorOf(def, g.zstat.mode[s])}/walk/d0/f0`, (h) => h.entity === e, [0.5, 0.3, 0.7]);
  };
  // Walk up beside something: a click on open ground next to it.
  const walkTo = (x, y) => {
    const tx = Math.floor(x / T);
    const ty = Math.floor(y / T);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!onLand(tx + dx, ty + dy)) continue;
      const [sx, sy] = screenOf((tx + dx + 0.5) * T, (ty + dy + 0.5) * T);
      if (!onScreen(sx, sy) || hudAt(sx, sy) || g.pickAt(sx, sy)) continue;
      click(sx, sy);
      if (p.order?.kind === 'move') { note('walk'); return true; }
    }
    return walkToward(x, y);
  };
  // Too far to see, or nothing beside it can be clicked: a click on open ground that takes the survivor toward the
  // thing. The open ground nearest to the thing is tried first; a tree in front of it is passed over.
  const walkToward = (x, y, from = 110) => {
    if (tooFarAtNight(x, y)) return false;
    const t = now();
    let best = null;
    let bestD = Infinity;
    for (let r = from; r <= 330; r += 55) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const wx = p.x + Math.cos(a) * r;
        const wy = p.y + Math.sin(a) * r;
        const d = Math.hypot(wx - x, wy - y);
        if (d >= bestD || !g.world.isLand(wx, wy) || !onLand(Math.floor(wx / T), Math.floor(wy / T))) continue;
        if (badSpots.some((b) => b.until > t && Math.hypot(wx - b.x, wy - b.y) < 100)) continue; // he could not get there
        const [sx, sy] = screenOf(wx, wy);
        if (!onScreen(sx, sy) || hudAt(sx, sy) || g.pickAt(sx, sy)) continue;
        best = [sx, sy];
        bestD = d;
      }
    }
    if (!best) return false;
    click(best[0], best[1]);
    if (p.order?.kind !== 'move') return false;
    note('walk');
    return true;
  };
  // Walk to something that cannot be clicked from here (it is off the screen, behind another thing or under the
  // HUD), or click it when it can.
  const reach = (x, y, clickIt) => clickIt() || walkTo(x, y);

  const slotOf = (id) => p.inv.findIndex((s) => s && s.itemId === id);
  const ownsTool = (kind) => p.inv.some((s) => s && ITEMS[s.itemId].tool?.kind === kind);
  const hold = (slot) => { if (slot >= 0 && p.hand !== slot) g.useSlot(slot); };
  // The freshest blade in the pack: when a worn one has been replaced, the new one is the one to hold.
  const meleeSlot = () => p.inv.reduce((best, s, i) => (s && ITEMS[s.itemId].tool?.kind === 'weapon' && (best < 0 || s.durability01 > p.inv[best].durability01) ? i : best), -1);
  const bowSlot = () => (g.countItem('arrows') > 0 ? p.inv.findIndex((s) => s && ITEMS[s.itemId].tool?.kind === 'bow') : -1);
  // The bow at range, a blade at hand; bare hands when there is neither.
  const holdWeapon = (d = 0) => {
    const m = meleeSlot();
    const b = bowSlot();
    hold(d >= 90 && b >= 0 ? b : m >= 0 ? m : b);
  };

  // Put a pack slot down on the ground: a right-click on the slot, as a player does.
  const dropSlot = (i) => {
    const s = g.ui?.slots?.[i];
    if (s) click(s.x + 25, s.y + 25, 2);
    else click(332 + (i % 12) * 56, i < 12 ? 685 : 621, 2); // the hotbar's own layout (ui.js), when there is no HUD to ask
    return !p.inv[i];
  };
  // The pack is full: a player would put something down. The least useful stack goes: nothing that is held as a
  // tool, eaten, placed, or wanted by the step in hand.
  const makeRoom = (keep = []) => {
    if (p.inv.some((s) => !s)) return true;
    let best = -1;
    let bestRank = Infinity;
    for (let i = 0; i < p.inv.length; i++) {
      const s = p.inv[i];
      if (!s) continue;
      const def = ITEMS[s.itemId];
      if (def.tool || def.food || def.place || def.upgrade || def.bag || def.armor || keep.includes(s.itemId)) continue;
      const rank = DROP_FIRST.indexOf(s.itemId);
      const r = rank < 0 ? DROP_FIRST.length : rank;
      if (r < bestRank) { bestRank = r; best = i; }
    }
    if (best < 0) return false;
    note(`drop ${p.inv[best].itemId}`);
    return dropSlot(best);
  };
  // Is there room to take `item` into the pack (a free slot, or room in its stack)? Makes room when there is none.
  const roomFor = (item) => {
    if (p.inv.some((s) => !s)) return true;
    const st = p.inv.find((s) => s && s.itemId === item);
    return (st && st.count < ITEMS[item].stack) || makeRoom([item]);
  };

  // The nearest node that gives `item` and can be worked with what the survivor owns.
  const source = (item) => {
    const types = SOURCES[item] ?? [];
    const nodes = [];
    let tool = null;
    for (const n of g.nodes) {
      if (n.gone || n.empty || n.def.decor || !types.includes(n.type)) continue;
      if (n.def.drops && n.def.drops[item] === undefined) continue;
      if ((bad.get(n) ?? 0) > now()) continue;
      if (n.def.tool && !ownsTool(n.def.tool)) { tool = tool ?? n.def.tool; continue; }
      nodes.push(n);
    }
    nodes.sort((a, b) => (way(a.x, a.y) + dist(a.x, a.y)) - (way(b.x, b.y) + dist(b.x, b.y)));
    return { nodes, tool };
  };
  // The tool of a kind the survivor would make: the first recipe whose item is such a tool.
  const toolItem = (kind) => RECIPES.find((r) => ITEMS[r.id].tool?.kind === kind)?.id ?? null;

  // Put the thing in pack slot `slot` on a free tile by the survivor.
  const place = (item) => {
    const slot = slotOf(item);
    if (slot < 0) return false;
    const px = Math.floor(p.x / T);
    const py = Math.floor(p.y / T);
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) {
      if (g.whyNot(item, px + dx, py + dy)) continue;
      const [sx, sy] = screenOf((px + dx + 0.5) * T, (py + dy + 0.5) * T);
      if (!onScreen(sx, sy) || hudAt(sx, sy)) continue;
      if (g.placing !== item) g.useSlot(slot);
      const before = g.structures.length;
      click(sx, sy);
      if (g.structures.length > before) { note(`place ${item}`); return true; }
    }
    if (g.placing) click(OPEN[0], OPEN[1], 2); // nothing free beside him: put the thing back, as a right-click does
    // No room beside him: a player would walk to where there is room, and put it down there.
    const far = t('toast.tooFar');
    let best = null;
    let bestD = Infinity;
    for (let dy = -9; dy <= 9; dy++) {
      for (let dx = -9; dx <= 9; dx++) {
        const d = Math.hypot(dx, dy);
        if (d < 2.5 || d >= bestD) continue;
        const tx = px + dx;
        const ty = py + dy;
        const why = g.whyNot(item, tx, ty);
        if (!onLand(tx, ty) || (why && why !== far)) continue;
        bestD = d;
        best = [tx, ty];
      }
    }
    if (best && walkTo((best[0] + 0.5) * T, (best[1] + 0.5) * T)) { note(`walk to room for ${item}`); return true; }
    state.stuck = `no room to place ${item}`;
    return false;
  };

  // Get `n` of `item` into the pack, or make it `times` times when the step counts what was made rather than what is
  // held: craft it when the recipe can be paid for, else gather the first thing that is missing. Returns true when
  // the survivor is busy with it (or already has it).
  const ensure = (item, n, times = 0) => {
    if (!times && g.countItem(item) >= n) return true;
    const onGround = g.ground.find((it) => !it.gone && it.id === item && dist(it.x, it.y) < 400 && !((bad.get(it) ?? 0) > now()));
    if (onGround && roomFor(item) && clickItem(onGround)) return true;
    const r = RECIPES.find((x) => x.id === item);
    if (r) {
      const want = times || 1; // how many times it is to be made
      const why = g.whyNotCraft(r);
      if (why === 'full' && makeRoom([item, ...Object.keys(r.cost)])) return true;
      if (!why) { g.craft(r); note(`craft ${item}`); return true; }
      const st = r.tech > 0 ? g.structures.find((s) => !s.dead && s.def.station === STATION[r.tech]) : null;
      if (r.tech > 0 && !st) {
        // The dead broke the place it is made at: build another, as a player would.
        const sid = STATION_ITEM[r.tech];
        return g.countItem(sid) > 0 ? place(sid) : ensure(sid, 1);
      }
      // Made at a bench or a forge: when it is too far away, walk up to it.
      if (st && dist(st.x, st.y) > 150 && walkTo(st.x, st.y)) return true;
      for (const [id, k] of Object.entries(r.cost)) if (g.countItem(id) < k * want) return ensure(id, k * want);
      state.stuck = why === 'full' ? `no room to craft ${item}` : `cannot craft ${item} (${why})`;
      return false;
    }
    const { nodes, tool } = source(item);
    if (!nodes.length && !tool && HUNTED[item]) {
      // Only an animal gives it: go and get one.
      holdWeapon();
      const s = nearestAnimal();
      if (s < 0) { state.stuck = `no animal for ${item}`; return false; }
      reach(g.zpos.x[s], g.zpos.y[s], () => clickMob(s));
      return true;
    }
    if (nodes.length && !roomFor(item)) { state.stuck = `no room for ${item}`; return false; }
    // The nearest ones first; a thing that cannot be clicked (another stands in front of it, or the HUD is over it)
    // is passed over for a while, as a player would look for one they can see.
    const t = now();
    const near = nodes.slice(0, 10); // sorted: the nearest first
    for (const nd of near) {
      if (clickNode(nd)) return true;
      if (inView(nd.x, nd.y)) bad.set(nd, t + 30); // in sight and still not clickable: something is in front of it
    }
    if (near[0] && walkToward(near[0].x, near[0].y)) return true; // none in sight: walk up to the nearest
    note(`no workable source of ${item}${tool ? ` (needs a ${tool})` : ''}`);
    if (tool) { const tl = toolItem(tool); return tl ? ensure(tl, 1) : (state.stuck = `no way to make a ${tool}`, false); }
    state.stuck = `no source of ${item}`;
    return false;
  };

  // Anything that is hunting the survivor, and at night the dead wherever they are headed.
  const nearestUndead = (range) => {
    let best = -1;
    let bd = range;
    for (let s = 0; s < g.zworld.count; s++) {
      const mode = g.zstat.mode[s];
      if (mode >= 4 || !(mode === 0 || (MOBS[g.zstat.kind[s]].undead && g.phase === 'night'))) continue;
      const d = dist(g.zpos.x[s], g.zpos.y[s]);
      if (d < bd && canReach(g.zpos.x[s], g.zpos.y[s])) { bd = d; best = s; } // one across the water cannot be fought
    }
    return best;
  };
  // The nearest animal that can be hunted: one on land (the hands are busy while swimming, so one in the water
  // cannot be struck), and a crocodile only when there is nothing else.
  const nearestAnimal = () => {
    let best = -1;
    let bestScore = Infinity;
    for (let s = 0; s < g.zworld.count; s++) {
      const def = MOBS[g.zstat.kind[s]];
      if (def.undead || def.ally || g.zstat.mode[s] >= 4) continue;
      const x = g.zpos.x[s];
      const y = g.zpos.y[s];
      const score = way(x, y) + dist(x, y) + (def.swimmer ? 2500 : 0);
      if (score < bestScore) { bestScore = score; best = s; }
    }
    return best >= 0 && g.world.isLand(g.zpos.x[best], g.zpos.y[best]) ? best : -1;
  };
  // The nearest creature of one kind (its sprite name), the dead included.
  const nearestOf = (sprite) => {
    let best = -1;
    let bd = Infinity;
    for (let s = 0; s < g.zworld.count; s++) {
      if (MOBS[g.zstat.kind[s]].sprite !== sprite || g.zstat.mode[s] >= 4) continue;
      const d = way(g.zpos.x[s], g.zpos.y[s]) + dist(g.zpos.x[s], g.zpos.y[s]);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };
  const fire = () => g.structures.find((s) => !s.dead && s.def.fire && s.fuel > 0) ?? g.structures.find((s) => !s.dead && s.def.fire) ?? null;
  // A point of open ground to step back to when the dead are nearly on him: the one farthest from all of them, if it
  // is farther than `gain` from the nearest of them. Null when there is nowhere better to stand than here.
  const stepBack = (gain) => {
    let best = null;
    let bestScore = -1;
    for (const r of [150, 200]) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const wx = p.x + Math.cos(a) * r;
        const wy = p.y + Math.sin(a) * r;
        if (!g.world.isLand(wx, wy) || !onLand(Math.floor(wx / T), Math.floor(wy / T))) continue;
        const [sx, sy] = screenOf(wx, wy);
        if (!onScreen(sx, sy) || hudAt(sx, sy) || g.pickAt(sx, sy)) continue;
        let near = Infinity;
        for (let s = 0; s < g.zworld.count; s++) {
          if (g.zstat.mode[s] >= 4 || !MOBS[g.zstat.kind[s]].undead) continue;
          near = Math.min(near, Math.hypot(g.zpos.x[s] - wx, g.zpos.y[s] - wy));
        }
        if (near > bestScore) { bestScore = near; best = [sx, sy]; }
      }
    }
    return bestScore >= gain ? best : null;
  };

  // Berries from a bush it can really click (one behind a tree or under the HUD is no use), or food lying about.
  const eatFromWorld = () => {
    const t = now();
    const bushes = g.nodes.filter((n) => !n.gone && !n.empty && n.def.drops?.berries && !((bad.get(n) ?? 0) > t))
      .sort((a, b) => (way(a.x, a.y) + dist(a.x, a.y)) - (way(b.x, b.y) + dist(b.x, b.y)));
    for (const b of bushes.slice(0, 8)) {
      if (clickNode(b)) return true;
      if (inView(b.x, b.y)) bad.set(b, t + 30);
    }
    const onGround = g.ground.filter((it) => !it.gone && ITEMS[it.id].food && dist(it.x, it.y) < 300 && canReach(it.x, it.y) && !((bad.get(it) ?? 0) > t))
      .sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y))[0];
    return !!onGround && roomFor(onGround.id) && clickItem(onGround);
  };

  // Cook `item` on a fire: build a fire when there is none, click it while there is raw food (it takes the first in
  // the pack, one click each), and get the raw food when there is none.
  const cook = (item) => {
    const f = fire();
    if (!f) return g.countItem('campfire') > 0 ? place('campfire') : ensure('campfire', 1);
    if (p.inv.some((s) => s && ITEMS[s.itemId].cook)) return reach(f.x, f.y, () => clickStruct(f));
    return ensure(COOK_FROM[item] ?? 'raw_meat', 1);
  };

  // Fish: a cast is a click on open water with the rod in hand; the game walks to the shore and casts.
  const waterNear = () => {
    const out = [];
    for (let r = 60; r <= 700; r += 40) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const x = p.x + Math.cos(a) * r;
        const y = p.y + Math.sin(a) * r;
        if (!g.world.isLand(x, y) && g.shoreNear(x, y)) out.push([x, y]);
      }
    }
    return out;
  };
  const fish = (left) => {
    if (left <= 0) return true;
    if (g.countItem('rod') < 1) return ensure('rod', 1);
    hold(slotOf('rod'));
    for (const [x, y] of waterNear().slice(0, 12)) {
      const [sx, sy] = screenOf(x, y);
      if (!onScreen(sx, sy) || hudAt(sx, sy) || g.pickAt(sx, sy)) continue;
      click(sx, sy);
      if (p.order?.kind === 'fish') { note('cast'); return true; }
    }
    state.stuck = 'no water in reach';
    return false;
  };

  // What the current step asks for.
  const act = (o) => {
    const n = need(o);
    const left = n - g.obj.n; // what the step still counts: it counts events, where `have` is the pack
    if (o.kind === 'have') return ensure(o.item, n);
    if (o.kind === 'craft') return left > 0 ? ensure(o.item, n, Math.ceil(left / (RECIPES.find((x) => x.id === o.item)?.out ?? 1))) : true;
    if (o.kind === 'build') return g.countItem(o.item) > 0 ? place(o.item) : ensure(o.item, 1);
    if (o.kind === 'eat') return g.countItem(o.item) > 0 ? (g.useSlot(slotOf(o.item)), true) : ensure(o.item, 1);
    if (o.kind === 'cook') return left > 0 ? cook(o.item) : true;
    if (o.kind === 'kill') {
      const s = o.mob === 'animal' ? nearestAnimal() : nearestOf(o.mob);
      if (s < 0) { state.stuck = `no ${o.mob} to kill`; return false; }
      holdWeapon(dist(g.zpos.x[s], g.zpos.y[s]));
      return reach(g.zpos.x[s], g.zpos.y[s], () => clickMob(s));
    }
    if (o.kind === 'wave') return true; // nothing to do but get through the nights
    if (o.kind === 'plant') {
      if (left <= 0) return true;
      if (g.countItem('corn_seeds') < left) {
        const lying = g.ground.find((it) => !it.gone && it.id === 'corn_seeds' && dist(it.x, it.y) < 400 && !((bad.get(it) ?? 0) > now()));
        if (lying && roomFor('corn_seeds') && clickItem(lying)) return true;
        if (g.countItem('grass') >= 10 && !p.inv.some((s) => !s) && dropSlot(slotOf('grass'))) return true; // grass is what it can do without
        // Seeds come up with the grass now and then: cut grass until there are enough.
        const { nodes } = source('grass');
        const t = now();
        for (const nd of nodes.slice(0, 10)) {
          if (clickNode(nd)) return true;
          if (inView(nd.x, nd.y)) bad.set(nd, t + 30);
        }
        if (nodes[0] && walkToward(nodes[0].x, nodes[0].y)) return true;
        state.stuck = 'no grass for seeds';
        return false;
      }
      const plot = g.structures.find((s) => !s.dead && s.def.farm && !s.crop);
      if (!plot) return g.countItem('farm_plot') > 0 ? place('farm_plot') : ensure('farm_plot', 1);
      return reach(plot.x, plot.y, () => clickStruct(plot));
    }
    if (o.kind === 'shoot') {
      if (!g.countItem('bow')) return ensure('bow', 1);
      if (!g.countItem('arrows')) return ensure('arrows', 1);
      hold(slotOf('bow'));
      const s = nearestUndead(400) >= 0 ? nearestUndead(400) : nearestAnimal();
      if (s < 0) { state.stuck = 'nothing to shoot'; return false; }
      return reach(g.zpos.x[s], g.zpos.y[s], () => clickMob(s));
    }
    if (o.kind === 'upgrade') {
      const kit = RECIPES.find((r) => ITEMS[r.id].upgrade === 'tower_arrow')?.id ?? 'up_tower_arrow';
      const tower = g.structures.find((s) => !s.dead && s.id === 'tower_arrow' && (s.level ?? 1) < 2);
      if (g.countItem(kit) > 0 && tower) return reach(tower.x, tower.y, () => clickStruct(tower));
      if (!tower) return g.countItem('tower_arrow') > 0 ? place('tower_arrow') : ensure('tower_arrow', 1);
      return ensure(kit, 1);
    }
    if (o.kind === 'tame' || o.kind === 'recruit') {
      const tame = o.kind === 'tame';
      const food = (tame ? ['raw_meat', 'meat'] : ['meat_cooked', 'corn_cooked', 'berries_cooked']).find((id) => g.countItem(id) > 0);
      let best = -1;
      let bd = Infinity;
      for (let s = 0; s < g.zworld.count; s++) {
        const mode = g.zstat.mode[s];
        if (tame ? (mode !== 1 && mode !== 2) || !MOBS[g.zstat.kind[s]].tame : mode !== 6) continue;
        const d = dist(g.zpos.x[s], g.zpos.y[s]);
        if (d < bd) { bd = d; best = s; }
      }
      if (best < 0) { state.stuck = `no one to ${o.kind}`; return false; }
      if (food) return reach(g.zpos.x[best], g.zpos.y[best], () => clickMob(best));
      return tame ? ensure('raw_meat', 1) : cook('meat_cooked');
    }
    if (o.kind === 'fish') return fish(left);
    state.stuck = `unsupported step ${o.id}`;
    return false;
  };

  let tick = 0;
  const decide = () => {
    const t = now();
    survey();
    if (g.mode === 'won') { state.won = true; state.why = 'won'; return false; }
    if (g.mode === 'over') { state.died = true; state.why = 'over'; return false; }
    if (g.modal) {
      if (g.modal.kind === 'down') state.fallsAt.push(g.day); // the night he fell on
      state.why = `modal:${g.modal.kind}`;
      g.modalAction(); // Enter on the dialog: wake up at the shelter
      return true;
    }
    if (g.mode !== 'play') { state.why = `mode:${g.mode}`; return true; }
    if (g.obj.i !== state.lastStep) { state.lastStep = g.obj.i; log.push({ step: g.obj.i, id: g.objectives[g.obj.i]?.id ?? 'end', t: Math.round(t) }); }
    if (g.obj.i !== state.lastStep || g.obj.n !== state.lastN) { state.lastStep = g.obj.i; state.lastN = g.obj.n; state.lastProgress = t; }
    if (t - state.lastProgress > (g.objectives[g.obj.i]?.kind === 'wave' ? 420 : 150)) { state.stuck = `no progress at ${g.objectives[g.obj.i]?.id}`; state.why = 'noprogress'; return false; }
    // Out of the water first: the hands do not work while swimming.
    if (p.swim && !g.fishing && walkToward(p.x, p.y, 30)) { state.why = 'swim'; return true; }
    // The line is out: every click goes to the rod. A bite is struck at once; a foe at hand means reeling in.
    if (g.fishing) {
      const f = g.fishing;
      const foe = nearestUndead(g.phase === 'night' ? 260 : 140);
      if (f.state === 'bite' || foe >= 0) {
        const [sx, sy] = screenOf(f.x, f.y);
        if (onScreen(sx, sy) && !hudAt(sx, sy)) click(sx, sy);
        else click(OPEN[0], OPEN[1]);
        state.why = f.state === 'bite' ? 'fish:strike' : 'fish:reel';
      } else state.why = `fish:${f.state}`;
      return true;
    }
    if (p.order) {
      // Something on top of him while he is busy with something else turns him to it, as it would a player: the
      // click he makes below replaces the order. An attack that is under way goes on.
      const close = p.order.kind === 'mob' ? -1 : nearestUndead(g.phase === 'night' ? 150 : 110);
      if (close >= 0) { state.notes.turned = (state.notes.turned ?? 0) + 1; state.still = 0; }
      else {
        // An order that gets nowhere is dropped, as a player would click elsewhere: no step forward for a few
        // seconds, and nothing being done with the hands. A long walk (or a swim) goes on for as long as it moves.
        const still = dist(p.x, p.y, state.atX, state.atY) < 2; // ten decisions a second
        state.atX = p.x;
        state.atY = p.y;
        state.still = still ? state.still + 1 : 0;
        if (state.still < 60 || p.swingT > 0 || p.workT > 0) { state.why = `order:${p.order.kind}`; return true; }
        const lo = p.order;
        p.order = null;
        state.notes.dropped = (state.notes.dropped ?? 0) + 1;
        state.still = 0;
        // It was not carried out (it cannot be reached): leave that thing, or that ground, alone for a while.
        if (lo.kind === 'move') badSpots.push({ x: lo.x, y: lo.y, until: t + 60 });
        else if (lo.kind === 'node' && !lo.node.gone && !lo.node.empty) { bad.set(lo.node, t + 90); note('gave up on a thing it could not get to'); }
        else if (lo.kind === 'item' && !lo.item.gone) { bad.set(lo.item, t + 90); note('gave up on something on the ground it could not get to'); }
      }
    } else { state.still = 0; state.atX = p.x; state.atY = p.y; }
    // What the current step is counting is not eaten, unless there is nothing else and hunger is pressing.
    const keep = g.objectives[g.obj.i]?.kind === 'have' ? g.objectives[g.obj.i].item : null;
    const food = FOOD.find((id) => g.countItem(id) > 0 && (id !== keep || p.hunger < 20));
    const foe = nearestUndead(g.phase === 'night' ? (bowSlot() >= 0 ? 320 : 260) : 140);
    if (foe >= 0) {
      // A fight is not a stall. Starving is dealt with first: a bite between blows.
      state.lastProgress = t;
      if (food && p.hunger < 20) { state.why = `eat:${food}`; g.useSlot(slotOf(food)); return true; }
      const d = dist(g.zpos.x[foe], g.zpos.y[foe]);
      if (bowSlot() >= 0 && d < 110) {
        // A bow is for keeping them at arm's length: when one is nearly on him he steps back, away from the thick
        // of them, and shoots again when they are at range.
        if (p.order?.kind === 'move' && t - state.backAt < 1.5) { state.why = 'fight:back'; return true; }
        const spot = stepBack(d + 70);
        if (spot) {
          click(spot[0], spot[1]);
          if (p.order?.kind === 'move') { state.backAt = t; state.why = 'fight:back'; return true; }
        }
      }
      state.why = 'fight';
      holdWeapon(d);
      reach(g.zpos.x[foe], g.zpos.y[foe], () => clickMob(foe));
      return true;
    }
    if (p.hunger < 45) {
      if (food) { state.why = `eat:${food}`; g.useSlot(slotOf(food)); return true; }
      if (eatFromWorld()) { state.why = 'forage'; return true; }
      // Nothing it can get to eat: get on with the step rather than stand and starve. Now and then it walks up to
      // the nearest bush, in case the walk brings it out from behind a tree or a panel.
      const bush = g.nodes.filter((n) => !n.gone && !n.empty && n.def.drops?.berries).sort((a, b) => dist(a.x, a.y) - dist(b.x, b.y))[0];
      if (bush && t - state.lastForage > 20 && walkTo(bush.x, bush.y)) { state.lastForage = t; state.why = 'toBush'; return true; }
    }
    if (p.hp < g.maxHp() * 0.5 && FOOD.some((id) => g.countItem(id) > 0) && p.hunger < 85) { state.why = 'heal'; g.useSlot(slotOf(FOOD.find((id) => g.countItem(id) > 0))); return true; }
    const o = g.objectives[g.obj.i];
    if (!o || o.kind === 'end') { state.won = true; state.why = 'end'; return false; }
    // From dusk on he keeps close to the shelter, when there is one: the dead come for it, and for him.
    if (g.phase !== 'day') {
      const home = g.structures.find((s) => !s.dead && s.id === 'shelter');
      if (home && dist(home.x, home.y) > 220 && walkTo(home.x, home.y)) { state.why = 'home'; return true; }
    }
    // A shelter to wake up in: a level does not ask for one, and the dead break the one the chain had built.
    const shelterAt = g.objectives.findIndex((x) => x.item === 'shelter');
    if ((shelterAt < 0 ? !!g.levelId : g.obj.i > shelterAt) && !g.structures.some((s) => !s.dead && s.id === 'shelter')
      && (g.countItem('shelter') > 0 ? place('shelter') : ensure('shelter', 1))) { state.why = 'shelter'; return true; }
    // A weapon before the dead come, whatever the step is.
    if (g.phase !== 'day' && !ownsTool('weapon') && ensure('spear', 1)) { state.why = 'weapon'; return true; }
    // Nothing to do for the step just now (the nights, or a creature that is not about yet): get ready for the
    // night, as a player would. A blade, then food: berries if there are any, else a hunt and a fire.
    if (o.kind === 'wave' || (o.kind === 'kill' && (o.mob === 'animal' ? nearestAnimal() : nearestOf(o.mob)) < 0)) {
      const fed = FOOD.reduce((n, id) => n + g.countItem(id), 0);
      const raw = RAW.reduce((n, id) => n + g.countItem(id), 0);
      // A blade that is nearly worn through is replaced before the night, and the quiver is filled: a player
      // would not wait for the spear to be gone, or go into the night with no arrows for the bow.
      const blade = p.inv[meleeSlot()];
      const worn = !!blade && blade.durability01 < 0.4;
      const quiver = ownsTool('bow') ? g.countItem('arrows') : 99;
      let ready = '';
      if ((!blade || worn) && ensure('spear', worn ? 2 : 1)) ready = 'spear';
      else if (quiver < 12 && ensure('arrows', 12)) ready = 'arrows';
      else if (fed < 6 && eatFromWorld()) ready = 'forage';
      else if (fed < 6 && raw > 0 && cook('meat_cooked')) ready = 'cook';
      else if (fed < 3 && ensure('raw_meat', 1)) ready = 'hunt';
      // A level gives no time to learn the game: by day a player who has learnt it builds a tower by the shelter.
      else if (g.levelId && g.phase === 'day' && !g.objectives.some((x) => x.item === 'tower_arrow')
        && !g.structures.some((s) => !s.dead && s.id === 'tower_arrow')) {
        if (g.countItem('tower_arrow') === 0) ready = ensure('tower_arrow', 1) ? 'tower:make' : '';
        else {
          const home = g.structures.find((s) => !s.dead && s.id === 'shelter');
          if (home && dist(home.x, home.y) > 130 && walkTo(home.x, home.y)) ready = 'tower:home';
          else if (place('tower_arrow')) ready = 'tower:place';
        }
      }
      state.why = `ready:${ready || 'set'}`;
      state.lastProgress = t;
      return true;
    }
    state.stuck = '';
    const busy = act(o);
    state.why = `act:${o.id}:${busy ? 'busy' : 'idle'}${state.stuck ? `:${state.stuck}` : ''}`;
    if (!busy && state.stuck) state.notes.stuck = state.stuck; // why the step could not be worked on, the last time
    if (busy) state.stuck = '';
    state.lastProgress = t;
    return true;
  };
  // Why each decision was taken, kept as a short timeline of changes: what a run was doing when it stopped.
  let lastWhy = '';
  const think = () => {
    state.why = '';
    const go = decide();
    if (state.why !== lastWhy) {
      lastWhy = state.why;
      if (timeline.length >= 160) timeline.splice(0, 40);
      timeline.push(`${Math.round(now() * 10) / 10}s ${state.why}`);
    }
    return go;
  };

  return {
    state,
    log,
    trace,
    timeline,
    avoid: (thing) => bad.get(thing) ?? 0, // until when it is left alone, for the report
    canReach, // whether he can walk to a point from where he stands
    tick() {
      tick++;
      return tick % 6 === 0 ? think() : true; // ten decisions a second
    },
    metrics() {
      return {
        won: state.won ? 1 : 0,
        died: state.died ? 1 : 0,
        stuck: state.stuck ? 1 : 0,
        reached: state.lastStep + 1,
        seconds: Math.round(g.clock.simTimeMs / 1000),
        day: g.day,
        kills: g.kills,
        deaths: g.deaths,
        dropped: state.notes.dropped ?? 0,
      };
    },
  };
}
