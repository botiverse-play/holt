// 孤岛守夜 v4 — entry point. Bundled by build.mjs into one self-contained dist/nightfall.html
// (the sprite atlas is embedded, so the file needs no network and no server).
import { AUTO, Game, Scale } from '@holtjs/stage';
import { Nightfall } from './game.js';
import { loadAtlas, setAtlasCanvas } from './atlas.js';
import { VIEW_W, VIEW_H } from './config.js';
import { initLang, getLang, t } from './i18n.js';
import { initPwa } from './pwa.js';

async function boot() {
  initLang(); // English unless the URL (?lang=zh) or the last choice says otherwise
  initPwa(t); // full screen, add to the home screen, the offline copy: none of it is needed to play
  const screen = document.getElementById('boot');
  const label = screen?.querySelector('span');
  if (label) label.textContent = t('boot.loading');
  try {
    // Let the browser paint the loading screen before the heavy work: decoding the 8 MB atlas and starting WebGL.
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    setAtlasCanvas(await loadAtlas());
    window.__stage = new Game({
      type: AUTO, parent: document.getElementById('stage'), width: VIEW_W, height: VIEW_H, backgroundColor: '#17222b',
      scale: { mode: Scale.NONE }, scene: [Nightfall],
    });
  } catch (err) {
    // Nothing would replace the loading screen: say what went wrong instead of spinning forever.
    if (screen) {
      screen.classList.add('failed');
      if (label) label.textContent = t('boot.failed', { error: err?.message ?? String(err) });
    }
    throw err;
  }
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

// Opened with no network: the copy kept on this device plays the same, and it is worth saying so once, at the start
// of a run (a dialog is over the toast).
if (!navigator.onLine && navigator.serviceWorker?.controller) {
  const say = () => (window.__game?.mode === 'play' ? window.__game.say('pwa.offline', 5000) : setTimeout(say, 400));
  say();
}
