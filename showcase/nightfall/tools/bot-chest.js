// The showcase for the chest, recorded offline by tools/headless.mjs (`--scenario chest`): making a chest starts
// placing it (nothing goes into the pack); a click on the ground sets it down and a click on it opens it; a thing is
// put in; an axe held on it takes it down (the thing goes back to the pack, the chest is in hand) and it is set down
// again; then one of the dead smashes it and what it held falls on the ground.
// Like the other bots it is a showcase, not a fair run: the materials are given, the place is cleared, and no wave
// comes. The pointer is the game's own (onPointerMove / onPointerDown / onPointerUp), and an arrow is drawn where it
// is, since a headless run has no cursor of its own.
const ARROW = [[0, 0], [0, 17], [4.2, 13.2], [7.4, 20], [10.4, 18.6], [7.4, 12], [13, 12]]; // tip first, as the pad's

export function installChest(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[chest] ${(frame / fps).toFixed(1)}s ${msg}`);
  const p = g.player;
  const pt = {};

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
  const point = () => g.onPointerMove({ x: px * g.dpr, y: py * g.dpr, event: { pointerType: 'mouse' } });
  const down = () => g.onPointerDown({ x: px * g.dpr, y: py * g.dpr, button: 0, event: { pointerType: 'mouse' } });
  const slotOf = (id) => p.inv.findIndex((s) => s && s.itemId === id);
  const chests = () => g.structures.filter((s) => s.id === 'chest' && !s.dead);
  /** The free tile nearest the survivor that is not one of the tiles kept for this clip, and where it is on screen. */
  const tile = (skip = []) => {
    const tx0 = Math.floor(p.x / 40);
    const ty0 = Math.floor(p.y / 40);
    let best = null;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      if (skip.includes(`${tx0 + dx},${ty0 + dy}`) || g.whyNot('chest', tx0 + dx, ty0 + dy)) continue;
      const d = Math.hypot(dx, dy);
      if (!best || d < best.d) best = { d, x: (tx0 + dx + 0.5) * 40, y: (ty0 + dy + 0.5) * 40 };
    }
    if (!best) return null;
    g.cam25.worldToScreen(best.x, best.y, 0, pt);
    return { ...best, sx: pt.x, sy: pt.y };
  };
  const at = (s) => { g.cam25.worldToScreen(s.x, s.y, 0, pt); return [pt.x, pt.y]; };

  let move = null;
  const go = (x, y, secs = 0.5) => { move = { x0: px, y0: py, x1: x, y1: y, t0: frame / fps, secs }; };
  const used = [];
  const HOLD_MS = 450; // PIECES.hold, the hold that takes a building piece down
  let realTimeout = null;
  let held = null;
  let opened = false;
  let taken = false;
  let again = false;
  let smashed = false;

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.1)) {
      g.nightSpawned = 999; // daylight throughout: no wave
      g.hurtPlayer = () => {}; // the one of the dead in this clip is after the chest
      for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 300) g.removeNode(n);
      for (let i = g.zworld.count - 1; i >= 0; i--) if (g.zstat.mode[i] < 4) g.killMob(i, true);
      g.debug.give('log', 3);
      g.debug.give('twigs', 2);
      g.debug.give('rock', 2);
      g.debug.give('axe', 1);
      mark('three logs, two twigs, two rocks and an axe in the pack');
    }
    if (once('craft', t, 1.0)) {
      g.debug.craft('chest');
      const s = tile();
      used.push(`${Math.floor(s.x / 40)},${Math.floor(s.y / 40)}`);
      go(s.sx, s.sy, 0.9);
      mark(`made a chest: placing it (${g.placing}), nothing in the pack (${g.countItem('chest')} chest items)`);
    }
    if (once('place', t, 2.4)) { down(); mark(`a click on the ground: ${chests().length} chest standing`); }
    if (once('open', t, 3.2)) { const [x, y] = at(chests()[0]); go(x, y - 6, 0.5); }
    if (once('openClick', t, 3.9)) { down(); g.onPointerUp(); mark('a click on the chest: it opens'); }
    if (g.openChest && !opened) {
      opened = true;
      g.chestPut(slotOf('rock'), 2);
      mark(`open; the rocks go in (${g.countItem('rock')} left in the pack)`);
    }
    // A click on the open chest closes it (while it is open, a click on a pack slot puts that thing into the chest).
    if (once('close', t, 4.8)) { down(); g.onPointerUp(); mark('a click on the open chest closes it'); }
    if (once('axe', t, 5.6)) {
      const i = slotOf('axe');
      if (p.hand !== i) g.useSlot(i); // (a click on a slot in hand puts it away again)
      mark(`the axe in hand (slot ${i})`);
    }
    if (once('take', t, 6.4)) { const [x, y] = at(chests()[0]); go(x, y - 6, 0.4); }
    if (once('takeDown', t, 7.0)) {
      // The hold that takes a piece down is a real-time timer in the game, and a clip's clock is its frames. The bot
      // keeps that one timer back and lets it go at a fixed moment, so that every run shows the same frames.
      realTimeout = globalThis.setTimeout;
      globalThis.setTimeout = (fn, ms, ...rest) => {
        if (ms === HOLD_MS && !held) { held = fn; return 0; }
        return realTimeout(fn, ms, ...rest);
      };
      down();
      mark('the pointer is held on the chest');
    }
    if (held && t >= 7.5) {
      const fn = held;
      held = null;
      globalThis.setTimeout = realTimeout;
      fn();
    }
    if (once('takeUp', t, 8.2)) { g.onPointerUp(); mark('the pointer comes up after the hold'); }
    if (g.placing === 'chest' && opened && !taken) {
      taken = true;
      mark(`taken down: ${chests().length} standing, rocks back in the pack (${g.countItem('rock')}), the chest is in hand`);
      const s = tile(used);
      used.push(`${Math.floor(s.x / 40)},${Math.floor(s.y / 40)}`);
      go(s.sx, s.sy, 0.8);
    }
    if (once('again', t, 10.4)) { down(); again = true; mark(`set down again: ${chests().length} standing`); }
    if (once('zed', t, 10.9)) {
      const c = chests()[0];
      if (!c) throw new Error('the chest set down again is not standing');
      g.openChest = c; // the rocks go back in, so that there is something to spill
      g.chestPut(slotOf('rock'), 2);
      g.closeChest();
      c.hp = 5; // it breaks at the first blow, so that it happens within the clip
      // On the far side of the chest from the survivor: the dead break what stands between them and him.
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      g.debug.spawnMob('zombie', c.x + (dx / d) * 55, c.y + (dy / d) * 55);
      mark('one of the dead comes to the chest');
    }
    if (!smashed && again && chests().length === 0) {
      smashed = true;
      mark(`smashed: rocks on the ground ${g.ground.filter((i) => !i.gone && i.id === 'rock').reduce((n, i) => n + i.n, 0)}`);
    }
    if (once('end', t, 15.6)) {
      mark('done');
      if (!opened || !taken || !smashed) throw new Error(`the chest's story did not run through (opened ${opened}, taken down ${taken}, smashed ${smashed})`);
    }

    if (move) {
      const u = Math.min(1, (t - move.t0) / move.secs);
      const e = u * u * (3 - 2 * u);
      px = move.x0 + (move.x1 - move.x0) * e;
      py = move.y0 + (move.y1 - move.y0) * e;
      point();
      if (u >= 1) move = null;
    }
    draw();
    advance();
  };
}
