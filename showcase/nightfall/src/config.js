// Shared constants for 孤岛守夜 v4 (the Krafteers-style isometric rebuild).
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FONT = 'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif';
export const ITEM_HOVER = 5; // how high a thing on the ground hovers: the renderer and the click test share it
export const ITEM_PAD = 8; // how far round its picture a click still takes a thing from the ground
export const PAD_DEAD = 0.22; // stick travel that counts as nothing
export const PAD_ARM = 0.6; // seconds a dialog that ended the action (a fall, a won level) ignores A, which was the attack button
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Noto Sans SC", monospace';

export const TILE = 40; // world px per ground tile
export const GRID = 96; // tiles per side
export const WORLD = TILE * GRID; // 3840 world px

/** The fixed 2:1 isometric view. The sprite baker uses the same yaw and pitch (tools/bake/core.js). */
export const ISO = { yaw: Math.PI / 4, pitch: Math.PI / 6, zoom: 1.25 };

/** Characters are drawn this much larger than baked, so they read as chunky as the reference game's. */
export const CHAR_SCALE = 1.5;

/** A finger held on a pack slot this long drops the stack (ms). */
export const HOLD_MS = 550;

/** How long the ring that marks where an order was given stays on the ground (seconds). */
export const CLICK_MARK = 0.55;

/** A swing covers this wide an arc in front of the survivor (radians). */
export const MELEE_ARC = 2.0;
