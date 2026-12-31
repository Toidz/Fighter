// Công cụ dựng khối dùng chung cho các mô hình lớn (attacktitan.js, rika.js, gunfiend.js, thanos.js)
import * as THREE from 'three';
import { M, geo, outlineMat } from './gfx.js';

// gộp nhiều hình thành một; off > 0: nở theo pháp tuyến (lớp viền đen)
export function merge(list, off = 0) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  let v = 0, i = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let j = 0; j < p.count; j++) {
      const a = (v + j) * 3, b = (v + j) * 2;
      nor[a] = n.getX(j); nor[a + 1] = n.getY(j); nor[a + 2] = n.getZ(j);
      pos[a] = p.getX(j) + nor[a] * off; pos[a + 1] = p.getY(j) + nor[a + 1] * off; pos[a + 2] = p.getZ(j) + nor[a + 2] * off;
      if (u) { uv[b] = u.getX(j); uv[b + 1] = u.getY(j); }
    }
    if (g.index) for (let j = 0; j < g.index.count; j++) idx[i++] = v + g.index.getX(j); else for (let j = 0; j < p.count; j++) idx[i++] = v + j;
    v += p.count;
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); r.setIndex(new THREE.BufferAttribute(idx, 1));
  return r;
}
// ống thuôn theo đường cong: rf(t) là bán kính tại t (0..1)
export function taper(pts, rf, seg = 14, rad = 8) {
  const cv = new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a))), fr = cv.computeFrenetFrames(seg, false), pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = cv.getPointAt(t), r = rf(t);
    for (let j = 0; j <= rad; j++) {
      const a = (j / rad) * Math.PI * 2, n = new THREE.Vector3().addScaledVector(fr.normals[i], Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(j / rad, t);
      if (i < seg && j < rad) { const k = i * (rad + 1) + j; idx.push(k, k + 1, k + rad + 1, k + 1, k + rad + 2, k + rad + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
// gom hình theo màu (hoặc theo tên vật liệu) để vẽ mỗi khớp bằng vài lệnh
export class Kit {
  constructor() { this.b = new Map(); }
  add(col, g, m) { if (m) { g = g.clone(); g.applyMatrix4(m); } if (!this.b.has(col)) this.b.set(col, []); this.b.get(col).push(g); return this; }
}
// dựng một lần cho mỗi khớp rồi dùng lại hình; viền đen nở theo pháp tuyến ot (0: không viền); mats: tên → vật liệu riêng, không có thì hiểu tên là màu; K: lớp gom hình
const cache = {};
export function emit(par, key, build, ot = 0.004, mats, K = Kit) {
  if (!cache[key]) { const k = new K(); build(k); cache[key] = [...k.b].map(([c, l]) => [c, geo('em' + key + c, () => merge(l)), ot ? geo('eo' + key + c, () => merge(l, ot)) : null]); }
  for (const [c, g, o] of cache[key]) {
    let m; if (mats && mats[c]) { m = new THREE.Mesh(g, mats[c]); m.castShadow = true; } else m = M(g, c);
    if (o) { const e = new THREE.Mesh(o, outlineMat); e.userData.outline = true; m.add(e); } par.add(m);
  }
}
