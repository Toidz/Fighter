// Tóc dựng theo ảnh mẫu. Goku: 'base' (thường, God, Bản năng vô cực), 'ssj' (Siêu Saiyan 2, Blue), 'ss3' (Siêu Saiyan 3);
// Broly: 'broly' (thường), 'lssj' (Legendary Super Saiyan); Zoro: 'zoro'; Sung Jin-Woo: 'jinwoo';
// Dương Tiễn: 'yangjian'; Gojo: 'gojo'; Toji: 'toji'; Sukuna: 'sukuna'; Geto: 'geto'; Yuta: 'yuta'; David: 'david';
// Kaido: 'kaido' (kèm ria mép và râu cằm); Tanjiro: 'tanjiro'; Zenitsu: 'zenitsu'; Muzan: 'muzan'; Tengen: 'tengen'; Itachi: 'itachi'; Naruto: 'naruto'; Sasuke: 'sasuke'.
// Khối phụ tuỳ kiểu: chân tóc cạo sát 'stub' (David, Gojo, Sukuna), đường khắc 'cut' (David; Itachi: dây buộc), gốc sẫm 'root' (Tanjiro), ngọn khác màu 'tip' (Zenitsu).
// Mỗi kiểu gồm chỏm tóc phồng + các mũi tóc dày, cong, vuốt nhọn; gộp thành 3 khối (màu chính, mảng tối, viền đen) và dựng một lần rồi dùng lại.
// Toạ độ quanh tâm đầu: +x = bên trái nhân vật (bên phải người xem), +y lên, +z ra trước.
import * as THREE from 'three';
import { toon, outlineMat } from './gfx.js';
import { merge, taper } from './sculpt.js';

const V = (a) => new THREE.Vector3(...a), K0 = 12, SEG0 = 16;
function build(pos, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// tách các mặt của một khối thành phần sáng / phần tối mà vẫn dùng chung pháp tuyến (không lộ đường nối)
const sub = (g, idx) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setIndex(idx); return q; };

// mũi tóc cong A → B → C, gốc rộng w, dày th; mặt rộng quay về hướng f (mặc định: hướng toả ra từ tâm đầu, ưu tiên phía trước). Cạnh dưới là mảng tối.
// blunt: ngọn cắt ngang (bản rộng đều); seg = [u, khối gốc, khối ngọn]: từ gốc tới u thuộc khối gốc, phần còn lại thuộc khối ngọn (null: màu thường), ranh giới răng cưa
function spike(o, A, B, C, w, { th = 0.62, f = null, dark = 0.3, SEG = SEG0, K = K0, blunt = 0, seg = null, wave = 0, freq = 2, ph = 0 } = {}) { // wave: biên độ gợn sóng ngang (tóc dài uốn) // SEG, K: số đốt dọc / ngang (mũi nhỏ dùng ít hơn cho nhẹ)
  const cv = new THREE.QuadraticBezierCurve3(V(A), V(B), V(C)), mid = cv.getPoint(0.4);
  const f0 = f ? V(f).normalize() : new THREE.Vector3(mid.x * 0.35, 0.05, mid.z >= -0.12 ? 1 : -1).normalize();
  const pos = [], fr = [], L = SEG + (blunt ? 1 : 0), sb = seg ? Math.round(seg[0] * SEG) : -1;
  const at = (i, u) => {
    const q = cv.getPoint(u), t = cv.getTangent(u), nor = f0.clone().addScaledVector(t, -f0.dot(t)); if (nor.lengthSq() < 1e-5) nor.set(0, 1, 0).addScaledVector(t, -t.y); nor.normalize();
    const side = new THREE.Vector3().crossVectors(t, nor).normalize(), h = blunt ? (i > SEG ? 0.002 : (w / 2) * (0.6 + 0.4 * Math.min(1, u * 1.5))) : (w / 2) * Math.max(0.006, (1 - Math.pow(u, 1.75)) * (0.9 + 0.22 * Math.sin(Math.PI * Math.min(1, u * 1.7))));
    if (wave) q.addScaledVector(side, wave * Math.min(1, u * 2.5) * Math.sin(u * freq * Math.PI * 2 + ph));
    return { q, side, nor, h };
  };
  for (let i = 0; i <= L; i++) {
    const u = Math.min(1, i / SEG), F = at(i, u), F2 = i === sb && i < SEG ? [at(i, u - 0.6 / SEG), at(i, u + 0.6 / SEG)] : null; fr.push(F); // F2: vòng đỉnh so le ở ranh giới 2 màu
    for (let k = 0; k < K; k++) { const { q, side, nor, h } = F2 ? F2[k & 1] : F; const a = (k / K) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), v = q.clone().addScaledVector(side, c * h).addScaledVector(nor, Math.sign(s) * Math.pow(Math.abs(s), 1.25) * h * th); pos.push(v.x, v.y, v.z); }
  }
  // cạnh bụng (phía lõm của đường cong, hoặc cạnh thấp hơn) tô tối
  const bend = V(A).add(V(C)).multiplyScalar(0.5).sub(V(B)), sg = (fr[(SEG * 3) >> 3].side.dot(bend) + fr[(SEG * 3) >> 3].side.y * -0.12) > 0 ? 1 : -1, lit = [], shd = [], lo = [], hi = [], M = SEG >> 1;
  const vol = new THREE.Vector3().crossVectors(V(pos.slice(M * K * 3, M * K * 3 + 3)).sub(fr[M].q), V(pos.slice((M * K + (K >> 2)) * 3, (M * K + (K >> 2)) * 3 + 3)).sub(fr[M].q)).dot(cv.getTangent(0.5)) > 0;
  for (let i = 0; i < L; i++) for (let k = 0; k < K; k++) {
    const x = i * K + k, y = i * K + (k + 1) % K, c = Math.cos(((k + 0.5) / K) * Math.PI * 2) * sg, low = seg && i < sb, part = seg && (low ? seg[1] && lo : seg[2] && hi), to = part || (c > 1 - 2 * dark ? shd : lit);
    vol ? to.push(x, y, x + K, y, y + K, x + K) : to.push(x, x + K, y, y, x + K, y + K);
  }
  const g = build(pos, [...lit, ...shd, ...lo, ...hi]); o.all.push(g);
  for (const [idx, part] of [[lit, o.lit], [shd, o.shd], [lo, seg && seg[1]], [hi, seg && seg[2]]]) if (idx.length) part.push(sub(g, idx));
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
// lọn mái mảnh: từ chân tóc trên trán (x0) vồng ra trước rồi rủ tới (x1, y1) sát mặt
const fringe = (o, x0, x1, y1, w, lift = 0, dark = 0.22) => { const R = 0.318 + lift, z = Math.sqrt(Math.max(0.01, R * R - x1 * x1 - y1 * y1)); spike(o, [x0 * 0.8, 0.345, 0.06], [x0 + (x1 - x0) * 0.8, 0.31, z + 0.075 - Math.abs(x1) * 0.08], [x1, y1, z], w, { th: 0.42, f: [x1 * 1.4, 0.35, 1], dark, SEG: 12, K: 10 }); };
// tóc dựng: các vòng mũi nhọn chĩa ra ngoài rồi cong theo độ vểnh up; list = [[góc từ đỉnh, dài, rộng, up, [góc quanh đầu…]]…]
const burst = (o, list) => { for (const [th, len, w, up, azs] of list) for (const a0 of azs) for (const s of a0 === Math.PI ? [1] : [1, -1]) {
  const az = s * a0 + 0.09 * Math.sin(a0 * 13 + th * 7 + s * 2), k = len * (1 + 0.2 * Math.sin(a0 * 9 + th * 5 + s * 1.7)), n = S(az, th, 1), A = n.map((v) => v * (0.235 + 0.07 * Math.max(0, n[1])));
  const out = up < 0 ? 0.5 + 0.45 * Math.abs(Math.sin(az)) : 0.92, h = k * (a0 < 1.5 ? s * 0.62 : 0.34 * Math.sin(a0 * 5 + th * 11 + s * 2.6)), T = [Math.cos(az) * h, 0, -Math.sin(az) * h]; // h: ngọn quặp sang bên (lọn trước tai vuốt ra sau)
  spike(o, A, A.map((v, i) => v + n[i] * k * 0.68 - (i === 1 && up > 0 ? up * k * 0.15 : 0) - T[i] * 0.35), A.map((v, i) => v + n[i] * k * out + T[i] + (i === 1 ? up * k * 0.62 : 0)), w, { th: 0.5, f: [n[0], 0.45, n[2]], dark: 0.24, SEG: 10, K: 10 });
} };
// tóc rủ ôm đầu xếp lớp từ dưới lên; list = [[góc chân tóc, y ngọn, bán kính ngọn, rộng, [góc lệch so với giữa gáy…]]…]
const layers = (o, list, puff, dark = 0.24) => { for (const [th, y, r, w, as] of list) for (const a0 of as) for (const s of a0 ? [1, -1] : [1]) {
  const az = Math.PI - s * a0 + (s > 0 ? 0.04 : -0.03), k = 1 + 0.04 * Math.sin(a0 * 9 + th * 5 + s), A = S(az, th, 0.26), y1 = y - 0.03 * Math.cos(a0 * 11 + s);
  spike(o, A, [Math.sin(az) * (r * 0.82 + 0.05), (A[1] + y) / 2 + puff, Math.cos(az) * (r * 0.82 + 0.05)], [Math.sin(az) * r * k, y1, Math.cos(az) * r * k], w, { th: 0.36, f: [Math.sin(az), 0.3, Math.cos(az)], dark, SEG: 9, K: 10 });
} };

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
  // Goku SSJ4 (theo ảnh 4 góc): chỏm nhiều mũi toả hình sao, mái rẽ giữa vồng sang hai bên hở trán, tai lộ ra,
  // lọn dài sau tai đổ xuống trước ngực, sau lưng là bờm nhiều lớp lọn to xếp như lá
  ssj4(o) {
    dome(o, 0.09, [[0, 0.215], [0.35, 0.205], [0.75, 0.15], [1.08, 0.1], [1.32, 0.09], [1.58, 0.12], [1.85, -0.05], [2.1, -0.2], [2.5, -0.23], [Math.PI, -0.23]]);
    // chỏm: ba mũi cao giữa đỉnh, hai bên toả ngang dần
    spike(o, [0.0, 0.27, 0.02], [-0.1, 0.5, 0.09], [0.04, 0.66, -0.01], 0.23);
    spike(o, [-0.1, 0.26, 0.03], [-0.19, 0.47, 0.08], [-0.32, 0.57, 0.0], 0.22);
    spike(o, [0.1, 0.26, 0.03], [0.2, 0.47, 0.08], [0.28, 0.6, -0.03], 0.22);
    both((s) => {
      spike(o, [s * 0.16, 0.23, 0.02], [s * 0.34, 0.43, 0.07], [s * 0.51, 0.43, -0.01], 0.23);
      spike(o, [s * 0.2, 0.17, 0.0], [s * 0.4, 0.27, 0.05], [s * 0.57, 0.2, -0.03], 0.22);
      spike(o, [s * 0.2, 0.14, -0.12], [s * 0.41, 0.19, -0.14], [s * 0.53, 0.04, -0.2], 0.18);
      spike(o, [s * 0.04, 0.27, 0.12], [s * 0.13, 0.47, 0.25], [s * 0.34, 0.42, 0.18], 0.19); // lớp trước: hất lên rồi ngả ra ngoài
      spike(o, [s * 0.1, 0.26, -0.1], [s * 0.23, 0.48, -0.22], [s * 0.36, 0.49, -0.37], 0.27, { f: [s * 0.4, 0.6, -1] });
      spike(o, [s * 0.18, 0.17, -0.14], [s * 0.4, 0.27, -0.3], [s * 0.54, 0.22, -0.42], 0.25, { f: [s * 0.5, 0.4, -1] });
      // xoáy tóc sau đỉnh đầu
      spike(o, [s * 0.02, 0.19, -0.26], [s * 0.13, 0.27, -0.42], [s * 0.26, 0.2, -0.48], 0.17, { f: [s * 0.3, 0.3, -1] });
      // mái: từ ngôi giữa vồng ra trước rồi quặp xuống hai thái dương
      spike(o, [s * 0.005, 0.28, 0.17], [s * 0.1, 0.34, 0.34], [s * 0.105, 0.15, 0.29], 0.085, { th: 0.45, f: [s * 0.3, 0.3, 1], dark: 0.24 });
      spike(o, [s * 0.01, 0.29, 0.16], [s * 0.19, 0.37, 0.37], [s * 0.215, 0.07, 0.265], 0.14, { th: 0.48, f: [s * 0.4, 0.35, 1], dark: 0.24 });
      spike(o, [s * 0.04, 0.3, 0.13], [s * 0.32, 0.36, 0.28], [s * 0.295, -0.01, 0.17], 0.17, { th: 0.48, f: [s * 0.8, 0.35, 1], dark: 0.24 });
      spike(o, [s * 0.11, 0.27, 0.07], [s * 0.39, 0.29, 0.17], [s * 0.39, 0.07, 0.08], 0.14, { th: 0.48, f: [s, 0.3, 0.6], dark: 0.24 });
      // lọn dài sau tai: đổ qua vai ra trước ngực, ngoài cùng hất nhẹ
      spike(o, [s * 0.22, -0.05, -0.16], [s * 0.34, -0.36, 0.05], [s * 0.2, -0.7, 0.34], 0.12, { th: 0.5, f: [s, 0, 0.6] });
      spike(o, [s * 0.2, -0.08, -0.18], [s * 0.38, -0.42, -0.02], [s * 0.3, -0.76, 0.29], 0.13, { th: 0.5, f: [s, 0, 0.4] });
      spike(o, [s * 0.18, -0.04, -0.2], [s * 0.43, -0.3, -0.18], [s * 0.47, -0.54, -0.04], 0.15, { th: 0.45, f: [s, 0.1, 0.2] });
    });
    spike(o, [0.0, 0.27, -0.1], [0.01, 0.53, -0.22], [-0.04, 0.58, -0.43], 0.28, { f: [0, 0.6, -1] });
    spike(o, [0.0, 0.19, -0.27], [0.0, 0.14, -0.46], [0.03, 0.0, -0.5], 0.2, { f: [0, 0.3, -1] });
    // bờm sau lưng: xếp từ trên xuống, [gốc y, gốc z, rộng, các ngọn]
    for (const [y0, z0, w, tips] of [
      [0.16, -0.22, 0.29, [[-0.47, -0.06, -0.4], [0.47, -0.04, -0.4], [-0.18, -0.12, -0.52], [0.18, -0.1, -0.52]]],
      [0.04, -0.27, 0.29, [[-0.42, -0.29, -0.32], [0.42, -0.27, -0.32], [-0.23, -0.34, -0.47], [0.23, -0.33, -0.47], [0.0, -0.3, -0.54]]],
      [-0.12, -0.3, 0.27, [[-0.36, -0.5, -0.28], [0.36, -0.48, -0.28], [-0.13, -0.56, -0.43], [0.13, -0.55, -0.43]]],
      [-0.28, -0.31, 0.25, [[-0.2, -0.68, -0.32], [0.2, -0.66, -0.32], [0.0, -0.78, -0.36]]],
    ]) for (const [x, y, z] of tips) spike(o, [x * 0.3, y0, z0], [x * 0.85, (y0 + y) / 2 + 0.08, z - 0.09], [x, y, z], w, { th: 0.45, f: [x * 1.2, 0.3, -1], dark: 0.24, SEG: 12, K: 10 });
  },
  // Superman (theo ảnh 4 góc): chải ngược bóng gọn, rẽ ngôi bên trái nhân vật, mái vồng cao hất sang phải, tóc mai, gáy ngắn, lọn xoăn chữ S trước trán
  superman(o) {
    dome(o, 0.055, [[0, 0.2], [0.5, 0.205], [0.85, 0.175], [1.02, 0.07], [1.13, -0.09], [1.27, -0.08], [1.38, 0.07], [1.65, 0.08], [1.9, -0.08], [2.3, -0.17], [Math.PI, -0.19]]);
    const lk = (A, B, C, w, f, th = 0.4) => spike(o, A, B, C, w, { th, f, dark: 0.22, SEG: 14, K: 10 });
    // mái vồng: từ đường ngôi vuốt lên, đổ sang bên phải nhân vật rồi ôm ra sau
    lk([0.13, 0.23, 0.17], [-0.05, 0.43, 0.3], [-0.25, 0.22, 0.13], 0.17, [-0.2, 0.6, 1]);
    lk([0.15, 0.25, 0.11], [-0.04, 0.48, 0.19], [-0.29, 0.22, 0.01], 0.19, [-0.2, 1, 0.5]);
    lk([0.15, 0.26, 0.04], [-0.04, 0.47, 0.05], [-0.28, 0.2, -0.13], 0.19, [-0.2, 1, 0]);
    lk([0.14, 0.26, -0.04], [-0.03, 0.43, -0.12], [-0.24, 0.16, -0.23], 0.18, [-0.2, 1, -0.3]);
    lk([0.1, 0.25, -0.1], [0.0, 0.39, -0.25], [-0.13, 0.12, -0.3], 0.17, [0, 0.8, -0.8]);
    // bên kia đường ngôi: chải xuôi ra sau
    for (const [A, B, C, w] of [[[0.17, 0.23, 0.14], [0.29, 0.29, 0.04], [0.27, 0.16, -0.13], 0.12], [[0.18, 0.24, 0.06], [0.27, 0.34, -0.08], [0.2, 0.17, -0.23], 0.13], [[0.14, 0.26, -0.03], [0.16, 0.37, -0.2], [0.09, 0.15, -0.3], 0.14]]) lk(A, B, C, w, [0.6, 1, 0]);
    // hai bên: các lọn nằm ngang chải từ thái dương ra sau tai
    both((s) => {
      for (const [a0, th0, a1, th1, w] of [[0.8, 1.0, 1.9, 1.05, 0.1], [0.95, 1.18, 2.15, 1.25, 0.1], [0.75, 0.82, 2.1, 0.82, 0.12], [1.7, 1.28, 2.55, 1.6, 0.11], [1.5, 0.75, 2.7, 1.15, 0.13]]) lk(S(s * a0, th0, 0.29), S((s * (a0 + a1)) / 2, (th0 + th1) / 2 - 0.1, 0.325), S(s * a1, th1, 0.287), w, S((s * (a0 + a1)) / 2, (th0 + th1) / 2, 1), 0.3);
    });
    // gáy: ba lớp lọn ngắn xuôi xuống
    layers(o, [[1.95, -0.19, 0.245, 0.09, [0, 0.18, 0.36, 0.54, 0.72, 0.9]], [1.45, -0.08, 0.28, 0.12, [0.1, 0.34, 0.6, 0.88]], [0.85, 0.07, 0.3, 0.16, [0, 0.35, 0.7, 1.05]]], 0.02, 0.2);
    // lọn xoăn chữ S
    const curl = taper([[0.02, 0.26, 0.21], [-0.045, 0.245, 0.285], [-0.052, 0.19, 0.295], [-0.012, 0.155, 0.29], [0.016, 0.122, 0.288], [-0.004, 0.1, 0.288], [-0.03, 0.11, 0.288], [-0.028, 0.13, 0.29]], (t) => 0.022 * Math.pow(Math.max(0.03, 1 - t), 0.6), 36, 9); o.all.push(curl); o.lit.push(curl);
  },
  // Thor (theo ảnh 4 góc): trán cao, tóc vuốt ngược, nửa trên túm sau đầu, phần còn lại dài gợn sóng phủ vai và lưng; lẫn vài lọn sáng màu
  thor(o) {
    o.hi = [];
    dome(o, 0.05, [[0, 0.215], [0.4, 0.225], [0.75, 0.185], [1.05, 0.11], [1.3, 0.09], [1.6, 0.11], [1.9, -0.08], [2.4, -0.17], [Math.PI, -0.18]]);
    const lk = (A, B, C, w, f, q = {}) => spike(o, A, B, C, w, { th: 0.34, f, dark: 0.16, SEG: 16, K: 8, ...q }), HI = { seg: [1, o.hi, null] };
    // vuốt ngược từ chân tóc trên trán qua đỉnh đầu ra sau
    [-0.82, -0.57, -0.33, -0.1, 0.13, 0.36, 0.6, 0.84].forEach((a, i) => {
      const A = S(a, Math.acos(Math.min(0.77, 0.78 - a * a * 0.12)), 0.288), x = Math.sin(a) * 0.32;
      lk(A, [x * 1.1, 0.49 - Math.abs(a) * 0.08, 0.02], [x * 0.7, 0.12 - Math.abs(a) * 0.04, -0.31], 0.15, [x * 2, 1, 0.1], i % 3 === 1 ? HI : {});
    });
    both((s) => {
      // hai bên: chải qua trên tai ra sau
      lk(S(s * 0.9, 1.0, 0.29), [s * 0.37, 0.22, -0.04], [s * 0.1, 0.05, -0.31], 0.14, [s, 0.4, 0]);
      lk(S(s * 0.92, 1.12, 0.29), [s * 0.36, 0.17, -0.08], [s * 0.08, 0.0, -0.32], 0.1, [s, 0.2, 0], HI);
      lk(S(s * 0.75, 0.85, 0.29), [s * 0.34, 0.36, -0.12], [s * 0.05, 0.09, -0.33], 0.15, [s * 0.6, 1, -0.4]);
      // lọn gợn sóng sau tai, vắt ra trước vai
      const W = { wave: 0.024, freq: 2.2 };
      lk([s * 0.24, 0.02, -0.17], [s * 0.38, -0.34, -0.14], [s * 0.27, -0.66, 0.25], 0.13, [s, 0, 0.7], { ...W, ph: s });
      lk([s * 0.25, 0.02, -0.14], [s * 0.44, -0.3, -0.1], [s * 0.38, -0.72, 0.16], 0.15, [s, 0, 0.5], { ...W, ph: 2 + s, ...HI });
      lk([s * 0.23, 0.04, -0.18], [s * 0.47, -0.28, -0.2], [s * 0.46, -0.66, 0.02], 0.17, [s, 0, 0.2], { ...W, ph: 4 });
      lk([s * 0.2, 0.06, -0.22], [s * 0.4, -0.3, -0.34], [s * 0.42, -0.72, -0.16], 0.18, [s * 0.8, 0, -0.5], { ...W, ph: 1 + s });
    });
    // lưng: hai lớp lọn dài gợn sóng
    [-0.2, 0, 0.2].forEach((x, i) => lk([x * 0.5, 0.1, -0.25], [x * 1.3, -0.2, -0.4], [x * 1.4, -0.66, -0.27], 0.3, [x, 0.1, -1], { th: 0.22, wave: 0.014, ph: i * 2 })); // lớp lót
    [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3].forEach((x, i) => lk([x * 0.6, 0.12, -0.28], [x * 1.15, -0.22, -0.47], [x * 1.15, -0.74 - (i % 2) * 0.08, -0.3], 0.18, [x, 0.1, -1], { wave: 0.022, freq: 2.3, ph: i * 1.9, ...(i % 3 === 0 ? HI : {}) }));
    [-0.22, -0.1, 0.02, 0.14, 0.25].forEach((x, i) => lk([x * 0.5, -0.02, -0.28], [x, -0.3, -0.42], [x * 1.3, -0.66 - (i % 2) * 0.06, -0.33], 0.16, [x, 0.1, -1], { wave: 0.02, freq: 2, ph: i * 2.4 + 1, ...(i % 2 ? HI : {}) }));
    const tie = new THREE.SphereGeometry(0.05, 12, 10); tie.deleteAttribute('uv'); tie.scale(1.3, 0.8, 0.9); tie.translate(0, 0.05, -0.325); o.all.push(tie); o.shd.push(tie);
  },
  // râu Thor: râu quai nón ôm hàm, ria mép, dưới cằm tết một bím nhỏ (màu riêng, gọi kèm tóc)
  thorbeard(o) {
    const lk = (A, B, C, w, f, q = {}) => spike(o, A, B, C, w, { th: 0.45, f, dark: 0.2, SEG: 8, K: 8, ...q });
    both((s) => {
      // tóc mai nối xuống hàm
      for (const [a, th, a1, th1, w] of [[1.42, 1.72, 1.3, 2.05, 0.07], [1.22, 1.95, 1.0, 2.3, 0.09], [1.02, 2.14, 0.72, 2.45, 0.1], [0.74, 2.3, 0.46, 2.6, 0.11], [0.46, 2.36, 0.24, 2.68, 0.11]]) lk(S(s * a, th, 0.268), S((s * (a + a1)) / 2, (th + th1) / 2, 0.31), S(s * a1, th1 + 0.08, 0.288), w, S((s * (a + a1)) / 2, (th + th1) / 2, 1));
      lk([s * 0.008, -0.108, 0.268], [s * 0.055, -0.106, 0.295], [s * 0.092, -0.147, 0.255], 0.034, [s * 0.3, 0.2, 1]); // ria mép
    });
    for (const [x, w] of [[-0.07, 0.1], [0, 0.11], [0.07, 0.1]]) lk([x, -0.19, 0.205], [x * 1.1, -0.27, 0.27], [x * 0.55, -0.34, 0.215], w, [x, 0, 1]); // chòm cằm
    // bím râu: các múi so le, buộc ở đuôi
    const bead = (x, y, z, rx, ry, rz, part) => { const g = new THREE.SphereGeometry(1, 10, 8); g.deleteAttribute('uv'); g.scale(rx, ry, rx * 0.85); g.rotateZ(rz); g.translate(x, y, z); o.all.push(g); part.push(g); };
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, k = 1 - i * 0.07; bead(s * 0.012, -0.335 - i * 0.036, 0.245 + i * 0.022, 0.027 * k, 0.037 * k, s * 0.55, i % 2 ? o.shd : o.lit); }
    bead(0, -0.552, 0.37, 0.02, 0.013, 0, o.shd);
    lk([0, -0.555, 0.372], [0.004, -0.59, 0.385], [0, -0.635, 0.378], 0.05, [0, 0, 1]);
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
  // Dương Tiễn: chân tóc nhọn giữa trán, tóc trên chải ngược từng lọn về búi tó vòng trên đỉnh; tóc dưới xoã thẳng quá vai, hai lọn mảnh rủ bên trán, lọn dài trước tai
  yangjian(o) {
    const line = [[0, 0.168], [0.16, 0.196], [0.5, 0.2], [0.78, 0.15], [0.94, 0.05], [1.08, -0.05], [1.22, -0.09], [1.36, -0.04], [1.5, 0.04], [1.66, 0.03], [1.9, -0.03], [2.4, -0.06], [Math.PI, -0.03]];
    dome(o, 0.045, line);
    const K = [0, 0.33, -0.085], yOf = (a) => { for (let i = 1; i < line.length; i++) if (a <= line[i][0]) { const [a0, y0] = line[i - 1], [a1, y1] = line[i]; return y0 + (y1 - y0) * (a - a0) / (a1 - a0); } return -0.03; };
    const comb = (az, w) => { // một lọn chải từ chân tóc về búi
      const th = Math.acos(yOf(Math.abs(az)) / 0.29) - 0.03, B = S(az, th * 0.52, 0.4), n = S(az, th * 0.6, 1);
      spike(o, [K[0] + Math.sin(az) * 0.07, K[1] - 0.012, K[2] + Math.cos(az) * 0.07], [B[0], B[1], B[2] - 0.02], S(az, th, 0.293), w, { th: 0.3, f: n, dark: 0.26, SEG: 12, K: 8 });
    };
    comb(0, 0.085); for (const [a, w] of [[0.24, 0.1], [0.48, 0.11], [0.72, 0.12], [0.96, 0.13], [1.4, 0.15], [1.68, 0.15], [1.96, 0.15], [2.24, 0.15], [2.52, 0.15], [2.8, 0.15]]) both((s) => comb(s * a, w)); comb(Math.PI, 0.15);
    // tóc xoã sau lưng: hai lớp, ngọn dài ngắn xen kẽ
    const fall = (a, th, r, y, w, r2) => both((s) => { if (s < 0 && !a) return; const az = Math.PI - s * a; spike(o, S(az, th, 0.262), [Math.sin(az) * r, -0.32, Math.cos(az) * r], [Math.sin(az) * r2, y, Math.cos(az) * r2 - 0.02], w, { th: 0.62, f: [Math.sin(az), 0.1, Math.cos(az)], dark: 0.34, SEG: 12, K: 8 }); });
    for (const [a, y] of [[0, -0.98], [0.3, -0.9], [0.6, -0.96], [0.9, -0.86], [1.18, -0.8]]) fall(a, 1.5, 0.35, y, 0.17, 0.4);
    for (const [a, y] of [[0.15, -0.84], [0.45, -0.88], [0.76, -0.78], [1.06, -0.74]]) fall(a, 1.34, 0.375, y, 0.115, 0.42);
    both((s) => {
      spike(o, [s * 0.262, -0.02, -0.075], [s * 0.36, -0.36, -0.06], [s * 0.35, -0.84 + s * 0.03, 0.2], 0.13, { th: 0.42, f: [s, 0, 0.3], SEG: 14, K: 8 });    // lọn sau tai vắt ra trước vai
      spike(o, [s * 0.252, 0.03, 0.11], [s * 0.285, -0.34, 0.11], [s * 0.24, -0.76 - s * 0.03, 0.31], 0.06, { th: 0.5, f: [s, 0, 0.5], SEG: 14, K: 8 });          // lọn dài trước tai
      bang(o, s * 0.42, 0.74, s * 0.94, s > 0 ? 1.6 : 1.46, 0.04, 0.338);                                                                                      // sợi mảnh rủ bên trán
    });
    // búi tó: các lọn cuộn thành vòng, ngả ra sau, xoè rộng dần lên trên
    const N = [0, 0.94, -0.34], F = [0, 0.34, 0.94], loop = [[0, 0.045], [0.09, 0.064], [0.18, 0.05], [0.232, -0.015], [0.2, -0.1], [0.11, -0.128], [0.0, -0.062]];
    [-1, -0.5, 0, 0.5, 1].forEach((x, i) => { const g = taper(loop.map(([h, q]) => [x * (0.045 + h * 0.2 * (1 - h)),  K[1] + N[1] * h * (1 - 0.13 * x * x) + F[1] * q, K[2] + N[2] * h * (1 - 0.13 * x * x) + F[2] * q * (1 - 0.12 * x * x)]), () => (i === 0 || i === 4 ? 0.026 : 0.032), 22, 8); o.all.push(g); o.lit.push(g); });
    spike(o, [0, 0.33, -0.09], [0, 0.45, -0.1], [0, 0.5, -0.14], 0.13, { th: 0.7, SEG: 8, K: 8 }); // lõi búi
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
  // Gojo: tóc trắng ánh tím xù, mũi nhọn ngắn toả quanh đầu, trên đỉnh các mũi cong cao; mái nhiều lọn mảnh rủ tới mắt; gáy cạo ngắn màu tím nhạt, mép cắt ngang
  gojo(o) {
    o.stub = [];
    dome(o, 0, [[0, 0.2], [0.8, 0.15], [1.1, 0.0], [1.3, -0.07], [1.5, 0.0], [1.75, -0.12], [2.05, -0.215], [Math.PI, -0.22]], o.stub);
    dome(o, 0.1, [[0, 0.17], [0.8, 0.13], [1.3, 0.05], [2.0, 0.03], [Math.PI, 0.02]]);
    // [góc từ đỉnh, dài, rộng, độ vểnh, các góc quanh đầu]
    burst(o, [
      [1.5, 0.21, 0.17, -1.1, [1.75, 2.02, 2.3, 2.58, 2.86, Math.PI]],
      [1.36, 0.22, 0.17, -0.45, [1.45, 1.72, 2.0, 2.3, 2.6, 2.9]],
      [1.14, 0.23, 0.17, 0.0, [1.2, 1.5, 1.8, 2.12, 2.46, 2.8, Math.PI]],
      [0.92, 0.25, 0.18, 0.25, [1.0, 1.32, 1.66, 2.02, 2.4, 2.8]],
      [0.68, 0.25, 0.18, 0.4, [0.75, 1.15, 1.58, 2.02, 2.5, 2.95]],
      [0.42, 0.24, 0.18, 0.4, [0.5, 1.2, 1.9, 2.6]],
    ]);
    const top = (A, B, C, w) => spike(o, A, B, C, w, { dark: 0.24, SEG: 12, K: 10 }); // đỉnh: mũi cong như lưỡi lửa, cao nhất hơi lệch trái nhân vật
    top([0.03, 0.32, 0.03], [0.16, 0.46, 0.05], [0.11, 0.64, 0.0], 0.19); top([-0.05, 0.32, 0.05], [-0.13, 0.46, 0.08], [-0.05, 0.58, 0.03], 0.18); top([-0.12, 0.28, 0.03], [-0.25, 0.42, 0.05], [-0.17, 0.57, 0.0], 0.18);
    top([0.13, 0.28, 0.02], [0.28, 0.39, 0.04], [0.25, 0.56, -0.02], 0.18); top([0.0, 0.32, -0.08], [0.06, 0.46, -0.14], [-0.03, 0.56, -0.18], 0.19);
    both((s) => top([s * 0.19, 0.2, 0.08], [s * 0.34, 0.28, 0.13], [s * 0.42, 0.28 + s * 0.03, 0.07], 0.16));
    // mái: lớp ngoài nhiều lọn mảnh so le, lọn giữa dài nhất rơi giữa hai mắt
    for (const [x0, x1, y1, w] of [[-0.17, -0.285, -0.08, 0.1], [-0.14, -0.24, 0.0, 0.1], [-0.1, -0.185, 0.045, 0.095], [-0.07, -0.125, 0.06, 0.085], [-0.03, -0.045, -0.035, 0.1], [0.0, 0.01, 0.05, 0.08], [0.03, 0.055, 0.015, 0.09], [0.07, 0.115, 0.06, 0.085], [0.1, 0.175, 0.03, 0.095], [0.14, 0.235, 0.0, 0.1], [0.17, 0.285, -0.08, 0.1]]) fringe(o, x0, x1, y1, w);
    for (const [x0, x1, y1, w] of [[-0.1, -0.15, 0.13, 0.12], [-0.02, -0.085, 0.12, 0.12], [0.05, 0.085, 0.12, 0.12], [0.11, 0.145, 0.13, 0.12]]) fringe(o, x0, x1, y1, w, 0.02);
  },
  // Toji: tóc đen thẳng ôm đầu, đỉnh tròn mượt; một lọn dài chĩa ngang bên phải nhân vật; mái nhọn chạm lông mày, tóc mai phủ quanh tai hất ra ngoài, gáy dài lởm chởm
  toji(o) {
    dome(o, 0.105, [[0, 0.2], [0.4, 0.165], [0.9, 0.09], [1.18, -0.02], [1.32, -0.06], [1.44, -0.02], [1.6, 0.0], [1.78, -0.12], [2.0, -0.21], [2.5, -0.24], [Math.PI, -0.24]]);
    layers(o, [
      [2.0, -0.34, 0.235, 0.13, [0, 0.21, 0.42, 0.64, 0.86, 1.06]],
      [1.7, -0.24, 0.275, 0.17, [0.1, 0.36, 0.64, 0.94, 1.2]],
      [1.0, -0.06, 0.318, 0.3, [0, 0.4, 0.8, 1.2]],
      [0.42, 0.1, 0.335, 0.34, [0.2, 0.62, 1.04, 1.44]],
    ], 0.05, 0.08);
    spike(o, [-0.04, 0.35, 0.02], [-0.27, 0.39, 0.08], [-0.45, 0.235, 0.08], 0.23, { th: 0.4, dark: 0.16, f: [-0.5, 1, 0.3], SEG: 14, K: 10 }); // lọn chĩa ngang
    spike(o, [0.02, 0.36, -0.06], [0.2, 0.44, 0.02], [0.35, 0.17, 0.06], 0.25, { th: 0.36, f: [0.6, 1, 0.3], dark: 0.16, SEG: 14, K: 10 });  // gờ ngôi lệch bên trái nhân vật
    both((s) => {
      spike(o, [s * 0.18, 0.24, 0.05], [s * 0.345, 0.17, 0.08], [s * 0.405, 0.03, 0.07], 0.17, { th: 0.4, f: [s, 0.3, 0.6], SEG: 12, K: 10 });
      spike(o, [s * 0.23, 0.14, 0.02], [s * 0.32, 0.05, 0.05], [s * 0.35, -0.08, 0.06], 0.14, { th: 0.4, f: [s, 0.1, 0.5], SEG: 12, K: 10 });
      spike(o, [s * 0.24, -0.04, -0.1], [s * 0.26, -0.18, -0.1], [s * 0.285, -0.31, -0.07], 0.1, { th: 0.5, f: [s, 0, 0.3], SEG: 12, K: 10 });
    });
    for (const [x0, x1, y1, w] of [[-0.17, -0.285, -0.1, 0.12], [-0.14, -0.235, -0.01, 0.12], [-0.1, -0.17, 0.05, 0.115], [-0.05, -0.105, 0.045, 0.1], [-0.02, -0.035, 0.015, 0.1], [0.02, 0.03, 0.06, 0.095], [0.06, 0.09, 0.035, 0.1], [0.1, 0.16, 0.05, 0.115], [0.14, 0.23, -0.01, 0.12], [0.17, 0.285, -0.1, 0.12]]) fringe(o, x0, x1, y1, w + 0.015, 0, 0.13);
    for (const [x0, x1] of [[-0.12, -0.15], [-0.04, -0.06], [0.04, 0.05], [0.12, 0.145]]) fringe(o, x0, x1, 0.13, 0.17, 0.02, 0.1);
  },
  // Sukuna: tóc hồng ngắn dựng ngược, mũi to bản hất lên và ra ngoài, trán hở với chân tóc lởm chởm; hai bên và gáy cạo sát màu nâu sẫm
  sukuna(o) {
    o.stub = [];
    dome(o, 0, [[0, 0.215], [0.75, 0.19], [0.95, 0.1], [1.1, 0.0], [1.22, -0.06], [1.36, -0.04], [1.52, 0.02], [1.75, -0.12], [2.05, -0.205], [Math.PI, -0.21]], o.stub);
    dome(o, 0.1, [[0, 0.21], [0.7, 0.19], [1.2, 0.13], [2.0, 0.1], [Math.PI, 0.08]]);
    burst(o, [
      [1.34, 0.19, 0.18, -1.1, [1.62, 1.92, 2.22, 2.52, 2.84, Math.PI]],
      [1.2, 0.21, 0.18, -0.4, [1.42, 1.74, 2.06, 2.38, 2.7, 3.0]],
      [0.98, 0.22, 0.18, 0.1, [1.12, 1.44, 1.78, 2.14, 2.5, 2.88]],
      [0.76, 0.23, 0.19, 0.3, [0.9, 1.28, 1.68, 2.1, 2.54, 2.98]],
      [0.5, 0.22, 0.19, 0.4, [0.62, 1.2, 1.8, 2.42, 3.0]],
    ]);
    const top = (A, B, C, w) => spike(o, A, B, C, w, { dark: 0.24, SEG: 12, K: 10 });
    top([-0.03, 0.32, 0.06], [-0.13, 0.46, 0.1], [-0.05, 0.57, 0.03], 0.18); top([0.05, 0.32, 0.06], [0.05, 0.46, 0.12], [0.12, 0.56, 0.02], 0.18); top([0.13, 0.28, 0.04], [0.2, 0.42, 0.08], [0.26, 0.5, 0.0], 0.17); top([-0.13, 0.28, 0.04], [-0.24, 0.4, 0.08], [-0.2, 0.52, 0.0], 0.17); top([0, 0.32, -0.08], [0.05, 0.46, -0.14], [-0.02, 0.54, -0.18], 0.18);
    both((s) => { top([s * 0.13, 0.17, 0.03], [s * 0.3, 0.26, 0.1], [s * 0.4, 0.34 + s * 0.02, 0.05], 0.19); top([s * 0.14, 0.14, 0.02], [s * 0.32, 0.17, 0.08], [s * 0.42, 0.2 - s * 0.02, 0.02], 0.18); top([s * 0.15, 0.12, 0.0], [s * 0.32, 0.12, 0.04], [s * 0.39, 0.06, 0.0], 0.16); });
    // hàng trước: từ chân tóc hất ngược lên, mỗi lọn vồng ra trước
    for (const [x, x1, y1, w] of [[-0.19, -0.3, 0.34, 0.14], [-0.13, -0.2, 0.39, 0.14], [-0.065, -0.1, 0.4, 0.13], [0.0, 0.02, 0.41, 0.13], [0.065, 0.12, 0.4, 0.13], [0.13, 0.21, 0.385, 0.14], [0.19, 0.3, 0.33, 0.14]]) { const z = Math.sqrt(0.29 * 0.29 - x * x - 0.2 * 0.2 * 0.97); spike(o, [x, 0.195, z - 0.02], [x * 1.25, 0.27, z + 0.13], [x1, y1, z + 0.05], w, { th: 0.5, f: [x, 0.3, 1], dark: 0.24, SEG: 12, K: 10 }); }
    for (const [x, x1, y1] of [[-0.03, -0.012, 0.165], [0.05, 0.035, 0.175], [-0.11, -0.095, 0.17], [0.125, 0.11, 0.17]]) spike(o, [x, 0.25, 0.17], [x, 0.24, 0.29], [x1, y1, Math.sqrt(0.093 - x1 * x1 - y1 * y1)], 0.075, { th: 0.5, f: [x, 0.3, 1], SEG: 8, K: 8 }); // mũi nhỏ rủ xuống trán
  },
  // Kaido: chân tóc cao răng cưa, vuốt ngược ra sau; vài chỏm quăn trên đỉnh; hai bên xoè sóng qua vai, sau lưng dài thành nhiều ngọn; ria mảnh dài tới bụng, râu cằm nhọn
  kaido(o) {
    dome(o, 0.07, [[0, 0.222], [0.55, 0.2], [0.85, 0.12], [1.05, 0.03], [1.25, -0.03], [1.6, -0.02], [1.95, -0.13], [2.5, -0.21], [Math.PI, -0.22]]);
    layers(o, [
      [1.95, -1.14, 0.4, 0.22, [0, 0.36, 0.72]],
      [1.75, -0.98, 0.5, 0.24, [0.18, 0.56, 0.95]],
      [1.5, -0.76, 0.56, 0.25, [0, 0.38, 0.78, 1.16]],
      [1.25, -0.52, 0.62, 0.25, [0.2, 0.62, 1.02, 1.38]],
      [1.0, -0.26, 0.62, 0.25, [0, 0.42, 0.86, 1.26]],
      [0.72, 0.0, 0.55, 0.25, [0.24, 0.72, 1.18]],
      [0.42, 0.16, 0.46, 0.24, [0, 0.55, 1.1, 1.55]],
    ], 0.1);
    both((s) => {
      const q = s > 0 ? 0 : 0.03, sd = (A, B, C, w) => spike(o, [s * A[0], A[1], A[2]], [s * B[0], B[1], B[2]], [s * C[0], C[1] + q, C[2]], w, { th: 0.45, f: [s * 0.4, 0.2, 1], dark: 0.24, SEG: 12, K: 10 });
      sd([0.2, 0.08, -0.03], [0.5, 0.06, 0.05], [0.7, -0.14, 0.02], 0.2); sd([0.22, 0.0, -0.05], [0.46, -0.1, 0.06], [0.76, -0.3, 0.03], 0.2);
      sd([0.23, -0.06, -0.06], [0.38, -0.3, 0.1], [0.68, -0.52, 0.05], 0.2); sd([0.24, -0.1, -0.07], [0.27, -0.42, 0.08], [0.5, -0.74, 0.07], 0.19);
      sd([0.23, 0.05, 0.0], [0.33, -0.12, 0.08], [0.3, -0.46, 0.1], 0.12);
      // chân tóc hai thái dương vuốt ngược
      spike(o, [s * 0.2, 0.17, 0.12], [s * 0.36, 0.26, 0.08], [s * 0.42, 0.2, -0.14], 0.17, { dark: 0.24 });
      // ria: từ dưới mũi vòng ra khoé miệng rồi rủ dài trước ngực tới bụng, hơi lượn sóng
      const m = taper([[s * 0.012, -0.118, 0.272], [s * 0.08, -0.122, 0.284], [s * 0.16, -0.17, 0.262], [s * 0.225, -0.29, 0.236], [s * 0.25, -0.46, 0.29], [s * 0.235, -0.66, 0.335], [s * 0.27, -0.86, 0.335], [s * 0.33, -1.08, 0.31]], (t) => 0.0175 * Math.min(1, 0.55 + t * 5) * (1 - Math.pow(t, 5) * 0.75), 40, 7); o.all.push(m); o.lit.push(m);
      // râu cằm
      spike(o, [s * 0.06, -0.265, 0.2], [s * 0.085, -0.31, 0.24], [s * 0.1, -0.37, 0.21], 0.075, { SEG: 8, K: 8 }); spike(o, [s * 0.028, -0.262, 0.22], [s * 0.04, -0.34, 0.27], [s * 0.05, -0.42, 0.235], 0.085, { SEG: 8, K: 8 });
    });
    spike(o, [0, -0.25, 0.225], [0, -0.36, 0.28], [0.005, -0.46, 0.245], 0.095, { SEG: 8, K: 8 });
    // hàng trước vuốt ngược từ trán, ngọn vểnh
    for (const [x, x1, y1, w] of [[-0.15, -0.3, 0.37, 0.15], [-0.075, -0.17, 0.42, 0.15], [0, 0.03, 0.43, 0.15], [0.075, 0.19, 0.42, 0.15], [0.15, 0.31, 0.36, 0.15]]) { const z = Math.sqrt(0.0841 - x * x - 0.044); spike(o, [x, 0.21, z - 0.01], [x * 1.25, 0.37, z + 0.02], [x1, y1, -0.12], w, { th: 0.5, f: [x, 0.7, 0.8], dark: 0.24 }); }
    for (const [x, y] of [[-0.12, 0.15], [-0.06, 0.18], [0.0, 0.165], [0.065, 0.185], [0.125, 0.15]]) spike(o, [x, 0.245, 0.16], [x, 0.235, 0.25], [x * 1.02, y, Math.sqrt(0.081 - x * x - y * y)], 0.07, { th: 0.5, f: [x, 0.3, 1], SEG: 8, K: 8 });
    // chỏm quăn trên đỉnh
    const cr = (A, B, C, w) => spike(o, A, B, C, w, { dark: 0.24, SEG: 12, K: 10 });
    cr([-0.05, 0.32, 0.02], [0.0, 0.5, 0.06], [-0.13, 0.54, 0.05], 0.1); cr([0.05, 0.32, 0.02], [0.03, 0.47, 0.07], [0.17, 0.5, 0.05], 0.1); cr([-0.13, 0.29, 0.02], [-0.18, 0.45, 0.06], [-0.33, 0.42, 0.04], 0.11); cr([0.14, 0.29, 0.02], [0.21, 0.42, 0.05], [0.36, 0.38, 0.03], 0.11); cr([0.0, 0.31, -0.08], [0.02, 0.43, -0.12], [-0.05, 0.46, -0.24], 0.12);
  },
  // Geto: tóc đen chải ngược từng lọn về búi tròn sau đỉnh, vài ngọn xổ dưới búi; nửa dưới xoã quá vai, hai bên hất ra; một lọn mái dài rủ bên trái nhân vật
  geto(o) {
    const line = [[0, 0.212], [0.45, 0.212], [0.72, 0.185], [0.9, 0.1], [1.04, 0.0], [1.2, -0.06], [1.36, -0.03], [1.5, 0.03], [1.7, 0.0], [1.95, -0.06], [2.5, -0.1], [Math.PI, -0.1]];
    dome(o, 0.04, line);
    const K = [0, 0.27, -0.2], yOf = (a) => { for (let i = 1; i < line.length; i++) if (a <= line[i][0]) { const [a0, y0] = line[i - 1], [a1, y1] = line[i]; return y0 + (y1 - y0) * (a - a0) / (a1 - a0); } return -0.1; };
    const comb = (az, w) => { const y = yOf(Math.abs(az)) - 0.02 - 0.012 * Math.sin(az * 23), th = Math.acos(y / 0.29), C = S(az, th, 0.3), n = [C[0] + K[0], C[1] + K[1] + 0.12, C[2] + K[2] * 0.4], l = Math.hypot(...n); spike(o, [Math.sin(az) * 0.05, K[1] + 0.01, K[2] + Math.cos(az) * 0.04], n.map((v) => (v / l) * 0.44), C, w, { th: 0.28, f: n, dark: 0.24, SEG: 14, K: 8 }); };
    comb(0.02, 0.09); for (const [a, w] of [[0.2, 0.09], [0.38, 0.09], [0.56, 0.1], [0.74, 0.1], [0.92, 0.1], [1.12, 0.1], [1.5, 0.12], [1.76, 0.14], [2.05, 0.15]]) both((s) => comb(s * a, w));
    // xoã sau lưng: hai lớp, dài dần vào giữa thành chữ V
    const fall = (a, th, r, y, w, r2) => both((s) => { if (s < 0 && !a) return; const az = Math.PI - s * a, r3 = r2 + 0.03 * Math.sin(a * 17 + s); spike(o, S(az, th, 0.255), [Math.sin(az) * r, -0.26, Math.cos(az) * r], [Math.sin(az) * r3, y + 0.03 * Math.sin(a * 11 + s * 2), Math.cos(az) * r3 - 0.02], w, { th: 0.6, f: [Math.sin(az), 0.1, Math.cos(az)], dark: 0.3, SEG: 12, K: 8 }); });
    for (const [a, y] of [[0, -0.84], [0.26, -0.78], [0.52, -0.7], [0.78, -0.62], [1.02, -0.56], [1.24, -0.5]]) fall(a, 1.5, 0.33, y, 0.16, 0.39);
    for (const [a, y] of [[0.13, -0.7], [0.4, -0.62], [0.68, -0.52], [0.95, -0.44]]) fall(a, 1.3, 0.35, y, 0.12, 0.42);
    both((s) => { spike(o, [s * 0.235, 0.0, -0.13], [s * 0.31, -0.3, -0.12], [s * 0.5, -0.44 - s * 0.04, -0.04], 0.13, { th: 0.45, f: [s * 0.4, 0, 1], SEG: 12, K: 8 }); spike(o, [s * 0.22, -0.05, -0.15], [s * 0.28, -0.36, -0.12], [s * 0.38, -0.58, 0.0], 0.13, { th: 0.45, f: [s * 0.4, 0, 1], SEG: 12, K: 8 }); });
    // búi tròn: lõi + các lọn quấn quanh
    const Q = [0, 0.365, -0.27], ball = new THREE.SphereGeometry(0.105, 16, 12); ball.deleteAttribute('uv'); ball.translate(...Q); o.all.push(ball); o.lit.push(ball);
    const ax = new THREE.Vector3(0, 0.66, -0.75), u = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3().crossVectors(ax, u).normalize(); // vòng quấn quanh trục chếch ra sau
    for (const [h, r, a0] of [[-0.05, 0.1, 0.4], [0.0, 0.112, 2.2], [0.048, 0.098, 4.3], [0.086, 0.062, 0.9]]) { const p = []; for (let i = 0; i <= 14; i++) { const a = a0 + (i / 14) * 5.9, k = r * (1 - 0.05 * (i / 14)); p.push([Q[0] + ax.x * h + (u.x * Math.cos(a) + v.x * Math.sin(a)) * k, Q[1] + ax.y * h + (u.y * Math.cos(a) + v.y * Math.sin(a)) * k, Q[2] + ax.z * h + (u.z * Math.cos(a) + v.z * Math.sin(a)) * k]); } const g = taper(p, (t) => 0.03 * Math.sqrt(Math.max(0.03, 1 - Math.pow(Math.abs(t * 2 - 1), 5))), 26, 8); o.all.push(g); (h === 0 ? o.shd : o.lit).push(g); }
    for (const [B, C, w] of [[[0.2, 0.27, -0.28], [0.27, 0.385, -0.26], 0.08], [[0.17, 0.33, -0.36], [0.25, 0.15, -0.38], 0.085], [[-0.13, 0.31, -0.42], [-0.19, 0.1, -0.41], 0.085], [[0.09, 0.16, -0.42], [0.13, -0.02, -0.42], 0.1], [[-0.04, 0.14, -0.43], [-0.05, -0.08, -0.4], 0.1]]) spike(o, [B[0] * 0.2, 0.31, -0.25], B, C, w, { SEG: 10, K: 8, f: [B[0], 0.2, -1] }); // ngọn xổ
    // lọn mái dài bên trái nhân vật
    spike(o, [0.06, 0.25, 0.17], [0.255, 0.32, 0.31], [0.19, -0.22, 0.27], 0.125, { th: 0.42, f: [0.5, 0.2, 1], dark: 0.26, SEG: 18, K: 10 });
    spike(o, [0.09, 0.24, 0.16], [0.31, 0.26, 0.26], [0.255, -0.14, 0.21], 0.085, { th: 0.42, f: [0.7, 0.2, 1], dark: 0.26, SEG: 16, K: 8 });
  },
  // Yuta: tóc đen xù tròn, sợi vểnh cong như móc câu trên đỉnh, ngọn hai bên hất ra; mái nhọn chạm lông mày, gáy ngắn lởm chởm
  yuta(o) {
    dome(o, 0.105, [[0, 0.2], [0.4, 0.165], [0.9, 0.09], [1.18, -0.02], [1.32, -0.06], [1.44, -0.02], [1.6, 0.0], [1.78, -0.1], [2.0, -0.18], [2.5, -0.21], [Math.PI, -0.21]]);
    layers(o, [
      [2.0, -0.27, 0.25, 0.13, [0, 0.21, 0.42, 0.64, 0.86, 1.06]],
      [1.65, -0.17, 0.29, 0.17, [0.1, 0.36, 0.64, 0.94, 1.2]],
      [1.0, -0.03, 0.33, 0.28, [0, 0.4, 0.8, 1.2]],
      [0.45, 0.13, 0.36, 0.32, [0.2, 0.6, 1.02, 1.42]],
    ], 0.06, 0.1);
    const top = (A, B, C, w, f) => spike(o, A, B, C, w, { th: 0.42, SEG: 14, K: 10, f });
    top([-0.04, 0.35, 0.0], [-0.13, 0.55, 0.03], [0.03, 0.6, 0.02], 0.1);        // sợi vểnh
    top([-0.03, 0.36, 0.03], [-0.17, 0.46, 0.07], [-0.29, 0.41, 0.06], 0.17, [-0.3, 1, 0.5]);     // ngọn vểnh bên phải nhân vật
    top([0.03, 0.36, 0.02], [0.16, 0.41, 0.06], [0.31, 0.46, 0.04], 0.2, [0.3, 1, 0.5]);      // ngọn vểnh bên trái nhân vật
    both((s) => {
      top([s * 0.1, 0.32, 0.05], [s * 0.32, 0.3, 0.07], [s * 0.44, 0.26 + s * 0.01, 0.06], 0.22, [s * 0.6, 1, 0.5]);
      spike(o, [s * 0.19, 0.22, 0.05], [s * 0.35, 0.18, 0.08], [s * 0.42, 0.08, 0.06], 0.18, { th: 0.45, f: [s, 0.2, 0.6], SEG: 12, K: 10 });
      spike(o, [s * 0.23, 0.12, 0.02], [s * 0.33, 0.07, 0.05], [s * 0.37, -0.02, 0.05], 0.14, { th: 0.45, f: [s, 0.1, 0.5], SEG: 12, K: 10 });
      spike(o, [s * 0.24, -0.04, -0.09], [s * 0.265, -0.17, -0.08], [s * 0.29, -0.28, -0.05], 0.1, { th: 0.5, f: [s, 0, 0.3], SEG: 12, K: 10 });
      top([s * 0.08, 0.33, -0.1], [s * 0.18, 0.4, -0.2], [s * 0.27, 0.28, -0.31], 0.24, [s * 0.5, 1, -0.7]);
    });
    for (const [x0, x1, y1, w] of [[-0.17, -0.29, -0.07, 0.12], [-0.14, -0.24, 0.02, 0.12], [-0.1, -0.175, 0.055, 0.115], [-0.05, -0.105, 0.07, 0.1], [-0.02, -0.04, 0.035, 0.1], [0.02, 0.025, 0.075, 0.095], [0.06, 0.085, 0.045, 0.1], [0.1, 0.155, 0.065, 0.11], [0.14, 0.23, 0.02, 0.12], [0.17, 0.29, -0.07, 0.12]]) fringe(o, x0, x1, y1, w + 0.015, 0, 0.13);
    for (const [x0, x1] of [[-0.12, -0.15], [-0.04, -0.06], [0.04, 0.05], [0.12, 0.145]]) fringe(o, x0, x1, 0.14, 0.17, 0.02, 0.1);
  },
  // Tanjiro: tóc vuốt ngược hở trán, gốc nâu đen, ngọn đỏ rượu; hai mũi cong như sừng trên đỉnh, hai bên chĩa ngang vểnh ngọn, gáy lởm chởm
  tanjiro(o) {
    o.root = []; const R = (u) => [u, o.root], sp = (A, B, C, w, u = 0.42, q = {}) => spike(o, A, B, C, w, { dark: 0.2, SEG: 14, K: 10, seg: R(u), ...q });
    dome(o, 0.1, [[0, 0.232], [0.5, 0.222], [0.85, 0.15], [1.08, 0.02], [1.24, -0.09], [1.4, -0.05], [1.6, 0.0], [1.8, -0.11], [2.1, -0.2], [Math.PI, -0.22]], o.root);
    // hàng trước: từ chân tóc hất ngược lên
    for (const [x, x1, y1, z1, w] of [[-0.2, -0.33, 0.33, 0.06, 0.14], [-0.15, -0.23, 0.39, 0.08, 0.14], [-0.09, -0.15, 0.42, 0.1, 0.13], [-0.03, -0.06, 0.44, 0.1, 0.13], [0.03, 0.05, 0.44, 0.1, 0.13], [0.09, 0.15, 0.43, 0.09, 0.14], [0.15, 0.24, 0.39, 0.08, 0.14], [0.2, 0.33, 0.32, 0.06, 0.14]]) {
      const y = 0.236 - x * x * 1.9, z = Math.sqrt(0.084 - x * x - y * y); sp([x, y, z - 0.01], [(x + x1) / 2, (y + y1) / 2 + 0.07, z + 0.05], [x1, y1, z1], w, 0.62, { th: 0.45, f: [x, 0.7, 1] });
    }
    // hai mũi sừng trên đỉnh + các mũi lớn quanh đầu
    sp([-0.03, 0.31, 0.06], [-0.05, 0.5, 0.1], [-0.15, 0.58, 0.05], 0.19); sp([0.07, 0.31, 0.05], [0.18, 0.46, 0.09], [0.13, 0.6, 0.03], 0.19);
    sp([-0.12, 0.29, 0.03], [-0.17, 0.44, 0.05], [-0.29, 0.47, 0.02], 0.19); sp([0.14, 0.27, 0.02], [0.31, 0.36, 0.04], [0.34, 0.5, 0.0], 0.2);
    sp([-0.17, 0.22, 0.03], [-0.29, 0.31, 0.05], [-0.4, 0.33, 0.02], 0.18); sp([0.19, 0.2, 0.02], [0.35, 0.22, 0.05], [0.42, 0.3, 0.02], 0.18);
    sp([-0.2, 0.13, 0.03], [-0.33, 0.17, 0.05], [-0.46, 0.13, 0.03], 0.17); sp([0.2, 0.11, 0.03], [0.34, 0.12, 0.05], [0.47, 0.13, 0.02], 0.17);
    both((s) => {
      sp([s * 0.21, 0.05, 0.02], [s * 0.35, 0.07, 0.04], [s * 0.42, 0.0 + s * 0.01, 0.03], 0.15); sp([s * 0.22, 0.0, -0.02], [s * 0.32, -0.02, 0.0], [s * 0.38, -0.09, 0.0], 0.12);
      sp([s * 0.225, 0.13, 0.1], [s * 0.305, 0.06, 0.12], [s * 0.275, -0.06, 0.1], 0.12, 0.72, { f: [s, 0.2, 0.7] }); // lọn thái dương
      sp([s * 0.24, 0.02, 0.07], [s * 0.285, -0.08, 0.09], [s * 0.215, -0.19 - s * 0.03, 0.115], 0.085, 1.1, { f: [s, 0, 0.7] });  // tóc mai
      sp([s * 0.1, 0.3, -0.08], [s * 0.2, 0.44, -0.14], [s * 0.26, 0.47, -0.22], 0.2); sp([s * 0.16, 0.2, -0.11], [s * 0.33, 0.27, -0.17], [s * 0.4, 0.3, -0.23], 0.2);
    });
    sp([0.08, 0.27, 0.15], [0.2, 0.33, 0.27], [0.255, 0.1, 0.19], 0.1, 0.75, { f: [0.5, 0.3, 1] }); // lọn rủ cạnh sẹo
    sp([0.0, 0.32, -0.08], [0.0, 0.46, -0.15], [-0.05, 0.47, -0.28], 0.22);
    // sau đầu: các hàng mũi nhọn xếp lớp rủ xuống
    for (const [th, y, r, w, up, u, as] of [[1.95, -0.25, 0.27, 0.13, 0, 1.1, [0, 0.24, 0.5, 0.76, 1.0]], [1.55, -0.12, 0.35, 0.17, 0.02, 0.5, [0.14, 0.42, 0.72, 1.02]], [1.12, 0.03, 0.41, 0.2, 0.04, 0.42, [0, 0.36, 0.74, 1.12]], [0.72, 0.19, 0.42, 0.21, 0.06, 0.4, [0.2, 0.62, 1.05]]])
      for (const a0 of as) for (const s of a0 ? [1, -1] : [1]) { const az = Math.PI - s * a0 + 0.05, A = S(az, th, 0.255), sw = 0.05 * Math.sin(a0 * 9 + th * 7 + s); sp(A, [Math.sin(az) * (r * 0.9 + 0.03), (A[1] + y) / 2 + 0.07 + up, Math.cos(az) * (r * 0.9 + 0.03)], [Math.sin(az + sw) * r * 1.03, y + sw * 0.4, Math.cos(az + sw) * r * 1.03], w, u, { th: 0.45, f: [Math.sin(az), 0.3, Math.cos(az)], SEG: 10 }); }
  },
  // Zenitsu: tóc nấm vàng, từng dải bản dẹt cắt ngang ngọn, nửa dưới ngả cam; hai tầng quanh đầu, mái so le ngang lông mày
  zenitsu(o) {
    o.tip = []; const slab = (A, B, C, w, u, f, th = 0.26) => spike(o, A, B, C, w, { th, f, dark: 0.14, SEG: 11, K: 10, blunt: 1, seg: [u, null, o.tip] });
    dome(o, 0.13, [[0, 0.17], [0.8, 0.12], [1.2, 0.07], [1.5, 0.07], [1.8, -0.08], [Math.PI, -0.18]]);
    // tầng dưới: ôm gáy và sau tai, gần như toàn màu cam
    for (const a0 of [0, 0.26, 0.52, 0.78, 1.04, 1.3]) for (const s of a0 ? [1, -1] : [1]) { const az = Math.PI - s * a0, r = 0.3 + 0.02 * Math.sin(a0 * 9 + s), y = -0.25 + 0.03 * Math.cos(a0 * 12 + s) + a0 * 0.035; slab(S(az, 1.35, 0.27), [Math.sin(az) * 0.35, -0.03, Math.cos(az) * 0.35], [Math.sin(az) * r * 1.04, y, Math.cos(az) * r * 1.04], 0.125, 0.3, [Math.sin(az), 0.1, Math.cos(az)], 0.32); }
    // tầng trên: dải lớn từ đỉnh toả ra, ngọn hất ngoài
    for (const [a0, y, r, w] of [[0, 0.0, 0.385, 0.17], [0.3, -0.05, 0.4, 0.17], [0.6, -0.02, 0.41, 0.17], [0.9, -0.05, 0.42, 0.17], [1.18, 0.0, 0.43, 0.16], [1.46, 0.04, 0.44, 0.15], [1.72, 0.01, 0.42, 0.13], [1.95, -0.03, 0.385, 0.115]]) for (const s of a0 ? [1, -1] : [1]) {
      const az = Math.PI - s * a0, y1 = y + 0.015 * s; slab(S(az, 0.3, 0.33), [Math.sin(az) * 0.36, 0.35, Math.cos(az) * 0.36], [Math.sin(az) * r, y1, Math.cos(az) * r], w * 1.18, 0.9, [Math.sin(az), 0.35, Math.cos(az)]);
    }
    for (const [a0, y, r] of [[0.15, 0.09, 0.4], [0.47, 0.07, 0.41], [0.8, 0.1, 0.42], [1.12, 0.11, 0.43]]) both((s) => { const az = Math.PI - s * a0; slab(S(az, 0.25, 0.34), [Math.sin(az) * 0.35, 0.39, Math.cos(az) * 0.35], [Math.sin(az) * r, y, Math.cos(az) * r], 0.15, 0.95, [Math.sin(az), 0.4, Math.cos(az)]); });
    // mái: các dải mảnh dài ngắn xen kẽ, xoè từ ngôi giữa
    const fr = (x0, x1, y, w, lift = 0, u = 0.82) => { const y1 = y + 0.04 * Math.max(0, 1 - Math.abs(x1) * 4.5), R = 0.325 + lift, z = Math.sqrt(Math.max(0.01, R * R - x1 * x1 - y1 * y1)); slab([x0 * 0.7, 0.385, 0.05], [x0 + (x1 - x0) * 0.85, 0.34, z + 0.05 - Math.abs(x1) * 0.12], [x1, y1, z], w, u, [x1 * 1.6, 0.3, 1]); };
    for (const [x0, x1, y1, w] of [[-0.2, -0.29, -0.06, 0.085], [-0.17, -0.235, -0.02, 0.085], [-0.12, -0.175, 0.055, 0.08], [-0.08, -0.115, 0.075, 0.07], [-0.04, -0.055, 0.05, 0.075], [0.0, 0.0, 0.03, 0.062], [0.04, 0.05, 0.08, 0.07], [0.08, 0.11, 0.05, 0.075], [0.12, 0.17, 0.08, 0.08], [0.17, 0.232, -0.01, 0.085], [0.2, 0.29, -0.05, 0.085]]) fr(x0, x1, y1, w);
    for (const [x0, x1, y1] of [[-0.13, -0.2, 0.13], [-0.05, -0.085, 0.14], [0.03, 0.03, 0.15], [0.09, 0.135, 0.14], [0.15, 0.21, 0.13]]) fr(x0, x1, y1, 0.125, 0.022, 0.9);
  },
  // Muzan: tóc đen dưới mũ phớt – hai lọn xoăn dài rủ trước tai, bên tai bồng sóng, gáy ngắn lởm chởm
  muzan(o) {
    dome(o, 0, [[0, 0.17], [0.7, 0.15], [0.98, 0.08], [1.15, 0.0], [1.3, -0.07], [1.46, 0.0], [1.65, -0.02], [1.85, -0.14], [2.1, -0.21], [Math.PI, -0.23]]);
    const curl = (pts, r, part = o.lit) => { const g = taper(pts, (t) => r * (0.72 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.3))) * Math.pow(Math.max(0, 1 - Math.pow(t, 3)), 0.8) + 0.002, 26, 9); o.all.push(g); part.push(g); };
    both((s) => {
      curl([[s * 0.215, 0.115, 0.205], [s * 0.262, 0.07, 0.2], [s * 0.235, 0.0, 0.205], [s * 0.285, -0.075, 0.18], [s * 0.245, -0.15, 0.18], [s * 0.275, -0.215, 0.17], [s * 0.245, -0.27, 0.185]], 0.03);
      curl([[s * 0.25, 0.1, 0.15], [s * 0.3, 0.05, 0.14], [s * 0.285, -0.015, 0.135], [s * 0.335, -0.08, 0.12], [s * 0.3, -0.15, 0.125], [s * 0.345, -0.2, 0.12]], 0.034);
      curl([[s * 0.26, 0.085, 0.07], [s * 0.325, 0.045, 0.05], [s * 0.32, -0.01, 0.03], [s * 0.365, -0.04, 0.02], [s * 0.35, -0.09, 0.05]], 0.045);
      curl([[s * 0.255, 0.08, -0.05], [s * 0.325, 0.02, -0.07], [s * 0.31, -0.08, -0.08], [s * 0.35, -0.15, -0.06], [s * 0.325, -0.2, -0.03]], 0.05);
      curl([[s * 0.12, 0.13, 0.255], [s * 0.17, 0.115, 0.258], [s * 0.185, 0.085, 0.247], [s * 0.225, 0.045, 0.227]], 0.026); // sợi rủ trên thái dương
    });
    layers(o, [[2.0, -0.31, 0.24, 0.13, [0, 0.21, 0.42, 0.64, 0.86, 1.06]], [1.65, -0.2, 0.3, 0.16, [0.1, 0.36, 0.64, 0.94, 1.2]], [1.25, -0.06, 0.34, 0.2, [0, 0.3, 0.62, 0.94, 1.24]]], 0.05, 0.2);
  },
  // Tengen: tóc trắng bạc chải ngược bóng mượt, các dải vắt chéo trên đỉnh, buộc nửa đầu sau gáy bằng dải lụa, phần dưới xoã nhọn chấm vai
  tengen(o) {
    const line = [[0, 0.2], [0.6, 0.19], [0.95, 0.08], [1.15, 0.0], [1.3, -0.02], [1.5, 0.02], [1.7, -0.06], [2.0, -0.16], [2.4, -0.2], [Math.PI, -0.2]];
    dome(o, 0.105, line);
    const K = [0, 0.05, -0.37], st = (A, B, C, w, f) => spike(o, A, B, C, w, { th: 0.3, f, dark: 0.24, SEG: 16, K: 8 });
    // dải chải ngược: gốc ở nút buộc, vòng qua đỉnh / hai bên, ngọn giấu dưới băng trán
    for (const [x, w] of [[-0.2, 0.13], [-0.13, 0.13], [-0.06, 0.13], [0.02, 0.13], [0.09, 0.13], [0.16, 0.13], [0.22, 0.12]]) st([x * 0.4, 0.13, -0.33], [x * 1.25, 0.78 - Math.abs(x) * 0.9, -0.05], [x * 1.1 + 0.03, 0.2, 0.245 - Math.abs(x) * 0.3], w, [x, 1, 0.1]);
    st([-0.24, 0.17, 0.1], [-0.06, 0.63, 0.1], [0.24, 0.23, 0.02], 0.15, [0, 1, 0.4]); st([-0.2, 0.2, 0.13], [0.02, 0.56, 0.19], [0.25, 0.17, 0.09], 0.1, [0.2, 1, 0.6]); // hai dải vắt chéo trên trán
    both((s) => { for (const [y, z, w, k] of [[0.17, 0.1, 0.12, 0.42], [0.1, 0.08, 0.12, 0.43], [0.03, 0.03, 0.1, 0.42]]) st([s * 0.03, K[1] + y * 0.35, -0.35], [s * k, y + 0.06, -0.24], [s * 0.255, y, z], w, [s, 0.2, -0.3]); });
    // tóc xoã: hai lớp, dài dần vào giữa
    const fall = (a, th, r, y, w, r2) => both((s) => { if (s < 0 && !a) return; const az = Math.PI - s * a; spike(o, S(az, th, 0.255), [Math.sin(az) * r, -0.2, Math.cos(az) * r], [Math.sin(az) * r2 * (1 + 0.08 * Math.sin(a * 13 + s)), y + 0.025 * s, Math.cos(az) * r2 - 0.02], w, { th: 0.45, f: [Math.sin(az), 0.1, Math.cos(az)], dark: 0.28, SEG: 12, K: 8 }); });
    for (const [a, y] of [[0, -0.6], [0.28, -0.55], [0.56, -0.48], [0.84, -0.4], [1.1, -0.33]]) fall(a, 1.6, 0.33, y, 0.15, 0.36);
    for (const [a, y] of [[0.14, -0.48], [0.42, -0.42], [0.7, -0.34], [0.98, -0.27]]) fall(a, 1.35, 0.35, y, 0.12, 0.4);
    both((s) => { spike(o, [s * 0.235, -0.05, -0.1], [s * 0.27, -0.24, -0.09], [s * 0.4, -0.34 - s * 0.03, -0.05], 0.09, { th: 0.45, f: [s * 0.4, 0, 1], SEG: 12, K: 8 }); spike(o, [s * 0.22, -0.08, -0.12], [s * 0.25, -0.3, -0.1], [s * 0.34, -0.47, -0.02], 0.09, { th: 0.45, f: [s * 0.4, 0, 1], SEG: 12, K: 8 }); });
    // dải lụa buộc: nút, hai nơ nhỏ, hai đuôi dài
    const kn = new THREE.SphereGeometry(0.045, 12, 10); kn.deleteAttribute('uv'); kn.scale(0.8, 1.2, 0.8); kn.translate(0, K[1] + 0.02, K[2] - 0.035); o.all.push(kn); o.lit.push(kn);
    both((s) => spike(o, [s * 0.01, K[1], K[2] - 0.04], [s * 0.04, -0.09, -0.47], [s * 0.1, -0.29 + s * 0.015, -0.43], 0.085, { th: 0.2, f: [0, 0.2, -1], dark: 0.3, SEG: 12, K: 8, blunt: 1 }));
  },
  // Itachi: tóc đen thẳng mượt rẽ ngôi giữa, hai mái dài rủ qua băng trán ôm mặt tới cằm, gáy buộc thấp dây đỏ, đuôi dài sau lưng
  itachi(o) {
    o.cut = [];
    dome(o, 0.115, [[0, 0.225], [0.5, 0.215], [0.8, 0.2], [1.6, 0.2], [Math.PI, 0.21]]);
    dome(o, 0, [[0, 0.2], [0.8, 0.12], [1.1, 0.0], [1.3, -0.06], [1.46, -0.01], [1.65, -0.02], [1.9, -0.14], [2.5, -0.22], [Math.PI, -0.24]]);
    const cu = (A, B, C, w, q = {}) => spike(o, A, B, C, w, { th: 0.34, dark: 0.16, SEG: 16, K: 10, ...q });
    both((s) => {
      // mái: từ ngôi giữa toả ra hai bên thành hình chữ M, trong ngắn ngoài dài
      cu([s * 0.01, 0.38, 0.12], [s * 0.07, 0.36, 0.345], [s * 0.115, 0.18, 0.312], 0.105, { f: [s * 0.3, 0.4, 1] });
      cu([s * 0.02, 0.39, 0.1], [s * 0.17, 0.36, 0.31], [s * 0.215, 0.02, 0.268], 0.13, { f: [s * 0.6, 0.3, 1] });
      cu([s * 0.04, 0.39, 0.07], [s * 0.315, 0.34, 0.26], [s * 0.24, -0.3, 0.225], 0.15, { f: [s, 0.2, 0.9], SEG: 20 });
      cu([s * 0.05, 0.39, 0.03], [s * 0.42, 0.33, 0.14], [s * 0.285, -0.38 - s * 0.02, 0.15], 0.17, { f: [s, 0.2, 0.5], SEG: 20 });
      cu([s * 0.06, 0.38, -0.02], [s * 0.45, 0.3, 0.03], [s * 0.325, -0.2 + s * 0.02, 0.07], 0.17, { f: [s, 0.2, 0.2] });
      // tóc sau chải về dây buộc
      for (const [a, y] of [[1.35, 0.03], [1.0, 0.02], [0.66, 0.0], [0.32, 0.0]]) { const az = Math.PI - s * a; cu(S(az, 1.5 - y, 0.27), [Math.sin(az) * 0.32, -0.12, Math.cos(az) * 0.32], [s * 0.012, -0.25, -0.29], 0.13, { f: [Math.sin(az), 0, Math.cos(az)], SEG: 10 }); }
    });
    cu([0, 0.05, -0.27], [0, -0.1, -0.34], [0, -0.26, -0.29], 0.15, { f: [0, 0, -1], SEG: 10 });
    const tie = new THREE.CylinderGeometry(0.05, 0.047, 0.07, 14); tie.rotateX(0.25); tie.translate(0, -0.235, -0.3); tie.deleteAttribute('uv'); o.all.push(tie); o.cut.push(tie); // dây buộc đỏ
    for (const [x, x1, y1, w] of [[0, 0, -0.98, 0.15], [-0.02, -0.06, -0.9, 0.12], [0.02, 0.055, -0.86, 0.12]]) spike(o, [x * 0.6, -0.24, -0.3], [x * 2, -0.5, -0.43], [x1, y1, -0.4], w, { th: 0.6, f: [0, 0.1, -1], SEG: 16, K: 10, dark: 0.26 });
  },
  // Naruto: tóc vàng dựng thành ngôi sao nhiều mũi tam giác bè gốc trên băng trán, dưới băng là tóc mai và gáy ngắn nhọn
  naruto(o) {
    dome(o, 0.11, [[0, 0.235], [0.8, 0.225], [1.6, 0.2], [Math.PI, 0.2]]);
    dome(o, 0, [[0, 0.2], [0.85, 0.12], [1.08, 0.02], [1.24, -0.08], [1.4, -0.03], [1.6, 0.0], [1.8, -0.1], [2.1, -0.2], [Math.PI, -0.21]]);
    const sp = (A, B, C, w, q = {}) => spike(o, A, B, C, w, { th: 0.5, dark: 0.2, SEG: 12, K: 10, ...q });
    both((s) => {
      sp([s * 0.05, 0.3, 0.05], [s * 0.1, 0.46, 0.08], [s * 0.125, 0.62, 0.03], 0.25); sp([s * 0.14, 0.27, 0.04], [s * 0.24, 0.4, 0.06], [s * 0.3, 0.53, 0.01], 0.24);
      sp([s * 0.18, 0.24, 0.04], [s * 0.31, 0.32, 0.06], [s * 0.42, 0.38, 0.02], 0.22); sp([s * 0.2, 0.22, 0.05], [s * 0.34, 0.24, 0.08], [s * 0.42, 0.18, 0.05], 0.19);
      sp([s * 0.2, 0.25, 0.1], [s * 0.31, 0.26, 0.17], [s * 0.325, 0.11, 0.14], 0.15, { f: [s, 0.3, 0.8] });
      // sau đầu
      sp([s * 0.1, 0.3, -0.06], [s * 0.18, 0.44, -0.14], [s * 0.22, 0.54, -0.22], 0.25); sp([s * 0.17, 0.25, -0.08], [s * 0.31, 0.33, -0.18], [s * 0.4, 0.38, -0.25], 0.23);
      sp([s * 0.13, 0.23, -0.15], [s * 0.26, 0.26, -0.3], [s * 0.33, 0.21, -0.38], 0.22, { f: [s * 0.4, 0.5, -1] }); sp([s * 0.08, 0.27, -0.14], [s * 0.15, 0.37, -0.32], [s * 0.18, 0.4, -0.46], 0.24, { f: [s * 0.3, 0.5, -1] });
      sp([s * 0.2, 0.22, -0.06], [s * 0.34, 0.23, -0.12], [s * 0.43, 0.17, -0.14], 0.19); sp([s * 0.07, 0.23, -0.2], [s * 0.13, 0.25, -0.38], [s * 0.15, 0.16, -0.45], 0.19, { f: [s * 0.2, 0.5, -1] });
      // tóc mai dưới băng
      sp([s * 0.245, 0.08, 0.07], [s * 0.285, -0.04, 0.1], [s * 0.225, -0.2, 0.115], 0.085, { f: [s, 0, 0.6] }); sp([s * 0.25, 0.06, 0.03], [s * 0.295, -0.03, 0.05], [s * 0.275, -0.13, 0.06], 0.08, { f: [s, 0, 0.4] });
    });
    sp([0, 0.31, -0.02], [0.0, 0.46, -0.05], [0.02, 0.56, -0.12], 0.26); sp([0, 0.25, -0.18], [0.0, 0.32, -0.36], [0.0, 0.29, -0.52], 0.23, { f: [0, 0.6, -1] });
    // mái: mũi nhỏ rủ trên mép băng
    for (const [x0, x1, y1, w] of [[-0.18, -0.262, 0.075, 0.13], [-0.13, -0.195, 0.15, 0.14], [-0.06, -0.1, 0.195, 0.14], [0.01, 0.0, 0.225, 0.13], [0.07, 0.105, 0.2, 0.14], [0.13, 0.2, 0.145, 0.14], [0.18, 0.265, 0.07, 0.13]]) { const z = Math.sqrt(Math.max(0.01, 0.33 * 0.33 - x1 * x1 - y1 * y1)); sp([x0 * 0.8, 0.37, 0.09], [x0 + (x1 - x0) * 0.8, 0.335, z + 0.02 - Math.abs(x1) * 0.1], [x1, y1, z], w, { th: 0.36, f: [x1 * 1.4, 0.5, 1] }); }
    layers(o, [[1.95, -0.29, 0.25, 0.12, [0, 0.21, 0.42, 0.64, 0.86, 1.06]], [1.6, -0.17, 0.285, 0.14, [0.1, 0.34, 0.6, 0.86, 1.12]]], 0.03, 0.2);
  },
  // Sasuke: mái rẽ giữa ôm mặt dài tới cằm, đỉnh mượt; sau đầu các mũi lớn dựng ngược ra sau, lệch sang trái nhân vật; gáy ngắn ôm sát
  sasuke(o) {
    dome(o, 0.115, [[0, 0.258], [0.3, 0.248], [0.62, 0.19], [0.9, 0.08], [1.15, 0.0], [1.3, -0.06], [1.45, 0.0], [1.65, 0.0], [1.85, -0.12], [2.1, -0.2], [Math.PI, -0.22]]);
    const sp = (A, B, C, w, q = {}) => spike(o, A, B, C, w, { th: 0.42, dark: 0.2, SEG: 13, K: 10, ...q });
    both((s) => {
      sp([s * 0.01, 0.38, 0.12], [s * 0.05, 0.37, 0.35], [s * 0.095, 0.115, 0.31], 0.1, { f: [s * 0.3, 0.4, 1], th: 0.34 });
      sp([s * 0.02, 0.39, 0.1], [s * 0.16, 0.37, 0.31], [s * 0.185, 0.045, 0.27], 0.125, { f: [s * 0.6, 0.3, 1], th: 0.34 });
      sp([s * 0.03, 0.39, 0.08], [s * 0.27, 0.36, 0.25], [s * 0.225, -0.13, 0.235], 0.14, { f: [s, 0.2, 0.9], th: 0.34, SEG: 18 });
      sp([s * 0.05, 0.39, 0.04], [s * 0.36, 0.33, 0.16], [s * 0.25, -0.34 + (s > 0 ? 0.05 : 0), 0.19], 0.155, { f: [s, 0.2, 0.6], th: 0.34, SEG: 20 });
      sp([s * 0.06, 0.38, 0.0], [s * 0.39, 0.29, 0.07], [s * 0.3, -0.24, 0.11], 0.15, { f: [s, 0.2, 0.3], th: 0.34, SEG: 18 });
    });
    // các mũi dựng ngược: bên trái nhân vật (+x) nhiều và cao hơn nên nhìn thẳng thấy lệch
    for (const [A, B, C, w] of [
      [[0.0, 0.34, -0.02], [0.03, 0.48, -0.03], [0.02, 0.63, -0.14], 0.24], [[0.08, 0.32, -0.03], [0.17, 0.46, -0.04], [0.21, 0.61, -0.13], 0.24], [[0.14, 0.28, -0.04], [0.29, 0.39, -0.06], [0.37, 0.5, -0.14], 0.24],
      [[0.18, 0.22, -0.06], [0.34, 0.29, -0.09], [0.45, 0.34, -0.17], 0.22], [[0.2, 0.14, -0.08], [0.35, 0.17, -0.12], [0.44, 0.15, -0.2], 0.2], [[0.21, 0.05, -0.1], [0.33, 0.05, -0.15], [0.4, -0.01, -0.21], 0.16],
      [[-0.1, 0.32, -0.08], [-0.16, 0.42, -0.2], [-0.13, 0.48, -0.36], 0.24], [[-0.16, 0.25, -0.1], [-0.27, 0.33, -0.22], [-0.27, 0.4, -0.38], 0.23], [[-0.18, 0.15, -0.13], [-0.29, 0.19, -0.25], [-0.32, 0.2, -0.4], 0.21], [[-0.19, 0.05, -0.14], [-0.28, 0.05, -0.25], [-0.31, 0.01, -0.35], 0.17],
      [[0.02, 0.32, -0.12], [0.04, 0.46, -0.24], [0.06, 0.55, -0.4], 0.26], [[0.12, 0.28, -0.13], [0.21, 0.38, -0.27], [0.26, 0.43, -0.42], 0.25], [[-0.04, 0.24, -0.2], [-0.08, 0.31, -0.38], [-0.1, 0.33, -0.56], 0.25], [[0.09, 0.2, -0.2], [0.15, 0.25, -0.38], [0.18, 0.24, -0.54], 0.24],
      [[-0.1, 0.11, -0.22], [-0.17, 0.11, -0.36], [-0.21, 0.08, -0.48], 0.2], [[0.02, 0.1, -0.24], [0.03, 0.09, -0.4], [0.04, 0.04, -0.52], 0.21], [[0.14, 0.08, -0.2], [0.22, 0.07, -0.33], [0.27, 0.01, -0.42], 0.19],
    ]) sp(A, B, C, w, { th: 0.5 });
    layers(o, [[2.0, -0.29, 0.235, 0.12, [0, 0.21, 0.42, 0.64, 0.86, 1.04]], [1.65, -0.15, 0.29, 0.16, [0.1, 0.38, 0.68, 0.98]]], 0.03, 0.14);
    both((s) => sp([s * 0.24, 0.0, -0.1], [s * 0.285, -0.1, -0.1], [s * 0.3, -0.22, -0.06], 0.1, { f: [s, 0, 0.2] }));
  },
};
const EXTRA = ['stub', 'cut', 'root', 'tip', 'hi'];
const cache = {};
export function gokuRefHair(head, color, kind, extra = {}) { // extra: màu các khối riêng { stub, cut, root, tip }, sh: màu mảng tối (mặc định suy từ màu tóc)
  const g = cache[kind] || (cache[kind] = (() => { const o = { lit: [], shd: [], all: [] }; STYLE[kind](o); return { lit: merge(o.lit), shd: merge(o.shd), line: merge(o.all, 0.0075), ...Object.fromEntries(EXTRA.filter((k) => o[k]).map((k) => [k, merge(o[k])])) }; })());
  const c = new THREE.Color(color), l = c.getHSL({}).l, dark = l < 0.2;
  const main = dark ? c.clone().lerp(new THREE.Color('#5a5a6c'), 0.16) : c, sh = extra.sh ? new THREE.Color(extra.sh) : dark ? c.clone().multiplyScalar(0.42) : l > 0.85 ? c.clone().lerp(new THREE.Color('#5a6c9a'), 0.42) : c.clone().multiply(new THREE.Color().setRGB(0.72, 0.5, 0.42)).lerp(c, c.b > c.r ? 0.45 : 0.12);
  const hex = (q) => '#' + q.getHexString();
  for (const [geo, mat, out] of [[g.lit, toon(hex(main))], [g.shd, toon(hex(sh))], [g.line, outlineMat, 1], ...EXTRA.filter((k) => g[k]).map((k) => [g[k], toon(extra[k])])]) { const m = new THREE.Mesh(geo, mat); m.castShadow = !out; if (out) m.userData.outline = true; head.add(m); }
}
