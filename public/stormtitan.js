// Titan Lôi Đình – dạng biến hình (phím E) của Eren, thiết kế riêng của game:
// khổng lồ da xanh chàm, gân sét vàng chạy trên từng bó cơ, sừng đồng cong ngược, bờm và râu tết trắng, giáp đồng ở cổ tay, cổ chân và hông.
// Mọi khối được gộp theo từng khớp + từng màu (ít lệnh vẽ) và chỉ dựng một lần, các lần sau dùng lại.
import * as THREE from 'three';
import { toon } from './gfx.js';

const SKIN = '#4d5a8c', SKIN2 = '#3b4672', DARK = '#12162a', HORN = '#c89a58', BRONZE = '#a8743a', BRONZE2 = '#6b4722', HAIR = '#f2f5ff', HAIR2 = '#b9c6ea', IVORY = '#f3ead2', CLOTH = '#7c2438', GLOW = 'glow';
const PI = Math.PI, V = (a) => new THREE.Vector3(...a);

/* ---------------------------------------------------------------- vật liệu */
let fibre, glowMat, lineMat;
const skinMats = {};
function fibreTex() { // thớ cơ: sọc mảnh chạy dọc bó cơ (cực – cực của khối cầu)
  if (fibre) return fibre;
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 46; i++) { const x = (i / 46) * 256, n = Math.sin(i * 12.9898) * 43758.5453, r = n - Math.floor(n); g.fillStyle = `rgba(20,24,60,${0.05 + r * 0.17})`; g.fillRect(x, 0, 1.2 + r * 2.2, 64); }
  fibre = new THREE.CanvasTexture(c); fibre.colorSpace = THREE.SRGBColorSpace; fibre.wrapS = THREE.RepeatWrapping; fibre.anisotropy = 4;
  return fibre;
}
function matOf(col) {
  if (col === GLOW) return glowMat || (glowMat = new THREE.MeshBasicMaterial({ color: '#ffd24a' }));
  if (col !== SKIN && col !== SKIN2) return toon(col);
  if (!skinMats[col]) { const m = skinMats[col] = toon(col).clone(); m.map = fibreTex(); }
  return skinMats[col];
}

/* ---------------------------------------------------------------- dựng khối */
// gộp nhiều hình thành một; off > 0: nở theo pháp tuyến (lớp viền đen)
function merge(list, off = 0) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  let v = 0, i = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let j = 0; j < p.count; j++) {
      const a = (v + j) * 3, b = (v + j) * 2;
      nor[a] = n.getX(j); nor[a + 1] = n.getY(j); nor[a + 2] = n.getZ(j);
      pos[a] = p.getX(j) + nor[a] * off; pos[a + 1] = p.getY(j) + nor[a + 1] * off; pos[a + 2] = p.getZ(j) + nor[a + 2] * off;
      if (u) { uv[b] = u.getX(j); uv[b + 1] = u.getY(j); }
    }
    if (g.index) for (let j = 0; j < g.index.count; j++) idx[i++] = v + g.index.getX(j); else for (let j = 0; j < p.count; j++) idx[i++] = v + j;
    v += p.count;
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); r.setIndex(new THREE.BufferAttribute(idx, 1));
  return r;
}
// ống thuôn theo đường cong: rf(t) là bán kính tại t (0..1)
function taper(pts, rf, seg = 14, rad = 8) {
  const cv = new THREE.CatmullRomCurve3(pts.map(V)), fr = cv.computeFrenetFrames(seg, false), pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = cv.getPointAt(t), r = rf(t);
    for (let j = 0; j <= rad; j++) {
      const a = (j / rad) * PI * 2, n = new THREE.Vector3().addScaledVector(fr.normals[i], Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(j / rad, t);
      if (i < seg && j < rad) { const k = i * (rad + 1) + j; idx.push(k, k + 1, k + rad + 1, k + 1, k + rad + 2, k + rad + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

let model = null; // [{ slot, col, geo, line }]
function build() {
  const bag = new Map(), hulls = new Map(), solids = {};
  const add = (slot, col, g, line = 0.006) => {
    const k = slot + '|' + col; if (!bag.has(k)) bag.set(k, { slot, col, list: [] }); bag.get(k).list.push(g);
    if (line) { if (!hulls.has(slot)) hulls.set(slot, []); hulls.get(slot).push([g, line]); }
  };
  const place = (g, p, rot = [0, 0, 0], sc = [1, 1, 1]) => g.applyMatrix4(new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(sc)));
  // bó cơ: khối bầu dục bán kính r (trục y cục bộ là chiều thớ cơ)
  const e = (slot, r, p, rot, col = SKIN, line) => {
    add(slot, col, place(new THREE.SphereGeometry(1, 18, 12), p, rot, r), line);
    (solids[slot] = solids[slot] || []).push({ c: V(p), r: V(r), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))).invert() });
  };
  const lathe = (slot, prof, sz, col = SKIN) => {
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 28); g.scale(1, 1, sz); g.computeVertexNormals(); add(slot, col, g);
    (solids[slot] = solids[slot] || []).push({ prof, sz });
  };
  const cyl = (slot, r0, r1, h, p, col, sz = 1, rot, open = false) => add(slot, col, place(new THREE.CylinderGeometry(r0, r1, h, 24, 1, open), p, rot, [1, 1, sz]));
  const tor = (slot, r, t, p, col, rot = [PI / 2, 0, 0], sc = [1, 1, 1]) => add(slot, col, place(new THREE.TorusGeometry(r, t, 8, 28), p, rot, sc), 0.004);
  const box = (slot, s, p, col, rot, line = 0.005) => add(slot, col, place(new THREE.BoxGeometry(...s), p, rot), line);
  const cone = (slot, r, h, p, col, rot, seg = 8) => add(slot, col, place(new THREE.ConeGeometry(r, h, seg), p, rot), 0.004);
  const tube = (slot, pts, rf, col, seg, rad, line) => add(slot, col, taper(pts, rf, seg, rad), line);
  // điểm ngoài cùng trên da theo hướng a (0 = trước mặt, dương = +x) ở độ cao y
  const surf = (slot, a, y) => {
    const d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), o = new THREE.Vector3(0, y, 0); let best = 0.02;
    for (const s of solids[slot] || []) {
      if (s.prof) {
        let r = 0; for (let i = 1; i < s.prof.length; i++) { const [r0, y0] = s.prof[i - 1], [r1, y1] = s.prof[i]; if (y >= y0 && y <= y1) { r = r0 + (r1 - r0) * ((y - y0) / (y1 - y0 || 1)); break; } }
        if (r) best = Math.max(best, 1 / Math.hypot(d.x / r, d.z / (r * s.sz)));
        continue;
      }
      const oo = o.clone().sub(s.c).applyQuaternion(s.q).divide(s.r), dd = d.clone().applyQuaternion(s.q).divide(s.r);
      const A = dd.dot(dd), B = oo.dot(dd), D = B * B - A * (oo.dot(oo) - 1);
      if (D > 0) best = Math.max(best, (-B + Math.sqrt(D)) / A);
    }
    return [d.x * best, y, d.z * best];
  };
  // gân sét: gấp khúc [góc, độ cao] ôm sát mặt da, thuôn nhỏ dần về cuối
  const vein = (slot, pts, r = 0.0085) => {
    for (let i = 1; i < pts.length; i++) {
      const [a0, y0] = pts[i - 1], [a1, y1] = pts[i], P = []; for (let j = 0; j <= 7; j++) { const t = j / 7; P.push(surf(slot, a0 + (a1 - a0) * t, y0 + (y1 - y0) * t)); }
      const k0 = 1 - (i - 1) / pts.length * 0.75, k1 = 1 - i / pts.length * 0.75;
      add(slot, GLOW, taper(P, (t) => r * (k0 + (k1 - k0) * t), 14, 6), 0);
    }
  };

  /* ---- thân */
  lathe('tp', [[0.001, -0.04], [0.15, -0.04], [0.158, 0.02], [0.156, 0.12], [0.178, 0.24], [0.222, 0.37], [0.236, 0.47], [0.215, 0.55], [0.14, 0.61], [0.095, 0.66], [0.001, 0.67]], 0.68);
  for (const s of [-1, 1]) {
    e('tp', [0.08, 0.132, 0.066], [s * 0.112, 0.462, 0.098], [0, s * 0.3, s * (PI / 2 - 0.2)]);               // ngực trên
    e('tp', [0.05, 0.1, 0.055], [s * 0.118, 0.405, 0.108], [0, s * 0.3, s * (PI / 2 + 0.16)]);                 // ngực dưới
    e('tp', [0.013, 0.1, 0.013], [s * 0.105, 0.566, 0.098], [0, s * 0.35, s * (PI / 2 + 0.12)], SKIN2, 0.004); // xương đòn
    [[0.318, 0.042, 0.032], [0.25, 0.042, 0.034], [0.18, 0.04, 0.034], [0.1, 0.037, 0.044]].forEach(([y, rx, ry]) => e('tp', [rx, ry, 0.03], [s * 0.043, y, 0.118 - (0.32 - y) * 0.07], [0, s * 0.2, 0]));       // múi bụng
    e('tp', [0.042, 0.13, 0.062], [s * 0.128, 0.13, 0.035], [0, 0, -s * 0.12]);                                 // bụng chéo
    for (let i = 0; i < 4; i++) e('tp', [0.017, 0.052, 0.022], [s * (0.182 - i * 0.008), 0.362 - i * 0.046, 0.086 - i * 0.006], [0.2, s * 0.6, s * 0.95], SKIN, 0.004); // cơ răng cưa
    e('tp', [0.064, 0.2, 0.1], [s * 0.19, 0.36, -0.03], [0, 0, -s * 0.2]);                                       // cơ xô
    e('tp', [0.06, 0.155, 0.066], [s * 0.12, 0.625, -0.03], [0, 0, s * 1.08]);                                   // cầu vai
    e('tp', [0.09, 0.11, 0.05], [s * 0.115, 0.46, -0.128], [0, -s * 0.25, s * 0.35]);                            // bả vai
    e('tp', [0.042, 0.13, 0.04], [s * 0.046, 0.5, -0.142], [0, 0, s * 0.22]);                                    // giữa lưng
    e('tp', [0.04, 0.2, 0.038], [s * 0.046, 0.2, -0.105]);                                                       // dọc sống lưng
    e('tp', [0.024, 0.1, 0.024], [s * 0.05, 0.665, 0.052], [-0.25, 0, -s * 0.38], SKIN2, 0.004);                // gân cổ
  }
  cyl('tp', 0.088, 0.105, 0.18, [0, 0.67, 0], SKIN);
  tor('tp', 0.128, 0.017, [0, 0.6, 0.012], BRONZE, [PI / 2 + 0.25, 0, 0], [1.02, 0.86, 1]);                      // kiềng đồng hở trước
  for (const s of [-1, 1]) e('tp', [0.027, 0.027, 0.027], [s * 0.035, 0.572, 0.122], undefined, BRONZE2, 0.004);
  // gân sét ngực – bụng – lưng
  for (const s of [-1, 1]) {
    vein('tp', [[s * 0.05, 0.5], [s * 0.42, 0.475], [s * 0.36, 0.445], [s * 0.86, 0.47], [s * 0.98, 0.52]], 0.0095);
    vein('tp', [[s * 0.36, 0.445], [s * 0.6, 0.4], [s * 0.52, 0.37], [s * 1.0, 0.31], [s * 0.9, 0.24], [s * 1.12, 0.17], [s * 0.95, 0.09]], 0.0085);
    vein('tp', [[PI - s * 0.06, 0.56], [PI - s * 0.5, 0.5], [PI - s * 0.38, 0.45], [PI - s * 0.85, 0.36], [PI - s * 0.7, 0.29], [PI - s * 0.95, 0.18]], 0.0095);
  }
  vein('tp', [[0.05, 0.5], [-0.06, 0.45], [0.06, 0.4], [-0.03, 0.36]], 0.008);
  vein('tp', [[PI, 0.58], [PI + 0.09, 0.48], [PI - 0.09, 0.38], [PI + 0.08, 0.27], [PI - 0.06, 0.14]], 0.0085);

  /* ---- tay */
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const sh = S + 'sh', el = S + 'el', hd = S + 'hand';
    e(sh, [0.074, 0.118, 0.07], [s * 0.022, -0.022, 0.046], [0, 0, s * 0.1]); e(sh, [0.07, 0.13, 0.08], [s * 0.056, -0.022, -0.002], [0, 0, s * 0.14]); e(sh, [0.07, 0.112, 0.066], [s * 0.02, -0.024, -0.05], [0, 0, s * 0.1]); // cơ vai ba đầu
    e(sh, [0.06, 0.19, 0.06], [0, -0.16, 0]);
    e(sh, [0.056, 0.108, 0.056], [-s * 0.008, -0.19, 0.045]); e(sh, [0.034, 0.09, 0.04], [s * 0.05, -0.215, 0.012]);                       // bắp tay trước
    e(sh, [0.05, 0.128, 0.055], [s * 0.024, -0.175, -0.044]); e(sh, [0.042, 0.105, 0.044], [-s * 0.034, -0.17, -0.034]);                   // bắp tay sau
    vein(sh, [[s * 0.5, 0.05], [s * 0.95, 0.0], [s * 0.7, -0.05], [s * 1.15, -0.11], [s * 0.85, -0.17], [s * 1.0, -0.26]], 0.009); vein(sh, [[s * 0.7, -0.05], [s * 0.3, -0.12], [s * 0.42, -0.18], [s * 0.1, -0.25]], 0.007);
    e(el, [0.046, 0.052, 0.046], [0, 0.0, -0.012], undefined, SKIN2); e(el, [0.046, 0.175, 0.045], [0, -0.15, 0]);
    e(el, [0.046, 0.122, 0.046], [s * 0.026, -0.075, 0.026], [0, 0, s * 0.08]); e(el, [0.042, 0.115, 0.046], [-s * 0.03, -0.088, 0.01], [0, 0, -s * 0.08]); e(el, [0.04, 0.115, 0.044], [s * 0.012, -0.09, -0.032]);
    vein(el, [[s * 0.9, 0.0], [s * 0.45, -0.05], [s * 0.8, -0.09], [s * 0.4, -0.14]], 0.0075);
    // giáp cổ tay
    cyl(el, 0.07, 0.058, 0.115, [0, -0.215, 0], BRONZE); tor(el, 0.071, 0.011, [0, -0.158, 0], BRONZE2); tor(el, 0.06, 0.01, [0, -0.272, 0], BRONZE2);
    for (const z of [-1, 1]) { box(el, [0.012, 0.045, 0.01], [0.009, -0.198, z * 0.066], GLOW, [0, 0, -0.45], 0); box(el, [0.012, 0.045, 0.01], [-0.009, -0.232, z * 0.063], GLOW, [0, 0, -0.45], 0); }
    // nắm đấm
    e(hd, [0.056, 0.05, 0.046], [0, -0.005, 0]);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.028; e(hd, [0.0165, 0.032, 0.02], [x, -0.04, 0.03], [0.5, 0, 0], SKIN, 0.004); e(hd, [0.0155, 0.028, 0.017], [x, -0.058, 0.0], [1.5, 0, 0], SKIN2, 0.004); e(hd, [0.011, 0.009, 0.008], [x, -0.03, 0.05], undefined, SKIN2, 0); }
    e(hd, [0.018, 0.038, 0.019], [-s * 0.04, -0.03, 0.044], [0.4, 0, s * 0.9], SKIN, 0.004);

    /* ---- chân */
    const hp = S + 'hip', kn = S + 'knee';
    e(hp, [0.084, 0.25, 0.084], [0, -0.19, 0]);
    e(hp, [0.052, 0.18, 0.05], [s * 0.004, -0.2, 0.062]); e(hp, [0.05, 0.17, 0.066], [s * 0.06, -0.215, 0.018], [0, 0, s * 0.05]); e(hp, [0.043, 0.088, 0.048], [-s * 0.045, -0.335, 0.044], [0, 0, -s * 0.12]); // đùi trước: ba bó
    e(hp, [0.052, 0.165, 0.062], [-s * 0.046, -0.13, -0.004], [0, 0, -s * 0.08]);                                                                                                               // đùi trong
    e(hp, [0.042, 0.17, 0.046], [s * 0.034, -0.235, -0.056]); e(hp, [0.04, 0.165, 0.044], [-s * 0.034, -0.235, -0.054]);                                                                      // đùi sau
    vein(hp, [[s * 0.95, -0.06], [s * 0.45, -0.13], [s * 0.8, -0.19], [s * 0.3, -0.27], [s * 0.6, -0.33], [s * 0.35, -0.4]], 0.0095); vein(hp, [[s * 0.8, -0.19], [s * 1.35, -0.25], [s * 1.15, -0.3], [s * 1.5, -0.37]], 0.007);
    e(kn, [0.062, 0.075, 0.06], [0, 0.0, 0.0]); e(kn, [0.038, 0.046, 0.024], [0, 0.0, 0.056], undefined, SKIN2);                                                                               // gối
    e(kn, [0.048, 0.21, 0.05], [0, -0.2, 0]); e(kn, [0.046, 0.115, 0.05], [-s * 0.028, -0.135, -0.04], [0, 0, -s * 0.06]); e(kn, [0.042, 0.108, 0.048], [s * 0.032, -0.125, -0.038], [0, 0, s * 0.06]); // bắp chân hai đầu
    e(kn, [0.042, 0.1, 0.032], [0, -0.245, -0.03]); e(kn, [0.026, 0.15, 0.03], [s * 0.024, -0.17, 0.036]); e(kn, [0.014, 0.075, 0.016], [0, -0.33, -0.046], undefined, SKIN2, 0.004);        // cơ dép, cẳng trước, gân gót
    vein(kn, [[s * 0.3, -0.06], [s * 0.75, -0.12], [s * 0.4, -0.18], [s * 0.8, -0.26], [s * 0.55, -0.31]], 0.0075);
    cyl(kn, 0.064, 0.07, 0.075, [0, -0.362, 0.0], BRONZE); tor(kn, 0.066, 0.01, [0, -0.325, 0], BRONZE2); tor(kn, 0.071, 0.01, [0, -0.398, 0], BRONZE2);
    e(kn, [0.046, 0.04, 0.05], [0, -0.44, -0.035]); e(kn, [0.056, 0.038, 0.115], [0, -0.437, 0.055], [0.13, 0, 0]);                                                                            // bàn chân
    for (let i = 0; i < 5; i++) { const o = s > 0 ? i : 4 - i; e(kn, [o === 0 ? 0.021 : 0.0165, 0.018, 0.034], [(i - 2) * 0.0265, -0.458, 0.163 - o * 0.01], undefined, SKIN, 0.004); e(kn, [0.01, 0.005, 0.01], [(i - 2) * 0.0265, -0.444, 0.186 - o * 0.01], undefined, IVORY, 0); }
  }

  /* ---- hông: mông, đai đồng, váy chiến bằng dải da nạm đồng */
  lathe('body', [[0.001, -0.17], [0.09, -0.16], [0.15, -0.1], [0.17, -0.02], [0.16, 0.06], [0.001, 0.07]], 0.76, SKIN2);
  for (const s of [-1, 1]) e('body', [0.086, 0.1, 0.08], [s * 0.076, -0.075, -0.07]);
  cyl('body', 0.188, 0.196, 0.062, [0, 0.035, 0], BRONZE, 0.79); tor('body', 0.19, 0.011, [0, 0.068, 0], BRONZE2, [PI / 2, 0, 0], [1, 0.79, 1]); tor('body', 0.198, 0.011, [0, 0.003, 0], BRONZE2, [PI / 2, 0, 0], [1, 0.79, 1]);
  cyl('body', 0.192, 0.225, 0.15, [0, -0.075, 0], CLOTH, 0.84, undefined, true);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2, x = Math.sin(a) * 0.212, z = Math.cos(a) * 0.182, len = i === 0 ? 0.2 : 0.165;
    box('body', [i === 0 ? 0.088 : 0.066, len, 0.014], [x, -len / 2 - 0.002, z], BRONZE2, [-Math.cos(a) * 0.12, a, 0]); box('body', [i === 0 ? 0.064 : 0.044, 0.05, 0.012], [x * 1.045, -len + 0.03, z * 1.06], BRONZE, [-Math.cos(a) * 0.12, a, 0], 0.003);
  }
  add('body', BRONZE, place(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 20), [0, 0.034, 0.158], [PI / 2, 0, 0])); tor('body', 0.058, 0.009, [0, 0.034, 0.174], BRONZE2, [0, 0, 0]);
  tube('body', [[0.016, 0.076, 0.18], [-0.014, 0.038, 0.182], [0.014, 0.034, 0.182], [-0.016, -0.008, 0.18]], (t) => 0.008 * (1.1 - t * 0.7), GLOW, 14, 6, 0);

  /* ---- đầu */
  e('hh', [0.232, 0.245, 0.245], [0, 0.05, -0.02]); e('hh', [0.19, 0.2, 0.195], [0, -0.07, 0.05]); e('hh', [0.172, 0.08, 0.15], [0, -0.195, 0.07]); e('hh', [0.08, 0.055, 0.055], [0, -0.25, 0.165]);
  for (const s of [-1, 1]) {
    e('hh', [0.036, 0.085, 0.045], [s * 0.13, -0.045, 0.175], [0, s * 0.5, s * (PI / 2 - 0.35)], SKIN, 0.004);                             // gò má
    e('hh', [0.034, 0.105, 0.05], [s * 0.088, 0.078, 0.2], [0, s * 0.35, s * (PI / 2 + 0.24)], SKIN2, 0.005);                              // gờ mày
    e('hh', [0.064, 0.034, 0.03], [s * 0.09, 0.02, 0.21], [0, s * 0.35, s * 0.12], DARK, 0); e('hh', [0.041, 0.017, 0.02], [s * 0.089, 0.018, 0.229], [0, s * 0.35, s * 0.2], GLOW, 0); // mắt sét
    for (let i = 0; i < 4; i++) tube('hh', [[s * (0.035 + i * 0.03), 0.076 + i * 0.012, 0.252 - i * 0.012], [s * (0.075 + i * 0.032), 0.108 + i * 0.012, 0.25 - i * 0.02], [s * (0.125 + i * 0.034), 0.12 + i * 0.016, 0.205 - i * 0.022]], (t) => 0.015 * (1 - t * 0.85), i % 2 ? HAIR2 : HAIR, 8, 6, 0.003); // lông mày bạc
    e('hh', [0.024, 0.021, 0.027], [s * 0.037, -0.092, 0.247], undefined, SKIN2, 0.003);
    e('hh', [0.021, 0.055, 0.037], [s * 0.232, -0.015, -0.01], [0, 0, -s * 0.12]); tor('hh', 0.026, 0.006, [s * 0.247, -0.085, 0.0], BRONZE, [0, PI / 2, 0]);
    // nanh dưới chĩa lên
    tube('hh', [[s * 0.062, -0.182, 0.225], [s * 0.076, -0.15, 0.285], [s * 0.088, -0.07, 0.292]], (t) => 0.021 * (1 - t * 0.92), IVORY, 8, 7, 0.004);
    // ria mép
    for (let i = 0; i < 3; i++) tube('hh', [[s * 0.012, -0.122 - i * 0.006, 0.262], [s * (0.08 + i * 0.012), -0.128 - i * 0.014, 0.25], [s * (0.13 + i * 0.01), -0.2 - i * 0.03, 0.205], [s * (0.125 - i * 0.014), -0.34 - i * 0.03, 0.2]], (t) => 0.021 * Math.sin(PI * (0.18 + t * 0.8)) + 0.002, i % 2 ? HAIR2 : HAIR, 14, 7, 0.004);
    // râu quai nón ôm hàm
    for (let i = 0; i < 5; i++) tube('hh', [[s * (0.205 - i * 0.012), -0.04 - i * 0.035, 0.05 + i * 0.03], [s * (0.21 - i * 0.022), -0.16 - i * 0.022, 0.1 + i * 0.026], [s * (0.15 - i * 0.02), -0.32 - i * 0.012, 0.15 + i * 0.015]], (t) => 0.034 * (1 - t * 0.9), i % 2 ? HAIR2 : HAIR, 10, 7, 0.004);
    // sừng đồng có vân ngấn, cong ra ngoài rồi vút ngược về sau
    tube('hh', [[s * 0.17, 0.17, 0.02], [s * 0.31, 0.225, 0.05], [s * 0.415, 0.36, 0.0], [s * 0.4, 0.54, -0.13], [s * 0.3, 0.66, -0.29]], (t) => 0.062 * Math.pow(1 - t, 0.75) * (1 + 0.09 * Math.sin(t * 70)) + 0.003, HORN, 44, 10, 0.006);
    tor('hh', 0.061, 0.013, [s * 0.215, 0.186, 0.035], BRONZE2, [0, s * 1.25, 0.0]);
    vein('hh', [[s * 0.62, -0.01], [s * 0.7, -0.05], [s * 0.6, -0.08], [s * 0.72, -0.125]], 0.007); // vết sét dưới mắt
    // bím râu hai bên
    for (let i = 0; i < 6; i++) e('hh', [0.03 - i * 0.0025, 0.034, 0.03 - i * 0.0025], [s * (0.075 + (i % 2) * 0.012), -0.3 - i * 0.042, 0.205 + i * 0.006], [0, 0, (i % 2 ? 1 : -1) * 0.5], i % 2 ? HAIR2 : HAIR, 0.004);
    tor('hh', 0.024, 0.008, [s * 0.08, -0.535, 0.24], BRONZE); cone('hh', 0.018, 0.06, [s * 0.08, -0.575, 0.242], HAIR, [PI, 0, 0]);
  }
  e('hh', [0.03, 0.085, 0.038], [0, 0.0, 0.232], [-0.24, 0, 0]); e('hh', [0.044, 0.034, 0.038], [0, -0.082, 0.265], undefined, SKIN, 0.004); // mũi gồ
  e('hh', [0.078, 0.016, 0.022], [0, -0.153, 0.232], undefined, SKIN2, 0.003); box('hh', [0.13, 0.008, 0.02], [0, -0.17, 0.235], DARK, undefined, 0); e('hh', [0.066, 0.018, 0.022], [0, -0.187, 0.228], undefined, SKIN2, 0.003); // môi mím
  // bím râu giữa, dài tới ngực, có khoen đồng
  for (let i = 0; i < 5; i++) tube('hh', [[(i - 2) * 0.034, -0.215, 0.205], [(i - 2) * 0.03, -0.29, 0.232], [(i - 2) * 0.012, -0.37, 0.232]], (t) => 0.026 * (1 - t * 0.45), i % 2 ? HAIR2 : HAIR, 8, 7, 0.004);
  for (let i = 0; i < 7; i++) e('hh', [0.04 - i * 0.003, 0.038, 0.036 - i * 0.003], [(i % 2 ? 1 : -1) * 0.01, -0.39 - i * 0.046, 0.236 + i * 0.006], [0, 0, (i % 2 ? 1 : -1) * 0.5], i % 2 ? HAIR2 : HAIR, 0.004);
  tor('hh', 0.036, 0.012, [0, -0.375, 0.235], BRONZE); tor('hh', 0.026, 0.01, [0, -0.7, 0.277], BRONZE); cone('hh', 0.024, 0.085, [0, -0.75, 0.28], HAIR, [PI, 0, 0]);
  // vòng trán đồng nạm ngọc sét
  tor('hh', 0.236, 0.017, [0, 0.142, -0.004], BRONZE, [PI / 2 - 0.1, 0, 0], [0.985, 1.03, 1]);
  add('hh', BRONZE2, place(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 6), [0, 0.158, 0.238], [PI / 2, 0, 0]), 0.004); e('hh', [0.02, 0.03, 0.016], [0, 0.158, 0.25], undefined, GLOW, 0);
  // bờm trắng: mũ tóc và các lọn chải ngược, đổ dài sau vai
  e('hh', [0.243, 0.175, 0.25], [0, 0.135, -0.045], undefined, HAIR2);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) {
    const u = (i / (8 - r)) * 2 - 1, x = u * (0.2 - r * 0.02), w = 1 - Math.abs(u) * 0.35, j = ((i * 7 + r * 3) % 5) / 5;
    tube('hh', [[x, 0.215 - Math.abs(u) * 0.05 + r * 0.02, 0.16 - r * 0.12 - Math.abs(u) * 0.08], [x * 1.18, 0.32 * w + 0.03 + j * 0.03, 0.02 - r * 0.12], [x * 1.35, 0.24 * w + j * 0.03, -0.2 - r * 0.05], [x * 1.4, -0.02 - j * 0.06, -0.31 - r * 0.03], [x * 1.3, -0.28 - j * 0.14 - r * 0.05, -0.33 - j * 0.05]], (t) => 0.05 * (0.55 + 0.45 * Math.sin(PI * Math.min(1, t * 1.6))) * (1 - Math.pow(t, 2.2) * 0.95), (i + r) % 2 ? HAIR : HAIR2, 18, 7, 0.005);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tube('hh', [[s * 0.215, 0.13 - i * 0.015, 0.02 - i * 0.055], [s * (0.29 + i * 0.008), 0.06, -0.03 - i * 0.06], [s * (0.3 - i * 0.01), -0.12, -0.05 - i * 0.06], [s * (0.25 - i * 0.02), -0.34 - (i % 2) * 0.08, -0.03 - i * 0.075]], (t) => 0.036 * (1 - Math.pow(t, 2) * 0.95), i % 2 ? HAIR : HAIR2, 14, 7, 0.005);

  const out = [];
  for (const { slot, col, list } of bag.values()) out.push({ slot, col, geo: merge(list) });
  for (const [slot, list] of hulls) out.push({ slot, line: true, geo: merge(list.map(([g, t]) => merge([g], t))) });
  const small = new THREE.Matrix4().makeTranslation(0, -0.27, 0).multiply(new THREE.Matrix4().makeScale(0.86, 0.86, 0.86)).multiply(new THREE.Matrix4().makeTranslation(0, 0.27, 0)); // đầu nhỏ lại quanh cổ cho cân với vai
  for (const q of out) if (q.slot === 'hh') q.geo.applyMatrix4(small);
  return out;
}

// dựng sẵn lúc rảnh (khi có Eren trong trận) để lúc biến hình không bị khựng
export function warmStormTitan() {
  if (model) return;
  const go = () => { if (!model) model = build(); };
  if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 600);
}
// gắn mô hình vào khung xương của nhân vật (k: bộ công cụ của costumes.js)
export function stormTitan(k) {
  if (!model) model = build();
  const slots = { tp: k.tp, body: k.body, hh: k.hh, Lsh: k.L.sh, Lel: k.L.el, Lhand: k.L.hand, Rsh: k.R.sh, Rel: k.R.el, Rhand: k.R.hand, Lhip: k.LL.hip, Lknee: k.LL.knee, Rhip: k.LR.hip, Rknee: k.LR.knee };
  if (!lineMat) lineMat = new THREE.MeshBasicMaterial({ color: 0x0d0f1e, side: THREE.BackSide });
  for (const q of model) {
    const m = new THREE.Mesh(q.geo, q.line ? lineMat : matOf(q.col));
    if (q.line) m.userData.outline = true; else m.castShadow = q.col !== GLOW;
    if (q.col === GLOW && q.slot === 'tp') m.onBeforeRender = () => { const t = performance.now() / 1000, v = 0.8 + 0.2 * Math.sin(t * 5) * Math.sin(t * 2.3); glowMat.color.setRGB(1.0 * v + 0.12, 0.66 * v + 0.08, 0.12 * v); }; // gân sét chập chờn
    slots[q.slot].add(m);
  }
}
