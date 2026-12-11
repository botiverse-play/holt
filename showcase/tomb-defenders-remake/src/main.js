// 卡塔尔坟墓守卫者重制版 — the page. Reads the four sheets, builds the world of one map and shows it in 3D.
//
// With no query the page opens on the main menu (src/menu.js, src/menu-screen.js); the menu opens a game by its
// query. Any of the parameters below except the size opens a game directly.
//
//   ?screen=menu     the main menu (with ?capture=1, for the tools)
//   ?map=<key>       which map of maps.dl (default battle_island)
//   ?sim=0           show motion.js's patrol instead of the simulation (the simulation runs on Battle maps)
//   ?play=0          watch the battle from outside instead of playing it (the player is then not in the battle)
//   ?seed=<n>        the simulation's seed (default 1)
//   ?from=<seconds>  where in the battle a clip starts (default 0): the simulation is run to that time first
//   ?clock=<seconds> the picture's time of day, of 1440 (720 is noon); without it, the simulation's
//   ?capture=1       no loop: the tools drive frames with window.__renderFrame(t) and read window.__RENDER_DONE__
//   ?w=1280&h=720    the size of the frame (a phone's is smaller: src/phone.js)
//   ?gpu=webgl2      which of the engine's backends draws (webgpu, webgl2, software); without it, the engine chooses
import { OrbitControls3D, createEngine, isRgbaFrameBlank3D } from '@holtjs/stage/entity';
import contentDl from '../data/content.dl';
import gameDl from '../data/game.dl';
import mapsDl from '../data/maps.dl';
import rulesDl from '../data/rules.dl';
import { WALK_CYCLE } from './figure.js';
import { Country, Loudspeaker } from './audio.js';
import { Effects, readEffects } from './fx.js';
import { Markers } from './markers.js';
import { readMenu } from './menu.js';
import { MenuScreen } from './menu-screen.js';
import { Night } from './night.js';
import { Particles } from './particles.js';
import { Phone, frameOf } from './phone.js';
import { Play } from './play.js';
import { VIEW, buildScene, focusOf } from './render.js';
import { CAPACITY, SimulationView, groundAt } from './show.js';
import { AUTOSAVE, Saves } from './saves.js';
import { Simulation } from './sim/world.js';
import { buildWorld, readSheets } from './world.js';

const params = new URLSearchParams(location.search);
const capture = params.get('capture') === '1';
const from = Number(params.get('from') ?? 0);
const [frameW, frameH] = frameOf(window);
const W = Number(params.get('w') ?? frameW);
const H = Number(params.get('h') ?? frameH);
const playable = params.get('play') !== '0';
// the menu, unless the query asks for a game (or for a frame of one, as the tools do)
const GAME_PARAMS = ['map', 'sim', 'play', 'seed', 'from', 'capture', 't'];
const onMenu = params.has('screen') ? params.get('screen') === 'menu' : !GAME_PARAMS.some((k) => params.has(k));
/** Opens the page with another query: the menu starts a game this way, and a game goes back to the menu. */
const go = (query) => {
  location.search = query;
};

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

async function main() {
  const sheets = readSheets({ content: contentDl, maps: mapsDl, game: gameDl, rules: rulesDl });
  const menu = onMenu ? readMenu(sheets) : null;
  const key = menu ? menu.mapKey : (params.get('map') ?? 'battle_island');
  const world = buildWorld(sheets, key, menu?.adds);
  // The map is the simulation's: its entities are what the page draws. A battle can also be watched (`play=0`);
  // a story map is simulated only when it is played (it is drawn around its player), else it is shown as placed.
  const story = world.settings?.mode === 'Story';
  const simulate = !menu && params.get('sim') !== '0' && (world.settings?.mode === 'Battle' || (story && playable));
  const play = simulate && playable;
  let seed = Number(params.get('seed') ?? 1);
  // A game that is played is kept (src/saves.js): opening its map goes on with it. The tools' queries — a seed, a time,
  // a single frame — ask for one exact run and neither read nor write one.
  const saves = new Saves(globalThis.localStorage ?? null);
  const keep = play && !capture && !params.has('seed') && !params.has('from');
  const saved = keep ? saves.load(sheets, key) : null;
  const makeSim = () => new Simulation(sheets, key, { seed, player: play });

  const errors = [];
  // the engine takes the best the browser has: WebGPU, else WebGL2, else its own software renderer
  const engine = await createEngine({ width: W, height: H, msaaSamples: 4, backendPreference: params.get('gpu') ?? 'auto' });
  engine.onBackendChanged = ({ from: was, to, reason }) => errors.push(`${was} gave way to ${to}: ${reason}`);
  const view = buildScene(engine, world, { aspect: W / H, ...(simulate ? { things: [], slots: CAPACITY, capacity: story ? 4096 : 1024 } : {}) });
  const live = simulate ? new SimulationView(view, world, saved?.sim ?? makeSim()) : null;
  // What is heard (src/audio.js): made when it is first needed, and only once the user has touched the page.
  const speaker = new Loudspeaker({ make: () => (globalThis.AudioContext ? new AudioContext() : null), store: globalThis.localStorage ?? null });
  for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, () => speaker.unlock());
  document.addEventListener('visibilitychange', () => speaker.sleep(document.hidden));
  // every button of the interface clicks (Sounds.j)
  document.getElementById('ui').addEventListener('click', (ev) => ev.target.closest('button[data-kind]') && speaker.play('Click1'));
  const country = live ? new Country(sheets.game.environment, speaker) : null;
  if (menu) speaker.listen('Menu');
  window.__sound = speaker;
  // What the sheet says happens when something happens: particles, camera shake, wobble.
  let effects = null;
  if (live) {
    const particles = new Particles(view.scene);
    effects = new Effects(readEffects(sheets.game), particles, {});
    live.attachEffects(effects, particles);
    live.speaker = speaker;
  }

  const phone = capture ? null : new Phone(window, { offer: menu !== null });
  window.__phone = phone;
  const canvas = document.getElementById('view');
  document.documentElement.style.setProperty('--shape', String(W / H));
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const blit = (rgba) => ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), W, H), 0, 0);
  // the hour: what the frame shows by day is darkened and lit as the original does it
  const night = live ? new Night({ canvas, world, clock: params.has('clock') ? Number(params.get('clock')) : null }) : null;
  let orbit = null; // the controls of a battle that is watched, which move the camera themselves
  const shade = (dt) => {
    if (!night) return;
    const seen = orbit ? { pose: { position: view.camera.entity.transform.position, target: view.camera.lookAtTarget ?? orbit.target } } : view;
    night.update(dt, live.sim, seen.pose.target);
    night.paint(ctx, seen, live.sim, live.nearList ?? live.sim.entities, live.particles?.live ?? []);
  };
  window.__night = night;
  const hud = document.getElementById('hud');
  let keepSaving = null; // writes the game down, when it is one that is kept
  let game = null; // the Play, when the page is played rather than watched
  const restart = () => {
    seed += 1;
    if (keep) saves.clear(key);
    live.restart(makeSim());
    game?.reset();
  };
  if (play) {
    game = new Play({ canvas, ui: document.getElementById('ui'), view, world, live, restart, speaker, done: saved?.objectives, toMenu: () => go(''), markers: new Markers(view.scene, world) });
    hud.style.display = 'none';
    if (keep) {
      const write = () => {
        if (!saves.save(live.sim, game.done)) game.toast('存档失败：浏览器不让写，或者满了');
      };
      keepSaving = { next: live.sim.time + AUTOSAVE, write };
      document.addEventListener('visibilitychange', () => document.hidden && write());
      window.addEventListener('pagehide', write);
    }
    window.__game = game; // what the page's own probes read (tools/, scratch/)
  }

  const menuScreen = menu ? new MenuScreen({ canvas, ui: document.getElementById('ui'), view, world, sheets, menu, go, speaker, saves }) : null;
  if (menuScreen) {
    hud.style.display = 'none';
    window.__menu = {
      state: () => menuScreen.state(),
      tap: (tag) => menuScreen.tapEntry(tag),
      press: (data) => menuScreen.press(data),
      menu,
    };
  }

  const focus = live ? live.subject() : focusOf(world);
  const middle = [world.size / 2, 0, world.size / 2];
  const wide = VIEW.tilesAcross / (world.size * 1.25); // far enough to see the whole map
  /**
   * The camera's path for a clip of `seconds` length (when the battle is watched, not played): the whole map
   * from above, then down to the original's framing on what the map places, then a push in on the first figure —
   * the krafteer, around which a battle is fought. The target drifts in a small circle while the camera is far,
   * so the overview is not a still. The simulation starts slower than the patrol did (its first enemies need
   * twenty seconds to reach the fort), so a battle takes the overview for its first fifth and is close on the
   * krafteer from three fifths on.
   */
  const path = (t, seconds = 12) => {
    const k = smooth((t - seconds * (live ? 0.13 : 0.3)) / (seconds * (live ? 0.2 : 0.35)));
    const close = smooth((t - seconds * (live ? 0.6 : 0.65)) / (seconds * (live ? 0.2 : 0.3)));
    const a = t * 0.22;
    const r = (1 - k) * world.size * 0.08;
    const target = [middle[0] + (focus[0] - middle[0]) * k + Math.cos(a) * r, 0, middle[2] + (focus[2] - middle[2]) * k + Math.sin(a) * r];
    const subject = live ? live.subject() : view.counts.agents ? view.figurePose(0, t).position : null;
    if (subject) {
      target[0] += (subject[0] - target[0]) * close;
      target[1] += (subject[1] + 0.45 - target[1]) * close;
      target[2] += (subject[2] - target[2]) * close;
    }
    return { target, zoom: wide + (1 - wide) * k + (live ? 1.4 : 3.5) * close };
  };
  const draw = async () => {
    engine.update(1 / 30);
    const rgba = await engine.renderFrameAsync();
    blit(rgba);
    shade(1 / 30);
    return { ...engine.lastRenderStats, blank: isRgbaFrameBlank3D(rgba, W, H), errors };
  };
  /** Puts the figures where they are at time `t`: the simulation is run up to `t`, motion.js is asked. */
  const setFigures = (t) => {
    if (live) {
      live.advanceTo(from + t, () => game?.runDue());
      live.sync();
    } else view.setFigures(t);
  };
  /** One frame of the clip at `t` seconds. */
  const renderFrame = async (t, seconds) => {
    setFigures(t);
    if (game) game.frame();
    else if (menuScreen) menuScreen.frame();
    else {
      const { target, zoom } = path(t, seconds);
      view.setView(target, zoom);
    }
    const stats = await draw();
    if (live && !game) hud.textContent = `${caption} · ${live.line()}`;
    return stats;
  };
  /** Looks straight at a cell, at the original's framing: the tools read the colour of the ground there. */
  const lookAt = async (x, y) => {
    setFigures(0);
    view.setView([x + 0.5, 0, y + 0.5], 1);
    return draw();
  };

  const describe = () => ({
    key: world.key,
    size: world.size,
    terrains: world.terrains.length,
    things: live ? live.sim.entities.length : world.things.length,
    loose: live ? [...live.loose] : world.loose,
    view: VIEW,
    instances: view.batch.instanceCount,
    geometries: view.batch.geometryCount,
    shapes: view.counts.shapes,
    agents: live ? live.figures.length : view.counts.agents,
    kinds: live ? live.kinds.size : view.counts.kinds,
    ...(live ? { sim: { seed, time: live.sim.time, player: live.sim.player !== null } } : {}),
    ...(menu ? { menu: { map: menu.mapKey, entries: menu.entries.map((e) => e.tag) } } : {}),
    ...(effects ? { effects: { particles: effects.tables.particles.size, lists: effects.tables.fx.size } } : {}),
  });
  /** Looks at figure `i` at time `t`, close up: the tools check that it is drawn and that it moves. */
  const lookAtFigure = async (i, t, zoom = 3) => {
    setFigures(t);
    const p = live ? live.pose(live.figures[i]) : view.figurePose(i, t);
    if (!p) throw new Error(`there is no figure ${i} at ${t} s`);
    view.setView([p.position[0], p.position[1] + 0.45, p.position[2]], zoom);
    const stats = await draw();
    if (live && !game) hud.textContent = `${caption} · ${live.line()}`;
    return stats;
  };

  /** Every kind of figure and of beast in rows across the cell (x, y), facing the camera: the tools look at the models. */
  const lineUp = async (x, y, zoom = 2) => {
    if (live) live.clear();
    const kinds = [...view.crowds.keys()];
    const across = [Math.cos(Math.PI / 4), -Math.sin(Math.PI / 4)]; // a row runs across the view
    const behind = [-Math.sin(Math.PI / 4), -Math.cos(Math.PI / 4)]; // and the next row stands behind it
    const perRow = Math.ceil(kinds.length / 3);
    kinds.forEach((kind, i) => {
      const entry = view.crowds.get(kind);
      const row = Math.floor(i / perRow);
      const d = ((i % perRow) - (perRow - 1) / 2) * 0.95;
      const px = x + 0.5 + across[0] * d + behind[0] * row * 1.5;
      const pz = y + 0.5 + across[1] * d + behind[1] * row * 1.5;
      entry.crowd.setAgent(0, { position: [px, groundAt(world, px, pz), pz], yawRad: Math.PI / 4, color: 0xffffff, scale: entry.scale, clip: 'idle', phase: (i * 0.37) % 1 });
      entry.crowd.count = 1;
    });
    view.setView([x + 0.5 + behind[0] * 1.5, 0.45, y + 0.5 + behind[1] * 1.5], zoom);
    return draw();
  };

  window.__engine = engine;
  window.__world = describe();
  window.__lineUp = lineUp;
  window.__renderFrame = renderFrame;
  window.__lookAt = lookAt;
  window.__lookAtFigure = lookAtFigure;
  /** What the simulation holds at time `t`, and a way to start the next battle: the tools compare both with Node. */
  window.__sim = live
    ? {
        digest(t) {
          setFigures(t);
          const hero = live.hero;
          return { digest: live.sim.digest(), time: live.sim.time, agents: live.figures.length, instances: view.batch.instanceCount, hero: hero ? [hero.x, hero.y, hero.health] : null };
        },
        advance(seconds) {
          live.advance(seconds);
          live.sync();
          return live.sim.time;
        },
        restart() {
          restart();
          return seed;
        },
      }
    : null;
  /** The game as the tools drive it: a script of taps and clicks, and what the player and the HUD hold. */
  window.__play = game
    ? {
        script: (list) => game.setScript(list),
        click: (x, y) => game.clickCell(x, y),
        press: (data) => game.press(data),
        command: (message) => game.run(message),
        fx: () => effects,
        project: (point) => game.project(point),
        ground: (x, z) => groundAt(world, x, z),
        give: (id, n = 1) => {
          const dna = live.sim.registry.get(id);
          for (let i = 0; i < n; i++) live.sim.give(game.player, live.sim.spawn(dna, game.player.x, game.player.y));
        },
        state() {
          const p = game.player;
          const ui = document.getElementById('ui');
          return {
            time: live.sim.time,
            player: p ? { x: p.x, y: p.y, health: p.health, stamina: p.stamina, dead: p.dead, down: p.down, task: p.task?.constructor.name ?? null } : null,
            items: p ? p.container.all().map((i) => `${i.dna.id}@${i.slot}`) : [],
            menu: game.actions()?.items.length > 0 ? 'entity' : null,
            menuItems: game.actions()?.items.map((a) => a.id) ?? [],
            selected: game.selected()?.id ?? -1,
            panel: game.panel?.kind ?? null,
            recipes: ui.querySelectorAll('[data-part="panel"] .row').length,
            viewing: p?.viewing ?? -1,
            toasts: game.toasts.map((x) => x.text),
            particles: effects.particles.live.length,
            reactions: effects.shown,
            shake: live.shakeLeft,
            ghosts: live.ghosts.length,
            playerDrawn: live.figures.includes(game.player),
            markers: game.markers?.state() ?? null,
            // the objective the panel shows: what the chain says, and what stands in the page
            objective: { id: game.objectives?.current?.id ?? null, shown: ui.querySelector('[data-part="objective"] .goal')?.textContent ?? null, pointer: game.pointer?.button ?? (game.pointer?.entity ? game.pointer.entity.dna.id : null) },
            // the player's walk: what the view plays, where in the cycle, and the ground it has covered
            walk: (() => {
              const q = game.player;
              if (!q) return null;
              const pose = live.pose(q);
              return { clip: pose.clip, phase: pose.phase, dist: live.walked.get(q.id)?.dist ?? 0, cycle: WALK_CYCLE };
            })(),
            loose: [...live.loose],
            figures: live.figures.length,
            errors,
          };
        },
      }
    : null;

  const caption = live
    ? `${world.name} · ${world.size}×${world.size} · simulation`
    : `${world.name} · ${world.size}×${world.size} · ${world.things.length} things · ${view.counts.agents} figures`;
  if (capture) {
    const stats = await renderFrame(Number(params.get('t') ?? 0), Number(params.get('seconds') ?? 12));
    hud.textContent = live && !game ? `${caption} · ${live.line()}` : caption;
    window.__RENDER_DONE__ = { stats, world: describe() };
    return;
  }

  if (live && from > 0) live.advanceTo(from); // the page can start a battle at any point in it, as a clip does
  const controls = game || menuScreen ? null : new OrbitControls3D({ camera: view.camera, target: focus, minDistance: 6, maxDistance: 900 });
  orbit = controls;
  hud.textContent = `${caption} · drag to orbit, wheel to zoom`;
  let last = performance.now();
  let overFor = 0;
  // The engine draws on a canvas of its own, which is copied on the graphics card to the one the night is painted on:
  // reading a frame back to the processor, as the tools' draw() does, costs a live game most of its frames.
  const shown = engine.attach(document.createElement('div'), { autoResize: false });
  const loop = (now) => {
    const dt = phone.upright ? 0 : Math.max(0, Math.min(0.1, (now - last) / 1000)); // the first frame can be older than the clock read before it
    last = now;
    controls?.update(dt);
    if (live) {
      live.smooth = true;
      live.advance(dt);
      live.sync();
      country.update(dt, live.sim);
      if (keepSaving) {
        if (live.sim.time < keepSaving.next - AUTOSAVE) keepSaving.next = live.sim.time + AUTOSAVE; // a new game began
        if (live.sim.time >= keepSaving.next || live.sim.over) {
          keepSaving.next = live.sim.time + AUTOSAVE;
          keepSaving.write();
        }
      }
      // a finished battle starts the next one, with the next seed, after a few seconds (when it is watched)
      overFor = live.sim.over ? overFor + dt : 0;
      if (!game && overFor > 8) {
        overFor = 0;
        restart();
      }
      if (game) game.frame();
      else hud.textContent = `${caption} · ${live.line()} · drag to orbit, wheel to zoom`;
    } else {
      view.setFigures(now / 1000);
      menuScreen?.frame();
    }
    engine.update(dt);
    engine.renderToCanvas();
    ctx.drawImage(shown.canvas, 0, 0);
    shade(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

main().catch((err) => {
  console.error(err);
  window.__RENDER_ERROR__ = String(err?.stack ?? err);
  const hud = document.getElementById('hud');
  if (hud) hud.textContent = `could not start: ${err?.message ?? err}`;
});
