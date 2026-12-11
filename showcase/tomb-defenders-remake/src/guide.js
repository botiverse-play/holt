// The guide: what the player should do next to get on with the objective, one tap at a time — which thing in the
// world, or which button, and in a few words what to do with it. The original has an arrow over the thing and a
// highlight on the button (Highlight, Ly6/q;); the spotlight, the way on the ground and the steps between are the
// remake's own, asked for by its owner.
//
// `nextStep` only decides (tools/guide-check.mjs runs it in Node); GuideView shows it over the page.
import { ACTION } from './sim/dna.js';
import { ON } from './sim/objectives.js';
import { recipesFor, tappable } from './sim/player.js';

const canCraftAt = (dna) => (dna.actions & ACTION.craft) !== 0;
const held = (p, dna) => p.container.all().filter((i) => i.dna === dna);

/** Is there ground to stand on at the thing, or beside it? (A shark's, out at sea, has none.) */
function comeNear(grid, dna, e) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.walkable(dna, e.cellX + dx, e.cellY + dy)) return true;
  return false;
}

/** The nearest thing the player can tap that is one of those records, or null. */
export function nearestOf(play, dnas, wants = () => true) {
  const p = play.player;
  let best = null;
  let bestD = Infinity;
  for (const e of play.sim.entities) {
    if (!dnas.includes(e.dna) || !e.valid() || !tappable(p, e) || !wants(e)) continue;
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < bestD && comeNear(play.sim.grid, p.dna, e)) [best, bestD] = [e, d];
  }
  return best;
}

/** The records that leave one of `dna` when they are broken. */
export function sourcesOf(registry, dna) {
  return [...registry.dnas.values()].filter((d) => d.equip === 0 && d.record.split?.pieces?.some((piece) => piece.item === dna.id && piece.count !== 0));
}

/** What to do to a thing: { entity, action, dna }. */
const at = (entity, action, dna = entity.dna) => ({ kind: 'thing', entity, action, dna });

/** How to come by one of `dna`. */
function get(play, dna, depth) {
  const lying = nearestOf(play, [dna], (e) => e.parent < 0);
  if (lying && (dna.actions & ACTION.pick) !== 0) return at(lying, 'pick');
  const source = nearestOf(play, sourcesOf(play.sim.registry, dna));
  if (source) return at(source, 'modify');
  return depth > 0 && dna.recipe ? craft(play, dna, depth - 1) : null;
}

/** How to make one of `dna`. */
export function craft(play, dna, depth = 3) {
  const p = play.player;
  let best = null;
  for (const recipe of dna.recipe ?? []) {
    let lacking = 0;
    let first = null;
    let station = null;
    if (recipe.some((r) => r.dna.id.startsWith('player_') && r.dna !== p.dna)) continue; // what another kind of player makes by hand
    for (const { count, dna: part } of recipe) {
      if (part === p.dna) continue; // by hand
      if (canCraftAt(part)) {
        station = { dna: part, entity: nearestOf(play, [part]) };
        if (!station.entity) {
          lacking += 3;
          first = part;
        }
        continue;
      }
      const need = Math.max(1, count) - held(p, part).length;
      if (need > 0) {
        lacking += need;
        first ??= part;
      }
    }
    if (!best || lacking < best.lacking) best = { lacking, first, station };
  }
  if (!best) return null;
  if (best.first) return get(play, best.first, depth) ?? (best.first.recipe && depth > 0 ? craft(play, best.first, depth - 1) : null);
  return { kind: 'make', product: dna, entity: best.station?.entity ?? null };
}

/** What gets on with an objective, or null when the guide does not know. */
export function aimOf(play, o) {
  const one = (action) => {
    const e = nearestOf(play, o.dnas);
    return e ? at(e, action) : null;
  };
  switch (o.on) {
    case ON.Pick:
      for (const dna of o.dnas) {
        const how = get(play, dna, 2);
        if (how) return how;
      }
      return null;
    case ON.Craft:
      return o.dnas[0] ? craft(play, o.dnas[0]) : null;
    case ON.Dead: {
      const there = one('modify');
      if (there) return there;
      const own = o.dnas.find((dna) => held(play.player, dna).length > 0); // in the backpack: it must lie on the ground to be broken
      if (own) return { kind: 'bag', dna: own, verb: '放到地上' };
      return o.dnas[0] ? get(play, o.dnas[0], 1) : null;
    }
    case ON.Heal:
      return one('apply');
    case ON.Link:
      return one('link');
    case ON.Consume:
      return o.dnas[0] ? { kind: 'bag', dna: o.dnas[0], verb: '吃掉' } : null;
    case ON.WaveStart:
      return { kind: 'button', find: '[data-kind="wave"]', text: '点这里，开始这一波进攻' };
    default:
      return null;
  }
}

const VERB = { pick: '拾取', modify: '动手', apply: '治疗', link: '同行' };

/**
 * The next tap: { lesson, text, entity? , find? } — `find` is the CSS selector of a button, `lesson` what the tap
 * teaches; `busy` when there is nothing to tap because the player is on the way or at it.
 */
export function nextStep(play, aim, labelOf) {
  const p = play.player;
  if (!aim || !p?.valid()) return null;
  const selected = play.selected();
  const name = (dna) => `「${labelOf(dna)}」`;
  if (aim.kind === 'button') return { lesson: 'button', find: aim.find, text: aim.text };
  if (aim.kind === 'bag') {
    const item = held(p, aim.dna).find((i) => i.slot >= 0);
    if (!item) return null;
    return { lesson: 'bag', find: `.hotbar [data-kind="item"][data-slot="${item.slot}"]`, text: `点背包里的${name(aim.dna)}，${aim.verb}` };
  }
  if (aim.kind === 'make') {
    const station = aim.entity;
    const recipe = recipesFor(p, station ?? p).find((r) => r.product === aim.product);
    if (!recipe || recipe.craftable <= 0) return null;
    if (play.panel?.kind === 'recipes' && play.panel.stationId === (station ?? p).id) {
      return { lesson: 'make', find: `.panel [data-kind="craft"][data-product="${aim.product.dnaId}"][data-all="0"]`, text: `点这里，做${name(aim.product)}` };
    }
    if (!station) return { lesson: 'hand', find: '.hotbar [data-kind="hand"]', text: `材料齐了，点「合成」做${name(aim.product)}` };
    const i = selected === station ? play.actionsOf(station).findIndex((a) => a.id === 'craft' || (a.id === 'recipe' && a.recipe.product === aim.product)) : -1;
    if (i >= 0) return { lesson: 'station', find: `.actions [data-index="${i}"]`, text: `点这里，做${name(aim.product)}` };
    return { lesson: 'tap', entity: station, text: `点${name(station.dna)}，在这里做${name(aim.product)}` };
  }
  const e = aim.entity;
  if (!e.valid()) return null;
  const busy = play.busyWith(e);
  if (busy) return { lesson: 'busy', busy, entity: e, text: busy === 'walk' ? `正在走向${name(e.dna)}` : '' };
  const i = selected === e ? play.actionsOf(e).findIndex((a) => a.id === aim.action) : -1;
  if (i >= 0) return { lesson: aim.action, find: `.actions [data-index="${i}"]`, entity: e, text: `点「${VERB[aim.action]}」` };
  return { lesson: 'tap', entity: e, text: `点一下${name(e.dna)}` };
}

/**
 * The way over the ground from one cell to another: [[x, y], …] of cells, the first the one set out from. A plain
 * A* of its own, so that the simulation's own search keeps its marks; as far as it came nearest when there is no way.
 */
export function wayTo(grid, dna, x0, y0, x1, y1, most = 1500) {
  const key = (x, y) => y * grid.size + x;
  const far = (x, y) => Math.hypot(x1 - x, y1 - y);
  const from = new Map([[key(x0, y0), null]]);
  const cost = new Map([[key(x0, y0), 0]]);
  const closed = new Set();
  const open = [{ x: x0, y: y0, f: far(x0, y0) }];
  let best = open[0];
  for (let n = 0; open.length > 0 && n < most; n++) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[k].f) k = i;
    const [cur] = open.splice(k, 1);
    const here = key(cur.x, cur.y);
    if (closed.has(here)) continue;
    closed.add(here);
    if (far(cur.x, cur.y) < far(best.x, best.y)) best = cur;
    if (far(cur.x, cur.y) < 1.5) break;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = cur.x + dx;
        const y = cur.y + dy;
        if ((!dx && !dy) || !grid.inside(x, y) || closed.has(key(x, y)) || !grid.walkable(dna, x, y)) continue;
        const c = cost.get(here) + Math.hypot(dx, dy);
        if (c >= (cost.get(key(x, y)) ?? Infinity)) continue;
        cost.set(key(x, y), c);
        from.set(key(x, y), cur);
        open.push({ x, y, f: c + far(x, y) });
      }
    }
  }
  const way = [];
  for (let at = best; at; at = from.get(key(at.x, at.y))) way.unshift([at.x, at.y]);
  return way;
}

/** Points along a way, one every `gap` cells: { x, y, yaw }, `most` of them at most, shifted by `phase` (0..1) of a gap. */
export function stepsAlong(way, gap, phase, most) {
  const out = [];
  let next = gap * phase + 0.6; // clear of the feet
  let gone = 0;
  for (let i = 1; i < way.length && out.length < most; i++) {
    const [ax, ay] = way[i - 1];
    const [bx, by] = way[i];
    const l = Math.hypot(bx - ax, by - ay);
    if (l === 0) continue;
    while (next <= gone + l && out.length < most) {
      const k = (next - gone) / l;
      out.push({ x: ax + (bx - ax) * k + 0.5, y: ay + (by - ay) * k + 0.5, yaw: Math.atan2(bx - ax, by - ay) });
      next += gap;
    }
    gone += l;
  }
  return out;
}

const LEARNT = 2; // how often a kind of tap is shown with the rest of the picture dimmed
const MARGIN = 46;

export class GuideView {
  /** @param done  the set of what is complete, saved with the game: what has been taught is kept there too */
  constructor(root, done) {
    this.done = done;
    this.layer = document.createElement('div');
    this.layer.className = 'guide';
    this.layer.innerHTML = '<div class="spot"></div><div class="finger"><svg viewBox="0 0 24 24" width="32" height="32"><path d="M12 2 L21 16 H15 V22 H9 V16 H3 Z" fill="#ffd166" stroke="#1a202c" stroke-width="1.5"/></svg></div><div class="edge"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M22 12 L4 20 L9 12 L4 4 Z" fill="#1a202c"/></svg></div><div class="tip"></div>';
    root.appendChild(this.layer);
    [this.spot, this.finger, this.edge, this.tip] = this.layer.children;
    this.reset();
  }

  reset() {
    this.aimAt = -Infinity;
    this.aim = null;
    this.step = null;
    this.objective = null;
    this.way = [];
    this.taught = {};
    this.hide();
  }

  get off() {
    return this.done.has('guide:off');
  }

  toggle() {
    if (this.off) this.done.delete('guide:off');
    else this.done.add('guide:off');
    this.hide();
  }

  hide() {
    this.layer.style.display = 'none';
    this.shown = null;
  }

  /** Every frame. Gives the steps of the way on the ground, for src/markers.js. */
  update(play, labelOf) {
    const { sim, player: p } = play;
    const os = play.objectives;
    const o = os?.enabled && !os.waveOn ? os.current : null;
    if (this.off || !o || !p?.valid() || p.dead || sim.over || play.pending || p.viewing >= 0) {
      this.hide();
      this.step = null;
      return [];
    }
    if (o !== this.objective || sim.time - this.aimAt > 0.5 || sim.time < this.aimAt) {
      this.objective = o;
      this.aimAt = sim.time;
      this.aim = aimOf(play, o);
    }
    const before = this.step?.lesson;
    this.step = nextStep(play, this.aim, labelOf);
    const now = this.step?.lesson;
    if (before && before !== now && before !== 'busy') this.learn(before);
    const step = this.step;
    if (!step) {
      this.hide();
      return [];
    }
    const e = step.entity ?? null;
    let steps = [];
    if (e && Math.hypot(e.x - p.x, e.y - p.y) > 1.8) {
      const key = `${p.cellX},${p.cellY},${e.cellX},${e.cellY}`;
      if (key !== this.wayKey) {
        this.wayKey = key;
        this.way = wayTo(sim.grid, p.dna, p.cellX, p.cellY, e.cellX, e.cellY);
      }
      steps = stepsAlong([[p.x, p.y], ...this.way.slice(1)], 0.9, (sim.time * 0.9) % 1, 16);
    }
    this.paint(play, step);
    return steps;
  }

  learn(lesson) {
    const n = (this.taught[lesson] = (this.taught[lesson] ?? (this.done.has(`guide:${lesson}`) ? LEARNT : 0)) + 1);
    if (n >= LEARNT) this.done.add(`guide:${lesson}`);
  }

  /** Puts the spotlight, the finger and the words where the step is. */
  paint(play, step) {
    const W = play.canvas.width;
    const H = play.canvas.height;
    let box = null; // the middle and half the size of what to tap, in the canvas's pixels
    if (step.find) {
      const el = play.hud.root.querySelector(step.find);
      if (!el) return this.hide();
      const r = el.getBoundingClientRect();
      const u = play.hud.root.getBoundingClientRect();
      const k = u.width / W || 1;
      box = { x: (r.left + r.width / 2 - u.left) / k, y: (r.top + r.height / 2 - u.top) / k, w: r.width / k / 2 + 6, h: r.height / k / 2 + 6, round: 10 };
    } else {
      const { foot, top } = play.onScreen(step.entity);
      const r = Math.max(34, (foot[1] - top[1]) * 0.75 + 12);
      box = { x: foot[0], y: (foot[1] + top[1]) / 2, w: r, h: r, round: r };
    }
    const inside = step.find || (box.x > MARGIN && box.x < W - MARGIN && box.y > 100 && box.y < H - 150);
    const dim = inside && step.lesson !== 'busy' && !play.player.hasPath() && !play.player.steer && !this.done.has(`guide:${step.lesson}`);
    this.layer.style.display = '';
    this.layer.classList.toggle('dim', !!dim);
    const show = (el, on) => (el.style.display = on ? '' : 'none');
    show(this.spot, inside && step.lesson !== 'busy');
    show(this.finger, inside && step.lesson !== 'busy');
    show(this.edge, !inside);
    const put = (el, x, y, more = '') => (el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)${more}`);
    if (inside) {
      this.spot.style.width = `${(box.w * 2).toFixed(0)}px`;
      this.spot.style.height = `${(box.h * 2).toFixed(0)}px`;
      this.spot.style.borderRadius = `${box.round.toFixed(0)}px`;
      put(this.spot, box.x - box.w, box.y - box.h);
      put(this.finger, box.x - 16, box.y + box.h * 0.45);
    }
    const x = Math.min(W - MARGIN, Math.max(MARGIN, box.x));
    const y = Math.min(H - 160, Math.max(130, box.y));
    const away = step.entity ? Math.round(Math.hypot(step.entity.x - play.player.x, step.entity.y - play.player.y)) : 0;
    if (!inside) put(this.edge, x - 18, y - 18, ` rotate(${Math.atan2(box.y - y, box.x - x).toFixed(3)}rad)`);
    const text = inside ? step.text : `${step.text} · ${away} 格外`;
    show(this.tip, text !== '');
    if (this.tip.textContent !== text) this.tip.textContent = text;
    const half = this.tip.offsetWidth / 2 + 10;
    const under = step.find ? box.y > H / 2 : false;
    const ty = inside ? (under ? box.y - box.h - 46 : box.y + box.h + 46) : y + (y > H / 2 ? -58 : 32);
    put(this.tip, Math.min(W - half, Math.max(half, x)), Math.min(H - 60, ty), ' translate(-50%, 0)');
    this.shown = { lesson: step.lesson, text, dim: !!dim, inside: !!inside, box };
  }
}
