// Probe: everything the game draws can be clicked. For every structure type (burning and burnt-out fires
// included), every kind of world node, every item icon and every creature, the frame it is drawn with exists and
// a click on the middle of the sprite lands on it. Found on 2026-12-04: a burning campfire had no click box, so
// it could not be clicked to cook or to feed it.
// Usage: node tools/dbg/pick-check.mjs   (after node build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
await page.goto(pathToFileURL(path.resolve('dist/nightfall.html')).href + '?autostart=1&lang=en');
await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
await page.waitForTimeout(400);

const r = await page.evaluate(() => {
  const g = window.__game;
  const p = g.player;
  const out = { structs: [], nodes: [], items: [], mobs: [], fires: [] };
  const emptySpot = (from = 1) => {
    const ptx = Math.floor(p.x / 40);
    const pty = Math.floor(p.y / 40);
    for (let rad = from; rad <= 6; rad++) {
      for (let oy = -rad; oy <= rad; oy++) {
        for (let ox = -rad; ox <= rad; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== rad) continue;
          if (!g.whyNot('wall', ptx + ox, pty + oy) && !g.pickAt(g.debug.screenOf((ptx + ox + 0.5) * 40, (pty + oy + 0.5) * 40, 0).x, g.debug.screenOf((ptx + ox + 0.5) * 40, (pty + oy + 0.5) * 40, 0).y)) return [ptx + ox, pty + oy];
        }
      }
    }
    return null;
  };
  const centre = (s) => {
    const f = g.spriteSize(g.pickFrame(s));
    if (!f) return null;
    const pt = g.debug.screenOf(s.x, s.y, f.h * 0.45);
    return { x: pt.x, y: pt.y, frame: g.pickFrame(s) };
  };
  // Structures: build one of each on a free tile next to the survivor, click its middle, take it away again.
  for (const id of Object.keys(g.debug.structs)) {
    const spot = emptySpot();
    if (!spot) { out.structs.push({ id, error: 'no free tile' }); continue; }
    const s = g.makeStructure(id, spot[0], spot[1]);
    g.structures.push(s);
    g.world.rebuildBlocked(g.structures);
    g.syncNav(); // the maps that know which tile a structure stands on
    const c = centre(s);
    const hit = c ? g.pickAt(c.x, c.y) : null;
    // A floor or a path lies flat: it is not picked like a building (a click on it walks there), but the hint line finds it.
    const foot = g.debug.screenOf(s.x, s.y, 0);
    out.structs.push({ id, frame: c?.frame ?? g.pickFrame(s), picked: !!hit && hit.s === s, fuel: s.fuel, flat: !!s.def.floor, under: g.floorAt(foot.x, foot.y)?.s === s });
    if (s.def.fire) { // the same fire, burnt out
      s.fuel = 0;
      const c2 = centre(s);
      const hit2 = c2 ? g.pickAt(c2.x, c2.y) : null;
      out.fires.push({ id, frame: c2?.frame ?? g.pickFrame(s), picked: !!hit2 && hit2.s === s });
    }
    s.dead = true;
    g.structures.splice(g.structures.indexOf(s), 1);
    g.world.rebuildBlocked(g.structures);
    g.syncNav();
  }
  // World nodes: the nearest few of each kind, when nothing stands in front of them.
  for (const type of Object.keys(g.debug.nodeTypes)) {
    const list = g.nodes.filter((n) => n.type === type && !n.gone).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 6);
    if (!list.length) { out.nodes.push({ type, error: 'none on this map' }); continue; }
    let ok = 0;
    let tried = 0;
    let frame = null;
    for (const n of list) {
      g.debug.teleport(n.x + n.r + 14, n.y);
      const f = g.spriteSize(g.nodeFrame(n));
      if (!f) continue;
      frame = g.nodeFrame(n);
      const pt = g.debug.screenOf(n.x, n.y, f.h * 0.45);
      const hit = g.pickAt(pt.x, pt.y);
      if (hit && hit.node !== n) continue; // something is in front of this one
      tried++;
      if (hit && hit.node === n) ok++;
    }
    out.nodes.push({ type, frame, tried, ok, decor: !!g.debug.nodeTypes[type].decor });
  }
  for (const [id, d] of Object.entries(g.debug.items ?? {})) out.items.push({ id, icon: d.icon, exists: !!g.spriteSize(d.icon) });
  // Creatures: a click on the middle of each one lands on it, unless something nearer to the camera covers it.
  const mobs = g.debug.mobs();
  for (let i = 0; i < g.zworld.count; i++) {
    const m = mobs[i];
    const f = g.spriteSize(`chars/${g.actorOf(g.debug.kinds().find((k) => k.sprite === m.sprite), g.zstat.mode[i])}/walk/d0/f0`); // a companion's look, or the stand-in
    const sc = g.debug.charScale * (m.scale ?? 1);
    const foot = g.cam25.worldToScreen(g.zpos.x[i], g.zpos.y[i], 0);
    const cx = foot.x;
    const cy = foot.y - (f.h * sc) / 2;
    const hit = g.pickAt(cx, cy);
    let hidden = null;
    if (hit && hit.kind === 'mob' && hit.entity !== g.zworld.entityAt(i)) hidden = `a ${g.debug.mobs()[g.zworld.slotOf(hit.entity)].name}`; // another creature in front
    else if (hit && hit.kind !== 'mob') {
      const hx = hit.kind === 'node' ? hit.node.x : hit.kind === 'struct' ? hit.s.x : null;
      const hy = hit.kind === 'node' ? hit.node.y : hit.kind === 'struct' ? hit.s.y : null;
      const hp = hx === null ? null : g.cam25.worldToScreen(hx, hy, 0);
      if (hp && hp.depth > foot.depth) hidden = hit.kind === 'node' ? hit.node.type : hit.s.id;
    }
    out.mobs.push({ name: m.name, x: g.zpos.x[i], y: g.zpos.y[i], picked: !!hit && hit.kind === 'mob' && hit.entity === g.zworld.entityAt(i), hidden, hit: hit ? (hit.kind === 'mob' ? `mob ${g.debug.mobs()[g.zworld.slotOf(hit.entity)].name}` : hit.kind) : 'nothing' });
  }
  return out;
});
const items = await page.evaluate(() => Object.entries(window.__game.debug.items ?? {}).map(([id, d]) => ({ id, icon: d.icon, exists: !!window.__game.spriteSize(d.icon) })));
await browser.close();

const badStructs = r.structs.filter((s) => !s.flat && !s.picked);
const badFlat = r.structs.filter((s) => s.flat && (s.picked || !s.under));
const badFires = r.fires.filter((s) => !s.picked);
const badNodes = r.nodes.filter((n) => !n.decor && n.tried > 0 && n.ok < n.tried);
const clickableDecor = r.nodes.filter((n) => n.decor && n.ok > 0);
const noNodes = r.nodes.filter((n) => n.error);
const badItems = items.filter((i) => !i.exists);
const lines = [
  [badStructs.length === 0 && r.structs.length >= 12, 'every structure answers a click on its middle', `${r.structs.length - badStructs.length}/${r.structs.length}${badStructs.length ? ` — not clickable: ${badStructs.map((s) => `${s.id} (${s.frame})`).join(', ')}` : ''}`],
  [badFlat.length === 0 && r.structs.some((s) => s.flat), 'a floor or a path is not clicked like a building, and the hint line finds it', `${r.structs.filter((s) => s.flat && !s.picked && s.under).length}/${r.structs.filter((s) => s.flat).length} flat pieces: not picked, found under the pointer${badFlat.length ? ` — wrong: ${badFlat.map((s) => s.id).join(', ')}` : ''}`],
  [badFires.length === 0 && r.fires.length === 2, 'a burnt-out fire answers a click too', `${r.fires.length - badFires.length}/${r.fires.length}${badFires.length ? ` — not clickable: ${badFires.map((s) => `${s.id} (${s.frame})`).join(', ')}` : ''}`],
  [badNodes.length === 0, 'every kind of harvestable node answers a click on its middle', `${r.nodes.filter((n) => !n.decor).reduce((a, n) => a + (n.ok ?? 0), 0)}/${r.nodes.filter((n) => !n.decor).reduce((a, n) => a + (n.tried ?? 0), 0)} nodes over ${r.nodes.filter((n) => !n.decor && !n.error).length} kinds${badNodes.length ? ` — not clickable: ${badNodes.map((n) => `${n.type} (${n.frame}) ${n.ok}/${n.tried}`).join(', ')}` : ''}`],
  [clickableDecor.length === 0, 'scenery (flowers, reeds) is drawn but is not a target', clickableDecor.length ? `clickable by mistake: ${clickableDecor.map((n) => n.type).join(', ')}` : `${r.nodes.filter((n) => n.decor && n.tried > 0).map((n) => `${n.type} 0/${n.tried}`).join(', ')}`],
  [r.mobs.length > 0 && r.mobs.every((m) => m.picked || m.hidden), 'every creature answers a click on its middle, unless something stands in front of it', `${r.mobs.filter((m) => m.picked).length} picked, ${r.mobs.filter((m) => m.hidden).length} behind something (${r.mobs.filter((m) => m.hidden).map((m) => `${m.name} behind ${m.hidden}`).join('; ') || 'none'}), ${r.mobs.filter((m) => !m.picked && !m.hidden).length} missed (${r.mobs.filter((m) => !m.picked && !m.hidden).map((m) => `${m.name} @${Math.round(m.x)},${Math.round(m.y)}: ${m.hit}`).join('; ') || 'none'})`],
  [badItems.length === 0 && items.length > 0, 'every item has its icon', `${items.length - badItems.length}/${items.length}${badItems.length ? ` — missing: ${badItems.map((i) => `${i.id} (${i.icon})`).join(', ')}` : ''}`],
];
let ok = true;
for (const [good, name, detail] of lines) { ok = ok && good; console.log(`${good ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); }
if (problems.length) console.log('page errors:', problems.join(' | '));
console.log(ok && !problems.length ? '\nall checks passed, no page errors' : '\nsome checks failed');
process.exitCode = ok && !problems.length ? 0 : 1;
