// UI text in English (the default, the docs site is English) and Chinese.
// `t(key, params)` looks a key up in the current language and fills `{name}`-style placeholders.
// Item, structure, node and creature names live in the data tables under their id; `applyNames()` writes the text of
// the current language into those tables, so switching the language needs no reload.
import { ITEMS, STRUCTURES, NODE_TYPES, MOBS, RECIPE_CATS } from './data.js';

const EN = {
  // names in the data tables
  'tech.0': 'By hand', 'tech.1': 'Workbench', 'tech.2': 'Forge',
  'cat.tool': 'Tools', 'cat.survival': 'Survival', 'cat.fight': 'Defense', 'cat.build': 'Building',
  'phase.day': 'Day', 'phase.dusk': 'Dusk', 'phase.night': 'Night',
  'item.twigs': 'Twigs', 'item.flint': 'Flint', 'item.grass': 'Grass', 'item.log': 'Wood', 'item.rock': 'Stone',
  'item.clay': 'Clay', 'item.ore': 'Iron ore', 'item.berries': 'Berries', 'item.berries_cooked': 'Roasted berries',
  'item.meat': 'Rotten meat', 'item.meat_cooked': 'Cooked meat', 'item.raw_meat': 'Raw meat', 'item.hide': 'Hide',
  'item.hide_armor': 'Hide armor', 'item.rope': 'Rope', 'item.planks': 'Planks', 'item.arrows': 'Arrows',
  'item.corn': 'Corn', 'item.corn_cooked': 'Roasted corn', 'item.corn_seeds': 'Corn seeds',
  'item.axe': 'Stone axe', 'item.pick': 'Stone pick', 'item.spear': 'Spear', 'item.torch': 'Torch',
  'item.axe_iron': 'Iron axe', 'item.pick_iron': 'Iron pick',
  'item.campfire': 'Campfire', 'item.firepit': 'Stone fire pit', 'item.chest': 'Chest', 'item.science': 'Workbench',
  'item.workshop': 'Forge', 'item.wall': 'Palisade', 'item.tower_arrow': 'Arrow tower', 'item.tower_poison': 'Poison tower',
  'item.ballista': 'Ballista', 'item.catapult': 'Catapult', 'item.trap': 'Spike trap', 'item.farm_plot': 'Farm plot',
  'struct.campfire': 'Campfire', 'struct.firepit': 'Stone fire pit', 'struct.science': 'Workbench', 'struct.workshop': 'Forge',
  'struct.chest': 'Chest', 'struct.wall': 'Palisade', 'struct.tower_arrow': 'Arrow tower', 'struct.tower_poison': 'Poison tower',
  'struct.ballista': 'Ballista', 'struct.catapult': 'Catapult', 'struct.trap': 'Spike trap', 'struct.farm_plot': 'Farm plot',
  'node.tree_a': 'Tree', 'node.tree_b': 'Pine', 'node.palm': 'Palm', 'node.tree_dead': 'Dead tree', 'node.boulder': 'Boulder',
  'node.ore': 'Iron vein', 'node.grass': 'Grass', 'node.twigs': 'Twigs', 'node.flower': 'Flower', 'node.berry_bush': 'Berry bush',
  'node.flint': 'Flint', 'node.clay': 'Clay pit', 'node.reed': 'Reeds', 'node.stump': 'Stump',
  'verb.tree_a': 'chop', 'verb.tree_b': 'chop', 'verb.palm': 'chop', 'verb.tree_dead': 'chop', 'verb.boulder': 'mine',
  'verb.ore': 'mine', 'verb.grass': 'pull', 'verb.twigs': 'snap', 'verb.berry_bush': 'pick', 'verb.flint': 'pick up', 'verb.clay': 'dig',
  'mob.zombie': 'Zombie', 'mob.zombie_runner': 'Runner', 'mob.zombie_brute': 'Brute',
  'mob.dog': 'Wild dog', 'mob.boar': 'Boar', 'mob.crocodile': 'Crocodile',
  // HUD
  'ui.health': 'Health', 'ui.hunger': 'Hunger', 'ui.day': 'Day {day} · {phase}', 'ui.objective': 'Goal',
  'ui.crafting': 'Crafting', 'ui.craft': 'Craft', 'ui.needs': 'Needs {tech}',
  'ui.chestHint': 'Click to move · Shift moves half · right-click closes',
  'ui.keys': 'WASD move · left click interacts · Space acts · Esc pauses',
  'boot.loading': 'Loading Nightfall…', 'boot.failed': 'Nightfall could not start: {error}',
  'ui.place': 'Click to place the {name} · right-click or Q to cancel',
  'goal.axe': 'Make a stone axe',
  'goal.pick': 'Make a stone pick',
  'goal.fire': 'Light a campfire before dark',
  'goal.chest': 'Build a chest',
  'goal.farm': 'Plant corn in a farm plot',
  'goal.bench': 'Build a workbench',
  'goal.tower': 'Build an arrow tower',
  'goal.forge': 'Build a forge',
  'goal.hold': 'Hold the island',
  // modals
  'title.heading': 'Nightfall',
  'title.1': 'Gather by day, light a fire before dark',
  'title.2': 'WASD to move · click to work · Space acts on the nearest target',
  'title.3': 'Recipes are on the left: axe and pick first, then a workbench',
  'title.4': 'At night the dead rise from the sea: hold the camp with walls and towers',
  'title.start': 'Start  Enter', 'title.lang': '中文', 'title.map': 'Map',
  'pause.heading': 'Paused',
  'pause.1': 'Press Esc or the button below to continue',
  'pause.2': 'Progress is saved every 15 seconds and resumes next time',
  'pause.3': 'Shift+R clears the save and restarts',
  'pause.resume': 'Resume',
  'over.heading': 'You fell',
  'over.1': 'Survived {day} days · {kills} kills',
  'over.2': 'Lasted {min} min {sec} s',
  'over.again': 'Play again  Enter',
  // banners
  'banner.day': 'Day {day}', 'banner.resumed': 'Progress loaded',
  'banner.daySub': 'Daylight: gather twigs, flint and grass',
  'banner.dusk': 'Dusk', 'banner.duskSub': 'Night is coming: get back to the fire',
  'banner.night': 'Night', 'banner.nightSub': 'The dead are climbing out of the sea: hold the camp',
  'banner.dawn': 'Day {day}', 'banner.dawnSub': 'Dawn: the dead burn in the sun',
  // toasts
  'toast.muted': 'Sound off', 'toast.unmuted': 'Sound on',
  'toast.broken': '{name} broke', 'toast.torchOut': 'The torch burned out',
  'toast.needTool': 'You need a {tool} (press C to switch recipes)', 'tool.axe': 'axe', 'tool.pick': 'pick',
  'toast.bagFull': 'The bag is full: the rest is on the ground',
  'toast.cooked': 'Cooked: {name}',
  'toast.noCook': 'Nothing to cook here and no fuel',
  'toast.fireOut': 'The fire is out: add wood, twigs or grass',
  'toast.needAmmo': 'The {name} needs {ammo}',
  'toast.loaded': '{name} loaded with {n}, now {have}',
  'toast.noAmmo': 'The {name} is out of ammunition: click it to load',
  'toast.techHint': 'Stand next to the {name} to unlock its recipes',
  'toast.crafted': 'Made: {name}',
  'toast.needTech': 'You must be near a {tech}', 'toast.needCost': 'Not enough materials', 'toast.needRoom': 'The bag is full',
  'toast.fireDied': 'The {name} went out',
  'toast.tooEdge': 'Too close to the edge of the world', 'toast.tooFar': 'Too far: walk closer',
  'toast.inWater': 'Cannot build in water', 'toast.occupied': 'Something is already here', 'toast.built': 'A building is already here',
  'toast.farmNeedSeeds': 'You need corn seeds to plant',
  'toast.farmPlanted': 'Corn planted: ripe in {s} s',
  'toast.farmGrowing': 'Still growing: {s} s to go',
  'toast.farmRipe': 'The corn is ripe: click to harvest',
  'toast.armorBroken': 'The hide armor wore out',
  // hints under the pointer
  'hint.attack': '{name} · click to attack',
  'hint.pickup': '{name} ×{n} · walk over to pick up',
  'hint.fire': '{name} · burns {s} s more · click to add fuel or cook',
  'hint.fireOut': '{name} · out · click to add fuel',
  'hint.ammo': '{name} · ammo {have}/{cap} · click to load',
  'hint.chest': '{name} · click to open',
  'hint.tech': '{name} · {hp} hp · stand next to it to unlock recipes',
  'hint.hp': '{name} · {hp} hp',
  'hint.regrow': '{name} · it will grow back in a few days',
  'hint.work': '{name} · click to {verb}',
  'hint.needAxe': ' (needs an axe)', 'hint.needPick': ' (needs a pick)',
  'hint.farmEmpty': '{name} · click to plant corn (needs seeds)',
  'hint.farmGrowing': '{name} · corn, ripe in {s} s',
  'hint.farmRipe': '{name} · ripe corn: click to harvest',
};

const ZH = {
  'tech.0': '徒手', 'tech.1': '工作台', 'tech.2': '铁匠炉',
  'cat.tool': '工具', 'cat.survival': '生存', 'cat.fight': '战斗', 'cat.build': '建筑',
  'phase.day': '白天', 'phase.dusk': '黄昏', 'phase.night': '黑夜',
  'item.twigs': '树枝', 'item.flint': '燧石', 'item.grass': '草', 'item.log': '木材', 'item.rock': '石块',
  'item.clay': '黏土', 'item.ore': '铁矿', 'item.berries': '浆果', 'item.berries_cooked': '烤浆果',
  'item.meat': '腐肉', 'item.meat_cooked': '烤肉', 'item.raw_meat': '生肉', 'item.hide': '兽皮',
  'item.hide_armor': '皮甲', 'item.rope': '绳子', 'item.planks': '木板', 'item.arrows': '箭矢',
  'item.corn': '玉米', 'item.corn_cooked': '烤玉米', 'item.corn_seeds': '玉米种子',
  'item.axe': '石斧', 'item.pick': '石镐', 'item.spear': '长矛', 'item.torch': '火炬',
  'item.axe_iron': '铁斧', 'item.pick_iron': '铁镐',
  'item.campfire': '篝火', 'item.firepit': '石头营火', 'item.chest': '箱子', 'item.science': '工作台',
  'item.workshop': '铁匠炉', 'item.wall': '围墙', 'item.tower_arrow': '箭塔', 'item.tower_poison': '毒箭塔',
  'item.ballista': '连弩', 'item.catapult': '投石机', 'item.trap': '尖刺陷阱', 'item.farm_plot': '农田',
  'struct.campfire': '篝火', 'struct.firepit': '石头营火', 'struct.science': '工作台', 'struct.workshop': '铁匠炉',
  'struct.chest': '箱子', 'struct.wall': '围墙', 'struct.tower_arrow': '箭塔', 'struct.tower_poison': '毒箭塔',
  'struct.ballista': '连弩', 'struct.catapult': '投石机', 'struct.trap': '尖刺陷阱', 'struct.farm_plot': '农田',
  'node.tree_a': '树', 'node.tree_b': '针叶树', 'node.palm': '椰子树', 'node.tree_dead': '枯树', 'node.boulder': '巨石',
  'node.ore': '矿脉', 'node.grass': '草丛', 'node.twigs': '树枝丛', 'node.flower': '花', 'node.berry_bush': '浆果丛',
  'node.flint': '燧石', 'node.clay': '黏土坑', 'node.reed': '芦苇', 'node.stump': '树桩',
  'verb.tree_a': '砍', 'verb.tree_b': '砍', 'verb.palm': '砍', 'verb.tree_dead': '砍', 'verb.boulder': '采',
  'verb.ore': '采', 'verb.grass': '拔', 'verb.twigs': '折', 'verb.berry_bush': '摘', 'verb.flint': '捡', 'verb.clay': '挖',
  'mob.zombie': '僵尸', 'mob.zombie_runner': '疾行僵尸', 'mob.zombie_brute': '巨尸',
  'mob.dog': '野狗', 'mob.boar': '野猪', 'mob.crocodile': '鳄鱼',
  'ui.health': '生命', 'ui.hunger': '饥饿', 'ui.day': '第 {day} 天 · {phase}', 'ui.objective': '目标',
  'ui.crafting': '可制作', 'ui.craft': '制作', 'ui.needs': '需{tech}',
  'ui.chestHint': '点击转移 · Shift 转一半 · 右键关闭',
  'ui.keys': 'WASD 移动 · 左键交互 · 空格动作 · Esc 暂停',
  'boot.loading': '加载中…', 'boot.failed': '游戏启动失败：{error}',
  'ui.place': '点击放置{name} · 右键或 Q 取消',
  'goal.axe': '捡树枝和燧石，做一把石斧',
  'goal.pick': '做一把石镐，去采石头',
  'goal.fire': '天黑前生起篝火',
  'goal.chest': '做个箱子，存放物资',
  'goal.farm': '开一块农田，种下玉米',
  'goal.bench': '搭工作台，解锁更多配方',
  'goal.tower': '造箭塔，夜里守住营地',
  'goal.forge': '建铁匠炉，打造铁器',
  'goal.hold': '守住这座岛',
  'title.heading': '孤岛守夜',
  'title.1': '白天采集，天黑前生起火',
  'title.2': 'WASD 移动 · 左键点东西干活 · 空格对最近的目标动手',
  'title.3': '左边是配方：先做斧头、镐子，再搭工作台',
  'title.4': '夜里僵尸从海里爬上来，用围墙和箭塔守住营地',
  'title.start': '开始  Enter', 'title.lang': 'EN', 'title.map': '地图',
  'pause.heading': '已暂停',
  'pause.1': '按 Esc 或点下面的按钮继续',
  'pause.2': '进度每 15 秒自动保存，下次打开会接着玩',
  'pause.3': 'Shift+R 清除存档并重开',
  'pause.resume': '继续',
  'over.heading': '你倒下了',
  'over.1': '撑到了第 {day} 天 · 击杀 {kills}',
  'over.2': '坚持 {min} 分 {sec} 秒',
  'over.again': '再来一局  Enter',
  'banner.day': '第 {day} 天', 'banner.resumed': '进度已读取',
  'banner.daySub': '趁天亮，收集树枝、燧石和草',
  'banner.dusk': '黄昏', 'banner.duskSub': '天快黑了，回营火旁',
  'banner.night': '黑夜', 'banner.nightSub': '僵尸从海里爬上来了，守住营地',
  'banner.dawn': '第 {day} 天', 'banner.dawnSub': '天亮了，僵尸被晒死了',
  'toast.muted': '已静音', 'toast.unmuted': '声音已打开',
  'toast.broken': '{name}用坏了', 'toast.torchOut': '火炬烧完了',
  'toast.needTool': '需要{tool}（按 C 切换配方制作）', 'tool.axe': '斧头', 'tool.pick': '镐子',
  'toast.bagFull': '背包满了，多的掉在了地上',
  'toast.cooked': '烤好了：{name}',
  'toast.noCook': '没有可以烤的食物，也没有柴火',
  'toast.fireOut': '火灭了，需要添柴：木材、树枝或草',
  'toast.needAmmo': '{name}需要{ammo}',
  'toast.loaded': '{name}装填了 {n}，现有 {have}',
  'toast.noAmmo': '{name}没有弹药了，点击它装填',
  'toast.techHint': '站在{name}旁边就能解锁新配方',
  'toast.crafted': '做好了：{name}',
  'toast.needTech': '需要靠近{tech}', 'toast.needCost': '材料不够', 'toast.needRoom': '背包满了',
  'toast.fireDied': '{name}熄灭了',
  'toast.tooEdge': '太靠近世界边缘', 'toast.tooFar': '太远了，走近一点',
  'toast.inWater': '不能建在水里', 'toast.occupied': '这里已经有东西了', 'toast.built': '这里已经有建筑了',
  'toast.farmNeedSeeds': '需要玉米种子才能种',
  'toast.farmPlanted': '玉米种下了，{s} 秒后成熟',
  'toast.farmGrowing': '还没熟，还要 {s} 秒',
  'toast.farmRipe': '玉米熟了，点击收获',
  'toast.armorBroken': '皮甲穿坏了',
  'hint.attack': '{name} · 点击攻击',
  'hint.pickup': '{name} ×{n} · 走过去捡起',
  'hint.fire': '{name} · 还能烧 {s} 秒 · 点击添柴或烤食物',
  'hint.fireOut': '{name} · 已熄灭 · 点击添柴',
  'hint.ammo': '{name} · 弹药 {have}/{cap} · 点击装填',
  'hint.chest': '{name} · 点击打开',
  'hint.tech': '{name} · 耐久 {hp} · 站在旁边解锁配方',
  'hint.hp': '{name} · 耐久 {hp}',
  'hint.regrow': '{name} · 过几天会重新长出来',
  'hint.work': '{name} · 点击{verb}',
  'hint.needAxe': '（需要斧头）', 'hint.needPick': '（需要镐子）',
  'hint.farmEmpty': '{name} · 点击种玉米（需要种子）',
  'hint.farmGrowing': '{name} · 玉米，还有 {s} 秒成熟',
  'hint.farmRipe': '{name} · 玉米熟了，点击收获',
};

const DICTS = { en: EN, zh: ZH };
const LANG_KEY = 'nightfall-v4-lang';
let lang = 'en';

export function getLang() {
  return lang;
}

/** Switch the language and rewrite the names in the data tables. Returns the language actually in use. */
export function setLang(l) {
  lang = DICTS[l] ? l : 'en';
  applyNames();
  if (typeof document !== 'undefined') document.title = `${t('title.heading')} · @holtjs/stage`;
  return lang;
}

/** The language asked for in the URL (`?lang=zh`), else the one saved last, else English. */
export function initLang(search = typeof window !== 'undefined' && window.location ? window.location.search : '') {
  let l = new URLSearchParams(search).get('lang');
  if (!l && typeof localStorage !== 'undefined') {
    try { l = localStorage.getItem(LANG_KEY); } catch { /* storage unavailable */ }
  }
  return setLang(l);
}

export function saveLang(l) {
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(LANG_KEY, l); } catch { /* storage unavailable */ }
  }
  // A language in the URL would win over the saved choice on the next load: the choice just made replaces it.
  if (typeof window !== 'undefined' && window.location) {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', l);
        window.history.replaceState(null, '', url);
      }
    } catch { /* the URL cannot be rewritten here */ }
  }
  return setLang(l);
}

/** Translate `key`, filling `{name}` placeholders from `params`. An unknown key is its own text. */
export function t(key, params) {
  let s = DICTS[lang][key] ?? EN[key] ?? key;
  if (params) for (const k of Object.keys(params)) s = s.split(`{${k}}`).join(String(params[k]));
  return s;
}

/** Write the names of the current language into the data tables. */
export function applyNames() {
  for (const [id, d] of Object.entries(ITEMS)) d.name = t(`item.${id}`);
  for (const [id, d] of Object.entries(STRUCTURES)) d.name = t(`struct.${id}`);
  for (const [id, d] of Object.entries(NODE_TYPES)) {
    d.name = t(`node.${id}`);
    d.verb = t(`verb.${id}`);
  }
  for (const d of MOBS) d.name = t(`mob.${d.sprite}`); // MOBS is a list: the sprite id is the key, so rewriting twice is harmless
  for (const c of RECIPE_CATS) c[1] = t(`cat.${c[0]}`);
}
