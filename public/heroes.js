// Client cho nhóm nhân vật mới (Quan Vũ, Musashi, Ichigo, Saitama, Deku, Jotaro) và sự kiện map Phố Neon / Trạm Không Gian.
// main.js gọi: initHeroes(api) · heroStart(game) / heroExit() · heroSpecialFx (Q/E) · heroTryC / heroCFx (C) · heroTryZ / heroZFx (Z) · heroMapEv (tin 'mapev').
import * as THREE from 'three';

const S = window.SHARED, C = S.C, SPS = S.SPECIALS;
export const HERO_IDS = new Set(['quanvu', 'musashi', 'ichigo', 'saitama', 'deku', 'jotaro']);
let A = null; // hàm của main.js
const $ = (id) => document.getElementById(id);
const g0 = () => A.game();
const posOf = (p) => { const g = g0(); return p === g.me ? g.L : p; };
const yawOf = (p) => { const g = g0(); return p === g.me ? g.L.yaw : p.yaw; };
const near = (x, z, d = 45) => { const L = g0().L; return Math.hypot(x - L.x, z - L.z) < d; };
const basic = (c, o = 0.6, extra = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, ...extra });

export function initHeroes(api) {
  A = api;
  const st = document.createElement('style');
  st.textContent = '#hxdark{position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .12s;background:radial-gradient(circle at 50% 56%,rgba(0,0,0,0) 0,rgba(0,0,0,.25) 12%,rgba(2,2,10,.96) 34%)}'
    + '#hxbanner{position:fixed;top:132px;left:50%;transform:translateX(-50%);z-index:6;pointer-events:none;font:800 22px system-ui;letter-spacing:1px;color:#fff;text-shadow:0 0 12px var(--c,#f00),0 2px 3px #000;opacity:0;transition:opacity .3s}';
  document.head.appendChild(st);
  for (const id of ['hxdark', 'hxbanner']) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); }
}
function banner(text, color, sec) {
  const el = $('hxbanner'); el.textContent = text; el.style.setProperty('--c', color); el.style.opacity = '1';
  clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, sec * 1000);
}
export function heroStart(g) { g.grav = (S.MAPS[g.mapId] || {}).grav || 1; resetScreen(); }
export function heroExit() { resetScreen(); }
function resetScreen() { for (const h of rtList) clearTimeout(h); rtList.length = 0; mounts.clear(); const c = A.canvas(); if (c) c.style.filter = ''; $('hxdark').style.opacity = '0'; $('hxbanner').style.opacity = '0'; }
// hẹn giờ theo thời gian thực (hiệu ứng toàn màn hình phải khớp với server dù máy chậm); thoát trận thì huỷ hết
const rtList = [];
const rt = (sec, fn) => { const h = setTimeout(() => { rtList.splice(rtList.indexOf(h), 1); if (g0()) fn(); }, sec * 1000); rtList.push(h); };

// Saitama: mặt nghiêm túc trong sec giây (chiêu "nghiêm túc"), xong trở lại mặt chán đời
function serious(p, sec) {
  const f = p && p.fighter; if (!f || !f.setExpr || p.profile.outfit !== 'saitama') return;
  f.setExpr('saitama_s'); const until = f.seriousUntil = performance.now() + sec * 1000;
  rt(sec, () => { if (f.seriousUntil === until) f.setExpr(null); });
}

// Ichigo mặt nạ Hollow: Q giảm hồi chiêu (main.js gọi khi đặt hồi chiêu Q của mình); khớp server theo thời gian thực
export function heroQcd(cd) {
  const g = g0(), Z = (SPS[g.me.profile.outfit] || {}).z;
  return Z && Z.kind === 'hollowmask' && g.L.hollowUntil > performance.now() ? cd * (1 - Z.qcd) : cd;
}

// Quan Vũ: ngựa Xích Thố đi theo người cưỡi cho tới khi bấm C lần nữa, gục hoặc rời trận (lên xe thì ẩn ngựa)
const mounts = new Map(); // người chơi → mục hiệu ứng trong game.fxs
function setMount(p, on) {
  const g = g0(), old = mounts.get(p);
  p.horse = on; if (p === g.me) g.L.horse = on;
  if (old) { old.t = old.life; mounts.delete(p); }
  if (!on) return;
  const horse = buildHorse(), legs = horse.userData.legs; let px = posOf(p).x, pz = posOf(p).z, ph = 0, ent = null;
  A.addFx(horse, 1e6, () => {
    if (!p.horse || !p.alive || g0() !== g) { p.horse = false; if (p === g.me) g.L.horse = false; if (ent) ent.t = ent.life; mounts.delete(p); return; }
    const P = posOf(p), v = Math.hypot(P.x - px, P.z - pz); px = P.x; pz = P.z;
    horse.visible = !p.veh && p.fighter.group.visible; horse.position.set(P.x, P.y, P.z); horse.rotation.y = yawOf(p);
    ph += Math.min(0.5, v * 2.2);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.8 : 0)) * 0.7 * Math.min(1, v * 12); });
    if (v > 0.05 && horse.visible && Math.random() < 0.3) A.burst(P.x, 0.2, P.z, '#b8a080', 2, 2, 0.4, 0.12, 4);
  });
  ent = g.fxs[g.fxs.length - 1]; mounts.set(p, ent);
}

// mặt nạ Hollow: sọ trắng che mặt, hai hốc mắt đen tròng vàng, sọc đỏ bên trái, hàm răng
function buildHollowMask() {
  const m = new THREE.Group(), W = new THREE.MeshLambertMaterial({ color: '#f4f1ea' }), BK = new THREE.MeshBasicMaterial({ color: '#0a0608' }), RD = new THREE.MeshBasicMaterial({ color: '#c8141e' }), YE = new THREE.MeshBasicMaterial({ color: '#ffd21a' });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.29, 26, 18, Math.PI / 2 - 1.05, 2.1, 0.5, 2.05), W); skull.scale.set(1, 1.04, 0.98); m.add(skull);
  const onFace = (geo, mat, x, y, lift = 0.004) => { const r = 0.29 + lift, z = Math.sqrt(Math.max(0.001, r * r - x * x - (y / 1.04) * (y / 1.04))) * 0.98; const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.lookAt(x * 3, y * 3, z * 3); m.add(o); return o; };
  for (const s of [-1, 1]) {
    onFace(new THREE.CircleGeometry(0.05, 16), BK, s * 0.1, 0.01).scale.set(1.25, 0.75, 1); // hốc mắt
    onFace(new THREE.CircleGeometry(0.013, 10), YE, s * 0.1, 0.01, 0.007);                    // tròng vàng
  }
  for (const [x, y0, y1] of [[0.06, 0.2, 0.06], [0.16, 0.16, -0.06], [0.2, 0.06, -0.12]]) { // sọc đỏ bên trái mặt
    for (let i = 0; i <= 6; i++) { const y = y0 + (y1 - y0) * i / 6; onFace(new THREE.PlaneGeometry(0.026, Math.abs(y1 - y0) / 6 + 0.01), RD, x, y, 0.005); }
  }
  onFace(new THREE.PlaneGeometry(0.17, 0.006), BK, 0, -0.135, 0.005);                       // khe miệng
  for (let i = -3; i <= 3; i++) onFace(new THREE.PlaneGeometry(0.005, 0.05), BK, i * 0.024, -0.135, 0.005); // răng
  return m;
}
// khí tức đen hắc ám: ngọn lửa đen bao quanh người, lõi đỏ, khói đen bốc lên
function hollowFx(p, sec) {
  const f = p.fighter, grp = new THREE.Group(), mask = buildHollowMask();
  const layer = (w, h, c, o, add) => { const pts = [[0.3, 0], [0.66, 0.35], [0.78, 0.95], [0.62, 1.6], [0.38, 2.15], [0.12, 2.6], [0, 2.85]].map(([x, y]) => new THREE.Vector2(x * w, y * h)); const o2 = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), basic(c, o, { side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); grp.add(o2); return o2; };
  const outer = layer(1.05, 1.05, '#07040a', 0.34), inner = layer(0.8, 0.92, '#ff2a3a', 0.16, true);
  f.group.add(grp); if (f.headC) f.headC.add(mask);
  A.addFx(new THREE.Group(), sec, (u) => {
    const on = p.alive && f.group.visible; grp.visible = on; mask.visible = p.alive;
    if (u >= 1) { f.group.remove(grp); if (mask.parent) mask.parent.remove(mask); return; }
    if (!on) return;
    const t = u * sec; grp.rotation.y += 0.1; const k = 1 + Math.sin(t * 22) * 0.06; grp.scale.set(k, 1 + Math.sin(t * 17) * 0.08, k);
    outer.material.opacity = 0.3 + Math.sin(t * 30) * 0.08; inner.material.opacity = 0.14 + Math.sin(t * 26 + 1) * 0.06;
    if (Math.random() < 0.3) { const P = posOf(p), a = Math.random() * 6.28, r = 0.45 + Math.random() * 0.25; A.burst(P.x + Math.sin(a) * r, P.y + 0.2 + Math.random() * 1.9, P.z + Math.cos(a) * r, Math.random() < 0.25 ? '#ff2a3a' : '#0a0608', 1, 1.2, 0.5, 0.08, -5); } // khói đen bốc quanh viền, không che mặt
  });
}

/* ------------------------------------------------------------ Mô hình phụ */
// ngựa Xích Thố: đỏ thẫm, bờm đen; chạy theo người cưỡi
function buildHorse() {
  const h = new THREE.Group(), R = '#a8281a', R2 = '#7a1a10', BK = '#17141a';
  const box = (w, hh, d, c, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.rotation.x = rx; h.add(m); return m; };
  box(0.5, 0.5, 1.4, R, 0, 1.0, 0);                       // thân
  box(0.3, 0.6, 0.3, R, 0, 1.4, 0.72, -0.5);              // cổ
  box(0.26, 0.26, 0.55, R2, 0, 1.68, 0.98, 0.25);         // đầu
  box(0.08, 0.5, 0.36, BK, 0, 1.56, 0.66, -0.5);          // bờm
  box(0.1, 0.5, 0.1, BK, 0, 0.95, -0.78, 0.5);            // đuôi
  box(0.56, 0.08, 0.5, '#d8b44a', 0, 1.27, 0);            // yên vàng
  const legs = [];
  for (const [x, z] of [[-0.17, 0.52], [0.17, 0.52], [-0.17, -0.52], [0.17, -0.52]]) {
    const pv = new THREE.Group(); pv.position.set(x, 0.8, z); h.add(pv);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), new THREE.MeshLambertMaterial({ color: R2 })); l.position.y = -0.4; pv.add(l);
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.16), new THREE.MeshLambertMaterial({ color: BK })); hoof.position.y = -0.82; pv.add(hoof);
    legs.push(pv);
  }
  h.userData.legs = legs;
  return h;
}
function rideHorse(p, sec) {
  const g = g0(), horse = buildHorse();
  A.addFx(horse, sec, (u) => {
    const P = posOf(p); horse.visible = p.alive; horse.position.set(P.x, P.y - 0.35, P.z); horse.rotation.y = yawOf(p);
    const t = u * sec * 14; horse.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(t + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.8 : 0)) * 0.7; });
    if (Math.random() < 0.25) A.burst(P.x, 0.2, P.z, '#b8a080', 2, 2, 0.4, 0.12, 4);
  });
  if (near(posOf(p).x, posOf(p).z)) A.tone(220, 0.25, 'square', 0.06, -80);
  return horse;
}
// Stand Star Platinum: bóng tím trong suốt sau lưng Jotaro; mode: 'ora' đấm liên hoàn · 'finger' chỉ tay · 'guard' khoanh tay · 'pose' đứng
function standFx(p, sec, mode) {
  const grp = new THREE.Group(), mat = basic('#7a5aff', 0, { blending: THREE.AdditiveBlending }), skin = basic('#b48aff', 0), gold = basic('#ffd24a', 0);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); grp.add(o); return o; };
  add(new THREE.BoxGeometry(0.62, 0.8, 0.32), mat, 0, 1.6, 0);
  add(new THREE.SphereGeometry(0.22, 14, 10), skin, 0, 2.2, 0);
  add(new THREE.TorusGeometry(0.22, 0.03, 6, 20), gold, 0, 2.3, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) add(new THREE.ConeGeometry(0.05, 0.3, 5), mat, Math.sin(i * 1.05 - 2.6) * 0.18, 2.42, -0.06 - Math.cos(i * 1.05 - 2.6) * 0.1).rotation.x = -0.5; // tóc dựng
  const arms = [-1, 1].map((s) => { const pv = new THREE.Group(); pv.position.set(s * 0.38, 1.9, 0); grp.add(pv); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.75, 8), mat); a.rotation.x = Math.PI / 2; a.position.z = 0.36; pv.add(a); const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skin); f.position.z = 0.78; pv.add(f); return pv; });
  A.addFx(grp, sec, (u) => {
    const P = posOf(p), yaw = yawOf(p), fade = Math.min(1, u * sec / 0.15, (1 - u) * sec / 0.25);
    grp.position.set(P.x - Math.sin(yaw) * 0.35 + Math.cos(yaw) * 0.25, P.y, P.z - Math.cos(yaw) * 0.35 - Math.sin(yaw) * 0.25); grp.rotation.y = yaw;
    mat.opacity = 0.42 * fade; skin.opacity = 0.6 * fade; gold.opacity = 0.9 * fade;
    const t = u * sec;
    arms.forEach((pv, i) => {
      if (mode === 'ora') { const k = (Math.sin(t * 46 + i * Math.PI) + 1) / 2; pv.position.z = k * 0.55; pv.rotation.y = (i ? -1 : 1) * (0.25 - k * 0.2); pv.rotation.x = Math.sin(t * 23 + i) * 0.25; }
      else if (mode === 'finger') { pv.position.z = i ? Math.min(0.6, t * 3) : 0; pv.rotation.x = i ? 0 : 1.2; }
      else if (mode === 'guard') { pv.rotation.y = (i ? 1 : -1) * 0.9; pv.position.z = 0.1; }
      else { pv.rotation.x = 1.3; }
    });
  });
}
// nắm đấm khổng lồ của Saitama (mặt trước +Z): găng đỏ đặc – mu bàn tay, 4 khớp ngón nhô trên mép, 4 đốt ngón gập phía trước,
// ngón cái vắt ngang, cổ găng loe đỏ thẫm, cẳng tay áo vàng. M = { fist, cuff, sleeve }; outline: thêm viền đen kiểu hoạt hình
function fistModel(W, M, outline) {
  const f = new THREE.Group(), ink = outline ? new THREE.MeshBasicMaterial({ color: '#17161d', side: THREE.BackSide, transparent: true }) : null;
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); f.add(o);
    if (ink) { const e = new THREE.Mesh(geo, ink); e.position.copy(o.position); e.rotation.copy(o.rotation); e.scale.setScalar(1.06); f.add(e); }
    return o;
  };
  add(new THREE.BoxGeometry(W * 0.95, W * 0.8, W * 0.75), M.fist, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * W * 0.235;
    add(new THREE.SphereGeometry(W * 0.15, 14, 10), M.fist, x, W * 0.3, W * 0.3);                          // khớp ngón nhô
    add(new THREE.BoxGeometry(W * 0.21, W * 0.5, W * 0.2), M.fist, x, -W * 0.04, W * 0.43);                 // đốt ngón gập
  }
  add(new THREE.CylinderGeometry(W * 0.13, W * 0.14, W * 0.6, 12), M.fist, W * 0.1, -W * 0.33, W * 0.4, 0, 0, Math.PI / 2 - 0.15); // ngón cái
  add(new THREE.CylinderGeometry(W * 0.36, W * 0.47, W * 0.45, 20), M.cuff, 0, 0, -W * 0.58, Math.PI / 2); // cổ găng loe về phía khuỷu
  add(new THREE.CylinderGeometry(W * 0.33, W * 0.37, W * 2.2, 20), M.sleeve, 0, 0, -W * 1.9, Math.PI / 2); // tay áo vàng
  if (ink) f.userData.ink = ink;
  return f;
}
// dư ảnh Saitama: hình bóng giản lược (đầu trọc, thân vàng, găng / ủng đỏ, áo choàng trắng), mờ dần rồi tan
const ghostGeo = {};
function saitamaGhost(x, y, z, yaw, life = 0.45, o0 = 0.55) {
  const G = ghostGeo.head ? ghostGeo : Object.assign(ghostGeo, {
    head: new THREE.SphereGeometry(0.22, 12, 9), body: new THREE.CapsuleGeometry(0.19, 0.42, 4, 10), limb: new THREE.CapsuleGeometry(0.075, 0.5, 3, 8),
    fist: new THREE.SphereGeometry(0.075, 8, 6), boot: new THREE.CylinderGeometry(0.08, 0.075, 0.3, 8), cape: new THREE.PlaneGeometry(0.55, 1.05),
  });
  const mk = (c) => basic(c, o0, { side: THREE.DoubleSide }), mats = [mk('#f0c8a0'), mk('#f4c430'), mk('#d42828'), mk('#f6f6fa')];
  const grp = new THREE.Group(), add = (geo, m, px, py, pz, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.set(rx, 0, rz); grp.add(o); };
  add(G.head, mats[0], 0, 1.68, 0); add(G.body, mats[1], 0, 1.15, 0);
  for (const s of [-1, 1]) { add(G.limb, mats[1], s * 0.1, 0.55, 0); add(G.boot, mats[2], s * 0.1, 0.2, 0.02); add(G.limb, mats[1], s * 0.3, 1.18, 0.05, 0, s * 0.15); add(G.fist, mats[2], s * 0.33, 0.88, 0.08); }
  add(G.cape, mats[3], 0, 1.0, -0.2, 0.15);
  grp.position.set(x, y, z); grp.rotation.y = yaw;
  A.addFx(grp, life, (u) => { for (const m of mats) m.opacity = o0 * (1 - u); });
}
// Saitama E: nhảy ngang qua lại siêu thanh trong sec giây – chạy thì để lại vệt dư ảnh, đứng yên thì dư ảnh loé hai bên trái / phải
function sideHops(p, sec) {
  let acc = 0, side = 1, last = null;
  A.addFx(new THREE.Group(), sec, (u) => {
    if (!p.alive) return;
    const g = g0(), P = posOf(p), yw = yawOf(p);
    acc += 1; if (acc < 3) return; acc = 0;                    // mỗi 3 khung hình một dư ảnh
    const moved = last ? Math.hypot(P.x - last.x, P.z - last.z) : 0;
    if (last && moved > 0.15) saitamaGhost(last.x, last.y, last.z, yw, 0.4, 0.5);
    else { side = -side; const d = 0.9 + Math.random() * 0.8, lx = Math.cos(yw) * side * d, lz = -Math.sin(yw) * side * d; saitamaGhost(P.x + lx, P.y, P.z + lz, yw, 0.3, 0.45); A.burst(P.x + lx, P.y + 0.1, P.z + lz, '#d8c8a8', 3, 2, 0.3, 0.12, 2); }
    last = { x: P.x, y: P.y, z: P.z };
    if (p === g.me && Math.random() < 0.15) A.noise(0.05, 0.06, 3200);
  });
}
// vòng áp lực khí dựng đứng, mặt vòng vuông góc hướng đấm, nở to rồi tan
function shockRing(x, y, z, yaw, r, c, life = 0.5) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.08, 6, 32), basic(c, 0.7, { blending: THREE.AdditiveBlending }));
  ring.rotation.y = yaw; ring.position.set(x, y, z);
  A.addFx(ring, life, (u) => { ring.scale.setScalar(1 + u * 0.9); ring.material.opacity = 0.7 * (1 - u); });
}
// Cú đấm chết người (Saitama), phần 1: nắm đấm siêu to (găng đỏ, tay áo vàng, viền đen) thúc ra chếch bên phải phía trước,
// xoay nghiêng cho camera sau lưng thấy rõ khớp ngón và ngón cái; giữ một nhịp rồi tan
function bigPunch(x, y, z, yaw, W, dur) {
  const pv = new THREE.Group(), fade = [], fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
  const lam = (col) => { const m = new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, transparent: true }); fade.push(m); return m; };
  const fist = fistModel(W, { fist: lam('#d42828'), cuff: lam('#9e1a1e'), sleeve: lam('#f4c430') }, true); fade.push(fist.userData.ink);
  fist.rotation.set(0, 0.75, -0.2); pv.add(fist);                       // mũi nắm đấm chếch vào giữa: thấy mặt trước + mặt bên
  pv.rotation.y = yaw;
  const cy = y + W * 0.45 + 0.6;
  A.addFx(pv, dur, (u) => {
    const out = Math.min(1, u / 0.18), k = 1 - Math.pow(1 - out, 3), shake = u > 0.18 && u < 0.7 ? (Math.random() - 0.5) * 0.12 : 0;
    const f = 2 + k * 6 + Math.max(0, u - 0.7) * 6, side = 2.2;
    pv.position.set(x + fx * f + rx * side + shake, cy + shake, z + fz * f + rz * side); pv.scale.setScalar(0.5 + k * 0.5);
    const o = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3; for (const m of fade) m.opacity = o;
  });
}
// phần 2: luồng sóng xung kích khổng lồ đi thẳng qua bản đồ – bức tường khí (vòng + màng trong) lao tới, nón áp suất phía sau,
// mặt đất bị xé (bụi hai bên đường), vật cản trên đường vỡ vụn tung lên
function shockWave(x, y, z, yaw, len, w, c, c2, dur) {
  const g = g0(), pv = new THREE.Group(), sx = Math.sin(yaw), sz = Math.cos(yaw), R = w * 1.6;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.1, 8, 40), basic('#ffffff', 0.95));
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.72, R * 0.06, 8, 36), basic(c2, 0.7, { blending: THREE.AdditiveBlending }));
  const film = new THREE.Mesh(new THREE.CircleGeometry(R, 40), basic('#fffbe8', 0.35, { side: THREE.DoubleSide }));
  const wake = new THREE.Mesh(new THREE.ConeGeometry(R * 1.05, R * 4, 32, 1, true), basic('#ffffff', 0.22, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  wake.rotation.x = -Math.PI / 2; wake.position.z = -R * 2;           // nón áp suất kéo dài phía sau bức tường
  pv.add(ring, ring2, film, wake); pv.rotation.y = yaw;
  const cy = y + R * 0.75, cols = ((g.map && g.map.cols) || []).filter((o) => { const dx = o.x - x, dz = o.z - z, a = dx * sx + dz * sz; return a > 0 && a < len && Math.abs(dx * sz - dz * sx) < w + o.r; })
    .map((o) => ({ o, a: (o.x - x) * sx + (o.z - z) * sz })).sort((p, q) => p.a - q.a).slice(0, 30);
  let lastDust = 0, ci = 0;
  A.addFx(pv, dur, (u) => {
    const dist = u * len; pv.position.set(x + sx * (dist + 3), cy, z + sz * (dist + 3));                // tốc độ đều, khớp server
    ring.rotation.z += 0.3; ring2.rotation.z -= 0.4; const k = 1 + Math.sin(u * 60) * 0.05; pv.scale.set(k, k, 1);
    const o = u < 0.85 ? 1 : 1 - (u - 0.85) / 0.15; ring.material.opacity = 0.95 * o; ring2.material.opacity = 0.7 * o; film.material.opacity = 0.35 * o; wake.material.opacity = 0.22 * o;
    if (dist - lastDust > 5) { // mặt đất bị xé: bụi tung hai bên đường, vệt nứt giữa đường
      lastDust = dist; const px = x + sx * dist, pz = z + sz * dist;
      for (const s of [-1, 1]) A.burst(px + sz * s * w, 0.4, pz - sx * s * w, '#d8c8a8', 6, 7, 0.7, 0.24, 6);
      A.groundRing(px, 0, pz, c2, w * 0.8, 0.6);
    }
    while (ci < cols.length && cols[ci].a <= dist) { // vật cản trên đường vỡ vụn tung lên
      const q = cols[ci++].o; A.burst(q.x, 1 + Math.random(), q.z, Math.random() < 0.5 ? '#8a7a66' : '#b8a888', 16, 9, 0.9, 0.3, 8); A.boom(q.x, 1, q.z, 1.4, '#ffffff', 0);
      if (near(q.x, q.z, 40)) A.noise(0.15, 0.25, 600);
    }
  });
}
// cơn lốc khí (Deku): ống xoáy xanh lăn thẳng
function windWave(x, y, z, yaw, len, w, c, c2, dur) {
  const pv = new THREE.Group(), rings = [];
  for (let i = 0; i < 5; i++) { const m = basic(i % 2 ? c2 : c, 0.55, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); const r = new THREE.Mesh(new THREE.TorusGeometry(w * (0.55 + i * 0.12), w * 0.06, 6, 28), m); r.position.z = -i * w * 0.5; pv.add(r); rings.push(r); }
  pv.rotation.y = yaw;
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  A.addFx(pv, dur, (u) => { const d = u * len; pv.position.set(x + sx * d, y + 1.2, z + sz * d); rings.forEach((r, i) => { r.rotation.z += 0.4 + i * 0.05; r.material.opacity = 0.55 * (1 - u); }); A.burst(pv.position.x, 0.3, pv.position.z, '#a89a78', 3, 5, 0.5, 0.18, 6); });
}
// Full Cowl tối đa (Deku Z): tia chớp xanh-trắng phủ kín người, mắt phát sáng (main.js đọc fighter.heroEye mỗi khung hình)
function fullCowl(p, sec, c) {
  p.fighter.heroEye = { c: '#c8fff0', until: g0().t + sec };
  A.addFx(new THREE.Group(), sec, () => {
    if (!p.alive) return;
    const P = posOf(p);
    for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, b = a + 0.6 + Math.random() * 1.2, y0 = P.y + 0.1 + Math.random() * 2, y1 = y0 + (Math.random() - 0.5) * 0.9; A.zigzag3(P.x + Math.sin(a) * 0.45, y0, P.z + Math.cos(a) * 0.45, P.x + Math.sin(b) * 0.5, y1, P.z + Math.cos(b) * 0.5, k ? '#ffffff' : c, 0.25); }
    if (Math.random() < 0.4) A.burst(P.x, P.y + 0.2 + Math.random() * 2, P.z, Math.random() < 0.5 ? c : '#ffffff', 2, 3, 0.3, 0.08, 0);
  });
}
// tia chớp xanh bọc quanh hai chân (Deku Q)
function legBolts(p, sec, c) {
  A.addFx(new THREE.Group(), sec, () => {
    if (!p.alive) return;
    const P = posOf(p), yw = yawOf(p);
    for (const s of [-1, 1]) { const ox = Math.cos(yw) * s * 0.12, oz = -Math.sin(yw) * s * 0.12; A.zigzag3(P.x + ox + (Math.random() - 0.5) * 0.3, P.y + 0.05, P.z + oz + (Math.random() - 0.5) * 0.3, P.x + ox, P.y + 0.75, P.z + oz, Math.random() < 0.6 ? c : '#ffffff', 0.18); }
  });
}
// sóng xung kích búng ngón tay (Deku C): vòng khí nhỏ lao thẳng, nón áp suất, bụi dọc đường
function flickWave(x, y, z, yaw, len, w, c, c2, dur) {
  const pv = new THREE.Group(), rings = [];
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(w * (0.6 + i * 0.25), w * 0.07, 6, 24), basic(i % 2 ? c2 : c, 0.7, { blending: THREE.AdditiveBlending })); r.position.z = -i * w * 0.8; pv.add(r); rings.push(r); }
  const core = new THREE.Mesh(new THREE.ConeGeometry(w * 0.5, w * 2.2, 14, 1, true), basic(c2, 0.45, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); core.rotation.x = -Math.PI / 2; pv.add(core);
  pv.rotation.y = yaw; const sx = Math.sin(yaw), sz = Math.cos(yaw);
  A.addFx(pv, dur, (u) => { const d = 0.8 + u * len; pv.position.set(x + sx * d, y + 1.3, z + sz * d); for (const r of rings) r.material.opacity = 0.7 * (1 - u); core.material.opacity = 0.45 * (1 - u); if (Math.random() < 0.5) A.burst(pv.position.x, 0.3, pv.position.z, '#d8c8a8', 2, 3, 0.4, 0.14, 4); });
  shockRing(x + sx * 0.9, y + 1.3, z + sz * 0.9, yaw, w * 0.5, c2, 0.3);
}
// Hắc Tiên (Deku E): 3 sợi roi đen-lục từ tay phải tới mục tiêu / điểm bám; kéo mục tiêu về hoặc kéo Deku tới
const _hand = new THREE.Vector3();
function whipFx(m, p, K) {
  const g = g0(), sx = Math.sin(m.yaw), sz = Math.cos(m.yaw);
  const tgt = m.tg ? g.players.get(m.tg) || g.mobs.get(m.tg) : null;
  const fixed = m.tx !== undefined ? { x: m.tx, z: m.tz } : { x: m.x + sx * K.range, z: m.z + sz * K.range };
  const end = () => (tgt ? { x: tgt.x, y: (tgt.y || 0) + 1, z: tgt.z } : { x: fixed.x, y: m.y + 1.2, z: fixed.z });
  const grp = new THREE.Group(), core = basic(K.c, 0.95), glow = basic(K.c2, 0.45, { blending: THREE.AdditiveBlending });
  for (let i = 0; i < 3; i++) {
    const pts = [], ph = i * 2.1, amp = 0.12 + i * 0.04;
    for (let k = 0; k <= 10; k++) { const t = k / 10, e = Math.sin(t * Math.PI); pts.push(new THREE.Vector3(Math.sin(t * 9 + ph) * amp * e, Math.cos(t * 7 + ph) * amp * e, t)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.035, 5, false), core), new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.075, 5, false), glow));
  }
  const sec = m.miss ? 0.4 : 0.55;
  A.addFx(grp, sec, (u) => { // vươn ra 0,12 giây · giữ · thu về 0,16 giây cuối
    const t = u * sec, k = t < 0.12 ? t / 0.12 : t > sec - 0.16 ? Math.max(0.001, (sec - t) / 0.16) : 1;
    if (p.fighter && p.fighter.R) p.fighter.R.hand.getWorldPosition(_hand); else { const P = posOf(p); _hand.set(P.x, P.y + 1.2, P.z); }
    const E = end(), len = Math.max(0.3, Math.hypot(E.x - _hand.x, E.y - _hand.y, E.z - _hand.z));
    grp.position.copy(_hand); grp.lookAt(E.x, E.y, E.z); grp.scale.set(1, 1, len * k);
  });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.noise(0.12, 0.15, 500); }
  if (tgt) A.later(0.12, () => { A.groundRing(tgt.x, tgt.y || 0, tgt.z, K.c2, 1.3, K.root / 1000); A.burst(tgt.x, (tgt.y || 0) + 1, tgt.z, K.c2, 14, 4, 0.5, 0.12, 0); A.burst(tgt.x, (tgt.y || 0) + 1, tgt.z, '#0e1a10', 10, 3, 0.5, 0.12, 0); });
  if (m.wall) A.later(0.12, () => A.burst(fixed.x, m.y + 1.2, fixed.z, '#a89a78', 10, 4, 0.5, 0.14, 2));
  if (p !== g.me) return;
  const L = g.L;
  if (m.miss) L.rCd = Math.min(L.rCd, K.missCd);
  if (m.zip) A.later(0.1, () => { if (!p.alive) return; const T = 0.26, dx = m.zx - L.x, dz = m.zz - L.z; L.dashT = T; L.dvx = dx / T; L.dvz = dz / T; L.yaw = p.yaw = Math.atan2(dx, dz); A.sendState(true); });
}

/* ------------------------------------------------------------ Q / E: thêm hiệu ứng (sau phần chung của main.js) */
export function heroSpecialFx(m, p, K) {
  const o = m.o, x = m.x, y = m.y, z = m.z, yaw = m.yaw;
  if (o === 'quanvu') {
    if (!m.r) { // Thanh Long hoành tảo: rồng xanh cuộn quanh lưỡi đao
      const d = K.delay / 1000;
      for (let i = 0; i < 3; i++) A.later(d * 0.5 + i * 0.06, () => { A.crescent(x, y, z, yaw + i * 2.1, i === 1 ? '#eafff4' : K.c, K.rad, 330, (i - 1) * 0.25, 0.4, 0.9 + i * 0.2); });
      A.later(d, () => { A.groundRing(x, y, z, K.c, K.rad, 0.5); A.burst(x, y + 1, z, K.c, 26, 7, 0.6, 0.16, 0); A.burst(x, y + 0.4, z, '#ffffff', 12, 5, 0.4, 0.1, 2); });
    } else if (!p.horse) rideHorse(p, 0.75); // Xích Thố xung phong (đang cưỡi sẵn thì dùng luôn con ngựa đó)
  } else if (o === 'musashi') {
    if (!m.r) for (let i = 0; i < (K.hits || 1); i++) A.later(K.delay / 1000 + i * K.every / 1000, () => { for (const t of [0.7, -0.7]) A.crescent(x, y, z, yaw, i ? K.c : '#ffffff', K.len * 0.85, K.arc, t, 0.3, 1.1); });
    else A.later((K.charge || 0) / 1000 + 0.05, () => { for (const t of [0.5, -0.5]) A.crescent(x, y, z, yaw, K.c, 3.2, 160, t, 0.35, 1.0); });
  } else if (o === 'ichigo') {
    if (!m.r) A.crescent(x, y, z, yaw, m.hl ? '#120810' : '#eaf8ff', 3, 170, 0.35, 0.3, 1.2); // mặt nạ Hollow: nhát chém đen
    else { for (let i = 0; i < 4; i++) A.later(i * 0.12, () => { A.burst(x, y + 1, z, i % 2 ? '#ff2a3a' : '#120810', 24, 6, 0.8, 0.2, -3); }); A.groundRing(x, y, z, '#ff2a3a', 4, 0.7); if (near(x, z)) A.sayLine(x, y + 2.9, z, 'Bankai!', K.c); }
  } else if (o === 'saitama') {
    if (m.r) { serious(p, K.dur); sideHops(p, K.dur); if (near(x, z)) A.noise(0.2, 0.2, 2200); }
  } else if (o === 'deku') {
    if (m.r) whipFx(m, p, K);
    else { // St. Louis Smash: chân bọc tia chớp khi lướt, tới nơi đá vòng cung
      legBolts(p, K.at / 1000 + 0.3, K.c);
      A.later(K.at / 1000, () => {
        const P = posOf(p), yw = yawOf(p), lx = Math.cos(yw), lz = -Math.sin(yw);
        p.fighter.playAnim('spinkick', 0.4);
        A.crescent(P.x, P.y, P.z, yw, K.c, K.rad, K.arc, 0, 0.3, 0.7); A.crescent(P.x, P.y, P.z, yw, '#ffffff', K.rad * 0.8, K.arc * 0.8, 0, 0.25, 0.75);
        A.burst(P.x + lx * 2, P.y + 0.8, P.z + lz * 2, K.c, 18, 7, 0.4, 0.14, 0);
        if (near(P.x, P.z)) { A.sfx.swing(); A.noise(0.1, 0.25, 1800); }
      });
    }
  } else if (o === 'jotaro') {
    if (!m.r) { const sec = (K.delay + K.hits * K.every) / 1000 + 0.2; standFx(p, sec, 'ora'); if (near(x, z)) for (let i = 0; i < 4; i++) A.later(i * sec / 4, () => A.dmgText(x + (Math.random() - 0.5), y + 2.6 + i * 0.2, z, 'ORA!', 'spn')); }
    else standFx(p, 0.7, 'finger');
  }
}

/* ------------------------------------------------------------ C */
export function heroTryC(K) {
  const g = g0(), L = g.L, me = g.me;
  if (K.kind !== 'dodge') return false;
  if (L.stunT > 0 || L.freezeT > 0 || L.rootT > 0 || L.chargeT > 0 || L.rush) return true;
  const yaw = A.camYaw(), len = S.lineLen(g.map, L.x, L.z, yaw, K.dist), T = K.time / 1000;
  L.cCd = g.demo ? 1.2 : K.cd; L.yaw = me.yaw = yaw; L.godT = K.god / 1000; L.blocking = false; me.flags &= ~C.F_BLOCK;
  L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T;
  A.sendState(true); A.send({ t: 'spc', y: +yaw.toFixed(3) }); A.updateHud();
  return true;
}
// true: đã xử lý xong hiệu ứng chiêu C
export function heroCFx(m, p, K) {
  if (m.k === 'hhorse') {
    setMount(p, !!m.on);
    A.groundRing(m.x, m.y, m.z, K.c, 2.4, 0.5); A.burst(m.x, m.y + 0.6, m.z, m.on ? K.c : '#b8a080', 16, 4, 0.5, 0.14, m.on ? -1 : 4);
    if (near(m.x, m.z)) { if (m.on) { A.spName(m.x, m.y + 3.2, m.z, K); A.tone(220, 0.25, 'square', 0.06, -80); } else A.noise(0.15, 0.12, 700); }
    return true;
  }
  if (m.k === 'hflick') { // Deku búng ngón tay
    p.fighter.playAnim('shoot', 0.35);
    if (near(m.x, m.z)) A.spName(m.x, m.y + 2.9, m.z, K);
    A.later(m.d, () => { const P = posOf(p); flickWave(P.x, P.y, P.z, m.yaw, m.len, m.w, K.c, K.c2, 0.35); if (near(P.x, P.z)) { A.noise(0.12, 0.3, 2600); A.sfx.swing(); } });
    return true;
  }
  if (m.k === 'hdodge') {
    A.afterimage(p, m.x, m.y, m.z, m.yaw, '#ffffff'); A.burst(m.x, m.y + 0.9, m.z, '#ffffff', 14, 4, 0.4, 0.12, 0); serious(p, 1.5);
    if (near(m.x, m.z)) A.noise(0.15, 0.12, 2500);
    return true;
  }
  if (K.kind === 'lsshield' && p.profile.outfit === 'jotaro') standFx(p, K.dur, 'guard'); // vẫn chạy hiệu ứng giáp chung
  return false;
}

/* ------------------------------------------------------------ Z */
export function heroTryZ(K) {
  const g = g0(), L = g.L, me = g.me;
  if (K.kind === 'fiveslash') {
    const any = [...g.players.values(), ...g.mobs.values()].some((o) => A.isFoe(o) && o.k !== 'tower' && Math.hypot(o.x - L.x, o.z - L.z) < K.rad);
    if (!any) { A.toast('⚔️ Không có kẻ địch trong ' + K.rad + ' m'); return true; }
  }
  if (K.kind === 'zbeam') { if (L.chargeT > 0) return true; L.chargeT = K.charge / 1000 + 0.05; L.aimT = 1; L.blocking = false; me.flags &= ~C.F_BLOCK; }
  return false;
}
export function heroZFx(m, p, K) {
  const g = g0(), x = m.x, y = m.y, z = m.z;
  if (m.k === 'fiveslash') {
    const me = p === g.me, ev = m.every; let px = x, pz = z;
    A.spName(x, y + 2.9, z, K); if (near(x, z)) A.sayLine(x, y + 3.6, z, K.say, K.c);
    A.groundRing(x, y, z, K.c, K.rad, ev * m.ids.length + 0.3); A.afterimage(p, x, y, z, m.yaw || p.yaw, K.c);
    m.ids.forEach((id, i) => A.later(0.09 + i * ev, () => {
      const o = g.players.get(id) || g.mobs.get(id); if (!o) return;
      const a = i * 2.4 + 0.6, nx = o.x + Math.sin(a) * 1.4, nz = o.z + Math.cos(a) * 1.4;
      A.zigzag3(px, y + 1.1, pz, nx, y + 1.1, nz, i % 2 ? '#ffffff' : K.c, 1.0); px = nx; pz = nz;
      A.crescent(o.x, o.y, o.z, a + Math.PI, i % 2 ? '#eafff4' : K.c, 2.6, 260, (i % 2 ? 0.7 : -0.7), 0.35, 1.1); A.burst(o.x, o.y + 1.1, o.z, K.c, 16, 7, 0.4, 0.14, 0);
      p.fighter.playAnim(i % 2 ? 'dashslash' : 'slash', 0.2);
      if (me) { const L = g.L; L.dashT = 0; L.x = nx; L.z = nz; L.yaw = Math.atan2(o.x - nx, o.z - nz); p.x = nx; p.z = nz; A.sendState(true); }
      if (near(o.x, o.z)) { A.sfx.swing(); A.noise(0.08, 0.2, 3000); }
    }));
    A.later(0.12 + m.ids.length * ev, () => { A.burst(x, y + 1, z, K.c, 20, 6, 0.5, 0.14, 0); if (me) { const L = g.L; L.x = x; L.z = z; p.x = x; p.z = z; A.sendState(true); } });
    return true;
  }
  if (m.k === 'slashstorm') {
    A.spName(x, y + 2.9, z, K); if (near(x, z)) A.sayLine(x, y + 3.6, z, K.say, K.c);
    for (let i = 0; i < m.n; i++) A.later(0.12 + i * m.every, () => {
      const P = posOf(p), last = i === m.n - 1;
      p.fighter.playAnim(i % 2 ? 'dashslash' : 'slash', 0.2);
      for (let k = 0; k < (last ? 4 : 2); k++) A.crescent(P.x, P.y, P.z, i * 1.3 + k * Math.PI / (last ? 2 : 1), k % 2 ? '#ffffff' : K.c, m.r, last ? 300 : 220, (k % 2 ? 0.6 : -0.6) + i * 0.2, 0.35, 0.8 + k * 0.25);
      A.groundRing(P.x, P.y, P.z, last ? '#ffffff' : K.c, m.r, 0.35);
      if (last) { A.burst(P.x, P.y + 1, P.z, '#ffffff', 30, 8, 0.5, 0.14, 0); if (p === g.me) g.shake = Math.max(g.shake, 0.4); }
      if (near(P.x, P.z)) A.sfx.swing();
    });
    return true;
  }
  if (m.k === 'zbeam') {
    const d = m.d, o = p.profile.outfit, c = K.c, c2 = K.c2 || K.c;
    A.lineWarn(x, z, m.yaw, m.len, m.w * 2, c2, d + 0.1);
    A.spName(x, y + 2.9, z, K);
    p.fighter.playAnim('superpunch', d + 0.4);
    A.addFx(new THREE.Group(), d, () => { if (Math.random() < 0.6) { const P = posOf(p), a = Math.random() * 6.28; A.burst(P.x + Math.sin(a) * 1.8, P.y + 0.3 + Math.random() * 2, P.z + Math.cos(a) * 1.8, Math.random() < 0.5 ? c : c2, 2, 1.5, 0.5, 0.14, -2); } });
    if (o === 'deku') fullCowl(p, d + 0.8, c);
    serious(p, d + 2);
    if (near(x, z, 60)) { A.later(Math.max(0, d - 0.5), () => A.sayLine(posOf(p).x, y + 3.2, posOf(p).z, K.say, c2)); A.tone(80, d, 'sine', 0.12, 120); }
    A.later(d, () => {
      const P = posOf(p), dur = 0.45;
      if (o === 'saitama') { bigPunch(P.x, P.y, P.z, m.yaw, m.w * 1.1, 0.9); A.later(0.12, () => shockWave(P.x, P.y, P.z, m.yaw, m.len, m.w, c, c2, m.tr || 2)); }
      else windWave(P.x, P.y, P.z, m.yaw, m.len, m.w, c, c2, dur);
      A.boom(P.x + Math.sin(m.yaw) * 2, P.y + 1, P.z + Math.cos(m.yaw) * 2, 2.2, c2, 0);
      if (near(P.x, P.z, 70)) { A.sfx.smash(); A.noise(0.6, 0.35, 900); g.shake = Math.max(g.shake, o === 'saitama' ? 1.0 : 0.6); }
    });
    return true;
  }
  if (m.k === 'hollowmask') { // Ichigo: mặt nạ Hollow + khí đen trong m.d giây
    hollowFx(p, m.d); p.fighter.playAnim('scream', 0.8);
    if (p === g.me) g.L.hollowUntil = performance.now() + m.d * 1000;
    A.groundRing(x, y, z, '#0a0608', 4, 0.8); A.groundRing(x, y, z, K.c2, 3, 0.6);
    for (let i = 0; i < 4; i++) A.later(i * 0.1, () => A.burst(x, y + 1, z, i % 2 ? K.c2 : '#0a0608', 26, 6, 0.8, 0.2, -3));
    A.spName(x, y + 2.9, z, K); if (near(x, z)) { A.sayLine(x, y + 3.6, z, K.say, K.c2); A.sfx.roar && A.sfx.roar(); }
    if (p === g.me) banner('👹 Hollow hoá: Getsuga đen, hồi chiêu Q giảm 50% trong ' + m.d + ' giây', K.c2, 3);
    return true;
  }
  if (m.k === 'timestop') {
    standFx(p, 1.2, 'pose'); A.spName(x, y + 2.9, z, K);
    if (near(x, z, 80)) A.sayLine(x, y + 3.6, z, K.say, K.c);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), basic('#ffffff', 0.5, { side: THREE.BackSide, blending: THREE.AdditiveBlending }));
    A.addFx(sph, 0.7, (u) => { sph.position.set(x, y + 1, z); sph.scale.setScalar(0.5 + u * m.r); sph.material.opacity = 0.5 * (1 - u); });
    const me = g.me, L = g.L, inside = Math.hypot(L.x - x, L.z - z) < m.r + 30, cv = A.canvas();
    if (inside && cv) { // cả màn hình đảo màu một chớp rồi chuyển xám trong lúc thời gian ngừng
      cv.style.filter = 'invert(1) hue-rotate(180deg)';
      rt(0.15, () => { cv.style.filter = 'grayscale(1) contrast(1.15) brightness(0.92)'; });
      rt(m.d, () => { cv.style.filter = 'invert(1)'; });
      rt(m.d + 0.08, () => { cv.style.filter = ''; });
      for (let i = 0; i < Math.floor(m.d); i++) A.later(0.4 + i, () => A.tone(1200, 0.06, 'square', 0.05, 0)); // tiếng đồng hồ tích tắc
    }
    for (const id of m.ids) {
      const o = g.players.get(id) || g.mobs.get(id); if (!o) continue;
      const sec = o.k === 'boss' ? m.d * 0.5 : m.d;
      if (o === me) { L.freezeT = Math.max(L.freezeT || 0, sec); L.vx = L.vz = 0; L.blocking = false; L.dashT = 0; L.rush = null; banner('⏸️ THỜI GIAN NGỪNG LẠI', K.c, sec); }
      else if (o.mob) o.fighter.stun(sec); else o.freezeT = Math.max(o.freezeT || 0, sec);
    }
    return true;
  }
  return false;
}

/* ------------------------------------------------------------ Sự kiện map */
export function heroMapEv(m) {
  const g = g0(); if (!g) return;
  if (m.k === 'blackout') { // mất điện: tối om, chỉ còn quầng sáng quanh mình
    const el = $('hxdark'), d = m.d, set = (v) => { el.style.opacity = v; };
    banner('⚡ MẤT ĐIỆN!', '#3ae8ff', 2.2); A.noise(0.4, 0.2, 400); A.tone(140, 0.4, 'sawtooth', 0.08, -90);
    [[0, 1], [0.08, 0.2], [0.16, 1], [0.28, 0.35], [0.4, 1], [d - 0.5, 0.4], [d - 0.38, 1], [d - 0.25, 0], [d - 0.15, 0.7], [d, 0]].forEach(([t, v]) => rt(t, () => set(String(v))));
    return;
  }
  if (m.k === 'breach') { // thủng vách trạm: báo động, rồi gió hút về lỗ thủng
    const { x, z, warn, d } = m;
    banner('🚨 THỦNG VÁCH TRẠM – BÁM CHẶT!', '#ff3a3a', warn + d);
    A.warnDisk(x, z, 4, warn, '#ff3a3a');
    for (let i = 0; i < 4; i++) A.later(i * 0.6, () => A.tone(620, 0.3, 'square', 0.07, 240));
    A.later(warn, () => {
      A.boom(x, 1.5, z, 3, '#ffb060', 0); A.burst(x, 1.5, z, '#ffffff', 30, 8, 0.6, 0.16, 0);
      if (Math.hypot(g.L.x - x, g.L.z - z) < 35) g.shake = Math.max(g.shake, 0.5);
      const grp = new THREE.Group(), bits = [];
      for (let i = 0; i < 60; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.3), basic(i % 3 ? '#dfe8ff' : '#9aa4b8', 0.8)); grp.add(b); bits.push({ b, a: Math.random() * 6.28, r: 4 + Math.random() * 26, h: 0.3 + Math.random() * 3, s: 0.4 + Math.random() * 0.8 }); }
      A.addFx(grp, d, (u) => { for (const q of bits) { q.r -= q.s * 0.6; if (q.r < 0.8) { q.r = 26; q.a = Math.random() * 6.28; } q.b.position.set(x + Math.sin(q.a) * q.r, q.h, z + Math.cos(q.a) * q.r); q.b.lookAt(x, q.h, z); } if (Math.random() < 0.4) A.burst(x, 1.2 + Math.random() * 2, z, '#ffcf8a', 3, 4, 0.3, 0.1, 0); });
      A.noise(d, 0.16, 600);
    });
  }
}
