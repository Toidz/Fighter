// Client cho chế độ Zombie Apocalypse: HUD, mục tiêu nhiệm vụ, cổng khoá, ngày / đêm, hiệu ứng, bản đồ nhỏ.
import * as THREE from 'three';
import { Fighter } from './character.js';
import { M, G, put } from './gfx.js';
import { zombiePosture } from './zombielooks.js';

const S = window.SHARED, ZM = S.ZM, $ = (id) => document.getElementById(id);
const IDLE = [-1.45, 0.1, -0.1, 0, 0.2, 0, -1.45, 0.1, -0.1]; // giơ hai tay ra trước
const HANG = [0.05, 0.28, -0.3, 0, 0, 0, 0.05, -0.28, -0.3]; // tay buông, hơi dang
const EYE = '#ff3a2a';
let A = null; // hàm của main.js: { game(), send, burst, groundRing, warnDisk, lineWarn, boom, addFx, sfx, tone, noise }

export function initZombie(api) { A = api; }
export const isZombieMob = (m) => m.k === 'zm' || (m.k === 'boss' && !!ZM.bosses[m.bt]);

const profile = (name, look, skin, extra = {}) => ({ name, gender: 'm', hair: 'short', hairColor: '#1a1812', skin, eye: EYE, accent: '#4a2a2a', weapons: ['fist', 'fist'], bossLook: look, ...extra });

// dựng mô hình cho 1 con quái của map zombie
export function zombieModel(m) {
  if (m.k === 'boss') {
    const B = ZM.bosses[m.bt], look = m.bt.slice(1), info = S.BOSSES[m.bt];
    const f = new Fighter(profile(info.name, 'zm_' + look, B.skin));
    zombiePosture(f, look);
    f.group.scale.setScalar(0.88 * B.scale);
    f.idleVec = look === 'queen' ? IDLE : HANG;
    f.ring.material = new THREE.MeshBasicMaterial({ color: info.color, transparent: true, opacity: 0.8 });
    return { f, tag: '', tagH: B.h, name: info.name };
  }
  if (m.sw === 'node') return { f: nodeModel(), tag: '<span style="color:#ff6a7a">🦠 Ổ lây nhiễm</span>', tagH: 3.4, name: 'Ổ lây nhiễm' };
  const K = ZM.types[m.sw] || ZM.types.walker, type = ZM.types[m.sw] ? m.sw : 'walker';
  const f = new Fighter(profile(K.name, 'zm_' + type, K.skin));
  zombiePosture(f, type);
  f.group.scale.setScalar(0.88 * K.scale);
  f.idleVec = type === 'walker' || type === 'runner' || type === 'crawler' || type === 'screamer' ? IDLE : HANG;
  f.ring.visible = false;
  const big = type === 'tank' || type === 'abom';
  return { f, tag: `<span style="color:${big ? '#ffb060' : '#b8e88a'}">${K.icon} ${K.name}</span>`, tagH: type === 'crawler' ? 1.3 : K.h + 0.45, name: K.name };
}
// ổ lây nhiễm (điểm yếu): đứng yên, đập phập phồng
function nodeModel() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  for (let i = 0; i < 5; i++) { const a = i * 1.26; put(body, M(G.sph(i ? 0.55 : 0.95, 10, 8), i % 2 ? '#8a2236' : '#5a1428', { outline: true }), i ? Math.sin(a) * 0.8 : 0, i ? 0.55 : 1.0, i ? Math.cos(a) * 0.8 : 0); }
  put(body, M(G.sph(0.5, 12, 9), '#ff4a5a', { emissive: '#d80828', outline: false }), 0, 1.9, 0);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; put(body, M(G.cone(0.14, 1.3, 6), '#3a0a18', { outline: false }), Math.sin(a) * 1.05, 0.9, Math.cos(a) * 1.05, Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); }
  let t = 0;
  return { group: g, baseScale: 1, update: (dt) => { t += dt; body.scale.setScalar(1 + Math.sin(t * 4) * 0.06); }, hurt: () => {}, stun: () => {}, die: () => { g.visible = false; }, revive: () => {}, setSlot: () => {}, playAttack: () => 0, playAnim: () => {}, setForm: () => {}, attacking: false };
}

/* ------------------------------------------------------------ Vào trận / rời trận */
export function zombieStart(game) {
  zombieExit();
  if (!game.map.zm) return;
  const z = game.zm = { st: null, open: 0, night: 0, markers: [], traps: [], pools: [], last: null };
  z.lights = []; z.sky = null; game.mapObj.group.traverse((o) => { if (o.isHemisphereLight || o.isDirectionalLight) z.lights.push([o, o.intensity]); else if (o.isMesh && o.renderOrder === -10) z.sky = o; });
  z.fog = [game.scene.fog.near, game.scene.fog.far, game.scene.fog.color.clone(), game.scene.background.clone()];
  const hud = document.createElement('div'); hud.id = 'zmhud';
  hud.innerHTML = '<div id="zm-obj"></div><div id="zm-banner"></div><div id="zm-side"><div id="zm-info"></div><div id="zm-inf"><i></i><span></span></div><div id="zm-craft">'
    + Object.entries(ZM.craft).map(([k, c]) => `<button data-k="${k}"><b>${c.key}</b> ${c.icon} ${c.name} <small>⚙️${c.cost}</small></button>`).join('') + '</div></div>';
  $('hud').appendChild(hud);
  for (const b of hud.querySelectorAll('button')) {
    const go = (e) => { e.preventDefault(); e.stopPropagation(); A.send({ t: 'zcraft', k: b.dataset.k }); };
    b.addEventListener('touchstart', go, { passive: false }); b.addEventListener('mousedown', go);
  }
}
export function zombieExit() { const el = $('zmhud'); if (el) el.remove(); }
export function zombieKey(game, code) {
  if (!game.zm) return false;
  const k = Object.keys(ZM.craft).find((i) => code === 'Digit' + ZM.craft[i].key);
  if (k) A.send({ t: 'zcraft', k });
  return !!k;
}
// không cho lọt sang khu chưa mở khoá (dịch chuyển, lướt xuyên cổng)
export function zombieClamp(game, L) {
  const z = game.zm; if (!z) return;
  const zi = S.zmZoneAt(L.x, L.z);
  if (zi >= 0 && zi <= z.open) z.last = [L.x, L.z];
  else if (z.last) { L.x = z.last[0]; L.z = z.last[1]; L.vx = L.vz = 0; L.dashT = 0; L.rush = null; }
}

/* ------------------------------------------------------------ Tin từ server */
function banner(text, color) {
  const el = $('zm-banner'); if (!el) return;
  const d = document.createElement('div'); d.textContent = text; d.style.color = color || '#fff'; el.appendChild(d);
  while (el.children.length > 3) el.firstChild.remove();
  setTimeout(() => d.remove(), 4200);
}
function marker(game, x, z, kind, icon) {
  const g = new THREE.Group(); g.position.set(x, 0, z); game.scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const beam = put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 9, 16, 1, true), mat), 0, 4.5, 0);
  const ring = put(g, new THREE.Mesh(G.tor(2.8, 0.07, 48), new THREE.MeshBasicMaterial({ color: '#ffd23a' })), 0, 0.1, 0, Math.PI / 2);
  let npc = null, prop = new THREE.Group(); g.add(prop);
  if (kind === 'npc') {
    npc = new Fighter(profile('Người sống sót', '', '#ffdcc2', { bossLook: undefined, outfit: 'office', eye: '#3a2618', accent: '#3a6ad0', gender: Math.random() < 0.5 ? 'f' : 'm' }));
    npc.ring.visible = false; prop.add(npc.group);
  } else if (kind === 'switch') { put(prop, M(G.box(0.7, 1.4, 0.5), '#4a4f5a', { outline: true }), 0, 0.7, 0); put(prop, M(G.box(0.14, 0.6, 0.14), '#e02a2a', { outline: true }), 0, 1.55, 0.2, -0.6); }
  else if (kind === 'data') { put(prop, M(G.box(1.2, 0.8, 0.6), '#3a4236', { outline: true }), 0, 0.4, 0); put(prop, M(G.box(1.0, 0.7, 0.08), '#3aff9a', { emissive: '#12a85a', outline: true }), 0, 1.2, -0.1, -0.15); }
  else if (kind === 'sample') { put(prop, M(G.box(0.9, 0.9, 0.9), '#c8d0d8', { outline: true }), 0, 0.45, 0); for (const i of [-1, 0, 1]) put(prop, M(G.cyl(0.08, 0.08, 0.45, 8), '#7aff5a', { emissive: '#2ac810', outline: true }), i * 0.24, 1.15, 0); }
  else if (kind === 'part') { put(prop, M(G.box(0.9, 0.6, 0.6), '#8a6a3a', { outline: true }), 0, 0.3, 0); put(prop, M(G.tor(0.3, 0.09, 8), '#c8ccd4', { outline: true }), 0, 1.0, 0); }
  const tag = document.createElement('div'); tag.className = 'ptag zmk'; tag.textContent = icon; $('tags').appendChild(tag);
  return { g, mat, beam, ring, prop, npc, tag, done: false, x, z };
}
function setMarkers(game, st) {
  const z = game.zm, Z = ZM.zones[st.stage];
  if (z.stage !== st.stage) {
    for (const m of z.markers) { game.scene.remove(m.g); m.tag.remove(); }
    z.stage = st.stage;
    z.markers = Z.obj.k === 'node' ? [] : st.obj.map(([x, zz]) => marker(game, x, zz, Z.obj.k, Z.obj.icon));
  }
  z.markers.forEach((m, i) => {
    const done = !!st.obj[i][3];
    if (done && !m.done) { A.burst(m.x, 1.4, m.z, '#3aff8a', 30, 6, 0.9, 0.14, -2); A.sfx.pick(); m.beam.visible = m.ring.visible = false; if (m.npc) m.prop.visible = false; m.tag.style.display = 'none'; }
    m.done = done; m.p = st.obj[i][2];
  });
}
function hud(game, st) {
  const Z = ZM.zones[st.stage], done = st.obj.filter((o) => o[3]).length;
  let line;
  if (st.phase === 'explore') line = `${Z.obj.icon} ${Z.obj.text}: <b>${done}/${st.obj.length}</b> · 🧟 Hạ zombie: <b>${Math.min(st.kills, st.quota)}/${st.quota}</b>`;
  else if (st.phase === 'wave') line = `🌊 Sống sót qua Zombie Wave <b>${st.wave}/2</b> · còn <b>${st.left}</b>`;
  else line = `☠️ Hạ boss <b>${S.BOSSES[Z.boss].name}</b>`;
  const busy = st.phase === 'explore' && game.zm.markers.find((m) => !m.done && m.p > 0.01);
  $('zm-obj').innerHTML = `<small>Khu ${st.stage + 1}/6 · ${Z.name} · ${Z.diff}</small><div>${line}</div>` + (busy ? `<div class="zm-prog"><i style="width:${busy.p * 100}%"></i><span>${Z.obj.verb}…</span></div>` : '');
  $('zm-info').innerHTML = `<span>${st.night ? '🌙 Đêm' : '☀️ Ngày'}</span><span>❤️‍🩹 Mạng ${st.lives}</span><span>⭐ Cấp ${st.lv} <small>${st.exp}/${st.need}</small></span><span>⚙️ ${st.parts}</span>`;
  const inf = (game.me && st.inf[game.me.id]) || 0, bar = $('zm-inf');
  bar.firstChild.style.width = inf + '%'; bar.lastChild.textContent = '☣️ Nhiễm ' + inf + '%'; bar.classList.toggle('bad', inf >= 50);
  for (const b of $('zm-craft').children) b.classList.toggle('off', st.parts < ZM.craft[b.dataset.k].cost);
}
export function zombieMsg(game, m) {
  if (!game || !game.zm) return;
  const z = game.zm;
  if (m.t === 'zm') {
    z.st = m; setMarkers(game, m); hud(game, m);
    while (z.traps.length > m.traps.length) game.scene.remove(z.traps.pop());
    m.traps.forEach(([x, zz], i) => { let t = z.traps[i]; if (!t) { t = new THREE.Group(); put(t, M(G.cyl(0.45, 0.55, 0.16, 12), '#3a3e30', { outline: true }), 0, 0.08, 0); put(t, M(G.sph(0.12, 8, 6), '#ff3a2a', { emissive: '#c81000', outline: false }), 0, 0.22, 0); game.scene.add(t); z.traps[i] = t; } t.position.set(x, 0, zz); });
  } else if (m.t === 'zmsg') { banner(m.text, m.c); }
  else if (m.t === 'zgate') {
    z.open = m.open; game.map = S.genMap('zombie@' + m.open);
    for (let i = 0; i < m.open; i++) { const g = game.mapObj.gates[i]; if (g && g.visible) { g.visible = false; const G0 = ZM.gates[i]; for (let k = -4; k <= 4; k += 2) A.burst(G0.x + (G0.axis === 'x' ? k : 0), 1.5, G0.z + (G0.axis === 'x' ? 0 : k), '#c8a060', 16, 6, 1.2, 0.2, 4); A.sfx.smash(); game.shake = Math.max(game.shake, 0.5); } }
  } else if (m.t === 'zfx') effect(game, m);
}
function effect(game, m) {
  const near = m.x === undefined || Math.hypot(m.x - game.L.x, m.z - game.L.z) < 45;
  if (m.k === 'warn') A.warnDisk(m.x, m.z, m.r, m.d, m.c);
  else if (m.k === 'line') A.lineWarn(m.x, m.z, m.yaw, m.len, m.w, m.c, m.d);
  else if (m.k === 'boom') { A.boom(m.x, 0.3, m.z, m.r, m.c, 1); if (near) { A.sfx.smash(); game.shake = Math.max(game.shake, 0.25); } }
  else if (m.k === 'tracer') { for (let d = 2; d < m.len; d += 2.2) A.burst(m.x + Math.sin(m.yaw) * d, 1.3, m.z + Math.cos(m.yaw) * d, m.c, 3, 3, 0.25, 0.14, 0); if (near) A.noise(0.12, 0.14, 2400); }
  else if (m.k === 'burst') { A.burst(m.x, 0.3, m.z, m.c, 30, 7, 0.9, 0.2, 7); A.groundRing(m.x, 0, m.z, m.c, 2.6, 0.5); }
  else if (m.k === 'scream') { for (let i = 0; i < 3; i++) A.groundRing(m.x, 0.6 + i * 0.6, m.z, '#ff6ac8', m.r * (0.4 + i * 0.3), 0.6 + i * 0.15); if (near) { A.tone(900, 0.9, 'sawtooth', 0.12, -500); game.shake = Math.max(game.shake, 0.2); } }
  else if (m.k === 'pool') { // vũng độc trên mặt đất
    const mat = new THREE.MeshBasicMaterial({ color: m.c, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
    const disk = new THREE.Mesh(new THREE.CircleGeometry(m.r, 32), mat); disk.rotation.x = -Math.PI / 2; disk.position.set(m.x, 0.09, m.z);
    let last = 0;
    A.addFx(disk, m.d, (u) => { mat.opacity = 0.45 * Math.min(1, (1 - u) * 5); if (u - last > 0.02) { last = u; A.burst(m.x + (Math.random() - 0.5) * m.r * 1.5, 0.2, m.z + (Math.random() - 0.5) * m.r * 1.5, m.c, 1, 1, 0.8, 0.14, -2); } });
  } else {
    const o = game.mobs.get(m.id); if (!o) return;
    if (m.k === 'cloak') { o.fighter.group.visible = false; o.invisT = m.d; A.burst(o.x, 1.5, o.z, '#4a4a6a', 30, 5, 0.8, 0.2, -1); A.sfx.invis(); A.later(m.d, () => { o.fighter.group.visible = true; o.invisT = 0; }); }
    else if (m.k === 'mutate') { o.fighter.group.scale.multiplyScalar(1.18); o.tagH = (o.tagH || 3) * 1.18; A.burst(o.x, 2, o.z, '#b8ff3a', 60, 9, 1.2, 0.22, 2); A.groundRing(o.x, 0, o.z, '#b8ff3a', 7, 0.8); A.sfx.roar(); game.shake = Math.max(game.shake, 0.5); }
    else if (m.k === 'shield') { const mat = new THREE.MeshBasicMaterial({ color: '#8ac86a', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }); const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 14), mat); A.addFx(dome, m.d, () => { dome.position.set(o.x, 1.8, o.z); dome.visible = o.alive; }); }
  }
}

/* ------------------------------------------------------------ Mỗi khung hình */
const NIGHT = new THREE.Color('#0a0c1c');
export function zombieUpdate(game, dt) {
  const z = game.zm; if (!z) return;
  // ban đêm và khu tàu điện ngầm: tối, sương dày, tầm nhìn ngắn
  const zi = game.focus ? S.zmZoneAt(game.focus.x, game.focus.z) : -1;
  const dark = Math.max(zi >= 0 ? ZM.zones[zi].dark : 0, z.st && z.st.night ? 0.6 : 0);
  z.night += (dark - z.night) * Math.min(1, dt * 1.5);
  const k = z.night, [near, far, fog, bg] = z.fog;
  game.scene.fog.near = near * (1 - 0.85 * k); game.scene.fog.far = far * (1 - 0.6 * k);
  game.scene.fog.color.copy(fog).lerp(NIGHT, k); game.scene.background.copy(bg).lerp(NIGHT, k);
  for (const [light, v] of z.lights) light.intensity = v * (1 - 0.5 * k);
  if (z.sky) z.sky.material.color.setScalar(1 - 0.8 * k);
  const t = game.t, v = new THREE.Vector3();
  for (const m of z.markers) {
    if (m.done) continue;
    m.mat.opacity = 0.16 + Math.sin(t * 3) * 0.08 + m.p * 0.25;
    m.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
    if (m.npc) m.npc.update(dt, { speed: 0, grounded: true, blocking: false });
    v.set(m.x, 3, m.z).project(game.cam);
    const off = v.z > 1;
    m.tag.style.display = off ? 'none' : 'block';
    m.tag.style.transform = `translate(-50%,-100%) translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(0)}px,${((-v.y * 0.5 + 0.5) * innerHeight).toFixed(0)}px)`;
  }
}
// vẽ thêm lên bản đồ nhỏ: tường, cổng, khu chưa mở, nhà an toàn, mục tiêu
export function zombieMini(game, x, px, py, s) {
  const z = game.zm; if (!z) return;
  x.fillStyle = 'rgba(0,0,0,0.5)';
  ZM.zones.forEach((Z, i) => { if (i > z.open) x.fillRect(px(Z.x + 30), py(Z.z + 30), 60 * s, 60 * s); });
  x.strokeStyle = '#d8d8e0'; x.lineWidth = 2; x.beginPath();
  for (const [x1, z1, x2, z2] of ZM.walls) { x.moveTo(px(x1), py(z1)); x.lineTo(px(x2), py(z2)); }
  x.stroke();
  x.strokeStyle = '#ffd23a'; x.lineWidth = 3; x.beginPath();
  ZM.gates.forEach((g, i) => { if (i < z.open) return; const w = ZM.gateW / 2; if (g.axis === 'x') { x.moveTo(px(g.x - w), py(g.z)); x.lineTo(px(g.x + w), py(g.z)); } else { x.moveTo(px(g.x), py(g.z - w)); x.lineTo(px(g.x), py(g.z + w)); } });
  x.stroke();
  x.font = '11px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  ZM.zones.forEach((Z, i) => { if (i <= z.open) x.fillText('🏠', px(Z.safe[0]), py(Z.safe[1])); });
  if (z.st) { x.fillStyle = '#ffd23a'; for (const [ox, oz, , done] of z.st.obj) if (!done) { x.beginPath(); x.arc(px(ox), py(oz), 4, 0, 7); x.fill(); } }
}
