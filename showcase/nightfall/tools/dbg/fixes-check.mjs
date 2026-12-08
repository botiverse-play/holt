// Probe for the three faults artin reported on 2026-12-05 ("你为啥能穿墙啊", "你的队友怎么不打人", "肉都捡不起来"):
//   walls   — a survivor (or a companion, or one of the dead) cannot get through a run of walls or fences, however he
//             pushes at it; a door is still the one way through for the living;
//   pals    — a companion that follows goes for the dead that are breaking the camp, goes round a wall by the gate to
//             reach its foe, waits inside when there is no gate, and leaves a grazing animal alone until it is hit;
//   loot    — a thing on the ground is taken when the survivor stands within reach of it: a click on it walks him
//             there, a thing inside a wall is set down beside it, and a full bag says so.
// Usage: bun tools/dbg/fixes-check.mjs [--html other-build.html]   (after bun build.mjs)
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
const url = pathToFileURL(html).href + '?autostart=1&lang=en';
// The creatures under test are given a large health so that they survive. It has to stay well under a million: health
// is a 32-bit float, and near a million such a float is only good to 1/16, which would blur a damage reading.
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

const open = async () => {
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  // Real time passes between the scripted steps; stop it from advancing the world (the engine's simulate-only tick
  // does the advancing), and add the helpers the script drives the game with.
  await page.evaluate((HP) => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    g.ui.showCraft = false;
    g.nightSpawned = 999; // no wave
    const p = g.player;
    const w = g.world;
    const T = 40;
    for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 340) g.removeNode(n);
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    window.__blows = []; // every blow on a creature: { s, d }
    const damageMob = g.damageMob.bind(g);
    g.damageMob = (s, d, ...rest) => { window.__blows.push({ s, d, by: rest[2] === true }); damageMob(s, d, ...rest); };
    window.__hits = []; // every blow on a building: { id }
    const damageStructure = g.damageStructure.bind(g);
    g.damageStructure = (s, dmg) => { window.__hits.push({ id: s.id, dmg }); damageStructure(s, dmg); };
    g.hurtPlayer = () => {}; // the survivor takes no hurt here
    window.__toasts = [];
    const toast = g.toast.bind(g);
    g.toast = (text, ms) => { window.__toasts.push(String(text)); toast(text, ms); };
    const land = (x, y) => w.isLand(x, y);
    window.__probe = {
      cx: (tx) => (tx + 0.5) * T,
      cy: (ty) => (ty + 0.5) * T,
      here: () => ({ tx: Math.floor(p.x / T), ty: Math.floor(p.y / T), x: p.x, y: p.y }),
      /** Put the survivor on a tile. */
      stand(tx, ty) {
        p.x = (tx + 0.5) * T;
        p.y = (ty + 0.5) * T;
        p.order = null;
        p.path = null;
        p.pathKey = '';
        g.movePlayer(0, 0);
        return { x: p.x, y: p.y };
      },
      /** Build `id` on a tile, whoever is standing where (the survivor is put there for the placing, then put back). */
      build(id, tx, ty) {
        const ox = p.x;
        const oy = p.y;
        p.x = (tx + 0.5) * T;
        p.y = (ty + 0.5) * T;
        g.placing = id;
        const ok = g.tryPlace((tx + 0.5) * T, (ty + 0.5) * T);
        p.x = ox;
        p.y = oy;
        return ok ? g.structures[g.structures.length - 1] : null;
      },
      /** A rectangle of open land `cols` × `rows` tiles with nothing on it, nearest to the survivor; its nodes are cleared. */
      area(cols, rows) {
        const N = Math.round(Math.sqrt(w.biome.length));
        const ptx = Math.floor(p.x / T);
        const pty = Math.floor(p.y / T);
        let best = null;
        let bd = Infinity;
        for (let ty = 3; ty + rows < N - 3; ty++) {
          for (let tx = 3; tx + cols < N - 3; tx++) {
            let ok = true;
            for (let oy = 0; oy < rows && ok; oy++) {
              for (let ox = 0; ox < cols && ok; ox++) {
                const i = (ty + oy) * N + tx + ox;
                if (w.occupied[i] || g.structAt[i] || !land((tx + ox + 0.5) * T, (ty + oy + 0.5) * T)) ok = false;
              }
            }
            if (!ok) continue;
            const d = Math.hypot(tx + cols / 2 - ptx, ty + rows / 2 - pty);
            if (d < bd) { bd = d; best = { tx, ty }; }
          }
        }
        if (!best) return null;
        for (const n of g.nodes) {
          if (n.tx >= best.tx - 1 && n.tx < best.tx + cols + 1 && n.ty >= best.ty - 1 && n.ty < best.ty + rows + 1) g.removeNode(n);
        }
        return best;
      },
      /** A closed square of `id` round the tile (tx, ty), `half` tiles from it to the middle of each side. */
      ring(id, tx, ty, half) {
        let n = 0;
        for (let i = -half; i <= half; i++) {
          for (const [x, y] of [[i, -half], [i, half], [-half, i], [half, i]]) if (this.build(id, tx + x, ty + y)) n++;
        }
        return n;
      },
      /** A closed diamond of `id` round the tile (tx, ty): every wall touches its neighbours at a corner only. */
      diamond(id, tx, ty, half) {
        let n = 0;
        for (let i = -half; i <= half; i++) {
          const j = half - Math.abs(i);
          for (const y of j ? [j, -j] : [0]) if (this.build(id, tx + i, ty + y)) n++;
        }
        return n;
      },
      /**
       * Walk the survivor from the middle of the ring in every direction (32 of them, from four starts) in steps of
       * `step` px, `n` steps each, and count the walks that end outside `inside(x, y)`.
       */
      leaks(inside, step = 2.5, n = 300) {
        const c = { x: p.x, y: p.y };
        let tried = 0;
        let through = 0;
        let far = 0;
        for (let k = 0; k < 32; k++) {
          const a = (k / 32) * 6.283;
          for (const off of [[0, 0], [8, -6], [-7, 9], [30, 20]]) {
            p.x = c.x + off[0];
            p.y = c.y + off[1];
            p.order = null;
            for (let i = 0; i < n; i++) g.movePlayer(Math.cos(a) * step, Math.sin(a) * step);
            tried++;
            if (!inside(p.x, p.y)) through++;
            far = Math.max(far, Math.hypot(p.x - c.x, p.y - c.y));
          }
        }
        p.x = c.x;
        p.y = c.y;
        g.movePlayer(0, 0);
        return { tried, through, far };
      },
      /** Spawn `name` at (x, y). `mode`: 0 hunts the survivor, 3 besieges the camp, undefined leaves it to the game. */
      spawn(name, x, y, mode, hp = HP) {
        const i = g.zworld.slotOf(g.debug.spawnMob(name, x, y));
        g.zstat.hp[i] = hp;
        if (mode !== undefined) g.zstat.mode[i] = mode;
        return i;
      },
      /** A tamed wolf that follows the survivor. */
      wolf(x, y) {
        g.debug.give('raw_meat', 1);
        const i = this.spawn('wolf', x, y, 0, HP);
        g.debug.tame(g.zworld.entityAt(i));
        g.zstat.hp[i] = HP; // taming sets it to its own health: it has to outlive what it is measured against
        return i;
      },
      mob: (i) => ({ x: g.zpos.x[i], y: g.zpos.y[i], hp: g.zstat.hp[i], mode: g.zstat.mode[i], stance: g.zstat.stance[i], alive: g.zworld.alive(g.zworld.entityAt(i)) }),
      blows: (i) => window.__blows.filter((b) => b.s === i).length,
      hits: (id) => window.__hits.filter((h) => h.id === id).length,
      toasts: () => window.__toasts.slice(),
      ground: () => g.ground.map((it) => ({ id: it.id, n: it.n, x: it.x, y: it.y, dropped: !!it.dropped })),
      count: (id) => g.countItem(id),
      give: (id, n) => g.debug.give(id, n),
      /** A pointer press at the screen point over (x, y, z) in the world, through the game's own handler. */
      press(x, y, z = 5) {
        const pt = g.cam25.worldToScreen(x, y, z, g.tmp2);
        g.onPointerDown({ x: pt.x * g.dpr, y: pt.y * g.dpr, button: 0, event: { pointerType: 'mouse' } });
        return p.order ? p.order.kind : null;
      },
      order: () => (p.order ? p.order.kind : null),
      walk: (dx, dy, n) => {
        for (let i = 0; i < n; i++) g.movePlayer(dx, dy);
        return { x: p.x, y: p.y };
      },
      dist: (x, y) => Math.hypot(x - p.x, y - p.y),
      tileOf: (x, y) => ({ tx: Math.floor(x / T), ty: Math.floor(y / T) }),
      free: (x, y) => g.world.tileOk(Math.floor(x / T), Math.floor(y / T), true),
    };
  }, HP);
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const call = (fn, ...args) => page.evaluate(([name, a]) => window.__probe[name](...a), [fn, args]);

// =================================================================== walls
await step('a ring of walls holds the survivor in', async () => {
  for (const [label, step, n] of [['at a walk', 2.5, 300], ['in long strides', 12, 60]]) {
    await open();
    const r = await page.evaluate(([step, n]) => {
      const pr = window.__probe;
      const a = pr.area(13, 13);
      if (!a) return null;
      pr.stand(a.tx + 6, a.ty + 6);
      const built = pr.ring('wall', a.tx + 6, a.ty + 6, 4);
      return { built, ...pr.leaks((x, y) => Math.abs(x - pr.cx(a.tx + 6)) < 160 && Math.abs(y - pr.cy(a.ty + 6)) < 160, step, n) };
    }, [step, n]);
    check(r && r.built === 32 && r.tried === 128 && r.through === 0,
      `a ring of walls holds the survivor in, ${label}`,
      r ? `${r.built} walls, ${r.tried} walks from four starts in 32 directions, ${r.through} got out (the farthest ${r.far.toFixed(0)} px from the middle)` : 'no room');
  }
});

await step('a ring of walls that meets at the corners holds the survivor in', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const a = pr.area(13, 13);
    if (!a) return null;
    pr.stand(a.tx + 6, a.ty + 6);
    const built = pr.diamond('wall', a.tx + 6, a.ty + 6, 5);
    return { built, ...pr.leaks((x, y) => Math.abs(x - pr.cx(a.tx + 6)) + Math.abs(y - pr.cy(a.ty + 6)) < 190) };
  });
  check(r && r.built === 20 && r.through === 0,
    'a ring of walls that meets at the corners holds the survivor in',
    r ? `${r.built} walls, each touching its neighbours at a corner only; ${r.through} of ${r.tried} walks got out (the farthest ${r.far.toFixed(0)} px from the middle)` : 'no room');
});

await step('a ring of fences holds the survivor in', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const a = pr.area(13, 13);
    if (!a) return null;
    pr.stand(a.tx + 6, a.ty + 6);
    const built = pr.ring('fence', a.tx + 6, a.ty + 6, 4);
    return { built, ...pr.leaks((x, y) => Math.abs(x - pr.cx(a.tx + 6)) < 160 && Math.abs(y - pr.cy(a.ty + 6)) < 160) };
  });
  check(r && r.built === 32 && r.through === 0,
    'a ring of fences holds the survivor in',
    r ? `${r.built} fences, ${r.through} of ${r.tried} walks got out (the farthest ${r.far.toFixed(0)} px from the middle)` : 'no room');
});

await step('the survivor walks up to a fence, and a knock does not carry him through it', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const a = pr.area(9, 9);
    if (!a) return null;
    for (let i = 1; i <= 5; i++) pr.build('fence', a.tx + i, a.ty + 3);
    pr.stand(a.tx + 3, a.ty + 5);
    const end = pr.walk(0, -2.5, 60);
    const at = pr.dist(end.x, pr.cy(a.ty + 3));
    // Shoved hard at it, again and again: the blow of something big (a knock of 14 px a time).
    let nearest = Infinity;
    for (let i = 0; i < 40; i++) {
      g.movePlayer(0, -14);
      nearest = Math.min(nearest, pr.cy(a.ty + 3) - g.player.y);
    }
    return { at, nearest, y: g.player.y, line: pr.cy(a.ty + 3) };
  });
  check(r && Math.abs(r.at - 16) <= 1 && r.y > r.line + 15,
    'the survivor walks up to a fence, and a knock does not carry him through it',
    r ? `he stops ${r.at.toFixed(1)} px from the fence's line (post and rails 7 px thick, his body 9); under 40 knocks of 14 px he never got nearer than ${r.nearest.toFixed(1)} px to it` : 'no room');
});

await step('a fence on its own is the straight section it is drawn as', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const a = pr.area(9, 9);
    if (!a) return null;
    pr.build('fence', a.tx + 3, a.ty + 3);
    pr.stand(a.tx + 3, a.ty + 5);
    const across = pr.walk(0, -2.5, 60); // straight across the rails
    const line = pr.cy(a.ty + 3);
    pr.stand(a.tx + 3, a.ty + 5);
    const along = pr.walk(1, -0.5, 45); // at a slant, so that he slides along them (they end 20 px from the middle)
    return { at: across.y - line, slid: Math.abs(along.x - pr.cx(a.tx + 3)), past: along.y < line - 8 };
  });
  check(r && Math.abs(r.at - 16) <= 1 && r.slid > 30 && !r.past,
    'a fence on its own is the straight section it is drawn as',
    r ? `he stops ${r.at.toFixed(1)} px short of its line when he walks across it; at a slant he slides ${r.slid.toFixed(0)} px along it and does not get past: ${!r.past}` : 'no room');
});

await step('the dead do not get through a wall, and a door still lets the living through', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const a = pr.area(13, 13);
    if (!a) return null;
    pr.stand(a.tx + 6, a.ty + 6);
    const built = pr.ring('wall', a.tx + 6, a.ty + 6, 4);
    const c = { x: pr.cx(a.tx + 6), y: pr.cy(a.ty + 6) };
    const dead = [];
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * 6.283;
      dead.push(pr.spawn(k % 2 ? 'zombie' : 'zombie_runner', c.x + Math.cos(ang) * 250, c.y + Math.sin(ang) * 250, 0));
    }
    window.__ff = true;
    let inside = 0;
    let inWall = 0;
    try {
      for (let i = 0; i < 160; i++) {
        g.debug.ff(0.05);
        for (const s of dead) {
          if (Math.abs(g.zpos.x[s] - c.x) < 160 && Math.abs(g.zpos.y[s] - c.y) < 160) inside++;
          if (!pr.free(g.zpos.x[s], g.zpos.y[s]) && !g.world.tileOk(Math.floor(g.zpos.x[s] / 40), Math.floor(g.zpos.y[s] / 40))) inWall++;
        }
      }
    } finally { window.__ff = false; }
    // The wall on the +x side is taken down and a door put in its place: the survivor walks out through it.
    for (const s of g.structures) if (s.tx === a.tx + 10 && s.ty === a.ty + 6) s.dead = true;
    g.world.rebuildBlocked(g.structures);
    g.syncNav();
    const door = pr.build('door', a.tx + 10, a.ty + 6);
    pr.stand(a.tx + 8, a.ty + 6);
    const end = pr.walk(2.5, 0, 120);
    return { built, inside, inWall, hits: window.__hits.filter((h) => h.id === 'wall').length, door: !!door, out: end.x > pr.cx(a.tx + 10) + 20, opened: door?.open };
  });
  check(r && r.built === 32 && r.inside === 0 && r.inWall === 0 && r.hits >= 1 && r.door && r.out,
    'the dead do not get through a wall, and a door still lets the living through',
    r ? `8 of the dead hunted the survivor inside the ring for 8 s: ${r.inside} samples inside it, ${r.inWall} inside a wall, ${r.hits} blows on the walls; with a door in the wall he walked out through it: ${r.out}` : 'no room');
});

// =================================================================== companions
await step('a companion that follows goes for the dead that are breaking the camp', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const h = pr.here();
    const pal = pr.wolf(h.x + 30, h.y + 30);
    pr.build('campfire', h.tx + 4, h.ty);
    const z = pr.spawn('zombie', h.x + 190, h.y, 3);
    const mode0 = [];
    window.__ff = true;
    try {
      for (let i = 0; i < 100; i++) {
        g.debug.ff(0.05);
        if (g.zstat.mode[z] === 0 && mode0.length === 0) mode0.push(pr.blows(z));
      }
    } finally { window.__ff = false; }
    return { blows: pr.blows(z), mode0: mode0[0] ?? -1, pal: pr.mob(pal), z: pr.mob(z), hits: pr.hits('campfire') };
  });
  check(r && r.blows >= 2 && r.mode0 >= 1 && r.pal.mode === 4 && r.pal.stance === 0,
    'a companion that follows goes for the dead that are breaking the camp',
    r ? `${r.blows} bites on the besieger in 5 s (it had hit the campfire ${r.hits} times); it turned on the wolf after the ${r.mode0 === 0 ? 'first' : r.mode0} bite; the wolf follows (mode ${r.pal.mode}, stance ${r.pal.stance})` : 'no room');
});

await step('a companion goes round a wall by the gate to reach its foe', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const a = pr.area(13, 13);
    if (!a) return null;
    // A walled camp with one gate, in the wall on the +x side, three tiles up from where the foe stands outside.
    pr.stand(a.tx + 6, a.ty + 6);
    pr.ring('wall', a.tx + 6, a.ty + 6, 4);
    for (const s of g.structures) if (s.tx === a.tx + 10 && s.ty === a.ty + 3) s.dead = true;
    g.world.rebuildBlocked(g.structures);
    g.syncNav();
    const gate = pr.build('door', a.tx + 10, a.ty + 3);
    const pal = pr.wolf(pr.cx(a.tx + 8), pr.cy(a.ty + 7));
    const z = pr.spawn('zombie', pr.cx(a.tx + 12), pr.cy(a.ty + 6), 0);
    let inWall = 0;
    let outside = 0;
    let throughGate = false;
    let first = -1;
    const c = { x: pr.cx(a.tx + 6), y: pr.cy(a.ty + 6) };
    window.__ff = true;
    try {
      for (let i = 0; i < 240; i++) {
        g.debug.ff(0.05);
        const t = pr.tileOf(g.zpos.x[pal], g.zpos.y[pal]);
        if (!pr.free(g.zpos.x[pal], g.zpos.y[pal])) inWall++;
        if (Math.abs(g.zpos.x[pal] - c.x) > 160 || Math.abs(g.zpos.y[pal] - c.y) > 160) outside++;
        if (t.tx === gate.tx && t.ty === gate.ty) throughGate = true;
        if (first < 0 && pr.blows(z) > 0) first = i * 0.05;
      }
    } finally { window.__ff = false; }
    const wall = g.structures.find((s) => s.tx === a.tx + 10 && s.ty === a.ty + 6);
    return { blows: pr.blows(z), inWall, outside, throughGate, first, hits: pr.hits('wall'), wallUp: !!wall && !wall.dead, gate: !!gate };
  });
  check(r && r.gate && r.blows >= 1 && r.inWall === 0 && r.throughGate && r.wallUp,
    'a companion goes round a wall by the gate to reach its foe',
    r ? `the foe stood outside the wall, level with the wolf: it went out by the gate (${r.throughGate}), was never inside a wall (${r.inWall} samples), left the camp in ${r.outside} samples, and bit it after ${r.first.toFixed(1)} s (${r.blows} bites in 12 s); the wall between them still stands: ${r.wallUp}` : 'no room');
});

await step('with no gate a companion waits inside and never goes through the wall', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const a = pr.area(13, 13);
    if (!a) return null;
    pr.stand(a.tx + 6, a.ty + 6);
    pr.ring('wall', a.tx + 6, a.ty + 6, 4);
    const pal = pr.wolf(pr.cx(a.tx + 5), pr.cy(a.ty + 7));
    const z = pr.spawn('zombie', pr.cx(a.tx + 12), pr.cy(a.ty + 6), 0);
    const c = { x: pr.cx(a.tx + 6), y: pr.cy(a.ty + 6) };
    let outside = 0;
    let inWall = 0;
    window.__ff = true;
    try {
      for (let i = 0; i < 160; i++) {
        g.debug.ff(0.05);
        if (Math.abs(g.zpos.x[pal] - c.x) > 160 || Math.abs(g.zpos.y[pal] - c.y) > 160) outside++;
        if (!pr.free(g.zpos.x[pal], g.zpos.y[pal])) inWall++;
      }
    } finally { window.__ff = false; }
    return { blows: pr.blows(z), outside, inWall, hits: pr.hits('wall') };
  });
  check(r && r.blows === 0 && r.outside === 0 && r.inWall === 0 && r.hits >= 1,
    'with no gate a companion waits inside and never goes through the wall',
    r ? `the foe broke the wall from outside (${r.hits} blows on it) for 8 s; the wolf landed ${r.blows} bites, was outside the ring in ${r.outside} samples and inside a wall in ${r.inWall}` : 'no room');
});

await step('a companion leaves a grazing animal alone, and joins in when the survivor hits it', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const h = pr.here();
    const pal = pr.wolf(h.x + 30, h.y + 30);
    const boar = pr.spawn('boar', h.x + 130, h.y + 10);
    window.__ff = true;
    try { g.debug.ff(4); } finally { window.__ff = false; }
    const calm = pr.blows(boar);
    g.damageMob(boar, 1, h.x, h.y, 0, true);
    window.__ff = true;
    try { g.debug.ff(4); } finally { window.__ff = false; }
    return { calm, roused: pr.blows(boar) - calm, mode: pr.mob(boar).mode, pal: pr.mob(pal).mode, alive: pr.mob(pal).alive, hp: pr.mob(pal).hp, stance: pr.mob(pal).stance, count: g.zworld.count };
  });
  check(r && r.calm === 0 && r.roused >= 1 && r.pal === 4,
    'a companion leaves a grazing animal alone, and joins in when the survivor hits it',
    r ? `${r.calm} bites while the boar grazed; ${r.roused} in the 4 s after the survivor hit it (the boar is now hunting: mode ${r.mode}); the wolf: mode ${r.pal}, stance ${r.stance}, ${r.hp} hp, alive ${r.alive}, ${r.count} creatures` : 'no room');
});

// =================================================================== loot
await step('meat dropped where the survivor stood when he killed the boar is taken with a click', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const h = pr.here();
    const boar = pr.spawn('boar', h.x + 46, h.y + 4, 1, 1);
    g.damageMob(boar, 100, h.x, h.y, 0, true);
    const dropped = g.ground.slice();
    const near = dropped.map((it) => pr.dist(it.x, it.y));
    // A click on each in turn. One may already have been swept up on the way to another: then there is nothing to click.
    const kinds = [];
    let swept = 0;
    for (const it of dropped) {
      if (!g.ground.includes(it)) { swept++; continue; }
      kinds.push(pr.press(it.x, it.y, 5));
      window.__ff = true;
      try { g.debug.ff(2); } finally { window.__ff = false; }
    }
    return { dropped: dropped.length, near, kinds, swept, left: pr.ground().length, meat: pr.count('raw_meat'), hide: pr.count('hide') };
  });
  check(r && r.dropped >= 2 && r.left === 0 && r.kinds.every((k) => k === 'item') && r.meat >= 2,
    'meat dropped where the survivor stood when he killed the boar is taken with a click',
    r ? `the boar fell ${r.near.map((d) => d.toFixed(0)).join('/')} px from him and dropped ${r.dropped} things; ${r.kinds.length} clicked, each giving the order "${[...new Set(r.kinds)].join('","')}", ${r.swept} swept up on the way; ${r.left} left on the ground, ${r.meat} raw meat and ${r.hide} hide in the pack` : 'no room');
});

await step('a heap of things on the ground is clicked by what is drawn there, and the one clicked is walked up to', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const p = g.player;
    const h = pr.here();
    const mk = (id, x, y) => ({ id, n: 1, x, y, bob: 0, gone: false });
    const name = (o) => (o === back ? 'back' : o === front ? 'front' : o === far ? 'far' : o === near ? 'near' : o === mid ? 'mid' : '?');
    const named = (x, y, z) => {
      p.order = null;
      pr.press(x, y, z);
      return p.order && p.order.kind === 'item' ? name(p.order.item) : p.order ? p.order.kind : 'none';
    };
    // Two things 22 px apart in the world: their pictures overlap on the screen.
    const back = mk('raw_meat', h.x + 57, h.y - 1);
    const front = mk('hide', h.x + 35, h.y + 10);
    g.ground.push(back, front);
    const out = { onBack: named(back.x, back.y, 5), onFront: named(front.x, front.y, 5) };
    // Three in a heap, as a boar's used to fall: the upper part of the near one is drawn over the far one, whose
    // middle is nearer that spot. What is drawn there is what the click takes.
    const far = mk('raw_meat', h.x + 57, h.y - 1);
    const near = mk('raw_meat', h.x + 35, h.y + 10);
    const mid = mk('raw_meat', h.x + 47, h.y + 9);
    g.ground.length = 0;
    g.ground.push(far, near, mid);
    out.nearTop = named(near.x, near.y, 15);
    // The one clicked is walked right up to: he is not stopped by the sweep at 26 px.
    g.ground.length = 0;
    p.order = null;
    const one = mk('raw_meat', h.x + 100, h.y);
    g.ground.push(one);
    pr.press(one.x, one.y, 5);
    let stood = null;
    let frames = 0;
    window.__ff = true;
    try { while (!one.gone && frames < 300) { g.debug.ff(1 / 60); frames++; if (!one.gone) stood = pr.dist(one.x, one.y); } } finally { window.__ff = false; }
    out.stood = stood === null ? -1 : Math.round(stood * 10) / 10;
    out.taken = one.gone;
    return out;
  });
  check(r && r.onBack === 'back' && r.onFront === 'front' && r.nearTop === 'near' && r.taken && r.stood >= 0 && r.stood <= 12,
    'a heap of things on the ground is clicked by what is drawn there, and the one clicked is walked up to',
    r ? `two 22 px apart: a click on the back one orders "${r.onBack}", on the front one "${r.onFront}"; in a heap of three, a click on the upper part of the near one (drawn over the far one, whose middle is nearer that spot) orders "${r.nearTop}"; a thing clicked from 100 px was taken when he stood ${r.stood} px from it` : 'no room');
});

await step('things that fall together are set down side by side, so that no picture hides another', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const p = g.player;
    const h = pr.here();
    const boar = pr.spawn('boar', h.x + 46, h.y + 4, 1, 1);
    g.damageMob(boar, 100, h.x, h.y, 0, true);
    const drops = g.ground.slice();
    const pt = { x: 0, y: 0, depth: 0, scale: 1 };
    const at = drops.map((it) => { g.cam25.worldToScreen(it.x, it.y, 5, pt); return [pt.x, pt.y]; });
    // The widest picture is 57 px and the tallest 48: two pictures do not overlap when they are that far apart on one axis.
    let least = Infinity;
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) least = Math.min(least, Math.max(Math.abs(at[i][0] - at[j][0]) / 57, Math.abs(at[i][1] - at[j][1]) / 48));
    const kinds = [];
    for (const it of drops) { p.order = null; pr.press(it.x, it.y, 5); kinds.push(p.order && p.order.kind === 'item' ? (p.order.item === it ? 'it' : 'other') : 'none'); }
    // The same for every direction a second thing can fall from the first (the boar's own scatter is one of many).
    let pile = Infinity;
    for (let k = 0; k < 12; k++) {
      g.ground.length = 0;
      const a = (k * Math.PI) / 6;
      g.dropItem('raw_meat', 1, h.x + 40, h.y);
      g.dropItem('hide', 1, h.x + 40 + Math.cos(a) * 20, h.y + Math.sin(a) * 20);
      const at2 = g.ground.map((it) => { g.cam25.worldToScreen(it.x, it.y, 5, pt); return [pt.x, pt.y]; });
      pile = Math.min(pile, Math.max(Math.abs(at2[0][0] - at2[1][0]) / 57, Math.abs(at2[0][1] - at2[1][1]) / 48));
    }
    g.ground.length = 0;
    return { n: drops.length, least: Math.round(least * 100) / 100, pile: Math.round(pile * 100) / 100, kinds, left: drops.length };
  });
  check(r && r.n >= 3 && r.least >= 1 && r.pile >= 1 && r.kinds.every((k) => k === 'it') && r.left === r.n,
    'things that fall together are set down side by side, so that no picture hides another',
    r ? `the boar dropped ${r.n} things; the closest two pictures are ${r.least} picture-widths apart (1 or more: no overlap); a click on each ordered that one (${r.kinds.join(', ')}); a second thing falling 20 px from a first, in each of 12 directions: the closest two pictures are ${r.pile} picture-widths apart` : 'no room');
});

await step('a thing deep inside a wall is set down beside it, and one that cannot be walked up to is taken at arm\'s length', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const a = pr.area(9, 9);
    if (!a) return null;
    for (let i = 1; i <= 5; i++) pr.build('wall', a.tx + i, a.ty + 3);
    const wall = g.structures.find((s) => s.tx === a.tx + 3 && s.ty === a.ty + 3);
    // Dropped by the game: it is moved out of the wall at once.
    g.dropItem('raw_meat', 1, wall.x + 6, wall.y + 5);
    const it = g.ground[g.ground.length - 1];
    const moved = pr.dist(it.x, it.y) === 0 ? 0 : Math.max(Math.abs(it.x - wall.x), Math.abs(it.y - wall.y));
    const outside = Math.abs(it.x - wall.x) >= 20 - 5 - 1e-6 || Math.abs(it.y - wall.y) >= 20 - 5 - 1e-6;
    pr.stand(a.tx + 3, a.ty + 5);
    pr.press(it.x, it.y, 5);
    window.__ff = true;
    try { g.debug.ff(2); } finally { window.__ff = false; }
    const first = pr.count('raw_meat');
    // Put into the wall by hand (a save, a future rule): the feet cannot get nearer, the hand still takes it.
    g.ground.push({ id: 'hide', n: 1, x: wall.x, y: wall.y, bob: 0, gone: false });
    pr.stand(a.tx + 3, a.ty + 5);
    const order = pr.press(wall.x, wall.y, 24);
    window.__ff = true;
    try { g.debug.ff(2); } finally { window.__ff = false; }
    return { moved, outside, order, first, second: pr.count('hide'), stand: pr.dist(wall.x, wall.y), d: { x: it.x - wall.x, y: it.y - wall.y }, left: pr.ground().length };
  });
  check(r && r.outside && r.first === 1 && r.order === 'item' && r.second === 1 && r.stand >= 28,
    'a thing deep inside a wall is set down beside it, and one that cannot be walked up to is taken at arm\'s length',
    r ? `dropped 6 px inside a wall, the meat was set down at (${r.d.x.toFixed(0)}, ${r.d.y.toFixed(0)}) from its centre, outside it: ${r.outside}, and a click took it (${r.first} in the pack); a hide put at the wall's centre by hand: the click gave the order "${r.order}", ${r.second} in the pack, taken from ${r.stand.toFixed(0)} px (the nearest he can stand), ${r.left} left on the ground` : 'no room');
});

await step('a full bag says so, and a stack put down waits until the survivor has walked away', async () => {
  await open();
  const r = await page.evaluate(() => {
    const pr = window.__probe;
    const g = window.__game;
    const h = pr.here();
    // Fill the bag: twelve axes, one to a slot (the seeds it starts with go first).
    for (let i = 0; i < g.player.inv.length; i++) g.player.inv[i] = null;
    g.fullWarnAt = -1e9;
    pr.give('axe', 12);
    g.fullWarnAt = -1e9;
    g.dropItem('raw_meat', 1, h.x + 60, h.y);
    pr.walk(2.5, 0, 20);
    window.__ff = true;
    try { g.debug.ff(0.2); } finally { window.__ff = false; }
    const full = { left: pr.ground().length, said: pr.toasts().some((x) => /full/i.test(x)), meat: pr.count('raw_meat') };
    pr.walk(-2.5, 0, 20);
    // A stack put down from the pack is not swept up until he has been 46 px away from it.
    const slot = g.player.inv.findIndex((s) => s && s.itemId === 'axe');
    g.dropSlot(slot);
    const put = pr.ground().find((x) => x.id === 'axe');
    window.__ff = true;
    try { g.debug.ff(1); } finally { window.__ff = false; }
    const stays = !!pr.ground().find((x) => x.id === 'axe');
    pr.walk(-2.5, 0, 40);
    window.__ff = true;
    try { g.debug.ff(1); } finally { window.__ff = false; }
    const away = !!pr.ground().find((x) => x.id === 'axe'); // still there, 100 px off: not swept up from afar
    // …and is swept up again when he walks back over it (wherever it was set down: things are not heaped).
    for (let i = 0; i < 120 && pr.dist(put.x, put.y) > 8; i++) {
      const at = pr.here();
      const d = pr.dist(put.x, put.y) || 1;
      pr.walk(((put.x - at.x) / d) * 2.5, ((put.y - at.y) / d) * 2.5, 1);
    }
    window.__ff = true;
    try { g.debug.ff(0.5); } finally { window.__ff = false; }
    return { full, stays, away, back: !pr.ground().find((x) => x.id === 'axe'), axes: pr.count('axe'), put: !!put, d: pr.dist(put.x, put.y) };
  });
  check(r && r.full.left === 1 && r.full.said && r.full.meat === 0 && r.put && r.stays && r.away && r.back && r.axes === 12,
    'a full bag says so, and a stack put down waits until the survivor has walked away',
    r ? `with twelve axes in the pack the meat stayed on the ground (${r.full.left} there) and the game said so: ${r.full.said}; an axe put down stayed while he stood by it: ${r.stays}, still lay there when he had walked 100 px away: ${r.away}, and was taken again when he walked back over it: ${r.back} (${r.axes} axes in the pack)` : 'no room');
});

const failed = results.filter((ok) => !ok).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
await browser.close();
process.exit(failed || problems.length ? 1 : 0);
