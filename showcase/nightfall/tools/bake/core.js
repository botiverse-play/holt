// Offline 3D → 2D sprite baker (runs in headless Chromium, software WebGL2).
//
// Every model is rendered with an orthographic camera that matches the game's `Camera25D`
// (yaw 45°, pitch 30° → 2:1 isometric diamonds), lit by a fixed sun, and finished with a dark
// silhouette outline, so the result has the pre-rendered, saturated look of a 2012 mobile game
// rather than a hand-drawn one.
//
// Conventions
//   - Units are world pixels. Ground is the XZ plane, +Y is up. The game's ground (wx, wy) is three.js (x, z).
//   - A model is built around its footprint centre on the ground (the origin), so the baked anchor is the origin.
//   - Static models: `build()` returns a THREE.Object3D.
//   - Characters: `build()` returns `{ root, rig, anchors }` and a `pose(rig, clip, phase, frame)` callback moves the joints.
import * as THREE from 'three';

export const VIEW = {
  yaw: Math.PI / 4, // same as the game camera
  pitch: Math.PI / 6, // ground foreshortening sin(30°) = 0.5 → 2:1 diamonds
  scale: 2, // baked pixels per world pixel (the game draws sprites at half size, crisp on HiDPI)
  pad: 6, // world px of empty margin around the bounds
  outlinePx: 2.2, // outline radius in baked pixels
  outlineColor: [36, 24, 18],
  outlineAlpha: 0.92,
};

const OUT = new THREE.Vector3();

export function createStage() {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();

  // Light from the upper left of the screen, a little toward the viewer: tops and left faces are bright,
  // right faces fall into warm shade.
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.7);
  const hemi = new THREE.HemisphereLight(0xdcecff, 0xb09a66, 1.9);
  const fill = new THREE.DirectionalLight(0xc8d8ff, 0.9);
  scene.add(sun, sun.target, hemi, fill, fill.target);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
  return { renderer, scene, sun, sunDir: new THREE.Vector3(0, 1, 0), hemi, fill, camera, canvas };
}

/** Direction the camera sits in, for a given yaw/pitch (matches Camera25D.worldToScreen). */
function cameraOffset(yaw, pitch, out = new THREE.Vector3()) {
  return out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
}

function aim(stage, yaw, pitch) {
  const { camera, sun, fill } = stage;
  cameraOffset(yaw, pitch, camera.position).multiplyScalar(2000);
  camera.up.set(0, 1, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  // Screen axes on the ground: right = (cos yaw, sin yaw), down = (−sin yaw, cos yaw).
  const right = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
  const down = new THREE.Vector3(-Math.sin(yaw), 0, Math.cos(yaw));
  const up = new THREE.Vector3(0, 1, 0);
  stage.sunDir.copy(up).multiplyScalar(0.82).addScaledVector(right, -0.5).addScaledVector(down, 0.3).normalize();
  sun.position.copy(stage.sunDir);
  fill.position.copy(up).multiplyScalar(0.35).addScaledVector(right, 0.8).addScaledVector(down, 0.45).normalize();
}

/** Camera-space bounds of a box, in world px. */
function projectBox(box, camera) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < 8; i++) {
    OUT.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse);
    minX = Math.min(minX, OUT.x); maxX = Math.max(maxX, OUT.x);
    minY = Math.min(minY, OUT.y); maxY = Math.max(maxY, OUT.y);
  }
  return { minX, minY, maxX, maxY };
}

function union(a, b) {
  if (!a) return b;
  return { minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) };
}

/**
 * Dark silhouette outline around the opaque part of a rendered frame. `visible` (optional alpha channel of the same
 * size) says which opaque pixels are actually shown: a layer that passes behind something only grows an outline
 * around the part of it that can be seen. `cut` marks shown pixels that end at the thing in front of the layer;
 * the outline does not grow from them, so the cut edge is not inked on top of it.
 */
function addOutline(ctx, w, h, visible = null, cut = null) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const src = new Uint8ClampedArray(d);
  const R = VIEW.outlinePx;
  const r = Math.ceil(R);
  const [or, og, ob] = VIEW.outlineColor;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] > 40) continue;
      let best = Infinity;
      for (let dy = -r; dy <= r && best > R; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          const j = (yy * w + xx) * 4 + 3;
          if (src[j] <= 40 || (visible && visible[j] <= 40)) continue;
          if (cut && cut[yy * w + xx]) continue;
          const dist = Math.hypot(dx, dy);
          if (dist < best) best = dist;
        }
      }
      if (best > R) continue;
      const k = best <= R - 1 ? 1 : (R - best); // hard core, one soft pixel
      const a = Math.min(1, k * 1.4) * VIEW.outlineAlpha * (1 - src[i + 3] / 255);
      if (a <= 0) continue;
      // keep whatever antialiased edge colour is already there under the outline
      const under = src[i + 3] / 255;
      d[i] = or * a + src[i] * under * (1 - a);
      d[i + 1] = og * a + src[i + 1] * under * (1 - a);
      d[i + 2] = ob * a + src[i + 2] * under * (1 - a);
      d[i + 3] = Math.max(src[i + 3], a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Render one model (or one character frame) and return its sprite.
 * `bounds` fixes the frame rectangle across a character's frames so they do not jitter; omit it to fit the model.
 */
/** Aim the camera at a frame rectangle (world px in camera space) and fit the sun's shadow frustum to `object`. */
function frameShot(stage, objects, bounds) {
  const { camera, sun } = stage;
  const b = bounds ?? projectBox(new THREE.Box3().setFromObject(objects[0]), camera);
  const S = VIEW.scale;
  const left = b.minX - VIEW.pad, right = b.maxX + VIEW.pad, bottom = b.minY - VIEW.pad, top = b.maxY + VIEW.pad;
  const w = Math.ceil((right - left) * S), h = Math.ceil((top - bottom) * S);
  camera.left = left; camera.right = right; camera.top = top; camera.bottom = bottom;
  camera.updateProjectionMatrix();
  stage.renderer.setSize(w, h, false);

  // The shadow frustum has to cover the model; self-shadowing only (the ground shadow is drawn by the game).
  const box = new THREE.Box3();
  for (const o of objects) box.expandByObject(o);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const extent = Math.max(size.x, size.y, size.z) * 0.75 + 4;
  sun.target.position.copy(centre);
  sun.position.copy(centre).addScaledVector(stage.sunDir, extent * 4);
  sun.updateMatrixWorld(true);
  sun.target.updateMatrixWorld(true);
  const sc = sun.shadow.camera;
  sc.left = -extent; sc.right = extent; sc.top = extent; sc.bottom = -extent; sc.near = 1; sc.far = extent * 8;
  sc.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0015;
  sun.shadow.normalBias = 0.6;
  return { w, h, left, top };
}

/** Copy the renderer's canvas into a 2D canvas of the frame's size. */
function grab(stage, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(stage.renderer.domElement, 0, 0);
  return { cv, ctx };
}

/** The origin (footprint centre on the ground) in frame pixels, and any named world points. */
function projectPoints(camera, shot, anchors) {
  const { w, h, left, top } = shot;
  const S = VIEW.scale;
  const project = (v) => {
    OUT.copy(v).applyMatrix4(camera.matrixWorldInverse);
    return [Math.round(((OUT.x - left) * S) * 10) / 10, Math.round(((top - OUT.y) * S) * 10) / 10];
  };
  const sprite = { ax: project(new THREE.Vector3(0, 0, 0)) };
  if (anchors) {
    sprite.anchors = {};
    for (const [name, v] of Object.entries(anchors)) sprite.anchors[name] = project(v);
  }
  return sprite;
}

/**
 * Render one model (or one character frame) and return its sprite.
 * `bounds` fixes the frame rectangle across a character's frames so they do not jitter; omit it to fit the model.
 */
export function renderSprite(stage, object, { yaw = VIEW.yaw, pitch = VIEW.pitch, bounds = null, anchors = null, clipY = null } = {}) {
  const { renderer, scene, camera } = stage;
  scene.add(object);
  object.updateMatrixWorld(true);
  aim(stage, yaw, pitch);
  const shot = frameShot(stage, [object], bounds);
  if (clipY === null) {
    renderer.render(scene, camera);
    const { cv, ctx } = grab(stage, shot.w, shot.h);
    addOutline(ctx, shot.w, shot.h);
    scene.remove(object);
    return { canvas: cv, w: shot.w, h: shot.h, ...projectPoints(camera, shot, anchors) };
  }
  // A frame cut at a horizontal plane (a swimmer cut at the waterline, `clipY` = the water level in world px).
  // The unclipped pass says which pixels the cut removed, so the outline does not grow along the cut edge.
  renderer.clippingPlanes = [];
  renderer.render(scene, camera);
  const full = grab(stage, shot.w, shot.h).ctx.getImageData(0, 0, shot.w, shot.h).data;
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -clipY)];
  renderer.render(scene, camera);
  renderer.clippingPlanes = [];
  const { cv, ctx } = grab(stage, shot.w, shot.h);
  const shown = ctx.getImageData(0, 0, shot.w, shot.h).data;
  const cut = new Uint8Array(shot.w * shot.h);
  for (let y = 0; y < shot.h; y++) {
    for (let x = 0; x < shot.w; x++) {
      const i = y * shot.w + x;
      if (shown[i * 4 + 3] <= 40) continue;
      for (let k = 0; k < 4; k++) {
        const xx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), yy = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (xx < 0 || yy < 0 || xx >= shot.w || yy >= shot.h) continue;
        const a = (yy * shot.w + xx) * 4 + 3;
        if (full[a] > 40 && shown[a] <= 40) { cut[i] = 1; break; }
      }
    }
  }
  addOutline(ctx, shot.w, shot.h, shown, cut);
  scene.remove(object);
  return { canvas: cv, w: shot.w, h: shot.h, ...projectPoints(camera, shot, anchors) };
}

/**
 * Render `object` as a layer that sits in front of `occluder` where it is nearer and disappears behind it where it
 * is farther: the occluder is drawn depth-only. The result is pinned by the same origin as the occluder's own sprite,
 * so the game draws the two at one position and gets the right overlap in every direction without any angle maths.
 */
export function renderLayer(stage, object, occluder, { yaw = VIEW.yaw, pitch = VIEW.pitch, bounds = null, anchors = null } = {}) {
  const { renderer, scene, camera } = stage;
  // The layer usually hangs off the occluder (a tool in a character's hand). Add whatever it is attached to, not the
  // layer itself, or it would be drawn at the origin instead of in the hand.
  let top = object;
  while (top.parent) top = top.parent;
  scene.add(top, occluder);
  object.updateMatrixWorld(true);
  occluder.updateMatrixWorld(true);
  aim(stage, yaw, pitch);
  const shot = frameShot(stage, [object, occluder], bounds);
  // The occluder's own meshes. The layer is left alone: a tool in a character's hand is part of the character's tree.
  const layer = new Set();
  object.traverse((o) => layer.add(o));
  const own = [];
  occluder.traverse((o) => { if (o.isMesh && !layer.has(o)) own.push(o); });
  // Pass 1: the layer on its own, for its full silhouette.
  for (const o of own) o.visible = false;
  renderer.render(scene, camera);
  const full = grab(stage, shot.w, shot.h).ctx.getImageData(0, 0, shot.w, shot.h).data;
  // Pass 2: the layer with the occluder drawn depth-only (it still casts its shadow on the layer).
  for (const o of own) { o.visible = true; o.material.colorWrite = false; }
  renderer.render(scene, camera);
  for (const o of own) o.material.colorWrite = true;
  const { cv, ctx } = grab(stage, shot.w, shot.h);
  // The outline goes around the part of the layer that can be seen: a tool hidden inside the hand must not draw its
  // outline on top of the hand.
  const shown = ctx.getImageData(0, 0, shot.w, shot.h).data;
  let empty = true;
  for (let i = 3; i < full.length; i += 4) if (full[i] > 0) { empty = false; break; }
  const cut = new Uint8Array(shot.w * shot.h);
  if (!empty) {
    for (let y = 0; y < shot.h; y++) {
      for (let x = 0; x < shot.w; x++) {
        const i = y * shot.w + x;
        if (shown[i * 4 + 3] <= 40) continue;
        for (let k = 0; k < 4; k++) {
          const xx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), yy = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
          if (xx < 0 || yy < 0 || xx >= shot.w || yy >= shot.h) continue;
          const a = (yy * shot.w + xx) * 4 + 3;
          if (full[a] > 40 && shown[a] <= 40) { cut[i] = 1; break; }
        }
      }
    }
  }
  addOutline(ctx, shot.w, shot.h, shown, cut);
  scene.remove(top, occluder);
  if (empty) {
    // Nothing to show: a blank frame that keeps the pivot, so it lines up with the body like every other frame.
    const blank = document.createElement('canvas');
    blank.width = blank.height = 2;
    return { canvas: blank, w: 2, h: 2, empty, ...projectPoints(camera, shot, anchors) };
  }
  return { canvas: cv, w: shot.w, h: shot.h, empty, ...projectPoints(camera, shot, anchors) };
}

/** Camera-space bounds of every frame of a character, so all frames share one rectangle. */
export function characterBounds(stage, object, yaws) {
  aim(stage, VIEW.yaw, VIEW.pitch);
  let b = null;
  for (const yaw of yaws) {
    object.rotation.y = yaw;
    object.updateMatrixWorld(true);
    b = union(b, projectBox(new THREE.Box3().setFromObject(object), stage.camera));
  }
  object.rotation.y = 0;
  return b;
}

/**
 * Bake one definition.
 *   static:     { name, build, yaw? }
 *   character:  { name, build: () => ({ root, rig, anchors(rig) }), dirs, clips: { walk: { frames } }, pose(rig, clip, phase, frame) }
 * Returns a list of `{ name, sprite, meta }`.
 */
export function bakeDef(stage, def, { heldOnly = null } = {}) {
  const out = [];
  if (!def.clips) {
    const object = def.build();
    const sprite = renderSprite(stage, object, { yaw: def.yaw ?? VIEW.yaw });
    out.push({ name: def.name, sprite, meta: { ...(def.meta ?? {}), ...(def.page ? { page: def.page } : {}) } });
    return out;
  }
  const { root, rig, anchors } = def.build();
  // Tools held in the hand: each one is rendered per frame as a layer over the body (see `renderLayer`), posed by
  // `def.grip(rig, pivot, clip, frame, kind)`.
  const held = (def.held ?? []).filter((h) => !heldOnly || heldOnly.includes(h.name)).map((h) => {
    const model = h.build();
    model.scale.setScalar(h.scale ?? 1);
    const pivot = new THREE.Group();
    rig.handR.add(pivot);
    return { ...h, model, pivot };
  });
  const step = (Math.PI * 2) / def.dirs;
  // Model front is +Z. Direction d faces the ground direction angle d·step measured from +X toward +Z.
  const yaws = Array.from({ length: def.dirs }, (_, d) => Math.PI / 2 - d * step);
  // Bounds from the rest pose of every direction, grown by the motion margin.
  let bounds = characterBounds(stage, root, yaws);
  const grow = def.motion ?? 10;
  bounds = { minX: bounds.minX - grow, minY: bounds.minY - grow, maxX: bounds.maxX + grow, maxY: bounds.maxY + grow };
  for (const [clip, { frames, skip, clipY = null, noHeld = false }] of Object.entries(def.clips)) {
    if (skip) continue; // clips the game never plays are not baked
    for (let d = 0; d < def.dirs; d++) {
      for (let f = 0; f < frames; f++) {
        root.rotation.y = 0;
        def.pose(rig, clip, frames > 1 ? f / frames : 0, f, d);
        root.rotation.y = yaws[d];
        root.updateMatrixWorld(true);
        const sprite = renderSprite(stage, root, { yaw: VIEW.yaw, bounds, anchors: anchors ? anchors(rig) : null, clipY });
        out.push({ name: `${def.name}/${clip}/d${d}/f${f}`, sprite, meta: { char: def.name, clip, dir: d, frame: f, frames, loop: def.clips[clip].loop ?? true, ...(def.page ? { page: def.page } : {}) } });
        if (clip === 'die' || noHeld) continue; // the dead drop what they held; a swimmer has no tool in hand
        for (const h of held) {
          if (h.clips && !h.clips.includes(clip)) continue; // a tool that is only held in some clips
          h.pivot.add(h.model);
          def.grip(rig, h.pivot, clip, f, h.kind, d);
          root.updateMatrixWorld(true);
          // A tool can carry a named point on it (the rod's tip, where the line leaves it).
          const anchors = h.tip && h.model.userData.tip ? { tip: h.model.localToWorld(h.model.userData.tip.clone()) } : null;
          const layer = renderLayer(stage, h.model, root, { bounds: h.loose ? null : bounds, anchors });
          h.pivot.remove(h.model); // one tool in the hand at a time: the others must not show up in this layer
          // A tool that is entirely behind the body still gets a (blank) frame: every direction of a clip must have
          // the same number of frames for the game's atlas-driven animation to step the body and the tool together.
          // `char` makes the engine index the layer as its own character (`held/<tool>`), so the game plays it by name.
          out.push({ name: `held/${h.name}/${clip}/d${d}/f${f}`, sprite: layer, meta: { char: `held/${h.name}`, clip, dir: d, frame: f, frames, ...(h.page ? { page: h.page } : {}) } });
        }
      }
    }
  }
  for (const h of held) rig.handR.remove(h.pivot);
  root.rotation.y = 0;
  return out;
}

/** Tight bounds of everything drawn on a sprite canvas, with a small margin so antialiased edges survive. */
function alphaBounds(canvas, margin = 1) {
  const w = canvas.width;
  const h = canvas.height;
  const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] === 0) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  return { x: Math.max(0, x0 - margin), y: Math.max(0, y0 - margin), w: Math.min(w, x1 + margin + 1) - Math.max(0, x0 - margin), h: Math.min(h, y1 + margin + 1) - Math.max(0, y0 - margin) };
}

/**
 * Crop every sprite to its own pixels (frames of an animated set such as a fire keep their shared rectangle, so the
 * animation does not jitter). The origin and anchors move with the crop.
 */
export function trimSprites(sprites) {
  return sprites.map((s) => {
    if (s.meta?.frames && !s.meta?.char) return s; // a static animated set (a fire): its frames share one rectangle
    const b = alphaBounds(s.sprite.canvas);
    if (!b) return s;
    const canvas = document.createElement('canvas');
    canvas.width = b.w;
    canvas.height = b.h;
    canvas.getContext('2d').drawImage(s.sprite.canvas, -b.x, -b.y);
    const shift = ([x, y]) => [x - b.x, y - b.y];
    return {
      ...s,
      sprite: {
        ...s.sprite,
        canvas,
        w: b.w,
        h: b.h,
        ax: shift(s.sprite.ax),
        anchors: s.sprite.anchors ? Object.fromEntries(Object.entries(s.sprite.anchors).map(([k, v]) => [k, shift(v)])) : undefined,
      },
    };
  });
}

function shelfLayout(sprites, width, gap) {
  const order = [...sprites].sort((a, b) => b.sprite.h - a.sprite.h || a.name.localeCompare(b.name));
  let x = gap, y = gap, rowH = 0;
  const placed = [];
  for (const s of order) {
    if (x + s.sprite.w + gap > width) { x = gap; y += rowH + gap; rowH = 0; }
    placed.push({ s, x, y });
    x += s.sprite.w + gap;
    rowH = Math.max(rowH, s.sprite.h);
  }
  return { placed, width, height: y + rowH + gap };
}

/**
 * Pack sprites into one atlas. With `width = 'auto'` the atlas is made as square as it can be while neither side
 * exceeds `maxSide` (so it stays within the texture limits of modest GPUs).
 */
export function packAtlas(sprites, width = 2048, gap = 2, maxSide = 4096) {
  const trimmed = trimSprites(sprites);
  let layout;
  if (width === 'auto') {
    layout = [1024, 2048, 4096].map((w) => shelfLayout(trimmed, w, gap)).find((l) => l.height <= maxSide);
    if (!layout) layout = [1024, 2048, 4096].map((w) => shelfLayout(trimmed, w, gap)).sort((a, b) => Math.max(a.width, a.height) - Math.max(b.width, b.height))[0];
  } else layout = shelfLayout(trimmed, width, gap);
  const { placed, width: W, height: H } = layout;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const frames = {};
  for (const { s, x: px, y: py } of placed) {
    ctx.drawImage(s.sprite.canvas, px, py);
    frames[s.name] = { x: px, y: py, w: s.sprite.w, h: s.sprite.h, ax: s.sprite.ax[0], ay: s.sprite.ax[1], ...(s.sprite.anchors ? { anchors: s.sprite.anchors } : {}), ...s.meta };
  }
  return { canvas, frames };
}

/** A review sheet: sprites at game size on a meadow-coloured background, labelled. */
export function previewSheet(sprites, { title, columns = 8, bg = '#7d9a52', cell = 150 } = {}) {
  const rows = Math.ceil(sprites.length / columns);
  const canvas = document.createElement('canvas');
  canvas.width = columns * cell; canvas.height = rows * (cell + 16) + 22;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1d2a14'; ctx.font = 'bold 13px sans-serif'; ctx.fillText(title, 6, 15);
  sprites.forEach((s, i) => {
    const cx = (i % columns) * cell, cy = Math.floor(i / columns) * (cell + 16) + 22;
    const k = Math.min(1, (cell - 8) / s.sprite.w, (cell - 8) / s.sprite.h);
    const w = s.sprite.w * k, h = s.sprite.h * k;
    const ox = cx + (cell - w) / 2, oy = cy + (cell - h) / 2;
    ctx.drawImage(s.sprite.canvas, ox, oy, w, h);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ox + s.sprite.ax[0] * k, oy + s.sprite.ax[1] * k, 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#10180b'; ctx.font = '11px sans-serif';
    ctx.fillText(s.name.replace(/^.*\/([^/]+\/[^/]+)$/, '$1').slice(0, 22), cx + 4, cy + cell + 11);
  });
  return canvas;
}

export { THREE };
