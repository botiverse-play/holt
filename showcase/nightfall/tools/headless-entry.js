// Node entry for @holtjs/stage/headless: boots the real game scene with no browser, on the Canvas2D renderer or on
// native Headless WebGPU (`renderer: 'auto' | 'webgpu'`, stage 0.14.0).
import fs from 'node:fs';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { createHeadlessStage, createHeadlessStageAsync } from '@holtjs/stage/headless';
import { Nightfall } from '../src/game.js';
import { setAtlasCanvas } from '../src/atlas.js';
import { initLang } from '../src/i18n.js';
import { VIEW_W, VIEW_H } from '../src/config.js';

export { installBot } from './bot.js';
export { installFishing } from './bot-fishing.js';
export { installLook } from './bot-look.js';
export { installSiege } from './bot-siege.js';
export { installWeather } from './bot-weather.js';
export { installPieces } from './bot-pieces.js';
export { installFixes } from './bot-fixes.js';
export { installLevels } from './bot-levels.js';
export { installNights } from './bot-nights.js';
export { installMenu } from './bot-menu.js';
export { installWavebase } from './bot-wavebase.js';
export { installSea } from './bot-sea.js';
export { installFeedback } from './bot-feedback.js';
export { installPad } from './bot-pad.js';
export { installTooltip } from './bot-tooltip.js';
export { installSave } from './bot-save.js';
export { installHover } from './bot-hover.js';
export { installChest } from './bot-chest.js';
export { installTree } from './bot-tree.js';
export { installBag } from './bot-bag.js';
export { installFeel } from './bot-feel.js';

export async function bootHeadless({ atlasPaths, fps = 60, query = '?autostart=1', fonts = [], renderer = 'canvas' }) {
  for (const font of fonts) GlobalFonts.registerFromPath(font);
  GlobalFonts.loadSystemFonts();
  const pages = [];
  for (const file of atlasPaths) {
    const image = await loadImage(fs.readFileSync(file));
    const canvas = createCanvas(image.width, image.height);
    canvas.getContext('2d').drawImage(image, 0, 0);
    pages.push(canvas);
  }
  setAtlasCanvas(pages);
  // The game is browser code and expects a window and a document. The engine's headless stage needs neither; these
  // are only here for the game's own calls (devicePixelRatio, location.search, createElement('canvas')).
  globalThis.window = {
    devicePixelRatio: 1,
    innerWidth: VIEW_W,
    innerHeight: VIEW_H,
    location: { search: query, href: `file:///nightfall.html${query}` },
    addEventListener() {},
  };
  globalThis.document = { createElement: () => createCanvas(8, 8), getElementById: () => null };
  // The page picks its language as it loads (main.js); a headless run has no page, so it is done here: the same
  // words as the browser, in the language the query asks for.
  initLang(query);
  // There is no page, so there is no storage either: a map in memory stands in for localStorage, and what the game
  // saves, reads and clears is real for the length of the run.
  if (typeof globalThis.localStorage === 'undefined') {
    const mem = new Map();
    globalThis.localStorage = {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => { mem.set(k, String(v)); },
      removeItem: (k) => { mem.delete(k); },
      clear: () => mem.clear(),
    };
  }
  const game = new Nightfall();
  // 'auto' and 'webgpu' go through the async initializer, which finds native WebGPU when the machine has it; 'auto'
  // falls back to Canvas2D when it does not.
  const stage = renderer === 'canvas'
    ? createHeadlessStage({ createCanvas, width: VIEW_W, height: VIEW_H, fps, scene: game })
    : await createHeadlessStageAsync({ renderer, createCanvas, width: VIEW_W, height: VIEW_H, fps, scene: game });
  return { stage, scene: globalThis.window.__game };
}
