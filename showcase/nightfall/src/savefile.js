// The save as one document, to carry it from one device to another: the run in hand (the game's own base64 save), the
// map it is on, and the levels finished. Nothing here touches the page or the storage: the game hands it the text.
import { MAPS } from './world.js';
import { levelById } from './levels.js';

export const SAVE_FORMAT = 'nightfall-save';
export const SAVE_VERSION = 1;
const MAX_CHARS = 4 * 1024 * 1024; // a save is tens of kilobytes; anything this long is not one

/** The save as a document. `run` is the game's own base64 save, or null when no run is in hand. */
export function makeSave({ run = null, map, levels = [], now = new Date() }) {
  return JSON.stringify({ game: SAVE_FORMAT, version: SAVE_VERSION, savedAt: now.toISOString(), map, run, levels }, null, 1);
}

/**
 * A document read back: { ok: true, save: { map, run, levels } }, or { ok: false, why }.
 * `why` says what was wrong: tooBig, notJson, notASave, version, map or run. Whether the run fits its world is for
 * the game to say: only it can decode it.
 */
export function parseSave(text) {
  if (typeof text !== 'string' || text.length > MAX_CHARS) return { ok: false, why: 'tooBig' };
  let doc;
  try { doc = JSON.parse(text); } catch { return { ok: false, why: 'notJson' }; }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc) || doc.game !== SAVE_FORMAT) return { ok: false, why: 'notASave' };
  if (doc.version !== SAVE_VERSION) return { ok: false, why: 'version' };
  if (!MAPS.some((m) => m.id === doc.map)) return { ok: false, why: 'map' };
  const run = doc.run ?? null;
  if (run !== null && (typeof run !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(run))) return { ok: false, why: 'run' };
  const levels = Array.isArray(doc.levels) ? doc.levels.filter((id) => levelById(id)) : [];
  return { ok: true, save: { map: doc.map, run, levels: [...new Set(levels)] } };
}
