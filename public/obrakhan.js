// Obrakhan – Chúa Tể Thiên Thạch (nhân vật nguyên bản): người khổng lồ đá bazan, khe nứt phát sáng, sừng mọc thành vương miện gãy, mặt nạ đá một khe mắt.
// Dạng 1 (Chiến Binh Titan): khe nứt xanh ngọc, cầm đại đao thiên thạch. Dạng 2 (Lõi Sao): ngực nứt toác lộ lõi sao hổ phách, nắm đấm đá khổng lồ, vành thiên thạch bay sau lưng.
// fighter.obCore: lõi sao ở ngực (heroes.js cho đập theo nhịp khi gồng) · fighter.sways: vạt áo rách, vành đá đung đưa
import * as THREE from 'three';
import { M, G, geo, put } from './gfx.js';
import { merge, taper } from './sculpt.js';

const BA = '#4a505e', BA2 = '#343945', BA3 = '#6a7284', DK = '#1d2028', BONE = '#d9cfb8', BONE2 = '#a89a7e', CLOTH = '#8c3a26', CLOTH2 = '#5e2418', BELT = '#2c2a2e', TEAL = '#38f0d6', TEAL2 = '#c8fff4', AMB = '#ffa62a', AMB2 = '#fff0b8';
const flat = { outline: false, cast: false };
const both = (fn) => [-1, 1].forEach(fn);

// khối đá nhiều mặt: đa diện 20 mặt chia nhỏ, đỉnh lệch ngẫu nhiên (cố định theo seed)
function stoneGeo(seed, detail = 1) {
  return geo('obStone' + seed + '_' + detail, () => {
    const q = new THREE.IcosahedronGeometry(1, detail), p = q.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const n = Math.sin(Math.round(v.x * 40) * 12.9898 + Math.round(v.y * 40) * 78.233 + Math.round(v.z * 40) * 37.719 + seed * 5.17) * 43758.5453;
      v.multiplyScalar(0.9 + (n - Math.floor(n)) * 0.2); p.setXYZ(i, v.x, v.y, v.z);
    }
    q.computeVertexNormals(); return q;
  });
}
// đường nứt gãy khúc: mỗi đường là các đoạn thuôn nối nhau, gộp thành một hình
function cracks(key, list, w = 0.011) {
  return geo('obCrack' + key, () => merge(list.flatMap((pts) => pts.slice(1).map((b, i) => { const a = pts[i], n = pts.length - 1; return taper([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], (t) => w * (1 - 0.75 * ((i + t) / n)) + 0.002, 2, 5); }))));
}
const facet = (g) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; }; // cạnh gắt như đá đẽo
const horn = (key, pts, r) => geo('obHorn' + key, () => taper(pts, (t) => r * Math.pow(1 - t, 0.8) + 0.004, 12, 7));

function kit() {
  const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = { outline: true, ot: 1.04 }) => put(par, M(g, c, o), x, y, z, rx, ry, rz);
  const R = (par, seed, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, o) => { const q = P(par, stoneGeo(seed), c, x, y, z, rx, ry, rz, o); q.scale.set(sx, sy, sz); return q; };
  const lit = (par, g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => put(par, new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c })), x, y, z, rx, ry, rz);
  const halo = (par, r, c, op, x, y, z) => { const m = put(par, new THREE.Mesh(G.sph(r, 14, 10), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })), x, y, z); m.userData.fx = 1; return m; };
  return { P, R, lit, halo };
}

function head(k, core) {
  const { P, R, lit } = kit(), hd = put(k.hh, new THREE.Group(), 0, -0.03, 0.02), GL = core ? AMB : TEAL, GL2 = core ? AMB2 : TEAL2;
  R(hd, 1, BA2, 0, 0.03, -0.03, 0.235, 0.25, 0.25);                                                     // sọ đá
  // mặt nạ: hai tấm má vát ghép ở sống mũi, trán đá nhô, khe mắt ngang phát sáng
  both((s) => {
    P(hd, geo('obCheek' + s, () => { const g = new THREE.CylinderGeometry(0.1, 0.045, 0.3, 5, 1); g.scale(1, 1, 0.7); return facet(g); }), BA, s * 0.088, -0.115, 0.165, -0.12, s * 0.42, s * 0.13);
    P(hd, geo('obFang', () => new THREE.ConeGeometry(0.026, 0.13, 5)), BONE, s * 0.125, -0.265, 0.17, Math.PI - 0.25, 0, -s * 0.28);
    R(hd, 2, BA3, s * 0.1, 0.095, 0.185, 0.125, 0.052, 0.08, 0.15, s * 0.32, -s * 0.24);                // gờ trán
    lit(hd, geo('obEye' + s, () => { const g = new THREE.BoxGeometry(0.115, 0.03, 0.03); return g; }), GL2, s * 0.074, 0.032, 0.222, 0, s * 0.34, -s * 0.2);
    lit(hd, G.box(0.13, 0.012, 0.02), GL, s * 0.08, 0.012, 0.216, 0, s * 0.34, -s * 0.2);
    R(hd, 3, BA2, s * 0.215, -0.04, 0.0, 0.07, 0.13, 0.12, 0, 0, s * 0.15);                              // tấm che tai
  });
  P(hd, geo('obNose', () => facet(new THREE.ConeGeometry(0.04, 0.2, 4))), BA3, 0, -0.03, 0.235, -0.12, Math.PI / 4, 0);
  P(hd, geo('obChin', () => facet(new THREE.ConeGeometry(0.06, 0.13, 5))), BA2, 0, -0.27, 0.15, Math.PI + 0.1, 0, 0);
  lit(hd, cracks('Head', [[[-0.02, 0.27, 0.1], [0.03, 0.2, 0.185], [-0.005, 0.13, 0.23]], [[0.03, 0.2, 0.185], [0.1, 0.19, 0.17], [0.15, 0.22, 0.11]], [[-0.17, -0.02, 0.15], [-0.13, -0.1, 0.205], [-0.15, -0.19, 0.17]]]), GL);
  // vương miện sừng gãy: năm sừng xương xoè ngược; sừng phải trước bị gãy cụt (dạng 2: phần gãy bay lơ lửng, nối bằng ánh sáng)
  const H = [[0, 0.24, -0.02, 0, 0.42, 0.055, 0], [1, 0.2, 0.02, 0.24, 0.3, 0.05, 0], [-1, 0.2, 0.02, 0.24, 0.3, 0.05, 0], [1, 0.1, -0.06, 0.62, 0.36, 0.058, 1], [-1, 0.1, -0.06, 0.62, 0.36, 0.058, 1]];
  H.forEach(([s, y, z, lean, len, r, big], i) => {
    const x = s * (big ? 0.2 : 0.115), brk = i === 1;
    const pts = brk ? [[0, 0, 0], [s * 0.03, 0.06, 0], [s * 0.05, 0.12, -0.01]] : [[0, 0, 0], [s * len * lean * 0.7, len * 0.45, -0.02], [s * len * lean * 0.85, len * 0.85, -0.05], [s * len * lean * 0.5, len * 1.2, -0.07]];
    const g = brk ? geo('obStump', () => taper(pts, (t) => r * (1 - t * 0.35), 5, 6)) : horn(i, pts, r);
    P(hd, g, BONE, x, y, z); P(hd, G.cyl(r * 1.25, r * 1.35, 0.045, 7), BA2, x, y + 0.012, z, 0, 0, -s * 0.2);
    if (brk && core) { P(hd, geo('obTip', () => taper([[0, 0, 0], [0.02, 0.09, -0.01], [0, 0.2, -0.03]], (t) => 0.035 * (1 - t) + 0.004, 8, 6)), BONE, x + 0.055, y + 0.2, z - 0.02); lit(hd, G.sph(0.026, 8, 6), AMB, x + 0.05, y + 0.155, z - 0.015); }
  });
}

export function dressObrakhan(k, core) {
  const { P, R, lit, halo } = kit(), tp = k.tp, body = k.body, F = k.fighter, GL = core ? AMB : TEAL, GL2 = core ? AMB2 : TEAL2;
  F.noShield = true; F.sways = [];
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) a.sh.position.set(s * 0.43, 0.55, 0);
  for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) lg.hip.position.x = s * 0.185;
  // ---- thân: lưng rộng, hai tảng ngực, bụng xếp phiến đá
  P(tp, G.cyl(0.37, 0.235, 0.54, 9), BA2, 0, 0.3, -0.02).scale.z = 0.7;
  R(tp, 4, BA2, 0, 0.5, -0.13, 0.36, 0.24, 0.17);
  both((s) => {
    R(tp, 5 + (s > 0 ? 1 : 0), BA, s * (core ? 0.195 : 0.155), 0.46, 0.13, core ? 0.145 : 0.17, 0.135, 0.105, 0, s * 0.2, s * (core ? 0.32 : 0.12));
    for (let r = 0; r < 3; r++) R(tp, 7 + r, r % 2 ? BA3 : BA, s * 0.072, 0.045 + r * 0.095, 0.165 + r * 0.01, 0.075, 0.05, 0.055, 0, 0, s * 0.1);
    R(tp, 10, BA2, s * 0.215, 0.2, 0.06, 0.08, 0.17, 0.12, 0, 0, s * 0.16);
    R(tp, 11, BA3, s * 0.17, 0.68, -0.03, 0.15, 0.075, 0.12, 0, 0, -s * 0.4);                           // cơ cầu vai
  });
  P(tp, G.cyl(0.12, 0.17, 0.18, 8), DK, 0, 0.67, -0.01);
  if (!core) { // khe nứt xanh ngọc chạy từ xương ức toả ra
    lit(tp, cracks('Chest', [[[0, 0.62, 0.19], [0.012, 0.5, 0.232], [-0.01, 0.36, 0.215], [0.006, 0.2, 0.225], [0, 0.03, 0.225]], [[0.012, 0.5, 0.232], [0.1, 0.42, 0.247], [0.17, 0.44, 0.24], [0.25, 0.36, 0.2]], [[-0.01, 0.38, 0.218], [-0.1, 0.44, 0.247], [-0.19, 0.4, 0.236], [-0.26, 0.47, 0.18]], [[-0.19, 0.4, 0.236], [-0.21, 0.3, 0.19]]], 0.014), GL);
  } else { // ngực nứt toác, lõi sao hổ phách lộ ra
    const c = F.obCore = put(tp, new THREE.Group(), 0, 0.44, 0.165);
    P(tp, geo('obHole', () => { const g = new THREE.TorusGeometry(0.115, 0.034, 5, 9); return facet(g); }), DK, 0, 0.44, 0.2);
    lit(c, G.sph(0.092, 18, 14), AMB2); halo(c, 0.125, AMB, 0.55, 0, 0, 0.01); halo(c, 0.19, '#ff7a1a', 0.28, 0, 0, 0.02);
    lit(tp, cracks('ChestCore', [[[0.1, 0.5, 0.21], [0.19, 0.56, 0.22], [0.3, 0.52, 0.17]], [[-0.1, 0.5, 0.21], [-0.2, 0.57, 0.22], [-0.31, 0.5, 0.16]], [[0.09, 0.37, 0.22], [0.17, 0.33, 0.235], [0.25, 0.24, 0.18]], [[-0.09, 0.37, 0.22], [-0.18, 0.32, 0.235], [-0.25, 0.25, 0.18]], [[0, 0.33, 0.22], [0.02, 0.2, 0.23], [-0.01, 0.1, 0.232], [0.01, 0, 0.22]], [[0, 0.55, 0.21], [-0.02, 0.66, 0.16]]], 0.017), GL);
  }
  lit(tp, cracks('Back', [[[0, 0.68, -0.23], [0.02, 0.5, -0.305], [-0.02, 0.3, -0.24], [0.01, 0.05, -0.19]], [[0.02, 0.5, -0.305], [0.16, 0.56, -0.28], [0.27, 0.48, -0.22]], [[0, 0.42, -0.29], [-0.14, 0.5, -0.285], [-0.28, 0.42, -0.2]]], 0.014), GL);
  // gai đá mọc dọc lưng
  for (let i = 0; i < 4; i++) P(tp, geo('obSpine', () => facet(new THREE.ConeGeometry(0.055, 0.24, 5))), i % 2 ? BA3 : BONE2, (i % 2 ? 0.05 : -0.05), 0.62 - i * 0.13, -0.29 + i * 0.03, -1.1 - i * 0.1, 0, 0);
  head(k, core);
  // ---- tay: vai là tảng đá lớn mọc gai, cẳng tay phiến đá chồng
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
    const big = core ? 1.12 : 1;
    R(a.sh, 13, BA, s * 0.04, 0.045, 0, 0.2 * big, 0.165 * big, 0.2 * big, 0, 0, -s * 0.25);
    R(a.sh, 14, BA3, s * 0.07, 0.13, 0.0, 0.135, 0.075, 0.14, 0, 0.4, -s * 0.35);
    for (const [x, y, z, l, r] of [[0.13, 0.2, 0.02, 0.2, 0.9], [0.05, 0.22, -0.05, 0.16, 0.35]]) P(a.sh, geo('obSp' + l, () => new THREE.ConeGeometry(0.045, l, 5)), BONE, s * x, y, z, -0.2, 0, -s * r);
    R(a.sh, 15, BA2, 0, -0.2, 0, 0.115, 0.17, 0.12); R(a.el, 16, BA, 0, -0.01, -0.01, 0.105, 0.085, 0.11);
    R(a.el, 17, BA, 0, -0.17, 0, core ? 0.145 : 0.125, 0.165, core ? 0.145 : 0.13); R(a.el, 18, BA3, s * 0.055, -0.15, 0.03, 0.085, 0.13, 0.095, 0, 0, s * 0.12);
    lit(a.sh, cracks('Sh' + s, [[[s * 0.2, 0.08, 0.13], [s * 0.12, 0.02, 0.2], [s * 0.15, -0.07, 0.165]], [[s * 0.12, 0.02, 0.2], [s * 0.0, 0.05, 0.2], [-s * 0.06, -0.02, 0.18]]], 0.013), GL);
    lit(a.el, cracks('El' + s, [[[0, -0.04, 0.125], [s * 0.02, -0.14, 0.145], [-s * 0.02, -0.24, 0.135], [s * 0.01, -0.32, 0.1]], [[s * 0.02, -0.14, 0.145], [s * 0.1, -0.2, 0.12]]], core ? 0.016 : 0.011), GL);
    const h = core ? 1.45 : 1; // dạng 2: nắm đấm đá to gấp rưỡi, đốt ngón rực sáng
    R(a.hand, 19, BA2, 0, -0.03, 0.01, 0.095 * h, 0.09 * h, 0.095 * h);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.048 * h; R(a.hand, 20 + (i % 2), i % 2 ? BA3 : BA, x, -0.085 * h, 0.05 * h, 0.03 * h, 0.05 * h, 0.05 * h); if (core) lit(a.hand, stoneGeo(22, 0), i % 2 ? AMB2 : AMB, x, -0.105 * h, 0.095 * h).scale.setScalar(0.017 * h); }
    R(a.hand, 21, BA, -s * 0.09 * h, -0.05 * h, 0.05 * h, 0.033 * h, 0.055 * h, 0.04 * h, 0, 0, s * 0.3);
  }
  // ---- hông: đai xương, vạt áo rách màu gỉ sắt, hai phiến đá che đùi
  R(body, 23, BA2, 0, -0.08, 0, 0.27, 0.2, 0.22);
  P(body, G.cyl(0.275, 0.27, 0.1, 12), BELT, 0, 0.03, 0).scale.z = 0.84;
  for (let i = 0; i < 9; i++) { const q = (i - 4) * 0.36; P(body, geo('obTooth', () => new THREE.ConeGeometry(0.026, 0.09, 5)), BONE, Math.sin(q) * 0.282, -0.0, Math.cos(q) * 0.24, Math.PI, q, 0); }
  R(body, 24, BA3, 0, 0.03, 0.245, 0.085, 0.07, 0.045); lit(body, stoneGeo(22, 0), GL, 0, 0.03, 0.287).scale.setScalar(0.032);
  const rag = (key, w, l, c, x, z, ry, ph) => {
    const g = put(body, new THREE.Group(), x, -0.02, z, 0, ry, 0);
    P(g, geo('obRag' + key, () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w * 0.56, -l * 0.7); s.lineTo(w * 0.36, -l * 0.86); s.lineTo(w * 0.24, -l * 0.72); s.lineTo(w * 0.02, -l); s.lineTo(-w * 0.18, -l * 0.8); s.lineTo(-w * 0.4, -l * 0.94); s.lineTo(-w * 0.56, -l * 0.62); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false }); }), c, 0, 0, 0, 0, 0, 0, { outline: true, ot: 1.02 });
    F.sways.push({ g, amp: 0.07, ph });
  };
  rag('F', 0.26, 0.62, CLOTH, 0, 0.225, 0, 0); rag('F2', 0.13, 0.48, CLOTH2, 0.1, 0.24, 0.12, 0.8); rag('B', 0.4, 0.72, CLOTH, 0, -0.235, Math.PI, 1.6);
  both((s) => { R(body, 25, BA, s * 0.265, -0.13, 0.03, 0.07, 0.17, 0.16, 0, 0, s * 0.2); R(body, 26, BA3, s * 0.285, -0.05, 0.05, 0.055, 0.075, 0.12, 0, 0, s * 0.2); });
  // ---- chân cột đá, bàn chân ba móng
  for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) {
    R(lg.hip, 27, BA2, s * 0.01, -0.17, 0.01, 0.155, 0.23, 0.165); R(lg.knee, 28, BA3, 0, 0.0, 0.07, 0.105, 0.095, 0.08);
    R(lg.knee, 29, BA, 0, -0.2, 0, 0.135, 0.21, 0.14); R(lg.knee, 30, BA2, 0, -0.42, 0.06, 0.135, 0.075, 0.19);
    for (let i = -1; i <= 1; i++) R(lg.knee, 31, BA3, i * 0.085, -0.45, 0.22, 0.05, 0.045, 0.075, 0, i * 0.25, 0);
    P(lg.knee, geo('obKnee', () => new THREE.ConeGeometry(0.04, 0.15, 5)), BONE, 0, 0.05, 0.14, 0.75, 0, 0);
    lit(lg.knee, cracks('Kn' + s, [[[0, -0.08, 0.135], [s * 0.03, -0.18, 0.15], [-s * 0.015, -0.28, 0.14], [s * 0.01, -0.36, 0.13]], [[s * 0.03, -0.18, 0.15], [s * 0.095, -0.23, 0.115]]], 0.012), GL);
  }
  if (core) { // vành thiên thạch lơ lửng sau lưng, giữa các mảnh là tia sáng hổ phách
    const ring = put(tp, new THREE.Group(), 0, 0.55, -0.42);
    lit(ring, geo('obRing', () => new THREE.TorusGeometry(0.72, 0.008, 5, 48)), AMB);
    for (let i = 0; i < 9; i++) { const q = i / 9 * 6.283 + 0.2, r = 0.72, s = 0.07 + (i % 3) * 0.022; R(ring, 32 + (i % 3), i % 2 ? BA : BA2, Math.cos(q) * r, Math.sin(q) * r, 0, s, s * 1.35, s, 0, i, q); lit(ring, stoneGeo(22, 0), AMB2, Math.cos(q + 0.35) * r, Math.sin(q + 0.35) * r, 0).scale.setScalar(0.018); }
    F.sways.push({ g: ring, amp: 0.05, ph: 0.4 });
    F.hideW = true; F.idleOv = [-0.35, 0.42, -0.95, 0, 0.06, 0, -0.35, 0.42, -0.95];
  }
}

// Đại đao thiên thạch: bản đao một lưỡi rất rộng, sống đao là đá thô, mép lưỡi và rãnh giữa rực xanh ngọc; mũi đao vát chéo. Trục +Y, lưỡi ở phía −X.
export function starCleaver(g) {
  const { P, R, lit } = kit();
  P(g, G.cyl(0.036, 0.04, 0.66, 8), BELT, 0, -0.08, 0); for (let i = 0; i < 7; i++) P(g, G.tor(0.04, 0.009, 9), CLOTH, 0, -0.34 + i * 0.075, 0, Math.PI / 2, 0, 0.3, flat);
  R(g, 33, BONE2, 0, -0.44, 0, 0.06, 0.07, 0.06); R(g, 24, BA2, 0.01, 0.29, 0, 0.16, 0.085, 0.085);
  const ex = (key, pts, d, bev) => geo('obCl' + key, () => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); const q = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1 }); q.translate(0, 0, -d / 2); return q; });
  P(g, ex('Blade', [[0.1, 0.32], [-0.13, 0.32], [-0.24, 0.5], [-0.27, 1.0], [-0.25, 1.55], [0.02, 1.95], [0.12, 1.62], [0.1, 1.1]], 0.05, 0.012), '#5a6272', 0, 0, 0, 0, 0, 0, { outline: true, ot: 1.02 });
  P(g, ex('Face', [[0.02, 0.42], [-0.1, 0.42], [-0.17, 0.56], [-0.19, 1.0], [-0.17, 1.5], [0.0, 1.74], [0.06, 1.55], [0.03, 1.1]], 0.082, 0), BA2, 0, 0, 0, 0, 0, 0, flat);
  for (const z of [-0.043, 0.043]) lit(g, cracks('Bl' + (z > 0 ? 1 : 0), [[[-0.07, 0.42, z], [-0.02, 0.62, z], [-0.1, 0.82, z], [-0.05, 1.05, z], [-0.11, 1.28, z], [-0.04, 1.5, z], [-0.02, 1.7, z]], [[-0.02, 0.62, z], [0.04, 0.72, z]], [[-0.1, 0.82, z], [-0.17, 0.92, z]], [[-0.11, 1.28, z], [-0.17, 1.4, z]]], 0.015), TEAL);
  lit(g, geo('obEdge', () => taper([[-0.135, 0.33, 0], [-0.25, 0.5, 0], [-0.283, 1.0, 0], [-0.262, 1.56, 0], [0.018, 1.97, 0]], () => 0.013, 30, 5)), TEAL);
  // sống đao: đá thiên thạch thô bám dọc
  for (const [y, x, s, i] of [[0.48, 0.1, 0.095, 0], [0.68, 0.12, 0.11, 1], [0.92, 0.11, 0.09, 2], [1.12, 0.13, 0.115, 0], [1.36, 0.13, 0.095, 1], [1.58, 0.12, 0.075, 2]]) R(g, 32 + i, i % 2 ? BA3 : BA2, x, y, 0, s, s * 1.25, s * 0.75, 0, 0, i);
}
