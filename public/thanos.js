// Thanos (dựng theo ảnh mẫu): da tím xanh nhạt, đầu trọc gờ mày nặng, hàm bạnh dài xẻ rãnh dọc; áo giáp vải xanh than, yếm cổ vàng hình chữ Y có cổ đứng,
// đai đen viền vàng gãy góc, tà áo xanh hai bên hông, quần đen có gân dọc, giáp gối vàng, bốt đen; tay trần cơ bắp, tay trái đeo Găng Tay Vô Cực (khi gauntlet).
// Dùng chung cho boss Thanos và nhân vật obrakhan / obrakhancore. fighter.stones: sáu viên đá (character.js cho nhấp nháy)
import * as THREE from 'three';
import { geo, put, outlineMat, canvasTex } from './gfx.js';
import { Kit, emit, taper, mat4 } from './sculpt.js';

const SK = '#8182b8', SKD = '#474474', SKL = '#a2a2d2', GO = '#c79a3c', GO2 = '#8c6420', GO3 = '#f0d07c', BL = '#2c3c74', BLD = '#161f42', BK = '#2b282c', BKD = '#121014', BT = '#1f1c22';
const PI = Math.PI, both = (fn) => [-1, 1].forEach(fn), g1 = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)), sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- vật liệu: bóng chuyển mềm để thấy khối cơ và nếp mặt (toon thường chỉ có 3 nấc)
let ramp; const mats = {};
const soft = () => { if (!ramp) { ramp = new THREE.DataTexture(new Uint8Array([92, 128, 170, 208, 236, 255, 255, 255]), 8, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true; } return ramp; };
const mat = (name, color, o = {}) => mats[name] || (mats[name] = new THREE.MeshToonMaterial({ color, gradientMap: soft(), ...o }));
const weave = () => canvasTex(64, 64, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(8,12,40,0.34)'; g.lineWidth = 2.4; for (let i = -64; i < 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); } g.strokeStyle = 'rgba(200,215,255,0.16)'; for (let i = 0; i < 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i - 64, 64); g.stroke(); } }, 9);
const ribs = () => canvasTex(64, 8, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 8); for (let i = 0; i < 64; i += 8) { g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(i, 0, 2.5, 8); g.fillStyle = 'rgba(255,240,230,0.18)'; g.fillRect(i + 4, 0, 1.5, 8); } }, 5);
const MATS = () => ({ skin: mat('skin', SK), skd: mat('skd', SKD), blue: mats.blue || mat('blue', BL, { map: weave() }), blued: mat('blued', BLD), blue2: mats.blue2 || mat('blue2', BL, { map: mats.blue.map, side: THREE.DoubleSide }), gold: mat('gold', GO, { emissive: '#1c1000' }), gold2: mat('gold2', GO2), gold3: mat('gold3', GO3, { emissive: '#2a1a00' }), goldS: mat('goldS', GO, { emissive: '#1c1000', side: THREE.DoubleSide }), pants: mats.pants || mat('pants', BK, { map: ribs() }), black: mat('black', BKD, { side: THREE.DoubleSide }), boot: mat('boot', BT), trim: mat('trim', '#6a6772'), mus: mat('mus', '#62629a') });

/* ---- mặt cong theo các lát ngang: secs = [y, nửa rộng, sâu trước, sâu sau, độ vuông] xếp từ trên xuống */
class Surf {
  constructor(secs) { this.s = secs; }
  ev(y) {
    const S = this.s; let i = 0; while (i < S.length - 2 && y < S[i + 1][0]) i++;
    const a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)], h = c[0] - b[0], t = Math.min(1, Math.max(0, (y - b[0]) / h)), t2 = t * t, t3 = t2 * t;
    return [1, 2, 3, 4].map((k) => { const B = b[k] === undefined ? 2 : b[k], C = c[k] === undefined ? 2 : c[k], A = a[k] === undefined ? 2 : a[k], D = d[k] === undefined ? 2 : d[k], m0 = c[0] === a[0] ? 0 : (C - A) / (c[0] - a[0]) * h, m1 = d[0] === b[0] ? 0 : (D - B) / (d[0] - b[0]) * h; return (2 * t3 - 3 * t2 + 1) * B + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * C + (t3 - t2) * m1; });
  }
  at(a, y, off = 0) { const [w, f, b, n] = this.ev(y), e = 2 / n, s = Math.sin(a), c = Math.cos(a), hd = (f + b) / 2; return [Math.sign(s) * Math.pow(Math.abs(s), e) * (Math.max(0, w) + off), y, (f - b) / 2 + Math.sign(c) * Math.pow(Math.abs(c), e) * (Math.max(0, hd) + off)]; }
  // cả khối kín; sub: số đoạn giữa hai lát; warp(p): nặn thêm
  mesh(N = 28, sub = 3, warp) {
    const S = this.s, ys = []; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < sub; j++) ys.push(S[i][0] + (S[i + 1][0] - S[i][0]) * j / sub); ys.push(S[S.length - 1][0]);
    return grid(ys.length - 1, N, (r, c) => { const p = this.at((c / N) * PI * 2 + PI, ys[r]); return warp ? warp(p) : p; }, true);
  }
  // mảnh áp lên mặt: rows = [y, góc trái, góc phải]
  patch(rows, off, N = 18, sub = 3) {
    if (rows[0][0] < rows[rows.length - 1][0]) rows = [...rows].reverse(); // luôn từ trên xuống để mặt quay ra ngoài
    const R = []; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < sub; j++) R.push(rows[i].map((v, k) => v + (rows[i + 1][k] - v) * j / sub)); R.push(rows[rows.length - 1]);
    return grid(R.length - 1, N, (r, c) => this.at(R[r][1] + (R[r][2] - R[r][1]) * c / N, R[r][0], typeof off === 'function' ? off(r / (R.length - 1), c / N) : off));
  }
  // đường nẹp dọc theo các điểm (góc, y)
  line(pts, r, off, rad = 5) { const P = []; for (let i = 0; i < pts.length - 1; i++) { const n = Math.max(1, Math.ceil(Math.abs(pts[i + 1][0] - pts[i][0]) / 0.16)); for (let j = 0; j < n; j++) P.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * j / n, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * j / n]); } P.push(pts[pts.length - 1]); return seg(P.map(([a, y]) => this.at(a, y, off)), r, rad); }
}
function grid(R, C, f, wrap) {
  const pos = [], uv = [], idx = []; for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) { pos.push(...f(r, c)); uv.push(c / C, 1 - r / R); if (r < R && c < C) { const k = r * (C + 1) + c; idx.push(k, k + C + 1, k + 1, k + 1, k + C + 1, k + C + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (wrap) { const n = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let r = 0; r <= R; r++) { const a = r * (C + 1), b = a + C; v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
  return g;
}
// ống gãy góc qua các điểm (giữ góc sắc)
function seg(P, r, rad = 5) {
  const V = P.map((p) => new THREE.Vector3(...p)), t = new THREE.Vector3(), up = new THREE.Vector3(), sd = new THREE.Vector3();
  return grid(V.length - 1, rad, (i, j) => { t.subVectors(V[Math.min(V.length - 1, i + 1)], V[Math.max(0, i - 1)]).normalize(); up.set(V[i].x, 0, V[i].z).normalize(); sd.crossVectors(t, up).normalize(); up.crossVectors(sd, t).normalize(); const a = -(j / rad) * PI * 2; return [V[i].x + (up.x * Math.cos(a) + sd.x * Math.sin(a)) * r, V[i].y + (up.y * Math.cos(a) + sd.y * Math.sin(a)) * r, V[i].z + (up.z * Math.cos(a) + sd.z * Math.sin(a)) * r]; }, true);
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);

/* ---------------------------------------------------------------- ĐẦU: một khối nặn liền, trục +z là mặt */
const HEAD = new Surf([[0.3, 0, 0.0, 0.03], [0.292, 0.07, 0.075, 0.09], [0.272, 0.122, 0.128, 0.142], [0.23, 0.178, 0.18, 0.2], [0.17, 0.22, 0.213, 0.24], [0.1, 0.241, 0.228, 0.258], [0.03, 0.246, 0.226, 0.258], [-0.05, 0.24, 0.224, 0.236, 2.05], [-0.12, 0.231, 0.226, 0.2, 2.15], [-0.19, 0.22, 0.23, 0.155, 2.3], [-0.25, 0.203, 0.231, 0.115, 2.4], [-0.3, 0.178, 0.222, 0.075, 2.4], [-0.335, 0.14, 0.196, 0.03, 2.3], [-0.354, 0.09, 0.158, -0.02, 2.1], [-0.362, 0, 0.1, -0.1]]);
const lipY = (ax) => -0.147 - ax * ax * 0.55; // miệng rộng, khoé hơi trễ
const browY = (ax) => 0.058 + sm(0.02, 0.13, ax) * 0.034 - sm(0.14, 0.21, ax) * 0.03;
// trả về [nhô ra, độ tối]
function relief(x, y) {
  const ax = Math.abs(x); let d = 0, k = 0; const cut = (v, dark) => { d -= v; k += dark === undefined ? v * 95 : dark; };
  // gờ mày nặng, rãnh cau giữa trán
  d += 0.026 * g1(y, browY(ax), 0.022) * (1 - sm(0.165, 0.22, ax)); d += 0.01 * g1(ax, 0, 0.03) * g1(y, 0.07, 0.03);
  cut(0.008 * g1(ax, 0.017 + (y - 0.07) * 0.12, 0.0045) * sm(0.028, 0.05, y) * (1 - sm(0.09, 0.115, y)));
  // hốc mắt sâu
  cut(0.034 * Math.exp(-(((ax - 0.086) / 0.05) ** 2)) * g1(y, 0.018, 0.021), 0.62 * g1(ax, 0.084, 0.05) * g1(y, 0.026, 0.019));
  // sống mũi gãy, đầu mũi và cánh mũi bè
  const nz = sm(-0.105, -0.075, y) * (1 - sm(0.03, 0.075, y)), u = Math.min(1, Math.max(0, (0.05 - y) / 0.12));
  d += (0.02 + 0.036 * u) * g1(ax, 0, 0.021 + 0.012 * u) * nz; d += 0.018 * g1(ax, 0, 0.027) * g1(y, -0.068, 0.022); d += 0.026 * g1(ax, 0.04, 0.0165) * g1(y, -0.074, 0.018);
  k += 0.85 * g1(ax, 0.022, 0.0125) * g1(y, -0.098, 0.0065); k += 0.32 * g1(ax, 0.03, 0.04) * g1(y, -0.107, 0.008); cut(0.007 * g1(Math.hypot(ax - 0.036, (y + 0.074) * 1.05), 0.032, 0.006) * sm(0.045, 0.058, ax), 0.4 * g1(Math.hypot(ax - 0.036, (y + 0.074) * 1.05), 0.03, 0.006) * sm(0.048, 0.058, ax));
  // gò má, hõm má
  d += 0.017 * g1(ax, 0.145, 0.045) * g1(y, -0.035, 0.034); d -= 0.013 * g1(ax, 0.165, 0.032) * g1(y, -0.135, 0.05);
  // nếp mũi – má chạy vòng qua khoé miệng, má xệ phía ngoài
  const fx = 0.058 + sm(-0.07, -0.16, y) * 0.062 - sm(-0.17, -0.235, y) * 0.016, fw = sm(-0.24, -0.2, y) * (1 - sm(-0.082, -0.062, y));
  cut(0.009 * g1(ax, fx, 0.0075) * fw, 0.55 * g1(ax, fx, 0.007) * fw); d += 0.01 * g1(ax, fx + 0.024, 0.017) * fw;
  // miệng: khối môi nhô, đường môi, môi dưới dày, rãnh dưới môi
  d += 0.016 * g1(ax, 0, 0.08) * g1(y, -0.147, 0.044); const L = lipY(ax), lw = 1 - sm(0.082, 0.1, ax);
  cut(0.013 * g1(y, L, 0.0048) * lw, 0.85 * g1(y, L, 0.0042) * lw); d += 0.008 * g1(y, L + 0.013, 0.008) * lw; d += 0.013 * g1(y, L - 0.017, 0.0095) * (1 - sm(0.055, 0.085, ax)); k += 0.13 * (g1(y, L - 0.014, 0.012) + g1(y, L + 0.01, 0.008)) * lw;
  cut(0.014 * g1(y, -0.192 - ax * 0.12, 0.0105) * (1 - sm(0.045, 0.085, ax)), 0.34 * g1(y, -0.19 - ax * 0.12, 0.011) * (1 - sm(0.045, 0.09, ax)));
  k += 0.3 * g1(ax, 0.094, 0.01) * g1(y, -0.168, 0.012); cut(0.004 * g1(ax, 0, 0.006) * g1(y, -0.123, 0.012), 0.16 * g1(ax, 0, 0.006) * g1(y, -0.122, 0.012)); // khoé miệng, nhân trung
  // cằm to xẻ các rãnh dọc
  d += 0.017 * g1(ax, 0, 0.12) * g1(y, -0.265, 0.05); const cf = sm(-0.198, -0.226, y) * (1 - sm(0.125, 0.168, ax)) * (1 - sm(-0.335, -0.36, y)), wob = x + Math.sin(y * 42 + ax * 30) * 0.0022, gr = Math.pow(Math.abs(Math.cos((wob / 0.0268) * PI)), 9);
  cut(0.0105 * gr * cf, 0.6 * gr * cf); { const j = sm(-0.15, -0.19, y) * (1 - sm(-0.3, -0.335, y)) * sm(0.135, 0.15, ax) * (1 - sm(0.19, 0.205, ax)), q = Math.pow(Math.abs(Math.cos(((ax + (y + 0.24) * 0.35) / 0.026) * PI)), 10); cut(0.005 * q * j, 0.3 * q * j); }
  // nếp trán, quầng mắt, vết nhăn đuôi mắt và má
  for (const [yy, w, s] of [[0.118, 0.1, 1], [0.143, 0.115, 0.9], [0.168, 0.1, 0.65], [0.192, 0.07, 0.4]]) { const q = g1(y, yy + 0.012 * Math.cos(ax * 26) - ax * 0.05, 0.0042) * (1 - sm(w * 0.65, w, ax)) * s; cut(0.0048 * q, 0.36 * q); }
  for (const [r, s] of [[0.036, 1], [0.047, 0.6]]) { const q = g1(Math.hypot((ax - 0.086) * 0.72, y - 0.014), r, 0.0042) * (1 - sm(-0.012, 0.004, y)) * s; cut(0.0045 * q, 0.38 * q); }
  for (const [x0, y0, x1, y1] of [[0.138, 0.018, 0.182, 0.03], [0.138, 0.008, 0.184, 0.004], [0.136, -0.002, 0.178, -0.022], [0.1, -0.055, 0.168, -0.12], [0.125, -0.05, 0.186, -0.1], [0.135, -0.1, 0.17, -0.175], [0.06, 0.1, 0.13, 0.125]]) {
    const dx = x1 - x0, dy = y1 - y0, t = Math.min(1, Math.max(0, ((ax - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))), q = g1(Math.hypot(ax - x0 - dx * t, y - y0 - dy * t), 0, 0.004) * Math.sin(PI * (0.12 + 0.8 * t)); cut(0.0035 * q, 0.3 * q);
  }
  return [d, Math.min(1, Math.max(0, k))];
}
function headGeom(cols, rows, color) {
  return geo('thHead' + cols, () => {
    const base = new THREE.Color(SK), dark = new THREE.Color(SKD).lerp(new THREE.Color('#2c2250'), 0.45), lite = new THREE.Color(SKL), c = new THREE.Color(), col = [], y1 = 0.3, y0 = -0.362;
    const g = grid(rows, cols, (r, i) => {
      const f = (i / cols) * PI * 2 - PI, a = f - 0.55 * Math.sin(f), q = r / rows, y = y1 + (y0 - y1) * (0.5 - 0.5 * Math.cos(PI * (0.72 * q + 0.14 + 0))  - (0.5 - 0.5 * Math.cos(PI * 0.14))) / (0.5 * Math.cos(PI * 0.14) - 0.5 * Math.cos(PI * 0.86)), p = HEAD.at(a, y), ft = sm(0.05, 0.4, Math.cos(a));
      const [d, k] = ft > 0 ? relief(p[0], y) : [0, 0], nx = Math.sin(a) * 0.45; p[0] += nx * d * ft; p[2] += d * ft;
      if (color) { c.copy(base).lerp(lite, Math.min(0.5, Math.max(0, d * 16)) * ft).lerp(dark, Math.min(0.9, k) * ft); col.push(c.r, c.g, c.b); }
      return p;
    }, true);
    if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  });
}
function head(k) {
  const F = k.fighter, hh = k.hh; F.head.scale.setScalar(0.52); F.head.position.y = 0.745; F.head.children[0].visible = false;
  const m = new THREE.Mesh(headGeom(190, 170, true), mats.face || (mats.face = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: soft() }))); m.castShadow = true; hh.add(m);
  const o = new THREE.Mesh(headGeom(56, 44, false), outlineMat); o.scale.setScalar(1.025); o.userData.outline = true; m.add(o);
  const lit = (par, g, c, x = 0, y = 0, z = 0) => put(par, new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c })), x, y, z), lid = mat('lid', '#7d74b0', { side: THREE.DoubleSide });
  both((s) => { // mắt nhỏ sâu, mí trên sụp nặng
    const e = put(hh, new THREE.Group(), s * 0.084, 0.02, 0.196, 0.02, s * 0.2, 0);
    lit(e, geo('thEye', () => ball(0.027, 18, 14)), '#b9bbd0').scale.set(1.3, 0.92, 0.9);
    lit(e, geo('thIris', () => new THREE.CircleGeometry(0.0125, 20)), '#24406e', -s * 0.001, -0.0005, 0.0252); lit(e, geo('thIris2', () => new THREE.CircleGeometry(0.0095, 20)), '#5f9ad0', -s * 0.001, -0.0005, 0.0257); lit(e, geo('thPup', () => new THREE.CircleGeometry(0.005, 16)), '#07070e', -s * 0.001, -0.0005, 0.0262); lit(e, geo('thGl', () => new THREE.CircleGeometry(0.0022, 10)), '#ffffff', 0.004, 0.004, 0.0266);
    const up = put(e, new THREE.Mesh(geo('thLid', () => new THREE.SphereGeometry(0.0305, 20, 10, 0, PI * 2, 0, PI / 2)), lid), 0, 0.0045, 0, -0.06, 0, s * 0.2); up.scale.set(1.32, 0.95, 0.95);
    const lo = put(e, new THREE.Mesh(geo('thLid', () => null), lid), 0, -0.0085, 0, PI + 0.12, 0, -s * 0.06); lo.scale.set(1.3, 0.9, 0.93);
    // tai
    const er = put(hh, new THREE.Group(), s * 0.243, -0.01, -0.02, 0, s * 0.25, -s * 0.08), P = (g, mt, x, y, z, sx, sy, sz) => { const q = put(er, new THREE.Mesh(g, mt), x, y, z); q.scale.set(sx, sy, sz); q.castShadow = true; return q; };
    P(geo('thEar', () => ball(0.05, 16, 12)), mat('skin'), 0, 0, 0, 0.5, 1.28, 0.85); P(geo('thEar', () => null), mat('earIn', '#625f96'), s * 0.01, 0.002, 0.006, 0.34, 0.78, 0.46); P(geo('thHelix', () => new THREE.TorusGeometry(0.038, 0.0115, 8, 26)), mat('skin'), s * 0.018, 0.006, -0.001, 1, 1.4, 1).rotation.y = PI / 2; P(geo('thEar', () => null), mat('skin'), s * 0.006, -0.056, 0.008, 0.34, 0.32, 0.36);
  });
}

/* ---------------------------------------------------------------- THÂN */
const CHEST = new Surf([[0.63, 0.13, 0.075, 0.1], [0.59, 0.215, 0.11, 0.135], [0.545, 0.268, 0.142, 0.16], [0.48, 0.3, 0.178, 0.18, 2.3], [0.41, 0.297, 0.192, 0.178, 2.35], [0.33, 0.268, 0.178, 0.162, 2.25], [0.25, 0.225, 0.156, 0.146], [0.17, 0.203, 0.147, 0.138], [0.08, 0.19, 0.142, 0.134], [0.0, 0.185, 0.138, 0.132], [-0.04, 0.183, 0.134, 0.13]]);
const HIPS = new Surf([[0.13, 0.194, 0.147, 0.14], [0.05, 0.192, 0.145, 0.138], [-0.02, 0.196, 0.14, 0.142], [-0.09, 0.2, 0.13, 0.142], [-0.15, 0.17, 0.115, 0.125], [-0.2, 0.09, 0.085, 0.09], [-0.225, 0, 0.0, 0.0]]);
const COAT = new Surf([[0.04, 0.202, 0.152, 0.146], [0.0, 0.212, 0.157, 0.152], [-0.06, 0.252, 0.178, 0.18], [-0.2, 0.284, 0.195, 0.205], [-0.34, 0.304, 0.21, 0.228], [-0.42, 0.312, 0.215, 0.235]]);
function torso(k) {
  const pecs = (p) => { const f = sm(0.02, 0.1, p[2]), b = sm(-0.02, -0.1, p[2]), ax = Math.abs(p[0]); p[2] += f * (0.024 * g1(ax, 0.125, 0.085) * g1(p[1], 0.435, 0.07) - 0.01 * g1(ax, 0, 0.018) * g1(p[1], 0.42, 0.1) + 0.006 * g1(ax, 0.055, 0.03) * (g1(p[1], 0.06, 0.03) + g1(p[1], 0.15, 0.03))); p[2] -= b * 0.02 * g1(ax, 0.13, 0.07) * g1(p[1], 0.42, 0.12) - b * 0.012 * g1(ax, 0, 0.025); return p; };
  k.add('blue', CHEST.mesh(44, 4, pecs));
  // cổ to, cơ thang
  k.add('skin', new Surf([[0.8, 0, 0, 0], [0.78, 0.09, 0.075, 0.1], [0.7, 0.108, 0.095, 0.118], [0.64, 0.125, 0.1, 0.125], [0.59, 0.16, 0.105, 0.13]]).mesh(24, 3));
}
function trimTorso(k) {
  const sh = (rows, off, m, N) => k.add(m, CHEST.patch(rows, off, N));
  // đường ráp: vòng cung dưới ngực, hai đường dọc bụng, các đường chéo
  k.add('blued', CHEST.line([[-1.5, 0.1], [-1.15, 0.17], [-0.8, 0.225], [-0.42, 0.262], [0, 0.276], [0.42, 0.262], [0.8, 0.225], [1.15, 0.17], [1.5, 0.1]], 0.0085, 0.001));
  both((s) => { k.add('blued', CHEST.line([[s * 0.42, 0.25], [s * 0.36, 0.13], [s * 0.4, 0.03]], 0.0035, 0.002)); k.add('blued', CHEST.line([[s * 0.5, 0.31], [s * 0.95, 0.35], [s * 1.35, 0.42]], 0.0035, 0.012)); k.add('blued', CHEST.line([[s * 0.72, 0.27], [s * 1.1, 0.3], [s * 1.5, 0.35]], 0.0035, 0.006)); k.add('blued', CHEST.line([[s * 2.5, 0.5], [s * 2.65, 0.3], [s * 2.6, 0.05]], 0.0035, 0.004)); });
  // da đen ôm hõm vai, viền bạc mảnh
  both((s) => { const R = [[0.575, s * 0.86, s * 2.2], [0.52, s * 0.82, s * 2.2], [0.45, s * 0.86, s * 2.14], [0.37, s * 1.02, s * 2.0], [0.3, s * 1.35, s * 1.75]]; if (s < 0) R.forEach((r) => { const t = r[1]; r[1] = r[2]; r[2] = t; }); sh(R, 0.014, 'black', 12); k.add('trim', CHEST.line([[s * 0.86, 0.555], [s * 0.82, 0.52], [s * 0.86, 0.45], [s * 1.02, 0.37], [s * 1.35, 0.3], [s * 1.75, 0.3], [s * 2.0, 0.37], [s * 2.14, 0.45], [s * 2.2, 0.55]], 0.0045, 0.017)); });
  // yếm vàng chữ Y: lưỡi giữa ngực loe dần lên hai vai, trùm ra sau lưng
  const Y = [[0.352, 0.17], [0.4, 0.195], [0.445, 0.235], [0.475, 0.36], [0.5, 0.62], [0.522, 0.92], [0.548, 1.12], [0.578, 1.3], [0.606, 1.5], [0.628, 1.6]], rows = Y.map(([y, a]) => [y, -a, a]), off = (r) => 0.024 - 0.008 * Math.max(0, r - 0.6);
  sh(Y.map(([y, a], i) => [y - (i ? 0.007 : 0.012), -a - 0.035, a + 0.035]), 0.014, 'black', 40); sh(rows, off, 'gold', 40);
  both((s) => { k.add('gold3', CHEST.line(Y.map(([y, a]) => [s * a, y]), 0.0055, 0.022)); k.add('gold2', CHEST.line([[s * 0.075, 0.375], [s * 0.095, 0.47], [s * 0.2, 0.53], [s * 0.3, 0.6]], 0.0032, 0.025)); k.add('gold3', CHEST.line([[s * 0.62, 0.6], [s * 0.66, 0.565], [s * 0.86, 0.55], [s * 1.1, 0.565]], 0.004, 0.022)); });
  k.add('gold3', CHEST.line([[-0.17, 0.352], [0.17, 0.352]], 0.0065, 0.022)); k.add('gold3', CHEST.line([[-0.05, 0.553], [0, 0.545], [0.05, 0.553]], 0.004, 0.024));
  k.add('gold', CHEST.patch([[0.628, 1.6, 2 * PI - 1.6], [0.6, 1.62, 2 * PI - 1.62], [0.57, 1.9, 2 * PI - 1.9], [0.54, 2.4, 2 * PI - 2.4], [0.5, 2.8, 2 * PI - 2.8]], 0.018, 30)); k.add('gold3', CHEST.line([[1.6, 0.605], [1.9, 0.57], [2.4, 0.54], [2.8, 0.5], [2 * PI - 2.8, 0.5], [2 * PI - 2.4, 0.54], [2 * PI - 1.9, 0.57], [2 * PI - 1.6, 0.605]], 0.005, 0.018));
  // cổ đứng hở phía trước, hai cánh loe sát hàm, mặt trong đen
  const A0 = 0.62, ang = (c) => A0 + (2 * PI - 2 * A0) * c, top = (c) => { const e = Math.min(c, 1 - c); return 0.105 + 0.05 * sm(0.0, 0.1, e) - 0.02 * sm(0.22, 0.5, e); };
  const wall = (o) => (r, c) => { const t = r / 6, q = c / 40, a = ang(q), lean = 0.03 + 0.03 * t; return [Math.sin(a) * (0.128 + lean * t * 1.4 + o), 0.6 + top(q) * (1 - 0), -0.012 + Math.cos(a) * (0.112 + lean * t + o)].map((v, i) => (i === 1 ? 0.6 + top(q) * t : v)); };
  k.add('goldS', grid(6, 40, wall(0.012))); k.add('black', grid(6, 40, wall(0.0))); k.add('gold3', seg(Array.from({ length: 41 }, (_, c) => wall(0.006)(6, c)), 0.0085, 6)); for (const c of [0, 40]) k.add('gold3', seg([0, 1, 2, 3, 4, 5, 6].map((r) => wall(0.006)(r, c)), 0.008, 6)).add('gold3', ball(0.0105, 8, 6), mat4(...wall(0.008)(3.4, c)));
  k.add('gold2', seg(Array.from({ length: 41 }, (_, c) => wall(0.013)(3.4, c)), 0.003, 5));
}
function hips(k) {
  k.add('pants', new Surf([[0.1, 0.15, 0.11, 0.11], ...HIPS.s.slice(1)]).mesh(32, 3));
}
function trimHips(k) {
  // đai đen, hai nẹp vàng gãy góc chạy vòng quanh
  k.add('black', HIPS.patch([[0.112, 0, 2 * PI], [0.05, 0, 2 * PI], [0.0, 0, 2 * PI]], 0.01, 40));
  const ring = (pts, r) => { const f = [...pts, ...pts.slice(0, -1).reverse().map(([a, y]) => [2 * PI - a, y])]; k.add('gold', HIPS.line(f, r, 0.016, 6)); k.add('gold3', HIPS.line(f, r * 0.45, 0.016 + r * 0.8, 5)); };
  ring([[0, 0.083], [0.27, 0.083], [0.36, 0.097], [0.42, 0.112], [0.74, 0.112], [0.84, 0.098], [PI, 0.098]], 0.0105); ring([[0, 0.016], [0.2, 0.016], [0.33, 0.002], [0.44, -0.012], [0.58, 0.004], [0.72, 0.012], [PI, 0.01]], 0.0105);
  both((s) => { k.add('gold', HIPS.patch(s > 0 ? [[0.112, 0.42, 0.74], [0.096, 0.44, 0.73], [0.083, 0.5, 0.68]] : [[0.112, -0.74, -0.42], [0.096, -0.73, -0.44], [0.083, -0.68, -0.5]], 0.018, 6)); k.add('gold', HIPS.line([[s * 0.36, 0.09], [s * 0.52, 0.05], [s * 0.36, 0.006]], 0.0055, 0.014)); k.add('gold', HIPS.line([[s * 0.92, 0.09], [s * 0.76, 0.05], [s * 0.92, 0.014]], 0.0055, 0.014)); });
  // tà áo xanh hai bên hông vát chéo xuống sau, xẻ giữa lưng
  both((s) => {
    const R = [[0.015, 0.88, 3.08], [-0.07, 0.98, 3.0], [-0.17, 1.14, 2.92], [-0.27, 1.34, 2.82], [-0.36, 1.58, 2.6], [-0.405, 1.78, 2.2]], q = R.map(([y, a, b]) => (s > 0 ? [y, a, b] : [y, -b, -a]));
    k.add('blue2', COAT.patch(q, 0.004, 16)); k.add('blued', COAT.line(R.map(([y, a]) => [s * a, y]), 0.006, 0.004)); k.add('blued', COAT.line([...R.map(([y, , b]) => [s * b, y]).reverse()], 0.006, 0.004)); k.add('blued', COAT.line([[s * 1.78, -0.405], [s * 2.2, -0.405]], 0.006, 0.004)); k.add('blued', COAT.line([[s * 1.55, 0.0], [s * 1.62, -0.1], [s * 1.85, -0.38]], 0.0035, 0.006));
  });
}

/* ---------------------------------------------------------------- TAY */
const UP = (s) => new Surf([[0.115, 0, 0, 0.0], [0.103, 0.05, 0.055, 0.055], [0.07, 0.09, 0.095, 0.095], [0.015, 0.119, 0.12, 0.12], [-0.05, 0.127, 0.123, 0.123], [-0.11, 0.115, 0.11, 0.118], [-0.155, 0.1, 0.105, 0.112], [-0.21, 0.1, 0.118, 0.106], [-0.26, 0.094, 0.11, 0.098], [-0.31, 0.08, 0.083, 0.088], [-0.35, 0.068, 0.062, 0.075], [-0.38, 0, 0, 0]]);
const FO = new Surf([[0.075, 0, 0, 0], [0.055, 0.052, 0.05, 0.056], [0.01, 0.083, 0.08, 0.082], [-0.05, 0.099, 0.095, 0.09], [-0.11, 0.1, 0.094, 0.088], [-0.18, 0.084, 0.08, 0.076], [-0.25, 0.066, 0.064, 0.062], [-0.31, 0.058, 0.06, 0.058], [-0.345, 0, 0, 0]]);
function upper(k, s) {
  k.add('skin', UP().mesh(28, 3, (p) => { const o = p[0] * s, a = Math.atan2(p[0] * s, p[2]); const dl = g1(p[1], -0.125 + 0.03 * Math.cos(a * 2), 0.018); p[0] *= 1 - 0.1 * dl; p[2] *= 1 - 0.1 * dl; // rãnh dưới cơ vai
    if (p[1] > -0.13 && o > 0) { const st = 0.045 * Math.pow(Math.abs(Math.sin(a * 2.5)), 6) * sm(-0.13, -0.05, p[1]) * (1 - sm(0.05, 0.1, p[1])); p[0] *= 1 - st; p[2] *= 1 - st; }
    if (p[1] < -0.14) { const t = 0.1 * g1(Math.abs(Math.abs(a) - 1.45), 0, 0.22) * sm(-0.14, -0.19, p[1]) * (1 - sm(-0.27, -0.33, p[1])); p[0] *= 1 - t; p[2] *= 1 - t; } return p; }));
  k.add('skin', ball(0.036, 10, 8), mat4(-s * 0.02, -0.33, -0.055)); // cùi chỏ
}
// nét khắc cơ: rãnh dưới cơ vai, rãnh giữa nhị đầu và tam đầu
function upperTrim(k, s) {
  const S = UP(); k.add('mus', S.line(Array.from({ length: 17 }, (_, i) => { const a = -2 + i * 0.25; return [a * s, -0.125 + 0.03 * Math.cos(a * 2)]; }), 0.0035, -0.0125));
  both((q) => k.add('mus', S.line([[q * 1.45, -0.17], [q * 1.45, -0.21], [q * 1.4, -0.25], [q * 1.3, -0.285]], 0.003, -0.009)));
}
function fore(k, s) { k.add('skin', FO.mesh(26, 3, (p) => { const a = Math.atan2(p[0] * s, p[2]), t = 0.09 * (g1(a, 0.5, 0.2) + 0.7 * g1(a, 1.7, 0.2) + 0.7 * g1(a, -0.9, 0.2)) * sm(0.03, -0.03, p[1]) * (1 - sm(-0.16, -0.26, p[1])); p[0] *= 1 - t; p[2] *= 1 - t; return p; })); }
// nắm đấm: mu bàn tay quay ra ngoài, bốn ngón gập vào lòng, ngón cái đè phía trước
function fist(k, s, m, o = {}) {
  const S = o.s || 1, P = (x, y, z) => [x * s * S, y * S, z * S], T = (pts, r0, r1, mm = m) => { k.add(mm, taper(pts.map((p) => P(...p)), (t) => (r0 + (r1 - r0) * t) * S * (t < 0.06 || t > 0.94 ? 0.75 : 1), 8, 9)); for (const [p, r] of [[pts[0], r0], [pts[pts.length - 1], r1]]) k.add(mm, ball(r * S * 0.98, 10, 8), mat4(...P(...p))); };
  k.add(m, new Surf([[0.055, 0, 0, 0], [0.045, 0.036, 0.045, 0.045, 2.6], [0.015, 0.05, 0.066, 0.064, 3], [-0.035, 0.056, 0.074, 0.074, 3.2], [-0.075, 0.05, 0.072, 0.074, 3], [-0.095, 0.03, 0.056, 0.058, 2.6], [-0.102, 0, 0, 0]].map((q) => [q[0] * S, q[1] * S, q[2] * S, q[3] * S, q[4]])).mesh(22, 3));
  for (let i = 0; i < 4; i++) { const z = 0.054 - i * 0.036, r = 0.0225 - (i === 3 ? 0.003 : 0), d = i === 3 ? 0.008 : 0; T([[0.034, -0.062 + d, z], [0.032, -0.098 + d, z]], r, r); T([[0.03, -0.1 + d, z], [-0.026, -0.105 + d, z]], r * 0.98, r * 0.95); T([[-0.034, -0.1 + d, z], [-0.05, -0.058 + d, z]], r * 0.94, r * 0.86); }
  T([[-0.01, -0.002, 0.066], [-0.03, -0.045, 0.092], [-0.034, -0.076, 0.078]], 0.025, 0.02);
}
/* ---- Găng Tay Vô Cực */
const CUFF = new Surf([[-0.045, 0.128, 0.122, 0.122], [-0.06, 0.13, 0.124, 0.124], [-0.12, 0.12, 0.114, 0.114], [-0.2, 0.1, 0.096, 0.096], [-0.255, 0.086, 0.084, 0.084], [-0.29, 0.082, 0.082, 0.082], [-0.33, 0.09, 0.092, 0.09]]);
function cuff(k, s) {
  k.add('goldS', CUFF.patch(CUFF.s.map(([y]) => [y, 0, 2 * PI]), 0, 30, 2)); k.add('gold3', CUFF.line([[0, -0.047], [PI, -0.047], [2 * PI, -0.047]], 0.0095, 0.0)); k.add('gold3', CUFF.line([[0, -0.262], [PI, -0.262], [2 * PI, -0.262]], 0.0085, 0.002)); k.add('gold2', CUFF.line([[0, -0.235], [PI, -0.235], [2 * PI, -0.235]], 0.0045, 0.002)); k.add('gold2', CUFF.line([[0, -0.085], [PI, -0.085], [2 * PI, -0.085]], 0.004, 0.001));
  for (const a of [0.5, 1.15, 2.0, 2.65, -0.5, -1.15, -2.0, -2.65]) k.add('gold2', CUFF.line([[a, -0.085], [a * 0.98, -0.16], [a, -0.235]], 0.0036, 0.001));
  const c = s * PI / 2; k.add('gold3', CUFF.patch([[-0.075, c - 0.34, c + 0.34], [-0.13, c - 0.36, c + 0.36], [-0.2, c - 0.3, c + 0.3], [-0.232, c - 0.05, c + 0.05]], 0.009, 8)); for (let i = 0; i < 5; i++) k.add('gold2', ball(0.0065, 8, 6), mat4(...CUFF.at(c + (i % 2 ? 0.17 : -0.17), -0.09 - i * 0.026, 0.01)));
}
const STONES = [['#ffd83a', 0.077, -0.018, 0.002, 1.45], ['#b04aff', 0.07, -0.074, 0.062, 1], ['#3a8aff', 0.072, -0.076, 0.021, 1], ['#ff2a3a', 0.072, -0.076, -0.021, 1], ['#ff8a1a', 0.07, -0.072, -0.06, 1], ['#3aff6a', 0.02, -0.03, 0.115, 1]]; // Tâm trí (mu tay), Sức mạnh, Không gian, Thực tại, Linh hồn (đốt ngón), Thời gian (ngón cái)
function gauntletHand(k, s) {
  fist(k, s, 'gold', { s: 1.2 }); k.add('gold2', new THREE.TorusGeometry(0.066, 0.009, 7, 24), mat4(0, 0.052, 0, PI / 2, 0, 0, [1, 1.15, 1]));
  for (let i = 0; i < 4; i++) { const z = 0.065 - i * 0.043; k.add('gold2', new THREE.TorusGeometry(0.0275, 0.0035, 5, 14), mat4(s * 0.002, -0.125, z, 0, PI / 2, 0)); k.add('gold3', box(0.012, 0.05, 0.03), mat4(s * 0.064, -0.035, z, 0, 0, s * 0.05)); }
  STONES.forEach(([, x, y, z, r], i) => k.add('gold3', new THREE.TorusGeometry(0.0165 * r, 0.0055, 7, 16), i === 5 ? mat4(s * x, y, z) : mat4(s * x, y, z, 0, PI / 2, 0)));
}

/* ---------------------------------------------------------------- CHÂN */
const LEG = 0.14; // đùi và ống chân mỗi đoạn dài thêm chừng này so với khung chuẩn (dressThanos hạ khớp gối, nâng bodyY theo)
const ty = (y) => (y < 0 ? y * (1 + LEG / 0.45) : y), sy = (y) => (y < -0.06 ? -0.06 + (y + 0.06) * (1 + LEG / 0.38) : y); // kéo dài đùi · kéo dài ống chân, chừa phần gối
const long = (S, f) => new Surf(S.map(([y, ...r]) => [f(y), ...r]));
const TH = long([[0.07, 0, 0, 0], [0.05, 0.075, 0.075, 0.08], [0.0, 0.112, 0.112, 0.118], [-0.08, 0.128, 0.13, 0.13], [-0.18, 0.125, 0.13, 0.122], [-0.29, 0.108, 0.112, 0.102], [-0.39, 0.092, 0.094, 0.088], [-0.46, 0.086, 0.088, 0.086], [-0.5, 0, 0, 0]], ty);
const SHN = long([[0.06, 0, 0, 0], [0.04, 0.06, 0.062, 0.06], [0.0, 0.086, 0.09, 0.084], [-0.06, 0.092, 0.094, 0.1], [-0.14, 0.098, 0.09, 0.118], [-0.22, 0.09, 0.083, 0.105], [-0.3, 0.076, 0.074, 0.084], [-0.37, 0.074, 0.074, 0.08], [-0.42, 0.082, 0.084, 0.09], [-0.44, 0.0, 0, 0]], sy);
function thigh(k, s) { k.add('pants', TH.mesh(26, 3)); }
function thighTrim(k, s) { k.add('black', TH.line([[s * 0.9, 0.0], [s * 0.75, ty(-0.2)], [s * 0.35, ty(-0.38)]], 0.004, 0.001)); k.add('black', TH.line([[s * 1.7, ty(-0.16)], [s * 0.7, ty(-0.24)], [-s * 0.1, ty(-0.2)]], 0.0035, 0.001)); }
function shin(k) {
  k.add('pants', new Surf(SHN.s.slice(0, 5).concat([[sy(-0.15), 0, 0, 0]])).mesh(24, 2)); k.add('boot', new Surf([[-0.075, 0.0, 0.0, 0.0], [-0.08, 0.1, 0.099, 0.112], ...SHN.s.slice(4).map(([y, w, f, b]) => [y, w ? w + 0.006 : 0, f ? f + 0.006 : 0, b ? b + 0.006 : 0])]).mesh(26, 3));
  // bàn chân: mu bốt, mũi tròn, đế dày
  const foot = (h, w, y, z0, z1, m) => k.add(m, new Surf([[h, 0, 0, 0], [h * 0.9, w * 0.55, z1 * 0.35, z0 * 0.8, 2.4], [h * 0.6, w * 0.86, z1 * 0.66, z0, 2.5], [h * 0.3, w, z1 * 0.93, z0, 2.6], [0.004, w * 1.02, z1, z0, 2.6], [0, 0, 0.05, 0.05]].map((q) => [q[0] + y, ...q.slice(1)])).mesh(26, 3));
  foot(0.105, 0.078, -0.47 - LEG, 0.088, 0.215, 'boot'); k.add('black', new Surf([[-0.462, 0.083, 0.222, 0.094, 2.6], [-0.49, 0.084, 0.224, 0.095, 2.6], [-0.4905, 0, 0.05, 0.05]].map(([y, ...r]) => [y - LEG, ...r])).mesh(26, 1));
}
function shinTrim(k) {
  // giáp gối vàng: tấm trên hình khiên có rãnh đen chữ V, đai đen, lưỡi dưới thuôn xuống ống chân
  const G = long([[0.13, 0.098, 0.112, 0.09], [0.06, 0.1, 0.12, 0.09], [0.0, 0.1, 0.122, 0.09], [-0.07, 0.1, 0.112, 0.105], [-0.14, 0.104, 0.103, 0.122], [-0.26, 0.09, 0.09, 0.105]], sy);
  const U = [[0.118, 0.62], [0.1, 0.86], [0.05, 0.92], [-0.01, 0.82], [-0.055, 0.6]], L = [[-0.092, 0.52], [sy(-0.13), 0.46], [sy(-0.18), 0.36], [sy(-0.215), 0.27]], wide = (R, e = 0) => R.map(([y, a], i) => [y + (i === 0 ? e * 0.08 : i === R.length - 1 ? -e * 0.08 : 0), -a - e, a + e]);
  k.add('black', G.patch(wide(U, 0.09), 0.004, 16)); k.add('gold', G.patch(wide(U), (r, c) => 0.012 + 0.012 * Math.sin(PI * c), 16)); k.add('black', G.patch(wide(L, 0.07), 0.004, 12)); k.add('gold', G.patch(wide(L), (r, c) => 0.01 + 0.007 * Math.sin(PI * c), 12));
  const rim = (R, o) => { const f = [...R.map(([y, a]) => [-a, y]), ...[...R].reverse().map(([y, a]) => [a, y])]; k.add('gold3', G.line([...f, f[0]], 0.0052, o)); }; rim(U, 0.014); rim(L, 0.011);
  k.add('black', G.patch([[0.072, -0.2, 0.2], [0.02, -0.15, 0.15], [-0.05, -0.05, 0.05]], 0.0265, 6)); both((s) => { k.add('gold2', G.line([[s * 0.2, 0.074], [s * 0.42, 0.098]], 0.004, 0.023)); k.add('gold2', G.line([[s * 0.24, 0.072], [s * 0.2, 0.02], [s * 0.1, -0.05]], 0.0035, 0.025)); k.add('gold3', G.line([[s * 0.62, 0.08], [s * 0.66, 0.0], [s * 0.46, -0.045]], 0.0035, 0.021)); });
  k.add('black', G.patch([[sy(-0.115), -0.03, 0.03], [sy(-0.135), -0.05, 0.05], [sy(-0.175), -0.008, 0.008]], 0.0195, 4));
  k.add('black', G.patch([[-0.062, 0, 2 * PI], [-0.09, 0, 2 * PI]], 0.007, 30)); k.add('gold', G.line([[0.75, -0.096], [PI, -0.075], [2 * PI - 0.75, -0.096]], 0.0062, 0.008)); k.add('gold3', box(0.03, 0.04, 0.012), mat4(0, -0.078, G.at(0, -0.078)[2] + 0.014));
}

export function dressThanos(k, gauntlet) {
  const { tp, body } = k, F = k.fighter, mt = MATS(), OT = 0.0055;
  for (const g of [body, tp]) for (const c of [...g.children]) if (c.isMesh) c.visible = false; // bỏ thân người mặc định
  head(k);
  emit(tp, 'thTorso', torso, OT, mt); emit(tp, 'thTorsoT', trimTorso, 0, mt); emit(body, 'thHips', hips, OT, mt); emit(body, 'thHipsT', trimHips, 0, mt);
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
    for (const g of [a.sh, a.el, a.hand]) for (const c of [...g.children]) if (c.isMesh) c.visible = false;
    a.sh.position.set(s * 0.372, 0.5, -0.005); a.el.position.y = -0.345; a.hand.position.y = -0.345; const q = s > 0 ? 'L' : 'R', glove = gauntlet && s > 0;
    emit(a.sh, 'thUp' + q, (b) => upper(b, s), OT, mt); emit(a.sh, 'thUpT' + q, (b) => upperTrim(b, s), 0, mt); emit(a.el, 'thFo' + q, (b) => fore(b, s), OT, mt);
    if (glove) { emit(a.el, 'thCuff', (b) => cuff(b, s), 0.004, mt); emit(a.hand, 'thGlove', (b) => gauntletHand(b, s), 0.004, mt); } else emit(a.hand, 'thFist' + q, (b) => fist(b, s, 'skin'), 0.0045, mt);
  }
  F.bodyY = 0.95 + LEG * 2; body.position.y = F.bodyY;
  for (const [l, s] of [[k.LL, 1], [k.LR, -1]]) {
    for (const g of [l.hip, l.knee]) for (const c of [...g.children]) if (c.isMesh) c.visible = false;
    l.hip.position.x = s * 0.118; l.knee.position.y = -0.45 - LEG; const q = s > 0 ? 'L' : 'R'; emit(l.hip, 'thTh' + q, (b) => thigh(b, s), OT, mt); emit(l.hip, 'thThT' + q, (b) => thighTrim(b, s), 0, mt); emit(l.knee, 'thSh', shin, OT, mt); emit(l.knee, 'thShT', shinTrim, 0, mt);
  }
  if (!gauntlet) return;
  F.stones = STONES.map(([c, x, y, z, r], i) => { // đá Vô Cực: viên bầu dục + quầng sáng
    const seat = put(k.L.hand, new THREE.Group(), x, y, z); seat.scale.set(i === 5 ? r : r * 0.6, r * 1.08, i === 5 ? r * 0.6 : r); // character.js đổi cỡ st nên độ dẹt đặt ở nhóm ngoài
    const st = put(seat, new THREE.Mesh(geo('thStone', () => ball(0.0165, 12, 10)), new THREE.MeshBasicMaterial({ color: c })), 0, 0, 0);
    const halo = put(k.L.hand, new THREE.Mesh(geo('thHalo', () => ball(0.034, 12, 10)), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })), x, y, z); return { st, halo };
  });
}
