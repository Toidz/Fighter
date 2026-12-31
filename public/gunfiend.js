// Quỷ Súng – dạng Z của Aki (dựng theo ảnh mẫu): quái vật kim loại xám khổng lồ, đầu dài nhọn như viên đạn có tâm ngắm ở mũi, vòng súng trên đầu,
// thân cơ bắp lộ xương sườn, chùm súng xoè sau lưng, hai cẳng tay bọc súng và nòng xoay, không chân: "váy" súng chúc nòng xuống đất cùng dây đạn.
// Mọi chi tiết trên cùng một khớp được gộp thành vài hình (theo màu) để nhẹ máy.
// fighter.gunHalo: vòng súng trên đầu · fighter.gunMouth: điểm trước mũi · fighter.gunBack: chỗ gọi tên lửa trên vai (heroes.js dùng)
import * as THREE from 'three';
import { put } from './gfx.js';
import { Kit as BaseKit, emit, taper, mat4 } from './sculpt.js';

const SK = '#8b8e95', SK2 = '#6a6d75', SK3 = '#a9acb3', GUN = '#4b4e56', GUN2 = '#33353c', MET = '#9ea2aa', BUL = '#a59a80', BLK = '#0c0c10';
const UP = new THREE.Vector3(0, 1, 0), both = (fn) => [-1, 1].forEach(fn);
// đặt vật có trục +y hướng theo d tại p, xoay thêm quanh trục góc tw
const aim = (p, d, s = 1, tw = 0) => { const q = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...d).normalize()); if (tw) q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, tw)); return new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(s, s, s)); };

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b), cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
// khối vuốt theo trục z: mỗi mặt cắt [z, tâm y, nửa rộng, cao trên, cao dưới]
function loft(secs, n = 20) {
  const pos = [], uv = [], idx = [];
  secs.forEach(([z, cy, w, u, d], i) => { for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); pos.push(s * w, cy + c * (c > 0 ? u : d), z); uv.push(j / n, i / secs.length); if (i < secs.length - 1 && j < n) { const k = i * (n + 1) + j; idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

class Kit extends BaseKit {
  s(col, r, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { return this.add(col, ball(r), mat4(x, y, z, rx, ry, rz, [sx, sy, sz])); }
  use(other, m) { for (const [c, l] of other.b) for (const g of l) this.add(c, g, m); return this; } // dán cả một món (súng…) vào chỗ m
  spike(col, p, d, h, r, n = 5) { const v = new THREE.Vector3(...d).normalize(); return this.add(col, cone(r, h, n), aim([p[0] + v.x * h / 2, p[1] + v.y * h / 2, p[2] + v.z * h / 2], d)); }
}
/* ---- các loại súng: trục +y là hướng nòng, gốc ở thân súng, dài ~1 đơn vị */
const GUNS = {
  ar(k) { // M4: ốp tay có rãnh, quai xách, băng đạn cong
    k.add(GUN, box(0.055, 0.26, 0.085), mat4(0, 0, 0)).add(GUN2, box(0.045, 0.2, 0.1), mat4(0, -0.27, -0.012)).add(GUN2, cyl(0.018, 0.018, 0.12), mat4(0, -0.15, 0.01));
    k.add(GUN2, cyl(0.036, 0.04, 0.24, 8), mat4(0, 0.25, 0.012)); for (let i = 0; i < 5; i++) k.add(MET, cyl(0.041, 0.041, 0.012, 8), mat4(0, 0.16 + i * 0.045, 0.012));
    k.add(MET, cyl(0.013, 0.013, 0.24, 7), mat4(0, 0.47, 0.012)).add(GUN2, cyl(0.02, 0.02, 0.06, 7), mat4(0, 0.59, 0.012)).add(GUN2, box(0.014, 0.02, 0.07), mat4(0, 0.41, 0.045));
    k.add(GUN2, box(0.036, 0.07, 0.15), mat4(0, 0.05, -0.1, 0.22)).add(GUN2, box(0.034, 0.05, 0.1), mat4(0, -0.09, -0.08, -0.3)).add(GUN, box(0.02, 0.2, 0.022), mat4(0, 0.02, 0.075)).add(GUN, box(0.02, 0.022, 0.04), mat4(0, 0.1, 0.055)).add(GUN, box(0.02, 0.022, 0.04), mat4(0, -0.07, 0.055));
  },
  ak(k) { // AK: báng gỗ xiên, băng đạn cong dài
    k.add(GUN, box(0.055, 0.28, 0.075), mat4(0, 0, 0)).add(SK2, box(0.045, 0.24, 0.085), mat4(0, -0.27, -0.03, -0.12)).add(SK2, box(0.052, 0.17, 0.06), mat4(0, 0.23, 0.005));
    k.add(MET, cyl(0.013, 0.013, 0.32, 7), mat4(0, 0.45, 0)).add(MET, cyl(0.012, 0.012, 0.2, 6), mat4(0, 0.36, 0.032)).add(GUN2, box(0.016, 0.02, 0.07), mat4(0, 0.55, 0.035)).add(GUN2, cyl(0.019, 0.016, 0.05, 7), mat4(0, 0.62, 0));
    for (let i = 0; i < 4; i++) k.add(GUN2, box(0.036, 0.075, 0.06), mat4(0, 0.06 + i * i * 0.012, -0.065 - i * 0.045, 0.1 + i * 0.16)); k.add(GUN2, box(0.034, 0.05, 0.09), mat4(0, -0.1, -0.07, -0.3));
  },
  long(k) { // súng trường / shotgun báng to
    k.add(GUN, box(0.06, 0.24, 0.08), mat4(0, 0, 0)).add(SK2, box(0.052, 0.12, 0.075), mat4(0, -0.17, -0.01, -0.1)).add(SK2, box(0.055, 0.2, 0.13), mat4(0, -0.31, -0.035, -0.1)).add(GUN2, box(0.058, 0.02, 0.135), mat4(0, -0.415, -0.047, -0.1));
    k.add(MET, cyl(0.02, 0.02, 0.48, 8), mat4(0, 0.34, 0.018)).add(GUN, cyl(0.022, 0.022, 0.36, 8), mat4(0, 0.28, -0.025)).add(GUN2, cyl(0.036, 0.036, 0.15, 8), mat4(0, 0.25, -0.022)).add(GUN2, cyl(0.027, 0.027, 0.05, 8), mat4(0, 0.57, 0.018));
    k.add(GUN2, cyl(0.026, 0.026, 0.2, 8), mat4(0, 0.02, 0.075)).add(MET, cyl(0.034, 0.034, 0.03, 8), mat4(0, 0.13, 0.075));
  },
  mini(k) { // nòng xoay 6 nòng
    k.add(GUN, cyl(0.075, 0.07, 0.2, 12), mat4(0, -0.08, 0)).add(GUN2, cyl(0.055, 0.07, 0.1, 12), mat4(0, -0.22, 0)).add(GUN2, box(0.09, 0.14, 0.07), mat4(0, -0.06, -0.09)); k.add(MET, cyl(0.08, 0.08, 0.025, 12), mat4(0, 0.03, 0));
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.add(MET, cyl(0.016, 0.016, 0.52, 7), mat4(Math.sin(a) * 0.043, 0.3, Math.cos(a) * 0.043)).add(BLK, cyl(0.009, 0.009, 0.01, 6), mat4(Math.sin(a) * 0.043, 0.562, Math.cos(a) * 0.043)); }
    for (const y of [0.16, 0.33, 0.5]) k.add(GUN, cyl(0.066, 0.066, 0.026, 12), mat4(0, y, 0)); k.add(GUN2, cyl(0.02, 0.02, 0.4, 6), mat4(0, 0.24, 0));
  },
  tube(k) { // ống phóng
    k.add(GUN, cyl(0.05, 0.05, 0.62, 12), mat4(0, 0.12, 0)).add(GUN2, cyl(0.062, 0.062, 0.05, 12), mat4(0, 0.42, 0)).add(BLK, cyl(0.04, 0.04, 0.01, 12), mat4(0, 0.446, 0)).add(GUN2, cyl(0.045, 0.062, 0.1, 12), mat4(0, -0.22, 0));
    for (const y of [0, 0.14, 0.28]) k.add(MET, cyl(0.054, 0.054, 0.018, 12), mat4(0, y, 0)); k.add(GUN2, box(0.03, 0.05, 0.1), mat4(0, 0.02, -0.08, -0.2)).add(GUN2, box(0.025, 0.16, 0.035), mat4(0, 0.1, 0.066));
  },
};
const guns = {};
const gun = (t) => guns[t] || (GUNS[t](guns[t] = new Kit()), guns[t]);

// dây đạn dọc đường cong: mỗi mắt một viên đạn nằm ngang; roll: xoay mặt dây
function belt(k, pts, w = 0.075, roll = 0) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), N = Math.max(6, Math.round(cv.getLength() / 0.027)), X = new THREE.Vector3(), Z = new THREE.Vector3(), o = new THREE.Matrix4();
  for (let i = 0; i <= N; i++) {
    const p = cv.getPointAt(i / N), t = cv.getTangentAt(i / N); Z.set(p.x * 1.0 + 0.0001, 0, p.z).normalize(); X.crossVectors(t, Z).normalize(); Z.crossVectors(X, t).normalize(); // mặt dây ngửa ra ngoài thân
    o.makeBasis(X, t, Z).setPosition(p); if (roll) o.multiply(new THREE.Matrix4().makeRotationY(roll));
    k.add(BUL, cyl(0.0105, 0.0105, w, 6), o.clone().multiply(mat4(0, 0, 0, 0, 0, Math.PI / 2))).add(BUL, cone(0.0105, 0.026, 6), o.clone().multiply(mat4(w / 2 + 0.013, 0, 0, 0, 0, -Math.PI / 2))).add(GUN2, box(w * 0.55, 0.017, 0.016), o.clone().multiply(mat4(-w * 0.08, 0, -0.008)));
  }
}
const sinew = (k, col, pts, r0, r1, seg = 8, rad = 5) => k.add(col, taper(pts, (t) => (r0 + (r1 - r0) * t) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12))) + 0.002, seg, rad));

/* ---- từng khớp */
function buildHead(k) { // gốc ở cổ, mũi hướng +z
  k.add(SK, loft([[-0.2, 0.0, 0.02, 0.02, 0.02], [-0.18, 0.0, 0.085, 0.075, 0.07], [-0.1, 0.02, 0.122, 0.115, 0.085], [0.0, 0.03, 0.135, 0.132, 0.075], [0.1, 0.028, 0.132, 0.125, 0.06], [0.2, 0.016, 0.115, 0.108, 0.05], [0.3, 0.002, 0.09, 0.086, 0.042], [0.39, -0.012, 0.062, 0.06, 0.034], [0.46, -0.022, 0.034, 0.034, 0.022], [0.5, -0.028, 0.012, 0.013, 0.01], [0.515, -0.03, 0.001, 0.001, 0.001]], 26));
  // đường gờ từ đỉnh sọ xuôi xuống hai bên mũi, tấm vảy chồng lớp phủ sau sọ
  both((s) => k.add(SK3, taper([[s * 0.125, 0.045, 0.02], [s * 0.128, 0.028, 0.13], [s * 0.098, 0.008, 0.27], [s * 0.045, -0.016, 0.42]], (t) => 0.011 * (1 - t * 0.75), 12, 6)));
  for (let r = 0; r < 6; r++) { const n = 7 - (r >> 1); for (let i = 0; i < n; i++) {
    const a = ((i + (r % 2 ? 0.5 : 0)) / (n - 0.5) - 0.5) * 2.7, z = 0.035 - r * 0.055, R = 0.128 - Math.max(0, r - 2) * 0.012, x = Math.sin(a) * R * 1.02, y = 0.03 + Math.cos(a) * R;
    k.add((i + r) % 2 ? SK2 : SK, cone(0.05, 0.13, 4), aim([x, y, z - 0.03], [Math.sin(a) * 0.36, Math.cos(a) * 0.36, -1]).multiply(mat4(0, 0, 0, 0, 0, 0, [1, 1, 0.42])));
  } }
  // hốc mắt tròn hai bên
  both((s) => { for (const [x, y, z, r] of [[0.121, 0.055, 0.1, 0.02], [0.114, 0.076, 0.15, 0.015], [0.118, 0.028, 0.155, 0.012]]) { const m = aim([s * x, y, z], [s, 0.45, 0.35]); k.add(SK2, new THREE.TorusGeometry(r, 0.0055, 6, 14), m.clone().multiply(mat4(0, 0.002, 0, Math.PI / 2))).add(BLK, ball(r * 0.86, 10, 8), m); } });
  // miệng: vòm họng đen, hai hàng răng nhọn, hàm dưới nhọn chúc xuống
  k.add(BLK, loft([[-0.08, -0.07, 0.07, 0.04, 0.05], [0.05, -0.06, 0.082, 0.03, 0.05], [0.16, -0.045, 0.06, 0.02, 0.03], [0.24, -0.04, 0.02, 0.01, 0.01]], 14));
  for (let i = 0; i < 9; i++) { const u = i / 8, z = -0.01 + u * 0.24, w = 0.094 - u * u * 0.05; both((s) => { k.spike(SK3, [s * w, -0.036, z], [-s * 0.12, -1, 0.1], 0.062 - u * 0.02, 0.0095); k.spike(SK3, [s * w * 0.82, -0.128 + u * 0.028, z * 0.82], [0, 1, 0.12], 0.05 - u * 0.014, 0.0085); }); }
  k.add(SK2, loft([[-0.12, -0.12, 0.05, 0.05, 0.04], [-0.02, -0.135, 0.088, 0.022, 0.035], [0.08, -0.135, 0.076, 0.018, 0.032], [0.16, -0.122, 0.045, 0.014, 0.026], [0.22, -0.106, 0.008, 0.006, 0.008]], 16));
  k.spike(SK2, [0, -0.145, 0.12], [0, -1, 0.35], 0.09, 0.024); both((s) => { k.spike(SK2, [s * 0.06, -0.14, 0.03], [s * 0.25, -1, 0.1], 0.07, 0.02); k.add(SK, taper([[s * 0.108, 0.0, -0.06], [s * 0.112, -0.07, -0.045], [s * 0.086, -0.132, 0.02]], (t) => 0.022 - t * 0.007, 8, 6)); });
  // cổ: bó gân căng từ hàm và gáy xuống
  for (let i = 0; i < 11; i++) { const a = -2.6 + i * 0.52; sinew(k, i % 2 ? SK2 : SK, [[Math.sin(a) * 0.075, -0.05, -0.08 + Math.cos(a) * 0.07], [Math.sin(a) * 0.08, -0.17, -0.09 + Math.cos(a) * 0.075], [Math.sin(a) * 0.15, -0.3, -0.07 + Math.cos(a) * 0.1]], 0.026, 0.022); }
  // tâm ngắm dựng ở mũi
  const c = [0, 0.0, 0.525]; k.add(SK3, new THREE.TorusGeometry(0.052, 0.0055, 6, 24), mat4(...c));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.add(SK3, box(0.0075, i ? 0.05 : 0.085, 0.0075), mat4(c[0] + Math.sin(a) * (i ? 0.047 : 0.062), c[1] + Math.cos(a) * (i ? 0.047 : 0.062), c[2], 0, 0, -a)); }
}
function buildHalo(k) { // hai tầng súng nối nhau thành vòng
  const T = ['ar', 'ak', 'long', 'ar', 'ak'];
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, up = i % 2 ? 0.03 : -0.012; k.use(gun(T[i % 5]), aim([Math.sin(a) * 0.2, up, Math.cos(a) * 0.2], [Math.cos(a) + Math.sin(a) * 0.22, (i % 3 - 1) * 0.16, -Math.sin(a) + Math.cos(a) * 0.22], 0.23, i * 1.7)); }
  k.add(GUN2, new THREE.TorusGeometry(0.2, 0.009, 6, 30), mat4(0, 0.008, 0, Math.PI / 2));
}
function buildTorso(k) {
  // lồng ngực và eo thon
  k.add(SK2, loft([[0, 0, 0.14, 0.105, 0.11], [0.1, 0, 0.145, 0.11, 0.115], [0.2, 0, 0.165, 0.125, 0.13], [0.32, 0, 0.2, 0.145, 0.155], [0.44, 0, 0.225, 0.15, 0.165], [0.54, 0, 0.215, 0.125, 0.15], [0.62, 0, 0.12, 0.085, 0.11], [0.66, 0, 0.02, 0.02, 0.02]], 22), new THREE.Matrix4().makeRotationX(-Math.PI / 2).multiply(mat4(0, 0, 0, 0, 0, Math.PI)));
  both((s) => {
    k.s(SK, 0.13, s * 0.2, 0.58, -0.03, 1.35, 0.62, 0.95, 0, 0, -s * 0.42);                                     // cơ thang
    k.s(SK, 0.13, s * 0.19, 0.36, -0.06, 0.72, 1.55, 0.95, 0, 0, s * 0.22);                                   // lưng xô
    sinew(k, SK3, [[s * 0.02, 0.555, 0.13], [s * 0.14, 0.595, 0.12], [s * 0.3, 0.62, 0.02]], 0.024, 0.026, 10, 6); // xương đòn
    for (let i = 0; i < 6; i++) sinew(k, i % 2 ? SK : SK3, [[s * (0.03 + i * 0.004), 0.525 - i * 0.012, 0.135], [s * (0.12 + i * 0.006), 0.53 - i * 0.028, 0.155 - i * 0.004], [s * 0.27, 0.56 - i * 0.04, 0.075]], 0.017, 0.012, 9, 5); // thớ ngực kéo về vai
    for (let r = 0; r < 7; r++) { // xương sườn lộ, đầu chĩa ra thành gai
      const y = 0.45 - r * 0.052, w = 0.215 - r * 0.011, z = 0.152 - Math.abs(r - 1) * 0.006;
      k.add(r % 2 ? SK3 : SK, taper([[s * 0.022, y + 0.012, z], [s * w * 0.48, y + 0.008, z + 0.016], [s * w * 0.9, y - 0.03, z - 0.055], [s * (w + 0.018), y - 0.012, 0.02], [s * w, y + 0.03, -0.075]], (t) => 0.0145 * (1 - 0.35 * t) + 0.002, 14, 6));
      k.spike(SK3, [s * (w * 0.93), y - 0.028, z - 0.05], [s * 0.85, 0.12, 0.75], 0.1 - r * 0.006, 0.013); if (r < 6) k.spike(SK2, [s * (w + 0.008), y - 0.02, 0.0], [s, 0.25, 0.12], 0.085, 0.013);
    }
    // bụng: từng thớ cơ dẹt đan xuống chữ V
    for (let r = 0; r < 5; r++) { k.s(r % 2 ? SK : SK3, 0.042, s * (0.038 - r * 0.003), 0.185 - r * 0.052, 0.125 - r * 0.004, 0.95, 0.66, 0.55, 0, 0, s * 0.25); sinew(k, r % 2 ? SK2 : SK, [[s * 0.15, 0.24 - r * 0.045, 0.06], [s * 0.11, 0.19 - r * 0.048, 0.105], [s * 0.055, 0.13 - r * 0.045, 0.118]], 0.016, 0.01, 7, 5); }
    // giáp vai: tấm thịt sần che vai (khớp vai ở ngoài), gai nhỏ
    for (let i = 0; i < 3; i++) k.spike(SK2, [s * (0.17 + i * 0.05), 0.655 - i * 0.02, -0.04], [s * 0.45, 1, -0.5], 0.1, 0.022);
  });
  k.add(SK3, taper([[0, 0.54, 0.135], [0, 0.42, 0.168], [0, 0.3, 0.16], [0, 0.2, 0.14]], (t) => 0.017 * (1 - t * 0.5), 10, 6)); // xương ức
  // sống lưng: đốt có gai chồng xuống tận hông
  for (let i = 0; i < 13; i++) { const y = 0.68 - i * 0.056, z = -0.17 + Math.abs(i - 5) * 0.006; k.add(SK3, box(0.07 - i * 0.001, 0.036, 0.05), mat4(0, y, z, 0.25)); k.spike(SK, [0, y, z - 0.02], [0, -0.55, -1], 0.085, 0.022, 4); both((s) => k.spike(SK2, [s * 0.03, y, z], [s, 0.05, -0.5], 0.085, 0.016, 4)); }
  // chùm súng xoè sau lưng: hai báng dựng lên sát gáy, còn lại chĩa nòng ra ngoài
  both((s) => {
    for (const [t, a, back, d, sc, flip] of [['long', 0.24, -0.35, 0.3, 0.86, 1], ['ar', 0.5, -0.55, 0.3, 0.72, 1], ['tube', 0.74, -0.75, 0.28, 0.6, 0], ['ak', 0.98, -0.5, 0.33, 0.78, 0], ['mini', 1.28, -0.65, 0.3, 0.72, 0], ['long', 1.56, -0.6, 0.27, 0.66, 0], ['mini', 1.86, -0.8, 0.25, 0.62, 0], ['ak', 2.25, -0.6, 0.24, 0.62, 0], ['tube', 0.05, -1.0, 0.2, 0.55, 0]]) {
      const dir = [s * Math.sin(a), Math.cos(a), back * 0.75], o = [s * (0.05 + Math.sin(a) * d * 0.62), 0.42 + Math.cos(a) * d * 0.7, -0.19 + back * 0.12]; k.use(gun(t), aim(o, flip ? dir.map((v) => -v) : dir, sc, s * 1.2 + a));
    }
    belt(k, [[s * 0.2, 0.62, -0.17], [s * 0.3, 0.55, -0.24], [s * 0.31, 0.3, -0.24], [s * 0.27, 0.02, -0.21], [s * 0.29, -0.12, -0.23]], 0.075); // dây đạn buông từ vai
  });
}
function buildUpper(k, s) {
  k.s(SK, 0.115, 0, 0.0, 0, 1.08, 1.05, 1.1); k.s(SK, 0.12, s * 0.015, -0.06, 0, 0.95, 1.25, 1.05); k.s(SK, 0.075, 0, -0.2, 0.03, 0.95, 1.6, 0.95); k.s(SK2, 0.07, 0, -0.2, -0.035, 0.95, 1.6, 0.9);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; sinew(k, i % 2 ? SK3 : SK2, [[Math.sin(a) * 0.07 + s * 0.02, 0.09, Math.cos(a) * 0.08], [Math.sin(a) * 0.125 + s * 0.012, -0.05, Math.cos(a) * 0.128], [Math.sin(a) * 0.066, -0.23, Math.cos(a) * 0.07]], 0.013, 0.012, 9, 5); }
  k.add(SK2, new THREE.TorusGeometry(0.02, 0.006, 6, 12), aim([s * 0.112, 0.02, 0.055], [s, 0.1, 0.4]).multiply(mat4(0, 0, 0, Math.PI / 2))); for (let i = 0; i < 3; i++) k.spike(SK3, [s * 0.09, 0.07 - i * 0.05, -0.05], [s * 1, 0.5, -0.8], 0.1, 0.02);
}
function buildFore(k, s) { // cẳng tay bọc súng, nòng chúc xuống quá bàn tay
  k.s(SK, 0.07, 0, -0.03, 0, 1, 0.95, 1); k.s(SK, 0.066, 0, -0.13, 0.005, 1, 1.75, 1.05); k.s(SK2, 0.046, 0, -0.28, 0, 1, 1.5, 1);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; sinew(k, i % 2 ? SK3 : SK2, [[Math.sin(a) * 0.05, 0.02, Math.cos(a) * 0.05], [Math.sin(a) * 0.076, -0.12, Math.cos(a) * 0.078], [Math.sin(a) * 0.042, -0.33, Math.cos(a) * 0.042]], 0.011, 0.009, 8, 5); }
  const D = [s * 0.06, -1, 0.02];
  k.use(gun('ar'), aim([s * 0.125, -0.1, 0.055], D, 0.86, s * 1.35)).use(gun('mini'), aim([s * 0.135, -0.2, -0.06], D, 0.86, 0.4)).use(gun('long'), aim([s * 0.05, -0.12, -0.125], [s * 0.02, -1, -0.05], 0.86, 2.6)).use(gun('ak'), aim([s * 0.205, -0.06, -0.015], [s * 0.12, -1, 0], 0.72, s * 1.57));
  for (const y of [-0.08, -0.24]) k.add(GUN2, new THREE.TorusGeometry(0.105, 0.012, 6, 18), mat4(s * 0.065, y, -0.02, Math.PI / 2, 0, 0, [1.15, 1.05, 1]));
  belt(k, [[s * 0.16, -0.02, 0.07], [s * 0.06, -0.1, 0.12], [-s * 0.05, -0.18, 0.08], [-s * 0.06, -0.24, -0.02]], 0.06);
}
function buildHand(k, s) { // vuốt dài, xương xẩu
  k.s(SK, 0.05, 0, -0.03, 0, 0.85, 1.15, 1.15);
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.03, l = 1 - Math.abs(i - 1.4) * 0.1; k.add(SK, taper([[0, -0.055, z], [s * 0.028, -0.1 * l, z * 1.35], [s * 0.012, -0.15 * l, z * 1.55], [-s * 0.022, -0.2 * l, z * 1.6]], (t) => 0.0155 * Math.pow(1 - t, 0.55) + 0.001, 10, 6)); k.s(SK3, 0.0165, s * 0.027, -0.1 * l, z * 1.35); }
  k.add(SK, taper([[-s * 0.01, -0.02, 0.05], [-s * 0.03, -0.07, 0.088], [-s * 0.045, -0.13, 0.085]], (t) => 0.0165 * Math.pow(1 - t, 0.55) + 0.001, 8, 6));
}
function buildSkirt(k) { // gốc ở hông (y = 0), đất ở y = -0.95
  // lõi tối loe dần để không nhìn xuyên, xương chậu chữ V
  k.add(GUN2, cyl(0.12, 0.27, 0.86, 16), mat4(0, -0.47, -0.01)); k.add(SK2, cyl(0.15, 0.17, 0.12, 18), mat4(0, -0.02, 0, 0, 0, 0, [1, 1, 0.8]));
  k.add(SK, cone(0.1, 0.24, 5), mat4(0, -0.1, 0.09, Math.PI + 0.12, 0, 0, [1, 1, 0.45])); both((s) => { k.s(SK, 0.085, s * 0.12, -0.02, 0.05, 1, 0.8, 0.8, 0, 0, s * 0.5); k.spike(SK2, [s * 0.16, 0.0, 0.03], [s, 0.6, 0.3], 0.1, 0.022); k.spike(SK2, [s * 0.14, 0.02, -0.08], [s * 0.8, 0.7, -0.6], 0.1, 0.022); });
  const T = ['ar', 'long', 'ak', 'tube', 'mini', 'ar', 'ak', 'long'];
  for (let i = 0; i < 13; i++) { // tầng trên
    const a = (i + 0.5) / 13 * 6.283, S = Math.sin(a), C = Math.cos(a), r = 0.165 + (i % 3) * 0.012; k.use(gun(T[(i * 3) % 8]), aim([S * r * 1.05, -0.26 - (i % 4) * 0.03, C * r * 0.95], [S * 0.3, -1, C * 0.3], 0.62, a + i));
  }
  for (let i = 0; i < 17; i++) { // tầng dưới loe rộng, nòng chạm đất
    const a = i / 17 * 6.283, S = Math.sin(a), C = Math.cos(a), out = i % 3 === 0 ? 0.62 : 0.36 + (i % 2) * 0.1, sc = i % 3 === 0 ? 0.74 : 0.64, dl = Math.hypot(out, 1), tip = 0.6 * sc / dl, y = -0.94 + tip, r = 0.25 + (i % 3 === 0 ? 0.03 : 0); k.use(gun(T[(i * 5 + 1) % 8]), aim([S * r, y, C * r], [S * out, -1, C * out], sc, a * 2 + i));
  }
  // ống cáp lượn giữa các khẩu súng
  for (let i = 0; i < 9; i++) { const a = (i + 0.3) / 9 * 6.283, b = a + (i % 2 ? 0.45 : -0.4), S = Math.sin, C = Math.cos; k.add(i % 2 ? SK2 : GUN, taper([[S(a) * 0.15, -0.05, C(a) * 0.13], [S(a) * 0.235, -0.24, C(a) * 0.22], [S(b) * 0.25, -0.46, C(b) * 0.24], [S(a) * 0.32, -0.7, C(a) * 0.3], [S(b) * 0.4, -0.93, C(b) * 0.38]], (t) => 0.017 - t * 0.006, 16, 6)); }
  // dây đạn: hai dải trước, hai vòng lớn bên hông, hai dải sau
  belt(k, [[-0.02, -0.13, 0.17], [-0.035, -0.36, 0.25], [-0.02, -0.6, 0.31], [-0.05, -0.9, 0.38]], 0.07); belt(k, [[0.07, -0.08, 0.16], [0.16, -0.3, 0.25], [0.12, -0.55, 0.31], [0.2, -0.88, 0.38]], 0.07);
  both((s) => { belt(k, [[s * 0.15, -0.05, 0.1], [s * 0.3, -0.2, 0.16], [s * 0.39, -0.45, 0.1], [s * 0.35, -0.68, 0.0], [s * 0.42, -0.92, -0.06]], 0.075); belt(k, [[s * 0.06, -0.04, -0.15], [s * 0.1, -0.35, -0.27], [s * 0.05, -0.65, -0.33], [s * 0.16, -0.93, -0.45]], 0.075); });
  // hộp đạn đeo hông
  both((s) => { for (const [x, z, ry] of [[0.2, -0.1, 0.5], [0.2, 0.08, -0.35]]) { const m = mat4(s * x, -0.1, z, 0, s * ry, s * 0.16); k.add(GUN, box(0.085, 0.13, 0.14), m).add(MET, box(0.092, 0.02, 0.148), m.clone().multiply(mat4(0, 0.056, 0))).add(GUN2, box(0.02, 0.03, 0.05), m.clone().multiply(mat4(s * 0.05, 0.02, 0))); } });
}

export function dressGunFiend(k) {
  const { tp, body } = k, F = k.fighter;
  F.noShield = true; F.hideW = true; // súng mọc sẵn trên người
  for (const c of [...body.children]) if (c.isMesh) c.visible = false; for (const c of [...tp.children]) if (c.isMesh) c.visible = false; // bỏ thân người mặc định
  F.head.children[0].visible = false;
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
    for (const g of [a.sh, a.el, a.hand]) for (const c of [...g.children]) if (c.isMesh) c.visible = false;
    a.sh.position.set(s * 0.335, 0.55, -0.01); a.el.position.y = -0.33; a.hand.position.y = -0.35;
    const q = s > 0 ? 'L' : 'R'; emit(a.sh, 'up' + q, (b) => buildUpper(b, s), 0.004, null, Kit); emit(a.el, 'fo' + q, (b) => buildFore(b, s), 0.0032, null, Kit); emit(a.hand, 'ha' + q, (b) => buildHand(b, s), 0.004, null, Kit);
  }
  for (const lg of [k.LL, k.LR]) lg.hip.visible = false;
  emit(tp, 'torso', buildTorso, 0.0036, null, Kit); emit(body, 'skirt', buildSkirt, 0.0032, null, Kit);
  const hd = put(k.hh, new THREE.Group(), 0, 0.06, 0.12); hd.scale.setScalar(1.45); emit(hd, 'head', buildHead, 0.003, null, Kit);
  F.gunMouth = put(hd, new THREE.Object3D(), 0, 0, 0.56); F.gunBack = put(tp, new THREE.Object3D(), 0, 1.35, -0.2);
  const halo = F.gunHalo = put(hd, new THREE.Group(), 0, 0.26, -0.03); const spin = put(halo, new THREE.Group(), 0, 0, 0); emit(spin, 'halo', buildHalo, 0.0025, null, Kit);
  F.sways = [{ g: halo, amp: 0.1, ph: 0 }];
  F.idleOv = [0.05, 0.4, -0.35, 0, 0.05, 0, 0.05, 0.4, -0.35]; // hai tay dang nặng
  F.big = { tag: 5.2, up: 7.6, back: 13, side: 8 }; // cao khoảng 10 m
}
