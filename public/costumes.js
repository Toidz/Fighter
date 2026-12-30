// Trang phục cosplay: màu cơ bản (spec) và chi tiết gắn thêm (dress).
// spec.skin: ép màu da; spec.noHair: không dựng tóc; spec.noFace: không vẽ mặt; spec.scale: cỡ người.
import * as THREE from 'three';
import { M, G, geo, put, headGeo, canvasTex, toon, outlined } from './gfx.js';
import { leafBand, ninBand, ninMaskOn, lock as hairLock } from './heads.js';
import { attackTitan, warmAttackTitan } from './attacktitan.js';

const GOLD = '#e7b94b', DARK = '#2e2a36', STEEL = '#d4dde8', IRON = '#59606b', RED = '#c9382f', WHITE = '#f4f4f8', BLACK = '#17161d';

// bộ công cụ gắn chi tiết: toạ độ như character.js (mặt trước là +Z)
function kit(c) {
  const { tp, body, hh, f, br, shape } = c, fighter = c.fighter;
  const sx = f ? 0.235 : 0.285;
  const k = {
    sx, fighter, shape, tp, body, hh, f, br, R: fighter.R, L: fighter.L, LR: fighter.LR, LL: fighter.LL,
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
    headband: (cloth, plate, tilt = 0) => { put(hh, M(G.tor(0.272, 0.034, 28), cloth, { outline: true, ot: 1.2 }), 0, 0.13, 0, Math.PI / 2, tilt, 0).scale.x = 0.955; if (plate) k.box(hh, 0.17, 0.08, 0.025, STEEL, 0, 0.13, 0.278, 0, 0, tilt, true); },
    katana: (grip, sheath, x = 0.21, y = 0.04, rx = 1.05, z = 0.02, rz = -0.1) => { const g = new THREE.Group(); put(body, g, x, y, z, rx, 0, rz); k.box(g, 0.035, 0.74, 0.05, sheath, 0, -0.3, 0, 0, 0, 0, true); k.cyl(g, 0.05, 0.05, 0.025, GOLD, 0, 0.08, 0); k.cyl(g, 0.024, 0.024, 0.24, grip, 0, 0.21, 0); },
    gear: () => { for (const s of [-1, 1]) { k.box(body, 0.065, 0.15, 0.46, '#8a929e', s * (br + 0.085), -0.22, -0.1, -0.42, 0, 0, true); k.box(body, 0.072, 0.02, 0.4, '#5a626e', s * (br + 0.085), -0.16, -0.08, -0.42); k.cyl(body, 0.04, 0.04, 0.2, IRON, s * 0.06, 0.02, -0.16, 0, 0, Math.PI / 2); } },
    haori: (col) => { for (const s of [-1, 1]) k.box(tp, 0.12, 0.62, 0.035, col, s * 0.13, 0.28, 0.128, 0, 0, s * 0.05, true); k.box(tp, 0.42, 0.64, 0.035, col, 0, 0.28, -0.138, 0, 0, 0, true); for (const s of [-1, 1]) k.box(body, 0.13, 0.42, 0.035, col, s * 0.14, -0.22, 0.118, 0, 0, s * 0.08, true); k.box(body, 0.42, 0.44, 0.035, col, 0, -0.22, -0.135, 0.08, 0, 0, true); k.sleeve(col); },
    spikes: (col, n, r, len, y = 0.2, back = true) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (!back && Math.cos(a) < -0.2) continue; k.cone(hh, r, len, col, Math.sin(a) * 0.2, y, Math.cos(a) * 0.17 - 0.03, Math.cos(a) * 0.7 - 0.15, 0, -Math.sin(a) * 0.8, 5); } },
  };
  return k;
}

// kỵ sĩ bóng tối (Igris / Bellion): giáp ngực vân sáng, giáp vai gai, mũ giáp khe mắt sáng, chùm lông đỏ (Igris) hoặc sừng cao (Bellion), áo choàng bay
function shadowKnight(k, o) {
  const { glow: GL, dark: DK, dark2: DK2 } = o, tp = k.tp, hh = k.hh, body = k.body;
  const vein = (par, w, h, x, y, z, rz = 0) => put(par, M(G.box(w, h, 0.012), GL, { emissive: GL, outline: false, cast: false }), x, y, z, 0, 0, rz);
  // giáp ngực: vân sáng hình chữ V xếp lớp
  put(tp, M(G.cyl(0.24, 0.17, 0.4, 16), DK2, { outline: true, ot: 1.04 }), 0, 0.42, 0.01).scale.z = 0.7;
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) vein(tp, 0.012, 0.12, s * (0.03 + i * 0.012), 0.5 - i * 0.07, 0.15, s * 0.9);
  vein(tp, 0.012, 0.3, 0, 0.36, 0.152);
  // giáp vai gai nhọn
  for (const s of [-1, 1]) {
    put(tp, M(G.sph(0.15, 12, 9), DK2, { outline: true }), s * 0.31, 0.6, 0).scale.set(1.2, 0.8, 1.15);
    for (let i = 0; i < 3; i++) k.cone(tp, 0.035, 0.26 - i * 0.05, DK, s * (0.32 + i * 0.04), 0.7, -0.06 + i * 0.06, -0.2, 0, -s * (0.35 + i * 0.3), 5);
    vein(tp, 0.1, 0.012, s * 0.31, 0.58, 0.14, s * 0.25);
  }
  // găng giáp, giáp gối, ủng giáp
  for (const a of [k.L, k.R]) { put(a.el, M(G.cyl(0.078, 0.066, 0.22, 12), DK2, { outline: true }), 0, -0.18, 0); vein(a.el, 0.012, 0.14, 0, -0.18, 0.075); put(a.hand, M(G.sph(0.068, 10, 8), DK, { outline: true }), 0, 0, 0); k.cone(a.el, 0.025, 0.14, DK, 0, -0.1, -0.08, 2.4, 0, 0, 4); }
  for (const lg of [k.LL, k.LR]) { k.cone(lg.knee, 0.045, 0.14, DK2, 0, 0.02, 0.1, 1.2, 0, 0, 5); put(lg.knee, M(G.cyl(0.088, 0.08, 0.3, 12), DK2, { outline: true }), 0, -0.28, 0); vein(lg.knee, 0.012, 0.22, 0, -0.27, 0.088); }
  k.belt(DK2, 0.08, 0.04, 1.18); for (const s of [-1, 1]) k.box(body, 0.14, 0.26, 0.03, DK2, s * 0.12, -0.14, 0.1, 0.1, 0, s * 0.12, true);
  // mũ giáp kín: khe mắt sáng, sống mũ
  put(hh, M(G.sph(0.305, 18, 14), DK2, { outline: true, ot: 1.04 }), 0, 0.03, 0).scale.set(1, 1.08, 1.05);
  put(hh, M(G.box(0.24, 0.03, 0.02), GL, { emissive: GL, outline: false }), 0, 0.03, 0.3);
  put(hh, M(G.box(0.03, 0.14, 0.02), GL, { emissive: GL, outline: false }), 0, -0.06, 0.3);
  k.box(hh, 0.03, 0.12, 0.42, DK, 0, 0.3, -0.02, 0, 0, 0, true);
  if (o.plume && !o.bigPlume) { // chùm lông đỏ dài mọc từ đỉnh mũ, buông ra sau lưng
    const pm = new THREE.MeshLambertMaterial({ color: o.plume, emissive: '#3a0402' });
    for (const [dx, sc] of [[0, 1], [-0.05, 0.8], [0.05, 0.85]]) {
      const cv = new THREE.CatmullRomCurve3([[dx, 0.34, 0.08], [dx, 0.52, -0.12], [dx * 2, 0.42, -0.42], [dx * 3, 0.05, -0.62], [dx * 4, -0.4, -0.66]].map((v) => new THREE.Vector3(...v)));
      const tb = new THREE.Mesh(new THREE.TubeGeometry(cv, 24, 0.055 * sc, 7, false), pm); tb.castShadow = true; hh.add(outlined(tb, 1.08));
    }
  }
  if (o.horns) { // sừng cao cong ngược + mào gai giữa
    for (const s of [-1, 1]) { const cv = new THREE.CatmullRomCurve3([[s * 0.2, 0.16, 0], [s * 0.36, 0.26, -0.04], [s * 0.46, 0.44, -0.1], [s * 0.44, 0.6, -0.2]].map((v) => new THREE.Vector3(...v))); hh.add(outlined(new THREE.Mesh(new THREE.TubeGeometry(cv, 16, 0.05, 6, false), new THREE.MeshLambertMaterial({ color: DK })), 1.1)); }
    k.cone(hh, 0.06, 0.5, DK, 0, 0.52, 0, -0.15, 0, 0, 5);
  }
  if (o.dots) for (const [par, x, y, z] of [[tp, 0.12, 0.55, 0.16], [tp, -0.12, 0.55, 0.16], [tp, 0.16, 0.36, 0.13], [tp, -0.16, 0.36, 0.13], [tp, 0.3, 0.6, 0.14], [tp, -0.3, 0.6, 0.14], [tp, 0, 0.22, 0.13], [hh, 0.1, 0.16, 0.27], [hh, -0.1, 0.16, 0.27]])
    put(par, M(G.sph(0.022, 8, 6), o.dots, { emissive: o.dots, outline: false, cast: false }), x, y, z);
  // áo choàng rách bay sau lưng (character.js cập nhật từng khung hình)
  const h = o.capeH || 1.1, geom = new THREE.PlaneGeometry(o.capeW || 0.55, h, o.capeW ? 18 : 8, 12); geom.translate(0, -h / 2, 0);
  const pos = geom.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), x = pos.getX(i); if (y < -h * 0.7) pos.setY(i, y + Math.abs(Math.sin(x * (o.capeW ? 23 : 37))) * (o.capeW ? 0.42 : 0.2)); }
  const cape = M(geom, o.cape, { side: THREE.DoubleSide }); cape.position.set(0, 0.58, -0.18); cape.frustumCulled = false; tp.add(cape);
  k.fighter.cape = { mesh: cape, h, lift: 0, base: Float32Array.from(pos.array) };
}

// ống cong thon dần từ r0 về r1 (sừng, lông mũ, vuốt, tua gai) – đường đi qua các điểm pts
function taper(key, pts, r0, r1, seg = 14, rad = 6) {
  return geo('tp' + key, () => {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, seg, 1, rad, false), a = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) { cv.getPointAt(i / seg, c); const r = r0 + (r1 - r0) * i / seg; for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; v.fromBufferAttribute(a, n).sub(c).multiplyScalar(r).add(c); a.setXYZ(n, v.x, v.y, v.z); } }
    g.computeVertexNormals(); return g;
  });
}
// vân sáng trên giáp: các dải mảnh nhọn hai đầu ôm theo mặt giáp, gộp thành một lưới. lines: [bề rộng, [x,y,z], …]
function veins(par, key, col, lines) {
  const g = geo('vn' + key, () => {
    const P = [], side = new THREE.Vector3(), nor = new THREE.Vector3();
    for (const [w, ...pts] of lines) {
      const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = Math.max(6, pts.length * 4), L = [], R = [];
      for (let i = 0; i <= n; i++) { const u = i / n, c = cv.getPoint(u), t = cv.getTangent(u); nor.set(c.x, 0, c.z).normalize(); side.crossVectors(t, nor).normalize().multiplyScalar(w * (0.12 + Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.88) / 2); L.push(c.clone().add(side)); R.push(c.clone().sub(side)); }
      for (let i = 0; i < n; i++) for (const q of [L[i], R[i], L[i + 1], R[i], R[i + 1], L[i + 1]]) P.push(q.x, q.y, q.z);
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return b;
  });
  return put(par, new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })), 0, 0, 0);
}
const onTube = (r, kz = 1, dz = 0) => (a, y, k = 1) => [Math.sin(a) * r * k, y, Math.cos(a) * r * kz * k + dz];       // điểm trên ống tròn quanh trục Y
const chestAt = (a, y) => { const r = 0.186 + 0.07 * (y - 0.22) / 0.4; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.7 + 0.01]; }; // điểm trên giáp ngực của shadowKnight
// lửa bóng tối: cụm lưỡi lửa cong nhọn, lay động theo fighter.sways
function shadowFlame(k, par, x, y, z, s, col = '#4ac0ff', n = 5) {
  const g = put(par, new THREE.Group(), x, y, z), m1 = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false }), m2 = new THREE.MeshBasicMaterial({ color: '#d4f6ff', transparent: true, opacity: 0.75, depthWrite: false });
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, d = i % 2 ? 1 : 0.7, ge = taper('fl' + (i % 3), [[0, 0, 0], [[0.05, 0.14, 0], [-0.04, 0.16, 0], [0.03, 0.12, 0]][i % 3], [[-0.03, 0.3, 0], [0.05, 0.3, 0], [-0.05, 0.26, 0]][i % 3], [[0.05, 0.46, 0], [-0.02, 0.44, 0], [0.02, 0.4, 0]][i % 3]], 0.085, 0.004, 10, 6), r = 0.11; for (const [mt, q] of [[m1, 1], [m2, 0.5]]) { const o = put(g, new THREE.Mesh(ge, mt), Math.sin(a) * r, 0, Math.cos(a) * r, Math.cos(a) * 0.25, a, 0); o.scale.setScalar(d * q); } }
  g.scale.setScalar(s); (k.fighter.sways = k.fighter.sways || []).push({ g, amp: 0.13, ph: k.fighter.sways.length * 1.3 }); return g;
}
// lính bóng tối: hiệp sĩ giáp đen, mảng nứt sáng xanh, khe mắt sáng, lửa bóng tối trên đầu và vai. big: lính khiên thịt có sừng
function shadowSoldier(k, big) {
  const DK = '#0c0f1a', DK2 = '#171c2c', GL = '#a4ecff', tp = k.tp, hh = k.hh, body = k.body, w = big ? 1.25 : 1;
  put(tp, M(G.cyl(0.24, 0.17, 0.4, 16), DK2, { outline: true, ot: 1.04 }), 0, 0.42, 0.01).scale.set(w > 1 ? 1.08 : 1, 1, w > 1 ? 0.85 : 0.7);
  const C = big ? (a, y) => { const p = chestAt(a, y); return [p[0] * 1.09, y, p[2] * 1.22]; } : chestAt, both = (fn) => [-1, 1].flatMap(fn);
  veins(tp, 'soCh' + (big ? 1 : 0), GL, both((s) => [[0.05, C(s * 1.3, 0.5), C(s * 0.8, 0.43), C(s * 0.3, 0.48), C(0, 0.42)], [0.026, C(s * 1.1, 0.58), C(s * 0.6, 0.55), C(s * 0.25, 0.59)], [0.045, C(s * 1.5, 0.36), C(s * 0.9, 0.33), C(s * 0.5, 0.26)], [0.022, C(s * 0.4, 0.38), C(s * 0.2, 0.3), C(s * 0.35, 0.24)], [0.018, C(s * 0.8, 0.43), C(s * 0.75, 0.36), C(s * 0.9, 0.33)]]));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) put(tp, M(G.sph(0.135, 12, 8), i % 2 ? DK2 : DK, { outline: true }), s * (0.31 + i * 0.012) * (big ? 1.08 : 1), 0.64 - i * 0.07, 0).scale.set((1.15 - i * 0.08) * w, 0.5, (1.15 - i * 0.05) * w);
    veins(tp, 'soSh' + s + (big ? 1 : 0), GL, [[0.028, [s * 0.24 * w, 0.68, 0.11 * w], [s * 0.33 * w, 0.66, 0.152 * w], [s * 0.42 * w, 0.6, 0.1 * w]], [0.022, [s * 0.27 * w, 0.56, 0.14 * w], [s * 0.36 * w, 0.53, 0.15 * w], [s * 0.42 * w, 0.48, 0.08 * w]]]);
    shadowFlame(k, tp, s * 0.33 * w, 0.68, -0.05, big ? 0.85 : 0.55);
  }
  const AR = onTube(0.08), LG = onTube(0.094), TH = onTube(0.108);
  for (const [i, a] of [k.L, k.R].entries()) { put(a.el, M(G.cyl(0.082, 0.066, 0.23, 12), DK2, { outline: true }), 0, -0.17, 0); put(a.hand, M(G.sph(0.07, 10, 8), DK, { outline: true }), 0, 0, 0); veins(a.el, 'soAr' + i, GL, [[0.024, AR(-0.5, -0.07), AR(0.3, -0.13), AR(-0.2, -0.2), AR(0.4, -0.26)], [0.018, AR(1.4, -0.08), AR(1.0, -0.17), AR(1.5, -0.25)]]); a.sh.scale.set(w, 1, w); }
  for (const lg of [k.LL, k.LR]) { put(lg.hip, M(G.cyl(0.105, 0.092, 0.3, 12), DK2, { outline: true }), 0, -0.22, 0); put(lg.knee, M(G.cyl(0.092, 0.08, 0.3, 12), DK2, { outline: true }), 0, -0.28, 0); k.cone(lg.knee, 0.05, 0.13, DK, 0, 0.02, 0.09, 1.1, 0, 0, 5);
    veins(lg.hip, 'soTh', GL, [[0.026, TH(-0.6, -0.08), TH(0.1, -0.2), TH(-0.3, -0.35)], [0.018, TH(0.7, -0.12), TH(0.4, -0.26), TH(0.8, -0.36)]]); veins(lg.knee, 'soLg', GL, [[0.024, LG(-0.4, -0.14), LG(0.2, -0.22), LG(-0.2, -0.3), LG(0.2, -0.4)]]); }
  k.belt(DK2, 0.09, 0.04, 1.2); for (const s of [-1, 1]) k.box(body, 0.14, 0.24, 0.03, DK2, s * 0.12, -0.13, 0.11, 0.1, 0, s * 0.12, true);
  // mũ giáp trụ, khe mắt dài sáng, sống mũ
  put(hh, M(G.sph(0.31, 18, 14), DK2, { outline: true, ot: 1.04 }), 0, 0.03, 0).scale.set(0.98, 1.1, 1.05); put(hh, M(G.cone(0.2, 0.26, 6), DK2, { outline: true }), 0, -0.14, 0.12, Math.PI - 0.2);
  veins(hh, 'soEye', '#e8fbff', [[0.075, [-0.24, 0.07, 0.24], [-0.1, 0.03, 0.332], [0, 0.015, 0.345], [0.1, 0.03, 0.332], [0.24, 0.07, 0.24]]]); veins(hh, 'soHelm', GL, both((s) => [[0.022, [s * 0.06, 0.33, 0.14], [s * 0.13, 0.22, 0.27], [s * 0.24, 0.17, 0.23]]]));
  k.box(hh, 0.035, 0.12, 0.42, DK, 0, 0.32, -0.03, 0, 0, 0, true);
  shadowFlame(k, hh, 0, 0.26, -0.08, big ? 1.15 : 0.9, '#4ac0ff', 6);
  if (big) for (const s of [-1, 1]) hh.add(outlined(new THREE.Mesh(taper('soHorn' + s, [[s * 0.2, 0.14, 0], [s * 0.42, 0.2, 0.02], [s * 0.5, 0.42, 0.04], [s * 0.36, 0.62, 0.06]], 0.065, 0.008), new THREE.MeshLambertMaterial({ color: '#1c2236' })), 1.06));
}

// cơ bắp cởi trần (Râu Trắng, Sukuna, Ma Hư La): ngực, bụng sáu múi, vai, bắp tay. s: độ cuồn cuộn
function bareMuscles(k, SK, SK2, s) {
  const tp = k.tp;
  for (const sd of [-1, 1]) {
    put(tp, M(G.sph(0.12, 14, 10), SK, { outline: true, ot: 1.04 }), sd * 0.1, 0.46, 0.1).scale.set(1.25 * s, 0.8, 0.55);
    put(tp, M(G.sph(0.12, 14, 10), SK, { outline: true }), sd * 0.3, 0.57, 0).scale.set(1.0 * s, 0.9, 1.0);
  }
  for (let r = 0; r < 3; r++) for (const sd of [-1, 1]) put(tp, M(G.sph(0.04, 10, 8), SK2, { outline: true, ot: 1.08 }), sd * 0.045, 0.13 + r * 0.07, 0.115).scale.set(1.1, 0.8, 0.5);
  for (const a of [k.L, k.R]) { put(a.sh, M(G.sph(0.085, 12, 9), SK, { outline: true }), 0, -0.14, 0.02).scale.set(1, 1.4, 1).multiplyScalar(0.9 + s * 0.15); put(a.el, M(G.cap(0.068, 0.14), SK, { outline: true }), 0, -0.13, 0).scale.set(0.9 + s * 0.15, 1, 0.9 + s * 0.15); }
}

// lưỡi cưa máy dài L bản rộng W, hướng +Y, răng cưa hai mép: một khối xích sẫm + thanh dẫn thép + rãnh giữa
function sawBlade(par, L, W, x, y, z, rx = 0, ry = 0, rz = 0) {
  L = +L.toFixed(3); W = +W.toFixed(3);
  const key = L + '_' + W, g = put(par, new THREE.Group(), x, y, z, rx, ry, rz), ext = (pts, d) => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](a, b)); const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); e.translate(0, -L / 2, -d / 2); return e; };
  const bar = (w, l0) => { const p = [[-w, l0]]; for (let i = 0; i <= 8; i++) { const a = Math.PI - Math.PI * i / 8; p.push([Math.cos(a) * w, L - w + Math.sin(a) * w]); } p.push([w, l0]); return p; };
  const teeth = geo('sawT' + key, () => { const w = W / 2, n = Math.round(L / 0.075), st = (L - w) / n, t = w * 0.42, l = [], r = []; for (let i = 0; i < n; i++) { l.push([-w, i * st], [-w - t, i * st + st * 0.75], [-w, i * st + st * 0.8]); r.push([w, i * st], [w + t, i * st + st * 0.75], [w, i * st + st * 0.8]); } const tip = []; for (let i = 0; i <= 10; i++) { const a = Math.PI - Math.PI * i / 10, q = w + (i % 2 ? t : 0); tip.push([Math.cos(a) * q, L - w + Math.sin(a) * q]); } return ext([...l, ...tip, ...r.reverse()], 0.022); });
  put(g, M(teeth, '#3a3c46', { outline: true, ot: 1.02 }), 0, L / 2, 0);
  put(g, M(geo('sawB' + key, () => ext(bar(W * 0.4, 0), 0.034)), '#cfd4dc', { cast: false }), 0, L / 2, 0);
  put(g, M(geo('sawG' + key, () => ext(bar(W * 0.12, L * 0.12).map(([a, b]) => [a, Math.min(b, L * 0.88)]), 0.04)), '#8a929e', { cast: false }), 0, L / 2, 0);
  return g;
}

const SHADOW_BASE = () => base('#0c0f1a', '#0c0f1a', '#070910', { sleeve: '#0c0f1a', leg: '#0c0f1a', shin: '#0c0f1a', skin: '#0c0f1a', noHair: true, noFace: true, noEars: true });
const BELT_TEX = {}; // vân thắt lưng Jotaro (dựng một lần)
// tảng đá cạnh phẳng (khối 12 mặt méo ngẫu nhiên theo seed), bán kính theo ba trục
function rock(par, rx, ry, rz, col, x, y, z, seed = 0) {
  const g = geo('rock' + seed, () => {
    const q = new THREE.DodecahedronGeometry(1.08, 0), p = q.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(Math.round(v.x * 50) * 12.9898 + Math.round(v.y * 50) * 78.233 + Math.round(v.z * 50) * 37.719 + seed * 4.13) * 43758.5453; v.multiplyScalar(0.9 + (n - Math.floor(n)) * 0.2); p.setXYZ(i, v.x, v.y, v.z); }
    q.computeVertexNormals(); return q;
  });
  const m = put(par, M(g, col, { outline: true, ot: 1.06 }), x, y, z); m.scale.set(rx, ry, rz); return m;
}
const base = (top, pants, shoe, o = {}) => Object.assign({ top, sleeve: top, sleeveShort: false, pants, leg: pants, shin: null, shoe, skirt: null }, o);

// Khuôn mặt vẽ riêng (theo tỉ lệ đo từ ảnh mẫu). Canvas 256x307, phủ xuống tận cằm.
// toạ độ: trục giữa x = 128; ngang mắt y ≈ 124; chóp mũi y ≈ 185; miệng y ≈ 228
const faceTex = {};
function paintFace(key, draw) {
  if (faceTex[key]) return faceTex[key];
  const c = document.createElement('canvas'); c.width = 256; c.height = 307;
  const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const path = (pts, fill) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : q.length === 6 ? g.bezierCurveTo(...q) : g.lineTo(...q); g.closePath(); g.fillStyle = fill; g.fill(); };
  const line = (col, w, a, q) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...q); g.stroke(); };
  // vùng sáng / tối mờ dần (tạo khối cho mặt)
  const soft = (x, y, rx, ry, rgb, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 1, 0, 0, rx); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
  // lông mày: mảng màu + các sợi lông
  let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const brow = (s, a, q, w0, w1, rgb, alpha) => {
    const at = (t) => [128 + s * ((1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * q[0] + t * t * q[2]), (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * q[1] + t * t * q[3]];
    const top = [], bot = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, p = at(t), w = (w0 + (w1 - w0) * t) / 2; top.push([p[0], p[1] - w]); bot.unshift([p[0], p[1] + w]); }
    path(top.concat(bot), `rgba(${rgb},${alpha * 0.72})`);
    for (let i = 0; i < 110; i++) { const t = rnd(), p = at(t), w = w0 + (w1 - w0) * t, y = p[1] + (rnd() - 0.5) * w * 1.25; line(`rgba(${rgb},${alpha})`, 1.1, [p[0], y + 1.5], [p[0] + s * 3, y - 1, p[0] + s * 6.5, y - 2 + t * 3]); }
  };
  // mắt: d = khoảng cách tới trục giữa, hw = nửa bề ngang, up/dn = độ mở mí trên/dưới, tilt = đuôi mắt xếch lên
  const eye = (s, d, y, hw, up, dn, tilt, iris) => {
    const X = (v) => 128 + s * (d + v);
    const shapeEye = () => { g.beginPath(); g.moveTo(X(-hw), y + 2); g.bezierCurveTo(X(-hw * 0.5), y - up * 1.25, X(hw * 0.45), y - up * 1.3, X(hw), y - tilt); g.bezierCurveTo(X(hw * 0.5), y + dn * 1.2, X(-hw * 0.45), y + dn * 1.35, X(-hw), y + 2); g.closePath(); };
    g.save(); shapeEye(); g.fillStyle = '#e6dcd7'; g.fill(); g.clip();
    const r = (up + dn) * 0.64;
    g.fillStyle = iris; g.beginPath(); g.arc(X(0), y - 0.5, r, 0, 7); g.fill();
    g.fillStyle = '#0b0606'; g.beginPath(); g.arc(X(0), y - 0.5, r * 0.56, 0, 7); g.fill();
    const sh = g.createLinearGradient(0, y - up, 0, y + 1); sh.addColorStop(0, 'rgba(45,22,18,0.65)'); sh.addColorStop(1, 'rgba(45,22,18,0)'); g.fillStyle = sh; g.fillRect(X(0) - hw - 4, y - up - 4, hw * 2 + 8, up + 5);
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(X(0) - 3, y - 2.5, 2, 0, 7); g.fill();
    g.restore();
    g.strokeStyle = '#21120f'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(X(-hw), y + 2); g.bezierCurveTo(X(-hw * 0.5), y - up * 1.25, X(hw * 0.45), y - up * 1.3, X(hw + 2), y - tilt - 0.5); g.stroke();
    g.strokeStyle = 'rgba(105,60,50,0.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(hw), y - tilt); g.bezierCurveTo(X(hw * 0.5), y + dn * 1.2, X(-hw * 0.45), y + dn * 1.35, X(-hw), y + 2); g.stroke();
  };
  const dots = (num, x, y, w, h, rgb, a) => { g.fillStyle = `rgba(${rgb},${a})`; for (let i = 0; i < num; i++) g.fillRect(x + rnd() * w, y + rnd() * h, 1.2, 1.5); };
  g.translate(128, 124); g.scale(1.14, 1.06); g.translate(-128, -124); // nét mặt rộng vừa khuôn đầu
  draw({ g, path, line, soft, brow, eye, dots, rnd });
  const t = faceTex[key] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function addFace(k, tex) {
  const face = new THREE.Mesh(headGeo(k.shape, 0.2738, 40, 34, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.75, 1.8),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.scale.set(1, 1.04, 0.98); face.renderOrder = 2; k.hh.add(face);
}
// mũi nổi 3D: sống mũi, chóp, hai cánh mũi và lỗ mũi. y: ngang cánh mũi, w: nửa bề ngang
function nose3d(k, skin, y, w, r, z = 0.262) {
  const hh = k.hh, S = (rad, x, py, pz) => put(hh, M(G.sph(rad, 12, 9), skin, { cast: false, soft: true }), x, py, pz);
  put(hh, M(G.cap(r * 0.5, 0.062), skin, { cast: false, soft: true }), 0, y + 0.048, z - 0.006, -0.2);
  S(r, 0, y + 0.007, z + 0.002).scale.set(1, 0.85, 0.95);
  for (const s of [-1, 1]) {
    S(r * 0.7, s * w, y, z - 0.01).scale.set(1, 0.82, 0.9);
    k.sph(hh, r * 0.3, '#5a2c22', s * w * 0.62, y - r * 0.6, z + 0.003, false).scale.set(1.35, 0.5, 0.8);
  }
}
// tai người: vành và lõm tai
function ears(k, skin, inner, x, size, flare = 0) {
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); put(k.hh, e, s * x, -0.016, -0.012, 0, s * flare, -s * 0.08);
    put(e, M(G.sph(0.052 * size, 12, 9), skin, { outline: true, soft: true }), 0, 0, 0).scale.set(0.45, 1.3, 0.95);
    k.sph(e, 0.028 * size, inner, s * 0.019 * size, -0.002, 0.006, false).scale.set(0.35, 1.35, 0.85);
    k.sph(e, 0.013 * size, skin, s * 0.021 * size, -0.018 * size, 0.018 * size, false);
  }
}

// "Anh Huế": mặt trái xoan hơi vuông, lông mày rậm ngang, mắt một mí sắc, mũi to, môi dày, ria lún phún
const hueFace = () => paintFace('hue', ({ g, path, line, soft, brow, eye, dots }) => {
  soft(128, 62, 62, 34, '255,214,188', 0.34); soft(128, 150, 13, 42, '255,214,188', 0.3);
  for (const s of [-1, 1]) {
    soft(128 + s * 58, 168, 30, 22, '190,85,70', 0.2); soft(128 + s * 78, 215, 30, 52, '90,45,35', 0.22);
    soft(128 + s * 45, 114, 30, 18, '95,50,40', 0.3);
    brow(s, [17, 105], [46, 88, 84, 99], 12.5, 4, '22,15,14', 0.95);
    eye(s, 49, 125, 22, 9, 6.5, 5, '#331c14');
    line('rgba(100,55,42,0.55)', 1.7, [128 + s * 28, 118], [128 + s * 50, 105, 128 + s * 73, 113]);
    line('rgba(100,55,42,0.35)', 2, [128 + s * 29, 136], [128 + s * 49, 144, 128 + s * 68, 133]);
    line('rgba(110,60,45,0.32)', 4, [128 + s * 13, 118], [128 + s * 9, 148, 128 + s * 15, 172]);
    line('rgba(105,52,40,0.65)', 2.8, [128 + s * 27, 176], [128 + s * 35, 188, 128 + s * 24, 193]);
    line('rgba(105,55,42,0.22)', 2.5, [128 + s * 34, 188], [128 + s * 45, 204, 128 + s * 43, 220]);
  }
  soft(128, 197, 22, 7, '95,45,35', 0.35);
  line('rgba(120,65,50,0.35)', 2, [123, 200], [123, 208, 120, 217]); line('rgba(120,65,50,0.35)', 2, [133, 200], [133, 208, 136, 217]);
  path([[92, 229], [104, 224, 114, 216, 122, 219], [128, 223], [134, 219], [142, 216, 152, 224, 164, 229], [128, 231, 92, 229]], '#9a5653');
  path([[95, 230], [128, 233, 161, 230], [152, 248, 128, 248], [104, 248, 95, 230]], '#b56b65');
  soft(122, 238, 15, 6, '255,205,195', 0.5);
  line('#582a2a', 2.6, [92, 229], [128, 233, 164, 229]);
  soft(128, 254, 28, 7, '80,40,32', 0.34); soft(128, 274, 30, 14, '255,212,188', 0.24);
  dots(70, 96, 205, 28, 11, '40,28,24', 0.5); dots(70, 132, 205, 28, 11, '40,28,24', 0.5);
  dots(70, 108, 262, 40, 20, '40,28,24', 0.3);
  g.fillStyle = 'rgba(130,60,50,0.45)'; for (const [x, y] of [[184, 152], [191, 167], [72, 180]]) { g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); }
});
function hueHead(k, skin) {
  const hh = k.hh, HAIR = '#17141a';
  addFace(k, hueFace());
  nose3d(k, skin, -0.094, 0.033, 0.029);
  ears(k, skin, '#a86e58', 0.256, 1.12, 0.12);
  const cap = (col, r, ps, pl, th, rx = 0, o = true) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), col, { outline: o, ot: 1.03 }), 0, 0, 0, rx);
  // tóc: mai cạo mờ chuyển dần từ đen sang màu da, phần trên cắt ngắn
  const mix = new THREE.Color();
  for (let i = 0; i < 7; i++) cap('#' + mix.set('#a8786a').lerp(new THREE.Color(HAIR), i / 7).getHexString(), 0.2745 + i * 0.0011, Math.PI - 0.3 + i * 0.01, Math.PI + 0.6 - i * 0.02, 1.72 - i * 0.095, 0, false);
  cap(HAIR, 0.283, Math.PI - 0.24, Math.PI + 0.48, 1.08);
  cap(HAIR, 0.291, 0, Math.PI * 2, 0.9, -0.08);
  k.sph(hh, 0.2, HAIR, 0, 0.18, -0.005).scale.set(1.08, 0.74, 1.12);
  k.sph(hh, 0.1, HAIR, 0.045, 0.268, 0.11).scale.set(1.35, 0.62, 1); // mái vuốt phồng lệch một bên
  // tóc mái ngắn dựng nhẹ, chải về trước
  for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; k.cone(hh, 0.036, 0.095 - Math.abs(t) * 0.025, HAIR, t * 0.165, 0.245 - t * t * 0.05, 0.168 - t * t * 0.07, 0.75, 0, -t * 0.55 - 0.18, 5); }
  for (let i = 0; i < 14; i++) { const x = ((i % 5) - 2) * 0.072 + (i > 9 ? 0.036 : 0), z = 0.09 - Math.floor(i / 5) * 0.085; k.cone(hh, 0.048, 0.1, HAIR, x, 0.305 - x * x * 1.5 - z * z * 0.8, z, 0.55, 0, -x * 2, 5); }
}

/* anh Tiền */
// "Anh Tiền": mặt hơi vuông, gò má cao, mắt híp khi cười, lông mày đậm ngang, mũi to, miệng cười rộng lộ răng, da rám nắng
const tienFace = () => paintFace('tien', ({ g, path, line, soft, brow, eye, dots }) => {
  soft(128, 64, 64, 30, '255,212,180', 0.3); soft(128, 154, 14, 40, '255,214,186', 0.3);
  for (const s of [-1, 1]) {
    soft(128 + s * 56, 166, 32, 22, '255,200,170', 0.32); // gò má cao, bóng
    soft(128 + s * 60, 182, 30, 22, '200,90,70', 0.2);
    soft(128 + s * 84, 210, 24, 54, '95,48,34', 0.22);
    brow(s, [16, 103], [46, 92, 82, 101], 11, 5, '22,15,13', 0.95);
    soft(128 + s * 48, 116, 28, 12, '120,62,46', 0.26);
    eye(s, 49, 130, 21, 4.5, 2.5, 4, '#24160f'); // mắt híp cười
    line('rgba(105,55,40,0.6)', 2, [128 + s * 28, 140], [128 + s * 50, 150, 128 + s * 72, 138]); // bọng mắt cười
    line('rgba(105,55,40,0.4)', 1.6, [128 + s * 30, 147], [128 + s * 50, 158, 128 + s * 70, 147]);
    line('rgba(100,52,38,0.45)', 1.7, [128 + s * 74, 124], [128 + s * 84, 128, 128 + s * 88, 138]); // vết chân chim
    line('rgba(100,52,38,0.35)', 1.5, [128 + s * 74, 132], [128 + s * 82, 138, 128 + s * 84, 146]);
    line('rgba(110,58,42,0.3)', 4, [128 + s * 13, 124], [128 + s * 9, 152, 128 + s * 16, 172]);
    line('rgba(100,48,36,0.7)', 3, [128 + s * 30, 172], [128 + s * 42, 188, 128 + s * 27, 194]);
    line('rgba(100,50,38,0.6)', 3, [128 + s * 38, 182], [128 + s * 58, 200, 128 + s * 60, 226]); // rãnh cười
  }
  soft(128, 198, 24, 7, '95,42,32', 0.34);
  line('rgba(115,60,45,0.35)', 2, [123, 201], [123, 207, 120, 213]); line('rgba(115,60,45,0.35)', 2, [133, 201], [133, 207, 136, 213]);
  // miệng cười rộng, lộ hàm răng trên
  path([[76, 214], [100, 215, 128, 214], [156, 213, 182, 212], [168, 240, 128, 246], [92, 243, 76, 214]], '#5a1f1f');
  path([[84, 216], [128, 218, 174, 214], [170, 228, 128, 229], [90, 229, 84, 216]], '#f4efe6');
  g.strokeStyle = 'rgba(150,130,120,0.55)'; g.lineWidth = 1.2; for (const x of [100, 114, 128, 142, 156]) { g.beginPath(); g.moveTo(x, 217); g.lineTo(x + 1, 228); g.stroke(); }
  path([[96, 236], [128, 240, 160, 235], [150, 243, 128, 245], [106, 244, 96, 236]], '#b0605a');
  path([[74, 213], [96, 206, 116, 207, 128, 210], [140, 207, 160, 205, 184, 211], [160, 213, 128, 214], [96, 215, 74, 213]], '#9a4f48');
  path([[80, 230], [104, 249, 128, 252], [154, 249, 176, 228], [166, 256, 128, 260], [92, 256, 80, 230]], '#b26862');
  soft(124, 253, 16, 5, '255,214,205', 0.5);
  line('rgba(110,52,40,0.6)', 2.4, [70, 209], [73, 216, 79, 219]); line('rgba(110,52,40,0.6)', 2.4, [186, 207], [183, 215, 177, 218]);
  soft(128, 272, 30, 10, '110,55,40', 0.25);
  dots(60, 90, 262, 76, 26, '45,32,30', 0.22);
});
function tienHead(k, skin) {
  const hh = k.hh, HAIR = '#121014';
  addFace(k, tienFace());
  nose3d(k, skin, -0.092, 0.042, 0.033, 0.262);
  ears(k, skin, '#9c5e46', 0.258, 1.3, 0.28); // tai to, vểnh
  const cap = (col, r, ps, pl, th, rx = 0, o = true) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), col, { outline: o, ot: 1.03 }), 0, 0, 0, rx);
  // tóc ngắn gọn: hai bên tông đơ, mái bằng ngắn phủ nửa trán
  cap('#3a3030', 0.2755, Math.PI - 0.3, Math.PI + 0.6, 1.72, 0, false);
  cap('#2c2426', 0.2765, Math.PI * 1.5 - 1.1, 2.2, 2.3, 0, false); // gáy tông đơ
  cap(HAIR, 0.281, Math.PI - 0.32, Math.PI + 0.64, 1.38);
  cap(HAIR, 0.2805, Math.PI * 1.5 - 1.0, 2.0, 1.85, 0, false);
  cap(HAIR, 0.288, 0, Math.PI * 2, 0.98, -0.06);
  k.sph(hh, 0.2, HAIR, 0, 0.17, -0.01).scale.set(1.15, 0.72, 1.15);
  for (let i = 0; i < 11; i++) { const t = (i - 5) / 5; k.cone(hh, 0.03, 0.085 - Math.abs(t) * 0.02, HAIR, t * 0.17, 0.205 - t * t * 0.06, 0.205 - t * t * 0.09, Math.PI - 0.55, 0, -t * 0.5, 5).scale.z = 0.55; }
}

/* anh Đạt */
// "Anh Đạt": mặt đầy, tóc đen rẽ mái phủ trán, kính gọng vuông đen dày, mũi tròn, môi đầy hơi nhếch
const datFace = () => paintFace('dat', ({ path, line, soft, brow, eye, dots }) => {
  soft(128, 70, 60, 28, '255,222,204', 0.3); soft(128, 158, 14, 38, '255,222,206', 0.34); soft(128, 268, 28, 12, '255,218,200', 0.26);
  for (const s of [-1, 1]) {
    soft(128 + s * 60, 172, 36, 30, '222,100,92', 0.2); soft(128 + s * 84, 208, 24, 58, '120,62,52', 0.18);
    brow(s, [17, 103], [47, 91, 80, 101], 9.5, 4, '30,20,18', 0.85);
    soft(128 + s * 50, 115, 30, 12, '150,85,70', 0.24);
    eye(s, 50, 126, 21, 7.5, 5.5, 3, '#2a160f');
    line('rgba(125,70,58,0.5)', 1.7, [128 + s * 29, 118], [128 + s * 50, 108, 128 + s * 73, 117]);
    line('rgba(140,78,66,0.35)', 1.8, [128 + s * 30, 138], [128 + s * 50, 146, 128 + s * 70, 135]);
    line('rgba(130,70,56,0.24)', 4, [128 + s * 13, 128], [128 + s * 10, 150, 128 + s * 17, 171]);
    line('rgba(128,60,50,0.62)', 2.8, [128 + s * 30, 172], [128 + s * 40, 186, 128 + s * 27, 192]);
  }
  soft(128, 197, 24, 7, '115,52,42', 0.3);
  line('rgba(135,72,60,0.3)', 2, [123, 201], [123, 208, 119, 215]); line('rgba(135,72,60,0.3)', 2, [133, 201], [133, 208, 137, 215]);
  path([[88, 227], [101, 224, 112, 215, 122, 218], [128, 222], [134, 218], [146, 213, 156, 219, 170, 220], [152, 229, 128, 229], [102, 230, 88, 227]], '#ac605e');
  path([[91, 228], [110, 231, 128, 230], [150, 231, 166, 222], [156, 247, 128, 247], [100, 246, 91, 228]], '#c97c7c');
  soft(122, 237, 17, 6, '255,218,214', 0.55);
  line('#66302f', 2.7, [87, 227], [128, 236, 171, 219]); // khoé môi bên trái nhếch nhẹ
  soft(128, 254, 28, 6, '110,55,45', 0.3);
  dots(40, 100, 207, 56, 9, '60,42,40', 0.28); dots(40, 108, 264, 40, 20, '60,42,40', 0.2);
});
// một lọn tóc dẹt, nhọn dần từ gốc a tới ngọn b
function lock(parent, color, a, b, w, flat = 0.5) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const m = put(parent, M(G.cone(1, 1, 7), color, { outline: true, ot: 1.07 }), 0, 0, 0);
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.scale.set(w, len, w * flat);
}
function datHead(k, skin) {
  const hh = k.hh, HAIR = '#131217';
  addFace(k, datFace());
  nose3d(k, skin, -0.093, 0.036, 0.03, 0.262);
  ears(k, skin, '#c4887a', 0.262, 1.0, 0.05);
  const cap = (r, ps, pl, th, rx = 0) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), HAIR, { outline: true, ot: 1.03 }), 0, 0, 0, rx);
  cap(0.284, Math.PI - 0.42, Math.PI + 0.84, 1.82);
  cap(0.29, 0, Math.PI * 2, 0.88, -0.1);
  k.sph(hh, 0.2, HAIR, 0, 0.19, -0.015).scale.set(1.2, 0.76, 1.18);
  for (const s of [-1, 1]) k.sph(hh, 0.115, HAIR, s * 0.12, 0.225, 0.045).scale.set(1.25, 0.74, 1.2);
  // mái rẽ ngôi rủ hai bên trán
  for (const [a, b, w] of [
    [[0.012, 0.3, 0.1], [-0.125, 0.092, 0.268], 0.07], [[-0.045, 0.305, 0.09], [-0.205, 0.072, 0.228], 0.072], [[-0.1, 0.285, 0.07], [-0.282, 0.005, 0.135], 0.066],
    [[0.016, 0.3, 0.1], [0.118, 0.098, 0.27], 0.062], [[0.065, 0.305, 0.09], [0.2, 0.076, 0.232], 0.072], [[0.125, 0.285, 0.07], [0.285, -0.005, 0.13], 0.066],
    [[-0.012, 0.275, 0.17], [-0.052, 0.112, 0.282], 0.028], [[0.035, 0.275, 0.17], [0.082, 0.128, 0.278], 0.022],
    [[-0.21, 0.19, 0.08], [-0.292, -0.075, 0.045], 0.048], [[0.21, 0.19, 0.08], [0.292, -0.075, 0.045], 0.048],
  ]) lock(hh, HAIR, a, b, w);
  // tóc phủ kín gáy và đỉnh đầu bồng mềm (không dựng gai)
  cap(0.283, Math.PI * 1.5 - 1.15, 2.3, 2.3);
  for (const [x, y, z, r] of [[-0.1, 0.27, -0.06, 0.13], [0.1, 0.275, -0.04, 0.13], [0, 0.29, 0.04, 0.12], [0, 0.24, -0.17, 0.14]]) k.sph(hh, r, HAIR, x, y, z).scale.set(1.15, 0.62, 1.1);
  // kính gọng vuông đen
  const GL = '#0e0d12';
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); put(hh, g, s * 0.096, 0.004, 0.287, 0, s * 0.25, 0);
    k.box(g, 0.134, 0.02, 0.016, GL, 0, 0.045, 0); k.box(g, 0.122, 0.013, 0.014, GL, 0, -0.046, 0);
    for (const e of [-1, 1]) k.box(g, 0.015, 0.096, 0.014, GL, e * 0.06, 0, 0);
    put(g, new THREE.Mesh(G.plane(0.108, 0.078), new THREE.MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.1, depthWrite: false })), 0, 0, 0.002).renderOrder = 3;
    const A = new THREE.Vector3(s * 0.158, 0.036, 0.272), B = new THREE.Vector3(s * 0.278, 0.018, 0.0), d = B.clone().sub(A);
    const arm = k.box(hh, 0.012, 0.016, d.length(), GL, 0, 0, 0); arm.position.copy(A).addScaledVector(d, 0.5); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
  }
  k.box(hh, 0.07, 0.014, 0.014, GL, 0, 0.028, 0.302);
}
// nét cơ vẽ trên thân trần: rãnh ngực, 6 múi, cơ liên sườn, đường chữ V
const torsoTex = {};
function muscleTexture(rgb = '120,52,38', hi = '') {
  if (torsoTex[rgb + hi]) return torsoTex[rgb + hi];
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.lineCap = 'round';
  const line = (w, a, q, al = 0.6) => {
    if (hi) { g.strokeStyle = `rgba(${hi},${al * 0.55})`; g.lineWidth = w * 0.8; g.beginPath(); g.moveTo(a[0], a[1] - w * 0.9); g.quadraticCurveTo(q[0], q[1] - w * 0.9, q[2], q[3] - w * 0.9); g.stroke(); } // viền sáng phía trên rãnh cơ (da sẫm)
    g.strokeStyle = `rgba(${rgb},${al})`; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...q); g.stroke();
  };
  line(4, [128, 38], [126, 70, 128, 96]);
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    line(3, [X(6), 20], [X(30), 30, X(66), 18], 0.45); // xương đòn
    line(5.5, [X(3), 98], [X(36), 116, X(76), 72], 0.7); // viền dưới cơ ngực
    for (const y of [127, 159, 191]) line(3.6, [X(4), y + 2], [X(20), y - 5, X(37), y + 1], 0.62); // ngăn các múi bụng
    line(3.6, [X(42), 108], [X(36), 160, X(34), 222], 0.55);
    for (let i = 0; i < 3; i++) line(3, [X(52 + i), 112 + i * 17], [X(60), 117 + i * 17, X(74), 108 + i * 17], 0.45);
    line(4.5, [X(64), 190], [X(40), 222, X(13), 252], 0.6); // chữ V
  }
  line(4, [128, 104], [129, 165, 128, 224], 0.7);
  g.fillStyle = 'rgba(95,40,30,0.75)'; g.beginPath(); g.ellipse(128, 209, 3.2, 5, 0, 0, 7); g.fill();
  const t = torsoTex[rgb + hi] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function muscles(k, skin, o = {}) {
  const tr = 0.21, br = k.br, front = (y) => (br + (tr - br) * (y / 0.6)) * 0.64, b = o.bulk || 1;
  const m = (par, r, x, y, z, sx, sy, sz, outline = false) => { const q = put(par, M(G.sph(r * b, 16, 12), skin, { outline, ot: 1.07 }), x, y, z); q.scale.set(sx, sy, sz); return q; };
  const skinLines = new THREE.Mesh(new THREE.CylinderGeometry(tr + 0.002, br + 0.002, 0.6, 32, 1, true, -1.3, 2.6), new THREE.MeshBasicMaterial({ map: muscleTexture(o.line, o.hi), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  skinLines.scale.z = 0.64; skinLines.renderOrder = 2; put(k.tp, skinLines, 0, 0.3, 0);
  for (const s of [-1, 1]) {
    m(k.tp, 0.098, s * 0.084, 0.45, 0.092, 1.02, 0.66, 0.52); // cơ ngực
    k.sph(k.tp, 0.009, '#a8685a', s * 0.105, 0.425, 0.141, false).scale.z = 0.5;
    [0.265, 0.188, 0.112].forEach((y) => m(k.tp, 0.039, s * 0.041, y, front(y) - 0.012, 0.95, 0.8, 0.55)); // 6 múi
    m(k.tp, 0.085, s * 0.155, 0.37, -0.025, 0.62, 1.55, 0.85); // cơ xô
    m(k.tp, 0.062, s * 0.082, 0.6, -0.005, 1.55, 0.68, 1.0); // cầu vai
    m(k.tp, 0.075, s * 0.07, 0.42, -0.092, 0.95, 1.5, 0.5); // cơ lưng
  }
  for (const a of [k.L, k.R]) {
    m(a.sh, 0.103, 0, -0.012, 0, 1.02, 1.04, 1.0, true); // vai
    m(a.sh, 0.077, 0, -0.165, 0.008, 1.0, 1.42, 1.02, true); // bắp tay
    m(a.el, 0.068, 0, -0.09, 0, 1.0, 1.5, 1.0, true); // cẳng tay
    m(a.hand, 0.072, 0, -0.005, 0, 1, 1, 1, true); // nắm đấm
  }
  if (!o.noShorts) for (const l of [k.LL, k.LR]) k.sph(l.hip, 0.105, '#1b1b22', 0, -0.14, 0).scale.set(1, 1.5, 1);
  put(k.tp, M(G.cyl(0.067 * b, 0.08 * b, 0.12, 12), skin, { outline: true }), 0, 0.635, 0); // cổ to
}

// K'Sante: hàm vuông, gò má cao, lông mày rậm thẳng hơi chau, mắt sắc ánh ngọc lam, môi dày, râu quai nón tỉa ngắn
const ksanteFace = () => paintFace('ksante', ({ g, path, line, soft, brow, eye, dots }) => {
  soft(128, 66, 62, 30, '160,105,80', 0.35); soft(128, 152, 12, 44, '170,112,86', 0.4); // trán + sống mũi sáng
  for (const s of [-1, 1]) {
    soft(128 + s * 58, 150, 30, 14, '175,118,90', 0.42); // gò má cao bắt sáng
    soft(128 + s * 66, 196, 24, 40, '30,14,8', 0.4); // hõm má
    soft(128 + s * 86, 220, 22, 56, '25,12,6', 0.35); // viền hàm
    soft(128 + s * 47, 113, 30, 14, '20,10,6', 0.5); // hốc mắt sâu
    brow(s, [14, 104], [44, 94, 82, 98], 13, 6, '10,7,6', 1); // lông mày rậm, chau nhẹ
    eye(s, 49, 124, 21, 7, 5, 4, '#1fc8a8');
    soft(128 + s * 49, 124, 13, 8, '58,224,192', 0.25); // mắt phát sáng ngọc lam
    line('rgba(20,10,6,0.6)', 1.8, [128 + s * 29, 116], [128 + s * 50, 106, 128 + s * 72, 113]);
    line('rgba(25,12,8,0.45)', 2, [128 + s * 30, 137], [128 + s * 50, 144, 128 + s * 69, 134]);
    line('rgba(25,12,8,0.4)', 4.5, [128 + s * 14, 120], [128 + s * 11, 150, 128 + s * 17, 172]);
    line('rgba(20,10,6,0.7)', 3, [128 + s * 30, 174], [128 + s * 42, 188, 128 + s * 28, 194]);
    line('rgba(25,12,8,0.4)', 2.6, [128 + s * 36, 190], [128 + s * 48, 206, 128 + s * 46, 222]); // nếp mũi - má
    // râu quai nón: dải lấm tấm dọc hàm
    for (let i = 0; i < 8; i++) dots(60, 128 + s * (96 - i * 7) - (s < 0 ? 18 : 0), 190 + i * 12, 18, 14, '12,8,6', 0.55);
  }
  soft(128, 197, 26, 8, '20,10,6', 0.45);
  line('rgba(25,12,8,0.4)', 2.2, [123, 202], [123, 209, 119, 216]); line('rgba(25,12,8,0.4)', 2.2, [133, 202], [133, 209, 137, 216]);
  // ria mép tỉa gọn
  path([[96, 218], [110, 208, 128, 211], [146, 208, 160, 218], [146, 215, 128, 216], [110, 215, 96, 218]], 'rgba(12,8,6,0.85)');
  path([[95, 226], [106, 222, 116, 218, 123, 221], [128, 223], [133, 221], [140, 218, 150, 222, 161, 226], [140, 232, 128, 232], [116, 232, 95, 226]], '#3e2018');
  path([[98, 228], [114, 233, 128, 233], [142, 233, 158, 228], [150, 247, 128, 248], [106, 247, 98, 228]], '#5a2e24');
  soft(122, 238, 16, 5, '190,130,110', 0.45);
  line('#1a0c08', 2.6, [95, 226], [128, 233, 161, 226]);
  // chòm râu cằm
  path([[104, 252], [116, 256, 128, 255], [140, 256, 152, 252], [154, 282, 128, 298], [102, 282, 104, 252]], 'rgba(12,8,6,0.88)');
  dots(120, 96, 248, 64, 52, '10,6,4', 0.6);
});
// Thanos (theo ảnh): đầu trọc nhăn, lông mày dày chau xuống, mắt vàng hổ phách sâu, mũi to, môi mỏng mím, cằm to bạnh đầy nếp ngang
const thanosFace = () => paintFace('thanos', ({ g, path, line, soft, brow, eye, dots }) => {
  soft(128, 62, 66, 32, '200,150,205', 0.3); soft(128, 152, 13, 46, '205,150,205', 0.3);
  for (let i = 0; i < 5; i++) line('rgba(60,24,70,0.5)', 2.2, [78, 56 + i * 8], [128, 50 + i * 8 + (i % 2) * 4, 178, 56 + i * 8]); // nếp nhăn trán
  line('rgba(60,24,70,0.55)', 3, [122, 92], [123, 101, 124, 110]); line('rgba(60,24,70,0.55)', 3, [134, 92], [133, 101, 132, 110]); // rãnh giữa hai chân mày
  for (const s of [-1, 1]) {
    soft(128 + s * 58, 152, 30, 14, '210,158,212', 0.35); // gò má
    soft(128 + s * 66, 200, 24, 42, '50,16,60', 0.38);    // hõm má
    soft(128 + s * 47, 114, 32, 16, '30,8,40', 0.7);      // hốc mắt rất sâu
    brow(s, [12, 99], [46, 88, 86, 108], 18, 8, '38,16,44', 1); // lông mày dày chau nặng
    eye(s, 49, 124, 22, 7.5, 5.5, 3.6, '#d6a020');          // mắt vàng hổ phách
    soft(128 + s * 49, 124, 12, 6, '230,190,60', 0.25);
    line('rgba(40,14,50,0.7)', 2.2, [128 + s * 29, 116], [128 + s * 50, 105, 128 + s * 72, 113]); // mí trên nặng
    line('rgba(50,20,60,0.55)', 2.6, [128 + s * 30, 138], [128 + s * 50, 147, 128 + s * 70, 138]); // bọng mắt
    line('rgba(50,20,60,0.45)', 2, [128 + s * 33, 146], [128 + s * 52, 154, 128 + s * 68, 146]);
    line('rgba(50,20,60,0.5)', 4.5, [128 + s * 14, 120], [128 + s * 11, 152, 128 + s * 18, 176]);   // sống mũi
    line('rgba(40,14,50,0.7)', 3.2, [128 + s * 30, 176], [128 + s * 45, 190, 128 + s * 28, 197]);   // cánh mũi to
    line('rgba(50,20,60,0.55)', 3.2, [128 + s * 38, 190], [128 + s * 52, 212, 128 + s * 50, 240]);  // nếp mũi – má sâu
    line('rgba(50,20,60,0.4)', 2.4, [128 + s * 56, 160], [128 + s * 66, 190, 128 + s * 62, 220]);
  }
  soft(128, 200, 26, 8, '40,12,50', 0.45);
  line('rgba(40,14,50,0.5)', 2.2, [123, 204], [123, 211, 119, 218]); line('rgba(40,14,50,0.5)', 2.2, [133, 204], [133, 211, 137, 218]);
  path([[98, 234], [114, 227, 128, 229], [142, 227, 158, 234], [142, 238, 128, 239], [114, 238, 98, 234]], '#6a3a7a'); // môi mỏng mím chặt
  line('#1c0a28', 3, [96, 235], [128, 240, 160, 235]);
  soft(128, 262, 56, 34, '90,50,100', 0.3);
  for (let i = 0; i < 9; i++) { // cằm to nhăn: nhiều nếp cong ngang chồng lên nhau
    const y = 250 + i * 8;
    line('rgba(50,18,60,0.62)', 2.6, [92 + i * 2, y], [128, y + 7 + (i % 2) * 2, 164 - i * 2, y]);
    line('rgba(215,160,215,0.25)', 1.4, [94 + i * 2, y + 3], [128, y + 10, 162 - i * 2, y + 3]);
  }
});
function thanosHead(k, skin) {
  const hh = k.hh;
  addFace(k, thanosFace());
  nose3d(k, skin, -0.095, 0.056, 0.046, 0.268);
  ears(k, skin, '#6a3a7a', 0.27, 1.0, 0.05);
  for (const s of [-1, 1]) {
    put(hh, M(G.sph(0.062, 12, 9), skin, { outline: false }), s * 0.098, 0.075, 0.226).scale.set(1.55, 0.55, 0.8); // gờ mày dày
  }
  for (let i = 0; i < 4; i++) put(hh, M(G.sph(0.08 - i * 0.008, 14, 10), i % 2 ? '#8e5c98' : skin, { outline: false }), 0, -0.2 - i * 0.027, 0.15 - i * 0.012).scale.set(1.5 - i * 0.1, 0.42, 0.82); // cằm to bạnh, nhiều nếp ngang chồng nhau
}
function ksanteHead(k, skin) {
  const hh = k.hh, HAIR = '#0e0a0c', GO = '#d9a63a', TE = '#3ae0c0';
  addFace(k, ksanteFace());
  nose3d(k, skin, -0.09, 0.044, 0.034, 0.264);
  ears(k, skin, '#3a1e14', 0.266, 1.0, 0.05);
  // đầu cạo hai bên (fade), tóc dựng vuông trên đỉnh, vạch cạo ngọc lam
  const cap = (r, ps, pl, ts, tl, col) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, ts, tl), col, { outline: true, ot: 1.03 }), 0, 0, 0);
  cap(0.276, 0, Math.PI * 2, 0, 1.05, '#1e1412');
  const top = put(hh, M(G.cyl(0.19, 0.215, 0.16, 18), HAIR, { outline: true, ot: 1.04 }), 0, 0.27, -0.02); top.scale.z = 1.05;
  put(hh, M(G.cyl(0.19, 0.19, 0.012, 18), '#1c1416', { outline: false }), 0, 0.352, -0.02).scale.z = 1.05;
  for (const s of [-1, 1]) put(hh, M(G.box(0.006, 0.05, 0.16), TE, { emissive: TE, outline: false, cast: false }), s * 0.272, 0.09, -0.04, 0, 0, s * 0.18);
  // râu quai nón 3D ôm hàm + chòm râu cằm
  put(hh, M(headGeo(k.shape, 0.282, 32, 10, Math.PI / 2 - 1.25, 2.5, 2.08, 0.62), HAIR, { outline: true, ot: 1.02 }), 0, 0, 0);
  k.sph(hh, 0.05, HAIR, 0, -0.245, 0.21).scale.set(1.2, 0.9, 0.8);
  // khuyên tai vàng + hoa tai ngọc
  for (const s of [-1, 1]) { put(hh, M(G.tor(0.024, 0.006, 12), GO), s * 0.282, -0.07, 0.0, 0, Math.PI / 2, 0); put(hh, M(G.sph(0.012, 8, 6), TE, { emissive: TE, outline: false }), s * 0.284, -0.095, 0); }
}

// "Anh Quốc": mặt tròn đầy, mắt hẹp cười, lông mày thưa, mũi tròn, môi hồng cười mỉm, nốt ruồi má trái
const quocFace = () => paintFace('quoc', ({ g, path, line, soft, brow, eye }) => {
  soft(128, 70, 66, 28, '255,220,200', 0.3); soft(128, 160, 15, 36, '255,222,205', 0.36); soft(128, 268, 28, 12, '255,218,200', 0.28);
  for (const s of [-1, 1]) {
    soft(128 + s * 62, 170, 40, 32, '232,92,86', 0.34); soft(128 + s * 66, 162, 20, 15, '255,222,208', 0.3);
    soft(128 + s * 88, 205, 24, 62, '125,60,50', 0.18);
    brow(s, [22, 101], [47, 93, 80, 102], 7, 3.5, '48,32,28', 0.62);
    soft(128 + s * 52, 115, 30, 11, '170,90,75', 0.24);
    eye(s, 52, 126, 23, 6.5, 4.5, 3, '#2c1a13');
    line('rgba(135,75,62,0.45)', 1.6, [128 + s * 30, 119], [128 + s * 52, 111, 128 + s * 76, 118]);
    soft(128 + s * 52, 138, 22, 6, '255,215,200', 0.45);
    line('rgba(145,80,68,0.45)', 1.8, [128 + s * 31, 139], [128 + s * 52, 148, 128 + s * 73, 134]);
    line('rgba(135,70,56,0.2)', 4, [128 + s * 14, 130], [128 + s * 11, 150, 128 + s * 18, 170]);
    line('rgba(135,62,52,0.68)', 2.8, [128 + s * 31, 171], [128 + s * 43, 187, 128 + s * 28, 193]);
    line('rgba(150,75,62,0.45)', 2.4, [128 + s * 49, 209], [128 + s * 58, 220, 128 + s * 53, 232]); // má lúm
  }
  soft(128, 197, 24, 7, '125,55,45', 0.3);
  line('rgba(140,75,62,0.3)', 2, [123, 201], [123, 208, 119, 214]); line('rgba(140,75,62,0.3)', 2, [133, 201], [133, 208, 137, 214]);
  path([[80, 219], [96, 220, 111, 211, 122, 214], [128, 217], [134, 214], [145, 211, 160, 220, 176, 219], [156, 229, 128, 229], [100, 229, 80, 219]], '#b96468');
  path([[86, 223], [105, 230, 128, 230], [151, 230, 170, 223], [158, 247, 128, 247], [98, 247, 86, 223]], '#d4848a');
  soft(121, 237, 18, 6, '255,220,218', 0.6);
  line('#74333a', 2.6, [80, 218], [128, 240, 176, 218]);
  line('rgba(120,55,48,0.55)', 2.4, [76, 213], [78, 220, 85, 222]); line('rgba(120,55,48,0.55)', 2.4, [180, 213], [178, 220, 171, 222]);
  soft(128, 253, 30, 6, '120,60,50', 0.28);
  line('rgba(150,85,72,0.42)', 2.4, [92, 286], [128, 299, 164, 286]); // nọng cằm
  g.fillStyle = '#4a2a20'; for (const [x, y, r] of [[199, 174, 2.7], [76, 170, 1.4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
});
function quocHead(k, skin) {
  const hh = k.hh, HELM = '#2b2f38', HOOD = '#171c30', HAIR = '#17141a';
  hh.scale.set(1.05, 1, 1.02); // mặt tròn, đầy
  addFace(k, quocFace());
  nose3d(k, skin, -0.094, 0.037, 0.03, 0.264);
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

// Boss "Anh Thuận": mặt dài xương, trán cao nhiều nếp, mày cau, mí sụp, mũi to, rãnh mũi má sâu, râu lún phún
const thuanFace = () => paintFace('thuan', ({ g, path, line, soft, brow, eye, dots }) => {
  soft(128, 38, 66, 34, '255,225,205', 0.4); soft(128, 66, 50, 16, '255,222,200', 0.28); soft(128, 150, 12, 40, '255,215,190', 0.34);
  soft(128, 54, 58, 5, '120,65,50', 0.2);
  line('rgba(112,62,48,0.45)', 1.8, [76, 66], [102, 58, 126, 65]); line('rgba(112,62,48,0.45)', 1.8, [130, 65], [154, 56, 182, 67]);
  line('rgba(112,62,48,0.3)', 1.6, [88, 47], [128, 39, 168, 47]);
  line('rgba(112,62,48,0.25)', 1.6, [96, 31], [128, 26, 160, 31]);
  for (const s of [-1, 1]) {
    soft(128 + s * 49, 116, 34, 24, '82,44,36', 0.42); // hốc mắt sâu
    soft(128 + s * 56, 160, 26, 16, '255,208,184', 0.28); soft(128 + s * 66, 195, 25, 32, '85,42,32', 0.34); // gò má cao, má hóp
    soft(128 + s * 86, 90, 20, 48, '95,52,42', 0.22);
    soft(128 + s * 22, 84, 17, 9, '255,212,190', 0.35);
    brow(s, [15, s < 0 ? 94 : 91], [46, 88, 84, 106], 9.5, 4.5, '42,29,26', 0.9);
    line('rgba(95,48,36,0.7)', 2.6, [128 + s * 7, 100], [128 + s * 10, 88, 128 + s * 5, 76]); // nếp cau giữa trán
    eye(s, 50, 123, 21, 6, 6, s < 0 ? -1 : 0, '#251610');
    line('rgba(86,44,35,0.8)', 2.6, [128 + s * 27, 117], [128 + s * 54, 107, 128 + s * 77, 124]); // mí sụp đè đuôi mắt
    line('rgba(95,50,40,0.55)', 2, [128 + s * 29, 135], [128 + s * 50, 145, 128 + s * 72, 130]);
    soft(128 + s * 50, 140, 23, 8, '100,55,55', 0.3);
    line('rgba(92,52,42,0.4)', 1.6, [128 + s * 36, 149], [128 + s * 56, 154, 128 + s * 74, 142]);
    line('rgba(105,55,42,0.36)', 4.5, [128 + s * 12, 100], [128 + s * 9, 140, 128 + s * 17, 168]);
    line('rgba(98,46,34,0.75)', 3, [128 + s * 33, 168], [128 + s * 47, 183, 128 + s * 30, 192]);
    line('rgba(95,48,36,0.66)', 3, [128 + s * 39, 178], [128 + s * 58, 200, 128 + s * 52, 236]); // rãnh mũi má
    soft(128 + s * 45, 192, 9, 22, '255,205,180', 0.22);
  }
  soft(128, 195, 26, 7, '90,40,30', 0.35);
  line('rgba(110,60,48,0.38)', 2, [122, 199], [122, 207, 118, 214]); line('rgba(110,60,48,0.38)', 2, [134, 199], [134, 207, 138, 214]);
  path([[86, 229], [100, 225, 112, 213, 122, 216], [128, 220], [134, 216], [144, 213, 156, 225, 170, 229], [128, 227, 86, 229]], '#8b5350');
  path([[89, 229], [128, 229, 167, 229], [156, 244, 128, 244], [100, 244, 89, 229]], '#9d6360');
  soft(124, 236, 17, 5, '230,175,170', 0.45);
  line('#4c2624', 2.8, [85, 232], [128, 222, 171, 232]); // môi mím, khoé trề xuống
  line('rgba(100,52,40,0.45)', 2, [83, 231], [80, 238, 82, 244]); line('rgba(100,52,40,0.45)', 2, [173, 231], [176, 238, 174, 244]);
  soft(128, 251, 28, 7, '80,38,30', 0.36); soft(128, 274, 30, 16, '255,208,184', 0.26);
  soft(128, 206, 48, 12, '70,62,70', 0.2); soft(128, 280, 50, 24, '70,62,70', 0.2); // bóng râu
  dots(150, 86, 199, 36, 16, '45,35,34', 0.55); dots(150, 134, 199, 36, 16, '45,35,34', 0.55);
  dots(190, 94, 256, 68, 36, '45,35,34', 0.45); dots(50, 74, 232, 20, 36, '45,35,34', 0.35); dots(50, 162, 232, 20, 36, '45,35,34', 0.35);
  g.fillStyle = 'rgba(95,52,42,0.7)'; g.beginPath(); g.arc(60, 148, 2.4, 0, 7); g.fill();
});
function thuanHead(k, skin) {
  const hh = k.hh, HAIR = '#1d1a1e';
  hh.scale.set(0.98, 1.06, 1); // mặt dài
  addFace(k, thuanFace());
  nose3d(k, skin, -0.09, 0.04, 0.032, 0.262);
  ears(k, skin, '#9c6450', 0.256, 1.38, 0.3);
  const cap = (col, r, ps, pl, th, rx = 0, o = false) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), col, { outline: o, ot: 1.025 }), 0, 0, 0, rx);
  // tóc cua: chân tóc lùi cao, hai bên cạo sát
  cap('#5a4a48', 0.2755, Math.PI - 0.28, Math.PI + 0.56, 1.75);
  cap('#37302f', 0.277, Math.PI - 0.26, Math.PI + 0.52, 1.42);
  cap(HAIR, 0.281, 0, Math.PI * 2, 1.0, -0.5, true);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.026; k.cone(hh, 0.016, 0.05 - Math.abs(i - 3) * 0.007, HAIR, x, 0.238 - x * x, 0.155 - x * x * 0.8, 2.1, 0, -x, 5); } // chỏm giữa trán
  for (let i = 0; i < 60; i++) { const a = i * 2.4, t = 0.12 + (i % 13) * 0.062; const x = Math.sin(a) * Math.sin(t) * 0.284, y = Math.cos(t) * 0.284, z = Math.cos(a) * Math.sin(t) * 0.284; k.sph(hh, 0.0065, i % 3 ? '#8a8890' : '#c9c8d0', x, y * Math.cos(0.5) + z * Math.sin(0.5), z * Math.cos(0.5) - y * Math.sin(0.5), false); }
  // mắt đỏ rực khi tung Ánh Nhìn Chết Người (bình thường ẩn)
  k.fighter.glareEyes = [-1, 1].map((s) => { const e = new THREE.Mesh(G.sph(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff1828' })); e.position.set(s * 0.098, 0.012, 0.266); e.visible = false; hh.add(e); return e; });
}

// Boss "Kẻ Hủy Diệt Giấc Mơ": mặt thon trái xoan, kính mát mắt mèo gọng đen to, môi đỏ căng mọng, má hồng, cười mỉm
const emiuFace = () => paintFace('emiu', ({ g, path, line, soft, brow }) => {
  soft(128, 66, 60, 26, '255,236,224', 0.34); soft(128, 160, 12, 34, '255,236,224', 0.34); soft(128, 268, 24, 12, '255,232,220', 0.3);
  for (const s of [-1, 1]) {
    soft(128 + s * 62, 176, 34, 24, '255,120,140', 0.34); // má hồng
    soft(128 + s * 84, 214, 20, 50, '170,100,85', 0.16);
    brow(s, [22, 92], [48, 80, 84, 88], 6.5, 2.5, '74,42,30', 0.82); // mày mảnh cong
    // kính mát mắt mèo: gọng đen bóng, đuôi kính vểnh lên
    const lens = (grow) => [[128 + s * (15 - grow), 106 - grow], [128 + s * 48, 96 - grow * 1.2, 128 + s * (94 + grow), 94 - grow * 1.6], [128 + s * (90 + grow), 122, 128 + s * (82 + grow * 0.5), 136 + grow * 0.5], [128 + s * 58, 156 + grow, 128 + s * 34, 150 + grow], [128 + s * (16 - grow), 140 + grow * 0.4, 128 + s * (15 - grow), 106 - grow]];
    path(lens(5), '#0b090c');
    const gr = g.createLinearGradient(0, 98, 0, 152); gr.addColorStop(0, '#3a3640'); gr.addColorStop(0.55, '#16141a'); gr.addColorStop(1, '#2a2730');
    path(lens(0), gr);
    line('rgba(255,255,255,0.55)', 4, [128 + s * 30, 112], [128 + s * 42, 104, 128 + s * 56, 104]); // vệt phản sáng
    line('rgba(255,255,255,0.22)', 7, [128 + s * 62, 140], [128 + s * 72, 134, 128 + s * 80, 124]);
    g.fillStyle = '#e8e8ee'; for (const dy of [-6, 4]) { g.beginPath(); g.arc(128 + s * 88, 104 + dy, 1.8, 0, 7); g.fill(); } // 2 đinh bạc ở góc kính
    soft(128 + s * 40, 162, 22, 6, '120,70,60', 0.18); // bóng kính trên má
  }
  path([[113, 108], [128, 104, 143, 108], [143, 115], [128, 111, 113, 115]], '#0b090c'); // cầu kính
  soft(128, 194, 18, 6, '150,90,80', 0.24);
  line('rgba(150,90,78,0.32)', 1.8, [123, 198], [122, 204, 119, 209]); line('rgba(150,90,78,0.32)', 1.8, [133, 198], [134, 204, 137, 209]);
  // môi đỏ căng
  path([[96, 226], [106, 222, 114, 214, 122, 216], [128, 220], [134, 216], [142, 214, 150, 222, 160, 226], [146, 229, 128, 228], [110, 229, 96, 226]], '#c41e2c');
  path([[98, 227], [112, 231, 128, 231], [144, 231, 158, 227], [152, 247, 128, 249], [104, 247, 98, 227]], '#e0303a');
  soft(122, 238, 14, 5, '255,190,190', 0.6); soft(124, 219, 8, 3, '255,170,170', 0.4);
  line('#8a1420', 2.2, [96, 226], [128, 232, 160, 226]);
  line('rgba(150,60,60,0.5)', 2, [94, 223], [92, 227, 95, 231]); line('rgba(150,60,60,0.5)', 2, [162, 223], [164, 227, 161, 231]); // khoé môi cười mỉm
  soft(128, 256, 22, 6, '150,90,80', 0.22);
});
function emiuHead(k, skin) {
  const hh = k.hh, HAIR = '#3a1c14', HI = '#7a3e24', HI2 = '#9a5a36';
  addFace(k, emiuFace());
  nose3d(k, skin, -0.088, 0.028, 0.025, 0.262);
  const cap = (col, r, ps, pl, th, rx = 0) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), col, { outline: true, ot: 1.03 }), 0, 0, 0, rx);
  // tóc dài nâu ánh đồng, rẽ ngôi giữa, ôm hai bên má, buông qua vai xuống ngực
  cap(HAIR, 0.285, Math.PI - 0.5, Math.PI + 1.0, 1.95);
  cap(HAIR, 0.291, 0, Math.PI * 2, 0.86, -0.1);
  k.sph(hh, 0.2, HAIR, 0, 0.2, -0.02).scale.set(1.18, 0.78, 1.2);
  for (const s of [-1, 1]) {
    for (const [a, b, w, c] of [ // mái rẽ ngôi giữa vén sang hai bên trán
      [[s * 0.01, 0.31, 0.1], [s * 0.15, 0.13, 0.262], 0.075, HAIR], [[s * 0.05, 0.31, 0.07], [s * 0.24, 0.07, 0.2], 0.08, HI],
      [[s * 0.12, 0.27, 0.06], [s * 0.285, -0.02, 0.13], 0.07, HAIR],
      // tóc ôm má, dài qua cằm xuống vai
      [[s * 0.25, 0.12, 0.14], [s * 0.24, -0.38, 0.17], 0.075, HAIR], [[s * 0.27, 0.1, 0.08], [s * 0.3, -0.55, 0.12], 0.085, HI],
      [[s * 0.29, 0.05, 0.0], [s * 0.33, -0.72, 0.08], 0.09, HAIR], [[s * 0.22, 0.0, 0.15], [s * 0.2, -0.62, 0.2], 0.06, HI2],
      // phần tóc sau lưng
      [[s * 0.2, 0.1, -0.16], [s * 0.26, -0.82, -0.2], 0.11, HAIR], [[s * 0.08, 0.15, -0.22], [s * 0.1, -0.9, -0.24], 0.12, HI], [[0, 0.15, -0.24], [0, -0.92, -0.26], 0.12, HAIR],
    ]) lock(hh, c, a, b, w, 0.6);
  }
  for (const s of [-1, 1]) put(hh, M(G.tor(0.026, 0.006, 12), '#e7c24b'), s * 0.27, -0.1, 0.02, 0, Math.PI / 2, 0); // khuyên tai vòng vàng
}

// "Anh Hoàng": mặt tròn đầy, má bầu, mắt một mí híp cười, mày đen thẳng, mũi tròn, môi mỏng cười mỉm, da sáng
const hoangFace = () => paintFace('hoang', ({ path, line, soft, brow, eye, dots }) => {
  soft(128, 70, 62, 28, '255,232,214', 0.32); soft(128, 160, 14, 38, '255,232,216', 0.34); soft(128, 270, 26, 12, '255,228,210', 0.28);
  for (const s of [-1, 1]) {
    soft(128 + s * 62, 176, 40, 32, '236,120,110', 0.2); soft(128 + s * 64, 166, 20, 14, '255,232,218', 0.3);
    soft(128 + s * 88, 210, 22, 58, '150,90,75', 0.16);
    brow(s, [18, 100], [46, 92, 82, 98], 9, 4, '28,20,20', 0.88);
    soft(128 + s * 50, 116, 28, 10, '170,110,95', 0.22);
    eye(s, 50, 126, 21, 5.5, 4, 2.5, '#24160f');
    line('rgba(140,85,72,0.5)', 1.6, [128 + s * 30, 119], [128 + s * 51, 112, 128 + s * 72, 120]);
    line('rgba(150,92,80,0.4)', 1.8, [128 + s * 31, 137], [128 + s * 51, 146, 128 + s * 70, 135]);
    line('rgba(140,80,66,0.22)', 4, [128 + s * 13, 128], [128 + s * 10, 150, 128 + s * 17, 170]);
    line('rgba(135,70,58,0.6)', 2.6, [128 + s * 29, 172], [128 + s * 40, 186, 128 + s * 26, 192]);
  }
  soft(128, 196, 22, 7, '130,65,55', 0.28);
  line('rgba(140,78,66,0.3)', 2, [123, 200], [123, 207, 119, 213]); line('rgba(140,78,66,0.3)', 2, [133, 200], [133, 207, 137, 213]);
  path([[94, 224], [106, 222, 116, 216, 123, 218], [128, 221], [133, 218], [140, 216, 150, 222, 162, 223], [146, 229, 128, 229], [110, 229, 94, 224]], '#b8706a');
  path([[97, 226], [112, 230, 128, 230], [144, 230, 159, 224], [150, 240, 128, 241], [106, 240, 97, 226]], '#cf8a82');
  soft(124, 234, 14, 5, '255,220,214', 0.5);
  line('#7a3a34', 2.4, [93, 222], [128, 235, 163, 221]); // cười mỉm
  line('rgba(140,80,66,0.45)', 2, [90, 218], [89, 223, 93, 227]); line('rgba(140,80,66,0.45)', 2, [166, 217], [167, 222, 163, 226]);
  soft(128, 252, 26, 6, '130,70,58', 0.24);
  dots(30, 100, 206, 56, 8, '80,60,56', 0.18);
});
function hoangHead(k, skin) {
  const hh = k.hh, HAIR = '#141217';
  hh.scale.set(1.03, 1, 1.01); // mặt tròn đầy
  addFace(k, hoangFace());
  nose3d(k, skin, -0.092, 0.036, 0.031, 0.264);
  ears(k, skin, '#d09a80', 0.262, 1.08, 0.14);
  const cap = (r, ps, pl, th, rx = 0) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), HAIR, { outline: true, ot: 1.03 }), 0, 0, 0, rx);
  // tóc đen dày, bồng trên đỉnh, mái dài chải lệch phủ trán
  cap(0.284, Math.PI - 0.42, Math.PI + 0.84, 1.75);
  cap(0.292, 0, Math.PI * 2, 0.95, -0.12);
  cap(0.284, Math.PI * 1.5 - 1.15, 2.3, 2.2);
  k.sph(hh, 0.21, HAIR, 0.01, 0.2, -0.01).scale.set(1.22, 0.82, 1.2);
  for (const [x, y, z, r] of [[-0.1, 0.28, -0.04, 0.13], [0.11, 0.29, -0.02, 0.13], [0.0, 0.31, 0.06, 0.12], [0.0, 0.25, -0.17, 0.14], [-0.15, 0.24, 0.08, 0.1]]) k.sph(hh, r, HAIR, x, y, z).scale.set(1.15, 0.66, 1.1);
  for (const [a, b, w] of [ // mái chải chéo sang phải người nhìn, phủ gần tới lông mày
    [[0.1, 0.31, 0.1], [-0.02, 0.1, 0.275], 0.075], [[0.15, 0.3, 0.08], [0.07, 0.11, 0.27], 0.07], [[0.04, 0.31, 0.11], [-0.1, 0.105, 0.265], 0.075],
    [[-0.04, 0.3, 0.1], [-0.18, 0.1, 0.235], 0.075], [[-0.12, 0.28, 0.08], [-0.25, 0.06, 0.17], 0.07], [[0.2, 0.27, 0.07], [0.165, 0.1, 0.235], 0.07],
    [[0.23, 0.22, 0.04], [0.28, 0.0, 0.11], 0.06], [[-0.22, 0.2, 0.04], [-0.285, -0.02, 0.1], 0.06],
    [[0.0, 0.3, 0.16], [0.03, 0.12, 0.282], 0.03], [[-0.08, 0.29, 0.15], [-0.07, 0.11, 0.276], 0.026],
  ]) lock(hh, HAIR, a, b, w);
  // kính gọng kim loại mảnh màu bạc, mắt kính hơi rộng
  const GL = '#8a8e98';
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); put(hh, g, s * 0.1, 0.004, 0.288, 0, s * 0.24, 0);
    k.box(g, 0.14, 0.011, 0.01, '#3a3c44', 0, 0.044, 0); k.box(g, 0.13, 0.008, 0.008, GL, 0, -0.044, 0);
    for (const e of [-1, 1]) k.box(g, 0.009, 0.09, 0.008, GL, e * 0.066, 0, 0);
    put(g, new THREE.Mesh(G.plane(0.122, 0.082), new THREE.MeshBasicMaterial({ color: '#dff0ff', transparent: true, opacity: 0.14, depthWrite: false })), 0, 0, 0.002).renderOrder = 3;
    const A = new THREE.Vector3(s * 0.166, 0.036, 0.27), B = new THREE.Vector3(s * 0.276, 0.02, 0.0), d = B.clone().sub(A);
    const arm = k.box(hh, 0.008, 0.01, d.length(), GL, 0, 0, 0); arm.position.copy(A).addScaledVector(d, 0.5); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
  }
  k.box(hh, 0.06, 0.009, 0.009, GL, 0, 0.03, 0.302);
}
// chữ "YONEX" trên áo
let yonexTex;
function yonexLogo() {
  if (!yonexTex) yonexTex = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#c8e632'; g.beginPath(); g.moveTo(10, 50); g.lineTo(28, 12); g.lineTo(44, 12); g.lineTo(26, 50); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.font = 'bold 46px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('YONEX', 54, h / 2 + 2);
  });
  return yonexTex;
}
// vợt cầu lông (gốc ở chuôi cầm, mặt vợt hướng +Y)
export function badmintonRacket(frame = '#1a3aa8', accent = '#c8e632') {
  const g = new THREE.Group(), P = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0, o = true) => put(g, M(geo, c, { outline: o, ot: 1.12 }), x, y, z, rx, ry, rz);
  P(G.cyl(0.024, 0.026, 0.2, 10), '#f4f4f8', 0, 0, 0); P(G.cyl(0.028, 0.028, 0.02, 10), accent, 0, 0.1, 0, 0, 0, 0, false);
  P(G.cyl(0.008, 0.008, 0.36, 6), '#2a2c34', 0, 0.28, 0);
  P(G.cone(0.03, 0.06, 6), frame, 0, 0.46, 0, Math.PI);
  const head = new THREE.Group(); put(g, head, 0, 0.62, 0); head.scale.set(0.78, 1, 1);
  put(head, M(G.tor(0.15, 0.012, 24), frame, { outline: true, ot: 1.3 }), 0, 0, 0);
  put(head, M(G.tor(0.15, 0.006, 24, Math.PI * 0.5), accent, { outline: false }), 0, 0, 0.004, 0, 0, Math.PI * 0.25);
  const str = new THREE.MeshBasicMaterial({ color: '#f4f4f8', transparent: true, opacity: 0.55 });
  for (let i = -4; i <= 4; i++) { const w = Math.sqrt(Math.max(0, 1 - (i / 4.6) ** 2)) * 0.29; const a = new THREE.Mesh(G.box(w, 0.003, 0.003), str); a.position.y = i * 0.032; head.add(a); const b = new THREE.Mesh(G.box(0.003, w, 0.003), str); b.position.x = i * 0.032; head.add(b); }
  return g;
}

// Thư ký của Anh Thuận: sơ mi trắng xắn tay, chân váy bút chì đen, tất đen, giày cao gót đế đỏ, thẻ đeo cổ, tóc đen dài
// dáng đồng hồ cát: thay thân trụ bằng thân eo thon (vai – ngực nở, eo thắt, hông loe), chân dài thêm legK
function curvy(k, legK = 1.2) {
  const g = new THREE.LatheGeometry([[0.122, -0.3], [0.108, -0.22], [0.098, -0.13], [0.11, -0.02], [0.15, 0.1], [0.164, 0.2], [0.17, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
  const tm = k.fighter.torsoMesh; tm.geometry = g; for (const c of tm.children) if (c.userData.outline) c.geometry = g;
  for (const lg of [k.LL, k.LR]) lg.hip.scale.y = legK;
  k.fighter.bodyY = 0.95 + (legK - 1) * 0.9; k.body.position.y = k.fighter.bodyY;
}
function secretary(prop) {
  return {
    // dáng cao (scale 1.12, kéo dài thêm theo chiều dọc ở main.js), eo thon, váy bút chì ôm hông nở
    spec: () => base('#fbfbfd', '#121216', '#0c0c10', { sleeve: '#fbfbfd', sleeveShort: true, leg: '#3c2e36', shin: '#3c2e36', skin: '#ffe3d2', scale: 1.12 }),
    dress(k) {
      const skin = '#ffe3d2', W = '#fbfbfd', tp = k.tp;
      curvy(k, 1.22); // chân dài, eo thon
      const tri = (col, w, y0, y1, z0, z1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w, y0, z0, 0, y1, z1, w, y0, z0], 3)); g.computeVertexNormals(); put(tp, M(g, col, { side: THREE.DoubleSide }), 0, 0, 0); };
      tri(skin, 0.06, 0.6, 0.48, 0.13, 0.134); // cổ áo mở
      for (const s of [-1, 1]) k.box(tp, 0.075, 0.075, 0.016, W, s * 0.06, 0.585, 0.128, -0.25, s * 0.3, -s * 0.5, true); // cổ sơ mi
      for (const y of [0.44, 0.36, 0.28, 0.2]) k.sph(tp, 0.011, '#d8d8e0', 0, y, 0.131, false); // hàng cúc
      for (const a of [k.L, k.R]) put(a.el, M(G.cyl(0.062, 0.068, 0.07, 12), W, { outline: true }), 0, -0.03, 0); // tay áo xắn
      // vòng một đầy đặn: hai khối ngực căng dưới áo sơ mi, đường chiết eo
      for (const s of [-1, 1]) put(tp, M(G.sph(0.108, 16, 12), W, { outline: true, ot: 1.04 }), s * 0.074, 0.41, 0.09).scale.set(1, 0.92, 1);
      k.box(tp, 0.006, 0.05, 0.012, '#d8d8e0', 0, 0.4, 0.172); // khe áo giữa ngực
      // eo thắt bằng thắt lưng bản nhỏ, vòng ba nở: hông rộng + mông tròn dưới váy bút chì
      k.belt('#121216', 0.05, 0.03, 1.02);
      k.box(k.body, 0.05, 0.035, 0.02, '#e7c24b', 0, 0.03, 0.117); // khoá thắt lưng vàng
      // váy bút chì dáng đồng hồ cát: thắt ở eo, nở ở hông rồi ôm dần xuống gối
      const prof = [[0.122, 0.07], [0.17, 0.02], [0.228, -0.07], [0.248, -0.15], [0.22, -0.26], [0.195, -0.36], [0.18, -0.4]].reverse().map(([r, y]) => new THREE.Vector2(r, y)); // từ dưới lên: pháp tuyến quay ra ngoài
      put(k.body, M(new THREE.LatheGeometry(prof, 22), '#121216', { outline: true, ot: 1.03 }), 0, 0, 0).scale.z = 0.84;
      for (const s of [-1, 1]) put(k.body, M(G.sph(0.128, 14, 10), '#121216', { outline: false }), s * 0.085, -0.13, -0.09).scale.set(1, 0.95, 0.92); // mông tròn (chìm một phần vào váy)
      k.box(k.body, 0.012, 0.12, 0.012, '#121216', 0, -0.34, -0.17); // xẻ tà sau
      // thẻ nhân viên kẹp bên hông
      k.box(k.body, 0.06, 0.08, 0.01, '#1a1a22', 0.15, -0.06, 0.15, 0, 0.75, 0, true); k.box(k.body, 0.046, 0.055, 0.012, '#f4f4f8', 0.152, -0.058, 0.153, 0, 0.75); k.box(k.body, 0.024, 0.02, 0.013, '#5a8ad8', 0.154, -0.045, 0.154, 0, 0.75);
      // vòng tay vàng, khuyên tai
      put(k.L.hand, M(G.tor(0.062, 0.012, 14), '#e7c24b'), 0, 0.07, 0, Math.PI / 2);
      for (const s of [-1, 1]) k.sph(k.hh, 0.016, '#e7c24b', s * 0.262, -0.06, 0, false);
      // giày cao gót đen, đế đỏ
      for (const lg of [k.LL, k.LR]) { k.box(lg.knee, 0.035, 0.08, 0.035, '#0c0c10', 0, -0.44, -0.095, 0.15); k.box(lg.knee, 0.132, 0.01, 0.272, '#d0101a', 0, -0.482, 0.05); }
      // đồ cầm tay phải
      const h = new THREE.Group(); put(k.R.hand, h, 0, -0.02, 0.03);
      if (prop === 'pen') { k.cyl(h, 0.016, 0.016, 0.22, '#2a5aff', 0, 0, 0.04, 1.2); k.cyl(h, 0.018, 0.018, 0.06, '#f4f4f8', 0, 0.05, -0.04, 1.2); }
      else if (prop === 'book') k.box(h, 0.2, 0.26, 0.05, '#c8302a', 0, -0.06, 0.04, 0, 0, 0, true);
      else { put(h, M(G.cyl(0.045, 0.045, 0.2, 12), '#9ad8ff', { outline: true, opacity: 0.7 }), 0, -0.03, 0.05); k.cyl(h, 0.024, 0.024, 0.04, '#1a4ab8', 0, 0.09, 0.05); }
    },
  };
}

// vũ công của Tú Sena: áo croptop kim tuyến hở eo, quần short cạp cao, bốt cao cổ, tay cầm xấp tiền; dáng chân dài eo thon
const DANCER_COL = [['#ff3ac8', '#1a1020'], ['#ffd23a', '#1a1418'], ['#3ae0ff', '#141a26'], ['#b03aff', '#160f1e'], ['#ff4a4a', '#1a1014']];
function dancer(i) {
  const [C1, C2] = DANCER_COL[i], skin = '#ffe0cc', BOOT = '#141018';
  return {
    spec: () => base(skin, C2, BOOT, { sleeve: skin, sleeveShort: true, leg: skin, shin: BOOT, skin, scale: 1.1 }),
    dress(k) {
      const tp = k.tp; curvy(k, 1.24);
      // croptop kim tuyến: ôm ngực, để hở eo
      const top = new THREE.LatheGeometry([[0.152, 0.38], [0.168, 0.46], [0.174, 0.56], [0.17, 0.6]].map(([r, y]) => new THREE.Vector2(r + 0.006, y)), 20);
      put(tp, M(top, C1, { outline: true, ot: 1.03 }), 0, 0, 0).scale.z = 0.66;
      for (const s of [-1, 1]) put(tp, M(G.sph(0.11, 16, 12), C1, { outline: true, ot: 1.04 }), s * 0.074, 0.43, 0.09).scale.set(1, 0.9, 1);
      for (const s of [-1, 1]) k.box(tp, 0.025, 0.14, 0.02, C1, s * 0.1, 0.62, 0.05, 0.3, 0, 0); // dây áo
      for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; k.sph(tp, 0.009, '#ffffff', Math.sin(a) * 0.165, 0.39 + (j % 3) * 0.06, Math.cos(a) * 0.11, false); } // kim tuyến lấp lánh
      k.sph(tp, 0.012, '#ffe7a0', 0, 0.12, 0.072, false); // khuyên rốn
      put(tp, M(G.tor(0.058, 0.01, 18), C1), 0, 0.66, 0, Math.PI / 2); // vòng cổ choker
      // quần short cạp cao, hông nở + mông tròn
      const sh = [[0.122, 0.08], [0.17, 0.02], [0.226, -0.07], [0.244, -0.15], [0.23, -0.21]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
      put(k.body, M(new THREE.LatheGeometry(sh, 22), C2, { outline: true, ot: 1.03 }), 0, 0, 0).scale.z = 0.84;
      for (const s of [-1, 1]) put(k.body, M(G.sph(0.128, 14, 10), C2, { outline: false }), s * 0.085, -0.13, -0.09).scale.set(1, 0.95, 0.92);
      put(k.body, M(G.tor(0.15, 0.012, 20), '#e7c24b'), 0, 0.02, 0, Math.PI / 2).scale.y = 0.84; // thắt lưng xích vàng
      // bốt cao cổ gót nhọn
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.cyl(0.078, 0.07, 0.08, 12), BOOT, { outline: true }), 0, 0.0, 0); k.box(lg.knee, 0.03, 0.08, 0.03, BOOT, 0, -0.44, -0.095, 0.15); k.box(lg.knee, 0.13, 0.012, 0.27, C1, 0, -0.482, 0.05); }
      // vòng tay, khuyên tai tròn to
      for (const a of [k.L, k.R]) put(a.hand, M(G.tor(0.062, 0.012, 14), '#e7c24b'), 0, 0.07, 0, Math.PI / 2);
      for (const s of [-1, 1]) put(k.hh, M(G.tor(0.04, 0.007, 14), '#e7c24b'), s * 0.27, -0.1, 0, 0, Math.PI / 2, 0);
      // xấp tiền xoè hình quạt trên tay phải
      const h = new THREE.Group(); put(k.R.hand, h, 0, -0.04, 0.04);
      for (let j = 0; j < 5; j++) { const b = k.box(h, 0.09, 0.2, 0.006, j % 2 ? '#3ad860' : '#2ab84e', 0, 0, j * 0.004, 0, 0, (j - 2) * 0.22); b.position.x = (j - 2) * 0.025; }
    },
  };
}

// "Anh Bảy": mặt vuông góc cạnh, lông mày rậm, cười tươi lộ răng trắng, da rám nắng
const bayFace = () => paintFace('bay', ({ path, line, soft, brow, eye, dots }) => {
  soft(128, 64, 64, 30, '255,214,184', 0.3); soft(128, 154, 13, 40, '255,214,186', 0.3);
  for (const s of [-1, 1]) {
    soft(128 + s * 56, 168, 30, 22, '255,200,170', 0.28); soft(128 + s * 84, 212, 22, 56, '95,48,34', 0.24);
    brow(s, [15, 102], [46, 90, 82, 100], 12, 5, '28,18,14', 0.95);
    soft(128 + s * 48, 116, 28, 12, '120,62,46', 0.26);
    eye(s, 49, 128, 21, 6, 4, 3, '#3a2618');
    line('rgba(105,55,40,0.5)', 1.8, [128 + s * 30, 138], [128 + s * 50, 147, 128 + s * 70, 136]);
    line('rgba(110,58,42,0.3)', 4, [128 + s * 13, 122], [128 + s * 9, 150, 128 + s * 16, 172]);
    line('rgba(100,48,36,0.7)', 3, [128 + s * 30, 172], [128 + s * 42, 188, 128 + s * 27, 194]);
    line('rgba(100,50,38,0.55)', 3, [128 + s * 40, 184], [128 + s * 60, 204, 128 + s * 60, 228]); // rãnh cười
  }
  soft(128, 198, 24, 7, '95,42,32', 0.34);
  path([[72, 212], [100, 212, 128, 211], [156, 211, 184, 210], [170, 242, 128, 248], [88, 244, 72, 212]], '#5a1f1f');           // miệng cười rộng
  path([[80, 214], [128, 216, 176, 212], [172, 228, 128, 230], [86, 230, 80, 214]], '#f6f2ea');                              // hàm răng trên
  path([[96, 238], [128, 242, 160, 237], [150, 245, 128, 247], [106, 245, 96, 238]], '#ece6dc');                             // răng dưới
  path([[70, 211], [96, 202, 116, 204, 128, 207], [140, 204, 160, 202, 186, 209], [160, 212, 128, 212], [96, 213, 70, 211]], '#9a5048');
  path([[78, 232], [104, 252, 128, 255], [154, 252, 178, 230], [168, 260, 128, 264], [90, 260, 78, 232]], '#b06460');
  soft(128, 280, 34, 14, '90,48,36', 0.22); dots(60, 92, 258, 72, 30, '45,32,30', 0.18);
});
function bayHead(k, skin) {
  const hh = k.hh, HAIR = '#2a1c14';
  addFace(k, bayFace()); nose3d(k, skin, -0.094, 0.036, 0.03, 0.262); ears(k, skin, '#a8664c', 0.258, 1.1, 0.1);
  const cap = (col, r, ps, pl, th, rx = 0, o = true) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), col, { outline: o, ot: 1.03 }), 0, 0, 0, rx);
  cap('#4a3a32', 0.2755, Math.PI - 0.3, Math.PI + 0.6, 1.68, 0, false);          // hai bên cạo sát
  cap(HAIR, 0.283, 0, Math.PI * 2, 0.95, -0.12);
  k.sph(hh, 0.2, HAIR, 0, 0.19, 0.02).scale.set(1.12, 0.7, 1.15);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.05; k.sph(hh, 0.075, HAIR, x, 0.27 - Math.abs(x) * 0.25, 0.12 - Math.abs(x) * 0.3).scale.set(0.9, 0.8, 1.2); } // mái vuốt dựng
  k.fighter.glareEyes = [-1, 1].map((s) => { const e = new THREE.Mesh(G.sph(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff1828' })); e.position.set(s * 0.098, 0.012, 0.266); e.visible = false; hh.add(e); return e; });
}
// "Tú Sena" (theo ảnh mẫu): mặt dài gầy, gò má cao, lông mày mảnh nhướn lên, mắt mở to, mũi bè, miệng há to như đang nói (lộ hàm răng trên), cằm hơi nhọn
const tusenaFace = () => paintFace('tusena', ({ g, path, line, soft, brow, eye, dots }) => {
  soft(128, 60, 60, 28, '255,224,198', 0.3); soft(128, 152, 12, 40, '255,222,198', 0.32);
  for (const s of [-1, 1]) {
    soft(128 + s * 58, 160, 24, 18, '255,206,180', 0.3);                         // gò má cao
    soft(128 + s * 74, 200, 18, 50, '125,70,50', 0.28);                           // má hóp
    brow(s, [18, 100], [40, 86, 76, 92], 8, 3.5, '34,22,18', 0.9);                 // lông mày mảnh, nhướn cao
    soft(128 + s * 46, 112, 24, 10, '140,80,60', 0.16);
    eye(s, 45, 126, 19, 8, 6.5, 1, '#2a1a12');                                     // mắt mở to tròn
    line('rgba(120,66,48,0.45)', 1.6, [128 + s * 30, 140], [128 + s * 46, 148, 128 + s * 62, 139]); // bọng mắt
    line('rgba(120,70,50,0.3)', 3.5, [128 + s * 11, 122], [128 + s * 9, 152, 128 + s * 14, 172]);
    line('rgba(110,56,42,0.65)', 3, [128 + s * 31, 172], [128 + s * 44, 188, 128 + s * 28, 196]);   // cánh mũi bè
    line('rgba(115,60,44,0.5)', 2.6, [128 + s * 44, 186], [128 + s * 58, 208, 128 + s * 50, 236]);  // rãnh mũi – má khi há miệng
  }
  soft(128, 198, 24, 8, '110,52,40', 0.34);
  // miệng há to: khoang miệng tối, hàm răng trên, lưỡi, môi mỏng
  path([[96, 214], [112, 206, 128, 207], [146, 206, 162, 214], [166, 236, 150, 252], [128, 262, 106, 252], [92, 236, 96, 214]], '#3a1214');
  path([[102, 214], [128, 210, 156, 214], [154, 224, 128, 226], [104, 224, 102, 214]], '#f4efe6');
  g.strokeStyle = 'rgba(150,130,120,0.6)'; g.lineWidth = 1.2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(128 + i * 7.5, 212); g.lineTo(128 + i * 7.5, 224); g.stroke(); }
  path([[108, 246], [128, 236, 148, 246], [142, 256, 128, 258], [114, 256, 108, 246]], '#b0484c');
  path([[94, 213], [110, 202, 128, 204], [146, 202, 164, 213], [146, 209, 128, 209], [110, 209, 94, 213]], '#a8584e');   // môi trên
  path([[94, 236], [104, 258, 128, 264], [152, 258, 164, 236], [154, 266, 128, 270], [102, 266, 94, 236]], '#b86a62');   // môi dưới
  soft(128, 290, 26, 10, '100,56,42', 0.2); dots(24, 104, 272, 48, 22, '50,34,30', 0.1);
});
function tusenaHead(k, skin) {
  const hh = k.hh, HAIR = '#121014';
  addFace(k, tusenaFace()); nose3d(k, skin, -0.094, 0.04, 0.03, 0.262); ears(k, skin, '#b07a5c', 0.258, 1.2, 0.22); // tai to, vểnh
  const cap = (col, r, ps, pl, th, rx = 0, o = true) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), col, { outline: o, ot: 1.03 }), 0, 0, 0, rx);
  cap('#2a2224', 0.2752, Math.PI - 0.3, Math.PI + 0.6, 1.6, 0, false);          // hai bên tỉa ngắn
  cap(HAIR, 0.284, 0, Math.PI * 2, 0.98, -0.08);
  k.sph(hh, 0.2, HAIR, 0.02, 0.19, -0.01).scale.set(1.12, 0.74, 1.18);            // đỉnh đầu hơi bồng
  // mái rẽ ngôi lệch, hất chéo xuống bên phải mặt (phía -x), phủ một phần trán
  for (let i = 0; i < 8; i++) {
    const u = i / 7, x = 0.16 - u * 0.33, y = 0.235 - u * 0.1, z = 0.2 - Math.abs(x) * 0.28;
    k.sph(hh, 0.065, HAIR, x, y, z).scale.set(1.15, 0.6, 1.05);
  }
  for (const [x, y, rz] of [[-0.12, 0.13, 0.9], [-0.05, 0.15, 0.7], [0.03, 0.18, 0.55]]) k.cone(hh, 0.04, 0.14, HAIR, x, y, 0.235, 1.2, 0, rz, 5); // lọn mái nhọn rủ chéo
  for (const [x, z] of [[0.08, 0.02], [-0.06, -0.06], [0.0, -0.14]]) k.cone(hh, 0.045, 0.1, HAIR, x, 0.3, z, -0.2, 0, x * 2, 5);                   // vài lọn dựng lởm chởm
  // tai nghe có dây nhét tai (bên trái), dây thả xuống
  k.sph(hh, 0.022, '#1a1a1e', 0.262, -0.02, 0.01, false);
  put(hh, M(G.cyl(0.004, 0.004, 0.3, 4), '#1a1a1e', { outline: false }), 0.24, -0.18, 0.04, 0.12, 0, 0.12);
}

// chữ số trên áo
const numTex = (n, col) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = col; g.font = 'bold 110px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// áo MixiGaming: áo thun đen trơn, hình in cắt từ ảnh áo thật (public/faces/mixi-*.jpg); nền đen của ảnh được làm trong suốt
const printTex = {};
function mixiPrint(name, w, h) {
  if (printTex[name]) return printTex[name];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = printTex[name] = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) p[i + 3] = Math.max(0, Math.min(255, (Math.max(p[i], p[i + 1], p[i + 2]) - 40) * 8));
    g.putImageData(d, 0, 0); t.needsUpdate = true;
  };
  img.src = '/faces/' + name + '.jpg';
  return t;
}
function mixiShirt(k) {
  const print = (tex, w, h, y, z, ry) => {
    const p = new THREE.Mesh(G.plane(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    put(k.tp, p, 0, y, z, 0, ry, 0); p.renderOrder = 2;
  };
  print(mixiPrint('mixi-front', 600, 144), 0.32, 0.077, 0.38, 0.147, 0);   // trước ngực: chữ MIXIGAMING
  print(mixiPrint('mixi-back', 568, 584), 0.3, 0.308, 0.37, -0.147, Math.PI); // sau lưng: mặt hoạt hình + chữ
  k.belt('#101014', 0.06, 0.04, 1.1);
}
const mixiSpec = (o = {}) => () => base('#16161b', '#2a2c36', '#e8e8ec', { sleeveShort: true, ...o });

// mặt 5 anh em vẽ theo ảnh trong public/image. eye: [nửa ngang, mí trên, mí dưới, xếch] · brow: [dày đầu, dày đuôi] · mouth: grin (cười lộ răng) | smirk | pout
const MATE = {
  do: { scale: 1.04 },
  ranbo: { eye: [20, 5, 3.5, 5], brow: [9, 4], mouth: 'grin', blush: 0.22, nose: [0.036, 0.029], scale: 1.03 },
  nhim: { eye: [19, 6.5, 4.5, 4], brow: [8, 4], mouth: 'pout', blush: 0.14, nose: [0.028, 0.025], scale: 1.02, glass: ['#8c7a50', 0.12, 0.098, 0.009] },
  ben: { eye: [19, 4, 2.5, 3], brow: [8, 4], mouth: 'grin', blush: 0.28, nose: [0.04, 0.031], scale: 1, glass: ['#141318', 0.13, 0.082, 0.015] },
  khoi: { eye: [19, 4.5, 3, 3], brow: [9, 5], mouth: 'grin', blush: 0.24, nose: [0.04, 0.031], scale: 1.04, glass: ['#141318', 0.125, 0.074, 0.013] },
  kho: { eye: [21, 7, 4.5, 6], brow: [13, 6], mouth: 'smirk', blush: 0.14, nose: [0.033, 0.028], scale: 1.08 },
};
const mateFace = (id) => paintFace('mixi_' + id, ({ g, path, line, soft, brow, eye, dots }) => {
  const F = MATE[id];
  soft(128, 66, 62, 30, '255,220,196', 0.3); soft(128, 154, 13, 40, '255,220,198', 0.3);
  for (const s of [-1, 1]) {
    soft(128 + s * 58, 170, 32, 24, '220,100,90', F.blush);
    brow(s, [17, 103], [47, 91, 81, 101], F.brow[0], F.brow[1], '26,18,16', 0.92);
    eye(s, 48, 126, ...F.eye, '#2a1710');
    line('rgba(120,66,52,0.45)', 1.7, [128 + s * 29, 117], [128 + s * 49, 108, 128 + s * 71, 116]);
    line('rgba(120,66,52,0.3)', 4, [128 + s * 13, 126], [128 + s * 10, 150, 128 + s * 17, 172]);
    if (F.mouth === 'grin') line('rgba(120,60,46,0.5)', 2.6, [128 + s * 36, 184], [128 + s * 56, 202, 128 + s * 57, 224]);
  }
  soft(128, 197, 22, 7, '110,52,40', 0.3);
  if (F.mouth === 'grin') {
    path([[82, 216], [128, 220, 174, 215], [162, 246, 128, 248], [94, 246, 82, 216]], '#5e2222');
    path([[88, 218], [128, 221, 168, 217], [162, 231, 128, 232], [94, 231, 88, 218]], '#f6f1e8');
    g.strokeStyle = 'rgba(150,130,120,0.5)'; g.lineWidth = 1.1; for (const x of [102, 115, 128, 141, 154]) { g.beginPath(); g.moveTo(x, 220); g.lineTo(x, 231); g.stroke(); }
    path([[80, 215], [104, 209, 128, 213], [152, 209, 176, 214], [128, 220, 80, 215]], '#a85a55');
    path([[86, 231], [128, 252, 170, 230], [156, 257, 128, 258], [100, 257, 86, 231]], '#b86e68');
  } else {
    const up = F.mouth === 'smirk' ? 5 : 0, w = F.mouth === 'pout' ? 24 : 34;
    path([[128 - w, 230], [116, 218, 128, 222], [140, 218, 128 + w, 230 - up], [128, 232, 128 - w, 230]], '#a2574f');
    path([[128 - w + 3, 231], [128, 233, 128 + w - 3, 231 - up], [128 + w * 0.6, 246, 128, 247], [128 - w * 0.6, 246, 128 - w + 3, 231]], '#bd716a');
    line('#5a2a28', 2.4, [128 - w, 230], [128, 233, 128 + w, 230 - up]);
    if (F.mouth === 'smirk') dots(70, 100, 206, 56, 9, '45,30,26', 0.3);
  }
  soft(128, 256, 24, 6, '90,45,35', 0.28);
});
// mặt anh Độ lấy từ ảnh (public/faces/domixi.jpg). Để liền với đầu và thân: kéo nền da của ảnh về đúng màu da DO_SKIN
// (giữ chi tiết mắt mũi miệng, bỏ bớt vùng chói / tối của đèn phòng), viền mờ rộng, và đổ bóng toon giống phần da còn lại
const DO_SKIN = '#cb9473';
let doTex;
function doFace() {
  if (doTex) return doTex;
  const W = 512, H = 614, layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [c, g] = layer();
  doTex = new THREE.CanvasTexture(c); doTex.colorSpace = THREE.SRGBColorSpace; doTex.anisotropy = 4;
  g.fillStyle = DO_SKIN; g.fillRect(0, 0, W, H); // trong lúc chờ ảnh tải: màu da trơn
  const img = new Image();
  img.onload = () => {
    const [, sharp] = layer(), [, soft] = layer();
    sharp.drawImage(img, 0, 0, W, H);
    soft.filter = 'blur(38px)'; soft.drawImage(img, 0, 0, W, H);
    const out = sharp.getImageData(0, 0, W, H), p = out.data, low = soft.getImageData(0, 0, W, H).data;
    const skin = [1, 3, 5].map((n) => parseInt(DO_SKIN.slice(n, n + 2), 16)), avg = [0, 0, 0];
    let n = 0; // màu da trung bình của ảnh: trán và hai má
    for (const [x0, y0] of [[220, 90], [110, 330], [350, 330]]) for (let y = y0; y < y0 + 50; y++) for (let x = x0; x < x0 + 50; x++) { for (let k = 0; k < 3; k++) avg[k] += p[(y * W + x) * 4 + k]; n++; }
    for (let i = 0; i < p.length; i += 4) {
      // w: 1 ở giữa mặt, giảm dần về 0 ở rìa → rìa là đúng màu da đầu nên không còn đường viền
      const x = (i / 4) % W, y = Math.floor(i / 4 / W), d = Math.cbrt(Math.abs((x - 256) / 235) ** 3 + Math.abs((y - 340) / 285) ** 3);
      const t = Math.max(0, Math.min(1, (1 - d) / 0.28)), w = t * t * (3 - 2 * t);
      for (let k = 0; k < 3; k++) p[i + k] = skin[k] + w * (p[i + k] - low[i + k] + 0.3 * (low[i + k] - avg[k] / n)); // Uint8ClampedArray tự cắt 0..255
      p[i + 3] = 255; // đặc hoàn toàn: không dùng trong suốt để khỏi có mép tối
    }
    g.putImageData(out, 0, 0);
    g.fillStyle = '#2a120c'; g.beginPath(); g.arc(427, 451, 8, 0, 7); g.fill(); // nốt ruồi đậm hơn cho dễ thấy
    doTex.needsUpdate = true;
  };
  img.src = '/faces/domixi.jpg';
  return doTex;
}
let doMat;
function addDoFace(k) {
  addFace(k, doFace());
  if (!doMat) { doMat = toon('#ffffff', { soft: true }).clone(); Object.assign(doMat, { map: doFace(), polygonOffset: true, polygonOffsetFactor: -2 }); }
  k.hh.children[k.hh.children.length - 1].material = doMat;
}
function mateHead(k, skin, id) {
  const F = MATE[id], hh = k.hh;
  if (id === 'do') addDoFace(k); // ảnh đã có sẵn mũi
  else { addFace(k, mateFace(id)); nose3d(k, skin, -0.093, F.nose[0], F.nose[1]); }
  ears(k, skin, '#a86a54', 0.258, 1.1, 0.14);
  const HAIR = id === 'nhim' ? '#1c1618' : '#121014';
  const cap = (col, r, ps, pl, th, rx = 0, o = true) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), col, { outline: o, ot: 1.03 }), 0, 0, 0, rx);
  const tuft = (x, y, z, r, len, rx, rz) => { k.cone(hh, r, len, HAIR, x, y, z, rx, 0, rz, 6); };
  const shaved = id === 'do' || id === 'ranbo' || id === 'ben' || id === 'khoi'; // hai bên cạo sát
  cap(shaved ? '#4a3c3a' : HAIR, 0.2765, Math.PI - 0.3, Math.PI + 0.6, 1.7, 0, false);
  cap(HAIR, 0.28, Math.PI - 0.24, Math.PI + 0.48, shaved ? 1.1 : 1.5);
  cap(HAIR, 0.29, 0, Math.PI * 2, 0.88, -0.08);
  if (id === 'do') { // mái vuốt dựng, chải ngược ra sau
    k.sph(hh, 0.16, HAIR, 0, 0.22, -0.02).scale.set(1.05, 0.75, 1.25);
    k.sph(hh, 0.12, HAIR, 0.01, 0.275, 0.06).scale.set(1.35, 0.7, 1.45);
    for (let i = 0; i < 7; i++) { const t = (i - 3) / 3; tuft(t * 0.135, 0.31 - t * t * 0.06, 0.145 - t * t * 0.05, 0.048, 0.15 - Math.abs(t) * 0.03, -0.55, -t * 0.4); }
  } else if (id === 'ranbo') { // vuốt dựng, hất sang một bên
    k.sph(hh, 0.17, HAIR, 0.02, 0.23, 0.02).scale.set(1.15, 0.75, 1.2);
    k.sph(hh, 0.11, HAIR, 0.05, 0.3, 0.11).scale.set(1.5, 0.75, 1);
  } else if (id === 'khoi') { // ngắn, dựng nhẹ phía trước
    k.sph(hh, 0.2, HAIR, 0, 0.18, -0.01).scale.set(1.08, 0.74, 1.1);
    for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; tuft(t * 0.15, 0.285 - t * t * 0.07, 0.14 - t * t * 0.05, 0.04, 0.09, 0.4, -t * 0.5); }
  } else if (id === 'ben') { // mái bằng dài rủ giữa trán
    k.sph(hh, 0.2, HAIR, 0, 0.18, 0).scale.set(1.12, 0.78, 1.15);
    for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; tuft(t * 0.13, 0.17 - t * t * 0.02, 0.235 - t * t * 0.05, 0.034, 0.15, Math.PI - 0.3, -t * 0.2); }
  } else if (id === 'nhim') { // tóc xù bồng, mái rối phủ trán
    k.sph(hh, 0.22, HAIR, 0, 0.19, -0.02).scale.set(1.28, 0.85, 1.22);
    for (const s of [-1, 1]) k.sph(hh, 0.11, HAIR, s * 0.22, 0.12, -0.04).scale.set(0.8, 1.1, 1.2);
    for (let i = 0; i < 11; i++) { const t = (i - 5) / 5; tuft(t * 0.19, 0.18 - t * t * 0.04 + (i % 2) * 0.018, 0.22 - t * t * 0.09, 0.045, 0.14, Math.PI - 0.45, (i % 3 - 1) * 0.35 - t * 0.3); }
    k.tor(hh, 0.022, 0.006, '#d8dce4', 0.272, -0.075, 0, 0, Math.PI / 2);
  } else { // rẽ ngôi lệch, mái dài vắt sang bên
    k.sph(hh, 0.2, HAIR, 0, 0.19, -0.01).scale.set(1.15, 0.8, 1.15);
    k.sph(hh, 0.12, HAIR, -0.07, 0.265, 0.11).scale.set(1.3, 0.7, 1.05);
    k.sph(hh, 0.085, HAIR, 0.13, 0.235, 0.12).scale.set(1.1, 0.7, 1);
    for (let i = 0; i < 4; i++) tuft(-0.08 - i * 0.045, 0.19 - i * 0.025, 0.225 - i * 0.025, 0.035, 0.13, Math.PI - 0.5, -0.7);
  }
  if (F.glass) { // gọng kính
    const [col, w, h, t] = F.glass, y = 0.008, z = 0.292;
    for (const s of [-1, 1]) {
      const x = s * 0.096;
      for (const d of [-1, 1]) { k.box(hh, w, t, 0.01, col, x, y + (d * h) / 2, z, 0, s * 0.22); k.box(hh, t, h, 0.01, col, x + (d * w) / 2, y, z - d * s * 0.014, 0, s * 0.22); }
      k.box(hh, 0.008, 0.01, 0.25, col, s * 0.255, y + 0.02, 0.15, 0, s * 0.12);
    }
    k.box(hh, 0.07, 0.009, 0.01, col, 0, y + 0.018, z + 0.012);
  }
}
const mixiMate = (id, skin, o = {}) => ({
  spec: mixiSpec({ skin, noHair: true, noFace: true, head: 'mixi_' + id, scale: MATE[id].scale, ...o }),
  dress(k) { mixiShirt(k); mateHead(k, skin, id); },
});

// Beerus theo ảnh: da tím xám, đầu thon dần xuống cằm, tai cực to dựng chéo, mắt vàng xếch đồng tử dọc, mũi mèo nhỏ
const BEERUS = '#8d74a6';
const beerusFace = () => paintFace('beerus', ({ g, path, line, soft }) => {
  soft(128, 70, 60, 30, '205,180,230', 0.35); soft(128, 150, 12, 44, '205,180,230', 0.4);
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    soft(X(52), 120, 40, 22, '60,35,85', 0.45); soft(X(70), 196, 28, 42, '55,30,80', 0.3);
    const eye = [[X(17), 138], [X(44), 112, X(86), 104], [X(72), 136, X(46), 142], [X(28), 146, X(17), 138]];
    path(eye, '#f2d43a');
    g.save(); g.beginPath(); g.moveTo(...eye[0]); for (const q of eye.slice(1)) g.quadraticCurveTo(...q); g.clip();
    g.fillStyle = '#e8a818'; g.beginPath(); g.ellipse(X(46), 126, 14, 17, 0, 0, 7); g.fill();
    g.fillStyle = '#140a10'; g.beginPath(); g.ellipse(X(46), 126, 3.2, 14, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(46) - 4, 120, 2.2, 0, 7); g.fill();
    g.restore();
    line('#1c0f26', 6.5, [X(14), 140], [X(42), 108, X(89), 102]); // mí trên + viền đuôi mắt
    line('#1c0f26', 2.8, [X(86), 105], [X(70), 140, X(30), 143]);
    line('rgba(45,22,66,0.75)', 4, [X(10), 122], [X(42), 94, X(84), 86]); // gờ mày
    line('rgba(45,22,66,0.5)', 2.5, [X(12), 146], [X(17), 172, X(12), 186]); // sống mũi
  }
  path([[112, 187], [128, 182, 144, 187], [136, 197, 128, 200], [120, 197, 112, 187]], '#4a2c56');
  line('#2a1436', 2.4, [128, 199], [128, 207, 128, 213]);
  line('#2a1436', 3.4, [98, 220], [114, 212, 128, 214]); line('#2a1436', 3.4, [128, 214], [142, 212, 160, 218]);
  line('rgba(45,22,66,0.45)', 2.4, [112, 232], [128, 236, 144, 232]);
});
function beerusHead(k) {
  addFace(k, beerusFace());
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); put(k.hh, ear, s * 0.17, 0.14, -0.03, -0.05, 0, -s * 0.68);
    k.cone(ear, 0.18, 0.68, BEERUS, 0, 0.32, 0, 0, 0, 0, 8); ear.children[0].scale.z = 0.38;
    put(ear, M(G.cone(0.115, 0.5, 8), '#c98aa8', { outline: false }), 0, 0.28, 0.045).scale.z = 0.22;
    k.tor(ear, 0.03, 0.007, '#e7b94b', s * 0.12, 0.1, 0.03);
  }
}

// bộ cơ động lập thể: hộp kiếm hai bên hông, bình khí nén, cụm tời sau thắt lưng, đầu phóng móc, ống dẫn và đai đùi
function odmGear(k) {
  const STEEL2 = '#9aa2ae', DK = '#4a515c', LEATHER = '#4a2e1c', body = k.body, x0 = k.br + 0.125;
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); put(body, g, s * x0, -0.17, 0.03, -0.3, 0, s * 0.06);
    k.box(g, 0.085, 0.19, 0.66, STEEL2, 0, 0, -0.1, 0, 0, 0, true); // hộp đựng lưỡi kiếm
    for (const y of [-0.055, 0, 0.055]) k.box(g, 0.092, 0.012, 0.62, DK, 0, y, -0.1);
    for (const z of [-0.36, -0.1, 0.15]) k.box(g, 0.098, 0.2, 0.025, DK, 0, 0, z);
    for (const y of [-0.045, 0.045]) k.box(g, 0.04, 0.035, 0.07, '#d8dde6', 0, y, 0.265, 0, 0, 0, true); // chuôi lưỡi dự phòng
    k.cyl(g, 0.055, 0.055, 0.56, '#c4cad4', 0, 0.155, -0.14, Math.PI / 2); // bình khí
    for (const z of [-0.43, 0.15]) k.sph(g, 0.055, '#c4cad4', 0, 0.155, z);
    for (const z of [-0.3, 0.02]) k.tor(g, 0.058, 0.009, DK, 0, 0.155, z);
    // đầu phóng móc phía trước hông
    k.cyl(body, 0.033, 0.042, 0.13, DK, s * (k.br + 0.07), -0.02, 0.12, Math.PI / 2);
    k.cone(body, 0.018, 0.07, '#d8dde6', s * (k.br + 0.07), -0.02, 0.215, Math.PI / 2, 0, 0, 6);
    k.tor(body, 0.06, 0.013, '#2a2c34', s * 0.13, -0.02, -0.2, 0, Math.PI / 2, 0); // ống dẫn khí
    const leg = s < 0 ? k.LR : k.LL;
    for (const y of [-0.12, -0.27]) put(leg.hip, M(G.tor(0.093, 0.013, 18), LEATHER), 0, y, 0, Math.PI / 2);
  }
  k.box(body, 0.24, 0.15, 0.1, DK, 0, 0, -0.19, 0, 0, 0, true); // cụm tời trung tâm
  for (const s of [-1, 1]) { k.cyl(body, 0.058, 0.058, 0.05, STEEL2, s * 0.062, 0, -0.255, Math.PI / 2); k.cyl(body, 0.018, 0.018, 0.06, '#2a2c34', s * 0.062, 0, -0.265, Math.PI / 2); }
}
// Superman: mặt vuông cương nghị, lông mày rậm, mắt xanh, nụ cười nhếch tự tin
const supFace = () => paintFace('sup', ({ path, line, soft, brow, eye }) => {
  soft(128, 64, 62, 30, '255,220,196', 0.3); soft(128, 154, 13, 40, '255,218,194', 0.3); soft(128, 276, 26, 12, '255,214,190', 0.28);
  for (const s of [-1, 1]) {
    soft(128 + s * 82, 212, 22, 56, '130,68,50', 0.22);
    brow(s, [14, 104], [46, 90, 84, s > 0 ? 95 : 100], 11.5, 5, '20,18,22', 0.98);
    soft(128 + s * 48, 115, 28, 11, '150,85,66', 0.22);
    eye(s, 49, 126, 22, 8, 5, 3, '#2a6ad8');
    line('rgba(130,72,56,0.4)', 1.6, [128 + s * 29, 117], [128 + s * 50, 107, 128 + s * 73, 116]);
    line('rgba(135,72,58,0.3)', 3.5, [128 + s * 13, 122], [128 + s * 10, 150, 128 + s * 16, 172]);
    line('rgba(125,62,50,0.62)', 2.8, [128 + s * 29, 172], [128 + s * 39, 187, 128 + s * 26, 193]);
    line('rgba(130,66,52,0.35)', 2.2, [128 + s * 44, 196], [128 + s * 54, 212, 128 + s * 52, 228]);
  }
  soft(128, 198, 22, 7, '120,55,42', 0.3);
  path([[90, 224], [106, 221, 128, 222], [150, 221, 172, 214], [160, 236, 128, 238], [100, 237, 90, 224]], '#6a2a28'); // cười nhếch
  path([[98, 224], [128, 226, 164, 218], [154, 230, 128, 231], [106, 231, 98, 224]], '#f6f1ea');
  path([[88, 223], [104, 218, 116, 216, 128, 219], [142, 215, 156, 216, 175, 211], [150, 223, 128, 223], [102, 224, 88, 223]], '#a85a52');
  path([[96, 234], [128, 240, 162, 230], [150, 248, 128, 249], [106, 248, 96, 234]], '#b86a64');
  line('rgba(120,55,45,0.55)', 2.4, [172, 213], [180, 208, 183, 201]);
  line('rgba(150,85,68,0.45)', 2.2, [128, 266], [128, 274, 128, 282]); // chẻ cằm
});
// logo ngực: khiên vàng viền đỏ chữ S
const supLogo = () => canvasTex(256, 224, (g, w) => {
  const shield = (m) => { g.beginPath(); g.moveTo(40 + m, 10 + m); g.lineTo(w - 40 - m, 10 + m); g.lineTo(w - 8 - m * 1.4, 70 + m * 0.4); g.lineTo(w / 2, 216 - m * 1.5); g.lineTo(8 + m * 1.4, 70 + m * 0.4); g.closePath(); };
  g.clearRect(0, 0, w, 224); shield(0); g.fillStyle = '#c8141e'; g.fill(); shield(16); g.fillStyle = '#ffd21a'; g.fill();
  g.strokeStyle = '#c8141e'; g.lineWidth = 25; g.lineCap = 'round'; g.beginPath();
  g.moveTo(180, 58); g.bezierCurveTo(130, 30, 68, 48, 82, 80); g.bezierCurveTo(98, 112, 178, 92, 166, 132); g.bezierCurveTo(156, 168, 108, 162, 94, 146); g.stroke();
});

// bảng màu & bộ quân phục Trinh sát (dùng chung Eren, Levi)
const SC = { jacket: '#4e4a33', jacket2: '#3c3927', shirt: '#3a3c42', shirt2: '#27282c', pants: '#2a2a28', boot: '#3a2418', brown: '#4a2e1c', brown2: '#6a4426', scarf: '#8e1c26', scarf2: '#6a1219', steel: '#aeb4bd' };
function scUniform(k, o = {}) {
  const tp = k.tp, body = k.body, br = k.br;
  // áo khoác lửng: hai vạt trước, lưng, cổ đứng, vai
  for (const s of [-1, 1]) {
    k.box(tp, 0.15, 0.43, 0.04, SC.jacket, s * 0.125, 0.37, 0.128, 0, 0, s * 0.03, true);
    k.box(tp, 0.075, 0.09, 0.03, SC.jacket2, s * 0.14, 0.24, 0.158, 0, 0, 0, true); k.box(tp, 0.075, 0.012, 0.032, SC.brown, s * 0.14, 0.275, 0.16);   // túi áo
    k.box(tp, 0.085, 0.07, 0.025, SC.jacket2, s * 0.13, 0.52, 0.16, 0, 0, s * 0.15, true);                                                              // túi ngực
    k.box(tp, 0.1, 0.12, 0.04, SC.jacket, s * 0.1, 0.64, 0.115, 0.1, 0, s * 0.55, true);                                                               // ve cổ áo
    put(tp, M(G.sph(0.095, 12, 9), SC.jacket, { outline: true }), s * k.sx, 0.58, 0).scale.set(1.1, 0.7, 1);                                            // vai áo
  }
  k.box(tp, 0.44, 0.52, 0.04, SC.jacket, 0, 0.33, -0.145, 0, 0, 0, true);                                                                              // lưng áo khoác
  k.box(tp, 0.12, 0.17, 0.02, WHITE, -0.045, 0.38, -0.175, 0, 0, 0.45); k.box(tp, 0.12, 0.17, 0.02, '#3a5ab0', 0.045, 0.38, -0.177, 0, 0, -0.45);       // huy hiệu cánh tự do sau lưng
  put(tp, M(G.tor(0.1, 0.035, 16), SC.jacket, { outline: true }), 0, 0.64, -0.01, Math.PI / 2);                                                         // cổ áo
  if (o.chestEmblem) { k.box(tp, 0.07, 0.08, 0.02, WHITE, -0.14, 0.5, 0.172, 0, 0, 0.45); k.box(tp, 0.07, 0.08, 0.02, '#3a5ab0', -0.12, 0.5, 0.174, 0, 0, -0.45); }
  if (o.zip) k.box(tp, 0.012, 0.42, 0.012, '#8a8e96', 0, 0.36, 0.134);                                                                                    // khoá kéo áo trong
  if (o.laces) { for (let i = 0; i < 3; i++) k.box(tp, 0.07, 0.008, 0.01, '#d8c8a0', 0, 0.56 - i * 0.04, 0.138, 0, 0, i % 2 ? 0.5 : -0.5); }                // dây buộc cổ áo trong
  // đai da chéo ngực + dây đeo vai
  for (const s of [-1, 1]) k.box(tp, 0.03, 0.62, 0.025, SC.brown, s * 0.095, 0.34, 0.165, 0, 0, s * -0.02 + 0.0, true);
  k.box(tp, 0.03, 0.52, 0.026, SC.brown, 0, 0.36, 0.172, 0, 0, 0.72, true);
  // thắt lưng đôi + khoá + túi đeo hông
  k.belt(SC.brown, 0.07, 0.07, 1.14); k.belt(SC.brown2, 0.05, -0.03, 1.12);
  k.box(body, 0.06, 0.06, 0.02, SC.steel, 0, 0.07, br * 0.74 + 0.03, 0, 0, 0, true);
  for (const s of [-1, 1]) { k.box(body, 0.08, 0.11, 0.09, SC.brown2, s * (br + 0.02), -0.03, 0.06, 0, 0, 0, true); k.box(body, 0.06, 0.02, 0.095, SC.brown, s * (br + 0.02), 0.02, 0.06); }
  k.box(body, 0.34, 0.03, 0.03, SC.brown, 0, -0.06, br * 0.72 + 0.02, 0, 0, 0.35, true); k.box(body, 0.34, 0.03, 0.03, SC.brown, 0, -0.06, br * 0.72 + 0.02, 0, 0, -0.35, true); // dây đai chéo hông
  odmGear(k);
  // chân: dây đai đùi có khoá, miếng bảo vệ đầu gối, bốt da cao có cổ bốt và khoá
  for (const lg of [k.LL, k.LR]) {
    for (const y of [-0.12, -0.24]) { put(lg.hip, M(G.tor(0.098, 0.014, 14), SC.brown2, { outline: false }), 0, y, 0, Math.PI / 2); k.box(lg.hip, 0.04, 0.035, 0.03, SC.steel, 0, y, 0.1); }
    k.box(lg.knee, 0.13, 0.13, 0.04, SC.jacket2, 0, 0.0, 0.085, 0, 0, 0, true);
    put(lg.knee, M(G.cyl(0.108, 0.098, 0.2, 14), SC.boot, { outline: true }), 0, -0.1, 0);
    put(lg.knee, M(G.tor(0.1, 0.014, 14), SC.brown2, { outline: false }), 0, -0.3, 0, Math.PI / 2); k.box(lg.knee, 0.04, 0.035, 0.03, SC.steel, 0, -0.3, 0.1);
    put(lg.knee, M(G.cyl(0.125, 0.115, 0.07, 14), '#2e1c12', { outline: true }), 0, 0.0, 0);
  }
  // găng tay da hở ngón + dây đeo cổ tay
  for (const a of [k.L, k.R]) { put(a.hand, M(G.sph(0.066, 10, 8), SC.brown, { outline: true }), 0, 0, 0); put(a.el, M(G.cyl(0.06, 0.058, 0.07, 12), SC.brown, { outline: true }), 0, -0.2, 0); if (o.rolled) put(a.el, M(G.cyl(0.082, 0.078, 0.07, 12), SC.jacket, { outline: true }), 0, -0.05, 0); }
  // huy hiệu trên tay áo trái
  put(k.L.sh, M(G.box(0.012, 0.08, 0.08), WHITE, { outline: false }), 0.1, -0.1, 0); put(k.L.sh, M(G.box(0.014, 0.05, 0.05), '#3a5ab0', { outline: false }), 0.104, -0.1, 0);
}
export const COSTUMES = {
  // ---- Quan Vũ: chiến bào xanh lục, giáp ngực vàng, áo choàng đỏ, râu dài đen tới ngực
  quanvu: {
    spec: () => base('#2f8a5a', '#2a3a2e', '#17161d', { sleeve: '#2f8a5a', leg: '#2a3a2e', skirt: { c: '#2f8a5a', r0: 0.2, r1: 0.36, h: 0.52, y: -0.22 }, scale: 1.12 }),
    dress(k) {
      const GR2 = '#1f6a42', GD = '#d9b452', GD2 = '#9c7a2a', RD = '#a8281a', BK = '#141014', tp = k.tp, hh = k.hh;
      k.box(tp, 0.34, 0.3, 0.05, GD, 0, 0.42, 0.13, 0, 0, 0, true);                                       // giáp ngực
      for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) k.box(tp, 0.09, 0.06, 0.02, GD2, j * 0.1, 0.36 + i * 0.08, 0.16); // vảy giáp
      put(tp, M(G.sph(0.06, 12, 9), GD, { outline: true }), 0, 0.42, 0.17).scale.z = 0.4;                   // gương hộ tâm
      k.pads(GD, 0.13);
      k.cape(RD, 0.52, 1.05, 0.1);
      k.belt(GD2, 0.1, 0.05, 1.22); k.sph(k.body, 0.05, GD, 0, 0.05, 0.16).scale.z = 0.5;
      k.cone(hh, 0.13, 0.62, BK, 0, -0.5, 0.15, Math.PI + 0.15);                                         // râu dài
      for (const s of [-1, 1]) k.box(hh, 0.12, 0.022, 0.03, BK, s * 0.06, -0.12, 0.245, 0, -s * 0.3, s * 0.35); // ria mép
      k.sleeve(GR2, 0.11); k.wrist(GD, -0.22, 0.1);
      for (const lg of [k.LL, k.LR]) k.box(lg.knee, 0.15, 0.03, 0.28, BK, 0, -0.48, 0.05);
    },
  },
  // ---- Ichigo: tử thần phục đen, cổ áo trong trắng, đai trắng, dây đỏ đeo kiếm chéo ngực, tất trắng dép rơm
  ichigo: {
    spec: () => base('#17161d', '#17161d', '#f2efe6', { sleeve: '#17161d', leg: '#17161d', skirt: { c: '#17161d', r0: 0.2, r1: 0.3, h: 0.48, y: -0.19 } }),
    dress(k) {
      const BK = '#17161d', WH = '#f2efe6', RD = '#c8302a', tp = k.tp;
      for (const s of [-1, 1]) k.box(tp, 0.05, 0.48, 0.022, WH, s * 0.05, 0.44, 0.155, 0, 0, s * 0.33);
      k.belt(WH, 0.08, 0.04, 1.18);
      k.box(tp, 0.05, 0.9, 0.03, RD, 0, 0.35, 0.16, 0, 0, 0.7); k.box(tp, 0.05, 0.9, 0.03, RD, 0, 0.35, -0.16, 0, 0, -0.7);
      put(tp, M(G.sph(0.03, 8, 6), '#d9b452', { outline: true }), 0.12, 0.6, 0.15);
      k.sleeve(BK, 0.11);
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.cyl(0.07, 0.068, 0.14, 12), WH, { outline: true }), 0, -0.4, 0); k.box(lg.knee, 0.14, 0.02, 0.27, '#a88a5a', 0, -0.485, 0.05); }
    },
  },
  // ---- Ichigo Bankai (chiêu Z): áo khoác đen ôm thân lót đỏ, cổ dựng, dây chéo trắng trước ngực, tà áo dài rách te tua bay sau lưng; kiếm đổi thành Tensa Zangetsu
  ichigobankai: {
    spec: () => base('#121118', '#121118', '#f2efe6', { sleeve: '#121118', leg: '#17161d', skirt: { c: '#121118', r0: 0.2, r1: 0.31, h: 0.5, y: -0.19 } }),
    dress(k) {
      const BK = '#121118', WH = '#f2efe6', RD = '#a01420', tp = k.tp, o0 = { cast: false, side: THREE.DoubleSide };
      k.fighter.wlook = { zangetsu: 'tensazangetsu' };
      for (const s of [-1, 1]) { k.box(tp, 0.045, 0.5, 0.022, RD, s * 0.05, 0.43, 0.157, 0, 0, s * 0.33); k.box(tp, 0.012, 0.5, 0.026, WH, s * 0.078, 0.43, 0.158, 0, 0, s * 0.33); }
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box(tp, 0.2, 0.014, 0.014, WH, 0, 0.2 + i * 0.11, 0.172, 0, 0, s * 0.42, false); // dây đan chéo trước ngực
      for (const s of [-1, 1]) k.box(tp, 0.15, 0.11, 0.025, BK, s * 0.1, 0.69, -0.02, -0.15, s * 0.9, 0);       // cổ áo dựng
      k.belt(BK, 0.07, 0.04, 1.18); k.sleeve(BK, 0.12);
      for (const a of [k.L, k.R]) k.tor(a.el, 0.075, 0.012, RD, 0, -0.2, 0, Math.PI / 2, 0, 0);
      // tà áo dài: gấu rách thành nhiều vạt nhọn, mặt trong đỏ sẫm
      const h = 1.25, geom = new THREE.PlaneGeometry(0.62, h, 12, 12); geom.translate(0, -h / 2, 0); const ps = geom.attributes.position;
      for (let i = 0; i <= 12; i++) { const cutUp = [0, 0.3, 0.08, 0.36, 0.02, 0.26, 0.1, 0.38, 0.0, 0.3, 0.06, 0.34, 0.04][i]; for (let j = 0; j <= 12; j++) { const q = j * 13 + i, y = ps.getY(q); if (-y > h * 0.55) ps.setY(q, y + cutUp * (-y / h - 0.55) / 0.45); } }
      geom.computeVertexNormals();
      const tail = M(geom, BK, o0); tail.position.set(0, 0.5, -0.165); tail.frustumCulled = false; tp.add(tail);
      k.fighter.cape = { mesh: tail, h, lift: 0, base: Float32Array.from(ps.array) };
      const lining = M(geom, RD, { cast: false, outline: false }); lining.material = new THREE.MeshBasicMaterial({ color: '#7a0e18', side: THREE.BackSide }); lining.frustumCulled = false; lining.position.z = 0.004; tail.add(lining);
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.cyl(0.07, 0.068, 0.14, 12), WH, { outline: true }), 0, -0.4, 0); k.box(lg.knee, 0.14, 0.02, 0.27, '#a88a5a', 0, -0.485, 0.05); }
    },
  },
  // ---- Saitama (theo bản thiết kế): bộ liền thân vàng, cổ tròn kem + khoá kéo ngắn; áo choàng trắng có cổ trùm qua vai,
  // cài hai cúc đen trước ngực; găng đỏ dài loe cổ; ủng đỏ cao tới dưới gối; thắt lưng đen khoá tròn vàng; đầu trọc bóng
  saitama: {
    spec: () => base('#f4c430', '#f4c430', '#c62828', { sleeve: '#f4c430', leg: '#f4c430', shin: '#c62828', noHair: true }),
    dress(k) {
      const YE2 = '#c9961a', RD = '#c62828', RD2 = '#9a1a1e', WH = '#f6f6fa', BK = '#17161d', GD = '#d9a83a', tp = k.tp, hh = k.hh;
      // cổ áo tròn + khoá kéo ngắn có vòng kéo
      k.tor(tp, 0.072, 0.02, '#f2ead8', 0, 0.615, 0, Math.PI / 2, 0, 0);
      k.box(tp, 0.014, 0.11, 0.012, YE2, 0, 0.55, 0.137);
      k.tor(tp, 0.014, 0.005, '#7a6a4a', 0, 0.49, 0.14);
      // cổ áo choàng trùm vai (hở phía trước), hai cúc đen tròn
      const prof = [[0.14, 0.72], [0.22, 0.7], [0.31, 0.66], [0.37, 0.6], [0.4, 0.5], [0.41, 0.46]].map(([r, y]) => new THREE.Vector2(r, y));
      put(tp, M(new THREE.LatheGeometry(prof, 26, 0.62, Math.PI * 2 - 1.24), WH, { outline: false, side: THREE.DoubleSide }), 0, 0, -0.01).scale.z = 0.6;
      for (const s of [-1, 1]) { k.sph(tp, 0.034, BK, s * 0.2, 0.62, 0.18); k.sph(tp, 0.011, '#8a8a96', s * 0.19, 0.632, 0.209, false); }
      // tà áo choàng dài phấp phới, mép trên giấu trong cổ áo choàng (character.js cập nhật từng khung hình)
      const h = 1.2, geom = new THREE.PlaneGeometry(0.5, h, 8, 12); geom.translate(0, -h / 2, 0);
      const mesh = M(geom, WH, { side: THREE.DoubleSide }); mesh.position.set(0, 0.58, -0.16); mesh.frustumCulled = false; tp.add(mesh);
      k.fighter.cape = { mesh, h, lift: 0, base: Float32Array.from(geom.attributes.position.array) };
      // thắt lưng đen, khoá tròn vàng
      k.belt(BK, 0.07, 0.06, 1.15);
      k.cyl(k.body, 0.052, 0.052, 0.02, GD, 0, 0.06, 0.138, Math.PI / 2, 0, 0); k.cyl(k.body, 0.03, 0.03, 0.024, '#8a6420', 0, 0.06, 0.14, Math.PI / 2, 0, 0, false);
      // găng đỏ dài tới giữa cẳng tay, cổ găng loe có viền
      for (const a of [k.L, k.R]) {
        put(a.el, M(G.cyl(0.076, 0.058, 0.2, 12), RD, { outline: true }), 0, -0.2, 0);
        put(a.el, M(G.tor(0.074, 0.012, 14), RD2), 0, -0.1, 0, Math.PI / 2);
        put(a.hand, M(G.sph(0.07, 10, 8), RD, { outline: true }), 0, 0.004, 0);
      }
      // ủng đỏ cao, viền cổ ủng, mũi ủng tròn
      for (const lg of [k.LL, k.LR]) {
        put(lg.knee, M(G.cyl(0.09, 0.078, 0.34, 14), RD, { outline: true }), 0, -0.24, 0);
        put(lg.knee, M(G.tor(0.088, 0.014, 14), RD2), 0, -0.07, 0, Math.PI / 2);
        put(lg.knee, M(G.sph(0.08, 12, 9), RD, { outline: true }), 0, -0.44, 0.1).scale.set(0.85, 0.55, 1.2);
      }
      put(hh, M(G.sph(0.05, 8, 6), '#ffffff', { outline: false }), 0.08, 0.24, 0.12).scale.set(1.6, 0.5, 1); // vệt sáng trên đầu trọc
    },
  },
  // ---- Deku (theo bản thiết kế): bộ liền thân xanh két, mảng đen hai bên sườn; mặt nạ thở bạc ôm cổ, khăn vàng quấn cổ có đuôi bay;
  // giáp vai kem; bắp tay băng kem sọc đỏ, khuỷu đen; găng kem to tới cẳng tay có đai xám xanh; thắt lưng đỏ khoá đen, túi đỏ hai hông;
  // bọc gối và ống chân đen; giày cổ cao đỏ đế trắng dây đen
  deku: {
    spec: () => base('#1f6b5c', '#1f6b5c', '#c0322a', { sleeve: '#1f6b5c', leg: '#1f6b5c', shin: '#1c1e22' }),
    dress(k) {
      const GR2 = '#165246', BK = '#1c1e22', CR = '#efe6d0', CR2 = '#cfc4a8', RD = '#c0322a', RD2 = '#8e2018', YE = '#e2b43a', YE2 = '#b8862a', GY = '#a9aeb4', GY2 = '#5e646c', tp = k.tp, body = k.body;
      // mảng đen hai bên sườn ngực + đường may giữa
      for (const s of [-1, 1]) { k.box(tp, 0.07, 0.34, 0.03, BK, s * 0.15, 0.34, 0.078, 0, s * 0.69, 0, true); k.box(tp, 0.1, 0.05, 0.03, BK, s * 0.09, 0.17, 0.105, 0, s * 0.3, s * 0.3, true); }
      k.box(tp, 0.012, 0.42, 0.01, GR2, 0, 0.3, 0.126);
      // mặt nạ thở bạc ôm cổ: vòng dày, các khe thông gió phía trước
      put(tp, M(G.cyl(0.112, 0.128, 0.11, 18), GY, { outline: true }), 0, 0.67, 0.005).scale.z = 0.92;
      put(tp, M(G.cyl(0.098, 0.098, 0.03, 18), GY2), 0, 0.725, 0.005).scale.z = 0.92;
      for (let i = -2; i <= 2; i++) { const a = i * 0.32; k.box(tp, 0.014, 0.065, 0.012, GY2, Math.sin(a) * 0.118, 0.67, Math.cos(a) * 0.112, 0, a, 0); }
      // khăn vàng quấn quanh cổ, nút thắt bên trái ngực
      put(tp, M(G.tor(0.15, 0.052, 22), YE, { outline: true, ot: 1.06 }), 0, 0.6, 0.0, Math.PI / 2).scale.set(1, 0.8, 1);
      put(tp, M(G.sph(0.06, 10, 8), YE, { outline: true }), 0.1, 0.56, 0.12).scale.set(1.1, 0.8, 0.7);
      k.box(tp, 0.08, 0.13, 0.025, YE2, 0.13, 0.48, 0.13, -0.1, 0, -0.35, true);
      // đuôi khăn bay sau lưng (character.js cập nhật từng khung hình như áo choàng)
      const h = 0.62, geom = new THREE.PlaneGeometry(0.15, h, 3, 10); geom.translate(0, -h / 2, 0);
      const tail = M(geom, YE, { side: THREE.DoubleSide }); tail.position.set(0.1, 0.62, -0.14); tail.rotation.z = 0.25; tail.frustumCulled = false; tp.add(tail);
      k.fighter.cape = { mesh: tail, h, lift: 0, base: Float32Array.from(geom.attributes.position.array) };
      // giáp vai kem
      for (const s of [-1, 1]) { put(tp, M(G.box(0.17, 0.06, 0.21), CR, { outline: true }), s * 0.27, 0.635, 0, 0, 0, -s * 0.38); k.box(tp, 0.15, 0.015, 0.19, CR2, s * 0.27, 0.6, 0, 0, 0, -s * 0.38); }
      for (const a of [k.L, k.R]) {
        // bắp tay: băng kem hai sọc đỏ; khuỷu đen
        put(a.sh, M(G.cyl(0.072, 0.07, 0.13, 12), CR, { outline: true }), 0, -0.13, 0);
        for (const y of [-0.1, -0.155]) put(a.sh, M(G.tor(0.073, 0.012, 12), RD), 0, y, 0, Math.PI / 2);
        put(a.el, M(G.sph(0.064, 10, 8), BK, { outline: true }), 0, -0.01, 0);
        // găng kem to tới cẳng tay, đai xám xanh, nắm đấm to
        put(a.el, M(G.cyl(0.084, 0.07, 0.2, 12), CR, { outline: true }), 0, -0.18, 0);
        put(a.el, M(G.tor(0.08, 0.013, 12), '#8a92b8'), 0, -0.13, 0, Math.PI / 2);
        put(a.hand, M(G.sph(0.08, 12, 9), CR, { outline: true }), 0, -0.004, 0).scale.set(1, 1.05, 1.12);
      }
      // thắt lưng đỏ khoá đen, túi đỏ hai bên hông
      k.belt(RD, 0.075, 0.055, 1.17);
      k.box(body, 0.075, 0.06, 0.02, BK, 0, 0.055, k.br * 0.86 + 0.02, 0, 0, 0, true); k.box(body, 0.04, 0.03, 0.022, GY2, 0, 0.055, k.br * 0.86 + 0.03);
      for (const s of [-1, 1]) { k.box(body, 0.085, 0.11, 0.1, RD, s * (k.br + 0.035), 0.0, 0.045, 0, 0, 0, true); k.box(body, 0.09, 0.035, 0.105, RD2, s * (k.br + 0.035), 0.045, 0.045); }
      // chân: mảng đen trước đùi dưới, bọc gối đen to; giày cổ cao đỏ, đế trắng, dây đen
      for (const lg of [k.LL, k.LR]) {
        k.box(lg.hip, 0.13, 0.17, 0.04, BK, 0, -0.34, 0.07, 0, 0, 0, true);
        put(lg.knee, M(G.sph(0.088, 12, 9), BK, { outline: true }), 0, 0.0, 0.05).scale.set(1.1, 1.05, 0.8);
        put(lg.knee, M(G.cyl(0.088, 0.094, 0.15, 12), RD, { outline: true }), 0, -0.37, 0.005);
        put(lg.knee, M(G.tor(0.088, 0.013, 12), RD2), 0, -0.3, 0.005, Math.PI / 2);
        put(lg.knee, M(G.sph(0.085, 12, 9), RD, { outline: true }), 0, -0.44, 0.13).scale.set(0.9, 0.62, 1.05);
        k.box(lg.knee, 0.15, 0.035, 0.31, '#f2f0ea', 0, -0.485, 0.055, 0, 0, 0, true);
        for (let i = 0; i < 3; i++) k.box(lg.knee, 0.085, 0.012, 0.014, BK, 0, -0.33 - i * 0.04, 0.088 + i * 0.012, 0.35);
      }
    },
  },
  // ---- Jotaro (theo bản thiết kế): áo khoác học sinh đen dài quá gối, mở vạt lộ lót kem, cổ đứng cao, cúc vàng, xích vàng vắt từ cổ áo trái;
  // áo thun xám olive; hai thắt lưng đeo chéo (xanh lá hoa văn tam giác vàng đỏ · nâu hoa văn tam giác); quần đen, giày da đen
  jotaro: {
    spec: () => base('#16151c', '#16151c', '#121216', { sleeve: '#16151c', leg: '#16151c', scale: 1.1 }),
    dress(k) {
      const BK = '#16151c', BK2 = '#25232d', LN = '#d9ceb0', SH = '#5d5e4c', GD = '#d9b452', GD2 = '#a8822e', tp = k.tp, body = k.body, br = k.br;
      // áo thun olive lộ giữa hai vạt áo, cổ tròn
      k.box(tp, 0.17, 0.5, 0.02, SH, 0, 0.35, 0.122);
      put(tp, M(G.tor(0.062, 0.011, 16, Math.PI), '#4a4b3c'), 0, 0.6, 0.11, -0.35, 0, Math.PI);
      // hai vạt áo khoác (mép lót kem phía trong), hàng cúc vàng bên phải
      for (const s of [-1, 1]) { k.box(tp, 0.075, 0.6, 0.026, BK2, s * 0.125, 0.33, 0.1, 0, s * 0.5, s * 0.03, true); k.box(tp, 0.014, 0.52, 0.022, LN, s * 0.089, 0.34, 0.124, 0, 0, s * 0.03); }
      for (let i = 0; i < 4; i++) k.sph(tp, 0.016, GD, -0.14, 0.55 - i * 0.11, 0.118, false);
      // cổ đứng cao hở phía trước, viền vàng mảnh
      put(tp, M(new THREE.CylinderGeometry(0.14, 0.125, 0.14, 22, 1, true, 0.55, Math.PI * 2 - 1.1), BK, { side: THREE.DoubleSide }), 0, 0.7, 0);
      put(tp, M(new THREE.TorusGeometry(0.14, 0.008, 6, 22, Math.PI * 2 - 1.1), GD2), 0, 0.77, 0, Math.PI / 2, 0, Math.PI / 2 + 0.55);
      k.box(tp, 0.03, 0.04, 0.01, GD, -0.11, 0.73, 0.07, 0, -0.9, 0); // phù hiệu cổ áo
      // xích vàng vắt từ cổ áo trái xuống ngực rồi vòng lên
      const chain = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.08, 0.71, 0.1), new THREE.Vector3(0.12, 0.34, 0.17), new THREE.Vector3(0.18, 0.62, 0.13));
      for (let i = 0; i <= 14; i++) { const q = chain.getPoint(i / 14); put(tp, M(G.tor(0.016, 0.0055, 8), GD), q.x, q.y, q.z, 0, i % 2 ? Math.PI / 2 : 0, 0); }
      // hai thắt lưng đeo chéo, hoa văn tam giác
      const beltTex = (bg, c1, c2) => BELT_TEX[bg] || (BELT_TEX[bg] = mkBeltTex(bg, c1, c2));
      const mkBeltTex = (bg, c1, c2) => { const t = canvasTex(512, 48, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 48); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.moveTo(i * 32, 40); g.lineTo(i * 32 + 16, 8); g.lineTo(i * 32 + 32, 40); g.closePath(); g.fill(); } g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, 512, 5); g.fillRect(0, 43, 512, 5); }); t.wrapS = THREE.RepeatWrapping; return t; };
      const belt = (tex, y, tilt, s, buckle) => {
        const m = new THREE.Mesh(G.cyl(br * s, br * s, 0.065, 26, true), new THREE.MeshToonMaterial({ map: tex, side: THREE.DoubleSide }));
        put(body, m, 0, y, 0, 0, 0, tilt).scale.z = 0.74;
        k.box(body, 0.07, 0.06, 0.02, GD, buckle, y + buckle * tilt, br * s * 0.74 + 0.012, 0, 0, tilt, true);
      };
      belt(beltTex('#2f7a46', '#e8c040', '#c83a2a'), 0.07, 0.12, 1.2, -0.06);
      belt(beltTex('#8a5a34', '#d8a040', '#a8301e'), -0.02, -0.1, 1.24, 0.07);
      // vạt dưới áo khoác dài quá gối, mở phía trước, lót kem bên trong
      const coat = (r0, r1, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, 0.82, 24, 1, true, 0.42, Math.PI * 2 - 0.84), mat); put(body, m, 0, -0.35, 0).scale.z = 0.86; m.castShadow = true; return m; };
      coat(0.215, 0.39, toon(BK, { side: THREE.FrontSide })); coat(0.21, 0.383, toon(LN, { side: THREE.BackSide }));
      for (const s of [-1, 1]) k.box(body, 0.014, 0.83, 0.02, LN, s * 0.123, -0.35, 0.24, -0.165, s * 0.42, s * 0.086); // mép lót kem dọc vạt áo
      for (let i = 0; i < 2; i++) k.sph(body, 0.016, GD, -0.125 - i * 0.012, -0.12 - i * 0.14, 0.2 + i * 0.018, false);
      // tay áo: cổ tay áo có hai cúc vàng
      k.sleeve(BK, 0.1);
      for (const a of [k.L, k.R]) { put(a.el, M(G.cyl(0.1, 0.1, 0.05, 12), BK2, { outline: true }), 0, -0.22, 0); k.sph(a.el, 0.012, GD, 0.07, -0.22, 0.07, false); k.sph(a.el, 0.012, GD, 0.08, -0.22, 0.04, false); }
      // giày da đen mũi tròn bóng
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.sph(0.075, 12, 9), '#121216', { outline: true }), 0, -0.45, 0.13).scale.set(0.95, 0.6, 1.2); k.sph(lg.knee, 0.02, '#4a4a56', 0.02, -0.42, 0.18, false); }
    },
  },
  // ---- Râu Trắng (theo ảnh): khổng lồ, ria trắng lưỡi liềm, khăn đen trùm đầu, ngực trần sẹo chữ thập, áo choàng thuyền trưởng trắng lót đỏ khoác vai,
  // cầu vai vàng, đai lưng tím, quần ống túm vàng nhạt, ủng đen
  whitebeard: {
    spec: () => base('#d8a078', '#d8d0a0', '#18181c', { sleeve: '#d8a078', sleeveShort: true, leg: '#d8d0a0', shin: '#18181c', skin: '#d8a078', noHair: true, scale: 1.48 }),
    dress(k) {
      const SK = '#d8a078', SK2 = '#c08860', WH = '#f2f0e8', RDI = '#7a1a2a', GD = '#e0b040', PU = '#3a2448', KH = '#d8d0a0', tp = k.tp, hh = k.hh, body = k.body;
      bareMuscles(k, SK, SK2, 1.1);
      for (const [rz, l] of [[0.7, 0.32], [-0.7, 0.32]]) k.box(tp, 0.012, l, 0.012, '#9a5a40', 0, 0.42, 0.17, 0, 0, rz); // sẹo chữ thập trên ngực
      // khăn đen trùm đầu, nút buộc sau gáy
      put(hh, M(new THREE.SphereGeometry(0.312, 24, 12, 0, Math.PI * 2, 0, 1.45), '#141418', { outline: true, ot: 1.03 }), 0, 0.03, -0.01);
      put(hh, M(G.tor(0.3, 0.025, 24), '#141418', { outline: true }), 0, 0.06, 0, Math.PI / 2 - 0.15); // mép khăn trên trán
      k.box(hh, 0.1, 0.08, 0.05, '#141418', 0, 0.02, -0.3, 0, 0, 0, true); k.cone(hh, 0.04, 0.16, '#141418', 0.04, -0.08, -0.32, 0.4, 0, 0.3, 5);
      // ria trắng lưỡi liềm cong vút lên hai bên
      for (const s of [-1, 1]) { const cv = new THREE.CatmullRomCurve3([[0, -0.115, 0.305], [s * 0.12, -0.14, 0.295], [s * 0.25, -0.08, 0.255], [s * 0.36, 0.08, 0.2], [s * 0.42, 0.3, 0.15]].map((v) => new THREE.Vector3(...v))), T = 24, RS = 10, geo = new THREE.TubeGeometry(cv, T, 1, RS, false), pa = geo.attributes.position; for (let a = 0; a <= T; a++) { const u = a / T, c = cv.getPointAt(u), r = 0.062 * Math.max(0.12, 1 - Math.pow(u, 1.6)) + 0.004; for (let b = 0; b <= RS; b++) { const n = a * (RS + 1) + b, v = new THREE.Vector3().fromBufferAttribute(pa, n).sub(c).multiplyScalar(r).add(c); v.y = c.y + (v.y - c.y) * 0.8; pa.setXYZ(n, v.x, v.y, v.z); } } geo.computeVertexNormals(); hh.add(outlined(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: WH })), 1.08)); }
      // áo choàng trắng lót đỏ khoác vai: thân sau, hai vạt trước buông dọc hai bên
      k.box(tp, 0.62, 0.7, 0.04, WH, 0, 0.32, -0.19, 0.06, 0, 0, true);
      for (const s of [-1, 1]) { k.box(tp, 0.08, 0.66, 0.04, WH, s * 0.27, 0.34, 0.12, 0, 0, s * 0.05, true); k.box(tp, 0.01, 0.62, 0.042, RDI, s * 0.23, 0.34, 0.12, 0, 0, s * 0.05); }
      for (const s of [-1, 1]) { put(tp, M(G.sph(0.15, 12, 9), WH, { outline: true }), s * 0.33, 0.6, 0).scale.set(1.2, 0.6, 1.2); for (let i = 0; i < 6; i++) k.cyl(tp, 0.01, 0.01, 0.09, GD, s * (0.26 + i * 0.03), 0.55, 0.06 + (i % 2) * 0.04, 0, 0, 0, false); }
      const h = 1.3, geom = new THREE.PlaneGeometry(0.7, h, 8, 12); geom.translate(0, -h / 2, 0);
      const cape = M(geom, WH, { side: THREE.DoubleSide }); cape.position.set(0, 0.58, -0.22); cape.frustumCulled = false; tp.add(cape);
      k.fighter.cape = { mesh: cape, h, lift: 0, base: Float32Array.from(geom.attributes.position.array) };
      // đai lưng tím, quần túm ống, ủng đen
      put(body, M(G.cyl(k.br * 1.22, k.br * 1.22, 0.14, 16), PU, { outline: true }), 0, 0.04, 0).scale.z = 0.78;
      for (const lg of [k.LL, k.LR]) { put(lg.hip, M(G.cyl(0.13, 0.12, 0.34, 12), KH, { outline: true }), 0, -0.18, 0); put(lg.knee, M(G.cyl(0.12, 0.09, 0.2, 12), KH, { outline: true }), 0, -0.06, 0); put(lg.knee, M(G.cyl(0.09, 0.085, 0.24, 12), '#18181c', { outline: true }), 0, -0.32, 0); }
    },
  },
  // ---- Ryomen Sukuna (theo ảnh): cởi trần, hình xăm đen vòng cẳng tay và trên ngực bụng, quần đen
  sukuna: {
    // người cao dong dỏng; quần đen ống rộng như hakama buông tới mắt cá, giày đỏ
    spec: () => base('#f0d0b8', '#24222c', '#a82626', { sleeve: '#f0d0b8', sleeveShort: true, leg: '#24222c', shin: '#24222c', skin: '#f0d0b8', scale: 1.08,
      skirt: { c: '#24222c', r0: 0.2, r1: 0.31, h: 0.8, y: -0.39 } }),
    dress(k) {
      const SK = '#f0d0b8', SK2 = '#dcb8a0', INK = '#16080a', tp = k.tp;
      // cơ ngực phẳng, bụng sáu múi gọn – không độn vai
      for (const sd of [-1, 1]) put(tp, M(G.sph(0.11, 14, 10), SK, { outline: true, ot: 1.03 }), sd * 0.085, 0.47, 0.1).scale.set(1.05, 0.68, 0.42);
      for (let r = 0; r < 3; r++) for (const sd of [-1, 1]) put(tp, M(G.sph(0.034, 10, 8), SK2, { outline: true, ot: 1.06 }), sd * 0.042, 0.15 + r * 0.065, 0.11).scale.set(1.1, 0.8, 0.45);
      const ink = (par, w, h, x, y, z, rz = 0) => put(par, M(G.box(w, h, 0.008), INK, { outline: false, cast: false }), x, y, z, 0, 0, rz);
      for (const s of [-1, 1]) {
        ink(tp, 0.13, 0.026, s * 0.1, 0.505, 0.148, -s * 0.38); // vạch chéo trên ngực, chụm về xương ức
        ink(tp, 0.022, 0.2, s * 0.125, 0.25, 0.138, s * 0.06); // hai vạch dọc hai bên bụng
        ink(tp, 0.02, 0.14, s * 0.175, 0.28, 0.115, s * 0.12);
      }
      for (const a of [k.L, k.R]) {
        put(a.sh, M(G.sph(0.074, 12, 9), SK, { outline: true }), 0, -0.1, 0.01).scale.set(1, 1.35, 1); // bắp tay thon
        put(a.sh, M(new THREE.SphereGeometry(0.08, 12, 6, 0, Math.PI * 2, 0, 1.0), INK, { outline: false }), 0, -0.03, 0); // hình xăm chụp đầu vai
        for (const y of [-0.13, -0.2]) put(a.sh, M(G.tor(0.074, 0.016, 18), INK, { outline: false }), 0, y, 0.005, Math.PI / 2); // hai vòng bắp tay
        for (const y of [-0.08, -0.15]) put(a.el, M(G.tor(0.064, 0.015, 18), INK, { outline: false }), 0, y, 0, Math.PI / 2); // hai vòng cẳng tay
        put(a.el, M(G.tor(0.054, 0.012, 18), INK, { outline: false }), 0, -0.25, 0, Math.PI / 2); // vòng cổ tay
        // móng tay đen dài: bốn móng dẹt trên đầu các ngón gập của nắm tay + móng cái
        for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.022; put(a.hand, M(G.sph(0.012, 8, 6), INK, { outline: false }), x, -0.026, 0.051, -0.5, 0, 0).scale.set(0.85, 1.7, 0.35); }
        put(a.hand, M(G.sph(0.011, 8, 6), INK, { outline: false }), a === k.L ? -0.036 : 0.036, 0.004, 0.046, 0, a === k.L ? -0.6 : 0.6, 0).scale.set(0.85, 1.5, 0.35);
      }
      // thắt lưng da nâu khoá bạc
      k.belt('#6a4026', 0.055, 0.06, 1.2);
      k.box(k.body, 0.07, 0.045, 0.02, '#c8ccd4', 0, 0.06, k.br * 0.9, 0, 0, 0, true);
    },
  },
  // ---- Geto Suguru (theo ảnh): áo tu sĩ xanh than tay rộng thùng thình, cà sa xanh lục khung vàng vắt chéo vai, dây vàng thắt nơ bên hông,
  // hakama xanh than ống rộng túm gấu, tất trắng tabi, dép zori quai đỏ, khuyên tai lỗ lớn
  geto: {
    spec: () => base('#262a48', '#262a48', '#f2f0ea', { sleeve: '#262a48', leg: '#262a48', shin: '#f2f0ea', scale: 1.06,
      skirt: { c: '#22263f', r0: 0.2, r1: 0.36, h: 0.66, y: -0.33 } }),
    dress(k) {
      const NV = '#262a48', NV2 = '#1a1d34', GN = '#2e5a32', GN2 = '#24472a', GD = '#c8a040', tp = k.tp, body = k.body, hh = k.hh;
      // vạt áo chéo trước ngực (cổ áo giao lĩnh), lớp áo trong sáng hơn
      for (const s of [-1, 1]) k.box(tp, 0.05, 0.36, 0.02, '#3a3e62', s * 0.05, 0.5, 0.155, 0, 0, s * 0.5, true);
      // tay áo rộng: loe to từ khuỷu, buông dài
      for (const a of [k.L, k.R]) { put(a.el, M(G.cyl(0.075, 0.135, 0.3, 14, true), NV, { outline: false, side: THREE.DoubleSide }), 0, -0.15, 0); put(a.el, M(G.cyl(0.13, 0.135, 0.02, 14), NV2, { outline: true }), 0, -0.33, 0); }
      // cà sa xanh lục: tấm lớn phủ ngực – bụng – đùi, khung và lưới vàng
      const kesa = new THREE.Group(); put(tp, kesa, 0.02, 0.32, 0.16, 0, 0, -0.08);
      k.box(kesa, 0.4, 0.62, 0.02, GN, 0, 0, 0, 0, 0, 0, true);
      for (const x of [-0.2, -0.067, 0.067, 0.2]) k.box(kesa, 0.022, 0.62, 0.026, GD, x, 0, 0.002);
      for (const y of [-0.31, -0.12, 0.08, 0.31]) k.box(kesa, 0.42, 0.022, 0.026, GD, 0, y, 0.002);
      k.box(kesa, 0.12, 0.17, 0.024, GN2, -0.13, 0.2, 0.001);
      const kesa2 = new THREE.Group(); put(body, kesa2, 0.04, -0.2, k.br * 0.85, -0.12, 0, -0.08);
      k.box(kesa2, 0.4, 0.36, 0.02, GN, 0, 0, 0, 0, 0, 0, true);
      for (const x of [-0.2, -0.067, 0.067, 0.2]) k.box(kesa2, 0.022, 0.36, 0.026, GD, x, 0, 0.002);
      for (const y of [-0.17, 0.05, 0.17]) k.box(kesa2, 0.42, 0.022, 0.026, GD, 0, y, 0.002);
      // dây vàng vắt qua vai trái xuống lưng, nơ thắt bên hông phải
      k.box(tp, 0.05, 0.62, 0.02, GD, 0.15, 0.4, 0.17, 0, 0, 0.12, true); k.box(tp, 0.05, 0.62, 0.02, GD, 0.12, 0.4, -0.17, 0, 0, -0.2, true);
      k.box(tp, 0.06, 0.06, 0.04, GD, 0.17, 0.7, 0.02, 0, 0, 0, true);
      for (const s of [-1, 1]) k.box(tp, 0.1, 0.03, 0.02, GD, -0.24 + s * 0.05, 0.3, 0.12, 0, 0, s * 0.5, true);
      k.box(tp, 0.022, 0.16, 0.02, GD, -0.25, 0.2, 0.12, 0, 0, 0.2); k.box(tp, 0.022, 0.14, 0.02, GD, -0.22, 0.21, 0.12, 0, 0, -0.15);
      k.belt(NV2, 0.06, 0.04, 1.18);
      // hakama túm gấu ở bắp chân, tất trắng, dép zori đế nâu quai đỏ
      for (const lg of [k.LL, k.LR]) {
        put(lg.knee, M(G.cyl(0.13, 0.15, 0.24, 14), NV, { outline: true }), 0, -0.14, 0); put(lg.knee, M(G.cyl(0.11, 0.1, 0.05, 14), NV2, { outline: true }), 0, -0.27, 0);
        k.box(lg.knee, 0.15, 0.025, 0.3, '#8a6238', 0, -0.49, 0.05, 0, 0, 0, true);
        k.box(lg.knee, 0.13, 0.018, 0.02, '#b02028', 0, -0.44, 0.1); k.box(lg.knee, 0.02, 0.03, 0.1, '#b02028', 0.02, -0.44, 0.14);
      }
      // khuyên tai lỗ lớn
      for (const s of [-1, 1]) { put(hh, M(G.cyl(0.035, 0.035, 0.02, 12), '#1a1418', { outline: false }), s * 0.29, -0.06, 0.0, 0, 0, Math.PI / 2); put(hh, M(G.tor(0.035, 0.008, 12), GD, { outline: false }), s * 0.302, -0.06, 0, 0, Math.PI / 2, 0); }
    },
  },
  // ---- Chainsaw Man (theo ảnh, dạng lai): mũ máy cưa cam nhọn mũi như kính lật, ba khe cong hai bên, LƯỠI CƯA LỚN đâm thẳng ra trước từ trán,
  // miệng ngoác đầy nanh trắng dài, hàm dưới cam, dây dẫn đỏ nâu ở cổ, hộp máy xám sau đầu với hai tay cầm cong; sơ mi trắng xắn tay bê bết máu, cà vạt đen
  // buông lỏng, thắt lưng nâu, quần tây đen, giày thể thao trắng đỏ. Lưỡi cưa tay mọc dọc cẳng tay (vũ khí chainsawarm)
  chainsaw: {
    spec: () => base('#ecebe6', '#1c1c22', '#e8e6e2', { sleeve: '#ecebe6', sleeveShort: true, leg: '#1c1c22', shin: '#1c1c22', noHair: true, noFace: true, noEars: true, scale: 1.04 }),
    dress(k) {
      const OR = '#ee7a1c', OR2 = '#b8480e', GR = '#5a6068', GR2 = '#2c2f36', MAW = '#2a0408', TE = '#f8f5ea', BK = '#1a1b22', WH = '#ecebe6', BL = '#9a0c0c', hh = k.hh, tp = k.tp, body = k.body;
      // lõi đầu tối (khoang miệng), lưỡi đỏ
      put(hh, M(headGeo(k.shape, 0.284, 30, 22), MAW, { outline: true, ot: 1.03 }), 0, 0, 0).scale.set(0.98, 1.03, 0.98);
      k.box(hh, 0.12, 0.03, 0.2, '#b02a48', 0, -0.135, 0.17, 0.12);
      // mũ cam: nhìn ngang là mảng nhọn mũi chúc ra trước, bản rộng ôm đầu
      const visor = geo('csm_visor', () => {
        // mỗi vòng: [z, y đỉnh, y mép dưới, nửa rộng]
        const R = [[-0.17, 0.27, 0.05, 0.25], [-0.02, 0.315, 0.03, 0.275], [0.14, 0.285, 0.045, 0.25], [0.28, 0.2, 0.055, 0.175], [0.4, 0.095, 0.05, 0.06]], N = 10, v = [], ix = [];
        for (const [z, yt, yb, w] of R) for (let i = 0; i <= N; i++) { const a = Math.PI * i / N, c = Math.cos(a), s = Math.sin(a); v.push(Math.sign(c) * Math.pow(Math.abs(c), 0.7) * w, yb + (yt - yb) * Math.pow(s, 0.8), z); }
        for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, b = a + N + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
        const c0 = v.length / 3; for (const r of [0, R.length - 1]) { v.push(0, (R[r][1] + R[r][2]) / 2, R[r][0]); for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, c = c0 + (r ? 1 : 0); r ? ix.push(a, a + 1, c) : ix.push(a, c, a + 1); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
      });
      const vs = put(hh, M(visor, OR, { side: THREE.DoubleSide }), 0, 0, 0); outlined(vs, 1.035);
      for (const s of [-1, 1]) {
        k.box(hh, 0.02, 0.022, 0.47, OR2, s * 0.235, 0.05, 0.06, 0, -s * 0.12, 0); // viền mép mũ
        for (let i = 0; i < 3; i++) { const q = put(hh, new THREE.Group(), s * (0.262 - i * 0.014), 0.105 + i * 0.05, 0.03 + i * 0.012, 0, s * Math.PI / 2 - s * 0.12, 0); put(q, M(G.tor(0.085, 0.011, 14, 1.5), BK, { cast: false }), 0, -0.07, 0, 0, 0, s > 0 ? 0.6 : 1.05); } // ba khe cong
        // dây dẫn đỏ nâu từ hộp máy xuống cổ
        for (let i = 0; i < 4; i++) put(hh, M(G.cyl(0.016, 0.02, 0.27, 6), i % 2 ? '#7a3a34' : '#9a5248', { outline: true }), s * (0.2 - i * 0.012), -0.1, 0.03 - i * 0.055, 0.25, 0, s * 0.12);
        // hai tay cầm cong như sừng sau đầu
        put(hh, M(G.tor(0.12, 0.026, 14, 3.6), BK, { outline: true }), s * 0.13, 0.33, -0.2, 0, Math.PI / 2 + s * 0.35, 0.2);
      }
      // hàm dưới cam nhọn mũi
      const jaw = geo('csm_jaw', () => { const s = new THREE.Shape(); s.moveTo(-0.2, -0.05); s.lineTo(-0.19, 0.1); s.lineTo(-0.05, 0.3); s.lineTo(0.05, 0.3); s.lineTo(0.19, 0.1); s.lineTo(0.2, -0.05); const e = new THREE.ExtrudeGeometry(s, { depth: 0.065, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }); e.rotateX(Math.PI / 2); return e; });
      put(hh, M(jaw, OR, { outline: true, ot: 1.04 }), 0, -0.175, 0.04, 0.2, 0, 0);
      // nanh trắng dài hai hàm, cong theo miệng
      for (let i = 0; i < 11; i++) {
        const u = (i - 5) / 5, x = u * 0.2, z = 0.355 - Math.pow(Math.abs(u), 1.7) * 0.2, l = 0.13 - Math.abs(u) * 0.035;
        put(hh, M(G.cone(0.021, +l.toFixed(3), 5), TE, { outline: true, ot: 1.1 }), x * 0.97, 0.055 - l / 2, z - 0.015, Math.PI, 0, 0);
        put(hh, M(G.cone(0.02, +(l * 0.9).toFixed(3), 5), TE, { outline: true, ot: 1.1 }), x * 0.9 + 0.018, -0.185 + l * 0.42, z - 0.045, 0, 0, 0);
      }
      // hộp máy xám sau đầu: gân tản nhiệt, bộ khởi động tròn, bu lông
      k.box(hh, 0.36, 0.3, 0.2, GR, 0, 0.08, -0.25, 0, 0, 0, true); k.box(hh, 0.42, 0.14, 0.15, GR2, 0, 0.0, -0.2, 0, 0, 0, true);
      for (let i = 0; i < 5; i++) k.box(hh, 0.39, 0.016, 0.21, GR2, 0, 0.0 + i * 0.05, -0.255);
      for (const s of [-1, 1]) { put(hh, M(G.cyl(0.085, 0.085, 0.06, 14), GR, { outline: true }), s * 0.245, 0.06, -0.19, 0, 0, Math.PI / 2); put(hh, M(G.cyl(0.04, 0.04, 0.07, 10), GR2), s * 0.25, 0.06, -0.19, 0, 0, Math.PI / 2); k.box(hh, 0.008, 0.012, 0.06, '#c8ccd2', s * 0.288, 0.06, -0.19, 0.7); }
      // lưỡi cưa lớn đâm ra trước từ trán, hơi chếch lên; máu bắn ở chân lưỡi
      const saw = put(hh, new THREE.Group(), 0, 0.2, 0.2, Math.PI / 2 - 0.2, 0, 0);
      k.box(saw, 0.075, 0.2, 0.17, OR2, 0, 0.02, 0, 0, 0, 0, true); sawBlade(saw, 1.0, 0.15, 0, 0.05, 0, 0, Math.PI / 2, 0);
      for (const [y, z, r] of [[0.2, 0.02, 0.05], [0.3, -0.03, 0.035], [0.42, 0.03, 0.03], [0.62, -0.01, 0.022]]) for (const s of [-1, 1]) put(saw, M(G.sph(r, 8, 6), BL, { outline: false, cast: false }), s * 0.02, y, z).scale.set(0.25, 1.7, 1);
      // sơ mi trắng: cổ áo, nẹp cúc; cà vạt đen buông lỏng lệch sang một bên
      for (const s of [-1, 1]) k.box(tp, 0.1, 0.05, 0.06, WH, s * 0.06, 0.67, 0.1, -0.4, 0, s * 0.5, true);
      k.box(tp, 0.012, 0.5, 0.012, '#c8c6c0', 0.02, 0.36, 0.142);
      put(tp, M(G.box(0.05, 0.05, 0.03), BK, { outline: true }), 0.02, 0.6, 0.135);
      put(tp, M(G.box(0.055, 0.4, 0.02), BK, { outline: true }), 0.06, 0.4, 0.145, 0, 0, 0.3);
      // dây giật khởi động thò ra giữa ngực
      put(tp, M(G.cyl(0.006, 0.006, 0.1, 5), '#c8c0a8', { outline: false }), -0.04, 0.5, 0.18, Math.PI / 2, 0, 0);
      put(tp, M(G.box(0.07, 0.02, 0.02), '#1a1a1a', { outline: true }), -0.04, 0.5, 0.23);
      // vết máu trên áo và hai cẳng tay
      const blood = (par, r, x, y, z, sy = 1.4) => put(par, M(G.sph(r, 8, 6), BL, { outline: false, cast: false }), x, y, z).scale.set(1, sy, 0.3);
      blood(tp, 0.03, -0.09, 0.56, 0.14); blood(tp, 0.022, 0.12, 0.3, 0.13, 2); blood(tp, 0.018, -0.05, 0.22, 0.13);
      for (const a of [k.L, k.R]) { put(a.sh, M(G.cyl(0.078, 0.074, 0.08, 12), WH, { outline: true }), 0, -0.26, 0); for (const [y, z] of [[-0.08, 0.045], [-0.17, -0.04], [-0.22, 0.04]]) put(a.el, M(G.sph(0.022, 8, 6), BL, { outline: false }), 0, y, z).scale.set(0.9, 2, 0.5); }
      // thắt lưng da nâu khoá bạc
      k.belt('#5a3a22', 0.05, 0.04, 1.16); k.box(body, 0.05, 0.035, 0.02, '#a8aeba', 0, 0.04, k.br * 0.86 + 0.01);
      // giày thể thao trắng, mũi và sọc đỏ, đế xám
      for (const lg of [k.LL, k.LR]) { k.box(lg.knee, 0.136, 0.035, 0.1, '#c82424', 0, -0.43, 0.15); k.box(lg.knee, 0.136, 0.022, 0.2, '#c82424', 0, -0.41, 0.03); k.box(lg.knee, 0.14, 0.02, 0.28, '#8a8a90', 0, -0.485, 0.05); }
    },
  },
  // ---- Ác Quỷ Cưa Máy, hình dạng cuối (Chainsaw Man – chiêu Z, theo ảnh): quỷ đen cao lớn, đầu máy cưa đen mõm dài, chùm gai trên đỉnh, lưỡi cưa đâm ra từ mõm,
  // BỐN cánh tay mọc lưỡi cưa, ngực vai cuồn cuộn lộ thớ cơ xám, gai trên vai, khúc ruột đỏ sẫm quấn cổ buông trước ngực và bay sau lưng, xích cưa + ống xả sau lưng, chân vuốt
  // fighter.arms2: hai tay dưới (đi theo tay trên, trễ nhịp) · fighter.sways: các khúc ruột đung đưa · hideW: ẩn vũ khí cầm tay
  chainsawdevil: {
    spec: () => base('#1b1b21', '#141419', '#141419', { sleeve: '#1b1b21', skin: '#1b1b21', noHair: true, noFace: true, noEars: true, scale: 1.42 }),
    dress(k) {
      const BK = '#1b1b21', BK2 = '#101014', MU = '#3c3d47', HI = '#6a6c78', RD = '#7c1a22', RD2 = '#a8343c', TE = '#e8e4d8', hh = k.hh, tp = k.tp, body = k.body, F = k.fighter, o1 = { outline: true, ot: 1.05 };
      const m = (par, r, col, x, y, z, sx, sy, sz, o = true) => { const q = put(par, M(G.sph(r, 14, 10), col, { outline: o, ot: 1.05 }), x, y, z); q.scale.set(sx, sy, sz); return q; };
      const spike = (par, l, x, y, z, rx, rz, r = 0.04) => put(par, M(G.cone(r, l, 5), BK2, o1), x, y, z, rx, 0, rz);
      F.hideW = true;
      // ---- thân: ngực vai đồ sộ, eo thắt, thớ cơ và xương sườn xám
      for (const s of [-1, 1]) {
        m(tp, 0.17, MU, s * 0.13, 0.5, 0.07, 1.1, 0.8, 0.7); m(tp, 0.17, BK, s * 0.21, 0.4, -0.02, 0.8, 1.5, 0.95); m(tp, 0.13, BK, s * 0.17, 0.66, -0.03, 1.7, 0.75, 1.1); // ngực, xô, cầu vai
        for (let i = 0; i < 4; i++) { put(tp, M(G.tor(0.17, 0.02, 12, 1.1), i % 2 ? HI : MU, { cast: false }), s * 0.045, 0.34 - i * 0.055, 0.015, Math.PI / 2 + 0.25, 0, s > 0 ? 0.25 : Math.PI - 1.35); } // xương sườn
        for (const y of [0.2, 0.12, 0.05]) m(tp, 0.055, BK, s * 0.05, y, 0.105, 0.95, 0.7, 0.5);
        for (const [x, y, z, l, rz] of [[0.2, 0.83, -0.04, 0.2, 0.25], [0.32, 0.78, -0.02, 0.17, 0.6], [0.42, 0.68, -0.03, 0.15, 1.0]]) spike(tp, l, s * x, y, z, -0.2, -s * rz);
      }
      m(tp, 0.12, BK, 0, 0.72, 0, 0.9, 1.1, 0.9); // cổ to
      // ---- đầu máy cưa đen: sọ, tấm mũi chúc xuống, mõm dài hai hàm nanh, chùm gai trên đỉnh
      const hd = put(hh, new THREE.Group(), 0, 0.0, 0.02, 0.12, 0, 0);
      m(hd, 0.26, BK, 0, 0.04, -0.03, 0.88, 0.95, 1.08);
      const snout = (key, pts, col, w) => { const g = geo('csd_' + key, () => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => s[i ? 'lineTo' : 'moveTo'](z, y)); const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }); e.translate(0, 0, -w / 2); e.rotateY(-Math.PI / 2); return e; }); return M(g, col, { outline: true, ot: 1.03 }); };
      put(hd, snout('up', [[-0.12, 0.27], [0.16, 0.25], [0.46, 0.03], [0.5, -0.1], [0.3, -0.02], [0.05, 0.0], [-0.12, 0.02]], MU, 0.3), 0, 0, 0);
      put(hd, snout('top', [[-0.05, 0.3], [0.15, 0.285], [0.42, 0.09], [0.4, 0.05], [0.1, 0.2], [-0.05, 0.22]], BK2, 0.16), 0, 0, 0);
      const jw = put(hd, new THREE.Group(), 0, -0.1, 0, 0.2, 0, 0); put(jw, snout('jaw', [[-0.12, 0.02], [0.1, -0.02], [0.42, -0.01], [0.4, -0.09], [0.08, -0.14], [-0.12, -0.1]], BK, 0.24), 0, 0, 0);
      put(hd, M(G.box(0.24, 0.12, 0.34), '#2a0408', { cast: false }), 0, -0.05, 0.14);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = 0.1 + i * 0.062; put(hd, M(G.cone(0.02, 0.12, 4), TE, { cast: false }), s * (0.155 - i * 0.006), -0.055, z, Math.PI); put(jw, M(G.cone(0.018, 0.11, 4), TE, { cast: false }), s * (0.13 - i * 0.006), 0.035, z - 0.02); }
      for (const s of [-1, 1]) { put(hd, M(G.box(0.015, 0.022, 0.13), '#ff2a2a', { emissive: '#c00810', cast: false }), s * 0.178, 0.12, 0.15, 0.55); put(hd, M(G.cyl(0.09, 0.09, 0.05, 12), HI, o1), s * 0.22, 0.03, -0.07, 0, 0, Math.PI / 2); }
      for (const [x, y, z, l, rx, rz] of [[0, 0.42, 0.06, 0.42, 0.12, 0], [0.09, 0.38, -0.04, 0.34, -0.25, -0.2], [-0.09, 0.38, -0.04, 0.34, -0.25, 0.2], [0, 0.4, -0.14, 0.36, -0.5, 0], [0.13, 0.3, -0.16, 0.28, -0.7, -0.4], [-0.13, 0.3, -0.16, 0.28, -0.7, 0.4], [0, 0.26, -0.27, 0.3, -1.0, 0]]) spike(hd, l, x, y, z, rx, rz, 0.05); // chùm gai
      const hs = put(hd, new THREE.Group(), 0, 0.1, 0.34, Math.PI / 2 + 0.1, 0, 0); sawBlade(hs, 1.25, 0.18, 0, 0, 0, 0, Math.PI / 2, 0); // lưỡi cưa mõm
      // ---- bốn cánh tay: mỗi cẳng tay một lưỡi cưa chĩa quá bàn tay
      const armor = (a, s, q) => { // q: cỡ
        m(a.sh, 0.15 * q, MU, s * 0.02, 0.0, 0, 1.05, 0.95, 1.05); m(a.sh, 0.105 * q, BK, 0, -0.22 * q, 0, 1, 1.75, 1.05); m(a.sh, 0.05, HI, s * 0.075 * q, -0.2 * q, 0.03, 0.5, 2.2, 0.8, false);
        m(a.el, 0.1 * q, BK, 0, -0.14 * q, 0, 1, 1.85, 1); spike(a.el, 0.18, 0, 0.02, -0.09, -1.9, 0);
        m(a.hand, 0.075 * q, BK, 0, -0.02, 0, 1, 1.1, 0.8); for (let i = -1; i <= 1; i++) put(a.hand, M(G.cone(0.022, 0.2 * q, 5), BK2, o1), i * 0.045, -0.15 * q, 0.03, Math.PI - 0.25, 0, i * 0.12);
        put(a.el, M(G.box(0.07, 0.2, 0.13), RD, o1), s * 0.07 * q, -0.1, 0); sawBlade(a.el, 1.15 * q, 0.16 * q, s * 0.1 * q, -0.05, 0, Math.PI, Math.PI / 2, 0);
      };
      F.arms2 = [];
      for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
        a.sh.position.set(s * 0.4, 0.6, 0); a.el.position.y = -0.42; a.hand.position.y = -0.4; armor(a, s, 1);
        const sh = put(tp, new THREE.Group(), s * 0.27, 0.32, -0.05), el = put(sh, new THREE.Group(), 0, -0.37, 0), hand = put(el, new THREE.Group(), 0, -0.36, 0), b = { sh, el, hand };
        put(sh, M(G.cap(0.06, 0.24), BK, o1), 0, -0.18, 0); put(el, M(G.cap(0.055, 0.22), BK, o1), 0, -0.17, 0); armor(b, s, 0.85); F.arms2.push({ ...b, a, s });
      }
      // ---- khúc ruột quấn cổ, một đầu buông trước ngực, hai dải bay sau lưng
      const V = (p) => new THREE.Vector3(...p), gut = (par, key, pts, r) => { const c = new THREE.CatmullRomCurve3(pts.map(V)); put(par, M(geo('csd_g' + key, () => { const g = new THREE.TubeGeometry(c, pts.length * 9, r, 9), P = g.attributes.position, n = pts.length * 9; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), w = 1 + Math.sin(i * 1.25) * 0.13; for (let j = 0; j <= 9; j++) { const q = i * 10 + j; P.setXYZ(q, o.x + (P.getX(q) - o.x) * w, o.y + (P.getY(q) - o.y) * w, o.z + (P.getZ(q) - o.z) * w); } } g.computeVertexNormals(); return g; }), RD2, { outline: false }), 0, 0, 0); };
      gut(tp, 'neck', [[0.05, 0.72, 0.19], [0.2, 0.76, 0.08], [0.18, 0.8, -0.14], [0, 0.82, -0.2], [-0.19, 0.78, -0.12], [-0.21, 0.74, 0.08], [-0.05, 0.69, 0.22], [0.13, 0.66, 0.2], [0.22, 0.74, 0.02]], 0.066);
      F.sways = [];
      const hang = (key, x, y, z, pts, r, amp) => { const g = put(tp, new THREE.Group(), x, y, z); gut(g, key, pts, r); F.sways.push({ g, amp, ph: F.sways.length * 1.7 }); };
      hang('front', -0.05, 0.69, 0.22, [[0, 0, 0], [-0.05, -0.14, 0.05], [0.02, -0.3, 0.04], [-0.04, -0.46, 0.03], [0.03, -0.64, 0.04]], 0.058, 0.12);
      hang('b1', 0.16, 0.8, -0.18, [[0, 0, 0], [0.12, 0.16, -0.25], [0.34, 0.12, -0.55], [0.5, 0.26, -0.85], [0.78, 0.2, -1.1]], 0.055, 0.2);
      hang('b2', -0.17, 0.78, -0.17, [[0, 0, 0], [-0.16, 0.05, -0.28], [-0.3, -0.1, -0.6], [-0.56, 0.0, -0.85], [-0.75, -0.16, -1.15]], 0.052, 0.2);
      // ---- lưng: hộp máy, gân tản nhiệt, ống xả, xích cưa chạy dọc sống lưng và vắt chéo
      k.box(tp, 0.3, 0.34, 0.16, MU, 0, 0.42, -0.24, 0, 0, 0, true); for (let i = 0; i < 5; i++) k.box(tp, 0.33, 0.02, 0.18, BK2, 0, 0.3 + i * 0.06, -0.245);
      for (const s of [-1, 1]) { put(tp, M(G.cyl(0.035, 0.04, 0.34, 10), HI, o1), s * 0.12, 0.66, -0.3, -0.5, 0, -s * 0.25); put(tp, M(G.cyl(0.02, 0.02, 0.345, 8), BK2, { cast: false }), s * 0.12, 0.665, -0.302, -0.5, 0, -s * 0.25); }
      put(tp, M(G.cyl(0.08, 0.08, 0.05, 14), RD, o1), 0, 0.42, -0.34, Math.PI / 2);
      const chain = (n, f) => { for (let i = 0; i < n; i++) { const [x, y, z] = f(i / (n - 1)); put(tp, M(G.box(0.05, 0.035, 0.022), i % 2 ? HI : MU, { cast: false }), x, y, z); put(tp, M(G.cone(0.018, 0.05, 3), HI, { cast: false }), x, y, z - 0.03, -Math.PI / 2); } };
      chain(12, (u) => [0, 0.72 - u * 0.7, -0.2 - Math.sin(u * Math.PI) * 0.16]); for (const s of [-1, 1]) chain(9, (u) => [s * (0.3 - u * 0.36), 0.66 - u * 0.5, -0.2 - Math.sin(u * Math.PI) * 0.13]);
      // ---- hông, chân to khỏe dài, bàn chân ba vuốt
      m(body, 0.2, BK2, 0, -0.02, 0, 1.05, 0.7, 0.8);
      for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) {
        for (const o of [...lg.hip.children]) if (o !== lg.knee) lg.hip.remove(o);
        for (const o of [...lg.knee.children]) lg.knee.remove(o);
        lg.hip.position.x = s * 0.16; lg.knee.position.y = -0.6;
        m(lg.hip, 0.15, BK, 0, -0.24, 0, 1, 2.0, 1.1); m(lg.hip, 0.06, MU, s * 0.09, -0.24, 0.07, 0.7, 2.8, 0.8, false); m(lg.hip, 0.05, HI, -s * 0.02, -0.28, 0.145, 0.7, 2.6, 0.5, false);
        m(lg.knee, 0.1, MU, 0, 0, 0.03, 1, 1, 1); spike(lg.knee, 0.18, 0, 0.05, 0.13, 0.9, 0); m(lg.knee, 0.115, BK, 0, -0.24, -0.02, 1, 2.2, 1.1); spike(lg.knee, 0.2, 0, -0.25, -0.14, -2.0, 0);
        k.box(lg.knee, 0.17, 0.09, 0.3, BK2, 0, -0.54, 0.05, 0, 0, 0, true); for (let i = -1; i <= 1; i++) put(lg.knee, M(G.cone(0.035, 0.2, 5), HI, o1), i * 0.06, -0.55, 0.27, Math.PI / 2 + 0.12, 0, -i * 0.18); put(lg.knee, M(G.cone(0.03, 0.14, 5), HI, o1), 0, -0.55, -0.15, -Math.PI / 2);
      }
      F.bodyY = 1.23; body.position.y = F.bodyY;
      F.idleOv = [0.05, 0.38, -0.55, 0, 0.16, 0, 0.05, 0.38, -0.55]; // khom người, tay buông cho lưỡi cưa chúc xuống
      F.big = { tag: 1.55, up: 1.15, back: 2 };
    },
  },
  // ---- Sung Jin-Woo (theo ảnh): áo khoác dài đen mở vạt, cổ dựng viền xanh ngọc, áo thun xám, quần đen, thắt lưng đen khoá bạc có sợi xích buông bên hông, bốt đen
  jinwoo: {
    spec: () => base('#a2a6b0', '#141418', '#0e0e12', { sleeve: '#17171d', leg: '#141418', shin: '#141418', scale: 1.05 }),
    dress(k) {
      const BK = '#17171d', BK2 = '#22222a', IN = '#0c0c10', TL = '#36d6c6', SIL = '#a8aeba', tp = k.tp, body = k.body;
      const trim = (par, w, h, x, y, z, rx = 0, ry = 0, rz = 0) => put(par, M(G.box(w, h, 0.012), TL, { emissive: '#0a6a62', outline: false, cast: false }), x, y, z, rx, ry, rz);
      // thân áo khoác: hai vạt trước mở lộ áo thun xám, lưng áo kín
      for (const s of [-1, 1]) { k.box(tp, 0.105, 0.6, 0.035, BK, s * 0.135, 0.35, 0.118, 0, s * 0.42, s * 0.06, true); trim(tp, 0.012, 0.56, s * 0.085, 0.35, 0.141, 0, s * 0.42, s * 0.06); }
      k.box(tp, 0.44, 0.64, 0.035, BK, 0, 0.34, -0.128, 0, 0, 0, true);
      k.pads(BK, 0.088);
      // cổ áo dựng cao, viền xanh ngọc
      for (const s of [-1, 1]) { k.box(tp, 0.07, 0.17, 0.15, BK2, s * 0.13, 0.72, -0.03, -0.15, 0, s * 0.32, true); trim(tp, 0.012, 0.15, s * 0.1, 0.72, 0.05, -0.15, 0, s * 0.32); }
      k.box(tp, 0.22, 0.16, 0.04, BK2, 0, 0.73, -0.12, -0.2, 0, 0, true);
      // vạt dưới áo khoác dài quá gối, mở phía trước, lót đen
      const coat = (r0, r1, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, 0.86, 24, 1, true, 0.5, Math.PI * 2 - 1.0), mat); put(body, m, 0, -0.37, 0).scale.z = 0.86; m.castShadow = true; return m; };
      coat(0.215, 0.4, toon(BK, { side: THREE.FrontSide })); coat(0.21, 0.393, toon(IN, { side: THREE.BackSide }));
      for (const s of [-1, 1]) trim(body, 0.012, 0.84, s * 0.15, -0.37, 0.22, -0.17, s * 0.5, s * 0.1);
      // tay áo khoác, cổ tay viền xanh
      k.sleeve(BK, 0.1);
      for (const a of [k.L, k.R]) { put(a.el, M(G.cyl(0.098, 0.098, 0.06, 12), BK2, { outline: true }), 0, -0.22, 0); put(a.el, M(G.tor(0.098, 0.008, 12), TL, { emissive: '#0a6a62' }), 0, -0.25, 0, Math.PI / 2); }
      // thắt lưng đen khoá bạc, sợi xích buông bên hông phải
      k.belt(BK2, 0.06, 0.04, 1.18); k.box(body, 0.07, 0.05, 0.02, SIL, 0, 0.04, k.br * 0.87 + 0.012, 0, 0, 0, true);
      for (let i = 0; i < 9; i++) { const u = i / 8; put(body, M(G.tor(0.018, 0.006, 6, 10), SIL, { outline: false }), -0.16 + u * 0.1, 0.0 - Math.sin(u * Math.PI) * 0.16, 0.13 - u * 0.02, i % 2 ? Math.PI / 2 : 0, 0.4, 0); }
      // bốt đen
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.cyl(0.082, 0.078, 0.24, 14), '#0e0e12', { outline: true }), 0, -0.32, 0); k.box(lg.knee, 0.14, 0.085, 0.28, '#0e0e12', 0, -0.44, 0.05, 0, 0, 0, true); }
    },
  },
  // ---- Lính bóng tối của Sung Jin-Woo (theo ảnh): giáp đen vân sáng xanh / tím, không thấy mặt
  // Igris (theo ảnh): hiệp sĩ cao lớn giáp xanh đen, mảng vân xanh rực trên ngực, mũ giáp vương miện gai, chùm lông đỏ khổng lồ dựng cao đổ ra sau, gai vai dài, áo choàng rách rộng
  igris: {
    spec: () => base('#10162c', '#10162c', '#090c18', { sleeve: '#10162c', leg: '#10162c', shin: '#161f3c', skin: '#10162c', noHair: true, noFace: true, noEars: true, scale: 1.8 }),
    dress(k) {
      const DK = '#0e1428', DK2 = '#1a2750', GL = '#5cc4ff', WH = '#d8f8ff', tp = k.tp, hh = k.hh, body = k.body, both = (fn) => [-1, 1].flatMap(fn), C = chestAt;
      shadowKnight(k, { glow: GL, dark: DK, dark2: DK2, plume: '#d8201c', bigPlume: true, cape: '#0c1430', capeW: 1.05, capeH: 1.4 });
      // ngực: các mảng chữ V xanh rực xếp lớp, lõi trắng
      veins(tp, 'igCh', GL, both((s) => [0, 1, 2, 3].map((i) => [0.05 - i * 0.007, C(s * (1.0 - i * 0.14), 0.6 - i * 0.085), C(s * 0.5, 0.52 - i * 0.085), C(s * 0.06, 0.49 - i * 0.08)]).concat([[0.03, C(s * 1.45, 0.52), C(s * 1.15, 0.38), C(s * 1.3, 0.25)]])));
      veins(tp, 'igCh2', WH, both((s) => [0, 1, 2, 3].map((i) => [0.018, C(s * (0.85 - i * 0.12), 0.594 - i * 0.085).map((v, j) => (j === 2 ? v + 0.004 : v)), C(s * 0.45, 0.525 - i * 0.085).map((v, j) => (j === 2 ? v + 0.004 : v)), C(s * 0.1, 0.5 - i * 0.08).map((v, j) => (j === 2 ? v + 0.004 : v))])));
      // vai: gai dài chĩa xiên ra ngoài, tầng giáp nhọn
      for (const s of [-1, 1]) {
        for (const [l, x, y, z, a] of [[0.62, 0.42, 0.78, -0.04, 0.75], [0.4, 0.45, 0.66, 0.02, 1.25], [0.34, 0.34, 0.8, 0.05, 0.35]]) k.cone(tp, 0.04, l, DK, s * x, y, z, -0.12, 0, -s * a, 5);
        put(tp, M(G.cone(0.13, 0.26, 6), DK2, { outline: true }), s * 0.4, 0.5, 0, 0, 0, s * 2.4).scale.z = 0.8;
        veins(tp, 'igSh' + s, GL, [[0.03, [s * 0.22, 0.68, 0.12], [s * 0.33, 0.63, 0.182], [s * 0.45, 0.54, 0.1]], [0.02, [s * 0.26, 0.56, 0.15], [s * 0.36, 0.54, 0.168], [s * 0.44, 0.48, 0.08]]]);
      }
      const AR = onTube(0.079), LG = onTube(0.092), TH = onTube(0.106);
      for (const [i, a] of [k.L, k.R].entries()) { put(a.sh, M(G.cyl(0.085, 0.075, 0.2, 12), DK2, { outline: true }), 0, -0.17, 0); veins(a.sh, 'igUp', GL, [[0.03, onTube(0.086)(-0.5, -0.1), onTube(0.086)(0.3, -0.17), onTube(0.086)(-0.2, -0.26)]]); veins(a.el, 'igAr' + i, GL, [[0.026, AR(-0.6, -0.08), AR(0.1, -0.16), AR(-0.3, -0.27)], [0.02, AR(0.9, -0.08), AR(0.6, -0.18), AR(1, -0.27)]]); for (const [y, l] of [[-0.08, 0.24], [-0.17, 0.17]]) k.cone(a.el, 0.03, l, DK, 0, y, -0.11, 2.2, 0, 0, 4); }
      for (const lg of [k.LL, k.LR]) { put(lg.hip, M(G.cyl(0.104, 0.092, 0.32, 12), DK2, { outline: true }), 0, -0.22, 0); veins(lg.hip, 'igTh', GL, [[0.03, TH(-0.7, -0.08), TH(0, -0.2), TH(-0.4, -0.36)], [0.022, TH(0.8, -0.1), TH(0.4, -0.25), TH(0.7, -0.37)]]); veins(lg.knee, 'igLg', GL, [[0.026, LG(-0.5, -0.14), LG(0.1, -0.24), LG(-0.2, -0.4)], [0.018, LG(0.7, -0.16), LG(0.4, -0.28), LG(0.6, -0.4)]]); k.cone(lg.knee, 0.05, 0.26, DK, 0, 0.08, 0.1, 0.35, 0, 0, 5); k.cone(lg.knee, 0.035, 0.2, DK, 0, -0.3, -0.12, -2.3, 0, 0, 4); }
      for (const [x, r] of [[-0.2, 0.35], [-0.07, 0.1], [0.07, -0.1], [0.2, -0.35]]) k.cone(body, 0.075, 0.36, DK2, x, -0.14, x > 0.1 || x < -0.1 ? 0.06 : 0.13, Math.PI + 0.12, 0, r, 4);
      // mũ giáp: tấm che mặt nhọn, vương miện gai, mắt xếch sáng
      put(hh, M(G.cone(0.2, 0.3, 6), DK2, { outline: true }), 0, -0.16, 0.12, Math.PI - 0.2);
      for (let i = -2; i <= 2; i++) k.cone(hh, 0.05, 0.36 - Math.abs(i) * 0.05, DK, i * 0.11, 0.34 - Math.abs(i) * 0.045, 0.2 - Math.abs(i) * 0.05, 0.15, 0, -i * 0.2, 5);
      veins(hh, 'igEye', '#eafcff', both((s) => [[0.075, [s * 0.03, -0.01, 0.35], [s * 0.13, 0.05, 0.325], [s * 0.26, 0.13, 0.22]]])); veins(hh, 'igHelm', GL, both((s) => [[0.026, [s * 0.05, -0.1, 0.335], [s * 0.1, -0.17, 0.27], [s * 0.05, -0.27, 0.2]], [0.022, [s * 0.2, -0.02, 0.27], [s * 0.26, -0.12, 0.17], [s * 0.2, -0.2, 0.14]]]));
      // chùm lông đỏ: bó sợi dựng cao từ đỉnh mũ, uốn đổ dài ra sau
      const pl = put(hh, new THREE.Group(), 0, 0.3, 0), pm = new THREE.MeshLambertMaterial({ color: '#e8201c', emissive: '#4a0604' }), pd = new THREE.MeshLambertMaterial({ color: '#a01014', emissive: '#2a0204' });
      for (let i = 0; i < 11; i++) { const u = (i - 5) / 5, q = 1 - Math.abs(u) * 0.22, e = (i % 3) * 0.07; const t = new THREE.Mesh(taper('igPl' + i, [[u * 0.05, 0, 0.06 - Math.abs(u) * 0.05], [u * 0.13, 0.34 * q, 0.02], [u * 0.2, 0.5 * q + e, -0.26], [u * 0.22, 0.34 * q + e, -0.62], [u * 0.24, -0.1, -0.84 - e], [u * 0.3, -0.56 - e * 2, -0.86 - e]], 0.075, 0.008, 18, 6), i % 3 === 1 ? pd : pm); t.castShadow = true; pl.add(i % 2 ? t : outlined(t, 1.03)); }
      (k.fighter.sways = k.fighter.sways || []).push({ g: pl, amp: 0.06, ph: 0 });
    },
  },
  // Beru (theo ảnh): Vua Kiến bóng tối – cao gầy, giáp đen gai xoắn, mặt xanh tím mắt trắng rực, sừng cong, mảng sáng xanh tím ở ngực, vân trắng khắp thân, vuốt khổng lồ, cánh lửa xanh
  // fighter.beruWings: các cánh lửa (heroes.js cho vỗ và xoè khi bay)
  beru: {
    spec: () => base('#0b0c16', '#0b0c16', '#06070e', { sleeve: '#0b0c16', leg: '#0b0c16', shin: '#0b0c16', skin: '#0b0c16', noHair: true, noFace: true, noEars: true, scale: 2.0 }),
    dress(k) {
      const DK = '#0b0c16', DK2 = '#171a30', VI = '#4c4ef0', WH = '#e4eaff', tp = k.tp, hh = k.hh, body = k.body, F = k.fighter, both = (fn) => [-1, 1].flatMap(fn), blk = new THREE.MeshLambertMaterial({ color: DK });
      const thorn = (par, key, pts, r0, r1 = 0.004) => { const t = new THREE.Mesh(taper('be' + key, pts, r0, r1, 16, 6), blk); t.castShadow = true; par.add(t); return t; };
      const el = (par, r, c, x, y, z, sx, sy, sz, o = {}) => { const q = put(par, M(G.sph(r, 14, 10), c, o), x, y, z); q.scale.set(sx, sy, sz); return q; };
      const lit = { emissive: '#2c2ec0', outline: false, cast: false };
      // thân: ngực nở eo thắt, mảng sáng xanh tím hai bên sườn và cổ
      put(tp, M(G.cyl(0.25, 0.14, 0.44, 16), DK2, { outline: true, ot: 1.04 }), 0, 0.42, 0.01).scale.z = 0.68;
      for (const s of [-1, 1]) { el(tp, 0.12, DK, s * 0.1, 0.49, 0.1, 1.15, 0.85, 0.6, { outline: true }); el(tp, 0.1, VI, s * 0.19, 0.37, 0.075, 0.55, 1.35, 0.6, lit); }
      put(tp, M(G.cone(0.1, 0.2, 4), VI, lit), 0, 0.6, 0.12, Math.PI).scale.z = 0.4;
      const T = (a, y) => { const r = 0.158 + 0.11 * (y - 0.2) / 0.44; return [Math.sin(a) * r, y, Math.cos(a) * r * 0.72 + 0.022]; };
      veins(tp, 'beCh', WH, both((s) => [[0.012, T(s * 0.08, 0.36), T(s * 0.3, 0.33), T(s * 0.6, 0.37)], [0.012, T(s * 0.06, 0.29), T(s * 0.32, 0.26), T(s * 0.7, 0.3)], [0.011, T(s * 0.05, 0.22), T(s * 0.4, 0.19), T(s * 0.8, 0.23)], [0.012, T(s * 1.3, 0.55), T(s * 1.0, 0.42), T(s * 1.2, 0.28)], [0.014, [s * 0.02, 0.44, 0.175], [s * 0.1, 0.405, 0.178], [s * 0.19, 0.44, 0.145]], [0.012, [s * 0.05, 0.57, 0.165], [s * 0.13, 0.565, 0.16], [s * 0.2, 0.52, 0.13]]]).concat([[0.01, T(0, 0.38), T(0.05, 0.28), T(0, 0.18)]]));
      // đầu: sọ thuôn, mặt nạ xanh tím nhọn cằm, mắt xếch trắng rực, sừng và gai cong tua tủa
      el(hh, 0.27, DK, 0, 0.02, -0.03, 0.9, 1.05, 1.05, { outline: true, ot: 1.04 });
      el(hh, 0.21, VI, 0, -0.02, 0.07, 0.93, 1.1, 0.98, lit); put(hh, M(G.cone(0.15, 0.3, 6), VI, { emissive: '#2c2ec0', outline: true }), 0, -0.2, 0.12, Math.PI - 0.25).scale.z = 0.75;
      put(hh, M(G.cone(0.1, 0.26, 4), DK, { cast: false }), 0, 0.17, 0.235, Math.PI + 0.35).scale.z = 0.35; // mỏ giáp đen giữa trán
      veins(hh, 'beEye', '#ffffff', both((s) => [[0.085, [s * 0.035, -0.02, 0.285], [s * 0.11, 0.035, 0.275], [s * 0.215, 0.12, 0.2]]])); veins(hh, 'beEye2', '#8a9cff', both((s) => [[0.02, [s * 0.05, -0.07, 0.285], [s * 0.11, -0.05, 0.25], [s * 0.19, 0.0, 0.2]], [0.016, [s * 0.02, 0.1, 0.285], [s * 0.05, 0.2, 0.24], [s * 0.03, 0.29, 0.14]]]));
      for (const s of [-1, 1]) {
        thorn(hh, 'h1' + s, [[s * 0.13, 0.18, 0], [s * 0.34, 0.36, 0.02], [s * 0.36, 0.62, 0], [s * 0.2, 0.84, -0.04]], 0.06); thorn(hh, 'h2' + s, [[s * 0.2, 0.1, -0.04], [s * 0.42, 0.14, 0], [s * 0.54, 0.34, 0], [s * 0.6, 0.6, -0.08]], 0.045);
        thorn(hh, 'h3' + s, [[s * 0.06, 0.26, 0.04], [s * 0.12, 0.48, 0.06], [s * 0.04, 0.66, 0]], 0.04); thorn(hh, 'h4' + s, [[s * 0.2, -0.05, 0], [s * 0.36, -0.1, 0.06], [s * 0.4, 0.02, 0.12]], 0.03);
        // vai: giáp lớn, gai cong, tua xoắn lơ lửng
        el(tp, 0.16, DK2, s * 0.33, 0.6, 0, 1.15, 0.85, 1.1, { outline: true });
        thorn(tp, 's1' + s, [[s * 0.3, 0.66, 0], [s * 0.46, 0.86, 0], [s * 0.66, 0.94, 0.02], [s * 0.78, 0.86, 0.04]], 0.07); thorn(tp, 's2' + s, [[s * 0.38, 0.6, 0], [s * 0.58, 0.66, 0.02], [s * 0.72, 0.58, 0.04]], 0.055); thorn(tp, 's3' + s, [[s * 0.28, 0.68, -0.05], [s * 0.36, 0.95, -0.08], [s * 0.28, 1.15, -0.08]], 0.05);
        const td = put(tp, new THREE.Group(), s * 0.36, 0.66, -0.06); thorn(td, 't1' + s, [[0, 0, 0], [s * 0.3, 0.3, -0.05], [s * 0.52, 0.08, 0], [s * 0.4, -0.16, 0.05], [s * 0.26, -0.02, 0.05]], 0.025); thorn(td, 't2' + s, [[0, -0.1, 0], [s * 0.34, -0.1, 0], [s * 0.42, -0.44, 0.04], [s * 0.26, -0.62, 0.06], [s * 0.36, -0.8, 0.02]], 0.022);
        (F.sways = F.sways || []).push({ g: td, amp: 0.1, ph: s });
        veins(tp, 'beSh' + s, WH, [[0.014, [s * 0.2, 0.68, 0.13], [s * 0.32, 0.65, 0.178], [s * 0.45, 0.58, 0.1]], [0.012, [s * 0.24, 0.57, 0.16], [s * 0.34, 0.55, 0.172], [s * 0.42, 0.5, 0.11]]]);
      }
      // tay dài, giáp cẳng tay gai, vuốt cong khổng lồ
      const AR = onTube(0.084);
      for (const [i, a] of [k.L, k.R].entries()) {
        const s = i ? -1 : 1; a.sh.scale.set(1.05, 1.12, 1.05);
        el(a.sh, 0.075, VI, 0, -0.13, 0.03, 0.8, 1.3, 0.7, lit); put(a.el, M(G.cyl(0.07, 0.092, 0.26, 10), DK2, { outline: true }), 0, -0.17, 0); veins(a.el, 'beAr', WH, [[0.013, AR(-0.7, -0.06), AR(-0.1, -0.13), AR(-0.5, -0.22)], [0.012, AR(0.7, -0.08), AR(0.2, -0.17), AR(0.6, -0.27)]]);
        thorn(a.el, 'e1' + s, [[s * 0.05, -0.04, -0.02], [s * 0.17, 0.04, -0.06], [s * 0.2, 0.2, -0.08]], 0.045); thorn(a.el, 'e2' + s, [[s * 0.06, -0.18, 0], [s * 0.18, -0.16, -0.02], [s * 0.24, -0.04, -0.04]], 0.035);
        el(a.hand, 0.085, '#1c1430', 0, -0.02, 0, 1.1, 1, 0.9, { outline: true });
        for (let j = 0; j < 4; j++) thorn(a.hand, 'c' + j, [[(j - 1.5) * 0.045, -0.05, 0.03], [(j - 1.5) * 0.075, -0.16, 0.08], [(j - 1.5) * 0.07, -0.27, 0.05], [(j - 1.5) * 0.045, -0.33, -0.03]], 0.028, 0.003); thorn(a.hand, 'cT' + s, [[-s * 0.06, 0, 0.02], [-s * 0.14, -0.1, 0.07], [-s * 0.1, -0.2, 0.08]], 0.028, 0.003);
      }
      // chân: vân trắng, gai lưỡi liềm ở gối và bắp chân
      const TH = onTube(0.099), LG = onTube(0.085); let q = 0;
      for (const lg of [k.LL, k.LR]) {
        const s = lg === k.LL ? 1 : -1; q++; veins(lg.hip, 'beTh' + s, WH, [[0.012, TH(-0.5, -0.06), TH(0.1, -0.12), TH(0.6, -0.08)], [0.012, TH(-0.6, -0.2), TH(0, -0.27), TH(0.6, -0.21)], [0.012, TH(-0.5, -0.33), TH(0, -0.39), TH(0.6, -0.33)]]); veins(lg.knee, 'beLg' + s, WH, [[0.013, LG(-0.5, -0.12), LG(0, -0.2), LG(0.5, -0.12)], [0.012, LG(-0.4, -0.27), LG(0, -0.34), LG(0.5, -0.27)]]);
        thorn(lg.knee, 'k1' + s, [[s * 0.03, -0.12, 0.05], [s * 0.13, 0.0, 0.08], [s * 0.15, 0.18, 0.07]], 0.05); thorn(lg.knee, 'k2' + s, [[s * 0.03, -0.26, 0], [s * 0.15, -0.18, -0.02], [s * 0.2, 0.0, -0.04]], 0.045); thorn(lg.knee, 'k3', [[0, -0.2, -0.05], [0, -0.14, -0.17], [0, 0.04, -0.24]], 0.04);
      }
      k.belt(DK2, 0.08, 0.04, 1.1); for (const s of [-1, 1]) thorn(body, 'w' + s, [[s * 0.12, 0.06, 0.03], [s * 0.24, 0, 0.03], [s * 0.3, -0.16, 0.02]], 0.05);
      // cánh lửa xanh: dải lửa lượn sóng, lõi sáng trắng
      const wm = new THREE.MeshBasicMaterial({ color: '#4a9cf4', transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }), wc = new THREE.MeshBasicMaterial({ color: '#d0f0ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
      const wg = (L, w) => geo('beW' + L + '_' + w, () => { const s = new THREE.Shape(), n = 9, up = [], dn = []; for (let i = 0; i <= n; i++) { const u = i / n, y = Math.sin(u * 5) * 0.16 * u + u * u * 0.2, h = w * Math.sin(Math.PI * Math.min(1, 0.14 + u * 0.86)) * (i % 2 ? 1.3 : 0.75); up.push([u * L, y + h]); dn.push([u * L, y - h * 0.8]); } s.moveTo(...up[0]); s.splineThru(up.slice(1).map((p) => new THREE.Vector2(...p))); s.splineThru(dn.reverse().map((p) => new THREE.Vector2(...p))); return new THREE.ShapeGeometry(s, 10); });
      F.beruWings = [];
      for (const s of [-1, 1]) for (const [L, w, y, r] of [[1.35, 0.13, 0.62, 0.6], [1.15, 0.11, 0.48, 0.02], [0.95, 0.09, 0.36, -0.6]]) { const g = put(tp, new THREE.Group(), s * 0.08, y, -0.16); g.scale.x = s; g.add(new THREE.Mesh(wg(L, w), wm), new THREE.Mesh(wg(L, w * 0.4), wc)); g.children[1].position.z = 0.01; g.rotation.set(0, s * 0.45, s * r); F.beruWings.push({ g, s, r }); }
    },
  },
  // Bellion: Tổng chỉ huy – khổng lồ, giáp tím đen dày đặc gai, đốm sáng trắng khắp giáp, biểu tượng sáng trên ngực, mũ giáp sừng cao, áo choàng tím
  bellion: {
    spec: () => base('#1c1430', '#1c1430', '#120c22', { sleeve: '#1c1430', leg: '#1c1430', shin: '#261a40', skin: '#1c1430', noHair: true, noFace: true, noEars: true, scale: 1.45 }),
    dress(k) {
      shadowKnight(k, { glow: '#c8a8ff', dark: '#1c1430', dark2: '#2e2250', cape: '#1a1030', horns: true, dots: '#f4ecff' });
      const GL = '#d8c0ff';
      const s = new THREE.Shape(); s.moveTo(-0.12, 0); s.quadraticCurveTo(-0.06, 0.06, 0, 0.02); s.quadraticCurveTo(0.06, 0.06, 0.12, 0); s.quadraticCurveTo(0.06, -0.02, 0.03, -0.05); s.lineTo(0, -0.02); s.lineTo(-0.03, -0.05); s.quadraticCurveTo(-0.06, -0.02, -0.12, 0);
      put(k.tp, M(new THREE.ShapeGeometry(s), GL, { emissive: GL, outline: false, cast: false }), 0, 0.48, 0.155); // biểu tượng sáng trên ngực
    },
  },
  // lính bóng tối (theo ảnh): kiếm sĩ · thương sĩ · khiên thịt có sừng cầm rìu
  shsoldier: { spec: () => ({ ...SHADOW_BASE(), scale: 1.08 }), dress(k) { shadowSoldier(k); } },
  shspear: { spec: () => ({ ...SHADOW_BASE(), scale: 1.16 }), dress(k) { shadowSoldier(k); } },
  shtank: { spec: () => ({ ...SHADOW_BASE(), scale: 1.42 }), dress(k) { shadowSoldier(k, true); } },
  // ---- Stand Star Platinum (theo bản thiết kế, Jotaro triệu hồi): da tím oải hương, cơ bắp cuồn cuộn, tóc tím than dài hất ngược,
  // băng đô vàng đính ngọc, khăn đỏ quấn cổ, giáp vai xanh olive viền vàng, găng đen hở ngón cổ vàng, thắt lưng vàng có mề đay, khố trắng
  starplat: {
    spec: () => base('#9a82e0', '#9a82e0', '#7a62c4', { sleeve: '#9a82e0', leg: '#9a82e0', shin: '#9a82e0', skin: '#9a82e0', scale: 1.24 }),
    dress(k) {
      const PU = '#9a82e0', PU2 = '#7258c0', GD = '#e6be48', GD2 = '#a8822e', OL = '#a8b04a', RD = '#c8382a', CR = '#f2ede2', GL = '#26222e', GM = '#3ad08a', tp = k.tp, body = k.body, hh = k.hh, br = k.br;
      // ngực nở, cơ ngực, múi bụng
      put(tp, M(G.cyl(0.265, 0.175, 0.36, 18), PU, { outline: true, ot: 1.04 }), 0, 0.44, 0).scale.z = 0.68;
      for (const s of [-1, 1]) put(tp, M(G.sph(0.105, 14, 10), PU, { outline: true, ot: 1.04 }), s * 0.088, 0.47, 0.115).scale.set(1.25, 0.8, 0.55);
      k.box(tp, 0.01, 0.16, 0.01, PU2, 0, 0.45, 0.17);
      for (let r = 0; r < 3; r++) for (const s of [-1, 1]) put(tp, M(G.sph(0.036, 8, 6), PU, { outline: true, ot: 1.08 }), s * 0.04, 0.13 + r * 0.075, 0.1).scale.set(1.1, 0.85, 0.6);
      // vạch vàng chạy dọc tay
      for (const a of [k.L, k.R]) put(a.sh, M(G.box(0.014, 0.26, 0.014), GD), 0, -0.17, 0.062);
      // khăn đỏ quấn cổ + vạt khăn trước ngực
      put(tp, M(G.tor(0.11, 0.046, 18), RD, { outline: true, ot: 1.06 }), 0, 0.66, 0, Math.PI / 2);
      k.box(tp, 0.13, 0.11, 0.03, RD, 0.03, 0.58, 0.15, -0.25, 0, 0.2, true);
      // giáp vai xanh olive viền vàng, hoa văn xoắn
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.155, 16, 10), OL, { outline: true }), s * 0.32, 0.6, 0).scale.set(1.15, 0.78, 1.12);
        put(tp, M(G.tor(0.16, 0.02, 20), GD), s * 0.32, 0.56, 0, Math.PI / 2).scale.set(1.1, 1.08, 1);
        put(tp, M(G.tor(0.06, 0.012, 14, Math.PI * 1.5), GD), s * 0.34, 0.69, 0.02, Math.PI / 2 - 0.25 * s, 0, 0);
      }
      // găng đen hở ngón, cổ găng vàng
      for (const a of [k.L, k.R]) {
        put(a.hand, M(G.sph(0.075, 12, 9), GL, { outline: true }), 0, -0.004, 0).scale.set(1, 1.05, 1.1);
        put(a.el, M(G.cyl(0.066, 0.06, 0.12, 12), GL, { outline: true }), 0, -0.22, 0);
        put(a.el, M(G.tor(0.066, 0.016, 12), GD), 0, -0.16, 0, Math.PI / 2);
      }
      // thắt lưng vàng, mề đay tròn đính ngọc lục, khố trắng trước / sau
      put(body, M(G.cyl(br * 1.13, br * 1.2, 0.12, 16), CR, { outline: true }), 0, -0.03, 0).scale.z = 0.75;
      k.belt(GD, 0.06, 0.05, 1.19);
      k.cyl(body, 0.06, 0.06, 0.02, GD, 0, 0.05, br * 0.9 + 0.02, Math.PI / 2, 0, 0); k.sph(body, 0.03, GM, 0, 0.05, br * 0.9 + 0.035, false);
      k.box(body, 0.2, 0.36, 0.025, CR, 0, -0.2, br * 0.88 + 0.02, -0.06, 0, 0, true); k.box(body, 0.2, 0.34, 0.025, CR, 0, -0.2, -br * 0.88 - 0.02, 0.06, 0, 0, true);
      k.box(body, 0.05, 0.3, 0.02, CR, 0.14, -0.15, 0.09, 0, 0.6, 0.15, true);
      // băng đô vàng đính ngọc lục
      put(hh, M(G.tor(0.276, 0.034, 28), GD, { outline: true, ot: 1.15 }), 0, 0.13, 0, Math.PI / 2).scale.x = 0.955;
      k.box(hh, 0.09, 0.07, 0.03, GD2, 0, 0.13, 0.272, 0, 0, 0, true); k.sph(hh, 0.025, GM, 0, 0.13, 0.29, false);
      // cổ chân: vòng vàng
      for (const lg of [k.LL, k.LR]) put(lg.knee, M(G.tor(0.07, 0.014, 12), GD), 0, -0.36, 0, Math.PI / 2);
    },
  },
  // ---- Viego (theo ảnh): áo giáp đen hở ngực lộ cơ bụng, vết nứt phát sáng xanh ngọc, cổ áo gai dựng sau gáy, giáp vai gai,
  // găng vuốt đen, thắt lưng ngọc xanh, quần giáp đen, áo choàng rách bay sau lưng; vương miện gai đen ngọn xanh trên mái tóc bạch kim
  viego: {
    spec: () => base('#1c1e22', '#17181c', '#141518', { sleeve: '#1c1e22', leg: '#17181c', shin: '#22252a', scale: 1.06 }),
    dress(k) {
      const BK = '#15171b', BK2 = '#262a30', GL = '#3affc8', SK = '#eadad4', SK2 = '#dec8c0', tp = k.tp, hh = k.hh, body = k.body;
      const vein = (par, w, h, x, y, z, rz = 0) => put(par, M(G.box(w, h, 0.012), GL, { emissive: GL, outline: false, cast: false }), x, y, z, 0, 0, rz);
      // ngực hở hình chữ V, cơ ngực và múi bụng
      put(tp, M(G.box(0.15, 0.44, 0.02), SK, { outline: false }), 0, 0.36, 0.124);
      for (const s of [-1, 1]) put(tp, M(G.sph(0.05, 10, 8), SK, { outline: false }), s * 0.04, 0.48, 0.128).scale.set(1.2, 0.75, 0.45);
      for (let r = 0; r < 3; r++) for (const s of [-1, 1]) put(tp, M(G.sph(0.022, 8, 6), SK2, { outline: false }), s * 0.025, 0.18 + r * 0.06, 0.131).scale.set(1, 0.8, 0.4);
      // hai vạt áo giáp đen có vết nứt xanh
      for (const s of [-1, 1]) { k.box(tp, 0.08, 0.56, 0.03, BK2, s * 0.115, 0.36, 0.11, 0, s * 0.45, s * 0.12, true); vein(tp, 0.01, 0.28, s * 0.125, 0.4, 0.134, s * 0.3); vein(tp, 0.01, 0.12, s * 0.15, 0.22, 0.12, -s * 0.5); }
      // cổ áo gai dựng sau gáy
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.45; k.cone(tp, 0.035, 0.24, BK, Math.sin(a) * 0.13, 0.75, -Math.cos(a) * 0.1 - 0.02, -0.4, 0, -Math.sin(a) * 0.6, 5); }
      // giáp vai gai, ngọn xanh
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.13, 12, 9), BK2, { outline: true }), s * 0.3, 0.6, 0).scale.set(1.15, 0.75, 1.1);
        for (let i = 0; i < 3; i++) { k.cone(tp, 0.03, 0.2 - i * 0.03, BK, s * (0.33 + i * 0.03), 0.7 - i * 0.03, -0.04 + i * 0.05, 0, 0, -s * (0.5 + i * 0.25), 5); }
        vein(tp, 0.08, 0.01, s * 0.3, 0.6, 0.12, s * 0.2);
      }
      // găng vuốt đen: cẳng tay giáp, móng vuốt
      for (const a of [k.L, k.R]) {
        put(a.el, M(G.cyl(0.072, 0.064, 0.22, 12), BK2, { outline: true }), 0, -0.18, 0); vein(a.el, 0.01, 0.12, 0, -0.18, 0.07);
        put(a.hand, M(G.sph(0.068, 10, 8), BK, { outline: true }), 0, 0, 0);
        for (let i = 0; i < 3; i++) k.cone(a.hand, 0.014, 0.08, BK, (i - 1) * 0.03, -0.07, 0.04, 0.4, 0, 0, 4);
      }
      // thắt lưng ngọc xanh, vạt giáp đùi
      k.belt(BK, 0.07, 0.05, 1.17); put(body, M(G.sph(0.03, 10, 8), GL, { emissive: GL, outline: false }), 0, 0.05, k.br * 0.88 + 0.02);
      for (const s of [-1, 1]) k.box(body, 0.13, 0.24, 0.03, BK2, s * 0.12, -0.12, 0.1, 0.08, 0, s * 0.1, true);
      for (const lg of [k.LL, k.LR]) { k.box(lg.knee, 0.12, 0.12, 0.04, BK2, 0, 0, 0.08, 0, 0, 0, true); vein(lg.knee, 0.01, 0.1, 0, -0.15, 0.08); }
      // áo choàng rách bay sau lưng (character.js cập nhật từng khung hình)
      const h = 1.05, geom = new THREE.PlaneGeometry(0.5, h, 8, 12); geom.translate(0, -h / 2, 0);
      const pos = geom.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), x = pos.getX(i); if (y < -h * 0.72) pos.setY(i, y + Math.abs(Math.sin(x * 40)) * 0.18); } // gấu rách tua
      const cape = M(geom, '#101214', { side: THREE.DoubleSide }); cape.position.set(0, 0.56, -0.16); cape.frustumCulled = false; tp.add(cape);
      k.fighter.cape = { mesh: cape, h, lift: 0, base: Float32Array.from(pos.array) };
      // vương miện gai đen nhô cao khỏi mái tóc, ngọn phát sáng xanh
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3, len = 0.3 - Math.abs(i - 3) * 0.04, x = Math.sin(a) * 0.24, zz = Math.cos(a) * 0.12 - 0.02, tilt = -Math.sin(a) * 0.55;
        put(hh, M(G.cone(0.035, len, 5), BK, { outline: true, ot: 1.12 }), x, 0.31 + len * 0.42, zz, -0.15, 0, tilt);
        put(hh, M(G.sph(0.016, 6, 5), GL, { emissive: GL, outline: false }), x - Math.sin(tilt) * len * 0.5, 0.31 + len * 0.92, zz - 0.04); }
    },
  },
  // ---- Đội trưởng Mỹ (theo ảnh – bộ giáp xanh than): ngôi sao trắng giữa ngực, sọc đỏ ngang dưới vai, bụng hai cột giáp bạc
  // kẹp giữa hai sọc đỏ dọc, đai da nâu đeo vai chạy xuống thắt lưng, thắt lưng nâu khoá bạc có túi, ống tay giáp sọc đỏ, găng da nâu sẫm,
  // đệm gối, ủng da nâu cao viền đỏ dây đai; mũ xanh than chữ A trắng, cánh trắng hai bên thái dương, quai cằm (mặt nạ quanh mắt vẽ trong FACE_PAINT)
  captain: {
    spec: () => base('#26345c', '#26345c', '#2a2420', { sleeve: '#26345c', leg: '#26345c', shin: '#6e5c44', noHair: true, scale: 1.1 }),
    dress(k) {
      const NV = '#26345c', NV2 = '#1a2442', NVL = '#34467a', RD = '#b3262e', RD2 = '#7e161c', WH = '#eef0f4', SIL = '#c4c9d2', BR = '#6a4a2c', BR2 = '#4a321e', BT = '#6e5c44', BT2 = '#4e4130';
      const tp = k.tp, hh = k.hh, body = k.body, T = mvTex();
      k.fighter.torsoMesh.material = mvMat(T.capTorso); // ngôi sao, sọc đỏ, giáp bụng vẽ trên thân
      // cơ ngực – vai giáp xanh than
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.09, 12, 9), NV, { outline: true, ot: 1.05 }), s * 0.21, 0.56, 0.01).scale.set(1.25, 0.8, 1.1);
        k.box(tp, 0.12, 0.018, 0.02, RD, s * 0.255, 0.5, 0.02, 0, 0, s * 0.25);                                  // viền đỏ dưới vai
      }
      // đai da nâu: vắt qua vai, chạy dọc hai bên ngực xuống thắt lưng (trước và sau)
      for (const s of [-1, 1]) {
        for (const z of [1, -1]) {
          k.box(tp, 0.045, 0.58, 0.016, BR, s * 0.1, 0.3, z * 0.106, z * 0.066, 0, 0, true);
          k.box(tp, 0.034, 0.022, 0.02, SIL, s * 0.1, 0.4, z * 0.117, z * 0.066, 0, 0);                                           // khoá bạc
        }
        k.box(tp, 0.05, 0.02, 0.26, BR, s * 0.1, 0.605, 0, 0, 0, 0, true);                                      // vắt qua vai
      }
      // thắt lưng da nâu bản to, khoá bạc, túi hai bên hông
      k.belt(BR, 0.075, 0.05, 1.19); k.belt(BR2, 0.012, 0.09, 1.2); k.belt(BR2, 0.012, 0.012, 1.2);
      k.box(body, 0.08, 0.06, 0.02, SIL, 0, 0.05, k.br * 0.88 + 0.01, 0, 0, 0, true); k.box(body, 0.05, 0.03, 0.022, '#8a909a', 0, 0.05, k.br * 0.88 + 0.016);
      for (const s of [-1, 1]) { k.box(body, 0.08, 0.09, 0.06, BR, s * 0.15, 0.0, 0.06, 0, s * 0.5, 0, true); k.box(body, 0.08, 0.025, 0.062, BR2, s * 0.15, 0.035, 0.06, 0, s * 0.5, 0); }
      // tay: ống tay giáp xanh than sọc đỏ, găng da nâu sẫm
      for (const a of [k.L, k.R]) {
        put(a.sh, M(G.sph(0.066, 12, 9), NV, { outline: true }), 0, -0.15, 0.01).scale.set(1, 1.4, 1);
        put(a.el, M(G.cyl(0.07, 0.062, 0.17, 14), NV2, { outline: true }), 0, -0.2, 0);
        put(a.el, M(G.tor(0.069, 0.011, 14), RD), 0, -0.13, 0, Math.PI / 2); put(a.el, M(G.tor(0.064, 0.009, 14), SIL), 0, -0.27, 0, Math.PI / 2);
        k.box(a.el, 0.022, 0.13, 0.02, RD, 0, -0.2, 0.066);
        put(a.hand, M(G.sph(0.064, 12, 9), '#3e2c20', { outline: true }), 0, 0, 0);
      }
      // chân: đệm gối, đường may đùi; ủng da nâu cao viền đỏ, dây đai khoá, đế đen
      for (const lg of [k.LL, k.LR]) {
        k.box(lg.hip, 0.012, 0.3, 0.012, NV2, 0.05, -0.22, 0.078); k.box(lg.hip, 0.012, 0.3, 0.012, NV2, -0.05, -0.22, 0.078);
        put(lg.knee, M(G.sph(0.07, 12, 9), NVL, { outline: true }), 0, 0.0, 0.05).scale.set(1.1, 1.1, 0.75);
        put(lg.knee, M(G.cyl(0.088, 0.08, 0.3, 14), BT, { outline: true }), 0, -0.27, 0);
        put(lg.knee, M(G.tor(0.088, 0.016, 14), RD), 0, -0.12, 0, Math.PI / 2);
        for (const y of [-0.2, -0.32]) { put(lg.knee, M(G.tor(0.085, 0.01, 14), BT2), 0, y, 0, Math.PI / 2); k.box(lg.knee, 0.03, 0.025, 0.02, SIL, 0.05, y, 0.068, 0, 0.6, 0); }
        k.box(lg.knee, 0.012, 0.2, 0.012, RD, 0, -0.26, 0.086);
        k.box(lg.knee, 0.14, 0.085, 0.28, BT, 0, -0.43, 0.05, 0, 0, 0, true); k.box(lg.knee, 0.145, 0.03, 0.29, '#1a1816', 0, -0.47, 0.05);
      }
      // mũ xanh than: chỏm + gáy chừa mặt, chữ A trắng trên trán, cánh trắng thái dương, nút tai bạc, quai cằm
      put(hh, M(new THREE.SphereGeometry(0.296, 26, 14, 0, Math.PI * 2, 0, 1.25), NV, { outline: true, ot: 1.03 }), 0, 0, 0);
      put(hh, M(new THREE.SphereGeometry(0.293, 26, 16, Math.PI * 0.62, Math.PI * 1.76, 0, 2.45), NV, { outline: true, ot: 1.03 }), 0, 0, 0);
      const A = new THREE.Shape(); A.moveTo(-0.05, -0.04); A.lineTo(-0.012, 0.06); A.lineTo(0.012, 0.06); A.lineTo(0.05, -0.04); A.lineTo(0.03, -0.04); A.lineTo(0.016, 0.0); A.lineTo(-0.016, 0.0); A.lineTo(-0.03, -0.04); A.closePath();
      put(hh, M(new THREE.ShapeGeometry(A), WH, { outline: false }), 0, 0.17, 0.252, -0.55);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) k.box(hh, 0.012, 0.07 - i * 0.012, 0.02, WH, s * 0.293, 0.06 + i * 0.035, -0.02 - i * 0.025, -0.6, 0, 0);
        put(hh, M(G.cyl(0.045, 0.045, 0.025, 14), SIL, { outline: true }), s * 0.292, -0.03, 0.0, 0, 0, Math.PI / 2);
      }
      put(tp, M(G.cyl(0.08, 0.09, 0.1, 14), NV2, { outline: true }), 0, 0.66, 0); // cổ áo
    },
  },
  // ---- Hulk (theo ảnh): da xanh rêu, cơ bắp khổng lồ (cầu vai, ngực, bụng sáu múi), đầu nhỏ so với thân, tóc đen ngắn rối,
  // quần đen thắt lưng đen, ống quần rách tua tả dưới gối lộ bắp chân, chân trần
  hulk: {
    spec: () => base('#6f9150', '#2a2a2e', '#6f9150', { sleeve: '#6f9150', sleeveShort: true, leg: '#2a2a2e', shin: '#6f9150', skin: '#6f9150', scale: 1.42 }),
    dress(k) {
      const SK = '#6f9150', SK2 = '#5c7d40', SK3 = '#4d6a35', PA = '#2a2a2e', PA2 = '#19191c', tp = k.tp, body = k.body, fg = k.fighter;
      fg.head.scale.setScalar(0.66); fg.head.position.y = 0.66; // đầu nhỏ, cổ ngắn so với tấm thân khổng lồ
      // thân trên: ngực nở, cầu vai dày dốc từ cổ xuống vai, vai u, lưng xô bành rộng, bụng sáu múi
      put(tp, M(G.cyl(0.28, 0.2, 0.38, 18), SK, { outline: true, ot: 1.04 }), 0, 0.38, 0).scale.z = 0.74;
      put(tp, M(G.sph(0.17, 16, 12), SK, { outline: true, ot: 1.04 }), 0, 0.6, -0.05).scale.set(1.75, 0.62, 1.0); // cầu vai
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.14, 16, 12), SK, { outline: true, ot: 1.04 }), s * 0.11, 0.45, 0.115).scale.set(1.3, 0.82, 0.6); // ngực
        put(tp, M(G.sph(0.03, 8, 6), SK3, { outline: false }), s * 0.12, 0.38, 0.19).scale.set(2.6, 0.5, 0.4);          // rãnh dưới ngực
        put(tp, M(G.sph(0.14, 16, 12), SK, { outline: true }), s * 0.31, 0.56, 0).scale.set(1.05, 0.95, 1.05);           // vai u
        put(tp, M(G.sph(0.14, 14, 10), SK, { outline: true, ot: 1.04 }), s * 0.22, 0.3, -0.03).scale.set(0.75, 1.35, 0.85); // lưng xô
        put(tp, M(G.sph(0.1, 12, 9), SK2, { outline: true, ot: 1.04 }), s * 0.12, 0.47, -0.12).scale.set(1.2, 1.0, 0.55); // bả vai
        put(tp, M(G.sph(0.06, 10, 8), SK2, { outline: false }), s * 0.15, 0.17, 0.09).scale.set(0.7, 1.6, 0.6);          // cơ liên sườn
      }
      for (let r = 0; r < 3; r++) for (const s of [-1, 1]) put(tp, M(G.sph(0.045, 10, 8), SK2, { outline: true, ot: 1.08 }), s * 0.05, 0.12 + r * 0.075, 0.118).scale.set(1.1, 0.78, 0.55);
      put(tp, M(G.cyl(0.13, 0.17, 0.12, 14), SK, { outline: true }), 0, 0.64, 0); // cổ to
      // tay: bắp tay cuồn cuộn, cơ tam đầu, cẳng tay to, nắm đấm khổng lồ
      for (const a of [k.L, k.R]) {
        put(a.sh, M(G.sph(0.115, 14, 10), SK, { outline: true }), 0, -0.15, 0.025).scale.set(1, 1.45, 1);
        put(a.sh, M(G.sph(0.09, 12, 9), SK2, { outline: true }), 0, -0.18, -0.045).scale.set(1, 1.5, 0.9);
        put(a.el, M(G.cap(0.09, 0.16), SK, { outline: true }), 0, -0.14, 0).scale.set(1.12, 1, 1);
        put(a.el, M(G.sph(0.08, 12, 9), SK2, { outline: false }), 0, -0.08, 0.02).scale.set(1.15, 1.3, 1);
        put(a.hand, M(G.sph(0.11, 14, 10), SK, { outline: true }), 0, 0, 0);
        for (let t = 0; t < 4; t++) put(a.hand, M(G.sph(0.03, 8, 6), SK2, { outline: false }), -0.054 + t * 0.036, -0.05, 0.075); // đốt ngón tay
      }
      // quần đen: hông rộng, thắt lưng đen khoá sẫm, đùi to, ống quần rách tua tả dưới gối, vài vết rách lộ da
      put(body, M(G.cyl(k.br * 1.32, k.br * 1.38, 0.22, 16), PA, { outline: true }), 0, -0.03, 0).scale.z = 0.8;
      k.belt(PA2, 0.07, 0.06, 1.36); k.box(body, 0.07, 0.05, 0.02, '#3a3a40', 0, 0.06, k.br * 1.1, 0, 0, 0, true);
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.cyl(0.13, 0.11, 0.42, 14), PA, { outline: true }), 0, -0.22, 0);
        put(lg.knee, M(G.cyl(0.11, 0.106, 0.16, 14), PA, { outline: true }), 0, -0.05, 0);
        put(lg.knee, M(G.cyl(0.1, 0.085, 0.36, 14), SK, { outline: true }), 0, -0.23, 0);                             // bắp chân trần
        for (let i = 0; i < 9; i++) { // tua rách so le
          const a = (i / 9) * Math.PI * 2 + 0.3, len = 0.07 + ((i * 37) % 5) * 0.022;
          put(lg.knee, M(G.cone(0.034, len, 4), i % 3 ? PA : PA2, { outline: true, ot: 1.1 }), Math.sin(a) * 0.1, -0.13 - len * 0.45, Math.cos(a) * 0.1, Math.PI - Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25);
        }
        for (const [y, ang] of [[-0.12, 0.4], [-0.3, -0.5], [-0.38, 0.9]]) put(lg.hip, M(G.sph(0.03, 8, 6), SK, { outline: false }), Math.sin(ang) * 0.12, y, Math.cos(ang) * 0.1).scale.set(1.4, 0.7, 0.4); // vết rách lộ da
        // bàn chân trần to, ngón chân
        put(lg.knee, M(G.box(0.16, 0.08, 0.28), SK, { outline: true }), 0, -0.44, 0.05);
        for (let t = 0; t < 4; t++) put(lg.knee, M(G.sph(0.025, 8, 6), SK2, { outline: true }), -0.05 + t * 0.033, -0.46, 0.19);
      }
    },
  },
  // ---- Người Nhện (theo ảnh – bản Ultimate): mặt nạ đỏ kín đầu vân lưới, mắt trắng to viền đen dày; ngực – vai đỏ vân lưới, nhện đen
  // giữa ngực, hai bên sườn xanh, đỏ thu nhọn chữ V xuống đũng; tay xanh, vai và găng đỏ; chân xanh, ủng đỏ tới giữa bắp chân
  spiderman: {
    spec: () => base('#c8202a', '#1d3c84', '#c8202a', { sleeve: '#1d3c84', leg: '#1d3c84', shin: '#1d3c84', noHair: true, noFace: true, noEars: true, scale: 1.04 }),
    dress(k) {
      const BL = '#1d3c84', BK = '#0e0e12', WH = '#f6f6fa', tp = k.tp, hh = k.hh, body = k.body, T = mvTex();
      const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; return o; };
      const web = mvMat(T.spTile), wm = (geo, ot = 1.06) => outlined(mesh(geo, web), ot);
      k.fighter.torsoMesh.material = mvMat(T.spTorso); k.fighter.torsoMesh.scale.set(1.1, 1, 0.7); k.fighter.head.scale.setScalar(0.73); // vân lưới, nhện, mảng đỏ – xanh vẽ trên thân
      put(tp, wm(G.cyl(0.058, 0.064, 0.13, 14)), 0, 0.64, 0); // cổ đỏ
      // đũng: mảng đỏ vân lưới thu nhọn chữ V
      const vm = mvMat(T.spV); vm.transparent = true; vm.alphaTest = 0.5;
      put(body, mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.22, 16, 1, true, -0.8, 1.6), vm), 0, -0.02, 0).scale.z = 0.71;
      // tay: vai đỏ vân lưới, bắp tay xanh, găng đỏ vân lưới
      for (const a of [k.L, k.R]) {
        put(a.sh, wm(G.sph(0.084, 14, 10)), 0, 0.012, 0).scale.set(1.08, 1, 1.05);
        put(a.sh, M(G.sph(0.07, 12, 9), BL, { outline: true }), 0, -0.15, 0.012).scale.set(1, 1.42, 1);
        put(a.el, wm(G.cyl(0.06, 0.054, 0.16, 14)), 0, -0.22, 0);
        put(a.hand, wm(G.sph(0.064, 12, 9)), 0, 0, 0);
      }
      // ủng đỏ vân lưới tới giữa bắp chân
      for (const lg of [k.LL, k.LR]) { put(lg.knee, wm(G.cyl(0.08, 0.074, 0.27, 14)), 0, -0.3, 0); put(lg.knee, wm(G.box(0.136, 0.086, 0.28), 1.04), 0, -0.44, 0.05); }
      // mặt nạ kín đầu: vân lưới toả ra từ giữa mặt; mắt trắng to viền đen dày, đuôi mắt vểnh lên
      put(hh, mesh(headGeo(k.shape, 0.279, 36, 28), mvMat(T.spHead)), 0, 0, 0).scale.set(1, 1.04, 0.98);
      const EYE = [[0, -0.004], [0.01, 0.028], [0.05, 0.046], [0.098, 0.058], [0.116, 0.032], [0.104, 0.0], [0.074, -0.032], [0.038, -0.038], [0.01, -0.024]];
      const shp = (sc) => { const cx = 0.056, cy = 0.01, s = new THREE.Shape(); EYE.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](cx + (x - cx) * sc, cy + (y - cy) * sc)); s.closePath(); return new THREE.ShapeGeometry(s); };
      for (const s of [-1, 1]) {
        const eg = new THREE.Group(); put(hh, eg, s * 0.022, 0.008, 0.279, 0, s * 0.36, 0); eg.scale.x = s;
        put(eg, M(shp(1.3), BK, { outline: false }), 0, 0, 0);
        put(eg, M(shp(1.0), WH, { outline: false }), 0, 0, 0.003);
      }
    },
  },
  // ---- boss Chủ Nhiệm AI: robot trắng bạc, đầu hộp có màn hình mặt xanh, lõi năng lượng ngực, 4 drone sau lưng
  aiboss: {
    spec: () => base('#d8dee8', '#5a6270', '#2a2e38', { sleeve: '#d8dee8', leg: '#5a6270', shin: '#d8dee8', skin: '#c8d0dc', noHair: true, noFace: true, noEars: true }),
    dress(k) {
      const WH = '#e8edf4', GR = '#5a6270', DK = '#1a1c24', CY = '#3ae8ff', tp = k.tp, hh = k.hh;
      const glow = (par, geo, x, y, z) => put(par, M(geo, CY, { emissive: CY, outline: false }), x, y, z);
      put(hh, M(G.box(0.46, 0.4, 0.46), WH, { outline: true }), 0, 0.02, 0);
      put(hh, M(G.box(0.38, 0.26, 0.02), DK, { outline: false }), 0, 0.02, 0.235);
      for (const s of [-1, 1]) glow(hh, G.box(0.08, 0.05, 0.01), s * 0.09, 0.05, 0.25);
      glow(hh, G.box(0.16, 0.025, 0.01), 0, -0.05, 0.25);
      put(hh, M(G.cyl(0.012, 0.012, 0.25, 6), GR), 0.14, 0.34, 0); glow(hh, G.sph(0.03, 8, 6), 0.14, 0.47, 0);
      glow(tp, G.sph(0.07, 14, 10), 0, 0.42, 0.15); put(tp, M(G.tor(0.085, 0.015, 16), GR), 0, 0.42, 0.15);
      k.pads(WH, 0.14); for (const s of [-1, 1]) glow(tp, G.box(0.02, 0.1, 0.1), s * 0.36, 0.58, 0);
      for (let i = 0; i < 4; i++) { const x = i % 2 ? 0.2 : -0.2, y = i < 2 ? 0.62 : 0.32; put(tp, M(G.box(0.13, 0.06, 0.13), GR, { outline: true }), x, y, -0.26); glow(tp, G.sph(0.025, 8, 6), x, y - 0.04, -0.26); }
      k.belt(GR, 0.08, 0.05, 1.15);
      for (const lg of [k.LL, k.LR]) glow(lg.knee, G.box(0.03, 0.2, 0.02), 0, -0.2, 0.08);
    },
  },
  // ---- boss Dị Chủng X: sinh vật đen bóng, đầu dài vươn ra sau, răng nhọn rỉ axit, xương sườn và gai lưng, đuôi gai, móng vuốt
  xeno: {
    spec: () => base('#23262f', '#23262f', '#17161d', { sleeve: '#23262f', leg: '#23262f', shin: '#23262f', skin: '#23262f', noHair: true, noFace: true, noEars: true }),
    dress(k) {
      const DK = '#23262f', DK2 = '#15171d', SH = '#3a3f4c', AC = '#9aff3a', TE = '#e8e8dc', tp = k.tp, hh = k.hh;
      put(hh, M(G.cap(0.2, 0.55), DK, { outline: true }), 0, 0.12, -0.28, -1.15);
      put(hh, M(G.sph(0.21, 14, 10), SH, { outline: false }), 0, 0.12, -0.3).scale.set(0.9, 0.7, 1.8);
      for (let i = 0; i < 6; i++) k.cone(hh, 0.012, 0.06, TE, -0.05 + i * 0.02, -0.12, 0.24, Math.PI);
      put(hh, M(G.box(0.12, 0.012, 0.02), AC, { emissive: AC, outline: false }), 0, -0.16, 0.24);
      for (let i = 0; i < 4; i++) put(tp, M(G.tor(0.12 - i * 0.008, 0.016, 14, Math.PI), DK2), 0, 0.5 - i * 0.07, 0.04, 0, 0, Math.PI);
      for (let i = 0; i < 5; i++) k.cone(tp, 0.04, 0.22, SH, 0, 0.62 - i * 0.12, -0.18, -1.2);
      const tail = new THREE.Group(); put(k.body, tail, 0, 0.02, -0.16, 0.9);
      for (let i = 0; i < 7; i++) put(tail, M(G.sph(0.05 - i * 0.005, 8, 6), DK, { outline: true }), 0, -i * 0.12, 0);
      k.cone(tail, 0.05, 0.2, SH, 0, -0.9, 0, Math.PI);
      for (const a of [k.L, k.R]) for (let i = 0; i < 3; i++) k.cone(a.hand, 0.015, 0.14, TE, (i - 1) * 0.03, -0.08, 0.04, Math.PI - 0.3);
    },
  },
  superman: {
    spec: () => base('#1f4fb8', '#1f4fb8', '#c8141e', { skin: '#efc2a0', shin: '#c8141e', noHair: true, noFace: true, head: 'bay', scale: 1.09 }),
    dress(k) {
      const skin = '#efc2a0', BLUE = '#1f4fb8', RED = '#c8141e', GOLD = '#ffd21a', HAIR = '#131318', tp = k.tp, hh = k.hh;
      addFace(k, supFace()); nose3d(k, skin, -0.093, 0.035, 0.029, 0.262); ears(k, skin, '#b8745c', 0.258, 1.0, 0.08);
      // tóc đen chải ngược, một lọn xoăn rủ trước trán
      const cap = (r, ps, pl, th, rx = 0) => put(hh, M(headGeo(k.shape, r, 32, 16, ps, pl, 0, th), HAIR, { outline: true, ot: 1.03 }), 0, 0, 0, rx);
      cap(0.281, Math.PI - 0.3, Math.PI + 0.6, 1.5); cap(0.287, 0, Math.PI * 2, 0.92, -0.14);
      k.sph(hh, 0.19, HAIR, 0.02, 0.2, 0.02).scale.set(1.15, 0.72, 1.16); k.sph(hh, 0.1, HAIR, 0.07, 0.25, 0.13).scale.set(1.3, 0.7, 1);
      k.tor(hh, 0.032, 0.011, HAIR, -0.015, 0.19, 0.252, 0, 0, 2.4, Math.PI * 1.5);
      // thân cơ bắp + logo
      for (const s of [-1, 1]) { k.sph(tp, 0.1, BLUE, s * 0.09, 0.46, 0.072, false).scale.set(1.15, 0.78, 0.6); k.sph(tp, 0.12, BLUE, s * k.sx, 0.56, 0); for (let i = 0; i < 3; i++) k.sph(tp, 0.036, BLUE, s * 0.038, 0.28 - i * 0.068, 0.103, false).scale.set(1, 0.8, 0.45); }
      for (const a of [k.L, k.R]) put(a.sh, M(G.sph(0.08, 12, 9), BLUE, { outline: true }), 0, -0.14, 0).scale.set(1, 1.5, 1);
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.184), new THREE.MeshBasicMaterial({ map: supLogo(), transparent: true }));
      logo.position.set(0, 0.43, 0.158); logo.rotation.x = -0.05; tp.add(logo);
      k.belt(GOLD, 0.055, 0.06, 1.13); k.box(k.body, 0.08, 0.065, 0.025, GOLD, 0, 0.06, 0.135, 0, 0, 0, true);
      put(k.body, M(G.cyl(k.br * 1.07, k.br * 0.72, 0.13, 16), RED, { outline: true }), 0, -0.06, 0).scale.z = 0.74;
      for (const lg of [k.LL, k.LR]) put(lg.knee, M(G.cyl(0.082, 0.07, 0.3, 14), RED, { outline: true }), 0, -0.27, 0);
      // áo choàng đỏ phấp phới (character.js cập nhật từng khung hình)
      for (const s of [-1, 1]) k.sph(tp, 0.05, RED, s * 0.17, 0.62, -0.07);
      const h = 1.2, geom = new THREE.PlaneGeometry(0.5, h, 8, 12); geom.translate(0, -h / 2, 0);
      const mesh = M(geom, RED, { side: THREE.DoubleSide }); mesh.position.set(0, 0.62, -0.16); mesh.frustumCulled = false; tp.add(mesh);
      k.fighter.cape = { mesh, h, lift: 0, base: Float32Array.from(geom.attributes.position.array) };
      k.fighter.glareEyes = [-1, 1].map((s) => { const e = new THREE.Mesh(G.sph(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a1a' })); e.position.set(s * 0.098, 0.01, 0.27); e.visible = false; hh.add(e); return e; });
    },
  },
  // Iron Man: giáp đỏ – vàng, mặt nạ vàng hai khe mắt sáng, lò phản ứng tròn giữa ngực, đĩa phản lực ở lòng bàn tay và gót
  phigiap: { // Iron Man Mark 85: đỏ sẫm – vàng sâm panh, mặt nạ vàng ôm theo mũ, mắt trắng, lò phản ứng tam giác
    spec: () => base('#9c1a22', '#9c1a22', '#8a161d', { skin: '#9c1a22', sleeve: '#dcae52', leg: '#dcae52', shin: '#9c1a22', noFace: true, noHair: true, noEars: true, scale: 1.08 }),
    dress(k) {
      const RED = '#9c1a22', DEEP = '#6e1016', GOLD = '#dcae52', GOLD2 = '#b88a38', DK = '#2a1a1a', SIL = '#c4c8d0', GUN = '#3c3838', tp = k.tp, hh = k.hh, T = mvTex();
      k.fighter.torsoMesh.material = mvMat(T.imTorso);
      const lit = (par, geo, x, y, z, rx = 0, ry = 0, rz = 0) => put(par, M(geo, '#f4feff', { emissive: '#c8f6ff', outline: false }), x, y, z, rx, ry, rz);
      // mũ: vỏ đỏ, mặt nạ vàng uốn cong ôm sát vỏ (đỉnh trán vuốt nhọn lên đỉnh đầu), mắt trắng, khe miệng, ốp tai
      for (const c of hh.parent.children) if (c.isMesh) c.visible = false; // giấu đầu gốc (cằm gốc trồi qua mặt nạ)
      k.sph(hh, 0.292, RED, 0, 0.012, -0.012).scale.z = 0.92;
      const fm = mvMat(T.imFace); fm.transparent = true; fm.alphaTest = 0.5; fm.emissive = new THREE.Color('#ffffff'); fm.emissiveMap = T.imFaceE;
      put(hh, new THREE.Mesh(new THREE.SphereGeometry(0.297, 48, 40, Math.PI / 2 - 1.2, 2.4, 0.25, 2.4), fm), 0, 0.012, -0.012).scale.z = 0.92; // mặt nạ vàng + mắt sáng (vẽ trên vỏ cầu)
      for (const s of [-1, 1]) { k.cyl(hh, 0.07, 0.07, 0.03, RED, s * 0.27, 0.0, -0.03, 0, 0, Math.PI / 2); k.tor(hh, 0.06, 0.009, GOLD2, s * 0.286, 0.0, -0.03, 0, Math.PI / 2); } // ốp tai
      // cổ giáp nhiều đốt
      k.cyl(tp, 0.085, 0.1, 0.12, GUN, 0, 0.64, 0); k.tor(tp, 0.094, 0.012, GOLD2, 0, 0.62, 0, Math.PI / 2); k.tor(tp, 0.088, 0.01, GOLD2, 0, 0.66, 0, Math.PI / 2);
      // lò phản ứng tam giác (đỉnh hướng xuống), khung vàng – bạc
      const tri = (r) => { const sh = new THREE.Shape(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3 + Math.PI, x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath(); return sh; };
      const triGeo = (r, d) => new THREE.ExtrudeGeometry(tri(r), { depth: d, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.01, bevelSegments: 2 });
      put(tp, M(triGeo(0.078, 0.02), SIL, { outline: false }), 0, 0.445, 0.118, -0.12);
      put(tp, M(triGeo(0.062, 0.022), DK, { outline: false }), 0, 0.445, 0.124, -0.12);
      put(tp, M(triGeo(0.048, 0.024), '#f4feff', { emissive: '#bff4ff', outline: false }), 0, 0.445, 0.128, -0.12);
      // vai giáp tròn đỏ viền vàng (gọn hơn)
      for (const s of [-1, 1]) {
        k.sph(tp, 0.11, RED, s * (k.sx + 0.01), 0.595, 0).scale.set(1.05, 0.82, 1.05);
        k.tor(tp, 0.092, 0.012, GOLD, s * (k.sx + 0.035), 0.55, 0, Math.PI / 2, s * 0.25);
      }
      k.belt(GOLD, 0.03, 0.06, 1.1); k.belt(DEEP, 0.012, 0.03, 1.11);
      // tấm hông – đáy chậu đỏ viền sẫm
      k.box(k.body, 0.1, 0.12, 0.03, RED, 0, -0.06, 0.12, 0.08, 0, 0, true);
      for (const s of [-1, 1]) k.box(k.body, 0.05, 0.11, 0.08, DEEP, s * 0.16, -0.01, 0, 0, 0, 0, true);
      // cánh phản lực gập sau lưng, quầng lõi, nắp hộp tên lửa (character.js điều khiển; dựng sẵn ở tư thế gập)
      const mech = { wings: [], flames: [], lids: [], wingT: 0, podT: 0 };
      const glowMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
      for (const s of [-1, 1]) {
        const w = new THREE.Group(); w.position.set(s * 0.1, 0.52, -0.16); tp.add(w);
        for (let i = 0; i < 3; i++) k.box(w, 0.42 - i * 0.1, 0.06, 0.018, i === 1 ? GOLD : RED, s * (0.21 - i * 0.05), -i * 0.07, -i * 0.006, 0, 0, 0, true);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.4, 10), glowMat('#ffc46a', 0.85));
        flame.rotation.x = Math.PI; flame.position.set(s * 0.19, -0.36, -0.03); flame.visible = false; w.add(flame);
        w.rotation.z = s * -1.35; w.scale.setScalar(0.65); w.visible = false;
        mech.wings.push({ g: w, s }); mech.flames.push(flame);
        const lid = new THREE.Group(); lid.position.set(s * (k.sx - 0.03), 0.705, -0.13); tp.add(lid);
        k.box(lid, 0.1, 0.02, 0.14, GOLD, 0, 0, 0.07, 0, 0, 0, true); mech.lids.push(lid);
        k.box(tp, 0.09, 0.06, 0.12, DEEP, s * (k.sx - 0.03), 0.67, -0.06, 0, 0, s * -0.1, true);
        k.cyl(tp, 0.04, 0.055, 0.2, GOLD2, s * 0.08, 0.36, -0.13);
      }
      mech.glow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), glowMat('#bff4ff', 0.75));
      mech.glow.position.set(0, 0.445, 0.17); mech.glow.visible = false; tp.add(mech.glow);
      k.fighter.mech = mech;
      // tay: bắp tay vàng (ống tay), khuỷu sẫm, cẳng tay đỏ loe sọc vàng, găng đỏ khớp bạc, đĩa phản lực trắng
      for (const a of [k.L, k.R]) {
        put(a.sh, M(G.sph(0.064, 12, 9), GOLD, { outline: true }), 0, -0.15, 0.0).scale.set(1, 1.5, 1);
        k.box(a.sh, 0.02, 0.16, 0.012, GOLD2, 0, -0.16, 0.064);
        put(a.el, M(G.sph(0.058, 14, 10), GUN, { outline: true }), 0, 0, 0);
        put(a.el, M(G.cyl(0.06, 0.078, 0.22, 14), RED, { outline: true }), 0, -0.165, 0);
        put(a.el, M(G.box(0.026, 0.17, 0.012), GOLD, { outline: false }), 0, -0.165, 0.072, -0.085);
        put(a.el, M(G.tor(0.074, 0.01, 14), GOLD2), 0, -0.27, 0, Math.PI / 2);
        k.sph(a.hand, 0.068, RED, 0, 0, 0);
        for (let i = 0; i < 4; i++) k.box(a.hand, 0.022, 0.016, 0.02, SIL, -0.033 + i * 0.022, -0.04, 0.05);
        k.cyl(a.hand, 0.036, 0.036, 0.012, SIL, 0, -0.012, 0.062, Math.PI / 2); lit(a.hand, G.sph(0.026, 12, 9), 0, -0.012, 0.066);
      }
      // chân: đùi vàng có ốp đỏ hai bên, gối đỏ, ống chân – ủng đỏ loe sọc vàng, đĩa phản lực ở đế
      for (const lg of [k.LL, k.LR]) {
        for (const s of [-1, 1]) k.box(lg.hip, 0.03, 0.26, 0.11, RED, s * 0.07, -0.2, 0.0, 0, 0, 0, true);
        k.box(lg.hip, 0.014, 0.24, 0.012, GOLD2, 0, -0.2, 0.08);
        put(lg.knee, M(G.sph(0.068, 12, 9), RED, { outline: true }), 0, 0, 0.03).scale.set(1, 1.1, 0.8);
        put(lg.knee, M(G.cyl(0.074, 0.104, 0.27, 14), RED, { outline: true }), 0, -0.26, 0);
        k.box(lg.knee, 0.024, 0.2, 0.012, GOLD, 0, -0.25, 0.094, -0.115);
        k.box(lg.knee, 0.15, 0.04, 0.2, DEEP, 0, -0.43, 0.04, 0, 0, 0, true);
        lit(lg.knee, G.cyl(0.044, 0.044, 0.016, 16), 0, -0.47, -0.02);
      }
    },
  },
  // Anh Độ Mixi và 5 anh em: đều mặc áo MixiGaming, mỗi người một vẻ
  domixi: {
    ...mixiMate('do', DO_SKIN),
    dress(k) {
      mixiShirt(k); mateHead(k, DO_SKIN, 'do');
      for (let i = -8; i <= 8; i++) { const u = i / 8; k.sph(k.tp, 0.012, '#e4e8f0', u * 0.095, 0.5 + u * u * 0.11, 0.152 - u * u * 0.02, false); } // dây chuyền bạc
      k.tor(k.tp, 0.022, 0.006, '#e4e8f0', 0, 0.48, 0.155);
    },
  },
  mixiranbo: mixiMate('ranbo', '#efc4a4'),
  mixinhim: mixiMate('nhim', '#f6d6c0'),
  mixiben: mixiMate('ben', '#efc2a2'),
  mixikhoi: mixiMate('khoi', '#f2c9a8'),
  mixikho: mixiMate('kho', '#e2ac88'),
  // Sylas: tóc dài rối nâu sẫm, cởi trần cơ bắp đầy sẹo, quần rách, hai gông tay khổng lồ kèm xích
  sylas: {
    spec: () => base('#e0ac8c', '#4a3628', '#33261c', { skin: '#e0ac8c', sleeve: '#e0ac8c', sleeveShort: true, leg: '#4a3628', shin: '#3a2a20', scale: 1.08 }),
    dress(k) {
      const skin = '#e0ac8c', tp = k.tp, IRON = '#6a7280', GL = '#6ad8ff';
      for (const s of [-1, 1]) { k.sph(tp, 0.1, skin, s * 0.092, 0.44, 0.082, false).scale.set(1.15, 0.72, 0.55); for (let i = 0; i < 3; i++) k.sph(tp, 0.037, skin, s * 0.04, 0.29 - i * 0.075, 0.108, false).scale.set(1, 0.8, 0.45); k.sph(tp, 0.12, skin, s * k.sx, 0.56, 0, false); }
      for (const [x, y, r] of [[-0.09, 0.5, 0.7], [0.07, 0.36, -0.5], [-0.05, 0.22, 0.3]]) k.box(tp, 0.012, 0.13, 0.01, '#a85a52', x, y, 0.142, 0, 0, r); // sẹo
      k.box(tp, 0.05, 0.62, 0.02, '#3a2418', 0.02, 0.36, 0.146, 0, 0, 0.62, true); // dây da chéo
      for (const a of [k.L, k.R]) { // gông tay to bản
        put(a.el, M(G.cyl(0.098, 0.115, 0.22, 16), IRON, { outline: true }), 0, -0.19, 0);
        for (const y of [-0.09, -0.29]) put(a.el, M(G.tor(0.108, 0.02, 18), '#3a4050'), 0, y, 0, Math.PI / 2);
        for (const z of [0.108, -0.108]) put(a.el, M(G.box(0.022, 0.12, 0.012), GL, { emissive: GL, outline: false }), 0, -0.19, z);
      }
      // hai dây xích dài thòng lòng từ gông xuống đất, đầu xích có khoá đá
      k.fighter.chains = [k.R, k.L].map((arm) => {
        const links = [];
        for (let i = 0; i < 28; i++) { const l = M(G.tor(0.058, 0.019, 12), i % 2 ? '#a4a4a4' : '#737373', { outline: true, ot: 1.12 }); k.fighter.group.add(l); links.push(l); }
        const end = M(G.box(0.12, 0.12, 0.12), '#666666', { outline: true });
        k.fighter.group.add(end); links.push(end);
        return { arm, links };
      });
      k.belt('#2a1a10', 0.08, 0.05, 1.15); k.box(k.body, 0.09, 0.07, 0.02, IRON, 0, 0.05, 0.14, 0, 0, 0, true);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box(k.body, 0.09, 0.2 + (i % 3) * 0.06, 0.02, '#3a2a20', Math.sin(a) * 0.17, -0.1, Math.cos(a) * 0.13, Math.cos(a) * 0.12, a, 0, true); } // vạt rách
    },
  },
  // Yasuo (Liên Minh Huyền Thoại): ngực trần cơ bắp, khăn vải xanh nhạt quấn chéo ngực và đuôi vải dài sau lưng, giáp vai đen bên trái, quần tối thắt đai trắng kem có dải buông
  yasuo: {
    spec: () => base('#d9a47a', '#2c2a34', '#1c1a20', { skin: '#d9a47a', sleeve: '#d9a47a', sleeveShort: true, leg: '#2c2a34', shin: '#2c2a34', scale: 1.06 }),
    dress(k) {
      const skin = '#d9a47a', BLUE = '#8fc8e8', BL2 = '#c4e6f8', IRON = '#3a3e4a', CREAM = '#e8e0d0', tp = k.tp;
      for (const s of [-1, 1]) { k.sph(tp, 0.1, skin, s * 0.092, 0.44, 0.082, false).scale.set(1.15, 0.72, 0.55); for (let i = 0; i < 3; i++) k.sph(tp, 0.037, skin, s * 0.04, 0.29 - i * 0.075, 0.108, false).scale.set(1, 0.8, 0.45); }
      k.box(tp, 0.11, 0.74, 0.024, BLUE, 0.02, 0.38, 0.146, 0, 0, 0.6, true); // khăn xanh quấn chéo ngực
      k.box(tp, 0.11, 0.7, 0.024, BLUE, -0.02, 0.38, -0.142, 0, 0, -0.6, true);
      k.tor(tp, 0.11, 0.032, BL2, 0, 0.62, 0, Math.PI / 2, 0, 0); // khăn quanh cổ
      put(tp, M(G.sph(0.06, 10, 8), BL2, { outline: true }), 0.13, 0.62, 0.03).scale.set(1.2, 0.8, 1);
      // giáp vai đen bên trái (tay không cầm kiếm)
      const sh = k.L.sh;
      put(sh, M(G.sph(0.135, 14, 10), IRON, { outline: true }), 0, 0.0, 0).scale.set(1.15, 0.78, 1.15);
      put(sh, M(G.tor(0.12, 0.018, 18), '#c8a85a'), 0, -0.03, 0, Math.PI / 2);
      for (const [x, z] of [[0, 0.08], [0, -0.08], [-0.07, 0]]) put(sh, M(G.cone(0.03, 0.11, 5), IRON, { outline: true }), x, 0.1, z);
      // đai lưng + dải vải buông
      k.belt('#1c1a20', 0.06, 0.06, 1.14); k.belt(CREAM, 0.07, 0.0, 1.12);
      k.box(k.body, 0.06, 0.32, 0.02, CREAM, -0.09, -0.17, 0.15, -0.05, 0, 0.06, true); k.box(k.body, 0.05, 0.26, 0.02, BLUE, 0.04, -0.15, 0.15, -0.05, 0, -0.08, true);
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.cyl(0.098, 0.084, 0.2, 12), CREAM, { outline: true }), 0, -0.3, 0); put(lg.hip, M(G.cyl(0.112, 0.112, 0.07, 12), '#3a3844', { outline: true }), 0, -0.34, 0); }
      k.wrist(CREAM, -0.2, 0.11);
      // đuôi khăn xanh dài phấp phới sau lưng
      const h = 1.15, geom = new THREE.PlaneGeometry(0.26, h, 6, 12); geom.translate(0, -h / 2, 0);
      const mesh = M(geom, BLUE, { side: THREE.DoubleSide }); mesh.position.set(-0.12, 0.62, -0.16); mesh.frustumCulled = false; tp.add(mesh);
      k.fighter.cape = { mesh, h, lift: 0, base: Float32Array.from(geom.attributes.position.array) };
      // tay trái nắm vỏ kiếm ngay miệng vỏ, giữ sát hông, thân vỏ chĩa chéo ra sau
      k.fighter.holdL = [-0.35, 0.08, -0.7];
      const sc = new THREE.Group(); put(k.L.hand, sc, 0.05, -0.01, 0.01);
      sc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.65, -0.75).normalize());
      k.box(sc, 0.05, 0.84, 0.07, '#1e1a24', 0, 0.24, 0, 0, 0, 0, true);                 // thân vỏ sơn đen
      for (const y of [0.12, 0.4]) k.box(sc, 0.056, 0.03, 0.076, '#8fc8e8', 0, y, 0);      // đai xanh
      k.box(sc, 0.058, 0.07, 0.08, '#c8a85a', 0, -0.17, 0, 0, 0, 0, true);                // miệng vỏ đồng
      k.box(sc, 0.056, 0.05, 0.078, '#c8a85a', 0, 0.66, 0, 0, 0, 0, true);                // chuôi vỏ
      k.box(sc, 0.012, 0.3, 0.012, CREAM, 0.03, -0.02, 0.03, 0.2, 0, 0.15);              // dây buộc buông
    },
  },
  // Yone (theo ảnh mẫu): mặt nạ quỷ đỏ có sừng che mặt, da xám nhạt, cởi trần quấn băng ngực và hai tay, hai lọn tóc đen dài rủ trước ngực,
  // váy hakama dài xanh đen viền đỏ, đai đỏ buông dải; tay phải kiếm thép bạc, tay trái quỷ kiếm đỏ
  yone: {
    spec: () => base('#d6cec8', '#16232a', '#121418', { skin: '#d6cec8', sleeve: '#d6cec8', sleeveShort: true, leg: '#16232a', shin: '#16232a', scale: 1.1 }),
    dress(k) {
      const skin = '#d6cec8', RED = '#b8101e', DRED = '#6a0a14', TEAL = '#16232a', WRAP = '#e6e0d6', HAIR = '#121016', tp = k.tp, hh = k.hh;
      // cơ ngực, cơ bụng
      for (const s of [-1, 1]) { k.sph(tp, 0.1, skin, s * 0.09, 0.44, 0.08, false).scale.set(1.15, 0.72, 0.55); for (let i = 0; i < 3; i++) k.sph(tp, 0.036, skin, s * 0.04, 0.29 - i * 0.075, 0.104, false).scale.set(1, 0.8, 0.45); }
      // băng quấn quanh ngực và chéo vai
      for (const [y, r] of [[0.52, 0.205], [0.36, 0.19]]) put(tp, M(G.tor(r, 0.016, 24), WRAP), 0, y, 0, Math.PI / 2).scale.y = 0.66;
      k.box(tp, 0.07, 0.62, 0.02, WRAP, 0.03, 0.42, 0.138, 0, 0, 0.62, true); k.box(tp, 0.07, 0.6, 0.02, WRAP, -0.03, 0.42, -0.138, 0, 0, -0.62, true);
      // băng quấn kín hai cánh tay
      for (const a of [k.L, k.R]) { for (let i = 0; i < 4; i++) put(a.sh, M(G.tor(0.074, 0.014, 14), WRAP), 0, -0.08 - i * 0.065, 0, Math.PI / 2 + (i % 2 ? 0.25 : -0.25)); for (let i = 0; i < 4; i++) put(a.el, M(G.tor(0.066, 0.013, 14), WRAP), 0, -0.05 - i * 0.06, 0, Math.PI / 2 + (i % 2 ? 0.25 : -0.25)); }
      for (const s of [-1, 1]) k.sph(tp, 0.09, WRAP, s * 0.25, 0.58, 0, true).scale.set(1, 0.7, 1); // băng phủ vai
      // mặt nạ quỷ đỏ che nửa trên khuôn mặt, sừng vút lên, mào giữa trán, khe mắt đen
      put(hh, M(new THREE.SphereGeometry(0.292, 22, 12, Math.PI / 2 - 1.0, 2.0, 0.3, 1.42), RED, { outline: true, ot: 1.03, side: THREE.DoubleSide }), 0, 0, 0);
      for (const s of [-1, 1]) {
        k.box(hh, 0.085, 0.022, 0.03, '#0a0608', s * 0.09, 0.02, 0.292, 0, s * 0.25, s * 0.28);          // khe mắt nghiêng
        const hn = k.cone(hh, 0.04, 0.34, RED, s * 0.12, 0.3, 0.12, -0.45, 0, -s * 0.28, 6);            // sừng lớn
        k.cone(hh, 0.02, 0.16, DRED, s * 0.2, 0.18, 0.18, -0.2, 0, -s * 0.9, 5);                         // gai bên
        hn.scale.z = 0.7;
      }
      k.cone(hh, 0.03, 0.22, DRED, 0, 0.27, 0.2, -0.3, 0, 0, 5);                                           // mào giữa
      k.box(hh, 0.02, 0.1, 0.02, '#0a0608', 0, 0.16, 0.27, -0.5);
      // hai lọn tóc đen dài rủ trước ngực xuống tới bụng
      for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const u = i / 11; k.sph(tp, 0.04 - u * 0.012, HAIR, s * (0.15 - u * 0.03), 0.82 - u * 0.78, 0.13 + Math.sin(u * Math.PI) * 0.06, false); }
      // váy hakama dài xanh đen, viền đỏ, hoa văn đỏ
      const prof = [[0.19, 0.06], [0.24, -0.2], [0.3, -0.5], [0.36, -0.8], [0.4, -0.98]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
      put(k.body, M(new THREE.LatheGeometry(prof, 22), TEAL, { outline: true, ot: 1.02, side: THREE.DoubleSide }), 0, 0, 0).scale.z = 0.82;
      put(k.body, M(G.tor(0.4, 0.014, 26), RED), 0, -0.96, 0, Math.PI / 2).scale.y = 0.82;     // viền gấu váy
      put(k.body, M(G.tor(0.33, 0.01, 26), RED), 0, -0.7, 0, Math.PI / 2).scale.y = 0.82;      // đường hoa văn
      for (const s of [-1, 1]) k.box(k.body, 0.03, 0.8, 0.01, RED, s * 0.12, -0.55, 0.27 + 0.02, -0.12, 0, 0);     // sọc đỏ dọc
      // đai đỏ + dải buông
      k.belt(RED, 0.1, 0.05, 1.28); k.belt('#1a1014', 0.03, 0.11, 1.3);
      k.box(k.body, 0.08, 0.5, 0.02, RED, 0.08, -0.24, 0.215, -0.1, 0, -0.06, true); k.box(k.body, 0.06, 0.42, 0.02, DRED, -0.05, -0.2, 0.215, -0.1, 0, 0.08, true);
      // tay trái: quỷ kiếm đỏ cầm chúc xuống phía trước
      const sw = new THREE.Group(); put(k.L.hand, sw, 0, -0.02, 0.02, -0.6);
      k.cyl(sw, 0.026, 0.026, 0.22, '#1a1014', 0, 0.06, 0); k.box(sw, 0.11, 0.02, 0.09, '#2a1018', 0, -0.06, 0);
      put(sw, M(G.box(0.032, 1.05, 0.012), '#c8101e', { outline: true }), 0, -0.6, 0);
      put(sw, new THREE.Mesh(G.box(0.07, 1.1, 0.05), new THREE.MeshBasicMaterial({ color: '#ff2a3a', transparent: true, opacity: 0.28, depthWrite: false })), 0, -0.6, 0);
    },
  },
  // Ekko (theo ảnh mẫu): da nâu, áo không tay màu kem nối thân dưới xanh rêu, khăn đỏ quấn cổ, dây da nâu chéo ngực và quanh hông,
  // quần ống rộng xanh rêu vá ô màu be, bốt mũi kim loại quấn dây đỏ, găng kim loại hở ngón tay phải, bao tay da tay trái, ba lô Z-Drive phát sáng xanh ngọc
  ekko: {
    spec: () => base('#d8cfa8', '#3a4a26', '#5a5e66', { skin: '#6b4228', sleeve: '#6b4228', sleeveShort: true, leg: '#3a4a26', shin: '#3a4a26' }),
    dress(k) {
      const OL = '#4a5a30', OL2 = '#33421f', TAN = '#a89a6a', RED = '#b8241e', DRED = '#7a1410', BR = '#6a3a1e', BR2 = '#4a2814', MET = '#6a6e78', MET2 = '#3e424a', TEAL = '#3ee8c8', tp = k.tp;
      // thân dưới áo xanh rêu (ngực màu kem), viền kim loại ở gấu áo
      k.box(tp, 0.37, 0.24, 0.03, OL, 0, 0.17, 0.132, 0, 0, 0, true); k.box(tp, 0.37, 0.24, 0.03, OL, 0, 0.17, -0.132, 0, 0, 0, true);
      k.box(tp, 0.38, 0.016, 0.035, MET, 0, 0.05, 0.134);
      // khăn đỏ quấn cổ, vạt khăn rủ trước ngực
      put(tp, M(G.tor(0.15, 0.055, 16), RED, { outline: true }), 0, 0.66, 0, Math.PI / 2);
      k.box(tp, 0.2, 0.16, 0.04, RED, -0.05, 0.56, 0.15, 0.35, 0, 0.35, true);
      k.box(tp, 0.12, 0.12, 0.035, DRED, 0.06, 0.58, 0.15, 0.3, 0, -0.3, true);
      // dây da chéo ngực + khoá kim loại
      k.box(tp, 0.05, 0.66, 0.02, BR, 0.02, 0.38, 0.148, 0, 0, 0.62, true); k.box(tp, 0.05, 0.66, 0.02, BR, 0.02, 0.38, -0.148, 0, 0, -0.62, true);
      k.box(tp, 0.06, 0.07, 0.025, MET, -0.04, 0.44, 0.16, 0, 0, 0.62);
      // hai dây thắt lưng da: một ngang, một chéo xuống hông, đinh tán kim loại
      k.belt(BR, 0.055, 0.06, 1.22); k.box(k.body, 0.42, 0.05, 0.02, BR2, 0.03, -0.04, 0.2, 0, 0, -0.25, true);
      for (const x of [-0.12, 0, 0.12]) k.sph(k.body, 0.012, MET, x, 0.06, 0.205, false);
      // ba lô Z-Drive sau lưng: hộp kim loại, lõi xanh ngọc phát sáng, hai đĩa tròn hai bên, ống xả trên vai
      k.box(tp, 0.3, 0.32, 0.12, MET2, 0, 0.36, -0.2, 0, 0, 0, true);
      put(tp, new THREE.Mesh(G.cyl(0.07, 0.07, 0.13, 14), new THREE.MeshBasicMaterial({ color: TEAL })), 0, 0.36, -0.27, Math.PI / 2);
      for (const s of [-1, 1]) { k.cyl(tp, 0.1, 0.1, 0.05, MET, s * 0.19, 0.3, -0.2, 0, 0, Math.PI / 2); k.cyl(tp, 0.05, 0.05, 0.055, TEAL, s * 0.19, 0.3, -0.2, 0, 0, Math.PI / 2, false); }
      k.cyl(tp, 0.03, 0.03, 0.2, MET, 0.08, 0.6, -0.2, 0.3, 0, 0);
      // tay phải: găng kim loại hở ngón; tay trái: bao tay da nâu + vòng kim loại; băng quấn bắp tay
      put(k.R.el, M(G.cyl(0.07, 0.066, 0.16, 12), MET, { outline: true }), 0, -0.2, 0); k.box(k.R.hand, 0.09, 0.05, 0.08, MET2, 0, 0, 0, 0, 0, 0, true);
      put(k.L.el, M(G.cyl(0.07, 0.066, 0.2, 12), BR, { outline: true }), 0, -0.17, 0); put(k.L.el, M(G.tor(0.072, 0.012, 14), MET), 0, -0.08, 0, Math.PI / 2);
      for (const a of [k.L, k.R]) put(a.sh, M(G.tor(0.074, 0.016, 14), '#d8d0c0'), 0, -0.16, 0, Math.PI / 2);
      for (const lg of [k.LL, k.LR]) {
        // quần: mảng vá màu be, dây buộc ống
        k.box(lg.hip, 0.07, 0.09, 0.02, TAN, 0.03, -0.26, 0.12); k.box(lg.knee, 0.06, 0.07, 0.02, TAN, -0.02, -0.12, 0.1);
        put(lg.knee, M(G.tor(0.09, 0.014, 12), OL2), 0, -0.28, 0, Math.PI / 2);
        // bốt: cổ bốt kim loại quấn dây đỏ, mũi kim loại tròn, đế đỏ
        put(lg.knee, M(G.cyl(0.085, 0.08, 0.14, 12), MET2, { outline: true }), 0, -0.36, 0);
        for (let i = 0; i < 2; i++) put(lg.knee, M(G.tor(0.088, 0.016, 12), RED), 0, -0.33 - i * 0.05, 0, Math.PI / 2 + (i ? 0.25 : -0.25));
        k.sph(lg.knee, 0.07, MET, 0, -0.45, 0.13).scale.set(1.1, 0.7, 1);
        k.box(lg.knee, 0.14, 0.02, 0.27, RED, 0, -0.485, 0.05);
      }
    },
  },
  // Dương Tiễn (theo ảnh): giáp vảy bạc kín ngực – vai – tay, áo choàng đen dài tung bay, đai vàng khoá mặt thú, giáp váy trắng kem rủ tua,
  // hai kiếm bên hông, giáp chân xám vảy, giày đen; mũ vàng nhỏ trên búi tóc, Thiên Nhãn đỏ giữa trán
  yangjian: {
    spec: () => base('#8d95a2', '#5a606c', '#1c1c24', { sleeve: '#8d95a2', leg: '#5a606c', shin: '#3c404c', scale: 1.08 }),
    dress(k) {
      const SIL = '#b4bccb', SIL2 = '#8d95a2', DK = '#1c1c22', CREAM = '#e8e2d0', GLD = '#d8b040', tp = k.tp, hh = k.hh;
      // giáp ngực vảy: tấm chính + các hàng vảy
      k.box(tp, 0.4, 0.55, 0.08, SIL2, 0, 0.42, 0.15, -0.04, 0, 0, true);
      for (let i = 0; i < 5; i++) k.box(tp, 0.38 - i * 0.015, 0.045, 0.025, SIL, 0, 0.62 - i * 0.1, 0.2, -0.04, 0, 0, true);
      put(tp, M(G.cyl(0.115, 0.125, 0.1, 16, true), SIL, { outline: true, side: THREE.DoubleSide }), 0, 0.7, 0);
      // giáp vai nhiều tầng + giáp tay
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) k.sph(tp, 0.15 - i * 0.025, i % 2 ? SIL2 : SIL, s * (0.27 + i * 0.01), 0.62 - i * 0.06, 0, true).scale.set(1.15, 0.6, 1.1);
        k.cone(tp, 0.04, 0.2, SIL, s * 0.3, 0.76, 0, 0, 0, s * -0.3, 5);
      }
      for (const a of [k.L, k.R]) { put(a.sh, M(G.cyl(0.085, 0.078, 0.2, 14), SIL2, { outline: true }), 0, -0.14, 0); put(a.el, M(G.cyl(0.082, 0.07, 0.22, 14), SIL, { outline: true }), 0, -0.13, 0); put(a.el, M(G.tor(0.082, 0.012, 14), GLD), 0, -0.03, 0, Math.PI / 2); }
      // áo choàng đen dài tung bay sau lưng, cài ghim vàng trước ngực
      k.cape(DK, 0.82, 1.7, -0.25); k.box(tp, 0.66, 1.5, 0.015, '#2a2a34', 0, -0.2, -0.215, 0.1, 0, 0, false);
      k.sph(tp, 0.04, GLD, -0.26, 0.58, 0.12, true); k.sph(tp, 0.04, GLD, 0.26, 0.58, 0.12, true);
      // đai vàng khoá mặt thú, giáp váy trắng kem rủ tua, hai kiếm bên hông
      k.belt(DK, 0.09, 0.04, 1.16); k.box(k.body, 0.2, 0.17, 0.05, GLD, 0, 0.04, 0.22, 0, 0, 0, true);
      for (const s of [-1, 1]) { k.cone(k.body, 0.035, 0.1, GLD, s * 0.07, 0.1, 0.245, 0, 0, s * 0.4, 4); k.sph(k.body, 0.025, '#c8202e', s * 0.05, 0.04, 0.25, false); }
      for (let i = 0; i < 7; i++) { const x = -0.27 + i * 0.09; k.box(k.body, 0.07, 0.38 + (i % 3) * 0.1, 0.018, i % 2 ? CREAM : '#d8d2bc', x, -0.28 - (i % 3) * 0.05, 0.19, -0.05, 0, (i - 3) * 0.04, false); }
      for (const s of [-1, 1]) { k.box(k.body, 0.04, 0.55, 0.05, '#2a2a30', s * 0.27, -0.1, -0.05, 0.9, 0, s * 0.15, true); k.box(k.body, 0.05, 0.08, 0.06, GLD, s * 0.27, 0.13, 0.05, 0.9, 0, s * 0.15, false); }
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.cyl(0.1, 0.09, 0.3, 14), '#6a707c', { outline: true }), 0, -0.2, 0);
        for (let i = 0; i < 3; i++) k.box(lg.hip, 0.17, 0.03, 0.03, SIL2, 0, -0.1 - i * 0.07, 0.09, 0, 0, 0, false);
        k.sph(lg.knee, 0.085, SIL, 0, 0.0, 0.1, true).scale.set(1, 0.9, 0.8);
        put(lg.knee, M(G.cyl(0.085, 0.075, 0.28, 14), '#4a505c', { outline: true }), 0, -0.24, 0);
        k.box(lg.knee, 0.15, 0.09, 0.3, '#1c1c24', 0, -0.45, 0.05, 0, 0, 0, true); k.box(lg.knee, 0.15, 0.02, 0.3, '#0e0e14', 0, -0.495, 0.05);
      }
      // mũ vàng nhỏ trên búi tóc + Thiên Nhãn giữa trán
      put(hh, M(G.cyl(0.07, 0.085, 0.07, 10), GLD, { outline: true }), 0, 0.33, 0);
      for (let i = 0; i < 3; i++) k.cone(hh, 0.02, 0.1, GLD, (i - 1) * 0.05, 0.4, 0, 0, 0, (i - 1) * -0.3, 4);
      put(hh, M(G.tor(0.24, 0.012, 24), GLD), 0, 0.15, 0, Math.PI / 2, 0.08, 0).scale.x = 0.97;
      const eye = put(hh, new THREE.Mesh(G.sph(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: '#d02a3a' })), 0, 0.17, 0.288); eye.scale.set(0.55, 1.5, 0.35);
      put(hh, M(G.tor(0.03, 0.006, 10), GLD), 0, 0.17, 0.285).scale.set(0.7, 1.7, 1);
      k.fighter.yjEye = eye;
    },
  },
  // Hades (theo ảnh): áo vest xanh tím cài ba đai đen khuy vàng, cổ đứng trắng, vòng cổ đen, áo khoác trắng lót vàng với vai thêu vàng,
  // áo choàng xanh dài xương sườn, cổ tay đen ren rách, quần trắng thùng thình, giày đen
  hades: {
    spec: () => base('#3a3f9a', '#dfe6f4', '#1a1a24', { sleeve: '#eef2fa', leg: '#dfe6f4', shin: '#dfe6f4', scale: 1.06 }),
    dress(k) {
      const WH = '#eef2fa', WH2 = '#c8d2e6', BLU = '#3a3f9a', PUR = '#5a3ab8', DBL = '#243074', GLD = '#d8b848', BK = '#14141c', tp = k.tp;
      // cổ đứng trắng + vòng cổ đen
      put(tp, M(G.cyl(0.115, 0.125, 0.1, 16, true), WH, { outline: true, side: THREE.DoubleSide }), 0, 0.7, 0.0);
      put(tp, M(G.tor(0.1, 0.012, 14), BK), 0, 0.68, 0.01, Math.PI / 2);
      // ngực áo: nẹp trắng hai bên, ba đai đen khuy vàng, khoảng hở chữ V lộ ngực
      for (const s of [-1, 1]) {
        k.box(tp, 0.14, 0.62, 0.05, WH, s * 0.16, 0.36, 0.14, 0, 0, s * 0.08, true);
        k.box(tp, 0.1, 0.5, 0.012, GLD, s * 0.13, 0.4, 0.17, 0, 0, s * 0.1, false); // thêu vàng
        k.sph(tp, 0.04, GLD, s * 0.17, 0.5, 0.185, false).scale.set(1, 1.1, 0.5);
      }
      for (const y of [0.4, 0.22, 0.05]) { k.box(tp, 0.26, 0.04, 0.03, BK, 0, y, 0.15, 0, 0, 0, false); k.sph(tp, 0.022, GLD, 0, y, 0.17, false); }
      // áo choàng xanh dài + lót tím, cổ áo choàng dựng
      k.cape('#33489e', 0.74, 1.5, -0.12); k.box(tp, 0.66, 1.4, 0.015, PUR, 0, -0.12, -0.2, 0.12, 0, 0, false);
      for (const s of [-1, 1]) { k.box(tp, 0.1, 0.9, 0.04, '#33489e', s * 0.28, 0.1, 0.02, 0, 0, s * 0.1, true); k.box(tp, 0.12, 0.2, 0.05, WH, s * 0.27, 0.62, 0.0, 0, 0, s * 0.4, true); }
      // cổ tay đen ren rách, găng đen móng đen
      for (const a of [k.L, k.R]) { put(a.el, M(G.cyl(0.085, 0.07, 0.16, 12), BK, { outline: true }), 0, -0.2, 0); put(a.el, M(G.tor(0.08, 0.014, 12), WH2), 0, -0.1, 0, Math.PI / 2); }
      k.belt(BK, 0.08, 0.05, 1.15); k.sph(k.body, 0.04, GLD, 0, 0.05, 0.2, false);
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.sph(0.125, 12, 9), '#dfe6f4', { outline: true }), 0, -0.18, 0.01).scale.set(1, 1.5, 1.1);
        put(lg.knee, M(G.sph(0.115, 12, 9), '#dfe6f4', { outline: true }), 0, -0.2, 0.01).scale.set(1, 1.5, 1.1);
        k.box(lg.knee, 0.15, 0.09, 0.3, '#22222e', 0, -0.45, 0.05, 0, 0, 0, true);
        k.box(lg.knee, 0.15, 0.02, 0.3, DBL, 0, -0.495, 0.05);
      }
    },
  },
  // Tần Thủy Hoàng – dạng thường (ảnh 1): bịt mắt vải trắng, mảng hoạ tiết vảy đỏ phủ mắt trái chảy xuống má, đuôi vải bay bên trái;
  // áo đen bó cổ đứng hở vai (không áo choàng), găng đen,
  // đai mây vàng trước bụng, khố đỏ hoạ tiết vảy, quần trắng, giáp gối vàng nhọn có cánh vải trắng, ủng nâu buộc dây viền vàng.
  // Tháo bịt mắt (Z – ảnh 2): mắt vàng hổ phách rực sáng, tay trái cầm dải bịt mắt, khăn lụa đỏ – hồng choàng vai buông chấm đất,
  // vuốt rồng vàng ôm hai vai, áo đen tay dài, xà cạp trắng hoa văn đỏ, giày xanh. Đổi dạng: fighter.qinAwake(true / false)
  qinshi: {
    spec: () => base('#1a1820', '#ecebf2', '#1e1a20', { sleeve: '#e6bc96', sleeveShort: true, leg: '#ecebf2', shin: '#ecebf2', scale: 1.12 }),
    dress(k) {
      const SKIN = '#e6bc96', BK = '#1a1820', BK2 = '#2b2733', GLD = '#d9b452', GLD2 = '#9c7a2a', RED = '#b02a3a', WH = '#f2f0f4', BRN = '#3a2a24';
      const tp = k.tp, hh = k.hh, body = k.body, fg = k.fighter, T = qinTex();
      const N = [], A = [], n = (m) => (N.push(m), m), a = (m) => (A.push(m), m);
      const tm = (map, side = THREE.FrontSide) => { const m = toon('#ffffff').clone(); m.map = map; m.side = side; return m; };
      const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m; };
      const aim = (m, dx, dy, dz) => { m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); return m; };
      // ---- thân: áo đen bó, cơ ngực – cơ bụng nổi, cổ đứng khuy vàng; vai trần (dạng thường)
      for (const s of [-1, 1]) {
        k.sph(tp, 0.115, BK2, s * 0.095, 0.45, 0.075, false).scale.set(1.25, 0.72, 0.6);
        for (let i = 0; i < 3; i++) k.sph(tp, 0.038, BK2, s * 0.045, 0.31 - i * 0.075, 0.1, false).scale.set(1.15, 0.8, 0.45);
        n(k.sph(tp, 0.085, SKIN, s * 0.235, 0.555, 0.0, false)).scale.set(1.05, 0.72, 0.95); // vai trần
      }
      put(tp, M(G.cyl(0.082, 0.098, 0.11, 16), BK, { outline: true }), 0, 0.64, 0).scale.z = 0.9; // cổ đứng
      k.box(tp, 0.034, 0.034, 0.02, GLD, 0, 0.62, 0.092, 0, 0, Math.PI / 4); k.box(tp, 0.012, 0.2, 0.012, GLD2, 0, 0.48, 0.128);
      // ---- bịt mắt (dạng thường)
      n(put(hh, M(G.cyl(0.284, 0.289, 0.115, 30, true), WH, { side: THREE.DoubleSide }), 0, 0.02, 0.004)).scale.set(0.97, 1, 1.03);
      n(put(hh, mesh(G.box(0.13, 0.085, 0.018), tm(T.scale)), 0.085, 0.02, 0.284, 0, 0.3, 0.06));      // mảng vảy đỏ trên mắt trái
      n(put(hh, mesh(G.box(0.045, 0.17, 0.012), tm(T.scale)), 0.128, -0.09, 0.243, -0.12, 0.48, 0.12)); // chảy xuống má
      const tails = n(new THREE.Group()); put(hh, tails, 0.245, 0.05, -0.1, 0, -0.35, 0);
      put(tails, M(G.box(0.065, 0.34, 0.012), WH, { outline: true }), Math.sin(0.55) * 0.17, -Math.cos(0.55) * 0.17, 0, 0, 0, 0.55);
      put(tails, M(G.box(0.055, 0.27, 0.012), '#e4e2ea', { outline: true }), Math.sin(0.85) * 0.135, -Math.cos(0.85) * 0.135, -0.03, 0, 0, 0.85);
      put(tails, mesh(G.box(0.05, 0.07, 0.014), tm(T.scale)), Math.sin(0.55) * 0.3, -Math.cos(0.55) * 0.3, 0.001, 0, 0, 0.55);
      // khuyên tai đỏ (tai trái)
      put(hh, M(G.tor(0.016, 0.005, 10), GLD), 0.258, -0.075, 0.0, 0, Math.PI / 2, 0); k.sph(hh, 0.016, '#c8203a', 0.258, -0.1, 0.0, false).scale.set(1, 1.5, 1);
      // mắt sáng trắng khi tháo bịt mắt: main.js gọi fighter.setRage(true, trắng) khi fighter.qinOn
      // ---- tay: găng đen viền vàng
      for (const arm of [k.L, k.R]) {
        put(arm.el, M(G.cyl(0.058, 0.054, 0.2, 12), BK, { outline: true }), 0, -0.2, 0);          // găng dài tới giữa cẳng tay
        put(arm.el, M(G.tor(0.058, 0.01, 12), GLD), 0, -0.1, 0, Math.PI / 2);
        put(arm.hand, M(G.sph(0.064, 10, 8), BK, { outline: true }), 0, 0.004, 0);
        a(put(arm.sh, M(G.sph(0.082, 10, 8), BK, { outline: true }), 0, 0, 0));                    // áo tay dài đen (khi tháo bịt mắt)
        a(put(arm.sh, M(G.cap(0.064, 0.2), BK, { outline: true, ot: 1.1 }), 0, -0.17, 0));
        a(put(arm.el, M(G.cap(0.056, 0.14), BK, { outline: true }), 0, -0.1, 0));
      }
      // ---- đai lưng đen viền vàng, "mây" vàng lớn trước bụng, khố đỏ hoạ tiết vảy thắt chéo
      k.belt(BK, 0.13, 0.06, 1.16); k.belt(GLD2, 0.018, 0.125, 1.18); k.belt(GLD2, 0.018, -0.005, 1.18);
      put(body, M(G.sph(0.075, 14, 10), GLD, { outline: true }), 0, 0.075, 0.13).scale.set(2.2, 0.95, 0.42);
      for (const [x, y, r] of [[-0.075, 0.11, 0.034], [0.075, 0.11, 0.034], [-0.14, 0.06, 0.03], [0.14, 0.06, 0.03], [0, 0.135, 0.03], [-0.04, 0.04, 0.026], [0.04, 0.04, 0.026]]) {
        put(body, M(G.sph(r, 10, 8), GLD, { outline: true }), x, y, 0.15 - Math.abs(x) * 0.25).scale.z = 0.5;
        put(body, M(G.tor(r * 0.6, 0.006, 12), GLD2), x, y, 0.166 - Math.abs(x) * 0.25);
      }
      for (const s of [-1, 1]) put(body, mesh(G.box(0.32, 0.065, 0.03), tm(T.scale)), 0, -0.075, 0.128, 0, 0, s * 0.34);
      put(body, mesh(G.box(0.19, 0.26, 0.02), tm(T.scale)), 0, -0.2, 0.135, -0.1, 0, 0);
      k.box(body, 0.2, 0.02, 0.025, GLD, 0, -0.33, 0.123, -0.1, 0, 0);
      // ---- chân: giáp gối vàng nhọn + hai cánh vải trắng toả ra
      for (const lg of [k.LL, k.LR]) {
        const kp = new THREE.Group(); put(lg.knee, kp, 0, 0.02, 0.09);
        put(kp, M(G.box(0.085, 0.085, 0.035), GLD, { outline: true }), 0, 0, 0, 0, 0, Math.PI / 4).scale.set(1, 1.55, 1);
        k.cone(kp, 0.045, 0.12, GLD, 0, 0.12, -0.012, 0, 0, 0, 4); k.cone(kp, 0.04, 0.1, GLD2, 0, -0.12, -0.012, Math.PI, 0, 0, 4);
        for (const s of [-1, 1]) {
          k.box(lg.knee, 0.012, 0.27, 0.11, WH, s * 0.115, -0.1, 0.035, 0, 0, s * 0.42, true);
          k.box(lg.knee, 0.01, 0.2, 0.08, '#dcdae4', s * 0.15, -0.16, -0.02, 0, 0, s * 0.62, true);
        }
        // ủng nâu buộc dây, viền vàng (dạng thường)
        n(put(lg.knee, M(G.cyl(0.083, 0.079, 0.34, 12), BRN, { outline: true }), 0, -0.27, 0));
        n(put(lg.knee, M(G.tor(0.083, 0.013, 14), GLD), 0, -0.1, 0, Math.PI / 2));
        for (let i = 0; i < 5; i++) for (const s of [-1, 1]) n(k.box(lg.knee, 0.085, 0.011, 0.011, '#cdb084', 0, -0.15 - i * 0.055, 0.079, 0, 0, s * 0.55));
        n(k.box(lg.knee, 0.145, 0.06, 0.29, '#2a1e1c', 0, -0.43, 0.05, 0, 0, 0, true));
        n(k.box(lg.knee, 0.15, 0.022, 0.13, GLD, 0, -0.395, 0.135));
        // xà cạp trắng hoa văn đỏ, giày xanh (khi tháo bịt mắt)
        a(put(lg.knee, M(G.cyl(0.08, 0.076, 0.3, 12), WH, { outline: true }), 0, -0.25, 0));
        for (let i = 0; i < 3; i++) a(k.box(lg.knee, 0.04, 0.04, 0.012, RED, 0, -0.16 - i * 0.08, 0.08, 0, 0, Math.PI / 4));
        a(k.box(lg.knee, 0.145, 0.075, 0.29, '#2a3a8a', 0, -0.44, 0.05, 0, 0, 0, true));
        a(put(lg.knee, M(G.tor(0.078, 0.012, 14), GLD), 0, -0.39, 0, Math.PI / 2));
      }
      // ---- khi tháo bịt mắt: khăn lụa đỏ – hồng choàng sau vai, buông dài hai bên chấm đất
      const sash = tm(T.sash, THREE.DoubleSide);
      a(put(tp, mesh(G.box(0.62, 0.5, 0.02), sash), 0, 0.38, -0.21, 0.16, 0, 0));
      for (const s of [-1, 1]) {
        a(put(tp, mesh(G.box(0.17, 1.5, 0.02), sash), s * 0.43, -0.16, -0.08, 0.05, 0, s * 0.13));
        a(put(tp, mesh(G.box(0.12, 1.3, 0.02), sash), s * 0.36, -0.12, -0.2, 0.1, 0.3 * s, s * 0.08));
      }
      // vuốt rồng vàng ôm hai vai
      for (const s of [-1, 1]) {
        const cg = a(new THREE.Group()); put(tp, cg, s * 0.27, 0.6, -0.02);
        put(cg, M(G.sph(0.095, 12, 9), GLD, { outline: true }), 0, 0, 0).scale.set(1.1, 0.55, 1.1);
        for (let i = 0; i < 4; i++) { const az = -0.2 + i * 0.5, dx = s * Math.sin(az), dz = Math.cos(az), c = aim(M(G.cone(0.022, 0.15, 6), GLD, { outline: true, ot: 1.15 }), dx * 0.55, -0.85, dz * 0.55); put(cg, c, dx * 0.09 + dx * 0.04, -0.06, dz * 0.09 + dz * 0.04); aim(c, dx * 0.55, -0.85, dz * 0.55); }
        for (const [u, v] of [[0.35, -0.55], [0.1, -0.75]]) { const c = M(G.cone(0.03, 0.22, 6), GLD2, { outline: true, ot: 1.12 }); put(cg, c, s * u * 0.12, 0.08, v * 0.1); aim(c, s * 0.3, 0.85, v); }
      }
      // dải bịt mắt cầm trên tay trái, bay phấp phới
      const held = a(new THREE.Group()); put(k.L.hand, held, 0, -0.04, 0.03, 0.5, 0, 0);
      put(held, M(G.box(0.06, 0.24, 0.01), WH, { outline: true }), 0, -0.12, 0, 0.2, 0, 0.1);
      put(held, M(G.box(0.055, 0.22, 0.01), WH, { outline: true }), 0.03, -0.33, -0.05, 0.55, 0, 0.3);
      put(held, mesh(G.box(0.05, 0.08, 0.012), tm(T.scale)), 0.0, -0.1, 0.008, 0.2, 0, 0.1);
      const setAwake = (on) => { for (const m of N) m.visible = !on; for (const m of A) m.visible = on; fg.qinOn = !!on; };
      fg.qinAwake = setAwake; setAwake(false);
    },
  },
  // Zeus (theo ảnh mới): thân trên trần cơ bắp cuồn cuộn, tóc – râu bạc dài, vòng nguyệt quế vàng; vải toga trắng vắt chéo qua vai trái cài ghim tròn vàng,
  // đai lưng vàng bản to, váy trắng ngắn tới gối viền hoạ tiết vàng, hộ uyển vàng hai tay, dép quai vàng quấn lên bắp chân
  zeus: {
    spec: () => base('#e8b090', '#e8b090', '#d8b040', { skin: '#e8b090', sleeve: '#e8b090', sleeveShort: true, leg: '#e8b090', shin: '#e8b090', scale: 1.14 }),
    dress(k) {
      const skin = '#e8b090', skin2 = '#cf9370', GLD = '#e8b830', GLD2 = '#a88418', WH = '#f6f4ee', WH2 = '#dcd8cc', tp = k.tp;
      // cơ ngực, cơ bụng, cơ vai
      for (const s of [-1, 1]) {
        k.sph(tp, 0.12, skin, s * 0.1, 0.45, 0.08, false).scale.set(1.2, 0.75, 0.62);
        for (let i = 0; i < 3; i++) k.sph(tp, 0.04, skin2, s * 0.045, 0.31 - i * 0.08, 0.108, false).scale.set(1.1, 0.8, 0.45);
        k.sph(tp, 0.08, skin, s * 0.26, 0.58, 0, false).scale.set(1, 0.85, 1);
      }
      k.box(tp, 0.012, 0.3, 0.012, skin2, 0, 0.2, 0.125, 0, 0, 0, false);
      // vải toga trắng vắt chéo từ vai trái (+x) xuống hông phải, ghim tròn vàng trên vai
      k.box(tp, 0.2, 0.86, 0.07, WH, 0.06, 0.3, 0.145, 0, 0, -0.52, true);
      k.box(tp, 0.2, 0.7, 0.05, WH2, 0.03, 0.34, -0.14, 0, 0, -0.5, true);
      k.sph(tp, 0.13, WH, 0.27, 0.6, 0.0, true).scale.set(1.1, 0.75, 1.1);
      k.sph(tp, 0.07, GLD, 0.24, 0.6, 0.12, true);
      put(tp, M(G.tor(0.075, 0.01, 12), GLD2), 0.24, 0.6, 0.12, 0, 0, 0);
      // hộ uyển vàng hai tay (tay phải bản to) + vòng bắp tay
      for (const a of [k.L, k.R]) {
        put(a.el, M(G.cyl(0.088, 0.078, 0.2, 14), GLD, { outline: true }), 0, -0.13, 0);
        put(a.el, M(G.tor(0.088, 0.012, 14), GLD2), 0, -0.03, 0, Math.PI / 2); put(a.el, M(G.tor(0.08, 0.012, 14), GLD2), 0, -0.23, 0, Math.PI / 2);
      }
      put(k.R.sh, M(G.tor(0.09, 0.016, 14), GLD), 0, -0.1, 0, Math.PI / 2);
      for (const a of [k.L, k.R]) { // nắm đấm phủ sấm chớp
        put(a.hand, new THREE.Mesh(G.sph(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#9ae0ff', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })), 0, -0.02, 0.02);
        put(a.hand, new THREE.Mesh(G.sph(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })), 0, -0.02, 0.02);
        for (let i = 0; i < 3; i++) k.box(a.hand, 0.012, 0.16, 0.012, '#bfe8ff', Math.sin(i * 2.1) * 0.07, -0.02, Math.cos(i * 2.1) * 0.07, 0.6 * i, 0, 0.7 - i * 0.7, false);
      }
      // đai lưng vàng bản to có gờ, váy trắng ngắn tới gối viền hoạ tiết vàng
      k.belt(GLD, 0.12, 0.03, 1.2); k.belt(GLD2, 0.025, 0.1, 1.21); k.belt(GLD2, 0.025, -0.04, 1.21);
      const prof = [[0.2, 0.06], [0.27, -0.2], [0.33, -0.45], [0.36, -0.62]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
      put(k.body, M(new THREE.LatheGeometry(prof, 26), WH, { outline: true, ot: 1.02, side: THREE.DoubleSide }), 0, 0, 0).scale.z = 0.86;
      put(k.body, M(G.tor(0.36, 0.018, 28), GLD), 0, -0.6, 0, Math.PI / 2).scale.y = 0.86;
      put(k.body, M(G.tor(0.355, 0.012, 28), GLD2), 0, -0.52, 0, Math.PI / 2).scale.y = 0.86;
      for (let i = 0; i < 22; i++) { const an = (i / 22) * 6.283; k.box(k.body, 0.035, 0.035, 0.012, i % 2 ? GLD : GLD2, Math.sin(an) * 0.352, -0.565, Math.cos(an) * 0.352 * 0.86, 0, an, 0, false); } // hoạ tiết hoa văn gấu váy
      for (let i = 0; i < 5; i++) { const an = 0.5 + i * 1.05; k.box(k.body, 0.025, 0.42, 0.01, WH2, Math.sin(an) * 0.3, -0.33, Math.cos(an) * 0.3 * 0.86, 0, an, 0, false); } // nếp váy
      // vòng nguyệt quế vàng trên trán
      put(k.hh, M(G.tor(0.285, 0.016, 28), GLD, { outline: true }), 0, 0.14, 0, Math.PI / 2, 0.05, 0).scale.x = 0.97;
      for (let i = 0; i < 9; i++) { const an = -1.3 + i * 0.325; k.box(k.hh, 0.05, 0.02, 0.1, GLD, Math.sin(an) * 0.29, 0.16, Math.cos(an) * 0.29, 0, an, 0.5, false); }
      for (const lg of [k.LL, k.LR]) {
        // dép quai vàng: đế vàng, các quai đan chéo quấn lên bắp chân
        k.box(lg.knee, 0.13, 0.025, 0.28, GLD, 0, -0.49, 0.05, 0, 0, 0, true);
        for (let i = 0; i < 6; i++) { const y = -0.46 + i * 0.06; k.box(lg.knee, 0.13, 0.016, 0.014, GLD, 0, y, 0.075, 0, 0, i % 2 ? 0.6 : -0.6, false); k.box(lg.knee, 0.13, 0.016, 0.014, GLD, 0, y, -0.075, 0, 0, i % 2 ? -0.6 : 0.6, false); }
        for (const sd of [-1, 1]) k.box(lg.knee, 0.014, 0.3, 0.014, GLD2, sd * 0.07, -0.33, 0.0, 0, 0, 0, false);
        k.box(lg.knee, 0.014, 0.014, 0.16, GLD, 0, -0.47, 0.13, 0, 0, 0, false);
        put(lg.knee, M(G.tor(0.082, 0.014, 12), GLD), 0, -0.19, 0, Math.PI / 2);
      }
    },
  },
  // Lucius (theo ảnh): áo giáp bạc – xanh lam hoa văn sóng: giáp ngực bạc ốp ngọc lam, giáp vai to bên phải kèm áo choàng xanh ngọc nhạt,
  // cổ đứng đen, đai bạc quấn xích, váy giáp lam – tím, giáp đùi tím xám, giáp gối bạc hình thoi, ống chân lam bạc, mũ miện bạc gắn ngọc lam trên trán
  // Akali (theo ảnh): croptop xanh lá cổ yếm hở eo, khăn bịt mặt + băng đô thắt nơ xanh, hình xăm trắng tay phải, băng cổ tay xanh,
  // dây thừng nâu quấn nhiều vòng quanh hông, vạt váy xanh đậm chần ô xẻ hai bên, dải vải xanh rủ, quần ống rộng tối màu, quấn ống chân vải nâu; tay trái cầm kunai
  honglien: {
    spec: () => base('#e2b894', '#1c241c', '#1a1612', { skin: '#e2b894', sleeve: '#e2b894', sleeveShort: true, leg: '#1c241c', shin: '#5a4632' }),
    dress(k) {
      const GR = '#3f6b3a', GR2 = '#2c4a2a', GRL = '#5e8f52', DKG = '#1c2a1e', DKG2 = '#14201a', ROPE = '#7a4a2a', ROPE2 = '#5a3420', WR = '#6a5638', TAT = '#f2eee4', tp = k.tp, hh = k.hh;
      curvy(k, 1.15);
      const rAt = (y) => (k.br + (0.17 - k.br) * (y / 0.6));
      // croptop yếm xanh: ôm ngực, cổ cao quấn cổ, để hở vai và eo
      put(tp, M(G.cyl(rAt(0.56) + 0.01, rAt(0.37) + 0.01, 0.2, 18), GR2, { outline: true, ot: 1.04 }), 0, 0.46, 0).scale.z = 0.7;
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.08, 14, 10), GR2, { outline: true, ot: 1.05 }), s * 0.066, 0.445, 0.062).scale.set(1, 0.9, 0.95);
        k.box(tp, 0.03, 0.2, 0.012, GRL, s * 0.06, 0.55, rAt(0.55) * 0.7 + 0.004, -0.1, 0, s * -0.35, false); // dải viền yếm chéo lên cổ
      }
      put(tp, M(G.cyl(0.075, 0.088, 0.11, 16, true), GR, { outline: true, side: THREE.DoubleSide }), 0, 0.665, 0);
      put(tp, M(G.tor(rAt(0.37) + 0.012, 0.01, 24), GRL), 0, 0.37, 0, Math.PI / 2).scale.y = 0.7;
      k.sph(tp, 0.009, '#a8785a', 0, 0.2, rAt(0.2) * 0.66 + 0.004, false).scale.set(0.8, 1.4, 0.5); // rốn
      // dây thừng quấn nhiều vòng quanh hông + nút buộc to bên hông
      for (let i = 0; i < 4; i++) put(k.body, M(G.tor(0.205 + (i % 2) * 0.012, 0.03, 26), i % 2 ? ROPE : ROPE2, { outline: true, ot: 1.08 }), 0, 0.06 - i * 0.045, 0, Math.PI / 2 + (i - 1.5) * 0.07, 0, (i % 2 ? 1 : -1) * 0.05).scale.y = 0.82;
      k.sph(k.body, 0.07, ROPE, 0.16, -0.01, 0.1, true); k.sph(k.body, 0.055, ROPE2, 0.2, -0.05, 0.06, true);
      for (const s of [-1, 1]) put(k.body, M(G.tor(0.05, 0.022, 12), ROPE, { outline: true }), 0.19, -0.04 + s * 0.04, 0.12, 0, Math.PI / 2 + s * 0.4, 0);
      // vạt váy xanh đậm chần ô trước – sau, xẻ hai bên; dải vải xanh rủ dài
      for (const [z, rx] of [[0.15, -0.14], [-0.15, 0.14]]) {
        const pn = new THREE.Group(); pn.position.set(0, -0.1, z); pn.rotation.x = rx; k.body.add(pn);
        put(pn, M(G.box(0.32, 0.4, 0.02), DKG, { outline: true }), 0, -0.2, 0);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) put(pn, M(G.box(0.07, 0.085, 0.006), (r + c) % 2 ? DKG2 : '#22322a', { outline: false }), -0.12 + c * 0.08, -0.05 - r * 0.095, Math.sign(z) * 0.013);
      }
      for (const s of [-1, 1]) for (const z of [0.17, -0.17]) k.box(k.body, 0.035, 0.55, 0.01, GR, s * (z > 0 ? 0.07 : 0.1), -0.33, z * 1.06, z > 0 ? -0.16 : 0.16, 0, s * 0.05, false);
      // quần ống rộng + quấn ống chân vải nâu
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.cyl(0.125, 0.115, 0.34, 14), DKG, { outline: true }), 0, -0.2, 0);
        put(lg.knee, M(G.cyl(0.118, 0.1, 0.16, 14), DKG, { outline: true }), 0, -0.06, 0);
        for (let i = 0; i < 5; i++) put(lg.knee, M(G.cyl(0.078 - i * 0.002, 0.074 - i * 0.002, 0.05, 12), i % 2 ? WR : '#7a6444', { outline: i === 0 }), 0, -0.18 - i * 0.05, 0, 0.08 * (i % 2 ? 1 : -1), 0, 0);
      }
      // băng cổ tay xanh hai bên; hình xăm trắng chạy dọc tay phải
      for (const a of [k.L, k.R]) put(a.el, M(G.cyl(0.054, 0.05, 0.09, 12), GR, { outline: true }), 0, -0.2, 0);
      for (let i = 0; i < 7; i++) { const a = 0.4 + i * 0.75; k.box(k.R.sh, 0.012, 0.06, 0.008, TAT, Math.sin(a) * 0.064, -0.04 - i * 0.032, Math.cos(a) * 0.064, 0, a, 0.5, false); }
      for (let i = 0; i < 5; i++) { const a = 1.2 + i * 0.9; k.box(k.R.el, 0.012, 0.05, 0.008, TAT, Math.sin(a) * 0.058, -0.03 - i * 0.03, Math.cos(a) * 0.058, 0, a, -0.5, false); }
      // băng đô xanh quanh đầu, nơ thắt lệch trên đỉnh; dây buộc tóc
      put(hh, M(G.tor(0.272, 0.018, 28), GR, { outline: true }), 0, 0.16, -0.01, Math.PI / 2 + 0.14, 0, 0);
      for (const s of [-1, 1]) k.box(hh, 0.13, 0.055, 0.012, GR, -0.12 + s * 0.06, 0.33, 0.06, 0.3, 0, s * 0.5, true);
      for (const s of [-1, 1]) k.box(hh, 0.035, 0.16, 0.01, GR, -0.12 + s * 0.03, 0.25, 0.1, -0.2, 0, s * 0.35, false);
      put(hh, M(G.tor(0.055, 0.022, 12), GR), 0, 0.27, -0.15, 0.6, 0, 0);
      // khăn bịt mặt: vạt tam giác rủ dưới cằm, nút buộc sau gáy
      put(hh, M(G.cone(0.17, 0.24, 3), GR, { outline: true }), 0, -0.32, 0.14, Math.PI, Math.PI / 6, 0).scale.z = 0.35;
      k.sph(hh, 0.045, GR, 0, -0.08, -0.27, true);
      for (const s of [-1, 1]) k.box(hh, 0.035, 0.16, 0.01, GR, s * 0.03, -0.18, -0.29, 0.2, 0, s * 0.2, false);
      // kunai tay trái: vòng chuôi, cán quấn vải, lưỡi thép hình thoi
      const ku = new THREE.Group(); put(k.L.hand, ku, 0, -0.04, 0.02, 2.4);
      put(ku, M(G.tor(0.03, 0.008, 10), '#9aa0aa'), 0, -0.13, 0);
      put(ku, M(G.cyl(0.016, 0.018, 0.14, 8), '#2a2420', { outline: true }), 0, -0.04, 0);
      put(ku, M(G.cone(0.045, 0.26, 4), '#dfe4ee', { outline: true }), 0, 0.16, 0).scale.z = 0.35;
    },
  },
  // Tryndamere (theo ảnh): cởi trần cơ bắp, mũ sắt đen hai sừng cong vươn ra trước, ngọc lam giữa trán; giáp vai trái đen nhiều lớp có gai và ngọc,
  // dây da chéo ngực, bọc cẳng tay đen gắn ngọc, đai lưng khoá ngọc, váy giáp vảy đen nhiều tầng dài tới gối, bốt đen; tay phải kéo lê đại kiếm
  thachphong: {
    spec: () => base('#c98a5e', '#1e222a', '#16181e', { skin: '#c98a5e', sleeve: '#c98a5e', sleeveShort: true, leg: '#1e222a', shin: '#16181e', scale: 1.16 }),
    dress(k) {
      const SKIN = '#c98a5e', IR = '#2a2e38', IR2 = '#3c424e', IR3 = '#16181e', CY = '#5ae8ff', LEA = '#3a2418', tp = k.tp, hh = k.hh, V = (x, y, z) => new THREE.Vector3(x, y, z);
      muscles(k, SKIN, { bulk: 1.2, noShorts: true });
      k.fighter.dragR = true;
      const gem = (par, r, x, y, z) => put(par, new THREE.Mesh(G.sph(r, 10, 8), new THREE.MeshBasicMaterial({ color: CY })), x, y, z);
      const tube = (par, a, b, r0, r1, c) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), m = M(new THREE.CylinderGeometry(r1, r0, L, 8), c, { outline: true, ot: 1.08 }); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); par.add(m); return m; };
      // mũ sắt: chỏm ôm đầu, vành trán, gờ che mũi, ngọc lam giữa trán, hai sừng cong vươn ra trước – lên
      put(hh, M(new THREE.SphereGeometry(0.318, 22, 12, 0, Math.PI * 2, 0, 1.3), IR, { outline: true, ot: 1.04 }), 0, 0.02, -0.01);
      put(hh, M(G.tor(0.3, 0.03, 28), IR2, { outline: true }), 0, 0.1, 0, Math.PI / 2);
      k.box(hh, 0.05, 0.17, 0.035, IR2, 0, 0.05, 0.3, -0.12, 0, 0, true);
      gem(hh, 0.048, 0, 0.2, 0.29);
      for (const s of [-1, 1]) {
        const pts = [[s * 0.24, 0.22, 0.0], [s * 0.42, 0.3, 0.06], [s * 0.52, 0.46, 0.2], [s * 0.5, 0.62, 0.38], [s * 0.42, 0.72, 0.52]], rr = [0.07, 0.055, 0.04, 0.026, 0.004];
        for (let i = 0; i < 4; i++) tube(hh, pts[i], pts[i + 1], rr[i], rr[i + 1], i % 2 ? IR2 : IR);
      }
      for (let i = -2; i <= 2; i++) k.box(hh, 0.07, 0.3, 0.04, '#2a1a10', i * 0.07, -0.12, -0.27, 0.25, 0, i * 0.05, true); // tóc đen rủ sau gáy
      // giáp vai trái: ba lớp sắt chồng, ba gai, ngọc lam
      for (let i = 0; i < 3; i++) put(tp, M(G.sph(0.17 - i * 0.025, 16, 12), i % 2 ? IR2 : IR, { outline: true }), k.sx + 0.03 + i * 0.015, 0.63 - i * 0.065, 0).scale.set(1.15, 0.62, 1.15);
      for (let i = -1; i <= 1; i++) k.cone(tp, 0.035, 0.18, IR3, k.sx + 0.03, 0.74, i * 0.08, i * 0.4, 0, -0.35, 5);
      gem(tp, 0.04, k.sx + 0.16, 0.63, 0.09);
      // dây da chéo ngực từ vai trái xuống hông phải
      k.box(tp, 0.07, 0.72, 0.02, LEA, 0, 0.36, 0.16, 0, 0, 0.6, true); k.box(tp, 0.07, 0.72, 0.02, LEA, 0, 0.36, -0.16, 0, 0, -0.6, true);
      // bọc cẳng tay sắt đen gắn ngọc
      for (const a of [k.L, k.R]) { put(a.el, M(G.cyl(0.072, 0.064, 0.22, 12), IR, { outline: true }), 0, -0.13, 0); gem(a.el, 0.026, 0, -0.1, 0.07); }
      // đai lưng khoá ngọc
      k.belt(IR3, 0.11, 0.04); k.box(k.body, 0.15, 0.12, 0.04, IR2, 0, 0.05, 0.215, 0, 0, 0, true); gem(k.body, 0.032, 0, 0.05, 0.24);
      // váy giáp vảy đen nhiều tầng dài tới gối, vạt trước gắn ngọc
      for (let i = 0; i < 4; i++) {
        put(k.body, M(new THREE.CylinderGeometry(0.235 + i * 0.03, 0.27 + i * 0.03, 0.15, 20, 1, true), i % 2 ? IR : IR2, { outline: true, side: THREE.DoubleSide }), 0, -0.06 - i * 0.12, 0).scale.z = 0.85;
        for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; k.sph(k.body, 0.028, IR3, Math.sin(a) * (0.27 + i * 0.03), -0.135 - i * 0.12, Math.cos(a) * (0.27 + i * 0.03) * 0.85, false).scale.set(1, 0.6, 0.6); }
      }
      k.box(k.body, 0.17, 0.42, 0.03, IR2, 0, -0.3, 0.27, -0.12, 0, 0, true); gem(k.body, 0.034, 0, -0.18, 0.3);
      // bốt sắt đen + giáp gối
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.cyl(0.088, 0.08, 0.32, 12), IR3, { outline: true }), 0, -0.3, 0); k.sph(lg.knee, 0.075, IR2, 0, -0.02, 0.06, true).scale.set(1, 0.85, 0.75); }
    },
  },
  lucius: {
    spec: () => base('#262a3c', '#6a6a8e', '#9fb4d0', { sleeve: '#262a3c', leg: '#6a6a8e', shin: '#8fa6c8' }),
    dress(k) {
      const SIL = '#cfd9ec', SIL2 = '#9fb0cc', BLU = '#2f7ccc', DBL = '#1d3f7a', PUR = '#6c66aa', DK = '#262a3c', CAPE = '#8fcfd0', tp = k.tp, hh = k.hh;
      // cổ đứng đen
      put(tp, M(G.cyl(0.115, 0.125, 0.09, 16, true), DK, { outline: true, side: THREE.DoubleSide }), 0, 0.7, 0.0);
      // giáp ngực bạc: tấm chính + hai mảng ốp ngọc lam, gờ giữa nhọn
      k.box(tp, 0.4, 0.5, 0.07, SIL, 0, 0.43, 0.15, -0.05, 0, 0, true);
      for (const s2 of [-1, 1]) {
        k.sph(tp, 0.1, BLU, s2 * 0.1, 0.5, 0.19, false).scale.set(1.05, 1.15, 0.45);
        k.box(tp, 0.1, 0.04, 0.03, SIL2, s2 * 0.12, 0.3, 0.19, 0, 0, s2 * 0.5, true);
        k.cone(tp, 0.03, 0.2, SIL, s2 * 0.2, 0.62, 0.17, 0, 0, s2 * -0.9, 5); // gai cổ giáp
      }
      k.cone(tp, 0.04, 0.34, SIL, 0, 0.45, 0.2, Math.PI, 0, 0, 5);          // gờ giữa
      // giáp bụng
      k.box(tp, 0.34, 0.12, 0.06, SIL2, 0, 0.12, 0.14, 0, 0, 0, true);
      // áo choàng xanh ngọc nhạt, lót tím, buông sau lưng
      k.cape(CAPE, 0.62, 1.25, 0.05); k.box(tp, 0.56, 1.15, 0.015, PUR, 0, 0.04, -0.2, 0.12, 0, 0, false);
      // giáp vai: trái nhỏ, phải rất to (bạc ốp lam, cánh gai)
      for (const s2 of [-1, 1]) {
        const big = s2 === 1, r = big ? 0.19 : 0.14;
        k.sph(tp, r, SIL, s2 * 0.27, 0.6, 0, true).scale.set(1.1, big ? 0.85 : 0.7, 1.05);
        k.sph(tp, r * 0.7, BLU, s2 * 0.28, 0.65, 0.05, false).scale.set(1.1, 0.7, 0.9);
        k.cone(tp, 0.05, big ? 0.34 : 0.22, SIL, s2 * 0.3, 0.8, 0, 0, 0, s2 * -0.35, 6);
        if (big) { k.cone(tp, 0.04, 0.24, SIL, 0.46, 0.7, 0, 0, 0, -1.1, 5); k.cone(tp, 0.035, 0.2, SIL, 0.18, 0.78, -0.1, -0.6, 0, 0.3, 5); }
      }
      // giáp tay: hộ uyển bạc – lam, bên phải dày hơn
      for (const a of [k.L, k.R]) {
        put(a.el, M(G.cyl(0.082, 0.075, 0.2, 14), SIL2, { outline: true }), 0, -0.14, 0);
        put(a.el, M(G.tor(0.082, 0.014, 14), BLU), 0, -0.05, 0, Math.PI / 2);
        k.sph(a.el, 0.06, BLU, 0, -0.14, 0.06, false).scale.set(1, 1.3, 0.5);
        k.box(a.hand, 0.09, 0.05, 0.1, SIL2, 0, 0.0, 0, 0, 0, 0, true); // găng bạc
      }
      put(k.R.el, M(G.sph(0.1, 12, 9), SIL, { outline: true }), 0, -0.02, 0).scale.set(1.2, 0.9, 1.1); // bướu khuỷu phải
      // đai bạc + xích quấn hông
      k.belt(SIL2, 0.09, 0.05, 1.2);
      for (let i = 0; i < 3; i++) put(k.body, M(G.tor(0.3 + i * 0.012, 0.011, 28), '#6a7488'), 0, -0.03 - i * 0.045, 0, Math.PI / 2 + (i - 1) * 0.12).scale.y = 0.78;
      // váy giáp: tấm trước lam viền bạc, hai tấm bên tím
      k.box(k.body, 0.3, 0.42, 0.04, DBL, 0, -0.26, 0.2, -0.08, 0, 0, true);
      k.box(k.body, 0.3, 0.035, 0.05, SIL, 0, -0.07, 0.205, -0.08, 0, 0, true);
      k.cone(k.body, 0.09, 0.2, BLU, 0, -0.5, 0.2, Math.PI + 0.08, 0, 0, 4);
      for (const s2 of [-1, 1]) {
        k.box(k.body, 0.07, 0.4, 0.28, PUR, s2 * 0.27, -0.2, 0.0, 0, 0, s2 * -0.16, true);
        k.sph(k.body, 0.07, BLU, s2 * 0.3, -0.18, 0.1, false).scale.set(0.5, 1.2, 1);
      }
      // đầu: mũ miện bạc, ngọc lam trên trán
      put(hh, M(G.tor(0.27, 0.018, 28), SIL, { outline: true }), 0, 0.16, 0, Math.PI / 2, 0.08, 0).scale.x = 0.96;
      k.box(hh, 0.05, 0.1, 0.03, BLU, 0, 0.19, 0.285, -0.1, 0, 0.78, true);
      k.cone(hh, 0.025, 0.1, SIL, 0, 0.27, 0.27, -0.2, 0, 0, 4);
      for (const lg of [k.LL, k.LR]) {
        // đùi: giáp tím xám có hoa văn bạc
        k.box(lg.hip, 0.17, 0.3, 0.17, PUR, 0, -0.17, 0.0, 0, 0, 0, true);
        k.box(lg.hip, 0.06, 0.12, 0.02, SIL2, 0, -0.14, 0.095, 0, 0, 0, true);
        // giáp gối bạc hình thoi (nhọn)
        k.box(lg.knee, 0.17, 0.17, 0.12, SIL, 0, 0.0, 0.12, 0, 0, 0.785, true);
        k.box(lg.knee, 0.07, 0.07, 0.04, BLU, 0, 0.0, 0.19, 0, 0, 0.785, false);
        // ống chân: giáp lam bạc
        put(lg.knee, M(G.cyl(0.1, 0.085, 0.3, 14), '#5f8fc4', { outline: true }), 0, -0.24, 0.01);
        put(lg.knee, M(G.tor(0.1, 0.014, 14), SIL), 0, -0.1, 0, Math.PI / 2);
        k.box(lg.knee, 0.07, 0.34, 0.03, SIL, 0, -0.24, 0.1, 0, 0, 0, true);
        // giày: mũi bạc, đế đậm
        k.box(lg.knee, 0.15, 0.09, 0.3, SIL2, 0, -0.45, 0.05, 0, 0, 0, true);
        k.box(lg.knee, 0.15, 0.02, 0.3, DBL, 0, -0.495, 0.05);
      }
    },
  },
  // Châu Tinh Trì (theo ảnh): áo kung fu trắng cổ đứng, hàng khuy tết (nút thắt Tàu) giữa ngực, tay áo xắn tới khuỷu, vạt áo dài phủ hông,
  // đai lưng vải đỏ thắt nút bên hông thả hai vạt, quần đen ống rộng bó gấu, xà cạp trắng quấn cổ chân, giày vải đen đế trắng
  chaukungfu: {
    spec: () => base('#f2efe6', '#1c1c22', '#141418', { sleeve: '#f2efe6', leg: '#1c1c22', shin: '#1c1c22', skirt: { c: '#f2efe6', r0: 0.19, r1: 0.27, h: 0.3, y: -0.12 } }),
    dress(k) {
      const WH = '#f2efe6', WH2 = '#d8d4c8', RED = '#b8322a', RED2 = '#8a2018', BK = '#1c1c22', SOLE = '#e8e4da', tp = k.tp;
      // cổ áo đứng
      put(tp, M(G.cyl(0.12, 0.13, 0.08, 16, true), WH, { outline: true, side: THREE.DoubleSide }), 0, 0.7, 0.0);
      // hàng khuy tết giữa ngực: thanh ngang + núm tròn
      for (let i = 0; i < 5; i++) { const y = 0.6 - i * 0.12; k.box(tp, 0.09, 0.014, 0.02, WH2, 0, y, 0.148); k.sph(tp, 0.016, WH2, 0.0, y, 0.158, false); }
      k.box(tp, 0.012, 0.62, 0.012, WH2, 0.0, 0.33, 0.146); // nẹp áo
      // tay áo xắn: cổ tay áo dày cuộn lại ở dưới khuỷu, cẳng tay để trần
      for (const a of [k.L, k.R]) put(a.el, M(G.tor(0.072, 0.03, 12), WH, { outline: true }), 0, -0.05, 0, Math.PI / 2);
      // đai vải đỏ thắt nút bên hông trái, hai vạt thả xuống
      k.belt(RED, 0.1, 0.03, 1.26);
      k.sph(k.body, 0.06, RED, 0.2, 0.03, 0.12);
      k.box(k.body, 0.07, 0.36, 0.02, RED, 0.23, -0.17, 0.1, 0.1, 0, 0.18, true); k.box(k.body, 0.06, 0.28, 0.02, RED2, 0.27, -0.14, 0.05, 0.05, 0, 0.3, true);
      for (const lg of [k.LL, k.LR]) {
        // quần đen ống rộng: phồng ở bắp chân, bó gấu
        put(lg.knee, M(G.sph(0.11, 12, 9), BK, { outline: true }), 0, -0.2, 0.01).scale.set(1, 1.5, 1.05);
        put(lg.hip, M(G.sph(0.115, 12, 9), BK, { outline: true }), 0, -0.2, 0.01).scale.set(1, 1.6, 1.05);
        // xà cạp trắng quấn cổ chân
        put(lg.knee, M(G.cyl(0.072, 0.068, 0.13, 12), WH, { outline: true }), 0, -0.38, 0);
        for (let i = 0; i < 3; i++) put(lg.knee, M(G.tor(0.071, 0.008, 12), WH2), 0, -0.33 - i * 0.04, 0, Math.PI / 2 + (i % 2 ? 0.25 : -0.25));
        // giày vải đen đế trắng
        k.box(lg.knee, 0.14, 0.02, 0.27, SOLE, 0, -0.485, 0.05);
      }
    },
  },
  // Tôn Ngộ Không (theo ảnh giáp vàng): mũ vàng cắm hai lông trĩ đỏ dài, vòng kim cô, áo choàng + khăn đỏ, giáp vảy vàng viền đỏ, giáp vai đầu rồng bên phải,
  // áo trong trắng tay dài, bao tay vàng, đai đỏ hoa văn vàng, váy da hổ viền lông trắng, hồ lô vàng bên hông, quần nâu sẫm, giáp chân và giày vàng
  monkeyking: {
    spec: () => base('#ece6d6', '#3a2a22', '#c89a34', { sleeve: '#ece6d6', leg: '#3a2a22', shin: '#3a2a22', skirt: { c: '#e0902a', r0: 0.2, r1: 0.31, h: 0.46, y: -0.22 } }),
    dress(k) {
      const GD = '#d8a838', GD2 = '#a87a1e', GDL = '#ffe08a', RED = '#b8241e', RED2 = '#7a1410', WH = '#f4f0e6', BK = '#1a1410', TIG = '#e0902a', tp = k.tp, hh = k.hh;
      // vòng kim cô vàng quanh trán, hoa văn xoắn phía trước
      put(hh, M(G.tor(0.298, 0.022, 28), GD, { outline: true }), 0, 0.12, 0, Math.PI / 2);
      k.tor(hh, 0.045, 0.012, GDL, -0.04, 0.15, 0.292); k.tor(hh, 0.045, 0.012, GDL, 0.04, 0.15, 0.292); k.sph(hh, 0.025, GD, 0, 0.14, 0.3);
      // mũ vàng nhỏ trên đỉnh đầu, đá đỏ giữa
      k.cyl(hh, 0.1, 0.13, 0.12, GD, 0, 0.31, 0.02); k.cyl(hh, 0.13, 0.13, 0.03, RED, 0, 0.26, 0.02); k.sph(hh, 0.03, RED, 0, 0.32, 0.13, false);
      // hai lông trĩ đỏ dài cong ra sau, gốc có túm lông vàng
      for (const s of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([[s * 0.05, 0.34, 0.02], [s * 0.14, 0.8, -0.02], [s * 0.24, 1.2, -0.28], [s * 0.42, 1.36, -0.66], [s * 0.7, 1.22, -1.02]].map((p) => new THREE.Vector3(...p)));
        hh.add(M(new THREE.TubeGeometry(curve, 28, 0.026, 6), RED, { outline: true, ot: 1.2 }));
        k.cone(hh, 0.04, 0.14, GDL, s * 0.06, 0.42, 0.02, 0, 0, -s * 0.2);
      }
      // khăn đỏ quấn cổ + áo choàng đỏ sau lưng
      put(tp, M(G.tor(0.15, 0.055, 16), RED, { outline: true }), 0, 0.66, 0, Math.PI / 2);
      k.cape(RED, 0.5, 1.05, 0.12);
      // giáp ngực vảy vàng viền đỏ (trước + sau), tấm tròn vàng hai bên ngực
      k.box(tp, 0.38, 0.32, 0.03, GD, 0, 0.42, 0.135, 0, 0, 0, true); k.box(tp, 0.38, 0.32, 0.03, GD, 0, 0.42, -0.135, 0, 0, 0, true);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) k.sph(tp, 0.022, i % 2 ? GD2 : GDL, -0.12 + j * 0.06 + (i % 2) * 0.03, 0.52 - i * 0.07, 0.152, false).scale.set(1, 0.7, 0.4);
      k.box(tp, 0.4, 0.025, 0.035, RED, 0, 0.585, 0.14); k.box(tp, 0.4, 0.025, 0.035, RED, 0, 0.265, 0.14);
      for (const s of [-1, 1]) k.cyl(tp, 0.045, 0.045, 0.02, GDL, s * 0.12, 0.6, 0.15, Math.PI / 2, 0, 0);
      // giáp vai: bên trái tấm vàng viền đỏ, bên phải đầu rồng vàng
      put(k.L.sh, M(G.sph(0.12, 12, 9), GD, { outline: true }), 0, 0.02, 0).scale.set(1.2, 0.7, 1.15);
      put(k.L.sh, M(G.tor(0.12, 0.015, 14), RED), 0, -0.02, 0, Math.PI / 2);
      const dr = k.R.sh;
      put(dr, M(G.sph(0.12, 12, 9), GD, { outline: true }), 0, 0.03, 0).scale.set(1.2, 0.8, 1.2);
      k.box(dr, 0.12, 0.1, 0.16, GD, 0, 0.08, 0.1, 0, 0, 0, true); k.cone(dr, 0.06, 0.12, GD2, 0, 0.07, 0.22, Math.PI / 2, 0, 0); // mõm rồng
      for (const s of [-1, 1]) { k.cone(dr, 0.022, 0.12, GDL, s * 0.05, 0.16, 0.04, -0.6, 0, s * 0.3); k.sph(dr, 0.016, '#ff3a2a', s * 0.04, 0.11, 0.17, false); }
      // bao tay vàng + băng vải ở cổ tay
      for (const a of [k.L, k.R]) { put(a.el, M(G.cyl(0.07, 0.074, 0.18, 12), GD, { outline: true }), 0, -0.14, 0); put(a.el, M(G.tor(0.072, 0.012, 12), RED), 0, -0.06, 0, Math.PI / 2); put(a.el, M(G.cyl(0.062, 0.062, 0.06, 12), WH), 0, -0.25, 0); }
      // đai đỏ hoa văn vàng, vạt đai thả trước
      k.belt(RED, 0.1, 0.04, 1.26); k.belt(GD, 0.02, 0.04, 1.28);
      k.box(k.body, 0.09, 0.42, 0.02, RED, 0.02, -0.22, 0.2, 0.06, 0, 0, true); k.box(k.body, 0.05, 0.4, 0.022, GD2, 0.02, -0.22, 0.205, 0.06);
      // váy da hổ: sọc đen quanh váy, viền lông trắng ở gấu
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; for (let j = 0; j < 3; j++) { const y = -0.08 - j * 0.13, r = 0.205 + (0.31 - 0.2) * ((-0.0 - y) / 0.46) + 0.012; k.box(k.body, 0.09, 0.014, 0.012, BK, Math.sin(a) * r, y + (i % 2) * 0.04, Math.cos(a) * r * 0.9, 0, a, (i % 3 - 1) * 0.3); } }
      put(k.body, M(G.tor(0.31, 0.035, 22), WH, { outline: true }), 0, -0.445, 0, Math.PI / 2).scale.y = 0.9;
      // hồ lô vàng bên hông trái
      k.sph(k.body, 0.075, GD, 0.27, -0.14, 0.06); k.sph(k.body, 0.05, GD, 0.27, -0.03, 0.06); k.cyl(k.body, 0.014, 0.014, 0.04, RED, 0.27, 0.02, 0.06);
      // giáp chân vàng và giày vàng mũi cong
      for (const lg of [k.LL, k.LR]) {
        put(lg.knee, M(G.cyl(0.088, 0.08, 0.24, 12), GD, { outline: true }), 0, -0.33, 0);
        put(lg.knee, M(G.tor(0.088, 0.012, 12), RED), 0, -0.22, 0, Math.PI / 2);
        k.sph(lg.knee, 0.05, GDL, 0, -0.3, 0.08, false).scale.set(1, 1.2, 0.5);
        k.sph(lg.knee, 0.07, GD, 0, -0.46, 0.14).scale.set(1.1, 0.7, 1.2);
      }
    },
  },
  // Zed: ninja bóng tối – mũ giáp kín đen có mào lưỡi dao, khe mắt đỏ rực, giáp ngực nhiều lớp viền đỏ, giáp vai gai nhọn, khăn đỏ quanh hông
  // Alistar Bò Sữa: bò trắng đốm đen to lớn, đầu bò mõm hồng đeo khoen vàng, sừng cong, vòng cổ da đeo chuông bò, móng guốc đen, đuôi chùm
  alistar: {
    spec: () => base('#f4f2ee', '#f4f2ee', '#2a2420', { skin: '#f4f2ee', sleeve: '#f4f2ee', sleeveShort: true, leg: '#f4f2ee', shin: '#f4f2ee', noFace: true, noHair: true, noEars: true, scale: 1.22 }),
    dress(k) {
      const WH = '#f4f2ee', BK = '#1c1a1e', PK = '#f2a6b8', PK2 = '#d97890', HORN = '#efe2c2', GO = '#e8b83a', GO2 = '#9a7420', HOOF = '#2a2420', LEA = '#7a3a24', tp = k.tp, hh = k.hh;
      muscles(k, WH, { bulk: 1.32, line: '170,160,160', hi: '255,255,255', noShorts: true });
      const spot = (par, r, x, y, z, sx = 1.2, sy = 1, sz = 0.35) => { const q = k.sph(par, r, BK, x, y, z, false); q.scale.set(sx, sy, sz); return q; };
      // đầu bò: mõm hồng to, lỗ mũi, khoen vàng, mắt tròn, lông mày dữ, tai bò, sừng cong
      k.sph(hh, 0.29, WH, 0, 0.0, 0.0).scale.set(1.02, 0.98, 1.0);
      const snout = k.sph(hh, 0.17, PK, 0, -0.11, 0.22); snout.scale.set(1.25, 0.82, 0.85);
      for (const s of [-1, 1]) { k.sph(hh, 0.032, PK2, s * 0.065, -0.095, 0.36, false).scale.set(1, 1.3, 0.6); }
      k.tor(hh, 0.055, 0.013, GO, 0, -0.17, 0.355, 0.25, 0, 0);
      for (const s of [-1, 1]) {
        k.sph(hh, 0.05, '#ffffff', s * 0.105, 0.07, 0.235, false);
        k.sph(hh, 0.03, BK, s * 0.105, 0.07, 0.275, false);
        k.sph(hh, 0.009, '#ffffff', s * 0.095, 0.082, 0.302, false);
        k.box(hh, 0.1, 0.022, 0.02, BK, s * 0.105, 0.14, 0.26, 0, 0, s * -0.3);
        const ear = k.sph(hh, 0.1, WH, s * 0.33, 0.06, -0.02); ear.scale.set(1.3, 0.45, 0.75); ear.rotation.z = s * -0.35;
        const inner = k.sph(hh, 0.07, PK, s * 0.345, 0.055, 0.01, false); inner.scale.set(1.2, 0.3, 0.6); inner.rotation.z = s * -0.35;
        k.cone(hh, 0.06, 0.2, HORN, s * 0.25, 0.22, 0.0, 0, 0, s * -1.05);
        k.cone(hh, 0.04, 0.16, HORN, s * 0.36, 0.33, 0.0, 0, 0, s * -0.25);
      }
      spot(hh, 0.11, 0.13, 0.17, 0.19, 1.1, 0.9, 0.45);
      spot(hh, 0.09, -0.17, 0.08, -0.2, 1.0, 1.0, 0.5);
      // đốm đen trên thân, lưng, tay, chân
      spot(tp, 0.1, 0.09, 0.47, 0.125); spot(tp, 0.08, -0.1, 0.26, 0.12); spot(tp, 0.12, -0.06, 0.45, -0.13); spot(tp, 0.09, 0.1, 0.2, -0.12);
      for (const [a, s] of [[k.L, -1], [k.R, 1]]) {
        const q = k.sph(a.sh, 0.07, BK, s * 0.03, -0.14, 0.055, false); q.scale.set(0.9, 1.3, 0.5);
        put(a.el, M(G.cyl(0.08, 0.09, 0.11, 12), HOOF, { outline: true }), 0, -0.3, 0); // móng guốc ở nắm tay
      }
      for (const lg of [k.LL, k.LR]) { if (lg && lg.hip) { const q = k.sph(lg.hip, 0.08, BK, 0.03, -0.2, 0.07, false); q.scale.set(1, 1.3, 0.5); } }
      // vòng cổ da + chuông bò vàng
      k.tor(tp, 0.155, 0.028, LEA, 0, 0.62, 0.0, Math.PI / 2 - 0.3, 0, 0);
      k.box(tp, 0.04, 0.05, 0.03, GO, 0, 0.58, 0.16, 0, 0, 0, true);
      k.cyl(tp, 0.055, 0.085, 0.11, GO, 0, 0.5, 0.175);
      k.tor(tp, 0.085, 0.012, GO2, 0, 0.445, 0.175, Math.PI / 2, 0, 0);
      k.sph(tp, 0.022, GO2, 0, 0.435, 0.175, false);
      // bụng hồng, đuôi chùm đen
      const belly = k.sph(k.body, 0.12, PK, 0, -0.05, 0.12, false); belly.scale.set(1.2, 0.7, 0.4);
      k.cyl(k.body, 0.016, 0.012, 0.42, WH, 0, -0.18, -0.24, 0.55, 0, 0);
      k.sph(k.body, 0.05, BK, 0, -0.36, -0.36).scale.set(0.8, 1.4, 0.8);
    },
  },
  zed: {
    spec: () => base('#24242c', '#1c1c22', '#141418', { skin: '#24242c', sleeve: '#2e2e38', leg: '#1c1c22', shin: '#2e2e38', noFace: true, noHair: true, noEars: true, scale: 1.06 }),
    dress(k) {
      const DK = '#1e1e26', ST = '#3a3c48', ST2 = '#5a5e6c', RED = '#c81e28', tp = k.tp, hh = k.hh;
      const glowR = (par, geo, x, y, z, rx = 0, ry = 0, rz = 0) => put(par, M(geo, '#ff3a3a', { emissive: '#ff1a1a', outline: false }), x, y, z, rx, ry, rz);
      // mũ giáp kín
      k.sph(hh, 0.298, DK, 0, 0.01, -0.01).scale.set(1, 1.02, 0.96);
      k.box(hh, 0.3, 0.12, 0.09, ST, 0, -0.12, 0.215, 0.15, 0, 0, true);            // ốp hàm thép
      k.box(hh, 0.24, 0.018, 0.03, RED, 0, -0.06, 0.262, 0.15, 0, 0, true);
      for (const s of [-1, 1]) {
        glowR(hh, G.box(0.11, 0.026, 0.012), s * 0.075, 0.04, 0.288, 0, 0, s * 0.3); // khe mắt đỏ xếch
        k.box(hh, 0.13, 0.04, 0.03, ST, s * 0.08, 0.085, 0.268, 0, 0, s * 0.3, true); // gờ mày
        // sừng lưỡi dao hai bên vuốt ra sau
        const hn = new THREE.Group(); put(hh, hn, s * 0.24, 0.1, 0.02, 0, 0, 0); hn.rotation.set(-0.9, s * 0.25, s * -0.55);
        put(hn, M(G.cone(0.06, 0.55, 4), ST2, { outline: true }), 0, 0.26, 0);
        put(hn, M(G.cone(0.025, 0.4, 4), RED, { outline: false }), 0, 0.27, 0.035);
      }
      // mào lưỡi dao giữa đỉnh đầu
      for (let i = 0; i < 3; i++) k.box(hh, 0.035, 0.14 + i * 0.04, 0.16, i === 1 ? RED : ST2, 0, 0.29 - i * 0.03, 0.1 - i * 0.14, -0.35 - i * 0.35, 0, 0, true);
      // giáp ngực nhiều lớp, viền đỏ, ngọc đỏ giữa ngực
      for (const s of [-1, 1]) { k.box(tp, 0.17, 0.16, 0.06, ST, s * 0.09, 0.46, 0.1, -0.05, s * 0.2, 0, true); k.box(tp, 0.15, 0.016, 0.012, RED, s * 0.09, 0.385, 0.13, -0.05, s * 0.2, 0); }
      glowR(tp, G.box(0.06, 0.06, 0.02), 0, 0.5, 0.14, 0, 0, Math.PI / 4);
      for (let i = 0; i < 3; i++) k.box(tp, 0.2 - i * 0.012, 0.05, 0.03, i % 2 ? ST : DK, 0, 0.3 - i * 0.065, 0.11, -0.04, 0, 0, true);
      k.tor(tp, 0.13, 0.03, ST, 0, 0.63, 0, Math.PI / 2);
      // giáp vai nhiều lớp có gai
      for (const a of [k.L, k.R]) {
        put(a.sh, M(G.sph(0.15, 12, 8), ST, { outline: true }), 0, 0.03, 0).scale.set(1.2, 0.7, 1.15);
        put(a.sh, M(G.sph(0.13, 12, 8), DK, { outline: true }), 0, -0.06, 0).scale.set(1.2, 0.6, 1.1);
        for (const z of [-0.06, 0.06]) put(a.sh, M(G.cone(0.035, 0.2, 4), ST2, { outline: true }), 0, 0.15, z);
        put(a.sh, M(G.tor(0.12, 0.014, 14), RED), 0, -0.02, 0, Math.PI / 2);
        // giáp cẳng tay thép (nơi gắn lưỡi dao)
        put(a.el, M(G.cyl(0.078, 0.068, 0.24, 10), ST, { outline: true }), 0, -0.13, 0);
        put(a.el, M(G.tor(0.078, 0.012, 12), RED), 0, -0.03, 0, Math.PI / 2);
      }
      // đai + khăn đỏ thắt hông, vạt giáp trước/sau
      k.belt(ST, 0.06, 0.06, 1.14); k.belt(RED, 0.05, 0.0, 1.13);
      k.box(k.body, 0.16, 0.3, 0.02, DK, 0, -0.18, 0.15, -0.06, 0, 0, true); k.box(k.body, 0.16, 0.02, 0.022, RED, 0, -0.33, 0.158, -0.06, 0, 0, true);
      k.box(k.body, 0.2, 0.32, 0.02, DK, 0, -0.18, -0.15, 0.06, 0, 0, true);
      k.box(k.body, 0.07, 0.36, 0.015, RED, 0.12, -0.2, 0.13, -0.04, 0, 0.12, true); // đuôi khăn đỏ buông
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.sph(0.075, 10, 8), ST, { outline: true }), 0, 0, 0.07).scale.set(1, 1.1, 0.7); put(lg.knee, M(G.cyl(0.09, 0.08, 0.2, 10), ST, { outline: true }), 0, -0.22, 0); }
    },
  },
  // Lee Sin: nhà sư mù cởi trần, băng bịt mắt đỏ thắt nút sau gáy có hai đuôi vải dài, tay và cổ chân quấn vải, quần xanh đậm thắt đai đỏ, chuỗi tràng hạt
  leesin: {
    spec: () => base('#e0a882', '#f2efe6', '#d9a63a', { skin: '#e0a882', sleeve: '#e0a882', sleeveShort: true, leg: '#f2efe6', shin: '#f2efe6', scale: 1.1 }),
    dress(k) {
      // Tuyệt Thế Võ Thần: cởi trần cơ bắp cuồn cuộn, giáp vai – găng vàng, quần trắng viền vàng, băng bịt mắt vàng
      const skin = '#e0a882', GO = '#e0b030', GO2 = '#a87a1e', WH = '#f2efe6', tp = k.tp, hh = k.hh;
      muscles(k, skin, { bulk: 1.28, line: '120,60,40', hi: '240,190,150', noShorts: true });
      // băng bịt mắt vàng + hai đuôi vải trắng viền vàng
      k.tor(hh, 0.279, 0.05, GO, 0, 0.035, 0, Math.PI / 2, 0, 0).scale.set(0.96, 1, 1);
      k.box(hh, 0.3, 0.085, 0.02, GO, 0, 0.035, 0.27, 0, 0, 0, true);
      k.sph(hh, 0.03, '#fff6c0', 0, 0.035, 0.285, false).scale.set(1.2, 1, 0.5); // ngọc giữa trán
      k.sph(hh, 0.055, GO2, 0, 0.04, -0.29).scale.set(1.3, 0.9, 0.8);
      for (const s of [-1, 1]) k.box(hh, 0.06, 0.4, 0.016, WH, s * 0.05, -0.15, -0.3, 0.18, 0, s * 0.16, true);
      // vòng cổ vàng
      k.tor(tp, 0.15, 0.02, GO, 0, 0.62, 0.0, Math.PI / 2 - 0.35, 0, 0);
      // giáp vai vàng nhọn + vòng cánh tay
      for (const a of [k.L, k.R]) {
        put(a.sh, M(G.sph(0.14, 12, 8), GO, { outline: true }), 0, 0.02, 0).scale.set(1.15, 0.6, 1.05);
        put(a.sh, M(G.cone ? G.cone(0.05, 0.16, 6) : G.cyl(0.0, 0.05, 0.16, 6), GO2), 0, 0.13, 0);
        put(a.sh, M(G.tor(0.1, 0.018, 14), GO), 0, -0.19, 0, Math.PI / 2);
        // găng tay vàng ôm cẳng tay xuống nắm đấm
        put(a.el, M(G.cyl(0.082, 0.07, 0.22, 12), GO, { outline: true }), 0, -0.13, 0);
        put(a.el, M(G.tor(0.084, 0.012, 14), GO2), 0, -0.04, 0, Math.PI / 2);
        put(a.hand, M(G.sph(0.092, 12, 9), GO, { outline: true }), 0, 0, 0);
      }
      // đai lưng vàng + dải buông trước bụng
      k.belt(GO, 0.1, 0.055, 1.15);
      k.sph(k.body, 0.05, '#fff6c0', 0, 0, 0.17, false).scale.set(1.3, 1.3, 0.5);
      k.box(k.body, 0.12, 0.42, 0.02, WH, 0.0, -0.22, 0.16, -0.05, 0, 0, true); k.box(k.body, 0.12, 0.04, 0.022, GO, 0, -0.42, 0.162, -0.05, 0, 0, true);
      for (const lg of [k.LL, k.LR]) {
        put(lg.knee, M(G.cyl(0.115, 0.1, 0.18, 12), WH, { outline: true }), 0, -0.06, 0); // ống quần rộng
        put(lg.knee, M(G.tor(0.105, 0.014, 14), GO), 0, -0.16, 0, Math.PI / 2);
        put(lg.knee, M(G.sph(0.07, 10, 8), GO, { outline: true }), 0, 0.0, 0.07).scale.set(1, 1, 0.6); // giáp gối vàng
      }
    },
  },
  // Akaza: da nhợt có hoa văn xanh đậm, tóc hồng ngắn, áo gile hồng tím không tay, quần trắng rộng, thắt lưng thừng, chân trần
  // Akaza (theo bản thiết kế): thân cơ bắp da xám nhạt phủ sọc xanh chàm, áo gilê ngắn đỏ hồng (sau lưng hoa văn chữ 凵 đen),
  // đai thừng xanh có tua, quần thụng trắng ngang bắp chân, chân trần đeo vòng hạt đỏ, đầu ngón tay xanh chàm
  akaza: {
    spec: () => base('#dbd7e4', '#f0eee8', '#dbd7e4', { skin: '#dbd7e4', sleeve: '#dbd7e4', sleeveShort: true, leg: '#f0eee8', shin: '#dbd7e4', scale: 1.04 }),
    dress(k) {
      const SK = '#dbd7e4', INK = '#26357a', VEST = '#a83a5a', VEST2 = '#7a2440', ROPE = '#4a7ab0', tp = k.tp;
      muscles(k, SK, { bulk: 1.12, line: '90,90,120', hi: '250,250,255', noShorts: true });
      // sọc xanh chàm trên thân: hàng ngang ở ngực/bụng, sọc dọc giữa
      for (const [y, w] of [[0.5, 0.15], [0.4, 0.17], [0.3, 0.2], [0.2, 0.22], [0.1, 0.2]]) for (const s2 of [-1, 1]) k.box(tp, w / 2, 0.018, 0.01, INK, s2 * w / 4 + s2 * 0.015, y, 0.15 + (y > 0.35 ? 0.01 : 0));
      k.box(tp, 0.022, 0.55, 0.01, INK, 0, 0.32, 0.152); for (const [y, r] of [[0.64, 0.088], [0.685, 0.082]]) k.tor(tp, r, 0.009, INK, 0, y, 0, Math.PI / 2); // sọc giữa thân, sọc quanh cổ
      for (const y of [0.45, 0.3, 0.15]) k.box(tp, 0.36, 0.018, 0.01, INK, 0, y, -0.152);
      for (const a of [k.L, k.R]) { for (const y of [-0.08, -0.17, -0.26]) put(a.sh, M(G.tor(0.088, 0.012, 16), INK), 0, y, 0, Math.PI / 2); for (const y of [-0.05, -0.13, -0.21]) put(a.el, M(G.tor(0.075, 0.011, 16), INK), 0, y, 0, Math.PI / 2);
        put(a.hand, M(G.sph(0.078, 12, 9), INK, { outline: true }), 0, -0.03, 0.01).scale.set(1, 0.8, 1); } // đầu ngón tay xanh chàm
      // áo gilê ngắn mở ngực
      for (const s2 of [-1, 1]) { k.box(tp, 0.1, 0.34, 0.03, VEST, s2 * 0.15, 0.44, 0.13, 0, 0, s2 * 0.06, true); k.box(tp, 0.012, 0.34, 0.034, VEST2, s2 * 0.1, 0.44, 0.132, 0, 0, s2 * 0.06); k.sph(tp, 0.085, VEST, s2 * 0.2, 0.57, 0).scale.set(1.1, 0.55, 1.15); }
      k.box(tp, 0.44, 0.36, 0.03, VEST, 0, 0.44, -0.15, 0, 0, 0, true);
      k.box(tp, 0.03, 0.2, 0.01, BLACK, -0.09, 0.44, -0.168); k.box(tp, 0.03, 0.2, 0.01, BLACK, 0.09, 0.44, -0.168); k.box(tp, 0.21, 0.03, 0.01, BLACK, 0, 0.35, -0.168); // hoa văn sau lưng
      k.box(tp, 0.03, 0.12, 0.01, BLACK, -0.035, 0.46, -0.168); k.box(tp, 0.03, 0.12, 0.01, BLACK, 0.035, 0.46, -0.168);
      // đai thừng xanh, nút thắt và tua
      k.belt(ROPE, 0.05, 0.05, 1.16); k.belt('#6a9ad0', 0.02, 0.075, 1.18);
      k.sph(k.body, 0.035, ROPE, 0.0, 0.04, k.br * 0.88 + 0.03);
      for (const s2 of [-1, 1]) { k.box(k.body, 0.016, 0.16, 0.016, ROPE, s2 * 0.035, -0.06, k.br * 0.88 + 0.04, 0, 0, s2 * 0.1); k.cone(k.body, 0.025, 0.07, ROPE, s2 * 0.043, -0.17, k.br * 0.88 + 0.04, Math.PI, 0, 0, 6); }
      // quần thụng trắng phồng tới bắp chân; cổ chân đeo vòng hạt đỏ
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.sph(0.125, 14, 10), '#f0eee8', { outline: true }), 0, -0.24, 0.015).scale.set(1.12, 1.7, 1.0);
        put(lg.knee, M(G.sph(0.12, 14, 10), '#f0eee8', { outline: true }), 0, -0.06, 0).scale.set(1.15, 1.3, 1.15);
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; put(lg.knee, M(G.sph(0.022, 8, 6), '#c8304a'), Math.sin(a) * 0.07, -0.36, Math.cos(a) * 0.07); }
      }
    },
  },
  // Anh Bảy: áo đấu đỏ sọc ngang đỏ sẫm số 7, quần đỏ sẫm, tất đỏ, giày vàng, băng đội trưởng
  bossbay: {
    spec: () => base('#d0142e', '#7a0a1c', '#e0b020', { skin: '#d9a37e', sleeve: '#d0142e', leg: '#7a0a1c', shin: '#b80c26', noHair: true, noFace: true, head: 'bay', scale: 1.08 }),
    dress(k) {
      const skin = '#d9a37e', tp = k.tp;
      bayHead(k, skin);
      for (let i = 0; i < 6; i++) { const y = 0.06 + i * 0.095, t = y / 0.6, r = (k.f ? 0.125 : 0.16) * (1 - t) + (k.f ? 0.17 : 0.21) * t + 0.004; put(tp, M(new THREE.CylinderGeometry(r, r, 0.035, 28, 1, true), '#8a0a1e', { side: THREE.DoubleSide }), 0, y, 0).scale.z = 0.64; }
      const plane = (tex, w, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = ry; tp.add(m); return m; };
      plane(numTex(7, '#ffffff'), 0.3, 0, 0.36, -0.142, Math.PI);   // số 7 sau lưng
      plane(numTex(7, '#ffffff'), 0.1, -0.07, 0.42, 0.137, 0);     // số 7 nhỏ trước ngực
      put(tp, M(new THREE.TorusGeometry(0.1, 0.012, 8, 24, Math.PI), '#5a0612'), 0, 0.6, 0.06, Math.PI / 2 + 0.3, 0, Math.PI); // cổ áo
      put(k.L.sh, M(G.cyl(0.066, 0.066, 0.07, 14), '#ffd23a', { outline: true }), 0, -0.12, 0); // băng đội trưởng
      k.wrist('#ffffff', -0.24, 0.05);
    },
  },
  // Tú Sena (cầm gậy bóng chày): hoodie đen viền hồng neon, chữ SENA trước ngực, tai nghe gaming đeo cổ, quần jogger đen, giày trắng.
  // Bộ đồ DJ (ẩn sẵn, bật khi đánh DJ): cởi trần, khoác bộ cánh tiên Krixi – cánh bướm xanh hồng, vòng hoa trên đầu, váy lá, vòng tay hoa
  tusena: {
    spec: () => base('#e2b08e', '#1c1c24', '#f4f4f8', { skin: '#e2b08e', sleeve: '#e2b08e', leg: '#1c1c24', shin: '#1c1c24', noHair: true, noFace: true, head: 'tusena', scale: 1.06 }),
    dress(k) {
      const skin = '#e2b08e', HO = '#1a1a22', HO2 = '#26262f', PK = '#ff3ac8', tp = k.tp, shirt = [], fairy = [], wings = [];
      const S_ = (o) => { shirt.push(o); return o; }, F_ = (o) => { fairy.push(o); return o; };
      tusenaHead(k, skin);
      // da trần bên dưới: rãnh cơ ngực – bụng (chỉ lộ ra khi cởi áo)
      const skinLines = new THREE.Mesh(new THREE.CylinderGeometry(0.212, k.br + 0.002, 0.6, 32, 1, true, -1.3, 2.6), new THREE.MeshBasicMaterial({ map: muscleTexture('130,70,50'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
      skinLines.scale.z = 0.64; skinLines.renderOrder = 2; put(tp, skinLines, 0, 0.3, 0);
      // ---- hoodie
      S_(put(tp, M(new THREE.CylinderGeometry(0.226, k.br + 0.018, 0.62, 28), HO, { outline: true, ot: 1.03 }), 0, 0.3, 0)).scale.z = 0.68;
      S_(put(tp, M(G.sph(0.13, 14, 10), HO2, { outline: true }), 0, 0.6, -0.14)).scale.set(1.5, 0.8, 0.9);                       // mũ trùm sau gáy
      S_(put(tp, M(G.tor(0.11, 0.022, 24), HO2, { outline: false }), 0, 0.62, 0.01, Math.PI / 2));                             // cổ áo
      for (const s of [-1, 1]) S_(put(tp, M(G.cyl(0.008, 0.008, 0.16, 6), '#f4f4f8', { outline: false }), s * 0.04, 0.52, 0.15, 0.1)); // dây rút
      S_(put(tp, M(G.box(0.24, 0.09, 0.02), HO2, { outline: true }), 0, 0.18, 0.14, -0.08));                                         // túi trước
      S_(put(k.body, M(G.cyl(k.br * 1.2, k.br * 1.2, 0.06, 18), PK, { outline: false, emissive: '#a0206a' }), 0, 0.02, 0)).scale.z = 0.73; // viền gấu neon
      const logo = canvasTex(256, 96, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ff3ac8'; g.font = 'bold 74px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SENA', w / 2, h / 2 + 4); });
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false })); lp.position.set(0, 0.43, 0.153); lp.rotation.x = -0.12; S_(tp.add(lp) && lp);
      for (const a of [k.L, k.R]) {
        S_(put(a.sh, M(G.cyl(0.088, 0.08, 0.3, 12), HO, { outline: true }), 0, -0.13, 0));
        S_(put(a.sh, M(G.sph(0.095, 12, 9), HO, { outline: true }), 0, -0.01, 0));
        S_(put(a.el, M(G.cyl(0.078, 0.072, 0.22, 12), HO, { outline: true }), 0, -0.1, 0));
        S_(put(a.el, M(G.cyl(0.074, 0.074, 0.04, 12), PK, { outline: false, emissive: '#a0206a' }), 0, -0.22, 0));
      }
      // tai nghe gaming đeo cổ (giữ cả khi DJ)
      put(tp, M(G.tor(0.12, 0.016, 24, Math.PI * 1.3), '#2a2a32', { outline: false }), 0, 0.66, 0.0, Math.PI / 2, 0, Math.PI * 0.85);
      for (const s of [-1, 1]) { put(tp, M(G.cyl(0.05, 0.05, 0.035, 14), '#2a2a32', { outline: true }), s * 0.12, 0.62, 0.06, 0, 0, Math.PI / 2); put(tp, M(G.cyl(0.035, 0.035, 0.038, 14), PK, { outline: false, emissive: PK }), s * 0.122, 0.62, 0.06, 0, 0, Math.PI / 2); }
      // ---- bộ cánh tiên Krixi (ẩn)
      const WG = ['#7ae8ff', '#ff8ad8'];
      const wingGeo = (w, h, up) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w * 0.3, h * up, w * 0.9, h * (up + 0.2), w, h * up * 0.6); s.bezierCurveTo(w * 1.05, 0, w * 0.6, -h * 0.25, 0, 0); return new THREE.ShapeGeometry(s, 14); };
      for (const s of [-1, 1]) {
        const wp = new THREE.Group(); wp.position.set(s * 0.04, 0.42, -0.16); tp.add(wp); F_(wp);
        const inner = new THREE.Group(); inner.scale.x = s; wp.add(inner);
        [[0.62, 0.55, 0.9, WG[0], 0.2], [0.46, 0.4, -0.6, WG[1], -0.35]].forEach(([w, h, up, col, rz]) => {
          const mesh = new THREE.Mesh(wingGeo(w, h, up), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
          mesh.rotation.z = rz; inner.add(mesh);
          const rim = new THREE.Mesh(wingGeo(w * 1.04, h * 1.04, up), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })); rim.rotation.z = rz; rim.position.z = -0.002; inner.add(rim);
        });
        wp.userData.s = s; wings.push(wp);
      }
      // vòng hoa trên đầu + 2 râu tiên
      const crown = new THREE.Group(); put(k.hh, crown, 0, 0.17, 0, -0.15); F_(crown);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put(crown, M(G.sph(0.034, 8, 6), i % 3 === 0 ? '#ffd23a' : i % 2 ? '#ff8ad8' : '#7ae8ff', { outline: false, emissive: i % 3 === 0 ? '#a07a10' : undefined }), Math.sin(a) * 0.27, 0, Math.cos(a) * 0.25); }
      for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; put(crown, M(G.sph(0.03, 8, 6), '#5ad86a', { outline: false }), Math.sin(a) * 0.27, -0.01, Math.cos(a) * 0.25).scale.set(1.6, 0.5, 1); }
      for (const s of [-1, 1]) { put(crown, M(G.cyl(0.006, 0.006, 0.22, 5), '#2a6a3a', { outline: false }), s * 0.08, 0.11, 0.1, 0.4, 0, -s * 0.35); put(crown, M(G.sph(0.03, 8, 6), '#ffd23a', { outline: false, emissive: '#c09010' }), s * 0.12, 0.21, 0.14); }
      // váy lá xanh + dây lưng hoa
      const skirt = new THREE.Group(); put(k.body, skirt, 0, -0.02, 0); F_(skirt);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const lf = put(skirt, M(G.cone(0.06, 0.3, 4), i % 2 ? '#3ac86a' : '#7ae86a', { outline: true, ot: 1.06 }), Math.sin(a) * k.br * 1.15, -0.13, Math.cos(a) * k.br * 0.85, Math.PI + Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25); lf.scale.z = 0.35; lf.rotation.y = a; }
      put(skirt, M(G.cyl(k.br * 1.2, k.br * 1.2, 0.05, 18), '#ff8ad8', { outline: true }), 0, 0.02, 0).scale.z = 0.75;
      for (const a of [k.L, k.R]) { const br = new THREE.Group(); put(a.el, br, 0, -0.2, 0); F_(br); for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; put(br, M(G.sph(0.022, 6, 5), i % 2 ? '#ff8ad8' : '#ffd23a', { outline: false }), Math.sin(t) * 0.07, 0, Math.cos(t) * 0.07); } }
      for (const o of fairy) o.visible = false;
      k.fighter.tsOutfit = { shirt, fairy, wings };
    },
  },
  // Thor – thần sấm: giáp sẫm khắc hoa văn, vai giáp bạc, áo choàng đỏ, tay trần cơ bắp, râu vàng
  thor: { // Thor Bắc Âu (theo bản thiết kế): áo giáp vảy thép, áo choàng lông, giáp vai chim quạ, đai da chéo, thắt lưng vàng, tay giáp rune, bốt da, áo choàng đỏ rách
    spec: () => base('#3a3d46', '#2a2b30', '#3a2616', { skin: '#f0c4a0', sleeve: '#f0c4a0', sleeveShort: true, leg: '#2a2b30', shin: '#4a3220', scale: 1.12 }),
    dress(k) {
      const tp = k.tp, body = k.body, br = k.br, ST = '#8a929e', ST2 = '#5f6672', FUR = '#7a6850', FUR2 = '#9a8868', LE = '#4a2e1c', LE2 = '#6a4426', GO = '#d9ae4a', BEARD = '#a85f26', GLOW = '#8ad8ff';
      // áo choàng đỏ rách (nhiều mảnh so le dưới gấu)
      k.cape('#7a1620', 0.54, 1.0, 0.1); k.cape('#5e1018', 0.44, 1.1, 0.04);
      for (let i = 0; i < 5; i++) k.box(tp, 0.09, 0.2 + (i % 3) * 0.08, 0.02, i % 2 ? '#7a1620' : '#5e1018', -0.21 + i * 0.105, -0.5 - (i % 3) * 0.04, -0.215, 0.1, 0, (i - 2) * 0.1);
      // áo giáp vảy: tấm vảy thép xếp hàng trên ngực và vạt dưới
      const rows = [[0.5, 6], [0.43, 5], [0.36, 6], [0.29, 5], [0.22, 6]];
      for (const [y, n] of rows) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.062; k.box(tp, 0.052, 0.05, 0.018, ST2, x, y, 0.134, 0, 0, 0.78, true); k.box(tp, 0.03, 0.03, 0.02, ST, x, y + 0.004, 0.14, 0, 0, 0.78); }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) k.box(body, 0.06, 0.06, 0.02, ST2, (i - 1.5) * 0.085 + j * 0.04, -0.12 - j * 0.07, br * 0.72 + 0.03, 0, 0, 0.78, true);  // vạt giáp dưới
      // áo choàng lông quanh vai + viền lông ở eo và khuỷu
      put(tp, M(G.tor(0.17, 0.075, 16), FUR, { outline: true, ot: 1.08 }), 0, 0.6, -0.02, Math.PI / 2 + 0.15).scale.set(1.25, 1, 1);
      for (const s of [-1, 1]) { k.sph(tp, 0.1, FUR2, s * 0.16, 0.63, 0.06).scale.set(1.2, 0.8, 1.1); k.sph(tp, 0.085, FUR, s * 0.08, 0.66, -0.05); }
      put(body, M(G.cyl(br * 1.2, br * 1.2, 0.07, 14), FUR, { outline: true }), 0, 0.1, 0).scale.z = 0.76;
      // giáp vai thép nhiều lớp + đầu chim quạ
      for (const s of [-1, 1]) {
        k.sph(tp, 0.125, ST, s * k.sx, 0.6, 0).scale.set(1.25, 0.6, 1.15); k.sph(tp, 0.115, ST2, s * (k.sx + 0.02), 0.54, 0).scale.set(1.2, 0.45, 1.1); k.sph(tp, 0.1, ST, s * (k.sx + 0.03), 0.48, 0).scale.set(1.1, 0.4, 1.05);
        k.sph(tp, 0.05, ST, s * (k.sx - 0.03), 0.7, 0.05); k.cone(tp, 0.03, 0.12, ST2, s * (k.sx - 0.03), 0.7, 0.14, Math.PI / 2, 0, 0, 5);  // đầu & mỏ quạ
        k.sph(tp, 0.012, '#9ad8ff', s * (k.sx - 0.01), 0.72, 0.1, false);
      }
      // đai da chéo ngực + huy hiệu vàng + dây tết râu
      k.box(tp, 0.05, 0.5, 0.03, LE, 0.02, 0.4, 0.158, 0, 0, 0.62, true); k.box(tp, 0.05, 0.5, 0.03, LE, -0.02, 0.4, 0.162, 0, 0, -0.62, true);
      k.box(tp, 0.012, 0.46, 0.034, LE2, 0.02, 0.4, 0.165, 0, 0, 0.62); k.box(tp, 0.012, 0.46, 0.034, LE2, -0.02, 0.4, 0.169, 0, 0, -0.62);
      for (const s of [-1, 1]) put(tp, M(G.cyl(0.05, 0.05, 0.02, 14), GO, { outline: true }), s * 0.12, 0.58, 0.14, Math.PI / 2);
      // thắt lưng da to bản + khoá vàng hoa văn
      k.belt(LE, 0.09, 0.03, 1.2); k.belt(LE2, 0.02, 0.07, 1.21);
      k.box(body, 0.15, 0.1, 0.03, GO, 0, 0.03, br * 0.75 + 0.03, 0, 0, 0, true); k.box(body, 0.09, 0.05, 0.034, '#b88a2a', 0, 0.03, br * 0.75 + 0.04);
      k.box(body, 0.06, 0.3, 0.025, LE, 0.14, -0.15, br * 0.75 + 0.02, 0, 0, 0.1, true);
      // giáp tay thép khắc rune + viền lông khuỷu
      for (const a of [k.L, k.R]) {
        put(a.el, M(G.cyl(0.082, 0.07, 0.26, 12), ST, { outline: true }), 0, -0.14, 0); k.box(a.el, 0.012, 0.2, 0.012, GLOW, 0, -0.14, 0.085); k.box(a.el, 0.06, 0.012, 0.012, GLOW, 0, -0.1, 0.085);
        put(a.el, M(G.tor(0.082, 0.016, 12), LE, { outline: false }), 0, -0.03, 0, Math.PI / 2); put(a.el, M(G.tor(0.082, 0.016, 12), LE, { outline: false }), 0, -0.26, 0, Math.PI / 2);
        put(a.sh, M(G.tor(0.088, 0.03, 12), FUR, { outline: true }), 0, -0.26, 0, Math.PI / 2);
        put(a.sh, M(G.tor(0.09, 0.016, 12), LE2, { outline: false }), 0, -0.14, 0, Math.PI / 2);
      }
      // chân: giáp đầu gối thép, ống bốt da quấn dây, mũi thép
      for (const lg of [k.LL, k.LR]) {
        put(lg.knee, M(G.sph(0.1, 12, 9), ST, { outline: true }), 0, 0.02, 0.07).scale.set(1.1, 1, 0.55);
        put(lg.knee, M(G.cyl(0.115, 0.1, 0.34, 14), LE, { outline: true }), 0, -0.2, 0);
        for (const y of [-0.12, -0.22, -0.32]) put(lg.knee, M(G.tor(0.114, 0.012, 12), LE2, { outline: false }), 0, y, 0, Math.PI / 2);
        put(lg.knee, M(G.cyl(0.125, 0.115, 0.07, 14), LE2, { outline: true }), 0, 0.0, 0);
        k.box(lg.knee, 0.13, 0.08, 0.1, ST, 0, -0.44, 0.1, 0, 0, 0, true);
      }
      // râu đỏ đồng bện hai bím, ria mép
      k.sph(k.hh, 0.17, BEARD, 0, -0.17, 0.09).scale.set(1.12, 0.95, 0.8); k.sph(k.hh, 0.075, BEARD, 0, -0.07, 0.235).scale.set(1.7, 0.35, 0.55);
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.sph(k.hh, 0.036, i % 2 ? '#c27a34' : BEARD, s * (0.06 + i * 0.012), -0.3 - i * 0.07, 0.17); put(k.hh, M(G.sph(0.03, 8, 6), GO, { outline: false }), s * 0.1, -0.56, 0.17); }
      put(k.hh, M(G.tor(0.285, 0.02, 14), LE, { outline: false }), 0, 0.12, 0, Math.PI / 2).scale.set(0.96, 1, 1);   // dây buộc trán
    },
  },
  // K'Sante: cởi trần 6 múi cơ cuồn cuộn, giáp vai vàng nhiều lớp, đai chéo ngực, thắt lưng ngọc lam, khố trắng, quấn tay vàng
  ksante: {
    spec: () => base('#6a3d27', '#efe6d2', '#3a2a1e', { skin: '#6a3d27', sleeve: '#6a3d27', sleeveShort: true, noHair: true, noFace: true, head: 'ksante', leg: '#6a3d27', shin: '#6a3d27',
      skirt: { c: '#efe6d2', r0: 0.19, r1: 0.29, h: 0.42, y: -0.16 } }),
    dress(k) {
      const skin = '#6a3d27', GO = '#d9a63a', GO2 = '#a87a1e', TE = '#3ae0c0', tp = k.tp;
      ksanteHead(k, skin);
      muscles(k, skin, { bulk: 1.3, line: '28,12,6', hi: '200,140,105', noShorts: true });
      // cơ thêm cho dáng đô: cầu vai dày, ngực nở, bắp chân to
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.09, 14, 10), skin, { outline: true, ot: 1.05 }), s * 0.12, 0.64, -0.02).scale.set(1.5, 0.75, 1.1); // cơ thang
        put((s < 0 ? k.LR : k.LL).knee, M(G.sph(0.085, 12, 9), skin, { outline: true }), 0, -0.13, -0.02).scale.set(1, 1.6, 1);
      }
      for (const s of [-1, 1]) { // giáp vai vàng 3 lớp + viền ngọc
        const sh = (s < 0 ? k.R : k.L).sh;
        put(sh, M(G.sph(0.17, 14, 10), GO, { outline: true }), 0, 0.06, 0).scale.set(1.15, 0.62, 1.12);
        put(sh, M(G.sph(0.15, 14, 10), GO2, { outline: true }), 0, -0.01, 0).scale.set(1.2, 0.55, 1.1);
        put(sh, M(G.tor(0.15, 0.012, 20), TE, { emissive: TE, outline: false }), 0, 0.02, 0, Math.PI / 2).scale.set(1.2, 1.1, 1);
        put(sh, M(G.cone(0.035, 0.12, 6), GO, { outline: true }), 0, 0.15, 0, 0, 0, -s * 0.3);
      }
      // đai da chéo ngực + huy hiệu vàng
      k.box(tp, 0.07, 0.7, 0.03, '#3a2216', 0.0, 0.33, 0.135, 0, 0, 0.72, true);
      k.box(tp, 0.04, 0.68, 0.034, GO, 0.0, 0.33, 0.14, 0, 0, 0.72, false);
      put(tp, M(G.cyl(0.055, 0.055, 0.03, 6), GO, { outline: true }), -0.07, 0.43, 0.16, Math.PI / 2); k.sph(tp, 0.025, TE, -0.07, 0.43, 0.18, false);
      // thắt lưng ngọc lam + khoá vàng + vạt trước
      k.belt(TE, 0.1, 0.05, 1.2); k.belt(GO, 0.025, 0.105, 1.22); k.belt(GO, 0.025, -0.005, 1.22);
      k.box(k.body, 0.14, 0.1, 0.03, GO, 0, 0.05, 0.15, 0, 0, 0, true); k.sph(k.body, 0.03, TE, 0, 0.05, 0.17, false);
      k.box(k.body, 0.18, 0.4, 0.02, TE, 0, -0.2, 0.175, -0.06, 0, 0, true);
      k.box(k.body, 0.18, 0.04, 0.025, GO, 0, -0.38, 0.19, -0.06, 0, 0, false);
      // vòng vàng bắp tay + quấn cẳng tay
      for (const a of [k.L, k.R]) { put(a.sh, M(G.tor(0.088, 0.014, 16), GO), 0, -0.2, 0, Math.PI / 2); put(a.sh, M(G.tor(0.088, 0.008, 16), TE, { emissive: TE }), 0, -0.225, 0, Math.PI / 2); }
      k.wrist(GO, -0.21, 0.13);
      for (const lg of [k.LL, k.LR]) put(lg.knee, M(G.cyl(0.07, 0.065, 0.14, 12), GO, { outline: true }), 0, -0.36, 0); // bảo vệ cổ chân
    },
  },
  // Thanos: Titan tím cơ bắp cuồn cuộn, giáp ngực xanh – vàng, vai nhọn vàng, thắt lưng vàng, tấm che hông xanh, Găng tay Vô Cực phát sáng 6 viên đá
  thanos: {
    spec: () => base('#2a3a8a', '#262c66', '#b8902a', { skin: '#9a6aa4', sleeve: '#9a6aa4', sleeveShort: true, noHair: true, noFace: true, head: 'thanos', leg: '#262c66', shin: '#b8902a', scale: 1.06 }),
    dress(k) {
      const skin = '#9a6aa4', GO = '#d9a63a', GO2 = '#a87a1e', BL = '#2a3a8a', BL2 = '#1c2670', tp = k.tp;
      thanosHead(k, skin);
      muscles(k, skin, { bulk: 1.6, line: '50,18,70', hi: '205,155,215', noShorts: true });
      for (const a of [k.L, k.R]) { // tay to cuồn cuộn: cơ tam đầu, bắp tay, cẳng tay phình
        put(a.sh, M(G.sph(0.115, 14, 10), skin, { outline: true, ot: 1.05 }), 0, -0.1, 0).scale.set(1.15, 1.5, 1.1);
        put(a.sh, M(G.sph(0.105, 14, 10), skin, { outline: true, ot: 1.05 }), 0, -0.17, 0.045).scale.set(1.05, 1.15, 1.0); // cơ nhị đầu nổi
        put(a.el, M(G.sph(0.1, 14, 10), skin, { outline: true, ot: 1.05 }), 0, -0.09, 0).scale.set(1.1, 1.5, 1.1);
        put(a.el, M(G.sph(0.08, 12, 9), skin, { outline: false }), 0.0, -0.03, 0.04).scale.set(1.0, 1.2, 0.9);
      }
      put(tp, M(G.sph(0.15, 16, 12), skin, { outline: false }), 0, 0.56, 0).scale.set(2.0, 0.55, 1.0);   // cơ cầu vai – cổ dày
      for (const s of [-1, 1]) { put(tp, M(G.sph(0.11, 14, 10), skin, { outline: true, ot: 1.05 }), s * 0.17, 0.4, -0.01).scale.set(0.9, 1.9, 1.0); put(tp, M(G.sph(0.13, 14, 10), skin, { outline: false }), s * 0.1, 0.5, 0.06).scale.set(1.2, 0.8, 0.6); }
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.1, 14, 10), skin, { outline: true, ot: 1.05 }), s * 0.12, 0.64, -0.02).scale.set(1.6, 0.8, 1.15);   // cơ thang
        put((s < 0 ? k.LR : k.LL).knee, M(G.sph(0.09, 12, 9), skin, { outline: true }), 0, -0.13, -0.02).scale.set(1, 1.6, 1); // bắp chân
      }
      // giáp ngực: yếm xanh có viền vàng, hai mảng ngực nổi, mặt thoi vàng giữa ngực
      put(tp, M(G.cyl(0.222, 0.175, 0.34, 18), BL, { outline: true, ot: 1.04 }), 0, 0.43, 0).scale.z = 0.7;
      for (const s of [-1, 1]) put(tp, M(G.sph(0.105, 14, 10), BL2, { outline: true, ot: 1.05 }), s * 0.085, 0.47, 0.085).scale.set(1.0, 0.7, 0.55);
      put(tp, M(G.tor(0.205, 0.016, 24), GO, { outline: true }), 0, 0.6, 0, Math.PI / 2).scale.y = 0.72; // viền cổ vàng
      put(tp, M(G.tor(0.18, 0.014, 24), GO, { outline: true }), 0, 0.27, 0, Math.PI / 2).scale.y = 0.72; // viền gấu giáp
      k.box(tp, 0.07, 0.12, 0.03, GO, 0, 0.44, 0.158, 0, 0, Math.PI / 4, true); k.sph(tp, 0.022, '#c8a0ff', 0, 0.44, 0.178, false);
      for (const s of [-1, 1]) { // dây đeo vàng qua vai
        k.box(tp, 0.04, 0.3, 0.02, GO, s * 0.13, 0.5, 0.15, 0, 0, -s * 0.25, true);
        // giáp vai vàng – xanh có gai
        const sh = (s < 0 ? k.R : k.L).sh;
        put(sh, M(G.sph(0.2, 14, 10), GO, { outline: true }), 0, 0.07, 0).scale.set(1.2, 0.66, 1.15);
        put(sh, M(G.sph(0.17, 14, 10), BL, { outline: true }), 0, 0.02, 0).scale.set(1.2, 0.6, 1.1);
        put(sh, M(G.cone(0.05, 0.2, 6), GO, { outline: true }), s * 0.04, 0.17, 0, 0, 0, -s * 0.5);
        put(sh, M(G.cone(0.04, 0.15, 6), GO2, { outline: true }), s * -0.05, 0.14, 0.08, 0.5, 0, -s * 0.2);
      }
      // thắt lưng vàng + mặt đai + tấm che hông xanh viền vàng
      k.belt(GO, 0.1, 0.055, 1.22); k.belt(GO2, 0.02, 0.1, 1.24);
      k.box(k.body, 0.16, 0.12, 0.035, GO, 0, 0.05, 0.155, 0, 0, 0, true); k.sph(k.body, 0.03, '#c8a0ff', 0, 0.05, 0.178, false);
      k.box(k.body, 0.2, 0.4, 0.025, BL, 0, -0.22, 0.18, -0.05, 0, 0, true); k.box(k.body, 0.2, 0.035, 0.03, GO, 0, -0.41, 0.19, -0.05, 0, 0, false);
      for (const s of [-1, 1]) { k.box(k.body, 0.12, 0.34, 0.025, BL2, s * 0.17, -0.2, 0.12, -0.05, 0, s * 0.12, true); k.box(k.body, 0.12, 0.03, 0.03, GO, s * 0.18, -0.38, 0.125, -0.05, 0, s * 0.12, false); }
      // vòng vàng bắp tay + bảo vệ cẳng chân vàng
      for (const a of [k.L, k.R]) { put(a.sh, M(G.tor(0.095, 0.016, 16), GO), 0, -0.2, 0, Math.PI / 2); }
      for (const lg of [k.LL, k.LR]) { put(lg.knee, M(G.cyl(0.08, 0.07, 0.2, 12), GO, { outline: true }), 0, -0.34, 0); put(lg.knee, M(G.sph(0.08, 10, 8), GO, { outline: true }), 0, -0.04, 0.04).scale.set(1, 0.9, 0.8); }
      k.wrist(GO, -0.21, 0.14);
      // Găng tay Vô Cực (tay trái): bao tay vàng, mu bàn tay lục giác, 6 viên đá phát sáng
      const hand = k.L.hand, stones = [], SC = ['#ffd23a', '#b04aff', '#3a8aff', '#ff2a3a', '#ff8a1a', '#3aff6a']; // Mind, Power, Space, Reality, Soul, Time
      put(hand, M(G.sph(0.115, 14, 10), GO, { outline: true, ot: 1.05 }), 0, -0.01, 0).scale.set(1.15, 1.05, 1.15);
      put(hand, M(G.cyl(0.115, 0.1, 0.16, 12), GO, { outline: true }), 0, 0.12, 0);
      put(hand, M(G.tor(0.112, 0.014, 16), GO2, { outline: true }), 0, 0.2, 0, Math.PI / 2);
      for (const s of [-1, 1]) put(hand, M(G.cone(0.025, 0.1, 5), GO, { outline: true }), s * 0.1, 0.19, 0, 0, 0, -s * 0.5); // gai cổ tay
      const pos = [[-0.075, 0.04, 0.11], [-0.025, 0.05, 0.125], [0.025, 0.05, 0.125], [0.075, 0.04, 0.11], [0, 0.11, 0.115], [0.12, -0.02, 0.05]];
      pos.forEach(([x, y, z], i) => {
        put(hand, M(G.tor(0.034, 0.008, 6, 12), GO2, { outline: false }), x, y, z, 0.1, 0, 0);
        const st = put(hand, new THREE.Mesh(G.sph(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: SC[i] })), x, y, z);
        const halo = put(hand, new THREE.Mesh(G.sph(0.056, 10, 8), new THREE.MeshBasicMaterial({ color: SC[i], transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })), x, y, z);
        stones.push({ st, halo });
      });
      k.fighter.stones = stones;
    },
  },
  // Kẻ Hủy Diệt Giấc Mơ: dáng cao, croptop đen viền hồng khoe eo, váy xoè đỏ hồng ngắn, dây xích vàng ngang eo, giày cao gót
  emiu: {
    spec: () => base('#f6d2bc', '#c81e4a', '#16121a', { skin: '#f6d2bc', sleeve: '#f6d2bc', leg: '#f6d2bc', shin: '#f6d2bc', noHair: true, noFace: true, head: 'emiu', scale: 1.06,
      skirt: { c: '#c81e4a', r0: 0.15, r1: 0.32, h: 0.4, y: -0.14 } }),
    dress(k) {
      const skin = '#f6d2bc', TOP = '#1a1218', PINK = '#ff6aa8', SK = '#c81e4a', GD = '#e7c24b', tp = k.tp;
      emiuHead(k, skin);
      const rAt = (y) => (k.br + (0.17 - k.br) * (y / 0.6)); // bán kính thân theo độ cao
      // croptop ôm ngực, để hở eo và rốn
      put(tp, M(G.cyl(rAt(0.56) + 0.01, rAt(0.36) + 0.01, 0.2, 18), TOP, { outline: true, ot: 1.04 }), 0, 0.46, 0).scale.z = 0.68;
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.084, 14, 10), TOP, { outline: true, ot: 1.05 }), s * 0.068, 0.445, 0.062).scale.set(1, 0.9, 0.95); // vòng 1
        k.box(tp, 0.022, 0.14, 0.012, TOP, s * 0.085, 0.585, 0.06, -0.35, 0, s * 0.12); // dây áo
        k.box(tp, 0.022, 0.12, 0.012, TOP, s * 0.085, 0.57, -0.07, 0.35, 0, s * 0.12);
      }
      put(tp, M(G.tor(rAt(0.36) + 0.012, 0.012, 24), PINK), 0, 0.36, 0, Math.PI / 2).scale.y = 0.69; // viền croptop
      k.sph(tp, 0.012, PINK, 0, 0.42, 0.13, false);
      k.sph(tp, 0.008, '#b07a68', 0, 0.2, rAt(0.2) * 0.64 + 0.003, false).scale.set(0.8, 1.4, 0.5); // rốn
      // dây xích vàng ngang eo + mặt dây hồng
      put(tp, M(G.tor(rAt(0.13) + 0.006, 0.005, 26), GD), 0, 0.13, 0, Math.PI / 2 + 0.08).scale.y = 0.68;
      k.sph(tp, 0.014, PINK, 0, 0.105, rAt(0.11) * 0.66 + 0.01, false);
      put(tp, M(G.tor(0.06, 0.012, 16), '#111014'), 0, 0.66, 0, Math.PI / 2); // vòng cổ choker
      k.sph(tp, 0.014, GD, 0, 0.64, 0.06, false);
      // hông nở, váy xoè có viền ren hồng
      put(k.body, M(G.sph(0.16, 16, 12), SK, { outline: true, ot: 1.04 }), 0, -0.07, -0.005).scale.set(1.2, 0.72, 0.9);
      put(k.body, M(G.sph(0.13, 14, 10), SK, { outline: true, ot: 1.04 }), 0, -0.1, -0.055).scale.set(1.25, 0.85, 0.95); // vòng 3
      put(k.body, M(G.tor(0.318, 0.014, 30), PINK), 0, -0.335, 0, Math.PI / 2).scale.y = 0.9;
      put(k.body, M(G.tor(0.16, 0.016, 24), '#8a1030'), 0, 0.055, 0, Math.PI / 2).scale.y = 0.75; // cạp váy
      k.box(k.body, 0.03, 0.03, 0.02, GD, 0.1, 0.05, 0.12, 0, 0, Math.PI / 4);
      // vòng tay, giày cao gót đen đế đỏ
      put(k.L.hand, M(G.tor(0.06, 0.012, 14), GD), 0, 0.07, 0, Math.PI / 2);
      for (const lg of [k.LL, k.LR]) { k.box(lg.knee, 0.03, 0.09, 0.03, '#16121a', 0, -0.44, -0.095, 0.15); k.box(lg.knee, 0.13, 0.01, 0.272, '#d0101a', 0, -0.482, 0.05); k.tor(lg.knee, 0.05, 0.008, '#16121a', 0, -0.36, 0, Math.PI / 2); }
    },
  },
  dancer_0: dancer(0), dancer_1: dancer(1), dancer_2: dancer(2), dancer_3: dancer(3), dancer_4: dancer(4), sec_pen: secretary('pen'), sec_book: secretary('book'), sec_bottle: secretary('bottle'),
  // Gojo Satoru: đồng phục cao chuyên đen cổ đứng, cúc xoắn vàng, bịt mắt đen, tóc trắng dựng
  gojo: {
    spec: () => base('#181a26', '#181a26', '#0c0c12', { skin: '#f6dccb' }),
    dress(k) {
      const U = '#181a26';
      k.cyl(k.tp, 0.115, 0.13, 0.2, U, 0, 0.68, 0); // cổ áo đứng cao
      k.tor(k.tp, 0.03, 0.012, '#e7b94b', 0.0, 0.66, 0.128, 0, 0, 0); // cúc xoắn vàng
      k.box(k.tp, 0.012, 0.5, 0.012, '#2a2d3c', 0.03, 0.36, 0.137);
      for (let i = 0; i < 4; i++) k.sph(k.tp, 0.014, '#2a2d3c', 0.05, 0.52 - i * 0.12, 0.137, false);
      k.belt('#10111a', 0.06, 0.04, 1.12); k.skirt(U, 0.17, 0.2, 0.16, -0.06);
      k.cyl(k.hh, 0.29, 0.29, 0.11, '#0e0e14', 0, 0.03, 0.0); // bịt mắt đen
      k.box(k.hh, 0.1, 0.06, 0.03, '#0e0e14', 0, 0.03, -0.3, 0.2, 0, 0, true); // nút buộc sau gáy
    },
  },
  bossthuan: {
    spec: () => base('#262a38', '#262a38', '#121216', { skin: '#c79277', noHair: true, noFace: true, head: 'thuan' }),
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
  anhdat: {
    spec: () => base('#ecb99d', '#1b1b22', '#eceef4', { skin: '#ecb99d', sleeve: '#ecb99d', noHair: true, noFace: true, scale: 1.08, head: 'dat' }),
    dress(k) {
      const skin = '#ecb99d';
      datHead(k, skin); muscles(k, skin);
      k.belt('#f4f4f8', 0.035, 0.085, 1.05); k.belt('#101016', 0.07, 0.035, 1.12); k.box(k.body, 0.06, 0.045, 0.016, '#ff7a2a', 0, 0.035, 0.137, 0, 0, 0, true);
      k.wrist('#101016', -0.262, 0.07);
    },
  },
  anhtien: {
    spec: () => base('#f2f2f4', '#2a2c36', '#1c1c22', { skin: '#c98c6a', sleeveShort: true, noHair: true, noFace: true, head: 'tien' }),
    dress(k) {
      const skin = '#c98c6a', COL = '#9aa0aa';
      tienHead(k, skin);
      // áo polo trắng: cổ bẻ vải xám hoa văn, khoá kéo ngắn, nẹp ngang ngực
      put(k.tp, M(new THREE.CylinderGeometry(0.1, 0.13, 0.07, 20, 1, true, 0.6, Math.PI * 2 - 1.2), COL, { side: THREE.DoubleSide, outline: true }), 0, 0.625, -0.005);
      for (const s of [-1, 1]) { k.box(k.tp, 0.06, 0.075, 0.014, COL, s * 0.06, 0.58, 0.142, -0.2, s * 0.3, -s * 0.38, true); k.box(k.tp, 0.04, 0.005, 0.016, '#6e737c', s * 0.062, 0.584, 0.15, -0.2, 0, -s * 0.38); }
      k.box(k.tp, 0.012, 0.2, 0.012, '#c8ccd4', 0, 0.45, 0.146, -0.04); k.box(k.tp, 0.022, 0.035, 0.014, '#9aa0aa', 0, 0.36, 0.148);
      k.box(k.tp, 0.36, 0.012, 0.012, '#dcdce2', 0, 0.2, 0.132, -0.04);
      k.belt('#1a1a20', 0.06, 0.05, 1.12);
      // bình rượu cầm tay trái (luôn dựng đứng)
      const jug = new THREE.Group(); put(k.L.hand, jug, 0, 0, 0); k.fighter.upright = jug;
      const p = (r0, r1, h, col, y) => put(jug, M(G.cyl(r0, r1, h, 12), col, { outline: true, ot: 1.07 }), 0, y, 0.075);
      p(0.05, 0.055, 0.13, '#7a3c12', 0.03); p(0.052, 0.056, 0.05, '#f2e2b8', 0.02); p(0.022, 0.03, 0.07, '#8a4a1a', 0.12); p(0.024, 0.024, 0.02, '#c81f33', 0.165);
    },
  },
  anhhue: {
    spec: () => base('#e9e6e1', '#2b3346', '#eceae6', { skin: '#cd9678', noHair: true, noFace: true, head: 'hue' }),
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
  // Anh Hoàng: đồ thể thao Yonex – áo xanh navy phối xanh chuối, cổ polo trắng, quần short, tất trắng, giày cầu lông, vợt cầm tay trái
  anhhoang: {
    spec: () => base('#1d2b6e', '#1d2b6e', '#f4f4f8', { skin: '#f0c8a8', sleeveShort: true, shin: '#f0c8a8', noHair: true, noFace: true, head: 'hoang' }),
    dress(k) {
      const skin = '#f0c8a8', LIME = '#c8e632', W = '#f4f4f8', NAVY = '#1d2b6e', tp = k.tp;
      hoangHead(k, skin);
      // cổ polo trắng + nẹp cúc
      put(tp, M(new THREE.CylinderGeometry(0.1, 0.13, 0.07, 20, 1, true, 0.6, Math.PI * 2 - 1.2), W, { side: THREE.DoubleSide, outline: true }), 0, 0.625, -0.005);
      for (const s of [-1, 1]) k.box(tp, 0.06, 0.075, 0.014, W, s * 0.06, 0.58, 0.142, -0.2, s * 0.3, -s * 0.38, true);
      k.box(tp, 0.03, 0.14, 0.01, W, 0, 0.5, 0.14, -0.05); for (const y of [0.53, 0.47]) k.sph(tp, 0.009, NAVY, 0, y, 0.147, false);
      // mảng xanh chuối hai bên sườn và vai, sọc trắng chéo
      for (const s of [-1, 1]) {
        k.box(tp, 0.03, 0.5, 0.2, LIME, s * 0.2, 0.3, 0, 0, 0, -s * 0.08);
        k.box(tp, 0.14, 0.022, 0.012, W, s * 0.1, 0.25, 0.128, -0.04, 0, s * 0.35);
        k.box(tp, 0.14, 0.022, 0.012, LIME, s * 0.11, 0.21, 0.126, -0.04, 0, s * 0.35);
        put(s < 0 ? k.R.sh : k.L.sh, M(G.cyl(0.07, 0.072, 0.05, 12), LIME, { outline: true }), 0, -0.23, 0); // viền tay áo
      }
      const logo = new THREE.Mesh(G.plane(0.15, 0.0375), new THREE.MeshBasicMaterial({ map: yonexLogo(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      put(tp, logo, 0.045, 0.42, 0.134); logo.rotation.x = -0.05; logo.renderOrder = 2;
      // quần short: viền xanh chuối, tất trắng cao cổ
      for (const lg of [k.LL, k.LR]) { put(lg.hip, M(G.cyl(0.098, 0.105, 0.3, 14), NAVY, { outline: true }), 0, -0.14, 0); k.box(lg.hip, 0.02, 0.3, 0.2, LIME, 0, -0.14, 0); k.cyl(lg.knee, 0.07, 0.068, 0.16, W, 0, -0.34, 0); k.box(lg.knee, 0.135, 0.03, 0.275, LIME, 0, -0.47, 0.05); }
      k.belt(NAVY, 0.06, 0.04, 1.1);
      k.wrist(W, -0.24, 0.06); // băng cổ tay
      // vợt cầu lông cầm tay trái
      const r = badmintonRacket(); put(k.L.hand, r, 0, -0.02, 0.03, 0.3, 0, 0);
    },
  },
  anhquoc: {
    spec: () => base('#1f2748', '#1c2038', '#15161c', { skin: '#e9ae90', noHair: true, noFace: true, scale: 1.04, head: 'quoc' }),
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
  /* ---------- Son Goku (theo bản thiết kế nhân vật): võ phục cam cổ chữ V, áo lót xanh tay ngắn, đai xanh thắt nút, cổ tay xanh, quần cam thùng thình, bốt xanh viền đỏ buộc dây thừng ---------- */
  orangegi: {
    spec: () => base('#ee7a1c', '#ee7a1c', '#243f86', { sleeve: '#243f86', sleeveShort: true, leg: '#ee7a1c', shin: '#243f86', head: 'goku' }),
    dress(k) {
      const OR = '#ee7a1c', OR2 = '#c85a14', BL = '#243f86', BL2 = '#34549e', RD = '#c4302a', ROPE = '#c8a868', tp = k.tp, body = k.body, br = k.br;
      const kanji = (ch) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f2ead2'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#2a2018'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#1a1410'; g.font = 'bold 84px "Noto Sans CJK JP","Yu Gothic","MS Gothic",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
      // áo lót xanh cổ tròn lộ ra ở cổ chữ V
      k.box(tp, 0.2, 0.26, 0.03, BL, 0, 0.5, 0.125, 0, 0, 0, true); put(tp, M(G.tor(0.1, 0.04, 14), BL, { outline: true }), 0, 0.64, 0.01, Math.PI / 2);
      // võ phục cam: hai vạt chéo tạo cổ chữ V, vai tròn
      for (const s of [-1, 1]) {
        k.box(tp, 0.17, 0.46, 0.045, OR, s * 0.105, 0.36, 0.14, 0, 0, -s * 0.3, true);
        k.box(tp, 0.012, 0.4, 0.05, OR2, s * 0.06, 0.4, 0.142, 0, 0, -s * 0.3);                                                                  // nếp áo
        put(tp, M(G.sph(0.105, 12, 9), OR, { outline: true }), s * k.sx, 0.58, 0).scale.set(1.15, 0.75, 1);
      }
      k.box(tp, 0.44, 0.5, 0.04, OR, 0, 0.34, -0.14, 0, 0, 0, true);
      // huy hiệu chữ "Ngộ" trước ngực trái và chữ "Qui" sau lưng
      const em = (ch, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), new THREE.MeshBasicMaterial({ map: kanji(ch) })); m.position.set(x, y, z); m.rotation.y = ry; tp.add(m); };
      em('悟', -0.1, 0.3, 0.165, 0); em('亀', 0, 0.36, -0.162, Math.PI);
      // đai lưng xanh quấn dày, nút thắt lệch trái, hai đuôi dải buông xuống
      k.belt(BL, 0.12, 0.07, 1.2); k.belt(BL2, 0.03, 0.115, 1.205);
      k.sph(body, 0.06, BL, 0.1, 0.07, br * 0.74 + 0.04).scale.set(1.2, 1, 0.8);
      k.box(body, 0.085, 0.4, 0.025, BL, 0.1, -0.2, br * 0.74 + 0.04, 0, 0, 0.08, true); k.box(body, 0.075, 0.32, 0.025, BL2, 0.17, -0.17, br * 0.74 + 0.035, 0, 0, -0.12, true);
      // cổ tay xanh
      k.wrist(BL, -0.21, 0.1);
      // quần cam thùng thình bó vào cổ chân; bốt xanh cao viền đỏ, buộc dây thừng
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.cyl(0.14, 0.15, 0.42, 14), OR, { outline: true }), 0, -0.2, 0);
        put(lg.knee, M(G.cyl(0.15, 0.125, 0.22, 14), OR, { outline: true }), 0, -0.04, 0);
        k.box(lg.knee, 0.02, 0.18, 0.02, OR2, 0.04, -0.04, 0.14);
        put(lg.knee, M(G.cyl(0.108, 0.1, 0.24, 14), BL, { outline: true }), 0, -0.3, 0);
        put(lg.knee, M(G.tor(0.11, 0.014, 14), RD, { outline: false }), 0, -0.17, 0, Math.PI / 2);
        k.box(lg.knee, 0.02, 0.2, 0.02, RD, 0, -0.3, 0.108);
        put(lg.knee, M(G.tor(0.1, 0.013, 12), ROPE, { outline: false }), 0, -0.38, 0, Math.PI / 2);
      }
    },
  },
  /* ---------- Black Goku: võ phục xám than cổ chữ V, áo lót đen, đai đỏ thắt nút, quần xám, bốt trắng Kaioshin,
     khuyên Potara xanh lục tai trái, Nhẫn Thời Gian xanh lục ngón trỏ tay phải ---------- */
  // ---- Goku SSJ4 (theo ảnh): ngực bụng trần săn chắc, lông đỏ hồng phủ vai – tay – sườn – lưng, đuôi dài; khăn đỏ rách quấn hông,
  // đai vải xanh buông hai đuôi, quần xám đen thùng thình, bao cổ tay và bốt xanh
  gokussj4: {
    spec: () => base('#c4184e', '#2e2a30', '#2a6ab8', { sleeve: '#c4184e', leg: '#2e2a30', shin: '#2e2a30', skin: '#f2c8a0', scale: 1.08, head: 'goku' }),
    dress(k) {
      const SK = '#f2c8a0', SK2 = '#d8a078', FUR = '#c4184e', FUR2 = '#98103a', RD = '#c22028', RD2 = '#8e141c', BL = '#3a8ad8', BL2 = '#2660a8', PT = '#2e2a30', tp = k.tp, body = k.body, br = k.br;
      const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = { outline: true }) => put(par, M(g, c, o), x, y, z, rx, ry, rz);
      const tuft = (par, c, x, y, z, rx, rz, h = 0.1, r = 0.028) => put(par, M(G.cone(r, h, 5), c, { outline: true, ot: 1.08 }), x, y, z, rx, 0, rz); // chỏm lông
      P(tp, G.cyl(0.075, 0.092, 0.12, 12), SK, 0, 0.63, 0);
      P(tp, G.cyl(0.25, 0.175, 0.52, 20), FUR, 0, 0.32, 0, 0, 0, 0, { outline: true, ot: 1.04 }).scale.z = 0.7;
      P(tp, G.sph(0.25, 18, 12), FUR, 0, 0.565, -0.045).scale.set(0.98, 0.28, 0.55); // lưng trên bo tròn
      { // mảng da trần trước ngực bụng: lưới dán sát mặt trụ thân, hở hình chữ V xuống tới đai
        const ROWS = 14, COLS = 18, pos = [], idx = [];
        for (let i = 0; i <= ROWS; i++) {
          const u = i / ROWS, y = 0.07 + u * 0.5, r = 0.175 + ((y - 0.06) / 0.52) * 0.075 + 0.006, half = 0.34 + Math.sin(Math.min(1, u * 1.1) * Math.PI / 2) * 0.62;
          for (let j = 0; j <= COLS; j++) { const a = -half + (2 * half * j) / COLS; pos.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.7 + 0.003); }
        }
        for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { const a = i * (COLS + 1) + j, b = a + COLS + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        put(tp, M(geo, SK, { outline: false, side: THREE.DoubleSide, cast: false }), 0, 0, 0);
      }
      for (const s of [-1, 1]) {
        P(tp, G.sph(0.11, 16, 12), SK, s * 0.078, 0.475, 0.138, 0, 0, s * 0.08, { outline: false }).scale.set(1.18, 0.66, 0.34); // cơ ngực phẳng, liền giữa
        put(tp, M(G.box(0.13, 0.008, 0.006), SK2, { outline: false, cast: false }), s * 0.075, 0.402, 0.176, 0, s * 0.22, s * 0.14); // bóng dưới cơ ngực
        put(tp, M(G.box(0.008, 0.2, 0.006), SK2, { outline: false, cast: false }), s * 0.092, 0.2, 0.148, 0, s * 0.45, s * 0.1); // rãnh bên bụng
        for (let r = 0; r < 3; r++) P(tp, G.sph(0.035, 10, 8), SK, s * 0.042, 0.14 + r * 0.066, 0.127 + r * 0.008, 0, 0, 0, { outline: true, ot: 1.07 }).scale.set(1.15, 0.85, 0.42); // bụng sáu múi
        P(tp, G.sph(0.1, 12, 9), FUR, s * 0.165, 0.6, -0.02).scale.set(1.25, 0.75, 1.05); // cầu vai lông
        for (let i = 0; i < 5; i++) tuft(tp, i % 2 ? FUR : FUR2, s * (0.215 - i * 0.014), 0.5 - i * 0.085, 0.02, 0.1, -s * 1.9, 0.11); // lông chỉa ở sườn
        for (let i = 0; i < 3; i++) tuft(tp, FUR, s * (0.1 + i * 0.07), 0.62 - i * 0.02, 0.07, 0.9, -s * (0.5 + i * 0.35), 0.1); // lông quanh cổ vai
      }
      for (let i = 0; i < 9; i++) tuft(tp, i % 2 ? FUR : FUR2, ((i % 3) - 1) * 0.11, 0.54 - Math.floor(i / 3) * 0.14, -0.165, -2.3, 0, 0.13, 0.038); // lông lưng
      for (const a of [k.L, k.R]) {
        const s = a === k.L ? 1 : -1;
        P(a.sh, G.sph(0.102, 14, 11), FUR, 0, -0.01, 0).scale.set(1.18, 1, 1.12);
        P(a.sh, G.sph(0.082, 14, 11), FUR, 0, -0.15, 0.02).scale.set(1.05, 1.4, 1.05);
        P(a.el, G.sph(0.07, 12, 9), FUR, 0, -0.09, 0.005).scale.set(1.08, 1.55, 1.08);
        for (let i = 0; i < 4; i++) { tuft(a.sh, i % 2 ? FUR : FUR2, s * 0.09, -0.03 - i * 0.06, -0.02, -0.4, -s * 2.0, 0.11); tuft(a.el, i % 2 ? FUR : FUR2, s * 0.055, -0.02 - i * 0.042, -0.03, -0.5, -s * 2.3, 0.09, 0.024); }
        P(a.el, G.cyl(0.068, 0.064, 0.1, 14), BL, 0, -0.22, 0);
        P(a.el, G.tor(0.068, 0.01, 16), BL2, 0, -0.175, 0, Math.PI / 2, 0, 0, { outline: false });
        P(a.hand, G.sph(0.064, 10, 8), SK2, 0, 0, 0);
      }
      // khăn đỏ rách quấn hông: vành trụ + các mảnh nhọn tơi tả rủ xuống và chìa lên sườn
      P(body, G.cyl(br * 1.24, br * 1.38, 0.17, 20), RD, 0, -0.03, 0).scale.z = 0.76;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2, r = br * 1.36, len = 0.09 + ((i * 29) % 5) * 0.028;
        put(body, M(G.cone(0.055, len, 4), i % 2 ? RD : RD2, { outline: true, ot: 1.06 }), Math.sin(a) * r, -0.11 - len / 2, Math.cos(a) * r * 0.76, Math.PI, a, 0).scale.z = 0.4;
      }
      for (const s of [-1, 1]) { put(tp, M(G.cone(0.06, 0.2, 4), RD, { outline: true, ot: 1.06 }), s * 0.17, 0.12, 0.07, 0, 0, -s * 0.35).scale.z = 0.4; }
      // đai vải xanh: hai vòng, nút thắt giữa, hai đuôi dài
      k.belt(BL, 0.075, 0.055, 1.3); k.belt(BL2, 0.02, 0.02, 1.33);
      k.sph(body, 0.055, BL, 0.02, 0.05, br * 0.98).scale.set(1.2, 0.95, 0.75);
      k.box(body, 0.072, 0.34, 0.024, BL, 0.0, -0.16, br * 1.06, -0.05, 0, -0.1, true); k.box(body, 0.062, 0.27, 0.022, BL2, 0.085, -0.13, br * 1.02, -0.05, 0, 0.18, true);
      // quần thùng thình, bốt xanh quấn
      for (const lg of [k.LL, k.LR]) {
        P(lg.hip, G.cyl(0.125, 0.145, 0.42, 14), PT, 0, -0.22, 0);
        P(lg.knee, G.cyl(0.145, 0.085, 0.27, 14), PT, 0, -0.08, 0);
        P(lg.knee, G.cyl(0.086, 0.078, 0.2, 14), BL, 0, -0.31, 0);
        for (const y of [-0.24, -0.29, -0.34]) P(lg.knee, G.tor(0.086, 0.011, 16), BL2, 0, y, 0, Math.PI / 2, 0, 0, { outline: false });
        P(lg.knee, G.box(0.135, 0.078, 0.14), BL, 0, -0.442, 0.075);
      }
      // đuôi lông xù: cong từ thắt lưng ra sau, vắt sang một bên rồi vểnh lên, chóp bo tròn
      const path = new THREE.CatmullRomCurve3([[0, -0.01, -0.11], [0.12, -0.2, -0.3], [0.34, -0.44, -0.33], [0.54, -0.4, -0.22], [0.62, -0.2, -0.12], [0.58, -0.02, -0.1]].map((v) => new THREE.Vector3(...v)));
      P(body, new THREE.TubeGeometry(path, 40, 0.048, 10), FUR, 0, 0, 0);
      const tip = path.getPoint(1);
      P(body, G.sph(0.06, 12, 9), FUR, tip.x, tip.y, tip.z);
      const up = new THREE.Vector3(0, 1, 0);
      for (let i = 2; i <= 13; i++) { // chỏm lông dọc đuôi, ngả về phía chóp
        const u = i / 13, q = path.getPoint(u), t = path.getTangent(u), side = new THREE.Vector3().crossVectors(t, up).normalize().applyAxisAngle(t, i * 2.4);
        const d = side.addScaledVector(t, 1.2).normalize(), m = P(body, G.cone(0.028, 0.11, 5), i % 2 ? FUR : FUR2, q.x + d.x * 0.055, q.y + d.y * 0.055, q.z + d.z * 0.055);
        m.quaternion.setFromUnitVectors(up, d);
      }
    },
  },
  // ---- Jiren (theo ảnh): cao lớn, cơ bắp khổng lồ, vai rộng eo thon, đứng khoanh tay; đầu to trọc xám nhạt không tai, bộ đồ bó đen;
  // vai và hai tay đỏ, mảng đỏ chữ V quấn quanh bụng, găng trắng dài loe cổ, bốt trắng mũi nhọn
  jiren: {
    spec: () => base('#22222a', '#22222a', '#e8e4ee', { sleeve: '#d01c28', leg: '#22222a', shin: '#22222a', skin: '#dcd6e0', scale: 1.24, head: 'jiren', noHair: true, noEars: true }),
    dress(k) {
      const SK = '#dcd6e0', BK = '#22222a', BK2 = '#30303c', RD = '#d01c28', RD2 = '#a8101c', WH = '#eeeaf4', tp = k.tp, body = k.body, F = k.fighter;
      const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = { outline: true }) => put(par, M(g, c, o), x, y, z, rx, ry, rz);
      // chân dài hơn, hai vai và hai hông dang rộng
      F.bodyY = 1.04; k.L.sh.position.x = 0.375; k.R.sh.position.x = -0.375; k.LL.hip.position.x = 0.135; k.LR.hip.position.x = -0.135; k.LL.hip.scale.y = k.LR.hip.scale.y = 1.1;
      k.hh.parent.scale.setScalar(0.72); // đầu nhỏ lại so với thân
      F.stillPose = { R: [-1.37, 0.43, 0.67, -0.69, 0.44], L: [-1.15, -0.43, -0.56, -0.59, -0.47] }; // đứng yên khoanh tay trước ngực: [vai x, y, z, khuỷu x, z]
      put(k.hh, M(G.sph(0.278, 22, 16), SK, { outline: true, ot: 1.03, soft: true }), 0, 0.075, -0.03); // chỏm sọ to
      P(tp, G.cyl(0.095, 0.15, 0.15, 16), SK, 0, 0.66, -0.005); // cổ bạnh
      // thân chữ V đồ sộ
      P(tp, G.cyl(0.315, 0.165, 0.56, 22), BK, 0, 0.34, 0, 0, 0, 0, { outline: true, ot: 1.035 }).scale.z = 0.66;
      P(tp, G.sph(0.31, 20, 12), BK, 0, 0.6, -0.04).scale.set(1.02, 0.3, 0.55); // lưng trên bo tròn
      for (const s of [-1, 1]) {
        P(tp, G.sph(0.158, 18, 13), BK2, s * 0.13, 0.485, 0.155, 0, 0, s * 0.16, { outline: true, ot: 1.025 }).scale.set(1.14, 0.76, 0.5); // cơ ngực khổng lồ
        P(tp, G.sph(0.13, 14, 11), RD, s * 0.185, 0.655, -0.025, 0, 0, -s * 0.45).scale.set(1.5, 0.7, 1.05);                        // cơ cầu vai dốc
        P(tp, G.sph(0.15, 14, 11), BK, s * 0.225, 0.39, -0.03, 0, 0, -s * 0.28, { outline: true, ot: 1.025 }).scale.set(0.62, 1.35, 0.95); // cơ xô
      }
      // mảng đỏ chữ V ôm quanh bụng: lưới dán sát mặt trụ thân, góc mở rộng dần từ rốn lên sườn
      {
        const ROWS = 14, COLS = 26, pos = [], idx = [];
        for (let i = 0; i <= ROWS; i++) {
          const u = i / ROWS, y = 0.07 + u * 0.34, r = 0.165 + ((y - 0.06) / 0.56) * 0.15 + 0.006, half = 0.05 + Math.pow(u, 0.9) * 1.55;
          for (let j = 0; j <= COLS; j++) { const a = -half + (2 * half * j) / COLS; pos.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.66 + 0.003); }
        }
        for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) { const a = i * (COLS + 1) + j, b = a + COLS + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        put(tp, M(geo, RD, { outline: false, side: THREE.DoubleSide, cast: false }), 0, 0, 0);
      }
      for (let r = 0; r < 3; r++) for (const s of [-1, 1]) P(tp, G.sph(0.043, 10, 8), RD, s * 0.05, 0.17 + r * 0.075, 0.125 + r * 0.016, 0, 0, 0, { outline: true, ot: 1.06 }).scale.set(1.15, 0.85, 0.42); // múi bụng
      // tay đỏ khổng lồ
      for (const a of [k.L, k.R]) {
        const s = a === k.L ? 1 : -1;
        P(a.sh, G.sph(0.15, 16, 12), RD, s * 0.012, -0.005, 0).scale.set(1.18, 1.05, 1.14);        // cơ delta
        P(a.sh, G.sph(0.112, 16, 12), RD, 0, -0.165, 0.028).scale.set(1.1, 1.3, 1.12);             // bắp tay trước
        P(a.sh, G.sph(0.09, 12, 9), RD2, s * 0.012, -0.17, -0.045).scale.set(1, 1.45, 0.95);       // bắp tay sau
        P(a.el, G.sph(0.098, 14, 11), RD, 0, -0.065, 0.008).scale.set(1.1, 1.3, 1.1);             // cẳng tay
        P(a.el, G.cyl(0.11, 0.08, 0.19, 16), WH, 0, -0.205, 0);                                  // găng trắng dài loe cổ
        P(a.el, G.tor(0.11, 0.016, 18), WH, 0, -0.11, 0, Math.PI / 2);
        P(a.hand, G.sph(0.092, 14, 11), WH, 0, 0, 0).scale.set(1, 0.95, 1.1);
      }
      // hông, đai, chân cơ bắp, bốt trắng mũi nhọn
      k.belt(BK2, 0.045, 0.05, 1.12);
      for (const lg of [k.LL, k.LR]) {
        P(lg.hip, G.sph(0.135, 16, 12), BK, 0, -0.16, 0.014).scale.set(1.04, 1.7, 1.08);          // đùi
        P(lg.knee, G.sph(0.104, 14, 11), BK, 0, -0.11, -0.016).scale.set(1.02, 1.45, 1.05);       // bắp chân
        P(lg.knee, G.cyl(0.098, 0.09, 0.2, 14), WH, 0, -0.34, 0);
        P(lg.knee, G.tor(0.1, 0.014, 16), WH, 0, -0.245, 0, Math.PI / 2);
        P(lg.knee, G.box(0.165, 0.09, 0.17), WH, 0, -0.438, 0.08);
        k.cone(lg.knee, 0.068, 0.13, WH, 0, -0.443, 0.215, Math.PI / 2, 0, 0, 8);
      }
    },
  },
  // ---- Broly (theo ảnh): dạng thường – giáp ngực Saiyan xanh lục, quai và đệm vai đen, ngọc tròn giữa ngực, tay trần vạm vỡ, cổ tay đen dày,
  // váy lông xanh tơi tả tới gối, quần tím ống phồng, bốt trắng mũi xanh. Dạng Legendary Super Saiyan (Z): giáp vỡ (ẩn), lộ cơ ngực khổng lồ, bụng tám múi, vai và tay phình to
  broly: {
    spec: () => base('#e2b088', '#5a2a7a', '#e8e8ee', { sleeve: '#e2b088', sleeveShort: true, leg: '#5a2a7a', shin: '#e8e8ee', skin: '#e2b088', scale: 1.12, head: 'broly' }),
    dress(k) {
      const SK = '#e2b088', SK2 = '#c48a62', GN = '#3aa84a', GN2 = '#24783a', BK = '#18181e', FUR = '#5aa03a', FUR2 = '#3c7a2a', PU = '#5a2a7a', WH = '#e8e8ee', tp = k.tp, body = k.body, br = k.br, F = k.fighter;
      F.formHide = []; F.formShow = [];
      const hide = (m) => { F.formHide.push(m); return m; }, show = (m) => { F.formShow.push(m); m.visible = false; return m; };
      const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = { outline: true }) => put(par, M(g, c, o), x, y, z, rx, ry, rz);
      P(tp, G.cyl(0.078, 0.095, 0.12, 12), SK, 0, 0.63, 0); // cổ to bè
      P(tp, G.cyl(0.25, 0.19, 0.52, 18), SK, 0, 0.32, 0, 0, 0, 0, { outline: true, ot: 1.04 }).scale.z = 0.7; // thân vạm vỡ, ngực rộng
      show(P(tp, G.cyl(0.1, 0.135, 0.15, 12), SK, 0, 0.62, -0.01)); // biến hình: cổ bạnh
      // Legendary Super Saiyan: ngực khổng lồ, cơ cầu vai, lưng xô, bụng tám múi
      for (const s of [-1, 1]) {
        show(P(tp, G.sph(0.13, 16, 12), SK, s * 0.1, 0.45, 0.152, 0, 0, 0, { outline: true, ot: 1.03 })).scale.set(1.12, 0.76, 0.5);
        show(P(tp, G.sph(0.09, 12, 9), SK, s * 0.14, 0.62, -0.02)).scale.set(1.25, 0.7, 1);
        show(P(tp, G.sph(0.12, 12, 9), SK, s * 0.19, 0.36, -0.02, 0, 0, 0, { outline: true, ot: 1.03 })).scale.set(0.62, 1.25, 1);
        for (let r = 0; r < 4; r++) show(P(tp, G.sph(0.036, 10, 8), SK2, s * 0.045, 0.08 + r * 0.068, 0.133 + r * 0.007, 0, 0, 0, { outline: true, ot: 1.06 })).scale.set(1.15, 0.85, 0.45);
      }
      // giáp ngực Saiyan xanh lục (vỡ khi biến hình)
      hide(P(tp, G.cyl(0.262, 0.2, 0.5, 18), GN, 0, 0.33, 0, 0, 0, 0, { outline: true, ot: 1.04 })).scale.z = 0.72;
      hide(P(tp, G.cyl(0.206, 0.206, 0.06, 18), GN2, 0, 0.1, 0)).scale.z = 0.72;            // viền dưới
      hide(P(tp, G.cyl(0.266, 0.266, 0.05, 18), GN2, 0, 0.56, 0)).scale.z = 0.72;             // viền trên
      for (const s of [-1, 1]) {
        hide(k.box(tp, 0.075, 0.34, 0.03, BK, s * 0.12, 0.45, 0.176, 0, 0, -s * 0.2, true)); // quai đen trước ngực
        hide(k.box(tp, 0.075, 0.34, 0.03, BK, s * 0.12, 0.45, -0.176, 0, 0, -s * 0.2, true));
        hide(P(tp, G.sph(0.105, 12, 9), BK, s * 0.22, 0.6, 0)).scale.set(1.25, 0.55, 1.15);   // đệm vai đen
        hide(P(tp, G.sph(0.11, 12, 9), GN, s * 0.25, 0.57, 0)).scale.set(1.15, 0.45, 1.1);
      }
      hide(P(tp, G.cyl(0.058, 0.058, 0.02, 16), GN2, 0, 0.42, 0.182, Math.PI / 2));         // ngọc tròn giữa ngực
      hide(P(tp, G.sph(0.036, 12, 9), '#7aff8a', 0, 0.42, 0.19, 0, 0, 0, { emissive: '#1a5a1a' })).scale.z = 0.5;
      hide(P(tp, G.tor(0.092, 0.022, 16), BK, 0, 0.6, 0, Math.PI / 2));                       // cổ giáp đen
      // tay trần vạm vỡ; dạng biến hình phình to thêm
      for (const a of [k.L, k.R]) {
        P(a.sh, G.sph(0.09, 12, 9), SK, 0, 0, 0).scale.set(1.15, 1, 1.1);
        P(a.sh, G.sph(0.072, 12, 9), SK, 0, -0.13, 0.02).scale.set(1, 1.4, 1.05);
        P(a.el, G.sph(0.06, 10, 8), SK, 0, -0.08, 0.005).scale.set(1, 1.5, 1);
        show(P(a.sh, G.sph(0.112, 12, 9), SK, 0, -0.02, 0)).scale.set(1.22, 1, 1.16);
        show(P(a.sh, G.sph(0.09, 12, 9), SK, 0, -0.14, 0.03)).scale.set(1.06, 1.45, 1.06);
        show(P(a.el, G.sph(0.072, 10, 8), SK, 0, -0.09, 0.01)).scale.set(1.06, 1.5, 1.06);
      }
      k.wrist(BK, -0.22, 0.13);
      // đai lông + váy lông xanh tơi tả tới gối (mỗi dải một nhóm xoay quanh hông, nghiêng ra ngoài, đuôi nhọn)
      k.belt(FUR2, 0.08, 0.05, 1.27);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, len = 0.3 + ((i * 37) % 7) * 0.02, r = br * 1.2, c = i % 2 ? FUR : FUR2;
        const yaw = put(body, new THREE.Group(), Math.sin(a) * r, 0.03, Math.cos(a) * r * 0.82, 0, a, 0), tilt = put(yaw, new THREE.Group(), 0, 0, 0, -0.1, 0, 0);
        P(tilt, G.box(0.088, len, 0.022), c, 0, -len / 2, 0, 0, 0, 0, { outline: true, ot: 1.05 });
        P(tilt, G.cone(0.044, 0.11, 4), c, ((i % 3) - 1) * 0.02, -len - 0.05, 0, Math.PI, 0, 0, { outline: true, ot: 1.08 });
      }
      // quần tím ống phồng, bốt trắng mũi xanh, viền cổ bốt
      for (const lg of [k.LL, k.LR]) {
        P(lg.hip, G.cyl(0.118, 0.104, 0.42, 14), PU, 0, -0.22, 0);
        P(lg.knee, G.cyl(0.104, 0.088, 0.2, 14), PU, 0, -0.07, 0);
        P(lg.knee, G.cyl(0.09, 0.084, 0.28, 14), WH, 0, -0.3, 0);
        P(lg.knee, G.tor(0.092, 0.018, 14), '#a8a8b4', 0, -0.17, 0, Math.PI / 2, 0, 0, { outline: false });
        P(lg.knee, G.box(0.138, 0.075, 0.11), GN, 0, -0.445, 0.14);
      }
    },
  },
  gokublack: {
    spec: () => base('#3c3c46', '#3c3c46', '#eeeef2', { sleeve: '#141418', sleeveShort: true, leg: '#3c3c46', shin: '#eeeef2', head: 'goku' }),
    dress(k) {
      const GR = '#3c3c46', GR2 = '#2a2a32', BK = '#141418', RD = '#b81e32', RD2 = '#8a1424', WH = '#eeeef2', JD = '#3ad86a', tp = k.tp, body = k.body, br = k.br;
      // áo lót đen cổ tròn lộ ở cổ chữ V
      k.box(tp, 0.2, 0.26, 0.03, BK, 0, 0.5, 0.125, 0, 0, 0, true); put(tp, M(G.tor(0.1, 0.04, 14), BK, { outline: true }), 0, 0.64, 0.01, Math.PI / 2);
      for (const s of [-1, 1]) {
        k.box(tp, 0.17, 0.46, 0.045, GR, s * 0.105, 0.36, 0.14, 0, 0, -s * 0.3, true);
        k.box(tp, 0.012, 0.4, 0.05, GR2, s * 0.06, 0.4, 0.142, 0, 0, -s * 0.3);
        put(tp, M(G.sph(0.105, 12, 9), GR, { outline: true }), s * k.sx, 0.58, 0).scale.set(1.15, 0.75, 1);
      }
      k.box(tp, 0.44, 0.5, 0.04, GR, 0, 0.34, -0.14, 0, 0, 0, true);
      // đai đỏ quấn dày, nút thắt lệch trái, hai đuôi dải buông
      k.belt(RD, 0.12, 0.07, 1.2); k.belt(RD2, 0.03, 0.115, 1.205);
      k.sph(body, 0.06, RD, 0.1, 0.07, br * 0.74 + 0.04).scale.set(1.2, 1, 0.8);
      k.box(body, 0.085, 0.4, 0.025, RD, 0.1, -0.2, br * 0.74 + 0.04, 0, 0, 0.08, true); k.box(body, 0.075, 0.32, 0.025, RD2, 0.17, -0.17, br * 0.74 + 0.035, 0, 0, -0.12, true);
      // cổ tay đen
      k.wrist(BK, -0.21, 0.1);
      // quần xám thùng thình; bốt trắng Kaioshin mũi nhọn, cổ bốt cao có gờ
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.cyl(0.14, 0.15, 0.42, 14), GR, { outline: true }), 0, -0.2, 0);
        put(lg.knee, M(G.cyl(0.15, 0.125, 0.22, 14), GR, { outline: true }), 0, -0.04, 0);
        put(lg.knee, M(G.cyl(0.115, 0.1, 0.26, 14), WH, { outline: true }), 0, -0.3, 0);
        put(lg.knee, M(G.tor(0.115, 0.016, 14), '#c8c8d0', { outline: false }), 0, -0.17, 0, Math.PI / 2);
        k.cone(lg.knee, 0.06, 0.12, WH, 0, -0.44, 0.2, Math.PI / 2, 0, 0, 8);
      }
      // khuyên Potara xanh lục (tai trái), Nhẫn Thời Gian (tay phải)
      put(k.hh, M(G.tor(0.022, 0.006, 10), '#e7c24b', { outline: false }), 0.29, -0.07, 0.0, 0, Math.PI / 2, 0);
      put(k.hh, M(G.sph(0.032, 10, 8), JD, { outline: true, emissive: '#0a4a1a' }), 0.3, -0.12, 0.0);
      put(k.R.hand, M(G.tor(0.04, 0.012, 12), JD, { outline: false, emissive: '#0a4a1a' }), 0, -0.02, 0.05, 0, 0, Math.PI / 2);
    },
  },
  /* ---------- Trinh sát diệt khổng lồ (theo bản thiết kế nhân vật: áo khoác lửng xanh rêu nâu, áo trong xám than, đai da nâu, bốt cao) ---------- */
  scout: {
    spec: () => base(SC.shirt, SC.pants, SC.boot, { sleeve: SC.jacket, sleeveShort: true, leg: SC.pants, shin: SC.boot }),
    dress(k) { scUniform(k, { rolled: true, laces: true }); warmAttackTitan(); }, // dựng sẵn dạng biến hình phím E
  },
  bladecaptain: {
    spec: () => base(SC.shirt2, SC.pants, SC.boot, { sleeve: SC.jacket, leg: SC.pants, shin: SC.boot }),
    dress(k) {
      scUniform(k, { zip: true, chestEmblem: true });
      // khăn cravat trắng xếp nếp trước cổ
      put(k.tp, M(G.tor(0.1, 0.045, 16), WHITE, { outline: true, ot: 1.1 }), 0, 0.64, 0.01, Math.PI / 2 + 0.1);
      k.box(k.tp, 0.17, 0.2, 0.04, WHITE, 0, 0.5, 0.15, -0.08, 0, 0, true);
      for (const s of [-1, 1]) k.box(k.tp, 0.045, 0.22, 0.04, '#dcdce2', s * 0.05, 0.49, 0.162, -0.08, 0, s * 0.12);
      // áo choàng xanh lục có huy hiệu Đôi cánh tự do
      k.cape('#2f5a3a', 0.5, 0.82, 0.2); k.cape('#244a2f', 0.42, 0.74, 0.17);
      k.box(k.tp, 0.12, 0.17, 0.02, WHITE, -0.045, 0.34, -0.245, 0.12, 0, 0.45); k.box(k.tp, 0.12, 0.17, 0.02, '#3a5ab0', 0.045, 0.34, -0.247, 0.12, 0, -0.45);
      put(k.tp, M(G.sph(0.1, 12, 9), '#2f5a3a', { outline: true }), 0, 0.62, -0.1).scale.set(1.5, 0.55, 0.9); // mũ trùm sau cổ
    },
  },
  // ==== 4 khổng lồ cổ đại (Z của Eren) – thiết kế riêng của game ====
  // Thạch Vệ: tượng đá phiến xếp tảng, đầu bia vuông một khe mắt, cổ tự ngọc lam, rêu phủ vai
  giantstone: {
    spec: () => base('#4a5566', '#3f4959', '#4a5566', { skin: '#4a5566', noHair: true, noFace: true, noEars: true }),
    dress(k) {
      const A = '#66758a', B = '#4d596c', C = '#8492a6', GL = '#4ae0d0', MS = '#5f8a3a', tp = k.tp, hh = k.hh;
      k.fighter.head.children[0].visible = false; // bỏ hộp sọ người
      const rune = (par, w, h, x, y, z, rz = 0) => put(par, M(G.box(w, h, 0.02), GL, { emissive: GL, cast: false }), x, y, z, 0, 0, rz);
      rock(tp, 0.33, 0.21, 0.22, A, 0, 0.47, 0.02, 1); rock(tp, 0.24, 0.16, 0.18, B, 0, 0.24, 0.02, 2); rock(tp, 0.27, 0.13, 0.19, A, 0, 0.06, 0, 3);
      for (const s of [-1, 1]) {
        rock(tp, 0.2, 0.17, 0.19, C, s * 0.36, 0.62, -0.02, 4 + s); rock(tp, 0.13, 0.06, 0.13, MS, s * 0.37, 0.76, -0.02, 6 + s);
        rock(tp, 0.12, 0.13, 0.08, C, s * 0.13, 0.5, 0.17, 8 + s);
      }
      // cổ tự giữa ngực: vòng tròn khuyết và ba vạch
      put(tp, M(G.tor(0.075, 0.014, 20, 4.9), GL, { emissive: GL, cast: false }), 0, 0.46, 0.262, 0, 0, 2.3); rune(tp, 0.022, 0.1, 0, 0.45, 0.262);
      rune(tp, 0.1, 0.018, 0, 0.27, 0.205); rune(tp, 0.07, 0.018, 0, 0.22, 0.205);
      for (const a of [k.L, k.R]) {
        rock(a.sh, 0.105, 0.14, 0.105, B, 0, -0.17, 0, 11); rock(a.el, 0.15, 0.19, 0.15, A, 0, -0.14, 0, 12); rock(a.hand, 0.14, 0.13, 0.15, C, 0, -0.04, 0.01, 13);
        rune(a.el, 0.02, 0.16, 0, -0.14, 0.148); rune(a.el, 0.07, 0.018, 0, -0.1, 0.148, 0.5);
      }
      for (const l of [k.LL, k.LR]) {
        rock(l.hip, 0.14, 0.2, 0.14, B, 0, -0.2, 0, 14); rock(l.knee, 0.11, 0.09, 0.11, C, 0, 0.0, 0.05, 15);
        rock(l.knee, 0.145, 0.2, 0.15, A, 0, -0.24, 0, 16); rock(l.knee, 0.17, 0.08, 0.22, B, 0, -0.42, 0.05, 17); rune(l.knee, 0.02, 0.13, 0, -0.22, 0.148);
      }
      // đầu: bia đá vuông, mũ đá chìa ra, khe mắt ngang
      k.box(hh, 0.46, 0.5, 0.44, A, 0, 0.02, 0, 0, 0, 0, true); k.box(hh, 0.56, 0.13, 0.54, C, 0, 0.27, 0.02, 0.05, 0.06, 0.03, true); k.box(hh, 0.36, 0.14, 0.4, B, 0, -0.27, 0.04, 0, 0, 0, true);
      k.box(hh, 0.38, 0.1, 0.03, '#161c26', 0, 0.08, 0.22); rune(hh, 0.32, 0.04, 0, 0.08, 0.24); rune(hh, 0.02, 0.17, 0, -0.1, 0.225); rune(hh, 0.09, 0.02, 0, -0.13, 0.225);
      rock(hh, 0.22, 0.06, 0.2, MS, -0.08, 0.36, -0.03, 18);
    },
  },
  // Mộc Lão: thân gỗ xoắn vỏ nứt, tán lá trên đầu và vai, mắt hổ phách trong hốc cây, chân rễ, tay cành
  gianttree: {
    spec: () => base('#5c4430', '#523c2a', '#5c4430', { skin: '#5c4430', noHair: true, noFace: true, noEars: true }),
    dress(k) {
      const W = '#6e523a', W2 = '#4a3524', W3 = '#8a6a4a', LF = ['#4f8a34', '#6aa83e', '#3c6e2c', '#8ab848'], AM = '#ffc04a', tp = k.tp, hh = k.hh;
      k.fighter.head.children[0].visible = false; // bỏ hộp sọ người
      const limb = (par, pts, r, col = W) => { const cv = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))); const q = new THREE.Mesh(new THREE.TubeGeometry(cv, 14, r, 7, false), toon(col)); q.castShadow = true; par.add(outlined(q, 1.03)); return q; };
      put(tp, M(G.cyl(0.29, 0.2, 0.62, 9), W, { outline: true, ot: 1.04 }), 0, 0.32, 0).scale.z = 0.78;
      for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, x = Math.sin(a), z = Math.cos(a) * 0.78; limb(tp, [[x * 0.2, 0.0, z * 0.2], [Math.sin(a + 0.25) * 0.25, 0.25, Math.cos(a + 0.25) * 0.2], [x * 0.29, 0.6, z * 0.29]], 0.03 + (i % 3) * 0.008, i % 2 ? W2 : W3); }
      put(tp, M(G.sph(0.075, 12, 9), '#20150c', {}), 0.05, 0.36, 0.2).scale.set(0.9, 1.4, 0.5); put(tp, M(G.sph(0.045, 10, 8), AM, { emissive: AM, cast: false }), 0.05, 0.35, 0.225); // nhựa cây sáng trong hốc ngực
      for (const s of [-1, 1]) {
        rock(tp, 0.17, 0.13, 0.17, LF[0], s * 0.36, 0.68, -0.03, 20 + s); rock(tp, 0.12, 0.1, 0.12, LF[1], s * 0.45, 0.74, 0.06, 23 + s); rock(tp, 0.11, 0.09, 0.11, LF[2], s * 0.28, 0.72, -0.15, 26 + s);
        limb(tp, [[s * 0.26, 0.6, -0.1], [s * 0.38, 0.85, -0.18], [s * 0.36, 1.08, -0.2]], 0.026, W2); rock(tp, 0.1, 0.09, 0.1, LF[3], s * 0.36, 1.1, -0.2, 29 + s);
      }
      for (const a of [k.L, k.R]) {
        for (let i = 0; i < 4; i++) { const t = i * 1.571; limb(a.sh, [[Math.sin(t) * 0.05, 0.04, Math.cos(t) * 0.05], [Math.sin(t + 0.7) * 0.075, -0.15, Math.cos(t + 0.7) * 0.075], [Math.sin(t + 1.4) * 0.05, -0.32, Math.cos(t + 1.4) * 0.05]], 0.04, i % 2 ? W : W2); }
        for (let i = 0; i < 5; i++) { const t = i * 1.257; limb(a.el, [[Math.sin(t) * 0.05, 0.03, Math.cos(t) * 0.05], [Math.sin(t + 0.8) * 0.1, -0.16, Math.cos(t + 0.8) * 0.1], [Math.sin(t + 1.5) * 0.07, -0.32, Math.cos(t + 1.5) * 0.07]], 0.045, i % 2 ? W3 : W); }
        for (let i = 0; i < 4; i++) limb(a.hand, [[(i - 1.5) * 0.035, 0, 0], [(i - 1.5) * 0.06, -0.1, 0.03], [(i - 1.5) * 0.065, -0.2, 0.09 + (i % 2) * 0.03]], 0.021, W2);
        rock(a.el, 0.07, 0.05, 0.07, LF[1], 0.07, -0.08, -0.07, 33);
      }
      for (const l of [k.LL, k.LR]) {
        put(l.hip, M(G.cyl(0.125, 0.105, 0.44, 8), W2, { outline: true, ot: 1.05 }), 0, -0.2, 0); put(l.knee, M(G.cyl(0.11, 0.14, 0.44, 8), W, { outline: true, ot: 1.05 }), 0, -0.21, 0); rock(l.knee, 0.1, 0.08, 0.1, W3, 0, 0.0, 0.05, 34);
        for (let i = 0; i < 6; i++) { const t = i * 1.047 + 0.3, x = Math.sin(t), z = Math.cos(t); limb(l.knee, [[x * 0.09, -0.24, z * 0.09], [x * 0.15, -0.4, z * 0.15], [x * 0.27, -0.46, z * 0.27]], 0.032, i % 2 ? W3 : W2); }
      }
      // đầu: gốc cây, mặt khắc trong vỏ, râu rêu, tán lá um tùm
      put(hh, M(G.cyl(0.24, 0.2, 0.5, 9), W, { outline: true, ot: 1.04 }), 0, -0.02, 0);
      for (const s of [-1, 1]) { put(hh, M(G.sph(0.07, 10, 8), '#1c120a', {}), s * 0.1, 0.05, 0.19).scale.set(1.1, 0.8, 0.6); put(hh, M(G.sph(0.034, 10, 8), AM, { emissive: AM, cast: false }), s * 0.1, 0.045, 0.228); limb(hh, [[s * 0.02, 0.09, 0.23], [s * 0.12, 0.15, 0.22], [s * 0.22, 0.14, 0.13]], 0.026, W2); }
      limb(hh, [[0, 0.1, 0.22], [0.01, 0.0, 0.27], [0, -0.07, 0.24]], 0.032, W3); limb(hh, [[-0.1, -0.13, 0.19], [0, -0.115, 0.225], [0.1, -0.14, 0.19]], 0.014, '#1c120a');
      for (let i = 0; i < 9; i++) k.cone(hh, 0.035, 0.24 + (i % 3) * 0.06, LF[i % 3], (i - 4) * 0.045, -0.3 - (i % 2) * 0.03, 0.17 - Math.abs(i - 4) * 0.018, Math.PI, 0, 0, 5);
      [[0, 0.42, 0, 0.27], [0.24, 0.32, 0.02, 0.19], [-0.24, 0.34, 0.0, 0.2], [0.05, 0.34, -0.24, 0.2], [-0.08, 0.36, 0.2, 0.15], [0.14, 0.52, 0.06, 0.15], [-0.16, 0.54, -0.06, 0.16]].forEach(([x, y, z, r], i) => rock(hh, r, r * 0.8, r, LF[i % 4], x, y, z, 40 + i));
    },
  },
  // Dung Chúa: khối hắc diện thạch khổng lồ, dung nham chảy trong khe nứt, bụng lò nung, lưng là miệng núi lửa
  giantmagma: {
    spec: () => base('#ff6a14', '#e8500c', '#2a2026', { skin: '#ff6a14', noHair: true, noFace: true, noEars: true }),
    dress(k) {
      const D = '#2b2229', D2 = '#3b2f36', D3 = '#1d171c', HOT = '#ff7a1a', YL = '#ffd04a', tp = k.tp, hh = k.hh;
      k.fighter.head.children[0].visible = false; // bỏ hộp sọ người
      const hot = (par, r, x, y, z, sx, sy, sz, c = HOT) => put(par, M(G.sph(r, 14, 10), c, { emissive: c === HOT ? '#d83a00' : c, cast: false }), x, y, z).scale.set(sx, sy, sz);
      hot(tp, 0.28, 0, 0.42, 0, 1.15, 1.0, 0.8); hot(tp, 0.27, 0, 0.14, 0.03, 1.1, 0.8, 0.95); hot(tp, 0.1, 0, 0.17, 0.24, 1.25, 0.8, 0.5, YL); // lõi nóng và miệng lò ở bụng
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.cone(tp, 0.035, 0.1, D3, Math.sin(a) * 0.14, 0.17 + Math.cos(a) * 0.105, 0.275, 0, 0, -a + Math.PI, 4); } // răng đá quanh miệng lò
      for (const s of [-1, 1]) {
        rock(tp, 0.19, 0.15, 0.13, D, s * 0.17, 0.5, 0.15, 50 + s); rock(tp, 0.12, 0.17, 0.2, D2, s * 0.27, 0.22, 0.03, 52 + s); rock(tp, 0.19, 0.22, 0.13, D, s * 0.15, 0.42, -0.18, 54 + s); rock(tp, 0.15, 0.15, 0.12, D3, s * 0.13, 0.12, -0.18, 56 + s);
        rock(tp, 0.23, 0.18, 0.22, D2, s * 0.41, 0.6, 0, 58 + s); k.cone(tp, 0.08, 0.26, D3, s * 0.5, 0.78, -0.02, 0, 0, -s * 0.5, 5); k.cone(tp, 0.06, 0.18, D3, s * 0.36, 0.8, 0.05, 0, 0, -s * 0.1, 5);
      }
      put(tp, M(G.cyl(0.1, 0.19, 0.3, 8), D, { outline: true }), 0, 0.72, -0.24, -0.45); hot(tp, 0.09, 0, 0.86, -0.305, 1, 0.5, 1, YL); // miệng núi lửa trên lưng
      for (const a of [k.L, k.R]) {
        hot(a.sh, 0.1, 0, -0.17, 0, 1, 1.7, 1); hot(a.el, 0.115, 0, -0.14, 0, 1, 1.6, 1);
        for (let i = 0; i < 3; i++) { const t = i * 2.094 + 0.4; rock(a.sh, 0.085, 0.13, 0.075, D, Math.sin(t) * 0.07, -0.17, Math.cos(t) * 0.07, 60 + i); rock(a.el, 0.1, 0.16, 0.085, i ? D2 : D, Math.sin(t + 1) * 0.09, -0.15, Math.cos(t + 1) * 0.09, 64 + i); }
        rock(a.hand, 0.17, 0.15, 0.17, D, 0, -0.06, 0.01, 68); hot(a.hand, 0.14, 0, -0.06, 0.05, 0.9, 0.35, 0.95);
      }
      for (const l of [k.LL, k.LR]) {
        hot(l.hip, 0.125, 0, -0.2, 0, 1, 1.6, 1); hot(l.knee, 0.125, 0, -0.2, 0, 1, 1.6, 1);
        for (let i = 0; i < 3; i++) { const t = i * 2.094; rock(l.hip, 0.11, 0.17, 0.09, D, Math.sin(t) * 0.085, -0.2, Math.cos(t) * 0.085, 70 + i); rock(l.knee, 0.115, 0.17, 0.095, D2, Math.sin(t + 0.2) * 0.095, -0.2, Math.cos(t + 0.2) * 0.095, 74 + i); }
        rock(l.knee, 0.2, 0.1, 0.23, D3, 0, -0.41, 0.04, 78);
      }
      // đầu nhỏ lún giữa hai vai: mặt nạ hắc diện thạch, ba mắt lửa xếp tam giác, vương miện gai đá
      rock(hh, 0.27, 0.28, 0.26, D, 0, 0.0, 0, 80); hot(hh, 0.2, 0, -0.12, 0.06, 1.05, 0.5, 1.02); rock(hh, 0.2, 0.1, 0.18, D2, 0, -0.22, 0.09, 81);
      for (const [x, y] of [[-0.09, 0.02], [0.09, 0.02], [0, 0.13]]) { put(hh, M(G.sph(0.045, 10, 8), YL, { emissive: YL, cast: false }), x, y, 0.232).scale.set(1.1, 0.75, 0.6); }
      k.box(hh, 0.2, 0.025, 0.03, HOT, 0, -0.135, 0.245);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.cone(hh, 0.05, 0.22 + (i % 2) * 0.1, D3, Math.sin(a) * 0.17, 0.27, Math.cos(a) * 0.17, Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35, 5); }
    },
  },
  // Băng Nha: thú pha lê gầy, lưng tua tủa gai băng, đầu mõm dài sừng cong, móng băng dài
  giantice: {
    spec: () => base('#5a8ab8', '#4c7aa8', '#5a8ab8', { skin: '#5a8ab8', noHair: true, noFace: true, noEars: true }),
    dress(k) {
      const I = '#a8dcf4', I2 = '#6aaedc', I3 = '#e8f8ff', DK = '#2c4a72', EY = '#d86aff', tp = k.tp, hh = k.hh;
      k.fighter.head.children[0].visible = false; // bỏ hộp sọ người
      const shard = (par, r, h, c, x, y, z, rx = 0, rz = 0) => k.cone(par, r, h, c, x, y, z, rx, 0, rz, 5);
      rock(tp, 0.27, 0.2, 0.2, I2, 0, 0.47, 0.01, 90); rock(tp, 0.17, 0.17, 0.14, DK, 0, 0.2, 0, 91); rock(tp, 0.1, 0.13, 0.07, I3, 0, 0.45, 0.17, 92);
      for (const s of [-1, 1]) { rock(tp, 0.12, 0.1, 0.12, I, s * 0.31, 0.6, 0, 93 + s); shard(tp, 0.05, 0.3, I3, s * 0.38, 0.76, -0.05, -0.4, -s * 0.6); for (let i = 0; i < 3; i++) k.box(tp, 0.13, 0.022, 0.03, I, s * 0.1, 0.32 - i * 0.055, 0.115, 0, 0, s * 0.3); }
      for (let i = 0; i < 6; i++) { shard(tp, 0.06, 0.42 - Math.abs(i - 3) * 0.06, i % 2 ? I : I3, 0, 0.66 - i * 0.1, -0.24, -1.05 - i * 0.12); for (const s of [-1, 1]) if (i < 4) shard(tp, 0.04, 0.26, I2, s * 0.13, 0.62 - i * 0.12, -0.2, -1.0, -s * 0.45); }
      for (let i = 0; i < 5; i++) rock(k.body, 0.075 - i * 0.011, 0.075 - i * 0.011, 0.12, i % 2 ? I : I2, 0, -0.04 - i * 0.05, -0.2 - i * 0.15, 100 + i); shard(k.body, 0.07, 0.3, I3, 0, -0.29, -0.98, -1.8); // đuôi chùy băng
      for (const a of [k.L, k.R]) {
        rock(a.sh, 0.085, 0.16, 0.085, DK, 0, -0.16, 0, 106); rock(a.el, 0.1, 0.17, 0.1, I2, 0, -0.14, 0, 107); shard(a.el, 0.045, 0.28, I3, 0, -0.02, -0.12, -0.7);
        rock(a.hand, 0.08, 0.07, 0.09, I, 0, -0.02, 0, 108); for (let i = 0; i < 3; i++) shard(a.hand, 0.026, 0.27, I3, (i - 1) * 0.05, -0.17, 0.05, Math.PI - 0.3);
      }
      for (const l of [k.LL, k.LR]) {
        rock(l.hip, 0.12, 0.19, 0.13, I2, 0, -0.18, 0, 109); shard(l.knee, 0.05, 0.2, I3, 0, 0.06, 0.11, 0.5); rock(l.knee, 0.085, 0.19, 0.09, DK, 0, -0.2, 0, 110); rock(l.knee, 0.1, 0.06, 0.16, I, 0, -0.42, 0.05, 111);
        for (let i = 0; i < 3; i++) shard(l.knee, 0.026, 0.15, I3, (i - 1) * 0.06, -0.44, 0.24, 1.7);
      }
      rock(hh, 0.23, 0.21, 0.27, I2, 0, 0.04, -0.02, 112); put(hh, M(G.cyl(0.1, 0.13, 0.26, 7), DK, { outline: true }), 0, -0.2, -0.05); rock(hh, 0.13, 0.09, 0.22, I, 0, -0.01, 0.24, 113); rock(hh, 0.1, 0.045, 0.18, DK, 0, -0.15, 0.2, 114);
      for (const s of [-1, 1]) {
        put(hh, M(G.sph(0.036, 10, 8), EY, { emissive: EY, cast: false }), s * 0.135, 0.08, 0.205).scale.set(1.0, 0.75, 1.1); k.box(hh, 0.11, 0.03, 0.12, I3, s * 0.125, 0.14, 0.19, 0.25, 0, -s * 0.35);
        for (let i = 0; i < 3; i++) shard(hh, 0.018, 0.09, I3, s * (0.085 - i * 0.012), -0.1, 0.24 + i * 0.07, Math.PI);
        const cv = new THREE.CatmullRomCurve3([[s * 0.14, 0.17, -0.05], [s * 0.3, 0.3, -0.18], [s * 0.4, 0.24, -0.38], [s * 0.36, 0.06, -0.42]].map((v) => new THREE.Vector3(...v))); // sừng cừu cong
        const hn = new THREE.Mesh(new THREE.TubeGeometry(cv, 14, 0.045, 6, false), toon(I3)); hn.castShadow = true; hh.add(outlined(hn, 1.04));
      }
      for (let i = 0; i < 4; i++) shard(hh, 0.05, 0.28 - i * 0.03, i % 2 ? I2 : I, 0, 0.24 - i * 0.04, -0.02 - i * 0.09, -0.5 - i * 0.3);
    },
  },
  // Titan của Eren: dạng biến hình phím E (mô hình ở attacktitan.js)
  erentitan: { spec: () => base('#e6ab82', '#cc8a64', '#e6ab82', { skin: '#e6ab82', noHair: true, noFace: true, noEars: true }), dress(k) { attackTitan(k); } },

  /* ---------- Võ sĩ khí công ---------- */
  catgod: {
    spec: () => base('#23233a', '#2a2a52', '#e7b94b', { skin: BEERUS, sleeve: BEERUS, noHair: true, noFace: true, noEars: true, head: 'beerus', shin: '#2a2a52', scale: 1.04 }),
    dress(k) {
      beerusHead(k);
      k.tor(k.tp, 0.17, 0.045, GOLD, 0, 0.55, 0, Math.PI / 2 + 0.2); k.box(k.tp, 0.07, 0.28, 0.025, '#3a6ac8', 0, 0.34, 0.14); k.sph(k.tp, 0.035, '#5ae8ff', 0, 0.5, 0.165);
      k.belt(GOLD, 0.08); k.box(k.body, 0.2, 0.46, 0.03, '#3a6ac8', 0, -0.24, 0.14, 0, 0, 0, true); k.box(k.body, 0.06, 0.44, 0.032, GOLD, 0, -0.24, 0.142);
      k.wrist(GOLD, -0.21, 0.14); k.cyl(k.tp, 0.07, 0.07, 0.05, GOLD, 0, 0.65, 0);
    },
  },
  prince: { // Hoàng tử Saiyan (theo bản thiết kế mới): bộ bó xanh chàm, giáp trắng viền vàng, vai giáp lớn, áo choàng xanh viền vàng, vạt giáp giữa, giáp tay – gối – ống chân
    spec: () => base('#1f3070', '#1f3070', '#1f3070', { shin: '#1f3070', sleeve: '#1f3070', scale: 1.05, head: 'vegeta' }),
    dress(k) {
      const GL = '#e0b648', GL2 = '#a98228', WH = '#f1f1f6', WH2 = '#c9ccd8', NV = '#1f3070', NV2 = '#2c3f8a', BR = '#5a3a24', tp = k.tp, body = k.body, br = k.br;
      // áo choàng xanh chàm viền vàng buông sau lưng
      k.cape(NV, 0.56, 1.15, 0.05); k.cape(NV2, 0.5, 1.1, 0.03);
      for (const s of [-1, 1]) k.box(tp, 0.03, 1.12, 0.03, GL, s * 0.285, 0.04, -0.2, 0.12, 0, 0);
      k.box(tp, 0.58, 0.03, 0.03, GL, 0, -0.52, -0.255, 0.12, 0, 0);
      // giáp ngực trắng viền vàng: ngực nở, rãnh giữa, tấm bụng vàng hình chữ V
      k.cyl(tp, 0.226, 0.2, 0.34, WH, 0, 0.43, 0).scale.z = 0.72;
      for (const s of [-1, 1]) { k.box(tp, 0.13, 0.2, 0.04, WH, s * 0.085, 0.48, 0.15, 0, 0, s * 0.12, true); k.box(tp, 0.012, 0.22, 0.045, GL, s * 0.155, 0.48, 0.16, 0, 0, s * 0.12); }
      k.box(tp, 0.01, 0.2, 0.05, GL, 0, 0.5, 0.17);
      k.box(tp, 0.28, 0.02, 0.045, GL, 0, 0.6, 0.15);
      for (const s of [-1, 1]) k.box(tp, 0.1, 0.26, 0.035, GL, s * 0.05, 0.17, 0.155, 0, 0, -s * 0.25, true);                                  // tấm bụng vàng chữ V
      k.box(tp, 0.012, 0.2, 0.04, GL2, 0, 0.17, 0.162);
      put(tp, M(G.cyl(0.22, 0.22, 0.04, 16), GL, { outline: true }), 0, 0.31, 0).scale.z = 0.74;
      // vai giáp lớn: tấm trắng loe, viền vàng, ngọc
      for (const s of [-1, 1]) {
        k.box(tp, 0.2, 0.05, 0.3, WH, s * 0.27, 0.64, 0, 0, 0, -s * 0.35, true);
        k.box(tp, 0.14, 0.05, 0.26, WH, s * 0.22, 0.7, 0, 0, 0, -s * 0.2, true);
        k.box(tp, 0.22, 0.02, 0.32, GL, s * 0.285, 0.605, 0, 0, 0, -s * 0.35);
        k.box(tp, 0.03, 0.06, 0.28, GL, s * 0.36, 0.64, 0, 0, 0, -s * 0.6);
        k.sph(tp, 0.03, '#c8202a', s * 0.16, 0.66, 0.1, false);
        put(tp, M(G.sph(0.1, 12, 9), WH, { outline: true }), s * k.sx, 0.5, 0).scale.set(1.1, 0.6, 1.1);                                       // lớp vai dưới
      }
      // thắt lưng da nâu + khoá vàng chạm trổ + đai chéo hông
      k.belt(BR, 0.07, 0.04, 1.2); k.box(body, 0.14, 0.12, 0.03, GL, 0, 0.04, br * 0.75 + 0.03, 0, 0, 0, true); k.box(body, 0.07, 0.07, 0.034, GL2, 0, 0.04, br * 0.75 + 0.045);
      k.box(body, 0.34, 0.035, 0.03, BR, 0, -0.04, br * 0.72 + 0.02, 0, 0, 0.4, true);
      // vạt giáp xanh giữa viền vàng + hai vạt bên trắng
      k.box(body, 0.2, 0.55, 0.03, NV2, 0, -0.3, br * 0.75 + 0.02, -0.04, 0, 0, true);
      for (const s of [-1, 1]) { k.box(body, 0.012, 0.55, 0.035, GL, s * 0.1, -0.3, br * 0.75 + 0.03, -0.04, 0, 0); k.box(body, 0.1, 0.26, 0.03, WH, s * 0.2, -0.15, br * 0.7, -0.03, 0, s * 0.12, true); k.box(body, 0.012, 0.26, 0.034, GL, s * 0.25, -0.15, br * 0.7 + 0.01, -0.03, 0, s * 0.12); }
      k.box(body, 0.06, 0.2, 0.034, GL, 0, -0.33, br * 0.75 + 0.04, -0.04, 0, 0);
      // giáp tay trắng viền vàng, găng trắng
      for (const a of [k.L, k.R]) {
        put(a.el, M(G.cyl(0.092, 0.082, 0.26, 12), WH, { outline: true }), 0, -0.14, 0);
        k.box(a.el, 0.02, 0.26, 0.02, GL, 0, -0.14, 0.095); put(a.el, M(G.tor(0.09, 0.014, 12), GL, { outline: false }), 0, -0.03, 0, Math.PI / 2); put(a.el, M(G.tor(0.084, 0.014, 12), GL, { outline: false }), 0, -0.26, 0, Math.PI / 2);
        put(a.sh, M(G.tor(0.09, 0.02, 12), BR, { outline: false }), 0, -0.18, 0, Math.PI / 2);
        k.sph(a.hand, 0.07, WH, 0, 0, 0);
      }
      // chân: giáp gối trắng viền vàng, ống chân giáp trắng, bốt xanh mũi vàng
      for (const lg of [k.LL, k.LR]) {
        put(lg.knee, M(G.sph(0.1, 12, 9), WH, { outline: true }), 0, 0.02, 0.07).scale.set(1.0, 1.1, 0.55); k.sph(lg.knee, 0.03, GL, 0, 0.02, 0.115, false);
        put(lg.knee, M(G.cyl(0.118, 0.1, 0.34, 14), WH, { outline: true }), 0, -0.2, 0);
        k.box(lg.knee, 0.02, 0.3, 0.02, GL, 0, -0.2, 0.116); put(lg.knee, M(G.tor(0.12, 0.016, 12), GL, { outline: false }), 0, -0.04, 0, Math.PI / 2); put(lg.knee, M(G.tor(0.104, 0.016, 12), GL, { outline: false }), 0, -0.36, 0, Math.PI / 2);
        k.box(lg.knee, 0.14, 0.07, 0.17, GL, 0, -0.455, 0.08, 0, 0, 0, true);
      }
    },
  },

  /* ---------- Hải tặc ---------- */
  cook: {
    spec: () => base('#1b1b24', '#1b1b24', '#101014'),
    dress(k) {
      k.box(k.tp, 0.12, 0.34, 0.022, '#4a8ad8', 0, 0.42, 0.128); k.box(k.tp, 0.042, 0.28, 0.026, BLACK, 0, 0.4, 0.138, 0, 0, 0, true);
      for (const s of [-1, 1]) k.box(k.tp, 0.055, 0.34, 0.028, '#2c2c3a', s * 0.085, 0.43, 0.13, 0, 0, s * 0.2);
      for (let i = 0; i < 2; i++) k.sph(k.tp, 0.016, GOLD, 0.05, 0.18 + i * 0.09, 0.14, false);
      k.belt('#2c2c3a', 0.05, 0.03, 1.1);
      k.box(k.hh, 0.11, 0.014, 0.014, '#f4f0e6', -0.11, -0.155, 0.29, 0, 0.35, -0.3); k.sph(k.hh, 0.011, '#ff6a1a', -0.162, -0.137, 0.31, false); // điếu thuốc ở khoé miệng phải, đầu lửa cam
    },
  },

  /* ---------- Nhẫn giả ---------- */
  avenger: {
    spec: () => base('#e8e8f0', '#2a2a4a', '#2a2a4a', { sleeveShort: true, shin: WHITE }),
    dress(k) {
      k.tor(k.tp, 0.095, 0.04, '#2a3a6a', 0, 0.62, 0, Math.PI / 2); k.box(k.tp, 0.11, 0.24, 0.022, '#d9a888', 0, 0.52, 0.126, 0, 0, 0);
      k.tor(k.body, k.br * 1.28, 0.045, '#7a4ac0', 0, 0.05, 0, Math.PI / 2).scale.y = 0.72; k.tor(k.body, 0.08, 0.032, '#7a4ac0', 0, 0.06, -0.19);
      k.skirt('#2a2a4a', 0.18, 0.25, 0.3, -0.14); k.wrist('#2a2a4a', -0.2, 0.16); 
      k.katana('#7a4ac0', '#d8d8e0', -0.2, 0.02, 0, -0.19, Math.PI / 2 - 0.22);
    },
  },
  crowcloak: {
    spec: () => base('#16141c', '#16141c', '#16141c', { skirt: { c: '#16141c', r0: 0.19, r1: 0.34, h: 0.74, y: -0.34 } }),
    dress(k) {
      const cloud = (par, x, y, z, s) => { for (const [dx, dy, r] of [[0, 0, 0.055], [0.055, -0.008, 0.04], [-0.055, -0.008, 0.04]]) { k.sph(par, r * s, WHITE, x + dx * s, y + dy * s, z, false).scale.z = 0.25; k.sph(par, r * s * 0.78, '#c81e28', x + dx * s, y + dy * s, z + Math.sign(z) * 0.014, false).scale.z = 0.25; } };
      cloud(k.tp, 0.07, 0.32, 0.135, 1); cloud(k.tp, -0.05, 0.4, -0.14, 1.2); cloud(k.body, -0.11, -0.3, 0.27, 1.1); cloud(k.body, 0.12, -0.45, -0.3, 1.1);
      k.sleeve('#16141c', 0.105); k.cyl(k.tp, 0.105, 0.15, 0.18, '#16141c', 0, 0.67, -0.02); k.tor(k.tp, 0.105, 0.016, '#c81e28', 0, 0.76, -0.02, Math.PI / 2);
      leafBand(k.hh, '#262c4a');
    },
  },
  copyninja: {
    spec: () => base('#2a2e4a', '#2a2e4a', '#2a2e4a'),
    dress(k) {
      k.box(k.tp, 0.36, 0.42, 0.05, '#5a7a52', 0, 0.36, 0.118, 0, 0, 0, true); k.box(k.tp, 0.38, 0.42, 0.05, '#5a7a52', 0, 0.36, -0.118, 0, 0, 0, true);
      for (const s of [-1, 1]) k.box(k.tp, 0.12, 0.13, 0.03, '#4a6644', s * 0.095, 0.27, 0.155, 0, 0, 0, true);
      k.tor(k.tp, 0.1, 0.045, '#5a7a52', 0, 0.62, 0, Math.PI / 2); k.pads('#5a7a52', 0.095);
      ninMaskOn(k.hh, headGeo(k.shape, 0.2795, 48, 32), '#33406e'); ninBand(k.hh, '#28325c'); // khẩu trang trùm kín cằm, băng trán chữ Nhẫn
      k.cyl(k.tp, 0.06, 0.07, 0.15, '#2a345c', 0, 0.65, 0); // cổ áo lót cùng màu khẩu trang
      k.wrist('#4a4e66', -0.2, 0.14);
    },
  },

  /* ---------- Kiếm sĩ diệt quỷ ---------- */
  // Tanjiro (theo ảnh): haori ca rô xanh lá – đen phủ cả tay áo rộng, đồng phục đen cổ đứng cúc vàng, thắt lưng trắng,
  // xà cạp trắng quấn chéo, dép rơm; hoa tai hanafuda (thẻ trắng mặt trời đỏ), hòm gỗ sau lưng, kiếm đen
  waterblade: {
    spec: () => base('#1e1d27', '#1e1d27', '#f0ece4', { shin: '#ece8dc' }),
    dress(k) {
      const T = dsTex();
      haoriTex(k, T.tanjiro, T.tanjiroSl, [4, 2], [5, 1.5]);
      dsUniform(k, '#1e1d27');
      for (const lg of [k.LL, k.LR]) { for (let i = 0; i < 5; i++) put(lg.knee, M(G.tor(0.077, 0.007, 12), '#cfcabd'), 0, -0.1 - i * 0.065, 0, Math.PI / 2 + (i % 2 ? 0.18 : -0.18)); put(lg.knee, M(G.tor(0.078, 0.01, 12), '#2a2220'), 0, -0.05, 0, Math.PI / 2); }
      dsSandals(k);
      // hoa tai hanafuda: thẻ trắng, đĩa mặt trời đỏ, ba vạch đen
      for (const s of [-1, 1]) {
        const g = put(k.hh, new THREE.Group(), s * 0.29, -0.125, 0.01, 0, s * 0.45, 0);
        k.box(g, 0.042, 0.1, 0.008, '#f4f0e6', 0, 0, 0, 0, 0, 0, true); k.cyl(g, 0.014, 0.014, 0.006, '#d8302a', 0, 0.02, 0.006, Math.PI / 2, 0, 0, false);
        for (const y of [-0.014, -0.027, -0.04]) k.box(g, 0.03, 0.004, 0.003, '#2a2a30', 0, y, 0.006);
        k.box(g, 0.005, 0.03, 0.005, '#c8b890', 0, 0.062, 0);
      }
      // hòm gỗ sau lưng: viền sắt đen, quai vải be
      const WOOD = '#8a5a34';
      k.box(k.tp, 0.34, 0.46, 0.2, WOOD, 0, 0.26, -0.29);
      for (const y of [0.07, 0.45]) k.box(k.tp, 0.352, 0.03, 0.212, '#2a2220', 0, y, -0.29);
      k.box(k.tp, 0.03, 0.46, 0.212, '#2a2220', -0.17, 0.26, -0.29); k.box(k.tp, 0.03, 0.46, 0.212, '#2a2220', 0.17, 0.26, -0.29);
      k.box(k.tp, 0.1, 0.14, 0.012, '#6a4020', 0, 0.28, -0.396); k.box(k.tp, 0.03, 0.05, 0.02, '#2a2220', 0.08, 0.28, -0.4);
      for (const s of [-1, 1]) k.box(k.tp, 0.04, 0.5, 0.012, '#c8b890', s * 0.12, 0.3, 0.158);
      k.katana(BLACK, '#2a2a34');
    },
  },
  // Tengen Uzui (theo bản thiết kế): thân cơ bắp, áo đồng phục cộc tay xanh đen cổ chữ V, vòng tay vàng, bao cổ tay tím,
  // thắt lưng trắng, tạp dề lụa xanh – vàng, quần thụng đen, xà cạp trắng, tất tím; băng trán bạc gắn đá hồng và xích; hai vỏ đao đỏ bắt chéo sau lưng
  soundpillar: {
    spec: (p) => base('#1c2a26', '#1a1e22', '#3a2a5a', { sleeve: p.skin, sleeveShort: true, shin: '#ece8dc', scale: 1.1 }),
    dress(k, p) {
      const skin = p.skin, UNI = '#1c2a26', GO = '#e0b030', GO2 = '#a87a1e', PU = '#4a3a7a', SIL = '#d8dce6', GEM = '#e8b8e8', tp = k.tp, hh = k.hh;
      // tay cơ bắp cuồn cuộn
      const mm = (par, r, x, y, z, sx, sy, sz) => { const q = put(par, M(G.sph(r * 1.22, 16, 12), skin, { outline: true, ot: 1.07 }), x, y, z); q.scale.set(sx, sy, sz); return q; };
      for (const a of [k.L, k.R]) { mm(a.sh, 0.103, 0, -0.012, 0, 1.02, 1.04, 1.0); mm(a.sh, 0.077, 0, -0.165, 0.008, 1.0, 1.42, 1.02); mm(a.el, 0.068, 0, -0.09, 0, 1.0, 1.5, 1.0); }
      for (const s of [-1, 1]) k.sph(tp, 0.075, UNI, s * 0.19, 0.56, 0).scale.set(1.3, 0.8, 1.1); // vai áo rộng
      // cổ chữ V để lộ ngực
      k.box(tp, 0.085, 0.17, 0.02, skin, 0, 0.51, 0.15, 0, 0, 0); for (const s of [-1, 1]) k.box(tp, 0.05, 0.22, 0.024, UNI, s * 0.058, 0.5, 0.156, 0, 0, s * 0.22);
      k.box(tp, 0.03, 0.2, 0.02, UNI, 0, 0.3, 0.152); for (let i = 0; i < 3; i++) k.sph(tp, 0.014, GO, 0.0, 0.36 - i * 0.1, 0.165, false);
      k.box(tp, 0.08, 0.015, 0.01, WHITE, 0.11, 0.48, 0.16); // bảng tên
      k.cyl(tp, 0.09, 0.1, 0.07, UNI, 0, 0.66, 0); k.tor(tp, 0.095, 0.012, WHITE, 0, 0.69, 0, Math.PI / 2, 0, 0); // cổ áo đứng viền trắng
      // vòng tay vàng ở bắp tay, bao cổ tay tím có khoen vàng
      for (const a of [k.L, k.R]) { put(a.sh, M(G.cyl(0.108, 0.108, 0.09, 16), GO, { outline: true }), 0, -0.2, 0); put(a.sh, M(G.tor(0.11, 0.01, 16), GO2), 0, -0.165, 0, Math.PI / 2); put(a.sh, M(G.tor(0.11, 0.01, 16), GO2), 0, -0.235, 0, Math.PI / 2);
        put(a.el, M(G.cyl(0.078, 0.072, 0.12, 12), PU, { outline: true }), 0, -0.2, 0); for (const y of [-0.13, -0.15]) put(a.el, M(G.tor(0.08, 0.008, 12), GO), 0, y, 0, Math.PI / 2); }
      // thắt lưng trắng + khoá bạc
      k.belt(WHITE, 0.07, 0.05, 1.2); k.box(k.body, 0.08, 0.05, 0.02, SIL, 0, 0.05, k.br * 0.88 + 0.02, 0, 0, 0, true);
      // tạp dề lụa xanh – vàng trước và sau
      const apron = (z, rx) => { const g = put(k.body, new THREE.Group(), 0, -0.01, z, rx); k.box(g, 0.44, 0.42, 0.02, '#2f7a4a', 0, -0.21, 0, 0, 0, 0, true); for (let i = 0; i < 4; i++) k.box(g, 0.44, 0.022, 0.024, GO, 0, -0.06 - i * 0.1, 0, 0, 0, (i % 2 ? 0.12 : -0.12)); k.box(g, 0.44, 0.03, 0.024, '#5a3a8a', 0, -0.41, 0); };
      apron(-0.17, -0.12);
      for (const s of [-1, 1]) { const g = put(k.body, new THREE.Group(), s * 0.13, -0.01, 0.2, 0.16, 0, s * 0.12); k.box(g, 0.17, 0.4, 0.02, '#2f7a4a', 0, -0.2, 0, 0, 0, 0, true); for (let i = 0; i < 3; i++) k.box(g, 0.17, 0.02, 0.024, GO, 0, -0.08 - i * 0.11, 0, 0, 0, s * 0.2); k.box(g, 0.17, 0.03, 0.024, '#5a3a8a', 0, -0.39, 0); } // hai vạt lụa trước, hở giữa
      // quần thụng đen phồng to, bó vào xà cạp dưới gối
      for (const l of [k.LL, k.LR]) { put(l.hip, M(G.sph(0.13, 14, 10), '#1a1e22', { outline: true }), 0, -0.27, 0.0).scale.set(1.1, 1.55, 1.12); put(l.knee, M(G.sph(0.125, 14, 10), '#1a1e22', { outline: true }), 0, -0.02, 0.01).scale.set(1.2, 1.25, 1.2); for (let i = 0; i < 4; i++) put(l.knee, M(G.tor(0.072, 0.008, 12), '#d8d4c8'), 0, -0.15 - i * 0.07, 0, Math.PI / 2 + (i % 2 ? 0.15 : -0.15)); }
      // băng trán bạc + đá hồng lục giác + chuỗi hạt và xích hai bên
      k.tor(hh, 0.282, 0.05, SIL, 0, 0.12, 0, Math.PI / 2, 0, 0).scale.set(0.96, 1, 1);
      k.box(hh, 0.36, 0.11, 0.03, SIL, 0, 0.12, 0.268, 0, 0, 0, true);
      for (const s of [-1, 1]) { put(hh, M(G.cyl(0.045, 0.045, 0.025, 6), GEM, { outline: true }), s * 0.085, 0.12, 0.29, Math.PI / 2); put(hh, M(G.cyl(0.025, 0.025, 0.03, 6), '#fff0ff'), s * 0.085, 0.12, 0.3, Math.PI / 2); k.sph(hh, 0.02, GEM, s * 0.15, 0.09, 0.27, false); }
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) put(hh, M(G.sph(0.016, 8, 6), i % 2 ? '#f2f0f6' : '#c8ccd6'), s * 0.29, 0.06 - i * 0.045, 0.02); // chuỗi hạt rủ cạnh tai
      for (let i = 0; i < 9; i++) { const u = i / 8, x = -0.25 + u * 0.5; put(hh, M(G.tor(0.022, 0.006, 8), '#b8bcc8'), x, 0.16 - Math.sin(u * Math.PI) * 0.06, -0.29, 0, i % 2 ? Math.PI / 2 : 0, 0); } // xích vắt sau đầu
      // hai vỏ đao đỏ bắt chéo sau lưng + đai xích trắng chữ X
      for (const s of [-1, 1]) { const g = put(tp, new THREE.Group(), 0, 0.3, -0.2, 0, 0, s * 0.55); k.box(g, 0.07, 0.95, 0.04, '#9a1e22', 0, 0, 0, 0, 0, 0, true); k.cyl(g, 0.045, 0.045, 0.03, '#2a8a6a', 0, 0.49, 0); k.box(g, 0.028, 0.8, 0.045, '#f4f4f8', 0, 0, -0.005); }
    },
  },
  // Zenitsu (theo ảnh): haori vàng chuyển cam xuống gấu, hàng tam giác trắng; đồng phục đen, thắt lưng trắng;
  // xà cạp vàng – cam có tam giác trắng, dép rơm; kiếm chuôi vàng – trắng
  thunder: {
    spec: () => base('#1e1d27', '#1e1d27', '#f0ece4', { shin: '#f2b52a' }),
    dress(k) {
      const T = dsTex();
      haoriTex(k, T.zenitsu, T.zenitsuSl, [3, 1.6], [4, 1.2]);
      dsUniform(k, '#1e1d27');
      for (const lg of [k.LL, k.LR]) { put(lg.knee, outlined(new THREE.Mesh(G.cyl(0.086, 0.08, 0.3, 14), texMat(T.zenLeg, 3, 1.6)), 1.06), 0, -0.24, 0); put(lg.knee, M(G.tor(0.085, 0.012, 12), '#2a2220'), 0, -0.1, 0, Math.PI / 2); }
      dsSandals(k);
      k.katana('#f5d040', '#f5e8c8');
    },
  },
  flamepillar: {
    spec: () => base('#23232c', '#23232c', '#c9a06a', { shin: '#e8b84a', scale: 1.07 }),
    dress(k) {
      k.haori('#f6f2e8');
      for (let i = 0; i < 7; i++) { const x = -0.18 + i * 0.06, h = 0.17 + (i % 2) * 0.1; k.cone(k.body, 0.045, h, '#f0501a', x, -0.43 + h / 2, -0.165, 0.08, 0, 0, 4).scale.z = 0.3; k.cone(k.body, 0.026, h * 0.6, '#ffc02a', x, -0.43 + h * 0.3, -0.19, 0.08, 0, 0, 4).scale.z = 0.3; }
      for (const s of [-1, 1]) k.cone(k.body, 0.05, 0.2, '#f0501a', s * 0.15, -0.33, 0.142, 0, 0, 0, 4).scale.z = 0.25;
      k.belt(WHITE, 0.08, 0.05, 1.2); k.katana(RED, '#8a1a1a');
    },
  },
  /* ---------- Huyền Nguyệt (nhân vật nguyên bản) ---------- */
  // áo chiến xanh đêm viền bạc, giáp vai trái hình trăng khuyết, đai bạc, vạt dài; dạng quỷ (moonbladex) thêm mắt khắp người và gai xương
  moonblade: {
    spec: (p) => base('#10262e', '#0b161c', '#05090c', { skin: p.skin }),
    dress(k) { moonDress(k); },
  },
  moonbladex: {
    spec: (p) => base('#0a1a22', '#060e12', '#030608', { skin: p.skin, scale: 1.08 }),
    dress(k) {
      moonDress(k);
      const eye = (par, x, y, z, s) => { put(par, M(G.sph(0.03 * s, 8, 6), '#e8fffa', { outline: true, ot: 1.25 }), x, y, z).scale.set(1.5, 0.8, 0.6); put(par, M(G.sph(0.012 * s, 6, 5), '#04201a', { outline: false }), x, y, z + 0.02 * s); };
      for (const [x, y, s] of [[-0.09, 0.45, 1], [0.1, 0.36, 1.2], [-0.05, 0.24, 0.9], [0.06, 0.52, 0.8]]) eye(k.tp, x, y, torsoZ(y) + 0.03, s);
      for (const a of [k.L, k.R]) { eye(a.sh, 0, -0.1, 0.075, 0.9); eye(a.el, 0, -0.12, 0.06, 0.8); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(k.tp, M(G.cone(0.03, 0.26 - i * 0.05, 5), '#d8dccf', { outline: true }), s * (0.16 + i * 0.06), 0.66 - i * 0.02, -0.12, -0.5, 0, -s * (0.35 + i * 0.3));
    },
  },
  /* ---------- Muzan · David ---------- */
  // Kibutsuji Muzan (dạng người, theo bản thiết kế): vest trắng, gi-lê hoa văn paisley đỏ đô cúc vàng, sơ mi trắng cà vạt đen,
  // áo choàng đen cổ dựng cao lót đỏ thẫm, quần trắng, giày da nâu, móng tay sơn tím oải hương
  muzan: {
    spec: (p) => base('#f2f0ea', '#efede6', '#5a3a24', { skin: p.skin }),
    dress(k) {
      const W = '#f2f0ea', W2 = '#cfcabf', BK = '#141218', RL = '#5a0a14', GO = '#e0b44a', tp = k.tp, body = k.body, T = mzTex();
      // gi-lê paisley lộ giữa hai ve áo + hàng cúc vàng
      put(tp, outlined(new THREE.Mesh(G.box(0.16, 0.34, 0.02), texMat(T.paisley, 1.2, 2.4)), 1.05), 0, 0.31, torsoZ(0.31) + 0.006);
      for (let i = 0; i < 4; i++) { const y = 0.42 - i * 0.075; k.sph(tp, 0.012, GO, 0, y, torsoZ(y) + 0.02, false); }
      // sơ mi trắng cổ bẻ + cà vạt đen
      k.box(tp, 0.1, 0.09, 0.02, '#fbfbf8', 0, 0.535, torsoZ(0.535) + 0.004);
      for (const s of [-1, 1]) k.box(tp, 0.055, 0.04, 0.015, '#fbfbf8', s * 0.032, 0.595, 0.128, 0, 0, s * 0.6);
      k.box(tp, 0.036, 0.03, 0.022, BK, 0, 0.565, 0.142); k.box(tp, 0.03, 0.16, 0.012, BK, 0, 0.47, torsoZ(0.47) + 0.018, 0.05);
      // ve áo vest trắng chéo chữ V, đường viền xám
      for (const s of [-1, 1]) { k.box(tp, 0.075, 0.32, 0.02, W, s * 0.105, 0.42, torsoZ(0.42) + 0.008, 0, 0, s * 0.3, true); k.box(tp, 0.012, 0.3, 0.022, W2, s * 0.072, 0.42, torsoZ(0.42) + 0.016, 0, 0, s * 0.3); }
      // vạt áo vest dài qua hông, túi ngực có khăn đỏ
      for (const s of [-1, 1]) k.box(body, 0.15, 0.28, 0.03, W, s * 0.09, -0.11, 0.112, 0, 0, s * 0.06, true);
      k.box(body, 0.36, 0.28, 0.03, W, 0, -0.11, -0.118, 0.05, 0, 0, true);
      k.box(tp, 0.06, 0.012, 0.012, W2, 0.125, 0.42, torsoZ(0.42) + 0.012); k.box(tp, 0.03, 0.026, 0.012, '#b01a2a', 0.125, 0.436, torsoZ(0.436) + 0.012);
      // áo choàng đen: vạt sau dài tới gối lót đỏ, cầu vai trùm vai, hai vạt trước buông dọc người, cổ dựng cao loe ra sau đầu
      put(tp, M(G.box(0.58, 1.12, 0.03), BK, { outline: true, ot: 1.03 }), 0, 0.05, -0.19, 0.1);
      k.box(tp, 0.52, 1.06, 0.012, RL, 0, 0.07, -0.172, 0.1);
      for (const s of [-1, 1]) {
        put(tp, M(G.sph(0.13, 14, 10), BK, { outline: true }), s * 0.25, 0.565, -0.02).scale.set(1.0, 0.58, 1.18);
        k.box(tp, 0.05, 0.92, 0.03, BK, s * 0.255, 0.1, 0.07, 0, 0, s * 0.07, true);
      }
      put(tp, M(new THREE.CylinderGeometry(0.3, 0.13, 0.32, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), BK, { outline: false, side: THREE.DoubleSide }), 0, 0.76, -0.01);
      put(tp, M(new THREE.CylinderGeometry(0.296, 0.126, 0.31, 20, 1, true, Math.PI * 0.56, Math.PI * 0.88), RL, { outline: false, side: THREE.BackSide }), 0, 0.76, -0.005);
      // quần trắng ly thẳng
      for (const lg of [k.LL, k.LR]) { k.box(lg.hip, 0.01, 0.36, 0.01, W2, 0, -0.22, 0.088); k.box(lg.knee, 0.01, 0.3, 0.01, W2, 0, -0.2, 0.075); }
      // móng tay tím oải hương
      for (const a of [k.L, k.R]) for (let i = 0; i < 4; i++) put(a.hand, M(G.cone(0.01, 0.03, 4), '#b89ae8', { outline: false }), -0.03 + i * 0.02, -0.052, 0.03, Math.PI - 0.35, 0, 0);
    },
  },
  // Muzan dạng quỷ: cởi trần, da tái hằn gân thịt đỏ thẫm, miệng đầy răng trên vai và cánh tay, xúc tu xương nhiều đốt đầu lưỡi dao
  // mọc từ lưng, quần đỏ sẫm, vuốt đỏ (tóc trắng bạc dài – gân đỏ trên mặt vẽ trong heads.js)
  muzandemon: {
    spec: (p) => base(p.skin, '#4a0e16', '#2a0a0e', { sleeve: p.skin, skin: p.skin, scale: 1.04 }),
    dress(k, p) {
      const SK = p.skin, CR = '#a8101e', CR2 = '#6a0610', BN = '#ece4d6', BN2 = '#c8b8a2', tp = k.tp, body = k.body, T = mzTex(SK);
      k.fighter.torsoMesh.material = texMat(T.flesh);
      // cơ ngực, cầu vai
      for (const s of [-1, 1]) { put(tp, M(G.sph(0.1, 14, 10), SK, { outline: true, ot: 1.03 }), s * 0.088, 0.47, torsoZ(0.47) - 0.012).scale.set(1.25, 0.58, 0.3); put(tp, M(G.sph(0.08, 12, 9), SK, { outline: true }), s * 0.2, 0.56, 0).scale.set(1.3, 0.75, 1.1); }
      // miệng trên vai và cẳng tay: khe đỏ thẫm, viền thịt, hai hàm răng nhọn
      const mouth = (par, x, y, z, sc) => {
        const g = put(par, new THREE.Group(), x, y, z); g.scale.setScalar(sc);
        put(g, M(G.sph(0.05, 12, 8), '#2a0006', { outline: true, ot: 1.12 }), 0, 0, 0).scale.set(1, 0.5, 0.4);
        put(g, M(G.tor(0.05, 0.009, 14), CR), 0, 0, 0.006).scale.set(1, 0.5, 1);
        for (let i = 0; i < 5; i++) { put(g, M(G.cone(0.008, 0.024, 4), '#f4f0e8', { outline: false }), -0.032 + i * 0.016, 0.013, 0.014, Math.PI); put(g, M(G.cone(0.008, 0.02, 4), '#f4f0e8', { outline: false }), -0.03 + i * 0.016, -0.013, 0.014); }
      };
      for (const a of [k.L, k.R]) {
        mouth(a.sh, 0, 0.0, 0.07, 1.0); mouth(a.el, 0, -0.13, 0.052, 0.75);
        for (const [par, y, l, rz] of [[a.sh, -0.12, 0.16, 0.3], [a.sh, -0.22, 0.12, -0.4], [a.el, -0.05, 0.12, 0.5], [a.el, -0.22, 0.1, -0.3]]) k.box(par, 0.014, l, 0.012, CR, 0.02, y, 0.05, 0, 0, rz); // gân thịt
        put(a.hand, M(G.sph(0.062, 10, 8), SK, { outline: true }), 0, 0, 0);
        for (let i = 0; i < 4; i++) put(a.hand, M(G.cone(0.012, 0.08, 4), '#d01828', { outline: true, ot: 1.15 }), -0.03 + i * 0.02, -0.07, 0.035, Math.PI - 0.3, 0, 0); // vuốt đỏ
      }
      // quần đỏ sẫm, dải thắt lưng đen buông
      k.belt('#1a0408', 0.07, 0.05, 1.18); k.box(body, 0.06, 0.3, 0.015, '#1a0408', 0.1, -0.12, 0.12, 0.05, 0, 0.12, true);
      for (const lg of [k.LL, k.LR]) put(lg.knee, M(G.cyl(0.085, 0.078, 0.12, 12), '#2a0a0e', { outline: true }), 0, -0.34, 0);
      // xúc tu xương: các đốt trắng ngà nối bằng khớp thịt đỏ, đầu là lưỡi dao xương
      const up = new THREE.Vector3(0, 1, 0);
      const tentacle = (pts, r0, r1, n) => {
        const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
        for (let i = 0; i < n; i++) {
          const a = cv.getPoint(i / n), b = cv.getPoint((i + 1) / n), d = b.clone().sub(a), len = d.length(), r = +(r0 + (r1 - r0) * (i / n)).toFixed(3);
          const seg = M(G.cyl(+(r * 0.8).toFixed(3), r, +(len * 0.9).toFixed(3), 7), i % 2 ? BN : BN2, { outline: true, ot: 1.1 });
          seg.position.copy(a).add(b).multiplyScalar(0.5); seg.quaternion.setFromUnitVectors(up, d.normalize()); tp.add(seg);
          put(tp, M(G.sph(+(r * 1.1).toFixed(3), 8, 6), i ? CR : CR2, { outline: false }), a.x, a.y, a.z);
          if (i % 2) { const sp = M(G.cone(+(r * 0.5).toFixed(3), +(r * 2.2).toFixed(3), 4), BN, { outline: true, ot: 1.1 }); sp.position.copy(a).add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, r * 1.2, 0)); tp.add(sp); } // gai trên đốt
        }
        const e = cv.getPoint(1), t = cv.getTangent(1).normalize();
        const tip = M(G.cone(+(r1 * 1.9).toFixed(3), 0.26, 4), '#f6f0e4', { outline: true, ot: 1.06 }); tip.position.copy(e).addScaledVector(t, 0.12); tip.quaternion.setFromUnitVectors(up, t); tip.scale.set(1, 1, 0.3); tp.add(tip);
      };
      for (const s of [-1, 1]) {
        tentacle([[s * 0.07, 0.46, -0.12], [s * 0.3, 0.72, -0.42], [s * 0.6, 0.95, -0.5], [s * 0.86, 0.78, -0.36]], 0.05, 0.026, 8);
        tentacle([[s * 0.1, 0.3, -0.11], [s * 0.36, 0.24, -0.48], [s * 0.7, 0.36, -0.66], [s * 0.98, 0.12, -0.58]], 0.046, 0.024, 8);
        tentacle([[s * 0.05, 0.16, -0.1], [s * 0.2, -0.02, -0.4], [s * 0.42, -0.2, -0.6], [s * 0.6, -0.5, -0.56]], 0.04, 0.022, 7);
      }
    },
  },
  // David Martinez (Cyberpunk: Edgerunners): áo khoác vàng lửng mở phanh ngực trần, sọc trắng trên tay áo, cổ đứng ánh xanh,
  // đường ghép giáp cyberware trên ngực, dây chuyền, hai thắt lưng đen, dây đeo vàng nhạt buông thõng, quần túi hộp xanh mòng két sọc trắng chéo,
  // ủng xám, hai bàn tay cyber đen, xương sống cấy ghép phát sáng xanh lá
  david: {
    spec: (p) => base(p.skin, '#2b7b78', '#6e7278', { sleeve: '#f5d21e', skin: p.skin }),
    dress(k, p) {
      const Y = '#f5d21e', Y2 = '#d8b010', WH = '#f4f4f8', BK = '#17171c', TL = '#2b7b78', TL2 = '#1f5e5c', PY = '#efe6a8', GR = '#6e7278', GN = '#3aff8a', tp = k.tp, body = k.body;
      k.fighter.torsoMesh.material = texMat(dvTex(p.skin));
      // áo khoác vàng lửng: hai vạt mở hai bên ngực, lưng áo, gấu ngắn ngang ngực dưới
      for (const s of [-1, 1]) { k.box(tp, 0.095, 0.33, 0.03, Y, s * 0.16, 0.44, torsoZ(0.44) - 0.004, 0, -s * 0.35, s * 0.04, true); k.box(tp, 0.03, 0.33, 0.032, Y2, s * 0.115, 0.44, torsoZ(0.44) + 0.012, 0, -s * 0.35, s * 0.04); }
      k.box(tp, 0.45, 0.35, 0.03, Y, 0, 0.44, -0.132, 0, 0, 0, true);
      for (const s of [-1, 1]) put(tp, M(G.sph(0.1, 12, 9), Y, { outline: true }), s * 0.23, 0.565, 0).scale.set(1.15, 0.62, 1.05); // vai áo
      // cổ áo đứng ánh xanh óng
      put(tp, M(new THREE.CylinderGeometry(0.13, 0.11, 0.14, 18, 1, true, Math.PI * 0.18, Math.PI * 1.64), '#2a6aff', { outline: false, side: THREE.DoubleSide, emissive: '#0a2a7a' }), 0, 0.665, 0);
      put(tp, M(G.tor(0.13, 0.012, 18, Math.PI * 1.64), '#8ae8ff', { outline: false, emissive: '#2a8aff' }), 0, 0.735, 0, Math.PI / 2, 0, Math.PI * 0.68);
      // tay áo vàng: hai sọc trắng ở bắp tay, sọc dọc ngoài, cổ tay bo đen
      for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
        for (const y of [-0.19, -0.235]) put(a.sh, M(G.tor(0.062, 0.009, 14), WH), 0, y, 0, Math.PI / 2);
        k.box(a.el, 0.012, 0.2, 0.012, WH, s * 0.052, -0.12, 0);
        put(a.el, M(G.cyl(0.056, 0.058, 0.05, 12), BK, { outline: true }), 0, -0.235, 0);
        // bàn tay cyber đen, khớp ngón và đường dẫn xanh
        put(a.hand, M(G.sph(0.064, 12, 9), BK, { outline: true }), 0, 0, 0);
        for (let i = 0; i < 4; i++) put(a.hand, M(G.box(0.012, 0.03, 0.012), '#3a3a44', { outline: false }), -0.03 + i * 0.02, -0.05, 0.03);
        put(a.hand, M(G.box(0.05, 0.006, 0.006), GN, { outline: false, emissive: '#1aaa5a' }), 0, 0.012, 0.062);
      }
      // dây chuyền bạc, mặt dây
      put(tp, M(G.tor(0.085, 0.007, 16), '#c8ccd6'), 0, 0.6, 0.02, Math.PI / 2 - 0.5, 0, 0); k.box(tp, 0.02, 0.035, 0.008, '#c8ccd6', 0, 0.535, torsoZ(0.535) + 0.008, 0, 0, Math.PI / 4);
      // hai thắt lưng đen, khoá bạc
      k.belt(BK, 0.035, 0.075, 1.19); k.belt(BK, 0.035, 0.015, 1.22);
      for (const y of [0.075, 0.015]) k.box(body, 0.045, 0.03, 0.02, '#b8bcc6', 0.03, y, k.br * 0.89 + 0.012, 0, 0, 0, true);
      // dây đeo vàng nhạt buông thõng hai bên hông (trước và sau)
      for (const s of [-1, 1]) for (const z of [1, -1]) { const g = put(body, new THREE.Group(), s * 0.13, 0.02, z * 0.1, 0, 0, s * 0.12); k.box(g, 0.028, 0.34, 0.01, PY, 0, -0.17, 0, z * 0.12, 0, 0, true); k.box(g, 0.036, 0.022, 0.014, '#b8bcc6', 0, -0.33, z * 0.02); }
      // quần túi hộp: túi đùi, sọc trắng chéo, ủng xám cổ cao
      for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) {
        k.box(lg.hip, 0.07, 0.11, 0.045, TL2, s * 0.075, -0.26, 0.02, 0, 0, 0, true); k.box(lg.hip, 0.072, 0.02, 0.048, TL, s * 0.075, -0.21, 0.02);
        for (const [y, w] of [[-0.12, 0.2], [-0.2, 0.2]]) k.box(lg.hip, 0.016, w, 0.012, WH, 0, y, 0.088, 0, 0, s * 0.75);
        put(lg.knee, M(G.cyl(0.086, 0.08, 0.17, 12), GR, { outline: true }), 0, -0.35, 0); put(lg.knee, M(G.tor(0.086, 0.01, 12), '#4a4e54'), 0, -0.27, 0, Math.PI / 2);
        k.box(lg.knee, 0.145, 0.03, 0.29, '#3a3d42', 0, -0.485, 0.05);
      }
      // xương sống cấy ghép phát sáng xanh lá (lộ dưới gấu áo khoác lửng)
      for (let i = 0; i < 5; i++) { const y = 0.03 + i * 0.052; put(tp, M(G.box(0.034, 0.03, 0.02), GN, { outline: false, emissive: '#1ad86a' }), 0, y, -torsoZ(y) - 0.006); }
      k.box(tp, 0.012, 0.25, 0.01, '#1a2a1e', 0, 0.13, -torsoZ(0.13) - 0.002);
    },
  },
  // Cyberskeleton (David – chiêu Z, theo ảnh mẫu): cỗ máy quân dụng khổng lồ màu đen ám ô-liu. David cởi trần treo giữa khung thanh chống cam đỏ,
  // hai khối vai cao quá đầu, hai tấm giáp cánh tay to như khiên có vòng tròn đỏ sẫm, mỗi bên 4 khẩu súng, chân máy dài thay cho chân người.
  // fighter.skelRig: hai cụm vai + giáp (character.js cho đung đưa theo tay, bung ra lúc biến hình) · fighter.big: camera và bảng tên nâng theo cỡ máy
  davidskel: {
    spec: (p) => base(p.skin, '#1c1d1a', '#1c1d1a', { sleeve: p.skin, skin: p.skin, scale: 1.38 }),
    dress(k, p) {
      const DK = '#34352d', DK2 = '#20211c', GM = '#4e4f44', HI = '#6c6d5e', OR = '#e2501c', RG = '#a82c4c', tp = k.tp, body = k.body, F = k.fighter;
      const glow = (par, g, x, y, z, rx = 0, ry = 0, rz = 0) => put(par, M(g, '#ff6a24', { outline: false, emissive: '#d83a00', cast: false }), x, y, z, rx, ry, rz);
      // tấm giáp: đa giác nhìn từ trước, đùn dày d, vát cạnh; tâm hình đặt ở gốc để viền đen đều
      const slab = (par, key, pts, d, col, z, o = true) => {
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
        const g = geo('skel_' + key, () => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x - cx, y - cy)); const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); e.translate(0, 0, -d / 2); return e; });
        return put(par, M(g, col, { outline: o, ot: 1.03 }), cx, cy, z);
      };
      const rod = (par, r, a, b, col, lit) => { // thanh nối hai điểm
        const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = M(G.cyl(r, r, 1, 10), col, { outline: !lit, ot: 1.15, emissive: lit ? '#6a1800' : undefined });
        m.scale.y = d.length(); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); par.add(m); return m;
      };
      // súng trường gắn giáp, nòng hướng +Y
      const gun = (par, x, y, z, rz, sc = 1) => {
        const g = put(par, new THREE.Group(), x, y, z, 0, 0, rz); g.scale.setScalar(sc);
        k.box(g, 0.15, 0.46, 0.17, DK2, 0, 0, 0, 0, 0, 0, true); k.box(g, 0.1, 0.3, 0.19, GM, 0.01, 0.02, 0);
        k.box(g, 0.2, 0.12, 0.09, DK2, 0.13, -0.06, 0, 0, 0, 0.3, true); // băng đạn
        k.box(g, 0.1, 0.24, 0.12, DK2, 0, -0.33, 0, 0, 0, 0, true); // báng
        k.box(g, 0.11, 0.26, 0.12, DK, 0, 0.34, 0, 0, 0, 0, true); // ốp nòng
        k.cyl(g, 0.034, 0.034, 0.36, GM, 0, 0.6, 0); k.cyl(g, 0.052, 0.052, 0.12, DK2, 0, 0.76, 0);
        k.box(g, 0.05, 0.2, 0.05, DK2, -0.1, 0.08, 0, 0, 0, 0, true); // ống ngắm
        glow(g, G.box(0.03, 0.1, 0.012), 0, 0.1, 0.1);
      };

      // ---- David: thân trần có đường ghép cyberware, khối cơ ngực, cổ máy
      F.torsoMesh.material = texMat(dvTex(p.skin));
      for (const y of [0.05, 0.1]) put(tp, M(G.cyl(0.18, 0.18, 0.035, 16), y < 0.08 ? DK2 : GM, { outline: true }), 0, y - 0.03, 0).scale.z = 0.72; // vòng khoá eo
      for (const s of [-1, 1]) { // cơ ngực, chốt cắm hai bên ngực và sườn
        put(tp, M(G.sph(0.098, 14, 10), p.skin, { outline: false }), s * 0.085, 0.44, 0.075).scale.set(1.08, 0.66, 0.6); put(tp, M(G.sph(0.07, 12, 9), p.skin, { outline: false }), s * 0.12, 0.6, -0.01).scale.set(1.7, 0.6, 1);
        k.box(tp, 0.09, 0.008, 0.01, '#5a3a30', s * 0.085, 0.47, 0.13); k.box(tp, 0.008, 0.07, 0.01, '#5a3a30', s * 0.05, 0.43, 0.134); // đường ghép cyberware
        k.cyl(tp, 0.022, 0.022, 0.05, DK2, s * 0.13, 0.5, 0.115, Math.PI / 2); glow(tp, G.cyl(0.012, 0.012, 0.056, 8), s * 0.13, 0.5, 0.117, Math.PI / 2);
        k.box(tp, 0.045, 0.16, 0.1, DK2, s * 0.185, 0.26, 0, 0, 0, -s * 0.08, true);
      }

      // ---- khung lưng + thanh chống cam đỏ ôm quanh David
      k.box(tp, 0.62, 1.0, 0.34, DK2, 0, 0.42, -0.36, 0, 0, 0, true); k.box(tp, 0.36, 0.8, 0.12, DK, 0, 0.42, -0.57, 0, 0, 0, true);
      for (let i = 0; i < 4; i++) { k.box(tp, 0.42, 0.05, 0.06, GM, 0, 0.12 + i * 0.2, -0.62); glow(tp, G.box(0.2, 0.025, 0.02), 0, 0.22 + i * 0.2, -0.64); }
      for (const s of [-1, 1]) {
        rod(tp, 0.045, [s * 0.4, 0.95, -0.1], [s * 0.42, 0.0, 0.02], OR, true); // cột đứng
        rod(tp, 0.03, [s * 0.52, 0.86, 0.02], [s * 0.54, 0.05, 0.06], OR, true);
        rod(tp, 0.04, [s * 0.18, 0.78, -0.18], [s * 0.7, 0.86, -0.02], OR, true); // thanh ngang vai
        rod(tp, 0.036, [s * 0.2, 0.2, -0.16], [s * 0.6, 0.34, 0.04], OR, true);
        for (const y of [0.72, 0.4, 0.1]) k.box(tp, 0.22, 0.07, 0.13, DK2, s * 0.46, y, 0.02, 0, 0, s * 0.06, true); // đai kẹp
        for (const [r, x] of [[0.018, 0.16], [0.014, 0.22]]) rod(tp, r, [s * x, 0.98, -0.3], [s * (x + 0.2), 0.62, -0.05], DK2); // dây cáp
        k.box(tp, 0.14, 0.34, 0.2, DK, s * 0.3, 0.98, -0.34, 0, 0, -s * 0.2, true); // trụ sau gáy
      }

      // ---- hai cụm vai + giáp cánh tay + súng (dựng bên trái rồi lật gương)
      F.skelRig = [];
      for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
        const piv = put(tp, new THREE.Group(), s * 0.5, 0.8, -0.12), w = new THREE.Group(); w.scale.x = s; piv.add(w); // toạ độ trong w: x hướng ra ngoài
        const at = put(w, new THREE.Group(), -0.5, -0.8, 0); // về hệ toạ độ của thân
        // khối vai: cao quá đầu, vát góc
        slab(at, 'pod', [[0.4, 0.78], [0.36, 1.26], [0.52, 1.58], [0.98, 1.68], [1.28, 1.42], [1.32, 0.96], [1.08, 0.68], [0.62, 0.64]], 0.72, DK, -0.1);
        slab(at, 'podf', [[0.5, 0.92], [0.47, 1.24], [0.6, 1.47], [0.94, 1.54], [1.15, 1.35], [1.18, 1.0], [1.02, 0.8], [0.66, 0.78]], 0.06, GM, 0.29);
        slab(at, 'podf2', [[0.58, 1.0], [0.56, 1.22], [0.66, 1.38], [0.9, 1.43], [1.05, 1.29], [1.07, 1.05], [0.96, 0.9], [0.7, 0.88]], 0.05, DK2, 0.34, false);
        slab(at, 'podb', [[0.52, 0.9], [0.5, 1.3], [0.68, 1.5], [1.0, 1.5], [1.16, 1.28], [1.16, 0.96], [0.98, 0.8]], 0.1, DK2, -0.52);
        k.box(at, 0.5, 0.05, 0.5, HI, 0.76, 1.67, -0.1, 0, 0, 0.2); glow(at, G.box(0.03, 0.36, 0.03), 0.4, 1.02, 0.3, 0, 0, 0.08);
        for (const y of [1.08, 1.2]) glow(at, G.box(0.16, 0.025, 0.02), 0.82, y, 0.4);
        // khớp nối vai – giáp
        put(at, M(G.cyl(0.2, 0.2, 0.62, 16), DK2, { outline: true }), 1.08, 0.72, -0.04, Math.PI / 2); put(at, M(G.tor(0.14, 0.025, 20), OR, { emissive: '#6a1800' }), 1.08, 0.72, 0.28);
        // tấm giáp như khiên, mép ngoài đưa ra trước
        const sh = put(at, new THREE.Group(), 0.66, 0, 0.02, 0, -0.28, 0.06), q = put(sh, new THREE.Group(), -0.66, 0, 0);
        slab(q, 'plate', [[0.72, 0.62], [1.08, 1.02], [1.5, 1.08], [1.84, 0.7], [1.9, -0.12], [1.62, -0.86], [1.2, -1.02], [0.8, -0.62], [0.68, 0.0]], 0.24, DK, 0);
        slab(q, 'plate2', [[0.84, 0.52], [1.14, 0.86], [1.46, 0.9], [1.7, 0.6], [1.75, -0.1], [1.52, -0.7], [1.22, -0.82], [0.9, -0.52], [0.8, 0.0]], 0.05, DK2, 0.16, false);
        slab(q, 'plateb', [[0.86, 0.5], [1.16, 0.86], [1.5, 0.88], [1.72, 0.5], [1.72, -0.2], [1.5, -0.72], [1.2, -0.8], [0.88, -0.4]], 0.12, GM, -0.2);
        put(q, M(G.tor(0.25, 0.026, 32), RG, { emissive: '#4a0818' }), 1.08, 0.06, 0.225); put(q, M(G.tor(0.17, 0.012, 28), RG, { emissive: '#4a0818' }), 1.08, 0.06, 0.22); // vòng tròn đỏ sẫm
        for (const [x, y, l, r] of [[1.5, 0.3, 0.5, 0.1], [1.56, -0.2, 0.4, -0.1], [1.16, -0.52, 0.42, 1.2]]) k.box(q, 0.03, l, 0.03, HI, x, y, 0.2, 0, 0, r); // gân giáp
        rod(q, 0.035, [0.74, 0.5, -0.02], [0.86, -0.55, -0.02], OR, true); // ống thuỷ lực mép trong
        glow(q, G.box(0.03, 0.5, 0.03), 1.3, 0.1, -0.29); glow(q, G.box(0.03, 0.5, 0.03), 1.46, 0.1, -0.29);
        // súng: hai khẩu chĩa lên, một khẩu chĩa ngang ra ngoài, một khẩu chúc xuống
        gun(q, 1.76, 0.78, 0.26, -0.16, 1.15); gun(q, 1.3, 0.78, 0.32, 0.05, 1.0);
        gun(q, 1.62, -0.42, 0.32, -Math.PI / 2 - 0.12, 1.0); gun(q, 1.2, -0.72, 0.32, Math.PI + 0.2, 1.05);
        F.skelRig.push({ g: piv, a, s });
      }

      // ---- cánh tay máy (đấm thường và chiêu E): dài hơn tay người, nắm đấm to
      for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
        a.sh.position.x = s * 0.31; a.el.position.y = -0.42; a.hand.position.y = -0.42;
        put(a.sh, M(G.sph(0.115, 14, 10), p.skin, { outline: true }), -s * 0.03, 0.0, 0).scale.set(1.15, 0.95, 1); put(a.sh, M(G.sph(0.085, 14, 10), p.skin, { outline: true }), 0, -0.17, 0.01).scale.set(1, 1.5, 1.05); // vai, bắp tay trần
        put(a.sh, M(G.cyl(0.105, 0.105, 0.09, 14), DK2, { outline: true }), 0, -0.31, 0); glow(a.sh, G.cyl(0.108, 0.108, 0.018, 14), 0, -0.31, 0);
        put(a.el, M(G.cyl(0.1, 0.1, 0.22, 12), GM, { outline: true }), 0, 0, 0, 0, 0, Math.PI / 2);
        k.box(a.el, 0.23, 0.34, 0.24, DK, 0, -0.22, 0, 0, 0, 0, true); k.box(a.el, 0.25, 0.05, 0.26, GM, 0, -0.34, 0); rod(a.el, 0.022, [s * 0.13, -0.04, 0.06], [s * 0.13, -0.36, 0.06], OR, true);
        k.box(a.hand, 0.22, 0.18, 0.2, DK2, 0, -0.03, 0, 0, 0, 0, true);
        for (let i = 0; i < 4; i++) k.box(a.hand, 0.044, 0.09, 0.07, GM, -0.078 + i * 0.052, -0.12, 0.07, 0, 0, 0, true);
      }

      // ---- hông và chân máy: bỏ chân người, chân dài, gối và ống chân vuông khối, bàn chân lớn
      k.box(body, 0.62, 0.22, 0.42, DK2, 0, -0.06, -0.05, 0, 0, 0, true); k.box(body, 0.2, 0.26, 0.12, DK, 0, -0.12, 0.17, 0.15, 0, 0, true); glow(body, G.box(0.08, 0.03, 0.02), 0, -0.06, 0.245);
      for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) {
        for (const o of [...lg.hip.children]) if (o !== lg.knee) lg.hip.remove(o);
        for (const o of [...lg.knee.children]) lg.knee.remove(o);
        lg.hip.position.x = s * 0.3; lg.hip.scale.set(1.22, 1, 1.15); lg.knee.position.y = -0.74;
        put(lg.hip, M(G.cyl(0.15, 0.15, 0.3, 14), GM, { outline: true }), 0, 0, 0, 0, 0, Math.PI / 2);
        k.box(lg.hip, 0.27, 0.56, 0.32, DK, s * 0.02, -0.34, 0, 0, 0, 0, true); k.box(lg.hip, 0.2, 0.4, 0.06, GM, s * 0.02, -0.32, 0.17, 0, 0, 0, true); k.box(lg.hip, 0.08, 0.44, 0.26, DK2, s * 0.18, -0.3, 0, 0, 0, s * 0.05, true);
        rod(lg.hip, 0.03, [-s * 0.1, -0.05, 0.16], [-s * 0.12, -0.66, 0.14], OR, true);
        put(lg.knee, M(G.cyl(0.14, 0.14, 0.32, 14), DK2, { outline: true }), 0, 0, 0, 0, 0, Math.PI / 2); k.box(lg.knee, 0.24, 0.26, 0.1, GM, 0, 0.02, 0.17, -0.12, 0, 0, true);
        k.box(lg.knee, 0.32, 0.56, 0.36, DK, 0, -0.4, -0.01, 0, 0, 0, true); k.box(lg.knee, 0.22, 0.42, 0.06, DK2, 0, -0.4, 0.19, 0, 0, 0, true); glow(lg.knee, G.box(0.025, 0.3, 0.02), 0, -0.4, 0.23);
        k.box(lg.knee, 0.36, 0.06, 0.4, GM, 0, -0.62, -0.01);
        k.box(lg.knee, 0.38, 0.15, 0.62, DK2, 0, -0.75, 0.08, 0, 0, 0, true); for (const x of [-0.1, 0.1]) k.box(lg.knee, 0.15, 0.1, 0.18, GM, x, -0.77, 0.42, 0, 0, 0, true); // bàn chân, ngón
      }
      F.bodyY = 1.61; body.position.y = F.bodyY;
      F.idleOv = [0.02, 0.2, -0.35, 0, 0, 0, 0.02, 0.2, -0.35]; // tay máy buông hai bên, không che ngực
      F.big = { tag: 1.95, up: 2.4, back: 3.8 };
    },
  },
  /* ---------- Chú thuật hồi chiến ---------- */
  // Toji: dáng cơ bắp cuồn cuộn, áo thun đen bó sát cộc tay, quần dài ống rộng màu kem, giày đen; chú linh "con sâu" quấn quanh người
  toji: {
    spec: (p) => base('#19181e', '#d9d3c4', '#141418', { skin: p.skin, sleeveShort: true, scale: 1.1 }),
    dress(k, p) {
      const SH = '#19181e', SH2 = '#26252d', skin = p.skin, PA = '#d9d3c4', tp = k.tp;
      const m = (par, r, col, x, y, z, sx, sy, sz, o = false) => { const q = put(par, M(G.sph(r, 16, 12), col, { outline: o, ot: 1.06 }), x, y, z); q.scale.set(sx, sy, sz); return q; };
      // cơ bắp hằn qua lớp áo bó: ngực nở, xô rộng, cầu vai dày, 6 múi
      for (const s of [-1, 1]) {
        m(tp, 0.104, SH, s * 0.086, 0.45, 0.088, 1.06, 0.68, 0.56);
        m(tp, 0.092, SH, s * 0.165, 0.36, -0.02, 0.66, 1.6, 0.9);
        m(tp, 0.066, SH, s * 0.085, 0.6, -0.005, 1.65, 0.7, 1.05);
        m(tp, 0.078, SH, s * 0.07, 0.42, -0.09, 0.95, 1.5, 0.5);
        for (const y of [0.27, 0.19, 0.11]) m(tp, 0.038, SH2, s * 0.04, y, (k.br + (0.21 - k.br) * (y / 0.6)) * 0.64 - 0.014, 0.95, 0.75, 0.5);
      }
      for (const a of [k.L, k.R]) {
        m(a.sh, 0.108, SH, 0, -0.01, 0, 1.05, 1.06, 1.02, true); // vai trong tay áo
        put(a.sh, M(G.cyl(0.095, 0.098, 0.05, 14), SH2, { outline: true }), 0, -0.1, 0); // viền tay áo bó
        m(a.sh, 0.082, skin, 0, -0.18, 0.01, 1.0, 1.45, 1.05, true); // bắp tay
        m(a.el, 0.07, skin, 0, -0.09, 0, 1.0, 1.5, 1.0, true); // cẳng tay
        m(a.hand, 0.072, skin, 0, -0.005, 0, 1, 1, 1, true);
      }
      put(tp, M(G.cyl(0.07, 0.085, 0.12, 12), skin, { outline: true }), 0, 0.635, 0); // cổ to
      put(tp, M(G.tor(0.085, 0.014, 16), SH2), 0, 0.6, 0, Math.PI / 2); // cổ áo tròn
      // quần ống rộng, gấu túm, dây lưng
      k.belt('#2a2830', 0.05, 0.06, 1.16);
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.cyl(0.115, 0.12, 0.42, 14), PA, { outline: true }), 0, -0.2, 0);
        put(lg.knee, M(G.cyl(0.118, 0.1, 0.36, 14), PA, { outline: true }), 0, -0.17, 0);
        put(lg.knee, M(G.cyl(0.085, 0.08, 0.06, 14), '#c4bdac', { outline: true }), 0, -0.37, 0);
        k.box(lg.hip, 0.01, 0.36, 0.012, '#c4bdac', 0, -0.2, 0.118);
      }
      // chú linh con sâu: quấn chéo quanh thân, đầu tựa trên vai phải
      const W1 = '#8f8199', W2 = '#6e6178';
      for (let i = 0; i <= 30; i++) {
        const th = (i / 30) * Math.PI * 2.0 + 0.4, x = Math.cos(th) * 0.245, z = Math.sin(th) * 0.165, y = 0.3 + Math.cos(th) * 0.16;
        k.sph(tp, 0.045 - (i > 26 ? (i - 26) * 0.006 : 0), i % 3 ? W1 : W2, x, y, z, true).scale.set(1, 0.9, 1);
      }
      const hx = Math.cos(0.4) * 0.245 - 0.04, hz = Math.sin(0.4) * 0.165 + 0.03;
      const hd = new THREE.Group(); put(tp, hd, -hx, 0.58, hz * 0.6);
      k.sph(hd, 0.075, W1, 0, 0, 0, true).scale.set(1, 0.85, 1.15);
      for (const s of [-1, 1]) { k.sph(hd, 0.016, '#f4e86a', s * 0.035, 0.025, 0.07, false); k.sph(hd, 0.007, '#141016', s * 0.035, 0.025, 0.084, false); }
      k.box(hd, 0.08, 0.01, 0.02, '#3a2a3a', 0, -0.025, 0.083);
    },
  },
  // Gojo Satoru (đã tháo bịt mắt): cởi trần 6 múi, người cao ráo săn chắc, quần dài đồng phục cao chuyên đen ống suông, thắt lưng, giày đen
  satoru: {
    spec: (p) => base(p.skin, '#16182a', '#0c0c12', { skin: p.skin, sleeve: p.skin, scale: 1.12 }),
    dress(k, p) {
      const skin = p.skin, PA = '#16182a', PA2 = '#23263c';
      muscles(k, skin, { bulk: 1.05, line: '150,80,66', noShorts: true });
      // quần dài ống suông, gấu phủ giày, đường ly, cạp cao + thắt lưng đen khoá bạc
      k.belt('#0c0c14', 0.05, 0.065, 1.14); k.box(k.body, 0.05, 0.04, 0.014, '#c8ccd8', 0, 0.04, 0.142, 0, 0, 0, true);
      for (const lg of [k.LL, k.LR]) {
        put(lg.hip, M(G.cyl(0.112, 0.116, 0.42, 14), PA, { outline: true }), 0, -0.2, 0);
        put(lg.knee, M(G.cyl(0.114, 0.112, 0.4, 14), PA, { outline: true }), 0, -0.2, 0);
        k.box(lg.hip, 0.008, 0.38, 0.01, PA2, 0, -0.2, 0.116); k.box(lg.knee, 0.008, 0.36, 0.01, PA2, 0, -0.2, 0.114);
      }
    },
  },
  // Okkotsu Yuta (Jujutsu Kaisen 0): đồng phục trắng cổ đứng cao, vạt chéo cài lệch có cúc vàng xoắn gần cổ, tay áo rộng phồng, vạt áo dài qua hông,
  // dây thừng trắng thắt nút ngang eo, quần đen ống suông, giày cao cổ trắng; túi đựng kiếm đen đeo chéo sau lưng, dây vắt qua ngực
  yuta: {
    spec: (p) => base('#f3f3f0', '#1a1a20', '#f4f4f2', { skin: p.skin }),
    dress(k) {
      const W = '#f3f3f0', W2 = '#cfcfc8', W3 = '#e6e6e0', BK = '#1a1a20', BK2 = '#2c2c34', GO = '#d8b24a', tp = k.tp, body = k.body, V = (x, y, z) => new THREE.Vector3(x, y, z);
      const zf = (x, y) => 0.64 * Math.sqrt(Math.max(0, Math.pow(0.16 + 0.05 * y / 0.6, 2) - x * x)); // mặt trước thân áo tại (x, y)
      const along = (par, a, b, mesh) => { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); par.add(mesh); return L; };
      const strap = (par, a, b) => along(par, a, b, M(G.box(0.045, a.distanceTo(b) + 0.012, 0.012), BK2, { outline: false }));
      // cổ đứng cao ôm sát cổ, mép trên viền xám
      put(tp, M(G.cyl(0.103, 0.118, 0.13, 18), W, { outline: true, ot: 1.06 }), 0, 0.665, 0.004);
      k.tor(tp, 0.104, 0.007, W2, 0, 0.73, 0.004, Math.PI / 2, 0, 0);
      // vạt chéo: đường may từ chân cổ chéo xuống phía phải rồi thẳng xuống; 3 cúc vàng hình xoắn dọc vạt gần cổ
      const seam = [[0.02, 0.6], [-0.05, 0.53], [-0.1, 0.45], [-0.12, 0.38]];
      for (let i = 0; i < seam.length - 1; i++) { const [x0, y0] = seam[i], [x1, y1] = seam[i + 1], mx = (x0 + x1) / 2, my = (y0 + y1) / 2; k.box(tp, 0.012, Math.hypot(x1 - x0, y1 - y0) + 0.012, 0.008, W2, mx, my, zf(mx, my) + 0.004, 0, 0, Math.atan2(x1 - x0, y0 - y1)); }
      k.box(tp, 0.012, 0.38, 0.008, W2, -0.12, 0.19, zf(-0.12, 0.19) + 0.004, 0, -0.5, 0);
      for (const [x, y] of [[0.0, 0.585], [-0.045, 0.535], [-0.088, 0.47]]) { const z = zf(x, y) + 0.012; k.sph(tp, 0.016, GO, x, y, z); k.tor(tp, 0.008, 0.0025, '#8a6a22', x, y, z + 0.014); }
      // vạt áo dài qua hông + dây thừng trắng thắt nút bên trái, hai đầu dây buông có tua
      k.skirt(W, 0.2, 0.25, 0.32, -0.17);
      put(body, M(G.tor(0.19, 0.018, 26), '#dcdcd4', { outline: false }), 0, 0.03, 0, Math.PI / 2).scale.set(1, 0.76, 1);
      k.sph(body, 0.03, W3, 0.09, 0.025, 0.138);
      for (const [x, len, rz] of [[0.085, 0.2, 0.12], [0.105, 0.16, -0.15]]) { k.cyl(body, 0.009, 0.009, len, W3, x, 0.02 - len / 2, 0.14, 0, 0, rz, false); k.sph(body, 0.016, W3, x + Math.sin(-rz) * len, 0.02 - len, 0.14, false); }
      // tay áo rộng phồng, ống tay loe to ở cổ tay
      for (const a of [k.L, k.R]) {
        put(a.sh, M(G.cap(0.078, 0.2), W, { outline: true, ot: 1.06 }), 0, -0.16, 0);
        put(a.el, M(G.cyl(0.07, 0.108, 0.25, 14), W, { outline: true, ot: 1.05 }), 0, -0.14, 0);
        k.tor(a.el, 0.106, 0.008, W2, 0, -0.262, 0, Math.PI / 2, 0, 0);
      }
      // quần đen ống suông phủ cổ giày; giày cao cổ trắng: đế xám, dây giày
      for (const lg of [k.LL, k.LR]) {
        put(lg.knee, M(G.cyl(0.086, 0.09, 0.24, 12), BK, { outline: true }), 0, -0.21, 0);
        put(lg.knee, M(G.cyl(0.076, 0.08, 0.12, 12), W, { outline: true }), 0, -0.36, 0);
        k.box(lg.knee, 0.14, 0.028, 0.285, '#d2d2cc', 0, -0.47, 0.05, 0, 0, 0, true);
        for (let i = 0; i < 2; i++) k.box(lg.knee, 0.05, 0.008, 0.01, '#9a9aa4', 0, -0.34 - i * 0.03, 0.08);
        for (let i = 0; i < 3; i++) k.box(lg.knee, 0.06, 0.006, 0.012, '#9a9aa4', 0, -0.398, 0.03 + i * 0.04);
      }
      // túi đựng kiếm đen đeo chéo sau lưng (đầu trên nhô qua vai trái), nút buộc dây đỏ thẫm; dây đeo vắt qua vai trái, chéo ngực xuống hông phải
      const b0 = V(-0.18, -0.1, -0.17), b1 = V(0.2, 0.95, -0.27);
      along(tp, b0, b1, M(G.cyl(0.058, 0.058, b0.distanceTo(b1), 12), BK, { outline: true, ot: 1.08 }));
      for (const e of [b0, b1]) k.sph(tp, 0.058, BK, e.x, e.y, e.z);
      const tie = b0.clone().lerp(b1, 0.86); along(tp, tie.clone().addScaledVector(new THREE.Vector3().subVectors(b1, b0).normalize(), -0.02), tie.clone().addScaledVector(new THREE.Vector3().subVectors(b1, b0).normalize(), 0.02), M(G.cyl(0.062, 0.062, 0.04, 12), '#6a1a2a', { outline: false }));
      const s0 = V(0.17, 0.74, -0.22), s1 = V(0.15, 0.68, -0.05), s2 = V(0.13, 0.6, zf(0.13, 0.6) + 0.012), s3 = V(0, 0.32, zf(0, 0.32) + 0.012), s4 = V(-0.14, 0.04, zf(-0.14, 0.04) + 0.012), s5 = V(-0.2, 0.0, -0.05), s6 = V(-0.18, -0.06, -0.16);
      for (const [a, b] of [[s0, s1], [s1, s2], [s2, s3], [s3, s4], [s4, s5], [s5, s6]]) strap(tp, a, b);
    },
  },
  // K'Sante Tất tay (dạng sát thủ): áo khoác đỏ đô hoạ tiết thoi vàng, cuộn dây vàng quanh vai, khăn xanh, huy chương vàng trước ngực,
  // tạp dề tím hoa văn, quần xanh đen, giáp gối + ủng vàng đồng, cẳng tay bọc găng vàng to bản (giữ nguyên đầu)
  ksallout: {
    spec: () => base('#7a1e2e', '#1e2038', '#9a6a22'),
    dress(k) {
      const SK = '#6a3d27', MR = '#7a1a2c', MR2 = '#5a1220', GO = '#d9a63a', GO2 = '#a8741e', BR = '#8a5a1c', BL = '#2a4aa8', PU = '#5a3c8c', PU2 = '#7a5ab0', NV = '#1e2038', TE = '#3ae0c0';
      const tp = k.tp, body = k.body;
      const S = (par, r, col, x, y, z, sx, sy, sz, o = true) => { const q = put(par, M(G.sph(r, 16, 12), col, { outline: o, ot: 1.05 }), x, y, z); q.scale.set(sx, sy, sz); return q; };
      const dia = (par, w, col, x, y, z, ry = 0, rx = 0) => put(par, M(G.box(w, w, 0.012), col, { outline: false }), x, y, z, rx, ry, Math.PI / 4);
      // thân: cổ + áo khoác đỏ đô dày, vạt mở trước ngực
      put(tp, M(G.cyl(0.07, 0.08, 0.14, 10), SK, { outline: true }), 0, 0.64, 0);
      const R0 = 0.29, R1 = 0.23, ZS = 0.74;
      put(tp, M(G.cyl(R0, R1, 0.64, 20), MR, { outline: true, ot: 1.04 }), 0, 0.3, 0).scale.z = ZS;
      k.box(tp, 0.1, 0.5, 0.02, '#3a1a22', 0, 0.33, R0 * ZS - 0.01); // khe áo mở
      // hoạ tiết thoi vàng quanh áo (hàng trên + hàng dưới)
      for (const [y, rr] of [[0.47, 0.285], [0.14, 0.245]]) for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue; // chừa khe áo
        dia(tp, 0.075, GO, Math.sin(a) * rr, y, Math.cos(a) * rr * ZS + 0.004, a); dia(tp, 0.035, MR2, Math.sin(a) * (rr + 0.004), y, Math.cos(a) * (rr + 0.004) * ZS + 0.006, a);
      }
      // cầu vai đỏ đô phồng + cuộn dây vàng to quanh vai và cổ
      for (const sd of [-1, 1]) S(tp, 0.15, MR, sd * 0.3, 0.55, 0, 1.15, 0.95, 1.05);
      for (const [r, y, t] of [[0.27, 0.6, 0.045], [0.235, 0.66, 0.035]]) put(tp, M(G.tor(r, t, 10, 30), y > 0.62 ? GO2 : GO, { outline: true, ot: 1.08 }), 0, y, 0.01, Math.PI / 2).scale.set(1.1, 0.8, 1);
      // khăn xanh quấn cổ, đuôi khăn buông trước ngực
      put(tp, M(G.tor(0.12, 0.05, 10, 22), BL, { outline: true }), 0, 0.64, 0.02, Math.PI / 2 - 0.25);
      k.box(tp, 0.12, 0.26, 0.04, BL, -0.02, 0.48, 0.2, 0.2, 0, 0.12, true);
      // huy chương vàng: 1 lớn giữa ngực, 2 nhỏ hai bên, đeo bằng dây vàng
      const coin = (x, y, z, r) => { const c = put(tp, M(G.cyl(r, r, 0.035, 18), GO, { outline: true, ot: 1.1 }), x, y, z, Math.PI / 2); put(tp, M(G.cyl(r * 0.7, r * 0.7, 0.04, 16), GO2, { outline: false }), x, y, z + 0.003, Math.PI / 2); put(tp, M(G.tor(r * 0.45, r * 0.08, 6, 16), GO, { outline: false }), x, y, z + 0.024); return c; };
      coin(0.12, 0.42, 0.22, 0.085); coin(-0.15, 0.44, 0.21, 0.06); coin(0.2, 0.26, 0.19, 0.05);
      k.box(tp, 0.018, 0.2, 0.018, GO, 0.08, 0.53, 0.21, 0, 0, 0.5); k.box(tp, 0.018, 0.16, 0.018, GO, -0.11, 0.53, 0.2, 0, 0, -0.5);
      // đai lưng vàng + tạp dề tím hoa văn thoi trước và sau
      k.belt(GO2, 0.09, 0.05, 1.55); k.belt(GO, 0.03, 0.1, 1.58);
      k.box(body, 0.16, 0.08, 0.04, GO, 0, 0.06, 0.2, 0, 0, 0, true); k.sph(body, 0.028, TE, 0, 0.06, 0.225, false);
      for (const sd of [1, -1]) {
        const z = sd * 0.2, ap = put(body, M(G.box(0.42, 0.62, 0.025), PU, { outline: true, ot: 1.04 }), 0, -0.27, z, sd * 0.1);
        for (const [x, y] of [[0, -0.12], [-0.11, -0.3], [0.11, -0.3], [0, -0.48]]) dia(body, 0.11, sd > 0 ? '#c8304a' : PU2, x, y, z + sd * (0.02 - y * 0.1), 0, sd * 0.1);
        k.box(body, 0.42, 0.03, 0.03, GO, 0, -0.57, z + sd * 0.06, sd * 0.1); void ap;
      }
      put(body, M(G.cyl(0.21, 0.21, 0.22, 16), NV, { outline: true, ot: 1.05 }), 0, -0.04, 0).scale.z = 0.78; // hông
      // tay: bắp tay áo đỏ đô phồng + hoạ tiết thoi, cẳng tay găng vàng đồng to bản, nắm đấm bọc vàng
      for (const A of [k.R, k.L]) {
        put(A.sh, M(G.cap(0.105, 0.2), MR, { outline: true, ot: 1.06 }), 0, -0.15, 0);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; dia(A.sh, 0.06, GO, Math.sin(a) * 0.106, -0.16, Math.cos(a) * 0.106, a); }
        put(A.sh, M(G.tor(0.1, 0.022, 20), GO, { outline: true }), 0, -0.28, 0, Math.PI / 2);
        put(A.el, M(G.cyl(0.135, 0.1, 0.32, 14), GO, { outline: true, ot: 1.05 }), 0, -0.15, 0);
        for (const y of [-0.04, -0.15, -0.26]) put(A.el, M(G.tor(0.125 + y * 0.1, 0.018, 6, 18), BR, { outline: false }), 0, y, 0, Math.PI / 2);
        put(A.el, M(G.box(0.07, 0.07, 0.03), TE, { outline: false, emissive: TE }), 0, -0.15, 0.125, 0, 0, Math.PI / 4);
        S(A.hand, 0.1, GO2, 0, 0, 0, 1, 1, 1.1);
      }
      // chân: quần xanh đen, giáp gối vàng, ủng vàng đồng to
      for (const L of [k.LR, k.LL]) {
        put(L.hip, M(G.cap(0.1, 0.3), NV, { outline: true, ot: 1.06 }), 0, -0.22, 0);
        put(L.knee, M(G.cap(0.085, 0.3), NV, { outline: true, ot: 1.06 }), 0, -0.2, 0);
        S(L.knee, 0.1, GO, 0, 0.0, 0.05, 1, 0.9, 0.9); S(L.knee, 0.06, GO2, 0, 0.0, 0.12, 1, 0.8, 0.5, false);
        put(L.knee, M(G.cyl(0.1, 0.12, 0.2, 14), GO, { outline: true }), 0, -0.34, 0.0);
        put(L.knee, M(G.tor(0.11, 0.018, 6, 18), BR, { outline: false }), 0, -0.26, 0, Math.PI / 2);
        k.box(L.knee, 0.17, 0.1, 0.32, GO2, 0, -0.45, 0.05, 0, 0, 0, true);
        k.box(L.knee, 0.12, 0.06, 0.1, GO, 0, -0.41, 0.19, -0.4, 0, 0, true);
      }
    },
  },
};

// Marvel: vải thân Người Nhện (mảng đỏ vân lưới – sườn xanh, nhện đen trước ngực, nhện đỏ sau lưng), mặt nạ, vân lưới nhỏ, mảng chữ V;
// thân giáp Đội trưởng Mỹ (ngôi sao trắng, sọc đỏ, giáp bụng bạc). Thân là hình trụ: u = 0 giữa ngực, 0,25 bên trái, 0,5 giữa lưng.
let mvT = null;
const mvMat = (map) => { const m = toon('#ffffff').clone(); m.map = map; return m; };
function mvTex() {
  if (mvT) return mvT;
  const SR = '#c8202a', SB = '#1d3c84', WEB = 'rgba(16,8,12,0.78)';
  // vân lưới toả ra từ (cx, cy): nan thẳng + vòng võng vào giữa
  const webAt = (g, cx, cy, n, R, step, lw) => {
    g.strokeStyle = WEB; g.lineWidth = lw;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
    for (let r = step; r < R; r += step) {
      g.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (!i) { g.moveTo(x, y); continue; }
        const am = ((i - 0.5) / n) * Math.PI * 2, rm = r * 0.9; g.quadraticCurveTo(cx + Math.cos(am) * rm, cy + Math.sin(am) * rm, x, y);
      }
      g.stroke();
    }
  };
  const spider = (g, cx, cy, k, fill, edge) => { // nhện: thân, đầu, 8 chân gập
    g.lineCap = 'round'; g.lineJoin = 'round';
    const legs = [[[-14, -6], [-30, -26], [-34, -44]], [[-14, 0], [-34, -10], [-44, -22]], [[-14, 6], [-34, 16], [-42, 32]], [[-12, 12], [-28, 30], [-30, 50]]];
    const draw = (col, lw) => {
      g.strokeStyle = col; g.lineWidth = lw;
      for (const s of [-1, 1]) for (const L of legs) { g.beginPath(); L.forEach(([x, y], j) => g[j ? 'lineTo' : 'moveTo'](cx + s * x * k, cy + y * k)); g.stroke(); }
    };
    if (edge) draw(edge, 7 * k);
    draw(fill, 3.6 * k);
    for (const [ry, rx, oy] of [[20, 10, 4], [9, 8, -20]]) { g.beginPath(); g.ellipse(cx, cy + oy * k, rx * k, ry * k, 0, 0, 7); if (edge) { g.strokeStyle = edge; g.lineWidth = 4 * k; g.stroke(); } g.fillStyle = fill; g.fill(); }
  };
  const spTorso = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = SB; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.06)'; for (const x of [w * 0.25, w * 0.75]) g.fillRect(x - 30, 0, 60, h); // ánh sáng hai bên sườn
    const panel = (cx, b) => { g.moveTo(cx - 0.25 * w, 0); g.lineTo(cx + 0.25 * w, 0); g.lineTo(cx + 0.25 * w, h * 0.07); g.lineTo(cx + 0.15 * w, h * 0.45); g.lineTo(cx + b * w, h); g.lineTo(cx - b * w, h); g.lineTo(cx - 0.15 * w, h * 0.45); g.lineTo(cx - 0.25 * w, h * 0.07); g.closePath(); };
    const red = () => { g.beginPath(); panel(0, 0.11); panel(w, 0.11); panel(w / 2, 0.12); };
    red(); g.fillStyle = SR; g.fill();
    g.save(); red(); g.clip();
    for (const cx of [0, w]) webAt(g, cx, h * 0.3, 16, 700, 36, 2.4);
    webAt(g, w / 2, h * 0.34, 16, 700, 36, 2.4);
    g.strokeStyle = 'rgba(90,0,10,0.35)'; g.lineWidth = 6; // rãnh dưới cơ ngực
    for (const cx of [0, w]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 12, h * 0.42); g.quadraticCurveTo(cx + s * 70, h * 0.47, cx + s * 135, h * 0.36); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(8,10,30,0.8)'; g.lineWidth = 4; red(); g.stroke(); // đường viền giữa mảng đỏ – xanh
    for (const cx of [0, w]) spider(g, cx, h * 0.27, 1.5, '#0e0e12', null);
    spider(g, w / 2, h * 0.38, 2.0, '#c8202a', '#0e0e12'); // nhện đỏ viền đen sau lưng
  });
  const spHead = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = SR; g.fillRect(0, 0, w, h);
    for (const cx of [w * 0.25, w * 1.25, -w * 0.75]) webAt(g, cx, h * 0.54, 20, 420, 15, 1.6);
    g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.ellipse(w * 0.2, h * 0.3, 60, 30, 0, 0, 7); g.fill();
  });
  const spTile = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = SR; g.fillRect(0, 0, w, h); g.strokeStyle = WEB; g.lineWidth = 2.2;
    for (const x of [0, 64]) { g.beginPath(); g.moveTo(x + 1, 0); g.lineTo(x + 1, h); g.stroke(); }
    for (const y of [20, 84]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(32, y + 9, 64, y); g.quadraticCurveTo(96, y + 9, 128, y); g.stroke(); }
  }, 2);
  const spV = canvasTex(128, 128, (g, w, h) => {
    const tri = () => { g.beginPath(); g.moveTo(w * 0.11, 0); g.lineTo(w * 0.89, 0); g.lineTo(w * 0.5, h * 0.96); g.closePath(); };
    tri(); g.fillStyle = SR; g.fill(); g.save(); tri(); g.clip();
    g.strokeStyle = WEB; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(w * 0.5 + i * 15, 0); g.lineTo(w * 0.5, h); g.stroke(); }
    for (const y of [26, 56, 86]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(w * 0.5, y + 10, w, y); g.stroke(); }
    g.restore(); g.strokeStyle = 'rgba(8,10,30,0.8)'; g.lineWidth = 3; tri(); g.stroke();
  });
  const capTorso = canvasTex(1024, 512, (g, w, h) => {
    const NV = '#26345c', NV2 = '#1a2442', RD = '#b3262e', SIL = '#d6dae2';
    g.fillStyle = NV; g.fillRect(0, 0, w, h);
    g.strokeStyle = NV2; g.lineWidth = 4; // đường ghép giáp
    for (const x of [w * 0.2, w * 0.3, w * 0.7, w * 0.8]) { g.beginPath(); g.moveTo(x, h * 0.15); g.lineTo(x, h); g.stroke(); }
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    for (const cx of [0, w]) {
      for (const s of [-1, 1]) { // sọc đỏ ngang dưới vai, cơ ngực
        g.fillStyle = RD; g.beginPath(); g.moveTo(cx + s * 62, h * 0.3); g.lineTo(cx + s * 215, h * 0.24); g.lineTo(cx + s * 215, h * 0.3); g.lineTo(cx + s * 62, h * 0.36); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(10,16,40,0.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + s * 20, h * 0.46); g.quadraticCurveTo(cx + s * 80, h * 0.5, cx + s * 150, h * 0.42); g.stroke();
        g.fillStyle = RD; g.fillRect(cx + s * 46 - (s < 0 ? 16 : 0), h * 0.5, 16, h * 0.44); // sọc đỏ dọc hai bên bụng
      }
      for (const s of [-1, 1]) for (let r = 0; r < 3; r++) { // hai cột giáp bụng bạc
        const x0 = cx + (s < 0 ? -40 : 5), y0 = h * (0.52 + r * 0.14);
        g.fillStyle = SIL; g.fillRect(x0, y0, 35, h * 0.12); g.strokeStyle = '#6a7080'; g.lineWidth = 3; g.strokeRect(x0, y0, 35, h * 0.12);
      }
      g.beginPath(); // ngôi sao trắng viền sẫm giữa ngực
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 24 : 60; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, h * 0.27 + Math.sin(a) * r); }
      g.closePath(); g.fillStyle = '#f2f4f8'; g.fill(); g.strokeStyle = '#141c34'; g.lineWidth = 5; g.stroke();
    }
  });
  const imTorso = canvasTex(1024, 512, (g, w, h) => { // Iron Man Mark 85: đỏ sẫm, bụng vàng chia múi, đường vàng, rãnh giáp
    const RD = '#9c1a22', RD2 = '#6e1016', GD = '#dcae52', GD2 = '#a87c30', LN = 'rgba(40,6,10,0.75)';
    g.fillStyle = RD; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.07)'; for (const x of [w * 0.12, w * 0.88]) g.fillRect(x - 40, 0, 80, h); // ánh kim loại
    const ln = (pts, c = LN, lw = 4) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y * h)); g.stroke(); };
    const poly = (pts, fill, edge = LN, lw = 3) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y * h)); g.closePath(); g.fillStyle = fill; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = lw; g.stroke(); } };
    for (const cx of [0, w]) {
      for (const s of [-1, 1]) {
        const X = (v) => cx + s * v;
        poly([[X(22), 0.02], [X(60), 0.0], [X(190), 0.1], [X(180), 0.15], [X(56), 0.07], [X(22), 0.08]], GD, GD2); // đường vàng cổ – vai
        ln([[X(10), 0.1], [X(70), 0.13], [X(165), 0.2], [X(178), 0.42]]);                                          // viền tấm ngực
        ln([[X(18), 0.43], [X(80), 0.47], [X(150), 0.43], [X(178), 0.36]], LN, 5);                                   // rãnh dưới cơ ngực
        poly([[X(36), 0.37], [X(52), 0.35], [X(170), 0.5], [X(176), 0.58], [X(160), 0.58]], GD, GD2);              // vạch vàng chéo từ lò xuống sườn
        poly([[X(120), 0.6], [X(170), 0.6], [X(178), 0.98], [X(112), 0.98]], RD2, LN);                              // mảng sườn sẫm
        for (let r = 0; r < 3; r++) { const y0 = 0.5 + r * 0.155, x0 = s < 0 ? 8 : 8, xw = 92 - r * 6;               // bụng vàng 3 hàng × 2 cột
          poly([[X(x0), y0], [X(x0 + xw), y0 + 0.01], [X(x0 + xw - 6), y0 + 0.13], [X(x0), y0 + 0.13]], GD, GD2, 4);
          ln([[X(x0 + 8), y0 + 0.035], [X(x0 + xw - 10), y0 + 0.04]], 'rgba(255,240,200,0.5)', 3); }
      }
      ln([[cx, 0.48], [cx, 1]], LN, 6);
    }
    const bx = w / 2;
    poly([[bx - 18, 0.08], [bx + 18, 0.08], [bx + 22, 0.95], [bx - 22, 0.95]], GD, GD2);                         // sống lưng vàng
    for (const s of [-1, 1]) {
      ln([[bx + s * 30, 0.12], [bx + s * 150, 0.1], [bx + s * 175, 0.3], [bx + s * 120, 0.5], [bx + s * 30, 0.48]]); // bả vai
      ln([[bx + s * 30, 0.62], [bx + s * 150, 0.62]]); ln([[bx + s * 30, 0.78], [bx + s * 140, 0.78]]);
      poly([[bx + s * 60, 0.01], [bx + s * 200, 0.08], [bx + s * 196, 0.12], [bx + s * 58, 0.06]], GD, GD2);
    }
  });
  // mặt nạ Iron Man vẽ theo toạ độ góc trên vỏ cầu: u = góc phương vị (−1,2..1,2 rad quanh mặt trước), v = góc cực (0,25..2,65 rad từ đỉnh)
  const IMR = 0.292, IMY = 0.012, imUV = (W, H) => ([x, y]) => { const t = Math.acos(Math.max(-1, Math.min(1, (y - IMY) / IMR))), a = Math.asin(Math.max(-1, Math.min(1, x / (IMR * Math.sin(t))))); return [(a + 1.2) / 2.4 * W, (t - 0.25) / 2.4 * H]; };
  const imPath = (g, uv, pts, n = 6) => { g.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (let j = 0; j < n; j++) { const [X, Y] = uv([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); i || j ? g.lineTo(X, Y) : g.moveTo(X, Y); } }); g.closePath(); };
  const IM_PLATE = [[-0.028, 0.27], [0.028, 0.27], [0.046, 0.165], [0.085, 0.132], [0.165, 0.112], [0.182, 0.0], [0.172, -0.06], [0.128, -0.1], [0.1, -0.2], [0.04, -0.232], [-0.04, -0.232], [-0.1, -0.2], [-0.128, -0.1], [-0.172, -0.06], [-0.182, 0.0], [-0.165, 0.112], [-0.085, 0.132], [-0.046, 0.165]];
  const IM_EYE = (s) => [[0.03, 0.03], [0.126, 0.05], [0.14, 0.034], [0.112, 0.008], [0.04, 0.006]].map(([x, y]) => [s * x, y]);
  const imFace = canvasTex(512, 512, (g, w, h) => {
    const uv = imUV(w, h);
    imPath(g, uv, IM_PLATE); g.fillStyle = '#dcae52'; g.fill(); g.strokeStyle = '#7a5418'; g.lineWidth = 5; g.stroke();
    g.save(); imPath(g, uv, IM_PLATE); g.clip();
    g.fillStyle = 'rgba(255,240,190,0.35)'; imPath(g, uv, [[-0.02, 0.26], [0.02, 0.26], [0.03, 0.16], [-0.03, 0.16]]); g.fill(); // ánh sáng sống trán
    g.fillStyle = 'rgba(120,80,20,0.25)'; imPath(g, uv, [[0.12, 0.1], [0.18, 0.0], [0.13, -0.1], [0.1, -0.2], [0.14, -0.2], [0.2, 0]]); g.fill(); imPath(g, uv, [[-0.12, 0.1], [-0.18, 0.0], [-0.13, -0.1], [-0.1, -0.2], [-0.14, -0.2], [-0.2, 0]]); g.fill();
    g.restore();
    g.strokeStyle = '#5a3a12'; g.lineWidth = 4;
    for (const s of [-1, 1]) {
      imPath(g, uv, [[s * 0.046, 0.058], [s * 0.132, 0.074], [s * 0.134, 0.066], [s * 0.046, 0.05]]); g.fillStyle = '#9a6e26'; g.fill(); // gờ mày
      imPath(g, uv, IM_EYE(s)); g.fillStyle = '#f6feff'; g.fill(); g.strokeStyle = '#3a2410'; g.lineWidth = 4; g.stroke(); // khe mắt trắng
      imPath(g, uv, [[s * 0.104, -0.02], [s * 0.112, -0.02], [s * 0.094, -0.165], [s * 0.086, -0.165]]); g.fillStyle = '#3a2410'; g.fill(); // rãnh gò má
    }
    imPath(g, uv, [[-0.052, -0.152], [0.052, -0.152], [0.052, -0.143], [-0.052, -0.143]]); g.fillStyle = '#3a2410'; g.fill(); // khe miệng
  });
  const imFaceE = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const uv = imUV(w, h); for (const s of [-1, 1]) { imPath(g, uv, IM_EYE(s)); g.fillStyle = '#e8fcff'; g.fill(); } });
  return (mvT = { spTorso, spHead, spTile, spV, capTorso, imTorso, imFace, imFaceE });
}
// Tần Thủy Hoàng: hoạ tiết vảy đỏ, lụa đỏ – hồng
let qinT = null;
function qinTex() {
  if (qinT) return qinT;
  const scale = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#8a1a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a0a18'; g.lineWidth = 1;
    for (let y = 0, r = 0; y <= h + 8; y += 8, r++) for (let x = (r % 2) * 8 - 8; x <= w + 8; x += 16) { g.fillStyle = r % 2 ? '#c03040' : '#b02838'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 8, y); g.lineTo(x, y + 6); g.lineTo(x - 8, y); g.closePath(); g.fill(); g.stroke(); }
  });
  const sash = canvasTex(32, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#a01828'); gr.addColorStop(0.55, '#c83048'); gr.addColorStop(1, '#f0a0b0');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(w * 0.55, 0, 3, h); g.fillStyle = '#e8c060'; g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
  });
  return (qinT = { scale, sash });
}
// mặt trước thân (nam) ở độ cao y: thân là trụ thuôn bán kính 0,16 → 0,21, dẹt 0,64 theo trục Z
const torsoZ = (y) => (0.16 + 0.05 * Math.min(1, Math.max(0, y / 0.6))) * 0.64;
// vật liệu toon có ảnh: rx/ry = số lần lặp (khi có thì nhân bản ảnh để lặp riêng)
function texMat(tex, rx, ry) {
  let t = tex;
  if (rx) { t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || rx); t.needsUpdate = true; }
  const m = toon('#ffffff').clone(); m.map = t; return m;
}
// Kimetsu: vải haori vẽ một lần cho cả người (x: −0,23..0,23 · y: −0,45..0,61 theo toạ độ thân) rồi cắt cho từng mảnh
const HX0 = -0.23, HXW = 0.46, HY0 = -0.45, HYH = 1.06;
let dsT = null;
function dsTex() {
  if (dsT) return dsT;
  const checker = (g, w, h, n, c1, c2) => { const s = w / n; for (let j = 0; j * s < h; j++) for (let i = 0; i < n; i++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * s, j * s, s + 0.6, s + 0.6); } };
  const tri = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y - s * 0.55); g.lineTo(x + s * 0.5, y + s * 0.35); g.lineTo(x - s * 0.5, y + s * 0.35); g.closePath(); g.fill(); };
  // Tanjiro: ca rô xanh lá – đen
  const tanjiro = canvasTex(256, 592, (g, w, h) => checker(g, w, h, 7, '#2a8a5a', '#15161a'));
  const tanjiroSl = canvasTex(128, 128, (g, w, h) => checker(g, w, h, 2, '#2a8a5a', '#15161a'));
  // Zenitsu: vàng chuyển cam xuống gấu, hàng tam giác trắng so le
  const zenitsu = canvasTex(256, 592, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f8cc30'); gr.addColorStop(0.5, '#f6b82a'); gr.addColorStop(1, '#ee7418');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; for (let r = 0, y = 28; y < h; y += 50, r++) for (let x = (r % 2) * 32 + 16; x < w + 32; x += 64) tri(g, x, y, 30);
  });
  const zenitsuSl = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f8c42e'); gr.addColorStop(1, '#f19a22'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; for (const [x, y] of [[32, 36], [96, 36], [0, 98], [64, 98], [128, 98]]) tri(g, x, y, 30);
  });
  const zenLeg = canvasTex(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6c02e'); gr.addColorStop(1, '#ef8a1c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; for (const [x, y] of [[32, 40], [96, 40], [0, 98], [64, 98], [128, 98]]) tri(g, x, y, 26);
  });
  return (dsT = { tanjiro, tanjiroSl, zenitsu, zenitsuSl, zenLeg });
}
// một mảnh haori: nhân bản ảnh (dùng chung dữ liệu), đặt offset/repeat theo vị trí mảnh để hoạ tiết liền giữa các mảnh
function texPanel(par, tex, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const t = tex.clone(); t.repeat.set(w / HXW, h / HYH); t.offset.set((x - w / 2 - HX0) / HXW, (y - h / 2 - HY0) / HYH); t.needsUpdate = true;
  const m = toon('#ffffff').clone(); m.map = t;
  return put(par, outlined(new THREE.Mesh(G.box(w, h, d), m), 1.08), x, y, z, rx, ry, rz);
}
// haori: hai vạt trước + lưng (thân trên, thân dưới), tay áo rộng phủ vai, bắp tay và loe ở cẳng tay
function haoriTex(k, tex, sl, upR, lowR) {
  const { tp, body } = k;
  for (const s of [-1, 1]) texPanel(tp, tex, 0.12, 0.62, 0.035, s * 0.13, 0.28, 0.128, 0, 0, s * 0.05);
  texPanel(tp, tex, 0.42, 0.64, 0.035, 0, 0.28, -0.138);
  for (const s of [-1, 1]) texPanel(body, tex, 0.13, 0.42, 0.035, s * 0.14, -0.22, 0.118, 0, 0, s * 0.08);
  texPanel(body, tex, 0.42, 0.44, 0.035, 0, -0.22, -0.135, 0.08);
  for (const a of [k.L, k.R]) {
    put(a.sh, outlined(new THREE.Mesh(G.sph(0.086, 14, 10), texMat(sl, upR[0], upR[1] * 0.6)), 1.05), 0, 0, 0);
    put(a.sh, outlined(new THREE.Mesh(G.cyl(0.084, 0.096, 0.3, 14), texMat(sl, upR[0], upR[1])), 1.05), 0, -0.14, 0);
    put(a.el, outlined(new THREE.Mesh(G.cyl(0.078, 0.118, 0.22, 14), texMat(sl, lowR[0], lowR[1])), 1.05), 0, -0.1, 0);
  }
}
// đồng phục Sát Quỷ Đoàn: cổ đứng, hàng cúc vàng giữa ngực, thắt lưng trắng
function dsUniform(k, UNI) {
  const tp = k.tp;
  put(tp, M(G.cyl(0.085, 0.1, 0.09, 14), UNI, { outline: true }), 0, 0.635, 0);
  for (let i = 0; i < 3; i++) { const y = 0.48 - i * 0.12; put(tp, M(G.sph(0.011, 8, 6), '#c8a24a', { outline: false }), 0, y, torsoZ(y) + 0.004); }
  k.belt(WHITE, 0.08, 0.05, 1.2);
}
// dép rơm: đế nâu viền rộng, quai chéo trên mu bàn chân (chân mang tất tabi trắng)
function dsSandals(k) {
  for (const lg of [k.LL, k.LR]) {
    k.box(lg.knee, 0.15, 0.028, 0.3, '#8a6a42', 0, -0.488, 0.05, 0, 0, 0, true);
    for (const s of [-1, 1]) k.box(lg.knee, 0.075, 0.014, 0.02, '#3a2a22', s * 0.032, -0.402, 0.12, 0, s * 0.6, 0);
    k.box(lg.knee, 0.016, 0.014, 0.05, '#3a2a22', 0, -0.4, 0.15);
  }
}
function moonDress(k) {
  const NV = '#10262e', NV2 = '#1c4450', SV = '#c8d8e0', TL = '#2ad8c0', tp = k.tp, body = k.body;
  // cổ áo chéo viền bạc
  for (const s of [-1, 1]) { k.box(tp, 0.06, 0.34, 0.02, NV2, s * 0.075, 0.42, torsoZ(0.42) + 0.008, 0, 0, s * 0.34, true); k.box(tp, 0.012, 0.34, 0.022, SV, s * 0.048, 0.42, torsoZ(0.42) + 0.014, 0, 0, s * 0.34); }
  // giáp vai trái: ba lớp xếp + trăng khuyết
  for (let i = 0; i < 3; i++) put(tp, M(G.sph(0.14 - i * 0.012, 14, 10), i % 2 ? NV2 : SV, { outline: true }), 0.26 + i * 0.025, 0.58 - i * 0.055, 0).scale.set(1.05, 0.42, 1.15);
  put(tp, M(G.tor(0.06, 0.014, 16), TL, { outline: false }), 0.31, 0.62, 0.11, 0, 0, 0.8);
  // đai bạc + vạt dài trước sau
  k.belt(SV, 0.07, 0.05, 1.2);
  for (const s of [-1, 1]) { k.box(body, 0.14, 0.46, 0.025, NV, s * 0.1, -0.2, 0.11, 0, 0, s * 0.08, true); k.box(body, 0.14, 0.012, 0.03, SV, s * 0.118, -0.42, 0.11, 0, 0, s * 0.08); }
  k.box(body, 0.38, 0.66, 0.025, NV, 0, -0.3, -0.12, 0.08, 0, 0, true); k.box(body, 0.38, 0.014, 0.03, TL, 0, -0.62, -0.146, 0.08);
  // bao cổ tay, ống chân
  for (const a of [k.L, k.R]) put(a.el, M(G.cyl(0.062, 0.054, 0.16, 10), NV2, { outline: true }), 0, -0.16, 0);
  for (const lg of [k.LL, k.LR]) put(lg.knee, M(G.cyl(0.082, 0.07, 0.2, 10), NV2, { outline: true }), 0, -0.28, 0);
}
// Muzan: vải gi-lê paisley đỏ đô – vàng; thân dạng quỷ: da tái hằn gân thịt đỏ thẫm (vẽ theo màu da)
let mzP = null; const mzF = {};
function mzTex(skin = '#f3e6e0') {
  if (!mzP) mzP = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#5a1020'; g.fillRect(0, 0, w, h);
    const pais = (x, y, s, rot, c1, c2) => {
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
      g.fillStyle = c1; g.beginPath(); g.arc(0, 8, 12, 0, Math.PI * 2); g.moveTo(-12, 8); g.quadraticCurveTo(-14, -12, 6, -22); g.quadraticCurveTo(0, -8, 12, 8); g.fill();
      g.fillStyle = c2; g.beginPath(); g.arc(0, 8, 6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = c2; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 8, 9.5, 0, Math.PI * 2); g.stroke();
      g.restore();
    };
    pais(32, 36, 1, 0.4, '#c8902a', '#7a1a2a'); pais(96, 92, 1, -2.6, '#c8902a', '#7a1a2a'); pais(98, 26, 0.6, 2.2, '#e0b44a', '#5a1020'); pais(28, 100, 0.6, -0.8, '#e0b44a', '#5a1020');
    g.fillStyle = '#e0b44a'; for (const [x, y] of [[64, 64], [10, 64], [64, 6], [118, 64], [64, 122]]) { g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI * 2); g.fill(); }
  });
  if (!mzF[skin]) {
    let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    mzF[skin] = canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = skin; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.08)'; for (const x of [w * 0.22, w * 0.78]) g.fillRect(x - 40, 0, 80, h);
      g.strokeStyle = 'rgba(90,40,50,0.35)'; g.lineWidth = 5; // rãnh ngực, bụng
      for (const cx of [0, w]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 10, h * 0.42); g.quadraticCurveTo(cx + s * 70, h * 0.5, cx + s * 140, h * 0.38); g.stroke(); for (const y of [0.6, 0.72, 0.84]) { g.beginPath(); g.moveTo(cx + s * 8, h * y); g.lineTo(cx + s * 48, h * y - 6); g.stroke(); } }
      const vein = (x, y, a, len, wd) => { // gân thịt đỏ thẫm phân nhánh
        g.lineCap = 'round';
        for (let i = 0; i < len; i++) {
          const nx = x + Math.cos(a) * 14, ny = y + Math.sin(a) * 14;
          g.strokeStyle = '#6a0610'; g.lineWidth = wd + 3; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
          g.strokeStyle = '#b8121f'; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
          x = nx; y = ny; a += (rnd() - 0.5) * 0.9; wd = Math.max(1.5, wd * 0.93);
          if (rnd() < 0.12 && wd > 3) vein(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.6), Math.floor(len * 0.5), wd * 0.7);
        }
      };
      for (let i = 0; i < 16; i++) vein(rnd() * w, rnd() < 0.5 ? h * (0.05 + rnd() * 0.2) : h * (0.7 + rnd() * 0.28), rnd() * Math.PI * 2, 14 + Math.floor(rnd() * 12), 6 + rnd() * 5);
      for (const cx of [w * 0.25, w * 0.75]) vein(cx, h * 0.1, Math.PI / 2, 30, 10); // hai bên sườn
      vein(w * 0.5, h * 0.05, Math.PI / 2, 32, 11); // dọc sống lưng
    });
  }
  return { paisley: mzP, flesh: mzF[skin] };
}
// David: thân trần màu da – đường ghép giáp cyberware trên ngực, cơ bụng, xương sống cấy ghép xanh lá sau lưng
const dvT = {};
function dvTex(skin) {
  if (dvT[skin]) return dvT[skin];
  return (dvT[skin] = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = skin; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.08)'; for (const x of [w * 0.2, w * 0.8]) g.fillRect(x - 40, 0, 80, h);
    const ln = (pts, c = 'rgba(40,26,22,0.75)', lw = 3.5) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y * h)); g.stroke(); };
    for (const cx of [0, w]) {
      for (const s of [-1, 1]) {
        const X = (v) => cx + s * v;
        ln([[X(14), 0.42], [X(70), 0.48], [X(140), 0.38]], 'rgba(90,50,40,0.45)', 5); // rãnh dưới cơ ngực
        ln([[X(18), 0.16], [X(60), 0.13], [X(118), 0.18], [X(132), 0.3]]); ln([[X(20), 0.24], [X(70), 0.22], [X(110), 0.27]]); // tấm giáp ngực ghép
        ln([[X(40), 0.3], [X(44), 0.4]]); ln([[X(84), 0.29], [X(90), 0.4]]);
        for (const y of [0.58, 0.7, 0.82]) ln([[X(8), y], [X(46), y - 0.012]], 'rgba(90,50,40,0.4)', 4); // cơ bụng
        ln([[X(150), 0.5], [X(160), 0.9]], 'rgba(90,50,40,0.3)', 4);
      }
      ln([[cx, 0.1], [cx, 0.42]], 'rgba(40,26,22,0.75)', 3); ln([[cx, 0.5], [cx, 0.95]], 'rgba(90,50,40,0.35)', 4);
      g.fillStyle = 'rgba(40,26,22,0.55)'; for (const [dx, y] of [[-9, 0.2], [9, 0.2], [-9, 0.32], [9, 0.32]]) { g.beginPath(); g.arc(cx + dx, y * h, 3, 0, 7); g.fill(); } // ốc vít giáp
    }
    const bx = w / 2; g.fillStyle = '#1a2a1e'; g.fillRect(bx - 16, 0, 32, h); g.fillStyle = '#3aff8a'; for (let y = 10; y < h; y += 42) g.fillRect(bx - 11, y, 22, 26); // xương sống cấy ghép
  }));
}
export function dressCostume(id, ctx, p) { const c = COSTUMES[id]; if (c) c.dress(kit(ctx), p); }
