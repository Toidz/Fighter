// Hộ thần tự thiết kế cho chiêu C / Z (heroes.js): KIM Ô – quạ đen khổng lồ mắt Sharingan (Itachi) · NGUYỆT LANG – sói trăng (Kakashi)
// Mỗi mô hình có bộ chất liệu riêng: fade(k) làm mờ / hiện cả con (k = 0..1). Hình học dùng chung, chỉ dựng một lần.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TAU = Math.PI * 2;
const GEO = {}, geo = (k, make) => GEO[k] || (GEO[k] = make());

function kit() {
  const list = [], add = (m, o) => { m.userData.o = o; list.push(m); return m; };
  return {
    toon: (c, em, o = 1) => add(new THREE.MeshToonMaterial({ color: c, emissive: em, transparent: true, opacity: o, side: THREE.DoubleSide }), o),
    glow: (c, o = 1) => add(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }), o),
    fade: (k) => { for (const m of list) m.opacity = m.userData.o * k; },
  };
}
// gộp nhiều khối [hình học, ma trận] thành một (ít lệnh vẽ)
function merge(parts) {
  const P = [], N = [], v = V(), nm = new THREE.Matrix3();
  for (const [g0, m] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return out;
}
// phiến dẹt dài 1 m dọc +Y (lông vũ, lưỡi kiếm, chùm lông): prof = [[cao, bề rộng]…], ridge: sống nổi
function leafGeo(prof, ridge) {
  const p = [], at = (y, k, s, f) => [s * k / 2, y, f * ridge * k / 2], tri = (a, b, c) => p.push(...a, ...b, ...c);
  for (let i = 0; i < prof.length - 1; i++) {
    const [y0, k0] = prof[i], [y1, k1] = prof[i + 1];
    for (const s of [-1, 1]) for (const f of [-1, 1]) {
      const a = at(y0, k0, s, 0), b = at(y1, k1, s, 0), c = at(y1, k1, 0, f), d = at(y0, k0, 0, f);
      if (s * f > 0) { tri(a, b, c); tri(a, c, d); } else { tri(a, c, b); tri(a, d, c); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const feather = () => geo('feather', () => leafGeo([[0, 0.2], [0.1, 0.72], [0.45, 1], [0.8, 0.74], [0.94, 0.34], [1, 0]], 0.16));
const bladeLeaf = () => geo('blade', () => leafGeo([[0, 0.55], [0.05, 0.9], [0.5, 1], [0.86, 0.82], [0.95, 0.42], [1, 0]], 0.42));
const fur = () => geo('fur', () => leafGeo([[0, 0.5], [0.2, 1], [0.6, 0.72], [1, 0]], 0.5));
const ball = () => geo('ball', () => new THREE.SphereGeometry(1, 16, 12));
// phiến: gốc tại base, mũi hướng dir, mặt phẳng quay về up
function leaf(g, base, dir, w, l, up = UP) {
  const y = dir.clone().normalize(), x = V().crossVectors(y, up).normalize(), z = V().crossVectors(x, y);
  return [g, new THREE.Matrix4().makeBasis(x.multiplyScalar(w), y.multiplyScalar(l), z.multiplyScalar(w)).setPosition(base)];
}
// khúc xương / vuốt: trụ thuôn từ a tới b
function limb(a, b, r0, r1, seg = 8) {
  const d = b.clone().sub(a), l = d.length();
  return [geo('limb' + r0 + '|' + r1 + '|' + seg, () => new THREE.CylinderGeometry(r1, r0, 1, seg)), new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, l, 1))];
}
const blob = (x, y, z, sx, sy, sz) => [ball(), new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(sx, sy, sz))];
const add = (par, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); par.add(q); return q; };
// đĩa mặt trời: vành tròn + n tia nhọn (nằm trong mặt phẳng XY)
const sunDisc = (n, r, ray) => geo('sun' + n + '|' + r + '|' + ray, () => {
  const L = [[new THREE.TorusGeometry(r, r * 0.045, 6, 40), new THREE.Matrix4()]];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, d = V(Math.sin(a), Math.cos(a), 0); L.push(leaf(feather(), d.clone().multiplyScalar(r * 1.08), d, ray * (i % 2 ? 0.3 : 0.42), ray * (i % 2 ? 0.6 : 1), V(0, 0, 1))); }
  return merge(L);
});

/* ------------------------------------------------------------ KIM Ô: quạ đen khổng lồ
   Mặt nhìn +Z, sải cánh ~6 m: thân thon đen ánh xanh, mỏ đen dày hơi cong, họng xù lông nhọn, đầu cánh xoè từng ngón, đuôi hình nêm, mắt Sharingan đỏ. wings: cánh hai khớp */
// lông ép sát thân, xếp như vảy: gốc ở (góc q quanh trục Z, bán kính r), đuôi lông chỉ về sau
const scaleFeathers = (rows) => { const a = []; for (const [z, y, r, n, w, l, arc] of rows) for (let i = 0; i < n; i++) { const q = (i / (n - 1) - 0.5) * arc, u = V(Math.sin(q), Math.cos(q), 0); a.push(leaf(feather(), V(u.x * r, y + u.y * r, z), V(u.x * 0.14, u.y * 0.14 - 0.05, -1), w, l, u)); } return a; };
export function raven(op = 1) {
  const K = kit(), black = K.toon('#12131c', '#05060c', op), coat = K.toon('#232638', '#0c0e1c', op), horn = K.toon('#1b1b22', '#08080c', op), rim = K.glow('#2a0a12', 0.85 * op), eye = K.glow('#ff2028', 1), pupil = K.glow('#140004', 1);
  const W = geo('rvWing', () => {
    const A = { i: [], ic: [], o: [], or: [], oc: [] };
    for (let i = 0; i < 9; i++) { const k = i / 8, B = V(0.02 + k * 1.22, 0.02 + k * 0.1, 0), D = V(0.04 + k * 0.3, -0.06, -1); A.i.push(leaf(feather(), B, D, 0.32, 1.15 + k * 0.32)); A.ic.push(leaf(feather(), B.clone().add(V(0, 0.06, 0.06)), D, 0.27, 0.62), leaf(feather(), B.clone().add(V(0, 0.1, 0.1)), D, 0.22, 0.34)); }
    for (let i = 0; i < 10; i++) { // 4 lông trong liền nhau, 6 lông ngoài tách thành từng ngón
      const k = i / 9, a = 0.36 + k * 1.1, B = V(k * 0.86, k * 0.07, -0.02), D = V(Math.sin(a), 0.02 + k * 0.1, -Math.cos(a)), l = 1.5 + Math.sin(k * 2.5) * 0.85;
      A.o.push(leaf(feather(), B, D, i < 4 ? 0.32 : 0.21, l)); A.or.push(leaf(feather(), B.clone().add(V(0, -0.03, 0)), D, i < 4 ? 0.36 : 0.26, l * 1.02)); A.oc.push(leaf(feather(), B.clone().add(V(0, 0.06, 0.04)), D, 0.24, l * 0.42));
    }
    const r = {}; for (const k in A) r[k] = merge(A[k]);
    r.b1 = merge([limb(V(-0.12, 0, 0), V(1.25, 0.12, 0.05), 0.15, 0.09)]); r.b2 = merge([limb(V(0, 0, 0), V(0.98, 0.09, 0), 0.09, 0.025)]);
    return r;
  });
  const grp = new THREE.Group();
  add(grp, geo('rvBody', () => merge([blob(0, 0, 0.32, 0.4, 0.41, 0.62), blob(0, -0.02, -0.28, 0.33, 0.33, 0.78), limb(V(0, 0.06, 0.55), V(0, 0.4, 1.06), 0.36, 0.235)])), black);
  add(grp, geo('rvCoat', () => merge(scaleFeathers([[0.72, 0.16, 0.3, 7, 0.2, 0.62, 3.6], [0.36, 0.04, 0.38, 9, 0.22, 0.66, 3.8], [0, 0, 0.38, 9, 0.22, 0.66, 3.6], [-0.36, -0.02, 0.32, 7, 0.22, 0.7, 3.4]]))), coat);
  const tail = geo('rvTail', () => { const a = [], b = []; for (let i = 0; i < 9; i++) { const k = i - 4, B = V(k * 0.045, -0.02 + Math.abs(k) * 0.008, -0.8), D = V(k * 0.13, -0.08, -1), l = 1.5 - Math.abs(k) * 0.17; a.push(leaf(feather(), B, D, 0.27, l)); b.push(leaf(feather(), B.clone().add(V(0, -0.03, 0)), D, 0.31, l * 1.03)); } return [merge(a), merge(b)]; });
  add(grp, tail[0], black); add(grp, tail[1], rim);
  // đầu nhỏ thuôn liền vào mỏ
  const head = new THREE.Group(), jaw = new THREE.Group(); head.position.set(0, 0.5, 1.14); grp.add(head); jaw.position.set(0, -0.07, 0.2); head.add(jaw);
  add(head, geo('rvSkull', () => merge([blob(0, 0, 0, 0.25, 0.235, 0.31), blob(0, 0.015, 0.15, 0.175, 0.17, 0.22)])), black);
  add(head, geo('rvBeak', () => merge([limb(V(0, 0.035, 0.22), V(0, 0.03, 0.6), 0.125, 0.092, 8), limb(V(0, 0.03, 0.58), V(0, -0.03, 0.82), 0.092, 0.05, 8), limb(V(0, -0.028, 0.81), V(0, -0.11, 0.95), 0.05, 0.004, 8)])), horn);
  add(jaw, geo('rvJaw', () => merge([limb(V(0, 0, 0), V(0, -0.005, 0.42), 0.085, 0.055, 8), limb(V(0, -0.005, 0.41), V(0, 0.0, 0.64), 0.055, 0.004, 8)])), horn);
  add(head, geo('rvHack', () => { const a = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) a.push(leaf(fur(), V(s * 0.05, 0.1 - i * 0.02, 0.24), V(s * (0.12 + i * 0.05), 0.02 - i * 0.05, 1), 0.07, 0.26)); // lông tơ che gốc mỏ
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const q = (i / 6 - 0.5) * 2.3; a.push(leaf(fur(), V(Math.sin(q) * 0.2, -0.13 - r * 0.1 - Math.cos(q) * 0.05, 0.1 - r * 0.12), V(Math.sin(q) * 0.5, -1, -0.45), 0.13, 0.36, V(Math.sin(q), 0, Math.cos(q)))); } // họng xù
    for (const f of scaleFeathers([[0.08, 0.02, 0.23, 7, 0.15, 0.46, 3], [-0.14, 0, 0.24, 7, 0.18, 0.55, 3.4]])) a.push(f); return merge(a); }), coat);
  for (const s of [-1, 1]) { add(head, ball(), eye, s * 0.2, 0.065, 0.165).scale.set(0.035, 0.055, 0.058); add(head, ball(), pupil, s * 0.228, 0.065, 0.178).scale.set(0.014, 0.022, 0.022); }
  // cánh
  const wings = [-1, 1].map((s) => {
    const side = new THREE.Group(), root = new THREE.Group(), hand = new THREE.Group();
    side.position.set(s * 0.28, 0.2, 0.46); side.scale.x = s; grp.add(side); root.rotation.order = hand.rotation.order = 'YXZ'; side.add(root); hand.position.set(1.25, 0.12, 0.05); root.add(hand);
    add(root, W.i, black); add(root, W.ic, coat); add(root, W.b1, coat); add(hand, W.o, black); add(hand, W.or, rim); add(hand, W.oc, coat); add(hand, W.b2, coat);
    return { root, hand };
  });
  // hai chân đen co dưới bụng
  const leg = geo('rvLeg', () => { const L = [limb(V(0, 0.08, 0), V(0, -0.3, 0.02), 0.15, 0.06), limb(V(0, -0.28, 0.02), V(0, -0.52, -0.16), 0.04, 0.034, 6)]; for (const [x, z] of [[-0.13, 0.12], [0, 0.17], [0.13, 0.12], [0, -0.12]]) { const k = V(x, -0.58, -0.16 + z); L.push(limb(V(0, -0.52, -0.16), k, 0.032, 0.026, 6), limb(k, V(x * 1.2, -0.7, -0.16 + z * 1.15), 0.026, 0.003, 6)); } return merge(L); });
  for (const s of [-1, 1]) add(grp, leg, horn, s * 0.19, -0.3, 0, 0.3, 0, s * 0.12);
  return {
    grp, head, jaw, wings, fade: K.fade,
    // sp: nhịp đập, amp: biên độ, fold 0..1: xếp cánh ra sau khi lao
    flap(t, sp = 5, amp = 0.5, fold = 0) {
      const a = Math.sin(t * sp), b = Math.sin(t * sp - 0.9), f = 1 - fold * 0.85;
      for (const w of wings) { w.root.rotation.set(0, fold * 1.0, (0.2 + a * amp) * f); w.hand.rotation.set(0, fold * 0.42, (b * amp * 0.75 - 0.05) * f); }
    },
  };
}
// quạ con trong bầy (sải cánh ~1,3 m, mặt nhìn +Z): ba khối, chất liệu dùng chung cho cả bầy
const SMALL = {};
export function smallCrow() {
  if (!SMALL.b) {
    const tail = []; for (let i = -2; i <= 2; i++) tail.push(leaf(feather(), V(i * 0.012, 0, -0.17), V(i * 0.17, -0.04, -1), 0.075, 0.3 - Math.abs(i) * 0.03));
    SMALL.b = merge([blob(0, 0, 0, 0.085, 0.085, 0.2), blob(0, 0.05, 0.21, 0.058, 0.056, 0.075), limb(V(0, 0.01, 0.1), V(0, 0.045, 0.2), 0.075, 0.055), limb(V(0, 0.05, 0.26), V(0, 0.025, 0.4), 0.032, 0.004, 6), ...tail]);
    const w = [limb(V(0, 0, 0.03), V(0.36, 0.02, 0.05), 0.026, 0.014, 5)]; for (let i = 0; i < 5; i++) w.push(leaf(feather(), V(i * 0.075, 0, 0.03), V(0.05 + i * 0.05, 0, -1), 0.12, 0.25 + i * 0.012)); for (let i = 0; i < 6; i++) { const a = 0.3 + i * 0.22; w.push(leaf(feather(), V(0.34 + i * 0.008, 0.02, 0.04), V(Math.sin(a), 0.03, -Math.cos(a)), 0.08, 0.32 - Math.abs(i - 3) * 0.02)); }
    SMALL.w = merge(w); SMALL.m = new THREE.MeshToonMaterial({ color: '#15161f', emissive: '#06070d', side: THREE.DoubleSide }); SMALL.e = new THREE.MeshBasicMaterial({ color: '#ff2028' });
  }
  const grp = new THREE.Group(); add(grp, SMALL.b, SMALL.m); for (const s of [-1, 1]) add(grp, ball(), SMALL.e, s * 0.05, 0.065, 0.24).scale.setScalar(0.013);
  const wings = [-1, 1].map((s) => { const h = new THREE.Group(), r = new THREE.Group(); h.position.set(s * 0.05, 0.03, 0.06); h.scale.x = s; r.rotation.order = 'YXZ'; h.add(r); grp.add(h); add(r, SMALL.w, SMALL.m); return r; });
  return { grp, flap(t, sp = 16, amp = 0.75) { const a = Math.sin(t * sp) * amp + 0.15; for (const r of wings) r.rotation.z = a; } };
}
// đại vũ kiếm: lưỡi kiếm hình lông quạ dài len m, dọc +Z, chuôi ở gốc
export function featherBlade(len = 8) {
  const K = kit(), grp = new THREE.Group(), dark = K.toon('#341a2c', '#3a0812', 1), gold = K.toon('#ffbe3c', '#9a4a00', 1), red = K.toon('#d8262e', '#7a060c', 1), rim = K.glow('#ff7a1c', 0.95), Z = V(0, 0, 1);
  const g = geo('fblade' + len, () => {
    const a = [leaf(bladeLeaf(), V(0, 0, 0.45), Z, 1.05, len)], r = [leaf(feather(), V(0, 0, 0.35), Z, 1.42, len * 1.03)], b = [];
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = 0.9 + i * len * 0.082, B = V(s * 0.34, 0, z), D = V(s * (0.62 - i * 0.03), 0, 1), l = 1.25 - i * 0.07; b.push(leaf(feather(), B, D, 0.32, l)); r.push(leaf(feather(), B.clone().add(V(0, -0.02, 0)), D, 0.44, l * 1.08)); }
    return { a: merge(a), r: merge(r), b: merge(b), g: merge([limb(V(0, 0, -1.0), V(0, 0, 0.3), 0.075, 0.075), limb(V(0, 0.2, 0.3), V(0, 0.03, len * 0.95), 0.07, 0.015, 6), limb(V(0, -0.2, 0.3), V(0, -0.03, len * 0.95), 0.07, 0.015, 6), blob(0, 0, -1.05, 0.13, 0.13, 0.13)]) };
  });
  add(grp, g.a, dark); add(grp, g.b, red); add(grp, g.r, rim); add(grp, g.g, gold); const guard = add(grp, sunDisc(12, 0.42, 0.4), gold, 0, 0, 0.25);
  return { grp, guard, fade: K.fade };
}

/* ------------------------------------------------------------ NGUYỆT LANG: sói trăng (thân ánh trăng trong mờ, bờm lưỡi liềm)
   guard = true: chỉ nửa thân trước, bọc quanh người đứng ở gốc toạ độ (chiêu C); false: cả con dài ~5 m, gốc ở cổ, mặt nhìn +Z (chiêu Z) */
export function moonWolf(op = 0.6, guard = false) {
  const K = kit(), main = K.toon('#6c95ea', '#17347e', op), light = K.toon('#e2ecff', '#647fc6', Math.min(1, op + 0.2)), deep = K.toon('#2b3b7c', '#0c1644', Math.min(1, op + 0.1)), white = K.glow('#ffffff', 0.95), eye = K.glow('#ffe89a', 1), moon = K.glow('#fff6d8', 0.95);
  const grp = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group(); grp.add(head); head.add(jaw); jaw.position.set(0, -0.16, 0.4);
  const H = geo('wolfHead', () => {
    const m = [blob(0, 0.08, 0.2, 0.48, 0.43, 0.52), limb(V(0, 0.02, 0.5), V(0, -0.04, 1.26), 0.3, 0.16)], l = [limb(V(0, 0.2, 0.5), V(0, 0.1, 1.22), 0.12, 0.05, 6)], d = [blob(0, 0.04, 1.3, 0.12, 0.09, 0.09)], w = [];
    for (const s of [-1, 1]) {
      m.push(leaf(fur(), V(s * 0.27, 0.36, 0.06), V(s * 0.3, 1, -0.22), 0.36, 0.74, V(0, 0, 1)), limb(V(s * 0.08, 0.36, 0.62), V(s * 0.4, 0.34, 0.2), 0.09, 0.05, 6));
      d.push(leaf(fur(), V(s * 0.28, 0.42, 0.14), V(s * 0.3, 1, -0.22), 0.22, 0.5, V(0, 0, 1)));
      for (let i = 0; i < 4; i++) l.push(leaf(fur(), V(s * 0.36, 0.04 - i * 0.09, 0.3), V(s * 0.7, -0.05 - i * 0.2, -0.8), 0.28, 0.66 - i * 0.05, V(s, 0, 0)));
      w.push(limb(V(s * 0.13, -0.12, 1.14), V(s * 0.13, -0.42, 1.2), 0.05, 0.004, 6)); for (let i = 0; i < 3; i++) w.push(limb(V(s * 0.19, -0.13, 0.98 - i * 0.14), V(s * 0.19, -0.26, 0.98 - i * 0.14), 0.035, 0.004, 5));
    }
    return { m: merge(m), l: merge(l), d: merge(d), w: merge(w) };
  });
  add(head, H.m, main); add(head, H.l, light); add(head, H.d, deep); add(head, H.w, white);
  const J = geo('wolfJaw', () => { const w = []; for (const s of [-1, 1]) { w.push(limb(V(s * 0.1, 0, 0.7), V(s * 0.1, 0.26, 0.72), 0.04, 0.004, 5)); for (let i = 0; i < 3; i++) w.push(limb(V(s * 0.13, 0, 0.55 - i * 0.13), V(s * 0.13, 0.13, 0.55 - i * 0.13), 0.03, 0.004, 5)); } return [merge([limb(V(0, 0, 0), V(0, -0.05, 0.8), 0.2, 0.1)]), merge(w)]; });
  add(jaw, J[0], main); add(jaw, J[1], white);
  for (const s of [-1, 1]) { const e = add(head, ball(), eye, s * 0.255, 0.2, 0.6, 0, s * 0.5, s * 0.4); e.scale.set(0.13, 0.05, 0.05); }
  add(head, geo('wolfMoon', () => new THREE.TorusGeometry(0.15, 0.032, 6, 22, 4.2)), moon, 0, 0.44, 0.5, -0.75, 0, Math.PI / 2 - 0.55 + Math.PI);  // trăng khuyết giữa trán
  // bờm: ba lớp lông lưỡi liềm quanh cổ
  const mane = geo('wolfMane', () => { const a = [], b = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) { const q = (i / 10 - 0.5) * 4.9 + j * 0.16, u = V(Math.sin(q), Math.cos(q), 0), B = V(u.x * 0.42, 0.04 + u.y * 0.42, -0.02 - j * 0.3), D = V(u.x * (0.75 - j * 0.12), u.y * 0.62 + 0.08, -1); ((i + j) % 2 ? a : b).push(leaf(fur(), B, D, 0.36, 0.95 + j * 0.26 + (i % 3) * 0.12, u)); } return [merge(a), merge(b)]; });
  add(head, mane[0], main); add(head, mane[1], light);
  const legG = geo('wolfLeg', () => { const c = []; for (let i = -1; i <= 1; i++) c.push(limb(V(i * 0.1, -0.86, 0.2), V(i * 0.13, -1.0, 0.44), 0.045, 0.004, 5)); return { u: merge([limb(V(0, 0.1, 0), V(0, -0.85, 0), 0.27, 0.14)]), l: merge([limb(V(0, 0, 0), V(0, -0.85, 0), 0.14, 0.1), blob(0, -0.88, 0.1, 0.17, 0.13, 0.26)]), f: merge([leaf(fur(), V(0, 0.0, -0.08), V(0, 0.55, -1), 0.24, 0.5, V(1, 0, 0)), leaf(fur(), V(0, -0.3, -0.08), V(0, 0.4, -1), 0.2, 0.42, V(1, 0, 0))]), c: merge(c) }; });
  const legs = [], leg = (x, y, z, s) => { const root = new THREE.Group(), knee = new THREE.Group(); root.position.set(x, y, z); root.scale.setScalar(s); knee.position.y = -0.85; root.add(knee); add(root, legG.u, main); add(knee, legG.l, main); add(knee, legG.f, light); add(knee, legG.c, white); grp.add(root); legs.push({ root, knee }); };
  let tail = null;
  if (guard) {
    head.position.set(0, 2.72, 0.5); head.scale.setScalar(1.12);
    add(grp, geo('wolfGuard', () => { const L = [blob(0, 1.55, -0.12, 0.98, 1.1, 0.72)]; for (const s of [-1, 1]) L.push(blob(s * 0.92, 2.02, 0.12, 0.42, 0.46, 0.46)); return merge(L); }), K.toon('#6c95ea', '#17347e', op * 0.55));
    add(grp, geo('wolfPlate', () => { const L = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.push(leaf(fur(), V(s * (0.86 + i * 0.05), 2.36 - i * 0.2, 0.2), V(s * 1, 0.5 - i * 0.22, -0.55), 0.42, 0.86 - i * 0.08, V(0, 0, 1))); for (let i = 0; i < 6; i++) L.push(leaf(fur(), V(0, 2.5 - i * 0.3, -0.62 - Math.sin(i * 0.5) * 0.16), V(0, 0.45, -1), 0.3, 0.72 - i * 0.05, V(1, 0, 0))); return merge(L); }), light);
    for (const s of [-1, 1]) { leg(s * 1.02, 1.96, 0.24, 1.06); const l = legs[legs.length - 1]; l.root.rotation.set(-0.28, 0, s * 0.12); l.knee.rotation.x = 0.1; }
  } else {
    const B = geo('wolfBody', () => { const a = [blob(0, -0.12, -0.8, 0.66, 0.76, 1.02), blob(0, -0.1, -1.95, 0.48, 0.52, 0.95), blob(0, -0.06, -2.85, 0.56, 0.6, 0.72)], b = []; for (let i = 0; i < 8; i++) b.push(leaf(fur(), V(0, 0.52 - i * 0.03, -0.75 - i * 0.34), V(0, 0.62, -1), 0.32, 0.86 - i * 0.03, V(1, 0, 0))); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.push(leaf(fur(), V(s * 0.5, 0.18 - i * 0.2, -0.55), V(s * 0.55, 0.12 - i * 0.2, -1), 0.4, 0.95, V(s, 0, 0))); return [merge(a), merge(b)]; });
    add(grp, B[0], main); add(grp, B[1], light);
    tail = new THREE.Group(); tail.position.set(0, 0.12, -3.35); grp.add(tail);
    const T = geo('wolfTail', () => { const a = [], b = []; for (let i = 0; i < 7; i++) { const k = i - 3; (i % 2 ? a : b).push(leaf(fur(), V(k * 0.04, 0, 0), V(k * 0.16, 0.35 - Math.abs(k) * 0.05, -1), 0.4, 2.1 - Math.abs(k) * 0.22, V(1, 0, 0))); } return [merge(a), merge(b)]; });
    add(tail, T[0], main); add(tail, T[1], light);
    for (const [z, s] of [[-0.55, 0.95], [-2.85, 1]]) for (const x of [-0.42, 0.42]) leg(x, -0.35, z, s);
  }
  return {
    grp, head, jaw, legs, tail, fade: K.fade,
    // k = 0: chân buông tự nhiên · 1: thế vồ (hai chân trước vươn tới, hai chân sau duỗi thẳng ra sau)
    pounce(t, k = 1) {
      const w = Math.sin(t * 9) * 0.1;
      legs.forEach((l, i) => { const front = i < 2; l.root.rotation.x = (front ? -1.75 : 1.25) * k + w * (i % 2 ? 1 : -1); l.knee.rotation.x = (front ? 0.35 : 0.3) * k + 0.1; });
      if (tail) tail.rotation.set(Math.sin(t * 7) * 0.12 + k * 0.2, Math.sin(t * 5) * 0.2, 0);
      jaw.rotation.x = 0.35 + Math.sin(t * 13) * 0.08;
    },
  };
}
// khiên trăng khuyết: mảnh cong quanh phía trước người (arc độ, bán kính R, cao H ở giữa, thuôn về hai đầu)
export function moonShield(arc = 160, R = 1.75, H = 2.7) {
  const K = kit(), grp = new THREE.Group(), half = arc / 2 * Math.PI / 180, n = 28, hAt = (k) => H / 2 * Math.pow(Math.cos(k * Math.PI / 2), 0.62);
  const G = geo('mshield' + arc + '|' + R + '|' + H, () => {
    const p = [], ix = [], top = [], bot = [], mid = [];
    for (let i = 0; i <= n; i++) { const k = i / n * 2 - 1, a = k * half, h = hAt(k), x = Math.sin(a) * R, z = Math.cos(a) * R; p.push(x, h, z, x, -h, z); top.push(V(x, h, z)); bot.push(V(x, -h, z)); mid.push(V(x * 1.01, h * 0.45, z * 1.01)); if (i < n) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const tube = (pts, r) => [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 6), new THREE.Matrix4()];
    return { g, e: merge([tube(top, 0.04), tube(bot, 0.04)]), m: merge([tube(mid, 0.02), tube(mid.map((v) => V(v.x, -v.y, v.z)), 0.02), [new THREE.TorusGeometry(0.42, 0.035, 6, 30, 4.4), new THREE.Matrix4().compose(V(0, 0, R * 1.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.95)), V(1, 1, 1))]]) };
  });
  add(grp, G.g, K.glow('#9cc2ff', 0.3)); add(grp, G.e, K.glow('#ffffff', 0.95)); add(grp, G.m, K.glow('#dcebff', 0.8));
  return { grp, fade: K.fade };
}
// nanh sét: răng nanh cong khổng lồ bằng sét dài len m, dọc +Z, mũi nhọn ở cuối (lõi trắng, vỏ xanh băng)
export function stormFang(len = 6, r = 0.62) {
  const K = kit(), grp = new THREE.Group();
  const cone = geo('fang' + len + '|' + r, () => {
    const p = [], ix = [], N = 16, M = 10;
    for (let i = 0; i <= N; i++) { const t = i / N, q = r * Math.pow(1 - t, 0.7) * Math.min(1, 0.35 + t * 6), cy = -len * 0.12 * t * t; for (let j = 0; j < M; j++) { const a = j / M * TAU; p.push(Math.sin(a) * q, cy + Math.cos(a) * q, len * t); if (i < N) { const o = i * M + j, o2 = i * M + (j + 1) % M; ix.push(o, o + M, o2, o2, o + M, o2 + M); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  });
  for (const [s, c, o] of [[1, '#3f8cff', 0.45], [0.7, '#a8dcff', 0.6], [0.38, '#ffffff', 0.98]]) add(grp, cone, K.glow(c, o)).scale.set(s, s, 1);
  return { grp, fade: K.fade };
}
// ấn mặt trời bán kính 1 m nằm sát đất (xoay bằng grp.rotation.y)
export function sunSeal(n = 12) {
  const K = kit(), grp = new THREE.Group(), a = add(grp, sunDisc(n, 0.78, 0.2), K.glow('#ffc650', 0.95), 0, 0, 0, -Math.PI / 2), b = add(grp, sunDisc(8, 0.42, 0.22), K.glow('#e0302a', 0.95), 0, 0.01, 0, -Math.PI / 2);
  return { grp, fade: K.fade, spin(t) { a.rotation.z = t; b.rotation.z = -t * 1.6; } };
}
// lông quạ rời dài 1 m dọc +Y, viền than hồng
export function crowFeather(w = 0.3) {
  const K = kit(), grp = new THREE.Group(); add(grp, feather(), K.toon('#341a2c', '#3a0812', 1)).scale.set(w, 1, w); const r = add(grp, feather(), K.glow('#ff7a1c', 0.95), 0, -0.02, 0); r.scale.set(w * 1.28, 1.05, w * 0.4);
  return { grp, fade: K.fade };
}
// quầng nhật nguyệt thực (nằm trong mặt phẳng XY, hợp với quả cầu đen bán kính 1 m)
export function corona() {
  const K = kit(), grp = new THREE.Group(), a = add(grp, sunDisc(22, 1.1, 0.75), K.glow('#e6efff', 0.95)), b = add(grp, sunDisc(14, 1.16, 1.15), K.glow('#4f8cff', 0.6), 0, 0, -0.02);
  return { grp, fade: K.fade, spin(t) { a.rotation.z = t * 0.9; b.rotation.z = -t * 0.6; } };
}
