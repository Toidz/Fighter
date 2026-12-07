// Phương tiện: xe máy, ô tô, ngựa, chó. Hướng tiến = +Z. userData.update(dt, tốc độ m/s) để quay bánh / chạy chân.
import * as THREE from 'three';
import { M, G, put, GFX } from './gfx.js';
import { realWheel, realConvertible, realVehicleMats } from './realobj.js';

const PAL = {
  moto: ['#d43a3a', '#2a7ad4', '#f0c030', '#2ab06a', '#30303a'],
  car: ['#e84a4a', '#3a8ae8', '#f5c542', '#f2f2f2', '#2ad08a', '#9a5cff'],
  horse: ['#8a5a32', '#efe6da', '#3a2a22', '#b07a4a'],
  dog: ['#e0a050', '#f5f0e8', '#3a3030', '#c8b090'],
};

export function buildVehicle(k, seed = 0) {
  const g = new THREE.Group();
  const P = (geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) => put(o.parent || g, M(geo, c, { outline: o.outline !== false, ot: o.ot || 1.05, emissive: o.emissive, cast: o.cast }), x, y, z, rx, ry, rz);
  const pal = PAL[k] || PAL.moto, col = pal[Math.abs(seed) % pal.length];
  const wheels = [], legs = [];
  let head = null, tail = null;
  const wheel = (x, y, z, r, w) => {
    const pv = new THREE.Group(); pv.position.set(x, y, z); g.add(pv);
    if (GFX.real) realWheel(pv, r, w); // đồ hoạ Cao: lốp cao su, mâm 5 nan
    else {
      P(G.cyl(r, r, w, 18), '#1e1e24', 0, 0, 0, 0, 0, Math.PI / 2, { parent: pv });
      P(G.cyl(r * 0.6, r * 0.6, w + 0.02, 12), '#b8c0cc', 0, 0, 0, 0, 0, Math.PI / 2, { parent: pv, outline: false });
      for (let i = 0; i < 3; i++) P(G.box(w + 0.03, r * 1.1, 0.04), '#6a707a', 0, 0, 0, (i / 3) * Math.PI, 0, 0, { parent: pv, outline: false });
    }
    pv.userData.r = r; wheels.push(pv);
  };
  // chân thú: khớp hông xoay quanh trục X
  const leg = (x, y, z, len, thick, c, hoof, phase) => {
    const pv = new THREE.Group(); pv.position.set(x, y, z); g.add(pv);
    P(G.cap(thick, len * 0.45), c, 0, -len * 0.3, 0, 0, 0, 0, { parent: pv });
    P(G.cap(thick * 0.8, len * 0.4), c, 0, -len * 0.72, 0, 0, 0, 0, { parent: pv });
    P(G.cyl(thick * 0.95, thick * 1.05, 0.08, 8), hoof, 0, -len + 0.04, 0, 0, 0, 0, { parent: pv });
    pv.userData.ph = phase; legs.push(pv);
  };

  if (k === 'moto') {
    wheel(0, 0.32, 0.72, 0.32, 0.14); wheel(0, 0.32, -0.68, 0.32, 0.16);
    P(G.box(0.16, 0.14, 1.2), '#2a2a30', 0, 0.48, 0.0, -0.1);                 // khung
    const tank = P(G.sph(0.24, 14, 10), col, 0, 0.78, 0.22); tank.scale.set(0.85, 0.7, 1.4);
    P(G.box(0.26, 0.12, 0.6), '#1a1a20', 0, 0.68, -0.28);                      // yên
    P(G.box(0.3, 0.22, 0.5), col, 0, 0.55, -0.55, 0.25);                       // đuôi
    for (const s of [-1, 1]) P(G.cyl(0.025, 0.025, 0.72, 8), '#b8c0cc', s * 0.09, 0.66, 0.62, -0.38);
    P(G.cyl(0.02, 0.02, 0.7, 8), '#2a2a30', 0, 1.0, 0.5, 0, 0, Math.PI / 2);   // ghi đông
    for (const s of [-1, 1]) P(G.cyl(0.032, 0.032, 0.12, 8), '#111', s * 0.36, 1.0, 0.5, 0, 0, Math.PI / 2);
    P(G.cyl(0.09, 0.07, 0.08, 14), '#e0e0e0', 0, 0.86, 0.76, Math.PI / 2);
    P(G.cyl(0.075, 0.075, 0.02, 14), '#fff8c0', 0, 0.86, 0.81, Math.PI / 2, 0, 0, { outline: false, emissive: '#ffe070' });
    P(G.cyl(0.05, 0.06, 0.6, 10), '#c0c6d0', 0.17, 0.4, -0.35, Math.PI / 2 + 0.15);   // ống xả
    P(G.box(0.16, 0.06, 0.04), '#ff3030', 0, 0.62, -0.82, 0, 0, 0, { outline: false, emissive: '#a01010' });
    P(G.box(0.5, 0.05, 0.36), col, 0, 0.7, 0.72, 0.1);                          // chắn bùn trước
  } else if (k === 'car') {
    for (const sx of [-0.92, 0.92]) for (const sz of [-1.3, 1.3]) wheel(sx, 0.38, sz, 0.38, 0.26);
    if (GFX.real) realConvertible(g, col); // đồ hoạ Cao: ô tô mui trần thân cong sơn bóng
    else {
    P(G.box(1.8, 0.5, 3.9), col, 0, 0.62, 0);                                   // thân dưới
    P(G.box(1.76, 0.24, 1.2), col, 0, 0.98, 1.3, 0.06);                         // nắp capo
    P(G.box(1.76, 0.24, 0.9), col, 0, 0.98, -1.45);                             // cốp
    for (const s of [-1, 1]) P(G.box(0.1, 0.32, 1.7), col, s * 0.85, 1.02, -0.1); // thành cửa
    P(G.box(1.5, 0.12, 1.6), '#3a2a28', 0, 0.88, -0.15);                        // sàn ghế
    P(G.box(0.7, 0.6, 0.18), '#5a3a30', 0, 1.15, -0.72); P(G.box(0.7, 0.12, 0.6), '#6a4a3a', 0, 0.98, -0.42);
    const ws = new THREE.Mesh(G.box(1.6, 0.5, 0.04), new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.35, depthWrite: false }));
    ws.position.set(0, 1.35, 0.62); ws.rotation.x = -0.35; g.add(ws);
    P(G.box(1.66, 0.05, 0.06), '#2a2a30', 0, 1.6, 0.53, -0.35);
    P(G.tor(0.17, 0.025, 14), '#1a1a20', 0, 1.25, 0.35, -0.9);                  // vô lăng
    for (const s of [-1, 1]) {
      P(G.cyl(0.13, 0.13, 0.04, 14), '#fff8c0', s * 0.6, 0.85, 1.96, Math.PI / 2, 0, 0, { outline: false, emissive: '#ffe070' });
      P(G.box(0.34, 0.12, 0.04), '#ff3030', s * 0.6, 0.85, -1.96, 0, 0, 0, { outline: false, emissive: '#a01010' });
      P(G.box(0.1, 0.08, 0.2), '#2a2a30', s * 0.95, 1.12, 0.45);                // gương
    }
    P(G.box(1.84, 0.16, 0.12), '#c0c6d0', 0, 0.45, 1.98); P(G.box(1.84, 0.16, 0.12), '#c0c6d0', 0, 0.45, -1.98);
    P(G.box(0.7, 0.18, 0.02), '#1a1a20', 0, 0.75, 1.96, 0, 0, 0, { outline: false });
    }
  } else if (k === 'horse') {
    const body = P(G.cap(0.34, 1.0), col, 0, 1.1, 0, Math.PI / 2); body.scale.set(0.95, 1, 1.05);
    const nk = new THREE.Group(); nk.position.set(0, 1.3, 0.62); nk.rotation.x = -0.6; g.add(nk); head = nk;
    P(G.cap(0.18, 0.55), col, 0, 0.3, 0, 0, 0, 0, { parent: nk });
    const hd = P(G.cap(0.16, 0.38), col, 0, 0.62, 0.14, 1.35, 0, 0, { parent: nk });
    P(G.sph(0.11, 10, 8), '#2a1a14', 0, 0.55, 0.42, 0, 0, 0, { parent: nk });
    for (const s of [-1, 1]) { P(G.cone(0.05, 0.16, 6), col, s * 0.08, 0.78, 0.02, 0, 0, 0, { parent: nk }); P(G.sph(0.03, 6, 5), '#111', s * 0.13, 0.66, 0.2, 0, 0, 0, { parent: nk, outline: false }); }
    for (let i = 0; i < 6; i++) P(G.box(0.06, 0.16, 0.12), '#2a1a14', 0, 0.12 + i * 0.1, -0.15, 0, 0, 0, { parent: nk, outline: false }); // bờm
    tail = new THREE.Group(); tail.position.set(0, 1.2, -0.85); g.add(tail);
    P(G.cone(0.12, 0.7, 8), '#2a1a14', 0, -0.3, -0.1, -2.7, 0, 0, { parent: tail });
    P(G.box(0.62, 0.1, 0.62), '#6a2a1a', 0, 1.42, -0.05); P(G.box(0.5, 0.12, 0.12), '#5a2a1a', 0, 1.5, 0.22);  // yên
    for (const s of [-1, 1]) P(G.box(0.03, 0.4, 0.03), '#3a2a1a', s * 0.32, 1.2, -0.05, 0, 0, 0, { outline: false });
    leg(-0.2, 0.95, 0.5, 0.95, 0.075, col, '#2a2a2a', 0); leg(0.2, 0.95, 0.5, 0.95, 0.075, col, '#2a2a2a', Math.PI);
    leg(-0.2, 0.95, -0.5, 0.95, 0.08, col, '#2a2a2a', Math.PI); leg(0.2, 0.95, -0.5, 0.95, 0.08, col, '#2a2a2a', 0);
  } else { // dog – chó to cưỡi được
    const body = P(G.cap(0.28, 0.7), col, 0, 0.72, 0, Math.PI / 2); body.scale.set(0.95, 1, 1);
    P(G.sph(0.22, 10, 8), '#f5f0e8', 0, 0.64, 0.38).scale.set(0.9, 0.8, 0.8);   // ngực trắng
    const hd = new THREE.Group(); hd.position.set(0, 1.0, 0.6); g.add(hd); head = hd;
    P(G.sph(0.24, 14, 10), col, 0, 0, 0, 0, 0, 0, { parent: hd });
    P(G.cap(0.1, 0.14), '#f5f0e8', 0, -0.06, 0.24, Math.PI / 2, 0, 0, { parent: hd });
    P(G.sph(0.05, 8, 6), '#1a1a1a', 0, -0.03, 0.37, 0, 0, 0, { parent: hd, outline: false });
    for (const s of [-1, 1]) {
      const ear = P(G.cone(0.09, 0.2, 4), col, s * 0.14, 0.22, -0.02, 0, 0, -s * 0.25, { parent: hd }); ear.scale.z = 0.5;
      P(G.sph(0.035, 6, 5), '#111', s * 0.1, 0.06, 0.2, 0, 0, 0, { parent: hd, outline: false });
    }
    P(G.tor(0.28, 0.03, 12), '#d03a3a', 0, -0.18, 0, Math.PI / 2 - 0.4, 0, 0, { parent: hd, outline: false }); // vòng cổ
    tail = new THREE.Group(); tail.position.set(0, 0.88, -0.55); g.add(tail);
    P(G.tor(0.12, 0.05, 10, Math.PI * 1.4), col, 0, 0.1, -0.06, 0, Math.PI / 2, 0, { parent: tail });
    P(G.box(0.5, 0.08, 0.5), '#2a6ad0', 0, 1.0, -0.05); P(G.box(0.46, 0.04, 0.46), '#ffd24a', 0, 1.05, -0.05, 0, 0, 0, { outline: false });
    leg(-0.16, 0.6, 0.36, 0.62, 0.07, col, '#f5f0e8', 0); leg(0.16, 0.6, 0.36, 0.62, 0.07, col, '#f5f0e8', Math.PI);
    leg(-0.16, 0.6, -0.36, 0.62, 0.075, col, '#f5f0e8', Math.PI); leg(0.16, 0.6, -0.36, 0.62, 0.075, col, '#f5f0e8', 0);
  }
  if (GFX.real && k !== 'car') realVehicleMats(g, k, col);
  // vòng sáng dưới đất khi xe trống (để dễ thấy)
  const ring = new THREE.Mesh(G.tor(k === 'car' ? 2.3 : 1.2, 0.04, 28), new THREE.MeshBasicMaterial({ color: '#9affc0', transparent: true, opacity: 0.55 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  let ph = 0, t = 0;
  g.userData.ring = ring;
  g.userData.update = (dt, speed) => {
    t += dt; ph += dt * speed * (k === 'horse' ? 1.5 : 2.2);
    for (const w of wheels) w.rotation.x += (speed * dt) / w.userData.r;
    const amp = Math.min(1, speed / 3) * 0.75;
    for (const l of legs) l.rotation.x = Math.sin(ph + l.userData.ph) * amp;
    if (head) head.rotation.z = Math.sin(t * 1.5) * 0.03 + Math.sin(ph * 2) * 0.03 * amp;
    if (tail) tail.rotation.y = Math.sin(t * (speed > 0.5 ? 9 : 3)) * 0.4;
    ring.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
  };
  return g;
}
