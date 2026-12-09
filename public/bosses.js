// Mô hình boss Rồng (lửa / băng). Cùng giao diện với Fighter: group, update(), playAttack(), playAnim(), hurt(), die(), ring.
import * as THREE from 'three';
import { M, G, put } from './gfx.js';

const PAL = {
  fire: { body: '#b8281a', belly: '#ffb04a', wing: '#7a1610', mem: '#e2462a', horn: '#2a1a14', eye: '#ffe14d', spike: '#3a1a12', glow: '#ff7a1a' },
  ice:  { body: '#3a8ad0', belly: '#d8f4ff', wing: '#2a5a9a', mem: '#8ad0ff', horn: '#f2f8ff', eye: '#7afcff', spike: '#e8f6ff', glow: '#9af0ff' },
};
const geoCache = new Map();
function wingGeo() { // màng cánh (hình quạt) đùn mỏng
  if (geoCache.has('wing')) return geoCache.get('wing');
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(3.4, 1.4); s.quadraticCurveTo(3.0, 0.4, 3.6, -0.6); s.quadraticCurveTo(2.6, -0.4, 2.4, -1.4);
  s.quadraticCurveTo(1.7, -0.8, 1.2, -1.6); s.quadraticCurveTo(0.8, -0.8, 0, -0.9); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  geoCache.set('wing', g); return g;
}

export class Dragon {
  constructor(kind) {
    const C = PAL[kind] || PAL.fire, P = (parent, geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) => put(parent, M(geo, c, { outline: o.outline !== false, ot: o.ot || 1.04, emissive: o.emissive, side: o.side }), x, y, z, rx, ry, rz);
    this.kind = kind; this.t = Math.random() * 5; this.anim = null; this.hurtT = 0; this.dead = false; this.deadT = 0; this.phase = 0;
    const root = this.group = new THREE.Group();
    const lean = this.lean = new THREE.Group(); root.add(lean);
    const body = this.body = new THREE.Group(); body.position.y = 2.1; lean.add(body);
    // thân + bụng + gai lưng
    const torso = P(body, G.cap(0.95, 2.2), C.body, 0, 0, 0, Math.PI / 2); torso.scale.set(1, 1, 0.92);
    P(body, G.cap(0.72, 2.0), C.belly, 0, -0.32, 0.05, Math.PI / 2, 0, 0, { outline: false }).scale.set(1, 1, 0.8);
    for (let i = 0; i < 6; i++) P(body, G.cone(0.16, 0.5, 6), C.spike, 0, 0.95 - Math.abs(i - 2.5) * 0.05, 1.2 - i * 0.48);
    // cổ (chuỗi đốt) + đầu
    const neck = this.neck = new THREE.Group(); neck.position.set(0, 0.45, 1.55); neck.rotation.x = 0.7; body.add(neck);
    for (let i = 0; i < 4; i++) P(neck, G.sph(0.52 - i * 0.05, 14, 10), C.body, 0, i * 0.42, 0);
    for (let i = 0; i < 4; i++) P(neck, G.cone(0.1, 0.32, 5), C.spike, 0, i * 0.42, -0.45, -0.9);
    const head = this.head = new THREE.Group(); head.position.set(0, 1.7, 0.05); head.rotation.x = -0.55; neck.add(head);
    P(head, G.box(0.9, 0.62, 1.0), C.body, 0, 0, 0);
    P(head, G.box(0.66, 0.4, 0.9), C.body, 0, 0.02, 0.85);                                     // mõm trên
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.2, 0.3); head.add(jaw);
    P(jaw, G.box(0.6, 0.18, 1.2), C.belly, 0, -0.08, 0.5);                                      // hàm dưới
    for (const sx of [-0.22, 0, 0.22]) P(jaw, G.cone(0.04, 0.14, 4), '#ffffff', sx, 0.06, 1.0, 0, 0, 0, { outline: false });
    for (const sx of [-0.24, 0.24]) P(head, G.cone(0.04, 0.14, 4), '#ffffff', sx, -0.2, 1.2, Math.PI, 0, 0, { outline: false });
    for (const s of [-1, 1]) {
      P(head, G.sph(0.1, 8, 6), C.eye, s * 0.36, 0.16, 0.35, 0, 0, 0, { outline: false, emissive: C.eye });
      const horn = P(head, G.cone(0.12, 0.85, 7), C.horn, s * 0.3, 0.42, -0.35, -1.0, 0, -s * 0.35); horn.scale.z = 0.9;
      P(head, G.cone(0.07, 0.4, 5), C.horn, s * 0.42, 0.1, -0.45, -1.2, 0, -s * 0.9);
      P(head, G.sph(0.05, 6, 5), '#1a0a08', s * 0.16, 0.1, 1.3, 0, 0, 0, { outline: false });    // lỗ mũi
    }
    this.mouthGlow = put(head, new THREE.Mesh(G.sph(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: C.glow, transparent: true, opacity: 0 })), 0, -0.15, 1.15);
    // cánh
    this.wings = [];
    for (const s of [-1, 1]) {
      const wp = new THREE.Group(); wp.position.set(s * 0.6, 0.7, 0.55); body.add(wp);
      const inner = new THREE.Group(); inner.scale.x = s; wp.add(inner); // lật gương cho cánh trái
      const mem = new THREE.Mesh(wingGeo(), new THREE.MeshToonMaterial({ color: C.mem, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
      mem.rotation.x = Math.PI / 2; mem.castShadow = true; inner.add(mem);
      // xương cánh: từ gốc (0,0) tới các đỉnh của màng (mặt phẳng XZ)
      for (const [x, z, r] of [[3.4, 1.4, 0.07], [3.6, -0.6, 0.04], [2.4, -1.4, 0.04], [1.2, -1.6, 0.035]]) {
        const len = Math.hypot(x, z), bone = M(G.cyl(r, r * 0.7, len, 6), C.wing, { outline: false });
        bone.position.set(x / 2, 0.03, z / 2); bone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z).normalize()); inner.add(bone);
      }
      wp.userData.s = s; this.wings.push(wp);
    }
    // đuôi (chuỗi đốt, mỗi đốt là con của đốt trước)
    this.tail = []; let parent = body, z0 = -1.5;
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.Group(); seg.position.set(0, i === 0 ? -0.1 : 0, z0); parent.add(seg);
      const r = 0.55 - i * 0.065;
      P(seg, G.sph(r, 12, 9), C.body, 0, 0, -0.35).scale.set(1, 0.9, 1.3);
      P(seg, G.cone(0.08, 0.26, 5), C.spike, 0, r * 0.9, -0.35);
      this.tail.push(seg); parent = seg; z0 = -0.62;
    }
    P(parent, G.cone(0.22, 0.6, 4), C.spike, 0, 0, -0.95, -Math.PI / 2).scale.z = 0.4;
    // chân
    this.legs = [];
    for (const [x, z, ph] of [[-0.7, 0.9, 0], [0.7, 0.9, Math.PI], [-0.75, -0.95, Math.PI], [0.75, -0.95, 0]]) {
      const hip = new THREE.Group(); hip.position.set(x, -0.4, z); body.add(hip);
      P(hip, G.cap(0.3, 0.6), C.body, 0, -0.45, 0);
      P(hip, G.cap(0.22, 0.55), C.body, 0, -1.1, 0.12);
      P(hip, G.box(0.42, 0.18, 0.55), C.horn, 0, -1.55, 0.22);
      for (const sx of [-0.13, 0, 0.13]) P(hip, G.cone(0.05, 0.18, 4), '#f0f0f0', sx, -1.58, 0.55, Math.PI / 2, 0, 0, { outline: false });
      hip.userData.ph = ph; this.legs.push(hip);
    }
    // vòng sáng dưới chân
    this.ring = new THREE.Mesh(G.tor(2.4, 0.06, 36), new THREE.MeshBasicMaterial({ color: C.glow, transparent: true, opacity: 0.7 }));
    this.ring.rotation.x = Math.PI / 2; this.ring.position.y = 0.05; root.add(this.ring);
    this.aura = null; this.headC = head;
    root.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  }
  // cắn / phun / dậm chân. Trả về thời gian (giây) tới lúc trúng đòn
  playAttack(w) {
    if (w === 'breath') { this.anim = { k: 'breath', t: 0, dur: 1.7 }; return 0.8; }
    if (w === 'stomp') { this.anim = { k: 'stomp', t: 0, dur: 1.1 }; return 0.9; }
    this.anim = { k: 'bite', t: 0, dur: 0.65 }; return 0.38;
  }
  playAnim(k, dur) { this.anim = { k, t: 0, dur }; }
  get attacking() { return !!this.anim; }
  hurt() { this.hurtT = 0.25; }
  stun() {}
  die() { this.dead = true; this.deadT = 0; this.anim = null; }
  equip() {} setSlot() {}
  update(dt, c) {
    this.t += dt; const t = this.t, sp = Math.min(1.4, (c && c.speed) || 0);
    this.hurtT = Math.max(0, this.hurtT - dt);
    const flying = this.group.position.y > 0.6;
    this.phase += dt * (3 + sp * 5);
    // vỗ cánh
    const flapSpeed = flying ? 9 : sp > 0.1 ? 5 : 2.2, flapAmp = flying ? 0.75 : sp > 0.1 ? 0.35 : 0.18;
    for (const w of this.wings) w.rotation.z = w.userData.s * (0.62 + Math.sin(t * flapSpeed) * flapAmp);
    // đuôi uốn lượn
    this.tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 2 - i * 0.6) * 0.16; s.rotation.x = 0.05 + Math.sin(t * 1.3 - i * 0.5) * 0.04; });
    // chân: đi / gập khi bay
    for (const l of this.legs) l.rotation.x = flying ? 0.9 : Math.sin(this.phase + l.userData.ph) * 0.55 * Math.min(1, sp * 1.5);
    let neckX = 0.7 + Math.sin(t * 1.5) * 0.05, headX = -0.55, jawX = 0.05 + Math.max(0, Math.sin(t * 0.7)) * 0.08, bodyY = 2.1 + Math.sin(t * 2) * 0.05, leanX = 0, glow = 0;
    if (this.anim && !this.dead) {
      const A = this.anim; A.t += dt; const u = Math.min(1, A.t / A.dur);
      if (A.k === 'bite') { const k = Math.sin(u * Math.PI); neckX = 0.7 + k * 0.6; headX = -0.55 + k * 0.15; jawX = u < 0.5 ? u * 1.4 : (1 - u) * 1.4; }
      else if (A.k === 'breath') { const k = u < 0.45 ? u / 0.45 : 1; neckX = 0.7 + (u < 0.45 ? -0.35 * k : 0.35); headX = -0.55 + (u < 0.45 ? -0.2 * k : 0.25); jawX = u < 0.45 ? 0.2 : 0.75; glow = u < 0.45 ? k : 1 - (u - 0.45) / 0.55; }
      else if (A.k === 'stomp') { const k = u < 0.75 ? Math.sin((u / 0.75) * Math.PI / 2) : 1 - (u - 0.75) / 0.25; leanX = -0.35 * k; bodyY += k * 0.6; if (u > 0.75) { leanX = 0.1 * (1 - u); } }
      if (A.t >= A.dur) this.anim = null;
    }
    if (this.hurtT > 0) leanX += 0.08;
    const k = Math.min(1, dt * 12);
    this.neck.rotation.x += (neckX - this.neck.rotation.x) * k;
    this.head.rotation.x += (headX - this.head.rotation.x) * k;
    this.jaw.rotation.x += (jawX - this.jaw.rotation.x) * k;
    this.body.position.y += (bodyY - this.body.position.y) * k;
    this.mouthGlow.material.opacity = glow * 0.9; this.mouthGlow.scale.setScalar(1 + glow * 1.5);
    if (!this.dead) this.lean.rotation.x += (leanX - this.lean.rotation.x) * k;
    this.ring.visible = !this.dead;
    if (this.dead) { // ngã nghiêng sang bên
      this.deadT += dt; const u = Math.min(1, this.deadT / 0.9);
      this.lean.rotation.z = u * 1.35; this.lean.position.y = -u * 0.8;
      for (const w of this.wings) w.rotation.z = w.userData.s * 0.1;
    }
  }
}

// Gấu xám triệu hồi (Kakashi – nhẫn thuật triệu hồi). Cùng giao diện với Fighter: group, update(), playAttack(), playAnim(), hurt(), die(), ring.
export class Bear {
  constructor() {
    const FUR = '#7c7872', DARK = '#57534d', LIGHT = '#aaa294', NOSE = '#1c1a18', CLAW = '#ece6da';
    const P = (parent, geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) => put(parent, M(geo, c, { outline: o.outline !== false, ot: o.ot || 1.04 }), x, y, z, rx, ry, rz);
    this.t = Math.random() * 5; this.anim = null; this.hurtT = 0; this.dead = false; this.deadT = 0; this.phase = 0; this.aura = null;
    const root = this.group = new THREE.Group();
    // trục xoay ở hông sau để đứng chồm lên bằng hai chân sau
    const lean = this.lean = new THREE.Group(); lean.position.z = -0.6; root.add(lean);
    const body = this.body = new THREE.Group(); body.position.set(0, 1.05, 0.6); lean.add(body);
    P(body, G.cap(0.62, 1.2), FUR, 0, 0, 0, Math.PI / 2).scale.set(1.05, 1, 0.95);       // thân
    P(body, G.sph(0.6, 16, 12), FUR, 0, 0.22, 0.45).scale.set(1.05, 0.9, 1);             // u vai
    P(body, G.sph(0.46, 14, 10), LIGHT, 0, -0.22, 0.3, 0, 0, 0, { outline: false }).scale.set(1, 0.7, 1.4); // bụng sáng màu
    P(body, G.sph(0.14, 8, 6), DARK, 0, 0.12, -1.05);                                     // đuôi cụt
    // đầu
    const head = this.head = new THREE.Group(); head.position.set(0, 0.32, 1.05); body.add(head);
    P(head, G.sph(0.4, 16, 12), FUR, 0, 0, 0).scale.set(1.05, 0.95, 1);
    P(head, G.cap(0.2, 0.26), LIGHT, 0, -0.08, 0.36, Math.PI / 2);                          // mõm
    P(head, G.sph(0.08, 8, 6), NOSE, 0, -0.02, 0.6, 0, 0, 0, { outline: false });          // mũi
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.2, 0.2); head.add(jaw);
    P(jaw, G.box(0.24, 0.07, 0.32), DARK, 0, 0, 0.12);
    for (const s of [-1, 1]) {
      P(head, G.sph(0.12, 10, 8), FUR, s * 0.27, 0.32, -0.04).scale.set(1, 1, 0.6);         // tai
      P(head, G.sph(0.065, 8, 6), DARK, s * 0.27, 0.32, 0.01, 0, 0, 0, { outline: false }).scale.set(1, 1, 0.5);
      P(head, G.sph(0.045, 8, 6), NOSE, s * 0.15, 0.1, 0.33, 0, 0, 0, { outline: false });  // mắt
      for (let i = 0; i < 3; i++) P(head, G.box(0.02, 0.1, 0.02), DARK, s * (0.05 + i * 0.03), 0.2, 0.36, -0.3, 0, s * 0.3, { outline: false }); // lông mày rậm
    }
    // bốn chân (2 chân trước: legs[0..1])
    this.legs = [];
    for (const [x, z, ph] of [[-0.38, 0.62, 0], [0.38, 0.62, Math.PI], [-0.4, -0.62, Math.PI], [0.4, -0.62, 0]]) {
      const hip = new THREE.Group(); hip.position.set(x, -0.15, z); body.add(hip);
      P(hip, G.cap(0.21, 0.55), FUR, 0, -0.38, 0);
      P(hip, G.box(0.3, 0.16, 0.36), DARK, 0, -0.82, 0.06);
      for (const sx of [-0.09, 0, 0.09]) P(hip, G.cone(0.03, 0.14, 4), CLAW, sx, -0.84, 0.29, Math.PI / 2, 0, 0, { outline: false });
      hip.userData.ph = ph; this.legs.push(hip);
    }
    this.ring = new THREE.Mesh(G.tor(1.3, 0.05, 30), new THREE.MeshBasicMaterial({ color: '#7ae8ff', transparent: true, opacity: 0.7 }));
    this.ring.rotation.x = Math.PI / 2; this.ring.position.y = 0.05; root.add(this.ring);
    this.group.scale.setScalar(1.15);
    root.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  }
  // vả móng: chồm lên rồi giáng hai chân trước xuống. Trả về thời gian (giây) tới lúc trúng đòn
  playAttack() { this.anim = { k: 'swipe', t: 0, dur: 0.7 }; return 0.38; }
  playAnim(k, dur) { this.anim = { k, t: 0, dur }; }
  get attacking() { return !!this.anim; }
  hurt() { this.hurtT = 0.25; }
  stun() {}
  die() { this.dead = true; this.deadT = 0; this.anim = null; }
  equip() {} setSlot() {}
  update(dt, c) {
    this.t += dt; const t = this.t, sp = Math.min(1.4, (c && c.speed) || 0);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.phase += dt * (4 + sp * 7);
    let leanX = 0, bodyY = 1.05 + Math.sin(t * 2.2) * 0.02, headX = Math.sin(t * 1.3) * 0.05, jawX = 0, front = null;
    for (const l of this.legs) l.rotation.x = Math.sin(this.phase + l.userData.ph) * 0.6 * Math.min(1, sp * 1.5);
    if (this.anim && !this.dead) {
      const A = this.anim; A.t += dt; const u = Math.min(1, A.t / A.dur);
      if (A.k === 'swipe') { // chồm lên (0 → 0,5) rồi giáng xuống (0,5 → 0,7)
        const up = u < 0.5 ? Math.sin((u / 0.5) * Math.PI / 2) : Math.max(0, 1 - (u - 0.5) / 0.2);
        leanX = -0.75 * up; headX = -0.25 * up; jawX = 0.5 * up; front = u < 0.5 ? -1.6 * up : -1.6 * up + 0.6 * (1 - up);
      } else if (A.k === 'roar') { const k = Math.sin(u * Math.PI); leanX = -0.9 * k; headX = -0.5 * k; jawX = 0.7 * k; front = -1.2 * k; }
      if (A.t >= A.dur) this.anim = null;
    }
    if (front !== null) for (let i = 0; i < 2; i++) this.legs[i].rotation.x = front;
    if (this.hurtT > 0) leanX += 0.06;
    const k = Math.min(1, dt * 14);
    this.head.rotation.x += (headX - this.head.rotation.x) * k;
    this.jaw.rotation.x += (jawX - this.jaw.rotation.x) * k;
    this.body.position.y += (bodyY - this.body.position.y) * k;
    if (!this.dead) this.lean.rotation.x += (leanX - this.lean.rotation.x) * k;
    this.ring.visible = !this.dead;
    if (this.dead) { this.deadT += dt; const u = Math.min(1, this.deadT / 0.8); this.lean.rotation.z = u * 1.4; this.lean.position.y = -u * 0.5; }
  }
}
