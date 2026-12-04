// Every model group the baker knows. Each file exports an array of definitions; add a group by importing it here.
import { sample } from './sample.js';
import { env } from './env.js';
import { struct } from './struct.js';
import { items } from './items.js';
import { tools } from './tools.js';
import { chars } from './chars.js';
import { animals } from './animals.js';

export const GROUPS = { sample, env, struct, items, tools, chars, animals };
