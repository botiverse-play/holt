// A gamepad for 孤岛守夜. The left stick walks, the right stick moves a pointer over the 1280x720 view, RT and LT are
// its two buttons, and A is the Space key. Every press goes through the same pointer and action paths as a mouse, so
// whatever a mouse can do a pad can do; the pad adds a few keys of its own (the tool in hand, crafting, the map, the
// companions). Nothing here is read unless a pad is connected: `navigator.getGamepads` is polled once a frame.
import { VIEW_W, VIEW_H, PAD_DEAD, PAD_ARM } from './config.js';
import { RECIPE_CATS } from './data.js';
import { BACK_KINDS } from './ui.js';

export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

export function makePad() {
  return {
    device: null, // the pad being read, if any
    seen: false, // a pad has been connected at least once (its arrival is announced once)
    time: 0, // seconds of real time, for the arming delay
    armAt: 0, // A is ignored in a dialog until then
    move: { x: 0, y: 0 }, // the left stick, in the same terms as the keyboard's ix/iy
    cursor: { x: VIEW_W / 2, y: VIEW_H / 2, visible: false },
    speedT: 0, // how long the right stick has been held: the pointer starts slow and picks up
    down: [], // what was pressed last frame
    rt: false, // RT is held: the pointer's left button is down
    active: false, // the pad is driving the pointer (its cursor is on screen)
  };
}

/** The first connected pad, or null. Reading the list can be refused (a frame without the gamepad permission). */
function readPad() {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
  let list;
  try { list = navigator.getGamepads(); } catch { return null; }
  for (const g of list ?? []) if (g && g.connected !== false && g.buttons?.length >= 10) return g;
  return null;
}

function held(g, i) {
  const b = g.buttons[i];
  return !!b && (b.pressed || b.value > 0.5);
}

/** One stick's travel, with the dead zone taken out and the rest scaled back up to 1. */
function stick(g, i) {
  const x = g.axes[i] ?? 0;
  const y = g.axes[i + 1] ?? 0;
  const m = Math.hypot(x, y);
  if (m < PAD_DEAD) return [0, 0];
  const k = Math.min(1, (m - PAD_DEAD) / (1 - PAD_DEAD)) / m;
  return [x * k, y * k];
}

/** The dialog button under the pointer, if any. */
function under(modal, c) {
  for (const b of modal.buttons ?? []) if (c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) return b;
  return null;
}

/** The D-pad in a dialog: the pointer jumps to the nearest button in that direction. */
function focus(scene, dx, dy) {
  const pad = scene.pad;
  let best = null;
  let bestD = Infinity;
  for (const b of scene.modal.buttons ?? []) {
    const cx = b.x + b.w / 2 - pad.cursor.x;
    const cy = b.y + b.h / 2 - pad.cursor.y;
    const along = cx * dx + cy * dy;
    if (along < 6) continue; // behind the pointer, or the button it is on
    const d = along + Math.abs(cx * dy - cy * dx) * 3; // what is straight ahead comes before what is off to the side
    if (d < bestD) { bestD = d; best = b; }
  }
  if (!best) return false;
  pad.cursor.x = best.x + best.w / 2;
  pad.cursor.y = best.y + best.h / 2;
  return true;
}

/** Put the pointer on a button (the first press in a dialog brings it there before anything is clicked). */
export function padSnap(scene, button) {
  if (!button) return;
  scene.pad.cursor.x = button.x + button.w / 2;
  scene.pad.cursor.y = button.y + button.h / 2;
}

/** One frame of the pad. `dt` is real seconds: the pointer moves whether or not the world is paused. */
export function stepPad(scene, dt) {
  const pad = scene.pad;
  const g = readPad();
  pad.time += dt;
  pad.device = g;
  if (!g) {
    if (pad.rt) { pad.rt = false; scene.onPointerUp(); }
    pad.move.x = pad.move.y = 0;
    pad.down.length = 0;
    pad.active = false;
    return;
  }
  if (!pad.seen) { pad.seen = true; scene.say('toast.padOn', 3600); }
  const hit = (i) => held(g, i) && !pad.down[i];
  const ptr = (button) => ({ x: pad.cursor.x * scene.dpr, y: pad.cursor.y * scene.dpr, button, event: { pointerType: 'gamepad', shiftKey: held(g, PAD.X) } });
  const modal = scene.modal;
  const playing = scene.mode === 'play' && !modal;

  // The pointer: the right stick moves it, quicker the longer it is held, and any button brings it on screen.
  const [rx, ry] = stick(g, 2);
  let moved = false;
  if (rx || ry) {
    pad.speedT += dt;
    const speed = 240 + Math.min(1, pad.speedT / 0.7) * 620;
    const cx = Math.max(0, Math.min(VIEW_W, pad.cursor.x + rx * speed * dt));
    const cy = Math.max(0, Math.min(VIEW_H, pad.cursor.y + ry * speed * dt));
    moved = cx !== pad.cursor.x || cy !== pad.cursor.y;
    pad.cursor.x = cx;
    pad.cursor.y = cy;
  } else pad.speedT = 0;
  const input = !!(rx || ry) || g.buttons.some((b, i) => i < 16 && held(g, i));
  // A press that brings the pointer into a dialog for the first time only puts it on the first button; nothing is
  // clicked blind.
  const first = !pad.cursor.visible && !!modal && !rx && !ry;
  if (input) pad.cursor.visible = true;
  if (first) padSnap(scene, modal.buttons?.[0]);
  pad.active = pad.cursor.visible;

  const dir = hit(PAD.UP) ? [0, -1] : hit(PAD.DOWN) ? [0, 1] : hit(PAD.LEFT) ? [-1, 0] : hit(PAD.RIGHT) ? [1, 0] : null;
  if (modal) {
    if (dir && focus(scene, dir[0], dir[1])) moved = true;
    if (!first) {
      if (hit(PAD.A) && pad.time >= pad.armAt) under(modal, pad.cursor)?.onClick();
      if (hit(PAD.B) || hit(PAD.START)) {
        if (modal.kind === 'pause') scene.resume();
        else if (BACK_KINDS.includes(modal.kind)) scene.modalBack();
        else if (modal.kind === 'title' && scene.started) scene.resume(); // the main menu over a paused run: back to the run
      }
    }
  } else if (playing) {
    if (hit(PAD.A)) scene.smartAction();
    if (hit(PAD.B)) {
      if (scene.fishing) scene.reelIn();
      else if (scene.placing) scene.cancelPlacing();
      else if (scene.openChest) scene.closeChest();
    }
    if (hit(PAD.Y)) scene.ui.showCraft = !scene.ui.showCraft;
    if (hit(PAD.LB)) scene.cycleHand(-1);
    if (hit(PAD.RB)) scene.cycleHand(1);
    if (hit(PAD.UP)) scene.showMap = !scene.showMap;
    if (hit(PAD.DOWN)) scene.toggleAllStances();
    if (hit(PAD.LEFT) || hit(PAD.RIGHT)) {
      // The crafting list, one category to the left or right, and shown if it was put away.
      scene.craftCat = (scene.craftCat + (hit(PAD.RIGHT) ? 1 : RECIPE_CATS.length - 1)) % RECIPE_CATS.length;
      scene.ui.showCraft = true;
    }
    if (hit(PAD.START)) scene.pause();
  }
  if (moved || first) scene.onPointerMove(ptr(0));

  // The triggers are the pointer's two buttons, held like a mouse's: a drag is RT down, move, RT up.
  const rt = held(g, PAD.RT);
  if (!first) {
    if (rt && !pad.rt) scene.onPointerDown(ptr(0));
    if (hit(PAD.LT)) scene.onPointerDown(ptr(2));
  }
  if (!rt && pad.rt) scene.onPointerUp();
  pad.rt = rt;

  const [lx, ly] = stick(g, 0);
  pad.move.x = playing ? lx : 0;
  pad.move.y = playing ? ly : 0;
  for (let i = 0; i < 16; i++) pad.down[i] = held(g, i);
}
