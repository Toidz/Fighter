// Titan của Eren (dạng biến hình phím E), dựng theo mô hình mẫu người dùng gửi:
// thân trần cơ bắp màu da nâu cam lộ thớ đỏ, tóc đen rối tới cằm, mắt xanh lục rực sáng, tai nhọn, không môi nhe trọn hai hàm răng, chân trần.
// Mọi khối được gộp theo từng khớp + từng màu (ít lệnh vẽ) và chỉ dựng một lần, các lần sau dùng lại.
import * as THREE from 'three';
import { toon } from './gfx.js';
import { merge, taper } from './sculpt.js';

const SKIN = '#e6ab82', SKIN2 = '#cc8a64', LINE = '#9a4c33', DARK = '#1e0f0c', GUM = '#8e3a30', TOOTH = '#fbf3df', HAIR = '#1b181d', HAIR2 = '#2b272f', GLOW = 'glow';
const PI = Math.PI, V = (a) => new THREE.Vector3(...a);

/* ---------------------------------------------------------------- vật liệu */
let fibre, glowMat, lineMat;
const skinMats = {};
function fibreTex() { // thớ cơ: sọc mảnh chạy dọc bó cơ (cực – cực của khối cầu)
  if (fibre) return fibre;
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 90; i++) { const x = (i / 90) * 256, n = Math.sin(i * 12.9898) * 43758.5453, r = n - Math.floor(n); g.fillStyle = `rgba(150,48,28,${0.03 + r * 0.17})`; g.fillRect(x, 0, 0.8 + r * 1.2, 64); }
  fibre = new THREE.CanvasTexture(c); fibre.colorSpace = THREE.SRGBColorSpace; fibre.wrapS = THREE.RepeatWrapping; fibre.anisotropy = 4;
  return fibre;
}
function matOf(col, slot) {
  if (col === GLOW) return glowMat || (glowMat = new THREE.MeshBasicMaterial({ color: '#5cffa6' }));
  if (slot === 'hh' || (col !== SKIN && col !== SKIN2)) return toon(col); // da mặt trơn, không phủ thớ
  if (!skinMats[col]) { const m = skinMats[col] = toon(col).clone(); m.map = fibreTex(); }
  return skinMats[col];
}

/* ---------------------------------------------------------------- dựng khối */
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
  // rãnh thớ cơ: đường cong [góc, độ cao] ôm sát mặt da, nhọn hai đầu (flat: giữ đều bề dày)
  const cut = (slot, pts, r = 0.004, flat) => {
    const cv = new THREE.CatmullRomCurve3(pts.map(([a, y]) => new THREE.Vector3(a, y, 0))), P = [];
    for (let i = 0; i <= 12; i++) { const q = cv.getPoint(i / 12); P.push(surf(slot, q.x, q.y)); }
    add(slot, LINE, taper(P, (t) => r * (flat ? 1 : 0.15 + 0.85 * Math.sin(PI * t)), 16, 5), 0);
  };
  // dải ôm mặt từ góc -A đến A, giữa hai đường cao hi(a) và lo(a), nổi khỏi da một khoảng off
  const strip = (slot, col, A, hi, lo, off) => {
    const pos = [], nor = [], uv = [], idx = [], N = 32, H = 4;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= H; j++) {
      const a = -A + (i / N) * 2 * A, y = lo(a) + (hi(a) - lo(a)) * (j / H), q = surf(slot, a, y);
      pos.push(q[0] + Math.sin(a) * off, y, q[2] + Math.cos(a) * off); nor.push(Math.sin(a), 0, Math.cos(a)); uv.push(i / N, j / H);
      if (i < N && j < H) { const k = i * (H + 1) + j; idx.push(k, k + H + 1, k + 1, k + 1, k + H + 1, k + H + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    add(slot, col, g, 0);
  };

  /* ---- thân: vai rộng, eo thắt, từng bó cơ tách rời */
  lathe('tp', [[0.001, -0.04], [0.138, -0.04], [0.142, 0.03], [0.142, 0.12], [0.168, 0.24], [0.214, 0.37], [0.228, 0.47], [0.208, 0.55], [0.135, 0.61], [0.09, 0.66], [0.001, 0.67]], 0.68);
  for (const s of [-1, 1]) {
    e('tp', [0.08, 0.136, 0.054], [s * 0.114, 0.47, 0.092], [0, s * 0.3, s * (PI / 2 - 0.2)]);               // ngực trên
    e('tp', [0.05, 0.118, 0.042], [s * 0.116, 0.418, 0.1], [0, s * 0.35, s * (PI / 2 + 0.1)]);                   // ngực dưới
    e('tp', [0.012, 0.1, 0.012], [s * 0.105, 0.568, 0.094], [0, s * 0.35, s * (PI / 2 + 0.12)], SKIN2, 0.004); // xương đòn
    [[0.322, 0.043, 0.031], [0.256, 0.042, 0.032], [0.19, 0.04, 0.032], [0.105, 0.036, 0.05]].forEach(([y, rx, ry]) => e('tp', [rx, ry, 0.03], [s * 0.043, y, 0.113 - (0.32 - y) * 0.08], [0, s * 0.2, 0]));      // múi bụng
    e('tp', [0.038, 0.125, 0.056], [s * 0.118, 0.13, 0.034], [0, 0, -s * 0.14]);                                // bụng chéo
    for (let i = 0; i < 5; i++) e('tp', [0.016, 0.056, 0.022], [s * (0.18 - i * 0.01), 0.375 - i * 0.043, 0.084 - i * 0.006], [0.2, s * 0.6, s * 0.95], SKIN, 0.004); // cơ răng cưa – sườn
    e('tp', [0.062, 0.205, 0.1], [s * 0.182, 0.365, -0.03], [0, 0, -s * 0.24]);                                 // cơ xô
    e('tp', [0.058, 0.16, 0.064], [s * 0.115, 0.628, -0.03], [0, 0, s * 1.05]);                                 // cầu vai
    e('tp', [0.09, 0.11, 0.05], [s * 0.115, 0.46, -0.126], [0, -s * 0.25, s * 0.35]);                           // bả vai
    e('tp', [0.042, 0.13, 0.04], [s * 0.046, 0.5, -0.14], [0, 0, s * 0.22]);                                    // giữa lưng
    e('tp', [0.038, 0.2, 0.038], [s * 0.044, 0.2, -0.095]);                                                     // dọc sống lưng
    e('tp', [0.022, 0.105, 0.024], [s * 0.046, 0.668, 0.05], [-0.25, 0, -s * 0.38], SKIN, 0.004);               // gân cổ
  }
  cyl('tp', 0.08, 0.098, 0.2, [0, 0.68, 0], SKIN);
  // thớ cơ đỏ nâu: ngực toả quạt về nách, rãnh bụng, sườn, lưng
  cut('tp', [[0, 0.52], [0, 0.44], [0, 0.36], [0, 0.26], [0, 0.16], [0, 0.04]], 0.0055);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) cut('tp', [[s * 0.1, 0.525 - i * 0.026], [s * 0.5, 0.518 - i * 0.02], [s * (0.95 + i * 0.02), 0.515 - i * 0.011]], 0.003);
    cut('tp', [[s * 0.72, 0.3], [s * 0.74, 0.22], [s * 0.72, 0.14], [s * 0.5, 0.05]], 0.0045);
    for (let i = 0; i < 4; i++) cut('tp', [[PI - s * 0.12, 0.54 - i * 0.05], [PI - s * 0.6, 0.5 - i * 0.055], [PI - s * 1.05, 0.46 - i * 0.05]], 0.0038);
    cut('tp', [[PI - s * 0.75, 0.32], [PI - s * 0.6, 0.22], [PI - s * 0.42, 0.1]], 0.0045);
  }
  cut('tp', [[PI, 0.58], [PI, 0.42], [PI, 0.26], [PI, 0.04]], 0.0065, 1);

  /* ---- tay */
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const sh = S + 'sh', el = S + 'el', hd = S + 'hand';
    e(sh, [0.07, 0.116, 0.066], [s * 0.02, -0.022, 0.044], [0, 0, s * 0.1]); e(sh, [0.066, 0.128, 0.076], [s * 0.052, -0.022, -0.002], [0, 0, s * 0.14]); e(sh, [0.066, 0.11, 0.062], [s * 0.018, -0.024, -0.048], [0, 0, s * 0.1]); // cơ vai ba đầu
    e(sh, [0.056, 0.19, 0.056], [0, -0.16, 0]);
    e(sh, [0.054, 0.11, 0.055], [-s * 0.008, -0.19, 0.042]); e(sh, [0.032, 0.09, 0.038], [s * 0.046, -0.215, 0.012]);                      // bắp tay trước
    e(sh, [0.048, 0.128, 0.053], [s * 0.022, -0.175, -0.042]); e(sh, [0.04, 0.105, 0.042], [-s * 0.032, -0.17, -0.032]);                  // bắp tay sau
    for (let i = 0; i < 5; i++) cut(sh, [[s * (0.1 + i * 0.62), 0.05], [s * (0.3 + i * 0.54), -0.03], [s * (0.55 + i * 0.4), -0.115]], 0.0034); // thớ vai chụm xuống
    cut(sh, [[0.12, -0.12], [0.0, -0.19], [0.1, -0.27]], 0.0036); cut(sh, [[PI, -0.1], [PI + 0.1, -0.18], [PI, -0.27]], 0.0036);
    e(el, [0.046, 0.054, 0.046], [0, 0.0, -0.01], undefined, SKIN); e(el, [0.042, 0.185, 0.04], [0, -0.155, 0]);
    e(el, [0.046, 0.13, 0.046], [s * 0.025, -0.085, 0.024], [0, 0, s * 0.1]); e(el, [0.042, 0.125, 0.045], [-s * 0.028, -0.098, 0.01], [0, 0, -s * 0.08]); e(el, [0.038, 0.13, 0.042], [s * 0.01, -0.1, -0.03]);
    e(el, [0.017, 0.12, 0.017], [s * 0.018, -0.2, 0.028], undefined, SKIN, 0.003); e(el, [0.016, 0.12, 0.016], [-s * 0.018, -0.2, 0.026], undefined, SKIN, 0.003);                 // gân cẳng tay
    for (const a of [0.2, 1.3, 2.6, -1.5]) cut(el, [[s * a, -0.03], [s * (a + 0.22), -0.12], [s * (a - 0.1), -0.25]], 0.0034);
    // nắm đấm to, đốt ngón gồ
    e(hd, [0.058, 0.052, 0.048], [0, -0.005, 0]);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.029; e(hd, [0.0172, 0.034, 0.021], [x, -0.042, 0.03], [0.5, 0, 0], SKIN, 0.004); e(hd, [0.016, 0.029, 0.018], [x, -0.061, 0.0], [1.5, 0, 0], SKIN2, 0.004); e(hd, [0.0115, 0.01, 0.009], [x, -0.03, 0.05], undefined, SKIN2, 0); }
    e(hd, [0.019, 0.04, 0.02], [-s * 0.041, -0.03, 0.044], [0.4, 0, s * 0.9], SKIN, 0.004);

    /* ---- chân */
    const hp = S + 'hip', kn = S + 'knee';
    e(hp, [0.08, 0.25, 0.08], [0, -0.19, 0]);
    e(hp, [0.052, 0.185, 0.05], [s * 0.004, -0.2, 0.06]); e(hp, [0.05, 0.18, 0.066], [s * 0.057, -0.21, 0.016], [0, 0, s * 0.05]); e(hp, [0.043, 0.09, 0.048], [-s * 0.043, -0.335, 0.042], [0, 0, -s * 0.12]); // đùi trước: ba bó
    e(hp, [0.05, 0.165, 0.06], [-s * 0.042, -0.13, -0.004], [0, 0, -s * 0.08]);                                                                                                               // đùi trong
    e(hp, [0.042, 0.17, 0.046], [s * 0.032, -0.235, -0.054]); e(hp, [0.04, 0.165, 0.044], [-s * 0.032, -0.235, -0.052]);                                                                      // đùi sau
    cut(hp, [[s * 1.25, 0.0], [s * 0.6, -0.12], [-s * 0.15, -0.25], [-s * 0.75, -0.37]], 0.005);                                                                                              // rãnh chéo dài vắt qua đùi
    for (const a of [0.12, 0.5, 0.95, 1.45]) cut(hp, [[s * (a + 0.25), -0.09], [s * (a + 0.1), -0.22], [s * a * 0.75, -0.37]], 0.0036);
    for (const a of [-0.25, 0.25]) cut(hp, [[PI + a, -0.08], [PI + a * 1.3, -0.22], [PI + a * 1.8, -0.38]], 0.004);
    e(kn, [0.06, 0.075, 0.058], [0, 0.0, 0.0]); e(kn, [0.036, 0.045, 0.024], [0, 0.0, 0.054], undefined, SKIN2);                                                                               // gối
    e(kn, [0.046, 0.23, 0.047], [0, -0.21, 0]); e(kn, [0.045, 0.125, 0.05], [-s * 0.027, -0.14, -0.038], [0, 0, -s * 0.06]); e(kn, [0.041, 0.115, 0.048], [s * 0.03, -0.13, -0.036], [0, 0, s * 0.06]); // bắp chân hai đầu
    e(kn, [0.04, 0.11, 0.032], [0, -0.25, -0.026]); e(kn, [0.026, 0.17, 0.03], [s * 0.022, -0.18, 0.034]); e(kn, [0.014, 0.095, 0.016], [0, -0.345, -0.042], undefined, SKIN2, 0.004);        // cơ dép, cẳng trước, gân gót
    for (const a of [-0.35, 0.75, 1.6]) cut(kn, [[s * a, -0.06], [s * (a + 0.15), -0.17], [s * (a - 0.05), -0.31]], 0.0036);
    cut(kn, [[PI, -0.05], [PI, -0.14], [PI + 0.05, -0.23]], 0.0045);
    for (const q of [-1, 1]) e(kn, [0.012, 0.018, 0.018], [q * 0.038, -0.385, -0.008], undefined, SKIN, 0.003);                                                                                // mắt cá
    e(kn, [0.045, 0.042, 0.05], [0, -0.437, -0.035]); e(kn, [0.054, 0.042, 0.118], [0, -0.434, 0.05], [0.16, 0, 0]);                                                                          // bàn chân trần
    for (let i = 0; i < 5; i++) { const o = s > 0 ? i : 4 - i, x = (i - 2) * 0.0265; e(kn, [o === 0 ? 0.021 : 0.0165, 0.018, 0.036], [x, -0.458, 0.163 - o * 0.01], undefined, SKIN, 0.004); e(kn, [0.01, 0.005, 0.01], [x, -0.444, 0.188 - o * 0.01], undefined, TOOTH, 0); tube(kn, [[x * 0.6, -0.392, 0.045], [x * 0.85, -0.412, 0.1], [x, -0.44, 0.145 - o * 0.01]], () => 0.0055, SKIN2, 6, 5, 0); }
  }

  /* ---- hông: khối cơ liền, trơn như mô hình mẫu */
  lathe('body', [[0.001, -0.165], [0.07, -0.155], [0.125, -0.11], [0.158, -0.04], [0.15, 0.04], [0.142, 0.07], [0.001, 0.075]], 0.76);
  for (const s of [-1, 1]) {
    e('body', [0.086, 0.1, 0.08], [s * 0.074, -0.075, -0.062]); e('body', [0.034, 0.1, 0.045], [s * 0.128, 0.02, 0.02], [0, 0, s * 0.25]);                                                      // mông, mào hông
    cut('body', [[s * 1.1, 0.03], [s * 0.75, -0.03], [s * 0.4, -0.085], [s * 0.14, -0.125]], 0.005);                                                                                          // rãnh bẹn chữ V
  }

  /* ---- đầu: sọ dài hốc hác, không môi, nhe trọn hai hàm răng */
  e('hh', [0.218, 0.245, 0.24], [0, 0.05, -0.02]); e('hh', [0.178, 0.23, 0.19], [0, -0.09, 0.045]); e('hh', [0.158, 0.1, 0.145], [0, -0.245, 0.075]); e('hh', [0.088, 0.055, 0.07], [0, -0.312, 0.13]); // sọ, mặt, hàm vuông, cằm
  for (const s of [-1, 1]) {
    e('hh', [0.034, 0.092, 0.042], [s * 0.128, -0.03, 0.168], [0, s * 0.5, s * (PI / 2 - 0.45)], SKIN, 0.004);                               // gò má cao
    e('hh', [0.034, 0.08, 0.046], [s * 0.076, 0.08, 0.196], [0, s * 0.35, s * (PI / 2 + 0.32)], SKIN, 0.005);                               // gờ mày cau
    e('hh', [0.066, 0.04, 0.03], [s * 0.088, 0.022, 0.205], [0, s * 0.35, s * 0.24], DARK, 0);                                               // hốc mắt tối
    e('hh', [0.043, 0.0125, 0.02], [s * 0.088, 0.016, 0.226], [0, s * 0.35, s * 0.36], GLOW, 0);                                             // mắt hẹp xếch, xanh lục rực sáng
    e('hh', [0.006, 0.0085, 0.006], [s * 0.082, 0.014, 0.245], undefined, DARK, 0);
    tube('hh', [[s * 0.03, 0.05, 0.25], [s * 0.08, 0.062, 0.25], [s * 0.15, 0.1, 0.205]], (t) => 0.013 * (1 - t * 0.6), DARK, 8, 6, 0);       // mí trên sụp giận dữ
    e('hh', [0.017, 0.016, 0.022], [s * 0.026, -0.082, 0.25], undefined, SKIN2, 0.003);                                                      // cánh mũi
    tube('hh', [[s * 0.19, -0.07, 0.0], [s * 0.255, -0.005, -0.01], [s * 0.325, 0.07, -0.045], [s * 0.4, 0.17, -0.1]], (t) => 0.046 * Math.pow(1 - t, 0.7) + 0.003, SKIN, 12, 8, 0.005); // tai dài nhọn
    tube('hh', [[s * 0.225, -0.035, 0.036], [s * 0.285, 0.025, 0.018], [s * 0.345, 0.095, -0.03]], (t) => 0.018 * (1 - t * 0.8), LINE, 8, 6, 0);
  }
  e('hh', [0.026, 0.1, 0.036], [0, -0.005, 0.232], [-0.3, 0, 0]); e('hh', [0.026, 0.026, 0.034], [0, -0.078, 0.266], undefined, SKIN, 0.004); // sống mũi dài, chóp gồ
  // miệng ngoác tận mang tai: nền tối ôm mặt, lợi đỏ, răng trên – dưới khít nhau
  const my = (a) => -0.18 + 0.078 * a * a, MA = 0.98, gap = (a) => 0.056 * Math.sqrt(Math.max(0, 1 - Math.pow(a / MA, 4))) + 0.002;
  strip('hh', DARK, MA, (a) => my(a) + gap(a) + 0.007, (a) => my(a) - gap(a) - 0.007, 0.003);
  strip('hh', GUM, MA * 0.97, (a) => my(a) + gap(a), (a) => my(a) - gap(a), 0.006);
  for (let i = 0; i < 17; i++) {
    const a = ((i - 8) / 8) * MA * 0.92, h = gap(a) * 0.9, w = 0.0268 - Math.abs(i - 8) * 0.0008;
    for (const u of [1, -1]) { const y = my(a) + u * h * 0.5, q = surf('hh', a, y); add('hh', TOOTH, place(new THREE.CylinderGeometry(w * (u > 0 ? 0.42 : 0.55), w * (u > 0 ? 0.55 : 0.42), h * 0.93, 8), [q[0] + Math.sin(a) * (u > 0 ? 0.004 : 0.009), y, q[2] + Math.cos(a) * (u > 0 ? 0.004 : 0.009)], [0, a, 0], [1, 1, 0.75]), 0.002); }
  }
  // thớ cơ má căng quanh miệng
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) cut('hh', [[s * (0.52 + i * 0.17), -0.09 + i * 0.012], [s * (0.66 + i * 0.17), -0.055 + i * 0.014], [s * (0.84 + i * 0.15), -0.01 + i * 0.012]], 0.0036);
    for (let i = 0; i < 3; i++) cut('hh', [[s * (0.35 + i * 0.28), -0.235 + i * 0.022], [s * (0.42 + i * 0.3), -0.262 + i * 0.022]], 0.0036);
    for (let i = 0; i < 3; i++) tube('hh', [surf('hh', s * (0.93 + i * 0.1), -0.05), surf('hh', s * (0.97 + i * 0.1), -0.11), surf('hh', s * (0.92 + i * 0.1), -0.18)].map(([x, y, z]) => [x * 1.05, y, z * 1.05]), (t) => 0.009 - 0.004 * Math.abs(t - 0.5), SKIN2, 8, 6, 0.002); // dải cơ khoé miệng
  }

  /* ---- tóc đen rối dài tới cằm, rẽ giữa, vài lọn rủ chéo trước mắt */
  e('hh', [0.236, 0.2, 0.246], [0, 0.108, -0.045], [-0.28, 0, 0], HAIR, 0.004);
  // lọn tóc: đi từ đỉnh đầu (góc a0) ôm sọ rồi buông xuống độ cao y1 ở góc a1; out: độ phồng, w: bề dày
  const lock = (a0, a1, y1, out, w, col = HAIR) => {
    const P = [], N = 7, R = 0.262 + out, T = Math.max(0.25, Math.min(1, (0.31 - y1) / 0.3)) * PI / 2;
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = a0 + (a1 - a0) * Math.pow(t, 0.8), th = Math.min(1, t * 2) * T, k = Math.max(0, t * 2 - 1);
      const r = R * Math.sin(Math.max(0.16, th)) * (1 + 0.1 * Math.sin(k * PI) - 0.1 * k * k), y0 = 0.045 + R * Math.cos(th);
      P.push([Math.sin(a) * r, y0 + (y1 - y0) * k, Math.cos(a) * r * 1.02 - 0.02 - 0.02 * (1 - t)]);
    }
    tube('hh', P, (t) => w * Math.min(1, 0.45 + t * 2.2) * (1 - Math.pow(t, 2.4) * 0.97), col, 18, 7, 0.004);
  };
  for (let i = 0; i < 15; i++) { const a = 1.75 + (i / 14) * (PI * 2 - 3.5), j = ((i * 7) % 5) / 5; lock(a, a + (j - 0.4) * 0.3, -0.18 - j * 0.16, -0.004 + j * 0.018, 0.04, i % 3 ? HAIR : HAIR2); }                  // gáy
  for (let i = 0; i < 12; i++) { const a = 1.5 + (i / 11) * (PI * 2 - 3.0), j = ((i * 5) % 7) / 7; lock(a, a + (j - 0.5) * 0.7, -0.02 - j * 0.2, 0.018 + j * 0.035, 0.024, i % 2 ? HAIR : HAIR2); }                  // lớp ngoài so le
  for (const s of [-1, 1]) {
    lock(s * 0.5, s * 1.32, -0.1, 0.0, 0.034); lock(s * 0.15, s * 1.05, -0.3, 0.004, 0.032); lock(s * 0.1, s * 0.86, -0.2, 0.018, 0.024, HAIR2); lock(s * 0.35, s * 1.2, -0.36, 0.014, 0.024); // hai mái ôm mặt
    lock(s * 0.05, s * 0.7, -0.09, 0.028, 0.02); lock(s * 0.3, s * 1.42, -0.02, 0.04, 0.02, HAIR2); lock(s * 0.8, s * 1.75, -0.16, 0.034, 0.02);
  }
  lock(-0.12, 0.36, -0.02, 0.026, 0.017); lock(0.15, -0.2, -0.05, 0.036, 0.015); lock(-0.3, -0.5, -0.17, 0.034, 0.018); lock(0.02, 0.06, 0.07, 0.022, 0.017, HAIR2); lock(0.35, 0.58, -0.13, 0.036, 0.015); lock(-0.1, -0.36, 0.05, 0.03, 0.014); // lọn rủ trước mặt

  const out = [];
  for (const { slot, col, list } of bag.values()) out.push({ slot, col, geo: merge(list) });
  for (const [slot, list] of hulls) out.push({ slot, line: true, geo: merge(list.map(([g, t]) => merge([g], t))) });
  const K = 0.74, small = new THREE.Matrix4().makeTranslation(0, -0.2 + 0.27 * K, 0).multiply(new THREE.Matrix4().makeScale(K, K, K)); // đầu nhỏ lại quanh cổ: thân trông cao lớn hơn
  for (const q of out) if (q.slot === 'hh') q.geo.applyMatrix4(small);
  return out;
}

// dựng sẵn lúc rảnh (khi có Eren trong trận) để lúc biến hình không bị khựng
export function warmAttackTitan() {
  if (model) return;
  const go = () => { if (!model) model = build(); };
  if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 600);
}
// gắn mô hình vào khung xương của nhân vật (k: bộ công cụ của costumes.js)
export function attackTitan(k) {
  if (!model) model = build();
  const slots = { tp: k.tp, body: k.body, hh: k.hh, Lsh: k.L.sh, Lel: k.L.el, Lhand: k.L.hand, Rsh: k.R.sh, Rel: k.R.el, Rhand: k.R.hand, Lhip: k.LL.hip, Lknee: k.LL.knee, Rhip: k.LR.hip, Rknee: k.LR.knee };
  if (!lineMat) lineMat = new THREE.MeshBasicMaterial({ color: 0x32160e, side: THREE.BackSide });
  for (const q of model) {
    const m = new THREE.Mesh(q.geo, q.line ? lineMat : matOf(q.col, q.slot));
    if (q.line) m.userData.outline = true; else m.castShadow = q.col !== GLOW && q.col !== LINE;
    slots[q.slot].add(m);
  }
}
