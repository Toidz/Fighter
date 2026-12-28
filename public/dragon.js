// Mô hình rồng phương Đông dùng chung: Thần Long của Dương Tiễn (main.js), rồng lửa Tanjiro · rồng sấm Zenitsu · rồng chú linh Geto (heroes.js)
import * as THREE from 'three';
import { M, G, put } from './gfx.js';

// Thần Long (Dương Tiễn Z) – rồng phương Đông, mặc định trắng vàng: sừng nai vàng, râu dài, bờm lửa vàng, thân rắn uốn lượn vảy trắng, vây lưng + vảy bụng vàng, bốn chân vuốt vàng, đuôi chùm lửa
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// bảng màu: w · w2 vảy sáng/tối xen kẽ, g sừng – bờm – vây – vuốt – bụng, eye mắt, halo quầng sáng, em: tự phát sáng (rồng lửa, rồng sấm)
const YJ_PAL = { w: '#f6f4ec', w2: '#e0dacb', g: '#e8b830', eye: '#ffcc33', pupil: '#3a1200', halo: '#ffe6a0' }, WHISKER = {};
function yjAim(par, geo, c, base, dir, len, ol = true) { // gai/vây: hình nón gốc tại base, mũi hướng dir, dài len
  const m = M(geo, c, { outline: ol, ot: 1.08 }), dv = V3(...dir).normalize(); m.quaternion.setFromUnitVectors(V3(0, 1, 0), dv); m.scale.y = len;
  m.position.set(base[0] + dv.x * len / 2, base[1] + dv.y * len / 2, base[2] + dv.z * len / 2); par.add(m); return m;
}
export function yjDragonHead(T = YJ_PAL) {
  const h = new THREE.Group(), ol0 = T.em ? { emissive: T.em } : {}, P = (par, geo, c, x, y, z, rx = 0, ry = 0, rz = 0, ol = true) => put(par, M(geo, c, { outline: ol, ot: 1.05, ...ol0 }), x, y, z, rx, ry, rz);
  const glow = (geo, c, x, y, z) => put(h, new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c })), x, y, z);
  P(h, G.sph(0.62, 16, 12), T.w, 0, 0.05, 0).scale.set(1, 0.85, 1.1);            // sọ
  P(h, G.box(0.78, 0.42, 1.25), T.w, 0, 0.02, 0.95);                               // mõm trên
  P(h, G.sph(0.3, 12, 10), T.w, 0, 0.1, 1.58).scale.set(1.3, 0.8, 0.9);            // mũi phồng
  P(h, G.box(0.5, 0.1, 1.0), T.g, 0, 0.26, 0.85, 0, 0, 0, false);                 // sống mũi vàng
  const jaw = new THREE.Group(); jaw.position.set(0, -0.22, 0.3); jaw.rotation.x = 0.4; h.add(jaw); h.userData.jaw = jaw;
  P(jaw, G.box(0.66, 0.16, 1.25), T.w2, 0, -0.05, 0.62);
  for (let i = 0; i < 5; i++) yjAim(jaw, G.cone(0.035, 1, 4), T.g, [(i - 2) * 0.1, -0.12, 0.05 - i % 2 * 0.1], [(i - 2) * 0.2, -1, -0.5], 0.5, false); // râu cằm
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) P(h, G.cone(0.045, 0.2, 4), '#ffffff', s * 0.3, -0.24, 0.7 + i * 0.28, Math.PI, 0, 0, false); // răng trên
    for (let i = 0; i < 3; i++) P(jaw, G.cone(0.04, 0.16, 4), '#ffffff', s * 0.25, 0.1, 0.45 + i * 0.28, 0, 0, 0, false);  // răng dưới
    P(h, G.cone(0.065, 0.36, 5), '#ffffff', s * 0.32, -0.32, 1.42, Math.PI, 0, 0, false);  // nanh
    glow(G.sph(0.13, 10, 8), T.eye, s * 0.42, 0.3, 0.48); glow(G.box(0.03, 0.16, 0.03), T.pupil, s * 0.5, 0.3, 0.56); // mắt vàng rực, đồng tử dọc
    P(h, G.box(0.36, 0.09, 0.32), T.g, s * 0.4, 0.46, 0.5, 0, 0, s * -0.3);          // gờ mày vàng
    P(h, G.sph(0.06, 6, 5), '#3a2a1a', s * 0.16, 0.2, 1.8, 0, 0, 0, false);            // lỗ mũi
    // sừng nai vàng nhiều nhánh
    const horn = new THREE.Group(); horn.position.set(s * 0.3, 0.5, -0.15); horn.rotation.set(-1.0, 0, -s * 0.35); h.add(horn);
    P(horn, G.cyl(0.05, 0.1, 1.6, 7), T.g, 0, 0.8, 0);
    for (const [y, rx, rz, l] of [[0.45, 0.9, 0, 0.55], [0.9, 0.75, -s * 0.6, 0.5], [1.3, 0.55, s * 0.5, 0.42]]) { const b = new THREE.Group(); b.position.set(0, y, 0); b.rotation.set(rx, 0, rz); horn.add(b); P(b, G.cone(0.045, l, 6), T.g, 0, l / 2, 0); }
    // tai vây
    yjAim(h, G.cone(0.14, 1, 4), T.w2, [s * 0.5, 0.2, -0.2], [s * 0.8, 0.3, -1], 0.55);
    // râu dài uốn lượn
    const wp = [V3(s * 0.32, -0.02, 1.66), V3(s * 0.85, 0.08, 1.42), V3(s * 1.45, -0.28, 0.8), V3(s * 1.95, 0.12, 0.0), V3(s * 2.3, -0.25, -0.95), V3(s * 2.45, 0.1, -1.7)];
    const wh = new THREE.Mesh((WHISKER[s] = WHISKER[s] || new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wp), 28, 0.045, 5)), new THREE.MeshBasicMaterial({ color: T.g })); h.add(wh);
  }
  // bờm lửa vàng quanh gáy
  for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * 3.6; yjAim(h, G.cone(0.13, 1, 5), i % 3 ? T.g : T.w, [Math.sin(a) * 0.45, 0.1 + Math.cos(a) * 0.42, -0.4], [Math.sin(a) * 0.7, Math.cos(a) * 0.7 + 0.1, -1], 0.9 + (i % 2) * 0.35); }
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), new THREE.MeshBasicMaterial({ color: T.halo, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.z = 0.4; h.add(halo);
  return h;
}
export function yjDragonSeg(R, i, n, T = YJ_PAL) {
  const em = T.em ? { emissive: T.em } : {};
  const s = new THREE.Group();
  put(s, M(G.sph(R, 12, 10), i % 2 ? T.w : T.w2, { outline: true, ot: 1.04, ...em }), 0, 0, 0).scale.set(1, 0.92, 1.3);
  put(s, M(G.box(R * 1.05, R * 0.28, R * 1.35), T.g, em), 0, -R * 0.74, 0);                                // vảy bụng vàng
  yjAim(s, G.cone(R * 0.26, 1, 5), T.g, [0, R * 0.78, 0], [0, 1, -0.8], R * 1.05);                          // vây lưng lửa vàng
  if (i % 2 === 0) for (const sd of [-1, 1]) yjAim(s, G.cone(R * 0.16, 1, 4), T.w2, [sd * R * 0.85, R * 0.1, 0], [sd, 0.3, -0.9], R * 0.6, false); // vây bên
  if (i >= n - 2) for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.6; yjAim(s, G.cone(R * 0.3, 1, 5), k % 2 ? T.g : T.w, [0, 0, -R * 0.6], [Math.sin(a) * 0.8, Math.cos(a) * 0.6, -1], R * 2.6); } // chùm đuôi
  return s;
}
export function yjDragonLeg(seg, R, s, T = YJ_PAL) {
  const lg = new THREE.Group(); lg.position.set(s * R * 0.75, -R * 0.35, 0); lg.rotation.set(0.7, 0, s * 0.55); seg.add(lg);
  put(lg, M(G.cap(R * 0.22, R * 0.7), T.w, { outline: true }), 0, -R * 0.5, 0);
  yjAim(lg, G.cone(R * 0.13, 1, 5), T.g, [0, -R * 0.85, -R * 0.12], [0, -0.2, -1], R * 0.7, false); // tua lông khuỷu
  const low = new THREE.Group(); low.position.set(0, -R * 1.0, 0); low.rotation.x = -1.2; lg.add(low);
  put(low, M(G.cap(R * 0.17, R * 0.55), T.w2, { outline: true }), 0, -R * 0.4, 0);
  for (let k = -1; k <= 1; k++) yjAim(low, G.cone(R * 0.07, 1, 5), T.g, [k * R * 0.13, -R * 0.78, 0], [k * 0.35, -1, 0.7], R * 0.45); // vuốt vàng
  return lg;
}
// cả con rồng: n đốt, bán kính thân R; quay đầu / thân theo vị trí bằng pose(ahead) (ahead: điểm phía trước đầu, bỏ qua thì đầu giữ hướng đang có)
// size(k): phóng cả con theo k (hiện ra / tan biến), đuôi tan trước
export function yjDragon(T, n, R) {
  const grp = new THREE.Group(), head = yjDragonHead(T), segs = [], legs = [], hs = R * 1.52; grp.add(head); head.scale.setScalar(hs);
  for (let i = 0; i < n; i++) {
    const sc = i < 4 ? 0.82 + i * 0.05 : 1 - Math.pow((i - 4) / (n - 4), 1.3) * 0.75, r = +(R * sc).toFixed(3), s = yjDragonSeg(r, i, n, T);
    if (i === Math.round(n * 0.18) || i === Math.round(n * 0.56)) for (const sd of [-1, 1]) legs.push(yjDragonLeg(s, r, sd, T));
    grp.add(s); segs.push(s);
  }
  return { grp, head, jaw: head.userData.jaw, segs, legs, N: n, SPC: R * 1.02,
    pose(ahead, t = 0) { if (ahead) head.lookAt(ahead[0], ahead[1], ahead[2]); segs.forEach((s, i) => { const q = i ? segs[i - 1] : head; if (q.position.distanceToSquared(s.position) > 1e-6) s.lookAt(q.position); }); legs.forEach((l, i) => { l.rotation.x = 0.7 + Math.sin(t * 6 + i * 1.7) * 0.35; }); },
    size(k) { head.scale.setScalar(Math.max(0.001, hs * k)); segs.forEach((s, i) => s.scale.setScalar(Math.max(0.001, Math.min(1, k * 1.6 - 0.6 * i / n)))); } };
}
