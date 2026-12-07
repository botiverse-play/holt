// Rendering for 孤岛守夜 v4: a fixed 2:1 isometric view of the ground (the engine's ChunkedTilemap with Dual-Grid
// autotiling), upright billboards for everything that stands on it, soft ground shadows, and a multiply lightmap
// for the night. World positions are ground pixels plus a height; the Camera25D projects them to the screen.
import { BlendModes, FilterMode, TintModes } from '@holtjs/stage';
import { Camera25D, mountStage25D } from '@holtjs/stage/projection';
import { bakeDualGridTileset, mountChunkedTilemap } from '@holtjs/stage/tilemap';
import { DayNightCycle, Lighting2DSystem, lerpRgb } from '@holtjs/stage/lighting';
import { ISO, TILE, GRID, VIEW_W, VIEW_H, CHAR_SCALE, MELEE_ARC, CLICK_MARK, ITEM_HOVER } from './config.js';
import { ITEMS, STRUCTURES, MOBS, CROP, DAY_LEN, mobHp, FISHING, WEATHER, SHARK } from './data.js';
import { BIOME } from './world.js';
import { registerAtlas } from './atlas.js';

/** A repeatable pseudo-random number in [0, 1) for an integer: the rain must fall the same way in every run of a clip. */
function hash(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * Ground layers, bottom to top. Each draws only where its `matches` holds, with rounded Dual-Grid borders; the
 * colours come from the map being played.
 */
const GROUND_BIOMES = [
  { id: 'water', key: 'water', matches: (t) => t >= BIOME.SEA },
  { id: 'sand', key: 'sand', matches: (t) => t >= BIOME.BEACH },
  { id: 'meadow', key: 'meadow', matches: (t) => t >= BIOME.MEADOW },
  { id: 'forest', key: 'forest', matches: (t) => t === BIOME.FOREST },
  { id: 'rock', key: 'rock', matches: (t) => t === BIOME.ROCK },
  { id: 'marsh', key: 'marsh', matches: (t) => t === BIOME.MARSH },
];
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
  // The map brings its own ground colours.
  const pal = scene.world.map.palette;
  const layers = GROUND_BIOMES.map((l) => ({ ...l, fillColor: pal[l.key][0], edgeColor: pal[l.key][1], speckleColor: pal[l.key][2] }));
  scene.mapColors = GROUND_BIOMES.map((l) => pal[l.key][0]);
  // The engine's own way: every cell of the tileset gets a 2 px gutter of its own edge texels (the ground is drawn
  // turned by 45° with linear filtering, so without one a tile's border blends in the cell next to it), and each
  // 16×16 chunk is composited once into a texture with a 2 px apron of its real neighbours, on every renderer.
  const tileset = bakeDualGridTileset('ground', TILE, layers, { extrude: 2, filterMode: FilterMode.LINEAR });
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
      ctx.fillStyle = seen ? `#${scene.mapColors[w.biome[ty * GRID + start]].toString(16).padStart(6, '0')}` : '#24333d';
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
    if (s.dead || !s.def.bridge) continue;
    ctx.fillStyle = '#c89256';
    ctx.fillRect(px(s.x / TILE, s.y / TILE) - 2, py(s.x / TILE, s.y / TILE) - 1.5, 4, 3);
  }
  for (const s of scene.structures) {
    if (s.dead || s.def.floor) continue;
    ctx.fillStyle = s.def.fire ? '#ffb347' : '#f4ead2';
    ctx.fillRect(px(s.x / TILE, s.y / TILE) - 1.5, py(s.x / TILE, s.y / TILE) - 1.5, 3, 3);
  }
  for (const r of scene.rifts) {
    ctx.fillStyle = r.open ? '#b06cff' : '#7a5a9a';
    ctx.fillRect(px(r.x / TILE, r.y / TILE) - 2, py(r.x / TILE, r.y / TILE) - 2, 4, 4);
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
  // Shake from the engine's juice, plus the game's own short kick along a blow.
  stage.root.x = scene.juice.ox + scene.kick.x;
  stage.root.y = scene.juice.oy + scene.kick.y;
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

  // what is laid on the ground goes under everything else
  for (const s of scene.structures) if (!s.dead && s.def.floor) put(s.def.sprite, s.x, s.y, 0, -1e4);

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
        // A harvested plant with no "picked" sprite is simply gone until it grows back; what you see is what is left.
        if (n.gone || (n.empty && !n.def.empty)) continue;
        const shake = Math.max(0, 1 - (now - n.shakeAt) / 220); // a hit wobbles the sprite for a fifth of a second
        const img = put(scene.nodeFrame(n), n.x, n.y, 0);
        if (img && shake > 0) img.x += Math.sin(now * 0.05) * shake * 3;
        if (n.def.solid) shadow(n.x, n.y, Math.max(9, n.def.r * 1.3));
      }
    }
  }

  // rifts: a faint, pulsing mark while they stir, the open pool once the night has come
  for (const r of scene.rifts) put('struct/rift', r.x, r.y, 0, 0, r.open ? 1 : 0.4 + 0.2 * Math.sin(now * 0.005));

  // structures
  for (const s of scene.structures) {
    if (s.dead) continue;
    let name = scene.structFrame(s);
    if (s.def.fire && s.fuel > 0) name += `#${Math.floor(now / 110) % 4}`;
    if (s.def.fence) {
      // A fence joins the fences and walls beside it: a post in the middle, a pair of rails towards each neighbour.
      for (const part of scene.fenceParts(s)) {
        const img = put(`struct/fence${part ? `_${part}` : ''}`, s.x, s.y, 0);
        if (img && s.hitT > 0) img.x += Math.sin(now * 0.06) * 3;
      }
    } else {
      const img = put(name, s.x, s.y, 0);
      if (img && s.hitT > 0) img.x += Math.sin(now * 0.06) * 3;
    }
    if (s.crop) {
      // Corn: a sprout, then a stalk, then ripe ears that bob to show they are ready.
      const ripe = s.crop.t >= CROP.time;
      const stage = ripe ? 2 : s.crop.t >= CROP.time * 0.5 ? 1 : 0;
      const crop = put(`env/corn#${stage}`, s.x, s.y, 0, 1);
      if (crop && ripe) crop.y -= Math.abs(Math.sin(now * 0.004)) * 2.5;
    }
    if (s.def.solid) shadow(s.x, s.y, s.r * 1.5);
  }

  // dropped items hover a little
  for (const it of scene.ground) {
    put(ITEMS[it.id].icon, it.x, it.y, ITEM_HOVER + Math.sin(now * 0.004 + it.bob) * 2);
    shadow(it.x, it.y, 7);
  }

  // creatures: the dead and the animals
  const { zworld, zpos, zvel, zstat } = scene;
  const heading = (d) => d * (Math.PI / 4);
  const zs = scene.zsprites;
  for (let s = 0; s < zworld.count; s++) {
    let spr = zs[s];
    if (!spr) spr = zs[s] = makeActor(scene, stage.billboardLayer, 'chars/zombie/walk/d0/f0');
    const def = MOBS[zstat.kind[s]];
    const who = scene.actorOf(def, zstat.mode[s]); // a companion's own frames, or the stand-in while the atlas has none
    const size = K * CHAR_SCALE * (def.scale ?? 1);
    // The store keeps its live entities in dense slots and reuses them, so a sprite follows whatever stands in its slot.
    const st = scene.zslots[s] ?? (scene.zslots[s] = { entity: -1, atk: 0, tint: 0, ghost: false });
    st.entity = zworld.entityAt(s);
    // A wraith is see-through; whatever else later stands in this slot is not.
    if (!!def.ghost !== st.ghost) {
      st.ghost = !!def.ghost;
      spr.setAlpha(def.ghost ? 0.72 : 1);
    }
    const atk = zstat.atk[s];
    const strike = atk > st.atk + 1e-6;
    st.atk = atk;
    cam.worldToScreen(zpos.x[s], zpos.y[s], 0, pt);
    spr.setVisible(pt.x > -90 && pt.x < VIEW_W + 90 && pt.y > -30 && pt.y < VIEW_H + 190);
    // A blow squashes the body for a moment: wide and short, then back.
    const squash = zstat.flash[s] > 0.5 ? 1 + (zstat.flash[s] - 0.5) * 0.36 : 1;
    spr.setPosition(pt.x, pt.y).setScale(size * squash, size / squash).setZIndex(Math.round(pt.depth * 100));
    const pace = Math.hypot(zvel.vx[s], zvel.vy[s]);
    if (zstat.mode[s] === 5) {
      // Knocked out: they lie where they fell until dawn.
      spr.playDirectional(`${who}/die`, heading(zstat.dir[s]), { cameraYaw: ISO.yaw, repeat: 0 });
    } else if (atk > 0) {
      // A new blow starts from the first frame, whatever was playing before.
      const blow = { cameraYaw: ISO.yaw, repeat: 0 };
      if (strike) blow.startFrame = 0;
      spr.playDirectional(`${who}/attack`, heading(zstat.dir[s]), blow);
    } else if (def.undead) {
      // The faster the zombie, the faster its legs: the same rate the store used to advance its own walk clock.
      spr.playDirectional(`${who}/walk`, heading(zstat.dir[s]), { cameraYaw: ISO.yaw, timeScale: (1.5 * (0.7 + zstat.speed[s] / 55)) / 10 });
    } else if (pace > 8) {
      // An animal's legs keep step with how fast it is really moving, amble or charge.
      spr.playDirectional(`${who}/walk`, heading(zstat.dir[s]), { cameraYaw: ISO.yaw, timeScale: Math.min(1.5, Math.max(0.35, pace / 90)) });
    } else {
      spr.playDirectional(`${who}/idle`, heading(zstat.dir[s]), { cameraYaw: ISO.yaw });
    }
    // The engine steps every sprite each frame; the dead stand still while the game is not being played.
    if (scene.mode === 'play') spr.resume(); else spr.pause();
    // A white silhouette at the instant of a blow, then red while the wound shows.
    const tint = zstat.flash[s] > 0.6 ? 2 : zstat.flash[s] > 0.15 ? 1 : zstat.chill[s] > 0 ? 3 : 0;
    if (tint !== st.tint) {
      st.tint = tint;
      if (tint === 2) spr.setTintMode(TintModes.FILL).setTint(0xffffff);
      else if (tint === 1) spr.setTintMode(TintModes.MULTIPLY).setTint(0xff9a8a);
      else if (tint === 3) spr.setTintMode(TintModes.MULTIPLY).setTint(0x9ad0ff); // chilled by an ice tower
      else spr.clearTint();
    }
    if (scene.world.isLand(zpos.x[s], zpos.y[s])) shadow(zpos.x[s], zpos.y[s], zstat.r[s] * 1.3);
    // A villager carries a spear: the tool layer baked for the survivor's hands fits the same pose.
    if (def.ally) put(spr.frame.name.replace(/^chars\/[^/]+\//, 'held/spear/'), zpos.x[s], zpos.y[s], 0, 0.02, 1, null, CHAR_SCALE * (def.scale ?? 1));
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
      spr.setAlpha(MOBS[c.kind].ghost ? 0.72 : 1);
      spr.playDirectional(`${scene.actorOf(MOBS[c.kind], c.mode)}/die`, heading(c.dir), { cameraYaw: ISO.yaw, repeat: 0 });
    }
    spr.busy = true;
    if (scene.mode === 'play') spr.resume(); else spr.pause();
    cam.worldToScreen(c.x, c.y, 0, pt);
    spr.setPosition(pt.x, pt.y).setScale(K * CHAR_SCALE * (MOBS[c.kind].scale ?? 1)).setZIndex(Math.round((pt.depth - 0.4) * 100));
  }
  for (const spr of cs) {
    if (!spr.busy && spr.visible) spr.setVisible(false);
    spr.busy = false;
  }

  // the survivor and the tool in hand
  const p = scene.player;
  const hero = scene.hero;
  const tool = scene.heroTool;
  if (p.raft) put('struct/raft', p.x, p.y, 0, -6); // the raft is under the feet, and under the survivor in the draw order
  cam.worldToScreen(p.x, p.y, 0, pt);
  const hz = Math.round(pt.depth * 100);
  const bob = p.swim && !p.dead ? Math.sin(now * 0.005) * 1.6 : 0; // the swimmer rides the swell
  if (!p.swim) shadow(p.x, p.y, 14);
  hero.setPosition(pt.x, pt.y + bob).setScale(K * CHAR_SCALE).setZIndex(hz);
  // Which clip: death, swimming, a swing in progress, walking, or standing. A swing is stretched to last exactly one swing.
  let clip = 'idle';
  let opts = { cameraYaw: ISO.yaw };
  if (p.dead) {
    clip = 'die';
    opts = { cameraYaw: ISO.yaw, repeat: 0 };
  } else if (p.raft) {
    clip = 'idle'; // standing on the raft, paddle in hand
  } else if (p.swim) {
    clip = 'swim';
  } else if (p.swingT > 0) {
    clip = p.swingKind === 'attack' ? 'attack' : p.swingKind === 'shoot' ? 'shoot' : 'work';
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
  const toolName = held && clip !== 'die' && clip !== 'swim' ? held.sprite.replace('tools/', '') : null; // the hands are busy swimming
  const prefix = toolName ? `held/${toolName}` : null;
  if (scene.heroEquip.prefix !== prefix) scene.heroEquip.setPrefix(prefix);
  if (tint !== tool.tinted) {
    tool.tinted = tint;
    if (tint) tool.setTint(0xff9a8a); else tool.clearTint();
  }
  // A see-through copy above everything that stands in the world: where a tree hides the survivor, the survivor
  // still shows through. Over the survivor's own sprite it changes nothing.
  const ghost = put(hero.frame.name, p.x, p.y, 0, 5000, 0.5, null, CHAR_SCALE);
  if (ghost) ghost.y += bob;
  if (tool.visible && !tool.frame.empty) {
    const ghostTool = put(tool.frame.name, p.x, p.y, 0, 5000.02, 0.5, null, CHAR_SCALE);
    if (ghostTool) ghostTool.y += bob;
  }

  // The line that is out: where the float is right now. It flies out on the cast, rides the swell while it waits,
  // and is pulled under when a fish takes it.
  const line = scene.fishing;
  let floatX = 0;
  let floatY = 0;
  let floatZ = 0;
  if (line) {
    floatX = line.x;
    floatY = line.y;
    if (line.state === 'cast') {
      const u = Math.min(1, line.t / FISHING.cast);
      floatX = p.x + (line.x - p.x) * u;
      floatY = p.y + (line.y - p.y) * u;
      floatZ = (1 - u) * 44 + Math.sin(Math.PI * u) * 40;
    } else if (line.state === 'bite') floatZ = -3 + Math.sin(now * 0.04) * 1.5;
    else floatZ = Math.sin(now * 0.004) * 1.2;
    put('items/bobber', floatX, floatY, floatZ, 4);
  }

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
    put(scene.structFrame({ def: STRUCTURES[scene.placing], tx, ty, fuel: 1, open: false }), (tx + 0.5) * TILE, (ty + 0.5) * TILE, 0, 60, 0.6);
  }

  // particles, projected one by one
  const gfx = scene.fx;
  gfx.clear();
  // sharks: the fin and the back, and the head when it rises to bite
  for (const sh of scene.sharks) {
    let clip = 'walk';
    let f = Math.floor(now / 125) % 4;
    if (sh.state === 'dead') {
      clip = 'die';
      f = Math.min(3, Math.floor(sh.t / 0.175));
    } else if (sh.atk > 0) {
      clip = 'attack';
      f = Math.min(3, Math.floor((0.5 - sh.atk) / 0.125));
    } else if (sh.state !== 'hunt') {
      clip = 'idle';
      f = Math.floor(now / 400) % 2;
    }
    const img = put(`chars/shark/${clip}/d${sh.dir}/f${f}`, sh.x, sh.y, 0, 0, sh.alpha, sh.hurt > 0 ? 0xff9a8a : null, SHARK.scale);
    if (img && sh.state !== 'dead') {
      const u = (now * 0.001 + sh.x * 0.01) % 1;
      const r = (12 + u * 14) * ISO.zoom;
      gfx.lineStyle(1.5, 0xffffff, (1 - u) * 0.45 * sh.alpha).strokeEllipse(pt.x, pt.y + 2, r * 2, r);
    }
  }

  // where the last order was given: a ring on the ground that spreads and fades
  const mark = scene.clickMark;
  if (mark) {
    const k = Math.min(1, mark.t / CLICK_MARK);
    cam.worldToScreen(mark.x, mark.y, 0, scene.pt2);
    gfx.lineStyle(3 - 1.5 * k, 0xfff2c0, 0.9 * (1 - k)).strokeEllipse(scene.pt2.x, scene.pt2.y, 16 + 34 * k, 8 + 17 * k);
  }
  // where a stack dragged out of the pack would be put down
  const target = scene.dropTarget();
  if (target) {
    cam.worldToScreen(target[0], target[1], 0, scene.pt2);
    gfx.lineStyle(2.5, 0x8ff06a, 0.9).strokeEllipse(scene.pt2.x, scene.pt2.y, 40, 20);
  }
  // the thing on the ground under the pointer: a ring round it, so that it is plain which one a click will take
  const over = scene.hover?.item;
  if (over && !over.gone) {
    cam.worldToScreen(over.x, over.y, 0, scene.pt2);
    gfx.lineStyle(2, 0xfff2c0, 0.85).strokeEllipse(scene.pt2.x, scene.pt2.y, 46, 23);
  }
  // The leader's rally: a ring round the leader, a small one under each of the dead it rouses.
  for (let s = 0; s < zworld.count; s++) {
    const def = MOBS[zstat.kind[s]];
    if (!def.leader && !def.healer && !zstat.buff[s]) continue;
    cam.worldToScreen(zpos.x[s], zpos.y[s], 0, pt);
    if (def.leader) {
      const r = def.leader.aura * ISO.zoom;
      gfx.lineStyle(2, 0xb06cff, 0.4 + 0.2 * Math.sin(now * 0.004)).strokeEllipse(pt.x, pt.y, r * 2, r);
    } else if (def.healer) {
      // A mender's mark, and the wave that spreads from it as it heals.
      gfx.lineStyle(1.5, 0x8ff0a0, 0.7).strokeEllipse(pt.x, pt.y, 30, 15);
      if (zstat.atk[s] > 0) {
        const k = 1 - zstat.atk[s] / 0.6;
        const r = def.healer.range * ISO.zoom * (0.2 + 0.8 * k);
        gfx.lineStyle(2, 0x9dffb0, 0.75 * (1 - k)).strokeEllipse(pt.x, pt.y, r * 2, r);
      }
    } else gfx.lineStyle(1.5, 0xc8a2ff, 0.75).strokeEllipse(pt.x, pt.y, 30, 15);
  }
  // Companions wear a ring in the colour of their orders (green: following, blue: staying) and a health bar once
  // hurt; a castaway waves a marker for help.
  for (let s = 0; s < zworld.count; s++) {
    const mode = zstat.mode[s];
    if (mode < 4) continue;
    cam.worldToScreen(zpos.x[s], zpos.y[s], 0, pt);
    if (mode === 6) {
      const cy = pt.y - 84 + Math.sin(now * 0.006) * 3;
      gfx.fillStyle(0x2a1c12, 0.9).fillTriangle(pt.x - 10, cy - 13, pt.x + 10, cy - 13, pt.x, cy + 2);
      gfx.fillStyle(0xffe066, 1).fillTriangle(pt.x - 7, cy - 11, pt.x + 7, cy - 11, pt.x, cy);
      continue;
    }
    const def = MOBS[zstat.kind[s]];
    const ring = mode === 5 ? 0x9aa0a8 : zstat.stance[s] ? 0x6ab0ff : 0x8ff06a;
    gfx.lineStyle(2, ring, 0.85).strokeEllipse(pt.x, pt.y, 36 * (def.scale ?? 1), 18 * (def.scale ?? 1));
    const frac = zstat.hp[s] / (def.hp * mobHp(zstat.lvl[s]));
    if (frac < 0.999) {
      const top = ((atlas.frames[zs[s].frame.name]?.h ?? 100) / atlas.scale) * K * CHAR_SCALE * (def.scale ?? 1);
      gfx.fillStyle(0x2a1c12, 0.85).fillRect(pt.x - 17, pt.y - top - 9, 34, 6);
      gfx.fillStyle(frac > 0.5 ? 0x8ff06a : frac > 0.25 ? 0xffd24a : 0xff5a3c, 1).fillRect(pt.x - 16, pt.y - top - 8, 32 * Math.max(0, frac), 4);
    }
  }
  // With a bow in hand, a faint ring shows how far it reaches.
  const bow = scene.handTool();
  if (bow?.kind === 'bow' && !p.dead && scene.mode === 'play') {
    cam.worldToScreen(p.x, p.y, 0, pt);
    const r = bow.range * ISO.zoom;
    gfx.lineStyle(1.5, 0xfff2c0, 0.22).strokeEllipse(pt.x, pt.y, r * 2, r);
  }
  // With a rod in hand, a faint ring shows how far it casts, and a small ring on the water where the float would land.
  if (held?.kind === 'rod' && !line && !p.dead && !p.swim && scene.mode === 'play') {
    cam.worldToScreen(p.x, p.y, 0, pt);
    const r = FISHING.range * ISO.zoom;
    gfx.lineStyle(1.5, 0x9fd8ff, 0.25).strokeEllipse(pt.x, pt.y, r * 2, r);
    const g = cam.screenToGround(scene.mouse.x, scene.mouse.y, 0, scene.tmp2);
    const spot = scene.world.isLand(g.x, g.y) ? null : scene.castSpot(g.x, g.y);
    if (spot) {
      cam.worldToScreen(spot[0], spot[1], 0, scene.pt2);
      gfx.lineStyle(1.5, 0xffffff, 0.75).strokeEllipse(scene.pt2.x, scene.pt2.y, 16, 8);
    }
  }
  if (line) {
    // From the tip of the rod (an anchor baked into every held frame) to the top of the float, with a little slack.
    const fr = atlas.frames[tool.frame.name];
    const tip = fr?.anchors?.tip;
    cam.worldToScreen(p.x, p.y, 0, pt);
    const sx = tip ? pt.x + (tip[0] - fr.ax) * K * CHAR_SCALE : pt.x;
    const sy = tip ? pt.y + bob + (tip[1] - fr.ay) * K * CHAR_SCALE : pt.y - 60;
    cam.worldToScreen(floatX, floatY, floatZ, scene.pt2);
    const ex = scene.pt2.x;
    const ey = scene.pt2.y - (line.state === 'bite' ? 10 : 19) * K;
    const sag = line.state === 'cast' ? 2 : Math.min(22, 4 + Math.hypot(ex - sx, ey - sy) * 0.06);
    gfx.lineStyle(1, 0xf4f8ff, 0.85);
    let lx = sx;
    let ly = sy;
    for (let i = 1; i <= 8; i++) {
      const u = i / 8;
      const nx = sx + (ex - sx) * u;
      const ny = sy + (ey - sy) * u + sag * 4 * u * (1 - u);
      gfx.lineBetween(lx, ly, nx, ny);
      lx = nx;
      ly = ny;
    }
    // Rings on the water: slow ones while the float waits, fast ones while a fish has it.
    const bite = line.state === 'bite';
    if (line.state !== 'cast') {
      cam.worldToScreen(line.x, line.y, 0, scene.pt2);
      const rate = bite ? 0.004 : 0.0008;
      for (let i = 0; i < 2; i++) {
        const u = (now * rate + i * 0.5) % 1;
        const r = (7 + u * (bite ? 18 : 12)) * ISO.zoom;
        gfx.lineStyle(bite ? 2 : 1.25, bite ? 0xffe066 : 0xffffff, (1 - u) * (bite ? 0.9 : 0.45)).strokeEllipse(scene.pt2.x, scene.pt2.y, r * 2, r);
      }
    }
    if (bite) {
      // An exclamation mark over the float.
      const cy = scene.pt2.y - 36 + Math.sin(now * 0.02) * 2;
      gfx.fillStyle(0x2a1c12, 0.9).fillRect(scene.pt2.x - 5, cy - 22, 10, 18).fillRect(scene.pt2.x - 5, cy - 1, 10, 9);
      gfx.fillStyle(0xffe066, 1).fillRect(scene.pt2.x - 3, cy - 20, 6, 14).fillRect(scene.pt2.x - 3, cy + 1, 6, 5);
    }
  }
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

  // The weather: the dim that the rain brings and its streaks, then the flash and the bolt of a storm.
  const wet = scene.wet;
  if (wet > 0.02) {
    gfx.fillStyle(0x16233a, Math.min(0.3, 0.16 * wet)).fillRect(0, 0, VIEW_W, VIEW_H);
    const t = now * 0.001;
    const wind = WEATHER.kinds[scene.weather].wind;
    gfx.lineStyle(1, 0xd4e4ff, 0.32);
    for (let i = 0, n = Math.round(110 * wet); i < n; i++) {
      const fall = 900 + hash(i * 3 + 1) * 500; // px a second
      const len = 16 + hash(i * 3 + 2) * 14;
      const y = ((hash(i * 3) * (VIEW_H + 240) + t * fall) % (VIEW_H + 240)) - 120;
      const x = ((hash(i * 3 + 7) * (VIEW_W + 240) + t * fall * wind) % (VIEW_W + 240)) - 120;
      gfx.lineBetween(x, y, x - len * wind, y - len);
    }
  }
  if (scene.flashT > 0) gfx.fillStyle(0xffffff, 0.55 * Math.min(1, scene.flashT / 0.32)).fillRect(0, 0, VIEW_W, VIEW_H);
  if (scene.bolt) {
    cam.worldToScreen(scene.bolt.x, scene.bolt.y, 0, pt);
    const k = Math.min(1, scene.bolt.t / 0.18);
    const seed = Math.round(scene.bolt.x * 7 + scene.bolt.y * 13);
    const top = pt.x + (hash(seed) - 0.5) * 160;
    const steps = 8;
    const xs = [];
    const ys = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      xs.push(i === steps ? pt.x : top + (pt.x - top) * u + (hash(seed + i * 31) - 0.5) * 60 * (1 - u * 0.5));
      ys.push(-8 + (pt.y + 8) * u);
    }
    gfx.lineStyle(6, 0xbcd4ff, 0.4 * k);
    for (let i = 0; i < steps; i++) gfx.lineBetween(xs[i], ys[i], xs[i + 1], ys[i + 1]);
    gfx.lineStyle(2, 0xffffff, k);
    for (let i = 0; i < steps; i++) gfx.lineBetween(xs[i], ys[i], xs[i + 1], ys[i + 1]);
  }

  // ripples around a swimmer
  if (p.swim && !p.dead) {
    cam.worldToScreen(p.x, p.y, 0, pt);
    for (let i = 0; i < 2; i++) {
      const u = (now * 0.0012 + i * 0.5) % 1;
      const r = (10 + u * 16) * ISO.zoom;
      gfx.lineStyle(1.5, 0xffffff, (1 - u) * 0.55).strokeEllipse(pt.x, pt.y + 2, r * 2, r);
    }
  }
  // the swing: a pale arc swept in front of the survivor, brightest behind the tool
  if (p.swingT > 0 && p.swingKind === 'attack' && !p.swim && !p.dead) {
    const u = 1 - p.swingT / p.swingDur; // 0 → 1 through the swing
    const a0 = p.face - MELEE_ARC / 2;
    const tail = Math.max(0, u - 0.45);
    const steps = 6;
    const p2 = scene.pt2;
    for (let i = 0; i < steps; i++) {
      const aa = a0 + MELEE_ARC * (tail + ((u - tail) * i) / steps);
      const ab = a0 + MELEE_ARC * (tail + ((u - tail) * (i + 1)) / steps);
      const k = ((i + 1) / steps) * Math.sin(Math.PI * Math.min(1, u * 1.15));
      cam.worldToScreen(p.x + Math.cos(aa) * 40, p.y + Math.sin(aa) * 40, 22, pt);
      cam.worldToScreen(p.x + Math.cos(aa) * 26, p.y + Math.sin(aa) * 26, 22, p2);
      const ax = pt.x;
      const ay = pt.y;
      const bx = p2.x;
      const by = p2.y;
      cam.worldToScreen(p.x + Math.cos(ab) * 40, p.y + Math.sin(ab) * 40, 22, pt);
      cam.worldToScreen(p.x + Math.cos(ab) * 26, p.y + Math.sin(ab) * 26, 22, p2);
      gfx.fillStyle(0xffffff, 0.42 * k).fillTriangle(ax, ay, bx, by, pt.x, pt.y).fillTriangle(bx, by, p2.x, p2.y, pt.x, pt.y);
    }
  }
  // flashes where blows landed: a burst that opens and fades
  for (const im of scene.impacts) {
    cam.worldToScreen(im.x, im.y, im.z, pt);
    const k = 1 - im.t / 0.18;
    const r = (9 + (1 - k) * 20) * ISO.zoom;
    gfx.fillStyle(im.color, k * 0.85).fillCircle(pt.x, pt.y, r * 0.45);
    gfx.lineStyle(1 + 3 * k, 0xffffff, k).strokeCircle(pt.x, pt.y, r);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + im.x * 0.1;
      gfx.lineBetween(pt.x + Math.cos(a) * r * 0.7, pt.y + Math.sin(a) * r * 0.7, pt.x + Math.cos(a) * r * 1.35, pt.y + Math.sin(a) * r * 1.35);
    }
  }

  bills.end();
  shadows.end();

  // lights
  const seen = scene.lightsSeen;
  seen.clear();
  const light = (id, x, y, z, radius, intensity, flicker, color = 0xffb45e) => {
    let l = scene.lights.get(id);
    if (!l) {
      l = scene.lighting.addLight({ id, x, y, z, radius, color, intensity, flicker });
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
  // The leader carries a faint violet glow, so its robe and crown read at night (it burns at dawn with the rest).
  const leader = scene.leaderInfo();
  if (leader) light('leader', leader.x, leader.y, 34, 100, 0.5, 0.06, 0xb89cff);
  // Wraiths and menders carry a faint glow of their own (cold blue, sickly green), so they read at night too.
  for (let s = 0; s < scene.zworld.count; s++) {
    const def = MOBS[scene.zstat.kind[s]];
    if (def.ghost) light(`g${scene.zworld.entityAt(s)}`, scene.zpos.x[s], scene.zpos.y[s], 30, 85, 0.45, 0.1, 0x8fd8ff);
    else if (def.healer) light(`h${scene.zworld.entityAt(s)}`, scene.zpos.x[s], scene.zpos.y[s], 30, 85, 0.45, 0.08, 0x8ff0a0);
  }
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
