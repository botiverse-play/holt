// Probe for the three play-feel fixes (2026-12-04), driven by real mouse and keyboard input:
//   1. Clicking the same rock again while it is being mined must not restart the swing (nor must Space).
//   2. A harvested plant is gone and is not a target any more: not drawn, not hoverable, not clickable.
//   3. Right-click on a backpack slot drops the stack on the ground (it is not destroyed, not re-picked at once).
// Usage: node tools/dbg/feel-check.mjs [--html other-build.html]   (after node build.mjs)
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
await page.goto(pathToFileURL(html).href + '?autostart=1&lang=en');
await page.waitForFunction(() => window.__game);
await page.waitForTimeout(500);

// Real time passes between the scripted steps; stop it from advancing the world, so each step is exactly the
// simulated time the script asks for (the engine's own simulate-only tick does the advancing).
await page.evaluate(() => { const g = window.__game; const real = g.step; g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); }; });
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
/** A section that cannot even find its subject on this build fails as a whole instead of throwing. */
const section = async (name, find, run) => {
  const subject = await find();
  if (!subject) { check(false, name, 'no subject found on this build'); return; }
  await run(subject);
};

await page.evaluate(() => {
  const g = window.__game;
  window.__probe = {
    freezeMobs() { for (let s = 0; s < g.zworld.count; s++) { g.zstat.speed[s] = 0; g.zstat.cd[s] = 1e9; } },
    /**
     * Nearest node of a type with no animal close by, a free spot to stand on within reach of it, and a click
     * point that lands on the node itself. With `clearWhenCut`, nothing may be pickable at that point once the
     * node is harvested (so a second click there can only mean the ground).
     */
    find(type, clearWhenCut = false) {
      const p = g.player;
      const mobs = g.debug.mobs();
      const list = g.nodes.filter((n) => n.type === type && !n.gone && !n.empty)
        .map((n) => ({ n, d: Math.hypot(n.x - p.x, n.y - p.y) }))
        .sort((a, b) => a.d - b.d);
      for (const { n } of list) {
        if (mobs.some((m) => Math.hypot(m.x - n.x, m.y - n.y) < 170)) continue;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + 0.3;
          const x = n.x + Math.cos(a) * (n.r + 12);
          const y = n.y + Math.sin(a) * (n.r + 12);
          if (!g.world.isLand(x, y) || g.world.blocked[Math.floor(y / 40) * 96 + Math.floor(x / 40)]) continue;
          g.debug.teleport(x, y);
          const f = g.spriteSize(g.nodeFrame(n));
          const s = g.debug.screenOf(n.x, n.y, f.h * 0.45);
          if ((s.x < 300 && s.y > 80 && s.y < 460) || s.y > 600 || s.y < 80 || s.x > 1080) continue; // under the HUD
          const hit = g.pickAt(s.x, s.y);
          if (!hit || hit.node !== n) continue; // something stands in front of it
          if (clearWhenCut) { n.empty = true; const behind = g.pickAt(s.x, s.y); n.empty = false; if (behind) continue; }
          return { idx: g.nodes.indexOf(n), x: s.x, y: s.y, w: f.w, h: f.h };
        }
      }
      return null;
    },
    /** Swing state after an input and one simulated step, to see whether the input restarted it. */
    sample() {
      const p = g.player;
      return { swingT: p.swingT, workT: p.workT, order: p.order?.kind ?? null, node: p.order?.node ? g.nodes.indexOf(p.order.node) : -1 };
    },
    /** Which nodes the world handed to the renderer over two animation frames. */
    drawnNodes() {
      return new Promise((res) => {
        const seen = [];
        const orig = g.nodeFrame;
        g.nodeFrame = (n) => { const r = orig.call(g, n); seen.push(g.nodes.indexOf(n)); return r; };
        requestAnimationFrame(() => requestAnimationFrame(() => { g.nodeFrame = orig; res(seen); }));
      });
    },
  };
  window.__probe.freezeMobs();
  g.ui.showCraft = false;
  g.debug.set('hp', 1e6);
  // Record every blow of a tool: where in the swing it landed.
  const rec = (window.__rec = { strikes: [] });
  const strike = g.strikeNode;
  if (strike) g.strikeNode = (node) => { rec.strikes.push({ left: g.player.workT / g.player.swingDur }); strike.call(g, node); };
});
/** How often a sample shows the swing back where it was instead of 0.1 s further along. */
const restarts = (samples) => samples.reduce((n, s, i) => n + (i > 0 && s.swingT > samples[i - 1].swingT - 0.05 ? 1 : 0), 0);

// ------------------------------------------------------------------ 1. the same rock, clicked again and again
await section('clicking the rock again and again', () => page.evaluate(() => { const g = window.__game; g.debug.give('pick', 1); return window.__probe.find('boulder'); }), async (rock) => {
  const samples = [];
  for (let i = 0; i < 5; i++) {
    await page.mouse.click(rock.x, rock.y);
    await ff(0.1);
    samples.push(await page.evaluate(() => window.__probe.sample()));
  }
  const mid = await page.evaluate(() => { const g = window.__game; return { strikes: window.__rec.strikes.length, left: window.__rec.strikes[0]?.left ?? null, rocks: g.countItem('rock') }; });
  const orderKept = samples.every((s) => s.order === 'node' && s.node === rock.idx);
  check(orderKept && restarts(samples) === 0,
    'clicking the rock five times in 0.5 s does not restart the swing',
    `order kept ${orderKept}, swing reset ${restarts(samples)}×, swingT ${samples.map((s) => s.swingT.toFixed(2)).join(' → ')}`);
  check(mid.strikes === 1 && mid.rocks === 1,
    'the first blow lands on schedule while the clicks keep coming',
    `${mid.strikes} blow(s) in 0.5 s, rock ${mid.rocks}`);
  check(mid.left !== null && mid.left > 0.25 && mid.left <= 0.40,
    'the blow lands on the frame the tool comes down, not at the end of the clip',
    `landed with ${((mid.left ?? 0) * 100).toFixed(0)} % of the swing left`);

  await page.mouse.click(rock.x, rock.y);
  await ff(1.3);
  const end = await page.evaluate((idx) => { const g = window.__game; return { strikes: window.__rec.strikes.length, rocks: g.countItem('rock'), gone: g.nodes[idx].gone, order: g.player.order }; }, rock.idx);
  check(end.strikes === 3 && end.rocks === 3 && end.gone && end.order === null,
    'one more click and the rock is mined out in three blows',
    `${end.strikes} blows, rock ${end.rocks}, node gone ${end.gone}`);
});

// Space does the same thing as a click (smart action), so mashing it must not restart the swing either.
await section('mashing Space while mining', () => page.evaluate(() => { window.__rec.strikes.length = 0; return window.__probe.find('boulder'); }), async (rock) => {
  const rocksBefore = await page.evaluate(() => window.__game.countItem('rock'));
  await page.mouse.click(rock.x, rock.y); // start on the rock, as a player would
  const samples = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Space');
    await ff(0.1);
    samples.push(await page.evaluate(() => window.__probe.sample()));
  }
  const space = await page.evaluate(() => ({ strikes: window.__rec.strikes.length, rocks: window.__game.countItem('rock') }));
  check(samples.every((s) => s.order === 'node' && s.node === rock.idx) && restarts(samples) === 0 && space.strikes === 1 && space.rocks === rocksBefore + 1,
    'mashing Space while mining the rock does not restart the swing either',
    `swing reset ${restarts(samples)}×, swingT ${samples.map((s) => s.swingT.toFixed(2)).join(' → ')}, ${space.strikes} blow(s) in 0.5 s, rock ${rocksBefore} → ${space.rocks}`);
});

// ------------------------------------------------------------------ 2. a cut plant is gone
await section('a cut plant stops being a target', () => page.evaluate(() => window.__probe.find('grass', true)), async (grass) => {
  const grassBefore = await page.evaluate(() => window.__game.countItem('grass'));
  await page.mouse.move(grass.x, grass.y);
  await page.waitForTimeout(120);
  const hoverBefore = await page.evaluate(() => window.__game.hover?.text ?? null);
  await page.mouse.click(grass.x, grass.y);
  await ff(0.5);
  const cut = await page.evaluate(([idx, x, y]) => {
    const g = window.__game;
    const n = g.nodes[idx];
    const hit = g.pickAt(x, y);
    return { empty: n.empty, grass: g.countItem('grass'), picked: hit ? (hit.node === n ? 'itself' : hit.kind) : null };
  }, [grass.idx, grass.x, grass.y]);
  check(cut.empty && cut.grass === grassBefore + 1 && cut.picked !== 'itself',
    'one click cuts the grass: it is in the bag and no longer a target',
    `grass ${grassBefore} → ${cut.grass}, node empty ${cut.empty}, pickAt → ${cut.picked}`);
  await page.mouse.move(grass.x + 3, grass.y + 3);
  await page.waitForTimeout(120);
  const hoverAfter = await page.evaluate(() => window.__game.hover?.text ?? null);
  await page.mouse.click(grass.x, grass.y);
  const second = await page.evaluate((idx) => { const g = window.__game; const o = g.player.order; return { order: o?.kind ?? null, node: o?.node ? g.nodes.indexOf(o.node) : -1 }; }, grass.idx);
  await ff(0.5);
  const grassAfter2 = await page.evaluate(() => window.__game.countItem('grass'));
  check(hoverBefore !== null && hoverAfter === null && second.node !== grass.idx && grassAfter2 === cut.grass,
    'the cut grass shows no hint and a second click there gives nothing',
    `hint ${JSON.stringify(hoverBefore)} → ${JSON.stringify(hoverAfter)}, second click → order ${second.order}, grass still ${grassAfter2}`);

  const drawn = await page.evaluate((idx) => window.__probe.drawnNodes().then((seen) => ({ seen, frame: window.__game.nodeFrame(window.__game.nodes[idx]) })), grass.idx);
  check(!drawn.seen.includes(grass.idx) && drawn.seen.length > 50, 'the cut grass is not handed to the renderer',
    `node ${grass.idx} (${drawn.frame}) among ${drawn.seen.length} nodes drawn in 2 frames: ${drawn.seen.includes(grass.idx)}`);

  // Not drawn, in pixels: step away so the survivor is out of the picture, then compare with the plant removed.
  await page.evaluate(() => { const g = window.__game; g.player.order = null; g.debug.teleport(g.player.x + 320, g.player.y); });
  await page.waitForTimeout(400);
  const clip = await page.evaluate((idx) => {
    const g = window.__game; const n = g.nodes[idx]; const f = g.spriteSize(g.nodeFrame(n)); const s = g.debug.screenOf(n.x, n.y, 0);
    return { x: Math.round(s.x - f.w / 2 - 6), y: Math.round(s.y - f.h - 6), width: f.w + 12, height: f.h + 12 };
  }, grass.idx);
  const shoot = async (mutate) => {
    await page.evaluate(([idx, m]) => { const n = window.__game.nodes[idx]; n.gone = m === 'gone'; n.empty = m !== 'grown'; }, [grass.idx, mutate]);
    await page.waitForTimeout(450);
    return page.screenshot({ clip });
  };
  const shotGone = await shoot('gone');
  const shotEmpty = await shoot('empty');
  const shotGrown = await shoot('grown');
  await page.evaluate((idx) => { const n = window.__game.nodes[idx]; n.gone = false; n.empty = true; }, grass.idx);
  check(shotEmpty.equals(shotGone) && !shotGrown.equals(shotGone),
    'the pixels where it stood match the bare ground, and differ once it is back',
    `empty vs bare ${shotEmpty.equals(shotGone)}, grown vs bare ${shotGrown.equals(shotGone)}`);
});

// The same rule for what keeps a sprite when it is harvested, and for plain scenery.
const others = await page.evaluate(() => {
  const g = window.__game;
  const out = {};
  for (const type of ['berry_bush', 'tree_a']) {
    for (const n of g.nodes.filter((x) => x.type === type && !x.gone)) {
      g.debug.teleport(n.x + n.r + 14, n.y);
      const f = g.spriteSize(g.nodeFrame(n));
      const s = g.debug.screenOf(n.x, n.y, f.h * 0.45);
      const first = g.pickAt(s.x, s.y);
      if (!first || first.node !== n) continue; // something stands in front of this one
      n.empty = true;
      const after = g.pickAt(s.x, s.y);
      out[type] = { hit: after ? (after.node === n ? 'itself' : after.kind) : null, sprite: g.nodeFrame(n) };
      n.empty = false;
      break;
    }
  }
  // Scenery was never a target; check that the flower's own box is what the click point is in.
  for (const n of g.nodes.filter((x) => x.type === 'flower' && !x.gone)) {
    g.debug.teleport(n.x + n.r + 14, n.y);
    const f = g.spriteSize(g.nodeFrame(n));
    const s = g.debug.screenOf(n.x, n.y, f.h * 0.45);
    const foot = g.debug.screenOf(n.x, n.y, 0);
    const inBox = s.x >= foot.x - f.w / 2 - 4 && s.x <= foot.x + f.w / 2 + 4 && s.y >= foot.y - f.h - 4 && s.y <= foot.y + 4;
    const after = g.pickAt(s.x, s.y);
    out.flower = { hit: after ? (after.node === n ? 'itself' : after.kind) : null, sprite: g.nodeFrame(n), inBox };
    break;
  }
  return out;
});
check(['berry_bush', 'tree_a', 'flower'].every((t) => others[t] && others[t].hit !== 'itself') && others.flower?.inBox,
  'a picked bush, a stump and a flower are not targets either',
  Object.entries(others).map(([t, v]) => `${t}: ${v?.hit} (${v?.sprite})`).join(', ') || 'none found');

// ------------------------------------------------------------------ 3. right-click a slot: the stack goes on the ground
const slotXY = (i) => page.evaluate((index) => { const s = window.__game.ui.slots[index]; return [s.x + 25, s.y + 25]; }, i);
await page.evaluate(() => { const g = window.__game; g.player.order = null; window.__probe.find('grass'); g.debug.give('grass', 6); });
const gi = await page.evaluate(() => window.__game.player.inv.findIndex((s) => s && s.itemId === 'grass'));
const grassStack = await page.evaluate((i) => window.__game.player.inv[i].count, gi);
await page.mouse.click(...(await slotXY(gi)), { button: 'right' });
const dropped = await page.evaluate((i) => {
  const g = window.__game; const p = g.player;
  const it = g.ground[g.ground.length - 1];
  return { slot: p.inv[i] ?? null, id: it?.id, n: it?.n, d: it ? Math.hypot(it.x - p.x, it.y - p.y) : null, ahead: it ? Math.sin(Math.atan2(it.y - p.y, it.x - p.x)) : null };
}, gi);
await ff(2);
const still = await page.evaluate(() => ({ ground: window.__game.ground.length, grass: window.__game.countItem('grass') }));
check(dropped.slot === null && dropped.id === 'grass' && dropped.n === grassStack && dropped.d > 26 && dropped.ahead >= -0.2 && still.ground === 1 && still.grass === 0,
  'right-click drops the whole stack beside the survivor, in view, and it stays there',
  `slot empty ${dropped.slot === null}, ${dropped.n} ${dropped.id} on the ground ${dropped.d?.toFixed(0)} px away, still there after 2 s (${still.ground} on the ground)`);

/** Stand on what was dropped, then walk away and come back: what is on the ground and in the bag at each point. */
const walkBack = async () => {
  if (!(await page.evaluate(() => window.__game.ground.length))) return null;
  const grassNow = () => page.evaluate(() => ({ ground: window.__game.ground.length, grass: window.__game.countItem('grass') }));
  await page.evaluate(() => { const g = window.__game; const it = g.ground[0]; g.debug.teleport(it.x, it.y); });
  await ff(1.5);
  const onTop = await grassNow();
  await page.evaluate(() => { const g = window.__game; const it = g.ground[0]; g.debug.teleport(it.x + 60, it.y); });
  await ff(0.2);
  const away = await page.evaluate(() => window.__game.ground.length);
  await page.evaluate(() => { const g = window.__game; const it = g.ground[0]; g.debug.teleport(it.x, it.y); });
  await ff(0.2);
  return { onTop, away, back: await grassNow() };
};
const w = await walkBack();
check(!!w && w.onTop.ground === 1 && w.onTop.grass === 0 && w.away === 1 && w.back.ground === 0 && w.back.grass === grassStack,
  'standing on the dropped stack does not pick it up; walking away and back does',
  w ? `standing on it: ${w.onTop.ground} on the ground; away: ${w.away}; back: ${w.back.ground} on the ground, grass ${w.back.grass}` : 'nothing was dropped');

// A dropped tool is the same tool: it keeps its wear, and the hand is empty while it is on the ground.
const pi = await page.evaluate(() => {
  const g = window.__game; const p = g.player;
  if (!p.inv.some((s) => s && s.itemId === 'pick')) g.debug.give('pick', 1);
  const i = p.inv.findIndex((s) => s && s.itemId === 'pick');
  p.inv[i].durability01 = 0.4; p.hand = i;
  return i;
});
await page.mouse.click(...(await slotXY(pi)), { button: 'right' });
const tool = await page.evaluate(() => { const g = window.__game; const p = g.player; const it = g.ground[g.ground.length - 1]; return { hand: p.hand, slot: p.inv.find((s) => s && s.itemId === 'pick') ?? null, id: it?.id, dur: it?.dur01 }; });
await walkBack();
const toolBack = await page.evaluate(() => { const s = window.__game.player.inv.find((x) => x && x.itemId === 'pick'); return s ? s.durability01 : null; });
check(tool.hand === -1 && tool.slot === null && tool.id === 'pick' && tool.dur === 0.4 && Math.abs(toolBack - 0.4) < 1e-6,
  'a dropped tool keeps its wear when it is picked up again',
  `hand ${tool.hand}, on the ground ${tool.id} at ${tool.dur}, back in the bag at ${toolBack}`);

// Right-click on an empty slot does nothing; right-click on the world still cancels placing.
const empty = await page.evaluate(() => window.__game.player.inv.findIndex((s) => !s));
await page.mouse.click(...(await slotXY(empty)), { button: 'right' });
await page.evaluate(() => { window.__game.placing = 'campfire'; });
await page.mouse.click(640, 300, { button: 'right' });
const misc = await page.evaluate(() => ({ ground: window.__game.ground.length, placing: window.__game.placing }));
check(misc.ground === 0 && misc.placing === null, 'an empty slot ignores right-click; right-click on the world still cancels', `ground ${misc.ground}, placing ${misc.placing}`);

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? '\nall checks passed, no page errors' : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
