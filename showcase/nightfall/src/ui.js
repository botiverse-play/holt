// HUD for 孤岛守夜 v4, in the chunky outlined-panel style of the reference game: thick dark borders, glossy
// rounded panels in yellow (inventory), blue (crafting), green (storage) and grey (dialogs).
import { FONT, MONO, VIEW_W, VIEW_H, PAD_ARM } from './config.js';
import { HOLD_MS } from './config.js';
import { ITEMS, RECIPES, RECIPE_CATS, STRUCTURES, DAY_LEN, PHASES, phaseAt, waveSize, RIFTS, LEVEL_CAP, xpForLevel } from './data.js';
import { t, getLang } from './i18n.js';
import { MAPS } from './world.js';
import { LEVELS, levelById } from './levels.js';
import { padSnap } from './pad.js';
import { isTouch } from './util.js';
import { pwa } from './pwa.js';
import { mountTooltipLayer } from '@holtjs/stage/tooltip';

// The dictionary lookup, under another name: openModal makes a helper of its own for drawing text and calls it `t`.
const word = t;

const OUT = 0x2a1c12;
const OUT_CSS = '#2a1c12';
const TXT = '#fff6dc';
const YELLOW = 0xe9b949;
const YELLOW_DARK = 0xc9952f;
const GREEN = 0x74b559;
const GREEN_DARK = 0x5a9646;
const BLUE = 0x5d93d8;
const BLUE_DARK = 0x3f6fb4;
const BLUE_ROW = 0x7fb0ea;
const GREY = 0xe4dece;
const RED = 0xd9482f;
const PLAIN = 0xcfc8b6; // a menu button that is neither the way on nor closed
const LOCKED = 0xa9a394;
const DONE = 0xa9d68a;
const ORANGE = 0xe8963a;
const INV = 12;
export const SLOT = 50; // a pack slot's side
const GAP = 6;
const BAR_W = INV * SLOT + (INV - 1) * GAP + 18;
const BAR_X = Math.round((VIEW_W - BAR_W) / 2);
const BAR_Y = VIEW_H - 68;
const ROW2_Y = BAR_Y - (SLOT + GAP); // the slots a grown pack adds, above the twelve it starts with
const ARMOR_X = BAR_X + BAR_W + 10; // the armor slot, beside the hotbar
const ARMOR_Y = BAR_Y + 8;
const TOAST_Y = BAR_Y - 58; // the line of notices just above the pack
const INFO_Y = BAR_Y - 30; // the line that says what the pointer is over
const AMMO_Y = BAR_Y - 24; // the arrows left, above the pack's right end
const CRAFT = { x: 12, y: 92, w: 284, rowH: 38, top: 36 };
const CHEST = { x: 742, y: 336, w: 226, h: 252 }; // above the second row of a grown pack's slots
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
const PHASE_COLOR = { day: 0xf2d16b, dusk: 0xe8963a, night: 0x3c4f8a };
const PAD_ARROW = [[0, 0], [0, 17], [4.2, 13.2], [7.4, 20], [10.4, 18.6], [7.4, 12], [13, 12]]; // the gamepad's pointer, tip first

function mkText(scene, x, y, value, size, opts = {}) {
  const t = scene.add.text(x, y, value, {
    fontFamily: opts.mono ? MONO : FONT, fontSize: `${size}px`, fontStyle: opts.bold === false ? 'normal' : 'bold',
    color: opts.color ?? TXT, resolution: scene.dpr, stroke: OUT_CSS, strokeThickness: opts.strokeWidth ?? 3,
  });
  t.setDepth(opts.depth ?? 1020);
  if (opts.origin) t.setOrigin(opts.origin[0], opts.origin[1]);
  t._t = value;
  scene.hudRoot.add(t);
  return t;
}

/** setText only when the string changed: every change re-rasterises the text texture. */
function setText(t, value) {
  if (t._t !== value) {
    t._t = value;
    t.setText(value);
  }
}

function mkPanel(scene, x, y, w, h, opts = {}) {
  const panel = scene.add.panel(x, y, w, h, {
    fillColor: opts.fill ?? GREY, fillAlpha: 1, borderColor: OUT, borderWidth: opts.borderWidth ?? 3, radius: opts.radius ?? 10,
    topGlintColor: 0xffffff, topGlintAlpha: opts.glint ?? 0.3, topGlintHeight: Math.min(12, h * 0.3),
  }).setDepth(opts.depth ?? 1000);
  scene.hudRoot.add(panel);
  return panel;
}

/** An atlas sprite shown centred in a box; hidden while its frame does not exist. */
function mkIcon(scene, x, y, depth = 1015) {
  const img = scene.make.image(x, y, 'atlas');
  img.setDepth(depth).setVisible(false);
  scene.hudRoot.add(img);
  return img;
}

function setIcon(scene, img, name, cx, cy, size) {
  const f = scene.atlas.frames[name];
  if (!f) {
    img.setVisible(false);
    return;
  }
  if (img._f !== name) {
    img.setFrame(name);
    img._f = name;
  }
  img.setVisible(true);
  img.setPosition(cx, cy);
  img.setScale(Math.min(1, size / Math.max(f.w, f.h)));
}

/**
 * A ring and a bobbing chevron on what the objective points at; an arrow at the edge of the play area, with the
 * distance, when it is off screen.
 */
function drawObjectiveMarker(scene, g, now) {
  const ui = scene.ui;
  const tgt = scene.modal || !scene.settings.markers ? null : scene.objectiveTarget();
  if (!tgt) {
    setText(ui.markerText, '');
    return;
  }
  const pt = scene.tmp2 ?? (scene.tmp2 = { x: 0, y: 0, depth: 0 });
  scene.cam25.worldToScreen(tgt.x, tgt.y, 0, pt);
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
  const L = 312;
  const R = VIEW_W - 96;
  const T = 70;
  const B = BAR_Y - 36;
  if (pt.x >= L && pt.x <= R && pt.y >= T && pt.y <= B) {
    setText(ui.markerText, '');
    g.lineStyle(4, OUT, 0.5).strokeEllipse(pt.x, pt.y, 40 + pulse * 12, 20 + pulse * 6);
    g.lineStyle(2.5, 0xffe066, 0.75 + 0.25 * pulse).strokeEllipse(pt.x, pt.y, 40 + pulse * 12, 20 + pulse * 6);
    const cy = pt.y - tgt.h - 18 + Math.sin(now * 0.008) * 4;
    g.fillStyle(OUT, 0.9).fillTriangle(pt.x - 11, cy - 15, pt.x + 11, cy - 15, pt.x, cy + 2);
    g.fillStyle(0xffe066, 1).fillTriangle(pt.x - 8, cy - 13, pt.x + 8, cy - 13, pt.x, cy);
    return;
  }
  const cx = Math.max(L, Math.min(R, pt.x));
  const cy = Math.max(T, Math.min(B, pt.y));
  const a = Math.atan2(pt.y - cy, pt.x - cx);
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  g.fillStyle(OUT, 0.9).fillTriangle(cx + dx * 16, cy + dy * 16, cx - dx * 8 - dy * 12, cy - dy * 8 + dx * 12, cx - dx * 8 + dy * 12, cy - dy * 8 - dx * 12);
  g.fillStyle(0xffe066, 1).fillTriangle(cx + dx * 13, cy + dy * 13, cx - dx * 6 - dy * 9, cy - dy * 6 + dx * 9, cx - dx * 6 + dy * 9, cy - dy * 6 - dx * 9);
  setText(ui.markerText, `${Math.max(1, Math.round(Math.hypot(pt.x - cx, pt.y - cy) / 40))}m`);
  ui.markerText.setPosition(cx - dx * 28, cy - dy * 28);
}

// ---- tooltips: what the pointer is over
const tipIds = new WeakMap();
let tipSeq = 0;

/** A key that stays the same for as long as the thing under the pointer does: moving to another thing starts the dwell again. */
function tipKey(hit) {
  if (!hit) return 'water'; // the pointer is over water with a rod or a raft in hand
  if (hit.kind === 'mob') return `mob:${hit.entity}`;
  const obj = hit.shark ?? hit.s ?? hit.node ?? hit.item;
  let id = tipIds.get(obj);
  if (id === undefined) tipIds.set(obj, (id = ++tipSeq));
  return `thing:${id}`;
}

/**
 * The tooltip for what the pointer is over in the world. One virtual target at a time: it is replaced when the thing
 * under the pointer changes, so each thing gets its own dwell, and dropped when there is nothing to say.
 */
export function tipHover(scene, hit) {
  const ui = scene.ui;
  const key = scene.hover ? tipKey(hit) : null;
  if (key === ui.tipKey) return;
  ui.tipOff?.();
  ui.tipOff = null;
  ui.tipKey = key;
  if (!key) return;
  ui.tipOff = ui.tips.registerTarget({
    id: 'nightfall.hover',
    bounds: () => scene.hover?.box ?? null,
    tooltip: () => scene.hover?.text ?? null,
    enabled: () => scene.mode === 'play' && !scene.modal && !scene.placing && !scene.fishing,
  });
}

/**
 * The card a pack slot's tooltip shows: the thing and how many, then one line for each thing a click does, the key
 * on the left and what it does on the right. Built anew each time the tooltip opens, and destroyed with it.
 */
function makeSlotCard(scene, slot, rows) {
  const item = ITEMS[slot.itemId];
  const box = scene.add.container(0, 0);
  const PAD = 12;
  const ICON = 36;
  const ROW = 27;
  const text = (x, y, value, size, color = TXT) => scene.make.text(x, y, value, {
    fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color, resolution: scene.dpr, strokeThickness: 0,
  });
  const title = text(0, 0, `${item.name} ×${slot.count}`, 17, '#ffe9a8');
  const keys = rows.map(([key]) => text(0, 0, key, 12, OUT_CSS));
  const acts = rows.map(([, act]) => text(0, 0, act, 14));
  const capW = Math.max(...keys.map((k) => k.width)) + 16; // every key cap is as wide as the widest key
  const headW = ICON + 10 + title.width;
  const w = Math.ceil(PAD + Math.max(headW, capW + 12 + Math.max(...acts.map((a) => a.width))) + PAD);
  const headH = ICON + 4;
  const h = PAD + headH + 10 + rows.length * ROW + PAD - 5;
  box.width = w;
  box.height = h;
  const bg = scene.make.panel(0, 0, w, h, { fillColor: OUT, fillAlpha: 1, borderColor: 0x6b5a48, borderAlpha: 1, borderWidth: 2, radius: 10 });
  bg.setOrigin(0, 0);
  const line = scene.make.graphics();
  line.fillStyle(0x6b5a48, 1).fillRect(PAD, PAD + headH + 4, w - PAD * 2, 1);
  box.add([bg, line]);
  const frame = scene.atlas.frames[item.icon];
  if (frame) {
    const icon = scene.make.image(PAD + ICON / 2, PAD + ICON / 2, 'atlas');
    icon.setFrame(item.icon).setScale(Math.min(1, ICON / Math.max(frame.w, frame.h)));
    box.add(icon);
  }
  title.setPosition(PAD + ICON + 10, PAD + (ICON - title.height) / 2);
  box.add(title);
  rows.forEach((_, r) => {
    const y = PAD + headH + 10 + r * ROW;
    const cap = scene.make.panel(PAD, y, capW, 21, { fillColor: 0xffe9a8, fillAlpha: 1, borderColor: OUT, borderAlpha: 1, borderWidth: 1, radius: 6 });
    cap.setOrigin(0, 0);
    keys[r].setPosition(PAD + (capW - keys[r].width) / 2, y + (21 - keys[r].height) / 2);
    acts[r].setPosition(PAD + capW + 12, y + (21 - acts[r].height) / 2);
    box.add([cap, keys[r], acts[r]]);
  });
  return box;
}

/** What a pack slot holds and what can be done with it. */
function slotTip(scene, i) {
  const slot = scene.player.inv[i];
  if (!slot) return null;
  const pad = scene.pad?.active;
  const rows = [
    [t(pad ? 'tip.key.rt' : 'tip.key.left'), t('tip.act.use')],
    [t(pad ? 'tip.key.lt' : 'tip.key.right'), t('tip.act.drop')],
    [t(pad ? 'tip.key.xlt' : 'tip.key.shiftRight'), t('tip.act.half')],
    [t('tip.key.drag'), t('tip.act.drag')],
  ];
  return {
    alt: t(pad ? 'tip.slotPad' : 'tip.slot', { name: ITEMS[slot.itemId].name, n: slot.count }),
    anchor: 'target',
    makeCustom: () => makeSlotCard(scene, slot, rows),
  };
}

export function initUi(scene) {
  const ui = { regions: [], slots: [], rows: [], tabs: [], chestSlots: [], chestParts: [], statics: [], hover: null, showCraft: true, tipKey: null, tipSlot: -1 };
  scene.ui = ui;
  scene.hudRoot = scene.add.container(0, 0).setScrollFactor(0).setDepth(1000);
  scene.craftCat = 0;
  // What the pointer is over is said by a tooltip: the engine's own layer, in the game's colours.
  ui.tips = mountTooltipLayer(scene, {
    maxWidth: 360,
    panelStyle: { fillColor: OUT, fillAlpha: 0.94, borderColor: 0x6b5a48, borderAlpha: 1, borderWidth: 2, radius: 9 },
    textStyle: { fontFamily: FONT, fontSize: '15px', color: TXT, lineSpacing: 4 },
    titleStyle: { fontFamily: FONT, fontSize: '15px', color: '#ffe066' },
  });
  const region = (r) => {
    ui.regions.push(r);
    return r;
  };
  const block = (x, y, w, h, active) => region({ x, y, w, h, active });
  /** A fixed label whose text comes from the language tables; `refreshTexts` rewrites them all on a switch. */
  const label = (x, y, key, size, opts) => {
    const tx = mkText(scene, x, y, t(key), size, opts);
    ui.statics.push(() => setText(tx, t(key)));
    return tx;
  };

  // Regions are tested last-added-first, so the big blocking panels go in first.
  block(8, 6, 250, 86);
  block(VIEW_W - 196, 4, 192, 130);
  block(8, CRAFT.y - 4, CRAFT.w + 8, 392, () => ui.showCraft);
  block(BAR_X - 4, BAR_Y - 4, BAR_W + 8 + SLOT + 14, SLOT + 24);
  block(BAR_X - 4, ROW2_Y - 4, BAR_W + 8, SLOT + 24, () => scene.player.inv.length > INV);

  // --- meters
  mkPanel(scene, 12, 10, 240, 78);
  ui.meters = [['ui.health', RED, 19], ['ui.hunger', ORANGE, 45]].map(([key, color, y]) => {
    label(24, y - 1, key, 14);
    mkPanel(scene, 88, y + 2, 112, 14, { fill: 0x3a2a1e, radius: 6, borderWidth: 2, glint: 0, depth: 1001 });
    return { color, y, value: mkText(scene, 240, y - 1, '100', 13, { origin: [1, 0], mono: true }) };
  });
  // level and experience, under the meters
  mkPanel(scene, 88, 66, 112, 8, { fill: 0x3a2a1e, radius: 4, borderWidth: 2, glint: 0, depth: 1001 });
  ui.levelText = mkText(scene, 24, 63, '', 13);
  ui.xpBar = { x: 89, y: 67, w: 110, h: 6 };
  ui.xpText = mkText(scene, 240, 64, '', 11, { origin: [1, 0], mono: true });

  // --- minimap, day, and the day bar
  mkPanel(scene, VIEW_W - 190, 8, 182, 122, { fill: 0x24333d });
  const map = scene.add.image(VIEW_W - 99, 54, 'minimap').setDepth(1002);
  scene.hudRoot.add(map);
  ui.dayText = mkText(scene, VIEW_W - 99, 94, t('ui.day', { day: 1, phase: t('phase.day') }), 14, { origin: [0.5, 0] });
  ui.weatherText = mkText(scene, VIEW_W - 183, 12, '', 11, { mono: true }); // over the map's corner
  ui.weatherNow = '';
  ui.bar = { x: VIEW_W - 178, y: 115, w: 158, h: 8 };

  // --- right-hand buttons: pause, and the crafting panel on/off
  const button = (y, fill, text, trackId, onClick, size = 22) => {
    const bg = mkPanel(scene, VIEW_W - 68, y, 56, 56, { fill, radius: 12 });
    bg.setTrackId(trackId).setRole('button').setSurface('hud');
    const tx = mkText(scene, VIEW_W - 40, y + 28, text(), size, { origin: [0.5, 0.5] });
    ui.statics.push(() => setText(tx, text()));
    region({ x: VIEW_W - 68, y, w: 56, h: 56, onClick });
  };
  button(140, BLUE, () => 'II', 'hud.pause', (s) => s.pause());
  button(204, GREEN, () => t('ui.craft'), 'hud.craft', (s) => { s.ui.showCraft = !s.ui.showCraft; }, 14);

  // --- the coming wave: when it falls, how many it brings, and a way to call it now
  // The panel reaches 36 px further left than the buttons need, so its longest line clears the Start wave button.
  block(VIEW_W - 370, 132, 298, 64);
  mkPanel(scene, VIEW_W - 366, 136, 290, 56);
  ui.waveText = mkText(scene, VIEW_W - 356, 143, '', 13);
  ui.waveSub = mkText(scene, VIEW_W - 356, 164, '', 11, { color: '#ffe9a8' });
  const startBg = mkPanel(scene, VIEW_W - 176, 146, 90, 36, { fill: GREEN, radius: 10 });
  startBg.setTrackId('hud.startWave').setRole('button').setSurface('hud');
  const startTx = mkText(scene, VIEW_W - 131, 164, t('ui.startWave'), 12, { origin: [0.5, 0.5] });
  ui.statics.push(() => setText(startTx, t('ui.startWave')));
  ui.startWave = { bg: startBg, tx: startTx };
  region({ x: VIEW_W - 176, y: 146, w: 90, h: 36, onClick: (s) => s.callNight() });

  // --- companions: how many follow and how many stay; the panel is a button that switches them all (F does too)
  // 282 wide: the longest English line ("Companions 3 · 2 following · 1 staying") measures 259 px (Frank's note on #37).
  ui.palsBg = mkPanel(scene, VIEW_W - 290, 268, 282, 44, { fill: 0xcfc8b6, radius: 9, borderWidth: 2.5 });
  ui.palsText = mkText(scene, VIEW_W - 149, 280, '', 12, { origin: [0.5, 0.5], color: '#3a2a1e', strokeWidth: 0, depth: 1021 });
  ui.palsHint = mkText(scene, VIEW_W - 149, 298, t('ui.palsHint'), 10, { origin: [0.5, 0.5], color: '#5a4a3a', strokeWidth: 0, depth: 1021 });
  ui.statics.push(() => setText(ui.palsHint, t('ui.palsHint')));
  ui.palsBg.setVisible(false);
  ui.palsText.setVisible(false);
  ui.palsHint.setVisible(false);
  region({ x: VIEW_W - 290, y: 268, w: 282, h: 44, active: () => scene.palTally().n > 0, onClick: (s) => s.toggleAllStances() });

  // --- the leader's health, while one is abroad
  ui.bossBg = mkPanel(scene, VIEW_W / 2 - 190, 30, 380, 30, { fill: 0x2a1c3a, radius: 8 });
  ui.bossText = mkText(scene, VIEW_W / 2, 41, '', 13, { origin: [0.5, 0.5], depth: 1021 });
  ui.bossBar = { x: VIEW_W / 2 - 184, y: 51, w: 368, h: 5 };
  ui.bossBg.setVisible(false);
  ui.bossText.setVisible(false);

  // --- objective bar: which step it is, what to do, and how far along
  mkPanel(scene, 12, 644, 280, 64);
  mkPanel(scene, 20, 654, 44, 44, { fill: YELLOW, radius: 8, borderWidth: 2 });
  ui.goalIcon = mkIcon(scene, 42, 676);
  ui.goalSub = mkText(scene, 72, 650, '', 11, { color: '#ffe9a8', strokeWidth: 2 });
  ui.goalText = mkText(scene, 72, 667, '', 13);
  ui.markerText = mkText(scene, 0, 0, '', 12, { origin: [0.5, 0.5], color: '#ffe9a8' });

  // --- hotbar
  // Twelve slots in the lower row, and the twelve a grown pack adds above them (shown only once the pack has grown).
  mkPanel(scene, BAR_X, BAR_Y, BAR_W, SLOT + 16, { fill: YELLOW, radius: 12 });
  ui.row2Bar = mkPanel(scene, BAR_X, ROW2_Y, BAR_W, SLOT + 16, { fill: YELLOW, radius: 12 });
  ui.row2Bgs = []; // the bar and the slot panels; the icons and counts of the second row are shown by the draw loop
  for (let i = 0; i < INV * 2; i++) {
    const x = BAR_X + 9 + (i % INV) * (SLOT + GAP);
    const y = (i < INV ? BAR_Y : ROW2_Y) + 8;
    const bg = mkPanel(scene, x, y, SLOT, SLOT, { fill: YELLOW_DARK, radius: 9, borderWidth: 2, glint: 0.12, depth: 1001 });
    if (i < INV) mkText(scene, x + 4, y + 1, KEYS[i], 10, { color: '#5a3d12', stroke: '', strokeWidth: 0, depth: 1021 });
    const icon = mkIcon(scene, x + SLOT / 2, y + SLOT / 2 - 2);
    const count = mkText(scene, x + SLOT - 4, y + SLOT - 17, '', 12, { origin: [1, 0], depth: 1021 });
    if (i >= INV) ui.row2Bgs.push(bg);
    ui.slots.push({ x, y, count, icon });
    region({ x, y, w: SLOT, h: SLOT, slot: i, active: i < INV ? undefined : () => scene.player.inv.length > INV, onClick: (s, _x, _y, shift) => s.useSlot(i, shift), onRightClick: (s, _x, _y, shift) => s.dropSlot(i, shift ? 'half' : Infinity) });
  }
  // The armor slot: armor worn here does not take a pack slot. Click it to take the armor off.
  mkPanel(scene, ARMOR_X, ARMOR_Y, SLOT, SLOT, { fill: YELLOW_DARK, radius: 9, borderWidth: 2, glint: 0.12, depth: 1001 });
  label(ARMOR_X + 1, ARMOR_Y - 16, 'ui.armor', 11, { color: '#ffe9a8', strokeWidth: 2, depth: 1021 });
  ui.armorIcon = mkIcon(scene, ARMOR_X + SLOT / 2, ARMOR_Y + SLOT / 2 - 2);
  region({ x: ARMOR_X, y: ARMOR_Y, w: SLOT, h: SLOT, onClick: (s) => s.unequipArmor() });

  // --- crafting: one row per recipe; only the active category's rows are shown
  const tabStep = (CRAFT.w - 12) / RECIPE_CATS.length; // the tabs share the panel's width, however many there are
  const tabW = tabStep - 2;
  RECIPE_CATS.forEach(([id], i) => {
    const x = CRAFT.x + 6 + i * tabStep;
    const tab = mkPanel(scene, x, CRAFT.y, tabW, 26, { fill: BLUE_DARK, radius: 8, borderWidth: 2.5, depth: 1002 });
    label(x + tabW / 2, CRAFT.y + 13, `cat.${id}`, 11, { origin: [0.5, 0.5] });
    ui.tabs.push({ x, y: CRAFT.y, w: tabW, h: 26, bg: tab });
    region({ x, y: CRAFT.y, w: tabW, h: 26, onClick: (s) => { s.craftCat = i; } });
  });
  const maxRows = Math.max(...RECIPE_CATS.map(([id]) => RECIPES.filter((r) => r.cat === id).length));
  ui.craftParts = [mkPanel(scene, CRAFT.x, CRAFT.y + 30, CRAFT.w, CRAFT.top + maxRows * CRAFT.rowH + 8, { fill: BLUE, radius: 12 })];
  ui.craftParts.push(label(CRAFT.x + 14, CRAFT.y + 37, 'ui.crafting', 13, { color: '#dbe9ff' }));
  const rowIndex = {};
  RECIPES.forEach((r) => {
    const cat = RECIPE_CATS.findIndex(([id]) => id === r.cat);
    const j = rowIndex[cat] ?? 0; // rows of the active category always start at the top of the panel
    rowIndex[cat] = j + 1;
    const y = CRAFT.y + 30 + CRAFT.top - 6 + j * CRAFT.rowH;
    const rowBg = mkPanel(scene, CRAFT.x + 8, y, CRAFT.w - 16, CRAFT.rowH - 4, { fill: BLUE_ROW, radius: 8, borderWidth: 2, glint: 0.25, depth: 1001 });
    const icon = mkIcon(scene, CRAFT.x + 30, y + (CRAFT.rowH - 4) / 2);
    const nameT = mkText(scene, CRAFT.x + 56, y + 2, ITEMS[r.id].name, 13);
    ui.statics.push(() => setText(nameT, ITEMS[r.id].name));
    const costT = mkText(scene, CRAFT.x + 56, y + 18, '', 11, { strokeWidth: 2 });
    const btn = mkPanel(scene, CRAFT.x + CRAFT.w - 70, y + 5, 62, 24, { fill: GREEN, radius: 7, borderWidth: 2, glint: 0.3, depth: 1002 });
    const btnT = label(CRAFT.x + CRAFT.w - 39, y + 17, 'ui.craft', 12, { origin: [0.5, 0.5], depth: 1021 });
    // A recipe that needs a station shows the station's name on its button instead of "Craft".
    const techT = mkText(scene, CRAFT.x + CRAFT.w - 39, y + 17, '', 10, { origin: [0.5, 0.5], depth: 1021 });
    const parts = [rowBg, icon, nameT, costT, btn, btnT, techT];
    ui.craftParts.push(...parts);
    ui.rows.push({ r, cat, parts, icon, costT, btn, btnT, state: '' });
    region({ x: CRAFT.x + 8, y, w: CRAFT.w - 16, h: CRAFT.rowH - 4, active: () => scene.craftCat === cat && ui.showCraft, onClick: (s) => s.craft(r) });
  });

  // --- chest panel (hidden until a chest is opened)
  const chestBg = mkPanel(scene, CHEST.x, CHEST.y, CHEST.w, CHEST.h, { fill: GREEN, radius: 12, depth: 1004 });
  const chestTitle = label(CHEST.x + 14, CHEST.y + 7, 'item.chest', 15, { depth: 1021 });
  const chestHint = label(CHEST.x + CHEST.w / 2, CHEST.y + CHEST.h - 22, isTouch() ? 'ui.chestHint.touch' : 'ui.chestHint', 11, { origin: [0.5, 0], depth: 1021 });
  ui.chestParts.push(chestBg, chestTitle, chestHint);
  for (let j = 0; j < 9; j++) {
    const x = CHEST.x + 22 + (j % 3) * 62;
    const y = CHEST.y + 36 + Math.floor(j / 3) * 62;
    const bg = mkPanel(scene, x, y, SLOT, SLOT, { fill: GREEN_DARK, radius: 9, borderWidth: 2, glint: 0.12, depth: 1005 });
    const icon = mkIcon(scene, x + SLOT / 2, y + SLOT / 2 - 2, 1006);
    const count = mkText(scene, x + SLOT - 4, y + SLOT - 17, '', 12, { origin: [1, 0], depth: 1021 });
    ui.chestSlots.push({ x, y, count, icon });
    ui.chestParts.push(bg, icon, count);
    region({ x, y, w: SLOT, h: SLOT, active: () => !!scene.openChest, onClick: (s, _x, _y, shift) => {
      const slot = s.openChest?.slots[j];
      if (slot) s.chestTake(j, shift ? Math.ceil(slot.count / 2) : slot.count);
    } });
  }
  for (const part of ui.chestParts) part.setVisible(false);

  // --- floating lines
  ui.info = mkText(scene, VIEW_W / 2, INFO_Y, '', 14, { origin: [0.5, 0], depth: 1030 });
  // The menu a finger held on a pack slot opens over it, and the stack dragged out of the pack.
  ui.menuPanel = mkPanel(scene, 0, 0, 112, 104, { radius: 10, depth: 1035 }).setVisible(false);
  ui.menuRows = [0, 1, 2].map(() => mkText(scene, 0, 0, '', 14, { origin: [0.5, 0.5], depth: 1036 }).setVisible(false));
  ui.dragIcon = mkIcon(scene, 0, 0, 1040);
  ui.dragCount = mkText(scene, 0, 0, '', 12, { origin: [1, 0], depth: 1041 });
  ui.toastText = mkText(scene, VIEW_W / 2, TOAST_Y, '', 15, { origin: [0.5, 0], depth: 1031 }).setAlpha(0);
  ui.bannerTitle = mkText(scene, VIEW_W / 2, 118, '', 34, { origin: [0.5, 0], strokeWidth: 6, depth: 1032 }).setAlpha(0);
  ui.bannerSub = mkText(scene, VIEW_W / 2, 162, '', 15, { origin: [0.5, 0], depth: 1032 }).setAlpha(0);
  ui.fps = mkText(scene, VIEW_W - 12, VIEW_H - 20, '', 11, { origin: [1, 0], mono: true, color: '#ffe9a8', strokeWidth: 2 });
  ui.ammoText = mkText(scene, BAR_X + BAR_W - 6, AMMO_Y, '', 12, { origin: [1, 0], color: '#ffe9a8', depth: 1021 }).setVisible(false);
  label(VIEW_W / 2, 10, isTouch() ? 'ui.keys.touch' : 'ui.keys', 11, { origin: [0.5, 0], color: '#ffe9a8', strokeWidth: 2 }).setAlpha(0.85);

  ui.gfx = scene.add.graphics().setDepth(1003);
  scene.hudRoot.add(ui.gfx);
  // The gamepad's pointer is drawn over the dialogs too. A container draws its children in the order they were added
  // (a dialog is added after this), so the pointer is the one child with a stacking index of its own.
  ui.padGfx = scene.add.graphics().setDepth(1200);
  scene.hudRoot.add(ui.padGfx);
  ui.padGfx.setZIndex(1);

  // --- a pool of floating numbers for damage
  ui.pops = Array.from({ length: 16 }, () => mkText(scene, 0, 0, '', 18, { origin: [0.5, 0.5], depth: 1035, strokeWidth: 4 }).setVisible(false));
}

/** Rewrite every fixed label after the language changed. */
export function refreshTexts(scene) {
  for (const f of scene.ui.statics) f();
}

export function updateUi(scene, now) {
  const ui = scene.ui;
  const p = scene.player;
  const g = ui.gfx;
  g.clear();

  // meters
  const values = [(p.hp * 100) / scene.maxHp(), p.hunger];
  ui.meters.forEach((m, i) => {
    const v = Math.max(0, Math.min(100, values[i]));
    if (v > 0) {
      g.fillStyle(m.color, 1).fillRoundedRect(89, m.y + 3, Math.max(8, 110 * (v / 100)), 12, 5);
      g.fillStyle(0xffffff, 0.28).fillRoundedRect(91, m.y + 4, Math.max(6, 106 * (v / 100)), 4, 2);
    }
    setText(m.value, String(Math.round(v)));
    m.value.setAlpha(v < 25 && Math.sin(now * 0.01) > 0 ? 0.45 : 1);
  });

  // level and experience
  const need = xpForLevel(scene.level);
  setText(ui.levelText, `${t('ui.level')} ${scene.level}`);
  if (scene.xp > 0) g.fillStyle(0x9a7cf0, 1).fillRoundedRect(ui.xpBar.x, ui.xpBar.y, Math.max(4, ui.xpBar.w * Math.min(1, scene.xp / need)), ui.xpBar.h, 3);
  setText(ui.xpText, scene.level >= LEVEL_CAP ? 'MAX' : `${scene.xp}/${need}`);

  // the coming wave, or the one being fought
  const night = scene.phase === 'night';
  const secs = Math.ceil(scene.timeToNight());
  setText(ui.waveText, night ? t('ui.waveNow', { n: scene.wave, left: scene.waveLeft() }) : t('ui.waveNext', { n: scene.wave + 1, time: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` }));
  setText(ui.waveSub, night ? t('ui.waveSubNight') : t('ui.waveSize', { n: waveSize(scene.wave + scene.waveBase + 1), rifts: scene.rifts.length || RIFTS }));
  ui.startWave.bg.setVisible(!night);
  ui.startWave.tx.setVisible(!night);
  // the leader
  const boss = scene.leaderInfo();
  ui.bossBg.setVisible(!!boss);
  ui.bossText.setVisible(!!boss);
  if (boss) {
    setText(ui.bossText, t('ui.leader', { n: boss.lvl }));
    g.fillStyle(0x4a3a5a, 1).fillRoundedRect(ui.bossBar.x, ui.bossBar.y, ui.bossBar.w, ui.bossBar.h, 2);
    g.fillStyle(0xb06cff, 1).fillRoundedRect(ui.bossBar.x, ui.bossBar.y, Math.max(4, ui.bossBar.w * Math.min(1, boss.hp / boss.max)), ui.bossBar.h, 2);
  }
  // companions
  const pals = scene.palTally();
  ui.palsBg.setVisible(pals.n > 0);
  ui.palsText.setVisible(pals.n > 0);
  ui.palsHint.setVisible(pals.n > 0);
  if (pals.n > 0) setText(ui.palsText, t(pals.hungry > 0 ? 'ui.palsHungry' : 'ui.pals', pals));
  // arrows left, while a bow is in hand
  const bow = scene.handTool();
  if (bow?.ammo) setText(ui.ammoText, t('ui.ammo', { n: scene.countItem(bow.ammo) }));
  ui.ammoText.setVisible(!!bow?.ammo);

  // day bar: three segments with the real phase lengths, and a marker
  const b = ui.bar;
  for (const ph of PHASES) {
    g.fillStyle(PHASE_COLOR[ph.id], 1).fillRect(b.x + (ph.from / DAY_LEN) * b.w, b.y, ((ph.to - ph.from) / DAY_LEN) * b.w, b.h);
  }
  g.lineStyle(2, OUT, 1).strokeRect(b.x, b.y, b.w, b.h);
  const mx = b.x + (scene.dayT / DAY_LEN) * b.w;
  g.fillStyle(OUT, 1).fillRect(mx - 2, b.y - 3, 4, b.h + 6);
  g.fillStyle(0xffffff, 1).fillRect(mx - 1, b.y - 2, 2, b.h + 4);
  setText(ui.dayText, t('ui.day', { day: scene.day, phase: t(`phase.${phaseAt(scene.dayT).id}`) }));
  // the weather, and what it turns to at the next dawn
  const wNow = scene.weather;
  const wSecs = Math.ceil(DAY_LEN - scene.dayT);
  setText(ui.weatherText, wNow === scene.weatherNext
    ? t(`weather.${wNow}`)
    : t('ui.weather', { now: t(`weather.${wNow}`), next: t(`weather.${scene.weatherNext}`), time: `${Math.floor(wSecs / 60)}:${String(wSecs % 60).padStart(2, '0')}` }));
  if (ui.weatherNow !== wNow) {
    ui.weatherNow = wNow;
    ui.weatherText.setColor(wNow === 'storm' ? '#ffd76a' : wNow === 'rain' ? '#bfe0ff' : '#ffffff');
  }
  setText(ui.fps, `FPS: ${Math.round(scene.game.loop.actualFps || 0)}`);

  // objective: the step, and where it points
  const view = scene.objectiveView();
  if (view) {
    setText(ui.goalSub, `${view.level ? t(`lvl.${view.level}`) : t('ui.objective')} ${Math.min(view.index + 1, view.total)}/${view.total}`);
    setText(ui.goalText, view.need > 1 ? `${view.title}  ${view.n}/${view.need}` : view.title);
    setIcon(scene, ui.goalIcon, view.icon, 42, 676, 34);
  } else if (scene.levelId) {
    // A level that is won and being played on: no step is left.
    setText(ui.goalSub, t(`lvl.${scene.levelId}`));
    setText(ui.goalText, t('won.done'));
  }
  drawObjectiveMarker(scene, g, now);
  const pulse = Math.sin(now * 0.009) > 0;
  const wantCat = view?.recipe ? RECIPE_CATS.findIndex(([id]) => id === RECIPES.find((r) => r.id === view.recipe)?.cat) : -1;

  // hotbar
  const grown = p.inv.length > INV;
  ui.row2Bar.setVisible(grown);
  // The lines that sit just above the pack move up with its second row.
  ui.toastText.y = grown ? TOAST_Y - (SLOT + GAP) : TOAST_Y;
  ui.info.y = grown ? INFO_Y - (SLOT + GAP) : INFO_Y;
  ui.ammoText.y = grown ? AMMO_Y - (SLOT + GAP) : AMMO_Y;
  ui.row2Bgs.forEach((bg, k) => bg.setVisible(p.inv.length > INV + k)); // only the slots the pack has
  for (let i = 0; i < p.inv.length; i++) {
    const s = ui.slots[i];
    const slot = p.inv[i];
    if (!slot) {
      setText(s.count, '');
      s.icon.setVisible(false);
      s.count.setAlpha(1);
      continue;
    }
    const def = ITEMS[slot.itemId];
    setIcon(scene, s.icon, def.icon, s.x + SLOT / 2, s.y + SLOT / 2 - 2, SLOT - 8);
    setText(s.count, slot.count > 1 ? String(slot.count) : '');
    // A stack dragged out of its slot is shown where it is being dragged to, and left faint in the slot.
    const away = !!scene.press?.moved && scene.press.i === i;
    s.icon.setAlpha(away ? 0.3 : 1);
    s.count.setAlpha(away ? 0.3 : 1);
    if (def.tool) {
      const ratio = Math.max(0, slot.durability01);
      g.fillStyle(0x3a2a1e, 0.9).fillRect(s.x + 6, s.y + SLOT - 7, SLOT - 12, 3);
      g.fillStyle(ratio > 0.5 ? 0x9be05a : ratio > 0.25 ? 0xffd24a : 0xff5a3c, 1).fillRect(s.x + 6, s.y + SLOT - 7, (SLOT - 12) * ratio, 3);
    }
  }
  // armor slot: what is worn, and how much of it is left
  if (p.armor) {
    setIcon(scene, ui.armorIcon, ITEMS[p.armor.itemId].icon, ARMOR_X + SLOT / 2, ARMOR_Y + SLOT / 2 - 2, SLOT - 8);
    const left = Math.max(0, p.armor.durability01);
    g.fillStyle(0x3a2a1e, 0.9).fillRect(ARMOR_X + 6, ARMOR_Y + SLOT - 7, SLOT - 12, 3);
    g.fillStyle(left > 0.5 ? 0x9be05a : left > 0.25 ? 0xffd24a : 0xff5a3c, 1).fillRect(ARMOR_X + 6, ARMOR_Y + SLOT - 7, (SLOT - 12) * left, 3);
  } else ui.armorIcon.setVisible(false);
  // the menu a finger held on a pack slot opens over it: drop one, half or all
  const menu = scene.slotMenu && p.inv[scene.slotMenu.i] ? scene.slotMenu : null;
  ui.menuPanel.setVisible(!!menu);
  ui.menuRows.forEach((tx, k) => {
    tx.setVisible(!!menu);
    if (!menu) return;
    tx.setPosition(menu.x + menu.w / 2, menu.y + 7 + k * menu.rowH + menu.rowH / 2);
    setText(tx, t(`menu.drop${menu.rows[k][0].toUpperCase()}${menu.rows[k].slice(1)}`));
  });
  // a stack dragged out of the pack follows the pointer
  const drag = scene.press?.moved && p.inv[scene.press.i] ? scene.press : null;
  if (drag) {
    const dragged = p.inv[drag.i];
    setIcon(scene, ui.dragIcon, ITEMS[dragged.itemId].icon, drag.x, drag.y, SLOT - 4);
    ui.dragCount.setPosition(drag.x + 20, drag.y + 8);
    setText(ui.dragCount, dragged.count > 1 ? String(dragged.count) : '');
  } else {
    ui.dragIcon.setVisible(false);
    setText(ui.dragCount, '');
  }
  if (p.hand >= 0) g.lineStyle(4, 0xffffff, 1).strokeRoundedRect(ui.slots[p.hand].x - 1, ui.slots[p.hand].y - 1, SLOT + 2, SLOT + 2, 9);
  if (view?.slot && pulse) {
    const i = p.inv.findIndex((s) => s && s.itemId === view.slot);
    if (i >= 0) g.lineStyle(4, 0xffe066, 1).strokeRoundedRect(ui.slots[i].x - 1, ui.slots[i].y - 1, SLOT + 2, SLOT + 2, 9);
  }
  if (scene.placing) {
    const i = p.inv.findIndex((s) => s && s.id === scene.placing);
    if (i >= 0) g.lineStyle(4, 0x8ff06a, 1).strokeRoundedRect(ui.slots[i].x - 1, ui.slots[i].y - 1, SLOT + 2, SLOT + 2, 9);
  }

  // crafting
  const tech = scene.techLevel();
  for (const part of ui.craftParts) part.setVisible(ui.showCraft);
  ui.tabs.forEach((tab, i) => tab.bg.setFillStyle(i === scene.craftCat ? BLUE : i === wantCat && pulse ? YELLOW : BLUE_DARK, 1));
  for (const row of ui.rows) {
    const on = ui.showCraft && row.cat === scene.craftCat;
    for (const part of row.parts) part.setVisible(on);
    if (!on) continue;
    const r = row.r;
    const why = scene.whyNotCraft(r);
    const cost = Object.entries(r.cost).map(([id, n]) => `${ITEMS[id].name}${Math.min(scene.countItem(id), 99)}/${n}`).join(' ');
    setText(row.costT, cost);
    row.parts[0].setFillStyle(r.id === view?.recipe && pulse ? 0xffe08a : BLUE_ROW, 1);
    const state = why === 'tech' ? 'tech' : why === 'cost' ? 'cost' : why === 'full' ? 'full' : 'ok';
    if (state !== row.state) {
      row.state = state;
      row.costT.setColor(state === 'cost' ? '#ffd0c0' : state === 'ok' ? '#eaffd8' : '#e8ecf5');
      row.btn.setFillStyle(state === 'ok' ? GREEN : 0x8a94a8, 1);
    }
    setIcon(scene, row.icon, ITEMS[r.id].icon, CRAFT.x + 30, row.parts[0].y + (CRAFT.rowH - 4) / 2, 30);
    const locked = r.tech > tech;
    row.btnT.setVisible(!locked);
    row.parts[6].setVisible(locked);
    if (locked) setText(row.parts[6], t(`tech.${r.tech}`));
  }

  // chest
  const chest = scene.openChest;
  for (const part of ui.chestParts) part.setVisible(!!chest);
  if (chest) {
    ui.chestSlots.forEach((s, j) => {
      const slot = chest.slots[j];
      if (!slot) {
        setText(s.count, '');
        s.icon.setVisible(false);
        return;
      }
      setIcon(scene, s.icon, ITEMS[slot.itemId].icon, s.x + SLOT / 2, s.y + SLOT / 2 - 2, SLOT - 8);
      setText(s.count, slot.count > 1 ? String(slot.count) : '');
    });
  }

  // info line: fishing and placing only. What the pointer is over is a tooltip, next to the pointer.
  let info = '';
  if (scene.fishing) info = scene.fishing.state === 'bite' ? t('ui.bite') : t('ui.fishing');
  else if (scene.placing) {
    const gnd = scene.cam25.screenToGround(scene.mouse.x, scene.mouse.y, 0, scene.tmp2);
    const why = scene.whyNot(scene.placing, Math.floor(gnd.x / 40), Math.floor(gnd.y / 40));
    info = why || t(isTouch() ? 'ui.place.touch' : 'ui.place', { name: STRUCTURES[scene.placing].name });
  }
  setText(ui.info, info);
  ui.info.setColor(scene.fishing?.state === 'bite' ? '#ffe066' : TXT);

  // A pack slot under the pointer: the tooltip sits against the slot.
  const over = ui.hover?.slot !== undefined && p.inv[ui.hover.slot] ? ui.hover.slot : -1;
  if (over !== ui.tipSlot) {
    ui.tipSlotOff?.();
    ui.tipSlotOff = null;
    ui.tipSlot = over;
    if (over >= 0) {
      const s = ui.slots[over];
      ui.tipSlotOff = ui.tips.registerTarget({
        id: 'nightfall.slot',
        bounds: () => ({ x: s.x, y: s.y, width: SLOT, height: SLOT }),
        tooltip: () => slotTip(scene, over),
        enabled: () => !scene.modal && scene.ui.hover?.slot === over && !!scene.player.inv[over],
      });
    }
  }

  // damage numbers: pop up from the blow, drift, fade
  for (let i = 0; i < ui.pops.length; i++) {
    const tx = ui.pops[i];
    const pop = scene.pops[i];
    if (!pop) {
      if (tx.visible) tx.setVisible(false);
      continue;
    }
    scene.cam25.worldToScreen(pop.x, pop.y, pop.z + pop.t * 46, scene.pt2);
    const k = pop.t / 0.9;
    setText(tx, pop.text);
    if (tx._c !== pop.color) {
      tx._c = pop.color;
      tx.setColor(`#${pop.color.toString(16).padStart(6, '0')}`);
    }
    tx.setVisible(true).setPosition(scene.pt2.x, scene.pt2.y).setAlpha(k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
    const sc = (pop.big ? 1.5 : 1.1) * (k < 0.12 ? 0.6 + k * 5 : 1.2 - Math.min(0.2, k - 0.12));
    tx.setScale(sc);
  }

  // a red frame when hurt, and a faint pulsing one when nearly dead
  const edge = Math.max(scene.hurtFlash * 0.34, p.hp < 25 && !p.dead ? 0.12 + 0.08 * Math.sin(now * 0.008) : 0);
  if (edge > 0.01) {
    const d = 28;
    g.fillStyle(0xd9281e, edge);
    g.fillRect(0, 0, VIEW_W, d);
    g.fillRect(0, VIEW_H - d, VIEW_W, d);
    g.fillRect(0, d, d, VIEW_H - d * 2);
    g.fillRect(VIEW_W - d, d, d, VIEW_H - d * 2);
  }

  // Whatever the pointer is on and can click lights up: a dialog's button, or a button of the HUD. The pad's pointer
  // is a pointer like any other; a finger has nothing to hover with, so a touch gets no ring. `lit` is what the
  // probe reads.
  const pg = ui.padGfx;
  pg.clear();
  const pad = scene.pad;
  const mouse = scene.mouse;
  const point = pad?.active ? pad.cursor : mouse.inside && !mouse.touch ? mouse : null;
  let lit = null;
  if (point && scene.modal) lit = (scene.modal.buttons ?? []).find((q) => point.x >= q.x && point.x <= q.x + q.w && point.y >= q.y && point.y <= q.y + q.h) ?? null;
  // (A region that only keeps a click from reaching the ground behind it does nothing when hovered.)
  else if (point) lit = ui.regions.findLast((q) => point.x >= q.x && point.x <= q.x + q.w && point.y >= q.y && point.y <= q.y + q.h && (!q.active || q.active()) && (q.onClick || q.onRightClick || q.slot !== undefined)) ?? null;
  ui.lit = lit;
  if (lit) {
    const r = Math.min(lit.r ?? 8, lit.h / 2);
    if (scene.modal) pg.fillStyle(0xffffff, 0.26).fillRoundedRect(lit.x + 3, lit.y + 3, lit.w - 6, lit.h - 6, Math.max(1, r - 3)); // a dialog's button washes lighter
    pg.lineStyle(3, 0xffe066, 1).strokeRoundedRect(lit.x - 2, lit.y - 2, lit.w + 4, lit.h + 4, r + 2);
  }
  if (pad?.active) {
    const k = pad.rt ? 1.3 : 1.5; // pressed: a little smaller, as a button goes in
    const pts = PAD_ARROW.map(([ax, ay]) => ({ x: pad.cursor.x + ax * k, y: pad.cursor.y + ay * k }));
    pg.fillStyle(0x000000, 0.35).fillPoints(pts.map((q) => ({ x: q.x + 2, y: q.y + 3 })), true);
    pg.fillStyle(0xffffff, 1).fillPoints(pts, true);
    pg.lineStyle(2.5, OUT, 1).strokePoints(pts, true);
  }

  if (scene.showDigest && now - (scene.lastDigestAt ?? -1e9) > 500) {
    scene.lastDigestAt = now;
    scene.refreshDigest();
  }
}

// ======================================================================= pointer

/** A tap while the menu over a pack slot is open: on a row it does what the row says, anywhere else it only closes the menu. */
export function uiMenuTap(scene, menu, x, y) {
  const row = Math.floor((y - menu.y - 7) / menu.rowH);
  if (x >= menu.x && x <= menu.x + menu.w && row >= 0 && row < menu.rows.length) {
    const which = menu.rows[row];
    scene.dropSlot(menu.i, which === 'one' ? 1 : which === 'half' ? 'half' : Infinity);
    return true;
  }
  return false;
}

export function uiPointerDown(scene, x, y, left, touch = false, shift = false) {
  const regions = scene.ui.regions;
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
    if (r.active && !r.active()) continue;
    // A right-click only counts on a region that has a right-click action (the hotbar: drop the stack, or half of it
    // with Shift); anywhere else it falls through to the world, where it cancels placing or closes the chest.
    if (!left) {
      if (!r.onRightClick) return false;
      if (r.slot !== undefined) scene.packHint();
      r.onRightClick(scene, x, y, shift);
      return true;
    }
    if (r.slot !== undefined && scene.player.inv[r.slot]) {
      // A slot acts when the pointer is lifted: a click uses what is in it, a drag out of it puts it down on the
      // ground (see onPointerUp).
      scene.press = { r, i: r.slot, x0: x, y0: y, x, y, moved: false };
      scene.packHint();
      if (touch) {
        // A finger has no right button: holding the slot opens a menu over it.
        scene.hold = { r, x, y, fired: false, timer: setTimeout(() => {
          if (scene.hold?.r !== r || scene.press?.moved) return;
          scene.hold.fired = true;
          scene.openSlotMenu(r.slot);
        }, HOLD_MS) };
      }
      return true;
    }
    r.onClick?.(scene, x, y, shift);
    return true;
  }
  return false;
}

export function uiPointerMove(scene, x, y) {
  const regions = scene.ui.regions;
  scene.ui.hover = null;
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
    if (r.active && !r.active()) continue;
    scene.ui.hover = r;
    return true;
  }
  return false;
}

// ======================================================================= banners, toasts, modals

export function showBanner(scene, title, sub) {
  const ui = scene.ui;
  setText(ui.bannerTitle, title);
  setText(ui.bannerSub, sub);
  ui.bannerTitle.setAlpha(1);
  ui.bannerSub.setAlpha(1);
  scene.tweens.spring({ from: 92, to: 118, stiffness: 220, damping: 14, owner: ui.bannerTitle, onUpdate: (v) => { ui.bannerTitle.y = v; ui.bannerSub.y = v + 44; } });
  scene.tweens.to({
    from: 1, to: 0, durationMs: 700, delayMs: 3000, owner: ui.bannerTitle,
    onUpdate: (v) => { ui.bannerTitle.setAlpha(v); ui.bannerSub.setAlpha(v); },
  });
}

export function showToast(scene, message, ms = 1900) {
  const t = scene.ui.toastText;
  setText(t, message);
  t.setAlpha(1);
  scene.tweens.to({ from: 1, to: 0, durationMs: 500, delayMs: ms, owner: t, onUpdate: (v) => t.setAlpha(v) });
}

/** The text of a dialog in the current language. */
/** The width of a string in the dialogs' 15 px bold text: measured with the browser's own font where there is one, and
 *  estimated otherwise (Latin letters about 8.4 px, CJK glyphs 15 px). The estimate runs narrow on wide system fonts. */
const glyphW = new Map();
let measure = null;
function textW(s) {
  if (measure === null) {
    try {
      const ctx = globalThis.document?.createElement('canvas').getContext('2d');
      if (ctx) ctx.font = `bold 15px ${FONT}`;
      measure = ctx ?? false;
    } catch { measure = false; }
  }
  let n = 0;
  for (const ch of s) {
    let w = glyphW.get(ch);
    if (w === undefined) {
      w = measure ? measure.measureText(ch).width : ch.codePointAt(0) > 0x2e7f ? 15 : 8.4;
      glyphW.set(ch, w);
    }
    n += w;
  }
  return n;
}

/** Break a help line into pieces that fit `width` px of 15 px bold text. A last line is not left with a word or two. */
const NO_LINE_START = '，。、；：！？）」』】》〉”’…·'; // Chinese punctuation that does not begin a line
const SHORT_LAST = 60; // a last line shorter than this takes a word (or two characters) down from the line above
function wrapLine(text, width) {
  const w = textW;
  const words = [];
  for (const word of text.split(/(?<=\s)/)) {
    if (w(word) <= width) { words.push(word); continue; }
    let part = ''; // a run without spaces (Chinese): cut it by width
    const chars = [...word];
    for (let k = 0; k < chars.length; k++) {
      const ch = chars[k];
      if (w(part + ch) > width) {
        // The character before closing punctuation goes down with it, so that no line begins with a full stop.
        const rest = [...part];
        let carry = NO_LINE_START.includes(ch) && rest.length > 1 ? rest.pop() : '';
        if (w(chars.slice(k).join('')) < SHORT_LAST && rest.length > 4) carry = rest.splice(-2).join('') + carry;
        words.push(rest.join(''));
        part = carry;
      }
      part += ch;
    }
    if (part) words.push(part);
  }
  const out = [];
  let line = '';
  for (const word of words) {
    if (line && w(line + word) > width) { out.push(line.trimEnd()); line = word.trimStart(); } else line += word;
  }
  if (line.trim()) out.push(line.trimEnd());
  // The same for text with spaces: a short last line takes the word before it down (when there is one to take).
  const last = out[out.length - 1];
  const prev = out[out.length - 2];
  if (out.length >= 2 && w(last) < SHORT_LAST && prev.includes(' ')) {
    const cut = prev.lastIndexOf(' ');
    if (prev.slice(0, cut).includes(' ')) {
      out[out.length - 2] = prev.slice(0, cut);
      out[out.length - 1] = `${prev.slice(cut + 1)} ${last}`;
    }
  }
  return out;
}

/** Split paragraphs (each an array of lines) into `n` columns that are as even in height as may be, each starting
 *  with a paragraph. Returns the columns. */
function splitParas(paras, n) {
  let best = null;
  const walk = (start, left, acc) => {
    if (left === 1) {
      const cols = [...acc, paras.slice(start)];
      const tallest = Math.max(...cols.map((c) => c.reduce((sum, p) => sum + p.length, 0)));
      if (!best || tallest < best.tallest) best = { tallest, cols };
      return;
    }
    for (let k = start + 1; k <= paras.length - (left - 1); k++) walk(k, left - 1, [...acc, paras.slice(start, k)]);
  };
  walk(0, n, []);
  return best.cols;
}

/** The pages a dialog steps back from (Escape, or the gamepad's cancel). */
export const BACK_KINDS = ['settings', 'help', 'levels', 'maps', 'confirm'];

function modalContent(scene, kind) {
  if (kind === 'title') {
    // The main menu: what there is to go on with, a way to start over, and the way to everything else.
    const held = scene.started; // opened from pause: the run in hand comes first
    const save = held ? null : scene.savedRun();
    const on = held || !!save;
    return {
      // 700 px: the longest English line is about 650 px, and it used to poke out of a 620-wide dialog.
      heading: t('title.heading'), w: 700, lines: [1, 2, 3, 4].map((i) => t(i === 2 && isTouch() ? 'title.2.touch' : `title.${i}`)), lang: t('title.lang'),
      menu: [
        { text: held ? t('menu.resume') : t('menu.continue'), sub: held ? t('menu.inHand') : save ? t('menu.saved', { day: save.day, lv: save.level, map: scene.mapName(save.mapId) }) : t('menu.noSaveYet'), fill: on ? GREEN : LOCKED, onClick: () => scene.continueRun() },
        { text: t('menu.new'), sub: t('menu.newSub', { map: scene.mapName(scene.mapId) }), fill: on ? PLAIN : GREEN, onClick: () => scene.newGame() },
        { text: t('menu.campaign'), sub: t('menu.campaignSub', { done: scene.levelsDone().length, total: LEVELS.length }), fill: PLAIN, onClick: () => openModal(scene, 'levels', 'title') },
        { text: t('menu.free'), sub: t('menu.freeSub'), fill: PLAIN, onClick: () => openModal(scene, 'maps', 'title') },
        { text: t('menu.settings'), fill: PLAIN, onClick: () => openModal(scene, 'settings', 'title') },
        { text: t('menu.help'), fill: PLAIN, onClick: () => openModal(scene, 'help', 'title') },
      ],
    };
  }
  if (kind === 'levels') {
    return { heading: t('levels.heading'), lines: [t('levels.1')], button: t('ui.back'), levels: true };
  }
  if (kind === 'maps') {
    return { heading: t('maps.heading'), lines: [t('maps.1')], button: t('ui.back'), maps: true };
  }
  if (kind === 'confirm') {
    // What is about to be given up is said in the lines; the way back is the chip in the corner.
    return {
      heading: t('confirm.heading'), lines: scene.confirm?.lines ?? [], button: t('confirm.yes'), act: () => scene.confirm?.act?.(),
      chips: [{ text: t('ui.back'), right: true, onClick: () => scene.modalBack() }],
    };
  }
  if (kind === 'pause') {
    return {
      heading: t('pause.heading'), lines: [1, 2, 3].map((i) => t(`pause.${i}`)), button: t('pause.resume'),
      chips: [
        { text: t('pause.settings'), onClick: () => openModal(scene, 'settings', 'pause') },
        { text: t('menu.title'), x: 16 + 104 + 8, onClick: () => scene.toLevels() }, // the way back to the main menu
        { text: t('title.help'), right: true, onClick: () => openModal(scene, 'help', 'pause') },
      ],
    };
  }
  if (kind === 'settings') {
    // One row per setting: the label, and a button that shows its value and changes it.
    const s = scene.settings;
    const onOff = (v) => t(v ? 'ui.on' : 'ui.off');
    const row = (label, value, onClick) => ({ label, value, onClick });
    // A changed setting redraws the page in place, so the row shows what it now is.
    const again = () => openModal(scene, 'settings', scene.modal?.back ?? 'pause', true);
    const flip = (key) => () => { scene.setSetting(key, !scene.settings[key]); again(); };
    const rows = [
      row(t('settings.sound'), onOff(s.sound), flip('sound')),
      row(t('settings.volume'), t('settings.vol', { n: Math.round((s.volume ?? 1) * 100) }), () => { scene.setSetting('volume', (s.volume ?? 1) <= 0.25 ? 1 : Math.round(((s.volume ?? 1) - 0.25) * 4) / 4); again(); } /* a step down, and back to full from silence */),
      row(t('settings.vibrate'), onOff(s.vibrate), flip('vibrate')),
      row(t('settings.markers'), onOff(s.markers), flip('markers')),
      row(t('settings.language'), t('settings.langName'), () => scene.setLanguage(getLang() === 'zh' ? 'en' : 'zh')),
    ];
    // The saved run is in the player's hands only while one is being played.
    if (scene.started && !scene.levelId) {
      rows.push(row(t('settings.save'), t('settings.saveNow'), () => { scene.saveRun(); scene.toast(t('settings.saved')); }));
      rows.push(row(t('settings.reset'), t('settings.resetDo'), () => { scene.clearSave(); scene.restart(); }));
    }
    // The save can always be carried to another device: with or without a run in hand, there are the levels finished.
    rows.push(row(t('settings.export'), t('settings.exportDo'), () => scene.exportSaveFile()));
    rows.push(row(t('settings.import'), t('settings.importDo'), () => scene.importSaveFile()));
    // The two things a phone wants that are not settings of the game: the whole screen, and a place on the home screen.
    const fullscreenResult = { unsupported: 'pwa.noFullscreen', refused: 'pwa.refused' };
    rows.push(row(t('settings.fullscreen'), onOff(pwa.fullscreen()), () => {
      pwa.toggleFullscreen().then((r) => { if (fullscreenResult[r]) scene.toast(t(fullscreenResult[r])); });
    }));
    const installValue = { done: 'settings.installDone', ready: 'settings.installAdd', howto: 'settings.installHow', no: 'settings.installNo' };
    const installResult = { accepted: 'pwa.added', no: 'pwa.needSite' };
    rows.push(row(t('settings.install'), t(installValue[pwa.installState()]), () => {
      pwa.install().then((r) => { if (installResult[r]) scene.toast(t(installResult[r])); });
    }));
    return { heading: t('settings.heading'), h: 92 + rows.length * 38 + 88, button: t('ui.back'), rows };
  }
  if (kind === 'help') {
    // How to play is the longest text in the game: it is set in columns, each beginning with a paragraph, so that all
    // of it, and the way back, are on screen.
    const w = 1200;
    const pad = 40;
    const gutter = 48;
    const room = VIEW_H - 24 - 182; // the lines that fit between the heading and the button
    let best = null;
    for (const cols of [2, 3]) {
      const colW = (w - 2 * pad - (cols - 1) * gutter) / cols;
      const paras = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((i) => wrapLine(t(`help.${i}`), colW - 6));
      const split = splitParas(paras, cols);
      const per = Math.max(...split.map((c) => c.reduce((sum, p) => sum + p.length, 0)));
      const gap = Math.min(26, Math.floor(room / per));
      const count = (c) => c.reduce((sum, p) => sum + p.length, 0);
      const starts = split.map((_, c) => split.slice(0, c).reduce((sum, col) => sum + count(col), 0)); // where each column's lines begin
      if (!best || gap > best.gap) best = { cols, colW, pad, gutter, lines: split.flat(2), starts, per, gap };
      if (gap >= 24) break;
    }
    return { heading: t('help.heading'), w, h: 182 + best.per * best.gap, lines: best.lines, columns: best, gap: best.gap, button: t('ui.back') };
  }
  if (kind === 'won') {
    // A level is finished: the next one is offered, or, after the last, the islands are left to play.
    const next = scene.wonNext ? levelById(scene.wonNext) : null;
    return {
      heading: t('won.heading'),
      lines: [t('won.1', { name: t(`lvl.${scene.levelId}`), day: scene.day, kills: scene.kills }), next ? t('won.2', { name: t(`lvl.${next.id}`) }) : t('won.3')],
      button: next ? t('won.next') : t('won.stay'),
      chips: next
        ? [{ text: t('menu.title'), onClick: () => scene.toLevels() }, { text: t('won.stay'), right: true, onClick: () => scene.stayAfterWin() }]
        : [{ text: t('menu.title'), onClick: () => scene.toLevels() }],
    };
  }
  if (kind === 'down') {
    return {
      heading: t('down.heading'),
      lines: [t('down.1'), t('down.2', { day: scene.day, kills: scene.kills, deaths: scene.deaths })],
      button: t('down.respawn'),
    };
  }
  return {
    heading: t('over.heading'),
    lines: [t('over.1', { day: scene.day, kills: scene.kills }), t('over.2', { min: Math.floor(scene.elapsed / 60), sec: Math.floor(scene.elapsed % 60) }), t('over.3')],
    button: t('over.again'),
  };
}

/**
 * `quiet` redraws a dialog where it stands (a setting was changed) instead of letting it drop in again.
 * `extra` is what a confirmation says and does: { lines, act }.
 */
export function openModal(scene, kind, back = null, quiet = false, extra = null) {
  scene.slotMenu = null;
  scene.press = null;
  if (extra) scene.confirm = extra;
  const was = scene.modal?.kind; // a page redrawn in place is the same page
  closeModal(scene);
  const content = modalContent(scene, kind);
  const w = content.w ?? 620;
  const lines = content.lines ?? [];
  const gap = content.gap ?? (kind === 'title' ? 27 : 30);
  const top = 96 + lines.length * gap + 14; // where what follows the lines begins
  const h = content.h ?? (content.menu ? top + Math.ceil(content.menu.length / 2) * 70 - 12 + 22
    : content.levels ? top + 34 + 92 : content.maps ? top + 34 + 28 + 92 : 340);
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 10;
  const chip = { borderColor: OUT, borderWidth: 2.5, radius: 9, topGlintColor: 0xffffff, topGlintAlpha: 0.3, topGlintHeight: 8 };
  const root = scene.add.container(0, 0).setDepth(1100);
  scene.hudRoot.add(root);
  const scrim = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x070b10, 0.6).setOrigin(0, 0);
  const box = scene.add.container(x, y);
  const t = (cx, cy, value, size, color = TXT, stroke = size > 20 ? 5 : 3) => scene.add.text(cx, cy, value, {
    fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color, resolution: scene.dpr, stroke: OUT_CSS, strokeThickness: stroke,
  }).setOrigin(0.5, 0);
  const bg = scene.add.panel(0, 0, w, h, {
    fillColor: GREY, borderColor: OUT, borderWidth: 4, radius: 18, topGlintColor: 0xffffff, topGlintAlpha: 0.35, topGlintHeight: 16,
  });
  const children = [bg, t(w / 2, 26, content.heading, 36, '#5a3d12')];
  // Lines in columns (How to play): each column is read from the top down, the left one first.
  const cols = content.columns;
  const per = cols ? cols.per : lines.length;
  lines.forEach((line, i) => {
    let col = 0;
    if (cols) while (col + 1 < cols.starts.length && i >= cols.starts[col + 1]) col++;
    const text = t(cols ? cols.pad + col * (cols.colW + cols.gutter) : w / 2, 96 + (i - (cols ? cols.starts[col] : 0)) * gap, line, 15, '#3a2a1e', 0);
    if (cols) text.setOrigin(0, 0);
    children.push(text);
  });
  const buttons = [];
  // What the dialog's own button does (the Enter key goes through the scene's modalAction, which asks the same).
  const act = content.act ?? (kind === 'title' ? () => scene.modalAction() : kind === 'pause' ? () => scene.resume() : kind === 'down' ? () => scene.respawn() : kind === 'over' ? () => scene.restart() : kind === 'won' ? () => scene.nextLevel() : () => scene.modalBack());
  if (content.menu) {
    // The main menu: two columns of large buttons, each with a line that says what it leads to.
    const mw = 310;
    const mh = 58;
    const mg = 12;
    const x0 = (w - 2 * mw - mg) / 2;
    content.menu.forEach((m, i) => {
      const cx = x0 + (i % 2) * (mw + mg);
      const cy = top + Math.floor(i / 2) * (mh + mg);
      const cellBg = scene.add.panel(0, 0, mw, mh, { fillColor: m.fill, borderColor: OUT, borderWidth: 3, radius: 13, topGlintColor: 0xffffff, topGlintAlpha: 0.35, topGlintHeight: 12 });
      const parts = [cellBg, t(mw / 2, m.sub ? 10 : 19, m.text, 19)];
      if (m.sub) parts.push(t(mw / 2, 35, m.sub, 12, '#ffe9a8', 2));
      const cell = scene.add.container(cx, cy, parts);
      cell.setTrackId(`nightfall.title.menu${i}`).setRole('button').setSurface('nightfall.title');
      children.push(cell);
      buttons.push({ x: x + cx, y: y + cy, w: mw, h: mh, r: 13, onClick: m.onClick });
    });
  } else {
    const bw = 230;
    const bh = 52;
    const bx = (w - bw) / 2;
    const by = h - 76;
    const buttonBg = scene.add.panel(0, 0, bw, bh, {
      fillColor: GREEN, borderColor: OUT, borderWidth: 3, radius: 14, topGlintColor: 0xffffff, topGlintAlpha: 0.35, topGlintHeight: 12,
    });
    const button = scene.add.container(bx, by, [buttonBg, t(bw / 2, 16, content.button, 18)]);
    button.setTrackId(`nightfall.${kind}.action`).setRole('button').setSurface(`nightfall.${kind}`);
    children.push(button);
    buttons.push({ x: x + bx, y: y + by, w: bw, h: bh, r: 14, onClick: act });
  }
  // Small buttons in the top corners (settings and help on pause, the way back from a confirmation).
  const cw = 104;
  const ch = 30;
  for (const c of content.chips ?? []) {
    const cx = c.x ?? (c.right ? w - cw - 16 : 16); // `x` places a chip that is neither in the left nor in the right corner
    children.push(scene.add.panel(cx, 16, cw, ch, { ...chip, fillColor: PLAIN }));
    children.push(t(cx + cw / 2, 16 + ch / 2 - 9, c.text, 14, '#3a2a1e', 0));
    buttons.push({ x: x + cx, y: y + 16, w: cw, h: ch, r: 9, onClick: c.onClick });
  }
  // Settings: a label on the left, a button with the value on the right.
  const rw = 200;
  const rh = 32;
  (content.rows ?? []).forEach((row, i) => {
    const ry = 92 + i * 38;
    const rx = w - 40 - rw;
    children.push(t(40, ry + 6, row.label, 16, '#3a2a1e', 0).setOrigin(0, 0));
    children.push(scene.add.panel(rx, ry, rw, rh, { ...chip, fillColor: YELLOW }));
    children.push(t(rx + rw / 2, ry + rh / 2 - 9, row.value, 14, '#3a2a1e', 0));
    buttons.push({ x: x + rx, y: y + ry, w: rw, h: rh, r: 9, onClick: row.onClick });
  });
  // One row of five buttons, each 108 px wide: the levels of the campaign, or the islands of free play.
  const rowOf = (list, top2, fill, text, onClick) => {
    const mw = 108;
    const mh = 34;
    const mg = 8;
    const x0 = (w - (list.length * mw + (list.length - 1) * mg)) / 2;
    list.forEach((item, i) => {
      const cx = x0 + i * (mw + mg);
      children.push(scene.add.panel(cx, top2, mw, mh, { ...chip, fillColor: fill(item) }));
      children.push(t(cx + mw / 2, top2 + mh / 2 - 9, text(item, i), 14, '#3a2a1e', 0));
      buttons.push({ x: x + cx, y: y + top2, w: mw, h: mh, r: 9, onClick: () => onClick(item) });
    });
  };
  if (content.levels) {
    // The campaign. A level not reached yet is grey and says so when clicked; one that is finished is green; the
    // one being played is yellow. A click starts the level: it is one attempt, and is not saved.
    const done = scene.levelsDone();
    rowOf(LEVELS, top,
      (l) => (l.id === scene.levelId ? YELLOW : done.includes(l.id) ? DONE : !scene.levelOpen(l.id) ? LOCKED : PLAIN),
      (l, i) => `${i + 1} ${word(`lvl.${l.id}`)}`,
      (l) => scene.setLevel(l.id, true));
  }
  if (content.maps) {
    // Free play: one long run on the island that is clicked, saved as it goes.
    const lang = getLang();
    rowOf(MAPS, top,
      (m) => (m.id === scene.mapId && !scene.levelId ? YELLOW : PLAIN),
      (m) => m.name[lang],
      (m) => scene.newGame(m.id));
    children.push(t(w / 2, top + 46, scene.world.map.blurb[lang], 12, '#5a4a3a', 0));
  }
  if (kind === 'title') {
    // The language: a small switch in the top-right corner.
    const lw = 78;
    const lh = 30;
    const lx = w - lw - 16;
    const ly = 16;
    children.push(scene.add.panel(lx, ly, lw, lh, { ...chip, fillColor: PLAIN }));
    children.push(t(lx + lw / 2, ly + lh / 2 - 9, content.lang, 14, '#3a2a1e', 0));
    buttons.push({ x: x + lx, y: y + ly, w: lw, h: lh, r: 9, onClick: () => scene.setLanguage(getLang() === 'zh' ? 'en' : 'zh') });
  }
  box.add(children);
  root.add([scrim, box]);
  scene.modal = { kind, back, root, buttons };
  if (scene.pad) {
    // A fall or a won level comes while A is being pressed to fight: the dialog waits before it takes that press.
    if (was !== kind && ['down', 'over', 'won'].includes(kind)) scene.pad.armAt = scene.pad.time + PAD_ARM;
    // A dialog that opens under the pad's pointer starts with the pointer on its first button.
    if (was !== kind && scene.pad.active) padSnap(scene, buttons[0]);
  }
  scene.disposeModal = scene.surfaces.register({
    id: `nightfall.${kind}`, band: 'modal', barrier: 'modal',
    onCancel: () => {
      if (kind === 'pause') scene.resume();
      else if (BACK_KINDS.includes(kind)) scene.modalBack();
      return true;
    },
  });
  if (quiet) box.y = y;
  else {
    box.y = y + 46;
    scene.tweens.spring({ from: y + 46, to: y, stiffness: 240, damping: 17, owner: box, onUpdate: (v) => { box.y = v; } });
  }
}

export function closeModal(scene) {
  if (scene.modal) {
    scene.modal.root.destroy(true);
    scene.modal = null;
  }
  if (scene.disposeModal) {
    scene.disposeModal();
    scene.disposeModal = null;
  }
}
