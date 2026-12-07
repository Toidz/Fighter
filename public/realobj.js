// Mô hình chi tiết cho đồ hoạ "Cao": cây (vỏ có vân, tán lá ghép từ nhiều mảng lá), cây cọ, xương rồng, cây chết,
// đá gồ ghề, ô tô thân cong sơn bóng, texture tường / mái nhà. Tất cả tự sinh bằng code (không cần tải file ngoài).
import * as THREE from 'three';
import { hash, fbm, genPBR } from './realism.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());
const rng = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const seedOf = (o) => Math.floor(Math.abs(o.x * 73.1 + o.z * 19.7)) + 1;
const shadowed = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

/* ------------------------------------------------------------------ texture */
const barkTex = () => once('bark', () => genPBR(256, (u, v) => {
  const ridge = Math.abs(Math.sin((u * 18 + fbm(u, v, 4, 3, 2) * 2.5) * Math.PI)), n = fbm(u, v, 16, 3, 5);
  const t = ridge * 0.55 + n * 0.45, c = 120 + t * 110;
  return [c, c * 0.9, c * 0.8, 255, ridge * 0.8 + n * 0.3];
}, 3));
const ringTex = () => once('ring', () => genPBR(128, (u, v) => { // vỏ cây cọ: vòng ngang
  const ring = Math.abs(Math.sin(v * 8 * Math.PI)), n = fbm(u, v, 8, 3, 9), c = 150 + n * 70 - (1 - ring) * 40;
  return [c, c * 0.88, c * 0.72, 255, ring * 0.7 + n * 0.3];
}, 3));
const rockTex = () => once('rock', () => genPBR(256, (u, v) => {
  const n = fbm(u, v, 4, 5, 11), n2 = fbm(u, v, 24, 3, 3), crack = Math.abs(fbm(u, v, 6, 4, 17) - 0.5) < 0.018 ? -60 : 0;
  const c = 140 + n * 80 + n2 * 30 + crack; return [c, c, c, 255, n * 0.6 + n2 * 0.4 + crack / 200];
}, 2.5));
const leafTex = () => once('leaf', () => { // mảng lá có kênh alpha: nhiều lá nhỏ chồng lên nhau
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(7);
  for (let i = 0; i < 70; i++) {
    const x = 30 + r() * 196, y = 30 + r() * 196, a = r() * 6.28, L = 16 + r() * 18, W = L * 0.42, s = 150 + r() * 105;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = `rgb(${s},${s},${s})`; g.beginPath(); g.ellipse(0, 0, L, W, 0, 0, 7); g.fill();
    g.strokeStyle = `rgba(60,60,60,0.5)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const frondTex = () => once('frond', () => { // tàu lá cọ: gân giữa + lá chét hai bên
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = '#d8d8c8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(256, 32); g.stroke();
  for (let x = 6; x < 250; x += 7) for (const s of [-1, 1]) {
    const len = 28 * Math.sin((x / 256) * Math.PI) + 4, sh = 190 + ((x * 7) % 50);
    g.strokeStyle = `rgb(${sh},${sh},${sh})`; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 10, 32 + s * len); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const cactusTex = () => once('cactus', () => genPBR(128, (u, v, x, y) => {
  const n = fbm(u, v, 8, 3, 13), spine = hash(x, y, 4) > 0.985, c = 200 + n * 55;
  return spine ? [255, 245, 220, 255, 1] : [c, c, c * 0.95, 255, n * 0.4];
}, 2));

/* ---------------------------------------------------------- vật liệu dùng chung */
const barkMat = (c) => once('bm' + c, () => { const t = barkTex(); return new THREE.MeshStandardMaterial({ color: c, map: t.map, normalMap: t.normalMap, roughness: 0.95 }); });
function leafMat(c) {
  return once('lm' + c, () => {
    const m = new THREE.MeshStandardMaterial({ color: c, map: leafTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, vertexColors: true });
    m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex(), alphaTest: 0.45 });
    return m;
  });
}

/* ------------------------------------------------------------------ tán lá */
// clumps: [{x,y,z,r}] — mỗi cụm là hàng trăm mảng lá xoay ngẫu nhiên, pháp tuyến hướng ra ngoài cho tán sáng tối tự nhiên
function canopy(clumps, colors, R) {
  const pos = [], nor = [], uv = [], col = [], idx = []; const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), C = colors.map((c) => new THREE.Color(c));
  for (const k of clumps) {
    const n = Math.round(k.r * k.r * 16) + 12;
    for (let i = 0; i < n; i++) {
      const th = R() * 6.28, ph = Math.acos(2 * R() - 1), rr = k.r * (0.35 + 0.65 * Math.cbrt(R()));
      const cx = k.x + Math.sin(ph) * Math.cos(th) * rr, cy = k.y + Math.cos(ph) * rr * 0.8, cz = k.z + Math.sin(ph) * Math.sin(th) * rr;
      const s = k.r * (0.42 + R() * 0.3); e.set(R() * 6.28, R() * 6.28, R() * 6.28); q.setFromEuler(e);
      const nx = cx - k.x, ny = (cy - k.y) + k.r * 0.4, nz = cz - k.z, nl = Math.hypot(nx, ny, nz) || 1;
      const shade = 0.55 + 0.45 * Math.min(1, rr / k.r) * (0.7 + 0.3 * (ny / nl)), base = C[Math.floor(R() * C.length)], b = pos.length / 3;
      for (const [a, bb, tu, tv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
        v.set(a * s * 0.5, bb * s * 0.5, 0).applyQuaternion(q);
        pos.push(cx + v.x, cy + v.y, cz + v.z); nor.push(nx / nl, ny / nl, nz / nl); uv.push(tu, tv); col.push(base.r * shade, base.g * shade, base.b * shade);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const mat = leafMat('#ffffff'), mesh = new THREE.Mesh(g, mat); mesh.customDepthMaterial = mat.userData.depth; return shadowed(mesh);
}
// thân cây: trụ thuôn hơi cong
function trunk(r0, r1, h, bend, c, R) {
  const g = new THREE.CylinderGeometry(r1, r0, h, 12, 8), p = g.attributes.position, ph = R() * 6;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5; p.setX(i, p.getX(i) + Math.sin(y * 2.2 + ph) * bend * y); p.setZ(i, p.getZ(i) + Math.cos(y * 1.7 + ph) * bend * 0.6 * y); }
  g.computeVertexNormals(); g.translate(0, h / 2, 0);
  return shadowed(new THREE.Mesh(g, barkMat(c)));
}
function branch(parent, x, y, z, len, r, yaw, pitch, c) {
  const g = new THREE.CylinderGeometry(r * 0.5, r, len, 7); g.translate(0, len / 2, 0);
  const m = shadowed(new THREE.Mesh(g, barkMat(c))); m.position.set(x, y, z); m.rotation.set(0, yaw, 0); m.rotateZ(pitch); parent.add(m);
  return m;
}

/* ------------------------------------------------------------------ cây */
export function realTree(o, leafCols, barkCol = '#8a6a52', petal) {
  const g = new THREE.Group(), R = rng(seedOf(o)), H = o.h, th = H * 0.55, k = H / 8;
  g.add(trunk(0.34 * k, 0.16 * k, th, 0.25 * k, barkCol, R));
  put0(g, new THREE.Mesh(new THREE.ConeGeometry(0.55 * k, 0.6, 10), barkMat(barkCol)), 0, 0.25, 0); // gốc loe
  for (let i = 0; i < 5; i++) branch(g, 0, th * (0.75 + R() * 0.2), 0, H * 0.28, 0.1 * k, (i / 5) * 6.28 + R(), 0.6 + R() * 0.4, barkCol);
  const cr = H * 0.27, cy = H * 0.72, cl = [{ x: 0, y: cy, z: 0, r: cr }];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + R(); cl.push({ x: Math.cos(a) * cr * 0.85, y: cy - cr * 0.15 + R() * cr * 0.5, z: Math.sin(a) * cr * 0.85, r: cr * (0.55 + R() * 0.2) }); }
  cl.push({ x: 0, y: cy + cr * 0.75, z: 0, r: cr * 0.6 });
  g.add(canopy(cl, leafCols, R));
  if (petal) for (let i = 0; i < 10; i++) { const a = R() * 6.28, d = R() * cr * 1.3; put0(g, new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.09), new THREE.MeshStandardMaterial({ color: petal, roughness: 0.8, side: THREE.DoubleSide })), Math.sin(a) * d, 0.02, Math.cos(a) * d).rotation.x = -Math.PI / 2; }
  return g;
}
function put0(par, m, x, y, z) { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; par.add(m); return m; }

export function realDeadTree(o) { // cây chết: cành khẳng khiu chia nhánh 3 tầng
  const g = new THREE.Group(), R = rng(seedOf(o)), H = o.h, c = '#3a3028';
  g.add(trunk(0.42, 0.18, H * 0.6, 0.3, c, R));
  const grow = (x, y, z, len, r, yaw, pitch, depth) => {
    const m = branch(g, x, y, z, len, r, yaw, pitch, c);
    if (depth <= 0) return;
    const end = new THREE.Vector3(0, len, 0).applyEuler(m.rotation).add(m.position);
    for (let i = 0; i < 2; i++) grow(end.x, end.y, end.z, len * 0.65, r * 0.6, yaw + (i ? 0.7 : -0.7) + R() * 0.4, pitch + (R() - 0.3) * 0.5, depth - 1);
  };
  for (let i = 0; i < 4; i++) grow(0, H * (0.45 + i * 0.07), 0, H * 0.3, 0.12, (i / 4) * 6.28 + R(), 0.7 + R() * 0.3, 2);
  return g;
}

export function realPalm(o) {
  const g = new THREE.Group(), R = rng(seedOf(o)), H = o.h, rt = ringTex();
  const bark = new THREE.MeshStandardMaterial({ color: '#b89a74', map: rt.map, normalMap: rt.normalMap, roughness: 0.9 });
  bark.map.repeat.set(2, 4); bark.normalMap.repeat.set(2, 4);
  const lean = 0.08 + R() * 0.12, pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector3(Math.sin(t * 1.4) * H * lean, t * H, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.TubeGeometry(curve, 24, 0.2, 10, false);
  const p = tube.attributes.position; // thuôn dần lên ngọn
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / H, c = curve.getPoint(Math.min(1, Math.max(0, y))), s = 1.25 - y * 0.45; p.setX(i, c.x + (p.getX(i) - c.x) * s); p.setZ(i, c.z + (p.getZ(i) - c.z) * s); }
  tube.computeVertexNormals(); g.add(shadowed(new THREE.Mesh(tube, bark)));
  const top = curve.getPoint(1), fm = once('frondm', () => { const m = new THREE.MeshStandardMaterial({ color: '#4f8a3a', map: frondTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 }); m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: frondTex(), alphaTest: 0.4 }); return m; });
  for (let i = 0; i < 12; i++) { // tàu lá: dải cong vồng lên rồi rủ xuống
    const L = 3 + R() * 1.2, seg = 12, pos = [], uv = [], idx = [], droop = 0.6 + R() * 0.5;
    for (let s = 0; s <= seg; s++) {
      const t = s / seg, x = t * L, y = Math.sin(t * Math.PI * 0.6) * 0.7 - t * t * L * droop * 0.5, w = 0.55 * Math.sin(t * Math.PI) + 0.05;
      pos.push(x, y, -w, x, y + w * 0.25, w); uv.push(t, 0, t, 1);
      if (s < seg) { const b = s * 2; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
    const fr = new THREE.Mesh(fg, fm); fr.customDepthMaterial = fm.userData.depth; shadowed(fr);
    fr.position.copy(top); fr.rotation.y = (i / 12) * 6.28 + R() * 0.3; fr.rotateZ(0.25 + R() * 0.35 - (i % 3 === 0 ? 0.3 : 0)); g.add(fr);
  }
  for (let i = 0; i < 4; i++) put0(g, new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#5a3b22', roughness: 0.7 })), top.x + Math.cos(i * 1.6) * 0.22, top.y - 0.2, Math.sin(i * 1.6) * 0.22);
  return g;
}

export function realCactus(o) {
  const g = new THREE.Group(), R = rng(seedOf(o)), H = o.h, t = cactusTex();
  const mat = once('cacm', () => new THREE.MeshStandardMaterial({ color: '#5b8f4a', map: t.map, normalMap: t.normalMap, roughness: 0.65 }));
  const ribbed = (r, h) => { // trụ có 10 khía dọc, đỉnh tròn
    const c = new THREE.CylinderGeometry(r, r * 1.08, h, 30, 6), s = new THREE.SphereGeometry(r, 30, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const gg of [c, s]) { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.1 * Math.cos(a * 10); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } gg.computeVertexNormals(); }
    const grp = new THREE.Group(); put0(grp, new THREE.Mesh(c, mat), 0, h / 2, 0); put0(grp, new THREE.Mesh(s, mat), 0, h, 0); return grp;
  };
  g.add(ribbed(0.32, H - 0.3));
  for (const [s, y, l] of [[1, H * (0.35 + R() * 0.15), 0.8 + R() * 0.4], [-1, H * (0.5 + R() * 0.12), 0.6 + R() * 0.3]]) {
    const elbow = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.19, 10, 16, Math.PI / 2), mat); elbow.position.set(s * 0.32, y + 0.32, 0); elbow.rotation.set(0, s > 0 ? 0 : Math.PI, Math.PI); g.add(shadowed(elbow));
    const arm = ribbed(0.19, l); arm.position.set(s * 0.64, y + 0.32, 0); g.add(arm);
  }
  return g;
}

/* ------------------------------------------------------------------ đá */
function hash3(x, y, z) { return hash(x * 7 + z * 131, y * 13 - z * 17, 5); }
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, s = (t) => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf);
  const L = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash3(xi + a, yi + b, zi + c);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const rockGeo = (seed) => once('rg' + seed, () => {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, o = seed * 3.7;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let r = 1 + (noise3(x * 1.6 + o, y * 1.6, z * 1.6) - 0.5) * 0.55 + (noise3(x * 4 + o, y * 4, z * 4) - 0.5) * 0.18;
    let ny = y * r; if (ny < -0.25) ny = -0.25 + (ny + 0.25) * 0.15; // đáy phẳng nằm trên mặt đất
    p.setXYZ(i, x * r, ny, z * r);
  }
  g.computeVertexNormals(); g.translate(0, 0.25, 0); return g;
});
export function realRock(o, color) {
  const g = new THREE.Group(), s = seedOf(o), t = rockTex();
  const mat = once('rm' + color, () => new THREE.MeshStandardMaterial({ color, map: t.map, normalMap: t.normalMap, roughness: 0.92 }));
  const a = shadowed(new THREE.Mesh(rockGeo(s % 4), mat)); a.scale.set(o.r * 1.05, o.h * 0.62, o.r * 0.95); g.add(a);
  const b = shadowed(new THREE.Mesh(rockGeo((s + 1) % 4), mat)); b.scale.set(o.r * 0.5, o.h * 0.4, o.r * 0.5); b.position.set(o.r * 0.75, 0, o.r * 0.35); b.rotation.y = s; g.add(b);
  return g;
}

/* ------------------------------------------------------------------ ô tô đỗ */
const carGeo = () => once('carg', () => {
  const sh = new THREE.Shape(); // mặt cắt dọc thân xe (z: dọc xe, y: cao)
  [[-2.05, 0.32], [2.05, 0.32], [2.12, 0.62], [2.05, 0.86], [0.98, 1.02], [0.36, 1.44], [-0.95, 1.48], [-1.62, 1.1], [-2.08, 0.98], [-2.14, 0.55]].forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
  const body = new THREE.ExtrudeGeometry(sh, { depth: 1.7, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 3, curveSegments: 4 });
  body.translate(0, 0, -0.85); body.rotateY(Math.PI / 2); // trục Z của hình → trục X (bề ngang xe)
  const gl = new THREE.Shape();
  [[0.99, 1.04], [0.38, 1.47], [-0.96, 1.51], [-1.66, 1.1], [-0.2, 1.04]].forEach(([z, y], i) => (i ? gl.lineTo(z, y) : gl.moveTo(z, y)));
  const glass = new THREE.ExtrudeGeometry(gl, { depth: 1.76, bevelEnabled: false }); glass.translate(0, 0, -0.88); glass.rotateY(Math.PI / 2);
  return { body, glass };
});
export function realCar(color) {
  const g = new THREE.Group(), G2 = carGeo();
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const glass = once('glass', () => new THREE.MeshPhysicalMaterial({ color: '#0e1622', metalness: 0.2, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.6 }));
  const rubber = once('rub', () => new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.92 })), chrome = once('chr', () => new THREE.MeshStandardMaterial({ color: '#d8dde4', metalness: 1, roughness: 0.18 }));
  const plastic = once('pla', () => new THREE.MeshStandardMaterial({ color: '#1c1d21', roughness: 0.6 }));
  g.add(shadowed(new THREE.Mesh(G2.body, paint))); g.add(shadowed(new THREE.Mesh(G2.glass, glass)));
  for (const [x, z] of [[-0.88, 1.32], [0.88, 1.32], [-0.88, -1.3], [0.88, -1.3]]) {
    const w = new THREE.Group(); w.position.set(x, 0.36, z); g.add(w);
    const tire = new THREE.Mesh(once('tire', () => new THREE.TorusGeometry(0.27, 0.1, 10, 20)), rubber); tire.rotation.y = Math.PI / 2; w.add(shadowed(tire));
    const rim = new THREE.Mesh(once('rim', () => new THREE.CylinderGeometry(0.2, 0.2, 0.2, 16)), chrome); rim.rotation.z = Math.PI / 2; w.add(rim);
  }
  for (const s of [-1, 1]) {
    put0(g, new THREE.Mesh(once('hl', () => new THREE.BoxGeometry(0.38, 0.14, 0.06)), once('hlm', () => new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: '#fff0c0', emissiveIntensity: 1.2 }))), s * 0.6, 0.74, 2.13);
    put0(g, new THREE.Mesh(once('tl', () => new THREE.BoxGeometry(0.36, 0.12, 0.06)), once('tlm', () => new THREE.MeshStandardMaterial({ color: '#b01818', emissive: '#7a0808', roughness: 0.3 }))), s * 0.62, 0.82, -2.16);
    put0(g, new THREE.Mesh(once('mir', () => new THREE.BoxGeometry(0.16, 0.12, 0.2)), paint), s * 0.98, 1.1, 0.75);
  }
  for (const z of [2.17, -2.2]) put0(g, new THREE.Mesh(once('bump', () => new THREE.BoxGeometry(1.86, 0.18, 0.12)), plastic), 0, 0.42, z);
  put0(g, new THREE.Mesh(once('plate', () => new THREE.BoxGeometry(0.5, 0.13, 0.02)), once('platem', () => new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.4 }))), 0, 0.5, -2.27);
  return g;
}

/* ------------------------------------------------------- texture tường / mái nhà */
const WALL = {
  wood: () => genPBR(256, (u, v, x, y) => { const pl = Math.floor(v * 8), gap = (v * 8) % 1 < 0.06, grain = fbm(u, v, 8, 3, pl * 7) * 0.7 + Math.sin((u * 30 + pl * 3 + fbm(u, v, 4, 2, pl) * 4) * 3) * 0.15; const c = gap ? 120 : 200 + grain * 55; return [c, c, c, 255, gap ? 0 : 0.6 + grain * 0.3]; }, 3),
  plaster: () => genPBR(256, (u, v) => { const n = fbm(u, v, 8, 5, 41), n2 = fbm(u, v, 32, 2, 3); const c = 215 + n * 30 + n2 * 10; return [c, c, c, 255, n * 0.5 + n2 * 0.5]; }, 1.5),
  brick: () => genPBR(256, (u, v) => { const row = Math.floor(v * 8), bx = (u * 4 + (row % 2) * 0.5) % 1, by = (v * 8) % 1, mortar = bx < 0.05 || by < 0.1; const id = hash(Math.floor(u * 4 + (row % 2) * 0.5), row, 3), n = fbm(u, v, 16, 3, 7); if (mortar) return [225, 222, 215, 255, 0]; const c = 170 + id * 50 + n * 35; return [c, c * 0.92, c * 0.88, 255, 0.7 + n * 0.3]; }, 3),
  stone: () => genPBR(256, (u, v) => { const row = Math.floor(v * 4), bx = (u * 3 + (row % 2) * 0.5) % 1, by = (v * 4) % 1, j = bx < 0.04 || by < 0.06; const n = fbm(u, v, 8, 4, 19), id = hash(Math.floor(u * 3 + (row % 2) * 0.5), row, 9); if (j) return [150, 150, 150, 255, 0]; const c = 175 + id * 45 + n * 35; return [c, c, c, 255, 0.6 + n * 0.4]; }, 3),
  tiles: () => genPBR(256, (u, v) => { const row = Math.floor(v * 10), tx = (u * 6 + (row % 2) * 0.5) % 1, ty = (v * 10) % 1, n = fbm(u, v, 16, 3, 23); const h = ty, edge = tx < 0.05; const c = 185 + n * 45 - (edge ? 50 : 0) - ty * 35; return [c, c, c, 255, edge ? 0 : h * 0.9]; }, 3),
  concrete: () => genPBR(256, (u, v) => { const n = fbm(u, v, 6, 5, 61), sp = hash(Math.floor(u * 256), Math.floor(v * 256), 2) > 0.97 ? -25 : 0; const c = 205 + n * 40 + sp; return [c, c, c, 255, n * 0.5]; }, 1.5),
};
const STYLE_TEX = { cabin: 'wood', townhouse: 'plaster', shop: 'brick', chapel: 'stone', pavilion: 'plaster', meeting: 'plaster', temple: 'plaster', adobe: 'plaster' };
const wallTex = (k) => once('wt' + k, WALL[k]);
// vật liệu tường / viền / mái riêng cho từng nhà (để làm mờ khi người chơi vào trong)
export function houseMats(style, st) {
  const wt = wallTex(STYLE_TEX[style] || 'plaster'), tt = wallTex('wood');
  const mk = (c, t, rough, extra) => new THREE.MeshStandardMaterial({ color: c, map: t.map, normalMap: t.normalMap, roughness: rough, transparent: true, opacity: 1, ...extra });
  return {
    wall: mk(st.wall, wt, 0.9), trim: mk(st.trim, tt, 0.75),
    roof: (() => { const t = wallTex(st.flat ? 'concrete' : 'tiles'), map = t.map.clone(), nm = t.normalMap.clone(); for (const x of [map, nm]) { x.needsUpdate = true; x.repeat.set(5, 4); } return new THREE.MeshStandardMaterial({ color: st.roof, map, normalMap: nm, roughness: 0.8 }); })(),
  };
}
// hộp có toạ độ texture theo mét thật (1 lần lặp texture = 2 m) để gạch / ván gỗ không bị kéo giãn
export function boxUV(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] / 2, uv.getY(j) * dims[f][1] / 2); }
  return g;
}

/* ================================================== đồ vật nhỏ & phương tiện (đồ hoạ Cao) */
const rbox = (w, h, d, r = 0.04) => once(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)));
const woodMat = (c) => once('wd' + c, () => { const t = wallTex('wood'); return new THREE.MeshStandardMaterial({ color: c, map: t.map, normalMap: t.normalMap, roughness: 0.78 }); });
const metalMat = (c, rough = 0.35, metal = 0.85) => once(`mt${c}${rough}${metal}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }));
const stoneMat = (c) => once('st' + c, () => { const t = rockTex(); return new THREE.MeshStandardMaterial({ color: c, map: t.map, normalMap: t.normalMap, roughness: 0.9 }); });
const plasticMat = (c) => once('pl' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0 }));
const add = (g, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

export function realCrate(o) { // thùng gỗ: ván ngang, khung nẹp, góc sắt
  const g = new THREE.Group(), h = o.h || 1.2, w = Math.min(1.4, o.r * 1.9), wood = woodMat('#c09060'), frame = woodMat('#8a5d34'), iron = metalMat('#4a4c52', 0.5, 0.7);
  add(g, boxUV(w - 0.04, h - 0.04, w - 0.04), wood, 0, h / 2, 0);
  for (const y of [0.06, h - 0.06]) for (const [sx, sz, rw, rd] of [[0, 1, w, 0.1], [0, -1, w, 0.1], [1, 0, 0.1, w], [-1, 0, 0.1, w]]) add(g, rbox(rw, 0.12, rd, 0.02), frame, sx * (w / 2 - 0.03), y, sz * (w / 2 - 0.03));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { add(g, rbox(0.1, h, 0.1, 0.02), frame, x * (w / 2 - 0.03), h / 2, z * (w / 2 - 0.03)); add(g, rbox(0.14, 0.14, 0.14, 0.02), iron, x * (w / 2 - 0.03), h - 0.06, z * (w / 2 - 0.03)); }
  for (const s of [-1, 1]) add(g, rbox(0.08, h * 0.8, 0.06, 0.02), frame, 0, h / 2, s * (w / 2 + 0.01), 0, 0, Math.atan2(w, h) * 0.9);
  return g;
}
export function realBarrel() { // thùng gỗ phình giữa, 3 đai sắt
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.38 + Math.sin(t * Math.PI) * 0.06, t * 1.05)); }
  const body = once('barrelG', () => new THREE.LatheGeometry(pts, 28)), wm = once('barrelM', () => { const t = wallTex('wood'), m2 = t.map.clone(), n2 = t.normalMap.clone(); for (const x of [m2, n2]) { x.needsUpdate = true; x.repeat.set(1, 3); x.rotation = Math.PI / 2; } return new THREE.MeshStandardMaterial({ color: '#9a6a3a', map: m2, normalMap: n2, roughness: 0.75 }); });
  add(g, body, wm, 0, 0, 0); add(g, new THREE.CircleGeometry(0.38, 24), woodMat('#7a5230'), 0, 1.04, 0, -Math.PI / 2);
  for (const y of [0.14, 0.52, 0.9]) add(g, new THREE.TorusGeometry(0.385 + Math.sin((y / 1.05) * Math.PI) * 0.06, 0.022, 8, 32), metalMat('#3a3a40', 0.45, 0.8), 0, y, 0, Math.PI / 2);
  return g;
}
export function realBench() { // ghế công viên: thanh gỗ, chân gang uốn
  const g = new THREE.Group(), wood = woodMat('#a8743e'), iron = metalMat('#26282e', 0.55, 0.6);
  for (let i = 0; i < 4; i++) add(g, rbox(1.6, 0.045, 0.11, 0.015), wood, 0, 0.5, -0.17 + i * 0.12);
  for (let i = 0; i < 3; i++) add(g, rbox(1.6, 0.1, 0.035, 0.015), wood, 0, 0.72 + i * 0.13, -0.26 - i * 0.02, -0.15);
  for (const x of [-0.7, 0.7]) {
    add(g, rbox(0.06, 0.5, 0.06, 0.015), iron, x, 0.25, 0.2); add(g, rbox(0.06, 0.95, 0.06, 0.015), iron, x, 0.47, -0.24, -0.15);
    add(g, rbox(0.06, 0.05, 0.5, 0.015), iron, x, 0.46, -0.02); add(g, rbox(0.05, 0.05, 0.42, 0.015), iron, x, 0.66, 0.02, 0.1);
  }
  return g;
}
export function realLamp() { // cột đèn kim loại, lồng kính phát sáng
  const g = new THREE.Group(), iron = metalMat('#2a2d34', 0.4, 0.8);
  add(g, new THREE.CylinderGeometry(0.22, 0.28, 0.4, 16), iron, 0, 0.2, 0); add(g, new THREE.CylinderGeometry(0.07, 0.11, 4.7, 16), iron, 0, 2.7, 0);
  const arm = new THREE.TorusGeometry(0.4, 0.035, 8, 20, Math.PI / 2); add(g, arm, iron, 0.4, 5.0, 0, 0, 0, Math.PI / 2);
  add(g, new THREE.CylinderGeometry(0.06, 0.2, 0.18, 16), iron, 0.8, 5.02, 0);
  add(g, new THREE.CylinderGeometry(0.17, 0.12, 0.26, 16), once('lampGlass', () => new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#ffd870', emissiveIntensity: 2.2, roughness: 0.2 })), 0.8, 4.82, 0);
  return g;
}
export function realBin(o) { // thùng rác công cộng: nhựa, nắp tối, khe ném rác
  const g = new THREE.Group(), c = o.s % 2 ? '#2f7d4f' : '#3a5a96';
  add(g, new THREE.CylinderGeometry(0.38, 0.32, 0.95, 28), plasticMat(c), 0, 0.48, 0);
  add(g, new THREE.CylinderGeometry(0.42, 0.42, 0.08, 28), plasticMat('#2a2a30'), 0, 1.0, 0); add(g, new THREE.SphereGeometry(0.4, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), plasticMat('#2a2a30'), 0, 1.03, 0).scale.y = 0.35;
  for (let i = 0; i < 6; i++) add(g, rbox(0.03, 0.7, 0.04, 0.01), plasticMat(c), Math.sin(i * 1.05) * 0.37, 0.48, Math.cos(i * 1.05) * 0.37, 0, i * 1.05, 0);
  return g;
}
export function realDumpster() { // container rác thép có gân, nắp nhựa, bánh xe
  const g = new THREE.Group(), steel = metalMat('#2d6a4f', 0.5, 0.55);
  add(g, rbox(1.5, 1.2, 2.6, 0.05), steel, 0, 0.72, 0);
  for (let i = -3; i <= 3; i++) add(g, rbox(1.56, 1.0, 0.06, 0.02), steel, 0, 0.72, i * 0.36);
  add(g, rbox(1.62, 0.1, 2.72, 0.04), plasticMat('#1f2a24'), 0, 1.37, 0, 0.05);
  for (const [x, z] of [[0.6, 1.1], [-0.6, 1.1], [0.6, -1.1], [-0.6, -1.1]]) add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), plasticMat('#111'), x, 0.11, z, 0, 0, Math.PI / 2);
  return g;
}
export function realGrave(o) { // bia mộ đá có vân, nền đất
  const g = new THREE.Group(), st = stoneMat(['#a8aeb6', '#8f959e', '#c0c4c8'][o.s % 3]);
  add(g, rbox(0.9, 0.12, 1.8, 0.03), stoneMat('#5a5246'), 0, 0.06, 0.8);
  if (o.s === 0) { add(g, rbox(0.8, 0.9, 0.18, 0.03), st, 0, 0.55, 0); add(g, new THREE.CylinderGeometry(0.4, 0.4, 0.18, 32, 1, false, -Math.PI / 2, Math.PI), st, 0, 1.0, 0, Math.PI / 2); }
  else if (o.s === 1) { add(g, rbox(0.2, 1.4, 0.18, 0.03), st, 0, 0.75, 0); add(g, rbox(0.75, 0.2, 0.18, 0.03), st, 0, 1.0, 0); }
  else { add(g, rbox(0.7, 0.3, 0.5, 0.03), st, 0, 0.2, 0); add(g, new THREE.ConeGeometry(0.28, 1.2, 4), st, 0, 0.95, 0, 0, Math.PI / 4); }
  return g;
}
// rương / hộp đạn / cục máu: đổi vật liệu theo màu gốc + bo góc
export function realPickupMats(g, colors) {
  const hx = (c) => '#' + new THREE.Color(c).getHexString();
  const role = {}; for (const [k, v] of Object.entries(colors)) if (v) role[hx(v)] = k.replace(/d+$/, '');
  g.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    const r = role['#' + o.material.color.getHexString()]; if (!r) return;
    const c = '#' + o.material.color.getHexString(), em = o.material.emissive ? '#' + o.material.emissive.getHexString() : '#000000';
    if (r === 'wood') { o.material = woodMat(c); const p = o.geometry.parameters; if (p && p.width && p.depth) o.geometry = rbox(p.width, p.height, p.depth, 0.05); }
    else if (r === 'metal') o.material = once(`pm${c}${em}`, () => new THREE.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: 0.3, emissive: em, emissiveIntensity: 0.35 }));
    else if (r === 'paint') { o.material = metalMat(c, 0.55, 0.35); const p = o.geometry.parameters; if (p && p.width && p.depth) o.geometry = rbox(p.width, p.height, p.depth, 0.04); }
    else if (r === 'liquid') o.material = once(`lq${c}`, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#7a0018', emissiveIntensity: 0.6 }));
  });
}

/* ---------------------------------------------------- phương tiện lái được */
const paintMat = (c) => once('pt' + c, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));
const leather = (c) => once('le' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.5 }));
const chrome = () => metalMat('#dde2ea', 0.15, 1);
const rubber = () => once('rubber2', () => new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.9 }));
// bánh xe: lốp cao su, mâm 5 nan, ốc giữa (quay quanh trục X)
export function realWheel(pv, r, w) {
  add(pv, once(`tireG${r}${w}`, () => new THREE.TorusGeometry(r * 0.76, r * 0.26, 12, 32)), rubber(), 0, 0, 0, 0, Math.PI / 2, 0).scale.set(1, 1, w / (r * 0.5));
  add(pv, once(`rimG${r}${w}`, () => new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 0.6, 24)), metalMat('#9aa2ae', 0.3, 0.9), 0, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) add(pv, rbox(w * 0.66, r * 0.95, r * 0.12, 0.01), chrome(), 0, 0, 0, (i / 5) * Math.PI * 2, 0, 0);
  add(pv, new THREE.CylinderGeometry(r * 0.15, r * 0.15, w * 0.7, 12), chrome(), 0, 0, 0, 0, 0, Math.PI / 2);
}
const ext = (pts, depth, bevel = 0.05) => { const sh = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y))); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 }); g.translate(0, 0, -depth / 2); g.rotateY(Math.PI / 2); return g; };
// ô tô mui trần: thân thấp, capo, cốp, cửa hai bên, ghế da, táp-lô, vô lăng, kính chắn gió
export function realConvertible(g, col) {
  const P = paintMat(col);
  add(g, once('cvTub', () => ext([[-1.95, 0.32], [1.95, 0.32], [2.02, 0.55], [1.95, 0.8], [-1.95, 0.8], [-2.02, 0.55]], 1.72)), P, 0, 0, 0);
  add(g, once('cvHood', () => ext([[0.58, 0.76], [1.95, 0.76], [1.92, 0.9], [0.62, 1.02]], 1.68)), P, 0, 0, 0);
  add(g, once('cvTrunk', () => ext([[-1.95, 0.76], [-0.98, 0.76], [-1.0, 1.0], [-1.92, 0.96]], 1.68)), P, 0, 0, 0);
  for (const s of [-1, 1]) add(g, once('cvDoor', () => ext([[-0.98, 0.76], [0.6, 0.76], [0.6, 1.04], [-0.98, 1.1]], 0.1, 0.03)), P, s * 0.84, 0, 0);
  add(g, rbox(1.5, 0.06, 1.6, 0.02), plasticMat('#1a1a1e'), 0, 0.82, -0.18);
  const seat = leather('#5a2e22');
  add(g, rbox(0.66, 0.14, 0.58, 0.06), seat, 0, 0.92, -0.38); add(g, rbox(0.66, 0.62, 0.14, 0.06), seat, 0, 1.2, -0.72, -0.15); add(g, rbox(0.4, 0.16, 0.12, 0.05), seat, 0, 1.56, -0.78, -0.15);
  add(g, rbox(1.6, 0.2, 0.32, 0.05), plasticMat('#24252a'), 0, 1.0, 0.5);
  add(g, new THREE.TorusGeometry(0.17, 0.022, 10, 28), leather('#18181c'), 0, 1.22, 0.32, -0.9);
  add(g, new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), chrome(), 0, 1.12, 0.42, -0.9);
  const ws = add(g, new THREE.PlaneGeometry(1.56, 0.48), once('cvGlass', () => new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })), 0, 1.33, 0.63, -0.35); ws.castShadow = false;
  for (const s of [-1, 1]) {
    add(g, rbox(0.05, 0.55, 0.05, 0.01), chrome(), s * 0.8, 1.31, 0.63, -0.35);
    add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.05, 20), once('cvHL', () => new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: '#fff0c0', emissiveIntensity: 1.4 })), s * 0.6, 0.72, 2.0, Math.PI / 2);
    add(g, rbox(0.36, 0.12, 0.05, 0.02), once('cvTL', () => new THREE.MeshStandardMaterial({ color: '#b01818', emissive: '#7a0808', roughness: 0.3 })), s * 0.6, 0.72, -2.02);
    add(g, rbox(0.12, 0.09, 0.18, 0.03), P, s * 0.94, 1.12, 0.45);
  }
  add(g, rbox(1.62, 0.05, 0.06, 0.02), chrome(), 0, 1.57, 0.54, -0.35);
  for (const z of [2.04, -2.04]) add(g, rbox(1.86, 0.14, 0.12, 0.05), chrome(), 0, 0.44, z);
  add(g, rbox(0.52, 0.13, 0.02, 0.01), plasticMat('#f2f2f2'), 0, 0.55, -2.11);
}
// xe máy / ngựa / chó: đổi vật liệu theo màu – sơn bóng, crôm, cao su, da, lông thú óng
export function realVehicleMats(g, k, col) {
  const fur = (c) => once('fur' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.5), sheenRoughness: 0.6 }));
  const CH = new Set(['b8c0cc', 'c0c6d0', 'e0e0e0', '6a707a']), DARK = new Set(['1e1e24', '111111', '1a1a20', '2a2a30', '1a1a1a']), base = new THREE.Color(col).getHexString();
  g.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.isMeshStandardMaterial || o.material.isMeshPhysicalMaterial || o.material.transparent) return;
    if (o.material.emissive && o.material.emissive.getHex() !== 0) return;
    const h = o.material.color.getHexString();
    if (k === 'moto') { if (h === base) o.material = paintMat(col); else if (CH.has(h)) o.material = chrome(); else if (DARK.has(h)) o.material = leather('#' + h); }
    else if (k === 'horse' || k === 'dog') { if (['6a2a1a', '5a2a1a', '3a2a1a', '2a6ad0'].includes(h)) o.material = leather('#' + h); else if (!DARK.has(h) && h !== 'ffd24a' && h !== 'd03a3a') o.material = fur('#' + h); }
  });
}
