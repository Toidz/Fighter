// Client cho nhóm nhân vật mới (Quan Vũ, Ichigo, Saitama, Deku, Jotaro, Viego, Đội trưởng Mỹ, Hulk, Người Nhện, Tanjiro, Zenitsu, Muzan, David, Yuta, Sanji Z) và sự kiện map Phố Neon / Trạm Không Gian.
// main.js gọi: initHeroes(api) · heroStart(game) / heroExit() · heroSpecialFx (Q/E) · heroTryC / heroCFx (C) · heroTryZ / heroZFx (Z) · heroMapEv (tin 'mapev').
import * as THREE from 'three';
import { Fighter, buildWeapon } from './character.js';
import { yjDragon } from './dragon.js';
import { buildRika } from './rika.js';
import { foxHead } from './aki.js';
import { sawJaws } from './sawjaw.js';
import { raven, smallCrow, featherBlade, sunSeal, crowFeather, moonWolf, moonShield, stormFang, corona } from './spirits.js';
import { M, G, put, toon, outlined, canvasTex } from './gfx.js';

const S = window.SHARED, C = S.C, SPS = S.SPECIALS;
export const HERO_IDS = new Set(['obrakhan', 'obrakhancore', 'orangegi', 'kaido', 'kaidodragon', 'moonblade', 'moonbladex', 'cook', 'strawhat', 'threeblade', 'gokussj4', 'gokuape', 'jiren', 'broly', 'gokublack', 'geto', 'quanvu', 'ichigo', 'saitama', 'deku', 'jotaro', 'viego', 'captain', 'hulk', 'spiderman', 'waterblade', 'copyninja', 'muzan', 'muzandemon', 'david', 'davidskel', 'yuta', 'jinwoo', 'chainsaw', 'chainsawdevil', 'sukuna', 'aki', 'akigun']);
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
  st.textContent = '#hxsky{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .35s}#hxdark{position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity .12s;background:radial-gradient(circle at 50% 56%,rgba(0,0,0,0) 0,rgba(0,0,0,.25) 12%,rgba(2,2,10,.96) 34%)}'
    + '#hxbanner{position:fixed;top:132px;left:50%;transform:translateX(-50%);z-index:6;pointer-events:none;font:800 22px system-ui;letter-spacing:1px;color:#fff;text-shadow:0 0 12px var(--c,#f00),0 2px 3px #000;opacity:0;transition:opacity .3s}';
  document.head.appendChild(st);
  for (const id of ['hxsky', 'hxdark', 'hxbanner']) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); }
}
function banner(text, color, sec) {
  const el = $('hxbanner'); el.textContent = text; el.style.setProperty('--c', color); el.style.opacity = '1';
  clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, sec * 1000);
}
export function heroStart(g) { g.grav = (S.MAPS[g.mapId] || {}).grav || 1; resetScreen(); }
export function heroExit() { resetScreen(); }
function resetScreen() { for (const h of rtList) clearTimeout(h); rtList.length = 0; mounts.clear(); souls.clear(); marks.clear(); curses.clear(); const c = A.canvas(); if (c) c.style.filter = ''; $('hxsky').style.opacity = '0'; $('hxdark').style.opacity = '0'; $('hxbanner').style.opacity = '0'; }
// hẹn giờ theo thời gian thực (hiệu ứng toàn màn hình phải khớp với server dù máy chậm); thoát trận thì huỷ hết
const rtList = [];
const rt = (sec, fn) => { const h = setTimeout(() => { rtList.splice(rtList.indexOf(h), 1); if (g0()) fn(); }, sec * 1000); rtList.push(h); };

// Saitama: mặt nghiêm túc trong sec giây (chiêu "nghiêm túc"), xong trở lại mặt chán đời
function serious(p, sec) {
  const f = p && p.fighter; if (!f || !f.setExpr || p.profile.outfit !== 'saitama') return;
  f.setExpr('saitama_s'); const until = f.seriousUntil = performance.now() + sec * 1000;
  rt(sec, () => { if (f.seriousUntil === until) f.setExpr(null); });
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
// ngọn khí bao quanh người (lớp ngoài co, lớp trong ci phát sáng) trong sec giây; live() sai thì tắt
function reiFlame(p, sec, co, ci, oo, oi, s, live) {
  const grp = new THREE.Group();
  const layer = (w, h, c, o, add) => { const pts = [[0.3, 0], [0.66, 0.35], [0.78, 0.95], [0.62, 1.6], [0.38, 2.15], [0.12, 2.6], [0, 2.85]].map(([x, y]) => new THREE.Vector2(x * w * s, y * h * s)); const o2 = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), basic(c, o, { side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); grp.add(o2); return o2; };
  const outer = layer(1.05, 1.05, co, oo), inner = layer(0.8, 0.92, ci, oi, true);
  A.addFx(grp, sec, (u) => {
    const on = live() && p.alive && p.fighter.group.visible; grp.visible = on; if (!on) return;
    const t = u * sec, P = posOf(p), fade = Math.min(1, t / 0.2, (sec - t) / 0.25), k = 1 + Math.sin(t * 22) * 0.06;
    grp.position.set(P.x, P.y || 0, P.z); grp.rotation.y = t * 6; grp.scale.set(k, 1 + Math.sin(t * 17) * 0.08, k);
    outer.material.opacity = (oo + Math.sin(t * 30) * oo * 0.25) * fade; inner.material.opacity = (oi + Math.sin(t * 26 + 1) * oi * 0.4) * fade;
    if (Math.random() < 0.35) { const a = Math.random() * 6.28, r = (0.45 + Math.random() * 0.25) * s; A.burst(P.x + Math.sin(a) * r, (P.y || 0) + 0.2 + Math.random() * 1.9, P.z + Math.cos(a) * r, Math.random() < 0.4 ? ci : co, 1, 1.2, 0.5, 0.08, -5); } // khói bốc quanh viền, không che mặt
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
// Một bộ điều khiển chạy theo chế độ: 'ora' lao lên trước đấm liên hoàn (Q) · 'breaker' dồn lực vào nắm đấm rồi vọt lên đấm (E) ·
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
  if (mode === 'breaker') s.f.playAnim('superpunch', o.wind / 0.45); // cú đấm bung ra đúng lúc hết o.wind giây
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
  else if (m === 'breaker') { const k = Math.max(0, Math.min(1, (s.t - s.o.wind * 0.8) / 0.12)); fwd = -0.2 + k * 1.7; side = 0.75 - k * 0.3; up = 0.3; }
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
// ngôi sao 5 cánh dựng đứng (mặt quay theo yaw): viền rỗng (hole > 0) hoặc đặc, bán kính 1
const star5 = (hole) => { const pts = (k) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.45 : 1) * k; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }), s = new THREE.Shape(pts(1)); if (hole) s.holes.push(new THREE.Path(pts(hole))); return new THREE.ShapeGeometry(s); };
const SB = {};
function starWave(big) { // sóng xung kích: viền sao vàng dày, viền trắng trong, quầng tím; userData.fade(k): độ đậm
  if (!SB.rim) Object.assign(SB, { rim: star5(0.74), mid: star5(0.86), full: star5(0) });
  const grp = new THREE.Group(), mats = [], mk = (geo, c, o, k, z, ex) => { const mt = basic(c, o, { side: THREE.DoubleSide, ...ex }), q = new THREE.Mesh(geo, mt); q.scale.setScalar(k); q.position.z = z; mats.push([mt, o]); grp.add(q); }, glow = { blending: THREE.AdditiveBlending };
  mk(SB.rim, '#ffc21e', 0.95, 1, 0); mk(SB.mid, '#ffffff', 0.95, 0.8, 0.05);
  if (big) { mk(SB.full, '#8a4aff', 0.3, 1.12, -0.05); mk(SB.rim, '#b48aff', 0.7, 1.3, -0.35, glow); mk(SB.rim, '#7a5aff', 0.45, 1.5, -0.8, glow); }
  grp.userData.fade = (k) => mats.forEach(([m, o]) => { m.opacity = o * k; });
  return grp;
}
function starStamp(x, y, z, yaw, r0, r1, life) { // một viền sao nở ra tại chỗ rồi tan
  const q = starWave(false); q.position.set(x, y, z); q.rotation.y = yaw;
  A.addFx(q, life, (u) => { q.scale.setScalar(r0 + (r1 - r0) * (1 - (1 - u) * (1 - u))); q.userData.fade((1 - u) * 0.8); });
}
// Jotaro E – Star Breaker: năng lượng tụ vào nắm đấm Star Platinum m.d giây, rồi cú đấm phóng sóng hình sao đi m.len m trong m.fly giây
function starBreakerFx(m, p, K) {
  const g = g0(), d = m.d, yw = m.yaw, sx = Math.sin(yw), sz = Math.cos(yw), rx = -sz, rz = sx, x = m.x, y = m.y, z = m.z, cy = y + 2.1;
  standFx(p, d + 0.6, 'breaker', { wind: d });
  A.spName(x, y + 3.6, z, K);
  // tụ lực: các hạt sáng hút vào nắm đấm, ngôi sao nhỏ lớn dần
  const fx = x - sx * 0.1 + rx * 1.35, fy = y + 1.9, fz = z - sz * 0.1 + rz * 1.35, core = starWave(false), dots = new THREE.Group(), dg = new THREE.SphereGeometry(0.07, 6, 5), seeds = Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, h = Math.sin(i * 1.7), q = new THREE.Mesh(dg, basic(i % 3 ? '#ffd24a' : '#ffffff', 0.95)); dots.add(q); return { q, x: Math.sin(a) * 2.4, y: h * 1.6, z: Math.cos(a) * 2.4, s: (i % 6) / 6 }; });
  dots.position.set(fx, fy, fz);
  A.addFx(dots, d, (u) => { for (const s of seeds) { const k = 1 - ((u * 2 + s.s) % 1); s.q.position.set(s.x * k, s.y * k, s.z * k); s.q.material.opacity = 1 - k * 0.7; } if (u >= 1) dg.dispose(); });
  A.addFx(core, d, (u) => { core.position.set(fx, fy, fz); core.rotation.set(0, yw, u * 5); core.scale.setScalar(0.12 + u * u * 0.6); core.userData.fade(1); });
  if (near(x, z)) A.tone(180, d, 'sawtooth', 0.06, 700);
  A.later(d, () => {
    if (!p.alive) return;
    const L = m.len, F = m.fly, px = x + sx * 1.4, pz = z + sz * 1.4;
    fistGhost(px, y + 1.6, pz, yw, 4, 0.4); impactStar(px, y + 1.6, pz, yw, 2.4); A.boom(px, y + 1.4, pz, 1.8, '#ffd24a', 0);
    starStamp(px, cy, pz, yw, 0.6, 3.4, 0.45); A.groundRing(x, y, z, K.c, 3.5, 0.4);
    if (near(x, z, 60)) { oraText(x, y + 3.4, z, 'ORAAA!'); A.sfx.smash(); A.noise(0.5, 0.4, 1100); }
    if (p === g.me) g.shake = Math.max(g.shake, 0.6);
    // sóng hình sao lao đi, để lại chuỗi viền sao và bụi đất hai bên
    const wave = starWave(true), T = F + 0.22; let next = 2.5;
    A.addFx(wave, T, (u) => {
      const t = u * T, k = Math.min(1, t / F), a = 1.2 + (Math.max(1.5, L) - 1.2) * k, end = Math.max(0, (t - F) / 0.22);
      wave.position.set(x + sx * a, cy, z + sz * a); wave.rotation.y = yw; wave.scale.setScalar((1.1 + (K.w - 1.1) * Math.min(1, k * 2.5)) * (1 + end * 0.6)); wave.userData.fade(1 - end);
      while (next < a) { const qx = x + sx * next, qz = z + sz * next; starStamp(qx, cy, qz, yw, K.w * 0.7, K.w * 1.15, 0.5); for (const s of [-1, 1]) A.burst(qx + rx * s * 1.4, y + 0.2, qz + rz * s * 1.4, s > 0 ? '#d8c8a8' : '#c8a0ff', 6, 5, 0.5, 0.15, 4); next += 3; }
    });
    // vệt gió xé không khí
    const wind = new THREE.Group(), wg = new THREE.CylinderGeometry(0.03, 0.03, 1, 5), wm = basic('#ffffff', 0.7);
    for (let i = 0; i < 12; i++) { const a = i * 0.524, r = 1 + (i % 3) * 0.6, q = new THREE.Mesh(wg, wm); q.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); q.rotation.x = Math.PI / 2; wind.add(q); }
    A.addFx(wind, F + 0.2, (u) => { const a = L * Math.min(1, u * 1.2), l = Math.max(0.5, a * 0.45); wind.position.set(x + sx * (a - l / 2), cy, z + sz * (a - l / 2)); wind.rotation.y = yw; wind.children.forEach((q) => { q.scale.y = l; }); wm.opacity = 0.7 * (1 - u); if (u >= 1) wg.dispose(); });
    A.later(F, () => { const ex = x + sx * L, ez = z + sz * L; starStamp(ex, cy, ez, yw, K.w, K.w * 2, 0.5); A.burst(ex, cy, ez, '#ffd24a', 24, 9, 0.5, 0.16, 0); A.groundRing(ex, y, ez, K.c2, 4, 0.45); });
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
  if (tgt && K.kind !== 'webstrike') A.later(0.12, () => { A.groundRing(tgt.x, tgt.y || 0, tgt.z, K.c2, 1.3, K.root / 1000); A.burst(tgt.x, (tgt.y || 0) + 1, tgt.z, K.c2, 14, 4, 0.5, 0.12, 0); A.burst(tgt.x, (tgt.y || 0) + 1, tgt.z, '#0e1a10', 10, 3, 0.5, 0.12, 0); });
  if (m.wall) A.later(0.12, () => A.burst(fixed.x, m.y + 1.2, fixed.z, '#a89a78', 10, 4, 0.5, 0.14, 2));
  if (p !== g.me) return;
  const L = g.L;
  if (m.miss) L[m.r ? 'rCd' : 'spCd'] = Math.min(L[m.r ? 'rCd' : 'spCd'], K.missCd);
  if (m.zip) A.later(m.zat || 0.1, () => { if (!p.alive) return; const T = 0.26, dx = m.zx - L.x, dz = m.zz - L.z; L.dashT = T; L.dvx = dx / T; L.dvz = dz / T; L.yaw = p.yaw = Math.atan2(dx, dz); A.sendState(true); });
}

/* ------------------------------------------------------------ Q / E: thêm hiệu ứng (sau phần chung của main.js) */
export function heroSpecialFx(m, p, K) {
  if (newSpecialFx(m, p, K)) return; // Tanjiro · Muzan · David · Deku Q
  const o = m.o, x = m.x, y = m.y, z = m.z, yaw = m.yaw;
  if (o === 'aki') { if (m.r) akiRushFx(m, p, K); else konFx(m, p, K); return; }
  if (o === 'akigun') { if (m.r) gunMissileFx(m, p, K); else bulletStormFx(m, p, K); return; }
  if (o === 'quanvu') {
    if (!m.r) { // Thanh Long hoành tảo: rồng xanh cuộn quanh lưỡi đao
      const d = K.delay / 1000;
      for (let i = 0; i < 3; i++) A.later(d * 0.5 + i * 0.06, () => { A.crescent(x, y, z, yaw + i * 2.1, i === 1 ? '#eafff4' : K.c, K.rad, 330, (i - 1) * 0.25, 0.4, 0.9 + i * 0.2); });
      A.later(d, () => { A.groundRing(x, y, z, K.c, K.rad, 0.5); A.burst(x, y + 1, z, K.c, 26, 7, 0.6, 0.16, 0); A.burst(x, y + 0.4, z, '#ffffff', 12, 5, 0.4, 0.1, 2); });
    } else if (!p.horse) rideHorse(p, 0.75); // Xích Thố xung phong (đang cưỡi sẵn thì dùng luôn con ngựa đó)
  } else if (o === 'saitama') {
    if (m.r) { serious(p, K.dur); sideHops(p, K.dur); if (near(x, z)) A.noise(0.2, 0.2, 2200); }
  } else if (o === 'deku') {
    if (m.r) whipFx(m, p, K); // Q St. Louis Smash: dekuSmashDash (newSpecialFx)
  } else if (o === 'jotaro') {
    if (!m.r) { // ORA Rush: Stand lao lên trước, đấm liên hoàn m.d giây
      const d = m.d || K.dur / 1000;
      standFx(p, d + 0.45, 'ora', { dur: d, every: m.every || K.every / 1000, lunge: K.lunge, len: K.len, arc: K.arc });
      if (near(x, z)) { oraText(x, y + 3.1, z, 'ORA ORA ORA!'); A.tone(160, 0.25, 'sawtooth', 0.06, 220); }
    } else starBreakerFx(m, p, K);
  } else if (o === 'captain') {
    if (!m.r) shieldThrow(m, p, K); else capRam(m, p, K);
  } else if (o === 'hulk') {
    if (!m.r) clapFx(m, p, K); else gammaLeapFx(m, p, K);
  } else if (o === 'spiderman') {
    if (!m.r) webStrikeFx(m, p, K); else webSwing(m, p, K);
  } else if (o === 'viego') {
    if (!m.r) A.later(K.delay / 1000, () => viegoStab(p, K));
    else viegoDragon(m, p, K);
  }
}

/* ------------------------------------------------------------ C */
export function heroTryC(K) {
  { const r = newTryC(K); if (r !== undefined) return r; }
  const g = g0(), L = g.L, me = g.me;
  if (K.kind === 'skywalk') { // Sanji C: đạp không khí bay lên, K.charges lượt liên tiếp rồi mới hồi chiêu
    if (L.stunT > 0 || L.freezeT > 0 || L.rootT > 0 || L.chargeT > 0 || L.rush || (L.cGap || 0) > 0) return true;
    if (!(L.cCh > 0)) L.cCh = K.charges;
    L.cCh--; L.cGap = K.gap / 1000; if (L.cCh <= 0) L.cCd = g.demo ? 1.2 : K.cd;
    if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
    L.vy = K.jump; L.grounded = false; L.airJ = 0; L.hover = false; L.climbT = 0; L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
    A.sendState(true); A.send({ t: 'spc', y: +A.camYaw().toFixed(3) }); A.updateHud();
    return true;
  }
  if (K.kind === 'dashkick') { // Akaza C: lấy đà K.wind ms, lướt tới đá, K.charges lượt liên tiếp (client tự lướt, server tính trúng đòn)
    if (L.stunT > 0 || L.freezeT > 0 || L.rootT > 0 || L.chargeT > 0 || L.rush || (L.cGap || 0) > 0) return true;
    if (!(L.cCh > 0)) L.cCh = K.charges;
    L.cCh--; L.cGap = K.gap / 1000; if (L.cCh <= 0) L.cCd = g.demo ? 1.2 : K.cd;
    if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
    L.chargeT = K.wind / 1000 + 0.02; L.vx = L.vz = 0; L.dashT = 0; L.yaw = me.yaw = A.camYaw(); L.aimT = 1; L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
    A.sendState(true); A.send({ t: 'spc', y: +L.yaw.toFixed(3) }); A.updateHud();
    A.later(K.wind / 1000, () => { // hết lấy đà: ngắm lại theo hướng nhìn rồi lướt
      if (g !== g0() || !me.alive || L.stunT > 0 || L.freezeT > 0 || L.rootT > 0) return;
      let yaw = A.camYaw(), best = null, bd = K.len + 1.5; const fx = Math.sin(yaw), fz = Math.cos(yaw);
      for (const o of [...g.players.values(), ...g.mobs.values()]) { if (!A.isFoe(o) || o.k === 'tower') continue; const dx = o.x - L.x, dz = o.z - L.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > 0.62 && d < bd) { bd = d; best = o; } }
      if (best) yaw = Math.atan2(best.x - L.x, best.z - L.z);
      let len = S.lineLen(g.map, L.x, L.z, yaw, K.len); if (best) len = Math.min(len, Math.max(0, bd - 1.1));
      const T = K.time / 1000; L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T; L.yaw = me.yaw = yaw; L.aimT = 0.6;
    });
    return true;
  }
  if (K.kind === 'spidersense' || K.kind === 'aegis' || K.kind === 'gammarage') { // Người Nhện giác quan · Đội trưởng Mỹ dựng khiên · Hulk cuồng nộ
    if (!K.anyCc && (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush)) return true;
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
  if (newCFx(m, p, K)) return true;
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
  if (m.k === 'gunbarrage') { barrageFx(m, p, SPS.akigun.kc); return true; }
  if (m.k === 'gmfire' || m.k === 'gmlock' || m.k === 'gmboom' || m.k === 'gmoff') { missileMsg(m, p); return true; }
  if (m.k === 'hsenseon') { (K.say ? futureSightFx : senseFx)(p, m.d || K.dur, K); if (p === g0().me) banner(K.say || '🕷️ Giác quan nhện: tự né ' + K.n + ' đòn trong ' + K.dur + ' giây', K.ui, 2); return true; }
  if (m.k === 'hsdodge') { senseDodge(m, p); return true; }
  if (m.k === 'hdwind') { akazaWind(m, p, K); return true; } // Akaza C: lấy đà
  if (m.k === 'hdkick') { akazaKick(m, p, K); return true; } // … rồi lướt tới đá
  if (m.k === 'gsland') { gammaLandFx(m, p, K); return true; }
  if (m.k === 'grage') { if (isMe(p)) { const L = g0().L; L.stunT = L.freezeT = L.rootT = L.slowT = L.silT = 0; } rageOn(p, m.d, K); if (near(m.x, m.z)) A.spName(m.x, m.y + 3.6, m.z, K); return true; }
  if (m.k === 'hkick') { p.fighter.playAnim('kick', 0.35); const ty = (m.ty || 0) + 1.1; impactStar(m.tx, ty, m.tz, m.yaw, 0.8); A.burst(m.tx, ty, m.tz, '#ff3a3a', 12, 6, 0.3, 0.1, 0); if (near(m.tx, m.tz)) { A.sfx.swing(); A.noise(0.1, 0.3, 1600); } return true; }
  if (m.k === 'hdragon') { dragonStrike(m, p); return true; } // Viego E tới nơi
  if (K.kind === 'lsshield' && p.profile.outfit === 'jotaro') { // kéo vành mũ (sau động tác chung của giáp), Star Platinum khoanh tay chắn trước mặt
    standFx(p, m.d || K.dur, 'guard');
    A.later(0.02, () => p.fighter.playAnim('captip', 0.9));
  }
  return false; // vẫn chạy hiệu ứng giáp chung
}

/* ------------------------------------------------------------ Z */
export function heroTryZ(K) {
  { const r = newTryZ(K); if (r !== undefined) return r; }
  const g = g0(), L = g.L, me = g.me;
  if (K.kind === 'fiveslash' || K.kind === 'odmstorm' || K.kind === 'spiderassault') {
    const any = [...g.players.values(), ...g.mobs.values()].some((o) => A.isFoe(o) && o.k !== 'tower' && Math.hypot(o.x - L.x, o.z - L.z) < K.rad);
    if (!any) { A.toast('⚔️ Không có kẻ địch trong ' + K.rad + ' m'); return true; }
  }
  const zOk = !L.veh && (L.zCd || 0) <= 0 && !(L.stunT > 0) && !(L.freezeT > 0);
  if (K.kind === 'capnova' && zOk) { L.vy = Math.sqrt(2 * 24 * K.jump); L.grounded = false; L.hover = false; L.climbT = 0; L.dashT = 0; L.rush = null; } // Đội trưởng Mỹ Z: bật lên
  if (K.kind === 'viegoslam' && !L.veh && (L.zCd || 0) <= 0 && !(L.stunT > 0) && !(L.freezeT > 0)) viegoLeap(K); // Viego Z: nhảy vồ tới mục tiêu
  if (K.kind === 'zbeam') { if (L.chargeT > 0) return true; L.chargeT = K.charge / 1000 + 0.05; L.aimT = 1; L.blocking = false; me.flags &= ~C.F_BLOCK; }
  return false;
}
export function heroZFx(m, p, K) {
  if (newZFx(m, p, K)) return true;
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
  if (m.k === 'capnova') { capNovaFx(m, p, K); return true; }
  if (m.k === 'capnovaboom') { capNovaBoom(m, p, K); return true; }
  if (m.k === 'viegoslam') { p.fighter.playAnim('jumpslash', m.d + 0.25); A.spName(x, y + 2.9, z, K); if (near(x, z)) { A.sayLine(x, y + 3.6, z, K.say, K.c); A.tone(140, m.d, 'sawtooth', 0.06, 300); } return true; }
  if (m.k === 'viegoland') { p.fighter.playAnim('smash', 0.45); swordStab(x, y, z, K.c); groundCrack(x, y, z, m.r, K.c); if (p === g.me) g.shake = Math.max(g.shake, 0.45); if (near(x, z)) { A.sfx.smash(); A.noise(0.4, 0.3, 700); } return true; }
  if (m.k === 'timestop') {
    standFx(p, 1.4, 'pose'); A.spName(x, y + 2.9, z, K);
    if (p === g.me) { g.L.buffT = m.d; g.L.buffK = { atk: K.atk, label: '⏸️ The World' }; A.updateHud(); }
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
    if (m.fm === 'kdragon') { kdDragonOn(m, p); return; } // Kaido hoá rồng
    setPossess(p, m.prof);
    if (m.hp) p.hp = m.hp; if (m.mh) p.mh = m.mh;
    if (m.fm) { formOn(m, p); return; } // Muzan dạng quỷ · David Cyberskeleton
    const P = posOf(p); A.burst(P.x, P.y + 1, P.z, '#3affc8', 30, 6, 0.7, 0.14, -2); A.burst(P.x, P.y + 1, P.z, '#0e1a16', 20, 5, 0.7, 0.14, -2); A.groundRing(P.x, P.y, P.z, '#3affc8', 3, 0.6);
    possAura(p, m.d);
    if (p === g.me) { const L = g.L; L.spCd = L.rCd = L.cCd = L.zCd = 0; A.updateHud(); const nm = (S.OUTFITS.find((o) => o.id === m.o) || {}).name || m.o; banner('👑 Nhập xác ' + nm + ' trong ' + m.d + ' giây: Q / E / C là chiêu của nó, Z sẵn sàng', '#3affc8', 3.5); }
    if (near(P.x, P.z)) A.noise(0.4, 0.25, 900);
  } else if (m.t === 'possend') {
    if (m.fm === 'kdragon') { kdDragonOff(p); return; }
    if (m.mh) { p.mh = m.mh; p.hp = m.hp; }
    if (m.fm) { if (p.baseProfile) setPossess(p, null); formOff(m, p); return; }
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
  if (prof && !S.OUTFITS_ALL.some((o) => o.id === prof.outfit)) look.bossLook = prof.outfit; // dạng biến hình (muzandemon, davidskel): không có trong OUTFITS nên dựng qua bossLook
  const old = p.fighter, f = new Fighter(look);
  f.group.position.copy(old.group.position); f.group.rotation.copy(old.group.rotation); f.group.visible = old.group.visible;
  if (old.ring && f.ring) f.ring.material = old.ring.material;
  if (old.wkey && old.wkey !== f.wkey) f.equip(old.wkey);
  if (old.group.parent) { old.group.parent.add(f.group); old.group.parent.remove(old.group); }
  p.fighter = f;
  p.profile = prof && SPS[prof.outfit] && prof.outfit !== 'viego' ? look : base;
  if (!prof) { p.baseProfile = null; if (p.bare && f.setBare) f.setBare(true); }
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
/* ------------------------------------------------------------ Aki Hayakawa */
// hai hàm răng sáng (rộng W) khép sập vào nhau tại (x, y, z), mặt quay theo yaw: loé lên lúc cắn trúng rồi vỡ tan
const fangGeo = () => { const g = new THREE.ConeGeometry(0.5, 1, 5); g.translate(0, 0.5, 0); return g; };
function fangBite(x, y, z, yaw, W, c, life = 0.55) {
  const grp = new THREE.Group(), up = new THREE.Group(), lo = new THREE.Group(), m1 = basic('#fffaf0', 0.95, { depthTest: false }), m2 = basic(c, 0.55, { depthTest: false, blending: THREE.AdditiveBlending }), g = fangGeo(), N = 9;
  for (const [par, s] of [[up, -1], [lo, 1]]) for (let i = 0; i < N; i++) {
    const u = i / (N - 1) * 2 - 1, h = W * (Math.abs(u) > 0.4 && Math.abs(u) < 0.6 ? 0.42 : 0.24) * (1 - u * u * 0.35), px = u * W / 2, py = -s * u * u * W * 0.16;
    for (const [mat, k] of [[m2, 1.45], [m1, 1]]) { const q = new THREE.Mesh(g, mat); q.renderOrder = k > 1 ? 7 : 8; q.position.set(px, py, -u * u * W * 0.45 /* cong như hàm răng */); q.scale.set(W * 0.1 * k, h * k * s, W * 0.1 * k); par.add(q); }
  }
  grp.add(up, lo); grp.position.set(x, y, z); grp.rotation.y = yaw;
  A.addFx(grp, life, (u) => { const T = u * life, k = Math.min(1, T / 0.09), e = k * k, gap = W * 0.42 * (1 - e) + W * 0.02 * Math.sin(T * 70) * (1 - u); up.position.y = gap + W * 0.12; lo.position.y = -gap - W * 0.12; const f = u < 0.55 ? 1 : (1 - u) / 0.45; m1.opacity = 0.95 * f; m2.opacity = 0.55 * f; });
}
// Q Kon: đầu Quỷ Cáo khổng lồ (dài ~17 m) lao NGANG từ bên hông vào chỗ kẻ địch (thấy rõ mặt), ngửa cổ há miệng, đớp sập rồi nhai thêm hai nhát
function konFx(m, p, K) {
  const d = K.delay / 1000, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), sx = -fz, sz = fx, { group, jaw } = foxHead(), life = d + 1.25, reach = K.len * 0.6, SC = 5.7, y0 = m.y || 0; // sx, sz: bên phải Aki
  const bx = m.x + fx * reach, bz = m.z + fz * reach, face = Math.atan2(-sx, -sz) - 0.25; group.rotation.order = 'YXZ';
  p.fighter.playAnim('raise', d + 0.3);
  const bites = [[d, 1], [d + 0.32, 0.5], [d + 0.58, 0.38]]; // [lúc ngậm, độ há trước đó]
  A.addFx(group, life, (u) => {
    const T = u * life, a = Math.min(1, T / d), e = 1 - Math.pow(1 - a, 3), back = T > d + 0.85 ? (T - d - 0.85) / 0.4 : 0;
    let open = 0; for (const [t, k] of bites) { const q = t - T; if (q > 0 && q < (k === 1 ? d : 0.24)) open = Math.max(open, k * Math.min(1, q / 0.07) * (k === 1 ? Math.min(1, T / (d * 0.45)) : Math.min(1, (0.24 - q) / 0.12))); }
    const side = 5 + 15 * (1 - e) + back * 5, s = SC * (0.45 + 0.55 * e) * (1 - back * back);
    group.position.set(bx + sx * side, y0 + 2.7 + open * 2.6 - back * 3, bz + sz * side); group.scale.setScalar(Math.max(0.01, s)); group.rotation.y = face; group.rotation.x = -open * 0.42 + (T > d && T < d + 0.12 ? 0.1 : 0);
    jaw.rotation.x = open * 1.05;
  });
  for (let i = 0; i < 5; i++) A.later((i * d) / 5, () => { const q = 18 - i * 3; A.burst(bx + sx * q, y0 + 1.5 + Math.random() * 3, bz + sz * q, i % 2 ? '#c8c8d0' : '#ff8a4a', 14, 5, 0.7, 0.3, -1); });
  A.groundRing(bx, y0, bz, K.c, K.len * 0.45, d); // vùng sắp bị cắn
  bites.forEach(([t, k], i) => A.later(t, () => {
    const hx = bx, hy = y0 + 2.1, hz = bz; fangBite(hx, hy, hz, m.yaw + Math.PI, i ? 5.5 : 9, K.c, i ? 0.35 : 0.6);
    A.burst(hx, hy, hz, '#d81e2a', i ? 16 : 40, i ? 7 : 12, 0.6, 0.2, 7); A.burst(hx, hy, hz, '#ffffff', i ? 8 : 20, 8, 0.35, 0.14, 0);
    if (!i) { impactStar(hx, hy, hz, m.yaw, 4.5); A.groundRing(hx, y0, hz, K.c, 7, 0.5); groundCrack(hx, y0, hz, 5, K.c); A.burst(hx, y0 + 0.3, hz, '#8a7a6a', 26, 9, 0.8, 0.28, 6); }
    if (near(hx, hz, 60)) { A.sfx.smash(); A.noise(0.09, 0.3, 3200); if (!i) A.sfx.roar(); } shakeNear(hx, hz, 40, i ? 0.3 : 0.8);
  }));
  if (near(m.x, m.z)) A.sayLine(m.x, y0 + 3.1, m.z, 'KON!', K.c);
}
// E Curse Nail: tra kiếm vào vỏ lướt tới, loé sáng rút kiếm, đâm 6 nhát (mỗi nhát một vệt kiếm đỏ xuyên người địch), nhát cuối đóng chiếc đinh nguyền
const stabGeo = () => { const g = new THREE.ConeGeometry(0.5, 1, 6); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5); return g; }; // mũi hướng +z, gốc ở chuôi
function akiRushFx(m, p, K) {
  const f = p.fighter, D = K.dash / 1000, at = D + K.draw / 1000, y = m.y || 0, w = f.wobj, live = () => p.alive && p.fighter === f, col = K.c;
  if (!isMe(p)) { const x0 = m.x, z0 = m.z; A.addFx(new THREE.Group(), D, (u) => { if (!live()) return; p.x = p.tx = x0 + (m.x2 - x0) * u; p.z = p.tz = z0 + (m.z2 - z0) * u; }); }
  // kiếm nằm trong vỏ lúc lướt
  if (w) { const s0 = w.userData.s0 || (w.userData.s0 = w.scale.clone()); w.scale.setScalar(0.001); A.later(D + 0.06, () => w.scale.copy(s0)); }
  f.playAnim('dashslash', D + 0.1);
  for (let i = 0; i < 5; i++) A.later((i * D) / 5, () => { const u = i / 5; A.afterimage(p, m.x + (m.x2 - m.x) * u, y, m.z + (m.z2 - m.z) * u, m.yaw, i % 2 ? col : '#1d2540'); });
  A.burst(m.x, y + 0.3, m.z, '#c8c8d0', 16, 5, 0.4, 0.16, 2); if (near(m.x, m.z)) A.sfx.dash();
  A.later(D, () => { // rút kiếm
    if (!live()) return; f.playAnim('iaicharge', K.draw / 1000); const P = posOf(p), yw = m.yaw;
    A.later(K.draw / 2400, () => { if (!live()) return; A.crescent(P.x, P.y || 0, P.z, yw, '#ffffff', 2.4, 150, 0.35, 0.26, 1.05); A.crescent(P.x, P.y || 0, P.z, yw, col, 2.9, 130, 0.35, 0.3, 1.0); impactStar(P.x + Math.sin(yw) * 0.7, (P.y || 0) + 1.1, P.z + Math.cos(yw) * 0.7, yw, 0.9); if (near(P.x, P.z)) { A.sfx.swing(); A.tone(2200, 0.22, 'sine', 0.09, 900); } });
  });
  const tgt = () => { const o = g0().players.get(m.tg) || g0().mobs.get(m.tg), P = posOf(p), Q = o && posOf(o); return Q && Math.hypot(Q.x - P.x, Q.z - P.z) < 6 ? [Q.x, (Q.y || 0), Q.z] : [P.x + Math.sin(yawOf(p)) * 1.8, P.y || 0, P.z + Math.cos(yawOf(p)) * 1.8]; };
  for (let i = 0; i < K.n; i++) A.later(at + (i * K.every) / 1000, () => {
    if (!live()) return; const last = i === K.n - 1, P = posOf(p), [tx, ty, tz] = tgt(), yw = Math.atan2(tx - P.x, tz - P.z), off = last ? 0 : (i % 2 ? 0.3 : -0.3), h = last ? 1.15 : 0.75 + ((i * 5) % 4) * 0.2, L = last ? 6 : 4.2;
    f.playAnim('thrust', last ? 0.42 : K.every / 1000 + 0.03); if (f.atk) f.atk.t = f.atk.dur * 0.32; // vào thẳng nhịp đâm
    const sx = P.x + Math.cos(yw) * off, sz = P.z - Math.sin(yw) * off, yy = Math.atan2(tx - sx, tz - sz), g = stabGeo(), grp = new THREE.Group();
    const ms = [[0.5, col, 0.55, ADD2], [0.22, '#ffffff', 0.95, {}]].map(([r, c, o, e]) => { const q = new THREE.Mesh(g, basic(c, o, e)); q.scale.set(r * (last ? 1.8 : 1), r * (last ? 1.8 : 1), 1); grp.add(q); return [q, o]; });
    grp.position.set(sx + Math.sin(yy) * 0.5, (P.y || 0) + h, sz + Math.cos(yy) * 0.5); grp.rotation.y = yy;
    A.addFx(grp, last ? 0.34 : 0.17, (u) => { grp.scale.z = L * Math.min(1, u * 4); for (const [q, o] of ms) { q.material.opacity = o * (1 - u * u); } });
    A.burst(tx, ty + h, tz, '#d81e2a', last ? 36 : 12, last ? 9 : 5, 0.45, 0.14, 7); A.burst(tx, ty + h, tz, '#ffffff', 6, 5, 0.2, 0.1, 0); impactStar(tx, ty + h, tz, yw, last ? 1.8 : 0.7);
    if (near(tx, tz)) { A.sfx.swing(); A.noise(0.05, 0.16, 3600); A.tone(320 + i * 60, 0.07, 'square', 0.05, -120); }
    if (!last) return;
    const nail = nailMesh(3.4, basic('#3a0410', 0.9)); nail.rotation.x = Math.PI; A.addFx(nail, 0.6, (u) => nail.position.set(tx, ty + 1.5 + Math.max(0, 1 - u * 4) * 3, tz));
    A.groundRing(tx, ty, tz, col, 3.2, 0.5); groundCrack(tx, ty, tz, 2, col); shockRing(tx, ty + 1.15, tz, yw, 0.9, col, 0.4); if (near(tx, tz)) A.sfx.smash(); shakeNear(tx, tz, 25, 0.45);
  });
}
function nailMesh(len, mat) {
  const g = new THREE.Group(), add = (geo, y) => { const q = new THREE.Mesh(geo, mat); q.position.y = y; g.add(q); };
  add(new THREE.ConeGeometry(len * 0.055, len * 0.75, 6), 0); add(new THREE.CylinderGeometry(len * 0.13, len * 0.13, len * 0.07, 8), -len * 0.4);
  return g;
}
// C Future Sight: con mắt của Quỷ Tương Lai mở trên đầu, vòng đồng hồ quay quanh người
function futureSightFx(p, sec, K) {
  const grp = new THREE.Group(), eye = new THREE.Group(), white = basic('#e8f0ff', 0.9), blue = basic(K.c, 0.95), dark = basic('#0a1030', 1);
  const disc = (r, mat, z, sy = 1) => { const q = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat); q.position.z = z; q.scale.y = sy; eye.add(q); };
  disc(0.42, dark, 0, 0.55); disc(0.37, white, 0.005, 0.5); disc(0.17, blue, 0.01); disc(0.07, dark, 0.015);
  grp.add(eye);
  const ring = new THREE.Group(); grp.add(ring);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, q = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, i % 3 ? 0.14 : 0.32), blue); q.position.set(Math.sin(a) * 1.1, 0, Math.cos(a) * 1.1); q.rotation.y = a; ring.add(q); }
  A.addFx(grp, sec, (u) => {
    const P = posOf(p), T = u * sec; grp.visible = p.alive; grp.position.set(P.x, P.y, P.z);
    eye.position.y = 2.75; eye.rotation.y = A.camYaw() + Math.PI; // mắt luôn quay về phía camera
    eye.scale.y = Math.min(1, T * 5); ring.position.y = 0.15; ring.rotation.y = -T * 2.5;
  });
  const P = posOf(p); if (near(P.x, P.z)) { A.spName(P.x, P.y + 3.4, P.z, K); A.tone(700, 0.5, 'sine', 0.07, 600); }
}
// đạn vạch sáng bay từ điểm a tới điểm b (dùng chung hình và vật liệu: bắn hàng trăm viên không nặng máy)
const bulletGeo = new THREE.BoxGeometry(0.09, 0.09, 1.7), bulletMats = {};
function shot3(ax, ay, az, bx, by, bz, color, size = 1, speed = 75) {
  const b = new THREE.Mesh(bulletGeo, bulletMats[color] || (bulletMats[color] = basic(color, 0.95))), len = Math.hypot(bx - ax, by - ay, bz - az) || 1; b.scale.setScalar(size); b.position.set(ax, ay, az); b.lookAt(bx, by, bz);
  A.addFx(b, len / speed, (u) => b.position.set(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u));
}
// họng súng ở hai bàn tay Quỷ Súng (nòng dài quá bàn tay ~2 m)
const _gv = new THREE.Vector3(), _ge = new THREE.Vector3();
function gunHand(p, i) {
  const f = p.fighter, a = i % 2 ? f.L : f.R; if (!f.gunBack) { const P = posOf(p); return [P.x, (P.y || 0) + 1.5, P.z]; }
  a.hand.getWorldPosition(_gv); a.el.getWorldPosition(_ge); _ge.subVectors(_gv, _ge).normalize(); _gv.addScaledVector(_ge, 1.8); return [_gv.x, _gv.y, _gv.z];
}
// đánh thường: lửa nòng ở hai tay, vỏ đạn văng
function gunShotFx(p) {
  const i = p.gunN = (p.gunN || 0) + 1, [x, y, z] = gunHand(p, i), yw = yawOf(p);
  A.burst(x, y, z, '#ffe07a', 6, 5, 0.12, 0.55, 0); A.burst(x, y, z, '#ff8a3a', 4, 7, 0.16, 0.4, 0); A.burst(x - Math.sin(yw) * 2.4, y, z - Math.cos(yw) * 2.4, '#c89a3a', 2, 4, 0.6, 0.16, 9);
  if (near(x, z, 60)) { A.noise(0.09, 0.22, 1500); A.tone(120, 0.08, 'square', 0.06, -60); } shakeNear(x, z, 10, 0.06);
}
// Q Bullet Storm: súng trên hai tay trút đạn xuống khắp vùng K.len m trước mặt, đất nổ bụi
function bulletStormFx(m, p, K) {
  const half = (K.arc / 2) * Math.PI / 180, y = m.y || 0, T = (K.hits * K.every) / 1000, zone = new THREE.Mesh(new THREE.CircleGeometry(K.len, 40, Math.PI / 2 - half, half * 2), basic(K.c, 0.2, { side: THREE.DoubleSide })), zg = new THREE.Group();
  zone.rotation.x = Math.PI / 2; zone.scale.y = 1; zg.add(zone); zg.rotation.y = m.yaw; A.addFx(zg, T + 0.2, (u) => { const P = posOf(p); zg.position.set(P.x, y + 0.07, P.z); zone.material.opacity = 0.24 * (1 - u) + 0.05 * Math.sin(u * 60); });
  p.fighter.playAnim('gunfire', T + 0.2);
  for (let i = 0; i < K.hits * 8; i++) A.later((i * K.every) / 8000, () => {
    if (!p.alive) return; const P = posOf(p), [x, yy, z] = gunHand(p, i), a = m.yaw + (Math.random() * 2 - 1) * half, r = K.len * (0.2 + 0.8 * Math.sqrt(Math.random())), bx = P.x + Math.sin(a) * r, bz = P.z + Math.cos(a) * r;
    shot3(x, yy, z, bx, y + 0.1, bz, i % 3 ? K.c : K.c2, 1.9, 95);
    if (i % 2) A.burst(x, yy, z, '#ffe07a', 5, 5, 0.12, 0.55, 0); if (i % 3 === 0) { A.burst(bx, y + 0.15, bz, i % 2 ? '#ffb040' : '#a89a88', 7, 6, 0.4, 0.28, 5); if (near(x, z)) A.noise(0.05, 0.16, 2400); }
  });
  A.later(0.05, () => { if (near(m.x, m.z)) A.sfx.boom(0.35); }); shakeNear(m.x, m.z, 18, 0.25);
}
// tên lửa khổng lồ: thân xám thép sọc đỏ, đầu nhọn, bốn cánh; mũi hướng +z, dài ~3,4 m
function missileMesh() {
  const g = new THREE.Group(), P = (geo, c, z, o) => { const q = M(geo, c, o || { outline: true, ot: 1.05 }); q.rotation.x = Math.PI / 2; q.position.z = z; g.add(q); return q; };
  P(new THREE.CylinderGeometry(0.34, 0.34, 2, 18), '#8b8e95', 0); P(new THREE.ConeGeometry(0.34, 0.85, 18), '#c22a24', 1.42); P(new THREE.CylinderGeometry(0.35, 0.35, 0.12, 18), '#f0e6d0', 0.88, {}); P(new THREE.CylinderGeometry(0.35, 0.35, 0.16, 18), '#c22a24', -0.35, {}); P(new THREE.CylinderGeometry(0.22, 0.32, 0.35, 16), '#33353c', -1.15);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, q = M(new THREE.BoxGeometry(0.5, 0.05, 0.62), '#4b4e56', { outline: true, ot: 1.08 }); q.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.8); q.rotation.z = a; g.add(q); }
  for (const s of [-1, 1]) for (const [y, r] of [[0.1, 0.06]]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), basic('#fff0c8', 1)); e.position.set(s * 0.31, y, 0.62); g.add(e); }
  return g;
}
// E: tên lửa hiện ra trên vai, hoả lực tụ vào đuôi, vòng ngắm đỏ bám dưới chân mục tiêu; tin 'gmfire' phóng đi, 'gmlock' chốt chỗ rơi, 'gmboom' nổ
function gunMissileFx(m, p, K) {
  const g = g0(), f = p.fighter, T = K.charge / 1000, ms = missileMesh(), G = p.gunMs = { st: 0, tg: m.tg, x: m.tx, z: m.tz, y: m.y || 0 }, back = new THREE.Vector3(), glow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), basic(K.c, 0.7, ADD2)), core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), basic('#fff8e0', 0.95));
  ms.add(glow, core); glow.position.z = core.position.z = -1.5;
  const base = () => { if (f.gunBack && p.fighter === f) f.gunBack.getWorldPosition(back); else { const P = posOf(p); back.set(P.x, (P.y || 0) + 9.2, P.z); } return back; };
  const goal = () => { if (G.lock) return; const o = G.tg && (g.players.get(G.tg) || g.mobs.get(G.tg)), Q = o && o.alive && posOf(o); if (Q) { G.x = Q.x; G.y = Q.y || 0; G.z = Q.z; } };
  // vòng ngắm dưới đất
  const ret = new THREE.Group(), rm = basic('#ff3020', 0.85, { side: THREE.DoubleSide }), flat = (geo) => { const q = new THREE.Mesh(geo, rm); q.rotation.x = -Math.PI / 2; ret.add(q); return q; };
  flat(new THREE.RingGeometry(K.rad * 0.94, K.rad, 48)); flat(new THREE.RingGeometry(K.rad * 0.4, K.rad * 0.45, 36)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, q = flat(new THREE.PlaneGeometry(0.22, K.rad * 0.5)); q.position.set(Math.sin(a) * K.rad * 0.72, 0, Math.cos(a) * K.rad * 0.72); q.rotation.z = a; }
  const MAX = T + 3; let v0 = null, done = false; const dir = new THREE.Vector3(), prev = new THREE.Vector3(), cur = new THREE.Vector3();
  A.addFx(ret, MAX, (u) => { goal(); const t = u * MAX; ret.visible = G.st < 2 && t > 0.15; ret.position.set(G.x, G.y + 0.09, G.z); ret.rotation.y = t * 1.2; ret.scale.setScalar(1 + 0.5 * Math.max(0, 1 - t / T)); rm.opacity = G.lock ? (Math.sin(t * 45) > 0 ? 1 : 0.35) : 0.75; });
  A.addFx(ms, MAX, (u) => {
    const t = u * MAX; if (G.st >= 2 || done) { ms.visible = false; done = true; return; }
    if (!G.st) { // đang tụ hoả lực
      const b = base(), k = Math.min(1, t / (T * 0.45)), e = 1 - Math.pow(1 - k, 3), yw = yawOf(p); ms.position.set(b.x, b.y + 0.8 + e, b.z); ms.scale.setScalar(0.25 + 2.05 * e); ms.rotation.set(0, 0, 0); ms.rotation.order = 'YXZ'; ms.rotation.y = yw; ms.rotation.x = -0.45; ms.rotation.z = 0;
      ms.position.x += (Math.random() - 0.5) * 0.08 * k; const c = Math.min(1, t / T); glow.scale.setScalar(0.3 + c * 0.75 + Math.sin(t * 50) * 0.08); core.scale.setScalar(0.3 + c * 0.6); return;
    }
    if (!v0) { v0 = ms.position.clone(); prev.copy(v0); G.t0 = t; }
    goal(); const k = Math.min(1, (t - G.t0) / G.d), e = k * k * (1.6 - 0.6 * k), q = 1 - e, d = Math.hypot(G.x - v0.x, G.z - v0.z), top = Math.max(v0.y, G.y) + 2 + d * 0.16; // bay vọt lên rồi bổ xuống
    cur.set(v0.x * q * q + 2 * q * e * (v0.x * 0.55 + G.x * 0.45) + G.x * e * e, v0.y * q * q + 2 * q * e * top + (G.y + 0.6) * e * e, v0.z * q * q + 2 * q * e * (v0.z * 0.55 + G.z * 0.45) + G.z * e * e);
    dir.subVectors(cur, prev); if (dir.lengthSq() > 1e-5) { ms.position.copy(cur); ms.lookAt(cur.x + dir.x, cur.y + dir.y, cur.z + dir.z); } prev.copy(cur); glow.scale.set(1, 1, 2.6); core.scale.set(0.9, 0.9, 2.2);
    A.burst(cur.x, cur.y, cur.z, '#ffb040', 3, 2, 0.3, 0.42, 0); A.burst(cur.x, cur.y, cur.z, '#8a8078', 2, 1.2, 0.8, 0.5, -1);
  });
  gatherTo(() => [ms.position.x, ms.position.y, ms.position.z], T, K.c, 34); gatherTo(() => [ms.position.x, ms.position.y, ms.position.z], T, '#fff0c8', 16);
  for (let i = 0; i < 4; i++) A.later((i * T) / 4, () => { const P = posOf(p), b = base(); A.groundRing(P.x, P.y || 0, P.z, i % 2 ? K.c2 : K.c, 4.2 + i * 0.8, 0.4); shockRing(b.x, b.y + 1.8, b.z, yawOf(p), 2.6 - i * 0.35, K.c, 0.3); });
  if (near(m.x, m.z, 70)) { A.spName(m.x, (m.y || 0) + 11.8, m.z, K); A.tone(70, T, 'sawtooth', 0.14, 420); A.noise(T, 0.1, 500); }
}
function missileMsg(m, p) {
  const G = p.gunMs, K = SPS.akigun.r; if (m.k === 'gmoff') { if (G) G.st = 2; return; }
  const x = m.tx, y = m.ty, z = m.tz;
  if (m.k === 'gmfire') {
    if (G) { G.st = 1; G.d = Math.max(0.1, m.d); G.x = x; G.y = y; G.z = z; } const P = posOf(p); p.fighter.playAnim('chop', 0.5);
    const b = new THREE.Vector3(); if (p.fighter.gunBack) p.fighter.gunBack.getWorldPosition(b); else b.set(P.x, (P.y || 0) + 9, P.z);
    A.burst(b.x, b.y, b.z, '#ffb040', 40, 9, 0.5, 0.4, 0); A.burst(b.x, b.y, b.z, '#8a8078', 26, 6, 1, 0.5, -1); A.groundRing(P.x, P.y || 0, P.z, '#c8b8a0', 5, 0.5); if (near(P.x, P.z, 80)) { A.sfx.launch(); A.noise(0.5, 0.3, 700); } shakeNear(P.x, P.z, 25, 0.4); return;
  }
  if (m.k === 'gmlock') { if (G) { G.lock = 1; G.x = x; G.y = y; G.z = z; } if (near(x, z, 60)) A.tone(1400, 0.14, 'square', 0.06, 0); return; }
  if (G) G.st = 2;
  redBlast(x, y, z, K.rad * 0.95, true, K.c); blastDome(x, y, z, K.rad, [['#ffd27a', 0.4, 0.75], [K.c, 0.32, 1]], 0.8); waveRing(x, y, z, K.rad * 1.35, '#fff0c8', 0.55); groundCrack(x, y, z, K.rad * 0.7, K.c); obDebris(x, y, z, K.rad * 0.6, 16, K.c, 9);
  for (let i = 0; i < 7; i++) A.later(i * 0.05, () => A.burst(x + (Math.random() - 0.5) * 5, y + 0.8 + i * 0.55, z + (Math.random() - 0.5) * 5, ['#ffd24a', '#ff6a1a', '#3a302a'][i % 3], 18, 7, 0.9, 0.55, -1)); // cột lửa khói
  if (near(x, z, 90)) { A.sfx.boom(1.2); A.sfx.smash(); A.noise(0.9, 0.35, 420); } shakeNear(x, z, 45, 1);
}
// C Gunfire Barrage: dang tay xoay tít, đạn xả ra mọi hướng suốt m.d giây; vòng sáng trên đất đánh dấu vùng K.rad m đi theo người
function barrageFx(m, p, K) {
  const f = p.fighter, W = m.w || 0.3, T = W + m.d, y = m.y || 0, zone = new THREE.Group(), r1 = basic(K.c, 0.8, { side: THREE.DoubleSide }), r2_ = basic('#ff5a20', 0.06, { side: THREE.DoubleSide }), ln = basic('#ffd27a', 0.28, { side: THREE.DoubleSide }), live = () => p.alive && p.fighter === f;
  const flat = (geo, mat, h) => { const q = new THREE.Mesh(geo, mat); q.rotation.x = -Math.PI / 2; q.position.y = h; zone.add(q); return q; };
  flat(new THREE.RingGeometry(K.rad - 0.35, K.rad, 96), r1, 0.1); flat(new THREE.CircleGeometry(K.rad, 64), r2_, 0.06); const rays = new THREE.Group(); zone.add(rays);
  for (let i = 0; i < 8; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.16, K.rad - 2), ln), h = new THREE.Group(); q.rotation.x = -Math.PI / 2; q.position.set(0, 0.08, K.rad / 2 + 1); h.rotation.y = i * Math.PI / 4; h.add(q); rays.add(h); }
  A.addFx(zone, T + 0.25, (u) => { const t = u * (T + 0.25), P = posOf(p), e = Math.min(1, t / W); zone.visible = live(); zone.position.set(P.x, (P.y || 0), P.z); zone.scale.set(e, 1, e); rays.rotation.y = t * 5; const o = t > T ? 1 - (t - T) / 0.25 : 1; r1.opacity = (0.65 + 0.2 * Math.sin(t * 20)) * o; r2_.opacity = 0.06 * o; ln.opacity = 0.28 * o; });
  f.playAnim('gunspin', T + 0.1); A.addFx(new THREE.Group(), T - 0.05, (u) => { if (live() && (!f.atk || f.atk.kind !== 'gunspin')) f.playAnim('gunspin', (1 - u) * T + 0.1); }); // bị đánh làm đổi động tác: xoay tiếp
  const N = Math.round(m.d / 0.045);
  for (let i = 0; i < N; i++) A.later(W + (i / N) * m.d, () => {
    if (!live()) return; const P = posOf(p), y0 = P.y || 0;
    for (const s of [0, 1]) { const [hx, hy, hz] = gunHand(p, s), a = Math.atan2(hx - P.x, hz - P.z) + (Math.random() - 0.5) * 0.25; shot3(hx, hy, hz, P.x + Math.sin(a) * K.rad, y0 + 0.3 + Math.random() * 1.2, P.z + Math.cos(a) * K.rad, i % 3 ? K.c : K.c2, 2.1, 80); if (i % 2 === s) A.burst(hx, hy, hz, '#ffe07a', 4, 6, 0.12, 0.7, 0); }
    const a2 = Math.random() * 6.283, h2 = y0 + 1.2 + Math.random() * 6.4; shot3(P.x + Math.sin(a2) * 3, h2, P.z + Math.cos(a2) * 3, P.x + Math.sin(a2) * K.rad, y0 + 0.4 + Math.random(), P.z + Math.cos(a2) * K.rad, i % 2 ? '#ffd27a' : K.c, 1.6, 80); // súng dưới váy và sau lưng
    if (i % 3 === 0) { const q = Math.random() * 6.283, r = 4 + Math.sqrt(Math.random()) * (K.rad - 4); A.burst(P.x + Math.sin(q) * r, y0 + 0.15, P.z + Math.cos(q) * r, i % 2 ? '#ffb040' : '#a89a88', 5, 5, 0.35, 0.2, 5); A.burst(P.x, y0 + 6, P.z, '#c89a3a', 3, 7, 0.8, 0.2, 9); }
    if (near(P.x, P.z, 60)) { A.noise(0.045, 0.13, 2000 + (i % 3) * 500); if (i % 6 === 0) A.tone(90, 0.06, 'square', 0.05, -20); } if (i % 10 === 0) { waveRing(P.x, y0, P.z, K.rad, K.c, 0.6, 0.012); shakeNear(P.x, P.z, 26, 0.16); }
  });
  if (near(m.x, m.z, 70)) { A.spName(m.x, y + 11.8, m.z, K); A.tone(60, W + 0.2, 'sawtooth', 0.12, 260); }
}
// E Người Nhện: sợi tơ nối từ tay lên điểm treo phía trước trên cao trong lúc đu
// lưới nhện phủ trên đất bán kính r trong sec giây
function webNet(x, y, z, r, sec) {
  const grp = new THREE.Group(), mat = basic('#aab4d0', 0.95), n = 14;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, r), mat); b.position.set(Math.sin(a) * r / 2, 0.06, Math.cos(a) * r / 2); b.rotation.y = a; grp.add(b); }
  for (let q = 1; q <= r; q += 1.1) { const ring = new THREE.Mesh(new THREE.TorusGeometry(q, 0.045, 4, n * 2), mat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; grp.add(ring); }
  grp.position.set(x, y, z);
  A.addFx(grp, sec, (u) => { const t = u * sec; grp.scale.setScalar(Math.min(1, t / 0.18)); mat.opacity = 0.95 * Math.min(1, (sec - t) / 0.5); });
}
// Q Web Strike: sợi tơ kéo mình lao tới, bật người đá trên không
function webStrikeFx(m, p, K) {
  whipFx(m, p, K);
  if (m.miss) return;
  A.later(m.zat, () => {
    if (!p.alive) return;
    p.fighter.playAnim('jumpkick', 0.45); A.afterimage(p, m.x, m.y, m.z, m.yaw, '#ff3a3a');
    if (isMe(p)) { const L = g0().L; L.vy = 7; L.grounded = false; }
  });
}
// E Người Nhện: sợi tơ nối từ tay lên điểm treo phía trước trên cao trong lúc đu
function swingFx(m, p, K) {
  const ax = m.x + Math.sin(m.yaw) * m.len * 0.55, az = m.z + Math.cos(m.yaw) * m.len * 0.55, ay = m.y + 8, mat = new THREE.LineBasicMaterial({ color: '#f4f4f8', transparent: true });
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), line = new THREE.Line(geo, mat), hand = new THREE.Vector3();
  p.fighter.playAnim('shoot', m.d + 0.1);
  A.addFx(line, m.d + 0.1, (u) => { if (p.fighter.R) p.fighter.R.hand.getWorldPosition(hand); else { const P = posOf(p); hand.set(P.x, P.y + 1.5, P.z); } geo.setFromPoints([hand, new THREE.Vector3(ax, ay, az)]); mat.opacity = u > 0.8 ? (1 - u) / 0.2 : 1; const P = posOf(p); if (Math.random() < 0.5) A.burst(P.x, P.y + 1, P.z, '#ff3a3a', 1, 1, 0.3, 0.08, 0); });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.noise(0.15, 0.2, 3000); }
}
// sợi tơ bám lên cao phía trước, mình bay vút theo đường đu
function webSwing(m, p, K) {
  swingFx(m, p, K); p.fighter.playAnim('jumpkick', m.d + 0.1);
  let last = null;
  A.addFx(new THREE.Group(), m.d, () => { const P = posOf(p); if (!last || Math.hypot(P.x - last.x, P.z - last.z) > 1.2) { A.burst(P.x, P.y + 1, P.z, '#ffffff', 2, 1.5, 0.35, 0.07, 1); last = { x: P.x, z: P.z }; } });
  const g = g0(); if (p !== g.me) return;
  const L = g.L, T = m.d, dx = m.zx - L.x, dz = m.zz - L.z, ck = m.r ? 'rCh' : 'spCh', cdk = m.r ? 'rCd' : 'spCd';
  if (m.n !== undefined) { L[ck] = m.n; if (m.n <= 0 && !(L[cdk] > 0)) L[cdk] = K.cd; A.updateHud(); } // server đếm lượt
  const gy = S.groundAt(g.map, L.x, L.z, L.y); if (L.grounded || !(L.odmCap > 0)) L.odmCap = gy + (K.cap || 10); // trần K.cap m tính từ mặt đất lúc bắt đầu đu (main.js giữ không vượt)
  L.dashT = T; L.dvx = dx / T; L.dvz = dz / T; L.vy = Math.min(K.vy, Math.sqrt(48 * (g.grav || 1) * Math.max(0, L.odmCap - L.y))); L.grounded = false; L.climbT = 0; L.hover = false; L.yaw = p.yaw = m.yaw;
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
// Z Maximum Spider Assault: tơ bắn vào từng mục tiêu, kéo căng suốt lúc chúng bị hất lên
function saStartFx(m, p, K) {
  const g = g0(), mat = basic('#ffffff', 0.9), hand = new THREE.Vector3();
  p.yaw = m.yaw; p.fighter.playAnim('spin3', m.d);
  A.spName(m.x, m.y + 3.2, m.z, K); if (near(m.x, m.z, 60)) { A.sayLine(m.x, m.y + 3.9, m.z, K.say, K.c2); A.tone(300, 0.7, 'sawtooth', 0.06, 500); A.noise(0.25, 0.25, 2600); }
  A.groundRing(m.x, m.y, m.z, K.c2, K.rad * 0.6, m.d);
  for (const id of m.ids) {
    const o = g.players.get(id) || g.mobs.get(id); if (!o) continue;
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.5), mat);
    A.addFx(line, m.d + 0.25, (u) => {
      if (p.fighter.R) p.fighter.R.hand.getWorldPosition(hand); else { const P = posOf(p); hand.set(P.x, P.y + 1.4, P.z); }
      const ex = o.x, ey = (o.y || 0) + 1, ez = o.z, len = Math.hypot(ex - hand.x, ey - hand.y, ez - hand.z) || 0.1;
      line.position.copy(hand); line.lookAt(ex, ey, ez); line.scale.z = len * Math.min(1, u * (m.d + 0.25) / 0.12);
    });
    A.later(0.14, () => A.burst(o.x, (o.y || 0) + 1, o.z, '#ffffff', 10, 3, 0.45, 0.11, 0));
  }
  if (isMe(p)) { const L = g.L; L.yaw = m.yaw; A.later(m.d * 0.7, () => { if (g0() && g0().me.alive) { L.vy = 12; L.grounded = false; } }); }
}
// mỗi đòn: lao tới phía khác của mục tiêu trên không, đấm / đá
function saHitFx(m, p) {
  if (isMe(p)) { const L = g0().L; L.yaw = m.yaw; L.vy = 3.4; L.grounded = false; }
  p.yaw = m.yaw;
  A.afterimage(p, m.x, m.y || 0, m.z, m.yaw, m.i % 2 ? '#2a5aff' : '#ff3a3a');
  p.fighter.playAnim(['highkick', 'spinkick', 'punchR', 'risekick', 'jumpkick', 'punchL'][m.i % 6], 0.14);
  const ty = (m.ty || 0) + 0.8 + (m.i % 3) * 0.3, hx = (m.tx + m.x2) / 2, hz = (m.tz + m.z2) / 2;
  impactStar(hx, ty, hz, m.yaw, 0.8); A.burst(hx, ty, hz, '#ffffff', 8, 6, 0.25, 0.1, 0); A.burst(hx, ty, hz, m.i % 2 ? '#2a5aff' : '#ff3a3a', 6, 6, 0.28, 0.1, 0);
  const g = g0(), line = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1), basic('#ffffff', 0.8)), dx = m.x2 - m.x, dz = m.z2 - m.z, len = Math.hypot(dx, dz) || 0.1;
  line.position.set((m.x + m.x2) / 2, ty, (m.z + m.z2) / 2); line.rotation.y = Math.atan2(dx, dz); line.scale.z = len;
  A.addFx(line, 0.2, (u) => { line.material.opacity = 0.8 * (1 - u); });
  if (near(m.tx, m.tz, 60)) { A.sfx.swing(); A.noise(0.05, 0.26, 1700); }
  shakeNear(m.tx, m.tz, 12, 0.2);
}
function saWindFx(m, p) {
  if (isMe(p)) { const L = g0().L; L.yaw = m.yaw; L.vy = 11; L.grounded = false; A.later(m.d * 0.7, () => { if (g0() && g0().me.alive && !L.grounded) L.vy = -40; }); }
  p.yaw = m.yaw; p.fighter.playAnim('flip', m.d * 0.7);
  A.later(m.d * 0.7, () => p.fighter.playAnim('smash', 0.5));
}
// cú đập: vụ nổ tơ nhện, sợi tơ văng toả, mặt đất nứt, mạng nhện phủ đất
function saFinFx(m, p, K) {
  const g = g0(), y = m.y || 0;
  A.boom(m.x, y + 0.8, m.z, m.r * 0.7, '#ffffff', 1.2); A.groundRing(m.x, y, m.z, '#ffffff', m.r, 0.5); A.groundRing(m.x, y, m.z, K.c2, m.r * 0.7, 0.4);
  groundCrack(m.x, y, m.z, m.r * 0.8, '#ffffff'); webNet(m.x, y, m.z, m.r, 2.6);
  const mat = basic('#ffffff', 0.9), grp = new THREE.Group();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1), mat); b.rotation.y = a; b.userData.a = a; grp.add(b); }
  grp.position.set(m.x, y + 0.6, m.z);
  A.addFx(grp, 0.55, (u) => { for (const b of grp.children) { const l = 0.5 + u * m.r; b.scale.z = l; b.position.set(Math.sin(b.userData.a) * l / 2, u * 0.9, Math.cos(b.userData.a) * l / 2); } mat.opacity = 0.9 * (1 - u); });
  for (let i = 0; i < 3; i++) A.later(i * 0.06, () => A.burst(m.x, y + 0.9, m.z, i % 2 ? K.c2 : '#ffffff', 30, 10, 0.65, 0.16, 1));
  impactStar(m.x, y + 1, m.z, p.yaw, 1.5);
  if (near(m.x, m.z, 60)) { A.sfx.smash(); A.noise(0.7, 0.35, 500); }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < m.r + 10) g.shake = Math.max(g.shake, 0.9);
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
// Q Thunder Clap: vỗ hai tay, các vòng sóng lan ra theo hình nón, bụi đá bay
function clapFx(m, p, K) {
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 3.4, m.z, K); A.tone(70, 0.3, 'sine', 0.15, 40); }
  A.later(m.d, () => {
    const sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), hx = m.x + sx * 1.3, hy = m.y + 1.7, hz = m.z + sz * 1.3, half = (K.arc / 2) * Math.PI / 180;
    impactStar(hx, hy, hz, m.yaw, 1.4); A.burst(hx, hy, hz, '#ffffff', 20, 9, 0.35, 0.14, 0);
    for (let i = 0; i < 4; i++) { // cung sóng xung kích bay dần ra hết tầm
      const arc = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09 - i * 0.012, 6, 32, half * 2), basic(i % 2 ? '#d8ffb8' : K.c, 0.85, { blending: THREE.AdditiveBlending }));
      arc.rotation.order = 'YXZ'; arc.rotation.set(Math.PI / 2, m.yaw, Math.PI / 2 - half);
      A.later(i * 0.06, () => A.addFx(arc, 0.42, (u) => { arc.position.set(m.x, m.y + 1.1 - u * 0.4, m.z); arc.scale.setScalar(1 + u * (K.len - 1)); arc.material.opacity = 0.85 * (1 - u); }));
    }
    for (let i = 1; i <= 5; i++) A.later(i * 0.04, () => { for (let k = -2; k <= 2; k++) { const a = m.yaw + k * half / 2.3, r = K.len * i / 5; A.burst(m.x + Math.sin(a) * r, m.y + 0.3, m.z + Math.cos(a) * r, '#a89a78', 3, 5, 0.5, 0.17, 7); } });
    groundCrack(hx, m.y, hz, 4, K.c);
    if (near(m.x, m.z, 60)) { A.sfx.smash(); A.noise(0.4, 0.4, 900); }
    shakeNear(m.x, m.z, K.len + 8, 0.6);
  });
}
// E Gamma Smash: bật cao, lao xuống điểm (tx, tz) – người chơi tự bay
function gammaLeapFx(m, p, K) {
  A.groundRing(m.tx, 0.05, m.tz, K.c, m.rad, m.d);
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 3.4, m.z, K); A.tone(90, m.d, 'sawtooth', 0.08, 260); }
  A.burst(m.x, m.y + 0.3, m.z, '#a89a78', 18, 6, 0.5, 0.17, 6);
  A.later(m.d * 0.55, () => p.fighter.playAnim('smash', 0.6));
  A.addFx(new THREE.Group(), m.d, () => { const P = posOf(p); if (Math.random() < 0.8) A.burst(P.x, P.y + 1, P.z, K.c, 2, 1.5, 0.35, 0.14, 0); });
  if (!isMe(p)) return;
  const L = g0().L, T = m.d, dx = m.tx - L.x, dz = m.tz - L.z;
  L.dashT = T; L.dvx = dx / T; L.dvz = dz / T; L.vy = K.vy; L.grounded = false; L.hover = false; L.climbT = 0; L.yaw = p.yaw = m.yaw; L.bpUntil = performance.now() + K.delay + 300;
  A.later(K.dive / 1000, () => { if (g0() && g0().me.alive && !L.grounded) L.vy = -K.diveV; });
  A.sendState(true);
}
// hố va chạm: miệng hố sẫm, gờ đất dựng lên quanh mép rồi tan
function crater(x, y, z, r, sec) {
  const grp = new THREE.Group(), pit = basic('#3a2e22', 0.55), rock = basic('#7a6a4a', 1), n = 18;
  const d = new THREE.Mesh(new THREE.CircleGeometry(r * 0.75, 32), pit); d.rotation.x = -Math.PI / 2; d.position.y = 0.05; grp.add(d);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, s = 0.35 + Math.random() * 0.55, b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 1.4, s), rock); b.position.set(Math.sin(a) * r * 0.78, s * 0.3, Math.cos(a) * r * 0.78); b.rotation.set(Math.cos(a) * 0.6, a, -Math.sin(a) * 0.6); grp.add(b); }
  grp.position.set(x, y, z);
  A.addFx(grp, sec, (u) => { const t = u * sec, k = Math.min(1, t / 0.12), f = Math.min(1, (sec - t) / 0.5); grp.scale.set(k, k * f, k); pit.opacity = 0.55 * f; rock.opacity = f; });
}
function gammaLandFx(m, p, K) {
  const y = m.y || 0;
  A.boom(m.x, y + 0.6, m.z, m.r * 0.6, K.c, 1); crater(m.x, y, m.z, m.r * 0.8, 3); groundCrack(m.x, y, m.z, m.r, K.c);
  A.groundRing(m.x, y, m.z, '#ffffff', m.r, 0.4); impactStar(m.x, y + 0.6, m.z, p.yaw, 1.5);
  A.burst(m.x, y + 0.5, m.z, '#a89a78', 40, 10, 0.7, 0.22, 9);
  if (near(m.x, m.z, 60)) { A.sfx.smash(); A.noise(0.6, 0.4, 420); }
  shakeNear(m.x, m.z, m.r + 12, 0.8);
}
// Z World Breaker: gồng phát sáng xanh, rồi mỗi cú đấm một đợt địa chấn lan m.r m
function cataStartFx(m, p, K) {
  const g = g0();
  rageOn(p, m.d, K); p.fighter.heroEye = { c: '#b8ff8a', until: g.t + m.d };
  A.spName(m.x, m.y + 3.9, m.z, K); if (near(m.x, m.z, 80)) { A.sayLine(m.x, m.y + 4.6, m.z, K.say, K.c); A.tone(60, m.c, 'sawtooth', 0.14, 80); A.noise(m.c, 0.25, 180); }
  A.groundRing(m.x, m.y, m.z, K.c, 3.5, m.c);
  A.later(m.c * 0.6, () => p.fighter.playAnim('smash', 0.45));
}
function cataQuakeFx(m, p, K) {
  const x = m.x, y = m.y, z = m.z, R = m.r, big = m.last ? 1.6 : 1;
  p.fighter.playAnim('smash', m.last ? 0.6 : 0.36);
  A.boom(x, y + 0.5, z, 1.6 * big, K.c, 0.6); if (m.i === 0 || m.last) groundCrack(x, y, z, m.last ? 9 : 6, K.c); if (m.last) { crater(x, y, z, 6, 3); impactStar(x, y + 0.6, z, p.yaw, 2); }
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.4 * big, 48, 1, true), basic(m.i % 2 ? '#d8ffb8' : K.c, 0.32, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  A.addFx(wall, 0.45, (u) => { wall.position.set(x, y + 0.7, z); wall.scale.set(1 + u * R, 1 - u * 0.5, 1 + u * R); wall.material.opacity = 0.32 * (1 - u * 0.85); });
  A.groundRing(x, y, z, K.c, R, 0.3);
  for (let k = 0; k < 9; k++) { const a = Math.random() * 6.28, r = 4 + Math.random() * (R - 4); A.burst(x + Math.sin(a) * r, y + 0.2, z + Math.cos(a) * r, k % 3 ? '#a89a78' : K.c, 2, 4 * big, 0.45, 0.18, 8); }
  if (near(x, z, 90)) { A.sfx.smash(); A.noise(0.35 * big, 0.35, 260); A.tone(45, 0.35, 'sine', 0.18, 30); }
  shakeNear(x, z, R + 20, m.last ? 1.2 : 0.55);
}
// C Akaza: lướt để lại dư ảnh xanh, tới nơi tung cú đá – vệt quyền áp xanh trắng, sao va chạm; m.n: lượt còn lại (đồng bộ ô phím)
// lấy đà: hạ thấp người, khí xanh hút vào chân, vòng sáng co lại dưới đất
function akazaWind(m, p, K) {
  const g = g0(), d = m.d, ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), basic(K.c, 0.8, { side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2;
  p.fighter.playAnim('qguard', d + 0.1);
  A.addFx(ring, d, (u) => { const P = posOf(p); ring.position.set(P.x, (P.y || 0) + 0.06, P.z); ring.scale.setScalar(2.6 - u * 2); ring.material.opacity = 0.3 + u * 0.6; const a = Math.random() * 6.28; A.burst(P.x + Math.sin(a) * 0.8, (P.y || 0) + 0.2 + Math.random() * 0.6, P.z + Math.cos(a) * 0.8, Math.random() < 0.5 ? '#ffffff' : K.c, 1, 1, 0.25, 0.08, -2); if (u >= 1) ring.geometry.dispose(); });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.tone(160, d, 'sawtooth', 0.05, 520); }
  if (p === g.me) { g.L.cCh = m.n; if (m.n <= 0 && !(g.L.cCd > 0)) g.L.cCd = K.cd; A.updateHud(); }
}
function akazaKick(m, p, K) {
  const g = g0(), d = m.d, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw);
  p.fighter.playAnim('jumpkick', d + 0.15);
  A.groundRing(m.x, m.y, m.z, K.c, 2.6, 0.35); A.burst(m.x, m.y + 0.2, m.z, '#c8b89a', 14, 5, 0.45, 0.14, 5); // bật khỏi mặt đất
  if (near(m.x, m.z)) A.noise(0.14, 0.28, 2600);
  for (let i = 0; i < 4; i++) A.later(i * d / 4, () => { const P = posOf(p); A.afterimage(p, P.x, P.y, P.z, m.yaw, K.c); A.burst(P.x, P.y + 0.4, P.z, '#dff4ff', 3, 2, 0.3, 0.08, 1); });
  A.later(d, () => {
    const P = posOf(p), ex = P.x + sx * 1.2, ey = P.y + 1.1, ez = P.z + sz * 1.2;
    p.fighter.playAnim('highkick', 0.35);
    A.crescent(P.x, P.y, P.z, m.yaw, K.c, 2.4, 150, 0.6, 0.28, 1.0); A.crescent(P.x, P.y, P.z, m.yaw, '#ffffff', 2.0, 120, 0.6, 0.22, 1.05);
    impactStar(ex, ey, ez, m.yaw, 1.7); shockRing(ex, ey, ez, m.yaw, 1.1, '#ffffff', 0.35); shockRing(ex + sx * 0.8, ey, ez + sz * 0.8, m.yaw, 0.8, K.c, 0.4); A.boom(ex, ey, ez, 1.3, K.c, 0); A.burst(ex, ey, ez, K.c, 26, 9, 0.4, 0.12, 0); A.burst(ex, ey, ez, '#ffffff', 14, 8, 0.3, 0.1, 0);
    for (let i = 1; i <= 3; i++) A.later(i * 0.04, () => shockRing(ex + sx * i * 1.3, ey, ez + sz * i * 1.3, m.yaw, 0.5 + i * 0.2, i % 2 ? K.c : '#ffffff', 0.3)); // luồng khí theo hướng đá văng
    if (near(P.x, P.z)) { A.sfx.smash(); A.noise(0.2, 0.36, 1300); }
    if (p === g.me) g.shake = Math.max(g.shake, 0.4);
  });
}

/* ============================================================ Tanjiro · Zenitsu · Muzan · David · Sanji (Ifrit Jambe) · Deku Q */
const ADD = { blending: THREE.AdditiveBlending }, ADD2 = { blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const tNow = () => performance.now();
const isMe = (p) => { const g = g0(); return !!g && p === g.me; };
const objOf = (id) => { const g = g0(); return g.players.get(id) || g.mobs.get(id); };
const shakeNear = (x, z, r, v) => { const g = g0(); if (Math.hypot(x - g.L.x, z - g.L.z) < r) g.shake = Math.max(g.shake, v); };
// độ cao mặt đứng ở (x, z): lấy theo người / quái gần đó nhất (không có thì mặt đất)
const yAt = (x, z) => { const g = g0(); let best = null, bd = 1.5; for (const o of [...g.players.values(), ...g.mobs.values()]) { const P = posOf(o), d = Math.hypot(P.x - x, P.z - z); if (d < bd) { bd = d; best = P; } } return best ? best.y || 0 : 0; };
const _hv = new THREE.Vector3();
function handPos(p, out = _hv) { const f = p.fighter; if (f && f.R && f.R.hand) f.R.hand.getWorldPosition(out); else { const P = posOf(p); out.set(P.x, P.y + 1.2, P.z); } return out; }
// hạt bay ra quanh bàn tay phải (lưỡi kiếm rực lửa / sấm / gió) trong sec giây
function handFx(p, sec, cols, rate = 0.8, grav = -4, spread = 0.5) {
  A.addFx(new THREE.Group(), sec, () => {
    if (!p.alive || !p.fighter.group.visible || Math.random() > rate) return;
    const h = handPos(p); A.burst(h.x + (Math.random() - 0.5) * spread, h.y + (Math.random() - 0.3) * spread, h.z + (Math.random() - 0.5) * spread, cols[(Math.random() * cols.length) | 0], 1, 1.2, 0.35, 0.1, grav);
  });
}
// khí bao quanh người sec giây (hạt bốc lên quanh viền); cond() sai thì thôi
function bodyAura(p, sec, cols, rate = 0.45, cond) {
  A.addFx(new THREE.Group(), sec, () => {
    if (!p.alive || !p.fighter.group.visible || (cond && !cond()) || Math.random() > rate) return;
    const P = posOf(p), a = Math.random() * 6.28, r = 0.45 + Math.random() * 0.3;
    A.burst(P.x + Math.sin(a) * r, P.y + 0.1 + Math.random() * 2, P.z + Math.cos(a) * r, cols[(Math.random() * cols.length) | 0], 1, 1, 0.55, 0.08, -4);
  });
}
// dư ảnh phát sáng giản lược (đầu, thân, tay, chân); run: tư thế chạy
const GF = {};
function ghostFig(x, y, z, yaw, color, life = 0.4, o0 = 0.5, run = 0, solid = false) { // solid: hoà trộn thường (màu tối không bị mất)
  if (!GF.head) Object.assign(GF, { head: new THREE.SphereGeometry(0.21, 10, 8), body: new THREE.CapsuleGeometry(0.2, 0.42, 4, 10), limb: new THREE.CapsuleGeometry(0.07, 0.5, 3, 8) });
  const mat = basic(color, o0, solid ? {} : ADD), grp = new THREE.Group();
  const add = (geo, px, py, pz, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); o.rotation.set(rx, 0, rz); grp.add(o); };
  add(GF.head, 0, 1.72, 0.04 * run); add(GF.body, 0, 1.18, 0);
  for (const s of [-1, 1]) { add(GF.limb, s * 0.11, 0.5, s * 0.14 * run, -s * 0.55 * run); add(GF.limb, s * 0.3, 1.2, -s * 0.12 * run, s * 0.6 * run, s * 0.18); }
  grp.rotation.order = 'YXZ'; grp.position.set(x, y, z); grp.rotation.set(0.12 * run, yaw, 0);
  A.addFx(grp, life, (u) => { mat.opacity = o0 * (1 - u); });
}
// vệt dư ảnh theo người trong sec giây (mỗi khi đi được step m); color có thể là hàm (đổi màu liên tục)
function ghostTrail(p, sec, color, step = 0.5, life = 0.35, o0 = 0.45) {
  let last = null;
  A.addFx(new THREE.Group(), sec, () => {
    if (!p.alive) return; const P = posOf(p);
    if (!last || Math.hypot(P.x - last.x, P.z - last.z) > step) { ghostFig(P.x, P.y, P.z, yawOf(p), typeof color === 'function' ? color() : color, life, o0, 1); last = { x: P.x, z: P.z }; }
  });
}
// lưỡi liềm phẳng (dày giữa, mỏng hai đầu): cung từ a0 tới a1 quanh tâm, bán kính ngoài R, dày tối đa T
function crescentGeo(R, T, a0 = -0.2, a1 = Math.PI + 0.2, N = 32) {
  const s = new THREE.Shape();
  for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); }
  for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N, t = T * Math.sin(i / N * Math.PI); s.lineTo(Math.cos(a) * (R - t), Math.sin(a) * (R - t)); }
  return new THREE.ShapeGeometry(s);
}
// ống thon dần theo đường cong (xúc tu, thân rồng): bán kính r0 ở gốc → r1 ở ngọn
function taperTube(curve, n, r0, r1, radial = 7) {
  const geo = new THREE.TubeGeometry(curve, n, 1, radial, false), pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, c); const r = r0 + (r1 - r0) * (i / n);
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
  }
  pos.needsUpdate = true; geo.computeVertexNormals(); return geo;
}

/* ---- Tanjiro: hơi thở Nước hoá hơi thở Mặt Trời */
const WA = { b: '#2f9cf0', b2: '#8fdcff', w: '#ffffff', deep: '#1558c8' }, FI = { b: '#ff6a1a', b2: '#ffc83a', w: '#fff2b0', deep: '#d0261a' };
// đường kiếm lưỡi liềm bán kính R quét ngang quanh (x, y + h, z): nước (fire = 0) kéo bọt và giọt nước, lửa kéo tàn lửa. tilt: nghiêng quanh hướng chém (π/2: dựng đứng), dir: chiều quét
const ARC = {};
function breathArc(x, y, z, yw, fire, R, arcDeg, tilt = 0, h = 1.1, life = 0.36, dir = 1) {
  const c = fire ? FI : WA, half = arcDeg * Math.PI / 360, geo = (T) => ARC[arcDeg + '|' + T] || (ARC[arcDeg + '|' + T] = crescentGeo(1, T, Math.PI / 2 - half, Math.PI / 2 + half, 40));
  const grp = new THREE.Group(), sw = new THREE.Group(), side = { side: THREE.DoubleSide }; grp.rotation.order = 'YXZ'; grp.position.set(x, y + h, z); grp.rotation.set(0, yw, tilt); grp.add(sw);
  const ms = [[0.3, c.deep, 0.7, 1.03, 0], [0.2, c.b, 0.95, 1, 0.02], [0.09, c.b2, 0.95, 0.98, 0.04], [0.035, c.w, 1, 1.01, 0.06]].map(([T, col, o, s, up], i) => { const q = new THREE.Mesh(geo(T), basic(col, o, side)); q.rotation.x = Math.PI / 2; q.scale.setScalar(s); q.position.y = up; q.renderOrder = i; q.userData.o = o; sw.add(q); return q; });
  A.addFx(grp, life, (u) => {
    const e = 1 - Math.pow(1 - u, 2.4); sw.rotation.y = dir * (e * 1.3 - 0.95) * Math.min(1, half); grp.scale.setScalar(R * (0.72 + 0.3 * e));
    for (const q of ms) q.material.opacity = q.userData.o * (u < 0.45 ? 1 : (1 - u) / 0.55);
    if (u < 0.6) for (let i = 0; i < 2; i++) { const a = rnd(-half, half) + sw.rotation.y, q = R * rnd(0.8, 1.02), sx = Math.sin(a) * q, sz = Math.cos(a) * q, X = sx * Math.cos(tilt), Y = sx * Math.sin(tilt); A.burst(x + X * Math.cos(yw) + sz * Math.sin(yw), Math.max(y + 0.1, y + h + Y), z - X * Math.sin(yw) + sz * Math.cos(yw), [c.b, c.b2, c.w][(Math.random() * 3) | 0], 1, fire ? 1.6 : 2.6, 0.5, 0.1 + R * 0.012, fire ? -4 : 9); }
  });
}
// rồng bay thẳng len m trong T giây rồi tan; pal2 (nếu có): qua mét thứ turn thì từng đốt hoá sang màu pal2. tick(vị trí đầu, đã hoá chưa): vẽ thêm mỗi khung hình
function dragonRush(x, y, z, yw, len, T, o) {
  const fx = Math.sin(yw), fz = Math.cos(yw), D = [yjDragon(o.pal, o.n, o.R)]; if (o.pal2) D.push(yjDragon(o.pal2, o.n, o.R));
  const grp = new THREE.Group(), fade = 0.5, life = T + fade, v = len / T, SPC = D[0].SPC, turn = o.pal2 ? o.turn : Infinity; let done = false; for (const d of D) grp.add(d.grp);
  A.addFx(grp, life, (u) => {
    const t = u * life, front = 0.8 + v * t, k = Math.min(1, 0.35 + t * 5) * (t > T ? Math.max(0, 1 - (t - T) / fade) : 1);
    const at = (d) => { const lag = Math.min(1, Math.max(0, front - d) / 3), w = Math.sin(d * 0.5 - t * 12) * o.amp * lag, over = Math.max(0, d - len); return [x + fx * d + fz * w, y + o.up + Math.sin(d * 0.32 + t * 7) * o.amp * 0.35 + over * over * 0.05, z + fz * d - fx * w]; };
    const hp = at(front), np = at(front + 0.7), hot = front > turn;
    D.forEach((d, j) => { d.head.visible = D.length < 2 || hot === !!j; d.head.position.set(...hp); d.segs.forEach((s, i) => { const q = front - (i + 1) * SPC; s.position.set(...at(q)); s.visible = q > -0.5 && (D.length < 2 || (q > turn) === !!j); }); d.pose(np, t); d.size(k); d.jaw.rotation.x = 0.6 + Math.sin(t * 22) * 0.2; });
    if (hot && !done) { done = true; if (o.onTurn) o.onTurn(x + fx * turn, y + o.up, z + fz * turn); }
    if (t < T) o.tick(hp, hot);
  });
}
// Q Long Thủy Hỏa Vũ: xoay kiếm cuộn nước, rồng nước phóng thẳng rồi hoá rồng lửa Mặt Trời
function suiDragonFx(m, p, K) {
  const d = m.d, T = m.ms, x = m.x, y = m.y || 0, z = m.z, yw = m.yaw, fx = Math.sin(yw), fz = Math.cos(yw);
  blueTornado(p, d + 0.15, 2.3, 3.2, WA); handFx(p, d, [WA.b, WA.b2, WA.w], 1, 6);
  for (let i = 0; i < 4; i++) A.later(i * d / 4, () => { const P = posOf(p); breathArc(P.x, P.y || 0, P.z, yw + i * 1.7, 0, 2.6, 260, (i % 2 ? 1 : -1) * 0.2, 0.9 + i * 0.2, 0.32); });
  if (near(x, z)) A.noise(d, 0.14, 1300);
  A.later(d, () => {
    if (!p.alive) return;
    p.fighter.playAnim('dashslash', 0.45); breathArc(x, y, z, yw, 0, 3.4, 170, 0.25); let last = -9;
    dragonRush(x, y, z, yw, m.len, T, { pal: DRG.water, pal2: DRG.fire, turn: K.turn, n: 22, R: 0.95, up: 1.9, amp: 0.95,
      tick(h, hot) { const c = hot ? FI : WA, w = (h[0] - x) * fx + (h[2] - z) * fz; A.burst(h[0], h[1], h[2], Math.random() < 0.5 ? c.b : c.b2, 4, 5, 0.5, 0.18, hot ? -3 : 8); if (w - last > 2.4) { last = w; A.groundRing(h[0], y, h[2], hot ? FI.b : WA.b2, K.w, 0.5); A.burst(h[0], y + 0.3, h[2], hot ? FI.b2 : WA.w, 7, 5, 0.6, 0.15, hot ? -4 : 9); if (hot) blueFlamePillar(h[0], y, h[2], 0.6, 2.4, 0.5, FI.b, FI.b2); } },
      onTurn(tx, ty, tz) { A.boom(tx, ty, tz, 2.4, FI.b, 0); shockRing(tx, ty, tz, yw, 1.8, FI.b2, 0.45); A.burst(tx, ty, tz, '#eef6fa', 26, 7, 0.9, 0.32, -2); A.burst(tx, ty, tz, FI.b2, 24, 9, 0.5, 0.16, -2); if (near(tx, tz, 70)) { A.sfx.fire(); A.tone(120, 0.6, 'sawtooth', 0.1, 160); } } }); // hơi nước bùng lên lúc hoá lửa
    if (near(x, z, 60)) { A.sfx.roar(); A.noise(T, 0.18, 700); } shakeNear(x + fx * 8, z + fz * 8, 26, 0.45);
  });
}
// người ra chiêu bị server dời quanh mục tiêu: quay mặt vào mục tiêu, để lại bóng mờ
function circleStep(m, p, c, mv, dur) {
  if (isMe(p)) g0().L.yaw = m.yaw; p.yaw = m.yaw; if (mv) p.fighter.playAnim(mv, dur);
  const n = Math.min(4, Math.max(1, Math.round(Math.hypot(m.x2 - m.x, m.z2 - m.z) / 1.2))); for (let i = 0; i < n; i++) ghostFig(m.x + (m.x2 - m.x) * i / n, m.y || 0, m.z + (m.z2 - m.z) * i / n, m.yaw, c, 0.3, 0.4, 1, true);
}
// E Nhật Thủy Luân Vũ: dòng nước cuốn theo bước chạy vòng tròn quanh mục tiêu
function suiWheelHitFx(m, p, K) {
  circleStep(m, p, WA.b, ['slash', 'backslash', 'sweep'][m.i % 3], 0.2);
  const s = m.i % 2 ? 1 : -1; breathArc(m.tx, m.ty, m.tz, m.yaw + Math.PI, 0, 3, 150, s * 0.3, 0.8 + (m.i % 3) * 0.35, 0.42, -1); breathArc(m.x2, m.ty, m.z2, m.yaw, 0, 2.5, 170, s * 0.7, 1.15, 0.28, s);
  impactStar(m.tx, m.ty + 1.2, m.tz, m.yaw, 0.6); A.burst(m.tx, m.ty + 1.1, m.tz, WA.b2, 10, 5, 0.4, 0.11, 7);
  if (near(m.tx, m.tz)) { A.sfx.swing(); A.noise(0.1, 0.16, 1500 + m.i * 90); } shakeNear(m.tx, m.tz, 12, 0.14);
}
function suiWheelWindFx(m, p) {
  circleStep(m, p, FI.b, 'raise', m.d * 1.15); sunRedBlade(p, tNow() + 900); handFx(p, m.d + 0.1, [FI.b, FI.b2, FI.deep], 1, -5, 0.7);
  const sun = sunDisc(1.1); A.addFx(sun, m.d + 0.35, (u) => { const P = posOf(p), yw = yawOf(p); sun.position.set(P.x - Math.sin(yw) * 0.9, (P.y || 0) + 1.9, P.z - Math.cos(yw) * 0.9); sun.rotation.set(0, yw, 0); sun.scale.setScalar(Math.min(1, u * 3) * (u > 0.8 ? (1 - u) * 5 : 1) + 0.01); });
  if (near(m.tx, m.tz)) A.tone(180, m.d, 'sawtooth', 0.08, 340);
}
function suiWheelFinFx(m, p, K) {
  const { x, y, z, r } = m, P = posOf(p), yw = m.yaw; p.fighter.playAnim('chop', 0.4);
  breathArc(P.x, P.y || 0, P.z, yw, 1, 4.6, 190, 0.5, 1.2, 0.45); breathArc(P.x, P.y || 0, P.z, yw, 1, 4.2, 170, 1.45, 1.6, 0.45); breathArc(x, y, z, yw + 1, 0, r, 340, 0.08, 0.5, 0.45, -1);
  impactStar(x, y + 1.2, z, yw, 2.2); blastDome(x, y, z, r, [[FI.deep, 0.45, 1], [FI.b, 0.5, 0.7], [FI.w, 0.85, 0.36]], 0.6); groundCrack(x, y, z, r * 0.6, FI.b);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; blueFlamePillar(x + Math.sin(a) * r * 0.6, y, z + Math.cos(a) * r * 0.6, 0.45, 2.6, 0.55, FI.b, FI.b2); }
  A.burst(x, y + 1, z, FI.b2, 30, 10, 0.6, 0.17, -2); if (near(x, z, 60)) { A.sfx.smash(); A.sfx.fire(); A.noise(0.35, 0.32, 600); } shakeNear(x, z, 24, 0.6);
}
// C Thủy Nhật Luân Hộ Thể: xoáy nước m.w giây rồi thành lớp lửa Mặt Trời tới hết m.d giây
function guardSwirl(p, tok, sec, pal, fire) {
  const grp = new THREE.Group(), rings = [], vm = basic(pal.b, 0.16, { side: THREE.DoubleSide }), shell = new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 16), vm); shell.position.y = 1.1; grp.add(shell);
  for (let i = 0; i < 4; i++) { const h = new THREE.Group(), s = new THREE.Group(), mt = basic([pal.b, pal.b2, pal.deep, pal.w][i], 0.8, { side: THREE.DoubleSide }), R = 1.55 + (i % 2) * 0.16; for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(crescentGeo(R, 0.34 - i * 0.05, 0.2, 2.7), mt); b.rotation.set(Math.PI / 2, 0, k * Math.PI); s.add(b); } h.position.y = 0.45 + i * 0.44; h.rotation.set((i % 2 ? 1 : -1) * 0.22, 0, (i > 1 ? 1 : -1) * 0.2); h.add(s); grp.add(h); rings.push([s, mt, i % 2 ? -1 : 1]); }
  A.addFx(grp, sec, (u) => {
    const t = u * sec, P = posOf(p), k = Math.min(1, t / 0.2) * Math.min(1, (sec - t) / 0.2), on = p.suiG === tok && p.alive !== false && p.fighter.group.visible; grp.visible = on; if (!on) return;
    grp.position.set(P.x, P.y || 0, P.z); grp.scale.setScalar(0.7 + 0.3 * k + tok.hit * 0.12); tok.hit = Math.max(0, tok.hit - 0.05); vm.opacity = (isMe(p) ? 0.1 : 0.18) * k + tok.hit * 0.15;
    rings.forEach(([s, mt, dir], i) => { s.rotation.y = dir * t * (7 + i); mt.opacity = 0.8 * k; });
    const a = Math.random() * PI2, q = rnd(1.1, 1.7); A.burst(P.x + Math.sin(a) * q, (P.y || 0) + rnd(0.1, 2.2), P.z + Math.cos(a) * q, [pal.b, pal.b2, pal.w][(Math.random() * 3) | 0], 1, 1.8, 0.5, 0.12, fire ? -5 : 6);
  });
}
function suiGuardFx(m, p, K) {
  const tok = p.suiG = { hit: 0 }; p.fighter.playAnim('spin3', 0.55);
  guardSwirl(p, tok, m.w + 0.15, WA, false); A.groundRing(m.x, m.y, m.z, WA.b2, 3, 0.5); breathArc(m.x, m.y || 0, m.z, yawOf(p), 0, 2.6, 340, 0, 0.9, 0.4);
  A.later(m.w, () => { if (p.suiG === tok && p.alive) guardSwirl(p, tok, m.d - m.w, FI, true); });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.noise(0.5, 0.16, 1200); }
  if (isMe(p)) banner('🌊 Hộ thể ' + m.d + ' giây: giảm ' + Math.round(K.red * 100) + '% sát thương, phản công kẻ đánh trúng', K.ui, 1.8);
}
function suiBurstFx(m, p) {
  const { x, z, r } = m, y = m.y || 0; p.fighter.playAnim('scream', 0.5); A.burst(x, y + 1, z, '#eef6fa', 24, 6, 0.9, 0.3, -2);
  for (let i = 0; i < 3; i++) breathArc(x, y, z, i * 2.1, 1, r * 0.95, 330, (i - 1) * 0.18, 0.7 + i * 0.4, 0.45, i % 2 ? -1 : 1);
  A.boom(x, y + 1, z, r * 0.4, FI.b, 1); waveRing(x, y, z, r, FI.b2, 0.45); for (let i = 0; i < 8; i++) { const a = i / 8 * PI2; blueFlamePillar(x + Math.sin(a) * r * 0.55, y, z + Math.cos(a) * r * 0.55, 0.4, 2.2, 0.5, FI.b, FI.b2); }
  if (near(x, z, 60)) { A.sfx.fire(); A.sfx.boom(0.6); } shakeNear(x, z, 18, 0.4);
}
function suiCounterFx(m, p) {
  const yw = Math.atan2(m.x2 - m.x, m.z2 - m.z), c = m.f ? FI : WA, tl = rnd(-0.6, 0.6); if (p.suiG) p.suiG.hit = 1;
  A.later(0.05, () => { breathArc(m.x, m.y || 0, m.z, yw, m.f, 2.6, 150, tl); flyingSlash(m.x + Math.sin(yw), (m.y || 0) + 1.2, m.z + Math.cos(yw), yw, Math.max(1, Math.hypot(m.x2 - m.x, m.z2 - m.z) - 0.8), 1.5, tl, c.b, c.w, 0.18); });
  A.later(0.12, () => { impactStar(m.x2, m.y2 + 1.1, m.z2, yw, 0.8); A.burst(m.x2, m.y2 + 1.1, m.z2, c.b2, 12, 6, 0.4, 0.13, m.f ? -3 : 7); });
  if (near(m.x, m.z)) { A.sfx.block(); A.sfx.swing(); }
}
// Z Thập Tam Hình. Rồng nước và rồng lửa bay vòng ngược pha quanh mục tiêu suốt chiêu; từng thức vẽ ở SUN_FORMS
function sunFormsStartFx(m, p, K) {
  const st = p.sforms = { x: m.tx, y: m.ty, z: m.tz, fin: 0 }, x = m.x, y = m.y || 0, z = m.z, life = m.tot + 0.7; p.fighter.playAnim('iaicharge', m.d + 0.05); sunRedBlade(p, tNow() + (m.tot + 0.5) * 1000);
  handFx(p, m.tot, [FI.b, FI.b2, WA.b, WA.b2], 0.9, -3, 0.7); bodyAura(p, m.d, [WA.b, FI.b, FI.b2], 0.9); breathArc(x, y, z, m.yaw, 0, 4, 330, 0.1, 0.4, m.d, 1); A.later(m.d * 0.5, () => breathArc(x, y, z, m.yaw, 1, 3.4, 330, -0.1, 0.9, m.d * 0.6, -1));
  A.spName(x, y + 2.9, z, K); if (near(x, z, 70)) { A.sayLine(x, y + 3.6, z, K.say, K.ui); A.tone(110, m.d, 'sawtooth', 0.1, 220); A.noise(m.d, 0.14, 900); skyDim(m.tot, 'radial-gradient(circle at 50% 40%,rgba(255,120,30,.05),rgba(50,8,20,.42))'); }
  const D = [yjDragon(DRG.water, 18, 0.62), yjDragon(DRG.fire, 18, 0.62)], grp = new THREE.Group(), cur = { x: m.tx, z: m.tz }; for (const d of D) grp.add(d.grp);
  A.addFx(grp, life, (u) => {
    const t = u * life; cur.x += (st.x - cur.x) * 0.12; cur.z += (st.z - cur.z) * 0.12; const up = st.fin ? (st.up = (st.up || 0) + 0.3) : 0;
    D.forEach((d, j) => {
      const at = (s) => { const w = (t * 3.4 - s * 0.115) * (j ? -1 : 1) + j * Math.PI, R = K.rad * 0.82; return [cur.x + Math.sin(w) * R, st.y + 6 + j * 1.3 + Math.sin(w * 2 + j) * 0.8 + up, cur.z + Math.cos(w) * R]; };
      d.head.position.set(...at(0)); d.segs.forEach((s, i) => s.position.set(...at((i + 1) * d.SPC))); d.pose(at(-0.6), t); d.size(Math.min(1, t / 0.4) * Math.min(1, Math.max(0, (life - t) / 0.45))); d.jaw.rotation.x = 0.5 + Math.sin(t * 15) * 0.2;
      const s = d.segs[(Math.random() * 18) | 0].position; A.burst(s.x, s.y, s.z, j ? FI.b2 : WA.b2, 1, 1.5, 0.5, 0.15, j ? -4 : 8);
    });
  });
}
// mỗi thức: (tâm mục tiêu x, y, z, hướng chém yw, bán kính R, tin m, người p)
const SUN_FORMS = [
  (x, y, z, yw, R) => { breathArc(x, y, z, yw, 0, R, 210, 0.12, 0.9, 0.5); A.later(0.05, () => breathArc(x, y, z, yw, 1, R * 0.92, 210, 0.12, 1.2, 0.5)); },                                   // 1 Viên Vũ: một vòng cung lớn, lửa đuổi theo nước
  (x, y, z, yw, R, m) => { breathArc(m.x2, y, m.z2, yw + Math.PI / 2, 1, 4.4, 350, Math.PI / 2, 2.4, 0.5); breathArc(x, y, z, yw, 0, R * 0.8, 350, 0, 0.6, 0.45, -1); },                       // 2 Bích La Thiên: vòng tròn dựng đứng 360°
  (x, y, z, yw, R) => { breathArc(x, y, z, yw + 0.5, 1, R * 0.9, 190, 0.35, 1.2, 0.4); A.later(0.1, () => breathArc(x, y, z, yw - 0.5, 1, R * 0.9, 190, -0.35, 1.2, 0.4, -1)); },             // 3 Liệt Nhật Hồng Kính: hai nhát liên tiếp trái - phải
  (x, y, z, yw, R) => { for (let i = 0; i < 3; i++) breathArc(x, y, z, yw + i * 2.1, i !== 1, R * (1 - i * 0.16), 340, 0, 0.5 + i * 0.9, 0.5, i % 2 ? -1 : 1); },                                // 4 Ảnh Nhật Hồng: ba vòng xoay rộng chồng tầng
  (x, y, z, yw, R, m) => { breathArc(x, y, z, yw + Math.PI / 2, 1, 4.6, 200, Math.PI / 2, 2.2, 0.45, -1); groundCrack(x, y, z, 3.4, FI.b); blueFlamePillar(x, y, z, 1.1, 6, 0.55, FI.b, FI.b2); breathArc(m.x2, y, m.z2, yw, 0, 5, 220, 0.2, 0.7, 0.4); }, // 5 Hỏa Xa: nhảy qua đầu, chém từ trên xuống
  (x, y, z, yw, R) => { for (const s of [-1, 1]) dragonRush(x - Math.sin(yw + s * 0.5) * 7, y, z - Math.cos(yw + s * 0.5) * 7, yw + s * 0.5, 14, 0.34, { pal: s > 0 ? DRG.fire : DRG.water, n: 9, R: 0.55, up: 1.5, amp: 0.7, tick: (h) => A.burst(h[0], h[1], h[2], s > 0 ? FI.b2 : WA.b2, 4, 4, 0.4, 0.15, s > 0 ? -3 : 7) }); breathArc(x, y, z, yw, 1, R * 0.7, 300, 0, 1.4, 0.45); }, // 6 Long Đầu Vũ: hai rồng bắt chéo qua mục tiêu
  (x, y, z, yw, R) => { for (let i = 0; i < 5; i++) A.later(i * 0.035, () => breathArc(x, y, z, yw + i * 1.25, i % 2 === 0, R * (0.95 - i * 0.14), 200, 0.1, 0.3 + i * 0.8, 0.45)); },             // 7 Nhật Huy: xoắn ốc cuộn lên cao
  (x, y, z, yw, R, m) => { const dx = m.x2 - m.x, dz = m.z2 - m.z; for (let i = 0; i < 4; i++) { const k = i / 3; ghostFig(m.x + dx * k, y, m.z + dz * k, yw, FI.b2, 0.45, 0.5, 1, true); breathArc(m.x + dx * k, y, m.z + dz * k, Math.atan2(dx, dz), i % 2, 5.2, 170, (i % 2 ? 1 : -1) * 0.5, 1.2, 0.42); } A.groundRing(x, y, z, FI.b2, R, 0.5); }, // 8 Phi Luân Dương Viêm: lao xuyên qua, hơi nóng để lại bóng mờ
  (x, y, z, yw, R, m) => { const s = sunDisc(2); A.addFx(s, 0.55, (u) => { s.position.set(x + Math.sin(yw) * 4, y + 3.4 - u, z + Math.cos(yw) * 4); s.rotation.y = yw; s.scale.setScalar(Math.sin(Math.min(1, u * 1.4) * Math.PI) + 0.01); }); breathArc(x, y, z, yw, 1, R * 0.85, 250, Math.PI - 0.25, 2.2, 0.48, -1); breathArc(m.x2, y, m.z2, yw + Math.PI / 2, 0, 3.4, 300, Math.PI / 2, 1.9, 0.42); }, // 9 Tà Dương Chuyển Thân: lộn ngược chém ngược
  (x, y, z, yw, R) => { for (let i = 0; i < 4; i++) { const a = yw + i * Math.PI / 2; A.later(i * 0.03, () => breathArc(x + Math.sin(a) * 2.6, y, z + Math.cos(a) * 2.6, a, i % 2 === 0, R * 0.7, 150, (i % 2 ? 1 : -1) * 0.4, 1.2, 0.42)); } }, // 10 Hỏa Hồng Cầu: chuỗi vòng cung toả bốn hướng
  (x, y, z, yw, R) => { for (let i = 0; i < 7; i++) A.later(i * 0.03, () => { const a = Math.random() * PI2; breathArc(x + Math.sin(a) * R * 0.25, y, z + Math.cos(a) * R * 0.25, a, i % 3 > 0, R * rnd(0.45, 0.8), 180, rnd(-0.9, 0.9), rnd(0.8, 2.4), 0.36, i % 2 ? 1 : -1); }); }, // 11 Nhật Viêm Vũ: chém loạn liên tục
];
const formName = (m, p, K, i) => { const s = 'Thức ' + (i + 1) + ' · ' + K.forms[i].n; if (isMe(p)) banner(s, K.ui, 0.5); else if (near(m.tx, m.tz, 50)) A.dmgText(m.x2, (m.y || 0) + 3, m.z2, s, 'ammo'); };
function sunFormFx(m, p, K) {
  const st = p.sforms, y = m.ty || 0, i = m.i; if (st) Object.assign(st, { x: m.tx, y, z: m.tz });
  circleStep(m, p, i % 2 ? FI.b : WA.b, ['sweep', 'spin3', 'slash', 'spin3', 'jumpslash', 'dashslash', 'spin3', 'dashslash', 'flip', 'backslash', 'dualslash'][i], i === 1 || i === 8 ? 0.3 : 0.26);
  if (isMe(p) && (i === 4 || i === 8)) { const L = g0().L; L.vy = 6.5; L.grounded = false; } // thức nhảy / lộn người
  SUN_FORMS[i](m.tx, y, m.tz, m.yaw, K.rad, m, p); formName(m, p, K, i);
  impactStar(m.tx, y + 1.2, m.tz, m.yaw, 0.9); A.burst(m.tx, y + 1.1, m.tz, i % 2 ? FI.b2 : WA.b2, 14, 8, 0.45, 0.14, 0); A.groundRing(m.tx, y, m.tz, i % 2 ? FI.b : WA.b, K.rad, 0.4);
  if (near(m.tx, m.tz, 60)) { A.sfx.swing(); A.noise(0.12, 0.2, i % 2 ? 800 : 1700); if (i === 5) A.sfx.roar(); } shakeNear(m.tx, m.tz, 22, 0.24);
}
function sunFormWindFx(m, p, K) {
  circleStep(m, p, FI.b2, 'raise', m.d * 1.2); formName(m, p, K, m.i); const st = p.sforms; if (st) Object.assign(st, { x: m.tx, y: m.ty, z: m.tz });
  gatherTo(() => { const h = handPos(p); return [h.x, h.y + 0.8, h.z]; }, m.d, FI.b2, 22); breathArc(m.tx, m.ty || 0, m.tz, m.yaw, 0, K.rad, 350, 0, 0.3, m.d + 0.1, 1);
  const sun = sunDisc(3.4); A.addFx(sun, m.d + 1, (u) => { const k = u < 0.25 ? u * 4 : u > 0.75 ? (1 - u) * 4 : 1; sun.position.set(m.tx + Math.sin(m.yaw) * 7, (m.ty || 0) + 3 + Math.min(1, u * 3) * 3, m.tz + Math.cos(m.yaw) * 7); sun.rotation.y = m.yaw; sun.scale.setScalar(k + 0.01); }); // mặt trời mọc sau lưng mục tiêu
  if (near(m.tx, m.tz, 60)) A.tone(90, m.d, 'sawtooth', 0.13, 380);
}
function sunFormFinFx(m, p, K) {
  const { x, z, r } = m, y = m.y || 0, st = p.sforms; if (st) st.fin = 1; p.fighter.playAnim('sweep', 0.5);
  for (let i = 0; i < 4; i++) A.later(i * 0.06, () => breathArc(x, y, z, m.yaw + i * 1.6, i % 2 === 0, r * (1 - i * 0.12), 345, (i % 2 ? 1 : -1) * 0.1, 0.6 + i * 0.8, 0.7, i % 2 ? -1 : 1));
  impactStar(x, y + 1.5, z, m.yaw, 3.4); blastDome(x, y, z, r, [[FI.deep, 0.34, 1], [FI.b, 0.42, 0.7], [FI.w, 0.85, 0.32]], 0.9); waveRing(x, y, z, r, FI.b2, 0.55); waveRing(x, y, z, r * 0.8, WA.b2, 0.7, 0.1); groundCrack(x, y, z, 7, FI.b);
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI2, q = r * (i % 2 ? 0.75 : 0.45); A.later(i % 3 * 0.05, () => blueFlamePillar(x + Math.sin(a) * q, y, z + Math.cos(a) * q, 0.7, 4 + Math.random() * 3, 0.7, i % 2 ? WA.b : FI.b, i % 2 ? WA.b2 : FI.b2)); }
  blueFlamePillar(x, y, z, 2, 14, 0.9, FI.b, FI.w); A.burst(x, y + 1, z, FI.b2, 50, 14, 0.8, 0.22, -1); A.burst(x, y + 1, z, WA.b2, 40, 13, 0.8, 0.18, 8);
  if (near(x, z, 80)) { A.sfx.boom(1); A.sfx.smash(); A.sfx.fire(); A.noise(0.8, 0.4, 480); } shakeNear(x, z, r + 25, 1);
}
const SUNM = {};
function sunRedBlade(p, until) { // đổi vật liệu lưỡi kiếm sang đỏ thẫm phát sáng tới until (ms), rồi trả lại
  const f = p.fighter, objs = [f.wobj, f.wobj2].filter(Boolean), saved = [];
  if (!SUNM.red) SUNM.red = new THREE.MeshLambertMaterial({ color: '#b00818', emissive: '#7a0410' });
  for (const o of objs) o.traverse((c) => { if (c.isMesh && c.material !== SUNM.red) { saved.push([c, c.material]); c.material = SUNM.red; } });
  p.sunRedUntil = until; // mốc để lần đổi kiếm sau không bị lần trước trả lại
  rt((until - tNow()) / 1000 + 0.05, () => { if (p.sunRedUntil !== until) return; for (const [c, mat] of saved) if (c.material === SUNM.red) c.material = mat; });
}
function sunDisc(r) { // mặt trời đỏ: lõi + quầng + tia
  const grp = new THREE.Group(), core = new THREE.Mesh(new THREE.CircleGeometry(r, 40), basic('#ff2a10', 0.75, ADD2)), halo = new THREE.Mesh(new THREE.RingGeometry(r * 1.02, r * 1.6, 48), basic('#c8101e', 0.4, ADD2));
  const inner = new THREE.Mesh(new THREE.CircleGeometry(r * 0.6, 32), basic('#ffb04a', 0.6, ADD2)); inner.position.z = 0.01;
  grp.add(halo, core, inner);
  for (let i = 0; i < 12; i++) { const ray = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.16, r * 0.9), basic('#ff6a1a', 0.5, ADD2)), a = i / 12 * Math.PI * 2; ray.position.set(Math.sin(a) * r * 1.5, Math.cos(a) * r * 1.5, -0.01); ray.rotation.z = -a; grp.add(ray); }
  return grp;
}

/* ---- Zenitsu */
// C: sấm bọc hai chân, khí vàng quanh người; đòn thường thành nhát chém sấm (heroAttackFx)
function zenOnFx(m, p, K) {
  const until = p.zenUntil = tNow() + m.d * 1000;
  p.fighter.playAnim('qcharge', 0.4);
  legBolts(p, m.d, K.c);
  bodyAura(p, m.d, [K.c, '#ffffff'], 0.5, () => p.zenUntil === until);
  A.groundRing(m.x, m.y, m.z, K.c, 2.4, 0.4); A.burst(m.x, m.y + 0.4, m.z, K.c, 22, 6, 0.4, 0.1, 0);
  for (let i = 0; i < 3; i++) A.later(i * 0.05, () => { const P = posOf(p), a = Math.random() * 6.28; A.zigzag3(P.x, P.y + 2.2, P.z, P.x + Math.sin(a) * 1.5, P.y, P.z + Math.cos(a) * 1.5, i % 2 ? '#ffffff' : K.c, 0.6); });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.noise(0.2, 0.25, 3200); A.tone(900, 0.2, 'square', 0.05, 600); }
  if (isMe(p)) banner('⚡ Thần tốc: +' + Math.round(K.spd * 100) + '% tốc chạy, đòn thường hoá nhát chém sấm trong ' + m.d + ' giây', K.ui, 2.2);
}
// hết Thần tốc: nhát chém sấm 180% rồi kiệt sức (chậm)
function zenEndFx(m, p, K) {
  p.zenUntil = 0;
  const x = m.x, y = m.y, z = m.z, yw = m.yaw;
  p.fighter.playAnim('dashslash', 0.4);
  A.crescent(x, y, z, yw, K.c, m.len, m.arc, 0.2, 0.32, 1.1); A.crescent(x, y, z, yw, '#ffffff', m.len * 0.85, m.arc * 0.85, 0.2, 0.26, 1.15); A.glowArc(x, y, z, yw, K.c, m.len * 1.05, m.arc, 0.2, 0.36, 1.1, 0.55, 0.7);
  for (let i = 0; i < 5; i++) { const a = yw + (i / 4 - 0.5) * m.arc * Math.PI / 180, r = m.len * (0.6 + Math.random() * 0.4); A.zigzag3(x + Math.sin(yw) * 0.6, y + 1.1, z + Math.cos(yw) * 0.6, x + Math.sin(a) * r, y + 0.4 + Math.random(), z + Math.cos(a) * r, i % 2 ? '#ffffff' : K.c, 0.8); }
  if (near(x, z)) { A.noise(0.35, 0.3, 2600); A.tone(120, 0.3, 'sawtooth', 0.08, -60); }
  shakeNear(x, z, 12, 0.25);
  if (isMe(p)) { const L = g0().L; L.slowK = L.slowT > 0 ? Math.min(L.slowK || 0.5, m.sk) : m.sk; L.slowT = Math.max(L.slowT || 0, m.sl); banner('😮‍💨 Kiệt sức: chậm ' + Math.round((1 - m.sk) * 100) + '% trong ' + m.sl + ' giây', '#cfcfcf', 1.8); }
}
// màu rồng (mô hình Thần Long của Dương Tiễn, dragon.js): lửa Tanjiro · sấm Zenitsu · sét Sasuke · bạch long và hắc long chú linh của Geto
const DRG = {
  fire: { w: '#ff6a1c', w2: '#e03c12', g: '#ffd23a', eye: '#fff6c8', pupil: '#5a0a00', halo: '#ff7a2a', em: '#7a1e02' },
  thunder: { w: '#ffd838', w2: '#f2a81c', g: '#fffbe0', eye: '#ffffff', pupil: '#2a5aff', halo: '#ffe27a', em: '#6a4400' },
  storm: { w: '#4f9dff', w2: '#2b5ce6', g: '#eafaff', eye: '#ffffff', pupil: '#3a1aff', halo: '#8ad8ff', em: '#123a9c' },
  white: { w: '#ffffff', w2: '#e4eaf6', g: '#9db4ea', eye: '#ffd23a', pupil: '#2a0a3a', halo: '#dfeaff', em: '#2c3040' },
  gold: { w: '#ffcc2a', w2: '#f09a14', g: '#fff2b0', eye: '#ff2a1a', pupil: '#3a0000', halo: '#ffdf5a', em: '#8a5200' },
  azure: { w: '#3d8fe0', w2: '#2560b8', g: '#efe0b0', eye: '#ffe14a', pupil: '#3a0a0a', halo: '#6ab8ff', em: '#0a2450' }, // Kaido Z
  water: { w: '#3a9ef0', w2: '#1f6fd4', g: '#e6f8ff', eye: '#ffffff', pupil: '#0a2a6a', halo: '#8ad8ff', em: '#0a3478' },
  moon: { w: '#5a0c1e', w2: '#22060f', g: '#ff5a66', eye: '#ffd23a', pupil: '#5a0008', halo: '#ff2a3a', em: '#38040e' }, // Kokushibou E
  curse: { w: '#1a0e2a', w2: '#0e0618', g: '#8a3af0', eye: '#f0d8ff', pupil: '#5a1ea8', halo: '#7a34e0', em: '#0c0416' },
};
// rồng sấm vàng: cuộn mình sau lưng Zenitsu lúc tụ lực, rồi vút theo đường lướt (thân rồng bám theo vệt đầu rồng)
function thunderDragon(p, yaw, len, d, dt, c, c2) {
  const { grp, head, jaw, segs, N, SPC, pose, size } = yjDragon(DRG.thunder, 24, 0.5);
  const hist = [], total = d + dt + 0.45, sx = Math.sin(yaw), sz = Math.cos(yaw), rxv = Math.cos(yaw), rzv = -Math.sin(yaw);
  let o0 = null;
  A.addFx(grp, total, (u) => {
    const T = u * total, P = posOf(p); let hx, hy, hz, hyaw;
    if (T < d || !o0) { // cuộn mình bên trái (không chắn camera sau lưng), ngóc đầu lên
      const k = Math.min(1, T / 0.25), w = T * 5;
      const fw = 1.6 + Math.cos(w) * 0.5, sd = 2.3 + Math.sin(w) * 0.6; hx = P.x + sx * fw + rxv * sd; hz = P.z + sz * fw + rzv * sd; hy = P.y + 0.9 + k * 1.9 + Math.sin(w * 1.3) * 0.4; hyaw = yaw + Math.cos(w) * 0.6;
      o0 = { x: P.x, y: P.y, z: P.z };
    } else { const k = Math.min(1, (T - d) / (dt * 1.6)); hx = o0.x + sx * (len * k + 2) + rxv * 1.7; hz = o0.z + sz * (len * k + 2) + rzv * 1.7; hy = o0.y + 1.6 + Math.sin(k * Math.PI) * 0.8; hyaw = yaw; } // vút theo đường lướt
    head.position.set(hx, hy, hz); head.rotation.y = hyaw;
    if (!hist.length) for (let k = 1; k <= 40; k++) hist.push([hx + rxv * k * 0.2 + sx * Math.sin(k * 0.45) * 0.9, Math.max(0.5, hy - k * 0.07), hz + rzv * k * 0.2 + sz * Math.sin(k * 0.45) * 0.9]); // thân rồng ban đầu uốn lượn xuống đất
    if (!hist.length || Math.hypot(hx - hist[0][0], hy - hist[0][1], hz - hist[0][2]) > 0.05) hist.unshift([hx, hy, hz]);
    placeBody(segs, hist, SPC);
    pose(null, T); size(Math.min(1, T / 0.2) * (u > 0.85 ? (1 - u) / 0.15 : 1));
    jaw.rotation.x = 0.35 + Math.sin(T * 10) * 0.15;
    if (Math.random() < 0.5) { const s = segs[(Math.random() * N) | 0].position; A.zigzag3(s.x, s.y, s.z, s.x + (Math.random() - 0.5) * 1.6, s.y + (Math.random() - 0.5) * 1.2, s.z + (Math.random() - 0.5) * 1.6, Math.random() < 0.5 ? '#ffffff' : c, 0.4); }
  });
}
// đặt các đốt thân cách đều SPC m dọc theo vệt đầu rồng đã đi qua (hist[0] là mới nhất), bỏ phần vệt thừa
function placeBody(segs, hist, SPC) {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let j = 0, walked = 0;
  segs.forEach((sg, i) => {
    const want = (i + 1) * SPC;
    while (j < hist.length - 1 && walked + dist(hist[j], hist[j + 1]) < want) { walked += dist(hist[j], hist[j + 1]); j++; }
    if (j >= hist.length - 1) { const h = hist[hist.length - 1]; sg.position.set(h[0], h[1], h[2]); return; }
    const a = hist[j], b = hist[j + 1], k = (want - walked) / (dist(a, b) || 1);
    sg.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  });
  if (hist.length > j + 3) hist.length = j + 3;
}
// Z: cúi thấp tụ lực (kiếm loé vàng, sấm quanh người, rồng sấm phía sau) → lướt xuyên chiến trường
function flameThunderFx(m, p, K) {
  const d = m.d, dt = m.dt, x = m.x, y = m.y, z = m.z, yw = m.yaw;
  p.fighter.playAnim('qcharge', d + 0.05); p.fighter.heroEye = { c: '#ffe27a', until: g0().t + d + dt + 0.6 };
  handFx(p, d, [K.c, '#ffffff', K.c2], 1, -2, 0.6);
  A.lineWarn(x, z, yw, m.len, m.w * 2, K.c, d + dt);
  A.spName(x, y + 2.9, z, K); if (near(x, z, 70)) { A.sayLine(x, y + 3.6, z, K.say, K.c); A.tone(70, d, 'sawtooth', 0.1, 120); A.noise(d, 0.12, 2600); }
  A.addFx(new THREE.Group(), d, () => {
    const P = posOf(p);
    if (Math.random() < 0.6) { const a = Math.random() * 6.28, r = 0.6 + Math.random() * 0.8; A.zigzag3(P.x + Math.sin(a) * r, P.y + 0.1, P.z + Math.cos(a) * r, P.x + Math.sin(a + 1) * 0.3, P.y + 0.6 + Math.random() * 1.4, P.z + Math.cos(a + 1) * 0.3, Math.random() < 0.5 ? K.c : '#ffffff', 0.4); }
    if (Math.random() < 0.4) A.burst(P.x, P.y + 0.1, P.z, '#d8c8a8', 2, 3, 0.4, 0.12, 4);
  });
  thunderDragon(p, yw, m.len, d, dt, K.c, K.c2);
  A.later(d, () => {
    const P = posOf(p), ex = P.x + Math.sin(yw) * m.len, ez = P.z + Math.cos(yw) * m.len;
    p.fighter.playAnim('dashslash', dt + 0.3);
    for (let i = 0; i < 3; i++) A.zigzag3(P.x, P.y + 0.8 + i * 0.3, P.z, ex, P.y + 0.8 + i * 0.3, ez, i === 1 ? '#ffffff' : K.c, 2.2);
    A.addFx(new THREE.Group(), dt + 0.05, () => { const Q = posOf(p); ghostFig(Q.x, Q.y, Q.z, yw, K.c, 0.35, 0.55, 1); A.burst(Q.x, Q.y + 0.8, Q.z, '#ffffff', 3, 3, 0.3, 0.1, 0); });
    A.boom(P.x, P.y + 0.8, P.z, 1.4, K.c, 0);
    if (near(P.x, P.z, 80)) { A.noise(0.5, 0.4, 3500); A.sfx.boom(0.6); }
    shakeNear(P.x, P.z, 30, 0.5);
  });
}
// vụ nổ điện dọc đường lướt
function ftBoomFx(m, p, K) {
  const sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), n = Math.max(3, Math.round(m.len / 4)), cx = m.x + sx * m.len / 2, cz = m.z + sz * m.len / 2;
  for (let i = 0; i <= n; i++) A.later(i * 0.025, () => {
    const d = m.len * i / n, x = m.x + sx * d, z = m.z + sz * d;
    A.boom(x, m.y + 0.8, z, m.w * 0.55, i % 2 ? K.c2 : K.c, 0); A.burst(x, m.y + 1, z, i % 2 ? '#ffffff' : K.c, 10, 6, 0.4, 0.12, 0);
    if (i % 3 === 0) A.bolt(x + (Math.random() - 0.5) * m.w, z + (Math.random() - 0.5) * m.w, K.c);
  });
  A.lineWarn(m.x, m.z, m.yaw, m.len, m.w * 2, '#ffffff', 0.3);
  if (near(cx, cz, 80)) { A.sfx.boom(1); A.noise(0.6, 0.35, 1500); }
  shakeNear(cx, cz, m.len / 2 + 15, 0.6);
}

/* ---- Kibutsuji Muzan */
const MZ = {}, MZM = {};
function mzGeo() {
  if (MZ.whip) return MZ;
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  MZ.whip = taperTube(new THREE.CatmullRomCurve3([v(0, 0, 0), v(0.12, 0.3, 0.25), v(-0.08, 0.32, 0.55), v(0.05, 0.1, 0.8), v(0, -0.12, 1)]), 24, 0.12, 0.025); // dài 1 m, kéo dài bằng scale.z
  MZ.curve = new THREE.CatmullRomCurve3([v(0, 0, 0), v(0.15, 0.9, 0.05), v(-0.1, 1.9, -0.05), v(0.05, 2.8, 0.1)]);
  MZ.spike = taperTube(MZ.curve, 20, 0.26, 0.07); MZ.blade = new THREE.ConeGeometry(0.12, 0.8, 4); MZ.ring = new THREE.TorusGeometry(0.2, 0.05, 5, 12); MZ.base = new THREE.CylinderGeometry(0.55, 0.75, 0.25, 10);
  Object.assign(MZM, { bone: new THREE.MeshLambertMaterial({ color: '#e9e2d2' }), flesh: new THREE.MeshLambertMaterial({ color: '#8e1020', emissive: '#2a0006' }), blade: new THREE.MeshLambertMaterial({ color: '#f6f2ea', emissive: '#3a3020' }) });
  return MZ;
}
// Q: 8 xúc tu máu đỏ đen – 4 mọc sau lưng, 2 từ mỗi cánh tay – quét quạt phía trước K.n lần (K.len m), đòn cuối vươn dài và hất tung
function bloodWhip(m, p, K) {
  const G = mzGeo(), T = m.d + m.n * m.every + 0.35, arc = m.arc * Math.PI / 180, grp = new THREE.Group(), pvs = [];
  if (!MZM.dark) MZM.dark = new THREE.MeshLambertMaterial({ color: '#1a0406', emissive: '#300008' });
  // gốc: [ngang (phải +), cao, lùi sau lưng]; k: vị trí trong quạt (-1 trái … 1 phải)
  const roots = [[-0.22, 1.42, 0.28], [0.22, 1.42, 0.28], [-0.12, 1.2, 0.3], [0.12, 1.2, 0.3], [-0.5, 1.05, -0.1], [-0.5, 0.95, -0.25], [0.5, 1.05, -0.1], [0.5, 0.95, -0.25]];
  const ks = [-0.35, 0.35, -0.12, 0.12, -1, -0.7, 1, 0.7];
  roots.forEach((r, j) => { const pv = new THREE.Group(); pv.rotation.order = 'YXZ'; pv.add(new THREE.Mesh(G.whip, j % 2 ? MZM.dark : MZM.flesh)); grp.add(pv); pvs.push({ pv, r, k: ks[j], arm: j >= 4, jit: (Math.random() - 0.5) * 0.18 }); });
  A.addFx(grp, T, (u) => {
    const t = u * T, P = posOf(p), yw = yawOf(p), fx = Math.sin(yw), fz = Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw);
    grp.visible = p.alive && p.fighter.group.visible;
    const w = (t - m.d) / m.every, wi = Math.floor(w), ph = w - wi;
    pvs.forEach((q, j) => {
      q.pv.position.set(P.x + rx * q.r[0] - fx * q.r[2], P.y + q.r[1], P.z + rz * q.r[0] - fz * q.r[2]);
      let len, yo, pitch;
      const rest = q.arm ? q.k * 0.5 : Math.PI + q.k * 1.6;
      if (t < m.d) { const k = t / m.d; len = 0.3 + k * 1.3; yo = rest; pitch = -0.5 - Math.sin(t * 9 + j) * 0.25; } // mọc ra, ngoe nguẩy
      else if (wi >= m.n) { const k = Math.min(1, (t - m.d - m.n * m.every) / 0.35); len = Math.max(0.05, 1.6 * (1 - k)); yo = rest; pitch = -0.5; } // thu về
      else {
        const fin = wi === m.n - 1, dir = wi % 2 ? 1 : -1, sweep = (ph - 0.5) * dir * arc * 0.55;
        const ext = ph < 0.28 ? ph / 0.28 : Math.max(0.25, 1 - (ph - 0.28) / 0.72 * 0.75);
        yo = q.k * arc / 2 * 0.55 + sweep + q.jit; len = 0.5 + ext * (K.len * (fin ? 1.05 : 0.95) - 0.5);
        pitch = (fin ? 0.05 : 0.15) - (1 - ext) * 0.45 + (q.arm ? 0.05 : 0.12);
      }
      q.pv.rotation.set(pitch, yw + yo, 0); q.pv.scale.set(fin2(t) ? 1.35 : 1.1, fin2(t) ? 1.35 : 1.1, len);
    });
  });
  function fin2(t) { return t >= m.d + (m.n - 1) * m.every && t < m.d + m.n * m.every; }
  for (let i = 0; i < m.n; i++) A.later(m.d + i * m.every + 0.07, () => {
    const P = posOf(p), yw = yawOf(p), fin = i === m.n - 1;
    for (let k = 0; k < 2; k++) A.crescent(P.x, P.y, P.z, yw, k ? '#1a0004' : K.c, K.len * (0.85 + k * 0.1), m.arc, (i % 2 ? 0.25 : -0.25) + k * 0.1, 0.24, 0.5 + k * 0.4);
    for (let s = -1; s <= 1; s++) { const aa = yw + s * arc * 0.3, d = K.len * 0.65; A.burst(P.x + Math.sin(aa) * d, P.y + 0.6, P.z + Math.cos(aa) * d, s ? '#5a0610' : K.c, fin ? 14 : 7, 6, 0.45, 0.12, 6); }
    if (fin) { A.groundRing(P.x + Math.sin(yw) * K.len * 0.5, P.y, P.z + Math.cos(yw) * K.len * 0.5, K.c, K.len * 0.5, 0.5); shakeNear(P.x, P.z, 14, 0.25); }
    if (near(P.x, P.z)) { A.noise(0.1, fin ? 0.25 : 0.15, 900); if (fin) A.sfx.smash(); }
  });
}
// E: đập tay xuống đất – biển máu bán kính m.rad trong m.dur giây, gai xương và xúc tu liên tục trồi lên; Muzan trong vùng: +K.spd tốc chạy
function bloodPool(m, p, K) {
  const x = m.x, y = m.y, z = m.z, R = m.rad, T = m.d + m.dur, g = g0();
  const grp = new THREE.Group(), disk = new THREE.Mesh(new THREE.CircleGeometry(R, 48), basic('#5a0008', 0.0)), glow = new THREE.Mesh(new THREE.RingGeometry(R * 0.92, R, 64), basic(K.c, 0, ADD2));
  const inner = new THREE.Mesh(new THREE.CircleGeometry(R * 0.75, 40), basic('#a0101e', 0, ADD2));
  for (const d of [disk, inner, glow]) { d.rotation.x = -Math.PI / 2; grp.add(d); }
  disk.position.y = 0.04; inner.position.y = 0.05; glow.position.y = 0.06; grp.position.set(x, y, z);
  A.addFx(grp, T, (u) => {
    const t = u * T, grow = Math.min(1, Math.max(0, (t - m.d * 0.6) / 0.35)), fade = t > T - 0.5 ? (T - t) / 0.5 : 1;
    grp.scale.set(0.05 + grow * 0.95, 1, 0.05 + grow * 0.95);
    disk.material.opacity = 0.82 * fade; inner.material.opacity = (0.22 + Math.sin(t * 5) * 0.08) * fade; glow.material.opacity = (0.55 + Math.sin(t * 7) * 0.2) * fade;
    inner.rotation.z += 0.01;
    if (isMe(p) && p.alive && t > m.d && t < T) { // tự cộng tốc chạy khi đứng trong biển máu
      const L = g.L;
      if (Math.hypot(L.x - x, L.z - z) <= R && Math.abs((L.y || 0) - y) < 3 && (!(L.buffT > 0.35) || (L.buffK && L.buffK.pool))) { L.buffT = 0.35; L.buffK = { spd: K.spd, pool: 1, label: '🌊 Biển máu +' + Math.round(K.spd * 100) + '% tốc chạy' }; }
    }
  });
  A.later(Math.max(0, m.d - 0.12), () => p.fighter.playAnim('smash', 0.4));
  A.later(m.d, () => {
    A.boom(x, y + 0.4, z, 1.8, K.c, 1); A.groundRing(x, y, z, K.c, R, 0.6); A.groundRing(x, y, z, '#1a0004', R * 0.6, 0.5); groundCrack(x, y, z, R * 0.5, K.c);
    for (let i = 0; i < 3; i++) A.later(i * 0.07, () => A.burst(x, y + 0.5, z, i % 2 ? '#1a0004' : K.c, 24, 7, 0.7, 0.16, 7));
    shakeNear(x, z, 16, 0.3);
    if (near(x, z)) { A.spName(x, y + 2.9, z, K); A.sfx.smash(); A.tone(70, 0.8, 'sawtooth', 0.1, 45); }
  });
  // gai xương + xúc tu máu trồi lên liên tục trong vùng
  for (let t = m.d + 0.15; t < T - 0.3; t += 0.22) A.later(t, () => {
    const aa = Math.random() * 6.28, d = Math.sqrt(Math.random()) * R * 0.92, sx = x + Math.sin(aa) * d, sz = z + Math.cos(aa) * d;
    if (Math.random() < 0.6) boneSpike(sx, sz, false); else poolTentacle(sx, y, sz, K);
    if (Math.random() < 0.5) A.burst(x + Math.sin(aa + 2) * d * 0.8, y + 0.15, z + Math.cos(aa + 2) * d * 0.8, '#8e1020', 4, 2, 0.6, 0.1, 3); // bọt máu sủi
  });
}
// xúc tu máu đỏ đen vươn khỏi mặt máu, quất xuống rồi chìm
function poolTentacle(x, y, z, K) {
  const G = mzGeo(), pv = new THREE.Group(), s = 1.6 + Math.random() * 1.2;
  if (!MZM.dark) MZM.dark = new THREE.MeshLambertMaterial({ color: '#1a0406', emissive: '#300008' });
  pv.rotation.order = 'YXZ'; pv.add(new THREE.Mesh(G.whip, Math.random() < 0.5 ? MZM.dark : MZM.flesh)); pv.position.set(x, y, z);
  const yw = Math.random() * 6.28;
  A.addFx(pv, 0.7, (u) => { const up = u < 0.4 ? u / 0.4 : 1, whip = u < 0.4 ? 0 : (u - 0.4) / 0.6; pv.rotation.set(-1.5 + whip * 1.9, yw, 0); pv.scale.set(1.3, 1.3, Math.max(0.02, s * up * (u > 0.85 ? (1 - u) / 0.15 : 1))); });
  A.burst(x, y + 0.2, z, '#8e1020', 6, 4, 0.4, 0.12, 6);
}
// C: tái tạo tối thượng – thịt đỏ phủ quanh thân, vết thương khép lại; mỗi giây số máu hồi bay lên; mình: liên tục xoá làm chậm / suy yếu
function regenFx(m, p, K) {
  const g = g0(), T = m.d, until = tNow() + T * 1000, gen = p.regenGen = (p.regenGen || 0) + 1;
  p.regenUntil = until;
  p.fighter.playAnim('roarup', 0.6);
  bodyAura(p, T, [K.c, '#5a0610', K.c2], 0.5, () => p.regenGen === gen);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 14), basic(K.c, 0.14, ADD2)), vm = basic('#ff6a7a', 0.55, ADD2);
  for (const [rx, ry] of [[Math.PI / 2, 0], [0.7, 0.5], [-0.6, 1.3]]) { const v = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.025, 6, 40), vm); v.rotation.set(rx, ry, 0); shell.add(v); }
  A.addFx(shell, T, (u) => {
    const P = posOf(p); shell.visible = p.alive && p.regenGen === gen && p.fighter.group.visible;
    shell.position.set(P.x, P.y + 1.05, P.z); shell.scale.set(1, 1.3 + Math.sin(u * T * 6) * 0.05, 1); shell.rotation.y += 0.03;
    if (isMe(p) && p.regenGen === gen) { const L = g.L; if (L.slowT > 0 || L.weakT > 0) { L.slowT = 0; L.slowK = 0; L.weakT = 0; A.updateHud(); } }
  });
  A.burst(m.x, m.y + 1.1, m.z, K.c, 26, 5, 0.7, 0.14, -2); A.groundRing(m.x, m.y, m.z, K.c, 2.8, 0.6);
  if (near(m.x, m.z)) {
    A.spName(m.x, m.y + 2.9, m.z, K); A.tone(140, 0.6, 'sawtooth', 0.06, 90); A.tone(520, 0.5, 'sine', 0.05, 780);
    A.dmgText(m.x, m.y + 3.5, m.z, '🫀 -' + Math.round(K.red * 100) + '% sát thương nhận vào', 'ammo');
    if (m.cl) A.dmgText(m.x, m.y + 4.1, m.z, '🩸 Thanh tẩy: làm chậm · suy yếu', 'ammo');
  }
  if (isMe(p)) banner('🫀 Tái Tạo Tối Thượng ' + T + 's', K.c);
}
function regenTickFx(m, p, K) {
  const P = posOf(p);
  for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28; A.burst(P.x + Math.sin(a) * 0.5, P.y + 0.4 + Math.random() * 1.4, P.z + Math.cos(a) * 0.5, i % 2 ? K.c2 : K.c, 3, 1.5, 0.5, 0.1, -3); } // vết thương khép lại
  A.groundRing(P.x, P.y, P.z, m.low ? '#ff2a3a' : K.c, 1.6, 0.4);
  if (near(P.x, P.z) && m.h > 0) A.dmgText(P.x, P.y + 3.2, P.z, '+' + m.h + (m.low ? ' 🔥' : ''), 'heal');
  if (m.cl && isMe(p)) { const L = g0().L; L.slowT = 0; L.slowK = 0; L.weakT = 0; A.updateHud(); }
}
// Z: hoá quỷ – sóng máu đỏ lan khắp vùng, màn hình nhuốm đỏ một chớp
function demonKingFx(m, p, K) {
  const x = m.x, y = m.y, z = m.z, g = g0();
  p.fighter.playAnim('roarup', 0.9);
  A.spName(x, y + 3.2, z, K); if (near(x, z, 70)) { A.sayLine(x, y + 3.9, z, K.say, K.c); A.sfx.roar(); A.tone(55, 1.2, 'sawtooth', 0.12, 40); }
  A.groundRing(x, y, z, K.c, m.r, 1.0); A.groundRing(x, y, z, '#1a0004', m.r * 0.7, 0.8); A.boom(x, y + 1, z, 2.4, K.c, 1);
  for (let i = 0; i < 5; i++) A.later(i * 0.08, () => A.burst(x, y + 1.2, z, i % 2 ? '#1a0004' : K.c, 30, 7, 0.8, 0.18, i % 2 ? -3 : 5));
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 64), basic(K.c, 0.6, ADD2)); wave.rotation.x = -Math.PI / 2;
  A.addFx(wave, 0.7, (u) => { wave.position.set(x, y + 0.08, z); wave.scale.setScalar(1 + u * m.r); wave.material.opacity = 0.6 * (1 - u); });
  if (Math.hypot(g.L.x - x, g.L.z - z) < m.r + 8) {
    g.shake = Math.max(g.shake, 0.5);
    const cv = A.canvas(); if (cv && !cv.style.filter) { cv.style.filter = 'sepia(0.6) saturate(2.5) hue-rotate(-40deg) brightness(0.85)'; rt(0.35, () => { if (cv.style.filter.startsWith('sepia(0.6)')) cv.style.filter = ''; }); }
  }
}
// xúc tu xương trồi lên từ đất: gốc thịt đỏ, thân trắng nhiều đốt, mũi lưỡi dao
function boneSpike(x, z, fin) {
  const G = mzGeo(), grp = new THREE.Group();
  grp.add(new THREE.Mesh(G.spike, MZM.bone));
  for (let i = 1; i <= 4; i++) { const c = G.curve.getPointAt(i / 5), rg = new THREE.Mesh(G.ring, MZM.flesh); rg.position.copy(c); rg.rotation.x = Math.PI / 2; rg.scale.setScalar(1.1 - i * 0.15); grp.add(rg); }
  const tip = G.curve.getPointAt(1), bl = new THREE.Mesh(G.blade, MZM.blade); bl.position.set(tip.x, tip.y + 0.35, tip.z); bl.scale.set(1, 1, 0.35); grp.add(bl);
  const base = new THREE.Mesh(G.base, MZM.flesh); base.position.y = 0.05; grp.add(base);
  const s = (fin ? 1.5 : 1) * (0.8 + Math.random() * 0.3), y = yAt(x, z);
  grp.position.set(x, y, z); grp.rotation.set(0, Math.random() * 6.28, (Math.random() - 0.5) * 0.3);
  A.addFx(grp, 0.75, (u) => { const k = u < 0.12 ? u / 0.12 : u > 0.6 ? Math.max(0.01, 1 - (u - 0.6) / 0.4) : 1; grp.scale.set(s, s * Math.max(0.01, k), s); });
  A.burst(x, y + 0.3, z, '#8e1020', 10, 6, 0.5, 0.14, 8); A.burst(x, y + 0.3, z, '#5a4a3a', 6, 4, 0.5, 0.14, 8);
}
// mỗi đợt xúc tu: báo trước bằng đĩa đỏ, rồi xúc tu xương đâm lên
function dkWaveFx(m, p, K) {
  for (const [x, z] of m.pts) A.warnDisk(x, z, m.r, m.w, m.fin ? '#ff2a3a' : '#d81e3a');
  A.later(m.w, () => {
    for (const [x, z] of m.pts) { boneSpike(x, z, m.fin); if (m.fin) A.boom(x, 0.6, z, m.r * 0.6, '#d81e3a', 1); }
    const P = posOf(p); if (near(P.x, P.z, 50)) { A.noise(0.25, 0.25, 600); if (m.fin) A.sfx.smash(); }
    if (m.fin) shakeNear(P.x, P.z, 25, 0.35);
  });
}

/* ---- David Martinez */
const SANDE = ['#5affb0', '#4ad8ff', '#b04aff', '#ff4ad8', '#ffe84a'];
// Q Sandevistan: dư ảnh nhiều màu nối đuôi, mắt và cột sống phát sáng xanh; mình: màn hình rực màu
function sandeFx(m, p, K) {
  p.sandeUntil = tNow() + m.d * 1000; p.fighter.heroEye = { c: K.c, until: g0().t + m.d };
  let hue = 0; ghostTrail(p, m.d, () => SANDE[hue++ % SANDE.length], 0.55, 0.45, 0.42);
  bodyAura(p, m.d, [K.c, K.c2, '#ffffff'], 0.35);
  A.groundRing(m.x, m.y, m.z, K.c, 2.4, 0.4); A.burst(m.x, m.y + 1.4, m.z, K.c, 18, 5, 0.5, 0.12, 0);
  if (near(m.x, m.z)) { A.tone(140, 0.5, 'sine', 0.1, -100); A.tone(1800, 0.4, 'sine', 0.03, -1500); }
  if (isMe(p)) {
    const cv = A.canvas(); if (cv && !cv.style.filter) { cv.style.filter = 'saturate(1.6) contrast(1.08) hue-rotate(-12deg)'; rt(m.d, () => { if (cv.style.filter.startsWith('saturate(1.6)')) cv.style.filter = ''; }); }
    banner('⏱️ SANDEVISTAN: đòn đánh thường kế tiếp lao tới mục tiêu', K.ui, 2);
  }
}
// đòn thường trong Sandevistan: lao vút tới mục tiêu (mình tự lướt tới zx, zz), chuỗi dư ảnh cầu vồng
function sandeHit(m, p) {
  const K = SPS.david, g = g0(), yw = Math.atan2(m.tx - m.x, m.tz - m.z), n = 6;
  for (let i = 0; i <= n; i++) { const k = i / n; ghostFig(m.x + (m.zx - m.x) * k, m.y, m.z + (m.zz - m.z) * k, yw, SANDE[i % SANDE.length], 0.5, 0.5, 1); }
  p.fighter.playAnim('dashpunch', 0.35);
  A.later(0.1, () => { const ty = (m.ty || 0) + 1.2; impactStar(m.tx, ty, m.tz, yw, 1.0); A.burst(m.tx, ty, m.tz, K.c, 14, 6, 0.3, 0.1, 0); A.burst(m.tx, ty, m.tz, K.c2, 10, 5, 0.35, 0.1, 0); if (near(m.tx, m.tz)) { A.sfx.swing(); A.noise(0.12, 0.3, 1800); } });
  if (p !== g.me) return;
  const L = g.L, T = 0.1, dx = m.zx - L.x, dz = m.zz - L.z; L.dashT = T; L.dvx = dx / T; L.dvz = dz / T; L.yaw = p.yaw = yw; A.sendState(true);
}
// E Pháo Tay: lướt vòng ra sau lưng mục tiêu (dư ảnh nhiều màu uốn cong), cẳng tay phải bung nòng pháo tụ năng lượng rồi bắn (tin 'hcannon')
const CN = {};
// nòng pháo gắn vào cẳng tay phải: ba cánh giáp xoè ra quanh nòng sáu cạnh, hai vòng cuộn phát sáng; trả về điểm đầu nòng
function armCannon(p, charge, sec, K) {
  if (!CN.barrel) Object.assign(CN, { barrel: new THREE.CylinderGeometry(0.062, 0.078, 0.34, 6), rim: new THREE.CylinderGeometry(0.088, 0.074, 0.07, 6), plate: new THREE.BoxGeometry(0.075, 0.24, 0.02), coil: new THREE.TorusGeometry(0.082, 0.012, 6, 18), orb: new THREE.SphereGeometry(0.1, 14, 10),
    dark: new THREE.MeshLambertMaterial({ color: '#23262e' }), steel: new THREE.MeshLambertMaterial({ color: '#8d97a6' }) });
  const arm = p.fighter.R.el, grp = new THREE.Group(), gun = new THREE.Group(), tip = new THREE.Object3D(), gm = basic(K.c, 0.95), om = basic(K.c, 0.55), wm = basic('#ffffff', 0.9);
  const add = (g, m, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; gun.add(o); return o; };
  add(CN.barrel, CN.dark, -0.12); add(CN.rim, CN.steel, -0.3); const coils = [add(CN.coil, gm, -0.06), add(CN.coil, gm, -0.17)]; coils.forEach((o) => { o.rotation.x = Math.PI / 2; });
  const plates = [0, 1, 2].map((i) => { const pv = new THREE.Group(), b = new THREE.Mesh(CN.plate, CN.steel); pv.rotation.y = i * Math.PI * 2 / 3 + 0.5; b.position.set(0, -0.12, 0.085); const h = new THREE.Group(); h.add(b); pv.add(h); grp.add(pv); return h; });
  const orb = new THREE.Mesh(CN.orb, om), core = new THREE.Mesh(CN.orb, wm); tip.position.y = -0.38; tip.add(orb, core); gun.add(tip); grp.add(gun); grp.position.y = -0.1; arm.add(grp);
  A.addFx(new THREE.Group(), sec, (u) => {
    const T = u * sec, open = Math.min(1, T / 0.12) * Math.min(1, Math.max(0, (sec - T) / 0.12)), kick = T > charge ? Math.max(0, 1 - (T - charge) / 0.22) : 0, ch = T < charge ? T / charge : 0;
    grp.visible = p.alive !== false; gun.scale.set(open, Math.max(0.05, open), open); gun.position.y = kick * 0.13; plates.forEach((h) => { h.rotation.x = -0.55 * open - kick * 0.25; h.scale.setScalar(Math.max(0.05, open)); });
    orb.scale.setScalar(0.01 + ch * (1.25 + Math.sin(T * 60) * 0.15)); core.scale.setScalar(0.01 + ch * 0.6); coils.forEach((o, i) => o.scale.setScalar(1 + ch * 0.18 * Math.sin(T * 40 + i * 2)));
    if (ch > 0 && Math.random() < 0.8) { const v = tip.getWorldPosition(_hv); A.burst(v.x, v.y, v.z, Math.random() < 0.5 ? K.c : K.c2, 1, 1.6, 0.22, 0.08, 0); }
    if (u >= 1) { arm.remove(grp); gm.dispose(); om.dispose(); wm.dispose(); }
  });
  return tip;
}
function cannonStepFx(m, p, K) {
  const g = g0(), x = m.x, y = m.y, z = m.z, x2 = m.x2, z2 = m.z2, y2 = yAt(x2, z2), o = g.players.get(m.tg) || g.mobs.get(m.tg), P = o ? posOf(o) : { x: (x + x2) / 2, z: (z + z2) / 2 };
  // đường vòng qua hông mục tiêu
  const dx = x2 - x, dz = z2 - z, dl = Math.hypot(dx, dz) || 1, cx = P.x + (dz / dl) * 3.2, cz = P.z - (dx / dl) * 3.2, n = 10, at = (t) => [(1 - t) * (1 - t) * x + 2 * t * (1 - t) * cx + t * t * x2, (1 - t) * (1 - t) * z + 2 * t * (1 - t) * cz + t * t * z2];
  for (let i = 0; i < n - 1; i++) { const [ax, az] = at(i / n), [bx, bz] = at(i / n + 0.05), yw = Math.atan2(bx - ax, bz - az); A.later(i * 0.014, () => ghostFig(ax, y + (y2 - y) * (i / n), az, yw, SANDE[i % SANDE.length], 0.45, 0.55, 1, true)); } // dừng trước điểm đáp để không che David
  A.groundRing(x, y, z, K.c, 2.2, 0.35); A.groundRing(x2, y2, z2, K.c2, 1.8, 0.35); A.burst(x, y + 1.2, z, K.c, 16, 5, 0.45, 0.12, 0);
  if (!isMe(p)) { p.x = p.tx = x2; p.z = p.tz = z2; p.yaw = p.tyaw = m.yaw; }
  p.fighter.heroEye = { c: K.c, until: g.t + m.d + 0.5 };
  p.cannonTip = armCannon(p, m.d, m.d + 0.55, K);
  if (near(x, z) || near(x2, z2)) { A.sfx.blink(); A.tone(1500, 0.18, 'sine', 0.04, -1100); A.tone(120, m.d, 'sawtooth', 0.07, 520); }
}
function cannonShotFx(m, p, K) {
  const yw = m.yaw, sx = Math.sin(yw), sz = Math.cos(yw), tip = p.cannonTip && p.cannonTip.getWorldPosition(new THREE.Vector3()), ok = tip && Math.hypot(tip.x - m.x, tip.z - m.z) < 2.5;
  const ax = ok ? tip.x : m.x + sx * 0.9, ay = ok ? tip.y : m.y + 1.3, az = ok ? tip.z : m.z + sz * 0.9, L = Math.max(1.5, m.len), bx = m.x + sx * L, bz = m.z + sz * L, by = (m.ty || 0) + 1.15;
  const at = (k) => [ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k];
  // tia ba lớp: vỏ hồng, thân xanh ngọc (hoà trộn thường nên không cháy trắng trên map sáng), lõi trắng
  const bl = Math.hypot(bx - ax, by - ay, bz - az) || 1, beam = new THREE.Group(), lay = [[0.5, K.c2, 0.55], [0.34, K.c, 0.8], [0.14, '#ffffff', 1]].map(([r, c, o]) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, bl, 14, 1, true), basic(c, o, { side: THREE.DoubleSide })); q.userData.o = o; beam.add(q); return q; });
  beam.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3((bx - ax) / bl, (by - ay) / bl, (bz - az) / bl));
  A.addFx(beam, 0.42, (u) => { const w = u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88; beam.scale.set(w, 1, w); lay.forEach((q) => { q.material.opacity = q.userData.o * Math.min(1, w * 1.6); }); if (u >= 1) lay.forEach((q) => { q.geometry.dispose(); q.material.dispose(); }); });
  impactStar(ax, ay, az, yw, 0.8); shockRing(ax, ay, az, yw, 0.55, '#ffffff', 0.3);
  for (let i = 1; i <= 5; i++) { const [rx, ry, rz] = at(i / 6); A.later(i * 0.022, () => { shockRing(rx, ry, rz, yw, 0.5 + i * 0.07, i % 2 ? K.c : K.c2, 0.4); A.burst(rx, ry, rz, i % 2 ? K.c : K.c2, 7, 4, 0.4, 0.11, 0); }); }
  A.boom(bx, by, bz, 1.5, K.c, 0); A.burst(bx, by, bz, '#ffffff', 16, 7, 0.35, 0.12, 0); A.burst(ax, ay, az, '#cfd6e0', 14, 3, 0.7, 0.16, -1);
  if (near(m.x, m.z)) { A.sfx.smash(); A.noise(0.35, 0.34, 900); A.tone(70, 0.45, 'square', 0.12, -40); }
  shakeNear(m.x, m.z, 20, 0.45);
  if (isMe(p)) { const Lc = g0().L; Lc.kx -= sx * 5; Lc.kz -= sz * 5; Lc.yaw = p.yaw = yw; } // giật lùi
}
// C Quickhack: dòng dữ liệu xanh từ David tới từng mục tiêu, biểu tượng khoá mục tiêu, rồi mã độc bùng nổ
function quickhackFx(m, p, K) {
  const g = g0(); p.fighter.playAnim('glare', 0.5);
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.tone(1200, 0.12, 'square', 0.05, -400); A.tone(1600, 0.12, 'square', 0.04, 300); }
  for (const id of m.ids) {
    const o = objOf(id); if (!o) continue;
    A.addFx(new THREE.Group(), m.d, () => { const P = posOf(p), Q = posOf(o); if (Math.random() < 0.35) A.zigzag3(P.x, P.y + 1.6, P.z, Q.x, (Q.y || 0) + 1.4, Q.z, Math.random() < 0.5 ? K.c : '#ffffff', 0.3); });
    hackIcon(o, m.d + 0.3, K);
    A.later(m.d, () => { const Q = posOf(o); A.burst(Q.x, (Q.y || 0) + 1.2, Q.z, K.c2, 16, 5, 0.4, 0.1, 0); A.burst(Q.x, (Q.y || 0) + 1.2, Q.z, K.c, 12, 4, 0.4, 0.08, 0); A.groundRing(Q.x, Q.y || 0, Q.z, K.c2, 1.4, 0.4); if (o === g.me) glitch(); });
  }
}
// biểu tượng khoá mục tiêu: hai lục giác xoay ngược chiều trên đầu, thu nhỏ dần
function hackIcon(o, sec, K) {
  const grp = new THREE.Group(), mat = basic(K.c, 0.9, ADD), m2 = basic(K.c2, 0.8, ADD);
  const hex = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 4, 6), mat), hex2 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 4, 6), m2); grp.add(hex, hex2);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), mat); b.position.y = s * 0.45; grp.add(b); }
  A.addFx(grp, sec, (u) => {
    const Q = posOf(o); grp.visible = o.alive !== false; grp.position.set(Q.x, (Q.y || 0) + (o.mob && o.rad ? 2.2 + o.rad : 2.7), Q.z); grp.rotation.y = A.camYaw();
    hex.rotation.z += 0.08; hex2.rotation.z -= 0.12; grp.scale.setScalar(1.4 - Math.min(1, u * 3) * 0.4); mat.opacity = 0.9 * (u > 0.85 ? (1 - u) / 0.15 : 1);
  });
}
// màn hình nhiễu sóng một chớp (mình bị hack)
function glitch() { const cv = A.canvas(); if (!cv || cv.style.filter) return; ['hue-rotate(90deg) saturate(2)', 'invert(0.15) hue-rotate(-60deg)', 'hue-rotate(180deg) contrast(1.4)', ''].forEach((f, i) => rt(i * 0.07, () => { cv.style.filter = f; })); }
function cyberEmpFx(m) {
  const K = SPS.david; A.burst(m.x, m.y + 1.2, m.z, K.c, 22, 5, 0.6, 0.12, -2); A.burst(m.x, m.y + 1.2, m.z, K.c2, 14, 4, 0.6, 0.12, -2); A.groundRing(m.x, m.y, m.z, K.c2, 2.2, 0.5);
  if (near(m.x, m.z)) { A.dmgText(m.x, m.y + 3.1, m.z, '⚡ CYBERWARE QUÁ TẢI', 'spn'); A.tone(700, 0.25, 'square', 0.05, 500); }
}
// Z Cyberskeleton: nổ khói đen + tia lửa cam, mặt đất nứt (ngoại hình đổi qua tin 'poss')
function cyberSkelFx(m, p, K) {
  const x = m.x, y = m.y, z = m.z;
  A.spName(x, y + 4.9, z, K); if (near(x, z, 70)) { A.sayLine(x, y + 5.6, z, K.say, K.c); A.sfx.boom(0.8); A.tone(80, 1.0, 'sawtooth', 0.1, 60); A.noise(0.6, 0.2, 1200); }
  A.boom(x, y + 1.2, z, 2.6, K.c, 1); A.groundRing(x, y, z, K.c, 5, 0.7); groundCrack(x, y, z, 3.5, K.c);
  for (let i = 0; i < 6; i++) A.later(i * 0.07, () => A.burst(x, y + 1 + i * 0.3, z, i % 2 ? '#2a2420' : K.c2, 18, 6, 0.7, 0.16, i % 2 ? -2 : 6));
  shakeNear(x, z, 25, 0.6);
}
function skelFinFx(m, p) {
  const K = SPS.david.z, x = m.x, y = m.y, z = m.z, R = m.r;
  p.fighter.playAnim('smash', 0.5);
  A.boom(x, y + 0.8, z, R * 0.55, K.c, 1); A.groundRing(x, y, z, K.c, R, 0.6); A.groundRing(x, y, z, K.c2, R * 0.7, 0.5); groundCrack(x, y, z, R * 0.7, K.c);
  for (let i = 0; i < 3; i++) A.later(i * 0.06, () => A.burst(x, y + 1, z, i === 1 ? '#ffffff' : K.c, 30, 10, 0.7, 0.18, 2));
  if (near(x, z, 70)) { A.sfx.boom(1.2); A.noise(0.8, 0.35, 500); }
  shakeNear(x, z, R + 12, 0.8);
}
// Cyberskeleton Q: hố trọng lực tím tại mục tiêu – vòng xoáy thu dần vào lõi đen, rồi nghiền nát
function gravCrushFx(m, p, K) {
  const x = m.tx, z = m.tz, y = yAt(x, z), d = m.d, R = m.rad, grp = new THREE.Group();
  const vm = basic(K.c2, 0.5, ADD2), cm = basic('#1a0a2a', 0.5, { side: THREE.DoubleSide }), rm = basic(K.c, 0.7, ADD);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 40), cm); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; grp.add(disc);
  const rings = []; for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 5, 40), i % 2 ? rm : vm); r.rotation.x = Math.PI / 2; grp.add(r); rings.push(r); }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), basic('#0a0412', 0.95)), halo = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), vm); core.position.y = halo.position.y = 1.2; grp.add(core, halo);
  grp.position.set(x, y, z);
  A.addFx(grp, d + 0.1, (u) => {
    const T = u * (d + 0.1);
    rings.forEach((r, i) => { const k = 1 - ((T * 1.6 + i / 4) % 1); r.scale.setScalar(0.1 + k); r.position.y = 0.1 + (1 - k) * 1.1; });
    disc.rotation.z += 0.05; core.scale.setScalar(0.6 + u * 0.8); halo.scale.setScalar(0.8 + u + Math.sin(T * 30) * 0.08); cm.opacity = 0.5 * Math.min(1, T / 0.15);
    for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = R * (0.5 + Math.random() * 0.6); A.burst(x + Math.sin(a) * r, y + 0.2 + Math.random(), z + Math.cos(a) * r, Math.random() < 0.6 ? K.c2 : '#ffffff', 1, 0.5, 0.3, 0.1, 0); }
  });
  if (near(m.x, m.z)) A.tone(60, d, 'sawtooth', 0.1, -20);
  A.later(d, () => { A.boom(x, y + 1, z, R * 0.6, K.c2, 1); A.groundRing(x, y, z, K.c, R, 0.5); groundCrack(x, y, z, R * 0.8, K.c2); A.burst(x, y + 1, z, K.c, 26, 8, 0.6, 0.16, 6); if (near(x, z, 60)) { A.sfx.smash(); A.noise(0.5, 0.3, 400); } shakeNear(x, z, R + 12, 0.5); });
}
// Cyberskeleton E: cú đấm khổng lồ, sóng xung kích thẳng phía trước
function titanPunchFx(m, p, K) {
  handFx(p, m.d, [K.c, K.c2], 1, 2, 0.4);
  A.later(m.d, () => {
    const P = posOf(p), yw = m.yaw, fx = P.x + Math.sin(yw) * 1.8, fz = P.z + Math.cos(yw) * 1.8;
    impactStar(fx, P.y + 1.4, fz, yw, 1.6); A.boom(fx, P.y + 1.4, fz, 1.6, K.c, 0);
    shockWave(P.x, P.y, P.z, yw, m.len, m.w, K.c, K.c2, 0.4);
    if (near(P.x, P.z, 60)) { A.sfx.smash(); A.noise(0.4, 0.35, 600); }
    shakeNear(P.x, P.z, m.len + 8, 0.5);
  });
}
// Cyberskeleton C: vòm trọng lực tím bám theo David, vòng sóng thu vào tâm, hạt bị ép rơi xuống
function gravFieldFx(m, p, K) {
  const R = m.r, d = m.d, grp = new THREE.Group(), dm = basic(K.c, 0.12, ADD2), rm = basic(K.c, 0.6, ADD), r2m = basic(K.c2, 0.45, ADD);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), dm); grp.add(dome);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.08, 5, 48), rm); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; grp.add(ring);
  const inner = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.04, 4, 40), r2m); r.rotation.x = Math.PI / 2; r.position.y = 0.1; grp.add(r); inner.push(r); }
  p.fighter.playAnim('raise', 0.5);
  A.addFx(grp, d, (u) => {
    const P = posOf(p), T = u * d; grp.visible = p.alive; grp.position.set(P.x, P.y, P.z);
    inner.forEach((r, i) => r.scale.setScalar(0.08 + (1 - ((T * 0.8 + i / 3) % 1)) * 0.92));
    dm.opacity = (0.1 + Math.sin(T * 6) * 0.03) * Math.min(1, T / 0.2, (d - T) / 0.3); dome.rotation.y += 0.01;
    if (Math.random() < 0.6) { const a = Math.random() * 6.28, r = R * Math.random(); A.burst(P.x + Math.sin(a) * r, P.y + 0.2 + Math.random() * 2, P.z + Math.cos(a) * r, Math.random() < 0.5 ? K.c : K.c2, 1, 0.4, 0.4, 0.09, 8); }
  });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 3.2, m.z, K); A.tone(50, d, 'sine', 0.08, 0); }
}
// Cyberskeleton Z: tụ năng lượng (quả cầu cam phình to, hạt hút vào) → nổ diện rộng
function lastStandFx(m, p, K) {
  const d = m.d;
  p.fighter.playAnim('raise', d + 0.1); p.fighter.heroEye = { c: '#ffffff', until: g0().t + d + 0.5 };
  A.spName(m.x, m.y + 4.9, m.z, K); if (near(m.x, m.z, 80)) { A.sayLine(m.x, m.y + 5.6, m.z, K.say, K.c2); A.tone(60, d, 'sawtooth', 0.14, 300); A.noise(d, 0.2, 900); }
  A.groundRing(m.x, m.y, m.z, K.c, m.r, d + 0.1);
  const grp = new THREE.Group(), sph = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), basic(K.c2, 0.5, ADD)), sph2 = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), basic(K.c, 0.35, ADD)); grp.add(sph, sph2);
  A.addFx(grp, d, (u) => {
    const P = posOf(p); grp.position.set(P.x, P.y + 1.4, P.z); sph.scale.setScalar(0.3 + u * 1.2 + Math.sin(u * 60) * 0.06); sph2.scale.setScalar(0.5 + u * 1.8);
    for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 3 + Math.random() * 3; A.burst(P.x + Math.sin(a) * r, P.y + Math.random() * 3, P.z + Math.cos(a) * r, Math.random() < 0.5 ? K.c : K.c2, 1, 0.3, 0.3, 0.12, 0); }
    shakeNear(P.x, P.z, m.r + 10, 0.1 + u * 0.4);
  });
}
function lastStandBoom(m, p, K) {
  const x = m.x, y = m.y, z = m.z, R = m.r, g = g0();
  A.boom(x, y + 1, z, R * 0.6, '#ffffff', 1); A.boom(x, y + 0.8, z, R * 0.5, K.c, 0);
  A.groundRing(x, y, z, K.c, R, 0.7); A.groundRing(x, y, z, K.c2, R * 0.75, 0.6); A.groundRing(x, y, z, '#ffffff', R * 0.45, 0.5); groundCrack(x, y, z, R * 0.8, K.c);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.4, 48, 1, true), basic(K.c2, 0.55, ADD2));
  A.addFx(wall, 0.5, (u) => { wall.position.set(x, y + 1.2, z); wall.scale.set(0.5 + u * R, 1 - u * 0.4, 0.5 + u * R); wall.material.opacity = 0.55 * (1 - u); });
  for (let i = 0; i < 4; i++) A.later(i * 0.06, () => A.burst(x, y + 1, z, i % 2 ? '#ffffff' : K.c, 40, 12, 0.8, 0.2, 3));
  if (near(x, z, 90)) { A.sfx.boom(1.6); A.noise(1.0, 0.4, 300); }
  if (Math.hypot(g.L.x - x, g.L.z - z) < R + 25) {
    g.shake = Math.max(g.shake, 1.1);
    const cv = A.canvas(); if (cv && !cv.style.filter) { cv.style.filter = 'brightness(2.2) saturate(0.6)'; rt(0.12, () => { if (cv.style.filter.startsWith('brightness(2.2)')) cv.style.filter = ''; }); }
  }
}

/* ---- Sanji: Ifrit Jambe */
// lửa xanh trắng bọc hai ống chân (gắn vào khớp gối nên chạy theo động tác chân) + hạt lửa bốc lên
function legFlames(p, sec, cols, cond) {
  const f = p.fighter, mats = [], parts = []; let done = false;
  for (const leg of [f.LL, f.LR]) {
    if (!leg || !leg.knee) continue;
    for (const [y, h, r, c] of [[-0.24, 0.42, 0.15, cols[0]], [-0.42, 0.3, 0.13, cols[1]]]) { const mt = basic(c, 0.55, ADD), me = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mt); me.scale.set(1.3, h / r, 1.3); me.position.y = y; leg.knee.add(me); mats.push(mt); parts.push(me); }
  }
  A.addFx(new THREE.Group(), sec, (u) => {
    if (done) return;
    if (u >= 1 || !p.alive || p.fighter !== f || (cond && !cond())) { done = true; for (const me of parts) if (me.parent) me.parent.remove(me); return; }
    const T = u * sec; parts.forEach((me, i) => { const k = 1.3 * (1 + Math.sin(T * 25 + i * 1.7) * 0.15); me.scale.x = me.scale.z = k; }); mats.forEach((mt, i) => { mt.opacity = 0.45 + Math.sin(T * 30 + i) * 0.12; });
    if (Math.random() < 0.7) { const leg = Math.random() < 0.5 ? f.LL : f.LR; leg.knee.getWorldPosition(_hv); A.burst(_hv.x + (Math.random() - 0.5) * 0.2, _hv.y - 0.2 - Math.random() * 0.3, _hv.z + (Math.random() - 0.5) * 0.2, cols[(Math.random() * cols.length) | 0], 1, 1, 0.35, 0.1, -5); }
  });
}
function ifritFx(m, p, K) {
  const until = p.ifritUntil = tNow() + m.d * 1000;
  legFlames(p, m.d, [K.c, '#ffffff', '#3a8aff'], () => p.ifritUntil === until);
  p.fighter.playAnim('spinkick', 0.5);
  A.spName(m.x, m.y + 2.9, m.z, K); if (near(m.x, m.z, 55)) { A.sayLine(m.x, m.y + 3.6, m.z, K.say, K.c); A.sfx.fire(); A.tone(300, 0.5, 'sawtooth', 0.05, 400); }
  A.groundRing(m.x, m.y, m.z, K.c, 2.8, 0.6); A.boom(m.x, m.y + 0.4, m.z, 1.4, K.c, 1);
  for (let i = 0; i < 3; i++) A.later(i * 0.07, () => A.burst(m.x, m.y + 0.5, m.z, i % 2 ? '#ffffff' : K.c, 20, 6, 0.6, 0.14, -4));
  if (isMe(p)) { const L = g0().L; L.ifritUntil = until; L.ifritAt = tNow(); banner('💙 Ifrit Jambe ' + m.d + ' giây – bấm Z lần nữa để tung Boeuf Burst', K.ui, 2.6); }
}
// mỗi đòn thường trong Ifrit Jambe: thêm một cú đá lửa xanh
function ifKickFx(m, p, K) {
  const yw = m.yaw;
  p.fighter.playAnim(Math.random() < 0.5 ? 'kick' : 'spinkick', 0.3);
  A.crescent(m.x, m.y, m.z, yw, K.c, 2.6, 150, -0.6, 0.24, 0.6); A.crescent(m.x, m.y, m.z, yw, '#ffffff', 2.2, 130, -0.6, 0.2, 0.65);
  A.burst(m.x + Math.sin(yw) * 1.6, m.y + 0.7, m.z + Math.cos(yw) * 1.6, K.c, 10, 5, 0.3, 0.1, -2);
  if (near(m.x, m.z)) A.noise(0.08, 0.12, 900);
}
// Boeuf Burst: biến mất, hiện trên đầu kẻ địch, đá thẳng xuống (mình tự dịch chuyển rồi lao xuống)
function boeufFx(m, p, K) {
  const g = g0(), tx = m.tx, tz = m.tz, ty = yAt(tx, tz);
  p.ifritUntil = 0;
  A.burst(m.x, m.y + 1, m.z, K.c, 20, 6, 0.4, 0.12, 0); A.afterimage(p, m.x, m.y, m.z, p.yaw, K.c);
  A.warnDisk(tx, tz, K.rad, m.d, K.c);
  legFlames(p, m.d + 0.3, [K.c, '#ffffff', '#3a8aff']);
  A.later(0.12, () => { const P = posOf(p); A.burst(P.x, P.y + 1, P.z, '#ffffff', 16, 5, 0.3, 0.1, 0); p.fighter.playAnim('jumpkick', 0.45); });
  A.later(0.2, () => { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 7, 14, 1, true), basic(K.c, 0.5, ADD2)); A.addFx(col, 0.24, (u) => { col.position.set(tx, ty + 7 - u * 3.5, tz); col.material.opacity = 0.5 * (1 - u * 0.5); }); });
  if (near(tx, tz, 60)) { A.sayLine(tx, ty + 4.2, tz, 'Boeuf Burst!', K.c); A.noise(0.2, 0.2, 3000); }
  if (p !== g.me) return;
  const L = g.L; L.ifritUntil = 0;
  A.later(0.1, () => { if (!p.alive) return; const yw = Math.atan2(tx - L.x, tz - L.z); L.x = tx - Math.sin(yw) * 0.7; L.z = tz - Math.cos(yw) * 0.7; L.y = Math.max(L.y, ty + 5); L.vy = 0; L.grounded = false; L.dashT = 0; L.hover = false; L.yaw = p.yaw = yw; A.sendState(true); });
  A.later(0.24, () => { if (p.alive) { L.vy = -42; L.grounded = false; } });
}
function boeufBoomFx(m, p, K) {
  const x = m.x, z = m.z, y = yAt(x, z), R = m.r;
  p.fighter.playAnim('stomp', 0.4);
  A.boom(x, y + 0.6, z, R * 0.6, K.c, 1); A.boom(x, y + 0.8, z, R * 0.4, '#ffffff', 0);
  A.groundRing(x, y, z, K.c, R, 0.55); A.groundRing(x, y, z, '#ffffff', R * 0.6, 0.45); groundCrack(x, y, z, R * 0.8, K.c);
  const pil = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.35, R * 0.55, 6, 24, 1, true), basic(K.c, 0.5, ADD2));
  A.addFx(pil, 0.6, (u) => { pil.position.set(x, y + 3 * (0.5 + u * 0.5), z); pil.scale.set(1 + u * 0.4, 0.4 + u * 0.8, 1 + u * 0.4); pil.material.opacity = 0.5 * (1 - u); });
  for (let i = 0; i < 3; i++) A.later(i * 0.06, () => A.burst(x, y + 1, z, i === 1 ? '#ffffff' : K.c, 30, 10, 0.7, 0.16, -3));
  if (near(x, z, 70)) { A.sfx.smash(); A.sfx.fire(); A.noise(0.6, 0.35, 600); }
  shakeNear(x, z, R + 14, 0.7);
}

/* ---- Deku Q: St. Louis Smash */
function dekuSmashDash(m, p, K) {
  const d = m.d || K.time / 1000;
  legBolts(p, d + 0.3, K.c); ghostTrail(p, d + 0.02, K.c, 0.7, 0.35, 0.5);
  A.later(d, () => { const P = posOf(p), yw = yawOf(p); p.fighter.playAnim('spinkick', 0.35); A.crescent(P.x, P.y, P.z, yw, K.c, 2.2, 150, -0.4, 0.24, 0.8); if (near(P.x, P.z)) A.sfx.swing(); });
  if (near(m.x, m.z)) A.noise(0.2, 0.2, 2600);
}
function dekuSmashHit(m, p) {
  const K = SPS.deku, yw = m.yaw, ty = (m.ty || 0) + 1.1;
  p.fighter.playAnim('highkick', 0.35);
  A.later(0.05, () => {
    impactStar(m.tx - Math.sin(yw) * 0.3, ty, m.tz - Math.cos(yw) * 0.3, yw, 1.3); shockRing(m.tx, ty, m.tz, yw, 0.9, '#ffffff', 0.35); shockRing(m.tx, ty, m.tz, yw, 1.3, K.c, 0.4);
    A.boom(m.tx, ty, m.tz, 1.2, K.c, 0); A.burst(m.tx, ty, m.tz, '#ffffff', 16, 7, 0.35, 0.1, 0); A.burst(m.tx, ty, m.tz, K.c, 14, 6, 0.4, 0.12, 2);
    const P = posOf(p); A.crescent(P.x, P.y, P.z, yw, K.c, 2.8, 170, -0.5, 0.3, 1.2); A.crescent(P.x, P.y, P.z, yw, '#ffffff', 2.4, 150, -0.5, 0.25, 1.25);
    if (near(m.tx, m.tz)) { A.sfx.smash(); A.noise(0.2, 0.3, 1400); A.sayLine(m.tx, ty + 1.6, m.tz, 'SMASH!', K.c); }
    if (p === g0().me) g0().shake = Math.max(g0().shake, 0.3);
  });
}

/* ---- dạng biến hình qua tin 'poss' / 'possend' (m.fm): Muzan dạng quỷ · David Cyberskeleton */
function formOn(m, p) {
  const g = g0(), P = posOf(p), f = p.fighter, live = () => !!p.baseProfile && p.fighter === f;
  if (m.fm === 'moon') { // Kokushibou: kiếm biến dạng khổng lồ, mắt phát sáng
    if (f.wobj) f.wobj.scale.multiplyScalar(1.7); f.heroEye = { c: '#ffb02a', until: g.t + m.d };
    A.burst(P.x, P.y + 1.2, P.z, '#e0142c', 34, 7, 0.8, 0.16, -2); A.burst(P.x, P.y + 1.2, P.z, '#12040a', 20, 5, 0.7, 0.2, -2);
    bodyAura(p, m.d, ['#e0142c', '#14060a', '#ffc4bc'], 0.12, live);
    if (p === g.me) banner('🌕 Vô Khuyết Nguyệt Luân trong ' + m.d + ' giây', '#ff4a5c', 2.4);
    return;
  }
  if (m.fm === 'demon') {
    f.group.scale.multiplyScalar(1.08); f.heroEye = { c: '#ff2a3a', until: g.t + m.d };
    A.burst(P.x, P.y + 1.2, P.z, '#d81e3a', 30, 6, 0.8, 0.16, -2); A.burst(P.x, P.y + 1.2, P.z, '#eceaf2', 16, 5, 0.7, 0.12, -2);
    bodyAura(p, m.d, ['#d81e3a', '#5a0610', '#eceaf2'], 0.5, live);
    if (p === g.me) banner('👹 Dạng Quỷ Vương trong ' + m.d + ' giây', '#ff4a5a', 2.4);
    return;
  }
  if (m.fm === 'ape') { apeOnFx(m, p, f); return; } // Goku SSJ4: Khỉ Đột Khổng Lồ
  if (m.fm === 'core') { coreOnFx(m, p, f); return; } // Obrakhan: Lõi Sao
  if (m.fm === 'gun') { gunOnFx(m, p, f); return; } // Aki: Quỷ Súng
  if (m.fm === 'skel') {
    f.heroEye = { c: '#ffb02a', until: g.t + m.d };
    A.burst(P.x, P.y + 1.4, P.z, '#ff7a2a', 30, 7, 0.7, 0.16, 2); A.burst(P.x, P.y + 1.4, P.z, '#2a2420', 20, 5, 0.8, 0.2, -2);
    bodyAura(p, m.d, ['#ff7a2a', '#ffb02a', '#3a302a'], 0.55, live);
    if (p === g.me) {
      const L = g.L; L.zSave = L.zCd; L.zCd = 0; L.spCd = L.rCd = L.cCd = 0; L.spCh = L.rCh = 0; L.skelZ = false;
      if (m.spd) { L.buffT = m.d; L.buffK = { spd: m.spd }; }
      A.updateHud(); banner('🦿 CYBERSKELETON ' + m.d + ' giây: Q / E / C / Z là chiêu mới', '#ff7a2a', 3);
    }
  }
}
function formOff(m, p) {
  const g = g0(), P = posOf(p);
  if (m.fm === 'gun') { const sl = (p === g.me ? g.L.slot : p.slot) || 0; p.fighter.equip(p.profile.weapons[sl]); if (p.gunMs) p.gunMs.st = 2; for (const h of [2, 5, 8]) A.burst(P.x, P.y + h, P.z, '#8a8078', 20, 8, 0.8, 0.45, 2); A.burst(P.x, P.y + 4, P.z, '#ffb040', 30, 10, 0.6, 0.3, 0); }
  if (m.fm === 'ape') { A.burst(P.x, P.y + 2.2, P.z, '#8a7a6a', 40, 8, 0.8, 0.3, 2); A.burst(P.x, P.y + 2, P.z, AP.gd, 34, 9, 0.6, 0.18, 0); }
  A.burst(P.x, P.y + 1.2, P.z, m.fm === 'skel' ? '#ff7a2a' : m.fm === 'core' ? OB.a : m.fm === 'ape' ? AP.gd2 : '#d81e3a', 20, 5, 0.6, 0.12, -1);
  if (m.fm === 'core') { const sl = (p === g.me ? g.L.slot : p.slot) || 0; p.fighter.equip(p.profile.weapons[sl]); A.burst(P.x, P.y + 1.4, P.z, OB.t, 26, 7, 0.6, 0.15, 0); A.groundRing(P.x, P.y, P.z, OB.t, 3.5, 0.5); obDebris(P.x, P.y, P.z, 1.6, 8, OB.t, 5); } // cầm lại đại đao
  if (p !== g.me) return;
  const L = g.L;
  if (m.fm === 'skel') { L.zCd = m.zc !== undefined ? m.zc : L.zSave || 0; L.skelZ = false; L.buffT = 0; L.chargeT = 0; banner('🦿 Cyberskeleton kết thúc', '#ff7a2a', 1.8); }
  else if (m.fm === 'core') { L.zCd = m.zc || 0; L.spCd = L.rCd = L.cCd = 0; L.buffT = 0; L.buffK = null; L.chargeT = 0; banner('🗿 Cất Găng Tay Vô Cực: trở về dạng thường', OB.t, 1.8); }
  else if (m.fm === 'gun') { L.zCd = m.zc || 0; L.spCd = L.rCd = L.cCd = 0; L.buffT = 0; L.buffK = null; L.chargeT = 0; banner('🧍 Aki trở về dạng người', '#ffb040', 1.8); }
  else if (m.fm === 'ape') { L.buffT = L.powT = 0; L.cCd = 0; L.chargeT = 0; banner('🦍 Trở lại Super Saiyan 4', AP.gd2, 1.8); }
  else if (m.fm === 'moon') banner('🌙 Trăng đã lặn', '#ff4a5c', 1.6);
  else banner('👹 Trở lại hình người', '#ff4a5a', 1.6);
  A.updateHud();
}

/* ------------------------------------------------------------ Okkotsu Yuta (Chú thuật sư đặc cấp) – Rika · Lãnh địa Chân Nhân Ái */
// Rika: mô hình ở rika.js (dựng một lần cho mỗi Yuta rồi dùng lại)
const RK = { aura: '#b04aff' };
const rikas = new Map(); // Yuta → Rika
const RIKA_SC = { n: 1.45, z: 1.95 }, RIKA_SIDE = -2.9; // tỉ lệ Rika: thường (E, cào) · nguyên hình trong lãnh địa; độ lệch trái khi hiện thường
const _rs = new THREE.Vector3(), _rt = new THREE.Vector3(), _rw = new THREE.Vector3(), _ro = new THREE.Vector3();
// hiện Rika (thêm) sec giây; z: hiện nguyên hình trong lãnh địa (to hơn, đứng chếch trái xa hơn)
function rikaShow(p, sec, z) {
  const g = g0(); let r = rikas.get(p);
  if (!r) { r = buildRika(); r.live = false; rikas.set(p, r); }
  const t = tNow();
  if (!(r.live && r.g === g)) {
    Object.assign(r, { g, live: true, fade: 0, last: t, until: 0, zUntil: 0, act: null, face: undefined, nextArm: 0 });
    g.scene.add(r.grp);
    let ent = null;
    A.addFx(new THREE.Group(), 1e6, () => {
      if (r.ent !== ent) return;
      if (rikaTick(p, r)) return;
      r.live = false; r.ent = null; ent.t = ent.life; if (r.grp.parent) r.grp.parent.remove(r.grp);
    });
    ent = r.ent = g.fxs[g.fxs.length - 1];
  }
  r.until = Math.max(r.until, t + sec * 1000);
  if (z) r.zUntil = t + sec * 1000;
  return r;
}
// độ lao người theo thời gian của đòn: 0 → 1 trong [a0, a1], giữ tới b0, về 0 lúc b1
const env = (t, a0, a1, b0, b1) => t < a0 ? 0 : t < a1 ? (t - a0) / (a1 - a0) : t < b0 ? 1 : t < b1 ? 1 - (t - b0) / (b1 - b0) : 0;
function rikaTick(p, r) {
  const g = g0(); if (g !== r.g || !p.fighter) return false;
  const tn = tNow(), raw = (tn - r.last) / 1000, dt = Math.min(0.05, raw); r.last = tn;
  const out = tn >= r.until || !p.alive;
  r.fade = out ? r.fade - Math.min(0.25, raw) / 0.45 : Math.min(1, r.fade + Math.min(0.25, raw) / 0.3);
  if (out && r.fade <= 0) return false;
  const big = tn < r.zUntil, P = posOf(p), yaw = yawOf(p), fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
  const S0 = big ? RIKA_SC.z : RIKA_SC.n, sc = S0 * (0.55 + 0.45 * r.fade);
  // sau lưng chếch trái Yuta (camera ở sau lưng chếch phải nên vẫn thấy rõ Yuta), lơ lửng bồng bềnh, trồi lên khi xuất hiện; đuôi khói vừa chạm đất
  const back = big ? -1.5 : 0.4, side = big ? -4.9 : RIKA_SIDE, up = 1.62 * S0 + 0.05 - (1 - r.fade) * 1.4 + Math.sin(tn / 1000 * 1.7) * 0.1;
  let px = P.x - fx * back + rx * side, pz = P.z - fz * back + rz * side, face = yaw, lean = 0.1;
  let a = r.act; if (a && tn - a.t0 > a.dur * 1000) a = r.act = null;
  const at = a ? (tn - a.t0) / 1000 : 0;
  if (a) { // đang ra đòn: bay tới đứng chếch bên trái mục tiêu (không chắn camera sau lưng Yuta), quay mặt vào nó
    const o = a.tg ? objOf(a.tg) : null;
    if (o && o.alive !== false) { const Q = posOf(o); a.tx = Q.x; a.ty = Q.y || 0; a.tz = Q.z; }
    const h = a.hit, k = a.k === 'punch' ? env(at, h * 0.55, h, h + 0.3, a.dur) : a.k === 'claw' ? env(at, 0, h, h * 1.8, a.dur) : env(at, 0, h, h + 0.3, a.dur);
    const gx = a.tx - rx * 2.6 * sc, gz = a.tz - rz * 2.6 * sc, dx = gx - px, dz = gz - pz, d = Math.hypot(dx, dz) || 1, mv = k * Math.min(a.reach || 0, d);
    px += dx / d * mv; pz += dz / d * mv; face = Math.atan2(a.tx - px, a.tz - pz); lean = 0.1 + k * 0.35;
  }
  if (r.face === undefined) r.face = face;
  const df = Math.atan2(Math.sin(face - r.face), Math.cos(face - r.face)); r.face += df * Math.min(1, dt * 10);
  r.grp.position.set(px, P.y + up, pz); r.grp.rotation.y = r.face; r.grp.scale.setScalar(sc); r.body.rotation.x = lean;
  r.grp.visible = p.fighter.group.visible || big;
  r.grp.updateMatrixWorld(true);
  for (const arm of r.arms) armPose(r, arm, a, at, sc, tn);
  r.hair.rotation.set(Math.sin(tn / 1000 * 1.3) * 0.08, 0, Math.sin(tn / 1000 * 0.9) * 0.06);
  for (const [m, o0] of r.mats) m.opacity = o0 * r.fade;
  r.aura.forEach((m, i) => { m.material.opacity = (i ? 0.012 : 0.02) * r.fade * (0.8 + Math.sin(tn / 120 + i * 2) * 0.2); m.rotation.y += dt * (i ? -1.5 : 1.5); });
  r.tail.rotation.y = Math.sin(tn / 1000 * 1.1) * 0.1;
  if (r.grp.visible && Math.random() < 0.5) { const q = r.grp.position, an = Math.random() * 6.28; A.burst(q.x + Math.sin(an) * sc, q.y - 1.2 * sc + Math.random() * 2.6 * sc, q.z + Math.cos(an) * sc, Math.random() < 0.6 ? RK.aura : '#f0e8ff', 1, 1.2, 0.5, 0.1, -3); }
  if ((r.glowUntil || 0) > tn && Math.random() < 0.8) { const q = r.grp.position, an = Math.random() * 6.28; A.burst(q.x + Math.sin(an) * 1.3 * sc, q.y + (Math.random() - 0.3) * 2.4 * sc, q.z + Math.cos(an) * 1.3 * sc, Math.random() < 0.5 ? '#ffffff' : '#bfe8ff', 1, 1.5, 0.6, 0.12, -3); }
  return true;
}
// một cánh tay: xoay thẳng tới điểm ngắm (toạ độ thế giới) và duỗi dài ra cho tới nơi
const ARM_LEN = 2.8, ARM_REST = 0.92; // ARM_REST: độ duỗi lúc nghỉ (khuỷu gập)
function armPose(r, arm, a, at, sc, tn) {
  const s = arm.s, i = s > 0 ? 1 : 0;
  r.grp.localToWorld(_rt.set(s * 1.5, (i ? 0.15 : -0.5) + Math.sin(tn / 1000 * 2 + i * 1.7) * 0.15, i ? 1.6 : 1.2)); // nghỉ: khuỷu gập, một tay buông thấp, một tay đưa ra trước, đung đưa nhẹ
  let ext = ARM_REST, curl = 0.4, droop = 0.55;
  if (a && (a.both || a.arm === i)) {
    const h = a.hit, out = _ro.set(Math.cos(r.face), 0, -Math.sin(r.face)).multiplyScalar(s); // hướng ra ngoài phía cánh tay này
    arm.pv.getWorldPosition(_rs); droop = 0;
    const T = _rw.set(a.tx, a.ty + (a.k === 'smash' ? 0.25 : 1.0), a.tz);
    if (a.k === 'smash') T.addScaledVector(out, 0.55 * sc);
    const need = () => Math.max(0.8, Math.min(3.6, _rs.distanceTo(_rt) / (ARM_LEN * sc)));
    const rest = _rt.clone();
    if (a.k === 'punch') { // co tay lấy đà → thúc thẳng tới mục tiêu (nắm đấm) → giữ → thu về
      curl = 1.45;
      if (at < h * 0.55) { r.grp.localToWorld(_rt.set(s * 1.0, 0.6, -0.8)); _rt.lerp(rest, 1 - at / (h * 0.55)); ext = 0.9; }
      else if (at < h + 0.3) { _rt.copy(T); const k = Math.min(1, (at - h * 0.55) / (h * 0.45)); ext = 0.9 + (need() - 0.9) * k * k; }
      else { const k = Math.min(1, (at - h - 0.3) / Math.max(0.05, a.dur - h - 0.3)); _rt.copy(T); const n = need(); _rt.lerp(rest, k); ext = n + (ARM_REST - n) * k; }
    } else if (a.k === 'claw') { // giơ cao ra ngoài → cào chéo xuống qua mục tiêu → thu về
      curl = 0.15;
      if (at < h * 0.7) { _rt.copy(T).addScaledVector(out, 1.5 * sc); _rt.y += 2.0 * sc; _rt.lerp(rest, 1 - at / (h * 0.7)); ext = need(); }
      else if (at < h * 1.8) { const k = Math.min(1, (at - h * 0.7) / (h * 1.1)); _rt.copy(T).addScaledVector(out, (1.5 - 2.9 * k) * sc); _rt.y += (2.0 - 2.4 * k) * sc; ext = need(); }
      else { const k = Math.min(1, (at - h * 1.8) / Math.max(0.05, a.dur - h * 1.8)); _rt.copy(T).addScaledVector(out, -1.4 * sc); _rt.y -= 0.4 * sc; const n = need(); _rt.lerp(rest, k); ext = n + (ARM_REST - n) * k; }
    } else { // smash: hai tay giơ cao quá đầu → đập thẳng xuống
      curl = 1.1;
      if (at < h * 0.6) { r.grp.localToWorld(_rt.set(s * 0.7, 3.2, 0.8)); ext = 1; }
      else if (at < h + 0.3) { _rt.copy(T); const k = Math.min(1, (at - h * 0.6) / (h * 0.4)); ext = 1 + (need() - 1) * k; }
      else { const k = Math.min(1, (at - h - 0.3) / Math.max(0.05, a.dur - h - 0.3)); _rt.copy(T); const n = need(); _rt.lerp(rest, k); ext = n + (ARM_REST - n) * k; }
    }
  }
  arm.pv.lookAt(_rt); arm.reach(ext); arm.hand.rotation.x += (droop - arm.hand.rotation.x) * 0.25;
  for (const [f0, f1] of arm.fingers) { f0.rotation.x = curl * 0.45; f1.rotation.x = curl; }
}
// ba vệt vuốt song song loé sáng ở chỗ trúng
function clawMarks(x, y, z, yaw, size, c, tilt = 0.6) {
  const grp = new THREE.Group(), mats = [];
  for (let i = -1; i <= 1; i++) { const m = basic(i ? c : '#ffffff', 0.95, ADD2), pl = new THREE.Mesh(new THREE.PlaneGeometry(0.09 * size, 1.7 * size), m); pl.position.x = i * 0.28 * size; pl.rotation.z = tilt; mats.push(m); grp.add(pl); }
  grp.position.set(x, y, z); grp.rotation.y = yaw;
  A.addFx(grp, 0.3, (u) => { grp.scale.set(1, 0.4 + u * 0.8, 1); for (const m of mats) m.opacity = 0.95 * (1 - u); });
}
// Q: lướt chém – lưỡi kiếm sáng xanh, vệt chú lực tím đen dọc đường lướt; lần bấm thứ 2 (rv) chém ngược, lưỡi tím
function yutaDashFx(m, p, K) {
  const g = g0(), x = m.x, y = m.y, z = m.z, yw = m.yaw, sx = Math.sin(yw), sz = Math.cos(yw), len = m.len, d = m.d, rv = !!m.rv;
  const c1 = rv ? K.c : K.c2, c2 = rv ? K.c2 : K.c;
  if (rv) A.later(0.01, () => p.fighter.playAnim('backslash', d + 0.15));
  ghostTrail(p, d + 0.05, c2, 0.6, 0.3, 0.42);
  handFx(p, d + 0.35, [K.c2, '#ffffff', K.c], 1, -2, 0.35);
  A.later(d * 0.5, () => {
    const L = len + 0.8, pv = new THREE.Group(), ms = [basic(c1, 0.9, ADD2), basic('#ffffff', 0.95, ADD2)];
    [0.18, 0.05].forEach((w, i) => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, L), ms[i]); pl.rotation.x = -Math.PI / 2; pl.position.z = L / 2 - 0.4; pv.add(pl); });
    pv.position.set(x, y + 1.15, z); pv.rotation.set(0, yw, rv ? -0.25 : 0.25);
    A.addFx(pv, 0.45, (u) => { ms[0].opacity = 0.9 * (1 - u); ms[1].opacity = 0.95 * (1 - u); pv.scale.set(1 + u * 2.5, 1, 1); });
    const ex = x + sx * len, ez = z + sz * len;
    for (const [k, tl] of [[0.4, 0.9], [0.72, -0.9]]) A.crescent(x + sx * len * k, y, z + sz * len * k, yw, k < 0.5 ? c1 : '#ffffff', 2.1, 150, rv ? -tl : tl, 0.26, 1.15); // nhát chém dọc đường lướt
    A.crescent(ex, y, ez, yw, c1, 2.8, 170, rv ? -0.55 : 0.55, 0.3, 1.15); A.glowArc(ex, y, ez, yw, c2, 3.1, 160, rv ? -0.5 : 0.5, 0.32, 1.15, 0.6, 0.8);
    for (let i = 0; i < 10; i++) { const k = i / 9; A.burst(x + sx * len * k, y + 0.6 + Math.random() * 0.8, z + sz * len * k, i % 3 ? K.c : '#1a0a24', 3, 1.5, 0.7, 0.13, -2.5); }
    if (near(x, z)) { A.sfx.swing(); A.noise(0.2, 0.22, 4200); A.tone(rv ? 520 : 880, 0.18, 'sine', 0.05, rv ? -260 : 420); }
  });
  A.addFx(new THREE.Group(), 0.9, () => { // khói chú lực còn vương lại trên đường lướt
    if (Math.random() > 0.7) return; const k = Math.random();
    A.burst(x + sx * len * k, y + 0.3 + Math.random() * 1.4, z + sz * len * k, Math.random() < 0.6 ? K.c : '#2a0a3a', 1, 0.8, 0.6, 0.11, -2);
  });
  if (p === g.me) { // còn lượt: trong m.win giây bấm lại để chém ngược, quá hạn thì bắt đầu hồi chiêu (khớp server)
    const L = g.L; L.spCh = m.n;
    if (m.n > 0) {
      const tok = L.yutaQ = {}; A.dmgText(x, y + 3.4, z, '🗡️ Bấm Q lần nữa: chém ngược (' + m.win + 's)', 'ammo');
      rt(m.win, () => { if (L.yutaQ === tok && L.spCh > 0) { L.spCh = 0; L.spCd = Math.max(L.spCd || 0, K.cd); A.updateHud(); } });
    } else { L.yutaQ = null; if (!(L.spCd > 0)) L.spCd = K.cd; }
    A.updateHud();
  }
}
// E: Rika hiện sau lưng, vươn cánh tay khổng lồ đấm mục tiêu (hất tung), sau đó cào xé liên tục (spc 'yclaw' / 'yexec')
function rikaPunchFx(m, p, K) {
  const x = m.x, y = m.y, z = m.z, yw = m.yaw, d = m.d, fx = Math.sin(yw), fz = Math.cos(yw);
  const r = rikaShow(p, d + (m.dur || 0) + 0.7, false); r.eUntil = tNow() + (d + (m.dur || 0) + 0.7) * 1000;
  const bx = x - fx * 0.4 - fz * RIKA_SIDE, bz = z - fz * 0.4 + fx * RIKA_SIDE; // khói tím bùng lên chỗ Rika trồi ra
  A.burst(bx, y + 2, bz, RK.aura, 34, 5, 0.9, 0.24, -2); A.burst(bx, y + 2, bz, '#f4eeff', 18, 4, 0.7, 0.18, -1); A.groundRing(bx, y, bz, RK.aura, 4.2, 0.6);
  const tx = m.tg ? m.tx : x + fx * 5, tz = m.tg ? m.tz : z + fz * 5;
  r.act = { k: 'punch', arm: 0, t0: tNow(), hit: d, dur: d + 0.75, tg: m.tg || 0, tx, ty: y, tz, reach: 2 };
  if (near(x, z, 60)) { A.sayLine(x, y + 3.6, z, 'Rika!', K.ui); A.tone(90, 0.6, 'sawtooth', 0.08, -30); A.noise(0.5, 0.12, 400); }
  A.later(d, () => {
    const o = m.tg ? objOf(m.tg) : null, Q = o ? posOf(o) : { x: tx, y, z: tz }, hy = (Q.y || 0) + 1.1;
    A.boom(Q.x, hy, Q.z, 1.8, '#d8b0ff', 0); impactStar(Q.x, hy, Q.z, yw, 1.8); shockRing(Q.x, hy, Q.z, yw, 1.4, '#ffffff', 0.4); shockRing(Q.x, hy, Q.z, yw, 1.0, RK.aura, 0.35);
    A.burst(Q.x, hy, Q.z, '#ffffff', 22, 8, 0.45, 0.14, 0); A.burst(Q.x, hy, Q.z, RK.aura, 18, 6, 0.55, 0.14, 2);
    if (near(Q.x, Q.z, 50)) { A.sfx.smash(); A.noise(0.35, 0.3, 700); }
    shakeNear(Q.x, Q.z, 14, 0.45);
  });
}
// Rika cào (E · trong lãnh địa) hoặc đập kết liễu bằng cả hai tay (mục tiêu dưới 30% máu)
function rikaClawFx(m, p, exec, big) {
  const r = rikaShow(p, exec ? 0.9 : 0.6, false), tg = m.tg || 0;
  r.act = exec ? { k: 'smash', both: true, t0: tNow(), hit: 0.15, dur: 0.75, tg, tx: m.tx, ty: m.ty || 0, tz: m.tz, reach: 6 }
    : { k: 'claw', arm: r.nextArm = r.nextArm ? 0 : 1, t0: tNow(), hit: 0.15, dur: 0.5, tg, tx: m.tx, ty: m.ty || 0, tz: m.tz, reach: big ? 3 : 1.5 };
  A.later(0.15, () => {
    const o = tg ? objOf(tg) : null, Q = o ? posOf(o) : { x: m.tx, y: m.ty || 0, z: m.tz }, y0 = Q.y || 0, hy = y0 + 1.1, q = r.grp.position, yw = Math.atan2(Q.x - q.x, Q.z - q.z);
    if (exec) {
      A.boom(Q.x, y0 + 0.6, Q.z, 2.4, '#d8b0ff', 1); impactStar(Q.x, hy, Q.z, yw, 2.4); A.groundRing(Q.x, y0, Q.z, RK.aura, 4, 0.6); A.groundRing(Q.x, y0, Q.z, '#ffffff', 2.6, 0.5);
      A.burst(Q.x, hy, Q.z, '#ffffff', 26, 9, 0.5, 0.15, 2); A.burst(Q.x, hy, Q.z, '#a8102a', 16, 6, 0.5, 0.13, 6);
      if (near(Q.x, Q.z, 60)) { A.dmgText(Q.x, y0 + 3, Q.z, '💀 RIKA KẾT LIỄU!', 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', RK.aura); A.sfx.smash(); A.noise(0.4, 0.32, 600); A.tone(70, 0.5, 'sawtooth', 0.1, -20); }
      shakeNear(Q.x, Q.z, 16, 0.5);
    } else {
      clawMarks(Q.x, hy, Q.z, yw, big ? 1.3 : 1, RK.aura, r.nextArm ? 0.6 : -0.6);
      A.burst(Q.x, hy, Q.z, '#ffffff', 8, 5, 0.3, 0.1, 2); A.burst(Q.x, hy, Q.z, '#a8102a', 6, 4, 0.35, 0.1, 6);
      if (near(Q.x, Q.z, 45)) { A.sfx.swing(); A.noise(0.12, 0.18, 1600); }
      shakeNear(Q.x, Q.z, 8, 0.12);
    }
  });
}
// C: Phản chuyển thuật thức – năng lượng dương trắng xanh cuộn quanh người, hồi máu đồng minh gần; giải trừ một hiệu ứng bất lợi
const CC_LOCAL = { stun: ['stunT', 'Choáng'], freeze: ['freezeT', 'Đóng băng'], root: ['rootT', 'Trói chân'], silence: ['silT', 'Câm lặng'], slow: ['slowT', 'Làm chậm'], bleed: ['bleedT', 'Chảy máu'], weak: ['weakT', 'Suy yếu'] };
function rctFx(m, p, K) {
  const g = g0(), x = m.x, y = m.y, z = m.z;
  p.fighter.playAnim('glare', 0.7);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 3.2, 20, 1, true), basic(K.c, 0.36, ADD2));
  A.addFx(col, 0.9, (u) => { const P = posOf(p); col.position.set(P.x, P.y + 1.6, P.z); col.scale.set(1 + u * 0.4, 0.6 + u * 0.6, 1 + u * 0.4); col.material.opacity = 0.36 * (1 - u); });
  const hex = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.75, 6), basic('#ffffff', 0.8, ADD2)), hex2 = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.18, 6), basic(K.c, 0.8, ADD2));
  for (const h of [hex, hex2]) { h.rotation.x = -Math.PI / 2; A.addFx(h, 1.0, (u) => { const P = posOf(p); h.position.set(P.x, P.y + 0.06, P.z); h.rotation.z += h === hex ? 0.04 : -0.06; h.material.opacity = 0.8 * (1 - u); }); }
  A.addFx(new THREE.Group(), 0.9, (u) => { // xoắn ốc năng lượng dương bốc lên
    const P = posOf(p), t = u * 0.9;
    for (let k = 0; k < 2; k++) { const a = t * 14 + k * Math.PI; A.burst(P.x + Math.sin(a) * 0.7, P.y + 0.2 + u * 2.2, P.z + Math.cos(a) * 0.7, k ? '#ffffff' : K.c, 1, 0.6, 0.5, 0.1, -2); }
  });
  A.groundRing(x, y, z, K.c, m.r || 8, 0.7); A.groundRing(x, y, z, '#ffffff', 2.2, 0.5); A.burst(x, y + 1.2, z, '#ffffff', 22, 4, 0.8, 0.13, -2);
  for (const id of m.ids || []) { const o = objOf(id); if (!o) continue; const Q = posOf(o); A.groundRing(Q.x, Q.y || 0, Q.z, K.c, 1.8, 0.5); A.burst(Q.x, (Q.y || 0) + 1.2, Q.z, '#e8fff4', 14, 3, 0.7, 0.12, -2); A.zigzag3(x, y + 1.4, z, Q.x, (Q.y || 0) + 1.2, Q.z, K.c, 0.6); }
  if (m.rk) { const r = rikas.get(p); if (r && r.live) r.glowUntil = tNow() + 900; }
  const cl = CC_LOCAL[m.cl];
  if (p === g.me && cl) { g.L[cl[0]] = 0; if (m.cl === 'slow') g.L.slowK = 0; A.updateHud(); }
  if (near(x, z)) {
    A.spName(x, y + 2.9, z, K); A.tone(660, 0.5, 'sine', 0.06, 440); A.tone(990, 0.4, 'sine', 0.04, 300);
    if (cl) A.dmgText(x, y + 3.5, z, '💠 Giải trừ: ' + cl[1], 'ammo');
    if (m.rk) A.dmgText(x, y + 4.1, z, '💍 Rika cộng hưởng: hồi thêm ' + Math.round(K.rika * 100) + '%', 'ammo');
  }
}
// Z: Lãnh địa Chân Nhân Ái – vòm kín tím đen, hàng trăm thanh katana cắm khắp mặt đất, vầng hào quang trên trời; kẻ địch bị giam bên trong
const domains = new Map(); // Yuta → lãnh địa đang mở
const KAT = {};
function katanaField(n, R) {
  if (!KAT.blade) Object.assign(KAT, {
    blade: new THREE.BoxGeometry(0.05, 1.0, 0.012).translate(0, 0.2, 0), guard: new THREE.CylinderGeometry(0.055, 0.055, 0.016, 10).translate(0, 0.71, 0), grip: new THREE.CylinderGeometry(0.022, 0.024, 0.24, 6).translate(0, 0.84, 0),
    mBlade: new THREE.MeshLambertMaterial({ color: '#dfe4ee', emissive: '#3a2a5a' }), mGuard: new THREE.MeshLambertMaterial({ color: '#b89a4a' }), mGrip: new THREE.MeshLambertMaterial({ color: '#4a0c1c' }),
  });
  const grp = new THREE.Group(), ms = [new THREE.InstancedMesh(KAT.blade, KAT.mBlade, n), new THREE.InstancedMesh(KAT.guard, KAT.mGuard, n), new THREE.InstancedMesh(KAT.grip, KAT.mGrip, n)];
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, d = 1.6 + Math.sqrt(Math.random()) * (R - 2.1), k = 0.85 + Math.random() * 0.4;
    pos.set(Math.sin(a) * d, 0, Math.cos(a) * d); e.set((Math.random() - 0.5) * 0.5, Math.random() * 6.28, (Math.random() - 0.5) * 0.5); q.setFromEuler(e); sc.set(k, k, k);
    mtx.compose(pos, q, sc); for (const m of ms) m.setMatrixAt(i, mtx);
  }
  for (const m of ms) { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; grp.add(m); }
  return grp;
}
function yutaDomainFx(m, p, K) {
  const g = g0(), cx = m.x, cz = m.z, R = m.r, D = m.d, me = g.me, trapped = !!me && p !== me && (m.ids || []).includes(me.id);
  const old = domains.get(p); if (old && !old.end) old.end = tNow();
  const st = { t0: tNow(), end: 0, wallAt: 0 }; domains.set(p, st);
  rikaShow(p, D + 0.8, true);
  A.later(0.01, () => p.fighter.playAnim('qguard', 0.9));
  p.fighter.heroEye = { c: '#e0b0ff', until: g.t + D };
  A.spName(cx, (m.y || 0) + 4.2, cz, K);
  if (near(cx, cz, R + 40)) { A.sayLine(cx, (m.y || 0) + 3.4, cz, K.say, K.ui); A.tone(60, 1.4, 'sine', 0.16, 30); A.noise(1.0, 0.1, 300); }
  const grp = new THREE.Group(); grp.position.set(cx, 0, cz);
  const domeM = basic('#14081e', 0, { side: THREE.DoubleSide }), rimM = basic('#e8d8ff', 0, ADD), floorM = basic('#1c0e26', 0, { side: THREE.DoubleSide }), haloM = basic(K.c, 0, ADD);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), domeM);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.008, 6, 80), rimM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48), floorM); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03;
  grp.add(dome, rim, floor);
  const swords = katanaField(Math.round(R * R * 1.4), R); grp.add(swords);
  const halos = [[0.42, 0.08, 0.62], [0.3, 0.04, 0.64]].map(([k, t, h]) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R * k, t, 6, 64), haloM); o.rotation.x = Math.PI / 2; o.position.y = R * h; grp.add(o); return o; });
  if (trapped) banner('🔒 Bị giam trong Lãnh địa Chân Nhân Ái – không thể thoát ra!', K.ui, 2.6);
  else if (p === me) banner('💍 Lãnh địa ' + D + ' giây: thuật thức sao chép trúng chắc chắn mọi kẻ địch bên trong', K.ui, 2.6);
  A.addFx(grp, D + 1.2, () => {
    const t = (tNow() - st.t0) / 1000, endAt = st.end ? (st.end - st.t0) / 1000 : D, f = Math.min(1, t / 0.9), out = t > endAt ? Math.max(0, 1 - (t - endAt) / 0.6) : 1, k = f * out;
    const rr = Math.max(0.3, R * f); dome.scale.set(rr, rr * 0.72, rr); rim.scale.setScalar(rr); floor.scale.set(rr, rr, 1);
    domeM.opacity = 0.55 * k; rimM.opacity = 0.9 * k; floorM.opacity = 0.6 * k; haloM.opacity = 0.5 * k;
    swords.position.y = -1.0 * (1 - k); grp.visible = k > 0.01;
    halos[0].rotation.z += 0.004; halos[1].rotation.z -= 0.006;
    if (k > 0.5 && Math.random() < 0.6) { const a = Math.random() * 6.28, d = Math.random() * R * 0.95; A.burst(cx + Math.sin(a) * d, 0.3 + Math.random() * 2, cz + Math.cos(a) * d, Math.random() < 0.6 ? K.c : '#f0e8ff', 1, 1, 0.8, 0.1, -2); }
    if (trapped && t < endAt && me.alive && !g.L.veh) { // người chơi bị giam: không bước ra khỏi vòm được
      const L = g.L, dx = L.x - cx, dz = L.z - cz, dd = Math.hypot(dx, dz), lim = R - 0.5;
      if (dd > lim) {
        L.x = cx + dx / dd * lim; L.z = cz + dz / dd * lim; me.x = L.x; me.z = L.z; L.dashT = 0;
        if (tNow() - st.wallAt > 250) { st.wallAt = tNow(); A.burst(L.x + dx / dd * 0.4, L.y + 1, L.z + dz / dd * 0.4, K.c, 10, 3, 0.4, 0.1, 0); }
      }
    }
  });
}
// Yuta rút một thanh kiếm cắm dưới đất bên cạnh (loé sáng)
function swordDraw(p, c) {
  const P = posOf(p), yw = yawOf(p), sx = Math.sin(yw), sz = Math.cos(yw), x = P.x - sz * 0.7 + sx * 0.3, z = P.z + sx * 0.7 + sz * 0.3, y0 = P.y;
  const grp = new THREE.Group(), bm = basic('#f0eaff', 0.95), gm = basic(c, 0.7, ADD);
  const add = (geo, mat, py) => { const o = new THREE.Mesh(geo, mat); o.position.y = py; grp.add(o); };
  add(new THREE.BoxGeometry(0.05, 1.0, 0.015), bm, 0.5); add(new THREE.BoxGeometry(0.12, 1.05, 0.05), gm, 0.5); add(new THREE.BoxGeometry(0.12, 0.02, 0.12), basic('#c8a040', 1), 1.01); add(new THREE.BoxGeometry(0.04, 0.26, 0.04), basic('#5a0c1e', 1), 1.15);
  grp.position.set(x, y0 - 1.1, z); grp.rotation.y = yw;
  A.addFx(grp, 0.45, (u) => { grp.position.y = y0 - 1.1 + Math.min(1, u / 0.5) * 1.5; const o = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1; bm.opacity = 0.95 * o; gm.opacity = 0.7 * o; });
  A.burst(x, y0 + 0.1, z, c, 10, 3, 0.4, 0.1, -1);
}
// cột sáng nối hai điểm (Granite Blast)
function beam3(ax, ay, az, bx, by, bz, r, c, life) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1, grp = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 12, 1, true), basic(c, 0.6, ADD2)), core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.4, L, 8, 1, true), basic('#ffffff', 0.9, ADD2));
  grp.add(outer, core); grp.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
  A.addFx(grp, life, (u) => { const w = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8; grp.scale.set(w, 1, w); outer.material.opacity = 0.6 * w; core.material.opacity = 0.9 * w; });
}
// tia sáng va chạm đen – đỏ (Hắc Thiểm)
function blackStar(x, y, z, yaw, size) {
  const grp = new THREE.Group(), a = basic('#0a0008', 0.95, { side: THREE.DoubleSide }), b = basic('#ff1a2a', 0.9, ADD2);
  const s1 = new THREE.Mesh(starGeo, a), s2 = new THREE.Mesh(starGeo, b); s2.scale.setScalar(1.5); s2.rotation.z = 0.2; grp.add(s2, s1);
  grp.position.set(x, y, z); grp.rotation.set(0, yaw, Math.random() * 6.28);
  A.addFx(grp, 0.2, (u) => { grp.scale.setScalar(size * (0.5 + u * 0.9)); a.opacity = 0.95 * (1 - u); b.opacity = 0.9 * (1 - u); });
}
const shout = (x, y, z, txt, c) => { A.dmgText(x, y, z, txt, 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', c); };
// mỗi đợt trong lãnh địa: rút kiếm chứa thuật thức sao chép, trúng chắc chắn mọi kẻ địch bên trong (m.ids)
function yutaTechFx(m, p, K) {
  const T = K.techs.find((t) => t.id === m.tech) || K.techs[0], d = m.d, x = m.x, y = m.y, z = m.z, R = m.r, yw = yawOf(p);
  const pts = () => (m.ids || []).map((id) => objOf(id)).filter((o) => o && o.alive !== false).map((o) => posOf(o));
  swordDraw(p, T.id === 'flash' ? '#ff2a3a' : K.c);
  A.later(0.01, () => p.fighter.playAnim(T.id === 'granite' ? 'palmpush' : T.id === 'flash' ? 'dashpunch' : T.id === 'blast' ? 'smash' : 'glare', 0.45));
  if (near(x, z, 60)) { A.dmgText(x, y + 3.2, z, '⚔️ ' + T.name, 'spn'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', T.id === 'flash' ? '#ff3a4a' : K.ui); }
  if (T.id === 'stop') { // Chú Ngôn "Đứng im!": sóng âm toả ra từ Yuta, kẻ địch đứng hình
    for (let i = 0; i < 4; i++) A.later(i * 0.06, () => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 48), basic(i % 2 ? '#ffffff' : K.c, 0.8, ADD)); ring.rotation.x = Math.PI / 2;
      A.addFx(ring, 0.5, (u) => { const P = posOf(p); ring.position.set(P.x, P.y + 1.6, P.z); ring.scale.setScalar(0.5 + u * R); ring.material.opacity = 0.8 * (1 - u); });
    });
    if (near(x, z, 60)) { A.tone(180, 0.5, 'square', 0.06, -60); A.noise(0.3, 0.15, 900); }
    A.later(d, () => pts().forEach((Q, i) => { A.groundRing(Q.x, Q.y || 0, Q.z, '#ffffff', 1.6, 0.5); A.burst(Q.x, (Q.y || 0) + 1.3, Q.z, K.c, 10, 3, 0.4, 0.1, 0); if (i < 3 && near(Q.x, Q.z, 50)) shout(Q.x, (Q.y || 0) + 2.6, Q.z, '🔇 ĐỨNG IM!', '#ffffff'); }));
  } else if (T.id === 'blast') { // Chú Ngôn "Nổ tung!": mọi kẻ địch phát nổ
    if (near(x, z, 60)) shout(x, y + 3.9, z, '💥 NỔ TUNG!', '#ff8a3a');
    A.later(d, () => pts().forEach((Q) => { A.boom(Q.x, (Q.y || 0) + 1, Q.z, 2.0, '#ff7a3a', 0); A.burst(Q.x, (Q.y || 0) + 1, Q.z, K.c, 14, 6, 0.5, 0.13, 3); }));
  } else if (T.id === 'granite') { // Granite Blast: cột chú lực bắn thẳng từ tay Yuta tới từng kẻ địch
    A.later(d * 0.5, () => { const H = handPos(p, new THREE.Vector3()); pts().forEach((Q) => beam3(H.x, H.y, H.z, Q.x, (Q.y || 0) + 1.1, Q.z, 0.32, K.c, d * 0.5 + 0.35)); if (near(x, z, 60)) { A.sfx.laser(); A.tone(220, 0.5, 'sawtooth', 0.08, 300); } });
    A.later(d, () => pts().forEach((Q) => { A.boom(Q.x, (Q.y || 0) + 1.1, Q.z, 1.6, '#d8b0ff', 0); A.burst(Q.x, (Q.y || 0) + 1.1, Q.z, '#ffffff', 12, 6, 0.4, 0.12, 0); }));
  } else { // Hắc Thiểm: tia lửa đen – đỏ loé ở từng kẻ địch, chí mạng
    A.later(d, () => pts().forEach((Q, i) => {
      const hy = (Q.y || 0) + 1.1;
      blackStar(Q.x, hy, Q.z, yw, 1.6);
      for (let k = 0; k < 6; k++) { const a = Math.random() * 6.28, e = (Math.random() - 0.5) * 1.6, L = 1.2 + Math.random() * 1.2; A.zigzag3(Q.x, hy, Q.z, Q.x + Math.sin(a) * Math.cos(e) * L, hy + Math.sin(e) * L, Q.z + Math.cos(a) * Math.cos(e) * L, k % 2 ? '#0a0008' : '#ff1a2a', 0.6); }
      A.burst(Q.x, hy, Q.z, '#1a0006', 12, 6, 0.4, 0.12, 0); A.burst(Q.x, hy, Q.z, '#ff2a3a', 10, 5, 0.35, 0.1, 0);
      if (i < 2 && near(Q.x, Q.z, 50)) shout(Q.x, hy + 1.6, Q.z, '⚫ HẮC THIỂM!', '#ff2a3a');
    }));
    if (near(x, z, 60)) A.later(d, () => { A.noise(0.25, 0.3, 500); A.tone(80, 0.3, 'sawtooth', 0.1, -30); });
  }
  if (near(x, z, 60)) A.later(d, () => shakeNear(x, z, R + 4, 0.2));
}
// đòn kết: Thanh Kiếm Định Mệnh – katana khổng lồ toả sáng giơ cao rồi chém xuống, cắt ngang cả lãnh địa; Rika đánh úp từ phía sau
const _fv = new THREE.Vector3(), _fv2 = new THREE.Vector3();
// lưỡi katana cong nhẹ (sori), mũi vát (kissaki): x+ là lưỡi, x− là sống
function katanaShape(L, W, bend) {
  const s = new THREE.Shape(), N = 10, c = (t) => -bend * t * t, w = (t) => W * (1 - 0.3 * t);
  s.moveTo(-W / 2, 0);
  for (let i = 1; i <= N; i++) { const t = 0.9 * i / N; s.lineTo(c(t) - w(t) / 2, t * L); }
  s.lineTo(c(1) - w(1) * 0.4, L);
  s.quadraticCurveTo(c(0.97) + w(0.97) * 0.6, L * 0.965, c(0.9) + w(0.9) / 2, L * 0.9);
  for (let i = N - 1; i >= 0; i--) { const t = 0.9 * i / N; s.lineTo(c(t) + w(t) / 2, t * L); }
  return s;
}
// vết chém nằm trong mặt phẳng vuông góc hướng nhìn (thấy rõ từ camera sau lưng), vẽ dần từ góc a0 đến a1
function frontSlash(x, y, z, yw, R, a0, a1, col, dur) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yw;
  const N = 48, ls = [[0.9, 1.03, col, 0.5], [0.96, 1.0, '#ffffff', 0.95]].map(([i, o, c, op]) => {
    const geo = new THREE.RingGeometry(R * i, R * o, N, 1, a0, a1 - a0), mat = basic(c, op, ADD2); g.add(new THREE.Mesh(geo, mat)); return { geo, mat, op };
  });
  A.addFx(g, dur + 0.5, (u) => {
    const T = u * (dur + 0.5), k = Math.min(1, T / dur), f = T > dur ? Math.max(0, 1 - (T - dur) / 0.5) : 1;
    for (const L of ls) { L.geo.setDrawRange(0, 6 * Math.max(1, Math.ceil(k * N))); L.mat.opacity = L.op * f; }
    g.scale.setScalar(1 + 0.25 * Math.max(0, T - dur));
  });
}
function yutaFinFx(m, p, K) {
  const d = m.d || 0.6, x0 = m.x0, z0 = m.z0, R = m.r || K.rad, BL = 5.8;
  A.later(0.01, () => p.fighter.playAnim('raise', d + 0.05));
  const sw = new THREE.Group(), bm = basic('#f6f2ff', 0.95, { side: THREE.DoubleSide }), gm = basic('#5ac8ff', 0.4, ADD2), gm2 = basic(K.c, 0.2, ADD2);
  const add = (geo, mat, py, pz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(0, py, pz); sw.add(o); return o; };
  add(new THREE.ShapeGeometry(katanaShape(BL, 0.36, 0.3), 3), bm, 0.32);
  add(new THREE.ShapeGeometry(katanaShape(BL * 1.04, 0.75, 0.3), 3), gm, 0.22, -0.01);
  add(new THREE.ShapeGeometry(katanaShape(BL * 1.08, 1.3, 0.3), 3), gm2, 0.1, -0.02);
  add(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16), basic('#d8b04a', 1), 0.29);
  add(new THREE.CylinderGeometry(0.06, 0.065, 0.72, 8), basic('#6a0a1e', 1), -0.08);
  sw.rotation.order = 'YXZ';
  // giơ cao nghiêng sang phải (không che mục tiêu), rồi chém chéo từ trên-phải xuống dưới-trái cắt ngang tầm nhìn
  const TILT = 0.35, END = -1.8, PITCH = -0.2, SW = 0.16;
  A.addFx(sw, d + 0.45, (u) => {
    const T = u * (d + 0.45), H = handPos(p, _fv), yw = yawOf(p);
    sw.position.copy(H);
    if (T < d) { const k = Math.min(1, T / 0.3); sw.rotation.set(PITCH * k, yw, TILT * k); sw.scale.setScalar(Math.max(0.05, k)); }
    else { const k = Math.min(1, (T - d) / SW), e = 1 - (1 - k) * (1 - k); sw.rotation.set(PITCH, yw, TILT + (END - TILT) * e); }
    const o = T > d + 0.22 ? Math.max(0, 1 - (T - d - 0.22) / 0.2) : 1; bm.opacity = 0.95 * o; gm.opacity = 0.4 * o; gm2.opacity = 0.2 * o;
    if (Math.random() < 0.7) { _fv2.set((Math.random() - 0.5) * 0.5, (0.4 + Math.random() * BL) * sw.scale.y, 0).applyEuler(sw.rotation).add(H); A.burst(_fv2.x, _fv2.y, _fv2.z, Math.random() < 0.5 ? '#ffffff' : '#5ac8ff', 1, 1, 0.4, 0.1, -1); }
  });
  if (near(x0, z0, R + 40)) { shout(m.x, m.y + 4.2, m.z, '⚔️ THANH KIẾM ĐỊNH MỆNH!', K.ui); A.tone(110, d, 'sine', 0.1, 400); }
  A.later(d, () => { // nhát chém khổng lồ cắt ngang lãnh địa
    const P = posOf(p), yw = yawOf(p), g = g0();
    p.fighter.playAnim('chop', 0.4);
    { // vết chém chéo "/" (trên-phải → dưới-trái) đi qua điểm 3 m trước mặt, cao 2 m: cung lớn R=7.5, tâm lệch xuống-phải
      const SR = 7.5, B = 0.96, S = 0.66, ox = -SR * Math.cos(B), oy = -SR * Math.sin(B), sn = Math.sin(yw), cs = Math.cos(yw);
      frontSlash(P.x + sn * 3 + cs * ox, P.y + 2.0 + oy, P.z + cs * 3 - sn * ox, yw, SR, B + S, B - S, K.c, SW);
    }
    A.glowArc(P.x, P.y, P.z, yw, '#f4e8ff', 9, 150, Math.PI / 2, 0.5, 1.2, 0.75, 1);
    A.crescent(P.x, P.y, P.z, yw, '#ffffff', R, 200, 0.05, 0.45, 1.3); A.glowArc(P.x, P.y, P.z, yw, K.c, R * 1.05, 220, 0.1, 0.5, 1.3, 0.5, 0.9);
    for (let i = 0; i < 14; i++) { const k = i / 13; A.burst(P.x + Math.sin(yw) * R * k, P.y + 0.4, P.z + Math.cos(yw) * R * k, i % 2 ? '#ffffff' : K.c, 4, 4, 0.5, 0.13, 2); }
    if (!isMe(p) && A.isFoe(p) && g.me && g.me.alive && Math.hypot(x0 - g.L.x, z0 - g.L.z) < R) g.flash = 1; // viền đỏ chỉ cho kẻ địch bị chém
    if (near(x0, z0, R + 30)) { A.sfx.smash(); A.noise(0.6, 0.35, 600); A.tone(70, 0.8, 'sawtooth', 0.12, 30); }
    shakeNear(x0, z0, R + 6, 0.6);
  });
  let sx = x0, sz = z0; // Rika đập xuống trước mặt Yuta (đòn kết trúng cả lãnh địa nên không cần nhắm ai)
  A.later(Math.max(0, d - 0.2), () => {
    const P = posOf(p), yw = yawOf(p); sx = P.x + Math.sin(yw) * 4.5; sz = P.z + Math.cos(yw) * 4.5;
    const r = rikaShow(p, 1.4, false); r.act = { k: 'smash', both: true, t0: tNow(), hit: 0.4, dur: 1.1, tg: 0, tx: sx, ty: 0, tz: sz, reach: R };
  });
  A.later(d + 0.2, () => {
    A.boom(sx, 0.5, sz, 4, '#d8b0ff', 1); A.groundRing(x0, 0, z0, '#ffffff', R, 0.7); A.groundRing(x0, 0, z0, K.c, R * 0.8, 0.8);
    for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, dd = Math.random() * R * 0.9; A.burst(x0 + Math.sin(a) * dd, 0.5, z0 + Math.cos(a) * dd, i % 2 ? '#ffffff' : K.c, 8, 6, 0.6, 0.15, 4); }
    shakeNear(x0, z0, R + 6, 0.7);
  });
}
// lãnh địa đóng lại (hết giờ hoặc Yuta gục)
function yutaEndFx(m, p, K) {
  const st = domains.get(p); if (st && !st.end) st.end = tNow(); domains.delete(p);
  const r = rikas.get(p); if (r && r.live) { r.zUntil = 0; r.until = Math.min(r.until, Math.max(tNow() + 600, r.eUntil || 0)); }
  if (p.fighter.heroEye) p.fighter.heroEye.until = 0;
  A.groundRing(m.x, 0, m.z, '#e8d8ff', K.rad, 0.7);
  if (near(m.x, m.z, K.rad + 30)) A.tone(400, 0.6, 'sine', 0.06, -300);
}

/* ------------------------------------------------------------ Obrakhan – Chúa Tể Thiên Thạch (nhân vật nguyên bản): dạng 1 tím · dạng Găng Tay: Q tím (Đá Sức Mạnh), E xanh (Đá Không Gian), C vàng + sáu màu (búng tay) */
const OB = { t: '#b06aff', t2: '#e8d4ff', a: '#ffc02a', a2: '#fff0b8', red: '#a22cff', stones: ['#ffd23a', '#b04aff', '#3a8aff', '#ff2a3a', '#ff8a1a', '#3aff6a'], bl: '#2a7aff', bl2: '#a8d8ff', dust: '#7c8494', dk: '#2a2e38' };
const obStand = (p, yaw, sec) => { p.yaw = yaw; if (isMe(p)) { const L = g0().L; L.yaw = yaw; L.dashT = 0; L.chargeT = Math.max(L.chargeT || 0, sec); } };
// đá bazan văng lên quanh (x, z) trong bán kính R, viền phát sáng màu col
function obDebris(x, y, z, R, n, col, up = 6) {
  const grp = new THREE.Group(), geo = new THREE.DodecahedronGeometry(0.42, 0), mt = [new THREE.MeshLambertMaterial({ color: '#4a505e' }), new THREE.MeshLambertMaterial({ color: '#343945', emissive: col, emissiveIntensity: 0.35 })], st = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.4, r = R * (0.2 + Math.random() * 0.75), q = new THREE.Mesh(geo, mt[i % 2]); q.scale.setScalar(0.4 + Math.random() * 0.9); grp.add(q); st.push([q, x + Math.sin(a) * r, z + Math.cos(a) * r, up * (0.7 + Math.random() * 0.8), a]); }
  A.addFx(grp, 1.2, (u) => { const t = u * 1.2; for (const [q, px, pz, v, a] of st) { q.position.set(px + Math.sin(a) * t * 3, Math.max(y - 0.6, y + v * t - 10 * t * t), pz + Math.cos(a) * t * 3); q.rotation.set(t * 5 + a, t * 4, a); } if (u >= 1) { geo.dispose(); mt.forEach((q) => q.dispose()); } });
}
// vị trí Găng Tay (tay trái)
const gauntletPos = (p) => { const f = p.fighter; if (!f || !f.L) return posOf(p); return f.L.hand.getWorldPosition(new THREE.Vector3()); };
// lưỡi sóng kiếm nằm ngang bán kính r (cung 150°): ba lớp cung sáng + tường năng lượng thấp phía trước. userData.fade(k), free()
function obBlade(r) {
  const grp = new THREE.Group(), mats = [], L = 2.7, add = (geo, c, o, y, flat) => { const mat = basic(c, o, ADD2), q = new THREE.Mesh(geo, mat); if (flat) q.rotation.x = -Math.PI / 2; q.position.y = y; mats.push([mat, o]); grp.add(q); };
  add(new THREE.RingGeometry(r * 0.45, r, 34, 1, -Math.PI / 2 - L / 2, L), OB.t, 0.65, 0, 1); add(new THREE.RingGeometry(r * 0.8, r * 0.98, 34, 1, -Math.PI / 2 - L / 2, L), '#ffffff', 0.95, 0.02, 1);
  add(new THREE.RingGeometry(r * 0.62, r * 0.7, 30, 1, -Math.PI / 2 - L * 0.38, L * 0.76), OB.t2, 0.7, 0.03, 1); add(new THREE.CylinderGeometry(r * 1.02, r * 0.96, 1.5, 34, 1, true, -L / 2, L), OB.t, 0.4, 0, 0);
  grp.userData = { fade: (k) => mats.forEach(([m, o]) => { m.opacity = o * k; }), free: () => grp.children.forEach((q) => { q.geometry.dispose(); q.material.dispose(); }) };
  return grp;
}
// Q: gồng đao ra sau, chém ngang phóng sóng kiếm
function obWaveFx(m, p, K) {
  const d = m.d, yw = m.yaw, x0 = m.x, y0 = m.y || 0, z0 = m.z, sx = Math.sin(yw), sz = Math.cos(yw);
  obStand(p, yw, d + 0.16); p.fighter.playAnim('iaicharge', d + 0.05); handFx(p, d, [OB.t, OB.t2], 0.9, -3, 0.9);
  if (near(x0, z0, 60)) { A.spName(x0, y0 + 3.4, z0, K); A.tone(90, d, 'sawtooth', 0.08, 180); }
  A.groundRing(x0, y0, z0, OB.t, 2.4, d);
  A.later(d, () => {
    if (!p.alive) return;
    p.fighter.playAnim('sweep', 0.5);
    for (const [r, c, h] of [[4, OB.t, 1.1], [3.5, '#ffffff', 1.12]]) A.crescent(x0, y0, z0, yw, c, r, 190, 0, 0.26, h);
    const B = obBlade(K.w), T = m.ms, len = m.len; B.rotation.y = yw;
    A.addFx(B, T + 0.18, (u) => { const t = u * (T + 0.18), k = Math.min(1, t / T), D = 0.6 + k * (len - 0.6); B.position.set(x0 + sx * (D - K.w * 0.8), y0 + 1.05, z0 + sz * (D - K.w * 0.8)); B.userData.fade(t > T ? 1 - (t - T) / 0.18 : 1); if (u >= 1) B.userData.free(); });
    // rãnh sáng cày trên mặt đất theo sóng
    for (let i = 2; i < len; i += 2.2) A.later((i / len) * T, () => { const x = x0 + sx * i, z = z0 + sz * i; for (const s of [-1, 1]) A.burst(x + sz * s * K.w * 0.7, y0 + 0.3, z - sx * s * K.w * 0.7, i % 4 < 2 ? OB.t : OB.dust, 5, 5, 0.5, 0.16, 6); A.burst(x, y0 + 0.9, z, OB.t2, 3, 3, 0.35, 0.12, 0); });
    const gm = basic(OB.t, 0.7, ADD2), gl = new THREE.Mesh(new THREE.PlaneGeometry(0.35, len), gm); gl.rotation.set(-Math.PI / 2, 0, yw); gl.position.set(x0 + sx * len / 2, y0 + 0.06, z0 + sz * len / 2); A.addFx(gl, 0.9, (u) => { gm.opacity = 0.7 * (1 - u); gl.scale.x = 1 + u; });
    if (near(x0, z0, 70)) { A.sfx.swing(); A.noise(0.4, 0.3, 1500); A.tone(420, 0.35, 'sawtooth', 0.08, -300); } shakeNear(x0, z0, 20, 0.4);
  });
}
// E: lao tới, 5 nhát chém đổi chiều, giơ đao rồi bổ xuống nứt đất
function obExecFx(m, p, K) {
  const yw = m.yaw, d = m.d, len = m.len, sx = Math.sin(yw), sz = Math.cos(yw), y = m.y || 0, ev = K.every / 1000, w = K.wind / 1000, comb = d + K.n * ev, total = comb + w;
  const ex = m.x + sx * len, ez = m.z + sz * len, cx = ex + sx * K.reach, cz = ez + sz * K.reach;
  obStand(p, yw, total + 0.12); if (isMe(p) && len > 0.1) { const L = g0().L; L.dashT = d; L.dvx = (sx * len) / d; L.dvz = (sz * len) / d; A.sendState(true); }
  p.fighter.playAnim('dashslash', d + 0.12);
  for (let i = 0; i < 3; i++) A.later((i * d) / 3, () => { const P = posOf(p); A.afterimage(p, P.x, P.y || 0, P.z, yw, OB.t); });
  for (let i = 0; i <= len; i += 1.4) A.burst(m.x + sx * i, y + 0.3, m.z + sz * i, i % 2.8 < 1.4 ? OB.t : OB.dust, 2, 3, 0.4, 0.13, 0);
  if (near(m.x, m.z, 60)) { A.spName(m.x, y + 3.4, m.z, K); A.sfx.dash(); }
  for (let i = 0; i < K.n; i++) A.later(d + i * ev, () => {
    if (!p.alive) return;
    p.fighter.playAnim(i % 2 ? 'backslash' : 'slash', ev * 1.5);
    const t0 = [0.6, -0.6, 0.15, -0.95, 0.95][i % 5]; A.crescent(ex, y, ez, yw, OB.t, 4.2, 175, t0, 0.28, 1.2); A.crescent(ex, y, ez, yw, '#ffffff', 3.7, 150, t0, 0.2, 1.22);
    impactStar(cx, y + 1.2, cz, yw, 1.2); A.burst(cx, y + 1.1, cz, OB.t, 10, 7, 0.35, 0.13, 2); if (near(cx, cz, 60)) { A.sfx.swing(); A.noise(0.08, 0.22, 2200); }
  });
  A.later(comb, () => { if (!p.alive) return; p.fighter.playAnim('smash', w / 0.6); handFx(p, w, [OB.t, OB.t2, '#ffffff'], 1, -6, 1); A.warnDisk(cx, cz, K.finRad, w, OB.t); });
  A.later(total, () => {
    if (!p.alive) return;
    A.crescent(ex, y, ez, yw, OB.t, 5, 150, 1.5, 0.34, 1.6); A.crescent(ex, y, ez, yw, '#ffffff', 4.5, 130, 1.5, 0.26, 1.6);
    groundCrack(cx, y, cz, K.finRad * 0.85, OB.t); waveRing(cx, y, cz, K.finRad, OB.t2, 0.45); obDebris(cx, y, cz, K.finRad * 0.8, 12, OB.t);
    const cm = basic(OB.t, 0.8, ADD2), col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.5, 7, 16, 1, true), cm); col.position.set(cx, y + 3.5, cz); A.addFx(col, 0.35, (u) => { cm.opacity = 0.8 * (1 - u); col.scale.set(1 + u, 1, 1 + u); });
    A.burst(cx, y + 0.4, cz, OB.dust, 34, 11, 0.8, 0.24, 9); if (near(cx, cz, 80)) { A.sfx.smash(); A.sfx.boom(0.8); A.noise(0.5, 0.35, 420); } shakeNear(cx, cz, 28, 0.9);
  });
}
// C: dựng đao chắn trước người, màn sáng lục giác; chém phản công
function obGuardFx(m, p, K) {
  const tok = (p.obG = {}), yw = m.yaw; obStand(p, yw, m.d); p.fighter.playAnim('kdguard', m.d + 0.1);
  const grp = new THREE.Group(), f = basic(OB.t, 0.22, ADD2), r = basic(OB.t2, 0.85, ADD2), hex = new THREE.Mesh(new THREE.CircleGeometry(1.55, 6), f), rim = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.6, 6), r), rim2 = new THREE.Mesh(new THREE.RingGeometry(0.88, 0.94, 6), r);
  grp.add(hex, rim, rim2);
  A.addFx(grp, m.d + 0.1, (u) => {
    if (p.obG !== tok || !p.alive) { grp.visible = false; return; }
    const P = posOf(p), y1 = yawOf(p), k = Math.min(1, u * 9); grp.position.set(P.x + Math.sin(y1) * 1.15, P.y + 1.45, P.z + Math.cos(y1) * 1.15); grp.rotation.y = y1; grp.scale.setScalar(k); rim2.rotation.z += 0.04; f.opacity = 0.2 + Math.sin(u * 30) * 0.07; r.opacity = 0.85 * (u > 0.9 ? (1 - u) * 10 : 1);
  });
  A.groundRing(m.x, m.y, m.z, OB.t, 2.2, 0.4); A.burst(m.x, m.y + 0.2, m.z, OB.dust, 14, 6, 0.6, 0.2, 7);
  if (near(m.x, m.z, 60)) { A.spName(m.x, m.y + 3.4, m.z, K); A.sfx.block(); A.tone(130, 0.4, 'triangle', 0.14, 60); }
}
function obCounterFx(m, p, K) {
  const yw = m.yaw, x = m.x, y = m.y || 0, z = m.z; p.obG = null; obStand(p, yw, m.d + 0.16); if (isMe(p)) g0().L.chargeT = m.d + 0.16;
  p.fighter.playAnim('sweep', m.d / 0.48);
  if (m.hit) { const fx = x + Math.sin(yw) * 1.2, fz = z + Math.cos(yw) * 1.2; impactStar(fx, y + 1.5, fz, yw, 2.2); A.burst(fx, y + 1.5, fz, OB.t2, 26, 9, 0.4, 0.13, 0); if (near(x, z, 60)) { A.sfx.block(); A.tone(1500, 0.25, 'triangle', 0.12, -700); } shakeNear(x, z, 14, 0.4); }
  A.later(m.d, () => {
    if (!p.alive) return;
    for (const [r, c, t] of [[K.len, OB.t, 0], [K.len * 0.88, '#ffffff', 0.05], [K.len * 0.95, OB.t2, -0.3]]) A.crescent(x, y, z, yw, c, r, K.arc + 20, t, 0.34, 1.15);
    for (let i = -2; i <= 2; i++) { const a = yw + i * 0.5, R = K.len * 0.8; A.burst(x + Math.sin(a) * R, y + 1, z + Math.cos(a) * R, i % 2 ? OB.t : OB.t2, 9, 8, 0.45, 0.15, 3); A.burst(x + Math.sin(a) * R, y + 0.2, z + Math.cos(a) * R, OB.dust, 5, 6, 0.6, 0.2, 6); }
    shockRing(x + Math.sin(yw) * 3, y + 1.3, z + Math.cos(yw) * 3, yw, m.hit ? 1.8 : 1.2, OB.t, 0.4); waveRing(x, y, z, K.len, OB.t, 0.4, 0.08);
    if (near(x, z, 70)) { A.sfx.swing(); A.sfx.smash(); A.noise(0.3, 0.3, 1200); } shakeNear(x, z, 22, m.hit ? 0.8 : 0.5);
  });
}
// Z: ném đại đao xoáy về phía trước rồi cắm xuống đất, thân đá nứt toác toả sáng
function obThrowFx(m, p, K) {
  const yw = m.yaw, sx = Math.sin(yw), sz = Math.cos(yw), x = m.x, y = m.y || 0, z = m.z, at = m.at, f = p.fighter;
  obStand(p, yw, m.d + 0.1); f.playAnim('throw', at / 0.45);
  if (near(x, z, 80)) { A.spName(x, y + 3.6, z, K); A.sayLine && A.sayLine(x, y + 4.2, z, K.say, OB.a); }
  A.later(at, () => {
    if (!p.alive) return;
    if (f.wobj) f.wobj.visible = false;
    const W = buildWeapon('starcleaver'), grp = new THREE.Group(), spin = new THREE.Group(); W.userData.inner.rotation.set(0, 0, 0); W.position.y = -0.8; spin.add(W); grp.add(spin); grp.scale.setScalar(1.35); grp.rotation.y = yw;
    const T = m.ms, stay = 1.7, len = m.len;
    A.addFx(grp, T + stay, (u) => {
      const t = u * (T + stay);
      if (t < T) { const D = 1 + (t / T) * (len - 1); grp.position.set(x + sx * D, y + 1.4, z + sz * D); spin.rotation.set(Math.PI / 2, 0, t * 34); if (Math.random() < 0.8) A.burst(grp.position.x, y + 1.4, grp.position.z, Math.random() < 0.5 ? OB.t : OB.t2, 2, 3, 0.35, 0.12, 0); return; }
      const k = Math.min(1, (t - T) / 0.12); grp.position.set(x + sx * len, y + 1.75 - k * 0.5, z + sz * len); spin.rotation.set(Math.PI - 0.3, 0, 0); // cắm mũi xuống đất, chuôi chổng lên
      if (t > T + stay - 0.35) grp.scale.setScalar(1.35 * Math.max(0.01, (T + stay - t) / 0.35));
    });
    A.later(T, () => { const ex = x + sx * len, ez = z + sz * len; groundCrack(ex, y, ez, 2.4, OB.t); if (near(ex, ez, 60)) A.sfx.smash(); });
    A.crescent(x, y, z, yw, OB.t, 3.4, 150, 0.8, 0.25, 1.3); if (near(x, z, 60)) { A.sfx.swing(); A.noise(0.35, 0.25, 1600); }
  });
  const t0 = at + 0.28, rest = m.d - t0;
  A.later(t0, () => {
    if (!p.alive) return;
    f.playAnim('roarup', rest + 0.7);
    const chest = () => { const P = posOf(p); return [P.x + Math.sin(yw) * 0.35, (P.y || 0) + 1.75, P.z + Math.cos(yw) * 0.35]; }; const hand = () => { const q = gauntletPos(p); return [q.x, q.y, q.z]; }; OB.stones.forEach((c) => gatherTo(hand, rest, c, 9)); gatherTo(chest, rest, OB.a, 16);
    const mt = [basic(OB.a, 0.35, ADD2), basic(OB.a2, 0.25, ADD2)], col = new THREE.Group(); mt.forEach((q, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5 - i * 0.6, 2.1 - i * 0.7, 11, 24, 1, true), q); c.position.y = 5.5; col.add(c); }); col.position.set(x, y, z);
    A.addFx(col, rest + 0.3, (u) => { col.rotation.y = u * 6; col.scale.set(0.3 + u * 0.8, Math.min(1, u * 2.5), 0.3 + u * 0.8); mt.forEach((q, i) => { q.opacity = (0.4 - i * 0.12) * (u > 0.75 ? (1 - u) / 0.25 : 1); }); });
    for (let i = 0; i < 5; i++) A.later((i * rest) / 5, () => { A.groundRing(x, y, z, i % 2 ? OB.a2 : OB.a, 1.6 + i * 0.8, 0.4); A.burst(x + rnd(-1.6, 1.6), y + 0.2, z + rnd(-1.6, 1.6), OB.dust, 7, 3, 1, 0.24, -5); });
    if (near(x, z, 80)) { A.sfx.roar(); A.tone(50, rest + 0.3, 'sawtooth', 0.16, 170); }
  });
}
function gunOnFx(m, p, f) { // tin 'poss': Aki hoá Quỷ Súng, đánh thường bằng súng
  const g = g0(), P = posOf(p), ws = p.profile.weapons.map((w) => (w ? 'gunfiend' : w));
  p.profile = { ...p.profile, weapons: ws }; f.profile = p.profile; f.equip('gunfiend');
  const s1 = f.group.scale.x; A.addFx(new THREE.Group(), 0.8, (u) => { const e = 1 - Math.pow(1 - u, 3); f.group.scale.setScalar(s1 * (0.19 + 0.81 * e + Math.sin(u * 40) * 0.02 * (1 - e))); if (u >= 1) f.group.scale.setScalar(s1); });
  waveRing(P.x, P.y, P.z, 6, '#ff8a3a', 0.5); waveRing(P.x, P.y, P.z, 11, '#fff0c8', 0.7); A.burst(P.x, P.y + 5, P.z, '#ffb040', 44, 12, 0.8, 0.42, 0); shakeNear(P.x, P.z, 45, 1);
  A.burst(P.x, P.y + 2.6, P.z, '#ff8a3a', 32, 10, 0.7, 0.3, 0); A.burst(P.x, P.y + 1.3, P.z, '#8a8078', 26, 9, 1, 0.5, -1); A.groundRing(P.x, P.y, P.z, '#ff8a3a', 6, 0.6);
  if (p === g.me) banner('🔫 Quỷ Súng: chuột trái bắn súng · Q / E / C là chiêu súng · Z trở về', '#ff8a3a', 2.8);
}
function coreOnFx(m, p, f) { // tin 'poss': đổi sang thân Lõi Sao, tay không
  const g = g0(), P = posOf(p), s1 = f.group.scale.x, ws = p.profile.weapons.map((w) => (w ? 'corefist' : w)), live = () => !!p.baseProfile && p.fighter === f;
  p.profile = { ...p.profile, weapons: ws }; f.profile = p.profile; f.equip('corefist');
  A.addFx(new THREE.Group(), 0.3, (u) => f.group.scale.setScalar(s1 * (0.82 + 0.18 * u + Math.sin(u * Math.PI) * 0.08)));
  bodyAura(p, m.d, [OB.t, OB.a, OB.a2], 0.3, live);
  A.addFx(new THREE.Group(), m.d, () => { if (live() && f.obCore) f.obCore.scale.setScalar((f.obBoost || 1) * (1 + Math.sin(performance.now() / 170) * 0.09)); });
  if (p !== g.me) return;
  const L = g.L; L.spCd = L.rCd = L.cCd = L.zCd = 0; L.buffT = m.d; L.buffK = { atk: m.atk, spd: 0, label: '🧤 Găng Tay Vô Cực: +100% công, +30% thủ', forever: 1 };
  A.updateHud(); banner('🧤 GĂNG TAY VÔ CỰC: Q / E / C là chiêu mới · Z trở về dạng thường', OB.a, 3.2);
}
function obAwakeFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, r = m.r; p.fighter.playAnim('roarup', 0.7);
  redBlast(x, y, z, r * 0.6, false, OB.a); blastDome(x, y, z, r, [[OB.a, 0.35, 1], [OB.a2, 0.3, 0.7]], 0.7); waveRing(x, y, z, r * 1.2, OB.a2, 0.5); obDebris(x, y, z, r * 0.7, 16, OB.a, 7);
  if (near(x, z, 90)) { A.sfx.roar(); A.sfx.boom(1); } shakeNear(x, z, 40, 1);
}
// Lõi Sao Q (đỏ): khí đỏ dồn vào nắm đấm, đấm xuống đất nổ K.rad m
function obQuakeFx(m, p, K) {
  const d = m.d, x = m.x, y = m.y || 0, z = m.z, R = m.rad; obStand(p, m.yaw, d + 0.25); p.fighter.playAnim('smash', d / 0.62);
  const hp = () => { const h = gauntletPos(p); return [h.x, h.y, h.z]; }; gatherTo(hp, d, OB.red, 30); gatherTo(hp, d, '#e6c0ff', 14);
  const cm = basic('#f4e8ff', 0.95, ADD), hm = basic(OB.red, 0.5, ADD), orb = new THREE.Group(), c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), cm), h = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), hm); orb.add(c, h);
  A.addFx(orb, d, (u) => { orb.position.set(...hp()); orb.scale.setScalar(0.3 + u * 1.1 + Math.sin(u * 60) * 0.06); if (Math.random() < 0.35) redBolt([orb.position.x, orb.position.y, orb.position.z], [orb.position.x + rnd(-1.4, 1.4), orb.position.y + rnd(-1.2, 1), orb.position.z + rnd(-1.4, 1.4)], 0.04, 0.12, 1, [[OB.red, 2, 0.5], ['#ffffff', 0.8, 1]]); });
  A.warnDisk(x, z, R, d, OB.red); if (near(x, z, 80)) { A.spName(x, y + 3.8, z, K); A.tone(70, d, 'sawtooth', 0.14, 220); }
  A.later(d, () => {
    if (!p.alive) return;
    redBlast(x, y, z, R * 0.36, true, OB.red); blastDome(x, y, z, R, [[OB.red, 0.16, 1], ['#c878ff', 0.14, 0.72]], 0.7); // vòm nhạt: không che màn hình người tung chiêu
    groundCrack(x, y, z, R * 0.95, OB.red); groundCrack(x, y, z, R * 0.5, '#d8a0ff'); waveRing(x, y, z, R * 1.1, '#e6c0ff', 0.55, 0.12); waveRing(x, y, z, R * 0.8, OB.red, 0.7, 0.18); obDebris(x, y, z, R * 0.85, 20, OB.red, 8);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, r = R * rnd(0.4, 0.85); A.later(0.05 + i * 0.03, () => { const cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r, jm = basic(i % 2 ? '#d08aff' : OB.red, 0.75, ADD2), j = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.8, 5, 12, 1, true), jm); j.position.set(cx, y + 2.5, cz); A.addFx(j, 0.4, (u) => { jm.opacity = 0.75 * (1 - u); j.scale.set(1 + u * 0.6, 0.4 + u, 1 + u * 0.6); }); A.burst(cx, y + 0.4, cz, OB.red, 8, 8, 0.6, 0.18, 5); }); }
    if (near(x, z, 90)) A.tone(48, 0.8, 'sine', 0.3, -20); shakeNear(x, z, 45, 1.3);
  });
}
// Lõi Sao E (xanh): cổng không gian – lõi đen, đĩa bồi tụ nghiêng, vệt xoáy hút vào; hết giờ sụp lại rồi nổ
function obRiftFx(m, p, K) {
  const x = m.tx, z = m.tz, y = yAt(x, z), d = m.d, R = m.rad, cy = y + 2; obStand(p, m.yaw, 0.45); p.fighter.playAnim('raise', d + 0.2);
  const grp = new THREE.Group(), im = basic(OB.bl, 0.55, ADD2), lm = basic(OB.bl2, 0.85, ADD2), dm = basic('#020614', 0.96), gm = basic('#0a1c4a', 0.38, { side: THREE.DoubleSide }), em = basic(OB.bl, 0.75, ADD2);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 18), dm), halo = new THREE.Mesh(new THREE.SphereGeometry(1.22, 26, 18), im), disk = new THREE.Group(); core.position.y = halo.position.y = disk.position.y = 2; grp.add(core, halo, disk);
  for (const [r0, r1, mt] of [[1.35, 1.8, lm], [1.9, 2.9, im], [3.0, 3.25, lm]]) disk.add(new THREE.Mesh(new THREE.RingGeometry(r0, r1, 44), mt)); disk.rotation.x = -Math.PI / 2 + 0.38;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(R, 48), gm), edge = new THREE.Mesh(new THREE.RingGeometry(R - 0.22, R, 60), em); for (const q of [ground, edge]) { q.rotation.x = -Math.PI / 2; grp.add(q); } ground.position.y = 0.05; edge.position.y = 0.08;
  // cánh xoáy trên mặt đất: các dải cong từ mép vào tâm
  const arms = new THREE.Group(); arms.position.y = 0.1; for (let i = 0; i < 6; i++) { const P = []; for (let j = 0; j <= 16; j++) { const k = j / 16, a = i * Math.PI / 3 + k * 2.4, r = R * (1 - k) + 0.6; P.push(new THREE.Vector3(Math.sin(a) * r, k * k * 1.4, Math.cos(a) * r)); } arms.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 26, 0.09, 5), i % 2 ? lm : im)); } grp.add(arms);
  grp.position.set(x, y, z);
  A.addFx(grp, d, (u) => {
    const o = Math.min(1, u * 6), sq = u > 0.88 ? Math.max(0.05, (1 - u) / 0.12) : 1; core.scale.setScalar(o * (1 + u * 0.5) * sq); halo.scale.setScalar(o * (1 + u * 0.55 + Math.sin(u * 70) * 0.05) * sq); disk.scale.setScalar(o * sq); disk.children.forEach((q, i) => { q.rotation.z += 0.12 + i * 0.05; });
    arms.rotation.y -= 0.09; arms.scale.set(1 - u * 0.25, 1, 1 - u * 0.25); gm.opacity = 0.38 * o; em.opacity = 0.75 * o; if (u >= 1) grp.traverse((q) => q.geometry && q.geometry.dispose());
  });
  // vệt sáng bị hút vào tâm
  for (let i = 0; i < 44; i++) A.later((i / 44) * d * 0.86, () => {
    const a = Math.random() * 6.283, r = R * rnd(0.45, 1), h = rnd(0.2, 3.5), sm = basic(Math.random() < 0.5 ? OB.bl2 : OB.bl, 0.9, ADD2), s = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.6), sm);
    A.addFx(s, 0.38, (u) => { const k = 1 - u * u, b = a + u * 0.9; s.position.set(x + Math.sin(b) * r * k, cy + (y + h - cy) * k, z + Math.cos(b) * r * k); s.lookAt(x, cy, z); sm.opacity = 0.9 * Math.min(1, u * 5); });
  });
  if (near(x, z, 90)) { A.spName(m.x, (m.y || 0) + 3.8, m.z, K); A.tone(420, d, 'sine', 0.12, -360); A.tone(52, d, 'sawtooth', 0.12, 30); A.noise(d, 0.12, 300); } shakeNear(x, z, R + 8, 0.3);
  A.later(d - 0.2, () => { if (p.alive) p.fighter.playAnim('clap', 0.45); });
  A.later(d, () => {
    if (!p.alive) return;
    const r = K.finRad; redBlast(x, y, z, r * 0.75, true, OB.bl); blastDome(x, y, z, r * 1.25, [[OB.bl, 0.4, 1], [OB.bl2, 0.4, 0.65]], 0.7); waveRing(x, y + 1.6, z, R * 0.75, OB.bl2, 0.45, 0.06); obDebris(x, y, z, r, 14, OB.bl, 7);
    for (let i = 0; i < 6; i++) { const a = rnd(0, 6.283), q = rnd(3, 6); redBolt([x, cy, z], [x + Math.sin(a) * q, y + rnd(0.2, 4), z + Math.cos(a) * q], 0.09, 0.3, 2, [[OB.bl, 2, 0.5], ['#ffffff', 0.8, 1]]); } shakeNear(x, z, 40, 1.1);
  });
}
// Lõi Sao C (hổ phách): đập hai nắm đấm vào lõi, sóng hủy diệt lan m.r mét
function obDoomFx(m, p, K) {
  const d = m.d, x = m.x, y = m.y || 0, z = m.z, R = m.r, f = p.fighter, yw = m.yaw; obStand(p, yw, d + 0.3); f.playAnim('gauntlet', d + 0.3); f.stoneBoost = d + 1;
  const chest = () => { const q = gauntletPos(p); return [q.x, q.y, q.z]; }; OB.stones.forEach((c) => gatherTo(chest, d, c, 14));
  const cm = basic('#ffffff', 0.95, ADD), hm = basic(OB.a, 0.5, ADD), orb = new THREE.Group(); orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), cm), new THREE.Mesh(new THREE.SphereGeometry(0.85, 18, 14), hm));
  A.addFx(orb, d, (u) => { orb.position.set(...chest()); orb.scale.setScalar(0.15 + u * u * 0.9 + Math.sin(u * 80) * 0.05); });
  if (near(x, z, R)) { skyDim(d + m.ms * 0.7, 'radial-gradient(circle at 50% 60%,rgba(255,170,60,.16),rgba(40,14,0,.55) 75%)'); A.spName(x, y + 3.8, z, K); A.sayLine && A.sayLine(x, y + 4.4, z, K.say, OB.a); A.tone(40, d, 'sawtooth', 0.2, 260); }
  for (let i = 0; i < 6; i++) A.later((i * d) / 6, () => { A.groundRing(x, y, z, i % 2 ? OB.a2 : OB.a, 6 - i * 0.8, 0.35); A.burst(x + rnd(-3, 3), y + 0.2, z + rnd(-3, 3), OB.dust, 8, 3, 1.1, 0.26, -6); });
  A.later(d, () => {
    if (!p.alive) return;
    if (near(x, z, R)) { skyDim(0.5, '#fff6dc'); A.tone(2400, 0.07, 'square', 0.2, -1600); A.noise(0.06, 0.45, 3200); } // tiếng búng tay + loé trắng
    const T = m.ms, wm = basic(OB.a, 0.55, ADD2), tm = basic('#ffffff', 0.9, ADD2), bm = basic('#ff6a1a', 0.4, ADD2), dm = basic('#ffd890', 0.1, ADD2), grp = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.985, 1, 96, 1, true), wm), wall2 = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.9, 1, 96, 1, true), bm), crest = new THREE.Mesh(new THREE.TorusGeometry(1, 0.006, 6, 96), tm), foot = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 96), wm), veil = new THREE.Mesh(new THREE.CircleGeometry(0.9, 64), dm);
    crest.rotation.x = foot.rotation.x = veil.rotation.x = -Math.PI / 2; grp.add(wall, wall2, crest, foot, veil); grp.position.set(x, y, z);
    A.addFx(grp, T + 0.25, (u) => {
      const t = u * (T + 0.25), k = Math.min(1, t / T), r = Math.max(0.5, R * k), H = 7 * (1 - k * 0.45), o = t > T ? 1 - (t - T) / 0.25 : 1; wall.scale.set(r, H, r); wall2.scale.set(r, H * 0.7, r); wall.position.y = H / 2; wall2.position.y = H * 0.35; crest.scale.set(r, r, 40); crest.position.y = H; foot.scale.set(r, r, 1); foot.position.y = 0.12; veil.scale.set(r, r, 1); veil.position.y = 0.09;
      wm.opacity = 0.55 * o; tm.opacity = 0.9 * o; bm.opacity = 0.4 * o; dm.opacity = 0.1 * o * (1 - k * 0.6); if (u >= 1) grp.children.forEach((q) => q.geometry.dispose());
      const L = g0().L, a0 = Math.atan2(L.x - x, L.z - z); for (let i = 0; i < 3; i++) { const a = a0 + rnd(-1, 1) * Math.min(3.14, 14 / Math.max(1, r)); A.burst(x + Math.sin(a) * r, y + rnd(0.1, 1.6), z + Math.cos(a) * r, i ? OB.a : OB.dust, 2, 6, 0.6, 0.26, 4); }
    });
    redBlast(x, y, z, 4, false, OB.a); blastDome(x, y, z, 14, [[OB.a, 0.14, 1]], 0.6); waveRing(x, y, z, 12, OB.a2, 0.5, 0.05); obDebris(x, y, z, 7, 12, OB.a, 8);
    const L = g0().L, D = Math.hypot(L.x - x, L.z - z); if (D < R + 10) A.later(Math.min(1, D / R) * T, () => { g0().shake = Math.max(g0().shake, 1.5); A.sfx.boom(1.4); A.noise(1, 0.4, 300); A.tone(38, 1.1, 'sine', 0.3, -12); });
  });
}
// nội tại Sức Mạnh Titan: đòn đánh thường lướt tới kẻ địch gần nhất trước mặt (tối đa lunge m)
function titanLunge(R) {
  const g = g0(), L = g.L, me = g.me; if (L.veh || L.rootT > 0 || L.hover) return;
  let tg = null, bd = R + 2.4; for (const o of [...g.players.values(), ...g.mobs.values()]) { if (!A.isFoe(o)) continue; const dx = o.x - L.x, dz = o.z - L.z, d = Math.hypot(dx, dz) || 1; if (d < bd && (dx * Math.sin(L.yaw) + dz * Math.cos(L.yaw)) / d > 0.5) { bd = d; tg = o; } }
  const yaw = tg ? Math.atan2(tg.x - L.x, tg.z - L.z) : L.yaw, want = tg ? Math.min(R, bd - 1.7 - (tg.rad || 0)) : 1.8; if (want < 0.3) return;
  const len = S.lineLen(g.map, L.x, L.z, yaw, want), T = 0.17; if (len < 0.2) return;
  L.yaw = me.yaw = yaw; L.dashT = T; L.dvx = (Math.sin(yaw) * len) / T; L.dvz = (Math.cos(yaw) * len) / T;
  const c = me.baseProfile ? OB.a : OB.t; A.afterimage(me, L.x, L.y, L.z, yaw, c); A.burst(L.x, L.y + 0.2, L.z, OB.dust, 8, 5, 0.5, 0.18, 6);
}

/* ---- móc riêng cho nhóm này (gọi từ các hàm hero… ở trên) */
function newSpecialFx(m, p, K) {
  const o = m.o;
  if (o === 'obrakhan') { if (!m.r) obWaveFx(m, p, K); else obExecFx(m, p, K); return true; }
  if (o === 'obrakhancore') { if (!m.r) obQuakeFx(m, p, K); else obRiftFx(m, p, K); return true; }
  if (o === 'waterblade') { if (!m.r) suiDragonFx(m, p, K); else A.groundRing(m.x, m.y, m.z, K.c, 2, 0.35); return true; } // E: từng nhát chém đi theo tin 'swhit'
  if (o === 'copyninja') { if (!m.r) raiDragonFx(m, p, K); else kamuiCastFx(m, p, K); return true; }
  if (o === 'moonblade' || o === 'moonbladex') { if (!m.r) moonStepFx(m, p, K); else moonDragonFx(m, p, K); return true; }
  if (o === 'muzan' || o === 'muzandemon') { if (!m.r) bloodWhip(m, p, K); else bloodPool(m, p, K); return true; }
  if (o === 'david') { if (!m.r) sandeFx(m, p, K); else cannonStepFx(m, p, K); return true; }
  if (o === 'davidskel') { if (!m.r) gravCrushFx(m, p, K); else titanPunchFx(m, p, K); return true; }
  if (o === 'yuta') { if (!m.r) yutaDashFx(m, p, K); else rikaPunchFx(m, p, K); return true; }
  if (o === 'kaido') { if (!m.r) raimeiFx(m, p, K); else kdWhirlFx(m, p, K); return true; }
  if (o === 'kaidodragon') { if (!m.r) kdTornadoFx(m, p, K); else kdChargeFx(m, p, K); return true; }
  if (o === 'sukuna') { if (!m.r) dismantleFx(m, p, K); else cleaveFx(m, p, K); return true; }
  if (o === 'gokublack') { if (!m.r) handBladeFx(m, p, K); else blackClonesFx(m, p, K); return true; }
  if (o === 'gokuape') { if (!m.r) apeBeamFx(m, p, K); else apeSlamFx(m, p, K); return true; }
  if (o === 'gokussj4') { if (!m.r) dragonFistFx(m, p, K); else kame10Fx(m, p, K); return true; }
  if (o === 'jiren') { if (!m.r) powerImpactFx(m, p, K); else omegaFx(m, p, K); return true; }
  if (o === 'broly') { if (!m.r) rampageFx(m, p, K); else novaChargeFx(m, p, K); return true; }
  if (o === 'orangegi' && m.r) { meteorFx(m, p, K); return true; }
  if (o === 'cook') { if (!m.r) sjCollierFx(m, p, K); else sjTableFx(m, p, K); return true; }
  if (o === 'strawhat') { if (!m.r) dawnRocketFx(m, p, K); else bajrangFx(m, p, K); return true; }
  if (o === 'threeblade') { if (!m.r) tigerHuntFx(m, p, K); else enmaChargeFx(m, p, K); return true; }
  if (o === 'geto') { if (!m.r) curseDragonFx(m, p, K); else curseOrbFx(m, p, K); return true; }
  if (o === 'chainsawdevil') { if (!m.r) sawBlitzFx(m, p, K); else devourFx(m, p, K); return true; }
  if (o === 'chainsaw') { if (!m.r) sawDashFx(m, p, K); else sawSpinFx(m, p, K); return true; }
  if (o === 'ichigo') { if (!m.r) getsugaFx(m, p, K); else shunpoCutFx(m, p, K); return true; }
  if (o === 'jinwoo') { if (!m.r) shadowSlashFx(m, p, K); else shadowDashFx(m, p, K); return true; }
  if (o === 'deku' && !m.r) { dekuSmashDash(m, p, K); return true; }
  return false;
}
/* ------------------------------------------------------------ Eren: The Rumbling */
// Titan Đại Hình (theo ảnh mẫu): thân người không da – thớ cơ đỏ sọc dọc, gân trắng ở xương quai xanh, đầu gối, cổ tay, cổ chân; đầu nhỏ trọc, mặt nhe răng.
// Dựng theo chiều cao 1 (chân ở y = 0) rồi phóng lên H; dùng chung hình khối và vật liệu cho mọi con
const L_IN = -0.02; // gân đùi lệch vào trong
const COL = { mus: '#b8483c', mus2: '#8c2e26', ten: '#efd6c2', skin: '#d89a86', dark: '#2a0e0c' };
let colMats = null;
function colossalMats() {
  if (colMats) return colMats;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 64; i++) { const n = Math.sin(i * 12.9898) * 43758.5453, r = n - Math.floor(n); g.fillStyle = `rgba(105,18,12,${0.08 + r * 0.32})`; g.fillRect((i / 64) * 128, 0, 0.8 + r * 1.4, 64); } // thớ cơ chạy dọc
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const mk = (col, map) => { const m = toon(col).clone(); if (map) m.map = tex; return m; };
  colMats = { mus: mk(COL.mus, 1), mus2: mk(COL.mus2, 1), ten: mk(COL.ten), skin: mk(COL.skin), dark: mk(COL.dark), white: mk('#f4efe6'), line: new THREE.MeshBasicMaterial({ color: '#2a0806', side: THREE.BackSide }) };
  return colMats;
}
function colossal() {
  const T = colossalMats(), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const P = (par, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, ol = true, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); par.add(m);
    if (ol) { const o = new THREE.Mesh(geo, T.line); o.scale.setScalar(1.06); m.add(o); }
    return m;
  };
  P(body, G.sph(0.08, 16, 12), T.mus, 0, 0.5, 0, 1.35, 0.8, 0.95);                                  // hông
  P(body, G.cyl(0.15, 0.09, 0.27, 18), T.mus, 0, 0.655, 0, 1, 1, 0.62);                            // thân chữ V
  P(body, G.sph(0.15, 16, 10), T.mus, 0, 0.775, -0.01, 1, 0.32, 0.6);                              // bờ vai
  P(body, G.box(0.006, 0.2, 0.01), T.ten, 0, 0.6, 0.068, 1, 1, 1, false);                           // đường trắng giữa bụng
  for (const s of [-1, 1]) {
    P(body, G.sph(0.075, 14, 10), T.mus, s * 0.062, 0.725, 0.07, 1.15, 0.72, 0.5);                // ngực
    for (let r = 0; r < 3; r++) P(body, G.sph(0.026, 10, 8), T.mus2, s * 0.024, 0.565 + r * 0.04, 0.055 + r * 0.004, 1.1, 0.8, 0.45, false); // bụng
    P(body, G.sph(0.06, 12, 9), T.mus, s * 0.07, 0.8, -0.01, 1.3, 0.6, 1);                          // cơ cầu vai
    P(body, G.box(0.1, 0.008, 0.012), T.ten, s * 0.06, 0.785, 0.075, 1, 1, 1, false, 0, 0, -s * 0.25); // xương quai xanh
    P(body, G.box(0.006, 0.12, 0.01), T.ten, s * 0.06, 0.6, 0.06, 1, 1, 1, false, 0, 0, s * 0.25);   // gân sườn
  }
  P(body, G.cyl(0.03, 0.04, 0.06, 10), T.mus, 0, 0.82, 0);                                          // cổ
  const head = new THREE.Group(); head.position.set(0, 0.865, 0.005); body.add(head);
  P(head, G.sph(0.045, 14, 12), T.skin, 0, 0.01, 0, 0.9, 1.15, 1);
  P(head, G.box(0.05, 0.022, 0.035), T.mus, 0, -0.03, 0.02);                                        // hàm
  P(head, G.box(0.04, 0.008, 0.006), T.white, 0, -0.022, 0.042, 1, 1, 1, false);                    // hàm răng
  P(head, G.box(0.05, 0.008, 0.01), T.mus2, 0, 0.022, 0.036, 1, 1, 1, false);                       // gờ mày
  for (const s of [-1, 1]) P(head, G.sph(0.008, 8, 6), T.dark, s * 0.016, 0.012, 0.037, 1, 1, 1, false);
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.165, 0.765, 0); sh.rotation.z = s * 0.14; body.add(sh);
    P(sh, G.sph(0.058, 14, 10), T.mus, 0, 0, 0, 1.1, 1, 1.05);
    P(sh, G.cyl(0.042, 0.034, 0.2, 12), T.mus, 0, -0.11, 0);
    const el = new THREE.Group(); el.position.set(0, -0.21, 0); sh.add(el);
    P(el, G.cyl(0.034, 0.024, 0.19, 12), T.mus, 0, -0.095, 0);
    P(el, G.tor(0.026, 0.008, 14), T.ten, 0, -0.18, 0, 1, 1, 1, false, Math.PI / 2);                // gân cổ tay
    P(el, G.sph(0.03, 10, 8), T.mus2, 0, -0.215, 0.005, 0.9, 1.3, 0.8);
    arms.push({ sh, el, s });
    const hip = new THREE.Group(); hip.position.set(s * 0.062, 0.5, 0); body.add(hip);
    P(hip, G.cyl(0.07, 0.05, 0.22, 12), T.mus, 0, -0.11, 0);
    P(hip, G.sph(0.062, 12, 9), T.mus, 0, -0.1, 0.02, 1, 1.75, 0.95);                                 // cơ đùi trước
    P(hip, G.box(0.008, 0.18, 0.01), T.ten, L_IN * s, -0.12, 0.06, 1, 1, 1, false, 0, 0, s * 0.3);        // gân đùi
    const knee = new THREE.Group(); knee.position.set(0, -0.23, 0); hip.add(knee);
    P(knee, G.sph(0.04, 10, 8), T.ten, 0, 0, 0.012, 1, 1.1, 0.9);                                   // gân đầu gối
    P(knee, G.cyl(0.044, 0.03, 0.2, 12), T.mus, 0, -0.105, 0);
    P(knee, G.sph(0.046, 12, 9), T.mus, 0, -0.075, -0.014, 1, 1.6, 1);                               // bắp chân
    P(knee, G.tor(0.03, 0.009, 14), T.ten, 0, -0.205, 0, 1, 1, 1, false, Math.PI / 2);              // gân cổ chân
    P(knee, G.box(0.05, 0.03, 0.1), T.mus2, 0, -0.245, 0.025);
    legs.push({ hip, knee, s });
  }
  return { g, body, head, arms, legs };
}
// Z The Rumbling: Eren gầm, sét giáng từng điểm, Titan trồi lên trong hơi nước rồi sải bước (bước chân: bụi, nứt đất, rung màn hình), cuối đường chìm vào hơi nước
let rumbleSound = 0;
function rumbleFx(m, p, K) {
  const yw = m.yaw, fx = Math.sin(yw), fz = Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw), H = m.H, y = m.y || 0;
  const d = m.d, rise = m.rise, march = m.march, sink = 0.8, life = d + rise + march + sink, stride = 0.42 * H;
  p.fighter.playAnim('scream', d + 0.5);
  if (near(m.x, m.z, 90)) { A.sayLine(m.x, y + 3.2, m.z, K.roar, K.c); A.sfx.roar(); A.tone(40, life, 'sawtooth', 0.12, 20); }
  shakeNear(m.x, m.z, 60, 0.6);
  const fxK = 6 / m.lanes.length; // nhiều Titan thì bớt hạt khói mỗi con
  m.lanes.forEach((off, i) => {
    const dp = (m.deep && m.deep[i]) || 0, sx = m.x + rx * off + fx * dp, sz = m.z + rz * off + fz * dp, T = colossal(), lastStep = { n: -1 };
    T.g.scale.setScalar(H); T.g.rotation.y = yw; T.g.visible = false;
    A.later(d - 0.15 + i * 0.03, () => { // sét vàng cam giáng xuống chỗ Titan sắp trồi lên
      A.zigzag3(sx, y + H * 1.6, sz, sx, y, sz, '#ffd27a', 0.5); A.zigzag3(sx + 1, y + H * 1.4, sz - 1, sx, y, sz, '#ffffff', 0.4);
      A.boom(sx, y + 1, sz, 3, '#ffb060', 0); groundCrack(sx, y, sz, 3, K.c);
    });
    A.addFx(T.g, life, (u) => {
      const t = u * life;
      if (t < d) return;
      T.g.visible = true;
      if (t < d + rise) { // trồi lên giữa hơi nước
        const k = (t - d) / rise; T.g.position.set(sx, y - H * (1 - k * (2 - k)), sz);
        if (Math.random() < 0.7 * fxK) A.burst(sx + (Math.random() - 0.5) * H * 0.35, y + Math.random() * H * 0.5, sz + (Math.random() - 0.5) * H * 0.35, Math.random() < 0.6 ? '#f4ece6' : '#cfc4b8', 2, 3, 0.9, 0.9, -2);
        return;
      }
      const tm = Math.min(t - d - rise, march), dist = (m.len * tm) / march, ph = (dist / stride) * Math.PI;
      let sinkY = 0;
      if (t > d + rise + march) { const k = (t - d - rise - march) / sink; sinkY = -H * 0.7 * k * k; if (Math.random() < 0.8 * fxK) A.burst(sx + fx * dist + (Math.random() - 0.5) * H * 0.3, y + Math.random() * H * 0.6, sz + fz * dist + (Math.random() - 0.5) * H * 0.3, '#f4ece6', 2, 3, 0.9, 0.9, -2); }
      T.g.position.set(sx + fx * dist, y + sinkY, sz + fz * dist);
      for (const L of T.legs) { const w = Math.sin(ph) * L.s; L.hip.rotation.x = -w * 0.42; L.knee.rotation.x = Math.max(0, w) * 0.55; }
      for (const A2 of T.arms) A2.sh.rotation.x = Math.sin(ph) * A2.s * 0.32;
      T.body.position.y = Math.abs(Math.cos(ph)) * 0.015; T.body.rotation.z = Math.sin(ph) * 0.03; T.head.rotation.y = Math.sin(ph * 0.5) * 0.08;
      const n = Math.floor(ph / Math.PI);
      if (n !== lastStep.n && t <= d + rise + march) { // bước chân chạm đất
        lastStep.n = n; const s = n % 2 ? 1 : -1, footX = sx + fx * (dist + stride * 0.25) + rx * s * 0.062 * H, footZ = sz + fz * (dist + stride * 0.25) + rz * s * 0.062 * H;
        A.groundRing(footX, y, footZ, '#d8c8a8', H * 0.22, 0.6); A.burst(footX, y + 0.4, footZ, '#c8b89a', 14, 8, 0.9, 0.45, 6);
        if (n % 2 === 0) groundCrack(footX, y, footZ, H * 0.18, K.c);
        shakeNear(footX, footZ, 38, 0.45);
        const now = performance.now(); if (near(footX, footZ, 80) && now - rumbleSound > 160) { rumbleSound = now; A.sfx.smash(); A.noise(0.25, 0.25, 180); }
      }
    });
  });
}
/* ------------------------------------------------------------ Sanji (bộ chiêu mới) */
const SJ = { b: '#4ab0ff', b2: '#9ad8ff', w: '#e8f6ff', deep: '#1a6ad8' };
// lửa xanh bốc quanh hai cẳng chân trong sec giây
function legFlame(p, sec, rate = 2, cond) {
  const v = new THREE.Vector3();
  A.addFx(new THREE.Group(), sec, () => {
    const f = p.fighter; if (!p.alive || !f || !f.group.visible || (cond && !cond())) return;
    for (const lg of [f.LL, f.LR]) {
      if (!lg || !lg.knee) continue; lg.knee.getWorldPosition(v);
      for (let i = 0; i < rate; i++) if (Math.random() < 0.8) A.burst(v.x + (Math.random() - 0.5) * 0.18, v.y - 0.25 + Math.random() * 0.35, v.z + (Math.random() - 0.5) * 0.18, [SJ.b, SJ.b2, SJ.w][(Math.random() * 3) | 0], 1, 1.3, 0.35, 0.09, -5);
    }
  });
}
// cột lửa xanh bốc lên ở (x, y, z)
function blueFlamePillar(x, y, z, r, h, life = 0.55, c1 = SJ.b, c2 = SJ.w) { // c1, c2: màu khác (Kaido)
  const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, h, 20, 1, true), basic(c1, 0.55, ADD2)), core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.5, h * 0.9, 16, 1, true), basic(c2, 0.7, ADD2));
  for (const [o, op] of [[col, 0.55], [core, 0.7]]) A.addFx(o, life, (u) => { o.position.set(x, y + (h / 2) * Math.min(1, u * 3), z); o.scale.set(1 + u * 0.4, Math.min(1, u * 3), 1 + u * 0.4); o.material.opacity = op * (1 - u); o.rotation.y = u * 4; });
}
// vụ nổ lửa xanh trắng
function blueBlast(x, y, z, r, big) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), basic(SJ.b, 0.55, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), core = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), basic(SJ.b2, 0.6));
  A.addFx(dome, big ? 0.9 : 0.6, (u) => { const k = 1 - Math.pow(1 - u, 3); dome.position.set(x, y + 0.4, z); dome.scale.set(0.8 + r * k, (0.8 + r * k) * 0.7, 0.8 + r * k); dome.material.opacity = 0.4 * (1 - u); });
  A.addFx(core, big ? 0.4 : 0.3, (u) => { core.position.set(x, y + 0.8, z); core.scale.setScalar(0.4 + r * 0.26 * Math.sin(Math.min(1, u * 1.7) * Math.PI / 2)); core.material.opacity = 0.6 * (1 - u); });
  groundCrack(x, y, z, r * 0.9, SJ.b); A.boom(x, y + 0.8, z, r * 0.5, SJ.b, 1);
  for (let i = 0; i < (big ? 5 : 3); i++) A.later(i * 0.07, () => A.groundRing(x, y, z, i % 2 ? SJ.w : SJ.b, r * (0.6 + i * 0.25), 0.55));
  const n = big ? 12 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, k = r * 0.6; A.later(0.05 + (i % 3) * 0.04, () => blueFlamePillar(x + Math.sin(a) * k, y, z + Math.cos(a) * k, 0.35 + Math.random() * 0.25, 2 + Math.random() * 2, 0.5)); }
  A.burst(x, y + 1, z, SJ.b, big ? 60 : 30, big ? 14 : 10, 0.7, 0.2, -2); A.burst(x, y + 1, z, SJ.w, big ? 30 : 16, 11, 0.45, 0.14, 0); A.burst(x, y + 0.4, z, '#8a7a6a', big ? 36 : 18, 10, 0.9, 0.2, 9);
}
// Q Collier Strike: biến mất (khói lửa xanh) – hiện ra trước mặt mục tiêu đá phát đầu – đá liên hoàn 4 phát, phát cuối đá văng xa
function sjCollierFx(m, p, K) {
  const y = m.y || 0, at = K.at / 1000, y2 = yAt(m.x2, m.z2), fin = (K.at + K.gap + (K.n - 1) * K.every) / 1000;
  const tgt = () => { const o = g0().players.get(m.tg) || g0().mobs.get(m.tg), P = o && posOf(o); return P ? [P.x, P.y || 0, P.z, o.k === 'boss' ? 1.6 : 0.45] : [m.x2 + Math.sin(m.yaw) * 1.2, y2, m.z2 + Math.cos(m.yaw) * 1.2, 0.45]; };
  A.afterimage(p, m.x, y, m.z, p.yaw || m.yaw, SJ.b); A.burst(m.x, y + 1, m.z, SJ.b, 20, 6, 0.4, 0.14, -2); A.groundRing(m.x, y, m.z, SJ.b, 2, 0.35);
  for (let i = 1; i <= 4; i++) { const k = i / 5; A.burst(m.x + (m.x2 - m.x) * k, y + 0.5, m.z + (m.z2 - m.z) * k, i % 2 ? SJ.b : SJ.w, 3, 2, 0.3, 0.1, 0); }
  if (!isMe(p)) { p.x = p.tx = m.x2; p.z = p.tz = m.z2; } p.yaw = m.yaw;
  A.groundRing(m.x2, y2, m.z2, SJ.w, 2.2, 0.35); A.burst(m.x2, y2 + 0.8, m.z2, SJ.b2, 16, 6, 0.35, 0.12, -2);
  if (near(m.x2, m.z2, 60)) A.sfx.blink();
  legFlame(p, fin + 0.4, 4);
  const kick = (mv, dur, h, size, tilt, i) => { // một cú đá trúng mục tiêu
    if (!p.alive) return;
    const [tx, ty, tz, r] = tgt(), P = posOf(p), yw = Math.hypot(tx - P.x, tz - P.z) < 6 ? Math.atan2(tx - P.x, tz - P.z) : p.yaw, hx = tx - Math.sin(yw) * r, hz = tz - Math.cos(yw) * r;
    p.yaw = yw; if (isMe(p)) g0().L.yaw = yw; p.fighter.playAnim(mv, dur);
    impactStar(hx, ty + h, hz, yw, size); A.crescent(P.x, P.y || 0, P.z, yw, i % 2 ? SJ.w : SJ.b, 2.2, 170, tilt, 0.22, h * 0.9);
    A.burst(hx, ty + h, hz, SJ.b, 10, 7, 0.3, 0.11, -2); A.burst(hx, ty + h, hz, SJ.w, 6, 7, 0.22, 0.08, 0);
    if (near(tx, tz, 60)) { A.sfx.swing(); A.noise(0.06, 0.3, 1300 + i * 150); }
    shakeNear(tx, tz, 12, 0.18);
  };
  A.later(at, () => { kick('highkick', K.gap / 1000 + 0.05, 1.45, 1.3, 0.5, 0); const [tx, ty, tz] = tgt(); blueFlamePillar(tx, ty, tz, 0.6, 2.6, 0.4); });
  const MV = ['kick', 'spinkick', 'jumpkick'];
  for (let i = 0; i < K.n - 1; i++) A.later(at + (K.gap + i * K.every) / 1000, () => kick(MV[i % 3], K.every * 1.5 / 1000, 0.85 + (i % 3) * 0.35, 0.85, (i % 2 ? 1 : -1) * 0.7, i + 1));
  A.later(fin - 0.1, () => { if (p.alive) p.fighter.playAnim('highkick', 0.45); });
  A.later(fin, () => {
    if (!p.alive) return;
    const [tx, ty, tz] = tgt(), P = posOf(p), yw = p.yaw, fx = Math.sin(yw), fz = Math.cos(yw);
    for (const [col, r, t0, hh] of [[SJ.b, 3, 0.1, 0.8], [SJ.w, 2.5, 0.2, 0.95], [SJ.b2, 3.3, -0.05, 1.05]]) A.crescent(P.x, P.y || 0, P.z, yw, col, r, 220, t0, 0.34, hh);
    impactStar(tx, ty + 1.1, tz, yw, 2.1); blueFlamePillar(tx, ty, tz, 0.9, 4.5, 0.6); A.boom(tx, ty + 1, tz, 1.6, SJ.b, 0); A.groundRing(tx, ty, tz, SJ.b, K.rad + 1, 0.45);
    for (let i = 0; i < 3; i++) shockRing(tx + fx * (0.6 + i * 1.3), ty + 1.1, tz + fz * (0.6 + i * 1.3), yw, 1.1 - i * 0.2, i % 2 ? SJ.w : SJ.b, 0.35 + i * 0.06);
    for (let i = 1; i <= 7; i++) A.later(i * 0.035, () => A.burst(tx + fx * i * 0.9, ty + 1, tz + fz * i * 0.9, i % 2 ? SJ.b : SJ.w, 5, 3, 0.4, 0.14, -3)); // vệt lửa theo hướng đá văng
    A.burst(tx, ty + 1, tz, SJ.b, 26, 10, 0.45, 0.15, -3); A.burst(tx, ty + 1, tz, SJ.w, 12, 9, 0.3, 0.1, 0);
    if (near(tx, tz, 60)) { A.sfx.smash(); A.noise(0.2, 0.34, 900); A.tone(260, 0.25, 'sawtooth', 0.06, -160); }
    shakeNear(tx, tz, 20, 0.5);
  });
}
// cơn lốc lửa xanh bám theo người: các dải lửa xoắn ốc loe dần lên trên + màn lốc mờ, trong sec giây
function blueTornado(p, sec, R, H, pal = SJ) { // pal { b, b2, w, deep }: màu khác (Kaido)
  const grp = new THREE.Group(), mats = [];
  for (let i = 0; i < 6; i++) {
    const pts = []; for (let j = 0; j <= 26; j++) { const u = j / 26, a = i * 1.047 + u * 6.6, r = R * (0.28 + 0.62 * Math.pow(u, 0.8)); pts.push(new THREE.Vector3(Math.sin(a) * r, 0.1 + u * H, Math.cos(a) * r)); }
    const mt = basic([pal.b, pal.b2, pal.deep][i % 3], 0.5); mats.push([mt, i % 3 === 1 ? 0.45 : 0.6]); // trộn thường (không cộng sáng) để giữ màu xanh trên nền cát sáng
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, i % 3 === 1 ? 0.05 : 0.11, 5, false), mt); grp.add(tube);
  }
  const vm = basic(pal.b, 0.1), veil = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.88, R * 0.3, H, 30, 1, true), vm); veil.position.y = H / 2; grp.add(veil); mats.push([vm, 0.1]);
  A.addFx(grp, sec, (u) => {
    const T = u * sec, f = Math.min(1, T / 0.25) * (u > 0.85 ? (1 - u) / 0.15 : 1), P = posOf(p);
    grp.visible = p.alive; grp.position.set(P.x, P.y || 0, P.z); grp.rotation.y = T * 13; grp.scale.set(0.5 + 0.5 * f, Math.max(0.05, f), 0.5 + 0.5 * f);
    for (const [q, o] of mats) q.opacity = o * f * (0.85 + Math.sin(T * 30) * 0.15);
    if (p.alive) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, h = Math.random(), r = R * (0.3 + 0.6 * h); A.burst(P.x + Math.sin(a) * r, (P.y || 0) + h * H, P.z + Math.cos(a) * r, [pal.b, pal.b2, pal.w][i], 1, 1.6, 0.4, 0.13, -5); }
  });
}
// E Party Table Kick Course: trồng chuối bằng hai tay, xoay người đá hai chân thành lốc lửa xanh; cú cuối nổ lửa hất tung
function sjTableFx(m, p, K) {
  const d = m.d, T = d + m.n * m.ev;
  legFlame(p, T + 0.2, 4); // tư thế trồng chuối: K.pose (main.js phát chung sau hiệu ứng này)
  A.groundRing(m.x, m.y || 0, m.z, SJ.w, 1.6, 0.35); A.burst(m.x, (m.y || 0) + 0.2, m.z, '#8a7a6a', 14, 5, 0.5, 0.14, 8);
  A.later(d * 0.6, () => { if (p.alive) blueTornado(p, T - d * 0.6 + 0.1, K.rad, 4.2); });
  if (near(m.x, m.z, 60)) A.tone(140, T, 'sawtooth', 0.06, 420);
  for (let i = 0; i < m.n; i++) A.later(d + i * m.ev, () => {
    if (!p.alive) return;
    const P = posOf(p), y = P.y || 0;
    for (const s of [0, Math.PI]) A.crescent(P.x, y, P.z, i * 1.9 + s, i % 3 ? SJ.b : SJ.b2, K.rad * (0.55 + (i % 3) * 0.1), 120, (i % 2 ? 1 : -1) * 0.12, 0.2, 1.3 + (i % 3) * 0.2);
    A.groundRing(P.x, y, P.z, i % 2 ? SJ.b2 : SJ.b, K.rad, 0.3);
    if (near(P.x, P.z, 60)) { A.sfx.swing(); A.noise(0.08, 0.22, 1000 + i * 110); }
    shakeNear(P.x, P.z, 14, 0.16);
  });
  A.later(T, () => {
    if (!p.alive) return;
    const P = posOf(p), y = P.y || 0;
    blueBlast(P.x, y, P.z, K.rad, true); blueFlamePillar(P.x, y, P.z, 1.4, 8, 0.7); impactStar(P.x, y + 1.6, P.z, p.yaw || 0, 1.6);
    if (near(P.x, P.z, 70)) { A.sfx.smash(); A.sfx.fire(); A.noise(0.35, 0.36, 600); }
    shakeNear(P.x, P.z, 26, 0.6);
  });
}
// C Sky Walk: mỗi lượt đạp không khí bật vút lên (mình tự bật ở heroTryC), lửa xanh bao phủ cơ thể tới hết giờ
function sjSkyFx(m, p, K) {
  const d = m.d, y = m.y || 0, now0 = tNow(), fresh = !(p.sjSky > now0); p.sjSky = now0 + d * 1000;
  if (fresh) A.addFx(new THREE.Group(), d * K.charges + 1, () => { // lửa bám người, tự kéo dài khi dùng thêm lượt
    if (!(p.sjSky > tNow()) || !p.alive || !p.fighter.group.visible) return;
    const P = posOf(p), v = new THREE.Vector3();
    for (const lg of [p.fighter.LL, p.fighter.LR]) if (lg && lg.knee) { lg.knee.getWorldPosition(v); A.burst(v.x, v.y - 0.2, v.z, Math.random() < 0.5 ? SJ.b : SJ.w, 1, 1.3, 0.35, 0.11, -5); }
    for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28; A.burst(P.x + Math.sin(a) * 0.42, (P.y || 0) + 0.2 + Math.random() * 1.7, P.z + Math.cos(a) * 0.42, [SJ.b, SJ.b2, SJ.deep][(Math.random() * 3) | 0], 1, 1.2, 0.4, 0.15, -5); }
  });
  p.fighter.playAnim('flip', 0.45);
  A.groundRing(m.x, y, m.z, SJ.b, 2.6, 0.45); A.groundRing(m.x, y, m.z, SJ.w, 1.6, 0.3); A.burst(m.x, y + 0.2, m.z, SJ.b, 22, 7, 0.45, 0.14, 2); A.burst(m.x, y + 0.1, m.z, SJ.w, 10, 5, 0.3, 0.1, 4);
  if (isMe(p) && m.n !== undefined) { const L = g0().L; L.cCh = m.n; if (m.n <= 0 && !(L.cCd > 0)) L.cCd = K.cd; A.updateHud(); }
  if (near(m.x, m.z)) { A.sfx.jump ? A.sfx.jump() : A.sfx.dash(); A.noise(0.12, 0.15, 1800); }
}
// Z Hell Memories
function sjStartFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z;
  p.fighter.playAnim('scream', m.d + 0.2);
  legFlame(p, m.tot + 0.6, 5); bodyAura(p, m.tot + 0.4, [SJ.b, SJ.w, SJ.b2], 0.9);
  for (let i = 0; i < 6; i++) A.later(i * m.d / 6, () => { const P = posOf(p); blueFlamePillar(P.x, P.y || 0, P.z, 0.7 + i * 0.12, 2.2 + i * 0.3, 0.4); });
  A.groundRing(x, y, z, SJ.b, 4, 0.5); groundCrack(x, y, z, 2.2, SJ.b);
  if (near(x, z, 70)) { A.spName(x, y + 3.2, z, K); A.sayLine(x, y + 3.7, z, K.say, SJ.w); A.tone(90, m.d, 'sawtooth', 0.09, 260); }
  shakeNear(x, z, 16, 0.35);
}
function sjHitFx(m, p, K) {
  if (isMe(p)) g0().L.yaw = m.yaw;
  p.yaw = m.yaw;
  A.afterimage(p, m.x, m.y || 0, m.z, m.yaw, m.i % 2 ? SJ.b : SJ.w);
  p.fighter.playAnim(['highkick', 'spinkick', 'kick', 'risekick', 'jumpkick'][m.i % 5], 0.14);
  const ty = (m.ty || 0) + 0.7 + (m.i % 3) * 0.4, hx = (m.tx + m.x2) / 2, hz = (m.tz + m.z2) / 2;
  impactStar(hx, ty, hz, m.yaw, 0.85); A.crescent(m.x2, m.ty || 0, m.z2, m.yaw, m.i % 2 ? SJ.b : SJ.w, 2.1, 160, (m.i % 2 ? 1 : -1) * 0.9, 0.2, 0.6 + (m.i % 3) * 0.35);
  A.burst(hx, ty, hz, SJ.b, 10, 7, 0.3, 0.11, -2); A.burst(hx, ty, hz, SJ.w, 6, 7, 0.22, 0.08, 0);
  if (near(m.tx, m.tz, 60)) { A.sfx.swing(); A.noise(0.05, 0.28, 1700); }
  shakeNear(m.tx, m.tz, 12, 0.2);
}
function sjWindFx(m, p, K) {
  if (isMe(p)) { const L = g0().L; L.yaw = m.yaw; L.vy = 9.5; L.grounded = false; }
  p.yaw = m.yaw; p.fighter.playAnim('flip', m.d + 0.15);
  const foot = () => { const v = new THREE.Vector3(), f = p.fighter; if (f.LR && f.LR.knee) f.LR.knee.getWorldPosition(v); else { const P = posOf(p); v.set(P.x, (P.y || 0) + 0.5, P.z); } return [v.x, v.y - 0.2, v.z]; };
  gatherTo(foot, m.d, SJ.w, 22);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), basic(SJ.b, 0.7, ADD));
  A.addFx(orb, m.d + 0.1, (u) => { const q = foot(); orb.position.set(q[0], q[1], q[2]); orb.scale.setScalar(0.5 + u * 2.2); });
  if (near(m.tx, m.tz, 60)) A.tone(70, m.d, 'sawtooth', 0.12, 300);
}
function sjFinFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, R = m.r, FR = m.fr, FD = m.fd;
  p.fighter.playAnim('stomp', 0.45);
  impactStar(x, y + 1.4, z, m.yaw, 2.6); blueBlast(x, y, z, R, true); blueFlamePillar(x, y, z, 1.1, 10, 0.7);
  // biển lửa xanh thiêu đốt FD giây
  const disk = new THREE.Mesh(new THREE.CircleGeometry(1, 48), basic(SJ.deep, 0.3, { side: THREE.DoubleSide })); disk.rotation.x = -Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64), basic(SJ.w, 0.6, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); rim.rotation.x = -Math.PI / 2;
  for (const [o, op] of [[disk, 0.3], [rim, 0.6]]) A.addFx(o, FD, (u) => { o.position.set(x, y + 0.06, z); o.scale.setScalar(FR * Math.min(1, u * 8)); o.material.opacity = op * (0.75 + Math.sin(u * FD * 12) * 0.25) * (u > 0.85 ? (1 - u) / 0.15 : 1); });
  A.addFx(new THREE.Group(), FD, () => { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * FR; A.burst(x + Math.sin(a) * r, y + 0.1, z + Math.cos(a) * r, [SJ.b, SJ.b2, SJ.w][(Math.random() * 3) | 0], 1, 1.6, 0.6, 0.14, -5); } });
  for (let i = 0; i < FD / 0.3; i++) A.later(i * 0.3, () => { const a = Math.random() * 6.28, r = Math.random() * FR * 0.85; blueFlamePillar(x + Math.sin(a) * r, y, z + Math.cos(a) * r, 0.3 + Math.random() * 0.3, 1.5 + Math.random() * 1.8, 0.45); });
  if (near(x, z, 90)) { A.sfx.smash(); A.sfx.boom ? A.sfx.boom(1) : A.sfx.roar(); A.noise(0.5, 0.45, 500); A.tone(80, FD, 'sawtooth', 0.05, -20); }
  shakeNear(x, z, R + 25, 0.8);
}
/* ------------------------------------------------------------ Luffy */
const LF = { haki: '#1c0c16', red: '#ff2a3a', white: '#ffffff', cloud: '#f4f4f0' };
// màu nắm đấm theo Gear (Thường · G2 ửng hồng · G3 haki tím · G4 haki đen · G5 trắng) và cỡ thêm
const lfGear = (p) => { const g = p.form || 0, skin = p.fighter && p.fighter.profile ? p.fighter.profile.skin : '#f8cfa8'; return { col: ['', '#f08a7c', '#4a1a30', '#241216', '#ffffff'][g] || skin, size: [1, 1, 1.35, 1.15, 1.4][g] || 1, glow: ['#ffb08a', '#ff8aa8', '#ffb060', '#ff3a2a', '#ffffff'][g] || '#ffb08a' }; };
const ZV = new THREE.Vector3(0, 0, 1), YV = new THREE.Vector3(0, 1, 0);
// cánh tay cao su: ống nối vai → nắm đấm (nắm tay hướng theo chiều duỗi), đặt lại mỗi khung bằng place()
function rubberArm(col, haki) {
  const grp = new THREE.Group(), m = toon(col), arm = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), m), fist = new THREE.Group();
  grp.add(arm, fist);
  const P = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); fist.add(o); return o; };
  P(new THREE.SphereGeometry(0.34, 16, 12), 0, 0, 0, 1, 0.9, 1.05);                                   // lòng nắm tay
  for (let i = 0; i < 4; i++) P(new THREE.SphereGeometry(0.11, 10, 8), (i - 1.5) * 0.15, 0.1 - Math.abs(i - 1.5) * 0.02, 0.3); // khớp ngón
  P(new THREE.SphereGeometry(0.12, 10, 8), 0.3, -0.12, 0.12, 0.9, 0.8, 1.4);                          // ngón cái
  let shell = null;
  if (haki) { shell = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), basic(haki, 0.32, { blending: THREE.AdditiveBlending })); fist.add(shell); }
  const dir = new THREE.Vector3();
  const place = (ax, ay, az, fx, fy, fz, s, thick = 1) => {
    dir.set(fx - ax, fy - ay, fz - az); const L = dir.length() || 0.001; dir.multiplyScalar(1 / L);
    arm.position.set(ax + (fx - ax) / 2, ay + (fy - ay) / 2, az + (fz - az) / 2); arm.quaternion.setFromUnitVectors(YV, dir); arm.scale.set(0.1 * thick, L, 0.1 * thick);
    fist.position.set(fx, fy, fz); fist.quaternion.setFromUnitVectors(ZV, dir); fist.scale.setScalar(s);
    if (shell) shell.scale.setScalar(1 + Math.sin(performance.now() / 40) * 0.06);
  };
  return { grp, place, fist, shell };
}
const lfShoulder = (p, v) => { const f = p.fighter; if (f && f.R && f.R.sh) f.R.sh.getWorldPosition(v); else { const P = posOf(p); v.set(P.x, (P.y || 0) + 1.4, P.z); } return v; };
// Q Dawn Rocket: tay duỗi tít ra sau lưng rồi phóng nắm đấm khổng lồ về trước
function dawnRocketFx(m, p, K) {
  const yw = m.yaw, d = m.d, T1 = m.ms, len = m.len, sx = Math.sin(yw), sz = Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw), y = m.y || 0, G = lfGear(p), big = 3.1 * G.size;
  const A2 = rubberArm(G.col), v = new THREE.Vector3(), back = 6.5, back0 = [0, 0, 0], life = d + T1 + 0.28;
  A.addFx(A2.grp, life, (u) => {
    const t = u * life, sh = lfShoulder(p, v), ax = sh.x, ay = sh.y, az = sh.z;
    if (t < d) { // kéo tay ra sau, cánh tay rung như dây thun
      const k = 1 - Math.pow(1 - t / d, 2), w = Math.sin(t * 40) * 0.25 * k, fx = ax - sx * back * k + rx * (0.4 + w), fz = az - sz * back * k + rz * (0.4 + w), fy = ay + 0.5 * k;
      back0[0] = fx; back0[1] = fy; back0[2] = fz; A2.place(ax, ay, az, fx, fy, fz, 1 + 0.3 * k);
    } else if (t < d + T1) { // phóng vụt: nắm đấm phình to khổng lồ
      const k = (t - d) / T1, e = 1 - (1 - k) * (1 - k), tx = m.x + sx * len, tz = m.z + sz * len, ty = y + 1.3;
      A2.place(ax, ay, az, back0[0] + (tx - back0[0]) * e, back0[1] + (ty - back0[1]) * e, back0[2] + (tz - back0[2]) * e, 1.3 + (big - 1.3) * Math.min(1, k * 2.2), 1 + k * 0.6);
    } else { // co về vai
      const k = (t - d - T1) / 0.28, tx = m.x + sx * len, tz = m.z + sz * len;
      A2.place(ax, ay, az, tx + (ax - tx) * k, y + 1.3 + (ay - y - 1.3) * k, tz + (az - tz) * k, big * (1 - k * 0.75), 1.6 - k * 0.6);
    }
  });
  if (near(m.x, m.z, 60)) A.tone(320, d, 'sine', 0.06, -220); // dây thun căng
  A.later(d, () => {
    p.fighter.playAnim('superpunch', 0.5);
    for (let i = 1; i <= 6; i++) A.later((i / 6) * T1, () => { const a = (len * i) / 6; A.burst(m.x + sx * a, y + 1.3, m.z + sz * a, i % 2 ? G.glow : '#ffffff', 6, 5, 0.35, 0.13, 0); if (i % 2 === 0) shockRing(m.x + sx * a, y + 1.3, m.z + sz * a, yw, 0.8 * G.size + i * 0.12, '#ffffff', 0.3); });
    if (near(m.x, m.z, 60)) { A.sfx.dash(); A.noise(0.15, 0.3, 1400); }
  });
  A.later(d + T1, () => {
    const tx = m.x + sx * len, tz = m.z + sz * len;
    impactStar(tx, y + 1.3, tz, yw, 2.2 * G.size); shockRing(tx, y + 1.3, tz, yw, 2 * G.size, G.glow, 0.45); A.groundRing(tx, y, tz, '#ffffff', 4, 0.45);
    A.burst(tx, y + 1.3, tz, G.glow, 24, 9, 0.45, 0.16, 2); A.burst(tx, y + 0.3, tz, '#d8c8a8', 16, 7, 0.6, 0.18, 6);
    if (near(tx, tz, 60)) { A.sfx.smash(); A.noise(0.18, 0.3, 700); }
    shakeNear(tx, tz, 22, 0.4);
  });
}
// E Bajrang Gun: tay vươn lên trời, nắm đấm Haki phồng khổng lồ trên chỗ rơi, giáng xuống, sóng chấn động lan rộng
function bajrangFx(m, p, K) {
  const d = m.d, fall = m.fall, tx = m.tx, tz = m.tz, y = m.y || 0, R1 = m.rad, R2 = m.rad2, H = 7.8, big = 10, life = d + fall + 0.55, v = new THREE.Vector3();
  const A2 = rubberArm(LF.haki, LF.red);
  A.addFx(A2.grp, life, (u) => {
    const t = u * life, sh = lfShoulder(p, v);
    let fx, fy, fz, s;
    if (t < d) { const k = 1 - Math.pow(1 - t / d, 2); fx = sh.x + (tx - sh.x) * k; fz = sh.z + (tz - sh.z) * k; fy = sh.y + (y + H - sh.y) * Math.sin(k * Math.PI / 2); s = 1 + (big - 1) * Math.pow(t / d, 1.5); }
    else if (t < d + fall) { const k = (t - d) / fall; fx = tx; fz = tz; fy = y + H + (y + 0.34 * big * 0.9 - y - H) * k * k; s = big; }
    else { const k = (t - d - fall) / 0.55; fx = tx; fz = tz; fy = y + 0.34 * big * 0.9; s = big * (1 - k * 0.9); }
    // nắm đấm nhìn xuống đất khi đang ở trên cao
    A2.place(sh.x, sh.y, sh.z, fx, fy, fz, s, 1 + (s / big) * 2.2);
    if (t < d + fall) A2.fist.quaternion.setFromUnitVectors(ZV, new THREE.Vector3(0, -1, 0));
  });
  const n = Math.round((d + fall) / 0.07);
  for (let i = 0; i < n; i++) A.later(i * 0.07, () => { // sét đỏ đen quanh nắm đấm
    const P = A2.fist.position, s = A2.fist.scale.x * 0.4, a = Math.random() * 6.28, a2 = a + 1.5 + Math.random() * 2;
    A.zigzag3(P.x + Math.sin(a) * s, P.y + (Math.random() - 0.5) * s, P.z + Math.cos(a) * s, P.x + Math.sin(a2) * s * 1.3, P.y + (Math.random() - 0.5) * s * 1.6, P.z + Math.cos(a2) * s * 1.3, i % 3 ? LF.red : '#ff8a9a', 0.4 + (i / n) * 0.8);
    if (i % 2 === 0) A.burst(P.x, P.y, P.z, i % 4 ? '#3a1a2a' : LF.red, 3, 3, 0.4, 0.2 + s * 0.05, -2);
  });
  const warn = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), basic(LF.red, 0.2, { side: THREE.DoubleSide })); warn.rotation.x = -Math.PI / 2;
  A.addFx(warn, d + fall, (u) => { warn.position.set(tx, y + 0.07, tz); warn.scale.setScalar(R1); warn.material.opacity = 0.15 + u * 0.6; });
  const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 40), basic('#000000', 0.2)); shade.rotation.x = -Math.PI / 2;
  A.addFx(shade, d + fall, (u) => { shade.position.set(tx, y + 0.06, tz); shade.scale.setScalar(0.5 + R1 * 0.6 * u); shade.material.opacity = 0.1 + u * 0.3; }); // bóng nắm đấm lớn dần
  if (near(tx, tz, 70)) { A.tone(80, d, 'sawtooth', 0.08, 200); A.noise(d, 0.05, 250); }
  A.later(d, () => p.fighter.playAnim('smash', fall + 0.4));
  A.later(d + fall, () => {
    groundCrack(tx, y, tz, R1 * 0.9, LF.red); A.boom(tx, y + 1, tz, R1 * 0.6, '#ff5a3a', 1);
    for (let i = 0; i < 5; i++) A.later(i * 0.06, () => A.groundRing(tx, y, tz, i % 2 ? LF.red : '#ffffff', R1 * (0.5 + i * 0.2), 0.55));
    A.later(m.wave || 0.15, () => { A.groundRing(tx, y, tz, '#d8c8a8', R2, 0.7); A.groundRing(tx, y, tz, LF.red, R2 * 0.9, 0.6); });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), basic('#e8d8c0', 0.55, { side: THREE.DoubleSide }));
    A.addFx(wall, 0.7, (u) => { const s = 1 + (R2 - 1) * (1 - (1 - u) * (1 - u)), h = 3 * (1 - u * 0.7); wall.position.set(tx, y + h / 2, tz); wall.scale.set(s, h, s); wall.material.opacity = 0.5 * (1 - u); });
    A.burst(tx, y + 0.5, tz, '#8a7a6a', 50, 13, 1, 0.26, 10); A.burst(tx, y + 1.5, tz, LF.red, 26, 10, 0.5, 0.16, 0);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28, rr = R1 * 0.5, rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + Math.random() * 0.3), toon('#8a7a66')); A.addFx(rock, 0.85, (u) => { rock.position.set(tx + Math.sin(a) * rr * (0.4 + u * 1.4), y + Math.sin(u * Math.PI) * (2 + (i % 3)), tz + Math.cos(a) * rr * (0.4 + u * 1.4)); rock.rotation.set(u * 9, a, u * 7); }); }
    for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, r = Math.random() * R1 * 0.6; A.zigzag3(tx + Math.sin(a) * r, y + 4, tz + Math.cos(a) * r, tx + Math.sin(a) * r * 1.5, y, tz + Math.cos(a) * r * 1.5, LF.red, 0.8); }
    if (near(tx, tz, 80)) { A.sfx.smash(); A.sfx.boom ? A.sfx.boom(0.9) : A.sfx.roar(); A.noise(0.5, 0.45, 500); }
    shakeNear(tx, tz, R2 + 20, 0.8);
  });
}
// Z White Star Gun: hoá Gear 5, xoay người trong lốc trắng, cú đấm trắng phủ Haki bay đi rồi nổ chấn động
function whiteStarFx(m, p, K) {
  const yw = m.yaw, d = m.d, T1 = m.ms, len = m.len, sx = Math.sin(yw), sz = Math.cos(yw), y = m.y || 0, R = m.r, big = 4.6, v = new THREE.Vector3(), f = p.fighter;
  if (isMe(p)) { const L = g0().L; L.chargeT = d + 0.1; L.yaw = p.yaw = yw; A.sendState(true); }
  heroLook(p, 'gear5', d + T1 + 1.2); f.playAnim('spin3', d);
  // lốc gió trắng và mây cuộn quanh người
  for (let k = 0; k < 3; k++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.4 + k * 0.35, 0.06, 6, 40, Math.PI * 1.3), basic('#ffffff', 0.7, ADD));
    A.addFx(rib, d, (u) => { const P = posOf(p); rib.position.set(P.x, (P.y || 0) + 0.3 + u * 1.8 + k * 0.5, P.z); rib.rotation.set(Math.PI / 2, 0, u * 30 + k * 2); rib.scale.setScalar(1 - u * 0.4); rib.material.opacity = 0.7 * Math.sin(u * Math.PI); });
  }
  const clouds = []; for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.35 + (i % 3) * 0.12, 12, 9), toon(LF.cloud)); clouds.push(c); A.addFx(c, d + 0.2, (u) => { const P = posOf(p), a = (i / 8) * 6.28 + u * 18, r = 1.5 - u * 0.5; c.position.set(P.x + Math.sin(a) * r, (P.y || 0) + 0.6 + (i % 4) * 0.45, P.z + Math.cos(a) * r); c.scale.setScalar(Math.sin(Math.min(1, u * 1.2) * Math.PI) + 0.01); }); }
  for (let i = 0; i < d / 0.08; i++) A.later(i * 0.08, () => { const P = posOf(p), a = Math.random() * 6.28, py = P.y || 0; A.zigzag3(P.x + Math.sin(a) * 1.2, py + 2.6, P.z + Math.cos(a) * 1.2, P.x + Math.sin(a + 1) * 0.6, py, P.z + Math.cos(a + 1) * 0.6, i % 2 ? LF.red : '#2a0a1a', 0.5); if (i % 3 === 0) A.groundRing(P.x, py, P.z, '#ffffff', 2 + i * 0.1, 0.45); });
  if (near(m.x, m.z, 70)) { A.sayLine(m.x, y + 3.4, m.z, K.say, '#ffffff'); A.tone(120, d, 'sawtooth', 0.09, 500); }
  // cú đấm: nắm tay trắng khổng lồ bọc Haki đen, sét đỏ
  const A2 = rubberArm(LF.white, '#5a1a6a'), life = d + T1 + 0.35;
  A2.grp.visible = false;
  A.addFx(A2.grp, life, (u) => {
    const t = u * life; if (t < d) return; A2.grp.visible = true;
    const sh = lfShoulder(p, v), tx = m.x + sx * len, tz = m.z + sz * len, ty = y + 1.4;
    if (t < d + T1) { const k = (t - d) / T1, e = 1 - (1 - k) * (1 - k); A2.place(sh.x, sh.y, sh.z, sh.x + (tx - sh.x) * e, sh.y + (ty - sh.y) * e, sh.z + (tz - sh.z) * e, 1 + (big - 1) * Math.min(1, k * 2.5), 1.4); if (Math.random() < 0.8) { const P = A2.fist.position; A.zigzag3(P.x, P.y + big * 0.3, P.z, P.x - sx * 2, P.y - big * 0.2, P.z - sz * 2, Math.random() < 0.5 ? LF.red : '#2a0a1a', 0.7); } }
    else { const k = (t - d - T1) / 0.35; A2.place(sh.x, sh.y, sh.z, tx + (sh.x - tx) * k, ty + (sh.y - ty) * k, tz + (sh.z - tz) * k, big * (1 - k * 0.8), 1.4); }
  });
  A.later(d, () => {
    f.playAnim('superpunch', T1 + 0.4);
    for (let i = 1; i <= 5; i++) A.later((i / 5) * T1, () => { const a = (len * i) / 5; shockRing(m.x + sx * a, y + 1.4, m.z + sz * a, yw, 1.2 + i * 0.25, i % 2 ? '#ffffff' : LF.red, 0.35); A.burst(m.x + sx * a, y + 1.4, m.z + sz * a, '#ffffff', 8, 6, 0.4, 0.15, 0); });
    if (near(m.x, m.z, 70)) { A.sfx.dash(); A.noise(0.25, 0.35, 1100); }
  });
  A.later(d + T1, () => { // vụ nổ chấn động khổng lồ
    const tx = m.x + sx * len, tz = m.z + sz * len;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 18), basic('#ffffff', 0.7, { side: THREE.DoubleSide })), core = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), basic('#fff8f0', 0.95));
    A.addFx(dome, 0.9, (u) => { const k = 1 - Math.pow(1 - u, 3); dome.position.set(tx, y + 0.5, tz); dome.scale.setScalar(0.8 + R * k); dome.material.opacity = 0.65 * (1 - u); });
    A.addFx(core, 0.45, (u) => { core.position.set(tx, y + 1, tz); core.scale.setScalar(0.5 + R * 0.4 * Math.sin(Math.min(1, u * 1.7) * Math.PI / 2)); core.material.opacity = 0.95 * (1 - u); });
    for (let i = 0; i < 4; i++) A.later(i * 0.07, () => { A.groundRing(tx, y, tz, i % 2 ? LF.red : '#ffffff', R * (0.6 + i * 0.3), 0.6); shockRing(tx, y + 1.2, tz, yw, R * 0.3 + i * 0.6, i % 2 ? '#2a0a1a' : '#ffffff', 0.5); });
    for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, r = Math.random() * R * 0.7; A.zigzag3(tx, y + 1.5, tz, tx + Math.sin(a) * r, y + Math.random() * 3, tz + Math.cos(a) * r, i % 2 ? LF.red : '#2a0a1a', 0.9); }
    groundCrack(tx, y, tz, R, LF.red); A.boom(tx, y + 1, tz, R * 0.6, '#ffffff', 1);
    A.burst(tx, y + 0.5, tz, '#8a7a6a', 56, 14, 1, 0.26, 10); A.burst(tx, y + 1.5, tz, '#ffffff', 40, 13, 0.6, 0.2, 0); A.burst(tx, y + 1.5, tz, LF.red, 20, 10, 0.5, 0.16, 0);
    if (near(tx, tz, 90)) { A.sfx.smash(); A.sfx.boom ? A.sfx.boom(1) : A.sfx.roar(); A.noise(0.6, 0.5, 450); A.tone(60, 0.7, 'sawtooth', 0.12, -30); }
    shakeNear(tx, tz, R + 30, 0.9);
  });
}
/* ------------------------------------------------------------ Zoro */
const ZR = { g: '#3affa0', g2: '#eafff2', dk: '#0f7a3a', pu: '#a02aff', pu2: '#e0b8ff', hk: '#1a0a24', red: '#ff2a3a' };
const heroLook = (p, id, sec) => { const tok = p.hLook = { id }; A.later(sec, () => { if (p.hLook === tok) p.hLook = null; }); }; // main.js: tạm đổi ngoại hình (setLook) trong sec giây (tính theo giờ trong game)
const zLook = (p, sec) => heroLook(p, 'santoryu', sec); // Zoro: rút đủ ba kiếm (thế Tam Đao Lưu)
// đầu hổ phẳng (mặt trước nhìn theo +z, rộng ~2, cao ~2, tâm ở gốc): viền xanh, vằn xanh đậm, mắt vàng, miệng há lộ nanh
let tigerGeo = null;
function tigerGeos() {
  if (tigerGeo) return tigerGeo;
  const shp = (pts, mirror) => { const s = new THREE.Shape(); const all = mirror ? [...pts, ...pts.slice().reverse().filter((q) => q[0] !== 0).map(([x, y]) => [-x, y])] : pts; s.moveTo(all[0][0], all[0][1]); for (const [x, y] of all.slice(1)) s.lineTo(x, y); s.closePath(); return s; };
  const both = (pts) => [shp(pts), shp(pts.map(([x, y]) => [-x, y]))];
  const face = shp([[0, -0.95], [0.32, -0.85], [0.55, -0.62], [0.78, -0.5], [1.0, -0.22], [0.9, -0.12], [1.06, 0.08], [0.88, 0.18], [0.9, 0.45], [0.78, 0.62], [0.84, 1.0], [0.5, 0.82], [0.25, 0.86], [0, 0.84]], true);
  const stripes = [shp([[-0.08, 0.8], [0.08, 0.8], [0, 0.5]]), ...both([[0.18, 0.8], [0.32, 0.78], [0.24, 0.55]]), ...both([[1.02, 0.02], [0.98, 0.12], [0.6, 0.04]]), ...both([[0.94, -0.28], [0.9, -0.16], [0.56, -0.2]]), ...both([[0.86, 0.36], [0.84, 0.46], [0.6, 0.4]])];
  const eyes = [...both([[0.14, 0.3], [0.34, 0.43], [0.56, 0.36], [0.38, 0.24]])];
  const dark = [shp([[-0.13, 0.04], [0.13, 0.04], [0, -0.12]]), shp([[-0.36, -0.28], [0.36, -0.28], [0.22, -0.7], [-0.22, -0.7]]), ...both([[0.3, 0.32], [0.36, 0.38], [0.4, 0.3]])];
  const fangs = [...both([[0.3, -0.28], [0.17, -0.28], [0.24, -0.54]]), ...both([[0.2, -0.7], [0.08, -0.7], [0.14, -0.48]])];
  tigerGeo = { face: new THREE.ShapeGeometry(face), stripes: new THREE.ShapeGeometry(stripes), eyes: new THREE.ShapeGeometry(eyes), dark: new THREE.ShapeGeometry(dark), fangs: new THREE.ShapeGeometry(fangs) };
  return tigerGeo;
}
function tigerHead() {
  const T = tigerGeos(), grp = new THREE.Group(), D = { side: THREE.DoubleSide };
  const mats = { glow: basic(ZR.g, 0.4, { ...D, blending: THREE.AdditiveBlending }), face: basic('#2ee08a', 0.62, D), stripes: basic('#06301a', 0.92, D), dark: basic('#04140c', 0.9, D), eyes: basic('#fff6a0', 1, D), fangs: basic('#ffffff', 0.95, D) };
  const add = (geo, m, z, s = 1) => { const o = new THREE.Mesh(geo, m); o.position.z = z; o.scale.setScalar(s); grp.add(o); return o; };
  add(T.face, mats.glow, -0.02, 1.16); add(T.face, mats.face, 0); add(T.stripes, mats.stripes, 0.012); add(T.dark, mats.dark, 0.014); add(T.fangs, mats.fangs, 0.018); add(T.eyes, mats.eyes, 0.02);
  return { grp, mats };
}
// Q Hổ Săn Mồi: lướt tới (mình tự lướt), 2 nhát chém trước mặt, nhát 3 phóng sóng kiếm khí đầu hổ bay m.wl m
function tigerHuntFx(m, p, K) {
  const yw = m.yaw, d = m.d, gap = m.gap, len = m.len, sx = Math.sin(yw), sz = Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw), y = m.y || 0, total = d + 2 * gap;
  const ex = m.x + sx * len, ez = m.z + sz * len, cx = ex + sx * K.reach, cz = ez + sz * K.reach;
  if (isMe(p)) { const L = g0().L; if (len > 0.1) { L.dashT = d; L.dvx = (sx * len) / d; L.dvz = (sz * len) / d; } L.chargeT = total + 0.08; L.yaw = p.yaw = yw; A.sendState(true); }
  zLook(p, total + 0.6); p.fighter.playAnim('dashslash', d + 0.15);
  for (let i = 0; i < 3; i++) A.later((i * d) / 3, () => { const P = posOf(p); A.afterimage(p, P.x, P.y || 0, P.z, yw, ZR.g); });
  for (let i = 0; i <= len; i += 1.2) A.burst(m.x + sx * i, y + 1, m.z + sz * i, i % 2.4 < 1.2 ? ZR.g : '#ffffff', 2, 3, 0.4, 0.1, 0);
  if (near(m.x, m.z, 60)) A.sfx.dash();
  [0, 1].forEach((i) => A.later(d + i * gap, () => { // hai nhát chém trước mặt
    p.fighter.playAnim(i ? 'slashL' : 'slash', 0.22);
    const t0 = i ? -0.65 : 0.65;
    A.crescent(ex, y, ez, yw, ZR.dk, 3.2, 170, t0, 0.3, 1.0); A.crescent(ex, y, ez, yw, '#ffffff', 2.9, 150, t0, 0.24, 1.05); A.crescent(ex, y, ez, yw, ZR.g, 3.5, 175, t0 * 1.1, 0.34, 1.1);
    impactStar(cx, y + 1.1, cz, yw, 1.1); A.burst(cx, y + 1.1, cz, ZR.g, 14, 7, 0.35, 0.12, 2);
    if (near(cx, cz, 60)) { A.sfx.swing(); A.noise(0.08, 0.25, 2400); }
  }));
  A.later(total, () => { // nhát 3: chém hất lên, đầu hổ lao đi
    p.fighter.playAnim('sweep', 0.4);
    for (const t0 of [0.9, 0, -0.9]) A.crescent(ex, y, ez, yw, t0 ? ZR.g : '#ffffff', 3.8, 190, t0, 0.32, 1.1);
    const T = tigerHead(), wl = Math.max(1, m.wl), T1 = m.wms || 0.42, life = T1 + 0.22, S0 = K.waveW * 1.05;
    T.grp.rotation.y = yw;
    A.addFx(T.grp, life, (u) => {
      const t = u * life, k = Math.min(1, t / T1), dist = wl * k, fade = t > T1 ? 1 - (t - T1) / 0.22 : 1, grow = Math.min(1, t / 0.08);
      T.grp.position.set(ex + sx * (dist + 1), y + 1.25, ez + sz * (dist + 1)); T.grp.scale.setScalar(S0 * (0.5 + 0.5 * grow) * (1 + (1 - fade) * 0.3));
      for (const mm of Object.values(T.mats)) { if (mm.userData.o0 === undefined) mm.userData.o0 = mm.opacity; mm.opacity = mm.userData.o0 * fade; }
      if (t < T1 && Math.random() < 0.9) { const j = (Math.random() - 0.5) * S0 * 1.6; A.burst(T.grp.position.x + rx * j, y + 0.4 + Math.random() * 1.6, T.grp.position.z + rz * j, Math.random() < 0.6 ? ZR.g : '#ffffff', 2, 2, 0.35, 0.1, 0); }
    });
    // ba vệt vuốt kiếm khí kéo theo sau đầu hổ
    for (const off of [-0.8, 0, 0.8]) {
      const mt = basic(off ? ZR.g : '#ffffff', 0.85, ADD2), bar = new THREE.Mesh(new THREE.BoxGeometry(off ? 0.22 : 0.14, 0.08, 1).translate(0, 0, 0.5), mt), hold = new THREE.Group();
      hold.rotation.y = yw; bar.position.set(off * S0 * 0.5, 0, 0); hold.add(bar);
      A.addFx(hold, life, (u) => { const t = u * life, k = Math.min(1, t / T1), dist = wl * k, tail = Math.max(0, dist - 5); hold.position.set(ex + sx * tail, y + 1.25 + off * 0.2, ez + sz * tail); bar.scale.z = Math.max(0.01, dist - tail); mt.opacity = 0.85 * (t > T1 ? 1 - (t - T1) / 0.22 : 1); });
    }
    if (near(ex, ez, 60)) { A.sfx.swing(); A.tone(180, 0.35, 'sawtooth', 0.07, -120); A.noise(0.2, 0.3, 1200); }
    shakeNear(ex, ez, 20, 0.35);
  });
}
// E Nhất Kiếm Vô Song: Haki đen tím + sét đỏ cuộn quanh người khi tụ, rồi lưỡi kiếm khí khổng lồ nằm ngang bay đi
function enmaChargeFx(m, p, K) {
  const d = m.d, yw = m.yaw, sx = Math.sin(yw), sz = Math.cos(yw), y = m.y || 0, f = p.fighter, v = new THREE.Vector3();
  bodyAura(p, d + 0.2, [ZR.hk, ZR.pu, ZR.red, '#5a1a8a'], 1);
  const hand = () => { if (f.R && f.R.hand) f.R.hand.getWorldPosition(v); else { const P = posOf(p); v.set(P.x, (P.y || 0) + 1, P.z); } return [v.x, v.y, v.z]; };
  gatherTo(hand, d, ZR.pu2, 22);
  const n = Math.round(d / 0.07);
  for (let i = 0; i < n; i++) A.later(i * 0.07, () => { // sét đen đỏ cuộn quanh người, mạnh dần
    const P = posOf(p), a = Math.random() * 6.28, a2 = a + 1 + Math.random() * 2, r = 0.7 + Math.random() * 0.5, py = P.y || 0;
    A.zigzag3(P.x + Math.sin(a) * r, py + 0.2 + Math.random() * 2, P.z + Math.cos(a) * r, P.x + Math.sin(a2) * r, py + 0.2 + Math.random() * 2, P.z + Math.cos(a2) * r, i % 3 ? ZR.red : ZR.pu, 0.35 + (i / n) * 0.4);
    if (i % 4 === 0) A.groundRing(P.x, py, P.z, i % 8 ? ZR.pu : ZR.red, 1.4 + (i / n) * 2.4, 0.4);
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 48), basic(ZR.hk, 0.55, { side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2;
  A.addFx(ring, d, (u) => { const P = posOf(p); ring.position.set(P.x, (P.y || 0) + 0.05, P.z); ring.scale.setScalar(1.2 + u * 2.2); ring.material.opacity = 0.25 + u * 0.4; });
  if (near(m.x, m.z, 60)) { A.tone(55, d, 'sawtooth', 0.09, 160); A.noise(d, 0.06, 300); }
  A.later(d, () => { // nhát chém ngang
    f.playAnim('sweep', 0.5);
    const len = m.len, T1 = m.ms, life = T1 + 0.3, Rw = m.w * 1.25, P = posOf(p), x0 = P.x, z0 = P.z;
    const grp = new THREE.Group(); grp.rotation.y = yw;
    const layer = (r0, r1, arc, col, op, extra, yy) => { const mt = basic(col, op, { side: THREE.DoubleSide, ...extra }), ms = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40, 1, -Math.PI / 2 - arc / 2, arc), mt); ms.rotation.x = -Math.PI / 2; ms.position.set(0, yy, -Rw * 0.55); grp.add(ms); return mt; };
    const mats = [];
    for (const [yy, s] of [[0.45, 0.8], [0.85, 0.95], [1.25, 1], [1.65, 0.95], [2.05, 0.8]]) {
      mats.push([layer(Rw * 0.55 * s, Rw * 1.05 * s, 2.5, ZR.hk, 0.8, {}, yy), 0.8]);
      mats.push([layer(Rw * 0.98 * s, Rw * 1.18 * s, 2.6, ZR.pu, 0.6, ADD, yy + 0.02), 0.6]);
    }
    mats.push([layer(Rw * 1.02, Rw * 1.1, 2.6, ZR.red, 0.9, ADD, 1.27), 0.9]); mats.push([layer(Rw * 0.94, Rw * 1.0, 2.4, '#ffffff', 0.8, ADD, 1.26), 0.8]);
    A.addFx(grp, life, (u) => {
      const t = u * life, k = Math.min(1, t / T1), dist = len * k, fade = t > T1 ? 1 - (t - T1) / 0.3 : 1;
      grp.position.set(x0 + sx * (dist + 1), y, z0 + sz * (dist + 1)); grp.scale.set(0.6 + 0.4 * Math.min(1, t / 0.1), 1, 1);
      for (const [mt, o] of mats) mt.opacity = o * fade;
      if (t < T1 && Math.random() < 0.7) { const j = (Math.random() - 0.5) * Rw * 1.8, bx = grp.position.x + Math.cos(yw) * j, bz = grp.position.z - Math.sin(yw) * j; A.zigzag3(bx, y + 0.5, bz, bx + sx * 1.5, y + 2, bz + sz * 1.5, Math.random() < 0.5 ? ZR.red : ZR.pu2, 0.5); }
      if (t < T1 && Math.random() < 0.6) A.burst(grp.position.x, y + 0.3, grp.position.z, '#8a7a6a', 4, 6, 0.6, 0.16, 8);
    });
    for (let i = 2; i < len; i += 3) A.later((i / len) * T1, () => groundCrack(x0 + sx * i, y, z0 + sz * i, 1.6, ZR.pu));
    A.crescent(x0, y, z0, yw, ZR.pu, 3.4, 200, 0, 0.3, 1.2); A.crescent(x0, y, z0, yw, '#ffffff', 3, 180, 0, 0.24, 1.25);
    if (near(x0, z0, 70)) { A.sfx.swing(); A.sfx.smash(); A.noise(0.35, 0.35, 900); A.tone(90, 0.5, 'sawtooth', 0.1, -50); }
    shakeNear(x0, z0, 30, 0.55);
  });
}
// C Hắc Kiếm Phòng Ngự: lớp Haki đen tím bao người, sét đỏ chớp quanh
function hakiGuardFx(m, p, K) {
  const d = m.d, until = tNow() + d * 1000, live = () => p.alive && tNow() < until;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), basic('#2a0a3a', 0.26, {})), rim = new THREE.Mesh(new THREE.SphereGeometry(1.06, 24, 16), basic(ZR.pu, 0.3, { side: THREE.BackSide, blending: THREE.AdditiveBlending }));
  for (const [o, op] of [[shell, 0.26], [rim, 0.3]]) A.addFx(o, d, (u) => { const P = posOf(p); o.visible = live() && p.fighter.group.visible; o.position.set(P.x, (P.y || 0) + 1.05, P.z); const pul = 1 + Math.sin(u * d * 9) * 0.03; o.scale.set(0.78 * pul, 1.2 * pul, 0.78 * pul); o.material.opacity = op * (u < 0.08 ? u / 0.08 : u > 0.9 ? (1 - u) / 0.1 : 1); });
  bodyAura(p, d, [ZR.hk, '#5a1a8a', ZR.red, ZR.pu], 0.9, live);
  for (let i = 0; i < d / 0.16; i++) A.later(i * 0.16, () => { if (!live() || Math.random() < 0.35) return; const P = posOf(p), a = Math.random() * 6.28, py = P.y || 0; A.zigzag3(P.x + Math.sin(a) * 0.9, py + 2.1, P.z + Math.cos(a) * 0.9, P.x + Math.sin(a + 0.8) * 0.8, py + 0.2, P.z + Math.cos(a + 0.8) * 0.8, Math.random() < 0.6 ? ZR.red : ZR.pu2, 0.35); });
  for (let i = 0; i < 3; i++) A.later(i * 0.08, () => A.groundRing(m.x, m.y || 0, m.z, i % 2 ? ZR.red : ZR.pu, 2 + i, 0.5)); A.burst(m.x, (m.y || 0) + 1, m.z, ZR.pu, 26, 6, 0.5, 0.14, -2);
  if (near(m.x, m.z)) { A.sayLine(m.x, (m.y || 0) + 3, m.z, 'Haki Bá Vương!', ZR.pu2); A.tone(70, 0.6, 'sawtooth', 0.08, 80); }
}
// C: chém trả kiếm khí vào kẻ vừa đánh
function hakiCounterFx(m, p) {
  const yw = Math.atan2(m.x2 - m.x, m.z2 - m.z), y = m.y || 0, dist = Math.hypot(m.x2 - m.x, m.z2 - m.z);
  if (p.fighter) p.fighter.playAnim(Math.random() < 0.5 ? 'slash' : 'slashL', 0.22);
  A.crescent(m.x, y, m.z, yw, ZR.pu, 2.6, 170, 0.5, 0.26, 1.1); A.crescent(m.x, y, m.z, yw, ZR.g, 2.3, 150, 0.5, 0.22, 1.12);
  const mt = basic(ZR.pu, 0.85, ADD2), w = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.1, 24, 1, -Math.PI / 2 - 1.1, 2.2), mt); w.rotation.x = -Math.PI / 2;
  const hold = new THREE.Group(); hold.rotation.y = yw; hold.add(w);
  A.addFx(hold, 0.16, (u) => { const k = Math.min(1, u * 1.4); hold.position.set(m.x + Math.sin(yw) * dist * k, y + 1.1, m.z + Math.cos(yw) * dist * k); mt.opacity = 0.85 * (1 - u * 0.5); });
  A.later(0.09, () => { impactStar(m.x2, (m.y2 || 0) + 1.1, m.z2, yw, 1); A.burst(m.x2, (m.y2 || 0) + 1.1, m.z2, ZR.red, 10, 6, 0.3, 0.1, 2); });
  if (near(m.x, m.z)) { A.sfx.swing(); A.noise(0.06, 0.2, 2600); }
}
// Z Diêm Vương Tam Kiếm: gồng (ba kiếm phủ Haki), lao xuyên chiến trường, bão kiếm khí bùng trên cả đường lao, kết bằng chém chữ thập
function enmaStormFx(m, p, K) {
  const yw = m.yaw, d = m.d, dt = m.dt, len = m.len, sx = Math.sin(yw), sz = Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw), y = m.y || 0, f = p.fighter;
  const end = d + dt, fin = end + m.n * m.ev, W = m.w;
  if (isMe(p)) { const L = g0().L; L.chargeT = end + 0.1; L.yaw = p.yaw = yw; A.sendState(true); A.later(d, () => { if (!p.alive) return; const L2 = g0().L; if (len > 0.1) { L2.dashT = dt; L2.dvx = (sx * len) / dt; L2.dvz = (sz * len) / dt; } A.sendState(true); }); }
  zLook(p, fin + 0.5); f.playAnim('iaicharge', d + 0.05);
  bodyAura(p, end, [ZR.hk, ZR.pu, ZR.red, '#5a1a8a', ZR.pu2], 1);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.3, 1, 28, 1, true), basic(ZR.pu, 0.3, ADD2));
  A.addFx(pillar, d, (u) => { const P = posOf(p); pillar.position.set(P.x, (P.y || 0) + 2, P.z); pillar.scale.set(0.8 + u * 0.4, 4, 0.8 + u * 0.4); pillar.material.opacity = 0.16 * Math.sin(u * Math.PI); pillar.rotation.y = u * 6; });
  for (let i = 0; i < d / 0.06; i++) A.later(i * 0.06, () => { const P = posOf(p), a = Math.random() * 6.28, r = 0.8 + Math.random() * 1.2, py = P.y || 0; A.zigzag3(P.x + Math.sin(a) * r, py + 3, P.z + Math.cos(a) * r, P.x + Math.sin(a) * r * 0.4, py, P.z + Math.cos(a) * r * 0.4, i % 2 ? ZR.red : ZR.pu, 0.5); if (i % 3 === 0) A.groundRing(P.x, py, P.z, i % 2 ? ZR.pu : ZR.red, 2.5 + i * 0.12, 0.45); });
  groundCrack(m.x, y, m.z, 2.4, ZR.pu);
  if (near(m.x, m.z, 70)) { A.sayLine(m.x, y + 3.3, m.z, K.say, ZR.pu2); A.tone(48, d + 0.3, 'sawtooth', 0.11, 180); }
  shakeNear(m.x, m.z, 30, 0.25);
  A.later(d, () => { // lao xuyên chiến trường
    f.playAnim('dashslash', dt + 0.2);
    for (let i = 0; i < 5; i++) A.later((i * dt) / 5, () => { const P = posOf(p); A.afterimage(p, P.x, P.y || 0, P.z, yw, i % 2 ? ZR.pu : ZR.g); });
    for (const [off, col, wd] of [[0, ZR.hk, 1.4], [0, ZR.pu, 0.7], [0, '#ffffff', 0.2], [-0.7, ZR.g, 0.14], [0.7, ZR.g, 0.14]]) {
      const mt = basic(col, col === ZR.hk ? 0.7 : 0.85, col === ZR.hk ? {} : ADD), bar = new THREE.Mesh(new THREE.BoxGeometry(wd, 0.1, 1), mt), hold = new THREE.Group();
      hold.position.set(m.x + rx * off, y + 1.05, m.z + rz * off); hold.rotation.y = yw; hold.add(bar);
      A.addFx(hold, dt + 0.6, (u) => { const t = u * (dt + 0.6), k = Math.min(1, t / dt); bar.scale.z = Math.max(0.01, len * k); bar.position.z = (len * k) / 2; mt.opacity = (col === ZR.hk ? 0.7 : 0.85) * (t > dt ? 1 - (t - dt) / 0.6 : 1); });
    }
    if (near(m.x, m.z, 70)) { A.sfx.dash(); A.noise(0.2, 0.3, 1600); }
  });
  if (isMe(p) && A.setCamYaw) A.later(end, () => { // quay lưng lại phía bão kiếm khí trong 0,3 giây
    if (!p.alive) return; const L = g0().L, from = A.camYaw(), to = yw + Math.PI, dY = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    A.addFx(new THREE.Group(), 0.3, (u) => { const k = 1 - (1 - u) * (1 - u), cy = from + dY * k; A.setCamYaw(cy); L.yaw = p.yaw = cy; });
    A.later(0.31, () => { A.setCamYaw(to); L.yaw = p.yaw = to; A.sendState(true); });
  });
  let lastSnd = 0;
  for (let i = 0; i < m.n; i++) A.later(end + i * m.ev, () => { // bão kiếm khí trên đường lao
    for (let j = 0; j < 4; j++) {
      const a = Math.random() * len, o = (Math.random() - 0.5) * W * 1.4, x = m.x + sx * a + rx * o, z = m.z + sz * a + rz * o, col = [ZR.pu, ZR.g, '#ffffff', ZR.red][(i + j) % 4];
      A.crescent(x, y, z, yw + (Math.random() - 0.5) * 3, col, 1.8 + Math.random() * 1.4, 160, (Math.random() - 0.5) * 2.4, 0.26, 0.6 + Math.random() * 1.2);
    }
    const a = Math.random() * len; A.burst(m.x + sx * a, y + 1, m.z + sz * a, i % 2 ? ZR.pu : ZR.g, 10, 7, 0.35, 0.12, 0);
    if (i % 3 === 0) groundCrack(m.x + sx * a, y, m.z + sz * a, 1.8, ZR.pu);
    const now = tNow(); if (near(m.x, m.z, 70) && now - lastSnd > 110) { lastSnd = now; A.sfx.swing(); }
    shakeNear(m.x + sx * len * 0.5, m.z + sz * len * 0.5, len, 0.2);
  });
  A.later(fin, () => { // chém chữ thập khổng lồ
    const cx = m.x + sx * len * 0.5, cz = m.z + sz * len * 0.5, L2 = len * 0.62;
    for (const s of [-1, 1]) for (const [col, wd, op, ex] of [[ZR.hk, 1.1, 0.75, {}], [ZR.pu, 0.6, 0.9, ADD], ['#ffffff', 0.18, 1, ADD]]) {
      const mt = basic(col, op, { side: THREE.DoubleSide, ...ex }), bar = new THREE.Mesh(new THREE.BoxGeometry(wd, 0.12, 1), mt);
      bar.position.set(cx, y + 0.9, cz); bar.rotation.y = yw + s * 0.55;
      A.addFx(bar, 0.7, (u) => { const k = Math.min(1, u * 5); bar.scale.set(1 + u * 0.8, 1, Math.max(0.01, L2 * k)); mt.opacity = op * (u < 0.3 ? 1 : 1 - (u - 0.3) / 0.7); });
    }
    for (const k of [0.2, 0.5, 0.8]) A.boom(m.x + sx * len * k, y + 0.8, m.z + sz * len * k, W * 0.9, ZR.pu, 1);
    for (let i = 0; i < 4; i++) A.later(i * 0.07, () => A.groundRing(cx, y, cz, i % 2 ? ZR.red : ZR.pu, len * (0.3 + i * 0.1), 0.55));
    groundCrack(cx, y, cz, len * 0.35, ZR.pu); A.burst(cx, y + 0.4, cz, '#8a7a6a', 40, 11, 0.9, 0.22, 9); A.burst(cx, y + 1.2, cz, ZR.pu2, 34, 12, 0.6, 0.16, 0);
    if (near(cx, cz, 80)) { A.sfx.smash(); A.noise(0.45, 0.4, 700); A.tone(70, 0.6, 'sawtooth', 0.12, -40); }
    shakeNear(cx, cz, len + 20, 0.7);
  });
}
/* ------------------------------------------------------------ Kaido */
const KD = { vi: '#8a4aff', vi2: '#c9a0ff', dk: '#1a0a2e', red: '#ff2a4a', w: '#ffffff', wind: { b: '#5aa8e8', b2: '#cfeaff', w: '#ffffff', deep: '#2560b8' }, gale: { b: '#8a6ae8', b2: '#e6dcff', w: '#ffffff', deep: '#3a1f7a' }, fire: '#ff5a1a', fire2: '#ffc23a', lava: '#e02a06' };
const kdCol = () => [KD.vi, KD.red, KD.vi2, KD.w][(Math.random() * 4) | 0];
// sấm sét toả ra n hướng trên mặt đất tới bán kính r
function kdSparks(x, y, z, r, n) { for (let i = 0; i < n; i++) { const a = (i / n) * PI2 + rnd(-0.2, 0.2), q = r * rnd(0.7, 1.05); A.zigzag3(x, y + 0.9, z, x + Math.sin(a) * q, y + rnd(0.1, 1.2), z + Math.cos(a) * q, i % 3 ? KD.vi : KD.red, 0.9); } }
// Q Raimei Hakke: giơ chùy phủ Haki đen tím chớp đỏ, lao vụt đi (dư ảnh), giáng sấm sét
function raimeiFx(m, p, K) {
  const yw = m.yaw, c = m.c, d = m.d, len = m.len, sx = Math.sin(yw), sz = Math.cos(yw), y = m.y || 0, cx = m.x + sx * (len + K.reach), cz = m.z + sz * (len + K.reach);
  p.yaw = yw; if (isMe(p)) { const L = g0().L; L.yaw = yw; L.chargeT = c + d + 0.2; L.aimT = L.chargeT; A.sendState(true); }
  const club = () => { const P = posOf(p); return [P.x - sx * 0.5, (P.y || 0) + 3.3, P.z - sz * 0.5]; };
  gatherTo(club, c, KD.vi2, 18); bodyAura(p, c + d + 0.4, [KD.vi, KD.dk, KD.red], 1);
  A.addFx(new THREE.Group(), c + d, () => { const [x, yy, z] = club(); if (Math.random() < 0.75) A.zigzag3(x + rnd(-0.9, 0.9), yy + rnd(-0.5, 0.8), z + rnd(-0.9, 0.9), x + rnd(-0.5, 0.5), yy - rnd(0.4, 1.4), z + rnd(-0.5, 0.5), kdCol(), 0.45); });
  A.groundRing(m.x, y, m.z, KD.vi, 3.4, 0.4); A.groundRing(m.x, y, m.z, KD.red, 2.2, 0.35); groundCrack(m.x, y, m.z, 1.8, KD.vi);
  if (near(m.x, m.z, 60)) { A.sfx.roar(); A.tone(70, c + d, 'sawtooth', 0.12, 260); A.noise(c, 0.2, 900); }
  A.later(c, () => {
    if (!p.alive) return;
    if (isMe(p) && len > 0.1) { const L = g0().L; L.dashT = d; L.dvx = (sx * len) / d; L.dvz = (sz * len) / d; A.sendState(true); }
    for (let i = 0; i < 5; i++) { const k = i / 5; A.later(k * d, () => { A.afterimage(p, m.x + sx * len * k, y, m.z + sz * len * k, yw, i % 2 ? KD.red : KD.vi); A.zigzag3(m.x + sx * len * k, y + 1.3, m.z + sz * len * k, m.x + sx * len * (k + 0.2), y + rnd(0.5, 2), m.z + sz * len * (k + 0.2), KD.vi2, 0.9); }); }
    if (near(m.x, m.z, 60)) { A.sfx.dash(); A.noise(0.14, 0.3, 2600); }
  });
  A.later(c + d, () => {
    if (!p.alive) return;
    A.bolt(cx, cz, KD.vi); for (let i = 0; i < 4; i++) A.later(0.03 + i * 0.05, () => { const a = i * 1.7 + yw, q = K.rad * 0.7; A.bolt(cx + Math.sin(a) * q, cz + Math.cos(a) * q, i % 2 ? KD.red : KD.vi2); });
    kdSparks(cx, y, cz, K.rad + 1.5, 11); impactStar(cx, y + 0.9, cz, yw, 3);
    blastDome(cx, y, cz, K.rad, [[KD.dk, 0.4, 1], [KD.vi, 0.45, 0.75], [KD.w, 0.8, 0.35]], 0.55); waveRing(cx, y, cz, K.rad + 2, KD.vi, 0.45); waveRing(cx, y, cz, K.rad, KD.red, 0.35, 0.1);
    groundCrack(cx, y, cz, K.rad, KD.vi); A.burst(cx, y + 0.4, cz, '#5a5060', 34, 11, 0.9, 0.24, 13); A.burst(cx, y + 1, cz, KD.vi2, 26, 12, 0.5, 0.15, 2);
    if (near(cx, cz, 70)) { A.sfx.smash(); A.sfx.boom(0.9); A.noise(0.6, 0.4, 700); A.tone(48, 0.7, 'sine', 0.22, -20); }
    shakeNear(cx, cz, 26, 0.95);
  });
}
// E Toàn Phong Chùy: xoay chùy quanh người, phóng lốc gió khổng lồ cuốn thẳng tới trước rồi nổ sóng xung kích
function kdWhirlFx(m, p, K) {
  const yw = m.yaw, y = m.y || 0, c = m.c, tr = m.tr, sx = Math.sin(yw), sz = Math.cos(yw), ex = m.x + sx * m.len, ez = m.z + sz * m.len, W = KD.gale;
  p.yaw = yw; if (isMe(p)) { g0().L.yaw = yw; A.sendState(true); }
  bodyAura(p, c + 0.3, [KD.vi, KD.dk, KD.w], 0.8);
  for (let i = 0; i < 6; i++) A.later((i / 6) * c, () => { if (!p.alive) return; const P = posOf(p); A.crescent(P.x, P.y || 0, P.z, yw + i * 2.1, i % 2 ? W.b2 : KD.vi, K.spinR, 190, (i % 2 ? 1 : -1) * 0.12, 0.26, 1 + (i % 3) * 0.35); A.burst(P.x, (P.y || 0) + 0.2, P.z, '#b8a888', 8, 7, 0.5, 0.18, 3); if (near(P.x, P.z)) { A.sfx.swing(); A.noise(0.12, 0.2, 700 + i * 160); } });
  A.groundRing(m.x, y, m.z, KD.vi, K.spinR, 0.4);
  A.later(c, () => {
    if (!p.alive) return;
    const o = { x: m.x, y, z: m.z, alive: true }; // tâm lốc, chạy thẳng tới trước
    blueTornado(o, tr + 0.12, K.rad * 1.15, 9, W); blueTornado(o, tr + 0.12, K.rad * 0.6, 7.5, W);
    A.addFx(new THREE.Group(), tr, (u) => { o.x = m.x + sx * m.len * u; o.z = m.z + sz * m.len * u; if (Math.random() < 0.9) { const a = Math.random() * PI2, q = K.rad * rnd(0.6, 1); A.burst(o.x + Math.sin(a) * q, y + 0.2, o.z + Math.cos(a) * q, Math.random() < 0.6 ? '#b8a888' : W.b2, 3, 4, 0.7, 0.2, -6); } if (Math.random() < 0.18) A.zigzag3(o.x + rnd(-2, 2), y + rnd(4, 8), o.z + rnd(-2, 2), o.x + rnd(-3, 3), y + 0.3, o.z + rnd(-3, 3), kdCol(), 0.6); });
    for (let i = 0; i < 4; i++) A.later((i / 4) * tr, () => groundCrack(m.x + sx * m.len * (i / 4), y, m.z + sz * m.len * (i / 4), 2.4, KD.vi));
    if (near(m.x, m.z, 70)) { A.noise(tr + 0.2, 0.3, 520); A.tone(120, tr, 'sawtooth', 0.07, 220); }
  });
  A.later(c + tr, () => {
    if (!p.alive) return;
    const r = K.boom;
    blastDome(ex, y, ez, r, [[W.deep, 0.32, 1], [KD.vi, 0.4, 0.72], [KD.w, 0.7, 0.35]], 0.6); waveRing(ex, y, ez, r + 2, KD.vi, 0.55); waveRing(ex, y, ez, r, KD.w, 0.45, 0.1); waveRing(ex, y, ez, r * 0.6, W.b, 0.35, 0.1);
    kdSparks(ex, y, ez, r, 10); impactStar(ex, y + 1.2, ez, yw, 3.2); groundCrack(ex, y, ez, r * 0.7, KD.vi); A.burst(ex, y + 0.4, ez, '#8a7a68', 34, 13, 0.9, 0.26, 12); A.burst(ex, y + 2, ez, W.b2, 40, 14, 0.6, 0.18, 0);
    if (near(ex, ez, 70)) { A.sfx.smash(); A.sfx.boom(0.9); A.noise(0.6, 0.4, 600); } shakeNear(ex, ez, 28, 0.85);
  });
}
// C Thunder Bagua Guard: Haki Bá Vương bao người (hakiGuardFx), dựng chùy chắn trước mặt
function kdGuardFx(m, p, K) {
  hakiGuardFx(m, p, K); p.fighter.playAnim('kdguard', m.d); groundCrack(m.x, m.y || 0, m.z, 1.8, KD.vi);
  if (near(m.x, m.z)) { A.spName(m.x, (m.y || 0) + 3.6, m.z, K); A.noise(0.4, 0.2, 1200); }
  if (isMe(p)) banner('🛡️ Giảm ' + Math.round(K.red * 100) + '% sát thương, bị đánh thì sấm sét phản kích (' + m.d + ' giây)', K.ui, 2);
}
function kdBurstFx(m, p) {
  const x = m.x, y = m.y || 0, z = m.z, r = m.r;
  kdSparks(x, y, z, r, m.last ? 14 : 9); waveRing(x, y, z, r, KD.vi, 0.4); waveRing(x, y, z, r * 0.8, KD.red, 0.3, 0.09); blastDome(x, y, z, r, [[KD.vi, m.last ? 0.4 : 0.25, 1], [KD.w, 0.4, 0.4]], 0.4);
  for (let i = 0; i < (m.last ? 5 : 2); i++) A.later(i * 0.04, () => { const a = rnd(0, PI2), q = r * rnd(0.4, 0.9); A.bolt(x + Math.sin(a) * q, z + Math.cos(a) * q, i % 2 ? KD.red : KD.vi2); });
  A.burst(x, y + 1, z, KD.vi2, m.last ? 34 : 18, 11, 0.45, 0.14, 0);
  if (m.last) { p.fighter.playAnim('smash', 0.5); groundCrack(x, y, z, r * 0.7, KD.vi); if (near(x, z, 60)) A.sfx.smash(); }
  if (near(x, z, 60)) { A.noise(0.35, 0.35, 2800); A.tone(110, 0.3, 'sawtooth', 0.09, -50); }
  shakeNear(x, z, r + 10, m.last ? 0.6 : 0.3);
}
/* ---- Z: hoá rồng xanh (tin 'poss' fm 'kdragon'). Thân người ẩn đi (p.hideUntil), rồng bay lơ lửng trên chỗ đứng: đầu ngẩng cao phía trước, thân uốn chữ S mềm mại hạ dần ra sau, đuôi vểnh lên;
   đốt càng xa đầu càng đi theo vị trí / hướng cũ hơn của người chơi nên thân uốn lượn tự nhiên khi di chuyển */
const KDR = { n: 36, r: 0.78, lag: 900, pts: [[0, 6.4, 3.6], [0.1, 7.1, 2.2], [0.7, 7, 0.5], [2.9, 6.2, -0.9], [4.9, 5.2, -1.6], [4.6, 4.3, -3.3], [1.6, 3.7, -3.9], [-1.8, 3.5, -3.9], [-4.8, 3.5, -4.4], [-5.6, 3.3, -6.2], [-3.4, 2.9, -7.4], [0, 2.8, -7.6], [3, 3.4, -8], [5, 4.6, -8.8]],
  coil: 2.1, spin: 6.5, top: 8.4 }; // coil / spin / top: số vòng quấn, tốc độ xoay, độ cao đầu rồng khi hoá lốc (chiêu Q)
function kdDragonOn(m, p) {
  const g = g0(), dr = yjDragon(DRG.azure, KDR.n, KDR.r), { grp, head, jaw, segs, N, pose, size } = dr;
  if (!p.baseProfile) p.baseProfile = p.profile; p.profile = { ...p.profile, outfit: 'kaidodragon' };
  const born = tNow(), st = p.kdD = { off: 0, jaw: 0, spin: 0, scale: 0, look: null, mouth: null }, hide = 450; p.hideUntil = 0;
  A.later(hide / 1000, () => { if (p.kdD === st && p.alive) p.hideUntil = Infinity; });
  // vị trí nghỉ của từng đốt dọc thân (đốt nhỏ thì sát nhau hơn)
  const curve = new THREE.CatmullRomCurve3(KDR.pts.map((q) => new THREE.Vector3(...q))), wd = (i) => (i < 4 ? 0.85 : 1 - Math.pow((i - 4) / (N - 4), 1.3) * 0.75), cum = []; let len = 1.3;
  for (let i = 0; i < N; i++) { len += wd(i) * 0.75; cum.push(len); len += wd(i) * 0.75; }
  const rest = cum.map((q) => curve.getPointAt(q / len));
  // vỏ sáng của từng vảy (chiêu C)
  const smat = basic('#9ae0ff', 0, { blending: THREE.AdditiveBlending }), sgeo = new THREE.SphereGeometry(1, 10, 8), shells = segs.map((s, i) => { const q = new THREE.Mesh(sgeo, smat), r = KDR.r * wd(i) * 1.2; q.scale.set(r, r, r * 1.3); q.visible = false; s.add(q); return q; });
  const hist = []; let last = born, yaw = yawOf(p), sa = 0, ang = 0, ent = null;
  const at = (ms) => { const t = hist[0][0] - ms; for (let i = 1; i < hist.length; i++) if (hist[i][0] <= t) { const a = hist[i], b = hist[i - 1], k = (t - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k, a[4] + (b[4] - a[4]) * k]; } return hist[hist.length - 1].slice(1); };
  const put = (o, x, y, z, ms) => { const [px, py, pz, w] = at(ms), s = Math.sin(w), c = Math.cos(w); o.position.set(px + x * c + z * s, py + y, pz - x * s + z * c); };
  A.addFx(grp, 1e6, () => {
    const now = tNow(), t = (now - born) / 1000, dt = Math.min(0.1, (now - last) / 1000), P = posOf(p); last = now;
    if (!st.off && (!p.alive || p.kdD !== st || g.players.get(p.id) !== p)) st.off = now;
    const gr = Math.min(1, t / 0.9), k = gr * gr * (3 - 2 * gr) * (st.off ? 1 - (now - st.off) / 450 : 1);
    if (k <= 0 && st.off) { grp.visible = false; ent.t = ent.life; return; }
    const d = yawOf(p) - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 9);
    hist.unshift([now, P.x, P.y || 0, P.z, yaw]); while (hist.length > 2 && now - hist[hist.length - 1][0] > KDR.lag + 200) hist.pop();
    sa += ((st.spin > now ? 1 : 0) - sa) * Math.min(1, dt * 3.5); ang += dt * KDR.spin * sa;
    // bay lượn: sóng uốn chạy chậm từ cổ xuống đuôi, càng về đuôi càng rộng; lúc biến hình bay vút từ mặt đất lên
    const bob = Math.sin(t * 1.3) * 0.4 - (1 - k) * 4, w = (i) => Math.min(1, 0.25 + i / 16), sx = (i) => Math.sin(t * 1.7 - i * 0.26) * 0.95 * w(i), sy = (i) => Math.sin(t * 1.35 - i * 0.22 + 1) * 0.6 * w(i);
    // hoá lốc: đầu trên cao, thân quấn xoắn ốc loe dần lên trên quanh chỗ đứng
    const coil = (o, u) => { if (sa < 0.01) return; const a = ang - u * KDR.coil * PI2, r = 1.5 + (1 - u) * 2.9, e = sa * sa * (3 - 2 * sa), q = o.position; q.x += (P.x + Math.sin(a) * r - q.x) * e; q.z += (P.z + Math.cos(a) * r - q.z) * e; q.y += ((P.y || 0) + 0.9 + (1 - u) * (KDR.top - 0.9) - q.y) * e; };
    put(head, sx(0) * 0.7, KDR.pts[0][1] + bob + sy(0), KDR.pts[0][2], 0); coil(head, 0);
    segs.forEach((s, i) => { const q = rest[i]; put(s, q.x + sx(i + 1), Math.max(0.8, q.y + bob + sy(i + 1)), q.z, ((i + 1) / N) * KDR.lag); coil(s, (i + 1) / N); });
    const hp = head.position, lk = st.look && st.look.until > now ? st.look : null, w2 = yaw + Math.atan2(Math.sin(ang + PI2 / 4 - yaw), Math.cos(ang + PI2 / 4 - yaw)) * sa; // hoá lốc: đầu nhìn theo chiều xoay
    const ah = lk ? [lk.x, lk.y, lk.z] : [hp.x + Math.sin(w2) * 4, hp.y - 0.7, hp.z + Math.cos(w2) * 4]; pose(ah, t); size(Math.max(0.01, k));
    const dx = ah[0] - hp.x, dy = ah[1] - hp.y, dz = ah[2] - hp.z, l = Math.hypot(dx, dy, dz) || 1; st.mouth = [hp.x + (dx / l) * 2, hp.y + (dy / l) * 2 - 0.1, hp.z + (dz / l) * 2];
    jaw.rotation.x += ((st.jaw > now ? 0.85 : 0.16 + Math.sin(t * 2) * 0.06) - jaw.rotation.x) * Math.min(1, dt * 16);
    const on = st.scale > now; if (shells[0].visible !== on) for (const q of shells) q.visible = on; if (on) smat.opacity = (0.34 + Math.sin(t * 9) * 0.12) * Math.min(1, (st.scale - now) / 300);
    if (Math.random() < 0.3) { const s = segs[(Math.random() * N) | 0].position; A.burst(s.x + rnd(-0.6, 0.6), s.y + rnd(-0.5, 0.5), s.z + rnd(-0.6, 0.6), Math.random() < 0.6 ? KD.wind.b2 : KD.wind.b, 1, 1, 0.8, 0.2, -1); }
  });
  ent = g.fxs[g.fxs.length - 1];
  if (isMe(p)) { const L = g.L; L.spCd = L.rCd = L.cCd = 0; L.buffT = m.d; L.buffK = { spd: m.spd, label: '🐉 Thanh Long' }; A.updateHud(); banner('🐉 THANH LONG ' + m.d + ' giây: đánh thường khạc cầu lửa, Q / E / C là chiêu mới', '#7ac0ff', 3.4); }
}
function kdDragonOff(p) {
  if (p.kdD) { p.kdD.off = p.kdD.off || tNow(); p.kdD = null; } p.hideUntil = 0;
  if (p.baseProfile) { p.profile = p.baseProfile; p.baseProfile = null; }
  const P = posOf(p), y = P.y || 0; blueTornado({ x: P.x, y, z: P.z, alive: true }, 0.6, 4, 6, KD.wind); waveRing(P.x, y, P.z, 5, KD.wind.b, 0.45); A.burst(P.x, y + 1.4, P.z, KD.wind.b2, 34, 8, 0.7, 0.2, -2);
  if (p.alive) p.fighter.playAnim('smash', 0.5); if (near(P.x, P.z, 60)) A.noise(0.5, 0.25, 700);
  if (isMe(p)) { g0().L.buffT = 0; A.updateHud(); banner('🐉 Trở lại hình người', '#7ac0ff', 1.6); }
}
// miệng rồng (chưa dựng xong rồng thì lấy điểm phía trước, trên cao)
const kdMouth = (p) => { if (p.kdD && p.kdD.mouth) return p.kdD.mouth; const P = posOf(p), w = yawOf(p); return [P.x + Math.sin(w) * 4.4, (P.y || 0) + 4.5, P.z + Math.cos(w) * 4.4]; };
// đòn thường: há miệng khạc cầu lửa (quả cầu do tin 'proj' của server tạo); trả về thời điểm ra đòn
export function kdSpit(p) {
  const w = S.WEAPONS.kdbreath, d = w.dur * w.hit; if (p.kdD) p.kdD.jaw = tNow() + 380;
  A.later(d, () => { if (!p.alive || !p.kdD) return; const [x, y, z] = kdMouth(p); A.burst(x, y, z, KD.fire2, 10, 5, 0.3, 0.2, -1); A.burst(x, y, z, KD.fire, 12, 4, 0.4, 0.26, -2); if (near(x, z)) { A.sfx.fire(); A.noise(0.12, 0.2, 900); } });
  return d;
}
// lúc biến hình: gầm, lốc xanh dựng quanh người, rồng trồi ra; hết K.charge sóng chấn động
function kdFormFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, d = m.d;
  p.fighter.playAnim('roarup', d); A.spName(x, y + 3.6, z, K); blueTornado({ x, y, z, alive: true }, d + 0.5, 7, 11, KD.wind); blueTornado({ x, y, z, alive: true }, d + 0.3, 3.6, 12, KD.wind); blueFlamePillar(x, y, z, 2.2, 22, d + 0.2, KD.wind.b, KD.w);
  groundCrack(x, y, z, 4, KD.wind.b); A.groundRing(x, y, z, KD.wind.b, 6, 0.5);
  if (near(x, z, 80)) { A.sayLine(x, y + 4.2, z, K.say, K.ui); skyDim(d + 0.8, 'rgba(6,20,52,.42)'); A.sfx.roar(); A.noise(d, 0.26, 480); A.tone(70, d, 'sawtooth', 0.1, 240); }
  for (let i = 0; i < 6; i++) A.later((i / 6) * d, () => { const a = rnd(0, PI2), q = rnd(3, 8); A.bolt(x + Math.sin(a) * q, z + Math.cos(a) * q, i % 2 ? KD.wind.b : KD.w); });
  A.later(d, () => {
    if (!p.alive) return; const P = posOf(p), Y = P.y || 0;
    blastDome(P.x, Y, P.z, m.r, [[KD.wind.deep, 0.24, 1], [KD.wind.b2, 0.4, 0.5]], 0.6); waveRing(P.x, Y, P.z, m.r + 1, KD.wind.b, 0.55); waveRing(P.x, Y, P.z, m.r * 0.7, KD.w, 0.4, 0.1); A.burst(P.x, Y + 0.4, P.z, '#8a8278', 34, 12, 0.9, 0.24, 11);
    if (near(P.x, P.z, 80)) { A.sfx.roar(); A.sfx.boom(0.9); } shakeNear(P.x, P.z, m.r + 18, 0.9);
  });
}
// Rồng Q Tatsumaki: thân rồng (kdDragonOn, st.spin) quấn thành lốc, nhiều lớp gió xoáy, bụi đất và đá vụn bị hút vào tâm; hết giờ bung ra
function kdTornadoFx(m, p, K) {
  const c = m.c, d = m.d, R = K.rad, st = p.kdD, on = () => p.alive && st && p.kdD === st, W = KD.wind; if (st) { st.spin = tNow() + (c + d) * 1000; st.jaw = tNow() + (c + 0.5) * 1000; }
  A.spName(m.x, (m.y || 0) + 7, m.z, K); if (near(m.x, m.z, 80)) { A.sfx.roar(); A.noise(c + d, 0.3, 520); A.tone(60, c + d, 'sawtooth', 0.08, 120); }
  A.later(c * 0.5, () => { if (!on()) return; blueTornado(p, d + c * 0.5, R * 0.95, 13, W); blueTornado(p, d + c * 0.5, R * 0.6, 11, W); });
  // vòng gió xoáy trên mặt đất co dần vào tâm
  const grp = new THREE.Group(), mt = [basic(W.b2, 0.7, { side: THREE.DoubleSide }), basic(W.deep, 0.5, { side: THREE.DoubleSide })], arms = [];
  for (let i = 0; i < 8; i++) { const sh = new THREE.Shape(), N = 18, pt = (u, w) => { const a = u * 1.5, r = 1.2 + u * (R - 1.2); return [Math.cos(a + w / r) * r, Math.sin(a + w / r) * r]; }; for (let j = 0; j <= N; j++) sh[j ? 'lineTo' : 'moveTo'](...pt(j / N, 0)); for (let j = N; j >= 0; j--) sh.lineTo(...pt(j / N, 0.75 * Math.sin(Math.PI * j / N))); const q = new THREE.Mesh(new THREE.ShapeGeometry(sh), mt[i % 2]); q.rotation.set(-Math.PI / 2, 0, i / 8 * PI2); arms.push(q); grp.add(q); }
  let nx = 0; A.addFx(grp, c + d, (u) => {
    const t = u * (c + d), P = posOf(p), f = Math.min(1, t / 0.4) * (u > 0.92 ? (1 - u) / 0.08 : 1); grp.visible = on(); grp.position.set(P.x, (P.y || 0) + 0.07, P.z); grp.rotation.y = t * 5; mt[0].opacity = 0.7 * f; mt[1].opacity = 0.5 * f;
    if (grp.visible && t >= nx) { nx = t + 0.05; for (let i = 0; i < 3; i++) { const a = rnd(0, PI2), r = R * rnd(0.5, 1); A.burst(P.x + Math.sin(a) * r, (P.y || 0) + rnd(0.2, 1), P.z + Math.cos(a) * r, i ? '#b8a888' : W.b2, 2, 3, 0.6, 0.2, -5); } shakeNear(P.x, P.z, R + 12, 0.12); }
    if (u >= 1) arms.forEach((q) => q.geometry.dispose());
  });
  // đá vụn, mảnh gỗ quay vòng bay lên trong lốc
  const deb = new THREE.Group(), dg = new THREE.DodecahedronGeometry(0.34, 0), dm = [new THREE.MeshLambertMaterial({ color: '#7a6a5a' }), new THREE.MeshLambertMaterial({ color: '#9a7a4a' })], bits = [];
  for (let i = 0; i < 26; i++) { const q = new THREE.Mesh(dg, dm[i % 2]); q.scale.set(rnd(0.5, 1.4), rnd(0.5, 1.2), rnd(0.5, 1.8)); deb.add(q); bits.push([q, rnd(0, PI2), rnd(0, 1), rnd(0.25, 0.5), rnd(4, 7)]); }
  A.addFx(deb, c + d, (u) => { const t = u * (c + d), P = posOf(p), f = Math.min(1, t / 0.5) * (u > 0.94 ? (1 - u) / 0.06 : 1); deb.visible = on(); for (const [q, a0, h0, vh, va] of bits) { const h = (h0 + t * vh) % 1, a = a0 + t * va, r = R * (0.28 + h * 0.6) * f; q.position.set(P.x + Math.sin(a) * r, (P.y || 0) + 0.3 + h * 10, P.z + Math.cos(a) * r); q.rotation.set(t * va, a, 0); } if (u >= 1) { dg.dispose(); dm.forEach((x) => x.dispose()); } });
  A.later(c + d, () => { if (!on()) return; const P = posOf(p), y = P.y || 0; blastDome(P.x, y, P.z, R, [[W.deep, 0.22, 1], [W.b2, 0.4, 0.5]], 0.5); waveRing(P.x, y, P.z, R + 1, W.b, 0.5); waveRing(P.x, y, P.z, R * 0.7, W.w, 0.4, 0.1); A.burst(P.x, y + 1, P.z, '#b8a888', 40, 13, 0.9, 0.26, 9); if (near(P.x, P.z, 80)) { A.sfx.boom(0.8); A.noise(0.6, 0.35, 700); } shakeNear(P.x, P.z, R + 16, 0.7); });
}
// Rồng E Hakai: tụ cầu năng lượng trong miệng…
function kdChargeFx(m, p, K) {
  const d = m.d, st = p.kdD, on = () => p.alive && st && p.kdD === st; if (st) st.jaw = tNow() + (d + 0.8) * 1000;
  gatherTo(() => kdMouth(p), d, KD.fire2, 26);
  const m1 = basic(KD.fire, 0.55, ADD2), m2 = basic('#fff2d0', 0.95), orb = new THREE.Group(), o1 = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), m1), o2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), m2); orb.add(o1, o2);
  A.addFx(orb, d, (u) => { orb.visible = on(); orb.position.set(...kdMouth(p)); orb.scale.setScalar(0.15 + u * 1.5 + Math.sin(u * 60) * 0.06); });
  if (near(m.x, m.z, 70)) { A.tone(90, d, 'sawtooth', 0.09, 420); A.noise(d, 0.16, 700); }
}
// …rồi phóng luồng năng lượng tới điểm chạm đất, nổ K.rad m
function kdHakaiFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, sec = 0.75, up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), lay = [[KD.lava, 0.4, 1.25], [KD.fire, 0.6, 0.9], ['#fff2d0', 0.95, 0.45]], grp = new THREE.Group();
  if (p.kdD) { p.kdD.look = { x, y, z, until: tNow() + sec * 1000 }; p.kdD.jaw = tNow() + sec * 1000; } if (isMe(p)) { g0().L.yaw = m.yaw; g0().L.aimT = sec; }
  const cy = lay.map(([c, o, s]) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.55, 1, 20, 1, true), basic(c, o, { side: THREE.DoubleSide })); q.userData = { o, s }; grp.add(q); return q; });
  A.addFx(grp, sec, (u) => {
    const [mx, my, mz] = kdMouth(p), k = Math.min(1, (u * sec) / m.tr), f = u > 0.65 ? (1 - u) / 0.35 : 1; grp.visible = p.alive; dir.set(x - mx, y - my, z - mz).multiplyScalar(k); const l = dir.length() || 0.01;
    grp.position.set(mx + dir.x / 2, my + dir.y / 2, mz + dir.z / 2); grp.quaternion.setFromUnitVectors(up, dir.normalize());
    for (const q of cy) { const r = m.w * q.userData.s * (0.35 + 0.65 * f) * (1 + Math.sin(u * 90) * 0.07); q.scale.set(r, l, r); q.material.opacity = q.userData.o * f; }
    for (let i = 0; i < 3; i++) { const v = Math.random() * k; A.burst(mx + (x - mx) * v + rnd(-1, 1), my + (y - my) * v + rnd(-1, 1), mz + (z - mz) * v + rnd(-1, 1), [KD.fire, KD.fire2, KD.lava][i], 1, 3, 0.45, 0.3, -2); }
  });
  if (near(x, z, 90)) { A.sfx.roar(); A.noise(sec, 0.4, 900); A.tone(620, sec, 'sawtooth', 0.09, -420); }
  A.later(m.tr, () => {
    const r = m.r;
    blastDome(x, y, z, r, [[KD.lava, 0.3, 1], [KD.fire, 0.4, 0.68], [KD.fire2, 0.6, 0.36]], 0.9); waveRing(x, y, z, r + 1.5, KD.fire, 0.6); waveRing(x, y, z, r * 0.7, KD.fire2, 0.45, 0.1); A.boom(x, y + 1, z, 4, KD.fire, 1); groundCrack(x, y, z, r * 0.8, KD.fire); impactStar(x, y + 1.4, z, m.yaw, 4); blueFlamePillar(x, y, z, 2.6, 15, 0.9, KD.fire, KD.fire2);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * Math.sqrt((i + 1) / 10) * 0.9; A.later(0.06 + (q / r) * 0.25, () => blueFlamePillar(x + Math.sin(a) * q, y, z + Math.cos(a) * q, rnd(0.7, 1.2), rnd(3.5, 7), 0.7, KD.fire, KD.fire2)); }
    A.burst(x, y + 0.6, z, '#3a2420', 20, 13, 1.1, 0.4, 13); A.burst(x, y + 1, z, KD.fire2, 40, 15, 0.8, 0.3, 6);
    if (near(x, z, 90)) { A.sfx.boom(1); A.sfx.smash(); A.sfx.fire(); A.noise(0.9, 0.42, 380); } shakeNear(x, z, r + 22, 1.1);
  });
}
// Rồng C Dragon Scales: vảy phát sáng (vỏ sáng ở kdDragonOn) · tia phản đòn
function kdScalesFx(m, p, K) {
  const y = m.y || 0; if (p.kdD) p.kdD.scale = tNow() + m.d * 1000;
  A.spName(m.x, y + 6.4, m.z, K); for (let i = 0; i < 3; i++) A.later(i * 0.09, () => waveRing(m.x, y + i * 1.4, m.z, 5 - i * 0.6, i % 2 ? KD.w : KD.wind.b, 0.45, 0.07)); A.burst(m.x, y + 2.4, m.z, KD.wind.b2, 40, 8, 0.7, 0.18, -1);
  if (near(m.x, m.z)) { A.tone(520, 0.5, 'sine', 0.09, 340); A.noise(0.3, 0.16, 3200); }
  if (isMe(p)) banner('🐲 Giảm ' + Math.round(K.red * 100) + '% sát thương, phản lại ' + Math.round(K.refl * 100) + '% (' + m.d + ' giây)', K.ui, 2);
}
function kdReflFx(m, p) {
  const y = (m.y || 0) + 2.2; for (let i = 0; i < 2; i++) A.zigzag3(m.x, y, m.z, m.x2, m.y2, m.z2, i ? KD.w : KD.wind.b, 0.8);
  A.burst(m.x2, m.y2, m.z2, KD.wind.b2, 10, 6, 0.35, 0.12, 0); if (near(m.x, m.z)) A.noise(0.08, 0.18, 3400);
}
/* ------------------------------------------------------------ Goku SSJ4 */
const G4 = { gold: '#ffc020', pale: '#fff0a0', red: '#ff2a3a', red2: '#ff7a5a' };
// rồng vàng bay thẳng: đầu đi từ (x,y,z) theo yaw len m trong T giây (bắt đầu trước 'lead' m), thân uốn lượn theo sau, tới nơi bay vọt lên rồi tan
// owner: người ra chiêu đang cưỡi trong rồng – trên máy của chính người đó, phần thân phía sau thu nhỏ để không che camera
function goldDragon(x, y, z, yw, len, T, R, n, lead, up, amp, owner) {
  const fx = Math.sin(yw), fz = Math.cos(yw), rx = Math.cos(yw), rz = -Math.sin(yw), { grp, head, jaw, segs, SPC, pose, size } = yjDragon(DRG.gold, n, R), fade = 0.45, life = T + fade, v = len / T;
  A.addFx(grp, life, (u) => {
    const t = u * life, mine = owner && isMe(owner), P = mine && posOf(owner), gd = mine ? (P.x - x) * fx + (P.z - z) * fz : 0;
    const front = mine ? Math.max(lead + v * t, gd + 4.5) : lead + v * t; // của mình: đầu rồng luôn đi trước Goku
    const at = (d) => { const over = Math.max(0, d - len - lead), w = Math.sin(d * 0.55 - t * 14) * amp * Math.min(1, Math.max(0, front - d) / 3); return [x + fx * d + rx * w, y + up + Math.sin(d * 0.35 + t * 8) * amp * 0.4 + over * over * 0.06, z + fz * d + rz * w]; };
    const hp = at(front); head.position.set(hp[0], hp[1], hp[2]); const np = at(front + 0.6);
    segs.forEach((s, i) => { const d = front - (i + 1) * SPC, q = at(d); s.position.set(q[0], q[1], q[2]); s.visible = d > -1; });
    pose(np, t); size(Math.min(1, 0.3 + t * 6) * (t > T ? Math.max(0, 1 - (t - T) / fade) : 1)); jaw.rotation.x = 0.55 + Math.sin(t * 22) * 0.2;
    if (mine) { head.scale.multiplyScalar(0.7); segs.forEach((s, i) => s.scale.multiplyScalar(front - (i + 1) * SPC < gd + 0.6 ? 0.25 : 0.7)); }
    A.burst(hp[0], hp[1], hp[2], Math.random() < 0.5 ? G4.gold : G4.pale, R > 0.7 ? 5 : 2, R * 6, 0.45, R * 0.18, -1);
  });
}
// Q Dragon Fist: mình tự lướt theo m.len; rồng vàng cuộn quanh nắm đấm rồi xuyên thẳng tới m.reach m
function dragonFistFx(m, p, K) {
  const yw = m.yaw, d = m.d, len = m.len, sx = Math.sin(yw), sz = Math.cos(yw), y = m.y || 0;
  if (isMe(p)) { const L = g0().L; if (len > 0.1) { L.dashT = d; L.dvx = (sx * len) / d; L.dvz = (sz * len) / d; } L.yaw = p.yaw = yw; A.sendState(true); }
  for (let i = 0; i < 3; i++) A.later((i * d) / 3, () => { const P = posOf(p); A.afterimage(p, P.x, P.y || 0, P.z, yw, G4.gold); });
  bodyAura(p, d + 0.5, [G4.gold, G4.pale, '#ffffff'], 0.9);
  goldDragon(m.x, y, m.z, yw, m.reach, d + 0.25, 0.42, 20, 0.5, 1.3, 0.55);
  if (near(m.x, m.z, 60)) { A.sfx.dash(); A.sfx.roar(); A.tone(140, d + 0.2, 'sawtooth', 0.09, 240); }
  A.later(d, () => {
    const ex = m.x + sx * len, ez = m.z + sz * len;
    impactStar(ex + sx * 1.2, y + 1.3, ez + sz * 1.2, yw, 1.2); shockWave(ex, y, ez, yw, Math.max(4, m.reach - len), 0.8, G4.gold, G4.pale, 0.4);
    groundCrack(ex, y, ez, 2, G4.gold); if (near(ex, ez, 60)) A.sfx.smash();
    shakeNear(ex, ez, 22, 0.55);
  });
}
// E 10x Kamehameha: tụ lực do main.js (chargeKame) lo, chùm do hiệu ứng chùm chung vẽ; ở đây là cú bùng nổ lúc phóng
function kame10Fx(m, p, K) {
  const yw = m.yaw, x = m.x + Math.sin(yw) * 0.8, y = (m.y || 0) + 1.35, z = m.z + Math.cos(yw) * 0.8, pw = m.pw || 0;
  shockRing(x, y, z, yw, 0.8 + pw * 0.9, G4.red, 0.3); A.burst(x, y, z, '#ffffff', 12 + Math.round(pw * 18), 8, 0.3, 0.11, 0); A.burst(x, y, z, G4.red2, 14 + Math.round(pw * 22), 7, 0.4, 0.13, 0);
  bodyAura(p, 0.6, [G4.red, G4.red2, '#ffffff'], 0.8);
  shakeNear(m.x, m.z, K.len, 0.4 + pw * 0.35);
}
// C Saiyan Instinct: hào quang đỏ bùng lên như lửa quanh người trong m.d giây
function instinctFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, d = m.d;
  p.fighter.playAnim('scream', 0.5);
  const prof = [[0.3, 0], [0.62, 0.25], [0.76, 0.8], [0.7, 1.45], [0.5, 2.1], [0.24, 2.6], [0.03, 3.0]].map(([a, b]) => new THREE.Vector2(a, b));
  const geo = new THREE.LatheGeometry(prof, 20), aura = new THREE.Group(), m1 = basic(G4.red, 0.26, ADD2), m2 = basic(G4.red2, 0.16, ADD2);
  aura.add(new THREE.Mesh(geo, m1), new THREE.Mesh(geo, m2)); aura.children[1].scale.set(1.2, 0.85, 1.2);
  A.addFx(aura, d, (u) => { const P = posOf(p), t = u * d, f = u > 0.88 ? (1 - u) / 0.12 : 1; aura.visible = p.alive && p.fighter.group.visible; aura.position.set(P.x, (P.y || 0) - 0.05, P.z); aura.scale.set(1 + Math.sin(t * 17) * 0.05, 1 + Math.sin(t * 11) * 0.07, 1 + Math.sin(t * 17) * 0.05); aura.rotation.y = t * 3; m1.opacity = 0.26 * f; m2.opacity = 0.16 * f; });
  bodyAura(p, d, [G4.red, G4.red2], 0.8);
  A.groundRing(x, y, z, G4.red, 3.2, 0.5); A.burst(x, y + 1, z, G4.red, 30, 8, 0.5, 0.15, -2);
  if (near(x, z, 60)) { A.spName(x, y + 3.2, z, K); A.sfx.roar(); A.noise(0.4, 0.2, 700); }
  if (isMe(p)) banner('🔥 Saiyan Instinct: né ' + Math.round(K.dodge * 100) + '% đòn, giảm ' + Math.round(K.red * 100) + '% sát thương, miễn khống chế ' + d + ' giây', K.ui, 2.2);
}
/* ---- Z: Khỉ Đột Khổng Lồ (mô hình ape.js, tin 'poss' fm 'ape') – Q chưởng từ miệng · E nhảy đấm sập đất · C Cuồng Nộ Nguyên Thủy */
const AP = { gd: '#ffc020', gd2: '#fff08a', gd3: '#ff9d12', dust: '#8a7a6a', bolt: [['#7a4a00', 1.7, 0.5], ['#ffc020', 0.9, 1], ['#fffbe0', 0.24, 1]] }; // vàng · vàng nhạt · vàng đậm
const _am = new THREE.Vector3();
const apeMouth = (p) => { const o = p.fighter.apeMouth; if (o) { o.getWorldPosition(_am); return [_am.x, _am.y, _am.z]; } const P = posOf(p); return [P.x + Math.sin(yawOf(p)), (P.y || 0) + 4.3, P.z + Math.cos(yawOf(p))]; };
// há miệng sec giây (k: độ mở thêm), rung theo tiếng gầm
function apeJawOpen(p, sec, k = 0.4) {
  const f = p.fighter, jaw = f.apeJaw; if (!jaw) return; const tok = f.apeJawTok = {};
  A.addFx(new THREE.Group(), sec, (u) => { if (f.apeJawTok !== tok) return; const e = Math.min(1, u * sec / 0.15, (1 - u) * sec / 0.2); jaw.rotation.x = f.apeJaw0 + (k + Math.sin(u * sec * 50) * 0.05) * e; });
}
function apeOnFx(m, p, f) { // thân phình to dần thành khỉ
  const g = g0(), P = posOf(p), s1 = f.group.scale.x, T = SPS.gokussj4.z.charge / 1000;
  A.addFx(new THREE.Group(), T, (u) => { const k = Math.min(1, u * 1.15), e = k * k * (3 - 2 * k); f.group.scale.setScalar(s1 * (0.36 + 0.64 * e + Math.sin(u * 40) * 0.02 * (1 - e))); if (u >= 1) f.group.scale.setScalar(s1); });
  A.burst(P.x, (P.y || 0) + 1.4, P.z, AP.gd, 34, 8, 0.7, 0.18, 0);
  if (p !== g.me) return;
  const L = g.L; L.spCd = L.rCd = L.cCd = 0; L.spCh = L.rCh = 0; L.buffT = m.d; L.buffK = { atk: m.atk, spd: 0 }; L.kmT = 0;
  A.updateHud(); banner('🦍 KHỈ ĐỘT KHỔNG LỒ ' + m.d + ' giây: Q / E / C là chiêu mới', AP.gd2, 3);
}
function apeFormFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, d = m.d;
  p.fighter.playAnim('roarup', d + 0.7); apeJawOpen(p, d + 0.6, 0.35);
  // cột khí vàng bốc lên lúc phình to
  const mt = [basic(AP.gd, 0.35, ADD2), basic(AP.gd2, 0.25, ADD2)], col = new THREE.Group(); mt.forEach((q, i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.4 - i * 0.9, 3 - i * 0.9, 13, 26, 1, true), q); c.position.y = 6.5; col.add(c); });
  A.addFx(col, d + 0.35, (u) => { col.position.set(x, y, z); col.rotation.y = u * 7; col.scale.set(0.5 + u * 0.6, Math.min(1, u * 3), 0.5 + u * 0.6); mt.forEach((q, i) => { q.opacity = (0.35 - i * 0.1) * (u > 0.7 ? (1 - u) / 0.3 : 1); }); });
  for (let i = 0; i < 6; i++) A.later((i * d) / 6, () => { A.groundRing(x, y, z, i % 2 ? AP.gd2 : AP.gd, 2 + i * 0.8, 0.4); A.burst(x + (Math.random() - 0.5) * 3, y + 0.2, z + (Math.random() - 0.5) * 3, AP.dust, 8, 5, 0.9, 0.24, -3); });
  if (near(x, z, 80)) { A.spName(x, y + 6.4, z, K); A.tone(55, d + 0.4, 'sawtooth', 0.16, 160); }
  A.later(d, () => { groundCrack(x, y, z, m.r * 0.6, AP.gd); A.groundRing(x, y, z, AP.gd, m.r, 0.6); A.groundRing(x, y, z, '#ffffff', m.r * 0.7, 0.45); A.burst(x, y + 0.3, z, AP.dust, 34, 11, 0.8, 0.26, 8); if (near(x, z, 90)) { A.sfx.roar(); A.sfx.smash(); A.sfx.boom(0.8); A.noise(0.9, 0.35, 380); } shakeNear(x, z, 45, 0.9); });
}
// Q: cầu lửa vàng tụ trong miệng rồi phun thành luồng chưởng xoay theo hướng nhìn
function apeBeamFx(m, p, K) {
  const g = g0(), c = m.c, T = m.dur, at = () => apeMouth(p);
  p.fighter.playAnim('apebeam', c + T + 0.15); apeJawOpen(p, c + T + 0.1, 0.45);
  const orb = new THREE.Group(), o1 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), basic('#fffbe0', 0.98)), o2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 18, 14), basic(AP.gd, 0.55, ADD)); orb.add(o1, o2);
  A.addFx(orb, c + T, (u) => { const t = u * (c + T), q = at(), k = Math.min(1, t / c); orb.visible = p.alive; orb.position.set(q[0], q[1], q[2]); orb.scale.setScalar((0.25 + k * 0.95) * (1 + Math.sin(t * 50) * 0.08)); });
  gatherTo(at, c, AP.gd2, 26);
  if (near(m.x, m.z, 70)) { A.spName(m.x, (m.y || 0) + 6.2, m.z, K); A.tone(80, c + 0.1, 'sawtooth', 0.12, 420); }
  A.later(c, () => {
    if (!p.alive) return;
    const grp = new THREE.Group(), geo = (r0, r1) => new THREE.CylinderGeometry(r1, r0, 1, 22, 1, true).translate(0, 0.5, 0), W = K.w * 0.62; // +y: từ miệng ra xa, càng xa càng to
    const ly = [[0.32, W * 0.55, '#fffbe0', 0.98, 0], [0.55, W * 0.85, '#ffd23a', 0.8, 0], [0.85, W * 1.2, AP.gd, 0.42, 1]].map(([a, b, col, o, add]) => { const q = new THREE.Mesh(geo(a, b), basic(col, o, { side: THREE.DoubleSide, ...(add ? { blending: THREE.AdditiveBlending } : {}) })); grp.add(q); return [q.material, o]; });
    const end = new THREE.Mesh(new THREE.SphereGeometry(W * 1.35, 22, 16), basic(AP.gd3, 0.6, ADD)); g.scene.add(end);
    const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(); let nx = 0;
    A.addFx(grp, T + 0.2, (u) => {
      const t = u * (T + 0.2), q = at(), P = posOf(p), yw = p === g.me ? g.L.yaw : yawOf(p), len = S.lineLen(g.map, P.x, P.z, yw, K.len), ex = P.x + Math.sin(yw) * len, ez = P.z + Math.cos(yw) * len, ey = (P.y || 0) + 0.9, k = Math.min(1, t / 0.12), f = t > T ? Math.max(0, 1 - (t - T) / 0.2) : 1;
      const on = p.alive && u < 1; grp.visible = end.visible = on; if (u >= 1) { g.scene.remove(end); return; } if (!on) return;
      dir.set(ex - q[0], ey - q[1], ez - q[2]); const l = dir.length() * k; dir.normalize();
      grp.position.set(q[0], q[1], q[2]); grp.quaternion.setFromUnitVectors(up, dir); const w = (0.9 + Math.sin(t * 60) * 0.1) * (0.25 + 0.75 * f); grp.scale.set(w, l, w); for (const [mm, o] of ly) mm.opacity = o * f;
      end.position.set(q[0] + dir.x * l, q[1] + dir.y * l, q[2] + dir.z * l); end.scale.setScalar(f * (0.9 + Math.sin(t * 45) * 0.15));
      if (t >= nx && t < T) { nx = t + 0.05; for (let i = 0; i < 3; i++) { const r = 2 + Math.random() * (len - 2), gx = P.x + Math.sin(yw) * r, gz = P.z + Math.cos(yw) * r; A.burst(gx + (Math.random() - 0.5) * K.w * 1.6, (P.y || 0) + 0.2, gz + (Math.random() - 0.5) * K.w * 1.6, i ? AP.gd3 : AP.dust, 4, 6, 0.55, 0.2, 5); } A.burst(end.position.x, end.position.y, end.position.z, AP.gd2, 6, 10, 0.4, 0.2, 2); A.groundRing(ex, P.y || 0, ez, AP.gd, 4, 0.35); shakeNear(P.x, P.z, 40, 0.35); }
    });
    if (near(m.x, m.z, 80)) { A.sfx.roar(); A.sfx.boom(0.9); A.noise(T, 0.35, 520); A.tone(70, T, 'sawtooth', 0.14, 60); }
    A.later(T * 0.9, () => { const e = end.position; redBlast(e.x, (posOf(p).y || 0), e.z, 4.5, false, AP.gd); });
  });
}
// E: bay vòng cung tới mục tiêu rồi đấm sập đất
function apeSlamFx(m, p, K) {
  const d = m.d, x0 = m.x, z0 = m.z, y0 = m.y || 0, H = 4.2; p.yaw = m.yaw; if (isMe(p)) { const L = g0().L; L.yaw = m.yaw; L.chargeT = Math.max(L.chargeT || 0, d + 0.3); }
  p.fighter.playAnim('jumpslash', d + 0.45); apeJawOpen(p, d + 0.4, 0.25);
  A.addFx(new THREE.Group(), d, (u) => { p.fighter.group.position.y = (posOf(p).y || 0) + (u < 1 ? Math.sin(Math.PI * u) * H : 0); });
  A.burst(x0, y0 + 0.2, z0, AP.dust, 26, 8, 0.7, 0.24, 7); groundCrack(x0, y0, z0, 2.4, AP.gd3); A.warnDisk && A.warnDisk(m.x2, m.z2, K.rad, d, K.c);
  if (near(x0, z0, 70)) { A.spName(x0, y0 + 6.2, z0, K); A.sfx.roar(); A.sfx.jump && A.sfx.jump(); A.noise(d, 0.12, 500); }
  A.later(d, () => {
    if (!p.alive) return;
    const x = m.x2 + Math.sin(m.yaw) * 1.5, z = m.z2 + Math.cos(m.yaw) * 1.5, y = yAt(m.x2, m.z2);
    groundCrack(x, y, z, m.rad * 0.62, AP.gd); groundCrack(x, y, z, m.rad * 0.35, AP.gd2); redBlast(x, y, z, m.rad * 0.6, false, AP.gd);
    for (let i = 0; i < 4; i++) A.later(i * 0.06, () => A.groundRing(x, y, z, i % 2 ? '#ffffff' : AP.gd, m.rad * (0.45 + i * 0.18), 0.5));
    // tảng đá bật lên quanh hố
    const grp = new THREE.Group(), geo = new THREE.DodecahedronGeometry(0.5, 0), mt = new THREE.MeshLambertMaterial({ color: '#7a6a5a' }), st = [];
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + Math.random() * 0.3, r = 1.5 + Math.random() * m.rad * 0.55, q = new THREE.Mesh(geo, mt); q.scale.setScalar(0.5 + Math.random()); grp.add(q); st.push([q, x + Math.sin(a) * r, z + Math.cos(a) * r, 5 + Math.random() * 6, a]); }
    A.addFx(grp, 1.1, (u) => { const t = u * 1.1; for (const [q, px, pz, v, a] of st) { q.position.set(px + Math.sin(a) * t * 3, Math.max(y - 0.6, y + v * t - 11 * t * t), pz + Math.cos(a) * t * 3); q.rotation.set(t * 5 + a, t * 4, a); } if (u >= 1) { geo.dispose(); mt.dispose(); } });
    A.burst(x, y + 0.4, z, AP.dust, 46, 13, 0.9, 0.28, 9); if (near(x, z, 90)) { A.sfx.smash(); A.sfx.boom(1); A.noise(0.7, 0.4, 320); } shakeNear(x, z, 45, 1);
  });
}
// C: gầm – hào quang vàng rực bọc kín cơ thể
function apeRoarFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, d = m.d, g = g0(), tok = p.apeRage = {}, live = () => p.apeRage === tok && p.alive && !!p.baseProfile;
  p.fighter.playAnim('roarup', 1.3); apeJawOpen(p, 1.25, 0.45);
  const prof = [[0.5, 0], [1.05, 0.35], [1.32, 1.1], [1.25, 2.1], [0.95, 3.2], [0.5, 4.3], [0.05, 5.1]].map(([a, b]) => new THREE.Vector2(a * 1.5, b * 1.18)), geo = new THREE.LatheGeometry(prof, 24), aura = new THREE.Group(), m1 = basic(AP.gd, 0.3, ADD2), m2 = basic(AP.gd3, 0.16, ADD2);
  aura.add(new THREE.Mesh(geo, m1), new THREE.Mesh(geo, m2)); aura.children[1].scale.set(1.2, 0.9, 1.2); let nx = 0;
  A.addFx(aura, d, (u) => { const P = posOf(p), t = u * d, f = Math.min(1, t / 0.2) * (u > 0.9 ? (1 - u) / 0.1 : 1); aura.visible = live(); aura.position.set(P.x, (P.y || 0) - 0.05, P.z); aura.scale.set(1 + Math.sin(t * 17) * 0.05, 1 + Math.sin(t * 11) * 0.07, 1 + Math.sin(t * 17) * 0.05); aura.rotation.y = t * 3; m1.opacity = 0.3 * f; m2.opacity = 0.16 * f;
    if (aura.visible && t >= nx) { nx = t + 0.03; const a = Math.random() * 6.28; A.burst(P.x + Math.sin(a) * 1.7, (P.y || 0) + Math.random() * 4, P.z + Math.cos(a) * 1.7, Math.random() < 0.6 ? AP.gd : AP.gd2, 2, 1.4, 0.7, 0.22, -4); if (Math.random() < 0.25) { const b = a + 1.4; redBolt([P.x + Math.sin(a) * 1.5, (P.y || 0) + 0.6 + Math.random() * 3.4, P.z + Math.cos(a) * 1.5], [P.x + Math.sin(b) * 1.8, (P.y || 0) + 0.6 + Math.random() * 3.6, P.z + Math.cos(b) * 1.8], 0.09, 0.2, 1, AP.bolt); } } });
  for (let i = 0; i < 4; i++) A.later(i * 0.16, () => { A.groundRing(x, y, z, i % 2 ? '#ffffff' : AP.gd, m.r * (0.5 + i * 0.17), 0.5); const q = apeMouth(p); shockRing(q[0], q[1], q[2], yawOf(p), 0.8 + i * 0.3, i % 2 ? AP.gd2 : AP.gd, 0.4); });
  groundCrack(x, y, z, 4, AP.gd); A.burst(x, y + 0.3, z, AP.dust, 28, 9, 0.8, 0.24, 7); shakeNear(x, z, 40, 0.8);
  if (near(x, z, 80)) { A.spName(x, y + 6.4, z, K); A.sfx.roar(); A.noise(1, 0.35, 420); A.tone(60, 1.1, 'sawtooth', 0.16, 50); }
  if (isMe(p)) { const L = g.L; L.powT = d; L.powA = K.atk; L.stunT = L.freezeT = L.rootT = L.slowT = 0; banner('🦍 CUỒNG NỘ NGUYÊN THỦY: +30% tấn công, +30% phòng thủ, miễn khống chế ' + d + ' giây', K.ui, 2.4); }
}
/* ------------------------------------------------------------ Jiren */
const JR = { rd: '#ff2a2a', rd2: '#ff7a5a', pale: '#ffd8d0', dk: '#5a0610' };
// vị trí nắm đấm phải đưa ra trước mặt
const jirenFist = (p, yw) => { const P = posOf(p); return [P.x + Math.sin(yw) * 0.85 - Math.cos(yw) * 0.26, (P.y || 0) + 1.55, P.z + Math.cos(yw) * 0.85 + Math.sin(yw) * 0.26]; };
function jirenOrb(at, sec, r, k0 = 0.2) { // k0: cỡ lúc đầu so với r
  const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff0ec' }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), basic(JR.rd, 0.6)), halo = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 10), basic(JR.rd2, 0.22, ADD2));
  g.add(core, glow, halo); g.position.set(...at());
  A.addFx(g, sec, (u) => { g.position.set(...at()); g.scale.setScalar(r * (k0 + (1 - k0) * u) * (1 + Math.sin(u * 60) * 0.06)); });
}
// Q Power Impact: gom khí ở nắm đấm rồi đấm ra – luồng khí đỏ trắng hình nón quét K.len m
function powerImpactFx(m, p, K) {
  const yw = m.yaw, d = m.d, sx = Math.sin(yw), sz = Math.cos(yw), fist = () => jirenFist(p, yw);
  jirenOrb(fist, d, 0.22); gatherTo(fist, d, JR.rd2, 10);
  if (near(m.x, m.z)) A.tone(70, d + 0.1, 'sawtooth', 0.1, 200);
  A.later(d, () => {
    const P = posOf(p), y = P.y || 0, fx = P.x + sx * 1.6, fz = P.z + sz * 1.6;
    impactStar(fx, y + 1.5, fz, yw, 1.7); A.boom(fx, y + 1.5, fz, 1.3, JR.rd, 0);
    shockWave(P.x, y, P.z, yw, m.len, 1.35, JR.rd, JR.pale, 0.55); shockWave(P.x, y, P.z, yw, m.len * 0.7, 0.8, '#ffffff', JR.rd2, 0.35);
    for (let i = 1; i <= 5; i++) A.later(i * 0.04, () => { const k = (m.len * i) / 5.5; groundCrack(P.x + sx * k, y, P.z + sz * k, 1.1 + i * 0.25, JR.rd); });
    for (let i = 1; i <= 4; i++) A.later(i * 0.05, () => { const k = (m.len * i) / 4, x = P.x + sx * k, z = P.z + sz * k; shockRing(x, y + 1.3, z, yw, 0.4 + i * 0.25, i % 2 ? '#ffffff' : JR.rd, 0.25); A.burst(x, y + 0.3, z, '#8a7a6a', 6, 5, 0.6, 0.15, 8); A.burst(x, y + 1.2, z, JR.rd2, 8, 7, 0.4, 0.12, 0); });
    if (near(P.x, P.z, 70)) { A.sfx.smash(); A.sfx.boom(0.6); A.noise(0.4, 0.35, 650); }
    shakeNear(P.x, P.z, m.len + 10, 0.8);
  });
}
// E Omegaheat Magnetron lúc thả phím (phần giữ phím tích tầng: chargeKame ở main.js): quả cầu đỏ trên đầu dồn lại, tia sét và đá vụn bay lên
function omegaFx(m, p, K) {
  const d = m.d, a = new THREE.Vector3(), b = new THREE.Vector3(), lv = m.lv || 0, r = 0.42 + lv * 0.22; // lv: tầng năng lượng 0..4 (quả cầu to dần, khớp chargeKame ở main.js)
  const top = () => { const f = p.fighter; f.R.hand.getWorldPosition(a); f.L.hand.getWorldPosition(b); a.add(b).multiplyScalar(0.5); return [a.x, a.y + 0.3 + r, a.z]; };
  jirenOrb(top, d, r, 0.9); gatherTo(top, d, JR.rd2, 12 + lv * 6); bodyAura(p, d + 0.3, [JR.rd, JR.rd2, '#ffffff'], 1);
  for (let i = 1; i <= 7; i++) A.later((i * d) / 8, () => { const h = top(), P = posOf(p), an = Math.random() * 6.28; A.zigzag3(h[0], h[1], h[2], h[0] + Math.sin(an) * 2, (P.y || 0) + Math.random() * 1.5, h[2] + Math.cos(an) * 2, JR.rd); A.groundRing(P.x, P.y || 0, P.z, i % 2 ? JR.rd : '#ffffff', 1 + i * 0.35, 0.4); });
  if (near(m.x, m.z, 60)) A.tone(55, d + 0.2, 'sawtooth', 0.14, 380);
}
function omegaFireFx(m, p, K) {
  const lv = m.lv || 0, w = K.w * (1 + K.tierW * lv); p.fighter.playAnim('omegafire', 0.7);
  const x = m.x + Math.sin(m.yaw) * 1.1, y = (m.y || 0) + 1.6, z = m.z + Math.cos(m.yaw) * 1.1;
  shockRing(x, y, z, m.yaw, 1.6 + lv * 0.35, JR.rd, 0.35); A.burst(x, y, z, '#ffffff', 22 + lv * 6, 9, 0.35, 0.13, 0);
  const len = Math.hypot(m.ex - m.x, m.ez - m.z);
  for (let i = 1; i <= 6; i++) A.later(i * 0.03, () => { const k = (len * i) / 6, gx = m.x + Math.sin(m.yaw) * k, gz = m.z + Math.cos(m.yaw) * k; A.groundRing(gx, m.y || 0, gz, i % 2 ? '#ffffff' : JR.rd, w * 1.1, 0.4); A.burst(gx, (m.y || 0) + 0.3, gz, '#8a7a6a', 6 + lv * 2, 6 + lv, 0.6, 0.15, 9); });
  if (near(m.x, m.z, 70)) { A.sfx.boom(0.8); A.noise(0.5, 0.35, 500); }
  shakeNear(m.x, m.z, K.len, 0.7 + lv * 0.08);
}
// vụ nổ đỏ lớn (cuối chùm E và đòn kết Z)
function redBlast(x, y, z, r, big, col = JR.rd) { // col: màu vụ nổ (khỉ của Goku SSJ4: vàng)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 18), basic(col, 0.6, { side: THREE.DoubleSide })), core = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), basic('#fff0ec', 0.95));
  A.addFx(dome, big ? 0.95 : 0.65, (u) => { const k = 1 - Math.pow(1 - u, 3); dome.position.set(x, y + 0.6, z); dome.scale.setScalar(0.8 + r * k); dome.material.opacity = 0.62 * (1 - u); });
  A.addFx(core, big ? 0.5 : 0.35, (u) => { core.position.set(x, y + 1, z); core.scale.setScalar(0.5 + r * 0.42 * Math.sin(Math.min(1, u * 1.7) * Math.PI / 2)); core.material.opacity = 0.95 * (1 - u); });
  A.boom(x, y + 1.2, z, r * 0.55, col, 1); groundCrack(x, y, z, r, col);
  for (let i = 0; i < (big ? 5 : 3); i++) A.later(i * 0.08, () => A.groundRing(x, y, z, i % 2 ? '#ffffff' : col, r * (0.7 + i * 0.35), 0.55));
  A.burst(x, y + 1, z, col, big ? 70 : 40, big ? 16 : 12, 0.8, 0.22, 2); A.burst(x, y + 1, z, '#ffffff', big ? 36 : 20, 12, 0.45, 0.14, 0); A.burst(x, y + 0.4, z, '#8a7a6a', big ? 40 : 22, 10, 0.9, 0.2, 9);
  if (near(x, z, 90)) { A.sfx.boom(1); A.sfx.smash(); A.noise(big ? 0.9 : 0.55, 0.4, 330); }
  shakeNear(x, z, big ? 40 : 28, big ? 1.1 : 0.7);
}
// C Ki Khí Tuyệt Đối: khí đỏ bùng nổ đẩy lùi xung quanh, lớp năng lượng bọc người trong m.d giây
function jirenKiFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, d = m.d;
  p.fighter.playAnim('scream', 0.7);
  const wave = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 16), basic(JR.rd, 0.4, { side: THREE.DoubleSide }));
  A.addFx(wave, 0.45, (u) => { const P = posOf(p), k = 1 - Math.pow(1 - u, 3); wave.position.set(P.x, (P.y || 0) + 1, P.z); wave.scale.setScalar(0.6 + k * m.r); wave.material.opacity = 0.4 * (1 - u); });
  for (let i = 0; i < 3; i++) A.later(i * 0.08, () => A.groundRing(x, y, z, i % 2 ? '#ffffff' : JR.rd, m.r * (0.75 + i * 0.2), 0.45));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16), basic(JR.rd, 0.18)), rim = new THREE.Mesh(new THREE.SphereGeometry(1.14, 14, 10), basic(JR.pale, 0.12, { ...ADD, wireframe: true })); shell.add(rim); shell.scale.set(0.9, 1.25, 0.9);
  A.addFx(shell, d, (u) => { const P = posOf(p); shell.visible = p.alive && p.fighter.group.visible; shell.position.set(P.x, (P.y || 0) + 1.15, P.z); rim.rotation.y = u * d * 1.2; shell.material.opacity = (0.15 + Math.sin(u * d * 10) * 0.04) * (u > 0.9 ? (1 - u) * 10 : 1); });
  const gen = p.armorGen = (p.armorGen || 0) + 1; p.armor = m.a || 0; p.armorEnd = tNow() / 1000 + d; if (m.a) armorShell(p, d, JR.dk, JR.rd2, gen);
  const prof = [[0.35, 0], [0.75, 0.3], [0.95, 0.95], [0.86, 1.7], [0.6, 2.5], [0.28, 3.1], [0.03, 3.6]].map(([a, b]) => new THREE.Vector2(a, b));
  const geo = new THREE.LatheGeometry(prof, 22), flame = new THREE.Group(), m1 = basic(JR.rd, 0.24, ADD2), m2 = basic(JR.rd2, 0.15, ADD2);
  flame.add(new THREE.Mesh(geo, m1), new THREE.Mesh(geo, m2)); flame.children[1].scale.set(1.22, 0.84, 1.22);
  A.addFx(flame, d, (u) => { const P = posOf(p), t = u * d, f = u > 0.9 ? (1 - u) / 0.1 : 1; flame.visible = p.alive && p.fighter.group.visible; flame.position.set(P.x, (P.y || 0) - 0.05, P.z); flame.scale.set(1 + Math.sin(t * 19) * 0.06, 1 + Math.sin(t * 12) * 0.08, 1 + Math.sin(t * 19) * 0.06); flame.rotation.y = t * 3.4; m1.opacity = 0.24 * f; m2.opacity = 0.15 * f;
    if (Math.random() < 0.35 * f) A.burst(P.x + (Math.random() - 0.5) * 2.2, (P.y || 0) + 0.1, P.z + (Math.random() - 0.5) * 2.2, Math.random() < 0.5 ? '#8a7a6a' : JR.rd, 1, 0.8, 0.8, 0.14, -4); });
  groundCrack(x, y, z, 3, JR.rd);
  bodyAura(p, d, [JR.rd, JR.rd2], 0.7);
  A.burst(x, y + 0.2, z, '#8a7a6a', 22, 8, 0.7, 0.16, 9); A.burst(x, y + 1.2, z, JR.rd2, 26, 8, 0.5, 0.13, 0);
  if (near(x, z, 60)) { A.sfx.roar(); A.noise(0.5, 0.3, 500); }
  shakeNear(x, z, m.r + 10, 0.45);
  if (isMe(p)) banner('🛡️ Full Power: giáp năng lượng, giảm ' + Math.round(K.red * 100) + '% sát thương, miễn khống chế ' + d + ' giây', K.ui, 2);
}
// Z Power Rush: bùng nổ khí đỏ, rồi các đòn 'jrhit' (dịch chuyển do server kéo bằng tin yank), gồng 'jrwind' và cú đấm khổng lồ 'jrfin'
function rushStartFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z;
  p.fighter.playAnim('scream', 0.25); bodyAura(p, m.d + 0.6, [JR.rd, JR.rd2, '#ffffff'], 0.9);
  A.groundRing(x, y, z, JR.rd, 4, 0.5); A.burst(x, y + 1, z, JR.rd, 30, 9, 0.5, 0.16, 0); groundCrack(x, y, z, 2, JR.rd);
  if (near(x, z, 60)) { A.spName(x, y + 3.2, z, K); A.sfx.roar(); }
  shakeNear(x, z, 14, 0.4);
}
function rushHitFx(m, p, K) {
  if (isMe(p)) { const L = g0().L; L.yaw = m.yaw; }
  p.yaw = m.yaw;
  A.afterimage(p, m.x, m.y || 0, m.z, m.yaw, JR.rd);
  p.fighter.playAnim(['punchR', 'kick', 'punchL', 'highkick', 'dashpunch'][m.i % 5], 0.15);
  const ty = (m.ty || 0) + 0.8 + (m.i % 3) * 0.35, hx = (m.tx + m.x2) / 2, hz = (m.tz + m.z2) / 2;
  impactStar(hx, ty, hz, m.yaw, 0.85); A.crescent(m.x2, m.ty || 0, m.z2, m.yaw, m.i % 2 ? JR.rd : '#ffffff', 2.2, 140, (m.i % 2 ? 1 : -1) * 0.7, 0.18, 1.2);
  A.burst(hx, ty, hz, '#ffffff', 8, 8, 0.25, 0.09, 0); A.burst(hx, ty, hz, JR.rd2, 10, 6, 0.35, 0.11, 2);
  A.zigzag3(m.x, (m.y || 0) + 1, m.z, m.x2, (m.ty || 0) + 1, m.z2, JR.rd, 0.12);
  if (near(m.tx, m.tz, 60)) { A.sfx.swing(); A.noise(0.06, 0.3, 1500); if (m.i % 3 === 0) A.sfx.blink(); }
  shakeNear(m.tx, m.tz, 12, 0.22);
}
function rushWindFx(m, p, K) {
  if (isMe(p)) g0().L.yaw = m.yaw;
  p.yaw = m.yaw;
  A.afterimage(p, m.x, m.y || 0, m.z, m.yaw, JR.rd);
  p.fighter.playAnim('superpunch', m.d + 0.3);
  const fist = () => jirenFist(p, m.yaw);
  jirenOrb(fist, m.d, 0.75); gatherTo(fist, m.d, JR.rd2, 18);
  if (near(m.tx, m.tz, 60)) A.tone(55, m.d, 'sawtooth', 0.14, 260);
}
function rushFinFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, yw = m.yaw, r = m.r;
  impactStar(x, y + 1.6, z, yw, 3.2); shockWave(x - Math.sin(yw) * 1.5, y, z - Math.cos(yw) * 1.5, yw, r + 4, 2, JR.rd, JR.pale, 0.55);
  redBlast(x, y, z, r, true);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.4, 22, 24, 1, true), basic(JR.rd, 0.5, ADD2));
  A.addFx(pillar, 0.8, (u) => { pillar.position.set(x, y + 11, z); pillar.scale.set(1 + u * r * 0.35, 1, 1 + u * r * 0.35); pillar.material.opacity = 0.5 * (1 - u); });
  for (let i = 0; i < 6; i++) A.later(0.12 + i * 0.06, () => { const a = i / 6 * 6.28 + yw, k = r * 0.75; redBlast(x + Math.sin(a) * k, y, z + Math.cos(a) * k, r * 0.28, false); });
}
/* ------------------------------------------------------------ Broly */
const BR = { gn: '#5aff3a', gn2: '#d8ffb0', mid: '#2ec81e', core: '#f4fff0' };
// Q Gigantic Rampage: khí xanh bùng lên, lao tới (mình tự lướt), đấm liên hoàn trái phải rồi giáng quyền xuống đất làm nát mặt đất
function rampageFx(m, p, K) {
  const yw = m.yaw, d = m.d, len = m.len, sx = Math.sin(yw), sz = Math.cos(yw), y = m.y || 0, total = d + m.n * m.ev + m.wind;
  if (isMe(p)) { const L = g0().L; if (len > 0.1) { L.dashT = d; L.dvx = (sx * len) / d; L.dvz = (sz * len) / d; } L.chargeT = total; L.yaw = p.yaw = yw; A.sendState(true); }
  const ex = m.x + sx * len, ez = m.z + sz * len, cx = m.x + sx * (len + K.reach), cz = m.z + sz * (len + K.reach);
  A.groundRing(m.x, y, m.z, BR.gn, 3.5, 0.4); A.burst(m.x, y + 1, m.z, BR.gn, 30, 9, 0.5, 0.16, 0); groundCrack(m.x, y, m.z, 1.8, BR.gn);
  for (let i = 0; i < 4; i++) A.later((i * d) / 4, () => { const P = posOf(p); A.afterimage(p, P.x, P.y || 0, P.z, yw, BR.gn); A.burst(P.x, (P.y || 0) + 0.15, P.z, '#b8a888', 4, 3, 0.4, 0.14, 4); });
  bodyAura(p, total + 0.4, [BR.gn, BR.gn2, '#ffffff'], 1);
  if (near(m.x, m.z, 60)) { A.sfx.roar(); A.sfx.dash(); A.tone(100, total, 'sawtooth', 0.08, 260); }
  for (let i = 0; i < m.n; i++) A.later(d + i * m.ev, () => {
    p.fighter.playAnim(i % 2 ? 'punchL' : 'punchR', 0.16);
    const side = (i % 2 ? 1 : -1) * 0.45, hx = cx + sz * side, hz = cz - sx * side, hy = y + 1 + (i % 3) * 0.4;
    impactStar(hx, hy, hz, yw, 1.05); shockRing(hx, hy, hz, yw, 0.8, i % 2 ? '#ffffff' : BR.gn, 0.2);
    A.burst(hx, hy, hz, BR.gn, 12, 8, 0.35, 0.13, 2); A.burst(hx, hy, hz, '#ffffff', 8, 7, 0.25, 0.09, 0);
    if (near(cx, cz, 60)) { A.sfx.swing(); A.noise(0.07, 0.32, 900); }
    shakeNear(cx, cz, 14, 0.3);
  });
  A.later(d + m.n * m.ev, () => { p.fighter.playAnim('smash', m.wind + 0.35); const h = () => { const P = posOf(p); return [P.x + sx * 0.3, (P.y || 0) + 2.3, P.z + sz * 0.3]; }; gatherTo(h, m.wind, BR.gn, 14); });
  A.later(total, () => {
    impactStar(cx, y + 0.7, cz, yw, 2.4); greenBlast(cx, y, cz, K.boomR);
    A.burst(cx, y + 0.3, cz, '#8a7a6a', 46, 11, 1, 0.24, 11); // đất đá văng tung
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, r = K.boomR * 0.6, rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + Math.random() * 0.22), toon('#8a7a66')); A.addFx(rock, 0.75, (u) => { rock.position.set(cx + Math.sin(a) * r * (0.3 + u), y + Math.sin(u * Math.PI) * (1.6 + (i % 3) * 0.6), cz + Math.cos(a) * r * (0.3 + u)); rock.rotation.set(u * 9, a, u * 7); }); }
  });
}
// vụ nổ khí xanh lục (đòn kết Q và Eraser Nova)
function greenBlast(x, y, z, r, big) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 18), basic('#3ad82a', 0.58, { side: THREE.DoubleSide })), core = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), basic('#f4fff0', 0.95));
  A.addFx(dome, big ? 0.95 : 0.6, (u) => { const k = 1 - Math.pow(1 - u, 3); dome.position.set(x, y + 0.5, z); dome.scale.setScalar(0.8 + r * k); dome.material.opacity = 0.58 * (1 - u); });
  A.addFx(core, big ? 0.5 : 0.32, (u) => { core.position.set(x, y + 0.9, z); core.scale.setScalar(0.5 + r * 0.45 * Math.sin(Math.min(1, u * 1.7) * Math.PI / 2)); core.material.opacity = 0.95 * (1 - u); });
  A.boom(x, y + 1.1, z, r * 0.55, BR.gn, 1); groundCrack(x, y, z, r, BR.gn);
  for (let i = 0; i < (big ? 5 : 3); i++) A.later(i * 0.08, () => A.groundRing(x, y, z, i % 2 ? '#ffffff' : BR.gn, r * (0.6 + i * 0.3), 0.55));
  A.burst(x, y + 1, z, BR.gn, big ? 70 : 34, big ? 16 : 11, 0.75, 0.22, 2); A.burst(x, y + 1, z, '#ffffff', big ? 34 : 18, 11, 0.45, 0.14, 0); A.burst(x, y + 0.4, z, '#8a7a6a', big ? 40 : 20, 10, 0.9, 0.2, 9);
  if (near(x, z, 90)) { A.sfx.boom(1); A.sfx.smash(); A.noise(big ? 0.9 : 0.5, 0.4, 340); }
  shakeNear(x, z, big ? 40 : 26, big ? 1.1 : 0.75);
}
// quả cầu Eraser Cannon: lõi trắng xanh, vỏ xanh lục, quầng sáng
function eraserBall() {
  const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), new THREE.MeshBasicMaterial({ color: BR.core }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), basic('#2ec81e', 0.6)), halo = new THREE.Mesh(new THREE.SphereGeometry(1.35, 18, 12), basic(BR.gn, 0.22, ADD2));
  g.add(core, glow, halo); g.userData.pulse = (t) => { glow.scale.setScalar(1 + Math.sin(t * 30) * 0.06); halo.scale.setScalar(1 + Math.sin(t * 13) * 0.08); };
  return g;
}
// tia sáng nhỏ hút về một điểm đang di chuyển (tụ năng lượng)
function gatherTo(at, sec, col, n) {
  for (let i = 0; i < n; i++) A.later((i / n) * sec * 0.8, () => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), basic(col, 0.9, ADD)), a = Math.random() * 6.28, e = Math.random() * 1.6 - 0.8, r = 1.2 + Math.random() * 0.8, o = [Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r];
    A.addFx(s, 0.3, (u) => { const P = at(), k = 1 - u * u; s.position.set(P[0] + o[0] * k, P[1] + o[1] * k, P[2] + o[2] * k); });
  });
}
// E Eraser Nova: giơ tay phải, quả cầu xanh trên đầu phình to khổng lồ (tin 'brthrow' ném đi)
const novaTop = (p) => { const f = p.fighter, v = new THREE.Vector3(); f.R.hand.getWorldPosition(v); return [v.x, v.y + 1.35, v.z]; };
function novaChargeFx(m, p, K) {
  const d = m.d, at = () => novaTop(p), ball = eraserBall(); ball.position.set(...at()); ball.scale.setScalar(0.1);
  A.addFx(ball, d, (u) => { ball.position.set(...at()); ball.scale.setScalar(0.2 + 1.35 * u * (1 + Math.sin(u * 50) * 0.04)); ball.userData.pulse(u * d); });
  gatherTo(at, d, BR.gn, 40); bodyAura(p, d + 0.2, [BR.gn, BR.gn2, '#ffffff'], 1);
  for (let i = 1; i <= 7; i++) A.later((i * d) / 8, () => { const h = at(), P = posOf(p), an = Math.random() * 6.28; A.zigzag3(h[0], h[1], h[2], h[0] + Math.sin(an) * 2.5, (P.y || 0) + Math.random() * 2, h[2] + Math.cos(an) * 2.5, BR.gn); A.groundRing(P.x, P.y || 0, P.z, i % 2 ? BR.gn : '#ffffff', 1 + i * 0.4, 0.4); A.burst(P.x + (Math.random() - 0.5) * 4, (P.y || 0) + 0.1, P.z + (Math.random() - 0.5) * 4, '#8a7a6a', 3, 1, 0.9, 0.16, -4); });
  if (near(m.x, m.z, 70)) { A.sfx.roar(); A.tone(50, d + 0.2, 'sawtooth', 0.15, 340); }
  shakeNear(m.x, m.z, 18, 0.35);
}
function novaThrowFx(m, p, K) {
  const s = novaTop(p), tx = m.tx, ty = m.ty, tz = m.tz, d = m.d, ball = eraserBall();
  p.fighter.playAnim('throw', 0.5);
  A.addFx(ball, d, (u) => { const k = u * u * 0.55 + u * 0.45, x = s[0] + (tx - s[0]) * k, z = s[2] + (tz - s[2]) * k, y = s[1] + (ty + 0.9 - s[1]) * k + Math.sin(Math.PI * k) * 2.2;
    ball.position.set(x, y, z); ball.scale.setScalar(1.55 * (1 + u * 0.15)); ball.userData.pulse(u * d * 2); A.burst(x, y, z, Math.random() < 0.5 ? BR.gn : BR.gn2, 3, 2, 0.45, 0.2, 0); });
  A.groundRing(tx, ty, tz, BR.gn, m.r, d); A.groundRing(tx, ty, tz, '#ffffff', m.r * 0.6, d);
  if (near(m.x, m.z, 70)) { A.sfx.boom(0.5); A.noise(d, 0.25, 700); }
  A.later(d, () => {
    greenBlast(tx, ty, tz, m.r, true);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.5, 20, 24, 1, true), basic(BR.gn, 0.45, ADD2));
    A.addFx(pillar, 0.8, (u) => { pillar.position.set(tx, ty + 10, tz); pillar.scale.set(1 + u * m.r * 0.35, 1, 1 + u * m.r * 0.35); pillar.material.opacity = 0.45 * (1 - u); });
  });
}
// C Legendary Defense: gầm lên – sóng khí xanh toả vòng đẩy lùi, đá vụn bắn lên, lớp khí xanh bao quanh người trong m.d giây
function brolyRoarFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, d = m.d;
  p.fighter.playAnim('scream', 0.8);
  for (let i = 0; i < 3; i++) A.later(0.06 + i * 0.1, () => {
    const P = posOf(p), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 44), basic(i % 2 ? '#ffffff' : BR.gn, 0.85, ADD)); ring.rotation.x = Math.PI / 2;
    A.addFx(ring, 0.45, (u) => { ring.position.set(P.x, (P.y || 0) + 1.1 - u * 0.6, P.z); ring.scale.setScalar(0.4 + u * m.r); ring.material.opacity = 0.85 * (1 - u); });
    A.groundRing(P.x, P.y || 0, P.z, i % 2 ? '#ffffff' : BR.gn, m.r * (0.7 + i * 0.2), 0.5);
  });
  const wave = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 14), basic(BR.gn, 0.3, { side: THREE.DoubleSide }));
  A.addFx(wave, 0.4, (u) => { const P = posOf(p); wave.position.set(P.x, (P.y || 0) + 1, P.z); wave.scale.set(0.5 + u * m.r, 0.4 + u * m.r * 0.45, 0.5 + u * m.r); wave.material.opacity = 0.3 * (1 - u); });
  A.burst(x, y + 0.15, z, '#8a7a6a', 20, 7, 0.7, 0.16, 9); A.burst(x, y + 1.2, z, BR.gn, 24, 6, 0.6, 0.14, 0);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.1, 22, 16), basic(BR.gn, 0.16)), wire = new THREE.Mesh(new THREE.SphereGeometry(1.13, 16, 12), basic(BR.gn2, 0.14, { ...ADD, wireframe: true })); shell.add(wire); shell.scale.set(0.85, 1.2, 0.85);
  A.addFx(shell, d, (u) => { const P = posOf(p); shell.visible = p.alive && p.fighter.group.visible; shell.position.set(P.x, (P.y || 0) + 1.1, P.z); wire.rotation.y = u * d * 1.4; shell.material.opacity = (0.13 + Math.sin(u * d * 9) * 0.04) * (u > 0.9 ? (1 - u) * 10 : 1); });
  bodyAura(p, d, [BR.gn, BR.gn2], 0.6);
  if (near(x, z, 60)) { A.sfx.roar(); A.noise(0.6, 0.28, 320); A.tone(70, 0.7, 'sawtooth', 0.12, 60); }
  shakeNear(x, z, m.r + 10, 0.5);
  if (isMe(p)) banner('🛡️ Legendary Defense: giảm ' + Math.round(K.red * 100) + '% sát thương, miễn khống chế ' + d + ' giây', K.ui, 2);
}
/* ------------------------------------------------------------ Gojo */
// C: Thuật thức thuận chuyển: Lam – đầu ngón tay loé xanh, tia chú lực bay tới điểm đặt; quả cầu Lam lõi trắng, ba vòng hồi chuyển xoay,
// luồng sáng và đá vụn bị hút xoáy vào tâm, vòng xoáy dưới đất co dần vào; cuối thời gian cầu co sập (tin 'lapseboom')
function lapseBlueFx(m, p, K) {
  const x = m.x2, y = m.y2, z = m.z2, d = m.d, dur = m.dur, R = m.rad, life = d + dur + 0.15, up = K.up, gy = y - up;
  p.fighter.playAnim('raise', d + 0.45);
  if (near(m.x, m.z, 60)) A.spName(m.x, m.y + 3.1, m.z, K);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), basic('#f0faff', 0.95, ADD));
  A.addFx(spark, d, (u) => { // tia chú lực từ đầu ngón tay bay tới điểm đặt
    const P = posOf(p), yw = yawOf(p), hx = P.x + Math.sin(yw) * 0.45, hz = P.z + Math.cos(yw) * 0.45, hy = (P.y || 0) + 2.15, k = u * u;
    spark.position.set(hx + (x - hx) * k, hy + (y - hy) * k, hz + (z - hz) * k); spark.scale.setScalar(0.7 + Math.sin(u * 40) * 0.25);
    if (Math.random() < 0.6) A.burst(spark.position.x, spark.position.y, spark.position.z, Math.random() < 0.5 ? K.c : '#ffffff', 1, 0.3, 0.25, 0.08, 0);
  });
  const grp = new THREE.Group(), orb = put(grp, new THREE.Group(), 0, up, 0); grp.position.set(x, gy, z); grp.visible = false;
  const core = put(orb, new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), new THREE.MeshBasicMaterial({ color: '#e6f6ff' })));
  const glowM = basic('#1f5cff', 0.62), glow = put(orb, new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 14), glowM)); // trộn thường (không cộng sáng) để cầu giữ màu xanh trên nền sáng
  const haloM = basic('#4a8cff', 0.24, { side: THREE.DoubleSide }), halo = put(orb, new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 14), haloM));
  const ringM = basic(K.c2, 0.85, ADD2), rings = [0, 1, 2].map((i) => put(orb, new THREE.Mesh(new THREE.TorusGeometry(0.98 + i * 0.13, 0.035, 6, 44), ringM), 0, 0, 0, i * 1.05, i * 0.6, 0));
  const gm = basic(K.c, 0.55, ADD2), gRings = [0, 1, 2].map(() => put(grp, new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 5, 48), gm), 0, 0.07, 0, Math.PI / 2));
  const disc = put(grp, new THREE.Mesh(new THREE.CircleGeometry(R, 40), basic('#0a1a4a', 0.32, { side: THREE.DoubleSide })), 0, 0.05, 0, -Math.PI / 2);
  const rnd = () => { const a = Math.random() * 6.28, e = Math.random() * 1.2 - 0.25, r = R * (0.65 + Math.random() * 0.35); return new THREE.Vector3(Math.sin(a) * Math.cos(e) * r, Math.max(0.15 - up, Math.sin(e) * r * 0.6), Math.cos(a) * Math.cos(e) * r); };
  const sm = basic('#cfeaff', 0.75, ADD), streaks = Array.from({ length: 22 }, (_, i) => ({ m: put(orb, new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.9), sm)), o: i / 22, from: rnd(), last: 0 }));
  const rockM = toon('#8a8070'), rocks = Array.from({ length: 10 }, (_, i) => ({ m: put(grp, new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.2), rockM)), o: i / 10, a: Math.random() * 6.28, r: R * (0.5 + Math.random() * 0.5) }));
  const ctr = new THREE.Vector3(x, y, z); // tâm cầu (toạ độ thế giới) cho lookAt
  A.addFx(grp, life, (u) => {
    const T = u * life, on = Math.min(1, Math.max(0, (T - d) / 0.2)), end = Math.max(0, (T - d - dur) / 0.15), s = on * (1 - end * end);
    grp.visible = T >= d;
    if (!grp.visible) return;
    core.scale.setScalar(0.4 + s * 0.6 + Math.sin(T * 50) * 0.04); glow.scale.setScalar(s * (1 + Math.sin(T * 32) * 0.08)); halo.scale.setScalar(s * (1 + Math.sin(T * 9) * 0.05));
    glowM.opacity = 0.62 * s; haloM.opacity = 0.24 * s; ringM.opacity = 0.85 * s; gm.opacity = 0.55 * s; disc.material.opacity = 0.32 * s;
    rings.forEach((r, i) => { r.rotation.x += 0.09 + i * 0.03; r.rotation.y += 0.06 - i * 0.02; r.scale.setScalar(s); });
    orb.rotation.y = T * 2.5;
    gRings.forEach((r, i) => { const k = 1 - ((T * 1.3 + i / 3) % 1); r.scale.setScalar(Math.max(0.05, R * k * s)); r.rotation.z = T * 3; }); // vòng xoáy co vào tâm
    for (const q of streaks) { // luồng sáng bị hút thẳng vào lõi
      const f = (T * 1.7 + q.o) % 1, cyc = Math.floor(T * 1.7 + q.o);
      if (cyc !== q.last) { q.last = cyc; q.from = rnd(); }
      q.m.position.copy(q.from).multiplyScalar(1 - f * f); q.m.lookAt(ctr); q.m.scale.set(1, 1, 0.4 + (1 - f) * 1.2); q.m.visible = s > 0.05 && f < 0.97;
    }
    for (const q of rocks) { // đá vụn xoáy vào tâm
      const f = (T * 0.8 + q.o) % 1, a = q.a + f * 3.2, r = q.r * (1 - f);
      q.m.position.set(Math.sin(a) * r, 0.1 + (up - 0.1) * Math.pow(f, 0.7), Math.cos(a) * r); q.m.rotation.set(T * 7 + q.o * 9, T * 5, 0); q.m.scale.setScalar(Math.max(0.05, (1 - f * 0.7) * s));
    }
    if (Math.random() < 0.5 * s) A.burst(x + (Math.random() - 0.5) * 2, y + (Math.random() - 0.5) * 2, z + (Math.random() - 0.5) * 2, Math.random() < 0.6 ? K.c : '#ffffff', 1, 0.4, 0.3, 0.09, 0);
    if (s > 0.5) shakeNear(x, z, R + 5, 0.12);
  });
  A.later(d, () => { if (near(x, z, 60)) { A.tone(70, dur, 'sine', 0.14, -30); A.noise(dur, 0.1, 220); A.sfx.blink(); } A.groundRing(x, gy, z, K.c, R, 0.45); });
}
// cầu Lam co sập: chớp trắng, nổ xanh, vòng sóng và vết nứt
function lapseBoomFx(m, K) {
  const x = m.x, y = m.y, z = m.z, r = m.r, gy = y - K.up;
  const fl = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), basic('#ffffff', 0.9, ADD));
  fl.position.set(x, y, z); A.addFx(fl, 0.35, (u) => { fl.scale.setScalar(u < 0.3 ? 0.3 + u * 6 : 2.1 * (1 - (u - 0.3) / 0.7) + 0.05); fl.material.opacity = 0.9 * (1 - u); });
  A.boom(x, y, z, r * 0.7, K.c, 1); A.groundRing(x, gy, z, '#ffffff', r + 1.5, 0.4); A.groundRing(x, gy, z, K.c, r * 2, 0.55);
  groundCrack(x, gy, z, r, K.c); A.burst(x, y, z, K.c2, 24, 7, 0.5, 0.14, 2); A.burst(x, y, z, '#ffffff', 16, 9, 0.35, 0.1, 0);
  if (near(x, z, 60)) { A.sfx.smash(); A.noise(0.35, 0.3, 500); }
  shakeNear(x, z, r + 12, 0.45);
}
function newCFx(m, p, K) {
  switch (m.k) {
    case 'lapseblue': lapseBlueFx(m, p, K); return true;
    case 'zhaki': hakiGuardFx(m, p, K); return true;
    case 'skywalk': sjSkyFx(m, p, SPS.cook.kc); return true;
    case 'zcounter': hakiCounterFx(m, p); return true;
    case 'hbroar': brolyRoarFx(m, p, K); return true;
    case 'brthrow': novaThrowFx(m, p, SPS.broly.r); return true;
    case 'jrki': jirenKiFx(m, p, K); return true;
    case 'jromega': omegaFireFx(m, p, SPS.jiren.r); return true;
    case 'jrboom': redBlast(m.x, m.y || 0, m.z, m.r, false); return true;
    case 'g4instinct': instinctFx(m, p, K); return true;
    case 'lapseboom': lapseBoomFx(m, K); return true;
    case 'hzenon': zenOnFx(m, p, K); return true;
    case 'hzenend': zenEndFx(m, p, K); return true;
    case 'hregen': regenFx(m, p, K); return true;
    case 'hregent': regenTickFx(m, p, K); return true;
    case 'hcyber': cyberEmpFx(m); return true;
    case 'hsande': sandeHit(m, p); return true;
    case 'hcannon': cannonShotFx(m, p, SPS.david.r); return true;
    case 'hhack': quickhackFx(m, p, K); return true;
    case 'hgfield': gravFieldFx(m, p, K); return true;
    case 'hsmash': dekuSmashHit(m, p); return true;
    case 'hrct': rctFx(m, p, SPS.yuta.kc); return true;
    case 'kdguard': kdGuardFx(m, p, SPS.kaido.kc); return true;
    case 'kdburst': kdBurstFx(m, p); return true;
    case 'kdhakai': kdHakaiFx(m, p, SPS.kaidodragon.r); return true;
    case 'kdscales': kdScalesFx(m, p, SPS.kaidodragon.kc); return true;
    case 'kdrefl': kdReflFx(m, p); return true;
    case 'hsguard': sukGuardFx(m, p, SPS.sukuna.kc); return true;
    case 'hgbrift': riftScytheFx(m, p, SPS.gokublack.kc); return true;
    case 'hgbcut': riftCutFx(m, p); return true;
    case 'hgward': curseWardFx(m, p, SPS.geto.kc); return true;
    case 'moonclones': moonCloneFx(m, p, SPS.moonblade.kc); return true;
    case 'mooncut': moonCutFx(m, p); return true;
    case 'hdevil': devilRegenFx(m, p, SPS.chainsaw.kc); return true;
    case 'hreiatsu': reiatsuFx(m, p, SPS.ichigo.kc); return true;
    case 'shagain': shadowAgain(m, p, SPS.jinwoo.r); return true;
    case 'aperoar': apeRoarFx(m, p, SPS.gokuape.kc); return true;
    case 'obguard': obGuardFx(m, p, SPS.obrakhan.kc); return true;
    case 'obcounter': obCounterFx(m, p, SPS.obrakhan.kc); return true;
    case 'obdoom': obDoomFx(m, p, SPS.obrakhancore.kc); return true;
    case 'hsarmor': shadowArmorFx(m, p, SPS.jinwoo.kc); return true;
    case 'sunmirror': sunMirrorFx(m, p, SPS.crowcloak.kc); return true;
    case 'smrefl': sunReflFx(m, p, SPS.crowcloak.kc); return true;
    case 'swhit': suiWheelHitFx(m, p, SPS.waterblade.r); return true;
    case 'swwind': suiWheelWindFx(m, p); return true;
    case 'swfin': suiWheelFinFx(m, p, SPS.waterblade.r); return true;
    case 'suiguard': suiGuardFx(m, p, SPS.waterblade.kc); return true;
    case 'suiburst': suiBurstFx(m, p); return true;
    case 'suicounter': suiCounterFx(m, p); return true;
    case 'raishock': raiShockFx(m, SPS.copyninja); return true;
    case 'kmopen': kamuiOpenFx(m, SPS.copyninja.r); return true;
    case 'kmgone': kamuiGoneFx(m); return true;
    case 'kmback': kamuiBackFx(m); return true;
    case 'wolfguard': wolfGuardFx(m, p, SPS.copyninja.kc); return true;
    case 'wgblock': wolfBlockFx(m, p); return true;
    case 'yclaw': rikaClawFx(m, p, false, false); return true;
    case 'yexec': rikaClawFx(m, p, true, false); return true;
  }
  return false;
}
function newZFx(m, p, K) {
  switch (m.k) {
    case 'rumble': rumbleFx(m, p, K); return true;
    case 'zenma': enmaStormFx(m, p, K); return true;
    case 'lfstar': whiteStarFx(m, p, K); return true;
    case 'gcata': cataStartFx(m, p, SPS.hulk.z); return true;
    case 'gquake': cataQuakeFx(m, p, SPS.hulk.z); return true;
    case 'sastart': saStartFx(m, p, SPS.spiderman.z); return true;
    case 'sahit': saHitFx(m, p); return true;
    case 'sawind': saWindFx(m, p); return true;
    case 'safin': saFinFx(m, p, SPS.spiderman.z); return true;
    case 'sjstart': sjStartFx(m, p, SPS.cook.z); return true;
    case 'sjhit': sjHitFx(m, p, SPS.cook.z); return true;
    case 'sjwind': sjWindFx(m, p, SPS.cook.z); return true;
    case 'sjfin': sjFinFx(m, p, SPS.cook.z); return true;
    case 'apeform': apeFormFx(m, p, SPS.gokussj4.z); return true;
    case 'obthrow': obThrowFx(m, p, SPS.obrakhan.z); return true;
    case 'obawake': obAwakeFx(m, p, SPS.obrakhan.z); return true;
    case 'jrstart': rushStartFx(m, p, K); return true;
    case 'jrhit': rushHitFx(m, p, K); return true;
    case 'jrwind': rushWindFx(m, p, K); return true;
    case 'jrfin': rushFinFx(m, p, K); return true;
    case 'selfburst': selfBurstFx(m, p, SPS.prince.z); return true;
    case 'selfboom': selfBoomFx(m, p); return true;
    case 'flamethunder': flameThunderFx(m, p, K); return true;
    case 'ftboom': ftBoomFx(m, p, K); return true;
    case 'sfstart': sunFormsStartFx(m, p, SPS.waterblade.z); return true;
    case 'sfform': sunFormFx(m, p, SPS.waterblade.z); return true;
    case 'sfwind': sunFormWindFx(m, p, SPS.waterblade.z); return true;
    case 'sffin': sunFormFinFx(m, p, SPS.waterblade.z); return true;
    case 'nrclones': nrClonesFx(m, p, SPS.foxninja.z); return true;
    case 'nrhit': nrHitFx(m, p, SPS.foxninja.z); return true;
    case 'sdgather': stormDragonFx(m, p, SPS.avenger.z); return true;
    case 'sddive': stormDiveFx(m, p); return true;
    case 'sdboom': stormBoomFx(m, p, SPS.avenger.z); return true;
    case 'sdend': if (p.sdz) p.sdz.cancel = true; return true;
    case 'cpgather': crowGatherFx(m, p, SPS.crowcloak.z); return true;
    case 'cpdash': crowDashFx(m, p, SPS.crowcloak.z); return true;
    case 'cpboom': crowBoomFx(m, p, SPS.crowcloak.z); return true;
    case 'wlrise': wolfRiseFx(m, p, SPS.copyninja.z); return true;
    case 'wldive': wolfDiveFx(m, p, SPS.copyninja.z); return true;
    case 'wlvoid': eclipseFx(m, SPS.copyninja.z); return true;
    case 'wlcrush': eclipseCrushFx(m, SPS.copyninja.z); return true;
    case 'demonking': demonKingFx(m, p, K); return true;
    case 'dkwave': dkWaveFx(m, p, K); return true;
    case 'dkheal': A.groundRing(m.x, m.y, m.z, '#6aff9a', 2.2, 0.5); A.burst(m.x, m.y + 1.2, m.z, '#6aff9a', 18, 4, 0.7, 0.14, -2); A.burst(m.x, m.y + 1.2, m.z, '#d81e3a', 12, 4, 0.6, 0.12, -2); return true;
    case 'cyberskel': cyberSkelFx(m, p, SPS.david.z); return true;
    case 'skelfin': skelFinFx(m, p); return true;
    case 'laststand': lastStandFx(m, p, SPS.davidskel.z); return true;
    case 'laststandboom': lastStandBoom(m, p, SPS.davidskel.z); return true;
    case 'ifrit': ifritFx(m, p, SPS.cook.z); return true;
    case 'ifkick': ifKickFx(m, p, SPS.cook.z); return true;
    case 'boeuf': boeufFx(m, p, SPS.cook.z); return true;
    case 'boeufboom': boeufBoomFx(m, p, SPS.cook.z); return true;
    case 'ydomain': yutaDomainFx(m, p, SPS.yuta.z); return true;
    case 'ytech': yutaTechFx(m, p, SPS.yuta.z); return true;
    case 'yrika': rikaClawFx(m, p, false, true); return true;
    case 'yfin': yutaFinFx(m, p, SPS.yuta.z); return true;
    case 'yend': yutaEndFx(m, p, SPS.yuta.z); return true;
    case 'tojiz': tojiZFx(m, p, SPS.toji.z); return true;
    case 'tojiz2': tojiVanishFx(m, p, SPS.toji.z); return true;
    case 'kdform': kdFormFx(m, p, SPS.kaido.z); return true;
    case 'sukdom': sukDomFx(m, p, SPS.sukuna.z); return true;
    case 'sukslash': sukSlashFx(m); return true;
    case 'sukend': return true;
    case 'gte': case 'gto': curseFlyFx(m); return true;
    case 'uzumaki': uzumakiFx(m, p, SPS.geto.z); return true;
    case 'odmstorm': odmStormFx(m, p, K); return true;
    case 'odmfin': odmFinFx(m, p, K); return true;
    case 'moonstorm': moonStormFx(m, p, SPS.moonblade.z); return true;
    case 'moonwave': moonWaveFx(m, p, SPS.moonblade.z); return true;
    case 'csm': csmFx(m, p, SPS.chainsaw.z); return true;
    case 'bankai': bankaiFx(m, p, K); return true;
    case 'csmend': if (p.csmEnd) p.csmEnd(); return true;
    case 'shsk': shadowSkillFx(m, SPS.jinwoo.z); return true;
    case 'shbq': beruHitFx(m); return true;
    case 'shbe': beruDiveFx(m); return true;
    case 'sharmy': shadowArmyFx(m, p, SPS.jinwoo.z); return true;
    case 'shspike': shadowSpikeFx(m, p); return true;
  }
  return false;
}
// heroTryC: undefined = không phải chiêu của nhóm này
function newTryC(K) {
  const g = g0(), L = g.L, me = g.me;
  if (K.kind === 'gunbarrage') { // Quỷ Súng C: vừa xoay bắn vừa đi được suốt K.dur giây
    if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return true;
    if ((L.silT || 0) > 0) { A.toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return true; }
    L.cCd = g.demo ? Math.max(1.2, K.dur + 1) : K.cd; L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK; L.dashT = 0; L.chargeT = K.delay / 1000 + K.dur; L.moveUntil = g.t + L.chargeT;
    A.sendState(true); A.send({ t: 'spc', y: +A.camYaw().toFixed(3) }); A.updateHud(); return true;
  }
  if (K.kind === 'moonclones') { // Kokushibou C: K.charges lượt liên tiếp rồi mới hồi chiêu
    if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush || (L.cGap || 0) > 0) return true;
    if ((L.silT || 0) > 0) { A.toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return true; }
    if (!(L.cCh > 0)) L.cCh = K.charges;
    L.cCh--; L.cGap = K.gap / 1000; if (L.cCh <= 0) L.cCd = g.demo ? 1.2 : K.cd;
    L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
    A.sendState(true); A.send({ t: 'spc', y: +A.camYaw().toFixed(3) }); A.updateHud(); return true;
  }
  if (K.kind === 'quickhack') { // cần mục tiêu trong tầm
    const any = [...g.players.values(), ...g.mobs.values()].some((o) => A.isFoe(o) && o.k !== 'tower' && Math.hypot(o.x - L.x, o.z - L.z) < K.range);
    if (!any) { A.toast('💻 Không có mục tiêu trong ' + K.range + ' m'); return true; }
    return false;
  }
  return undefined;
}
// heroTryZ: undefined = không phải chiêu của nhóm này
function newTryZ(K) {
  const g = g0(), L = g.L, me = g.me;
  if (K.kind === 'stormdragon' || K.kind === 'crowpierce' || K.kind === 'wolfdive' || K.kind === 'kdform' || K.kind === 'apeform' || K.kind === 'obcore' || K.kind === 'akigun' || K.kind === 'sunforms') { // Sasuke · Itachi · Kakashi · Kaido · Tanjiro · Goku SSJ4: đứng gồng, phần lao tới do tin của server điều khiển
    if (L.chargeT > 0 || L.stunT > 0 || L.freezeT > 0 || L.rush) return true;
    if ((L.silT || 0) > 0) { A.toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return true; }
    if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
    L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK; L.dashT = 0; L.aimT = 1;
    if (K.kind === 'stormdragon') L.chargeT = K.gather / 1000;
    else if (K.kind === 'sunforms') { L.chargeT = (K.charge + (K.forms.length - 2) * K.every + K.wind) / 1000 + 0.15; L.godT = L.chargeT; }
    else { const T = (K.charge || K.landAt) / 1000; L.chargeT = T + 0.1; L.godT = T + 0.4; if (K.kind === 'wolfdive') wolfLeap(K); }
    return false;
  }
  if (K.kind === 'flamethunder') { // Zenitsu Z: tụ lực K.charge ms rồi tự lướt K.len m
    if (L.chargeT > 0 || L.stunT > 0 || L.freezeT > 0) return true;
    if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
    const yaw = A.camYaw(); L.chargeT = K.charge / 1000 + 0.05; L.aimT = 1; L.blocking = false; me.flags &= ~C.F_BLOCK; L.godT = (K.charge + K.time) / 1000 + 0.1;
    A.later(K.charge / 1000, () => { if (!g0() || !me.alive || L.freezeT > 0) return; const len = S.lineLen(g.map, L.x, L.z, yaw, K.len), T = K.time / 1000; L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T; L.yaw = me.yaw = yaw; A.sendState(true); });
    return false;
  }
  return undefined;
}

/* ------------------------------------------------------------ Toji Z: Thiên Dữ Bạo Quân */
// kẻ địch gần tâm ngắm nhất trong range m (lệch tâm ngắm tối đa ~50°), không có thì kẻ gần nhất trong tầm
function tojiPick(range) {
  const g = g0(), L = g.L, cy = A.camYaw(); let best = null, bd = Infinity, near0 = null, nd = Infinity;
  for (const o of [...g.players.values(), ...g.mobs.values()]) {
    if (!A.isFoe(o) || o.k === 'tower' || o.invisT > 0) continue;
    const d = Math.hypot(o.x - L.x, o.z - L.z); if (d > range + (o.k === 'boss' ? 1.5 : 0)) continue;
    let da = Math.atan2(o.x - L.x, o.z - L.z) - cy; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (da < 0.9 && d < bd) { bd = d; best = o; }
    if (d < nd) { nd = d; near0 = o; }
  }
  return best || near0;
}
function tojiBehind(o, ext = 0) { // điểm ngay sau lưng o (theo hướng o đang nhìn), khớp behindPos của main.js; ext: đứng xa thêm mấy mét
  const g = g0(), yaw = o.yaw || 0, d = 0.9 + ext + (o.k === 'boss' ? 1.6 : C.PLAYER_R), h = g.map.half - 1;
  const b = { x: Math.max(-h, Math.min(h, o.x - Math.sin(yaw) * d)), z: Math.max(-h, Math.min(h, o.z - Math.cos(yaw) * d)) };
  S.resolveCircles(g.map, b, C.PLAYER_R); return b;
}
// kích hoạt: khí xanh lục bùng lên quanh người, chạy để lại dư ảnh suốt K.dur giây
function tojiZFx(m, p, K) {
  const g = g0(), d = m.d, until = p.tojiZUntil = tNow() + d * 1000, live = () => p.tojiZUntil === until && p.alive !== false;
  p.fighter.playAnim('glare', 0.6);
  A.spName(m.x, m.y + 2.9, m.z, K); if (near(m.x, m.z, 55)) { A.sayLine(m.x, m.y + 3.6, m.z, K.say, K.ui); A.tone(110, 0.5, 'sawtooth', 0.06, 60); A.noise(0.3, 0.14, 900); }
  A.groundRing(m.x, m.y, m.z, K.c, 3, 0.5); A.groundRing(m.x, m.y, m.z, '#ffffff', 1.8, 0.35);
  A.burst(m.x, m.y + 1, m.z, K.c, 26, 6, 0.6, 0.14, -2); A.burst(m.x, m.y + 1, m.z, K.c2, 16, 4, 0.7, 0.16, -1);
  bodyAura(p, d, [K.c, K.c2, '#ffffff'], 0.4, live);
  ghostTrail(p, d, K.c, 0.45, 0.4, 0.4);
  if (isMe(p)) { const L = g.L; L.tojiZUntil = until; L.tojiZAt = tNow(); L.tojiZUsed = false; L.buffT = d; L.buffK = { spd: K.spd }; banner('👤 Thiên Dữ Bạo Quân ' + d + ' giây – bấm Z lần nữa để hiện ra sau lưng kẻ địch', K.ui, 2.6); A.updateHud(); }
}
// bấm lại: biến mất trong tích tắc, chuỗi dư ảnh mờ dần dọc đường đi, hiện ra sau lưng mục tiêu
function tojiVanishFx(m, p, K) {
  const x = m.x, y = m.y, z = m.z, x2 = m.x2, z2 = m.z2, dx = x2 - x, dz = z2 - z, len = Math.hypot(dx, dz), yw = Math.atan2(dx, dz) || p.yaw, y2 = yAt(x2, z2);
  A.afterimage(p, x, y, z, p.yaw, K.c);
  A.burst(x, y + 1, z, K.c, 18, 5, 0.4, 0.12, 0); A.burst(x, y + 1, z, K.c2, 10, 3, 0.5, 0.14, 0);
  const n = Math.max(2, Math.min(7, Math.round(len / 3)));
  for (let i = 1; i <= n; i++) A.later(i * 0.02, () => { const k = i / (n + 1); A.afterimage(p, x + dx * k, y + (y2 - y) * k, z + dz * k, yw, i % 2 ? K.c : '#ffffff'); });
  A.zigzag3(x, y + 1, z, x2, y2 + 1, z2, K.c, 0.25);
  A.later(0.06, () => {
    A.burst(x2, y2 + 1, z2, '#ffffff', 14, 4, 0.35, 0.1, 0); A.burst(x2, y2 + 1, z2, K.c, 18, 5, 0.45, 0.13, 0); A.groundRing(x2, y2, z2, K.c, 1.8, 0.35);
    p.fighter.playAnim('slash', 0.3);
  });
  if (near(x, z, 55) || near(x2, z2, 55)) { A.sfx.blink(); A.noise(0.12, 0.2, 3800); A.tone(1200, 0.12, 'sine', 0.04, -600); }
}

/* ------------------------------------------------------------ Sukuna */
// vỏ giáp mờ quanh người (Sukuna C)
function armorShell(p, d, col, rim, gen) {
  const mat = basic(col, 0.28), shell = new THREE.Mesh(new THREE.SphereGeometry(1.1, 22, 16), mat); shell.scale.set(0.8, 1.15, 0.8);
  const r = new THREE.Mesh(new THREE.SphereGeometry(1.13, 16, 12), basic(rim, 0.15, { ...ADD, wireframe: true })); shell.add(r);
  A.addFx(shell, d, (u) => { const on = p.armorGen === gen && p.alive && p.armor > 0; shell.visible = on && p.fighter.group.visible; const P = posOf(p); shell.position.set(P.x, P.y + 1.05, P.z); r.rotation.y = u * d * 1.5; mat.opacity = 0.2 + Math.sin(u * d * 7) * 0.06; });
}
// ---- Sukuna
function slashMark(x, y, z, len, c, rot) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), basic(c, 0.95, ADD)); mesh.rotation.set(rot[0], rot[1], rot[2]);
  A.addFx(mesh, 0.22, (u) => { mesh.position.set(x, y, z); mesh.scale.set(Math.min(1, u * 4), 1 - u * 0.6, 1); mesh.material.opacity = 0.95 * (1 - u); });
}
function dismantleFx(m, p, K) {
  A.later(m.d, () => {
    const o = m.tg ? g0().players.get(m.tg) || g0().mobs.get(m.tg) : null;
    if (o) { const P = posOf(o); for (let i = 0; i < 2; i++) slashMark(P.x, (P.y || 0) + 1.1, P.z, 2.2, i ? '#ffffff' : K.c, [0, yawOf(p) + 1.57, (i ? 0.7 : -0.5)]); A.burst(P.x, (P.y || 0) + 1.1, P.z, K.c, 12, 5, 0.35, 0.08, 4); }
    else { const P = posOf(p), sx = Math.sin(m.yaw), sz = Math.cos(m.yaw); for (let t = 1; t < m.len; t += 2) slashMark(P.x + sx * t, P.y + 1.1, P.z + sz * t, 1.8, K.c, [0, m.yaw + 1.57, 0.4]); }
    if (near(m.x, m.z)) A.noise(0.06, 0.2, 4200);
  });
}
function cleaveFx(m, p, K) {
  for (let i = 0; i < m.n; i++) A.later(m.d + i * m.ev, () => { const P = posOf(p), yw = yawOf(p); A.crescent(P.x, P.y, P.z, yw, i % 2 ? '#ffffff' : K.c, m.len, m.arc, (i % 2 ? 0.6 : -0.6) + (Math.random() - 0.5) * 0.4, 0.22, 1.1); if (near(P.x, P.z) && i % 2 === 0) A.sfx.swing(); });
}
function sukGuardFx(m, p, K) {
  const gen = p.armorGen = (p.armorGen || 0) + 1; p.armor = m.a; p.armorEnd = tNow() / 1000 + m.d;
  armorShell(p, m.d, '#3a0a10', K.c, gen); bodyAura(p, m.d, [K.c, '#1a0004'], 0.6);
  if (near(m.x, m.z)) A.spName(m.x, m.y + 2.9, m.z, K);
}
function sukDomFx(m, p, K) {
  const g = g0(), x = m.x, y = m.y, z = m.z, d = m.d, R = m.r;
  A.spName(x, y + 3, z, K); if (near(x, z, 80)) { A.sayLine(x, y + 3.7, z, K.say, K.ui); A.tone(60, 1.5, 'sawtooth', 0.1, 30); }
  const grp = new THREE.Group(); grp.position.set(x - Math.sin(m.yaw) * Math.min(11, R - 2), y, z - Math.cos(m.yaw) * Math.min(11, R - 2)); // điện thờ ở mép lãnh địa sau lưng (không che camera) grp.rotation.y = m.yaw;
  const dk = new THREE.MeshLambertMaterial({ color: '#2a0a0e' }), rd = new THREE.MeshLambertMaterial({ color: '#8a1018' }), bn = new THREE.MeshLambertMaterial({ color: '#efe6d0' });
  const add = (geo, mt, px, py, pz) => { const o = new THREE.Mesh(geo, mt); o.position.set(px, py, pz); grp.add(o); return o; };
  add(new THREE.BoxGeometry(4, 0.6, 3), dk, 0, 0.3, 0);                       // nền điện thờ
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.2, 0.2, 3.4, 8), rd, s * 1.6, 2.3, 1);
  add(new THREE.BoxGeometry(5.2, 0.4, 3.6), dk, 0, 4.1, 0.2); add(new THREE.ConeGeometry(3.2, 1.6, 4), rd, 0, 5.1, 0.2).rotation.y = Math.PI / 4; // mái
  add(new THREE.BoxGeometry(2.6, 1.6, 0.3), dk, 0, 1.8, 1.3);                 // miệng quỷ
  for (let i = 0; i < 8; i++) { add(new THREE.ConeGeometry(0.12, 0.4, 4), bn, -1.1 + i * 0.32, 2.4, 1.5).rotation.x = Math.PI; add(new THREE.ConeGeometry(0.12, 0.4, 4), bn, -1.1 + i * 0.32, 1.2, 1.5); }
  const dm = basic('#5a0a12', 0.35), disk = new THREE.Mesh(new THREE.CircleGeometry(R, 56), dm); disk.rotation.x = -Math.PI / 2;
  const holder = new THREE.Group(); holder.add(grp); disk.position.set(x, y + 0.04, z); holder.add(disk);
  A.addFx(holder, d, (u) => { const T = u * d, f = Math.min(1, T / 0.4) * (T > d - 0.5 ? (d - T) / 0.5 : 1); grp.scale.setScalar(Math.max(0.01, f * 1.5)); dm.opacity = 0.35 * f; if (Math.random() < 0.6) { const a = Math.random() * 6.28, r = Math.random() * R; slashMark(x + Math.sin(a) * r, y + 0.6 + Math.random() * 2, z + Math.cos(a) * r, 1.6, Math.random() < 0.5 ? K.c : '#ffffff', [Math.random() * 3, Math.random() * 3, Math.random() * 3]); } });
  if (isMe(p)) { g.shake = Math.max(g.shake, 0.4); banner('⛩️ Phục Ma Ngự Trù Tử – ' + d + ' giây', K.ui, 2.4); }
}
function sukSlashFx(m) {
  const g = g0();
  for (const id of m.ids) { const o = g.players.get(id) || g.mobs.get(id); if (!o) continue; const P = posOf(o); for (let i = 0; i < 2; i++) slashMark(P.x, (P.y || 0) + 0.6 + Math.random() * 1.2, P.z, 1.6, i ? '#ffffff' : '#ff2a3a', [Math.random() * 3, Math.random() * 3, Math.random() * 3]); A.burst(P.x, (P.y || 0) + 1, P.z, '#a00810', 4, 4, 0.4, 0.07, 6); }
}
/* ------------------------------------------------------------ Black Goku (Hắc Không) */
const GB = { pk: '#ff4aa8', pk2: '#ffd0f0', dk: '#140a14', gr: '#2a2a32' };
// Q: thần khí dồn vào bàn tay phải thành lưỡi dao hồng, gắn vào tay suốt m.d giây
function bladeShape(len, w) { const s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(-w * 1.25, len * 0.45, w * 0.35, len); s.quadraticCurveTo(w * 1.1, len * 0.5, w, 0); s.closePath(); return s; }
function handBladeFx(m, p, K) {
  const g = g0(), until = p.gbBladeUntil = tNow() + m.d * 1000, live = () => p.gbBladeUntil === until && p.alive;
  const bl = new THREE.Group(), geo = new THREE.ExtrudeGeometry(bladeShape(1.25, 0.12), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
  const body = new THREE.Mesh(geo, basic(GB.pk, 0.85, { side: THREE.DoubleSide })), core = new THREE.Mesh(geo, basic('#ffe8f6', 0.95, { side: THREE.DoubleSide })), halo = new THREE.Mesh(geo, basic(GB.pk, 0.35, ADD2));
  body.position.z = -0.015; core.scale.set(0.45, 0.88, 1.5); core.position.z = -0.022; halo.scale.set(1.7, 1.08, 3); halo.position.z = -0.045;
  const cuff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), basic(GB.pk, 0.6, ADD)); bl.add(body, core, halo, cuff);
  bl.rotation.set(Math.PI, Math.PI / 2, 0); // mũi dao chĩa theo hướng cẳng tay
  let own = null; const v = new THREE.Vector3();
  A.addFx(new THREE.Group(), m.d + 0.1, (u) => {
    const f = p.fighter, on = live() && u < 1, T = u * (m.d + 0.1);
    if (own && (own !== f || !on)) { if (own.handBlade === bl) own.handBlade = null; own = null; bl.removeFromParent(); }
    if (!on || !f.R || !f.R.hand) return;
    if (!own) { own = f; f.handBlade = bl; f.R.hand.add(bl); }
    bl.scale.setScalar(Math.min(1, T / 0.35) * (1 + Math.sin(T * 26) * 0.02)); halo.material.opacity = 0.28 + Math.sin(T * 14) * 0.1;
    if (Math.random() < 0.3 && f.group.visible) { v.set(0, Math.random() * 1.2, 0); bl.localToWorld(v); A.burst(v.x, v.y, v.z, Math.random() < 0.5 ? GB.pk : GB.pk2, 1, 0.8, 0.35, 0.06, -1); }
  });
  A.groundRing(m.x, m.y, m.z, GB.pk, 2.4, 0.4); A.burst(m.x, m.y + 1.3, m.z, GB.pk, 26, 5, 0.5, 0.08, -1);
  if (near(m.x, m.z)) { A.tone(420, 0.5, 'sine', 0.08, 500); A.noise(0.2, 0.15, 3200); }
  p.powT = m.d;
  if (isMe(p)) { g.L.powT = m.d; g.L.powA = K.atk; banner('🗡️ Lưỡi dao thần khí: +' + Math.round(K.atk * 100) + '% sát thương trong ' + m.d + ' giây', K.ui, 2); }
}
// E: phân thân = mô hình Black Goku phủ màu năng lượng hồng; dựng một lần cho mỗi tư thế rồi nhân bản (dùng chung lưới)
const gbTpl = [];
function gbClone(i, mat, core) {
  const k = i % 2;
  if (!gbTpl[k]) {
    const f = new Fighter({ ...S.OUTFITS_ALL.find((o) => o.id === 'gokublack').preset, name: '', outfit: 'gokublack', weapons: ['blackfist'], hair: 'spiky' });
    f.equip('blackfist'); f.playAnim(k ? 'superpunch' : 'dashslash', 0.5); for (let j = 0; j < 17; j++) f.update(0.016, { speed: 0, grounded: true });
    const bad = []; f.group.traverse((o) => { if (o.isMesh && (!o.visible || o.material.side === THREE.BackSide || o === f.face || o.material.visible === false)) bad.push(o); else if (o.isSprite || o.isLight) bad.push(o); });
    if (f.shield) bad.push(f.shield);
    for (const o of bad) o.removeFromParent();
    gbTpl[k] = f.group;
  }
  const c = gbTpl[k].clone(); let n = 0; c.traverse((o) => { if (o.isMesh) { o.material = n++ % 5 ? mat : core; o.castShadow = o.receiveShadow = false; } });
  return c;
}
function blackClonesFx(m, p, K) {
  const g = g0(), o = m.tg ? g.players.get(m.tg) || g.mobs.get(m.tg) : null, c = { x: m.tx, y: m.ty, z: m.tz }, end = m.at + m.n * m.ev + 0.12;
  const track = () => { if (o && o.alive !== false) { const P = o.id === g.me.id ? g.L : o; c.x = P.x; c.y = P.y || 0; c.z = P.z; } return c; };
  A.groundRing(m.x, m.y, m.z, GB.pk, 3, 0.5); A.burst(m.x, m.y + 1.2, m.z, GB.pk, 24, 8, 0.5, 0.1, 0);
  A.groundRing(c.x, c.y, c.z, GB.pk, m.ring + 0.6, m.at);
  if (near(c.x, c.z)) { A.tone(300, m.at, 'sine', 0.08, 500); A.noise(0.25, 0.15, 2400); }
  for (let i = 0; i < m.n; i++) {
    const a = m.yaw + (i + 0.5) / m.n * 6.283, mat = basic('#ff3a9c', 0), core = basic('#ff9ad0', 0), cl = gbClone(i, mat, core), hitAt = m.at + i * m.ev, rush = 0.2, life = hitAt + 0.3, t0 = i * 0.025, sx = Math.sin(a), sz = Math.cos(a);
    cl.rotation.y = a + Math.PI; let hit = false;
    A.addFx(cl, life, (u) => { // hiện ra quanh vòng → cùng lao vào tâm, chém xuyên qua rồi tan
      const T = u * life, q = track(), k = Math.max(0, (T - (hitAt - rush)) / rush), r = k < 1 ? m.ring * (1 - k * k) + 0.9 * k * k : 0.9 - (T - hitAt) * 14;
      cl.visible = T > t0; cl.position.set(q.x + sx * r, q.y + (i % 2) * 0.9 * (1 - Math.min(1, k)), q.z + sz * r);
      const al = Math.min(1, (T - t0) / 0.15) * (T > hitAt + 0.08 ? Math.max(0, 1 - (T - hitAt - 0.08) / 0.22) : 1); mat.opacity = 0.72 * al; core.opacity = 0.85 * al;
      if (k > 0 && Math.random() < 0.6) A.burst(cl.position.x, cl.position.y + 1.1, cl.position.z, GB.pk, 1, 1, 0.35, 0.1, 0);
      if (!hit && T >= hitAt) { hit = true; A.crescent(q.x, q.y, q.z, a + Math.PI, i % 2 ? GB.pk : GB.pk2, 2.6, 130, (Math.random() - 0.5) * 1.6, 0.25, 1.1); A.burst(q.x, q.y + 1.1, q.z, GB.pk2, 6, 5, 0.3, 0.08, 0); if (near(q.x, q.z)) A.sfx.swing(); }
    });
  }
  A.later(end, () => { const q = track(); A.boom(q.x, q.y + 1, q.z, 3, GB.pk, 1); A.boom(q.x, q.y + 1, q.z, 1.6, '#ffffff', 0); A.groundRing(q.x, q.y, q.z, GB.pk, 4.5, 0.5); A.burst(q.x, q.y + 1.1, q.z, GB.pk, 36, 9, 0.6, 0.12, 0); if (near(q.x, q.z, 60)) { A.sfx.boom(0.8); A.noise(0.35, 0.3, 900); } shakeNear(q.x, q.z, 25, 0.45); });
}
// không gian vỡ như kính: các đường gãy khúc đen – hồng
function spaceCrack(x, y, z, life = 0.9) {
  for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.2 - 0.6, r = 0.9 + Math.random() * 0.8; A.zigzag3(x, y, z, x + Math.sin(a) * r, y + b * r, z + Math.cos(a) * r, i % 2 ? GB.dk : GB.pk, life * 0.5); }
  A.burst(x, y, z, GB.pk, 6, 3, 0.4, 0.07, 0);
}
// vết nứt không gian: khe rách nhọn hai đầu, lòng đen, viền hồng cháy sáng, luôn quay về phía người xem
function riftMesh(h) {
  const L = [], R = [], n = 7; for (let i = 1; i < n; i++) { const t = i / n, w = Math.sin(t * Math.PI) * h * 0.13; L.push([-w * (0.6 + Math.random() * 0.8) + (i % 2 ? 0.1 : -0.1), t * h]); R.push([w * (0.6 + Math.random() * 0.8) + (i % 2 ? 0.1 : -0.1), t * h]); }
  const sh = (k) => { const s = new THREE.Shape(); s.moveTo(0, -0.1 * k); for (const [x, y] of R) s.lineTo(x + 0.07 * k, y); s.lineTo(0, h + 0.1 * k); for (const [x, y] of [...L].reverse()) s.lineTo(x - 0.07 * k, y); s.closePath(); return new THREE.ShapeGeometry(s); };
  const grp = new THREE.Group(), halo = new THREE.Mesh(sh(3.2), basic(GB.pk, 0.3, ADD2)), rim = new THREE.Mesh(sh(1), basic('#ff8ac8', 0.95, { side: THREE.DoubleSide })), dark = new THREE.Mesh(sh(0), basic('#12040e', 1, { side: THREE.DoubleSide }));
  halo.position.z = -0.03; dark.position.z = 0.03; for (const o of [halo, rim, dark]) { o.geometry.translate(0, -h / 2, 0); grp.add(o); } grp.halo = halo; return grp;
}
// C: lưỡi hái hồng khổng lồ quét qua, xé ra K.n vết nứt rải đều khắp vùng; các vết nứt chém liên tục (tin hgbcut)
function riftScytheFx(m, p, K) {
  const yw = m.yaw, d = m.d, half = K.arc / 2 * Math.PI / 180, tok = p.gbRiftTok = {}, live = () => p.gbRiftTok === tok && p.alive;
  p.fighter.playAnim('sweep', d + 0.35);
  const sc = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), basic(GB.dk, 0.95)), glowP = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 8), basic(GB.pk, 0.45, ADD)); pole.position.y = glowP.position.y = 1.3; sc.add(pole, glowP);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(1.6, 0.5, 2.8, -0.9); sh.quadraticCurveTo(1.5, -0.1, 0, -0.45); sh.closePath();
  const blade = new THREE.Mesh(new THREE.ShapeGeometry(sh), basic(GB.pk, 0.92, { side: THREE.DoubleSide })), core = new THREE.Mesh(new THREE.ShapeGeometry(sh), basic('#ffe0f2', 0.9, { side: THREE.DoubleSide })), head = new THREE.Group(); core.scale.set(0.72, 0.5, 1); core.position.set(0.05, -0.06, 0.015); head.add(blade, core); head.position.y = 2.55; head.rotation.y = -1.0; sc.add(head); // lưỡi ngả theo chiều quét
  const life = d + 0.4;
  A.addFx(sc, life, (u) => { const T = u * life, k = Math.max(0, Math.min(1, (T - d * 0.6) / (d * 0.55))), P = posOf(p), f = u > 0.8 ? (1 - u) / 0.2 : 1; sc.visible = live(); sc.position.set(P.x, (P.y || 0) + 1, P.z); sc.rotation.set(0, yw + half - k * half * 2 - Math.PI / 2, -1.25); sc.scale.setScalar(2.4 * Math.min(1, T / (d * 0.5))); blade.material.opacity = 0.9 * f; core.material.opacity = 0.6 * f; });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 3.3, m.z, K); A.tone(140, d, 'sawtooth', 0.08, 260); }
  A.later(d, () => {
    if (!live()) return; const P = posOf(p);
    for (let i = 0; i < 3; i++) A.crescent(P.x, P.y || 0, P.z, yw, i === 1 ? '#ffffff' : GB.pk, K.len - i * 0.6, K.arc, (i - 1) * 0.15, 0.4, 1.2);
    if (near(P.x, P.z, 60)) { A.sfx.swing(); A.noise(0.4, 0.35, 1600); } shakeNear(P.x, P.z, 30, 0.5);
  });
  const rifts = p.gbRifts = [], T0 = d + 0.08, rl = m.op - T0 + m.life;
  A.groundRing(m.cx, m.y, m.cz, GB.pk, K.rad, 0.8);
  const zone = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 64), basic(GB.pk, 0.4, ADD2)); zone.rotation.x = -Math.PI / 2;
  A.addFx(zone, m.op + m.life, (u) => { zone.visible = live(); zone.position.set(m.cx, m.y + 0.07, m.cz); zone.scale.setScalar(K.rad); zone.material.opacity = 0.4 * Math.min(1, u * 12) * (u > 0.92 ? (1 - u) / 0.08 : 1); });
  for (let i = 0; i < K.n; i++) A.later(T0 + i * 0.55 / K.n, () => {
    if (!live()) return;
    const lim = g0().map.half - 1.5, cl = (v) => Math.max(-lim, Math.min(lim, v)), a = yw + i * 2.39996, r = Math.max(3.5, K.rad * 0.95 * Math.sqrt((i + 0.5) / K.n)), h = 3 + r * 0.05 + Math.random() * 0.8, /* rải đều theo hình hoa hướng dương; càng xa càng cao cho dễ thấy */ x = cl(m.cx + Math.sin(a) * r), z = cl(m.cz + Math.cos(a) * r), y = m.y + 0.5 + h / 2, rf = riftMesh(h), tilt = (Math.random() - 0.5) * 0.9;
    rifts.push([x, y, z]); spaceCrack(x, y, z, 0.7);
    A.addFx(rf, rl, (u) => { const T = u * rl; rf.visible = live(); rf.position.set(x, y, z); rf.rotation.set(0, A.camYaw() + Math.PI, tilt, 'YXZ'); const w = Math.min(1, T / 0.18) * (u > 0.93 ? (1 - u) / 0.07 : 1); rf.scale.set(Math.max(0.01, w * (1 + Math.sin(T * 13 + i) * 0.1)), Math.min(1, T / 0.1), 1); rf.halo.material.opacity = 0.28 + Math.sin(T * 10 + i) * 0.12; if (Math.random() < 0.12) A.burst(x, y + (Math.random() - 0.5) * h * 0.7, z, Math.random() < 0.5 ? GB.pk : GB.dk, 1, 1.5, 0.5, 0.09, 0); });
  });
}
// mỗi nhịp: các vết nứt phóng nhát chém năng lượng vào từng kẻ địch trong vùng
function riftCutFx(m, p) {
  const rf = p.gbRifts || []; if (!rf.length) return;
  for (const [x, y, z] of m.pts) {
    const by = [...rf].sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z)); // vết nứt gần mục tiêu nhất phóng nhát chém
    for (let k = 0; k < 2; k++) {
      const s = by[Math.min(by.length - 1, (Math.random() * 3) | 0)], ty = y + 1.1, L = Math.hypot(x - s[0], ty - s[1], z - s[2]) || 1, b = new THREE.Mesh(new THREE.ConeGeometry(0.16, 2.2, 4), basic(k ? GB.pk2 : GB.pk, 0.9, ADD)), dir = new THREE.Vector3(x - s[0], ty - s[1], z - s[2]).normalize();
      b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); A.addFx(b, 0.16, (u) => { b.position.set(s[0] + dir.x * L * u, s[1] + dir.y * L * u, s[2] + dir.z * L * u); });
    }
    A.later(0.1, () => { A.crescent(x, y, z, Math.random() * 6.28, GB.pk, 2.1, 140, (Math.random() - 0.5) * 2.4, 0.24, 1.1); A.burst(x, y + 1.1, z, GB.pk, 7, 5, 0.3, 0.08, 0); });
  }
  const [x0, , z0] = m.pts[0]; if (near(x0, z0)) A.noise(0.1, 0.16, 3000);
}

/* ------------------------------------------------------------ Vegeta Z: Final Explosion */
// bay lên gồng hét: khối sáng quanh người lớn dần, các tia sáng xuyên ra từ cơ thể ngày càng nhiều và dài
function selfBurstFx(m, p, K) {
  const g = g0(), d = m.d, c = m.c, tok = p.burstTok = {}, live = () => p.burstTok === tok && p.alive;
  p.fighter.playAnim('scream', d / 0.84);
  if (isMe(p)) { const L = g.L; L.chargeT = Math.max(L.chargeT || 0, d + 0.1); L.rootT = Math.max(L.rootT || 0, d + 0.1); L.blocking = false; }
  A.spName(m.x, m.y + 3.4, m.z, K); if (near(m.x, m.z, 90)) { A.sayLine(m.x, m.y + m.up + 3.4, m.z, K.say, K.ui); A.tone(90, d, 'sawtooth', 0.12, 700); A.noise(d, 0.16, 900); }
  A.burst(m.x, m.y + 0.2, m.z, '#8a7a6a', 26, 7, 0.7, 0.16, 7); A.groundRing(m.x, m.y, m.z, c, 5, 0.5);
  const grp = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), basic('#fffbe0', 0.3)), halo = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), basic(c, 0.2, ADD)); grp.add(core, halo);
  const geo = new THREE.ConeGeometry(0.5, 1, 7, 1, true); geo.translate(0, -0.5, 0); geo.rotateX(Math.PI); // đỉnh nón ở tâm người, loe ra ngoài
  const rays = []; for (let i = 0; i < 26; i++) { const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 1.1 - 0.5, Math.random() - 0.5).normalize(), r = new THREE.Mesh(geo, basic(i % 3 ? c : '#ffffff', 0, { side: THREE.DoubleSide })); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); grp.add(r); rays.push({ r, at: 0.05 + i / 26 * 0.8, w: 0.25 + Math.random() * 0.5, l: 5 + Math.random() * 9 }); }
  A.addFx(grp, d, (u) => {
    const P = posOf(p), T = u * d; grp.visible = live(); if (!grp.visible) return;
    grp.position.set(P.x, (P.y || 0) + 1.15, P.z); grp.rotation.y = T * 0.5;
    core.scale.setScalar(0.7 + u * u * 1.5 + Math.sin(T * 40) * 0.05); core.material.opacity = 0.12 + u * 0.55; halo.scale.setScalar(1.3 + u * 3 + Math.sin(T * 25) * 0.12); halo.material.opacity = 0.15 + u * 0.3;
    for (const q of rays) { const k = Math.max(0, Math.min(1, (u - q.at) / 0.12)); q.r.visible = k > 0; q.r.scale.set(q.w * (1 + u * 2) * k, q.l * k * (0.6 + u), q.w * (1 + u * 2) * k); q.r.material.opacity = (0.22 + u * 0.25) * k * (0.8 + Math.sin(T * 18 + q.l) * 0.2); }
    if (Math.random() < 0.8) { const a = Math.random() * 6.28, r = 3 + Math.random() * 3; A.burst(P.x + Math.sin(a) * r, m.y + 0.2, P.z + Math.cos(a) * r, Math.random() < 0.5 ? '#8a7a6a' : c, 1, 1.5, 1, 0.16, -9); }
    if (Math.random() < 0.35) { const a = Math.random() * 6.28; A.zigzag3(P.x, (P.y || 0) + 1.2, P.z, P.x + Math.sin(a) * 3, (P.y || 0) + Math.random() * 3, P.z + Math.cos(a) * 3, Math.random() < 0.5 ? '#ffffff' : c, 0.7); }
  });
  for (let i = 0; i < 6; i++) A.later(i * d / 6, () => { if (live()) { A.groundRing(m.x, m.y, m.z, i % 2 ? '#ffffff' : c, 4 + i * 2, 0.5); shakeNear(m.x, m.z, 40, 0.12 + i * 0.07); } });
}
// phát nổ: vòm sáng nuốt trọn m.r mét, sóng xung kích quét sát đất
function selfBoomFx(m, p) {
  const { x, y, z, r: R, c } = m, gy = S.groundAt(g0().map, x, z, y + 0.5); p.burstTok = null;
  p.fighter.playAnim('scream', 0.8);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), basic(c, 0.6, { side: THREE.DoubleSide })), core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), basic('#fffdf0', 0.95, { side: THREE.DoubleSide }));
  A.addFx(dome, 1.5, (u) => { dome.position.set(x, y + 1, z); dome.scale.setScalar(1 + (R - 1) * (1 - Math.pow(1 - Math.min(1, u * 1.6), 3))); dome.material.opacity = 0.6 * (1 - u) * (1 - u); });
  A.addFx(core, 0.9, (u) => { core.position.set(x, y + 1, z); core.scale.setScalar(1 + R * 0.45 * (1 - Math.pow(1 - u, 3))); core.material.opacity = 0.95 * (1 - u); });
  for (let i = 0; i < 5; i++) A.later(i * 0.12, () => A.groundRing(x, gy, z, i % 2 ? '#ffffff' : c, R * (0.6 + i * 0.1), 0.9));
  for (let i = 0; i < 6; i++) A.later(0.05 + i * 0.08, () => { const r = R * (i + 1) / 8, n = 8 + i * 2; for (let k = 0; k < n; k++) { const a = (k + Math.random()) / n * 6.283, bx = x + Math.sin(a) * r, bz = z + Math.cos(a) * r; A.burst(bx, yAt(bx, bz) + 0.3, bz, k % 2 ? '#8a7a6a' : c, 3, 8, 0.9, 0.26, 10); } });
  A.burst(x, y + 1, z, '#ffffff', 60, 22, 0.9, 0.3, 0); groundCrack(x, gy, z, 12, c);
  if (near(x, z, 110)) { A.sfx.boom(1); A.sfx.smash(); A.noise(1.6, 0.4, 260); A.tone(55, 1.4, 'sine', 0.16, -25); } shakeNear(x, z, 80, 1.2);
}

/* ------------------------------------------------------------ Geto Suguru (Chú Linh Thao Thuật) */
const GT = { pu: '#9a6aff', dk: '#140a20', sk: '#6a5a7a', sk2: '#4a3a5a', eye: '#ffe25a', te: '#f0ead8' };
// chú linh nhỏ (dùng số lượng lớn): vài kiểu thân khác nhau, miệng ngoác, mắt vàng, đuôi nhọn
function miniCurse(i) {
  const g = new THREE.Group(), v = i % 4, col = ['#6a5a7a', '#3e4a6a', '#7a4a5a', '#4a3a5a'][v], body = put(g, M(G.sph(0.4, 12, 9), col, { outline: true, ot: 1.08, cast: false }), 0, 0, 0);
  body.scale.set(...[[1, 0.9, 1.2], [0.75, 1.15, 0.9], [1.2, 0.7, 1], [0.8, 0.8, 1.5]][v]);
  put(g, M(G.sph(0.26, 10, 8), '#1c0410', { cast: false }), 0, -0.08, 0.28).scale.set(1, 0.6, 0.7);
  for (let k = 0; k < 3; k++) put(g, M(G.cone(0.05, 0.16, 4), GT.te, { cast: false }), (k - 1) * 0.13, 0.0, 0.44, Math.PI);
  for (const s of v === 1 ? [0] : [-1, 1]) put(g, M(G.sph(v === 1 ? 0.15 : 0.08, 8, 6), GT.eye, { emissive: '#a07a00', cast: false }), s * 0.17, 0.2, 0.32);
  put(g, M(G.cone(0.2, 0.95, 6), col, { cast: false }), 0, -0.05, -0.65, -Math.PI / 2); if (v % 2 === 0) for (const s of [-1, 1]) put(g, M(G.cone(0.07, 0.42, 5), GT.te, { cast: false }), s * 0.2, 0.42, 0, -0.3, 0, -s * 0.5);
  return g;
}
// rồng (Q) / cầu chú linh (E) bay theo vị trí đầu do server gửi (tin zsk 'gte' / 'gto'): e 0 bay · 2 kết thúc (r: bán kính nổ)
const curses = new Map();
function curseFlyFx(m) {
  const s = curses.get(m.q); if (!s) return;
  s.gx = m.x; s.gy = m.y; s.gz = m.z; if (!m.e) s.fly = 1;
  if (m.e === 2) { s.end = s.t; s.r = m.r; }
}
// đăng ký một chú linh: fn(s, dt) mỗi khung hình, trả true thì xoá
function curseRun(q, obj, s, fn) {
  const g = g0(), life = 6; let ent = null, done = false; s.t = 0; curses.set(q, s);
  A.addFx(obj, life, (u) => { if (done) return; const t = u * life, dt = Math.max(0, t - s.t); s.t = t; if (fn(s, dt) || u >= 1) { done = true; curses.delete(q); obj.visible = false; ent.t = ent.life; } });
  ent = g.fxs[g.fxs.length - 1];
}
// cổng chú lực: đĩa đen viền tím xoáy, mở ra rồi khép lại
function cursePortal(x, y, z, yw, R, sec) {
  const gr = new THREE.Group(), dk = new THREE.Mesh(new THREE.CircleGeometry(1, 32), basic('#07030c', 0.95, { side: THREE.DoubleSide })); gr.add(dk);
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1 - i * 0.24, 0.05, 6, 32, 4.6), basic(i === 1 ? '#e0d0ff' : GT.pu, 0.85, ADD)); r.position.z = 0.02 * i; gr.add(r); }
  gr.position.set(x, y, z); gr.rotation.y = yw;
  A.addFx(gr, sec, (u) => { gr.scale.setScalar(Math.max(0.01, R * Math.min(1, u * 7, (1 - u) * 5))); gr.children.forEach((c, i) => { if (i) c.rotation.z += 0.16 * (i % 2 ? 1 : -1); }); });
}
// chú linh đặc cấp (C): gần như chỉ có hàm – hai hàm há ngoác đầy nanh, lưng gù lởm chởm mắt, hai tay vuốt vươn trước, đuôi xúc tu
function curseBeast() {
  const g = new THREE.Group(), o1 = { outline: true, ot: 1.06 }, body = put(g, M(G.sph(0.62, 16, 12), GT.sk, o1), 0, 0.1, -0.35); body.scale.set(1, 0.95, 1.3);
  for (const [x, y, z, r] of [[-0.3, 0.5, -0.5, 0.26], [0.28, 0.52, -0.3, 0.24], [0, 0.6, -0.75, 0.28]]) put(g, M(G.sph(r, 10, 8), GT.sk2, o1), x, y, z); // u gù
  for (let i = 0; i < 5; i++) put(g, M(G.cone(0.08, 0.42, 5), GT.te, o1), 0, 0.72 - i * 0.05, 0.05 - i * 0.26, -0.7);
  const jaws = [];
  for (const up of [1, -1]) {
    const j = put(g, new THREE.Group(), 0, 0.05, 0.05), sh = put(j, M(G.sph(0.56, 16, 12), up > 0 ? GT.sk : GT.sk2, o1), 0, up * 0.2, 0.42); sh.scale.set(1.02, 0.46, 1.15);
    put(j, M(G.sph(0.5, 14, 10), '#7a1028', { cast: false }), 0, up * 0.1, 0.42).scale.set(0.98, 0.36, 1.12); // lợi đỏ
    for (let i = 0; i < 11; i++) { const a = -1.5 + i * 0.3, big = i % 2 ? 0.2 : 0.3; put(j, M(G.cone(0.055, big, 5), GT.te, { cast: false }), Math.sin(a) * 0.48, up * (0.1 - big * 0.42), 0.42 + Math.cos(a) * 0.54, up > 0 ? Math.PI : 0); }
    jaws.push({ j, up });
  }
  put(jaws[1].j, M(G.box(0.24, 0.05, 0.8), '#c03050', { cast: false }), 0, -0.02, 0.62, 0.15); // lưỡi
  for (const [x, y, z, r] of [[-0.3, 0.48, 0.42, 0.12], [0.3, 0.48, 0.42, 0.12], [-0.12, 0.52, 0.64, 0.08], [0.14, 0.53, 0.66, 0.07], [-0.5, 0.34, 0.2, 0.08], [0.5, 0.34, 0.2, 0.08], [0, 0.6, 0.38, 0.09]]) { put(jaws[0].j, M(G.sph(r, 10, 8), GT.eye, { emissive: '#a07a00', cast: false }), x, y, z); put(jaws[0].j, M(G.sph(r * 0.5, 8, 6), '#100808', { cast: false }), x * 1.05, y + r * 0.25, z + r * 0.72); }
  const arms = [], tails = [];
  for (const s of [-1, 1]) {
    const a = put(g, new THREE.Group(), s * 0.55, 0.05, -0.25, 0, s * 0.35, 0); put(a, M(G.cyl(0.1, 0.13, 0.75, 8), GT.sk2, o1), 0, 0, 0.36, Math.PI / 2); put(a, M(G.sph(0.16, 10, 8), GT.sk, o1), 0, 0, 0.78);
    for (let i = -1; i <= 1; i++) put(a, M(G.cone(0.05, 0.36, 5), GT.te, o1), i * 0.1, -0.02, 1.0, Math.PI / 2 + 0.25, 0, -i * 0.2); arms.push(a);
  }
  for (let i = 0; i < 4; i++) { let par = put(g, new THREE.Group(), (i - 1.5) * 0.24, (i % 2) * 0.2 - 0.05, -1.0); const ch = []; for (let k = 0; k < 4; k++) { put(par, M(G.sph(0.15 - k * 0.03, 8, 6), k % 2 ? GT.sk : GT.sk2, o1), 0, 0, -0.12).scale.z = 1.6; ch.push(par); par = put(par, new THREE.Group(), 0, 0, -0.32); } tails.push(ch); }
  g.userData = { jaws, arms, tails }; return g;
}
function beastPose(b, t, open) {
  const U = b.userData; for (const { j, up } of U.jaws) j.rotation.x = -up * open;
  U.arms.forEach((a, i) => { a.rotation.x = Math.sin(t * 16 + i * Math.PI) * 0.5; });
  U.tails.forEach((c, i) => c.forEach((k, n) => { k.rotation.y = Math.sin(t * 13 - n * 0.9 + i) * 0.3; k.rotation.x = Math.cos(t * 11 - n + i * 2) * 0.2; }));
}
// quả cầu chú lực tím đen: lõi đen, vỏ tím mờ, các dải xoáy sáng và những gương mặt chú linh nổi trên mặt cầu (bán kính 1)
function curseBall(faces = 6) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 20), new THREE.MeshBasicMaterial({ color: '#0c0416' })));
  const skin = new THREE.Mesh(new THREE.SphereGeometry(1.02, 28, 20), basic('#5a1ea8', 0.42)), halo = new THREE.Mesh(new THREE.SphereGeometry(1.28, 24, 16), basic('#7a34e0', 0.2)); g.add(skin, halo);
  const sw = new THREE.Group(); g.add(sw); for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(1.04 - (i % 2) * 0.03, 0.045, 6, 36, 3.4 + i * 0.3), basic(['#b46aff', '#7a34e0', '#e4ccff', '#8a3af0', '#5a1ea8'][i], 0.95)); t.rotation.set(i * 1.1, i * 0.7, i * 1.9); sw.add(t); }
  const fc = new THREE.Group(); g.add(fc); for (let i = 0; i < faces; i++) { const c = miniCurse(i), h = new THREE.Group(); c.scale.setScalar(0.62); c.position.z = 0.78; h.add(c); h.rotation.set(Math.asin(1 - 2 * (i + 0.5) / faces), i * 2.4, 0); fc.add(h); }
  g.userData.spin = (dt) => { sw.rotation.y += dt * 9; sw.rotation.x += dt * 5; fc.rotation.y -= dt * 3; fc.rotation.z += dt * 1.6; halo.scale.setScalar(1 + Math.random() * 0.08); };
  return g;
}
// n chú linh chui ra quanh người rồi lần lượt bị hút vào điểm to() trong sec giây; hit(i): mỗi lần một con nhập vào
function curseGather(P, n, sec, R, to, hit) {
  for (let i = 0; i < n; i++) {
    const c = miniCurse(i), sd = i % 2 ? 1 : -1, a = P.yw + sd * (0.25 + (i * 0.618) % 1 * 1.15), r = R * (0.65 + (i * 0.37) % 0.5), h = 0.7 + (i * 1.3) % 3.4, s = 0.75 + (i % 3) * 0.2, t1 = 0.45 + 0.55 * (i + 1) / n; let was = false;
    A.addFx(c, sec, (u) => {
      const k = Math.min(1, u / t1), q = Math.max(0, (k - 0.4) / 0.6), e = q * q, w = a + Math.sin(u * 4 + i) * 0.35 - sd * e * 1.6, T = to(), x0 = c.position.x, y0 = c.position.y, z0 = c.position.z;
      c.position.set(P.x + Math.sin(w) * r + (T[0] - P.x - Math.sin(w) * r) * e, (P.y || 0) + h + Math.sin(u * 14 + i) * 0.15 + (T[1] - (P.y || 0) - h) * e, P.z + Math.cos(w) * r + (T[2] - P.z - Math.cos(w) * r) * e);
      if (u > 0.02) c.lookAt(c.position.x * 2 - x0, c.position.y * 2 - y0, c.position.z * 2 - z0);
      c.visible = k < 1; c.scale.setScalar(Math.max(0.01, s * Math.min(1, u * 9) * (1 - e * 0.75)));
      if (c.visible && Math.random() < 0.35) A.burst(c.position.x, c.position.y, c.position.z, i % 2 ? '#7a34e0' : GT.dk, 1, 0.6, 0.45, 0.14, 0);
      if (k >= 1 && !was) { was = true; hit && hit(i); }
    });
  }
}
// E: gom chú linh thành quả cầu tím đen trước mặt rồi ném thẳng, va chạm thì nổ
function curseOrbFx(m, p, K) {
  const P0 = posOf(p), d = m.d, R = K.size, ball = curseBall(6), y0 = 2.5; let ph = 0, thrown = false, px = 0, pz = 0;
  const hold = () => { const P = posOf(p), yw = thrown ? m.yaw : yawOf(p); return [P.x + Math.sin(yw) * 1.5, (P.y || 0) + y0, P.z + Math.cos(yw) * 1.5]; };
  p.fighter.playAnim('raise', d + 0.1); curseGather({ x: P0.x, y: P0.y, z: P0.z, yw: m.yaw }, 14, d, 4.2, hold, () => { if (near(P0.x, P0.z)) A.noise(0.05, 0.1, 900); });
  if (near(P0.x, P0.z)) { A.tone(60, d + 0.2, 'sawtooth', 0.1, 170); A.spName(P0.x, (P0.y || 0) + 3.8, P0.z, K); }
  ball.position.set(...hold()); ball.scale.setScalar(0.05);
  curseRun(m.q, ball, { gx: P0.x, gy: P0.y || 0, gz: P0.z }, (s, dt) => {
    ph += dt; ball.userData.spin(dt); const q = ball.position;
    if (s.end !== undefined && (!s.r || !s.fly)) { A.burst(q.x, q.y, q.z, GT.dk, 20, 3, 0.5, 0.16, -1); return true; }
    if (!s.fly) { const h = hold(); q.set(h[0], h[1], h[2]); ball.scale.setScalar(R * (0.12 + 0.88 * Math.min(1, ph / d)) * (1 + Math.sin(ph * 40) * 0.03)); return false; }
    if (!thrown) { thrown = true; if (p.alive) p.fighter.playAnim('shoot', 0.4); shockRing(q.x, q.y, q.z, m.yaw, 1.1, '#7a34e0', 0.3); if (near(q.x, q.z)) { A.sfx.boom(0.4); A.noise(0.3, 0.25, 500); } }
    const k = Math.min(1, dt * 18); px = q.x; pz = q.z; q.x += (s.gx - q.x) * k; q.z += (s.gz - q.z) * k; q.y += ((s.gy || 0) + R + 0.15 - q.y) * Math.min(1, dt * 7); ball.scale.setScalar(R * (1 + Math.sin(ph * 30) * 0.04));
    for (let i = 0; i < 3; i++) A.burst(q.x + (Math.random() - 0.5) * R * 1.6, q.y + (Math.random() - 0.5) * R * 1.6, q.z + (Math.random() - 0.5) * R * 1.6, ['#0c0416', '#7a34e0', '#b46aff'][i], 1, 1, 0.55, 0.26, 0);
    if (s.end === undefined || (s.t - s.end < 0.12 && Math.hypot(s.gx - q.x, s.gz - q.z) > 0.4)) return false;
    curseBlast(s.gx, s.gy || 0, s.gz, s.r); return true;
  });
}
// vụ nổ chú lực: vòm đen tím phình ra, tia đen, chú linh văng tung toé
function curseBlast(x, y, z, r) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), basic('#6a24d0', 0.6, { side: THREE.DoubleSide })), core = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), basic('#0c0416', 0.95));
  A.addFx(dome, 0.6, (u) => { const k = 1 - Math.pow(1 - u, 3); dome.position.set(x, y + 0.6, z); dome.scale.setScalar(0.6 + r * k); dome.material.opacity = 0.6 * (1 - u); });
  A.addFx(core, 0.45, (u) => { const k = 1 - Math.pow(1 - u, 3); core.position.set(x, y + 0.8, z); core.scale.setScalar(0.5 + r * 0.62 * k); core.material.opacity = 0.95 * (1 - u * u); });
  for (let i = 0; i < 9; i++) { const c = miniCurse(i), a = i / 9 * 6.283, v = r * (0.8 + (i % 3) * 0.2); A.addFx(c, 0.7, (u) => { c.position.set(x + Math.sin(a) * v * u, y + 0.8 + Math.sin(u * Math.PI) * (1.2 + i % 3 * 0.5), z + Math.cos(a) * v * u); c.rotation.set(u * 9, a, u * 7); c.scale.setScalar(Math.max(0.01, 0.75 * (1 - u))); }); }
  groundCrack(x, y, z, r * 0.7, '#7a34e0'); for (let i = 0; i < 3; i++) A.later(i * 0.07, () => A.groundRing(x, y, z, i % 2 ? '#e4ccff' : '#7a34e0', r * (0.6 + i * 0.22), 0.5));
  A.burst(x, y + 0.9, z, '#0c0416', 44, 9, 0.8, 0.3, 2); A.burst(x, y + 0.9, z, '#8a3af0', 34, 10, 0.6, 0.18, 3); A.burst(x, y + 0.4, z, '#8a7a6a', 18, 7, 0.7, 0.16, 9);
  if (near(x, z, 70)) { A.sfx.boom(0.9); A.sfx.smash(); A.noise(0.5, 0.35, 380); } shakeNear(x, z, 26, 0.6);
}
// Q: bạch long khổng lồ (mô hình Thần Long) chui ra từ cổng chú lực rồi trườn theo đúng vệt đầu đã đi, cuối đường quật xuống đất
function curseDragonFx(m, p, K) {
  const P = posOf(p), Y0 = P.y || 0, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), H = 1.9, { grp, head, jaw, segs, N, SPC, pose, size } = yjDragon(DRG.white, 24, 0.98);
  // cổng mở trên cao phía trước bên trái Geto (không che camera); trail: vệt đầu rồng đã đi qua (mới nhất ở cuối)
  const ox = P.x + sx * 5 + sz * 5, oy = Y0 + 4.6, oz = P.z + sz * 5 - sx * 5, trail = [[ox, oy, oz, 0]]; let L = 0, ph = 0, hx = ox, hy = oy, hz = oz;
  cursePortal(ox, oy, oz, m.yaw - 0.9, 2.3, 1.5);
  if (near(P.x, P.z, 60)) { A.sfx.roar(); A.tone(60, 1.5, 'sawtooth', 0.13, 60); A.noise(1.2, 0.2, 420); }
  const at = (d) => { for (let i = trail.length - 1; i > 0; i--) if (trail[i - 1][3] <= d) { const a = trail[i - 1], b = trail[i], k = Math.min(1, (d - a[3]) / Math.max(1e-4, b[3] - a[3])); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } return trail[0]; };
  curseRun(m.q, grp, { gx: P.x + sx * 1.5, gy: Y0, gz: P.z + sz * 1.5 }, (s, dt) => {
    ph += dt; const k = Math.min(1, dt * 11), live = s.end === undefined;
    if (live || s.t - s.end < 0.15) { hx += (s.gx - hx) * k; hz += (s.gz - hz) * k; hy += (s.gy + H + Math.sin(ph * 6) * 0.25 - hy) * Math.min(1, dt * 7); }
    const e = trail[trail.length - 1], d = Math.hypot(hx - e[0], hy - e[1], hz - e[2]); if (d > 0.08) { L += d; trail.push([hx, hy, hz, L]); }
    head.position.set(hx, hy, hz); const b = at(L - 1.2);
    segs.forEach((sg, i) => { const dd = L - 0.9 - i * SPC; sg.visible = dd > 0; const q = at(dd), f = at(dd + 0.4), yw = Math.atan2(f[0] - q[0], f[2] - q[2]), sw = Math.sin(ph * 7 - i * 0.42) * 0.5 * Math.min(1, i / 5); sg.position.set(q[0] + Math.cos(yw) * sw, q[1] + Math.cos(ph * 5 - i * 0.35) * 0.2, q[2] - Math.sin(yw) * sw); });
    pose(L > 0.3 ? [hx * 2 - b[0], hy * 2 - b[1], hz * 2 - b[2]] : [hx + sx, hy, hz + sz], ph); jaw.rotation.x = 0.4 + Math.sin(ph * 15) * 0.22;
    const fade = live ? 0 : (s.t - s.end) / 0.65; size(Math.min(1, s.t / 0.15) * Math.max(0, 1 - Math.max(0, fade - 0.15) / 0.85));
    if (!live && Math.random() < 0.8) { const q = segs[(Math.random() * N) | 0]; if (q.visible) A.burst(q.position.x, q.position.y, q.position.z, Math.random() < 0.5 ? '#dfeaff' : GT.pu, 3, 2, 0.5, 0.16, -2); }
    if (live) { if (Math.random() < 0.8) A.burst(hx, s.gy + 0.3, hz, Math.random() < 0.5 ? '#dfeaff' : '#8a7a6a', 2, 4, 0.5, 0.14, 5); if (near(hx, hz, 14)) g0().shake = Math.max(g0().shake, 0.22); }
    else if (!s.boom) { // quật mục tiêu xuống đất
      s.boom = 1; A.boom(s.gx, s.gy + 0.8, s.gz, 2.2, K.c2, 0); A.groundRing(s.gx, s.gy, s.gz, GT.pu, (s.r || 2) * 2, 0.5); groundCrack(s.gx, s.gy, s.gz, 3, GT.pu); A.burst(s.gx, s.gy + 0.8, s.gz, '#8a7a6a', 26, 8, 0.7, 0.18, 9);
      if (near(s.gx, s.gz, 60)) { A.sfx.smash(); A.noise(0.5, 0.32, 420); } shakeNear(s.gx, s.gz, 16, 0.6);
    }
    return fade >= 1;
  });
}
// C: chú linh đặc cấp quấn quanh người – vỏ tím mờ, các mắt vàng xoay quanh, mỗi 0,5 giây đẩy lùi
function curseWardFx(m, p, K) {
  const gen = p.armorGen = (p.armorGen || 0) + 1; p.armor = m.a; p.armorEnd = tNow() / 1000 + m.d;
  armorShell(p, m.d, GT.dk, K.c, gen);
  // thân rết dài quấn xoắn ốc từ chân lên vai (chân nhọn, mắt vàng), đầu quỷ há hàm chồm qua vai canh phía trước; mỗi 0,5 giây chồm ra đẩy lùi
  const grp = new THREE.Group(), N = 30, seg = [], head = curseBeast(); grp.add(head); for (const c of head.userData.tails) c[0].visible = false;
  for (let i = 0; i < N; i++) { const u = i / N, r = +(0.12 + 0.14 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.8))).toFixed(2), s = put(grp, new THREE.Group(), 0, 0, 0); put(s, M(G.sph(r, 10, 8), i % 2 ? '#5a3a7a' : '#2c1a44', { outline: true, ot: 1.07 }), 0, 0, 0).scale.z = 1.9;
    for (const q of [-1, 1]) put(s, M(G.cone(0.04, 0.34, 4), GT.te, { cast: false }), r * 0.75, q * r * 0.7, 0, 0, 0, -Math.PI / 2 + q * 0.7); if (i % 4 === 1) put(s, M(G.sph(0.075, 8, 6), GT.eye, { emissive: '#a07a00', cast: false }), r * 0.9, 0, 0); seg.push(s); }
  p.fighter.playAnim('raise', 0.4);
  A.addFx(grp, m.d, (u) => {
    const P = posOf(p), t = u * m.d, on = p.alive && p.armorGen === gen, inn = Math.min(1, t / 0.35), out = Math.min(1, (m.d - t) / 0.3), yw = yawOf(p), lunge = Math.max(0, 1 - ((t + 0.0001) % 0.5) / 0.22) * (t > 0.5 ? 1 : 0);
    grp.visible = on && p.fighter.group.visible; grp.position.set(P.x, P.y || 0, P.z); grp.rotation.y = yw;
    seg.forEach((s, i) => { const k = i / N, a = Math.PI * 0.92 + (1 - k) * Math.PI * 3.6 + t * 5 * (1 - k), R = 1.0 + (1 - k) * 0.25 + lunge * 0.35 + Math.sin(t * 9 - i * 0.5) * 0.05; s.position.set(Math.sin(a) * R, 0.15 + k * 2.15, Math.cos(a) * R); s.rotation.y = a - Math.PI / 2; s.scale.setScalar(Math.max(0.01, Math.min(1, inn * 2.4 - k * 1.4) * out)); });
    head.position.set(0.55, 2.55 + Math.sin(t * 5) * 0.08, -0.35 + lunge * 0.8); head.rotation.set(0.12, Math.sin(t * 3) * 0.35, 0); beastPose(head, t, 0.2 + lunge * 0.4); head.scale.setScalar(Math.max(0.01, 0.62 * Math.max(0, inn * 2 - 1) * out));
  });
  for (let at = 0.5; at <= m.d; at += 0.5) A.later(at, () => { if (!p.alive || p.armorGen !== gen) return; const P = posOf(p); A.groundRing(P.x, P.y || 0, P.z, GT.pu, m.r, 0.3); A.burst(P.x, (P.y || 0) + 1, P.z, GT.dk, 8, 4, 0.4, 0.1, 0); });
  if (near(m.x, m.z)) A.spName(m.x, m.y + 2.9, m.z, K);
}
// Z: hấp thụ m.n chú linh, hợp nhất thành quả cầu xoáy đen rồi bắn luồng năng lượng đen khổng lồ quét thẳng m.len m
function uzumakiFx(m, p, K) {
  const g = g0(), d = m.d, x = m.x, y = m.y, z = m.z, yw = m.yaw, sx = Math.sin(yw), sz = Math.cos(yw), by = y + 2.2, bx = x + sx * 1.9, bz = z + sz * 1.9, R = 1.35; let eaten = 0, ph = 0, lu = 0;
  p.fighter.playAnim('raise', d + 0.05); A.spName(x, y + 4.2, z, K);
  if (near(x, z, 80)) { A.sayLine(x, y + 4.9, z, K.say, K.ui); A.tone(45, d + 0.7, 'sawtooth', 0.13, 150); }
  A.groundRing(x, y, z, '#7a34e0', 7, 0.6); for (const o of [-1.45, -0.75, 0.75, 1.45]) { const a = yw + o; cursePortal(x + Math.sin(a) * 5, y + 2.4, z + Math.cos(a) * 5, a + Math.PI, 1.1, d * 0.6); }
  const ball = curseBall(5), T = d + 0.18; curseGather({ x, y, z, yw }, m.n, d * 0.96, 5.6, () => [bx, by, bz], (i) => { eaten++; A.burst(bx, by, bz, i % 2 ? '#8a3af0' : '#0c0416', 7, 4, 0.3, 0.14, 0); if (i % 3 === 0) shockRing(bx, by, bz, yw, 0.9, '#7a34e0', 0.25); if (near(x, z)) A.noise(0.06, 0.16, 700 + i * 40); });
  A.addFx(ball, T, (u) => { const t = u * T, dt = Math.max(0, t - lu); lu = t; ph += dt; ball.position.set(bx, by, bz); ball.userData.spin(dt * (1 + ph)); const aim = R * (0.12 + 0.88 * eaten / m.n), c = ball.scale.x === 1 ? 0.1 : ball.scale.x; ball.scale.setScalar(Math.max(0.01, p.alive ? (t > d ? R * (T - t) / 0.18 : c + (aim - c) * Math.min(1, dt * 10)) : c * 0.8)); });
  bodyAura(p, d + 0.8, ['#0c0416', '#7a34e0', '#b46aff'], 0.7);
  A.later(d, () => {
    if (!p.alive) return;
    const L = m.len, W = m.w, dur = 1.05, beam = new THREE.Group(), cyl = (r1, mat) => { const ge = new THREE.LatheGeometry([[0, 0], [0.34, 0.004], [0.56, 0.03], [0.8, 0.12], [1, 0.4], [1, 0.93], [0.7, 0.985], [0, 1]].map(([a, b]) => new THREE.Vector2(a * r1, b)), 30); ge.rotateX(Math.PI / 2); const o = new THREE.Mesh(ge, mat); beam.add(o); return o; };
    p.fighter.playAnim('kame', dur + 0.2);
    const core = cyl(0.84, basic('#07020e', 1, { side: THREE.DoubleSide, depthWrite: true })), mid = cyl(0.95, basic('#4a14a0', 0.14)), out = cyl(1.08, basic('#7a34e0', 0.16));
    // dải năng lượng tím sáng xoắn quanh luồng đen
    const hel = new THREE.Group(); beam.add(hel); for (let i = 0; i < 4; i++) { const pts = []; for (let k = 0; k <= 44; k++) { const v = k / 44, a = v * 13 + i * Math.PI / 2, r = 0.45 + 0.5 * Math.min(1, v * 2.4); pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, v)); } const cv = new THREE.CatmullRomCurve3(pts), ge = new THREE.TubeGeometry(cv, 110, 1, 5, false), a = ge.attributes.position, c = new THREE.Vector3(); for (let s = 0; s <= 110; s++) { cv.getPointAt(s / 110, c); for (let j = 0; j <= 5; j++) { const n = s * 6 + j; a.setXYZ(n, c.x + (a.getX(n) - c.x) * 0.035, c.y + (a.getY(n) - c.y) * 0.035, c.z + (a.getZ(n) - c.z) * 0.035 / 8); } } hel.add(new THREE.Mesh(ge, basic(i % 2 ? '#d8b4ff' : '#9a4aff', 0.95))); }
    const dg = yjDragon(DRG.curse, 30, 0.62); if (near(x, z, 80)) A.sfx.roar(); // hắc long chú linh dẫn đầu, thân quấn quanh luồng đen
    A.addFx(dg.grp, dur, (u) => {
      const k = Math.min(1, u * 5.5), f = Math.max(0, Math.min(1, (1 - u) / 0.28)), l = (L - 1.9) * k + 1.2, at = (s) => { const v = Math.max(0, l - s), a = s * 0.55 - u * 10, r = s < 0.1 ? 0 : W * f * (0.35 + 0.72 * Math.min(1, v / L)) * Math.min(1, s / 2.5), c = Math.cos(a) * r; return [bx + sx * v + sz * c, Math.max(y + 0.5, by - 0.2 + Math.sin(a) * r * 0.75), bz + sz * v - sx * c]; };
      dg.head.position.set(...at(0)); dg.segs.forEach((s, i) => { const d = 0.9 + i * 0.78; s.position.set(...at(d)); s.visible = d < l + 0.5; }); dg.pose([bx + sx * (l + 3), by, bz + sz * (l + 3)], u * dur); dg.size(Math.min(1, f * 1.2)); dg.head.scale.multiplyScalar(1.9); dg.jaw.rotation.x = 0.55;
    });
    const faces = []; for (let i = 0; i < 10; i++) { const c = miniCurse(i); faces.push(c); beam.add(c); }
    const parts = [out, mid, core], op = parts.map((o) => o.material.opacity);
    beam.position.set(bx, by - 0.85, bz); beam.rotation.y = yw; beam.scale.y = 0.5; // dẹt bớt để từ sau lưng vẫn nhìn thấy luồng năng lượng chạy ra xa
    A.addFx(beam, dur, (u) => {
      const k = Math.max(0.02, Math.min(1, u * 5.5)), f = Math.max(0.01, Math.min(1, (1 - u) / 0.28)), w = W * f * (1 + Math.sin(u * 90) * 0.03), l = Math.max(0.1, (L - 1.9) * k);
      for (const [i, o] of parts.entries()) { o.scale.set(w, w, l); o.material.opacity = op[i]; o.rotation.z += 0.1; } hel.scale.set(w, w, l); hel.rotation.z -= 0.32;
      faces.forEach((c, i) => { const v = (i / 10 + u * 1.7) % 1, a = i * 2.4 + u * 9, r = w * (0.5 + 0.55 * v); c.position.set(Math.cos(a) * r, Math.sin(a) * r, v * l); c.rotation.set(0, 0, a); c.scale.setScalar(1.1 * f); c.visible = Math.sin(a) * r + by > y - 0.3; });
      if (Math.random() < 0.9) { const t = Math.random() * l, s = Math.random() < 0.5 ? 1 : -1; A.burst(bx + sx * t + sz * s * w, y + 0.4 + Math.random() * 3, bz + sz * t - sx * s * w, Math.random() < 0.5 ? '#0c0416' : '#8a3af0', 3, 4, 0.6, 0.24, 1); }
      if (near(x, z, 60)) g.shake = Math.max(g.shake, 0.4 * f);
    });
    for (let i = 0; i < 9; i++) A.later(i * 0.03, () => { const t = (i + 1) / 9 * L; if (i % 3 === 2) shockRing(x + sx * t, by - 0.4, z + sz * t, yw, W * 0.9, '#7a34e0', 0.4); A.burst(x + sx * t, y + 0.3, z + sz * t, '#8a7a6a', 9, 7, 0.7, 0.18, 9); });
    A.later(0.2, () => { const ex = x + sx * L, ez = z + sz * L; A.boom(ex, by, ez, 3, '#5a1ea8', 1); A.groundRing(ex, y, ez, '#7a34e0', 6, 0.6); });
    A.boom(bx, by, bz, 2.6, '#7a34e0', 0); if (near(x, z, 80)) { A.sfx.boom(1); A.sfx.smash(); A.noise(1, 0.4, 300); g.shake = Math.max(g.shake, 0.9); }
  });
}

/* ------------------------------------------------------------ Levi Z: Vũ Điệu Tử Thần */
const LV = { ink: '#050407', edge: '#e8f0ff', gray: '#3a3844' };
// đường chém thẳng rất dài, mảnh, dựng nghiêng: viền trắng, lõi đen
function longCut(x, y, z, yaw, len, tilt, life, C = LV) {
  const grp = new THREE.Group(), mk = (w, c, o, dz) => { const g = new THREE.BufferGeometry(), h = len / 2; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -h, 0, w, 0, 0, 0, h, 0, 0, -h, 0, 0, h, 0, -w, 0], 3)); const me = new THREE.Mesh(g, basic(c, o, { side: THREE.DoubleSide })); me.position.x = dz; me.renderOrder = 6; grp.add(me); return me; };
  const ms = [mk(0.34, C.edge, 0.95, 0), mk(0.2, C.ink, 1, 0.01), mk(0.2, C.ink, 1, -0.01)];
  grp.position.set(x, y, z); grp.rotation.order = 'YXZ'; grp.rotation.set(0, yaw, tilt);
  A.addFx(grp, life, (u) => { const k = u < 0.15 ? u / 0.15 : 1; grp.scale.set(1, 1 - u * 0.7, k); ms.forEach((q) => { q.material.opacity = u > 0.5 ? (1 - u) * 2 : 1; }); if (u >= 1) ms.forEach((q) => q.geometry.dispose()); });
}
// bão kiếm bám theo người p: các lưỡi chém cong quay tít quanh tâm, rộng dần lên từ dưới thấp tới K.rad m, kèm nhát chém loé lên khắp vùng
function bladeStorm(p, y, K, sec) {
  const grp = new THREE.Group(), N = 34, CORE = 7, arcs = []; // CORE lưỡi nhỏ quay sát người Levi trên cao
  for (let i = 0; i < N; i++) {
    const core = i < CORE, f = core ? 0 : (i - CORE) / (N - 1 - CORE), r = core ? 1 + i * 0.18 : 2.4 + f * (K.rad * 0.85 - 2.4), len = 0.9 + (i % 3) * 0.45;
    const mat = basic(i % 3 === 0 ? LV.ink : i % 3 === 1 ? '#7a8296' : '#ffffff', 0.85, { side: THREE.DoubleSide });
    const q = new THREE.Mesh(new THREE.RingGeometry(r - 0.22 - f * 0.3, r, 24, 1, 0, len), mat);
    q.rotation.order = 'YXZ'; q.rotation.x = -Math.PI / 2 + ((i % 5) - 2) * 0.07;
    arcs.push({ q, mat, a: i * 2.4, v: core ? 24 : 13 - f * 6, h: core ? K.height + 0.2 + i * 0.28 : 0.3 + ((i * 7) % 11) / 11 * (1.2 + (1 - f) * K.height) }); grp.add(q);
  }
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 72), basic(LV.edge, 0.8, { side: THREE.DoubleSide })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.07; grp.add(rim); // vòng tầm chém
  A.addFx(grp, sec, (u) => {
    const P = posOf(p); grp.position.set(P.x, y, P.z); grp.visible = p.alive && !p.odmFin; rim.scale.setScalar(K.rad); rim.material.opacity = 0.8 * (1 - u * 0.5);
    const t = u * sec, k = Math.min(1, t / 0.7), fade = Math.min(1, (sec - t) / 0.3);
    for (const c of arcs) { c.q.rotation.y = c.a + t * c.v; c.q.position.y = c.h + Math.sin(t * 5 + c.a) * 0.25; c.q.scale.setScalar(0.25 + 0.75 * k); c.mat.opacity = 0.8 * k * fade; }
    if (u >= 1) { arcs.forEach((c) => c.q.geometry.dispose()); rim.geometry.dispose(); }
  });
  for (let i = 1; i * 0.11 < sec; i++) A.later(i * 0.11, () => {
    if (!p.alive || p.odmFin) return;
    const { x, z } = posOf(p), a = Math.random() * 6.28, r = 2 + Math.random() * (K.rad - 3), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
    longCut(px, y + 0.5 + Math.random() * 2.5, pz, Math.random() * 6.28, 3 + Math.random() * 3, (Math.random() - 0.5) * 2.4, 0.22);
    if (i % 3 === 0) { A.burst(px, y + 0.3, pz, '#b8a890', 5, 4, 0.45, 0.12, 5); if (near(x, z)) A.noise(0.06, 0.12, 3200); }
  });
}
function odmStormFx(m, p, K) {
  const g = g0(), me = isMe(p), T = K.time / 1000, F = K.finAt / 1000, x = m.x, y = m.y, z = m.z, a0 = m.yaw + Math.PI, ent = (id) => g.players.get(id) || g.mobs.get(id);
  // người chơi tự lái bằng phím di chuyển (vòng lượn nhỏ cộng thêm vào vị trí), người khác thấy qua vị trí server gửi; K.height m trên chỗ bấm
  const wob = (t) => { const a = a0 + t * 5, r = 0.9 * Math.min(1, t / 0.5); return [Math.sin(a) * r, Math.cos(a) * r]; }, high = (t) => y + (1 - (1 - Math.min(1, t / 0.45)) ** 2) * (K.height + Math.sin(t * 7) * 0.5);
  let from = null, to = null, tF = 0, yw = m.yaw, pp = [x, y, z], hook = 0, w0 = [0, 0];
  // xong chiêu: mở khoá ngay (kể cả khi máy chậm, đồng hồ hiệu ứng trễ hơn server), trả lại phần buff tốc chạy còn dư của chiêu C
  const old = me && g.L.buffT > 0 && g.L.buffK ? { K: g.L.buffK, until: tNow() + g.L.buffT * 1000 } : null, free = () => { if (!me) return; const L = g.L; L.chargeT = 0; L.buffT = old ? Math.max(0, (old.until - tNow()) / 1000) : 0; if (old) L.buffK = old.K; };
  p.odmFin = null; p.fighter.playAnim('odmspin', T + 0.1); bladeStorm(p, y, K, T);
  A.spName(x, y + 2.9, z, K); if (near(x, z, 60)) { A.sayLine(x, y + 3.6, z, K.say, K.c2); A.sfx.dash(); } A.groundRing(x, y, z, LV.ink, K.rad, 0.6);
  if (me) { const L = g.L; L.godT = Math.max(L.godT || 0, T + F + 0.2); L.chargeT = T + F; L.moveUntil = g.t + T; L.dashT = 0; L.stunT = L.freezeT = L.rootT = L.slowT = 0; L.buffK = { atk: K.atk, label: '🌀 Bão Kiếm', spd: L.buffT > 0 && L.buffK ? L.buffK.spd || 0 : 0 }; L.buffT = T + F; A.updateHud(); }
  // vệt bay: dải băng đen viền trắng nối các vị trí vừa đi qua
  const N = 26, hist = [], ribs = [[0.22, LV.edge, 0.5], [0.12, LV.ink, 0.85]].map(([w, c, o]) => { const geo = new THREE.BufferGeometry(), arr = new Float32Array((N - 1) * 18); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3)); const q = new THREE.Mesh(geo, basic(c, o, { side: THREE.DoubleSide })); q.frustumCulled = false; q.renderOrder = w < 0.4 ? 4 : 3; return { q, geo, arr, w, o }; }), rib = new THREE.Group(); ribs.forEach((r) => rib.add(r.q));
  const drawRib = (o) => ribs.forEach(({ q, geo, arr, w, o: oo }) => { arr.fill(0); for (let i = 0; i < hist.length - 1; i++) { const A1 = hist[i], B1 = hist[i + 1], h0 = w * i / N, h1 = w * (i + 1) / N; arr.set([A1[0], A1[1] + h0, A1[2], A1[0], A1[1] - h0, A1[2], B1[0], B1[1] + h1, B1[2], A1[0], A1[1] - h0, A1[2], B1[0], B1[1] - h1, B1[2], B1[0], B1[1] + h1, B1[2]], i * 18); } geo.attributes.position.needsUpdate = true; q.material.opacity = oo * o; });
  const TT = T + F + 0.85; let landed = false; // dư 0,5 giây chờ tin 'odmfin'
  A.addFx(rib, TT, (u) => {
    const t = u * TT; if (u >= 1) ribs.forEach((r) => r.geo.dispose());
    if (!p.alive) { rib.visible = false; return; }
    let P = null;
    const fin = p.odmFin;
    if (!fin && t < T + 0.5) { // đang xoay
      yw = m.yaw + t * 26; const w = wob(t);
      if (me) { const L = g.L; P = [L.x + w[0] - w0[0], high(t), L.z + w[1] - w0[1]]; } else P = [p.x, p.bot ? high(t) : p.y, p.z];
      w0 = w;
    } else if (!landed) {
      if (!from) { const o = fin && ent(fin.tg); if (!o) { landed = true; free(); if (p.bot) p.y = p.ty = y; return; } const Q = posOf(o); tF = t; from = pp.slice(); const dx = Q.x - from[0], dz = Q.z - from[2]; yw = Math.atan2(dx, dz); const l = Math.hypot(dx, dz) + S.lineLen(g.map, Q.x, Q.z, yw, K.past); to = [from[0] + Math.sin(yw) * l, Q.y || 0, from[2] + Math.cos(yw) * l]; p.fighter.playAnim('dashslash', F + 0.35); if (near(Q.x, Q.z, 60)) A.sfx.dash(); }
      const k = Math.min(1, (t - tF) / F), e = k * k; P = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * Math.min(1, k * 1.6), from[2] + (to[2] - from[2]) * e]; if (k >= 1) landed = true;
    }
    if (P) {
      pp = P; hist.push([P[0], P[1] + 1.05, P[2]]); if (hist.length > N) hist.shift();
      if (me) { const L = g.L; L.x = P[0]; L.y = P[1]; L.z = P[2]; if (from) L.vx = L.vz = 0; L.vy = L.kx = L.kz = 0; L.dashT = 0; L.yaw = p.yaw = yw; L.aimT = 0.2; p.x = L.x; p.y = L.y; p.z = L.z; if (landed) { free(); A.sendState(true); } }
      else if (!from && !p.bot) p.yaw = yw;
      else { p.x = p.tx = P[0]; p.y = p.ty = P[1]; p.z = p.tz = P[2]; p.yaw = yw; }
      A.burst(P[0], P[1] + 0.9, P[2], Math.random() < 0.6 ? '#c8c8d2' : LV.gray, 1, 1, 0.5, 0.12, -0.5); // hơi gas
      if (t < T && t >= hook) { hook = t + 0.45; const a = Math.random() * 6.28, end = new THREE.Vector3(P[0] + Math.sin(a) * 13, y + 5 + Math.random() * 3, P[2] + Math.cos(a) * 13), v = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), cb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 5), basic(LV.ink, 0.95)); // dây cáp móc
        A.addFx(cb, 0.32, () => { const Q = posOf(p); v.set(Q.x, (Q.y || 0) + 0.85, Q.z); d.copy(end).sub(v); const l = d.length() || 1; cb.scale.y = l; cb.position.copy(v).addScaledVector(d, 0.5); cb.quaternion.setFromUnitVectors(up, d.divideScalar(l)); }); if (near(x, z)) A.noise(0.08, 0.12, 2200); }
    } else hist.shift();
    drawRib(landed ? Math.max(0, 1 - (t - (tF || T) - F) / 0.35) : 1);
  });
  // từng đợt chém trúng mọi kẻ địch trong vùng
  for (let i = 1; i <= K.n; i++) A.later(T * i / (K.n + 1), () => {
    if (!p.alive || p.odmFin) return; let n = 0;
    const C0 = posOf(p);
    for (const o of [...g.players.values(), ...g.mobs.values()]) { if (n >= 14 || o === p || !o.alive || (me ? !A.isFoe(o) : o !== g.me && !o.mob)) continue; const P = posOf(o), oy = P.y || 0; if (Math.hypot(P.x - C0.x, P.z - C0.z) > K.rad + 1) continue; n++;
      const a = Math.random() * 6.28, tl = (i % 2 ? 1 : -1) * (0.3 + Math.random() * 0.8); longCut(P.x, oy + 1.1, P.z, a, 4.4, tl, 0.24); A.crescent(P.x - Math.sin(a) * 0.8, oy, P.z - Math.cos(a) * 0.8, a, LV.ink, 1.9, 170, tl, 0.22, 1.1);
      A.burst(P.x, oy + 1.1, P.z, i % 2 ? '#b0101c' : LV.edge, 6, 5, 0.35, 0.07, 3); }
    if (n && near(C0.x, C0.z)) { A.sfx.swing(); A.noise(0.05, 0.16, 3600); }
  });
}
// cú chém xuyên mục tiêu chính (server chọn lúc bão kiếm vừa dứt; tg = 0: không còn ai trong tầm)
function odmFinFx(m, p, K) {
  p.odmFin = m; const o = g0().players.get(m.tg) || g0().mobs.get(m.tg); if (!o) return;
  A.later(K.finAt / 1000, () => {
    if (!p.alive) return; const P = posOf(o), oy = P.y || 0, yw = Math.atan2(P.x - m.x, P.z - m.z);
    longCut(P.x, oy + 1.2, P.z, yw, 15, 0.5, 0.6); longCut(P.x, oy + 1.2, P.z, yw, 15, -0.5, 0.6); longCut(P.x, oy + 1.1, P.z, yw + Math.PI / 2, 7, 1.3, 0.45);
    impactStar(P.x, oy + 1.2, P.z, yw, 1.6); A.boom(P.x, oy + 1, P.z, 1.8, LV.edge, 0); groundCrack(P.x, oy, P.z, 2.4, LV.ink);
    A.burst(P.x, oy + 1.2, P.z, '#b0101c', 34, 9, 0.8, 0.13, 7); A.burst(P.x, oy + 1.2, P.z, LV.ink, 24, 7, 0.6, 0.12, 0);
    if (near(P.x, P.z, 65)) { A.sfx.smash(); A.noise(0.4, 0.34, 1400); } shakeNear(P.x, P.z, 26, 0.6);
  });
}

// gọi end() khi hết sec giây, hoặc khi người đó gục giữa chừng thì lúc hồi sinh (không dựng lại mô hình trên xác)
function formUntil(p, sec, end) {
  const t1 = tNow() + sec * 1000; let dead = false, done = false;
  const w = new THREE.Group(); A.addFx(w, 1e6, () => { if (done) return; if (!p.alive) { dead = true; return; } if (dead || tNow() > t1) { done = true; end(); const e = g0().fxs.find((q) => q.obj === w); if (e) e.t = e.life; } });
}

/* ------------------------------------------------------------ Kokushibou (kiếm quỷ trăng) */
const MOON_CUT = { edge: '#ff1e34', ink: '#12030a' };
// phím R: cởi áo (áo rách tung thành mảnh vải tím – đen) hoặc mặc lại
export function moonBare(m) {
  const g = g0(), p = g && g.players.get(m.id); if (!p) return;
  p.bare = !!m.on; const f = p.fighter; if (!f || !f.robe || p.baseProfile) return;
  const P = posOf(p); f.playAnim(p.bare ? 'scream' : 'qguard', p.bare ? 0.6 : 0.4);
  A.later(p.bare ? 0.18 : 0.12, () => {
    if (p.fighter !== f) return; f.setBare(p.bare);
    if (!p.bare) return A.burst(P.x, P.y + 1.2, P.z, '#5c1c94', 10, 3, 0.4, 0.1, 2);
    A.burst(P.x, P.y + 1.3, P.z, '#e0142c', 16, 6, 0.5, 0.12, 0); A.burst(P.x, P.y + 1.3, P.z, '#14060a', 14, 5, 0.6, 0.16, 2);
    const grp = new THREE.Group(), geo = new THREE.PlaneGeometry(0.26, 0.2), mats = ['#5c1c94', '#120c18'].map((c) => basic(c, 1, { side: THREE.DoubleSide })), bits = [];
    for (let i = 0; i < 16; i++) { const q = new THREE.Mesh(geo, mats[i % 2]), a = i * 2.4; q.position.set(P.x, P.y + 1 + (i % 5) * 0.14, P.z); q.rotation.set(a, a * 1.7, a * 0.6); q.scale.setScalar(0.6 + (i % 4) * 0.25); grp.add(q); bits.push({ q, vx: Math.sin(a) * (2 + i % 3), vz: Math.cos(a) * (2 + i % 3), y: q.position.y, w: 3 + i % 5 }); }
    A.addFx(grp, 1.3, (u) => { const t = u * 1.3, d = 1 - Math.exp(-t * 2.4); for (const b of bits) { b.q.position.set(P.x + b.vx * d * 0.6, Math.max(P.y + 0.04, b.y + t * 1.6 - t * t * 2.2), P.z + b.vz * d * 0.6); b.q.rotation.x += 0.02 * b.w; b.q.rotation.y += 0.015 * b.w; } mats.forEach((x) => { x.opacity = u > 0.6 ? (1 - u) / 0.4 : 1; }); if (u >= 1) geo.dispose(); });
    if (near(P.x, P.z)) A.noise(0.22, 0.25, 1500);
  });
}
// một lưỡi trăng khuyết nằm gần ngang: thân đỏ máu + lõi đen + mép đỏ sáng; điểm giữa cung hướng theo +z của nhóm
function crescentBlade(r, op = 1) {
  const grp = new THREE.Group(), mats = [], mk = (ri, ro, c, o, dy) => { const L = Math.PI * 1.1, geo = new THREE.RingGeometry(ri, ro, 24, 1, -Math.PI / 2 - L / 2, L), mat = basic(c, o * op, { side: THREE.DoubleSide }), q = new THREE.Mesh(geo, mat); q.rotation.x = -Math.PI / 2; q.position.set(0, dy, -r * 0.6); mats.push([mat, o * op]); grp.add(q); };
  mk(r * 0.5, r, '#d80f28', 0.85, 0); mk(r * 0.72, r * 0.93, '#12030a', 0.95, 0.01); mk(r, r * 1.08, '#ff6a5e', 0.95, -0.01);
  grp.userData.fade = (k) => mats.forEach(([m, o]) => { m.opacity = o * k; });
  grp.userData.free = () => grp.children.forEach((q) => q.geometry.dispose());
  return grp;
}
function flyCrescent(x, y, z, yaw, len, r, life, roll) {
  const q = crescentBlade(r); q.rotation.order = 'YXZ'; q.rotation.set(0, yaw, roll);
  A.addFx(q, life, (u) => { const d = 0.8 + u * (len - 0.8); q.position.set(x + Math.sin(yaw) * d, y, z + Math.cos(yaw) * d); q.scale.setScalar(0.6 + u * 0.6); q.userData.fade(u > 0.7 ? (1 - u) / 0.3 : 1); if (u >= 1) q.userData.free(); });
}
// vầng trăng khuyết đỏ treo đứng, mặt quay theo yaw: đĩa trăng nhạt + bóng đen khuyết + quầng đỏ. set(k): độ đậm
function moonDisc(r) {
  const grp = new THREE.Group(), mats = [], mk = (geo, c, o, x, z, ex) => { const mt = basic(c, o, { side: THREE.DoubleSide, ...ex }), q = new THREE.Mesh(geo, mt); q.position.set(x, x * 0.4, z); mats.push([mt, o]); grp.add(q); };
  mk(new THREE.CircleGeometry(r * 1.35, 40), '#e0142c', 0.28, 0, -0.04, ADD2); mk(new THREE.CircleGeometry(r, 40), '#ffd8cc', 0.9, 0, 0); mk(new THREE.CircleGeometry(r * 0.88, 40), '#1a040b', 0.96, r * 0.24, 0.03);
  grp.userData.fade = (k) => mats.forEach(([m, o]) => { m.opacity = o * k; }); grp.userData.free = () => grp.children.forEach((q) => q.geometry.dispose());
  return grp;
}
// bóng người (chụp dáng hiện tại của nhân vật) đặt ở (x, y, z) quay về yaw
function moonGhost(p, x, y, z, yaw, life, o = 0.6, c = '#b01026') {
  const f = p.fighter, v = f.group.visible; f.group.visible = true; const G = A.ghostImage(f, c, life, o); f.group.visible = v; if (!G) return null;
  const q = f.group.position, a = yaw - f.group.rotation.y, s = Math.sin(a), k = Math.cos(a); G.rotation.y = a; G.position.set(x - (q.x * k + q.z * s), y - q.y, z - (-q.x * s + q.z * k)); return G;
}
// Q Nguyệt Ảnh Bộ: thân tan thành vầng trăng lướt xuyên mục tiêu, hiện hình sau lưng, nhát chém bung ra K.n lưỡi nguyệt nha
function moonStepFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, x2 = m.x2, z2 = m.z2, y2 = yAt(x2, z2), d = m.d, yw = m.yaw, len = Math.hypot(x2 - x, z2 - z), ev = K.every / 1000, T0 = d + 0.06;
  const face = () => { const o = m.tg && objOf(m.tg), P = o && o.alive !== false && posOf(o), Q = posOf(p); return P ? Math.atan2(P.x - Q.x, P.z - Q.z) : p.yaw; };
  p.shadeUntil = tNow() + d * 1000; p.yaw = yw; if (isMe(p)) { const L = g0().L; L.yaw = yw; L.godT = Math.max(L.godT || 0, d + 0.12); L.aimT = T0 + K.n * ev + 0.1; }
  const G = moonGhost(p, x, y, z, yw, 0.45, 0.55); if (G) A.burst(x, y + 1.1, z, '#14060a', 22, 4, 0.6, 0.13, -1);
  const disc = moonDisc(1.25); disc.rotation.y = yw + Math.PI / 2; A.addFx(disc, d + 0.22, (u) => { const t = u * (d + 0.22), k = Math.min(1, t / d); disc.position.set(x + (x2 - x) * k, y + (y2 - y) * k + 1.3, z + (z2 - z) * k); disc.scale.setScalar(t > d ? 1 + (t - d) * 5 : 0.6 + k * 0.4); disc.userData.fade(t > d ? 1 - (t - d) / 0.22 : 1); if (u >= 1) disc.userData.free(); });
  const n = Math.max(3, Math.round(len / 1.5)); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, gx = x + (x2 - x) * k, gz = z + (z2 - z) * k, gy = y + (y2 - y) * k; A.later(d * k, () => { moonGhost(p, gx, gy, gz, yw, 0.32, 0.4, i % 2 ? '#e0142c' : '#1a040b'); A.burst(gx, gy + 1, gz, i % 2 ? '#e0142c' : '#ffd8cc', 5, 3, 0.4, 0.1, 0); }); }
  longCut((x + x2) / 2, (y + y2) / 2 + 1.1, (z + z2) / 2, yw, len + 2, 0.2, 0.4, MOON_CUT);
  if (near(x, z) || near(x2, z2)) { A.spName(x, y + 2.9, z, K); A.sfx.blink(); A.sfx.dash(); A.noise(0.16, 0.22, 2600); }
  A.later(d, () => {
    if (!p.alive) return; if (!isMe(p)) { p.x = p.tx = x2; p.z = p.tz = z2; }
    const w = face(); p.yaw = w; if (isMe(p)) g0().L.yaw = w; p.fighter.playAnim('sweep', 0.32); A.groundRing(x2, y2, z2, K.c, 2.4, 0.4); A.crescent(x2, y2, z2, w, '#ff5a60', 4.2, 210, 0.3, 0.34, 1.15); A.crescent(x2, y2, z2, w, '#12030a', 3.8, 200, 0.3, 0.38, 1.18);
    if (near(x2, z2)) { A.sfx.swing(); A.sfx.smash(); } shakeNear(x2, z2, 20, 0.3);
  });
  for (let i = 0; i < K.n; i++) A.later(T0 + i * ev, () => {
    if (!p.alive) return; const P = posOf(p), w = face(), side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) / (K.n / 2), a = w + side * K.arc * Math.PI / 360 * 0.85; p.yaw = w; if (isMe(p)) g0().L.yaw = w;
    if (i % 3 === 2) p.fighter.playAnim(i % 2 ? 'backslash' : 'slash', ev * 3 + 0.05);
    flyCrescent(P.x, (P.y || 0) + 0.9 + (i % 3) * 0.35, P.z, a, K.len, 1.5 + (i % 3) * 0.3, 0.42, side * 0.9 + (i % 2 ? 0.35 : -0.35)); if (near(P.x, P.z)) A.noise(0.07, 0.2, 2600 + i * 90);
  });
}
// E: vầng trăng đỏ mọc lên phía trước trên cao (không che người ra chiêu), nhát vung sinh ra rồng nguyệt nha khổng lồ: thân rồng đỏ đen gắn trăng khuyết dọc sống lưng, trăng khuyết xoay quanh, cày nát mặt đất
function moonDragonFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, yaw = m.yaw, sx = Math.sin(yaw), sz = Math.cos(yaw), T = m.fly, fade = 0.5, N = 26, R = 1;
  p.fighter.playAnim('raise', m.d); if (near(x, z, 60)) A.spName(x, y + 3, z, K);
  A.lineWarn(x, z, yaw, m.len, K.w * 2, K.c, m.d);
  const disc = moonDisc(3); disc.rotation.y = yaw + Math.PI; A.addFx(disc, m.d + 0.6, (u) => { const t = u * (m.d + 0.6); disc.position.set(x + sx * 7, y + 5.4 * Math.min(1, t / m.d) + 0.6, z + sz * 7); disc.scale.setScalar(Math.min(1, t / m.d)); disc.userData.fade(t > m.d ? 1 - (t - m.d) / 0.6 : 1); if (u >= 1) disc.userData.free(); });
  gatherTo(() => { const P = posOf(p); return [P.x + sx, (P.y || 0) + 2, P.z + sz]; }, m.d, '#e0142c', 22);
  A.later(m.d, () => {
    p.fighter.playAnim('dashslash', 0.45); A.crescent(x, y, z, yaw, '#ff5a60', 7, 230, -0.5, 0.45, 1.4); A.crescent(x, y, z, yaw, '#12030a', 6.4, 220, -0.5, 0.5, 1.45);
    const { grp, head, jaw, segs, SPC, pose, size } = yjDragon(DRG.moon, N, R), blades = [], orbit = [];
    segs.forEach((s, i) => { if (i % 2 || i > N - 5) return; const b = crescentBlade(2.5 - i * 0.05, 0.95); b.rotation.set(0, 0, (i % 4 ? 0.5 : -0.5)); s.add(b); blades.push(b); }); // trăng khuyết mọc hai bên thân
    for (let i = 0; i < 9; i++) { const b = crescentBlade(1.1 + (i % 3) * 0.35, 0.95); b.rotation.order = 'YXZ'; orbit.push(b); grp.add(b); }
    const v = m.len / T, lead = 1.5; let nx = 0;
    const at = (d, t) => { const over = Math.max(0, d - m.len), w = Math.sin(d * 0.36 - t * 9) * 1.5; return [x + sx * d + sz * w, y + 2.1 + Math.sin(d * 0.3 + t * 6) * 0.6 + over * over * 0.05, z + sz * d - sx * w]; };
    A.addFx(grp, T + fade, (u) => {
      const t = u * (T + fade), front = lead + v * t, f = t > T ? Math.max(0, 1 - (t - T) / fade) : 1, h = at(front, t); head.position.set(...h);
      segs.forEach((s, i) => { const d = front - (i + 1) * SPC; s.position.set(...at(d, t)); s.visible = d > 0.5; }); pose(at(front + 0.8, t), t); size(Math.min(1, 0.35 + t * 7) * f); jaw.rotation.x = 0.6 + Math.sin(t * 24) * 0.2;
      orbit.forEach((b, i) => { const d = front - i * 2.1, a = t * 11 + i * 2.1, q = at(d, t); b.visible = d > 0; b.position.set(q[0] + sz * Math.cos(a) * 2.7, q[1] + Math.sin(a) * 1.7, q[2] - sx * Math.cos(a) * 2.7); b.rotation.set(0, yaw, a); b.userData.fade(f); }); blades.forEach((b) => b.userData.fade(f));
      if (t >= nx && t < T) { nx = t + 0.05; A.burst(h[0], h[1], h[2], '#e0142c', 8, 7, 0.45, 0.2, 0); A.burst(h[0], y + 0.2, h[2], '#8a7a6a', 6, 7, 0.7, 0.24, 7); longCut(h[0] + rnd(-2, 2), y + rnd(0.5, 3), h[2] + rnd(-2, 2), yaw + rnd(-0.7, 0.7), rnd(4, 6.5), rnd(-1, 1), 0.3, MOON_CUT); shakeNear(h[0], h[2], 16, 0.25); }
      if (u >= 1) [...blades, ...orbit].forEach((b) => b.userData.free());
    });
    longCut(x + sx * m.len / 2, y + 0.12, z + sz * m.len / 2, yaw, m.len, 1.45, 1.1, MOON_CUT); // vết chém dài trên mặt đất
    if (near(x, z, 70)) { A.sfx.roar(); A.sfx.dash(); A.noise(T, 0.35, 900); A.tone(180, T, 'sawtooth', 0.08, -120); } shakeNear(x, z, 24, 0.4);
  });
}
// C: phân thân nguyệt ảnh toả ra quanh người, thân thật mờ ảo trong vòng trăng khuyết suốt m.d giây
function moonCloneFx(m, p, K) {
  const N = 4, grp = new THREE.Group(), arcs = [], y = m.y || 0, tok = p.moonFx = {}; let gt = 0;
  for (let i = 0; i < N; i++) { const q = crescentBlade(0.8, 0.85); q.rotation.order = 'YXZ'; arcs.push(q); grp.add(q); }
  p.fighter.playAnim('spin3', 0.4); if (near(m.x, m.z)) { A.spName(m.x, y + 2.9, m.z, K); A.sfx.blink(); A.noise(0.14, 0.18, 2400); }
  const disc = moonDisc(1.6); A.addFx(disc, 0.5, (u) => { const P = posOf(p); disc.position.set(P.x + Math.sin(p.yaw) * 1.4, (P.y || 0) + 1.9, P.z + Math.cos(p.yaw) * 1.4); disc.rotation.y = p.yaw + Math.PI; disc.scale.setScalar(0.4 + u * 0.9); disc.userData.fade(1 - u); if (u >= 1) disc.userData.free(); });
  for (let i = 0; i < K.n; i++) { const a = p.yaw + (i / K.n) * PI2 + 0.5; for (let j = 1; j <= 3; j++) A.later(j * 0.05, () => moonGhost(p, m.x + Math.sin(a) * j * 0.9, y, m.z + Math.cos(a) * j * 0.9, a, 0.35, 0.26 + j * 0.1, j === 3 ? '#a80e22' : '#3a0814')); }
  A.groundRing(m.x, y, m.z, K.c, 3, 0.45);
  A.addFx(grp, m.d, (u) => {
    const P = posOf(p), t = u * m.d, f = u > 0.85 ? (1 - u) / 0.15 : 1, on = p.alive && p.moonFx === tok; grp.visible = on;
    arcs.forEach((q, i) => { const a = t * 6 + i * PI2 / N; q.position.set(P.x + Math.sin(a) * 1.4, (P.y || 0) + 1 + Math.sin(t * 5 + i) * 0.4, P.z + Math.cos(a) * 1.4); q.rotation.set(0, a, 0.5 * (i % 2 ? 1 : -1)); q.userData.fade(f); });
    if (on && t >= gt) { gt = t + 0.16; const a = t * 9, r = 0.8 + Math.random() * 0.5; moonGhost(p, P.x + Math.sin(a) * r, P.y || 0, P.z + Math.cos(a) * r, yawOf(p) + rnd(-0.5, 0.5), 0.3, 0.4, Math.random() < 0.5 ? '#e0142c' : '#1a040b'); }
    if (u >= 1) arcs.forEach((q) => q.userData.free());
  });
  if (isMe(p)) { const L = g0().L; L.cCh = m.n; if (m.n <= 0 && !(L.cCd > 0)) L.cCd = K.cd; A.updateHud(); banner('🌙 Nguyệt ảnh: né mọi đòn và chém trả ' + String(m.d).replace('.', ',') + ' giây' + (m.n ? ' · còn ' + m.n + ' lượt' : ''), K.ui, 1.3); }
}
// một phân thân hiện ra ở (m.x, m.z) chém vào (m.x2, m.z2); m.cnt: đòn chém trả
function moonCutFx(m, p) {
  const x = m.x2, y = (m.y || 0) + 1.1, z = m.z2; moonGhost(p, m.x, m.y || 0, m.z, m.yaw, 0.5, 0.75, m.cnt ? '#ff2a3c' : '#c01228'); A.burst(m.x, y, m.z, '#14060a', 12, 3, 0.5, 0.12, -1);
  A.crescent(m.x, m.y || 0, m.z, m.yaw, '#ff5a60', 2.8, 170, m.cnt ? 0.8 : 0.3, 0.26, 1.1);
  A.later(0.07, () => { for (let i = 0; i < (m.cnt ? 2 : 1); i++) longCut(x, y, z, m.yaw + Math.PI / 2, m.cnt ? 4.6 : 3.4, i ? -0.8 : 0.7, 0.26, MOON_CUT); impactStar(x, y, z, m.yaw, m.cnt ? 1.1 : 0.7); A.burst(x, y, z, '#e0142c', m.cnt ? 16 : 9, 6, 0.35, 0.11, 0); if (near(x, z)) { A.sfx.swing(); A.noise(0.08, 0.24, 3200); } });
}
// Z: bùng nổ lúc biến hình + vòng trăng khuyết quay quanh người suốt K.form giây (đi theo người)
function moonStormFx(m, p, K) {
  const g = g0(), grp = new THREE.Group(), arcs = [], N = 18;
  p.fighter.playAnim('scream', 0.8); A.spName(m.x, m.y + 3.2, m.z, K); if (near(m.x, m.z, 60)) { A.sayLine(m.x, m.y + 3.9, m.z, K.say, K.c2); A.boom(m.x, m.y + 0.2, m.z, 4, K.c, 0); A.tone(120, 0.7, 'sawtooth', 0.08, 90); }
  for (let i = 0; i < N; i++) { const f = i / (N - 1), q = crescentBlade(0.7 + f * 1.1, 0.8); q.rotation.order = 'YXZ'; arcs.push({ q, r: 2.2 + f * (m.r - 3), a: i * 2.4, v: 4.2 - f * 2.4, h: 0.5 + (i * 7 % 11) / 11 * 3 }); grp.add(q); }
  A.addFx(grp, m.d, (u) => {
    const t = u * m.d, P = posOf(p), on = p.alive && (t < 0.3 || !!p.baseProfile); grp.visible = on;
    const k = Math.min(1, t / 0.6);
    for (const c of arcs) { const a = c.a + t * c.v; c.q.position.set(P.x + Math.sin(a) * c.r * k, P.y + c.h + Math.sin(t * 3 + c.a) * 0.3, P.z + Math.cos(a) * c.r * k); c.q.rotation.set(0, a + Math.PI / 2, Math.sin(t * 2 + c.a) * 0.5); }
    if (u >= 1) arcs.forEach((c) => c.q.userData.free());
  });
}
function moonWaveFx(m, p, K) {
  const P = posOf(p);
  A.groundRing(P.x, P.y, P.z, K.c, m.r, m.fin ? 0.8 : 0.45);
  for (let i = 0, n = m.fin ? 16 : 5; i < n; i++) { const a = Math.random() * 6.28, d = 2 + Math.random() * (m.r - 3), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; longCut(x, P.y + 0.6 + Math.random() * 2.2, z, Math.random() * 6.28, 3 + Math.random() * 3, (Math.random() - 0.5) * 2.4, 0.25, MOON_CUT); }
  if (m.fin) { for (let j = 0; j < 14; j++) flyCrescent(P.x, P.y + 1.2, P.z, j * 6.28 / 14, m.r, 1.6, 0.5, (j % 2 ? 0.5 : -0.5)); if (near(P.x, P.z, 60)) A.boom(P.x, P.y + 1, P.z, 5, K.c, 0); }
  if (near(P.x, P.z)) A.noise(0.12, m.fin ? 0.45 : 0.18, 2200);
}

/* ------------------------------------------------------------ Chainsaw Man (Denji) */
const CS = { or: '#ff6a1a', red: '#d01020', blood: '#a00810', spark: '#ffd27a' };
function sawSparks(x, y, z, n = 8) { A.burst(x, y, z, CS.spark, n, 6, 0.25, 0.06, 6); A.burst(x, y, z, CS.blood, Math.ceil(n * 0.7), 4, 0.5, 0.09, 9); }
function sawRev(x, z, sec = 0.4) { if (near(x, z)) { A.tone(95, sec, 'sawtooth', 0.07, 60); A.noise(sec, 0.12, 2400); } }
const RED_PAL = [['#5a0008', 1.7, 0.5], ['#ff0a1c', 0.9, 1], ['#ffb0a8', 0.24, 1]];
// tia sét gấp khúc từ a tới b ([x, y, z]), có nhánh con; pal: [màu, bề dày, độ đậm] của viền – thân – lõi (mặc định đỏ). w: bề dày. Hoà trộn thường để không bị trắng xoá trên nền cát
function redBolt(a, b, w = 0.07, life = 0.24, branch = 2, pal = RED_PAL) {
  const A0 = new THREE.Vector3(...a), B0 = new THREE.Vector3(...b), lines = [], jag = (p, q, n, j) => { const r = []; for (let i = 0; i <= n; i++) { const k = i && i < n ? j : 0; r.push(p.clone().lerp(q, i / n).add(new THREE.Vector3((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k))); } return r; };
  const len = A0.distanceTo(B0), main = jag(A0, B0, Math.max(4, Math.min(11, Math.round(len * 2.2))), Math.min(0.9, len * 0.26)); lines.push([main, 1]);
  for (let i = 0; i < branch; i++) { const s = main[1 + ((Math.random() * (main.length - 2)) | 0)], r = len * 0.3; lines.push([jag(s, s.clone().add(new THREE.Vector3((Math.random() - 0.5) * r * 2, (Math.random() - 0.4) * r, (Math.random() - 0.5) * r * 2)), 4, r * 0.3), 0.55]); }
  const grp = new THREE.Group(), d = new THREE.Vector3(), s1 = new THREE.Vector3(), s2 = new THREE.Vector3();
  pal.forEach(([col, k, o], li) => {
    const P = [];
    for (const [pts, m] of lines) for (let i = 0; i < pts.length - 1; i++) { // mỗi đoạn là hai dải vuông góc nhau, thon dần về cuối
      const p = pts[i], q = pts[i + 1], h0 = w * k * m * (1 - i / pts.length * 0.6), h1 = w * k * m * (1 - (i + 1) / pts.length * 0.6); d.subVectors(q, p).normalize(); s1.set(0, 1, 0); if (Math.abs(d.y) > 0.9) s1.set(1, 0, 0); s1.cross(d).normalize(); s2.crossVectors(d, s1);
      for (const s of [s1, s2]) { const v = (c, h) => P.push(c.x + s.x * h, c.y + s.y * h, c.z + s.z * h); v(p, h0); v(p, -h0); v(q, h1); v(p, -h0); v(q, -h1); v(q, h1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const me = new THREE.Mesh(g, basic(col, o, { side: THREE.DoubleSide })); me.renderOrder = 3 + li; grp.add(me);
  });
  A.addFx(grp, life, (u) => { grp.visible = u < 0.45 || Math.sin(u * 45) > -0.2; if (u >= 1) grp.children.forEach((c) => c.geometry.dispose()); });
}
// sét đỏ giật từ trên trời xuống (x, y, z)
function redStrike(x, y, z, h = 9, w = 0.16) { redBolt([x + (Math.random() - 0.5) * 3, y + h, z + (Math.random() - 0.5) * 3], [x, y + 0.05, z], w, 0.34, 4); A.burst(x, y + 0.2, z, CS.red, 8, 5, 0.4, 0.12, 5); }
// n tia sét đỏ toả quanh (x, y, z) trong bán kính r
function redArcs(x, y, z, r, n, w = 0.06) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = r * (0.6 + Math.random() * 0.4); redBolt([x, y, z], [x + Math.sin(a) * q, Math.max(0.1, y + (Math.random() - 0.5) * r), z + Math.cos(a) * q], w, 0.2 + Math.random() * 0.1, 1); } }
// sét đỏ bò trên người trong sec giây; s: cỡ người, rate: số tia mỗi giây
function redBody(p, sec, s, rate, live) {
  let next = 0;
  A.addFx(new THREE.Group(), sec, (u) => { const t = u * sec; if (t < next || !live() || !p.fighter.group.visible) return; next = t + (0.6 + Math.random() * 0.8) / rate;
    const P = posOf(p), a = Math.random() * 6.28, b = a + 1 + Math.random() * 1.6, r = 0.55 * s, y0 = P.y + (0.2 + Math.random() * 1.7) * s, y1 = P.y + (0.2 + Math.random() * 1.8) * s; redBolt([P.x + Math.sin(a) * r, y0, P.z + Math.cos(a) * r], [P.x + Math.sin(b) * r * 1.6, y1, P.z + Math.cos(b) * r * 1.6], 0.045 * s, 0.2, 1); });
}
// Q: lao thẳng, lưỡi cưa xé dọc đường
function sawDashFx(m, p, K) {
  const x = m.x, y = m.y, z = m.z, yw = m.yaw, d = m.d, sx = Math.sin(yw), sz = Math.cos(yw);
  p.fighter.playAnim('dashslash', d + 0.3); sawRev(x, z, d + 0.4);
  ghostTrail(p, d + 0.1, CS.or, 0.8, 0.3, 0.35);
  for (let i = 0; i < m.n; i++) A.later(d * 0.5 + i * m.ev, () => {
    const P = posOf(p);
    for (let k = 0; k < 2; k++) A.crescent(P.x, P.y, P.z, yw, k ? '#ffffff' : CS.or, 2.6 - k * 0.3, 150, (i % 2 ? 0.7 : -0.7) + k * 0.1, 0.22, 1.1);
    for (let j = 0; j < 4; j++) { const t = Math.random() * m.len; sawSparks(x + sx * t, y + 1, z + sz * t, 4); }
    redArcs(P.x + sx * 1.2, P.y + 1.2, P.z + sz * 1.2, 2.4, 3, 0.07); const q0 = Math.random() * m.len * 0.6, q1 = q0 + m.len * 0.4; redBolt([x + sx * q0, y + 0.3, z + sz * q0], [x + sx * q1, y + 0.6 + Math.random(), z + sz * q1], 0.09, 0.3, 3); // sét đỏ chạy dọc đường lao
  });
  A.later(d, () => { const P = posOf(p); sawSparks(P.x + sx, P.y + 1.1, P.z + sz, 14); redStrike(P.x + sx * 1.5, P.y, P.z + sz * 1.5); if (near(P.x, P.z)) A.noise(0.25, 0.28, 3000); if (p === g0().me) g0().shake = Math.max(g0().shake, 0.25); });
}
// Q lúc thức tỉnh – Chainsaw Blitz: hoá vệt đỏ đen lao vút, mỗi nhát là một dấu X cưa khổng lồ in dọc đường lao, nhát cuối cả đường toé sét đỏ và máu
function sawBlitzFx(m, p, K) {
  const { x, y, z, yaw: yw, d, len } = m, sx = Math.sin(yw), sz = Math.cos(yw), at = (q, s = 0) => [x + sx * q + sz * s, z + sz * q - sx * s];
  sawRev(x, z, d + 0.6); if (near(x, z)) A.sfx.dash();
  ghostTrail(p, d + 0.08, CS.red, 1.1, 0.4, 0.5); groundCrack(x, y, z, 2, CS.red); shockRing(x + sx, y + 1.5, z + sz, yw, 1.3, CS.red, 0.35);
  // hai rãnh cưa cháy đỏ xé mặt đất và luồng gió đỏ theo thân
  const trail = new THREE.Group(), mats = [[-0.9, 0.07, 0.16, CS.or, 0.9], [0.9, 0.07, 0.16, CS.or, 0.9], [-0.95, 1.5, 0.07, CS.red, 0.7], [0.95, 1.5, 0.07, CS.red, 0.7], [-0.6, 2.2, 0.05, '#ffffff', 0.6], [0.6, 2.2, 0.05, '#ffffff', 0.6]].map(([s, h, w, c, o]) => { const g = new THREE.BoxGeometry(w, w, 1); g.translate(s, h, 0.5); const mt = basic(c, o); trail.add(new THREE.Mesh(g, mt)); return [mt, o]; });
  trail.position.set(x, y, z); trail.rotation.y = yw;
  A.addFx(trail, d + 0.55, (u) => { const T = u * (d + 0.55), a = Math.min(1, T / d), b = Math.max(0, (T - 0.2) / (d + 0.35)); trail.position.set(x + sx * len * b, y, z + sz * len * b); trail.scale.z = Math.max(0.01, len * (a - b)); for (const [mt, o] of mats) mt.opacity = o * (1 - u * u); });
  for (let i = 0; i < m.n; i++) A.later(d * K.from + i * m.ev, () => {
    const last = i === m.n - 1, q = Math.min(len + 0.8, len * Math.min(1, K.from + i * m.ev / d) * (i * m.ev > d ? 0.25 + ((i * 0.37) % 0.75) : 1) + 0.8), [cx, cz] = at(q);
    for (const s of [-1, 1]) { A.crescent(cx - sx * 1.5, y, cz - sz * 1.5, yw, CS.red, 4.1, 120, s * 0.85, 0.26, 1.5); A.crescent(cx - sx * 1.5, y, cz - sz * 1.5, yw, s > 0 ? '#ffffff' : CS.spark, 3.5, 105, s * 0.85, 0.2, 1.5); }
    sawSparks(cx, y + 1.4, cz, 9); redArcs(cx, y + 1.4, cz, 2.6, 2, 0.07); if (near(cx, cz)) { A.sfx.swing(); A.noise(0.07, 0.2, 2600 + (i % 3) * 500); A.tone(150 + (i % 2) * 40, 0.08, 'sawtooth', 0.07, 60); }
    if (!last) return;
    for (let j = 0; j < 4; j++) { const [ax, az] = at(len * (j + 0.6) / 4); redStrike(ax, y, az, 9, 0.17); A.burst(ax, y + 1.2, az, CS.blood, 16, 7, 0.55, 0.14, 8); sawSparks(ax, y + 1.1, az, 8); }
    const [a0, b0] = at(0, -0.4), [a1, b1] = at(len + 1, 0.4); redBolt([a0, y + 1.1, b0], [a1, y + 1.3, b1], 0.2, 0.34, 5); if (near(cx, cz)) { A.sfx.smash(); A.noise(0.3, 0.3, 3000); } shakeNear(cx, cz, 28, 0.45);
  });
}
// E lúc thức tỉnh – Devil's Devour: hàm cưa khổng lồ sập từ bên hông (thấy nghiêng), ngoạm giữ mục tiêu, xích cưa nghiền rồi giật xé
function devourFx(m, p, K) {
  const D = K.dash / 1000, at = D + K.grab / 1000, ev = K.every / 1000, end = at + (K.n - 1) * ev + K.wind / 1000, y = m.y || 0, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), f = p.fighter, live = () => p.alive && p.fighter === f;
  const o = g0().players.get(m.tg) || g0().mobs.get(m.tg), R = o && o.k === 'boss' ? 1.6 : 1, gap = K.reach + 0.5 * R, tx = m.x2 + fx * gap, tz = m.z2 + fz * gap, cy = y + 1.25 * R;
  if (!isMe(p)) A.addFx(new THREE.Group(), D, (u) => { if (!live()) return; p.x = p.tx = m.x + (m.x2 - m.x) * u; p.z = p.tz = m.z + (m.z2 - m.z) * u; });
  ghostTrail(p, D + 0.05, CS.red, 1.1, 0.35, 0.5); sawRev(m.x, m.z, end); if (near(m.x, m.z)) A.sfx.dash();
  A.later(D, () => { if (live()) f.playAnim('sawdevour', end - D + 0.35); });
  const J = sawJaws(), SC = 1.05 * R, face = m.yaw - Math.PI / 2 - 0.35, hx = Math.sin(face), hz = Math.cos(face), T0 = D - 0.16, life = end + 0.55 - T0; J.group.rotation.order = 'YXZ'; // bản lề bên trái, chếch ra sau mục tiêu; mũi hàm chĩa sang phải (không che người tung chiêu)
  A.later(Math.max(0, T0), () => A.addFx(J.group, life, (u) => {
    const T = T0 + u * life, inn = Math.min(1, (T - T0) / 0.14), bite = T - end; let open;
    if (T < D) open = 0.95 * inn; else if (T < at - 0.05) open = 0.95 - 0.7 * Math.min(1, (T - D) / 0.07); // há to rồi sập
    else if (T < end - K.wind / 1000 + 0.06) open = 0.13 + 0.17 * Math.abs(Math.cos((T - at) / ev * Math.PI)) * 1; // nhai: ngậm đúng nhịp nghiền
    else if (bite < 0) { const k = Math.min(1, (T - (end - K.wind / 1000 + 0.06)) / 0.2); open = 0.2 + 0.85 * k; if (bite > -0.06) open = 1.05 * -bite / 0.06; } else open = 0.02;
    const shake = T > at && bite < 0 ? 0.05 : 0, rip = bite > 0 ? Math.min(1, bite / 0.3) : 0, s = SC * (0.35 + 0.65 * inn) * (rip > 0 ? 1.12 : 1) * (bite > 0.25 ? Math.max(0.01, 1 - (bite - 0.25) / 0.3) : 1);
    J.up.rotation.x = -open * 0.62; J.lo.rotation.x = open * 0.5; J.group.scale.setScalar(s);
    const back = 2.55 * SC; J.group.position.set(tx - hx * back + (Math.random() - 0.5) * shake, cy + rip * 0.5 + (1 - inn) * 1.5 + (Math.random() - 0.5) * shake, tz - hz * back + (Math.random() - 0.5) * shake);
    J.group.rotation.set(-rip * 0.25, face, bite > 0 ? Math.sin(rip * 9) * 0.22 : 0); J.run(Math.floor(T * 34));
  }));
  A.later(D + 0.07, () => { A.groundRing(tx, y, tz, CS.red, 3.4, 0.45); groundCrack(tx, y, tz, 2.6, CS.red); A.burst(tx, cy, tz, CS.blood, 22, 7, 0.5, 0.14, 7); sawSparks(tx, cy, tz, 14); if (near(tx, tz)) { A.sfx.smash(); A.noise(0.2, 0.3, 900); } shakeNear(tx, tz, 25, 0.35); });
  for (let i = 0; i < K.n; i++) A.later(at + i * ev, () => {
    sawSparks(tx, cy + 0.3, tz, 14); A.burst(tx, cy, tz, CS.blood, 22, 6, 0.6, 0.16, 9); redArcs(tx, cy, tz, 2.8, 3, 0.08);
    if (near(tx, tz)) { A.noise(0.13, 0.26, 2400 + i * 250); A.tone(80 + i * 10, 0.15, 'sawtooth', 0.12, 40); } shakeNear(tx, tz, 22, 0.18);
  });
  A.later(end, () => { // cắn xé
    A.burst(tx, cy, tz, CS.blood, 70, 11, 0.9, 0.22, 10); A.burst(tx, cy, tz, '#0c0a0e', 26, 7, 0.8, 0.24, 6); sawSparks(tx, cy, tz, 26); impactStar(tx, cy, tz, m.yaw, 2.8);
    for (const s of [-1, 1]) A.crescent(tx - fx, y, tz - fz, m.yaw, s > 0 ? CS.red : '#ffffff', 4.6, 150, s * 1.0, 0.34, 1.3); shockRing(tx, cy, tz, m.yaw, 1.6, CS.red, 0.45); waveRing(tx, y, tz, 5.5, CS.red, 0.5); groundCrack(tx, y, tz, 4, CS.red);
    for (let i = -1; i <= 1; i++) { const a = m.yaw + i * 0.9; redStrike(tx + Math.sin(a) * 2.2, y, tz + Math.cos(a) * 2.2, 10, 0.13); } // sét giáng sau lưng mục tiêu, không che màn hình
    if (near(tx, tz, 60)) { A.sfx.smash(); A.sfx.roar && A.sfx.roar(); A.noise(0.5, 0.4, 700); A.tone(60, 0.5, 'sawtooth', 0.2, -20); } shakeNear(tx, tz, 32, 0.7);
  });
}
// E: dang tay xoay liên tục, hai vòng cưa quay quanh người
function sawSpinFx(m, p, K) {
  const d = m.d, until = p.sawSpinUntil = tNow() + d * 1000, live = () => p.sawSpinUntil === until && p.alive;
  p.fighter.playAnim('odmspin', d); sawRev(m.x, m.z, d);
  const grp = new THREE.Group(), mats = [];
  for (let i = 0; i < 2; i++) {
    const mt = basic(i ? '#ffffff' : CS.or, 0.55, ADD2); mats.push(mt);
    const ring = new THREE.Mesh(crescentGeo(K.rad, 0.5, 0, Math.PI * 0.8), mt); ring.rotation.x = -Math.PI / 2; const h = new THREE.Group(); h.add(ring); h.position.y = 0.9 + i * 0.4; h.rotation.y = i * Math.PI; grp.add(h);
  }
  let zap = 0;
  A.addFx(grp, d, (u) => {
    const on = live(), P = posOf(p); grp.visible = on && p.fighter.group.visible; grp.position.set(P.x, P.y, P.z); grp.rotation.y = u * d * 18;
    if (on && u * d >= zap) { zap = u * d + 0.11; const a = u * d * 18 + Math.random(), r = K.rad, pt = (w, q, h) => [P.x + Math.sin(w) * q, P.y + h, P.z + Math.cos(w) * q]; redBolt(pt(a, 0.5, 1.2), pt(a + 0.5, r, 0.5 + Math.random() * 1.2), 0.07, 0.22, 2); redBolt(pt(a + 3, r * 0.95, 0.9), pt(a + 4.1, r, 0.6 + Math.random()), 0.06, 0.2, 1); if (near(P.x, P.z)) A.noise(0.05, 0.12, 3400); } // sét đỏ quét theo bão cưa
    if (on && Math.random() < 0.8) { const a = Math.random() * 6.28; sawSparks(P.x + Math.sin(a) * K.rad * 0.8, P.y + 0.9, P.z + Math.cos(a) * K.rad * 0.8, 2); }
  });
  if (near(m.x, m.z)) A.spName(m.x, m.y + 2.9, m.z, K);
  if (isMe(p) && !p.csmTok) { const L = g0().L; L.buffT = d; L.buffK = { spd: K.spd }; } // đang thức tỉnh (Z) thì giữ buff của Z
}
// C: kéo dây khởi động, máu quỷ hồi phục cơ thể
function devilRegenFx(m, p, K) {
  const d = m.d;
  p.fighter.playAnim('raise', 0.5); sawRev(m.x, m.z, 0.6);
  A.groundRing(m.x, m.y, m.z, K.c, 2.6, 0.5); A.burst(m.x, m.y + 1.2, m.z, CS.red, 26, 5, 0.6, 0.1, 2); A.burst(m.x, m.y + 1.2, m.z, '#6aff9a', 14, 3, 0.8, 0.08, -2);
  bodyAura(p, d, [CS.red, CS.blood, '#ff8a6a'], 0.5);
  redStrike(m.x, m.y, m.z); redArcs(m.x, m.y + 1.3, m.z, 2.4, 5); redBody(p, d, p.csmTok ? 1.4 : 1, 7, () => p.alive); if (near(m.x, m.z)) A.noise(0.25, 0.28, 3000);
  for (let s = 1; s <= d; s++) A.later(s, () => { const P = posOf(p); if (p.alive) A.burst(P.x, P.y + 1.2, P.z, '#6aff9a', 8, 2, 0.6, 0.07, -2); });
  if (near(m.x, m.z)) A.spName(m.x, m.y + 2.9, m.z, K);
  if (isMe(p)) { const L = g0().L; L.stunT = L.freezeT = L.rootT = L.slowT = 0; banner('🩸 Bản Năng Quỷ: hồi máu, giảm ' + Math.round(K.red * 100) + '% sát thương trong ' + d + ' giây', K.ui, 2); }
}
// Z: thức tỉnh hình dạng cuối – đổi hẳn sang mô hình chainsawdevil (bốn tay cưa), hết giờ trả lại Chainsaw Man
function csmFx(m, p, K) {
  const g = g0(), d = m.d, tok = p.csmTok = {};
  setPossess(p, { ...(p.baseProfile || p.profile), outfit: 'chainsawdevil' });
  const f = p.fighter; f.playAnim('scream', 0.9);
  for (let i = 0; i < 7; i++) A.later(i * 0.09, () => { const a = i * 2.4, r = i ? 1.5 + i * 0.45 : 0; redStrike(m.x + Math.sin(a) * r, m.y, m.z + Math.cos(a) * r, 11, 0.2); redArcs(m.x, m.y + 1.6, m.z, 4, 2, 0.08); if (near(m.x, m.z, 70)) A.noise(0.2, 0.3, 2800); });
  redBody(p, d, 1.45, 8, () => p.csmTok === tok && p.alive); // sét đỏ cuộn quanh thân suốt lúc biến hình
  A.addFx(new THREE.Group(), d, () => { const P = posOf(p); if (p.csmTok !== tok || !p.alive || !f.group.visible) return;
    if (Math.random() < 0.35) sawSparks(P.x + (Math.random() - 0.5) * 2, P.y + 0.5 + Math.random() * 2.4, P.z + (Math.random() - 0.5) * 2, 2);
    if (Math.random() < 0.5) A.burst(P.x + (Math.random() - 0.5) * 1.2, P.y + 0.3 + Math.random() * 2.5, P.z + (Math.random() - 0.5) * 1.2, Math.random() < 0.6 ? '#0c0a0e' : CS.blood, 1, 0.8, 0.6, 0.16, -2); });
  A.boom(m.x, m.y + 1.4, m.z, 3, CS.red, 1); A.groundRing(m.x, m.y, m.z, CS.red, 6, 0.7); groundCrack(m.x, m.y, m.z, 3.5, CS.red);
  for (let i = 0; i < 4; i++) A.later(i * 0.1, () => A.burst(m.x, m.y + 1.4, m.z, i % 2 ? '#0c0a0e' : CS.blood, 28, 8, 0.8, 0.16, 5));
  A.spName(m.x, m.y + 4.2, m.z, K); if (near(m.x, m.z, 70)) { A.sayLine(m.x, m.y + 4.9, m.z, K.say, K.ui); sawRev(m.x, m.z, 1.4); A.noise(0.9, 0.3, 500); A.sfx.roar && A.sfx.roar(); }
  if (isMe(p)) g.L.spCd = g.L.rCd = 0; // Q / E đổi bộ chiêu: dùng được ngay
  const end = () => { if (p.csmTok !== tok) return; p.csmTok = null; if (isMe(p)) g.L.spCd = g.L.rCd = 0; if (p.fighter === f) setPossess(p, null); const P = posOf(p); A.burst(P.x, P.y + 1.3, P.z, CS.blood, 26, 5, 0.6, 0.13, 5); };
  p.csmEnd = () => { if (p.alive) end(); }; formUntil(p, d + 0.1, end);
  if (isMe(p)) { const L = g.L; L.buffT = d; L.buffK = { spd: K.spd }; L.stunT = L.freezeT = L.rootT = L.slowT = 0; g.shake = Math.max(g.shake, 0.6); banner('😈 ÁC QUỶ CƯA MÁY THỨC TỈNH – ' + d + ' giây: +100% tấn công, +50% phòng thủ, Q và E đổi chiêu', K.ui, 2.8); }
}

/* ------------------------------------------------------------ Kurosaki Ichigo */
const IG = { bk: '#08040a', rd: '#ff1a2e', hot: '#ff6a70', dk: '#8a0614' };
// một luồng Getsuga: quầng đỏ, thân đen, mép đỏ sáng
// lưỡi trăng khuyết dựng đứng, quay mặt theo hướng bay, hai đầu cong về sau; tilt: xoay quanh hướng bay; kèm 3 bóng đuôi mờ dần
function getsugaSlash(x, y, z, yaw, len, r, tilt, T) {
  const root = new THREE.Group(), all = [], sx = Math.sin(yaw), sz = Math.cos(yaw), A1 = 1.12, layers = [[r * 1.07, r * 0.52, IG.rd, 0.95, 0, 0.08], [r, r * 0.4, IG.bk, 1, 0.02, 0], [r * 1.05, r * 0.07, IG.hot, 1, 0.04, -0.06]];
  const geos = layers.map(([R, th, , , , da]) => { const g = crescentGeo(R, th, Math.PI / 2 - A1 - da, Math.PI / 2 + A1 + da, 26), ps = g.attributes.position; for (let i = 0; i < ps.count; i++) { const px = ps.getX(i); ps.setXYZ(i, px, ps.getY(i) - r * 0.8, -(px * px) / r * 0.55); } return g; });
  for (let k = 0; k < 4; k++) { const g = new THREE.Group(); layers.forEach(([, , c, o, dz], i) => { if (k && i === 2) return; const mt = basic(c, 0, { side: THREE.DoubleSide }), me = new THREE.Mesh(geos[i], mt); me.position.z = -dz; me.renderOrder = 4 - k + i; g.add(me); all.push([mt, o * [1, 0.45, 0.28, 0.14][k]]); }); g.position.z = -k * 0.95; g.scale.setScalar(1 - k * 0.08); g.rotation.z = tilt; root.add(g); }
  root.rotation.y = yaw;
  A.addFx(root, T, (u) => { const d = u * len; root.position.set(x + sx * d, y, z + sz * d); root.scale.setScalar(0.75 + Math.min(1, u * 4) * 0.35); const o1 = u > 0.85 ? (1 - u) / 0.15 : 1; for (const [mt, o] of all) mt.opacity = o * o1;
    for (let i = 0; i < 2; i++) { const q = (Math.random() - 0.5) * 2 * r * 0.85, c = Math.cos(tilt), s = Math.sin(tilt); A.burst(x + sx * (d - 0.8) + sz * q * c, y + q * s, z + sz * (d - 0.8) - sx * q * c, i ? IG.bk : IG.rd, 1, 1.2, 0.45, i ? 0.2 : 0.12, 0); }
    if (u >= 1) geos.forEach((g) => g.dispose()); });
}
// Q: linh lực đen đỏ hút vào lưỡi kiếm rồi bùng ra thành kiếm khí bay thẳng (Bankai: hai luồng chéo hình chữ thập)
function getsugaFx(m, p, K) {
  const x = m.x, y = m.y, z = m.z, d = m.d, yw = m.yaw, sx = Math.sin(yw), sz = Math.cos(yw), x4 = m.x4, v = new THREE.Vector3();
  A.addFx(new THREE.Group(), d, () => { if (!p.alive || !p.fighter.group.visible) return; handPos(p, v); for (let i = 0; i < 3; i++) A.burst(v.x + (Math.random() - 0.5) * 0.9, v.y + (Math.random() - 0.2) * 1.3, v.z + (Math.random() - 0.5) * 0.9, i ? IG.bk : IG.rd, 1, 0.8, 0.35, i ? 0.17 : 0.1, -2); });
  reiFlame(p, d + 0.25, IG.bk, IG.rd, 0.22, 0.14, 0.9, () => true);
  if (near(x, z)) { A.tone(90, d, 'sawtooth', 0.07, 260); A.noise(d, 0.1, 700); if (x4) A.sayLine(x, y + 3.6, z, 'Getsuga Jujisho!', K.ui); }
  A.later(d, () => {
    if (!p.alive) return;
    const P = posOf(p), px = P.x + sx * 1.6, pz = P.z + sz * 1.6, py = (P.y || 0) + 1.7, len = m.len - 1.6, T = m.tr;
    p.fighter.playAnim('slash', 0.4);
    A.crescent(P.x, P.y || 0, P.z, yw, IG.rd, 3.4, 170, 0.7, 0.3, 1.2); A.crescent(P.x, P.y || 0, P.z, yw, IG.bk, 3.1, 160, 0.7, 0.34, 1.22);
    if (x4) { for (const t of [0.785, -0.785]) getsugaSlash(px, py + 0.3, pz, yw, len, 3.2, t, T); } else { getsugaSlash(px, py, pz, yw, len, 2.9, 0.6, T); }
    for (let i = 0; i < 10; i++) A.later(T * i / 10, () => { const q = 1.6 + len * i / 10, gx = P.x + sx * q, gz = P.z + sz * q, gy = P.y || 0; A.burst(gx, gy + 0.3, gz, i % 2 ? '#8a7a6a' : IG.bk, 9, 5, 0.6, 0.17, 8); A.burst(gx, gy + 1.4, gz, i % 2 ? IG.rd : IG.bk, 9, 3.5, 0.55, 0.16, 0); if (i % 3 === 1) redBolt([gx, gy + 0.4, gz], [gx + sx * 3, gy + 1.6 + Math.random(), gz + sz * 3], 0.07, 0.25, 2); });
    A.later(T * 0.95, () => { const ex = P.x + sx * m.len, ez = P.z + sz * m.len; A.burst(ex, py, ez, IG.bk, 26, 7, 0.6, 0.2, 0); A.burst(ex, py, ez, IG.rd, 20, 8, 0.5, 0.14, 0); });
    if (near(P.x, P.z, 65)) { A.sfx.swing(); A.sfx.smash(); A.noise(0.45, 0.32, 800); } shakeNear(P.x, P.z, 28, x4 ? 0.55 : 0.4);
  });
}
// E: vụt biến mất, hiện sau lưng mục tiêu, m.n nhát chém đen đỏ loang loáng rồi một cú bổ mạnh
function shunpoCutFx(m, p, K) {
  const x = m.x, y = m.y, z = m.z, x2 = m.x2, z2 = m.z2, y2 = yAt(x2, z2), at = K.at / 1000, ev = K.every / 1000, fa = K.finAt / 1000, n = Math.max(2, Math.min(6, Math.round(Math.hypot(x2 - x, z2 - z) / 2.2)));
  const live = () => p.alive, tgt = () => { const o = g0().players.get(m.tg) || g0().mobs.get(m.tg), P = o && posOf(o); return P ? [P.x, P.y || 0, P.z] : [x2 + Math.sin(m.yaw), y2, z2 + Math.cos(m.yaw)]; };
  for (let i = 0; i < n; i++) A.later(i * 0.018, () => { const k = i / n; ghostFig(x + (x2 - x) * k, y + (y2 - y) * k, z + (z2 - z) * k, Math.atan2(x2 - x, z2 - z), i % 2 ? IG.dk : IG.bk, 0.42, 0.7, 1, true); });
  A.burst(x, y + 1, z, IG.bk, 22, 5, 0.45, 0.14, 0); A.burst(x, y + 1, z, IG.rd, 10, 5, 0.35, 0.09, 0);
  if (!isMe(p)) { p.x = p.tx = x2; p.z = p.tz = z2; } else { const L = g0().L; L.rootT = Math.max(L.rootT || 0, fa + 0.05); }
  if (near(x, z) || near(x2, z2)) { A.sfx.blink(); A.noise(0.12, 0.2, 3600); }
  for (let i = 0; i < K.n; i++) A.later(at + i * ev, () => {
    if (!live()) return; const [tx, ty, tz] = tgt(), a = Math.random() * 6.28, tl = (i % 2 ? 1 : -1) * (0.35 + Math.random() * 0.9), r = 2.3;
    p.fighter.playAnim(i % 2 ? 'backslash' : 'slash', 0.16);
    A.crescent(tx - Math.sin(a) * 0.9, ty, tz - Math.cos(a) * 0.9, a, IG.rd, r, 200, tl, 0.24, 1.15); A.crescent(tx - Math.sin(a) * 0.9, ty, tz - Math.cos(a) * 0.9, a, IG.bk, r * 0.92, 190, tl, 0.28, 1.17);
    ghostFig(tx - Math.sin(a) * 1.5, ty, tz - Math.cos(a) * 1.5, a, i % 2 ? IG.dk : IG.bk, 0.26, 0.6, 1, true); // bóng Ichigo chém từ nhiều phía
    A.burst(tx, ty + 1.1, tz, i % 2 ? IG.rd : IG.bk, 9, 6, 0.3, 0.1, 0); if (near(tx, tz)) { A.sfx.swing(); A.noise(0.05, 0.18, 3400); }
  });
  A.later(fa - 0.16, () => { if (live()) p.fighter.playAnim('jumpslash', 0.42); });
  A.later(fa, () => {
    if (!live()) return; const [tx, ty, tz] = tgt(), P = posOf(p), yw = Math.atan2(tx - P.x, tz - P.z);
    A.crescent(P.x, P.y || 0, P.z, yw, IG.rd, 4.4, 180, 1.25, 0.36, 1.5); A.crescent(P.x, P.y || 0, P.z, yw, IG.bk, 4.1, 170, 1.25, 0.42, 1.52); getsugaSlash(P.x + Math.sin(yw) * 0.6, (P.y || 0) + 1.5, P.z + Math.cos(yw) * 0.6, yw, 5, 2.4, 1.2, 0.3);
    impactStar(tx, ty + 1.1, tz, yw, 1.3); A.boom(tx, ty + 1, tz, 1.8, IG.rd, 0); groundCrack(tx, ty, tz, 2.6, IG.rd); redArcs(tx, ty + 1.1, tz, 2.6, 4, 0.07);
    A.burst(tx, ty + 1, tz, IG.bk, 26, 8, 0.6, 0.18, 2); if (near(tx, tz, 60)) { A.sfx.smash(); A.noise(0.35, 0.32, 900); } shakeNear(tx, tz, 25, 0.5);
  });
}
// C: linh áp phun lên bao quanh người (xanh trắng, khi Bankai thì đen đỏ), mỗi m.ev giây một vòng sóng đẩy lùi
function reiatsuFx(m, p, K) {
  const tok = p.reiTok = {}, d = m.d, live = () => p.reiTok === tok, B = p.bankaiTok, c = B ? IG.rd : K.c, c2 = B ? IG.bk : K.c2;
  p.fighter.playAnim('scream', 0.5); reiFlame(p, d, B ? IG.bk : '#2a8ae0', c, B ? 0.3 : 0.2, 0.2, 1.3, live);
  const mat = basic(c, 0.2), wm = basic(c2, 0.35, { wireframe: true }), sh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 22, 16), mat), wr = new THREE.Mesh(new THREE.SphereGeometry(1.28, 14, 10), wm), grp = new THREE.Group(); grp.add(sh, wr);
  const rings = [0, 1].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.035, 6, 48), basic(i ? c2 : c, 0.85)); r.rotation.x = Math.PI / 2; grp.add(r); return r; });
  A.addFx(grp, d, (u) => {
    const t = u * d, on = live() && p.alive && p.fighter.group.visible, P = posOf(p), k = Math.min(1, t / 0.18), out = Math.min(1, (d - t) / 0.25); grp.visible = on; if (!on) return;
    grp.position.set(P.x, (P.y || 0) + 1.1, P.z); grp.scale.setScalar(k * (1 + Math.sin(t * 14) * 0.02)); sh.scale.set(0.85, 1.15, 0.85); wr.scale.copy(sh.scale); wr.rotation.y = t * 1.6;
    mat.opacity = (0.16 + Math.sin(t * 9) * 0.05) * out; wm.opacity = 0.22 * out;
    rings.forEach((r, i) => { r.position.y = -0.95 + ((t * 1.1 + i * 0.5) % 1) * 2; const q = Math.sin(((r.position.y + 0.95) / 2) * Math.PI); r.scale.setScalar(0.7 + q * 0.3); r.material.opacity = 0.8 * q * out; });
  });
  for (let at = 0; at < d; at += m.ev) A.later(at, () => { if (!p.alive || !live()) return; const P = posOf(p), y = P.y || 0; A.groundRing(P.x, y, P.z, c, m.r, 0.35); A.groundRing(P.x, y, P.z, c2, m.r * 0.8, 0.3); for (let i = 0; i < 8; i++) { const a = i * 0.785 + Math.random(); A.burst(P.x + Math.sin(a) * 1.4, y + 0.25, P.z + Math.cos(a) * 1.4, i % 2 ? '#8a7a6a' : c, 2, 4, 0.4, 0.13, 3); } if (near(P.x, P.z)) A.noise(0.12, 0.12, 500); });
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.tone(70, 0.7, 'sawtooth', 0.09, 160); A.noise(0.5, 0.22, 600); } shakeNear(m.x, m.z, 14, 0.3);
  if (isMe(p)) banner('🛡️ Linh Áp Phòng Ngự: giảm ' + Math.round(K.red * 100) + '% sát thương trong ' + d + ' giây', K.ui, 2);
}
// Z: Bankai – cột linh áp đen đỏ, đổi sang mô hình ichigobankai + mặt nạ Hollow, chạy để lại dư ảnh đen đỏ
function bankaiFx(m, p, K) {
  const g = g0(), d = m.d, x = m.x, y = m.y, z = m.z, tok = p.bankaiTok = {}, live = () => p.bankaiTok === tok;
  setPossess(p, { ...(p.baseProfile || p.profile), outfit: 'ichigobankai' });
  const f = p.fighter, mask = buildHollowMask(); if (f.headC) f.headC.add(mask); f.playAnim('scream', 0.8);
  const col = new THREE.Group(), cm = [[1.5, IG.bk, 0.6], [1.1, IG.rd, 0.55], [0.5, IG.hot, 0.6]].map(([r, c, o]) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r, 14, 22, 1, true), basic(c, o, { side: THREE.DoubleSide })); q.position.y = 7; col.add(q); return [q.material, o]; });
  A.addFx(col, 0.75, (u) => { col.position.set(x, y, z); const w = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) * 0.7; col.scale.set(w, 1, w); col.rotation.y = u * 9; for (const [q, o] of cm) q.opacity = o * (u > 0.45 ? (1 - u) / 0.55 : 1); });
  for (let i = 0; i < 5; i++) A.later(i * 0.09, () => { A.burst(x, y + 1, z, i % 2 ? IG.rd : IG.bk, 30, 8, 0.8, 0.2, -2); redArcs(x, y + 1.4, z, 3.5, 2, 0.07); });
  A.groundRing(x, y, z, IG.bk, 7, 0.7); A.groundRing(x, y, z, IG.rd, 6, 0.6); groundCrack(x, y, z, 3, IG.rd);
  reiFlame(p, d, IG.bk, IG.rd, 0.1, 0.08, 0.95, live); // mờ để thấy rõ áo choàng và mặt nạ
  let last = null, n = 0; // dư ảnh theo bước chạy
  A.addFx(new THREE.Group(), d, () => { if (!live() || !p.alive || !p.fighter.group.visible) return; const P = posOf(p); if (!last || Math.hypot(P.x - last.x, P.z - last.z) > 0.7) { if (last) ghostFig(last.x, last.y, last.z, yawOf(p), n++ % 2 ? IG.dk : IG.bk, 0.5, 0.6, 1, true); last = { x: P.x, y: P.y || 0, z: P.z }; } });
  A.spName(x, y + 2.9, z, K); if (near(x, z, 70)) { A.sayLine(x, y + 3.6, z, K.say, K.ui); A.sfx.roar && A.sfx.roar(); A.sfx.boom(0.8); A.noise(0.8, 0.32, 500); } shakeNear(x, z, 30, 0.6);
  formUntil(p, d, () => { if (!live()) return; p.bankaiTok = null; if (p.fighter === f) setPossess(p, null); const P = posOf(p); A.burst(P.x, (P.y || 0) + 1.3, P.z, IG.bk, 26, 5, 0.6, 0.14, -1); A.burst(P.x, (P.y || 0) + 1.7, P.z, '#f4f1ea', 14, 4, 0.6, 0.09, 6); }); // mặt nạ vỡ vụn
  if (isMe(p)) { const L = g.L; L.buffT = d; L.buffK = { spd: K.spd }; banner('👹 BANKAI – ' + d + ' giây: +100% tấn công, +50% tốc chạy', K.ui, 2.8); }
}

/* ------------------------------------------------------------ Sung Jin-Woo (Chúa tể Bóng tối) */
const JW = { dark: '#0c0a1e', blue: '#4a6aff', pale: '#b8d0ff', red: '#ff3a22' };
// cột khói đen trồi lên rồi tan (dịch chuyển bóng tối)
function shadowPuff(x, y, z, r = 1) {
  A.burst(x, y + 0.9, z, JW.dark, 26, 3 * r, 0.7, 0.09, -1.5); A.burst(x, y + 0.9, z, JW.blue, 12, 3 * r, 0.5, 0.1, -1);
  const mat = basic(JW.dark, 0.7), disk = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat); disk.rotation.x = -Math.PI / 2;
  A.addFx(disk, 0.6, (u) => { disk.position.set(x, y + 0.04, z); disk.scale.setScalar(r * (0.4 + u * 1.2)); mat.opacity = 0.7 * (1 - u); });
}
// chiêu Q / E cần mục tiêu của client mình (Ichigo, Goku, David, Tanjiro, Sanji…): dịch chuyển trước, server chém
export function heroTrySp(K, second) {
  if (K && (K.kind === 'collier' || K.kind === 'partytable' || K.kind === 'suiwheel' || K.kind === 'akirush' || K.kind === 'devildevour')) { // Chainsaw Man E lúc thức tỉnh: lướt tới ngoạm (server dời) · Tanjiro E: chạy vòng quanh mục tiêu (server dời) · Aki E: lướt tới đâm 6 nhát (server dời) · Sanji Q: dịch chuyển ra trước mặt mục tiêu rồi đá liên hoàn · E: trồng chuối xoay đá, vẫn đi được
    const g = g0(), L = g.L, me = g.me, cdk = second ? 'rCd' : 'spCd';
    if ((L.silT || 0) > 0) { A.toast('🔇 Đang bị câm lặng – không dùng được chiêu!'); return true; }
    if (L[cdk] > 0) { A.toast('⏳ ' + K.name + ' hồi chiêu: ' + L[cdk].toFixed(1) + 's'); return true; }
    if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return true;
    if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
    L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
    if (K.kind === 'partytable') {
      const yaw = A.camYaw(); L.yaw = me.yaw = yaw; L.dashT = 0; L.chargeT = (K.charge + K.n * K.every) / 1000 + 0.15; L.moveUntil = g.t + L.chargeT /* vừa xoay vừa đi được */; L.hover = false; if (!L.grounded) L.vy = Math.min(L.vy, -14); // đang trên không: hạ nhanh xuống đất
      L[cdk] = g.demo ? 1.2 : K.cd;
      A.sendState(true); A.send({ t: 'sp', ...(second ? { r: 1 } : {}), y: +yaw.toFixed(3) }); A.updateHud();
      return true;
    }
    const o = tojiPick(K.range);
    if (!o) { A.toast(K.icon + ' Không có kẻ địch trong ' + K.range + ' m'); return true; } // không mất lượt
    if (K.kind === 'suiwheel' || K.kind === 'akirush' || K.kind === 'devildevour') {
      L.yaw = me.yaw = Math.atan2(o.x - L.x, o.z - L.z); L.vx = L.vz = L.kx = L.kz = 0; L.dashT = 0; L.chargeT = (K.kind === 'devildevour' ? K.dash + K.grab + (K.n - 1) * K.every + K.wind : K.kind === 'akirush' ? K.dash + K.draw + (K.n - 1) * K.every : K.n * K.every + K.wind) / 1000 + 0.15; L.aimT = L.chargeT; L[cdk] = g.demo ? 1.2 : K.cd;
      A.sendState(true); A.send({ t: 'sp', ...(second ? { r: 1 } : {}), y: +L.yaw.toFixed(3), tg: o.id }); A.updateHud(); return true;
    }
    const d0 = Math.hypot(o.x - L.x, o.z - L.z) || 1, fd = 1.2 + (o.k === 'boss' ? 1.6 : C.PLAYER_R), h = g.map.half - 1;
    const b = { x: Math.max(-h, Math.min(h, o.x - ((o.x - L.x) / d0) * fd)), z: Math.max(-h, Math.min(h, o.z - ((o.z - L.z) / d0) * fd)) }; S.resolveCircles(g.map, b, C.PLAYER_R);
    const ny = S.groundAt(g.map, b.x, b.z, (o.y || 0) + 0.5);
    L.x = b.x; L.z = b.z; L.y = ny; L.vx = L.vz = L.kx = L.kz = 0; L.vy = 0; L.dashT = 0;
    L.yaw = me.yaw = Math.atan2(o.x - b.x, o.z - b.z); me.x = b.x; me.z = b.z; L.chargeT = (K.at + K.gap + (K.n - 1) * K.every) / 1000 + 0.15; L.aimT = L.chargeT;
    L[cdk] = g.demo ? 1.2 : K.cd;
    A.sendState(true); A.send({ t: 'sp', ...(second ? { r: 1 } : {}), y: +L.yaw.toFixed(3), tg: o.id, x2: +b.x.toFixed(2), z2: +b.z.toFixed(2) }); A.updateHud();
    return true;
  }
  if (!K || (K.kind !== 'shadowstep' && K.kind !== 'backcannon' && K.kind !== 'meteor')) return false;
  const g = g0(), L = g.L, me = g.me, cdk = second ? 'rCd' : 'spCd';
  if ((L.silT || 0) > 0) { A.toast('🔇 Đang bị câm lặng – không dùng được chiêu!'); return true; }
  if (L[cdk] > 0) { A.toast('⏳ ' + K.name + ' hồi chiêu: ' + L[cdk].toFixed(1) + 's'); return true; }
  if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return true;
  const o = tojiPick(K.range);
  if (!o) { A.toast('👤 Không có kẻ địch trong ' + K.range + ' m'); return true; } // không mất lượt
  const b = tojiBehind(o, K.back), ny = S.groundAt(g.map, b.x, b.z, (o.y || 0) + 0.5);
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  L.x = b.x; L.z = b.z; L.y = ny; L.vx = L.vz = L.kx = L.kz = 0; L.vy = 0; L.dashT = 0; L.rush = null; L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
  L.yaw = me.yaw = Math.atan2(o.x - b.x, o.z - b.z); me.x = b.x; me.z = b.z; L.aimT = 0.5;
  if (K.kind === 'backcannon') { L.chargeT = K.delay / 1000 + 0.08; L.aimT = 0.9; } // đứng yên ngắm bắn
  if (K.kind === 'meteor') { L.chargeT = K.finAt / 1000 + 0.15; L.aimT = L.chargeT + 0.2; } // đứng tại chỗ tung cả chuỗi đòn
  L[cdk] = g.demo ? 1.2 : K.cd;
  A.sendState(true); A.send({ t: 'sp', ...(second ? { r: 1 } : {}), y: +L.yaw.toFixed(3), tg: o.id, x2: +b.x.toFixed(2), z2: +b.z.toFixed(2) }); A.updateHud();
  return true;
}
// Goku E Meteor Combination: vệt dịch chuyển tức thời, chuỗi đấm đá chớp sáng quanh mục tiêu, cú đá năng lượng cuối nổ sóng hất văng; màu theo hào quang của dạng đang dùng
function meteorFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, x2 = m.x2, z2 = m.z2, y2 = yAt(x2, z2), at = K.at / 1000, ev = K.every / 1000, fa = K.finAt / 1000, c = (p.form && (S.formsOf('orangegi')[p.form] || {}).aura) || K.c;
  const tgt = () => { const o = g0().players.get(m.tg) || g0().mobs.get(m.tg), P = o && posOf(o); return P ? [P.x, P.y || 0, P.z, o.k === 'boss' ? 1.6 : 0.45] : [x2 + Math.sin(m.yaw), y2, z2 + Math.cos(m.yaw), 0.45]; };
  // Instant Transmission: bóng tan thành vạch sáng dọc ở chỗ cũ, vạch sáng dọc bung ra ở chỗ mới
  const beam = (bx, by, bz) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 16, 1, true), basic(c, 0.7, ADD2)); A.addFx(b, 0.24, (u) => { b.position.set(bx, by + 1.3, bz); b.scale.set(1 - u * 0.92, 1 + u * 0.7, 1 - u * 0.92); b.material.opacity = 0.7 * (1 - u); }); };
  A.afterimage(p, x, y, z, p.yaw, c); beam(x, y, z); A.burst(x, y + 1, z, '#ffffff', 12, 4, 0.3, 0.09, 0);
  if (!isMe(p)) { p.x = p.tx = x2; p.z = p.tz = z2; } p.yaw = m.yaw;
  beam(x2, y2, z2); A.groundRing(x2, y2, z2, c, 2, 0.3);
  if (near(x, z) || near(x2, z2)) { A.sfx.blink(); A.tone(900, 0.12, 'sine', 0.06, 700); }
  const MOVES = ['punchR', 'kick', 'punchL', 'highkick', 'uppercut', 'spinkick', 'punchL', 'kick', 'punchR', 'highkick']; // đấm rồi đá xen kẽ từng đòn
  for (let i = 0; i < K.n; i++) A.later(at + i * ev - 0.06, () => { if (p.alive) p.fighter.playAnim(MOVES[i % MOVES.length], ev * 1.35); }); // ra đòn sớm hơn một nhịp để tay / chân duỗi hết đúng lúc trúng
  for (let i = 0; i < K.n; i++) A.later(at + i * ev, () => {
    if (!p.alive) return;
    const [tx, ty, tz, r] = tgt(), P = posOf(p), yw = Math.atan2(tx - P.x, tz - P.z), mv = MOVES[i % MOVES.length], leg = /kick/.test(mv), s = i % 2 ? 1 : -1, h = ty + (leg ? 0.8 : 1.15) + Math.random() * 0.4;
    p.yaw = yw;
    const hx = tx - Math.sin(yw) * r + Math.cos(yw) * s * 0.22, hz = tz - Math.cos(yw) * r - Math.sin(yw) * s * 0.22;
    impactStar(hx, h, hz, yw, 0.6 + (leg ? 0.25 : 0)); A.burst(hx, h, hz, i % 2 ? c : '#ffffff', 7, 7, 0.24, 0.09, 0);
    if (leg) A.crescent(P.x, P.y || 0, P.z, yw, c, 1.9, 150, s * 0.7, 0.2, 0.95);
    if (i % 2) { const a = yw + s * (0.9 + Math.random() * 0.8); ghostFig(tx - Math.sin(a) * (r + 0.95), ty, tz - Math.cos(a) * (r + 0.95), a, c, 0.2, 0.4, 0); } // bóng Goku đánh từ nhiều phía
    if (near(tx, tz)) { A.noise(0.05, 0.26, 1500 + i * 90); if (i % 2 === 0) A.sfx.swing(); }
    shakeNear(tx, tz, 12, 0.14);
  });
  // gồng khí vào chân phải rồi đá
  const v = new THREE.Vector3(), foot = () => { const lg = p.fighter.LR; if (lg && lg.knee) { lg.knee.getWorldPosition(v); return [v.x, v.y - 0.2, v.z]; } const P = posOf(p); return [P.x, (P.y || 0) + 0.4, P.z]; };
  const wind = at + (K.n - 1) * ev + 0.08;
  A.later(wind, () => {
    if (!p.alive) return;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), basic(c, 0.8, ADD)), d = fa - wind + 0.12;
    A.addFx(orb, d, (u) => { const q = foot(); orb.position.set(q[0], q[1], q[2]); orb.scale.setScalar(0.6 + u * 1.3); orb.material.opacity = 0.8; }); gatherTo(foot, d, '#ffffff', 10);
  });
  A.later(fa - 0.18, () => { if (p.alive) p.fighter.playAnim('highkick', 0.42); });
  A.later(fa, () => {
    if (!p.alive) return;
    const [tx, ty, tz] = tgt(), P = posOf(p), yw = Math.atan2(tx - P.x, tz - P.z), fx = Math.sin(yw), fz = Math.cos(yw);
    A.crescent(P.x, P.y || 0, P.z, yw, c, 3, 200, 0.15, 0.32, 1.05); A.crescent(P.x, P.y || 0, P.z, yw, '#ffffff', 2.6, 180, 0.15, 0.26, 1.08);
    impactStar(tx, ty + 1.1, tz, yw, 1.8); A.boom(tx, ty + 1, tz, 1.7, c, 0); A.groundRing(tx, ty, tz, c, K.rad, 0.45); A.groundRing(tx, ty, tz, '#ffffff', K.rad * 0.6, 0.35);
    // ba vòng sóng khí phóng theo hướng đá
    for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 8, 32), basic(i % 2 ? '#ffffff' : c, 0.9, ADD)); w.rotation.y = yw; A.addFx(w, 0.34 + i * 0.06, (u) => { const l = 0.4 + u * (3 + i * 1.6); w.position.set(tx + fx * l, ty + 1.1, tz + fz * l); w.scale.setScalar(0.6 + u * (1.6 - i * 0.3)); w.material.opacity = 0.9 * (1 - u); }); }
    A.burst(tx, ty + 1.1, tz, c, 30, 11, 0.45, 0.14, 0); A.burst(tx, ty + 1.1, tz, '#ffffff', 14, 9, 0.3, 0.1, 0);
    if (near(tx, tz, 60)) { A.sfx.smash(); A.noise(0.3, 0.34, 800); A.tone(300, 0.3, 'sawtooth', 0.07, -220); }
    shakeNear(tx, tz, 25, 0.5);
  });
}
// hắc lôi: thân sét đen, viền xanh tím sáng, lõi trắng xanh (đổi màu sét của Jin-Woo ở đây)
const JW_BOLT = [['#5a4aff', 1.9, 0.75], ['#07040f', 1.05, 1], ['#cfd8ff', 0.2, 1]];
const jwBolt = (a, b, w = 0.08, life = 0.26, br = 2) => redBolt(a, b, w, life, br, JW_BOLT);
const jwArcs = (x, y, z, r, n, w = 0.07) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = r * (0.6 + Math.random() * 0.4); jwBolt([x, y, z], [x + Math.sin(a) * q, Math.max(0.1, y + (Math.random() - 0.5) * r), z + Math.cos(a) * q], w, 0.2 + Math.random() * 0.12, 1); } };
const jwStrike = (x, y, z, w = 0.17) => { jwBolt([x + (Math.random() - 0.5) * 3, y + 9, z + (Math.random() - 0.5) * 3], [x, y + 0.05, z], w, 0.36, 4); A.burst(x, y + 0.3, z, JW.blue, 8, 5, 0.35, 0.11, 4); A.burst(x, y + 0.3, z, JW.dark, 8, 4, 0.5, 0.14, 2); };
// hắc lôi bò trên người sec giây, rate tia mỗi giây
function jwBody(p, sec, rate, live) {
  let next = 0;
  A.addFx(new THREE.Group(), sec, (u) => { const t = u * sec; if (t < next || !live() || !p.fighter.group.visible) return; next = t + (0.6 + Math.random() * 0.8) / rate;
    const P = posOf(p), a = Math.random() * 6.28, b = a + 1 + Math.random() * 1.6, y = P.y || 0; jwBolt([P.x + Math.sin(a) * 0.55, y + 0.2 + Math.random() * 1.7, P.z + Math.cos(a) * 0.55], [P.x + Math.sin(b) * 0.95, y + 0.2 + Math.random() * 1.8, P.z + Math.cos(b) * 0.95], 0.05, 0.2, 1); });
}
// một nhát song đao: hai vệt chéo xanh – đen kèm hắc lôi
function jwCut(P, yw, r, i, arc = 170) {
  const y = P.y || 0, tl = [0.55, -0.55, 0.1, 1.15][i % 4];
  A.crescent(P.x, y, P.z, yw, JW.blue, r, arc, tl, 0.26, 1.15); A.crescent(P.x, y, P.z, yw, '#0a0716', r * 0.93, arc - 10, tl, 0.3, 1.17); A.crescent(P.x, y, P.z, yw, JW.pale, r * 0.7, arc - 30, -tl, 0.18, 1.05);
}
// Q: lướt áp sát, m.n nhát song đao đổi thế liên tục, mỗi nhát một chùm hắc lôi
function shadowSlashFx(m, p, K) {
  const d = m.d, ev = K.every / 1000, tgt = () => { const o = m.tg && objOf(m.tg); return o && o.alive !== false ? posOf(o) : null; };
  p.yaw = m.yaw; if (isMe(p)) { const L = g0().L; L.yaw = m.yaw; L.aimT = d + K.n * ev + 0.2; L.rootT = Math.max(L.rootT || 0, d + K.n * ev); }
  if (d) { ghostTrail(p, d + 0.05, '#141030', 0.6, 0.35, 0.5); shadowPuff(m.x, m.y || 0, m.z, 0.8); jwBolt([m.x, (m.y || 0) + 0.8, m.z], [m.x2, (m.y || 0) + 1, m.z2], 0.1, 0.28, 3); }
  if (near(m.x, m.z)) { A.spName(m.x, (m.y || 0) + 2.9, m.z, K); A.sfx.blink(); A.tone(160, 0.3, 'sawtooth', 0.05, 180); }
  const AN = ['slash', 'backslash', 'sweep', 'dualslash'];
  for (let i = 0; i < K.n; i++) A.later(d + 0.06 + i * ev, () => {
    if (!p.alive) return;
    const P = posOf(p), T = tgt(), yw = T ? Math.atan2(T.x - P.x, T.z - P.z) : yawOf(p), last = i === K.n - 1, fx = Math.sin(yw), fz = Math.cos(yw), y = P.y || 0;
    p.yaw = yw; if (isMe(p)) g0().L.yaw = yw;
    p.fighter.playAnim(AN[i % 4], ev + 0.12); jwCut(P, yw, K.len * (last ? 0.95 : 0.78), i);
    const cx = P.x + fx * 2.2, cz = P.z + fz * 2.2; jwArcs(cx, y + 1.2, cz, 2.4, last ? 5 : 2, 0.075);
    jwBolt([P.x + fz * (i % 2 ? 2 : -2) + fx, y + 2.1, P.z - fx * (i % 2 ? 2 : -2) + fz], [P.x - fz * (i % 2 ? 2 : -2) + fx * 3.6, y + 0.4, P.z + fx * (i % 2 ? 2 : -2) + fz * 3.6], 0.1, 0.24, 3);
    A.burst(cx, y + 1.1, cz, i % 2 ? JW.blue : JW.dark, 10, 6, 0.35, 0.11, 0);
    if (last) { if (T) jwStrike(T.x, T.y || 0, T.z); A.groundRing(cx, y, cz, JW.blue, 3, 0.4); shakeNear(cx, cz, 18, 0.3); }
    if (near(P.x, P.z)) { A.sfx.swing(); A.noise(0.08, 0.24, 3200); }
  });
}
// E: thân tan thành bóng đen lướt sát đất xuyên qua mục tiêu, hiện hình sau lưng rồi chém chữ X
function shadowDashFx(m, p, K) {
  const x = m.x, y = m.y || 0, z = m.z, x2 = m.x2, z2 = m.z2, d = m.d, yw = m.yaw, len = Math.hypot(x2 - x, z2 - z), sx = Math.sin(yw), sz = Math.cos(yw), y2 = yAt(x2, z2);
  p.shadeUntil = tNow() + d * 1000; p.yaw = yw;
  if (isMe(p)) { const L = g0().L; L.yaw = yw; L.godT = Math.max(L.godT || 0, d + 0.12); L.aimT = d + 0.35; if (m.n) L.rCd = K.cd; }
  shadowPuff(x, y, z, 1); A.afterimage(p, x, y, z, yw, '#141030');
  // vệt bóng đen viền xanh chạy trên đất theo người
  const strip = new THREE.Group(), sm = basic(JW.dark, 0.85, { side: THREE.DoubleSide }), em = basic(JW.blue, 0.7, ADD2); for (const [w, mt, h] of [[1.5, sm, 0], [1.75, em, -0.01]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, 1), mt); q.rotation.x = -Math.PI / 2; q.position.set(0, h, 0.5); strip.add(q); }
  strip.rotation.y = yw; A.addFx(strip, d + 0.45, (u) => { const t = u * (d + 0.45), k = Math.min(1, t / d), f = t > d ? 1 - (t - d) / 0.45 : 1; strip.position.set(x, y + 0.06, z); strip.scale.set(f, 1, Math.max(0.01, len * k)); sm.opacity = 0.85 * f; em.opacity = 0.35 * f; });
  const n = Math.max(3, Math.round(len / 1.6)); for (let i = 0; i < n; i++) A.later(d * i / n, () => { const k = (i + 0.5) / n; ghostFig(x + sx * len * k, y + (y2 - y) * k, z + sz * len * k, yw, i % 2 ? '#141030' : '#05030c', 0.3, 0.75, 1, true); A.burst(x + sx * len * k, y + 0.8, z + sz * len * k, i % 2 ? JW.blue : JW.dark, 5, 3, 0.4, 0.11, -1); });
  jwBolt([x, y + 0.9, z], [x2, y2 + 0.9, z2], 0.11, d + 0.16, 4);
  if (near(x, z) || near(x2, z2)) { if (!m.n) A.spName(x, y + 2.9, z, K); A.sfx.blink(); A.sfx.dash(); A.noise(0.16, 0.22, 2600); }
  A.later(d, () => {
    if (!p.alive) return;
    if (!isMe(p)) { p.x = p.tx = x2; p.z = p.tz = z2; }
    const o = m.tg && objOf(m.tg), T = o && posOf(o), yb = T ? Math.atan2(T.x - x2, T.z - z2) : yw; p.yaw = yb; if (isMe(p)) g0().L.yaw = yb;
    const P = { x: x2, y: y2, z: z2 }; shadowPuff(x2, y2, z2, 0.8); p.fighter.playAnim('dualslash', 0.34); jwCut(P, yb, 3.6, 0, 190); jwCut(P, yb, 3.6, 1, 190);
    if (T) { const ty = (T.y || 0) + 1.1; for (const r of [0.75, -0.75]) longCut(T.x, ty, T.z, yb + Math.PI / 2, 5, r, 0.26, { edge: JW.blue, ink: '#07040f' }); impactStar(T.x, ty, T.z, yb, 1.2); jwArcs(T.x, ty, T.z, 2.6, 5, 0.08); jwStrike(T.x, T.y || 0, T.z); A.burst(T.x, ty, T.z, JW.dark, 16, 5, 0.5, 0.13, 0); shakeNear(T.x, T.z, 20, 0.35); }
    else jwArcs(x2, y2 + 1.1, z2, 2.4, 4);
    if (near(x2, z2)) { A.sfx.swing(); A.sfx.smash(); A.noise(0.14, 0.3, 3000); }
  });
}
// trúng mục tiêu: còn m.left lượt lướt tiếp trong m.d giây; left = 0: hết cửa sổ, vào hồi chiêu
function shadowAgain(m, p, K) {
  if (m.left) { const P = posOf(p); A.groundRing(P.x, P.y || 0, P.z, JW.blue, 1.6, 0.35); }
  if (!isMe(p)) return; const L = g0().L;
  if (m.left) { L.rCd = 0.15; A.dmgText(L.x, L.y + 3, L.z, '👤 còn ' + m.left + ' lượt lướt', 'ammo'); } else L.rCd = K.cd;
  A.updateHud();
}
// C: giáp bóng tối – khói đen cuộn quanh thân, vỏ giáp mờ ánh xanh
function shadowArmorFx(m, p, K) {
  const g = g0(), d = m.d, gen = p.armorGen = (p.armorGen || 0) + 1;
  p.armor = m.a; p.armorEnd = tNow() / 1000 + d;
  const live = () => p.armorGen === gen && p.alive && p.armor > 0;
  p.fighter.playAnim('glare', 0.6);
  const mat = basic('#1a1640', 0.32), shell = new THREE.Mesh(new THREE.SphereGeometry(1.1, 22, 16), mat), rim = new THREE.Mesh(new THREE.SphereGeometry(1.14, 22, 16), basic(JW.blue, 0.18, { ...ADD, wireframe: true }));
  shell.add(rim); shell.scale.set(0.8, 1.15, 0.8);
  A.addFx(shell, d, (u) => { const on = live(); shell.visible = on && p.fighter.group.visible; const P = posOf(p); shell.position.set(P.x, P.y + 1.05, P.z); mat.opacity = 0.22 + Math.sin(u * d * 7) * 0.06; rim.rotation.y = u * d * 1.5; });
  bodyAura(p, d, [JW.dark, JW.dark, '#2a2a7a', JW.blue], 0.9, live); jwBody(p, d, 7, live); jwStrike(m.x, m.y || 0, m.z); jwArcs(m.x, (m.y || 0) + 1.2, m.z, 2.4, 5);
  A.groundRing(m.x, m.y, m.z, JW.blue, 2.2, 0.5); A.burst(m.x, m.y + 1, m.z, JW.dark, 30, 4, 0.7, 0.09, -2);
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 2.9, m.z, K); A.tone(180, 0.4, 'sine', 0.06, -60); }
  if (isMe(p)) banner('🛡️ Giáp Bóng Tối: chắn ' + m.a + ' sát thương, giảm ' + Math.round(K.red * 100) + '% sát thương trong ' + d + ' giây', K.ui, 2.2);
}
// Z: bóng tối lan khắp mặt đất quanh Jin-Woo, đội quân trồi lên
function shadowArmyFx(m, p, K) {
  const g = g0(), d = m.d, R = m.r, until = p.shArmyUntil = tNow() + d * 1000; let zap = 0; const live = () => p.shArmyUntil === until && p.alive;
  p.fighter.playAnim('raise', 1.0);
  A.spName(m.x, m.y + 2.9, m.z, K); if (near(m.x, m.z, 70)) { A.sayLine(m.x, m.y + 3.6, m.z, K.say, K.ui); A.tone(70, 1.2, 'sawtooth', 0.1, 50); A.noise(0.8, 0.2, 500); }
  const grp = new THREE.Group(), dm = basic(JW.dark, 0.0), disk = new THREE.Mesh(new THREE.CircleGeometry(1, 48), dm); disk.rotation.x = -Math.PI / 2; grp.add(disk);
  const rm = basic(JW.blue, 0, ADD), ring = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 64), rm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; grp.add(ring);
  A.addFx(grp, d, (u) => {
    const T = u * d, P = posOf(p), on = live(), f = Math.min(1, T / m.rise) * (T > d - 0.6 ? Math.max(0, (d - T) / 0.6) : 1) * (on ? 1 : 0);
    grp.visible = f > 0; grp.position.set(P.x, (P.y || 0) + 0.05, P.z); grp.scale.setScalar(Math.max(0.01, R * Math.min(1, T / m.rise)));
    dm.opacity = 0.55 * f; rm.opacity = (0.5 + Math.sin(T * 5) * 0.2) * f;
    if (on && T >= zap) { zap = T + 0.35 + Math.random() * 0.4; const a = Math.random() * 6.28, r = 2 + Math.random() * (R - 3), b = a + (Math.random() - 0.5), q = r + 2 + Math.random() * 2; jwBolt([P.x + Math.sin(a) * r, (P.y || 0) + 0.15, P.z + Math.cos(a) * r], [P.x + Math.sin(b) * q, (P.y || 0) + 0.2 + Math.random() * 1.4, P.z + Math.cos(b) * q], 0.09, 0.26, 2); }
    if (on && Math.random() < 0.6) { const a = Math.random() * 6.28, r = Math.random() * R; A.burst(P.x + Math.sin(a) * r, (P.y || 0) + 0.2, P.z + Math.cos(a) * r, Math.random() < 0.6 ? JW.dark : JW.blue, 1, 0.8, 0.9, 0.16, -2.5); }
  });
  for (let i = 0; i < 3; i++) A.later(i * 0.2, () => A.groundRing(m.x, m.y, m.z, i % 2 ? '#ffffff' : JW.blue, R * (0.4 + i * 0.3), 0.6));
  jwBody(p, d, 3, live); for (let i = 0; i < 7; i++) A.later(m.rise * 0.4 + i * 0.09, () => { const a = i / 7 * 6.283; jwStrike(m.x + Math.sin(a) * 3.6, m.y || 0, m.z + Math.cos(a) * 3.6, 0.15); }); // hắc lôi giáng xuống chỗ từng người lính trồi lên
  if (isMe(p)) { g.shake = Math.max(g.shake, 0.4); banner('👑 Ngai Vương Bóng Tối – ' + d + ' giây', K.ui, 2.4); }
}
// gai bóng tối đâm lên dưới chân từng kẻ địch
function shadowSpikeFx(m, p) {
  const g = g0();
  for (const id of m.ids) {
    const o = g.players.get(id) || g.mobs.get(id); if (!o) continue;
    const P = posOf(o), y = P.y || 0;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + Math.random(), r = 0.5 + Math.random() * 0.4, sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.6, 5), new THREE.MeshBasicMaterial({ color: '#141030', transparent: true }));
      const x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, tilt = 0.35;
      sp.rotation.set(Math.cos(a) * -tilt, 0, Math.sin(a) * tilt);
      A.addFx(sp, 0.55, (u) => { const k = u < 0.3 ? u / 0.3 : 1; sp.position.set(x, y - 0.8 + k * 0.9, z); sp.material.opacity = u > 0.7 ? (1 - u) / 0.3 : 1; });
    }
    A.burst(P.x, y + 0.6, P.z, JW.blue, 8, 4, 0.35, 0.1, 0); A.burst(P.x, y + 0.3, P.z, JW.dark, 8, 3, 0.5, 0.09, -2);
    jwBolt([P.x + (Math.random() - 0.5), y + 0.1, P.z + (Math.random() - 0.5)], [P.x + (Math.random() - 0.5) * 1.6, y + 2.4, P.z + (Math.random() - 0.5) * 1.6], 0.08, 0.24, 2);
  }
}
// mô hình lính bóng tối (main.js addMob gọi): Igris · Beru · Bellion · lính thường
const SH_LOOK = {
  igris: { name: 'Igris', label: '⚔️ Igris', c: '#ff5a4a', look: 'igris', w: 'igrisblade', eye: '#5ab0ff', tagH: 4.1 },
  beru: { name: 'Beru', label: '🐜 Beru', c: '#7ac0ff', look: 'beru', w: 'beruclaw', eye: '#5ab8ff', tagH: 4.7 },
  bellion: { name: 'Bellion', label: '👑 Bellion', c: '#c8a8ff', look: 'bellion', w: 'bellionwhip', eye: '#c8a8ff', tagH: 3.6 },
  soldier: { name: 'Lính bóng tối', label: '👤 Lính bóng tối', c: '#8aa0ff', look: 'shsoldier', w: 'shadowblade', eye: '#6a8aff', tagH: 2.6 },
  shspear: { name: 'Thương sĩ bóng tối', label: '👤 Thương sĩ bóng tối', c: '#8aa0ff', look: 'shspear', w: 'shadowspear', eye: '#6a8aff', tagH: 2.8 },
  shtank: { name: 'Khiên thịt bóng tối', label: '👤 Khiên thịt bóng tối', c: '#8aa0ff', look: 'shtank', w: 'shadowaxe', eye: '#6a8aff', tagH: 3.4 },
};
export function shadowMob(m) {
  const L0 = SH_LOOK[m.sw] || SH_LOOK.soldier;
  const f = new Fighter({ name: L0.name, gender: 'm', outfit: 'office', bossLook: L0.look, hair: 'short', hairColor: '#0a0a10', skin: '#141622', eye: L0.eye, accent: L0.eye, acc: 'none', weapons: [L0.w, 'fist', 'fist'] });
  f.noShield = true;
  if (f.aura) { f.aura.material.color.set(m.sw === 'bellion' ? '#8a5aff' : JW.blue); f.aura.material.opacity = 0.25; }
  const t0 = tNow();
  if (m.sw === 'beru') beruAura(f);
  seeThrough(f, m);
  A.addFx(new THREE.Group(), 21, () => { // khói bóng tối bốc lên từ thân
    if (!f.group.parent || !f.group.visible || Math.random() > 0.5) return;
    const P = f.group.position, s = f.group.scale.y, a = Math.random() * 6.28;
    A.burst(P.x + Math.sin(a) * 0.4 * s, P.y + Math.random() * 1.8 * s, P.z + Math.cos(a) * 0.4 * s, Math.random() < 0.6 ? JW.dark : (m.sw === 'bellion' ? '#9a7aff' : JW.blue), 1, 0.6, 0.6, 0.12, -3);
  });
  // trồi lên từ mặt đất
  A.burst(m.x, 0.3, m.z, JW.dark, 24, 3, 0.8, 0.09, -2); A.burst(m.x, 0.8, m.z, m.sw === 'bellion' ? '#b08aff' : JW.blue, 12, 3, 0.6, 0.1, -1); A.groundRing(m.x, 0, m.z, JW.blue, 1.6, 0.5);
  const base = f.group.scale.y; A.addFx(new THREE.Group(), 0.45, (u) => { f.group.position.y = -1.6 * base * (1 - u); });
  if (['igris', 'beru'].includes(m.sw) && near(m.x, m.z, 50)) A.spName(m.x, L0.tagH + 0.5, m.z, { name: L0.name, icon: L0.label.split(' ')[0], c: L0.c });
  return { f, name: L0.name, label: L0.label, c: L0.c, tagH: L0.tagH };
}
// lính bóng tối đứng chắn giữa camera và Jin-Woo của mình (hoặc áp sát ống kính) thì gần như trong suốt
const seeMats = new WeakMap();
const seeMat = (a) => { let b = seeMats.get(a); if (!b) { b = a.clone(); b.transparent = true; b.opacity = 0.07; b.depthWrite = false; seeMats.set(a, b); } return b; };
function seeThrough(f, m) {
  let on = false; const kept = new Map();
  A.addFx(new THREE.Group(), 21, () => {
    const g = g0(), me = g.me; if (!f.group.parent || !me || m.o !== me.id) return;
    const C0 = g.cam.position, P = f.group.position, M0 = posOf(me), dx = M0.x - C0.x, dz = M0.z - C0.z, L = Math.hypot(dx, dz) || 1, t = ((P.x - C0.x) * dx + (P.z - C0.z) * dz) / L, side = Math.abs((P.x - C0.x) * dz - (P.z - C0.z) * dx) / L, s = f.group.scale.y;
    const want = t > -1.5 && t < L + (on ? 0.6 : 0.1) && side < (0.75 + (on ? 0.25 : 0)) * s + t * 0.12;
    if (want === on) return; on = want;
    if (on) f.group.traverse((o) => { if (o.isMesh && o.material) { kept.set(o, o.material); o.material = Array.isArray(o.material) ? o.material.map(seeMat) : seeMat(o.material); } });
    else { for (const [o, mt] of kept) o.material = mt; kept.clear(); }
  });
}
// khí hắc ám cuồn cuộn quanh Beru + cánh lửa vỗ (f.wingOpen: xoè rộng khi bay)
function beruAura(f) {
  let open = 0;
  A.addFx(new THREE.Group(), 21, () => {
    if (!f.group.parent || !f.beruWings) return;
    const t = tNow() / 1000; open += ((f.wingOpen ? 1 : 0) - open) * 0.18;
    for (const [i, w] of f.beruWings.entries()) { const fl = Math.sin(t * (4 + open * 10) + i * 0.7) * (0.1 + open * 0.16), k = 1 + open * 0.75; w.g.rotation.set(0, w.s * (0.45 - open * 0.25), w.s * (w.r + fl + open * 0.2)); w.g.scale.set(w.s * k, k, k); }
    if (!f.group.visible) return;
    const P = f.group.position, s = f.group.scale.y;
    for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = 0.3 + Math.random() * 0.6; A.burst(P.x + Math.sin(a) * r * s, P.y + Math.random() * 1.7 * s, P.z + Math.cos(a) * r * s, ['#05050c', '#14102e', '#05050c', '#4a4af0'][(Math.random() * 4) | 0], 1, 0.7, 0.9, 0.22, -2.6); }
    if (Math.random() < 0.25) { const a = Math.random() * 6.28; A.burst(P.x + Math.sin(a) * s * 0.8, P.y + 0.1, P.z + Math.cos(a) * s * 0.8, '#0a0a18', 3, 1.4, 1.1, 0.3, -0.6); }
  });
}
// nhát kiếm khí hình lưỡi liềm bay thẳng len m; tilt: nghiêng quanh hướng bay
function flyingSlash(x, y, z, yaw, len, r, tilt, c, hot, T = 0.4) {
  const grp = new THREE.Group(), inner = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = yaw; inner.rotation.z = tilt; grp.add(inner);
  const mk = (r0, r1, arc, col, o, dy) => { const s = new THREE.Shape(), N = 18; for (let i = 0; i <= N; i++) { const a = (i / N - 0.5) * arc; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r1, Math.cos(a) * r1); } for (let i = N; i >= 0; i--) { const a = (i / N - 0.5) * arc, k = Math.cos((i / N - 0.5) * Math.PI), q = r1 - (r1 - r0) * k; s.lineTo(Math.sin(a) * q, Math.cos(a) * q); } const me = new THREE.Mesh(new THREE.ShapeGeometry(s), basic(col, o, { side: THREE.DoubleSide })); me.rotation.x = Math.PI / 2; me.position.set(0, dy, -r1 * 0.7); inner.add(me); return me; };
  const ms = [mk(r * 0.5, r * 1.04, 2.5, '#1a0206', 0.55, -0.02), mk(r * 0.62, r, 2.4, c, 0.92, 0), mk(r * 0.85, r * 0.98, 2.1, hot, 0.95, 0.02)], o0 = ms.map((q) => q.material.opacity);
  A.addFx(grp, T, (u) => { const d = u * len; grp.position.set(x + Math.sin(yaw) * d, y, z + Math.cos(yaw) * d); grp.scale.setScalar(0.7 + u * 0.5); ms.forEach((q, i) => { q.material.opacity = o0[i] * (u > 0.7 ? (1 - u) / 0.3 : 1); }); if (Math.random() < 0.8) A.burst(grp.position.x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r * 0.8, grp.position.z + (Math.random() - 0.5) * r, Math.random() < 0.5 ? c : hot, 2, 2, 0.4, 0.12, 0); });
}
// tuyệt kỹ của Igris (Huyết Kiếm Trảm · Thập Tự Kiếm) và Beru (Trùng Ảnh Truy Sát · Hắc Dực Long Kích)
function shadowSkillFx(m, K) {
  const o = g0().mobs.get(m.mid); if (!o || !o.fighter) return;
  const ig = m.q === 'dashcut' || m.q === 'xwave', Q = K.sk[ig ? 'igris' : 'beru'].find((q) => q.kind === m.q), f = o.fighter, d = m.d, yw = m.yaw, sx = Math.sin(yw), sz = Math.cos(yw), RD = '#a00e1c', RH = '#ff5a4a', live = () => o.alive;
  if (near(m.x, m.z, 60)) A.spName(m.x, ig ? 4.6 : 5.2, m.z, { name: Q.name, icon: Q.icon, c: ig ? '#ff5a4a' : '#8a9cff' });
  if (m.q === 'dashcut') {
    f.playAnim('dashslash', (d + m.dt) / 0.48);
    A.addFx(new THREE.Group(), d + m.dt, (u) => { const P = posOf(o); if (live()) A.burst(P.x + (Math.random() - 0.5), 0.6 + Math.random() * 2.4, P.z + (Math.random() - 0.5), Math.random() < 0.5 ? RD : '#1a0206', u * (d + m.dt) > d ? 5 : 2, 2, 0.45, 0.16, -1); });
    A.lineWarn(m.x, m.z, yw, m.all, Q.w * 2, RD, d + m.dt);
    A.later(d + m.dt, () => { if (!live()) return; const x = m.x + sx * m.len, z = m.z + sz * m.len;
      for (let i = 0; i < 3; i++) A.crescent(x, 0, z, yw, i === 1 ? RH : RD, 5.4 - i * 0.4, 170, (i - 1) * 0.25, 0.35, 1.9);
      flyingSlash(x, 1.7, z, yw, Math.max(2, m.all - m.len), 2.6, 0.25, RD, RH, 0.35); if (near(x, z, 60)) { A.sfx.swing(); A.noise(0.25, 0.3, 1100); } shakeNear(x, z, 25, 0.35); });
  } else if (m.q === 'xwave') {
    f.playAnim('slash', d * 0.75); A.later(d * 0.62, () => { if (live()) f.playAnim('backslash', 0.5); });
    A.lineWarn(m.x, m.z, yw, m.len, Q.w * 2, RD, d);
    A.addFx(new THREE.Group(), d, () => { if (live()) A.burst(m.x + sx + (Math.random() - 0.5) * 2.4, 0.5 + Math.random() * 3, m.z + sz + (Math.random() - 0.5) * 2.4, Math.random() < 0.6 ? RD : '#4aa8ff', 2, 1.5, 0.4, 0.13, -1); });
    for (const [at, t] of [[d * 0.45, 0.785], [d * 0.95, -0.785]]) A.later(at, () => { if (!live()) return; A.crescent(m.x, 0, m.z, yw, RH, 5.2, 160, t, 0.3, 2); if (near(m.x, m.z, 60)) { A.sfx.swing(); A.noise(0.15, 0.25, 1500); } });
    A.later(d, () => { if (!live()) return; for (const t of [0.785, -0.785]) flyingSlash(m.x + sx * 1.6, 2.4, m.z + sz * 1.6, yw, m.len - 1.6, 4, t, RD, RH, 0.5); A.boom(m.x + sx * 2, 2, m.z + sz * 2, 1.8, RD, 0);
      for (let i = 0; i < 8; i++) A.later(i * 0.055, () => { const q = m.len * (i + 1) / 8; A.burst(m.x + sx * q, 0.2, m.z + sz * q, i % 2 ? '#8a7a6a' : RD, 8, 5, 0.6, 0.16, 9); }); if (near(m.x, m.z, 60)) { A.sfx.boom(0.7); A.noise(0.4, 0.3, 700); } shakeNear(m.x, m.z, 30, 0.5); });
  } else if (m.q === 'shadowrush') {
    f.playAnim('qcharge', d + 0.1); A.burst(m.x, 1.5, m.z, '#05050c', 40, 5, 0.8, 0.28, -1); A.burst(m.x, 1.5, m.z, '#4a4af0', 14, 5, 0.5, 0.12, 0); if (near(m.x, m.z)) A.noise(0.25, 0.2, 2400);
  } else { // bay lên, xoè cánh; beruDiveFx lo phần lao xuống
    const tok = f.flyTok = {}; f.wingOpen = true; f.playAnim('scream', d / 0.6); A.groundRing(m.x, 0, m.z, '#4a4af0', 3.4, 0.4); A.burst(m.x, 0.2, m.z, '#0a0a18', 30, 6, 0.8, 0.24, 2); if (near(m.x, m.z, 60)) A.tone(110, d, 'sawtooth', 0.08, 260);
    A.addFx(new THREE.Group(), d + 0.12, (u) => { if (f.flyTok !== tok || !live()) return; f.group.position.y = 7.5 * Math.sin(Math.min(1, u * 1.15) * Math.PI / 2); });
    A.later(d + 0.6, () => { if (f.flyTok === tok) { f.flyTok = null; f.wingOpen = false; } });
  }
}
// Beru: bóng mờ dịch chuyển tới chỗ mới, tung đấm / vuốt vào mục tiêu
function beruHitFx(m) {
  const o = g0().mobs.get(m.mid); if (!o || !o.fighter) return;
  const f = o.fighter, x0 = o.x, z0 = o.z, y = m.ty + 1.3, dx = m.x - x0, dz = m.z - z0;
  for (let i = 1; i <= 3; i++) { const g = ghostFigBig(x0 + dx * i / 4, z0 + dz * i / 4, m.yaw, 0.28 + i * 0.05); if (!g) break; }
  Object.assign(o, { x: m.x, z: m.z, tx: m.x, tz: m.z, yaw: m.yaw, tyaw: m.yaw });
  f.playAnim(m.e ? 'uppercut' : ['punchR', 'slash', 'punchL', 'backslash'][m.i % 4], m.e ? 0.4 : 0.2);
  A.burst(x0, 1.6, z0, '#05050c', 12, 3, 0.5, 0.24, -1);
  for (let i = 0; i < 3; i++) A.crescent(m.tx, m.ty, m.tz, m.yaw + Math.PI, i === 1 ? '#dfe6ff' : '#4a4af0', 2.4 - i * 0.2, 130, -0.8 + i * 0.5 + (m.i % 2 ? 0.8 : 0), 0.2, 1.2);
  A.burst(m.tx, y, m.tz, m.i % 2 ? '#4a4af0' : '#dfe6ff', 9, 6, 0.3, 0.1, 0);
  if (m.e) { impactStar(m.tx, y, m.tz, m.yaw, 1.3); A.boom(m.tx, y, m.tz, 2, '#2a2ab0', 0); A.groundRing(m.tx, m.ty, m.tz, '#4a4af0', 3, 0.4); shakeNear(m.tx, m.tz, 22, 0.35); }
  if (near(m.tx, m.tz)) { if (m.e) A.sfx.smash(); else A.noise(0.07, 0.2, 1800); }
}
// dư ảnh đen tím cỡ Beru
function ghostFigBig(x, z, yaw, life) { const grp = new THREE.Group(), mat = basic('#1c1850', 0.55), add = (g, px, py, pz) => { const o = new THREE.Mesh(g, mat); o.position.set(px, py, pz); grp.add(o); }; if (!GF.head) ghostFig(x, -50, z, 0, '#000000', 0.05, 0); add(GF.head, 0, 1.72, 0); add(GF.body, 0, 1.18, 0); for (const s of [-1, 1]) { add(GF.limb, s * 0.11, 0.5, 0); add(GF.limb, s * 0.3, 1.2, 0); } grp.scale.setScalar(1.75); grp.position.set(x, 0, z); grp.rotation.y = yaw; A.addFx(grp, life, (u) => { mat.opacity = 0.55 * (1 - u); }); return grp; }
// Beru: từ trên cao lao thẳng xuống điểm (m.x, m.z) rồi nổ năng lượng
function beruDiveFx(m) {
  const o = g0().mobs.get(m.mid); if (!o || !o.fighter) return;
  const f = o.fighter, tok = f.flyTok = {}, x0 = o.x, z0 = o.z, d = m.d; f.wingOpen = true; f.playAnim('dashpunch', d + 0.45); A.groundRing(m.x, 0, m.z, '#4a4af0', m.r, d + 0.1);
  A.addFx(new THREE.Group(), d, (u) => { if (f.flyTok !== tok || !o.alive) return; const k = u * u, x = x0 + (m.x - x0) * k, z = z0 + (m.z - z0) * k, y = 7.5 * (1 - k); o.x = x; o.z = z; f.group.position.set(x, y, z); f.group.rotation.y = m.yaw; A.burst(x, y + 1.6, z, Math.random() < 0.5 ? '#4aa8ff' : '#05050c', 5, 2, 0.45, 0.22, 0); });
  A.later(d, () => {
    if (f.flyTok === tok) { f.flyTok = null; A.later(0.25, () => { if (!f.flyTok) f.wingOpen = false; }); } if (!o.alive) return;
    Object.assign(o, { x: m.x, z: m.z, tx: m.x, tz: m.z }); const x = m.x, z = m.z;
    groundCrack(x, 0, z, m.r * 0.8, '#4a4af0'); A.boom(x, 0.8, z, 3.4, '#2a2ab0', 1); A.boom(x, 0.8, z, 1.8, '#bfe4ff', 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 16), basic('#3a3ae0', 0.5, { side: THREE.DoubleSide })); A.addFx(dome, 0.45, (u) => { dome.position.set(x, 0.3, z); dome.scale.setScalar(0.5 + m.r * (1 - (1 - u) * (1 - u))); dome.material.opacity = 0.5 * (1 - u); });
    for (let i = 0; i < 3; i++) A.later(i * 0.08, () => A.groundRing(x, 0, z, i % 2 ? '#dfe6ff' : '#4a4af0', m.r * (0.6 + i * 0.25), 0.5)); A.burst(x, 0.6, z, '#05050c', 46, 9, 0.9, 0.3, 3); A.burst(x, 0.6, z, '#4aa8ff', 26, 10, 0.6, 0.14, 2);
    if (near(x, z, 70)) { A.sfx.boom(0.9); A.sfx.smash(); A.noise(0.5, 0.35, 400); } shakeNear(x, z, 35, 0.7);
  });
}
// hiệu ứng thêm khi lính bóng tối ra đòn
export function heroMobAtk(o, w, d) {
  if (o.k !== 'shadow') return;
  A.later(d, () => {
    const P = posOf(o), y = P.y || 0;
    if (w === 'bellionwhip') { for (let i = 0; i < 3; i++) A.crescent(P.x, y, P.z, o.yaw, i === 1 ? '#f0e6ff' : '#9a6aff', 5.6 - i * 0.4, 240, (i - 1) * 0.2, 0.32, 1.4); A.groundRing(P.x, y, P.z, '#9a6aff', 5.5, 0.35); if (near(P.x, P.z)) A.noise(0.15, 0.25, 1200); }
    else if (w === 'igrisblade') { A.crescent(P.x, y, P.z, o.yaw, '#3a8af0', 5, 150, 0.4, 0.28, 1.9); A.crescent(P.x, y, P.z, o.yaw, '#d8f4ff', 4.6, 135, 0.4, 0.2, 1.9); }
    else if (w === 'beruclaw') for (let i = 0; i < 3; i++) A.crescent(P.x, y, P.z, o.yaw, i === 1 ? '#bfe4ff' : '#4a4af0', 4 - i * 0.25, 120, -0.7 + i * 0.7, 0.2, 2);
    else A.crescent(P.x, y, P.z, o.yaw, '#6a8aff', 2.3, 120, 0.3, 0.2, 1.1);
  });
}

/* ---- móc cho main.js */
// tryZ gọi trước khi xét hồi chiêu Z: true = đã xử lý (Last Stand của Cyberskeleton · Sanji bấm Z lần nữa → Boeuf Burst)
export function heroPreZ(K) {
  const g = g0(), L = g.L, me = g.me; if (!me || !me.alive || !K) return false;
  if (K.kind === 'obrevert') { // Obrakhan dạng Lõi Sao: trở về dạng thường
    if (L.chargeT > 0 || L.stunT > 0 || L.freezeT > 0 || (L.zCd || 0) > 0) return true;
    L.zCd = 0.6; A.send({ t: 'z', y: +A.camYaw().toFixed(3) }); return true;
  }
  if (K.kind === 'laststand') {
    if (L.skelZ || L.stunT > 0 || L.freezeT > 0 || (L.silT || 0) > 0) return true;
    L.skelZ = true; L.zCd = 99; L.chargeT = K.charge / 1000 + 0.05; L.aimT = 1; L.blocking = false; me.flags &= ~C.F_BLOCK;
    A.send({ t: 'z', y: +A.camYaw().toFixed(3) }); A.updateHud(); return true;
  }
  if (K.kind === 'ifrit' && L.ifritUntil > tNow()) {
    if (tNow() - (L.ifritAt || 0) < 450 || L.stunT > 0 || L.freezeT > 0) return true;
    L.ifritUntil = 0; A.send({ t: 'z', y: +A.camYaw().toFixed(3) }); return true;
  }
  if (K.kind === 'tojiphantom' && L.tojiZUntil > tNow() && !L.tojiZUsed) { // Toji: bấm Z lần nữa → hiện ra sau lưng mục tiêu
    if (tNow() - (L.tojiZAt || 0) < K.gap || L.stunT > 0 || L.freezeT > 0 || L.veh) return true;
    if ((L.silT || 0) > 0) { A.toast('🔇 Đang bị câm lặng – không dùng được chiêu!'); return true; }
    const o = tojiPick(K.range);
    if (!o) { A.toast('👤 Không có kẻ địch trong ' + K.range + ' m'); return true; } // không mất lượt
    const b = tojiBehind(o), ny = S.groundAt(g.map, b.x, b.z, (o.y || 0) + 0.5);
    L.tojiZUsed = true;
    L.x = b.x; L.z = b.z; L.y = ny; L.vx = L.vz = L.kx = L.kz = 0; L.vy = 0; L.dashT = 0; L.rush = null;
    L.yaw = me.yaw = Math.atan2(o.x - b.x, o.z - b.z); me.x = b.x; me.z = b.z;
    A.send({ t: 'z', y: +L.yaw.toFixed(3), tg: o.id, x2: +b.x.toFixed(2), z2: +b.z.toFixed(2) }); A.sendState(true); A.updateHud();
    return true;
  }
  return false;
}
// hệ số tốc đánh riêng (David: máu dưới 40% đánh nhanh hơn)
export function heroAspMul() {
  const g = g0(), me = g && g.me; if (!me) return 1;
  const P = S.PASSIVE[(me.baseProfile || me.profile).outfit];
  return P && P.aspLow && me.hp < (me.mh || 1) * P.aspLow ? 1 + (P.aspUp || 0) : 1;
}
// hệ số lực nhảy riêng (hiện không nhân vật nào dùng)
export function heroJumpMul() { return 1; }
// ngay sau khi mình đánh thường (hiện không nhân vật nào dùng)
export function heroAttack(wk, mv) { const me = g0().me, P = S.PASSIVE[(me.baseProfile || me.profile).outfit]; if (P && P.lunge) titanLunge(P.lunge); }
// hiệu ứng thêm cho đòn đánh thường: nhát chém sấm Zenitsu · dư ảnh Sandevistan
export function heroAttackFx(p, wk, mv) {
  if (wk === 'gunfiend') { gunShotFx(p); return; }
  const t = tNow(); if (!(p.zenUntil > t || p.sandeUntil > t || p.gbBladeUntil > t || p.csmTok || p.bankaiTok || p.fighter.apeJaw)) return;
  const P = posOf(p), yw = yawOf(p);
  if (p.fighter.apeJaw) { const x = P.x + Math.sin(yw) * 3.4, z = P.z + Math.cos(yw) * 3.4, y = P.y || 0; A.later(0.1, () => { impactStar(x, y + 1.7, z, yw, 1.8); shockRing(x, y + 1.7, z, yw, 0.9, AP.gd3, 0.28); A.burst(x, y + 0.3, z, AP.dust, 8, 6, 0.5, 0.2, 6); }); shakeNear(x, z, 14, 0.15); return; } // Goku SSJ4 dạng khỉ: cú đấm khổng lồ
  if (p.bankaiTok) { const tl = (Math.random() - 0.5) * 1.6; A.crescent(P.x, P.y, P.z, yw, IG.rd, 3.5, 160, tl, 0.26, 1.15); A.crescent(P.x, P.y, P.z, yw, IG.bk, 3.2, 150, tl, 0.3, 1.17); A.burst(P.x + Math.sin(yw) * 1.8, P.y + 1.1, P.z + Math.cos(yw) * 1.8, IG.bk, 7, 4, 0.35, 0.12, 0); return; } // Ichigo Bankai: nhát chém đen viền đỏ
  if (p.csmTok) { redArcs(P.x + Math.sin(yw) * 1.6, P.y + 1.4, P.z + Math.cos(yw) * 1.6, 2, 3, 0.07); return; } // Chainsaw Man thức tỉnh: nhát cưa giật sét đỏ
  if (p.gbBladeUntil > t) { const tl = (Math.random() - 0.5) * 1.4; A.crescent(P.x, P.y, P.z, yw, GB.pk, 3.2, 150, tl, 0.26, 1.1); A.crescent(P.x, P.y, P.z, yw, '#ffffff', 2.8, 120, tl, 0.18, 1.12); A.burst(P.x + Math.sin(yw) * 1.8, P.y + 1.1, P.z + Math.cos(yw) * 1.8, GB.pk, 7, 4, 0.35, 0.08, 0); }
  if (p.zenUntil > t) {
    const K = SPS.thunder.kc;
    A.crescent(P.x, P.y, P.z, yw, K.c, 3.2, 150, (Math.random() - 0.5) * 1.2, 0.22, 1.1);
    for (let i = 0; i < 2; i++) { const a = yw + (Math.random() - 0.5) * 1.6, r = 1 + Math.random() * 2.2; A.zigzag3(P.x + Math.sin(yw) * 0.6, P.y + 1.2, P.z + Math.cos(yw) * 0.6, P.x + Math.sin(a) * r, P.y + 0.6 + Math.random() * 1.2, P.z + Math.cos(a) * r, i ? '#ffffff' : K.c, 0.5); }
    if (near(P.x, P.z)) A.noise(0.06, 0.15, 3200);
  }
  if (p.sandeUntil > t) for (let i = 1; i <= 3; i++) ghostFig(P.x - Math.sin(yw) * i * 0.35, P.y, P.z - Math.cos(yw) * i * 0.35, yw, SANDE[(i + ((t / 80) | 0)) % SANDE.length], 0.3, 0.4, 1);
}

/* ------------------------------------------------------------ Sasuke Z · Itachi C, Z · Kakashi C, Z (hộ thần Kim Ô, Nguyệt Lang: spirits.js) */
const PI2 = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
// trời tối sầm lại sec giây
function skyDim(sec, bg) { const el = $('hxsky'), tok = el._k = (el._k || 0) + 1; el.style.background = bg; el.style.opacity = '1'; rt(sec, () => { if (el._k === tok) el.style.opacity = '0'; }); }
// vòm nổ nhiều lớp nở nhanh rồi tan: lay = [[màu, độ đậm, tỉ lệ bán kính]…]
function blastDome(x, y, z, r, lay, life = 0.9) {
  const geo = new THREE.SphereGeometry(1, 32, 16, 0, PI2, 0, Math.PI / 2), grp = new THREE.Group(); grp.position.set(x, y + 0.02, z);
  const ms = lay.map(([c, o, s]) => { const q = new THREE.Mesh(geo, basic(c, o, { side: THREE.DoubleSide })); q.userData = { o, s }; grp.add(q); return q; });
  A.addFx(grp, life, (u) => { const k = 1 - Math.pow(1 - Math.min(1, u / 0.4), 3); for (const q of ms) { q.scale.setScalar(Math.max(0.01, r * q.userData.s * k)); q.material.opacity = q.userData.o * (u < 0.3 ? 1 : Math.max(0, 1 - (u - 0.3) / 0.7)); } });
}
// vành chấn động nằm ngang nở tới bán kính r
function waveRing(x, y, z, r, c, life = 0.5, th = 0.16) {
  const mat = basic(c, 0.9), t = new THREE.Mesh(new THREE.TorusGeometry(1, th, 6, 48), mat); t.rotation.x = Math.PI / 2; t.position.set(x, y + 0.35, z);
  A.addFx(t, life, (u) => { const k = 1 - Math.pow(1 - u, 2.2); t.scale.set(Math.max(0.01, r * k), Math.max(0.01, r * k), Math.max(0.05, 3 * (1 - u))); mat.opacity = 0.9 * (1 - u); });
}

// ---- Sasuke Z: Lôi Long Giáng Thế
// mây giông đen cuộn, chớp loé bên trong
function stormCloud(x, y, z, r, sec) {
  const grp = new THREE.Group(), geo = new THREE.IcosahedronGeometry(1, 1), puffs = []; grp.position.set(x, y, z);
  for (let i = 0; i < 26; i++) {
    const q = Math.sqrt((i + 0.5) / 26), a = i * 2.4, s = r * rnd(0.26, 0.4), b = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: ['#2c3454', '#1e2440', '#3c476e'][i % 3], emissive: '#000000', transparent: true, opacity: 0 }));
    b.position.set(Math.sin(a) * q * r, rnd(-0.5, 1), Math.cos(a) * q * r); b.scale.set(s, s * 0.5, s); grp.add(b); puffs.push(b);
  }
  A.addFx(grp, sec, (u) => {
    const t = u * sec, k = Math.min(1, t / 0.4) * Math.min(1, (sec - t) / 0.7); grp.rotation.y = t * 0.25; grp.scale.set(0.55 + 0.45 * k, 1, 0.55 + 0.45 * k);
    for (const b of puffs) { b.material.opacity = 0.96 * k; b.material.emissive.multiplyScalar(0.86); }
    if (k > 0.4 && Math.random() < 0.35) puffs[(Math.random() * puffs.length) | 0].material.emissive.set('#8fd0ff');
  });
}
// gọi giông: tay giơ lên trời, sét nối tay với mây; rồng sét cuộn quanh vùng mục tiêu chờ lệnh lao xuống (tin 'sddive')
function stormDragonFx(m, p, K) {
  const d = m.d, dd = K.dive / 1000, V0 = 64, ALT = 15, RC = 8, W0 = 4.5, x0 = m.lx, z0 = m.lz, y0 = yAt(x0, z0), st = p.sdz = { x: x0, y: y0, z: z0, go: false, cancel: false };
  const c = K.c, seen = near(m.x, m.z, 70) || near(x0, z0, 70);
  p.fighter.playAnim('raise', d + dd); p.fighter.heroEye = { c: '#d8f4ff', until: g0().t + d + dd }; handFx(p, d + dd * 0.6, [c, '#ffffff', K.c2], 1, -2, 0.6);
  A.spName(m.x, m.y + 2.9, m.z, K);
  if (seen) { A.sayLine(m.x, m.y + 3.6, m.z, K.say, c); skyDim(d + dd + 0.3, 'rgba(6,10,36,.5)'); A.noise(d + dd, 0.18, 240); A.tone(48, d, 'sawtooth', 0.1, 30); A.later(d * 0.3, () => A.sfx.roar()); }
  A.warnDisk(x0, z0, m.r, d + dd, c); stormCloud(x0, y0 + ALT + 6, z0, m.r * 0.62, d + dd + 1.2); stormCloud(m.x, m.y + 13, m.z, 5, d + 0.8);
  for (let i = 0; i < 7; i++) A.later(0.08 + i * d / 7, () => { const h = handPos(p); A.zigzag3(h.x, h.y, h.z, h.x + rnd(-2, 2), m.y + 13, h.z + rnd(-2, 2), i % 2 ? '#ffffff' : c, 1); });
  for (let i = 0; i < 10; i++) A.later(0.1 + i * d / 11, () => { const a = i * 1.9 + Math.random(); A.bolt(x0 + Math.sin(a) * m.r * 0.85, z0 + Math.cos(a) * m.r * 0.85, i % 2 ? K.c2 : c); });
  const { grp, head, jaw, segs, N, SPC, pose, size } = yjDragon(DRG.storm, 28, 1.75), total = d + dd + N * SPC / V0 + 0.6, a0 = m.yaw + 2.2, hist = [];
  const coil = (w) => [x0 + Math.sin(a0 + w) * RC, y0 + ALT + Math.sin(w * 0.9) * 1.2, z0 + Math.cos(a0 + w) * RC];
  for (let i = 0; i <= 90; i++) hist.push(coil(-i * 0.09));
  let B = null, Tp = 0;
  const at = (t) => {
    if (!B || t < B.t) return coil(t * W0);
    const q = (t - B.t) / dd; if (q > 1) return [st.x, st.y - 1 - (t - B.t - dd) * V0, st.z]; // đã cắm xuống đất: phần thân còn lại đổ theo
    const e = Math.pow(q, 1.5), i = 1 - e, f = (k) => i * i * i * B.a[k] + 3 * i * i * e * B.b[k] + 3 * i * e * e * B.c[k] + e * e * e * B.e[k]; return [f(0), f(1), f(2)];
  };
  A.addFx(grp, total, (u) => {
    const T = u * total; if (st.cancel) { grp.visible = false; return; }
    if (st.go && !B) { const a = coil(Tp * W0), b = coil(Tp * W0 + 0.05), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; B = { t: Tp, a, b: [a[0] + (b[0] - a[0]) / l * 6, a[1] + 3, a[2] + (b[2] - a[2]) / l * 6], c: [st.x, st.y + ALT + 4, st.z], e: [st.x, st.y - 1, st.z] }; }
    const n = Math.min(14, Math.max(1, Math.ceil((T - Tp) * 90))); for (let i = 1; i <= n; i++) hist.unshift(at(Tp + (T - Tp) * i / n));
    Tp = T; head.position.set(...hist[0]); placeBody(segs, hist, SPC); pose(at(T + 0.02), T); size(Math.min(1, 0.15 + T / 0.3)); jaw.rotation.x = B ? 0.8 : 0.35 + Math.sin(T * 9) * 0.15;
    if (Math.random() < 0.6) { const s = segs[(Math.random() * N) | 0].position; if (s.y > st.y + 1) A.zigzag3(s.x, s.y, s.z, s.x + rnd(-2.4, 2.4), s.y + rnd(-1.8, 1.8), s.z + rnd(-2.4, 2.4), Math.random() < 0.5 ? '#ffffff' : c, 0.5); }
  });
}
function stormDiveFx(m, p) {
  const st = p.sdz; if (st) { if (Math.hypot(st.x - m.x, st.z - m.z) > 1.5) A.warnDisk(m.x, m.z, m.r, m.d, '#ffffff'); st.x = m.x; st.y = m.y; st.z = m.z; st.go = true; }
  if (near(m.x, m.z, 70)) { A.sfx.roar(); A.tone(950, m.d, 'sawtooth', 0.06, -820); A.noise(m.d, 0.22, 900); }
}
function stormBoomFx(m, p, K) {
  const { x, y, z, r } = m, c = K.c, hot = '#ffffff', q0 = Math.min(r, 13); // q0: cỡ của phần lõi nổ, các vòng sét thì lan hết r
  A.boom(x, y + 1, z, q0 * 0.6, c, 1); blastDome(x, y, z, r, [['#2f6cff', 0.3, 1], ['#7fc4ff', 0.35, 0.62], ['#ffffff', 0.85, 0.22]], 0.95);
  const net = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), basic('#e8fbff', 0.8, { wireframe: true })); net.position.set(x, y, z);
  A.addFx(net, 0.8, (u) => { net.scale.setScalar(Math.max(0.01, r * 1.02 * (1 - Math.pow(1 - Math.min(1, u / 0.45), 3)))); net.rotation.y = u * 3; net.material.opacity = (Math.random() < 0.7 ? 0.8 : 0.25) * (1 - u); });
  const pil = new THREE.Group(), p1 = basic('#4f9dff', 0.6, { side: THREE.DoubleSide }), p2 = basic(hot, 0.95); // cột sét nối trời đất
  for (const [q, mt] of [[1, p1], [0.45, p2]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(q, q * 1.25, 30, 18, 1, true), mt); b.position.y = 15; pil.add(b); } pil.position.set(x, y, z);
  A.addFx(pil, 0.7, (u) => { const k = q0 * 0.3 * (1 - u * u); pil.scale.set(k, 1, k); p1.opacity = 0.6 * (1 - u); p2.opacity = 0.95 * (1 - u); });
  for (let w = 0; w < 3; w++) A.later(w * 0.13, () => { for (let i = 0; i < 11; i++) { const a = i / 11 * PI2 + w * 0.4 + rnd(-0.2, 0.2), q = r * rnd(0.6, 1); A.zigzag3(x, y + 0.4, z, x + Math.sin(a) * q, y + 0.25, z + Math.cos(a) * q, (i + w) % 2 ? hot : c, 1.3); } }); // sét bò trên mặt đất
  for (let i = 0; i < 14; i++) A.later(0.05 + i * 0.04, () => { const a = i * 2.4, q = r * rnd(0.3, 0.95); A.bolt(x + Math.sin(a) * q, z + Math.cos(a) * q, i % 2 ? K.c2 : c); });
  groundCrack(x, y, z, q0 * 0.85, c); waveRing(x, y, z, r, '#bfe8ff', 0.6); A.groundRing(x, y, z, hot, r * 0.7, 0.5); A.groundRing(x, y, z, c, r, 0.7);
  for (let i = 0; i < 3; i++) A.later(i * 0.06, () => { A.burst(x, y + 0.6, z, i % 2 ? hot : c, 26, 13, 0.7, 0.18, 6); A.burst(x, y + 0.4, z, '#5a5560', 12, 9, 0.9, 0.26, 14); });
  A.addFx(new THREE.Group(), 1.5, (u) => { if (Math.random() < 0.55 * (1 - u)) { const a = Math.random() * PI2, q = Math.sqrt(Math.random()) * r, sx = x + Math.sin(a) * q, sz = z + Math.cos(a) * q; A.zigzag3(sx, y + 0.1, sz, sx + rnd(-1.6, 1.6), y + rnd(0.2, 1.4), sz + rnd(-1.6, 1.6), Math.random() < 0.5 ? hot : c, 0.5); } }); // tia điện còn sót lại
  A.later(m.w, () => { waveRing(x, y, z, m.r2, c, 0.6, 0.1); A.groundRing(x, y, z, K.c2, m.r2, 0.7); for (let i = 0; i < 14; i++) { const a = i / 14 * PI2 + 0.2, b = a + 0.45; A.zigzag3(x + Math.sin(a) * m.r2 * 0.9, y + 0.4, z + Math.cos(a) * m.r2 * 0.9, x + Math.sin(b) * m.r2 * 0.9, y + 0.4, z + Math.cos(b) * m.r2 * 0.9, i % 2 ? hot : c, 1.2); } }); // sóng điện quét thêm một lượt, vành sét khép kín mép vùng nổ
  if (near(x, z, 80)) { A.sfx.boom(1); A.sfx.smash(); A.noise(1.1, 0.4, 420); A.tone(1500, 0.35, 'sawtooth', 0.06, -1300); }
  shakeNear(x, z, r + 25, 1.1);
}

/* ------------------------------------------------------------ Naruto Z · Kakashi Q, E */
// Naruto Z: từng phân thân hiện ra ở một phía (K.from), lao tới đâm Rasengan đúng lúc server tính đòn, xong thì tan thành khói
function nrClonesFx(m, p, K) {
  const g = g0(), dash = K.dash / 1000, ev = K.every / 1000, aim = () => { const o = m.tg && (g.players.get(m.tg) || g.mobs.get(m.tg)); return o && o.alive ? [o.x, o.y || 0, o.z] : [m.tx, 0, m.tz]; }, v = new THREE.Vector3();
  p.fighter.playAnim('raise', 0.55); if (near(m.x, m.z, 60)) { A.spName(m.x, m.y + 3.1, m.z, K); A.sfx.summon(); }
  A.warnDisk(m.tx, m.tz, K.rad, dash, K.ui);
  K.from.forEach(([kind, a], i) => {
    const hit = dash + i * ev, T = kind === 's' ? 0.75 : kind === 'k' ? 0.62 : 0.52, last = i === K.n - 1, t0 = Math.max(0, hit - T), run = hit - t0, off = kind === 's' ? 11 : kind === 'g' ? 3 : last ? 1.4 : 6.5;
    A.later(t0, () => {
      if (!g0() || g0() !== g) return;
      const f = new Fighter(p.profile), ball = A.rasenganBall(last ? 2.6 : 1.3), grp = new THREE.Group(), [bx, by, bz] = aim(), sx = bx + Math.sin(a) * off, sz = bz + Math.cos(a) * off; f.group.rotation.order = 'YXZ'; grp.add(f.group, ball); let lt = tNow(), end = null;
      if (kind === 's') A.summonSmoke(sx, sz, 0.8); else if (kind === 'g') { groundCrack(sx, by, sz, 1.3, '#c8a070'); A.burst(sx, by + 0.2, sz, '#8a6a4a', 22, 8, 0.7, 0.2, 11); if (near(sx, sz)) A.sfx.smash(); } else A.burst(sx, by + 10.5, sz, '#ffffff', 14, 4, 0.6, 0.35, 0);
      f.playAnim('rasengan', run / 0.74);
      A.addFx(grp, run + 0.3, (u) => {
        const t = u * (run + 0.3), n = tNow(), dt = Math.min(0.05, (n - lt) / 1000); lt = n; const [ax, ay, az] = aim(), k = Math.min(1, t / run), e = kind === 's' ? k : k * k * (3 - 2 * k), stop = 0.95;
        const tx = ax + Math.sin(a) * stop, tz = az + Math.cos(a) * stop; let x = sx + (tx - sx) * e, z = sz + (tz - sz) * e, y = ay, pitch = 0;
        if (kind === 'g') { y = ay - 2.3 * (1 - e) + Math.sin(e * Math.PI) * 0.7; pitch = -0.7 * (1 - k); } else if (kind === 'k') { y = ay + (last ? 13 : 10) * (1 - e) + 0.9; pitch = 1.15; }
        if (k >= 1) { end = end || [x, y, z]; [x, y, z] = end; }
        f.group.position.set(x, y, z); f.group.rotation.set(pitch, a + Math.PI, 0); f.update(dt, { speed: kind === 's' && k < 1 ? 1.5 : 0, grounded: kind === 's' });
        f.group.updateMatrixWorld(true); f.R.hand.getWorldPosition(v); ball.position.copy(v); ball.visible = k < 1; ball.scale.setScalar(Math.min(1, 0.3 + k)); ball.userData.spin.rotation.x += 0.5; ball.userData.spin.rotation.y += 0.7;
        if (Math.random() < 0.7) A.burst(v.x, v.y, v.z, Math.random() < 0.5 ? '#bfeaff' : '#4aa8ff', 1, 2, 0.3, 0.09, 0); if (kind === 'k' && Math.random() < 0.6) A.burst(x, y + 1.6, z, '#ffffff', 1, 0.6, 0.35, 0.12, 0); if (kind === 's' && Math.random() < 0.5) A.burst(x, ay + 0.15, z, '#d8d0c0', 1, 1.5, 0.4, 0.13, 0);
        if (u >= 1) A.summonSmoke(x, z, 0.5);
      });
    });
  });
}
function nrHitFx(m, p, K) {
  const { x, y, z } = m, r = K.rad * (m.last ? 1.4 : 1); A.bigBoomFx({ fx: 'rasengan', x, y: y + 0.8, z, r: r * 0.7 });
  impactStar(x, y + 1.1, z, Math.random() * 6, m.last ? 2.6 : 1.2); shockRing(x, y + 1.1, z, Math.random() * 3, m.last ? 2 : 1, '#bfeaff', 0.35); A.burst(x, y + 1.1, z, '#7ac8ff', m.last ? 34 : 14, m.last ? 12 : 7, 0.45, 0.13, 0);
  if (m.last) { groundCrack(x, y, z, r * 0.7, '#5ab8ff'); blastDome(x, y, z, r, [['#2f7cff', 0.4, 1], ['#bfeaff', 0.6, 0.6]], 0.6); if (near(x, z, 60)) A.sfx.boom(0.9); } if (near(x, z, 60)) A.sfx.smash(); shakeNear(x, z, 24, m.last ? 0.8 : 0.3);
}
// Kakashi Q: sét tụ ở tay phải, lôi long con quấn quanh cánh tay rồi phóng ra thành rồng sét khổng lồ
function raiDragonFx(m, p, K) {
  const d = m.d, T = m.ms, x = m.x, y = m.y || 0, z = m.z, yw = m.yaw, fx = Math.sin(yw), fz = Math.cos(yw), c = K.c;
  const D = yjDragon(DRG.storm, 14, 0.13), orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), basic('#dff6ff', 0.85, ADD)), grp = new THREE.Group(); grp.add(D.grp, orb); p.fighter.heroEye = { c: '#ff3a3a', until: g0().t + d + 0.4 };
  A.lineWarn(x, z, yw, m.len, K.w * 2, c, d + 0.1);
  A.addFx(grp, d + 0.05, (u) => {
    const t = u * d, h = handPos(p), at = (s) => { const w = t * 13 - s * 3.2; return [h.x + Math.sin(w) * (0.45 + s * 0.05), h.y + 0.1 + Math.sin(w * 0.5) * 0.3, h.z + Math.cos(w) * (0.45 + s * 0.05)]; };
    orb.position.copy(h); orb.scale.setScalar(0.6 + u * 1.5 + Math.random() * 0.4); D.head.position.set(...at(0)); D.segs.forEach((s, i) => s.position.set(...at((i + 1) * D.SPC))); D.pose(at(-0.2), t); D.size(Math.min(1, t / 0.15));
    for (let i = 0; i < 2; i++) { const a = Math.random() * PI2, l = 0.8 + u * 1.8; A.zigzag3(h.x, h.y, h.z, h.x + Math.sin(a) * l, h.y + rnd(-1, 1.2), h.z + Math.cos(a) * l, Math.random() < 0.4 ? '#ffffff' : c, 0.6); }
  });
  if (near(x, z)) for (let t = 0; t < d; t += 0.05) A.later(t, () => A.tone(2000 + Math.random() * 1500, 0.04, 'square', 0.03, rnd(-400, 400)));
  A.later(d, () => {
    if (!p.alive) return;
    let last = -9; const px = x, pz = z; A.boom(x + fx, y + 1.2, z + fz, 1.8, c, 0); shockRing(x + fx, y + 1.3, z + fz, yw, 1.6, '#ffffff', 0.35);
    dragonRush(x, y, z, yw, m.len, T, { pal: DRG.storm, n: 26, R: 1.15, up: 2.1, amp: 1.05, tick(h) {
      for (let i = 0; i < 2; i++) A.zigzag3(h[0], h[1], h[2], h[0] + rnd(-3.4, 3.4), y + rnd(0, 0.4), h[2] + rnd(-3.4, 3.4), Math.random() < 0.4 ? '#ffffff' : c, 1);
      A.burst(h[0], h[1], h[2], Math.random() < 0.5 ? '#ffffff' : c, 4, 7, 0.4, 0.16, 0); const w = (h[0] - px) * fx + (h[2] - pz) * fz;
      if (w - last > 3) { last = w; A.groundRing(h[0], y, h[2], c, K.w + 0.6, 0.5); A.burst(h[0], y + 0.2, h[2], '#6a6460', 8, 7, 0.7, 0.2, 11); A.zigzag3(h[0] + fz * 2, y + 0.15, h[2] - fx * 2, h[0] - fz * 2, y + 0.15, h[2] + fx * 2, '#ffffff', 1); }
    } });
    if (near(x, z, 70)) { A.sfx.roar(); A.noise(T, 0.28, 2400); A.tone(1200, 0.35, 'sawtooth', 0.07, -1000); } shakeNear(x + fx * 10, z + fz * 10, 30, 0.6);
  });
}
// kẻ trúng lôi long: sét giật quanh người
function raiShockFx(m, K) {
  const o = objOf(m.tg); if (!o) return; let n = 0;
  A.addFx(new THREE.Group(), m.d, () => { if (!o.alive || n++ % 2) return; const P = posOf(o), y = P.y || 0, a = Math.random() * PI2, s = o.k === 'boss' ? 2.2 : 1; A.zigzag3(P.x + Math.sin(a) * 0.7 * s, y + rnd(0, 0.5), P.z + Math.cos(a) * 0.7 * s, P.x - Math.sin(a) * 0.6 * s, y + rnd(1.2, 2.2) * s, P.z - Math.cos(a) * 0.6 * s, Math.random() < 0.4 ? '#ffffff' : K.c, 0.5); });
  const P = posOf(o); impactStar(P.x, (P.y || 0) + 1.2, P.z, 0, 1.4); if (near(P.x, P.z)) A.noise(m.d, 0.12, 3600);
}
// xoáy Kamui bán kính 1 m trong mặt phẳng XY: bảy cánh xoắn vào tâm đen
function kamuiSwirl() {
  const grp = new THREE.Group(), arms = new THREE.Group(), side = { side: THREE.DoubleSide }, ms = []; grp.add(arms);
  const mk = (c, o) => { const q = basic(c, o, side); q.userData.o = o; ms.push(q); return q; }, cols = [mk('#1a1238', 0.92), mk('#6a5ae0', 0.85), mk('#cdd4ff', 0.9)];
  const back = new THREE.Mesh(new THREE.CircleGeometry(0.98, 48), mk('#0a0618', 0.6)); back.position.z = -0.03; grp.add(back);
  for (let i = 0; i < 9; i++) { // cánh xoắn: dải thuôn từ vành ngoài cuộn vào tâm
    const s = new THREE.Shape(), N = 26, a0 = i / 9 * PI2, pt = (k, w) => { const r = 0.12 + 0.88 * (1 - k), a = a0 + k * 4.2 + w * (1 - k) * 0.42; return [Math.cos(a) * r, Math.sin(a) * r]; };
    for (let j = 0; j <= N; j++) s[j ? 'lineTo' : 'moveTo'](...pt(j / N, 0)); for (let j = N; j >= 0; j--) s.lineTo(...pt(j / N, 1)); const q = new THREE.Mesh(new THREE.ShapeGeometry(s), cols[i % 3]); q.position.z = 0.004 * (i % 3); arms.add(q);
  }
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 28), mk('#000000', 1)); hole.position.z = 0.03; grp.add(hole);
  return { grp, spin(a) { arms.rotation.z = -a; }, fade(k) { for (const q of ms) q.opacity = q.userData.o * k; } };
}
function kamuiCastFx(m, p, K) {
  p.fighter.heroEye = { c: '#ff1f2a', until: g0().t + m.d + 2 }; A.warnDisk(m.tx, m.tz, K.rad, m.d, K.c);
  const s = kamuiSwirl(); A.addFx(s.grp, m.d + 0.2, (u) => { const P = posOf(p), yw = yawOf(p); s.grp.position.set(P.x + Math.sin(yw) * 0.45 + Math.cos(yw) * 0.12, (P.y || 0) + 1.72, P.z + Math.cos(yw) * 0.45 - Math.sin(yw) * 0.12); s.grp.rotation.y = yw; s.grp.scale.setScalar(0.12 + u * 0.4); s.spin(u * 14); s.fade(1 - u * u); }); // xoáy nhỏ trước mắt Sharingan
  if (near(m.x, m.z, 60)) { A.tone(620, m.d + 0.3, 'sine', 0.09, -480); A.noise(m.d, 0.1, 500); }
}
function kamuiOpenFx(m, K) {
  const { x, y, z, r } = m, T = m.d + m.h, V1 = kamuiSwirl(), V2 = kamuiSwirl(), grp = new THREE.Group(); grp.add(V1.grp, V2.grp); V1.grp.position.set(x, y + 1.9, z); V1.grp.rotation.y = m.yaw + Math.PI; V2.grp.position.set(x, y + 0.09, z); V2.grp.rotation.x = -Math.PI / 2;
  A.addFx(grp, T + 0.12, (u) => {
    const t = u * (T + 0.12), k = Math.min(1, t / 0.22), out = t > T - 0.15 ? Math.max(0, (T + 0.12 - t) / 0.27) : 1; V1.spin(t * 9 + t * t * 4); V2.spin(t * 7); V1.grp.scale.setScalar(Math.max(0.01, r * 0.62 * k * out)); V2.grp.scale.setScalar(Math.max(0.01, r * k)); V1.fade(1); V2.fade(0.75 * out);
    for (let i = 0; i < 3; i++) { const a = Math.random() * PI2, q = rnd(0.5, 1) * r; A.burst(x + Math.sin(a) * q, y + rnd(0.2, 3.4), z + Math.cos(a) * q, ['#cdd4ff', '#7a6aff', '#1a1238'][i], 1, -6, 0.3, 0.12, 0); }
  });
  for (let i = 0; i < 5; i++) A.later(i * T / 6, () => { const q = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 44), basic('#cdd4ff', 0.6)); q.position.set(x, y + 1.9, z); q.rotation.y = m.yaw; A.addFx(q, 0.45, (u) => { q.scale.setScalar(Math.max(0.01, r * 0.95 * (1 - u))); q.material.opacity = 0.6 * u; }); }); // vành không gian co vào tâm
  if (near(x, z, 60)) { A.tone(90, T, 'sawtooth', 0.12, -40); A.tone(900, T, 'sine', 0.07, -780); A.noise(T, 0.16, 420); } shakeNear(x, z, 20, 0.35);
}
// kẻ bị nuốt: ẩn thân m.d giây; chính mình bị nuốt thì màn hình tối thành chiều không gian khác
function kamuiGoneFx(m) {
  for (const id of m.ids) {
    const o = objOf(id); if (!o) continue; o.hideUntil = performance.now() + m.d * 1000; const P = posOf(o);
    for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.42 - i * 0.05, 0.3, 0.2), basic(i % 2 ? '#2a1a52' : '#8a7aff', 0.85)); A.addFx(q, 0.38, (u) => { const a = u * 9 + i, s = (1 - u) * (0.2 + i * 0.14); q.position.set(P.x + (m.x - P.x) * u + Math.sin(a) * s, (P.y || 0) + 0.3 + i * 0.32 + (1.9 - 0.3 - i * 0.32) * u, P.z + (m.z - P.z) * u + Math.cos(a) * s); q.scale.set(1 - u * 0.9, 1 + u, 1 - u * 0.9); q.rotation.set(a, a, 0); }); } // thân bị vặn xoắn hút vào tâm
    if (isMe(o)) { skyDim(m.d, 'radial-gradient(circle at 50% 50%,rgba(20,12,50,.55),rgba(4,2,16,.94) 70%)'); banner('🌀 Bị hút vào chiều không gian khác!', '#a89aff', m.d); }
  }
  if (near(m.x, m.z)) A.sfx.blink();
}
function kamuiBackFx(m) {
  const { x, y, z, r } = m, s = kamuiSwirl(); s.grp.position.set(x, y + 1.6, z); s.grp.rotation.y = m.yaw + Math.PI; A.addFx(s.grp, 0.45, (u) => { s.grp.scale.setScalar(0.2 + r * 1.1 * (1 - (1 - u) * (1 - u))); s.spin(-u * 9); s.fade(1 - u); });
  impactStar(x, y + 1.3, z, m.yaw, 2.8); blastDome(x, y, z, r, [['#1a1238', 0.55, 1], ['#6a5ae0', 0.5, 0.75], ['#eef0ff', 0.85, 0.36]], 0.7); groundCrack(x, y, z, r * 0.6, '#8a7aff'); waveRing(x, y, z, r, '#cdd4ff', 0.45);
  for (let i = 0; i < 18; i++) { const q = new THREE.Mesh(new THREE.TetrahedronGeometry(rnd(0.12, 0.34)), basic(['#1a1238', '#7a6aff', '#dfe4ff'][i % 3], 0.95)), a = i / 18 * PI2, v = rnd(5, 10), up = rnd(3, 8); A.addFx(q, 0.7, (u) => { const t = u * 0.7; q.position.set(x + Math.sin(a) * v * t, Math.max(y + 0.1, y + 1.4 + up * t - 12 * t * t), z + Math.cos(a) * v * t); q.rotation.set(t * 9 + i, t * 7, 0); q.material.opacity = 0.95 * (1 - u); }); } // mảnh không gian vỡ
  if (near(x, z, 60)) { A.sfx.boom(0.9); A.sfx.smash(); A.noise(0.4, 0.34, 700); } shakeNear(x, z, 26, 0.75);
}

// ---- Itachi C: Kim Ô khép cánh bọc kín người, Nhật Kính (gương mặt trời) xoay trước ngực
function sunMirror() {
  const grp = new THREE.Group(), face = basic('#fff1c4', 0.42, { side: THREE.DoubleSide }), rimM = basic('#ffb52e', 0.95), sheen = basic('#ffffff', 0.5, { side: THREE.DoubleSide });
  grp.add(new THREE.Mesh(new THREE.CircleGeometry(1, 40), face));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 48), rimM); grp.add(rim);
  const rays = new THREE.Group(); for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), rimM); const a = i / 12 * PI2; r.position.set(Math.sin(a) * 1.2, Math.cos(a) * 1.2, 0); r.rotation.z = -a; rays.add(r); } grp.add(rays);
  const sl = sunSeal(10); sl.grp.rotation.x = Math.PI / 2; sl.grp.scale.setScalar(0.5); sl.grp.position.z = 0.02; grp.add(sl.grp);
  const st = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2), sheen); st.position.z = 0.03; grp.add(st);
  return { grp, fade(k) { face.opacity = 0.42 * k; rimM.opacity = 0.95 * k; sheen.opacity = 0.5 * k; sl.fade(k); }, spin(t) { rays.rotation.z = t * 0.8; sl.spin(t * 1.4); st.position.x = Math.sin(t * 2.2) * 0.75; st.scale.y = Math.sqrt(Math.max(0.05, 1 - st.position.x * st.position.x)); } };
}
function sunMirrorFx(m, p, K) {
  const B = raven(0.95), Mi = sunMirror(), grp = new THREE.Group(), T = m.d, tok = p.sunM = { hit: 0 }, flock = Array.from({ length: 9 }, () => smallCrow()); grp.add(B.grp, Mi.grp, ...flock.map((q) => q.grp)); Mi.grp.position.set(0, 1.35, 1.25);
  B.grp.position.set(0, 2.1, -0.35); B.grp.scale.setScalar(1.25);
  p.fighter.playAnim('qguard', 0.6); p.fighter.heroEye = { c: '#ff2028', until: g0().t + T };
  A.addFx(grp, T, (u) => {
    const t = u * T, P = posOf(p), k = Math.min(1, t / 0.22) * Math.min(1, (T - t) / 0.28); grp.visible = p.alive !== false && p.sunM === tok && p.fighter.group.visible;
    grp.position.set(P.x, P.y || 0, P.z); grp.rotation.y = yawOf(p); tok.hit = Math.max(0, tok.hit - 0.05);
    const br = Math.sin(t * 2.4) * 0.05; for (const w of B.wings) { w.root.rotation.set(0, 0.5 + br, -1.05); w.hand.rotation.set(0, 0.7 + tok.hit * 0.3, -0.35); } B.fade(k * (isMe(p) ? 0.45 : 0.9)); // cánh khép ôm lấy người, người dùng nhìn xuyên qua
    flock.forEach((q, i) => { const w = t * 2.6 + i / 9 * PI2, R = 2 + (i % 3) * 0.35; q.grp.position.set(Math.sin(w) * R, 0.7 + (i % 3) * 0.85 + Math.sin(t * 3 + i) * 0.2, Math.cos(w) * R); q.grp.rotation.set(0, w + Math.PI / 2, 0); q.grp.scale.setScalar(Math.max(0.01, k * 0.95)); q.flap(t + i, 15); }); // bầy quạ lượn vòng quanh người
    Mi.spin(t); Mi.fade(k * (0.75 + tok.hit * 0.25)); Mi.grp.scale.setScalar(0.85 + 0.1 * k + tok.hit * 0.15);
    if (Math.random() < 0.3) A.burst(P.x + rnd(-1.2, 1.2), (P.y || 0) + rnd(0.3, 3), P.z + rnd(-1.2, 1.2), Math.random() < 0.5 ? '#15161f' : K.c, 1, 1, 0.6, 0.1, -2);
  });
  A.crowFx(m.x, m.y, m.z, 8); A.groundRing(m.x, m.y, m.z, K.c, 3, 0.5); waveRing(m.x, m.y, m.z, 2.6, K.c2, 0.4, 0.08);
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 4.3, m.z, K); A.sfx.fire(); A.tone(760, 0.5, 'sine', 0.08, 320); }
  if (isMe(p)) banner('🪞 Nhật Kính Hộ Thân ' + T + ' giây: giảm 65% sát thương, phản đòn', K.ui, 1.6);
}
// tia phản xạ từ gương về kẻ tấn công
function sunReflFx(m, p, K) {
  if (p.sunM) p.sunM.hit = 1;
  const yw = yawOf(p), x = m.x + Math.sin(yw) * 1.25, y = m.y + 1.35, z = m.z + Math.cos(yw) * 1.25, a = new THREE.Vector3(x, y, z), b = new THREE.Vector3(m.x2, m.y2, m.z2), L = a.distanceTo(b) || 1;
  const mat = basic('#ffe7a0', 0.95), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, L, 8, 1, true), mat); beam.position.copy(a).lerp(b, 0.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  A.addFx(beam, 0.22, (u) => { mat.opacity = 0.95 * (1 - u); beam.scale.set(1 + u, 1, 1 + u); });
  A.burst(x, y, z, '#fff4c0', 10, 5, 0.3, 0.1, 1); A.burst(m.x2, m.y2, m.z2, K.c, 10, 6, 0.4, 0.14, 2);
  if (near(m.x, m.z, 40)) A.sfx.block();
}
// ---- Itachi Z: Kim Ô hoàn chỉnh + đại vũ kiếm
function crowGatherFx(m, p, K) {
  const d = m.d, T = d + (K.time + K.stab) / 1000 + 1.2, B = raven(0.96), F = featherBlade(8), grp = new THREE.Group(), st = p.crowZ = { dash: 0, boom: 0 }, v = new THREE.Vector3(); grp.add(B.grp, F.grp); B.grp.rotation.order = F.grp.rotation.order = 'YXZ';
  let td = 0, tb = 0, fold = 0, pitch = -1.0;
  p.fighter.playAnim('qcharge', d + 0.05); p.fighter.heroEye = { c: '#ff2028', until: g0().t + T };
  A.spName(m.x, m.y + 2.9, m.z, K); if (near(m.x, m.z, 70)) { A.sayLine(m.x, m.y + 3.6, m.z, K.say, K.ui); skyDim(d + 0.5, 'radial-gradient(circle at 50% 45%,rgba(60,6,10,.12),rgba(30,2,8,.55))'); A.tone(70, d, 'sawtooth', 0.12, 60); A.later(0.1, () => A.tone(1500, 0.5, 'sawtooth', 0.05, -800)); A.sfx.fire(); }
  A.groundRing(m.x, m.y, m.z, K.c, 5, 0.6); waveRing(m.x, m.y, m.z, 5, K.c2, 0.5, 0.08);
  A.addFx(grp, T, (u) => {
    const t = u * T, P = posOf(p), yw = yawOf(p), sx = Math.sin(yw), sz = Math.cos(yw), py = P.y || 0; if (st.dash && !td) td = t; if (st.boom && !tb) tb = t;
    const inK = Math.min(1, t / 0.42), out = tb ? Math.min(1, Math.max(0, 1 - (t - tb - 0.45) / 0.55)) : 1, k = Math.min(inK, out); grp.visible = p.alive !== false;
    fold += ((td && !tb ? 1 : 0) - fold) * 0.35; pitch += ((td ? 0.05 : -0.62) - pitch) * 0.25;
    const back = 1.2 - fold * 2.2, up = 3.9 - fold * 2.1 - (1 - inK) * 3 + (tb ? (t - tb) * 2.6 : 0);
    B.grp.position.set(P.x - sx * back, py + up, P.z - sz * back); B.grp.rotation.set(fold * 0.1, yw, 0); B.grp.scale.setScalar(1.75 * (0.55 + 0.45 * inK)); B.fade(k * (isMe(p) ? 0.86 : 1)); B.flap(t, td && !tb ? 14 : 4.6, tb ? 0.55 : 0.4, fold);
    handPos(p, v); F.grp.position.copy(v); F.grp.rotation.set(pitch, yw, 0); F.grp.scale.setScalar(Math.max(0.01, Math.min(1, Math.max(0, (t - 0.15) / (d - 0.2))))); F.guard.rotation.z = t * 5; F.fade(out);
    if (!tb && Math.random() < 0.8) { const a = Math.random() * PI2, q = rnd(0.8, 3); A.burst(P.x + Math.sin(a) * q, py + 0.2, P.z + Math.cos(a) * q, Math.random() < 0.5 ? K.c : K.c2, 2, 2, 0.6, 0.16, -5); }
  });
}
function crowDashFx(m, p, K) {
  const st = p.crowZ, g = g0(), sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), len = Math.hypot(m.x2 - m.x, m.z2 - m.z); if (st) st.dash = 1;
  if (isMe(p)) { const L = g.L; L.chargeT = m.d + K.stab / 1000 + 0.12; L.yaw = g.me.yaw = m.yaw; L.rush = { tg: 0, t: 0, dur: m.d, sx: L.x, sy: L.y, sz: L.z, tx: m.x2 + sx * 0.7, ty: S.groundAt(g.map, m.x2, m.z2, L.y + 0.6), tz: m.z2 + sz * 0.7, yaw: m.yaw, leap: 0.01 }; A.sendState(true); }
  p.fighter.playAnim('thrust', (m.d + K.stab / 1000) / 0.47); // tay vươn thẳng đúng lúc kiếm đâm trúng
  A.lineWarn(m.x, m.z, m.yaw, len + 8, 2.2, K.c2, m.d + 0.1); A.boom(m.x, m.y + 0.6, m.z, 2, K.c2, 1);
  for (let i = 0; i < 7; i++) A.later(i * m.d / 7, () => { const P = posOf(p); ghostFig(P.x, P.y || 0, P.z, m.yaw, i % 2 ? '#ff7a1c' : '#d8202a', 0.45, 0.6, 1, true); A.burst(P.x, (P.y || 0) + 0.9, P.z, K.c2, 6, 4, 0.5, 0.2, -2); A.burst(P.x, (P.y || 0) + 1.2, P.z, '#341a2c', 4, 4, 0.8, 0.15, 3); });
  if (near(m.x, m.z, 70)) { A.sfx.dash(); A.noise(0.35, 0.35, 1500); A.tone(1700, 0.4, 'sawtooth', 0.06, -1100); }
}
// ấn phong: mặt trời dưới chân, sáu lông quạ cắm quanh, hai vòng xích lửa siết lại
function featherSeal(o, sec) {
  const big = o.k === 'boss' ? 2 : 1, grp = new THREE.Group(), sl = sunSeal(10), fs = []; sl.grp.position.y = 0.09; grp.add(sl.grp);
  for (let i = 0; i < 6; i++) { const h = new THREE.Group(), f = crowFeather(0.3); h.rotation.y = i / 6 * PI2; f.grp.position.z = 1.1 * big; f.grp.rotation.x = Math.PI + 0.24; f.grp.scale.setScalar(2.3 * big); h.add(f.grp); grp.add(h); fs.push(f); }
  const bm = basic('#ff4a2a', 0.9), bands = [0.75, 1.35].map((y, i) => { const b = new THREE.Mesh(new THREE.TorusGeometry(0.95 * big, 0.045 * big, 6, 30), bm); b.position.y = y * big; b.rotation.set(Math.PI / 2 + (i ? 0.25 : -0.25), 0, 0); grp.add(b); return b; });
  A.addFx(grp, sec, (u) => {
    const t = u * sec, P = posOf(o), k = Math.min(1, (sec - t) / 0.22); grp.visible = o.alive !== false; grp.position.set(P.x, P.y || 0, P.z);
    sl.grp.scale.setScalar(1.75 * big * Math.min(1, t / 0.18)); sl.spin(t * 1.5); sl.fade(k); bm.opacity = 0.9 * k * Math.min(1, t / 0.3);
    fs.forEach((f, i) => { const q = Math.min(1, Math.max(0, (t - i * 0.03) / 0.15)); f.grp.position.y = 2.2 * big + (1 - q * q) * 6; f.fade(k * Math.min(1, q * 3)); });
    bands.forEach((b, i) => { b.rotation.z = t * (i ? -4 : 4); b.scale.setScalar(1.6 - 0.6 * Math.min(1, t / 0.25)); });
  });
  A.later(sec, () => { const P = posOf(o); A.burst(P.x, (P.y || 0) + 1, P.z, '#ff7a1c', 14, 5, 0.5, 0.13, 2); A.burst(P.x, (P.y || 0) + 1, P.z, '#341a2c', 10, 4, 0.7, 0.14, 3); });
}
function crowBoomFx(m, p, K) {
  const st = p.crowZ, g = g0(), { x, y, z, r } = m; if (st) st.boom = 1;
  impactStar(x, y + 1.3, z, m.yaw, 3); blastDome(x, y, z, r, [['#b8101c', 0.45, 1], ['#ff4a1e', 0.42, 0.74], ['#ffd27a', 0.85, 0.38]], 0.85);
  const sl = sunSeal(16), T = Math.max(1, m.sd), fl = new THREE.Group(), list = []; sl.grp.position.set(x, y + 0.1, z); // ấn mặt trời phủ kín vùng nổ
  A.addFx(sl.grp, T, (u) => { const t = u * T; sl.grp.scale.setScalar(Math.max(0.01, r * (1 - Math.pow(1 - Math.min(1, t / 0.35), 3)))); sl.spin(t * 0.5); sl.fade(Math.min(1, (T - t) / 0.5) * 0.85); });
  for (let i = 0; i < 22; i++) { const f = crowFeather(0.26), a = Math.random() * PI2, q = Math.sqrt(Math.random()) * r; f.grp.scale.setScalar(rnd(0.7, 1.2)); fl.add(f.grp); list.push({ f, x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, h: rnd(3.5, 8), w: rnd(0, 6), v: rnd(1.8, 3) }); } // lông quạ cháy rơi lả tả
  A.addFx(fl, 2.2, (u) => { const t = u * 2.2; for (const e of list) { const s = Math.sin(t * 3 + e.w); e.f.grp.position.set(e.x + s * 0.6, Math.max(y + 0.1, y + e.h * Math.min(1, t / 0.2) - e.v * Math.max(0, t - 0.2)), e.z + Math.cos(t * 2 + e.w) * 0.4); e.f.grp.rotation.set(1.3 + s * 0.5, e.w + t, s * 0.6); e.f.fade(u > 0.75 ? (1 - u) * 4 : 1); } });
  groundCrack(x, y, z, r * 0.85, '#ff5a1e'); waveRing(x, y, z, r, '#ffb07a', 0.5); waveRing(x, y, z, r * 0.7, '#ff3a2a', 0.65, 0.1); A.groundRing(x, y, z, K.c, r, 0.7); A.boom(x, y + 1, z, r * 0.4, K.c2, 1);
  for (let i = 0; i < 4; i++) A.later(i * 0.06, () => { A.burst(x, y + 0.8, z, i % 2 ? K.c2 : K.c, 26, 13, 0.8, 0.22, 5); A.burst(x, y + 0.4, z, '#4a3a3a', 8, 8, 0.9, 0.26, 13); });
  for (const id of m.ids || []) { const o = g.players.get(id) || g.mobs.get(id); if (o) featherSeal(o, m.sd * (o.k === 'boss' ? 0.5 : 1)); }
  if (near(x, z, 80)) { A.sfx.boom(1); A.sfx.smash(); A.noise(0.9, 0.38, 480); A.later(0.12, () => A.tone(620, 0.5, 'triangle', 0.09, -380)); }
  shakeNear(x, z, r + 25, 1.1);
}

// ---- Kakashi C: Nguyệt Lang bọc kín người, khiên trăng khuyết phía trước
function wolfGuardFx(m, p, K) {
  const W = moonWolf(0.55, true), sh = moonShield(K.arc), grp = new THREE.Group(), T = m.d, tok = p.wolfG = { hit: 0 }; grp.add(W.grp, sh.grp); sh.grp.position.y = 1.36;
  p.fighter.playAnim('qguard', 0.6);
  A.addFx(grp, T, (u) => {
    const t = u * T, P = posOf(p), k = Math.min(1, t / 0.22) * Math.min(1, (T - t) / 0.28), s = 0.75 + 0.25 * k; grp.visible = p.alive !== false && p.wolfG === tok && p.fighter.group.visible;
    grp.position.set(P.x, P.y || 0, P.z); grp.rotation.y = yawOf(p); tok.hit = Math.max(0, tok.hit - 0.05);
    W.grp.scale.set(s, s * (1 + Math.sin(t * 3) * 0.012), s); W.fade(k * (isMe(p) ? 0.5 : 0.95)); W.jaw.rotation.x = 0.22 + tok.hit * 0.45; // người dùng nhìn xuyên qua sói để ngắm
    sh.fade(k * (0.62 + Math.sin(t * 5) * 0.1 + tok.hit * 0.6)); sh.grp.scale.setScalar(1 + tok.hit * 0.12);
    if (Math.random() < 0.25) A.burst(P.x + rnd(-1.2, 1.2), (P.y || 0) + rnd(0.3, 3), P.z + rnd(-1.2, 1.2), Math.random() < 0.5 ? '#ffffff' : K.c, 1, 1, 0.6, 0.08, -2);
  });
  A.groundRing(m.x, m.y, m.z, K.c, 3, 0.5); waveRing(m.x, m.y, m.z, 2.6, '#e2ecff', 0.4, 0.08);
  if (near(m.x, m.z)) { A.spName(m.x, m.y + 4.3, m.z, K); A.sfx.roar(); A.tone(520, 0.5, 'sine', 0.08, 260); }
  if (isMe(p)) banner('🐺 Nguyệt Lang Giáp ' + T + ' giây: chặn mọi đòn phía trước', K.ui, 1.6);
}
function wolfBlockFx(m, p) {
  const x = m.x + Math.sin(m.yaw) * 1.8, z = m.z + Math.cos(m.yaw) * 1.8; if (p.wolfG) p.wolfG.hit = 1;
  shockRing(x, m.y + 1.35, z, m.yaw, 1.3, '#ffffff', 0.28); shockRing(x, m.y + 1.35, z, m.yaw, 1.9, '#8ab4ff', 0.36); A.burst(x, m.y + 1.35, z, '#dcebff', 12, 6, 0.35, 0.11, 2);
  if (near(m.x, m.z, 40)) A.sfx.block();
}
// ---- Kakashi Z: cưỡi Nguyệt Lang vút lên trời, ngậm nanh sét lao xuống → nguyệt thực hút và nghiền
function wolfLeap(K) { // người dùng tự bay lên và lơ lửng trên đỉnh tới lúc lao
  const g = g0(), L = g.L; L.vy = Math.sqrt(2 * 24 * K.jump); L.grounded = false; L.hover = false; L.hangT = 0; L.climbT = 0; L.dashT = 0; L.odmCap = 0; L.rush = null; L.bpUntil = performance.now() + K.landAt + 300;
  A.addFx(new THREE.Group(), K.diveAt / 1000 + 0.2, () => { if (!L.grounded && L.vy < 0 && !L.rush) L.vy = 0; });
}
function wolfRiseFx(m, p, K) {
  const d = m.d, dv = (K.landAt - K.diveAt) / 1000, T = d + dv + 0.45, SC = 1.2, W = moonWolf(0.82, false), F = stormFang(6.4, 0.55), grp = W.grp, st = p.wolfZ = { dive: null }; F.grp.position.set(0, -0.2, 0.8); W.head.add(F.grp); grp.rotation.order = 'YXZ';
  let pitch = -0.7;
  p.fighter.playAnim('raise', d + dv); p.fighter.heroEye = { c: '#d8e6ff', until: g0().t + T };
  A.spName(m.x, m.y + 2.9, m.z, K); if (near(m.x, m.z, 70)) { A.sayLine(m.x, m.y + 3.6, m.z, K.say, K.ui); skyDim(d + dv + K.crushAt / 1000, 'rgba(8,10,40,.5)'); A.sfx.roar(); A.sfx.jump(); A.noise(0.6, 0.25, 900); A.later(d * 0.45, () => A.tone(300, d * 0.55, 'sawtooth', 0.07, 900)); }
  A.boom(m.x, m.y + 0.4, m.z, 2.4, K.c, 1); waveRing(m.x, m.y, m.z, 5, '#cfe0ff', 0.45, 0.1); groundCrack(m.x, m.y, m.z, 3, K.c);
  A.addFx(grp, T, (u) => {
    const t = u * T, P = posOf(p), D = st.dive, yw = D ? D.yaw : yawOf(p), land = D ? Math.max(0, t - D.t0 - dv) : 0; if (D && D.t0 < 0) D.t0 = t;
    pitch += ((D ? D.pitch : t < d * 0.6 ? -1.05 : 0.3) - pitch) * (D ? 0.45 : 0.14);
    const k = Math.min(1, t / 0.18) * Math.max(0, 1 - land / 0.2), cp = Math.cos(pitch), q = 0.8 * SC, g = Math.min(1, Math.max(0, (t - d * 0.35) / (d * 0.5))); // ngực sói trùng với người cưỡi
    grp.position.set(P.x + Math.sin(yw) * cp * q, (P.y || 0) + 1 - Math.sin(pitch) * q, P.z + Math.cos(yw) * cp * q); grp.rotation.set(pitch, yw, 0); grp.scale.setScalar(SC * (0.6 + 0.4 * Math.min(1, t / 0.2))); grp.visible = p.alive !== false;
    W.pounce(t, D ? 1 : 0.6); W.fade(k); F.grp.scale.setScalar(Math.max(0.01, g)); F.fade(k * (0.85 + Math.random() * 0.15));
    if (Math.random() < 0.7) { const f = 1.5 + Math.random() * 5 * g, a = grp.position, e = [a.x + Math.sin(yw) * cp * f, a.y - Math.sin(pitch) * f, a.z + Math.cos(yw) * cp * f]; A.zigzag3(...e, e[0] + rnd(-1.6, 1.6), e[1] + rnd(-1.6, 1.6), e[2] + rnd(-1.6, 1.6), Math.random() < 0.5 ? '#ffffff' : '#8ad0ff', 0.45); }
    if (Math.random() < 0.6) A.burst(P.x + rnd(-1, 1), (P.y || 0) + rnd(0, 2), P.z + rnd(-1, 1), '#cfe0ff', 2, 2, 0.5, 0.12, 2);
  });
}
function wolfDiveFx(m, p, K) {
  const g = g0(), P = posOf(p), dx = m.x - P.x, dz = m.z - P.z, h = Math.hypot(dx, dz), yaw = h > 0.3 ? Math.atan2(dx, dz) : yawOf(p);
  if (p.wolfZ) p.wolfZ.dive = { yaw, pitch: Math.min(1.45, Math.atan2(Math.max(1, (P.y || 0) - m.y), Math.max(0.2, h))), t0: -1 };
  if (isMe(p)) { const L = g.L; L.chargeT = m.d + K.crushAt / 1000; L.yaw = g.me.yaw = yaw; L.rush = { tg: 0, t: 0, dur: m.d, sx: L.x, sy: L.y, sz: L.z, tx: m.x, ty: m.y, tz: m.z, yaw, leap: 0.01 }; }
  A.warnDisk(m.x, m.z, m.r, m.d + K.crushAt / 1000, K.c); p.fighter.playAnim('smash', m.d + 0.35);
  if (near(m.x, m.z, 70)) { A.sfx.roar(); A.noise(m.d + 0.1, 0.35, 1400); A.tone(1300, m.d, 'sawtooth', 0.07, -1000); }
}
function eclipseFx(m, K) {
  const { x, y, z, r, d } = m, T = d + 0.1, cy = y + 3.8, grp = new THREE.Group(), co = corona(), ball = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), new THREE.MeshBasicMaterial({ color: '#04050d' })); grp.add(ball, co.grp); ball.position.set(x, cy, z); co.grp.position.set(x, cy, z);
  const inner = new THREE.Group(); while (co.grp.children.length) inner.add(co.grp.children[0]); co.grp.add(inner); ball.onBeforeRender = (rd, sc, cam) => { co.grp.quaternion.copy(cam.quaternion); }; // quầng sáng luôn quay về phía người xem
  const N = 72, sh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), basic('#dcebff', 0.95), N), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3(), L = []; sh.frustumCulled = false; grp.add(sh);
  for (let i = 0; i < N; i++) L.push({ a: Math.random() * PI2, r: r * rnd(0.3, 1), h: rnd(0.1, 3.5), p: Math.random(), s: rnd(0.08, 0.24) });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 48), basic('#0a0f34', 0.62)); pool.rotation.x = -Math.PI / 2; pool.position.set(x, y + 0.07, z); grp.add(pool);
  A.addFx(grp, T, (u) => {
    const t = u * T, up = Math.min(1, t / 0.16), end = Math.min(1, Math.max(0, (T - t) / 0.12)), k = up * (0.12 + 0.88 * end);
    ball.scale.setScalar(1.9 * k * (1 + Math.sin(t * 30) * 0.02)); co.grp.scale.setScalar(1.9 * k); co.spin(t * 2); pool.scale.setScalar(Math.max(0.01, r * up)); pool.material.opacity = 0.62 * end;
    L.forEach((s, i) => { const f = (t / d * 1.5 + s.p) % 1, rr = s.r * Math.pow(1 - f, 1.3), a = s.a + f * 4.2; v.set(x + Math.sin(a) * rr, y + s.h * (1 - f) + (cy - y) * f, z + Math.cos(a) * rr); q.setFromEuler(e.set(f * 6, a, 0)); sv.set(s.s * 0.5, s.s * 0.5, s.s * 2.2); M4.compose(v, q, sv); sh.setMatrixAt(i, M4); }); sh.instanceMatrix.needsUpdate = true;
  });
  for (let i = 0; i < 4; i++) A.later(i * d / 4.5, () => { const mt = basic(i % 2 ? '#ffffff' : K.c, 0.8, { side: THREE.DoubleSide }), ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 56), mt); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + 0.12, z); A.addFx(ring, 0.34, (u) => { ring.scale.setScalar(Math.max(0.01, r * (1 - u))); mt.opacity = 0.3 + 0.6 * u; }); }); // vành sáng co về tâm
  A.boom(x, y + 0.6, z, 3, '#8ad0ff', 1); groundCrack(x, y, z, 5, '#9cc8ff'); for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; A.zigzag3(x, y + 0.4, z, x + Math.sin(a) * 6, y + 0.3, z + Math.cos(a) * 6, i % 2 ? '#ffffff' : '#8ad0ff', 1.1); }
  if (near(x, z, 80)) { A.sfx.smash(); A.tone(58, d, 'sine', 0.2, -26); A.noise(d, 0.28, 420); } shakeNear(x, z, r + 20, 0.6);
}
function eclipseCrushFx(m, K) {
  const { x, y, z, r } = m;
  blastDome(x, y, z, r, [['#2348e8', 0.42, 1], ['#7ab0ff', 0.42, 0.72], ['#ffffff', 0.9, 0.4]], 0.85); A.boom(x, y + 1.2, z, r * 0.4, '#cfe0ff', 1);
  for (let i = 0; i < 9; i++) A.later(i * 0.025, () => A.crescent(x, y, z, i * 0.7 + rnd(-0.2, 0.2), i % 2 ? '#ffffff' : K.c, r * rnd(0.6, 0.95), 80, rnd(-0.7, 0.7), 0.42, rnd(0.8, 2.4))); // trăng khuyết xé ra tứ phía
  for (let i = 0; i < 6; i++) A.later(0.04 + i * 0.06, () => { const a = i / 6 * PI2 + 0.4, q = r * rnd(0.4, 0.85); A.bolt(x + Math.sin(a) * q, z + Math.cos(a) * q, i % 2 ? '#ffffff' : '#8ad0ff'); });
  groundCrack(x, y, z, r * 0.8, '#9cc8ff'); waveRing(x, y, z, r, '#e2ecff', 0.5); waveRing(x, y, z, r * 0.75, K.c, 0.65, 0.1); A.groundRing(x, y, z, '#ffffff', r, 0.6);
  for (let i = 0; i < 4; i++) A.later(i * 0.05, () => { A.burst(x, y + 1, z, i % 2 ? '#ffffff' : K.c, 28, 14, 0.75, 0.2, 5); A.burst(x, y + 0.4, z, '#4a4a5c', 10, 10, 0.9, 0.28, 14); });
  if (near(x, z, 80)) { A.sfx.boom(1); A.sfx.smash(); A.noise(1, 0.4, 380); A.tone(1500, 0.4, 'sawtooth', 0.05, -1250); } shakeNear(x, z, r + 25, 1.2);
}

