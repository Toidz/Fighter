// Nặn cơ bắp cho nhân vật đã mặc đồ xong: vai rộng, ngực nở, bụng múi, bắp tay – cẳng tay – đùi – bắp chân to.
// Bẻ từng đỉnh của thân và mọi chi tiết gắn trên đó bằng CÙNG một phép nặn, nên hoạ tiết vẽ, đai, giáp vẫn bám sát người, không lún vào cơ.
// Đầu, bàn tay cầm vũ khí, khớp xoay giữ nguyên nên hoạt ảnh không đổi. Gọi ở cuối dress(k): brawn(k, 'thor', 1.1)
import * as THREE from 'three';
import { geo } from './gfx.js';

// nội suy mượt qua các mốc [y, hệ số] (y tăng dần); amt: mức cơ bắp
const curve = (keys, amt) => (y) => {
  let i = 0; while (i < keys.length - 1 && y > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], t = b === a ? 0 : Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  return 1 + (a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t) - 1) * amt;
};
const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
const face = (z) => { const t = Math.min(1, Math.max(0, z / 0.05)); return t * t * (3 - 2 * t); }; // 0 ở hông, 1 ở mặt trước

const TX = [[0, 1.12], [0.14, 1.12], [0.3, 1.24], [0.45, 1.33], [0.56, 1.33], [0.7, 1.2]], TZ = [[0, 1.1], [0.14, 1.1], [0.3, 1.18], [0.45, 1.28], [0.58, 1.28], [0.7, 1.2]];
const SH = [[-0.31, 1.16], [-0.26, 1.2], [-0.16, 1.4], [-0.08, 1.26], [0, 1.3], [0.1, 1.24]], EL = [[-0.3, 1.1], [-0.25, 1.12], [-0.16, 1.28], [-0.08, 1.38], [0, 1.16]];
const HP = [[-0.45, 1.1], [-0.3, 1.2], [-0.15, 1.3], [0, 1.2]], KN = [[-0.38, 1.06], [-0.3, 1.1], [-0.16, 1.25], [-0.06, 1.12], [0, 1.1]];

// các phép nặn: v (toạ độ trong khớp) → v mới
function warps(b) {
  const tx = curve(TX, b), tz = curve(TZ, b), sh = curve(SH, b), el = curve(EL, b), hp = curve(HP, b), kn = curve(KN, b), hd = 1 + 0.12 * b;
  return {
    torso(v) {
      const x = v.x, y = v.y, ax = Math.abs(x), f = face(v.z), k = face(-v.z);
      let z = v.z * tz(y);
      z += f * b * 0.034 * bump(ax, 0.088, 0.07) * bump(y, 0.44, 0.08);                                                     // hai khối ngực
      z += f * b * 0.011 * bump(ax, 0.042, 0.027) * (bump(y, 0.112, 0.026) + bump(y, 0.188, 0.026) + bump(y, 0.265, 0.026)); // bụng sáu múi
      z -= k * b * 0.02 * bump(ax, 0.1, 0.06) * bump(y, 0.42, 0.13);                                                        // lưng
      v.set(x * tx(y), y, z);
    },
    hips(v) { v.x *= tx(0); v.z *= tz(0); },
    upper(v) { const r = sh(v.y), f = face(v.z), k = face(-v.z); v.x *= r; v.z = v.z * r + b * (f * 0.016 * bump(v.y, -0.15, 0.07) - k * 0.012 * bump(v.y, -0.12, 0.07)); }, // bắp tay trước, tam đầu sau
    fore(v) { const r = el(v.y); v.x *= r; v.z *= r; },
    hand(v) { v.multiplyScalar(hd); },
    thigh(v) { const r = hp(v.y), f = face(v.z); v.x *= r; v.z = v.z * r + f * b * 0.012 * bump(v.y, -0.2, 0.12); },
    shin(v) { const r = kn(v.y), k = face(-v.z); v.x *= r; v.z = v.z * r - k * b * 0.018 * bump(v.y, -0.15, 0.08); },
  };
}

// chia nhỏ cạnh dài hơn max (đo trong toạ độ khớp) để khối thẳng uốn theo cơ; hai tam giác chung cạnh luôn cắt cùng một điểm nên không hở
function refine(g, mx, max) {
  const P = [], N = [], U = [], v = new THREE.Vector3(), W = [], p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { P.push([p.getX(i), p.getY(i), p.getZ(i)]); N.push([n.getX(i), n.getY(i), n.getZ(i)]); U.push(u ? [u.getX(i), u.getY(i)] : [0, 0]); W.push(v.fromBufferAttribute(p, i).applyMatrix4(mx).toArray()); }
  let idx = g.index ? Array.from(g.index.array) : P.map((_, i) => i);
  const mid = (A, i, j) => A[i].map((q, c) => (q + A[j][c]) / 2);
  for (let pass = 0; pass < 5; pass++) {
    const cut = new Map(), out = []; let any = false;
    const half = (i, j) => {
      const a = W[i], c = W[j]; if (Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) <= max) return -1;
      const key = i < j ? i + '_' + j : j + '_' + i; let m = cut.get(key);
      if (m === undefined) { m = P.length; P.push(mid(P, i, j)); N.push(mid(N, i, j)); U.push(mid(U, i, j)); W.push(mid(W, i, j)); cut.set(key, m); any = true; }
      return m;
    };
    for (let t = 0; t < idx.length; t += 3) {
      let [a, c, d] = [idx[t], idx[t + 1], idx[t + 2]], e = [half(a, c), half(c, d), half(d, a)];
      const cnt = e.filter((q) => q >= 0).length;
      if (!cnt) { out.push(a, c, d); continue; }
      if (cnt === 3) { out.push(a, e[0], e[2], e[0], c, e[1], e[2], e[1], d, e[0], e[1], e[2]); continue; }
      while (cnt === 1 ? e[0] < 0 : e[2] >= 0) { [a, c, d] = [c, d, a]; e = [e[1], e[2], e[0]]; } // xoay cho cạnh cắt nằm đầu
      if (cnt === 1) out.push(a, e[0], d, e[0], c, d); else out.push(a, e[0], d, e[0], e[1], d, e[0], c, e[1]);
    }
    idx = out; if (!any) break;
  }
  return { P, N, U, idx };
}

// nặn hình của một mesh: đỉnh → toạ độ khớp → nặn → trả về toạ độ riêng của mesh (viền đen phóng theo gốc mesh vẫn đúng)
function bend(g, mx, warp, max) {
  const { P, N, U, idx } = refine(g, mx, max), inv = mx.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(mx), ni = new THREE.Matrix3().getNormalMatrix(inv);
  const pos = new Float32Array(P.length * 3), nor = new Float32Array(P.length * 3), uv = new Float32Array(P.length * 2);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3(), pa = new THREE.Vector3(), pc = new THREE.Vector3(), o = new THREE.Vector3(), H = 1e-3;
  for (let i = 0; i < P.length; i++) {
    v.fromArray(P[i]).applyMatrix4(mx); n.fromArray(N[i]).applyMatrix3(nm).normalize();
    a.set(Math.abs(n.x) < 0.8 ? 1 : 0, Math.abs(n.x) < 0.8 ? 0 : 1, 0).cross(n).normalize(); c.crossVectors(n, a); // hai tiếp tuyến
    o.copy(v); warp(o); pa.copy(v).addScaledVector(a, H); warp(pa); pa.sub(o); pc.copy(v).addScaledVector(c, H); warp(pc); pc.sub(o);
    n.crossVectors(pa, pc).applyMatrix3(ni).normalize().toArray(nor, i * 3); o.applyMatrix4(inv).toArray(pos, i * 3); uv.set(U[i], i * 2);
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); r.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); r.setIndex(idx);
  return r;
}

// id: khoá nhớ đệm (mỗi trang phục nặn một lần, mọi người chơi dùng chung) · amt: 1 = lực sĩ, 0.7 = săn chắc
export function brawn(k, id, amt = 1) {
  if (k.f) amt *= 0.55; // dáng nữ: săn chắc vừa phải
  const F = k.fighter, W = warps(amt), skip = new Set([F.head, F.shield]);
  for (const j of [k.L, k.R]) skip.add(j.sh).add(j.el).add(j.hand);
  for (const j of [k.LL, k.LR]) skip.add(j.hip).add(j.knee);
  skip.add(k.tp);
  // thân gốc chỉ có 1 đốt dọc: thay bằng hình trụ mịn cùng kích thước, cùng toạ độ vân
  const tm = F.torsoMesh, tq = tm.geometry.parameters, fine = geo('brTorso' + tq.radiusTop + '_' + tq.radiusBottom, () => new THREE.CylinderGeometry(tq.radiusTop, tq.radiusBottom, tq.height, 48, 26));
  tm.geometry = fine; for (const c of tm.children) if (c.userData.outline) c.geometry = fine;
  let n = 0;
  const mesh = (m, par, warp, max) => {
    m.updateMatrix(); const mx = par.clone().multiply(m.matrix), g = geo(`br:${id}:${k.f ? 1 : 0}:${n++}`, () => bend(m.geometry, mx, warp, max));
    m.geometry = g;
    for (const c of m.children) if (c.userData.outline) c.geometry = g; else if (c.isMesh) mesh(c, mx, warp, max);
  };
  const part = (root, warp, max = 0.06) => {
    for (const c of root.children) {
      if (skip.has(c)) continue;
      if (c.isMesh) mesh(c, new THREE.Matrix4(), warp, max); else warp(c.position); // nhóm có hoạt ảnh riêng (cánh, nắp hộp): chỉ dời theo cơ
    }
  };
  part(k.tp, W.torso); part(k.body, W.hips, 0.12);
  for (const j of [k.L, k.R]) { part(j.sh, W.upper); part(j.el, W.fore); part(j.hand, W.hand, 1); }
  for (const j of [k.LL, k.LR]) { part(j.hip, W.thigh, 0.08); part(j.knee, W.shin, 0.08); }
  // khớp vai và háng dời ra theo bề ngang mới
  for (const j of [k.L, k.R]) W.torso(j.sh.position);
  for (const j of [k.LL, k.LR]) j.hip.position.x *= 1 + 0.16 * amt;
}
