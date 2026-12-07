// The showcase for the hover tooltips, recorded offline by tools/headless.mjs (`--scenario tooltip`): the pointer comes
// to rest on a thing and a tooltip beside it says what it is after a short dwell; it leaves and the tooltip is gone at
// once; it sweeps across three things and nothing is said on the way; a tree and a campfire are said; a pack slot's
// tooltip sits against the slot; and at the right edge the tooltip flips to the other side of the pointer.
// Like the other bots it is a showcase, not a fair run: the place is cleared through the debug API, the things are put
// there, and no wave comes. The pointer is the game's own (onPointerMove), and an arrow is drawn where it is, since a
// headless run has no cursor of its own.
const ARROW = [[0, 0], [0, 17], [4.2, 13.2], [7.4, 20], [10.4, 18.6], [7.4, 12], [13, 12]]; // tip first, as the pad's

export function installTooltip(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[tooltip] ${(frame / fps).toFixed(1)}s ${msg}`);
  const p = g.player;
  const pt = {};
  const point = (x, y) => g.onPointerMove({ x: x * g.dpr, y: y * g.dpr, event: { pointerType: 'mouse' } });
  const screen = (x, y, z = 0) => { g.cam25.worldToScreen(x, y, z, pt); return [pt.x, pt.y]; };
  const ground = (sx, sy) => { const w = g.cam25.screenToGround(sx, sy, 0, pt); return [w.x, w.y]; };

  // The arrow that shows where the pointer is.
  const arrow = g.add.graphics().setDepth(1300);
  g.hudRoot.add(arrow);
  arrow.setZIndex(2);
  let px = 640;
  let py = 150;
  const draw = () => {
    arrow.clear();
    const pts = ARROW.map(([ax, ay]) => ({ x: px + ax, y: py + ay }));
    arrow.fillStyle(0x000000, 0.35).fillPoints(pts.map((q) => ({ x: q.x + 2, y: q.y + 3 })), true);
    arrow.fillStyle(0xffffff, 1).fillPoints(pts, true);
    arrow.lineStyle(2.5, 0x2a1c12, 1).strokePoints(pts, true);
  };

  // A move in progress: the pointer travels a little every frame, so a thing passed on the way is never said.
  let move = null;
  const go = (x, y, secs = 0.5) => { move = { x0: px, y0: py, x1: x, y1: y, t0: frame / fps, secs }; };

  const drops = [];
  let tree = null;
  let fire = null;
  let slot = -1;
  const dropAt = (i) => () => { const [x, y] = screen(drops[i].x, drops[i].y, 5); go(x, y, 0.45); };
  const sweep = (i) => { const [x, y] = screen(drops[i].x, drops[i].y, 5); go(x, y, 0.12); }; // too quick to rest anywhere
  const place = (id, n, sx, sy) => { const [x, y] = ground(sx, sy); const it = { id, n, x, y, bob: 0, gone: false }; g.ground.push(it); drops.push(it); return it; };
  let was = false;
  let shownCount = 0;

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.1)) {
      g.nightSpawned = 999; // daylight throughout: no wave
      // One tree stays, the nearest that can be chopped; everything else round him goes.
      let best = Infinity;
      for (const n of g.nodes) {
        const d = Math.hypot(n.x - p.x, n.y - p.y);
        if (n.def.tool === 'axe' && !n.gone && d > 90 && d < best) { best = d; tree = n; }
      }
      for (const n of g.nodes) if (n !== tree && Math.hypot(n.x - p.x, n.y - p.y) < 340) g.removeNode(n);
      for (let i = g.zworld.count - 1; i >= 0; i--) if (g.zstat.mode[i] < 4) g.killMob(i, true);
      g.debug.give('axe', 1);
      g.debug.give('berries', 2);
      g.debug.give('log', 5);
      g.debug.give('flint', 3);
      g.useSlot(p.inv.findIndex((s) => s && s.itemId === 'axe'));
      place('berries', 2, 430, 300);
      place('flint', 1, 505, 335);
      place('log', 3, 580, 300);
      place('flint', 1, 1236, 430); // at the right edge: its tooltip has to flip
      mark(`a tree at ${tree ? `${Math.round(tree.x)},${Math.round(tree.y)}` : 'none kept'}; three things on the ground and one at the right edge`);
    }
    if (once('rest', t, 1.0)) { dropAt(0)(); mark('the pointer comes to rest on the berries'); }
    if (once('sweep', t, 3.4)) { sweep(1); mark('sweeping across the three things: nothing is said on the way'); }
    if (once('sweep2', t, 3.55)) sweep(2);
    if (once('sweep3', t, 3.7)) sweep(0);
    if (once('tree', t, 5.0)) {
      if (tree) { const [x, y] = screen(tree.x, tree.y); go(x, y - 40, 0.6); }
      mark('the tree');
    }
    if (once('fire', t, 7.4)) {
      const [fx, fy] = [(Math.floor(p.x / 40) + 2.5) * 40, (Math.floor(p.y / 40) + 1.5) * 40];
      fire = g.debug.build('campfire', fx, fy);
      if (fire) { const [x, y] = screen(fx, fy); go(x, y - 10, 0.6); }
      mark(`the campfire: ${fire ? 'built' : 'not built'}`);
    }
    if (once('slot', t, 9.8)) {
      slot = p.inv.findIndex((s) => s && s.itemId === 'log');
      const s = g.ui.slots[slot];
      go(s.x + 25, s.y + 25, 0.6);
      mark('the logs in the pack: the tooltip sits against the slot');
    }
    if (once('edge', t, 12.4)) { dropAt(3)(); mark('the right edge: the tooltip flips to the other side'); }
    if (once('away', t, 14.8)) { go(640, 190, 0.5); mark('the pointer leaves: the tooltip is gone'); }
    if (once('end', t, 16.5)) {
      mark('done');
      if (!shownCount) throw new Error('no tooltip was shown in the whole clip');
    }

    if (move) {
      const u = Math.min(1, (t - move.t0) / move.secs);
      const e = u * u * (3 - 2 * u);
      px = move.x0 + (move.x1 - move.x0) * e;
      py = move.y0 + (move.y1 - move.y0) * e;
      point(px, py);
      if (u >= 1) move = null;
    }
    draw();
    const now = g.tooltips.isVisible;
    if (now !== was) {
      was = now;
      if (now) shownCount++;
      mark(now ? `tooltip: ${g.tooltips.currentAlt}` : 'tooltip: gone');
    }
    advance();
  };
}
