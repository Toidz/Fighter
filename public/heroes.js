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
function resetScreen() { for (const h of rtList) clearTimeout(h); rtList.length = 0; const c = A.canvas(); if (c) c.style.filter = ''; $('hxdark').style.opacity = '0'; $('hxbanner').style.opacity = '0'; }
// hẹn giờ theo thời gian thực (hiệu ứng toàn màn hình phải khớp với server dù máy chậm); thoát trận thì huỷ hết
const rtList = [];
const rt = (sec, fn) => { const h = setTimeout(() => { rtList.splice(rtList.indexOf(h), 1); if (g0()) fn(); }, sec * 1000); rtList.push(h); };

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
// vệt chém trăng khuyết bay thẳng (Getsuga): bản to, lõi màu c, viền màu c2
function crescentWave(x, y, z, yaw, len, w, c, c2, dur) {
  const grp = new THREE.Group(), core = basic(c, 0.92, { side: THREE.DoubleSide }), rim = basic(c2, 0.85, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const arc = (r0, r1, m) => { const o = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40, 1, Math.PI * 0.1, Math.PI * 0.8), m); o.rotation.x = 0; grp.add(o); return o; };
  arc(w * 0.55, w * 1.0, core); arc(w * 1.0, w * 1.18, rim); arc(w * 0.42, w * 0.55, rim);
  const pv = new THREE.Group(); pv.add(grp); grp.rotation.set(Math.PI / 2, 0, Math.PI / 2); pv.rotation.y = yaw;
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  A.addFx(pv, dur, (u) => { const d = u * len; pv.position.set(x + sx * d, y + 1.1, z + sz * d); core.opacity = 0.92 * (1 - u * 0.6); rim.opacity = 0.85 * (1 - u * 0.5); if (Math.random() < 0.7) A.burst(pv.position.x, y + 0.6 + Math.random() * 1.6, pv.position.z, Math.random() < 0.5 ? c2 : c, 3, 4, 0.5, 0.16, 0); });
}
// cú đấm khổng lồ (Saitama): nắm đấm trắng bay thẳng + vòng áp lực
function fistWave(x, y, z, yaw, len, w, c, c2, dur) {
  const pv = new THREE.Group(), fist = new THREE.Group(), m1 = basic(c, 0.85), m2 = basic(c2, 0.5, { blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const s = new THREE.Mesh(new THREE.SphereGeometry(w * 0.55, 18, 12), m1); s.scale.set(1, 0.8, 1.1); fist.add(s);
  for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(w * 0.16, 10, 8), m1); k.position.set((i - 1.5) * w * 0.26, w * 0.22, w * 0.5); fist.add(k); }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(w * 1.1, w * 2.6, 24, 1, true), m2); cone.rotation.x = -Math.PI / 2; cone.position.z = -w * 1.2; fist.add(cone);
  pv.add(fist); pv.rotation.y = yaw;
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  A.addFx(pv, dur, (u) => { const d = u * len; pv.position.set(x + sx * d, y + 1.2, z + sz * d); m1.opacity = 0.85 * (1 - u * 0.7); m2.opacity = 0.5 * (1 - u); if (u * 10 % 1 < 0.5) A.groundRing(pv.position.x, 0, pv.position.z, c2, w, 0.4); });
}
// cơn lốc khí (Deku): ống xoáy xanh lăn thẳng
function windWave(x, y, z, yaw, len, w, c, c2, dur) {
  const pv = new THREE.Group(), rings = [];
  for (let i = 0; i < 5; i++) { const m = basic(i % 2 ? c2 : c, 0.55, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); const r = new THREE.Mesh(new THREE.TorusGeometry(w * (0.55 + i * 0.12), w * 0.06, 6, 28), m); r.position.z = -i * w * 0.5; pv.add(r); rings.push(r); }
  pv.rotation.y = yaw;
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  A.addFx(pv, dur, (u) => { const d = u * len; pv.position.set(x + sx * d, y + 1.2, z + sz * d); rings.forEach((r, i) => { r.rotation.z += 0.4 + i * 0.05; r.material.opacity = 0.55 * (1 - u); }); A.burst(pv.position.x, 0.3, pv.position.z, '#a89a78', 3, 5, 0.5, 0.18, 6); });
}
// tia sét xanh lá chạy quanh người (One For All)
function ofaSparks(p, sec, c) {
  A.addFx(new THREE.Group(), sec, () => { if (Math.random() > 0.35 || !p.alive) return; const P = posOf(p), a = Math.random() * 6.28, b = a + 0.8 + Math.random(); A.zigzag3(P.x + Math.sin(a) * 0.5, P.y + 0.3 + Math.random() * 1.6, P.z + Math.cos(a) * 0.5, P.x + Math.sin(b) * 0.55, P.y + 0.3 + Math.random() * 1.6, P.z + Math.cos(b) * 0.55, Math.random() < 0.5 ? c : '#eaffd8', 0.35); });
}

/* ------------------------------------------------------------ Q / E: thêm hiệu ứng (sau phần chung của main.js) */
export function heroSpecialFx(m, p, K) {
  const o = m.o, x = m.x, y = m.y, z = m.z, yaw = m.yaw;
  if (o === 'quanvu') {
    if (!m.r) { // Thanh Long hoành tảo: rồng xanh cuộn quanh lưỡi đao
      const d = K.delay / 1000;
      for (let i = 0; i < 3; i++) A.later(d * 0.5 + i * 0.06, () => { A.crescent(x, y, z, yaw + i * 2.1, i === 1 ? '#eafff4' : K.c, K.rad, 330, (i - 1) * 0.25, 0.4, 0.9 + i * 0.2); });
      A.later(d, () => { A.groundRing(x, y, z, K.c, K.rad, 0.5); A.burst(x, y + 1, z, K.c, 26, 7, 0.6, 0.16, 0); A.burst(x, y + 0.4, z, '#ffffff', 12, 5, 0.4, 0.1, 2); });
    } else rideHorse(p, 0.75); // Xích Thố xung phong
  } else if (o === 'musashi') {
    if (!m.r) for (let i = 0; i < (K.hits || 1); i++) A.later(K.delay / 1000 + i * K.every / 1000, () => { for (const t of [0.7, -0.7]) A.crescent(x, y, z, yaw, i ? K.c : '#ffffff', K.len * 0.85, K.arc, t, 0.3, 1.1); });
    else A.later((K.charge || 0) / 1000 + 0.05, () => { for (const t of [0.5, -0.5]) A.crescent(x, y, z, yaw, K.c, 3.2, 160, t, 0.35, 1.0); });
  } else if (o === 'ichigo') {
    if (!m.r) A.crescent(x, y, z, yaw, '#eaf8ff', 3, 170, 0.35, 0.3, 1.2);
    else { for (let i = 0; i < 4; i++) A.later(i * 0.12, () => { A.burst(x, y + 1, z, i % 2 ? '#ff2a3a' : '#120810', 24, 6, 0.8, 0.2, -3); }); A.groundRing(x, y, z, '#ff2a3a', 4, 0.7); if (near(x, z)) A.sayLine(x, y + 2.9, z, 'Bankai!', K.c); }
  } else if (o === 'saitama') {
    if (m.r) for (let i = 0; i < K.hits; i++) A.later(K.delay / 1000 + i * K.every / 1000, () => { const a = yaw + (Math.random() - 0.5) * 0.9, d = 1.4 + Math.random() * (K.len - 1.6); A.burst(x + Math.sin(a) * d, y + 1 + Math.random() * 0.8, z + Math.cos(a) * d, i % 2 ? '#ffffff' : K.c, 6, 5, 0.25, 0.16, 0); });
  } else if (o === 'deku') {
    ofaSparks(p, m.r ? 0.9 : 1.1, K.c);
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
  if (m.k === 'hhaste') {
    if (p.profile.outfit === 'quanvu') rideHorse(p, m.d);
    else ofaSparks(p, m.d, K.c);
    A.groundRing(m.x, m.y, m.z, K.c, 2.4, 0.5); A.burst(m.x, m.y + 1, m.z, K.c, 20, 5, 0.6, 0.14, -1);
    if (near(m.x, m.z)) A.spName(m.x, m.y + 2.9, m.z, K);
    return true;
  }
  if (m.k === 'hdodge') {
    A.afterimage(p, m.x, m.y, m.z, m.yaw, '#ffffff'); A.burst(m.x, m.y + 0.9, m.z, '#ffffff', 14, 4, 0.4, 0.12, 0);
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
    p.fighter.playAnim(o === 'ichigo' ? 'slash' : 'superpunch', d + 0.4);
    A.addFx(new THREE.Group(), d, () => { if (Math.random() < 0.6) { const P = posOf(p), a = Math.random() * 6.28; A.burst(P.x + Math.sin(a) * 1.8, P.y + 0.3 + Math.random() * 2, P.z + Math.cos(a) * 1.8, Math.random() < 0.5 ? c : c2, 2, 1.5, 0.5, 0.14, -2); } });
    if (o === 'deku') ofaSparks(p, d + 0.3, c);
    if (near(x, z, 60)) { A.later(Math.max(0, d - 0.5), () => A.sayLine(posOf(p).x, y + 3.2, posOf(p).z, K.say, c2)); A.tone(80, d, 'sine', 0.12, 120); }
    A.later(d, () => {
      const P = posOf(p), dur = 0.45;
      if (o === 'ichigo') crescentWave(P.x, P.y, P.z, m.yaw, m.len, m.w * 1.6, c, c2, dur);
      else if (o === 'saitama') fistWave(P.x, P.y, P.z, m.yaw, m.len, m.w, c, c2, dur);
      else windWave(P.x, P.y, P.z, m.yaw, m.len, m.w, c, c2, dur);
      A.boom(P.x + Math.sin(m.yaw) * 2, P.y + 1, P.z + Math.cos(m.yaw) * 2, 2.2, c2, 0);
      if (near(P.x, P.z, 70)) { A.sfx.smash(); A.noise(0.6, 0.35, 900); g.shake = Math.max(g.shake, o === 'saitama' ? 1.0 : 0.6); }
    });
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
