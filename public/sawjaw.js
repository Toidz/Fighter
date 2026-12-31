// Hàm cưa khổng lồ của Ác Quỷ Cưa Máy (chiêu E lúc Chainsaw Man thức tỉnh): hàm trên có hốc mắt đỏ, gai sọ, hai thanh cưa chạy dọc hai mép; hàm dưới; nanh dài.
// sawJaws() → { group, up, lo, run(k) }: bản lề ở gốc, mũi hàm hướng +z, dài khoảng 4 đơn vị. up.rotation.x < 0 và lo.rotation.x > 0 là há miệng; run(k): xích cưa chạy.
import * as THREE from 'three';
import { emit, mat4 } from './sculpt.js';

const BK = '#1b1b21', MU = '#3c3d47', ST = '#cfd4dc', TE = '#efe9da', RD = '#a01420', OR = '#ff6a1a';
// khối đùn từ mặt nghiêng: pts là [z, y], dày w theo x
const side = (pts, w, bev = 0.06) => {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => s[i ? 'lineTo' : 'moveTo'](z, y));
  const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2 }); e.translate(0, 0, -w / 2); e.rotateY(-Math.PI / 2); return e;
};
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
// thanh cưa chạy dọc mép hàm ở x, từ z0 tới z1, cao y; răng xích ở mép ngoài (hai nửa so le để thay phiên hiện → xích chạy)
const Z0 = 0.75, Z1 = 4.35, N = 22;
const teeth = (k, col, y, dir, half) => { for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const z = Z0 + (i + half * 0.5) * (Z1 - Z0) / N; k.add(col, cone(0.075, 0.2, 4), mat4(s * 1.02, y + dir * 0.2, z, dir > 0 ? 0.5 : Math.PI - 0.5, 0, 0)); } };
const bars = (k, y) => { for (const s of [-1, 1]) { k.add(ST, new THREE.BoxGeometry(0.07, 0.3, Z1 - Z0), mat4(s * 1.02, y, (Z0 + Z1) / 2)); k.add(ST, new THREE.CylinderGeometry(0.15, 0.15, 0.07, 14), mat4(s * 1.02, y, Z1, 0, 0, Math.PI / 2)); k.add(OR, new THREE.BoxGeometry(0.16, 0.5, 0.5), mat4(s * 1.0, y, Z0 - 0.1)); } };
const fangs = (k, y, dir) => { // nanh dọc hai mép và hàng răng cửa
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const h = i === 6 ? 1.0 : 0.5 + (i % 2) * 0.22; k.add(TE, cone(0.13, h, 6), mat4(s * (0.84 - i * 0.03), y + dir * h * 0.42, 1.0 + i * 0.42, dir > 0 ? 0 : Math.PI, 0, 0)); }
  for (const x of [-0.42, -0.14, 0.14, 0.42]) k.add(TE, cone(0.12, 0.6, 6), mat4(x, y + dir * 0.24, 4.12, dir > 0 ? 0 : Math.PI, 0, 0));
};
export function sawJaws() {
  const group = new THREE.Group(), up = new THREE.Group(), lo = new THREE.Group(), ch = []; group.add(up, lo);
  emit(up, 'sjUp', (k) => {
    k.add(BK, side([[-0.9, 0.1], [-1.0, 1.0], [-0.4, 1.75], [0.7, 1.8], [2.0, 1.25], [3.5, 0.8], [4.35, 0.35], [4.4, 0.05], [2.4, 0.22], [0.5, 0.1]], 1.6));
    k.add(MU, side([[-0.2, 1.8], [0.8, 1.88], [2.1, 1.36], [3.7, 0.86], [3.6, 0.7], [1.9, 1.05], [0.4, 1.5]], 0.7, 0.04)); // sống mũi
    k.add(RD, side([[0.3, 0.12], [4.0, 0.08], [4.0, 0.0], [0.3, -0.02]], 1.35, 0)); // vòm miệng
    bars(k, 0.3); fangs(k, 0.06, -1);
    for (const [x, y, z, l, rx, rz] of [[0, 2.35, 0.3, 1.5, -0.35, 0], [0.42, 2.2, 0.0, 1.2, -0.6, -0.3], [-0.42, 2.2, 0.0, 1.2, -0.6, 0.3], [0, 2.1, -0.6, 1.2, -0.95, 0], [0.55, 1.7, -0.8, 1.0, -1.2, -0.5], [-0.55, 1.7, -0.8, 1.0, -1.2, 0.5]]) k.add(MU, cone(0.17, l, 6), mat4(x, y, z, rx, 0, rz));
  }, 0.045);
  emit(lo, 'sjLo', (k) => {
    k.add(BK, side([[-0.9, 0.1], [0.5, -0.06], [2.4, -0.14], [4.2, -0.02], [4.15, -0.4], [2.6, -0.78], [0.8, -1.0], [-0.7, -0.75]], 1.5));
    k.add(RD, side([[0.3, 0.02], [3.9, 0.0], [3.9, -0.08], [0.3, -0.1]], 1.25, 0));
    k.add(MU, side([[0.2, -0.95], [2.5, -0.8], [3.6, -0.5], [2.5, -0.62], [0.4, -0.7]], 1.7, 0.03));
    bars(k, -0.28); fangs(k, -0.04, 1);
  }, 0.045);
  for (const [par, y, dir, id] of [[up, 0.3, -1, 'u'], [lo, -0.28, 1, 'l']]) for (const h of [0, 1]) { const g = new THREE.Group(); emit(g, 'sjCh' + id + h, (k) => teeth(k, '#2a2a32', y, dir, h), 0); par.add(g); ch.push([g, h]); }
  const eye = new THREE.MeshBasicMaterial({ color: '#ff2a1a' }); // mắt đỏ rực hai bên sọ
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.75), eye); e.position.set(s * 0.88, 1.12, 0.95); e.rotation.x = 0.42; up.add(e); }
  return { group, up, lo, run: (k) => { for (const [g, h] of ch) g.visible = (k & 1) === h; } };
}
