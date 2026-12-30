// Tóc Goku dựng theo ảnh mẫu: 'base' (thường, God, Bản năng vô cực), 'ssj' (Siêu Saiyan 2, Blue), 'ss3' (Siêu Saiyan 3).
// Mỗi kiểu gồm chỏm tóc phồng + các mũi tóc dày, cong, vuốt nhọn; gộp thành 3 khối (màu chính, mảng tối, viền đen) và dựng một lần rồi dùng lại.
// Toạ độ quanh tâm đầu: +x = bên trái nhân vật (bên phải người xem), +y lên, +z ra trước.
import * as THREE from 'three';
import { toon, outlineMat } from './gfx.js';
import { merge, taper } from './sculpt.js';

const V = (a) => new THREE.Vector3(...a), K = 12, SEG = 16;
function build(pos, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// tách các mặt của một khối thành phần sáng / phần tối mà vẫn dùng chung pháp tuyến (không lộ đường nối)
const sub = (g, idx) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setIndex(idx); return q; };

// mũi tóc cong A → B → C, gốc rộng w, dày th; mặt rộng quay về hướng f (mặc định: hướng toả ra từ tâm đầu, ưu tiên phía trước). Cạnh dưới là mảng tối
function spike(o, A, B, C, w, { th = 0.62, f = null, dark = 0.3 } = {}) {
  const cv = new THREE.QuadraticBezierCurve3(V(A), V(B), V(C)), mid = cv.getPoint(0.4);
  const f0 = f ? V(f).normalize() : new THREE.Vector3(mid.x * 0.35, 0.05, mid.z >= -0.12 ? 1 : -1).normalize();
  const pos = [], fr = [];
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG, q = cv.getPoint(u), t = cv.getTangent(u), nor = f0.clone().addScaledVector(t, -f0.dot(t)); if (nor.lengthSq() < 1e-5) nor.set(0, 1, 0).addScaledVector(t, -t.y); nor.normalize();
    const side = new THREE.Vector3().crossVectors(t, nor).normalize(), h = (w / 2) * Math.max(0.006, (1 - Math.pow(u, 1.75)) * (0.9 + 0.22 * Math.sin(Math.PI * Math.min(1, u * 1.7))));
    fr.push({ q, side });
    for (let k = 0; k < K; k++) { const a = (k / K) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), v = q.clone().addScaledVector(side, c * h).addScaledVector(nor, Math.sign(s) * Math.pow(Math.abs(s), 1.25) * h * th); pos.push(v.x, v.y, v.z); }
  }
  // cạnh bụng (phía lõm của đường cong, hoặc cạnh thấp hơn) tô tối
  const bend = V(A).add(V(C)).multiplyScalar(0.5).sub(V(B)), sg = (fr[6].side.dot(bend) + fr[6].side.y * -0.12) > 0 ? 1 : -1, lit = [], shd = [], M = SEG >> 1;
  const vol = new THREE.Vector3().crossVectors(V(pos.slice(M * K * 3, M * K * 3 + 3)).sub(fr[M].q), V(pos.slice((M * K + 3) * 3, (M * K + 3) * 3 + 3)).sub(fr[M].q)).dot(cv.getTangent(0.5)) > 0;
  for (let i = 0; i < SEG; i++) for (let k = 0; k < K; k++) {
    const x = i * K + k, y = i * K + (k + 1) % K, c = Math.cos(((k + 0.5) / K) * Math.PI * 2) * sg, to = c > 1 - 2 * dark ? shd : lit;
    vol ? to.push(x, y, x + K, y, y + K, x + K) : to.push(x, x + K, y, y, x + K, y + K);
  }
  const g = build(pos, [...lit, ...shd]); o.all.push(g); o.lit.push(sub(g, lit)); o.shd.push(sub(g, shd));
}
// chỏm tóc ôm sọ, phồng thêm bump ở đỉnh; line: mép chân tóc theo góc quanh đầu [az, y]
function dome(o, bump, line) {
  const N = 40, R = 12, pos = [], idx = [], yOf = (az) => { const a = Math.abs(az); for (let i = 1; i < line.length; i++) if (a <= line[i][0]) { const [a0, y0] = line[i - 1], [a1, y1] = line[i]; const t = (a - a0) / (a1 - a0); return y0 + (y1 - y0) * t * t * (3 - 2 * t); } return line[line.length - 1][1]; };
  for (let i = 0; i <= R + 1; i++) for (let k = 0; k <= N; k++) {
    const az = (k / N) * Math.PI * 2 - Math.PI, end = Math.acos(yOf(az) / 0.29), th = end * Math.min(1, i / R), r = i > R ? 0.262 : 0.289 + bump * Math.pow(Math.max(0, Math.cos(th)), 1.15) * (1 - Math.pow(Math.min(1, i / R), 6) * 0.6);
    pos.push(r * Math.sin(th) * Math.sin(az), r * Math.cos(th), r * Math.sin(th) * Math.cos(az));
    if (i <= R && k < N) { const p = i * (N + 1) + k, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  }
  const g = build(pos, idx); o.all.push(g); o.lit.push(g);
}
const S = (az, th, r) => [r * Math.sin(th) * Math.sin(az), r * Math.cos(th), r * Math.sin(th) * Math.cos(az)];
// lọn mái ôm trán từ chân tóc (az0, th0) tới ngọn (az1, th1)
const bang = (o, az0, th0, az1, th1, w, out = 0.36) => spike(o, S(az0, th0, 0.29), S((az0 + az1) / 2, (th0 + th1) / 2, out), S(az1, th1, 0.3), w, { th: 0.42, f: S((az0 + az1) / 2, (th0 + th1) / 2, 1), dark: 0.22 });
const both = (fn) => { fn(1); fn(-1); }, X = (s, p) => [p[0] * s, p[1], p[2]];

const STYLE = {
  // Thường: chỏm tròn phồng; bên phải nhân vật các mũi lớn vút lên rồi quặp ngọn, bên trái các mũi ngắn chĩa ngang chếch lên; mái răng cưa chạm lông mày
  base(o) {
    dome(o, 0.13, [[0, 0.16], [0.75, 0.13], [1.25, 0.07], [1.5, 0.05], [1.95, -0.1], [2.5, -0.19], [Math.PI, -0.2]]);
    spike(o, [-0.07, 0.27, 0.02], [-0.17, 0.72, 0.08], [-0.56, 0.74, 0.17], 0.33);
    spike(o, [0.02, 0.28, -0.1], [-0.02, 0.62, -0.18], [-0.27, 0.86, -0.13], 0.28);
    spike(o, [-0.17, 0.2, 0.04], [-0.45, 0.56, 0.12], [-0.75, 0.35, 0.2], 0.29);
    spike(o, [-0.2, 0.1, -0.02], [-0.44, 0.24, 0.02], [-0.7, 0.09, 0.06], 0.23);
    spike(o, [-0.22, 0.0, -0.06], [-0.37, 0.04, -0.07], [-0.53, -0.07, -0.05], 0.16);
    spike(o, [0.1, 0.25, -0.02], [0.33, 0.38, -0.03], [0.64, 0.55, -0.05], 0.29);
    spike(o, [0.18, 0.15, -0.03], [0.42, 0.2, -0.05], [0.72, 0.28, -0.08], 0.24);
    spike(o, [0.21, 0.04, -0.06], [0.38, 0.04, -0.08], [0.58, 0.03, -0.1], 0.18);
    spike(o, [0.21, -0.04, -0.1], [0.32, -0.07, -0.12], [0.44, -0.13, -0.14], 0.13);
    const bk = [0, 0.5, -1];
    spike(o, [0.07, 0.24, -0.14], [0.12, 0.34, -0.36], [0.2, 0.5, -0.64], 0.28, { f: bk });
    spike(o, [-0.1, 0.2, -0.16], [-0.18, 0.28, -0.4], [-0.3, 0.42, -0.66], 0.28, { f: bk });
    spike(o, [0.13, 0.08, -0.2], [0.24, 0.1, -0.38], [0.4, 0.16, -0.58], 0.24, { f: [0.3, 0.3, -1] });
    spike(o, [-0.14, 0.06, -0.2], [-0.27, 0.07, -0.36], [-0.44, 0.1, -0.54], 0.23, { f: [-0.3, 0.3, -1] });
    spike(o, [0.0, 0.05, -0.23], [0.01, 0.03, -0.42], [0.04, 0.1, -0.64], 0.25, { f: bk });
    both((s) => { spike(o, [s * 0.09, -0.06, -0.23], [s * 0.15, -0.12, -0.35], [s * 0.26, -0.13, -0.48], 0.18, { f: [s * 0.3, 0.2, -1] }); spike(o, [s * 0.17, -0.1, -0.17], [s * 0.23, -0.17, -0.23], [s * 0.33, -0.24, -0.29], 0.13, { f: [s, 0, -1] }); });
    spike(o, [0.0, -0.11, -0.24], [0.0, -0.18, -0.32], [-0.03, -0.27, -0.38], 0.15, { f: [0, 0, -1] });
    bang(o, -0.08, 0.82, -0.36, 1.45, 0.19); bang(o, -0.46, 0.86, -0.78, 1.54, 0.18); bang(o, 0.02, 0.86, -0.06, 1.27, 0.11); bang(o, 0.2, 0.82, 0.4, 1.42, 0.17); bang(o, 0.52, 0.86, 0.78, 1.5, 0.16); bang(o, -0.82, 0.95, -1.12, 1.58, 0.14); bang(o, 0.84, 0.95, 1.12, 1.55, 0.13);
    both((s) => bang(o, s * 1.22, 1.25, s * 1.26, 1.8, 0.07, 0.3));
  },
  // Siêu Saiyan 2 / Blue: khối lửa hình trứng dựng ngược, mũi giữa to và cao nhất, hai bên ôm vào; mái rẽ đôi thành hai lọn lưỡi liềm
  ssj(o) {
    dome(o, 0.15, [[0, 0.205], [0.7, 0.17], [1.2, 0.09], [1.5, 0.05], [1.95, -0.1], [2.5, -0.19], [Math.PI, -0.2]]);
    spike(o, [0.0, 0.24, 0.05], [-0.1, 0.72, 0.13], [0.11, 1.16, -0.02], 0.48, { dark: 0.26 });
    spike(o, [-0.09, 0.24, 0.0], [-0.3, 0.6, 0.04], [-0.2, 1.0, -0.06], 0.32);
    spike(o, [0.12, 0.22, 0.05], [0.33, 0.5, 0.12], [0.25, 0.92, 0.04], 0.33);
    spike(o, [0.15, 0.18, 0.0], [0.46, 0.4, 0.01], [0.47, 0.8, -0.05], 0.31);
    spike(o, [-0.15, 0.18, 0.02], [-0.46, 0.36, 0.03], [-0.44, 0.74, -0.04], 0.3);
    spike(o, [-0.2, 0.08, -0.01], [-0.5, 0.14, 0], [-0.57, 0.47, -0.05], 0.26);
    spike(o, [0.2, 0.08, -0.01], [0.5, 0.12, 0], [0.62, 0.42, -0.06], 0.26);
    both((s) => {
      spike(o, [s * 0.21, -0.01, -0.06], [s * 0.42, -0.04, -0.08], [s * 0.53, 0.13, -0.12], 0.19);
      spike(o, [s * 0.21, -0.07, -0.1], [s * 0.35, -0.15, -0.14], [s * 0.45, -0.07, -0.18], 0.13);
      spike(o, [s * 0.12, 0.2, -0.12], [s * 0.34, 0.42, -0.3], [s * 0.32, 0.86, -0.34], 0.34, { f: [s * 0.4, 0.2, -1] });
      spike(o, [s * 0.12, 0.08, -0.2], [s * 0.36, 0.12, -0.42], [s * 0.46, 0.46, -0.5], 0.3, { f: [s * 0.4, 0.2, -1] });
      spike(o, [s * 0.11, -0.03, -0.22], [s * 0.3, -0.08, -0.4], [s * 0.48, 0.13, -0.46], 0.23, { f: [s * 0.4, 0, -1] });
      spike(o, [s * 0.08, -0.1, -0.23], [s * 0.2, -0.21, -0.35], [s * 0.38, -0.12, -0.42], 0.16, { f: [s * 0.4, 0, -1] });
    });
    spike(o, [0, 0.2, -0.14], [0.03, 0.52, -0.42], [-0.03, 1.04, -0.34], 0.44, { f: [0, 0.2, -1] });
    spike(o, [0, 0.06, -0.22], [0, 0.1, -0.52], [0.05, 0.48, -0.62], 0.34, { f: [0, 0.2, -1] });
    spike(o, [0, -0.08, -0.24], [0, -0.17, -0.4], [-0.04, -0.03, -0.52], 0.2, { f: [0, 0, -1] });
    // mái lưỡi liềm: vồng ra trước rồi quặp xuống hai bên trán
    spike(o, [0.03, 0.27, 0.19], [-0.33, 0.38, 0.4], [-0.1, 0.035, 0.32], 0.135, { th: 0.5, f: [-0.25, 0.25, 1], dark: 0.25 });
    spike(o, [0.0, 0.27, 0.19], [0.27, 0.32, 0.38], [0.125, 0.03, 0.315], 0.125, { th: 0.5, f: [0.25, 0.25, 1], dark: 0.25 });
    spike(o, [0.12, 0.24, 0.15], [0.35, 0.22, 0.28], [0.255, 0.01, 0.2], 0.11, { th: 0.5, f: [0.6, 0.2, 1], dark: 0.25 });
    spike(o, [-0.14, 0.24, 0.14], [-0.36, 0.2, 0.25], [-0.27, 0.03, 0.18], 0.1, { th: 0.5, f: [-0.6, 0.2, 1], dark: 0.25 });
    both((s) => bang(o, s * 1.22, 1.2, s * 1.26, 1.78, 0.075, 0.3));
  },
  // Siêu Saiyan 3: các mũi lớn dựng quanh đỉnh, bờm nhiều lớp mũi tóc xếp chồng như lá đổ dài quá thắt lưng; một lọn mái lưỡi liềm quặp trước trán
  ss3(o) {
    dome(o, 0.15, [[0, 0.2], [0.7, 0.165], [1.2, 0.09], [1.5, 0.05], [1.95, -0.12], [2.5, -0.2], [Math.PI, -0.22]]);
    const core = taper([[0, 0.12, -0.2], [0, -0.15, -0.5], [0, -0.6, -0.56], [0, -1.05, -0.48]], (t) => 0.27 * (1 - Math.pow(t, 2.2)) + 0.004, 16, 14); o.all.push(core); o.shd.push(core);
    // bờm: từng hàng từ dưới lên, [gốc y, gốc z, rộng, các ngọn [x, y, z]]
    for (const [y0, z0, w, tips] of [
      [-0.72, -0.5, 0.34, [[-0.27, -1.36, -0.5], [0.25, -1.4, -0.5], [-0.02, -1.62, -0.44]]],
      [-0.46, -0.54, 0.34, [[-0.5, -1.12, -0.56], [0.5, -1.1, -0.56], [-0.17, -1.26, -0.68], [0.19, -1.24, -0.68]]],
      [-0.2, -0.48, 0.34, [[-0.66, -0.82, -0.5], [0.66, -0.8, -0.5], [-0.36, -0.93, -0.74], [0.36, -0.92, -0.74], [0, -0.98, -0.82]]],
      [0.02, -0.36, 0.33, [[-0.76, -0.48, -0.42], [0.76, -0.46, -0.42], [-0.52, -0.55, -0.74], [0.52, -0.54, -0.74], [-0.18, -0.62, -0.9], [0.18, -0.6, -0.9]]],
      [0.12, -0.24, 0.32, [[-0.64, -0.14, -0.62], [0.64, -0.12, -0.62], [-0.34, -0.2, -0.9], [0.34, -0.18, -0.9], [0, -0.24, -0.98]]],
      [0.2, -0.16, 0.31, [[-0.58, 0.28, -0.6], [0.58, 0.3, -0.6], [-0.24, 0.24, -0.9], [0.24, 0.26, -0.9]]],
    ]) for (const [x, y, z] of tips) {
      const h = Math.hypot(x, z) || 1, A = [x * 0.22, y0, z0 + (z - z0) * 0.12], B = [x * 0.62 + (x / h) * 0.15, (y0 + y) / 2 + 0.13, z0 + (z - z0) * 0.55 + (z / h) * 0.17];
      spike(o, A, B, [x, y, z], w, { th: 0.5, f: [x * 1.1, 0.25, -0.55], dark: 0.24 });
    }
    both((s) => {
      spike(o, [s * 0.15, 0.2, 0.0], [s * 0.42, 0.42, 0.05], [s * 0.47, 0.88, -0.08], 0.32);
      spike(o, [s * 0.18, 0.14, 0.0], [s * 0.54, 0.24, 0.03], [s * 0.76, 0.56, -0.08], 0.3);
      spike(o, [s * 0.2, 0.05, -0.03], [s * 0.52, 0.12, -0.02], [s * 0.82, 0.16, -0.1], 0.27);
      spike(o, [s * 0.2, -0.03, -0.09], [s * 0.52, -0.0, -0.1], [s * 0.78, -0.18, -0.14], 0.26);
      spike(o, [s * 0.18, -0.1, -0.18], [s * 0.54, -0.16, -0.24], [s * 0.72, -0.52, -0.22], 0.28);
      spike(o, [s * 0.12, 0.2, -0.12], [s * 0.36, 0.44, -0.34], [s * 0.42, 0.78, -0.56], 0.34, { f: [s * 0.4, 0.4, -1] });
    });
    spike(o, [0.02, 0.24, 0.05], [-0.06, 0.68, 0.14], [0.09, 1.1, -0.04], 0.4, { dark: 0.26 });
    spike(o, [-0.09, 0.24, 0.01], [-0.32, 0.58, 0.06], [-0.17, 1.0, -0.06], 0.32);
    spike(o, [0.11, 0.24, 0.04], [0.32, 0.5, 0.1], [0.27, 0.92, 0.0], 0.3);
    spike(o, [0, 0.2, -0.14], [0, 0.5, -0.42], [-0.02, 0.96, -0.52], 0.4, { f: [0, 0.4, -1] });
    spike(o, [-0.04, 0.26, 0.19], [0.13, 0.66, 0.47], [0.115, 0.0, 0.34], 0.14, { th: 0.55, f: [0.35, 0.3, 1], dark: 0.25 });
    both((s) => { spike(o, [s * 0.13, 0.24, 0.15], [s * 0.3, 0.24, 0.22], [s * 0.29, 0.08, 0.13], 0.1, { th: 0.5, f: [s, 0.2, 0.8] }); bang(o, s * 1.22, 1.2, s * 1.28, 1.85, 0.09, 0.3); });
  },
};
const cache = {};
export function gokuRefHair(head, color, kind) {
  const g = cache[kind] || (cache[kind] = (() => { const o = { lit: [], shd: [], all: [] }; STYLE[kind](o); return { lit: merge(o.lit), shd: merge(o.shd), line: merge(o.all, 0.0075) }; })());
  const c = new THREE.Color(color), l = c.getHSL({}).l, dark = l < 0.2;
  const main = dark ? c.clone().lerp(new THREE.Color('#5a5a6c'), 0.16) : c, sh = dark ? c.clone().multiplyScalar(0.42) : l > 0.85 ? c.clone().lerp(new THREE.Color('#5a6c9a'), 0.42) : c.clone().multiply(new THREE.Color().setRGB(0.72, 0.5, 0.42)).lerp(c, c.b > c.r ? 0.45 : 0.12);
  const hex = (q) => '#' + q.getHexString();
  for (const [geo, mat, out] of [[g.lit, toon(hex(main))], [g.shd, toon(hex(sh))], [g.line, outlineMat, 1]]) { const m = new THREE.Mesh(geo, mat); m.castShadow = !out; if (out) m.userData.outline = true; head.add(m); }
}
