// The saved games: one per map, as a `.dl` sheet in the browser's storage, by stage's save module
// (@holtjs/stage/save). When they are written and thrown away follows the original:
//   · every 200 seconds of play, and when the page goes out of sight or is left (Game.run, GameScreen.a)
//   · 「重新开始」, 「再来一局」 and a battle started from the menu throw the map's game away (C.d, GameManager.a,
//     MatchMaker.c); opening a map that has one goes on with it (World.m).
// No engine in here: tools/save-check.mjs runs it in Node.
import { createSaveSlotStore, createWebStorageSaveBackend, defineSaveCodec } from '@holtjs/stage/save';
import { isSave, loadSimulation, saveSimulation } from './sim/save.js';

/** Seconds of play between two saves (GameManager: 200). */
export const AUTOSAVE = 200;

const codec = defineSaveCodec({
  gameId: 'tomb-defenders-remake',
  currentVersion: 1,
  wireFormat: 'datasheet',
  summarize: (data) => ({ map: data.map, seconds: Math.floor(data.time), wave: data.state.waveIndex }),
  validate: isSave,
});

export class Saves {
  /** @param storage  the browser's localStorage, or null (then the games last as long as the page) */
  constructor(storage) {
    this.store = createSaveSlotStore({ codec, backend: createWebStorageSaveBackend(storage), maxBackups: 1 });
    this.failed = null; // why the last save could not be written
  }

  /** Is there a game to go on with? */
  has(map) {
    return this.store.inspect(map) !== null;
  }

  /** Writes the game down. A battle that is over is not one to come back to. False when the storage refuses. */
  save(sim, objectives = []) {
    if (sim.over) {
      this.clear(sim.mapKey);
      return true;
    }
    try {
      this.store.save(sim.mapKey, saveSimulation(sim, objectives));
      this.failed = null;
      return true;
    } catch (err) {
      this.failed = err; // full, or not allowed
      return false;
    }
  }

  /** The game saved on that map: `{ sim, objectives }`, or null when there is none that can be read. */
  load(sheets, map) {
    const found = this.store.load(map);
    if (!found.ok || found.data.map !== map) return null;
    try {
      const sim = loadSimulation(sheets, found.data);
      return sim.player ? { sim, objectives: found.data.objectives } : null;
    } catch (err) {
      console.warn('the saved game cannot be read', err);
      return null;
    }
  }

  clear(map) {
    this.store.clear(map);
  }
}
