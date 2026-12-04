// HUD for 孤岛守夜 v4, in the chunky outlined-panel style of the reference game: thick dark borders, glossy
// rounded panels in yellow (inventory), blue (crafting), green (storage) and grey (dialogs).
import { FONT, MONO, VIEW_W, VIEW_H } from './config.js';
import { ITEMS, RECIPES, RECIPE_CATS, TECH, STRUCTURES, DAY_LEN, PHASES, phaseAt } from './data.js';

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
const ORANGE = 0xe8963a;
const INV = 12;
const SLOT = 50;
const GAP = 6;
const BAR_W = INV * SLOT + (INV - 1) * GAP + 18;
const BAR_X = Math.round((VIEW_W - BAR_W) / 2);
const BAR_Y = VIEW_H - 68;
const CRAFT = { x: 12, y: 92, w: 272, rowH: 38, top: 36 };
const CHEST = { x: 742, y: 360, w: 226, h: 252 };
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
const PHASE_COLOR = { day: 0xf2d16b, dusk: 0xe8963a, night: 0x3c4f8a };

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

/** The current goal, in the spirit of the reference game's quest bar. */
function objective(scene) {
  const p = scene.player;
  const has = (id) => scene.countItem(id) > 0;
  const built = (id) => scene.structures.some((s) => !s.dead && s.id === id);
  const made = scene.made ?? (scene.made = new Set());
  if (!made.has('axe') && !has('axe') && !has('axe_iron')) return ['捡树枝和燧石，做一把石斧', 'items/axe'];
  if (!made.has('pick') && !has('pick') && !has('pick_iron')) return ['做一把石镐，去采石头', 'items/pick'];
  if (!built('campfire') && !built('firepit')) return ['天黑前生起篝火', 'struct/campfire#0'];
  if (!built('chest')) return ['做个箱子，存放物资', 'struct/chest'];
  if (!built('science')) return ['搭工作台，解锁更多配方', 'struct/science'];
  if (!built('tower_arrow')) return ['造箭塔，夜里守住营地', 'struct/tower_arrow'];
  if (!built('workshop')) return ['建铁匠炉，打造铁器', 'struct/workshop'];
  return ['守住这座岛', 'struct/wall'];
}

export function initUi(scene) {
  const ui = { regions: [], slots: [], rows: [], tabs: [], chestSlots: [], chestParts: [], hover: null, showCraft: true };
  scene.ui = ui;
  scene.hudRoot = scene.add.container(0, 0).setScrollFactor(0).setDepth(1000);
  scene.craftCat = 0;
  const region = (r) => {
    ui.regions.push(r);
    return r;
  };
  const block = (x, y, w, h, active) => region({ x, y, w, h, active });

  // Regions are tested last-added-first, so the big blocking panels go in first.
  block(8, 6, 250, 74);
  block(VIEW_W - 196, 4, 192, 130);
  block(8, CRAFT.y - 4, CRAFT.w + 8, 350, () => ui.showCraft);
  block(BAR_X - 4, BAR_Y - 4, BAR_W + 8, SLOT + 24);

  // --- meters
  mkPanel(scene, 12, 10, 240, 66);
  ui.meters = [['生命', RED, 19], ['饥饿', ORANGE, 45]].map(([label, color, y]) => {
    mkText(scene, 24, y - 1, label, 14);
    mkPanel(scene, 72, y + 2, 128, 14, { fill: 0x3a2a1e, radius: 6, borderWidth: 2, glint: 0, depth: 1001 });
    return { color, y, value: mkText(scene, 240, y - 1, '100', 13, { origin: [1, 0], mono: true }) };
  });

  // --- minimap, day, and the day bar
  mkPanel(scene, VIEW_W - 190, 8, 182, 122, { fill: 0x24333d });
  const map = scene.add.image(VIEW_W - 99, 54, 'minimap').setDepth(1002);
  scene.hudRoot.add(map);
  ui.dayText = mkText(scene, VIEW_W - 99, 94, '第 1 天 · 白天', 14, { origin: [0.5, 0] });
  ui.bar = { x: VIEW_W - 178, y: 115, w: 158, h: 8 };

  // --- right-hand buttons: pause, and the crafting panel on/off
  const button = (y, fill, label, trackId, onClick) => {
    const bg = mkPanel(scene, VIEW_W - 68, y, 56, 56, { fill, radius: 12 });
    bg.setTrackId(trackId).setRole('button').setSurface('hud');
    mkText(scene, VIEW_W - 40, y + 28, label, 22, { origin: [0.5, 0.5] });
    region({ x: VIEW_W - 68, y, w: 56, h: 56, onClick });
  };
  button(140, BLUE, 'II', 'hud.pause', (s) => s.pause());
  button(204, GREEN, '锤', 'hud.craft', (s) => { s.ui.showCraft = !s.ui.showCraft; });

  // --- objective bar
  mkPanel(scene, 12, 652, 268, 50);
  mkPanel(scene, 20, 660, 34, 34, { fill: YELLOW, radius: 8, borderWidth: 2 });
  ui.goalIcon = mkIcon(scene, 37, 677);
  ui.goalText = mkText(scene, 64, 660, '', 13);
  ui.goalSub = mkText(scene, 64, 680, '目标', 11, { color: '#ffe9a8', strokeWidth: 2 });

  // --- hotbar
  mkPanel(scene, BAR_X, BAR_Y, BAR_W, SLOT + 16, { fill: YELLOW, radius: 12 });
  for (let i = 0; i < INV; i++) {
    const x = BAR_X + 9 + i * (SLOT + GAP);
    const y = BAR_Y + 8;
    mkPanel(scene, x, y, SLOT, SLOT, { fill: YELLOW_DARK, radius: 9, borderWidth: 2, glint: 0.12, depth: 1001 });
    mkText(scene, x + 4, y + 1, KEYS[i], 10, { color: '#5a3d12', stroke: '', strokeWidth: 0, depth: 1021 });
    const icon = mkIcon(scene, x + SLOT / 2, y + SLOT / 2 - 2);
    const count = mkText(scene, x + SLOT - 4, y + SLOT - 17, '', 12, { origin: [1, 0], depth: 1021 });
    ui.slots.push({ x, y, count, icon });
    region({ x, y, w: SLOT, h: SLOT, onClick: (s, _x, _y, shift) => s.useSlot(i, shift) });
  }

  // --- crafting: one row per recipe; only the active category's rows are shown
  RECIPE_CATS.forEach(([, name], i) => {
    const x = CRAFT.x + 8 + i * 65;
    const tab = mkPanel(scene, x, CRAFT.y, 61, 26, { fill: BLUE_DARK, radius: 8, borderWidth: 2.5, depth: 1002 });
    mkText(scene, x + 30.5, CRAFT.y + 13, name, 13, { origin: [0.5, 0.5] });
    ui.tabs.push({ x, y: CRAFT.y, w: 61, h: 26, bg: tab });
    region({ x, y: CRAFT.y, w: 61, h: 26, onClick: (s) => { s.craftCat = i; } });
  });
  const maxRows = Math.max(...RECIPE_CATS.map(([id]) => RECIPES.filter((r) => r.cat === id).length));
  ui.craftParts = [mkPanel(scene, CRAFT.x, CRAFT.y + 30, CRAFT.w, CRAFT.top + maxRows * CRAFT.rowH + 8, { fill: BLUE, radius: 12 })];
  ui.craftParts.push(mkText(scene, CRAFT.x + 14, CRAFT.y + 37, '可制作', 13, { color: '#dbe9ff' }));
  const rowIndex = {};
  RECIPES.forEach((r) => {
    const cat = RECIPE_CATS.findIndex(([id]) => id === r.cat);
    const j = rowIndex[cat] ?? 0; // rows of the active category always start at the top of the panel
    rowIndex[cat] = j + 1;
    const y = CRAFT.y + 30 + CRAFT.top - 6 + j * CRAFT.rowH;
    const rowBg = mkPanel(scene, CRAFT.x + 8, y, CRAFT.w - 16, CRAFT.rowH - 4, { fill: BLUE_ROW, radius: 8, borderWidth: 2, glint: 0.25, depth: 1001 });
    const icon = mkIcon(scene, CRAFT.x + 30, y + (CRAFT.rowH - 4) / 2);
    const nameT = mkText(scene, CRAFT.x + 56, y + 2, ITEMS[r.id].name, 13);
    const costT = mkText(scene, CRAFT.x + 56, y + 18, '', 11, { strokeWidth: 2 });
    const btn = mkPanel(scene, CRAFT.x + CRAFT.w - 56, y + 5, 42, 24, { fill: GREEN, radius: 7, borderWidth: 2, glint: 0.3, depth: 1002 });
    const btnT = mkText(scene, CRAFT.x + CRAFT.w - 35, y + 17, '制作', 12, { origin: [0.5, 0.5], depth: 1021 });
    const techT = mkText(scene, CRAFT.x + CRAFT.w - 62, y + 17, '', 11, { origin: [1, 0.5], color: '#ffe08a', depth: 1021 });
    const parts = [rowBg, icon, nameT, costT, btn, btnT, techT];
    ui.craftParts.push(...parts);
    ui.rows.push({ r, cat, parts, icon, costT, btn, state: '' });
    region({ x: CRAFT.x + 8, y, w: CRAFT.w - 16, h: CRAFT.rowH - 4, active: () => scene.craftCat === cat && ui.showCraft, onClick: (s) => s.craft(r) });
  });

  // --- chest panel (hidden until a chest is opened)
  const chestBg = mkPanel(scene, CHEST.x, CHEST.y, CHEST.w, CHEST.h, { fill: GREEN, radius: 12, depth: 1004 });
  const chestTitle = mkText(scene, CHEST.x + 14, CHEST.y + 7, '箱子', 15, { depth: 1021 });
  const chestHint = mkText(scene, CHEST.x + CHEST.w / 2, CHEST.y + CHEST.h - 22, '点击转移 · Shift 转一半 · 右键关闭', 11, { origin: [0.5, 0], depth: 1021 });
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
  ui.info = mkText(scene, VIEW_W / 2, BAR_Y - 30, '', 14, { origin: [0.5, 0], depth: 1030 });
  ui.toastText = mkText(scene, VIEW_W / 2, BAR_Y - 58, '', 15, { origin: [0.5, 0], depth: 1031 }).setAlpha(0);
  ui.bannerTitle = mkText(scene, VIEW_W / 2, 118, '', 34, { origin: [0.5, 0], strokeWidth: 6, depth: 1032 }).setAlpha(0);
  ui.bannerSub = mkText(scene, VIEW_W / 2, 162, '', 15, { origin: [0.5, 0], depth: 1032 }).setAlpha(0);
  ui.fps = mkText(scene, VIEW_W - 12, VIEW_H - 20, '', 11, { origin: [1, 0], mono: true, color: '#ffe9a8', strokeWidth: 2 });
  mkText(scene, 14, VIEW_H - 20, 'WASD 移动 · 左键交互 · 空格动作 · Esc 暂停', 11, { color: '#ffe9a8', strokeWidth: 2 }).setAlpha(0.85);

  ui.gfx = scene.add.graphics().setDepth(1003);
  scene.hudRoot.add(ui.gfx);
}

export function updateUi(scene, now) {
  const ui = scene.ui;
  const p = scene.player;
  const g = ui.gfx;
  g.clear();

  // meters
  const values = [p.hp, p.hunger];
  ui.meters.forEach((m, i) => {
    const v = Math.max(0, Math.min(100, values[i]));
    if (v > 0) {
      g.fillStyle(m.color, 1).fillRoundedRect(73, m.y + 3, Math.max(8, 126 * (v / 100)), 12, 5);
      g.fillStyle(0xffffff, 0.28).fillRoundedRect(75, m.y + 4, Math.max(6, 122 * (v / 100)), 4, 2);
    }
    setText(m.value, String(Math.round(v)));
    m.value.setAlpha(v < 25 && Math.sin(now * 0.01) > 0 ? 0.45 : 1);
  });

  // day bar: three segments with the real phase lengths, and a marker
  const b = ui.bar;
  for (const ph of PHASES) {
    g.fillStyle(PHASE_COLOR[ph.id], 1).fillRect(b.x + (ph.from / DAY_LEN) * b.w, b.y, ((ph.to - ph.from) / DAY_LEN) * b.w, b.h);
  }
  g.lineStyle(2, OUT, 1).strokeRect(b.x, b.y, b.w, b.h);
  const mx = b.x + (scene.dayT / DAY_LEN) * b.w;
  g.fillStyle(OUT, 1).fillRect(mx - 2, b.y - 3, 4, b.h + 6);
  g.fillStyle(0xffffff, 1).fillRect(mx - 1, b.y - 2, 2, b.h + 4);
  setText(ui.dayText, `第 ${scene.day} 天 · ${phaseAt(scene.dayT).name}`);
  setText(ui.fps, `FPS: ${Math.round(scene.game.loop.actualFps || 0)}`);

  // objective
  const [goal, goalIcon] = objective(scene);
  setText(ui.goalText, goal);
  setIcon(scene, ui.goalIcon, goalIcon, 37, 677, 28);

  // hotbar
  for (let i = 0; i < INV; i++) {
    const s = ui.slots[i];
    const slot = p.inv[i];
    if (!slot) {
      setText(s.count, '');
      s.icon.setVisible(false);
      continue;
    }
    const def = ITEMS[slot.itemId];
    setIcon(scene, s.icon, def.icon, s.x + SLOT / 2, s.y + SLOT / 2 - 2, SLOT - 8);
    setText(s.count, slot.count > 1 ? String(slot.count) : '');
    if (def.tool) {
      const ratio = Math.max(0, slot.durability01);
      g.fillStyle(0x3a2a1e, 0.9).fillRect(s.x + 6, s.y + SLOT - 7, SLOT - 12, 3);
      g.fillStyle(ratio > 0.5 ? 0x9be05a : ratio > 0.25 ? 0xffd24a : 0xff5a3c, 1).fillRect(s.x + 6, s.y + SLOT - 7, (SLOT - 12) * ratio, 3);
    }
  }
  if (p.hand >= 0) g.lineStyle(4, 0xffffff, 1).strokeRoundedRect(ui.slots[p.hand].x - 1, ui.slots[p.hand].y - 1, SLOT + 2, SLOT + 2, 9);
  if (scene.placing) {
    const i = p.inv.findIndex((s) => s && s.id === scene.placing);
    if (i >= 0) g.lineStyle(4, 0x8ff06a, 1).strokeRoundedRect(ui.slots[i].x - 1, ui.slots[i].y - 1, SLOT + 2, SLOT + 2, 9);
  }

  // crafting
  const tech = scene.techLevel();
  for (const part of ui.craftParts) part.setVisible(ui.showCraft);
  ui.tabs.forEach((tab, i) => tab.bg.setFillStyle(i === scene.craftCat ? BLUE : BLUE_DARK, 1));
  for (const row of ui.rows) {
    const on = ui.showCraft && row.cat === scene.craftCat;
    for (const part of row.parts) part.setVisible(on);
    if (!on) continue;
    const r = row.r;
    const why = scene.whyNotCraft(r);
    const cost = Object.entries(r.cost).map(([id, n]) => `${ITEMS[id].name}${Math.min(scene.countItem(id), 99)}/${n}`).join(' ');
    setText(row.costT, cost);
    const state = why === 'tech' ? 'tech' : why === 'cost' ? 'cost' : why === 'full' ? 'full' : 'ok';
    if (state !== row.state) {
      row.state = state;
      row.costT.setColor(state === 'cost' ? '#ffd0c0' : state === 'ok' ? '#eaffd8' : '#e8ecf5');
      row.btn.setFillStyle(state === 'ok' ? GREEN : 0x8a94a8, 1);
    }
    setIcon(scene, row.icon, ITEMS[r.id].icon, CRAFT.x + 30, row.parts[0].y + (CRAFT.rowH - 4) / 2, 30);
    const techName = r.tech ? TECH[r.tech] : '';
    row.parts[6].setVisible(r.tech > tech);
    if (r.tech > tech) setText(row.parts[6], `需${techName}`);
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

  // info line: what the pointer is over, or how to place
  let info = '';
  if (scene.placing) {
    const gnd = scene.cam25.screenToGround(scene.mouse.x, scene.mouse.y, 0, scene.tmp2);
    const why = scene.whyNot(scene.placing, Math.floor(gnd.x / 40), Math.floor(gnd.y / 40));
    info = why || `点击放置${STRUCTURES[scene.placing].name} · 右键或 Q 取消`;
  } else if (scene.hover && !ui.hover) {
    info = scene.hover.text;
  }
  setText(ui.info, info);
  ui.info.setColor(scene.hover?.hostile && !scene.placing ? '#ffb4a0' : TXT);

  if (scene.showDigest && now - (scene.lastDigestAt ?? -1e9) > 500) {
    scene.lastDigestAt = now;
    scene.refreshDigest();
  }
}

// ======================================================================= pointer

export function uiPointerDown(scene, x, y, left) {
  if (!left) return false;
  const regions = scene.ui.regions;
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
    if (r.active && !r.active()) continue;
    r.onClick?.(scene, x, y, false);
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

export function showToast(scene, message) {
  const t = scene.ui.toastText;
  setText(t, message);
  t.setAlpha(1);
  scene.tweens.to({ from: 1, to: 0, durationMs: 500, delayMs: 1900, owner: t, onUpdate: (v) => t.setAlpha(v) });
}

const MODALS = {
  title: {
    heading: '孤岛守夜',
    lines: [
      '白天采集，天黑前生起火',
      'WASD 移动 · 左键点东西干活 · 空格对最近的目标动手',
      '左边是配方：先做斧头、镐子，再搭工作台',
      '夜里僵尸从海里爬上来，用围墙和箭塔守住营地',
    ],
    button: '开始  Enter',
  },
  pause: { heading: '已暂停', lines: ['按 Esc 或点下面的按钮继续', '进度每 15 秒自动保存，下次打开会接着玩', 'Shift+R 清除存档并重开'], button: '继续' },
};

export function openModal(scene, kind) {
  closeModal(scene);
  const content = kind === 'over'
    ? {
      heading: '你倒下了',
      lines: [
        `撑到了第 ${scene.day} 天 · 击杀 ${scene.kills}`,
        `坚持 ${Math.floor(scene.elapsed / 60)} 分 ${Math.floor(scene.elapsed % 60)} 秒`,
      ],
      button: '再来一局  Enter',
    }
    : MODALS[kind];
  const w = 620;
  const h = 340;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 10;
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
  content.lines.forEach((line, i) => children.push(t(w / 2, 100 + i * 30, line, 15, '#3a2a1e', 0)));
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
  box.add(children);
  root.add([scrim, box]);
  const action = kind === 'title' ? () => scene.start() : kind === 'pause' ? () => scene.resume() : () => scene.restart();
  scene.modal = { kind, root, buttons: [{ x: x + bx, y: y + by, w: bw, h: bh, onClick: action }] };
  scene.disposeModal = scene.surfaces.register({
    id: `nightfall.${kind}`, band: 'modal', barrier: 'modal',
    onCancel: () => {
      if (kind === 'pause') scene.resume();
      return true;
    },
  });
  box.y = y + 46;
  scene.tweens.spring({ from: y + 46, to: y, stiffness: 240, damping: 17, owner: box, onUpdate: (v) => { box.y = v; } });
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
