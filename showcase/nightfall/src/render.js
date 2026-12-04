// Rendering for 孤岛守夜 v4: a fixed 2:1 isometric view of the ground (the engine's ChunkedTilemap with Dual-Grid
// autotiling), upright billboards for everything that stands on it, soft ground shadows, and a multiply lightmap
// for the night. World positions are ground pixels plus a height; the Camera25D projects them to the screen.
import { BlendModes, FilterMode } from '@holtjs/stage';
import { Camera25D, mountStage25D } from '@holtjs/stage/projection';
import { bakeDualGridTileset, mountChunkedTilemap } from '@holtjs/stage/tilemap';
import { DayNightCycle, Lighting2DSystem, lerpRgb } from '@holtjs/stage/lighting';
import { ISO, TILE, GRID, VIEW_W, VIEW_H, CHAR_SCALE } from './config.js';
import { ITEMS, STRUCTURES, ZOMBIES, DAY_LEN } from './data.js';
import { BIOME } from './world.js';
import { registerAtlas } from './atlas.js';

/** Ground layers, bottom to top. Each draws only where its `matches` holds, with rounded Dual-Grid borders. */
const GROUND = [
  { id: 'water', fillColor: 0x4a9fb6, edgeColor: 0x7cc6d2, speckleColor: 0x5fb0c2, matches: (t) => t >= BIOME.SEA },
  { id: 'sand', fillColor: 0xe4cf96, edgeColor: 0xf5e9c2, speckleColor: 0xd6c188, matches: (t) => t >= BIOME.BEACH },
  { id: 'meadow', fillColor: 0x8cb850, edgeColor: 0xa9d168, speckleColor: 0x7fab45, matches: (t) => t >= BIOME.MEADOW },
  { id: 'forest', fillColor: 0x5d9440, edgeColor: 0x4a7d33, speckleColor: 0x6aa348, matches: (t) => t === BIOME.FOREST },
  { id: 'rock', fillColor: 0xa39f93, edgeColor: 0xbcb8ac, speckleColor: 0x959185, matches: (t) => t === BIOME.ROCK },
  { id: 'marsh', fillColor: 0x7a9460, edgeColor: 0x688252, speckleColor: 0x8ba46d, matches: (t) => t === BIOME.MARSH },
];
const MAP_COLOR = [0x3f8fad, 0xe4cf96, 0x8cb850, 0x5d9440, 0xa39f93, 0x7a9460];
const MAP_W = 176;
const MAP_H = 104;

/** A fixed set of display objects reused every frame; anything not handed out this frame is hidden. */
class Pool {
  constructor(scene, parent, key) {
    this.scene = scene;
    this.parent = parent;
    this.key = key;
    this.items = [];
    this.used = 0;
  }

  begin() {
    this.used = 0;
  }

  next() {
    let img = this.items[this.used];
    if (!img) {
      img = this.scene.make.image(0, 0, this.key);
      this.parent.add(img);
      this.items.push(img);
    }
    this.used++;
    img.setVisible(true);
    return img;
  }

  end() {
    for (let i = this.used; i < this.items.length; i++) this.items[i].setVisible(false);
  }
}

/** An animated character sprite in the billboard layer. Its frames come from the atlas clips registered on the scene. */
function makeActor(scene, parent, frame) {
  const spr = scene.add.sprite(0, 0, 'atlas', frame);
  parent.add(spr);
  return spr;
}

function blobCanvas() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(18, 22, 14, 0.55)');
  g.addColorStop(0.6, 'rgba(18, 22, 14, 0.32)');
  g.addColorStop(1, 'rgba(18, 22, 14, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return cv;
}

export function initRender(scene) {
  registerAtlas(scene);

  const cam = new Camera25D({ viewportWidth: VIEW_W, viewportHeight: VIEW_H, yaw: ISO.yaw, pitch: ISO.pitch, zoom: ISO.zoom });
  scene.cam25 = cam;
  const stage = mountStage25D(scene, cam, { depth: 10, trackId: 'world' });
  scene.stage25 = stage;

  // Ground: the tileset is registered with linear filtering because the ground is drawn rotated by 45°.
  const tileset = bakeDualGridTileset('ground', TILE, GROUND);
  const tex = scene.textures.addImage('ground', tileset.canvas, { filterMode: FilterMode.LINEAR });
  tileset.layers.forEach((layer, li) => {
    for (let mask = 0; mask < 16; mask++) tex.add(`${layer.id}:${mask}`, 0, mask * TILE, li * TILE, TILE, TILE);
  });
  const ground = mountChunkedTilemap(scene, scene.world.tilemap, tileset, { trackId: 'world.ground' });
  ground.container.removeFromDisplayList();
  stage.groundWorld.add(ground.container);
  scene.groundMap = ground;

  // Shadows and the placement marker lie on the ground plane, so they get the same affine transform as the tiles.
  scene.textures.addCanvas('blob', blobCanvas());
  const shadowLayer = scene.make.container(0, 0);
  shadowLayer.zIndex = 5;
  stage.groundWorld.add(shadowLayer);
  scene.mark = scene.make.graphics({ add: false });
  scene.mark.zIndex = 6;
  stage.groundWorld.add(scene.mark);

  // Everything that stands up: pooled sprites in the depth-sorted billboard layer, effects above them.
  scene.bills = new Pool(scene, stage.billboardLayer, 'atlas');
  // The survivor and the dead are animated sprites: the engine's atlas clips choose their frame from the heading and
  // the simulation clock, keep the stride phase across turns, and fire frame events (footsteps).
  scene.hero = makeActor(scene, stage.billboardLayer, 'chars/survivor/idle/d0/f0');
  // The tool in hand is baked into the character's frames (`held/<tool>/<clip>/d<dir>/f<frame>`: the tool rendered in
  // 3D in the hand, showing only where it is in front of the body). The engine binds that layer to the survivor and
  // switches it with the survivor's own frame, so the two cannot drift apart.
  scene.heroTool = scene.make.image(0, 0, 'atlas', 'held/axe/idle/d0/f0');
  stage.billboardLayer.add(scene.heroTool);
  scene.heroEquip = scene.hero.bindEquipment(scene.heroTool, null, { zOffset: 2 });
  scene.heroSwingT = 0;
  scene.heroTinted = false;
  scene.hero.onAnimEvent((name) => { if (name === 'footstep') scene.footstep(); });
  scene.zsprites = []; // one sprite per dense slot of the zombie store
  scene.zslots = []; // per slot: the entity that stands in it, its last attack timer, whether it is flashing
  scene.corpseSprites = [];
  scene.shadows = new Pool(scene, shadowLayer, 'blob');
  scene.fx = scene.make.graphics({ add: false });
  scene.fx.zIndex = 20;
  stage.root.add(scene.fx);

  // Night: an offscreen lightmap multiplied over the world (fires, torches, tower lanterns).
  const cycle = new DayNightCycle({ dayLengthMs: DAY_LEN * 1000, dayRatio: 160 / 300, duskRatio: 70 / 300 });
  scene.lighting = new Lighting2DSystem(scene, { width: VIEW_W, height: VIEW_H, depth: 500, resolutionScale: 0.5, cycle });
  scene.lights = new Map();
  scene.lightsSeen = new Set();
  scene.lightBlur = createLightBlur(scene, scene.lighting);

  scene.mapTex = scene.textures.createCanvas('minimap', MAP_W, MAP_H);
  scene.pt = { x: 0, y: 0, depth: 0, scale: 1 };
  scene.pt2 = { x: 0, y: 0, depth: 0, scale: 1 };
  scene.vb = { left: 0, top: 0, width: 0, height: 0 };
}

/**
 * The engine draws every point light as five flat rings. This blurs the finished lightmap into a quarter-size
 * texture and points the engine's own multiply overlay at it, so each light reads as one smooth pool. The engine's
 * lights and ambient are untouched; on the Canvas2D renderer there is nothing to do.
 */
function createLightBlur(scene, lighting) {
  const renderer = scene.renderer;
  const gl = renderer.gl;
  if (!gl || !renderer.isWebGL2) return null;
  const source = lighting.renderTarget;
  const target = renderer.createRenderTarget('nightfall.lightblur', Math.ceil(VIEW_W / 4), Math.ceil(VIEW_H / 4), scene.textures, FilterMode.LINEAR);
  const compile = (type, text) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, text);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(`light blur shader: ${gl.getShaderInfoLog(sh)}`);
    return sh;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, `#version 300 es
    layout(location = 0) in vec2 aPos;
    out vec2 vUv;
    void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `#version 300 es
    precision mediump float;
    in vec2 vUv;
    out vec4 outColor;
    uniform sampler2D uTex;
    uniform vec2 uStep;
    void main() {
      vec4 sum = vec4(0.0);
      float total = 0.0;
      for (int y = -5; y <= 5; y++) {
        for (int x = -5; x <= 5; x++) {
          float w = exp(-float(x * x + y * y) / 18.0);
          sum += texture(uTex, vUv + vec2(float(x), float(y)) * uStep) * w;
          total += w;
        }
      }
      outColor = sum / total;
    }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`light blur program: ${gl.getProgramInfoLog(program)}`);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  renderer.invalidateProgramState();
  const uTex = gl.getUniformLocation(program, 'uTex');
  const uStep = gl.getUniformLocation(program, 'uStep');
  const camera = scene.cameras.main;
  return {
    apply() {
      renderer.renderToTarget(target, (r) => {
        const g = r.gl;
        const blend = r.curBlend;
        g.useProgram(program);
        r.bindTextureAt(0, source.texture.source[0].glTexture); // 0.5.2 evicts a target's own texture from the units itself
        g.uniform1i(uTex, 0);
        g.uniform2f(uStep, 1.5 / target.width, 1.5 / target.height);
        g.blendFunc(g.ONE, g.ZERO); // replace
        g.bindVertexArray(vao);
        g.drawArrays(g.TRIANGLES, 0, 3);
        g.bindVertexArray(null);
        // put the engine's blend function back the way it was
        if (blend === BlendModes.ADD) g.blendFunc(g.ONE, g.ONE);
        else if (blend === BlendModes.MULTIPLY) g.blendFunc(g.DST_COLOR, g.ONE_MINUS_SRC_ALPHA);
        else if (blend === BlendModes.SCREEN) g.blendFunc(g.ONE, g.ONE_MINUS_SRC_COLOR);
        else g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      }, camera);
      lighting.overlayImage.setTexture(target.key);
      lighting.overlayImage.setDisplaySize(VIEW_W, VIEW_H);
    },
  };
}

/** Where the engine's day/night clock sits for the game's own clock. Its sunrise is squeezed into a few seconds and
 *  skipped on the first day, so the game opens in full daylight; the warm-up before dusk keeps its length. */
function lightTime01(scene) {
  const dayRatio = 160 / 300;
  const dawn = 5;
  const day = DAY_LEN * dayRatio;
  const t = scene.dayT;
  if (t >= day) return dayRatio + (t - day) / DAY_LEN; // dusk and night run at the game's own pace
  const u = scene.day > 1 && t < dawn ? (t / dawn) * 0.15 : 0.15 + Math.min(1, Math.max(0, (t - dawn) / (day - dawn))) * 0.85;
  return u * dayRatio;
}

/** Redraw the explored part of the island as a small isometric map. */
function drawMinimap(scene) {
  const ctx = scene.mapTex.getContext();
  const w = scene.world;
  const k = 1.22; // px per tile along the screen axes
  const cx = MAP_W / 2;
  const cy = MAP_H / 2;
  const px = (tx, ty) => cx + (tx + ty - GRID) * 0.7071 * k;
  const py = (tx, ty) => cy + (ty - tx) * 0.3536 * k;
  ctx.fillStyle = '#17222b';
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  for (let ty = 0; ty < GRID; ty++) {
    let start = 0;
    while (start < GRID) {
      const seen = w.explored[ty * GRID + start] > 0;
      let end = start + 1;
      while (end < GRID && (w.explored[ty * GRID + end] > 0) === seen) end++;
      ctx.fillStyle = seen ? `#${MAP_COLOR[w.biome[ty * GRID + start]].toString(16).padStart(6, '0')}` : '#24333d';
      ctx.beginPath();
      ctx.moveTo(px(start, ty), py(start, ty));
      ctx.lineTo(px(end, ty), py(end, ty));
      ctx.lineTo(px(end, ty + 1), py(end, ty + 1));
      ctx.lineTo(px(start, ty + 1), py(start, ty + 1));
      ctx.closePath();
      ctx.fill();
      start = end;
    }
  }
  for (const s of scene.structures) {
    if (s.dead) continue;
    ctx.fillStyle = s.def.fire ? '#ffb347' : '#f4ead2';
    ctx.fillRect(px(s.x / TILE, s.y / TILE) - 1.5, py(s.x / TILE, s.y / TILE) - 1.5, 3, 3);
  }
  const p = scene.player;
  const mx = px(p.x / TILE, p.y / TILE);
  const my = py(p.x / TILE, p.y / TILE);
  ctx.fillStyle = '#1b120c';
  ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8402a';
  ctx.beginPath(); ctx.arc(mx, my, 3, 0, 7); ctx.fill();
  scene.mapTex.refresh();
}

export function drawWorld(scene, now, dt) {
  const { cam25: cam, stage25: stage, bills, shadows, atlas } = scene;
  stage.root.x = scene.juice.ox;
  stage.root.y = scene.juice.oy;
  stage.update(dt * 1000);
  const vb = cam.getGroundViewportBounds(scene.vb);
  scene.groundMap.syncViewport(vb.left, vb.top, vb.width, vb.height);
  if (scene.maskDirty) {
    scene.maskDirty = false;
    drawMinimap(scene);
  }

  bills.begin();
  shadows.begin();
  const K = ISO.zoom / atlas.scale;
  const pt = scene.pt;
  const shadow = (x, y, r) => {
    const sh = shadows.next();
    sh.setPosition(x + r * 0.22, y + r * 0.22);
    sh.setScale((r * 2.7) / 64);
  };
  /** One billboard: frame `name` pinned at its baked anchor on the ground point (x, y, z). */
  const put = (name, x, y, z, bias = 0, alpha = 1, tint = null, scale = 1) => {
    const f = atlas.frames[name];
    if (!f) return null;
    cam.worldToScreen(x, y, z, pt);
    const hw = f.w * K * scale * 0.5;
    if (pt.x < -hw || pt.x > VIEW_W + hw || pt.y < -24 || pt.y > VIEW_H + f.h * K * scale) return null;
    const img = bills.next();
    // Pool sprites are reused by index every frame, so anything another caller set on one (the arrows rotate
    // themselves) must be cleared here. Without this a zombie or a tree that lands on an arrow's old slot is
    // drawn at the arrow's angle: a walking zombie tipping over for a few frames at a time.
    img.setRotation(0);
    if (img._f !== name) {
      img.setFrame(name);
      img.setOrigin(f.ax / f.w, f.ay / f.h);
      img._f = name;
    }
    if (img._t !== tint) {
      if (tint === null) img.clearTint(); else img.setTint(tint);
      img._t = tint;
    }
    if (img._a !== alpha) {
      img.setAlpha(alpha);
      img._a = alpha;
    }
    img.setPosition(pt.x, pt.y);
    img.setScale(K * scale);
    img.setZIndex(Math.round((pt.depth + bias) * 100));
    return img;
  };

  // world nodes
  const x0 = Math.max(0, Math.floor(vb.left / TILE) - 1);
  const x1 = Math.min(GRID - 1, Math.floor((vb.left + vb.width) / TILE) + 1);
  const y0 = Math.max(0, Math.floor(vb.top / TILE) - 1);
  const y1 = Math.min(GRID - 1, Math.floor((vb.top + vb.height) / TILE) + 1);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const bucket = scene.buckets[ty * GRID + tx];
      if (!bucket) continue;
      for (const n of bucket) {
        if (n.gone) continue;
        const shake = Math.max(0, 1 - (now - n.shakeAt) / 220); // a hit wobbles the sprite for a fifth of a second
        const img = put(scene.nodeFrame(n), n.x, n.y, 0);
        if (img && shake > 0) img.x += Math.sin(now * 0.05) * shake * 3;
        if (n.def.solid) shadow(n.x, n.y, Math.max(9, n.def.r * 1.3));
      }
    }
  }

  // structures
  for (const s of scene.structures) {
    if (s.dead) continue;
    let name = scene.structFrame(s);
    if (s.def.fire && s.fuel > 0) name += `#${Math.floor(now / 110) % 4}`;
    const img = put(name, s.x, s.y, 0);
    if (img && s.hitT > 0) img.x += Math.sin(now * 0.06) * 3;
    if (s.def.solid) shadow(s.x, s.y, s.r * 1.5);
  }

  // dropped items hover a little
  for (const it of scene.ground) {
    put(ITEMS[it.id].icon, it.x, it.y, 5 + Math.sin(now * 0.004 + it.bob) * 2);
    shadow(it.x, it.y, 7);
  }

  // the dead
  const { zworld, zpos, zstat } = scene;
  const heading = (d) => d * (Math.PI / 4);
  const zs = scene.zsprites;
  for (let s = 0; s < zworld.count; s++) {
    let spr = zs[s];
    if (!spr) spr = zs[s] = makeActor(scene, stage.billboardLayer, 'chars/zombie/walk/d0/f0');
    const who = ZOMBIES[zstat.kind[s]].sprite;
    // The store keeps its live entities in dense slots and reuses them, so a sprite follows whatever stands in its slot.
    const st = scene.zslots[s] ?? (scene.zslots[s] = { entity: -1, atk: 0, flash: false });
    st.entity = zworld.entityAt(s);
    const atk = zstat.atk[s];
    const strike = atk > st.atk + 1e-6;
    st.atk = atk;
    cam.worldToScreen(zpos.x[s], zpos.y[s], 0, pt);
    spr.setVisible(pt.x > -90 && pt.x < VIEW_W + 90 && pt.y > -30 && pt.y < VIEW_H + 190);
    spr.setPosition(pt.x, pt.y).setScale(K * CHAR_SCALE).setZIndex(Math.round(pt.depth * 100));
    if (atk > 0) {
      // A new blow starts from the first frame, whatever was playing before.
      const blow = { cameraYaw: ISO.yaw, repeat: 0 };
      if (strike) blow.startFrame = 0;
      spr.playDirectional(`${who}/attack`, heading(zstat.dir[s]), blow);
    } else {
      // The faster the zombie, the faster its legs: the same rate the store used to advance its own walk clock.
      spr.playDirectional(`${who}/walk`, heading(zstat.dir[s]), { cameraYaw: ISO.yaw, timeScale: (1.5 * (0.7 + zstat.speed[s] / 55)) / 10 });
    }
    // The engine steps every sprite each frame; the dead stand still while the game is not being played.
    if (scene.mode === 'play') spr.resume(); else spr.pause();
    const flash = zstat.flash[s] > 0.3;
    if (flash !== st.flash) {
      st.flash = flash;
      if (flash) spr.setTint(0xff9a8a); else spr.clearTint();
    }
    shadow(zpos.x[s], zpos.y[s], zstat.r[s] * 1.3);
  }
  for (let s = zworld.count; s < zs.length; s++) if (zs[s].visible) zs[s].setVisible(false);

  // The dead play their fall: rigid, tipping over, face down (or on their back, for the brute), then gone.
  const cs = scene.corpseSprites;
  for (const c of scene.corpses) {
    let spr = c.spr;
    if (!spr) {
      spr = c.spr = cs.find((x) => !x.busy) ?? makeActor(scene, stage.billboardLayer, 'chars/zombie/die/d0/f0');
      if (!cs.includes(spr)) cs.push(spr);
      spr.setVisible(true);
      spr.playDirectional(`${ZOMBIES[c.kind].sprite}/die`, heading(c.dir), { cameraYaw: ISO.yaw, repeat: 0 });
    }
    spr.busy = true;
    if (scene.mode === 'play') spr.resume(); else spr.pause();
    cam.worldToScreen(c.x, c.y, 0, pt);
    spr.setPosition(pt.x, pt.y).setScale(K * CHAR_SCALE).setZIndex(Math.round((pt.depth - 0.4) * 100));
  }
  for (const spr of cs) {
    if (!spr.busy && spr.visible) spr.setVisible(false);
    spr.busy = false;
  }

  // the survivor and the tool in hand
  const p = scene.player;
  const hero = scene.hero;
  const tool = scene.heroTool;
  cam.worldToScreen(p.x, p.y, 0, pt);
  const hz = Math.round(pt.depth * 100);
  shadow(p.x, p.y, 14);
  hero.setPosition(pt.x, pt.y).setScale(K * CHAR_SCALE).setZIndex(hz);
  // Which clip: death, a swing in progress, walking, or standing. A swing is stretched to last exactly one swing.
  let clip = 'idle';
  let opts = { cameraYaw: ISO.yaw };
  if (p.dead) {
    clip = 'die';
    opts = { cameraYaw: ISO.yaw, repeat: 0 };
  } else if (p.swingT > 0) {
    clip = p.swingKind === 'attack' ? 'attack' : 'work';
    opts = { cameraYaw: ISO.yaw, repeat: 0 };
    if (p.swingT > scene.heroSwingT) {
      const len = scene.anims.resolveDirectionalOrThrow(`survivor/${clip}`).dirClips[0].totalDurationMs / 1000;
      opts.timeScale = len / Math.max(0.05, p.swingDur);
      opts.startFrame = 0; // every swing starts at the first frame, also when the last one has not been left yet
    }
  } else if (p.moving) {
    clip = 'walk';
  }
  scene.heroSwingT = p.swingT;
  hero.playDirectional(`survivor/${clip}`, p.face, opts);
  // Paused: the survivor holds still too (the game-over fall still plays out).
  if (scene.mode === 'pause') hero.pause(); else hero.resume();
  const tint = p.hurtT > 0.15;
  if (tint !== scene.heroTinted) {
    scene.heroTinted = tint;
    if (tint) hero.setTint(0xff9a8a); else hero.clearTint();
  }
  // The tool in hand: the engine's binding follows the survivor's frame, position and depth on its own. Its angle,
  // foreshortening and overlap come from the baked animation, so there is no angle to get wrong here.
  const held = scene.handTool();
  const toolName = held && clip !== 'die' ? held.sprite.replace('tools/', '') : null;
  const prefix = toolName ? `held/${toolName}` : null;
  if (scene.heroEquip.prefix !== prefix) scene.heroEquip.setPrefix(prefix);
  if (tint !== tool.tinted) {
    tool.tinted = tint;
    if (tint) tool.setTint(0xff9a8a); else tool.clearTint();
  }
  // A see-through copy above everything that stands in the world: where a tree hides the survivor, the survivor
  // still shows through. Over the survivor's own sprite it changes nothing.
  put(hero.frame.name, p.x, p.y, 0, 5000, 0.5, null, CHAR_SCALE);
  if (tool.visible && !tool.frame.empty) put(tool.frame.name, p.x, p.y, 0, 5000.02, 0.5, null, CHAR_SCALE);

  // projectiles
  for (const sh of scene.shots) {
    if (sh.kind === 'stone') {
      put('items/rock', sh.x, sh.y, sh.z, 2);
      continue;
    }
    // The arrow sprite is baked tip-up, so turning it by the heading of its path plus a quarter turn points the tip
    // along the path.
    const img = put('items/arrow', sh.x, sh.y, sh.z, 2);
    if (img) {
      cam.worldToScreen(sh.tx, sh.ty, sh.tz, scene.pt2);
      img.setRotation(Math.atan2(scene.pt2.y - img.y, scene.pt2.x - img.x) + Math.PI / 2);
    }
  }

  // placement: a tinted tile on the ground and a ghost of the building
  scene.mark.clear();
  if (scene.placing) {
    const g = cam.screenToGround(scene.mouse.x, scene.mouse.y, 0, scene.tmp2);
    const tx = Math.floor(g.x / TILE);
    const ty = Math.floor(g.y / TILE);
    const ok = !scene.whyNot(scene.placing, tx, ty);
    scene.mark.fillStyle(ok ? 0x8ff06a : 0xf05a3c, 0.5).fillRect(tx * TILE + 2, ty * TILE + 2, TILE - 4, TILE - 4);
    put(scene.structFrame({ def: STRUCTURES[scene.placing], fuel: 1, open: false }), (tx + 0.5) * TILE, (ty + 0.5) * TILE, 0, 60, 0.6);
  }

  // particles, projected one by one
  const gfx = scene.fx;
  gfx.clear();
  const pool = scene.particles;
  for (let i = 0; i < pool.capacity; i++) {
    const rem = pool.life[i];
    if (rem <= 0) continue;
    cam.worldToScreen(pool.px[i], pool.py[i], pool.pz[i], pt);
    if (pt.x < -30 || pt.x > VIEW_W + 30 || pt.y < -30 || pt.y > VIEW_H + 30) continue;
    const k = rem / pool.maxLife[i];
    const size = Math.max(1.5, pool.size[i] * ISO.zoom);
    gfx.fillStyle(pool.col[i], pool.alpha[i] * Math.min(1, k * 1.6));
    if (pool.shape[i] === 2) gfx.fillCircle(pt.x, pt.y, (pool.size[i] + (1 - k) * pool.grow[i]) * 0.5);
    else if (pool.shape[i] === 1) {
      gfx.fillRect(pt.x - size, pt.y - 0.5, size * 2, 1);
      gfx.fillRect(pt.x - 0.5, pt.y - size, 1, size * 2);
    } else gfx.fillRect(pt.x - size / 2, pt.y - size / 2, size, size);
  }

  bills.end();
  shadows.end();

  // lights
  const seen = scene.lightsSeen;
  seen.clear();
  const light = (id, x, y, z, radius, intensity, flicker) => {
    let l = scene.lights.get(id);
    if (!l) {
      l = scene.lighting.addLight({ id, x, y, z, radius, color: 0xffb45e, intensity, flicker });
      scene.lights.set(id, l);
    }
    l.x = x; l.y = y; l.z = z; l.radius = radius; l.intensity = intensity;
    seen.add(id);
  };
  for (const s of scene.structures) {
    if (s.dead || !s.def.light) continue;
    const lit = s.def.fire ? s.fuel > 0 : true;
    light(`s${s.uid}`, s.x, s.y, 18, s.def.light * 0.75, lit ? (s.def.fire ? 1 : 0.45) : 0, s.def.fire ? 0.16 : 0.05);
  }
  if (tool?.light) light('torch', p.x, p.y, 30, tool.light * 0.75, 0.9, 0.2);
  for (const id of scene.lights.keys()) {
    if (seen.has(id)) continue;
    scene.lighting.removeLight(id);
    scene.lights.delete(id);
  }
  const sky = scene.lighting.cycle.setTime01(lightTime01(scene));
  // The engine's night is almost black; lift it to a readable moonlit blue. Fires and torches still add warm pools.
  const night = Math.min(1, Math.max(0, (sky.darkness - 0.4) / 0.48));
  scene.lighting.setAmbientOverride(night > 0 ? lerpRgb(sky.ambientRgb, 0x6f82c4, night * 0.85) : null);
  // A simulate-only fast-forward skips the lightmap passes: they are GPU work, and queuing thousands of them while
  // nothing is shown only backs up the renderer.
  if (!scene.simOnly) {
    scene.lighting.update(dt * 1000, (wx, wy, wz, out) => cam.worldToScreen(wx, wy, wz, out));
    scene.lightBlur?.apply();
  }
}
