// Probe for crossing the sea (2026-12-07): a bridge goes over water from the shore or from another bridge, the living
// walk across it and the dead do not, an axe takes it back down and it survives a save; a raft (4 logs, 2 rope) carries
// the survivor straight across at twice the speed of swimming, no shark bites a rafter and the raft wears out; a shark
// comes for a swimmer in deep water, bites 2.5 s after it appears and then every 2 s for 14, lingers where the swimmer
// left the water and can be killed from the bank.
// Usage: node tools/dbg/sea-check.mjs [--html other-build.html]   (after node build.mjs)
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
// Every check starts from a new run: a save left by the one before would be continued at start-up.
await page.addInitScript(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const base = pathToFileURL(html).href;
const HP = 60000;
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const step = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    check(false, name, `threw: ${String(err.message).split('\n')[0]}`);
  }
};
const near = (a, b, tol) => Math.abs(a - b) <= tol;

/** A new run on the given map, with the helpers the script drives the game with. */
const open = async (query = '') => {
  await page.goto(`${base}?autostart=1&lang=en${query}`);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  await page.evaluate((HP) => {
    const g = window.__game;
    // Real time passes between the scripted steps; stop it from advancing the world (the engine's simulate-only tick
    // does the advancing).
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    g.ui.showCraft = false;
    g.nightSpawned = 999; // no wave
    window.__bites = []; // every blow on the survivor: { dmg, t } in seconds of game time
    g.hurtPlayer = (dmg) => { window.__bites.push({ dmg, t: g.clock.simTimeMs / 1000 }); };
    window.__said = []; // every line the game said
    const say = g.say.bind(g);
    g.say = (key, ms, params) => { window.__said.push(key); return say(key, ms, params); };
    const p = g.player;
    const w = g.world;
    const T = 40;
    const N = Math.round(Math.sqrt(w.biome.length));
    const sea = (tx, ty) => tx < 0 || ty < 0 || tx >= N || ty >= N || w.biome[ty * N + tx] === 0;
    const clear = (x, y, r) => { for (const n of g.nodes) if (Math.hypot(n.x - x, n.y - y) < r) g.removeNode(n); };
    clear(p.x, p.y, 340);
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    window.__sea = {
      T, N, sea, clear,
      here: () => ({ tx: Math.floor(p.x / T), ty: Math.floor(p.y / T), x: p.x, y: p.y, swim: p.swim, raft: p.raft, order: p.order ? p.order.kind : null, speed: g.moveSpeed() }),
      /** Put the survivor on a tile. */
      stand(tx, ty) {
        p.x = (tx + 0.5) * T;
        p.y = (ty + 0.5) * T;
        p.order = null;
        p.path = null;
        p.pathKey = '';
        g.movePlayer(0, 0);
        return this.here();
      },
      deep: (tx, ty) => g.deepWater((tx + 0.5) * T, (ty + 0.5) * T),
      deck: (tx, ty) => w.deck[ty * N + tx],
      water: (tx, ty) => w.isWater((tx + 0.5) * T, (ty + 0.5) * T),
      flows: (tx, ty) => [g.flow.free[ty * N + tx], g.flowAlly.free[ty * N + tx]],
      whyNot: (id, tx, ty) => g.whyNot(id, tx, ty),
      build(id, tx, ty) {
        if (g.whyNot(id, tx, ty)) return null;
        g.debug.build(id, (tx + 0.5) * T, (ty + 0.5) * T);
        return g.structures[g.structures.length - 1];
      },
      struct: (uid) => {
        const s = g.structures.find((x) => x.uid === uid);
        return s ? { id: s.id, hp: s.hp, dead: !!s.dead, tx: s.tx, ty: s.ty } : null;
      },
      /** Spawn `name` at (x, y); `mode` 0 hunts the survivor. */
      spawn(name, x, y, mode, hp = HP) {
        const i = g.zworld.slotOf(g.debug.spawnMob(name, x, y));
        g.zstat.hp[i] = hp;
        if (mode !== undefined) g.zstat.mode[i] = mode;
        return i;
      },
      mob: (i) => {
        const tx = Math.floor(g.zpos.x[i] / T);
        const ty = Math.floor(g.zpos.y[i] / T);
        return { x: g.zpos.x[i], y: g.zpos.y[i], deck: w.deck[ty * N + tx], ground: !sea(tx, ty), d: Math.hypot(g.zpos.x[i] - p.x, g.zpos.y[i] - p.y) };
      },
      count: (id) => g.countItem(id),
      give: (id, n = 1) => g.debug.give(id, n),
      craft: (id) => g.debug.craft(id),
      /** Take `id` in hand (null when it is not in the pack). */
      hand(id) {
        const i = p.inv.findIndex((s) => s && s.itemId === id);
        if (i < 0) return null;
        if (p.hand !== i) g.useSlot(i);
        return g.handTool()?.kind ?? null;
      },
      unhand() { p.hand = -1; },
      slot: (id) => {
        const s = p.inv.find((x) => x && x.itemId === id);
        return s ? { durability01: s.durability01 ?? null } : null;
      },
      wear: (id, v) => { const s = p.inv.find((x) => x && x.itemId === id); if (s) s.durability01 = v; return !!s; },
      /** A pointer press at the screen point over (x, y) in the world, through the game's own handler. */
      press(x, y) {
        const pt = g.cam25.worldToScreen(x, y, 0, g.tmp2);
        g.onPointerDown({ x: pt.x * g.dpr, y: pt.y * g.dpr, button: 0, event: { pointerType: 'mouse' } });
        return p.order ? p.order.kind : null;
      },
      hint: (x, y) => {
        const pt = g.cam25.worldToScreen(x, y, 0, g.tmp2);
        const h = g.sailHint(pt.x, pt.y);
        return h ? h.text : null;
      },
      move: (x, y) => g.setOrder({ kind: 'move', x, y }),
      sail: (x, y) => g.setOrder({ kind: 'sail', x, y }),
      sharks: () => g.sharks.map((s) => ({ x: s.x, y: s.y, state: s.state, hp: s.hp, t: s.t, d: Math.hypot(s.x - p.x, s.y - p.y) })),
      calm: () => g.sharkCalm,
      bites: () => window.__bites.slice(),
      said: () => window.__said.slice(),
      ground: (id) => g.ground.filter((it) => !it.gone && it.id === id).map((it) => ({ x: it.x, y: it.y, count: it.n, land: w.isLand(it.x, it.y) })),
      xp: () => g.xp,
      /**
       * A land tile with seven tiles of water straight out in one direction, the fourth and fifth of them deep: where a bridge
       * is built from and where a swimmer is far enough out for a shark.
       */
      shore() {
        for (let ty = 8; ty < N - 8; ty++) {
          for (let tx = 8; tx < N - 8; tx++) {
            if (sea(tx, ty)) continue;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              let ok = true;
              for (let k = 1; k <= 7 && ok; k++) if (!sea(tx + k * dx, ty + k * dy)) ok = false;
              if (ok && g.deepWater((tx + 4 * dx + 0.5) * T, (ty + 4 * dy + 0.5) * T) && g.deepWater((tx + 5 * dx + 0.5) * T, (ty + 5 * dy + 0.5) * T)) return { tx, ty, dx, dy };
            }
          }
        }
        return null;
      },
      /**
       * Two land tiles with open water straight between them (at least 280 px of it, 140 px of that deep), the first
       * water at the feet of the first and the last at the feet of the second: a crossing for the raft.
       */
      crossing() {
        const deepTile = new Uint8Array(N * N);
        for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) deepTile[ty * N + tx] = g.deepWater((tx + 0.5) * T, (ty + 0.5) * T) ? 1 : 0;
        let best = null;
        for (let ty = 4; ty < N - 4; ty++) {
          for (let tx = 4; tx < N - 4; tx++) {
            if (sea(tx, ty)) continue;
            for (let oy = -16; oy <= 16; oy++) {
              for (let ox = -16; ox <= 16; ox++) {
                const d = Math.hypot(ox, oy);
                if (d < 9 || d > 16 || sea(tx + ox, ty + oy)) continue;
                const L = d * T;
                let first = -1;
                let last = -1;
                let wet = 0;
                let deep = 0;
                for (let s = 8; s < L; s += 8) {
                  const px = (tx + 0.5) * T + (ox * T / L) * s;
                  const py = (ty + 0.5) * T + (oy * T / L) * s;
                  const t = Math.floor(py / T) * N + Math.floor(px / T);
                  if (w.biome[t] === 0) {
                    if (first < 0) first = s;
                    last = s;
                    wet += 8;
                    deep += deepTile[t] * 8;
                  }
                }
                if (wet < 280 || deep < 140 || first > 70 || last < L - 70) continue;
                if (!best || L < best.L) best = { tx, ty, ux: tx + ox, uy: ty + oy, L, wet, deep };
              }
            }
          }
        }
        return best;
      },
    };
  }, HP);
};
const ff = (seconds) => page.evaluate((s) => {
  window.__ff = true;
  try { window.__game.debug.ff(s); } finally { window.__ff = false; }
}, seconds);

// =================================================================== the bridge
await step('a bridge goes over water, from the shore or from another bridge', async () => {
  await open();
  const r = await page.evaluate(() => {
    const s = window.__sea.shore();
    if (!s) return null;
    window.__sea.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    window.__sea.stand(s.tx, s.ty);
    const at = (k) => [s.tx + k * s.dx, s.ty + k * s.dy];
    const onLand = window.__sea.whyNot('bridge', s.tx, s.ty);
    const far = window.__sea.whyNot('bridge', ...at(3));
    const first = window.__sea.build('bridge', ...at(1));
    const second = window.__sea.whyNot('bridge', ...at(2));
    const b2 = window.__sea.build('bridge', ...at(2));
    const third = window.__sea.build('bridge', ...at(3));
    const deck = [1, 2, 3].map((k) => window.__sea.deck(...at(k)));
    const land = [1, 2, 3].map((k) => !window.__sea.water(...at(k)));
    const flows = [1, 2, 3].map((k) => window.__sea.flows(...at(k)));
    const open = window.__sea.water(...at(4));
    return { s, onLand, far, made: [!!first, !!b2, !!third], second, deck, land, flows, open, uid: third ? third.uid : null };
  });
  if (!r) throw new Error('no shore with deep water on this map');
  check(r.onLand === 'A bridge goes over water' && r.far === 'A bridge must start at the shore, or at another bridge',
    'on land it is refused, and so is open water that touches neither shore nor bridge', `land: "${r.onLand}"; three tiles out: "${r.far}"`);
  check(r.made.every(Boolean) && r.second === '' && r.deck.every((d) => d === 1) && r.land.every(Boolean) && r.open,
    'three sections are built in a row, each from the shore or from the one before it',
    `made ${r.made.filter(Boolean).length}/3; deck ${r.deck.join(',')}; walked on as land ${r.land.join(',')}; open water beyond ${r.open}`);
  check(r.flows.every((f) => f[0] === 0 && f[1] === 1), 'the living are led across the deck, the dead are not', `flow field on the three sections (dead, living): ${r.flows.map((f) => f.join('/')).join(' ')}`);
});

await step('the survivor walks across a bridge and does not swim', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx, s.ty);
    const walk = S.here().speed;
    for (let k = 1; k <= 4; k++) S.build('bridge', s.tx + k * s.dx, s.ty + k * s.dy);
    const tx = s.tx + 4 * s.dx;
    const ty = s.ty + 4 * s.dy;
    S.move((tx + 0.5) * 40, (ty + 0.5) * 40); // the middle of that section
    window.__ff = true;
    try { window.__game.debug.ff(5); } finally { window.__ff = false; }
    const h = S.here();
    return { s, tx, ty, walk, h, sea: S.sea(tx, ty), bites: S.bites().length };
  });
  check(r.h.tx === r.tx && r.h.ty === r.ty && !r.h.swim && !r.h.raft && near(r.h.speed, r.walk, 0.01) && r.sea && r.bites === 0,
    'four sections out over the sea he is standing on the last one, dry and at walking speed',
    `at ${r.h.tx},${r.h.ty} (wanted ${r.tx},${r.ty}); swimming ${r.h.swim}; speed ${r.h.speed.toFixed(1)} px/s, on land ${r.walk.toFixed(1)}; the tile under him is sea ${r.sea}`);
});

await step('the dead do not cross a bridge: they tear at the nearest section', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx, s.ty);
    const made = [1, 2, 3, 4].map((k) => S.build('bridge', s.tx + k * s.dx, s.ty + k * s.dy));
    S.move((s.tx + 4 * s.dx + 0.5) * 40, (s.ty + 4 * s.dy + 0.5) * 40);
    window.__ff = true;
    try { window.__game.debug.ff(5); } finally { window.__ff = false; }
    const z = S.spawn('zombie', (s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 0);
    const hp0 = made.map((b) => b.hp);
    const trace = [];
    for (let i = 0; i < 6; i++) {
      window.__ff = true;
      try { window.__game.debug.ff(4); } finally { window.__ff = false; }
      const m = S.mob(z);
      trace.push({ deck: m.deck, ground: m.ground, d: Math.round(m.d), hp: made.map((b) => Math.round(b.hp)) });
    }
    const h = S.here();
    // He steps off the end into deep water: the dead do not follow a swimmer either.
    S.move((s.tx + 6 * s.dx + 0.5) * 40, (s.ty + 6 * s.dy + 0.5) * 40);
    const wet = [];
    window.__ff = true;
    try {
      for (let i = 0; i < 6; i++) {
        g.debug.ff(1.5);
        const m = S.mob(z);
        wet.push({ deck: m.deck, ground: m.ground, d: Math.round(m.d) });
      }
    } finally { window.__ff = false; }
    return { s, hp0, trace, h, wet, swim: S.here().swim, bites: S.bites().length, sharks: S.sharks().length };
  });
  const last = r.trace[r.trace.length - 1];
  check(r.trace.every((t) => t.deck === 0) && last.hp[0] < r.hp0[0] && last.hp[1] === r.hp0[1] && last.hp[2] === r.hp0[2] && last.hp[3] === r.hp0[3] && r.h.tx === r.s.tx + 4 * r.s.dx && r.h.ty === r.s.ty + 4 * r.s.dy && r.bites === 0,
    'in 24 seconds the zombie never sets foot on the deck: it stands at the shore and breaks the first section down',
    `zombie on the deck: ${r.trace.map((t) => t.deck).join(',')}; hp of the four sections ${r.hp0.join('/')} → ${last.hp.join('/')}; it stood ${last.d} px from the survivor; bites ${r.bites}`);
  check(r.swim && r.wet.every((t) => t.deck === 0 && t.ground) && r.bites === 0,
    'he swims off the end into deep water, and the dead do not follow him into it',
    `swimming ${r.swim}; zombie on land ${r.wet.map((t) => (t.ground ? 1 : 0)).join(',')}; on the deck ${r.wet.map((t) => t.deck).join(',')}; bites ${r.bites}; sharks ${r.sharks}`);
});

await step('an axe takes a bridge back down, and a bridge survives a save', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx, s.ty);
    const made = [1, 2].map((k) => S.build('bridge', s.tx + k * s.dx, s.ty + k * s.dy));
    const had = S.count('bridge');
    S.give('axe', 1);
    const axe = S.hand('axe');
    g.setOrder({ kind: 'struct', s: made[1], take: true });
    window.__ff = true;
    try { g.debug.ff(3); } finally { window.__ff = false; }
    const taken = { now: S.count('bridge'), gone: !g.structures.includes(made[1]), deck: S.deck(s.tx + 2 * s.dx, s.ty + 2 * s.dy), water: S.water(s.tx + 2 * s.dx, s.ty + 2 * s.dy) };
    S.unhand();
    g.debug.save();
    for (const b of g.structures.slice()) g.destroyStructure(b);
    const cleared = S.deck(s.tx + s.dx, s.ty + s.dy);
    g.debug.load();
    return { s, had, axe, taken, cleared, back: [1, 2].map((k) => S.deck(s.tx + k * s.dx, s.ty + k * s.dy)), built: [1, 2].map((k) => g.structures.some((b) => b.id === 'bridge' && b.tx === s.tx + k * s.dx && b.ty === s.ty + k * s.dy)) };
  });
  check(r.axe === 'axe' && r.had === 0 && r.taken.now === 1 && r.taken.gone && r.taken.deck === 0 && r.taken.water,
    'the outer section is taken down with the axe: it is in the pack again and the water is open',
    `axe in hand ${r.axe}; bridges in the pack ${r.had} → ${r.taken.now}; section gone ${r.taken.gone}; deck ${r.taken.deck}`);
  check(r.cleared === 0 && r.back[0] === 1 && r.back[1] === 0 && r.built[0] && !r.built[1], 'after saving, clearing and loading, the section left standing is back and walked on as land',
    `deck after clearing ${r.cleared}; after loading ${r.back.join(',')}; sections ${r.built.filter(Boolean).length}/2`);
});

// =================================================================== the raft
await step('a raft is 4 logs and 2 rope', async () => {
  await open();
  const logs = await page.evaluate(() => {
    const S = window.__sea;
    S.give('log', 3);
    S.give('rope', 2);
    const short = S.craft('raft');
    S.give('log', 1);
    const ok = S.craft('raft');
    return { short, ok, have: S.count('raft'), left: [S.count('log'), S.count('rope')] };
  });
  await open();
  const rope = await page.evaluate(() => {
    const S = window.__sea;
    S.give('log', 4);
    S.give('rope', 1);
    const short = S.craft('raft');
    S.give('rope', 1);
    const ok = S.craft('raft');
    return { short, ok, have: S.count('raft'), left: [S.count('log'), S.count('rope')] };
  });
  check(!logs.short && logs.ok && logs.have === 1 && logs.left[0] === 0 && logs.left[1] === 0, '3 logs and 2 rope will not do; the fourth log makes the raft and uses the logs and the rope up',
    `3 logs + 2 rope: ${logs.short}; 4 logs + 2 rope: ${logs.ok}; in the pack ${logs.have}; left ${logs.left.join(' log, ')} rope`);
  check(!rope.short && rope.ok && rope.have === 1 && rope.left[0] === 0 && rope.left[1] === 0, '4 logs and 1 rope will not do; the second rope makes it',
    `4 logs + 1 rope: ${rope.short}; 4 logs + 2 rope: ${rope.ok}; in the pack ${rope.have}; left ${rope.left.join(' log, ')} rope`);
});

await step('with a raft in hand he never swims: it launches under his feet, at twice the speed of swimming', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const p = g.player;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx, s.ty);
    S.give('raft', 1);
    const walk = S.here().speed;
    const kind = S.hand('raft');
    const hint = S.hint((s.tx + 3.5 * s.dx) * 40, (s.ty + 3.5 * s.dy) * 40);
    const order = S.press((s.tx + 3.5 * s.dx) * 40, (s.ty + 3.5 * s.dy) * 40);
    p.order = null;
    S.unhand();
    S.move((s.tx + 2.5 * s.dx) * 40, (s.ty + 2.5 * s.dy) * 40);
    window.__ff = true;
    try { g.debug.ff(2); } finally { window.__ff = false; }
    const swim = S.here();
    S.hand('raft');
    window.__ff = true;
    try { g.debug.ff(0.2); } finally { window.__ff = false; }
    const on = S.here();
    return { kind, hint, order, walk, swim, on, slot: S.slot('raft') };
  });
  check(r.kind === 'raft' && r.hint === 'Click the far shore to sail' && r.order === 'sail',
    'with the raft in hand a click on the water is a crossing, and the pointer says so', `in hand ${r.kind}; pointer "${r.hint}"; order ${r.order}`);
  check(r.swim.swim && !r.swim.raft && near(r.on.speed, r.walk * 0.9, 0.5) && near(r.swim.speed, r.walk * 0.55, 0.5) && r.on.raft && r.on.swim && r.slot && near(r.slot.durability01, 1 - 1 / 12, 1e-6),
    'swimming at 0.55 of walking speed; with the raft in hand it is under him at 0.9, one of its twelve uses spent',
    `swimming ${r.swim.speed.toFixed(1)} px/s; on the raft ${r.on.speed.toFixed(1)} px/s; walking ${r.walk.toFixed(1)}; raft left ${(r.slot.durability01 * 100).toFixed(1)}%`);
});

await step('a click on the far shore sails straight across, and no shark bites a rafter', async () => {
  await open('&map=archipelago');
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const c = S.crossing();
    if (!c) return null;
    S.clear((c.tx + 0.5) * 40, (c.ty + 0.5) * 40, 260);
    S.stand(c.tx, c.ty);
    S.give('raft', 1);
    S.hand('raft');
    const walk = S.here().speed;
    g.sharkCalm = 0;
    S.press((c.ux + 0.5) * 40, (c.uy + 0.5) * 40);
    const order = S.here().order;
    const t0 = g.clock.simTimeMs / 1000;
    let afloat = 0;
    let sharks = 0;
    let bites = 0;
    let deep = 0;
    window.__ff = true;
    try {
      for (let i = 0; i < 400 && (S.here().order || i < 5); i++) {
        g.debug.ff(0.1);
        const h = S.here();
        if (h.raft) { afloat += 0.1; if (g.deepWater(h.x, h.y)) deep += 0.1; }
        sharks = Math.max(sharks, S.sharks().length);
        bites = S.bites().length;
      }
    } finally { window.__ff = false; }
    const h = S.here();
    return { c, order, walk, h, afloat, sharks, bites, deep, slot: S.slot('raft'), said: S.said() };
  });
  if (!r) throw new Error('no two islands with deep water between them on this map');
  check(r.order === 'sail' && r.h.tx === r.c.ux && r.h.ty === r.c.uy && !r.h.swim && !r.h.raft && r.h.order === null,
    'the click on the far shore is a sail order; he walks to the water, crosses, and steps ashore on the far side',
    `order ${r.order}; landed on ${r.h.tx},${r.h.ty} (wanted ${r.c.ux},${r.c.uy}); swimming ${r.h.swim}; raft under him ${r.h.raft}; ${r.c.wet} px of water crossed`);
  check(r.deep > 0.5 && r.bites === 0 && r.sharks === 0 && r.slot && near(r.slot.durability01, 1 - 1 / 12, 1e-6),
    'in deep water for seconds, and nothing bites him: a shark does not even come for a rafter',
    `${r.deep.toFixed(1)} s in deep water; sharks ${r.sharks}; bites ${r.bites}; raft left ${r.slot ? (r.slot.durability01 * 100).toFixed(1) : '-'}%`);
  check(near(r.afloat, r.c.wet / (r.walk * 0.9), 0.6), 'it takes the time the distance says at raft speed', `${r.afloat.toFixed(1)} s afloat; ${r.c.wet} px at ${(r.walk * 0.9).toFixed(1)} px/s`);
});

await step('putting the raft away on the water leaves him swimming', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx, s.ty);
    S.give('raft', 1);
    S.hand('raft');
    S.move((s.tx + 2.5 * s.dx) * 40, (s.ty + 2.5 * s.dy) * 40);
    window.__ff = true;
    try { g.debug.ff(1.5); } finally { window.__ff = false; }
    const on = S.here();
    S.unhand();
    window.__ff = true;
    try { g.debug.ff(0.2); } finally { window.__ff = false; }
    const off = S.here();
    return { on, off, have: S.count('raft'), slot: S.slot('raft') };
  });
  check(r.on.raft && r.on.swim && !r.off.raft && r.off.swim && r.have === 1 && near(r.slot.durability01, 1 - 1 / 12, 1e-6),
    'on the raft with the paddle in hand; with the hand empty the raft is gone from under him, still in the pack, and he swims',
    `on it: raft ${r.on.raft}; after putting it away: raft ${r.off.raft}, swimming ${r.off.swim}; in the pack ${r.have}`);
});

await step('a raft breaks up on its last use, and he is swimming', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx, s.ty);
    S.give('raft', 1);
    S.wear('raft', 0.05);
    S.hand('raft');
    S.move((s.tx + 2.5 * s.dx) * 40, (s.ty + 2.5 * s.dy) * 40);
    window.__ff = true;
    try { g.debug.ff(2); } finally { window.__ff = false; }
    const h = S.here();
    return { h, have: S.count('raft'), said: S.said() };
  });
  check(r.have === 0 && r.h.swim && !r.h.raft && r.said.includes('toast.raftBroke'), 'the raft is gone, the game says so, and he swims',
    `rafts in the pack ${r.have}; swimming ${r.h.swim}; said ${r.said.filter((k) => k.startsWith('toast.raft')).join(', ') || 'nothing'}`);
});

// =================================================================== the shark
await step('a shark comes for a swimmer in deep water, and not near the shore', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx + s.dx, s.ty + s.dy);
    g.sharkCalm = 0;
    window.__ff = true;
    try { g.debug.ff(3); } finally { window.__ff = false; }
    const shallow = { deep: S.deep(s.tx + s.dx, s.ty + s.dy), sharks: S.sharks().length };
    S.stand(s.tx + 5 * s.dx, s.ty + 5 * s.dy);
    g.sharkCalm = 0;
    const t0 = g.clock.simTimeMs / 1000;
    let seen = null;
    window.__ff = true;
    try {
      for (let i = 0; i < 40 && !seen; i++) {
        g.debug.ff(0.05);
        if (S.sharks().length) seen = { ...S.sharks()[0], at: g.clock.simTimeMs / 1000 - t0 };
      }
      for (let i = 0; i < 400 && S.bites().length < 3; i++) g.debug.ff(0.05);
    } finally { window.__ff = false; }
    const bites = S.bites().map((b) => ({ dmg: b.dmg, at: b.t - t0 }));
    return { s, shallow, seen, bites, said: S.said(), swim: S.here().swim };
  });
  check(r.shallow.deep === false && r.shallow.sharks === 0, 'one tile from the shore nothing comes', `deep water there: ${r.shallow.deep}; sharks ${r.shallow.sharks}`);
  check(!!r.seen && r.seen.state === 'hunt' && r.seen.d > 150 && r.seen.d < 250 && r.seen.at < 0.2 && r.said.includes('toast.shark'),
    'five tiles out a shark surfaces about 240 px away, hunting, and the game says so',
    r.seen ? `state ${r.seen.state}; ${Math.round(r.seen.d)} px away after ${r.seen.at.toFixed(2)} s; said ${r.said.includes('toast.shark')}` : 'no shark');
  const gaps = r.bites.slice(1).map((b, i) => b.at - r.bites[i].at);
  check(r.bites.length === 3 && r.bites.every((b) => b.dmg === 14) && near(r.bites[0].at, 2.5, 0.15) && gaps.every((x) => near(x, 2, 0.15)),
    'the first bite comes 2.5 s after it appears, then one every 2 s, 14 damage each',
    `bites at ${r.bites.map((b) => b.at.toFixed(2)).join(', ')} s; damage ${r.bites.map((b) => b.dmg).join(', ')}`);
});

await step('out of the water the shark lingers where he left it, then goes', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx + 5 * s.dx, s.ty + 5 * s.dy);
    g.sharkCalm = 0;
    window.__ff = true;
    try { g.debug.ff(0.1); } finally { window.__ff = false; }
    const before = S.bites().length;
    S.move((s.tx + 0.5) * 40, (s.ty + 0.5) * 40); // back at once: he is out before the first bite
    let out = null;
    let leaving = [];
    let near = -1;
    window.__ff = true;
    try {
      for (let i = 0; i < 200 && !out; i++) {
        g.debug.ff(0.05);
        if (!S.here().swim) out = { ...S.sharks()[0], h: S.here() };
      }
      for (let i = 0; i < 30; i++) g.debug.ff(0.1); // three seconds: it has come to the water beside him
      near = S.sharks()[0] ? S.sharks()[0].d : -1;
      for (let i = 0; i < 30; i++) g.debug.ff(0.1); // six seconds: the 4 s of lingering are over, it is leaving
      leaving = S.sharks().map((x) => x.state);
      for (let i = 0; i < 60; i++) g.debug.ff(0.1);
    } finally { window.__ff = false; }
    return { s, before, out, near, leaving, left: S.sharks().length, calm: S.calm(), bites: S.bites().length, said: S.said() };
  });
  check(!!r.out && r.out.state === 'linger' && r.bites === r.before && r.near >= 0 && r.near < 100,
    'he reaches the bank unb bitten; the shark comes to the water beside him and circles there',
    r.out ? `state ${r.out.state}; ${Math.round(r.out.d)} px from him when he got out, ${Math.round(r.near)} px three seconds later; bites ${r.bites}` : 'he did not get out');
  check(r.leaving.join() === 'leave' && r.left === 0 && r.calm > 12 && r.said.includes('toast.sharkGone'),
    'after four seconds it turns away, and five seconds later it is gone; the next one is twenty seconds off',
    `state after 6 s: ${r.leaving.join() || 'none'}; sharks left ${r.left}; calm ${r.calm.toFixed(1)} s; said ${r.said.includes('toast.sharkGone')}`);
});

await step('a shark can be killed from the bank with a spear', async () => {
  await open();
  const r = await page.evaluate(() => {
    const S = window.__sea;
    const g = window.__game;
    const s = S.shore();
    S.clear((s.tx + 0.5) * 40, (s.ty + 0.5) * 40, 260);
    S.stand(s.tx + 5 * s.dx, s.ty + 5 * s.dy);
    g.sharkCalm = 0;
    window.__ff = true;
    try { g.debug.ff(1.5); } finally { window.__ff = false; }
    S.move((s.tx + 0.5) * 40, (s.ty + 0.5) * 40);
    window.__ff = true;
    try {
      for (let i = 0; i < 200 && S.here().swim; i++) g.debug.ff(0.05);
    } finally { window.__ff = false; }
    const xp0 = S.xp();
    g.stepPickup = () => {}; // what it drops stays where it fell, to be looked at
    const hits = [];
    const hit = g.hitShark.bind(g);
    g.hitShark = (sh, dmg) => { hits.push(dmg); hit(sh, dmg); };
    S.give('spear', 1);
    const spear = S.hand('spear');
    const shark = g.sharks[0];
    g.setOrder({ kind: 'shark', shark });
    let dead = null;
    window.__ff = true;
    try {
      for (let i = 0; i < 120 && !dead; i++) {
        g.debug.ff(0.1);
        if (shark.state === 'dead') dead = { ...S.sharks()[0], h: S.here() };
      }
      g.debug.ff(2);
    } finally { window.__ff = false; }
    return { spear, hits, dead, left: S.sharks().length, xp: S.xp() - xp0, meat: S.ground('raw_meat'), bites: S.bites().length, said: S.said() };
  });
  check(r.spear === 'weapon' && r.hits.length >= 2 && !!r.dead && r.left === 0 && r.said.includes('toast.sharkDead'),
    'the spear reaches it from the bank; it dies and sinks',
    `in hand ${r.spear}; blows ${r.hits.length} (${r.hits.map((d) => d.toFixed(0)).join(', ')}); dead ${!!r.dead}; sharks left ${r.left}`);
  check(r.xp === 30 && r.meat.length === 1 && r.meat[0].land && r.meat[0].count >= 2 && r.meat[0].count <= 3,
    'it is worth 30 experience, and its meat is washed up on the bank',
    `experience +${r.xp}; raw meat ${r.meat.map((m) => `${m.count} on ${m.land ? 'land' : 'water'}`).join(', ') || 'none'}`);
});

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
process.exit(failed || problems.length ? 1 : 0);
