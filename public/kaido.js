// Mô hình Kaido – Bách Thú Kaido (theo ảnh mẫu): sừng, thân hình, hình xăm vảy rồng, áo choàng lông, đai dây thừng và chùy Hassaikai.
import * as THREE from 'three';
import { M, G, geo, put, toon, outlined, canvasTex } from './gfx.js';
import { merge, taper } from './sculpt.js';

const SK = '#dda37e', SK2 = '#c4865f', NV = '#2f2f52', NV2 = '#1f1f3a', PU = '#5f3d80', CR = '#8a2a4c', GD = '#a8924a', BK = '#1a181e', TR = '#45454c', BT = '#2b2224', WH = '#ece8df';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// gộp nhiều gai / lọn lông thành một hình: list = [gốc, hướng, dài, bán kính]
function spikesGeo(key, list, seg = 5, tuft = 0) { // tuft: lọn lông gốc tròn thay cho nón
  return geo('kd' + key, () => merge(list().map(([p, d, len, r]) => {
    const g = tuft ? new THREE.LatheGeometry([[0, -0.12], [0.75, -0.04], [1, 0.16], [0.82, 0.45], [0.45, 0.75], [0, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * len)), seg) : new THREE.ConeGeometry(r, len, seg).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...d).normalize())); g.translate(...p); return g;
  })));
}
const tex = {};
const texOf = (key, fn) => tex[key] || (tex[key] = fn());
const texMat = (key, fn, o = {}) => texOf('m' + key, () => { const m = toon('#ffffff').clone(); m.map = texOf(key, fn); Object.assign(m, o); return m; });
// vảy rồng đỏ cam xếp lớp
const scaleTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = '#6e1c16'; g.fillRect(0, 0, 128, 128);
  for (let j = 5; j >= -1; j--) for (let i = -1; i < 5; i++) {
    const x = i * 32 + (j & 1 ? 16 : 0), y = j * 25.6;
    for (const [r, c] of [[18, '#6e1c16'], [15.5, '#c2432a'], [10, '#dc6a3a']]) { g.fillStyle = c; g.beginPath(); g.arc(x + 16, y + 6, r, 0, 7); g.fill(); }
  }
}, 1);
// đầu lâu trắng trên cẳng tay
const skullTex = () => canvasTex(128, 160, (g) => {
  g.fillStyle = '#e9eaf0'; g.beginPath(); g.ellipse(64, 62, 46, 50, 0, 0, 7); g.fill(); g.fillRect(36, 92, 56, 46);
  g.fillStyle = '#4a3a44'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 20, 66, 13, 16, s * 0.25, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(64, 82); g.lineTo(55, 100); g.lineTo(73, 100); g.fill();
  for (let i = 0; i < 6; i++) g.fillRect(38 + i * 10, 112, 2.5, 26); g.fillRect(36, 124, 56, 2.5);
});
// áo choàng lông xanh than: các lọn lông xếp lớp, mép tơi tả (phần trống trong suốt)
const furTex = () => canvasTex(320, 512, (g, w) => {
  let n = 5; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let y = 430; y >= -40; y -= 24) for (let x = 22; x <= w - 22; x += 17) {
    const k = (x - w / 2) / (w / 2), tilt = k * 0.35 + (rnd() - 0.5) * 0.3, L = 62 + rnd() * 24, cx = x + (rnd() - 0.5) * 10;
    g.save(); g.translate(cx, y); g.rotate(-tilt); g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(-13, L * 0.5, 1, L); g.quadraticCurveTo(13, L * 0.5, 11, 0); g.closePath();
    g.fillStyle = ['#2b2b4e', '#35355e', '#232342'][(rnd() * 3) | 0]; g.fill(); g.strokeStyle = '#15152a'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(120,120,176,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-3, 8); g.lineTo(-1, L * 0.6); g.stroke(); g.restore();
  }
});

/* ---------------------------------------------------------------- Đầu */
// hai sừng trâu màu ngà: mọc ngang từ thái dương, vòng ra ngoài rồi vút thẳng lên; gốc có khía
export function kaidoHorns(hh) {
  for (const s of [-1, 1]) {
    const pts = [[0.17, 0.15, 0.05], [0.36, 0.14, 0.07], [0.57, 0.2, 0.08], [0.665, 0.38, 0.06], [0.59, 0.6, 0.03], [0.5, 0.78, 0.01], [0.475, 0.99, 0.0]].map(([x, y, z]) => [s * x, y, z]);
    const rf = (t) => 0.08 * Math.pow(1 - t, 0.62) + 0.006;
    hh.add(outlined(put(new THREE.Group(), new THREE.Mesh(geo('kdHorn' + s, () => taper(pts, rf, 26, 12)), toon('#d9cfb9')), 0, 0, 0), 1.03));
    const rings = geo('kdHornR' + s, () => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), L = []; for (let i = 0; i < 9; i++) { const u = 0.12 + i * 0.034, t = new THREE.TorusGeometry(rf(u) * 1.0, 0.0045, 4, 18, 3.6); t.rotateZ(-3.3); t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), cv.getTangentAt(u))); const c = cv.getPointAt(u); t.translate(c.x, c.y, c.z); L.push(t); } return merge(L); });
    hh.add(new THREE.Mesh(rings, new THREE.MeshBasicMaterial({ color: '#8f8068' })));
  }
}

/* ---------------------------------------------------------------- Thân */
export function dressKaido(k) {
  const tp = k.tp, body = k.body, F = k.fighter;
  const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = { outline: true, ot: 1.04 }) => put(par, M(g, c, o), x, y, z, rx, ry, rz);
  const T = (par, g, m, x, y, z, ol = 1.03) => { const q = new THREE.Mesh(g, m); q.castShadow = true; put(par, q, x, y, z); if (ol) outlined(q, ol); return q; };
  const scales = texMat('scale', scaleTex);
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) a.sh.position.x = s * 0.365; // vai rộng, chân đứng dạng
  for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) lg.hip.position.x = s * 0.15;
  // cổ bạnh, thân khổng lồ
  P(tp, G.cyl(0.1, 0.16, 0.16, 14), SK, 0, 0.62, -0.005);
  P(tp, G.cyl(0.33, 0.215, 0.54, 20), SK, 0, 0.29, 0).scale.z = 0.64;
  P(tp, G.sph(0.2, 20, 12), SK, 0, 0.555, 0.005).scale.set(1.5, 0.42, 0.98); // xương đòn
  for (const s of [-1, 1]) {
    P(tp, G.sph(0.1, 14, 10), SK, s * 0.19, 0.6, -0.02).scale.set(1.6, 0.72, 0.95);                                          // cơ cầu vai
    P(tp, G.sph(0.14, 18, 12), SK, s * 0.13, 0.455, 0.135, 0, 0, s * 0.12, { outline: true, ot: 1.025 }).scale.set(1.28, 0.8, 0.58); // ngực
    P(tp, G.sph(0.13, 14, 10), SK, s * 0.235, 0.35, -0.02).scale.set(0.66, 1.35, 1);                                               // lưng xô
    P(tp, G.sph(0.009, 8, 6), '#a8644a', s * 0.175, 0.422, 0.208, 0, 0, 0, { outline: false });
    for (let r = 0; r < 4; r++) P(tp, G.sph(0.045, 12, 8), r % 2 ? SK : SK2, s * 0.05, 0.075 + r * 0.072, 0.134 + r * 0.008, 0, 0, 0, { outline: true, ot: 1.05 }).scale.set(1.15, 0.82, 0.5); // tám múi
    for (let r = 0; r < 3; r++) P(tp, G.sph(0.04, 10, 8), SK2, s * (0.148 + r * 0.012), 0.12 + r * 0.075, 0.098, 0, s * 0.5, s * 0.5, { outline: true, ot: 1.05 }).scale.set(1.2, 0.6, 0.5); // cơ liên sườn
  }
  // hình xăm vảy rồng phủ nửa ngoài ngực trái
  const pec = T(tp, G.sph(0.125, 18, 12), scales, 0.198, 0.48, 0.125, 0); pec.scale.set(1.02, 0.84, 0.66); pec.rotation.z = 0.12;
  const trap = T(tp, G.sph(0.1, 14, 10), scales, 0.255, 0.597, 0.0, 0); trap.scale.set(1.18, 0.8, 1.05);
  // sẹo chữ X bên phải bụng
  const at = (a, y, r = 0.252) => { const q = r - (0.34 - y) * 0.14; return V(Math.sin(a) * q, y, Math.cos(a) * q * 0.7 + 0.012); };
  for (const [i, w, pts] of [[0, 0.011, [at(-1.2, 0.33), at(-0.9, 0.3), at(-0.68, 0.24), at(-0.62, 0.17), at(-0.78, 0.09)]], [1, 0.008, [at(-1.05, 0.2), at(-0.8, 0.22), at(-0.55, 0.26, 0.27), at(-0.36, 0.28, 0.285)]], [2, 0.006, [at(-1.05, 0.37), at(-0.85, 0.35), at(-0.7, 0.36, 0.28)]]])
    P(tp, geo('kdScar' + i, () => taper(pts.map((p) => [p.x, p.y, p.z]), (t) => w * (0.25 + Math.sin(Math.PI * t) * 0.95), 14, 6)), '#a84c3c', 0, 0, 0, 0, 0, 0, { outline: false, cast: false });
  // tay to; tay trái phủ vảy rồng, đầu lâu ở cẳng tay
  for (const a of [k.L, k.R]) {
    const L = a === k.L, S = (par, r, x, y, z, sx, sy, sz) => { const g = G.sph(r, 14, 10), q = L ? T(par, g, scales, x, y, z, 1.03) : P(par, g, SK, x, y, z); q.scale.set(sx, sy, sz); return q; };
    S(a.sh, 0.128, 0, -0.01, 0, 1.08, 1.02, 1.08); S(a.sh, 0.1, 0, -0.16, 0.015, 1.02, 1.42, 1.06);
    P(a.el, G.sph(0.08, 14, 10), SK, 0, -0.1, 0.005).scale.set(1.08, 1.6, 1.08);
    if (L) {
      const q = T(a.el, G.sph(0.081, 14, 10), scales, 0, -0.055, 0.005, 0); q.scale.set(1.08, 1.25, 1.08);
      const sk = new THREE.Mesh(geo('kdSkull', () => new THREE.SphereGeometry(0.088, 14, 12, 0.95, 1.5, 0.95, 1.25)), new THREE.MeshToonMaterial({ map: texOf('skull', skullTex), transparent: true, depthWrite: false })); put(a.el, sk, 0.004, -0.115, 0.004).scale.set(1.1, 1.5, 1.1);
    }
    P(a.el, G.cyl(0.075, 0.072, 0.075, 16), BK, 0, -0.225, 0);                                                                  // vòng da đen gai vàng
    P(a.el, spikesGeo('wrist', () => Array.from({ length: 7 }, (_, i) => { const q = i / 7 * 6.283; return [[Math.sin(q) * 0.07, 0, Math.cos(q) * 0.07], [Math.sin(q), 0, Math.cos(q)], 0.06, 0.018]; }), 6), '#c2a548', 0, -0.225, 0, 0, 0, 0, { outline: true, ot: 1.06 });
    P(a.hand, G.sph(0.074, 12, 9), SK, 0, 0.005, 0).scale.set(1, 1.05, 1.08);
  }
  // quần sẫm phồng túm dưới gối, bốt đen cao
  for (const [i, lg] of [k.LL, k.LR].entries()) {
    P(lg.hip, G.sph(0.135, 16, 12), TR, 0, -0.17, 0).scale.set(1.02, 1.75, 1.05);
    P(lg.hip, G.cyl(0.128, 0.134, 0.24, 16), TR, 0, -0.29, 0.002);
    P(lg.knee, G.sph(0.132, 16, 12), TR, 0, -0.03, 0.005).scale.set(1.04, 1.12, 1.08);
    P(lg.knee, G.cyl(0.115, 0.082, 0.08, 14), '#36363c', 0, -0.15, 0);
    P(lg.knee, G.cyl(0.086, 0.078, 0.26, 14), BT, 0, -0.3, 0); P(lg.knee, G.cyl(0.092, 0.092, 0.03, 14), '#3a2e30', 0, -0.185, 0);
    P(lg.knee, G.sph(0.085, 12, 9), BT, 0, -0.44, 0.07).scale.set(1, 0.62, 1.75); P(lg.knee, G.box(0.165, 0.03, 0.31), '#141014', 0, -0.478, 0.06);
    const s = i ? -1 : 1; for (const [x, y, r] of [[0.05, -0.26, 0.4], [-0.02, -0.33, -0.3], [0.06, -0.12, 0.25]]) P(lg.hip, geo('kdFold', () => taper([[-0.05, 0.02, 0], [0, 0, 0.012], [0.055, 0.03, 0]], (t) => 0.007 * Math.sin(Math.PI * t) + 0.001, 8, 5)), '#2c2c32', s * x, y, 0.135, 0, 0, s * r, { outline: false, cast: false });
  }
  // vải tím quấn hông (phía sau dài hơn), vạt đỏ rượu xếp nếp phía trước
  P(body, geo('kdSash', () => { const g = new THREE.CylinderGeometry(0.215, 0.3, 0.3, 30, 4, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), u = (0.15 - p.getY(i)) / 0.3, fr = Math.max(0, Math.cos(a)), w = 1 + Math.sin(a * 9) * 0.04 * u; p.setXYZ(i, x * w, p.getY(i) * (1 - fr * 0.45) + fr * 0.07 - u * 0.09 * Math.max(0, -Math.cos(a)), z * w * 0.86); } g.computeVertexNormals(); return g; }), PU, 0, -0.1, 0, 0, 0, 0, { outline: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) for (const [y, r, c] of [[-0.02, 0.1, '#6b478e'], [-0.085, 0.085, PU], [-0.145, 0.065, '#533573']]) P(body, G.sph(r, 14, 10), c, s * 0.2, y, 0.07, 0, 0, s * 0.45).scale.set(0.95, 0.5, 1.05); // nếp vải xếp hai bên
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.027; P(body, G.box(0.027, 0.23, 0.03), i % 2 ? CR : '#6e1c3a', x, -0.13, 0.212 - Math.abs(i - 4) * 0.006, -0.1, 0, 0, { outline: true, ot: 1.03 }); }
  P(body, G.cyl(0.21, 0.215, 0.045, 24), '#7a6a34', 0, -0.012, 0.012).scale.z = 0.86;
  // đai dây thừng trắng xoắn, hai dải giấy ngoằn ngoèo
  for (const j of [0, 1]) P(body, geo('kdRope' + j, () => { const pts = []; for (let i = 0; i < 96; i++) { const a = i / 96 * 6.283, q = a * 12 + j * Math.PI, r = 0.222 + Math.cos(q) * 0.026; pts.push(V(Math.sin(a) * r, Math.sin(q) * 0.026, Math.cos(a) * r * 0.84)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 192, 0.036, 7, true); }), j ? WH : '#d2ccc0', 0, 0.05, 0.004, 0, 0, 0, { outline: true, ot: 1.02 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const g = geo('kdShide', () => { const q = new THREE.BoxGeometry(0.05, 0.062, 0.008), p = q.attributes.position; for (let v = 0; v < p.count; v++) p.setY(v, p.getY(v) + p.getX(v) * 0.75); q.computeVertexNormals(); return q; }); const m = P(body, g, '#f6f4ee', s * 0.085 + (i % 2 ? 0.02 : -0.02), -0.035 - i * 0.056, 0.248 + i * 0.006, -0.08, 0, 0, { outline: true, ot: 1.08 }); if (i % 2) m.scale.x = -1; m.material = toon('#f6f4ee', { side: THREE.DoubleSide }); }
  // xích đồng rủ hai bên hông
  for (const s of [-1, 1]) P(body, geo('kdChain' + s, () => { const cv = new THREE.CatmullRomCurve3([[0.12, -0.03, 0.235], [0.17, -0.17, 0.25], [0.265, -0.23, 0.17], [0.325, -0.18, 0.04], [0.29, -0.05, -0.06]].map(([x, y, z]) => V(s * x, y, z))), L = []; for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13, t = new THREE.TorusGeometry(0.026, 0.0085, 6, 12); t.scale(0.75, 1.25, 1); t.rotateY(i % 2 ? 1.571 : 0); t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), cv.getTangentAt(u))); const c = cv.getPointAt(u); t.translate(c.x, c.y, c.z); L.push(t); } return merge(L); }), GD, 0, 0, 0, 0, 0, 0, { outline: true, ot: 1.01 });
  // cổ lông dày quanh vai, sau lưng chụm thành hình chữ V
  const fur = (odd) => () => {
    const L = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i <= 26; i++) {
      if (((i + j) & 1) !== odd) continue; const a = (i / 26 - 0.5) * 4.9, sa = Math.sin(a), ca = Math.cos(a), fr = Math.max(0, -ca), rr = 0.23 + j * 0.062, wob = Math.sin(i * 2.3 + j * 1.7);
      L.push([[sa * (rr + 0.05), 0.715 - j * 0.045 - fr * 0.06, -ca * (rr * 0.68) - 0.03], [sa * 0.9, -0.5 - j * 0.22 + wob * 0.12, -ca * 0.75], 0.18 + wob * 0.03, 0.05]);
    }
    for (let j = 0; j < 5; j++) for (let i = -4; i <= 4; i++) { const w = 1 - j * 0.19; if (((i + j) & 1) === odd && Math.abs(i) <= 4.4 * w) L.push([[i * 0.08, 0.56 - j * 0.095, -0.215 - (4 - Math.abs(i)) * 0.008], [i * 0.08, -1, -0.35], 0.21, 0.056]); }
    return L;
  };
  P(tp, spikesGeo('furA', fur(0), 7, 1), NV, 0, 0, 0, 0, 0, 0, { outline: true, ot: 1.012 }); P(tp, spikesGeo('furB', fur(1), 7, 1), NV2, 0, 0, 0, 0, 0, 0, { outline: true, ot: 1.012 });
  // áo choàng lông dài tới cổ chân (character.js cập nhật từng khung hình)
  const h = 1.42, g = new THREE.PlaneGeometry(1.08, h, 12, 14); g.translate(0, -h / 2, 0);
  for (let i = 0, p = g.attributes.position; i < p.count; i++) { const u = Math.min(1, -p.getY(i) / h * 3.2); p.setX(i, p.getX(i) * (0.58 + 0.42 * Math.sin(u * 1.571))); p.setY(i, p.getY(i) - Math.abs(p.getX(i)) * 0.22 * (1 - u)); } // ôm vai
  const cape = new THREE.Mesh(g, texMat('fur', furTex, { side: THREE.DoubleSide, alphaTest: 0.5 })); cape.castShadow = true; cape.frustumCulled = false; put(tp, cape, 0, 0.63, -0.245);
  F.cape = { mesh: cape, h, lift: 0, base: Float32Array.from(g.attributes.position.array) };
}

/* ---------------------------------------------------------------- Chùy Hassaikai */
// thân đen thuôn to dần về đầu tròn, gai sắt nhiều hàng, chuôi có vòng tròn
export function kaidoClub(g) {
  const DK = '#26272f', prof = [[0.036, 0.3], [0.05, 0.5], [0.09, 0.78], [0.125, 1.05], [0.148, 1.3], [0.15, 1.42], [0.128, 1.52], [0.075, 1.585], [0, 1.6]];
  const rAt = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0; };
  const P = (gm, c, x, y, z, rx = 0, o = { outline: true, ot: 1.04 }) => put(g, M(gm, c, o), x, y, z, rx, 0, 0);
  P(G.cyl(0.036, 0.034, 0.62, 12), '#17171c', 0, 0, 0); P(G.tor(0.062, 0.02, 18), '#3c3e48', 0, -0.37, 0);
  for (const y of [-0.29, 0.29]) P(G.cyl(0.048, 0.048, 0.045, 14), '#3c3e48', 0, y, 0);
  P(geo('kdClub', () => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20)), DK, 0, 0, 0, 0, { outline: true, ot: 1.025 });
  P(spikesGeo('club', () => { const L = []; for (const [j, y] of [0.72, 0.9, 1.08, 1.26, 1.43].entries()) { const n = 6 + (j > 1 ? 1 : 0); for (let i = 0; i < n; i++) { const a = (i + (j & 1) * 0.5) / n * 6.283, r = rAt(y) - 0.012; L.push([[Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a), 0.12, Math.cos(a)], 0.105, 0.036]); } } for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; L.push([[Math.sin(a) * 0.06, 1.56, Math.cos(a) * 0.06], [Math.sin(a) * 0.6, 1, Math.cos(a) * 0.6], 0.1, 0.034]); } return L; }, 6), '#5b5e6c', 0, 0, 0, 0, { outline: true, ot: 1.02 });
}
