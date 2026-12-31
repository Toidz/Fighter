// Mô hình riêng của Aki Hayakawa: trang phục dạng người và đầu Quỷ Cáo (chiêu Kon). Thân Quỷ Súng (chiêu Z) ở gunfiend.js
import * as THREE from 'three';
import { M, G, geo, put } from './gfx.js';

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

/* ---------------------------------------------------------------- Aki dạng người (kit của costumes.js), dựng theo ảnh mẫu: sơ mi trắng tay dài hơi rộng, cà vạt đen,
   thắt lưng da nâu, quần âu đen, giày vải xanh navy mũi trắng, dây đeo đỏ vắt vai trái giữ vỏ kiếm đỏ bên hông trái (kiếm cầm trên tay) */
// dải vải phẳng áp theo thân: pts là đường giữa, w bề rộng
function strap(pts, w) {
  return geo('akiStrap' + w, () => {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true), N = 48, pos = [], idx = [], n = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i <= N; i++) {
      const p = cv.getPointAt((i % N) / N), t = cv.getTangentAt((i % N) / N); n.set(p.x - 0.06, 0, p.z * 1.6).normalize(); s.crossVectors(t, n).normalize().multiplyScalar(w / 2);
      pos.push(p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
export function dressAki(k) {
  const { tp, body } = k, WH = '#f6f7fa', WH2 = '#d9dde6', TIE = '#17171d', RED = '#b3202a', RED2 = '#7c1219', BR = '#5a3420', PT = '#1b1b21', NAVY = '#27406c', ol = { outline: true, ot: 1.04 }, flat = { outline: false, cast: false };
  const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = ol) => put(par, M(g, c, o), x, y, z, rx, ry, rz);
  // áo sơ mi: thân áo hơi phồng, vạt bỏ trong quần, nếp gấp, hàng cúc, cổ bẻ
  P(tp, G.cyl(0.222, 0.182, 0.5, 20), WH, 0, 0.33, 0).scale.z = 0.66; P(tp, G.cyl(0.186, 0.172, 0.09, 20), WH, 0, 0.055, 0).scale.z = 0.72;
  P(tp, G.sph(0.2, 20, 14), WH, 0, 0.56, -0.005).scale.set(1.36, 0.36, 0.72);
  for (const s of [-1, 1]) {
    P(tp, G.box(0.006, 0.17, 0.006), WH2, s * 0.1, 0.17, 0.116, -0.06, s * 0.4, s * 0.3, flat); P(tp, G.box(0.006, 0.13, 0.006), WH2, s * 0.135, 0.36, 0.111, 0, s * 0.5, -s * 0.5, flat);
    P(tp, G.box(0.1, 0.055, 0.016), WH, s * 0.05, 0.605, 0.106, -0.35, s * 0.5, -s * 0.62);                       // cánh cổ áo
  }
  P(tp, G.cyl(0.072, 0.084, 0.06, 16, true), WH, 0, 0.625, 0, 0.12, 0, 0, { outline: true, side: THREE.DoubleSide });
  // cà vạt đen: nút thắt, thân loe dần, mũi nhọn
  P(tp, G.cyl(0.026, 0.016, 0.046, 4), TIE, 0, 0.578, 0.133, -0.2, Math.PI / 4, 0); P(tp, G.cyl(0.017, 0.034, 0.36, 4), TIE, 0, 0.376, 0.153, -0.03, Math.PI / 4, 0).scale.set(1, 1, 0.4);
  P(tp, G.cone(0.034, 0.05, 4), TIE, 0, 0.171, 0.158, Math.PI, Math.PI / 4, 0).scale.set(1, 1, 0.4); P(tp, G.box(0.044, 0.007, 0.008), '#c4c8d2', 0, 0.33, 0.166, 0, 0, 0, flat);
  // thắt lưng nâu, khoá bạc; quần âu có nếp ly
  k.belt(BR, 0.058, 0.03, 1.13); P(body, G.box(0.056, 0.05, 0.014), '#b9bdc6', 0, 0.03, 0.137); P(body, G.box(0.03, 0.026, 0.016), BR, 0, 0.03, 0.139, 0, 0, 0, flat);
  for (const lg of [k.LL, k.LR]) {
    P(lg.hip, G.box(0.006, 0.34, 0.006), '#34343e', 0, -0.24, 0.09, 0, 0, 0, flat); P(lg.knee, G.box(0.006, 0.3, 0.006), '#34343e', 0, -0.2, 0.074, 0, 0, 0, flat); P(lg.knee, G.cyl(0.074, 0.086, 0.14, 14), PT, 0, -0.335, 0.006); // ống quần
    // giày vải cổ thấp: đế và mũi trắng, dây trắng
    P(lg.knee, G.box(0.146, 0.03, 0.292), WH, 0, -0.473, 0.05); const toe = P(lg.knee, G.sph(0.07, 14, 10), WH, 0, -0.452, 0.165); toe.scale.set(1.0, 0.56, 0.72); P(lg.knee, G.sph(0.066, 14, 10), NAVY, 0, -0.418, 0.075).scale.set(1, 0.62, 1.35);
    for (let i = 0; i < 3; i++) P(lg.knee, G.box(0.074, 0.01, 0.014), WH, 0, -0.383 - i * 0.012, 0.092 + i * 0.026, 0.4, 0, 0, flat);
  }
  // tay áo rộng, cổ tay áo có viền
  for (const a of [k.L, k.R]) { P(a.sh, G.cap(0.068, 0.17), WH, 0, -0.17, 0); P(a.el, G.cyl(0.062, 0.066, 0.17, 14), WH, 0, -0.1, 0); P(a.el, G.cyl(0.06, 0.06, 0.055, 14), WH, 0, -0.235, 0); P(a.el, G.cyl(0.0615, 0.0615, 0.006, 14), WH2, 0, -0.208, 0, 0, 0, 0, flat); }
  // dây đeo đỏ vắt vai trái và vỏ kiếm đỏ bên hông trái
  P(tp, strap([[0.12, 0.643, 0.0], [0.122, 0.612, 0.112], [0.135, 0.5, 0.152], [0.165, 0.33, 0.142], [0.203, 0.17, 0.085], [0.222, 0.1, -0.01], [0.197, 0.2, -0.112], [0.15, 0.4, -0.158], [0.124, 0.58, -0.136]], 0.042), RED, 0, 0, 0, 0, 0, 0, { outline: false, side: THREE.DoubleSide });
  P(tp, G.box(0.05, 0.03, 0.012), '#c9ccd4', 0.147, 0.42, 0.158, 0, 0.3, 0.2);
  const sc = put(body, new THREE.Group(), 0.232, 0.13, -0.03, 0.85, 0, -0.1);
  P(sc, G.box(0.034, 0.74, 0.052), RED, 0, -0.32, 0); P(sc, G.box(0.04, 0.05, 0.058), '#1a1a20', 0, 0.045, 0); P(sc, G.box(0.038, 0.06, 0.056), '#1a1a20', 0, -0.68, 0); for (const y of [-0.07, -0.16]) P(sc, G.box(0.041, 0.026, 0.06), RED2, 0, y, 0);
}
