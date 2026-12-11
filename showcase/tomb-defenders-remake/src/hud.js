// The player's interface, as plain DOM over the canvas: life and stamina, the wave, the backpack, the recipe
// and container panels, the row of actions, and the end of a battle.
//
// The HUD only shows what it is given and reports clicks by `data-kind`; what a click means is src/play.js.
// A tile with `data-drag` can be dragged (the original's DragAndDrop, Lv6/a;): onto a tile with `data-drop`, or
// out over the world. The HUD reports where it was let go; what that does is src/slots.js.
import { soundButtons } from './audio.js';
import { ACTION } from './sim/dna.js';
import { recipesFor } from './sim/player.js';
import { hasMap } from './minimap.js';
import { objectiveText } from './objective-text.js';

/** Names for the records a player meets on the battle map; anything else shows the sheet's own name. */
const NAMES = {
  player_male: '漂流者', battle_krafteer: '守夜者', crate: '木箱', portal: '传送门', monolith: '方尖碑',
  bow: '弓', arrow: '箭', poison_arrow: '毒箭', machete: '砍刀', med_kit: '急救包', medicine: '药', stone_axe: '石斧', stone_pick: '石镐',
  stone_spear: '石矛', club: '木棒', hammer: '锤子', iron_axe: '铁斧', iron_pick: '铁镐', iron_hammer: '铁锤', fire_sword: '火剑',
  morning_star: '晨星', power_bow: '能量弓', fire_bow: '火弓', ice_bow: '冰弓', torch: '火把', lighted_torch: '点燃的火把',
  stick: '木棍', flint: '燧石', vine: '藤蔓', palm_leaf: '棕榈叶', plank: '木板', wood_log: '原木', stone: '石头', charcoal: '木炭',
  iron_ingot: '铁锭', iron_ore: '铁矿石', bamboo: '竹子', straw: '稻草', coconut: '椰子', apple: '苹果', corn: '玉米', foliage: '树叶',
  meat: '生肉', cooked_meat: '熟肉', dead_fish: '死鱼', cooked_fish: '熟鱼', water: '水', bones: '骨头', fur: '兽皮', dead_spider: '死蜘蛛',
  power_gem: '能量宝石', fire_gem: '火焰宝石', ice_gem: '冰霜宝石', diamond_star: '钻石星', ember: '余烬', corn_bread: '玉米面包',
  map: '地图', fish_net: '渔网', leather_bag: '皮袋', bucket: '水桶', rabbit_trap: '捕兔夹', pit_trap: '陷坑', land_mine: '地雷',
  raft: '木筏', stash: '储物箱', water_well: '水井', wood_table: '木桌', anvil: '铁砧', furnace: '熔炉', campfire: '营火',
  wood_fence: '木栅栏', corner_wood_fence: '木栅栏拐角', wood_wall: '木墙', corner_wood_wall: '木墙拐角', stone_wall: '石墙',
  corner_stone_wall: '石墙拐角', closed_door: '关着的门', open_door: '开着的门', stone_paving: '石板路', wood_floor: '木地板', deck: '木台',
  leaf_shelter: '叶棚', wood_tent: '木帐篷', stone_house: '石屋', gravel: '碎石地', plantation: '耕地',
  arrow_tower: '箭塔', stone_arrow_tower: '石箭塔', fire_tower: '火塔', stone_fire_tower: '石火塔', ice_tower: '冰塔', stone_ice_tower: '石冰塔',
  krafteer: '守夜者', bamboo_tree: '竹丛', palmtree: '棕榈树', iron_mine: '铁矿', spider: '蜘蛛', corn_crops: '玉米苗', hog: '野猪', fertilizer: '肥料',
  tamed_hog: '驯服的野猪', water_spring: '泉眼', baby_wolf: '小狼', fire_enemy_leader: '火焰首领', ice_enemy_leader: '冰霜首领', fish: '鱼',
  poison_arrow_tower: '毒箭塔', stone_poison_arrow_tower: '石毒箭塔', tree: '树', dead_tree: '枯树', boulder: '巨石', blood_splatter: '血迹',
  puma: '美洲狮', rabbit: '兔子', crab: '螃蟹', baby_rabbit: '小兔子', snake: '蛇', wolf: '狼', alligator: '鳄鱼', snake_egg: '蛇蛋',
  alligator_egg: '鳄鱼蛋', baby_hog: '小野猪', bee_swarm: '蜂群', shark: '鲨鱼', bird: '鸟', coral: '珊瑚', tamed_wolf: '驯服的狼', enemy_leader: '敌人首领',
  enemy_soldier: '敌兵', enemy_soldier_equipped: '持械敌兵', enemy_healer: '敌方医师', enemy_archer: '敌方弓手', enemy_heavy: '重甲敌兵', kreep: '爬行者', spectre: '幽灵', fire_golem: '火魔像',
  placed_undead: '亡灵', placed_archer: '亡灵弓手', undead: '亡灵', enemy_boss: '敌人头目', skull: '骷髅头', bamboo_cup: '竹杯', honey: '蜂蜜', apple_seed: '苹果种子',
  palm_tree_stump: '棕榈树桩', pine: '松果', dead_puma: '死美洲狮', dead_rabbit: '死兔子', dead_crab: '死螃蟹', dead_snake: '死蛇', forest_tree_seed: '树种子', t_shirt: 'T 恤',
  pants: '裤子', small_egg: '鸟蛋', dead_wolf: '死狼', dead_alligator: '死鳄鱼', baby_alligator: '小鳄鱼', vine_tree_seed: '藤树种子', baby_crab: '小螃蟹', vine_tree_sapling: '藤树苗',
  baby_snake: '小蛇', baby_puma: '小美洲狮', desert_tree_seed: '沙漠树种子', dead_hog: '死野猪', desert_tree_sapling: '沙漠树苗', corn_seedlings: '玉米苗', baby_shark: '小鲨鱼', dead_shark: '死鲨鱼',
  dead_bird: '死鸟', undead_hand: '亡灵之手', active_portal: '开启的传送门', kreep_bomb: '爬行者炸弹', kreep_spawn: '爬行者幼体', flamethrower: '喷火器', apple_tree: '苹果树', apple_tree_sapling: '苹果树苗',
  young_palmtree: '小棕榈树', tree_stump: '树桩', bamboo_crop: '竹子苗', bamboo_plant: '竹丛', shrub: '灌木', pine_tree: '松树', pine_sapling: '松树苗', forest_tree_sapling: '树苗',
  forest_tree: '大树', dead_palm_tree: '枯棕榈树', dead_pine_tree: '枯松树', vine_tree: '藤树', fern: '蕨', cactus: '仙人掌', desert_tree: '沙漠树', corn_tree: '玉米秆',
  bush: '灌木丛', flower: '花', fertilized_corn_crops: '施了肥的玉米地', bee_hive: '蜂巢', player_1: '同伴', player_2: '同伴', player_3: '同伴', player_4: '同伴',
  player_female: '漂流者',
};
export const labelOf = (dna) => NAMES[dna.id] ?? dna.name;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let pictures = null;
/** Gives the tiles their pictures: `icons` is src/icons.js's Icons. Without it a tile is letters. */
export const usePictures = (icons) => {
  pictures = icons;
};

/** An item's tile: its picture, or the colour its record gives it, the first characters of its name, and how many there are. */
function tile(dna, count = 1, attrs = '', cls = '') {
  const color = dna.record.color ? `#${String(dna.record.color).slice(3)}` : '#7b8794';
  const picture = pictures?.classOf(dna) ?? null;
  return `<button class="tile ${cls}${picture ? ` pic ${picture}` : ''}" ${attrs} style="--c:${color}" title="${esc(labelOf(dna))}">${picture ? '' : esc(labelOf(dna).slice(0, 2))}${count > 1 ? `<b>${count}</b>` : ''}</button>`;
}

const TEMPLATE = `
<div class="bars" data-part="bars"></div>
<div class="wave" data-part="wave"></div>
<div class="sound" data-part="sound"></div>
<div class="objective" data-part="objective"></div>
<div class="callwave" data-part="call"></div>
<div class="map" data-part="map"></div>
<div class="panel" data-part="panel"></div>
<div class="actions" data-part="actions"></div>
<div class="toasts" data-part="toasts"></div>
<div class="stick"><i></i></div>
<div class="hint" data-part="hint"></div>
<div class="hotbar" data-part="hotbar"></div>
<div class="banner" data-part="banner"></div>`;

const EQUIP = [[-4, '手'], [-1, '头'], [-2, '身'], [-3, '腿'], [-5, '脚']];

// libGDX's ActorGestureListener, as the original's slots use it with its defaults: a press that stays within the
// tap square for the long-press time is a long press; one that leaves the square is a pan (a drag).
const TAP_SQUARE = 20; // pixels from where the press began
const LONG_PRESS_MS = 1100;

export class Hud {
  /** @param on  called with the `data-*` of every clicked button */
  constructor(root, on, canDrag = () => false) {
    this.root = root;
    this.keys = {};
    this.press = null; // the tile under a pointer that is down: { el, id, x, y, timer, ghost }
    this.swallow = false; // the click that ends a drag is not a tap
    root.innerHTML = TEMPLATE;
    root.addEventListener('click', (ev) => {
      if (this.swallow) {
        this.swallow = false;
        return;
      }
      const el = ev.target.closest('[data-kind]');
      if (!el || el.disabled) return;
      on({ ...el.dataset });
    });
    // A button that was drawn anew while it was pressed (its text changed) gets no click from the browser: give it one.
    let down = null;
    root.addEventListener('pointerdown', (ev) => {
      const el = ev.target.closest?.('[data-kind]');
      down = el ? { el, data: JSON.stringify(el.dataset) } : null;
    });
    root.addEventListener('pointerup', (ev) => {
      const was = down;
      down = null;
      if (!was || was.el.isConnected) return;
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('[data-kind]');
      if (el && !el.disabled && JSON.stringify(el.dataset) === was.data) on({ ...el.dataset });
    });
    root.addEventListener('pointerdown', (ev) => {
      const el = ev.target.closest?.('[data-drag]');
      this.swallow = false;
      if (!el || this.press) return;
      const press = { el, id: ev.pointerId, from: el.dataset.drag, slot: el.dataset.slot, x: ev.clientX, y: ev.clientY, ghost: null, timer: null };
      // InventoryButton$a.d: a long press on a slot makes its drag carry everything in it
      if (press.from !== 'hand') {
        press.timer = setTimeout(() => {
          if (this.press === press && !press.ghost) on({ kind: 'hold', from: press.from, slot: press.slot });
        }, LONG_PRESS_MS);
      }
      this.press = press;
      el.setPointerCapture?.(ev.pointerId);
    });
    root.addEventListener('pointermove', (ev) => {
      const press = this.press;
      if (!press || press.id !== ev.pointerId) return;
      if (!press.ghost) {
        if (Math.hypot(ev.clientX - press.x, ev.clientY - press.y) <= TAP_SQUARE) return;
        if (!canDrag(press.from, press.slot)) return this.release();
        clearTimeout(press.timer);
        press.ghost = press.el.cloneNode(true);
        press.ghost.classList.add('ghost');
        press.ghost.removeAttribute('data-kind');
        document.body.appendChild(press.ghost);
      }
      press.ghost.style.left = `${ev.clientX}px`;
      press.ghost.style.top = `${ev.clientY}px`;
    });
    const end = (ev, dropped) => {
      const press = this.press;
      if (!press || press.id !== ev.pointerId) return;
      const dragged = !!press.ghost;
      this.release();
      if (!dragged) return;
      this.swallow = true;
      if (!dropped) return;
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const slot = under?.closest?.('[data-drop]');
      if (slot && slot !== press.el) on({ kind: 'drag', from: press.from, slot: press.slot, to: slot.dataset.drop, toSlot: slot.dataset.slot });
      else if (under && !root.contains(under)) on({ kind: 'drag', from: press.from, slot: press.slot, to: 'world', clientX: ev.clientX, clientY: ev.clientY });
    };
    root.addEventListener('pointerup', (ev) => end(ev, true));
    root.addEventListener('pointercancel', (ev) => end(ev, false));
  }

  /** The press is over: its timer and the tile that followed the pointer go. */
  release() {
    const press = this.press;
    if (!press) return;
    clearTimeout(press.timer);
    press.ghost?.remove();
    press.el.releasePointerCapture?.(press.id);
    this.press = null;
  }

  /** Replaces a part of the HUD when its content changed. */
  set(part, html) {
    if (this.keys[part] === html) return;
    this.keys[part] = html;
    this.root.querySelector(`[data-part="${part}"]`).innerHTML = html;
  }

  /** Shows the state `play` holds (src/play.js). */
  render(play) {
    const { sim } = play;
    const p = play.player;
    if (!p) {
      for (const part of ['bars', 'wave', 'objective', 'call', 'map', 'panel', 'actions', 'toasts', 'hint', 'hotbar', 'banner']) this.set(part, '');
      return;
    }
    const pct = (v, max) => `${Math.max(0, Math.min(100, (v / max) * 100)).toFixed(1)}%`;
    this.set(
      'bars',
      `<div class="bar hp"><i style="width:${pct(p.health, p.dna.maxHealth)}"></i><span>生命 ${Math.max(0, Math.round(p.health))}/${p.dna.maxHealth}</span></div>
       <div class="bar st"><i style="width:${pct(p.stamina, p.dna.maxStamina)}"></i><span>耐力 ${Math.round(p.stamina)}/${p.dna.maxStamina}</span></div>`,
    );
    const s = sim.state;
    const t = Math.floor(sim.time);
    const enemies = sim.entities.filter((e) => e.waveFlag && e.valid()).length;
    const battle = sim.map.settings?.mode === 'Battle';
    const hero = sim.entities.find((e) => e.dna.id === 'battle_krafteer' && e.valid());
    // the story's line: the wave that is on, or the time to the next one (WorldState.k: max(next − total, 0) as m:ss)
    const wait = Math.max(0, Math.ceil(s.nextWave - s.total));
    const next = s.waveActive ? '敌人来了' : sim.config.levels.end > 0 && s.nextWave > s.total ? `下一波 ${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, '0')}` : '';
    this.set(
      'wave',
      battle
        ? `<b>第 ${s.waveIndex} 波</b> · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · 敌人 ${enemies}${hero ? ` · 守夜者 ${Math.round(hero.health)}/${hero.dna.maxHealth}` : ' · 守夜者已倒下'}<button class="quiet" data-kind="menu">主菜单</button>`
        : `<b>第 ${s.waveIndex} 波</b>${next ? ` · ${next}` : ''} · 敌人 ${enemies}<button class="quiet" data-kind="menu">主菜单</button>`,
    );
    if (play.speaker) this.set('sound', soundButtons(play.speaker));
    this.set('objective', this.objective(play));
    this.set('call', this.call(play));
    this.set('map', hasMap(p) ? '<canvas width="280" height="280"></canvas>' : '');
    this.set('hotbar', this.hotbar(p, play));
    this.set('panel', this.panel(play, p));
    this.set('actions', this.actions(play));
    this.set('toasts', play.toasts.filter((x) => x.until > sim.time).map((x) => `<div class="toast">${esc(x.text)}</div>`).join(''));
    const hint = play.pending ? '点地面上的一个格子' : '点一下：走过去并选中，能做的事在它上面 · 连点两下：直接做第一件 · 键盘 WASD 走路';
    this.set('hint', `<span>${hint}</span>`);
    if (sim.over) {
      const won = s.gameState === 1;
      this.set('banner', `<div class="card ${won ? 'win' : 'lose'}"><h2>${won ? '守住了' : '失守了'}</h2><p>${won ? `第 ${s.waveIndex} 波打完` : '守夜者倒下了，没有人守住这里'}</p><button data-kind="restart">再来一局</button><button class="quiet" data-kind="menu">回主菜单</button></div>`);
    } else if (p.down) {
      // the original's dialog: "You are injured! Ask for help, or use one of the options below." — Respawn, and
      // a recovery on the spot that costs watching an advertisement, which this page does not have
      const home = sim.respawnPlace(p);
      const at = sim.entities.find((e) => e.valid() && p.dna.respawn?.includes(e.dna) && e.x + 1 === home.x && e.y + 1 === home.y);
      this.set('banner', `<div class="card down"><h2>你受伤倒下了</h2><p>等同伴来治疗，或者重生：身上的东西会掉在这里，人回到${at ? `最近的${esc(labelOf(at.dna))}旁` : '出发的地方'}。</p><button data-kind="respawn">重生</button></div>`);
    } else this.set('banner', '');
  }

  /**
   * ObjectivePanel (Lz6/b;): the icon and the sentence of the objective that is current. A new one fades in
   * (0.2 s wait, 0.5 s); one marked `autoHide` fades out again after ten seconds.
   */
  objective(play) {
    const o = play.objectives?.enabled ? play.objectives.current : null;
    if (!o) return '';
    const icon = o.icon ?? o.dnas[0] ?? null; // ObjectivePanel.T1: the `icon` record, else the first of `dnas`
    const [done, all] = play.objectives.progress;
    const count = !o.wave && all > 1 ? `<small>${done + 1}/${all}</small>` : '';
    return `<div class="goal${o.autoHide ? ' hide' : ''}" data-id="${esc(o.id)}">${icon ? tile(icon, 1, '', 'static') : ''}<span>${esc(objectiveText(o, play.sim.registry, labelOf))}</span>${count}<button class="quiet" data-kind="guide">${play.guide?.off ? '打开引导' : '关引导'}</button></div>`;
  }

  /** WaveButton (Ly6/h0;): while a wave can be called it is there, with the time that is left till the next (WorldState.k). */
  call(play) {
    if (!play.sim.canCallWave?.()) return '';
    const s = play.sim.state;
    const wait = Math.round(Math.max(0, s.nextWave - s.total));
    return `<button class="${play.pointer?.button === 'wave' ? 'point' : ''}" data-kind="wave"><b>${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, '0')}</b>开始进攻</button>`;
  }

  hotbar(p, play) {
    const point = play.pointer?.button ?? null; // what the objective points at on the HUD (Highlight, Ly6/q;)
    const c = p.container;
    let html = '<div class="equip">';
    // the hand's slot is a button and a place to drop (EquippedItemButton); what else is worn is only shown
    for (const [slot, name] of EQUIP) {
      const item = c.first(slot);
      const hand = slot === -4;
      if (item) html += tile(item.dna, 1, hand ? 'data-kind="held" data-drag="hand" data-drop="hand"' : '', hand ? 'worn' : 'worn static');
      else html += `<span class="tile empty"${hand ? ' data-drop="hand"' : ''}>${name}</span>`;
    }
    html += `</div><div class="bag${point === 'bag' ? ' point' : ''}">`;
    const shown = (where, slot, n) => play.slots?.shown(where, slot, n) ?? n;
    for (let slot = 0; slot < c.size; slot++) {
      const list = c.list(slot);
      const at = `data-slot="${slot}" data-drop="bag"`;
      html += list.length > 0 ? tile(list[0].dna, shown('bag', slot, list.length), `data-kind="item" data-drag="bag" ${at}`) : `<span class="tile empty" ${at}></span>`;
    }
    html += `</div><button class="craft${point === 'craft' ? ' point' : ''}" data-kind="hand">合成</button>`;
    return html;
  }

  panel(play, p) {
    const panel = play.panel;
    if (panel?.kind === 'recipes') {
      const station = play.sim.entity(panel.stationId);
      if (!station?.valid()) return '';
      const have = new Map();
      for (const item of p.container.all()) have.set(item.dna.dnaId, (have.get(item.dna.dnaId) ?? 0) + 1);
      const hand = station.id === p.id;
      const title = hand ? `合成（随身）<small>放在 ${panel.x},${panel.y} · 点地面换一格</small>` : `合成 · ${labelOf(station.dna)}`;
      let html = `<h3>${esc(title)}<button data-kind="close">关闭</button></h3>`;
      for (const r of recipesFor(p, station)) {
        const needs = r.recipe
          .map(({ count, dna }) => {
            const held = have.get(dna.dnaId) ?? 0;
            if (dna.dnaId === station.dna.dnaId) return `<em class="${count > 0 ? 'ok' : 'tool'}">${esc(labelOf(dna))}${count > 0 ? ` ${count > 0 && station.id !== p.id ? '→' : ''}` : ' ✓'}</em>`;
            if (count === 0) return `<em class="${held > 0 ? 'tool' : 'no'}">${esc(labelOf(dna))} ✓</em>`;
            return `<em class="${held >= count ? 'ok' : 'no'}">${esc(labelOf(dna))} ${held}/${count}</em>`;
          })
          .join('');
        const can = r.craftable > 0;
        const attrs = `data-kind="craft" data-product="${r.product.dnaId}" data-index="${r.index}"`;
        html += `<div class="row${can ? '' : ' off'}">${tile(r.product, 1, '', 'static')}<div class="what"><b>${esc(labelOf(r.product))}</b><span>${needs}</span></div>
          <button ${attrs} data-all="0" ${can ? '' : 'disabled'}>${r.morph ? '升级' : (r.product.actions & ACTION.pick) !== 0 ? '合成' : '放置'}</button>
          ${r.craftable > 1 ? `<button ${attrs} data-all="1">×${r.craftable}</button>` : ''}</div>`;
      }
      return html;
    }
    const viewed = p.viewing >= 0 ? play.sim.entity(p.viewing) : null;
    if (viewed?.container && viewed.id !== p.id) {
      let html = `<h3>查看 · ${esc(labelOf(viewed.dna))}<button data-kind="close">关闭</button></h3><div class="bag">`;
      for (let slot = 0; slot < viewed.container.size; slot++) {
        const list = viewed.container.list(slot);
        const at = `data-slot="${slot}" data-drop="view"`;
        html += list.length > 0 ? tile(list[0].dna, play.slots?.shown('view', slot, list.length) ?? list.length, `data-kind="take" data-drag="view" ${at}`) : `<span class="tile empty" ${at}></span>`;
      }
      return `${html}</div><p class="note">点几下拿几个；点背包里的格子是放进来；也可以拖</p>`;
    }
    return '';
  }

  /**
   * ActionsPanel (Ly6/b;): one button for each action of what is selected, in PlayerAction.x's order; the first
   * is what a double tap does. The original's buttons are icons — of the item for an action done with an item;
   * these are words.
   */
  actions(play) {
    const a = play.actions?.();
    if (!a || a.items.length === 0) return '';
    const item = (id) => labelOf(play.sim.entity(id).dna);
    const text = (x) => (x.id === 'modify' ? (x.itemId === play.player.id ? (x.cast ? '射击' : '动手') : `用${item(x.itemId)}`) : x.id === 'apply' ? `用${item(x.itemId)}` : x.id === 'recipe' ? `做${labelOf(x.recipe.product)}` : x.id === 'switch' && a.entity.dna.switchTo ? `变成${labelOf(a.entity.dna.switchTo)}` : x.label);
    const buttons = a.items.map((x, i) => `<button data-kind="action" data-index="${i}" data-id="${x.id}"${x.todo ? ' class="todo"' : x.id === 'cancel' ? ' class="stop"' : ''}>${esc(text(x))}</button>`).join('');
    // EntityStats.S1 (Ly6/m;) 0x0048: what is linked shows it — one icon for what follows, another for the rest
    const link = a.entity.linked ? `<i class="link">${a.entity.following ? '同行中' : '驻守中'}</i>` : '';
    // how much of it is left, for what can be struck (its width is set every frame: play.placeCard)
    const life = a.entity.dna.maxHealth > 0 && a.items.some((x) => x.id === 'modify' || x.id === 'cancel') ? '<span class="life"><i></i></span>' : '';
    const busy = play.busyWith?.(a.entity) ?? null;
    const doing = busy ? `<em class="doing">${busy === 'walk' ? '正在走过去…' : '正在干…'}</em>` : '';
    return `<div class="card${play.cool > 0 ? ' cool' : ''}"><div class="name"><b>${esc(labelOf(a.entity.dna))}</b>${link}${doing}${life}</div>${buttons}</div>`;
  }

}
