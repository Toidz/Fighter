// Trang phục cosplay: màu cơ bản (spec) và chi tiết gắn thêm (dress).
// spec.skin: ép màu da; spec.noHair: không dựng tóc; spec.noFace: không vẽ mặt; spec.scale: cỡ người.
import * as THREE from 'three';
import { M, G, put } from './gfx.js';

const GOLD = '#e7b94b', DARK = '#2e2a36', STEEL = '#d4dde8', IRON = '#59606b', RED = '#c9382f', WHITE = '#f4f4f8', BLACK = '#17161d';

// bộ công cụ gắn chi tiết: toạ độ như character.js (mặt trước là +Z)
function kit(c) {
  const { tp, body, hh, f, br } = c, fighter = c.fighter;
  const sx = f ? 0.235 : 0.285;
  const k = {
    sx, fighter, tp, body, hh, f, br, R: fighter.R, L: fighter.L, LR: fighter.LR, LL: fighter.LL,
    box: (par, w, h, d, col, x, y, z, rx = 0, ry = 0, rz = 0, o = false) => put(par, M(G.box(w, h, d), col, { outline: o }), x, y, z, rx, ry, rz),
    sph: (par, r, col, x, y, z, o = true) => put(par, M(G.sph(r, 12, 9), col, { outline: o }), x, y, z),
    cone: (par, r, h, col, x, y, z, rx = 0, ry = 0, rz = 0, seg = 8) => put(par, M(G.cone(r, h, seg), col, { outline: true, ot: 1.1 }), x, y, z, rx, ry, rz),
    cyl: (par, r0, r1, h, col, x, y, z, rx = 0, ry = 0, rz = 0, o = true) => put(par, M(G.cyl(r0, r1, h, 14), col, { outline: o }), x, y, z, rx, ry, rz),
    tor: (par, r, t, col, x, y, z, rx = 0, ry = 0, rz = 0, arc) => put(par, M(G.tor(r, t, 22, arc), col, { outline: false }), x, y, z, rx, ry, rz),
    belt: (col, h = 0.1, y = 0.04, s = 1.17) => { put(body, M(G.cyl(br * s, br * s, h, 16), col, { outline: true }), 0, y, 0).scale.z = 0.73; },
    skirt: (col, r0, r1, h, y) => { put(body, M(G.cyl(r0, r1, h, 18, true), col, { outline: false, side: THREE.DoubleSide }), 0, y, 0).scale.z = 0.9; },
    cape: (col, w = 0.48, h = 0.9, y = 0.14) => put(tp, M(G.box(w, h, 0.025), col, { outline: true, ot: 1.03 }), 0, y, -0.19, 0.12),
    wrist: (col, y = -0.22, h = 0.12) => { for (const a of [fighter.L, fighter.R]) put(a.el, M(G.cyl(0.066, 0.062, h, 12), col, { outline: true }), 0, y, 0); },
    sleeve: (col, r = 0.092) => { for (const a of [fighter.L, fighter.R]) put(a.el, M(G.cyl(0.062, r, 0.22, 12), col, { outline: true }), 0, -0.13, 0); },
    pads: (col, r = 0.11) => { for (const s of [-1, 1]) put(tp, M(G.sph(r, 12, 9), col, { outline: true }), s * sx, 0.58, 0).scale.set(1.15, 0.75, 1); },
    headband: (cloth, plate, tilt = 0) => { put(hh, M(G.tor(0.272, 0.034, 28), cloth, { outline: true, ot: 1.2 }), 0, 0.13, 0, Math.PI / 2, tilt, 0); if (plate) k.box(hh, 0.17, 0.08, 0.025, STEEL, 0, 0.13, 0.278, 0, 0, tilt, true); },
    katana: (grip, sheath, x = 0.21, y = 0.02, rx = -1.0) => { const g = new THREE.Group(); put(body, g, x, y, -0.02, rx, 0, 0.1); k.box(g, 0.035, 0.74, 0.05, sheath, 0, -0.3, 0, 0, 0, 0, true); k.cyl(g, 0.05, 0.05, 0.025, GOLD, 0, 0.08, 0); k.cyl(g, 0.024, 0.024, 0.24, grip, 0, 0.21, 0); },
    gear: () => { for (const s of [-1, 1]) { k.box(body, 0.07, 0.16, 0.42, '#8a929e', s * (br + 0.075), -0.14, -0.06, 0.18, 0, 0, true); k.cyl(body, 0.04, 0.04, 0.2, IRON, s * (br + 0.075), -0.02, -0.12, Math.PI / 2); } },
    haori: (col) => { for (const s of [-1, 1]) k.box(tp, 0.12, 0.62, 0.035, col, s * 0.13, 0.28, 0.128, 0, 0, s * 0.05, true); k.box(tp, 0.42, 0.64, 0.035, col, 0, 0.28, -0.138, 0, 0, 0, true); for (const s of [-1, 1]) k.box(body, 0.13, 0.42, 0.035, col, s * 0.14, -0.22, 0.118, 0, 0, s * 0.08, true); k.box(body, 0.42, 0.44, 0.035, col, 0, -0.22, -0.135, 0.08, 0, 0, true); k.sleeve(col); },
    spikes: (col, n, r, len, y = 0.2, back = true) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (!back && Math.cos(a) < -0.2) continue; k.cone(hh, r, len, col, Math.sin(a) * 0.2, y, Math.cos(a) * 0.17 - 0.03, Math.cos(a) * 0.7 - 0.15, 0, -Math.sin(a) * 0.8, 5); } },
  };
  return k;
}

const base = (top, pants, shoe, o = {}) => Object.assign({ top, sleeve: top, sleeveShort: false, pants, leg: pants, shin: null, shoe, skirt: null }, o);

// vẽ khuôn mặt riêng lên canvas 256x256 (mỗi mặt chỉ vẽ một lần); zoom: nét mặt to hơn cho dễ nhận ra từ xa
const faceTex = {};
function paintFace(key, zoom, draw) {
  if (faceTex[key]) return faceTex[key];
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  g.translate(128, 150); g.scale(zoom, zoom); g.translate(-128, -150);
  const path = (pts, fill) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); g.closePath(); g.fillStyle = fill; g.fill(); };
  const line = (col, w, a, q) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...q); g.stroke(); };
  draw(g, path, line);
  const t = faceTex[key] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function addFace(k, tex) {
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.2735, 28, 20, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.75, 1.5),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.scale.set(1, 1.04, 0.98); face.renderOrder = 2; k.hh.add(face);
}
// "Anh Huế": lông mày rậm hơi xếch, mũi to, môi dày, ria lún phún
const hueFace = () => paintFace('hue', 1.13, (g, path, line) => {
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    // lông mày rậm, đuôi hơi xếch
    path([[X(17), 108], [X(40), 95, X(66), 97], [X(82), 105], [X(62), 106, X(40), 108], [X(28), 112, X(18), 117]], '#1b1413');
    // mắt
    path([[X(25), 130], [X(45), 114, X(70), 125], [X(50), 142, X(25), 130]], '#f1e9e4');
    g.save(); g.clip(); g.fillStyle = '#35201a'; g.beginPath(); g.arc(X(46), 128, 9.5, 0, 7); g.fill(); g.fillStyle = '#0d0908'; g.beginPath(); g.arc(X(46), 128, 5, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(46) - 3, 125, 2.2, 0, 7); g.fill();
    line('#1d1210', 4.5, [X(24), 130], [X(45), 113, X(72), 124]);
    line('rgba(95,52,40,0.55)', 2, [X(28), 120], [X(46), 108, X(68), 117]);
    line('rgba(95,52,40,0.4)', 2, [X(29), 139], [X(46), 146, X(64), 137]);
    // sống mũi, cánh mũi, lỗ mũi
    line('rgba(110,62,46,0.3)', 3, [X(11), 124], [X(8), 148, X(12), 162]);
    line('rgba(105,55,42,0.75)', 3.5, [X(17), 163], [X(27), 174, X(15), 180]);
    g.fillStyle = 'rgba(75,35,28,0.8)'; g.beginPath(); g.ellipse(X(9), 180, 5, 2.6, s * 0.25, 0, 7); g.fill();
  }
  line('rgba(105,55,42,0.55)', 2.5, [119, 180], [128, 186, 137, 180]);
  // môi dày
  path([[100, 203], [112, 192, 123, 195], [128, 198], [133, 195], [144, 192, 156, 203], [128, 206, 100, 203]], '#9c5552');
  path([[101, 204], [128, 207, 155, 204], [146, 220, 128, 219], [110, 220, 101, 204]], '#b56a63');
  line('#5e2c2c', 2.8, [99, 203], [128, 207, 157, 204]);
  // ria mép và râu cằm lún phún
  let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgba(40,26,22,0.5)';
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, d = 5 + rnd() * 24; g.fillRect(128 + s * d, 186 + rnd() * 6 + d * 0.22, 1.4, 2); }
  g.fillStyle = 'rgba(40,26,22,0.28)';
  for (let i = 0; i < 80; i++) g.fillRect(105 + rnd() * 46, 227 + rnd() * 16, 1.4, 1.8);
});
function hueHead(k, skin) {
  const hh = k.hh, HAIR = '#17141a';
  addFace(k, hueFace());
  k.sph(hh, 0.03, skin, 0, -0.062, 0.256, false).scale.set(1.3, 0.9, 0.75);
  for (const s of [-1, 1]) { k.sph(hh, 0.062, skin, s * 0.278, -0.015, -0.005).scale.set(0.55, 1.2, 0.95); k.sph(hh, 0.03, '#a86e58', s * 0.31, -0.015, 0.008, false).scale.set(0.3, 1.2, 0.85); }
  const cap = (col, r, ps, pl, th, rx = 0, o = true) => put(hh, M(new THREE.SphereGeometry(r, 28, 14, ps, pl, 0, th), col, { outline: o, ot: 1.03 }), 0, 0, 0, rx);
  // tóc: mai cạo mờ chuyển dần từ đen sang màu da, phần trên cắt ngắn
  const mix = new THREE.Color();
  for (let i = 0; i < 7; i++) cap('#' + mix.set('#a8786a').lerp(new THREE.Color(HAIR), i / 7).getHexString(), 0.2745 + i * 0.0011, Math.PI - 0.3 + i * 0.01, Math.PI + 0.6 - i * 0.02, 1.72 - i * 0.095, 0, false);
  cap(HAIR, 0.283, Math.PI - 0.24, Math.PI + 0.48, 1.08);
  cap(HAIR, 0.291, 0, Math.PI * 2, 0.9, -0.08);
  k.sph(hh, 0.2, HAIR, 0, 0.17, 0.0).scale.set(1.12, 0.72, 1.14);
  // tóc mái ngắn dựng nhẹ, chải về trước
  for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; k.cone(hh, 0.042, 0.1 - Math.abs(t) * 0.025, HAIR, t * 0.17, 0.238 - t * t * 0.04, 0.17 - t * t * 0.07, 1.15, 0, -t * 0.6, 5); }
  for (let i = 0; i < 14; i++) { const x = ((i % 5) - 2) * 0.072 + (i > 9 ? 0.036 : 0), z = 0.09 - Math.floor(i / 5) * 0.085; k.cone(hh, 0.048, 0.1, HAIR, x, 0.305 - x * x * 1.5 - z * z * 0.8, z, 0.55, 0, -x * 2, 5); }
}

// "Anh Quốc": mắt hẹp, lông mày nhạt, mũi tròn, cười mỉm, má phúng phính, nốt ruồi bên má trái
const quocFace = () => paintFace('quoc', 1.1, (g, path, line) => {
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    const blush = g.createRadialGradient(X(60), 163, 2, X(60), 163, 30); blush.addColorStop(0, 'rgba(225,95,90,0.34)'); blush.addColorStop(1, 'rgba(225,95,90,0)');
    g.fillStyle = blush; g.beginPath(); g.arc(X(60), 163, 30, 0, 7); g.fill();
    line('rgba(40,28,26,0.62)', 4.5, [X(21), 107], [X(45), 99, X(73), 106]); // lông mày
    path([[X(24), 130], [X(45), 117, X(72), 126], [X(50), 138, X(24), 130]], '#f0e4dd'); // mắt hẹp
    g.save(); g.clip(); g.fillStyle = '#2a1915'; g.beginPath(); g.arc(X(46), 128, 8.5, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(46) - 3, 126, 1.9, 0, 7); g.fill();
    line('#241512', 4, [X(23), 130], [X(45), 116, X(74), 125]);
    line('rgba(150,85,72,0.45)', 2, [X(26), 138], [X(47), 147, X(68), 135]); // bọng mắt
    line('rgba(135,70,56,0.8)', 3.5, [X(17), 166], [X(29), 180, X(15), 185]); // cánh mũi
    g.fillStyle = 'rgba(80,36,30,0.85)'; g.beginPath(); g.ellipse(X(10), 182, 5.5, 3.6, s * 0.3, 0, 7); g.fill();
    line('rgba(150,80,66,0.55)', 2.5, [X(36), 196], [X(41), 203, X(37), 210]); // má lúm khi cười
  }
  line('rgba(135,70,56,0.5)', 2.5, [118, 183], [128, 189, 138, 183]);
  // miệng cười mỉm, môi đầy
  path([[96, 200], [112, 197, 123, 198], [128, 201], [133, 198], [144, 197, 160, 200], [128, 209, 96, 200]], '#bc686c');
  path([[98, 201], [128, 210, 158, 201], [148, 221, 128, 220], [108, 221, 98, 201]], '#d4858a');
  line('#7a353c', 2.8, [95, 199], [128, 211, 161, 199]);
  line('rgba(150,85,72,0.4)', 2.5, [110, 237], [128, 243, 146, 237]); // cằm đầy
  g.fillStyle = '#4a2c22'; g.beginPath(); g.arc(194, 170, 2.6, 0, 7); g.fill(); // nốt ruồi
});
function quocHead(k, skin) {
  const hh = k.hh, HELM = '#2b2f38', HOOD = '#171c30', HAIR = '#17141a';
  hh.scale.set(1.09, 1, 1.03); // mặt tròn, đầy
  addFace(k, quocFace());
  k.sph(hh, 0.036, skin, 0, -0.068, 0.252, false).scale.set(1.45, 0.9, 0.7);
  const cap = (col, r, ps, pl, ts, tl, rx = 0, o = true) => put(hh, M(new THREE.SphereGeometry(r, 28, 12, ps, pl, ts, tl), col, { outline: o, ot: 1.03, side: THREE.DoubleSide }), 0, 0, 0, rx);
  // tóc mái thưa lấp ló dưới mũ
  cap(HAIR, 0.279, 0, Math.PI * 2, 0, 1.05, 0, false);
  for (let i = 0; i < 11; i++) { const x = (i - 5) * 0.033; k.cone(hh, 0.019, 0.075 + (i % 3) * 0.012, HAIR, x, 0.112 - (i % 2) * 0.006, 0.258 - x * x * 1.3, Math.PI - 0.12, 0, -x * 1.1, 5); }
  // mũ trùm áo mưa ôm hai bên và sau đầu
  cap(HOOD, 0.317, Math.PI - 0.6, Math.PI + 1.2, 0.85, 1.55);
  // mũ bảo hiểm, lưỡi trai đen, núm trên đỉnh và vài giọt mưa
  cap(HELM, 0.32, 0, Math.PI * 2, 0, 1.08, -0.14);
  put(hh, M(new THREE.CylinderGeometry(0.285, 0.34, 0.09, 24, 1, true, -1.15, 2.3), '#14161d', { side: THREE.DoubleSide }), 0, 0.165, 0.025, -0.08);
  put(hh, M(new THREE.TorusGeometry(0.296, 0.014, 8, 36), '#14161d'), 0, 0.152, -0.008, Math.PI / 2 - 0.14);
  k.cyl(hh, 0.026, 0.032, 0.05, '#14161d', 0, 0.298, 0.135, 0.42);
  for (const [a, t] of [[-0.9, 0.55], [-0.4, 0.82], [0.35, 0.6], [0.85, 0.85], [0.1, 0.32], [-1.6, 0.7], [1.7, 0.55], [2.7, 0.8], [-2.5, 0.5]]) k.sph(hh, 0.009, '#cfe4ff', Math.sin(a) * Math.sin(t) * 0.323, Math.cos(t) * 0.323, Math.cos(a) * Math.sin(t) * 0.323 - 0.045 * Math.sin(t), false);
  // quai mũ vòng dưới cằm
  put(hh, M(new THREE.TorusGeometry(0.272, 0.017, 8, 30, Math.PI), '#0f1118'), 0, 0, 0.075, 0, 0, Math.PI);
  k.box(hh, 0.05, 0.065, 0.03, '#3a404c', 0.235, -0.13, 0.13, 0, 0.6, 0.55, true);
}

// Boss "Anh Thuận": trán cao, tóc cua lấm tấm bạc, mày rậm cau, mắt sâu, mũi to, tai vểnh, râu lún phún
const thuanFace = () => paintFace('thuan', 1.1, (g, path, line) => {
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    const shade = g.createRadialGradient(X(45), 124, 4, X(45), 124, 34); shade.addColorStop(0, 'rgba(70,40,34,0.42)'); shade.addColorStop(1, 'rgba(70,40,34,0)');
    g.fillStyle = shade; g.beginPath(); g.arc(X(45), 124, 34, 0, 7); g.fill(); // hốc mắt sâu
    path([[X(13), 116], [X(38), 96, X(68), 101], [X(80), 111], [X(60), 109, X(42), 111], [X(28), 116, X(17), 123]], '#261a17'); // mày rậm, cau
    path([[X(26), 133], [X(45), 122, X(68), 130], [X(48), 141, X(26), 133]], '#e8dcd4');
    g.save(); g.clip(); g.fillStyle = '#231410'; g.beginPath(); g.arc(X(45), 133, 8.5, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(45) - 3, 130.5, 1.7, 0, 7); g.fill();
    line('#1d100d', 4.5, [X(24), 133], [X(45), 120, X(72), 130]);
    line('rgba(90,50,40,0.75)', 3, [X(24), 122], [X(48), 114, X(72), 123]); // mí sụp
    line('rgba(90,50,40,0.5)', 2.5, [X(27), 144], [X(46), 153, X(68), 141]); // quầng dưới mắt
    line('rgba(105,58,44,0.4)', 3, [X(10), 126], [X(9), 148, X(13), 163]); // sống mũi
    line('rgba(100,52,40,0.85)', 4, [X(18), 164], [X(32), 179, X(16), 186]); // cánh mũi to
    g.fillStyle = 'rgba(70,30,24,0.85)'; g.beginPath(); g.ellipse(X(11), 183, 5.5, 3, s * 0.3, 0, 7); g.fill();
    line('rgba(100,56,42,0.7)', 3, [X(30), 176], [X(48), 192, X(41), 216]); // rãnh mũi má
    line('rgba(90,50,40,0.55)', 2.5, [X(5), 112], [X(8), 101, X(4), 89]); // nếp cau giữa trán
  }
  line('rgba(105,58,44,0.38)', 2.5, [76, 74], [128, 63, 180, 74]); line('rgba(105,58,44,0.32)', 2.5, [86, 56], [128, 47, 170, 56]); // nếp trán
  line('rgba(100,52,40,0.6)', 3, [116, 184], [128, 192, 140, 184]);
  path([[101, 208], [113, 199, 123, 201], [128, 204], [133, 201], [143, 199, 155, 208], [128, 210, 101, 208]], '#8a4f4e');
  path([[102, 209], [128, 211, 154, 209], [146, 222, 128, 221], [110, 222, 102, 209]], '#9c6062');
  line('#4e2626', 3, [99, 212], [128, 204, 157, 212]); // miệng trề xuống
  let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgba(45,35,34,0.5)';
  for (let i = 0; i < 170; i++) { const s = i % 2 ? 1 : -1, d = 4 + rnd() * 30; g.fillRect(128 + s * d, 190 + rnd() * 7 + d * 0.3, 1.3, 1.6); }
  for (let i = 0; i < 160; i++) g.fillRect(94 + rnd() * 68, 227 + rnd() * 22, 1.3, 1.6);
});
function thuanHead(k, skin) {
  const hh = k.hh, HAIR = '#1d1a1e';
  hh.scale.set(0.97, 1.1, 1); // mặt dài
  addFace(k, thuanFace());
  k.sph(hh, 0.038, skin, 0, -0.07, 0.252, false).scale.set(1.35, 1, 0.78);
  for (const s of [-1, 1]) { k.sph(hh, 0.082, skin, s * 0.288, -0.01, -0.005).scale.set(0.45, 1.3, 0.95); k.sph(hh, 0.04, '#9c6450', s * 0.325, -0.01, 0.01, false).scale.set(0.25, 1.3, 0.8); }
  const cap = (col, r, ps, pl, th, rx = 0, o = false) => put(hh, M(new THREE.SphereGeometry(r, 30, 14, ps, pl, 0, th), col, { outline: o, ot: 1.025 }), 0, 0, 0, rx);
  // tóc cua: chân tóc lùi cao, hai bên cạo sát
  cap('#5a4a48', 0.2755, Math.PI - 0.28, Math.PI + 0.56, 1.75);
  cap('#37302f', 0.277, Math.PI - 0.26, Math.PI + 0.52, 1.42);
  cap(HAIR, 0.281, 0, Math.PI * 2, 1.0, -0.5, true);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.026; k.cone(hh, 0.016, 0.05 - Math.abs(i - 3) * 0.007, HAIR, x, 0.238 - x * x, 0.155 - x * x * 0.8, 2.1, 0, -x, 5); } // chỏm giữa trán
  for (let i = 0; i < 60; i++) { const a = i * 2.4, t = 0.12 + (i % 13) * 0.062; const x = Math.sin(a) * Math.sin(t) * 0.284, y = Math.cos(t) * 0.284, z = Math.cos(a) * Math.sin(t) * 0.284; k.sph(hh, 0.0065, i % 3 ? '#8a8890' : '#c9c8d0', x, y * Math.cos(0.5) + z * Math.sin(0.5), z * Math.cos(0.5) - y * Math.sin(0.5), false); }
  // mắt đỏ rực khi tung Ánh Nhìn Chết Người (bình thường ẩn)
  k.fighter.glareEyes = [-1, 1].map((s) => { const e = new THREE.Mesh(G.sph(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff1828' })); e.position.set(s * 0.093, 0.012, 0.272); e.visible = false; hh.add(e); return e; });
}

export const COSTUMES = {
  bossthuan: {
    spec: () => base('#262a38', '#262a38', '#121216', { skin: '#c79277', noHair: true, noFace: true }),
    dress(k) {
      thuanHead(k, '#c79277');
      const tri = (col, w, y0, y1, z0, z1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, y0, z0, 0, y1, z1, w, y0, z0], 3)); g.computeVertexNormals(); put(k.tp, M(g, col, { side: THREE.DoubleSide }), 0, 0, 0); };
      // vest: sơ mi trắng chữ V, cà vạt đỏ, ve áo, cúc, khăn túi, thắt lưng
      tri('#f4f5fa', 0.095, 0.605, 0.25, 0.148, 0.131);
      k.box(k.tp, 0.045, 0.04, 0.02, '#a80c22', 0, 0.555, 0.158); k.box(k.tp, 0.05, 0.26, 0.012, '#c8102a', 0, 0.41, 0.152, -0.045); k.cone(k.tp, 0.036, 0.055, '#c8102a', 0, 0.255, 0.143, Math.PI, 0, 0, 4).scale.z = 0.25;
      for (const s of [-1, 1]) { k.box(k.tp, 0.062, 0.34, 0.018, '#353b4e', s * 0.083, 0.43, 0.153, -0.04, 0, -s * 0.27, true); k.box(k.tp, 0.075, 0.035, 0.02, '#f4f5fa', s * 0.052, 0.6, 0.148, 0, 0, s * 0.5, true); }
      for (const y of [0.18, 0.09]) k.sph(k.tp, 0.017, '#0e0e14', 0.012, y, 0.128, false);
      k.box(k.tp, 0.06, 0.018, 0.012, '#f4f5fa', 0.115, 0.435, 0.145, 0, 0, 0.05);
      k.pads('#262a38', 0.1); k.skirt('#262a38', 0.166, 0.19, 0.17, -0.06); k.wrist('#f4f5fa', -0.245, 0.035);
      k.box(k.body, 0.05, 0.035, 0.012, '#c8a84a', 0, 0.05, 0.135);
    },
  },
  /* ---------- Nhân vật riêng ---------- */
  anhhue: {
    spec: () => base('#e9e6e1', '#2b3346', '#eceae6', { skin: '#cd9678', noHair: true, noFace: true }),
    dress(k) {
      const skin = '#cd9678', ZIP = '#aeaaa4';
      hueHead(k, skin);
      const tri = (col, w, y0, y1, z0, z1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, y0, z0, 0, y1, z1, w, y0, z0], 3)); g.computeVertexNormals(); put(k.tp, M(g, col, { side: THREE.DoubleSide }), 0, 0, 0); };
      // áo thun đỏ cổ chữ V bên trong áo khoác trắng
      tri('#c81f33', 0.115, 0.6, 0.17, 0.146, 0.128);
      tri(skin, 0.05, 0.605, 0.51, 0.15, 0.149);
      for (const s of [-1, 1]) k.box(k.tp, 0.022, 0.45, 0.016, ZIP, s * 0.062, 0.385, 0.143, -0.04, 0, -s * 0.262);
      k.box(k.tp, 0.014, 0.2, 0.014, ZIP, 0, 0.075, 0.119, -0.05); k.box(k.tp, 0.024, 0.065, 0.016, BLACK, 0, 0.145, 0.133);
      // cổ áo dựng, mở phía trước
      put(k.tp, M(new THREE.CylinderGeometry(0.098, 0.125, 0.11, 20, 1, true, 0.85, Math.PI * 2 - 1.7), '#e9e6e1', { side: THREE.DoubleSide }), 0, 0.635, -0.005);
      for (const s of [-1, 1]) k.box(k.tp, 0.07, 0.15, 0.022, '#f4f2ee', s * 0.118, 0.555, 0.138, -0.1, s * 0.3, -s * 0.55, true);
      k.box(k.tp, 0.045, 0.014, 0.012, ZIP, 0.12, 0.4, 0.14, 0, 0, 0.35);
      k.belt('#d6d2cc', 0.07, 0.07, 1.13); k.wrist('#d6d2cc', -0.235, 0.07);
      // cốc bia cầm tay trái (khung xương giữ cốc luôn dựng đứng)
      const cup = new THREE.Group(); put(k.L.hand, cup, 0, 0, 0); k.fighter.upright = cup;
      const glass = (r0, r1, h, col, y, o) => put(cup, M(G.cyl(r0, r1, h, 12), col, o), 0, y, 0.075);
      glass(0.057, 0.047, 0.12, '#e0a21e', 0.025, { outline: true, ot: 1.07 }); glass(0.062, 0.058, 0.05, '#fff6dc', 0.11, { outline: true, ot: 1.07 });
      k.sph(cup, 0.028, '#fff6dc', 0.022, 0.14, 0.085, false);
    },
  },
  anhquoc: {
    spec: () => base('#1f2748', '#1c2038', '#15161c', { skin: '#e9ae90', noHair: true, noFace: true, scale: 1.04 }),
    dress(k) {
      quocHead(k, '#e9ae90');
      // áo mưa: cổ cao, vạt dài, dây rút trước ngực
      k.skirt('#1f2748', 0.175, 0.27, 0.34, -0.13);
      put(k.tp, M(new THREE.CylinderGeometry(0.105, 0.17, 0.13, 20, 1, true), '#171c30', { side: THREE.DoubleSide }), 0, 0.62, 0);
      for (const s of [-1, 1]) { k.box(k.tp, 0.011, 0.22, 0.011, '#d8c8c0', s * 0.05, 0.45, 0.158, -0.08, 0, s * 0.09); k.sph(k.tp, 0.013, '#d8c8c0', s * 0.061, 0.335, 0.153, false); }
      k.box(k.tp, 0.012, 0.5, 0.012, '#4a557c', 0, 0.28, 0.132, -0.05); k.pads('#1f2748', 0.105); k.wrist('#4a557c', -0.235, 0.05); k.sleeve('#1f2748', 0.078);
      for (const [x, y] of [[-0.12, 0.4], [0.1, 0.22], [-0.07, 0.1], [0.13, 0.47]]) k.sph(k.tp, 0.008, '#bcd4ff', x, y, 0.138, false);
    },
  },
  /* ---------- Trinh sát diệt khổng lồ ---------- */
  bladecaptain: {
    spec: () => base('#e8e0cc', '#eceae2', '#3a2214', { sleeve: '#8a6034', shin: '#4a2e1c' }),
    dress(k) {
      for (const s of [-1, 1]) { k.box(k.tp, 0.12, 0.34, 0.03, '#8a6034', s * 0.12, 0.43, 0.126); k.box(k.tp, 0.022, 0.56, 0.026, '#4a2e1c', s * 0.075, 0.3, 0.145); }
      k.box(k.tp, 0.1, 0.16, 0.03, WHITE, 0, 0.5, 0.15); k.tor(k.tp, 0.085, 0.032, WHITE, 0, 0.63, 0, Math.PI / 2);
      k.belt('#4a2e1c', 0.06, 0.06, 1.14); k.gear(); k.cape('#2f5a40', 0.46, 0.84, 0.18);
      k.box(k.tp, 0.1, 0.16, 0.02, WHITE, -0.045, 0.36, -0.23, 0.12, 0, 0.45); k.box(k.tp, 0.1, 0.16, 0.02, '#3a5ab0', 0.045, 0.36, -0.232, 0.12, 0, -0.45);
    },
  },
  titanrage: {
    spec: () => base('#c9886a', '#a8664e', '#8a503e', { skin: '#d9a082', scale: 1.14 }),
    dress(k) {
      for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) k.box(k.tp, 0.11, 0.028, 0.02, '#8a3a30', s * 0.075, 0.3 - i * 0.075, 0.13, 0, 0, s * 0.22); k.sph(k.tp, 0.1, '#d9a082', s * 0.085, 0.45, 0.06).scale.set(1, 0.65, 0.75); }
      k.pads('#c9886a', 0.12); k.belt('#7a4636', 0.08);
      k.box(k.hh, 0.2, 0.065, 0.03, '#f2ecd8', 0, -0.13, 0.245, 0, 0, 0, true); for (let i = -3; i <= 3; i++) k.box(k.hh, 0.006, 0.068, 0.032, '#7a3a30', i * 0.028, -0.13, 0.247);
      for (const s of [-1, 1]) { k.cone(k.hh, 0.045, 0.2, '#d9a082', s * 0.31, 0.03, 0, 0, 0, -s * 1.15, 6); k.box(k.hh, 0.09, 0.02, 0.02, '#3aff8a', s * 0.1, 0.0, 0.272); }
      for (const a of [k.L, k.R]) k.sph(a.hand, 0.092, '#d9a082', 0, 0, 0);
    },
  },
  titanfemale: {
    spec: () => base('#c87866', '#b86456', '#e8d8c0', { skin: '#f0c4a8', scale: 1.12 }),
    dress(k) {
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.box(k.tp, 0.09, 0.016, 0.02, '#8a3436', s * 0.07, 0.42 - i * 0.09, 0.128, 0, 0, s * 0.5); k.box(k.LL.hip, 0.016, 0.34, 0.02, '#8a3436', s * 0.03, -0.22, 0.082); k.box(k.LR.hip, 0.016, 0.34, 0.02, '#8a3436', s * 0.03, -0.22, 0.082); k.box(k.hh, 0.012, 0.09, 0.02, '#c8585a', s * 0.16, -0.09, 0.22, 0, s * 0.5, s * 0.4); }
      // mảnh tinh thể cứng
      for (const a of [k.L, k.R]) k.cyl(a.el, 0.07, 0.075, 0.16, '#a8e8ff', 0, -0.2, 0);
      for (const l of [k.LL, k.LR]) k.cone(l.knee, 0.075, 0.16, '#a8e8ff', 0, 0.03, 0.05, 0.4);
      k.belt('#8a3436', 0.06);
    },
  },

  /* ---------- Võ sĩ khí công ---------- */
  namek: {
    spec: () => base('#6a3a9a', '#6a3a9a', '#8a5a2a', { skin: '#6ab85a', sleeve: '#6ab85a', noHair: true, shin: '#6a3a9a', scale: 1.08 }),
    dress(k) {
      k.pads(WHITE, 0.15); k.cape(WHITE, 0.54, 1.0, 0.1); k.belt('#3a6ab8', 0.12);
      k.sph(k.hh, 0.282, WHITE, 0, 0.07, -0.02).scale.set(1.02, 0.72, 1.02); k.tor(k.hh, 0.268, 0.03, '#6a3a9a', 0, 0.12, -0.01, Math.PI / 2); k.sph(k.hh, 0.05, '#6a3a9a', 0, 0.17, 0.27);
      for (const s of [-1, 1]) { k.cone(k.hh, 0.05, 0.19, '#6ab85a', s * 0.31, 0.02, 0, 0, 0, -s * 1.25, 6); k.cyl(k.hh, 0.012, 0.016, 0.17, '#6ab85a', s * 0.07, 0.32, 0.16, 0.7); k.sph(k.hh, 0.025, '#6ab85a', s * 0.07, 0.385, 0.215); }
      for (const a of [k.L, k.R]) k.cyl(a.el, 0.054, 0.054, 0.07, '#e89aa0', 0, -0.1, 0);
      k.wrist('#c8302a', -0.23, 0.07);
    },
  },
  catgod: {
    spec: () => base('#23233a', '#2a2a52', '#e7b94b', { skin: '#9a6ab0', sleeve: '#9a6ab0', noHair: true, shin: '#2a2a52', scale: 1.04 }),
    dress(k) {
      for (const s of [-1, 1]) { k.cone(k.hh, 0.12, 0.48, '#9a6ab0', s * 0.2, 0.37, -0.01, 0, 0, -s * 0.42, 6); k.cone(k.hh, 0.062, 0.32, '#e8a0b8', s * 0.2, 0.36, 0.045, 0, 0, -s * 0.42, 6); }
      k.tor(k.tp, 0.17, 0.045, GOLD, 0, 0.55, 0, Math.PI / 2 + 0.2); k.box(k.tp, 0.07, 0.28, 0.025, '#3a6ac8', 0, 0.34, 0.14); k.sph(k.tp, 0.035, '#5ae8ff', 0, 0.5, 0.165);
      k.belt(GOLD, 0.08); k.box(k.body, 0.2, 0.46, 0.03, '#3a6ac8', 0, -0.24, 0.14, 0, 0, 0, true); k.box(k.body, 0.06, 0.44, 0.032, GOLD, 0, -0.24, 0.142);
      k.wrist(GOLD, -0.21, 0.14); k.cyl(k.tp, 0.07, 0.07, 0.05, GOLD, 0, 0.65, 0);
    },
  },
  monk: {
    spec: (p) => base('#f07a1e', '#f07a1e', '#2a3a8a', { sleeve: p.skin, shin: '#f07a1e', noHair: true, scale: 0.86 }),
    dress(k) {
      for (let i = 0; i < 6; i++) k.sph(k.hh, 0.016, '#a86a50', -0.045 + (i % 2) * 0.09, 0.22 - Math.floor(i / 2) * 0.043, 0.19 + Math.floor(i / 2) * 0.042, false);
      for (const s of [-1, 1]) k.box(k.tp, 0.07, 0.2, 0.022, '#2a3a8a', s * 0.045, 0.54, 0.128, 0, 0, s * 0.42);
      k.belt('#2a3a8a', 0.12); k.box(k.body, 0.07, 0.22, 0.03, '#2a3a8a', -0.09, -0.11, 0.14, 0, 0, -0.25);
      k.cyl(k.tp, 0.062, 0.062, 0.015, WHITE, -0.09, 0.4, 0.136, Math.PI / 2, 0, 0, false); k.wrist('#2a3a8a');
    },
  },
  scholar: {
    spec: (p) => base('#5a3a9a', '#5a3a9a', '#7a4a2a', { sleeve: p.skin, shin: '#5a3a9a' }),
    dress(k) {
      k.belt('#c8302a', 0.12); k.box(k.body, 0.08, 0.3, 0.03, '#c8302a', 0.11, -0.15, 0.14, 0, 0, 0.18);
      for (const s of [-1, 1]) k.box(k.tp, 0.07, 0.22, 0.022, '#c8302a', s * 0.05, 0.53, 0.128, 0, 0, s * 0.45);
      k.wrist('#c8302a', -0.23, 0.1); k.pads('#5a3a9a', 0.095);
      k.cone(k.hh, 0.05, 0.3, '#17151d', 0.03, 0.28, 0.2, 1.5, 0, -0.35, 5);
    },
  },

  /* ---------- Hải tặc ---------- */
  reindeer: {
    spec: () => base('#9a6a42', '#c04a6a', '#4a3022', { skin: '#b98258', sleeveShort: true, shin: '#9a6a42', noHair: true, scale: 0.74 }),
    dress(k) {
      k.cyl(k.hh, 0.25, 0.28, 0.27, '#ee6a8a', 0, 0.34, -0.02); k.sph(k.hh, 0.25, '#ee6a8a', 0, 0.47, -0.02).scale.y = 0.45; k.cyl(k.hh, 0.42, 0.42, 0.04, '#ee6a8a', 0, 0.21, -0.02);
      for (const a of [0.78, -0.78]) k.box(k.hh, 0.22, 0.055, 0.02, WHITE, 0, 0.35, 0.262, 0, 0, a);
      for (const s of [-1, 1]) { k.cyl(k.hh, 0.032, 0.04, 0.34, '#7a4a2a', s * 0.38, 0.38, -0.02, 0, 0, -s * 0.75); k.cyl(k.hh, 0.022, 0.028, 0.18, '#7a4a2a', s * 0.46, 0.55, -0.02, 0, 0, s * 0.2); k.cyl(k.hh, 0.022, 0.028, 0.16, '#7a4a2a', s * 0.53, 0.43, -0.02, 0, 0, -s * 1.3); k.cone(k.hh, 0.07, 0.18, '#b98258', s * 0.3, 0.13, 0, 0, 0, -s * 1.1, 6); }
      k.sph(k.hh, 0.11, '#e8caa0', 0, -0.1, 0.2).scale.set(1.15, 0.75, 0.9); k.sph(k.hh, 0.048, '#3a6ac8', 0, -0.065, 0.3);
      k.belt('#c04a6a', 0.14);
    },
  },
  navigator: {
    spec: (p) => base(WHITE, '#3a6ab8', '#c9823a', { sleeve: p.skin, shin: p.f ? p.skin : '#3a6ab8' }),
    dress(k, p) {
      for (let i = 0; i < 4; i++) k.cyl(k.tp, 0.178 - i * 0.012, 0.174 - i * 0.012, 0.035, '#3a8ad8', 0, 0.53 - i * 0.1, 0, 0, 0, 0, false).scale.z = 0.66;
      k.belt('#8a5a2a', 0.07); k.sph(k.body, 0.028, GOLD, 0, 0.04, 0.15);
      k.tor(k.L.el, 0.065, 0.02, GOLD, 0, -0.22, 0, Math.PI / 2); k.cyl(k.L.sh, 0.062, 0.062, 0.07, '#3a6ab8', 0, -0.16, 0);
      const staff = new THREE.Group(); put(k.tp, staff, 0, 0.24, -0.19, 0, 0, 0.75);
      for (let i = 0; i < 3; i++) k.cyl(staff, 0.024, 0.024, 0.34, i % 2 ? '#5ac8ff' : '#e8f4ff', 0, -0.36 + i * 0.36, 0);
      k.sph(staff, 0.055, '#ffd24a', 0, 0.57, 0);
    },
  },
  cook: {
    spec: () => base('#1b1b24', '#1b1b24', '#101014'),
    dress(k) {
      k.box(k.tp, 0.12, 0.34, 0.022, '#4a8ad8', 0, 0.42, 0.128); k.box(k.tp, 0.042, 0.28, 0.026, BLACK, 0, 0.4, 0.138, 0, 0, 0, true);
      for (const s of [-1, 1]) k.box(k.tp, 0.055, 0.34, 0.028, '#2c2c3a', s * 0.085, 0.43, 0.13, 0, 0, s * 0.2);
      for (let i = 0; i < 2; i++) k.sph(k.tp, 0.016, GOLD, 0.05, 0.18 + i * 0.09, 0.14, false);
      k.belt('#2c2c3a', 0.05, 0.03, 1.1); k.box(k.hh, 0.11, 0.014, 0.014, '#e8e0d0', 0.09, -0.16, 0.3, 0, -0.35, -0.15);
      k.box(k.hh, 0.13, 0.2, 0.05, '#f5d04c', 0.11, 0.07, 0.25, -0.1, 0.3, -0.35, true);
    },
  },

  /* ---------- Nhẫn giả ---------- */
  avenger: {
    spec: () => base('#e8e8f0', '#2a2a4a', '#2a2a4a', { sleeveShort: true, shin: WHITE }),
    dress(k) {
      k.tor(k.tp, 0.095, 0.04, '#2a3a6a', 0, 0.62, 0, Math.PI / 2); k.box(k.tp, 0.11, 0.24, 0.022, '#d9a888', 0, 0.52, 0.126, 0, 0, 0);
      k.tor(k.body, k.br * 1.28, 0.045, '#7a4ac0', 0, 0.05, 0, Math.PI / 2).scale.y = 0.72; k.tor(k.body, 0.08, 0.032, '#7a4ac0', 0, 0.06, -0.19);
      k.skirt('#2a2a4a', 0.18, 0.25, 0.3, -0.14); k.wrist('#2a2a4a', -0.2, 0.16); k.headband('#2a3a6a', true);
      k.katana('#7a4ac0', '#d8d8e0', -0.05, 0.08, -1.45);
    },
  },
  crowcloak: {
    spec: () => base('#16141c', '#16141c', '#16141c', { skirt: { c: '#16141c', r0: 0.19, r1: 0.34, h: 0.74, y: -0.34 } }),
    dress(k) {
      const cloud = (par, x, y, z, s) => { for (const [dx, dy, r] of [[0, 0, 0.055], [0.055, -0.008, 0.04], [-0.055, -0.008, 0.04]]) { k.sph(par, r * s, WHITE, x + dx * s, y + dy * s, z, false).scale.z = 0.25; k.sph(par, r * s * 0.78, '#c81e28', x + dx * s, y + dy * s, z + Math.sign(z) * 0.014, false).scale.z = 0.25; } };
      cloud(k.tp, 0.07, 0.32, 0.135, 1); cloud(k.tp, -0.05, 0.4, -0.14, 1.2); cloud(k.body, -0.11, -0.3, 0.27, 1.1); cloud(k.body, 0.12, -0.45, -0.3, 1.1);
      k.sleeve('#16141c', 0.105); k.cyl(k.tp, 0.105, 0.15, 0.18, '#16141c', 0, 0.67, -0.02); k.tor(k.tp, 0.105, 0.016, '#c81e28', 0, 0.76, -0.02, Math.PI / 2);
      k.headband('#2a3a6a', true); k.box(k.hh, 0.2, 0.012, 0.028, DARK, 0, 0.13, 0.283, 0, 0, 0.12);
      for (const s of [-1, 1]) k.box(k.hh, 0.012, 0.1, 0.012, '#7a4a44', s * 0.075, -0.09, 0.262, 0, 0, s * 0.35);
    },
  },
  medic: {
    spec: (p) => base('#c8303a', '#26262e', '#26262e', { sleeve: p.skin, leg: p.skin, shin: '#26262e', skirt: { c: '#e89aa8', r0: 0.17, r1: 0.3, h: 0.28 } }),
    dress(k) {
      k.headband('#c8303a', true); k.box(k.tp, 0.025, 0.5, 0.026, WHITE, 0, 0.32, 0.136);
      k.tor(k.tp, 0.09, 0.03, '#c8303a', 0, 0.63, 0, Math.PI / 2); k.tor(k.tp, 0.075, 0.016, WHITE, 0, 0.36, -0.145);
      k.wrist('#26262e', -0.24, 0.1); for (const a of [k.L, k.R]) k.sph(a.hand, 0.07, '#26262e', 0, 0, 0);
      k.sph(k.hh, 0.028, '#8a4ac0', 0, 0.2, 0.255, false);
    },
  },
  copyninja: {
    spec: () => base('#2a2e4a', '#2a2e4a', '#2a2e4a'),
    dress(k) {
      k.box(k.tp, 0.36, 0.42, 0.05, '#5a7a52', 0, 0.36, 0.118, 0, 0, 0, true); k.box(k.tp, 0.38, 0.42, 0.05, '#5a7a52', 0, 0.36, -0.118, 0, 0, 0, true);
      for (const s of [-1, 1]) k.box(k.tp, 0.12, 0.13, 0.03, '#4a6644', s * 0.095, 0.27, 0.155, 0, 0, 0, true);
      k.tor(k.tp, 0.1, 0.045, '#5a7a52', 0, 0.62, 0, Math.PI / 2); k.pads('#5a7a52', 0.095);
      put(k.hh, new THREE.Mesh(new THREE.SphereGeometry(0.278, 20, 8, 0, Math.PI * 2, 1.58, 0.75), new THREE.MeshBasicMaterial({ color: '#22243a' })), 0, 0, 0);
      k.headband('#2a3a6a', false); k.box(k.hh, 0.15, 0.1, 0.025, STEEL, -0.095, 0.045, 0.27, 0, -0.3, 0.5, true); k.box(k.hh, 0.3, 0.05, 0.03, '#2a3a6a', -0.02, 0.07, 0.262, 0, 0, 0.5);
      k.wrist('#4a4e66', -0.2, 0.14);
    },
  },

  /* ---------- Kiếm sĩ diệt quỷ ---------- */
  waterblade: {
    spec: () => base('#23232c', '#23232c', '#c9a06a', { shin: '#e8e4d8' }),
    dress(k) {
      k.haori('#2a8a62');
      const check = (par, x0, y0, z, nx, ny) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 2 === 0) k.box(par, 0.07, 0.08, 0.012, BLACK, x0 + i * 0.07, y0 - j * 0.08, z); };
      check(k.tp, -0.165, 0.54, -0.162, 6, 7); check(k.body, -0.165, -0.08, -0.168, 6, 4);
      for (const s of [-1, 1]) check(k.tp, s * 0.095, 0.54, 0.15, 2, 7);
      k.belt(WHITE, 0.08, 0.05, 1.2); k.box(k.hh, 0.075, 0.05, 0.012, '#a8342a', -0.12, 0.13, 0.236, 0, -0.45, 0.4);
      for (const s of [-1, 1]) { k.box(k.hh, 0.055, 0.11, 0.012, WHITE, s * 0.3, -0.13, 0.02, 0, s * 1.2, 0, true); k.sph(k.hh, 0.019, '#d8302a', s * 0.31, -0.115, 0.022, false); }
      k.katana(BLACK, '#2a2a34');
    },
  },
  boar: {
    spec: (p) => base(p.skin, '#3a4a7a', '#7a5a3a', { sleeve: p.skin, shin: '#8a6a48', noHair: true, noFace: true }),
    dress(k, p) {
      k.sph(k.hh, 0.315, '#8a7a6e', 0, 0.02, 0).scale.set(1.04, 1.02, 1);
      k.cyl(k.hh, 0.13, 0.15, 0.16, '#b0968a', 0, -0.07, 0.3, Math.PI / 2); k.cyl(k.hh, 0.125, 0.125, 0.02, '#d8a8a0', 0, -0.07, 0.385, Math.PI / 2);
      for (const s of [-1, 1]) { k.sph(k.hh, 0.025, '#4a2a2a', s * 0.045, -0.07, 0.398, false); k.cone(k.hh, 0.03, 0.17, '#f4ecd8', s * 0.16, -0.11, 0.31, 0.45, 0, -s * 0.45, 6); k.sph(k.hh, 0.052, WHITE, s * 0.14, 0.09, 0.265); k.sph(k.hh, 0.028, '#2a8aa8', s * 0.14, 0.09, 0.31, false); k.cone(k.hh, 0.11, 0.26, '#6a5a50', s * 0.23, 0.32, -0.02, 0, 0, -s * 0.55, 5); }
      for (const s of [-1, 1]) k.sph(k.tp, 0.095, p.skin, s * 0.08, 0.45, 0.06).scale.set(1, 0.65, 0.75);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.cone(k.body, 0.065, 0.2, '#9a8a7a', Math.sin(a) * (k.br + 0.03), -0.08, Math.cos(a) * (k.br + 0.0) * 0.8, Math.PI + Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25, 5); }
      k.wrist('#9a8a7a', -0.23, 0.08); k.katana('#8a8a92', '#b8c0cc', 0.2, 0.0, -1.0); k.katana('#8a8a92', '#b8c0cc', -0.2, 0.0, -1.0);
    },
  },
  thunder: {
    spec: () => base('#2a2a34', '#2a2a34', '#c9a06a', { shin: '#e8e4d8' }),
    dress(k) {
      k.haori('#f5b82a');
      for (const [x, y, z, par] of [[0.12, 0.48, 0.152, 'tp'], [-0.14, 0.3, 0.152, 'tp'], [0.13, 0.12, 0.152, 'tp'], [-0.1, 0.46, -0.162, 'tp'], [0.1, 0.24, -0.162, 'tp'], [-0.02, 0.1, -0.162, 'tp'], [-0.14, -0.2, 0.142, 'body'], [0.1, -0.26, -0.166, 'body'], [-0.1, -0.36, -0.17, 'body']]) put(k[par], M(G.cone(0.042, 0.062, 3), WHITE, { outline: false }), x, y, z).scale.z = 0.15;
      k.belt(WHITE, 0.08, 0.05, 1.2); k.katana(WHITE, '#f5e8c8');
    },
  },
  flamepillar: {
    spec: () => base('#23232c', '#23232c', '#c9a06a', { shin: '#e8b84a', scale: 1.07 }),
    dress(k) {
      k.haori('#f6f2e8');
      for (let i = 0; i < 7; i++) { const x = -0.18 + i * 0.06, h = 0.17 + (i % 2) * 0.1; k.cone(k.body, 0.045, h, '#f0501a', x, -0.43 + h / 2, -0.165, 0.08, 0, 0, 4).scale.z = 0.3; k.cone(k.body, 0.026, h * 0.6, '#ffc02a', x, -0.43 + h * 0.3, -0.19, 0.08, 0, 0, 4).scale.z = 0.3; }
      for (const s of [-1, 1]) k.cone(k.body, 0.05, 0.2, '#f0501a', s * 0.15, -0.33, 0.142, 0, 0, 0, 4).scale.z = 0.25;
      k.belt(WHITE, 0.08, 0.05, 1.2); k.katana(RED, '#8a1a1a');
      k.spikes('#f5c02a', 12, 0.07, 0.3, 0.16, false); for (const s of [-1, 1]) { k.cone(k.hh, 0.075, 0.45, '#f5c02a', s * 0.27, -0.12, 0.03, Math.PI, 0, s * 0.2, 5); k.cone(k.hh, 0.045, 0.2, '#e8401a', s * 0.3, -0.33, 0.03, Math.PI, 0, s * 0.2, 5); k.cone(k.hh, 0.03, 0.2, '#e8401a', s * 0.1, 0.34, 0.08, 0.2, 0, -s * 0.4, 5); }
    },
  },
  demongirl: {
    spec: () => base('#f2a8bc', '#f2a8bc', '#c9a06a', { shin: '#2a2a34', skirt: { c: '#f2a8bc', r0: 0.17, r1: 0.3, h: 0.5, y: -0.24 } }),
    dress(k, p) {
      k.haori('#3a2a2c'); k.belt('#e8603a', 0.15, 0.08, 1.24);
      for (let i = 0; i < 4; i++) k.box(k.body, 0.035, 0.035, 0.02, WHITE, -0.09 + i * 0.06, 0.08, 0.19, 0, 0, Math.PI / 4);
      k.cyl(k.hh, 0.04, 0.04, 0.25, '#7ab04a', 0, -0.13, 0.285, 0, 0, Math.PI / 2); for (const s of [-1, 0, 1]) k.tor(k.hh, 0.042, 0.008, '#4a7a2a', s * 0.07, -0.13, 0.285, 0, Math.PI / 2, 0);
      for (const s of [-1, 1]) k.box(k.hh, 0.18, 0.018, 0.014, '#c8303a', s * 0.2, -0.13, 0.21, 0, s * 0.75, 0);
      k.box(k.hh, 0.1, 0.09, 0.03, '#f27aa0', 0.2, 0.16, 0.17, 0, 0.7, 0.5, true);
      for (const [x, y] of [[-0.18, -0.26], [0.18, -0.26], [0, -0.34]]) k.cone(k.hh, 0.075, 0.24, '#e8661a', x, y - 0.12, -0.2, Math.PI + 0.15, 0, 0, 6);
    },
  },
};

export function dressCostume(id, ctx, p) { const c = COSTUMES[id]; if (c) c.dress(kit(ctx), p); }
