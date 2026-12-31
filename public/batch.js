// Gộp lệnh vẽ của nhân vật, quái và vật phẩm: mỗi nhân vật ghép từ 100–280 khối rời (mỗi khối 1 lệnh vẽ + viền + bóng),
// ở đây gộp thành vài khối lớn (SkinnedMesh: mỗi nhóm khớp là một "xương") – hình và cử động giữ nguyên, lệnh vẽ giảm hàng chục lần.
// Khối gốc vẫn nằm trong cây cảnh (chuyển sang layer 1 nên camera không vẽ) để mọi code chiêu / trang phục dùng như cũ:
// khối nào bị đổi vật liệu, màu, hình, vị trí, ẩn / hiện thì tự tách ra vẽ riêng ngay khung hình đó, vài giây sau được gộp lại.
import * as THREE from 'three';
import { outlineMat } from './gfx.js';

const HIDE = 1, MIN_ITEMS = 6, WAIT = 1.2; // layer ẩn · ít khối hơn thì không đáng gộp · giây chờ trước khi gộp lại
const noop = () => {};
const outMat = outlineMat.clone(); // vật liệu riêng: dùng chung với khối thường thì Three.js phải đổi shader liên tục
const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
const mats = new Map();
function batchMat(key, src) { // màu và phát sáng lưu theo đỉnh: mọi màu chung một vật liệu
  let m = mats.get(key);
  if (!m) {
    m = src.clone(); m.color.set('#ffffff'); m.vertexColors = true;
    if (m.emissive) {
      m.emissive.set('#000000');
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 emi; varying vec3 vEmi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEmi = emi;')
          // khớp bị kéo giãn không đều (vai rộng, người cao): pháp tuyến phải nhân ma trận nghịch đảo chuyển vị thì mảng sáng tối mới đúng như vẽ rời
          .replace('#include <skinnormal_vertex>', 'vec3 n0 = objectNormal;\n#include <skinnormal_vertex>\n{ mat3 m = mat3( skinMatrix ); vec3 c0 = cross( m[1], m[2] ); objectNormal = ( c0 * n0.x + cross( m[2], m[0] ) * n0.y + cross( m[0], m[1] ) * n0.z ) * sign( dot( m[0], c0 ) ); }');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEmi;').replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = vEmi;');
      };
    }
    mats.set(key, m);
  }
  return m;
}
const matKeys = new WeakMap();
function keyOf(mt) { // null: vật liệu không gộp được (trong suốt, có ảnh, shader riêng…)
  if (mt === outlineMat) return 'outline';
  if (!(mt.isMeshToonMaterial || mt.isMeshBasicMaterial || mt.isMeshLambertMaterial) || !mt.visible || mt.transparent || mt.opacity !== 1 || mt.map || mt.alphaMap || mt.emissiveMap || mt.normalMap || mt.bumpMap || mt.lightMap || mt.aoMap || mt.envMap || mt.specularMap || mt.displacementMap
    || mt.vertexColors || mt.alphaTest || mt.wireframe || mt.polygonOffset || mt.flatShading || !mt.depthWrite || !mt.depthTest || !mt.colorWrite || mt.stencilWrite || mt.clippingPlanes || mt.blending !== THREE.NormalBlending || Object.prototype.hasOwnProperty.call(mt, 'onBeforeCompile')) return null;
  let k = matKeys.get(mt);
  if (!k || k.side !== mt.side || k.grad !== mt.gradientMap) matKeys.set(mt, (k = { side: mt.side, grad: mt.gradientMap, key: [mt.type, mt.side, mt.shadowSide, mt.fog, mt.toneMapped, mt.gradientMap ? mt.gradientMap.uuid : ''].join('|') }));
  return k.key;
}
const geoOk = (g) => !!(g && g.attributes.position && g.attributes.normal && !g.attributes.position.isInterleavedBufferAttribute && !g.attributes.normal.isInterleavedBufferAttribute && !Object.keys(g.morphAttributes).length && g.drawRange.count === Infinity && g.drawRange.start === 0);
const eligible = (o) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o._solo && o.renderOrder === 0 && !Array.isArray(o.material) && o.material && !o.customDepthMaterial
  && o.onBeforeRender === THREE.Object3D.prototype.onBeforeRender && keyOf(o.material) !== null && geoOk(o.geometry);

// khung xương: lấy thẳng ma trận của nhóm khớp; nhóm đang ẩn thì thu về 0 (không vẽ gì)
const IDENT = new THREE.Matrix4(); // hình đã nằm sẵn trong toạ độ của xương
class Rig extends THREE.Skeleton {
  constructor(bones) { super(bones, bones.map(() => IDENT)); this.on = new Uint8Array(bones.length).fill(1); }
  update() {
    const B = this.bones, M = this.boneMatrices, on = this.on;
    for (let i = 0, j = 0; i < B.length; i++, j += 16) if (on[i]) M.set(B[i].matrixWorld.elements, j); else M.fill(0, j, j + 16);
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}
class FrozenRig extends THREE.Skeleton { // dáng đứng yên tại một thời điểm (dư ảnh)
  constructor(rig) { super([], []); this.boneMatrices = rig.boneMatrices.slice(); this.bones = rig.bones; }
  update() {}
  computeBoneTexture() {
    const n = Math.max(4, Math.ceil(Math.sqrt(this.bones.length * 4) / 4) * 4), a = new Float32Array(n * n * 4); a.set(this.boneMatrices.subarray(0, Math.min(a.length, this.boneMatrices.length)));
    this.boneMatrices = a; this.boneTexture = new THREE.DataTexture(a, n, n, THREE.RGBAFormat, THREE.FloatType); this.boneTexture.needsUpdate = true; return this;
  }
}

const v3 = new THREE.Vector3(), nm = new THREE.Matrix3(), rel = new THREE.Matrix4(), S0 = new THREE.Vector3();
const shown = (o, scene) => { for (; o; o = o.parent) { if (o === scene) return true; if (!o.visible) return false; } return false; };

class Batch {
  // roots(): danh sách nhánh cần gộp · all: mỗi khối tự là một xương (vật phẩm: khối nào cũng nhấp nhô)
  constructor(scene, roots, all = false) { this.scene = scene; this.roots = roots; this.all = all; this.items = []; this.proxies = []; this.rig = null; this.at = 0; this.wait = WAIT; this.dirty = true; this.far = false; }

  // tách một khối ra vẽ riêng: xoá tam giác của nó khỏi khối gộp
  drop(it) {
    if (!it.live) return; it.live = false; this.dropped++;
    it.ix.array.fill(0, it.i0, it.i0 + it.ni); it.ix.needsUpdate = true;
    this.show(it.o); this.dirty = true;
    if (it.kids) for (const k of it.kids) this.drop(k);
  }
  show(o) { if (o._bt) { o._bt = null; o.layers.mask = 1; this.wake(o); } }
  wake(o) { for (; o && o.isMesh; o = o.parent) if (o.updateMatrixWorld === noop) { delete o.updateMatrixWorld; o.matrixWorldNeedsUpdate = true; } } // tính lại ma trận cho khối và các khối cha
  clear() {
    for (const it of this.items) if (it.live) { it.live = false; this.show(it.o); }
    for (const p of this.proxies) { this.scene.remove(p); p.geometry.dispose(); }
    if (this.rig) this.rig.dispose();
    this.items = []; this.proxies = []; this.rig = null;
  }

  build(t) {
    this.clear(); this.at = this.built = t; this.dirty = false; this.dropped = 0;
    const items = [], bones = [], boneIx = new Map(), byMesh = new Map(), roots = this.roots();
    const bone = (o) => { let i = boneIx.get(o); if (i === undefined) { boneIx.set(o, (i = bones.length)); bones.push(o); } return i; };
    const walk = (o, host, up) => { // host: xương gần nhất · up: khối cha đã gộp (dời theo nó)
      if (!o.visible) return;
      let me = null;
      if (o.isMesh && eligible(o)) {
        if (o.castShadow) { // chi tiết li ti không đổ bóng
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          if (o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) < 0.07) o.castShadow = false;
        }
        const own = o._own || (this.all && !o.userData.outline);
        me = { o, live: true, own, bone: own ? o : host, up: own ? null : up, kids: null, par: o.parent, mt: o.material, geo: o.geometry, ver: o.geometry.attributes.position.version, cast: o.castShadow };
        const c = o.material.color, e = o.material.emissive; me.c = c.getHex(); me.e = e ? e.getHex() : 0; me.k = keyOf(o.material);
        const p = o.position, q = o.quaternion, s = o.scale; me.tr = own ? null : [p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z];
        if (me.up) (me.up.kids || (me.up.kids = [])).push(me);
        items.push(me); byMesh.set(o, me);
      }
      const nh = me ? me.bone : o, nu = me && !me.own ? me : null;
      for (const ch of o.children) walk(ch, nh, nu);
    };
    for (const r of roots) { r.updateMatrixWorld(true); walk(r, r, null); }
    if (items.length < MIN_ITEMS) return;

    const groups = new Map();
    for (const it of items) { const id = it.k + '|' + it.cast + '|' + it.o.receiveShadow; let g = groups.get(id); if (!g) groups.set(id, (g = { list: [], nv: 0, ni: 0 })); g.list.push(it); const G = it.geo; it.nv = G.attributes.position.count; it.ni = G.index ? G.index.count : it.nv; g.nv += it.nv; g.ni += it.ni; }
    let far2 = 0; const root0 = roots[0]; S0.setFromMatrixPosition(root0.matrixWorld);
    for (const g of groups.values()) for (const it of g.list) it.bi = bone(it.bone);
    this.rig = new Rig(bones);
    for (const g of groups.values()) {
      g.list.sort((a, b) => a.mt.id - b.mt.id || a.o.id - b.o.id); // đúng thứ tự vẽ của Three.js: hai mặt trùng khít thì khối sau vẫn đè khối trước
      const it0 = g.list[0], line = it0.k === 'outline', lit = !!it0.mt.emissive;
      const pos = new Float32Array(g.nv * 3), nor = new Float32Array(g.nv * 3), col = line ? null : new Float32Array(g.nv * 3), emi = lit ? new Float32Array(g.nv * 3) : null, si = new Uint16Array(g.nv * 4), sw = new Uint8Array(g.nv * 4);
      const idx = g.nv > 65535 ? new Uint32Array(g.ni) : new Uint16Array(g.ni), ix = new THREE.BufferAttribute(idx, 1);
      let v0 = 0, i0 = 0;
      for (const it of g.list) {
        const G = it.geo, P = G.attributes.position, N = G.attributes.normal, I = G.index, flip = it.o.matrixWorld.determinant() < 0, C = it.mt.color, E = it.mt.emissive, ei = E ? it.mt.emissiveIntensity : 0;
        if (it.own) rel.identity(); else rel.copy(it.bone.matrixWorld).invert().multiply(it.o.matrixWorld);
        nm.getNormalMatrix(rel); const m = rel.elements, n = nm.elements, w = it.bone.matrixWorld;
        for (let i = 0, a = v0 * 3, b = v0 * 4; i < it.nv; i++, a += 3, b += 4) {
          const x = P.getX(i), y = P.getY(i), z = P.getZ(i), X = N.getX(i), Y = N.getY(i), Z = N.getZ(i);
          pos[a] = m[0] * x + m[4] * y + m[8] * z + m[12]; pos[a + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; pos[a + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
          const nx = n[0] * X + n[3] * Y + n[6] * Z, ny = n[1] * X + n[4] * Y + n[7] * Z, nz = n[2] * X + n[5] * Y + n[8] * Z, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          nor[a] = nx / l; nor[a + 1] = ny / l; nor[a + 2] = nz / l;
          if (col) { col[a] = C.r; col[a + 1] = C.g; col[a + 2] = C.b; }
          if (emi) { emi[a] = E.r * ei; emi[a + 1] = E.g * ei; emi[a + 2] = E.b * ei; }
          si[b] = it.bi; sw[b] = 255;
          if (!line && i % 7 === 0) { v3.set(pos[a], pos[a + 1], pos[a + 2]).applyMatrix4(w); const d = v3.distanceToSquared(S0); if (d > far2) far2 = d; }
        }
        for (let i = 0; i < it.ni; i += 3) for (let k = 0; k < 3; k++) { const j = i + (flip ? (3 - k) % 3 : k); idx[i0 + i + k] = v0 + (I ? I.getX(j) : j); }
        it.ix = ix; it.i0 = i0; v0 += it.nv; i0 += it.ni;
      }
      const geo = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
      geo.setAttribute('position', new A(pos, 3)); geo.setAttribute('normal', new A(nor, 3)); if (col) geo.setAttribute('color', new A(col, 3)); if (emi) geo.setAttribute('emi', new A(emi, 3));
      geo.setAttribute('skinIndex', new A(si, 4)); geo.setAttribute('skinWeight', new A(sw, 4, true)); geo.setIndex(ix);
      const me = new THREE.SkinnedMesh(geo, line ? outMat : batchMat(it0.k, it0.mt));
      me.bindMode = 'detached'; me.skeleton = this.rig; me.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); me.frustumCulled = !this.all; // xương đã mang toạ độ thế giới
      me.matrixAutoUpdate = false; me.castShadow = it0.cast; me.receiveShadow = it0.o.receiveShadow; me.customDepthMaterial = depthMat; me.raycast = noop; me.line = line;
      me.userData.outline = line; me.userData.own = true; // own: huỷ hình khi rời trận
      this.proxies.push(me); this.scene.add(me);
    }
    this.items = items;
    this.R = Math.sqrt(far2) + 0.8; this.R0 = root0.matrixWorld.getMaxScaleOnAxis() || 1;
    for (const it of this.items) { const o = it.o; o._bt = it; it.nc = o.children.length; o.layers.mask = 1 << HIDE; }
    // khối không còn phần con nào vẽ riêng: khỏi tính ma trận mỗi khung hình
    const quiet = (o) => { let all = true; for (const c of o.children) if (!quiet(c)) all = false; const it = o._bt; if (!it || it.own || !all) return false; o.updateMatrixWorld = noop; return true; };
    for (const it of this.items) if (!it.up) quiet(it.o);
  }

  // có khối mới (đổi tóc, vũ khí, dạng biến hình) đủ nhiều thì mới đáng gộp lại
  loose() {
    let n = 0; const walk = (o) => { if (!o.visible) return; if (o.isMesh && !o._bt && eligible(o)) n++; for (const c of o.children) walk(c); };
    for (const r of this.roots()) if (r.visible) walk(r);
    return n;
  }

  // gọi mỗi khung hình trước khi vẽ. Trả về true nếu vừa dựng lại (tốn thời gian: mỗi khung chỉ một lần)
  tick(t, canBuild) {
    const roots = this.roots(), r0 = roots[0]; this.dropped = 0;
    if (!roots.length || (!this.all && !r0.parent)) { this.clear(); return false; }
    for (const it of this.items) {
      if (!it.live) continue;
      const o = it.o, mt = o.material;
      if (o.children.length !== it.nc) { it.nc = o.children.length; this.wake(o); } // vừa gắn thêm vật vào khối này
      if (o.parent !== it.par || o.geometry !== it.geo || o.castShadow !== it.cast) { this.drop(it); continue; }
      if (it.geo.attributes.position.version !== it.ver) { o._solo = true; this.drop(it); continue; } // vải bay: hình đổi mỗi khung
      if (mt !== it.mt || !mt.visible && it.k !== 'outline' || mt.transparent || (it.k !== 'outline' && mt.color.getHex() !== it.c) || (mt.emissive && mt.emissive.getHex() !== it.e)) {
        if (mt === it.mt && ++o._recol > 2) o._solo = true; else if (mt === it.mt) o._recol = o._recol || 1; // màu nhấp nháy liên tục: vẽ riêng luôn
        this.drop(it); continue;
      }
      if (it.own || it.k === 'outline') continue;
      const T = it.tr, p = o.position, q = o.quaternion, s = o.scale;
      if (!o.visible || p.x !== T[0] || p.y !== T[1] || p.z !== T[2] || q.x !== T[3] || q.y !== T[4] || q.z !== T[5] || q.w !== T[6] || s.x !== T[7] || s.y !== T[8] || s.z !== T[9]) { o._own = true; this.drop(it); } // khối tự cử động: lần gộp sau thành một xương riêng
    }
    if (this.dropped) this.at = t;
    else if (canBuild && t - this.at > this.wait) {
      const vis = this.all || shown(r0, this.scene);
      if (vis) {
        this.at = t; if (t - this.built > 30) this.wait = WAIT;
        if ((this.dirty || !this.items.length || this.all) && this.loose() >= (this.items.length ? 10 : MIN_ITEMS)) {
          this.wait = Math.min(12, this.wait * 1.5); this.build(t); return true; // đổi hình liên tục thì gộp thưa dần
        }
        if (!this.dirty && this.loose() >= 10) this.dirty = true;
      }
    }
    return false;
  }
  // sau tick: ẩn / hiện theo nhóm khớp, vùng bao để bỏ qua khi ngoài màn hình
  sync() {
    if (!this.rig) return;
    const r0 = this.roots()[0], vis = this.all || shown(r0, this.scene), B = this.rig.bones, on = this.rig.on;
    if (vis) for (let i = 0; i < B.length; i++) on[i] = shown(B[i], this.scene) ? 1 : 0;
    const s = Math.max(r0.scale.x, r0.scale.y, r0.scale.z) / this.R0;
    for (const p of this.proxies) { p.visible = vis && !(p.line && (this.far || !outlineMat.visible)); if (!this.all) { p.boundingSphere.center.copy(r0.position); p.boundingSphere.radius = this.R * Math.max(1, s); } }
  }
  // dư ảnh: chép dáng hiện tại, mỗi khối gộp một lệnh vẽ (dùng chung hình, không sao chép)
  ghost(grp, mat) {
    if (!this.rig) return null;
    this.rig.update(); const rig = new FrozenRig(this.rig), at = new THREE.Sphere(new THREE.Vector3().setFromMatrixPosition(this.roots()[0].matrixWorld), this.R);
    for (const p of this.proxies) if (!p.line) { const m = new THREE.SkinnedMesh(p.geometry, mat); m.bindMode = 'detached'; m.skeleton = rig; m.boundingSphere = at; m.matrixAutoUpdate = false; grp.add(m); } // boundingSphere: có sẵn để Three.js khỏi tự tính từng đỉnh
    return rig;
  }
}

const live = new Map(); // Fighter / vật phẩm → Batch
let pkB = null;
export function batchTick(g) {
  if (g.noBatch) { batchExit(); return; } // tắt để so sánh khi đo
  let can = true; const seen = new Set();
  const each = (f, root) => {
    if (!f || !root) return; seen.add(f);
    let b = live.get(f); if (!b) { live.set(f, (b = new Batch(g.scene, () => [root]))); b.at = g.t - WAIT + 0.25; f.batch = b; }
    if (b.tick(g.t, can)) can = false;
    b.sync();
  };
  for (const p of g.players.values()) each(p.fighter, p.fighter.group);
  for (const m of g.mobs.values()) each(m.fighter, m.fighter.group);
  for (const v of g.veh.values()) each(v, v.obj); // xe, ngựa đậu khắp bản đồ
  for (const [f, b] of live) if (!seen.has(f)) { b.clear(); live.delete(f); f.batch = null; }
  if (g.pk.size) {
    if (!pkB) { pkB = new Batch(g.scene, () => [...g.pk.values()].map((k) => k.obj), true); pkB.at = g.t - WAIT + 0.1; }
    if (pkB.tick(g.t, can)) can = false;
    pkB.sync();
  }
}
export function batchExit() { for (const [f, b] of live) { b.clear(); f.batch = null; } live.clear(); if (pkB) pkB.clear(); pkB = null; }
