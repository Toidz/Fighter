// Rika – lời nguyền của Yuta, dựng theo ảnh mẫu người dùng gửi:
// đầu vòm trắng chia múi (không mắt) trùm trên cái miệng ngoác đầy nanh, tóc trắng dày cuộn vòng sau đầu, thân gầy trơ xương sườn,
// hai cánh tay xương dài có khuỷu, ngón nhọn; từ eo trở xuống là thân rắn đen uốn khúc.
// Khối được gộp theo từng khớp + từng màu, chỉ dựng một lần; mỗi Rika có bộ vật liệu riêng để mờ dần.
import * as THREE from 'three';
import { toon } from './gfx.js';
import { merge, taper } from './sculpt.js';

const PI = Math.PI, V = (a) => new THREE.Vector3(...a), Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);
const SKIN = '#f3f1f2', SKIN2 = '#c6c2cc', LINE = '#45414e', BLACK = '#1d1a22', SHEEN = '#45414f', TOOTH = '#fbf6ea', GUM = '#8c2430', MAW = '#32060d', NAIL = '#a9a4b2', HAIR = '#f6f5f7', HAIR2 = '#d9d6df', AURA = '#b04aff';
const BONE = 1.15, WRIST = 2.05; // dài bắp tay = cẳng tay; vị trí cổ tay khi duỗi bằng 1

let model = null; // [{ slot, col, line, geo }]
function sculpt() {
  const bag = new Map(), hulls = new Map();
  const add = (slot, col, g, line = 0.014) => {
    const k = slot + '|' + col; if (!bag.has(k)) bag.set(k, { slot, col, list: [] }); bag.get(k).list.push(g);
    if (line) { if (!hulls.has(slot)) hulls.set(slot, []); hulls.get(slot).push(merge([g], line)); }
  };
  const place = (g, p, rot = [0, 0, 0], sc = [1, 1, 1]) => g.applyMatrix4(new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(sc)));
  const e = (slot, r, p, rot, col = SKIN, line) => add(slot, col, place(new THREE.SphereGeometry(1, 20, 14), p, rot, r), line);
  const tube = (slot, pts, rf, col = SKIN, seg = 14, rad = 8, line) => add(slot, col, taper(pts, typeof rf === 'number' ? () => rf : rf, seg, rad), line);
  const cut = (slot, pts, r = 0.012, col = LINE) => tube(slot, pts, (t) => r * (0.2 + 0.8 * Math.sin(PI * t)), col, 12, 5, 0); // nét rãnh nhọn hai đầu
  const spike = (slot, p, dir, r, len, col, line = 0.007) => { const d = V(dir).normalize(), g = new THREE.ConeGeometry(r, len, 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d)); g.translate(p[0] + d.x * len / 2, p[1] + d.y * len / 2, p[2] + d.z * len / 2); add(slot, col, g, line); };

  /* ---- thân trên: gù, lồng ngực trơ xương, bụng hóp */
  const CC = [0, 0.98, 0.08], CR = [0.5, 0.52, 0.38];
  const chest = (a, y, k = 1.01) => { const c = Math.sqrt(Math.max(0.02, 1 - ((y - CC[1]) / CR[1]) ** 2)); return [Math.sin(a) * CR[0] * c * k, y, CC[2] + Math.cos(a) * CR[2] * c * k]; }; // điểm trên mặt lồng ngực
  e('body', CR, CC); e('body', [0.5, 0.3, 0.34], [0, 1.3, -0.06], [0.3, 0, 0]);
  tube('body', [[0, 0.9, 0.06], [0, 0.6, 0.03], [0, 0.4, -0.01], [0, 0.22, -0.06]], (t) => 0.33 - 0.1 * Math.min(1, t * 1.5), SKIN, 14, 18);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) { // xương sườn nổi, khe tối ở giữa
      const y = 1.14 - i * 0.105, w = 1.75, R = (k, dy) => [0, 1, 2, 3, 4].map((j) => { const t = j / 4; return chest(s * (0.16 + i * 0.035 + (w - 0.16) * t), y + dy - 0.05 * Math.sin(t * PI) + t * 0.09, k); });
      tube('body', R(1.0, 0), (t) => 0.034 * (0.55 + 0.45 * Math.sin(PI * (0.15 + t * 0.7))), SKIN, 14, 7, 0.006); cut('body', R(1.015, -0.052), 0.022);
    }
    e('body', [0.23, 0.1, 0.07], [s * 0.24, 1.24, 0.35], [0.1, s * 0.5, s * 0.22]);                                                    // cơ ngực teo
    tube('body', [[s * 0.05, 1.38, 0.4], [s * 0.3, 1.45, 0.34], [s * 0.64, 1.42, 0.12]], (t) => 0.045 + 0.02 * Math.abs(t - 0.5), SKIN, 12, 7, 0.009); // xương đòn
    tube('body', [[s * 0.1, 1.72, 0.12], [s * 0.35, 1.56, 0.02], [s * 0.66, 1.4, 0.06]], (t) => 0.13 - t * 0.02, SKIN, 12, 10);        // cầu vai
    e('body', [0.2, 0.19, 0.2], [s * 0.68, 1.32, 0.1]); e('body', [0.09, 0.07, 0.1], [s * 0.72, 1.47, 0.08], undefined, SKIN, 0.008); // khớp vai nhô
    tube('body', [[s * 0.5, 1.4, -0.22], [s * 0.3, 1.22, -0.36], [s * 0.24, 0.92, -0.33]], (t) => 0.055 * Math.sin(PI * (0.04 + t * 0.9)), SKIN, 12, 8, 0.009);                                                  // bả vai
    cut('body', [[s * 0.1, 0.62, 0.35], [s * 0.12, 0.54, 0.31], [s * 0.1, 0.47, 0.27]], 0.012);                                        // bụng hóp
  }
  cut('body', [[0, 1.3, 0.42], [0, 1.02, 0.475], [0, 0.72, 0.42]], 0.018); cut('body', [[0, 0.62, 0.37], [0, 0.54, 0.33], [0, 0.47, 0.29]], 0.012);
  for (let i = 0; i < 8; i++) e('body', [0.05, 0.045, 0.06], [0, 1.42 - i * 0.14, -0.33 + Math.abs(i - 1.5) * 0.02 + i * 0.012], undefined, SKIN2, 0.007); // đốt sống
  tube('body', [[0, 1.35, 0.05], [0, 1.6, 0.18], [0, 1.82, 0.42]], (t) => 0.25 - t * 0.04, SKIN, 12, 14);                               // cổ
  for (const s of [-1, 1]) tube('body', [[s * 0.1, 1.36, 0.36], [s * 0.17, 1.55, 0.38], [s * 0.2, 1.75, 0.48]], 0.045, SKIN, 10, 7, 0.008); // gân cổ

  /* ---- thân rắn đen: loang lên eo, uốn khúc rồi cuộn trên mặt đất, chóp vểnh lên */
  const TL = [[0, 0.42, -0.02], [0, 0.1, -0.1], [-0.06, -0.35, -0.2], [-0.2, -0.8, -0.22], [-0.1, -1.18, 0.02], [0.35, -1.32, 0.22], [0.85, -1.33, 0.02], [0.88, -1.34, -0.5], [0.3, -1.36, -0.78], [-0.45, -1.36, -0.72], [-0.98, -1.35, -0.3], [-1.0, -1.32, 0.3], [-0.72, -1.2, 0.62], [-0.6, -0.95, 0.72], [-0.74, -0.78, 0.66]];
  tube('tail', TL, (t) => (t < 0.25 ? 0.285 - 0.02 * Math.sin(t * 4 * PI) : 0.285 * Math.pow(1 - (t - 0.25) / 0.75, 0.62)) + 0.008, BLACK, 90, 18);
  const tc = new THREE.CatmullRomCurve3(TL.map(V)), fr = tc.computeFrenetFrames(60, false); // vệt bóng xám dọc thân rắn
  for (let i = 0; i < 16; i++) {
    const a = 0.4 + i * 2.4, k0 = 3 + i * 3, P = []; for (let j = 0; j <= 4; j++) { const k = k0 + j * 1.5 | 0, t = k / 60, r = (t < 0.25 ? 0.283 : 0.283 * Math.pow(1 - (t - 0.25) / 0.75, 0.62)), c = tc.getPointAt(t); c.addScaledVector(fr.normals[k], Math.cos(a) * r).addScaledVector(fr.binormals[k], Math.sin(a) * r); P.push(c.toArray()); }
    cut('tail', P, 0.018, SHEEN);
  }
  for (let i = 0; i < 26; i++) { // mép đen loang lổ: vệt nhọn và đốm bắn lên bụng
    const a = i / 26 * PI * 2, j = ((i * 7) % 5) / 5, y = 0.36 + j * 0.1, r = 0.262, x = Math.sin(a), z = Math.cos(a), cz = 0.0;
    e('tail', [0.04 + j * 0.012, 0.1 + j * 0.07, 0.02], [x * r, y, cz - 0.02 + z * r], [0, a, 0], BLACK, 0);
    if (i % 2) e('tail', [0.022, 0.028, 0.012], [x * (r + 0.004), y + 0.17 + j * 0.05, cz + z * (r + 0.004)], [0, a, 0], BLACK, 0);
  }

  /* ---- đầu: vòm chia múi như vỏ hạt, hai cực ở đỉnh sau và mép trên miệng */
  const DC = V([0, 0.22, 0]), DQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.72, 0, 0)), DR = V([0.56, 0.72, 0.56]), NL = 13;
  const dome = (ph, th, lift = 0) => { // ph: kinh tuyến, th: 0 = đỉnh sau, PI = mép miệng
    const s = Math.sin(th), lobe = Math.abs(Math.sin(ph * NL / 2)), k = 0.93 + 0.07 * Math.pow(lobe, 0.55) * Math.min(1, s * 1.6) + lift, w = 1 + 0.1 * Math.cos(th); // phình phía đỉnh, thon về miệng
    return new THREE.Vector3(Math.sin(ph) * s * DR.x * k * w, Math.cos(th) * DR.y * (0.97 + lift), Math.cos(ph) * s * DR.z * k * w).applyQuaternion(DQ).add(DC);
  };
  { const N = NL * 8, H = 26, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= H; j++) { pos.push(...dome(i / N * PI * 2, j / H * PI).toArray()); uv.push(i / N, j / H); if (i < N && j < H) { const k = i * (H + 1) + j; idx.push(k, k + 1, k + H + 1, k + 1, k + H + 2, k + H + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); add('head', SKIN, g, 0.016); }
  for (let i = 0; i < NL; i++) { const P = []; for (let j = 0; j <= 8; j++) P.push(dome(i / NL * PI * 2, 0.2 + j / 8 * 2.75, 0.004).toArray()); tube('head', P, (t) => 0.013 * (0.35 + 0.65 * Math.sin(PI * t)), LINE, 22, 5, 0); } // khe giữa các múi
  // miệng: hàm trên vòng cung dưới vòm, hàm dưới chữ U trễ xuống
  const up = (a) => [0.38 * Math.sin(a), -0.29 - 0.38 * (1 - Math.cos(a)), 0.1 + 0.4 * Math.cos(a)], lo = (a) => [0.31 * Math.sin(a), -0.9 + 0.3 * (1 - Math.cos(a)), 0.12 + 0.4 * Math.cos(a)];
  const arc = (f, A, n = 8) => Array.from({ length: n + 1 }, (_, i) => f(-A + 2 * A * i / n));
  e('head', [0.43, 0.36, 0.37], [0, -0.24, 0.04]); e('head', [0.31, 0.26, 0.34], [0, -0.66, 0.12], [-0.1, 0, 0], MAW, 0); e('head', [0.13, 0.05, 0.24], [0, -0.74, 0.26], [-0.25, 0, 0], GUM, 0);        // khoang miệng, lưỡi
  tube('head', arc(up, 1.75), (t) => 0.05 - 0.018 * Math.sin(PI * t), SKIN, 26, 9, 0.012); tube('head', arc((a) => { const q = up(a); return [q[0] * 0.93, q[1] - 0.03, q[2] * 0.95]; }, 1.6), 0.03, GUM, 24, 7, 0);
  tube('head', arc(lo, 1.75), (t) => 0.06 + 0.022 * Math.sin(PI * t), SKIN, 26, 9, 0.012); tube('head', arc((a) => { const q = lo(a); return [q[0] * 0.95, q[1] + 0.052, q[2] * 0.96]; }, 1.6), 0.034, GUM, 24, 7, 0);
  e('head', [0.15, 0.08, 0.13], [0, -0.955, 0.4], [0.3, 0, 0]); e('head', [0.24, 0.12, 0.26], [0, -0.86, 0.1], [-0.2, 0, 0]);                              // cằm, đáy hàm
  for (let i = 0; i < 15; i++) { // nanh dài nhọn, giữa dài nhất, xen kẽ dài ngắn
    const a = (i / 14 * 2 - 1) * 1.45, c = Math.cos(a), q = up(a), w = lo(a), l = (0.13 + 0.13 * c) * (i % 2 ? 0.72 : 1);
    spike('head', [q[0] * 0.94, q[1] - 0.025, q[2] * 0.97], [-Math.sin(a) * 0.12, -1, -0.02], 0.031, l + 0.03, TOOTH); spike('head', [w[0] * 0.95, w[1] + 0.045, w[2] * 0.98], [Math.sin(a) * 0.08, 1, 0.04], 0.028, l * 0.82 + 0.02, TOOTH);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (1.45 + i * 0.17), q = up(a), w = lo(a); tube('head', [q, [(q[0] + w[0]) / 2 + s * 0.035, (q[1] + w[1]) / 2, (q[2] + w[2]) / 2], w], (t) => 0.02 + 0.03 * Math.abs(t - 0.5), i % 2 ? SKIN2 : SKIN, 10, 7, 0.007); } // dây cơ căng ở khoé miệng

  /* ---- tóc: ống dày cuộn vòng thành búi sau đầu, vài lọn buông sau lưng */
  for (let i = 0; i < 24; i++) {
    const a = ((i * 0.618) % 1 * 2 - 1) * 1.35, u = ((i * 7) % 10) / 10, w = (i % 2 ? 1 : -1) * (0.16 + u * 0.14), h = u * 0.5 - 0.05, k = 0.62 + ((i * 3) % 7) / 7 * 0.5, sx = Math.sin(a), cz = -Math.cos(a) * 0.85;
    const q = (r, y, side) => [sx * r * k + Math.cos(a) * side, y, cz * r * k - 0.12 + sx * side * 0.6];
    tube('hair', [q(0.3, 0.45, 0), q(0.62, 0.86 + h, w * 0.3), q(0.95, 0.84 + h, w), q(1.08, 0.42 + h * 0.6, w * 1.4), q(0.86, 0.1 + h * 0.4, w * 1.1), q(0.6, 0.3 + h * 0.5, w * 0.2), q(0.74, 0.58 + h * 0.6, -w * 0.6), q(0.98, 0.5 + h * 0.4, -w * 1.1)], (t) => 0.064 * (1 - Math.pow(t, 4) * 0.97), i % 3 ? HAIR : HAIR2, 72, 9, 0.012);
  }
  for (let i = 0; i < 9; i++) {
    const x = (i / 8 * 2 - 1), j = ((i * 5) % 7) / 7, w = (((i * 4) % 9) / 8 - 0.5) * 0.3;
    tube('hair', [[x * 0.3, 0.4, -0.3], [x * 0.6, 0.45, -0.72], [x * 0.75 + w, -0.05, -0.95], [x * 0.7 - w, -0.55 - j * 0.2, -0.92], [x * 0.78 + w, -0.95 - j * 0.4, -1.05], [x * 0.8 + w * 2, -1.1 - j * 0.45, -1.25]], (t) => 0.066 * (1 - Math.pow(t, 3) * 0.97), i % 2 ? HAIR : HAIR2, 44, 9, 0.012);
  }

  /* ---- tay (dọc trục +Z): da bọc xương, gân nổi, khuỷu nhọn */
  tube('upper', [[0, 0, -0.04], [0, 0, 0.3], [0, 0, 0.7], [0, 0, BONE]], (t) => 0.1 + 0.05 * Math.sin(PI * Math.min(1, t * 1.25)) - 0.012 * t, SKIN, 16, 12);
  e('upper', [0.07, 0.07, 0.3], [0, -0.07, 0.48], undefined, SKIN, 0.008); e('upper', [0.055, 0.06, 0.34], [0.02, 0.085, 0.55], undefined, SKIN, 0.008);
  e('fore', [0.115, 0.11, 0.12], [0, 0, 0]); spike('fore', [0, 0.05, 0.02], [0, 0.5, -1], 0.07, 0.2, SKIN, 0.01);
  tube('fore', [[0, 0, 0], [0, 0, 0.35], [0, 0, 0.75], [0, 0, BONE]], (t) => 0.095 + 0.045 * Math.sin(PI * Math.min(1, t * 1.7)) * (t < 0.59 ? 1 : 0) - 0.02 * t, SKIN, 18, 12);
  for (const [x, y] of [[0.06, 0.05], [-0.06, 0.045], [0.0, -0.075]]) tube('fore', [[x * 1.2, y * 1.2, 0.08], [x * 1.5, y * 1.5, 0.42], [x * 0.9, y * 1.1, 0.85], [x * 0.8, y, BONE]], (t) => 0.035 - t * 0.015, SKIN, 14, 7, 0.006); // gân cẳng tay
  for (const sl of ['upper', 'fore']) for (const a of [0.3, 1.5, 2.7, 4.2, 5.3]) { const R = (k) => k * (sl === 'upper' ? 0.152 : 0.15); cut(sl, [[Math.cos(a) * R(0.95), Math.sin(a) * R(0.95), 0.2], [Math.cos(a + 0.2) * R(1), Math.sin(a + 0.2) * R(1), 0.45], [Math.cos(a + 0.1) * R(0.68), Math.sin(a + 0.1) * R(0.68), 0.9]], 0.01); }
  // bàn tay: gầy, xương bàn nổi, ngón rất dài và nhọn
  e('hand', [0.075, 0.06, 0.1], [0, 0, 0.0]); e('hand', [0.19, 0.055, 0.21], [0, 0, 0.2]);
  for (let i = 0; i < 4; i++) {
    const x = -0.17 + i * 0.113, len = 0.4 - Math.abs(i - 1.4) * 0.035; tube('hand', [[x * 0.35, 0.03, 0.02], [x * 0.75, 0.055, 0.2], [x, 0.03, 0.38]], 0.024, SKIN, 8, 7, 0.006); if (i < 3) cut('hand', [[x * 0.5 + 0.03, 0.055, 0.1], [x * 0.85 + 0.05, 0.06, 0.22], [x + 0.056, 0.045, 0.33]], 0.01);
    e('f0' + i, [0.05, 0.048, 0.052], [0, 0, 0], undefined, SKIN, 0.008); tube('f0' + i, [[0, 0, 0], [0, 0.008, len / 2], [0, 0, len]], (t) => 0.034 + 0.012 * Math.abs(t * 2 - 1), SKIN, 8, 8, 0.008);
    e('f1' + i, [0.046, 0.044, 0.046], [0, 0, 0], undefined, SKIN, 0.008); tube('f1' + i, [[0, 0, 0], [0, 0.012, len * 0.5], [0, 0, len * 0.95]], (t) => 0.038 - t * 0.014, SKIN, 8, 8, 0.008);
    tube('f1' + i, [[0, 0.004, len * 0.88], [0, 0.0, len * 1.1], [0, -0.04, len * 1.42]], (t) => 0.026 * (1 - t) + 0.002, NAIL, 8, 7, 0.006);
  }
  tube('thumb', [[0, 0, -0.04], [0, 0.01, 0.16], [0, 0, 0.32]], (t) => 0.05 - t * 0.018, SKIN, 8, 8, 0.008); tube('thumb', [[0, 0, 0.3], [0, 0, 0.42], [0, -0.03, 0.54]], (t) => 0.028 * (1 - t) + 0.002, NAIL, 8, 7, 0.006);

  const res = []; for (const { slot, col, list } of bag.values()) res.push({ slot, col, geo: merge(list) });
  for (const [slot, list] of hulls) res.push({ slot, line: true, geo: merge(list) });
  return res;
}

// trả về các khớp cho rikaTick / armPose (heroes.js); arm.reach(ext): đặt cổ tay ở WRIST * ext, khuỷu tự gập hoặc tay kéo dài ra
export function buildRika() {
  if (!model) model = sculpt();
  const grp = new THREE.Group(), body = new THREE.Group(), mats = [], cache = new Map(); grp.add(body);
  const mat = (q) => { const k = q.line ? 'line' : q.col; if (!cache.has(k)) { const m = q.line ? new THREE.MeshBasicMaterial({ color: 0x17141c, side: THREE.BackSide }) : toon(q.col).clone(); m.transparent = true; mats.push([m, 1]); cache.set(k, m); } return cache.get(k); };
  const fill = (g, slot) => { for (const q of model) if (q.slot === slot) { const m = new THREE.Mesh(q.geo, mat(q)); if (q.line) m.userData.outline = true; g.add(m); } return g; };
  const node = (par, slot, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return slot ? fill(g, slot) : g; };
  fill(body, 'body'); const tail = node(body, 'tail'), head = node(body, 'head', 0, 1.8, 0.6), hair = node(head, 'hair'); head.rotation.x = 0.3;
  const arms = [-1, 1].map((s) => {
    const pv = node(body, null, s * 0.68, 1.32, 0.1), upper = node(pv, 'upper'), fore = node(pv, 'fore'), hand = node(pv, 'hand', 0, 0, WRIST), fingers = []; hand.scale.setScalar(1.5);
    for (let i = 0; i < 4; i++) { const f0 = node(hand, 'f0' + i, -0.17 + i * 0.113, 0.01, 0.38); f0.rotation.y = (i - 1.5) * 0.13; fingers.push([f0, node(f0, 'f1' + i, 0, 0, 0.4 - Math.abs(i - 1.4) * 0.035)]); }
    const th = node(hand, 'thumb', -s * 0.15, -0.02, 0.12); th.rotation.set(0.3, -s * 0.75, 0);
    const el = new THREE.Vector3(), d = new THREE.Vector3();
    const reach = (ext) => {
      const w = WRIST * ext, k = Math.max(1, w / (BONE * 1.985)), L = BONE * k, h = Math.sqrt(Math.max(0, L * L - w * w / 4)); // k > 1: tay vươn dài quá tầm xương
      el.set(s * 0.995 * h, 0.1 * h, w / 2); upper.scale.z = fore.scale.z = k;
      upper.quaternion.setFromUnitVectors(Z, d.copy(el).normalize()); fore.position.copy(el); fore.quaternion.setFromUnitVectors(Z, d.set(-el.x, -el.y, w / 2).normalize()); hand.position.z = w;
    };
    reach(1); return { s, pv, hand, fingers, reach };
  });
  // hào quang chú lực tím nhạt (không che Rika)
  const ag = new THREE.LatheGeometry([[0.3, -1.6], [0.9, -0.8], [1.3, 0.3], [1.45, 1.2], [1.15, 2.0], [0.5, 2.5], [0.05, 2.7]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
  const aura = [1, 0.8].map((k) => { const m = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: AURA, transparent: true, opacity: 0.02, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.scale.set(k, 1, k); body.add(m); return m; });
  return { grp, body, head, hair, arms, mats, aura, tail };
}
