// The map in the corner (MiniMap.java Ly6/y;, MiniMapTexture.java Ly6/z;): shown while the player carries a Map.
//
// The original's is a square window on the whole land, one pixel a cell in the colour of its terrain, drawn at twice
// the window's size, turned the way the camera looks and moved with the player (off it only in the corners of the land); the icons of
// what is always in the game (the sheet's `visibility` "always": the players, the krafteers, the portals, the
// monolith, the enemies) are on it, upright.

/** The record whose possession shows the map (MiniMap.y 0x0023: 110). */
export const MAP_ITEM = 'map';
/** The window is this many pixels wide, and the land is drawn this many times as large (T1). */
export const MAP_SIZE = 140;
const ZOOM = 2;
/** Where the middle of the land is in the window, down from its top, with the player in the middle of the land. */
const MIDDLE = 2 - Math.SQRT2; // the turned square's middle is √2 windows up from a corner one window under the window's edge
const MARK = 14; // the width of an icon (the original's are 10, of pictures without a margin)
const MARKS = 64; // F0

/** Does this player carry the map? */
export const hasMap = (p) => Boolean(p?.container?.all().some((item) => item.dna?.id === MAP_ITEM));

/** What is marked on it (GameScene.N 0x00ad). */
export const marksOf = (sim) => sim.entities.filter((e) => e.valid() && e.dna.always && e.parent < 0 && !e.inContainer).slice(0, MARKS);

const turned = (x, y, size) => {
  const [u, v] = [x / size - 0.5, y / size - 0.5];
  return [(u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2]; // right and down, as the camera sees them
};

/** Where the place (x, y) of a land `size` cells wide is in the window, in its pixels, when the player is at (px, py). */
export function mapAt(x, y, px, py, size) {
  const me = turned(px, py, size);
  const it = turned(x, y, size);
  // 0x0065–0x0082: the land moves against the player by the part of it that the window does not show
  return [0, 1].map((k) => MAP_SIZE * ((k ? MIDDLE : 0.5) - me[k] * (ZOOM - 1) + it[k] * ZOOM));
}

export class MiniMap {
  constructor(world, iconOf = () => null) {
    this.world = world;
    this.iconOf = iconOf;
    this.land = null;
  }

  /** The land, one pixel a cell (MiniMapTexture.a). Made when a map is first carried. */
  draw() {
    const { size, terrainAt } = this.world;
    const land = document.createElement('canvas');
    land.width = size;
    land.height = size;
    const ctx = land.getContext('2d');
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) image.data.set([...terrainAt(x, y).rgb, 255], (y * size + x) * 4);
    ctx.putImageData(image, 0, 0);
    return land;
  }

  paint(canvas, sim, player) {
    this.land ??= this.draw();
    const { size } = this.world;
    const ctx = canvas.getContext('2d');
    const k = canvas.width / MAP_SIZE;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = '#142b4d';
    ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    const at = (x, y) => mapAt(x, y, player.x, player.y, size);
    const [ox, oy] = at(0, 0);
    const [ax, ay] = at(size, 0);
    const [bx, by] = at(0, size);
    ctx.save();
    ctx.transform((ax - ox) / size, (ay - oy) / size, (bx - ox) / size, (by - oy) / size, ox, oy);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.land, 0, 0);
    ctx.restore();
    for (const e of marksOf(sim)) {
      const [x, y] = at(e.x + 0.5, e.y + 0.5);
      const icon = this.iconOf(e.dna);
      if (icon) ctx.drawImage(icon, x - MARK / 2, y - MARK / 2, MARK, MARK);
      if (e === player || !icon) {
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, MARK / 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}
