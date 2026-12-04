// Prints, for the survivor's held tool, the screen-space direction of the shaft (+Y) and the blade (+X) per facing.
// Usage: node out/dbg/tool-axes.mjs [clip] [frame]
import * as THREE from 'three';
import { chars } from '../bake/models/chars.js';

const clip = process.argv[2] ?? 'work';
const frame = Number(process.argv[3] ?? 3);
const def = chars.find((c) => c.name === 'chars/survivor');
const { root, rig } = def.build();
const held = def.held.map((h) => ({ ...h, model: h.build(), pivot: new THREE.Group() }));
for (const h of held) rig.handR.add(h.pivot);
const YAW = Math.PI / 4, PITCH = Math.PI / 6;
const scr = (v) => [v.x * Math.cos(YAW) + v.z * Math.sin(YAW), (-v.x * Math.sin(YAW) + v.z * Math.cos(YAW)) * Math.sin(PITCH) - v.y * Math.cos(PITCH)];
const q = new THREE.Quaternion();
const names = ['d0 右上', 'd1 右', 'd2 右下', 'd3 镜头', 'd4 左下', 'd5 左', 'd6 左上', 'd7 背对'];
for (let d = 0; d < 8; d++) {
  root.rotation.y = 0;
  def.pose(rig, clip, 0, frame, d);
  root.rotation.y = Math.PI / 2 - d * (Math.PI / 4);
  root.updateMatrixWorld(true);
  const h = held[0];
  h.pivot.add(h.model);
  def.grip(rig, h.pivot, clip, frame, h.kind, d);
  root.updateMatrixWorld(true);
  h.pivot.getWorldQuaternion(q);
  const shaft = scr(new THREE.Vector3(0, 1, 0).applyQuaternion(q));
  const blade = scr(new THREE.Vector3(1, 0, 0).applyQuaternion(q));
  const hand = rig.handR.getWorldPosition(new THREE.Vector3());
  const fwd = scr(new THREE.Vector3(0, 0, 1).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())));
  const ang = (v) => (Math.atan2(v[1], v[0]) * 180 / Math.PI).toFixed(0).padStart(5);
  console.log(`${names[d]}  facing ${ang(fwd)}°  shaft ${ang(shaft)}° len ${Math.hypot(...shaft).toFixed(2)}  blade ${ang(blade)}° len ${Math.hypot(...blade).toFixed(2)}  hand screen (${scr(hand).map((n) => n.toFixed(1)).join(', ')})`);
  h.pivot.remove(h.model);
}
