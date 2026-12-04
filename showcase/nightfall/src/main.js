// 孤岛守夜 v4 — entry point. Bundled by build.mjs into one self-contained dist/nightfall.html
// (the sprite atlas is embedded, so the file needs no network and no server).
import { AUTO, Game, Scale } from '@holtjs/stage';
import { Nightfall } from './game.js';
import { loadAtlas, setAtlasCanvas } from './atlas.js';
import { VIEW_W, VIEW_H } from './config.js';
import { initLang, getLang } from './i18n.js';

async function boot() {
  initLang(); // English unless the URL (?lang=zh) or the last choice says otherwise
  setAtlasCanvas(await loadAtlas());
  window.__stage = new Game({
    type: AUTO, parent: document.getElementById('stage'), width: VIEW_W, height: VIEW_H, backgroundColor: '#17222b',
    scale: { mode: Scale.NONE }, scene: [Nightfall],
  });
}

// The scene publishes itself as window.__game when its create() runs.
window.__demoInfo = () => {
  const scene = window.__game;
  if (!scene) return null;
  const p = scene.player;
  return {
    mode: scene.mode, map: scene.mapId, lang: getLang(), swim: scene.player.swim, phase: scene.phase, day: scene.day, dayT: Math.round(scene.dayT),
    hp: Math.round(p.hp), hunger: Math.round(p.hunger),
    inv: p.inv.map((s) => (s ? `${s.itemId}x${s.count}` : '-')).join(' '), hand: p.hand,
    structures: scene.structures.map((s) => s.id).join(','), zombies: scene.zworld.count, kills: scene.kills,
    renderer: scene.game.renderer?.type === 2 ? 'WebGL2' : scene.game.renderer?.type === 3 ? 'WebGPU' : 'Canvas2D',
  };
};

boot();
