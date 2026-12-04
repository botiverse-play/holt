// Lists every mesh of the survivor that pokes above the waterline (y > 0) in a swim frame, with its highest point.
import * as THREE from 'three';
import { chars } from '../bake/models/chars.js';

const def = chars.find((c) => c.name === 'chars/survivor');
const { root, rig } = def.build();
const v = new THREE.Vector3();
const box = new THREE.Box3();
for (const f of [0, 1]) {
  root.rotation.y = 0;
  def.pose(rig, 'swim', f / 4, f, 0);
  root.updateMatrixWorld(true);
  const rows = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    box.setFromObject(o);
    if (box.max.y > 0.05) {
      let path = [];
      for (let p = o; p && p !== root; p = p.parent) path.push(p === rig.footL ? 'footL' : p === rig.footR ? 'footR' : p === rig.shinL ? 'shinL' : p === rig.shinR ? 'shinR' : p === rig.legL ? 'legL' : p === rig.legR ? 'legR' : p === rig.hips ? 'hips' : p === rig.torso ? 'torso' : p === rig.head ? 'head' : p === rig.armL ? 'armL' : p === rig.armR ? 'armR' : p === rig.foreL ? 'foreL' : p === rig.foreR ? 'foreR' : p === rig.handL ? 'handL' : p === rig.handR ? 'handR' : '?');
      o.getWorldPosition(v);
      rows.push(`${path.reverse().join('>')} maxY=${box.max.y.toFixed(1)} at(${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)}) color=#${o.material.color.getHexString()}`);
    }
  });
  console.log(`--- f${f}: ${rows.length} meshes above the waterline`);
  for (const r of rows.filter((r) => /foot|shin|leg|hips/.test(r))) console.log('  ' + r);
}
