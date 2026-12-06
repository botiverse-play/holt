// Node entry for the fair-play bot (tools/playbot.mjs): builds the real game scene for one run of a rollout, with no
// rendering. The scene reads its options from window.location.search, as it does in a browser.
import fs from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { Nightfall } from '../src/game.js';
import { setAtlasCanvas } from '../src/atlas.js';
import { VIEW_W, VIEW_H } from '../src/config.js';
import { playBot } from './bot-play.js';

export { VIEW_W, VIEW_H };

/** Load the atlas once: the game asks for frame sizes by name, and nothing is ever drawn in a rollout. */
export async function loadAtlas(root) {
  const pages = [];
  for (const file of ['atlas.webp', 'atlas-1.webp']) {
    const image = await loadImage(fs.readFileSync(`${root}/assets/${file}`));
    const canvas = createCanvas(image.width, image.height);
    canvas.getContext('2d').drawImage(image, 0, 0);
    pages.push(canvas);
  }
  setAtlasCanvas(pages);
}

export { playBot };
export { RECIPES } from '../src/data.js';

/** A fresh game for one run. The engine fills it in (the scene's create) when the rollout's stage takes it. */
export function makeScene(query) {
  globalThis.window.location.search = query;
  globalThis.window.location.href = `file:///nightfall.html${query}`;
  return new Nightfall();
}
