// Client cho nhóm nhân vật mới (Quan Vũ, Ichigo, Saitama, Deku, Jotaro) và sự kiện map Phố Neon / Trạm Không Gian.
// main.js gọi: initHeroes(api) · heroStart(game) / heroExit() · heroSpecialFx (Q/E) · heroTryC / heroCFx (C) · heroTryZ / heroZFx (Z) · heroMapEv (tin 'mapev').
import * as THREE from 'three';
import { Fighter, buildWeapon } from './character.js';

const S = window.SHARED, C = S.C, SPS = S.SPECIALS;
export const HERO_IDS = new Set(['quanvu', 'ichigo', 'saitama', 'deku', 'jotaro', 'viego', 'captain', 'hulk', 'spiderman']);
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
function resetScreen() { for (const h of rtList) clearTimeout(h); rtList.length = 0; mounts.clear(); souls.clear(); marks.clear(); const c = A.canvas(); if (c) c.style.filter = ''; $('hxdark').style.opacity = '0'; $('hxbanner').style.opacity = '0'; }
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
/* ------------------------------------------------------------ Stand Star Platinum */
// Mô hình người đầy đủ (bộ khung Fighter + trang phục 'starplat' trong costumes.js), dựng một lần cho mỗi Jotaro rồi dùng lại.
// Một bộ điều khiển chạy theo chế độ: 'ora' lao lên trước đấm liên hoàn (Q) · 'push' đẩy sau lưng phóng Jotaro đi (E) ·
// 'guard' khoanh tay chắn trước mặt (C) · 'pose' hiện bên cạnh khi ngừng thời gian (Z). Gọi chế độ mới khi đang hiện thì chuyển luôn.
const STAND_PROFILE = { name: 'Star Platinum', gender: 'm', outfit: 'office', bossLook: 'starplat', hair: 'long', hairColor: '#2e2458', skin: '#9a82e0', eye: '#8ae8ff', accent: '#b48aff', acc: 'none', weapons: ['fist', 'fist'] };
const stands = new Map(); // người chơi → { f: Fighter, mats, aura, … }
function getStand(p) {
  let s = stands.get(p); if (s) return s;
  const f = new Fighter(STAND_PROFILE); f.noShield = true; f.hover = true;
  const mats = [], swap = new Map();
  f.group.traverse((o) => { // vật liệu riêng để mờ dần khi hiện / biến mất (không đụng vật liệu dùng chung của nhân vật khác)
    if (!o.isMesh) return; o.castShadow = false;
    let m = swap.get(o.material); if (!m) { m = o.material.clone(); m.transparent = true; mats.push([m, o.material.opacity]); swap.set(o.material, m); }
    o.material = m;
  });
  const aura = new THREE.Group(), prof = [[0.3, 0], [0.7, 0.3], [0.86, 0.9], [0.8, 1.6], [0.6, 2.2], [0.3, 2.75], [0.05, 3.15]].map(([x, y]) => new THREE.Vector2(x, y)), ag = new THREE.LatheGeometry(prof, 20);
  for (const [k, o] of [[0.82, 0.1], [0.66, 0.08]]) { const m = new THREE.Mesh(ag, basic('#8a5aff', o, { side: THREE.DoubleSide })); m.scale.set(k, 0.95 - (0.82 - k) * 0.5, k); m.userData.o = o; aura.add(m); } // hào quang tím nhạt, không che Stand
  f.group.add(aura);
  s = { f, mats, aura, live: false };
  stands.set(p, s); return s;
}
function standFx(p, sec, mode, o = {}) {
  const g = g0(), s = getStand(p);
  Object.assign(s, { mode, sec, t: 0, o, n: 0, next: 0.05, fin: false });
  if (mode === 'push') s.f.playAnim('dashpunch', 0.32);
  if (mode === 'pose') s.f.playAnim('kame', 1.2);
  if (s.live && s.g === g) return s;
  s.g = g; s.live = true; s.fade = 0; s.last = performance.now();
  g.scene.add(s.f.group);
  let ent = null;
  A.addFx(new THREE.Group(), 1e6, () => {
    if (s.ent !== ent) return;
    if (standTick(p, s)) return;
    s.live = false; s.ent = null; ent.t = ent.life; if (s.f.group.parent) s.f.group.parent.remove(s.f.group);
  });
  ent = s.ent = g.fxs[g.fxs.length - 1];
  return s;
}
// một khung hình của Stand; false = đã biến mất hẳn
function standTick(p, s) {
  const g = g0(); if (g !== s.g || !p.fighter) return false;
  const tn = performance.now(), raw = (tn - s.last) / 1000, dt = Math.min(0.05, raw); s.last = tn; s.t += Math.min(0.5, raw); // dòng thời gian theo giờ thực (khớp server dù máy chậm)
  const out = s.t >= s.sec || !p.alive;
  s.fade = out ? s.fade - Math.min(0.25, raw) / 0.22 : Math.min(1, s.fade + Math.min(0.25, raw) / 0.1);
  if (out && s.fade <= 0) return false;
  const f = s.f, P = posOf(p), yaw = yawOf(p), fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx, m = s.mode;
  let fwd = 0, side = 0, up = 0.15;
  // đứng chếch sang phải để camera sau lưng Jotaro luôn nhìn rõ Stand
  if (m === 'ora') { const k = Math.min(1, s.t / 0.16); fwd = 0.2 + (s.o.lunge || 1.6) * (1 - (1 - k) * (1 - k)); side = 0.55; up = 0.25; } // lao vút lên trước
  else if (m === 'push') { fwd = -0.9 + Math.min(1, s.t / 0.1) * 0.45; side = 0.6; }
  else if (m === 'guard') { fwd = 0.9; side = 0.4; up = 0.1; }
  else { fwd = 0.1; side = 0.85; up = 0.4; }
  up += Math.sin(tn / 1000 * 2.4) * 0.05; // lơ lửng bồng bềnh
  f.group.position.set(P.x + fx * fwd + rx * side, P.y + up, P.z + fz * fwd + rz * side); f.group.rotation.y = yaw + (m === 'ora' || m === 'guard' ? 0.3 : 0); // quay vào tâm ngắm (đứng lệch phải nên chéo vào giữa)
  f.group.visible = p.fighter.group.visible;
  if (m === 'ora' && !out) oraTick(p, s, fx, fz, rx, rz);
  f.update(dt, { speed: 0, blocking: m === 'guard' && !out });
  f.ring.visible = false; f.stars.visible = false;
  for (const [mat, o0] of s.mats) mat.opacity = o0 * s.fade;
  s.aura.children.forEach((a, i) => { a.material.opacity = a.userData.o * s.fade * (0.75 + Math.sin(tn / 90 + i * 2) * 0.25); a.rotation.y += dt * (i ? -2 : 2); });
  if (f.group.visible && Math.random() < 0.35) { const a = Math.random() * 6.28, q = f.group.position; A.burst(q.x + Math.sin(a) * 0.6, q.y + 0.4 + Math.random() * 1.8, q.z + Math.cos(a) * 0.6, Math.random() < 0.3 ? '#ffd24a' : '#c8a8ff', 1, 1, 0.45, 0.06, -3); }
  return true;
}
// ORA Rush: tay Stand thay nhau đấm, mỗi cú phóng ra một nắm đấm dư ảnh, loé sáng ở kẻ địch trong hình nón; gần hết thì cú đấm cuối thật mạnh
function oraTick(p, s, fx, fz, rx, rz) {
  const g = g0(), f = s.f, D = s.o.dur || 1.7, every = s.o.every || 0.085, Q = f.group.position;
  if (s.t < D - 0.18) {
    for (let k = 0; k < 3 && s.t >= s.next; k++) {
      s.next += every * 0.85; s.n++;
      f.playAnim(s.n % 2 ? 'punchR' : 'punchL', every * 1.7);
      for (let j = 0; j < 3; j++) { const sd = (Math.random() - 0.7) * 1.5, d0 = 0.4 + Math.random() * 0.5; fistGhost(Q.x + fx * d0 + rx * sd, Q.y + 1.2 + Math.random() * 0.9, Q.z + fz * d0 + rz * sd, Math.atan2(fx, fz) - sd * 0.12, 1.3 + Math.random() * 0.45, 0.2); } // nắm đấm dư ảnh toả về tâm ngắm
      const P = posOf(p), len = (s.o.len || 4.8) + 0.5, cosA = Math.cos(((s.o.arc || 80) / 2) * Math.PI / 180);
      let hit = 0;
      for (const o of [...g.players.values(), ...g.mobs.values()]) {
        if (hit >= 2 || o === p || !o.alive || (p === g.me ? !A.isFoe(o) : o !== g.me && !o.mob)) continue;
        const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz) || 1;
        if (d > len || (d > 1.5 && (dx * fx + dz * fz) / d < cosA)) continue;
        hit++; const y = (o.y || 0) + 1 + Math.random() * 0.7, jx = (Math.random() - 0.5) * 0.5;
        A.burst(o.x + jx, y, o.z, '#ffffff', 4, 5, 0.18, 0.09, 0); A.burst(o.x, y, o.z, s.n % 2 ? '#c8a0ff' : '#ffd24a', 3, 4, 0.22, 0.08, 0);
        if (s.n % 2) impactStar(o.x - fx * 0.3 + jx, y, o.z - fz * 0.3, Math.atan2(fx, fz), 0.5 + Math.random() * 0.3);
      }
      if (near(Q.x, Q.z, 40)) { if (s.n % 2) A.noise(0.05, 0.12, hit ? 1400 : 2600); if (s.n % 4 === 1) oraText(Q.x + (Math.random() - 0.5) * 1.6, Q.y + 2.4 + Math.random() * 0.6, Q.z); }
      if (p === g.me && hit) g.shake = Math.max(g.shake, 0.07);
    }
  } else if (!s.fin) { // cú cuối: vung mạnh rồi nổ tung hất văng
    s.fin = true; f.playAnim('superpunch', 0.5);
    A.later(0.22, () => {
      const P = posOf(p), yw = yawOf(p), sx = Math.sin(yw), sz = Math.cos(yw), x = P.x + sx * 2.6, z = P.z + sz * 2.6, y = P.y + 1.4;
      fistGhost(Q.x + sx * 0.4, Q.y + 1.5, Q.z + sz * 0.4, yw, 2.6, 0.3);
      A.boom(x, y, z, 2.0, '#c8a0ff', 0); impactStar(x, y, z, yw, 2.2); shockRing(x, y, z, yw, 1.4, '#ffffff', 0.4); shockRing(x, y, z, yw, 1.0, '#ffd24a', 0.35);
      A.burst(x, y, z, '#ffffff', 26, 9, 0.45, 0.14, 0); A.burst(x, y, z, '#b48aff', 20, 7, 0.5, 0.14, 2); A.groundRing(P.x + sx * 2, P.y, P.z + sz * 2, '#b48aff', 3.5, 0.5);
      if (near(x, z, 50)) { oraText(x, y + 1.4, z, 'ORAAA!'); A.sfx.smash(); A.noise(0.35, 0.3, 900); }
      if (p === g.me) g.shake = Math.max(g.shake, 0.4);
    });
  }
}
// chữ "ORA!" to màu tím
function oraText(x, y, z, txt = 'ORA!') {
  A.dmgText(x, y, z, txt, 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', '#b48aff');
}
// nắm đấm dư ảnh của Star Platinum: găng đen cổ vàng, cẳng tay tím, vệt gió trắng phía sau; phóng vút tới rồi tan
const FG = {};
function fistGhost(x, y, z, yaw, k = 1, life = 0.17) {
  if (!FG.glove) Object.assign(FG, { glove: new THREE.SphereGeometry(0.17, 12, 9), knuck: new THREE.BoxGeometry(0.27, 0.08, 0.08), arm: new THREE.CylinderGeometry(0.085, 0.11, 0.46, 10), cuff: new THREE.TorusGeometry(0.11, 0.028, 6, 14), streak: new THREE.CylinderGeometry(0.012, 0.03, 1.1, 5) });
  const grp = new THREE.Group(), gm = new THREE.MeshLambertMaterial({ color: '#2e2838', transparent: true }), kn = new THREE.MeshLambertMaterial({ color: '#4a4258', transparent: true }), am = new THREE.MeshLambertMaterial({ color: '#9a82e0', transparent: true }), cm = basic('#ffd24a', 1), sm = basic('#ffffff', 0.6, { blending: THREE.AdditiveBlending });
  const add = (geo, mat, px, py, pz, rx = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); o.rotation.x = rx; grp.add(o); return o; };
  add(FG.glove, gm, 0, 0, 0).scale.set(1.05, 0.92, 1.15); add(FG.knuck, kn, 0, 0.06, 0.15);
  add(FG.cuff, cm, 0, 0, -0.17); add(FG.arm, am, 0, 0, -0.4, Math.PI / 2);
  for (const sx of [-0.14, 0.14]) add(FG.streak, sm, sx, 0.05, -0.9, Math.PI / 2);
  grp.scale.setScalar(k); grp.position.set(x, y, z); grp.rotation.set((Math.random() - 0.5) * 0.25, yaw, 0);
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  A.addFx(grp, life, (u) => {
    const d = (1 - (1 - u) * (1 - u)) * 0.9 * k, o = u < 0.35 ? 1 : 1 - (u - 0.35) / 0.65;
    grp.position.set(x + fx * d, y, z + fz * d); gm.opacity = kn.opacity = am.opacity = o; cm.opacity = o; sm.opacity = 0.6 * o;
  });
}
// tia sáng va chạm hình sao (đứng thẳng, quay về phía cú đấm)
const starGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.35 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); })();
function impactStar(x, y, z, yaw, size) {
  const grp = new THREE.Group(), a = basic('#ffffff', 1, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), b = basic('#c8a0ff', 0.8, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const s1 = new THREE.Mesh(starGeo, a), s2 = new THREE.Mesh(starGeo, b); s2.scale.setScalar(1.5); s2.rotation.z = 0.2; grp.add(s2, s1);
  grp.position.set(x, y, z); grp.rotation.set(0, yaw, Math.random() * 6.28);
  A.addFx(grp, 0.14, (u) => { grp.scale.setScalar(size * (0.5 + u * 0.8)); a.opacity = 1 - u; b.opacity = 0.8 * (1 - u); });
}
// dư ảnh tím của Jotaro khi lướt: hình bóng giản lược (mũ, đầu, áo khoác dài, hai chân)
const JG = {};
function jotaroGhost(x, y, z, yaw, life = 0.3, o0 = 0.5) {
  if (!JG.head) Object.assign(JG, { head: new THREE.SphereGeometry(0.21, 10, 8), cap: new THREE.CylinderGeometry(0.24, 0.23, 0.14, 12), body: new THREE.CylinderGeometry(0.24, 0.2, 0.62, 10), coat: new THREE.CylinderGeometry(0.21, 0.36, 0.8, 12, 1, true), leg: new THREE.CapsuleGeometry(0.075, 0.5, 3, 8) });
  const mat = basic('#b48aff', o0, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), grp = new THREE.Group();
  const add = (geo, py, px = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, 0); grp.add(o); };
  add(JG.head, 1.72); add(JG.cap, 1.86); add(JG.body, 1.3); add(JG.coat, 0.66); add(JG.leg, 0.4, -0.1); add(JG.leg, 0.4, 0.1);
  grp.position.set(x, y, z); grp.rotation.y = yaw;
  A.addFx(grp, life, (u) => { mat.opacity = o0 * (1 - u); });
}
// Jotaro E: Star Platinum đẩy sau lưng, Jotaro lướt vút đi để lại vệt dư ảnh tím và vệt gió
function starDashFx(m, p, K) {
  const g = g0(), d = m.d || 0.2;
  standFx(p, 0.42, 'push');
  let last = null;
  A.addFx(new THREE.Group(), d + 0.08, () => {
    const P = posOf(p), yw = yawOf(p);
    if (!last || Math.hypot(P.x - last.x, P.z - last.z) > 0.35) { jotaroGhost(P.x, P.y, P.z, yw, 0.32, 0.5); last = { x: P.x, z: P.z }; }
    for (let i = 0; i < 2; i++) { const sd = (Math.random() - 0.5) * 1.4, hy = 0.4 + Math.random() * 1.6; A.burst(P.x - Math.cos(yw) * sd, P.y + hy, P.z + Math.sin(yw) * sd, i ? '#ffffff' : K.c, 1, 2, 0.25, 0.07, 0); }
  });
  A.groundRing(m.x, m.y, m.z, K.c, 2, 0.35); A.burst(m.x, m.y + 0.2, m.z, '#d8c8a8', 10, 4, 0.35, 0.12, 4);
  if (near(m.x, m.z)) { A.noise(0.2, 0.28, 3800); A.tone(1100, 0.16, 'sawtooth', 0.05, -700); } // tiếng "vút" áp suất cao
  if (p === g.me) g.shake = Math.max(g.shake, 0.12);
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
  if (tgt && K.kind !== 'webkick') A.later(0.12, () => { A.groundRing(tgt.x, tgt.y || 0, tgt.z, K.c2, 1.3, K.root / 1000); A.burst(tgt.x, (tgt.y || 0) + 1, tgt.z, K.c2, 14, 4, 0.5, 0.12, 0); A.burst(tgt.x, (tgt.y || 0) + 1, tgt.z, '#0e1a10', 10, 3, 0.5, 0.12, 0); });
  if (m.wall) A.later(0.12, () => A.burst(fixed.x, m.y + 1.2, fixed.z, '#a89a78', 10, 4, 0.5, 0.14, 2));
  if (p !== g.me) return;
  const L = g.L;
  if (m.miss) L[m.r ? 'rCd' : 'spCd'] = Math.min(L[m.r ? 'rCd' : 'spCd'], K.missCd);
  if (m.zip) A.later(m.zat || 0.1, () => { if (!p.alive) return; const T = 0.26, dx = m.zx - L.x, dz = m.zz - L.z; L.dashT = T; L.dvx = dx / T; L.dvz = dz / T; L.yaw = p.yaw = Math.atan2(dx, dz); A.sendState(true); });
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
    if (!m.r) { // ORA Rush: Stand lao lên trước, đấm liên hoàn m.d giây
      const d = m.d || K.dur / 1000;
      standFx(p, d + 0.45, 'ora', { dur: d, every: m.every || K.every / 1000, lunge: K.lunge, len: K.len, arc: K.arc });
      if (near(x, z)) { oraText(x, y + 3.1, z, 'ORA ORA ORA!'); A.tone(160, 0.25, 'sawtooth', 0.06, 220); }
    } else starDashFx(m, p, K);
  } else if (o === 'captain') {
    if (!m.r) shieldThrow(m, p, K); else capRam(m, p, K);
  } else if (o === 'hulk') {
    if (m.r) A.later(K.delay / 1000, () => { const P = posOf(p); groundCrack(P.x, P.y, P.z, K.rad * 0.8, K.c); if (p === g0().me) g0().shake = Math.max(g0().shake, 0.5); });
  } else if (o === 'spiderman') {
    if (!m.r) { whipFx(m, p, K); webCocoon(m, K); } else webSwing(m, p, K);
  } else if (o === 'viego') {
    if (!m.r) A.later(K.delay / 1000, () => viegoStab(p, K));
    else viegoDragon(m, p, K);
  }
}

/* ------------------------------------------------------------ C */
export function heroTryC(K) {
  const g = g0(), L = g.L, me = g.me;
  if (K.kind === 'spidersense' || K.kind === 'aegis' || K.kind === 'hulkthrow') { // Người Nhện giác quan · Đội trưởng Mỹ dựng khiên · Hulk túm ném
    if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush || (L.veh && K.kind === 'hulkthrow')) return true;
    const yaw = A.camYaw(); if (K.kind !== 'spidersense') L.yaw = me.yaw = yaw;
    L.cCd = g.demo ? 1.2 : K.cd; L.blocking = false; me.flags &= ~C.F_BLOCK;
    A.send({ t: 'spc', y: +yaw.toFixed(3) }); A.updateHud();
    return true;
  }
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
  if (m.k === 'hmist') { mistLine(m, p, K); return true; } // Viego C
  if (m.k === 'haegisup') { aegisFx(m, p, K); if (near(m.x, m.z)) A.spName(m.x, m.y + 2.9, m.z, K); return true; }
  if (m.k === 'haegis') { aegisBash(m, p); return true; }
  if (m.k === 'hsenseon') { senseFx(p, m.d || K.dur, K); if (p === g0().me) banner('🕷️ Giác quan nhện: tự né ' + K.n + ' đòn trong ' + K.dur + ' giây', K.ui, 2); return true; }
  if (m.k === 'hsdodge') { senseDodge(m, p); return true; }
  if (m.k === 'hgrab') { hulkGrab(m, p, K); return true; }
  if (m.k === 'hthrown') { hulkThrown(m, p, K); return true; }
  if (m.k === 'hkick') { p.fighter.playAnim('kick', 0.35); const ty = (m.ty || 0) + 1.1; impactStar(m.tx, ty, m.tz, m.yaw, 0.8); A.burst(m.tx, ty, m.tz, '#ff3a3a', 12, 6, 0.3, 0.1, 0); if (near(m.tx, m.tz)) { A.sfx.swing(); A.noise(0.1, 0.3, 1600); } return true; }
  if (m.k === 'hdragon') { dragonStrike(m, p); return true; } // Viego E tới nơi
  if (m.k === 'hstarhit') { // Jotaro E tới nơi: cú đấm thẳng ngắn làm địch khựng
    const c = '#b48aff', yw = m.yaw, ty = (m.ty || 0) + 1.2;
    p.fighter.playAnim('punchR', 0.28);
    A.later(0.06, () => {
      impactStar(m.tx - Math.sin(yw) * 0.3, ty, m.tz - Math.cos(yw) * 0.3, yw, 0.9); shockRing(m.tx, ty, m.tz, yw, 0.6, '#ffffff', 0.3);
      A.burst(m.tx, ty, m.tz, '#ffffff', 14, 6, 0.3, 0.1, 0); A.burst(m.tx, ty, m.tz, c, 10, 5, 0.35, 0.1, 2);
      if (near(m.tx, m.tz)) { oraText(m.tx, ty + 1.3, m.tz); A.noise(0.12, 0.3, 1500); A.sfx.swing(); }
      if (p === g0().me) g0().shake = Math.max(g0().shake, 0.18);
    });
    return true;
  }
  if (K.kind === 'lsshield' && p.profile.outfit === 'jotaro') { // kéo vành mũ (sau động tác chung của giáp), Star Platinum khoanh tay chắn trước mặt
    standFx(p, m.d || K.dur, 'guard');
    A.later(0.02, () => p.fighter.playAnim('captip', 0.9));
  }
  return false; // vẫn chạy hiệu ứng giáp chung
}

/* ------------------------------------------------------------ Z */
export function heroTryZ(K) {
  const g = g0(), L = g.L, me = g.me;
  if (K.kind === 'fiveslash') {
    const any = [...g.players.values(), ...g.mobs.values()].some((o) => A.isFoe(o) && o.k !== 'tower' && Math.hypot(o.x - L.x, o.z - L.z) < K.rad);
    if (!any) { A.toast('⚔️ Không có kẻ địch trong ' + K.rad + ' m'); return true; }
  }
  const zOk = !L.veh && (L.zCd || 0) <= 0 && !(L.stunT > 0) && !(L.freezeT > 0);
  if (K.kind === 'webstorm' && zOk) stormLeap(K); // Người Nhện Z: bật lên trời
  if (K.kind === 'capnova' && zOk) { L.vy = Math.sqrt(2 * 24 * K.jump); L.grounded = false; L.hover = false; L.climbT = 0; L.dashT = 0; L.rush = null; } // Đội trưởng Mỹ Z: bật lên
  if (K.kind === 'viegoslam' && !L.veh && (L.zCd || 0) <= 0 && !(L.stunT > 0) && !(L.freezeT > 0)) viegoLeap(K); // Viego Z: nhảy vồ tới mục tiêu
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
  if (m.k === 'webstorm') { webStormFx(m, p, K); return true; }
  if (m.k === 'webstormland') { webStormLand(m, p, K); return true; }
  if (m.k === 'capnova') { capNovaFx(m, p, K); return true; }
  if (m.k === 'capnovaboom') { capNovaBoom(m, p, K); return true; }
  if (m.k === 'hquake') { hulkQuakeFx(m, p, K); return true; }
  if (m.k === 'viegoslam') { p.fighter.playAnim('jumpslash', m.d + 0.25); A.spName(x, y + 2.9, z, K); if (near(x, z)) { A.sayLine(x, y + 3.6, z, K.say, K.c); A.tone(140, m.d, 'sawtooth', 0.06, 300); } return true; }
  if (m.k === 'viegoland') { p.fighter.playAnim('smash', 0.45); swordStab(x, y, z, K.c); groundCrack(x, y, z, m.r, K.c); if (p === g.me) g.shake = Math.max(g.shake, 0.45); if (near(x, z)) { A.sfx.smash(); A.noise(0.4, 0.3, 700); } return true; }
  if (m.k === 'timestop') {
    standFx(p, 1.4, 'pose'); A.spName(x, y + 2.9, z, K);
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

/* ------------------------------------------------------------ Viego */
// Q: vệt kiếm xanh ngọc đâm thẳng phía trước
function viegoStab(p, K) {
  const P = posOf(p), yw = yawOf(p), fx = Math.sin(yw), fz = Math.cos(yw), len = K.len;
  const m1 = basic(K.c, 0.9, { blending: THREE.AdditiveBlending }), m2 = basic('#ffffff', 0.9, { blending: THREE.AdditiveBlending });
  const grp = new THREE.Group(), a = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1, 10), m1), b = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1, 8), m2);
  for (const o of [a, b]) { o.rotation.x = Math.PI / 2; o.position.z = 0.5; grp.add(o); }
  grp.position.set(P.x + fx * 0.5, P.y + 1.25, P.z + fz * 0.5); grp.rotation.y = yw;
  A.addFx(grp, 0.28, (u) => { const k = Math.min(1, u / 0.35); grp.scale.set(1, 1, Math.max(0.01, len * k)); m1.opacity = 0.9 * (1 - u); m2.opacity = 0.9 * (1 - u); });
  A.later(0.06, () => A.burst(P.x + fx * len, P.y + 1.25, P.z + fz * len, K.c, 12, 5, 0.3, 0.1, 0));
  if (near(P.x, P.z)) A.sfx.swing();
}
// E: tụ lực (khí đen xanh tụ quanh người) → lướt (dư ảnh đen xanh) → chém rồng khí (dragonStrike, khi server báo 'hdragon')
function viegoDragon(m, p, K) {
  const d = m.d || K.charge / 1000, dt = m.dt || K.time / 1000, P0 = posOf(p);
  A.addFx(new THREE.Group(), d, (u) => { const P = posOf(p); for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = 1.6 * (1 - u) + 0.3; A.burst(P.x + Math.sin(a) * r, P.y + 0.4 + Math.random() * 1.6, P.z + Math.cos(a) * r, Math.random() < 0.5 ? '#0e1a16' : K.c2, 1, 0.5, 0.25, 0.12, 0); } });
  A.groundRing(P0.x, P0.y, P0.z, K.c2, 2.2, d);
  if (near(P0.x, P0.z)) A.tone(110, d, 'sawtooth', 0.07, 160);
  A.later(d, () => {
    let last = null;
    A.addFx(new THREE.Group(), dt + 0.05, () => { const P = posOf(p), yw = yawOf(p); if (!last || Math.hypot(P.x - last.x, P.z - last.z) > 0.4) { dashGhost(P.x, P.y, P.z, yw); last = { x: P.x, z: P.z }; } A.burst(P.x, P.y + 0.3 + Math.random() * 1.4, P.z, Math.random() < 0.5 ? K.c2 : '#0e1a16', 2, 2, 0.3, 0.1, 0); });
    p.fighter.playAnim('dashslash', dt + 0.25);
    if (near(posOf(p).x, posOf(p).z)) A.noise(0.18, 0.25, 3200);
  });
}
// dư ảnh đen viền xanh khi lướt
function dashGhost(x, y, z, yaw) {
  const mat = basic('#0e1a16', 0.55), rim = basic('#3affc8', 0.35, { blending: THREE.AdditiveBlending }), grp = new THREE.Group();
  for (const [geo, py] of [[new THREE.SphereGeometry(0.22, 10, 8), 1.72], [new THREE.CylinderGeometry(0.26, 0.2, 0.7, 10), 1.25], [new THREE.CylinderGeometry(0.2, 0.32, 0.8, 10), 0.5]]) { const a = new THREE.Mesh(geo, mat); a.position.y = py; const b = new THREE.Mesh(geo, rim); b.position.y = py; b.scale.setScalar(1.12); grp.add(a, b); }
  grp.position.set(x, y, z); grp.rotation.y = yaw;
  A.addFx(grp, 0.35, (u) => { mat.opacity = 0.55 * (1 - u); rim.opacity = 0.35 * (1 - u); });
}
// đòn chém rồng khí: đầu rồng đen viền xanh vồ ra quét theo cung trước mặt, thân rồng uốn theo sau, vệt chém đen + xanh
function dragonStrike(m, p) {
  const K = SPS.viego.r, g = g0(), yw = m.yaw, r = m.r, half = (m.arc / 2) * Math.PI / 180, dur = 0.38, x = m.x, y = m.y, z = m.z, grp = new THREE.Group();
  p.fighter.playAnim('slash', 0.35);
  const dark = new THREE.MeshLambertMaterial({ color: '#0c1412', transparent: true }), rim = basic(K.c2, 0.5, { blending: THREE.AdditiveBlending }), eye = basic('#b8fff0', 1);
  const head = new THREE.Group(); grp.add(head);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.2), dark));
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 1.0), dark); jaw.position.set(0, -0.42, 0.15); jaw.rotation.x = 0.5; head.add(jaw);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 1.4), rim));
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), eye); e.position.set(s * 0.26, 0.14, 0.5); head.add(e); const h = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.7, 6), dark); h.position.set(s * 0.24, 0.45, -0.4); h.rotation.x = -1.0; head.add(h); }
  const segs = []; for (let i = 0; i < 10; i++) { const rr = 0.45 * (1 - i / 12), sg = new THREE.Group(); sg.add(new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), dark), new THREE.Mesh(new THREE.SphereGeometry(rr * 1.25, 10, 8), rim)); grp.add(sg); segs.push(sg); }
  // điểm trên cung: góc lệch a so với hướng nhìn, bán kính rr
  const at = (a, rr, h) => [x + Math.sin(yw + a) * rr, y + h, z + Math.cos(yw + a) * rr];
  A.addFx(grp, dur + 0.25, (u) => {
    const k = Math.min(1, u * (dur + 0.25) / dur), a = half - k * half * 2, rr = 1 + Math.min(1, k * 2.2) * (r - 1);
    head.position.set(...at(a, rr, 1.2)); head.rotation.y = yw + a - Math.PI / 2;
    segs.forEach((sg, i) => { const back = (i + 1) * 0.16, aa = Math.min(half, a + back), rad = Math.max(0.6, rr - (i + 1) * 0.12); sg.position.set(...at(aa, rad, 1.2 + Math.sin(i * 0.9 + u * 8) * 0.15)); });
    const f = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1; dark.opacity = f; rim.opacity = 0.5 * f; eye.opacity = f;
    if (Math.random() < 0.8) A.burst(head.position.x, head.position.y, head.position.z, Math.random() < 0.5 ? K.c2 : '#0e1a16', 2, 3, 0.35, 0.12, 0);
  });
  A.crescent(x, y, z, yw, '#0e1a16', r, m.arc, 0.15, 0.32, 1.0); A.crescent(x, y, z, yw, K.c2, r * 0.85, m.arc * 0.9, -0.1, 0.28, 1.1);
  A.groundRing(x + Math.sin(yw) * r * 0.5, y, z + Math.cos(yw) * r * 0.5, K.c2, r * 0.8, 0.45);
  if (near(x, z)) { A.sfx.swing(); A.noise(0.3, 0.3, 600); A.tone(80, 0.4, 'sawtooth', 0.1, -30); }
  if (p === g.me) g.shake = Math.max(g.shake, 0.25);
}
// C: làn sương đen liền mạch trải thẳng hết bản đồ, rộng w – nhiều lớp sương mỏng trôi chầm chậm, hai mép sương mờ dần lên cao
let smokeTex = null, curtainTex = null;
function smokeCanvas(fadeTop) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const x = rnd() * 256, y = rnd() * 256, r = 30 + rnd() * 60, a = 0.15 + rnd() * 0.25;
    for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
  if (fadeTop) { g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = fadeTop ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; return t;
}
function mistLine(m, p, K) {
  if (!smokeTex) { smokeTex = smokeCanvas(false); curtainTex = smokeCanvas(true); }
  const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), len = m.len, w = m.w, d = m.d, grp = new THREE.Group(), mats = [];
  const cx = m.x + fx * len / 2, cz = m.z + fz * len / 2;
  const layer = (tex, rep, col, op, mk) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(...rep); const mt = new THREE.MeshBasicMaterial({ map: t, color: col, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }); mt.userData.op = op; mats.push(mt); const me = new THREE.Mesh(mk(), mt); grp.add(me); return me; };
  // nền sương sát đất + 3 lớp sương nằm ngang trôi khác tốc độ
  [[0.06, w + 0.6, '#08100c', 0.85], [0.45, w, '#0e1a15', 0.7], [1.0, w * 0.95, '#13221b', 0.55], [1.6, w * 0.88, '#182c22', 0.42], [2.2, w * 0.78, '#1d3328', 0.28]].forEach(([h, ww, col, op], i) => {
    const me = layer(smokeTex, [ww / 5, len / 7], col, op, () => new THREE.PlaneGeometry(ww, len));
    me.rotation.x = -Math.PI / 2; me.rotation.z = -m.yaw; me.position.set(cx, h, cz); me.userData.v = (i % 2 ? -1 : 1) * (0.02 + i * 0.012);
  });
  // hai mép sương dựng đứng, mờ dần lên cao
  for (const s of [-1, 1]) {
    const me = layer(curtainTex, [len / 8, 1], '#101a16', 0.75, () => new THREE.PlaneGeometry(len, 2.6));
    me.rotation.y = m.yaw + Math.PI / 2; me.position.set(cx - fz * s * w / 2, 1.3, cz + fx * s * w / 2); me.userData.u = s * 0.03;
  }
  A.addFx(grp, d, (u) => {
    const t = u * d, f = Math.min(1, t / 0.45, (d - t) / 0.9);
    grp.children.forEach((me, i) => { const mt = mats[i]; mt.opacity = mt.userData.op * f; if (me.userData.v) mt.map.offset.y += me.userData.v * 0.016; if (me.userData.u) mt.map.offset.x += me.userData.u * 0.016; });
    if (Math.random() < 0.25) { const dist = Math.random() * Math.min(len, 60), off = (Math.random() - 0.5) * w; A.burst(m.x + fx * dist - fz * off, 0.3 + Math.random() * 1.2, m.z + fz * dist + fx * off, K.c2, 1, 0.6, 0.7, 0.06, -1.5); }
  });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.noise(0.5, 0.15, 400); }
}
// Z: chọn kẻ địch gần tâm ngắm nhất trong K.range m (không có thì nhảy tới trước K.fwd m), bật nhảy và bay tới đó trong K.delay ms
function viegoLeap(K) { leapTo({ range: K.range, fwd: K.fwd, T: K.delay / 1000 * 0.92, vy: 9.5, stop: 1 }); }
// bay / lướt tới kẻ địch gần tâm ngắm nhất trong o.range m (không có thì tới trước o.fwd m) trong o.T giây, bật lên o.vy; trả về hướng bay
function leapTo(o) {
  const g = g0(), L = g.L, me = g.me, cy = A.camYaw(); let best = null, bd = Infinity;
  for (const t of [...g.players.values(), ...g.mobs.values()]) {
    if (!A.isFoe(t) || t.k === 'tower') continue;
    const d = Math.hypot(t.x - L.x, t.z - L.z); let da = Math.atan2(t.x - L.x, t.z - L.z) - cy; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (d < o.range + 0.5 && da < 0.9 && d < bd) { bd = d; best = t; }
  }
  let yaw = cy, len;
  if (best) { yaw = Math.atan2(best.x - L.x, best.z - L.z); len = Math.min(S.lineLen(g.map, L.x, L.z, yaw, o.range), Math.max(0, bd - o.stop)); }
  else len = S.lineLen(g.map, L.x, L.z, yaw, o.fwd);
  L.yaw = me.yaw = yaw; if (o.vy) { L.vy = o.vy; L.grounded = false; }
  L.dashT = o.T; L.dvx = Math.sin(yaw) * len / o.T; L.dvz = Math.cos(yaw) * len / o.T;
  A.sendState(true);
  return yaw;
}
// Z chạm đất: vết nứt toả ra phát sáng xanh, đá văng
function groundCrack(x, y, z, r, c) {
  const grp = new THREE.Group(), dark = basic('#0c0e10', 0.9), gl = basic(c, 0.9, { blending: THREE.AdditiveBlending });
  for (let i = 0; i < 9; i++) {
    const a = i * TAU9 + Math.random() * 0.3, L = r * (0.9 + Math.random() * 0.6);
    for (const [mat, wd, yy] of [[dark, 0.22, 0.06], [gl, 0.08, 0.075]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(wd, 0.02, L), mat); b.position.set(x + Math.sin(a) * L / 2, y + yy, z + Math.cos(a) * L / 2); b.rotation.y = a; grp.add(b); }
  }
  A.addFx(grp, 1.6, (u) => { const f = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1; dark.opacity = 0.9 * f; gl.opacity = 0.9 * f; });
  A.groundRing(x, y, z, c, r + 0.5, 0.5); A.groundRing(x, y, z, '#ffffff', r, 0.35);
  A.boom(x, y + 0.4, z, r * 0.7, c, 1); A.burst(x, y + 0.3, z, '#8a8278', 26, 8, 0.7, 0.18, 12); A.burst(x, y + 0.5, z, c, 18, 6, 0.5, 0.12, 0);
}
const TAU9 = Math.PI * 2 / 9;
// thanh kiếm khí xanh ngọc khổng lồ đâm cắm xuống đất tại chỗ đáp, rung rồi tan
function swordStab(x, y, z, c) {
  const grp = new THREE.Group(), bm = basic(c, 0.85, { blending: THREE.AdditiveBlending }), core = basic('#e8fff8', 0.9, { blending: THREE.AdditiveBlending }), dk = basic('#15171b', 0.9);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.2, 4), bm); blade.rotation.x = Math.PI; blade.position.y = 1.6; grp.add(blade);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 3.0, 4), core); inner.rotation.x = Math.PI; inner.position.y = 1.6; grp.add(inner);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.24), dk); guard.position.y = 3.25; grp.add(guard);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 8), dk); hilt.position.y = 3.7; grp.add(hilt);
  grp.position.set(x, y, z);
  A.addFx(grp, 1.0, (u) => { const drop = u < 0.12 ? (1 - u / 0.12) * 2.5 : 0; grp.position.y = y + drop - Math.min(1, u / 0.12) * 0.9; grp.rotation.z = u > 0.12 && u < 0.4 ? Math.sin(u * 80) * 0.03 : 0; const f = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1; bm.opacity = 0.85 * f; core.opacity = 0.9 * f; dk.opacity = 0.9 * f; });
}

/* ---- cướp xác: linh hồn ở xác (tin 'soul') · nhập xác (tin 'poss') · thoát xác (tin 'possend') */
const souls = new Map(); // id xác → { x, z, by, until }
export function heroEvent(m) {
  const g = g0(); if (!g) return;
  if (m.t === 'soul') {
    souls.set(m.id, { x: m.x, z: m.z, by: m.by, until: performance.now() + m.d * 1000 });
    soulFx(m);
    if (m.by === g.me.id) banner('👻 Bấm F ở xác (vòng xanh) trong ' + m.d + ' giây để cướp xác', '#3affc8', 3);
    return;
  }
  if (m.t === 'vmark') { const o = g.players.get(m.id) || g.mobs.get(m.id); if (o) viegoMark(o, m.d); return; }
  const p = g.players.get(m.id); if (!p) return;
  if (m.t === 'poss') {
    souls.delete(m.tg);
    setPossess(p, m.prof);
    if (m.hp) p.hp = m.hp;
    const P = posOf(p); A.burst(P.x, P.y + 1, P.z, '#3affc8', 30, 6, 0.7, 0.14, -2); A.burst(P.x, P.y + 1, P.z, '#0e1a16', 20, 5, 0.7, 0.14, -2); A.groundRing(P.x, P.y, P.z, '#3affc8', 3, 0.6);
    possAura(p, m.d);
    if (p === g.me) { const L = g.L; L.spCd = L.rCd = L.cCd = L.zCd = 0; A.updateHud(); const nm = (S.OUTFITS.find((o) => o.id === m.o) || {}).name || m.o; banner('👑 Nhập xác ' + nm + ' trong ' + m.d + ' giây: Q / E / C là chiêu của nó, Z sẵn sàng', '#3affc8', 3.5); }
    if (near(P.x, P.z)) A.noise(0.4, 0.25, 900);
  } else if (m.t === 'possend') {
    if (!p.baseProfile) return;
    setPossess(p, null);
    const P = posOf(p); A.burst(P.x, P.y + 1, P.z, '#3affc8', 20, 5, 0.6, 0.12, -1);
    if (p === g.me) { A.updateHud(); banner('👑 Thoát xác: trở lại Viego', '#3affc8', 2); }
  }
}
// phím F: nhập xác gần nhất do mình hạ (còn hạn, trong 4,5 m); true = đã xử lý
export function heroTryF() {
  const g = g0(), me = g && g.me; if (!me || !me.alive || (me.baseProfile || me.profile).outfit !== 'viego') return false;
  const L = g.L, t = performance.now(); let best = null, bd = 4.5;
  for (const [id, s] of souls) { if (s.until < t) { souls.delete(id); continue; } const d = Math.hypot(s.x - L.x, s.z - L.z); if (s.by === me.id && d < bd) { bd = d; best = id; } }
  if (best === null) return false;
  A.send({ t: 'possess', id: best }); return true;
}
// đổi mô hình người chơi sang nhân vật bị nhập (giữ vũ khí của Viego) hoặc trở lại Viego
function setPossess(p, prof) {
  if (!p.baseProfile) p.baseProfile = p.profile;
  const base = p.baseProfile, look = prof ? { ...prof, name: base.name, weapons: base.weapons } : base;
  const old = p.fighter, f = new Fighter(look);
  f.group.position.copy(old.group.position); f.group.rotation.copy(old.group.rotation); f.group.visible = old.group.visible;
  if (old.ring && f.ring) f.ring.material = old.ring.material;
  if (old.wkey && old.wkey !== f.wkey) f.equip(old.wkey);
  if (old.group.parent) { old.group.parent.add(f.group); old.group.parent.remove(old.group); }
  p.fighter = f;
  p.profile = prof && SPS[prof.outfit] && prof.outfit !== 'viego' ? look : base;
  if (!prof) p.baseProfile = null;
}
function soulFx(m) {
  const grp = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 6, 32), basic('#3affc8', 0.85)), col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 2.6, 16, 1, true), basic('#3affc8', 0.18, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; col.position.y = 1.3; grp.add(ring, col); grp.position.set(m.x, 0, m.z);
  A.addFx(grp, m.d, (u) => { if (!souls.has(m.id)) { grp.visible = false; return; } ring.rotation.z += 0.05; col.rotation.y -= 0.03; const s = 1 + Math.sin(u * 40) * 0.06; ring.scale.setScalar(s); if (Math.random() < 0.3) A.burst(m.x + (Math.random() - 0.5), 0.2 + Math.random() * 2, m.z + (Math.random() - 0.5), Math.random() < 0.5 ? '#3affc8' : '#0e1a16', 1, 1, 0.6, 0.08, -3); });
}
// dấu Q của Viego trên đầu mục tiêu: vương miện gai xanh ngọc xoay chậm (đánh dấu lại thì làm mới)
const marks = new Map();
function viegoMark(o, sec) {
  const old = marks.get(o); if (old) { old.until = performance.now() + sec * 1000; return; }
  const grp = new THREE.Group(), mat = basic('#3affc8', 0.9, { blending: THREE.AdditiveBlending }), dk = basic('#0c1412', 0.9);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 24), mat); ring.rotation.x = Math.PI / 2; grp.add(ring);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), dk); sp.position.set(Math.sin(a) * 0.32, 0.1, Math.cos(a) * 0.32); grp.add(sp); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), mat); tip.position.set(Math.sin(a) * 0.32, 0.23, Math.cos(a) * 0.32); grp.add(tip); }
  const e = { until: performance.now() + sec * 1000 }; marks.set(o, e);
  A.addFx(grp, 1e6, () => {
    if (performance.now() > e.until || !o.alive || g0() !== o.g0) { if (!e.done) { e.done = 1; marks.delete(o); } grp.visible = false; e.ent.t = e.ent.life; return; }
    grp.visible = o.fighter && o.fighter.group.visible; grp.position.set(o.x, (o.y || 0) + (o.mob && o.rad ? 2.2 + o.rad : 2.55), o.z); grp.rotation.y += 0.03; mat.opacity = 0.7 + Math.sin(performance.now() / 120) * 0.25;
  });
  e.ent = g0().fxs[g0().fxs.length - 1]; o.g0 = g0();
}
function possAura(p, sec) {
  A.addFx(new THREE.Group(), sec, () => { if (!p.alive || !p.baseProfile) return; if (Math.random() < 0.4) { const P = posOf(p), a = Math.random() * 6.28; A.burst(P.x + Math.sin(a) * 0.6, P.y + 0.3 + Math.random() * 1.8, P.z + Math.cos(a) * 0.6, Math.random() < 0.6 ? '#3affc8' : '#0e1a16', 1, 1, 0.5, 0.07, -3); } });
}

/* ------------------------------------------------------------ Đội trưởng Mỹ · Hulk · Người Nhện */
// Q Đội trưởng Mỹ: khiên xoay bay từ tay tới các mục tiêu lần lượt (m.pts) rồi bay về; khiên trên tay ẩn trong lúc bay
function shieldThrow(m, p, K) {
  const g = g0(), sh = buildWeapon('capshield'), grp = new THREE.Group(); sh.rotation.set(Math.PI / 2, 0, 0); grp.add(sh); grp.scale.setScalar(1.3);
  const P0 = posOf(p), yw = m.yaw, pts = (m.pts && m.pts.length ? m.pts : [[P0.x + Math.sin(yw) * m.len, P0.z + Math.cos(yw) * m.len]]).map(([x, z]) => ({ x, z }));
  const step = m.step || 0.17, out = 0.15 + (m.pts && m.pts.length ? 0 : 0.25), back = 0.35, legs = pts.length, tot = out + (legs - 1) * step + back, wob = p.fighter.wobj;
  if (wob) wob.visible = false;
  A.addFx(grp, tot, (u) => {
    const t = u * tot, P = posOf(p), home = { x: P.x, z: P.z }; let a, b, k;
    if (t < out) { a = { x: P0.x, z: P0.z }; b = pts[0]; k = t / out; }
    else if (t < out + (legs - 1) * step) { const i = Math.floor((t - out) / step); a = pts[i]; b = pts[i + 1]; k = (t - out - i * step) / step; }
    else { a = pts[legs - 1]; b = home; k = Math.min(1, (t - out - (legs - 1) * step) / back); }
    grp.position.set(a.x + (b.x - a.x) * k, P0.y + 1.25, a.z + (b.z - a.z) * k); grp.rotation.y += 0.55;
    if (Math.random() < 0.6) A.burst(grp.position.x, grp.position.y, grp.position.z, Math.random() < 0.5 ? '#ffffff' : '#c81e28', 1, 1, 0.25, 0.08, 0);
    if (u >= 1 && wob) wob.visible = true;
  });
  pts.forEach((q, i) => A.later(out + i * step, () => { if (!m.pts || !m.pts.length) return; A.burst(q.x, 1.2, q.z, '#ffffff', 12, 5, 0.3, 0.1, 0); impactStar(q.x, 1.2, q.z, yw, 0.7); if (near(q.x, q.z)) A.tone(900 + i * 120, 0.08, 'square', 0.05, -200); }));
  if (near(P0.x, P0.z)) A.noise(0.15, 0.15, 2600);
}
// E Đội trưởng Mỹ: vòm khiên xanh phía trước theo người trong m.d giây
function aegisFx(m, p, K) {
  const half = (K.arc / 2) * Math.PI / 180, geo = new THREE.SphereGeometry(1.5, 24, 12, -half + Math.PI / 2 - Math.PI / 2, half * 2, 0.35, 1.9), mat = basic(K.c, 0.25, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const dome = new THREE.Mesh(geo, mat), rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.03, 6, 30, half * 2), basic('#ffffff', 0.7)), grp = new THREE.Group(); grp.add(dome); rim.rotation.set(Math.PI / 2, 0, Math.PI / 2 - half); rim.position.y = 0.2; grp.add(rim);
  dome.rotation.y = -Math.PI / 2;
  A.addFx(grp, m.d, (u) => { const P = posOf(p); grp.position.set(P.x, P.y + 0.15, P.z); grp.rotation.y = yawOf(p); grp.visible = p.alive; mat.opacity = 0.2 + Math.sin(u * 40) * 0.05; });
  p.fighter.playAnim('shoot', 0.5);
  if (near(m.x, m.z)) A.tone(520, 0.3, 'sine', 0.07, 200);
}
// hết khiên: đập khiên phản công, càng chặn nhiều (m.pw 0..1) càng to
function aegisBash(m, p) {
  const K = SPS.captain.kc, s = 1 + (m.pw || 0) * 0.8;
  p.fighter.playAnim('punchL', 0.35);
  A.crescent(m.x, m.y, m.z, m.yaw, K.c, m.r * s * 0.9, m.arc, 0, 0.3, 1.0); A.crescent(m.x, m.y, m.z, m.yaw, '#ffffff', m.r * s * 0.7, m.arc * 0.8, 0, 0.25, 1.1);
  shockRing(m.x + Math.sin(m.yaw) * 1.4, m.y + 1.1, m.z + Math.cos(m.yaw) * 1.4, m.yaw, 0.8 * s, '#9ac8ff', 0.4);
  if (near(m.x, m.z)) { A.sfx.smash(); A.noise(0.2, 0.25, 900); }
  if (p === g0().me) g0().shake = Math.max(g0().shake, 0.2 + (m.pw || 0) * 0.3);
}
// C Đội trưởng Mỹ: vệt lao xanh trắng, dư ảnh
function chargeFx(m, p, K) {
  let last = null;
  A.addFx(new THREE.Group(), m.d + 0.05, () => { const P = posOf(p); if (!last || Math.hypot(P.x - last.x, P.z - last.z) > 0.6) { A.afterimage(p, P.x, P.y, P.z, m.yaw, '#3a7aff'); last = { x: P.x, z: P.z }; } A.burst(P.x, P.y + 0.3 + Math.random() * 1.4, P.z, Math.random() < 0.5 ? '#ffffff' : '#3a7aff', 2, 2, 0.3, 0.1, 0); });
  p.fighter.playAnim('dashpunch', m.d + 0.2);
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.noise(0.2, 0.25, 2800); }
}
// Hulk (sau Z): to lớn hơn, hào quang xanh rực, hơi nóng bốc lên; mình: tăng tốc chạy
function rageOn(p, sec, K) {
  const g = g0(), f = p.fighter, grp = f.group, base = grp.scale.x;
  f.playAnim('scream', 0.9); grp.scale.setScalar(base * 1.22);
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 2.6, 18, 1, true), basic('#6adc4a', 0.18, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  A.addFx(aura, sec, (u) => { const P = posOf(p); aura.position.set(P.x, P.y + 1.4, P.z); aura.visible = p.alive; aura.rotation.y += 0.1; aura.scale.set(1 + Math.sin(u * 60) * 0.05, 1, 1 + Math.cos(u * 60) * 0.05); if (Math.random() < 0.5) A.burst(P.x + (Math.random() - 0.5), P.y + 0.3 + Math.random() * 2.4, P.z + (Math.random() - 0.5), '#8aff6a', 1, 1, 0.5, 0.08, -4); if (u >= 1 && p.fighter === f) grp.scale.setScalar(base); });
  const P = posOf(p); A.boom(P.x, P.y + 1, P.z, 2.5, '#6adc4a', 1); A.groundRing(P.x, P.y, P.z, '#6adc4a', 4, 0.6);
  if (near(P.x, P.z)) { A.sayLine(P.x, P.y + 3.8, P.z, 'HULK NỔI GIẬN!', '#8aff6a'); A.sfx.roar && A.sfx.roar(); }
  if (p === g.me) { g.L.buffT = sec; g.L.buffK = K; g.shake = Math.max(g.shake, 0.4); }
}
// C Người Nhện: các tia "giác quan nhện" rung quanh đầu trong sec giây
function senseFx(p, sec, K) {
  const grp = new THREE.Group(), mat = basic('#ff3a3a', 0.85);
  for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36, b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.03), mat); b.position.set(Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0); b.rotation.z = -a; grp.add(b); }
  A.addFx(grp, sec, (u) => { const P = posOf(p); grp.visible = p.alive; grp.position.set(P.x, P.y + 2.05, P.z); grp.rotation.y = yawOf(p) + Math.PI; const k = 1 + Math.sin(u * sec * 30) * 0.12; grp.scale.set(k, k, k); mat.opacity = 0.6 + Math.sin(u * sec * 25) * 0.3; });
  if (near(posOf(p).x, posOf(p).z)) { A.spName(posOf(p).x, posOf(p).y + 2.9, posOf(p).z, K); A.tone(1400, 0.2, 'sine', 0.05, 400); }
}
// E Người Nhện: sợi tơ nối từ tay lên điểm treo phía trước trên cao trong lúc đu
function swingFx(m, p, K) {
  const ax = m.x + Math.sin(m.yaw) * m.len * 0.55, az = m.z + Math.cos(m.yaw) * m.len * 0.55, ay = m.y + 8, mat = new THREE.LineBasicMaterial({ color: '#f4f4f8', transparent: true });
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), line = new THREE.Line(geo, mat), hand = new THREE.Vector3();
  p.fighter.playAnim('shoot', m.d + 0.1);
  A.addFx(line, m.d + 0.1, (u) => { if (p.fighter.R) p.fighter.R.hand.getWorldPosition(hand); else { const P = posOf(p); hand.set(P.x, P.y + 1.5, P.z); } geo.setFromPoints([hand, new THREE.Vector3(ax, ay, az)]); mat.opacity = u > 0.8 ? (1 - u) / 0.2 : 1; const P = posOf(p); if (Math.random() < 0.5) A.burst(P.x, P.y + 1, P.z, '#ff3a3a', 1, 1, 0.3, 0.08, 0); });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.noise(0.15, 0.2, 3000); }
}
// Z Người Nhện: tơ bắn toả tròn rồi lưới tơ trắng phủ trên đất m.d giây
function webBlossomFx(m, p, K) {
  p.fighter.playAnim('spin3', 0.5);
  const grp = new THREE.Group(), mat = basic('#f4f4f8', 0.85), n = 16;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, m.r), mat); b.position.set(Math.sin(a) * m.r / 2, 0.06, Math.cos(a) * m.r / 2); b.rotation.y = a; grp.add(b); }
  for (let r = 1; r <= m.r; r += 1.2) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 4, n), mat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; grp.add(ring); }
  grp.position.set(m.x, m.y, m.z);
  A.addFx(grp, m.d + 0.4, (u) => { const t = u * (m.d + 0.4); grp.scale.setScalar(Math.min(1, t / 0.25)); mat.opacity = 0.85 * Math.min(1, (m.d + 0.4 - t) / 0.6); });
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; A.later(0.03 * (i % 4), () => A.burst(m.x + Math.sin(a) * m.r * 0.8, m.y + 1, m.z + Math.cos(a) * m.r * 0.8, '#ffffff', 3, 2, 0.4, 0.08, 2)); }
  A.spName(m.x, m.y + 2.9, m.z, K); if (near(m.x, m.z)) { A.sayLine(m.x, m.y + 3.6, m.z, K.say, K.c2); A.noise(0.3, 0.2, 2500); }
}

// Q Người Nhện: kén tơ trắng quấn quanh mục tiêu bị trói, rung nhẹ rồi tan
function webCocoon(m, K) {
  const g = g0(), o = m.tg ? g.players.get(m.tg) || g.mobs.get(m.tg) : null; if (!o) return;
  const sec = K.root / 1000, big = o.k === 'boss' ? 2.2 : 1, grp = new THREE.Group(), mat = basic('#f4f4f8', 0.55, { side: THREE.DoubleSide }), lm = basic('#ffffff', 0.9);
  grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.5, 12, 1, true), mat));
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.42 - Math.abs(i - 3) * 0.015, 0.018, 4, 18), lm); r.rotation.set(Math.PI / 2 + (i % 2 ? 0.35 : -0.35), 0, i * 0.7); r.position.y = -0.6 + i * 0.2; grp.add(r); }
  A.later(0.12, () => A.addFx(grp, sec, (u) => { grp.visible = o.alive !== false; grp.position.set(o.x, (o.y || 0) + 0.85 * big, o.z); grp.scale.set(big, big * Math.min(1, u * sec * 6), big); grp.rotation.y = Math.sin(u * sec * 18) * 0.06; mat.opacity = 0.55 * Math.min(1, (1 - u) * sec / 0.3); lm.opacity = mat.opacity * 1.6; }));
}
// E Người Nhện: sợi tơ bám lên cao phía trước, mình bay vút theo đường đu
function webSwing(m, p, K) {
  swingFx(m, p, K); p.fighter.playAnim('jumpkick', m.d + 0.1);
  let last = null;
  A.addFx(new THREE.Group(), m.d, () => { const P = posOf(p); if (!last || Math.hypot(P.x - last.x, P.z - last.z) > 1.2) { A.burst(P.x, P.y + 1, P.z, '#ffffff', 2, 1.5, 0.35, 0.07, 1); last = { x: P.x, z: P.z }; } });
  const g = g0(); if (p !== g.me) return;
  const L = g.L, T = m.d, dx = m.zx - L.x, dz = m.zz - L.z;
  L.dashT = T; L.dvx = dx / T; L.dvz = dz / T; L.vy = K.vy; L.grounded = false; L.climbT = 0; L.hover = false; L.yaw = p.yaw = m.yaw;
  A.sendState(true);
}
// C Người Nhện: mỗi lần né – dư ảnh đỏ tại chỗ cũ, mình lướt ngang thần tốc
function senseDodge(m, p) {
  A.afterimage(p, m.x, m.y, m.z, p.yaw, '#ff3a3a'); A.burst(m.x, m.y + 1, m.z, '#ffffff', 10, 4, 0.3, 0.1, 0);
  A.dmgText(m.x, m.y + 2.6, m.z, '⚡ NÉ!', 'spn');
  if (near(m.x, m.z)) A.noise(0.12, 0.15, 2600);
  const g = g0(); if (p !== g.me || !m.len) return;
  const L = g.L, T = m.d || 0.16; L.dashT = T; L.dvx = Math.sin(m.yaw) * m.len / T; L.dvz = Math.cos(m.yaw) * m.len / T; L.godT = Math.max(L.godT || 0, 0.3);
  A.sendState(true);
}
// Z Người Nhện: bật lên trời, lơ lửng bắn tơ, rồi lao thẳng xuống (client tự bay)
function stormLeap(K) {
  const g = g0(), L = g.L;
  L.vy = Math.sqrt(2 * 24 * K.jump); L.grounded = false; L.hover = false; L.hangT = 0; L.climbT = 0; L.dashT = 0; L.rush = null;
  L.bpUntil = performance.now() + K.landAt + 300; // trong lúc dùng chiêu: không trèo tường
  const top = K.stormAt / 1000 - 0.05, dive = K.diveAt / 1000;
  A.addFx(new THREE.Group(), dive, (u) => { if (u * dive > top && !L.grounded && L.vy < 0) L.vy = 0; }); // lơ lửng trên cao khi bắn bão tơ
  A.later(dive, () => { if (g0() && g0().me.alive) { L.vy = -K.diveV; L.grounded = false; } });
}
// Z Người Nhện: hàng trăm sợi tơ bắn từ trên không xuống khắp vùng m.r m, lưới tơ phủ đất
function webStormFx(m, p, K) {
  const g = g0(), st = m.st, R = m.r, hand = new THREE.Vector3();
  p.fighter.playAnim('raise', st + 0.1);
  A.spName(m.x, m.y + 3.2, m.z, K); if (near(m.x, m.z, 60)) { A.sayLine(m.x, m.y + 3.9, m.z, K.say, K.c2); A.tone(300, 0.8, 'sawtooth', 0.05, 500); }
  A.groundRing(m.x, m.y, m.z, K.c2, R, st + 0.2);
  A.later(st * 0.6, () => p.fighter.playAnim('spin3', m.d - st * 0.6));
  const N = 110, mat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 });
  for (let i = 0; i < N; i++) A.later(st - 0.25 + (i / N) * 0.55, () => { // bắn liên tục trong 0,55 giây
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R, ex = m.x + Math.sin(a) * r, ez = m.z + Math.cos(a) * r;
    if (p.fighter.R) p.fighter.R.hand.getWorldPosition(hand); else { const P = posOf(p); hand.set(P.x, P.y + 1.5, P.z); }
    const geo = new THREE.BufferGeometry().setFromPoints([hand.clone(), new THREE.Vector3(ex, m.y + 0.05, ez)]), ln = new THREE.Line(geo, mat.clone()), life = 0.9 + Math.random() * 0.5;
    A.addFx(ln, life, (u) => { ln.material.opacity = 0.9 * (1 - u); });
    if (i % 4 === 0) A.burst(ex, m.y + 0.3, ez, '#ffffff', 3, 2, 0.4, 0.08, 2);
  });
  A.later(st, () => { webBlossomFx({ x: m.x, y: m.y, z: m.z, r: R, d: m.d - st + 2.2 }, p, K, true); if (near(m.x, m.z, 60)) A.noise(0.6, 0.2, 2400); });
}
// Z Người Nhện chạm đất: cú đấm nổ tơ – quả cầu trắng, sợi tơ văng toả, mặt đất nứt
function webStormLand(m, p, K) {
  const g = g0(); p.fighter.playAnim('smash', 0.5);
  A.boom(m.x, m.y + 0.6, m.z, m.r * 0.7, '#ffffff', 1); A.groundRing(m.x, m.y, m.z, '#ffffff', m.r, 0.5); A.groundRing(m.x, m.y, m.z, K.c2, m.r * 0.7, 0.4);
  groundCrack(m.x, m.y, m.z, m.r * 0.8, '#ffffff');
  const mat = basic('#ffffff', 0.9), grp = new THREE.Group();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1), mat); b.rotation.y = a; b.userData.a = a; grp.add(b); }
  grp.position.set(m.x, m.y + 0.6, m.z);
  A.addFx(grp, 0.5, (u) => { for (const b of grp.children) { const l = 0.5 + u * m.r; b.scale.z = l; b.position.set(Math.sin(b.userData.a) * l / 2, u * 0.6, Math.cos(b.userData.a) * l / 2); } mat.opacity = 0.9 * (1 - u); });
  for (let i = 0; i < 3; i++) A.later(i * 0.06, () => A.burst(m.x, m.y + 0.8, m.z, i % 2 ? K.c2 : '#ffffff', 30, 9, 0.6, 0.16, 1));
  impactStar(m.x, m.y + 0.9, m.z, p.yaw, 1.4);
  if (near(m.x, m.z, 60)) { A.sfx.smash(); A.noise(0.7, 0.35, 500); }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < m.r + 10) g.shake = Math.max(g.shake, 0.8);
}
// E Đội trưởng Mỹ: giơ cao khiên lao thẳng (mình tự lướt theo m.yaw, m.len trong m.d giây)
function capRam(m, p, K) {
  chargeFx(m, p, K);
  const wob = p.fighter.wobj; if (wob) { wob.visible = true; }
  const g = g0(); if (p !== g.me) return;
  const L = g.L, T = m.d; L.dashT = T; L.dvx = Math.sin(m.yaw) * m.len / T; L.dvz = Math.cos(m.yaw) * m.len / T; L.yaw = p.yaw = m.yaw;
  A.sendState(true);
}
// Z Đội trưởng Mỹ: hào quang Avengers, bật lên rồi ném khiên phát sáng xuống điểm (tx, tz)
function capNovaFx(m, p, K) {
  const g = g0(), ta = m.ta, d = m.d;
  p.fighter.playAnim('raise', ta * 0.6);
  A.later(ta * 0.55, () => p.fighter.playAnim('throw', 0.5));
  A.spName(m.x, m.y + 3.2, m.z, K); if (near(m.x, m.z, 70)) { A.sayLine(m.x, m.y + 3.9, m.z, K.say, '#ffd75a'); A.tone(260, 0.9, 'triangle', 0.07, 260); }
  A.groundRing(m.x, m.y, m.z, '#ffd75a', 3, 0.7); A.groundRing(m.tx, 0, m.tz, K.c, m.r, d + 0.1); A.groundRing(m.tx, 0, m.tz, '#ffffff', m.r * 0.5, d + 0.1);
  for (let i = 0; i < 5; i++) A.later(i * 0.08, () => { const P = posOf(p); A.burst(P.x, P.y + 1.2, P.z, i % 2 ? '#ffd75a' : K.c, 14, 4, 0.6, 0.14, -2); });
  A.later(ta, () => {
    const P = posOf(p), sh = buildWeapon('capshield'), grp = new THREE.Group(), wob = p.fighter.wobj;
    sh.rotation.set(Math.PI / 2, 0, 0); grp.add(sh);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), basic(K.c, 0.35, { blending: THREE.AdditiveBlending })); grp.add(glow);
    grp.scale.setScalar(1.6); if (wob) wob.visible = false;
    const x0 = P.x, y0 = P.y + 1.4, z0 = P.z, fl = Math.max(0.12, d - ta);
    A.addFx(grp, fl, (u) => {
      grp.position.set(x0 + (m.tx - x0) * u, y0 + (0.8 - y0) * u + Math.sin(u * Math.PI) * 1.2, z0 + (m.tz - z0) * u); grp.rotation.y += 0.6;
      glow.material.opacity = 0.25 + Math.random() * 0.2;
      A.burst(grp.position.x, grp.position.y, grp.position.z, Math.random() < 0.5 ? '#ffffff' : K.c, 2, 1.5, 0.35, 0.1, 0);
    });
    A.later(fl + 0.35, () => { if (wob) wob.visible = true; });
    if (near(x0, z0, 60)) A.noise(0.25, 0.2, 2400);
  });
}
// Z Đội trưởng Mỹ: khiên chạm đất – vụ nổ năng lượng xanh trắng, ngôi sao trắng loé trên mặt đất
function capNovaBoom(m, p, K) {
  const g = g0(), R = m.r;
  A.boom(m.x, 0.8, m.z, R * 0.55, '#ffffff', 1); A.boom(m.x, 0.6, m.z, R * 0.4, K.c, 0);
  A.groundRing(m.x, 0, m.z, K.c, R, 0.6); A.groundRing(m.x, 0, m.z, '#ffffff', R * 0.7, 0.5); A.groundRing(m.x, 0, m.z, '#c81e28', R * 0.45, 0.45);
  groundCrack(m.x, 0, m.z, R * 0.7, K.c);
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.4 : 1; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const star = new THREE.Mesh(new THREE.ShapeGeometry(sh), basic('#ffffff', 0.85, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  star.rotation.x = -Math.PI / 2;
  A.addFx(star, 0.7, (u) => { star.position.set(m.x, 0.08, m.z); star.scale.setScalar(0.5 + u * R * 0.55); star.rotation.z = u * 0.6; star.material.opacity = 0.85 * (1 - u); });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 6, 48), basic('#bfe0ff', 0.8, { blending: THREE.AdditiveBlending })); ring.rotation.x = Math.PI / 2;
  A.addFx(ring, 0.5, (u) => { ring.position.set(m.x, 0.5, m.z); ring.scale.setScalar(0.5 + u * R); ring.material.opacity = 0.8 * (1 - u); });
  for (let i = 0; i < 3; i++) A.later(i * 0.07, () => A.burst(m.x, 1, m.z, i === 1 ? '#ffffff' : K.c, 34, 10, 0.7, 0.18, 0));
  if (near(m.x, m.z, 70)) { A.sfx.smash(); A.noise(0.8, 0.35, 700); }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < R + 12) g.shake = Math.max(g.shake, 0.8);
}
// C Hulk: túm lấy đối thủ (tay giơ cao nhấc bổng), tới lúc thì quăng
function hulkGrab(m, p, K) {
  const g = g0();
  if (m.miss) { p.fighter.playAnim('punchR', 0.3); if (p === g.me) { g.L.cCd = Math.min(g.L.cCd, K.missCd); A.toast && A.toast('✋ Không túm được ai'); } return; }
  p.fighter.playAnim('raise', m.ta + 0.05);
  A.later(m.ta, () => p.fighter.playAnim('throw', 0.45));
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 3.4, m.z, K); A.sayLine(m.x, m.y + 4.1, m.z, 'GRAAAH!', K.c); A.noise(0.25, 0.2, 400); }
  const o = g.players.get(m.tg) || g.mobs.get(m.tg); if (!o) return;
  A.burst(o.x, (o.y || 0) + 1, o.z, K.c, 12, 4, 0.4, 0.12, 0);
  let last = null; // vệt bay của nạn nhân
  A.later(m.ta, () => A.addFx(new THREE.Group(), m.fl, () => { if (!last || Math.hypot(o.x - last.x, o.z - last.z) > 0.7) { A.burst(o.x, (o.y || 0) + 1, o.z, '#ffffff', 3, 2, 0.3, 0.1, 0); last = { x: o.x, z: o.z }; } }));
}
function hulkThrown(m, p, K) {
  const g = g0(); groundCrack(m.x, 0, m.z, m.r * 1.2, K.c); A.boom(m.x, 0.6, m.z, m.r * 0.6, '#a89a78', 0);
  A.groundRing(m.x, 0, m.z, K.c, m.r, 0.45); A.burst(m.x, 0.5, m.z, '#a89a78', 24, 7, 0.6, 0.18, 6);
  if (near(m.x, m.z)) { A.sfx.smash(); A.noise(0.45, 0.3, 500); }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 14) g.shake = Math.max(g.shake, 0.45);
}
// Z Hulk: tụ nộ phát sáng xanh, đất rung → đấm xuống đất, sóng hủy diệt lan rộng m.r m → cuồng nộ
function hulkQuakeFx(m, p, K) {
  const g = g0(), c = m.c, w = m.w, R = m.r;
  p.fighter.playAnim('scream', c); p.fighter.heroEye = { c: '#b8ff8a', until: g.t + c + m.d };
  A.spName(m.x, m.y + 3.6, m.z, K); if (near(m.x, m.z, 80)) { A.sayLine(m.x, m.y + 4.4, m.z, K.say, K.c); A.tone(60, c, 'sawtooth', 0.14, 80); A.noise(c, 0.25, 180); }
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 3.2, 20, 1, true), basic(K.c, 0.3, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  A.addFx(aura, c + 0.2, (u) => { const P = posOf(p); aura.position.set(P.x, P.y + 1.5, P.z); aura.rotation.y += 0.15; const k = 0.8 + u * 0.6 + Math.sin(u * 70) * 0.06; aura.scale.set(k, 1 + u * 0.3, k); aura.material.opacity = 0.2 + u * 0.3;
    if (Math.random() < 0.7) { const a = Math.random() * 6.28, r = 1 + Math.random() * 3; A.burst(P.x + Math.sin(a) * r, P.y + 0.1, P.z + Math.cos(a) * r, Math.random() < 0.5 ? '#a89a78' : K.c, 1, 2, 0.5, 0.12, -6); }
    if (Math.hypot(P.x - g.L.x, P.z - g.L.z) < R + 10) g.shake = Math.max(g.shake, 0.15 + u * 0.35); });
  A.groundRing(m.x, m.y, m.z, K.c, 3.5, c);
  A.later(c * 0.75, () => p.fighter.playAnim('smash', 0.55));
  A.later(c, () => {
    const P = posOf(p), x = P.x, y = P.y, z = P.z;
    A.boom(x, y + 0.6, z, 3.2, K.c, 1); impactStar(x, y + 0.5, z, p.yaw, 1.6); groundCrack(x, y, z, 5, K.c);
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 48), basic(K.c, 0.55, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); disc.rotation.x = -Math.PI / 2;
    A.addFx(disc, w + 0.25, (u) => { const k = Math.min(1, u * (w + 0.25) / w); disc.position.set(x, y + 0.08, z); disc.scale.setScalar(1 + k * R); disc.material.opacity = 0.55 * (1 - u); });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.6, 48, 1, true), basic('#d8ffb8', 0.45, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    A.addFx(wall, w, (u) => { wall.position.set(x, y + 0.8, z); wall.scale.set(1 + u * R, 1 - u * 0.5, 1 + u * R); wall.material.opacity = 0.45 * (1 - u * 0.8); });
    for (let i = 1; i <= 6; i++) A.later((i - 1) * w / 6, () => {
      const r = R * i / 6; groundCrack(x, y, z, r, K.c);
      for (let k = 0; k < 10; k++) { const a = Math.random() * 6.28; A.burst(x + Math.sin(a) * r, y + 0.3, z + Math.cos(a) * r, k % 3 ? '#a89a78' : K.c, 3, 5, 0.6, 0.18, 8); }
    });
    if (near(x, z, 90)) { A.sfx.smash(); A.noise(1.2, 0.4, 260); A.tone(45, 1.0, 'sine', 0.2, 30); }
    if (Math.hypot(x - g.L.x, z - g.L.z) < R + 25) g.shake = Math.max(g.shake, 1.2);
    rageOn(p, m.d, K);
  });
}
