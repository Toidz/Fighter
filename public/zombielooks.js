// Ngoại hình 8 loại zombie và 6 boss của map "Vùng Đất Chết" (dựng bằng khối hình học, bám theo ảnh mẫu).
// Đăng ký vào COSTUMES: Fighter dùng qua profile.bossLook = 'zm_<loại>'.
import * as THREE from 'three';
import { COSTUMES } from './costumes.js';
import { M, G, put } from './gfx.js';

const spec = (o) => () => ({ top: o.top, sleeve: o.sleeve || o.top, sleeveShort: !!o.short, pants: o.pants, leg: o.pants, shin: o.shin || null, shoe: o.shoe || '#1c1a18', skirt: null, skin: o.skin, noHair: true, noFace: true, noEars: !!o.noEars, scale: 1 });
const ball = (par, r, c, x, y, z, sx = 1, sy = 1, sz = 1, glow) => { const m = put(par, M(G.sph(r, 12, 9), c, { outline: !glow, emissive: glow || undefined }), x, y, z); m.scale.set(sx, sy, sz); return m; };
const spike = (par, r, h, c, x, y, z, rx = 0, rz = 0) => put(par, M(G.cone(r, h, 6), c, { outline: true }), x, y, z, rx, 0, rz);
const box = (par, w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) => put(par, M(G.box(w, h, d), c, { outline: false }), x, y, z, rx, ry, rz);
const arms = (k) => [k.L, k.R];
// mắt phát sáng + miệng há (răng)
function face(k, eye, open = 0.5, o = {}) {
  const hh = k.hh;
  for (const s of [-1, 1]) {
    ball(hh, 0.055, '#1a0a0a', s * 0.095, 0.03, 0.235, 1.15, 0.9, 0.5);
    ball(hh, o.eyeR || 0.028, eye, s * 0.095, 0.03, 0.265, 1, 1, 0.6, eye);
    box(hh, 0.12, 0.035, 0.05, o.brow || '#3a3a2a', s * 0.095, 0.095, 0.25, 0, 0, s * 0.3);
  }
  ball(hh, 0.085, '#240406', 0, -0.12, 0.215, 1.1, 0.4 + open, 0.55);
  const h = 0.085 * (0.4 + open);
  for (let i = -2; i <= 2; i++) { spike(hh, 0.012, 0.04, '#e8e0c0', i * 0.033, -0.12 + h - 0.02, 0.258, Math.PI, 0); spike(hh, 0.012, 0.035, '#d8cca0', i * 0.033 + 0.016, -0.12 - h + 0.02, 0.256); }
}
const blood = (par, pts) => { for (const [x, y, z, r] of pts) ball(par, r, '#6a0a10', x, y, z, 1, 1.4, 0.25); };
// áo rách: mảnh vải lởm chởm dưới gấu
const rags = (k, c) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; spike(k.body, 0.06, 0.2 + (i % 3) * 0.05, c, Math.sin(a) * 0.15, -0.1, Math.cos(a) * 0.11, Math.PI, 0); } };
const claws = (k, c, len = 0.14, r = 0.018) => { for (const a of arms(k)) for (let i = -1; i <= 1; i++) spike(a.hand, r, len, c, i * 0.035, -len / 2 - 0.02, 0.02, Math.PI - 0.25, 0); };
const beef = (k, skin, s) => { // tay, vai, ngực cuồn cuộn
  for (const a of arms(k)) { ball(a.sh, 0.11 * s, skin, 0, -0.08, 0, 1.15, 1.45, 1.1); ball(a.el, 0.1 * s, skin, 0, -0.12, 0, 1.1, 1.5, 1.1); ball(a.hand, 0.075 * s, skin, 0, -0.01, 0.01); }
  for (const x of [-1, 1]) { ball(k.tp, 0.13 * s, skin, x * 0.11, 0.45, 0.05, 1.15, 0.9, 0.75); ball(k.tp, 0.13 * s, skin, x * 0.2, 0.6, -0.03, 1.2, 0.9, 1.1); }
};

const LOOKS = {
  // 1. Walker: da xám xanh, áo khoác tối rách, sơ mi trắng bẩn
  walker: [spec({ skin: '#8a9a80', top: '#2e3230', pants: '#23262a' }), (k) => {
    face(k, '#e8e070', 0.35);
    box(k.tp, 0.13, 0.42, 0.03, '#b8b4a0', 0, 0.36, 0.14);
    for (const s of [-1, 1]) box(k.tp, 0.09, 0.5, 0.035, '#1e2220', s * 0.11, 0.35, 0.14, 0, 0, s * 0.12);
    for (let i = 0; i < 6; i++) box(k.hh, 0.02, 0.1, 0.02, '#2a2820', -0.15 + i * 0.06, 0.26, 0.02 - (i % 2) * 0.08, 0.3, 0, (i - 3) * 0.2);
    blood(k.tp, [[0.02, 0.45, 0.165, 0.04], [-0.04, 0.3, 0.17, 0.025]]); rags(k, '#2e3230');
  }],
  // 2. Runner: áo khoác đỏ phanh, áo tối, quần jeans, đầy máu
  runner: [spec({ skin: '#b0907a', top: '#8a1e22', pants: '#3a4c6a', shoe: '#3a2a20' }), (k) => {
    face(k, '#ff5030', 0.75);
    box(k.tp, 0.17, 0.52, 0.035, '#2a2a30', 0, 0.32, 0.135);
    for (const s of [-1, 1]) { box(k.tp, 0.06, 0.55, 0.04, '#a8262a', s * 0.12, 0.33, 0.145, 0, 0, s * 0.1); box(k.tp, 0.1, 0.06, 0.06, '#a8262a', s * 0.09, 0.62, 0.11, 0, 0, -s * 0.5); }
    ball(k.hh, 0.27, '#2a1a14', 0, 0.05, -0.04, 1.02, 0.95, 1);
    blood(k.tp, [[0.03, 0.4, 0.17, 0.055], [-0.05, 0.2, 0.165, 0.035]]); blood(k.hh, [[0, -0.2, 0.2, 0.035]]); claws(k, '#4a1a1a', 0.08); rags(k, '#8a1e22');
  }],
  // 3. Tank: khối cơ xám nhạt khổng lồ, đầu nhỏ, tay chạm đất
  tank: [spec({ skin: '#a8a8a8', top: '#a8a8a8', pants: '#4a4640', short: true }), (k) => {
    const s = '#a8a8a8', d = '#8a8a8e';
    face(k, '#f0f0f0', 0.55, { brow: '#5a5a5e' }); k.hh.parent.scale.setScalar(0.8);
    beef(k, s, 1.75);
    ball(k.tp, 0.3, d, 0, 0.56, -0.1, 1.55, 1.1, 1.05); ball(k.tp, 0.24, s, 0, 0.3, 0.02, 1.15, 1.1, 0.85);
    for (let i = 0; i < 3; i++) for (const x of [-1, 1]) ball(k.tp, 0.06, d, x * 0.07, 0.36 - i * 0.1, 0.19, 1.1, 0.7, 0.5);
    for (const a of arms(k)) { ball(a.hand, 0.17, s, 0, -0.04, 0.02, 1.1, 1.15, 1.2); a.el.scale.set(1, 1.2, 1); }
    for (const lg of [k.LL, k.LR]) ball(lg.hip, 0.13, '#4a4640', 0, -0.18, 0, 1.05, 1.6, 1.05);
  }],
  // 4. Bloater: béo phệ, bụng mụn mủ phát sáng cam
  bloater: [spec({ skin: '#7a7a62', top: '#2a2620', pants: '#2c2a26', short: true }), (k) => {
    const s = '#7a7a62';
    face(k, '#ffb030', 0.6);
    ball(k.tp, 0.34, s, 0, 0.22, 0.06, 1.15, 1.05, 0.95); ball(k.tp, 0.24, s, 0, 0.46, 0.01, 1.35, 0.85, 1);
    for (const x of [-1, 1]) box(k.tp, 0.14, 0.62, 0.34, '#24201c', x * 0.31, 0.3, -0.04, 0, 0, x * 0.16); // vạt áo rách hở bụng
    const P = [[0.05, 0.2, 0.37, 0.13], [-0.13, 0.1, 0.34, 0.09], [0.17, 0.33, 0.3, 0.08], [-0.08, 0.34, 0.33, 0.07], [0.13, 0.04, 0.33, 0.06], [-0.2, 0.26, 0.28, 0.05], [0.02, 0.03, 0.36, 0.05]];
    for (const [x, y, z, r] of P) { ball(k.tp, r * 1.15, '#8a2a14', x, y, z - 0.035); ball(k.tp, r * 0.82, '#ffb020', x, y, z + 0.01, 1, 1, 0.8, '#ff6a00'); }
    for (const a of arms(k)) { ball(a.sh, 0.11, s, 0, -0.1, 0, 1.2, 1.4, 1.2); ball(a.el, 0.09, s, 0, -0.12, 0, 1.15, 1.5, 1.15); }
    ball(k.hh, 0.06, '#ff9a20', 0.17, 0.17, 0.14, 1, 1, 1, '#c85a00'); rags(k, '#2a2620');
  }],
  // 5. Screamer: trơn nhẵn, đầu đỏ lột da, mồm há to, thân gầy tái
  screamer: [spec({ skin: '#c8a8a0', top: '#c8a8a0', pants: '#b8948e', shoe: '#8a6a66', short: true, noEars: true }), (k) => {
    ball(k.hh, 0.285, '#a8262e', 0, 0.02, -0.01, 1.02, 1.12, 1.02);
    for (let i = 0; i < 6; i++) box(k.hh, 0.014, 0.2, 0.014, '#6a0a14', -0.16 + i * 0.064, 0.2, 0.16, -0.65, 0, (i - 2.5) * 0.12);
    for (const s of [-1, 1]) { ball(k.hh, 0.05, '#20060a', s * 0.1, 0.06, 0.26, 1.1, 0.8, 0.5); ball(k.hh, 0.018, '#ffd0a0', s * 0.1, 0.06, 0.29, 1, 1, 1, '#ff8040'); }
    ball(k.hh, 0.13, '#140204', 0, -0.13, 0.22, 0.9, 1.25, 0.6);
    for (let i = -2; i <= 2; i++) { spike(k.hh, 0.016, 0.07, '#f0e8d0', i * 0.045, -0.01, 0.29, Math.PI, 0); spike(k.hh, 0.016, 0.07, '#f0e8d0', i * 0.045, -0.25, 0.28); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(k.tp, 0.13, 0.016, 0.02, '#9a5a5a', s * 0.085, 0.46 - i * 0.07, 0.14, 0, 0, s * 0.28); // xương sườn
    claws(k, '#5a1a1a', 0.16); blood(k.tp, [[0, 0.55, 0.13, 0.07]]);
  }],
  // 6. Armored: giáp quân sự, mũ sắt, mặt nạ phòng độc mắt đỏ, đèn cam
  armored: [spec({ skin: '#6a7a64', top: '#3e4636', pants: '#30362c', shoe: '#14140f' }), (k) => {
    const A = '#4a5240', A2 = '#2a3024', OR = '#ffa020';
    ball(k.hh, 0.31, A, 0, 0.1, -0.02, 1.08, 0.9, 1.1); put(k.hh, M(G.cyl(0.34, 0.34, 0.05, 16), A2, { outline: true }), 0, 0.02, -0.02);
    ball(k.hh, 0.16, A2, 0, -0.09, 0.17, 1.1, 1, 0.9); put(k.hh, M(G.cyl(0.07, 0.085, 0.14, 10), '#1c1c18', { outline: true }), 0, -0.14, 0.31, Math.PI / 2);
    for (const s of [-1, 1]) { ball(k.hh, 0.062, '#101010', s * 0.1, 0.0, 0.28, 1, 1, 0.5); ball(k.hh, 0.042, '#ff3020', s * 0.1, 0.0, 0.31, 1, 1, 0.45, '#c01000'); }
    box(k.tp, 0.46, 0.4, 0.34, A, 0, 0.37, 0); box(k.tp, 0.3, 0.14, 0.03, A2, 0, 0.3, 0.185); box(k.tp, 0.4, 0.05, 0.36, A2, 0, 0.53, 0);
    for (let i = -1; i <= 1; i++) box(k.tp, 0.09, 0.11, 0.06, '#5a624a', i * 0.12, 0.19, 0.18);
    for (const s of [-1, 1]) { const sh = (s < 0 ? k.R : k.L).sh; ball(sh, 0.16, A, s * 0.02, 0.03, 0, 1.15, 0.85, 1.2); box(sh, 0.1, 0.06, 0.24, A2, s * 0.06, -0.06, 0); }
    for (const [x, y] of [[-0.19, 0.46], [0.2, 0.28], [0.17, 0.5]]) ball(k.tp, 0.032, OR, x, y, 0.19, 1, 1, 0.6, '#c86000');
    for (const lg of [k.LL, k.LR]) { box(lg.knee, 0.17, 0.2, 0.1, A, 0, -0.02, 0.07); box(lg.hip, 0.19, 0.22, 0.2, A2, 0, -0.18, 0); }
    ball(k.L.el, 0.05, OR, 0.06, -0.15, 0.03, 1, 1, 1, '#c86000');
  }],
  // 7. Crawler: gầy, tứ chi dài, da xanh nhợt, mắt vàng, gai sống lưng
  crawler: [spec({ skin: '#8a9a7a', top: '#7a8a6c', pants: '#6a785e', shoe: '#4a5440', short: true, noEars: true }), (k) => {
    face(k, '#ffe040', 0.8, { eyeR: 0.04, brow: '#4a5440' });
    k.hh.rotation.x = -1.1; // ngẩng đầu khi bò
    for (let i = 0; i < 6; i++) spike(k.tp, 0.035, 0.16, '#3a4432', 0, 0.56 - i * 0.1, -0.17, -1.9, 0);
    for (const a of arms(k)) { a.el.scale.set(1, 1.35, 1); ball(a.hand, 0.075, '#6a785e', 0, -0.01, 0.02, 1.2, 0.8, 1.3); }
    claws(k, '#d8d0b0', 0.17); blood(k.hh, [[0, -0.2, 0.2, 0.04]]);
  }],
  // 8. Abomination: nhiều hàm răng, xúc tu, thịt đỏ nâu, quầng tím
  abom: [spec({ skin: '#8a4a3a', top: '#6a2a22', pants: '#4a2018', shoe: '#2a100c', short: true, noEars: true }), (k) => {
    const s = '#8a4a3a', d = '#5a2018';
    const maw = (par, x, y, z, r, rz = 0) => { const g = new THREE.Group(); put(par, g, x, y, z, 0, 0, rz); ball(g, r, s, 0, 0, -r * 0.3, 1.2, 1.1, 1); ball(g, r * 0.75, '#2a0208', 0, 0, r * 0.5, 1.15, 0.8, 0.6); for (let i = -2; i <= 2; i++) { spike(g, r * 0.12, r * 0.5, '#f0e4c0', i * r * 0.3, r * 0.4, r * 0.85, Math.PI, 0); spike(g, r * 0.12, r * 0.5, '#f0e4c0', i * r * 0.3, -r * 0.4, r * 0.85); } for (const e of [-1, 1]) ball(g, r * 0.13, '#ffc040', e * r * 0.5, r * 0.75, r * 0.4, 1, 1, 1, '#ff8000'); };
    k.hh.visible = true; maw(k.hh, 0, -0.02, 0.06, 0.27);
    maw(k.tp, 0.34, 0.66, 0.06, 0.2, -0.5); maw(k.tp, -0.33, 0.62, 0.08, 0.17, 0.5); maw(k.tp, 0, 0.26, 0.14, 0.19);
    beef(k, s, 1.45); ball(k.tp, 0.3, d, 0, 0.5, -0.12, 1.5, 1.15, 1);
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; let x = Math.sin(a) * 0.3, y = 0.6, z = -0.2; for (let j = 0; j < 5; j++) { ball(k.tp, 0.07 - j * 0.01, j % 2 ? d : s, x, y, z); x += Math.sin(a) * 0.1; y += 0.11 - j * 0.04; z -= 0.05 - j * 0.02; } }
    for (const [x, y, z] of [[0.2, 0.55, -0.35], [-0.24, 0.42, -0.3], [0.05, 0.75, -0.25]]) ball(k.tp, 0.09, '#b060ff', x, y, z, 1, 1, 1, '#6a10c0');
    claws(k, '#1a0806', 0.2, 0.03);
  }],
  // Boss 1 – The Brute: trần, da đỏ nâu, ngực toác phát sáng, quần jeans
  brute: [spec({ skin: '#8a5a48', top: '#8a5a48', pants: '#2e3a52', short: true }), (k) => {
    const s = '#8a5a48';
    face(k, '#ffd040', 0.6, { brow: '#3a2018' }); k.hh.parent.scale.setScalar(0.78);
    beef(k, s, 1.65); ball(k.tp, 0.28, '#6a3a30', 0, 0.58, -0.08, 1.6, 1.05, 1); ball(k.tp, 0.19, s, 0, 0.24, 0.02, 1.15, 1.2, 0.85);
    ball(k.tp, 0.1, '#3a0408', 0.05, 0.47, 0.19, 1, 1.25, 0.45); ball(k.tp, 0.055, '#ff5a3a', 0.05, 0.47, 0.225, 1, 1.2, 0.5, '#c81000');
    for (let i = 0; i < 4; i++) box(k.tp, 0.13, 0.018, 0.02, '#c8a090', 0.05, 0.54 - i * 0.045, 0.235, 0, 0, (i % 2 ? 1 : -1) * 0.25);
    for (const a of arms(k)) ball(a.hand, 0.15, '#6a3a30', 0, -0.03, 0.02, 1.1, 1.15, 1.2);
    k.belt && k.belt('#1c140c', 0.08, 0.04, 1.1); blood(k.tp, [[-0.15, 0.4, 0.19, 0.05], [0.12, 0.25, 0.17, 0.04]]);
  }],
  // Boss 2 – Screamer Queen: tóc đen dài rối, mồm gào, gai mọc sau lưng
  queen: [spec({ skin: '#d8b8c8', top: '#4a1a44', pants: '#2a0e28', shoe: '#1a0816', short: true }), (k) => {
    face(k, '#ff40c0', 1.3, { brow: '#1a0614' });
    const H = '#0e0810';
    ball(k.hh, 0.3, H, 0, 0.07, -0.07, 1.1, 1.05, 1.05);
    for (let i = 0; i < 16; i++) { const a = 0.7 + (i / 15) * (Math.PI * 2 - 1.4); spike(k.hh, 0.085, 0.7 + (i % 4) * 0.14, H, Math.sin(a) * 0.29, -0.22 - (i % 3) * 0.05, Math.cos(a) * 0.27, Math.PI + Math.cos(a) * 0.3, -Math.sin(a) * 0.35); }
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, j = Math.floor(i / 2); spike(k.tp, 0.045, 0.62 - j * 0.1, '#c8a0b0', s * (0.2 + j * 0.09), 0.72 - j * 0.14, -0.24, -0.9, -s * (0.55 + j * 0.3)); }
    for (const x of [-1, 1]) ball(k.tp, 0.085, '#4a1a44', x * 0.08, 0.43, 0.09, 1, 0.9, 0.8);
    rags(k, '#4a1a44'); claws(k, '#1a0610', 0.24);
  }],
  // Boss 3 – Colonel Mutant: cơ bắp xanh lục, giáp quân đội, giáp vai to, súng nòng xoay
  colonel: [spec({ skin: '#5a8a5a', top: '#343c2c', pants: '#2a3024', shoe: '#10100c', short: true }), (k) => {
    const s = '#5a8a5a', A = '#4a5238', A2 = '#22281a';
    face(k, '#ff6030', 0.45, { brow: '#1e3a1e' }); k.hh.parent.scale.setScalar(0.85);
    spike(k.hh, 0.05, 0.14, '#e8e0c0', 0.09, -0.19, 0.22, -0.3, 0); spike(k.hh, 0.05, 0.14, '#e8e0c0', -0.09, -0.19, 0.22, -0.3, 0);
    beef(k, s, 1.5); box(k.tp, 0.56, 0.36, 0.4, A, 0, 0.42, 0); box(k.tp, 0.34, 0.2, 0.03, A2, 0, 0.42, 0.215);
    ball(k.tp, 0.045, '#ffd24a', -0.17, 0.52, 0.22, 1, 1, 0.5, '#8a6a10'); box(k.tp, 0.6, 0.07, 0.44, A2, 0, 0.22, 0);
    for (const x of [-1, 1]) { const sh = (x < 0 ? k.R : k.L).sh; ball(sh, 0.24, A, x * 0.05, 0.08, 0, 1.2, 0.8, 1.25); spike(sh, 0.05, 0.18, '#8a8f80', x * 0.14, 0.24, 0, 0, -x * 0.5); }
    const gun = new THREE.Group(); put(k.R.hand, gun, 0, -0.12, 0.05); // súng nòng xoay
    put(gun, M(G.cyl(0.13, 0.13, 0.34, 12), '#3a3e44', { outline: true }), 0, -0.08, 0);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(gun, M(G.cyl(0.025, 0.025, 0.62, 8), '#1c1e22', { outline: false }), Math.sin(a) * 0.075, -0.52, Math.cos(a) * 0.075); }
    ball(k.L.hand, 0.14, s, 0, -0.02, 0);
    for (const lg of [k.LL, k.LR]) { box(lg.knee, 0.19, 0.24, 0.12, A, 0, -0.02, 0.07); ball(lg.hip, 0.12, A2, 0, -0.2, 0, 1.05, 1.5, 1.05); }
  }],
  // Boss 4 – Tunnel Stalker: thân đen bóng, hàm tròn đầy răng, mắt đỏ, đuôi đốt dài
  stalker: [spec({ skin: '#2e2a36', top: '#22202a', pants: '#1a1822', shoe: '#0c0a10', short: true, noEars: true }), (k) => {
    const d = '#1c1a24', s = '#2e2a36';
    k.hh.rotation.x = -0.7;
    ball(k.hh, 0.4, d, 0, 0.04, 0.02, 1.05, 1, 1.2); ball(k.hh, 0.27, '#3a0610', 0, -0.02, 0.33, 1.1, 1, 0.55);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + ring * 0.2, r = 0.26 - ring * 0.1; spike(k.hh, 0.025, 0.13 - ring * 0.03, '#e8dcc8', Math.sin(a) * r, -0.02 + Math.cos(a) * r, 0.47 - ring * 0.02, Math.PI / 2, 0); }
    for (const x of [-1, 1]) for (let i = 0; i < 3; i++) ball(k.hh, 0.035, '#ff3030', x * (0.2 + i * 0.07), 0.27 - i * 0.07, 0.3 - i * 0.05, 1, 1, 1, '#d00808');
    ball(k.tp, 0.3, s, 0, 0.4, -0.05, 1.15, 1.3, 1);
    for (let i = 0; i < 7; i++) spike(k.tp, 0.05, 0.28 - i * 0.02, '#4a4458', 0, 0.7 - i * 0.11, -0.3, -1.9, 0);
    let y = -0.05, z = -0.2; for (let i = 0; i < 9; i++) { ball(k.body, 0.17 - i * 0.016, i % 2 ? d : s, 0, y, z); y -= 0.05; z -= 0.2 - i * 0.012; }
    for (const a of arms(k)) { a.el.scale.set(1, 1.4, 1); ball(a.sh, 0.12, s, 0, -0.1, 0, 1, 1.5, 1); }
    claws(k, '#c8c0d8', 0.32, 0.035);
  }],
  // Boss 5 – Biohazard Experiment: một tay khổng lồ, túi chất độc xanh, thịt đỏ lộ ra
  experiment: [spec({ skin: '#7a9a4a', top: '#5a7a34', pants: '#3a4a24', shoe: '#1c2412', short: true, noEars: true }), (k) => {
    const s = '#7a9a4a', R = '#9a3a32', GL = '#8aff3a';
    face(k, '#c8ff40', 0.8, { brow: '#2a3a14' }); k.hh.parent.scale.setScalar(0.85);
    beef(k, s, 1.3); ball(k.tp, 0.26, R, 0.04, 0.36, 0.05, 1.1, 1.3, 0.8);
    for (let i = 0; i < 4; i++) box(k.tp, 0.38, 0.03, 0.04, '#d8cca8', 0.03, 0.52 - i * 0.09, 0.24, 0, 0, (i % 2 ? 1 : -1) * 0.12);
    for (const [x, y, z, r] of [[-0.3, 0.72, -0.1, 0.16], [0.14, 0.78, -0.2, 0.12], [-0.05, 0.55, -0.3, 0.14], [0.3, 0.42, -0.2, 0.09], [-0.22, 0.3, -0.24, 0.09]]) ball(k.tp, r, GL, x, y, z, 1, 1, 1, '#3ac810');
    const big = k.R; ball(big.sh, 0.2, R, 0, -0.08, 0, 1.1, 1.4, 1.1); ball(big.el, 0.2, s, 0, -0.14, 0, 1.15, 1.6, 1.15); ball(big.hand, 0.2, R, 0, -0.06, 0);
    for (let i = -1; i <= 1; i++) spike(big.hand, 0.055, 0.45, '#1c140c', i * 0.11, -0.36, 0.04, Math.PI - 0.25, i * 0.25);
    for (let i = 0; i < 3; i++) put(k.tp, M(G.tor(0.22 + i * 0.03, 0.018, 16, Math.PI), '#2a2a30', { outline: false }), 0, 0.6 - i * 0.12, -0.06, 0.4, 0, 0); // ống dẫn thí nghiệm
    rags(k, '#c8ccc0');
  }],
  // Final – The Apocalypse: khối đen xanh khổng lồ, thịt đỏ, u bướu, điểm sáng
  apoc: [spec({ skin: '#3a3e52', top: '#2c3042', pants: '#222434', shoe: '#10101a', short: true, noEars: true }), (k) => {
    const s = '#3a3e52', d = '#222636', R = '#8a1e2a';
    face(k, '#ff2a2a', 1.0, { eyeR: 0.042, brow: '#10101a' }); k.hh.parent.scale.setScalar(0.82);
    for (const x of [-1, 1]) { spike(k.hh, 0.08, 0.45, '#14121c', x * 0.22, 0.3, -0.03, -0.3, -x * 0.7); spike(k.hh, 0.05, 0.22, '#14121c', x * 0.12, 0.34, 0.06, 0.1, -x * 0.3); }
    beef(k, s, 1.9); ball(k.tp, 0.42, d, 0, 0.62, -0.16, 1.5, 1.1, 1.05); ball(k.tp, 0.25, R, 0, 0.32, 0.08, 1.05, 1.2, 0.85);
    ball(k.tp, 0.12, '#ff5030', 0, 0.42, 0.27, 1, 1.2, 0.6, '#d81000'); // lõi ngực
    for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = 0.18 + (i % 4) * 0.09; ball(k.tp, 0.07 + (i % 3) * 0.035, i % 3 ? R : d, Math.sin(a) * rr * 1.6, 0.62 + Math.cos(a) * rr, -0.28 - (i % 2) * 0.08); }
    for (let i = 0; i < 7; i++) spike(k.tp, 0.07, 0.6 - Math.abs(i - 3) * 0.08, '#14121c', (i - 3) * 0.17, 1.0 - Math.abs(i - 3) * 0.07, -0.34, -0.7, -(i - 3) * 0.2);
    for (const a of arms(k)) { ball(a.el, 0.17, R, 0, -0.14, 0, 1.1, 1.5, 1.1); ball(a.hand, 0.19, d, 0, -0.04, 0.02); }
    claws(k, '#e0d0c0', 0.3, 0.045); rags(k, '#4a1018');
  }],
};
for (const [id, [sp, dress]] of Object.entries(LOOKS)) COSTUMES['zm_' + id] = { spec: sp, dress };

// dáng đứng: gập người (gù) hoặc bò sát đất. Chỉ xoay một nhóm bọc ngoài nên hoạt ảnh vẫn chạy bình thường.
export function zombiePosture(f, type) {
  const bend = { walker: 0.22, runner: 0.38, tank: 0.3, bloater: -0.08, screamer: 0.18, abom: 0.22, brute: 0.16, stalker: 0.55, apoc: 0.14, crawler: 1.32 }[type];
  if (!bend) return;
  const tilt = new THREE.Group(); f.group.add(tilt); tilt.add(f.lean); tilt.rotation.x = bend;
  if (type === 'crawler') tilt.position.set(0, 0.36, -0.95);
  else if (type === 'stalker') tilt.position.set(0, 0.05, -0.45);
  else tilt.position.z = -Math.sin(bend) * 0.8;
}
