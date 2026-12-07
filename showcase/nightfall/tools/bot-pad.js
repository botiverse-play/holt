// The showcase for the gamepad, recorded offline by tools/headless.mjs (`--scenario pad --query '?lang=en'`):
// the title screen answered with A and the D-pad, the tool in hand changed with RB and LB, a tree felled with A,
// a campfire crafted by aiming the pointer with the right stick and pressing RT, berries eaten and half a stack of
// logs put down with LT (X held), Y closing and opening the crafting panel, Start for the pause dialog, its settings
// page reached with the D-pad, and the left stick walking again.
// Like the other bots it is a showcase, not a fair run: the pad is a stand-in for a real one (it is handed out by
// `navigator.getGamepads`, as a browser hands out a real one), the survivor starts beside a tree with a few things in
// the pack, and the pad's own state is drawn in the corner so that the clip shows what is being pressed.
import { FONT } from '../src/config.js';
import { RECIPE_CATS } from '../src/data.js';
import { dist } from '../src/util.js';

const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const LIT = 0xffe066;
const DIM = 0x57493d;

/** A pad the browser's own list hands out. */
function fakePad() {
  const pad = {
    connected: true, mapping: 'standard', id: 'Showcase pad', index: 0, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  };
  if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  Object.defineProperty(globalThis.navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  return pad;
}

/** The pad in the corner: what is held lights up. Returns the function that redraws it for the pad's state. */
function overlay(g, pad) {
  const o = g.add.graphics().setDepth(1300);
  g.hudRoot.add(o);
  o.setZIndex(2); // over the dialogs, which are added to the same container later
  const text = (x, y, s, size = 10) => {
    const t = g.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color: '#fff6dc', stroke: '#2a1c12', strokeThickness: 2, resolution: g.dpr });
    t.setOrigin(0.5, 0.5).setDepth(1301);
    g.hudRoot.add(t);
    t.setZIndex(3);
  };
  text(1136, 349, 'GAMEPAD', 11);
  for (const [x, s] of [[1038, 'LT'], [1088, 'LB'], [1184, 'RB'], [1234, 'RT']]) text(x, 374, s);
  for (const [x, y, s] of [[1206, 544, 'A'], [1230, 520, 'B'], [1182, 520, 'X'], [1206, 496, 'Y']]) text(x, y, s);
  text(1066, 520, 'D', 9);
  text(1136, 606, 'START', 8);
  return () => {
    const on = (i) => pad.buttons[i].pressed;
    o.clear();
    o.fillStyle(0x1b1410, 0.62).fillRoundedRect(1004, 336, 264, 292, 14);
    o.lineStyle(2, 0x2a1c12, 1).strokeRoundedRect(1004, 336, 264, 292, 14);
    const pill = (x, i) => o.fillStyle(on(i) ? LIT : DIM, 1).fillRoundedRect(x - 22, 366, 44, 16, 5);
    pill(1038, B.LT); pill(1088, B.LB); pill(1184, B.RB); pill(1234, B.RT);
    o.fillStyle(on(B.START) ? LIT : DIM, 1).fillRoundedRect(1114, 598, 44, 16, 5);
    const stick = (cx, cy, x, y) => {
      o.fillStyle(0x2a1c12, 0.9).fillCircle(cx, cy, 30);
      o.lineStyle(2, 0x8a7866, 1).strokeCircle(cx, cy, 30);
      o.fillStyle(x || y ? LIT : 0xcfc8b6, 1).fillCircle(cx + x * 17, cy + y * 17, 13);
    };
    stick(1066, 428, pad.axes[0], pad.axes[1]);
    stick(1206, 428, pad.axes[2], pad.axes[3]);
    const arm = (x, y, i) => o.fillStyle(on(i) ? LIT : DIM, 1).fillRoundedRect(x - 9, y - 9, 18, 18, 4);
    arm(1066, 498, B.UP); arm(1066, 542, B.DOWN); arm(1044, 520, B.LEFT); arm(1088, 520, B.RIGHT);
    const face = (x, y, i) => o.fillStyle(on(i) ? LIT : DIM, 1).fillCircle(x, y, 12);
    face(1206, 544, B.A); face(1230, 520, B.B); face(1182, 520, B.X); face(1206, 496, B.Y);
  };
}

export function installPad(g, fps, advance) {
  const pad = fakePad();
  const draw = overlay(g, pad);
  let frame = 0;
  const log = (msg) => console.log(`[pad] ${(frame / fps).toFixed(1)}s ${msg}`);

  // The stage: one tree with open ground round it, the survivor beside it, and a few things in the pack.
  const p = g.player;
  const spawn = g.world.spawn;
  const tree = g.nodes.filter((n) => !n.gone && n.def.tool === 'axe' && g.world.isLand(n.x, n.y))
    .sort((a, b) => dist(a.x, a.y, spawn.x, spawn.y) - dist(b.x, b.y, spawn.x, spawn.y))[0];
  for (const n of g.nodes) if (n !== tree && Math.hypot(n.x - tree.x, n.y - tree.y) < 200) g.removeNode(n);
  const away = dist(tree.x, tree.y, spawn.x, spawn.y) || 1;
  g.debug.teleport(tree.x + ((spawn.x - tree.x) / away) * (tree.r + 30), tree.y + ((spawn.y - tree.y) / away) * (tree.r + 30));
  for (const [id, n] of [['axe', 1], ['spear', 1], ['berries', 4], ['log', 6], ['grass', 6]]) g.debug.give(id, n);
  p.hunger = 50;
  g.nightSpawned = 999; // daylight throughout

  const acts = [];
  const holds = [];
  const walks = [];
  const aims = [];
  const at = (t, name, fn) => acts.push({ t, name, fn, done: false });
  const tap = (t, i, name, dur = 0.2) => at(t, name, () => holds.push({ i, from: t, to: t + dur }));
  const slot = (id) => g.player.inv.findIndex((s) => s && s.itemId === id);
  const slotAt = (i) => [g.ui.slots[i].x + 25, g.ui.slots[i].y + 25];
  const aim = (from, to, target) => aims.push({ from, to, target });

  // The crafting list is on the category of the recipe, one D-pad press at a time.
  const row = g.ui.rows.find((r) => r.r.id === 'campfire');
  const n = RECIPE_CATS.length;
  const right = (row.cat - g.craftCat + n) % n;
  const left = (g.craftCat - row.cat + n) % n;
  const steps = right <= left ? Array(right).fill(B.RIGHT) : Array(left).fill(B.LEFT);
  const craftAt = 9.6 + steps.length * 0.4;

  tap(0.9, B.A, 'A: the pointer comes onto the first button');
  tap(1.7, B.RIGHT, 'D-pad right: New game');
  tap(2.5, B.A, 'A: start');
  tap(3.6, B.RB, 'RB: the axe goes into the hand');
  tap(4.2, B.RB, 'RB: the spear');
  tap(4.8, B.LB, 'LB: the axe again');
  tap(5.6, B.A, 'A: fell the tree');
  steps.forEach((i, k) => tap(9.6 + k * 0.4, i, `${i === B.RIGHT ? 'D-pad right' : 'D-pad left'}: the next list of recipes`));
  aim(craftAt, craftAt + 2.2, () => [row.parts[0].x + 245, row.parts[0].y + 17]);
  tap(craftAt + 2.4, B.RT, 'RT: craft a campfire');
  tap(craftAt + 3.4, B.Y, 'Y: the crafting panel away');
  tap(craftAt + 4.2, B.Y, 'Y: and back');
  aim(craftAt + 4.6, craftAt + 6.2, () => slotAt(slot('berries')));
  tap(craftAt + 6.4, B.RT, 'RT: eat the berries');
  aim(craftAt + 7.0, craftAt + 8.6, () => slotAt(slot('log')));
  at(craftAt + 8.8, 'X held', () => holds.push({ i: B.X, from: craftAt + 8.8, to: craftAt + 10.0 }));
  tap(craftAt + 9.2, B.LT, 'X + LT: put down half the logs');
  const t1 = craftAt + 10.6;
  tap(t1, B.START, 'Start: the pause dialog');
  tap(t1 + 0.8, B.LEFT, 'D-pad left: a corner button');
  tap(t1 + 1.4, B.LEFT, 'D-pad left: Settings');
  tap(t1 + 2.0, B.A, 'A: the settings page');
  aim(t1 + 2.6, t1 + 4.0, () => { const b = g.modal?.buttons[2]; return b ? [b.x + b.w / 2, b.y + b.h / 2] : [g.pad.cursor.x, g.pad.cursor.y]; });
  tap(t1 + 4.2, B.A, 'A: the volume a step down');
  tap(t1 + 5.0, B.B, 'B: back');
  tap(t1 + 5.6, B.DOWN, 'D-pad down: Resume');
  tap(t1 + 6.2, B.A, 'A: back to the island');
  walks.push({ from: t1 + 6.8, to: t1 + 9.4, dir: [1, 0.35] });
  at(t1 + 6.8, 'left stick: walk', () => {});
  at(t1 + 9.8, 'end', () => log(`mode ${g.mode}, pack ${p.inv.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' ')}, hand ${p.hand}, volume ${g.settings.volume}`));

  return () => {
    const t = frame++ / fps;
    for (const a of acts) {
      if (a.done || t < a.t) continue;
      a.done = true;
      log(a.name);
      a.fn();
    }
    for (let i = 0; i < 17; i++) pad.buttons[i] = { pressed: false, value: 0 };
    for (const h of holds) if (t >= h.from && t < h.to) pad.buttons[h.i] = { pressed: true, value: 1 };
    let lx = 0;
    let ly = 0;
    let rx = 0;
    let ry = 0;
    for (const w of walks) if (t >= w.from && t < w.to) [lx, ly] = w.dir;
    for (const s of aims) {
      if (t < s.from || t >= s.to) continue;
      const [tx, ty] = s.target();
      const c = g.pad.cursor;
      const dx = tx - c.x;
      const dy = ty - c.y;
      const d = Math.hypot(dx, dy);
      if (d < 3) continue;
      const m = Math.max(0.3, Math.min(1, d / 70));
      rx = (dx / d) * m;
      ry = (dy / d) * m;
    }
    pad.axes = [lx, ly, rx, ry];
    draw();
    advance();
    return t;
  };
}
