// Browser entry of the baker: bundled by run.mjs, injected into headless Chromium, exposes window.__bake.
import { bakeGroups } from './bake.js';
import { GROUPS } from './models/index.js';

window.__bake = (o) => bakeGroups(GROUPS, o);
