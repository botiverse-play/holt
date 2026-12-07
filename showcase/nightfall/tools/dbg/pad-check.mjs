// Probe for the gamepad (2026-12-07): a pad that is connected is announced; the left stick walks the survivor the way
// it is pushed and a pushed stick inside its dead zone walks him nowhere; the right stick moves a pointer that is
// drawn where the game says it is; RT and LT are the pointer's two buttons (RT uses a slot, LT drops the stack, X
// with LT drops half); A acts like Space; B cancels placing; LB and RB change the tool in hand; Y and the D-pad work
// the crafting panel and the map; Start pauses; in a dialog the D-pad moves between buttons and A presses one, a
// first press only brings the pointer, and a dialog that ended the action ignores A for a moment; the pad rumbles
// when the survivor is hurt, unless vibration is off; a pad that is unplugged lets go of everything.
// Usage: bun tools/dbg/pad-check.mjs [--html other-build.html]   (after bun build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
// Every check starts from a new run, and the browser's own list of pads is replaced by one the probe drives.
await page.addInitScript(() => {
  try { localStorage.clear(); } catch { /* storage unavailable */ }
  const pad = {
    connected: true, mapping: 'standard', id: 'Probe pad', index: 0, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    vibrationActuator: { playEffect: () => { window.__rumble = (window.__rumble ?? 0) + 1; return Promise.resolve(); } },
  };
  window.__pad = pad;
  window.__padOn = false;
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => (window.__padOn ? [pad] : []) });
});
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const url = pathToFileURL(html).href + '?autostart=1&lang=en';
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
const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

const open = async () => {
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  await page.evaluate((HP) => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); }; // only the script advances the world
    g.nightSpawned = 999; // no wave
    const p = g.player;
    for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 340) g.removeNode(n); // open ground to walk on
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    g.hurtPlayer = () => {}; // nothing in this probe hurts him
    window.__toasts = [];
    const toast = g.toast.bind(g);
    g.toast = (text, ms) => { window.__toasts.push(String(text)); toast(text, ms); };
    window.__probe = {
      spawn(name, x, y, hp = HP) {
        const i = g.zworld.slotOf(g.debug.spawnMob(name, x, y));
        g.zstat.hp[i] = hp;
        g.zstat.mode[i] = 0;
        return i;
      },
      hp: (i) => g.zstat.hp[i],
      slot: (id) => p.inv.findIndex((s) => s && s.itemId === id),
      slotAt: (i) => ({ x: g.ui.slots[i].x + 25, y: g.ui.slots[i].y + 25 }),
      ground: () => g.ground.length,
      button: () => {
        const c = g.pad?.cursor;
        if (!c || !g.modal) return -1;
        return (g.modal.buttons ?? []).findIndex((b) => c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h);
      },
      // Where a push of the stick goes on the ground: the same conversion the game makes for the keys.
      dir: (ix, iy) => { const w = g.cam25.cameraInputToWorld(ix, iy, { x: 0, y: 0 }); const l = Math.hypot(w.x, w.y) || 1; return { x: w.x / l, y: w.y / l }; },
    };
  }, HP);
};
const frames = (n = 3) => page.evaluate((k) => new Promise((res) => { let i = 0; const f = () => (++i >= k ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const set = (o) => page.evaluate((o) => {
  const p = window.__pad;
  if (o.axes) p.axes = o.axes;
  for (const [k, v] of Object.entries(o.buttons ?? {})) p.buttons[Number(k)] = { pressed: !!v, value: v ? 1 : 0 };
}, o);
const tap = async (i) => { await set({ buttons: { [i]: 1 } }); await frames(3); await set({ buttons: { [i]: 0 } }); await frames(3); };
/** Push the right stick until the pointer is on (x, y): the way a player aims it. Returns how far off it ended. */
const steer = async (x, y, tol = 6, ms = 8000) => {
  const t0 = Date.now();
  let d = Infinity;
  while (Date.now() - t0 < ms) {
    const c = await page.evaluate(() => ({ ...window.__game.pad.cursor }));
    d = Math.hypot(x - c.x, y - c.y);
    if (d <= tol) break;
    const m = Math.max(0.27, Math.min(1, d / 110));
    await set({ axes: [0, 0, ((x - c.x) / d) * m, ((y - c.y) / d) * m] });
    await page.waitForTimeout(25);
  }
  await set({ axes: [0, 0, 0, 0] });
  await frames(3);
  return d;
};
const ff = (on) => page.evaluate((v) => { window.__ff = v; }, on);
const state = () => page.evaluate(() => {
  const g = window.__game;
  const p = g.player;
  return {
    mode: g.mode, modal: g.modal?.kind ?? null,
    x: p.x, y: p.y, hand: p.hand, hunger: p.hunger, order: p.order?.kind ?? null,
    inv: p.inv.map((s) => (s ? `${s.itemId}x${s.count}` : null)),
    pad: !!g.pad, device: g.pad?.device?.id ?? null, cursor: g.pad ? { ...g.pad.cursor } : null, move: g.pad ? { ...g.pad.move } : null,
    info: g.ui.info._t, tip: g.tooltips?.currentAlt ?? null, hoverSlot: g.ui.hover?.slot ?? null,
    craft: g.ui.showCraft, cat: g.craftCat, map: g.showMap, placing: g.placing,
    toasts: window.__toasts ?? [], rumble: window.__rumble ?? 0,
  };
});
const slotOf = (id) => page.evaluate((id) => window.__probe.slot(id), id);
const slotAt = (i) => page.evaluate((i) => window.__probe.slotAt(i), i);
/** Near-white pixels in a clip of the page: the pointer's arrow is pure white with a dark outline. */
const whiteIn = async (clip) => {
  fs.mkdirSync('out/dbg', { recursive: true });
  const file = path.resolve('out/dbg/pad-cursor.png');
  await page.screenshot({ path: file, clip });
  const out = execFileSync('python3', ['-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
print(sum(1 for p in im.getdata() if p[0] >= 250 and p[1] >= 250 and p[2] >= 250))
`, file], { encoding: 'utf8' });
  return Number(out.trim());
};

await open();

// ---- 1. nothing is read, and no pointer is shown, while no pad is connected
await step('without a pad the game reads nothing and shows no pointer', async () => {
  const s = await state();
  check(s.pad && s.device === null && s.cursor && !s.cursor.visible, 'without a pad the game reads nothing and shows no pointer', `pad state ${s.pad ? 'exists' : 'missing'}, device ${s.device}, pointer ${s.cursor?.visible ? 'shown' : 'hidden'}`);
});

// ---- 2. a pad that is connected is announced once
await step('a pad that is connected is announced, and its pointer waits for the first press', async () => {
  await page.evaluate(() => { window.__padOn = true; });
  await frames(4);
  const s = await state();
  const said = s.toasts.filter((x) => x.startsWith('Gamepad connected')).length;
  check(s.device === 'Probe pad' && said === 1 && !s.cursor.visible, 'a pad that is connected is announced, and its pointer waits for the first press', `device ${s.device}; said ${said}×: ${s.toasts.at(-1)}; pointer ${s.cursor.visible ? 'shown' : 'hidden'}`);
});

// ---- 3. the left stick walks the survivor the way it is pushed
await step('the left stick walks the survivor the way it is pushed, and a stick inside its dead zone walks him nowhere', async () => {
  await ff(true);
  const walk = async (axes, ms) => {
    const a = await state();
    await set({ axes });
    await page.waitForTimeout(ms);
    await set({ axes: [0, 0, 0, 0] });
    await page.waitForTimeout(120);
    const b = await state();
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const want = await page.evaluate(([ix, iy]) => window.__probe.dir(ix, iy), axes[0] ? [Math.sign(axes[0]), 0] : [0, Math.sign(axes[1])]);
    return { d, along: d ? (dx * want.x + dy * want.y) / d : 0, x: b.x, y: b.y };
  };
  const up = await walk([0, -1], 500);
  const right = await walk([1, 0], 500);
  const rest = await walk([0, 0, 0, 0], 250);
  const dead = await walk([0.15, -0.15], 400);
  await ff(false);
  check(up.d > 40 && up.along > 0.97 && right.d > 40 && right.along > 0.97 && rest.d < 1 && dead.d < 1,
    'the left stick walks the survivor the way it is pushed, and a stick inside its dead zone walks him nowhere',
    `up ${up.d.toFixed(0)} px, ${(up.along * 100).toFixed(0)}% of it the way the stick was pushed; right ${right.d.toFixed(0)} px, ${(right.along * 100).toFixed(0)}%; at rest ${rest.d.toFixed(2)} px; inside the dead zone ${dead.d.toFixed(2)} px`);
});

// ---- 4. the right stick moves the pointer, and the pointer is drawn where the game says it is
await step('the right stick moves the pointer, and the pointer is drawn where the game says it is', async () => {
  const a = await state();
  await set({ axes: [0, 0, 1, 0] });
  await page.waitForTimeout(300);
  await set({ axes: [0, 0, 0, 0] });
  await frames(3);
  const b = await state();
  const off = await steer(420, 250);
  const c = await state();
  const white = await whiteIn({ x: Math.round(c.cursor.x) - 3, y: Math.round(c.cursor.y) - 3, width: 26, height: 34 });
  check(b.cursor.visible && b.cursor.x - a.cursor.x > 40 && Math.abs(b.cursor.y - a.cursor.y) < 3 && off <= 6 && white >= 25,
    'the right stick moves the pointer, and the pointer is drawn where the game says it is',
    `pushed right for 0.3 s: ${(b.cursor.x - a.cursor.x).toFixed(0)} px to the right, ${Math.abs(b.cursor.y - a.cursor.y).toFixed(1)} px up or down; steered to (420, 250) and ended ${off.toFixed(1)} px off; ${white} white pixels of the arrow in the 26×34 px round its tip`);
  await page.screenshot({ path: 'out/dbg/pad-1-pointer.png' });
});

// ---- 5. the pointer over a pack slot says what the pad can do with it
await step('the pointer over a pack slot says what the pad can do with it', async () => {
  await page.evaluate(() => { window.__game.debug.give('berries', 3); });
  const i = await slotOf('berries');
  const at = await slotAt(i);
  await steer(at.x, at.y);
  await page.waitForFunction(() => window.__game.tooltips.isVisible, null, { timeout: 2500 }).catch(() => {});
  const s = await state();
  check(s.hoverSlot === i && s.tip?.includes('RT') && s.tip.includes('LT') && s.tip.includes('X + LT') && s.tip.includes('Berries'),
    'the pointer over a pack slot says what the pad can do with it', `slot ${i}: ${s.tip}`);
});

// ---- 6. RT uses what is in the slot; LT drops the stack; X with LT drops half
await step('RT uses what is in the slot, LT drops the stack, and X with LT drops half of it', async () => {
  await page.evaluate(() => { window.__game.debug.set('hunger', 40); });
  const before = await state();
  await tap(B.RT);
  const eaten = await state();
  const i = await slotOf('berries');
  const at = await slotAt(i);
  const g0 = await page.evaluate(() => window.__probe.ground());
  await steer(at.x, at.y);
  await tap(B.LT);
  const dropped = await state();
  const g1 = await page.evaluate(() => window.__probe.ground());
  await page.evaluate(() => { window.__game.debug.give('log', 5); });
  const j = await slotOf('log');
  const at2 = await slotAt(j);
  await steer(at2.x, at2.y);
  await set({ buttons: { [B.X]: 1 } });
  await frames(3);
  await tap(B.LT);
  await set({ buttons: { [B.X]: 0 } });
  await frames(3);
  const half = await state();
  check(before.inv[i] === 'berriesx3' && eaten.inv[i] === 'berriesx2' && eaten.hunger > 40 && dropped.inv[i] === null && g1 === g0 + 1 && half.inv[j] === 'logx2',
    'RT uses what is in the slot, LT drops the stack, and X with LT drops half of it',
    `berries ×3, hunger ${before.hunger} → RT: ${eaten.inv[i]}, hunger ${eaten.hunger.toFixed(0)} → LT: ${dropped.inv[i]}, ${g1 - g0} thing on the ground → logs ×5, X + LT: ${half.inv[j]}`);
});

// ---- 7. a real pointer takes the screen back
await step('a real pointer takes the screen back, and its own hint with it', async () => {
  const i = await slotOf('log');
  const at = await slotAt(i);
  await page.mouse.move(at.x - 60, at.y - 80);
  await frames(3);
  await page.mouse.move(at.x, at.y);
  await page.waitForFunction(() => window.__game.tooltips.isVisible, null, { timeout: 2500 }).catch(() => {});
  const s = await state();
  await tap(B.Y);
  const t = await state();
  check(!s.cursor.visible && s.tip?.includes('left-click') && s.tip.includes('Shift+right-click') && t.cursor.visible,
    'a real pointer takes the screen back, and its own hint with it', `mouse over the logs: pointer ${s.cursor.visible ? 'shown' : 'hidden'}, tooltip: ${s.tip}; after a pad button: ${t.cursor.visible ? 'shown' : 'hidden'}`);
});

// ---- 8. A acts like Space: it hits the enemy at hand
await step('A acts like Space: it hits the enemy at hand', async () => {
  await ff(true);
  const z = await page.evaluate(() => { const p = window.__game.player; return window.__probe.spawn('zombie', p.x + 30, p.y); });
  await page.waitForTimeout(150);
  await tap(B.A);
  let hp = HP;
  for (let k = 0; k < 40 && hp >= HP; k++) { // the blow lands when the swing comes down
    await page.waitForTimeout(100);
    hp = await page.evaluate((z) => window.__probe.hp(z), z);
  }
  const s = await state();
  await page.evaluate((z) => { const g = window.__game; if (g.zworld.alive(g.zworld.entityAt(z))) g.killMob(z, true); }, z);
  await ff(false);
  check(hp < HP, 'A acts like Space: it hits the enemy at hand', `a zombie at arm's length with ${HP} health has ${hp.toFixed(0)} after one press of A (order: ${s.order})`);
});

// ---- 9. LB and RB change the tool in hand
await step('LB and RB change the tool in hand', async () => {
  await page.evaluate(() => { for (const id of ['axe', 'pick', 'spear']) window.__game.debug.give(id, 1); });
  const tools = [];
  for (const id of ['axe', 'pick', 'spear']) tools.push(await slotOf(id));
  const order = [...tools].sort((a, b) => a - b);
  await tap(B.RB);
  const h1 = (await state()).hand;
  await tap(B.RB);
  const h2 = (await state()).hand;
  await tap(B.LB);
  const h3 = (await state()).hand;
  const next = (from, dir) => order[(order.indexOf(from) + dir + order.length) % order.length];
  check(h1 === order[0] && h2 === next(h1, 1) && h3 === h1, 'LB and RB change the tool in hand', `tools in slots ${order.join(', ')}: RB → ${h1}, RB → ${h2}, LB → ${h3}`);
});

// ---- 10. Y and the D-pad work the crafting panel and the map
await step('Y opens and closes crafting, and the D-pad moves through its list and switches the map', async () => {
  const a = await state();
  await tap(B.Y);
  const b = await state();
  await tap(B.Y);
  const c = await state();
  await tap(B.RIGHT);
  const d = await state();
  await tap(B.LEFT);
  const e = await state();
  await tap(B.UP);
  const f = await state();
  await tap(B.UP);
  check(b.craft === !a.craft && c.craft === a.craft && d.cat === (a.cat + 1) % 5 && d.craft === true && e.cat === a.cat && f.map === !a.map,
    'Y opens and closes crafting, and the D-pad moves through its list and switches the map', `crafting ${a.craft} → Y → ${b.craft} → Y → ${c.craft}; category ${a.cat} → right → ${d.cat} (panel shown: ${d.craft}) → left → ${e.cat}; map ${a.map} → up → ${f.map}`);
});

// ---- 11. B cancels placing
await step('B cancels placing', async () => {
  await page.evaluate(() => { window.__game.debug.give('campfire', 1); });
  const i = await slotOf('campfire');
  const at = await slotAt(i);
  await steer(at.x, at.y);
  await tap(B.RT);
  const a = await state();
  await tap(B.B);
  const b = await state();
  check(a.placing === 'campfire' && b.placing === null, 'B cancels placing', `RT on the campfire: placing ${a.placing}; B: ${b.placing}`);
});

// ---- 12. Start pauses; the pointer starts on Resume; A resumes
await step('Start pauses, the pointer starts on Resume, and A resumes', async () => {
  await tap(B.START);
  const a = await state();
  const b0 = await page.evaluate(() => { const b = window.__game.modal.buttons[0]; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; });
  const on = await page.evaluate(() => window.__probe.button());
  await page.screenshot({ path: 'out/dbg/pad-2-pause.png' });
  const white = await whiteIn({ x: Math.round(a.cursor.x) - 3, y: Math.round(a.cursor.y) - 3, width: 26, height: 34 });
  await tap(B.A);
  const b = await state();
  check(a.modal === 'pause' && a.mode === 'pause' && on === 0 && Math.hypot(a.cursor.x - b0.x, a.cursor.y - b0.y) < 2 && white >= 25 && b.modal === null && b.mode === 'play',
    'Start pauses, the pointer starts on Resume, drawn over the dialog, and A resumes', `Start: ${a.modal}, pointer on button ${on} at (${a.cursor.x.toFixed(0)}, ${a.cursor.y.toFixed(0)}), Resume is at (${b0.x.toFixed(0)}, ${b0.y.toFixed(0)}), ${white} white pixels of the arrow there; A: ${b.modal ?? 'no dialog'}, ${b.mode}`);
});

// ---- 13. in a dialog the D-pad moves between buttons, A presses one, B goes back
await step('in a dialog the D-pad moves the pointer between buttons, A presses one and B goes back', async () => {
  await tap(B.START);
  await tap(B.LEFT);
  const a = await state();
  const i = await page.evaluate(() => window.__probe.button());
  await tap(B.A);
  const b = await state();
  await tap(B.B);
  const c = await state();
  if (c.modal) await tap(B.START); // the pause dialog again: Start goes back to the run
  const d = await state();
  const kinds = ['pause', 'settings', 'title', 'help'];
  // The chip to the left of Resume is the main menu over the paused run: B goes straight back to the run from there.
  const back = kinds[i] === 'title' ? null : 'pause';
  check(i > 0 && a.cursor.x < 640 && b.modal === kinds[i] && c.modal === back && d.modal === null && d.mode === 'play',
    'in a dialog the D-pad moves the pointer between buttons, A presses one and B goes back', `from Resume, left: pointer on button ${i} at x=${a.cursor.x.toFixed(0)}; A: ${b.modal}; B: ${c.modal ?? 'no dialog'}; Start: ${d.modal ?? 'no dialog'}, ${d.mode}`);
});

// ---- 14. the first press in a dialog only brings the pointer
await step('the first press in a dialog only brings the pointer: it clicks nothing blind', async () => {
  const pre = await state();
  await page.mouse.move(640, 300);
  await frames(3);
  await page.keyboard.press('Escape');
  await frames(4);
  const a = await state();
  const b0 = await page.evaluate(() => { const b = window.__game.modal.buttons[0]; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; });
  await tap(B.A);
  const b = await state();
  await tap(B.A);
  const c = await state();
  check(pre.modal === null && pre.mode === 'play' && a.modal === 'pause' && !a.cursor.visible && b.modal === 'pause' && b.cursor.visible && Math.hypot(b.cursor.x - b0.x, b.cursor.y - b0.y) < 2 && c.modal === null && c.mode === 'play',
    'the first press in a dialog only brings the pointer: it clicks nothing blind', `paused with the mouse: pointer ${a.cursor.visible ? 'shown' : 'hidden'}; A: ${b.modal}, pointer ${b.cursor.visible ? 'on Resume' : 'hidden'}; A again: ${c.modal ?? 'no dialog'}, ${c.mode}`);
});

// ---- 15. a dialog that ended the action ignores A for a moment
await step('a dialog that ended the action ignores A for a moment', async () => {
  const built = await page.evaluate(() => { const p = window.__game.player; return window.__game.debug.build('shelter', p.x + 120, p.y); });
  await page.evaluate(() => { window.__game.debug.hurt(0); });
  await frames(2);
  await tap(B.A);
  const a = await state();
  await page.waitForTimeout(800);
  await tap(B.A);
  const b = await state();
  check(built && a.modal === 'down' && b.modal === null && b.mode === 'play', 'a dialog that ended the action ignores A for a moment', `shelter built: ${built}; A pressed at once: ${a.modal ?? 'no dialog'}; A again after 0.8 s: ${b.modal ?? 'no dialog'}, ${b.mode}`);
});

// ---- 16. the pad rumbles when the survivor is hurt, unless vibration is off
await step('the pad rumbles when the survivor is hurt, unless vibration is off', async () => {
  const a = await state();
  await page.evaluate(() => { window.__game.buzz(60); });
  const b = await state();
  await page.evaluate(() => { const g = window.__game; g.setSetting('vibrate', false); g.buzz(60); });
  const c = await state();
  await page.evaluate(() => { window.__game.setSetting('vibrate', true); });
  check(b.rumble === a.rumble + 1 && c.rumble === b.rumble, 'the pad rumbles when the survivor is hurt, unless vibration is off', `rumble calls: ${a.rumble} → ${b.rumble} with vibration on → ${c.rumble} with it off`);
});

// ---- 17. a pad that is unplugged lets go
await step('a pad that is unplugged lets go of the stick', async () => {
  // Back on the open ground he started from (he woke beside the shelter, which is in the way of a push up the screen).
  await page.evaluate(() => { const g = window.__game; g.debug.teleport(g.world.spawn.x, g.world.spawn.y); });
  await ff(true);
  const start = await state();
  await set({ axes: [0, -1] });
  await page.waitForTimeout(350);
  const a = await state();
  await page.evaluate(() => { window.__padOn = false; });
  await frames(3);
  const b = await state();
  await page.waitForTimeout(350);
  const c = await state();
  await set({ axes: [0, 0, 0, 0] });
  await ff(false);
  check(Math.hypot(a.x - start.x, a.y - start.y) > 15 && b.device === null && b.move.x === 0 && b.move.y === 0 && Math.hypot(c.x - b.x, c.y - b.y) < 1,
    'a pad that is unplugged lets go of the stick', `walking: ${Math.hypot(a.x - start.x, a.y - start.y).toFixed(0)} px in 0.35 s with the stick held; unplugged: device ${b.device}, stick (${b.move.x}, ${b.move.y}), ${Math.hypot(c.x - b.x, c.y - b.y).toFixed(2)} px in the next 0.35 s`);
});

const failed = results.filter((ok) => !ok).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
await browser.close();
process.exit(failed || problems.length ? 1 : 0);
