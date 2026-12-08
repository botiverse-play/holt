// Probe for the building pieces (2026-12-05): a fence is cheap and flimsy, a door is a wall the survivor and the
// companions walk through and the dead do not, a floor or a path lies on the ground and the dead leave it alone, a
// path is walked a fifth faster, an axe held on a piece takes it back down (a short click does not), and all of it
// survives a save.
// Usage: bun tools/dbg/pieces-check.mjs [--html other-build.html]   (after bun build.mjs)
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
    window.__hits = []; // every blow on a structure: { id, dmg }
    const damage = g.damageStructure.bind(g);
    g.damageStructure = (s, dmg) => { window.__hits.push({ id: s.id, dmg }); damage(s, dmg); };
    window.__bites = 0;
    g.hurtPlayer = () => { window.__bites++; }; // the survivor takes no hurt here
    const p = g.player;
    const w = g.world;
    const T = 40;
    for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 340) g.removeNode(n);
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    const land = (x, y) => w.isLand(x, y);
    window.__probe = {
      here: () => ({ tx: Math.floor(p.x / T), ty: Math.floor(p.y / T) }),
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
      build(id, tx, ty) {
        if (g.whyNot(id, tx, ty)) return null;
        g.debug.build(id, (tx + 0.5) * T, (ty + 0.5) * T);
        return g.structures[g.structures.length - 1];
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
          if (n.tx >= best.tx - 2 && n.tx < best.tx + cols + 2 && n.ty >= best.ty - 2 && n.ty < best.ty + rows + 2) g.removeNode(n);
        }
        return best;
      },
      /** A 3×3 ring of walls round the survivor's tile, with `gate` on the +x side (`null` leaves it shut). */
      ring(gate) {
        const { tx, ty } = this.here();
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (!ox && !oy) continue;
            if (!this.build(ox === 1 && !oy && gate ? gate : 'wall', tx + ox, ty + oy)) return null;
          }
        }
        return { tx, ty, gate: { tx: tx + 1, ty } };
      },
      /**
       * Build `id` on the tile about 100 px from the survivor in the first direction with open land for 300 px, and
       * return where to put a creature so that the straight line from it to the survivor runs over the building.
       */
      line(id) {
        for (let k = 0; k < 32; k++) {
          const a = (k / 32) * 6.283;
          const tx = Math.floor((p.x + Math.cos(a) * 100) / T);
          const ty = Math.floor((p.y + Math.sin(a) * 100) / T);
          const cx = (tx + 0.5) * T;
          const cy = (ty + 0.5) * T;
          const d = Math.hypot(cx - p.x, cy - p.y);
          const ux = (cx - p.x) / d;
          const uy = (cy - p.y) / d;
          let ok = true;
          for (let t = 20; t <= 300 && ok; t += 20) if (!land(p.x + ux * t, p.y + uy * t)) ok = false;
          if (!ok || g.whyNot(id, tx, ty)) continue;
          const s = this.build(id, tx, ty);
          return { uid: s.uid, x: p.x + ux * 290, y: p.y + uy * 290 };
        }
        return null;
      },
      /** Spawn `name` at (x, y). `mode`: 0 hunts the survivor, 3 besieges the camp, undefined leaves it to the game. */
      spawn(name, x, y, mode, hp = HP) {
        const i = g.zworld.slotOf(g.debug.spawnMob(name, x, y));
        g.zstat.hp[i] = hp;
        if (mode !== undefined) g.zstat.mode[i] = mode;
        return i;
      },
      /** A villager that follows the survivor: a castaway needs a cooked meal to join. */
      pal(x, y) {
        g.debug.give('meat_cooked', 1);
        const i = this.spawn('villager', x, y, 6, 400);
        g.debug.recruit(g.zworld.entityAt(i));
        return i;
      },
      mob: (i) => ({ x: g.zpos.x[i], y: g.zpos.y[i], hp: g.zstat.hp[i], mode: g.zstat.mode[i], d: Math.hypot(g.zpos.x[i] - p.x, g.zpos.y[i] - p.y), alive: g.zworld.alive(g.zworld.entityAt(i)) }),
      info: (uid) => {
        const s = g.structures.find((x) => x.uid === uid);
        return s ? { id: s.id, hp: s.hp, tx: s.tx, ty: s.ty, frame: g.structFrame(s), parts: g.fenceParts(s), open: !!s.open, solid: s.def.solid } : null;
      },
      hits: () => window.__hits.slice(),
      count: (id) => g.countItem(id),
      /** Take the axe in hand, or put the hand away. */
      axe(on) {
        if (!on) { p.hand = -1; return false; }
        let i = p.inv.findIndex((s) => s && s.itemId === 'axe');
        if (i < 0) { g.debug.give('axe', 1); i = p.inv.findIndex((s) => s && s.itemId === 'axe'); }
        if (p.hand !== i) g.useSlot(i); // using the slot of the tool already in hand would put it away
        return g.handTool()?.kind === 'axe';
      },
      /** A pointer press at the screen point over (x, y, z) in the world, through the game's own handler. */
      press(x, y, z = 12) {
        const pt = g.cam25.worldToScreen(x, y, z, g.tmp2);
        const before = g.hold;
        g.onPointerDown({ x: pt.x * g.dpr, y: pt.y * g.dpr, button: 0, event: { pointerType: 'mouse' } });
        return { inWorld: g.hold !== before, order: p.order ? { kind: p.order.kind, take: !!p.order.take, id: p.order.s?.id ?? null } : null };
      },
      release: () => g.onPointerUp(),
      order: () => (p.order ? { kind: p.order.kind, take: !!p.order.take, id: p.order.s?.id ?? null } : null),
      speed: () => g.moveSpeed(),
      describe: (uid) => {
        const s = g.structures.find((x) => x.uid === uid);
        return s ? g.describe({ kind: 'struct', s }).text : null;
      },
      floorAt: (x, y) => {
        const hit = g.floorAt(x, y);
        return hit ? hit.s.id : null;
      },
      whyNot: (id, tx, ty) => g.whyNot(id, tx, ty),
      walk: (dx, dy, n) => {
        for (let i = 0; i < n; i++) g.movePlayer(dx, dy);
        return { x: p.x, y: p.y };
      },
    };
  }, HP);
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const call = (fn, ...args) => page.evaluate(([name, a]) => window.__probe[name](...a), [fn, args]);
const near = (v, want, tol = 0.5) => v !== null && Math.abs(v - want) <= tol;

await step('the four pieces can be made and placed', async () => {
  await open();
  const r = await page.evaluate(() => {
    const g = window.__game;
    const pr = window.__probe;
    const { tx, ty } = pr.here();
    const out = {};
    const spots = { fence: [1, 0], door: [-1, 0], floor: [0, 1], path: [0, -1] };
    for (const [id, [ox, oy]] of Object.entries(spots)) {
      g.debug.give(id, 1);
      g.useSlot(g.player.inv.findIndex((s) => s && s.itemId === id));
      const placing = g.placing === id;
      const had = g.countItem(id);
      g.tryPlace((tx + ox + 0.5) * 40, (ty + oy + 0.5) * 40);
      const s = g.structAt[(ty + oy) * 96 + tx + ox] ?? g.structures.find((x) => x.id === id);
      out[id] = { placing, left: had - g.countItem(id), built: !!s, solid: s?.def.solid, hp: s?.def.hp, why: g.whyNot(id, tx + ox, ty + oy), mode: g.placing };
    }
    return out;
  });
  const ok = Object.values(r).every((x) => x.placing && x.left === 1 && x.built && x.why && x.mode === null);
  check(ok && r.fence.solid && r.door.solid && !r.floor.solid && !r.path.solid,
    'the four pieces can be made and placed',
    Object.entries(r).map(([id, x]) => `${id}: ${x.built ? `built, ${x.hp} hp, ${x.solid ? 'solid' : 'flat'}, a second one refused (${x.why})` : 'NOT built'}`).join('; '));
});

await step('a fence is cheaper and weaker than a wall', async () => {
  await open();
  const r = await page.evaluate(() => {
    const g = window.__game;
    const pr = window.__probe;
    const { tx, ty } = pr.here();
    const fence = pr.build('fence', tx + 1, ty);
    const wall = pr.build('wall', tx - 1, ty);
    const find = (id) => g.debug.recipes.find((x) => x.id === id) ?? null;
    return { fence: fence?.def, wall: wall?.def, rows: [find('fence'), find('wall'), find('door'), find('floor'), find('path')] };
  });
  const cost = (id) => {
    const row = r.rows.find((x) => x && x.id === id);
    return row ? { cost: row.cost, tech: row.tech } : null;
  };
  const f = cost('fence');
  const w = cost('wall');
  check(r.fence && r.wall && r.fence.hp < r.wall.hp && f && w && f.tech === 0 && w.tech === 1 && f.cost.twigs === 2 && !f.cost.rock,
    'a fence is cheaper and weaker than a wall',
    `fence ${r.fence?.hp} hp for ${JSON.stringify(f?.cost)} by hand; wall ${r.wall?.hp} hp for ${JSON.stringify(w?.cost)} at the workbench; door ${JSON.stringify(cost('door')?.cost)}, floor ${JSON.stringify(cost('floor')?.cost)}, path ${JSON.stringify(cost('path')?.cost)}`);
});

await step('the dead break a fence and a door, and leave a floor and a path alone', async () => {
  for (const [id, top, breaks] of [['fence', 70, true], ['door', 120, true], ['floor', 40, false], ['path', 60, false]]) {
    await open();
    const at = await call('line', id);
    if (!at) throw new Error(`no room for a ${id}`);
    // One out for the survivor walks round a single fence or door (it is one tile wide) and may never touch it, so
    // what breaks a solid piece is tested with one sent to besiege it; what is walked over is tested on the way past.
    const z = await call('spawn', 'zombie', at.x, at.y, breaks ? 3 : 0);
    await ff(7);
    const h = await call('hits');
    const s = await call('info', at.uid);
    const m = await call('mob', z);
    const n = h.filter((x) => x.id === id).length;
    check(breaks ? n >= 1 && (!s || s.hp < top) && m.d > 60 : n === 0 && !!s && s.hp === top && m.d < 40,
      `the dead ${breaks ? 'break' : 'leave alone'} a ${id}`,
      `${n} blow(s) on the ${id}; it ${s ? `stands at ${s.hp.toFixed(1)} of ${top}` : 'is gone'}; the zombie is ${m.d.toFixed(0)} px from the survivor`);
  }
});

await step('the survivor walks through a door, and not through a wall', async () => {
  for (const gate of ['door', null]) {
    await open();
    const r = await page.evaluate((gate) => {
      const g = window.__game;
      const pr = window.__probe;
      const ring = pr.ring(gate);
      if (!ring) return null;
      const x0 = g.player.x;
      const gx = (ring.gate.tx + 0.5) * 40;
      let opened = false;
      for (let i = 0; i < 80; i++) {
        g.movePlayer(3, 0);
        g.stepDoors();
        const d = g.structAt[ring.gate.ty * 96 + ring.gate.tx];
        if (d && d.open) opened = true;
      }
      return { x0, x1: g.player.x, gx, opened };
    }, gate);
    if (!r) throw new Error('no room for a ring');
    const through = r.x1 > r.gx + 60;
    check(gate ? through && r.opened : !through && r.x1 < r.gx - 15,
      gate ? 'the survivor walks through a door, which opens' : 'the survivor does not walk through a wall',
      `walked ${(r.x1 - r.x0).toFixed(0)} px of the 240 asked for, ${through ? 'past' : 'stopped short of'} the ${gate ?? 'wall'} at +${(r.gx - r.x0).toFixed(0)} px${gate ? `; the door stood open on the way: ${r.opened}` : ''}`);
  }
});

await step('a door keeps the dead out, open or shut', async () => {
  for (const at of ['shut', 'open']) {
    await open();
    const r = await page.evaluate((at) => {
      const g = window.__game;
      const pr = window.__probe;
      const ring = pr.ring('door');
      if (!ring) return null;
      const door = g.structAt[ring.gate.ty * 96 + ring.gate.tx];
      const gx = (ring.gate.tx + 0.5) * 40;
      const gy = (ring.gate.ty + 0.5) * 40;
      if (at === 'open') { g.player.x = gx - 22; g.player.y = gy; } // inside the doorway
      const z = pr.spawn('zombie', gx + 90, gy, 0);
      let nearest = Infinity;
      let open = false;
      for (let i = 0; i < 50; i++) {
        window.__ff = true;
        try { g.debug.ff(0.05); } finally { window.__ff = false; }
        nearest = Math.min(nearest, Math.hypot(g.zpos.x[z] - gx, g.zpos.y[z] - gy));
        if (door.open) open = true;
      }
      return { hp: door.hp, dead: door.dead, nearest, open, x: g.zpos.x[z] };
    }, at);
    if (!r) throw new Error('no room for a ring');
    const h = await call('hits');
    const n = h.filter((x) => x.id === 'door').length;
    check(n >= 1 && !r.dead && r.x > (r.nearest < 0 ? -1 : 0) && r.nearest > 12 && r.open === (at === 'open'),
      `a door keeps the dead out, ${at}`,
      `${n} blow(s) on the door in 2.5 s, it stands at ${r.hp.toFixed(0)} of 120; the zombie never came nearer than ${r.nearest.toFixed(0)} px to its centre; the door was ${r.open ? 'open' : 'shut'} meanwhile`);
  }
});

await step('a companion follows through a door, and not through a wall', async () => {
  for (const gate of ['door', null]) {
    await open();
    const r = await page.evaluate((gate) => {
      const g = window.__game;
      const pr = window.__probe;
      const ring = pr.ring(gate);
      if (!ring) return null;
      const gx = (ring.gate.tx + 0.5) * 40;
      const gy = (ring.gate.ty + 0.5) * 40;
      // The companion starts beside him inside the ring. A follower stops three tiles from the survivor, so he has
      // to go well out for it to have to come through at all: through the door when there is one, and behind the
      // wall when there is not.
      const pal = pr.pal(g.player.x, g.player.y);
      if (gate) g.setOrder({ kind: 'move', x: gx + 300, y: gy });
      else g.debug.teleport(gx + 300, gy);
      let through = false;
      let open = false;
      for (let i = 0; i < 40; i++) {
        window.__ff = true;
        try { g.debug.ff(0.2); } finally { window.__ff = false; }
        if (Math.hypot(g.zpos.x[pal] - gx, g.zpos.y[pal] - gy) < 20) through = true;
        const d = g.structAt[ring.gate.ty * 96 + ring.gate.tx];
        if (d && d.open) open = true;
      }
      return { mode: g.zstat.mode[pal], d: pr.mob(pal).d, through, open };
    }, gate);
    if (!r) throw new Error('no room for a ring');
    check(gate ? r.mode === 4 && r.through && r.open && r.d < 150 : r.mode === 4 && !r.through && r.d > 100,
      gate ? 'a companion follows through a door' : 'a companion does not follow through a wall',
      `after 8 s the companion is ${r.d.toFixed(0)} px from the survivor${gate ? `, it passed through the door (${r.through}), which opened (${r.open})` : `, it stayed outside (${r.through ? 'went through' : 'did not pass'})`}`);
  }
});

await step('a stone path is walked a fifth faster', async () => {
  await open();
  const r = await page.evaluate(() => {
    const g = window.__game;
    const pr = window.__probe;
    const a = pr.area(16, 8);
    if (!a) return null;
    for (let k = 1; k <= 14; k++) if (!pr.build('path', a.tx + k, a.ty + 2)) return null;
    const run = (ty) => {
      pr.stand(a.tx + 1, ty);
      const x0 = g.player.x;
      g.setOrder({ kind: 'move', x: (a.tx + 15.5) * 40, y: (ty + 0.5) * 40 });
      window.__ff = true;
      try { g.debug.ff(2); } finally { window.__ff = false; }
      return g.player.x - x0;
    };
    const onPath = run(a.ty + 2);
    const onBare = run(a.ty + 5);
    pr.stand(a.tx + 4, a.ty + 2);
    const speedOn = pr.speed();
    pr.stand(a.tx + 4, a.ty + 5);
    const speedBare = pr.speed();
    return { onPath, onBare, speedOn, speedBare, tiles: g.structures.filter((s) => s.id === 'path').length };
  });
  if (!r) throw new Error('no room for a path');
  check(r.tiles === 14 && near(r.onBare, 356, 3) && near(r.onPath / r.onBare, 1.2, 0.02) && near(r.speedOn / r.speedBare, 1.2, 0.001),
    'a stone path is walked a fifth faster',
    `2 s of walking: ${r.onBare.toFixed(0)} px on bare ground, ${r.onPath.toFixed(0)} px on the path (×${(r.onPath / r.onBare).toFixed(3)}); speed ${r.speedBare} → ${r.speedOn.toFixed(1)} px/s`);
});

await step('an axe held on a piece takes it back; a short click does not', async () => {
  await open();
  const r = await page.evaluate(async () => {
    const g = window.__game;
    const pr = window.__probe;
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const { tx, ty } = pr.here();
    const out = {};
    const attempt = async (name, ox, oy, id, hold) => {
      pr.axe(true);
      const s = pr.build(id, tx + ox, ty + oy);
      const had = g.countItem(id);
      const press = pr.press(s.x, s.y, id === 'floor' || id === 'path' ? 0 : 12);
      if (hold) await wait(700);
      pr.release();
      const order = pr.order();
      window.__ff = true;
      try { g.debug.ff(3); } finally { window.__ff = false; }
      out[name] = { inWorld: press.inWorld, order, had, now: g.countItem(id), gone: !g.structures.includes(s) };
    };
    await attempt('held wall', 1, 0, 'wall', true);
    await attempt('clicked wall', -1, 0, 'wall', false);
    await attempt('held floor', 0, 1, 'floor', true);
    await attempt('clicked path', 2, -1, 'path', false); // two tiles off: the wall's sprite is not in front of it
    pr.axe(false);
    const s = pr.build('fence', tx + 2, ty + 0);
    const had = g.countItem('fence');
    g.setOrder({ kind: 'struct', s, take: true });
    window.__ff = true;
    try { g.debug.ff(3); } finally { window.__ff = false; }
    out.noAxe = { had, now: g.countItem('fence'), gone: !g.structures.includes(s) };
    return out;
  });
  const held = (x) => x.inWorld && x.order?.take === true && x.gone && x.now === x.had + 1;
  const clicked = (x) => x.inWorld && !x.order?.take && !x.gone && x.now === x.had;
  // A short click on a path walks to it: the order is a move, not a thing to take back.
  const ok = held(r['held wall']) && clicked(r['clicked wall']) && held(r['held floor']) && clicked(r['clicked path']) && r['clicked path'].order?.kind === 'move' && !r.noAxe.gone && r.noAxe.now === r.noAxe.had;
  check(ok,
    'an axe held on a piece takes it back; a short click does not',
    `held on a wall: ${r['held wall'].gone ? 'taken back' : 'still there'} (${r['held wall'].had} → ${r['held wall'].now} in the pack); a short click on a wall: ${r['clicked wall'].gone ? 'taken back' : 'still there'}; held on a floor: ${r['held floor'].gone ? 'taken back' : 'still there'}; a short click on a path: ${r['clicked path'].gone ? 'taken back' : 'still there'} (order: ${r['clicked path'].order?.kind}); with no axe in hand: ${r.noAxe.gone ? 'taken back' : 'still there'}${ok ? '' : ` — raw: ${JSON.stringify(r)}`}`);
});

await step('a door lies along its wall and opens for the survivor; fences join', async () => {
  await open();
  const r = await page.evaluate(() => {
    const g = window.__game;
    const pr = window.__probe;
    const { tx, ty } = pr.here();
    const x = pr.build('door', tx + 1, ty);
    const wallE = pr.build('wall', tx + 2, ty);
    const fenceN = pr.build('fence', tx + 1, ty - 1);
    const lone = pr.build('fence', tx - 2, ty);
    const z = pr.build('door', tx, ty + 2);
    const wallS = pr.build('wall', tx, ty + 1);
    const fenceS = pr.build('fence', tx, ty + 3);
    const plank = pr.build('floor', tx + 3, ty);
    const frames = [pr.info(x.uid).frame, pr.info(z.uid).frame, pr.info(fenceN.uid).parts, pr.info(lone.uid).parts, pr.info(fenceS.uid).parts];
    pr.stand(tx + 1, ty); // in the first doorway
    window.__ff = true;
    try { g.debug.ff(0.1); } finally { window.__ff = false; }
    const openFrame = pr.info(x.uid).frame;
    pr.stand(tx - 3, ty);
    window.__ff = true;
    try { g.debug.ff(0.1); } finally { window.__ff = false; }
    return { frames, openFrame, shutFrame: pr.info(x.uid).frame, hint: pr.describe(wallE.uid), hintAxe: (pr.axe(true), pr.describe(wallS.uid)), floor: (() => { const pt = g.cam25.worldToScreen(plank.x, plank.y, 0, g.tmp2); return pr.floorAt(pt.x, pt.y); })() };
  });
  const [fx, fz, north, alone, south] = r.frames;
  check(fx === 'struct/door_x' && fz === 'struct/door_z' && r.openFrame === 'struct/door_x_open' && r.shutFrame === 'struct/door_x'
    && north.join() === 'post,s' && alone.join() === '' && south.join() === 'post,n'
    && /hold with an axe/.test(r.hint) && /hold to take it back/.test(r.hintAxe) && r.floor === 'floor',
    'a door lies along its wall and opens for the survivor; fences join',
    `door in a wall along x: ${fx}, along z: ${fz}; with the survivor beside it: ${r.openFrame}, away from it: ${r.shutFrame}; fence beside the first door: ${north.join('+')}, alone: ${alone || 'straight section'}, beside the second: ${south.join('+')}; hint "${r.hint}" / "${r.hintAxe}"; the flat thing under a pointer is reported as: ${r.floor}`);
});

await step('the pieces survive a save', async () => {
  await open();
  const r = await page.evaluate(() => {
    const g = window.__game;
    const pr = window.__probe;
    const a = pr.area(12, 8);
    if (!a) return null;
    const made = [];
    const put = (id, ox, oy) => { const s = pr.build(id, a.tx + ox, a.ty + oy); if (s) made.push({ id, tx: s.tx, ty: s.ty }); return s; };
    put('wall', 3, 3); put('door', 4, 3); put('wall', 5, 3);
    put('fence', 3, 5); put('fence', 4, 5);
    put('floor', 6, 5); put('path', 6, 6); put('path', 6, 7);
    pr.stand(a.tx + 6, a.ty + 6);
    const before = pr.speed();
    g.debug.save();
    for (const s of g.structures.slice()) g.destroyStructure(s);
    g.debug.load();
    const have = made.map((m) => g.structures.some((s) => s.id === m.id && s.tx === m.tx && s.ty === m.ty));
    const door = g.structures.find((s) => s.id === 'door');
    const fence = g.structures.find((s) => s.id === 'fence');
    return { made, have, before, after: pr.speed(), door: door ? g.structFrame(door) : null, fence: fence ? g.fenceParts(fence).join() : null };
  });
  if (!r) throw new Error('no room for the pieces');
  check(r.have.every(Boolean) && r.before > 178 && near(r.after, r.before, 0.001) && r.door === 'struct/door_x' && r.fence === 'post,e',
    'the pieces survive a save',
    `${r.have.filter(Boolean).length} of ${r.made.length} pieces back after saving, clearing and loading; speed on the path ${r.before.toFixed(1)} → ${r.after.toFixed(1)} px/s; door ${r.door}; fence ${r.fence}`);
});

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
process.exit(failed || problems.length ? 1 : 0);
