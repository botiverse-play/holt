// Prints where the survivor's hands, head and hips land (world and screen) in each swim frame, to check the pose numerically.
import * as THREE from 'three';
import { chars } from '../bake/models/chars.js';

const def = chars.find((c) => c.name === 'chars/survivor');
const { root, rig } = def.build();
const v = new THREE.Vector3();
const scr = (p) => {
  const rx = (p.x + p.z) * Math.SQRT1_2, ry = (-p.x + p.z) * Math.SQRT1_2;
  return [Math.round(rx * 10) / 10, Math.round((ry * 0.5 - p.y * 0.866) * 10) / 10];
};
for (const d of [0, 7, 2]) {
  for (let f = 0; f < 4; f++) {
    root.rotation.y = 0;
    def.pose(rig, 'swim', f / 4, f, d);
    root.rotation.y = Math.PI / 2 - d * (Math.PI / 4);
    root.updateMatrixWorld(true);
    const pt = (o) => { o.getWorldPosition(v); return `w(${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)}) s(${scr(v)})`; };
    console.log(`d${d} f${f}  handR ${pt(rig.handR)}  handL ${pt(rig.handL)}  head ${pt(rig.head)}  hips ${pt(rig.hips)}`);
  }
}
