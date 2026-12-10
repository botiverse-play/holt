// What the objective panel says for each objective of the maps (maps.dl -> objectives -> id). The wording is
// this remake's own; `{Name}` stands for a record, by the original's name, and is replaced with its label.
export const OBJECTIVE_TEXT = {
  // while a wave is on
  Wave: '敌人来了！不惜一切保护好{Krafteer}！',
  LastWave: '敌人来了！不惜一切保护好守夜者！',
  // Battle Island
  Battle: '在所有敌人的进攻中保护好守夜者',
  // Archipelago
  'Pick.Medicine': '捡起{Medicine}',
  'Castaway.Intro': '这是怎么回事？这地方被诅咒了吗？这些{Krafteer}需要帮助，把{Medicine}给他们。',
  'Pick.FirstStick': '我们得建一座堡垒。先捡一根{Stick}',
  'Pick.Flint': '捡{Flint}，做工具要用',
  'Pick.Vine': '采一根{Vine}，用来绑工具',
  'Craft.StoneAxe': '做一把{StoneAxe}来砍树',
  'Break.Tree': '需要一堆{Campfire}：砍倒一棵{DeadTree}',
  'Pick.WoodLog': '捡{WoodLog}，放进{Campfire}里烧',
  'Pick.Straw': '再捡一把{Straw}来引火',
  'Pick.Flint2': '再捡一块{Flint}来点{Campfire}',
  'Craft.Campfire': '生起{Campfire}，夜里用得上',
  'Pick.WoodLog2': '捡{WoodLog}',
  'Craft.Table': '搭一张{WoodTable}来做工具',
  'Craft.StoneSpear': '在{WoodTable}上做一支{StoneSpear}',
  Hunt: '猎一只动物',
  'Extract.Meat': '用{StoneSpear}从猎物身上取{Meat}',
  'Pick.Meat': '捡起猎物的{Meat}',
  'Craft.CookedMeat': '在{Campfire}上把{Meat}烤熟，更耐饿',
  'Consume.CookedMeat': '吃{CookedMeat}：体力充足时会回血',
  'Pick.Fur': '从动物身上取{Fur}，用来做{Map}',
  'Pick.Bones': '捡{Bones}，用来烧{Charcoal}',
  'Craft.Charcoal': '在{Campfire}里烧出{Charcoal}',
  'Craft.Map': '做一张{Map}，认路更方便',
  'Wave.PowerGem': '开始这一波进攻，拿到{PowerGem}',
  'Pick.PowerGem': '是{PowerGem}！捡起来，建防御塔要用',
  'Break.BambooTree': '砍一棵{BambooTree}取{Bamboo}',
  'Pick.Bamboo': '捡{Bamboo}，用来做{Arrow}',
  'Craft.Arrows': '做{Arrow}',
  'Break.Log': '劈开{WoodLog}取{Plank}',
  'Pick.Plank': '捡{Plank}',
  'Craft.ArrowTower': '建一座{ArrowTower}',
  'Break.Plank': '劈开{Plank}取{Stick}',
  'Craft.WoodFence': '围着{Monolith}建{WoodFence}',
  'Link.Krafteer': '该去岛上探索了，请{Krafteer}来帮你。',
  'Break.PalmTree': '砍一棵{Palmtree}取{PalmLeaf}',
  'Pick.PalmLeaf': '捡 2 片{PalmLeaf}，用来搭{LeafShelter}',
  'Craft.LeafShelter': '搭一座{LeafShelter}：倒下后在这里重生',
  'Craft.Stash': '做一个{Stash}来存放物品',
  'Craft.Torch': '做一支{LightedTorch}，夜里照明',
  'Craft.StonePick': '做一把{StonePick}来开采{Boulder}',
  'Break.Boulder': '敲碎巨石',
  'Pick.Stone': '捡{Stone}',
  'Craft.Furnace': '建一座{Furnace}来炼{IronIngot}',
  'Pick.IronOre': '从{IronMine}采{IronOre}',
  'Craft.IronIngot': '在{Furnace}里炼出{IronIngot}，能造更多东西',
  'Craft.Anvil': '造一座{Anvil}',
  'Craft.Machete': '打一把{Machete}',
  'Craft.WoodTent': '把{LeafShelter}升级成{WoodTent}',
  'Hunt.Spider': '猎一只{Spider}，它们在岩石里筑巢',
  'Pick.DeadSpider': '捡起{DeadSpider}',
  'Craft.PoisonArrow': '在{WoodTable}上做{PoisonArrow}',
  'Craft.PoisonArrowTower': '建一座{PoisonArrowTower}',
  'Craft.StonePoisonArrowTower': '把{PoisonArrowTower}升级成{StonePoisonArrowTower}',
  'Craft.StoneHouse': '把{WoodTent}升级成{StoneHouse}',
  'Craft.PitTrap': '挖一个{PitTrap}保护基地',
  'Craft.Plantation': '开一块{Plantation}',
  'Craft.CornCrops': '在另一块{Plantation}上种{CornCrops}',
  'Craft.TameHog': '驯服一头{Hog}来收集{Fertilizer}',
  'Craft.FertilizedCornCrops': '把{TamedHog}的{Fertilizer}施在{CornCrops}上',
  'Craft.CornBread': '在{Furnace}里烤{CornBread}',
  'Craft.WaterWell': '在{WaterSpring}上建一口{WaterWell}',
  'Craft.Raft': '在水边造一艘{Raft}，去附近的岛上探索。',
  'Craft.TamedWolf': '到北边的雪地找一只{BabyWolf}并驯服它。',
  'Pick.FireGem': '击败{FireEnemyLeader}，捡起{FireGem}',
  'Craft.FireTower': '建一座{FireTower}',
  'Craft.FireSword': '在{Anvil}上打一把{FireSword}',
  'Craft.StoneFireTower': '把{FireTower}升级成{StoneFireTower}',
  'Craft.LandMine': '用{PowerGem}做{LandMine}保护基地',
  'Pick.IceGem': '击败{IceEnemyLeader}，捡起{IceGem}',
  'Craft.IceTower': '建一座{IceTower}',
  // Bridge
  'Bridge.Intro': '你证明了自己是个好领袖，请同伴跟着你。',
  'Craft.Deck': '得搭一座桥到对岸去。铺{Deck}，躲开鲨鱼。',
  'Craft.FishNet': '做一张{FishNet}来捕鱼',
  'Craft.CookedFish': '在{Campfire}上烤{Fish}',
  'Bridge.End': '渡过满是鲨鱼的海，击败所有敌人。',
};

import { findDna } from './sim/objectives.js';

/** The panel's text for an objective: its sentence with every `{Name}` replaced by that record's label. */
export function objectiveText(o, registry, labelOf) {
  const text = OBJECTIVE_TEXT[o.id] ?? o.id;
  return text.replace(/\{(\w+)\}/g, (whole, name) => {
    const dna = findDna(registry, name);
    return dna ? labelOf(dna) : name;
  });
}
