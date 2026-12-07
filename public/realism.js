// Đồ hoạ chân thực (chế độ "Cao"): bầu trời vật lý, ánh sáng môi trường, mặt đất PBR tự sinh,
// cỏ mọc dày, hậu kỳ (GTAO đổ bóng góc khuất, bloom, cân màu ACES, khử răng cưa MSAA).
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

let R = null;
export function setRenderer(r) { R = r; }

/* ------------------------------------------------------------------ nhiễu */
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, p, s) { // nhiễu giá trị lặp lại theo chu kỳ p (để texture lát liền mạch)
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const g = (a, b) => hash(((a % p) + p) % p, ((b % p) + p) % p, s);
  return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v;
}
function fbm(x, y, base, oct, s) { let a = 0, amp = 0.5, f = base, n = 0; for (let i = 0; i < oct; i++) { a += amp * vnoise(x * f, y * f, f, s + i * 17); n += amp; amp *= 0.5; f *= 2; } return a / n; }

export { hash, fbm };
// tạo texture màu + pháp tuyến từ hàm điểm ảnh fn(u, v, x, y) → [r, g, b, a, độ cao]
export function genPBR(size, fn, bump = 2) {
  const col = new Uint8ClampedArray(size * size * 4), ht = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const p = fn(x / size, y / size, x, y), i = y * size + x;
    col[i * 4] = p[0]; col[i * 4 + 1] = p[1]; col[i * 4 + 2] = p[2]; col[i * 4 + 3] = p[3] === undefined ? 255 : p[3]; ht[i] = p[4] || 0;
  }
  const nrm = new Uint8ClampedArray(size * size * 4), at = (x, y) => ht[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * bump, dy = (at(x, y + 1) - at(x, y - 1)) * bump, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    nrm[i] = (-dx / l * 0.5 + 0.5) * 255; nrm[i + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
  }
  const tex = (data, srgb) => {
    const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').putImageData(new ImageData(data, size, size), 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
  };
  return { map: tex(col, true), normalMap: tex(nrm, false) };
}

/* ------------------------------------------------ texture mặt đất (màu + pháp tuyến) */
const N = 512;
function makeGround(kind) {
  const col = new Uint8ClampedArray(N * N * 4), ht = new Float32Array(N * N);
  const mix = (a, b, t) => a + (b - a) * t;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = y * N + x;
    const n1 = fbm(u, v, 4, 5, 1), n2 = fbm(u, v, 16, 4, 9), n3 = hash(x, y, 3);
    let r, g, b, h;
    if (kind === 'grass' || kind === 'darkgrass') {
      const dirt = Math.max(0, fbm(u, v, 3, 4, 21) - 0.58) * 3.2, dk = kind === 'darkgrass';
      const t = n1 * 0.7 + n2 * 0.3;
      r = mix(dk ? 52 : 74, dk ? 78 : 120, t) + n3 * 18; g = mix(dk ? 78 : 112, dk ? 104 : 158, t) + n3 * 22; b = mix(dk ? 40 : 38, dk ? 52 : 58, t) + n3 * 10;
      r = mix(r, 112, dirt); g = mix(g, 92, dirt); b = mix(b, 62, dirt);
      h = n2 * 0.6 + n3 * 0.4;
    } else if (kind === 'sand' || kind === 'dune') {
      const rip = Math.sin((v * 22 + fbm(u, v, 2, 3, 5) * 6) * Math.PI * 2) * 0.5 + 0.5, dn = kind === 'dune';
      const t = n1 * 0.6 + rip * 0.25 + n3 * 0.15;
      r = mix(dn ? 196 : 214, dn ? 232 : 240, t); g = mix(dn ? 150 : 186, dn ? 190 : 220, t); b = mix(dn ? 92 : 132, dn ? 124 : 168, t);
      h = rip * 0.55 + n2 * 0.25 + n3 * 0.2;
    } else if (kind === 'asphalt') {
      const ag = n3 > 0.93 ? 40 : n3 < 0.06 ? -25 : 0;
      const t = n1 * 0.5 + n2 * 0.5; r = g = b = mix(44, 70, t) + ag; b += 4;
      h = n3 * 0.7 + n2 * 0.3;
    } else if (kind === 'pavers') {
      const tx = (u * 4) % 1, ty = (v * 4) % 1, gx = Math.min(tx, 1 - tx), gy = Math.min(ty, 1 - ty), grout = Math.min(gx, gy) < 0.03;
      const tile = hash(Math.floor(u * 4), Math.floor(v * 4), 7), t = n2 * 0.6 + tile * 0.4;
      if (grout) { r = 92; g = 86; b = 78; h = 0; } else { r = mix(168, 206, t) + n3 * 12; g = mix(158, 196, t) + n3 * 12; b = mix(142, 180, t) + n3 * 10; h = 0.7 + n2 * 0.3; }
    } else if (kind === 'carpet') {
      const w = (Math.sin(x * 1.6) * Math.sin(y * 1.6)) * 0.5 + 0.5, t = n1 * 0.4 + w * 0.3 + n3 * 0.3;
      r = mix(92, 120, t); g = mix(100, 130, t); b = mix(122, 152, t); h = w * 0.6 + n3 * 0.4;
    } else { r = g = b = 128; h = 0.5; }
    col[i * 4] = r; col[i * 4 + 1] = g; col[i * 4 + 2] = b; col[i * 4 + 3] = 255; ht[i] = h;
  }
  const toTex = (data, srgb) => {
    const c = document.createElement('canvas'); c.width = c.height = N;
    c.getContext('2d').putImageData(new ImageData(data, N, N), 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
  };
  const nrm = new Uint8ClampedArray(N * N * 4), at = (x, y) => ht[((y + N) % N) * N + ((x + N) % N)], k = kind === 'pavers' ? 3 : 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    nrm[i] = (-dx / l * 0.5 + 0.5) * 255; nrm[i + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
  }
  return { map: toTex(col, true), normalMap: toTex(nrm, false) };
}
const GROUND = { beach: ['sand', 8], street: ['asphalt', 6], cemetery: ['darkgrass', 6], park: ['grass', 6], tea: ['pavers', 4], office: ['carpet', 4], desert: ['dune', 9] };
const gCache = {};
export function realGround(id) {
  const [kind, tile] = GROUND[id] || ['grass', 6];
  const tx = gCache[kind] || (gCache[kind] = makeGround(kind));
  const map = tx.map.clone(), normalMap = tx.normalMap.clone(), rep = 400 / tile;
  for (const t of [map, normalMap]) { t.needsUpdate = true; t.repeat.set(rep, rep); }
  // mặt phẳng nhiều ô, tô màu đậm nhạt theo vùng lớn cho đỡ lặp hoạ tiết
  const geo = new THREE.PlaneGeometry(400, 400, 120, 120), pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const v = 0.82 + fbm(pos.getX(i) / 400 + 0.5, pos.getY(i) / 400 + 0.5, 6, 4, 31) * 0.36; cols[i * 3] = cols[i * 3 + 1] = cols[i * 3 + 2] = v; }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: kind === 'asphalt' ? 0.85 : kind === 'pavers' ? 0.75 : 0.95, metalness: 0, vertexColors: true });
  const mesh = new THREE.Mesh(geo, mat); mesh.rotation.x = -Math.PI / 2; mesh.receiveShadow = true;
  return mesh;
}

/* -------------------------------------------- bầu trời vật lý + ánh sáng môi trường */
const NIGHT = { street: 1, cemetery: 1, office: 1 };
export const isNight = (id) => !!NIGHT[id];
export function realSky(scene, grp, id, T, dome) {
  const sunDir = new THREE.Vector3(...T.sun[2]).normalize();
  const envScene = new THREE.Scene();
  if (!NIGHT[id]) {
    const set = (s) => { const u = s.material.uniforms; u.turbidity.value = id === 'desert' ? 9 : 5; u.rayleigh.value = id === 'desert' ? 1.2 : 1.9; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82; u.sunPosition.value.copy(sunDir); };
    const sky = new Sky(); sky.scale.setScalar(640); set(sky); sky.material.depthWrite = false; sky.renderOrder = -10; grp.add(sky);
  }
  if (dome) envScene.add(dome.clone()); // ánh sáng môi trường từ vòm trời dịu (bầu trời vật lý có đĩa mặt trời quá chói)
  envScene.add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], 1.5));
  if (R) { const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(envScene, 0.03).texture; pm.dispose(); }
  return !NIGHT[id];
}

/* ------------------------------------------------------------ cỏ mọc (instancing) */
export function realGrass(grp, map, id, ups) {
  const dark = id === 'cemetery', count = dark ? 40000 : 65000, half = map.half;
  // một bụi cỏ = 5 lá hình tam giác mảnh, gốc tối ngọn sáng
  const pos = [], col = [], c0 = new THREE.Color(dark ? '#23331f' : '#2f4a1c'), c1 = new THREE.Color(dark ? '#5a7048' : '#8fb85a');
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + k, r = 0.05, h = 0.2 + (k % 3) * 0.07, lean = 0.06 + (k % 2) * 0.05;
    const bx = Math.cos(a) * r, bz = Math.sin(a) * r, w = 0.028, px = Math.cos(a + 1.57) * w, pz = Math.sin(a + 1.57) * w;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean);
    col.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
  const uTime = { value: 0 };
  mat.onBeforeCompile = (sh) => { // gió lay ngọn cỏ
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float sw = sin(uTime * 1.8 + ip.x * 0.35 + ip.z * 0.2) * 0.5 + sin(uTime * 3.1 + ip.z * 0.7) * 0.25;
      transformed.x += sw * position.y * 0.35; transformed.z += sw * position.y * 0.15;`);
  };
  const im = new THREE.InstancedMesh(geo, mat, count); im.receiveShadow = true; im.castShadow = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const onPath = id === 'park' ? (x, z) => Math.abs(x) < 2.6 || Math.abs(z) < 2.6 || (Math.hypot(x, z) > 6.6 && Math.hypot(x, z) < 11.4) : (x, z) => Math.abs(x) < 2.1 || Math.abs(z) < 2.1;
  let n = 0;
  for (let tries = 0; n < count && tries < count * 3; tries++) {
    const x = (Math.random() * 2 - 1) * (half + 8), z = (Math.random() * 2 - 1) * (half + 8);
    if (onPath(x, z)) continue;
    let hit = false; for (const c of map.cols) if (Math.abs(c.x - x) < c.r + 0.2 && Math.abs(c.z - z) < c.r + 0.2 && Math.hypot(c.x - x, c.z - z) < c.r + 0.15) { hit = true; break; }
    if (hit) continue;
    const sc = 0.7 + Math.random() * 0.8;
    q.setFromAxisAngle(up, Math.random() * 6.28); s.set(sc, sc * (0.8 + Math.random() * 0.6), sc); p.set(x, 0, z);
    im.setMatrixAt(n++, m4.compose(p, q, s));
  }
  im.count = n; im.instanceMatrix.needsUpdate = true; im.frustumCulled = false;
  grp.add(im);
  ups.push((t) => { uTime.value = t; });
}

/* ---------------------------------------------------------------- hậu kỳ */
export function makePost(scene, cam) {
  try {
    const size = R.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    const comp = new EffectComposer(R, rt);
    comp.addPass(new RenderPass(scene, cam));
    const ao = new GTAOPass(scene, cam, size.x, size.y); ao.blendIntensity = 0.85;
    ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1, thickness: 1, scale: 1, samples: 12 });
    comp.addPass(ao);
    comp.addPass(new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.22, 0.4, 1.0));
    comp.addPass(new OutputPass());
    comp.setSize(innerWidth, innerHeight);
    return { ao, comp, render: () => comp.render(), setSize: (w, h) => comp.setSize(w, h) };
  } catch (e) { console.warn('post', e); return null; }
}
