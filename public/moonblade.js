// Huyền Nguyệt – kiếm sĩ sáu mắt (dựng theo ảnh mẫu): tóc đen viền đỏ buộc cao, sáu mắt vàng tròng đỏ, vệt lửa trên mặt,
// kimono tím mảng đen + hakama đen + đai trắng, vỏ kiếm thịt đỏ bên hông; phím R / dạng quỷ: cởi áo để trần thân trên.
// Kiếm: lưỡi thịt hồng tím đầy mắt vàng, sống đen, ba nhánh cong, chắn tay tím, chuôi đen nạm vàng.
import * as THREE from 'three';
import { M, G, geo, put, toon, outlined, outlineMat, canvasTex, mergeStatic } from './gfx.js';
import { merge, taper } from './sculpt.js';

const BLACK = '#17101a', RED = '#c0243e', V3 = (a) => new THREE.Vector3(...a);
const part = (mat, g, out) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; if (out) { const o = new THREE.Mesh(out, outlineMat); o.userData.outline = true; m.add(o); } return m; };

/* ---------------------------------------------------------------- Tóc */
// một lọn dẹt men theo các điểm pts: thân đen, mép và ngọn đỏ. barbs: [vị trí u, [hướng x, y, z], dài, rộng] – móc nhọn tách ra khỏi lọn
function strand(out, pts, w, { th = 0.42, cz = -0.02, rim = 0.0065, seg = 14, barbs = [] } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(V3)), K = 6;
  const tube = (half, nk) => {
    const pos = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, q = curve.getPoint(u), tan = curve.getTangent(u), nor = new THREE.Vector3(q.x, Math.max(0, q.y), q.z - cz);
      nor.addScaledVector(tan, -nor.dot(tan)); if (nor.lengthSq() < 1e-6) nor.set(0, 0, 1); nor.normalize();
      const side = new THREE.Vector3().crossVectors(tan, nor), h = Math.max(0.0008, half(u));
      for (let k = 0; k < K; k++) { const a = (k / K) * Math.PI * 2, v = q.clone().addScaledVector(side, Math.cos(a) * h).addScaledVector(nor, Math.sin(a) * h * nk); pos.push(v.x, v.y, v.z); }
      if (i < seg) for (let k = 0; k < K; k++) { const x = i * K + k, y = i * K + (k + 1) % K; idx.push(x, y, x + K, y, y + K, x + K); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // pháp tuyến phải hướng ra ngoài lọn tóc
    const c = curve.getPoint(0.5), at = Math.round(seg / 2) * K, n = g.attributes.normal; let s = 0;
    for (let k = 0; k < K; k++) s += (pos[(at + k) * 3] - c.x) * n.getX(at + k) + (pos[(at + k) * 3 + 1] - c.y) * n.getY(at + k) + (pos[(at + k) * 3 + 2] - c.z) * n.getZ(at + k);
    if (s < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    return g;
  };
  const prof = (u) => Math.min(1, 0.5 + u * 2) * Math.max(0, 1 - Math.pow(Math.min(1, u), 2.3));
  out.blk.push(tube((u) => (w / 2) * prof(u / 0.92), th));
  out.red.push(tube((u) => (w / 2 + rim * Math.min(1, u * 5)) * prof(u), th * 0.62));
  for (const [u, d, len, bw] of barbs) {
    const p = curve.getPoint(u), t = curve.getTangent(u), D = V3(d).normalize(), at = (a, b) => p.clone().addScaledVector(t, len * a).addScaledVector(D, len * b).toArray();
    strand(out, [p.toArray(), at(0.5, 0.22), at(0.85, 0.6), at(0.95, 1.15)], bw * 1.25, { th, cz, rim: rim * 0.85, seg: 8 });
  }
}
const hairCache = {};
function hairMeshes(key, build) {
  const h = hairCache[key] || (hairCache[key] = (() => { const o = { blk: [], red: [] }; build(o); return { b: merge(o.blk), r: merge(o.red), l: merge(o.red, 0.006) }; })());
  return [part(toon(BLACK), h.b), part(toon(RED, { emissive: '#2a040c' }), h.r, h.l)];
}
export function moonHair(head) {
  for (const [ph, pl, tl] of [[0, Math.PI * 2, 0.92], [Math.PI * 0.95, Math.PI * 1.1, 1.95]]) put(head, M(new THREE.SphereGeometry(0.29, 26, 16, ph, pl, 0, tl), BLACK, { outline: true, ot: 1.03 }), 0, 0, 0);
  head.add(...hairMeshes('head', (o) => {
    for (const s of [-1, 1]) {
      const S = (l) => l.map(([x, y, z]) => [s * x, y, z]), k = s > 0 ? 1 : 0.94, F = (x, y, z) => [s * x, y, z];
      // hai mảng tóc trước rẽ ngôi giữa, ôm khuôn mặt rủ xuống ngực, móc nhọn chĩa ra ngoài
      strand(o, S([[0.012, 0.3, 0.05], [0.1, 0.262, 0.19], [0.2, 0.14, 0.222], [0.25, -0.02, 0.2], [0.262, -0.2, 0.19], [0.25, -0.38 * k, 0.25], [0.31, -0.58 * k, 0.29]]), 0.15, { barbs: [[0.45, F(1, 0.35, 0.2), 0.13, 0.05], [0.62, F(1, 0.1, 0.2), 0.14, 0.055], [0.74, F(-0.9, -0.2, 0.3), 0.1, 0.045], [0.82, F(1, 0, 0.3), 0.13, 0.05]] });
      strand(o, S([[0.03, 0.3, 0.0], [0.17, 0.25, 0.1], [0.285, 0.08, 0.12], [0.325, -0.12, 0.1], [0.3, -0.3, 0.13], [0.35, -0.5 * k, 0.2]]), 0.17, { barbs: [[0.35, F(1, 0.6, 0.1), 0.15, 0.06], [0.52, F(1, 0.3, 0), 0.16, 0.06], [0.7, F(1, 0.1, 0.1), 0.16, 0.06]] });
      strand(o, S([[0.04, 0.3, -0.06], [0.22, 0.22, 0.0], [0.32, 0.03, 0.02], [0.35, -0.16, 0.0], [0.33, -0.3, 0.03], [0.42, -0.45, 0.06]]), 0.17, { barbs: [[0.34, F(1, 0.8, -0.1), 0.15, 0.06], [0.55, F(1, 0.4, -0.1), 0.17, 0.065], [0.72, F(1, 0.2, 0), 0.16, 0.06]] });
      strand(o, S([[0.05, 0.29, -0.1], [0.24, 0.16, -0.08], [0.31, -0.02, -0.1], [0.32, -0.2, -0.14], [0.36, -0.36, -0.16]]), 0.17, { barbs: [[0.5, F(1, 0.4, -0.3), 0.16, 0.06]] });
      // chỏm nhỏ nhọn giữa trán
      strand(o, S([[0.0, 0.31, 0.1], [0.03, 0.262, 0.23], [0.07, 0.175, 0.272], [0.12, 0.135, 0.272]]), 0.075, { rim: 0.005 });
      strand(o, S([[0.0, 0.3, 0.12], [0.012, 0.24, 0.248], [0.022, 0.175, 0.278], [0.012, 0.125 + (s > 0 ? 0.02 : 0), 0.286]]), 0.05, { rim: 0.004 });
      // tóc trên đỉnh vuốt ngược về chỗ buộc
      for (const [x, w] of [[0.045, 0.1], [0.125, 0.11], [0.195, 0.11]]) strand(o, S([[x * 0.9, 0.29 - x * 0.35, 0.13 - x * 0.2], [x * 1.08, 0.345 - x * 0.62, -0.02], [x * 0.98, 0.315 - x * 0.55, -0.17], [x * 0.2, 0.2, -0.3]]), w, { th: 0.3, rim: 0.0045 });
      strand(o, S([[0.22, -0.04, -0.17], [0.19, 0.08, -0.235], [0.04, 0.19, -0.3]]), 0.12, { th: 0.3, rim: 0.0045 });
      // tóc xoã sau gáy
      for (const [x, y] of [[0.05, 0.5], [0.14, 0.42], [0.22, 0.46]]) strand(o, S([[x, 0.0, -0.265 + x * 0.35], [x * 1.25, -0.2, -0.27 + x * 0.2], [x * 1.35, -y, -0.3], [x * 1.9, -y - 0.12, -0.33]]), 0.14, { barbs: [[0.6, F(1, 0.1, -0.5), 0.13, 0.05]] });
    }
  }));
}
// đuôi tóc buộc cao: khối tóc dài gợn sóng bung ra sau lưng (nhóm riêng để đung đưa)
export function moonTail() {
  const g = new THREE.Group();
  put(g, M(G.tor(0.062, 0.02, 14), '#5a2a8a', { outline: true, ot: 1.15 }), 0, 0, 0, -0.5);
  g.add(...hairMeshes('tail', (o) => {
    for (let i = -4; i <= 4; i++) {
      const x = i / 4, a = Math.abs(x), wv = i % 2 ? 0.05 : -0.05, len = 1.16 - a * 0.22 + (i % 3) * 0.04, z = i % 2 ? -0.05 : 0.03, s = x < 0 ? -1 : 1;
      strand(o, [[x * 0.03, -0.01, 0.02], [x * 0.09, 0.13 - a * 0.05, -0.1], [x * 0.17, 0.05 - a * 0.06, -0.25 + z], [x * 0.23 + wv, -0.26 * len, -0.33 + z], [x * 0.25 - wv, -0.56 * len, -0.29 + z], [x * 0.32 + wv, -0.82 * len, -0.35 + z], [x * 0.46 + wv * 0.5, -1.02 * len, -0.45 + z]], 0.17, {
        cz: 0.1, seg: 20, barbs: a > 0.4
          ? [[0.3, [s, 0.5, -0.3], 0.16, 0.06], [0.48, [s, 0.2, -0.3], 0.19, 0.07], [0.64, [s, 0.3, -0.4], 0.19, 0.07], [0.8, [s, 0.1, -0.4], 0.17, 0.06]]
          : [[0.25, [s * 0.5, 0.9, -0.6], 0.14, 0.055], [0.6, [s * 0.6, 0.1, -1], 0.17, 0.06], [0.8, [-s, 0, -0.8], 0.17, 0.06]] });
    }
  }));
  return g;
}

/* ---------------------------------------------------------------- Mặt */
// vẽ theo toạ độ của ảnh mẫu phóng to (tâm mặt x = 495, hàng mắt giữa y = 592) rồi co về khung mặt 256 × 256
export function moonFace(g) {
  const P = (pts) => { g.beginPath(); pts.forEach((q, i) => (i ? q.length === 6 ? g.bezierCurveTo(...q) : q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q) : g.moveTo(...q))); };
  const blob = (c, ...pts) => { P(pts); g.closePath(); g.fillStyle = c; g.fill(); }, line = (c, w, ...pts) => { P(pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  // nửa trên khuôn mặt phủ bóng đỏ sẫm, nhạt dần xuống mũi
  const sh = g.createRadialGradient(128, 44, 10, 128, 60, 118); sh.addColorStop(0, 'rgba(78,26,40,0.62)'); sh.addColorStop(0.55, 'rgba(84,34,48,0.42)'); sh.addColorStop(1, 'rgba(84,34,48,0)'); g.fillStyle = sh; g.fillRect(0, 0, 256, 256);
  g.save(); g.translate(128, 128); g.scale(0.246, 0.224); g.translate(-495, -592);
  const INK = '#240a12';
  // vệt lửa: trán và thái dương trái nhân vật, má – cằm phải nhân vật
  blob(INK, [590, -20], [610, 130, 556, 150], [470, 165, 478, 232], [484, 268, 508, 286], [498, 238, 522, 208], [556, 182, 584, 212], [604, 240, 562, 258], [620, 282, 664, 236], [676, 200, 656, 178], [690, 128, 752, 150], [788, 176, 742, 232], [800, 236, 850, 214], [930, 260, 930, 380], [1000, 300, 1000, 100], [960, -20]);
  blob(INK, [940, 420], [890, 470, 900, 540], [905, 640, 850, 672], [905, 700, 860, 742], [838, 752, 802, 730], [820, 776, 866, 772], [930, 760, 920, 690], [980, 600, 960, 440]);
  blob(INK, [762, 456], [790, 424, 826, 438], [852, 436, 846, 408], [836, 394, 818, 394], [870, 384, 872, 430], [866, 468, 820, 456], [790, 446, 762, 456]);
  blob(INK, [60, 900], [150, 980, 214, 1062], [246, 1056, 262, 1034], [222, 1006, 240, 972], [262, 946, 312, 954], [264, 966, 272, 1002], [290, 1028, 316, 1002], [326, 964, 364, 944], [334, 980, 346, 1016], [346, 1058, 316, 1076], [352, 1094, 392, 1096], [352, 1062, 378, 1036], [400, 1014, 436, 1020], [398, 1042, 420, 1072], [452, 1100, 444, 1140], [380, 1150, 318, 1128], [270, 1112, 246, 1140], [190, 1130, 60, 1000]);
  const eye = (s, kind) => { // s = 1: bên phải ảnh (mắt trái nhân vật); toạ độ d tính từ giữa mặt ra ngoài
    const X = (d) => 495 + s * d, m = (pts) => pts.map((q) => q.map((v, i) => (i % 2 ? v : X(v))));
    const E = {
      up:  { p: [[80, 502], [78, 380, 160, 290], [230, 232, 336, 238], [342, 330, 290, 408], [220, 492, 80, 502]], c: [202, 370], lid: [[80, 502], [78, 380, 160, 290], [230, 232, 336, 238]], f: [[60, 474], [46, 340, 140, 262]], b: [[62, 470], [52, 350, 112, 282], [82, 368, 62, 470]] },
      mid: { p: [[122, 690], [150, 560, 240, 498], [320, 462, 408, 482], [414, 572, 354, 640], [270, 706, 122, 690]], c: [262, 592], lid: [[122, 690], [150, 560, 240, 498], [320, 462, 408, 482]], f: [[90, 650], [102, 548, 190, 490]], b: [[88, 654], [92, 552, 176, 500], [122, 566, 88, 654]] },
      low: { p: [[112, 746], [230, 720, 304, 778], [372, 850, 356, 946], [250, 962, 184, 894], [130, 830, 112, 746]], c: [226, 836], lid: [[112, 746], [230, 720, 304, 778], [372, 850, 356, 946]], f: [[150, 712], [270, 706, 330, 768]], b: null },
    }[kind], pts = m(E.p), cx = X(E.c[0]), cy = E.c[1];
    P(pts); g.closePath(); g.fillStyle = '#12060a'; g.fill(); g.lineJoin = 'round'; g.strokeStyle = '#12060a'; g.lineWidth = 16; g.stroke();
    g.save(); P(pts); g.closePath(); g.clip();
    const rg = g.createRadialGradient(cx, cy, 50, cx, cy, 165); rg.addColorStop(0, '#ff4a34'); rg.addColorStop(0.45, '#e01428'); rg.addColorStop(1, '#8a0616'); g.fillStyle = rg; g.fillRect(cx - 220, cy - 180, 440, 360);
    for (let i = 0; i < 46; i++) { const a = i * 0.1366, r = 105 + (i * 37 % 60); line(i % 3 ? 'rgba(70,0,12,0.75)' : 'rgba(255,150,90,0.6)', i % 3 ? 4 : 3, [cx + Math.cos(a) * 64, cy + Math.sin(a) * 64], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    const ld = g.createLinearGradient(0, cy - 120, 0, cy + 10); ld.addColorStop(0, 'rgba(12,2,6,0.95)'); ld.addColorStop(0.5, 'rgba(12,2,6,0.6)'); ld.addColorStop(1, 'rgba(12,2,6,0)'); g.fillStyle = ld; g.fillRect(cx - 220, cy - 180, 440, 200);
    g.restore();
    // tròng vàng vân rạn, viền đen
    const ir = g.createRadialGradient(cx, cy, 6, cx, cy, 68); ir.addColorStop(0, '#fff6b0'); ir.addColorStop(0.6, '#ffd860'); ir.addColorStop(1, '#f0951e');
    g.beginPath(); g.arc(cx, cy, 67, 0, 7); g.fillStyle = ir; g.fill(); g.strokeStyle = '#2a0c08'; g.lineWidth = 7; g.stroke();
    if (kind === 'mid') { // 壱 | 上弦
      g.fillStyle = '#1c0a06'; g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Yu Mincho","MS Mincho","SimSun","Noto Serif CJK JP",serif';
      if (s < 0) { g.font = '900 104px ' + F; g.fillText('壱', cx, cy + 4); } else { g.font = '900 64px ' + F; g.fillText('上', cx, cy - 27); g.fillText('弦', cx, cy + 31); }
    } else {
      for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, b = a + (i % 2 ? 0.22 : -0.2); line('#5a2408', 4, [cx + Math.cos(a) * 14, cy + Math.sin(a) * 14], [cx + Math.cos(b) * 38, cy + Math.sin(b) * 38], [cx + Math.cos(a) * 65, cy + Math.sin(a) * 65]); line('#5a2408', 3, [cx + Math.cos(b) * 38, cy + Math.sin(b) * 38], [cx + Math.cos(b + 0.5) * 48, cy + Math.sin(b + 0.5) * 48]); }
      g.beginPath(); g.arc(cx, cy, 17, 0, 7); g.fillStyle = '#0e0406'; g.fill();
    }
    line('#0c0408', 22, ...m(E.lid)); line('rgba(40,12,22,0.8)', 7, ...m(E.f)); if (E.b) blob('rgba(46,14,26,0.8)', ...m(E.b)); // mí trên dày, nếp mí, khoé mắt
  };
  for (const k of ['up', 'mid', 'low']) for (const s of [-1, 1]) eye(s, k);
  // sống mũi, miệng mím
  line('rgba(90,40,52,0.75)', 7, [462, 690], [440, 800, 480, 872], [500, 884]); line('#5a2a34', 7, [526, 874], [540, 856, 562, 854]);
  line('#30101a', 10, [386, 976], [450, 962, 495, 972], [545, 962, 622, 982]); blob('rgba(120,60,72,0.55)', [455, 1024], [505, 1010, 552, 1032], [530, 1062, 498, 1060], [470, 1054, 455, 1024]);
  g.restore();
}

/* ---------------------------------------------------------------- Vải và khối trang phục */
let TX = null;
function tex() {
  if (TX) return TX;
  // kimono: các mảng đa giác tím – đen xen kẽ, đường nứt mảnh (ảnh lặp liền mép)
  const kimono = canvasTex(512, 512, (g, w, h) => {
    const C = 5, R = 6, cw = w / C, ch = h / R, rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const pt = (m, j) => { const mm = ((m % (2 * C)) + 2 * C) % (2 * C), jj = ((j % R) + R) % R; return [m * cw / 2 + (rnd(mm, jj) - 0.5) * cw * 0.3, j * ch + ((m + j) % 2 ? -1 : 1) * ch * 0.17 + (rnd(mm + 50, jj) - 0.5) * ch * 0.3]; };
    const DARK = new Set([1, 5, 7, 8, 11, 13, 14, 16, 19, 22, 23, 25, 28]);
    g.fillStyle = '#5c1c94'; g.fillRect(0, 0, w, h); g.lineJoin = 'round';
    for (let j = -1; j <= R; j++) for (let i = -1; i <= C; i++) {
      const m = 2 * i + (((j % 2) + 2) % 2), q = [pt(m, j), pt(m + 1, j), pt(m + 2, j), pt(m + 2, j + 1), pt(m + 1, j + 1), pt(m, j + 1)], id = ((j + R) % R) * C + ((i + C) % C);
      g.beginPath(); q.forEach((p, n) => (n ? g.lineTo(...p) : g.moveTo(...p))); g.closePath();
      g.fillStyle = DARK.has(id) ? '#120c18' : ['#6420a0', '#5c1c94', '#561a8c'][id % 3]; g.fill(); g.strokeStyle = '#2c0c4c'; g.lineWidth = 3; g.stroke();
    }
  });
  // vỏ kiếm thịt đỏ nổi gân
  const flesh = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#a42a40'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = i * 47 % w, y = i * 83 % h; g.strokeStyle = i % 3 ? '#5a1020' : '#d05068'; g.lineWidth = i % 3 ? 6 : 4; g.beginPath(); g.moveTo(x, y - 34); g.bezierCurveTo(x + 22, y - 12, x - 18, y + 14, x + 8, y + 40); g.stroke(); } });
  // lưỡi kiếm: thịt hồng tím nứt đen, giữa là mắt vàng con ngươi đỏ, dải sống đen (u ≥ 0,82)
  const blade = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#c2408c'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    g.strokeStyle = 'rgba(240,130,190,0.55)'; g.lineWidth = 7; for (const y of [22, 236]) { g.beginPath(); g.moveTo(14, y); g.quadraticCurveTo(50, y + 14, 88, y - 6); g.stroke(); }
    g.strokeStyle = '#3c0a30'; for (const [lw, ...q] of [[5, 0, 30, 26, 44, 20, 70], [5, 104, 18, 78, 30, 84, 62], [4, 26, 44, 50, 26, 78, 30], [5, 0, 214, 30, 204, 22, 178], [5, 104, 232, 74, 220, 86, 188], [4, 30, 204, 54, 226, 74, 220], [4, 0, 128, 10, 120, 14, 104], [4, 104, 128, 94, 136, 92, 152], [4, 50, 26, 46, 10, 56, 0], [4, 54, 226, 50, 244, 56, 256]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[2], q[3], q[4], q[5]); g.stroke(); }
    const al = (k) => { g.beginPath(); g.moveTo(52, 128 - 62 * k); g.quadraticCurveTo(52 + 62 * k, 128, 52, 128 + 62 * k); g.quadraticCurveTo(52 - 62 * k, 128, 52, 128 - 62 * k); };
    al(1.12); g.fillStyle = '#2a0618'; g.fill(); al(0.94); g.fillStyle = '#ffc62e'; g.fill();
    g.beginPath(); g.arc(52, 128, 19, 0, 7); g.fillStyle = '#d81a24'; g.fill(); g.strokeStyle = '#5a0a10'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.ellipse(52, 128, 5, 13, 0, 0, 7); g.fillStyle = '#12040a'; g.fill();
    g.fillStyle = '#15111a'; g.fillRect(105, 0, 23, h);
  });
  const pleat = canvasTex(64, 16, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0c0910'); gr.addColorStop(0.1, '#15111a'); gr.addColorStop(0.55, '#26202e'); gr.addColorStop(0.92, '#3a3244'); gr.addColorStop(1, '#0c0910'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (const t of [kimono, flesh, blade, pleat]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (TX = { kimono, flesh, blade, pleat });
}
const mats = {};
const texMat = (key, side = THREE.FrontSide) => mats[key + side] || (mats[key + side] = (() => { const m = toon('#ffffff').clone(); m.map = tex()[key]; m.side = side; return m; })());
// khối ống theo các vòng [y, z tâm, rx, rz]; fold: nếp gấp, uv: số lần lặp hoạ tiết [ngang, dọc]
function loft(key, rows, { K = 28, fold = 0, n = 9, uv = [1, 1] } = {}) {
  return geo('mb' + key, () => {
    const pos = [], u = [], idx = [], N = rows.length - 1;
    rows.forEach(([y, cz, rx, rz], i) => { for (let k = 0; k <= K; k++) { const a = (k / K) * Math.PI * 2, f = 1 + fold * (0.35 + 0.65 * i / N) * (Math.abs(((k / K) * n) % 1 - 0.5) * 4 - 1); pos.push(Math.sin(a) * rx * f, y, cz + Math.cos(a) * rz * f); u.push(k / K * uv[0], (1 - i / N) * uv[1]); if (i < N && k < K) { const p = i * (K + 1) + k, q = p + K + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
}
const cloth = (g, mat, ot = 1.05) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; return ot ? outlined(m, ot) : m; };

// demon: dạng quỷ (chiêu Z) – luôn để trần thân trên và mọc thêm mắt
export function dressMoon(k, demon) {
  const F = k.fighter, { tp, body, L, R, LL, LR } = k, skin = F.skinC, WH = '#f1ece4', WH2 = '#c9c0c8', HK = '#231d2a', PU = '#5c1c94';
  F.robe = []; F.bareG = [];
  const grp = (list, par) => { const g = new THREE.Group(); par.add(g); list.push(g); return g; };
  if (F.hairG && F.hairG.children.length && F.hairP.hair === 'long') { const t = put(F.hairG, new THREE.Group(), 0, 0.2, -0.3); t.add(moonTail()); (F.sways = F.sways || []).push({ g: t, amp: 0.05, ph: 0 }); }

  // ---- hakama đen xếp ly từng ống, tất tabi trắng, guốc zori quai tím
  put(body, cloth(loft('waist', [[0.06, 0, 0.2, 0.146], [-0.06, 0, 0.226, 0.166], [-0.16, 0, 0.25, 0.186]], { K: 54, fold: 0.03, n: 18, uv: [18, 1] }), texMat('pleat')), 0, 0, 0);
  for (const lg of [LL, LR]) {
    put(lg.hip, cloth(loft('hip', [[0.05, 0, 0.125, 0.15], [-0.2, 0, 0.162, 0.178], [-0.47, 0, 0.19, 0.2]], { K: 50, fold: 0.055, n: 10, uv: [10, 1] }), texMat('pleat')), 0, 0, 0);
    put(lg.knee, M(G.sph(0.178, 16, 12), HK), 0, 0, 0);
    put(lg.knee, cloth(loft('shin', [[0.04, 0, 0.18, 0.192], [-0.18, 0, 0.21, 0.222], [-0.405, 0.005, 0.25, 0.262]], { K: 50, fold: 0.06, n: 10, uv: [10, 1] }), texMat('pleat', THREE.DoubleSide), 1.03), 0, 0, 0);
    k.box(lg.knee, 0.15, 0.03, 0.31, '#c9a26a', 0, -0.487, 0.052, 0, 0, 0, true);
    for (const s of [-1, 1]) k.box(lg.knee, 0.085, 0.02, 0.026, PU, s * 0.034, -0.398, 0.125, 0.1, s * 0.62, -s * 0.12);
    k.box(lg.knee, 0.018, 0.02, 0.05, PU, 0, -0.392, 0.158);
  }
  // ---- đai trắng thắt nơ lệch
  k.belt(WH, 0.12, 0.055, 1.4); for (const y of [0.03, 0.075]) put(body, M(G.tor(0.2245, 0.0045, 30), WH2, { cast: false }), 0, y, 0, Math.PI / 2).scale.y = 0.73;
  const bow = put(body, new THREE.Group(), -0.055, 0.05, 0.182);
  k.sph(bow, 0.034, WH, 0, 0, 0.012).scale.set(1, 1.15, 0.8);
  for (const s of [-1, 1]) { k.sph(bow, 0.05, WH, s * 0.066, 0.018, 0).scale.set(1.35, 0.72, 0.5); k.box(bow, 0.05, 0.2 - (s > 0 ? 0.03 : 0), 0.014, WH, s * 0.045, -0.12, 0.012, -0.16, 0, s * 0.32, true); k.box(bow, 0.006, 0.16, 0.016, WH2, s * 0.045, -0.12, 0.014, -0.16, 0, s * 0.32); }
  // ---- vỏ kiếm thịt đỏ sần sùi giắt hông trái
  const sh = put(body, new THREE.Group(), 0.232, 0.055, 0.1); sh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.3, -0.6, -0.76).normalize());
  sh.add(cloth(geo('mbSaya', () => { const g = taper([[0, -0.08, 0], [0.01, 0.25, 0.004], [-0.004, 0.6, 0.02], [0.004, 0.96, 0.07]], (t) => (t > 0.985 ? 0.012 : 0.031) * (1 + 0.16 * Math.sin(t * 31) + 0.08 * Math.sin(t * 67)), 40, 10), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * 3); return g; }), texMat('flesh'), 1.03));
  k.cyl(sh, 0.04, 0.04, 0.03, '#2a1020', 0, -0.08, 0);

  // ---- áo kimono (ẩn khi cởi áo)
  const T = grp(F.robe, tp), KM = texMat('kimono');
  put(T, cloth(loft('torso', [[0.665, 0, 0.075, 0.062], [0.638, 0, 0.16, 0.108], [0.608, 0, 0.226, 0.15], [0.5, 0, 0.243, 0.17], [0.34, 0, 0.234, 0.168], [0.15, 0, 0.218, 0.156], [0.02, 0, 0.212, 0.15]], { uv: [2, 1.15] }), KM, 1.03), 0, 0, 0);
  put(T, M(G.tor(0.07, 0.02, 16), WH, { outline: true, ot: 1.12 }), 0, 0.665, -0.006, Math.PI / 2 - 0.22).scale.y = 0.9;
  for (const s of [1, -1]) k.box(T, 0.036, 0.19, 0.018, WH, s * 0.042, 0.585, 0.15 + (s > 0 ? 0.008 : 0), -0.42, 0, -s * 0.46, true); // cổ áo trong trắng bắt chéo chữ V
  k.box(T, 0.008, 0.36, 0.01, '#1a0a2a', -0.012, 0.31, 0.172, 0, 0, -0.16); // mép vạt áo
  for (const a of [L, R]) {
    const U = grp(F.robe, a.sh), E = grp(F.robe, a.el);
    put(U, cloth(G.sph(0.112, 16, 12), KM), 0, -0.008, 0); put(U, cloth(loft('slv1', [[0.0, 0, 0.11, 0.116], [-0.18, 0, 0.104, 0.112], [-0.35, 0, 0.1, 0.11]], { K: 20 }), KM), 0, 0, 0);
    // ống tay rộng: loe dần, phần đáy rủ về phía sau cẳng tay; lót và viền trắng
    const rows = [[0.05, 0, 0.098, 0.106], [-0.06, -0.012, 0.106, 0.13], [-0.15, -0.045, 0.114, 0.172], [-0.235, -0.085, 0.12, 0.215]];
    put(E, cloth(loft('slv2', rows, { K: 24, uv: [1, 0.8] }), KM, 1.04), 0, 0, 0);
    put(E, cloth(loft('slvIn', rows.map(([y, z, x, d]) => [y, z, x * 0.95, d * 0.96]), { K: 24 }), toon(WH2, { side: THREE.BackSide }), 0), 0, 0, 0);
    put(E, cloth(loft('slvRim', [[-0.226, -0.082, 0.124, 0.219], [-0.252, -0.09, 0.124, 0.219]], { K: 24 }), toon(WH, { side: THREE.DoubleSide }), 1.02), 0, 0, 0);
  }

  // ---- thân trần: cơ bắp rõ nét, áo tuột quấn quanh hông (hiện khi cởi áo)
  const B = grp(F.bareG, tp), W = grp(F.bareG, body), sd = '#' + new THREE.Color(skin).multiplyScalar(0.62).getHexString();
  for (const s of [-1, 1]) {
    k.sph(B, 0.105, skin, s * 0.092, 0.45, 0.078, false).scale.set(1.12, 0.74, 0.56);
    k.box(B, 0.13, 0.007, 0.008, sd, s * 0.095, 0.374, 0.136, 0, 0, s * 0.16);                                      // mép dưới cơ ngực
    for (let i = 0; i < 3; i++) k.sph(B, 0.04, skin, s * 0.041, 0.31 - i * 0.078, 0.1, false).scale.set(1, 0.86, 0.5);
    for (let i = 0; i < 2; i++) k.box(B, 0.062, 0.005, 0.006, sd, s * 0.043, 0.271 - i * 0.078, 0.117 - i * 0.003);
    k.sph(B, 0.1, skin, s * 0.15, 0.33, 0.0, false).scale.set(0.62, 1.5, 0.95);                                       // cơ lưng xô
    for (let i = 0; i < 3; i++) k.box(B, 0.05, 0.005, 0.006, sd, s * 0.15, 0.3 - i * 0.045, 0.087, 0, s * 0.75, -s * 0.5); // cơ liên sườn
    k.sph(B, 0.07, skin, s * 0.13, 0.6, -0.015, false).scale.set(1.5, 0.7, 0.9);                                       // cầu vai
    k.box(B, 0.1, 0.007, 0.01, sd, s * 0.08, 0.6, 0.138, -0.5, s * 0.28, s * 0.2);                                       // xương đòn
  }
  put(B, cloth(loft('trap', [[0.71, -0.012, 0.056, 0.055], [0.675, -0.014, 0.09, 0.072], [0.65, -0.014, 0.15, 0.092], [0.62, -0.006, 0.21, 0.122], [0.585, 0, 0.228, 0.142], [0.53, 0, 0.21, 0.135]]), toon(skin), 0), 0, 0, 0);
  k.box(B, 0.006, 0.3, 0.006, sd, 0, 0.3, 0.121);
  for (const a of [L, R]) { const U = grp(F.bareG, a.sh), E = grp(F.bareG, a.el); k.sph(U, 0.094, skin, 0, -0.02, 0).scale.set(1, 1.08, 1); k.sph(U, 0.07, skin, 0, -0.17, 0.014, false).scale.set(1, 1.5, 1); k.sph(E, 0.062, skin, 0, -0.08, 0, false).scale.set(1, 1.5, 1); }
  for (const [y, r, c] of [[0.115, 0.226, '#d9d0e2'], [0.02, 0.24, '#c6bbd4']]) put(W, M(G.tor(r, 0.034, 26), c, { outline: true, ot: 1.04 }), 0, y, 0, Math.PI / 2 + 0.05).scale.y = 0.74;
  for (const [s, x, h, c] of [[1, 0.13, 0.3, '#d9d0e2'], [1, 0.2, 0.22, '#bfb3d0'], [-1, 0.17, 0.26, '#cbc0d8']]) k.box(W, 0.1, h, 0.022, c, s * x, -0.0 - h / 2, 0.225 - x * 0.42, -0.14, s * 0.55, s * 0.1, true);

  if (demon) { // mắt quỷ mọc trên thân và tay
    const eye = (par, x, y, z, s, ry = 0) => { const g = put(par, new THREE.Group(), x, y, z, 0, ry, 0.25); put(g, M(G.sph(0.03 * s, 10, 8), '#c8142a', { outline: true, ot: 1.28 }), 0, 0, 0).scale.set(1.7, 0.9, 0.55); put(g, M(G.sph(0.018 * s, 10, 8), '#ffc83a', { emissive: '#8a5a10' }), 0, 0, 0.0095 * s).scale.z = 0.6; k.sph(g, 0.007 * s, '#12040a', 0, 0, 0.0195 * s, false); };
    for (const [x, y, s] of [[-0.1, 0.46, 1], [0.11, 0.42, 1.15], [-0.055, 0.25, 0.85]]) eye(B, x, y, y > 0.38 ? 0.138 : 0.12, s);
    for (const [a, s] of [[L, 1], [R, -1]]) { eye(a.sh, s * 0.02, -0.06, 0.092, 0.95); eye(a.el, 0, -0.12, 0.062, 0.8); }
  }
  F.setBare(!!demon);
}

/* ---------------------------------------------------------------- Kiếm */
// dải lưỡi kiếm men theo đường tâm (mặt phẳng XY); spine: phía mang sống đen (−1 trái, 1 phải theo chiều đi)
function bladeGeo(pts, wf, t, spine, grow = 0) {
  const cv = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))), N = 26, len = cv.getLength(), pos = [], nor = [], uv = [], idx = [];
  const T = t + grow;
  for (const f of [1, -1]) { // mặt trước, mặt sau (hơi vát về lưỡi)
    const o = pos.length / 3;
    for (let i = 0; i <= N; i++) { const u = i / N, p = cv.getPointAt(u), d = cv.getTangentAt(u), h = wf(u) / 2 + grow; for (const e of [-1, 1]) { pos.push(p.x + d.y * h * e, p.y - d.x * h * e, f * T); nor.push(d.y * e * 0.45, -d.x * e * 0.45, f * 0.9); uv.push(e === spine ? 1 : 0.01, u * len / 0.165); } if (i < N) { const a = o + i * 2; f > 0 ? idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  }
  const o2 = pos.length / 3; // hai cạnh bên
  for (const e of [-1, 1]) { const o = pos.length / 3; for (let i = 0; i <= N; i++) { const u = i / N, p = cv.getPointAt(u), d = cv.getTangentAt(u), h = wf(u) / 2 + grow; for (const f of [1, -1]) { pos.push(p.x + d.y * h * e, p.y - d.x * h * e, f * T); nor.push(d.y * e, -d.x * e, 0); uv.push(e === spine ? 0.95 : 0.02, u * len / 0.165); } if (i < N) { const a = o + i * 2; e > 0 ? idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
let SW = null;
export function moonSword(g) { // gốc tại tay cầm, +Y về mũi kiếm, +X là phía lưỡi
  if (!SW) {
    const horn = (u) => 0.078 * (0.8 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * Math.max(0.01, 1 - Math.pow(u, 2.6));
    const L = [
      [[[0, 0.15], [0.004, 0.6], [-0.006, 1.1], [-0.05, 1.72]], (u) => 0.088 * Math.max(0.01, u > 0.9 ? (1 - u) / 0.1 : 1), 0.013, -1],
      [[[0.0, 1.13], [0.13, 1.2], [0.27, 1.34], [0.33, 1.56]], horn, 0.01, 1],
      [[[0.0, 0.84], [0.15, 0.88], [0.31, 0.99], [0.4, 1.18]], horn, 0.01, 1],
      [[[0.0, 0.52], [-0.15, 0.55], [-0.31, 0.64], [-0.41, 0.82]], horn, 0.01, -1],
    ];
    const mat = toon('#ffffff').clone(); mat.map = mat.emissiveMap = tex().blade; mat.emissive = new THREE.Color('#ffffff'); mat.emissiveIntensity = 0.3;
    SW = { g: merge(L.map((a) => bladeGeo(...a))), o: merge(L.map((a) => bladeGeo(...a, 0.007))), mat };
  }
  g.add(part(SW.mat, SW.g, SW.o));
  if (SW.hilt) return void g.add(SW.hilt.clone());
  const H = new THREE.Group(), P = (gm, c, x, y, z, rx = 0, ry = 0, rz = 0, o = {}) => put(H, M(gm, c, { outline: o.o !== false, ot: 1.08, cast: false }), x, y, z, rx, ry, rz), GO = '#f2b428';
  // chuôi: lõi vàng, dây đen quấn chéo chừa ô thoi vàng chấm đỏ; đuôi chuôi vàng
  P(G.cyl(0.029, 0.029, 0.37, 12), '#16131a', 0, -0.09, 0); P(G.cyl(0.033, 0.031, 0.035, 12), GO, 0, -0.285, 0); P(G.cyl(0.035, 0.031, 0.035, 12), GO, 0, 0.105, 0);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const y = -0.24 + i * 0.05; P(G.box(0.026, 0.026, 0.006), GO, 0, y, s * 0.0275, 0, 0, Math.PI / 4, { o: false }).scale.y = 1; P(G.sph(0.0055, 6, 5), '#c01828', 0, y, s * 0.0315, 0, 0, 0, { o: false }); }
  // chắn tay tím bốn múi
  P(geo('mbTsuba', () => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = 0.088 * (1 + 0.13 * Math.cos(a * 4)); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } const e = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1, curveSegments: 4 }); e.translate(0, 0, -0.009); return e; }), '#9a6ad8', 0, 0.135, 0, Math.PI / 2);
  P(G.cyl(0.046, 0.046, 0.034, 12), '#6a3aa8', 0, 0.135, 0, 0, 0, 0, { o: false });
  mergeStatic(H); SW.hilt = H; g.add(H.clone());
}
