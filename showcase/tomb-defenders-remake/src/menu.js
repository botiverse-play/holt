// The main menu, read from game.dl: the scene the original shows behind its menu and the four things in it
// that are the menu. No engine in here: tools/menu-check.mjs runs it in Node.
//
// The original (4.0.3, MainMenuScreen) has no list of buttons and no level select. It shows a corner of one
// map with a camp on it, and writes a label over four of the things there; a tap on one of them opens its
// dialog. game.dl's `menu` names the map, the time of day, where the camera looks and the things; `levels`
// names the levels and their modes. What each tag opens is the original's code, written out in ENTRIES.
import { recordsOf } from './world.js';

/** The original's own strings (translation.properties, `en`), next to what the page shows. */
export const TEXT = {
  story: { en: 'Play Survival', zh: '生存模式' },
  storyAbout: { en: 'Survive, build and defend your fortress against the evil forces', zh: '生存、建造，守住你的堡垒，抵挡邪恶势力。' },
  battle: { en: 'Quick Battle', zh: '快速战斗' },
  battleAbout: { en: 'Join other players to fight one battle and prove your skills', zh: '和其他玩家一起打一场战斗，证明你的本事。' },
  join: { en: 'Join Game', zh: '加入游戏' },
  start: { en: 'Start game', zh: '开始游戏' },
  resume: { en: 'Continue Game', zh: '继续游戏' },
  reset: { en: 'Restart', zh: '重新开始' },
  resetConfirm: { en: 'Are you sure you want to delete the current and start a new game?', zh: '确定要删掉现在这局，重新开始吗？' },
};

/**
 * What a tagged thing of the menu scene is: the label over it and the dialog a tap opens.
 * `mode` is the game mode its dialog starts; `ready` says whether this remake can start it yet.
 */
export const ENTRIES = {
  // the local player: the original writes the player's name over it and opens the character editor
  player: { label: '漂流者', title: '漂流者', about: '这是你。原版在这里改名字和外观。', missing: '角色编辑器还没有复刻。' },
  // StartLevelDialog: the level `menu.world` names, in Story mode
  fortress: { label: TEXT.story.zh, title: TEXT.story.zh, about: TEXT.storyAbout.zh, mode: 'Story', missing: '生存模式还没有复刻：现在只能看看它的地图。' },
  // StartBattleDialog: one of the levels whose mode is Battle, at random
  battle: { label: TEXT.battle.zh, title: TEXT.battle.zh, about: TEXT.battleAbout.zh, mode: 'Battle', note: '联机还没有复刻，这里是一个人打。' },
  // HostsDialog: the games found on the network
  join: { label: TEXT.join.zh, title: TEXT.join.zh, about: '加入别人开的局。', missing: '联机还没有复刻。' },
};

/** A record's id from what the sheet writes: an id ("stone_house") or the original's name ("PlayerMale"). */
function idOf(token, records) {
  if (records.some((r) => r.id === token)) return token;
  return records.find((r) => r.name === token)?.id ?? null;
}

/** The key of the map of maps.dl that the original calls `name` ("Coast" -> "coast"). */
export function mapKeyOf(maps, name) {
  return Object.keys(maps).find((k) => maps[k]?.terrain && maps[k].name === name) ?? null;
}

/**
 * The levels of game.dl, in the sheet's order: `{ id, key, mode, unlocked }`. A level without a mode is a
 * Story level. As LevelManager.e does it: the Story levels are a chain, the first is open and each next one
 * opens when the one before is completed (`completed` holds the ids that are); the others are always open.
 */
export function levelsOf(sheets, completed = new Set()) {
  const list = sheets.game.levels?.[0]?.children ?? [];
  let open = true;
  return list.map((l) => {
    const mode = l.mode ?? 'Story';
    const level = { id: l.id, key: mapKeyOf(sheets.maps, l.id), mode, unlocked: mode !== 'Story' || open };
    if (mode === 'Story') open = completed.has(l.id);
    return level;
  });
}

/**
 * The menu of game.dl:
 *   world     the level the Story entry starts (the original's default when the sheet names none: Archipelago)
 *   mapKey    the map the scene stands on
 *   time, humidity   the scene's time of day and weather, as the sheet gives them (the page draws neither yet)
 *   camera    how far from the local player the camera looks, in cells (the scene's camera follows the `player`
 *             thing with this offset: MainMenuScreen.r writes cameraX/cameraY into the camera's offset vector)
 *   adds      what the scene places, for buildWorld: `{ dna, x, y, tag, h, rotation }`; `dna` is one record id
 *   entries   the tagged things that are the menu: `{ tag, x, y, h, ...ENTRIES[tag] }`; `h` is how high over
 *             the thing its label stands, in tiles (the original's default is 1)
 */
export function readMenu(sheets) {
  const m = sheets.game.menu?.[0];
  if (!m) throw new Error('game.dl has no menu');
  const records = recordsOf(sheets.content);
  const mapName = m.map ?? 'Coast';
  const mapKey = mapKeyOf(sheets.maps, mapName);
  if (!mapKey) throw new Error(`the menu stands on the map "${mapName}", which maps.dl does not have`);
  const adds = [];
  const entries = [];
  for (const c of m.children ?? []) {
    // "PlayerMale PlayerFemale": the original takes the one the player's skin is; the page has one player
    const tokens = String(c.dna).split(/\s+/).filter(Boolean);
    const id = idOf(tokens[0], records);
    if (!id) throw new Error(`the menu places "${c.dna}", which is not a record of content.dl`);
    const add = { dna: id, x: c.x, y: c.y, tag: c.tag, h: c.h ?? 1, ...(c.rotation === undefined ? {} : { rotation: c.rotation }) };
    adds.push(add);
    if (ENTRIES[c.tag]) entries.push({ tag: c.tag, x: c.x, y: c.y, h: add.h, ...ENTRIES[c.tag] });
  }
  return { world: m.world ?? 'Archipelago', mapName, mapKey, time: m.time ?? 0, humidity: m.humidity ?? 0, camera: [m.cameraX ?? 0, m.cameraY ?? 0], adds, entries };
}

/**
 * The menu's zoom while its labels show (MainMenuScreen.d sets the scene camera's zoom to 0.6): things are 0.6
 * as big as in a game. At that zoom the four entries, which the sheet spreads over 10 by 6 cells, are all in view.
 */
export const MENU_ZOOM = 0.6;

/** Where the menu's camera looks, in cells: the local player's cell and the sheet's offset. */
export function menuTarget(menu) {
  const p = menu.adds.find((a) => a.tag === 'player') ?? menu.adds[0];
  return [p.x + 0.5 + menu.camera[0], p.y + 0.5 + menu.camera[1]];
}

/**
 * The yaw (src/motion.js: a figure with yaw `a` faces (sin a, cos a) in the map's x and y) of a thing the sheet
 * turns by `rotation` degrees. The sheet's 0° faces +x and 90° faces +y: with that, the four players of the
 * menu scene all face the campfire between them.
 */
export const yawOf = (rotation) => Math.PI / 2 - (rotation * Math.PI) / 180;

/**
 * What a dialog's main button does: `{ label, go }` with `go` the page's query to open, or `{ label, disabled }`.
 * A map with a saved game (`saves`, src/saves.js) is gone on with, or reset: StartLevelDialog. A battle always starts
 * anew: `fresh` is the map whose saved game goes first (MatchMaker.c).
 * `pick` chooses among several levels (the original shuffles the Battle levels and takes the first).
 */
export function actionsOf(entry, sheets, menu, pick = (list) => list[Math.floor(Math.random() * list.length)], saves = null) {
  const levels = levelsOf(sheets);
  if (entry.mode === 'Battle') {
    const battles = levels.filter((l) => l.mode === 'Battle' && l.key);
    if (battles.length === 0) return [{ label: TEXT.start.zh, disabled: true }];
    const { key } = pick(battles);
    return [{ label: TEXT.start.zh, go: `?map=${key}`, fresh: key }];
  }
  if (entry.mode === 'Story') {
    const level = levels.find((l) => l.id === menu.world);
    // the story level the menu's world names; its map is played (what is still missing of the story is in the README)
    if (level?.key && saves?.has(level.key)) return [{ label: TEXT.resume.zh, go: `?map=${level.key}` }, { label: TEXT.reset.zh, reset: level.key }];
    return level?.key ? [{ label: TEXT.start.zh, go: `?map=${level.key}` }] : [{ label: `${TEXT.start.zh}（未复刻）`, disabled: true }];
  }
  return [];
}
