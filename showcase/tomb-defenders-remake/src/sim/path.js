// The walk grid, a path, and the original's two pathfinders: PathFinder.c (a straight line, for flyers and for the
// idle wander) and PathFinder.d (A* for walkers). Read off the bytecode; see docs/original-behaviour.md §3 and
// research/krafteers/dump/verify-combat.md ("PathFinder").
//
// The original sorts its open list with an unstable quicksort, so the order of equal candidates cannot be
// reproduced; this uses a heap that keeps insertion order between equals. Paths can differ from the original's
// where several are equally good.

const round = (v) => Math.floor(v + 0.5); // Math.round

/** A grid of `size` x `size` cells, each with its terrain dna and at most one ground and one upper occupant. */
export function makeGrid(size, terrainAt) {
  const cells = new Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const terrain = terrainAt(x, y);
      cells[y * size + x] = { x, y, terrain, dna: terrain, ground: null, upper: null, cost: 0, parent: null, heuristic: 0, depth: 0, visited: 0, openMark: 0, seq: 0 };
    }
  }
  const inside = (x, y) => x >= 0 && y >= 0 && x < size && y < size;
  const node = (x, y) => (inside(x, y) ? cells[y * size + x] : null);
  const grid = {
    size,
    cells,
    inside,
    node,
    /** PathFinder.e: the cell's effective dna — the upper occupant's, else the ground occupant's, else the terrain's. */
    dnaAt: (x, y) => node(x, y)?.dna ?? null,
    /** PathFinder.m: can something with this dna stand on the cell? */
    walkable: (dna, x, y) => {
      const n = node(x, y);
      if (!n) return false;
      if (n.dna.density >= 100) return false;
      return dna.mobility === 0 || n.dna.surface === 0 || (dna.mobility & n.dna.surface) > 0;
    },
    /** Does something with this dna take a cell? A floor (it has a surface) always, anything else by its density. */
    occupies: (dna) => dna.surface > 0 || dna.density > 0,
    /**
     * PathFinder.s: an entity takes a slot on the cell it is on — a floor (`surface` above 0) the lower one,
     * anything else with a `density` the upper one. What walks, and what lies about, takes none. A slot that is
     * taken changes hands only to something denser.
     */
    place(entity) {
      const n = node(round(entity.x), round(entity.y));
      if (!n) return;
      grid.leave(entity);
      if (entity.parent >= 0) return; // in a container: occupies nothing
      const dna = entity.dna;
      if (!grid.occupies(dna)) return;
      const slot = dna.surface > 0 ? 'ground' : 'upper';
      const there = n[slot];
      if (there === null || dna.density > there.dna.density) {
        if (there !== null) grid.leave(there);
        n[slot] = entity;
      }
      entity.node = n;
      n.dna = n.upper ? n.upper.dna : n.ground ? n.ground.dna : n.terrain;
    },
    /** PathFinder.p: an entity leaves the cell it was on. */
    leave(entity) {
      const n = entity.node;
      if (!n) return;
      if (n.upper === entity) n.upper = null;
      if (n.ground === entity) n.ground = null;
      entity.node = null;
      n.dna = n.upper ? n.upper.dna : n.ground ? n.ground.dna : n.terrain;
    },
  };
  return grid;
}

/** Path: steps appended end → … → start, so the last one is where the walker is headed. */
export function makePath() {
  return {
    steps: [],
    clear() {
      this.steps.length = 0;
    },
    /**
     * Path.c: a step is appended. The step before it — the one nearer the goal — gets `left`, its distance to the
     * new step; the last step appended (where the walker starts) has none.
     */
    add(x, y, dna, node) {
      const steps = this.steps;
      if (steps.length > 0) {
        const previous = steps[steps.length - 1];
        previous.left = Math.sqrt((previous.x - x) ** 2 + (previous.y - y) ** 2);
      }
      steps.push({ x, y, dna, node, left: 0 });
    },
    addNode(n) {
      this.add(n.x, n.y, n.dna, n);
    },
    /**
     * Path.b(distance, speed, entity): move `distance * speed` along the path. True while the path still has steps.
     * The velocity written on the entity is this frame's displacement; the facing is the step's unit direction.
     *
     * The steps' `left` counts the path still to walk and drops each step as it is used up, carrying the remainder
     * over; the position, though, is moved the full `distance * speed` from where the walker stands toward the step
     * it is on. Where the path turns the walker is therefore a little behind the count, and it stops a little short
     * of the last node — as the original does.
     */
    advance(distance, speed, entity) {
      if (entity.player) return this.follow(distance * speed, entity);
      if (distance <= 0 || this.steps.length === 0) return false;
      const total = distance * speed;
      let left = total;
      const steps = this.steps;
      let step = steps[steps.length - 1];
      while (steps.length > 0) {
        step = steps[steps.length - 1];
        step.left -= left;
        if (step.left > 0) break;
        left = -step.left;
        steps.pop();
      }
      if (entity.terrainLevel !== step.dna.terrainLevel) {
        entity.terrainLevel = step.dna.terrainLevel;
        entity.height = step.dna.height;
      }
      let dx = step.x - entity.x;
      let dy = step.y - entity.y;
      const length = Math.sqrt(dx * dx + dy * dy);
      if (length > 1e-4) {
        dx /= length;
        dy /= length;
        entity.facingX = dx;
        entity.facingY = dy;
        entity.vx = dx * total;
        entity.vy = dy * total;
        entity.x += entity.vx;
        entity.y += entity.vy;
        return true;
      }
      entity.vx = 0;
      entity.vy = 0;
      return false;
    },
    /**
     * The player's own walk (the remake's): straight from node to node, whatever it set out from. The count above
     * takes it that the walker starts on the middle of its cell; one that does not comes to a node before the count
     * is through with it, and then steps back and forth over it, a frame each way, until it is.
     */
    follow(distance, entity) {
      const { steps } = this;
      // the last step is the cell the search began in, which is where the walker is
      if (steps.length > 1 && steps[steps.length - 1].left === 0) steps.pop();
      let rest = distance;
      const x0 = entity.x;
      const y0 = entity.y;
      while (steps.length > 0 && rest > 0) {
        const step = steps[steps.length - 1];
        const dx = step.x - entity.x;
        const dy = step.y - entity.y;
        const length = Math.hypot(dx, dy);
        entity.terrainLevel = step.dna.terrainLevel;
        entity.height = step.dna.height;
        if (length > 1e-4) {
          entity.facingX = dx / length;
          entity.facingY = dy / length;
        }
        if (length > rest) {
          entity.x += entity.facingX * rest;
          entity.y += entity.facingY * rest;
          break;
        }
        entity.x = step.x;
        entity.y = step.y;
        rest -= length;
        steps.pop();
      }
      entity.vx = entity.x - x0;
      entity.vy = entity.y - y0;
      return entity.vx !== 0 || entity.vy !== 0;
    },
  };
}

/** A binary heap that keeps insertion order between equal keys. */
function makeOpen() {
  const heap = [];
  const less = (a, b) => a.key < b.key || (a.key === b.key && a.seq < b.seq);
  const up = (i) => {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!less(heap[i], heap[p])) break;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  };
  const down = (i) => {
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < heap.length && less(heap[l], heap[m])) m = l;
      if (r < heap.length && less(heap[r], heap[m])) m = r;
      if (m === i) break;
      [heap[i], heap[m]] = [heap[m], heap[i]];
      i = m;
    }
  };
  return {
    get size() {
      return heap.length;
    },
    push(entry) {
      heap.push(entry);
      up(heap.length - 1);
    },
    peek() {
      return heap[0];
    },
    /** Remove the first entry equal to `entry` (identity). */
    remove(entry) {
      const i = heap.indexOf(entry);
      if (i < 0) return;
      const last = heap.pop();
      if (i < heap.length) {
        heap[i] = last;
        up(i);
        down(i);
      }
    },
  };
}

export function makePathFinder(grid) {
  let searchId = 0;
  let seq = 0;
  const stepCost = (x, y, smart) => {
    if (!smart) return 0;
    const density = grid.dnaAt(x, y).density;
    return Math.max(density * 0.2 + 1, 1);
  };
  const heuristic = (x, y, gx, gy, smart) => {
    const dx = gx - x;
    const dy = gy - y;
    return smart ? Math.sqrt(dx * dx + dy * dy) : dx * dx + dy * dy;
  };
  const pathOf = (attacker) => attacker.path ?? (attacker.path = makePath());

  return {
    /**
     * PathFinder.c: a straight line. False when either cell is outside the map.
     */
    direct(attacker, x0, y0, x1, y1) {
      if (!grid.inside(x0, y0) || !grid.inside(x1, y1)) return false;
      const path = pathOf(attacker);
      path.clear();
      path.addNode(grid.node(x1, y1));
      path.addNode(grid.node(x0, y0));
      return true;
    },

    /**
     * PathFinder.d: A* over the 8 neighbours. Returns true when the goal was reached, false when the path ends at
     * the node that got furthest (or when there is no path at all — `attacker.path` may then be left empty).
     *
     * `range` bounds the search twice: no node deeper than `range` is expanded, and at most `2 * range` nodes are
     * taken off the open list.
     */
    walk(attacker, x0, y0, x1, y1, range, smart) {
      if (x0 === x1 && y0 === y1) return false;
      const size = grid.size;
      const sx = Math.min(Math.max(x0, 0), size - 1);
      const sy = Math.min(Math.max(y0, 0), size - 1);
      const mover = attacker.dna;
      let gx = x1;
      let gy = y1;
      if (!grid.walkable(mover, x1, y1)) {
        // the goal is blocked: the nearest walkable cell around it, by distance to the start and then step cost
        let best = Infinity;
        gx = -1;
        gy = -1;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x1 + dx;
            const ny = y1 + dy;
            if (!grid.walkable(mover, nx, ny)) continue;
            const cost = stepCost(nx, ny, smart) * 1000;
            const score = (sx - nx) ** 2 + (sy - ny) ** 2 + cost * cost;
            if (score < best) {
              best = score;
              gx = nx;
              gy = ny;
            }
          }
        }
        if (gx < 0) return false;
      }
      const start = grid.node(sx, sy);
      const goal = grid.node(gx, gy);
      searchId++;
      start.cost = 0;
      start.depth = 0;
      goal.parent = null;

      const open = makeOpen();
      const entryOf = new Map();
      const keyOf = (n) => (smart ? n.heuristic + n.cost : n.heuristic + 0.1 * n.cost);
      const push = (n) => {
        const entry = { node: n, key: keyOf(n), seq: seq++ };
        entryOf.set(n, entry);
        n.openMark = searchId;
        open.push(entry);
      };
      const remove = (n) => {
        const entry = entryOf.get(n);
        if (!entry) return;
        entryOf.delete(n);
        n.openMark = searchId - 1;
        open.remove(entry);
      };
      push(start);

      let deepest = 0;
      let pops = 0;
      let furthest = null;
      let furthestValue = 0;
      let found = false;
      while (deepest < range && open.size > 0) {
        const cur = open.peek().node;
        if (cur === goal) {
          found = true;
          break;
        }
        if (cur !== start) {
          const fromStart = (sx - cur.x) ** 2 + (sy - cur.y) ** 2;
          const toGoal = 1.2 * ((gx - cur.x) ** 2 + (gy - cur.y) ** 2);
          if (furthest === null || toGoal > furthestValue) {
            furthestValue = fromStart - toGoal;
            furthest = cur;
          }
        }
        pops++;
        if (pops > 2 * range) break;
        remove(cur);
        cur.visited = searchId;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cur.x + dx;
            const ny = cur.y + dy;
            if (!grid.walkable(mover, nx, ny)) continue;
            const nb = grid.node(nx, ny);
            let cost = cur.cost + stepCost(nx, ny, smart);
            if (cost < nb.cost) {
              // a cheaper way in: reopen, with a penalty of 1
              remove(nb);
              if (nb.visited === searchId) nb.visited = searchId - 1;
              cost += 1;
            } else if (nb.openMark === searchId) {
              // reached again at no better cost while still open: close it
              remove(nb);
              nb.visited = searchId;
            }
            if (nb.openMark !== searchId && nb.visited !== searchId) {
              nb.cost = cost;
              nb.heuristic = heuristic(nx, ny, gx, gy, smart);
              nb.depth = cur.depth + 1;
              nb.parent = cur;
              if (nb.depth > deepest) deepest = nb.depth;
              push(nb);
            }
          }
        }
      }

      let end = found ? goal : furthest;
      if (end === null) return false;
      const path = pathOf(attacker);
      path.clear();
      while (end !== start) {
        path.addNode(end);
        end = end.parent;
      }
      path.addNode(start);
      return found;
    },
  };
}
