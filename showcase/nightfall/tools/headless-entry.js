// Node entry for @holtjs/stage/headless: boots the real game scene on the Canvas2D renderer, with no browser.
import fs from 'node:fs';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { createHeadlessStage } from '@holtjs/stage/headless';
import { Nightfall } from '../src/game.js';
import { setAtlasCanvas } from '../src/atlas.js';
import { VIEW_W, VIEW_H } from '../src/config.js';

export { installBot } from './bot.js';
export { installFishing } from './bot-fishing.js';
export { installLook } from './bot-look.js';
export { installSiege } from './bot-siege.js';

export async function bootHeadless({ atlasPaths, fps = 60, query = '?autostart=1', fonts = [] }) {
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
  const stage = createHeadlessStage({ createCanvas, width: VIEW_W, height: VIEW_H, fps, scene: new Nightfall() });
  return { stage, scene: globalThis.window.__game };
}
