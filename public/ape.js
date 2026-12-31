// Mô hình Khỉ Đột Khổng Lồ của Goku SSJ4 (chiêu Z, theo ảnh mẫu): lông vàng kim, bờm vàng sáng dựng ngược phủ xuống lưng, mặt – ngực – bụng – tay chân trần màu da,
// miệng gầm nanh trắng, mắt đỏ rực, tai nhọn, đai xanh chàm buộc nút, quấn vải xanh ở ống chân, đuôi vàng dài.
// fighter.apeJaw: hàm dưới (heroes.js mở miệng khi gầm / phun chưởng) · fighter.apeMouth: điểm miệng · fighter.sways: đuôi đung đưa
import * as THREE from 'three';
import { M, G, geo, put } from './gfx.js';
import { merge, taper } from './sculpt.js';

const FU = '#eabb22', FU2 = '#c49016', FU3 = '#fbd44a', MN = '#ffd638', MN2 = '#f2b824', BR = '#7a4a0c', SK = '#e2a878', SK2 = '#c4865a', NV = '#33466f', NV2 = '#22304e', CL = '#2a1c22', TE = '#fbf4e6';
const V = (a) => new THREE.Vector3(...a);
const JAW = 0.42; // độ mở hàm lúc bình thường
// nhiều lọn lông / bờm gộp thành một hình: list = [gốc, hướng, dài, bán kính, độ cong xuống]
function tufts(key, list) {
  return geo('ape' + key, () => merge(list().map(([p, d, len, r, bend = 0.12]) => {
    const n = V(d).normalize(), at = (t) => [p[0] + n.x * len * t, p[1] + n.y * len * t - bend * len * t * t, p[2] + n.z * len * t];
    return taper([at(-0.08), at(0.3), at(0.65), at(1)], (t) => r * (t < 0.25 ? 0.75 + t : 1 - Math.pow((t - 0.25) / 0.75, 1.25)) + 0.002, 7, 6);
  })));
}
const both = (fn) => [-1, 1].flatMap(fn);

function apeHead(k) {
  const F = k.fighter, hd = put(k.hh, new THREE.Group(), 0, -0.05, 0.07); hd.scale.setScalar(1.08);
  const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = { outline: true, ot: 1.05 }) => put(par, M(g, c, o), x, y, z, rx, ry, rz), flat = { outline: false, cast: false };
  P(hd, G.sph(0.285, 22, 16), FU, 0, 0.02, -0.03).scale.set(0.98, 1.02, 1);
  P(hd, G.sph(0.235, 22, 16), SK, 0, -0.01, 0.085).scale.set(0.98, 0.98, 0.88);                                   // mặt trần
  for (const s of [-1, 1]) {
    P(hd, G.sph(0.09, 14, 10), SK, s * 0.098, 0.085, 0.245, 0.2, 0, s * 0.4).scale.set(1.25, 0.4, 0.66);        // gờ mày quạu
    P(hd, geo('apeBrow' + s, () => taper([[s * 0.028, 0.062, 0.318], [s * 0.1, 0.1, 0.31], [s * 0.19, 0.15, 0.245]], (t) => 0.016 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82)) + 0.002, 8, 6)), BR, 0, 0, 0, 0, 0, 0, flat);
    P(hd, G.sph(0.058, 14, 10), '#3a0a12', s * 0.1, 0.035, 0.262, 0, s * 0.35, s * 0.3, flat).scale.set(1.25, 0.72, 0.5);
    put(hd, new THREE.Mesh(G.sph(0.045, 12, 9), new THREE.MeshBasicMaterial({ color: '#ff2414' })), s * 0.1, 0.03, 0.276, 0, s * 0.35, s * 0.34).scale.set(1.3, 0.5, 0.5); // mắt đỏ rực
    put(hd, new THREE.Mesh(G.sph(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffc8b0' })), s * 0.092, 0.034, 0.298);
    P(hd, G.sph(0.085, 14, 10), SK, s * 0.155, -0.045, 0.2).scale.set(0.9, 0.75, 0.8);                             // gò má
    P(hd, G.cone(0.08, 0.27, 8), SK2, s * 0.32, 0.12, 0.0, -0.1, s * 0.4, -s * 0.62).scale.z = 0.5;            // tai nhọn
    P(hd, G.cone(0.05, 0.19, 8), '#b8684c', s * 0.322, 0.112, 0.036, -0.1, s * 0.4, -s * 0.62, flat).scale.z = 0.4;
    P(hd, G.sph(0.014, 8, 6), '#4a2418', s * 0.028, -0.028, 0.379, 0, 0, s * 0.5, flat).scale.set(1.2, 0.7, 0.6); // lỗ mũi
  }
  P(hd, G.sph(0.165, 20, 14), SK, 0, -0.075, 0.235).scale.set(1.0, 0.56, 0.95);                                    // mõm trên
  P(hd, G.sph(0.05, 12, 9), SK, 0, -0.018, 0.352, 0, 0, 0, { outline: true, ot: 1.03 }).scale.set(1.15, 0.5, 0.62);                                      // mũi
  P(hd, G.sph(0.15, 16, 12), '#5a0a14', 0, -0.165, 0.2, 0, 0, 0, flat).scale.set(1.05, 0.85, 0.95);                // khoang miệng
  // răng hàm trên
  const tooth = (par, x, y, z, l, r, dn) => P(par, G.cone(r, l, 6), TE, x, y, z, dn ? Math.PI : 0, 0, 0, { outline: false });
  for (let i = -3; i <= 3; i++) if (Math.abs(i) !== 2) tooth(hd, i * 0.033, -0.14, 0.375 - i * i * 0.0085, 0.05, 0.02, 1);
  for (const s of [-1, 1]) { tooth(hd, s * 0.082, -0.165, 0.352, 0.13, 0.027, 1); tooth(hd, s * 0.13, -0.145, 0.28, 0.06, 0.02, 1); }
  // hàm dưới
  const jaw = F.apeJaw = put(hd, new THREE.Group(), 0, -0.13, 0.06, JAW, 0, 0);
  P(jaw, G.sph(0.155, 20, 14), SK, 0, -0.055, 0.17).scale.set(1.05, 0.44, 1.02);
  P(jaw, G.sph(0.13, 14, 10), FU, 0, -0.085, 0.075).scale.set(1.35, 0.55, 1.05);                                  // râu quai nón
  P(jaw, G.sph(0.11, 14, 10), '#6e0e1a', 0, -0.018, 0.17, 0, 0, 0, flat).scale.set(1.05, 0.4, 1.15);
  P(jaw, G.sph(0.075, 12, 9), '#e0606a', 0, 0.006, 0.175, 0.1, 0, 0, flat).scale.set(0.9, 0.36, 1.5);              // lưỡi
  for (let i = -2; i <= 2; i++) tooth(jaw, i * 0.032, 0.022, 0.305 - i * i * 0.008, 0.045, 0.018);
  for (const s of [-1, 1]) { tooth(jaw, s * 0.094, 0.04, 0.275, 0.105, 0.024); tooth(jaw, s * 0.125, 0.02, 0.2, 0.055, 0.018); }
  F.apeMouth = put(hd, new THREE.Object3D(), 0, -0.17, 0.42);
  // lông viền mặt
  P(hd, tufts('Ruff', () => both((s) => [0, 1, 2, 3, 4].map((i) => { const a = 0.35 + i * 0.42; return [[s * Math.sin(a) * 0.24, 0.05 - Math.cos(a) * -0.2 - 0.02 * i, 0.1], [s * Math.sin(a) * 1.2, Math.cos(a) * 0.9 - 0.2, -0.25], 0.17, 0.05]; }))), FU, 0, 0, 0);
  // bờm: chùm lớn dựng ngược toả ra sau, hai lọn mai
  P(hd, tufts('Mane1', () => [[0, 0.22, 0.12, 0, 1, 0.05, 0.5, 0.085], ...both((s) => [
    [s * 0.09, 0.22, 0.11, s * 0.28, 1, 0.0, 0.42, 0.08], [s * 0.17, 0.17, 0.07, s * 0.55, 1, -0.12, 0.38, 0.08], [s * 0.06, 0.24, -0.03, s * 0.12, 1, -0.35, 0.58, 0.1],
    [s * 0.16, 0.18, -0.06, s * 0.55, 0.9, -0.5, 0.5, 0.095], [s * 0.22, 0.08, -0.08, s * 0.95, 0.45, -0.5, 0.36, 0.08], [s * 0.24, -0.04, -0.06, s * 1, -0.1, -0.4, 0.3, 0.075]])].map(([x, y, z, a, b, c, l, r]) => [[x, y, z], [a, b, c], l, r, 0.05])), MN, 0, 0, 0);
  P(hd, tufts('Mane2', () => [[0, 0.2, -0.14, 0, 0.75, -0.9, 0.62, 0.12], [0, 0.05, -0.22, 0, 0.1, -1, 0.6, 0.13], ...both((s) => [
    [s * 0.13, 0.12, -0.18, s * 0.5, 0.4, -0.9, 0.6, 0.115], [s * 0.2, 0.0, -0.12, s * 0.9, -0.1, -0.7, 0.5, 0.1], [s * 0.1, -0.05, -0.22, s * 0.35, -0.4, -0.9, 0.62, 0.12], [s * 0.2, -0.12, -0.1, s * 0.7, -0.7, -0.5, 0.45, 0.09]])].map(([x, y, z, a, b, c, l, r]) => [[x, y, z], [a, b, c], l, r, 0.18])), MN2, 0, 0, 0);
}

export function dressApe(k) {
  const tp = k.tp, body = k.body, F = k.fighter;
  const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = { outline: true, ot: 1.035 }) => put(par, M(g, c, o), x, y, z, rx, ry, rz), flat = { outline: false, cast: false };
  const S = (par, r, c, x, y, z, sx, sy, sz, o) => { const q = P(par, G.sph(r, 18, 12), c, x, y, z, 0, 0, 0, o); q.scale.set(sx, sy, sz); return q; };
  F.noShield = true; F.hideW = true; F.apeJaw0 = JAW;
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) { a.sh.position.set(s * 0.44, 0.56, 0); a.el.position.y = -0.4; a.hand.position.y = -0.39; }
  for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) lg.hip.position.x = s * 0.2;
  // ---- thân: khối lông vàng hình chữ V, ngực và bụng trần
  P(tp, G.cyl(0.38, 0.24, 0.56, 22), FU, 0, 0.3, -0.02).scale.z = 0.68;
  S(tp, 0.23, FU, 0, 0.58, -0.05, 1.7, 0.62, 1.05);
  for (const s of [-1, 1]) {
    S(tp, 0.15, FU, s * 0.27, 0.36, -0.02, 0.75, 1.5, 1.05);                                                       // lưng xô
    P(tp, G.sph(0.165, 20, 14), SK, s * 0.145, 0.475, 0.135, 0, 0, s * 0.14, { outline: true, ot: 1.03 }).scale.set(1.22, 0.86, 0.66); // ngực trần
    S(tp, 0.014, '#9a5a3c', s * 0.2, 0.435, 0.238, 1, 1, 0.5, flat);
    for (let r = 0; r < 4; r++) S(tp, 0.055, r % 2 ? SK : '#d89a6a', s * 0.055, 0.06 + r * 0.08, 0.155 + r * 0.006, 1.12, 0.78, 0.55); // múi bụng
    for (let r = 0; r < 3; r++) S(tp, 0.045, SK2, s * (0.15 + r * 0.012), 0.13 + r * 0.08, 0.125, 1.15, 0.6, 0.5);
  }
  P(tp, G.cyl(0.13, 0.18, 0.2, 14), FU2, 0, 0.68, -0.02);
  apeHead(k);
  // bờm đổ xuống lưng, vai và trước ngực
  P(tp, tufts('Back', () => [-2, -1, 0, 1, 2].flatMap((i) => [[[i * 0.09, 0.78, -0.16], [i * 0.16, -0.35, -0.75], 0.55, 0.11, 0.35], [[i * 0.1, 0.6, -0.2], [i * 0.14, -0.75, -0.6], 0.5, 0.1, 0.3]])), MN, 0, 0, 0);
  P(tp, tufts('Front', () => both((s) => [[[s * 0.2, 0.86, 0.08], [s * 0.18, -0.85, 0.42], 0.46, 0.052, 0.1], [[s * 0.25, 0.84, 0.0], [s * 0.6, -0.7, 0.35], 0.4, 0.06, 0.15]])), MN, 0, 0, 0);
  // lông xù ở vai, sườn
  P(tp, tufts('Side', () => both((s) => [0, 1, 2, 3].map((i) => [[s * (0.32 - i * 0.02), 0.46 - i * 0.12, 0.06], [s * 0.9, -0.75, 0.15], 0.17, 0.05]))), FU2, 0, 0, 0);
  // ---- tay dài, to; bàn tay trần có vuốt
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
    S(a.sh, 0.17, FU, 0, 0.0, 0, 1.08, 1.02, 1.08); S(a.sh, 0.12, FU, 0, -0.21, 0.01, 1.05, 1.7, 1.1);
    S(a.el, 0.115, FU, 0, -0.03, 0, 1, 0.95, 1); S(a.el, 0.118, FU, 0, -0.17, 0, 1.1, 1.6, 1.1);
    P(a.sh, tufts('Sh', () => [0, 1, 2, 3, 4, 5].map((i) => { const q = i / 6 * 6.283; return [[Math.sin(q) * 0.13, 0.02, Math.cos(q) * 0.13], [Math.sin(q) * 0.7, -1, Math.cos(q) * 0.7], 0.16, 0.045]; })), FU3, 0, 0, 0);
    P(a.el, tufts('El', () => [0, 1, 2, 3, 4, 5, 6].map((i) => { const q = i / 7 * 6.283; return [[Math.sin(q) * 0.1, -0.2, Math.cos(q) * 0.1], [Math.sin(q) * 0.75, -1, Math.cos(q) * 0.75], 0.17, 0.045]; }).concat([[[0, 0.02, -0.08], [0, 0.1, -1], 0.17, 0.05]])), FU2, 0, 0, 0);
    S(a.hand, 0.105, SK, 0, -0.02, 0.01, 1.05, 1.05, 1.0);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.05; S(a.hand, 0.034, SK, x, -0.115, 0.035, 1, 1.75, 1.1); S(a.hand, 0.032, SK2, x, -0.165, 0.065, 1, 1.1, 1.1); P(a.hand, G.cone(0.02, 0.075, 6), CL, x, -0.205, 0.085, Math.PI - 0.5); }
    S(a.hand, 0.034, SK, -s * 0.1, -0.05, 0.06, 1, 1.6, 1); P(a.hand, G.cone(0.02, 0.07, 6), CL, -s * 0.105, -0.115, 0.085, Math.PI - 0.5);
  }
  // ---- hông: quần lông rách, đai xanh chàm thắt nút buông hai dải
  S(body, 0.25, FU, 0, -0.08, 0, 1.1, 0.8, 0.92);
  P(body, tufts('Waist', () => Array.from({ length: 16 }, (_, i) => { const q = i / 16 * 6.283; return [[Math.sin(q) * 0.235, 0.15, Math.cos(q) * 0.19], [Math.sin(q), -0.55 + (i % 2) * 0.3, Math.cos(q)], 0.13 + (i % 3) * 0.02, 0.05]; })), FU, 0, 0, 0);
  const sash = P(body, G.cyl(0.272, 0.265, 0.12, 24), NV, 0, 0.035, 0.0); sash.scale.z = 0.84;
  for (const y of [0.0, 0.065]) { const r = P(body, G.tor(0.268, 0.016, 26), y ? '#465c8a' : NV2, 0, y, 0, Math.PI / 2); r.scale.y = 0.84; }
  S(body, 0.062, NV, 0.09, 0.03, 0.235, 1.15, 1, 0.8);
  for (const [x, r, l] of [[0.06, 0.12, 0.42], [0.14, -0.22, 0.34]]) { P(body, G.box(0.085, l, 0.026), NV, x, -l / 2 + 0.01, 0.245, -0.1, 0, r); P(body, G.box(0.09, 0.03, 0.03), NV2, x + Math.sin(r) * l * 0.88, -l + 0.03, 0.27, -0.1, 0, r); }
  // ---- chân: đùi lông, ống chân quấn vải xanh, bàn chân khỉ trần
  for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) {
    S(lg.hip, 0.18, FU, s * 0.015, -0.16, 0.01, 1.05, 1.5, 1.15); S(lg.hip, 0.1, FU3, s * 0.03, -0.2, 0.105, 0.9, 1.7, 0.75, flat); S(lg.knee, 0.125, FU, 0, 0.0, 0.01, 1.08, 1, 1.1);
    S(lg.knee, 0.118, FU, 0, -0.12, -0.02, 1.05, 1.15, 1.1); P(lg.knee, tufts('Ankle', () => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const q = i / 8 * 6.283; return [[Math.sin(q) * 0.075, -0.37, Math.cos(q) * 0.075 + 0.01], [Math.sin(q), -0.8, Math.cos(q)], 0.09, 0.036]; })), FU, 0, 0, 0);
    P(lg.knee, G.cyl(0.118, 0.096, 0.2, 16), NV, 0, -0.29, 0); for (let i = 0; i < 4; i++) P(lg.knee, G.tor(0.116 - i * 0.005, 0.011, 16), i % 2 ? '#465c8a' : NV2, 0, -0.205 - i * 0.055, 0, Math.PI / 2 + (i % 2 ? 0.16 : -0.16), 0, 0, flat);
    S(lg.knee, 0.115, SK, 0, -0.435, 0.07, 1.1, 0.55, 1.6); S(lg.knee, 0.11, SK2, 0, -0.47, 0.07, 1.12, 0.22, 1.7);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.062; S(lg.knee, 0.04, SK, x * 1.1, -0.452, 0.25, 1, 0.8, 1.7); P(lg.knee, G.cone(0.02, 0.07, 6), CL, x * 1.15, -0.455, 0.335, Math.PI / 2 + 0.25); }
    S(lg.knee, 0.036, SK, -s * 0.1, -0.45, 0.12, 1.4, 0.8, 1.2); P(lg.knee, G.cone(0.02, 0.07, 6), CL, -s * 0.16, -0.458, 0.15, Math.PI / 2, 0, s * 0.8);
  }
  // ---- đuôi dài uốn cong sang một bên
  const tail = put(body, new THREE.Group(), 0, -0.02, -0.2);
  P(tail, geo('apeTail', () => taper([[0, 0, 0.04], [0.02, -0.16, -0.2], [0.16, -0.24, -0.48], [0.44, -0.12, -0.66], [0.66, 0.16, -0.62], [0.66, 0.42, -0.46], [0.5, 0.52, -0.38]], (t) => 0.06 * (t < 0.85 ? 1 - t * 0.12 : 0.9 * Math.sqrt(Math.max(0, 1 - ((t - 0.85) / 0.15) ** 2))) + 0.004, 34, 10)), FU, 0, 0, 0);
  F.sways = [{ g: tail, amp: 0.16, ph: 0 }];
  F.idleOv = [0.1, 0.42, -0.5, 0, 0.14, 0, 0.1, 0.42, -0.5]; // khom người, hai tay dang nặng
  F.big = { tag: 2.75, up: 2.6, back: 5.2 };
}
