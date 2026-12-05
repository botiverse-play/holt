// The bake itself: every definition of every group is rendered to a sprite, packed into one atlas, and laid out on
// review sheets. Used by page.js (all groups) and by run.mjs (only the groups named with --only).
import { VIEW, bakeDef, createStage, packAtlas, previewSheet } from './core.js';

export async function bakeGroups(GROUPS, { only = null, heldOnly = null, clip = null } = {}) {
  const stage = createStage();
  const groups = {};
  const all = [];
  for (const [group, defs] of Object.entries(GROUPS)) {
    const sprites = [];
    for (const def of defs) {
      if (only && !only.some((o) => def.name === o || def.name.startsWith(`${o}/`) || def.name.startsWith(`${o}:`))) continue;
      for (const s of bakeDef(stage, def, { heldOnly })) {
        if (clip && s.meta.clip !== clip) continue;
        sprites.push(s);
        all.push(s);
      }
    }
    if (sprites.length) groups[group] = sprites;
  }
  // Sprites marked `page: 1` go on a second atlas page (each page stays within one 4096 px texture); everything else
  // keeps the layout it has always had on the first.
  const lists = [all.filter((s) => !s.meta.page), all.filter((s) => s.meta.page)];
  const packed = lists.filter((list) => list.length > 0).map((list) => packAtlas(list, 'auto'));
  const frames = Object.assign({}, ...packed.map((p) => p.frames));
  const previews = {};
  for (const [group, sprites] of Object.entries(groups)) previews[group] = previewSheet(sprites, { title: group, columns: group === 'chars' ? 8 : 6 }).toDataURL('image/png');
  return {
    // Lossless WebP (quality 1 is the lossless mode of the canvas encoder). The page embeds the atlas as a data URL,
    // and this comes out about a third smaller than the canvas PNG, which keeps the single-file page small.
    atlas: packed.map((p) => p.canvas.toDataURL('image/webp', 1)),
    json: { scale: VIEW.scale, yaw: VIEW.yaw, pitch: VIEW.pitch, size: [packed[0].canvas.width, packed[0].canvas.height], sizes: packed.map((p) => [p.canvas.width, p.canvas.height]), frames },
    previews,
    count: all.length,
  };
}
