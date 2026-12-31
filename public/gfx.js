// Tiện ích đồ hoạ: vật liệu toon (phong cách anime/cel-shading), viền đen, cache hình học.
import * as THREE from 'three';

// Vật liệu trong suốt hai mặt (gần như mọi hiệu ứng chiêu): mặc định Three.js vẽ 2 lần và mỗi lần lại dò lại shader – rất nặng khi đánh nhau.
// Hiệu ứng màu phẳng không ghi độ sâu thì vẽ 1 lần cho hình y hệt.
const setValues0 = THREE.Material.prototype.setValues;
THREE.Material.prototype.setValues = function (v) { setValues0.call(this, v); if (this.isMeshBasicMaterial && !this.depthWrite) this.forceSinglePass = true; };

// dải sáng dịu cho da mặt: bóng cel không cắt gắt ngang mặt
let softGrad;
function softGradient() {
  if (!softGrad) {
    softGrad = new THREE.DataTexture(new Uint8Array([168, 218, 255]), 3, 1, THREE.RedFormat);
    softGrad.minFilter = softGrad.magFilter = THREE.NearestFilter;
    softGrad.needsUpdate = true;
  }
  return softGrad;
}

let grad;
function gradient() {
  if (!grad) {
    grad = new THREE.DataTexture(new Uint8Array([95, 170, 255]), 3, 1, THREE.RedFormat);
    grad.minFilter = grad.magFilter = THREE.NearestFilter;
    grad.needsUpdate = true;
  }
  return grad;
}

const matCache = new Map();
export function toon(color, o = {}) {
  const key = color + '|' + (o.emissive || '') + '|' + (o.opacity || 1) + '|' + (o.side || 0) + '|' + (o.soft ? 1 : 0);
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color: new THREE.Color(color), gradientMap: o.soft ? softGradient() : gradient(),
      emissive: o.emissive ? new THREE.Color(o.emissive) : new THREE.Color(0x000000),
      transparent: (o.opacity || 1) < 1, opacity: o.opacity || 1, side: o.side || THREE.FrontSide,
    });
    matCache.set(key, m);
  }
  return m;
}

export const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1c1226, side: THREE.BackSide });
export function outlined(mesh, t = 1.07) {
  const o = new THREE.Mesh(mesh.geometry, outlineMat);
  o.scale.setScalar(t);
  o.userData.outline = true;
  mesh.add(o);
  return mesh;
}

const geoCache = new Map();
export function geo(key, make) {
  let g = geoCache.get(key);
  if (!g) { g = make(); g.userData.shared = true; geoCache.set(key, g); }
  return g;
}

// tạo mesh nhanh: M(geometry, color, {outline, cast, emissive, opacity, side, ot})
export function M(g, color, o = {}) {
  const m = new THREE.Mesh(g, toon(color, o));
  m.castShadow = o.cast !== false;
  if (o.outline) outlined(m, o.ot || 1.08);
  return m;
}

export const G = {
  box: (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  sph: (r, ws = 14, hs = 10) => geo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs)),
  cyl: (rt, rb, h, seg = 12, open = false) => geo(`c${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)),
  cone: (r, h, seg = 10) => geo(`n${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  cap: (r, l) => geo(`p${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10)),
  tor: (r, t, seg = 16, arc = Math.PI * 2) => geo(`t${r},${t},${seg},${arc}`, () => new THREE.TorusGeometry(r, t, 8, seg, arc)),
  plane: (w, h) => geo(`l${w},${h}`, () => new THREE.PlaneGeometry(w, h)),
};

// Khuôn đầu: nặn khối cầu thành đầu người (hàm thon, có cằm, mặt phẳng hơn).
// w: bề ngang; jaw: độ thon hàm; sq: hàm vuông (thon muộn); chin: cằm dài; cheek: má phính; top: kéo cao sọ
export const HEADS = {
  f:     { w: 0.93, jaw: 0.36, sq: 0.1, chin: 0.07, cheek: 0 },
  m:     { w: 0.945, jaw: 0.22, sq: 0.85, chin: 0.10, cheek: 0 },
  hue:   { w: 0.94, jaw: 0.24, sq: 0.9, chin: 0.11, cheek: 0.012 },
  quoc:  { w: 1.02, jaw: 0.15, sq: 0.6, chin: 0.05, cheek: 0.045 },
  bay:   { w: 0.95, jaw: 0.24, sq: 1.05, chin: 0.12, cheek: 0 },
  tien:  { w: 0.95, jaw: 0.21, sq: 0.95, chin: 0.09, cheek: 0.03 },
  dat:   { w: 0.985, jaw: 0.2, sq: 0.7, chin: 0.07, cheek: 0.026 },
  hoang: { w: 0.97, jaw: 0.2, sq: 0.55, chin: 0.06, cheek: 0.038 },
  mixi_do:    { w: 0.935, jaw: 0.27, sq: 0.8, chin: 0.1, cheek: 0.014 },
  mixi_ranbo: { w: 0.98, jaw: 0.19, sq: 0.7, chin: 0.07, cheek: 0.028 },
  mixi_nhim:  { w: 0.93, jaw: 0.3, sq: 0.45, chin: 0.1, cheek: 0 },
  mixi_ben:   { w: 1.01, jaw: 0.16, sq: 0.55, chin: 0.05, cheek: 0.042 },
  mixi_khoi:  { w: 1.02, jaw: 0.15, sq: 0.65, chin: 0.06, cheek: 0.04 },
  mixi_kho:   { w: 0.945, jaw: 0.23, sq: 1.0, chin: 0.11, cheek: 0.006 },
  goku:  { w: 0.93, jaw: 0.34, sq: 0.9, chin: 0.13, cheek: 0 },
  slim:  { w: 0.93, jaw: 0.29, sq: 1.1, chin: 0.2, cheek: 0 },   // mặt thon dài kiểu anime (Tanjiro, Zenitsu, Muzan, Tengen, Naruto, Sasuke, Itachi)
  saitama: { w: 0.9, jaw: 0.27, sq: 1.35, chin: 0.22, cheek: 0, top: 0.17 }, // đầu hình trứng, sọ cao
  sup: { w: 0.965, jaw: 0.12, sq: 1.35, chin: 0.12, cheek: 0.012 }, // Superman: hàm vuông, cằm bạnh
  jiren: { w: 0.99, jaw: 0.46, sq: 0.55, chin: 0.13, cheek: 0.012 }, // sọ cao, cằm thon
  broly: { w: 0.97, jaw: 0.18, sq: 1.0, chin: 0.09, cheek: 0.03 }, // mặt bè, hàm vuông
  vegeta: { w: 0.93, jaw: -0.1, sq: 1.1, chin: 0.13, cheek: -0.01 }, // hàm vuông bạnh
  emiu:  { w: 0.92, jaw: 0.34, sq: 0.25, chin: 0.08, cheek: 0.012 },
  kaido: { w: 1.0, jaw: 0.13, sq: 1.25, chin: 0.2, cheek: 0.015 }, // mặt to bè, hàm vuông
  tusena: { w: 0.91, jaw: 0.33, sq: 0.55, chin: 0.15, cheek: -0.01 },
  ksante: { w: 0.99, jaw: 0.13, sq: 1.25, chin: 0.1, cheek: 0.022 },
  thuan: { w: 0.91, jaw: 0.19, sq: 1.3, chin: 0.15, cheek: -0.012 },
};
// giống SphereGeometry nhưng đã nặn theo khuôn đầu (dùng cho sọ, lớp mặt, tóc cạo sát, khẩu trang)
export function headGeo(shape, r, ws = 36, hs = 28, ps = 0, pl = Math.PI * 2, ts = 0, tl = Math.PI) {
  const H = HEADS[shape] || HEADS.m;
  return geo(`H${shape},${r},${ws},${hs},${ps},${pl},${ts},${tl}`, () => {
    const g = new THREE.SphereGeometry(r, ws, hs, ps, pl, ts, tl), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
      const ny = y;
      x *= H.w;
      if (z > -0.3) x *= 1 + H.cheek * Math.exp(-((ny + 0.38) ** 2) / 0.045);
      if (ny > 0 && H.top) { const b = 1 + 0.6 * ny * (1 - ny); x *= b; z *= b; y *= 1 + H.top * ny; } // sọ cao, đỉnh tròn bè
      if (ny < 0) {
        const t = -ny;
        x *= 1 - H.jaw * Math.pow(t, 1.6 + H.sq);
        y *= 1 + H.chin * Math.pow(t, 1.2);
        z *= z > 0 ? 1 + 0.16 * t * t : 1 - 0.3 * Math.pow(t, 1.4);
      }
      if (z > 0.55) z -= (z - 0.55) * 0.05;
      p.setXYZ(i, x * r, y * r, z * r);
    }
    g.computeVertexNormals();
    if (pl >= Math.PI * 2 - 1e-3) { // làm mượt đường nối của hình cầu
      const n = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();
      for (let row = 0; row <= hs; row++) { const a = row * (ws + 1), b = a + ws; v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
    }
    return g;
  });
}

// helper: đặt mesh vào parent tại vị trí
export function put(parent, mesh, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}

// bật / tắt toàn bộ viền đen (đồ hoạ thấp: bớt gần một nửa lệnh vẽ của mỗi nhân vật)
export function setOutline(on) { outlineMat.visible = on; }

/* Gộp các khối đứng yên thành vài khối lớn: hàng nghìn lệnh vẽ còn vài chục, hình giữ nguyên.
   Khối nào chuyển động đặt userData.dyn, nhánh nào xử lý riêng đặt userData.nomerge.
   fade: gộp cả vật trong suốt dùng chung vật liệu (tường nhà mờ đi cùng lúc). */
const mergedMats = new Map(); // vật liệu chung dùng màu theo đỉnh: nhiều màu vẫn chỉ một lệnh vẽ
function mergeKey(mesh, fade) {
  const mt = mesh.material;
  if (!mt.visible) return null;
  if (mesh.userData.outline) return { key: 'outline', mat: mt };
  if (mt.transparent && !fade) return null; // vật trong suốt cần được sắp xếp riêng
  const plain = (mt.isMeshToonMaterial || mt.isMeshBasicMaterial) && !mt.map && !mt.transparent && mt.opacity === 1 && !mt.vertexColors && !mt.alphaTest && !mt.polygonOffset && !mt.wireframe && mt !== outlineMat;
  if (!plain) return { key: mt.uuid, mat: mt };
  const key = [mt.type, mt.side, mt.fog, mt.depthWrite, mt.gradientMap ? mt.gradientMap.uuid : '', mt.emissive ? mt.emissive.getHex() : ''].join('|');
  let mat = mergedMats.get(key);
  if (!mat) { mat = mt.clone(); mat.color.set('#ffffff'); mat.vertexColors = true; mergedMats.set(key, mat); }
  return { key, mat, color: mt.color };
}

export function mergeStatic(root, fade = false) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), groups = new Map();
  const walk = (o) => { // true: cả nhánh đã được gộp, có thể bỏ khỏi cảnh
    let clean = true;
    for (const c of [...o.children]) {
      if (!c.userData.dyn && !c.userData.nomerge && c.visible && walk(c)) o.remove(c);
      else clean = false;
    }
    if (o === root || !clean) return false;
    if (o.type === 'Group') return true; // nhóm rỗng
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.renderOrder !== 0 || !o.frustumCulled) return false;
    const k = mergeKey(o, fade); if (!k) return false;
    const id = k.key + '|' + o.castShadow + '|' + o.receiveShadow;
    let gr = groups.get(id);
    if (!gr) groups.set(id, (gr = { mat: k.mat, colored: !!k.color, cast: o.castShadow, recv: o.receiveShadow, outline: k.key === 'outline', items: [] }));
    gr.items.push({ geo: o.geometry, mx: inv.clone().multiply(o.matrixWorld), color: k.color });
    return true;
  };
  walk(root);

  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const gr of groups.values()) {
    let nv = 0, ni = 0;
    for (const { geo: g } of gr.items) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = gr.colored ? null : new Float32Array(nv * 2), col = gr.colored ? new Float32Array(nv * 3) : null;
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v0 = 0, i0 = 0;
    for (const { geo: g, mx, color } of gr.items) {
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, flip = mx.determinant() < 0;
      nm.getNormalMatrix(mx);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(mx).toArray(pos, (v0 + i) * 3);
        if (N) v.fromBufferAttribute(N, i).applyNormalMatrix(nm).toArray(nor, (v0 + i) * 3);
        if (uv && U) { uv[(v0 + i) * 2] = U.getX(i); uv[(v0 + i) * 2 + 1] = U.getY(i); }
        if (col) color.toArray(col, (v0 + i) * 3);
      }
      const n = I ? I.count : P.count, at = (i) => v0 + (I ? I.getX(i) : i);
      for (let i = 0; i < n; i += 3) { idx[i0 + i] = at(i); idx[i0 + i + 1] = at(flip ? i + 2 : i + 1); idx[i0 + i + 2] = at(flip ? i + 1 : i + 2); }
      v0 += P.count; i0 += n;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    const mesh = new THREE.Mesh(out, gr.mat);
    mesh.castShadow = gr.cast; mesh.receiveShadow = gr.recv; mesh.userData.own = true; mesh.userData.outline = gr.outline; // own: huỷ hình khi rời trận
    root.add(mesh);
  }
}
