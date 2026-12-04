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
  const { canvas, frames } = packAtlas(all, 'auto');
  const previews = {};
  for (const [group, sprites] of Object.entries(groups)) previews[group] = previewSheet(sprites, { title: group, columns: group === 'chars' ? 8 : 6 }).toDataURL('image/png');
  return {
    atlas: canvas.toDataURL('image/png'),
    json: { scale: VIEW.scale, yaw: VIEW.yaw, pitch: VIEW.pitch, size: [canvas.width, canvas.height], frames },
    previews,
    count: all.length,
  };
}
