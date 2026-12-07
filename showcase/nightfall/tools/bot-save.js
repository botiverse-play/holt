// The showcase for the save file, recorded offline by tools/headless.mjs (`--scenario save`): the settings page with
// its two new rows, and a save exported from it.
// Like the other bots it is a showcase, not a fair run: he is given a few things and a finished level, and no wave
// comes. A headless run has no page, so there is no panel to copy the save from and no file to choose: the clip shows
// the rows and the line that says the save was made.
import { openModal } from '../src/ui.js';

const ARROW = [[0, 0], [0, 17], [4.2, 13.2], [7.4, 20], [10.4, 18.6], [7.4, 12], [13, 12]]; // tip first, as the pad's

export function installSave(g, fps, advance) {
  let frame = 0;
  const done = {};
  const once = (name, t, when) => {
    if (t < when || done[name]) return false;
    done[name] = true;
    return true;
  };
  const mark = (msg) => console.log(`[save] ${(frame / fps).toFixed(1)}s ${msg}`);
  const p = g.player;
  const point = (x, y) => g.onPointerMove({ x: x * g.dpr, y: y * g.dpr, event: { pointerType: 'mouse' } });
  const click = (x, y) => {
    point(x, y);
    g.onPointerDown({ x: x * g.dpr, y: y * g.dpr, button: 0, event: { pointerType: 'mouse' } });
    g.onPointerUp();
  };
  /** The middle of a button of the dialog that is open: 0 is Back, then the rows of the settings page. */
  const button = (i) => { const b = g.modal.buttons[i]; return [b.x + b.w / 2, b.y + b.h / 2]; };

  // The arrow that shows where the pointer is.
  const arrow = g.add.graphics().setDepth(1300);
  g.hudRoot.add(arrow);
  arrow.setZIndex(2);
  let px = 640;
  let py = 200;
  const draw = () => {
    arrow.clear();
    const pts = ARROW.map(([ax, ay]) => ({ x: px + ax, y: py + ay }));
    arrow.fillStyle(0x000000, 0.35).fillPoints(pts.map((q) => ({ x: q.x + 2, y: q.y + 3 })), true);
    arrow.fillStyle(0xffffff, 1).fillPoints(pts, true);
    arrow.lineStyle(2.5, 0x2a1c12, 1).strokePoints(pts, true);
  };
  let move = null;
  const go = (x, y, secs = 0.5) => { move = { x0: px, y0: py, x1: x, y1: y, t0: frame / fps, secs }; };

  return () => {
    const t = frame++ / fps;
    if (once('setup', t, 0.1)) {
      g.ui.showCraft = false;
      g.nightSpawned = 999; // daylight throughout: no wave
      for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 300) g.removeNode(n);
      for (let i = g.zworld.count - 1; i >= 0; i--) if (g.zstat.mode[i] < 4) g.killMob(i, true);
      g.debug.give('axe', 1);
      g.debug.give('log', 6);
      g.debug.give('berries', 4);
      g.levelDone('isle');
      mark('a few things in the pack, one level finished');
    }
    if (once('pause', t, 1.2)) { g.pause(); mark('paused'); }
    if (once('settings', t, 2.0)) { openModal(g, 'settings', 'pause'); mark(`the settings page: ${g.modal.buttons.length - 1} rows, the last two are export and import`); }
    if (once('toExport', t, 3.0)) go(...button(9), 0.6);
    if (once('export', t, 4.4)) { click(...button(9)); mark(`export: ${g.lastToast}`); }
    if (once('toImport', t, 6.4)) go(...button(10), 0.5);
    if (once('end', t, 8.0)) mark('done');

    if (move) {
      const u = Math.min(1, (t - move.t0) / move.secs);
      const e = u * u * (3 - 2 * u);
      px = move.x0 + (move.x1 - move.x0) * e;
      py = move.y0 + (move.y1 - move.y0) * e;
      point(px, py);
      if (u >= 1) move = null;
    }
    draw();
    advance();
  };
}
