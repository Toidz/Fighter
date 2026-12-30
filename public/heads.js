// Tóc, nét mặt và băng trán của các nhân vật cosplay, dựng theo ảnh nguyên tác.
// Toạ độ tóc: [az, th, r] – az: góc quanh đầu (0 = trước mặt, dương = bên trái nhân vật), th: góc từ đỉnh đầu xuống, r: khoảng cách tới tâm đầu.
import * as THREE from 'three';
import { M, put, canvasTex, toon, outlined } from './gfx.js';

const R = 0.292;
const P = ([az, th, r = R]) => new THREE.Vector3(r * Math.sin(th) * Math.sin(az), r * Math.cos(th), r * Math.sin(th) * Math.cos(az));

// một lọn tóc: uốn theo đường cong a → b → c, gốc rộng w, thuôn nhọn ở đuôi. u0..u1: chỉ dựng một đoạn (để tô ngọn khác màu)
export function lock(head, color, a, b, c, w, { th = 0.42, u0 = 0, u1 = 1, grow = 1, ot = 1.07 } = {}) {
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
function gokuStyle(head, c, hi, up = 0) {
  skull(head, c, 1.0, 1.95, 0.296);
  const sp = (az, th, taz, tth, tr, w, bow = 0.04) => { // gai dẹt: gốc trên da đầu → ngọn ở bán kính tr
    const a = [az, th, 0.27], m = [(az + taz) / 2, (th + tth) / 2 - bow - up * 0.12, (0.27 + tr) / 2 + 0.05], b = [taz, Math.max(0.15, tth - up * 0.38), tr];
    lock(head, c, a, m, b, w, { th: 0.42, ot: 1.05 });
    if (hi) lock(head, hi, [a[0], a[1] + 0.04, a[2]], [m[0], m[1] + 0.03, m[2]], [b[0], b[1] + 0.06, b[2] - 0.04], w * 0.26, { th: 0.95, u0: 0.18, u1: 0.72, ot: 1 }); // mảng xám
  };
  sp(-0.15, 0.3, -1.45, 0.32, 0.9, 0.34, 0.1);          // chỏm lớn vút lên lệch phải nhân vật
  sp(0.35, 0.32, 0.95, 0.42, 0.66, 0.26, 0.06);          // gai đỉnh bên trái nhân vật
  sp(-0.9, 0.55, -1.6, 0.86, 0.8, 0.27);                 // bên phải nhân vật: 3 gai dài gần nằm ngang
  sp(-1.25, 0.85, -1.62, 1.25, 0.78, 0.25);
  sp(-1.5, 1.15, -1.75, 1.6, 0.6, 0.2);
  sp(1.0, 0.6, 1.58, 1.0, 0.76, 0.27);                   // bên trái nhân vật: 3 gai xoè ngang, chĩa hơi xuống
  sp(1.3, 0.9, 1.65, 1.38, 0.74, 0.24);
  sp(1.55, 1.2, 1.8, 1.72, 0.56, 0.2);
  for (const [az, th, tr] of [[Math.PI, 0.5, 0.62], [Math.PI - 0.8, 0.7, 0.6], [Math.PI + 0.8, 0.7, 0.6], [Math.PI - 0.5, 1.2, 0.5], [Math.PI + 0.5, 1.2, 0.5]]) sp(az, th, az, th + 0.15, tr, 0.24); // sau gáy
  // mái: lọn giữa dài nhọn rủ tới giữa hai lông mày, lọn lớn bên phải nhân vật phủ thái dương, các lọn nhỏ bên trái
  const bang = (a, b, e, w) => lock(head, c, a, b, e, w, { th: 0.5, ot: 1.05 });
  bang([0.08, 0.35, 0.3], [0.02, 0.9, 0.345], [-0.03, 1.33, 0.305], 0.15);
  bang([-0.3, 0.4, 0.3], [-0.5, 0.95, 0.35], [-0.62, 1.42, 0.31], 0.2);
  bang([-0.7, 0.55, 0.3], [-0.95, 1.05, 0.34], [-1.05, 1.5, 0.31], 0.17);
  bang([0.35, 0.42, 0.3], [0.42, 0.92, 0.345], [0.5, 1.25, 0.31], 0.15);
  bang([0.7, 0.55, 0.3], [0.85, 1.0, 0.34], [0.98, 1.38, 0.31], 0.15);
  bang([-0.12, 0.4, 0.3], [-0.2, 0.85, 0.34], [-0.3, 1.18, 0.31], 0.11);
}
/* ---------------------------------------------------------------- Goku (theo ảnh mẫu) */
// mũi tóc dẹt bản rộng: thân cong A → B → C (toạ độ x, y, z quanh tâm đầu), gốc rộng w, phình nhẹ rồi vuốt nhọn; mặt phẳng tóc quay về hướng fwd
// (mặc định quay ra trước để nhìn chính diện thấy bản rộng), hi: dải sáng chạy dọc mép trên của mũi tóc
function gspike(head, c, A, B, C, w, { thick = 0.36, hi = null, fwd = null, ot = 1.04 } = {}) {
  const a = new THREE.Vector3(...A), e = new THREE.Vector3(...C), curve = new THREE.QuadraticBezierCurve3(a, new THREE.Vector3(...B), e), N = 14;
  const dir = e.clone().sub(a).normalize();
  const f0 = fwd ? new THREE.Vector3(...fwd).normalize() : Math.abs(dir.z) > 0.72 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const frames = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, q = curve.getPoint(u), tan = curve.getTangent(u);
    let nor = f0.clone().addScaledVector(tan, -f0.dot(tan)); if (nor.lengthSq() < 1e-6) nor = new THREE.Vector3(0, 1, 0); nor.normalize();
    const side = new THREE.Vector3().crossVectors(tan, nor).normalize();
    frames.push({ q, nor, side, h: (w / 2) * Math.max(0.014, (1 - Math.pow(u, 1.7)) * (0.88 + 0.26 * Math.sin(Math.PI * Math.min(1, u * 1.8)))) });
  }
  const up = frames[N >> 1].side.y < 0 ? -1 : 1; // dải sáng luôn nằm ở mép trên
  const part = (col, prof, o) => {
    const pos = [], idx = [], n = prof.length;
    frames.forEach(({ q, nor, side, h }, i) => {
      for (const [x, z] of prof) { const v = q.clone().addScaledVector(side, x * h).addScaledVector(nor, z * h * thick * 2); pos.push(v.x, v.y, v.z); }
      if (i < N) for (let j = 0; j < n; j++) { const x = i * n + j, y = i * n + (j + 1) % n; idx.push(x, x + n, y, y, x + n, y + n); }
    });
    const F = frames[1], vol = new THREE.Vector3().crossVectors(F.side, F.nor).dot(frames[2].q.clone().sub(frames[0].q));
    if (vol > 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; // mặt tam giác hướng ra ngoài
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    geo.computeBoundingBox(); const m = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-m.x, -m.y, -m.z); geo.computeVertexNormals();
    return put(head, M(geo, col, o), m.x, m.y, m.z);
  };
  part(c, [[1, 0], [0.45, 0.5], [-0.45, 0.5], [-1, 0], [-0.45, -0.5], [0.45, -0.5]], { outline: true, ot });
  if (hi) part(hi, [[1.03, 0], [0.62, 0.53], [0.3, 0.55], [0.42, 0.05]].map(([x, z]) => [x * up, z]), { cast: false });
}
// toạ độ cầu → x, y, z. az: 0 = trước mặt, dương = bên trái nhân vật (bên phải người xem); th: góc tính từ đỉnh đầu
const SPH = (az, th, r) => [r * Math.sin(th) * Math.sin(az), r * Math.cos(th), r * Math.sin(th) * Math.cos(az)];
// tông màu tóc Goku: thân, mảng tối (lớp tóc phía sau) và dải sáng
function gokuTones(c) {
  const col = new THREE.Color(c), hsl = col.getHSL({}), dark = hsl.l < 0.18;
  return {
    c, back: '#' + col.clone().multiplyScalar(dark ? 0.85 : 0.8).getHexString(),
    hi: dark ? '#2e3654' : '#' + col.clone().lerp(new THREE.Color('#ffffff'), 0.5).getHexString(), // tóc đen: ánh xanh navy như ảnh
  };
}
// gai toả quanh đầu: hướng mọc theo góc đồng hồ nhìn chính diện (ck: 0 = thẳng lên, 90 = ngang sang trái nhân vật, -90 = ngang sang phải nhân vật),
// back: ngả ra sau (rad), r: bán kính ngọn, w: bản rộng gốc, curl: ngọn cong vểnh lên (+) hay rủ xuống (-)
function fanSpike(head, t, ck, back, r, w, curl = 0.08, o = {}) {
  const th = Math.abs(ck) * Math.PI / 180, az = (ck < 0 ? -1 : 1) * (Math.PI / 2 + back) * (th < 0.05 ? 0 : 1);
  const thR = Math.max(0.12, th * 0.62), rootAz = th < 0.3 ? az * 0.5 : az;
  const A = SPH(rootAz, thR, 0.25), C = SPH(az, th, r);
  const Md = SPH((rootAz + az) / 2, (thR + th) / 2, (0.25 + r) / 2 + 0.03); Md[1] -= curl * (r - 0.2); // giữa thân võng xuống → ngọn vểnh lên
  gspike(head, o.col || t.c, A, Md, C, w, { hi: o.hi === false ? null : t.hi, ...o });
}
// gai phía sau đầu: nhìn từ sau toả hình sao quanh gáy. ck: góc đồng hồ (0 = lên, dương = sang trái nhân vật), r: bán kính ngọn
function backSpike(head, t, ck, r, w, col, curl = 0.05, spread = 0.55) {
  const a = ck * Math.PI / 180, sx = Math.sin(a), cy = Math.cos(a);
  const root = new THREE.Vector3(sx * spread, cy * spread + 0.12, -0.8).normalize().multiplyScalar(0.25).toArray();
  const tip = [sx * r * 0.84, cy * r * 0.84 + 0.04, -r * 0.5];
  const mid = [(root[0] + tip[0]) / 2 + sx * 0.03, (root[1] + tip[1]) / 2 + cy * 0.03 - curl * r, (root[2] + tip[2]) / 2 - 0.05];
  gspike(head, col || t.back, root, mid, tip, w, { hi: t.hi, fwd: [0, 0, -1] });
}
// mái trước trán: lọn dẹt ôm theo trán, từ chân tóc (az0, th0) rủ xuống ngọn (az1, th1)
function gokuBang(head, t, az0, th0, az1, th1, w, bow = 0.03, o = {}) {
  const A = SPH(az0, th0, 0.29), C = SPH(az1, th1, 0.305), Md = SPH((az0 + az1) / 2, (th0 + th1) / 2, 0.335 + bow);
  gspike(head, t.c, A, Md, C, w, { thick: 0.3, fwd: SPH((az0 + az1) / 2, (th0 + th1) / 2, 1), hi: o.hi === false ? null : t.hi, ot: 1.05 });
}
// Goku thường (ảnh 1): tóc đen ánh navy, gai bản rộng toả hình quạt, chỏm bên phải nhân vật dài và vút cao nhất, ngọn vểnh lên;
// mái: lọn giữa rủ tới giữa hai lông mày, lọn lớn bên phải nhân vật phủ thái dương. thin: Super Saiyan God – gai mảnh hơn
export function gokuBase(head, c, thin = 0) {
  const t = gokuTones(c), k = thin ? 0.86 : 1;
  skull(head, c, 1.02, 1.95, 0.297);
  // lớp sau (tối hơn): nhìn từ sau là các gai toả hình sao quanh gáy, nhìn chính diện thấp thoáng giữa các gai trước tạo chiều sâu
  for (const [ck, r, w] of [[0, 0.74, 0.34], [-32, 0.72, 0.33], [32, 0.72, 0.33], [-64, 0.7, 0.32], [64, 0.7, 0.32], [-96, 0.64, 0.3], [96, 0.64, 0.3], [-126, 0.54, 0.27], [126, 0.54, 0.27], [-154, 0.44, 0.24], [154, 0.44, 0.24], [180, 0.4, 0.24]])
    backSpike(head, t, ck, r * k, w * k);
  for (const ck of [40, 160, 280]) backSpike(head, t, ck, 0.42 * k, 0.26 * k, t.c, 0.02, 0.2); // lớp gai ngắn che kín giữa gáy
  both((s) => { // hai bên đầu: gai bản quay ngang chĩa ra sau, nhìn nghiêng không bị thưa
    gspike(head, t.back, SPH(s * 1.95, 0.55, 0.25), SPH(s * 2.05, 0.6, 0.48), SPH(s * 2.15, 0.78, 0.7 * k), 0.3 * k, { hi: t.hi, fwd: [s, 0.25, 0] });
    gspike(head, t.c, SPH(s * 2.0, 0.95, 0.25), SPH(s * 2.1, 1.05, 0.44), SPH(s * 2.25, 1.28, 0.6 * k), 0.28 * k, { hi: t.hi, fwd: [s, 0.2, 0] });
  });
  // quạt gai chính, nhìn chính diện: gai trên cao nhất (gấp ~3 lần bán kính đầu), hai bên ngắn dần, ngọn vểnh lên; phải nhân vật (ck âm) dày hơn
  for (const [ck, back, r, w, curl] of [[-124, 0.35, 0.48, 0.17, 0.02], [-100, 0.28, 0.66, 0.25, 0.08], [-76, 0.22, 0.76, 0.28, 0.12], [-52, 0.18, 0.86, 0.3, 0.14], [-28, 0.12, 0.92, 0.33, 0.14],
    [4, 0.1, 0.93, 0.33, 0.05], [30, 0.16, 0.84, 0.3, 0.1], [56, 0.2, 0.78, 0.28, 0.12], [80, 0.25, 0.7, 0.26, 0.1], [104, 0.3, 0.56, 0.21, 0.05], [126, 0.38, 0.42, 0.15, 0.02]])
    fanSpike(head, t, ck, back, r * k, w * k, curl);
  // mái: lọn giữa nhọn dài rủ xuống giữa hai lông mày, lọn lớn bên phải nhân vật, các lọn bên trái nhỏ dần
  gokuBang(head, t, 0.06, 0.42, -0.02, 1.36, 0.17);
  gokuBang(head, t, -0.24, 0.42, -0.42, 1.42, 0.22, 0.04);
  gokuBang(head, t, -0.62, 0.5, -0.92, 1.5, 0.22, 0.04);
  gokuBang(head, t, 0.3, 0.42, 0.42, 1.24, 0.17);
  gokuBang(head, t, 0.62, 0.52, 0.84, 1.36, 0.17);
  gokuBang(head, t, 0.95, 0.65, 1.12, 1.45, 0.15);
  both((s) => gspike(head, c, SPH(s * 1.3, 1.25, 0.29), SPH(s * 1.36, 1.5, 0.31), SPH(s * 1.32, 1.78, 0.3), 0.1, { thick: 0.3, fwd: [s, 0, 0.4] })); // tóc mai trước tai
}
// Super Saiyan / Super Saiyan Blue (ảnh 2, 5): toàn bộ gai dựng ngược lên trời thành khối lửa cao gấp đôi đầu, gai hai bên tai chĩa chéo lên;
// mái: lọn lớn rủ chéo giữa trán và 2-3 lọn nhỏ
export function gokuSSJ(head, c) {
  const t = gokuTones(c);
  skull(head, c, 1.02, 1.95, 0.297);
  // lớp sau: gai dựng chéo lên phía sau
  for (const [az, th, r, w] of [[Math.PI, 0.35, 0.92, 0.34], [Math.PI - 0.6, 0.45, 0.88, 0.32], [Math.PI + 0.6, 0.45, 0.88, 0.32], [Math.PI - 1.2, 0.6, 0.78, 0.3], [Math.PI + 1.2, 0.6, 0.78, 0.3], [Math.PI, 0.75, 0.74, 0.32], [Math.PI - 0.5, 0.95, 0.62, 0.28], [Math.PI + 0.5, 0.95, 0.62, 0.28]])
    gspike(head, t.back, SPH(az, th + 0.55, 0.25), SPH(az, th + 0.25, 0.5), SPH(az, th, r), w, { fwd: [Math.sin(az), 0.4, Math.cos(az)] });
  // quạt gai dựng đứng nhìn chính diện
  for (const [ck, back, r, w, curl] of [[-68, 0.3, 0.74, 0.26, -0.04], [-46, 0.22, 0.92, 0.3, -0.02], [-26, 0.16, 1.02, 0.32, 0], [-8, 0.1, 1.08, 0.32, 0], [12, 0.12, 1.04, 0.32, 0],
    [32, 0.16, 0.98, 0.31, 0], [52, 0.22, 0.88, 0.29, -0.02], [72, 0.3, 0.72, 0.25, -0.04]])
    fanSpike(head, t, ck, back, r, w, curl);
  both((s) => { // gai hai bên tai chĩa chéo lên
    fanSpike(head, t, s * 92, 0.3, 0.66, 0.24, -0.12);
    fanSpike(head, t, s * 112, 0.4, 0.5, 0.18, -0.16);
  });
  for (const [az, r] of [[Math.PI * 0.7, 0.98], [-Math.PI * 0.7, 0.98]]) gspike(head, t.c, SPH(az, 0.3, 0.25), SPH(az, 0.22, 0.55), SPH(az, 0.3, r), 0.32, { hi: t.hi, fwd: [0, 1, 0] });
  // mái
  gokuBang(head, t, 0.18, 0.4, -0.08, 1.38, 0.2, 0.05);
  gokuBang(head, t, -0.3, 0.45, -0.5, 1.3, 0.18);
  gokuBang(head, t, 0.4, 0.45, 0.42, 1.2, 0.15);
  gokuBang(head, t, -0.66, 0.55, -0.9, 1.38, 0.18);
  gokuBang(head, t, 0.75, 0.6, 0.92, 1.3, 0.15);
  both((s) => gspike(head, c, SPH(s * 1.3, 1.25, 0.29), SPH(s * 1.36, 1.5, 0.31), SPH(s * 1.32, 1.78, 0.3), 0.1, { thick: 0.3, fwd: [s, 0, 0.4] }));
}
// Super Saiyan 3 (ảnh 3): bờm vàng rất dài xoè rộng phủ lưng xuống quá thắt lưng, vài gai dựng trên đỉnh, mái nhọn trước trán, không lông mày
export function gokuSS3(head, c) {
  const t = gokuTones(c);
  skull(head, c, 1.05, 2.05, 0.3);
  // bờm: các mũi tóc lớn từ đỉnh và gáy đổ ra sau rồi rủ xuống, xoè rộng dần
  for (const [x0, x1, y1, z1, w, col] of [[0, 0, -1.5, -0.62, 0.5, 'c'], [-0.12, -0.38, -1.42, -0.6, 0.46, 'b'], [0.12, 0.38, -1.42, -0.6, 0.46, 'b'], [-0.2, -0.62, -1.2, -0.5, 0.42, 'c'], [0.2, 0.62, -1.2, -0.5, 0.42, 'c'],
    [-0.24, -0.74, -0.86, -0.36, 0.36, 'b'], [0.24, 0.74, -0.86, -0.36, 0.36, 'b'], [-0.08, -0.2, -1.6, -0.66, 0.4, 'c'], [0.08, 0.2, -1.6, -0.66, 0.4, 'c']]) {
    const A = [x0, 0.18, -0.2], B = [x0 * 1.6 + x1 * 0.3, -0.12, -0.72], C = [x1, y1, z1];
    gspike(head, col === 'b' ? t.back : t.c, A, B, C, w, { hi: col === 'c' ? t.hi : null, fwd: [x1 * 0.6, 0.15, -1] });
  }
  both((s) => { // hai bên: lọn dài rủ sau vai
    gspike(head, t.c, [s * 0.24, 0.12, -0.08], [s * 0.52, -0.08, -0.22], [s * 0.66, -0.72, -0.3], 0.3, { hi: t.hi, fwd: [s, 0.2, -0.3] });
    gspike(head, t.back, [s * 0.26, -0.02, -0.05], [s * 0.44, -0.24, -0.14], [s * 0.5, -0.9, -0.2], 0.24, { fwd: [s, 0.1, -0.2] });
  });
  for (const [ck, back, r, w] of [[-40, 0.5, 0.62, 0.3], [-14, 0.4, 0.7, 0.32], [14, 0.4, 0.7, 0.32], [40, 0.5, 0.62, 0.3], [-70, 0.6, 0.55, 0.26], [70, 0.6, 0.55, 0.26]]) fanSpike(head, t, ck, back, r, w, -0.06);
  // mái nhọn phủ trán, dài hơn
  gokuBang(head, t, 0.1, 0.4, 0.0, 1.42, 0.2, 0.05);
  gokuBang(head, t, -0.28, 0.42, -0.5, 1.42, 0.2, 0.04);
  gokuBang(head, t, 0.38, 0.42, 0.5, 1.38, 0.18, 0.04);
  gokuBang(head, t, -0.68, 0.5, -0.98, 1.55, 0.2);
  gokuBang(head, t, 0.72, 0.5, 1.0, 1.55, 0.2);
  both((s) => gspike(head, c, SPH(s * 1.3, 1.2, 0.29), SPH(s * 1.38, 1.55, 0.32), SPH(s * 1.34, 1.95, 0.31), 0.13, { thick: 0.3, fwd: [s, 0, 0.4] }));
}
/* ---------------------------------------------------------------- Broly (theo ảnh mẫu) */
// dạng thường: tóc đen dài bù xù chấm bả vai – các lọn nhọn đổ ra sau rồi xuống lưng, hai bên chĩa xuống chạm vai, gai đỉnh dựng chéo ra sau, mái lởm chởm phủ trán
export function brolyBase(head, c) {
  const t = gokuTones(c);
  skull(head, c, 1.05, 2.0, 0.3);
  for (const [x0, x1, y1, z1, w, col] of [[0, 0, -0.8, -0.44, 0.42, 'c'], [-0.14, -0.38, -0.72, -0.4, 0.38, 'b'], [0.14, 0.38, -0.72, -0.4, 0.38, 'b'], [-0.22, -0.54, -0.56, -0.3, 0.33, 'c'], [0.22, 0.54, -0.56, -0.3, 0.33, 'c'],
    [-0.08, -0.2, -0.88, -0.48, 0.33, 'b'], [0.08, 0.2, -0.88, -0.48, 0.33, 'b']])
    gspike(head, col === 'b' ? t.back : t.c, [x0, 0.2, -0.18], [x0 * 1.5 + x1 * 0.3, 0.02, -0.52], [x1, y1, z1], w, { hi: col === 'c' ? t.hi : null, fwd: [x1 * 0.6, 0.15, -1] });
  for (const [ck, back, r, w] of [[-30, 0.7, 0.56, 0.27], [0, 0.62, 0.6, 0.29], [30, 0.7, 0.56, 0.27], [-62, 0.76, 0.52, 0.25], [62, 0.76, 0.52, 0.25]]) fanSpike(head, t, ck, back, r, w, -0.04);
  both((s) => {
    gspike(head, t.c, [s * 0.25, 0.1, -0.02], [s * 0.42, -0.08, -0.06], [s * 0.5, -0.42, -0.08], 0.25, { hi: t.hi, fwd: [s, 0.1, 0.2] });
    gspike(head, t.back, [s * 0.24, 0.0, -0.12], [s * 0.4, -0.2, -0.18], [s * 0.46, -0.58, -0.22], 0.23, { fwd: [s, 0.1, -0.3] });
    gspike(head, t.c, [s * 0.22, 0.17, 0.05], [s * 0.44, 0.13, 0.05], [s * 0.57, -0.1, 0.0], 0.2, { hi: t.hi, fwd: [s * 0.3, 0.2, 1] }); // lọn chĩa ngang trước tai
  });
  gokuBang(head, t, 0.05, 0.4, -0.04, 1.42, 0.18, 0.05);
  gokuBang(head, t, -0.28, 0.42, -0.5, 1.46, 0.2, 0.05);
  gokuBang(head, t, 0.32, 0.42, 0.52, 1.42, 0.19, 0.05);
  gokuBang(head, t, -0.66, 0.5, -0.98, 1.56, 0.2);
  gokuBang(head, t, 0.7, 0.5, 1.0, 1.56, 0.2);
  both((s) => gspike(head, c, SPH(s * 1.3, 1.2, 0.29), SPH(s * 1.38, 1.55, 0.32), SPH(s * 1.34, 1.95, 0.31), 0.13, { thick: 0.3, fwd: [s, 0, 0.4] }));
}
// Legendary Super Saiyan: tóc xanh lục khổng lồ dựng ngược hất ra sau thành khối lửa, gai rất to bản; trán hở với vài lọn ngắn dựng ở chân tóc, gáy có lọn rủ
export function brolyLSSJ(head, c) {
  const t = gokuTones(c);
  skull(head, c, 0.92, 1.95, 0.297);
  for (const [ck, r, w] of [[0, 0.98, 0.42], [-34, 0.95, 0.4], [34, 0.95, 0.4], [-66, 0.88, 0.37], [66, 0.88, 0.37], [-98, 0.76, 0.33], [98, 0.76, 0.33], [-130, 0.62, 0.29], [130, 0.62, 0.29], [180, 0.56, 0.3]])
    backSpike(head, t, ck, r, w, null, -0.04);
  for (const [ck, back, r, w, curl] of [[-80, 0.45, 0.86, 0.33, -0.06], [-56, 0.38, 1.02, 0.37, -0.04], [-32, 0.32, 1.14, 0.39, -0.02], [-10, 0.3, 1.2, 0.41, 0], [12, 0.3, 1.18, 0.41, 0],
    [34, 0.32, 1.12, 0.39, -0.02], [58, 0.38, 1.0, 0.37, -0.04], [82, 0.45, 0.84, 0.33, -0.06]])
    fanSpike(head, t, ck, back, r, w, curl);
  both((s) => { fanSpike(head, t, s * 104, 0.5, 0.7, 0.27, -0.12); fanSpike(head, t, s * 122, 0.6, 0.55, 0.21, -0.14); });
  for (const x of [-0.14, 0, 0.14]) gspike(head, t.back, [x, 0.0, -0.24], [x * 1.3, -0.2, -0.42], [x * 1.6, -0.56, -0.44], 0.25, { fwd: [x, 0.1, -1] });
  for (const az of [-0.52, -0.18, 0.18, 0.52]) gspike(head, t.c, SPH(az, 0.6, 0.28), SPH(az * 1.1, 0.46, 0.44), SPH(az * 1.2, 0.32, 0.62), 0.21, { hi: t.hi, fwd: SPH(az, 0.5, 1) });
  gokuBang(head, t, 0.02, 0.5, -0.05, 1.12, 0.14, 0.04);
  both((s) => gspike(head, c, SPH(s * 1.3, 1.25, 0.29), SPH(s * 1.36, 1.5, 0.31), SPH(s * 1.32, 1.78, 0.3), 0.1, { thick: 0.3, fwd: [s, 0, 0.4] }));
}
// Goku SSJ4 (theo ảnh): bờm đen dài rậm – gai lớn toả lên và sang hai bên, lọn dài đổ xuống lưng và trước vai, mái dày có lọn lớn hất chéo giữa trán
export function gokuSSJ4(head, c) {
  const t = gokuTones(c);
  skull(head, c, 1.04, 2.0, 0.3);
  for (const [x0, x1, y1, z1, w, col] of [[0, 0, -0.66, -0.42, 0.4, 'c'], [-0.14, -0.36, -0.62, -0.38, 0.37, 'b'], [0.14, 0.36, -0.62, -0.38, 0.37, 'b'], [-0.22, -0.56, -0.44, -0.28, 0.32, 'c'], [0.22, 0.56, -0.44, -0.28, 0.32, 'c']])
    gspike(head, col === 'b' ? t.back : t.c, [x0, 0.2, -0.18], [x0 * 1.5 + x1 * 0.3, 0.04, -0.52], [x1, y1, z1], w, { hi: col === 'c' ? t.hi : null, fwd: [x1 * 0.6, 0.15, -1] });
  for (const [ck, r, w] of [[180, 0.55, 0.3], [-140, 0.58, 0.3], [140, 0.58, 0.3]]) backSpike(head, t, ck, r, w, null, 0.02);
  for (const [ck, back, r, w, curl] of [[-118, 0.45, 0.6, 0.22, -0.06], [-90, 0.36, 0.74, 0.27, 0.04], [-62, 0.28, 0.76, 0.29, 0.08], [-32, 0.2, 0.84, 0.31, 0.08], [0, 0.2, 0.82, 0.3, 0.02],
    [32, 0.2, 0.8, 0.3, 0.08], [62, 0.28, 0.74, 0.28, 0.08], [90, 0.36, 0.72, 0.26, 0.04], [118, 0.45, 0.58, 0.21, -0.06]])
    fanSpike(head, t, ck, back, r, w, curl);
  both((s) => { // lọn dài rủ trước vai
    gspike(head, t.c, [s * 0.24, 0.08, 0.04], [s * 0.42, -0.14, 0.14], [s * 0.3, -0.52, 0.2], 0.17, { hi: t.hi, fwd: [s * 0.5, 0, 1] });
    gspike(head, t.back, [s * 0.26, 0.02, -0.08], [s * 0.46, -0.18, -0.06], [s * 0.5, -0.5, 0.02], 0.2, { fwd: [s, 0.1, 0.2] });
  });
  gokuBang(head, t, 0.3, 0.34, -0.34, 1.22, 0.23, 0.07); // lọn lớn hất chéo
  gokuBang(head, t, -0.34, 0.42, -0.62, 1.48, 0.2, 0.05);
  gokuBang(head, t, 0.36, 0.44, 0.6, 1.36, 0.18, 0.04);
  gokuBang(head, t, -0.72, 0.52, -1.02, 1.6, 0.19);
  gokuBang(head, t, 0.72, 0.52, 1.02, 1.6, 0.19);
  both((s) => gspike(head, c, SPH(s * 1.3, 1.2, 0.29), SPH(s * 1.38, 1.55, 0.32), SPH(s * 1.34, 1.95, 0.31), 0.13, { thick: 0.3, fwd: [s, 0, 0.4] }));
}
// lọn xoăn sóng: 2 đoạn cong nối nhau p0→p1→p2 rồi p2→p3→p4 (đoạn sau mảnh dần, cuộn ra ngoài)
function wavy(head, c, p0, p1, p2, p3, p4, w) {
  lock(head, c, p0, p1, p2, w, { th: 0.5, u1: 0.92 });
  lock(head, c, p2, p3, p4, w * 0.62, { th: 0.55 });
}
// chỏm đầu + gáy
function skull(head, color, top = 0.95, backTh = 1.85, r = R) {
  put(head, M(new THREE.SphereGeometry(r, 26, 14, 0, Math.PI * 2, 0, top), color, { outline: true, ot: 1.03 }), 0, 0, 0);
  put(head, M(new THREE.SphereGeometry(r - 0.003, 26, 16, Math.PI * 0.93, Math.PI * 1.14, 0, backTh), color, { outline: true, ot: 1.03 }), 0, 0, 0);
}
const both = (fn) => { fn(1); fn(-1); };

/* ---------------------------------------------------------------- Kiểu tóc */
function moonHair(head, c, horn) {
  const sh = new THREE.Color(c).lerp(new THREE.Color('#7a8aa8'), 0.4).getStyle();
  skull(head, c, 1.0, 1.95, 0.298);
  for (let i = 0; i < 11; i++) { const d = (i - 5) * 0.27; lock2(head, c, sh, [Math.PI + d * 0.8, 0.7, 0.29], [Math.PI + d, 1.6, 0.41], [Math.PI + d * 1.15, 2.55 + (i % 2) * 0.1, 0.72 + (i % 3) * 0.05], 0.23, { th: 0.45 }, 0.6); }
  both((s) => { lock2(head, c, sh, [s * 1.3, 0.6, 0.29], [s * 1.7, 1.4, 0.4], [s * 1.75, 2.3, 0.55], 0.2, { th: 0.45 }, 0.6); });
  lock(head, c, [0.3, 0.3, 0.31], [-0.35, 0.8, 0.375], [-0.95, 1.5, 0.34], 0.2, { th: 0.45 });
  lock(head, c, [0.2, 0.28, 0.31], [0.75, 0.75, 0.37], [1.15, 1.65, 0.35], 0.16, { th: 0.45 });
  // trăng khuyết: cung xương dựng trên trán
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.15 * horn, 0.022 * horn, 6, 24, Math.PI * 1.25), new THREE.MeshToonMaterial({ color: '#e4e8dc' }));
  m.position.set(0, 0.27 + 0.05 * horn, 0.24); m.rotation.z = Math.PI * 0.87; head.add(m);
}
function moonFace(g, open) {
  g.fillStyle = '#e4e8dc'; g.beginPath(); g.moveTo(150, 96); g.quadraticCurveTo(232, 92, 228, 150); g.quadraticCurveTo(214, 214, 150, 236); g.quadraticCurveTo(190, 188, 150, 166); g.quadraticCurveTo(196, 150, 150, 96); g.closePath(); g.fill();
  line(g, '#1a7a6e', 3, [166, 172], [190, 184, 184, 210]); line(g, '#1a7a6e', 2.5, [196, 108], [214, 124, 216, 146]);
  if (open) { g.fillStyle = '#e8fffa'; g.beginPath(); g.ellipse(128, 62, 9, 20, 0, 0, 7); g.fill(); g.fillStyle = '#0aa890'; g.beginPath(); g.arc(128, 62, 7, 0, 7); g.fill(); g.fillStyle = '#04201a'; g.beginPath(); g.ellipse(128, 62, 2.5, 7, 0, 0, 7); g.fill(); line(g, '#1a7a6e', 3, [128, 34], [120, 22, 112, 18]); line(g, '#1a7a6e', 3, [128, 90], [124, 102, 126, 112]); }
  else { g.strokeStyle = '#1aa890'; g.lineWidth = 4; g.beginPath(); g.arc(128, 66, 13, 0.4, Math.PI * 1.6); g.stroke(); }
}
const HAIRDO = {
  // Kakashi (theo ảnh mẫu): tóc bạc xám dày dựng ngược, cả mái hất chéo về bên trái nhân vật, vài lọn nhọn rủ qua mép băng trán, tóc mai ngắn trước tai
  copyninja(head, c) {
    const dk = '#' + new THREE.Color(c).multiplyScalar(0.6).getHexString(), md = '#' + new THREE.Color(c).multiplyScalar(0.82).getHexString();
    const Q = ([x, y, z]) => { const r = Math.hypot(x, y, z); return [Math.atan2(x, z), Math.acos(y / r), r]; };
    // từ gốc a tới ngọn b, cong phồng lên / ra ngoài một đoạn up
    const sp = (a, b, w, col = c, up = 0.07) => { const m = a.map((v, i) => v * 0.5 + b[i] * 0.5); const r = Math.hypot(...m) || 1; lock(head, col, Q(a), Q([m[0] + m[0] / r * up * 0.4, m[1] + up, m[2] + m[2] / r * up]), Q(b), w, { th: 0.55, ot: 1.04 }); };
    skull(head, dk, 0.86, 1.86, 0.29);
    // lớp sau: khối tóc cao phía sau đỉnh đầu
    for (const [a, b, w] of [[[-0.14, 0.2, -0.1], [-0.34, 0.5, -0.16], 0.2], [[0, 0.24, -0.1], [-0.08, 0.64, -0.2], 0.22], [[0.12, 0.22, -0.1], [0.24, 0.62, -0.2], 0.22], [[0.2, 0.16, -0.08], [0.5, 0.42, -0.18], 0.2], [[-0.2, 0.1, -0.12], [-0.45, 0.24, -0.2], 0.17], [[0.22, 0.06, -0.14], [0.48, 0.16, -0.26], 0.17], [[0, 0.16, -0.22], [0.06, 0.42, -0.48], 0.22], [[-0.14, 0.08, -0.22], [-0.26, 0.2, -0.45], 0.19], [[0.14, 0.08, -0.22], [0.3, 0.2, -0.45], 0.19]]) sp(a, b, w, md);
    // lớp giữa và mái trước: hất lên, ngả về +x
    for (const [a, b, w, col] of [[[-0.2, 0.17, 0.1], [-0.46, 0.34, 0.1], 0.15], [[-0.18, 0.2, 0.08], [-0.42, 0.55, 0.06], 0.16, md], [[-0.13, 0.23, 0.08], [-0.24, 0.66, 0.04], 0.17], [[-0.05, 0.25, 0.08], [0.0, 0.7, 0.02], 0.18, md], [[0.04, 0.25, 0.08], [0.24, 0.68, 0.02], 0.18], [[0.12, 0.23, 0.08], [0.44, 0.58, 0.02], 0.17, md], [[0.18, 0.2, 0.08], [0.56, 0.42, 0.04], 0.16], [[0.21, 0.17, 0.08], [0.56, 0.24, 0.06], 0.14, md]]) sp(a, b, w, col);
    for (const [a, b, w, col] of [[[-0.18, 0.195, 0.215], [-0.32, 0.4, 0.22], 0.14, md], [[-0.12, 0.212, 0.25], [-0.14, 0.52, 0.18], 0.16], [[-0.04, 0.214, 0.266], [0.07, 0.56, 0.14], 0.17], [[0.05, 0.214, 0.266], [0.27, 0.5, 0.16], 0.17], [[0.13, 0.21, 0.243], [0.42, 0.38, 0.2], 0.15]]) sp(a, b, w, col);
    for (const [a, b, w] of [[[-0.2, 0.15, 0.0], [-0.44, 0.42, -0.04], 0.19], [[0.21, 0.15, 0.0], [0.56, 0.36, -0.06], 0.19], [[-0.08, 0.24, 0.0], [-0.16, 0.68, -0.08], 0.22], [[0.09, 0.24, 0.0], [0.34, 0.66, -0.08], 0.22], [[0, 0.22, -0.16], [0.14, 0.6, -0.34], 0.22], [[-0.16, 0.16, -0.16], [-0.36, 0.38, -0.32], 0.2], [[0.18, 0.16, -0.16], [0.42, 0.36, -0.34], 0.2]]) sp(a, b, w); // lấp kín hai bên và đỉnh đầu
    for (const [a, b, w] of [[[0.09, 0.225, 0.24], [0.225, 0.095, 0.29], 0.075], [[0.13, 0.225, 0.21], [0.31, 0.045, 0.235], 0.08], [[0.17, 0.215, 0.17], [0.375, 0.085, 0.15], 0.08], [[-0.15, 0.225, 0.19], [-0.31, 0.12, 0.2], 0.075], [[-0.18, 0.215, 0.12], [-0.39, 0.15, 0.1], 0.08]]) sp(a, b, w, c, 0.05); // lọn rủ qua mép băng trán
    both((s) => {
      for (const [a, b, w] of [[[0.262, 0.04, 0.09], [0.262, -0.13, 0.1], 0.05], [[0.27, 0.04, 0.05], [0.285, -0.17, 0.065], 0.05], [[0.27, 0.02, -0.09], [0.33, -0.16, -0.12], 0.09], [[0.23, 0.02, -0.17], [0.28, -0.18, -0.23], 0.11], [[0.13, 0.02, -0.255], [0.16, -0.2, -0.3], 0.12]]) sp([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], w, md, 0); // tóc mai, gáy
    });
    sp([0, 0.02, -0.28], [0.02, -0.22, -0.31], 0.12, md, 0);
  },
  // Luffy (theo ảnh mẫu): tóc đen ngắn rối thò ra dưới mũ, mái tách từng lọn nhọn dài ngắn so le hở trán, hai bên lởm chởm phủ nửa trên tai, tóc mai nhọn
  strawhat(head, c) {
    skull(head, c, 0.84, 1.72, 0.293);
    const m = (az, az1, th1, w, bow = 0, th0 = 0.62) => lock(head, c, [az, th0, 0.285], [(az + az1) / 2 + bow, (th0 + th1) / 2, 0.345], [az1, th1, 0.307], w, { th: 0.42, ot: 1.05 });
    for (const q of [[-0.68, -0.84, 1.5, 0.17, -0.06], [-0.44, -0.6, 1.36, 0.15, -0.04], [-0.26, -0.34, 1.42, 0.13, -0.03], [-0.1, -0.22, 1.16, 0.11], [0.1, 0.09, 1.4, 0.16, 0.04], [0.28, 0.27, 1.2, 0.11, 0.03], [0.42, 0.5, 1.36, 0.15, 0.05], [0.64, 0.76, 1.45, 0.16, 0.06]]) m(...q);
    both((s) => {
      for (const [az, th, az1, th1, r, w] of [[1.0, 0.75, 1.12, 1.62, 0.32, 0.17], [1.15, 0.8, 1.42, 1.42, 0.375, 0.16], [1.4, 0.85, 1.68, 1.55, 0.38, 0.17], [1.12, 1.2, 1.2, 1.92, 0.292, 0.075], [1.75, 0.95, 1.98, 1.68, 0.375, 0.18], [2.1, 1.0, 2.25, 1.95, 0.35, 0.22], [2.45, 1.05, 2.58, 2.12, 0.33, 0.24], [2.8, 1.05, 2.84, 2.2, 0.325, 0.24], [1.95, 1.3, 2.0, 2.0, 0.31, 0.12]]) lock(head, c, [s * az, th, 0.285], [s * (az + az1) / 2, (th + th1) / 2, 0.35], [s * az1, th1, r], w, { th: 0.5, ot: 1.05 });
    });
    lock(head, c, [Math.PI, 1.0, 0.285], [Math.PI, 1.5, 0.35], [Math.PI + 0.08, 2.26, 0.32], 0.22, { th: 0.5, ot: 1.05 });
  },
  // Sanji (theo ảnh mẫu): tóc vàng nhạt thẳng dài ngang cằm, rẽ ngôi bên trái nhân vật; mái dày hất sang phải che kín mắt phải, rủ tới gò má;
  // bên trái và sau gáy rủ thẳng xuống, đuôi tóc nhọn so le; vài lọn sáng màu trên đỉnh
  cook(head, c) {
    const hi = '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.5).getHexString(), dk = '#' + new THREE.Color(c).multiplyScalar(0.84).getHexString();
    skull(head, c, 1.05, 2.15, 0.298);
    for (const az of [1.2, 1.65, -1.2, -1.65]) lock(head, c, [az * 0.35 + 0.3, 0.12, 0.3], [az * 0.8, 0.5, 0.345], [az, 0.95, 0.33], 0.26, { th: 0.42, ot: 1.05 }); // đỉnh đầu vuốt xuống hai bên
    for (const [az0, az1, th1, w, col] of [[0.42, 0.0, 1.5, 0.21, c], [0.32, -0.18, 1.8, 0.25, dk], [0.22, -0.38, 1.92, 0.26, c], [0.1, -0.58, 1.95, 0.25, dk], [-0.05, -0.8, 1.98, 0.22, c], [0.36, -0.3, 1.78, 0.09, hi]]) // mái che mắt phải
      lock(head, col, [az0, 0.3, 0.3], [(az0 + az1) / 2 + 0.06, 1.0, 0.385], [az1, th1, 0.35], w, { th: 0.4, ot: 1.05 });
    for (const [az0, az1, th1, w] of [[0.55, 0.82, 1.62, 0.16], [0.68, 1.02, 1.9, 0.2], [0.88, 1.24, 2.02, 0.21], [1.1, 1.48, 2.08, 0.21]]) // bên trái: rủ cạnh mặt, để lộ mắt trái
      lock(head, c, [az0, 0.34, 0.3], [az1 - 0.06, 1.05, 0.365], [az1, th1, 0.335], w, { th: 0.42, ot: 1.05 });
    for (const [az, th1, w] of [[-1.05, 1.98, 0.21], [-1.3, 2.05, 0.21], [-1.55, 2.1, 0.21]]) // bên phải: rủ tới ngang cằm
      lock(head, c, [az + 0.3, 0.4, 0.3], [az + 0.06, 1.1, 0.365], [az, th1, 0.335], w, { th: 0.42, ot: 1.05 });
    for (let i = 0; i < 11; i++) { const az = 1.75 + i * ((2 * Math.PI - 3.5) / 10); lock(head, i % 2 ? dk : c, [az, 0.5, 0.3], [az, 1.3, 0.37], [az + (i % 3 - 1) * 0.06, 2.22 + (i % 2) * 0.08, 0.33], 0.26, { th: 0.42, ot: 1.05 }); } // sau gáy
  },
  // Zoro: đầu đinh xanh ngắn, dựng lởm chởm đều quanh đầu, chân tóc gọn trên trán, tóc mai ngắn
  threeblade(head, c) {
    skull(head, c, 1.12, 2.0, 0.297);
    const sp = (az, th, len, w) => lock(head, c, [az, th, 0.29], [az, th - 0.08, 0.29 + len * 0.6], [az + 0.05, th - 0.16, 0.29 + len], w, { th: 0.55, ot: 1.04 });
    for (let ring = 0; ring < 4; ring++) {
      const th = 0.15 + ring * 0.3, n = [5, 10, 14, 16][ring];
      for (let i = 0; i < n; i++) { const az = (i / n) * Math.PI * 2 + ring * 0.2; if (ring === 3 && Math.cos(az) > 0.35) continue; sp(az, th, 0.06 + (ring === 0 ? 0.03 : 0), 0.13); }
    }
    for (let i = -3; i <= 3; i++) sp(i * 0.22, 1.0 + Math.abs(i) * 0.03, 0.045, 0.12); // chân tóc trước trán
    both((s) => lock(head, c, [s * 1.4, 1.1, 0.295], [s * 1.45, 1.38, 0.305], [s * 1.42, 1.62, 0.3], 0.09, { th: 0.4 })); // tóc mai
  },
  // Goku: chỏm lớn vút lên lệch phải nhân vật, gai dẹt xoè ngang hai bên, mái nhọn rủ xuống trán (lọn giữa tới giữa hai lông mày)
  // biến hình: SSJ2 và Blue dùng dáng dựng ngược (ảnh 2, 5), SSJ3 bờm dài (ảnh 3); God / Bản năng vô cực giữ dáng thường đổi màu
  orangegi(head, c, hair) { if (hair === 'ss3') gokuSS3(head, c); else if (hair === 'ssj' || hair === 'ssj2') gokuSSJ(head, c); else gokuBase(head, c, hair === 'god'); },
  // Broly: tóc đen dài bù xù; dạng Legendary Super Saiyan (Z) tóc xanh lục dựng ngược khổng lồ
  broly(head, c, hair) { if (hair === 'lssj') brolyLSSJ(head, c); else brolyBase(head, c); },
  gokussj4(head, c) { gokuSSJ4(head, c); },
  // Black Goku: cùng dáng tóc Goku, gai dựng hơi ngược lên, thêm mảng xám (đổ bóng cel) trên các lọn
  gokublack(head, c, hair) { if (hair === 'ssj') gokuSSJ(head, c); else gokuStyle(head, c, '#55545c', 1); }, // dạng Z (tóc hồng): dáng dựng ngược như Goku SSJ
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
  // Akaza (theo ảnh mẫu): tóc ngắn hồng đỏ, dày, từng chùm nhọn như lá xếp lớp chải ngược từ chân tóc lên, hai bên chĩa ra ngoài; lớp dưới sẫm hơn
  akaza(head, c) {
    const dk = '#' + new THREE.Color(c).multiplyScalar(0.62).getHexString(), md = '#' + new THREE.Color(c).multiplyScalar(0.84).getHexString();
    const sp = (az, th, az1, th1, r1, w, col = c) => lock(head, col, [az, th, 0.275], [(az * 2 + az1) / 3, (th * 2 + th1) / 3, 0.285 + (r1 - 0.285) * 0.75], [az1, th1, r1], w, { th: 0.5, ot: 1.05 });
    skull(head, dk, 0.84, 1.52);
    for (const a0 of [0.95, 2 * Math.PI - 1.75]) put(head, M(new THREE.SphereGeometry(0.29, 8, 8, a0 + Math.PI / 2, 0.8, 0.8, 0.36), dk), 0, 0, 0); // chân tóc hai bên thái dương
    const J = (i, k) => ((i * k) % 11) / 11 - 0.5; // lệch giả ngẫu nhiên cho rối
    for (let i = 0; i < 13; i++) { const u = i / 6 - 1; sp(u, 0.92 + (i % 2) * 0.05 - Math.abs(u) * 0.04, u * 1.3 + J(i, 5) * 0.3, 0.6 + J(i, 7) * 0.16, 0.355 + (i % 3) * 0.018, 0.1, i % 3 === 1 ? md : c); }        // chân tóc trước trán: lởm chởm, rẽ ra hai bên
    for (let i = 0; i < 11; i++) { const u = (i + 0.5) / 5.5 - 1; sp(u * 1.05, 0.7, u * 1.6 + J(i, 4) * 0.5, 0.42 + J(i, 6) * 0.2, 0.39 + (i % 3) * 0.02, 0.105, i % 4 === 2 ? md : c); }                               // lớp giữa
    for (let i = 0; i < 10; i++) { const az = i / 10 * 6.283 + 0.3; sp(az, 0.4, az + J(i, 3) * 1.0, 0.24 + J(i, 7) * 0.22, 0.395 + (i % 3) * 0.022, 0.11, i % 3 ? c : md); }                                          // đỉnh đầu
    both((s) => {
      for (const [az, th, az1, th1, r, w] of [[1.02, 0.86, 1.3, 0.72, 0.4, 0.1], [1.02, 1.0, 1.32, 0.95, 0.4, 0.1], [1.0, 1.1, 1.28, 1.2, 0.375, 0.09], [1.0, 1.14, 1.06, 1.42, 0.315, 0.075], [1.14, 1.2, 1.2, 1.55, 0.315, 0.075], [1.35, 0.8, 1.6, 0.68, 0.42, 0.11], [1.4, 1.0, 1.68, 0.98, 0.415, 0.11], [1.45, 1.16, 1.72, 1.28, 0.385, 0.1]]) sp(s * az, th, s * az1, th1, r, w); // hai bên chĩa ra, tóc mai nhọn trước tai
      for (const [az, th, az1, th1, r, w] of [[1.85, 0.72, 2.1, 0.66, 0.42, 0.12], [1.95, 1.0, 2.15, 1.05, 0.41, 0.12], [2.4, 0.76, 2.6, 0.82, 0.42, 0.12], [2.5, 1.08, 2.62, 1.22, 0.4, 0.12], [2.0, 1.28, 2.1, 1.5, 0.36, 0.11], [2.55, 1.35, 2.62, 1.64, 0.35, 0.12], [2.95, 1.4, 3.0, 1.74, 0.34, 0.11], [2.25, 1.45, 2.3, 1.78, 0.325, 0.1], [2.8, 1.5, 2.8, 1.88, 0.32, 0.1]]) sp(s * az, th, s * az1, th1, r, w, th > 1.4 ? md : c); // sau đầu, gáy lởm chởm
    });
    sp(Math.PI, 0.8, Math.PI + 0.1, 0.86, 0.42, 0.12); sp(Math.PI, 1.12, Math.PI - 0.1, 1.28, 0.395, 0.12); sp(Math.PI, 1.5, Math.PI, 1.86, 0.32, 0.1, md);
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
    for (let i = 0; i < 11; i++) { const az = (i / 11) * 6.28 + 0.15; lock(head, c, [az, 0.75, 0.28], [az + 0.15, 0.5, 0.39], [az + 0.45, 0.72 + (i % 3) * 0.16, 0.43], 0.17); }
    for (let i = 0; i < 7; i++) { const az = (i / 7) * 6.28; lock(head, c, [az, 0.35, 0.29], [az + 0.35, 0.18, 0.38], [az + 0.9, 0.42, 0.42], 0.16); }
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
    skull(head, c, 0.92, 2.0, 0.297);
    // rẽ ngôi giữa: các lọn trên đỉnh chải sang hai bên rồi rủ qua băng trán
    both((s) => {
      lock(head, c, [s * 0.04, 0.3, 0.3], [s * 0.5, 0.75, 0.37], [s * 0.72, 1.3, 0.34], 0.17, { th: 0.5 });
      lock(head, c, [s * 0.06, 0.38, 0.3], [s * 0.62, 0.85, 0.375], [s * 0.82, 2.2, 0.35], 0.22, { th: 0.5 }); // mái dài ôm mặt tới cằm
      lock(head, c, [s * 0.3, 0.45, 0.3], [s * 0.95, 0.9, 0.38], [s * 1.0, 2.25, 0.355], 0.24, { th: 0.5 });
      lock(head, c, [s * 0.5, 0.45, 0.29], [s * 1.25, 0.85, 0.37], [s * 1.25, 2.1, 0.35], 0.22);
      lock(head, c, [s * 1.4, 0.7, 0.29], [s * 1.75, 1.35, 0.35], [s * 1.75, 2.05, 0.32], 0.22);
      lock(head, c, [s * 2.3, 0.7, 0.29], [s * 2.5, 1.5, 0.35], [s * 2.8, 2.15, 0.31], 0.22);
      lock(head, c, [s * 0.15, 0.5, 0.3], [s * 0.3, 0.9, 0.36], [s * 0.38, 1.3, 0.335], 0.1, { th: 0.5 }); // vài sợi rủ trước băng trán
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
      lock(head, c, [az, th0, 0.29], [az + 0.04, th0 - 0.25, 0.35], [az * (fr > 0.3 ? 0.8 : 1) + 0.06, th0 - 0.45 - j * 0.04, 0.4 + j * 0.01], 0.17, { th: 0.5 });
    }
    // chỏm đầu: mũi nhọn chĩa thẳng lên
    for (let i = 0; i < 7; i++) { const az = i * 0.9 + 0.3; lock(head, c, [az, 0.35, 0.29], [az + 0.1, 0.25, 0.35], [az + 0.25, 0.25 + (i % 2) * 0.12, 0.41], 0.17, { th: 0.5 }); }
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
  // Huyền Nguyệt: tóc bạc xõa thẳng quá vai, mái lệch che một bên; sừng xương cong hình trăng khuyết trên trán
  moonblade(head, c) { moonHair(head, c, 1); },
  moonbladex(head, c) { moonHair(head, c, 1.7); },
  // Muzan (dạng người, theo ảnh): tóc đen xoăn sóng bồng, dài chạm gáy, đuôi tóc cuộn hất ra ngoài; mái xoăn rủ lệch qua trán
  muzan(head, c) {
    skull(head, c, 1.02, 1.95, 0.302);
    for (let i = 0; i < 13; i++) { // lọn xoăn quanh hai bên và sau gáy
      const az = 0.95 + (i / 12) * (Math.PI * 2 - 1.9), sw = (i % 2 ? 1 : -1) * 0.16, end = 1.95 + (i % 3) * 0.1;
      wavy(head, c, [az, 0.55, 0.3], [az + sw, 1.2, 0.41], [az - sw * 0.6, end - 0.15, 0.38], [az + sw * 0.8, end + 0.2, 0.47], [az + sw * 1.4, end - 0.05, 0.53], 0.22);
    }
    // mái xoăn: các lọn từ đỉnh đầu uốn sóng rủ qua trán, lệch về bên phải nhân vật
    for (const [az, end, sw, w] of [[-0.7, 1.45, -0.18, 0.16], [-0.3, 1.32, 0.15, 0.14], [0.3, 1.18, -0.12, 0.13], [0.72, 1.4, 0.14, 0.15]])
      lock(head, c, [az * 0.4, 0.3, 0.31], [az + sw, 0.85, 0.375], [az - sw * 0.6, end, 0.322], w, { th: 0.5 });
    for (let i = 0; i < 7; i++) { const az = (i / 7) * 6.28 + 0.2; lock(head, c, [az, 0.3, 0.3], [az + 0.45, 0.35, 0.39], [az + 0.85, 0.62, 0.38], 0.18, { th: 0.5 }); } // độ bồng trên đỉnh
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
    // ngôi rẽ ở bên phải nhân vật: mái hất chéo sang trái nhân vật rủ xuống cạnh mắt, để hở giữa trán; vài lọn mảnh rơi trước trán
    for (const [az0, az1, end, w] of [[-0.3, 0.55, 1.42, 0.16], [-0.25, 0.8, 1.5, 0.17], [-0.2, 1.05, 1.6, 0.16], [-0.32, 0.3, 1.2, 0.1]])
      lock(head, c, [az0, 0.3, 0.31], [(az0 + az1) / 2 + 0.1, 0.72, 0.365], [az1, end, 0.322], w, { th: 0.45 });
    for (const [az0, az1, end, w] of [[-0.4, -0.6, 1.38, 0.15], [-0.45, -0.85, 1.48, 0.15], [-0.35, -0.12, 1.25, 0.07]])
      lock(head, c, [az0, 0.32, 0.31], [(az0 + az1) / 2 - 0.05, 0.8, 0.362], [az1, end, 0.322], w, { th: 0.45 });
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
const HAIR_OF = { moonblade: ['long'], moonbladex: ['long'], cook: ['wolf'], copyninja: ['spiky'], strawhat: ['short'], threeblade: ['short'], orangegi: ['spiky', 'ssj', 'ssj2', 'ss3', 'god'], gokublack: ['spiky', 'ssj'], broly: ['long', 'lssj'], gokussj4: ['spiky'], ichigobankai: ['spiky'], geto: ['long'], sukuna: ['spiky'], jinwoo: ['spiky'], hulk: ['short'], viego: ['long'], ichigo: ['spiky'], deku: ['curly'], jotaro: ['short'], starplat: ['long'], quanvu: ['topknot'], prince: ['flame', 'flame2'], waterblade: ['wolf'], thunder: ['bob'], muzan: ['curly'], muzandemon: ['long'], david: ['short'], davidskel: ['short'], yuta: ['short'], flamepillar: ['long'], soundpillar: ['long'], akaza: ['short'], sylas: ['wolf'], yasuo: ['pony'], yone: ['pony'], honglien: ['pony'], lucius: ['short'], zeus: ['long'], hades: ['long'], yangjian: ['short'], qinshi: ['short'], ekko: ['short'], monkeyking: ['short'], chaukungfu: ['short'], scout: ['short'], thor: ['long'], leesin: ['short'], toji: ['toji'], satoru: ['gojo'], foxninja: ['spiky'], crowcloak: ['pony'], avenger: ['wolf'] };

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

/* ---------------------------------------------------------------- Mũ rơm của Luffy */
// chóp tròn cao, vành rộng cụp xuống mép gợn sóng, nan rơm đan từng nét, dải băng đỏ; đội hơi ngửa ra sau
let strawMat = null, strawGeo = null;
export function strawHat(hh) {
  if (!strawGeo) {
    const lathe = (pts, wave) => {
      const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(26), 56), p = g.attributes.position;
      if (wave) for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z), k = Math.max(0, (r - 0.3) / 0.25), q = 1 + k * (0.018 * Math.sin(a * 9) + 0.012 * Math.sin(a * 17 + 1)); p.setXYZ(i, x * q, p.getY(i) + k * (0.012 * Math.sin(a * 7 + 2) - 0.035 * Math.sin(a) ** 2), z * q); } // mép gợn, hai bên cụp sâu hơn
      g.computeVertexNormals(); return g;
    };
    strawGeo = { crown: lathe([[0.292, -0.02], [0.288, 0.09], [0.262, 0.185], [0.2, 0.255], [0.1, 0.29], [0.001, 0.296]]), brim: lathe([[0.27, -0.012], [0.36, -0.022], [0.455, -0.065], [0.54, -0.132], [0.553, -0.128], [0.545, -0.115], [0.46, -0.045], [0.36, 0.0], [0.27, 0.012]], true) };
    const tex = canvasTex(1024, 256, (g) => { // x: vòng quanh mũ, y: dọc theo chiều cong
      g.fillStyle = '#e6bd66'; g.fillRect(0, 0, 1024, 256);
      const rnd = (i) => { const n = Math.sin(i * 12.9898) * 43758.5453; return n - Math.floor(n); };
      for (let r = 0; r < 16; r++) { g.fillStyle = r % 2 ? 'rgba(255,226,150,0.28)' : 'rgba(180,125,45,0.16)'; g.fillRect(0, r * 16, 1024, 16); }
      g.strokeStyle = '#7c5a24'; g.lineWidth = 3; g.lineCap = 'round';
      for (let r = 0; r < 16; r++) for (let i = 0; i < 46; i++) { const n = r * 61 + i; if (rnd(n) > 0.42) continue; const x = (i + rnd(n + 500) * 0.5) * 22.2, y = r * 16 + 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y + 10); g.stroke(); } // nét đan ngắn
    });
    strawMat = toon('#ffffff').clone(); strawMat.map = tex;
  }
  const G0 = put(hh, new THREE.Group(), 0, 0.165, -0.035, -0.2), add = (geo, ot) => { const m = new THREE.Mesh(geo, strawMat); m.castShadow = true; G0.add(outlined(m, ot)); return m; };
  add(strawGeo.crown, 1.035); add(strawGeo.brim, 1.02);
  put(G0, M(new THREE.CylinderGeometry(0.297, 0.302, 0.085, 40, 1, true), '#cf2230', { side: THREE.DoubleSide }), 0, 0.05, 0);
  for (const y of [0.0925, 0.009]) put(G0, M(new THREE.TorusGeometry(y > 0.05 ? 0.297 : 0.302, 0.004, 5, 44), '#7a0f1c', { cast: false }), 0, y, 0, Math.PI / 2);
}
// sẹo bỏng chữ X lởm chởm trước ngực Luffy
export function strawScar(tp, z) {
  const s = new THREE.Shape([[-0.105, 0.135], [-0.07, 0.12], [-0.045, 0.085], [-0.02, 0.05], [0, 0.03], [0.022, 0.055], [0.04, 0.09], [0.07, 0.115], [0.105, 0.14], [0.085, 0.095], [0.07, 0.075], [0.06, 0.04], [0.035, 0.015], [0.03, -0.012], [0.05, -0.04], [0.06, -0.075], [0.08, -0.1], [0.055, -0.095], [0.03, -0.065], [0.0, -0.04], [-0.028, -0.068], [-0.055, -0.09], [-0.08, -0.105], [-0.062, -0.07], [-0.05, -0.04], [-0.028, -0.01], [-0.038, 0.018], [-0.062, 0.045], [-0.07, 0.08], [-0.09, 0.1]].map(([x, y]) => new THREE.Vector2(x * 0.78, y)));
  put(tp, M(new THREE.ShapeGeometry(s), '#d58d86', { cast: false }), 0, 0.43, z);
}

// Kakashi: băng trán vải xanh đen, tấm thép bo góc khắc chữ "Nhẫn", nút buộc và hai đuôi khăn sau đầu
let ninPlate = null, ninMask = null;
export function ninBand(hh, cloth) {
  const G0 = put(hh, new THREE.Group(), 0, 0.137, 0, -0.06), cyl = (r0, r1, y, phi, len) => new THREE.CylinderGeometry(r0, r1, y, 40, 1, true, phi, len);
  put(G0, M(cyl(0.3, 0.303, 0.158, 0, Math.PI * 2), cloth, { outline: true, ot: 1.025, side: THREE.DoubleSide }), 0, 0, 0);
  put(G0, M(new THREE.TorusGeometry(0.301, 0.0065, 6, 44), '#1a2140'), 0, -0.078, 0, Math.PI / 2); // mép khăn
  ninPlate = ninPlate || canvasTex(512, 256, (g) => {
    const rr = (x, y, w, q, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + q, r); g.arcTo(x + w, y + q, x, y + q, r); g.arcTo(x, y + q, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.clearRect(0, 0, 512, 256); rr(4, 4, 504, 248, 34); g.fillStyle = '#4a5064'; g.fill(); rr(14, 14, 484, 228, 26);
    const m = g.createLinearGradient(0, 0, 512, 256); for (const [t, q] of [[0, '#eef1f7'], [0.22, '#b4bac8'], [0.4, '#a2a9b9'], [0.55, '#dfe3ec'], [0.72, '#a9b0bf'], [1, '#e6eaf2']]) m.addColorStop(t, q);
    g.fillStyle = m; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4; rr(19, 19, 474, 218, 22); g.stroke();
    for (const x of [44, 468]) for (const y of [62, 128, 194]) { g.fillStyle = '#5a6074'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#e8ebf2'; g.beginPath(); g.arc(x - 2, y - 2, 4.5, 0, 7); g.fill(); }
    g.fillStyle = '#23262f'; g.font = 'bold 168px "Yu Mincho","MS Mincho","SimSun","Noto Serif CJK JP",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('忍', 256, 136);
  });
  const pl = new THREE.Mesh(cyl(0.311, 0.314, 0.128, -0.6, 1.2), new THREE.MeshBasicMaterial({ map: ninPlate, transparent: true })); G0.add(pl);
  put(G0, M(new THREE.SphereGeometry(0.04, 10, 8), cloth, { outline: true }), 0, -0.01, -0.315).scale.set(1.2, 0.9, 0.7);
  for (const s of [-1, 1]) put(G0, M(new THREE.BoxGeometry(0.055, 0.26, 0.014), cloth, { outline: true }), s * 0.045, -0.14, -0.35, 0.12, 0, s * 0.16);
}
// Kakashi: khẩu trang trùm từ sống mũi xuống hết cằm (mép trên nhô cao ở mũi, vòng ra dưới tai), có nếp vải và sống mũi nổi
export function ninMaskOn(hh, geo, col) {
  ninMask = ninMask || canvasTex(1024, 512, (g) => { // x: góc quanh đầu (256 = chính diện), y: góc từ đỉnh đầu xuống
    g.clearRect(0, 0, 1024, 512);
    const X = (az) => 256 + az * 1024 / (Math.PI * 2), Y = (th) => th * 512 / Math.PI;
    g.beginPath(); g.moveTo(0, 512); g.lineTo(0, Y(1.86)); g.lineTo(X(-1.45), Y(1.84)); g.quadraticCurveTo(X(-0.8), Y(1.86), X(-0.3), Y(1.795)); g.quadraticCurveTo(X(0), Y(1.69), X(0.3), Y(1.795)); g.quadraticCurveTo(X(0.8), Y(1.86), X(1.45), Y(1.84)); g.lineTo(1024, Y(1.86)); g.lineTo(1024, 512); g.closePath();
    g.fillStyle = col; g.fill(); g.save(); g.clip();
    const sh = g.createLinearGradient(0, Y(1.75), 0, Y(2.7)); sh.addColorStop(0, 'rgba(130,150,215,0.28)'); sh.addColorStop(0.4, 'rgba(20,24,50,0)'); sh.addColorStop(1, 'rgba(10,12,30,0.55)'); g.fillStyle = sh; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = 'rgba(12,15,36,0.6)'; g.beginPath(); g.moveTo(X(0.03), Y(1.78)); g.quadraticCurveTo(X(0.13), Y(1.9), X(0.12), Y(2.02)); g.quadraticCurveTo(X(0.05), Y(2.06), X(0.0), Y(2.0)); g.closePath(); g.fill(); // bóng một bên mũi
    g.lineCap = 'round'; g.strokeStyle = 'rgba(12,15,36,0.5)'; g.lineWidth = 2.2;
    for (const s of [-1, 1]) for (const [a, t, a1, t1, a2, t2] of [[0.16, 1.98, 0.45, 2.02, 0.85, 1.95], [0.3, 2.2, 0.55, 2.2, 0.9, 2.08], [0.12, 2.36, 0.3, 2.42, 0.5, 2.36]]) { g.beginPath(); g.moveTo(X(s * a), Y(t)); g.quadraticCurveTo(X(s * a1), Y(t1), X(s * a2), Y(t2)); g.stroke(); }
    g.restore(); g.strokeStyle = '#141a34'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(-1.45), Y(1.845)); g.quadraticCurveTo(X(-0.8), Y(1.865), X(-0.3), Y(1.8)); g.quadraticCurveTo(X(0), Y(1.695), X(0.3), Y(1.8)); g.quadraticCurveTo(X(0.8), Y(1.865), X(1.45), Y(1.845)); g.stroke();
  });
  const m = toon('#ffffff').clone(); m.map = ninMask; m.alphaTest = 0.5;
  const mk = new THREE.Mesh(geo, m); mk.scale.set(1, 1.04, 0.985); hh.add(mk);
  put(hh, M(new THREE.SphereGeometry(0.03, 12, 10), col), 0, -0.078, 0.256, -0.12).scale.set(0.68, 1.25, 0.98); // sống mũi dưới lớp vải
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
  // Luffy (theo ảnh mẫu): mắt tròn trắng viền mảnh, con ngươi chấm đen chính giữa; mày ngắn mảnh hơi xếch; miệng cười khép kéo rộng; sẹo hai mũi khâu dưới mắt trái
  strawhat(g) {
    const INK = '#17110f';
    mirror((X) => {
      const cx = X(48), cy = 134;
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy, 25, 26, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
      g.lineWidth = 4.6; g.beginPath(); g.ellipse(cx, cy, 25, 26, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); // mí trên đậm hơn một chút
      g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, 7.2, 0, 7); g.fill();
      blob(g, INK, [X(20), 108], [X(38), 97, X(62), 91], [X(63), 94], [X(40), 102, X(21), 112]); // mày
      line(g, INK, 2.8, [X(44), 197], [X(49), 199, X(49), 205]); // khoé miệng
    });
    line(g, INK, 3.4, [83, 201], [104, 214, 128, 214], [152, 214, 173, 201]);
    line(g, 'rgba(120,60,40,0.55)', 2, [119, 227], [128, 229, 137, 227]);
    line(g, INK, 2.2, [131, 150], [136, 166, 133, 175]); // sống mũi
    line(g, '#5a2018', 2.8, [158, 172], [176, 174, 197, 166]); for (const [x, y] of [[170, 172], [184, 170]]) line(g, '#5a2018', 2.6, [x - 1, y - 7], [x + 2, y + 8]); // sẹo
  },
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
    const K = '#1a0a0c';
    mirror((X) => {
      blob(g, K, [X(26), 162], [X(52), 154, X(84), 160], [X(84), 166], [X(52), 162, X(28), 170]); // vạch xăm dưới mắt (mí mắt thứ hai)
      blob(g, K, [X(96), 120], [X(104), 150, X(100), 196], [X(94), 196], [X(98), 150, X(90), 122]); // vạch dọc hai bên má
      line(g, K, 4, [X(97), 150], [X(110), 156]); line(g, K, 4, [X(98), 176], [X(112), 182]);
      blob(g, K, [X(40), 236], [X(60), 250, X(68), 256], [X(62), 256], [X(52), 248, X(36), 240]); // vạch cằm
    });
    // ấn giữa trán hình chĩa ba
    blob(g, K, [124, 58], [128, 52, 132, 58], [131, 96], [128, 100, 125, 96]);
    for (const s of [-1, 1]) blob(g, K, [128 + s * 6, 64], [128 + s * 18, 70, 128 + s * 20, 92], [128 + s * 16, 94], [128 + s * 14, 76, 128 + s * 6, 72]);
    // nếp mũi giận dữ
    line(g, K, 3, [110, 172], [120, 168, 128, 172]); line(g, K, 3, [146, 172], [136, 168, 128, 172]);
    // cười rất rộng lộ hai hàm răng
    blob(g, '#3a0c14', [84, 192], [128, 214, 172, 190], [152, 236, 128, 236], [104, 236, 84, 192]);
    blob(g, '#ffffff', [88, 195], [128, 214, 168, 193], [150, 230, 128, 231], [106, 230, 88, 195]);
    line(g, 'rgba(90,40,40,0.6)', 1.6, [92, 205], [128, 222, 164, 203]);
    for (const x of [100, 110, 120, 128, 136, 146, 156]) line(g, 'rgba(90,40,40,0.5)', 1.2, [x, 200 + Math.abs(x - 128) * -0.1], [x, 228 - Math.abs(x - 128) * 0.3]);
    line(g, '#3a0c14', 3, [82, 190], [128, 214, 174, 188]);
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
  // Gojo: Lục Nhãn xanh băng sáng cả hai mắt, mi dài trắng
  satoru(g) {
    mirror((X) => {
      const x = X(51), c = '#5ad0ff';
      const gl = g.createRadialGradient(x, 134, 4, x, 134, 30); gl.addColorStop(0, c + 'aa'); gl.addColorStop(1, c + '00'); g.fillStyle = gl; g.fillRect(x - 32, 102, 64, 64);
      g.fillStyle = c; g.beginPath(); g.arc(x, 135, 13, 0, 7); g.fill();
      g.fillStyle = '#e8fbff'; g.beginPath(); g.arc(x, 135, 6, 0, 7); g.fill();
      g.fillStyle = '#0a2a4a'; g.beginPath(); g.arc(x, 135, 2.8, 0, 7); g.fill();
      line(g, '#2a2c44', 5, [X(22), 132], [X(46), 112, X(84), 122]);
      line(g, '#e8ecf6', 2.6, [X(70), 118], [X(86), 112]); // mi trắng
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
  // Huyền Nguyệt: nửa mặt nạ xương bên trái khuôn mặt, ấn trăng trên trán; dạng quỷ mở con mắt thứ ba
  moonblade(g) { moonFace(g, false); },
  moonbladex(g) { moonFace(g, true); },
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
  // Kakashi (theo ảnh mẫu): hai mắt Sharingan sắc lạnh, mày bạc chau xuống, sẹo dọc qua mắt trái; bóng băng trán đổ xuống da
  copyninja(g) {
    const sd = g.createLinearGradient(0, 70, 0, 122); sd.addColorStop(0, 'rgba(120,60,45,0.5)'); sd.addColorStop(1, 'rgba(120,60,45,0)'); g.fillStyle = sd; for (let x = 0; x < 256; x += 2) { g.globalAlpha = Math.sin(Math.PI * (x + 1) / 256) * 0.75; g.fillRect(x, 60, 2, 64); } g.globalAlpha = 1;
    line(g, '#8a4636', 4.2, [181, 84], [178, 130, 181, 186]); line(g, 'rgba(255,205,185,0.7)', 1.3, [183.5, 88], [181, 130, 183.5, 180]); // sẹo
    for (const s of [-1, 1]) {
      const X = (d) => 128 + s * d, B = (c, ...q) => blob(g, c, ...q.map((p) => p.map((v, i) => i % 2 ? v : X(v)))), cx = X(50), cy = 137;
      path(g, [[X(21), 145], [X(34), 126, X(58), 124], [X(74), 124, X(82), 131], [X(74), 149, X(54), 151], [X(34), 152, X(21), 145]]); g.closePath(); g.save(); g.fillStyle = '#f7f4f4'; g.fill(); g.clip();
      const ir = g.createRadialGradient(cx, cy + 2, 1, cx, cy, 13); ir.addColorStop(0, '#ff3a34'); ir.addColorStop(0.65, '#c0101c'); ir.addColorStop(1, '#4a060e');
      g.fillStyle = ir; g.beginPath(); g.arc(cx, cy, 12.5, 0, 7); g.fill(); g.strokeStyle = '#16080c'; g.lineWidth = 2.4; g.stroke();
      g.fillStyle = '#12060a'; g.beginPath(); g.arc(cx, cy, 3.1, 0, 7); g.fill(); g.lineWidth = 0.9; g.beginPath(); g.arc(cx, cy, 7.4, 0, 7); g.stroke();
      for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.57, x = cx + Math.cos(a) * 7.4, y = cy + Math.sin(a) * 7.4; g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill(); line(g, '#12060a', 1.5, [x, y], [x + Math.cos(a + 1) * 3.4, y + Math.sin(a + 1) * 3.4, x + Math.cos(a + 1.75) * 4.4, y + Math.sin(a + 1.75) * 4.4]); } // ba dấu phẩy
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx - 4, cy - 5, 2.3, 0, 7); g.fill();
      const sh = g.createLinearGradient(0, 124, 0, 136); sh.addColorStop(0, 'rgba(40,20,40,0.55)'); sh.addColorStop(1, 'rgba(40,20,40,0)'); g.fillStyle = sh; g.fillRect(cx - 40, 120, 80, 18); g.restore();
      B('#1c1218', [18, 148], [32, 122, 58, 120], [78, 119, 90, 128], [84, 133], [74, 127, 58, 127], [36, 129, 18, 148]);           // mi trên đậm
      line(g, 'rgba(70,35,40,0.75)', 1.8, [X(26), 149], [X(40), 154, X(56), 152.5], [X(74), 150, X(82), 135]);                       // mi dưới
      line(g, 'rgba(120,65,55,0.6)', 1.8, [X(30), 119], [X(54), 112, X(80), 120]);                                                   // nếp mí
      B('#6d7284', [12, 121], [40, 103, 90, 88], [92, 95], [48, 111, 17, 129]); B('#a4a9ba', [15, 121], [42, 104, 87, 91], [88, 94], [48, 109, 18, 126]); // mày bạc
      line(g, 'rgba(130,65,50,0.6)', 2, [X(9), 122], [X(13), 132, X(10), 144]);                                                      // nếp cau giữa hai mày
    }
  },
  // Akaza (theo ảnh mẫu): sọc xanh chàm lồng nhau ôm quanh mắt, vạch giữa trán xuống sống mũi; mắt nền xanh rạn, tròng vàng khắc chữ "Thượng huyền – Tam", mi và mày hồng; cười lộ nanh
  akaza(g) {
    const INK = '#26428a', PK = '#ee4f7c', DK = '#8e1f48';
    blob(g, INK, [115, 0], [141, 0], [138, 80, 139, 157], [128, 160, 117, 157], [118, 80, 115, 0]); // vạch giữa
    mirror((X) => {
      // sọc: nửa trên từ chân tóc xuống mày, nửa dưới vòng qua gò má; đầu dưới vuốt nhọn
      const arc = (...p) => blob(g, INK, ...p[0].map((q) => q.map((v, i) => i % 2 ? v : X(v))), ...p[1].map((q) => q.map((v, i) => i % 2 ? v : X(v))));
      arc([[44, 0], [18, 40, 21, 118]], [[30, 124], [28, 56, 58, 0]]);
      arc([[73, 0], [38, 34, 39, 104]], [[49, 100], [49, 46, 88, 0]]);
      arc([[103, 0], [60, 34, 58, 95]], [[68, 92], [71, 46, 118, 0]]);
      arc([[128, 6], [84, 42, 78, 90]], [[88, 92], [95, 54, 128, 24]]);
      arc([[128, 46], [106, 66, 100, 104]], [[109, 112], [114, 82, 128, 68]]);
      arc([[19, 146], [24, 192, 70, 192], [98, 190, 116, 168]], [[104, 170], [90, 182, 70, 182], [34, 180, 28, 150]]);
      arc([[33, 154], [42, 176, 72, 176], [100, 174, 122, 148]], [[110, 150], [92, 166, 72, 166], [50, 166, 42, 156]]);
      arc([[52, 158], [66, 162, 78, 159], [102, 154, 124, 126]], [[112, 128], [96, 146, 78, 150], [66, 152, 56, 152]]);
    });
    for (const s of [-1, 1]) {
      const X = (d) => 128 + s * d, cx = X(53), cy = 135;
      const eye = () => { path(g, [[X(22), 145], [X(32), 122, X(60), 119], [X(76), 118, X(88), 122], [X(82), 146, X(58), 151], [X(36), 153, X(22), 145]]); g.closePath(); };
      eye(); g.save(); g.fillStyle = '#58b6e6'; g.fill(); g.clip(); // tròng trắng màu xanh, vân rạn như thuỷ tinh vỡ
      for (const q of [[[26, 144], [34, 138], [30, 130]], [[34, 138], [40, 146]], [[74, 120], [76, 131], [86, 128]], [[76, 131], [70, 142], [78, 148]], [[70, 142], [62, 150]]]) line(g, '#1f5f9e', 1.3, ...q.map(([d, y]) => [X(d), y]));
      const ir = g.createRadialGradient(cx, cy + 3, 2, cx, cy, 17); ir.addColorStop(0, '#fff27a'); ir.addColorStop(0.6, '#ffc91e'); ir.addColorStop(1, '#e8820e');
      g.fillStyle = ir; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill(); g.strokeStyle = '#7a3208'; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = '#1c0f08'; g.font = 'bold 23px "Yu Mincho","MS Mincho","SimSun","Noto Serif CJK JP",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s < 0 ? '弦' : '参', cx, cy + 1);
      const sh = g.createLinearGradient(0, 118, 0, 130); sh.addColorStop(0, 'rgba(40,10,50,0.5)'); sh.addColorStop(1, 'rgba(40,10,50,0)'); g.fillStyle = sh; g.fillRect(X(53) - 40, 112, 80, 20);
      g.restore();
      const L = (c, ...q) => blob(g, c, ...q.map((p) => p.map((v, i) => i % 2 ? v : X(v))));
      L(DK, [17, 149], [30, 118, 60, 114], [78, 112, 98, 115], [84, 123, 60, 122], [36, 124, 17, 149]);                  // mi trên: viền sẫm rồi lớp hồng
      L(PK, [20, 145], [32, 118, 60, 115], [78, 113, 95, 115], [82, 121, 60, 120], [36, 122, 20, 145]);
      L(PK, [80, 119], [96, 110], [88, 121]); L(PK, [82, 122], [101, 118], [86, 127]); L(PK, [82, 127], [98, 128], [82, 132]); // lông mi đuôi mắt
      line(g, PK, 3.2, [X(22), 146], [X(38), 155, X(58), 152], [X(80), 148, X(87), 125]);                                  // mi dưới
      L(DK, [15, 122], [44, 106, 60, 98], [80, 92, 98, 94], [80, 97, 62, 104], [44, 113, 15, 122]);                        // lông mày xếch
      L(PK, [18, 120], [44, 106, 60, 99], [80, 93, 95, 94], [80, 96, 61, 102], [44, 111, 18, 120]);
    }
    line(g, 'rgba(60,40,70,0.55)', 2, [121, 160], [120, 170, 123, 176]);
    // nụ cười rộng: khoé nhếch cao, hàm răng trắng, răng nanh nhọn
    blob(g, '#4a0f22', [84, 194], [106, 206, 128, 206], [150, 206, 172, 194], [160, 232, 128, 234], [96, 232, 84, 194]);
    blob(g, '#fdfbf8', [89, 199], [108, 209, 128, 209], [148, 209, 167, 199], [155, 227, 128, 229], [101, 227, 89, 199]);
    line(g, 'rgba(90,60,80,0.6)', 1.5, [97, 214], [128, 224, 159, 214]);
    for (const s of [-1, 1]) { blob(g, '#ffffff', [128 + s * 29, 205], [128 + s * 17, 208], [128 + s * 23, 223]); line(g, '#6a3a50', 1.5, [128 + s * 29, 206], [128 + s * 23, 223], [128 + s * 17, 209]); line(g, '#2a0a18', 2.6, [128 + s * 42, 189], [128 + s * 48, 192, 128 + s * 44, 199]); }
    line(g, '#2a0a18', 2.8, [82, 193], [106, 207, 128, 207], [150, 207, 174, 193]);
    line(g, 'rgba(70,50,80,0.6)', 2.2, [119, 242], [128, 245, 137, 242]);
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
    line(g, '#5a2a28', 3.4, [104, 206], [128, 210, 158, 196]); // nhếch mép
    line(g, 'rgba(150,80,70,0.5)', 2.2, [156, 192], [162, 197, 159, 204]);
    line(g, '#b87a6a', 3.2, [140, 188], [146, 206, 143, 228]); // sẹo khoé môi
  },
  // Itachi: hai rãnh dài chạy từ khoé mắt xuống má
  crowcloak(g) { mirror((X) => line(g, 'rgba(100,60,62,0.85)', 3.2, [X(22), 146], [X(34), 172, X(56), 192])); },
  // Naruto: ba vạch râu cáo mỗi bên
  foxninja(g) { mirror((X) => { for (const [y, d] of [[158, -8], [175, 0], [192, 8]]) line(g, '#7a4a32', 3, [X(52), y], [X(104), y + d]); }); },
};
