// Tóc dựng theo ảnh mẫu. Goku: 'base' (thường, God, Bản năng vô cực), 'ssj' (Siêu Saiyan 2, Blue), 'ss3' (Siêu Saiyan 3);
// Broly: 'broly' (thường), 'lssj' (Legendary Super Saiyan); Zoro: 'zoro'; Sung Jin-Woo: 'jinwoo';
// David: 'david' (thêm 2 khối: chân tóc cạo sát 'stub' và đường khắc 'cut').
// Mỗi kiểu gồm chỏm tóc phồng + các mũi tóc dày, cong, vuốt nhọn; gộp thành 3 khối (màu chính, mảng tối, viền đen) và dựng một lần rồi dùng lại.
// Toạ độ quanh tâm đầu: +x = bên trái nhân vật (bên phải người xem), +y lên, +z ra trước.
import * as THREE from 'three';
import { toon, outlineMat } from './gfx.js';
import { merge, taper } from './sculpt.js';

const V = (a) => new THREE.Vector3(...a), K0 = 12, SEG0 = 16;
function build(pos, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// tách các mặt của một khối thành phần sáng / phần tối mà vẫn dùng chung pháp tuyến (không lộ đường nối)
const sub = (g, idx) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setIndex(idx); return q; };

// mũi tóc cong A → B → C, gốc rộng w, dày th; mặt rộng quay về hướng f (mặc định: hướng toả ra từ tâm đầu, ưu tiên phía trước). Cạnh dưới là mảng tối
function spike(o, A, B, C, w, { th = 0.62, f = null, dark = 0.3, SEG = SEG0, K = K0 } = {}) { // SEG, K: số đốt dọc / ngang (mũi nhỏ dùng ít hơn cho nhẹ)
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
  const bend = V(A).add(V(C)).multiplyScalar(0.5).sub(V(B)), sg = (fr[(SEG * 3) >> 3].side.dot(bend) + fr[(SEG * 3) >> 3].side.y * -0.12) > 0 ? 1 : -1, lit = [], shd = [], M = SEG >> 1;
  const vol = new THREE.Vector3().crossVectors(V(pos.slice(M * K * 3, M * K * 3 + 3)).sub(fr[M].q), V(pos.slice((M * K + (K >> 2)) * 3, (M * K + (K >> 2)) * 3 + 3)).sub(fr[M].q)).dot(cv.getTangent(0.5)) > 0;
  for (let i = 0; i < SEG; i++) for (let k = 0; k < K; k++) {
    const x = i * K + k, y = i * K + (k + 1) % K, c = Math.cos(((k + 0.5) / K) * Math.PI * 2) * sg, to = c > 1 - 2 * dark ? shd : lit;
    vol ? to.push(x, y, x + K, y, y + K, x + K) : to.push(x, x + K, y, y, x + K, y + K);
  }
  const g = build(pos, [...lit, ...shd]); o.all.push(g); o.lit.push(sub(g, lit)); o.shd.push(sub(g, shd));
}
// chỏm tóc ôm sọ, phồng thêm bump ở đỉnh; line: mép chân tóc theo góc quanh đầu [az, y]
function dome(o, bump, line, part = o.lit) {
  const N = 40, R = 12, pos = [], idx = [], yOf = (az) => { const a = Math.abs(az); for (let i = 1; i < line.length; i++) if (a <= line[i][0]) { const [a0, y0] = line[i - 1], [a1, y1] = line[i]; const t = (a - a0) / (a1 - a0); return y0 + (y1 - y0) * t * t * (3 - 2 * t); } return line[line.length - 1][1]; };
  for (let i = 0; i <= R + 1; i++) for (let k = 0; k <= N; k++) {
    const az = (k / N) * Math.PI * 2 - Math.PI, end = Math.acos(yOf(az) / 0.29), th = end * Math.min(1, i / R), r = i > R ? 0.262 : 0.289 + bump * Math.pow(Math.max(0, Math.cos(th)), 1.15) * (1 - Math.pow(Math.min(1, i / R), 6) * 0.6);
    pos.push(r * Math.sin(th) * Math.sin(az), r * Math.cos(th), r * Math.sin(th) * Math.cos(az));
    if (i <= R && k < N) { const p = i * (N + 1) + k, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  }
  const g = build(pos, idx); o.all.push(g); part.push(g);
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
  // Broly thường: tóc rối ngắn tới gáy, nhiều lớp lọn bản to như lá toả từ xoáy đỉnh đầu ra ngoài rồi rủ xuống; mái rẽ giữa phủ hai thái dương
  broly(o) {
    dome(o, 0.09, [[0, 0.2], [0.5, 0.15], [1.0, 0.03], [1.3, -0.02], [1.6, 0.0], [1.95, -0.12], [2.5, -0.22], [Math.PI, -0.23]]);
    // [góc chân tóc từ đỉnh, y ngọn, bán kính ngọn, rộng, các góc lệch so với chính giữa gáy]; xếp từ dưới lên
    for (const [th, y, r, w, as] of [
      [1.95, -0.52, 0.38, 0.22, [0, 0.42, 0.84, 1.22]],
      [1.6, -0.36, 0.48, 0.25, [0.22, 0.64, 1.06, 1.42]],
      [1.25, -0.2, 0.52, 0.27, [0, 0.44, 0.88, 1.3, 1.62]],
      [0.9, 0.02, 0.55, 0.27, [0.24, 0.7, 1.16, 1.58]],
      [0.55, 0.22, 0.53, 0.26, [0, 0.5, 1.0, 1.46]],
    ]) for (const a0 of as) for (const s of a0 ? [1, -1] : [1]) {
      const az = Math.PI - s * a0 + (s > 0 ? 0.05 : -0.02), v = s > 0 ? 0 : 0.03, A = S(az, th, 0.25), C = [Math.sin(az) * (r - v), y + v, Math.cos(az) * (r - v)];
      spike(o, A, [Math.sin(az) * (r * 0.8 + 0.05), (A[1] + y) / 2 + 0.11, Math.cos(az) * (r * 0.8 + 0.05)], C, w, { th: 0.5, f: [Math.sin(az), 0.35, Math.cos(az)], dark: 0.26, SEG: 12 });
    }
    // chỏm đỉnh: vài lọn cong như lưỡi liềm vểnh lên từ xoáy tóc
    spike(o, [-0.02, 0.29, -0.02], [-0.02, 0.5, 0.06], [-0.2, 0.62, 0.02], 0.2); spike(o, [-0.06, 0.28, 0.02], [-0.22, 0.52, 0.1], [-0.47, 0.5, 0.08], 0.22);
    spike(o, [0.04, 0.28, 0.0], [0.12, 0.5, 0.04], [0.36, 0.55, 0.0], 0.21); spike(o, [0.02, 0.28, -0.08], [0.05, 0.46, -0.16], [0.02, 0.5, -0.4], 0.22, { f: [0, 0.6, -1] });
    // hai bên: lọn xoè ngang phía trên tai
    both((s) => {
      spike(o, [s * 0.12, 0.25, 0.06], [s * 0.36, 0.42, 0.13], [s * 0.57, 0.27, 0.1], 0.24);
      spike(o, [s * 0.18, 0.18, 0.04], [s * 0.44, 0.26, 0.09], [s * 0.59, 0.04, 0.05], 0.24);
      spike(o, [s * 0.23, 0.05, -0.03], [s * 0.45, 0.06, 0.0], [s * 0.52, -0.22, -0.04], 0.2, { f: [s, 0.1, 0.5] });
      spike(o, [s * 0.24, -0.05, -0.09], [s * 0.4, -0.15, -0.08], [s * 0.39, -0.5, -0.05], 0.18, { f: [s, 0, 0.3] });
      // mái rẽ giữa: hai lọn lớn vồng lên rồi rủ xuống trên đuôi lông mày, một lọn che thái dương
      spike(o, [s * 0.015, 0.27, 0.16], [s * 0.15, 0.33, 0.38], [s * 0.2, 0.02, 0.27], 0.17, { th: 0.5, f: [s * 0.4, 0.35, 1], dark: 0.24 });
      spike(o, [s * 0.07, 0.27, 0.13], [s * 0.31, 0.3, 0.3], [s * 0.29, -0.03, 0.17], 0.18, { th: 0.5, f: [s * 0.8, 0.35, 1], dark: 0.24 });
      spike(o, [s * 0.12, 0.24, 0.1], [s * 0.4, 0.24, 0.17], [s * 0.36, -0.12, 0.07], 0.17, { th: 0.5, f: [s, 0.3, 0.6], dark: 0.24 });
      bang(o, s * 1.2, 1.15, s * 1.24, 1.78, 0.1, 0.31);
    });
    spike(o, [-0.02, 0.28, 0.16], [-0.09, 0.32, 0.36], [-0.1, 0.1, 0.3], 0.1, { th: 0.5, f: [-0.2, 0.3, 1], dark: 0.24 });
  },
  // Legendary Super Saiyan: các mũi cực to bản như cánh sen dựng ngược, hất ra sau; gáy có lớp lọn rủ; mái rẽ giữa vồng sang hai thái dương
  lssj(o) {
    dome(o, 0.13, [[0, 0.225], [0.45, 0.18], [0.95, 0.06], [1.3, 0.0], [1.6, 0.0], [1.95, -0.1], [2.5, -0.2], [Math.PI, -0.21]]);
    const bk = [0, 0.3, -1];
    // gáy: hai lớp lọn rủ xuống
    for (const [th, y, r, w, as] of [[2.0, -0.58, 0.42, 0.25, [0, 0.5, 0.98]], [1.7, -0.36, 0.6, 0.27, [0.27, 0.8, 1.25]]]) for (const a0 of as) for (const s of a0 ? [1, -1] : [1]) {
      const az = Math.PI - s * a0, A = S(az, th, 0.25); spike(o, A, [Math.sin(az) * r * 0.92, (A[1] + y) / 2 + 0.12, Math.cos(az) * r * 0.92], [Math.sin(az) * r, y, Math.cos(az) * r], w, { th: 0.5, f: [Math.sin(az), 0.2, Math.cos(az)], dark: 0.26 });
    }
    // sau đầu: mũi giữa khổng lồ, các lớp cánh sen xếp chồng phía dưới
    spike(o, [0.02, 0.2, -0.12], [0.0, 0.56, -0.52], [0.05, 1.04, -0.36], 0.56, { f: bk, dark: 0.24 });
    both((s) => {
      spike(o, [s * 0.1, 0.18, -0.14], [s * 0.34, 0.42, -0.42], [s * 0.4, 0.86, -0.4], 0.36, { f: [s * 0.4, 0.3, -1] });
      spike(o, [s * 0.12, 0.1, -0.18], [s * 0.46, 0.22, -0.42], [s * 0.62, 0.6, -0.5], 0.36, { f: [s * 0.5, 0.3, -1] });
      spike(o, [s * 0.12, 0.02, -0.2], [s * 0.46, 0.0, -0.46], [s * 0.7, 0.24, -0.56], 0.32, { f: [s * 0.5, 0.3, -1] });
      spike(o, [s * 0.1, 0.06, -0.21], [s * 0.2, 0.1, -0.6], [s * 0.27, 0.42, -0.78], 0.34, { f: [s * 0.3, 0.2, -1] });
      spike(o, [s * 0.14, -0.05, -0.2], [s * 0.42, -0.14, -0.4], [s * 0.7, -0.08, -0.46], 0.27, { f: [s * 0.5, 0.3, -1] });
    });
    spike(o, [0, 0.1, -0.21], [0, 0.22, -0.64], [0, 0.62, -0.76], 0.36, { f: bk }); spike(o, [0, -0.04, -0.23], [0, -0.08, -0.56], [0, 0.16, -0.76], 0.3, { f: bk });
    // hai bên và phía trước: mũi to dựng chếch, hất ra ngoài
    both((s) => {
      spike(o, [s * 0.1, 0.22, 0.0], [s * 0.34, 0.54, 0.06], [s * 0.38, 0.9, -0.08], 0.33);
      spike(o, [s * 0.16, 0.17, 0.0], [s * 0.52, 0.34, 0.04], [s * 0.64, 0.7, -0.08], 0.34);
      spike(o, [s * 0.2, 0.08, -0.02], [s * 0.54, 0.12, 0.0], [s * 0.76, 0.34, -0.08], 0.3);
      spike(o, [s * 0.21, 0.0, -0.06], [s * 0.52, 0.02, -0.06], [s * 0.7, -0.14, -0.1], 0.27);
      spike(o, [s * 0.21, -0.07, -0.1], [s * 0.47, -0.12, -0.12], [s * 0.55, -0.42, -0.12], 0.23, { f: [s * 0.6, 0.1, 1] });
      spike(o, [s * 0.06, 0.26, 0.08], [s * 0.27, 0.52, 0.2], [s * 0.21, 0.8, 0.1], 0.25, { dark: 0.24 });
      // mái: rẽ từ giữa trán, vồng ra trước rồi quặp xuống thái dương
      spike(o, [s * 0.0, 0.29, 0.16], [s * 0.21, 0.4, 0.38], [s * 0.255, 0.03, 0.25], 0.17, { th: 0.5, f: [s * 0.45, 0.4, 1], dark: 0.24 });
      spike(o, [s * 0.05, 0.28, 0.13], [s * 0.41, 0.34, 0.28], [s * 0.36, -0.02, 0.14], 0.19, { th: 0.5, f: [s * 0.8, 0.35, 0.9], dark: 0.24 });
      bang(o, s * 1.22, 1.15, s * 1.25, 1.66, 0.1, 0.31);
    });
    spike(o, [-0.03, 0.27, 0.05], [-0.14, 0.6, 0.14], [-0.09, 0.92, -0.02], 0.27, { dark: 0.24 });
  },
  // Zoro: tóc ngắn, hàng trăm mũi nhỏ như vảy xếp lớp vuốt ra sau, hơi dựng ở đỉnh; chân tóc vuông trên trán với vài sợi mái ngắn ở giữa, tóc mai trước tai
  zoro(o) {
    dome(o, 0.06, [[0, 0.175], [0.72, 0.175], [0.92, 0.1], [1.08, -0.02], [1.2, -0.13], [1.36, -0.13], [1.5, -0.03], [1.68, -0.08], [1.9, -0.19], [2.4, -0.215], [Math.PI, -0.215]]);
    const sp = (az, th, len, w, up) => { // mũi nhỏ
      const n = S(az, th, 1), r = 0.285 + 0.06 * Math.pow(Math.max(0, n[1]), 1.15), A = n.map((v) => v * (r - 0.03)), bk = Math.max(0, -n[2]), F = [0, -0.35 * Math.sin(th) - 1.3 * bk, -1], dn = F[1] * n[1] + F[2] * n[2], q = F.map((v, i) => v - dn * n[i]), ql = Math.hypot(...q) || 1, d = q.map((v, i) => v / ql + n[i] * up), l = Math.hypot(...d); // vuốt theo da đầu: ra sau, tới gáy thì xuôi xuống; up: độ vểnh
      const B = A.map((v, i) => v + n[i] * len * 0.32 + (d[i] / l) * len * 0.45), C = A.map((v, i) => v + n[i] * len * 0.12 + (d[i] / l) * len);
      spike(o, A, B, C, w, { th: 0.5, f: n, dark: 0.26, SEG: 6, K: 8 });
    };
    [[0.1, 5, 0.17, 0.95], [0.3, 11, 0.17, 0.9], [0.5, 16, 0.165, 0.8], [0.7, 20, 0.16, 0.7], [0.92, 23, 0.155, 0.55], [1.14, 24, 0.145, 0.42], [1.36, 24, 0.135, 0.3], [1.58, 24, 0.125, 0.2], [1.8, 22, 0.11, 0.12]].forEach(([th, n, len, up], j) => {
      for (let i = 0; i < n; i++) {
        const az = ((i + (j % 2) * 0.5) / n) * Math.PI * 2 - Math.PI, a = Math.abs(az), k = 1 + 0.16 * Math.sin(i * 7.3 + j * 3.1);
        if ((th > 0.9 && a < 0.9) || (th > 1.2 && a < 1.5) || (th > 1.5 && a < 1.95)) continue; // chừa trán, tai
        sp(az, th, len * k, 0.105 + 0.016 * Math.sin(i * 3.7 + j), up + (a < 0.8 ? 0.5 : 0));
      }
    });
    for (const az of [-0.62, -0.38, -0.13, 0.12, 0.37, 0.62]) { const A = S(az, 0.88, 0.285); spike(o, A, [A[0] * 1.06, A[1] + 0.08, A[2] + 0.045], [A[0] * 1.12, A[1] + 0.16, A[2] - 0.02], 0.12, { th: 0.5, f: S(az, 1.1, 1), dark: 0.26, SEG: 8, K: 8 }); } // hàng trước dựng lên
    for (const [x, x1, y1] of [[-0.05, -0.1, 0.1], [-0.02, -0.035, 0.085], [0.025, 0.045, 0.1], [0.055, 0.115, 0.115]]) spike(o, [x, 0.2, 0.2], [x1 * 1.05, 0.235, 0.32], [x1, y1, 0.293], 0.062, { th: 0.6, f: [0, 0.3, 1], SEG: 8, K: 8 }); // sợi mái
  },
  // Sung Jin-Woo: tóc đen bồng nhiều lớp lọn nhọn ôm đầu, vài sợi vểnh trên đỉnh; mái dài rẽ lệch sang trái nhân vật, lọn giữa rủ tới giữa hai mắt
  jinwoo(o) {
    dome(o, 0.085, [[0, 0.2], [0.4, 0.165], [0.9, 0.09], [1.18, -0.02], [1.32, -0.1], [1.44, -0.08], [1.55, -0.01], [1.72, -0.09], [1.95, -0.2], [2.5, -0.24], [Math.PI, -0.24]]);
    for (const [th, y, r, w, as] of [
      [2.0, -0.29, 0.285, 0.13, [0, 0.24, 0.48, 0.72, 0.96, 1.16]],
      [1.62, -0.17, 0.325, 0.16, [0.13, 0.4, 0.68, 0.96, 1.22]],
      [1.22, -0.03, 0.352, 0.19, [0, 0.33, 0.67, 1.0, 1.32]],
      [0.86, 0.1, 0.368, 0.21, [0.18, 0.55, 0.92, 1.28, 1.6]],
      [0.5, 0.24, 0.335, 0.21, [0, 0.5, 1.0, 1.5]],
    ]) for (const a0 of as) for (const s of a0 ? [1, -1] : [1]) {
      const az = Math.PI - s * a0 + (s > 0 ? 0.04 : -0.03), k = 1 + 0.05 * Math.sin(a0 * 9 + th * 5 + s), A = S(az, th, 0.26), C = [Math.sin(az) * r * k, y - 0.03 * Math.cos(a0 * 11 + s), Math.cos(az) * r * k];
      spike(o, A, [Math.sin(az) * (r * 0.82 + 0.05), (A[1] + y) / 2 + 0.075, Math.cos(az) * (r * 0.82 + 0.05)], C, w, { th: 0.42, f: [Math.sin(az), 0.35, Math.cos(az)], dark: 0.24, SEG: 9, K: 10 });
    }
    both((s) => { // hai bên: lọn vểnh ngang, tóc phủ trên tai
      spike(o, [s * 0.1, 0.27, 0.05], [s * 0.27, 0.38, 0.12], [s * 0.345, 0.21, 0.09], 0.19, { th: 0.5 });
      spike(o, [s * 0.17, 0.21, 0.05], [s * 0.335, 0.25, 0.1], [s * 0.375, 0.05, 0.07], 0.2, { th: 0.5 });
      spike(o, [s * 0.21, 0.13, 0.03], [s * 0.345, 0.13, 0.06], [s * 0.335, -0.08, 0.05], 0.18, { th: 0.5, f: [s, 0.2, 0.5] });
      bang(o, s * 1.16, 1.1, s * 1.24, 1.8, 0.09, 0.32);
    });
    spike(o, [0.0, 0.32, -0.02], [0.0, 0.47, 0.02], [-0.13, 0.53, 0.02], 0.12, { SEG: 10, K: 10 }); spike(o, [0.04, 0.32, -0.04], [0.1, 0.44, -0.04], [0.23, 0.41, -0.02], 0.11, { SEG: 10, K: 10 });
    spike(o, [-0.03, 0.31, 0.03], [-0.14, 0.42, 0.1], [-0.28, 0.34, 0.1], 0.18); spike(o, [0.02, 0.31, -0.08], [0.02, 0.43, -0.18], [0.05, 0.4, -0.3], 0.16, { f: [0, 0.6, -1] });
    // mái: toả từ ngôi lệch, mảng dài hất sang phải nhân vật, mảng ngắn sang trái, hở một khe trán
    const PT = [0.075, 0.3, 0.13], fr = (x, y, z, w, out = 0.1) => spike(o, PT, [(PT[0] + x) / 2 + (x - PT[0]) * 0.2, 0.3 - Math.abs(x - PT[0]) * 0.12, (PT[2] + z) / 2 + out], [x, y, z], w, { th: 0.42, f: [x * 1.4, 0.35, 1], dark: 0.24, SEG: 12 });
    fr(-0.29, -0.03, 0.14, 0.14, 0.12); fr(-0.235, 0.0, 0.215, 0.13, 0.13); fr(-0.165, 0.035, 0.265, 0.12, 0.13); fr(-0.09, 0.02, 0.305, 0.12, 0.13); fr(-0.015, -0.03, 0.325, 0.12, 0.14); fr(0.035, 0.07, 0.31, 0.07, 0.13);
    fr(0.29, -0.03, 0.14, 0.14, 0.12); fr(0.24, 0.0, 0.21, 0.13, 0.13); fr(0.175, 0.03, 0.262, 0.11, 0.13); fr(0.135, 0.085, 0.285, 0.07, 0.13);
  },
  // David: undercut – khối tóc trên đỉnh vuốt dựng thành ngọn, ngả ra sau; dưới là chân tóc cạo sát, sau gáy có viền lọn rủ hình chữ V
  david(o) {
    o.stub = []; o.cut = [];
    dome(o, 0, [[0, 0.2], [0.72, 0.17], [0.92, 0.1], [1.08, -0.01], [1.2, -0.1], [1.36, -0.11], [1.5, -0.02], [1.7, -0.08], [1.92, -0.2], [2.5, -0.235], [Math.PI, -0.235]], o.stub);
    dome(o, 0.13, [[0, 0.185], [0.7, 0.175], [1.2, 0.165], [2.0, 0.13], [Math.PI, 0.09]]);
    // ba đường khắc zíc zắc trên thái dương
    both((s) => { for (const [a, b] of [[0.9, 1.06], [0.97, 1.22], [1.05, 1.37]]) { const q = [[a, b + 0.06], [a + 0.26, b - 0.07], [a + 0.5, b + 0.03], [a + 0.82, b - 0.05]].map(([az, th]) => S(s * az, th, 0.291)), t = taper(q, (u) => 0.0085 * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(u * 2 - 1), 4))), 18, 6); o.cut.push(t); } });
    const top = (A, B, C, w) => spike(o, A, B, C, w, { dark: 0.26, SEG: 12 });
    // hàng trước: ngọn lớn lệch phải nhân vật
    top([-0.09, 0.24, 0.13], [-0.18, 0.45, 0.3], [-0.12, 0.72, 0.13], 0.27); top([0.03, 0.25, 0.13], [0.04, 0.46, 0.3], [0.08, 0.62, 0.1], 0.25); top([0.13, 0.23, 0.12], [0.2, 0.4, 0.24], [0.24, 0.53, 0.07], 0.23);
    top([-0.17, 0.21, 0.09], [-0.32, 0.36, 0.18], [-0.32, 0.56, 0.06], 0.22); top([0.19, 0.19, 0.08], [0.33, 0.3, 0.15], [0.37, 0.42, 0.04], 0.2);
    // giữa đỉnh, hất dần ra sau
    top([-0.03, 0.3, 0.02], [-0.06, 0.54, 0.05], [-0.02, 0.64, -0.16], 0.27); top([0.1, 0.28, 0.0], [0.17, 0.48, 0.02], [0.18, 0.54, -0.17], 0.24); top([-0.13, 0.27, -0.01], [-0.25, 0.46, 0.0], [-0.22, 0.54, -0.18], 0.24);
    top([0.0, 0.3, -0.08], [0.02, 0.5, -0.17], [0.02, 0.52, -0.37], 0.27);
    both((s) => {
      top([s * 0.21, 0.15, 0.05], [s * 0.37, 0.2, 0.1], [s * 0.44, 0.33, 0.0], 0.17); top([s * 0.22, 0.12, 0.0], [s * 0.37, 0.12, 0.02], [s * 0.42, 0.2, -0.09], 0.15);
      top([s * 0.21, 0.17, -0.05], [s * 0.38, 0.28, -0.09], [s * 0.38, 0.38, -0.22], 0.2); top([s * 0.12, 0.25, -0.11], [s * 0.21, 0.41, -0.25], [s * 0.2, 0.41, -0.41], 0.23);
      top([s * 0.19, 0.14, -0.12], [s * 0.34, 0.18, -0.21], [s * 0.36, 0.22, -0.34], 0.18);
      spike(o, [s * 0.24, 0.14, 0.03], [s * 0.35, 0.15, 0.05], [s * 0.345, 0.045, 0.03], 0.12, { th: 0.45, f: [s, 0.2, 0.3], SEG: 9 });
    });
    // gáy: hai hàng lọn rủ, hàng dưới dài dần vào giữa thành chữ V
    for (const [th, w, r, list] of [[1.12, 0.15, 0.345, [[0, -0.12], [0.24, -0.07], [0.48, -0.01], [0.72, 0.03], [0.96, 0.05], [1.2, 0.06], [1.42, 0.07]]], [0.8, 0.18, 0.385, [[0.13, 0.03], [0.4, 0.07], [0.68, 0.11], [0.96, 0.14], [1.24, 0.15]]]])
      for (const [a0, y] of list) for (const s of a0 ? [1, -1] : [1]) { const az = Math.PI - s * a0, A = S(az, th, 0.27); spike(o, A, [Math.sin(az) * (r + 0.02), (A[1] + y) / 2 + 0.07, Math.cos(az) * (r + 0.02)], [Math.sin(az) * r, y, Math.cos(az) * r], w, { th: 0.45, f: [Math.sin(az), 0.25, Math.cos(az)], dark: 0.26, SEG: 9, K: 10 }); }
    // vài sợi mái rủ trước trán
    const fr = (x0, x1, y1, z1, w) => spike(o, [x0, 0.23, 0.18], [x0 + (x1 - x0) * 1.15, 0.27, 0.37], [x1, y1, z1], w, { th: 0.5, f: [x1, 0.3, 1], SEG: 12, K: 10 });
    fr(-0.03, -0.055, 0.035, 0.315, 0.075); fr(-0.08, -0.15, 0.1, 0.285, 0.07); fr(-0.12, -0.225, 0.11, 0.23, 0.07); fr(0.05, 0.12, 0.09, 0.295, 0.075); fr(0.1, 0.2, 0.115, 0.25, 0.065);
  },
};
const cache = {};
export function gokuRefHair(head, color, kind, extra = {}) { // extra: màu các khối riêng { stub, cut }
  const g = cache[kind] || (cache[kind] = (() => { const o = { lit: [], shd: [], all: [] }; STYLE[kind](o); return { lit: merge(o.lit), shd: merge(o.shd), line: merge(o.all, 0.0075), ...(o.stub && { stub: merge(o.stub), cut: merge(o.cut) }) }; })());
  const c = new THREE.Color(color), l = c.getHSL({}).l, dark = l < 0.2;
  const main = dark ? c.clone().lerp(new THREE.Color('#5a5a6c'), 0.16) : c, sh = dark ? c.clone().multiplyScalar(0.42) : l > 0.85 ? c.clone().lerp(new THREE.Color('#5a6c9a'), 0.42) : c.clone().multiply(new THREE.Color().setRGB(0.72, 0.5, 0.42)).lerp(c, c.b > c.r ? 0.45 : 0.12);
  const hex = (q) => '#' + q.getHexString();
  for (const [geo, mat, out] of [[g.lit, toon(hex(main))], [g.shd, toon(hex(sh))], [g.line, outlineMat, 1], ...(g.stub ? [[g.stub, toon(extra.stub)], [g.cut, toon(extra.cut)]] : [])]) { const m = new THREE.Mesh(geo, mat); m.castShadow = !out; if (out) m.userData.outline = true; head.add(m); }
}
