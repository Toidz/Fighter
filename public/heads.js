// Tóc, nét mặt và băng trán của các nhân vật cosplay, dựng theo ảnh nguyên tác.
// Toạ độ tóc: [az, th, r] – az: góc quanh đầu (0 = trước mặt, dương = bên trái nhân vật), th: góc từ đỉnh đầu xuống, r: khoảng cách tới tâm đầu.
import * as THREE from 'three';
import { M, put, canvasTex } from './gfx.js';

const R = 0.292;
const P = ([az, th, r = R]) => new THREE.Vector3(r * Math.sin(th) * Math.sin(az), r * Math.cos(th), r * Math.sin(th) * Math.cos(az));

// một lọn tóc: uốn theo đường cong a → b → c, gốc rộng w, thuôn nhọn ở đuôi. u0..u1: chỉ dựng một đoạn (để tô ngọn khác màu)
function lock(head, color, a, b, c, w, { th = 0.42, u0 = 0, u1 = 1, grow = 1, ot = 1.07 } = {}) {
  const curve = new THREE.QuadraticBezierCurve3(P(a), P(b), P(c));
  const N = 12, K = 6, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = u0 + (u1 - u0) * (i / N), q = curve.getPoint(u), tan = curve.getTangent(u);
    let side = new THREE.Vector3().crossVectors(q, tan);
    if (side.lengthSq() < 1e-6) side = new THREE.Vector3(1, 0, 0);
    side.normalize();
    const nor = new THREE.Vector3().crossVectors(tan, side).normalize();
    const half = (w / 2) * grow * Math.max(0.02, 1 - Math.pow(u, 2.1));
    for (let k = 0; k < K; k++) {
      const an = (k / K) * Math.PI * 2, v = q.clone().addScaledVector(side, Math.cos(an) * half).addScaledVector(nor, Math.sin(an) * half * th);
      pos.push(v.x, v.y, v.z);
    }
    if (i < N) for (let k = 0; k < K; k++) { const x = i * K + k, y = i * K + ((k + 1) % K); idx.push(x, y, x + K, y, y + K, x + K); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  geo.computeBoundingBox(); const mid = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-mid.x, -mid.y, -mid.z); geo.computeVertexNormals();
  return put(head, M(geo, color, { outline: true, ot }), mid.x, mid.y, mid.z);
}
// mũi tóc hình ngọn lửa: bản rộng, dẹt, phình ở gốc rồi vuốt nhọn từ a tới b (toạ độ x, y, z); mép trái nhân vật có dải sáng màu hi. bow: cong phình ra ngoài
function flameLock(head, c, hi, a, b, w, bow) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A).normalize(), nor = new THREE.Vector3(a[0] * 0.8, 0, a[2] < -0.05 ? -1 : 1); nor.addScaledVector(dir, -nor.dot(dir)).normalize();
  const side = new THREE.Vector3().crossVectors(dir, nor).normalize(); if (side.x < 0) side.negate();
  const mid = A.clone().lerp(B, 0.45).addScaledVector(side, Math.sign(b[0] || 1) * bow), curve = new THREE.QuadraticBezierCurve3(A, mid, B), N = 14;
  const part = (col, prof, o) => {
    const pos = [], idx = [], n = prof.length;
    for (let i = 0; i <= N; i++) { const u = i / N, q = curve.getPoint(u), h = (w / 2) * Math.max(0.012, (1 - Math.pow(u, 1.75)) * (0.86 + 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.9)))); for (const [x, z] of prof) { const v = q.clone().addScaledVector(side, x * h).addScaledVector(nor, z * h); pos.push(v.x, v.y, v.z); } if (i < N) for (let j = 0; j < n; j++) { const x = i * n + j, y = i * n + (j + 1) % n; idx.push(x, x + n, y, y, x + n, y + n); } }
    const vol = new THREE.Vector3().crossVectors(side, nor).dot(dir); if (vol > 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; // mặt tam giác luôn hướng ra ngoài
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeBoundingBox(); const m = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-m.x, -m.y, -m.z); geo.computeVertexNormals();
    put(head, M(geo, col, o), m.x, m.y, m.z);
  };
  part(c, [[1, 0], [0.45, 0.5], [-0.45, 0.5], [-1, 0], [-0.45, -0.5], [0.45, -0.5]], { outline: true, ot: 1.04 });
  part(hi, [[1.02, 0], [0.5, 0.53], [0.34, 0.53], [0.4, 0]], { cast: false });
}
// lọn 2 màu: thân + ngọn
function lock2(head, color, tip, a, b, c, w, o = {}, from = 0.55) {
  lock(head, color, a, b, c, w, o);
  lock(head, tip, a, b, c, w, { ...o, u0: from, grow: 1.12 });
}
// chỏm đầu + gáy
function skull(head, color, top = 0.95, backTh = 1.85, r = R) {
  put(head, M(new THREE.SphereGeometry(r, 26, 14, 0, Math.PI * 2, 0, top), color, { outline: true, ot: 1.03 }), 0, 0, 0);
  put(head, M(new THREE.SphereGeometry(r - 0.003, 26, 16, Math.PI * 0.93, Math.PI * 1.14, 0, backTh), color, { outline: true, ot: 1.03 }), 0, 0, 0);
}
const both = (fn) => { fn(1); fn(-1); };

/* ---------------------------------------------------------------- Kiểu tóc */
const HAIRDO = {
  // Vegeta (theo ảnh): các mũi tóc bản rộng dựng đứng như ngọn lửa, mũi giữa cao nhất, hai bên xoè dần ra, mép phải mỗi mũi ánh xám; chân tóc chữ M
  prince(head, c, hair) {
    const k = hair === 'flame2' ? 1.14 : 1, hi = '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), new THREE.Color(c).getHSL({}).l < 0.1 ? 0.07 : 0.3).getHexString();
    skull(head, c, 0.74, 1.72);
    // [gốc, ngọn, bề rộng, độ phình ra ngoài]; ngọn nhân k theo dạng biến hình
    const sp = ([bx, by, bz], [tx, ty, tz], w, bow = 0.05) => flameLock(head, c, hi, [bx, by, bz], [bx + (tx - bx) * k, by + (ty - by) * k, bz + (tz - bz) * k], w, bow);
    sp([0.0, 0.16, 0.1], [-0.05, 1.0, -0.06], 0.36, -0.03);                                                    // mũi giữa cao nhất
    sp([-0.13, 0.15, 0.07], [-0.2, 0.86, -0.04], 0.27); sp([0.14, 0.15, 0.07], [0.32, 0.8, -0.05], 0.29);       // hai mũi kề
    sp([-0.19, 0.12, 0.02], [-0.47, 0.62, -0.06], 0.25); sp([0.19, 0.12, 0.02], [0.5, 0.54, -0.06], 0.25);      // xoè hai bên
    both((s) => { sp([s * 0.23, 0.05, -0.02], [s * 0.52, 0.24, -0.08], 0.17, 0.03); sp([s * 0.24, -0.02, -0.06], [s * 0.44, 0.03, -0.12], 0.12, 0.02); sp([s * 0.23, -0.08, -0.1], [s * 0.37, -0.12, -0.16], 0.09, 0.01); });
    // lớp sau: nhìn từ lưng vẫn đủ khối lửa
    sp([0.02, 0.12, -0.13], [0.04, 0.88, -0.24], 0.36, 0.03); both((s) => { sp([s * 0.15, 0.1, -0.13], [s * 0.26, 0.7, -0.26], 0.27); sp([s * 0.18, 0.02, -0.16], [s * 0.42, 0.42, -0.3], 0.23); sp([s * 0.15, -0.08, -0.2], [s * 0.3, 0.1, -0.4], 0.18, 0.02); });
    sp([0, 0.0, -0.22], [0, 0.42, -0.42], 0.26, 0); sp([0, -0.1, -0.23], [0, 0.04, -0.42], 0.18, 0);
    // chân tóc: chỏm nhọn chữ V giữa trán, hai bên vòng lên rồi xuống tóc mai trước tai
    lock(head, c, [0, 0.5, 0.29], [0, 0.95, 0.31], [0, 1.2, 0.297], 0.26, { th: 0.2 });
    both((s) => { lock(head, c, [s * 0.95, 0.6, 0.285], [s * 1.12, 0.95, 0.3], [s * 1.12, 1.45, 0.293], 0.14, { th: 0.25 }); lock(head, c, [s * 1.4, 1.0, 0.29], [s * 1.3, 1.4, 0.302], [s * 1.18, 1.72, 0.293], 0.09, { th: 0.3 }); });
  },
  // Tanjiro: tóc nâu đỏ sẫm, ngọn đỏ, vuốt ngược xù, hở trán
  waterblade(head, c) {
    const dark = c; c = '#b0322a';
    skull(head, dark, 0.85, 1.9);
    for (const [az, th, taz, tth, tr, w] of [
      [0, 0.75, 0.3, 0.3, 0.45, 0.17], [0.45, 0.8, 0.95, 0.5, 0.45, 0.17], [-0.45, 0.8, -0.8, 0.35, 0.46, 0.18], [0.9, 0.9, 1.55, 0.8, 0.43, 0.16], [-0.9, 0.9, -1.5, 0.75, 0.44, 0.16],
      [1.35, 1.05, 2.0, 1.15, 0.42, 0.15], [-1.35, 1.05, -2.0, 1.15, 0.42, 0.15], [0, 0.35, 1.2, 0.2, 0.46, 0.18], [2.1, 0.8, 2.5, 0.95, 0.43, 0.2], [-2.1, 0.8, -2.5, 0.95, 0.43, 0.2], [3.14, 0.5, 3.14, 0.85, 0.44, 0.24], [2.6, 1.4, 2.8, 1.75, 0.38, 0.15], [-2.6, 1.4, -2.8, 1.75, 0.38, 0.15]]) {
      lock2(head, dark, c, [az, th, 0.27], [(az + taz) / 2, th - 0.25, tr - 0.05], [taz, tth, tr], w, {}, 0.3);
    }
    both((s) => { lock2(head, dark, c, [s * 0.85, 0.75, 0.29], [s * 1.12, 1.15, 0.325], [s * 1.0, 1.55, 0.32], 0.1, {}, 0.35); lock(head, dark, [s * 1.35, 1.1, 0.28], [s * 1.55, 1.7, 0.31], [s * 1.3, 2.05, 0.3], 0.09); });
    lock2(head, dark, c, [-0.2, 0.55, 0.3], [-0.55, 0.9, 0.33], [-0.5, 1.2, 0.31], 0.11, {}, 0.3);
  },
  // Zenitsu: tóc vàng ngọn cam, mái răng cưa phủ trán, hai bên xoè nhọn
  thunder(head, c) {
    const tip = '#f06a14';
    skull(head, c, 1.0, 1.85, 0.298);
    for (const [az, end, w] of [[0, 1.4, 0.13], [0.26, 1.26, 0.13], [-0.26, 1.24, 0.13], [0.52, 1.38, 0.13], [-0.52, 1.37, 0.13], [0.8, 1.52, 0.13], [-0.8, 1.52, 0.13]]) lock2(head, c, tip, [az * 0.35, 0.3, 0.3], [az * 0.9, 0.85, 0.34], [az, end, 0.302], w);
    both((s) => {
      for (const [az, end, r, w] of [[1.1, 1.8, 0.35, 0.17], [1.5, 1.95, 0.37, 0.19], [2.0, 2.0, 0.36, 0.2], [2.55, 2.05, 0.35, 0.2]]) lock2(head, c, tip, [s * az * 0.9, 0.55, 0.28], [s * az, 1.25, 0.35], [s * az * 1.04, end, r], w);
    });
    lock2(head, c, tip, [Math.PI, 0.7, 0.29], [Math.PI, 1.4, 0.36], [Math.PI, 2.05, 0.34], 0.2);
  },
  // Rengoku: bờm lửa vàng ngọn đỏ, hai lọn mái dài trước tai
  // Tengen: tóc trắng bạc vuốt ngược, búi nhỏ sau gáy, vài lọn rủ hai bên mặt
  soundpillar(head, c) {
    const sh = '#c8ccd8';
    skull(head, c, 0.9, 1.75);
    for (const az of [-0.9, -0.45, 0, 0.45, 0.9]) lock2(head, c, sh, [az, 0.62, 0.3], [az * 0.5, 0.12, 0.37], [Math.PI - az * 0.7, 1.05, 0.35], 0.2); // vuốt ngược qua đỉnh ra sau
    both((s) => {
      lock2(head, c, sh, [s * 0.55, 0.55, 0.3], [s * 0.85, 0.9, 0.36], [s * 0.95, 1.7, 0.33], 0.12, {}, 0.4); // lọn rủ trước tai
      lock(head, c, [s * 1.4, 0.7, 0.29], [s * 1.75, 1.3, 0.34], [s * 1.9, 1.9, 0.33], 0.16);
      lock(head, c, [s * 2.2, 0.8, 0.29], [s * 2.5, 1.5, 0.34], [s * 2.6, 2.0, 0.32], 0.17);
    });
    lock2(head, c, sh, [Math.PI, 0.6, 0.29], [Math.PI, 1.3, 0.37], [Math.PI, 1.85, 0.36], 0.22);
    lock(head, c, [Math.PI, 1.4, 0.36], [Math.PI, 1.6, 0.44], [Math.PI, 1.8, 0.47], 0.1); // búi nhỏ
  },
  flamepillar(head, c) {
    const tip = '#e0321a';
    skull(head, c, 0.9, 1.9);
    both((s) => {
      const m = (a, b, d, w, from = 0.6) => lock2(head, c, tip, [s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], [s * d[0], d[1], d[2]], w, {}, from);
      m([0.12, 0.6, 0.29], [0.35, 0.15, 0.46], [0.85, 0.5, 0.5], 0.14); // hai sừng tóc đỏ trên trán
      m([0.5, 0.65, 0.29], [0.95, 0.55, 0.43], [1.3, 0.9, 0.46], 0.17);
      m([0.9, 0.8, 0.29], [1.3, 0.95, 0.45], [1.65, 1.35, 0.5], 0.19);
      m([1.2, 1.0, 0.28], [1.6, 1.5, 0.45], [1.75, 2.0, 0.52], 0.2);
      m([1.7, 1.2, 0.28], [2.0, 1.8, 0.42], [2.0, 2.35, 0.55], 0.22);
      m([2.2, 0.5, 0.29], [2.5, 1.2, 0.44], [2.5, 2.2, 0.56], 0.25);
      m([0.7, 0.75, 0.3], [1.08, 1.35, 0.35], [0.88, 2.05, 0.4], 0.12, 0.5); // lọn mái dài hai bên mặt
      lock(head, c, [s * 0.1, 0.5, 0.3], [s * 0.6, 0.7, 0.34], [s * 0.85, 1.15, 0.31], 0.14); // mái rẽ ngôi
      lock(head, c, [s * 0.3, 0.3, 0.29], [s * 0.4, 0.05, 0.42], [s * 2.2, 0.55, 0.46], 0.2);
    });
    lock2(head, c, tip, [Math.PI, 0.4, 0.29], [Math.PI, 1.3, 0.47], [Math.PI, 2.3, 0.57], 0.28);
  },
  // Akaza: tóc ngắn hồng sẫm, dựng lởm chởm
  akaza(head, c) {
    skull(head, c, 0.95, 1.75);
    for (let i = 0; i < 9; i++) { const az = -1.2 + i * 0.3; lock(head, c, [az * 0.6, 0.55, 0.28], [az, 0.75, 0.36], [az * 1.15, 1.05 + (i % 2) * 0.1, 0.33], 0.11); }
    for (let i = 0; i < 12; i++) { const az = (i / 12) * 6.28; lock(head, c, [az, 0.65, 0.27], [az + 0.2, 0.4, 0.37], [az + 0.45, 0.45 + (i % 3) * 0.12, 0.41], 0.12); }
    for (let i = 0; i < 6; i++) { const az = (i / 6) * 6.28 + 0.5; lock(head, c, [az, 0.2, 0.28], [az + 0.3, 0.1, 0.37], [az + 0.8, 0.3, 0.41], 0.11); }
    both((s) => { for (const [az, th] of [[1.6, 1.0], [2.2, 1.2], [2.8, 1.35]]) lock(head, c, [s * az, th - 0.3, 0.28], [s * az, th, 0.34], [s * (az + 0.2), th + 0.25, 0.34], 0.12); });
  },
  // Sylas: tóc nâu đen dài vuốt ngược, buông xuống vai
  sylas(head, c) {
    skull(head, c, 0.82, 1.9);
    for (const az of [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]) lock(head, c, [az, 0.82, 0.28], [az * 1.4, 0.2, 0.35], [Math.PI - az * 0.9, 0.75, 0.33], 0.15);
    both((s) => {
      lock(head, c, [s * 0.95, 0.8, 0.29], [s * 1.35, 0.9, 0.36], [s * 1.7, 2.0, 0.38], 0.17);
      lock(head, c, [s * 1.5, 0.7, 0.29], [s * 2.0, 1.2, 0.37], [s * 1.9, 2.4, 0.42], 0.2);
      lock(head, c, [s * 2.2, 0.7, 0.29], [s * 2.6, 1.4, 0.37], [s * 2.35, 2.55, 0.46], 0.22);
      lock(head, c, [s * 0.35, 0.65, 0.3], [s * 1.0, 0.75, 0.36], [s * 1.12, 1.8, 0.34], 0.055); // vài sợi xoà trước mặt
    });
    lock(head, c, [Math.PI, 0.8, 0.29], [Math.PI, 1.6, 0.4], [Math.PI, 2.5, 0.46], 0.28);
  },
  // Akali: tóc đen buộc đuôi ngựa thật cao trên đỉnh đầu, xoè nhọn ra sau; mái ngắn lệch, vài lọn rủ bên tai
  honglien(head, c) {
    skull(head, c, 0.92, 1.75, 0.298);
    for (const [az, end, w] of [[-0.45, 1.2, 0.1], [-0.15, 1.28, 0.11], [0.18, 1.22, 0.1], [0.5, 1.3, 0.1]]) lock(head, c, [az * 0.3, 0.35, 0.3], [az * 0.8, 0.85, 0.35], [az, end, 0.31], w);
    both((s) => lock(head, c, [s * 0.9, 0.6, 0.3], [s * 1.2, 1.0, 0.35], [s * 1.3, 1.6, 0.32], 0.08));
    lock(head, c, [Math.PI, 0.5, 0.28], [Math.PI, 0.05, 0.5], [Math.PI, 0.5, 0.85], 0.22); // đuôi ngựa vút lên rồi ra sau
    lock(head, c, [Math.PI + 0.35, 0.45, 0.29], [Math.PI + 0.5, 0.15, 0.6], [Math.PI + 0.75, 0.95, 0.85], 0.13);
    lock(head, c, [Math.PI - 0.35, 0.45, 0.29], [Math.PI - 0.5, 0.15, 0.6], [Math.PI - 0.75, 0.95, 0.85], 0.13);
    lock(head, c, [Math.PI, 0.45, 0.29], [Math.PI, 0.55, 0.6], [Math.PI, 1.4, 0.8], 0.16);
  },
  // Yasuo: tóc đen dài buộc đuôi ngựa cao, hai lọn mái dài rủ hai bên mặt
  yasuo(head, c) {
    skull(head, c, 0.9, 1.85, 0.298);
    for (const [az, end, w] of [[0.05, 1.4, 0.1], [0.3, 1.34, 0.12], [-0.28, 1.36, 0.12], [0.55, 1.5, 0.12], [-0.55, 1.5, 0.12]]) lock(head, c, [az * 0.4, 0.4, 0.3], [az * 0.9, 0.95, 0.34], [az, end, 0.31], w);
    both((s) => {
      lock(head, c, [s * 0.5, 0.45, 0.3], [s * 0.85, 1.1, 0.36], [s * 0.95, 2.1, 0.36], 0.09); // lọn mái dài rủ bên má
      lock(head, c, [s * 1.2, 0.8, 0.29], [s * 1.5, 1.2, 0.34], [s * 1.75, 1.9, 0.33], 0.15);
    });
    lock(head, c, [Math.PI, 0.55, 0.29], [Math.PI, 0.5, 0.56], [Math.PI, 1.7, 0.66], 0.2); // đuôi ngựa cao
    lock(head, c, [Math.PI, 0.5, 0.5], [Math.PI, 1.5, 0.7], [Math.PI, 2.5, 0.72], 0.17);
  },
  // Dương Tiễn: tóc đen vuốt hết ra sau búi cao thành búi tó trên đỉnh, hai lọn mái dài rủ hai bên má
  yangjian(head, c) {
    skull(head, c, 0.95, 1.9, 0.298);
    for (const [az, end, w] of [[-0.5, 1.3, 0.11], [-0.2, 1.35, 0.11], [0.1, 1.3, 0.1], [0.4, 1.35, 0.11], [0.7, 1.3, 0.1]]) lock(head, c, [az * 0.4, 0.35, 0.3], [az * 0.9, 0.8, 0.34], [az + 0.1, end, 0.31], w);
    both((s) => lock(head, c, [s * 0.6, 0.5, 0.3], [s * 0.9, 1.1, 0.36], [s * 1.0, 1.9, 0.35], 0.07));
    lock(head, c, [0, 0.12, 0.29], [0, -0.05, 0.4], [0, 0.0, 0.48], 0.24); // búi tó trên đỉnh
    lock(head, c, [Math.PI, 0.6, 0.29], [Math.PI, 1.5, 0.4], [Math.PI, 2.4, 0.44], 0.15);
  },
  // Hades: tóc bạc trắng dài vừa, mái rối vuốt ra sau, vài sợi rủ xuống trán và hai bên mặt
  hades(head, c) {
    skull(head, c, 0.95, 2.0, 0.298);
    for (const [az, end, w] of [[-0.7, 1.4, 0.12], [-0.35, 1.5, 0.12], [0, 1.45, 0.11], [0.35, 1.5, 0.12], [0.7, 1.4, 0.12]]) lock(head, c, [az * 0.4, 0.35, 0.3], [az * 0.9, 0.9, 0.35], [az + 0.15, end, 0.32], w);
    for (const [az, th] of [[-0.4, 0.2], [0.2, 0.25], [0.8, 0.3], [-1.0, 0.3]]) lock(head, c, [az, th, 0.29], [az + 0.2, th - 0.1, 0.4], [az + 0.9, th + 0.2, 0.45], 0.1);
    both((s) => {
      lock(head, c, [s * 0.55, 0.5, 0.3], [s * 0.9, 1.1, 0.36], [s * 1.0, 2.0, 0.35], 0.08);
      lock(head, c, [s * 1.3, 0.7, 0.29], [s * 1.6, 1.3, 0.38], [s * 1.7, 2.3, 0.4], 0.16);
      lock(head, c, [s * 2.0, 0.8, 0.29], [s * 2.3, 1.4, 0.4], [s * 2.2, 2.4, 0.42], 0.17);
    });
    for (const az of [2.8, Math.PI, -2.8]) lock(head, c, [az, 0.9, 0.29], [az, 1.6, 0.4], [az, 2.5, 0.44], 0.22);
  },
  // Tần Thủy Hoàng: tóc đen ánh tím ngắn dựng lởm chởm, mái rối rủ xuống trán
  qinshi(head, c) {
    skull(head, c, 0.95, 1.8, 0.298);
    for (let i = 0; i < 9; i++) { const az = -1.2 + i * 0.3; lock(head, c, [az * 0.6, 0.45, 0.28], [az, 0.7, 0.36], [az * 1.15, 1.0 + (i % 2) * 0.15, 0.34], 0.12); }
    for (let i = 0; i < 8; i++) { const az = (i / 8) * 6.28; lock(head, c, [az, 0.6, 0.27], [az + 0.2, 0.35, 0.37], [az + 0.45, 0.4 + (i % 3) * 0.12, 0.41], 0.12); }
    for (const az of [-0.35, 0.05, 0.4]) lock(head, c, [az, 0.3, 0.29], [az * 1.2, 0.75, 0.35], [az * 1.4 + 0.1, 1.15, 0.31], 0.1); // mái rủ trán
    for (const az of [2.7, Math.PI, -2.7]) lock(head, c, [az, 0.8, 0.29], [az, 1.3, 0.38], [az, 1.75, 0.4], 0.16); // gáy ngắn
  },
  // Zeus: tóc bạc dài vuốt ra sau, bồng bềnh xuống vai; râu bạc dày dài tới ngực, ria mép rậm
  zeus(head, c) {
    skull(head, c, 0.95, 2.1, 0.298);
    for (const [az, end, w] of [[-0.8, 1.4, 0.13], [-0.4, 1.45, 0.13], [0, 1.4, 0.12], [0.4, 1.45, 0.13], [0.8, 1.4, 0.13]]) lock(head, c, [az * 0.4, 0.35, 0.3], [az * 0.8, 0.9, 0.35], [az * 1.1, end, 0.33], w);
    both((s) => {
      lock(head, c, [s * 1.2, 0.7, 0.29], [s * 1.5, 1.3, 0.38], [s * 1.6, 2.4, 0.4], 0.2);
      lock(head, c, [s * 1.9, 0.8, 0.29], [s * 2.2, 1.5, 0.4], [s * 2.1, 2.7, 0.44], 0.22);
      lock(head, c, [s * 2.5, 0.8, 0.29], [s * 2.7, 1.5, 0.4], [s * 2.5, 2.7, 0.46], 0.2);
    });
    for (const az of [2.7, Math.PI, -2.7]) lock(head, c, [az, 0.9, 0.29], [az, 1.7, 0.42], [az, 2.8, 0.48], 0.26);
    // râu: các lọn dày từ má xuống cằm rồi buông dài
    for (const [az, w] of [[-1.0, 0.13], [-0.65, 0.16], [-0.3, 0.18], [0, 0.19], [0.3, 0.18], [0.65, 0.16], [1.0, 0.13]]) lock(head, c, [az * 0.9, 1.45, 0.3], [az * 0.6, 2.0, 0.39], [az * 0.25, 2.9 + (1 - Math.abs(az)) * 0.35, 0.42], w, { th: 0.5 });
    both((s) => lock(head, c, [s * 0.28, 1.5, 0.3], [s * 0.5, 1.58, 0.36], [s * 0.85, 1.85, 0.36], 0.09)); // ria mép
  },
  // Lucius: tóc bạc xám ngắn, mái xoã lệch che một bên trán, hai lọn bên mặt, gáy dựng lởm chởm
  lucius(head, c) {
    skull(head, c, 0.95, 1.85, 0.298);
    for (const [az, end, w] of [[-0.65, 1.45, 0.12], [-0.3, 1.5, 0.12], [0.05, 1.42, 0.11], [0.4, 1.5, 0.12], [0.8, 1.4, 0.11]]) lock(head, c, [az * 0.4, 0.4, 0.3], [az * 0.9, 0.95, 0.34], [az + 0.25, end, 0.31], w);
    for (const [az, th] of [[-0.5, 0.2], [0.2, 0.25], [0.7, 0.3]]) lock(head, c, [az, th, 0.29], [az + 0.2, th - 0.1, 0.4], [az + 0.8, th + 0.15, 0.45], 0.1); // sợi vểnh trên đỉnh
    both((s) => {
      lock(head, c, [s * 0.5, 0.45, 0.3], [s * 0.85, 1.1, 0.36], [s * 0.95, 1.9, 0.35], 0.08);
      lock(head, c, [s * 1.3, 0.7, 0.29], [s * 1.6, 1.1, 0.37], [s * 1.8, 1.7, 0.37], 0.13);
    });
    for (let i = 0; i < 7; i++) { const az = Math.PI + (i - 3) * 0.36; lock(head, c, [az, 0.7, 0.29], [az, 0.95, 0.4], [az, 1.3 + (i % 2) * 0.25, 0.44], 0.12); }
  },
  // Yone: tóc đen dài buộc búi cao phía sau, mái rẽ hai bên, vài lọn rủ xuống má
  // Ekko: hai bên cạo sát, mớ tóc tết dreadlock bạc trắng dựng lên toả ra, đầu mỗi lọn bịt ống kim loại xám
  ekko(head, c) {
    skull(head, '#2a1c14', 0.75, 1.7, 0.294);
    for (const [az, th] of [[0, 0.5], [0.5, 0.55], [-0.5, 0.55], [1.0, 0.75], [-1.0, 0.75], [0.25, 0.22], [-0.25, 0.22], [0.8, 0.25], [-0.8, 0.25], [Math.PI, 0.45], [2.3, 0.6], [-2.3, 0.6], [1.6, 0.5], [-1.6, 0.5]])
      lock2(head, c, '#6a6e78', [az, th, 0.27], [az, th * 0.6, 0.42], [az * 1.05, th * 0.9 + 0.18, 0.53], 0.09, { th: 1 }, 0.8);
  },
  // Tôn Ngộ Không: tóc lông khỉ vàng nâu xù dựng, mái lởm chởm, tóc mai dày xuống má
  monkeyking(head, c) {
    skull(head, c, 0.95, 1.9, 0.298);
    for (const [az, end, w] of [[-0.7, 1.15, 0.14], [-0.35, 1.2, 0.14], [0, 1.1, 0.14], [0.35, 1.2, 0.14], [0.7, 1.15, 0.13]]) lock(head, c, [az * 0.4, 0.35, 0.3], [az * 0.9, 0.85, 0.36], [az * 1.1, end, 0.35], w);
    both((s) => {
      lock(head, c, [s * 1.2, 0.8, 0.29], [s * 1.45, 1.3, 0.35], [s * 1.5, 1.85, 0.34], 0.15);
      for (const th of [0.6, 1.0]) lock(head, c, [s * 1.9, th, 0.29], [s * 2.1, th + 0.2, 0.38], [s * 2.25, th + 0.1, 0.47], 0.12, { th: 0.5 });
    });
    for (const az of [2.6, Math.PI, -2.6]) lock(head, c, [az, 0.9, 0.29], [az, 1.4, 0.36], [az, 1.85, 0.37], 0.16);
  },
  yone(head, c) {
    skull(head, c, 0.9, 1.85, 0.298);
    for (const [az, end, w] of [[0.3, 1.3, 0.12], [-0.3, 1.3, 0.12], [0.6, 1.45, 0.12], [-0.6, 1.45, 0.12]]) lock(head, c, [az * 0.4, 0.4, 0.3], [az * 0.9, 0.95, 0.34], [az, end, 0.31], w);
    both((s) => {
      lock(head, c, [s * 0.35, 0.45, 0.3], [s * 0.7, 1.15, 0.36], [s * 0.8, 2.0, 0.35], 0.08); // lọn rủ hai bên má
      lock(head, c, [s * 1.2, 0.8, 0.29], [s * 1.5, 1.25, 0.34], [s * 1.7, 2.0, 0.33], 0.15);
    });
    lock(head, c, [Math.PI, 0.4, 0.29], [Math.PI, 0.3, 0.5], [Math.PI, 0.7, 0.58], 0.24); // búi tóc cao
    lock(head, c, [Math.PI, 0.6, 0.5], [Math.PI, 1.6, 0.66], [Math.PI, 2.6, 0.6], 0.16);  // đuôi tóc dài
  },
  // Eren (theo ảnh nguyên tác mùa cuối): tóc nâu vuốt ngược hết ra sau để lộ trán, búi thấp sau gáy, hai bên mai cạo gọn, vài lọn dài mảnh rủ hai bên má
  scout(head, c) {
    skull(head, c, 0.98, 1.75, 0.297);
    // vài lọn mái dài vuốt ngược từ chân tóc ra sau đỉnh đầu
    for (const az of [-0.9, -0.45, 0, 0.45, 0.9]) lock(head, c, [az * 0.6, 0.98, 0.3], [az * 0.5, 0.75, 0.32], [az * 0.25, 0.45, 0.31], 0.13);
    // búi tóc thấp buộc sau gáy (cục tròn)
    lock(head, c, [Math.PI, 1.35, 0.29], [Math.PI, 1.75, 0.4], [Math.PI, 1.95, 0.5], 0.34, { th: 1.0, grow: 1.0 });
    lock(head, c, [Math.PI - 0.25, 1.45, 0.29], [Math.PI - 0.35, 1.8, 0.4], [Math.PI - 0.6, 2.05, 0.5], 0.1);
    lock(head, c, [Math.PI + 0.25, 1.45, 0.29], [Math.PI + 0.35, 1.8, 0.4], [Math.PI + 0.6, 2.05, 0.5], 0.09);
    both((s) => {
      lock(head, c, [s * 0.75, 0.95, 0.3], [s * 0.85, 1.3, 0.37], [s * 0.9, 1.8, 0.36], 0.05);   // lọn mảnh rủ bên má
      lock(head, c, [s * 0.95, 0.9, 0.3], [s * 1.05, 1.3, 0.365], [s * 1.12, 1.7, 0.355], 0.045);
      lock(head, c, [s * 1.5, 0.9, 0.3], [s * 1.7, 1.2, 0.34], [s * 2.0, 1.5, 0.34], 0.12);   // tóc trên tai vuốt ra sau
    });
  },
  // Thor: tóc đỏ đồng vuốt ngược buộc sau gáy, hai bím tóc rủ hai bên má
  thor(head, c) {
    skull(head, c, 0.98, 1.95, 0.297);
    for (const az of [-0.8, -0.4, 0, 0.4, 0.8]) lock(head, c, [az * 0.6, 0.95, 0.3], [az * 0.5, 0.7, 0.32], [az * 0.25, 0.4, 0.31], 0.14);
    lock(head, c, [Math.PI, 1.3, 0.29], [Math.PI, 1.9, 0.4], [Math.PI, 2.4, 0.46], 0.22, { th: 0.9 });
    both((s) => { lock(head, c, [s * 1.45, 0.9, 0.3], [s * 1.55, 1.5, 0.36], [s * 1.6, 2.2, 0.38], 0.12); lock(head, c, [s * 0.9, 1.1, 0.3], [s * 1.0, 1.8, 0.37], [s * 1.05, 2.4, 0.36], 0.07); });
  },
  // Lee Sin: tóc đen cắt sát đầu
  leesin(head, c) {
    skull(head, c, 0.88, 1.8, 0.293);
    for (const az of [-0.5, -0.2, 0.1, 0.4]) lock(head, c, [az * 0.5, 0.3, 0.29], [az, 0.6, 0.31], [az * 1.1, 0.95, 0.3], 0.13);
  },
  // Toji: tóc đen thẳng, mái dài nhọn rủ sát mắt, gáy ngắn
  toji(head, c) {
    skull(head, c, 0.98, 1.85, 0.298);
    for (const [az, end, w, bend] of [[0.02, 1.52, 0.085, 0.06], [0.22, 1.34, 0.12, 0.1], [-0.2, 1.36, 0.12, -0.08], [0.46, 1.42, 0.12, 0.12], [-0.45, 1.44, 0.12, -0.12], [0.72, 1.55, 0.12, 0.1], [-0.72, 1.55, 0.12, -0.1]]) lock(head, c, [az * 0.3, 0.3, 0.3], [az * 0.8, 0.85, 0.34], [az + bend, end, 0.3], w);
    both((s) => {
      for (const [az, end, w] of [[0.95, 1.8, 0.15], [1.3, 1.75, 0.18], [1.9, 1.85, 0.2], [2.5, 2.0, 0.2]]) lock(head, c, [s * az * 0.8, 0.45, 0.29], [s * az, 1.15, 0.345], [s * az * 1.03, end, 0.31], w);
      lock(head, c, [s * 0.6, 0.35, 0.29], [s * 1.4, 0.4, 0.37], [s * 1.9, 0.95, 0.37], 0.14);
    });
    lock(head, c, [Math.PI, 0.6, 0.29], [Math.PI, 1.4, 0.35], [Math.PI, 2.1, 0.31], 0.22);
  },
  // Gojo: tóc trắng bồng xù, mái dài rối phủ tới mắt
  satoru(head, c) {
    skull(head, c, 0.95, 1.85, 0.3);
    for (const [az, end, w, bend] of [[0.05, 1.5, 0.09, -0.16], [0.24, 1.3, 0.13, 0.2], [-0.22, 1.33, 0.13, -0.18], [0.5, 1.45, 0.13, 0.22], [-0.52, 1.4, 0.13, -0.2], [0.8, 1.6, 0.13, 0.15], [-0.8, 1.62, 0.13, -0.15]]) lock(head, c, [-az * 0.25, 0.35, 0.31], [az * 0.9, 0.75, 0.385], [az + bend, end, 0.31], w);
    for (let i = 0; i < 11; i++) { const az = (i / 11) * 6.28 + 0.15; lock(head, c, [az, 0.75, 0.28], [az + 0.15, 0.45, 0.44], [az + 0.5, 0.65 + (i % 3) * 0.18, 0.49], 0.18); }
    for (let i = 0; i < 7; i++) { const az = (i / 7) * 6.28; lock(head, c, [az, 0.35, 0.29], [az + 0.35, 0.12, 0.44], [az + 1.0, 0.35, 0.47], 0.17); }
    both((s) => { for (const [az, end] of [[1.15, 1.7], [1.7, 1.75], [2.3, 1.9], [2.9, 1.95]]) lock(head, c, [s * az * 0.9, 0.7, 0.29], [s * az, 1.2, 0.39], [s * (az + 0.18), end, 0.36], 0.16); });
  },
  // Naruto: tóc vàng dựng nhiều gai, hai chùm trước tai
  foxninja(head, c) {
    skull(head, c, 0.9, 1.8);
    const sp = (az, th, taz, tth, tr, w) => lock(head, c, [az, th, 0.27], [(az + taz) / 2, (th + tth) / 2 - 0.08, (0.27 + tr) / 2 + 0.04], [taz, tth, tr], w, { th: 0.55 });
    sp(0, 0.5, 0.1, 0.12, 0.54, 0.2);
    both((s) => {
      sp(s * 0.5, 0.65, s * 0.8, 0.42, 0.52, 0.19); sp(s * 1.1, 0.8, s * 1.45, 0.65, 0.53, 0.19); sp(s * 1.6, 1.05, s * 1.8, 1.15, 0.5, 0.17); sp(s * 2.2, 0.75, s * 2.35, 0.55, 0.5, 0.2); sp(s * 2.7, 1.25, s * 2.8, 1.45, 0.44, 0.17);
      lock(head, c, [s * 1.25, 1.1, 0.29], [s * 1.25, 1.55, 0.33], [s * 1.05, 1.95, 0.31], 0.11); // tóc mai
      lock(head, c, [s * 0.18, 0.55, 0.3], [s * 0.45, 0.8, 0.345], [s * 0.72, 1.08, 0.31], 0.11);
    });
    sp(Math.PI, 0.55, Math.PI, 0.5, 0.52, 0.22);
    lock(head, c, [0, 0.55, 0.3], [0.1, 0.8, 0.345], [0.04, 1.02, 0.315], 0.1);
  },
  // Itachi: tóc đen dài rẽ ngôi giữa, hai mái dài ôm mặt tới cằm, buộc thấp sau lưng
  crowcloak(head, c) {
    skull(head, c, 0.9, 2.0, 0.296);
    both((s) => {
      lock(head, c, [s * 0.05, 0.4, 0.3], [s * 0.75, 0.75, 0.37], [s * 0.86, 2.25, 0.35], 0.15);
      lock(head, c, [s * 0.5, 0.45, 0.29], [s * 1.2, 0.85, 0.36], [s * 1.18, 2.15, 0.35], 0.2);
      lock(head, c, [s * 1.4, 0.7, 0.29], [s * 1.75, 1.35, 0.34], [s * 1.7, 2.1, 0.31], 0.2);
      lock(head, c, [s * 2.3, 0.7, 0.29], [s * 2.5, 1.5, 0.35], [s * 2.8, 2.15, 0.31], 0.2);
    });
    lock(head, c, [Math.PI, 1.6, 0.29], [Math.PI, 2.35, 0.44], [Math.PI, 2.6, 0.72], 0.17, { th: 0.7 });
  },
  // Sasuke: tóc đen xanh, đuôi gai dựng sau gáy, hai mái dài ôm mặt
  avenger(head, c) {
    skull(head, c, 0.95, 1.85, 0.297);
    both((s) => {
      lock(head, c, [s * 0.05, 0.35, 0.3], [s * 0.72, 0.7, 0.375], [s * 0.88, 2.0, 0.34], 0.15); // mái dài
      lock(head, c, [s * 0.4, 0.45, 0.29], [s * 1.2, 0.9, 0.37], [s * 1.15, 1.95, 0.34], 0.17);
      lock(head, c, [s * 1.6, 0.9, 0.29], [s * 2.0, 1.4, 0.37], [s * 1.9, 1.95, 0.37], 0.18);
    });
    for (const [az, end] of [[0.02, 1.5], [0.26, 1.3], [-0.24, 1.32]]) lock(head, c, [az * 0.3, 0.35, 0.3], [az * 0.8, 0.85, 0.345], [az, end, 0.3], 0.1);
    for (const [az, th, tth, tr, w] of [[3.14, 0.7, 0.45, 0.58, 0.24], [2.5, 0.75, 0.6, 0.54, 0.2], [-2.5, 0.75, 0.6, 0.54, 0.2], [3.14, 0.3, 0.12, 0.52, 0.22], [2.0, 0.6, 0.5, 0.48, 0.19], [-2.0, 0.6, 0.5, 0.48, 0.19], [2.8, 1.2, 1.1, 0.52, 0.19], [-2.8, 1.2, 1.1, 0.52, 0.19], [1.2, 0.35, 0.3, 0.42, 0.17], [-1.2, 0.35, 0.3, 0.42, 0.17]]) lock(head, c, [az, th, 0.27], [az, th - 0.2, 0.42], [az, tth, tr], w, { th: 0.55 });
  },
  // Ichigo: tóc cam dựng tua tủa nhiều gai nhọn, mái lởm chởm che trán
  ichigo(head, c) {
    skull(head, c, 0.92, 1.8, 0.296);
    const sp = (az, th, taz, tth, tr, w) => lock(head, c, [az, th, 0.27], [(az + taz) / 2, (th + tth) / 2 - 0.06, (0.27 + tr) / 2 + 0.03], [taz, tth, tr], w, { th: 0.5 });
    for (let i = 0; i < 9; i++) { const az = (i / 9) * 6.28 + 0.3; sp(az, 0.6, az + 0.2, 0.55 + (i % 3) * 0.15, 0.5, 0.17); }
    for (let i = 0; i < 5; i++) { const az = (i / 5) * 6.28; sp(az, 0.28, az + 0.4, 0.2, 0.47, 0.16); }
    for (const [az, end, bend] of [[0, 1.4, 0.1], [0.3, 1.3, 0.2], [-0.3, 1.32, -0.18], [0.6, 1.4, 0.2], [-0.6, 1.42, -0.2]]) lock(head, c, [az * 0.3, 0.45, 0.3], [az * 0.8, 0.9, 0.35], [az + bend, end, 0.31], 0.13);
    both((s) => lock(head, c, [s * 1.3, 0.9, 0.29], [s * 1.35, 1.4, 0.33], [s * 1.25, 1.8, 0.31], 0.11));
  },
  // Deku (theo bản thiết kế): tóc xanh rêu sẫm xoăn bù xù thành khối to, ngọn ánh xanh, mái xoăn rủ trước trán
  deku(head, c) {
    const tip = new THREE.Color(c).lerp(new THREE.Color('#5ab894'), 0.3).getStyle();
    skull(head, c, 1.0, 1.9, 0.305);
    for (let i = 0; i < 14; i++) { const az = (i / 14) * 6.28 + 0.2; lock2(head, c, tip, [az, 0.55, 0.29], [az + 0.35, 0.38, 0.46], [az + 0.85, 0.62 + (i % 3) * 0.16, 0.45], 0.23, { th: 0.62 }); }
    for (let i = 0; i < 8; i++) { const az = (i / 8) * 6.28; lock2(head, c, tip, [az, 0.25, 0.3], [az + 0.45, 0.06, 0.45], [az + 1.0, 0.3, 0.49], 0.22, { th: 0.62 }); }
    for (let i = 0; i < 7; i++) { const az = Math.PI + (i - 3) * 0.38; lock2(head, c, tip, [az, 1.05, 0.29], [az + 0.2, 1.4, 0.41], [az + 0.45, 1.82, 0.39], 0.2, { th: 0.6 }); } // gáy
    both((s) => lock2(head, c, tip, [s * 1.35, 0.8, 0.29], [s * 1.58, 1.22, 0.4], [s * 1.48, 1.72, 0.37], 0.18, { th: 0.6 }));
    for (const [az, end, bend] of [[0.05, 1.3, 0.28], [0.38, 1.24, 0.32], [-0.3, 1.28, -0.32], [0.7, 1.42, 0.28], [-0.68, 1.42, -0.28], [-0.05, 1.18, -0.25]]) lock2(head, c, tip, [az * 0.3, 0.42, 0.315], [az, 0.88, 0.4], [az + bend, end, 0.34], 0.16, { th: 0.55 });
  },
  // Jotaro (theo bản thiết kế): mũ học sinh đen liền với tóc (vạt sau rách tua), phù hiệu vàng + cúc vàng, lưỡi trai ngắn, tóc mai đen
  jotaro(head, c) {
    const BK = '#17161d', GD = '#d9b452';
    skull(head, c, 1.0, 1.95, 0.298);
    put(head, M(new THREE.CylinderGeometry(0.322, 0.312, 0.2, 28), BK, { outline: true }), 0, 0.17, 0);
    put(head, M(new THREE.SphereGeometry(0.318, 26, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), BK, { outline: true }), 0, 0.22, 0).scale.y = 0.55;
    put(head, M(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20, 1, false, -Math.PI / 2, Math.PI), BK, { outline: true }), 0, 0.09, 0.24, 0.12).scale.set(1.25, 1, 0.85);
    put(head, M(new THREE.CylinderGeometry(0.326, 0.326, 0.025, 28, 1, true), '#2a2832'), 0, 0.085, 0); // dải mũ
    put(head, M(new THREE.BoxGeometry(0.12, 0.08, 0.02), GD, { outline: true }), -0.04, 0.19, 0.322);  // phù hiệu
    put(head, M(new THREE.BoxGeometry(0.06, 0.04, 0.022), '#8a6a24'), -0.04, 0.19, 0.326);
    put(head, M(new THREE.SphereGeometry(0.028, 10, 8), GD, { outline: true }), 0.08, 0.17, 0.318);   // cúc vàng
    lock(head, BK, [Math.PI, 0.9, 0.3], [Math.PI, 1.6, 0.4], [Math.PI, 2.3, 0.42], 0.5, { th: 0.5 }); // vạt mũ – tóc phía sau
    for (const a of [-0.35, 0.35]) lock(head, BK, [Math.PI + a, 1.1, 0.3], [Math.PI + a * 1.2, 1.7, 0.39], [Math.PI + a * 1.4, 2.35, 0.4], 0.22, { th: 0.5 }); // tua rách
    both((s) => { lock(head, BK, [s * 2.4, 1.0, 0.3], [s * 2.5, 1.6, 0.38], [s * 2.6, 2.1, 0.38], 0.2, { th: 0.5 }); lock(head, c, [s * 1.3, 1.0, 0.29], [s * 1.4, 1.45, 0.33], [s * 1.3, 1.85, 0.31], 0.12); });
  },
  // Sung Jin-Woo: tóc đen rối bồng, mái nhọn lởm chởm rủ xuống giữa trán và hai bên mắt, tóc gáy vểnh nhọn
  jinwoo(head, c) {
    skull(head, c, 1.0, 2.2, 0.3);
    for (const [az, end, bend, w] of [[0, 1.32, 0.05, 0.15], [0.3, 1.28, 0.16, 0.14], [-0.3, 1.3, -0.14, 0.14], [0.6, 1.36, 0.2, 0.14], [-0.6, 1.34, -0.22, 0.14], [0.14, 1.18, -0.1, 0.1], [-0.16, 1.2, 0.12, 0.1], [0.88, 1.4, 0.18, 0.13], [-0.88, 1.42, -0.18, 0.13]])
      lock(head, c, [az * 0.3, 0.3, 0.32], [az + bend * 0.5, 0.82, 0.375], [az + bend, end, 0.322], w, { th: 0.45 });
    both((s) => {
      lock(head, c, [s * 1.15, 0.55, 0.3], [s * 1.4, 1.1, 0.37], [s * 1.38, 1.7, 0.335], 0.17, { th: 0.45 });
      lock(head, c, [s * 1.6, 0.7, 0.29], [s * 1.85, 1.2, 0.37], [s * 1.95, 1.8, 0.34], 0.17, { th: 0.45 });
      lock(head, c, [s * 2.2, 0.8, 0.29], [s * 2.35, 1.4, 0.37], [s * 2.55, 1.9, 0.36], 0.17, { th: 0.5 });
    });
    for (let i = 0; i < 7; i++) { const az = Math.PI + (i - 3) * 0.38; lock(head, c, [az, 0.85, 0.3], [az + (i - 3) * 0.04, 1.55, 0.37], [az + (i - 3) * 0.1, 2.15 + (i % 2) * 0.12, 0.37], 0.2, { th: 0.5 }); }
    for (let i = 0; i < 8; i++) { const az = (i / 8) * 6.28 + 0.2; lock(head, c, [az, 0.2, 0.3], [az + 0.3, 0.32, 0.37], [az + 0.65, 0.62 + (i % 3) * 0.1, 0.38], 0.16, { th: 0.55 }); }
  },
  // Sukuna: tóc hồng ngắn dựng ngược lởm chởm, mái thưa hở trán
  sukuna(head, c) {
    skull(head, c, 0.82, 1.4, 0.3);
    // chân tóc quanh đầu, các lọn ngắn dựng ngược lên và xoè ra sau, lởm chởm
    for (let i = 0; i < 18; i++) {
      const az = (i / 18) * 6.28 + 0.17, fr = Math.cos(az), th0 = 0.8 + (1 - fr) * 0.2, j = (i * 7) % 5;
      lock(head, c, [az, th0, 0.29], [az + 0.04, th0 - 0.28, 0.37], [az * (fr > 0.3 ? 0.8 : 1) + 0.06, th0 - 0.5 - j * 0.04, 0.46 + j * 0.012], 0.16, { th: 0.5 });
    }
    // chỏm đầu: mũi nhọn chĩa thẳng lên
    for (let i = 0; i < 7; i++) { const az = i * 0.9 + 0.3; lock(head, c, [az, 0.35, 0.29], [az + 0.1, 0.22, 0.37], [az + 0.25, 0.18 + (i % 2) * 0.12, 0.47], 0.16, { th: 0.5 }); }
    // mái thưa: vài lọn nhỏ vểnh lên trên trán
    for (const az of [-0.32, 0.05, 0.38]) lock(head, c, [az, 0.74, 0.3], [az * 1.1, 0.86, 0.34], [az * 1.3, 0.72, 0.39], 0.07, { th: 0.5 });
  },
  // Geto: tóc đen dài, búi nửa đầu sau gáy, phần dưới xoã dài quá vai, một lọn mái rủ cong xuống trán
  geto(head, c) {
    skull(head, c, 1.0, 2.1, 0.3);
    put(head, M(new THREE.SphereGeometry(0.1, 14, 10), c, { outline: true }), 0, 0.2, -0.27).scale.set(1.1, 1, 1); // búi tóc
    put(head, M(new THREE.TorusGeometry(0.07, 0.02, 6, 14), c, { outline: true }), 0, 0.2, -0.2, 0.5, 0, 0);
    for (let i = 0; i < 9; i++) { const az = Math.PI + (i - 4) * 0.34; lock(head, c, [az, 1.2, 0.29], [az + (i - 4) * 0.03, 1.85, 0.38], [az + (i - 4) * 0.06, 2.5 + (i % 2) * 0.08, 0.62], 0.22, { th: 0.45 }); } // xoã sau lưng
    both((s) => { lock(head, c, [s * 1.35, 0.9, 0.29], [s * 1.55, 1.6, 0.37], [s * 1.65, 2.35, 0.52], 0.2, { th: 0.45 }); lock(head, c, [s * 1.85, 1.0, 0.29], [s * 2.0, 1.7, 0.38], [s * 2.15, 2.45, 0.56], 0.2, { th: 0.45 }); });
    for (let i = 0; i < 8; i++) { const az = (i / 8) * 6.28 + 0.4; lock(head, c, [az, 0.35, 0.29], [az + 0.3, 0.5, 0.33], [az * 0.6 + Math.PI * 0.4, 0.9, 0.32], 0.18, { th: 0.5 }); } // vuốt ngược ra sau
    lock(head, c, [0.3, 0.55, 0.3], [0.42, 0.95, 0.37], [0.22, 1.45, 0.35], 0.07, { th: 0.5 }); // lọn mái rủ xuống trán
  },
  // Hulk: tóc đen ngắn rối dựng lởm chởm
  hulk(head, c) {
    skull(head, c, 0.95, 1.85, 0.298);
    for (let i = 0; i < 12; i++) { const az = (i / 12) * 6.28; lock(head, c, [az, 0.55, 0.29], [az + 0.25, 0.45, 0.36], [az + 0.5, 0.65 + (i % 3) * 0.12, 0.37], 0.18, { th: 0.6 }); }
    for (const [az, end, bend] of [[0.05, 1.15, 0.2], [0.35, 1.1, 0.25], [-0.3, 1.12, -0.25], [0.65, 1.25, 0.2], [-0.62, 1.25, -0.2]]) lock(head, c, [az * 0.3, 0.42, 0.31], [az, 0.8, 0.36], [az + bend, end, 0.32], 0.14, { th: 0.5 });
  },
  // Viego: tóc bạch kim dài rối tới vai, mái lệch phủ một bên mặt, ngọn hơi ánh xanh
  viego(head, c) {
    const tip = new THREE.Color(c).lerp(new THREE.Color('#9ae8d8'), 0.25).getStyle();
    skull(head, c, 0.98, 1.95, 0.3);
    for (let i = 0; i < 9; i++) { const az = Math.PI + (i - 4) * 0.36; lock2(head, c, tip, [az, 0.7, 0.29], [az + (i - 4) * 0.05, 1.45, 0.38], [az + (i - 4) * 0.1, 2.25 + (i % 2) * 0.15, 0.36], 0.22, { th: 0.5 }); } // tóc sau rủ xuống gáy
    both((s) => { lock2(head, c, tip, [s * 1.1, 0.6, 0.29], [s * 1.45, 1.3, 0.38], [s * 1.4, 2.1, 0.37], 0.2, { th: 0.5 }); lock2(head, c, tip, [s * 1.6, 0.8, 0.29], [s * 1.9, 1.5, 0.39], [s * 2.0, 2.2, 0.38], 0.2, { th: 0.5 }); });
    for (let i = 0; i < 8; i++) { const az = (i / 8) * 6.28; lock2(head, c, tip, [az, 0.3, 0.3], [az + 0.4, 0.2, 0.42], [az + 0.9, 0.5 + (i % 3) * 0.12, 0.43], 0.2, { th: 0.55 }); } // tóc rối trên đỉnh
    for (const [az, end, bend] of [[-0.25, 1.75, -0.12], [-0.05, 1.6, -0.2], [0.2, 1.45, 0.15], [0.45, 1.35, 0.2], [-0.5, 1.6, -0.15]]) lock2(head, c, tip, [az * 0.3, 0.4, 0.31], [az, 0.95, 0.37], [az + bend, end, 0.33], 0.15, { th: 0.5 }); // mái lệch
  },
  // Stand Star Platinum: bờm tím than dài bồng bềnh hất ngược ra sau, ngọn vểnh lên như lửa, vài lọn rủ hai bên trán
  starplat(head, c) {
    const tip = new THREE.Color(c).lerp(new THREE.Color('#8a72e0'), 0.35).getStyle();
    skull(head, c, 0.95, 1.9, 0.3);
    for (let i = 0; i < 9; i++) { const d = (i - 4) * 0.34; lock2(head, c, tip, [d * 0.5, 0.35, 0.3], [Math.PI + d, 0.55, 0.52], [Math.PI + d * 1.3, 0.85 + (i % 3) * 0.18, 0.86], 0.27, { th: 0.5 }); } // lớp trên hất ngược
    for (let i = 0; i < 7; i++) { const d = (i - 3) * 0.42; lock2(head, c, tip, [Math.PI + d, 1.0, 0.29], [Math.PI + d * 1.15, 1.45, 0.47], [Math.PI + d * 1.4, 1.95 + (i % 2) * 0.2, 0.76], 0.26, { th: 0.5 }); } // lớp dưới rủ sau lưng
    both((s) => {
      lock2(head, c, tip, [s * 0.4, 0.45, 0.3], [s * 0.75, 0.9, 0.37], [s * 0.85, 1.38, 0.34], 0.15, { th: 0.5 });
      lock2(head, c, tip, [s * 1.2, 0.7, 0.29], [s * 1.6, 1.0, 0.45], [s * 2.0, 1.2, 0.66], 0.2, { th: 0.5 });
    });
  },
  // Muzan (dạng người): tóc đen gợn sóng dài tới gáy, mái rẽ lệch rủ xuống trán, đuôi tóc xoăn vểnh
  muzan(head, c) {
    skull(head, c, 1.0, 1.95, 0.298);
    for (let i = 0; i < 9; i++) { const az = Math.PI + (i - 4) * 0.34, w = (i % 2 ? 1 : -1) * 0.14; lock(head, c, [az, 0.75, 0.29], [az + w, 1.5, 0.37], [az - w * 0.5, 2.18 + (i % 3) * 0.06, 0.34], 0.21, { th: 0.55 }); }
    for (let i = 0; i < 7; i++) { const az = Math.PI + (i - 3) * 0.42; lock(head, c, [az, 1.95, 0.34], [az + 0.18, 2.3, 0.41], [az + 0.34, 2.12, 0.45], 0.1, { th: 0.6 }); } // đuôi xoăn ở gáy
    both((s) => {
      lock(head, c, [s * 1.2, 0.6, 0.29], [s * 1.55, 1.4, 0.38], [s * 1.38, 2.05, 0.35], 0.19, { th: 0.55 });
      lock(head, c, [s * 1.75, 0.7, 0.29], [s * 2.05, 1.5, 0.39], [s * 1.88, 2.15, 0.36], 0.2, { th: 0.55 });
      lock(head, c, [s * 1.3, 1.85, 0.34], [s * 1.5, 2.15, 0.4], [s * 1.66, 1.98, 0.44], 0.09, { th: 0.6 });
    });
    for (const [az, end, bend] of [[-0.6, 1.32, -0.28], [-0.3, 1.4, -0.18], [0.05, 1.3, 0.22], [0.38, 1.22, 0.26], [0.7, 1.28, 0.2]]) lock(head, c, [az * 0.4 - 0.18, 0.35, 0.31], [az + bend, 0.9, 0.375], [az, end, 0.322], 0.15, { th: 0.5 });
    for (let i = 0; i < 6; i++) { const az = (i / 6) * 6.28 + 0.3; lock(head, c, [az, 0.35, 0.3], [az + 0.4, 0.3, 0.375], [az + 0.8, 0.55, 0.365], 0.16, { th: 0.5 }); }
  },
  // Muzan dạng quỷ: tóc trắng bạc dài thẳng rủ tới thắt lưng, mái dài rẽ giữa
  muzandemon(head, c) {
    const sh = new THREE.Color(c).lerp(new THREE.Color('#a8aec2'), 0.45).getStyle();
    skull(head, c, 1.0, 1.95, 0.298);
    for (let i = 0; i < 11; i++) { const d = (i - 5) * 0.27; lock2(head, c, sh, [Math.PI + d * 0.8, 0.7, 0.29], [Math.PI + d, 1.6, 0.41], [Math.PI + d * 1.1, 2.7 + (i % 2) * 0.06, 0.8 + (i % 3) * 0.05], 0.23, { th: 0.45 }, 0.62); }
    both((s) => {
      lock2(head, c, sh, [s * 1.0, 0.55, 0.29], [s * 1.42, 1.4, 0.39], [s * 1.28, 2.4, 0.52], 0.17, { th: 0.45 }, 0.6);
      lock2(head, c, sh, [s * 1.6, 0.7, 0.29], [s * 1.92, 1.6, 0.41], [s * 2.02, 2.55, 0.64], 0.2, { th: 0.45 }, 0.6);
      lock(head, c, [s * 0.1, 0.3, 0.31], [s * 0.6, 0.9, 0.365], [s * 0.86, 1.6, 0.335], 0.15, { th: 0.45 });
      lock(head, c, [s * 0.3, 0.45, 0.31], [s * 0.92, 1.1, 0.375], [s * 1.06, 1.92, 0.35], 0.15, { th: 0.45 });
    });
  },
  // David Martinez: hai bên cạo sát, mái pompadour nâu sẫm dựng cao từng mũi nhọn hất ra sau
  david(head, c) {
    const side = new THREE.Color(c).lerp(new THREE.Color('#2a2420'), 0.5).getStyle();
    skull(head, side, 1.15, 1.8, 0.293);
    put(head, M(new THREE.SphereGeometry(0.299, 24, 10, 0, Math.PI * 2, 0, 0.72), c, { outline: true, ot: 1.03 }), 0, 0, 0);
    for (const az of [-0.36, -0.12, 0.12, 0.36]) lock(head, c, [az, 0.66, 0.29], [az * 1.05, 0.32, 0.4], [az * 1.15, 0.2, 0.47], 0.16, { th: 0.6 }); // hàng trước vểnh lên
    for (const az of [-0.48, -0.16, 0.16, 0.48]) lock(head, c, [az, 0.42, 0.29], [az, 0.12, 0.42], [Math.PI - az * 1.4, 0.28, 0.48], 0.15, { th: 0.6 }); // hàng giữa hất ngược
    for (const az of [-0.7, -0.25, 0.25, 0.7]) lock(head, c, [Math.PI + az, 0.25, 0.29], [Math.PI + az, 0.42, 0.39], [Math.PI + az * 1.3, 0.7, 0.45], 0.15, { th: 0.6 }); // mũi nhọn sau gáy
    both((s) => lock(head, c, [s * 0.72, 0.55, 0.29], [s * 0.8, 0.32, 0.38], [s * 1.25, 0.45, 0.45], 0.12, { th: 0.6 }));
  },
  // Yuta: tóc đen ngắn hơi rối, mái lệch chéo phủ trán (rẽ ngôi bên trái, hất sang phải), lọn che tai, gáy lởm chởm
  yuta(head, c) {
    skull(head, c, 1.0, 2.25, 0.298);
    for (const [az, end, bend, w] of [[0.55, 1.2, -0.22, 0.14], [0.28, 1.28, -0.3, 0.14], [0, 1.35, -0.32, 0.14], [-0.27, 1.33, -0.3, 0.14], [-0.52, 1.3, -0.25, 0.13], [-0.78, 1.34, -0.18, 0.12], [0.14, 1.18, -0.22, 0.1], [-0.4, 1.24, -0.24, 0.1]])
      lock(head, c, [az * 0.4 + 0.22, 0.3, 0.31], [az + bend * 0.6, 0.85, 0.362], [az + bend, end, 0.322], w, { th: 0.45 });
    both((s) => {
      lock(head, c, [s * 0.95, 0.6, 0.3], [s * 1.22, 1.15, 0.352], [s * 1.2, 1.72, 0.332], 0.15, { th: 0.45 });
      lock(head, c, [s * 1.42, 0.7, 0.29], [s * 1.64, 1.25, 0.356], [s * 1.62, 1.82, 0.342], 0.17, { th: 0.45 });
    });
    for (let i = 0; i < 7; i++) { const az = Math.PI + (i - 3) * 0.4; lock(head, c, [az, 0.9, 0.295], [az, 1.6, 0.35], [az + (i - 3) * 0.05, 2.25 + (i % 2) * 0.1, 0.33], 0.2, { th: 0.5 }); }
    for (let i = 0; i < 5; i++) { const az = (i / 5) * 6.28 + 0.3; lock(head, c, [az, 0.25, 0.3], [az + 0.35, 0.36, 0.345], [az + 0.7, 0.66 + (i % 3) * 0.08, 0.352], 0.15, { th: 0.5 }); }
  },
  // Quan Vũ: tóc vấn búi cao trên đỉnh, khăn xanh quấn búi, dải khăn bay sau đầu (râu dài dựng trong trang phục)
  quanvu(head, c) {
    skull(head, c, 0.95, 1.9, 0.297);
    both((s) => lock(head, c, [s * 0.4, 0.4, 0.3], [s * 0.9, 0.8, 0.33], [s * 1.25, 1.25, 0.31], 0.16));
    put(head, M(new THREE.SphereGeometry(0.12, 14, 10), c, { outline: true }), 0, 0.33, -0.04);
    put(head, M(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 16), '#2f8a5a', { outline: true }), 0, 0.3, -0.04);
    lock(head, '#2f8a5a', [Math.PI, 0.55, 0.32], [Math.PI, 0.9, 0.42], [Math.PI, 1.5, 0.48], 0.14, { th: 0.3 });
  },
};
HAIRDO.davidskel = HAIRDO.david; // Cyberskeleton giữ nguyên đầu David
HAIRDO.ichigobankai = HAIRDO.ichigo; // Bankai: vẫn mái tóc cam của Ichigo
const HAIR_OF = { ichigobankai: ['spiky'], geto: ['long'], sukuna: ['spiky'], jinwoo: ['spiky'], hulk: ['short'], viego: ['long'], ichigo: ['spiky'], deku: ['curly'], jotaro: ['short'], starplat: ['long'], quanvu: ['topknot'], prince: ['flame', 'flame2'], waterblade: ['wolf'], thunder: ['bob'], muzan: ['curly'], muzandemon: ['long'], david: ['short'], davidskel: ['short'], yuta: ['short'], flamepillar: ['long'], soundpillar: ['long'], akaza: ['short'], sylas: ['wolf'], yasuo: ['pony'], yone: ['pony'], honglien: ['pony'], lucius: ['short'], zeus: ['long'], hades: ['long'], yangjian: ['short'], qinshi: ['short'], ekko: ['short'], monkeyking: ['short'], chaukungfu: ['short'], scout: ['short'], thor: ['long'], leesin: ['short'], toji: ['toji'], satoru: ['gojo'], foxninja: ['spiky'], crowcloak: ['pony'], avenger: ['wolf'] };

// dựng tóc riêng nếu người chơi vẫn dùng đúng kiểu tóc gốc của nhân vật
export function customHair(p, head) {
  const fn = HAIRDO[p.outfit];
  if (!fn || !HAIR_OF[p.outfit].includes(p.hair)) return false;
  fn(head, p.hairColor, p.hair);
  return true;
}

/* ---------------------------------------------------------------- Băng trán Làng Lá */
let plateTex = null;
function leafPlate(slashed) {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = '#b9bfcc'; g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(0, 0, 256, 22);
    g.strokeStyle = '#3a3f4c'; g.lineWidth = 7; g.strokeRect(4, 4, 248, 120);
    g.fillStyle = '#4a5060'; for (const x of [22, 234]) for (const y of [40, 90]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    g.strokeStyle = '#22252e'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); // xoáy lá
    for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 3.4, r = 6 + i * 0.55, x = 134 + Math.cos(a) * r, y = 66 + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke(); g.beginPath(); g.moveTo(100, 74); g.lineTo(76, 100); g.lineTo(122, 98); g.stroke();
    if (slashed) { g.lineWidth = 7; g.beginPath(); g.moveTo(52, 70); g.lineTo(212, 58); g.stroke(); }
  });
}
export function leafBand(hh, cloth, slashed = false) {
  const band = (r, h, mat, phi, len) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.004, h, 32, 1, true, phi, len), mat); m.position.y = 0.135; hh.add(m); return m; };
  const c = M(new THREE.CylinderGeometry(0.306, 0.312, 0.085, 32, 1, true), cloth, { side: THREE.DoubleSide, outline: false }); c.position.y = 0.135; hh.add(c);
  if (!slashed) plateTex = plateTex || leafPlate(false);
  band(0.316, 0.098, new THREE.MeshBasicMaterial({ map: slashed ? leafPlate(true) : plateTex }), -0.42, 0.84);
}

/* ---------------------------------------------------------------- Nét mặt riêng (vẽ chồng lên mặt chung, khung 256x256) */
const path = (g, pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
const line = (g, c, w, ...pts) => { g.strokeStyle = c; g.lineWidth = w; path(g, pts); g.stroke(); };
const blob = (g, c, ...pts) => { g.fillStyle = c; path(g, pts); g.closePath(); g.fill(); };
const mirror = (fn) => { for (const s of [-1, 1]) fn((d) => 128 + s * d, s); };
// đường nối cyberware của David: rãnh tối mảnh, viền sáng xanh lục rất nhẹ, nhiều nhánh ở thái dương trái (bên phải ảnh), vài vết ở má phải và cằm
function cyberSeams(g) {
  const seams = [
    [[230, 26], [218, 70, 228, 112], [216, 158]], [[225, 96], [212, 100, 202, 110]], [[219, 140], [204, 146, 198, 166]], [[222, 58], [236, 66]], // thái dương + gò má trái
    [[26, 52], [34, 78, 28, 104]], [[64, 158], [54, 178, 64, 198]], [[59, 180], [46, 186]], // thái dương + má phải
    [[122, 236], [116, 252]], [[136, 234], [144, 254]], [[116, 246], [106, 250]], // cằm
  ];
  for (const s of seams) line(g, '#2a3634', 2.4, ...s);
  for (const s of seams) line(g, 'rgba(110,255,210,0.45)', 0.9, ...s.map((q) => q.map((v, i) => v + (i % 2 ? 0 : 1.4))));
}

export const FACE_PAINT = {
  // Akali: khăn bịt mặt xanh lá che từ sống mũi xuống cằm, nếp vải
  honglien(g) {
    blob(g, '#3f6b3a', [0, 160], [64, 150, 128, 156], [192, 150, 256, 160], [256, 256], [0, 256]);
    blob(g, '#4f7f48', [128, 156], [150, 160, 170, 176], [140, 200, 128, 204], [116, 200, 86, 176], [106, 160, 128, 156]);
    line(g, 'rgba(18,40,18,0.75)', 3.5, [4, 162], [64, 152, 128, 158], [192, 152, 252, 162]);
    for (const [a, b] of [[[70, 190], [100, 214, 128, 222]], [[186, 190], [156, 214, 128, 222]], [[90, 236], [128, 244, 166, 236]]]) line(g, 'rgba(18,40,18,0.45)', 2.5, a, b);
  },
  // Tengen: hoa văn đỏ quanh mắt trái (cánh hoa + chấm), lông mày mảnh
  soundpillar(g) {
    const R = '#c8202e', x = 179, y = 130;
    for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.55; g.fillStyle = R; g.beginPath(); g.ellipse(x + Math.cos(a) * 36, y + Math.sin(a) * 30, 7 - (i % 2) * 2, 5, a, 0, 7); g.fill(); }
    blob(g, R, [x - 18, 76], [x - 4, 66], [x + 10, 70], [x + 4, 84], [x - 10, 86]);
    for (const [dx, dy, r] of [[18, 60, 5], [28, 74, 4], [-28, 70, 3.5], [36, 96, 3]]) { g.beginPath(); g.arc(x + dx, y - 130 + dy + 30, r, 0, 7); g.fill(); }
    mirror((X) => line(g, 'rgba(60,40,40,0.8)', 3, [X(26), 106], [X(50), 98, X(80), 104]));
  },
  // Rengoku: lông mày đen rất rậm, đuôi chẻ đôi vểnh lên
  flamepillar(g) {
    mirror((X) => {
      blob(g, '#17100c', [X(14), 112], [X(40), 82, X(100), 62], [X(86), 82], [X(108), 80], [X(62), 96, X(26), 124]);
      line(g, '#e8501a', 3, [X(92), 68], [X(102), 64]);
    });
  },
  // Saitama mặt chán đời: mắt tròn trắng viền mảnh, đồng tử chấm nhỏ, mày mảnh nhạt, miệng một nét
  saitama(g) {
    mirror((X) => {
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X(47), 136, 17, 13, 0, 0, 7); g.fill();
      g.strokeStyle = '#2a1a16'; g.lineWidth = 2.4; g.stroke();
      line(g, '#1e1210', 3.8, [X(30), 132], [X(47), 119, X(64), 131]); // mí trên đậm
      g.fillStyle = '#141010'; g.beginPath(); g.arc(X(46), 137, 3.2, 0, 7); g.fill();
      line(g, 'rgba(120,70,55,0.75)', 2.6, [X(28), 104], [X(48), 98, X(68), 103]);
    });
    line(g, '#7a3a38', 3, [117, 209], [128, 210, 139, 209]);
  },
  // Saitama nghiêm túc: mày đậm chau xuống, mắt sắc có tròng, nếp nhăn giữa trán, nghiến răng
  saitama_s(g) {
    mirror((X) => {
      blob(g, '#1a1210', [X(14), 120], [X(40), 104, X(72), 94], [X(74), 102], [X(42), 114, X(16), 130]);
      path(g, [[X(18), 138], [X(40), 124, X(70), 130], [X(48), 147, X(18), 138]]); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
      g.save(); g.clip();
      g.fillStyle = '#3a2618'; g.beginPath(); g.arc(X(42), 136, 9, 0, 7); g.fill();
      g.fillStyle = '#0a0606'; g.beginPath(); g.arc(X(42), 136, 4.5, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(39), 133, 2, 0, 7); g.fill();
      g.restore();
      line(g, '#140c0a', 5, [X(16), 137], [X(40), 122, X(73), 129]); // mí trên dày
      line(g, 'rgba(90,50,40,0.7)', 2, [X(22), 141], [X(46), 148, X(66), 134]);
      line(g, 'rgba(150,90,70,0.55)', 2.2, [X(62), 160], [X(68), 170, X(66), 182]); // nếp má
    });
    for (const s of [-1, 1]) line(g, 'rgba(120,60,45,0.6)', 2.2, [128 + s * 6, 106], [128 + s * 7.5, 115, 128 + s * 5, 124]);
    path(g, [[108, 203], [128, 200, 148, 203], [147, 214], [128, 217, 109, 214]]); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
    g.strokeStyle = '#4a1a1a'; g.lineWidth = 2.6; g.stroke();
    line(g, 'rgba(74,26,26,0.8)', 1.6, [109, 208.5], [128, 210, 147, 208.5]);
    for (const x of [116, 122, 128, 134, 140]) line(g, 'rgba(74,26,26,0.55)', 1.3, [x, 202], [x, 215]);
    for (const s of [-1, 1]) line(g, '#4a1a1a', 2.4, [128 + s * 20, 208], [128 + s * 25, 213]);
  },
  // Đội trưởng Mỹ: mặt nạ xanh của mũ trùm phủ quanh mắt (chừa hai lỗ mắt) xuống tới sống mũi
  captain(g) {
    g.beginPath(); g.moveTo(0, 60); g.lineTo(256, 60); g.lineTo(256, 160); g.quadraticCurveTo(200, 166, 168, 158); g.quadraticCurveTo(150, 152, 128, 176); g.quadraticCurveTo(106, 152, 88, 158); g.quadraticCurveTo(56, 166, 0, 160); g.closePath();
    mirror((X) => { g.moveTo(X(51) + 31, 135); g.ellipse(X(51), 135, 31, 21, 0, 0, Math.PI * 2); });
    g.fillStyle = '#26345c'; g.fill('evenodd');
    mirror((X) => { g.strokeStyle = '#0e1428'; g.lineWidth = 3; g.beginPath(); g.ellipse(X(51), 135, 31, 21, 0, 0, 7); g.stroke(); });
  },

  // Sung Jin-Woo: mắt trái loé ánh xanh, vệt lửa xanh toé ngược ra đuôi mắt
  jinwoo(g) {
    const X = (d) => 128 + d, cx = X(51), cy = 135;
    g.save(); g.globalCompositeOperation = 'lighter';
    const rg = g.createRadialGradient(cx, cy, 2, cx, cy, 46); rg.addColorStop(0, 'rgba(190,235,255,0.95)'); rg.addColorStop(0.35, 'rgba(70,160,255,0.6)'); rg.addColorStop(1, 'rgba(40,90,255,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(cx, cy, 46, 30, 0, 0, 7); g.fill();
    for (const [dy, len, w] of [[-14, 70, 9], [-2, 82, 7], [10, 60, 6]]) {
      g.fillStyle = 'rgba(90,180,255,0.75)'; g.beginPath(); g.moveTo(cx + 18, cy + dy * 0.4 - w); g.quadraticCurveTo(cx + len * 0.6, cy + dy - 8, cx + len, cy + dy - 18); g.quadraticCurveTo(cx + len * 0.55, cy + dy + 2, cx + 18, cy + dy * 0.4 + w); g.closePath(); g.fill();
    }
    g.restore();
  },
  // Hulk: miệng mím chặt trễ khoé, nếp nhăn giận dữ
  hulk(g) {
    line(g, '#1c2812', 4.4, [100, 214], [128, 200, 156, 214]); // miệng mím chặt, khoé trễ xuống (giận dữ)
    line(g, 'rgba(28,48,18,0.5)', 3, [112, 226], [128, 230, 144, 226]); // bóng môi dưới
    mirror((X) => { line(g, 'rgba(20,50,15,0.7)', 3, [X(10), 112], [X(22), 120, X(14), 134]); line(g, 'rgba(20,50,15,0.6)', 2.5, [X(42), 180], [X(56), 196, X(54), 214]); });
  },
  // Sukuna: mắt thứ hai sắc lẹm ngay dưới mắt chính, vạch xăm đen dày trên gò má, ấn trên trán, cười nhếch lộ răng
  sukuna(g) {
    mirror((X) => {
      path(g, [[X(30), 161], [X(52), 149, X(78), 152], [X(56), 168, X(30), 161]]); g.closePath(); g.fillStyle = '#fbf3f0'; g.fill();
      g.save(); g.clip(); g.fillStyle = '#a8101e'; g.beginPath(); g.arc(X(53), 158, 6, 0, 7); g.fill(); g.fillStyle = '#0e0608'; g.beginPath(); g.arc(X(53), 158, 2.6, 0, 7); g.fill(); g.restore();
      line(g, '#1a0a0c', 3.4, [X(28), 162], [X(52), 147, X(80), 150]); // mí trên
      line(g, 'rgba(26,10,12,0.7)', 1.8, [X(34), 164], [X(56), 168, X(74), 156]);
      blob(g, '#1a0a0c', [X(28), 180], [X(56), 170, X(92), 167], [X(90), 178], [X(58), 182, X(30), 190]); // vạch xăm gò má
    });
    blob(g, '#1a0a0c', [120, 84], [128, 80, 136, 84], [133, 94], [128, 90, 123, 94]); // ấn giữa trán
    line(g, '#1a0a0c', 3, [112, 92], [104, 98]); line(g, '#1a0a0c', 3, [144, 92], [152, 98]);
    // miệng cười nhếch rộng, khoé vểnh lên, lộ hàm răng
    blob(g, '#4a1018', [98, 196], [128, 212, 160, 192], [142, 226, 126, 224], [110, 222, 98, 196]);
    blob(g, '#ffffff', [101, 198], [128, 211, 157, 195], [130, 220, 101, 198]);
    for (const x of [114, 124, 134, 144]) line(g, 'rgba(90,40,40,0.5)', 1.2, [x, 204], [x, 212]);
    line(g, '#4a1018', 2.8, [96, 194], [128, 212, 162, 190]);
    line(g, 'rgba(140,70,60,0.5)', 2, [96, 190], [93, 196, 97, 201]); line(g, 'rgba(140,70,60,0.5)', 2, [163, 186], [167, 192, 163, 198]);
  },
  // Deku: tàn nhang trên hai gò má
  deku(g) {
    mirror((X) => { g.fillStyle = 'rgba(150,82,60,0.75)'; for (const [d, y] of [[56, 166], [66, 162], [76, 167], [62, 174], [72, 175]]) { g.beginPath(); g.arc(X(d), y, 2.3, 0, 7); g.fill(); } });
  },
  // Star Platinum: miệng há rộng gào "ORA!" – hàm răng trên dưới, lưỡi; nếp nhăn mũi giận dữ
  starplat(g) {
    path(g, [[100, 198], [128, 192, 156, 198], [152, 230, 128, 236], [104, 230, 100, 198]]); g.closePath(); g.fillStyle = '#2a0a18'; g.fill();
    g.strokeStyle = '#1a0610'; g.lineWidth = 3; g.stroke();
    blob(g, '#f4f0f8', [103, 199], [128, 194, 153, 199], [150, 207], [128, 203, 106, 207]);
    blob(g, '#f4f0f8', [108, 226], [128, 230, 148, 226], [146, 221], [128, 225, 110, 221]);
    blob(g, '#c85a7a', [114, 224], [128, 214, 142, 224], [128, 228, 114, 224]);
    mirror((X) => { line(g, 'rgba(60,30,90,0.7)', 2.4, [X(10), 150], [X(16), 160, X(12), 172]); line(g, 'rgba(60,30,90,0.6)', 2.2, [X(40), 186], [X(52), 200, X(50), 214]); });
  },
  // Gojo: Lục Nhãn phát sáng – một bên xanh, một bên hồng như trong ảnh
  satoru(g) {
    mirror((X, s) => {
      const x = X(51), c = s > 0 ? '#ff48c8' : '#18c8ff';
      const gl = g.createRadialGradient(x, 134, 4, x, 134, 34); gl.addColorStop(0, c + 'cc'); gl.addColorStop(1, c + '00'); g.fillStyle = gl; g.fillRect(x - 36, 98, 72, 72);
      g.fillStyle = c; g.beginPath(); g.arc(x, 135, 13, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, 135, 5.5, 0, 7); g.fill();
      g.fillStyle = '#0a1a3a'; g.beginPath(); g.arc(x, 135, 2.6, 0, 7); g.fill();
      line(g, '#2a2c44', 5, [X(22), 132], [X(46), 112, X(84), 122]);
      line(g, '#2a2c44', 2.5, [X(32), 150], [X(54), 156, X(76), 144]);
    });
  },
  // Tanjiro: vết sẹo hình ngọn lửa đỏ sẫm trên trán, phía bên trái khi nhìn vào mặt (theo ảnh)
  waterblade(g) {
    const fx = (pts) => pts.map(([x, y]) => [256 - x, y]);
    blob(g, '#9a2230', ...fx([[150, 30], [172, 42], [186, 24], [190, 50], [210, 52], [194, 68], [208, 88], [186, 84], [180, 100], [168, 82], [148, 90], [156, 70], [138, 62], [156, 52]]));
    blob(g, '#c8404a', ...fx([[160, 50], [176, 58], [184, 46], [186, 64], [196, 70], [182, 76], [176, 88], [168, 74], [156, 74], [162, 64]]));
    line(g, 'rgba(255,170,160,0.55)', 2, ...fx([[162, 56], [180, 66], [188, 78]]));
  },
  // Muzan: đồng tử dọc như mắt mèo trong tròng đỏ
  muzan(g) { mirror((X) => { g.fillStyle = '#c8102a'; g.beginPath(); g.arc(X(51), 135, 7.5, 0, 7); g.fill(); g.fillStyle = '#12060a'; g.beginPath(); g.ellipse(X(51), 135, 2.2, 10, 0, 0, 7); g.fill(); }); },
  // Muzan dạng quỷ: đồng tử dọc, gân đỏ hằn trên trán, quanh mắt và hai má
  muzandemon(g) {
    mirror((X) => {
      g.fillStyle = '#e8102a'; g.beginPath(); g.arc(X(51), 135, 7.5, 0, 7); g.fill(); g.fillStyle = '#12060a'; g.beginPath(); g.ellipse(X(51), 135, 2.2, 10, 0, 0, 7); g.fill();
      line(g, '#b8101e', 4, [X(30), 30], [X(42), 62, X(30), 92]); line(g, '#b8101e', 3, [X(40), 58], [X(58), 66, X(66), 84]);
      line(g, '#b8101e', 4, [X(84), 150], [X(96), 172, X(88), 200]); line(g, '#b8101e', 3, [X(92), 176], [X(76), 184, X(70), 200]);
      line(g, '#b8101e', 3, [X(84), 118], [X(98), 112, X(106), 96]);
    });
    line(g, '#b8101e', 3.5, [128, 40], [124, 64, 128, 84]);
  },
  // David Martinez (theo ảnh mẫu): sống mũi rõ, cánh mũi, bóng môi dưới, nếp má; đường nối cyberware chạy dọc thái dương, má và cằm
  david(g) {
    line(g, 'rgba(120,62,50,0.5)', 2.6, [133, 146], [138, 166, 134, 178]); // bóng sống mũi một bên
    line(g, 'rgba(110,55,45,0.6)', 2.2, [114, 178], [112, 184, 119, 186]); line(g, 'rgba(110,55,45,0.6)', 2.2, [142, 178], [144, 184, 137, 186]); // cánh mũi
    line(g, 'rgba(130,70,60,0.45)', 2.6, [117, 221], [128, 225, 139, 221]); // bóng môi dưới
    mirror((X) => line(g, 'rgba(140,80,70,0.3)', 2, [X(58), 168], [X(66), 190, X(60), 210])); // nếp má gầy
    cyberSeams(g);
  },
  davidskel(g) { cyberSeams(g); },
  // Zenitsu: bóng tối ngang mắt, lông mày chữ bát ngắn
  thunder(g) { mirror((X) => { blob(g, '#c8781a', [X(18), 100], [X(34), 88], [X(46), 104]); line(g, 'rgba(150,60,30,0.35)', 3, [X(24), 162], [X(70), 158]); }); },
  // Akaza: các dải xanh đậm trên mặt, mi mắt hồng
  akaza(g) {
    const INK = '#22346e';
    mirror((X) => {
      line(g, INK, 9, [X(10), 6], [X(20), 50, X(30), 96]);
      line(g, INK, 8, [X(30), 4], [X(56), 44, X(72), 92]);
      line(g, INK, 8, [X(52), 4], [X(100), 40, X(112), 110]);
      line(g, INK, 8, [X(22), 164], [X(66), 190, X(104), 158]);
      line(g, INK, 8, [X(28), 186], [X(66), 216, X(108), 186]);
      line(g, INK, 6, [X(96), 130], [X(108), 134, X(126), 128]);
      line(g, '#e0608c', 4, [X(24), 126], [X(52), 112, X(86), 114]);
    });
    line(g, INK, 6, [128, 100], [128, 160]);
    blob(g, INK, [118, 234], [138, 234], [128, 248]);
  },
  // Sylas: râu quai nón lún phún, ria và chòm cằm, nếp cau mày
  sylas(g) {
    blob(g, 'rgba(46,30,22,0.4)', [30, 150], [48, 205, 90, 190], [128, 182, 166, 190], [208, 205, 226, 150], [224, 256, 128, 256], [32, 256, 30, 150]);
    blob(g, 'rgba(36,22,16,0.8)', [96, 204], [128, 188, 160, 204], [150, 197, 128, 199], [106, 197, 96, 204]);
    blob(g, 'rgba(36,22,16,0.85)', [112, 226], [128, 222, 144, 226], [138, 250, 128, 250], [118, 250, 112, 226]);
    line(g, 'rgba(110,60,45,0.7)', 3, [120, 104], [123, 122]); line(g, 'rgba(110,60,45,0.7)', 3, [136, 104], [133, 122]);
    line(g, '#9a5a50', 3, [168, 90], [188, 150]);
  },
  // Yasuo: râu lún phún, ria mép mỏng, vết sẹo bên má
  yasuo(g) {
    blob(g, 'rgba(30,22,18,0.34)', [34, 160], [52, 208, 92, 196], [128, 188, 164, 196], [204, 208, 222, 160], [220, 250, 128, 254], [36, 250, 34, 160]);
    blob(g, 'rgba(26,18,14,0.75)', [98, 202], [128, 192, 158, 202], [150, 198, 128, 197], [106, 198, 98, 202]);
    blob(g, 'rgba(26,18,14,0.8)', [114, 230], [128, 226, 142, 230], [136, 248, 128, 248], [120, 248, 114, 230]);
    line(g, '#9a5a50', 3, [150, 92], [172, 150]);
  },
  // Ekko: vệt sơn trắng từ trán chạy qua mắt phải xuống gò má, chừa lỗ quanh mắt
  ekko(g) {
    const x = 84;
    g.fillStyle = 'rgba(244,240,232,0.94)'; g.beginPath();
    g.moveTo(x + 8, 36); g.quadraticCurveTo(x + 32, 80, x + 36, 118); g.quadraticCurveTo(x + 42, 162, x + 22, 198); g.quadraticCurveTo(x - 6, 180, x - 18, 150); g.quadraticCurveTo(x - 32, 108, x - 8, 66); g.closePath();
    g.moveTo(x + 25, 135); g.ellipse(x, 135, 25, 16, 0, 0, Math.PI * 2);
    g.fill('evenodd');
  },
  // Tôn Ngộ Không: tóc mai + râu quai nón lông khỉ vàng nâu ôm quanh mặt, lông mày lông xù
  monkeyking(g) {
    g.fillStyle = 'rgba(196,146,66,0.95)'; g.beginPath();
    g.moveTo(26, 96); g.quadraticCurveTo(30, 206, 92, 240); g.quadraticCurveTo(128, 258, 164, 240); g.quadraticCurveTo(226, 206, 230, 96);
    g.lineTo(208, 104); g.quadraticCurveTo(204, 168, 164, 206); g.quadraticCurveTo(150, 232, 128, 234); g.quadraticCurveTo(106, 232, 92, 206); g.quadraticCurveTo(52, 168, 48, 104); g.closePath(); g.fill();
    for (let i = 0; i < 36; i++) { // sợi lông ở mép trong
      const u = i / 35, a = Math.PI * (0.05 + u * 0.9), x = 128 - Math.cos(a) * 82, y = 112 + Math.sin(a) * 112;
      line(g, i % 2 ? '#a8742a' : '#e0b860', 3, [x, y], [x + (128 - x) * 0.1, y - 8]);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 128 + s * (26 + i * 9); line(g, '#b8842e', 4, [x, 112 - Math.sin(i / 5 * 3) * 5], [x + s * 5, 99 - Math.sin(i / 5 * 3) * 7]); }
  },
  // Yone: râu lún phún nhẹ, vết sẹo đỏ nhạt chéo qua mắt trái
  yone(g) {
    blob(g, 'rgba(30,22,18,0.22)', [40, 170], [60, 210, 96, 200], [128, 194, 160, 200], [196, 210, 216, 170], [214, 248, 128, 252], [42, 248, 40, 170]);
    blob(g, 'rgba(26,18,14,0.6)', [102, 202], [128, 194, 154, 202], [148, 199, 128, 198], [108, 199, 102, 202]);
    line(g, '#a8504a', 3, [86, 84], [104, 150]);
  },
  // Toji: cười nhe răng
  toji(g) {
    blob(g, '#4a1a1c', [100, 200], [128, 212, 158, 194], [150, 222, 126, 224], [108, 220, 100, 200]);
    blob(g, '#ffffff', [103, 202], [128, 213, 155, 197], [144, 213, 126, 215], [112, 213, 103, 202]);
    line(g, '#8a8480', 1.2, [106, 208], [128, 214, 150, 205]);
    line(g, '#b87a6a', 3.2, [140, 188], [146, 206, 143, 228]);
  },
  // Itachi: hai rãnh dài chạy từ khoé mắt xuống má
  crowcloak(g) { mirror((X) => line(g, 'rgba(100,60,62,0.85)', 3.2, [X(22), 146], [X(34), 172, X(56), 192])); },
  // Naruto: ba vạch râu cáo mỗi bên
  foxninja(g) { mirror((X) => { for (const [y, d] of [[158, -8], [175, 0], [192, 8]]) line(g, '#7a4a32', 3, [X(52), y], [X(104), y + d]); }); },
};
