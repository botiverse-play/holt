// UI text in English (the default, the docs site is English) and Chinese.
// `t(key, params)` looks a key up in the current language and fills `{name}`-style placeholders.
// Item, structure, node and creature names live in the data tables under their id; `applyNames()` writes the text of
// the current language into those tables, so switching the language needs no reload.
import { ITEMS, STRUCTURES, NODE_TYPES, MOBS, RECIPE_CATS } from './data.js';

const EN = {
  // names in the data tables
  'tech.0': 'By hand', 'tech.1': 'Workbench', 'tech.2': 'Forge',
  'cat.tool': 'Tools', 'cat.survival': 'Survival', 'cat.fight': 'Defense', 'cat.build': 'Building', 'cat.upgrade': 'Upgrade',
  'phase.day': 'Day', 'phase.dusk': 'Dusk', 'phase.night': 'Night',
  'item.twigs': 'Twigs', 'item.flint': 'Flint', 'item.grass': 'Grass', 'item.log': 'Wood', 'item.rock': 'Stone',
  'item.clay': 'Clay', 'item.ore': 'Iron ore', 'item.berries': 'Berries', 'item.berries_cooked': 'Roasted berries',
  'item.meat': 'Rotten meat', 'item.meat_cooked': 'Cooked meat', 'item.raw_meat': 'Raw meat', 'item.hide': 'Hide',
  'item.hide_armor': 'Hide armor', 'item.rope': 'Rope', 'item.planks': 'Planks', 'item.arrows': 'Arrows',
  'item.corn': 'Corn', 'item.corn_cooked': 'Roasted corn', 'item.corn_seeds': 'Corn seeds',
  'item.axe': 'Stone axe', 'item.pick': 'Stone pick', 'item.spear': 'Spear', 'item.torch': 'Torch', 'item.bow': 'Bow',
  'item.axe_iron': 'Iron axe', 'item.pick_iron': 'Iron pick',
  'item.campfire': 'Campfire', 'item.firepit': 'Stone fire pit', 'item.chest': 'Chest', 'item.science': 'Workbench',
  'item.workshop': 'Forge', 'item.wall': 'Palisade', 'item.tower_arrow': 'Arrow tower', 'item.tower_poison': 'Poison tower',
  'item.ballista': 'Ballista', 'item.catapult': 'Catapult', 'item.trap': 'Spike trap', 'item.farm_plot': 'Farm plot', 'item.shelter': 'Leaf shelter',
  'item.tower_fire': 'Fire tower', 'item.tower_ice': 'Ice tower',
  'item.up_tower_arrow': 'Arrow tower upgrade', 'item.up_tower_poison': 'Poison tower upgrade', 'item.up_ballista': 'Ballista upgrade',
  'item.up_catapult': 'Catapult upgrade', 'item.up_tower_fire': 'Fire tower upgrade', 'item.up_tower_ice': 'Ice tower upgrade',
  'struct.campfire': 'Campfire', 'struct.firepit': 'Stone fire pit', 'struct.science': 'Workbench', 'struct.workshop': 'Forge',
  'struct.chest': 'Chest', 'struct.wall': 'Palisade', 'struct.tower_arrow': 'Arrow tower', 'struct.tower_poison': 'Poison tower',
  'struct.ballista': 'Ballista', 'struct.catapult': 'Catapult', 'struct.trap': 'Spike trap', 'struct.farm_plot': 'Farm plot', 'struct.shelter': 'Leaf shelter',
  'struct.tower_fire': 'Fire tower', 'struct.tower_ice': 'Ice tower',
  'node.tree_a': 'Tree', 'node.tree_b': 'Pine', 'node.palm': 'Palm', 'node.tree_dead': 'Dead tree', 'node.boulder': 'Boulder',
  'node.ore': 'Iron vein', 'node.grass': 'Grass', 'node.twigs': 'Twigs', 'node.flower': 'Flower', 'node.berry_bush': 'Berry bush',
  'node.flint': 'Flint', 'node.clay': 'Clay pit', 'node.reed': 'Reeds', 'node.stump': 'Stump',
  'verb.tree_a': 'chop', 'verb.tree_b': 'chop', 'verb.palm': 'chop', 'verb.tree_dead': 'chop', 'verb.boulder': 'mine',
  'verb.ore': 'mine', 'verb.grass': 'pull', 'verb.twigs': 'snap', 'verb.berry_bush': 'pick', 'verb.flint': 'pick up', 'verb.clay': 'dig',
  'mob.zombie': 'Zombie', 'mob.zombie_runner': 'Runner', 'mob.zombie_brute': 'Brute', 'mob.zombie_archer': 'Archer', 'mob.zombie_leader': 'Leader',
  'mob.dog': 'Wild dog', 'mob.boar': 'Boar', 'mob.crocodile': 'Crocodile',
  // HUD
  'ui.health': 'Health', 'ui.hunger': 'Hunger', 'ui.day': 'Day {day} · {phase}', 'ui.objective': 'Goal',
  'ui.level': 'Lv', 'ui.waveNext': 'Wave {n} in {time}', 'ui.waveNow': 'Wave {n} · {left} left', 'ui.waveSize': '{n} of the dead from {rifts} rifts',
  'ui.waveSubNight': 'Hold out until dawn', 'ui.startWave': 'Start wave', 'ui.leader': 'Leader · Lv {n}', 'ui.ammo': 'Arrows {n}',
  'ui.crafting': 'Crafting', 'ui.craft': 'Craft', 'ui.needs': 'Needs {tech}',
  'ui.chestHint': 'Click to move · Shift moves half · right-click closes',
  'ui.keys': 'WASD move · left click interacts · Space acts · right-click a slot drops it · Esc pauses',
  'boot.loading': 'Loading Nightfall…', 'boot.failed': 'Nightfall could not start: {error}',
  'ui.place': 'Click to place the {name} · right-click or Q to cancel',
  'ui.on': 'On', 'ui.off': 'Off', 'ui.back': 'Back', 'title.help': 'Help', 'pause.settings': 'Settings',
  'settings.heading': 'Settings', 'settings.sound': 'Sound', 'settings.vibrate': 'Vibration', 'settings.joystick': 'Touch stick',
  'settings.left': 'Left side', 'settings.right': 'Right side', 'settings.markers': 'Goal markers', 'settings.language': 'Language',
  'settings.langName': 'English', 'settings.save': 'Progress', 'settings.saveNow': 'Save now', 'settings.saved': 'Progress saved',
  'settings.reset': 'Saved run', 'settings.resetDo': 'Clear and restart',
  'help.heading': 'How to play',
  'help.1': 'WASD or the arrow keys move. On a touch screen, drag on the left side.',
  'help.2': 'Click a thing to work on it, attack it, or shoot it with a bow.',
  'help.3': 'Space acts on the nearest target.',
  'help.4': 'Click a pack slot, or press 1–9, 0, -, =, to use what is in it: eat it, hold it, place it.',
  'help.5': 'Right-click a slot to drop the stack at your feet. On a touch screen, hold the slot.',
  'help.6': 'C switches the crafting categories. N shows or hides the map. M mutes.',
  'help.7': 'Esc pauses. Shift+R clears the save and restarts.',
  'help.8': 'The goals are at the bottom left: a ring and an arrow show where the next one is.',
  'help.9': 'At night the dead come out of the rifts. Fire keeps them off, walls hold them, towers shoot them.',
  'help.10': 'The run is saved every 15 seconds, and when you pause.',
  // objectives: what to do, and one line that says why
  'obj.twigs': 'Collect 3 twigs', 'obj.twigs.story': 'You wake on the sand with empty hands. There has to be a fire before dark.',
  'obj.flint': 'Collect 2 flint', 'obj.flint.story': 'Flint strikes a spark, and it takes a sharp edge.',
  'obj.grass': 'Cut 3 grass', 'obj.grass.story': 'Grass catches a spark, and it can be twisted into cord.',
  'obj.axe': 'Craft a stone axe', 'obj.axe.story': 'With an axe you can fell a tree.',
  'obj.log': 'Chop a tree for 2 wood', 'obj.log.story': 'Wood feeds the fire and becomes the handle of every tool.',
  'obj.campfire': 'Craft a campfire', 'obj.campfire.story': 'Two logs and a handful of grass.',
  'obj.light': 'Place the campfire', 'obj.light.story': 'The dead shun fire at night, and it cooks what you hunt.',
  'obj.shelter': 'Craft a shelter', 'obj.shelter.story': 'Poles and a roof of leaves: somewhere to wake up when the dead get you.',
  'obj.shelterUp': 'Build the shelter', 'obj.shelterUp.story': 'Fall from now on and you wake here, pack intact. Without one, a fall ends the run.',
  'obj.torch': 'Craft a torch', 'obj.torch.story': 'After dark a torch shows you where you step.',
  'obj.berries': 'Pick 3 berries', 'obj.berries.story': 'The bushes near the beach are in fruit.',
  'obj.eat': 'Eat the berries', 'obj.eat.story': 'Hunger slows everything. Click the berries in your pack.',
  'obj.pick': 'Craft a stone pick', 'obj.pick.story': 'There is more inside the rocks.',
  'obj.rock': 'Mine 3 stone', 'obj.rock.story': 'Boulders break under the pick.',
  'obj.spear': 'Craft a spear', 'obj.spear.story': 'You are not alone on this island. A spear keeps the teeth away.',
  'obj.hunt': 'Hunt an animal', 'obj.hunt.story': 'Dogs run in packs, boars charge back, crocodiles wait by the water.',
  'obj.meat': 'Pick up the raw meat', 'obj.meat.story': 'It will not keep long in your pack.',
  'obj.cook': 'Cook the meat on the fire', 'obj.cook.story': 'Click the campfire with the meat in your pack.',
  'obj.feast': 'Eat the cooked meat', 'obj.feast.story': 'Cooked meat fills you up.',
  'obj.chest': 'Craft a chest', 'obj.chest.story': 'Your pack has 12 slots. The chest keeps what you do not need.',
  'obj.stash': 'Place the chest', 'obj.stash.story': 'Click the chest in your pack, then the ground.',
  'obj.bench': 'Craft a workbench', 'obj.bench.story': 'Stone, wood and flint: the workbench is where the rest is made.',
  'obj.benchUp': 'Place the workbench', 'obj.benchUp.story': 'Stand by it to craft more.',
  'obj.clay': 'Dig 3 clay', 'obj.clay.story': 'Clay pits are wet ground: look near the marsh.',
  'obj.planks': 'Saw 6 planks', 'obj.planks.story': 'One log gives two planks at the workbench.',
  'obj.forge': 'Craft a forge', 'obj.forge.story': 'Planks, stone and clay, built by the workbench.',
  'obj.forgeUp': 'Place the forge', 'obj.forgeUp.story': 'The forge smelts ore into iron.',
  'obj.arrows': 'Craft 4 arrows', 'obj.arrows.story': 'Towers and bows both run on arrows.',
  'obj.tower': 'Craft an arrow tower', 'obj.tower.story': 'It shoots what comes close, as long as it has arrows.',
  'obj.towerUp': 'Place the arrow tower', 'obj.towerUp.story': 'Put it where the dead come ashore.',
  'obj.walls': 'Craft 4 palisades', 'obj.walls.story': 'A wall holds them back while the tower shoots.',
  'obj.wallsUp': 'Place 4 palisades', 'obj.wallsUp.story': 'Leave a gap you can run through.',
  'obj.night': 'Survive the first night', 'obj.night.story': 'The dead come out of the rifts. Hold out until dawn.',
  'obj.farm': 'Craft a farm plot', 'obj.farm.story': 'Corn grows back every harvest if you keep the seeds.',
  'obj.farmUp': 'Place the farm plot', 'obj.farmUp.story': 'Somewhere flat, away from the walls.',
  'obj.sow': 'Plant the corn', 'obj.sow.story': 'Click the plot with the seeds in your pack.',
  'obj.bow': 'Craft a bow', 'obj.bow.story': 'A bow reaches what a spear cannot: the archers among the dead, and anything that keeps its distance.',
  'obj.shoot': 'Shoot 3 arrows', 'obj.shoot.story': 'Take the bow in your hand and click a creature, or press Space to loose at the nearest one hunting you.',
  'obj.upgrade': 'Upgrade a tower', 'obj.upgrade.story': 'At the forge an upgrade kit takes a tower to its second level: harder hits, longer reach, faster shots.',
  'obj.hold': 'Hold the island',
  'toast.objectiveDone': 'Done: {what}',
  // modals
  'title.heading': 'Nightfall',
  'title.1': 'Gather by day, light a fire before dark',
  'title.2': 'WASD to move · click to work · Space acts on the nearest target',
  'title.3': 'Recipes are on the left: axe and pick first, then a workbench',
  'title.4': 'At night the dead come out of the rifts: hold the camp with walls and towers',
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
  'over.3': 'A shelter would have saved the run: build one to wake up after a fall',
  'down.heading': 'You fell',
  'down.1': 'You wake at your shelter with everything you carry',
  'down.2': 'Day {day} · {kills} kills · falls {deaths}',
  'down.respawn': 'Wake up  Enter',
  // banners
  'banner.day': 'Day {day}', 'banner.resumed': 'Progress loaded',
  'banner.daySub': 'Daylight: gather twigs, flint and grass',
  'banner.dusk': 'Dusk', 'banner.duskSub': 'Rifts are stirring: the dead come out of them at night',
  'banner.night': 'Night', 'banner.nightSub': 'The dead are coming out of the rifts: hold the camp',
  'banner.dawn': 'Day {day}', 'banner.dawnSub': 'Dawn: the rifts close and the dead burn in the sun',
  'banner.respawn': 'Back at the shelter', 'banner.respawnSub': 'You fell: eat, arm yourself, try again',
  // toasts
  'toast.muted': 'Sound off', 'toast.unmuted': 'Sound on',
  'toast.broken': '{name} broke', 'toast.torchOut': 'The torch burned out',
  'toast.needTool': 'You need a {tool} (press C to switch recipes)', 'tool.axe': 'axe', 'tool.pick': 'pick',
  'toast.bagFull': 'The bag is full: the rest is on the ground',
  'toast.cooked': 'Cooked: {name}',
  'toast.noCook': 'Nothing to cook here and no fuel',
  'toast.fireOut': 'The fire is out: add wood, twigs or grass',
  'toast.needAmmo': 'The {name} needs {ammo}',
  'toast.noArrows': 'No arrows: craft some at the workbench',
  'toast.leader': 'A leader has come out of the rift', 'toast.leaderDown': 'The leader is down: the dead around it lose heart',
  'toast.upgraded': '{name} is now level 2',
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
  'toast.levelUp': 'Level {n}: more health, harder blows', 'toast.waveCleared': 'Wave {n} held: +{xp} XP', 'toast.hungry': 'You are starving: eat to heal',
  // hints under the pointer
  'hint.attack': '{name} · click to attack', 'hint.shoot': '{name} · click to shoot',
  'hint.pickup': '{name} ×{n} · walk over to pick up',
  'hint.fire': '{name} · burns {s} s more · click to add fuel or cook',
  'hint.fireOut': '{name} · out · click to add fuel',
  'hint.ammo': '{name} · ammo {have}/{cap} · click to load',
  'hint.upgrade': 'upgrade: {name}', 'hint.upgradeNow': 'click to upgrade ({name})', 'hint.level2': 'level 2',
  'hint.chest': '{name} · click to open',
  'hint.tech': '{name} · {hp} hp · stand next to it to unlock recipes',
  'hint.hp': '{name} · {hp} hp',
  'hint.work': '{name} · click to {verb}',
  'hint.needAxe': ' (needs an axe)', 'hint.needPick': ' (needs a pick)',
  'hint.farmEmpty': '{name} · click to plant corn (needs seeds)',
  'hint.farmGrowing': '{name} · corn, ripe in {s} s',
  'hint.farmRipe': '{name} · ripe corn: click to harvest',
  'hint.shelter': '{name} · you wake up here after a fall',
};

const ZH = {
  'tech.0': '徒手', 'tech.1': '工作台', 'tech.2': '铁匠炉',
  'cat.tool': '工具', 'cat.survival': '生存', 'cat.fight': '战斗', 'cat.build': '建筑', 'cat.upgrade': '升级',
  'phase.day': '白天', 'phase.dusk': '黄昏', 'phase.night': '黑夜',
  'item.twigs': '树枝', 'item.flint': '燧石', 'item.grass': '草', 'item.log': '木材', 'item.rock': '石块',
  'item.clay': '黏土', 'item.ore': '铁矿', 'item.berries': '浆果', 'item.berries_cooked': '烤浆果',
  'item.meat': '腐肉', 'item.meat_cooked': '烤肉', 'item.raw_meat': '生肉', 'item.hide': '兽皮',
  'item.hide_armor': '皮甲', 'item.rope': '绳子', 'item.planks': '木板', 'item.arrows': '箭矢',
  'item.corn': '玉米', 'item.corn_cooked': '烤玉米', 'item.corn_seeds': '玉米种子',
  'item.axe': '石斧', 'item.pick': '石镐', 'item.spear': '长矛', 'item.torch': '火炬', 'item.bow': '弓',
  'item.axe_iron': '铁斧', 'item.pick_iron': '铁镐',
  'item.campfire': '篝火', 'item.firepit': '石头营火', 'item.chest': '箱子', 'item.science': '工作台',
  'item.workshop': '铁匠炉', 'item.wall': '围墙', 'item.tower_arrow': '箭塔', 'item.tower_poison': '毒箭塔',
  'item.ballista': '连弩', 'item.catapult': '投石机', 'item.trap': '尖刺陷阱', 'item.farm_plot': '农田', 'item.shelter': '草棚',
  'item.tower_fire': '火塔', 'item.tower_ice': '冰塔',
  'item.up_tower_arrow': '箭塔升级件', 'item.up_tower_poison': '毒箭塔升级件', 'item.up_ballista': '连弩升级件',
  'item.up_catapult': '投石机升级件', 'item.up_tower_fire': '火塔升级件', 'item.up_tower_ice': '冰塔升级件',
  'struct.campfire': '篝火', 'struct.firepit': '石头营火', 'struct.science': '工作台', 'struct.workshop': '铁匠炉',
  'struct.chest': '箱子', 'struct.wall': '围墙', 'struct.tower_arrow': '箭塔', 'struct.tower_poison': '毒箭塔',
  'struct.ballista': '连弩', 'struct.catapult': '投石机', 'struct.trap': '尖刺陷阱', 'struct.farm_plot': '农田', 'struct.shelter': '草棚',
  'struct.tower_fire': '火塔', 'struct.tower_ice': '冰塔',
  'node.tree_a': '树', 'node.tree_b': '针叶树', 'node.palm': '椰子树', 'node.tree_dead': '枯树', 'node.boulder': '巨石',
  'node.ore': '矿脉', 'node.grass': '草丛', 'node.twigs': '树枝丛', 'node.flower': '花', 'node.berry_bush': '浆果丛',
  'node.flint': '燧石', 'node.clay': '黏土坑', 'node.reed': '芦苇', 'node.stump': '树桩',
  'verb.tree_a': '砍', 'verb.tree_b': '砍', 'verb.palm': '砍', 'verb.tree_dead': '砍', 'verb.boulder': '采',
  'verb.ore': '采', 'verb.grass': '拔', 'verb.twigs': '折', 'verb.berry_bush': '摘', 'verb.flint': '捡', 'verb.clay': '挖',
  'mob.zombie': '僵尸', 'mob.zombie_runner': '疾行僵尸', 'mob.zombie_brute': '巨尸', 'mob.zombie_archer': '弓手僵尸', 'mob.zombie_leader': '首领',
  'mob.dog': '野狗', 'mob.boar': '野猪', 'mob.crocodile': '鳄鱼',
  'ui.health': '生命', 'ui.hunger': '饥饿', 'ui.day': '第 {day} 天 · {phase}', 'ui.objective': '目标',
  'ui.level': '等级', 'ui.waveNext': '第 {n} 波 · {time} 后', 'ui.waveNow': '第 {n} 波 · 剩 {left}', 'ui.waveSize': '{rifts} 个裂隙 · {n} 只僵尸',
  'ui.waveSubNight': '守到天亮', 'ui.startWave': '开始下一波', 'ui.leader': '首领 · {n} 级', 'ui.ammo': '箭矢 {n}',
  'ui.crafting': '可制作', 'ui.craft': '制作', 'ui.needs': '需{tech}',
  'ui.chestHint': '点击转移 · Shift 转一半 · 右键关闭',
  'ui.keys': 'WASD 移动 · 左键交互 · 空格动作 · 右键物品栏丢弃 · Esc 暂停',
  'boot.loading': '加载中…', 'boot.failed': '游戏启动失败：{error}',
  'ui.place': '点击放置{name} · 右键或 Q 取消',
  'ui.on': '开', 'ui.off': '关', 'ui.back': '返回', 'title.help': '玩法说明', 'pause.settings': '设置',
  'settings.heading': '设置', 'settings.sound': '声音', 'settings.vibrate': '振动', 'settings.joystick': '触屏摇杆',
  'settings.left': '左侧', 'settings.right': '右侧', 'settings.markers': '目标标记', 'settings.language': '语言',
  'settings.langName': '中文', 'settings.save': '进度', 'settings.saveNow': '立即保存', 'settings.saved': '进度已保存',
  'settings.reset': '存档', 'settings.resetDo': '清除并重开',
  'help.heading': '玩法说明',
  'help.1': 'WASD 或方向键移动。触屏上，在屏幕左侧拖动。',
  'help.2': '点一样东西：干活、攻击，或者用弓射它。',
  'help.3': '空格对最近的目标动手。',
  'help.4': '点背包格子（或按 1–9、0、-、=）使用里面的东西：吃、拿在手里、放置。',
  'help.5': '右键点格子，把这组东西丢在脚边。触屏上，长按格子。',
  'help.6': '按 C 切换合成类别，N 显示或隐藏地图，M 静音。',
  'help.7': 'Esc 暂停，Shift+R 清除存档并重开。',
  'help.8': '目标在左下角：圈和箭头指出下一个目标在哪。',
  'help.9': '夜里僵尸从裂隙里出来。火能逼退它们，墙挡住它们，塔射它们。',
  'help.10': '进度每 15 秒自动保存一次，暂停时也会保存。',
  // objectives: what to do, and one line that says why
  'obj.twigs': '捡 3 根树枝', 'obj.twigs.story': '你在沙滩上醒来，两手空空。天黑之前，得把火生起来。',
  'obj.flint': '捡 2 块燧石', 'obj.flint.story': '燧石能敲出火花，也能打出锋利的刃。',
  'obj.grass': '割 3 把草', 'obj.grass.story': '草能引火，还能搓成绳。',
  'obj.axe': '合成一把石斧', 'obj.axe.story': '有了斧头才砍得动树。',
  'obj.log': '砍树，收集 2 根木头', 'obj.log.story': '木头是火，也是每件工具的柄。',
  'obj.campfire': '做一堆篝火', 'obj.campfire.story': '两根木头，一把草。',
  'obj.light': '把篝火放到地上', 'obj.light.story': '夜里僵尸怕火，火边也烤得熟肉。',
  'obj.shelter': '做一座庇护所', 'obj.shelter.story': '几根杆子加一层树叶：被僵尸放倒以后，还有个地方能醒来。',
  'obj.shelterUp': '把庇护所搭起来', 'obj.shelterUp.story': '以后倒下会在这里醒来，背包还在。没有它，倒下就结束了。',
  'obj.torch': '做一支火把', 'obj.torch.story': '天黑以后，火把照得见脚下的路。',
  'obj.berries': '摘 3 份浆果', 'obj.berries.story': '海边的灌木丛结了果。',
  'obj.eat': '吃掉浆果', 'obj.eat.story': '饿着肚子什么都干不动。点物品栏里的浆果就能吃。',
  'obj.pick': '合成一把石镐', 'obj.pick.story': '石头里藏着更多东西。',
  'obj.rock': '敲碎岩石，收集 3 块石头', 'obj.rock.story': '石镐能敲开岩石。',
  'obj.spear': '做一支长矛', 'obj.spear.story': '岛上不只有你。拿着长矛，至少不会白白挨咬。',
  'obj.hunt': '猎杀一只野兽', 'obj.hunt.story': '野狗成群，野猪会反扑，鳄鱼在水边等着。',
  'obj.meat': '捡起生肉', 'obj.meat.story': '生肉在背包里放不久。',
  'obj.cook': '在篝火上烤肉', 'obj.cook.story': '带着肉点一下篝火。',
  'obj.feast': '吃掉烤肉', 'obj.feast.story': '烤熟的肉更顶饿。',
  'obj.chest': '做个箱子', 'obj.chest.story': '背包只有 12 格，箱子能存下用不上的东西。',
  'obj.stash': '把箱子放到地上', 'obj.stash.story': '先点物品栏里的箱子，再点地面。',
  'obj.bench': '做一张工作台', 'obj.bench.story': '石头、木头和燧石：后面的东西都要在工作台上做。',
  'obj.benchUp': '把工作台放到地上', 'obj.benchUp.story': '站在它旁边才能用。',
  'obj.clay': '挖 3 份黏土', 'obj.clay.story': '黏土坑在湿地上，去沼泽边找找。',
  'obj.planks': '锯 6 块木板', 'obj.planks.story': '在工作台旁边，一根木头锯成两块木板。',
  'obj.forge': '做一座铁匠炉', 'obj.forge.story': '木板、石头和黏土，要在工作台旁边做。',
  'obj.forgeUp': '把铁匠炉放到地上', 'obj.forgeUp.story': '铁匠炉能把矿石炼成铁。',
  'obj.arrows': '做 4 支箭', 'obj.arrows.story': '箭塔和弓都靠箭。',
  'obj.tower': '造一座箭塔', 'obj.tower.story': '只要有箭，它会射杀靠近的东西。',
  'obj.towerUp': '把箭塔放到地上', 'obj.towerUp.story': '放在僵尸上岸的地方。',
  'obj.walls': '做 4 段木墙', 'obj.walls.story': '墙挡住它们，塔在后面射。',
  'obj.wallsUp': '围 4 段木墙', 'obj.wallsUp.story': '留一个自己能跑出去的缺口。',
  'obj.night': '守住第一夜', 'obj.night.story': '僵尸会从裂隙里爬出来。守到天亮。',
  'obj.farm': '开一块农田', 'obj.farm.story': '每次收获都会带回种子。',
  'obj.farmUp': '把农田放到地上', 'obj.farmUp.story': '找块平地，别贴着墙。',
  'obj.sow': '种下玉米', 'obj.sow.story': '带着种子点一下农田。',
  'obj.bow': '做一张弓', 'obj.bow.story': '弓够得着长矛够不着的东西：僵尸里的弓手，还有那些不肯靠近的。',
  'obj.shoot': '射 3 支箭', 'obj.shoot.story': '把弓拿在手里，点一只怪物；或者按空格，射向正在追你的最近一只。',
  'obj.upgrade': '升级一座塔', 'obj.upgrade.story': '在铁匠炉做升级件，给塔升到二级：打得更疼、射得更远、更快。',
  'obj.hold': '守住这座岛',
  'toast.objectiveDone': '完成：{what}',
  'toast.levelUp': '升到 {n} 级：生命更高，打得更疼', 'toast.waveCleared': '守住第 {n} 波：+{xp} 经验', 'toast.hungry': '饿得发慌：吃点东西才能回血',
  'title.heading': '孤岛守夜',
  'title.1': '白天采集，天黑前生起火',
  'title.2': 'WASD 移动 · 左键点东西干活 · 空格对最近的目标动手',
  'title.3': '左边是配方：先做斧头、镐子，再搭工作台',
  'title.4': '夜里僵尸从裂隙里爬出来，用围墙和箭塔守住营地',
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
  'over.3': '有庇护所就不会结束：搭一座，倒下后还能醒来',
  'down.heading': '你倒下了',
  'down.1': '你会在庇护所醒来，背包里的东西都还在',
  'down.2': '第 {day} 天 · 击杀 {kills} · 倒下 {deaths} 次',
  'down.respawn': '醒来  Enter',
  'banner.day': '第 {day} 天', 'banner.resumed': '进度已读取',
  'banner.daySub': '趁天亮，收集树枝、燧石和草',
  'banner.dusk': '黄昏', 'banner.duskSub': '裂隙在躁动：夜里僵尸会从那里出来',
  'banner.night': '黑夜', 'banner.nightSub': '僵尸从裂隙里出来了，守住营地',
  'banner.dawn': '第 {day} 天', 'banner.dawnSub': '天亮了，裂隙合上，僵尸被晒死了',
  'banner.respawn': '在庇护所醒来', 'banner.respawnSub': '你被打倒了：吃点东西，拿起武器，再来',
  'toast.muted': '已静音', 'toast.unmuted': '声音已打开',
  'toast.broken': '{name}用坏了', 'toast.torchOut': '火炬烧完了',
  'toast.needTool': '需要{tool}（按 C 切换配方制作）', 'tool.axe': '斧头', 'tool.pick': '镐子',
  'toast.bagFull': '背包满了，多的掉在了地上',
  'toast.cooked': '烤好了：{name}',
  'toast.noCook': '没有可以烤的食物，也没有柴火',
  'toast.fireOut': '火灭了，需要添柴：木材、树枝或草',
  'toast.needAmmo': '{name}需要{ammo}',
  'toast.noArrows': '没有箭了：在工作台做几支',
  'toast.leader': '首领从裂隙里出来了', 'toast.leaderDown': '首领倒下了：周围的僵尸乱了阵脚',
  'toast.upgraded': '{name}升到了二级',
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
  'hint.attack': '{name} · 点击攻击', 'hint.shoot': '{name} · 点击射击',
  'hint.pickup': '{name} ×{n} · 走过去捡起',
  'hint.fire': '{name} · 还能烧 {s} 秒 · 点击添柴或烤食物',
  'hint.fireOut': '{name} · 已熄灭 · 点击添柴',
  'hint.ammo': '{name} · 弹药 {have}/{cap} · 点击装填',
  'hint.upgrade': '升级：{name}', 'hint.upgradeNow': '点击升级（{name}）', 'hint.level2': '二级',
  'hint.chest': '{name} · 点击打开',
  'hint.tech': '{name} · 耐久 {hp} · 站在旁边解锁配方',
  'hint.hp': '{name} · 耐久 {hp}',
  'hint.work': '{name} · 点击{verb}',
  'hint.needAxe': '（需要斧头）', 'hint.needPick': '（需要镐子）',
  'hint.farmEmpty': '{name} · 点击种玉米（需要种子）',
  'hint.farmGrowing': '{name} · 玉米，还有 {s} 秒成熟',
  'hint.farmRipe': '{name} · 玉米熟了，点击收获',
  'hint.shelter': '{name} · 倒下以后会在这里醒来',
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
