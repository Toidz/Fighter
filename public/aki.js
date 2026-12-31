// Mô hình riêng của Aki Hayakawa: đầu Quỷ Cáo (chiêu Kon) và thân Quỷ Súng (chiêu Z).
import * as THREE from 'three';
import { M, G, put } from './gfx.js';

const UP = new THREE.Vector3(0, 1, 0);
// hình nón mọc từ điểm p theo hướng d
function spike(par, col, p, d, h, r, o = { outline: true, ot: 1.07 }, seg = 6) {
  const v = new THREE.Vector3(...d).normalize(), m = M(G.cone(r, h, seg), col, o);
  m.position.set(...p).addScaledVector(v, h / 2); m.quaternion.setFromUnitVectors(UP, v); par.add(m); return m;
}

/* ---------------------------------------------------------------- Quỷ Cáo: đầu cáo linh khổng lồ, mõm hướng +z, dài ~3 đơn vị
   trả về { group, jaw } – jaw.rotation.x: 0 = ngậm, dương = há */
export function foxHead() {
  const FUR = '#d8d8de', FUR2 = '#aeaeb8', DARK = '#3a2024', NOSE = '#17131a', TOOTH = '#f2eee2';
  const g = new THREE.Group(), jaw = new THREE.Group();
  const ball = (par, col, r, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = put(par, M(G.sph(r, 20, 14), col, { outline: true, ot: 1.03 }), x, y, z); m.scale.set(sx, sy, sz); return m; };
  ball(g, FUR, 0.78, 0, 0.12, -0.35, 1.05, 0.95, 1.05); // sọ
  ball(g, FUR2, 0.72, 0, -0.05, -0.9, 1.05, 1, 0.9);    // gáy
  put(g, M(G.cyl(0.2, 0.46, 1.25, 16), FUR, { outline: true, ot: 1.04 }), 0, 0.02, 0.65, Math.PI / 2).scale.set(1.1, 1, 0.78); // mõm trên
  ball(g, NOSE, 0.19, 0, 0.1, 1.3, 1.15, 0.85, 0.8);
  // hàm dưới xoay quanh khớp sau
  jaw.position.set(0, -0.28, -0.15); g.add(jaw);
  put(jaw, M(G.cyl(0.13, 0.34, 1.25, 14), FUR2, { outline: true, ot: 1.05 }), 0, -0.1, 0.66, Math.PI / 2).scale.set(1.15, 1, 0.6);
  put(g, M(G.box(0.62, 0.06, 1.1), DARK), 0, -0.27, 0.55); put(jaw, M(G.box(0.46, 0.05, 1.05), DARK), 0, 0.01, 0.6); // khoang miệng
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) { // răng
      const u = i / 6, z = 0.25 + u * 0.95, w = 0.4 - u * 0.21, big = i === 5;
      spike(g, TOOTH, [s * w, -0.25, z], [0, -1, 0.05], big ? 0.3 : 0.15, big ? 0.07 : 0.055);
      spike(jaw, TOOTH, [s * w * 0.82, -0.02, z - 0.02], [0, 1, 0.05], big ? 0.24 : 0.12, big ? 0.06 : 0.045);
    }
    // tai cao, lòng tai sẫm
    spike(g, FUR, [s * 0.4, 0.66, -0.55], [s * 0.3, 1, -0.15], 0.95, 0.27, { outline: true, ot: 1.04 }, 4);
    spike(g, DARK, [s * 0.4, 0.72, -0.47], [s * 0.3, 1, -0.15], 0.72, 0.16, {}, 4);
    // ba mắt mỗi bên: tròng cam vằn vòng tròn, mí viền đen
    for (const [x, y, z, r] of [[0.46, 0.42, 0.22, 0.19], [0.74, 0.3, -0.18, 0.12], [0.82, 0.14, -0.52, 0.1]]) {
      const e = put(g, new THREE.Group(), s * x, y, z); e.lookAt(s * (x * 2.6), y * 1.5, z + 0.75);
      const disc = (rad, col, zz) => { const m = new THREE.Mesh(new THREE.CircleGeometry(rad, 24), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); m.position.z = zz; m.scale.y = 0.68; e.add(m); };
      disc(r * 1.22, '#14080a', 0.02); disc(r, '#e8641a', 0.03); disc(r * 0.72, '#8a2408', 0.034); disc(r * 0.52, '#ff8a2a', 0.038); disc(r * 0.3, '#8a2408', 0.042); disc(r * 0.13, '#ffd24a', 0.046);
      spike(g, FUR2, [s * (x - 0.08), y + r * 0.9, z + 0.02], [s * 0.8, 0.25, -0.7], r * 2.4, r * 0.42); // lông mày
    }
  }
  // lông chĩa ra sau thành từng lớp quanh má và cổ
  for (let ring = 0; ring < 4; ring++) {
    const n = 16 + ring * 2, z = -0.25 - ring * 0.32, rad = 0.66 + (ring < 3 ? ring * 0.08 : 0.06);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.2, x = Math.sin(a) * rad, y = Math.cos(a) * rad * 0.9;
      if (ring === 0 && y > 0.1) continue; // chừa chỗ cho mắt
      spike(g, (i + ring) % 3 ? FUR : FUR2, [x, y, z], [Math.sin(a) * 0.45, Math.cos(a) * 0.45 - 0.08, -1], 0.4 + ((i * 7) % 5) * 0.045, 0.14, { outline: true, ot: 1.06 }, 4);
    }
  }
  // gáy và lưng cổ phủ kín lông (người chơi nhìn đầu cáo từ phía sau)
  for (let ring = 0; ring < 3; ring++) for (let i = 0, n = 14 - ring * 4; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ring, rad = 0.55 - ring * 0.2, x = Math.sin(a) * rad, y = Math.cos(a) * rad * 0.9 - 0.05;
    spike(g, (i + ring) % 2 ? FUR : FUR2, [x, y, -1.3 - ring * 0.14], [x * 0.5, y * 0.5 - 0.15, -1], 0.36, 0.17, { outline: true, ot: 1.06 }, 4);
  }
  return { group: g, jaw };
}

/* ---------------------------------------------------------------- Quỷ Súng (kit của costumes.js) */
const GUN = '#3a3c44', GUN2 = '#202127', STEEL = '#9a9ea8', BONE = '#d8ccb4', FLESH = '#c89a94', HIDE = '#4a3a50', BRASS = '#c89a3a';
function rifle(par, x, y, z, rx, ry, rz, s = 1) { // nòng hướng +y
  const r = put(par, new THREE.Group(), x, y, z, rx, ry, rz); r.scale.setScalar(s);
  const b = (w, h, d, col, px, py, pz, a = 0) => put(r, M(G.box(w, h, d), col, { outline: true, ot: 1.06 }), px, py, pz, a);
  b(0.06, 0.34, 0.085, GUN, 0, 0, 0);                 // thân súng
  b(0.05, 0.2, 0.11, GUN2, 0, -0.26, -0.012);         // báng
  b(0.045, 0.19, 0.055, GUN2, 0, 0.26, 0.005);        // ốp tay
  b(0.036, 0.07, 0.15, GUN2, 0, 0.0, 0.11, -0.25);    // băng đạn
  put(r, M(G.cyl(0.014, 0.014, 0.28, 8), STEEL, { outline: true }), 0, 0.48, 0.005); // nòng
}
export function dressGunFiend(k) {
  const tp = k.tp;
  // đầu: sọ dài há miệng răng nhọn, khẩu súng ngắn khổng lồ cắm xuyên, họng súng nhìn thẳng phía trước
  k.hh.parent.children[0].visible = false; // bỏ đầu tròn mặc định
  const hh = put(k.hh, new THREE.Group(), 0, 0, 0); hh.scale.setScalar(1.15);
  put(hh, M(G.sph(0.2, 16, 12), BONE, { outline: true }), 0, -0.02, -0.02).scale.set(0.85, 1.1, 1);
  put(hh, M(G.box(0.2, 0.2, 0.66), GUN, { outline: true }), 0, 0.17, 0.06);          // khoá nòng
  put(hh, M(G.box(0.21, 0.035, 0.6), STEEL, { outline: true }), 0, 0.27, 0.06);
  for (let i = 0; i < 5; i++) put(hh, M(G.box(0.215, 0.14, 0.014), GUN2), 0, 0.16, -0.25 + i * 0.035);
  put(hh, M(G.cyl(0.082, 0.082, 0.1, 16), STEEL, { outline: true }), 0, 0.17, 0.42, Math.PI / 2);
  put(hh, M(G.cyl(0.05, 0.05, 0.11, 16), '#050507'), 0, 0.17, 0.425, Math.PI / 2);
  put(hh, M(G.box(0.16, 0.08, 0.14), '#1a0c10'), 0, -0.13, 0.13);                     // miệng
  put(hh, M(G.box(0.15, 0.06, 0.17), BONE, { outline: true }), 0, -0.24, 0.09, 0.25);  // hàm dưới
  for (let i = -3; i <= 3; i++) { spike(hh, '#f4eee0', [i * 0.025, -0.085, 0.19], [0, -1, 0.1], 0.06, 0.012, {}); spike(hh, '#f4eee0', [i * 0.022, -0.205, 0.165], [0, 1, 0.1], 0.055, 0.011, {}); }
  for (const s of [-1, 1]) { put(hh, M(G.sph(0.045, 10, 8), '#14080c'), s * 0.09, 0.0, 0.15); put(hh, M(G.sph(0.018, 8, 6), '#ff8a2a'), s * 0.09, 0.0, 0.19); }
  // ngực: khối thịt nhạt lổn nhổn sọ nhỏ, viền gai xương; bụng là các vòng xương sườn
  put(tp, M(G.sph(0.25, 18, 14), FLESH, { outline: true }), 0, 0.42, 0.06).scale.set(1.25, 0.95, 0.85);
  for (const [x, y] of [[-0.16, 0.5], [-0.05, 0.53], [0.07, 0.51], [0.17, 0.47], [-0.11, 0.42], [0.01, 0.43], [0.12, 0.39], [-0.18, 0.36], [-0.05, 0.33], [0.06, 0.31]]) {
    const z = 0.06 + 0.213 * Math.sqrt(Math.max(0.1, 1 - (x / 0.31) ** 2 - ((y - 0.42) / 0.24) ** 2));
    put(tp, M(G.sph(0.04, 10, 8), BONE, { outline: true, ot: 1.08 }), x, y, z);
    for (const s of [-1, 1]) put(tp, M(G.sph(0.01, 6, 4), '#2a1014'), x + s * 0.015, y + 0.006, z + 0.036);
  }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); spike(tp, BONE, [c * 0.29, 0.42 + s * 0.215, 0.13], [c, s, 0.45], 0.13, 0.026); }
  for (let i = 0; i < 4; i++) put(tp, M(G.tor(0.19 - i * 0.02, 0.016, 24), BONE, { outline: true, ot: 1.08 }), 0, 0.22 - i * 0.06, 0, Math.PI / 2).scale.y = 0.72;
  put(tp, M(G.sph(0.13, 14, 10), BONE, { outline: true }), 0, -0.01, 0.04).scale.set(1.4, 0.7, 0.9); // xương chậu
  // sống lưng
  for (let i = 0; i < 9; i++) put(tp, M(G.box(0.085, 0.045, 0.06), BONE, { outline: true }), 0, 0.02 + i * 0.066, -0.17);
  // vai cuồn cuộn + chùm súng xoè sau lưng
  for (const s of [-1, 1]) {
    put(tp, M(G.sph(0.15, 14, 10), HIDE, { outline: true }), s * 0.31, 0.55, -0.01).scale.set(1.15, 0.9, 0.95);
    for (const [x, y, z, a, sc] of [[0.14, 0.62, -0.22, 0.25, 1.05], [0.27, 0.57, -0.25, 0.7, 1], [0.33, 0.43, -0.23, 1.15, 0.95], [0.3, 0.27, -0.2, 1.75, 0.85]]) rifle(tp, s * x, y, z, -0.12, 0, -s * a, sc);
  }
  // hai cẳng tay bọc súng, nòng chĩa xuống
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
    put(a.sh, M(G.sph(0.095, 12, 9), HIDE, { outline: true }), 0, -0.14, 0).scale.set(1, 1.6, 1);
    rifle(a.el, s * 0.09, -0.19, 0.01, Math.PI, 0, 0, 1.05); rifle(a.el, s * 0.02, -0.14, -0.1, Math.PI, 0, s * 0.12, 0.85);
  }
  // không chân: các dây đạn dài lượn thay cho thân dưới
  for (const lg of [k.LL, k.LR]) lg.hip.visible = false;
  const pelvis = k.body;
  [[-0.13, -0.3, 0.02], [-0.06, -0.12, 0.12], [0.05, 0.1, 0.1], [0.13, 0.3, -0.02], [-0.04, -0.2, -0.12], [0.07, 0.22, -0.11]].forEach(([x, dx, z], n) => {
    const sway = n % 2 ? 1 : -1, path = new THREE.CatmullRomCurve3([[x, -0.04, z], [x + dx * 0.4, -0.3, z * 1.6 + sway * 0.05], [x + dx * 0.55, -0.58, z - sway * 0.1], [x + dx * 1.15, -0.86, z + sway * 0.06]].map((v) => new THREE.Vector3(...v)));
    const N = 22;
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = path.getPoint(u), t = path.getTangent(u), link = put(pelvis, new THREE.Group(), p.x, p.y, p.z);
      link.quaternion.setFromUnitVectors(UP, t);
      put(link, M(G.box(0.085, 0.022, 0.018), GUN2), 0, 0, -0.012);
      put(link, M(G.cyl(0.014, 0.014, 0.085, 6), BRASS, { outline: true, ot: 1.12 }), 0, 0, 0.004, 0, 0, Math.PI / 2);
      put(link, M(G.cone(0.014, 0.03, 6), '#8a5a2a'), 0.055, 0, 0.004, 0, 0, -Math.PI / 2);
    }
  });
}
