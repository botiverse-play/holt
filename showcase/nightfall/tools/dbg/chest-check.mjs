// Probe for the chest (2026-12-07): a chest is always a container standing on the ground. Making one starts placing
// it — nothing goes into the pack and nothing lands on the ground, however full the pack is; a click on the ground
// sets it down and a click on it opens it; giving up placing (Escape, a right-click, a change of tool) gives the
// materials back, with every slot of the pack taken as well; a second chest cannot be made while one is waiting; and
// a chest that an old save left in the pack still places, and stays in the pack when placing is given up. An axe
// takes a chest down (what it held goes back to the pack, the chest is in hand again); a short click still opens it;
// and a chest smashed by the dead spills what it held on the ground.
// Usage: bun tools/dbg/chest-check.mjs [--html other-build.html]   (after bun build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const url = pathToFileURL(html).href + '?autostart=1&lang=en';
const problems = [];
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const step = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    check(false, name, `threw: ${String(err.message).split('\n')[0]}`);
  }
};

/** A fresh run with open ground round the survivor, nothing that can hurt him, and the probe's helpers. */
const open = async () => {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const g = window.__game;
    g.nightSpawned = 999; // no wave
    for (const n of g.nodes) if (Math.hypot(n.x - g.player.x, n.y - g.player.y) < 300) g.removeNode(n);
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    g.hurtPlayer = () => {};
    const pt = {};
    window.__probe = {
      count: (id) => g.countItem(id),
      ground: (id) => g.ground.filter((i) => !i.gone && i.id === id).reduce((n, i) => n + i.n, 0),
      chests: () => g.structures.filter((s) => s.id === 'chest' && !s.dead).length,
      state: () => ({ placing: g.placing, made: g.placingMade, info: g.ui.info._t, open: !!g.openChest }),
      give: (id, n) => g.give({ [id]: n }),
      /** Fill every empty slot of the pack with something that stacks with nothing else. */
      fill: () => {
        for (const id of ['axe', 'pick', 'spear', 'bow', 'rod', 'raft', 'torch', 'campfire', 'wall', 'fence', 'door', 'floor', 'science', 'workshop']) {
          if (g.player.inv.every(Boolean)) break;
          g.give({ [id]: 1 });
        }
        return g.player.inv.filter(Boolean).length;
      },
      craft: () => g.debug.craft('chest'),
      /** The free tile nearest the survivor, and where it is on screen. */
      tile: () => {
        const p = g.player;
        const tx0 = Math.floor(p.x / 40);
        const ty0 = Math.floor(p.y / 40);
        let best = null;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          if (!g.whyNot('chest', tx0 + dx, ty0 + dy)) {
            const d = Math.hypot(dx, dy);
            if (!best || d < best.d) best = { d, tx: tx0 + dx, ty: ty0 + dy };
          }
        }
        if (!best) return null;
        g.cam25.worldToScreen((best.tx + 0.5) * 40, (best.ty + 0.5) * 40, 0, pt);
        return { ...best, sx: pt.x, sy: pt.y };
      },
      click: (sx, sy, button = 0) => g.onPointerDown({ x: sx * g.dpr, y: sy * g.dpr, button, event: { pointerType: 'mouse' } }),
      key: (code) => g.onKeyDown({ code, preventDefault() {} }),
      chest: () => {
        const s = g.structures.find((q) => q.id === 'chest' && !q.dead);
        if (!s) return null;
        g.cam25.worldToScreen(s.x, s.y, 0, pt);
        return { sx: pt.x, sy: pt.y, slots: s.slots.filter(Boolean).map((q) => `${q.itemId}×${q.count}`) };
      },
      slotOf: (id) => g.player.inv.findIndex((s) => s && s.itemId === id),
      useSlot: (i) => g.useSlot(i),
      cycleHand: () => g.cycleHand(1),
    };
  });
  return page;
};
const P = (page, fn, arg) => page.evaluate(fn, arg);
/** Let the game draw a few frames: the info line is written when a frame is drawn. */
const frames = (page, n = 3) => page.evaluate((count) => new Promise((done) => {
  const tick = () => (count-- > 0 ? requestAnimationFrame(tick) : done());
  tick();
}), n);
const state = (page) => P(page, () => window.__probe.state());
const none = (page) => P(page, () => window.__probe.count('chest') + window.__probe.ground('chest') + window.__probe.chests());
const summary = (s) => `placing ${s.placing}, made-for-placing ${s.made}, info line "${s.info}"`;

let page = await open();
await step('making a chest starts placing it; nothing goes into the pack or onto the ground', async () => {
  const r = await P(page, () => {
    const q = window.__probe;
    q.give('log', 3);
    q.give('twigs', 2);
    const made = q.craft();
    return { made, log: q.count('log'), twigs: q.count('twigs'), chest: q.count('chest'), ground: q.ground('chest'), chests: q.chests() };
  });
  await frames(page);
  const s = await state(page);
  check(r.made === true && s.placing === 'chest' && s.made === true && r.log === 0 && r.twigs === 0 && r.chest === 0 && r.ground === 0 && r.chests === 0 && /Chest/.test(s.info),
    'making a chest starts placing it; nothing goes into the pack or onto the ground',
    `crafted ${r.made}; ${summary(s)}; in the pack ${r.chest} chest, log ${r.log}, twigs ${r.twigs}; on the ground ${r.ground}; standing ${r.chests}`);
});

await step('a click on the ground sets it down, and a click on it opens it', async () => {
  const t = await P(page, () => window.__probe.tile());
  if (!t) throw new Error('no free tile near the survivor');
  await P(page, (q) => window.__probe.click(q.sx, q.sy), t);
  const s1 = await state(page);
  const c = await P(page, () => window.__probe.chest());
  await P(page, (q) => window.__probe.click(q.sx, q.sy), c);
  await page.waitForFunction(() => window.__probe.state().open, null, { timeout: 6000 });
  const stored = await P(page, () => {
    const g = window.__game;
    const q = window.__probe;
    q.give('log', 2);
    g.chestPut(q.slotOf('log'), 2);
    return q.chest();
  });
  const s2 = await state(page);
  check(s1.placing === null && s1.made === false && !!c && s2.open === true && stored.slots.join() === 'log×2' && (await none(page)) === 1,
    'a click on the ground sets it down, and a click on it opens it',
    `after the click: ${summary(s1)}; a chest stands at ${c.sx.toFixed(0)},${c.sy.toFixed(0)}; a click on it opened the panel (${s2.open}); put in: ${stored.slots.join(', ') || 'nothing'}`);
});
await page.close();

page = await open();
await step('a full pack does not stop it, and nothing lands on the ground', async () => {
  const r = await P(page, () => {
    const q = window.__probe;
    q.give('log', 3);
    q.give('twigs', 2);
    const full = q.fill();
    const made = q.craft();
    return { full, made, chest: q.count('chest'), ground: q.ground('chest'), chests: q.chests() };
  });
  await frames(page);
  const s = await state(page);
  check(r.full === 12 && r.made === true && s.placing === 'chest' && r.chest === 0 && r.ground === 0 && r.chests === 0,
    'a full pack does not stop it, and nothing lands on the ground',
    `${r.full} of 12 slots taken; crafted ${r.made}; ${summary(s)}; in the pack ${r.chest} chest; on the ground ${r.ground}; standing ${r.chests}`);
});
await page.close();

page = await open();
await step('giving up placing (Escape) gives the materials back', async () => {
  const r = await P(page, () => {
    const q = window.__probe;
    q.give('log', 3);
    q.give('twigs', 2);
    q.craft();
    q.key('Escape');
    return { log: q.count('log'), twigs: q.count('twigs'), ground: q.ground('log') + q.ground('twigs') };
  });
  await frames(page);
  const s = await state(page);
  check(s.placing === null && s.made === false && r.log === 3 && r.twigs === 2 && r.ground === 0 && (await none(page)) === 0,
    'giving up placing (Escape) gives the materials back',
    `${summary(s)}; in the pack log ${r.log}, twigs ${r.twigs}; on the ground ${r.ground}; chests anywhere ${await none(page)}`);
});
await page.close();

page = await open();
await step('giving up with every slot taken gives the materials back all the same, and never a chest', async () => {
  const r = await P(page, () => {
    const q = window.__probe;
    q.give('log', 41);
    q.give('twigs', 3);
    const full = q.fill();
    q.craft();
    q.click(640, 300, 2); // a right-click gives placing up
    return { full, log: q.count('log'), twigs: q.count('twigs'), gLog: q.ground('log'), gTwigs: q.ground('twigs'), gChest: q.ground('chest') };
  });
  await frames(page);
  const s = await state(page);
  check(s.placing === null && r.full === 12 && r.log === 41 && r.twigs === 3 && r.gLog === 0 && r.gTwigs === 0 && r.gChest === 0 && (await none(page)) === 0,
    'giving up with every slot taken gives the materials back all the same, and never a chest',
    `${summary(s)}; pack full (${r.full} slots): in the pack log ${r.log}, twigs ${r.twigs}; on the ground log ${r.gLog}, twigs ${r.gTwigs}, chest ${r.gChest}`);
});
await page.close();

page = await open();
await step('a second chest cannot be made while one is waiting', async () => {
  const r = await P(page, () => {
    const q = window.__probe;
    q.give('log', 6);
    q.give('twigs', 4);
    const first = q.craft();
    const second = q.craft();
    return { first, second, log: q.count('log'), twigs: q.count('twigs') };
  });
  await frames(page);
  const s = await state(page);
  check(r.first === true && r.second === false && r.log === 3 && r.twigs === 2 && s.placing === 'chest' && s.made === true && (await none(page)) === 0,
    'a second chest cannot be made while one is waiting',
    `first ${r.first}, second ${r.second}; ${summary(s)}; materials left log ${r.log}, twigs ${r.twigs}`);
});

await step('a change of tool gives the waiting chest back too', async () => {
  const r = await P(page, () => {
    const q = window.__probe;
    q.give('axe', 1);
    q.give('pick', 1);
    q.cycleHand();
    return { log: q.count('log'), twigs: q.count('twigs'), hand: window.__game.player.hand };
  });
  await frames(page);
  const s = await state(page);
  check(s.placing === null && s.made === false && r.log === 6 && r.twigs === 4 && r.hand >= 0 && (await none(page)) === 0,
    'a change of tool gives the waiting chest back too',
    `${summary(s)}; in the pack log ${r.log}, twigs ${r.twigs}`);
});
await page.close();

page = await open();
await step('a chest an old save left in the pack still places, and stays in the pack when placing is given up', async () => {
  const r = await P(page, () => {
    const q = window.__probe;
    q.give('chest', 1);
    const i = q.slotOf('chest');
    q.useSlot(i);
    const a = q.state();
    q.key('Escape');
    const kept = q.count('chest');
    q.useSlot(i);
    const t = q.tile();
    q.click(t.sx, t.sy);
    return { a, kept, left: q.count('chest'), chests: q.chests(), ground: q.ground('chest') };
  });
  await frames(page);
  const s = await state(page);
  check(r.a.placing === 'chest' && r.a.made === false && r.kept === 1 && r.left === 0 && r.chests === 1 && r.ground === 0 && s.placing === null,
    'a chest an old save left in the pack still places, and stays in the pack when placing is given up',
    `placing from the pack: ${summary(r.a)}; after Escape still in the pack ${r.kept}; after a click on the ground: standing ${r.chests}, in the pack ${r.left}, on the ground ${r.ground}`);
});
await page.close();

// ---------------------------------------------------------------------------------------------- taken down, smashed
page = await open();
await step('an axe takes a chest down: what it held goes back to the pack, and the chest is in hand to set down again', async () => {
  const r = await P(page, () => {
    const g = window.__game;
    const q = window.__probe;
    q.give('log', 3);
    q.give('twigs', 2);
    q.give('axe', 1);
    q.give('rock', 2);
    q.craft();
    const t = q.tile();
    q.click(t.sx, t.sy);
    const c = g.structures.find((s) => s.id === 'chest' && !s.dead);
    c.bag.addItem('rock', 2, 1, 1);
    c.bag.addItem('log', 3, 1, 1);
    q.useSlot(q.slotOf('axe'));
    const hint = g.hoverAt(q.chest().sx, q.chest().sy).hint.text;
    g.useStructure(c, true);
    const after = { rock: q.count('rock'), log: q.count('log'), chests: q.chests(), ground: q.ground('rock') + q.ground('log'), hand: g.player.hand, hint };
    const t2 = q.tile();
    q.click(t2.sx, t2.sy);
    return { after, again: q.chests(), log: q.count('log'), twigs: q.count('twigs'), ground: q.ground('rock') + q.ground('log') + q.ground('chest') };
  });
  await frames(page);
  const s = await state(page);
  const a = r.after;
  check(a.chests === 0 && a.rock === 4 && a.log === 3 && a.ground === 0 && a.hand === -1 && /hold/.test(a.hint) && r.again === 1 && r.log === 3 && r.twigs === 0 && r.ground === 0 && s.placing === null && (await none(page)) === 1,
    'an axe takes a chest down: what it held goes back to the pack, and the chest is in hand to set down again',
    `after the axe: standing ${a.chests}, in the pack rock ${a.rock} and log ${a.log}, on the ground ${a.ground}, hand slot ${a.hand}; hint with the axe in hand "${a.hint}"; set down again: standing ${r.again}, pack log ${r.log} (no materials back)`);
});
await page.close();

page = await open();
await step('holding the pointer on a chest with an axe in hand takes it down; a short click opens it', async () => {
  await P(page, () => {
    const g = window.__game;
    const q = window.__probe;
    q.give('log', 3);
    q.give('twigs', 2);
    q.give('axe', 1);
    q.craft();
    const t = q.tile();
    q.click(t.sx, t.sy);
    const c = g.structures.find((s) => s.id === 'chest' && !s.dead);
    c.bag.addItem('log', 3, 1, 1);
    q.useSlot(q.slotOf('axe'));
    const at = q.chest();
    q.click(at.sx, at.sy); // the pointer goes down on the chest and stays down
  });
  await page.waitForTimeout(800); // longer than the hold that takes a piece down
  await P(page, () => window.__game.onPointerUp());
  await page.waitForFunction(() => window.__probe.state().placing === 'chest', null, { timeout: 8000 });
  const held = await P(page, () => {
    const q = window.__probe;
    const r = { chests: q.chests(), log: q.count('log'), ground: q.ground('log') + q.ground('chest') };
    const t = q.tile();
    q.click(t.sx, t.sy); // set it down again
    return r;
  });
  const at = await P(page, () => window.__probe.chest());
  await P(page, (q) => { window.__probe.click(q.sx, q.sy); window.__game.onPointerUp(); }, at); // a short click
  await page.waitForFunction(() => window.__probe.state().open, null, { timeout: 8000 });
  const s = await state(page);
  check(held.chests === 0 && held.log === 3 && held.ground === 0 && s.open === true && s.placing === null && (await none(page)) === 1,
    'holding the pointer on a chest with an axe in hand takes it down; a short click opens it',
    `after the hold: standing ${held.chests}, the logs back in the pack (${held.log}), on the ground ${held.ground}; set down again and a short click opened it (${s.open})`);
});
await page.close();

page = await open();
await step('a chest smashed by the dead spills what it held on the ground', async () => {
  const r = await P(page, () => {
    const g = window.__game;
    const q = window.__probe;
    q.give('log', 3);
    q.give('twigs', 2);
    q.craft();
    const t = q.tile();
    q.click(t.sx, t.sy);
    const c = g.structures.find((s) => s.id === 'chest' && !s.dead);
    c.bag.addItem('rock', 2, 1, 1);
    c.bag.addItem('log', 3, 1, 1);
    g.damageStructure(c, 999);
    return { chests: q.chests(), gRock: q.ground('rock'), gLog: q.ground('log'), gChest: q.ground('chest'), rock: q.count('rock'), log: q.count('log') };
  });
  await frames(page);
  check(r.chests === 0 && r.gRock === 2 && r.gLog === 3 && r.gChest === 0 && r.rock === 0 && r.log === 0 && (await none(page)) === 0,
    'a chest smashed by the dead spills what it held on the ground',
    `standing ${r.chests}; on the ground rock ${r.gRock}, log ${r.gLog}, chest ${r.gChest}; in the pack rock ${r.rock}, log ${r.log}`);
});
await page.close();

await browser.close();
check(problems.length === 0, 'no page errors', problems.length ? problems.slice(0, 3).join(' | ') : 'none');
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
