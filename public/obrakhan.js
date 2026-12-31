// Obrakhan – Chúa Tể Thiên Thạch (nhân vật nguyên bản): bạo chúa titan da đồng nung, bờm và râu trắng tết bện, sừng xương mọc thành vương miện gãy, vệt sơn trận xanh ngọc.
// Dạng 1 (Chiến Binh Titan): giáp sắt đen lệch vai, áo choàng lông đỏ thẫm, cầm đại đao thiên thạch. Dạng 2 (Lõi Sao): giáp ngực vỡ, lộ lõi sao hổ phách, bờm râu rực lửa, hai tay hoá đá núi lửa, vành thiên thạch sau lưng.
// fighter.obCore: lõi sao ở ngực (heroes.js cho đập theo nhịp khi gồng) · fighter.sways: áo choàng, khố, bím râu, vành đá đung đưa
import * as THREE from 'three';
import { M, G, geo, put } from './gfx.js';
import { merge, taper } from './sculpt.js';

const SK = '#b06a48', SK2 = '#8c4c34', SK3 = '#c8825c', BA = '#4a505e', BA2 = '#343945', BA3 = '#6a7284', DK = '#1d2028', IR = '#3a3d46', IR2 = '#24262d', IR3 = '#5c606c', BONE = '#d9cfb8', BONE2 = '#a89a7e', FUR = '#4a3428', FUR2 = '#33231c';
const CLOTH = '#8c2a24', CLOTH2 = '#5c1a1a', BELT = '#33241d', TEAL = '#38f0d6', TEAL2 = '#c8fff4', AMB = '#ffa62a', AMB2 = '#fff0b8';
const flat = { outline: false, cast: false };
const both = (fn) => [-1, 1].forEach(fn);

// khối đá nhiều mặt: đa diện 20 mặt chia nhỏ, đỉnh lệch ngẫu nhiên (cố định theo seed)
function stoneGeo(seed, detail = 1) {
  return geo('obStone' + seed + '_' + detail, () => {
    const q = new THREE.IcosahedronGeometry(1, detail), p = q.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const n = Math.sin(Math.round(v.x * 40) * 12.9898 + Math.round(v.y * 40) * 78.233 + Math.round(v.z * 40) * 37.719 + seed * 5.17) * 43758.5453;
      v.multiplyScalar(0.9 + (n - Math.floor(n)) * 0.2); p.setXYZ(i, v.x, v.y, v.z);
    }
    q.computeVertexNormals(); return q;
  });
}
// đường nứt gãy khúc: mỗi đường là các đoạn thuôn nối nhau, gộp thành một hình
function cracks(key, list, w = 0.011) {
  return geo('obCrack' + key, () => merge(list.flatMap((pts) => pts.slice(1).map((b, i) => { const a = pts[i], n = pts.length - 1; return taper([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], (t) => w * (1 - 0.75 * ((i + t) / n)) + 0.002, 2, 5); }))));
}
const facet = (g) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; }; // cạnh gắt như đá đẽo
const horn = (key, pts, r) => geo('obHorn' + key, () => taper(pts, (t) => r * Math.pow(1 - t, 0.8) + 0.004, 12, 7));

function kit() {
  const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = { outline: true, ot: 1.04 }) => put(par, M(g, c, o), x, y, z, rx, ry, rz);
  const R = (par, seed, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, o) => { const q = P(par, stoneGeo(seed), c, x, y, z, rx, ry, rz, o); q.scale.set(sx, sy, sz); return q; };
  const lit = (par, g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => put(par, new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c })), x, y, z, rx, ry, rz);
  const halo = (par, r, c, op, x, y, z) => { const m = put(par, new THREE.Mesh(G.sph(r, 14, 10), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })), x, y, z); m.userData.fx = 1; return m; };
  return { P, R, lit, halo };
}

// nhiều lọn tóc / râu / lông gộp thành một hình: [gốc, hướng, dài, bán kính, độ rủ]
function tufts(key, list) {
  return geo('obTuft' + key, () => merge(list().map(([p, d, len, r, bend = 0.15]) => {
    const l = Math.hypot(...d), at = (t) => [p[0] + (d[0] / l) * len * t, p[1] + (d[1] / l) * len * t - bend * len * t * t, p[2] + (d[2] / l) * len * t];
    return taper([at(-0.06), at(0.3), at(0.65), at(1)], (t) => r * (t < 0.25 ? 0.75 + t : 1 - Math.pow((t - 0.25) / 0.75, 1.3)) + 0.002, 7, 6);
  })));
}
const pair = (fn) => [-1, 1].flatMap(fn);

function head(k, core) {
  const { P, lit } = kit(), F = k.fighter, hd = put(k.hh, new THREE.Group(), 0, -0.04, 0.03), GL = core ? AMB : TEAL, GL2 = core ? AMB2 : TEAL2;
  const HR = core ? '#ffd07a' : '#ece8e2', HR2 = core ? '#ff8a2a' : '#c4bdb6', hot = { outline: true, ot: 1.04, emissive: core ? '#a04008' : undefined };
  const S = (par, r, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, o) => { const q = P(par, G.sph(r, 20, 14), c, x, y, z, rx, ry, rz, o); q.scale.set(sx, sy, sz); return q; };
  S(hd, 0.235, SK, 0, 0.03, -0.01, 0.95, 1.02, 1.0);                                                    // sọ
  S(hd, 0.17, SK, 0, -0.115, 0.07, 1.08, 0.85, 0.95);                                                   // hàm (râu che kín cằm)
  both((s) => {
    S(hd, 0.082, SK, s * 0.082, 0.078, 0.19, 1.25, 0.46, 0.75, 0.25, s * 0.25, -s * 0.24);              // gờ mày quạu
    P(hd, geo('obBrow' + s, () => taper([[s * 0.026, 0.055, 0.262], [s * 0.09, 0.088, 0.256], [s * 0.175, 0.118, 0.192]], (t) => 0.019 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8)) + 0.003, 8, 6)), HR, 0, 0, 0, 0, 0, 0, { ...hot, outline: false });
    S(hd, 0.05, '#3a1c16', s * 0.084, 0.03, 0.208, 1.2, 0.62, 0.5, 0, s * 0.35, -s * 0.14, flat);        // hốc mắt
    lit(hd, G.sph(0.036, 14, 10), GL2, s * 0.084, 0.026, 0.222, 0, s * 0.35, -s * 0.16).scale.set(1.2, 0.5, 0.45);
    lit(hd, G.sph(0.015, 8, 6), core ? '#ff5a1a' : '#0c8a7c', s * 0.08, 0.027, 0.237);
    S(hd, 0.075, SK3, s * 0.125, -0.03, 0.15, 0.95, 0.6, 0.75, 0, 0, s * 0.3, flat);                      // gò má
    S(hd, 0.055, SK, s * 0.228, 0.0, 0.0, 0.5, 1.15, 0.8); P(hd, G.tor(0.026, 0.008, 12), BONE, s * 0.24, -0.075, 0.01, 0, Math.PI / 2, 0, flat); // tai đeo khoen xương
  });
  P(hd, geo('obNoseH', () => taper([[0, 0.055, 0.215], [0, 0.01, 0.255], [0, -0.035, 0.272], [0, -0.055, 0.24]], (t) => 0.022 + 0.02 * t, 8, 8)), SK, 0, 0, 0); both((s) => S(hd, 0.022, SK, s * 0.027, -0.045, 0.247, 1, 0.8, 1, 0, 0, 0, flat));
  // sơn trận: hai vạch dọc qua mắt trái, một vạch ngang sống mũi; vết sẹo ở má phải
  lit(hd, cracks('War' + (core ? 1 : 0), [[[0.076, 0.185, 0.178], [0.088, 0.12, 0.236], [0.09, 0.085, 0.25]], [[0.09, -0.012, 0.226], [0.1, -0.06, 0.207], [0.104, -0.1, 0.19]], [[0.112, 0.175, 0.17], [0.12, 0.125, 0.216]], [[-0.02, 0.012, 0.268], [0.02, 0.006, 0.268]]], 0.011), GL);
  P(hd, cracks('Scar', [[[-0.15, 0.06, 0.18], [-0.135, 0.0, 0.205], [-0.15, -0.07, 0.188]]], 0.008), SK2, 0, 0, 0, 0, 0, 0, flat);
  // ria + râu dày, ba bím dài khoá vòng sắt
  P(hd, tufts('Mus', () => pair((s) => [[[s * 0.012, -0.075, 0.245], [s * 0.85, -0.5, 0.12], 0.17, 0.028, 0.5], [[s * 0.03, -0.085, 0.235], [s * 0.6, -0.9, 0.12], 0.16, 0.026, 0.3]])), HR, 0, 0, 0, 0, 0, 0, hot);
  P(hd, tufts('Beard', () => [[[0, -0.17, 0.18], [0, -1, 0.35], 0.3, 0.06], ...pair((s) => [[[s * 0.055, -0.17, 0.17], [s * 0.12, -1, 0.35], 0.27, 0.055], [[s * 0.11, -0.14, 0.13], [s * 0.3, -1, 0.25], 0.23, 0.052], [[s * 0.155, -0.09, 0.09], [s * 0.45, -1, 0.15], 0.19, 0.046], [[s * 0.185, -0.03, 0.05], [s * 0.5, -1, 0.1], 0.16, 0.038]])]), HR2, 0, 0, 0, 0, 0, 0, hot);
  for (const [x, l] of [[0, 4], [0.085, 3], [-0.085, 3]]) { const br = put(hd, new THREE.Group(), x, -0.34, 0.245); for (let i = 0; i < l; i++) S(br, 0.036 - i * 0.004, i % 2 ? HR : HR2, 0, -i * 0.052, i * 0.008, 1, 1.05, 0.9, 0, 0, 0, hot); P(br, G.cyl(0.03, 0.03, 0.03, 8), IR3, 0, -l * 0.052 + 0.014, l * 0.008); P(br, G.cone(0.022, 0.06, 6), HR, 0, -l * 0.052 - 0.03, l * 0.008, Math.PI, 0, 0, hot); (F.sways = F.sways || []).push({ g: br, amp: 0.05, ph: x * 20 }); }
  // bờm trắng vuốt ngược, đổ xuống gáy
  S(hd, 0.236, HR2, 0, 0.055, -0.04, 0.98, 1.03, 1.0, 0, 0, 0, { ...hot, outline: false }); // chân tóc phủ kín sọ sau
  P(hd, tufts('Mane', () => [[[0, 0.215, 0.1], [0, 0.35, -1], 0.42, 0.085, 0.5], [[0, 0.16, -0.12], [0, -0.1, -1], 0.4, 0.1, 0.7], [[0, 0.0, -0.18], [0, -0.7, -0.6], 0.42, 0.1, 0.4], ...pair((s) => [[[s * 0.09, 0.2, 0.09], [s * 0.25, 0.3, -1], 0.42, 0.08, 0.5], [[s * 0.165, 0.14, 0.05], [s * 0.4, 0.1, -1], 0.4, 0.075, 0.6], [[s * 0.12, 0.08, -0.14], [s * 0.35, -0.4, -0.8], 0.42, 0.095, 0.5], [[s * 0.2, 0.06, -0.03], [s * 0.45, -0.6, -0.6], 0.4, 0.07, 0.3], [[s * 0.1, -0.08, -0.17], [s * 0.3, -1, -0.45], 0.4, 0.085, 0.1]])]), HR, 0, 0, 0, 0, 0, 0, hot);
  // vòng sắt ôm trán, sừng xương mọc thành vương miện; sừng trước bên trái gãy cụt (dạng 2: mảnh gãy lơ lửng nối bằng ánh sáng)
  const band = P(hd, G.tor(0.232, 0.02, 26), IR, 0, 0.145, 0.0, Math.PI / 2 - 0.12, 0, 0); band.scale.set(0.97, 1.03, 1.5);
  const H = [[0, 0.215, 0.165, 0, 0.27, 0.042, 0], [1, 0.2, 0.135, 0.28, 0.27, 0.044, 0], [-1, 0.2, 0.135, 0.28, 0.27, 0.044, 0], [1, 0.14, 0.02, 0.62, 0.4, 0.058, 1], [-1, 0.14, 0.02, 0.62, 0.4, 0.058, 1]];
  H.forEach(([s, y, z, lean, len, r, big], i) => {
    const x = s * (big ? 0.225 : 0.12), brk = i === 1;
    const pts = brk ? [[0, 0, 0], [s * 0.02, 0.05, 0], [s * 0.035, 0.1, -0.01]] : [[0, 0, 0], [s * len * lean * 0.7, len * 0.45, -0.02], [s * len * lean * 0.85, len * 0.85, -0.05], [s * len * lean * 0.5, len * 1.2, -0.07]];
    P(hd, brk ? geo('obStump', () => taper(pts, (t) => r * (1 - t * 0.35), 5, 6)) : horn(i, pts, r), BONE, x, y, z); P(hd, G.cyl(r * 1.2, r * 1.35, 0.04, 8), IR2, x, y + 0.004, z, 0, 0, -s * 0.2);
    if (brk && core) { P(hd, geo('obTip', () => taper([[0, 0, 0], [0.015, 0.08, -0.01], [0, 0.17, -0.03]], (t) => 0.03 * (1 - t) + 0.004, 8, 6)), BONE, x + 0.04, y + 0.16, z - 0.01); lit(hd, G.sph(0.022, 8, 6), AMB, x + 0.037, y + 0.125, z - 0.005); }
  });
}

// áo choàng rách: tấm vải cong ôm lưng (tầng trên lông thú, viền dưới xơ)
function capeGeo() {
  return geo('obCape', () => {
    const W = 14, H = 10, pos = [], idx = [], uv = [], rag = [0.05, -0.04, 0.09, 0, -0.07, 0.06, 0.12, -0.03, 0.03, 0.1, -0.05, 0.02, 0.08, -0.06, 0.04];
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const u = i / W - 0.5, v = j / H, w = 0.78 + v * 0.36; pos.push(u * w, -v * (1.24 + (j === H ? rag[i] : 0)), u * u * 0.55 - 0.16 * v - Math.sin(i * 1.5) * 0.022 * v); uv.push(i / W, v); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * (W + 1) + i; idx.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); return q;
  });
}

export function dressObrakhan(k, core) {
  const { P, R, lit, halo } = kit(), tp = k.tp, body = k.body, F = k.fighter, GL = core ? AMB : TEAL, GL2 = core ? AMB2 : TEAL2;
  const S = (par, r, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, o) => { const q = P(par, G.sph(r, 20, 14), c, x, y, z, rx, ry, rz, o); q.scale.set(sx, sy, sz); return q; };
  F.noShield = true; F.sways = [];
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) a.sh.position.set(s * 0.41, 0.55, 0);
  for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) lg.hip.position.x = s * 0.18;
  // ---- thân cơ bắp: lưng chữ V, ngực, bụng sáu múi, sườn
  P(tp, G.cyl(0.355, 0.235, 0.54, 22), SK2, 0, 0.3, -0.02).scale.z = 0.68;
  both((s) => {
    S(tp, 0.15, SK, s * 0.245, 0.37, -0.03, 0.78, 1.45, 1.05);
    S(tp, 0.165, SK, s * 0.142, 0.465, 0.13, 1.2, 0.86, 0.66, 0, 0, s * 0.12);
    for (let r = 0; r < 3; r++) S(tp, 0.062, r % 2 ? SK : SK3, s * 0.06, 0.05 + r * 0.095, 0.155 + r * 0.008, 1.1, 0.82, 0.55, 0, 0, 0, { outline: true, ot: 1.03 });
    for (let r = 0; r < 3; r++) S(tp, 0.045, SK2, s * (0.165 + r * 0.014), 0.12 + r * 0.085, 0.115, 1.1, 0.62, 0.55, 0, 0, s * 0.3, flat);
    S(tp, 0.13, SK, s * 0.17, 0.67, -0.04, 1.25, 0.62, 0.9, 0, 0, -s * 0.45);
  });
  P(tp, G.cyl(0.12, 0.165, 0.2, 14), SK2, 0, 0.67, 0);
  if (!core) { // giáp sắt đen: mảnh giáp ngực bên trái, đai chéo, khoá xương; hình xăm xanh ngọc bên ngực phải
    for (const [r, c, y, z, sy] of [[0.186, IR, 0.44, 0.118, 0.78], [0.178, IR3, 0.485, 0.122, 0.72], [0.17, IR, 0.53, 0.112, 0.62]]) S(tp, r, c, 0.145, y, z, 1.2, sy, 0.72, -0.1, 0, 0.14, { outline: true, ot: 1.025 }); // giáp ngực: ba phiến sắt chồng nhau
    lit(tp, cracks('Plate', [[[0.08, 0.4, 0.252], [0.14, 0.455, 0.258], [0.12, 0.52, 0.25], [0.18, 0.58, 0.222]], [[0.14, 0.455, 0.258], [0.22, 0.44, 0.236]]], 0.011), TEAL);
    const strap = (y0, y1, w) => P(tp, geo('obStrap' + y0, () => taper([[0.24, y0, 0.12], [0.1, y0 * 0.6 + y1 * 0.4, 0.236], [-0.08, y0 * 0.3 + y1 * 0.7, 0.236], [-0.235, y1, 0.1]], () => w, 16, 6)), BELT, 0, 0, 0); strap(0.38, 0.1, 0.026); strap(0.31, 0.03, 0.022);
    P(tp, G.cyl(0.05, 0.05, 0.03, 8), BONE, 0.015, 0.215, 0.258, Math.PI / 2 - 0.1, 0, 0);
    lit(tp, cracks('Tat', [[[-0.07, 0.56, 0.2], [-0.13, 0.5, 0.236], [-0.1, 0.43, 0.242], [-0.17, 0.39, 0.222]], [[-0.13, 0.5, 0.236], [-0.21, 0.52, 0.21], [-0.26, 0.47, 0.178]], [[-0.17, 0.39, 0.222], [-0.24, 0.4, 0.178]]], 0.011), TEAL);
  } else { // giáp vỡ: lõi sao lộ giữa ngực, khe nứt hổ phách lan ra da, mảnh giáp còn sót hai bên sườn
    const c = F.obCore = put(tp, new THREE.Group(), 0, 0.45, 0.185);
    P(tp, geo('obHole', () => facet(new THREE.TorusGeometry(0.105, 0.03, 5, 10))), DK, 0, 0.45, 0.215); lit(c, G.sph(0.088, 18, 14), AMB2); halo(c, 0.12, AMB, 0.55, 0, 0, 0.01); halo(c, 0.18, '#ff7a1a', 0.26, 0, 0, 0.02);
    lit(tp, cracks('ChestCore', [[[0.1, 0.5, 0.232], [0.18, 0.55, 0.222], [0.28, 0.51, 0.17]], [[-0.1, 0.5, 0.232], [-0.19, 0.56, 0.218], [-0.29, 0.5, 0.165]], [[0.09, 0.39, 0.238], [0.17, 0.36, 0.215], [0.23, 0.25, 0.165]], [[-0.09, 0.39, 0.238], [-0.18, 0.35, 0.21], [-0.23, 0.24, 0.165]], [[0, 0.34, 0.225], [0.015, 0.22, 0.212], [-0.01, 0.1, 0.205], [0.01, 0.01, 0.2]], [[0, 0.555, 0.215], [-0.015, 0.66, 0.16]]], 0.016), GL);
    both((s) => R(tp, 41, IR, s * 0.27, 0.22, 0.08, 0.055, 0.12, 0.1, 0, 0, s * 0.2));
  }
  lit(tp, cracks('BackT', [[[0, 0.62, -0.215], [0.015, 0.45, -0.232], [-0.015, 0.25, -0.2], [0, 0.06, -0.175]]], 0.012), GL);
  head(k, core);
  // cổ áo lông thú quấn vai và áo choàng đỏ thẫm (dạng 2 cháy cụt, chỉ còn lông)
  P(tp, tufts('Fur' + (core ? 1 : 0), () => Array.from({ length: 20 }, (_, i) => { const a = (i / 19 - 0.5) * 4.3 + Math.PI; return [[Math.sin(a) * 0.3, 0.68 + (i % 2) * 0.035, Math.cos(a) * 0.17 - 0.03], [Math.sin(a) * 0.9, -0.75, Math.cos(a) * 0.75], 0.2 + (i % 3) * 0.03, 0.06]; })), FUR, 0, 0, 0);
  P(tp, tufts('FurB', () => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 3.2 + Math.PI; return [[Math.sin(a) * 0.29, 0.74, Math.cos(a) * 0.15 - 0.03], [Math.sin(a) * 0.8, -0.3, Math.cos(a) * 0.8], 0.17, 0.055]; })), FUR2, 0, 0, 0);
  if (!core) { const cp = put(tp, new THREE.Group(), 0, 0.64, -0.27); P(cp, capeGeo(), CLOTH, 0, 0, 0, 0, 0, 0, { side: THREE.DoubleSide }); F.sways.push({ g: cp, amp: 0.06, ph: 0.6 }); }
  // ---- tay: bắp tay trần; vai trái mang tảng giáp thiên thạch, vai phải để trần quấn da; bao tay sắt (dạng 2: từ khuỷu xuống hoá đá núi lửa)
  for (const [a, s] of [[k.L, 1], [k.R, -1]]) {
    S(a.sh, 0.155, SK, 0, 0, 0, 1.1, 1.05, 1.1); S(a.sh, 0.115, SK, 0, -0.2, 0.015, 1.05, 1.55, 1.12); S(a.sh, 0.075, SK3, 0, -0.18, 0.075, 0.9, 1.35, 0.7, 0, 0, 0, flat); S(a.el, 0.098, SK2, 0, -0.01, 0, 1, 0.9, 1);
    if (s > 0 && !core) { // vai trái: ba lớp vảy sắt, tảng thiên thạch và gai xương
      for (let i = 0; i < 3; i++) { const q = P(a.sh, geo('obPaul', () => new THREE.SphereGeometry(0.21, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.46)), i % 2 ? IR3 : IR, 0.03 + i * 0.02, 0.055 - i * 0.075, 0, 0, 0, -0.35 - i * 0.12, { outline: true, ot: 1.03, side: THREE.DoubleSide }); q.scale.set(1 - i * 0.05, 0.86, 1.02 - i * 0.05); }
      R(a.sh, 13, BA2, 0.07, 0.185, 0, 0.12, 0.085, 0.125, 0, 0, -0.35); lit(a.sh, cracks('Paul', [[[0.02, 0.215, 0.105], [0.09, 0.2, 0.125], [0.15, 0.13, 0.1]], [[0.09, 0.2, 0.125], [0.08, 0.14, 0.135]]], 0.011), TEAL);
      for (const [x, y, z, l, r] of [[0.15, 0.22, 0.05, 0.2, 0.85], [0.15, 0.2, -0.06, 0.17, 0.95], [0.03, 0.28, 0, 0.16, 0.2]]) P(a.sh, geo('obSp' + l, () => new THREE.ConeGeometry(0.038, l, 7)), BONE, x, y, z, 0, 0, -r);
    } else for (const y of [-0.11, -0.155]) P(a.sh, G.cyl(0.128, 0.124, 0.032, 14), y < -0.12 ? BONE2 : BELT, 0, y, 0.01, 0.1, 0, s * 0.08);
    if (!core) {
      S(a.el, 0.11, SK, 0, -0.1, 0, 1.05, 1.2, 1.08); P(a.el, G.cyl(0.128, 0.098, 0.22, 10), IR, 0, -0.205, 0); for (const y of [-0.105, -0.31]) P(a.el, G.tor(y > -0.2 ? 0.126 : 0.1, 0.014, 14), BONE2, 0, y, 0, Math.PI / 2, 0, 0, flat);
      P(a.el, geo('obFin', () => new THREE.ConeGeometry(0.03, 0.16, 5)), BONE, s * 0.115, -0.17, -0.03, -0.3, 0, -s * 0.55); lit(a.el, cracks('Br' + s, [[[s * 0.02, -0.13, 0.128], [-s * 0.02, -0.19, 0.12], [s * 0.015, -0.25, 0.112]]], 0.01), TEAL);
      S(a.hand, 0.092, SK2, 0, -0.02, 0.01, 1.05, 1, 1); P(a.hand, G.box(0.15, 0.05, 0.13), IR2, 0, 0.025, 0.01);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.045; S(a.hand, 0.032, SK, x, -0.09, 0.045, 0.95, 1.5, 1.25); } S(a.hand, 0.032, SK, -s * 0.085, -0.05, 0.055, 1, 1.6, 1.1, 0, 0, s * 0.3);
    } else {
      R(a.el, 17, BA2, 0, -0.17, 0, 0.142, 0.175, 0.145); R(a.el, 18, BA, s * 0.05, -0.14, 0.03, 0.095, 0.13, 0.1, 0, 0, s * 0.12); R(a.el, 16, BA2, 0, -0.02, -0.01, 0.11, 0.07, 0.112);
      lit(a.el, cracks('El' + s, [[[0, -0.03, 0.128], [s * 0.02, -0.14, 0.15], [-s * 0.02, -0.24, 0.14], [s * 0.01, -0.33, 0.108]], [[s * 0.02, -0.14, 0.15], [s * 0.1, -0.2, 0.12]]], 0.016), GL); lit(a.sh, cracks('ShC' + s, [[[0, -0.3, 0.12], [s * 0.03, -0.2, 0.145], [-s * 0.01, -0.1, 0.15], [s * 0.05, 0.0, 0.165]], [[s * 0.03, -0.2, 0.145], [s * 0.1, -0.16, 0.1]]], 0.013), GL);
      const h = 1.45; R(a.hand, 19, BA2, 0, -0.03, 0.01, 0.095 * h, 0.09 * h, 0.095 * h);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.048 * h; R(a.hand, 20 + (i % 2), i % 2 ? BA3 : BA, x, -0.085 * h, 0.05 * h, 0.03 * h, 0.05 * h, 0.05 * h); lit(a.hand, stoneGeo(22, 0), i % 2 ? AMB2 : AMB, x, -0.105 * h, 0.095 * h).scale.setScalar(0.017 * h); }
      R(a.hand, 21, BA, -s * 0.09 * h, -0.05 * h, 0.05 * h, 0.033 * h, 0.055 * h, 0.04 * h, 0, 0, s * 0.3);
    }
  }
  // ---- hông: thắt lưng da to bản, khoá sắt, răng thú; phiến giáp che đùi, khố đỏ thẫm
  S(body, 0.25, BELT, 0, -0.08, 0, 1.05, 0.78, 0.9); P(body, G.cyl(0.272, 0.268, 0.115, 22), FUR2, 0, 0.03, 0).scale.z = 0.84; for (const y of [-0.022, 0.082]) { const r = P(body, G.tor(0.27, 0.012, 24), IR3, 0, y, 0, Math.PI / 2, 0, 0, flat); r.scale.y = 0.84; }
  P(body, G.cyl(0.085, 0.085, 0.045, 8), IR, 0, 0.03, 0.235, Math.PI / 2, 0, 0); P(body, G.cyl(0.06, 0.06, 0.05, 8), BONE2, 0, 0.03, 0.24, Math.PI / 2, 0, 0, flat); lit(body, cracks('Buck', [[[-0.03, 0.055, 0.27], [0.005, 0.03, 0.27], [-0.01, 0.0, 0.27]], [[0.005, 0.03, 0.27], [0.035, 0.045, 0.27]]], 0.009), GL);
  for (const i of [-4, -3, -2, 2, 3, 4]) { const q = i * 0.36; P(body, geo('obTooth', () => new THREE.ConeGeometry(0.024, 0.085, 6)), BONE, Math.sin(q) * 0.285, -0.045, Math.cos(q) * 0.24, Math.PI, q, 0); }
  const rag = (key, w, l, c, x, z, ry, ph) => {
    const g = put(body, new THREE.Group(), x, -0.02, z, 0, ry, 0);
    P(g, geo('obRag' + key, () => { const q = new THREE.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(w * 0.56, -l * 0.7); q.lineTo(w * 0.36, -l * 0.86); q.lineTo(w * 0.24, -l * 0.72); q.lineTo(w * 0.02, -l); q.lineTo(-w * 0.18, -l * 0.8); q.lineTo(-w * 0.4, -l * 0.94); q.lineTo(-w * 0.56, -l * 0.62); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.018, bevelEnabled: false }); }), c, 0, 0, 0, 0, 0, 0, { outline: true, ot: 1.02 });
    F.sways.push({ g, amp: 0.07, ph });
  };
  rag('F', 0.24, 0.6, CLOTH, 0, 0.225, 0, 0); rag('F2', 0.12, 0.46, CLOTH2, 0.09, 0.238, 0.12, 0.8); rag('B', 0.36, 0.6, CLOTH2, 0, -0.225, Math.PI, 1.6);
  both((s) => { for (let i = 0; i < 2; i++) { const q = P(body, geo('obTas', () => { const g = new THREE.CylinderGeometry(0.11, 0.135, 0.2, 5, 1); g.scale(0.42, 1, 1.15); return facet(g); }), i ? IR3 : IR, s * (0.262 + i * 0.018), -0.07 - i * 0.13, 0.03, 0, 0, s * (0.16 + i * 0.05)); q.scale.setScalar(1 - i * 0.08); } });
  // ---- chân: quần da tối, ống chân bọc sắt, gối gai xương, ủng
  for (const [lg, s] of [[k.LL, 1], [k.LR, -1]]) {
    S(lg.hip, 0.155, BELT, s * 0.01, -0.16, 0.01, 1.05, 1.5, 1.12); S(lg.knee, 0.112, BELT, 0, -0.01, 0, 1.05, 1, 1.08); S(lg.knee, 0.118, FUR2, 0, -0.14, -0.02, 1.02, 1.3, 1.1);
    P(lg.knee, geo('obGrv', () => { const g = new THREE.CylinderGeometry(0.135, 0.108, 0.27, 7, 1); return facet(g); }), IR, 0, -0.22, 0.012); for (const y of [-0.1, -0.345]) P(lg.knee, G.tor(y > -0.2 ? 0.134 : 0.11, 0.014, 14), BONE2, 0, y, 0.012, Math.PI / 2, 0, 0, flat);
    P(lg.knee, geo('obKneeP', () => facet(new THREE.ConeGeometry(0.09, 0.12, 5))), IR3, 0, 0.0, 0.115, 1.2, 0, 0); P(lg.knee, geo('obKnee', () => new THREE.ConeGeometry(0.032, 0.14, 6)), BONE, 0, 0.03, 0.175, 0.8, 0, 0);
    lit(lg.knee, cracks('Gr' + s, [[[0, -0.14, 0.15], [s * 0.02, -0.21, 0.143], [-s * 0.01, -0.29, 0.132]], [[s * 0.02, -0.21, 0.143], [s * 0.07, -0.24, 0.12]]], 0.01), GL);
    S(lg.knee, 0.12, IR2, 0, -0.425, 0.05, 1.05, 0.62, 1.55); P(lg.knee, geo('obToe', () => facet(new THREE.SphereGeometry(0.1, 7, 5))), IR3, 0, -0.43, 0.19, 0, 0, 0).scale.set(1.05, 0.55, 0.8);
  }
  if (core) { // vành thiên thạch lơ lửng sau lưng, giữa các mảnh là tia sáng hổ phách
    const ring = put(tp, new THREE.Group(), 0, 0.55, -0.46);
    lit(ring, geo('obRing', () => new THREE.TorusGeometry(0.76, 0.008, 5, 48)), AMB);
    for (let i = 0; i < 9; i++) { const q = i / 9 * 6.283 + 0.2, r = 0.76, z = 0.07 + (i % 3) * 0.022; R(ring, 32 + (i % 3), i % 2 ? BA : BA2, Math.cos(q) * r, Math.sin(q) * r, 0, z, z * 1.35, z, 0, i, q); lit(ring, stoneGeo(22, 0), AMB2, Math.cos(q + 0.35) * r, Math.sin(q + 0.35) * r, 0).scale.setScalar(0.018); }
    F.sways.push({ g: ring, amp: 0.05, ph: 0.4 });
    F.hideW = true; F.idleOv = [-0.35, 0.42, -0.95, 0, 0.06, 0, -0.35, 0.42, -0.95];
  }
}

// Đại đao thiên thạch: bản đao một lưỡi rất rộng, sống đao là đá thô, mép lưỡi và rãnh giữa rực xanh ngọc; mũi đao vát chéo. Trục +Y, lưỡi ở phía −X.
export function starCleaver(g) {
  const { P, R, lit } = kit();
  P(g, G.cyl(0.036, 0.04, 0.66, 8), BELT, 0, -0.08, 0); for (let i = 0; i < 7; i++) P(g, G.tor(0.04, 0.009, 9), CLOTH, 0, -0.34 + i * 0.075, 0, Math.PI / 2, 0, 0.3, flat);
  R(g, 33, BONE2, 0, -0.44, 0, 0.06, 0.07, 0.06); R(g, 24, BA2, 0.01, 0.29, 0, 0.16, 0.085, 0.085);
  const ex = (key, pts, d, bev) => geo('obCl' + key, () => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); const q = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1 }); q.translate(0, 0, -d / 2); return q; });
  P(g, ex('Blade', [[0.1, 0.32], [-0.13, 0.32], [-0.24, 0.5], [-0.27, 1.0], [-0.25, 1.55], [0.02, 1.95], [0.12, 1.62], [0.1, 1.1]], 0.05, 0.012), '#5a6272', 0, 0, 0, 0, 0, 0, { outline: true, ot: 1.02 });
  P(g, ex('Face', [[0.02, 0.42], [-0.1, 0.42], [-0.17, 0.56], [-0.19, 1.0], [-0.17, 1.5], [0.0, 1.74], [0.06, 1.55], [0.03, 1.1]], 0.082, 0), BA2, 0, 0, 0, 0, 0, 0, flat);
  for (const z of [-0.043, 0.043]) lit(g, cracks('Bl' + (z > 0 ? 1 : 0), [[[-0.07, 0.42, z], [-0.02, 0.62, z], [-0.1, 0.82, z], [-0.05, 1.05, z], [-0.11, 1.28, z], [-0.04, 1.5, z], [-0.02, 1.7, z]], [[-0.02, 0.62, z], [0.04, 0.72, z]], [[-0.1, 0.82, z], [-0.17, 0.92, z]], [[-0.11, 1.28, z], [-0.17, 1.4, z]]], 0.015), TEAL);
  lit(g, geo('obEdge', () => taper([[-0.135, 0.33, 0], [-0.25, 0.5, 0], [-0.283, 1.0, 0], [-0.262, 1.56, 0], [0.018, 1.97, 0]], () => 0.013, 30, 5)), TEAL);
  // sống đao: đá thiên thạch thô bám dọc
  for (const [y, x, s, i] of [[0.48, 0.1, 0.095, 0], [0.68, 0.12, 0.11, 1], [0.92, 0.11, 0.09, 2], [1.12, 0.13, 0.115, 0], [1.36, 0.13, 0.095, 1], [1.58, 0.12, 0.075, 2]]) R(g, 32 + i, i % 2 ? BA3 : BA2, x, y, 0, s, s * 1.25, s * 0.75, 0, 0, i);
}
