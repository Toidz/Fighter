// Tiện ích đồ hoạ: vật liệu toon (phong cách anime/cel-shading), viền đen, cache hình học.
import * as THREE from 'three';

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
  const key = color + '|' + (o.emissive || '') + '|' + (o.opacity || 1) + '|' + (o.side || 0);
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color: new THREE.Color(color), gradientMap: gradient(),
      emissive: o.emissive ? new THREE.Color(o.emissive) : new THREE.Color(0x000000),
      transparent: (o.opacity || 1) < 1, opacity: o.opacity || 1, side: o.side || THREE.FrontSide,
    });
    matCache.set(key, m);
  }
  return m;
}

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1c1226, side: THREE.BackSide });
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
  if (!g) { g = make(); geoCache.set(key, g); }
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
