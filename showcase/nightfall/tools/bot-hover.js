// The showcase for the hover highlight, recorded offline by tools/headless.mjs (`--scenario hover`): the pointer goes
// over the buttons of the main menu and each one lights up as it comes to it; a click on Settings opens that page,
// whose rows light up one by one; Back, then New game, and in the run a pack slot and a crafting row are ringed while
// the ground under the pointer is not.
// Like the other bots it is a showcase, not a fair run: no wave comes. The pointer is the game's own
// (onPointerMove / onPointerDown), and an arrow is drawn where it is, since a headless run has no cursor of its own.
const ARROW = [[0, 0], [0, 17], [4.2, 13.2], [7.4, 20], [10.4, 18.6], [7.4, 12], [13, 12]]; // tip first, as the pad's

export function installHover(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[hover] ${(frame / fps).toFixed(1)}s ${msg}`);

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
  const click = () => g.onPointerDown({ x: px * g.dpr, y: py * g.dpr, button: 0, event: { pointerType: 'mouse' } });
  const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];

  // A move in progress: the pointer travels a little every frame.
  let move = null;
  const go = (x, y, secs = 0.5) => { move = { x0: px, y0: py, x1: x, y1: y, t0: frame / fps, secs }; };
  const button = (i) => (g.modal?.buttons ?? [])[i];
  const toButton = (i, secs) => { const b = button(i); if (b) { const [x, y] = mid(b); go(x, y, secs); } return !!b; };

  const plan = [
    [1.0, 'menu0', () => { toButton(0, 0.5); mark('the main menu: the pointer comes to Continue'); }],
    [2.0, 'menu1', () => { toButton(1, 0.5); mark('New game'); }],
    [3.0, 'menu4', () => { toButton(4, 0.5); mark('Settings'); }],
    [3.9, 'open', () => { click(); mark('a click on the lit button opens Settings'); }],
    [5.0, 'rows', () => { mark('the rows light up one by one'); }],
    [8.2, 'back', () => { toButton(0, 0.4); }],
    [8.8, 'backClick', () => { click(); mark('Back'); }],
    [9.6, 'new', () => { toButton(1, 0.5); }],
    [10.3, 'newClick', () => { click(); mark('New game'); }],
    [11.6, 'slot', () => { const s = g.ui.slots[0]; go(s.x + 25, s.y + 25, 0.6); mark('in the run: a pack slot'); }],
    [12.8, 'row', () => { const r = g.ui.regions.find((q) => q.onClick && q.x > 8 && q.x < 300 && q.w > 200 && q.h < 60); if (r) go(r.x + r.w / 2, r.y + r.h / 2, 0.6); mark('a crafting row'); }],
    [14.0, 'ground', () => { go(640, 300, 0.6); mark('the ground: nothing'); }],
    [15.2, 'end', () => { mark('done'); if (!litCount) throw new Error('nothing was lit in the whole clip'); }],
  ];
  let rowAt = 5.3;
  let litCount = 0;
  let was = null;

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.1)) {
      g.nightSpawned = 999; // daylight throughout: no wave
      g.hurtPlayer = () => {};
      mark(`the title is up: ${g.modal?.kind}`);
    }
    for (const [when, name, fn] of plan) if (once(name, t, when)) fn();
    // Down the settings page: each row in turn, a third of a second apart.
    if (t >= 5.3 && t < 8.0 && g.modal?.kind === 'settings' && frame % Math.round(fps / 3) === 0) {
      const n = g.modal.buttons.length;
      const i = Math.min(n - 1, Math.floor((t - 5.3) * 3));
      const b = g.modal.buttons[i];
      const [x, y] = mid(b);
      px = x;
      py = y;
      move = null;
      rowAt = i;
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
    const lit = g.ui.lit;
    const key = lit ? `${Math.round(lit.x)},${Math.round(lit.y)},${lit.w},${lit.h}` : null;
    if (key !== was) {
      was = key;
      if (lit) litCount++;
      if (t > 0.5) mark(lit ? `lit: ${lit.w}×${lit.h} at ${Math.round(lit.x)},${Math.round(lit.y)}${g.modal?.kind === 'settings' ? ` (row ${rowAt})` : ''}` : 'lit: nothing');
    }
    advance();
  };
}
