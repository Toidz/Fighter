// Anime Brawl 3D – client: menu, tuỳ chỉnh nhân vật, mạng, vòng lặp game, hiệu ứng, HUD.
import * as THREE from 'three';
import { Fighter, buildWeapon } from './character.js';
import { buildMap, makePickup } from './maps.js';
import { M, G, put } from './gfx.js';
import { buildVehicle } from './vehicles.js';
import { Dragon, Bear } from './bosses.js';
import { weaponIcon } from './icons.js';
import { skillIconHTML } from './skillicons.js';
import { badmintonRacket } from './costumes.js';
import { initZombie, isZombieMob, zombieModel, zombieStart, zombieExit, zombieKey, zombieClamp, zombieMsg, zombieUpdate, zombieMini } from './zombie.js';
import { initHeroes, HERO_IDS, heroStart, heroExit, heroSpecialFx, heroTryC, heroCFx, heroTryZ, heroZFx, heroMapEv, heroQcd, heroEvent, heroTryF, heroPreZ, heroAspMul, heroJumpMul, heroAttack, heroAttackFx, heroTrySp, shadowMob, heroMobAtk } from './heroes.js';

const S = window.SHARED, C = S.C, W = S.WEAPONS, SPS = S.SPECIALS, SK = S.SKILLS, VEH = S.VEHICLES, ST = S.STATS, TEAMS = S.TEAMS;
// biểu tượng/màu cho các nguồn sát thương không phải vũ khí
const EXTRA = { boss: { icon: '👹', color: '#ff4040' }, zombie: { icon: '🧟', color: '#7fdc6a' }, mixi: { icon: '🎮', color: '#e0202a' }, fireball: { icon: '🔥', color: '#ff7a2a' }, kame: { icon: '🌊', color: '#5ad8ff' }, bleed: { icon: '🩸', color: '#d0102a' }, tower: { icon: '🗼', color: '#9ad8ff' }, aminion: { icon: '🪖', color: '#cfd6e6' } };
const BS = S.BOSSES;
const bossOf = (k) => (typeof k === 'string' && k.startsWith('boss_') ? BS[k.slice(5)] : null);
const vehOf = (k) => (typeof k === 'string' && k.startsWith('veh_') ? VEH[k.slice(4)] : null);
const spOf = (k) => { if (typeof k !== 'string' || !k.startsWith('sp_')) return null; k = k.slice(3); if (k.endsWith('.c')) return (SPS[k.slice(0, -2)] || {}).kc || null; if (k.endsWith('.z')) return (SPS[k.slice(0, -2)] || {}).z || null; return k.endsWith('.r') ? (SPS[k.slice(0, -2)] || {}).r || null : SPS[k] || null; };
const iconOf = (k) => (spOf(k) ? spOf(k).icon : W[k] ? weaponIcon(k) : EXTRA[k] ? EXTRA[k].icon : bossOf(k) ? bossOf(k).icon : vehOf(k) ? vehOf(k).icon : '⚔️');
const colorOf = (k) => (spOf(k) ? spOf(k).c : W[k] ? W[k].color : EXTRA[k] ? EXTRA[k].color : bossOf(k) ? bossOf(k).color : '#ffffff');
const bossName = () => (game && game.boss ? game.boss.name : 'Boss');
const teamColor = (t) => (t >= 0 && TEAMS[t] ? TEAMS[t].color : null);
const ZOMBIE_PROFILE = { name: 'Xác sống', gender: 'm', outfit: 'street', hair: 'wolf', hairColor: '#3a4a2a', skin: '#8fbf7a', eye: '#ff2a2a', accent: '#4a5a3a', acc: 'none', weapons: ['fist', 'fist'] };
const BOSS_PROFILE = { name: 'Quỷ Vương', gender: 'm', outfit: 'samurai', hair: 'mohawk', hairColor: '#ff3030', skin: '#9a6ad0', eye: '#ff2020', accent: '#5a0a0a', acc: 'none', weapons: ['demonhammer', 'demonhammer'] };
const WARRIOR_PROFILE = { name: 'Chiến Thần Kim Quang', gender: 'm', outfit: 'street', hair: 'spiky', hairColor: '#ffe14d', skin: '#ffd9b8', eye: '#2ad8ff', accent: '#3a2a8a', acc: 'headband', weapons: ['goldgauntlet', 'goldgauntlet'] };
const WUKONG_PROFILE = { name: 'Tôn Ngộ Không', gender: 'm', outfit: 'samurai', hair: 'wolf', hairColor: '#c8862a', skin: '#e8c090', eye: '#ffcc00', accent: '#b8201a', acc: 'none', weapons: ['ruyi', 'ruyi'] };
// thư ký của Anh Thuận: sw = đồ cầm tay (pen | book | bottle)
const SEC_PROFILE = (sw) => ({ name: 'Thư ký', gender: 'f', outfit: 'office', bossLook: 'sec_' + (sw || 'pen'), hair: 'long', hairColor: '#130f16', skin: '#ffe3d2', eye: '#3a2216', accent: '#d81b3a', acc: 'none', weapons: ['fist', 'fist'] });
// vũ công của Tú Sena: sw = 0..4 (màu trang phục / màu tóc)
const DANCER_PROFILE = (sw) => ({ name: 'Vũ công', gender: 'f', outfit: 'office', bossLook: 'dancer_' + ((+sw || 0) % 5), hair: 'long', hairColor: ['#2a1410', '#e8c070', '#141018', '#8a2a4a', '#5a3020'][(+sw || 0) % 5], skin: '#ffe0cc', eye: '#2a1a14', accent: '#ff3ac8', acc: 'none', weapons: ['fist', 'fist'] });
const KSANTE_PROFILE = { name: "K'Sante", gender: 'm', outfit: 'office', bossLook: 'ksante', hair: 'short', hairColor: '#120e10', skin: '#6a3d27', eye: '#3ae0c0', accent: '#3ae0c0', acc: 'none', weapons: ['ntofo', 'ntofo'] };
const EMIU_PROFILE = { name: 'Kẻ Hủy Diệt Giấc Mơ', gender: 'f', outfit: 'office', bossLook: 'emiu', hair: 'long', hairColor: '#3a1c14', skin: '#f6d2bc', eye: '#2a1610', accent: '#ff5a9a', acc: 'none', weapons: ['emsword', 'emsword'] };
const GOJO_PROFILE = { name: 'Gojo Satoru', gender: 'm', outfit: 'office', bossLook: 'gojo', hair: 'ssj', hairColor: '#f2f4fa', skin: '#f6dccb', eye: '#5ac8ff', accent: '#7ab8ff', acc: 'none', weapons: ['infinityfist', 'infinityfist'] };
const THANOS_PROFILE = { name: 'Thanos', gender: 'm', outfit: 'office', bossLook: 'thanos', hair: 'short', hairColor: '#120a1a', skin: '#8a5ca8', eye: '#3a2a50', accent: '#a06ad8', acc: 'none', weapons: ['thanosblade', 'thanosblade'] };
const BAY_PROFILE = { name: 'Anh Bảy', gender: 'm', outfit: 'office', bossLook: 'bossbay', hair: 'short', hairColor: '#2a1c14', skin: '#d9a37e', eye: '#3a2618', accent: '#d0142e', acc: 'none', weapons: ['goldboot', 'goldboot'] };
const TUSENA_PROFILE = { name: 'Tú Sena', gender: 'm', outfit: 'office', bossLook: 'tusena', hair: 'short', hairColor: '#141012', skin: '#e2b08e', eye: '#2a1a12', accent: '#ff3ac8', acc: 'none', weapons: ['tuchay', 'tuchay'] };
const AIBOSS_PROFILE = { name: 'Chủ Nhiệm AI', gender: 'm', outfit: 'office', bossLook: 'aiboss', hair: 'short', hairColor: '#1a1c24', skin: '#c8d0dc', eye: '#3ae8ff', accent: '#3ae8ff', acc: 'none', weapons: ['fist', 'fist'] };
const XENO_PROFILE = { name: 'Dị Chủng X', gender: 'm', outfit: 'office', bossLook: 'xeno', hair: 'short', hairColor: '#0a0a10', skin: '#23262f', eye: '#9aff3a', accent: '#9aff3a', acc: 'none', weapons: ['fist', 'fist'] };
const BOSS_PROFILES = () => ({ aiboss: AIBOSS_PROFILE, xeno: XENO_PROFILE, tusena: TUSENA_PROFILE, bay: BAY_PROFILE, warrior: WARRIOR_PROFILE, wukong: WUKONG_PROFILE, thuan: THUAN_PROFILE, ksante: KSANTE_PROFILE, emiu: EMIU_PROFILE, gojo: GOJO_PROFILE, thanos: THANOS_PROFILE });
const THUAN_PROFILE = { name: 'Anh Thuận', gender: 'm', outfit: 'office', bossLook: 'bossthuan', hair: 'short', hairColor: '#1b181c', skin: '#c79277', eye: '#2a1a14', accent: '#c8102a', acc: 'none', weapons: ['bosslaptop', 'bosslaptop'] };
const ZOMBIE_IDLE = [-1.45, 0.1, -0.1, 0, 0.2, 0, -1.45, 0.1, -0.1]; // giơ hai tay ra trước
const $ = (id) => document.getElementById(id);
const DEG = Math.PI / 180;
const lerpAngle = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, t); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ============================================================ Hồ sơ nhân vật */
const DEFAULT = { name: 'Sakura', gender: 'f', outfit: 'waterblade', hair: 'twin', hairColor: '#ff7fb0', skin: '#ffdcc2', eye: '#3aa0ff', accent: '#2f4a8a', acc: 'none', weapons: ['fist', 'fist'] };
let profile;
try { profile = S.cleanProfile(Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem('ab_profile') || '{}'))); } catch (e) { profile = S.cleanProfile(DEFAULT); }
if (S.NPC_LOOKS.has(profile.outfit)) { const o = S.OUTFITS.find((x) => x.id === 'waterblade'); profile = S.cleanProfile({ ...profile, outfit: o.id, ...(o.preset || {}) }); } // trang phục thường đã bị bỏ
profile.weapons = ['fist', 'fist']; // không chọn trang bị trước trận
const saveProfile = () => { try { localStorage.setItem('ab_profile', JSON.stringify(profile)); } catch (e) {} };

/* ============================================================ Renderer + cảnh xem trước */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
// thiết bị cảm ứng (điện thoại / máy tính bảng): dùng joystick ảo thay cho bàn phím + chuột
const touch = { on: matchMedia('(pointer: coarse)').matches || /[?&]touch=1/.test(location.search), joy: null, look: null, jx: 0, jy: 0 };
if (touch.on) document.body.classList.add('touch');
const locked = () => touch.on || document.pointerLockElement === canvas;
renderer.setPixelRatio(Math.min(devicePixelRatio, touch.on ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// cài đặt đồ hoạ (nút ⚙️ góc phải màn hình): chọn nhanh theo mức, hoặc chỉnh từng mục để giảm lag / tăng FPS
const GFX_OPTS = [ // [khoá, tên, [[giá trị, nhãn], …]]
  ['pr',     '🔍 Độ phân giải',      [[0.5, '50%'], [0.75, '75%'], [1, '100%'], [2, 'Nét']]],
  ['shadow', '🌑 Bóng đổ',           [[0, 'Tắt'], [1024, 'Thấp'], [2048, 'Cao']]],
  ['part',   '✨ Hiệu ứng hạt',      [[0.25, 'Ít'], [0.5, 'Vừa'], [1, 'Nhiều']]],
  ['dist',   '🔭 Tầm nhìn',          [[220, 'Gần'], [420, 'Vừa'], [700, 'Xa']]],
  ['fps',    '⏱️ Giới hạn FPS',      [[30, '30'], [60, '60'], [0, 'Không']]],
  ['showFps','📊 Hiện FPS',          [[0, 'Tắt'], [1, 'Bật']]],
  ['notify', '🔔 Thông báo',         [[1, 'Bật'], [0, 'Tắt']]], // bảng hạ gục, gợi ý, thông báo nhỏ, chữ nhắc giữa màn hình
  ['spname', '💬 Tên chiêu',         [[1, 'Bật'], [0, 'Tắt']]], // chữ tên chiêu bay lên khi ai đó tung chiêu
];
const UI_OPTS = ['showFps', 'notify', 'spname']; // tuỳ chọn giao diện: không làm đổi mức đồ hoạ
const GFX_LV = {
  ultralow: { name: 'Cực thấp',   pr: 0.5,  shadow: 0,    part: 0.25, dist: 220, fps: 30 },
  low:      { name: 'Thấp',       pr: 0.75, shadow: 0,    part: 0.5,  dist: 420, fps: 60 },
  medium:   { name: 'Trung bình', pr: 1,    shadow: 1024, part: 0.5,  dist: 700, fps: 60 },
  high:     { name: 'Cao',        pr: 2,    shadow: 2048, part: 1,    dist: 700, fps: 0 },
};
const gfx = (() => { const d = { lv: 'high', ...GFX_LV.high, showFps: 0, notify: 1, spname: 1 }; try { return { ...d, ...JSON.parse(localStorage.getItem('ab_gfx2') || '{}') }; } catch (e) { return d; } })();
const saveGfx = () => { try { localStorage.setItem('ab_gfx2', JSON.stringify(gfx)); } catch (e) {} };
function applyGfx() {
  const on = gfx.shadow > 0, type = gfx.shadow >= 2048 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch.on ? Math.min(1.5, gfx.pr) : gfx.pr));
  const changed = renderer.shadowMap.enabled !== on || renderer.shadowMap.type !== type;
  renderer.shadowMap.enabled = on; renderer.shadowMap.type = type;
  const g = typeof game !== 'undefined' ? game : null;
  for (const sc of [g ? g.scene : null, typeof pScene !== 'undefined' ? pScene : null]) if (sc) sc.traverse((o) => {
    if (o.isDirectionalLight && o.castShadow && on && o.shadow.mapSize.x !== gfx.shadow) { o.shadow.mapSize.set(gfx.shadow, gfx.shadow); if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } }
    if (changed && o.material) for (const mt of Array.isArray(o.material) ? o.material : [o.material]) mt.needsUpdate = true; // bật/tắt bóng: dựng lại shader
  });
  if (g) { // tầm nhìn: cắt bớt vật ở xa, sương mù che chỗ bị cắt
    g.cam.far = gfx.dist; g.cam.updateProjectionMatrix();
    const F = g.scene.fog; if (F) { if (!g.fog0) g.fog0 = { near: F.near, far: F.far }; F.far = Math.min(g.fog0.far, gfx.dist * 0.95); F.near = Math.min(g.fog0.near, F.far * 0.5); }
  }
  const fb = document.getElementById('fpsbox'); if (fb) fb.style.display = gfx.showFps ? 'block' : 'none';
  document.body.classList.toggle('nonoti', !+gfx.notify); document.body.classList.toggle('nospn', !+gfx.spname);
  document.querySelectorAll('#gfxpanel [data-gfx]').forEach((b) => b.classList.toggle('on', b.dataset.gfx === gfx.lv));
  document.querySelectorAll('#gfxpanel [data-k]').forEach((b) => b.classList.toggle('on', String(gfx[b.dataset.k]) === b.dataset.v));
}
function setGfx(lv) { if (!GFX_LV[lv]) return; Object.assign(gfx, GFX_LV[lv], { lv }); saveGfx(); applyGfx(); }
function setGfxOpt(k, v) { gfx[k] = v; if (!UI_OPTS.includes(k)) gfx.lv = 'custom'; saveGfx(); applyGfx(); }
function buildGfxPanel() {
  let h = '<b>🖥️ Chất lượng đồ hoạ</b><div class="gfxrow">' + Object.entries(GFX_LV).map(([k, L]) => `<button type="button" data-gfx="${k}">${L.name}</button>`).join('') + '</div><b>⚙️ Tuỳ chỉnh (giảm lag, tăng FPS)</b>';
  for (const [k, name, vals] of GFX_OPTS) h += `<div class="gfxopt"><span>${name}</span><div class="gfxrow">` + vals.map(([v, l]) => `<button type="button" data-k="${k}" data-v="${v}">${l}</button>`).join('') + '</div></div>';
  h += '<small>Máy yếu: chọn "Cực thấp" hoặc giảm Độ phân giải và tắt Bóng đổ trước.</small>';
  const P = $('gfxpanel'); P.innerHTML = h;
  P.querySelectorAll('[data-gfx]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); setGfx(b.dataset.gfx); }; });
  P.querySelectorAll('[data-k]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); setGfxOpt(b.dataset.k, +b.dataset.v); }; });
}
const fpsM = { n: 0, t: 0, last: 0 }; // đo FPS, cập nhật nửa giây một lần
function fpsTick(now) { fpsM.n++; if (now - fpsM.t >= 500) { const fb = document.getElementById('fpsbox'); if (fb && gfx.showFps) fb.textContent = Math.round((fpsM.n * 1000) / (now - fpsM.t)) + ' FPS'; fpsM.n = 0; fpsM.t = now; } }

const pScene = new THREE.Scene();
const pCam = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
pCam.position.set(0, 1.35, 5.4); pCam.lookAt(0, 1.0, 0);
pScene.add(new THREE.HemisphereLight('#ffffff', '#8a7aa8', 0.6 * Math.PI));
const pKey = new THREE.DirectionalLight('#fff4e0', 0.8 * Math.PI); pKey.position.set(3, 5, 4); pKey.castShadow = true; pKey.shadow.mapSize.set(1024, 1024);
Object.assign(pKey.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); pKey.shadow.camera.updateProjectionMatrix(); pScene.add(pKey);
const pRim = new THREE.DirectionalLight('#7ab8ff', 0.7 * Math.PI); pRim.position.set(-4, 3, -3); pScene.add(pRim);
const podium = new THREE.Group(); pScene.add(podium);
put(podium, new THREE.Mesh(G.cyl(1.25, 1.35, 0.14, 40), new THREE.MeshToonMaterial({ color: '#2a2f55' })), 0, -0.07, 0).receiveShadow = true;
const pRing = put(podium, new THREE.Mesh(G.tor(1.2, 0.03, 48), new THREE.MeshBasicMaterial({ color: '#ff7ad9' })), 0, 0.01, 0, Math.PI / 2);
const pivot = new THREE.Group(); pScene.add(pivot);
let pFighter = null, pvState = { run: false, block: false, yaw: 0.35, drag: false };
let pvRoll = ''; // random anime: bục xem trước hiện nhân vật vừa bốc được
function rebuildPreview(roll = '') {
  if (pFighter) pivot.remove(pFighter.group);
  const o = roll && S.OUTFITS.find((x) => x.id === roll); pvRoll = o ? roll : '';
  pFighter = new Fighter(o ? { ...profile, skin: '#ffdcc2', acc: 'none', ...o.preset, outfit: roll, weapons: [S.SIG_WEAPON[roll] || 'fist', 'fist'] } : profile); pivot.add(pFighter.group);
  pFighter.group.traverse((o) => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
}

function onResize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  pCam.aspect = w / h; pCam.updateProjectionMatrix();
  if (game) { game.cam.aspect = w / h; game.cam.updateProjectionMatrix(); }
}
addEventListener('resize', onResize);

/* ============================================================ Âm thanh tổng hợp */
let ac = null;
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return ac; }
function tone(f, d, type = 'sine', v = 0.1, slide = 0) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f;
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), a.currentTime + d);
  g.gain.value = v; g.gain.exponentialRampToValueAtTime(0.0005, a.currentTime + d);
  o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d);
}
function noise(d, v = 0.1, freq = 1800) {
  const a = audio(); if (!a) return;
  const n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(); s.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = v; s.connect(f); f.connect(g); g.connect(a.destination); s.start();
}
const sfx = {
  swing: () => noise(0.18, 0.12, 2200), hit: () => { noise(0.12, 0.2, 900); tone(150, 0.12, 'square', 0.08, -90); },
  block: () => { tone(1100, 0.14, 'triangle', 0.12, -500); noise(0.06, 0.08, 4000); }, shot: () => { noise(0.12, 0.25, 1400); tone(240, 0.1, 'sawtooth', 0.08, -150); },
  bow: () => { tone(300, 0.2, 'triangle', 0.08, 500); noise(0.1, 0.06, 3000); }, dash: () => noise(0.22, 0.1, 700),
  smash: () => { tone(70, 0.4, 'sine', 0.3, -30); noise(0.3, 0.2, 500); }, die: () => tone(260, 0.5, 'sawtooth', 0.12, -200), heal: () => { tone(520, 0.12, 'sine', 0.12, 300); setTimeout(() => tone(780, 0.2, 'sine', 0.1, 300), 90); }, chest: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.1), i * 70)); }, tick: () => tone(660, 0.1, 'square', 0.06), go: () => tone(990, 0.35, 'square', 0.08),
  boom: (v = 1) => { tone(55, 0.6, 'sine', 0.35 * v, -25); noise(0.5, 0.3 * v, 300); }, launch: () => { noise(0.3, 0.2, 600); tone(160, 0.3, 'sawtooth', 0.08, -100); },
  laser: () => tone(1400, 0.16, 'sawtooth', 0.06, -1100), sniper: () => { noise(0.2, 0.35, 1100); tone(180, 0.25, 'square', 0.1, -140); },
  mythic: () => { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sawtooth', 0.06), i * 70)); },
  fire: () => { noise(0.35, 0.18, 500); tone(220, 0.3, 'sawtooth', 0.06, -120); }, summon: () => { tone(110, 0.6, 'sawtooth', 0.1, -50); noise(0.4, 0.1, 250); },
  invis: () => tone(900, 0.4, 'sine', 0.08, -700), blink: () => { tone(500, 0.12, 'triangle', 0.1, 900); tone(1600, 0.15, 'sine', 0.05, -900); },
  jump: () => tone(260, 0.3, 'triangle', 0.1, 600), speed: () => { noise(0.3, 0.12, 2500); tone(600, 0.25, 'triangle', 0.06, 500); },
  roar: () => { tone(90, 0.7, 'sawtooth', 0.16, -40); noise(0.6, 0.15, 400); }, pick: () => tone(880, 0.12, 'triangle', 0.08, 200),
};

/* ============================================================ Mạng */
const net = { ws: null, id: 0, ok: false };
let room = null, screen = 'menu', roomsList = [];
function send(o) { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(o)); }
function connect() {
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  net.ws = ws;
  ws.onopen = () => { net.ok = true; setNet(); if (hallView.open) send({ t: 'hall' }); };
  ws.onclose = () => { if (net.dev) { devReload(); return; } net.ok = false; setNet(); if (game) { toast('Mất kết nối server.'); exitGame(); setScreen('menu'); } setTimeout(connect, 2000); };
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (er) { return; } onMsg(m); };
}
// chế độ dev: server khởi động lại vì code vừa sửa → chờ server lên lại rồi tải lại trang với code mới
function devReload() {
  net.ok = false; setNet();
  const ping = () => fetch('/', { cache: 'no-store' }).then((r) => { if (r.ok) location.reload(); else setTimeout(ping, 400); }, () => setTimeout(ping, 400));
  setTimeout(ping, 400);
}
function setNet() { const n = $('net'); n.textContent = net.ok ? '🟢 Đã kết nối server' : '🔴 Mất kết nối – đang thử lại…'; n.className = net.ok ? 'ok' : 'bad'; }
function toast(t) { if (game) return; /* trong trận: tắt thông báo trên màn hình */ const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3200); }

/* ============================================================ Điện vinh danh: bảng xếp hạng diệt boss */
let hallData = null;
const hallView = { open: false, tab: 'rank' };
const fmtTime = (ms) => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const timeAgo = (t) => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? 'vừa xong' : s < 3600 ? Math.floor(s / 60) + ' phút trước' : s < 86400 ? Math.floor(s / 3600) + ' giờ trước' : Math.floor(s / 86400) + ' ngày trước'; };
const isMe = (name) => profile && String(name).trim().toLowerCase() === String(profile.name).trim().toLowerCase();
const bossBadges = (bosses) => Object.keys(BS).filter((k) => bosses && bosses[k]).map((k) => `<span class="bdg" style="--c:${BS[k].color}" title="${esc(BS[k].name)}">${BS[k].icon}<i>×${bosses[k]}</i></span>`).join('');
function openHall() {
  hallView.open = true; $('hall').classList.add('show');
  if (!$('hall-sparks').childElementCount) {
    let h = '';
    for (let i = 0; i < 40; i++) h += `<i class="spark" style="left:${(Math.random() * 100).toFixed(1)}%;--dx:${Math.round(Math.random() * 120 - 60)}px;animation-duration:${(6 + Math.random() * 8).toFixed(1)}s;animation-delay:-${(Math.random() * 14).toFixed(1)}s;transform:scale(${(0.5 + Math.random()).toFixed(2)})"></i>`;
    $('hall-sparks').innerHTML = h;
  }
  renderHall(); send({ t: 'hall' });
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.07), i * 90));
}
function closeHall() { hallView.open = false; $('hall').classList.remove('show'); }
function renderHall() {
  if (!hallView.open) return;
  document.querySelectorAll('#hall-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.h === hallView.tab));
  const d = hallData;
  if (!d) { $('hall-stats').innerHTML = ''; $('hall-body').innerHTML = '<div class="hempty"><b>⏳</b>Đang mở cửa Điện Vinh Danh…</div>'; return; }
  const nRec = Object.keys(d.records || {}).length;
  $('hall-stats').innerHTML = `<div><b>${d.total}</b><small>💀 Boss đã gục</small></div><div><b>${d.players}</b><small>⚔️ Dũng sĩ được ghi danh</small></div><div><b>${nRec}/${Object.keys(BS).length}</b><small>👹 Boss đã bị chinh phục</small></div>`;
  let h = '';
  if (hallView.tab === 'rank') {
    if (!d.top.length) h = '<div class="hempty"><b>🏯</b>Điện vinh danh vẫn còn trống…<br>Hãy là người <b style="display:inline;font-size:inherit;color:#ffd75a">đầu tiên</b> hạ gục một boss để khắc tên mình lên đây!</div>';
    else {
      const pod = (e, i) => {
        const cls = 'pod p' + (i + 1) + (e && isMe(e.name) ? ' me' : '') + (e ? '' : ' empty');
        const medal = ['🥇', '🥈', '🥉'][i];
        if (!e) return `<div class="${cls}"><div class="medal">${medal}</div><div class="pname">— còn trống —</div><div class="pk">&nbsp;</div><div class="badges"></div><div class="base">${i + 1}</div></div>`;
        return `<div class="${cls}">${i === 0 ? '<div style="font-size:30px;margin-bottom:-8px;filter:drop-shadow(0 0 8px #ffb020)">👑</div>' : ''}<div class="medal">${medal}</div><div class="pwrap"><div class="pname" title="${esc(e.name)}">${esc(e.name)}</div></div>
          <div class="pk"><b>${e.kills}</b> boss · ${e.assists} hỗ trợ</div><div class="badges">${bossBadges(e.bosses)}</div><div class="base">${i + 1}</div></div>`;
      };
      h += `<div class="podium">${pod(d.top[1], 1)}${pod(d.top[0], 0)}${pod(d.top[2], 2)}</div>`;
      h += '<div class="hlist"><div class="hrow hd"><span>Hạng</span><span>Dũng sĩ</span><span class="hbd">Boss đã hạ</span><span class="hv">Diệt</span><span class="hv">Hỗ trợ</span><span class="hv hsc">Điểm</span></div>';
      d.top.forEach((e, i) => {
        const rk = i < 3 ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1);
        h += `<div class="hrow${isMe(e.name) ? ' me' : ''}" style="animation-delay:${Math.min(i, 20) * 0.03}s"><span class="hr">${rk}</span><span class="hn" title="${esc(e.name)}">${esc(e.name)}</span>
          <span class="hbd">${bossBadges(e.bosses)}</span><span class="hv">${e.kills}<small>boss</small></span><span class="hv">${e.assists}<small>lần</small></span><span class="hv hsc">${e.score}<small>điểm</small></span></div>`;
      });
      h += '</div><div style="text-align:center;font-size:11px;color:#b9a;margin-top:10px">Người ra đòn kết liễu được ghi <b>1 lần diệt boss</b> (+100 điểm) · người cùng gây sát thương lên boss được ghi <b>hỗ trợ</b> (+25 điểm) · cứ 500 sát thương lên boss +1 điểm. Ghi danh theo tên nhân vật.</div>';
    }
  } else if (hallView.tab === 'rec') {
    h = '<div class="hrecs">';
    for (const k of Object.keys(BS)) {
      const B = BS[k], r = (d.records || {})[k];
      let top = null; for (const e of d.top) if (e.bosses && e.bosses[k] && (!top || e.bosses[k] > top.bosses[k])) top = e;
      const map = Object.keys(S.BOSS_BY_MAP).find((m) => S.BOSS_BY_MAP[m] === k), M_ = map && S.MAPS[map];
      h += `<div class="hrec${r ? '' : ' none'}" style="--c:${B.color}"><span class="bi">${B.icon}</span><b class="bn">${esc(B.name)}</b><small>${M_ ? M_.icon + ' ' + esc(M_.name) : ''}</small>
        <div class="rl"><span>⏱️ Hạ nhanh nhất</span>${r ? `<b title="${esc(r.name)}">${esc(r.name)} · ${fmtTime(r.ms)}</b>` : '<span>chưa ai hạ được</span>'}</div>
        <div class="rl"><span>🗡️ Khắc tinh</span>${top ? `<b title="${esc(top.name)}">${esc(top.name)} · ×${top.bosses[k]}</b>` : '<span>—</span>'}</div></div>`;
    }
    h += '</div>';
  } else {
    if (!d.recent.length) h = '<div class="hempty"><b>📜</b>Chưa có chiến công nào được ghi lại.</div>';
    else {
      h = '<div class="hfeed">';
      d.recent.forEach((r, i) => {
        const B = BS[r.bt] || BS.demon, M_ = S.MAPS[r.map];
        h += `<div class="hf" style="--c:${B.color};animation-delay:${i * 0.04}s"><span class="bi">${B.icon}</span><div><b>${esc(r.name)}</b> đã tiêu diệt <em>${esc(B.name)}</em>
          <small>${M_ ? M_.icon + ' ' + esc(M_.name) + ' · ' : ''}⏱️ ${fmtTime(r.ms)}${r.assists && r.assists.length ? ' · hỗ trợ: ' + r.assists.map(esc).join(', ') : ''}</small></div><time>${timeAgo(r.at)}</time></div>`;
      });
      h += '</div>';
    }
  }
  $('hall-body').innerHTML = h;
}
// Banner vinh danh toàn server khi có người hạ boss
function showSlay(m) {
  const B = BS[m.bt] || BS.demon, M_ = S.MAPS[m.map], me = m.pid === net.id;
  const el = $('slay'), inner = el.querySelector('.sl-in');
  el.style.setProperty('--c', B.color);
  const chips = [];
  if (m.first) chips.push('<span class="hot">🌟 NGƯỜI ĐẦU TIÊN HẠ BOSS NÀY</span>');
  else if (m.record) chips.push('<span class="hot">⚡ KỶ LỤC MỚI</span>');
  chips.push(`<span>⏱️ ${fmtTime(m.ms)}</span>`, `<span>🏆 Hạng #${m.rank}</span>`, `<span>💀 ${m.kills} boss</span>`);
  if (M_) chips.push(`<span>${M_.icon} ${esc(M_.name)}</span>`);
  inner.innerHTML = `<div class="sl-tag">⚔️ ${me ? 'BẠN ĐƯỢC VINH DANH' : 'VINH DANH DŨNG SĨ'} ⚔️</div><div class="sl-name"><span class="gold">${esc(m.name)}</span></div>
    <div class="sl-what">đã tiêu diệt <em>${B.icon} ${esc(B.name.toUpperCase())}</em></div><div class="sl-chips">${chips.join('')}</div>
    ${m.assists && m.assists.length ? `<div class="sl-as">🤝 Cùng chiến đấu: ${m.assists.map(esc).join(', ')}</div>` : ''}`;
  el.classList.remove('show'); inner.style.animation = 'none'; el.querySelector('.sl-rays').style.animation = 'none';
  void el.offsetWidth; inner.style.animation = ''; el.querySelector('.sl-rays').style.animation = '';
  el.classList.add('show');
  clearTimeout(showSlay.t); showSlay.t = setTimeout(() => el.classList.remove('show'), 6500);
  // pháo giấy
  const cols = ['#ffd75a', '#ff5a9a', '#7ad0ff', '#8aff9a', '#ffffff', B.color];
  const n = me ? 140 : 80;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'confetti';
    const dur = 2.6 + Math.random() * 2.6;
    c.style.cssText = `left:${Math.random() * 100}vw;background:${cols[i % cols.length]};--dx:${Math.round(Math.random() * 200 - 100)}px;--r:${Math.round(Math.random() * 1440 - 720)}deg;animation-duration:${dur}s;animation-delay:${Math.random() * 0.9}s;border-radius:${Math.random() < 0.4 ? '50%' : '2px'};width:${6 + Math.random() * 6}px`;
    document.body.appendChild(c); setTimeout(() => c.remove(), (dur + 1) * 1000);
  }
  // kèn chiến thắng
  [[392, 0], [523, 140], [659, 280], [784, 420], [659, 620], [784, 760], [1046, 900]].forEach(([f, d]) => setTimeout(() => { tone(f, d === 900 ? 0.8 : 0.22, 'sawtooth', 0.05); tone(f / 2, d === 900 ? 0.8 : 0.22, 'triangle', 0.07); }, d));
}

function onMsg(m) {
  switch (m.t) {
    case 'welcome': net.id = m.id; net.dev = !!m.dev; bossData = m.boss || null; buildBossCard(); break;
    case 'rooms': roomsList = m.list; renderRooms(); break;
    case 'err': toast(m.msg); break;
    case 'joined': setScreen('lobby'); break;
    case 'room': room = m; if (screen === 'lobby') renderLobby(); break;
    case 'left': room = null; if (game) exitGame(); setScreen('menu'); break;
    case 'lobby': if (game) exitGame(); setScreen('lobby'); break;
    case 'start': startGame(m); break;
    case 'hall': hallData = m; renderHall(); break;
    case 'slay': showSlay(m); if (hallView.open) send({ t: 'hall' }); break;
    default: if (game) gameMsg(m);
  }
}

/* ============================================================ Giao diện menu */
const swatches = {
  hairColor: ['#2b2b3a', '#6b3e26', '#f5d04c', '#ff7fb0', '#6a8dff', '#9a5cff', '#e8e8f0', '#d34040', '#5fd08d', '#ff9a3c'],
  skin: ['#ffe8d6', '#ffdcc2', '#f3c5a0', '#d9a37a', '#a9714b', '#7a4a2e'],
  eye: ['#3aa0ff', '#ff6a8a', '#3adf8a', '#ffd23a', '#b06aff', '#ff7a3a', '#4a4a5a'],
  accent: ['#2f4a8a', '#a83a3a', '#2f8a5a', '#7a3aa8', '#2b2b3a', '#d08a2a', '#e8e8f0', '#e86aa8'],
};
function chips(el, list, key, fmt, cls = 'chip') {
  el.innerHTML = '';
  list.forEach((it) => {
    const b = document.createElement('button'); b.className = cls + (profile[key] === it.id ? ' on' : '');
    b.innerHTML = fmt ? fmt(it) : esc(it.name);
    b.onclick = () => {
      profile[key] = it.id;
      if (it.preset) { Object.assign(profile, it.preset); changed(); buildMenu(); return; } // trang phục cosplay: đổi luôn tóc/màu cho hợp
      changed(); chips(el, list, key, fmt, cls);
    };
    el.appendChild(b);
  });
}
function swatchRow(el, key) {
  el.innerHTML = '';
  swatches[key].forEach((c) => {
    const b = document.createElement('button'); b.className = 'sw' + (profile[key].toLowerCase() === c ? ' on' : ''); b.style.background = c;
    b.onclick = () => { profile[key] = c; changed(); swatchRow(el, key); };
    el.appendChild(b);
  });
  const inp = document.createElement('input'); inp.type = 'color'; inp.value = profile[key]; inp.className = 'swc'; inp.title = 'Màu tuỳ chọn';
  inp.oninput = () => { profile[key] = inp.value; changed(true); };
  el.appendChild(inp);
}
function changed(noRerender) {
  profile = S.cleanProfile(profile); saveProfile(); rebuildPreview(); renderStats();
  if (room && screen === 'lobby') send({ t: 'profile', profile });
  if (!noRerender) { /* chips tự cập nhật */ }
}
function buildMenu() {
  $('in-name').value = profile.name;
  $('in-name').oninput = (e) => { profile.name = e.target.value; profile = S.cleanProfile(profile); saveProfile(); renderStats(); };
  $('in-name').onchange = () => { changed(); };
  const g = $('gender'); g.innerHTML = '';
  [['m', '♂ Nam'], ['f', '♀ Nữ']].forEach(([v, t]) => { const b = document.createElement('button'); b.className = 'chip' + (profile.gender === v ? ' on' : ''); b.textContent = t; b.onclick = () => { profile.gender = v; changed(); buildMenu(); }; g.appendChild(b); });
  buildOutfits();
  chips($('hairs'), S.HAIRS, 'hair', (o) => '✂️ ' + esc(o.name));
  chips($('accs'), S.ACCS, 'acc');
  swatchRow($('sw-hairColor'), 'hairColor'); swatchRow($('sw-skin'), 'skin'); swatchRow($('sw-eye'), 'eye'); swatchRow($('sw-accent'), 'accent');
  buildMaps();
}
function buildOutfits() {
  const root = $('outfits'); root.innerHTML = '';
  for (const key in S.SERIES) {
    const list = S.OUTFITS.filter((o) => (o.series || 'basic') === key);
    // tiêu đề nhóm: bấm để ẩn / hiện nhân vật của nhóm đó
    const h = document.createElement('button'); h.type = 'button'; h.className = 'ohead'; h.dataset.s = key; h.innerHTML = '<span>' + esc(S.SERIES[key]) + '</span><em>' + list.length + '</em><i></i>'; root.appendChild(h);
    h.onclick = () => { if (closedSeries.has(key)) closedSeries.delete(key); else closedSeries.add(key); saveClosed(); filterOutfits(); };
    for (const o of list) {
      const b = document.createElement('button'); b.className = 'ocard' + (profile.outfit === o.id ? ' on' : '');
      b.innerHTML = `<img class="oimg" data-thumb="${o.id}" alt=""><b>${o.icon} ${esc(o.name)}</b>`;
      if (SPS[o.id]) b.title = SPS[o.id].name + ' – ' + SPS[o.id].desc + (S.PASSIVE[o.id] ? '\n🌟 Nội tại: ' + S.PASSIVE[o.id].txt : '');
      b.onclick = () => {
        profile.outfit = o.id;
        if (o.preset) Object.assign(profile, o.preset); // đổi luôn tóc/màu cho hợp
        changed(); const sc = $('tab-char').scrollTop; buildMenu(); $('tab-char').scrollTop = sc;
      };
      b.dataset.find = plain([o.name, o.id, S.SERIES[key], SPS[o.id] ? SPS[o.id].name : ''].join(' '));
      root.appendChild(b);
    }
  }
  fillThumbs();
  filterOutfits();
}
// nhóm đang thu gọn (nhớ lại cho lần mở sau)
const closedSeries = new Set((() => { try { return JSON.parse(localStorage.getItem('ab_closed') || '[]'); } catch (e) { return []; } })());
const saveClosed = () => { try { localStorage.setItem('ab_closed', JSON.stringify([...closedSeries])); } catch (e) {} };
// bỏ dấu tiếng Việt để gõ "anh hue" vẫn ra "Anh Huế"
const plain = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
// lọc theo từ khoá: mọi từ gõ vào đều phải có trong tên / nhóm / tên chiêu; ẩn luôn tiêu đề nhóm không còn ai
function filterOutfits() {
  const box = $('ofind'); if (!box) return;
  const words = plain(box.value).split(/s+/).filter(Boolean);
  let head = null, inHead = 0, total = 0, folded = false;
  const closeHead = () => { if (head) head.classList.toggle('hide', !inHead); };
  for (const el of $('outfits').children) {
    if (el.classList.contains('ohead')) { closeHead(); head = el; inHead = 0; folded = !words.length && closedSeries.has(el.dataset.s); el.classList.toggle('closed', folded); continue; } // đang tìm kiếm thì luôn mở
    const ok = words.every((w) => el.dataset.find.includes(w));
    el.classList.toggle('hide', !ok || folded);
    if (ok) { inHead++; total++; }
  }
  closeHead();
  $('ofindbar').classList.toggle('has', !!box.value);
  $('ofold').textContent = closedSeries.size >= Object.keys(S.SERIES).length ? '▾ Mở tất cả' : '▸ Thu gọn tất cả';
  $('ofind-none').style.display = total ? 'none' : 'block';
}
/* ---------- ảnh xem trước nhân vật: chụp từ chính mô hình 3D, mỗi nhân vật 1 lần ---------- */
const thumbs = new Map(); let thumbR = null, thumbBusy = false;
function shootThumb(id) {
  if (!thumbR) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setSize(180, 180);
    const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#ffffff', '#667088', 1.6 * Math.PI * 0.6));
    const sun = new THREE.DirectionalLight('#ffffff', 2); sun.position.set(2, 4, 3); scene.add(sun);
    const cam = new THREE.PerspectiveCamera(17, 1, 0.1, 50); cam.position.set(0.9, 1.8, 4.6); cam.lookAt(0, 1.5, 0);
    thumbR = { r, scene, cam };
  }
  const o = S.OUTFITS.find((x) => x.id === id), { r, scene, cam } = thumbR;
  const f = new Fighter(S.cleanProfile({ gender: 'm', hair: 'short', ...o.preset, outfit: id, weapons: ['fist', 'fist'] }));
  f.group.traverse((x) => { if (x.isMesh && x.geometry.type === 'TorusGeometry' && x.getWorldPosition(new THREE.Vector3()).y < 0.2) x.visible = false; }); // ẩn vòng dưới chân
  scene.add(f.group); r.render(scene, cam); thumbs.set(id, r.domElement.toDataURL('image/png')); scene.remove(f.group);
}
function fillThumbs() {
  for (const img of document.querySelectorAll('img[data-thumb]')) if (thumbs.has(img.dataset.thumb)) img.src = thumbs.get(img.dataset.thumb);
  if (thumbBusy) return;
  const next = S.OUTFITS.find((o) => !thumbs.has(o.id)); if (!next) return;
  thumbBusy = true; // chụp lần lượt để menu không bị khựng
  setTimeout(() => { try { shootThumb(next.id); } catch (e) { console.error(e); thumbs.set(next.id, ''); } thumbBusy = false; fillThumbs(); }, 0);
}
const sel = { map: 'beach' };
function buildMaps() {
  const g = $('mapgrid'); g.innerHTML = '';
  Object.keys(S.MAPS).forEach((k) => {
    const mp = S.MAPS[k], b = document.createElement('button'); b.className = 'mapc ' + k + (sel.map === k ? ' on' : '');
    b.innerHTML = `<span class="mi">${mp.icon}</span><b>${esc(mp.name)}</b><small>${esc(mp.desc)}</small>`;
    b.onclick = () => { sel.map = k; buildMaps(); };
    g.appendChild(b);
  });
  buildBossCard();
}

/* ---------- thông tin boss ---------- */
let bossData = null;
const bossView = { open: false, key: '', n: 4, r: null, scene: null, cam: null, f: null, yaw: 0.4, drag: false, lx: 0 };
function buildBossCard() {
  const k = S.BOSS_BY_MAP[sel.map], b = BS[k];
  if ((S.MAPS[sel.map] || {}).zm) { $('bosscard').innerHTML = '<span class="bc-i">🧟</span><div><small>Chiến dịch hợp tác · 6 boss</small><b>' + Object.keys(S.ZM.bosses).map((i) => BS[i].icon).join(' ') + '</b><small>Phím 4/5/6: chế thuốc, đạn, bẫy</small></div>'; return; }
  if (!b) { $('bosscard').innerHTML = '<span class="bc-i">🕊️</span><div><small>Map này không có boss</small><b>Người sống sót cuối cùng thắng</b></div>'; return; }
  $('bosscard').innerHTML = `<span class="bc-i">${b.icon}</span><div><small>Boss của map này</small><b>${esc(b.name)}</b></div><button type="button" class="btn small" id="btn-boss">🔍 Xem thông tin</button>`;
  $('btn-boss').onclick = () => openBoss(k, +$('botn').value + 1);
}
function effText(e) {
  const t = [], s = (v) => (v / 1000).toLocaleString('vi-VN') + 's';
  if (e.bleed) t.push('🩸 chảy máu ' + s(e.bleed));
  if (e.slow) t.push('🐌 làm chậm ' + s(e.slow));
  if (e.weak) t.push('🥀 giảm tấn công ' + s(e.weak));
  if (e.freeze) t.push('🧊 đóng băng ' + s(e.freeze));
  if (e.stun) t.push('💫 choáng ' + s(e.stun));
  return t;
}
function renderBossInfo() {
  const k = bossView.key, b = BS[k], I = S.BOSS_INFO[k], maps = Object.keys(S.BOSS_BY_MAP).filter((m) => S.BOSS_BY_MAP[m] === k).map((m) => S.MAPS[m].icon + ' ' + S.MAPS[m].name);
  $('bi-tabs').innerHTML = Object.keys(S.BOSS_BY_MAP).map((m) => { const id = S.BOSS_BY_MAP[m]; return `<button type="button" class="chip ${id === k ? 'on' : ''}" data-b="${id}">${BS[id].icon} ${esc(BS[id].name)}</button>`; }).join('');
  $('bi-tabs').querySelectorAll('button').forEach((x) => { x.onclick = () => showBoss(x.dataset.b); });
  const w = W[b.drop];
  let h = `<h3 style="color:${b.color}">${b.icon} ${esc(b.name)}</h3><div class="sub">Map: ${maps.map(esc).join(', ')}</div><p>${esc(I.desc)}</p>`;
  if (bossData) {
    const { cfg, ult, types } = bossData, T = types[k], n = bossView.n;
    const hp = Math.round((T.hp + cfg.hpPer * n) * cfg.power * C.DMGX), mul = Math.min(1.9, 1 + cfg.dmgPer * (n - 1)) * cfg.power, dmg = (v) => Math.round(v * mul * C.DMGX);
    h += `<div class="bi-n"><span>👥 Số người trong trận: <b>${n}</b></span><input type="range" id="bi-n" min="1" max="12" value="${n}"></div>
      <div class="bi-stats"><div><small>❤️ Máu</small><b>${hp.toLocaleString('vi-VN')}</b></div><div><small>⚔️ Đánh thường</small><b>${dmg(T.melee.dmg)}</b></div><div><small>👟 Tốc độ</small><b>${T.speed.toFixed(1)}</b></div><div><small>📏 Tầm đánh</small><b>${T.melee.range} m</b></div></div>`;
    const traits = effText(T.eff || {}); if (T.heal) traits.push('💚 đánh trúng hồi ' + (T.heal * 100).toLocaleString('vi-VN') + '% máu');
    if (T.rangedDef) traits.push('🛡️ giảm ' + Math.round(T.rangedDef * 100) + '% sát thương vũ khí tầm xa');
    const bd = (i) => `<button type="button" class="demobtn" data-bdemo="${i}">▶ Xem demo</button>`;
    h += `<div class="bi-sk"><b>👊 ${esc(I.melee)}</b><em>${dmg(T.melee.dmg)} sát thương${traits.length ? ' · ' + traits.join(' · ') : ''}</em>${bd(-1)}</div>`;
    for (const [si, K] of T.skills.entries()) {
      const key = K.id || K.k, tx = I.skills[key] || [key, ''], tags = [];
      if (K.ult) tags.push(`mất ${Math.round((K.pct || ult.pct) * 100)}% máu tối đa`, `lần đầu sau ${ult.first / 1000}s`, `hồi chiêu ${ult.cd / 1000}s`);
      else { if (K.dmg) tags.push(dmg(K.dmg) + ' sát thương'); tags.push('hồi chiêu ' + (K.cd / 1000).toLocaleString('vi-VN') + 's'); }
      tags.push(...effText({ freeze: K.freeze, stun: K.stun }));
      h += `<div class="bi-sk ${K.ult ? 'ult' : ''}"><b>${K.ult ? '💥 TUYỆT KỸ: ' + esc(K.ult) : '✨ ' + esc(tx[0])}</b><span>${esc(tx[1])}</span><em>${tags.join(' · ')}</em>${bd(si)}</div>`;
    }
    h += `<div class="sub">Dưới 40% máu boss <b>nổi giận</b>: nhanh hơn và ra chiêu dồn dập hơn.</div>`;
  } else h += '<div class="sub">Đang chờ kết nối server để lấy chỉ số…</div>';
  h += `<div class="bi-sk"><b>💡 Mẹo</b><span>${esc(I.tip)}</span></div><div class="bi-sk drop"><b>🎁 Hạ boss nhận: ${weaponIcon(w.key)} ${esc(w.name)}</b><span>${esc(w.desc || '')}</span></div>`;
  $('bi-body').innerHTML = h;
  $('bi-body').querySelectorAll('[data-bdemo]').forEach((b) => { b.onclick = () => openBossDemo(+b.dataset.bdemo); });
  const sl = $('bi-n'); if (sl) sl.oninput = () => { bossView.n = +sl.value; const top = $('bi-body').scrollTop; renderBossInfo(); $('bi-body').scrollTop = top; $('bi-n').focus(); };
}
// mô hình 3D của boss trong bảng thông tin (renderer riêng, tạo khi mở lần đầu)
function showBoss(k) {
  bossView.key = k; renderBossInfo(); $('bi-body').scrollTop = 0;
  const v = bossView;
  if (!v.r) {
    v.r = new THREE.WebGLRenderer({ canvas: $('bi-canvas'), antialias: true, alpha: true });
    v.r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    v.scene = new THREE.Scene(); v.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    v.scene.add(new THREE.HemisphereLight('#ffffff', '#8a7aa8', 0.65 * Math.PI));
    const d = new THREE.DirectionalLight('#fff4e0', 0.85 * Math.PI); d.position.set(3, 6, 5); v.scene.add(d);
  }
  if (v.f) v.scene.remove(v.f.group);
  let f;
  if (k === 'firedragon' || k === 'icedragon') f = new Dragon(k === 'icedragon' ? 'ice' : 'fire');
  else { f = new Fighter(BOSS_PROFILES()[k] || BOSS_PROFILE); decorateBoss(f, k); }
  if (f.aura) f.aura.visible = false;
  f.update(0.05, { speed: 0, grounded: true });
  v.f = f; v.scene.add(f.group); v.yaw = 0.35;
  f.group.updateMatrixWorld(true);
  v.box = new THREE.Box3();
  f.group.traverse((o) => { if (o.isMesh && o.visible && o !== f.aura && o !== f.ring) v.box.expandByObject(o); });
  v.face = false; $('bi-zoom').style.display = f instanceof Dragon ? 'none' : 'block'; $('bi-zoom').textContent = '🔍 Cận mặt';
}
function openBoss(k, n) { bossView.open = true; bossView.n = Math.max(1, Math.min(12, n || 4)); $('bossinfo').style.display = 'flex'; showBoss(k); }
function closeBoss() { bossView.open = false; $('bossinfo').style.display = 'none'; }
function renderBossView(dt) {
  const v = bossView, c = $('bi-canvas'), w = c.clientWidth, h = c.clientHeight;
  if (!v.f || !w || !h) return;
  if (c.width !== Math.floor(w * v.r.getPixelRatio()) || c.height !== Math.floor(h * v.r.getPixelRatio())) { v.r.setSize(w, h, false); v.cam.aspect = w / h; v.cam.updateProjectionMatrix(); }
  if (!v.drag) v.yaw += dt * (v.face ? 0 : 0.5);
  v.f.group.rotation.y = v.yaw; v.f.update(dt, { speed: 0, grounded: true });
  const s = v.box.getSize(tmpV), H = s.y, tan = Math.tan((v.cam.fov * Math.PI) / 360);
  if (v.face) { // soi cận mặt
    v.f.group.updateMatrixWorld(true); const p = v.f.headC.getWorldPosition(new THREE.Vector3()), r = 0.3 * v.f.group.scale.y;
    const dist = (r * 1.7) / tan / Math.min(1, v.cam.aspect); v.cam.position.set(0, p.y, p.z + dist); v.cam.lookAt(0, p.y - r * 0.1, p.z);
  } else {
    const wide = Math.max(s.x, s.z), dist = Math.max(H * 0.58 / tan, (wide * 0.56) / (tan * v.cam.aspect)) + wide * 0.45;
    v.cam.position.set(0, v.box.min.y + H * 0.58, dist); v.cam.lookAt(0, v.box.min.y + H * 0.48, 0);
  }
  v.r.render(v.scene, v.cam);
}
function wireBoss() {
  $('bi-close').onclick = closeBoss;
  $('bossinfo').onclick = (e) => { if (e.target === $('bossinfo')) closeBoss(); };
  $('lb-boss').onclick = () => { if (room) openBoss(S.BOSS_BY_MAP[room.map], room.players.length); };
  $('bi-zoom').onclick = () => { bossView.face = !bossView.face; bossView.yaw = 0; $('bi-zoom').textContent = bossView.face ? '↩ Toàn thân' : '🔍 Cận mặt'; };
  const c = $('bi-canvas');
  c.addEventListener('pointerdown', (e) => { bossView.drag = true; bossView.lx = e.clientX; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => { if (bossView.drag) { bossView.yaw += (e.clientX - bossView.lx) * 0.012; bossView.lx = e.clientX; } });
  for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { bossView.drag = false; });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && bossView.open) closeBoss(); });
}
function bar(label, val, max, cls, txt) { return `<div class="st"><span>${label}</span><div class="bar ${cls || ''}"><i style="width:${Math.min(100, (val / max) * 100)}%"></i></div><b>${txt !== undefined ? txt : val}</b></div>`; }
function renderStats() {
  const p = profile, ou = S.OUTFITS.find((o) => o.id === p.outfit), el = $('stats');
  let h = `<h3>${esc(p.name)}</h3><div class="sub">${p.gender === 'f' ? '♀ Nữ' : '♂ Nam'} · ${ou.icon} ${esc(ou.name)}</div>`;
  h += '<div class="sub" style="margin:6px 0 2px">Chỉ số gốc – tăng bằng <b style="color:#7ad8ff">rương chỉ số</b> trong trận</div>';
  const bh = S.baseHp(p), ba = S.baseAtk(p); // nhân vật nguyên tác: máu / tấn công gốc cao hơn
  h += bar(ST.hp.icon + ' ' + ST.hp.name, bh, Math.max(C.HP * 2, bh), 'hp', bh + ' (+10%/rương)')
    + bar(ST.atk.icon + ' ' + ST.atk.name, ba, Math.max(C.ATK * 2, ba), 'dm', ba + ' (+10%/rương)')
    + bar(ST.def.icon + ' ' + ST.def.name, C.DEF, C.DEF * 2, 'rg', C.DEF + ' (+10%/rương)')
    + bar(ST.spd.icon + ' ' + ST.spd.name, C.SPEED, C.SPEED * 2, 'sp', C.SPEED.toFixed(1) + ' (+10%/rương, tối đa +50%)')
    + bar('🛡️ Khiên', C.SHIELD, 100, 'sh');
  const sp = SPS[p.outfit];
  const dbtn = (k) => `<button type="button" class="demobtn" data-demo="${k}">▶ Xem demo</button>`;
  h += sp ? `<div class="wt spbox"><b>${skillIconHTML(sp, 'sic2')} Chiêu 1 (phím Q): ${esc(sp.name)}</b><div class="sub" style="margin-top:4px">${esc(sp.desc)} Hồi chiêu ${sp.cd}s.</div>${dbtn(0)}${sp.r ? `<b style="display:block;margin-top:8px">${skillIconHTML(sp.r, 'sic2')} Chiêu 2 (phím E): ${esc(sp.r.name)}</b><div class="sub" style="margin-top:4px">${esc(sp.r.desc)} Hồi chiêu ${sp.r.cd}s.</div>${dbtn(1)}` : ''}</div>` : '<div class="wt"><div class="sub">Trang phục thường không có chiêu đặc biệt. Chọn trang phục cosplay để dùng phím Q / E.</div></div>';
  const sigW = S.SIG_WEAPON[p.outfit], PS = S.PASSIVE[p.outfit];
  if (sp && sp.w && sp.w.name) h += `<div class="wt spbox"><b>${sp.w.icon} Chiêu 3 (phím R): ${esc(sp.w.name)}</b><div class="sub" style="margin-top:4px">${esc(sp.w.desc)} Hồi chiêu ${sp.w.cd}s.</div><b style="display:block;margin-top:8px">${sp.t.icon} Chiêu 4 (phím T): ${esc(sp.t.name)}</b><div class="sub" style="margin-top:4px">${esc(sp.t.desc)} Hồi chiêu ${sp.t.cd}s.<br>2 kỹ năng rương đỏ của Sylas dùng phím Z / V.</div></div>`;
  if (sp && sp.z) h += `<div class="wt spbox"><b>${skillIconHTML(sp.z, 'sic2')} Chiêu 3 (phím Z): ${esc(sp.z.name)}</b><div class="sub" style="margin-top:4px">${esc(sp.z.desc)} Hồi chiêu ${sp.z.cd}s.</div></div>`;
  if (sp && sp.kc) h += `<div class="wt spbox"><b>${skillIconHTML(sp.kc, 'sic2')} Chiêu 4 (phím C): ${esc(sp.kc.name)}</b><div class="sub" style="margin-top:4px">${esc(sp.kc.desc)} Hồi chiêu ${sp.kc.cd}s.</div></div>`;
  if (sigW) h += `<div class="wt spbox"><b>🎒 Vũ khí đặc trưng: ${esc(S.WEAPONS[sigW].name)}</b><div class="sub" style="margin-top:4px">Vào trận cầm sẵn, không nhặt được vũ khí khác. Máu gốc ${S.SIG_STATS.hp}, tấn công gốc ${S.SIG_STATS.atk}. Sát thương chiêu Q hút 5% thành máu.${PS ? '<br>🌟 <b>Nội tại:</b> ' + esc(PS.txt) : ''}</div></div>`;
  else h += `<div class="wt"><b>👊 Vào trận tay không</b><div class="sub" style="margin-top:4px">Bản đồ không còn vũ khí để nhặt. Mở <b style="color:#ff6a6a">rương đỏ</b> rồi bấm <b>F</b> để nhận kỹ năng thần thoại (phím R / T). Phím <b>X</b>: uống bia giải khống chế (mọi nhân vật). Mỗi bản đồ có <b style="color:#ff6a6a">1 boss riêng</b> ở giữa: 🐉 Rồng Lửa, ⚡ Chiến Thần, 👹 Quỷ Vương, 🧊 Rồng Băng, 🐒 Tôn Ngộ Không, 👔 Anh Thuận, 🛡️ K'Sante, 🌸 Kẻ Hủy Diệt Giấc Mơ, 🌀 Gojo Satoru, ⚽ Anh Bảy, 🟣 Thanos, 🎧 Tú Sena.</div></div>`;
  el.innerHTML = h;
  const el2 = $('stats2'); if (el2) el2.innerHTML = '<h4>📜 Chiêu thức & demo</h4>' + h; // màn hình điện thoại: khung phải bị ẩn nên hiện ở tab Nhân vật
  for (const box of [el, el2]) if (box) box.querySelectorAll('[data-demo]').forEach((b) => { b.onclick = () => openDemo(+b.dataset.demo); });
}
// Xem demo chiêu: server mở phòng riêng (mình + 2 hình nhân), vào trận là tự tung chiêu vào hình nhân
let demoWant = 0;
function openDemo(k) {
  audio();
  if (!net.ok) { toast('🔴 Chưa kết nối server – chưa xem demo được.'); return; }
  demoWant = k; send({ t: 'demo', profile });
}
function castDemo(second) {
  const g = game; if (!g || !g.demo || !g.me || !g.me.alive) return;
  const L = g.L; let tg = null, bd = Infinity;
  for (const p of g.players.values()) { if (p === g.me) continue; const d = Math.hypot(p.x - L.x, p.z - L.z); if (d < bd) { bd = d; tg = p; } }
  if (tg) { camYaw = Math.atan2(tg.x - L.x, tg.z - L.z); camElev = 0.32; }
  L.spCd = L.rCd = 0; L.stunT = L.freezeT = L.chargeT = 0;
  trySpecial(!!second);
}
function openBossDemo(i) {
  audio();
  if (!net.ok) return;
  const bt = bossView.key; closeBoss();
  send({ t: 'bdemo', bt, i, profile });
}
function setupDemo() {
  const g = game, sp = g && g.me && SPS[g.me.profile.outfit], bar = $('demobar');
  bar.style.display = g && g.demo ? 'flex' : 'none';
  if (!g || !g.demo) return;
  $('click2play').style.display = 'none';
  const bt = $('demobtns'); bt.innerHTML = '';
  $('demotitle').innerHTML = g.bossDemo ? '🎬 <b>DEMO CHIÊU BOSS</b> – ' + esc((BS[g.bossDemo] || {}).name || '') + ' (bạn bất tử)' : '🎬 <b>DEMO CHIÊU THỨC</b> – hình nhân không bao giờ gục, hồi chiêu nhanh';
  $('demotitle').innerHTML += '<small class="dk">' + (touch.on ? '(chạm để ẩn bảng)' : '(I: ẩn bảng)') + '</small>'; bar.classList.remove('mini');
  $('demotitle').onclick = () => bar.classList.add('mini'); bar.querySelector('.dmini').onclick = () => bar.classList.remove('mini'); bar.querySelector('.dmini').innerHTML = '🎬 <b>Demo</b> – ' + (touch.on ? 'chạm vào đây' : 'bấm <b>I</b>') + ' để hiện bảng'; // điện thoại: chạm tiêu đề để thu gọn, chạm dòng nhỏ để hiện lại
  if (g.bossDemo) { // nút cho từng chiêu của boss
    const T = bossData && bossData.types[g.bossDemo], I = S.BOSS_INFO[g.bossDemo] || { skills: {} };
    const add = (label, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = (e) => { e.stopPropagation(); send({ t: 'bdcast', i }); }; bt.appendChild(b); };
    add('👊 ' + (I.melee || 'Đánh thường'), -1);
    if (T) T.skills.forEach((K, i) => add(K.ult ? '💥 ' + K.ult : '✨ ' + ((I.skills[K.id || K.k] || [K.k])[0]), i));
    return;
  }
  if (sp) [sp, sp.r].forEach((K, i) => {
    if (!K) return;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = `${K.icon} ${K.name} (phím ${i ? 'E' : 'Q'})`;
    b.onclick = (e) => { e.stopPropagation(); castDemo(i); }; bt.appendChild(b);
  });
  if (g.me && sp && sp.kc) [[sp.kc, 'C', tryC], ...(sp.z ? [[sp.z, 'Z', tryZ]] : [])].forEach(([K, key, fn]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = `${K.icon} ${K.name} (phím ${key})`;
    b.onclick = (e) => { e.stopPropagation(); g.L.cCd = g.L.zCd = g.L.stunT = 0; fn(); }; bt.appendChild(b);
  });
  later(0.9, () => castDemo(demoWant)); // server mở trận sau 0,3 giây
}
function renderRooms() {
  const el = $('roomlist'); if (!el) return;
  if (!roomsList.length) { el.innerHTML = '<div class="empty">Chưa có phòng nào. Hãy tạo phòng mới!</div>'; return; }
  el.innerHTML = '';
  roomsList.forEach((r) => {
    const d = document.createElement('div'); d.className = 'room';
    const mp = S.MAPS[r.map];
    d.innerHTML = `<div><b>${esc(r.name)}</b><small>${mp.icon} ${esc(mp.name)} · ${esc((S.MODES[r.mode] || S.MODES.solo).name)} · ${r.n}/${r.max} người · #${r.id}</small></div>`;
    const b = document.createElement('button'); b.className = 'btn small'; b.textContent = r.state === 'lobby' ? 'Vào' : 'Đang đấu'; b.disabled = r.state !== 'lobby' || r.n >= r.max;
    b.onclick = () => send({ t: 'join', room: r.id, profile });
    d.appendChild(b); el.appendChild(d);
  });
}
function renderLobby() {
  const r = room; if (!r) return;
  const mp = S.MAPS[r.map], host = r.host === net.id;
  $('lb-boss').style.display = S.BOSS_BY_MAP[r.map] ? '' : 'none';
  $('lb-title').textContent = r.name; $('lb-sub').textContent = `Mã phòng #${r.id} · ${r.players.length}/${r.max} người`;
  const L = $('lb-players'); L.innerHTML = '';
  const nT = (S.MODES[r.mode] || S.MODES.solo).teams;
  const list = nT ? r.players.slice().sort((a, b) => a.team - b.team) : r.players;
  list.forEach((p) => {
    const ra = mp.randomAnime, ou = S.OUTFITS.find((o) => o.id === (ra ? p.roll : p.profile.outfit)) || { icon: '❔', name: mp.pick3 ? 'Chưa chọn' : 'Chưa random', preset: {} };
    const look = ra ? Object.assign({ hairColor: '#555', accent: '#888', gender: 'm' }, ou.preset) : p.profile;
    const d = document.createElement('div'); d.className = 'pl';
    const tc = nT ? teamColor(p.team) : null;
    if (tc) d.style.boxShadow = 'inset 4px 0 0 ' + tc;
    const canSwap = nT && (p.id === net.id || (host && p.bot));
    const tb = nT ? `<button class="tbtn" ${canSwap ? '' : 'disabled'} style="background:${tc}" title="${canSwap ? 'Bấm để đổi đội' : ''}">Đội ${esc(TEAMS[p.team] ? TEAMS[p.team].name : '?')}${canSwap ? ' ⇄' : ''}</button>` : '';
    d.innerHTML = `<span class="av" style="background:${look.hairColor};border-color:${look.accent}">${look.gender === 'f' ? '👧' : '👦'}</span><div><b>${esc(p.name)}</b> ${p.id === r.host ? '👑' : ''}${p.bot ? ' <i class="tag">BOT</i>' : ''}${p.id === net.id ? ' <i class="tag me">Bạn</i>' : ''}<small>${ou.icon} ${esc(ou.name)}${ra ? (p.ready ? ' · ✅ Sẵn sàng' : ' · ⏳ Đang chọn') : ''}</small>${tb}</div>`;
    if (canSwap) d.querySelector('.tbtn').onclick = () => send({ t: 'team', id: p.id === net.id ? 0 : p.id });
    L.appendChild(d);
  });
  $('lb-mode').innerHTML = Object.keys(S.MODES).map((k) => `<option value="${k}" ${k === r.mode ? 'selected' : ''}>${esc(S.MODES[k].name)}</option>`).join('');
  $('lb-mode').disabled = !host;
  $('lb-map').innerHTML = Object.keys(S.MAPS).map((k) => `<option value="${k}" ${k === r.map ? 'selected' : ''}>${S.MAPS[k].icon} ${esc(S.MAPS[k].name)}</option>`).join('');
  $('lb-map').disabled = !host; $('lb-max').value = r.max; $('lb-max').disabled = !host; $('lb-maxv').textContent = r.max;
  $('lb-host').style.display = host ? 'flex' : 'none';
  $('lb-wait').style.display = host ? 'none' : 'block';
  $('btn-start').disabled = r.players.length < 2;
  const roll = mp.randomAnime ? ((r.players.find((p) => p.id === net.id) || {}).roll || '') : '';
  if (roll !== pvRoll) rebuildPreview(roll);
  // random anime: không có nút bắt đầu, đủ người sẵn sàng là vào trận
  $('btn-start').style.display = mp.randomAnime ? 'none' : '';
  $('lb-random').style.display = mp.randomAnime ? 'flex' : 'none';
  if (mp.randomAnime) {
    $('lb-wait').style.display = 'none';
    const me = r.players.find((p) => p.id === net.id) || {}, o = S.OUTFITS.find((x) => x.id === me.roll);
    $('lb-roll').innerHTML = (o ? `<img data-thumb="${o.id}" alt="">${o.icon} ${esc(o.name)}` : '❔ Bạn chưa có nhân vật') + `<small>${r.players.length < 2 ? 'Cần ít nhất 2 người chơi (chủ phòng có thể thêm bot)' : 'Trận bắt đầu khi tất cả người chơi sẵn sàng'}</small>`;
    fillThumbs();
    const off = mp.pick3 ? me.offer || [] : [];
    $('lb-offer').style.display = off.length ? 'grid' : 'none';
    if (off.length) { // võ đài: 3 thẻ nhân vật để chọn
      if (!o) $('lb-roll').innerHTML = '👇 Chọn 1 trong 3 nhân vật<small>' + (r.players.length < 2 ? 'Cần ít nhất 2 người chơi (chủ phòng có thể thêm bot)' : 'Chọn xong bấm Sẵn sàng – trận bắt đầu khi tất cả sẵn sàng') + '</small>';
      $('lb-offer').innerHTML = off.map((id) => { const c = S.OUTFITS.find((x) => x.id === id) || { icon: '❔', name: id }; return `<button type="button" class="ofc${id === me.roll ? ' on' : ''}" data-id="${id}" ${me.ready ? 'disabled' : ''}><img data-thumb="${id}" alt=""><span>${c.icon} ${esc(c.name)}</span><small>${esc(S.SERIES[c.series] || '')}</small></button>`; }).join('');
      $('lb-offer').querySelectorAll('.ofc').forEach((b) => { b.onclick = () => { audio(); send({ t: 'pick', id: b.dataset.id }); }; });
      fillThumbs();
    }
    $('btn-roll').textContent = mp.pick3 ? '🎲 ĐỔI 3 NHÂN VẬT KHÁC' : '🎲 RANDOM NHÂN VẬT';
    $('btn-roll').disabled = !!me.ready; $('btn-ready').disabled = !me.roll;
    $('btn-ready').classList.toggle('on', !!me.ready); $('btn-ready').textContent = me.ready ? '✖ HUỶ SẴN SÀNG' : '✅ SẴN SÀNG';
  }
}
function showMenu(on) {
  document.body.classList.toggle('nomenu', !on);
  $('menubtn').textContent = on ? '✕ Ẩn menu' : '☰ Hiện menu';
}
function setScreen(s) {
  screen = s; showMenu(true); closeBoss();
  $('menu').style.display = s === 'menu' ? 'block' : 'none';
  $('lobby').style.display = s === 'lobby' ? 'flex' : 'none';
  $('hud').style.display = s === 'game' ? 'block' : 'none';
  document.body.classList.toggle('ingame', s === 'game');
  if (s !== 'game') { if (document.pointerLockElement) document.exitPointerLock(); $('pause').style.display = 'none'; $('result').style.display = 'none'; }
  if (s === 'lobby') renderLobby();
  if (s === 'menu') { send({ t: 'list' }); if (pvRoll) rebuildPreview(); }
}
function wireMenu() {
  document.querySelectorAll('.tabs button').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
      document.querySelectorAll('.tab').forEach((t) => (t.style.display = t.id === 'tab-' + b.dataset.tab ? 'block' : 'none'));
    };
  });
  $('maxp').oninput = (e) => { $('maxpv').textContent = e.target.value; $('botn').max = Math.max(1, e.target.value - 1); if (+$('botn').value > +$('botn').max) $('botn').value = $('botn').max; $('botnv').textContent = $('botn').value; };
  $('botn').oninput = (e) => { $('botnv').textContent = e.target.value; };
  const nm = () => $('roomname').value.trim() || ('Phòng của ' + profile.name);
  $('modesel').innerHTML = Object.keys(S.MODES).map((k) => `<option value="${k}">${esc(S.MODES[k].name)}</option>`).join('');
  $('btn-create').onclick = () => { audio(); send({ t: 'create', name: nm(), map: sel.map, mode: $('modesel').value, max: +$('maxp').value, profile }); };
  $('btn-quick').onclick = () => { audio(); send({ t: 'create', name: nm(), map: sel.map, mode: $('modesel').value, max: Math.max(2, +$('maxp').value), profile, quick: true, bots: +$('botn').value }); };
  $('btn-join').onclick = () => { const c = $('joincode').value.trim(); if (c) send({ t: 'join', room: c, profile }); };
  $('btn-refresh').onclick = () => send({ t: 'list' });
  $('btn-hall').onclick = $('lb-hall').onclick = () => { audio(); openHall(); };
  $('hall-close').onclick = closeHall;
  $('hall').onclick = (e) => { if (e.target === $('hall')) closeHall(); };
  document.querySelectorAll('#hall-tabs button').forEach((b) => { b.onclick = () => { hallView.tab = b.dataset.h; renderHall(); }; });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && hallView.open) closeHall(); });
  $('pv-atk1').onclick = () => { pFighter.playAttack('fist'); };
  $('pv-block').onclick = () => { pvState.block = !pvState.block; $('pv-block').classList.toggle('on', pvState.block); };
  $('pv-run').onclick = () => { pvState.run = !pvState.run; $('pv-run').classList.toggle('on', pvState.run); };
  $('btn-leave').onclick = () => send({ t: 'leave' });
  $('demo-exit').onclick = (e) => { e.stopPropagation(); send({ t: 'leave' }); };
  $('btn-addbot').onclick = () => send({ t: 'addbot' });
  $('btn-roll').onclick = () => { audio(); send({ t: 'roll' }); };
  $('btn-ready').onclick = () => { audio(); send({ t: 'ready' }); };
  $('btn-rmbot').onclick = () => send({ t: 'rmbot' });
  $('btn-start').onclick = () => { audio(); send({ t: 'start' }); };
  $('lb-map').onchange = (e) => send({ t: 'cfg', map: e.target.value });
  $('lb-mode').onchange = (e) => send({ t: 'cfg', mode: e.target.value });
  $('lb-max').oninput = (e) => { $('lb-maxv').textContent = e.target.value; };
  $('lb-max').onchange = (e) => send({ t: 'cfg', max: +e.target.value });
  $('btn-resume').onclick = () => { if (touch.on) $('pause').style.display = 'none'; else canvas.requestPointerLock(); };
  $('btn-quit').onclick = () => send({ t: 'leave' });
  $('menubtn').onclick = () => showMenu(document.body.classList.contains('nomenu'));
  $('ofind').addEventListener('input', () => {
    filterOutfits();
    // đang cuộn xuống dưới thì kéo danh sách kết quả lên ngay dưới ô tìm
    const gap = $('ofindbar').getBoundingClientRect().bottom - ($('outfits').offsetParent ? $('outfits').getBoundingClientRect().top : 0);
    if (gap > 0) $('tab-char').scrollTop -= gap + 30;
  });
  $('ofind').addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('ofind').value = ''; filterOutfits(); } });
  $('ofold').onclick = () => { const all = Object.keys(S.SERIES); if (closedSeries.size >= all.length) closedSeries.clear(); else all.forEach((k) => closedSeries.add(k)); saveClosed(); filterOutfits(); };
  $('ofind-x').onclick = () => { $('ofind').value = ''; filterOutfits(); $('ofind').focus(); };
  // xoay nhân vật bằng chuột / vuốt ở menu
  canvas.addEventListener('pointerdown', (e) => { if (screen !== 'game') { pvState.drag = true; pvState.lx = e.clientX; } });
  addEventListener('pointerup', () => { pvState.drag = false; });
  addEventListener('pointercancel', () => { pvState.drag = false; });
  addEventListener('pointermove', (e) => { if (pvState.drag) { pvState.yaw += (e.clientX - pvState.lx) * 0.01; pvState.lx = e.clientX; } });
}

/* ============================================================ GAME */
let game = null;
const keys = {}, mouse = { l: false, r: false };
let camYaw = 0, camElev = 0.28;
const view = { fp: false, aim: 0 }; // góc nhìn thứ nhất (phím O) + mức ngắm (0..1)
// phím P: khoảng cách camera góc nhìn thứ ba – Gần / Xa / Xa hơn (lưu lại cho lần sau)
const CAM_DIST = [{ name: 'Gần', k: 1 }, { name: 'Xa', k: 1.6 }, { name: 'Xa hơn', k: 2.3 }];
view.dl = (() => { try { const v = +localStorage.getItem('ab_camd'); return v >= 0 && v < CAM_DIST.length ? v : 0; } catch (e) { return 0; } })();
view.dk = CAM_DIST[view.dl].k;
function cycleCamDist() {
  view.dl = (view.dl + 1) % CAM_DIST.length; if (view.fp) view.fp = false;
  try { localStorage.setItem('ab_camd', String(view.dl)); } catch (e) {}
  flashHint('🎥 Góc nhìn: ' + CAM_DIST[view.dl].name + '  (P để đổi)');
}
function flashHint(t) { // dòng chữ ngắn giữa trên màn hình, tự mờ dần
  let el = document.getElementById('flashHint');
  if (!el) { el = document.createElement('div'); el.id = 'flashHint'; el.style.cssText = 'position:fixed;top:96px;left:50%;transform:translateX(-50%);padding:5px 14px;border-radius:8px;background:rgba(0,0,0,.6);color:#fff;font:600 14px system-ui;pointer-events:none;z-index:20;transition:opacity .4s;opacity:0'; document.body.appendChild(el); }
  el.textContent = t; el.style.opacity = '1'; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; }, 1300);
}
const tmpV = new THREE.Vector3();

function startGame(m) {
  exitGame();
  const scene = new THREE.Scene();
  const mapObj = buildMap(scene, m.map);
  const cam = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, gfx.dist);
  game = {
    scene, cam, mapObj, map: S.genMap(m.map), mapId: m.map, players: new Map(), mobs: new Map(), drops: new Map(), veh: new Map(), projs: new Map(), mode: m.mode || 'solo', fxs: [], parts: [], timers: [], t: 0,
    demo: !!m.demo, bossDemo: m.bdemo || '', cdEnd: performance.now() + (m.demo ? 0 : 3500), lastCount: m.demo ? 0 : 4, over: false, shake: 0, specId: 0, lastSend: 0, flash: 0, dmgEls: [], skills: [null, null], ammo: [0, 0], emptyT: 0, nearDrop: null,
    L: { spCd: 0, rCd: 0, beerCd: 0, rush: null, buffT: 0, x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, yaw: 0, grounded: true, cd: 0, dashCd: 0, dashT: 0, dvx: 0, dvz: 0, stunT: 0, swapT: 0, slot: 0, aimT: 0, blocking: false, broken: false, sp: 0, skCd: [0, 0], speedT: 0, invisT: 0, godT: 0, veh: 0, aiming: false, chargeT: 0 },
  };
  game.kda = new Map(); $('kdatab').style.display = 'none'; renderKda();
  $('tags').innerHTML = ''; $('killfeed').innerHTML = ''; $('bossbar').style.display = 'none'; $('bossst').style.display = 'none'; $('hint').style.display = 'none'; $('ult').classList.remove('show');
  game.pk = new Map();
  for (const k of (m.pk || [])) addPk(k);
  for (const p of m.players) addPlayer(p);
  for (const mb of (m.mobs || [])) addMob(mb);
  for (const v of (m.veh || [])) addVeh(v);
  cam.fov = 66; cam.updateProjectionMatrix(); view.aim = 0;
  const me = game.players.get(net.id);
  if (me) { Object.assign(game.L, { x: me.x, z: me.z, yaw: me.yaw }); camYaw = me.yaw; camElev = 0.3; }
  game.me = me;
  $('slsp').dataset.k = '?';
  setScreen('game'); onResize(); updateHud();
  $('result').style.display = 'none'; $('pause').style.display = 'none';
  $('click2play').style.display = touch.on ? 'none' : 'block';
  $('c2pline').innerHTML = game.map.aram ? '❄️ <b>ARAM</b>: phá 2 trụ phụ rồi trụ chính đối phương · nhặt 3 <b style="color:#c08aff">rương lõi</b> để chọn 1 lõi (phím 1/2/3) · về tế đàn để hồi máu' : '<b style="color:#7ad8ff">Rương xanh tím</b> = chỉ số · <b style="color:#ff6a6a">rương đỏ</b> = kỹ năng';
  setupDemo(); applyGfx(); zombieStart(game); heroStart(game);
}
function addPlayer(p) {
  const f = new Fighter(p.profile);
  game.scene.add(f.group);
  const team = p.team === undefined ? -1 : p.team, tc = teamColor(team);
  const tag = document.createElement('div'); tag.className = 'ptag';
  tag.innerHTML = `<span ${tc ? `style="color:${tc}"` : ''}>${tc ? '◆ ' : ''}${esc(p.name)}</span><div class="hb"><i></i></div><div class="pb"></div>`; $('tags').appendChild(tag);
  if (tc) f.ring.material = new THREE.MeshBasicMaterial({ color: tc, transparent: true, opacity: 0.85 });
  if (p.id === net.id) tag.style.display = 'none'; // không hiện tên của chính mình
  const o = { id: p.id, name: p.name, profile: p.profile, bot: p.bot, team, fighter: f, x: p.x, y: 0, z: p.z, yaw: p.yaw, tx: p.x, ty: 0, tz: p.z, tyaw: p.yaw, sp: 0, flags: 2, slot: 0, hp: p.mh || C.HP, mh: p.mh || C.HP, sh: C.SHIELD, alive: true, tag, veh: 0, st: { hp: 0, atk: 0, spd: 0, def: 0 } };
  f.group.position.set(o.x, 0, o.z); f.group.rotation.y = o.yaw;
  game.players.set(p.id, o);
  return o;
}
function addPk(k) {
  const obj = makePickup(k.k); obj.position.set(k.x, 0, k.z); game.scene.add(obj);
  game.pk.set(k.id, { ...k, on: true, obj });
}
const ent = (id) => game.players.get(id) || game.mobs.get(id);

/* ---------- quái: xác sống + boss ---------- */
function addAura(f, color, op = 0.12) {
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 2.2, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }));
  aura.position.y = 1.1; f.group.add(aura); f.aura = aura;
}
// khỉ: tai, vòng kim cô, đuôi (dùng cho Tôn Ngộ Không và phân thân)
function decorateMonkey(f, scale) {
  f.group.scale.setScalar(0.88 * scale);
  for (const s of [-1, 1]) put(f.headC, M(G.sph(0.09, 10, 8), '#e8c090', { outline: true }), s * 0.29, 0.02, -0.03).scale.set(0.6, 1, 1);
  put(f.headC, M(G.tor(0.272, 0.026, 24), '#ffd24a', { emissive: '#8a6a10', outline: false }), 0, 0.1, 0, Math.PI / 2 - 0.15);
  const curve = new THREE.CatmullRomCurve3([[0, 0, -0.15], [0, -0.25, -0.45], [0, 0.0, -0.75], [0, 0.45, -0.8], [0.05, 0.7, -0.55]].map((p) => new THREE.Vector3(...p)));
  f.body.add(M(new THREE.TubeGeometry(curve, 20, 0.04, 8), '#c8862a', { outline: true, ot: 1.15 }));
}
function decorateBoss(f, bt) {
  const BI = BS[bt] || BS.demon;
  f.ring.material = new THREE.MeshBasicMaterial({ color: BI.color, transparent: true, opacity: 0.8 });
  if (bt === 'warrior') { // tóc vàng dựng + hào quang vàng
    f.group.scale.setScalar(0.88 * 1.8); addAura(f, '#ffe14d', 0.16);
  } else if (bt === 'thuan') { // cao ráo: kéo dài người, hơi gầy
    f.group.scale.set(1.66, 1.96, 1.66); addAura(f, '#ff3a4a', 0.07);
  } else if (bt === 'wukong') {
    decorateMonkey(f, 1.8); addAura(f, '#ffb030', 0.1);
  } else if (bt === 'bay') { // Anh Bảy: cao lớn, vai rộng
    f.group.scale.set(1.78, 1.92, 1.78); addAura(f, '#e0203a', 0.07);
  } else if (bt === 'ksante') { // K'Sante: to lớn, khiên Ntofo cả hai tay, hào quang ngọc lam
    f.group.scale.set(1.86, 1.74, 1.86); addAura(f, '#3ae0c0', 0.1); // người bè ngang, đô con
    f.lShield = buildWeapon('ntofo'); f.L.hand.add(f.lShield);
  } else if (bt === 'emiu') { // Kẻ Hủy Diệt Giấc Mơ: dáng cao (kéo dài người), hào quang hồng nhạt
    f.group.scale.set(1.6, 1.86, 1.6); addAura(f, '#ff8ac0', 0.08);
  } else if (bt === 'thanos') { // Thanos: khổng lồ, vai ngang, hào quang tím
    f.group.scale.set(2.05, 2.12, 2.05); addAura(f, '#a06ad8', 0.09);
  } else if (bt === 'tusena') { // Tú Sena: cao ráo, hào quang hồng neon
    f.group.scale.set(1.72, 1.9, 1.72); addAura(f, '#ff3ac8', 0.07);
  } else if (bt === 'aiboss') { // Chủ Nhiệm AI: robot cao lớn, hào quang xanh điện
    f.group.scale.set(1.75, 1.9, 1.75); addAura(f, '#3ae8ff', 0.08);
  } else if (bt === 'xeno') { // Dị Chủng X: cao, gầy, khom người, hào quang axit xanh lá
    f.group.scale.set(1.7, 1.85, 1.7); addAura(f, '#9aff3a', 0.08);
  } else if (bt === 'gojo') { // Gojo: cao ráo, hào quang xanh trắng nhạt
    f.group.scale.set(1.62, 1.92, 1.62); addAura(f, '#bfe8ff', 0.07);
  } else { // Quỷ Vương: sừng quỷ + hào quang đỏ
    f.group.scale.setScalar(0.88 * 2.1);
    for (const s of [-1, 1]) {
      const h = put(f.headC, M(G.cone(0.07, 0.34, 8), '#1e1018', { outline: true }), s * 0.17, 0.26, 0.02, 0, 0, -s * 0.45);
      put(h, M(G.cone(0.035, 0.12, 6), '#ff3a2a', { emissive: '#c01010', outline: false }), 0, 0.2, 0);
    }
    addAura(f, '#ff2a2a');
  }
}
// K'Sante Khô máu: 2 khiên Ntofo thành 2 lưỡi đao vàng, hào quang đỏ thẫm, to hơn
function ksanteArms(o) { // vũ khí 2 tay theo dạng: Tất tay → đao cong, Khô máu → đao vàng, thường → khiên Ntofo
  const f = o.fighter, key = o.allout ? 'ksallblade' : o.khomau ? 'ntofoblade' : 'ntofo';
  if (f.wobj && f.wobj.parent) f.wobj.parent.remove(f.wobj);
  if (f.lShield && f.lShield.parent) f.lShield.parent.remove(f.lShield);
  f.wobj = buildWeapon(key); f.R.hand.add(f.wobj);
  f.lShield = buildWeapon(key); f.L.hand.add(f.lShield);
}
function ksanteBlades(o) {
  const f = o.fighter; if (o.khomau) return; o.khomau = true;
  ksanteArms(o);
  f.group.scale.multiplyScalar(1.08);
  if (f.aura) { f.aura.material.color.set('#c0101a'); f.aura.material.opacity = 0.3; }
}
// 5 anh em của Độ Mixi (trang phục riêng, người chơi không chọn được)
const MIXI_NPC = { ranbo: ['mixiranbo', 'short', '#17141a', '#d9a888'], 'Nhím': ['mixinhim', 'spiky', '#17141a', '#f0c8a8'], Ben: ['mixiben', 'undercut', '#2b2220', '#f2d0b4'], 'Lê Khôi': ['mixikhoi', 'wolf', '#6b3e26', '#eabc9c'], 'Khó Tránh': ['mixikho', 'short', '#0f0e13', '#c98c6a'] };
const TITAN_LOOKS = [['#5a3a22', '#e8b890'], ['#1a1512', '#d9a47a'], ['#8a5a2a', '#f0c8a0'], ['#2a1a10', '#c88a60'], ['#b0703a', '#e8b890']];
const TITAN_PROFILE = (sw) => { const [hc, sk] = TITAN_LOOKS[(+sw || 0) % TITAN_LOOKS.length]; return { ...S.cleanProfile({ name: 'Titan', gender: 'm', hair: 'short', hairColor: hc, skin: sk, eye: '#1a8a4a' }), bossLook: 'erentitan' }; };
const MIXI_PROFILE = (n) => { const [look, hair, hairColor, skin] = MIXI_NPC[n] || MIXI_NPC.ranbo; return { ...S.cleanProfile({ name: n, gender: 'm', hair, hairColor, skin, eye: '#2a1812' }), bossLook: look }; };
function addMob(m) {
  const ex = game.mobs.get(m.id); if (ex) { ex.hp = m.hp; ex.max = m.max; return ex; } // gói cập nhật chỉ số (Titan triệu hồi)
  const boss = m.k === 'boss', clone = m.k === 'clone', sec = m.k === 'sec', dancer = m.k === 'dancer', bt = m.bt || 'demon';
  const zk = isZombieMob(m) ? zombieModel(m) : null;
  let f, sh = null;
  if (zk) f = zk.f;
  else if (m.k === 'shadow') { sh = shadowMob(m); f = sh.f; } // đội quân bóng tối của Sung Jin-Woo
  else if (boss && (bt === 'firedragon' || bt === 'icedragon')) f = new Dragon(bt === 'icedragon' ? 'ice' : 'fire');
  else if (boss) { f = new Fighter(BOSS_PROFILES()[bt] || BOSS_PROFILE); decorateBoss(f, bt); }
  else if (clone && m.sw === 'mk' && game.players.get(m.o)) f = new Fighter(game.players.get(m.o).profile); // Ngộ Không Z: phân thân y hệt chủ
  else if (clone) { f = new Fighter(WUKONG_PROFILE); decorateMonkey(f, 1.15); }
  else if (sec) { f = new Fighter(SEC_PROFILE(m.sw)); const b = f.baseScale; f.group.scale.set(b, b * 1.03, b); } // thư ký: dáng cao, chân dài (chân đã kéo dài trong trang phục)
  else if (dancer) { f = new Fighter(DANCER_PROFILE(m.sw)); const b = f.baseScale; f.group.scale.set(b, b * 1.03, b); }
  else if (m.k === 'mixi') f = new Fighter(MIXI_PROFILE(m.sw));
  else if (m.k === 'bear') f = new Bear();
  else if (m.k === 'blackdog') f = new Hound();
  else if (m.k === 'titan') { f = new Fighter(TITAN_PROFILE(m.sw)); f.group.scale.multiplyScalar(3.2 + ((+m.sw || 0) % 3) * 0.25); }
  else if (m.k === 'flesh') { const own = game.players.get(m.o); f = new Fighter(own ? own.baseProfile || own.profile : ZOMBIE_PROFILE); fleshify(f); } // phân thân máu thịt của Muzan
  else if (m.k === 'decoy') { const own = game.players.get(m.o); f = new Fighter(own ? own.profile : ZOMBIE_PROFILE); }
  else if (m.k === 'tower') f = makeTower(m.tm, m.sw);
  else if (m.k === 'aminion') { f = new Fighter(MINION_PROFILE(m.tm)); f.group.scale.multiplyScalar(0.82); }
  else if (m.k === 'soulw') { f = new Fighter({ ...ZOMBIE_PROFILE, name: 'Chiến binh linh hồn', skin: '#cbb8ff', hair: 'short', hairColor: '#8a6aff', eye: '#ffffff', accent: '#5a3ab8', weapons: ['hadessword', 'fist', 'fist'] }); ghostify(f, '#8a6aff'); }
  else { f = new Fighter(ZOMBIE_PROFILE); f.idleVec = ZOMBIE_IDLE; }
  f.group.position.set(m.x, 0, m.z);
  game.scene.add(f.group);
  let tag = null;
  if (!boss) {
    const own = game.players.get(m.o);
    tag = document.createElement('div'); tag.className = 'ptag zom';
    tag.innerHTML = m.k === 'flesh' ? `<span style="color:#ff5a6a">🩸 Phân thân${own ? ' · ' + esc(own.name) : ''}</span><div class="hb"><i></i></div>` : m.k === 'titan' ? `<span style="color:#ffb060">🗿 Titan${own ? ' · ' + esc(own.name) : ''}</span><div class="hb"><i></i></div>` : m.k === 'bear' ? `<span style="color:#cfc8bc">🐻 Gấu xám${own ? ' · ' + esc(own.name) : ''}</span><div class="hb"><i></i></div>` : m.k === 'mixi' ? `<span style="color:#ff5a64">🎮 ${esc(m.sw)}</span><div class="hb"><i></i></div>` : m.k === 'decoy' ? `<span>${own ? esc(own.name) : '???'}</span><div class="hb"><i></i></div>` : sec ? '<span style="color:#ff8ac0">💼 Thư ký</span><div class="hb"><i></i></div>' : dancer ? '<span style="color:#ff3ac8">💃 Vũ công</span><div class="hb"><i></i></div>' : clone ? '<span style="color:#ffcc33">🐒 Phân thân</span><div class="hb"><i></i></div>' : `<span>🧟 ${own ? esc(own.name) : 'Xác sống'}</span><div class="hb"><i></i></div>`; $('tags').appendChild(tag);
    if (m.k === 'tower' || m.k === 'aminion') { const tc = teamColor(m.tm) || '#fff', mine = game.me && game.me.team === m.tm; tag.innerHTML = `<span style="color:${tc}">${m.k === 'tower' ? (m.sw === 'main' ? '🏰 Trụ chính' : '🗼 Trụ phụ') : '🪖 Lính'}${mine ? ' (đội bạn)' : ''}</span><div class="hb"><i></i></div>`; }
    if (m.sw === 'mk') { summonSmoke(m.x, m.z, 1.8); burst(m.x, 1.2, m.z, '#ffcc33', 16, 4, 0.6, 0.1, 2); }
    else if (m.k === 'decoy') crowFx(m.x, 0, m.z, 6);
    else if (m.k === 'shadow') {}
    else if (m.k === 'tower') {}
    else if (m.k === 'aminion') burst(m.x, 1, m.z, teamColor(m.tm) || '#fff', 10, 3, 0.5, 0.12, -1);
    else if (m.k === 'bear') { summonSmoke(m.x, m.z, 2.4); f.playAnim('roar', 0.9); }
    else if (m.k === 'titan') { for (let i = 0; i < 3; i++) bolt(m.x + (Math.random() - 0.5) * 3, m.z + (Math.random() - 0.5) * 3, '#ffd23a'); summonSmoke(m.x, m.z, 4); groundRing(m.x, 0, m.z, '#ffd23a', 7, 0.7); f.playAnim('roar', 1.0); if (Math.hypot(m.x - game.L.x, m.z - game.L.z) < 60) { game.shake = Math.max(game.shake, 0.5); sfx.roar(); } }
    else if (dancer) { burst(m.x, 1, m.z, '#ff3ac8', 18, 4, 0.8, 0.16, -1); burst(m.x, 1.4, m.z, '#ffd23a', 12, 3, 0.7, 0.12, 0); f.playAnim('dance', 1.2); }
    else if (sec) { burst(m.x, 1, m.z, '#ff8ac0', 18, 4, 0.8, 0.16, -1); burst(m.x, 1.2, m.z, '#ffffff', 10, 3, 0.6, 0.12, 0); }
    else if (clone) { burst(m.x, 1, m.z, '#ffffff', 18, 4, 0.8, 0.2, -1); burst(m.x, 1, m.z, '#ffcc33', 10, 4, 0.6, 0.12, 0); }
    else if (m.k === 'blackdog') { burst(m.x, 0.8, m.z, '#120818', 34, 5, 1.0, 0.24, -1.2); burst(m.x, 1, m.z, '#8a5aff', 18, 5, 0.6, 0.14, 0); groundRing(m.x, 0, m.z, '#8a5aff', 2.6, 0.6); f.playAnim('roar', 0.8); if (Math.hypot(m.x - game.L.x, m.z - game.L.z) < 50) { spName(m.x, 3.2, m.z, m.sw === 'gyokuW' || m.sw === 'gyokuB' ? { name: 'Ngọc Khuyển', icon: '🐺', c: '#8aa0ff' } : { name: 'Thần khuyển đen', icon: '🐕‍⬛', c: '#b08aff' }); sfx.roar(); } }
    else if (m.k === 'flesh') { burst(m.x, 1, m.z, '#b0101c', 26, 5, 0.7, 0.16, 6); burst(m.x, 0.6, m.z, '#f0e6d0', 10, 4, 0.5, 0.12, 4); groundRing(m.x, 0, m.z, '#d81e3a', 1.8, 0.5); f.playAnim('raise', 0.5); }
    else if (m.k === 'soulw') { burst(m.x, 1, m.z, '#b898ff', 22, 5, 0.8, 0.16, 2); burst(m.x, 0.4, m.z, '#14001e', 12, 4, 0.6, 0.14, 4); groundRing(m.x, 0, m.z, '#9a6aff', 2.4, 0.5); f.playAnim('roar', 0.6); }
    else { burst(m.x, 0.3, m.z, '#5a9a4a', 14, 5, 0.7, 0.14, 6); burst(m.x, 0.3, m.z, '#3a2a1a', 8, 4, 0.6, 0.12, 6); }
  }
  if (zk && tag) tag.innerHTML = zk.tag + '<div class="hb"><i></i></div>';
  if (tag && (zk || m.k === 'zombie')) tag.classList.add('zred'); // thanh máu zombie màu đỏ
  if (boss) $('bossname').textContent = BS[bt].icon + ' ' + BS[bt].name.toUpperCase();
  if (boss && m.km) later(0, () => { const ob = game.mobs.get(m.id); if (ob) ksanteBlades(ob); }); // vào giữa trận: boss đã Khô máu
  const o = { id: m.id, k: m.k, bt, mob: true, owner: m.o, name: boss ? BS[bt].name : m.k === 'titan' ? 'Titan' : m.k === 'bear' ? 'Gấu xám' : clone ? 'Phân thân' : sec ? 'Thư ký' : dancer ? 'Vũ công' : m.k === 'mixi' ? m.sw : 'Xác sống', fighter: f, x: m.x, y: 0, z: m.z, yaw: 0, tx: m.x, ty: 0, tz: m.z, tyaw: 0, sp: 0, flags: 2, hp: m.hp, max: m.max, alive: true, tag, removeAt: 0 };
  if (m.k === 'blackdog') { const ow = game.players.get(m.o), gy = m.sw === 'gyokuW' || m.sw === 'gyokuB', nm = gy ? 'Ngọc Khuyển' : 'Thần khuyển đen'; o.name = nm; o.tagH = 1.9; if (tag) tag.innerHTML = '<span style="color:' + (gy ? '#8aa0ff' : '#b08aff') + '">' + (gy ? '🐺 ' : '🐕‍⬛ ') + nm + (ow ? ' · ' + esc(ow.name) : '') + '</span><div class="hb"><i></i></div>'; if (m.sw === 'gyokuW') f.group.traverse((q) => { if (q.isMesh && q.material && q.material.color && !q.material.transparent) { q.material = q.material.clone(); q.material.color.lerp(new THREE.Color('#f0f0f4'), 0.85); } }); } // Ngọc Khuyển trắng của Megumi
  if (sh) { const ow = game.players.get(m.o); o.name = sh.name; o.tagH = sh.tagH; if (tag) tag.innerHTML = `<span style="color:${sh.c}">${sh.label}${ow ? ' · ' + esc(ow.name) : ''}</span><div class="hb"><i></i></div>`; }
  if (m.k === 'soulw') { o.name = 'Chiến binh linh hồn'; if (tag) tag.innerHTML = '<span style="color:#b898ff">👻 Chiến binh linh hồn</span><div class="hb"><i></i></div>'; }
  if (m.k === 'titan') o.tagH = f.group.scale.y * 1.9;
  if (m.k === 'tower') { o.tagH = m.sw === 'main' ? 9.4 : 7.6; o.team = m.tm; o.name = m.sw === 'main' ? 'Trụ chính' : 'Trụ phụ'; }
  if (m.k === 'aminion') { o.tagH = 1.9; o.team = m.tm; o.name = 'Lính'; }
  if (boss) Object.assign(o, { atk: m.atk || 0, def: m.def || 0 });
  if (zk) { o.name = zk.name; o.tagH = zk.tagH; }
  game.mobs.set(m.id, o);
  if (boss) game.boss = o;
  return o;
}
function removeMob(o) {
  game.scene.remove(o.fighter.group); if (o.tag) o.tag.remove(); game.mobs.delete(o.id);
}
function onMobDead(m) {
  const g = game, o = g.mobs.get(m.id); if (!o) return;
  o.alive = false; if (o.tag) o.tag.style.display = 'none';
  if (o.k === 'decoy') { crowFx(o.x, 0, o.z, 10); removeMob(o); return; }
  if (m.exp && (o.k === 'bear' || o.k === 'titan' || o.k === 'blackdog')) { summonSmoke(o.x, o.z, 1.8); removeMob(o); return; } // hết giờ: biến mất trong làn khói
  if (m.exp) { burst(o.x, 0.8, o.z, '#6a8a5a', 16, 4, 0.6, 0.14, 2); burst(o.x, 0.8, o.z, '#2a2a2a', 10, 3, 0.6, 0.12, 2); removeMob(o); return; }
  if (o.k === 'tower') { o.fighter.die(); o.removeAt = Infinity; for (let i = 0; i < 4; i++) later(i * 0.15, () => { if (game) { boom(o.x, 1 + i * 1.5, o.z, 2.5, teamColor(o.team) || '#fff', 0); burst(o.x, 2 + i * 1.5, o.z, '#d8e4f0', 30, 8, 1, 0.25, 6); } }); if (Math.hypot(o.x - g.L.x, o.z - g.L.z) < 60) { sfx.smash(); g.shake = Math.max(g.shake, 0.7); } return; }
  o.fighter.die(); burst(o.x, o.y + 1, o.z, o.k === 'boss' ? (BS[o.bt] || BS.demon).color : o.k === 'clone' ? '#ffcc33' : o.k === 'sec' || o.k === 'dancer' ? '#ff8ac0' : '#b0101c', o.k === 'boss' ? 60 : 16, o.k === 'boss' ? 10 : 6, 1.0, 0.16, 4);
  o.removeAt = o.k === 'boss' ? 0 : g.t + 2.5;
  const by = ent(m.by);
  if (o.k === 'boss') {
    sfx.roar(); g.shake = Math.max(g.shake, 0.6); $('bossbar').style.display = 'none'; $('bossst').style.display = 'none';
    const el = document.createElement('div'); el.className = 'kf boss';
    const BI = BS[o.bt] || BS.demon;
    el.innerHTML = `<b>${by ? esc(by.name) : '???'}</b> ${iconOf(m.w)} <b>${BI.icon} ${esc(BI.name.toUpperCase())}</b>`; $('killfeed').appendChild(el); setTimeout(() => el.remove(), 7000);
    toast(by === g.me ? '🏆 Bạn đã hạ ' + BI.name + '! Nhặt ' + W[BI.drop].icon + ' ' + W[BI.drop].name + ' và rương thần thoại!' : BI.icon + ' ' + BI.name + ' đã bị hạ – chiến lợi phẩm rơi tại chỗ!');
  } else sfx.die();
}

/* ---------- vũ khí nằm dưới đất ---------- */
function addDrop(d) {
  const w = W[d.w]; if (!w) return;
  const g = new THREE.Group(); g.position.set(d.x, 0, d.z);
  const holder = new THREE.Group(); holder.position.y = 0.75; g.add(holder);
  const wm = buildWeapon(d.w); wm.userData.inner.rotation.set(0, 0, Math.PI / 2); wm.userData.inner.position.x = 0.45; holder.add(wm);
  const ring = new THREE.Mesh(G.tor(0.6, 0.04, 24), new THREE.MeshBasicMaterial({ color: w.color })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3, 12, 1, true), new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 1.5; g.add(beam);
  game.scene.add(g);
  const ph = Math.random() * 6;
  game.drops.set(d.id, { ...d, obj: g, update: (t) => { holder.rotation.y = t * 1.6 + ph; holder.position.y = 0.75 + Math.sin(t * 2.5 + ph) * 0.1; ring.scale.setScalar(1 + Math.sin(t * 4 + ph) * 0.08); } });
  burst(d.x, 0.7, d.z, w.color, 8, 3, 0.5, 0.1, 4);
}
function removeDrop(m) {
  const d = game.drops.get(m.id); if (!d) return;
  game.scene.remove(d.obj); game.drops.delete(m.id);
  burst(d.x, 0.7, d.z, W[d.w].color, 10, 4, 0.5, 0.1, 2);
  if (m.by === net.id) sfx.pick();
}
// phím R: xuống xe / mở rương / nhặt vũ khí / lên xe (cái nào gần hơn)
function tryPickup() {
  const g = game, L = g.L; if (!g.me || !g.me.alive) return;
  if (heroTryF()) return; // Viego: nhập xác
  if (L.veh) { send({ t: 'dismount' }); return; }
  if ((g.nearDrop || g.nearChest) && (!g.nearVeh || Math.min(g.nearDropD, g.nearChestD) <= g.nearVehD)) send({ t: 'pickup' });
  else if (g.nearVeh) send({ t: 'mount', id: g.nearVeh.id });
}
function addVeh(v) {
  const obj = buildVehicle(v.k, v.id * 7 + 3); obj.position.set(v.x, 0, v.z); obj.rotation.y = v.yaw; game.scene.add(obj);
  game.veh.set(v.id, { id: v.id, k: v.k, obj, x: v.x, z: v.z, yaw: v.yaw, tx: v.x, tz: v.z, tyaw: v.yaw, rider: v.rider || 0, px: v.x, pz: v.z });
}
const isAlly = (p) => !!(game && game.me && p !== game.me && game.me.team >= 0 && p.team === game.me.team);
function onRide(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  const old = p.veh ? g.veh.get(p.veh) : null;
  if (m.v) {
    const v = g.veh.get(m.v); if (!v) return;
    v.rider = p.id; p.veh = v.id;
    burst(v.x, 0.8, v.z, '#9affc0', 12, 4, 0.5, 0.12, 2);
    if (p === g.me) { const L = g.L; L.veh = v.id; L.x = v.x; L.z = v.z; L.yaw = v.yaw; L.vx = L.vz = 0; L.blocking = false; sfx[v.k === 'horse' || v.k === 'dog' ? 'jump' : 'launch'](); }
  } else {
    if (old) { old.rider = 0; old.tx = old.x; old.tz = old.z; old.tyaw = old.yaw; }
    p.veh = 0;
    if (p === g.me) {
      const L = g.L, r = old ? VEH[old.k].r + 0.6 : 1;
      if (L.veh) { L.x += Math.cos(L.yaw) * r; L.z -= Math.sin(L.yaw) * r; S.resolveCircles(g.map, L, C.PLAYER_R); }
      L.veh = 0; sendState(true);
    }
  }
}
// luồng chưởng Kamehameha
function kameBeam(m) {
  const g = game, len = Math.max(1, m.len);
  const grp = new THREE.Group(); grp.position.set(m.x, m.y + 1.25, m.z); grp.rotation.y = m.yaw;
  const mk = (r, c, o) => { const mt = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18, 1, true), mt); me.rotation.x = Math.PI / 2; me.position.z = len / 2 + 0.5; grp.add(me); return me; };
  const ws = (m.w || 1.3) / 1.3, cc = m.c || '#5ad8ff', ki = m.ki || 0, life = 0.95 + ki * 0.35;
  const core = mk(0.42 * ws, '#f2fdff', 0.95), mid = mk(0.75 * ws, cc, 0.5), out = mk(1.1 * ws, m.c || '#2a6aff', 0.22);
  const ballM = new THREE.MeshBasicMaterial({ color: ki ? '#ffffff' : '#c8f6ff', transparent: true, opacity: 0.9, depthWrite: false });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1 + ki * 0.35 * ws, 16, 12), ballM); ball.position.z = 0.5; grp.add(ball);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(1.3 * Math.max(1, ws * 0.8), 16, 12), new THREE.MeshBasicMaterial({ color: cc, transparent: true, opacity: 0.6, depthWrite: false })); tip.position.z = len + 0.5; grp.add(tip);
  // chưởng khí công: vòng xoắn chạy dọc luồng chưởng + quầng sáng ngoài cùng
  const rings = [];
  if (ki) {
    mk(1.6 * ws, cc, 0.1).material.blending = THREE.AdditiveBlending;
    for (let i = 0; i < 6 + ki * 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.95 * ws, 0.07 * ws, 6, 26), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : cc, transparent: true, opacity: 0.7, depthWrite: false })); r.userData.o = i / (6 + ki * 3); grp.add(r); rings.push(r); }
  }
  if (m.orb) { // Hư Thức: Tử – khối cầu tím khổng lồ lăn dọc luồng chưởng
    const om = new THREE.MeshBasicMaterial({ color: '#d8b0ff', transparent: true, opacity: 0.85, depthWrite: false }), orb = new THREE.Mesh(new THREE.SphereGeometry(ws * 1.9, 20, 14), om);
    const hal = new THREE.Mesh(new THREE.SphereGeometry(ws * 2.7, 20, 14), new THREE.MeshBasicMaterial({ color: cc, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); orb.add(hal); grp.add(orb);
    addFx(new THREE.Group(), life, (u) => { orb.position.z = 0.5 + Math.min(1, u * 2.2) * len; orb.scale.setScalar(1 - Math.max(0, u - 0.6) * 2.2); hal.rotation.y = u * 20; });
  }
  addFx(grp, life, (u) => {
    for (const r of rings) { const z = ((r.userData.o + u * 2.2) % 1) * len + 0.5; r.position.z = z; r.scale.setScalar((1 - u * 0.6) * (0.8 + Math.sin(z) * 0.2)); r.material.opacity = 0.7 * (1 - u); }
    const sc = u < 0.12 ? 0.3 + (u / 0.12) * 0.7 : 1 - Math.max(0, (u - 0.55) / 0.45) * 0.95;
    for (const c of [core, mid, out]) { c.scale.set(sc, 1, sc); c.material.opacity *= u > 0.55 ? 0.92 : 1; }
    ball.scale.setScalar(0.9 * sc + Math.sin(u * 60) * 0.05); tip.scale.setScalar(sc * (1 + Math.sin(u * 50) * 0.1));
    ballM.opacity = 0.9 * sc;
  });
  for (let i = 0; i < 14; i++) { const d = (i / 14) * len; burst(m.x + Math.sin(m.yaw) * d, m.y + 1.25, m.z + Math.cos(m.yaw) * d, i % 2 ? '#7ae8ff' : '#ffffff', 2, 4, 0.5, 0.14, 0); }
  const ex = m.x + Math.sin(m.yaw) * len, ez = m.z + Math.cos(m.yaw) * len;
  burst(ex, m.y + 1.25, ez, cc, 30 + ki * 30, 9 + ki * 3, 0.8, 0.18 + ki * 0.05, 2);
  if (ki) { // nổ lớn ở cuối luồng chưởng + rãnh cháy trên mặt đất
    later(0.12, () => { boom(ex, m.y, ez, 2.2 + ki * 1.2 * ws, cc, 1); groundRing(ex, m.y, ez, '#ffffff', 3 + ki * 2 * ws, 0.7); });
    for (let i = 1; i < len; i += 1.6) burst(m.x + Math.sin(m.yaw) * i, m.y + 0.1, m.z + Math.cos(m.yaw) * i, i % 3 < 1.6 ? '#7a6a5a' : cc, 2, 3 + ki, 0.7, 0.16, 8);
  }
  const d = Math.hypot(m.x - g.L.x, m.z - g.L.z), R = 45 + ki * 15;
  if (d < R) { tone(180 - ki * 30, 0.9 + ki * 0.3, 'sawtooth', (0.12 + ki * 0.03) * (1 - d / R), 300); noise(0.8 + ki * 0.3, (0.25 + ki * 0.08) * (1 - d / R), 700 - ki * 150); g.shake = Math.max(g.shake, (0.5 + ki * 0.3) * (1 - d / R)); }
}

function exitGame() {
  zombieExit(); heroExit();
  if (!game) return;
  if ($('corepanel')) $('corepanel').style.display = 'none';
  game.scene.traverse((o) => { if (o.geometry && o.userData.own) o.geometry.dispose(); });
  $('tags').innerHTML = ''; $('hint').style.display = 'none'; $('bossbar').style.display = 'none'; $('bossst').style.display = 'none'; $('invisfx').style.opacity = 0;
  document.querySelectorAll('.dmg').forEach((e) => e.remove());
  game = null; if (document.pointerLockElement) document.exitPointerLock(); $('demobar').style.display = 'none';
}
function later(sec, fn) { game.timers.push({ t: sec, fn }); }

/* ---------- hiệu ứng ---------- */
const basicMats = new Map();
const bmat = (c, o = 1) => { const k = c + o; if (!basicMats.has(k)) basicMats.set(k, new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o })); return basicMats.get(k); };
const partGeo = new THREE.BoxGeometry(1, 1, 1);
function burst(x, y, z, color, n = 10, speed = 5, life = 0.45, size = 0.12, grav = 10) {
  const pf = gfx.part; if (pf < 1) n = Math.floor(n * pf + Math.random()); // đồ hoạ thấp: ít hạt hơn
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(partGeo, bmat(color)); m.position.set(x, y, z); m.scale.setScalar(size);
    const a = Math.random() * 6.28, e = Math.random() * 1.2 - 0.2, s = speed * (0.4 + Math.random() * 0.8);
    game.scene.add(m);
    game.parts.push({ m, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s + speed * 0.3, vz: Math.sin(a) * Math.cos(e) * s, life, max: life, size, grav });
  }
}
// tóe máu khi trúng đòn: tia máu bắn ra xa người ra đòn, sương máu và vệt máu loang trên mặt đất
const bloodGeo = new THREE.CircleGeometry(1, 14), bloodMats = ['#7a0612', '#a10c1a', '#5a040c'].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
function bloodFx(v, att, dmg) {
  const g = game; if (!v || v.k === 'tower' || !(dmg > 0)) return;
  if (g.t < (v.bloodAt || 0)) return; v.bloodAt = g.t + 0.1; // đòn liên tục không làm đầy màn hình
  const big = v.k === 'boss' ? 2.2 : v.k === 'titan' ? 1.8 : 1, hy = v.y + (v.k === 'boss' ? 2.4 : 1.15) * (v.k === 'titan' ? 1.8 : 1);
  let dx = att ? v.x - att.x : Math.random() - 0.5, dz = att ? v.z - att.z : Math.random() - 0.5; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
  const pf = Math.min(1, gfx.part), n = Math.max(3, Math.round((6 + Math.min(9, dmg / 15)) * big * pf));
  for (let i = 0; i < n; i++) {
    const size = (0.05 + Math.random() * 0.08) * (big > 1 ? 1.5 : 1), m = new THREE.Mesh(partGeo, bmat(i % 3 ? '#b0101c' : '#6a0710')); m.scale.set(size, size * (1 + Math.random() * 1.6), size);
    m.position.set(v.x, hy + (Math.random() - 0.5) * 0.5, v.z); g.scene.add(m);
    const sp = (3 + Math.random() * 6) * big, sd = (Math.random() - 0.5) * 1.5, c = Math.cos(sd), s = Math.sin(sd);
    g.parts.push({ m, vx: (dx * c - dz * s) * sp, vy: 1.5 + Math.random() * 4, vz: (dx * s + dz * c) * sp, life: 0.45 + Math.random() * 0.4, max: 0.7, size, grav: 16 });
  }
  burst(v.x, hy, v.z, '#8a0814', Math.round(5 * big), 2.2, 0.55, 0.2 * big, -1.2); // sương máu bay lơ lửng
  if (v.y < 1 && g.fxs.length < 90) {
    const mat = bloodMats[(Math.random() * 3) | 0], sp = new THREE.Mesh(bloodGeo, mat), r = (0.35 + Math.random() * 0.5) * big;
    sp.rotation.x = -Math.PI / 2; sp.position.set(v.x + dx * (0.6 + Math.random() * 1.3), v.y + 0.035 + Math.random() * 0.01, v.z + dz * (0.6 + Math.random() * 1.3)); sp.scale.set(0.1, 0.1, 0.1);
    addFx(sp, 3.2, (u) => { const k = Math.min(1, u * 14); sp.scale.set(r * k * (1 + Math.random() * 0.02), r * k * 0.8, 1); sp.scale.z = 1; });
  }
}
function addFx(obj, life, fn) { game.scene.add(obj); game.fxs.push({ obj, t: 0, life, fn }); }
function crescent(x, y, z, yaw, color, radius, arcDeg, tilt, life = 0.24, h = 1.15) {
  const arc = arcDeg * DEG;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(radius * 0.4, radius, 30, 1, -Math.PI / 2 - arc / 2, arc), mat); mesh.rotation.x = -Math.PI / 2;
  const tg = new THREE.Group(); tg.rotation.z = tilt; tg.add(mesh);
  const pv = new THREE.Group(); pv.position.set(x, y + h, z); pv.rotation.y = yaw; pv.add(tg);
  addFx(pv, life, (u) => { mat.opacity = 0.85 * (1 - u); pv.scale.setScalar(0.7 + 0.4 * u); });
}
function groundRing(x, y, z, color, radius, life = 0.5) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 32), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y + 0.06, z);
  addFx(mesh, life, (u) => { mesh.scale.setScalar(0.3 + radius * u); mat.opacity = 0.8 * (1 - u); });
}
// nội tại Sylas: vệt xích quét tròn quanh người
function chainWhirl(p, delay) {
  later(delay * 0.5, () => {
    const g = game;
    for (let i = 0; i < 6; i++) later(i * 0.035, () => crescent(p.x, p.y, p.z, i * 1.05, i % 2 ? '#d8d8d8' : '#8a8a8a', 4.4, 110, (i % 2 ? 0.18 : -0.18), 0.28, 0.7 + (i % 3) * 0.3));
    groundRing(p.x, p.y, p.z, '#6ad8ff', 4.5, 0.4); burst(p.x, p.y + 0.9, p.z, '#bfeaff', 26, 9, 0.45, 0.14, 2);
    if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 40) { sfx.swing(); noise(0.3, 0.2, 2400); if (p === g.me) g.shake = Math.max(g.shake, 0.3); }
  });
}
function attackFx(p, wk, sc = 1, mv) {
  if (!game) return;
  heroAttackFx(p, wk, mv); // chém sấm Zenitsu · cú đá lửa xanh Sanji · tốc độ Sandevistan (heroes.js)
  if (p.fighter && p.fighter.atk && p.fighter.atk.kind === 'chainspin') return; // quật xích: đã có hiệu ứng riêng
  if (p.fighter && p.fighter.look !== undefined) lookAttackFx(p, mv);
  if (wk === 'fist' || (W[wk] && W[wk].glove)) impactFx(p, wk);
  const w = W[wk], x = p.x, y = p.y, z = p.z, yaw = p === game.me ? game.L.yaw : p.yaw;
  if (w && w.type === 'melee' && p.buffT > 0 && p.buffK && p.buffK.asura) for (let i = 1; i <= p.buffK.asura; i++) later(i * 0.075, () => { if (!game) return; crescent(p.x, p.y, p.z, yaw + (i - 1.5) * 0.3, i % 2 ? '#3affa0' : '#ff3a4a', w.range + 1.6, 170, (i % 2 ? 1 : -1) * (0.5 + i * 0.3), 0.26, 0.9 + i * 0.3); sfx.swing(); }); // Asura: thêm nhát chém ảo ảnh
  if (p.profile && p.profile.outfit === 'bladecaptain' && w && w.sig) { leviSlash(p, w, mv); return; }
  const fx = Math.sin(yaw), fz = Math.cos(yaw), R = (sc > 1 ? 3.9 : w.range * sc);
  const ak = (w.type === 'melee' && p.fighter && p.fighter.atk && p.fighter.atk.kind) || w.anim; // nhịp combo đang đánh
  switch (ak === 'backslash' || ak === 'slashL' || ak === 'dualslash' ? ak : w.anim === 'dualslash' ? 'slash' : ak === 'chop' || ak === 'sweep' || ak === 'thrust' || ak === 'slash' || ak === 'smash' ? ak : w.anim) {
    case 'backslash': crescent(x, y, z, yaw, w.color, R * 0.95, w.arc, -0.55, 0.24, 1.15 * sc); sfx.swing(); break;
    case 'slashL': crescent(x, y, z, yaw, w.color, R * 0.95, w.arc, -0.6, 0.24, 1.1 * sc); sfx.swing(); break;
    case 'dualslash': for (const t of [0.7, -0.7]) crescent(x, y, z, yaw, w.color, R, w.arc, t, 0.28, 1.2 * sc); burst(x + fx * R * 0.7, y + 1.1, z + fz * R * 0.7, w.color, 10, 5, 0.3, 0.12, 0); sfx.swing(); noise(0.1, 0.15, 2600); break;
    case 'slash': crescent(x, y, z, yaw, w.color, R * 0.95, w.arc, 0.55, 0.24, 1.15 * sc); sfx.swing(); break;
    case 'sweep': crescent(x, y, z, yaw, w.color, R * 0.95, w.arc, 0.0, 0.3, 1.0 * sc); sfx.swing(); break;
    case 'chop': crescent(x, y, z, yaw, w.color, R * 0.95, 110, 1.45, 0.26, 1.15 * sc); sfx.swing(); break;
    case 'thrust': {
      const mat = new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: 0.8 });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, R + 0.4, 8), mat); cone.rotation.x = Math.PI / 2; cone.position.set(0, 0, (R + 0.4) / 2 + 0.3);
      const pv = new THREE.Group(); pv.position.set(x, y + 1.2 * sc, z); pv.rotation.y = yaw; pv.add(cone);
      addFx(pv, 0.2, (u) => { mat.opacity = 0.8 * (1 - u); pv.scale.set(1 - u * 0.6, 1 - u * 0.6, 0.6 + u * 0.6); }); sfx.swing(); break;
    }
    case 'smash':
      groundRing(x + fx * R * 0.7, y, z + fz * R * 0.7, sc > 1 ? '#ff5a2a' : w.color, R * 1.1, 0.55);
      burst(x + fx * R * 0.7, y + 0.2, z + fz * R * 0.7, '#cfc3a8', 16, 5 * sc, 0.6, 0.18 * sc);
      sfx.smash(); if (p === game.me || Math.hypot(p.x - game.L.x, p.z - game.L.z) < 12 * sc) game.shake = Math.max(game.shake, 0.35); break;
    case 'shoot': {
      const big = wk === 'rocket' || wk === 'grenade' || wk === 'sniper';
      const f = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.3 : 0.17, 8, 6), bmat(wk === 'laser' ? '#ffb0ff' : '#fff0a0'));
      f.position.set(x + fx * 1.0, y + 1.3, z + fz * 1.0); addFx(f, big ? 0.12 : 0.07, (u) => f.scale.setScalar(1 - u * 0.6));
      if (wk === 'rocket' || wk === 'grenade') { sfx.launch(); burst(x - fx * 0.6, y + 1.3, z - fz * 0.6, '#cfcfcf', 10, 3, 0.6, 0.16, -1); }
      else if (wk === 'laser') sfx.laser(); else if (wk === 'sniper') sfx.sniper(); else sfx.shot();
      break;
    }
    case 'bow': sfx.bow(); break;
    case 'throw': sfx.swing(); break;
  }
  if (w.sig) sigFx(p, w, x, y, z, yaw, R);
}
// vệt chém năng lượng (cộng sáng) dùng cho vũ khí đặc trưng
function glowArc(x, y, z, yaw, color, radius, arcDeg, tilt, life, h, inner = 0.55, op = 0.9) {
  const arc = arcDeg * DEG;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(radius * inner, radius, 36, 1, -Math.PI / 2 - arc / 2, arc), mat); mesh.rotation.x = -Math.PI / 2;
  const tg = new THREE.Group(); tg.rotation.z = tilt; tg.add(mesh);
  const pv = new THREE.Group(); pv.position.set(x, y + h, z); pv.rotation.y = yaw; pv.add(tg);
  addFx(pv, life, (u) => { mat.opacity = op * (1 - u * u); pv.scale.setScalar(0.75 + 0.45 * u); });
}
// đòn đánh thường của nhân vật nguyên tác: màu riêng từng nhân vật [màu chính, màu phụ, kiểu hiệu ứng thêm]
//  ki: khí công · bolt: sét · fire: lửa · water: nước xoáy · haki: bá khí đen đỏ · dark: hắc ảnh · petal: cánh hoa · wind: gió · void: vô hạn · beast: quái thú
const SIG_LOOK = {
  scout: ['#cfe4ff', '#5a8aff', 'wind'], bladecaptain: ['#e8f4ff', '#3a6aff', 'wind'],
  orangegi: ['#5ad8ff', '#ffe96a', 'ki'], catgod: ['#b04aff', '#ffd0ff', 'void'], 
  prince: ['#ffe96a', '#b45aff', 'ki'], 
  strawhat: ['#ff3a3a', '#8a0a20', 'haki'], threeblade: ['#7affb0', '#b04aff', 'wind'], cook: ['#ff7a1a', '#ffe14d', 'fire'],
  foxninja: ['#ff9a2a', '#5ab8ff', 'wind'], avenger: ['#8a7aff', '#bfe8ff', 'bolt'], crowcloak: ['#d0101a', '#6a0a2a', 'dark'], copyninja: ['#7ae8ff', '#ffffff', 'bolt'],
  waterblade: ['#4ab8ff', '#ff8a2a', 'water'], thunder: ['#ffe84a', '#ffffff', 'bolt'], flamepillar: ['#ff5a10', '#ffc02a', 'fire'], soundpillar: ['#d84aff', '#ffd27a', 'wind'],
  quanvu: ['#3ae0a0', '#ff4a2a', 'wind'], ichigo: ['#5ad0ff', '#ff2a3a', 'dark'], saitama: ['#ffe27a', '#ffffff', 'wind'], deku: ['#7aff6a', '#eaffd8', 'bolt'], jotaro: ['#b48aff', '#ffd24a', 'wind'],
  satoru: ['#7ab8ff', '#b05aff', 'void'], muzan: ['#d81e3a', '#f0e6d0', 'dark'], muzandemon: ['#d81e3a', '#f0e6d0', 'dark'], david: ['#5affb0', '#ff4ad8', 'bolt'], davidskel: ['#ff7a2a', '#ffb02a', 'fire'], yuta: ['#b04aff', '#5ac8ff', 'void'], ekko: ['#3ee8c8', '#ffffff', 'wind'], monkeyking: ['#ffcc33', '#fff4c0', 'wind'], chaukungfu: ['#ffe6a0', '#ffffff', 'wind'], lucius: ['#7ad8ff', '#ffffff', 'wind'], zeus: ['#ffe27a', '#7ad8ff', 'bolt'], hades: ['#8a5aff', '#14001e', 'dark'], qinshi: ['#ffcc55', '#ff4a5a', 'wind'], yangjian: ['#dfe8ff', '#ffd24a', 'wind'],
};
function sigExtra(kind, x, y, z, c, c2, fx, fz, R) {
  const tx = x + fx * R * 0.8, tz = z + fz * R * 0.8;
  if (kind === 'bolt') { for (let i = 0; i < 2; i++) zigzag3(tx + (Math.random() - 0.5) * 1.5, y + 2.2, tz + (Math.random() - 0.5) * 1.5, tx + (Math.random() - 0.5) * 1.8, y + 0.4, tz + (Math.random() - 0.5) * 1.8, i ? '#ffffff' : c); }
  else if (kind === 'fire') { for (let i = 0; i < 14; i++) burst(tx + (Math.random() - 0.5) * R, y + 0.5 + Math.random(), tz + (Math.random() - 0.5) * R, i % 3 ? c : c2, 1, 2, 0.55, 0.2, -6); }
  else if (kind === 'water') { groundRing(tx, y, tz, c, R * 0.8, 0.45); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; burst(tx + Math.sin(a) * R * 0.5, y + 1.1 + Math.cos(a) * 0.5, tz + Math.cos(a) * R * 0.5, i % 2 ? c : '#e8f8ff', 1, 2.5, 0.45, 0.14, 4); } }
  else if (kind === 'haki') { for (let i = 0; i < 2; i++) zigzag3(tx, y + 1.2, tz, tx + (Math.random() - 0.5) * 3, y + 0.3 + Math.random() * 2, tz + (Math.random() - 0.5) * 3, i ? c : '#200008'); }
  else if (kind === 'dark') { for (let i = 0; i < 12; i++) burst(tx + (Math.random() - 0.5) * 1.5, y + 0.6 + Math.random() * 1.2, tz + (Math.random() - 0.5) * 1.5, i % 2 ? c2 : c, 1, 1.5, 0.6, 0.2, -2); }
  else if (kind === 'petal') { for (let i = 0; i < 12; i++) burst(tx, y + 1.2, tz, i % 3 ? c : c2, 1, 4, 0.7, 0.1, 3); }
  else if (kind === 'wind') { for (let i = 0; i < 10; i++) burst(tx + (Math.random() - 0.5) * R, y + 0.6 + Math.random() * 1.2, tz + (Math.random() - 0.5) * R, '#ffffff', 1, 5, 0.3, 0.07, 0); }
  else if (kind === 'ki') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); addFx(m, 0.25, (u) => { m.position.set(tx, y + 1.25, tz); m.scale.setScalar(0.4 + u * 2); m.material.opacity = 0.8 * (1 - u); }); }
  else if (kind === 'void') { for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28; burst(tx + Math.sin(a) * 1.2, y + 1.2 + Math.cos(a) * 0.8, tz + Math.cos(a) * 1.2, i % 2 ? c : c2, 1, -3, 0.35, 0.12, 0); } }
  else if (kind === 'beast') { groundRing(tx, y, tz, c2, R * 0.7, 0.35); burst(tx, y + 0.2, tz, '#8a8070', 12, 5, 0.6, 0.18, 8); for (let i = 0; i < 8; i++) burst(tx, y + 1.2, tz, i % 2 ? c : c2, 1, 6, 0.35, 0.12, 0); }
}
function sigFx(p, w, x, y, z, yaw, R) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), near = p === game.me || Math.hypot(p.x - game.L.x, p.z - game.L.z) < 14;
  const tilt = w.anim === 'sweep' ? 0 : w.anim === 'chop' ? 1.45 : 0.55;
  const LK = (!w.heavy && p.profile && SIG_LOOK[p.profile.outfit]) || null, c = LK ? LK[0] : w.color, c2 = LK ? LK[1] : w.color;
  const add = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  if (w.glove) { // nắm đấm: chớp sáng ở nắm tay, 2 vòng sóng xung kích 2 màu, luồng khí lao về phía trước
    const at = [x + fx * 1.5, y + 1.25, z + fz * 1.5];
    for (let k = 0; k < 2; k++) {
      const mat = add(k ? c2 : c, 0.9), ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, k ? 0.05 : 0.09, 8, 28), mat); ring.rotation.y = yaw;
      addFx(ring, 0.32 + k * 0.08, (u) => { ring.scale.setScalar(0.5 + u * (2.6 + k)); mat.opacity = 0.9 * (1 - u); ring.position.set(at[0] + fx * u * (1.3 + k), at[1], at[2] + fz * u * (1.3 + k)); });
    }
    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 9), add('#ffffff', 0.95)); addFx(flash, 0.12, (u) => { flash.position.set(...at); flash.scale.setScalar(1 + u * 1.5); flash.material.opacity = 0.95 * (1 - u); });
    const cm = add(c, 0.75), cone = new THREE.Mesh(new THREE.ConeGeometry(0.5, R + 1.4, 12, 1, true), cm); cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0, (R + 1.4) / 2 + 0.6);
    const pv = new THREE.Group(); pv.position.set(x, y + 1.25, z); pv.rotation.y = yaw; pv.add(cone);
    addFx(pv, 0.24, (u) => { cm.opacity = 0.75 * (1 - u); pv.scale.set(1 + u * 0.4, 1 + u * 0.4, 0.6 + u * 0.7); });
    burst(at[0], at[1], at[2], c, 16, 8, 0.4, 0.13, 0); burst(at[0], at[1], at[2], c2, 8, 6, 0.3, 0.1, 0);
    if (LK) sigExtra(LK[2], x, y, z, c, c2, fx, fz, R);
    if (near) game.shake = Math.max(game.shake, p === game.me ? 0.12 : 0.06);
    return;
  }
  if (w.anim === 'thrust') { // kunai, kiếm đâm: 2 vệt sáng dài 2 màu, vòng sáng ở mũi
    for (let k = 0; k < 2; k++) {
      const mat = add(k ? '#ffffff' : c, 0.9), cone = new THREE.Mesh(new THREE.ConeGeometry(k ? 0.1 : 0.28, R + 1.6, 10), mat); cone.rotation.x = Math.PI / 2; cone.position.set(0, 0, (R + 1.6) / 2 + 0.3);
      const pv = new THREE.Group(); pv.position.set(x, y + 1.2, z); pv.rotation.y = yaw; pv.add(cone);
      addFx(pv, 0.26, (u) => { mat.opacity = 0.9 * (1 - u); pv.scale.set(1 - u * 0.5, 1 - u * 0.5, 0.7 + u * 0.7); });
    }
    const tip = [x + fx * (R + 0.8), y + 1.2, z + fz * (R + 0.8)], rm = add(c2, 0.85), ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 24), rm); ring.rotation.y = yaw;
    addFx(ring, 0.3, (u) => { ring.position.set(...tip); ring.scale.setScalar(0.6 + u * 2.4); rm.opacity = 0.85 * (1 - u); });
    burst(tip[0], tip[1], tip[2], c, 14, 7, 0.35, 0.11, 0);
    if (LK) sigExtra(LK[2], x, y, z, c, c2, fx, fz, R);
    return;
  }
  // kiếm / gậy: 3 lớp vệt chém (viền màu chính, lõi trắng, sóng màu phụ rộng), sóng quét đất, tia lửa dọc mép
  const big = 1.3;
  glowArc(x, y, z, yaw, c, R * 1.12 * big, w.arc + 20, tilt, 0.32, 1.15, 0.5, 0.85);
  glowArc(x, y, z, yaw, '#ffffff', R * 0.98 * big, w.arc, tilt, 0.18, 1.15, 0.82, 0.8);
  const n = 9;
  for (let i = 0; i < n; i++) { const a = yaw + ((i / (n - 1)) - 0.5) * w.arc * DEG; burst(x + Math.sin(a) * R, y + 1.15 + (Math.random() - 0.5) * 0.4, z + Math.cos(a) * R, i % 3 ? c : c2, 3, 3, 0.4, 0.1, 2); }
  if (w.heavy) { // Toji: chém tím cực mạnh – thêm vệt thứ 3 rộng, sóng tím quét đất và rung màn hình
    glowArc(x, y, z, yaw, '#5a10c0', R * 1.45, w.arc + 40, tilt, 0.42, 1.1, 0.3, 0.55);
    groundRing(x + fx * R * 0.6, y, z + fz * R * 0.6, c, R * 0.9, 0.35);
    if (near) game.shake = Math.max(game.shake, p === game.me ? 0.18 : 0.1);
    return;
  }
  glowArc(x, y, z, yaw, c2, R * 1.45, w.arc + 40, tilt, 0.42, 1.1, 0.3, 0.5);
  groundRing(x + fx * R * 0.6, y, z + fz * R * 0.6, c, R * 0.9, 0.35);
  if (LK) sigExtra(LK[2], x, y, z, c, c2, fx, fz, R);
  if (near) game.shake = Math.max(game.shake, p === game.me ? 0.14 : 0.08);
}
function dmgText(x, y, z, txt, cls) {
  tmpV.set(x, y, z).project(game.cam);
  if (tmpV.z > 1) return;
  const el = document.createElement('div'); el.className = 'dmg ' + (cls || ''); el.textContent = txt;
  el.style.left = ((tmpV.x * 0.5 + 0.5) * innerWidth) + 'px'; el.style.top = ((-tmpV.y * 0.5 + 0.5) * innerHeight) + 'px';
  document.body.appendChild(el); setTimeout(() => el.remove(), /shout/.test(cls) ? 1700 : 900);
}
// vụ nổ (tên lửa, lựu đạn, cầu lửa, thiên thạch, boss đập đất)
function boom(x, y, z, r, c, ground) {
  const g = game; if (!g) return;
  const col = c || '#ffb040';
  const mat = new THREE.MeshBasicMaterial({ color: '#fff2c0', transparent: true, opacity: 0.9, depthWrite: false });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat); ball.position.set(x, Math.max(0.3, y), z);
  addFx(ball, 0.35, (u) => { ball.scale.setScalar(0.3 + r * (ground ? 0.5 : 0.9) * u); mat.opacity = 0.9 * (1 - u); mat.color.set(u < 0.3 ? '#fff2c0' : col); });
  groundRing(x, 0, z, col, r * 1.2, 0.5);
  burst(x, Math.max(0.3, y), z, col, 22, 8, 0.7, 0.16, 6); burst(x, Math.max(0.3, y), z, '#ffe080', 12, 6, 0.5, 0.12, 4); burst(x, 0.5, z, '#5a5050', 10, 4, 1.0, 0.22, -0.5);
  const d = Math.hypot(x - g.L.x, z - g.L.z);
  if (d < 30) { sfx.boom(Math.max(0.2, 1 - d / 30)); g.shake = Math.max(g.shake, Math.max(0, 0.55 - d / 30)); }
}
function warnDisk(x, z, r, d, color = '#ff2a2a') {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
  const disk = new THREE.Mesh(new THREE.CircleGeometry(1, 36), mat); disk.rotation.x = -Math.PI / 2; disk.position.set(x, 0.07, z);
  addFx(disk, d, (u) => { disk.scale.setScalar(Math.max(0.05, r * u)); mat.opacity = 0.2 + 0.25 * u; });
  const rmat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r, 40), rmat); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.08, z);
  addFx(ring, d, (u) => { rmat.opacity = 0.5 + 0.4 * Math.sin(u * 30); });
}
// vùng cảnh báo hình nón (phun lửa / hơi thở băng)
function sector(x, z, yaw, len, arcDeg, color, life, op = 0.3) {
  const arc = arcDeg * DEG, mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(len, 28, -Math.PI / 2 - arc / 2, arc), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.08;
  const pv = new THREE.Group(); pv.position.set(x, 0, z); pv.rotation.y = yaw; pv.add(mesh);
  addFx(pv, life, (u) => { mat.opacity = op * (0.6 + 0.4 * Math.abs(Math.sin(u * 18))); });
}
function lineWarn(x, z, yaw, len, width, color, life) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.07, len / 2);
  const pv = new THREE.Group(); pv.position.set(x, 0, z); pv.rotation.y = yaw; pv.add(pl);
  addFx(pv, life, (u) => { mat.opacity = 0.2 + 0.25 * Math.abs(Math.sin(u * 20)); });
}
function onUlt(m) {
  const g = game, b = g.mobs.get(m.id); if (!b) return;
  if (!m.all && Math.hypot(b.x - g.L.x, b.z - g.L.z) > 55) return; // búng tay: toàn bản đồ đều thấy
  const BI = BS[b.bt] || BS.demon, el = $('ult');
  el.innerHTML = `<small>${BI.icon} ${esc(BI.name)} tung tuyệt kỹ</small><b>${esc(m.name.toUpperCase())}</b><small>${m.all ? 'Mỗi mục tiêu mất ' + (m.pct || 70) + '% máu HIỆN TẠI' : 'Trúng đòn mất ' + (m.pct || 70) + '% máu – hãy né!'}</small>`;
  el.style.setProperty('--c', BI.color);
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  burst(b.x, b.y + 3, b.z, BI.color, 50, 10, 1.2, 0.22, -2); groundRing(b.x, 0, b.z, BI.color, 9, 1.2);
  sfx.roar(); tone(110, 1.6, 'sawtooth', 0.14, 500); g.shake = Math.max(g.shake, 0.4);
}
// hiệu ứng toàn màn hình (tối dần / loé trắng)
function screenFlash(color, dur, peak = 1) {
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;background:' + color + ';opacity:0;transition:opacity ' + (dur * 0.6) + 's ease-in';
  document.body.appendChild(el); requestAnimationFrame(() => { el.style.opacity = String(peak); });
  setTimeout(() => { el.style.transition = 'opacity ' + (dur * 0.5 + 0.8) + 's ease-out'; el.style.opacity = '0'; }, dur * 1000);
  setTimeout(() => el.remove(), dur * 1000 + (dur * 0.5 + 0.8) * 1000 + 200);
}
// Thanos đấm đất: sóng xung kích 50 m, đá văng khắp nơi, rung màn hình
function groundPunchFx(m) {
  const g = game, b = g.mobs.get(m.id);
  if (b) { b.fighter.playAnim('smash', 0.9); b.fighter.stoneBoost = 1.2; }
  rockSmash(m.x, m.z, { rad: 9 });
  for (let i = 0; i < 6; i++) later(i * 0.1, () => { if (game) groundRing(m.x, 0.1, m.z, i % 2 ? '#ffffff' : m.c, 6 + i * (m.r / 6), 0.9); });
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, d = 6 + Math.random() * (m.r - 6); later(Math.random() * 0.5, () => { if (game) { burst(m.x + Math.sin(a) * d, 0.4, m.z + Math.cos(a) * d, i % 3 ? '#b09a78' : '#d0a0ff', 8, 6, 0.9, 0.3, -2); } }); }
  screenFlash('#ffe9a0', 0.25, 0.7); g.shake = Math.max(g.shake, 1.8); sfx.boom(1.6); tone(45, 1.4, 'sine', 0.3, -20); noise(1.2, 0.4, 300);
}
// búng tay: loé trắng chói lòa toàn bản đồ
function snapFx(m) {
  const g = game, b = g.mobs.get(m.id);
  if (b) { burst(b.x, b.y + 4, b.z, '#ffffff', 80, 14, 1.4, 0.3, -1); b.fighter.stoneBoost = 1.5; }
  screenFlash('#ffffff', 1.6, 1); g.shake = Math.max(g.shake, 1.4);
  sfx.boom(1.8); tone(1200, 0.5, 'sine', 0.15, -900); noise(1.5, 0.35, 900);
  for (let i = 0; i < 8; i++) later(i * 0.12, () => { if (game && b) groundRing(b.x, 0.1, b.z, i % 2 ? '#ffffff' : '#ffd23a', 6 + i * 12, 1.0); });
}
// Thanos ném đại đao đi (sang pha 2): thanh đao xoay tít bay ra rồi cắm xuống đất
function thanosThrowSword(m, b) {
  const g = game;
  if (b) { b.fighter.equip('fist'); b.fighter.playAnim('throw', 0.8); b.fighter.stoneBoost = 2; }
  const sw = buildWeapon('thanosblade'); sw.scale.setScalar(2.05);
  const sx = m.x, sz = m.z, a = (m.yaw || 0) + 0.9, ex = sx + Math.sin(a) * 15, ez = sz + Math.cos(a) * 15;
  addFx(sw, 600, (u) => { // 600 giây: thanh đao nằm lại trên chiến trường
    const s = u * 600, k = Math.min(1, s / 0.8);
    if (k < 1) { sw.position.set(sx + (ex - sx) * k, 2.2 + 5 * (1 - k) + Math.sin(k * Math.PI) * 5, sz + (ez - sz) * k); sw.rotation.set(s * 14, 0.4, 0); }
    else { if (!sw.userData.stuck) { sw.userData.stuck = 1; burst(ex, 0.5, ez, '#d8c8a0', 26, 6, 0.8, 0.22, 6); groundRing(ex, 0.1, ez, '#a06ad8', 6, 0.7); rockSmash(ex, ez, { rad: 3 }); sfx.boom(0.8); g.shake = Math.max(g.shake, 0.6); } sw.position.set(ex, 2.2, ez); sw.rotation.set(0.2, 0.4, 0.45); }
  });
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 90) spName(m.x, 8.4, m.z, { icon: '🗡️', name: 'Thanos vứt bỏ đại đao – chỉ dùng găng tay!', c: m.c });
}
// Lướt đấm: cú đấm giáng xuống cuối cú lao
function tpunchFx(m) {
  const g = game, b = g.mobs.get(m.id), fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
  if (b) { b.fighter.playAnim('smash', 0.5); b.fighter.stoneBoost = 0.8; }
  groundRing(m.x + fx * 3, 0.2, m.z + fz * 3, m.c, m.r, 0.5); groundRing(m.x + fx * 3, 0.5, m.z + fz * 3, '#ffffff', m.r * 0.6, 0.4);
  burst(m.x + fx * 3.2, 1.8, m.z + fz * 3.2, '#ffe9a0', 36, 8, 0.5, 0.22, 0); rockSmash(m.x + fx * 3, m.z + fz * 3, { rad: 3.5 });
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60) { sfx.boom(0.9); g.shake = Math.max(g.shake, 0.8); }
}
// Lướt chém: nhát chém quét cuối cú lao
function tslashFx(m) {
  const g = game, b = g.mobs.get(m.id), fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
  if (b) b.fighter.playAnim('slash', 0.45);
  groundRing(m.x + fx * 2, 0.3, m.z + fz * 2, m.c, m.r, 0.5); groundRing(m.x + fx * 2, 0.6, m.z + fz * 2, '#ffffff', m.r * 0.7, 0.4);
  for (let i = -3; i <= 3; i++) { const a = m.yaw + i * 0.28; burst(m.x + Math.sin(a) * 3.4, 1.6, m.z + Math.cos(a) * 3.4, i % 2 ? '#ffffff' : m.c, 10, 5, 0.4, 0.2, 0); }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60) { sfx.swing(); g.shake = Math.max(g.shake, 0.5); }
}
/* ---------- Tú Sena ---------- */
// đổi trang phục: cởi hoodie, khoác bộ cánh tiên Krixi (on) / mặc lại (off)
function tusenaDj(b, on) {
  const O = b && b.fighter && b.fighter.tsOutfit; if (!O) return;
  for (const x of O.shirt) x.visible = !on;
  for (const x of O.fairy) x.visible = on;
  if (b.fighter.wobj) b.fighter.wobj.visible = !on;
  b.dj = on;
}
// bong bóng thoại bám theo đầu boss
function speechBubble(b, text, life, color) {
  const el = document.createElement('div'); el.textContent = text;
  el.style.cssText = 'position:fixed;z-index:40;pointer-events:none;max-width:320px;padding:8px 12px;border-radius:14px;background:rgba(22,10,34,0.9);color:#fff;font:bold 14px/1.35 sans-serif;text-align:center;transform:translate(-50%,-100%);border:2px solid ' + color + ';box-shadow:0 0 14px ' + color;
  document.body.appendChild(el);
  const v = new THREE.Vector3();
  addFx(new THREE.Group(), life, () => { if (!game || !b.alive) { el.style.display = 'none'; return; } v.set(b.x, b.y + 5.6, b.z).project(game.cam); el.style.display = v.z > 1 ? 'none' : ''; el.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; el.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px'; });
  setTimeout(() => el.remove(), life * 1000 + 100);
}
// nhịp nhạc DJ: trống bass + hi-hat + giai điệu, to nhỏ theo khoảng cách tới boss
function djBeat(times, x, z) {
  for (const [i, at] of times.entries()) later(at, () => {
    if (!game) return; const f = Math.max(0.12, 1 - Math.hypot(x - game.L.x, z - game.L.z) / 70);
    tone(58, 0.14, 'sine', 0.26 * f, -30); if (i % 2) noise(0.04, 0.08 * f, 7000); if (i % 4 === 2) tone([440, 523, 587, 659][(i >> 2) % 4], 0.12, 'square', 0.05 * f);
  });
}
// bàn DJ: 2 mâm đĩa xoay, mixer nút sáng, dải LED đổi màu, 2 loa nhỏ hai bên, bảng tên phía trước
function djDeck() {
  const g = new THREE.Group(), leds = [], discs = [];
  const B = (geo, c, x, y, z, o = {}) => put(g, M(geo, c, { outline: o.ol !== false, emissive: o.e }), x, y, z);
  B(G.box(3.4, 1.3, 1.3), '#141218', 0, 0.65, 0); B(G.box(3.6, 0.1, 1.5), '#2a2632', 0, 1.35, 0);
  for (const x of [-1.05, 1.05]) {
    B(G.box(1.0, 0.1, 1.0), '#22202a', x, 1.45, 0);
    const d = new THREE.Group(); d.position.set(x, 1.53, 0); g.add(d); discs.push(d);
    put(d, M(G.cyl(0.42, 0.42, 0.05, 24), '#0c0c10', { outline: false }), 0, 0, 0); put(d, M(G.cyl(0.14, 0.14, 0.06, 16), '#ff3ac8', { outline: false, emissive: '#c0208a' }), 0, 0.005, 0);
    put(d, M(G.box(0.04, 0.065, 0.3), '#ffffff', { outline: false }), 0, 0.01, 0.2);
  }
  B(G.box(0.8, 0.14, 0.9), '#1a1a22', 0, 1.47, 0);
  for (let i = 0; i < 6; i++) B(G.sph(0.045, 8, 6), i % 2 ? '#3ae8ff' : '#ff3ac8', -0.25 + (i % 3) * 0.25, 1.56, -0.2 + Math.floor(i / 3) * 0.35, { ol: false, e: i % 2 ? '#1aa8c0' : '#c0208a' });
  for (let i = 0; i < 6; i++) { const mt = new THREE.MeshBasicMaterial({ color: '#ff3ac8' }); const s = new THREE.Mesh(G.box(0.5, 0.12, 0.04), mt); s.position.set(-1.35 + i * 0.54, 0.25, 0.67); g.add(s); leds.push(mt); }
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x2 = c.getContext('2d'); x2.fillStyle = '#ff3ac8'; x2.font = 'bold 84px sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText('TÚ SENA DJ', 256, 68);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); sign.position.set(0, 0.75, 0.66); g.add(sign);
  for (const s of [-1, 1]) { B(G.box(0.9, 1.9, 0.9), '#141218', s * 2.4, 0.95, 0); B(G.cyl(0.3, 0.3, 0.05, 18), '#2a2a32', s * 2.4, 1.25, 0.46).rotation.x = Math.PI / 2; B(G.cyl(0.18, 0.18, 0.05, 14), '#2a2a32', s * 2.4, 0.5, 0.46).rotation.x = Math.PI / 2; }
  return { g, leds, discs };
}
// xô nước cầm tay
function waterBucket() {
  const g = new THREE.Group();
  put(g, M(G.cyl(0.24, 0.18, 0.34, 16, true), '#3a7ad0', { outline: true }), 0, 0, 0).material.side = THREE.DoubleSide;
  put(g, M(G.cyl(0.18, 0.18, 0.02, 16), '#3a7ad0', { outline: false }), 0, -0.17, 0);
  put(g, new THREE.Mesh(G.cyl(0.225, 0.225, 0.02, 16), bmat('#8ae0ff', 0.85)), 0, 0.12, 0);
  put(g, M(G.tor(0.24, 0.014, 16, Math.PI), '#d8dce8', { outline: false }), 0, 0.17, 0);
  return g;
}
// Chan đê: làn sóng lớn cuộn tới theo hướng dội, để lại vệt nước
function chandeFx(m) {
  const g = game, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), W = (m.w || 3.2) * 2, dur = 0.85;
  const pv = new THREE.Group(); pv.rotation.y = m.yaw;
  const mat = new THREE.MeshBasicMaterial({ color: m.c, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  const wave = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, W, 20, 1, true, 0, Math.PI), mat); wave.rotation.z = Math.PI / 2; pv.add(wave);
  const fmat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
  const foam = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, W * 1.02, 20, 1, true, Math.PI * 0.05, Math.PI * 0.35), fmat); foam.rotation.z = Math.PI / 2; pv.add(foam);
  addFx(pv, dur, (u) => {
    const d = 1 + u * m.len, s = 0.7 + u * 0.8; pv.position.set(m.x + sx * d, 0, m.z + sz * d); pv.scale.set(1, s, s);
    mat.opacity = 0.75 * (1 - u * u); fmat.opacity = 0.6 * (1 - u);
    for (let i = 0; i < 2; i++) { const o = (Math.random() - 0.5) * W; burst(pv.position.x + sz * o, 1.7 * s, pv.position.z - sx * o, i ? '#ffffff' : '#8ae0ff', 2, 4, 0.5, 0.16, 8); }
  });
  const tm = new THREE.MeshBasicMaterial({ color: '#7ad8ff', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(W, m.len), tm); trail.rotation.x = -Math.PI / 2; trail.position.set(0, 0.06, m.len / 2 + 1);
  const tp = new THREE.Group(); tp.position.set(m.x, 0, m.z); tp.rotation.y = m.yaw; tp.add(trail);
  addFx(tp, 2.2, (u) => { trail.scale.y = Math.min(1, u * 2.6); trail.position.z = (m.len * trail.scale.y) / 2 + 1; tm.opacity = 0.4 * (u < 0.5 ? 1 : (1 - u) * 2); });
  const d0 = Math.hypot(m.x - g.L.x, m.z - g.L.z);
  if (d0 < 60) { noise(1.0, 0.28, 500); tone(140, 0.8, 'sine', 0.12, -60); g.shake = Math.max(g.shake, Math.max(0, 0.5 - d0 / 80)); }
}
// Đánh DJ: nhạc "drop" – sóng âm hồng xanh lan rộng, chữ DROP, nốt nhạc bay
function djDropFx(m) {
  const g = game, b = g.mobs.get(m.id), d0 = Math.hypot(m.x - g.L.x, m.z - g.L.z);
  if (m.n > 0) { // các nhịp sau: sóng âm lan ra, nốt nhạc, rung nhẹ
    if (b) b.fighter.playAnim(m.n % 2 ? 'kame' : 'scream', 0.9);
    groundRing(m.x, 0.15, m.z, m.n % 2 ? '#3ae8ff' : m.c, m.r, 0.6); groundRing(m.x, 0.15, m.z, '#ffffff', m.r * 0.5, 0.5);
    const mat = new THREE.MeshBasicMaterial({ color: m.n % 2 ? '#3ae8ff' : m.c, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 6, 64), mat);
    ring.rotation.x = Math.PI / 2; addFx(ring, 0.7, (u) => { ring.position.set(m.x, 1.4 + u, m.z); ring.scale.setScalar(1 + u * m.r); mat.opacity = 0.7 * (1 - u); });
    for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, r = Math.random() * m.r; dmgText(m.x + Math.sin(a) * r, 1.5 + Math.random() * 3, m.z + Math.cos(a) * r, ['🎵', '🎶', '🔊'][i % 3], 'spn'); }
    if (d0 < m.r) g.shake = Math.max(g.shake, 0.4);
    const f = Math.max(0.15, 1 - d0 / 70); tone(50, 0.5, 'sine', 0.25 * f, -20); noise(0.3, 0.15 * f, 260);
    return;
  }
  if (b) b.fighter.playAnim('scream', 1.4);
  for (let i = 0; i < 6; i++) later(i * 0.1, () => { if (game) groundRing(m.x, 0.15, m.z, i % 2 ? '#3ae8ff' : m.c, m.r * (0.3 + i * 0.14), 0.7); });
  for (let i = 0; i < 3; i++) later(i * 0.18, () => {
    if (!game) return;
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? '#3ae8ff' : m.c, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 64), mat);
    ring.rotation.x = Math.PI / 2; addFx(ring, 0.8, (u) => { ring.position.set(m.x, 1.4 + u, m.z); ring.scale.setScalar(1 + u * m.r); mat.opacity = 0.8 * (1 - u); });
  });
  for (let i = 0; i < 14; i++) later(Math.random() * 1.2, () => { if (!game) return; const a = Math.random() * 6.28, r = Math.random() * m.r; dmgText(m.x + Math.sin(a) * r, 1.5 + Math.random() * 3, m.z + Math.cos(a) * r, ['🎵', '🎶', '🔊'][i % 3], 'spn'); });
  if (d0 < m.r + 30) { dmgText(m.x, 8, m.z, '🔊 DROP!!!', 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', m.c); }
  if (d0 < m.r) { screenFlash('#ff3ac8', 0.2, 0.45); g.shake = Math.max(g.shake, 0.9); }
  const f = Math.max(0.15, 1 - d0 / 70); tone(46, 0.9, 'sine', 0.35 * f, -20); noise(0.6, 0.25 * f, 220); tone(880, 0.35, 'square', 0.07 * f, 440);
  djBeat(Array.from({ length: 19 }, (_, i) => 0.25 + i * 0.25), m.x, m.z); // nhạc chạy tiếp tới hết 5 giây
}
// Donate cho tao: trứng (và đôi khi tên lửa) bay từ chỗ từng nạn nhân về phía Tú Sena, hắn hồi máu
function donateFx(m) {
  const g = game, b = g.mobs.get(m.id); if (!b) return;
  const pts = m.pts || [], fly = 0.55;
  pts.forEach(([x, z], i) => {
    groundRing(x, 0.1, z, m.c, 1.6, 0.5); dmgText(x, 2.6, z, '💸 -10%', 'me');
    const rocket = (i === 0 && pts.length > 1) || Math.random() < 0.15;
    const n = rocket ? 1 : 5;
    for (let k = 0; k < n; k++) {
      const obj = new THREE.Group();
      if (rocket) {
        put(obj, new THREE.Mesh(G.cyl(0.18, 0.18, 1.1, 12), bmat('#d8202a')), 0, 0, 0).rotation.x = Math.PI / 2;
        put(obj, new THREE.Mesh(G.cone(0.18, 0.45, 12), bmat('#f4f4f8')), 0, 0, 0.77).rotation.x = Math.PI / 2;
        for (let j = 0; j < 3; j++) { const a = (j / 3) * 6.28; put(obj, new THREE.Mesh(G.box(0.03, 0.3, 0.3), bmat('#2a2a32')), Math.sin(a) * 0.2, Math.cos(a) * 0.2, -0.45).rotation.z = -a; }
      } else put(obj, new THREE.Mesh(G.sph(0.16, 10, 8), bmat(k % 2 ? '#fff4e0' : '#f2dcc0')), 0, 0, 0).scale.set(1, 1, 1.3);
      const ox = (Math.random() - 0.5) * 1.2, oz = (Math.random() - 0.5) * 1.2, h = 3 + Math.random() * 2, tgt = new THREE.Vector3();
      later(k * 0.07, () => { if (!game) return; addFx(obj, fly, (u) => {
        const ex = b.x, ey = b.y + 3.6, ez = b.z, px = x + ox + (ex - x - ox) * u, pz = z + oz + (ez - z - oz) * u, py = 1.4 + (ey - 1.4) * u + Math.sin(u * Math.PI) * h;
        obj.position.set(px, py, pz);
        if (rocket) { tgt.set(ex, ey, ez); obj.lookAt(tgt); burst(px, py, pz, Math.random() < 0.5 ? '#ffb040' : '#ff5a1a', 1, 1.5, 0.3, 0.14, 0); }
        else obj.rotation.x += 0.3;
      }); });
    }
    if (rocket) later(fly, () => { if (game) boom(b.x, b.y + 3.6, b.z, 1.8, '#ff8a3a', 0); });
  });
  later(fly + 0.05, () => {
    if (!game) return;
    if (m.h > 0) { dmgText(b.x, b.y + 6.2, b.z, '+' + m.h + ' 💸', 'bheal'); burst(b.x, b.y + 3, b.z, '#ffd23a', 40, 6, 0.9, 0.2, -2); }
    for (let i = 0; i < 6; i++) burst(b.x, b.y + 3.4, b.z, i % 2 ? '#fff4e0' : '#ffd23a', 4, 4, 0.6, 0.12, 9); // trứng vỡ tung toé
    if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 60) { tone(1320, 0.08, 'square', 0.07); later(0.08, () => game && tone(1760, 0.22, 'square', 0.07)); }
  });
}
// Một chày: phang gậy bóng chày xuống đất trước mặt – nổ, đá văng, chữ to
function slapFx(m) { // vũ công tát: tiếng "bốp", sao đỏ hồng
  burst(m.x, 1.5, m.z, '#ff6a8a', m.h ? 12 : 4, 3, 0.4, 0.1, 0);
  if (m.h && Math.hypot(m.x - game.L.x, m.z - game.L.z) < 30) { dmgText(m.x, 2.2, m.z, '👋 BỐP!', 'spn shout'); noise(0.07, 0.35, 2600); tone(520, 0.08, 'square', 0.06, -300); }
}
function motchayFx(m) {
  const g = game, b = g.mobs.get(m.id), fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), hx = m.x + fx * 3, hz = m.z + fz * 3;
  if (b) { b.x = b.tx = m.x; b.z = b.tz = m.z; }
  boom(hx, 0.4, hz, 3, m.c, 1); rockSmash(hx, hz, { rad: 3.5 }); groundRing(hx, 0.1, hz, '#ffffff', 4.6, 0.5);
  const d = Math.hypot(m.x - g.L.x, m.z - g.L.z);
  if (d < 70) { dmgText(hx, 6.5, hz, '⚾ MỘT CHÀY!!!', 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', m.c); }
}
function bossSkillFx(m) {
  const g = game, b = g.mobs.get(m.id), c = m.c || '#ff2a2a';
  if (m.k === 'slam') { warnDisk(m.x, m.z, m.r, m.d, c); sfx.roar(); }
  else if (m.k === 'glare') { // mắt đỏ rực dần lên
    sector(m.x, m.z, m.yaw, m.len, m.arc, c, m.d + 0.1); tone(180, m.d, 'sawtooth', 0.1, 900);
    if (b) { b.fighter.playAnim('glare', m.d + 0.7); const eyes = b.fighter.glareEyes || [];
      eyes.forEach((e) => { e.visible = true; });
      for (const e of eyes) { const mat = new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: 0.6, depthWrite: false }); const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 9), mat); const v = new THREE.Vector3(); addFx(orb, m.d, (u) => { e.getWorldPosition(v); orb.position.copy(v); orb.scale.setScalar(0.3 + u * 1.3 + Math.sin(u * 50) * 0.1); }); }
      later(m.d + 0.7, () => eyes.forEach((e) => { e.visible = false; })); }
  } else if (m.k === 'laptop') { if (b) { b.fighter.playAnim('throw', m.d / 0.45); burst(b.x, b.y + 4.2, b.z, '#7ad8ff', 14, 4, 0.5, 0.12, 0); } sfx.swing(); }
  else if (m.k === 'scream') { warnDisk(m.x, m.z, m.r, m.d, c); if (b) b.fighter.playAnim('scream', m.d + 0.9); tone(220, m.d, 'sawtooth', 0.08, 500); }
  else if (m.k === 'meteor') {
    sfx.roar();
    if (b) burst(b.x, 4, b.z, c, 30, 6, 0.8, 0.16, -2);
    for (const [x, z] of m.pts) {
      warnDisk(x, z, m.r, m.d, c);
      const met = new THREE.Group();
      if (m.rod) { met.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 7, 12), bmat('#b8201a'))); for (const yy of [-3.4, 3.4]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.9, 12), bmat('#ffd24a')); cap.position.y = yy; met.add(cap); } met.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 7.6, 12, 1, true), bmat('#fff0a0', 0.28))); }
      else if (m.ice) { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 6), bmat('#e8fbff')); sh.rotation.x = Math.PI; met.add(sh); const gl = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.6, 6), bmat('#7ad8ff', 0.35)); gl.rotation.x = Math.PI; met.add(gl); }
      else { met.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), bmat('#ffb040'))); met.add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), bmat(c, 0.4))); }
      const ox = x + 6, oz = z + 3;
      addFx(met, m.d, (u) => { if (m.rod) met.position.set(x, 30 * (1 - u * u) + 3.8, z); else met.position.set(ox + (x - ox) * u, 26 * (1 - u) + 0.8, oz + (z - oz) * u); });
    }
  } else if (m.k === 'charge') {
    lineWarn(m.x, m.z, m.yaw, m.len, 2.6, m.cloud ? '#ffe9a0' : c, m.d + 0.6); sfx.roar();
    if (m.sl && b) { if (m.sl === 2) b.fighter.playAttack('fist', 'dash'); else b.fighter.playAnim('dashslash', m.d + 0.8); b.fighter.stoneBoost = 0.6; if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 70) spName(b.x, 7.4, b.z, m.sl === 2 ? { icon: '👊', name: 'Lướt đấm', c } : { icon: '🗡️', name: 'Lướt chém', c }); }
    if (m.cloud && b) { // cân đẩu vân: mây vàng dưới chân trong lúc lao
      const cl = new THREE.Group();
      for (let i = 0; i < 5; i++) put(cl, new THREE.Mesh(G.sph(0.55 + (i % 2) * 0.2, 10, 8), bmat('#fff4c0', 0.85)), (i - 2) * 0.5, 0, (i % 2) * 0.3);
      addFx(cl, m.d + 0.7, () => { cl.position.set(b.x, b.y + 0.2, b.z); cl.rotation.y = b.yaw; if (Math.random() < 0.5) burst(b.x, 0.4, b.z, '#ffffff', 1, 1, 0.6, 0.25, -0.5); });
    }
  } else if (m.k === 'breath') {
    sector(m.x, m.z, m.yaw, m.len, m.arc, c, m.d + 0.1); sfx.roar();
  } else if (m.k === 'dive') {
    warnDisk(m.x, m.z, m.r, m.d, c); sfx.roar();
    if (b) burst(b.x, 1, b.z, '#d8d0c0', 26, 7, 0.8, 0.22, 2);
  } else if (m.k === 'beam') {
    lineWarn(m.x, m.z, m.yaw, m.len, (m.w || 1.3) * 2, c, m.d);
    if (b && b.fighter.playAnim) b.fighter.playAnim('kame', m.d + 0.6);
    if (b) { const bm = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false }); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), bm);
      addFx(ball, m.d, (u) => { ball.position.set(b.x + Math.sin(b.yaw) * 1.1, b.y + 1.9, b.z + Math.cos(b.yaw) * 1.1); ball.scale.setScalar(0.3 + u * 1.4 + Math.sin(u * 40) * 0.08); }); }
    tone(260, m.d, 'sine', 0.1, 600);
  } else if (m.k === 'blink') {
    blinkFx(m.x, 0, m.z); blinkFx(m.x2, 0, m.z2); sfx.blink();
    if (b) { b.x = b.tx = m.x2; b.z = b.tz = m.z2; }
    if (m.pn && b) { // Thanos: Đá Không gian – cổng xanh, hiện ra rồi giáng một cú đấm
      b.fighter.playAnim('superpunch', m.d + 0.4); b.fighter.stoneBoost = 1;
      groundRing(m.x, 0.1, m.z, c, 3.5, 0.5); groundRing(m.x2, 0.1, m.z2, c, 3.5, 0.5); burst(m.x, 2.5, m.z, c, 30, 6, 0.6, 0.2, 0); burst(m.x2, 2.5, m.z2, c, 30, 6, 0.6, 0.2, 0);
      if (Math.hypot(m.x2 - g.L.x, m.z2 - g.L.z) < 70) spName(m.x2, 7.6, m.z2, { icon: '🔵', name: 'Dịch chuyển – Đấm', c });
      later(m.d, () => { if (!game || !b.alive) return; const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); boom(b.x + fx * 3, 1.8, b.z + fz * 3, 2.6, c, 0); burst(b.x + fx * 3, 2, b.z + fz * 3, '#ffffff', 30, 9, 0.45, 0.2, 0); if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 50) { sfx.smash(); g.shake = Math.max(g.shake, 0.6); } });
    }
  } else if (m.k === 'shielddash' || m.k === 'pathmaker') {
    lineWarn(m.x, m.z, m.yaw, m.len, m.k === 'pathmaker' ? 3 : 2.2, c, m.d + 0.3);
    if (b && m.k === 'pathmaker') { // gồng: giơ khiên, tấm khiên năng lượng phía trước
      b.fighter.playAnim('kame', m.d + 0.5); sfx.roar();
      const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }), wall = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.4, 20, 1, true, -0.8, 1.6), mat);
      addFx(wall, m.d + 0.35, (u) => { wall.position.set(b.x, b.y + 1.9, b.z); wall.rotation.y = b.yaw; mat.opacity = 0.25 + 0.3 * Math.abs(Math.sin(u * 20)); });
    }
    if (b && m.a > 0) { // giáp vàng bao quanh, vỡ khi hết
      sfx.dash(); const gen = (b.armorGen = (b.armorGen || 0) + 1);
      const mat = new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.3, depthWrite: false }), bub = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 14), mat);
      addFx(bub, m.a, (u) => { bub.visible = b.armorGen === gen && b.alive; bub.position.set(b.x, b.y + 2.4, b.z); mat.opacity = 0.22 + Math.sin(u * 30) * 0.06; });
    }
  } else if (m.k === 'armorbreak') {
    if (b) { b.armorGen = (b.armorGen || 0) + 1; burst(b.x, b.y + 2.4, b.z, '#ffd24a', 30, 7, 0.7, 0.16, 3); sfx.block(); }
  } else if (m.k === 'allout') { // Tất tay: đổi sang bộ áo khoác đỏ đô + găng vàng, cầm 2 đao cong ánh cầu vồng, hào quang đỏ
    if (b) {
      const f = b.fighter, base = f.group.scale.clone(); f.group.scale.multiplyScalar(1.08);
      const km = b.khomau, gen = b.alloutGen = (b.alloutGen || 0) + 1; b.allout = true; ksanteArms(b); f.setMorph('ksallout', true);
      burst(b.x, 1.6, b.z, '#4c525e', 30, 7, 0.9, 0.22, 8); burst(b.x, 1.6, b.z, '#ff6aa8', 16, 6, 0.7, 0.12, 2); // khiên đá vỡ ra lộ đao
      if (f.aura) { f.aura.material.color.set('#ff3a2a'); f.aura.material.opacity = 0.28; }
      burst(b.x, 2.5, b.z, '#ff4a3a', 50, 9, 1.0, 0.18, -1); burst(b.x, 2.5, b.z, '#ffd24a', 30, 7, 0.8, 0.14, 2); sfx.roar();
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 70) spName(b.x, 6.2, b.z, { icon: '⚔️', name: 'TẤT TAY!', c: '#ff4a3a' });
      later(m.d, () => { if (!game || !b.fighter || b.alloutGen !== gen) return; b.allout = false; f.setMorph(null); ksanteArms(b); f.group.scale.copy(base); if (b.khomau && !km) f.group.scale.multiplyScalar(1.08); if (f.aura && !b.khomau) { f.aura.material.color.set('#3ae0c0'); f.aura.material.opacity = 0.1; } });
    }
    g.shake = Math.max(g.shake, 0.4);
  } else if (m.k === 'khomau') { // K'Sante Khô máu: giơ 2 khiên đập xuống đất, đá vỡ tung lộ ra 2 lưỡi đao vàng
    warnDisk(m.x, m.z, m.r, m.d, '#c0101a');
    if (b) {
      const f = b.fighter; f.playAnim('smash', m.d + 0.15); sfx.roar();
      burst(b.x, 2.5, b.z, '#c0101a', 40, 7, 1.0, 0.18, -1);
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 80) spName(b.x, 6.6, b.z, { icon: '🩸', name: 'KHÔ MÁU', c: '#ff2a2a' });
      later(m.d, () => {
        if (!game) return;
        ksanteBlades(b);
        const fx = Math.sin(b.yaw || 0), fz = Math.cos(b.yaw || 0);
        for (const s of [-1, 1]) { const px = m.x + fx * 1.6 + fz * s * 0.9, pz = m.z + fz * 1.6 - fx * s * 0.9; burst(px, 0.4, pz, '#4c525e', 26, 7, 1.0, 0.24, 9); burst(px, 0.4, pz, '#3ae0c0', 12, 5, 0.7, 0.12, 4); burst(px, 0.5, pz, '#ffd24a', 14, 6, 0.6, 0.12, 2); } // đá Ntofo vỡ vụn
        boom(m.x, 0, m.z, m.r, '#ff2a2a', 1); for (let i = 0; i < 3; i++) later(i * 0.1, () => groundRing(m.x, 0, m.z, i % 2 ? '#ffd24a' : '#ff2a2a', m.r * (0.6 + i * 0.25), 0.6));
        sfx.boom(1); sfx.smash(); if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 30) g.shake = Math.max(g.shake, 1);
      });
    }
  } else if (m.k === 'leapslash') { // Kẻ Hủy Diệt Giấc Mơ: nhảy vọt tới mục tiêu (vòng hồng ở chỗ đáp)
    warnDisk(m.x, m.z, m.r, m.d, c);
    if (b) { b.fighter.playAnim('chop', m.d + 0.35); burst(b.x, 0.4, b.z, '#ffb7d0', 24, 6, 0.8, 0.14, 3); burst(b.x, 0.3, b.z, '#ffffff', 10, 4, 0.5, 0.12, 4); }
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50) sfx.jump();
  } else if (m.k === 'leapreset') { // hạ gục mục tiêu: Phi kiếm trảm hồi lại ngay
    if (b) { burst(b.x, 3.5, b.z, '#ff5a9a', 30, 6, 0.9, 0.14, -1); if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 60) spName(b.x, 6, b.z, { icon: '🌸', name: 'HỒI CHIÊU', c: '#ff5a9a' }); }
  } else if (m.k === 'bladespin') { // Kiếm vũ xoay tròn: xoay tít + giáp ảo hồng
    if (b) {
      b.spinT = m.d; sfx.dash(); if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 60) spName(b.x, 6, b.z, { icon: '🌀', name: 'Kiếm vũ xoay tròn', c });
      const gen = (b.armorGen = (b.armorGen || 0) + 1);
      const mat = new THREE.MeshBasicMaterial({ color: '#ffb7d0', transparent: true, opacity: 0.25, depthWrite: false }), bub = new THREE.Mesh(new THREE.SphereGeometry(2.3, 20, 14), mat);
      addFx(bub, m.a || m.d, (u) => { bub.visible = b.armorGen === gen && b.alive && !(b.invisT > 0); bub.position.set(b.x, b.y + 2.6, b.z); mat.opacity = 0.18 + Math.sin(u * 30) * 0.06; });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(m.r || 3.4, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6 })); ring.rotation.x = Math.PI / 2;
      addFx(ring, m.d, (u) => { ring.visible = b.alive && !(b.invisT > 0); ring.position.set(b.x, 1.2, b.z); ring.rotation.z = u * 80; });
    }
  } else if (m.k === 'vanish') { // Ảo ảnh hoa đào: biến mất trong làn cánh hoa
    if (b) { b.invisT = m.d; burst(b.x, 2.5, b.z, '#ffb7d0', 46, 6, 1.1, 0.16, -1); burst(b.x, 2, b.z, '#ffffff', 20, 4, 0.8, 0.12, -1); }
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50) sfx.invis();
  } else if (m.k === 'deathmark') { // Sát kiếm: vùng chém hình quạt đỏ thẫm
    sector(m.x, m.z, m.yaw, m.len, m.arc, c, m.d + 0.1, 0.35);
    if (b) b.fighter.playAnim('slash', m.d + 0.45);
    tone(160, m.d, 'sawtooth', 0.08, 400);
  } else if (m.k === 'firekick') { // vệt đỏ dài xuyên bản đồ + lấy đà sút
    lineWarn(m.x, m.z, m.yaw, m.len, (m.w || 1.8) * 2, c, m.d + 0.15);
    if (b) b.fighter.playAnim('kick', m.d + 0.25); sfx.roar();
  } else if (m.k === 'siu') { warnDisk(m.x, m.z, m.r, m.d, c); if (b) b.fighter.playAnim('stomp', m.d + 0.4); sfx.jump();
  } else if (m.k === 'volley') { if (b) { b.fighter.playAnim('kick', m.d + 0.3); burst(b.x, 1, b.z, '#ffffff', 16, 5, 0.6, 0.14, 2); } sfx.jump();
  } else if (m.k === 'rage') { // truy sát: mắt rực đỏ, hào quang đỏ, vệt lửa khi chạy
    if (b) {
      const f = b.fighter, eyes = f.glareEyes || []; eyes.forEach((e) => { e.visible = true; });
      if (f.aura) { f.aura.material.color.set('#ff2a1a'); f.aura.material.opacity = 0.25; }
      addFx(new THREE.Group(), m.d, () => { if (b.alive && Math.random() < 0.7) burst(b.x, b.y + 0.4, b.z, Math.random() < 0.5 ? '#ff3a1a' : '#ffb020', 2, 2, 0.4, 0.14, 1); });
      later(m.d, () => { eyes.forEach((e) => { e.visible = false; }); if (f.aura) { f.aura.material.color.set('#e0203a'); f.aura.material.opacity = 0.07; } });
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 90) spName(b.x, 6.4, b.z, { icon: '🔥', name: 'TRUY SÁT!', c: '#ff2a2a' });
    }
    sfx.roar(); g.shake = Math.max(g.shake, 0.4);
  } else if (m.k === 'secretaries') {
    burst(m.x, 2, m.z, '#ff8ac0', 34, 6, 0.9, 0.16, -1); burst(m.x, 1, m.z, '#ffffff', 20, 5, 1.0, 0.22, -1); sfx.summon();
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60) spName(m.x, 5.6, m.z, { icon: '📞', name: 'Thư ký đâu!', c: '#ff8ac0' });
  } else if (m.k === 'dancers') { // Tú Sena gọi vũ công
    burst(m.x, 2, m.z, '#ff3ac8', 36, 6, 0.9, 0.16, -1); burst(m.x, 1.5, m.z, '#3ad860', 24, 5, 1.1, 0.14, 3); sfx.summon();
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60) { if (b) speechBubble(b, '💃 Các em lên sân khấu nào!', 2.4, '#ff3ac8'); spName(m.x, 5.6, m.z, { icon: '💃', name: 'Các em lên sân khấu!', c: '#ff3ac8' }); }
  } else if (m.k === 'dance') { // vũ công nhảy múa, tiền bay tứ tung
    if (b) { b.fighter.playAnim('dance', m.d || 2.4); const near = Math.hypot(b.x - g.L.x, b.z - g.L.z) < 30; if (near) dmgText(b.x, 2.6, b.z, '💃 Quẩy lên!', 'spn'); for (let i = 0; i < 6; i++) later(i * 0.38, () => { if (b.alive) burst(b.x, 2.1, b.z, i % 2 ? '#3ad860' : '#ffd23a', 6, 3, 0.9, 0.12, 4); if (near && i % 2 === 0) tone(660 + (i % 3) * 110, 0.12, 'square', 0.04, 0); }); }
  } else if (m.k === 'slap') { if (b) b.fighter.playAnim('punchR', 0.4);
  } else if (m.k === 'secthrow') { if (b) b.fighter.playAnim('throw', 0.5); if (b && Math.hypot(b.x - g.L.x, b.z - g.L.z) < 30) sfx.swing();
  } else if (m.k === 'domain') { // Gojo: Vô Lượng Không Xứ – vòm đen đầy sao khép dần
    warnDisk(m.x, m.z, m.r, m.d, c); if (b) b.fighter.playAnim('kame', m.d + 0.5);
    const near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < m.r + 30;
    if (near) { spName(m.x, 7, m.z, { icon: '🌌', name: 'Bành trướng lãnh địa: Vô Lượng Không Xứ', c }); tone(70, m.d + 0.6, 'sine', 0.16, 40); noise(m.d, 0.08, 300); }
    const mat = new THREE.MeshBasicMaterial({ color: '#05040e', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat); dome.position.set(m.x, 0, m.z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 60), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); rim.rotation.x = Math.PI / 2;
    const stars = new THREE.Group(); for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.4; put(stars, new THREE.Mesh(G.sph(0.012, 4, 3), new THREE.MeshBasicMaterial({ color: i % 4 ? '#ffffff' : '#bfe8ff' })), Math.cos(a) * Math.cos(e) * 0.97, Math.sin(e) * 0.97, Math.sin(a) * Math.cos(e) * 0.97); }
    const grpD = new THREE.Group(); grpD.add(dome, rim, stars);
    addFx(grpD, m.d + 0.9, (u0) => { const u = Math.min(1, u0 * (m.d + 0.9) / m.d); grpD.position.set(m.x, 0, m.z); const R = Math.max(0.5, m.r * u); grpD.scale.set(R, R * 0.8, R); mat.opacity = 0.55 * u * (u0 > 0.9 ? (1 - u0) * 10 : 1); rim.position.y = 0.05; stars.rotation.y = u0 * 3; });
    g.shake = Math.max(g.shake, 0.2);
  } else if (m.k === 'infinity') { // Vô Hạ Hạn: màn chắn trong suốt xanh trắng gợn sóng
    if (b) {
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 60) spName(b.x, 6.5, b.z, { icon: '♾️', name: 'Vô Hạ Hạn', c }); sfx.blink();
      const gen = (b.armorGen = (b.armorGen || 0) + 1);
      const mat = new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }), bub = new THREE.Mesh(new THREE.IcosahedronGeometry(m.r || 3.2, 2), mat);
      const wire = new THREE.Mesh(new THREE.IcosahedronGeometry((m.r || 3.2) * 1.01, 1), new THREE.MeshBasicMaterial({ color: '#7ab8ff', wireframe: true, transparent: true, opacity: 0.35 })); bub.add(wire);
      addFx(bub, m.d, (u) => { bub.visible = b.armorGen === gen && b.alive; bub.position.set(b.x, b.y + 2.4, b.z); bub.rotation.y = u * 6; bub.scale.setScalar(1 + Math.sin(u * 40) * 0.03); mat.opacity = 0.14 + Math.sin(u * 25) * 0.05; });
    }
  } else if (m.k === 'blue') { // Thương: quả cầu xanh hút mọi thứ vào giữa
    warnDisk(m.x, m.z, m.r, m.d, c); if (b) b.fighter.playAnim('shoot', 0.7);
    const near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
    if (near && b) spName(b.x, 6.5, b.z, { icon: '🔵', name: 'Thuật thức thuận chuyển: Thương', c });
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: '#e8f6ff' })), glowM = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }), glowS = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), glowM);
    const orb = new THREE.Group(); orb.add(core, glowS); const life = m.d + m.a + 0.25;
    addFx(orb, life, (u) => { const tt = u * life, on = tt > m.d ? Math.min(1, (tt - m.d) / 0.15) : tt / m.d * 0.4; orb.position.set(m.x, 1.4, m.z); core.scale.setScalar(0.25 + on * 0.35); glowS.scale.setScalar(0.6 + on * 1.4 + Math.sin(tt * 40) * 0.08); glowM.opacity = 0.45 * (u > 0.92 ? (1 - u) * 12 : 1);
      if (tt > m.d && Math.random() < 0.7) { const a = Math.random() * 6.28, d = 2 + Math.random() * (m.r - 2); burst(m.x + Math.sin(a) * d, 0.3 + Math.random() * 2.5, m.z + Math.cos(a) * d, Math.random() < 0.5 ? c : '#9a8a7a', 1, 0.5, 0.35, 0.13, 0); } });
    for (let i = 0; i < 3; i++) later(m.d + i * 0.25, () => groundRing(m.x, 0, m.z, i % 2 ? '#ffffff' : c, m.r * (1 - i * 0.25), 0.4));
    if (near) { tone(90, m.d + m.a, 'sine', 0.14, -40); noise(m.a + 0.3, 0.12, 250); }
  } else if (m.k === 'red') { // Hách: đầu ngón tay tụ quả cầu đỏ
    if (b) { b.fighter.playAnim('shoot', m.d + 0.3); const mt = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }), ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), mt);
      addFx(ball, m.d, (u) => { ball.position.set(b.x + Math.sin(b.yaw) * 1.4, b.y + 2.6, b.z + Math.cos(b.yaw) * 1.4); ball.scale.setScalar(0.2 + u * 1.3 + Math.sin(u * 50) * 0.08); });
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 60) spName(b.x, 6.5, b.z, { icon: '🔴', name: 'Thuật thức đảo chuyển: Hách', c }); }
    tone(420, m.d, 'square', 0.06, -200);
  } else if (m.k === 'purple') { // Hư Thức: Tử – cầu xanh + cầu đỏ hợp nhất thành tím
    lineWarn(m.x, m.z, m.yaw, m.len, (m.w || 2.6) * 2, c, m.d);
    if (b) { b.fighter.playAnim('kame', m.d + 0.6); purpleCharge(b, m.d); if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 70) spName(b.x, 6.8, b.z, { icon: '🟣', name: 'Hư Thức: Tử', c }); }
    tone(200, m.d, 'sawtooth', 0.1, 500);
  } else if (m.k === 'revive') { // Thuật thức đảo chuyển: đứng dậy giữa cột sáng trắng
    if (b) {
      b.alive = true; b.hp = m.hp; b.fighter.revive && b.fighter.revive(); b.fighter.group.visible = true; if (b.bt === 'thanos') b.fighter.stoneBoost = 3;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 22, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      addFx(pillar, m.d + 0.4, (u) => { pillar.position.set(b.x, 11, b.z); pillar.scale.set(1 - u * 0.5, 1, 1 - u * 0.5); pillar.material.opacity = 0.5 * (1 - u); });
      for (let i = 0; i < 6; i++) later(i * 0.25, () => { if (game) { groundRing(b.x, 0, b.z, i % 2 ? '#ffffff' : '#bfe8ff', 3 + i, 0.5); burst(b.x, 2.5, b.z, '#ffffff', 16, 6, 0.8, 0.14, -2); } });
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 80) spName(b.x, 7, b.z, b.bt === 'thanos' ? { icon: '🟣', name: 'Thanos đứng dậy – HỒI SINH!', c: '#ffd23a' } : { icon: '✨', name: 'Thuật thức đảo chuyển – HỒI SINH!', c: '#ffffff' });
      sfx.roar(); tone(330, 1.4, 'sine', 0.12, 660); g.shake = Math.max(g.shake, 0.5);
    }
  } else if (m.k === 'purplelock') { // khoá mục tiêu bắn Tử: vòng tím bám theo người bị chọn
    const o = ent(m.tg); if (!o) return;
    if (b) { b.fighter.playAnim('kame', m.d + 0.6); purpleCharge(b, m.d); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.08, 6, 36), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 })); ring.rotation.x = Math.PI / 2;
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 30, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5 }));
    const lk = new THREE.Group(); lk.add(ring, cross);
    addFx(lk, m.d, (u) => { lk.position.set(o.x, o.y + 0.1, o.z); cross.position.y = 15; ring.scale.setScalar(1.6 - u * 0.9); ring.rotation.z = u * 20; });
    if (o === g.me) { toast('🟣 Gojo khoá mục tiêu vào BẠN – Hư Thức: Tử!'); tone(880, m.d, 'square', 0.07, -400); }
  } else if (m.k === 'groundpunch') { // Thanos: tích lực – đá sức mạnh sáng rực, năng lượng hút vào nắm đấm, vòng vàng 50 m
    warnDisk(m.x, m.z, m.r, m.d, c);
    if (b) {
      b.fighter.playAnim('raise', m.d + 0.3); b.fighter.stoneBoost = m.d + 0.6;
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 90) spName(b.x, 8.2, b.z, { icon: '👊', name: 'Giáng quyền huỷ diệt', c });
      const SC = ['#ffd23a', '#b04aff', '#3a8aff', '#ff2a3a', '#ff8a1a', '#3aff6a'], dur = m.d;
      addFx(new THREE.Group(), dur, (u) => { if (!b.alive) return; for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, d = 5 - u * 3.5; burst(b.x + Math.sin(a) * d, b.y + 2 + Math.random() * 3.4, b.z + Math.cos(a) * d, SC[(Math.random() * 6) | 0], 1, 1.2, 0.5, 0.2, -1); } });
      for (let i = 0; i < 4; i++) later(i * (dur / 4), () => { if (game && b.alive) groundRing(b.x, 0.1, b.z, i % 2 ? '#ffffff' : c, 3 + i * 3, 0.7); });
    }
    tone(70, m.d, 'sawtooth', 0.14, 400); noise(m.d, 0.07, 250); g.shake = Math.max(g.shake, 0.25);
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < m.r + 6) later(Math.max(0, m.d - 0.7), () => { if (game) { spName(g.L.x, 3.6, g.L.z, { icon: '⬆️', name: 'NHẢY LÊN ĐỂ NÉ!', c: '#ffffff' }); tone(880, 0.12, 'square', 0.08); } }); // nhắc nhảy ngay trước khi nắm đấm giáng xuống
  } else if (m.k === 'swordthrow') { thanosThrowSword(m, b);
  } else if (m.k === 'gheal') { // găng tay hồi máu: đá Thời gian/Linh hồn sáng lục, năng lượng xanh dồn vào người
    if (b) {
      b.fighter.playAnim('raise', m.d + 0.3); b.fighter.stoneBoost = m.d + 0.4;
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 90) spName(b.x, 8.2, b.z, { icon: '💚', name: 'Găng tay hồi phục', c });
      addFx(new THREE.Group(), m.d, (u) => { if (!b.alive) return; for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28, d = 4.5 - u * 3.8; burst(b.x + Math.sin(a) * d, b.y + 0.4 + Math.random() * 6, b.z + Math.cos(a) * d, '#6aff9a', 1, 1.6, 0.6, 0.22, -2); } });
      for (let i = 0; i < 3; i++) later(i * (m.d / 3), () => { if (game && b.alive) groundRing(b.x, 0.1, b.z, '#6aff9a', 7 - i * 2, 0.8); });
    }
    tone(330, m.d, 'sine', 0.08, 500);
  } else if (m.k === 'stoneshield') { // Khiên bất bại: bong bóng vàng ánh sáu viên đá
    if (b) {
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 70) spName(b.x, 8.2, b.z, { icon: '🛡️', name: 'Khiên bất bại', c }); sfx.blink(); b.fighter.stoneBoost = 0.7;
      const gen = (b.armorGen = (b.armorGen || 0) + 1), R0 = (m.r || 3.6) * 1.15;
      const mat = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), bub = new THREE.Mesh(new THREE.IcosahedronGeometry(R0, 2), mat);
      const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(R0 * 1.01, 1), new THREE.MeshBasicMaterial({ color: '#ffb020', wireframe: true, transparent: true, opacity: 0.5 })); bub.add(wire);
      const SC = ['#ffd23a', '#b04aff', '#3a8aff', '#ff2a3a', '#ff8a1a', '#3aff6a'], orbs = SC.map((col) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: col })); bub.add(o); return o; });
      addFx(bub, m.d, (u) => { bub.visible = b.armorGen === gen && b.alive; bub.position.set(b.x, b.y + 2.6, b.z); bub.rotation.y = u * 5; orbs.forEach((o, i) => { const a = u * 14 + (i / 6) * 6.28; o.position.set(Math.cos(a) * R0, Math.sin(a * 0.7) * 0.9, Math.sin(a) * R0); }); mat.opacity = 0.16 + Math.sin(u * 30) * 0.05 + (u > 0.85 ? -(u - 0.85) * 0.8 : 0); });
    }
  } else if (m.k === 'snap') { // búng tay: giơ găng lên, sáu viên đá bùng sáng, trời tối dần
    if (b) {
      b.fighter.playAnim('raise', m.d + 0.6); b.fighter.stoneBoost = m.d + 1.5;
      addFx(new THREE.Group(), m.d, (u) => { if (!b.alive) return; const SC = ['#ffd23a', '#b04aff', '#3a8aff', '#ff2a3a', '#ff8a1a', '#3aff6a']; for (let k = 0; k < 4; k++) burst(b.x + (Math.random() - 0.5) * 3, b.y + 4 + Math.random() * 3, b.z + (Math.random() - 0.5) * 3, SC[(Math.random() * 6) | 0], 1, 2 + u * 6, 0.7, 0.22, -1); });
      for (let i = 0; i < 6; i++) later(i * (m.d / 6), () => { if (game && b.alive) groundRing(b.x, 0.1, b.z, ['#ffd23a', '#b04aff', '#3a8aff', '#ff2a3a', '#ff8a1a', '#3aff6a'][i], 3 + i * 2.5, 0.8); });
    }
    screenFlash('#1a0a2a', m.d, 0.55); tone(60, m.d + 0.5, 'sine', 0.2, 300); noise(m.d, 0.08, 200); g.shake = Math.max(g.shake, 0.3);
    toast('🟣 Thanos giơ Găng tay Vô Cực – búng tay!');
  } else if (m.k === 'chande') { // Tú Sena: giơ xô nước qua đầu rồi dội
    lineWarn(m.x, m.z, m.yaw, m.len, (m.w || 3.2) * 2, c, m.d + 0.1);
    if (b) {
      b.fighter.playAnim('raise', m.d + 0.25);
      const bk = waterBucket(); b.fighter.R.hand.add(bk); bk.position.set(0, 0.05, 0.18);
      if (b.fighter.wobj) b.fighter.wobj.visible = false;
      later(m.d + 0.3, () => { if (bk.parent) bk.parent.remove(bk); if (b.fighter.wobj && !b.dj) b.fighter.wobj.visible = true; });
      later(m.d, () => { if (game && b.alive) { b.fighter.playAnim('throw', 0.6); burst(b.x + Math.sin(m.yaw) * 2, b.y + 4, b.z + Math.cos(m.yaw) * 2, '#8ae0ff', 30, 7, 0.6, 0.2, 9); } });
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 70) spName(b.x, 7.4, b.z, { icon: '🪣', name: 'Chan đê', c });
      speechBubble(b, '🪣 Chan đêêêê!!!', m.d + 0.5, c);
    }
    tone(300, m.d, 'triangle', 0.06, 200);
  } else if (m.k === 'djset') { // Tú Sena: bàn DJ trồi lên, thay đồ tiên Krixi, nhạc dồn dần tới lúc "drop"
    warnDisk(m.x, m.z, m.r, m.d, c);
    if (b) {
      tusenaDj(b, true); b.fighter.playAnim('kame', m.d + 0.2);
      const D = djDeck(), yaw = m.yaw, dx = m.x + Math.sin(yaw) * 2.6, dz = m.z + Math.cos(yaw) * 2.6, W = (b.fighter.tsOutfit || {}).wings || [];
      D.g.scale.setScalar(1.5); blinkFx(dx, 0, dz); burst(dx, 1.5, dz, c, 30, 6, 0.8, 0.18, -1);
      addFx(D.g, m.a, (u) => {
        const T = u * m.a; D.g.position.set(dx, Math.min(0, -2.4 + T * 9), dz); D.g.rotation.y = yaw;
        for (const d of D.discs) d.rotation.y += 0.25;
        D.leds.forEach((mt, i) => mt.color.setHSL((T * 0.7 + i * 0.12) % 1, 1, 0.6));
        for (const w of W) w.rotation.y = w.userData.s * (0.35 + Math.sin(T * 12) * 0.35);
        if (Math.random() < 0.3) burst(dx + (Math.random() - 0.5) * 5, 3 + Math.random() * 2, dz + (Math.random() - 0.5) * 5, ['#ff3ac8', '#3ae8ff', '#ffd23a'][(Math.random() * 3) | 0], 1, 2, 0.8, 0.2, -1);
      });
      later(m.a, () => tusenaDj(b, false));
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 80) spName(b.x, 7.6, b.z, { icon: '🎧', name: 'Đánh DJ', c });
      speechBubble(b, '🎧 Lên nhạc anh em ơiiii!', m.a, c);
    }
    djBeat(Array.from({ length: 8 }, (_, i) => m.d * (1 - (1 - i / 8) ** 2)), m.x, m.z); // nhịp dồn nhanh dần
  } else if (m.k === 'donate') { // Tú Sena: xin donate – dang tay, tiền vàng lấp lánh, tiếng "ting ting"
    warnDisk(m.x, m.z, m.r, m.d, c);
    if (b) {
      b.fighter.playAnim('scream', m.d + 0.3);
      speechBubble(b, '💸 Thằng nào có tiền thì donate cho tao, ít thì 5 quả trứng, nhiều thì 1 quả tên lửa!', m.d + 1.2, c);
      if (Math.hypot(b.x - g.L.x, b.z - g.L.z) < 80) spName(b.x, 7.6, b.z, { icon: '💸', name: 'Donate cho tao', c });
      addFx(new THREE.Group(), m.d, () => { if (b.alive && Math.random() < 0.4) burst(b.x + (Math.random() - 0.5) * 3, b.y + 3 + Math.random() * 2, b.z + (Math.random() - 0.5) * 3, '#ffd23a', 1, 2, 0.8, 0.16, -1); });
    }
    for (let i = 0; i < 3; i++) later(i * 0.5, () => { if (game && Math.hypot(m.x - game.L.x, m.z - game.L.z) < 70) { tone(1320, 0.07, 'square', 0.05); later(0.08, () => game && tone(1760, 0.15, 'square', 0.05)); } });
  } else if (m.k === 'motchay') { // Tú Sena: dịch chuyển tới, giơ gậy bóng chày phang xuống
    blinkFx(m.x, 0, m.z); blinkFx(m.x2, 0, m.z2); sfx.blink(); warnDisk(m.x2, m.z2, 4.6, m.d, c);
    if (b) { b.x = b.tx = m.x2; b.z = b.tz = m.z2; b.fighter.playAnim('smash', m.d / 0.6); if (Math.hypot(m.x2 - g.L.x, m.z2 - g.L.z) < 70) spName(m.x2, 7.4, m.z2, { icon: '⚾', name: 'Một chày', c }); }
  } else if (m.k === 'clones') {
    burst(m.x, 1.5, m.z, '#ffcc33', 30, 6, 0.8, 0.15, 0); burst(m.x, 1, m.z, '#ffffff', 24, 5, 1.0, 0.25, -1); sfx.summon();
  }
}
// Gojo (nhân vật chơi): phím 3 Hư thức: Tử – gồng hợp nhất cầu xanh + đỏ rồi bắn xuyên bản đồ · phím 4 Vô lượng không xứ – vòm vô tận khoá cứng 7 giây
function satoruFx(m, p, K, near) {
  const g = game;
  if (!m.r) {
    const d = (K.at || 1000) / 1000; purpleCharge(p, d);
    for (let t = 0.1; t < d; t += 0.09) later(t, () => { if (!game) return; const hp = { x: p.x + Math.sin(m.yaw) * 1.4, y: p.y + 2.6, z: p.z + Math.cos(m.yaw) * 1.4 }, a = Math.random() * 6.28, l = 1 + Math.random() * 1.8; zigzag3(hp.x, hp.y, hp.z, hp.x + Math.cos(a) * l, hp.y + (Math.random() - 0.5) * 2, hp.z + Math.sin(a) * l, Math.random() < 0.5 ? '#b05aff' : '#e0b0ff'); }); // sét tím lúc gồng
    lineWarn(m.x, m.z, m.yaw, g.map.half * 2.2, K.hitR * 2, K.c, d);
    if (near) { tone(200, d, 'sawtooth', 0.1, 500); tone(90, d + 0.6, 'sine', 0.14, -30); }
    later(d, () => { if (!game) return; boom(p.x + Math.sin(m.yaw) * 1.5, p.y + 2.2, p.z + Math.cos(m.yaw) * 1.5, 2.4, '#b05aff', 1); burst(p.x, p.y + 2.2, p.z, '#ffffff', 30, 9, 0.6, 0.2, 0);
      if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 50) { g.shake = Math.max(g.shake, 0.6); noise(0.8, 0.3, 500); } });
    return;
  }
  // Vô lượng không xứ: vòm đen đầy sao mở rộng, giữ nguyên 7 giây rồi tan
  const grow = (K.delay || 600) / 1000, hold = (K.eff.stun || 7000) / 1000, life = grow + hold + 0.6, R = K.rad;
  const mat = new THREE.MeshBasicMaterial({ color: '#05040e', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  const rimM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }), rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 6, 72), rimM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05;
  const stars = new THREE.Group();
  for (let i = 0; i < 110; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.5, rr = 0.6 + Math.random() * 0.38; put(stars, new THREE.Mesh(G.sph(0.008 + Math.random() * 0.01, 4, 3), new THREE.MeshBasicMaterial({ color: i % 5 ? '#ffffff' : i % 2 ? '#bfe8ff' : '#e0b0ff' })), Math.cos(a) * Math.cos(e) * rr, Math.sin(e) * rr, Math.sin(a) * Math.cos(e) * rr); }
  const grp = new THREE.Group(); grp.add(dome, rim, stars);
  addFx(grp, life, (u0) => {
    const tt = u0 * life, u = Math.min(1, tt / grow), fade = tt > grow + hold ? 1 - (tt - grow - hold) / 0.6 : 1;
    grp.position.set(m.x, 0, m.z); const S = Math.max(0.5, R * u); grp.scale.set(S, S * 0.75, S);
    mat.opacity = 0.62 * u * fade; rimM.opacity = 0.9 * fade; stars.rotation.y = tt * 0.25; stars.visible = fade > 0.05;
    if (tt > grow && fade > 0.5 && Math.random() < 0.6) { const a = Math.random() * 6.28, d = Math.random() * R; burst(m.x + Math.sin(a) * d, 0.3 + Math.random() * 4, m.z + Math.cos(a) * d, Math.random() < 0.6 ? '#ffffff' : '#bfe8ff', 1, 0.8, 0.9, 0.08, -0.6); } // dòng thông tin vô tận
  });
  for (let i = 0; i < 3; i++) later(grow + i * 0.2, () => game && groundRing(m.x, 0, m.z, i % 2 ? '#bfe8ff' : '#ffffff', R * (1 - i * 0.2), 0.6));
  const inside = Math.hypot(m.x - g.L.x, m.z - g.L.z) < R + 3;
  if (inside || near) { tone(70, grow + 0.8, 'sine', 0.16, 40); noise(grow, 0.08, 300); later(grow, () => { if (game) { tone(1400, 1.2, 'sine', 0.05, -900); if (inside) g.shake = Math.max(g.shake, 0.4); } }); }
}
// vị trí bàn tay phải (toạ độ thế giới) của nhân vật
const handV = new THREE.Vector3();
function handPos(p) { if (p.fighter && p.fighter.R) { p.fighter.R.hand.getWorldPosition(handV); return handV; } return handV.set(p.x, p.y + 1.2, p.z); }
const addMat = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
// quả cầu xoáy Rasengan: lõi trắng, vỏ xanh, các vòng gió xoay chéo
function rasenganBall(sz = 1) {
  const grp = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(0.17 * sz, 14, 10), addMat('#ffffff', 1)), shell = new THREE.Mesh(new THREE.SphereGeometry(0.32 * sz, 18, 12), addMat('#4aa8ff', 0.55));
  grp.add(core, shell); const spin = new THREE.Group(); grp.add(spin);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3 * sz, 0.018 * sz, 5, 28), addMat(i % 2 ? '#bfeaff' : '#7ac8ff', 0.85)); t.rotation.set(i * 0.8, i * 1.3, 0); spin.add(t); }
  grp.userData.spin = spin; grp.userData.shell = shell; return grp;
}
// phi tiêu gió Rasen shuriken: lõi Rasengan + 4 lưỡi gió trắng mờ xoay tít + vòng gió
function rasenShuriken(sz = 1) {
  const grp = rasenganBall(sz * 1.1), blades = new THREE.Group(); grp.add(blades);
  for (let i = 0; i < 4; i++) {
    const sh = new THREE.Shape(); sh.moveTo(0.2, -0.12); sh.quadraticCurveTo(0.9, -0.25, 1.35, 0.25); sh.quadraticCurveTo(0.8, 0.05, 0.2, 0.14); sh.closePath();
    const b = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), new THREE.MeshBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    b.scale.setScalar(sz); b.rotation.set(-Math.PI / 2, 0, i * Math.PI / 2); blades.add(b);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62 * sz, 0.03 * sz, 5, 40), addMat('#ffffff', 0.7)); ring.rotation.x = Math.PI / 2; blades.add(ring);
  grp.userData.blades = blades; return grp;
}
// Naruto / Sasuke: gồng chiêu trên tay phải
function ninjaFx(m, p, K, near) {
  const g = game;
  if (m.o === 'foxninja' && !m.r) { // Rasengan: quả cầu lớn dần trên tay trong lúc gồng và cả lúc lướt tới
    const d = (K.charge || 500) / 1000, ball = rasenganBall(1.2);
    addFx(ball, d + 0.45, (u) => { const tt = u * (d + 0.45), hp = handPos(p); ball.position.set(hp.x, hp.y + 0.05, hp.z); ball.scale.setScalar(Math.min(1, 0.2 + tt / d * 0.8) * (1 + Math.sin(tt * 50) * 0.05)); ball.userData.spin.rotation.x += 0.5; ball.userData.spin.rotation.y += 0.7;
      if (Math.random() < 0.6) burst(hp.x, hp.y, hp.z, Math.random() < 0.5 ? '#bfeaff' : '#4aa8ff', 1, -2.5, 0.3, 0.07, 0); });
    if (near) { tone(300, d, 'sine', 0.08, 500); noise(d + 0.3, 0.06, 1200); }
  } else if (m.o === 'foxninja') { // Rasen shuriken: giơ tay tụ phi tiêu gió khổng lồ, rít chói tai
    const d = (K.at || 1000) / 1000, sh = rasenShuriken(1.5);
    addFx(sh, d, (u) => { const hp = handPos(p); sh.position.set(hp.x, hp.y + 0.9, hp.z); sh.scale.setScalar(0.25 + u * 0.95); sh.userData.blades.rotation.y += 0.9; sh.userData.spin.rotation.x += 0.6;
      if (Math.random() < 0.8) { const a = Math.random() * 6.28; burst(hp.x + Math.cos(a) * 2, hp.y + 0.9, hp.z + Math.sin(a) * 2, '#ffffff', 1, -6, 0.3, 0.06, 0); } });
    if (near) { tone(900, d + 0.3, 'sawtooth', 0.05, 1600); tone(1800, d + 0.3, 'sine', 0.05, 900); noise(d, 0.1, 5000); }
  } else if (m.o === 'avenger' && !m.r) { // Chidori: sét xanh trắng toé ra từ tay phải, tiếng ngàn chim ríu rít
    const d = (K.charge || 600) / 1000, life = d + 0.4, glow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9), addMat('#bfe8ff', 0.8));
    addFx(glow, life, (u) => {
      const hp = handPos(p); glow.position.copy(hp); glow.scale.setScalar(0.8 + Math.random() * 0.6);
      if (Math.random() < 0.7) { const a = Math.random() * 6.28, e = (Math.random() - 0.3) * 1.5, l = 0.6 + Math.random() * 0.9; zigzag3(hp.x, hp.y, hp.z, hp.x + Math.cos(a) * l, hp.y + e * l * 0.6, hp.z + Math.sin(a) * l, Math.random() < 0.4 ? '#ffffff' : K.c); }
      if (Math.random() < 0.5) burst(hp.x, hp.y, hp.z, '#e8f8ff', 2, 5, 0.2, 0.06, 0);
    });
    if (near) for (let t = 0; t < life; t += 0.045) later(t, () => game && tone(2200 + Math.random() * 1400, 0.04, 'square', 0.035, (Math.random() - 0.5) * 800));
  } else if (m.o === 'avenger') { // Kirin: giơ tay lên trời, mây giông kéo tới
    if (near) { tone(60, 1.4, 'sawtooth', 0.08, 30); noise(1.4, 0.05, 400); }
  }
}
// Kirin: mây giông xoáy đen trên đầu mục tiêu, chớp loé bên trong, rồi rồng sét khổng lồ lao thẳng xuống
// Sasuke E: cánh tay Susanoo tím khổng lồ giáng xuống, để lại ấn phong ấn
function susanooArmFx(x, z, K, d) {
  const g = game, near = Math.hypot(x - g.L.x, z - g.L.z) < 60, P = '#a64aff';
  const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: P, transparent: true, opacity: 0.7, depthWrite: false }), mat2 = new THREE.MeshBasicMaterial({ color: '#e0c0ff', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const fore = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.3, 7, 10), mat); fore.position.y = 4.6; const fist = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), mat); fist.scale.set(1.1, 0.9, 1.2);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 10), mat2); grp.add(fore, fist, glow);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), mat); f.position.set((i - 1.5) * 0.6, -1.1, 0.9); grp.add(f); }
  const tot = d + 0.6;
  addFx(grp, tot, (u) => { const t = u * tot, w = Math.min(1, t / d); grp.position.set(x, 1.6 + 16 * (1 - w * w), z); grp.rotation.y = t * 0.5; mat.opacity = 0.7 * (t > d ? Math.max(0, 1 - (t - d) / 0.6) : Math.min(1, t * 3)); if (Math.random() < 0.5) zigzag3(x + (Math.random() - 0.5) * 3, grp.position.y + Math.random() * 3, z + (Math.random() - 0.5) * 3, x + (Math.random() - 0.5) * 4, grp.position.y - 1, z + (Math.random() - 0.5) * 4, Math.random() < 0.5 ? P : '#ffffff', 0.8); });
  if (near) tone(90, d, 'sawtooth', 0.1, 120);
  later(d, () => {
    if (!game) return;
    rockSmash(x, z, { rad: K.rad }); boom(x, 0, z, K.rad, P, 1);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; zigzag3(x, 1, z, x + Math.sin(a) * K.rad, 0.2, z + Math.cos(a) * K.rad, i % 2 ? '#ffffff' : P, 1); }
    const hold = (K.eff.root || 2000) / 1000, seal = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(K.rad, 0.08, 6, 48), bmat(P, 0.9)), ring2 = new THREE.Mesh(new THREE.TorusGeometry(K.rad * 0.6, 0.06, 6, 36), bmat('#e0c0ff', 0.9)); ring.rotation.x = ring2.rotation.x = Math.PI / 2; seal.add(ring, ring2);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.03, 0.12), bmat(P, 0.9)); b.position.set(Math.sin(a) * K.rad * 0.8, 0, Math.cos(a) * K.rad * 0.8); b.rotation.y = a; seal.add(b); } // ký tự ấn chú
    addFx(seal, hold, (u) => { seal.position.set(x, 0.08, z); seal.rotation.y = u * 4; seal.children.forEach((c) => { if (c.material) c.material.opacity = 0.9 * (u > 0.85 ? (1 - u) / 0.15 : 1); }); if (Math.random() < 0.25) zigzag3(x + (Math.random() - 0.5) * K.rad * 1.5, 0.1, z + (Math.random() - 0.5) * K.rad * 1.5, x + (Math.random() - 0.5) * K.rad * 1.5, 1.2, z + (Math.random() - 0.5) * K.rad * 1.5, P, 0.6); });
    if (near) { g.shake = Math.max(g.shake, 0.7); noise(0.5, 0.35, 3500); tone(70, 0.6, 'square', 0.14, -30); }
  });
}
// Sasuke C: Hỏa độn – luồng lửa thổi từ miệng theo hướng nhìn
function fireBreathFx(m, p, K) {
  const g = game, near = Math.hypot(p.x - g.L.x, p.z - g.L.z) < 50;
  p.fighter.playAnim('kame', 0.4); spName(p.x, p.y + 2.9, p.z, K);
  if (near) { noise(m.dur, 0.12, 900); tone(160, 0.4, 'sawtooth', 0.08, -60); }
  for (let i = 0; i < m.dur * 20; i++) later(0.3 + i * 0.05, () => {
    if (!game || !p.alive) return; const y = p === g.me ? g.L.yaw : p.yaw, fx = Math.sin(y), fz = Math.cos(y);
    if (i % 8 === 0) p.fighter.playAnim('kame', 0.45);
    for (let k = 0; k < 3; k++) { const d = 0.8 + Math.random() * K.len, sp = (Math.random() - 0.5) * K.arc * DEG * (d / K.len), a = y + sp; burst(p.x + Math.sin(a) * d, p.y + 1.55 - d * 0.06, p.z + Math.cos(a) * d, ['#ff3a10', '#ff8a1a', '#ffd23a'][k], 2, 2.5, 0.45, 0.22 + d * 0.03, -2); }
    if (i % 4 === 0) crescent(p.x + fx * 0.5, p.y + 0.4, p.z + fz * 0.5, y, '#ff6a1a', K.len, K.arc, 0, 0.25, 1.2);
  });
}
function kirinFx(x, z, K, d) {
  const g = game, H = 22, cloud = new THREE.Group();
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, r = 2 + Math.random() * 6, q = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 1.6, 10, 7), new THREE.MeshBasicMaterial({ color: i % 3 ? '#1a1c26' : '#2a2e3c', transparent: true, opacity: 0.85, depthWrite: false })); q.position.set(Math.cos(a) * r, Math.random() * 1.2, Math.sin(a) * r); q.scale.y = 0.45; cloud.add(q); }
  const lightM = addMat('#bfe8ff', 0), light = new THREE.Mesh(new THREE.SphereGeometry(6, 14, 8), lightM); light.scale.y = 0.35; cloud.add(light);
  addFx(cloud, d + 0.9, (u) => { const tt = u * (d + 0.9); cloud.position.set(x, H, z); cloud.rotation.y = tt * 0.8; cloud.scale.setScalar(Math.min(1, 0.3 + tt / d)); lightM.opacity = Math.random() < 0.15 ? 0.6 : 0; cloud.children.forEach((c) => c.material !== lightM && (c.material.opacity = 0.85 * (u > 0.85 ? (1 - u) / 0.15 : 1))); });
  later(d - 0.25, () => { // rồng sét lao xuống: đầu rồng (nón + sừng) kéo theo thân sét
    if (!game) return;
    const head = new THREE.Group(); const hm = addMat('#e8f8ff', 0.95);
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 8), hm); jaw.rotation.x = Math.PI; head.add(jaw);
    for (const s of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.25, 2.2, 5), addMat('#bfe8ff', 0.9)); horn.position.set(s * 0.8, 1.2, 0); horn.rotation.z = -s * 0.5; head.add(horn); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), addMat('#ffffff', 1)); eye.position.set(s * 0.5, 0.4, 0.7); head.add(eye); }
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 9), addMat(K.c, 0.4)); head.add(glow);
    addFx(head, 0.3, (u) => { head.position.set(x, H - u * (H - 1.5), z); head.rotation.y += 0.3; });
    for (let i = 0; i < 5; i++) later(i * 0.05, () => game && zigzag3(x + (Math.random() - 0.5) * 1.5, H, z + (Math.random() - 0.5) * 1.5, x + (Math.random() - 0.5) * 0.8, 0.2, z + (Math.random() - 0.5) * 0.8, i % 2 ? '#ffffff' : K.c));
  });
  later(d, () => { // nổ sét
    if (!game) return;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, H, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    addFx(col, 0.5, (u) => { col.position.set(x, H / 2, z); col.scale.set(1 - u * 0.8, 1, 1 - u * 0.8); col.material.opacity = 0.85 * (1 - u); });
    boom(x, 0.2, z, K.rad, K.c, 1); for (let i = 0; i < 3; i++) later(i * 0.12, () => game && groundRing(x, 0, z, i % 2 ? '#ffffff' : K.c, K.rad * (0.6 + i * 0.25), 0.5));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; zigzag3(x, 0.3, z, x + Math.sin(a) * K.rad, 0.2, z + Math.cos(a) * K.rad, i % 2 ? '#ffffff' : K.c); }
    burst(x, 1, z, '#ffffff', 40, 12, 0.6, 0.2, 2);
    const dd = Math.hypot(x - g.L.x, z - g.L.z); if (dd < 50) { noise(0.7, 0.4, 2500); tone(60, 0.8, 'sawtooth', 0.2, -30); g.shake = Math.max(g.shake, dd < 15 ? 0.8 : 0.4); }
  });
}
// Quái vật số 8: biến thân – hơi nóng và đá vụn bùng ra, tia sét xanh chạy quanh người
function titanExitFx(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  p.buffT = 0; p.buffK = null; if (p === g.me) { g.L.buffT = 0; g.L.buffK = null; }
  const big = p.fighter.buffS || 4.6, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
  // thân Titan bốc hơi nước trắng, Eren bật ra từ gáy
  for (let i = 0; i < 8; i++) later(i * 0.07, () => { if (game) burst(m.x + (Math.random() - 0.5) * 3, m.y + Math.random() * big * 1.6, m.z + (Math.random() - 0.5) * 3, '#ffffff', 10, 5, 1.0, 0.45, 3); });
  burst(m.x - fx * 1.2, m.y + big * 1.5, m.z - fz * 1.2, '#ffd23a', 30, 8, 0.7, 0.2, -2);
  groundRing(m.x, m.y, m.z, '#ffffff', 7, 0.7); groundRing(m.x, m.y, m.z, '#ffd23a', 4, 0.6); bolt(m.x - fx * 1.2, m.z - fz * 1.2, '#ffd23a');
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60) { sfx.roar(); g.shake = Math.max(g.shake, 0.5); }
  p.fighter.playAnim('scream', 0.8);
}
function titanBoltFx(m, p, K) {
  const g = game;
  for (let i = 0; i < 4; i++) later(i * 0.1, () => { if (game) bolt(m.x + (i ? (Math.random() - 0.5) * 5 : 0), m.z + (i ? (Math.random() - 0.5) * 5 : 0), i % 2 ? '#fff4b0' : '#ffd23a'); });
  later(0.1, () => { if (game) { groundRing(m.x, 0, m.z, '#ffd23a', K.burst.r, 0.8); rockSmash(m.x, m.z, { rad: K.burst.r }); } });
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 70) { g.shake = Math.max(g.shake, 0.9); sfx.roar(); spName(m.x, m.y + 5, m.z, K); }
}
// biến hình (Eren hoá Titan): nổ khói trắng, sét toả, vòng sóng
function morphBurst(m, K) {
  const g = game;
  burst(m.x, m.y + 1.2, m.z, '#ffffff', 50, 10, 0.9, 0.3, -1); burst(m.x, 0.3, m.z, '#8a8070', 30, 9, 0.8, 0.22, 10);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; zigzag3(m.x, m.y + 1.4, m.z, m.x + Math.sin(a) * 3, m.y + 0.2 + Math.random() * 2.5, m.z + Math.cos(a) * 3, i % 2 ? '#ffffff' : K.c); }
  for (let i = 0; i < 4; i++) later(i * 0.12, () => game && groundRing(m.x, 0, m.z, i % 2 ? '#ffffff' : K.c, K.burst.r * (0.5 + i * 0.18), 0.5));
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 40) { tone(55, 1.1, 'sawtooth', 0.18, -20); noise(0.8, 0.3, 600); g.shake = Math.max(g.shake, 0.6); }
}
// vụ nổ đặc biệt: Rasengan (cầu xoáy xanh nở to) · Rasen shuriken (quả cầu gió trắng với hàng ngàn lưỡi gió)
function bigBoomFx(m) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 40;
  if (m.fx === 'qinpunch') { groundRing(m.x, 0, m.z, '#ffcc55', m.r, 0.35); return; } // Tần Thủy Hoàng Q: nón sóng vẽ ở qinDashFx
  if (m.fx === 'qpalm') { // long chưởng nổ: quả cầu sóng năng lượng vàng toả ra, vòng sáng trên đất
    groundRing(m.x, 0, m.z, '#ffffff', m.r, 0.45); groundRing(m.x, 0, m.z, '#ffcc55', m.r * 1.15, 0.7);
    const sm = addMat('#ffcc55', 0.55), sph = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), sm); sph.position.set(m.x, m.y, m.z);
    addFx(sph, 0.5, (u) => { sph.scale.setScalar(0.4 + u * m.r); sm.opacity = 0.55 * (1 - u); });
    burst(m.x, m.y, m.z, '#ffffff', 20, 9, 0.4, 0.14, 0); burst(m.x, m.y, m.z, '#ffcc55', 30, 10, 0.6, 0.18, 3);
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.25 + m.r * 0.06); }
    return;
  }
  if (m.fx === 'ruyi') { // Ngộ Không E: gậy giáng xuống – đá văng, vết nứt toả tròn, sóng vàng
    rockSmash(m.x, m.z, { rad: m.r });
    for (let i = 0; i < 5; i++) groundCracks(m.x, m.z, i * 1.257 + Math.random() * 0.5, m.r * (0.7 + Math.random() * 0.4));
    groundRing(m.x, 0, m.z, '#ffcc33', m.r, 0.5); groundRing(m.x, 0, m.z, '#ffffff', m.r * 0.6, 0.4);
    burst(m.x, 0.5, m.z, '#ffd75a', 26, 8, 0.6, 0.16, 6);
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.6); }
    return;
  }
  if (m.fx === 'rasengan') {
    const ball = rasenganBall(1);
    addFx(ball, 0.6, (u) => { ball.position.set(m.x, m.y + 0.4, m.z); ball.scale.setScalar(1 + u * m.r * 2.6); ball.userData.spin.rotation.x += 0.4; ball.userData.spin.rotation.z += 0.5; ball.traverse((o) => o.material && (o.material.opacity = Math.min(o.material.opacity, 1 - u))); });
    for (let i = 0; i < 3; i++) later(i * 0.1, () => game && groundRing(m.x, 0, m.z, i % 2 ? '#ffffff' : '#4aa8ff', m.r * (0.6 + i * 0.3), 0.5));
    if (near) { noise(0.5, 0.3, 900); g.shake = Math.max(g.shake, 0.45); }
  } else if (m.fx === 'rasenshuriken') {
    const sphM = new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), sph = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), sphM);
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.02, 2), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.5 })); sph.add(wire);
    addFx(sph, 1.3, (u) => { sph.position.set(m.x, m.y, m.z); const R = m.r * Math.min(1, u * 5); sph.scale.setScalar(Math.max(0.3, R)); sph.rotation.y += 0.25; wire.rotation.x += 0.3; sphM.opacity = 0.45 * (u > 0.7 ? (1 - u) / 0.3 : 1); wire.material.opacity = 0.5 * (u > 0.7 ? (1 - u) / 0.3 : 1);
      if (u < 0.75) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, e = (Math.random() - 0.5) * 2, r = Math.random() * R; burst(m.x + Math.cos(a) * r, Math.max(0.2, m.y + e * r * 0.5), m.z + Math.sin(a) * r, '#ffffff', 1, 9, 0.18, 0.06, 0); } });
    if (near) { noise(1.1, 0.35, 6000); tone(1400, 1.0, 'sawtooth', 0.06, -900); g.shake = Math.max(g.shake, 0.6); }
  }
}
// Gojo: cầu xanh (tay trái) và cầu đỏ (tay phải) xoay quanh rồi hợp nhất thành khối tím
function purpleCharge(b, d) {
  // quả cầu đặc: viền tối + lớp màu đậm + lõi sáng + quầng sáng mờ (vẽ ngoài vào trong cho rõ nét)
  const orb = (r, rimC, cols, halo) => {
    const o = new THREE.Group();
    o.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 20, 14), new THREE.MeshBasicMaterial({ color: rimC, side: THREE.BackSide })));
    const hm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.45, 20, 14), new THREE.MeshBasicMaterial({ color: halo, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending })); hm.renderOrder = 1; o.add(hm);
    cols.forEach(([f, c, op], i) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r * f, 20, 14), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); q.renderOrder = 2 + i; o.add(q); });
    return o;
  };
  const blue = orb(0.42, '#020a30', [[1, '#0a3ae0', 0.95], [0.7, '#3a8aff', 0.9], [0.38, '#e8f4ff', 1]], '#3a8aff');
  const red = orb(0.42, '#300206', [[1, '#c00010', 0.95], [0.7, '#ff2a3a', 0.9], [0.38, '#fff0f0', 1]], '#ff2a3a');
  const pur = orb(0.5, '#12002a', [[1, '#4a08b0', 0.95], [0.78, '#8a2aff', 0.9], [0.55, '#c880ff', 0.9], [0.32, '#ffffff', 1]], '#9a3aff');
  const grp = new THREE.Group(); grp.add(blue, red, pur);
  const M0 = 0.86; // thời điểm hai cầu chạm nhau: gộp xong là bắn ngay
  addFx(grp, d, (u) => {
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), sx = Math.cos(b.yaw), sz = -Math.sin(b.yaw), k = Math.min(1, u / M0), sep = 1.6 * (1 - k * k);
    grp.position.set(b.x + fx * 1.4, b.y + 2.6, b.z + fz * 1.4);
    blue.position.set(sx * sep, Math.sin(u * 30) * 0.1, sz * sep); red.position.set(-sx * sep, -Math.sin(u * 30) * 0.1, -sz * sep);
    const pulse = 1 + Math.sin(u * 60) * 0.06; blue.scale.setScalar(pulse); red.scale.setScalar(pulse);
    const merged = u >= M0; blue.visible = red.visible = !merged; pur.visible = merged;
    if (merged) pur.scale.setScalar(1 + (u - M0) / (1 - M0) * 1.6);
    if (merged && !grp.userData.flash) { grp.userData.flash = 1; burst(grp.position.x, grp.position.y, grp.position.z, '#ffffff', 24, 8, 0.4, 0.16, 0); burst(grp.position.x, grp.position.y, grp.position.z, '#b05aff', 20, 6, 0.5, 0.16, 0); }
    if (Math.random() < 0.5) burst(grp.position.x, grp.position.y, grp.position.z, merged ? '#b05aff' : Math.random() < 0.5 ? '#3a8aff' : '#ff2a3a', 1, 2, 0.4, 0.12, 0);
  });
}
// Kẻ Hủy Diệt Giấc Mơ: nhát chém trường kiếm (Phi kiếm trảm 2 nhát / Sát kiếm)
function swordFx(m) {
  const g = game, b = g.mobs.get(m.id), mark = m.k === 'deathmark', c = m.c || '#ff5a9a', R = m.r || m.len || 4;
  if (b) b.fighter.playAnim(m.n === 2 ? 'sweep' : 'slash', 0.42);
  for (let i = 0; i < 3; i++) crescent(m.x, 0, m.z, m.yaw, i === 1 ? '#ffffff' : c, R * (1 - i * 0.15), mark ? m.arc || 120 : 200, (m.n === 2 ? -0.6 : 0.6) + (i - 1) * 0.2, 0.4, 2.2 + i * 0.25);
  for (let i = 0; i < 26; i++) { const a = m.yaw + (Math.random() - 0.5) * (mark ? 2.1 : 3.4), d = 1 + Math.random() * R; burst(m.x + Math.sin(a) * d, 0.8 + Math.random() * 2, m.z + Math.cos(a) * d, mark ? (i % 2 ? '#8a0a20' : '#ff2a4a') : (i % 3 ? '#ffb7d0' : '#ffffff'), 1, 2, 0.6, 0.16, mark ? 6 : 1); }
  const near = Math.hypot(m.x - g.L.x, m.z - g.L.z);
  if (near < 40) { sfx.swing(); noise(0.3, 0.2, 3200); if (mark) tone(120, 0.5, 'sawtooth', 0.1, -60); }
  if (near < R + 4) g.shake = Math.max(g.shake, mark ? 0.35 : 0.25);
}
// Anh Thuận: hai tia từ mắt quét vùng phía trước
function glareFx(m) {
  const g = game, b = g.mobs.get(m.id); if (!b) return;
  sector(m.x, m.z, m.yaw, m.len, m.arc, m.c, 0.5, 0.45);
  const eyes = b.fighter.glareEyes || [], up = new THREE.Vector3(0, 1, 0);
  eyes.forEach((e, i) => {
    const from = e.getWorldPosition(new THREE.Vector3());
    for (const [r, col, op] of [[0.16, '#ff1020', 0.75], [0.05, '#ffffff', 0.95]]) {
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false });
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 2.2, 1, 8), mat), side = i ? 1 : -1;
      addFx(ray, 0.55, (u) => { const a = m.yaw + side * (0.34 - u * 0.68) * m.arc * DEG, to = new THREE.Vector3(m.x + Math.sin(a) * m.len * 0.8, 0.4, m.z + Math.cos(a) * m.len * 0.8), d = to.clone().sub(from), L = d.length(); ray.position.copy(from).addScaledVector(d, 0.5); ray.quaternion.setFromUnitVectors(up, d.normalize()); ray.scale.set(1, L, 1); mat.opacity = op * (1 - u * u); });
    }
  });
  noise(0.5, 0.25, 2500); tone(900, 0.45, 'square', 0.08, -700);
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 26) g.shake = Math.max(g.shake, 0.35);
}
// Anh Thuận: tiếng hét tạo sóng âm lan ra
// Vô Lượng Không Xứ khép lại: chớp trắng, người trong vòng choáng
function domainFx(m) {
  const g = game, inside = Math.hypot(m.x - g.L.x, m.z - g.L.z) < m.r;
  groundRing(m.x, 0, m.z, '#ffffff', m.r, 0.8); groundRing(m.x, 0, m.z, m.c, m.r * 0.7, 0.9);
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, d = Math.random() * m.r; burst(m.x + Math.sin(a) * d, 0.5 + Math.random() * 4, m.z + Math.cos(a) * d, i % 3 ? '#ffffff' : m.c, 1, 1.5, 1.0, 0.12, -1); }
  if (inside) { g.flash = 1; g.shake = Math.max(g.shake, 0.6); }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < m.r + 30) { tone(1200, 0.6, 'sine', 0.1, -1100); noise(0.5, 0.2, 5000); }
}
function screamFx(m) {
  const g = game, b = g.mobs.get(m.id);
  for (let i = 0; i < 4; i++) later(i * 0.13, () => { groundRing(m.x, 0, m.z, i % 2 ? '#ffffff' : m.c, m.r * (1 - i * 0.12), 0.55);
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : m.c, transparent: true, opacity: 0.8, depthWrite: false }); const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), mat);
    const yaw = b ? b.yaw : 0; ring.rotation.y = yaw; addFx(ring, 0.6, (u) => { ring.position.set(m.x + Math.sin(yaw) * (0.8 + u * 5), 3.6 - u * 1.4, m.z + Math.cos(yaw) * (0.8 + u * 5)); ring.scale.setScalar(0.4 + u * 3.6); mat.opacity = 0.8 * (1 - u); }); });
  spName(m.x, 5.4, m.z, { icon: '📢', name: 'AAAAAAA', c: m.c });
  noise(0.9, 0.3, 1800); tone(520, 0.9, 'sawtooth', 0.16, 260); tone(780, 0.9, 'square', 0.07, -200);
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 24) g.shake = Math.max(g.shake, 0.7);
}
// phun lửa / hơi thở băng (lúc gây sát thương)
function breathFx(m) {
  const g = game, c = m.c || '#ff6a1a', ice = c.toLowerCase().startsWith('#8a') || c.toLowerCase().startsWith('#9a');
  sector(m.x, m.z, m.yaw, m.len, m.arc, c, 0.6, 0.45);
  for (let i = 0; i < 46; i++) {
    const a = m.yaw + ((Math.random() - 0.5) * m.arc * DEG), d = 2 + Math.random() * m.len;
    burst(m.x + Math.sin(a) * d, 0.6 + Math.random() * 2, m.z + Math.cos(a) * d, i % 3 ? c : '#ffffff', 1, 2, 0.6, 0.35, ice ? 2 : -1.5);
  }
  if (ice) tone(1200, 0.6, 'sine', 0.06, -600); else sfx.fire();
  noise(0.7, 0.2, ice ? 3000 : 500);
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 20) g.shake = Math.max(g.shake, 0.3);
}
function blinkFx(x, y, z) {
  burst(x, y + 1, z, '#d08aff', 20, 5, 0.6, 0.13, 0); burst(x, y + 1, z, '#ffffff', 8, 3, 0.5, 0.1, 0);
  const mat = new THREE.MeshBasicMaterial({ color: '#d08aff', transparent: true, opacity: 0.6, depthWrite: false });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 2.4, 16, 1, true), mat); col.position.set(x, y + 1.2, z);
  addFx(col, 0.4, (u) => { col.scale.set(1 - u, 1 + u, 1 - u); mat.opacity = 0.6 * (1 - u); });
}
// hiệu ứng khi ai đó dùng kỹ năng thần thoại
function onSkill(m) {
  const g = game, p = ent(m.id), mine = m.id === net.id;
  switch (m.k) {
    case 'zombie': groundRing(m.x, 0, m.z, '#7fdc6a', 4, 0.8); burst(m.x, 0.5, m.z, '#5a9a4a', 26, 6, 0.8, 0.15, 6); sfx.summon(); break;
    case 'fireball': burst(m.x + Math.sin(p ? p.yaw : 0), m.y + 1.4, m.z + Math.cos(p ? p.yaw : 0), '#ff8a2a', 14, 4, 0.5, 0.12, 0); sfx.fire(); break;
    case 'god': burst(m.x, m.y + 1, m.z, '#ffe07a', 30, 6, 0.7, 0.14, 0); groundRing(m.x, m.y, m.z, '#ffe07a', 3, 0.6); tone(660, 0.4, 'triangle', 0.1, 400); break;
    case 'invis': burst(m.x, m.y + 1, m.z, '#b08aff', 26, 4, 0.8, 0.14, -1); sfx.invis(); break;
    case 'speed': if (!mine) { if (p) p.speedT = 4; burst(m.x, m.y + 0.5, m.z, '#ffe14d', 14, 4, 0.5, 0.12, 0); } break;
    case 'kame': {
      if (p && p.fighter) p.fighter.playAnim('kame', 1.15);
      const yaw = m.yaw !== undefined ? m.yaw : p ? p.yaw : 0;
      const bm = new THREE.MeshBasicMaterial({ color: '#9aeeff', transparent: true, opacity: 0.85, depthWrite: false });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), bm);
      addFx(ball, m.d || 0.7, (u) => {
        const o = p || m; ball.position.set(o.x + Math.sin(yaw) * 0.55, (o.y || 0) + 1.15, o.z + Math.cos(yaw) * 0.55);
        ball.scale.setScalar(0.2 + u * 0.9 + Math.sin(u * 40) * 0.06);
        if (Math.random() < 0.5) burst(ball.position.x + (Math.random() - 0.5) * 2, ball.position.y + (Math.random() - 0.5) * 2, ball.position.z + (Math.random() - 0.5) * 2, '#7ae8ff', 1, -3, 0.3, 0.08, 0);
      });
      if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 40) tone(300, (m.d || 0.7), 'sine', 0.09, 700);
      break;
    }
    case 'jump': if (!mine) { groundRing(m.x, m.y, m.z, '#9ad0ff', 3, 0.6); burst(m.x, m.y + 0.2, m.z, '#ffffff', 12, 5, 0.5, 0.12, 4); } break;
    case 'blink':
      if (!mine) {
        blinkFx(m.x, m.y, m.z); blinkFx(m.x2, m.y, m.z2);
        if (p) { p.x = p.tx = m.x2; p.z = p.tz = m.z2; }
        if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 30) sfx.blink();
      }
      break;
  }
}

// đạn của chiêu đặc biệt: cầu / đĩa / lưỡi kiếm khí
function spMesh(m) {
  const g = new THREE.Group(), s = m.sz || 1, c = m.c || '#ffffff';
  if (m.sh === 'zedstar') { // phi tiêu bóng tối: 3 cánh thép đen viền đỏ, xoay tít
    const spin = new THREE.Group(); spin.scale.setScalar(s); g.add(spin);
    for (let i = 0; i < 3; i++) { const pv = new THREE.Group(); pv.rotation.y = (i / 3) * Math.PI * 2; spin.add(pv);
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.62, 3), bmat('#2a2a32')); b.rotation.x = Math.PI / 2; b.rotation.z = 0.5; b.position.z = 0.3; pv.add(b);
      const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5, 3), bmat('#ff2a2a', 0.85)); e.rotation.x = Math.PI / 2; e.position.set(0.07, 0, 0.32); pv.add(e); }
    spin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), bmat('#c81e28')));
    g.userData.spin = spin; g.userData.trail = '#ff2a2a';
  } else if (m.sh === 'tspear') { // Giáo Sét: cọc sét vàng – trắng xoáy, bay theo +Z
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 2.4 * s, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })), tip = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, 0.7 * s, 6), new THREE.MeshBasicMaterial({ color: '#fff6a0' })), glow = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 2.6 * s, 8), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
    for (const q of [core, glow]) q.rotation.x = Math.PI / 2; tip.rotation.x = Math.PI / 2; tip.position.z = 1.5 * s; g.add(core, tip, glow); g.userData.trail = '#ffe85a';
    g.userData.tick = () => { glow.material.opacity = 0.3 + Math.random() * 0.3; };
  } else if (m.sh === 'rasenshuriken') { // phi tiêu gió khổng lồ xoay tít
    const sh = rasenShuriken(s * 0.5); g.add(sh); g.userData.trail = '#eaf8ff';
    g.userData.tick = (dt) => { sh.userData.blades.rotation.y += dt * 30; sh.userData.spin.rotation.x += dt * 15; };
  } else if (m.sh === 'hollow') { // Hư thức: Tử – khối cầu tím khổng lồ, lõi trắng, vòng xanh – đỏ xoắn quanh, quét sạch mọi thứ trên đường bay
    // lớp đặc (không cộng sáng) cho khối cầu đậm màu, viền rõ; chỉ lớp hào quang ngoài cùng mới cộng sáng
    // các lớp vẽ từ ngoài vào trong (renderOrder) để lõi trắng sáng rực giữa khối tím đậm
    const add = (r, col, op, ro, glow) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 22), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending })); q.renderOrder = ro; g.add(q); return q; };
    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.47 * s, 32, 22), new THREE.MeshBasicMaterial({ color: '#12002a', side: THREE.BackSide })); g.add(rim); // viền tối sắc nét quanh khối cầu
    const h2 = add(0.62 * s, '#6a18e0', 0.16, 1, true), h1 = add(0.53 * s, '#9a3aff', 0.3, 2, true);
    add(0.44 * s, '#4a08b0', 0.92, 3); add(0.36 * s, '#8a2aff', 0.85, 4); add(0.27 * s, '#c880ff', 0.85, 5); add(0.17 * s, '#ffffff', 1, 6);
    const spin = new THREE.Group(); g.add(spin);
    for (const [col, rx, rz] of [['#2a6aff', 0.3, 0], ['#ff1a2a', -0.5, 1.2], ['#f0e0ff', 1.3, 0.6]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.5 * s, 0.03 * s, 8, 56), new THREE.MeshBasicMaterial({ color: col })); t.rotation.set(rx, 0, rz); spin.add(t); }
    g.userData.pulse = [h1, h2]; g.userData.trail = '#b05aff';
    g.userData.tick = (dt, pr) => {
      spin.rotation.x += dt * 7; spin.rotation.y += dt * 11;
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, rr = 0.5 * s * (0.8 + Math.random() * 0.5); burst(pr.x + Math.cos(a) * rr, pr.y + Math.sin(a) * rr, pr.z + (Math.random() - 0.5) * s * 0.5, i ? '#b05aff' : Math.random() < 0.5 ? '#3a8aff' : '#ff2a3a', 1, 1.2, 0.6, 0.22, 0); }
      if (Math.random() < 0.5) burst(pr.x, 0.1, pr.z, Math.random() < 0.5 ? '#5a3a6a' : '#d8d2c0', 2, 4, 0.7, 0.2, 5); // mặt đất bị cày xới
      if (Math.random() < dt * 22) { // tia sét tím toé ra quanh khối cầu
        const a = Math.random() * 6.28, e = (Math.random() - 0.5) * 2.4, r0 = 0.45 * s, r1 = r0 + 1 + Math.random() * 2.2;
        zigzag3(pr.x + Math.cos(a) * r0, pr.y + Math.sin(e) * r0, pr.z + Math.sin(a) * r0, pr.x + Math.cos(a) * r1, Math.max(0.1, pr.y + Math.sin(e) * r1), pr.z + Math.sin(a) * r1, Math.random() < 0.3 ? '#ffffff' : Math.random() < 0.5 ? '#b05aff' : '#7a2aff');
      }
      const d = Math.hypot(pr.x - game.L.x, pr.z - game.L.z), R = 3 * s; if (d < R) game.shake = Math.max(game.shake, 0.4 * (1 - d / R));
    };
  } else if (m.sh === 'laptop') { // màn hình laptop xoay tít
    const spin = new THREE.Group(), d = new THREE.Group(); d.scale.setScalar(s); d.rotation.x = 0.35; spin.add(d); g.add(spin);
    const part = (w, h, t, col, x, y, z, rx = 0) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), bmat(col)); p.position.set(x, y, z); p.rotation.x = rx; d.add(p); };
    part(0.86, 0.06, 0.58, '#8a94a6', 0, 0, 0); part(0.74, 0.012, 0.3, '#2a2e3a', 0, 0.037, 0.05);
    part(0.86, 0.58, 0.05, '#3a414f', 0, 0.28, -0.36, -0.25); part(0.76, 0.48, 0.012, c, 0, 0.282, -0.327, -0.25); part(0.5, 0.05, 0.012, '#ffffff', -0.08, 0.38, -0.34, -0.25);
    g.userData.spin = spin; g.userData.trail = c;
  } else if (m.sh === 'dumbbell') { // quả tạ xoay tít khi bay
    const spin = new THREE.Group(), d = new THREE.Group(); d.rotation.z = Math.PI / 2 - 0.25; d.scale.setScalar(s); spin.add(d); g.add(spin);
    const part = (r, h, col, y) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), bmat(col)); p.position.y = y; d.add(p); };
    part(0.07, 1.15, '#c8ced8', 0);
    for (const e of [-1, 1]) { part(0.42, 0.16, '#2a2d36', e * 0.42); part(0.31, 0.13, '#3d424f', e * 0.575); part(0.43, 0.035, c, e * 0.42); }
    g.userData.spin = spin; g.userData.trail = c;
  } else if (m.sh === 'bottle') { // bình rượu thuỷ tinh, nút vải đang cháy
    const spin = new THREE.Group(), d = new THREE.Group(); d.rotation.z = 0.6; d.scale.setScalar(s * 1.2); spin.add(d); g.add(spin);
    const part = (r0, r1, h, col, y, op = 1) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 16), bmat(col, op)); p.position.y = y; d.add(p); return p; };
    part(0.2, 0.22, 0.46, '#7a3c12', 0, 0.85); part(0.205, 0.225, 0.16, '#f2e2b8', -0.02);
    part(0.11, 0.2, 0.12, '#7a3c12', 0.29, 0.85); part(0.065, 0.075, 0.22, '#8a4a1a', 0.45, 0.9); part(0.075, 0.075, 0.05, '#c81f33', 0.57);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 8), bmat('#ffb020', 0.9)); fire.position.y = 0.74; d.add(fire);
    g.userData.spin = spin; g.userData.trail = '#ff7a1a';
  } else if (m.sh === 'money') { // xấp tiền xanh bay phấp phới
    const spin = new THREE.Group(), d = new THREE.Group(); d.scale.setScalar(s * 1.3); spin.add(d); g.add(spin);
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.16), bmat(i % 2 ? '#3ad860' : '#2ab84e')); p.position.set((i - 1) * 0.05, i * 0.02, 0); p.rotation.y = (i - 1) * 0.4; d.add(p); }
    d.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.17), bmat('#f4e8b0')));
    g.userData.spin = spin; g.userData.trail = '#7aff9a';
  } else if (m.sh === 'pen' || m.sh === 'book' || m.sh === 'waterbottle') { // đồ thư ký ném
    const spin = new THREE.Group(), d = new THREE.Group(); spin.add(d); g.add(spin);
    const mk = (geo, col, op, x, y, z, rx = 0) => { const p = new THREE.Mesh(geo, bmat(col, op)); p.position.set(x, y, z); p.rotation.x = rx; d.add(p); return p; };
    if (m.sh === 'pen') { d.rotation.x = Math.PI / 2; mk(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 10), '#2a5aff', 1, 0, 0, 0); mk(new THREE.ConeGeometry(0.045, 0.14, 10), '#e8e0d0', 1, 0, 0.38, 0); mk(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 10), '#f4f4f8', 1, 0, -0.26, 0); }
    else if (m.sh === 'book') { mk(new THREE.BoxGeometry(0.56, 0.12, 0.42), '#c8302a', 1, 0, 0, 0); mk(new THREE.BoxGeometry(0.5, 0.09, 0.4), '#fbf6ea', 1, 0.035, 0, 0); mk(new THREE.BoxGeometry(0.06, 0.125, 0.42), '#8a1a1a', 1, -0.26, 0, 0); }
    else { d.rotation.z = 0.5; mk(new THREE.CylinderGeometry(0.12, 0.12, 0.46, 14), '#9ad8ff', 0.6, 0, 0, 0); mk(new THREE.CylinderGeometry(0.115, 0.115, 0.3, 14), '#3aa0ff', 0.55, 0, -0.06, 0); mk(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12), '#1a4ab8', 1, 0, 0.28, 0); }
    g.userData.spin = spin; g.userData.trail = c;
  } else if (m.sh === 'shuttle') { // quả cầu lông: đầu bấc trắng phía trước (+Z), váy lông vũ phía sau, vệt sáng xanh chuối
    const d = new THREE.Group(); d.scale.setScalar(s * 1.5); g.add(d);
    const cork = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 9, 0, Math.PI * 2, 0, Math.PI / 2), bmat('#ffffff')); cork.rotation.x = Math.PI / 2; cork.position.z = 0.02; d.add(cork);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.05, 14), bmat('#c8e632')); band.rotation.x = Math.PI / 2; band.position.z = -0.01; d.add(band);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.26, 0.36, 16, 1, true), bmat('#f4f6fa', 0.92)); skirt.rotation.x = Math.PI / 2; skirt.position.z = -0.21; d.add(skirt);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, f = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.37), bmat('#c8ccd6')); f.position.set(Math.sin(a) * 0.18, Math.cos(a) * 0.18, -0.21); f.lookAt(Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0); d.add(f); }
    const glow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.6, 12, 1, true), bmat(c, 0.35)); glow.rotation.x = -Math.PI / 2; glow.position.z = -0.9; d.add(glow);
    g.userData.trail = c;
  } else if (m.sh === 'racket') { // vợt cầu lông xoay tít (mặt vợt nằm ngang)
    const spin = new THREE.Group(), r = badmintonRacket(); r.position.y = -0.32; const hold = new THREE.Group(); hold.rotation.x = Math.PI / 2; hold.scale.setScalar(s * 2.2); hold.add(r); spin.add(hold); g.add(spin);
    g.userData.spin = spin; g.userData.trail = c;
  } else if (m.sh === 'goldball') { // bóng vàng: lục giác đen trên nền vàng
    const spin = new THREE.Group(); g.add(spin);
    spin.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * s, 1), bmat('#ffd23a'))); spin.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.43 * s, 0), new THREE.MeshBasicMaterial({ color: '#3a2a10', wireframe: true })));
    g.userData.spin = spin; g.userData.trail = '#ffe07a';
  } else if (m.sh === 'airfist') { // quyền áp: nắm đấm trong suốt kèm vòng sóng
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9), bmat('#eaf8ff', 0.8)); f.scale.z = 1.3; g.add(f);
    for (let i = 0; i < 2; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46 + i * 0.22, 0.035, 6, 24), bmat(c, 0.7 - i * 0.3)); ring.position.z = -0.25 - i * 0.3; g.add(ring); }
    g.userData.trail = c;
  } else if (m.sh === 'sonic') { // Lee Sin sóng âm: lõi vàng sáng, 3 vòng sóng toả ra phía sau
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 9), bmat('#fff4d8', 0.95)));
    for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32 + i * 0.16, 0.045 - i * 0.01, 6, 26), bmat(i % 2 ? '#ffffff' : c, 0.8 - i * 0.2)); ring.position.z = -0.12 - i * 0.24; g.add(ring); }
    g.userData.trail = c;
  } else if (m.sh === 'disc') { const spin = new THREE.Group(); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.07, 24), bmat(c, 0.85)); spin.add(d); const r = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 24), bmat('#ffffff')); r.rotation.x = Math.PI / 2; spin.add(r); spin.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 0.09), bmat('#ffffff', 0.6))); g.add(spin); g.userData.spin = spin; g.userData.trail = c; }
  else if (m.sh === 'slash') { for (let i = 0; i < 2; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.85 - i * 0.2, 0.11 - i * 0.05, 5, 24, Math.PI * 0.9), bmat(i ? m.c2 || '#ffffff' : c, i ? 1 : 0.75)); a.rotation.set(Math.PI / 2, 0, Math.PI * 0.05); a.position.z = -0.5; g.add(a); } g.userData.trail = c; }
  else if (m.sh === 'qpalm') { // long chưởng: lõi trắng – vàng, bàn tay năng lượng vàng đẩy về trước, vòng khí nén, đuôi khí vàng
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.26 * s, 14, 10), bmat('#fff6d8')), gm = addMat(c, 0.5), glow = new THREE.Mesh(new THREE.SphereGeometry(0.5 * s, 14, 10), gm);
    glow.scale.z = 1.6; glow.position.z = -0.2 * s; g.add(core, glow);
    const hand = new THREE.Group(), hm = addMat(c === QIN_W ? '#ffffff' : '#ffe9a0', 0.75); hand.position.z = 0.35 * s; hand.scale.setScalar(s); g.add(hand);
    hand.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.06), hm));
    for (let i = 0; i < 4; i++) { const fg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.06), hm); fg.position.set(-0.18 + i * 0.12, 0.42 + (i === 1 || i === 2 ? 0.04 : 0), 0); hand.add(fg); }
    const th = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.06), hm); th.position.set(0.3, 0.05, 0); th.rotation.z = -0.7; hand.add(th);
    const rm = addMat('#ffffff', 0.6), ring = new THREE.Mesh(new THREE.TorusGeometry(0.6 * s, 0.05 * s, 6, 28), rm); ring.position.z = 0.1 * s; g.add(ring);
    g.userData.trail = c;
    g.userData.tick = (dt, pr) => { const k = Math.sin(game.t * 20); ring.scale.setScalar(1 + k * 0.12); gm.opacity = 0.45 + k * 0.1; if (Math.random() < 0.6) burst(pr.x, pr.y, pr.z, Math.random() < 0.5 ? '#ffffff' : c, 1, 1.5, 0.4, 0.05 + 0.12 * s, 0); };
  }
  else {
    const dark = c === '#4a1060';
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32 * s, 14, 10), bmat(dark ? '#0a0010' : '#ffffff')));
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.52 * s, 14, 10), bmat(c, 0.65)); const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.75 * s, 14, 10), bmat(c, 0.25)); g.add(h1, h2);
    g.userData.pulse = [h1, h2]; g.userData.trail = dark ? '#1a0024' : c;
  }
  return g;
}
function projMesh(k) {
  const g = new THREE.Group();
  if (k === 'iceball') {
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), bmat('#e8fbff')); g.add(cr);
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 9), bmat('#7ad8ff', 0.4)); g.add(h1);
    g.userData.pulse = [h1]; g.userData.spin = cr; g.userData.trail = '#bff4ff';
  } else if (k === 'kiball') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 9), bmat('#fffbe0')));
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 9), bmat('#ffe14d', 0.5)); g.add(h1);
    g.userData.pulse = [h1]; g.userData.trail = '#ffe14d';
  } else if (k === 'slug') { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 1.4, 3, 6), bmat('#d0fbff')); m.rotation.x = Math.PI / 2; g.add(m); const gl = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 1.6, 3, 6), bmat('#3ad0ff', 0.4)); gl.rotation.x = Math.PI / 2; g.add(gl); }
  else if (k === 'laser') { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 1.8, 3, 6), bmat('#ffe0ff')); m.rotation.x = Math.PI / 2; g.add(m); const gl = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 2.0, 3, 6), bmat('#ff40e0', 0.45)); gl.rotation.x = Math.PI / 2; g.add(gl); }
  else if (k === 'rocket') {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 8), bmat('#5a6a4a')); b.rotation.x = Math.PI / 2; g.add(b);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8), bmat('#d03030')); tip.rotation.x = Math.PI / 2; tip.position.z = 0.41; g.add(tip);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 8), bmat('#ffb030', 0.8)); fl.rotation.x = -Math.PI / 2; fl.position.z = -0.52; g.add(fl);
    g.userData.trail = '#bbbbbb';
  } else if (k === 'grenade') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bmat('#5a6a30')));
    const pin = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 10), bmat('#d0d0d0')); pin.position.y = 0.18; g.add(pin);
    g.userData.spin = g.children[0]; g.userData.trail = '#999999';
  } else if (k === 'fireball') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 9), bmat('#fff0a0')));
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 9), bmat('#ff8a20', 0.55)); g.add(h1);
    const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 9), bmat('#ff3a10', 0.25)); g.add(h2);
    g.userData.pulse = [h1, h2]; g.userData.trail = '#ff7a2a';
  } else if (k === 'bullet') { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 3, 6), bmat('#ffe36a')); m.rotation.x = Math.PI / 2; g.add(m); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), bmat('#ffb020', 0.5)); g.add(gl); }
  else if (k === 'arrow') {
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 5), bmat('#d8c89a')); sh.rotation.x = Math.PI / 2; g.add(sh);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 5), bmat('#e8eef5')); tip.rotation.x = Math.PI / 2; tip.position.z = 0.56; g.add(tip);
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.12, 0.2), bmat(i === 0 ? '#ff5a5a' : '#ffffff')); f.position.z = -0.42; f.rotation.z = (i * Math.PI) / 3; g.add(f); }
  } else if (k === 'orb') {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 9), bmat('#b8f4ff')); g.add(o);
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 9), bmat('#38c8ff', 0.35)); g.add(h1);
    const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 9), bmat('#a060ff', 0.18)); g.add(h2); g.userData.pulse = [h1, h2];
  } else if (k === 'kunai') {
    const bl = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5, 4), bmat('#dfe6f2')); bl.rotation.x = Math.PI / 2; bl.position.z = 0.1; g.add(bl);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 5), bmat('#c9382f')); hd.rotation.x = Math.PI / 2; hd.position.z = -0.2; g.add(hd);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 10), bmat('#59606b')); rg.position.z = -0.33; g.add(rg);
  } else { // shuriken
    const star = new THREE.Group();
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 3), bmat('#cfd6e6')); b.rotation.x = Math.PI / 2; b.rotation.y = 0; const pv = new THREE.Group(); pv.rotation.y = (i * Math.PI) / 2; b.position.z = 0.15; pv.add(b); star.add(pv); }
    star.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), bmat('#e7b94b'))); g.add(star); g.userData.spin = star;
  }
  return g;
}

/* ---------- xử lý tin nhắn trong game ---------- */
function gameMsg(m) {
  const g = game;
  switch (m.t) {
    case 'zm': case 'zmsg': case 'zfx': case 'zgate': zombieMsg(g, m); break;
    case 'soul': case 'poss': case 'possend': case 'vmark': case 'hrage': heroEvent(m); break; // Viego: linh hồn ở xác · nhập xác · thoát xác
    case 'mapev': heroMapEv(m); break; // Phố Neon: mất điện · Trạm Không Gian: thủng vách
    case 'snap': {
      let alive = 0;
      for (const e of m.p) {
        const p = g.players.get(e[0]); if (!p) continue;
        p.hp = e[8]; p.sh = e[9]; if (e[10]) alive++;
        if (p === g.me) { if (p.sh <= 0.5) g.L.broken = true; else if (p.sh >= 22) g.L.broken = false; continue; }
        p.tx = e[1]; p.ty = e[2]; p.tz = e[3]; p.tyaw = e[4]; p.sp = e[5]; p.flags = e[6];
        if (e[7] !== p.slot) { p.slot = e[7]; p.fighter.setSlot(p.slot); }
      }
      for (const e of (m.m || [])) {
        const o = g.mobs.get(e[0]); if (!o || !o.alive) continue;
        o.tx = e[1]; o.ty = e[2]; o.tz = e[3]; o.tyaw = e[4]; o.sp = e[5]; o.hp = e[6];
      }
      for (const e of (m.v || [])) {
        const v = g.veh.get(e[0]); if (!v) continue;
        if (!e[4]) { v.tx = e[1]; v.tz = e[2]; v.tyaw = e[3]; }
      }
      if (g.map.aram) { const tw = (t) => [...g.mobs.values()].filter((o) => o.k === 'tower' && o.team === t && o.alive).length; $('alive').textContent = TEAMS.slice(0, 2).map((T, t) => (t === (g.me && g.me.team) ? '▶ ' : '') + T.name + ': 🗼 ' + tw(t) + '/3').join('   ·   '); updateHud(); break; }
      $('alive').textContent = '🧍 Còn sống: ' + alive + (g.boss && g.boss.alive ? ' · 👹 Boss còn sống' : S.BOSS_BY_MAP[g.mapId] ? ' · 👹 Boss đã bị hạ' : '');
      updateHud(); break;
    }
    case 'mob': addMob(m); break;
    case 'matk': {
      const o = g.mobs.get(m.id); if (!o || !o.alive) break;
      const d = o.fighter.playAttack(m.w);
      heroMobAtk(o, m.w, d);
      if (m.w === 'claw') later(d, () => { if (!game || !o.alive) return; for (let i = 0; i < 3; i++) crescent(o.x, o.y, o.z, o.yaw, i === 1 ? (o.k === 'blackdog' ? '#b08aff' : '#ffffff') : (o.k === 'blackdog' ? '#2a1640' : '#d8d0c4'), 2.6 - i * 0.25, 70, Math.PI / 2 + (i - 1) * 0.25, 0.22, 0.4); burst(o.x + Math.sin(o.yaw) * 2, 0.3, o.z + Math.cos(o.yaw) * 2, '#b8a888', 12, 5, 0.4, 0.12, 4); if (Math.hypot(o.x - g.L.x, o.z - g.L.z) < 35) { sfx.smash(); g.shake = Math.max(g.shake, 0.15); } });
      if (W[m.w]) later(d, () => attackFx(o, m.w, o.k === 'boss' ? o.fighter.group.scale.x / 0.88 : 1));
      else if (m.w === 'bite') later(d, () => { if (!game) return; const hx = o.x + Math.sin(o.yaw) * 4, hz = o.z + Math.cos(o.yaw) * 4; burst(hx, 2, hz, '#ffffff', 10, 5, 0.3, 0.12, 2); crescent(o.x, 0, o.z, o.yaw, colorOf('boss_' + o.bt), 4.6, 100, 1.2, 0.25, 2.2); sfx.smash(); });
      break;
    }
    case 'mdead': onMobDead(m); break;
    case 'beer': onBeer(m); break;
    case 'mheal': { const o = g.mobs.get(m.id); if (o && o.alive) { o.hp = m.hp; burst(o.x, 1.4, o.z, '#6aff9a', 14, 3, 0.8, 0.12, -2); dmgText(o.x, 2.4, o.z, '💚', 'bheal'); } break; }
    case 'ult': onUlt(m); break;
    case 'ammo': {
      g.ammo[m.s] = m.a;
      if (m.n) flashHud('sl' + m.s);
      updateHud(); break;
    }
    case 'bsk': bossSkillFx(m); break;
    case 'wch': onWheelchair(m); break;
    case 'bell': bellFx(m); break;
    case 'launch': g.L.vy = m.v; g.L.grounded = false; break; // bị đá hất lên trời
    case 'yank': { const L = g.L; L.yank = { sx: L.x, sz: L.z, tx: m.x, tz: m.z, t: 0, dur: Math.max(0.05, m.d || 0.3) }; L.rush = null; L.dashT = 0; L.spinT = 0; break; } // bị kéo / cuốn đi (Tú Sena)
    case 'zsk': onZ(m); break;
    case 'yone': yoneBack(m); break;
    case 'zeus': zeusMsg(m); break;
    case 'hades': hadesMsg(m); break;
    case 'qin': qinMsg(m); break;
    case 'yj': yjMsg(m); break;
    case 'lz': lzMsg(m); break;
    case 'hl': akaliSpinFx(m); break;
    case 'zsh': zedShadowMsg(m); break;
    case 'twr': towerShotFx(m); break;
    case 'twdown': { const t = TEAMS[m.team]; aramNote((m.tk === 'main' ? '🏰 TRỤ CHÍNH' : '🗼 Trụ phụ') + ' đội ' + (t ? t.name : '') + ' đã bị phá!', t ? t.color : '#fff'); break; }
    case 'mrg': { const o = g.mobs.get(m.id); if (o) { o.hp = m.hp; if (Math.random() < 0.5) burst(o.x, 3 + Math.random() * 4, o.z, '#6aff9a', 4, 2, 0.7, 0.14, -3); } break; }
    case 'respawn': onRespawn(m); break;
    case 'coreopt': showCores(m.opts); break;
    case 'core': { const p = g.players.get(m.id); if (!p) break; burst(p.x, p.y + 1.2, p.z, '#c8a0ff', 30, 6, 0.8, 0.14, -2); groundRing(p.x, p.y, p.z, '#c8a0ff', 2.6, 0.6); if (m.k === 'god') { p.godT = 10; if (p === g.me) g.L.godT = 10; } if (p === g.me) { const C2 = coreInfo(m.k); dmgText(p.x, p.y + 2.8, p.z, C2.icon + ' ' + C2.name, 'ammo'); sfx.mythic(); } break; }
    case 'zcdr': g.L.rCd = Math.max(0, (g.L.rCd || 0) - 1); updateHud(); break; // Zed: chiêu trúng tướng → E hồi nhanh 1 giây
    case 'titanexit': titanExitFx(m); break;
    case 'syw': onSylasKing(m); break;
    case 'spc': onMixiCall(m); break;
    case 'blind': onBlind(m); break;
    case 'ekz': ekkoZoneMsg(m); break;
    case 'ekzx': ekkoZoneHit(m); break;
    case 'kda': game.kda = new Map(m.s.map(([id, k, d, a]) => [id, { k, d, a }])); renderKda(); break;
    case 'haste': { const p = g.players.get(m.id); if (p) { if (p === g.me) { if (m.spd) { g.L.buffT = m.dur; g.L.buffK = { spd: m.spd }; } if (m.asp) { g.L.aspT = m.dur; g.L.asp = m.asp; } } burst(p.x, p.y + 1, p.z, '#ffffff', 14, 5, 0.5, 0.12, -1); groundRing(p.x, p.y, p.z, m.asp ? '#ffe84a' : '#b8d8ff', 2, 0.5); } break; }
    case 'syh': onSylasHeal(m); break;
    case 'syp': g.pburst = m.n; updateHud(); break;
    case 'syst': onSylasSteal(m); break;
    case 'chg': { const p = g.players.get(m.id), K = p && (SPS[p.profile.outfit] || {}).r; if (K && (K.kind === 'chargeorb' || K.kind === 'zeusspear')) chargeBall(p, K); break; }
    case 'cdr': if (m.v) { if (m.s === 0) g.L.spCd = Math.max(0, g.L.spCd - m.v); else g.L.rCd = Math.max(0, g.L.rCd - m.v); } else if (m.s === 0) g.L.spCd = 0; else g.L.rCd = 0; updateHud(); break; // m.v: giảm hồi chiêu m.v giây (Tanjiro Q)
    case 'cyber': g.L.cyber = m.n; updateHud(); break; // David: điểm Cyberware // Thor: búa trúng → hồi chiêu ngay
    case 'bskx': if (m.k === 'firekick') fireKickFx(m); else if (m.k === 'siu') siuFx(m); else if (m.k === 'glare') glareFx(m); else if (m.k === 'scream') screamFx(m); else if (m.k === 'domain') domainFx(m); else if (m.k === 'groundpunch') groundPunchFx(m); else if (m.k === 'snap') snapFx(m); else if (m.k === 'tslash') tslashFx(m); else if (m.k === 'chande') chandeFx(m); else if (m.k === 'djset') djDropFx(m); else if (m.k === 'donate') donateFx(m); else if (m.k === 'motchay') motchayFx(m); else if (m.k === 'slap') slapFx(m); else if (m.k === 'tpunch') tpunchFx(m); else if (m.k === 'bladeslash' || m.k === 'deathmark') swordFx(m); else breathFx(m); break;
    case 'benrage': {
      const o = g.mobs.get(m.id); if (o) { o.enraged = true; if (o.fighter.aura) o.fighter.aura.material.opacity = 0.3; burst(o.x, 3, o.z, '#ff2a2a', 40, 8, 1, 0.18, 1); }
      sfx.roar(); toast((o ? BS[o.bt].icon + ' ' + BS[o.bt].name : 'Boss') + ' nổi giận! Đòn đánh nhanh và mạnh hơn!'); break;
    }
    case 'boom': boom(m.x, m.y, m.z, m.r, m.c, m.g); if (m.fx) bigBoomFx(m); break;
    case 'drop': addDrop(m); break;
    case 'dropx': removeDrop(m); break;
    case 'pkadd': addPk({ ...m, once: true }); if (m.k === 'hp') burst(m.x, 1.2, m.z, '#ff5a7a', 12, 3, 0.7, 0.12, -1); else burst(m.x, 1, m.z, '#ff3a3a', 30, 6, 1, 0.15, -1); break;
    case 'skset':
      if (m.id === net.id) { const sl = m.s === 1 ? 1 : 0; g.skills[sl] = m.k; g.L.skCd[sl] = 0; flashHud(sl ? 'slsk2' : 'slsk'); updateHud(); }
      break;
    case 'rg': { // hồi máu nội tại (Nezuko, Piccolo, Sakura, Titan, Naruto…)
      const p = g.players.get(m.id); if (!p || !p.alive) break;
      p.hp = m.hp; if (p.fighter.group.visible && Math.random() < 0.6) burst(p.x, p.y + 0.6 + Math.random(), p.z, '#6aff9a', 3, 1.5, 0.6, 0.1, -3);
      if (p === g.me) updateHud();
      break;
    }
    case 'stat': {
      const p = g.players.get(m.id); if (!p) break;
      p.st = m.st; p.mh = m.mh; p.hp = m.hp;
      burst(p.x, p.y + 1.2, p.z, '#7ad8ff', 18, 5, 0.7, 0.12, -1);
      if (p === g.me) { sfx.pick(); flashHud('st-' + m.k); updateHud(); }
      break;
    }
    case 'ride': onRide(m); break;
    case 'lastside': if (g.me && g.me.alive) toast('⚔️ Chỉ còn phe bạn! Hãy hạ ' + bossName() + ' để chiến thắng.'); break;
    case 'kamex': kameBeam(m); break;
    case 'skill': onSkill(m); break;
    case 'sp': onSpecial(m); break;
    case 'yaup': for (const id of m.ids || []) { const o = g.players.get(id) || g.mobs.get(id); if (!o) continue; const ls = m.k === 'ls'; burst(o.x, o.y + 0.6, o.z, ls ? '#ffb040' : '#dff6ff', 16, 7, 0.5, 0.12, 6); groundRing(o.x, o.y, o.z, ls ? '#ff8a2a' : '#bfe8ff', 1.8, 0.4); dmgText(o.x, o.y + 2.8, o.z, ls ? '🐉 ĐÁ VĂNG' : '🌪️ HẤT TUNG', 'ammo'); } break;
    case 'yaeq': yaEqFx(m); break;
    case 'hang': g.L.hangT = m.d; g.L.hangY = m.y; break; // bị Yasuo giữ lơ lửng trên không
    case 'lsmark': // Lee Sin: sóng âm trúng → bấm Q lần nữa để lao tới
      if (m.tg) { g.L.lsMark = { tg: m.tg, until: performance.now() + m.d * 1000 }; g.L.spCd = 0; toast('🔔 Sóng âm trúng! Bấm Q để lao tới đá'); }
      else { g.L.lsMark = null; g.L.spCd = Math.max(0, m.cd || 0); }
      updateHud(); break;
    case 'lsq': lsMarkFx(m); break;
    case 'arm': { const p = g.players.get(m.id); if (p) { p.armor = m.a; if (!m.a) { burst(p.x, p.y + 1.2, p.z, '#ffd86a', 26, 6, 0.6, 0.14, 2); if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 40) sfx.block(); } } break; }
    case 'yaq': { const p = g.players.get(m.id); if (p) { p.yaN = m.n; p.yaEnd = m.n ? performance.now() / 1000 + (m.d || 6) : 0; if (p === g.me) g.L.yaStk = m.n; if (!m.n) break; dmgText(p.x, p.y + 3.2, p.z, m.n >= 2 ? '🌪️ Q LỐC SẴN SÀNG!' : '🌪️ Q 1/2', 'ammo'); if (m.n >= 2) { groundRing(p.x, p.y, p.z, '#bfe8ff', 2.4, 0.6); burst(p.x, p.y + 1.2, p.z, '#bfe8ff', 24, 6, 0.6, 0.14, 2); } } break; }
    case 'tfs': onTransformStart(m); break;
    case 'tf': onTransform(m); break;
    case 'spfx': onSpecialHit(m); break;
    case 'atk': {
      const p = g.players.get(m.id); if (!p || !p.alive) break;
      p.yaw = m.y; p.tyaw = m.y;
      let d;
      if (m.na) { p.fighter.playAnim('thrust', W.fist.dur); d = W.fist.dur * W.fist.hit; } // hết đạn: đập bằng báng
      else if (m.pb) { p.fighter.playAnim('chainspin', 0.55); d = 0.22; chainWhirl(p, d); }
      else d = p.fighter.playAttack(m.w, m.mv);
      later(d, () => attackFx(p, m.w, 1, m.mv)); break;
    }
    case 'proj': {
      const mesh = m.k === 'sp' ? spMesh(m) : projMesh(m.k); mesh.position.set(m.x, m.y, m.z); g.scene.add(mesh);
      g.projs.set(m.id, { mesh, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, grav: m.g, life: m.l });
      break;
    }
    case 'projx': {
      const pr = g.projs.get(m.id); if (pr) { g.scene.remove(pr.mesh); g.projs.delete(m.id); }
      if (!m.hit) burst(m.x, Math.max(0.1, m.y), m.z, '#d8d2c0', 6, 3, 0.35, 0.09);
      break;
    }
    case 'pk': onPickup(m); break;
    case 'wset': {
      const p = g.players.get(m.id); if (!p) break;
      const old = p.profile.weapons[m.s];
      p.profile.weapons[m.s] = m.w; p.fighter.profile.weapons[m.s] = m.w;
      if (p.fighter.slot === m.s) { p.fighter.swapTo = null; p.fighter.equip(m.w); }
      if (p === g.me) { flashHud('sl' + m.s); updateHud(); } // không hiện thông báo khi nhặt đồ
      break;
    }
    case 'hit': onHit(m); break;
    case 'dead': onDead(m); break;
    case 'end': onEnd(m); break;
  }
}
function onPickup(m) {
  const g = game, pk = g.pk.get(m.id); if (!pk) return;
  pk.on = !!m.on; pk.obj.visible = pk.on;
  if ((pk.k === 'chest' || pk.k === 'ammo') && g.me && S.SIG_WEAPON[g.me.profile.outfit]) { pk.obj.visible = false; return; } // rương vũ khí, hộp đạn ẩn với nhân vật nguyên tác
  if (!m.on) {
    const mine = m.by === net.id;
    if (pk.k === 'ammo') {
      burst(pk.x, 0.9, pk.z, '#ffb020', 20, 5, 0.6, 0.12, 4); groundRing(pk.x, 0, pk.z, '#ffa020', 1.8, 0.5);
      if (mine) { sfx.pick(); dmgText(pk.x, 1.7, pk.z, '+' + m.n + ' đạn', 'ammo'); }
    } else if (pk.k === 'core') {
      burst(pk.x, 1.0, pk.z, '#c8a0ff', 30, 7, 0.9, 0.14, 3); groundRing(pk.x, 0, pk.z, '#c8a0ff', 2.6, 0.6);
      if (mine) { sfx.chest(); dmgText(pk.x, 1.9, pk.z, '💠 Rương lõi ' + m.n + '/' + S.ARAM.coreNeed, 'ammo'); }
    } else if (pk.k === 'hp') {
      burst(pk.x, 1.2, pk.z, '#ff3355', 24, 6, 0.7, 0.14, 3); burst(pk.x, 1.2, pk.z, '#ffffff', 8, 4, 0.6, 0.1, 3); groundRing(pk.x, 0, pk.z, '#ff5a7a', 2.2, 0.6);
      if (mine) { sfx.heal(); dmgText(pk.x, 1.8, pk.z, '+' + (m.h || 35) + ' ❤', 'heal'); g.flash = 0; }
      if (pk.once) { g.scene.remove(pk.obj); g.pk.delete(pk.id); }
    } else {
      const my = pk.k === 'mythic', c = my ? '#ff3a3a' : pk.k === 'item' ? '#7ad8ff' : '#ffd75a';
      burst(pk.x, 1.0, pk.z, c, my ? 50 : 30, my ? 9 : 7, 0.9, 0.14, 3); groundRing(pk.x, 0, pk.z, c, my ? 4 : 2.6, 0.7);
      if (mine) (my ? sfx.mythic : sfx.chest)();
      if (pk.once) { g.scene.remove(pk.obj); g.pk.delete(pk.id); }
    }
  } else burst(pk.x, 1.0, pk.z, pk.k === 'ammo' ? '#ffc060' : pk.k === 'hp' ? '#ff7a96' : pk.k === 'mythic' ? '#ff6a6a' : pk.k === 'item' ? '#9ae8ff' : '#ffe9a0', 10, 3, 0.7, 0.1, -1);
}
// KDA: dòng của mình ở góc phải màn hình; bảng của mọi người (bấm L hoặc nhấp vào dòng KDA)
function renderKda() {
  const g = game; if (!g) return;
  const K = g.kda || new Map(), z = { k: 0, d: 0, a: 0 }, me = K.get(net.id) || z;
  $('kdame').innerHTML = '⚔️ <b>' + me.k + '</b> / <b>' + me.d + '</b> / <b>' + me.a + '</b><small>L</small>';
  const tab = $('kdatab'); if (tab.style.display !== 'block') return;
  const rows = [...g.players.values()].map((p) => ({ p, e: K.get(p.id) || z })).sort((a, b) => b.e.k - a.e.k || a.e.d - b.e.d || b.e.a - a.e.a);
  tab.innerHTML = '<div class="kt">⚔️ Hạ gục / Chết / Hỗ trợ</div><div class="kh"><span>Người chơi</span><span>H</span><span>C</span><span>HT</span></div>' +
    rows.map(({ p, e }) => '<div class="kr' + (p === g.me ? ' me' : '') + '" style="--c:' + (p === g.me ? '#ffd23a' : isAlly(p) ? '#5ab0ff' : '#ff9a9a') + '"><span>' + esc(p.name || '???') + (p.bot ? ' 🤖' : '') + '</span><b>' + e.k + '</b><b>' + e.d + '</b><b>' + e.a + '</b></div>').join('');
}
function toggleKda() { const t = $('kdatab'); t.style.display = t.style.display === 'block' ? 'none' : 'block'; renderKda(); }
$('kdame').onclick = () => { if (game) toggleKda(); }; // nhấp / chạm vào dòng KDA cũng mở bảng
function drawMini() {
  const g = game, c = $('mini'), x = c.getContext('2d'), W2 = c.width, half = g.map.half, s = W2 / (half * 2);
  // nhìn về +Z thì bên phải màn hình là -X → bản đồ vẽ +Z lên trên, -X sang phải (khớp với góc nhìn, không bị lật gương)
  const px = (wx) => (half - wx) * s, py = (wz) => (half - wz) * s;
  x.clearRect(0, 0, W2, W2); x.fillStyle = 'rgba(12,14,36,0.7)'; x.fillRect(0, 0, W2, W2);
  for (const o of g.map.obstacles) {
    if (o.k !== 'house') continue;
    x.save(); x.translate(px(o.x), py(o.z)); x.rotate(-o.ry);
    x.fillStyle = 'rgba(160,170,230,0.55)'; x.fillRect(-o.w * s / 2, -o.d * s / 2, o.w * s, o.d * s);
    x.fillStyle = '#ffd27a'; x.fillRect(-1.3 * s, -o.d * s / 2 - 1, 2.6 * s, 2.5); x.restore();
  }
  const noChest = g.me && S.SIG_WEAPON[g.me.profile.outfit];
  for (const pk of g.pk.values()) {
    if (!pk.on || (noChest && (pk.k === 'chest' || pk.k === 'ammo'))) continue;
    if (pk.k === 'hp') { x.fillStyle = '#ff3355'; x.beginPath(); x.arc(px(pk.x), py(pk.z), 2.2, 0, 7); x.fill(); }
    else if (pk.k === 'ammo') { x.fillStyle = '#ff9a20'; x.fillRect(px(pk.x) - 1.2, py(pk.z) - 3, 2.4, 6); }
    else if (pk.k === 'item') { x.fillStyle = '#5ad0ff'; x.beginPath(); x.moveTo(px(pk.x), py(pk.z) - 3.2); x.lineTo(px(pk.x) + 3.2, py(pk.z)); x.lineTo(px(pk.x), py(pk.z) + 3.2); x.lineTo(px(pk.x) - 3.2, py(pk.z)); x.closePath(); x.fill(); }
    else if (pk.k === 'mythic') { x.fillStyle = '#ff2020'; x.strokeStyle = '#fff'; x.lineWidth = 1; x.fillRect(px(pk.x) - 4.5, py(pk.z) - 4.5, 9, 9); x.strokeRect(px(pk.x) - 4.5, py(pk.z) - 4.5, 9, 9); }
    else { x.fillStyle = '#ffd75a'; x.fillRect(px(pk.x) - 2.5, py(pk.z) - 2.5, 5, 5); }
  }
  x.fillStyle = '#ffffff';
  for (const d of g.drops.values()) x.fillRect(px(d.x) - 1.5, py(d.z) - 1.5, 3, 3);
  for (const o of g.mobs.values()) {
    if (!o.alive || o.invisT > 0) continue;
    if (o.k === 'boss') { x.font = '14px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((BS[o.bt] || BS.demon).icon, px(o.x), py(o.z)); }
    else { x.fillStyle = '#7fdc6a'; x.beginPath(); x.arc(px(o.x), py(o.z), 2.4, 0, 7); x.fill(); }
  }
  x.font = '10px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const v of g.veh.values()) if (!v.rider) x.fillText(VEH[v.k].icon, px(v.x), py(v.z));
  for (const p of g.players.values()) {
    if (!p.alive || p === g.me) continue;
    const ally = isAlly(p);
    if ((p.flags & C.F_INVIS) && !ally) continue;
    x.fillStyle = ally ? '#5ab0ff' : '#ff7a7a'; x.beginPath(); x.arc(px(p.x), py(p.z), ally ? 3.6 : 3, 0, 7); x.fill();
    if (ally) { x.strokeStyle = '#fff'; x.lineWidth = 1; x.stroke(); }
  }
  const me = g.me;
  zombieMini(g, x, px, py, s);
  if (me && me.alive) { x.save(); x.translate(px(me.x), py(me.z)); x.rotate(-me.yaw); x.fillStyle = '#ffffff'; x.strokeStyle = '#000'; x.beginPath(); x.moveTo(0, -7); x.lineTo(-5, 5); x.lineTo(5, 5); x.closePath(); x.fill(); x.stroke(); x.restore(); }
}
function onHit(m) {
  const g = game, v = ent(m.v); if (!v) return;
  const hx = v.x, hy = v.y + (v.k === 'boss' ? 2.6 : 1.2), hz = v.z;
  v.hp = m.hp; if (!v.mob) v.sh = m.sh;
  if (m.g && v.buffK && (v.buffK.dodgeAll || v.buffK.dodgeCh) && v.fighter) { // Bản năng vô cực: lách người né đòn, để lại tàn ảnh
    v.dodgeT = 0.35; v.dodgeS = (v.dodgeS || 1) * -1;
    const gm = new THREE.MeshBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.45, depthWrite: false }), ghost = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.1, 4, 10), gm);
    ghost.position.set(v.x, v.y + 1, v.z); addFx(ghost, 0.35, (u) => { gm.opacity = 0.45 * (1 - u); });
    dmgText(hx, hy + 0.6, hz, '💨 NÉ', 'blk'); updateHud(); return;
  }
  if (m.g) { // khiên bất bại chặn đòn
    burst(hx, hy, hz, '#ffe07a', 10, 5, 0.4, 0.1, 0); sfx.block();
    dmgText(hx, hy + 0.6, hz, m.ps || '🔰 MIỄN', 'blk'); // m.ps: Sharingan né
    updateHud(); return;
  }
  if (m.b) {
    burst(hx + Math.sin(v.yaw) * 0.6, hy, hz + Math.cos(v.yaw) * 0.6, '#7ad0ff', 12, 5, 0.4, 0.1);
    groundRing(v.x, v.y, v.z, '#7ad0ff', 1.3, 0.35); sfx.block();
    dmgText(hx, hy + 0.6, hz, m.d > 0 ? '🛡 ' + m.d : '🛡', 'blk');
  } else {
    const levi = (g.players.get(m.a) || {}).profile; burst(hx, hy, hz, levi && levi.outfit === 'bladecaptain' ? '#0b0a0f' : m.w === 'zombie' ? '#b0101c' : colorOf(m.w), 14, 6, 0.5, levi && levi.outfit === 'bladecaptain' ? 0.06 : 0.12); burst(hx, hy, hz, '#ff5a5a', 6, 4, 0.5, 0.1);
    v.fighter.hurt(); sfx.hit(); dmgText(hx, hy + 0.6, hz, '-' + m.d, v === g.me ? 'me' : ''); bloodFx(v, ent(m.a), m.d);
  }
  const st = v === g.me ? g.L : v; // hiệu ứng bất lợi (của mình lưu trong L)
  if (m.sl > 0) { burst(hx, hy, hz, '#bff4ff', 10, 3, 0.6, 0.12, 0); const k = m.sk || 0.5; st.slowK = st.slowT > 0 ? Math.min(st.slowK || 0.5, k) : k; st.slowT = Math.max(st.slowT || 0, m.sl); } // m.sk: mức chậm (0,6 = chậm 40%)
  if (m.fr > 0) { burst(hx, hy, hz, '#e8fbff', 26, 5, 0.8, 0.16, 3); st.freezeT = m.fr; tone(1500, 0.35, 'triangle', 0.09, -900); if (v === g.me) { g.L.blocking = false; g.L.vx = g.L.vz = 0; } }
  if (m.wn > 0) { burst(hx, hy + 0.4, hz, '#b060ff', 10, 3, 0.7, 0.11, 3); st.weakT = m.wn; }
  if (m.bl > 0) { burst(hx, hy, hz, '#d0102a', 12, 4, 0.6, 0.11, 9); st.bleedT = m.bl; }
  if (m.mk > 0) { st.markT = m.mk; dmgText(hx, hy + 1.3, hz, '🗡️ SÁT KIẾM', 'me'); burst(hx, hy, hz, '#8a0a20', 24, 6, 0.8, 0.14, 6); }
  if (m.ps) { dmgText(hx, hy + 1.9, hz, m.ps, 'spn'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', colorOf(m.w)); } // sức mạnh nội tại
  if (m.ah > 0) { const a = ent(m.a); if (a) a.hp = m.ah; }
  if (m.bh > 0) { const a = ent(m.a); if (a) { burst(a.x, a.y + 2.5, a.z, '#5aff8a', 20, 4, 0.9, 0.18, -2); dmgText(a.x, a.y + 4, a.z, '+' + m.bh, 'bheal'); } }
  if (m.u) { dmgText(hx, hy + 1.3, hz, '💀 TUYỆT KỸ', 'me'); burst(hx, hy, hz, '#ff2020', 30, 9, 0.9, 0.18, 4); }
  if (m.rt > 0) { st.rootT = Math.max(st.rootT || 0, m.rt); if (v === g.me) { g.L.vx = g.L.vz = 0; g.L.dashT = 0; } }
  if (m.si > 0) { st.silT = Math.max(st.silT || 0, m.si); dmgText(hx, hy + 1.5, hz, (m.rt > 0 ? '⛓️ ĐỨNG IM + ' : '') + '🔇 CÂM LẶNG ' + m.si + 's', 'me'); burst(hx, hy + 0.9, hz, '#7affc8', 18, 4, 0.7, 0.12, -2); if (v === g.me) toast((m.rt > 0 ? '⛓️ Bạn bị đứng im và câm lặng ' : '🔇 Bạn bị câm lặng ') + m.si + ' giây!'); }
  if (m.nf) dmgText(hx, hy + 1.1, hz, '🔱 VÔ HIỆU HOÁ', 'blk');
  if (m.es > 0) { v.fighter.stun(m.es); st.stunT = Math.max(st.stunT || 0, m.es); burst(hx, hy + 0.8, hz, '#ffe14d', 10, 3, 0.5, 0.1, 0); }
  if (m.st > 0) { v.fighter.stun(m.st); if (v === g.me) { g.L.stunT = m.st; toast('💫 Vỡ khiên! Choáng ' + m.st + 's'); } }
  if (v === g.me) {
    g.L.kx += m.kx * 1.3; g.L.kz += m.kz * 1.3; g.shake = Math.max(g.shake, m.b ? 0.12 : 0.28); if (!m.b) g.flash = 1;
  }
  updateHud();
}
function onDead(m) {
  const g = game, v = g.players.get(m.id); if (!v) return;
  v.alive = false; v.fighter.die(); sfx.die(); v.fighter.group.visible = true;
  if (v.form) { v.form = 0; v.fighter.setForm(0); }
  v.freezeT = v.bleedT = v.weakT = v.buffT = v.powT = v.rageT = 0; v.kaio = v.divT = 0; if (v === g.me) g.L.kaio = 0; v.hover = false; if (v === g.me) g.L.hover = false; v.horse = false; if (v === g.me) g.L.horse = false; if (v === g.me) g.L.buffT = g.L.powT = 0; if (v === g.me) g.L.freezeT = g.L.bleedT = g.L.weakT = g.L.slowT = 0;
  if (v === g.me && m.rs) g.respawnAt = performance.now() + m.rs * 1000;
  if (v === g.me) { if (!m.rs) g.skills = [null, null]; g.L.godT = 0; g.L.invisT = 0; g.L.speedT = 0; g.L.veh = 0; g.L.aiming = false; }
  if (v.veh) { const vv = g.veh.get(v.veh); if (vv) vv.rider = 0; v.veh = 0; }
  burst(v.x, v.y + 1, v.z, '#ffffff', 22, 7, 0.9, 0.14, 4); burst(v.x, v.y + 1, v.z, v.profile.accent, 14, 6, 0.9, 0.12, 4);
  v.tag.style.display = 'none';
  const by = ent(m.by);
  const el = document.createElement('div'); el.className = 'kf';
  el.innerHTML = by && by !== v ? `<b>${esc(by.name)}</b> ${iconOf(m.w)} <b>${esc(v.name)}</b>` : `<b>${esc(v.name)}</b> đã rời trận 💨`;
  $('killfeed').appendChild(el); setTimeout(() => el.remove(), 5000);
  if (v === g.me) { g.L.blocking = false; g.specId = by ? by.id : 0; $('spect').style.display = 'block'; toast('💀 Bạn đã bị hạ! Trận tiếp tục tới khi ' + bossName() + ' bị hạ – hãy xem tiếp.'); }
}
function onEnd(m) {
  const g = game; g.over = true;
  const me = m.w && m.w.id === net.id;
  $('result').style.display = 'flex';
  if (m.zm) {
    $('res-title').style.color = m.win ? '#7fdc6a' : '#ff4a3a';
    $('res-title').textContent = m.win ? '🏆 ĐẠI DỊCH KẾT THÚC' : '🧟 THÀNH PHỐ ĐÃ THẤT THỦ';
    $('res-sub').textContent = m.win ? 'The Apocalypse bị tiêu diệt, nguồn lây nhiễm đã bị phá huỷ. Thuốc giải được đưa tới những người sống sót cuối cùng.' : 'Cả đội đã hết mạng. Zombie tràn ngập thành phố.';
  } else if (!m.w && !m.bossWin) {
    $('res-title').style.color = '';
    $('res-title').textContent = '🤝 HÒA';
    $('res-sub').textContent = bossName() + ' đã bị hạ nhưng không còn ai sống sót.';
  } else if (m.bossWin) {
    $('res-title').style.color = '#ff4a3a';
    $('res-title').textContent = (g.boss ? BS[g.boss.bt].icon + ' ' : '') + bossName().toUpperCase() + ' CHIẾN THẮNG';
    $('res-sub').textContent = 'Tất cả người chơi đã gục trước khi hạ được boss.';
  } else if (m.team >= 0 && TEAMS[m.team]) {
    const win = g.me && g.me.team === m.team;
    $('res-title').textContent = win ? '🏆 ĐỘI BẠN THẮNG!' : '💀 THẤT BẠI';
    $('res-sub').textContent = m.boss ? bossName() + ' đã bị hạ và đội ' + TEAMS[m.team].name + ' là đội sống sót cuối cùng!' : 'Đội ' + TEAMS[m.team].name + ' là đội sống sót cuối cùng!';
    $('res-title').style.color = TEAMS[m.team].color;
  } else if (m.boss) {
    $('res-title').style.color = '';
    $('res-title').textContent = me ? '🏆 CHIẾN THẮNG!' : '💀 THẤT BẠI';
    $('res-sub').textContent = m.w ? (me ? bossName() + ' đã bị hạ và bạn là người sống sót cuối cùng!' : m.w.name + ' là người sống sót cuối cùng sau khi ' + bossName() + ' bị hạ.') : bossName() + ' đã bị hạ.';
  } else {
    $('res-title').style.color = '';
    $('res-title').textContent = m.w ? (me ? '🏆 CHIẾN THẮNG!' : '💀 THẤT BẠI') : '🤝 HÒA';
    $('res-sub').textContent = m.w ? (me ? 'Bạn là người sống sót cuối cùng!' : m.w.name + ' là người sống sót cuối cùng.') : 'Không còn ai sống sót.';
  }
  if (document.pointerLockElement) document.exitPointerLock();
  if (m.w) { const p = g.players.get(m.w.id); if (p) { p.fighter.group.position.y = 0; burst(p.x, 1, p.z, '#ffd24a', 40, 9, 1.4, 0.16, 3); } }
}

/* ---------- vòng lặp cập nhật ---------- */
function weaponOf(p, slot) { return W[p.profile.weapons[slot === undefined ? p.slot : slot]]; }
function updateLocal(dt) {
  const g = game, L = g.L, me = g.me; if (!me) return;
  const frozen = performance.now() < g.cdEnd;
  L.cd = Math.max(0, L.cd - dt); L.dashCd = Math.max(0, L.dashCd - dt); L.dashT = Math.max(0, L.dashT - dt);
  L.stunT = Math.max(0, L.stunT - dt); L.swapT = Math.max(0, L.swapT - dt); L.aimT = Math.max(0, L.aimT - dt);
  L.skCd[0] = Math.max(0, L.skCd[0] - dt); L.skCd[1] = Math.max(0, L.skCd[1] - dt); L.spCd = Math.max(0, L.spCd - dt); L.cGap = Math.max(0, (L.cGap || 0) - dt); L.cloakT = Math.max(0, (L.cloakT || 0) - dt); L.cCd = Math.max(0, (L.cCd || 0) - dt); L.zCd = Math.max(0, (L.zCd || 0) - dt); L.wCd = Math.max(0, (L.wCd || 0) - dt); L.tCd = Math.max(0, (L.tCd || 0) - dt);
  L.aspT = Math.max(0, (L.aspT || 0) - dt); L.stanceT = Math.max(0, (L.stanceT || 0) - dt);
  if (L.syWin > 0) { L.syWin -= dt; if (L.syWin <= 0) L.rCd = SPS.sylas.r.cd; } L.powT = Math.max(0, (L.powT || 0) - dt); L.rCd = Math.max(0, L.rCd - dt); L.silT = Math.max(0, (L.silT || 0) - dt); L.rootT = Math.max(0, (L.rootT || 0) - dt); L.blinkGap = Math.max(0, (L.blinkGap || 0) - dt); L.beerCd = Math.max(0, (L.beerCd || 0) - dt); L.buffT = Math.max(0, L.buffT - dt); L.godT = Math.max(0, L.godT - dt); L.slowT = Math.max(0, (L.slowT || 0) - dt); L.freezeT = Math.max(0, (L.freezeT || 0) - dt); L.bleedT = Math.max(0, (L.bleedT || 0) - dt); L.markT = Math.max(0, (L.markT || 0) - dt); L.weakT = Math.max(0, (L.weakT || 0) - dt); L.speedT = Math.max(0, L.speedT - dt); L.invisT = Math.max(0, L.invisT - dt); L.chargeT = Math.max(0, L.chargeT - dt); L.tfCd = Math.max(0, (L.tfCd || 0) - dt);
  runCastBuf();
  const can = me.alive && !frozen && !g.over && L.stunT <= 0 && !(L.freezeT > 0) && locked();
  const wpn = weaponOf(me, L.slot);
  const vObj = L.veh ? g.veh.get(L.veh) : null, V = vObj ? VEH[vObj.k] : null;
  const ranged = wpn.type === 'ranged';
  L.aiming = false; // đã bỏ chế độ ngắm: chuột phải là khiên
  let ix = 0, iz = 0;
  if (can) { if (keys.KeyW || keys.ArrowUp) iz++; if (keys.KeyS || keys.ArrowDown) iz--; if (keys.KeyA || keys.ArrowLeft) ix++; if (keys.KeyD || keys.ArrowRight) ix--; }
  if (can && touch.joy !== null && Math.hypot(touch.jx, touch.jy) > 0.2) { ix -= touch.jx; iz -= touch.jy; } // joystick ảo
  const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
  let dx = sy * iz + cy * ix, dz = cy * iz - sy * ix; const dl = Math.hypot(dx, dz);
  if (dl > 0) { dx /= dl; dz /= dl; }
  const attacking = me.fighter.attacking;
  // chuột phải: ngắm · Q: khiên
  const wantBlock = can && !V && mouse.r && !attacking && L.swapT <= 0 && !L.broken && me.sh > 1;
  if (wantBlock !== L.blocking) { L.blocking = wantBlock; sendState(true); }
  let speed = C.SPEED * S.spdMul(me) * (V ? V.speed : wpn.wt) * (L.blocking ? 0.5 : 1) * (attacking && !V ? 0.6 : 1) * (L.speedT > 0 ? 1.8 : 1) * (L.buffT > 0 && L.buffK ? 1 + (L.buffK.spd || 0) : 1) * (1 + (L.kaio || 0) * SPS.orangegi.r.spd) * (L.slowT > 0 ? L.slowK || 0.5 : 1) * (L.aiming ? (V ? 0.8 : 0.55) : 1) * (L.hover && !V ? 1 + ((cSkill() || {}).spd || 0) : 1) * (L.wchair && !V ? 1.15 : 1) * (L.horse && !V ? 1 + ((cSkill() || {}).spd || 0) : 1) * (L.orbT && (orbK() || {}).qin ? 0.45 : 1); // Tần Thủy Hoàng: vừa tụ chưởng vừa đi chậm · Superman, Iron Man: bay nhanh hơn · Yasuo xe lăn: lăn nhanh hơn
  if (!me.alive || L.chargeT > 0) speed = 0;
  if (L.freezeT > 0 || L.rootT > 0) { speed = 0; L.vx = L.vz = 0; L.dashT = 0; } // đóng băng / đứng im
  const grounded = L.grounded, k = Math.min(1, dt * (V ? 3.5 : grounded ? 14 : 4));
  L.vx += (dx * speed - L.vx) * k; L.vz += (dz * speed - L.vz) * k;
  if (L.dashT > 0) { L.vx = L.dvx; L.vz = L.dvz; }
  if (L.spinT > 0) { // Levi xoay chém: đi theo phím di chuyển, không bấm thì giữ hướng cũ
    L.spinT -= dt;
    if (!me.alive || L.freezeT > 0 || L.rootT > 0) L.spinT = 0;
    else { if (dl > 0) L.spinYaw = Math.atan2(dx, dz); L.vx = Math.sin(L.spinYaw) * L.spinV; L.vz = Math.cos(L.spinYaw) * L.spinV; }
  }
  L.kx *= Math.exp(-dt * 6); L.kz *= Math.exp(-dt * 6);
  L.x += (L.vx + L.kx) * dt; L.z += (L.vz + L.kz) * dt;
  L.vy -= 24 * (g.grav || 1) * dt; const prevY = L.y; L.y += L.vy * dt; // g.grav: Trạm Không Gian trọng lực thấp
  const gy = S.groundAt(g.map, L.x, L.z, Math.max(prevY, L.y));
  if (L.y <= gy) { L.y = gy; L.vy = 0; L.grounded = true; L.airJ = 0; } else L.grounded = false;
  if (L.odmCap > 0) { if (L.grounded) L.odmCap = 0; else if (L.y > L.odmCap) { L.y = L.odmCap; if (L.vy > 0) L.vy = 0; } } // bộ cơ động: tối đa 5 m
  if (L.hangT > 0) { L.hangT -= dt; L.y += (L.hangY - L.y) * Math.min(1, dt * 12); L.vy = 0; L.grounded = false; } // bị giữ trên không
  if (L.hover && me.alive && !L.veh) { L.y = prevY + (gy + (L.hoverH || 1) - prevY) * Math.min(1, dt * 4); L.vy = 0; L.grounded = true; } // Iron Man / Superman bay cách đất K.h m
  if (L.rush) moveRush(dt);
  if (L.yank) moveYank(dt);
  if (me.alive && !V && dl > 0 && !L.rush && !L.hover && L.stunT <= 0 && !(L.freezeT > 0) && !(L.rootT > 0) && L.dashT <= 0 && !(L.bpUntil > performance.now())) { // đi thẳng vào tường / vật cao thì trèo lên, tới đỉnh thì bước lên nóc
    for (const c of g.map.cols) {
      if (c.tw || c.nc || L.y >= c.h - 0.2) continue;
      const ox = L.x - c.x, oz = L.z - c.z, d = Math.hypot(ox, oz);
      if (d > c.r + C.PLAYER_R + 0.12 || d < 1e-4 || (-ox * dx - oz * dz) / d < 0.5) continue;
      L.vy = Math.max(L.vy, 6.5); L.grounded = false; L.airJ = 0; L.climbT = 0.2; break;
    }
  }
  if (me.alive && !(L.rush && L.rush.leap)) S.resolveCircles(g.map, L, V ? V.r : C.PLAYER_R);
  if (me.alive) zombieClamp(g, L);
  const moving = dl > 0 && !L.blocking;
  const aiming = attacking || L.blocking || L.aimT > 0 || L.aiming || L.chargeT > 0 || (view.fp && !V);
  if (me.alive) {
    if (aiming) L.yaw = lerpAngle(L.yaw, camYaw, dt * 22);
    else if (moving) L.yaw = lerpAngle(L.yaw, Math.atan2(dx, dz), dt * (V ? 6 : 13));
    // tự động đánh khi giữ chuột
    if (can && mouse.l) tryAttack();
  }
  if (L.rush) L.yaw = L.rush.yaw;
  L.sp = Math.min(V ? 4 : L.speedT > 0 ? 2.2 : 1.5, Math.hypot(L.vx, L.vz) / C.SPEED);
  if (L.speedT > 0 && L.sp > 0.3 && Math.random() < 0.6) burst(L.x, L.y + 0.4 + Math.random(), L.z, '#ffe14d', 1, 1, 0.35, 0.12, 0);
  me.x = L.x; me.y = L.y; me.z = L.z; me.yaw = L.yaw;
  me.flags = (L.blocking ? C.F_BLOCK : 0) | (L.grounded ? C.F_GROUND : 0) | (L.dashT > 0 ? C.F_DASH : 0);
  me.sp = L.sp; me.slot = L.slot;
  if (L.dashT > 0 && Math.random() < 0.7) burst(L.x, L.y + 0.8, L.z, me.profile.outfit === 'bladecaptain' ? '#0b0a0f' : '#ffffff', 1, 1.5, 0.3, 0.14, 0);
  sendState(false);
}
function sendState(force) {
  const g = game, L = g.L, me = g.me, t = performance.now();
  if (!force && t - g.lastSend < 50) return;
  g.lastSend = t;
  send({ t: 'st', x: +L.x.toFixed(2), y: +L.y.toFixed(2), z: +L.z.toFixed(2), yaw: +L.yaw.toFixed(2), sp: +L.sp.toFixed(2), f: me.flags, s: L.slot });
}
function titanNow(p) {
  if (!p) return false;
  if (p === game.me) return !!(game.L.buffT > 0 && game.L.buffK && game.L.buffK.titan);
  return !!(p.buffT > 0 && p.buffK && p.buffK.titan);
}
function tryAttack() {
  const g = game, L = g.L, me = g.me;
  if (!me.alive || L.rush || L.stunT > 0 || L.freezeT > 0 || L.swapT > 0 || L.blocking || L.cd > 0 || L.chargeT > 0 || performance.now() < g.cdEnd || me.fighter.attacking) return;
  if (L.veh) { const v = g.veh.get(L.veh); if (v && !VEH[v.k].canAtk) return; }
  let wk = titanNow(me) ? 'titanfist' : me.profile.weapons[L.slot], w = W[wk];
  const empty = w.type === 'ranged' && g.ammo[L.slot] <= 0;
  if (empty) { // hết đạn: đập bằng báng súng (sát thương như tay không)
    wk = 'fist'; w = W.fist;
    if (g.t > g.emptyT) { g.emptyT = g.t + 5; toast('🔸 Hết đạn! Tìm hộp đạn màu cam (đang đánh bằng báng).'); tone(180, 0.08, 'square', 0.07); }
  }
  let yaw = camYaw, pitch;
  if ((w.type === 'ranged' && (L.aiming || view.fp)) || (L.hover && !L.veh)) [yaw, pitch] = aimShot(); // đang bay: đánh / bắn theo tâm màn hình (chúc xuống được)
  L.cd = w.cd / ((L.aspT > 0 ? L.asp || 1 : 1) * heroAspMul()); L.yaw = yaw; L.aimT = 0.6; if (!(L.cloakT > 0)) L.invisT = 0; // tấn công làm lộ diện
  const mv = w.type !== 'melee' || L.veh ? undefined : !L.grounded ? 'air' : g.t - (L.dashAt || -9) < 0.5 ? 'dash' : undefined;
  if (mv === 'dash') { L.dashT = Math.max(L.dashT, 0.12); L.dvx = Math.sin(yaw) * 13; L.dvz = Math.cos(yaw) * 13; }
  let d;
  if (empty) { me.fighter.playAnim('thrust', w.dur); d = w.dur * w.hit; }
  else if (wk === 'shackles' && g.pburst > 0) { g.pburst--; me.fighter.playAnim('chainspin', 0.55); d = 0.55 * 0.4; chainWhirl(me, d); }
  else { d = me.fighter.playAttack(wk, mv); if (w.type === 'ranged') { g.ammo[L.slot]--; updateHud(); } }
  const msg = { t: 'atk', s: L.slot, y: +yaw.toFixed(3) };
  if (mv) msg.mv = mv;
  if (pitch !== undefined) msg.p = +pitch.toFixed(3);
  send(msg);
  heroAttack(wk, mv);
  later(d, () => attackFx(me, wk, 1, mv));
}
// hướng bắn chính xác theo tâm ngắm: tia từ camera, dừng ở kẻ địch đầu tiên nằm trên tia (tối đa 90 m)
const aimDir = new THREE.Vector3();
function aimShot() {
  const g = game, L = g.L, cp = g.cam.position;
  g.cam.getWorldDirection(aimDir);
  let D = 300;
  for (const o of [...g.players.values(), ...g.mobs.values()]) {
    if (!o.alive || o === g.me || isAlly(o)) continue;
    const big = o.k === 'boss', cy = o.y + (big ? 2.2 : 1.1);
    const ox = o.x - cp.x, oy = cy - cp.y, oz = o.z - cp.z, t = ox * aimDir.x + oy * aimDir.y + oz * aimDir.z;
    if (t < 1 || t > D) continue;
    const ex = ox - aimDir.x * t, ey = oy - aimDir.y * t, ez = oz - aimDir.z * t;
    if (Math.hypot(ex, ey * 0.6, ez) < (big ? 1.6 : 0.75)) D = t;
  }
  if (aimDir.y < -0.02) { const gy = S.groundAt(g.map, L.x, L.z, 0) + 0.9; if (cp.y > gy) D = Math.max(1, Math.min(D, (gy - cp.y) / aimDir.y)); } // tâm ngắm chúc xuống đất: nhắm vào điểm chạm đất
  const ax = cp.x + aimDir.x * D, ay = cp.y + aimDir.y * D, az = cp.z + aimDir.z * D;
  const y0 = Math.atan2(ax - L.x, az - L.z);
  const mx = L.x + Math.sin(y0) * 0.7, my = L.y + (L.veh ? 2.0 : 1.35), mz = L.z + Math.cos(y0) * 0.7;
  return [Math.atan2(ax - mx, az - mz), Math.atan2(ay - my, Math.hypot(ax - mx, az - mz))];
}
// kỹ năng thần thoại – ô 0 = phím F, ô 1 = phím G
function trySkill(sl) {
  const g = game, L = g.L, me = g.me, k = g.skills[sl];
  if (k && me && me.alive) { if ((game.L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + game.L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; } }
  if (!k || !me || !me.alive || L.skCd[sl] > 0 || L.stunT > 0 || L.freezeT > 0 || performance.now() < g.cdEnd || g.over) {
    if (k && L.skCd[sl] > 0) toast('⏳ Kỹ năng hồi chiêu: ' + L.skCd[sl].toFixed(1) + 's');
    else if (!k && me && me.alive) toast('🔒 Ô ' + (sl ? 'G' : 'F') + ' chưa có kỹ năng – hãy mở rương đỏ (thần thoại)!');
    return;
  }
  L.skCd[sl] = C.SKILL_CD;
  const msg = { t: 'skill', s: sl, y: +camYaw.toFixed(3) };
  if (k === 'jump') {
    L.vy = 17; L.grounded = false; L.kx += Math.sin(L.yaw) * 3; L.kz += Math.cos(L.yaw) * 3;
    groundRing(L.x, L.y, L.z, '#9ad0ff', 3, 0.6); burst(L.x, L.y + 0.2, L.z, '#ffffff', 14, 5, 0.5, 0.12, 4); sfx.jump();
  } else if (k === 'blink') {
    if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
    const [nx, nz] = S.blinkDest(g.map, L.x, L.z, camYaw, 11);
    blinkFx(L.x, L.y, L.z); L.x = nx; L.z = nz; L.vx = L.vz = 0; L.y = S.groundAt(g.map, nx, nz, L.y + 0.5); blinkFx(nx, L.y, nz); sfx.blink();
    msg.x2 = +nx.toFixed(2); msg.z2 = +nz.toFixed(2);
  } else if (k === 'speed') { L.speedT = 4; burst(L.x, L.y + 0.5, L.z, '#ffe14d', 16, 5, 0.5, 0.12, 0); sfx.speed(); }
  else if (k === 'invis') L.invisT = 5;
  else if (k === 'god') L.godT = 5;
  else if (k === 'fireball') { L.yaw = camYaw; L.aimT = 0.6; L.invisT = 0; }
  else if (k === 'kame') { L.yaw = camYaw; L.chargeT = 0.75; L.aimT = 1.2; L.invisT = 0; }
  send(msg);
  if (k === 'blink') { me.x = L.x; me.z = L.z; sendState(true); }
  updateHud();
}
// phím R: ưu tiên tương tác (xe, rương, vũ khí dưới đất); không có gì ở gần thì tung chiêu R nếu nhân vật có
function pressR() {
  const g = game, K = g.me && SPS[g.me.profile.outfit];
  if (K && K.r && !g.L.veh && !g.nearDrop && !g.nearChest && !g.nearVeh) skillR();
  else tryPickup();
}
// F: uống bia – giải choáng, đóng băng, làm chậm, thiêu đốt (dùng được cả khi đang bị khống chế)
// Yasuo phím X: ngồi xe lăn (đang dính hiệu ứng xấu thì X vẫn là uống bia)
function tryWheelchair() {
  const g = game, L = g.L, me = g.me; if (!me || !me.alive || g.over || performance.now() < g.cdEnd) return;
  if (L.stunT > 0 || L.freezeT > 0 || L.slowT > 0 || L.bleedT > 0 || L.weakT > 0 || L.rootT > 0) return tryBeer();
  send({ t: 'wchair' });
}
function onWheelchair(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  p.wchair = !!m.on; if (p === g.me) g.L.wchair = p.wchair;
  burst(p.x, 0.6, p.z, '#b8c0cc', 10, 3, 0.5, 0.1, 2);
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 40) dmgText(p.x, p.y + 2.4, p.z, p.wchair ? '♿ Lên xe lăn' : '🚶 Đứng dậy', 'spn');
}
function buildWheelchair() {
  const g = new THREE.Group(), FR = '#2a2c34', MET = '#b8c0cc', SEAT = '#1a3a8a', wheels = [];
  const add = (geo, col, x, y, z, rx = 0, ry = 0, rz = 0, par = g) => put(par, M(geo, col, { outline: true, ot: 1.06 }), x, y, z, rx, ry, rz);
  add(G.box(0.5, 0.05, 0.46), SEAT, 0, 0.5, 0);                     // đệm ngồi
  add(G.box(0.5, 0.46, 0.04), SEAT, 0, 0.78, -0.25, -0.1);           // lưng tựa
  for (const s of [-1, 1]) {
    add(G.cyl(0.018, 0.018, 0.62, 8), MET, s * 0.25, 0.8, -0.27, -0.1);          // cột lưng
    add(G.cyl(0.022, 0.022, 0.14, 8), '#111114', s * 0.25, 1.1, -0.35, Math.PI / 2 - 0.3); // tay đẩy
    add(G.box(0.05, 0.03, 0.36), FR, s * 0.27, 0.7, -0.02);                      // tay vịn
    add(G.cyl(0.016, 0.016, 0.2, 8), MET, s * 0.27, 0.6, 0.12);
    add(G.box(0.03, 0.03, 0.6), MET, s * 0.25, 0.47, 0.04);                     // khung ghế
    add(G.cyl(0.016, 0.016, 0.42, 8), MET, s * 0.2, 0.28, 0.3, -0.35);           // khung để chân
    add(G.box(0.16, 0.02, 0.12), FR, s * 0.11, 0.1, 0.42);                       // bàn để chân
    add(G.cyl(0.07, 0.07, 0.04, 12), '#111114', s * 0.2, 0.07, 0.32, 0, 0, Math.PI / 2); // bánh xe nhỏ trước
    const w = new THREE.Group(); put(g, w, s * 0.32, 0.3, -0.06);
    put(w, M(G.tor(0.3, 0.028, 24), '#141418'), 0, 0, 0, 0, Math.PI / 2, 0);   // lốp
    put(w, M(G.tor(0.255, 0.01, 24), MET), s * 0.035, 0, 0, 0, Math.PI / 2, 0); // vành tay đẩy
    for (let i = 0; i < 6; i++) put(w, M(G.box(0.008, 0.56, 0.008), MET), 0, 0, 0, (i * Math.PI) / 6); // nan hoa
    add(G.cyl(0.04, 0.04, 0.06, 10), MET, 0, 0, 0, 0, 0, Math.PI / 2, w);
    wheels.push(w);
  }
  g.userData.wheels = wheels; return g;
}
function updateWheelchair(p, on, f) {
  if (on && !p.chair) { p.chair = buildWheelchair(); game.scene.add(p.chair); p.chair.userData.px = p.x; p.chair.userData.pz = p.z; }
  if (!p.chair) return;
  p.chair.visible = on && f.group.visible;
  if (!on) return;
  const u = p.chair.userData, mv = Math.hypot(p.x - u.px, p.z - u.pz); u.px = p.x; u.pz = p.z;
  p.chair.position.set(p.x, p.y, p.z); p.chair.rotation.y = p.yaw;
  if (mv < 3) for (const w of u.wheels) w.rotation.x += mv / 0.3;
}
function tryBeer() {
  const g = game, L = g.L, me = g.me; if (!me || !me.alive || g.over || performance.now() < g.cdEnd || (L.beerCd || 0) > 0) return;
  L.beerCd = C.BEER_CD; L.stunT = 0; L.freezeT = 0; L.slowT = 0; L.bleedT = 0; L.weakT = 0; me.fighter.stun(0);
  send({ t: 'beer' }); updateHud();
}
function onBeer(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  p.freezeT = p.bleedT = p.weakT = p.slowT = p.stunT = 0; p.fighter.stun(0);
  if (p === g.me) { const L = g.L; L.stunT = L.freezeT = L.slowT = L.bleedT = L.weakT = 0; L.beerCd = Math.max(L.beerCd || 0, C.BEER_CD - 0.3); }
  p.fighter.playAnim('drink', 1.1);
  const mug = new THREE.Group(); // cốc bia tạm trên tay trái
  put(mug, M(G.cyl(0.075, 0.065, 0.17, 12), '#e0a21e', { outline: true, ot: 1.07 }), 0, 0.03, 0.08); put(mug, M(G.cyl(0.08, 0.078, 0.06, 12), '#fff6dc', { outline: true, ot: 1.07 }), 0, 0.14, 0.08);
  p.fighter.L.hand.add(mug); later(1.1, () => { if (mug.parent) mug.parent.remove(mug); });
  for (let i = 0; i < 4; i++) later(0.3 + i * 0.2, () => burst(p.x, p.y + 1.8, p.z, i % 2 ? '#fff6d8' : '#ffc63a', 8, 2.5, 0.7, 0.11, 6));
  burst(p.x, p.y + 1.2, p.z, '#ffffff', 14, 4, 0.6, 0.14, -1);
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 40) tone(700, 0.25, 'sine', 0.07, -300);
  if (p === g.me) updateHud();
}
// chiêu thứ hai (phím 4 / ô 4 trên màn hình)
// Bấm liền 2 chiêu: chiêu thứ 2 được nhớ lại (0,9 s) và tự chạy ngay khi chiêu trước xong, không bị khựng
const castLocked = () => { const L = game && game.L; return !!(L && (L.rush || (L.blinkGap || 0) > 0 || (L.cGap || 0) > 0)); };
function castKey(fn) {
  if (!game || !game.L) return;
  if (castLocked()) { game.L.buf = { fn, until: performance.now() + 900 }; return; }
  game.L.buf = null; fn();
}
function runCastBuf() {
  const L = game.L, b = L.buf; if (!b) return;
  if (performance.now() > b.until || !game.me || !game.me.alive) { L.buf = null; return; }
  if (castLocked() || L.stunT > 0 || L.freezeT > 0) return;
  L.buf = null; b.fn();
}
function skillR() {
  const K = game.me && SPS[game.me.profile.outfit];
  if (!K || !K.r) return;
  if (K.r.kind === 'rush') tryRush(true); else trySpecial(true);
}
// mục tiêu cho chiêu lao tới: kẻ địch gần hướng nhìn nhất trong tầm
function rushTarget(K) {
  const g = game, L = g.L;
  let tg = null, best = Infinity;
  for (const o of [...g.players.values(), ...g.mobs.values()]) {
    if (!o.alive || o === g.me || isAlly(o) || (o.mob && o.owner === net.id) || (!o.mob && (o.flags & C.F_INVIS)) || o.invisT > 0) continue;
    const dx = o.x - L.x, dz = o.z - L.z, d = Math.hypot(dx, dz);
    if (d > K.range + (o.k === 'boss' ? 1 : 0) || (!K.leap && S.lineBlocked(g.map, L.x, L.z, o.x, o.z))) continue;
    let da = Math.atan2(dx, dz) - camYaw; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (da < 1.15 && da * 8 + d < best) { best = da * 8 + d; tg = o; }
  }
  return tg;
}
function tryRush(second) {
  const g = game, L = g.L, me = g.me; if (!me || !me.alive || g.over || performance.now() < g.cdEnd) return;
  const base = SPS[me.profile.outfit], K = base && (second ? base.r : base); if (!K) return;
  if ((game.L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + game.L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  const cd = second ? L.rCd : L.spCd;
  if (cd > 0) { toast('⏳ ' + K.name + ' hồi chiêu: ' + cd.toFixed(1) + 's'); return; }
  if (L.stunT > 0 || L.freezeT > 0 || L.rush) return;
  const o = rushTarget(K);
  if (!o) { toast('🎯 Không có mục tiêu trong ' + K.range + ' m – hãy quay mặt về phía đối thủ'); return; }
  if (second) L.rCd = K.cd; else L.spCd = K.cd;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK; L.dashT = 0;
  L.yaw = me.yaw = Math.atan2(o.x - L.x, o.z - L.z);
  if (K.god) L.godT = K.god / 1000; // Toji: miễn nhiễm mọi sát thương
  if (K.blink) { // hiện ra ngay sau lưng mục tiêu
    const b = behindPos(o, 0.9); blinkFx(L.x, L.y, L.z); L.x = b.x; L.z = b.z; L.y = S.groundAt(g.map, b.x, b.z, o.y + 0.5); blinkFx(L.x, L.y, L.z); sfx.blink();
    L.yaw = me.yaw = Math.atan2(o.x - L.x, o.z - L.z); me.x = L.x; me.z = L.z;
  }
  L.rush = { tg: o.id, t: 0, dur: (K.time + ((K.hits || 1) - 1) * (K.every || 0)) / 1000, sx: L.x, sy: L.y, sz: L.z, tx: o.x, ty: o.y, tz: o.z, yaw: L.yaw, leap: K.leap || 0, blink: K.blink || 0 };
  sendState(true);
  send({ t: 'sp', r: second ? 1 : 0, tg: o.id, y: +L.yaw.toFixed(3) });
  updateHud();
}
// tự di chuyển trong lúc lao / nhảy, bám theo mục tiêu
function behindPos(o, gap) { // điểm ngay sau lưng o (theo hướng o đang nhìn)
  const yaw = o.yaw || 0, d = gap + (o.k === 'boss' ? 1.6 : C.PLAYER_R), h = game.map.half - 1;
  const b = { x: Math.max(-h, Math.min(h, o.x - Math.sin(yaw) * d)), z: Math.max(-h, Math.min(h, o.z - Math.cos(yaw) * d)) };
  S.resolveCircles(game.map, b, C.PLAYER_R); return b;
}
// bị kéo / cuốn trôi tới một điểm (server gửi 'yank'): trượt nhanh, không tự điều khiển được
function moveYank(dt) {
  const g = game, L = g.L, Y = L.yank;
  if (!g.me.alive) { L.yank = null; return; }
  Y.t += dt; const u = Math.min(1, Y.t / Y.dur), e = 1 - (1 - u) * (1 - u);
  L.x = Y.sx + (Y.tx - Y.sx) * e; L.z = Y.sz + (Y.tz - Y.sz) * e;
  L.vx = L.vz = L.kx = L.kz = 0;
  if (Math.random() < 0.6) burst(L.x, L.y + 0.5, L.z, '#bfe8ff', 1, 2, 0.4, 0.14, 2);
  if (u >= 1) { L.yank = null; sendState(true); }
}
function moveRush(dt) {
  const g = game, L = g.L, R = L.rush;
  if (!g.me.alive || L.freezeT > 0) { L.rush = null; return; }
  const o = ent(R.tg);
  if (R.blink) { // đứng sau lưng mục tiêu mà chém (bám theo nếu nó di chuyển)
    R.t += dt; L.vx = L.vz = L.kx = L.kz = 0;
    if (o && o.alive && Math.hypot(o.x - L.x, o.z - L.z) > 2.6 + (o.k === 'boss' ? 1.6 : 0) && Math.hypot(o.x - L.x, o.z - L.z) < 9) { const b = behindPos(o, 0.9); L.x = b.x; L.z = b.z; }
    if (o) R.yaw = Math.atan2(o.x - L.x, o.z - L.z);
    if (R.air && o) { L.y = o.y; L.vy = 0; L.grounded = false; }
    if (R.t >= R.dur) { L.rush = null; sendState(true); }
    return;
  }
  if (o && o.alive) { R.tx = o.x; R.ty = o.y; R.tz = o.z; }
  R.t += dt;
  const u = Math.min(1, R.t / R.dur), e = R.leap ? u : u * u * (3 - 2 * u);
  const dx = R.tx - R.sx, dz = R.tz - R.sz, d = Math.hypot(dx, dz) || 1;
  const gap = Math.min(d, (R.leap ? 0.7 : 1.15) + (o && o.k === 'boss' ? 1.1 : 0));
  const ex = R.tx - (dx / d) * gap, ez = R.tz - (dz / d) * gap;
  L.x = R.sx + (ex - R.sx) * e; L.z = R.sz + (ez - R.sz) * e;
  L.y = R.sy + (R.ty - R.sy) * u + (R.leap ? Math.sin(u * Math.PI) * R.leap : 0);
  L.vx = L.vz = L.kx = L.kz = L.vy = 0; L.grounded = !R.leap;
  R.yaw = Math.atan2(R.tx - L.x, R.tz - L.z);
  if (!R.leap && Math.random() < 0.9) burst(L.x, L.y + 1, L.z, '#ffb060', 2, 2, 0.35, 0.16, 0);
  if (u >= 1) { L.y = S.groundAt(g.map, L.x, L.z, L.y + 0.5); L.rush = null; S.resolveCircles(g.map, L, C.PLAYER_R); sendState(true); }
}
// hiệu ứng chiêu lao tới / đạp xuống
function onRush(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45;
  if (near) spName(m.x, m.y + 2.9, m.z, K);
  groundRing(m.x, m.y, m.z, K.c, 2.2, 0.5); burst(m.x, m.y + 0.4, m.z, '#ffffff', 16, 6, 0.5, 0.14, 3);
  if (K.blink) { onBlinkStrike(m, p, K, near); return; }
  p.fighter.playAnim(K.anim || (K.leap ? 'stomp' : 'superpunch'), K.time / 1000 + (K.leap ? 0.4 : 0.36));
  if (K.fire) { for (let i = 0; i < 6; i++) later((K.time / 1000) * (i / 6), () => burst(p.x, p.y + 0.5, p.z, i % 2 ? '#ff6a1a' : '#ffd23a', 6, 2.5, 0.4, 0.18, -2));
    later(K.time / 1000, () => { const t = ent(m.tg); if (!t) return; for (let i = 0; i < 16; i++) later(i * 0.025, () => burst(t.x, t.y + i * 0.28, t.z, i % 2 ? '#ff6a1a' : '#ffd23a', 7, 2.5, 0.45, 0.22, -3)); }); }
  const o = ent(m.tg);
  if (K.leap && o) warnDisk(o.x, o.z, K.rad, K.time / 1000, K.c);
  if (near) { if (K.leap) sfx.jump(); else sfx.dash(); }
  later(K.time / 1000, () => {
    const t = ent(m.tg); if (!t) return;
    const hx = t.x, hy = t.y, hz = t.z, close = Math.hypot(hx - g.L.x, hz - g.L.z) < 40;
    if (K.leap) {
      groundRing(hx, hy, hz, '#ffffff', K.rad + 1.5, 0.55); groundRing(hx, hy, hz, K.c, K.rad, 0.75);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; burst(hx + Math.sin(a) * 1.4, hy + 0.2, hz + Math.cos(a) * 1.4, i % 2 ? '#8a7a6a' : K.c, 3, 6, 0.7, 0.18, 9); }
    } else {
      boom(hx, hy + 0.3, hz, 1.8, K.c, 0); burst(hx, hy + 1.2, hz, '#ffffff', 30, 10, 0.5, 0.17, 0);
      for (let i = 0; i < 3; i++) crescent(hx, hy, hz, m.yaw + (i - 1) * 0.5, i === 1 ? '#ffffff' : K.c, 2.6, 120, (i - 1) * 0.3, 0.35);
    }
    if (close) { sfx.smash(); sfx.boom(0.8); g.shake = Math.max(g.shake, p === g.me ? 0.8 : 0.4); }
  });
}
// dịch chuyển ra sau lưng mục tiêu rồi chém (Toji: 1 nhát câm lặng · Kiếm sĩ tam đao: 5 nhát)
function onBlinkStrike(m, p, K, near) {
  const g = game, n = K.hits || 1;
  if (p !== g.me) { blinkFx(m.x, m.y, m.z); const o = ent(m.tg); if (o) { const b = behindPos(o, 0.9); blinkFx(b.x, o.y, b.z); p.x = p.tx = b.x; p.z = p.tz = b.z; } if (near) sfx.blink(); }
  for (let i = 0; i < n; i++) later((K.time + i * (K.every || 0)) / 1000 - 0.12, () => {
    if (!game) return;
    p.fighter.playAnim(i % 2 ? 'sweep' : 'slash', Math.max(0.3, (K.every || 300) / 1000 + 0.12));
    later(0.12, () => {
      const t = ent(m.tg); if (!game || !t) return;
      const yaw = Math.atan2(t.x - p.x, t.z - p.z), hy = t.y + (t.k === 'boss' ? 1.4 : 0);
      for (let j = 0; j < 3; j++) crescent(t.x, hy, t.z, yaw + (j - 1) * 0.5 + i * 1.1, j === 1 ? '#ffffff' : K.c, 2.4, 150, (i % 2 ? 0.8 : -0.8) + (j - 1) * 0.25, 0.3);
      burst(t.x, hy + 1.1, t.z, '#ffffff', 16, 8, 0.4, 0.13, 0); burst(t.x, hy + 1.1, t.z, K.c, 12, 6, 0.5, 0.13, 0);
      if (Math.hypot(t.x - g.L.x, t.z - g.L.z) < 40) { sfx.swing(); if (i === n - 1) { sfx.smash(); g.shake = Math.max(g.shake, p === g.me ? 0.6 : 0.3); } }
    });
  });
}
// Thân thể bất phàm: dịch chuyển nhiều lần liên tiếp (đếm lượt ở L.spCh / L.rCh)
function tryBlinkSp(K, second) {
  const g = game, L = g.L, me = g.me; if (!me || !me.alive || g.over || performance.now() < g.cdEnd) return;
  if ((game.L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + game.L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  const ck = second ? 'rCh' : 'spCh', cdk = second ? 'rCd' : 'spCd';
  if (L[cdk] > 0) { toast('⏳ ' + K.name + ' hồi chiêu: ' + L[cdk].toFixed(1) + 's'); return; }
  if (L.stunT > 0 || L.freezeT > 0 || L.rush || (L.blinkGap || 0) > 0) return;
  if (!(L[ck] > 0)) L[ck] = K.charges;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  const [nx, nz] = S.blinkDest(g.map, L.x, L.z, camYaw, K.dist);
  blinkFx(L.x, L.y, L.z); afterimage(me, L.x, L.y, L.z, L.yaw, K.c);
  L.x = nx; L.z = nz; L.vx = L.vz = L.kx = L.kz = 0; L.y = S.groundAt(g.map, nx, nz, L.y + 0.5); L.yaw = me.yaw = camYaw; blinkFx(nx, L.y, nz); sfx.blink();
  L[ck]--; L.blinkGap = 0.16; L.invisT = 0;
  if (L[ck] <= 0) L[cdk] = K.cd;
  send({ t: 'sp', r: second ? 1 : 0, y: +camYaw.toFixed(3), x2: +nx.toFixed(2), z2: +nz.toFixed(2) });
  me.x = L.x; me.z = L.z; sendState(true); updateHud();
}
// Levi: phóng móc bay vút lên, 5 lượt
function tryFly(K, second) {
  const g = game, L = g.L, me = g.me; if (!me || !me.alive || g.over || performance.now() < g.cdEnd) return;
  if ((L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  const ck = second ? 'rCh' : 'spCh', cdk = second ? 'rCd' : 'spCd';
  if (L[cdk] > 0) { toast('⏳ ' + K.name + ' hồi chiêu: ' + L[cdk].toFixed(1) + 's'); return; }
  if (L.stunT > 0 || L.freezeT > 0 || L.rootT > 0 || L.rush || (L.blinkGap || 0) > 0) return;
  if (!(L[ck] > 0)) L[ck] = K.charges;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  const odmG = S.groundAt(g.map, L.x, L.z, L.y); if (L.grounded || !(L.odmCap > 0)) L.odmCap = odmG + (K.cap || 5); // trần K.cap m (6 m) tính từ mặt đất, đu nhiều lần cũng không vượt
  L.vy = Math.min(K.up, Math.sqrt(48 * Math.max(0, L.odmCap - L.y))); L.grounded = false; L.dashT = K.dash || 0.4; L.dvx = Math.sin(camYaw) * K.fwd; L.dvz = Math.cos(camYaw) * K.fwd;
  L.yaw = me.yaw = camYaw; L[ck]--; L.blinkGap = 0.25; L.invisT = 0;
  if (L[ck] <= 0) L[cdk] = g.demo ? 1.2 : K.cd;
  send({ t: 'sp', r: second ? 1 : 0, y: +camYaw.toFixed(3) }); sendState(true); updateHud();
}
function odmFlyFx(m, p) {
  const g = game, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
  for (const s of [-1, 1]) { // hai dây cáp móc lên phía trước
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 5), bmat('#0b0a0f'));
    const end = new THREE.Vector3(m.x + fx * 7 + fz * s * 1.2, m.y + 2.5, m.z + fz * 7 - fx * s * 1.2), a = new THREE.Vector3(), d = new THREE.Vector3();
    addFx(cable, 0.4, () => { a.set(p.x + fz * s * 0.27, p.y + 0.78, p.z - fx * s * 0.27); d.copy(end).sub(a); const l = d.length(); cable.scale.y = l; cable.position.copy(a).addScaledVector(d, 0.5); cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); });
  }
  for (let i = 0; i < 6; i++) later(i * 0.06, () => burst(p.x - fx * 0.4, p.y + 0.8, p.z - fz * 0.4, i % 2 ? '#0b0a0f' : '#3a3844', 6, 2.5, 0.45, 0.065, -1));
  p.fighter.playAnim('dashslash', 0.45);
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) sfx.dash();
}
// C: Dòng máu Ackerman
function ackermanFx(p, K) {
  const g = game; p.powT = p.rageT = K.dur; p.rageCol = '#ff1414'; if (p === g.me) { g.L.powT = K.dur; g.L.powA = K.atk; }
  p.fighter.playAnim('scream', 0.9); groundRing(p.x, p.y, p.z, '#0b0a0f', 4, 0.8); burst(p.x, p.y + 1.2, p.z, '#0b0a0f', 24, 6, 0.6, 0.06, -2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; zigzag3(p.x, p.y + 1.2, p.z, p.x + Math.sin(a) * 1.8, p.y + 0.3 + Math.random() * 2, p.z + Math.cos(a) * 1.8, '#050407', 0.22); }
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { spName(p.x, p.y + 2.9, p.z, K); sfx.roar(); }
}
// Phi Giáp: bật / tắt bay
function hoverSet(p, on, K) {
  p.hover = on; if (p === game.me) { game.L.hover = on; game.L.hoverH = K.h || 1; }
  groundRing(p.x, 0, p.z, K.c, 2.4, 0.5); burst(p.x, p.y + 0.1, p.z, on ? '#ffd27a' : '#cfcfcf', 20, 4, 0.6, 0.1, on ? 6 : -1);
  if (Math.hypot(p.x - game.L.x, p.z - game.L.z) < 45) { if (on) { spName(p.x, p.y + 3, p.z, K); sfx.dash(); } else noise(0.2, 0.15, 800); }
}
function missileFx(m, p, K) {
  const g = game, tg = m.tg ? ent(m.tg) : null, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
  if (p.fighter.mech) p.fighter.mech.podT = 1.4;
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { spName(p.x, p.y + 3, p.z, K); sfx.launch(); }
  for (let i = 0; i < K.n; i++) {
    const s = i % 2 ? 1 : -1, grp = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8), bmat('#d8dde6'));
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), bmat('#c8202a')); nose.position.y = 0.29; grp.add(body, nose);
    const a = new THREE.Vector3(p.x + fz * s * 0.35, p.y + 1.75, p.z - fx * s * 0.35);
    const up = new THREE.Vector3(a.x + fz * s * (2 + i) - fx * 1.5, a.y + 4 + (i >> 1) * 1.5, a.z - fx * s * (2 + i) - fz * 1.5);
    const end = new THREE.Vector3(), q = new THREE.Vector3(), prev = new THREE.Vector3().copy(a), dur = 0.75 + i * 0.14;
    let n = 0;
    addFx(grp, dur, (u) => {
      end.set(tg && tg.alive ? tg.x : m.x, (tg && tg.alive ? tg.y : 0) + 0.9, tg && tg.alive ? tg.z : m.z);
      const v = u * u * 0.4 + u * 0.6, w = 1 - v;
      q.set(0, 0, 0).addScaledVector(a, w * w).addScaledVector(up, 2 * w * v).addScaledVector(end, v * v);
      grp.position.copy(q); prev.subVectors(q, prev); if (prev.lengthSq() > 1e-6) grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), prev.normalize()); prev.copy(q);
      if (n++ % 2 === 0) { burst(q.x, q.y, q.z, '#b8b8c0', 1, 0.5, 0.45, 0.13, -1); burst(q.x, q.y, q.z, K.c, 1, 0.8, 0.2, 0.09, 0); }
    });
  }
}
// vệt chém đen của Levi (đen đặc, không cộng sáng)
function leviSlash(p, w, mv) {
  const yaw = p === game.me ? game.L.yaw : p.yaw, x = p.x, y = p.y, z = p.z, R = w.range;
  const tilt = mv === 2 ? -0.7 : 0.55;
  crescent(x, y, z, yaw, '#050407', R * 1.3, w.arc + 20, tilt, 0.3, 1.15);
  crescent(x, y, z, yaw, '#2c2936', R * 0.95, w.arc, -tilt, 0.22, 1.15);
  for (let i = 0; i < 9; i++) { const a = yaw + (i / 8 - 0.5) * w.arc * DEG; burst(x + Math.sin(a) * R, y + 1.15 + (Math.random() - 0.5) * 0.5, z + Math.cos(a) * R, '#0b0a0f', 2, 3, 0.35, 0.05, 2); }
  sfx.swing();
}
// E: lốc xoáy 10 vòng
function startSpin(K, yaw) { const L = game.L; L.spinT = K.time / 1000; L.spinV = K.len / L.spinT; L.spinYaw = yaw; }
function leviSpinFx(m, p, K) {
  const T = K.time / 1000;
  const ink = (o = 0.9) => new THREE.MeshBasicMaterial({ color: '#050407', transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
  // cơn lốc kiếm đen bám theo người
  const swirl = new THREE.Group();
  const trails = [0, 1, 2, 3, 4, 5].map((i) => {
    const g = new THREE.Group(), r = 2.4 + (i % 3) * 0.6;
    for (let s = 0; s < 8; s++) g.add(new THREE.Mesh(new THREE.RingGeometry(r - 0.75 + s * 0.08, r, 8, 1, s * 0.4, 0.4), ink(0.98 - s * 0.09))); // đuôi nhạt dần
    g.rotation.x = -Math.PI / 2; const t = new THREE.Group(); t.add(g); t.position.y = 0.35 + (i % 3) * 0.65; t.rotation.set((i % 2 ? 0.2 : -0.2), i * Math.PI / 3, 0); swirl.add(t); return t;
  });
  addFx(swirl, T + 0.15, (u) => { swirl.visible = p.alive; swirl.position.set(p.x, p.y, p.z); const a = u * K.spin * Math.PI * 2; trails.forEach((t, i) => { t.rotation.y = a + i * Math.PI / 3; }); });
  let px = p.x, pz = p.z;
  for (let i = 0; i < K.spin; i++) later((i + 0.6) * T / K.spin, () => {
    if (!p.alive) return;
    const x = p.x, y = p.y, z = p.z, dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), yaw = d > 0.01 ? Math.atan2(dx, dz) : m.yaw;
    if (d > 0.2) for (const off of [-1.1, 0, 1.1]) { // vệt đen dài theo đúng đường đã đi
      const mat = ink(0.85), line = new THREE.Mesh(new THREE.BoxGeometry(off ? 0.14 : 0.3, 0.1, d + 0.3), mat);
      line.position.set(px + dx / 2 + Math.cos(yaw) * off, y + (off ? 0.5 : 1.1), pz + dz / 2 - Math.sin(yaw) * off); line.rotation.y = yaw;
      addFx(line, 0.45, (u) => { mat.opacity = 0.85 * (1 - u); line.scale.x = 1 - u * 0.7; });
    }
    for (let k = 0; k < 2; k++) crescent(x, y, z, yaw + i * 1.9 + k * Math.PI, k ? '#2c2936' : '#050407', K.rad * 1.15, 240, k ? -0.35 : 0.3, 0.3, 0.8 + k * 0.6);
    burst(x, y + 1.1, z, '#0b0a0f', 14, 9, 0.45, 0.08, 0);
    if (i % 2 === 0) groundRing(x, y, z, '#0b0a0f', K.rad, 0.4);
    if (Math.hypot(x - game.L.x, z - game.L.z) < 30) sfx.swing();
    px = x; pz = z;
  });
}
// bóng mờ để lại ở chỗ cũ khi dịch chuyển
function afterimage(p, x, y, z, yaw, c) {
  const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45, depthWrite: false });
  for (const [w, h, py] of [[0.42, 0.62, 1.25], [0.3, 0.3, 1.78], [0.34, 0.85, 0.45]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), mat); b.position.y = py; grp.add(b); }
  grp.position.set(x, y, z); grp.rotation.y = yaw; addFx(grp, 0.45, (u) => { mat.opacity = 0.45 * (1 - u); grp.scale.set(1 + u * 0.3, 1, 1 + u * 0.3); });
}
/* ---------- Biến hình Saiyan (phím T, ẩn) ---------- */
const SY = S.SAIYAN;
function tryTransform() {
  const g = game, L = g.L, me = g.me; if (!me || !me.alive || g.over || performance.now() < g.cdEnd) return;
  if (!SY.outfits[me.profile.outfit]) return; // kỹ năng ẩn: nhân vật khác bấm T không có gì xảy ra
  if ((game.L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + game.L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  if ((L.tfCd || 0) > 0) { toast('⏳ Biến hình hồi chiêu: ' + L.tfCd.toFixed(1) + 's'); return; }
  if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return;
  L.tfCd = SY.cd + SY.charge / 1000; L.chargeT = SY.charge / 1000; L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  sendState(true); send({ t: 'tf' }); updateHud();
}
// gồng hét: khí tụ lại, đá vụn bay lên, mặt đất rung
function onTransformStart(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  const FS = S.formsOf(p.profile.outfit), F = FS[m.f] || FS[0], c = m.f ? F.aura : '#ffffff', dur = SY.charge / 1000;
  const dist = Math.hypot(m.x - g.L.x, m.z - g.L.z), near = dist < 50;
  p.fighter.playAnim('scream', dur + 0.15);
  if (near) { dmgText(m.x, m.y + 2.8, m.z, m.f ? (F.verb ? '💪 ' + F.verb + '!!!' : '😤 HAAAAAAA!!!') : '😮‍💨 Hừ…', 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', c); }
  for (let i = 0; i < 8; i++) later(i * dur / 8, () => {
    if (!game || !p.alive) return;
    groundRing(p.x, p.y, p.z, i % 2 ? '#ffffff' : c, 2.6 - i * 0.2, 0.4);
    for (let j = 0; j < 5; j++) { const a = Math.random() * 6.28, d = 1.2 + Math.random() * 2; burst(p.x + Math.sin(a) * d, p.y + 0.1, p.z + Math.cos(a) * d, j % 2 ? '#8a7a6a' : c, 1, 2, 0.8, 0.14, -6); }
    if (m.f && i % 2) zigzag3(p.x + (Math.random() - 0.5) * 1.4, p.y + 2.2, p.z + (Math.random() - 0.5) * 1.4, p.x + (Math.random() - 0.5) * 1.2, p.y + 0.2, p.z + (Math.random() - 0.5) * 1.2, F.spark || c);
  });
  if (near) { tone(110, dur, 'sawtooth', 0.12, 160); noise(dur, 0.18, 500); if (dist < 25) g.shake = Math.max(g.shake, 0.35); }
}
// biến hình xong: nổ khí, đổi tóc + hào quang, chỉ số tăng
function onTransform(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  const FS = S.formsOf(p.profile.outfit), F = FS[m.f] || FS[0], c = m.f ? F.aura : '#ffffff';
  p.form = m.f; p.mh = m.mh; p.hp = m.hp; p.fighter.setForm(m.f);
  const dist = Math.hypot(m.x - g.L.x, m.z - g.L.z), near = dist < 50;
  boom(p.x, p.y + 0.2, p.z, m.f ? 3.2 + m.f * 0.4 : 1.8, c, 1); burst(p.x, p.y + 1.2, p.z, '#ffffff', 40, 10, 0.7, 0.16, 0); burst(p.x, p.y + 1.2, p.z, c, 50, 8, 1, 0.2, -2);
  for (let i = 0; i < 3; i++) later(i * 0.1, () => groundRing(p.x, p.y, p.z, i % 2 ? '#ffffff' : c, 3 + i * 2.5, 0.6));
  if (m.f) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; zigzag3(p.x, p.y + 1.4, p.z, p.x + Math.sin(a) * 3, p.y + 0.2 + Math.random() * 2, p.z + Math.cos(a) * 3, F.spark || c); }
  if (near) {
    dmgText(m.x, m.y + 3.1, m.z, m.f ? '⚡ ' + F.name.toUpperCase() + '! +' + Math.round(m.f * SY.per * 100) + '%' : '💨 Trở về dạng thường', 'spn'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', c);
    sfx.roar(); sfx.boom(0.9); tone(m.f === 3 ? 520 : 260, 0.9, 'sine', 0.12, 400); if (dist < 30) g.shake = Math.max(g.shake, p === g.me ? 0.9 : 0.5);
  }
  if (p === g.me) { if (m.f) g.flash = 1; updateHud(); }
}
// hào quang + tia sét lách tách quanh người đã biến hình
function formFx(p, dt) {
  const F = S.formsOf(p.profile.outfit)[p.form]; if (!F || !p.fighter.group.visible) return;
  if (F.steam && Math.random() < dt * 18) burst(p.x + (Math.random() - 0.5) * 0.7, p.y + 0.3 + Math.random() * 1.5, p.z + (Math.random() - 0.5) * 0.7, F.steam, 1, 0.8, 0.9, 0.2, -3); // Gear: bốc hơi nước
  const s = p.sp > 0.3 ? 1.6 : 1;
  if (Math.random() < dt * 14 * s) { const a = Math.random() * 6.28, r = 0.35 + Math.random() * 0.45; burst(p.x + Math.sin(a) * r, p.y + 0.1 + Math.random() * 1.6, p.z + Math.cos(a) * r, Math.random() < 0.3 ? '#ffffff' : F.aura, 1, 1.2, 0.55, 0.11, -7); }
  if (F.spark && Math.random() < dt * (p.form <= 2 ? 2.2 : 0.8)) { const x = p.x + (Math.random() - 0.5) * 0.9, z = p.z + (Math.random() - 0.5) * 0.9, y = p.y + 0.4 + Math.random() * 1.4; zigzag3(x, y + 0.5, z, x + (Math.random() - 0.5) * 0.8, y - 0.3, z + (Math.random() - 0.5) * 0.8, F.spark); }
}
// chiêu đặc biệt của trang phục (phím E)
// Thor: giữ Q xoay búa, thả ra để ném (xoay càng lâu ném càng xa)
let hammerPw = null;
const hammerK = () => { const me = game && game.me; const K = me && SPS[me.profile.outfit]; return K && K.kind === 'hammer' ? K : null; };
function startHammer() {
  const g = game, L = g.L; if (!g.me || !g.me.alive || g.over || L.spCd > 0 || L.stunT > 0 || L.freezeT > 0 || L.hamT) return;
  L.hamT = performance.now();
}
function releaseHammer() {
  const g = game, L = g.L, K = hammerK(); if (!L.hamT || !K) { L.hamT = 0; return; }
  hammerPw = Math.min(1, (performance.now() - L.hamT) / (K.hold * 1000)); L.hamT = 0;
  if (g.me.fighter.wobj) g.me.fighter.wobj.rotation.y = 0;
  trySpecial(); hammerPw = null;
}
function hammerTick(dt) {
  const g = game, L = g.L, K = hammerK(); if (!L.hamT || !K || !g.me) return;
  const pw = Math.min(1, (performance.now() - L.hamT) / (K.hold * 1000)), f = g.me.fighter;
  if (f.wobj) f.wobj.rotation.y += dt * (10 + 26 * pw);
  if (Math.random() < 0.5) burst(L.x, L.y + 1.6, L.z, '#bfe8ff', 1, 2, 0.3, 0.1, 0);
  const h = $('hint'); h.innerHTML = '🔨 Xoay búa: <b>' + Math.round(pw * 100) + '%</b> · tầm ' + Math.round(K.min + (K.max - K.min) * pw) + ' m – thả phím để ném'; h.style.display = 'block';
}
// Beerus: giữ E tụ cầu huỷ diệt, thả để ném
const orbK = () => { const me = game && game.me; const K = me && SPS[me.profile.outfit]; return K && K.r && (K.r.kind === 'chargeorb' || K.r.kind === 'zeusspear') ? K.r : null; };
function startOrb() {
  const g = game, L = g.L; if (!g.me || !g.me.alive || g.over || L.rCd > 0 || L.stunT > 0 || L.freezeT > 0 || L.orbT) return;
  L.orbT = performance.now(); send({ t: 'chg' }); chargeBall(g.me, orbK());
}
function releaseOrb() { const L = game.L; L.orbT = 0; if (game.me.orbBall) game.me.orbBall.stop = true; skillR(); }
function orbTick() {
  const g = game, K = orbK(); if (!g || !g.L.orbT || !K) return;
  const pw = Math.min(1, (performance.now() - g.L.orbT) / (K.hold * 1000)), h = $('hint');
  if (K.qin) { h.innerHTML = '🐉 Long chưởng: <b>' + (pw >= 1 ? 'CỰC ĐẠI (200%)' : pw >= 0.5 ? 'TỤ NỬA (150%)' : 'THƯỜNG (100%)') + '</b> – thả phím E để đẩy chưởng'; h.style.display = 'block'; return; }
  if (K.kind === 'zeusspear') { h.innerHTML = '⚡ Tụ lực sét: <b>' + Math.round(pw * 100) + '%</b> · tia sét rộng ' + (K.wMin + (K.wMax - K.wMin) * pw).toFixed(1) + ' m – thả phím E để phi'; h.style.display = 'block'; return; }
  h.innerHTML = '🔮 Tụ huỷ diệt: <b>' + Math.round(100 + pw * 100) + '%</b> sát thương – thả phím để ném'; h.style.display = 'block';
}
// quả cầu tím lớn dần trên đầu người đang tụ lực
// tia sét vàng dạng giật khúc (như ngọn giáo sét): dài ~2 đơn vị theo trục +Y, dẹt
let _zBoltGeo = null;
function zeusBoltMesh(color, glow) {
  if (!_zBoltGeo) {
    const sh = new THREE.Shape(); const pts = [[0, 1], [0.07, 0.4], [0.2, 0.4], [0.06, 0.06], [0.15, 0.06], [0, -1], [-0.05, -0.14], [-0.19, -0.14], [-0.03, 0.24], [-0.12, 0.24]];
    pts.forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); sh.closePath();
    _zBoltGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }); _zBoltGeo.translate(0, 0, -0.03);
  }
  const grp = new THREE.Group(), core = new THREE.Mesh(_zBoltGeo, new THREE.MeshBasicMaterial({ color })), gl = new THREE.Mesh(_zBoltGeo, new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.45, depthWrite: false }));
  gl.scale.set(1.5, 1.04, 4); grp.add(gl, core); return grp;
}
function chargeBall(p, K) {
  if (p.orbBall) p.orbBall.stop = true;
  const grp = new THREE.Group(), st = { stop: false }; p.orbBall = st;
  if (K.qin) { qinChargeFx(p, K, grp, st); return; } // Tần Thủy Hoàng: long chưởng tụ lực
  if (K.kind === 'zeusspear') { // tụ lực: tia sét vàng giật khúc lơ lửng trên đầu, càng tụ càng lớn
    const bolt3 = zeusBoltMesh('#ffe27a', '#fff6c0'); grp.add(bolt3); const born0 = performance.now();
    addFx(grp, 6, () => {
      const held = (performance.now() - born0) / 1000, pw = Math.min(1, held / K.hold);
      grp.visible = !st.stop && p.alive; if (!grp.visible) return;
      const s = 0.7 + pw * 2.6 + Math.sin(held * 40) * 0.05; grp.scale.setScalar(s); grp.position.set(p.x, p.y + 2.6 + s, p.z); grp.rotation.set(0, held * 2.5, 0.35 + Math.sin(held * 25) * 0.05);
      if (Math.random() < 0.8) { const a = Math.random() * 6.28, d = 0.6 + s * 0.9, x = grp.position.x + Math.sin(a) * d, y = grp.position.y + (Math.random() - 0.5) * s * 1.6, z = grp.position.z + Math.cos(a) * d; zigzag3(grp.position.x, grp.position.y + (Math.random() - 0.5) * s, grp.position.z, x, y, z, Math.random() < 0.5 ? '#ffe27a' : '#ffffff', 0.4); }
    });
    return;
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), bmat(K.kind === 'zeusspear' ? '#fff6c0' : '#14001e')), mid = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), bmat(K.c, 0.65)), halo = new THREE.Mesh(new THREE.SphereGeometry(0.64, 18, 14), bmat(K.kind === 'zeusspear' ? '#7ad8ff' : '#e0a0ff', 0.2));
  grp.add(core, mid, halo);
  const born = performance.now();
  addFx(grp, 6, () => {
    const held = (performance.now() - born) / 1000, pw = Math.min(1, held / K.hold);
    grp.visible = !st.stop && p.alive;
    if (!grp.visible) return;
    const s = 0.5 + pw * 2.0 + Math.sin(held * 30) * 0.06; grp.scale.setScalar(s);
    grp.position.set(p.x, p.y + 2.7 + s * 0.75, p.z);
    if (Math.random() < 0.7) { const a = Math.random() * 6.28, d = 1.2 + s; burst(grp.position.x + Math.sin(a) * d, grp.position.y + (Math.random() - 0.5) * d, grp.position.z + Math.cos(a) * d, Math.random() < 0.5 ? '#b04aff' : '#2a0044', 2, 1.5, 0.35, 0.14, 0); }
  });
}
// ---- phím Z
function zSkill() {
  const me = game && game.me, K = me && (me.profile.outfit === 'davidskel' ? SPS.davidskel.z : (SPS[(me.baseProfile || me.profile).outfit] || {}).z); if (!K) return null; // Viego nhập xác: Z vẫn là của Viego · David Cyberskeleton: Z là Last Stand
  if (K.needForm && (S.formsOf(me.profile.outfit)[me.form || 0] || {}).name !== K.needForm) return null;
  return K;
}
function tryZ() {
  const g = game, L = g.L, K = zSkill(); if (!K || !g.me.alive || g.over || performance.now() < g.cdEnd) return;
  if (K.kind === 'twindash') { tryTwinDash(K); return; }
  if (heroPreZ(K)) return; // Last Stand của Cyberskeleton · Sanji bấm Z lần nữa (không tính hồi chiêu Z thật)
  if ((L.zCd || 0) > 0) return;
  if (K.kind === 'lastbreath') { tryLastBreath(K); return; }
  if (K.kind === 'dragonkick') { tryDragonKick(K); return; }
  if (K.kind === 'zedmark') { tryZedMark(K); return; }
  if (K.kind === 'fatesealed') { tryFateSealed(K); return; }
  if (K.kind === 'undying') { // Trống trận bất tử: chạy nhanh trong K.dur giây
    L.zCd = g.demo ? 2 : K.cd; L.buffT = K.dur; L.buffK = K; send({ t: 'z', y: +camYaw.toFixed(3) }); updateHud(); return;
  }
  if (K.kind === 'chronobreak') { // Ekko: tua ngược về chỗ cái bóng thời gian
    const s = ekkoShadowPos(g.me); if (!s || L.stunT > 0 || L.freezeT > 0 || L.rush) return;
    L.zCd = g.demo ? 2 : K.cd; L.x = g.me.x = s.x; L.z = g.me.z = s.z; L.y = g.me.y = s.y; L.vy = 0; L.dashT = 0;
    sendState(true); send({ t: 'z', px: +s.x.toFixed(2), pz: +s.z.toFixed(2) }); updateHud(); return;
  }
  if (K.needTitan && !titanNow(g.me)) { toast('🗿 Cần hoá Titan (phím E) mới dùng được'); return; }
  if (K.kind === 'founding') {
    if (!syReady() || L.chargeT > 0) return;
    L.zCd = g.demo ? 2 : K.cd; L.yaw = g.me.yaw = camYaw; L.aimT = 1; L.chargeT = K.delay / 1000;
    send({ t: 'z', y: +camYaw.toFixed(3) }); updateHud(); return;
  }
  if (K.kind === 'ruyispin') { // Ngộ Không Z: xoay gậy K.charge ms rồi lướt tới
    if (L.chargeT > 0) return;
    const yaw = camYaw; L.zCd = g.demo ? 2 : K.cd; L.yaw = g.me.yaw = yaw; L.aimT = 1; L.chargeT = K.charge / 1000 + 0.05;
    send({ t: 'z', y: +yaw.toFixed(3) }); updateHud();
    later(K.charge / 1000, () => { if (!game || !g.me.alive || L.stunT > 0 || L.freezeT > 0) return; const len = S.lineLen(g.map, L.x, L.z, yaw, K.len), T = K.time / 1000; L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T; });
    return;
  }
  if (K.kind === 'buddhapalm' && !L.veh) { // Châu Tinh Trì: đứng hay đang nhảy đều bật cao K.jump m, đạp con hạc bật thêm K.bounce m, lơ lửng rồi lao thẳng xuống
    L.vy = Math.sqrt(2 * 24 * K.jump); L.grounded = false; L.hover = false; L.hangT = 0; L.odmCap = 0; L.climbT = 0; L.dashT = 0; L.rush = null;
    const kick = K.kickAt / 1000, dive = K.diveAt / 1000; L.bpUntil = performance.now() + K.delay + 300; // trong lúc dùng chiêu: không trèo tường
    later(kick, () => { if (game && g.me.alive) { L.vy = Math.sqrt(2 * 24 * K.bounce); L.grounded = false; } }); // đạp hạc: bật thêm K.bounce m
    addFx(new THREE.Group(), dive, (u) => { if (u * dive > kick + 0.2 && !L.grounded && L.vy < 0) L.vy = 0; }); // lơ lửng trên đỉnh, giơ tay lấy thế
    later(dive, () => { if (game && g.me.alive) { L.vy = -(K.diveV || 30); L.grounded = false; } }); // lao thẳng xuống
  }
  if (heroTryZ(K)) return;
  L.zCd = K.cd + (K.cdAfter && !g.demo ? K.dur : 0); L.yaw = g.me.yaw = camYaw; send({ t: 'z', y: +camYaw.toFixed(3) }); updateHud();
}
// ---- Kakashi: nhẫn thuật triệu hồi gấu xám
function summonSmoke(x, z, r) { // làn khói trắng "bùm" của thuật triệu hồi
  for (let i = 0; i < 3; i++) burst(x, 0.6 + i * 0.7, z, i === 1 ? '#ffffff' : '#e4e4ea', 22, 3 + r, 0.9, 0.34, -1);
  const mat = new THREE.MeshBasicMaterial({ color: '#f2f2f6', transparent: true, opacity: 0.75, depthWrite: false }), puff = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat);
  puff.position.set(x, 1.2, z); addFx(puff, 0.6, (u) => { puff.scale.setScalar(0.5 + u * r * 1.2); mat.opacity = 0.75 * (1 - u); });
  if (game && Math.hypot(x - game.L.x, z - game.L.z) < 45) noise(0.4, 0.22, 900);
}
function beastFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, d = K.delay / 1000;
  p.fighter.playAnim('smash', d + 0.2);
  if (near) { spName(m.x, m.y + 2.9, m.z, K); tone(330, 0.3, 'square', 0.06, -80); }
  // ấn triệu hồi: chữ viết loang ra trên mặt đất từ tay tới chỗ con gấu
  for (let i = 1; i <= 6; i++) later(i * 0.04, () => { if (game) burst(m.x + (m.bx - m.x) / 6 * i, 0.05, m.z + (m.bz - m.z) / 6 * i, '#1a1a22', 3, 1, 0.5, 0.06, 0); });
  const mat = new THREE.MeshBasicMaterial({ color: '#1a1a22', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }), seal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.65, 40), mat); ring.rotation.x = -Math.PI / 2; seal.add(ring);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 1.1), mat); b.rotation.set(-Math.PI / 2, 0, a); b.position.set(Math.sin(a) * 1.0, 0, Math.cos(a) * 1.0); seal.add(b); }
  seal.position.set(m.bx, 0.05, m.bz);
  addFx(seal, d + 0.5, (u) => { const T = u * (d + 0.5); seal.scale.setScalar(Math.min(1, T / 0.2)); seal.rotation.y = T * 2; mat.opacity = 0.8 * (T > d ? Math.max(0, 1 - (T - d) / 0.5) : 1); });
  later(d, () => { if (!game) return; groundRing(m.bx, 0, m.bz, '#ffffff', K.rad, 0.5); rockSmash(m.bx, m.bz, { rad: K.rad }); if (near) { sfx.smash(); sfx.roar(); g.shake = Math.max(g.shake, 0.4); } });
}
// ---- Lee Sin
function lsFoe(range, yaw, maxA) { // kẻ địch gần nhất phía trước
  const g = game, L = g.L, me = g.me; let o = null, best = Infinity;
  for (const e of [...g.players.values(), ...g.mobs.values()]) {
    if (!e.alive || e === me || isAlly(e) || (e.mob && e.owner === net.id) || (!e.mob && (e.flags & C.F_INVIS)) || e.invisT > 0) continue;
    const d = Math.hypot(e.x - L.x, e.z - L.z) - (e.k === 'boss' ? 1.6 : 0); if (d > range) continue;
    let da = Math.atan2(e.x - L.x, e.z - L.z) - yaw; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (da < maxA && d + da * 4 < best) { best = d + da * 4; o = e; }
  }
  return o;
}
// Q lần 2 (Vang âm): bật nhảy lao tới mục tiêu trúng sóng âm
function tryResonate(K) {
  const g = game, L = g.L, me = g.me, o = ent(L.lsMark.tg);
  if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return;
  if ((L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  L.lsMark = null; L.spCd = 0.3;
  if (!o || !o.alive) return;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK; L.dashT = 0;
  L.yaw = me.yaw = Math.atan2(o.x - L.x, o.z - L.z);
  L.rush = { tg: o.id, t: 0, dur: K.rtime / 1000, sx: L.x, sy: L.y, sz: L.z, tx: o.x, ty: o.y, tz: o.z, yaw: L.yaw, leap: 0.9 };
  sendState(true); send({ t: 'sp', y: +L.yaw.toFixed(3), tg: o.id }); updateHud();
}
function sonicFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45;
  if (m.k === 'kick') {
    p.fighter.playAnim('jumpkick', K.rtime / 1000 + 0.3);
    if (near) spName(m.x, m.y + 2.9, m.z, { name: 'Vang âm', icon: '🦶', c: K.c });
    for (let i = 0; i < 5; i++) later(i * 0.05, () => burst(p.x, p.y + 1, p.z, i % 2 ? '#ffffff' : K.c, 3, 2, 0.3, 0.14, 0));
    later(K.rtime / 1000, () => { if (!game) return; const o = ent(m.tg); if (!o) return; burst(o.x, o.y + 1.2, o.z, '#ffffff', 16, 8, 0.25, 0.1, 0); burst(o.x, o.y + 1.2, o.z, K.c, 22, 7, 0.4, 0.14, 2); groundRing(o.x, o.y, o.z, K.c, 2.4, 0.4); if (near) { sfx.smash(); g.shake = Math.max(g.shake, p === g.me ? 0.35 : 0.15); } });
    return;
  }
  p.fighter.playAnim('thrust', 0.4);
  if (near) { spName(m.x, m.y + 2.9, m.z, K); tone(880, 0.25, 'sine', 0.08, -300); tone(440, 0.35, 'sine', 0.06, -100); }
  const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
  later(0.1, () => { if (game) burst(m.x + fx * 0.9, m.y + 1.35, m.z + fz * 0.9, K.c, 12, 4, 0.25, 0.1, 0); });
}
// dấu sóng âm trên đầu mục tiêu bị trúng
function lsMarkFx(m) {
  const g = game, o = ent(m.tg); if (!o) return;
  const mat = new THREE.MeshBasicMaterial({ color: '#ffb040', transparent: true, opacity: 0.85, depthWrite: false }), grp = new THREE.Group();
  for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.35 + i * 0.2, 0.04, 6, 24), mat); r.rotation.x = Math.PI / 2; grp.add(r); }
  addFx(grp, m.d, (u) => { grp.visible = o.alive; grp.position.set(o.x, o.y + (o.k === 'boss' ? 5 : 2.6), o.z); grp.rotation.y = u * 20; mat.opacity = 0.85 * (u > 0.85 ? (1 - u) / 0.15 : 1); grp.scale.setScalar(1 + Math.sin(u * 40) * 0.08); });
  burst(o.x, o.y + 1.3, o.z, '#ffb040', 14, 5, 0.4, 0.12, 0);
}
// C Kim cang: bong bóng vàng bao quanh khi còn giáp
function lsShieldFx(m, p, K) {
  const g = game, end = performance.now() / 1000 + m.d;
  p.armor = m.a; p.armorEnd = end; const gen = p.armorGen = (p.armorGen || 0) + 1;
  p.fighter.playAnim('glare', 0.6);
  const mat = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.25, depthWrite: false }), bub = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 14), mat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 6, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }));
  rim.rotation.x = Math.PI / 2; bub.add(rim);
  addFx(bub, m.d, (u) => { const on = p.armorGen === gen && p.armor > 0 && p.alive; bub.visible = on; bub.position.set(p.x, p.y + 1.05, p.z); mat.opacity = 0.18 + Math.sin(u * 30) * 0.05; rim.rotation.z = u * 12; });
  groundRing(p.x, p.y, p.z, K.c, 2.4, 0.5); burst(p.x, p.y + 1.2, p.z, K.c, 26, 5, 0.6, 0.14, -1);
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { spName(p.x, p.y + 2.9, p.z, K); tone(620, 0.4, 'sine', 0.08, 200); }
}
// Z Vô ảnh cước: lao sát mục tiêu, loạt cước rồi đá văng lên trời
function tryDragonKick(K) {
  const g = game, L = g.L, me = g.me;
  if (L.stunT > 0 || L.freezeT > 0 || L.rush || L.chargeT > 0) return;
  if ((L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  const o = lsFoe(K.range + 1, camYaw, 1.3);
  if (!o) { toast('🎯 Không có kẻ địch trong ' + K.range + ' m phía trước'); return; }
  L.zCd = g.demo ? 1.2 : K.cd;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK; L.dashT = 0;
  L.yaw = me.yaw = Math.atan2(o.x - L.x, o.z - L.z);
  L.rush = { tg: o.id, t: 0, dur: 0.14, sx: L.x, sy: L.y, sz: L.z, tx: o.x, ty: o.y, tz: o.z, yaw: L.yaw, leap: 0 };
  L.chargeT = (150 + K.kicks * K.every) / 1000 + 0.1;
  sendState(true); send({ t: 'z', tg: o.id }); updateHud();
}
function dragonKickFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, seq = ['kick', 'highkick', 'kick', 'spinkick', 'highkick'];
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.roar(); }
  for (let i = 0; i < K.kicks; i++) later(0.1 + i * K.every / 1000, () => {
    if (!game) return; const o = ent(m.tg), last = i === K.kicks - 1;
    p.fighter.playAnim(last ? 'risekick' : seq[i % seq.length], last ? 0.55 : 0.2);
    if (!o) return;
    const y = p === g.me ? g.L.yaw : p.yaw, hx = o.x - Math.sin(y) * 0.4, hz = o.z - Math.cos(y) * 0.4;
    if (!last) { burst(hx, o.y + 0.8 + Math.random() * 0.8, hz, i % 2 ? '#ffffff' : K.c, 8, 5, 0.25, 0.1, 0); afterimage(p, p.x, p.y, p.z, y, K.c); if (near) sfx.swing(); return; }
    burst(o.x, o.y + 1, o.z, '#ffffff', 24, 10, 0.3, 0.12, 0); burst(o.x, o.y + 1, o.z, K.c, 40, 9, 0.7, 0.18, 6);
    for (let k = 0; k < 10; k++) later(k * 0.05, () => { const q = ent(m.tg); if (q) burst(q.x, q.y + 0.6, q.z, k % 2 ? '#ffd23a' : '#ff5a1a', 4, 2, 0.5, 0.2, -1); }); // vệt lửa rồng theo mục tiêu bay lên
    groundRing(o.x, o.y, o.z, K.c, 3, 0.5);
    if (near) { sfx.smash(); sfx.boom(0.6); g.shake = Math.max(g.shake, 0.6); }
  });
}
// Yasuo (Z): Chung kết – cần kẻ địch đang bị hất tung
function tryLastBreath(K) {
  const g = game, L = g.L, me = g.me;
  if (L.stunT > 0 || L.freezeT > 0 || L.rush) return;
  if ((L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  let o = null, best = Infinity;
  for (const e of [...g.players.values(), ...g.mobs.values()]) {
    if (!e.alive || e === me || isAlly(e) || (e.mob && e.owner === net.id) || (!e.mob && (e.flags & C.F_INVIS)) || e.invisT > 0 || e.y < 0.9) continue;
    const d = Math.hypot(e.x - L.x, e.z - L.z); if (d < K.range && d < best) { best = d; o = e; }
  }
  if (!o) { toast('⚔️ Chung kết chỉ dùng được khi có kẻ địch đang bị hất tung!'); return; }
  L.zCd = g.demo ? 1.2 : K.cd;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK; L.dashT = 0;
  const b = behindPos(o, 0.9); blinkFx(L.x, L.y, L.z); L.x = b.x; L.z = b.z; L.y = Math.max(S.groundAt(g.map, b.x, b.z, o.y + 0.5), o.y - 0.2); L.vy = 0; blinkFx(L.x, L.y, L.z); sfx.blink();
  L.yaw = me.yaw = Math.atan2(o.x - L.x, o.z - L.z); me.x = L.x; me.z = L.z;
  L.rush = { tg: o.id, t: 0, dur: (K.time + (K.hits - 1) * K.every) / 1000, sx: L.x, sy: L.y, sz: L.z, tx: o.x, ty: o.y, tz: o.z, yaw: L.yaw, leap: 0, blink: 1, air: 1 };
  sendState(true); send({ t: 'z', tg: o.id }); updateHud();
}
// ---- Eren Titan: đấm / móc hàm với tiếng gầm Titan Tiến Công
function titanPunchFx(m, p, K) {
  const g = game, d = K.delay / 1000, big = p.fighter.buffS || 1;
  p.fighter.playAnim('punchR', d + 0.3);
  const near = Math.hypot(p.x - g.L.x, p.z - g.L.z) < 70;
  if (near) { sayLine(p.x, p.y + 2.2 * big, p.z, K.roar, K.c); sfx.roar(); }
  later(d, () => {
    if (!game) return; const hx = p.x + Math.sin(m.yaw) * K.len * 0.5, hz = p.z + Math.cos(m.yaw) * K.len * 0.5;
    groundRing(hx, 0, hz, K.c, 6, 0.5); boom(hx, 1.5, hz, 3, K.c, 1); burst(hx, 1.5, hz, '#ffffff', 24, 9, 0.6, 0.22, 2);
    if (near) { g.shake = Math.max(g.shake, 0.8); sfx.smash(); }
  });
}
// ---- Eren Titan: tiếng gầm Thủy Tổ – chấn động nghiền nát phía trước
function foundingFx(m, p, K) {
  const g = game, d = K.delay / 1000, big = p.fighter.buffS || 1, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw);
  p.fighter.playAnim('punchR', d / 0.46); // dồn hết sức vào một cú đấm thẳng (đòn trúng ở ~46% hoạt ảnh)
  const near = Math.hypot(p.x - g.L.x, p.z - g.L.z) < 80;
  if (near) { sayLine(p.x, p.y + 2.2 * big, p.z, K.roar, K.c); sfx.roar(); tone(45, d + 0.8, 'sawtooth', 0.2, -10); }
  for (let i = 0; i < 6; i++) later(i * d / 6, () => { if (game) { groundRing(p.x, 0, p.z, i % 2 ? '#ffffff' : K.c, 3 + i * 0.5, 0.4); burst(p.x + sx * 2, p.y + 1 + Math.random() * 2 * big, p.z + sz * 2, K.c, 8, 4, 0.5, 0.18, 0); } }); // gồng sức dồn vào nắm đấm
  later(d, () => {
    if (!game) return;
    const hx = p.x + sx * 3 * big * 0.6, hz = p.z + sz * 3 * big * 0.6, hy = p.y + 2.6 * big;
    boom(hx, hy, hz, 3, K.c, 1); burst(hx, hy, hz, '#ffffff', 30, 10, 0.5, 0.25, 0);
    // sóng xung kích dựng đứng lao thẳng về phía trước, nghiền nát mọi thứ trên đường
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : K.c, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 6, 40), mat);
      ring.rotation.y = m.yaw;
      later(i * 0.07, () => { if (game) addFx(ring, 0.5, (u) => { const dd = 2 + u * K.len; ring.position.set(p.x + sx * dd, hy - u * hy * 0.6, p.z + sz * dd); ring.scale.setScalar(2 + u * (K.rad * 0.9)); mat.opacity = 0.8 * (1 - u); }); });
    }
    for (let i = 1; i <= 8; i++) later(i * 0.05, () => { if (!game) return; const dd = K.len * i / 8, x = p.x + sx * dd, z = p.z + sz * dd; burst(x, 1.2, z, '#cfc4a8', 14, 8, 0.8, 0.35, 3); if (i % 3 === 0) bolt(x + (Math.random() - 0.5) * 6, z + (Math.random() - 0.5) * 6, K.c); });
    if (near) { g.shake = Math.max(g.shake, 1.0); sfx.smash(); }
  });
}
// ---- Kakashi: ảnh phân thân đứng đầu kia, hai Raikiri nối thành đường sét dài
function railFx(m, p, K) {
  const g = game, ch = m.ch, tm = m.tm, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), len = m.len, near = Math.hypot(p.x - g.L.x, p.z - g.L.z) < 70;
  const ex = m.x + sx * len, ez = m.z + sz * len;
  // ảnh phân thân hiện ra ở cuối đường sét, quay mặt về phía Kakashi, tay phải nắm Raikiri
  const cid = 'rc' + m.id + '_' + Math.floor(g.t * 100), clone = addMob({ id: cid, k: 'decoy', o: p.id, x: ex, z: ez, hp: 1, max: 1 });
  if (clone.tag) clone.tag.style.display = 'none';
  clone.yaw = clone.tyaw = Math.atan2(m.x - ex, m.z - ez); clone.fighter.group.rotation.y = clone.yaw; clone.fighter.playAnim('chidori', ch + tm + 0.3);
  p.fighter.playAnim('chidori', ch + 0.2);
  if (near) { tone(1300, ch, 'sawtooth', 0.06, 900); noise(ch, 0.12, 4000); }
  const hand = (x, z) => [x + sx * 0.5, 1.15, z + sz * 0.5];
  for (let i = 0; i < 8; i++) later(i * ch / 8, () => { if (!game) return; const a = hand(m.x, m.z), b = hand(ex, ez); zigzag3(a[0], a[1], a[2], a[0] + (Math.random() - 0.5) * 1.2, 1 + Math.random(), a[2] + (Math.random() - 0.5) * 1.2, K.c); zigzag3(b[0], b[1], b[2], b[0] + (Math.random() - 0.5) * 1.2, 1 + Math.random(), b[2] + (Math.random() - 0.5) * 1.2, K.c); burst(a[0], a[1], a[2], '#bff4ff', 4, 2, 0.3, 0.1, 0); burst(b[0], b[1], b[2], '#bff4ff', 4, 2, 0.3, 0.1, 0); });
  // đường sét nối hai bàn tay: lõi trắng, vỏ xanh, các nhánh sét giật quanh
  const total = ch + tm + 0.5, grp = new THREE.Group();
  for (const [w, c, o] of [[0.25, '#ffffff', 0.95], [0.6, K.c, 0.5]]) { const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }), b = new THREE.Mesh(new THREE.BoxGeometry(w, w, 1), mat); b.userData.o = o; grp.add(b); }
  grp.visible = false;
  addFx(grp, total, (u) => {
    const T = u * total; if (T < ch) return; grp.visible = true; const fade = T > ch + tm ? Math.max(0, 1 - (T - ch - tm) / 0.5) : 1;
    grp.position.set(m.x + sx * len / 2, 1.15, m.z + sz * len / 2); grp.rotation.y = m.yaw; grp.children.forEach((b) => { b.scale.z = len; b.material.opacity = b.userData.o * fade * (0.7 + Math.random() * 0.3); });
    if (fade > 0.3 && Math.random() < 0.9) { const d = Math.random() * len; zigzag3(m.x + sx * d, 1.15, m.z + sz * d, m.x + sx * d + (Math.random() - 0.5) * 3, 0.2 + Math.random() * 2, m.z + sz * d + (Math.random() - 0.5) * 3, Math.random() < 0.5 ? '#ffffff' : K.c); }
  });
  later(ch, () => { if (!game) return; if (near) { sfx.boom && sfx.boom(0.6); g.shake = Math.max(g.shake, 0.5); noise(0.4, 0.3, 3500); } for (let i = 0; i <= 6; i++) groundRing(m.x + sx * len * i / 6, 0, m.z + sz * len * i / 6, i % 2 ? '#ffffff' : K.c, 1.8, 0.4); });
  later(ch + tm + 0.45, () => { if (game && g.mobs.has(cid)) { summonSmoke(ex, ez, 1.8); removeMob(g.mobs.get(cid)); } }); // phân thân tan biến trong làn khói
}
// ---- Alistar Bò Sữa
function tryBell() { // X: đứng gõ chuông bò
  const g = game; if (!g.me || !g.me.alive || g.over || (g.L.bellT || 0) > performance.now()) return;
  g.L.bellT = performance.now() + 1500; send({ t: 'bell' });
}
function bellFx(m) {
  const g = game, p = g.players.get(m.id); if (!p || !p.alive) return;
  const f = p.fighter; f.playAnim('bell', 1.4);
  const bell = new THREE.Group(), gold = bmat('#e8b83a'), dark = bmat('#7a5a1a');
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.16, 12), gold); body.position.y = -0.1; bell.add(body);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 16), dark); lip.rotation.x = Math.PI / 2; lip.position.y = -0.18; bell.add(lip);
  const clap = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), dark); clap.position.y = -0.19; bell.add(clap);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.03), bmat('#5a3a22')); bell.add(strap);
  bell.position.set(0, -0.36, 0.06); f.L.el.add(bell);
  const near = Math.hypot(p.x - g.L.x, p.z - g.L.z) < 40;
  for (const at of [0.35, 0.77, 1.19]) later(at, () => {
    if (!game || !p.alive) return; bell.rotation.z = (Math.random() - 0.5) * 0.8;
    const w = new THREE.Vector3(); bell.getWorldPosition(w); burst(w.x, w.y - 0.1, w.z, '#ffe27a', 6, 2.5, 0.35, 0.06, 2);
    if (near) { tone(1480, 0.45, 'triangle', 0.09, 1420); tone(740, 0.6, 'sine', 0.06, 720); }
  });
  later(1.45, () => { f.L.el.remove(bell); });
  if (near) dmgText(p.x, p.y + 2.9, p.z, '🔔 Moo~', 'ammo');
}
function stompFx(m, p, K) { // C: dậm chân – sóng xung kích sát người
  p.fighter.playAnim('smash', 0.45);
  later(0.12, () => { if (!game) return; groundRing(m.x, m.y, m.z, K.c, 1.6, 0.4); boom(m.x, m.y + 0.2, m.z, 1.4, K.c, 1); burst(m.x, m.y + 0.2, m.z, '#a89a8a', 18, 5, 0.5, 0.14, 8);
    if (Math.hypot(m.x - game.L.x, m.z - game.L.z) < 40) { sfx.smash(); game.shake = Math.max(game.shake, 0.3); } });
  if (Math.hypot(m.x - game.L.x, m.z - game.L.z) < 45) spName(m.x, m.y + 3, m.z, K);
}
// ---- Naruto Z: ảnh phân thân lao tới mục tiêu, lần lượt ném phi tiêu
function shurikenMesh() {
  const g = new THREE.Group(), steel = bmat('#4a505c');
  for (let i = 0; i < 4; i++) { const pv = new THREE.Group(), b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 4), steel); b.rotation.z = -Math.PI / 2; b.position.x = 0.17; pv.rotation.y = i * Math.PI / 2; pv.add(b); g.add(pv); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 12), bmat('#c8ccd6')); ring.rotation.x = Math.PI / 2; g.add(ring);
  return g;
}
function shurikenThrow(x, y, z, aim, fly) {
  const s = shurikenMesh();
  addFx(s, fly, (u) => {
    const [ax, ay, az] = aim(); s.position.set(x + (ax - x) * u, y + (ay + 1 - y) * u, z + (az - z) * u); s.rotation.y += 0.7;
    if (u >= 1) { burst(ax, ay + 1, az, '#ffffff', 8, 4, 0.3, 0.1, 0); burst(ax, ay + 1, az, '#c8202a', 6, 3, 0.4, 0.1, 6); }
  });
  if (game && Math.hypot(x - game.L.x, z - game.L.z) < 40) noise(0.1, 0.1, 3200);
}
function kageBunshinFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, tg = m.tg ? ent(m.tg) : null;
  const dash = K.dash / 1000, every = K.every / 1000, fly = 0.13, life = dash + (K.n - 1) * every + 0.5;
  const aim = () => (tg && tg.alive ? [tg.x, tg.y || 0, tg.z] : [m.tx, 0, m.tz]);
  p.fighter.playAnim('raise', 0.5); // kết ấn
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.summon(); }
  for (let i = 0; i < K.n; i++) {
    const side = i - (K.n - 1) / 2, sx = m.x + Math.cos(m.yaw) * side * 1.2, sz = m.z - Math.sin(m.yaw) * side * 1.2; // hàng ngang hai bên Naruto
    const f = new Fighter(p.profile), throwAt = dash + i * every - fly;
    f.group.position.set(sx, m.y, sz); f.group.rotation.y = m.yaw; summonSmoke(sx, sz, 0.8);
    let last = performance.now() / 1000, thrown = false, ex = sx, ez = sz;
    addFx(f.group, life, (u) => {
      const T = u * life, tnow = performance.now() / 1000, dt = Math.min(0.05, tnow - last); last = tnow;
      const [ax, , az] = aim(), k = Math.min(1, T / (dash - 0.1)), e = 1 - (1 - k) * (1 - k);
      if (k < 1) { const back = Math.atan2(sx - ax, sz - az) + side * 0.45; ex = ax + Math.sin(back) * 3.2; ez = az + Math.cos(back) * 3.2; } // đứng thành vòng cung trước mục tiêu
      const x = sx + (ex - sx) * e, z = sz + (ez - sz) * e;
      f.group.position.set(x, m.y + Math.sin(k * Math.PI) * 0.6, z); f.group.rotation.y = Math.atan2(ax - x, az - z);
      f.update(dt, { speed: k < 1 ? 1.3 : 0, grounded: true });
      if (k < 1 && Math.random() < 0.4) burst(x, m.y + 0.2, z, '#d8d0c0', 1, 1, 0.3, 0.1, 0);
      if (!thrown && T >= throwAt) { thrown = true; f.playAnim('throw', 0.35); shurikenThrow(x, m.y + 1.4, z, aim, fly); }
      if (u >= 1) summonSmoke(x, z, 0.8);
    });
  }
}
// ---- Tengen Z: ném đạn mù – bom nhỏ bay vòng cung, nổ thành đám khói tím xám
function smokeCloud(x, z, K) {
  const g = game; if (!g) return;
  burst(x, 0.8, z, '#ffffff', 14, 6, 0.3, 0.14, 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28, d = i ? K.rad * 0.5 : 0, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, life = 2.6;
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? '#7a6a8a' : '#4a4252', transparent: true, opacity: 0.8, depthWrite: false }), puff = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), mat);
    addFx(puff, life, (u) => { puff.position.set(px, 0.6 + u * 1.2, pz); puff.scale.setScalar((0.4 + Math.min(1, u * 5) * K.rad * 0.55) * (1 + u * 0.3)); mat.opacity = 0.8 * (u < 0.6 ? 1 : (1 - u) / 0.4); });
  }
  if (Math.hypot(x - g.L.x, z - g.L.z) < 45) { noise(0.35, 0.22, 600); g.shake = Math.max(g.shake, 0.25); }
}
function blindBombFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, fly = K.fly / 1000, gap = K.gap / 1000;
  const sx = m.x + Math.sin(m.yaw) * 0.5, sy = m.y + 1.6, sz = m.z + Math.cos(m.yaw) * 0.5;
  p.fighter.playAnim('throw', 0.45);
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.swing(); }
  m.pts.forEach(([x, z], i) => {
    const T = fly + i * gap, bomb = new THREE.Group(), fuse = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), bmat('#ffcf4a'));
    bomb.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bmat('#2a2232'))); fuse.position.y = 0.17; bomb.add(fuse);
    warnDisk(x, z, K.rad, T, K.c);
    addFx(bomb, T, (u) => {
      bomb.position.set(sx + (x - sx) * u, sy + (0.4 - sy) * u + Math.sin(u * Math.PI) * 2.6, sz + (z - sz) * u); bomb.rotation.x += 0.3;
      if (Math.random() < 0.5) burst(bomb.position.x, bomb.position.y + 0.17, bomb.position.z, '#ffb03a', 1, 0.5, 0.2, 0.05, 0);
      if (u >= 1) smokeCloud(x, z, K);
    });
  });
}
// bị mù: chữ + khói quanh đầu; nếu là mình thì màn hình tối sầm
function onBlind(m) {
  const o = ent(m.id); if (!o) return;
  dmgText(o.x, (o.y || 0) + 2.6, o.z, '🌫️ MÙ ' + m.d + 's', 'me');
  for (let i = 0; i < 8; i++) later((i * m.d) / 8, () => { if (game && o.alive) burst(o.x, (o.y || 0) + 1.7, o.z, '#4a4252', 6, 1.2, 0.7, 0.2, -1); });
  if (o === game.me) {
    let el = document.getElementById('blindfx');
    if (!el) { el = document.createElement('div'); el.id = 'blindfx'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;background:radial-gradient(circle at 50% 55%, rgba(20,14,26,0.55) 0%, rgba(14,10,18,0.97) 20%, #0a080c 60%)'; document.body.appendChild(el); }
    el.style.transition = 'opacity 0.2s'; el.style.opacity = '1';
    clearTimeout(el._t); el._t = setTimeout(() => { el.style.transition = 'opacity 0.6s'; el.style.opacity = '0'; }, Math.max(0, m.d * 1000 - 600));
    toast('🌫️ Bị đạn mù – không nhìn thấy gì ' + m.d + ' giây!');
  }
}
// ---- Gojo C: bật cao, lộn người, tụ cầu Hách đỏ trên tay rồi bắn
function flipBlastFx(m, p, K) {
  const g = game, d = m.d, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, f = p.fighter;
  f.playAnim('flip', d);
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.dash(); }
  burst(m.x, m.y + 0.1, m.z, '#ffffff', 16, 4, 0.4, 0.12, 0); groundRing(m.x, m.y, m.z, K.c, 2, 0.4);
  addFx(new THREE.Group(), d, (u) => { f.flipX = u >= 1 ? 0 : -u * Math.PI * 2; }); // lộn ngược ra sau một vòng
  const mat = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }), orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat);
  addFx(orb, d, (u) => {
    orb.position.set(p.x + Math.sin(p.yaw) * 0.6, p.y + 1.4, p.z + Math.cos(p.yaw) * 0.6); orb.scale.setScalar(0.3 + u * 1.1 + Math.sin(u * 50) * 0.06);
    if (Math.random() < 0.5) burst(orb.position.x, orb.position.y, orb.position.z, Math.random() < 0.4 ? '#ffffff' : K.c, 1, 2, 0.3, 0.08, 0);
  });
  later(d, () => {
    if (!game) return; f.flipX = 0; f.playAnim('shoot', 0.4);
    burst(p.x + Math.sin(p.yaw) * 0.8, p.y + 1.4, p.z + Math.cos(p.yaw) * 0.8, K.c, 20, 7, 0.4, 0.14, 0);
    if (near) { sfx.fire(); tone(180, 0.35, 'sawtooth', 0.08, -60); }
  });
}
// ---- Sanji C: chân bốc lửa, xoay người tung cú đá sút quả cầu lửa
function fireShotFx(m, p, K) {
  const g = game, d = m.d, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, f = p.fighter;
  f.playAnim('highkick', d + 0.3);
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.fire(); }
  const foot = () => [p.x + Math.sin(p.yaw) * 0.5, p.y + 0.5, p.z + Math.cos(p.yaw) * 0.5];
  const mat = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }), ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9), mat);
  addFx(ball, d, (u) => { // cầu lửa tụ ở mũi chân
    const [x, y, z] = foot(); ball.position.set(x, y, z); ball.scale.setScalar(0.4 + u * 1.2 + Math.sin(u * 45) * 0.08);
    if (Math.random() < 0.7) burst(x, y, z, Math.random() < 0.35 ? '#ffd23a' : K.c, 1, 1.6, 0.35, 0.12, -4);
  });
  later(d, () => {
    if (!game) return; const [x, y, z] = foot();
    burst(x, y + 0.4, z, K.c, 26, 8, 0.45, 0.16, 0); burst(x, y + 0.4, z, '#ffe27a', 12, 5, 0.3, 0.1, 0); groundRing(m.x, m.y, m.z, K.c, 2, 0.4);
    if (near) { sfx.smash(); noise(0.25, 0.25, 1200); }
  });
}
// ---- Itachi C: Susanoo đỏ hiện sau lưng, giơ kiếm Totsuka rồi chém dọc xuống; mặt đất nứt theo đường chém
function susaSwordFx(m, p, K) {
  const g = game, d = m.d, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), len = Math.max(2, m.len), stay = 0.8, tot = d + stay;
  p.fighter.playAnim('raise', d + 0.2);
  if (near) { spName(m.x, m.y + 3.3, m.z, K); tone(80, d, 'sawtooth', 0.1, 90); }
  lineWarn(m.x, m.z, m.yaw, len, K.w * 2, K.c, d);
  // thân Susanoo: lồng ngực + đầu trong suốt màu đỏ cam, mọc lên sau lưng Itachi
  const body = new THREE.Group(), sm = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.0, 3.4, 12), sm); torso.position.y = 3.2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), sm); head.position.y = 5.5; head.scale.set(1, 1.15, 1);
  for (let i = 0; i < 4; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(1.35 - i * 0.08, 0.07, 6, 20, Math.PI), sm); rib.rotation.set(0, Math.PI / 2, Math.PI / 2); rib.position.y = 2.4 + i * 0.55; body.add(rib); }
  for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), bmat('#ffe8a0')); eye.position.set(s * 0.32, 5.6, 0.78); body.add(eye); }
  body.add(torso, head);
  addFx(body, tot, (u) => { const t = u * tot; body.position.set(m.x - sx * 0.8, m.y - 1 + Math.min(1, t / 0.35), m.z - sz * 0.8); body.rotation.y = m.yaw; sm.opacity = 0.4 * Math.min(1, t / 0.3) * (t > d ? Math.max(0, 1 - (t - d) / stay) : 1); });
  // kiếm Totsuka: lưỡi dài bằng đường chém, vung từ trên cao xuống chạm đất phía trước
  const H = 5.2, pivot = new THREE.Group(), bm = new THREE.MeshBasicMaterial({ color: '#ffd0b0', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, len, 0.14), bm); blade.position.y = len / 2;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.9, len, 0.06), new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); edge.position.y = len / 2;
  pivot.add(blade, edge);
  const a0 = -0.5, a1 = Math.PI / 2 + Math.atan(H / len);
  addFx(pivot, tot, (u) => {
    const t = u * tot, k = Math.min(1, t / d), e = k < 0.6 ? k / 0.6 * 0.15 : 0.15 + Math.pow((k - 0.6) / 0.4, 2) * 0.85; // giơ lên chậm rồi bổ xuống thật nhanh
    pivot.position.set(m.x, m.y + H, m.z); pivot.rotation.set(a0 + (a1 - a0) * e, m.yaw, 0, 'YXZ');
    bm.opacity = 0.85 * (t > d ? Math.max(0, 1 - (t - d) / stay) : 1);
  });
  later(d, () => {
    if (!game) return;
    groundCracks(m.x, m.z, m.yaw, len);
    for (let i = 1; i <= 4; i++) { const k = (i / 4) * len; rockSmash(m.x + sx * k, m.z + sz * k, { rad: 2 }); }
    burst(m.x + sx * len, 1, m.z + sz * len, K.c, 30, 9, 0.6, 0.18, 4); groundRing(m.x + sx * len * 0.5, m.y, m.z + sz * len * 0.5, K.c, len * 0.5, 0.5);
    if (near) { sfx.smash(); noise(0.7, 0.35, 250); g.shake = Math.max(g.shake, 0.8); }
  });
}
// ---- Tôn Ngộ Không
// gậy đỏ sẫm, hai đầu bịt vàng, vài vòng vàng trên thân (trục dọc +Y, gốc ở y = 0, dài 1 – kéo dài bằng scale.y)
function ruyiStaffMesh() {
  const grp = new THREE.Group(), body = new THREE.Group(); grp.add(body);
  const iron = new THREE.MeshBasicMaterial({ color: '#8a1a16' }), gold = new THREE.MeshBasicMaterial({ color: '#ffcc33' });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14), iron); rod.position.y = 0.5; body.add(rod);
  for (const y of [0.04, 0.96]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.08, 14), gold); cap.position.y = y; body.add(cap); }
  for (const y of [0.25, 0.5, 0.75]) { const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.02, 14), gold); ring.position.y = y; body.add(ring); }
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1, 12, 1, true), addMat('#ffcc33', 0.25)); glow.position.y = 0.5; body.add(glow);
  grp.userData.glow = glow.material;
  return grp;
}
// Q: Như Ý hoá lớn – giơ gậy lên, gậy dài ra và to ra, rồi bổ thẳng xuống đất phía trước → nứt đất
function ruyiSlamFx(m, p, K) {
  const g = game, d = K.delay / 1000, len = Math.max(3, m.len || K.len), near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), stay = 0.7, tot = d + stay;
  p.fighter.playAnim('raise', d); later(d * 0.85, () => game && p.fighter.playAnim('smash', 0.5));
  if (near) { spName(m.x, m.y + 3.3, m.z, K); tone(110, d, 'sawtooth', 0.08, 220); }
  lineWarn(m.x, m.z, m.yaw, len, K.w * 2, K.c, d);
  const H = 1.4, pivot = new THREE.Group(), staff = ruyiStaffMesh(); pivot.add(staff);
  const a0 = -0.35, a1 = Math.PI / 2 + Math.atan(H / len), full = Math.hypot(len, H);
  addFx(pivot, tot, (u) => {
    const t = u * tot, k = Math.min(1, t / d), grow = Math.min(1, k / 0.55);
    const e = k < 0.6 ? k / 0.6 * 0.1 : 0.1 + Math.pow((k - 0.6) / 0.4, 2) * 0.9; // giơ cao, dài ra, rồi bổ xuống thật nhanh
    const th = (0.05 + grow * 0.25) * (K.thick || 1); staff.scale.set(th, 2.4 + grow * (full - 2.4), th); // K.thick: gậy to gấp K.thick lần
    pivot.position.set(m.x + sx * 0.3, m.y + H, m.z + sz * 0.3); pivot.rotation.set(a0 + (a1 - a0) * e, m.yaw, 0, 'YXZ');
    staff.userData.glow.opacity = 0.25 * (t > d ? Math.max(0, 1 - (t - d) / stay) : 1);
    staff.visible = t < d + stay * 0.8;
  });
  if (near) for (let i = 0; i < 6; i++) later(i * d / 7, () => game && burst(m.x, m.y + 2 + i * 0.4, m.z, '#ffd75a', 4, 2, 0.4, 0.1, -1));
  later(d, () => {
    if (!game) return;
    groundCracks(m.x, m.z, m.yaw, len);
    for (let i = 1; i <= 4; i++) { const k = (i / 4) * len; rockSmash(m.x + sx * k, m.z + sz * k, { rad: 2 }); }
    burst(m.x + sx * len, 1, m.z + sz * len, K.c, 30, 9, 0.6, 0.18, 4); groundRing(m.x + sx * len * 0.5, m.y, m.z + sz * len * 0.5, K.c, len * 0.5, 0.5);
    if (near) { sfx.smash(); noise(0.7, 0.35, 250); g.shake = Math.max(g.shake, 0.85); }
  });
}
// E: xoay tít gậy trước người (đĩa vàng mờ) rồi lướt tới, giáng gậy (vụ nổ ở điểm đáp do 'boom' fx 'ruyi' vẽ)
function ruyiSpinFx(m, p, K) {
  const g = game, c0 = (K.charge || 0) / 1000, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  p.fighter.playAnim('chainspin', c0 + 0.1);
  if (near) { spName(m.x, m.y + 3, m.z, K); tone(330, c0, 'triangle', 0.06, 500); }
  const spin = new THREE.Group(), staff = ruyiStaffMesh(); staff.scale.set(0.05, 2.6, 0.05); staff.position.y = -1.3; spin.add(staff);
  const disc = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 6, 32), addMat('#ffcc33', 0.55)); spin.add(disc);
  addFx(spin, c0 + 0.35, (u) => {
    const t = u * (c0 + 0.35), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    spin.position.set(p.x + fx * 0.75, p.y + 1.25, p.z + fz * 0.75); spin.rotation.set(0, p.yaw, 0); spin.rotateZ(t * 28); // gậy quay như chong chóng trước mặt
    disc.material.opacity = 0.55 * (1 - Math.max(0, (t - c0) / 0.35));
  });
  later(c0, () => { if (!game) return; p.fighter.playAnim('smash', 0.5); afterimage(p, p.x, p.y, p.z, p.yaw, K.c); });
}
// C: mây Cân Đẩu dưới chân khi bay, để lại vệt mây
function nimbusTick(p, f, dt) {
  const on = !!p.hover && p.alive && f.group.visible;
  f.cloud = !!p.hover && p.alive; // đứng yên trên mây (không có động tác chạy)
  if (!p.nimbus) {
    if (!on) return;
    const cl = new THREE.Group(), cm = new THREE.MeshBasicMaterial({ color: '#fff4c8', transparent: true, opacity: 0.92 }), cm2 = new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.85 });
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(G.sph(0.42 + (i % 3) * 0.12, 10, 8), i % 3 === 2 ? cm2 : cm); s.position.set((i - 3) * 0.32, (i % 2) * 0.08, ((i * 37) % 5 - 2) * 0.12); s.scale.y = 0.55; cl.add(s); }
    const tail = new THREE.Mesh(G.sph(0.3, 10, 8), cm2); tail.position.set(0, 0.05, -1.0); tail.scale.set(0.8, 0.5, 1.8); cl.add(tail);
    game.scene.add(cl); p.nimbus = cl;
  }
  const cl = p.nimbus; cl.visible = on; if (!on) return;
  const t = performance.now() / 1000;
  cl.position.set(p.x, p.y - 0.12 + Math.sin(t * 3) * 0.05, p.z); cl.rotation.y = p.yaw;
  if (Math.random() < dt * 30) burst(p.x - Math.sin(p.yaw) * 1.1 + (Math.random() - 0.5) * 0.6, p.y - 0.1, p.z - Math.cos(p.yaw) * 1.1 + (Math.random() - 0.5) * 0.6, Math.random() < 0.6 ? '#ffffff' : '#ffe08a', 1, 0.5, 0.6, 0.22, -0.3);
}
// Z: nhổ lông hoá phân thân – khói, lông vàng bay, chủ biến mất (tàng hình)
function monkeyCloneFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  p.fighter.playAnim('throw', 0.4);
  summonSmoke(m.x, m.z, 2); burst(m.x, m.y + 1.6, m.z, '#ffcc33', 24, 5, 0.8, 0.07, 1);
  if (near) { spName(m.x, m.y + 3, m.z, K); sfx.blink(); }
  if (p === g.me) { g.L.invisT = m.d; toast('🐒 Đang tàng hình – tấn công sẽ lộ diện'); }
}
// ---- Hades
const HDC = '#8a5aff';
// biến người thành bóng ma trong suốt (chiến binh linh hồn)
// phân thân Muzan: nhuốm đỏ máu thịt
function fleshify(f) {
  const red = new THREE.Color('#7a0814');
  f.group.traverse((o) => { if (!o.isMesh || !o.material || Array.isArray(o.material) || o.material.side === THREE.BackSide) return; const m = o.material.clone(); if (m.color) m.color.lerp(red, 0.5); if (m.emissive) m.emissive = new THREE.Color('#2a0006'); o.material = m; });
}
function ghostify(f, col) {
  f.group.traverse((o) => { if (!o.isMesh || !o.material) return; const back = o.material.side === THREE.BackSide; o.material = new THREE.MeshBasicMaterial({ color: back ? '#d8c8ff' : col, transparent: true, opacity: back ? 0.75 : 0.55, depthWrite: false, side: o.material.side }); });
}
// một khúc xích trồi lên từ lòng đất rồi chìm xuống
function chainColumn(getPos, h, life, col = HDC) {
  const grp = new THREE.Group(), n = Math.max(3, Math.round(h / 0.32));
  for (let i = 0; i < n; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 5, 10), bmat(i % 2 ? '#1a1024' : '#6a6a7a')); l.position.y = 0.16 + i * 0.3; l.rotation.set(i % 2 ? Math.PI / 2 : 0, i * 0.5, 0); grp.add(l); }
  const gl = new THREE.Mesh(G.sph(0.2, 8, 6), addMat(col, 0.7)); gl.position.y = h + 0.2; grp.add(gl);
  addFx(grp, life, (u) => { const [x, y, z] = getPos(); const rise = Math.min(1, u * 6) * (u > 0.8 ? (1 - u) / 0.2 : 1); grp.position.set(x, y - h * (1 - rise), z); gl.scale.setScalar(0.8 + Math.sin(u * 40) * 0.2); });
}
// Q: cường hoá ma kiếm bằng hắc khí – quầng tím đen quanh kiếm, hắc khí bốc lên
function darkBladeFx(m, p, K) {
  const g = game, f = p.fighter, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  f.playAnim('raise', 0.6); groundRing(m.x, m.y, m.z, K.c, 2.6, 0.6); burst(m.x, m.y + 1.2, m.z, K.c, 24, 6, 0.7, 0.16, 2); burst(m.x, m.y + 1.0, m.z, '#14001e', 16, 4, 0.7, 0.2, 3);
  if (near) { spName(m.x, m.y + 3.3, m.z, K); tone(90, 0.5, 'sawtooth', 0.1, 200); }
  const mat = addMat(K.c, 0.5), halo = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.7, 0.14), mat), wo = f.wobj && (f.wobj.userData.inner || f.wobj); halo.position.set(0.01, 0.86, 0); halo.scale.set(1, 0.8, 1);
  if (wo) wo.add(halo);
  addFx(new THREE.Group(), m.d, (u) => {
    mat.opacity = 0.35 + Math.sin(u * m.d * 14) * 0.2; if (!p.alive) return;
    if (Math.random() < 0.6) burst(p.x + (Math.random() - 0.5) * 0.8, p.y + 0.8 + Math.random() * 1.2, p.z + (Math.random() - 0.5) * 0.8, Math.random() < 0.5 ? K.c : '#14001e', 1, 1, 0.6, 0.12, 2);
  });
  later(m.d, () => { if (wo && wo.parent) wo.remove(halo); });
}
// E: xích ma thuật trồi từ lòng đất dọc đường thẳng, quấn quanh kẻ bị trói
function hadesChainFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), o = m.tg ? ent(m.tg) : null;
  p.fighter.playAnim('smash', 0.5); if (near) { spName(m.x, m.y + 3.3, m.z, K); tone(110, 0.5, 'sawtooth', 0.1, 300); }
  const end = o ? Math.hypot(m.ax - m.x, m.az - m.z) : K.range * 0.8;
  for (let i = 1; i <= 12; i++) { const u = i / 12, x = m.x + sx * end * u, z = m.z + sz * end * u; later(u * 0.25, () => { if (!game) return; chainColumn(() => [x, 0, z], 0.9 + Math.random() * 0.5, 0.7); burst(x, 0.2, z, HDC, 4, 2, 0.3, 0.1, 3); }); }
  if (!o) return;
  later(0.28, () => {
    if (!game) return;
    groundRing(m.ax, 0, m.az, HDC, K.leash, 0.6); burst(o.x, 0.4, o.z, '#14001e', 20, 5, 0.5, 0.16, 4);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; chainColumn(() => [o.x + Math.sin(a) * 0.9, 0, o.z + Math.cos(a) * 0.9], 2.3, m.d); }
    const sig = new THREE.Mesh(new THREE.RingGeometry(K.leash - 0.15, K.leash, 40), new THREE.MeshBasicMaterial({ color: HDC, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); sig.rotation.x = -Math.PI / 2;
    addFx(sig, m.d, (u) => { sig.position.set(m.ax, 0.07, m.az); sig.material.opacity = 0.3 + 0.35 * Math.sin(u * m.d * 12); sig.rotation.z = u * 6; });
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.3); }
  });
}
// C: cổng địa ngục mở ra trước mặt, linh hồn tuôn ra
function hellGateFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), gx = m.x + fx * 2.6, gz = m.z + fz * 2.6;
  p.fighter.playAnim('raise', 0.8); if (near) { spName(m.x, m.y + 3.4, m.z, K); tone(70, 1.0, 'sawtooth', 0.12, 120); noise(0.6, 0.2, 300); }
  groundRing(m.x, m.y, m.z, K.c, 4, 0.8);
  const grp = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(1.9, 28), new THREE.MeshBasicMaterial({ color: '#0a0010', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })), ring = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.14, 8, 40), addMat(K.c, 0.9)), ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 6, 36), addMat('#ff3a6a', 0.7));
  grp.add(disc, ring, ring2);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28, sp = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.7, 5), bmat('#e8e0f0')); sp.position.set(Math.sin(a) * 2.05, Math.cos(a) * 2.05, 0); sp.rotation.z = -a; grp.add(sp); } // răng cổng
  grp.rotation.y = m.yaw; grp.position.set(gx, 1.9, gz);
  addFx(grp, 2.2, (u) => { const k = Math.min(1, u * 6) * (u > 0.82 ? (1 - u) / 0.18 : 1); grp.scale.set(k, k, k); ring.rotation.z = u * 8; ring2.rotation.z = -u * 12; if (Math.random() < 0.6) burst(gx + (Math.random() - 0.5) * 2.4, 0.6 + Math.random() * 2.4, gz + (Math.random() - 0.5) * 2.4, Math.random() < 0.5 ? K.c : '#ff3a6a', 1, 1, 0.5, 0.14, 3); });
}
function hadesMsg(m) {
  const g = game;
  if (m.k === 'yank') { const o = ent(m.id); if (o) { burst(o.x, o.y + 1, o.z, HDC, 16, 5, 0.3, 0.12, 0); zigzag3(o.x, o.y + 2.2, o.z, o.x, 0, o.z, HDC, 0.8); } return; }
  if (m.k === 'chainboom' || m.k === 'boom') {
    const R = m.r, big = m.k === 'chainboom';
    boom(m.x, 0, m.z, R, HDC, 1); groundRing(m.x, 0, m.z, '#ffffff', R, 0.4); groundRing(m.x, 0, m.z, HDC, R * 1.3, 0.7);
    burst(m.x, 1, m.z, '#14001e', 30, 8, 0.7, 0.2, 3); burst(m.x, 1, m.z, '#cbb8ff', 26, 7, 0.9, 0.16, 5);
    for (let i = 0; i < (big ? 8 : 5); i++) later(i * 0.04, () => { const a = Math.random() * 6.28, d = Math.random() * R; if (game) burst(m.x + Math.sin(a) * d, 0.5, m.z + Math.cos(a) * d, '#e8e0ff', 8, 3, 1.0, 0.18, 5); });
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50) { sfx.smash(); noise(0.6, 0.3, 300); g.shake = Math.max(g.shake, big ? 0.7 : 0.4); }
    return;
  }
  if (m.k === 'souls') for (const [x, z] of m.pts) { // linh hồn lao vào kẻ địch
    const a = Math.random() * 6.28, sx0 = x + Math.sin(a) * 3, sz0 = z + Math.cos(a) * 3;
    zigzag3(sx0, 2.5, sz0, x, 1.0, z, '#cbb8ff', 0.8); later(0.3, () => { if (game) { burst(x, 1, z, '#e8e0ff', 14, 5, 0.5, 0.14, 2); burst(x, 0.5, z, HDC, 10, 4, 0.5, 0.16, 3); groundRing(x, 0, z, HDC, 1.5, 0.4); } });
  }
}
// Z: lãnh địa địa ngục – mặt đất hoá địa ngục, linh hồn trồi lên liên tục
function hellRealmFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 80, R = K.rad, T = m.d;
  p.fighter.playAnim('raise', 1.4); if (near) { spName(m.x, m.y + 3.6, m.z, K); sfx.roar(); noise(1.0, 0.3, 200); g.shake = Math.max(g.shake, 0.5); }
  groundRing(m.x, 0, m.z, '#ffffff', R, 0.5); groundRing(m.x, 0, m.z, K.c, R * 1.2, 1.0); boom(m.x, 0, m.z, R * 0.5, K.c, 1);
  const grp = new THREE.Group(), dm = new THREE.MeshBasicMaterial({ color: '#12041f', transparent: true, opacity: 0, depthWrite: false }), disc = new THREE.Mesh(new THREE.CircleGeometry(R, 48), dm), rm = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; const rim = new THREE.Mesh(new THREE.RingGeometry(R - 0.3, R, 56), rm), rune = new THREE.Mesh(new THREE.RingGeometry(R * 0.55, R * 0.58, 6), rm), rune2 = new THREE.Mesh(new THREE.RingGeometry(R * 0.3, R * 0.32, 5), rm);
  for (const r of [rim, rune, rune2]) { r.rotation.x = -Math.PI / 2; r.position.y = 0.07; grp.add(r); } grp.add(disc);
  addFx(grp, T + 1.0, (u) => {
    const t = u * (T + 1.0), k = Math.min(1, t * 3) * (t > T ? Math.max(0, 1 - (t - T)) : 1);
    grp.position.set(m.x, 0, m.z); dm.opacity = 0.78 * k; rm.opacity = (0.5 + Math.sin(t * 6) * 0.25) * k; rune.rotation.z = t * 0.6; rune2.rotation.z = -t * 0.9;
    if (t < T && Math.random() < 0.85) { // linh hồn trồi lên
      const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * R * 0.95, x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d, soul = new THREE.Group(), mt = addMat('#d8c8ff', 0.6);
      const head = new THREE.Mesh(G.sph(0.22, 8, 6), mt), body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 7), mt); body.position.y = -0.6; body.rotation.x = Math.PI; soul.add(head, body);
      const hh = 1.6 + Math.random() * 1.6; addFx(soul, 1.1, (v) => { soul.position.set(x, 0.2 + hh * v, z); mt.opacity = 0.6 * Math.sin(v * Math.PI); soul.rotation.y = v * 5; });
    }
    if (t < T && Math.random() < 0.5) { const a = Math.random() * 6.28, d = Math.random() * R; burst(m.x + Math.sin(a) * d, 0.1, m.z + Math.cos(a) * d, Math.random() < 0.5 ? K.c : '#ff3a6a', 1, 2, 0.7, 0.12, 3); }
  });
}
// ---- Tần Thủy Hoàng
const QIN_G = '#ffcc55', QIN_D = '#1a1820', QIN_W = '#eef6ff'; // QIN_W: chưởng trắng khi Thiên Nhãn (Z)
// Q: lướt để lại bóng mờ đen – vàng; tới nơi tung cú đấm thẳng, sóng xung kích hình nón bung ra ở đầu nắm đấm
function qinDashFx(m, p, K, len) {
  const g = game, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  for (let i = 0; i < 5; i++) later(i * 0.045, () => { if (game) afterimage(p, m.x + fx * len * i / 5, m.y, m.z + fz * len * i / 5, m.yaw, i % 2 ? QIN_G : QIN_D); });
  later(0.25, () => {
    if (!game) return;
    p.fighter.playAnim('superpunch', 0.42);
    const ex = m.x + fx * (len + 0.6), ez = m.z + fz * (len + 0.6), hy = m.y + 1.3, R = K.endR;
    const pv = new THREE.Group(); pv.position.set(ex, hy, ez); pv.rotation.y = m.yaw;
    const cm = addMat(QIN_G, 0.6); cm.side = THREE.DoubleSide;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), cm); cone.rotation.x = -Math.PI / 2; pv.add(cone); // đỉnh nón ở nắm đấm, miệng nón mở ra phía trước
    const rm = addMat('#ffffff', 0.9), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 32), rm); pv.add(ring);
    addFx(pv, 0.32, (u) => { const lz = 0.5 + u * R * 1.4, rr = 0.25 + u * R * 0.75; cone.scale.set(rr, lz, rr); cone.position.z = lz / 2; ring.position.z = lz; ring.scale.setScalar(rr); cm.opacity = 0.6 * (1 - u); rm.opacity = 0.9 * (1 - u); });
    burst(ex, hy, ez, '#ffffff', 14, 7, 0.3, 0.12, 0); burst(ex, hy, ez, QIN_G, 18, 9, 0.4, 0.15, 2);
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.4); }
  });
}
// E: thả phím – đẩy hai lòng bàn tay về trước, vòng khí nén bung ra trước tay
function qinPalmRelease(m, p, K) {
  const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), x = m.x + fx * 0.9, z = m.z + fz * 0.9, y = m.y + 1.15, s = 0.8 + (m.pw || 0) * 1.4;
  if (p.orbBall) p.orbBall.stop = true;
  const pv = new THREE.Group(); pv.position.set(x, y, z); pv.rotation.y = m.yaw;
  const rm = addMat('#ffffff', 0.85), ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 28), rm); pv.add(ring);
  addFx(pv, 0.3, (u) => { ring.scale.setScalar(s * (0.6 + u * 1.4)); ring.position.z = u * 0.8; rm.opacity = 0.85 * (1 - u); });
  burst(x, y, z, K.c, 18 + Math.round((m.pw || 0) * 20), 6, 0.35, 0.13, 0); if (m.zb) burst(x, y, z, '#ffffff', 14, 7, 0.4, 0.13, 0);
  if (m.pw >= 1 && Math.hypot(m.x - game.L.x, m.z - game.L.z) < 50) game.shake = Math.max(game.shake, 0.3);
}
// E (đang giữ phím): dồn khí vào lòng bàn tay, hạt năng lượng bị hút vào; 3 mốc tụ lực sáng dần
function qinChargeFx(p, K, grp, st) {
  const f = p.fighter, orb = new THREE.Group(), core = new THREE.Mesh(G.sph(0.16, 12, 9), addMat('#fff6d8', 0.95)), gm = addMat(K.c, 0.5), glow = new THREE.Mesh(G.sph(0.3, 12, 9), gm); orb.add(core, glow); grp.add(orb);
  const born = performance.now(); let lv = 0; f.playAnim('qcharge', K.hold + 3);
  addFx(grp, 6, () => {
    const held = (performance.now() - born) / 1000, pw = Math.min(1, held / K.hold), stage = pw >= 1 ? 2 : pw >= 0.5 ? 1 : 0;
    grp.visible = !st.stop && p.alive; if (!grp.visible) return;
    if (!f.atk) f.playAnim('qcharge', 3);
    const y = p.yaw || 0, fx = Math.sin(y), fz = Math.cos(y), s = 0.7 + stage * 0.45 + pw * 0.2 + Math.sin(held * 30) * 0.05;
    orb.position.set(p.x + fx * 0.55, p.y + 1.05, p.z + fz * 0.55); orb.scale.setScalar(s); gm.opacity = 0.4 + stage * 0.15;
    if (stage > lv) {
      lv = stage; groundRing(p.x, p.y, p.z, stage === 2 ? '#ffffff' : K.c, 1.6 + stage * 0.8, 0.4); burst(orb.position.x, orb.position.y, orb.position.z, '#ffffff', 16, 5, 0.3, 0.12, 0);
      if (p === game.me) dmgText(p.x, p.y + 2.8, p.z, stage === 2 ? '🐉 CỰC ĐẠI' : '🐉 TỤ NỬA', 'ammo');
      if (Math.hypot(p.x - game.L.x, p.z - game.L.z) < 40) tone(300 + stage * 160, 0.15, 'sine', 0.08, 200);
    }
    if (Math.random() < 0.8) { // hạt năng lượng hút vào lòng bàn tay
      const a = Math.random() * 6.28, d = 1.1 + Math.random() * 1.3, q = new THREE.Mesh(G.sph(0.05, 6, 5), bmat(Math.random() < 0.3 ? '#ffffff' : K.c)), ox = orb.position.x, oy = orb.position.y, oz = orb.position.z, y0 = (Math.random() - 0.3) * 1.5;
      addFx(q, 0.3, (u) => q.position.set(ox + Math.sin(a) * d * (1 - u), oy + y0 * (1 - u), oz + Math.cos(a) * d * (1 - u)));
    }
  });
}
// C: hạ tấn, hai tay chắn trước ngực, khiên khí vàng – đen mỏng quanh người trong cửa sổ đỡ
function qinParryFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, T = m.d;
  p.fighter.playAnim('qguard', T + 0.12);
  if (near) { spName(m.x, m.y + 3.2, m.z, K); tone(180, 0.25, 'triangle', 0.08, 120); }
  const gm = addMat(K.c, 0.28), dm = new THREE.MeshBasicMaterial({ color: QIN_D, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.BackSide }), grp = new THREE.Group();
  const sh = new THREE.Mesh(G.sph(1, 20, 14), gm), sh2 = new THREE.Mesh(G.sph(1, 20, 14), dm); sh.scale.set(0.95, 1.25, 0.95); sh2.scale.set(1.02, 1.3, 1.02); grp.add(sh, sh2);
  p.qinShield = grp;
  addFx(grp, T, (u) => { grp.visible = p.alive && p.qinShield === grp; grp.position.set(p.x, p.y + 1.1, p.z); grp.scale.setScalar(Math.min(1, (u * T) / 0.08)); gm.opacity = 0.28 + Math.sin(u * 40) * 0.06; });
  groundRing(m.x, m.y, m.z, K.c, 1.4, T);
}
function qinMsg(m) {
  const g = game, p = g.players.get(m.id);
  if (m.k !== 'parry') return;
  // đỡ trúng: loé vàng kim tại điểm va chạm, sóng chấn động quanh thân, chưởng phản công bay thẳng vào kẻ ra đòn
  const K = SPS.qinshi.kc, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), hx = m.x + fx * 0.6, hz = m.z + fz * 0.6, d = Math.hypot(m.tx - m.x, m.tz - m.z), fly = Math.min(0.25, d / 50);
  if (p) { p.qinShield = null; p.yaw = m.yaw; p.fighter.playAnim('palmR', 0.4); }
  if (p === g.me) { g.L.chargeT = 0; g.L.yaw = m.yaw; }
  boom(hx, m.y + 1.2, hz, 1.2, '#ffffff', 0); burst(hx, m.y + 1.3, hz, '#ffffff', 24, 9, 0.35, 0.13, 0); burst(hx, m.y + 1.3, hz, K.c, 24, 8, 0.5, 0.15, 2);
  dmgText(m.x, m.y + 3, m.z, '🛡️ PHẢN CHẤN!', 'spn');
  later(0.09, () => {
    if (!game) return;
    for (let i = 0; i < 3; i++) later(i * 0.06, () => game && groundRing(m.x, m.y, m.z, i % 2 ? '#ffffff' : K.c, K.rad * (0.6 + i * 0.25), 0.45));
    const sm = addMat(K.c, 0.45), sph = new THREE.Mesh(G.sph(1, 20, 14), sm); sph.position.set(m.x, m.y + 1, m.z);
    addFx(sph, 0.4, (u) => { sph.scale.set(K.rad * u + 0.1, K.rad * 0.5 * u + 0.1, K.rad * u + 0.1); sm.opacity = 0.45 * (1 - u); });
    if (d > 0.5) { const pm = spMesh({ sh: 'qpalm', sz: 0.8, c: K.c }); pm.lookAt(fx, 0, fz); addFx(pm, fly, (u) => pm.position.set(m.x + (m.tx - m.x) * u, m.y + 1.2 + (m.ty - m.y) * u, m.z + (m.tz - m.z) * u)); }
    later(fly, () => { if (game) { burst(m.tx, m.ty + 1.2, m.tz, '#ffffff', 16, 7, 0.35, 0.13, 0); burst(m.tx, m.ty + 1.2, m.tz, K.c, 20, 8, 0.45, 0.15, 2); } });
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50) { sfx.smash(); noise(0.3, 0.3, 1800); g.shake = Math.max(g.shake, 0.5); }
  });
}
// Z: tháo bịt mắt – dải vải bay lơ lửng rồi tan biến, Thiên Nhãn mở bừng rực sáng, hào quang đế vương bùng toả; K.dur giây mắt sáng, hào quang vàng quanh thân
function qinAuraFx(m, p, K) {
  const g = game, f = p.fighter, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 80, T = m.d, tok = {};
  f.playAnim('unblind', 0.9); p.qinZ = tok;
  if (near) { spName(m.x, m.y + 3.6, m.z, K); sfx.roar(); noise(0.6, 0.3, 300); }
  const cloth = new THREE.Group(), wm = new THREE.MeshBasicMaterial({ color: '#f2f0f4', transparent: true, side: THREE.DoubleSide, depthWrite: false }), rm2 = new THREE.MeshBasicMaterial({ color: '#b02a3a', transparent: true, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 5; i++) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.22), i === 1 ? rm2 : wm); sg.position.y = -i * 0.2; cloth.add(sg); }
  later(0.25, () => {
    if (!game || p.qinZ !== tok) return;
    if (f.qinAwake) f.qinAwake(true);
    const sx = p.x, sy = p.y + 1.9, sz = p.z;
    addFx(cloth, 1.4, (u) => { // dải bịt mắt bay lơ lửng rồi tan
      cloth.position.set(sx + Math.sin(u * 3) * 0.5, sy + u * 1.4, sz + Math.cos(u * 2.5) * 0.4); cloth.rotation.set(Math.sin(u * 9) * 0.6, u * 5, Math.sin(u * 7) * 0.4);
      cloth.children.forEach((c, i) => { c.rotation.x = Math.sin(u * 14 + i) * 0.5; }); wm.opacity = rm2.opacity = u < 0.6 ? 1 : (1 - u) / 0.4;
      if (u > 0.6 && Math.random() < 0.5) burst(cloth.position.x, cloth.position.y, cloth.position.z, '#fff6d8', 2, 1.5, 0.4, 0.08, -1);
    });
    boom(p.x, p.y, p.z, 3.4, K.c, 1); burst(p.x, p.y + 1.4, p.z, K.c, 46, 9, 0.9, 0.18, -2); burst(p.x, p.y + 1.85, p.z, '#ffffff', 20, 6, 0.4, 0.12, 0);
    for (let i = 0; i < 3; i++) later(i * 0.1, () => game && groundRing(p.x, p.y, p.z, i % 2 ? '#ffffff' : K.c, 2.5 + i * 1.5, 0.6));
    if (near) { tone(220, 0.9, 'sawtooth', 0.1, 260); g.shake = Math.max(g.shake, 0.6); }
  });
  const am = addMat(K.c, 0.2), aura = new THREE.Mesh(G.sph(1, 18, 12), am);
  addFx(aura, T, (u) => { // sức mạnh trắng toả quanh thân suốt thời gian Thiên Nhãn
    const t = u * T, on = p.alive && p.qinZ === tok; aura.visible = on && t > 0.25; if (!aura.visible) return;
    aura.position.set(p.x, p.y + 1.05, p.z); aura.scale.set(0.75, 1.25 + Math.sin(t * 6) * 0.05, 0.75); am.opacity = (t > T - 0.2 ? (T - t) / 0.2 : 1) * (0.2 + Math.sin(t * 9) * 0.05);
    if (Math.random() < 0.6) burst(p.x + (Math.random() - 0.5) * 0.9, p.y + 0.2 + Math.random() * 1.8, p.z + (Math.random() - 0.5) * 0.9, Math.random() < 0.7 ? K.c : '#ffffff', 1, 0.8, 0.6, 0.08, -2);
  });
  later(T, () => { if (p.qinZ !== tok) return; p.qinZ = null; if (f.qinAwake) f.qinAwake(false); if (game) burst(p.x, p.y + 1.85, p.z, K.c, 12, 2, 0.5, 0.1, -1); }); // hết Thiên Nhãn: bịt mắt quấn lại
}
// ================= Dương Tiễn =================
const YJ_GOLD = '#ffd24a', _dragV = new THREE.Vector3();
function yjSlashFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), st = m.st || 1, d = K.delay / 1000;
  if (near) { spName(m.x, m.y + 3.2, m.z, { name: K.name + ' ' + ['I', 'II', 'III'][st - 1], icon: K.icon, c: K.c, ui: K.ui }); sfx.dash(); }
  if (st === 2) { // lần 2: đâm xuyên (cường hoá nếu lần 1 trúng tướng)
    p.fighter.playAnim('thrust', 0.4);
    const L2 = m.emp ? K.len2 : K.thr.len, W2 = m.emp ? K.w2 : K.thr.w, mat = addMat('#ffffff', 0.85), mat2 = addMat(m.emp ? YJ_GOLD : '#cfe8ff', 0.5), grp = new THREE.Group();
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.26, L2, 8), mat), out = new THREE.Mesh(new THREE.ConeGeometry(W2 * 0.6, L2, 8), mat2);
    core.rotation.x = out.rotation.x = Math.PI / 2; core.position.z = out.position.z = L2 / 2; grp.add(core, out);
    grp.position.set(m.x, m.y + 1.4, m.z); grp.rotation.y = m.yaw;
    later(d * 0.6, () => { if (!game) return; addFx(grp, 0.35, (u) => { const k = Math.min(1, u * 5); grp.scale.set(1 - u * 0.6, 1 - u * 0.6, k); mat.opacity = 0.85 * (1 - u); mat2.opacity = 0.5 * (1 - u); }); for (let i = 1; i <= 6; i++) { const dd = L2 * i / 6; later(i * 0.025, () => { if (game) burst(m.x + sx * dd, m.y + 1.4, m.z + sz * dd, i % 2 ? '#ffffff' : m.emp ? YJ_GOLD : '#cfe8ff', 6, 5, 0.35, 0.13, 0); }); } if (near) tone(520, 0.2, 'sawtooth', 0.08, -200); });
    if (m.emp && near) dmgText(m.x, m.y + 3.8, m.z, '🔱 ĐÂM XUYÊN!', 'spn');
    return;
  }
  if (st === 3) { // lần 3: giáng thương đập đất, hất tung
    p.fighter.playAnim('smash', 0.55);
    const cx = m.x + sx * K.slam.fwd, cz = m.z + sz * K.slam.fwd, T = d + 0.12;
    warnDisk(cx, cz, K.slam.rad, T, YJ_GOLD);
    later(T * 0.45, () => { if (game) { crescent(m.x, m.y, m.z, m.yaw, '#ffffff', K.slam.fwd + 1.8, 120, Math.PI / 2, 0.3, 1.2); crescent(m.x, m.y, m.z, m.yaw, YJ_GOLD, K.slam.fwd + 1.4, 110, Math.PI / 2, 0.26, 1.2); } });
    later(T, () => {
      if (!game) return;
      boom(cx, 0.4, cz, K.slam.rad * 0.6, YJ_GOLD, 1); groundRing(cx, 0, cz, '#ffffff', K.slam.rad, 0.5); groundRing(cx, 0, cz, YJ_GOLD, K.slam.rad * 1.2, 0.7);
      rockSmash(cx, cz, { rad: K.slam.rad * 0.8 }); for (let i = 0; i < 6; i++) groundCracks(cx, cz, i * 1.05 + Math.random() * 0.4, K.slam.rad * (0.8 + Math.random() * 0.4));
      if (Math.hypot(cx - g.L.x, cz - g.L.z) < 50) { sfx.smash(); g.shake = Math.max(g.shake, 0.55); }
    });
    return;
  }
  p.fighter.playAnim('slash', 0.35);
  later(d * 0.6, () => { if (!game) return; crescent(m.x, m.y, m.z, m.yaw, '#dfe8ff', K.range, K.arc, 0.25, 0.3, 1.3); crescent(m.x, m.y, m.z, m.yaw, YJ_GOLD, K.range * 0.8, K.arc * 0.9, 0.25, 0.22, 1.3); if (near) tone(340, 0.18, 'triangle', 0.08, -120); });
}
function yjEyeFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), d = K.delay / 1000, f = p.fighter;
  f.playAnim('glare', d + 0.3); if (near) { spName(m.x, m.y + 3.4, m.z, K); tone(180, 0.5, 'sine', 0.1, 700); }
  const eye = f.yjEye; if (eye) { const s0 = eye.scale.clone(); eye.scale.multiplyScalar(2.2); later(d + 0.5, () => { if (eye) eye.scale.copy(s0); }); }
  for (let i = 0; i < 12; i++) later(i * d / 12, () => { if (game && p.alive) burst(p.x + sx * 0.3, p.y + 2.1, p.z + sz * 0.3, i % 2 ? '#ff5a4a' : YJ_GOLD, 3, 2, 0.3, 0.1, 0); });
  warnDisk(m.x + sx * 1, m.z + sz * 1, 1.0, d, '#ff5a4a');
  later(d, () => {
    if (!game) return; const L = K.len, mat = addMat('#ffe6a0', 0.9), mat2 = addMat('#ff4a3a', 0.45), grp = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, L, 8), mat), out = new THREE.Mesh(new THREE.CylinderGeometry(K.w * 0.5, K.w * 0.5, L, 10), mat2);
    core.rotation.x = out.rotation.x = Math.PI / 2; core.position.z = out.position.z = L / 2; grp.add(core, out);
    const yy = (p.y || 0) + 2.1; grp.position.set(p.x, yy, p.z); grp.rotation.y = m.yaw;
    addFx(grp, 0.45, (u) => { const k = 1 - u; grp.scale.set(k, k, 1); mat.opacity = 0.9 * k; mat2.opacity = 0.45 * k; });
    for (let i = 1; i <= 10; i++) { const dd = L * i / 10; later(i * 0.015, () => { if (game) { groundRing(p.x + sx * dd, 0, p.z + sz * dd, i % 2 ? '#ffe6a0' : '#ff4a3a', 1.2, 0.3); burst(p.x + sx * dd, 1.4, p.z + sz * dd, '#ffe6a0', 3, 3, 0.3, 0.1, 0); } }); }
    if (near) { sfx.boom(0.5); g.shake = Math.max(g.shake, 0.25); }
  });
}
// dấu Thiên Nhãn trên đầu kẻ bị đánh dấu
function yjMarkIcon(o, d) {
  const grp = new THREE.Group(), e = new THREE.Mesh(G.sph(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3a4a' })), r = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 6, 20), new THREE.MeshBasicMaterial({ color: YJ_GOLD }));
  e.scale.set(0.6, 1.4, 0.4); grp.add(e, r);
  addFx(grp, d, (u) => { if (!o || !o.alive) { grp.visible = false; return; } grp.visible = true; grp.position.set(o.x, o.y + 3.3 + Math.sin(u * d * 6) * 0.08, o.z); r.rotation.z = u * d * 3; grp.rotation.y = u * d * 2; });
}
function yjMsg(m) {
  const g = game, o = ent(m.id);
  if (m.k === 'pow') { if (o) { dmgText(o.x, o.y + 3.1, o.z, '⚡ Thần lực x' + m.n, 'ammo'); groundRing(o.x, o.y, o.z, YJ_GOLD, 1.4 + m.n * 0.3, 0.4); burst(o.x, o.y + 1.4, o.z, YJ_GOLD, 8 + m.n * 3, 4, 0.5, 0.12, 0); } return; }
  if (m.k === 'emp') { if (o) { dmgText(o.x, o.y + 3.4, o.z, '🔱 ĐÒN KẾ ĐÂM XUYÊN', 'spn'); const f = o.fighter, wo = f && f.wobj && (f.wobj.userData.inner || f.wobj); if (wo) { const mat = addMat('#fff2b0', 0.5), h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 0.14), mat); h.position.set(0.01, 2.2, 0); wo.add(h); addFx(new THREE.Group(), m.d, (u) => { mat.opacity = 0.35 + Math.sin(u * m.d * 16) * 0.2; }); later(m.d, () => { if (h.parent) h.parent.remove(h); }); } } return; }
  if (m.k === 'mark') { for (const id of m.ids) { const t = ent(id); if (t) { yjMarkIcon(t, m.d); burst(t.x, t.y + 2.3, t.z, '#ff3a4a', 12, 4, 0.5, 0.12, 0); dmgText(t.x, t.y + 3.6, t.z, '👁️ ĐÁNH DẤU', 'ammo'); } } return; }
  if (m.k === 'markhit') { const t = ent(m.id); if (t) { burst(t.x, t.y + 1.6, t.z, '#ff3a4a', 14, 6, 0.4, 0.13, 0); burst(t.x, t.y + 1.6, t.z, '#ffffff', 8, 7, 0.3, 0.1, 0); } return; }
  if (m.k === 'wave2') { // dư chấn thần lực lần 2
    groundRing(m.x, 0, m.z, YJ_GOLD, m.r, 0.8); groundRing(m.x, 0, m.z, '#ffffff', m.r * 0.7, 0.6); boom(m.x, 0.4, m.z, m.r * 0.45, YJ_GOLD, 1);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; burst(m.x + Math.sin(a) * m.r * 0.9, 0.4, m.z + Math.cos(a) * m.r * 0.9, i % 2 ? '#ffffff' : YJ_GOLD, 5, 6, 0.5, 0.15, 3); }
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60) { sfx.boom(1); g.shake = Math.max(g.shake, 0.7); }
  }
}
// Z: Thần Long – rồng phương Đông trắng vàng: sừng nai vàng, râu dài, bờm lửa vàng, thân rắn uốn lượn vảy trắng, vây lưng + vảy bụng vàng, bốn chân vuốt vàng, đuôi chùm lửa
const YJ_W = '#f6f4ec', YJ_W2 = '#e0dacb', YJ_G2 = '#e8b830', V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function yjAim(par, geo, c, base, dir, len, ol = true) { // gai/vây: hình nón gốc tại base, mũi hướng dir, dài len
  const m = M(geo, c, { outline: ol, ot: 1.08 }), dv = V3(...dir).normalize(); m.quaternion.setFromUnitVectors(V3(0, 1, 0), dv); m.scale.y = len;
  m.position.set(base[0] + dv.x * len / 2, base[1] + dv.y * len / 2, base[2] + dv.z * len / 2); par.add(m); return m;
}
function yjDragonHead() {
  const h = new THREE.Group(), P = (par, geo, c, x, y, z, rx = 0, ry = 0, rz = 0, ol = true) => put(par, M(geo, c, { outline: ol, ot: 1.05 }), x, y, z, rx, ry, rz);
  const glow = (geo, c, x, y, z) => put(h, new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c })), x, y, z);
  P(h, G.sph(0.62, 16, 12), YJ_W, 0, 0.05, 0).scale.set(1, 0.85, 1.1);            // sọ
  P(h, G.box(0.78, 0.42, 1.25), YJ_W, 0, 0.02, 0.95);                               // mõm trên
  P(h, G.sph(0.3, 12, 10), YJ_W, 0, 0.1, 1.58).scale.set(1.3, 0.8, 0.9);            // mũi phồng
  P(h, G.box(0.5, 0.1, 1.0), YJ_G2, 0, 0.26, 0.85, 0, 0, 0, false);                 // sống mũi vàng
  const jaw = new THREE.Group(); jaw.position.set(0, -0.22, 0.3); jaw.rotation.x = 0.4; h.add(jaw); h.userData.jaw = jaw;
  P(jaw, G.box(0.66, 0.16, 1.25), YJ_W2, 0, -0.05, 0.62);
  for (let i = 0; i < 5; i++) yjAim(jaw, G.cone(0.035, 1, 4), YJ_G2, [(i - 2) * 0.1, -0.12, 0.05 - i % 2 * 0.1], [(i - 2) * 0.2, -1, -0.5], 0.5, false); // râu cằm
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) P(h, G.cone(0.045, 0.2, 4), '#ffffff', s * 0.3, -0.24, 0.7 + i * 0.28, Math.PI, 0, 0, false); // răng trên
    for (let i = 0; i < 3; i++) P(jaw, G.cone(0.04, 0.16, 4), '#ffffff', s * 0.25, 0.1, 0.45 + i * 0.28, 0, 0, 0, false);  // răng dưới
    P(h, G.cone(0.065, 0.36, 5), '#ffffff', s * 0.32, -0.32, 1.42, Math.PI, 0, 0, false);  // nanh
    glow(G.sph(0.13, 10, 8), '#ffcc33', s * 0.42, 0.3, 0.48); glow(G.box(0.03, 0.16, 0.03), '#3a1200', s * 0.5, 0.3, 0.56); // mắt vàng rực, đồng tử dọc
    P(h, G.box(0.36, 0.09, 0.32), YJ_G2, s * 0.4, 0.46, 0.5, 0, 0, s * -0.3);          // gờ mày vàng
    P(h, G.sph(0.06, 6, 5), '#3a2a1a', s * 0.16, 0.2, 1.8, 0, 0, 0, false);            // lỗ mũi
    // sừng nai vàng nhiều nhánh
    const horn = new THREE.Group(); horn.position.set(s * 0.3, 0.5, -0.15); horn.rotation.set(-1.0, 0, -s * 0.35); h.add(horn);
    P(horn, G.cyl(0.05, 0.1, 1.6, 7), YJ_G2, 0, 0.8, 0);
    for (const [y, rx, rz, l] of [[0.45, 0.9, 0, 0.55], [0.9, 0.75, -s * 0.6, 0.5], [1.3, 0.55, s * 0.5, 0.42]]) { const b = new THREE.Group(); b.position.set(0, y, 0); b.rotation.set(rx, 0, rz); horn.add(b); P(b, G.cone(0.045, l, 6), YJ_G2, 0, l / 2, 0); }
    // tai vây
    yjAim(h, G.cone(0.14, 1, 4), YJ_W2, [s * 0.5, 0.2, -0.2], [s * 0.8, 0.3, -1], 0.55);
    // râu dài uốn lượn
    const wp = [V3(s * 0.32, -0.02, 1.66), V3(s * 0.85, 0.08, 1.42), V3(s * 1.45, -0.28, 0.8), V3(s * 1.95, 0.12, 0.0), V3(s * 2.3, -0.25, -0.95), V3(s * 2.45, 0.1, -1.7)];
    const wh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wp), 28, 0.045, 5), new THREE.MeshBasicMaterial({ color: YJ_G2 })); h.add(wh);
  }
  // bờm lửa vàng quanh gáy
  for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * 3.6; yjAim(h, G.cone(0.13, 1, 5), i % 3 ? YJ_G2 : YJ_W, [Math.sin(a) * 0.45, 0.1 + Math.cos(a) * 0.42, -0.4], [Math.sin(a) * 0.7, Math.cos(a) * 0.7 + 0.1, -1], 0.9 + (i % 2) * 0.35); }
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), addMat('#ffe6a0', 0.16)); halo.position.z = 0.4; h.add(halo);
  return h;
}
function yjDragonSeg(R, i, n) {
  const s = new THREE.Group();
  put(s, M(G.sph(R, 12, 10), i % 2 ? YJ_W : YJ_W2, { outline: true, ot: 1.04 }), 0, 0, 0).scale.set(1, 0.92, 1.3);
  put(s, M(G.box(R * 1.05, R * 0.28, R * 1.35), YJ_G2, {}), 0, -R * 0.74, 0);                                // vảy bụng vàng
  yjAim(s, G.cone(R * 0.26, 1, 5), YJ_G2, [0, R * 0.78, 0], [0, 1, -0.8], R * 1.05);                          // vây lưng lửa vàng
  if (i % 2 === 0) for (const sd of [-1, 1]) yjAim(s, G.cone(R * 0.16, 1, 4), YJ_W2, [sd * R * 0.85, R * 0.1, 0], [sd, 0.3, -0.9], R * 0.6, false); // vây bên
  if (i >= n - 2) for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.6; yjAim(s, G.cone(R * 0.3, 1, 5), k % 2 ? YJ_G2 : YJ_W, [0, 0, -R * 0.6], [Math.sin(a) * 0.8, Math.cos(a) * 0.6, -1], R * 2.6); } // chùm đuôi
  return s;
}
function yjDragonLeg(seg, R, s) {
  const lg = new THREE.Group(); lg.position.set(s * R * 0.75, -R * 0.35, 0); lg.rotation.set(0.7, 0, s * 0.55); seg.add(lg);
  put(lg, M(G.cap(R * 0.22, R * 0.7), YJ_W, { outline: true }), 0, -R * 0.5, 0);
  yjAim(lg, G.cone(R * 0.13, 1, 5), YJ_G2, [0, -R * 0.85, -R * 0.12], [0, -0.2, -1], R * 0.7, false); // tua lông khuỷu
  const low = new THREE.Group(); low.position.set(0, -R * 1.0, 0); low.rotation.x = -1.2; lg.add(low);
  put(low, M(G.cap(R * 0.17, R * 0.55), YJ_W2, { outline: true }), 0, -R * 0.4, 0);
  for (let k = -1; k <= 1; k++) yjAim(low, G.cone(R * 0.07, 1, 5), YJ_G2, [k * R * 0.13, -R * 0.78, 0], [k * 0.35, -1, 0.7], R * 0.45); // vuốt vàng
  return lg;
}
function yjDragonFx(m, p, K) {
  const g = game, d = m.d, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 90, sx = m.x, sz = m.z, lx = m.lx, lz = m.lz, ALT = 15, NSEG = 32, SP = 0.02, LEAD = 0.05, R0 = 1.15;
  const yaw = Math.atan2(lx - sx, lz - sz), px = Math.cos(yaw), pz = -Math.sin(yaw);
  p.fighter.playAnim('raise', 0.7);
  if (near) { spName(m.x, m.y + 3.6, m.z, K); sfx.roar(); noise(1.2, 0.25, 300); }
  if (p === g.me) { const L = g.L; L.rush = { tg: 0, t: 0, dur: d, sx: L.x, sy: L.y, sz: L.z, tx: lx, ty: 0, tz: lz, yaw, leap: ALT }; L.yaw = yaw; } // cưỡi trên cổ rồng
  groundRing(m.x, m.y, m.z, '#ffffff', 3, 0.6); groundRing(m.x, m.y, m.z, YJ_GOLD, 6, 0.9); warnDisk(lx, lz, K.rad, d, YJ_GOLD);
  rockSmash(sx, sz, { rad: 3 }); for (let i = 0; i < 3; i++) burst(sx, 0.6 + i, sz, i === 1 ? '#ffffff' : '#f0ecdc', 26, 6, 1.0, 0.4, -1); // mây cuộn nơi rồng trồi lên
  const dr = new THREE.Group(), head = yjDragonHead(), segs = [], legs = [];
  head.scale.setScalar(1.75); dr.add(head);
  for (let i = 0; i < NSEG; i++) {
    const sc = i < 4 ? 0.82 + i * 0.05 : 1 - Math.pow((i - 4) / (NSEG - 4), 1.3) * 0.75, R = R0 * sc, s = yjDragonSeg(R, i, NSEG);
    if (i === 5 || i === 18) for (const sd of [-1, 1]) legs.push(yjDragonLeg(s, R, sd));
    dr.add(s); segs.push(s); s.userData.R = R;
  }
  g.scene.add(dr);
  const path = (q) => {
    if (q < 0) return [sx, -1.1 + q * 50, sz];          // còn dưới lòng đất
    if (q > 1) return [lx, -1.1 - (q - 1) * 50, lz];    // đã lao xuống đất
    const w = Math.sin(q * Math.PI * 5) * 0.6 * Math.sin(Math.PI * q);
    return [sx + (lx - sx) * q + px * w, ALT * Math.sin(Math.PI * q) - 1.1, sz + (lz - sz) * q + pz * w];
  };
  const born = performance.now(), life = d * (1 + NSEG * SP + LEAD) + 0.25, tmp = new THREE.Vector3();
  addFx(dr, life, () => {
    const t = (performance.now() - born) / 1000, U = t / d, qh = U + LEAD, h = path(qh), h2 = path(qh + 0.01);
    head.position.set(h[0], h[1] + 0.4, h[2]); head.lookAt(tmp.set(h2[0], h2[1] + 0.4, h2[2])); head.visible = h[1] > -2.5;
    head.userData.jaw.rotation.x = 0.3 + Math.sin(t * 7) * 0.15;
    segs.forEach((s, i) => { const q = qh - (i + 1) * SP, a = path(q), b = path(q + 0.01); s.position.set(a[0], a[1], a[2]); s.lookAt(tmp.set(b[0], b[1], b[2])); s.visible = a[1] > -s.userData.R * 1.5; });
    legs.forEach((l, i) => { l.rotation.x = 0.7 + Math.sin(t * 6 + i * 1.7) * 0.35; });
    if (head.visible && Math.random() < 0.8) burst(h[0], h[1] + 0.6, h[2], Math.random() < 0.5 ? '#ffffff' : YJ_GOLD, 2, 2, 0.5, 0.2, 0);
    const sg = segs[(Math.random() * NSEG) | 0]; if (sg.visible && Math.random() < 0.6) burst(sg.position.x, sg.position.y + 0.8, sg.position.z, Math.random() < 0.6 ? YJ_GOLD : '#fff4c8', 1, 1.5, 0.6, 0.18, 0);
  });
  later(d * 0.45, () => { if (game && near) sfx.roar(); });
  later(d, () => {
    if (!game) return;
    boom(lx, 0.5, lz, K.rad * 0.55, YJ_GOLD, 1); for (const r of [K.rad * 0.35, K.rad * 0.7, K.rad]) groundRing(lx, 0, lz, r > K.rad * 0.5 ? YJ_GOLD : '#ffffff', r, 0.9);
    rockSmash(lx, lz, { rad: K.rad * 0.7 }); for (let i = 0; i < 8; i++) groundCracks(lx, lz, i * 0.8 + Math.random() * 0.3, K.rad * (0.8 + Math.random() * 0.4));
    for (let i = 0; i < 4; i++) later(i * 0.07, () => bolt(lx + (Math.random() - 0.5) * K.rad, lz + (Math.random() - 0.5) * K.rad, i % 2 ? '#ffffff' : YJ_GOLD));
    const pm = addMat('#ffe6a0', 0.7), pil = new THREE.Mesh(new THREE.CylinderGeometry(K.rad * 0.35, K.rad * 0.5, 34, 20, 1, true), pm); pil.position.set(lx, 17, lz); // cột thần quang
    addFx(pil, 0.9, (u) => { pm.opacity = 0.7 * (1 - u); pil.scale.set(1 + u * 0.6, 1, 1 + u * 0.6); });
    for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28, r = Math.random() * K.rad; later(Math.random() * 0.45, () => burst(lx + Math.sin(a) * r, 0.4, lz + Math.cos(a) * r, i % 2 ? '#ffffff' : YJ_GOLD, 5, 7, 0.6, 0.16, 3)); }
    if (Math.hypot(lx - g.L.x, lz - g.L.z) < 70) { sfx.smash(); sfx.boom(1); sfx.roar(); noise(1.2, 0.35, 450); g.shake = Math.max(g.shake, 1.2); }
  });
}
// ---- Thần khuyển đen của Dương Tiễn (mob): chó săn đen tuyền, giáp vàng, mắt tím rực, toả hắc khí
class Hound {
  constructor() {
    const FUR = '#1a1622', FUR2 = '#2c2438', GLD = '#c9a040', P = (par, geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ol = true) => put(par, M(geo, c, { outline: ol, ot: 1.06 }), x, y, z, rx, ry, rz);
    const glow = (par, geo, c, x, y, z) => put(par, new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c })), x, y, z);
    this.t = 0; this.anim = null; this.hurtT = 0; this.dead = false; this.deadT = 0; this.phase = 0; this.smokeT = 0;
    const root = this.group = new THREE.Group(), body = this.body = new THREE.Group(); body.position.y = 0.78; root.add(body);
    P(body, G.cap(0.3, 0.75), FUR, 0, 0, -0.05, Math.PI / 2);                    // thân thon
    P(body, G.sph(0.36, 14, 10), FUR, 0, 0.06, 0.38);                              // ngực nở
    P(body, G.tor(0.3, 0.05, 16), GLD, 0, 0.2, 0.55, Math.PI / 2 - 0.5);           // vòng cổ vàng
    P(body, G.box(0.42, 0.06, 0.6), GLD, 0, 0.3, 0.05);                            // giáp lưng vàng
    P(body, G.cyl(0.13, 0.13, 0.04, 16), GLD, 0, -0.02, 0.72, Math.PI / 2);        // đĩa âm dương trước ngực
    glow(body, G.sph(0.05, 8, 6), '#b08aff', 0, -0.02, 0.75);
    const head = this.head = new THREE.Group(); head.position.set(0, 0.38, 0.72); body.add(head);
    P(head, G.sph(0.22, 14, 10), FUR, 0, 0, 0).scale.set(1, 0.95, 1.1);
    P(head, G.cap(0.1, 0.26), FUR2, 0, -0.05, 0.27, Math.PI / 2);                 // mõm dài
    P(head, G.sph(0.05, 8, 6), '#050308', 0, -0.03, 0.46, 0, 0, 0, false);        // mũi
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.12); head.add(jaw);
    P(jaw, G.box(0.14, 0.05, 0.3), FUR2, 0, 0, 0.14);
    for (const s of [-1, 1]) {
      P(head, G.cone(0.08, 0.28, 4), FUR, s * 0.12, 0.24, -0.04, -0.15, 0, s * -0.25); // tai nhọn dựng
      glow(head, G.sph(0.035, 8, 6), '#c070ff', s * 0.1, 0.06, 0.17);                // mắt tím rực
      P(jaw, G.cone(0.015, 0.06, 4), '#ffffff', s * 0.05, 0.04, 0.26, 0, 0, 0, false); // nanh
    }
    this.legs = [];
    for (const [x, z, ph] of [[-0.17, 0.38, 0], [0.17, 0.38, Math.PI], [-0.17, -0.38, Math.PI], [0.17, -0.38, 0]]) {
      const hip = new THREE.Group(); hip.position.set(x, -0.1, z); body.add(hip);
      P(hip, G.cap(0.08, 0.5), FUR, 0, -0.32, 0); P(hip, G.box(0.12, 0.06, 0.16), FUR2, 0, -0.66, 0.03);
      hip.userData.ph = ph; this.legs.push(hip);
    }
    const tail = this.tail = new THREE.Group(); tail.position.set(0, 0.12, -0.55); tail.rotation.x = -0.9; body.add(tail);
    P(tail, G.cap(0.08, 0.45), FUR, 0, 0.28, 0); P(tail, G.cone(0.1, 0.25, 6), FUR2, 0, 0.62, 0);
    this.auraM = new THREE.MeshBasicMaterial({ color: '#2a1040', transparent: true, opacity: 0.3, depthWrite: false });
    const au = new THREE.Mesh(G.sph(1, 14, 10), this.auraM); au.scale.set(0.55, 0.6, 0.95); au.position.y = 0.8; root.add(au);
    root.scale.setScalar(1.35);
    root.traverse((o) => { if (o.isMesh && !o.userData.outline && o !== au) o.castShadow = true; });
  }
  playAttack() { this.anim = { k: 'bite', t: 0, dur: 0.5 }; return 0.3; }
  playAnim(k, dur) { this.anim = { k, t: 0, dur }; }
  get attacking() { return !!this.anim; }
  hurt() { this.hurtT = 0.25; }
  stun() {}
  die() { this.dead = true; this.deadT = 0; this.anim = null; }
  equip() {} setSlot() {}
  update(dt, c) {
    this.t += dt; const t = this.t, sp = Math.min(1.4, (c && c.speed) || 0);
    this.phase += dt * (5 + sp * 9);
    for (const l of this.legs) l.rotation.x = Math.sin(this.phase + l.userData.ph) * 0.8 * Math.min(1, sp * 1.5);
    let headX = Math.sin(t * 1.6) * 0.05, jawX = 0, lunge = 0;
    if (this.anim && !this.dead) {
      const A = this.anim; A.t += dt; const u = Math.min(1, A.t / A.dur), k = Math.sin(u * Math.PI);
      if (A.k === 'bite') { lunge = 0.35 * k; jawX = 0.6 * k; headX = 0.2 * k; } else if (A.k === 'roar') { headX = -0.5 * k; jawX = 0.7 * k; }
      if (A.t >= A.dur) this.anim = null;
    }
    const k = Math.min(1, dt * 14);
    this.head.rotation.x += (headX - this.head.rotation.x) * k; this.jaw.rotation.x += (jawX - this.jaw.rotation.x) * k;
    this.body.position.z += (lunge - this.body.position.z) * k; this.tail.rotation.z = Math.sin(t * 6) * 0.3;
    this.auraM.opacity = this.dead ? 0 : 0.22 + Math.sin(t * 5) * 0.08;
    if (this.dead) { this.deadT += dt; const u = Math.min(1, this.deadT / 0.6); this.body.rotation.z = u * 1.4; this.body.position.y = 0.78 - u * 0.45; return; }
    this.body.position.y = 0.78 + Math.abs(Math.sin(this.phase)) * 0.05 * Math.min(1, sp) - (this.hurtT > 0 ? 0.04 : 0); this.hurtT = Math.max(0, this.hurtT - dt);
    this.smokeT -= dt;
    if (this.smokeT <= 0 && game && this.group.parent) { // hắc khí bốc lên
      this.smokeT = 0.05; const gp = this.group.position;
      burst(gp.x + (Math.random() - 0.5) * 1.0, gp.y + 0.5 + Math.random() * 1.0, gp.z + (Math.random() - 0.5) * 1.0, Math.random() < 0.7 ? '#120818' : '#6a3ab8', 1, 0.8, 0.8, 0.22, -1.4);
    }
  }
}
// ---- Zeus
// màu sét: xanh dương sáng = thường · vàng kim = sát thương chuẩn · tím trắng = quá tải
const ZW = '#ffffff';
function zeusHand(p) { const f = p.fighter, y = p.yaw || 0; return [p.x + Math.sin(y) * 0.5, p.y + 1.7, p.z + Math.cos(y) * 0.5]; }
// tia sét nhiều nhánh giữa hai điểm: thân chính + vài nhánh phụ, giật lại vài lần
function boltBranch(a, b, color, times = 4, gap = 0.05) {
  for (let i = 0; i < times; i++) later(i * gap, () => {
    if (!game) return;
    zigzag3(a[0], a[1], a[2], b[0], b[1], b[2], color, 1.4); zigzag3(a[0], a[1], a[2], b[0], b[1], b[2], ZW, 0.7);
    for (let j = 0; j < 2; j++) { const u = 0.25 + Math.random() * 0.5, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u; zigzag3(x, y, z, x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 2, z + (Math.random() - 0.5) * 3, color, 0.6); }
  });
}
// Q: triệu hồi tia sét trong tay, ném tới mục tiêu – giật choáng
function zeusBoltFx(m, p, K) {
  const g = game, f = p.fighter, d = K.delay / 1000, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, o = m.tg ? ent(m.tg) : null;
  f.playAnim('throw', 0.5);
  if (near) { spName(m.x, m.y + 3.3, m.z, K); tone(300, 0.3, 'sawtooth', 0.08, 500); }
  const orb = new THREE.Mesh(G.sph(0.3, 12, 9), addMat(K.c, 0.9)), halo = new THREE.Mesh(G.sph(0.5, 12, 9), addMat(ZW, 0.35)); orb.add(halo);
  addFx(orb, d + 0.05, (u) => { const h = zeusHand(p); orb.position.set(h[0], h[1], h[2]); orb.scale.setScalar(0.4 + u * 1.3); if (Math.random() < 0.6) zigzag3(h[0], h[1], h[2], h[0] + (Math.random() - 0.5) * 2, h[1] + (Math.random() - 0.5) * 2, h[2] + (Math.random() - 0.5) * 2, K.c, 0.5); });
  later(d, () => {
    if (!game) return;
    const h = zeusHand(p), tx = o && o.alive ? o.x : m.tx, tz = o && o.alive ? o.z : m.tz, ty = o && o.alive ? o.y + 1.2 : 1.1;
    boltBranch(h, [tx, ty, tz], K.c, 5, 0.06); bolt(tx, tz, K.c);
    burst(tx, ty, tz, '#ffffff', 22, 7, 0.4, 0.13, 0); burst(tx, ty, tz, K.c, 30, 8, 0.6, 0.15, 2); groundRing(tx, 0, tz, K.c, 2.2, 0.5);
    if (Math.hypot(tx - g.L.x, tz - g.L.z) < 50) { sfx.smash(); noise(0.4, 0.3, 3000); g.shake = Math.max(g.shake, 0.4); }
    if (o) { // mục tiêu bị giật điện suốt thời gian choáng
      const T = K.eff.stun / 1000;
      addFx(new THREE.Group(), T, (u) => { if (!o.alive) return; if (Math.random() < 0.35) { const a = Math.random() * 6.28, hy = o.y + 0.4 + Math.random() * 1.6; zigzag3(o.x + Math.sin(a) * 0.3, hy, o.z + Math.cos(a) * 0.3, o.x + Math.sin(a) * 1.0, hy + (Math.random() - 0.5), o.z + Math.cos(a) * 1.0, Math.random() < 0.5 ? K.c : ZW, 0.5); } });
    }
  });
}
function zeusMsg(m) {
  const g = game, p = g.players.get(m.id), K = p && (SPS[p.profile.outfit] || {}); if (!p || !K) return;
  if (m.k === 'spear') zeusSpearFx(m, p, K.r);
  if (m.k === 'bolts') for (const [x, z] of m.pts) { warnDisk(x, z, m.r, m.d, K.z.c); later(m.d, () => { if (!game) return; bolt(x, z, K.z.c); zigzag3(x, 24, z, x, 0, z, ZW, 1.6); groundRing(x, 0, z, K.z.c, m.r * 1.5, 0.4); burst(x, 0.5, z, ZW, 14, 6, 0.4, 0.12, 2); if (Math.hypot(x - g.L.x, z - g.L.z) < 40) g.shake = Math.max(g.shake, 0.18); }); }
}
// giáo sét phóng ra: cột vàng kim xuyên suốt đường thẳng, sét giật dọc đường, vệt cháy trên đất
function zeusSpearFx(m, p, K) {
  const g = game, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), len = m.len, pw = m.pw || 0, W = m.w || 1, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60;
  p.fighter.playAnim('thrust', 0.4);
  const grp = new THREE.Group(), coreM = new THREE.MeshBasicMaterial({ color: ZW, transparent: true, opacity: 1, depthWrite: false }), outM = addMat(K.c, 0.7);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.1 + pw * 0.55, 0.1 + pw * 0.55, len, 10), coreM), out = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.5, W * 0.5, len, 12), outM);
  core.rotation.x = out.rotation.x = Math.PI / 2; core.position.z = out.position.z = len / 2;
  const head = new THREE.Mesh(new THREE.ConeGeometry(W * 0.62, 1.6 + pw * 3.2, 10), addMat(K.c, 0.9)); head.rotation.x = Math.PI / 2; head.position.z = len + 0.8; grp.add(out, core, head);
  grp.position.set(m.x, m.y + 1.5, m.z); grp.rotation.y = m.yaw;
  addFx(grp, 0.7, (u) => { const k = Math.min(1, u * 6); grp.scale.set(1 - u * 0.7, 1 - u * 0.7, 1); head.position.z = len * k + 0.8; core.scale.y = out.scale.y = k; core.position.z = out.position.z = len * k / 2; outM.opacity = 0.7 * (1 - u); coreM.opacity = 1 - u; });
  for (let i = 0; i < 14; i++) { const u = (i + 0.5) / 14, x = m.x + sx * len * u, z = m.z + sz * len * u; later(u * 0.12, () => { if (!game) return; bolt(x, z, K.c); burst(x, 1.5, z, '#ffffff', 8, 6, 0.4, 0.14, 1); groundRing(x, 0, z, K.c, 1 + W * 0.9, 0.35); }); }
  for (let i = 0; i < 5; i++) boltBranch([m.x, m.y + 1.5, m.z], [m.x + sx * len, m.y + 1.5, m.z + sz * len], i % 2 ? ZW : K.c, 1, 0);
  { // tia sét vàng giật khúc phóng thẳng vào mục tiêu, to theo mức tụ lực
    const fb = zeusBoltMesh('#ffe27a', '#fff6c0'), S = 1.2 + pw * 3.4, fly = 0.16; fb.scale.setScalar(S); fb.rotation.set(Math.PI / 2, m.yaw, 0, 'YXZ'); fb.rotation.order = 'YXZ'; fb.rotation.set(Math.PI / 2, m.yaw, 0);
    addFx(fb, fly + 0.25, (u) => { const t = u * (fly + 0.25), k = Math.min(1, t / fly); fb.position.set(m.x + sx * len * k, m.y + 1.5, m.z + sz * len * k); fb.scale.setScalar(S * (t > fly ? Math.max(0, 1 - (t - fly) / 0.25) : 1)); if (Math.random() < 0.8) zigzag3(fb.position.x, fb.position.y, fb.position.z, fb.position.x - sx * S * 2 + (Math.random() - 0.5) * S, fb.position.y + (Math.random() - 0.5) * S, fb.position.z - sz * S * 2 + (Math.random() - 0.5) * S, Math.random() < 0.5 ? ZW : '#ffffff', 0.5); });
  }
  // vệt cháy sém trên mặt đất
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + W * 1.3, len), new THREE.MeshBasicMaterial({ color: '#1a1208', transparent: true, opacity: 0.7, depthWrite: false })); sc.rotation.x = -Math.PI / 2; sc.rotation.z = -m.yaw; sc.position.set(m.x + sx * len / 2, 0.05, m.z + sz * len / 2);
  addFx(sc, 4, (u) => { sc.material.opacity = 0.7 * (1 - u); });
  if (near) { sfx.smash(); sfx.boom(1); noise(1.0, 0.4, 400); g.shake = Math.max(g.shake, 0.4 + pw * 0.9); }
}
// C: khiên sấm chớp – quả cầu điện bao quanh người, hồ quang giật quanh vỏ
function zeusShieldFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  p.fighter.playAnim('raise', 0.5); groundRing(m.x, m.y, m.z, K.c, 3, 0.6); burst(m.x, m.y + 1.2, m.z, K.c, 26, 7, 0.6, 0.15, 0);
  if (near) { spName(m.x, m.y + 3.3, m.z, K); tone(200, 0.4, 'triangle', 0.08, 500); }
  const mat = addMat(K.c, 0.25), shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat), rim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.03, 6, 40), addMat(ZW, 0.7)), grp = new THREE.Group(); grp.add(shell, rim); shell.scale.set(1.15, 1.6, 1.15);
  addFx(grp, m.d, (u) => {
    const t = u * m.d, on = p.alive; grp.visible = on; if (!on) return;
    const out = Math.max(0, 1 - Math.max(0, t - (m.d - 0.6)) / 0.6); grp.position.set(p.x, p.y + 1.05, p.z); grp.scale.setScalar(Math.min(1, t * 6) * (0.9 + out * 0.1)); mat.opacity = (0.18 + 0.12 * Math.sin(t * 30)) * out; rim.rotation.set(t * 5, t * 3, 0);
    if (Math.random() < 0.55) { const a = Math.random() * 6.28, b = Math.random() * 3.14, r = 1.2; zigzag3(p.x + Math.sin(a) * Math.sin(b) * r, p.y + 1.05 + Math.cos(b) * r * 1.4, p.z + Math.cos(a) * Math.sin(b) * r, p.x + Math.sin(a + 0.6) * Math.sin(b + 0.4) * r, p.y + 1.05 + Math.cos(b + 0.4) * r * 1.4, p.z + Math.cos(a + 0.6) * Math.sin(b + 0.4) * r, Math.random() < 0.5 ? K.c : ZW, 0.5); }
  });
}
// Z: bão thần – giơ tay lên trời, mắt sáng rực, mây bão cuộn trên đầu, hào quang tím trắng (quá tải)
function zeusStormFx(m, p, K) {
  const g = game, f = p.fighter, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 80;
  f.playAnim('raise', 1.2); groundRing(m.x, m.y, m.z, K.c, K.rad, 0.8); groundRing(m.x, m.y, m.z, ZW, K.rad * 0.6, 0.6); boom(m.x, m.y, m.z, 3, K.c, 1); burst(m.x, m.y + 1.4, m.z, K.c, 40, 8, 0.8, 0.18, -2);
  if (near) { spName(m.x, m.y + 3.6, m.z, K); sfx.roar(); noise(0.8, 0.3, 300); }
  // mắt sáng rực xanh
  const eyes = []; for (const sd of [-1, 1]) { const e = new THREE.Mesh(G.sph(0.045, 8, 6), addMat('#7ad8ff', 1)); e.position.set(sd * 0.1, 0.03, 0.285); f.headC.add(e); eyes.push(e); const l = new THREE.Mesh(G.sph(0.09, 8, 6), addMat(ZW, 0.45)); l.position.copy(e.position); f.headC.add(l); eyes.push(l); }
  // mây bão
  const cloud = new THREE.Group(), cm = new THREE.MeshBasicMaterial({ color: '#241a3a', transparent: true, opacity: 0.0, depthWrite: false });
  for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(G.sph(2.6, 10, 8), cm); const a = (i / 9) * 6.28, r = i ? K.rad * 0.65 : 0; c.position.set(Math.sin(a) * r, Math.random(), Math.cos(a) * r); c.scale.set(1, 0.45, 1); cloud.add(c); }
  addFx(cloud, K.dur + 0.8, (u) => { const t = u * (K.dur + 0.8), fade = Math.min(1, t * 2) * (t > K.dur ? Math.max(0, 1 - (t - K.dur) / 0.8) : 1); cm.opacity = 0.75 * fade; cloud.position.set(p.x, p.y + 14, p.z); cloud.rotation.y = t * 0.5; if (Math.random() < 0.4) { const a = Math.random() * 6.28, r = Math.random() * K.rad * 0.8; zigzag3(p.x + Math.sin(a) * r, p.y + 13.5, p.z + Math.cos(a) * r, p.x + Math.sin(a) * r * 1.2 + (Math.random() - 0.5) * 3, p.y + 10.5, p.z + Math.cos(a) * r * 1.2, Math.random() < 0.5 ? K.c : ZW, 0.8); } });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(K.rad, 0.1, 6, 56), addMat(K.c, 0.55)); ring.rotation.x = Math.PI / 2;
  addFx(ring, K.dur, (u) => { ring.position.set(p.x, p.y + 0.08, p.z); ring.material.opacity = 0.4 + 0.25 * Math.sin(u * K.dur * 14); });
  later(K.dur, () => { for (const e of eyes) if (e.parent) e.parent.remove(e); });
}
// ---- Lucius
// E: bật nhảy, phi thương – cây thương hoá khổng lồ lao tới găm xuống chỗ mục tiêu, mặt đất nứt nẻ
function spearThrowFx(m, p, K) {
  const g = game, f = p.fighter, d = K.delay / 1000, fl = K.fly / 1000, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60;
  f.playAnim('throw', d + 0.3);
  if (near) { spName(m.x, m.y + 3.6, m.z, K); sfx.dash(); }
  burst(m.x, m.y + 0.2, m.z, K.c, 14, 4, 0.4, 0.12, 0); groundRing(m.x, m.y, m.z, K.c, 2, 0.4);
  const one = (LX, LZ, dl) => {
    warnDisk(LX, LZ, K.rad, d + fl + dl, K.c);
    later(d + dl, () => {
      if (!game) return;
      if (f.wobj) f.wobj.visible = false;
      const sp = buildWeapon('lucspear'), wr = new THREE.Group(), inn = sp.userData.inner; inn.rotation.set(0, 0, 0); inn.position.set(0, 0, 0); sp.position.y = -1.0; wr.add(sp);
      const S3 = 3.0, sink = 1.0, start = new THREE.Vector3(p.x, p.y + 1.6, p.z), tgt = new THREE.Vector3(LX, 0, LZ);
      const dir = tgt.clone().sub(start).normalize(), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
      const q0 = new THREE.Quaternion().setFromUnitVectors(UP, dir), q1 = new THREE.Quaternion().setFromUnitVectors(UP, DOWN), TIP = 2.07 * S3;
      wr.quaternion.copy(q0);
      const end = new THREE.Vector3(LX, TIP - sink, LZ); // mũi thương cắm thẳng đứng đúng chỗ mục tiêu
      const mat = addMat(K.c, 0.5), aura = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 10), mat); aura.position.y = 0.9; sp.add(aura);
      burst(start.x, start.y, start.z, '#ffffff', 16, 5, 0.4, 0.12, 0);
      const life = fl + 2.2;
      addFx(wr, life, (u) => {
        const t = u * life;
        if (t < fl) {
          const k = t / fl, e = k * k * (3 - 2 * k);
          wr.position.lerpVectors(start, end, e); wr.quaternion.slerpQuaternions(q0, q1, Math.min(1, k * 1.6)); wr.scale.setScalar(0.5 + (S3 - 0.5) * e);
          if (Math.random() < 0.9) burst(wr.position.x, wr.position.y, wr.position.z, Math.random() < 0.5 ? '#ffffff' : K.c, 1, 2, 0.4, 0.2 * wr.scale.x, 0);
        } else {
          wr.position.copy(end); wr.scale.setScalar(S3); mat.opacity = 0.5 * Math.max(0, 1 - (t - fl) * 0.6);
          if (t > life - 0.5) wr.position.y -= (t - (life - 0.5)) * 6; // thương chìm dần xuống đất
        }
      });
      later(fl, () => {
        if (!game) return;
        rockSmash(LX, LZ, { rad: K.rad });
        for (let i = 0; i < 9; i++) groundCracks(LX, LZ, i * 0.7 + Math.random() * 0.3, K.rad * (0.9 + Math.random() * 0.5));
        groundRing(LX, 0, LZ, '#ffffff', K.rad, 0.45); groundRing(LX, 0, LZ, K.c, K.rad * 1.3, 0.8);
        boom(LX, 0, LZ, K.rad * 0.7, K.c, 1); burst(LX, 0.5, LZ, K.c, 40, 11, 0.8, 0.22, 4); burst(LX, 0.5, LZ, '#d8c8a8', 40, 9, 0.9, 0.24, 7);
        if (Math.hypot(LX - g.L.x, LZ - g.L.z) < 60) { sfx.smash(); noise(0.7, 0.35, 250); g.shake = Math.max(g.shake, 0.9); }
      });
      later(fl + 0.3, () => { if (game && f.wobj && !p.dj) f.wobj.visible = true; });
    });
  };
  (m.ls || [[m.lx, m.lz]]).forEach((q, i) => one(q[0], q[1], i * 0.12));
  if (m.ls && Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60) dmgText(m.x, m.y + 4.2, m.z, '✨ TAM THƯƠNG!', 'spn');
}
// C: lướt chém thương – dư ảnh dọc đường lướt, nhát chém bán nguyệt xanh ở cuối
function lanceDashFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), c0 = K.charge / 1000, T = K.time / 1000;
  p.fighter.playAnim('dashslash', c0 + T + 0.1);
  for (let i = 0; i < 5; i++) later(c0 + (i * T) / 5, () => { if (game) afterimage(p, p.x, p.y, p.z, m.yaw, K.c); });
  for (let i = 0; i < 8; i++) { const k = (i + 1) / 8; later(c0 + T * k, () => { if (game) burst(m.x + sx * m.len * k, m.y + 1, m.z + sz * m.len * k, i % 2 ? '#ffffff' : K.c, 6, 3, 0.4, 0.1, 0); }); }
  later(c0 + T * 0.9, () => {
    if (!game) return; const ex = m.x + sx * m.len, ez = m.z + sz * m.len;
    crescent(ex, m.y, ez, m.yaw, K.c, 2.4, 170, 0.2, 0.32, 1.2); crescent(ex, m.y, ez, m.yaw, '#ffffff', 1.8, 150, -0.2, 0.26, 1.2);
    groundRing(ex, m.y, ez, K.c, 2.4, 0.4);
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.3); }
  });
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.dash(); }
}
// Z: cường hoá thương – thương phát sáng rực trong K.dur giây
const lzSets = new Map();
function lzSpear(K) { // thương bay của Mưa thương: trục +Y, toả sáng
  const sp = buildWeapon('lucspear'), inn = sp.userData.inner; inn.rotation.set(0, 0, 0); inn.position.set(0, -1.2, 0);
  const mat = addMat(K.c, 0.5), au = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.4, 8), mat); au.position.y = -0.3; sp.add(au);
  sp.scale.setScalar(0.85); sp.userData.mat = mat; return sp;
}
function spearBoostFx(m, p, K) {
  const g = game, f = p.fighter, near = Math.hypot(p.x - g.L.x, p.z - g.L.z) < 50, n = m.n || K.n, dur = m.d || K.dur;
  f.playAnim('raise', 0.8);
  groundRing(p.x, p.y, p.z, K.c, 3.6, 0.7); boom(p.x, p.y, p.z, 2.2, K.c, 1); burst(p.x, p.y + 1.2, p.z, K.c, 36, 7, 0.8, 0.18, -2);
  if (near) { spName(p.x, p.y + 3.1, p.z, K); sfx.roar(); }
  const old = lzSets.get(m.id); if (old) old.end = true;
  const st = { spears: [], end: false }; lzSets.set(m.id, st);
  for (let i = 0; i < n; i++) { const s = lzSpear(K); s.rotation.order = 'YXZ'; s.visible = false; g.scene.add(s); st.spears.push(s); }
  const born = performance.now();
  addFx(new THREE.Group(), dur + 0.6, () => {
    const t = (performance.now() - born) / 1000, own = g.players.get(m.id), dead = !own || !own.alive;
    if (st.end || dead || t > dur + 0.4) {
      for (const s of st.spears) if (s && s.parent) { burst(s.position.x, s.position.y + 1, s.position.z, K.c, 8, 3, 0.4, 0.12, 0); s.parent.remove(s); }
      st.spears.fill(null); return;
    }
    const grow = Math.min(1, t / 0.35);
    st.spears.forEach((s, i) => {
      if (!s) return; s.visible = true;
      const a = t * 2.4 + (i / n) * Math.PI * 2, R = 2.3 * grow;
      s.position.set(own.x + Math.sin(a) * R, own.y + 0.9 + Math.sin(t * 3 + i) * 0.18, own.z + Math.cos(a) * R); s.rotation.set(0.3, a, 0); s.scale.setScalar(0.85 * grow);
      s.userData.mat.opacity = 0.35 + Math.sin(t * 10 + i) * 0.15;
      if (Math.random() < 0.08) burst(s.position.x, s.position.y + 1.6, s.position.z, Math.random() < 0.5 ? '#ffffff' : K.c, 1, 1, 0.4, 0.1, 0);
    });
  });
}
function lzMsg(m) {
  const g = game;
  if (m.k === 'start') { const p = g.players.get(m.id), K = p && (SPS[p.profile.outfit] || {}).z; if (p && K) spearBoostFx(m, p, K); return; }
  if (m.k === 'end') { const st = lzSets.get(m.id); if (st) st.end = true; lzSets.delete(m.id); return; }
  if (m.k === 'hit') {
    burst(m.x, m.y + 1.1, m.z, '#ffffff', 12, 6, 0.35, 0.12, 0); burst(m.x, m.y + 1.1, m.z, '#7ad8ff', 14, 6, 0.45, 0.14, 2); groundRing(m.x, m.y, m.z, '#7ad8ff', 1.8, 0.35);
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) sfx.smash();
    return;
  }
  if (m.k === 'launch') {
    const st = lzSets.get(m.id), s = st && st.spears[m.i]; if (!s) return; st.spears[m.i] = null;
    const p = g.players.get(m.id), K = p && (SPS[p.profile.outfit] || {}).z, fl = ((K && K.fly) || 230) / 1000, c = (K && K.c) || '#bfeaff';
    const from = s.position.clone(), UP = new THREE.Vector3(0, 1, 0); s.rotation.order = 'XYZ';
    if (Math.hypot(from.x - g.L.x, from.z - g.L.z) < 45) tone(700, 0.12, 'triangle', 0.06, -400);
    addFx(new THREE.Group(), fl + 0.45, (u) => {
      const t = u * (fl + 0.45), o = ent(m.tg), tx = o ? o.x : m.x, ty = (o ? o.y : 0) + 0.9, tz = o ? o.z : m.z;
      if (t < fl) {
        const k = t / fl, to = new THREE.Vector3(tx, ty, tz), dir = to.clone().sub(from).normalize();
        s.quaternion.setFromUnitVectors(UP, dir); s.position.lerpVectors(from, to, k).addScaledVector(dir, -1.6);
        burst(s.position.x, s.position.y, s.position.z, Math.random() < 0.5 ? '#ffffff' : c, 1, 1, 0.3, 0.14, 0);
      } else { s.userData.mat.opacity *= 0.9; s.scale.multiplyScalar(0.94); if (t > fl + 0.4 && s.parent) s.parent.remove(s); }
    });
    later(fl + 0.6, () => { if (s.parent) s.parent.remove(s); });
  }
}
// ---- Châu Tinh Trì
// C: thế thủ phản đòn – vòng vàng xoay quanh người trong K.dur
function counterStanceFx(m, p, K) {
  const g = game, d = m.d, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  p.fighter.playAnim('kame', 0.5); p.ctrT = d;
  if (near) { spName(m.x, m.y + 3, m.z, K); tone(520, 0.3, 'triangle', 0.08, 300); }
  const mat = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 6, 40), mat), ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.03, 6, 40), mat);
  const grp = new THREE.Group(); grp.add(ring, ring2); ring.rotation.x = Math.PI / 2; ring2.rotation.x = Math.PI / 2 + 0.5;
  addFx(grp, d, (u) => {
    const on = p.alive && (p.ctrT || 0) > 0; grp.visible = on && p.fighter.group.visible;
    grp.position.set(p.x, p.y + 1.1, p.z); grp.rotation.y = u * 30; mat.opacity = 0.7 * (0.6 + Math.sin(u * 60) * 0.4);
    if (on && Math.random() < 0.3) burst(p.x + (Math.random() - 0.5), p.y + 0.3 + Math.random() * 1.6, p.z + (Math.random() - 0.5), K.c, 1, 1, 0.4, 0.08, -2);
  });
  later(d, () => { p.ctrT = 0; });
}
// C: phản đòn kích hoạt – dư ảnh ở chỗ cũ, lướt tới đấm trả, chữ "PHẢN ĐÒN"
function counterHitFx(m, p, K) {
  const g = game, near = Math.hypot(m.tx - g.L.x, m.tz - g.L.z) < 50; p.ctrT = 0;
  afterimage(p, m.x, m.y, m.z, m.yaw, K.c);
  p.fighter.playAnim('superpunch', 0.45);
  later(0.16, () => {
    if (!game) return;
    burst(m.tx, 1.3, m.tz, '#ffffff', 22, 8, 0.35, 0.14, 0); burst(m.tx, 1.3, m.tz, K.c, 26, 6, 0.5, 0.16, 2);
    groundRing(m.tx, 0, m.tz, K.c, K.rad, 0.4);
    if (m.far) zigzag3(m.x, m.y + 1.3, m.z, m.tx, 1.3, m.tz, K.c);
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.45); }
  });
  if (near) dmgText(m.x, m.y + 3.2, m.z, '🔄 PHẢN ĐÒN!', 'spn');
}
// bàn tay Phật: lòng bàn tay nằm ngang, các ngón hướng về +Z (h: độ dày – mỏng để làm dấu in trên đất)
function buddhaHand(mat, h) {
  const grp = new THREE.Group(), add = (w, l, x, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat); b.position.set(x, 0, z); b.rotation.y = ry; grp.add(b); };
  add(3.6, 3.4, 0, 0);
  [[2.1, -1.35], [2.7, -0.45], [2.55, 0.45], [2.0, 1.35]].forEach(([l, x]) => add(0.74, l, x, 1.7 + l / 2 - 0.1));
  add(0.85, 2.1, 2.3, 0.3, -0.75); // ngón cái
  return grp;
}
// con hạc trắng: thân thon, cổ dài cong, đầu đen mào đỏ, mỏ vàng, cánh trắng chóp đen, chân dài (bay theo +Z)
function craneMesh() {
  const grp = new THREE.Group(), wh = bmat('#f6f4ee'), bk = bmat('#1a1a1e');
  const body = new THREE.Mesh(G.sph(0.35, 12, 9), wh); body.scale.set(0.75, 0.6, 1.4); grp.add(body);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.05, 0.4], [0, 0.3, 0.75], [0, 0.35, 1.1]].map((p) => new THREE.Vector3(...p))), 10, 0.06, 6), bk); grp.add(neck);
  const head = new THREE.Mesh(G.sph(0.1, 10, 8), bk); head.position.set(0, 0.37, 1.15); grp.add(head);
  const crest = new THREE.Mesh(G.sph(0.05, 8, 6), bmat('#e02a2a')); crest.position.set(0, 0.45, 1.15); grp.add(crest);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.32, 6), bmat('#e8c040')); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.35, 1.38); grp.add(beak);
  for (const sd of [-1, 1]) { const leg = new THREE.Mesh(G.cyl(0.015, 0.015, 0.9, 5), bk); leg.rotation.x = Math.PI / 2; leg.position.set(sd * 0.08, -0.1, -0.85); grp.add(leg); }
  const wings = [];
  for (const sd of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sd * 0.2, 0.08, 0.05);
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.6), wh); w.position.x = sd * 0.75; piv.add(w);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.55), bk); tip.position.x = sd * 1.5; piv.add(tip);
    grp.add(piv); wings.push([piv, sd]);
  }
  grp.userData.wings = wings;
  return grp;
}
// Z: Như Lai thần chưởng – bật cao 10 m, con hạc bay ngang qua, đạp vào hạc bật thêm 10 m rồi lao thẳng xuống giơ tay chưởng; bàn tay Phật vàng khổng lồ giáng xuống quanh người, đất in dấu bàn tay
function buddhaPalmFx(m, p, K) {
  const g = game, d = m.d, kick = K.kickAt / 1000, f = p.fighter, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 90, R = K.rad, S2 = 0.26 * R, HT = 44; // HT: độ cao bàn tay Phật bắt đầu giáng
  const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), sx = fz, sz = -fx; // sx, sz: hướng ngang (bên phải)
  f.playAnim('jumpkick', kick + 0.1);
  if (near) { spName(m.x, m.y + 3.4, m.z, K); tone(150, d, 'sine', 0.12, 180); }
  burst(m.x, m.y + 0.2, m.z, '#ffffff', 18, 5, 0.5, 0.14, 0); groundRing(m.x, m.y, m.z, K.c, 2.2, 0.4);
  warnDisk(m.x, m.z, R, d, K.c);
  // con hạc bay ngang tới đúng chỗ Châu Tinh Trì lúc lên đỉnh, bị đạp thì chao đảo bay vút lên rồi biến mất
  const crane = craneMesh(), ct = kick + 0.9;
  addFx(crane, ct, (u) => {
    const t = u * ct, cx = p.x, cy = p.y - 0.6, cz = p.z;
    if (t < kick) { const k = 1 - t / kick; crane.position.set(cx - sx * 9 * k, cy + 0.6 * k, cz - sz * 9 * k); crane.rotation.set(0, Math.atan2(sx, sz), 0); }
    else { const k = t - kick; crane.position.set(cx + sx * 6 * k, cy - 0.2 + 9 * k, cz + sz * 6 * k); crane.rotation.set(-0.6, Math.atan2(sx, sz), Math.sin(k * 30) * 0.5); }
    for (const [w, sd] of crane.userData.wings) w.rotation.z = sd * Math.sin(t * 22) * 0.7;
  });
  later(kick, () => {
    if (!game) return;
    burst(p.x, p.y - 0.4, p.z, '#ffffff', 24, 5, 0.8, 0.1, -2); burst(p.x, p.y - 0.4, p.z, '#1a1a1e', 6, 4, 0.6, 0.08, -2); // lông hạc
    f.playAnim('raise', K.diveAt / 1000 - kick);
    if (near) sfx.swing();
  });
  later(K.diveAt / 1000, () => {
    if (!game) return; f.playAnim('superpunch', d - K.diveAt / 1000 + 0.4); burst(p.x, p.y + 1, p.z, K.c, 20, 5, 0.4, 0.14, 0); if (near) sfx.dash();
    // chúi đầu lao xuống: lộn người úp mặt xuống đất, tay chưởng thẳng xuống; chạm đất thì bật người dậy
    const fall = d - K.diveAt / 1000, tot2 = fall + 0.25;
    addFx(new THREE.Group(), tot2, (u) => {
      const t = u * tot2, A = Math.PI * 0.92;
      f.flipX = u >= 1 ? 0 : t < 0.12 ? A * (t / 0.12) : t < fall ? A : A * (1 - (t - fall) / 0.25);
      if (t < fall && Math.random() < 0.8) burst(p.x, p.y + 0.4, p.z, Math.random() < 0.5 ? '#ffffff' : K.c, 1, 1, 0.3, 0.12, 0);
    });
  });
  // Phật Tổ Như Lai ngồi thiền khổng lồ hiện ra trên bầu trời (hiện lên lúc đạp hạc, tan đi sau khi chưởng giáng xuống)
  const bud = new THREE.Group(), gm = addMat('#ffd75a', 0.5), gm2 = addMat('#fff3c0', 0.35), gm3 = addMat('#ffe9a0', 0.55), bpart = (geo, mat, x, y, z, sc) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(...sc); bud.add(o); return o; };
  bpart(G.sph(1, 14, 10), gm, 0, 0.9, 0, [3.4, 0.9, 2.4]); // toà sen / chân xếp bằng
  bpart(G.sph(1, 14, 10), gm, 0, 3.4, 0, [1.9, 2.6, 1.3]); // thân
  bpart(G.sph(1, 14, 10), gm2, 0, 6.6, 0.1, [1.0, 1.15, 1.0]); // đầu
  bpart(G.sph(1, 8, 6), gm, 0, 7.8, 0.1, [0.5, 0.45, 0.5]); // búi tóc
  bpart(G.sph(1, 10, 8), gm, -2.2, 3.4, 0.5, [0.55, 1.6, 0.55]); bpart(G.sph(1, 10, 8), gm, 2.2, 3.4, 0.5, [0.55, 1.6, 0.55]); // hai tay
  bpart(G.sph(1, 10, 8), gm2, 2.5, 5.0, 1.4, [0.9, 0.9, 0.5]); // bàn tay giơ ra phía trước
  const aura = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.18, 8, 48), gm3); aura.position.set(0, 5.6, -0.6); bud.add(aura); // hào quang sau đầu
  bud.scale.setScalar(4.2);
  const btot = d + 0.9, bmats = [[gm, 0.5], [gm2, 0.35], [gm3, 0.55]];
  addFx(bud, btot, (u) => {
    const t = u * btot, a = Math.max(0, Math.min(1, (t - kick) / 0.45)) * (t > d ? Math.max(0, 1 - (t - d) / 0.8) : 1);
    bud.visible = a > 0.01; bud.position.set(p.x + fx * 52, 40 + Math.sin(t * 2) * 0.8, p.z + fz * 52); bud.rotation.y = m.yaw + Math.PI;
    for (const [mt, o] of bmats) mt.opacity = o * a;
    aura.rotation.z = t * 1.5;
  });
  // bàn tay Phật vàng hiện trên trời từ lúc đạp hạc, giáng xuống cùng lúc Châu Tinh Trì đáp đất
  const hand = new THREE.Group(), inner = buddhaHand(new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0.85, depthWrite: false }), 0.5), outer = buddhaHand(addMat('#ffcc33', 0.45), 0.9);
  outer.scale.set(1.12, 1, 1.08); hand.add(inner, outer); hand.scale.setScalar(S2);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(R * 0.9, 0.35, 8, 56), addMat('#ffd75a', 0.6)); halo.rotation.x = Math.PI / 2;
  const tot = d + 0.5, off = 1.45 * S2; // lệch để tâm bàn tay (cả ngón) nằm giữa vùng
  addFx(hand, tot, (u) => {
    const t = u * tot, k = Math.max(0, Math.min(1, (t - kick * 0.6) / (d - kick * 0.6))), h = HT * (1 - k * k) + 0.4;
    hand.visible = t > kick * 0.6;
    hand.position.set(p.x - fx * off, h, p.z - fz * off); hand.rotation.y = m.yaw;
    const fade = t > d ? Math.max(0, 1 - (t - d) / 0.5) : 1;
    inner.children[0].material.opacity = 0.85 * fade; outer.children[0].material.opacity = 0.45 * fade;
    if (hand.visible && k < 1 && Math.random() < 0.7) burst(p.x + (Math.random() - 0.5) * R * 0.9, h + 0.5, p.z + (Math.random() - 0.5) * 9, Math.random() < 0.5 ? '#ffffff' : K.c, 1, 1, 0.5, 0.25, -3);
  });
  addFx(halo, tot, (u) => { const t = u * tot; halo.visible = t > kick * 0.6; halo.position.set(p.x, HT * (1 - Math.min(1, t / d) ** 2) + 2, p.z); halo.material.opacity = 0.6 * (t > d ? Math.max(0, 1 - (t - d) / 0.5) : 1); });
  later(d, () => {
    if (!game) return;
    const x = p.x, z = p.z;
    // dấu bàn tay hằn sâu trên mặt đất, mép vàng sáng mờ dần
    const dark = new THREE.MeshBasicMaterial({ color: '#2a1e12', transparent: true, opacity: 0.9, depthWrite: false }), rim = new THREE.MeshBasicMaterial({ color: '#ffb030', transparent: true, opacity: 0.7, depthWrite: false });
    const print = new THREE.Group(), pd = buddhaHand(dark, 0.02), pr = buddhaHand(rim, 0.015); pr.scale.set(1.08, 1, 1.06); pr.position.y = -0.01; print.add(pr, pd);
    print.scale.setScalar(S2); print.position.set(x - fx * off, 0.04, z - fz * off); print.rotation.y = m.yaw;
    addFx(print, 8, (u) => { dark.opacity = 0.9 * (u < 0.8 ? 1 : (1 - u) / 0.2); rim.opacity = 0.7 * Math.max(0, 1 - u * 2.5); });
    rockSmash(x, z, { rad: R * 0.6 }); for (let i = 0; i < 8; i++) groundCracks(x, z, i * 0.785 + Math.random() * 0.3, R * (0.7 + Math.random() * 0.4));
    groundRing(x, 0, z, '#ffffff', R, 0.5); groundRing(x, 0, z, K.c, R * 1.2, 0.8);
    burst(x, 0.6, z, K.c, 60, 14, 0.8, 0.24, 4); burst(x, 0.6, z, '#d8c8a8', 50, 11, 0.9, 0.26, 8);
    if (near) { sfx.smash(); noise(0.9, 0.4, 200); tone(60, 0.9, 'sawtooth', 0.16, -20); g.shake = Math.max(g.shake, 1.2); }
  });
}
// vết nứt trên mặt đất dọc đường chém: rãnh chính tối màu, khe sáng đỏ bên trong, nhiều nhánh nứt toả ra hai bên
function groundCracks(x, z, yaw, len) {
  const grp = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: '#1e140e', transparent: true, opacity: 0.95, depthWrite: false }), glow = new THREE.MeshBasicMaterial({ color: '#ff5a2a', transparent: true, opacity: 0.8, depthWrite: false });
  const seg = (ax, az, bx, bz, w, mat, y) => { const l = Math.hypot(bx - ax, bz - az); if (l < 0.05) return; const s = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat); s.rotation.set(-Math.PI / 2, 0, Math.atan2(bx - ax, bz - az) + Math.PI); s.position.set((ax + bx) / 2, y, (az + bz) / 2); grp.add(s); };
  const sx = Math.sin(yaw), sz = Math.cos(yaw), px = Math.cos(yaw), pz = -Math.sin(yaw);
  let lx = 0, lz = 0; const n = Math.max(4, Math.round(len / 1.2));
  for (let i = 1; i <= n; i++) {
    const k = (i / n) * len, off = (Math.random() - 0.5) * 0.9, nx = sx * k + px * off, nz = sz * k + pz * off;
    seg(lx, lz, nx, nz, 0.55, dark, 0.04); seg(lx, lz, nx, nz, 0.16, glow, 0.05);
    if (Math.random() < 0.75) { // nhánh nứt
      const side = Math.random() < 0.5 ? -1 : 1, bl = 0.8 + Math.random() * 2, ba = yaw + side * (0.6 + Math.random() * 0.7);
      seg(nx, nz, nx + Math.sin(ba) * bl, nz + Math.cos(ba) * bl, 0.22, dark, 0.045);
    }
    lx = nx; lz = nz;
  }
  grp.position.set(x, 0, z);
  addFx(grp, 4, (u) => { dark.opacity = 0.95 * (u < 0.75 ? 1 : (1 - u) / 0.25); glow.opacity = 0.8 * Math.max(0, 1 - u * 1.6); });
}
// ---- Ekko: cái bóng thời gian luôn đi theo sau, lặp lại đúng mọi chuyển động của Ekko trễ K.lag giây (Z: quay về chỗ cái bóng)
function ekkoShadowTick(p, dt) {
  const g = game, now = performance.now() / 1000, src = p === g.me ? g.L : p, H = p.ekH || (p.ekH = []);
  if (!p.ekS) {
    const f = new Fighter(p.profile), body = new THREE.MeshBasicMaterial({ color: '#1a7a72', transparent: true, opacity: 0.32, depthWrite: false }), rim = new THREE.MeshBasicMaterial({ color: '#7affe8', side: THREE.BackSide, transparent: true, opacity: 0.55, depthWrite: false });
    f.group.traverse((o) => { if (o.isMesh) { o.material = o.material && o.material.side === THREE.BackSide ? rim : body; o.castShadow = false; } });
    g.scene.add(f.group); p.ekS = f;
  }
  if (!p.alive) { H.length = 0; p.ekS.group.visible = false; return; }
  const last = H[H.length - 1];
  if (!last || now - last.t > 0.05) H.push({ t: now, x: src.x, y: src.y || 0, z: src.z, yaw: p === g.me ? g.L.yaw : p.yaw });
  while (H.length > 2 && H[1].t < now - SPS.ekko.z.lag - 0.5) H.shift();
  const s = ekkoShadowPos(p), f = p.ekS; if (!s) return;
  f.group.visible = p === g.me || p.fighter.group.visible;
  f.group.position.set(s.x, s.y, s.z); f.group.rotation.y = s.yaw;
  f.update(dt, { speed: Math.min(1.3, s.v / 5), grounded: true });
  if (f.group.visible && Math.random() < dt * 6) burst(s.x, s.y + 0.3 + Math.random() * 1.6, s.z, '#7affe8', 1, 0.6, 0.5, 0.06, -2);
}
function ekkoShadowPos(p) {
  const H = p.ekH; if (!H || !H.length) return null;
  const tt = performance.now() / 1000 - SPS.ekko.z.lag;
  let i = 0; while (i < H.length - 1 && H[i + 1].t <= tt) i++;
  const a = H[i], b = H[Math.min(i + 1, H.length - 1)], u = b.t > a.t ? Math.max(0, Math.min(1, (tt - a.t) / (b.t - a.t))) : 0;
  let dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, yaw: a.yaw + dy * u, v: b.t > a.t ? Math.hypot(b.x - a.x, b.z - a.z) / (b.t - a.t) : 0 };
}
// Q: quả cầu năng lượng xanh quấn dây xoắn bay ra, nối về tay Ekko bằng sợi dây năng lượng uốn lượn, dừng một nhịp rồi bay về
function timewinderFx(m, p, K) {
  const len = Math.max(0.5, m.len || K.len), out = len / K.speed, hold = K.hold / 1000, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), t0 = performance.now() / 1000, BL = '#3aa8ff', BL2 = '#9ae0ff';
  const dev = new THREE.Group();
  dev.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 9), bmat('#e8f8ff')));
  dev.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), addMat(BL, 0.45)));
  const hands = new THREE.Group(); // các vòng dây năng lượng quay quanh lõi
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.34 + i * 0.04, 0.018, 6, 32), addMat(i === 1 ? BL2 : BL, 0.85)); r.rotation.set(i * 1.05, i * 0.7, 0); hands.add(r); }
  dev.add(hands);
  // dây năng lượng từ tay Ekko tới quả cầu
  const N = 24, pos = new Float32Array(N * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lmat = new THREE.LineBasicMaterial({ color: BL2, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), tether = new THREE.Line(lg, lmat); tether.frustumCulled = false;
  let cx = m.x + sx * 0.6, cz = m.z + sz * 0.6, last = t0;
  addFx(tether, out + hold + 4, () => {
    tether.visible = dev.visible; if (!dev.visible) return;
    const tn = performance.now() / 1000, hx = p.x + Math.sin(p.yaw) * 0.5, hz = p.z + Math.cos(p.yaw) * 0.5, hy = p.y + 1.2, y1 = m.y + 1.2, dx = cx - hx, dz = cz - hz, d = Math.hypot(dx, dz) || 1, px = -dz / d, pz = dx / d;
    for (let i = 0; i < N; i++) { const u = i / (N - 1), w = Math.sin(u * Math.PI) * Math.sin(u * 14 - tn * 20) * 0.22; pos[i * 3] = hx + dx * u + px * w; pos[i * 3 + 1] = hy + (y1 - hy) * u + Math.cos(u * 11 + tn * 17) * 0.12 * Math.sin(u * Math.PI); pos[i * 3 + 2] = hz + dz * u + pz * w; }
    lg.attributes.position.needsUpdate = true; lmat.opacity = 0.6 + Math.random() * 0.4;
  });
  addFx(dev, out + hold + 4, () => {
    const tn = performance.now() / 1000, T = tn - t0, dt = Math.min(0.05, tn - last); last = tn;
    if (T < out) { const k = T / out; cx = m.x + sx * len * k; cz = m.z + sz * len * k; }
    else if (T > out + hold) { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < 0.7 || !p.alive) { dev.visible = false; return; } const st = Math.min(d, K.speed * dt); cx += (dx / d) * st; cz += (dz / d) * st; }
    dev.position.set(cx, m.y + 1.2, cz); hands.rotation.set(tn * 7, tn * 11, tn * 5); dev.scale.setScalar(1 + Math.sin(tn * 30) * 0.08);
    if (dev.visible && Math.random() < 0.8) burst(cx, m.y + 1.2, cz, Math.random() < 0.3 ? '#ffffff' : BL, 1, 1.2, 0.35, 0.08, 0);
  });
}
// E: vùng hội tụ – chỉ Ekko thấy (server chỉ gửi cho Ekko): kim đồng hồ quay hết một vòng trong lúc chờ, kích hoạt thì sáng nhấp nháy
function ekkoZoneMsg(m) {
  const g = game; if (g.ekZone) { g.ekZone.end = 0; g.ekZone = null; }
  if (m.off) return;
  const t0 = performance.now() / 1000, Z = { end: t0 + m.arm + m.win }; g.ekZone = Z;
  const grp = new THREE.Group(), ringM = new THREE.MeshBasicMaterial({ color: '#7affe8', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }), fillM = new THREE.MeshBasicMaterial({ color: '#3ee8c8', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(m.r - 0.14, m.r, 56), ringM), fill = new THREE.Mesh(new THREE.CircleGeometry(m.r, 56), fillM); ring.rotation.x = fill.rotation.x = -Math.PI / 2; grp.add(ring, fill);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, tick = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.4), ringM); tick.rotation.set(-Math.PI / 2, 0, -a); tick.position.set(Math.sin(a) * (m.r - 0.45), 0.01, Math.cos(a) * (m.r - 0.45)); grp.add(tick); }
  const hp = new THREE.Group(), hand = new THREE.Mesh(new THREE.PlaneGeometry(0.1, m.r * 0.85), ringM); hand.rotation.x = -Math.PI / 2; hand.position.z = m.r * 0.42; hp.add(hand); grp.add(hp);
  grp.position.set(m.x, S.groundAt(g.map, m.x, m.z, 0) + 0.05, m.z);
  let armed = false;
  addFx(grp, m.arm + m.win + 0.2, () => {
    const tn = performance.now() / 1000; if (!Z.end || tn > Z.end) { grp.visible = false; return; }
    const k = Math.min(1, (tn - t0) / m.arm); hp.rotation.y = -k * Math.PI * 2;
    if (k >= 1 && !armed) { armed = true; tone(880, 0.18, 'sine', 0.08, 300); burst(m.x, 0.3, m.z, '#7affe8', 20, 4, 0.5, 0.1, -1); }
    ringM.opacity = armed ? 0.7 + Math.sin(tn * 14) * 0.25 : 0.35; fillM.opacity = armed ? 0.22 + Math.sin(tn * 14) * 0.06 : 0.05 + k * 0.1;
  });
}
function ekkoZoneHit(m) {
  const g = game, p = g.players.get(m.id), K = SPS.ekko.r; if (!p) return;
  if (p === g.me && g.ekZone) { g.ekZone.end = 0; g.ekZone = null; }
  groundRing(m.x, 0, m.z, K.c, m.r, 0.6); groundRing(m.x, 0, m.z, '#ffffff', m.r * 0.6, 0.45); boom(m.x, 0, m.z, m.r * 0.7, K.c, 1);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28, o = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), bmat(i % 3 ? K.c : '#ffffff', 0.9)); addFx(o, 0.4, (u) => o.position.set(m.x + Math.sin(a) * m.r * (1 - u), 0.6 + u * 0.6, m.z + Math.cos(a) * m.r * (1 - u))); }
  lsShieldFx({ a: m.a, d: m.d }, p, K);
}
// C: lướt vụt về phía trước để lại tàn ảnh, cuối đường vung kiếm gõ nổ
function ekkoDashFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), c0 = K.charge / 1000, T = K.time / 1000;
  p.fighter.playAnim('dashslash', c0 + T);
  for (let i = 0; i < 4; i++) later(c0 + (i * T) / 4, () => { if (game) afterimage(p, p.x, p.y, p.z, m.yaw, K.c); });
  later(c0 + T * 0.55, () => { if (game) p.fighter.playAnim('chop', 0.4); });
  later(m.d, () => {
    if (!game) return; const ex = m.x + sx * m.len, ez = m.z + sz * m.len;
    boom(ex, m.y, ez, K.rad, K.c, 1); groundRing(ex, m.y, ez, K.c, K.rad, 0.5); burst(ex, m.y + 1, ez, '#ffffff', 20, 7, 0.4, 0.14, 0); burst(ex, m.y + 1, ez, K.c, 26, 8, 0.5, 0.14, 2);
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.35); }
  });
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.dash(); }
}
// Z: tua ngược về chỗ cái bóng – vệt xanh nối chỗ cũ với chỗ bóng; sau đó đất nổ tung quanh Ekko và hồi máu
function ekkoRewindFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  if (m.boom) {
    p.hp = m.hp; if (p === g.me) updateHud();
    boom(m.x, m.y, m.z, K.rad, K.c, 1); rockSmash(m.x, m.z, { rad: K.rad }); groundRing(m.x, m.y, m.z, K.c, K.rad, 0.6); groundRing(m.x, m.y, m.z, '#ffffff', K.rad * 1.2, 0.5);
    burst(m.x, m.y + 1.2, m.z, K.c, 40, 9, 0.7, 0.16, -1); burst(m.x, m.y + 1.2, m.z, '#6aff9a', 24, 4, 0.9, 0.14, -2);
    if (near) { sfx.smash(); noise(0.5, 0.3, 400); g.shake = Math.max(g.shake, 0.6); }
    return;
  }
  blinkFx(m.ox, m.y, m.oz); blinkFx(m.x, m.y, m.z);
  for (let i = 1; i <= 10; i++) later(i * 0.02, () => { if (game) { const k = i / 10; burst(m.ox + (m.x - m.ox) * k, m.y + 1.1, m.oz + (m.z - m.oz) * k, i % 2 ? '#ffffff' : K.c, 6, 2, 0.5, 0.1, 0); } });
  if (p !== g.me) { p.x = p.tx = m.x; p.z = p.tz = m.z; }
  p.fighter.playAnim('raise', m.d + 0.2); warnDisk(m.x, m.z, K.rad, m.d, K.c);
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.blink(); tone(900, 0.5, 'sine', 0.08, -600); }
}
// ---- Beerus C: trạng thái thần – năng lượng tím bao quanh người (hào quang vẽ trong vòng lặp theo p.divT)
function godKiFx(p, K) {
  const g = game; p.powT = p.divT = K.dur; if (p === g.me) { g.L.powT = K.dur; g.L.powA = K.atk; }
  p.fighter.playAnim('scream', 0.9); groundRing(p.x, p.y, p.z, K.c, 4.5, 0.8); boom(p.x, p.y, p.z, 2.6, K.c, 1); burst(p.x, p.y + 1.2, p.z, K.c, 46, 8, 0.9, 0.18, -2);
  for (let i = 0; i < 3; i++) later(i * 0.15, () => { if (game) groundRing(p.x, p.y, p.z, i % 2 ? '#ffffff' : K.c, 2 + i * 1.5, 0.5); });
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { spName(p.x, p.y + 2.9, p.z, K); sfx.roar(); }
}
function onZ(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  const K = (SPS[p.profile.outfit] || {}).z; if (!K) return;
  if (heroZFx(m, p, K)) return;
  if (K.kind === 'lastbreath') { onRush(m, p, K); return; }
  if (K.kind === 'dragonkick') { dragonKickFx(m, p, K); return; }
  if (K.kind === 'zedmark') { zedMarkFx(m, p, K); return; }
  if (K.kind === 'fatesealed') { fateSealedFx(m, p, K); return; }
  if (K.kind === 'undying') { undyingFx(m, p, K); return; }
  if (K.kind === 'twindash') { twinDashFx(m, p, K); return; }
  if (K.kind === 'founding') { foundingFx(m, p, K); return; }
  if (K.kind === 'missiles') { missileFx(m, p, K); return; }
  if (K.kind === 'kagebunshin') { kageBunshinFx(m, p, K); return; }
  if (K.kind === 'blindbomb') { blindBombFx(m, p, K); return; }
  if (K.kind === 'chronobreak') { ekkoRewindFx(m, p, K); return; }
  if (K.kind === 'ruyispin') { ruyiSpinFx(m, p, K); return; }
  if (K.kind === 'buddhapalm') { buddhaPalmFx(m, p, K); return; }
  if (K.kind === 'yangdragon') { yjDragonFx(m, p, K); return; }
  if (K.kind === 'stormcall') { zeusStormFx(m, p, K); return; }
  if (K.kind === 'hellrealm') { hellRealmFx(m, p, K); return; }
  if (K.kind === 'qinaura') { qinAuraFx(m, p, K); return; }
  if (K.kind === 'thunder') { thunderFx(m, p, K); return; } // Thor Z: Sức mạnh thần sấm
  if (K.kind === 'summon') {
    p.fighter.playAnim('scream', 0.8); groundRing(p.x, p.y, p.z, K.c, 4, 0.8);
    if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { spName(p.x, p.y + 3.1, p.z, K); sfx.summon(); }
    return;
  }
  p.buffT = K.dur; p.buffK = K;
  if (p === g.me) { g.L.buffT = K.dur; g.L.buffK = K; if (K.cc) g.L.stunT = g.L.freezeT = g.L.slowT = g.L.rootT = 0; if (K.cleanse) { g.L.silT = 0; g.L.hangT = 0; } }
  p.fighter.playAnim('scream', 0.8);
  groundRing(p.x, p.y, p.z, K.c, 4, 0.8); boom(p.x, p.y, p.z, 2.4, K.c, 1); burst(p.x, p.y + 1.2, p.z, K.c, 40, 8, 0.9, 0.18, -2);
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { spName(p.x, p.y + 3.1, p.z, K); sfx.roar(); }
  if (K.invul) { // Superman Z: vỏ năng lượng vàng bọc quanh người, sáng nhấp nháy suốt thời gian bất bại
    const mat = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat), ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 6, 40), bmat('#fff2a0', 0.8));
    const grp = new THREE.Group(); grp.add(shell, ring); shell.scale.set(0.85, 1.25, 0.85);
    addFx(grp, K.dur, (u) => {
      grp.visible = p.alive; const t = u * K.dur, s = (p.fighter.buffS || 1);
      grp.position.set(p.x, p.y + 1.05 * s, p.z); grp.scale.setScalar(s * Math.min(1, t * 5));
      mat.opacity = (0.16 + Math.sin(t * 8) * 0.06) * (u > 0.92 ? (1 - u) / 0.08 : 1); ring.rotation.set(Math.PI / 2 + Math.sin(t * 2) * 0.4, t * 3, 0);
      if (grp.visible && Math.random() < 0.3) burst(p.x + (Math.random() - 0.5) * 1.4, p.y + Math.random() * 2.2 * s, p.z + (Math.random() - 0.5) * 1.4, '#fff2a0', 1, 1, 0.4, 0.06, -2);
    });
  }
  if (K.bells) { // Alistar Z: các chiếc chuông bò vàng bay vòng quanh người suốt thời gian hiệu lực
    const grp = new THREE.Group(), gold = bmat('#e8b83a'), dark = bmat('#7a5a1a'), bells = [];
    for (let i = 0; i < K.bells; i++) {
      const b = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.22, 12), gold); b.add(body);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 6, 16), dark); lip.rotation.x = Math.PI / 2; lip.position.y = -0.11; b.add(lip);
      const clap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), dark); clap.position.y = -0.13; b.add(clap);
      const top = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12), dark); top.position.y = 0.14; b.add(top);
      grp.add(b); bells.push(b);
    }
    const near = Math.hypot(p.x - g.L.x, p.z - g.L.z) < 40;
    if (near) for (let i = 0; i < 3; i++) later(0.15 + i * 0.22, () => tone(1480 - i * 120, 0.5, 'triangle', 0.08, 1420 - i * 120));
    addFx(grp, K.dur, (u) => {
      grp.visible = p.alive; const t = u * K.dur, sc = (p.fighter.buffS || 1) * Math.min(1, t * 4) * (u > 0.94 ? (1 - u) / 0.06 : 1);
      grp.position.set(p.x, p.y, p.z);
      bells.forEach((b, i) => {
        const a = t * 2.4 + (i / bells.length) * Math.PI * 2, r = 1.25 + Math.sin(t * 3 + i) * 0.12;
        b.position.set(Math.sin(a) * r * sc, (1.0 + Math.sin(t * 4 + i * 1.7) * 0.35 + (i % 2) * 0.5) * (p.fighter.buffS || 1), Math.cos(a) * r * sc);
        b.rotation.set(Math.sin(t * 9 + i) * 0.5, -a, Math.cos(t * 7 + i) * 0.35); b.scale.setScalar(Math.max(0.001, sc));
      });
      if (grp.visible && Math.random() < 0.25) { const b = bells[(Math.random() * bells.length) | 0]; burst(p.x + b.position.x, p.y + b.position.y - 0.1, p.z + b.position.z, '#ffe27a', 1, 0.6, 0.3, 0.05, 1); }
    });
  }
  if (K.compass) { // la bàn tuyết 12 cánh dưới chân
    const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
    const bar = (len, w, a, off) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, len), mat); b.position.set(Math.sin(a) * off, 0, Math.cos(a) * off); b.rotation.y = a; grp.add(b); };
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; bar(3.4, 0.1, a, 1.7); for (const d of [1.5, 2.5]) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.6), mat); b.position.set(Math.sin(a) * d + Math.sin(a + s * 0.8) * 0.28, 0, Math.cos(a) * d + Math.cos(a + s * 0.8) * 0.28); b.rotation.y = a + s * 0.8; grp.add(b); } }
    for (const r of [1.0, 3.5]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 48), mat); ring.rotation.x = Math.PI / 2; grp.add(ring); }
    addFx(grp, K.dur, (u) => { grp.visible = p.alive; grp.position.set(p.x, p.y + 0.07, p.z); grp.rotation.y = u * 14; const s = Math.min(1, u * 25); grp.scale.setScalar(s); mat.opacity = 0.85 * (u > 0.9 ? (1 - u) * 10 : 1); });
  }
}
// ---- ARAM: trụ, lính, hồi sinh, lõi
const MINION_PROFILE = (t) => ({ name: 'Lính', gender: 'm', outfit: 'street', hair: 'short', hairColor: '#2a2a30', skin: '#e8c4a8', eye: '#222', accent: t === 0 ? '#d83a4a' : '#3a7ad8', acc: 'none', weapons: ['sword', 'fist'] });
function makeTower(team, tk) {
  const g = new THREE.Group(), main = tk === 'main', c = teamColor(team) || '#ffffff', H = main ? 7.6 : 6;
  const stone = '#b8c4d4', dark = '#6a7688';
  const add = (geo, col, x, y, z, o = {}) => { const mm = M(geo, col, { outline: true, ...o }); mm.position.set(x, y, z); g.add(mm); return mm; };
  add(G.cyl(main ? 2.0 : 1.6, main ? 2.3 : 1.9, 0.6, 8), dark, 0, 0.3, 0);
  const body = new THREE.Group(); g.add(body);
  const pb = (geo, col, y, o) => { const mm = M(geo, col, { outline: true, ...o }); mm.position.y = y; body.add(mm); return mm; };
  pb(G.cyl(main ? 1.15 : 0.9, main ? 1.45 : 1.15, H - 1.6, 8), stone, 0.6 + (H - 1.6) / 2);
  for (const y of [1.4, H * 0.55]) pb(G.cyl(main ? 1.3 : 1.05, main ? 1.3 : 1.05, 0.28, 8), c, y, { emissive: c });
  pb(G.cyl(main ? 1.6 : 1.3, main ? 1.2 : 0.95, 0.5, 8), dark, H - 0.8);
  for (let i = 0; i < 4; i++) { const sp = M(G.cone(0.22, 1.1, 4), stone, { outline: true }); const a = i * Math.PI / 2 + Math.PI / 4, r = main ? 1.3 : 1.05; sp.position.set(Math.sin(a) * r, H - 0.2, Math.cos(a) * r); sp.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); body.add(sp); }
  const gem = M(new THREE.OctahedronGeometry(main ? 0.9 : 0.65), c, { emissive: c, outline: true }); gem.position.y = H + 0.9; body.add(gem);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(main ? 1.3 : 1, 0.06, 6, 32), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.7 })); halo.rotation.x = Math.PI / 2; halo.position.y = H + 0.9; body.add(halo);
  const T = { group: g, gem, body, dead: false, t: Math.random() * 6, hurtT: 0, H,
    update(dt) { this.t += dt; if (!this.dead) { gem.rotation.y += dt * 1.5; gem.position.y = H + 0.9 + Math.sin(this.t * 2) * 0.15; halo.rotation.z += dt; halo.scale.setScalar(1 + Math.sin(this.t * 3) * 0.06); }
      else { this.deadT = Math.min(1, (this.deadT || 0) + dt * 1.5); body.scale.y = 1 - this.deadT * 0.82; body.rotation.z = this.deadT * 0.18; gem.visible = halo.visible = false; }
      if (this.hurtT > 0) { this.hurtT -= dt; body.position.x = (Math.random() - 0.5) * 0.08; } else body.position.x = 0; },
    playAnim() {}, playAttack() { return 0.3; }, hurt() { this.hurtT = 0.15; }, stun() {}, die() { this.dead = true; }, revive() { this.dead = false; }, equip() {}, setSlot() {} };
  return T;
}
function towerShotFx(m) {
  const g = game, tw = g.mobs.get(m.id), tg = ent(m.tg); if (!tw || !tg) return;
  const c = teamColor(tw.team) || '#ffffff', H = tw.fighter.H || 6;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 9), new THREE.MeshBasicMaterial({ color: '#ffffff' })), glow = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 9), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false })); ball.add(glow);
  const s = new THREE.Vector3(tw.x, H + 0.9, tw.z);
  addFx(ball, 0.38, (u) => { const e = new THREE.Vector3(tg.x, tg.y + 1.1, tg.z); ball.position.copy(s).lerp(e, u); ball.position.y += Math.sin(u * Math.PI) * 1.2; if (Math.random() < 0.7) burst(ball.position.x, ball.position.y, ball.position.z, c, 1, 1, 0.3, 0.12, 0);
    if (u > 0.97 && !ball.userData.hit) { ball.userData.hit = 1; burst(tg.x, tg.y + 1.1, tg.z, c, 18, 6, 0.4, 0.14, 0); burst(tg.x, tg.y + 1.1, tg.z, '#ffffff', 8, 4, 0.3, 0.1, 0); } });
  if (tg === g.me) { tone(220, 0.25, 'square', 0.06, -80); g.shake = Math.max(g.shake, 0.25); }
}
function aramNote(text, color) { const el = document.createElement('div'); el.className = 'kf boss'; el.style.color = color; el.textContent = text; $('killfeed').appendChild(el); setTimeout(() => el.remove(), 6000); }
function onRespawn(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  p.alive = true; p.hp = m.hp; p.mh = m.mh; p.x = p.tx = m.x; p.z = p.tz = m.z; p.y = p.ty = 0; p.yaw = p.tyaw = m.yaw;
  p.fighter.revive(); p.fighter.group.visible = true; if (p.tag) p.tag.style.display = '';
  burst(m.x, 1, m.z, '#ffffff', 30, 6, 0.8, 0.14, -2); groundRing(m.x, 0, m.z, teamColor(p.team) || '#ffffff', 2.4, 0.8);
  if (p === g.me) {
    const L = g.L; Object.assign(L, { x: m.x, z: m.z, y: 0, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, yaw: m.yaw, stunT: 0, freezeT: 0, slowT: 0, rootT: 0, bleedT: 0, weakT: 0, hangT: 0, dashT: 0, rush: null, chargeT: 0, grounded: true, hover: false });
    camYaw = m.yaw; g.respawnAt = 0; $('spect').style.display = 'none'; g.specId = 0; sendState(true); updateHud();
  }
}
const CORE_TXT = { atk: ['⚔️', 'Lõi Sức mạnh', '+10% tấn công'], hp: ['❤️', 'Lõi Sinh lực', '+10% máu tối đa'], spd: ['👟', 'Lõi Tốc độ', '+10% tốc chạy'], def: ['🛡️', 'Lõi Kiên cố', '+10% phòng thủ'], god: ['🔰', 'Lõi Bất tử', 'Khiên bất tử 10 giây (có hiệu lực ngay)'] };
function coreInfo(k) {
  if (k.startsWith('sk:')) { const K = SK[k.slice(3)] || { icon: '✨', name: k.slice(3), desc: '' }; return { icon: K.icon, name: 'Lõi ' + K.name, desc: 'Kỹ năng thần thoại vào ô R/T: ' + (K.desc || '') }; }
  const [icon, name, desc] = CORE_TXT[k] || ['💠', k, '']; return { icon, name, desc };
}
function showCores(opts) {
  const g = game; if (!g) return; g.coreOpts = opts;
  let el = $('corepanel'); if (!el) { el = document.createElement('div'); el.id = 'corepanel'; el.style.cssText = 'position:absolute;left:50%;bottom:150px;transform:translateX(-50%);display:flex;gap:12px;z-index:30;pointer-events:auto'; document.body.appendChild(el); }
  el.innerHTML = '';
  const head = document.createElement('div'); head.textContent = '💠 Chọn 1 lõi (phím 1 / 2 / 3)'; head.style.cssText = 'position:absolute;left:50%;top:-30px;transform:translateX(-50%);white-space:nowrap;font-weight:800;color:#e8d8ff;text-shadow:0 2px 4px #000'; el.appendChild(head);
  opts.forEach((k, i) => { const C2 = coreInfo(k), b = document.createElement('button');
    b.style.cssText = 'width:190px;padding:12px 10px;border-radius:14px;border:2px solid #b890ff;background:rgba(30,16,60,.88);color:#fff;cursor:pointer;text-align:center;font:inherit';
    b.innerHTML = '<div style="font-size:30px">' + C2.icon + '</div><div style="font-weight:800;margin:4px 0">' + (i + 1) + '. ' + esc(C2.name) + '</div><div style="font-size:12px;opacity:.85">' + esc(C2.desc) + '</div>';
    b.onclick = (e) => { e.stopPropagation(); chooseCore(i); }; el.appendChild(b); });
  el.style.display = 'flex'; sfx.mythic();
}
function chooseCore(i) { const g = game; if (!g || !g.coreOpts) return; g.coreOpts = null; send({ t: 'core', i }); const el = $('corepanel'); if (el) el.style.display = 'none'; }
// ---- Zed: dư ảnh bóng tối
const zedShadowOf = (p) => (p && p.zsh && p.zsh.end > performance.now() / 1000 ? p.zsh : null);
/* ---------- Yone ---------- */
// E Xuất hồn: hồn lướt đi, xác đứng lại; bấm E lần nữa để hồn về sớm
function trySoul(K) {
  const g = game, L = g.L, me = g.me;
  if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return;
  if (L.soulEnd && performance.now() / 1000 < L.soulEnd) { send({ t: 'sp', r: 1, y: +camYaw.toFixed(3) }); return; }
  if (L.rCd > 0) { toast('⏳ ' + K.name + ' hồi chiêu: ' + L.rCd.toFixed(1) + 's'); return; }
  const yaw = camYaw; L.rCd = K.cd; L.yaw = me.yaw = yaw; L.aimT = 1; L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  sendState(true); send({ t: 'sp', r: 1, y: +yaw.toFixed(3) });
  const len = S.lineLen(g.map, L.x, L.z, yaw, K.dist), T = 0.2; L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T;
  L.soulEnd = performance.now() / 1000 + K.dur / 1000; updateHud();
}
function yoneSoulFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45;
  if (p.yoneBody) p.yoneBody.end = 0;
  const f = new Fighter(p.profile), body = { f, x: m.x, y: m.y, z: m.z, end: performance.now() / 1000 + m.d };
  p.yoneBody = body; if (p === g.me) g.L.soulEnd = body.end;
  f.group.position.set(m.x, m.y, m.z); f.group.rotation.y = m.yaw;
  let last = performance.now() / 1000;
  addFx(f.group, m.d + 0.6, () => { // xác đứng yên, hồn xanh đỏ toả quanh Yone
    const t = performance.now() / 1000, dt = Math.min(0.05, t - last); last = t;
    if (p.yoneBody !== body || t > body.end + 0.5) { f.group.visible = false; return; }
    f.group.position.set(body.x, body.y, body.z); f.update(dt, { speed: 0, grounded: true });
    if (Math.random() < 0.12) burst(body.x, body.y + 1.9, body.z, K.c, 1, 0.6, 0.5, 0.08, -2);
    if (p.alive && Math.random() < 0.6) burst(p.x + (Math.random() - 0.5) * 0.7, p.y + 0.3 + Math.random() * 1.8, p.z + (Math.random() - 0.5) * 0.7, Math.random() < 0.55 ? K.c : '#ff3a4a', 1, 0.8, 0.45, 0.1, -3);
  });
  const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lm = new THREE.LineBasicMaterial({ color: K.c, transparent: true, opacity: 0.7 }), line = new THREE.Line(lg, lm);
  line.frustumCulled = false;
  addFx(line, m.d + 0.6, () => { // sợi dây hồn nối xác với Yone
    const on = p.yoneBody === body && p.alive; line.visible = on; if (!on) return;
    const a = lg.attributes.position; a.setXYZ(0, body.x, body.y + 1.1, body.z); a.setXYZ(1, p.x, p.y + 1.1, p.z); a.needsUpdate = true;
    lm.opacity = 0.45 + Math.sin(performance.now() / 90) * 0.2;
  });
  p.fighter.playAnim('dashslash', 0.35); burst(m.x, m.y + 1.2, m.z, K.c, 26, 5, 0.6, 0.14, -1); groundRing(m.x, m.y, m.z, K.c, 2.4, 0.6);
  // hồn tách khỏi xác: nhiều bóng xanh mờ kéo từ xác về phía hồn
  for (let i = 1; i <= 4; i++) later(i * 0.04, () => { if (!game) return; const k = i / 5, gx = m.x + (p.x - m.x) * k, gz = m.z + (p.z - m.z) * k; burst(gx, m.y + 1.1, gz, '#9fe0ff', 8, 2, 0.5, 0.14, 1); });
  yoneGhostBody(p, body);
  if (near) { spName(m.x, m.y + 2.9, m.z, K); sfx.blink(); tone(300, 0.5, 'sine', 0.08, 400); }
}
// trong lúc xuất hồn: thân Yone thành hồn xanh trong suốt, viền xanh sáng; hồn về xác thì trả lại như cũ
function yoneGhostBody(p, body) {
  const f = p.fighter; if (!f) return;
  if (f.ghostRestore) f.ghostRestore();
  const keep = new Map(), core = new THREE.MeshBasicMaterial({ color: '#6ac8ff', transparent: true, opacity: 0.55, depthWrite: false }), rim = new THREE.MeshBasicMaterial({ color: '#e8f8ff', side: THREE.BackSide, transparent: true, opacity: 0.8, depthWrite: false });
  f.group.traverse((o) => { if (!o.isMesh || !o.material) return; keep.set(o, o.material); o.material = o.material.side === THREE.BackSide ? rim : core; });
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 2.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#4ab8ff', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  aura.position.y = 1.1; f.group.add(aura);
  let done = false;
  const restore = f.ghostRestore = () => { if (done) return; done = true; for (const [o, mt] of keep) o.material = mt; f.group.remove(aura); if (f.ghostRestore === restore) f.ghostRestore = null; };
  addFx(new THREE.Group(), 30, () => {
    if (done) return;
    const t = performance.now() / 1000;
    if (p.yoneBody !== body || t > body.end || !p.alive || p.fighter !== f) { restore(); return; }
    core.opacity = 0.5 + Math.sin(t * 7) * 0.1; rim.opacity = 0.65 + Math.sin(t * 11) * 0.2; aura.rotation.y += 0.05; aura.material.opacity = 0.12 + Math.sin(t * 5) * 0.05;
  });
}
function yoneBack(m) { // hồn về xác: gây thêm sát thương đã ghi lại
  const g = game, p = g.players.get(m.id); if (!p) return;
  const K = (SPS[p.profile.outfit] || {}).r || { c: '#4ab8ff' };
  if (p.yoneBody) { p.yoneBody.end = 0; p.yoneBody = null; }
  if (p.fighter && p.fighter.ghostRestore) p.fighter.ghostRestore();
  if (p === g.me) g.L.soulEnd = 0; else { p.x = p.tx = m.x; p.z = p.tz = m.z; }
  burst(m.x, m.y + 1.2, m.z, K.c, 30, 6, 0.6, 0.14, -1); burst(m.x, m.y + 1.2, m.z, '#ffffff', 10, 4, 0.4, 0.1, 0);
  for (const id of m.ids || []) { const o = g.players.get(id) || g.mobs.get(id); if (o) { burst(o.x, o.y + 1.2, o.z, '#ff3a4a', 16, 4, 0.5, 0.12, 0); burst(o.x, o.y + 1.2, o.z, K.c, 10, 3, 0.4, 0.1, 0); } }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) { dmgText(m.x, m.y + 3, m.z, m.sum > 0 ? '👻 Hồn về +' + m.sum : '👻 Hồn về', 'spn'); sfx.blink(); }
}
// Q3 Yone: lướt chém xuyên qua, để lại vệt kiếm đỏ xanh rồi hất tung
function yoneQ3Fx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), len = m.len || K.dlen, T = (m.d || K.dtime) / 1000;
  p.fighter.playAnim('dashslash', T + 0.25);
  lineWarn(m.x, m.z, m.yaw, len, K.dw * 2, K.c, T + 0.1);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffd0d6', transparent: true, opacity: 0.8, depthWrite: false }), tr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 1), mat);
  const pv = new THREE.Group(); pv.position.set(m.x, m.y + 1.1, m.z); pv.rotation.y = m.yaw; tr.position.z = 0.5; pv.add(tr);
  addFx(pv, T + 0.35, (u) => { const k = Math.min(1, u * (T + 0.35) / T); tr.scale.z = Math.max(0.01, len * k); tr.position.z = len * k / 2; mat.opacity = 0.8 * (u < 0.7 ? 1 : (1 - u) / 0.3); });
  for (let i = 0; i <= 8; i++) later(T * i / 8, () => { if (game) burst(m.x + sx * len * i / 8, m.y + 1.1, m.z + sz * len * i / 8, i % 2 ? '#4ab8ff' : K.c, 4, 3, 0.4, 0.12, 1); });
  later(T * 0.6, () => {
    if (!game) return;
    const ex = m.x + sx * len, ez = m.z + sz * len;
    for (let i = 0; i < 3; i++) crescent(ex, m.y, ez, m.yaw, i === 1 ? '#ffffff' : i ? '#4ab8ff' : K.c, 2.6 - i * 0.3, 170, Math.PI / 2 + (i - 1) * 0.15, 0.3, 1.05);
    for (let i = 0; i < 12; i++) { const d = len * Math.random(); burst(m.x + sx * d, m.y + 0.3, m.z + sz * d, '#ffe0e4', 1, 3, 0.5, 0.1, 7); }
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.3); }
  });
  if (near) { spName(m.x, m.y + 2.9, m.z, { name: 'Chọc thẳng – Lướt hồn', icon: '🌀', c: K.c }); sfx.dash(); }
}
// C Giáp hồn: hồn Yone (bóng xanh trong suốt) xuất ra khỏi xác, cùng chém một đường kiếm hồn
function yoneSpirit(p, dur, back) {
  const f = new Fighter(p.profile), mats = [];
  f.group.traverse((o) => { if (!o.material) return; const mm = new THREE.MeshBasicMaterial({ color: '#7ad0ff', transparent: true, opacity: 0.5, depthWrite: false }); o.material = mm; mats.push(mm); });
  const ox = -Math.sin(p.yaw) * back, oz = -Math.cos(p.yaw) * back;
  f.group.position.set(p.x + ox, p.y + 0.15, p.z + oz); f.group.rotation.y = p.yaw; f.group.scale.setScalar(1.08);
  let last = performance.now() / 1000;
  addFx(f.group, dur, (u) => {
    const t = performance.now() / 1000, dt = Math.min(0.05, t - last); last = t;
    const k = Math.min(1, u * 3); // hồn lướt ra phía trước xác
    f.group.position.set(p.x + ox * (1 - k) - Math.sin(p.yaw) * 0.2, p.y + 0.15 + Math.sin(u * 3.14) * 0.25, p.z + oz * (1 - k) - Math.cos(p.yaw) * 0.2);
    f.group.rotation.y = p.yaw; f.update(dt, { speed: 0, grounded: true });
    for (const mm of mats) mm.opacity = 0.5 * (u < 0.6 ? 1 : (1 - u) / 0.4);
    if (Math.random() < 0.5) burst(f.group.position.x + (Math.random() - 0.5) * 0.8, f.group.position.y + 0.3 + Math.random() * 1.8, f.group.position.z + (Math.random() - 0.5) * 0.8, '#9fe0ff', 1, 1, 0.5, 0.08, -2);
  });
  return f;
}
function yoneSlashFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45;
  p.fighter.playAnim('slash', 0.4);
  const sp = yoneSpirit(p, 0.9, 1.2); sp.playAnim('slash', 0.45);
  burst(m.x, m.y + 1.3, m.z, '#7ad0ff', 18, 4, 0.5, 0.12, -1);
  later(K.delay / 1000, () => {
    if (!game) return;
    crescent(p.x, p.y, p.z, m.yaw, K.c, K.range, K.arc, 0.15, 0.3); crescent(p.x, p.y, p.z, m.yaw, '#ffffff', K.range * 0.85, K.arc * 0.8, -0.1, 0.22);
    crescent(p.x, p.y, p.z, m.yaw, '#4ab8ff', K.range * 1.12, K.arc * 1.05, -0.35, 0.4, 1.1); // nhát kiếm của hồn
    if (near) { sfx.swing(); tone(380, 0.35, 'sine', 0.07, -200); }
  });
  if (near) spName(m.x, m.y + 2.9, m.z, K);
}
// trúng đòn: hồn kẻ địch bị rút về Yone thành giáp
function yoneSoulDrain(m, p) {
  const g = game;
  for (const id of m.ids || []) {
    const o = g.players.get(id) || g.mobs.get(id); if (!o) continue;
    const ox = o.x, oy = o.y + 1.2, oz = o.z;
    burst(ox, oy, oz, '#7ad0ff', 12, 3, 0.5, 0.12, 0);
    for (let i = 0; i < 6; i++) later(i * 0.05, () => { if (!game) return; const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#7ad0ff', transparent: true, opacity: 0.85, depthWrite: false }));
      addFx(orb, 0.45, (u) => { const e = u * u; orb.position.set(ox + (p.x - ox) * e, oy + (p.y + 1.2 - oy) * e + Math.sin(u * 3.14) * 1.2, oz + (p.z - oz) * e); orb.material.opacity = 0.85 * (1 - u * 0.6); }); });
  }
}
// Akali
function lotusCd() { const g = game; if ((g.L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng – không dùng được chiêu!'); return false; } return !(g.L.stunT > 0 || g.L.freezeT > 0 || g.L.rootT > 0 || g.L.chargeT > 0 || g.L.rush); }
function lotusMove(yaw, len, T) { const L = game.L, l = S.lineLen(game.map, L.x, L.z, yaw, len); L.dashT = T; L.dvx = Math.sin(yaw) * l / T; L.dvz = Math.cos(yaw) * l / T; }
function tryLotusFlip(K) {
  const g = game, L = g.L, me = g.me, mk = L.hlMark, t = performance.now() / 1000;
  if (mk && mk.until > t) { // lần 2: lao tới mục tiêu đã đánh dấu
    const o = g.players.get(mk.id) || g.mobs.get(mk.id);
    if (!o || !o.alive || !lotusCd()) return;
    const dx = o.x - L.x, dz = o.z - L.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz);
    L.hlMark = null; L.yaw = me.yaw = yaw; sendState(true); send({ t: 'spc', y: +yaw.toFixed(3) }); lotusMove(yaw, Math.max(0, d - 1), 0.18); updateHud(); return;
  }
  if ((L.cCd || 0) > 0 || !lotusCd()) return;
  const yaw = camYaw; L.cCd = g.demo ? 1.5 : K.cd; L.yaw = me.yaw = yaw; L.aimT = 1; L.blocking = false; me.flags &= ~C.F_BLOCK; sendState(true); send({ t: 'spc', y: +yaw.toFixed(3) });
  lotusMove(yaw + Math.PI, K.back, 0.28); if (L.grounded && !L.veh) { L.vy = 7; L.grounded = false; } updateHud();
}
function tryTwinDash(K) {
  const g = game, L = g.L, me = g.me, t = performance.now() / 1000, w = L.hlZ, second = !!(w && w.until > t);
  if (second ? t < w.from : (L.zCd || 0) > 0) return;
  if (!lotusCd()) return;
  if (second) { // lần 2: lướt chém chí mạng theo hướng nhìn
    const yaw = camYaw; L.hlZ = null;
    L.yaw = me.yaw = yaw; L.aimT = 1; L.blocking = false; me.flags &= ~C.F_BLOCK; sendState(true); send({ t: 'z', y: +yaw.toFixed(3) });
    lotusMove(yaw, K.len2, K.time2 / 1000); updateHud(); return;
  }
  const o = rushTarget({ range: K.range, leap: 1 }); // lần 1: chọn mục tiêu rồi lộn nhào qua người nó
  if (!o) { toast('🎯 Không có kẻ địch trong ' + K.range + ' m'); return; }
  const dx = o.x - L.x, dz = o.z - L.z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
  L.zCd = g.demo ? 2 : K.cd; L.hlZ = { from: t + K.gap / 1000, until: t + K.window / 1000 };
  L.yaw = me.yaw = yaw; L.aimT = 1; L.blocking = false; me.flags &= ~C.F_BLOCK; sendState(true); send({ t: 'z', y: +yaw.toFixed(3), tg: o.id });
  lotusMove(yaw, d + K.over, K.time / 1000); if (!L.veh) { L.vy = 6.5; L.grounded = false; }
  me.fighter.playAnim('flip', K.time / 1000 + 0.2); updateHud();
}
function petal(x, y, z, yaw, len, dur, c) { // một cánh sen sắt bay thẳng
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 4), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = Math.PI / 2; m.scale.set(1.3, 1, 0.3);
  const pv = new THREE.Group(); pv.position.set(x, y, z); pv.rotation.y = yaw; pv.add(m);
  addFx(pv, dur, (u) => { m.position.z = 0.4 + len * u; m.rotation.y += 0.6; });
}
// Akali Q: ném chùm kunai cắm phập xuống đất – đất nứt toác, bụi đá văng
function kunaiDrop(sx, sy, sz, tx, tz, T, K, big) {
  const ku = new THREE.Group(), blade = M(G.cone(0.07, 0.42, 4), '#dfe4ee', { outline: true }), grip = M(G.cyl(0.025, 0.025, 0.2, 6), '#2a2420', {}), ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 10), bmat('#9aa0aa'));
  blade.scale.z = 0.4; blade.position.y = 0.3; ring.position.y = -0.13; ku.add(blade, grip, ring); ku.scale.setScalar(big ? 1.7 : 1.3);
  const from = new THREE.Vector3(sx, sy, sz), to = new THREE.Vector3(tx, -0.12, tz), UP = new THREE.Vector3(0, 1, 0), prev = new THREE.Vector3(), dir = new THREE.Vector3();
  ku.position.copy(from); ku.quaternion.setFromUnitVectors(UP, dir.copy(to).sub(from).normalize());
  addFx(ku, T + 1.3, (u) => {
    const t = u * (T + 1.3);
    if (t < T) { const k = t / T; prev.copy(ku.position); ku.position.lerpVectors(from, to, k); ku.position.y += Math.sin(k * Math.PI) * 1.1; dir.copy(ku.position).sub(prev); if (dir.lengthSq() > 1e-6) ku.quaternion.setFromUnitVectors(UP, dir.normalize()); }
    else { ku.position.copy(to); if (t > T + 1.0) ku.position.y -= (t - T - 1.0) * 1.5; } // cắm phập rồi chìm dần
  });
  later(T, () => {
    if (!game) return;
    groundCracks(tx, tz, Math.random() * 6.28, big ? 2.6 : 1.5); groundCracks(tx, tz, Math.random() * 6.28, big ? 2.2 : 1.2); if (big) groundCracks(tx, tz, Math.random() * 6.28, 2.4);
    burst(tx, 0.2, tz, '#b09a78', big ? 20 : 10, 5, 0.5, 0.16, 7); burst(tx, 0.3, tz, '#ffffff', 6, 4, 0.25, 0.08, 0); groundRing(tx, 0, tz, K.c, big ? 1.7 : 1.0, 0.35);
    if (big) { rockSmash(tx, tz, { rad: 1.4 }); if (Math.hypot(tx - game.L.x, tz - game.L.z) < 40) { sfx.smash(); game.shake = Math.max(game.shake, 0.25); } }
  });
}
function fanFx(m, p, K) {
  const n = 5, mid = (n - 1) / 2;
  p.fighter.playAnim('throw', 0.35);
  for (let i = 0; i < n; i++) {
    const a = m.yaw + (i - mid) * (K.arc * DEG) / (n - 1), d = K.len * (i === mid ? 0.72 : 0.62 + Math.random() * 0.3);
    kunaiDrop(m.x, m.y + 1.4, m.z, m.x + Math.sin(a) * d, m.z + Math.cos(a) * d, 0.18 + Math.abs(i - mid) * 0.02, K, i === mid);
  }
  for (const off of [-0.25, 0, 0.25]) later(0.2, () => { if (game) groundCracks(m.x + Math.sin(m.yaw) * 1.2, m.z + Math.cos(m.yaw) * 1.2, m.yaw + off, K.len * 0.75); });
  if (Math.hypot(m.x - game.L.x, m.z - game.L.z) < 40) sfx.swing();
}
function lotusSmokeFx(m, p, K) {
  const g = game, dur = m.d || K.dur, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#b48cc8', transparent: true, opacity: 0.22, depthWrite: false });
  for (let i = 0; i < 18; i++) { const a = i * 2.4, d = K.rad * Math.sqrt((i + 0.5) / 18) * 0.9, s = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat); s.position.set(Math.sin(a) * d, 0.5 + (i % 3) * 0.35, Math.cos(a) * d); s.scale.setScalar(0.8 + (i % 4) * 0.18); grp.add(s); }
  grp.position.set(m.x, m.y, m.z); p.fighter.playAnim('smash', 0.4); groundRing(m.x, m.y, m.z, K.c, K.rad, 0.6);
  let last = performance.now() / 1000;
  addFx(grp, dur, (u) => {
    const t = performance.now() / 1000, dt = Math.min(0.05, t - last); last = t;
    grp.rotation.y += dt * 0.35; mat.opacity = 0.22 * Math.min(1, u * 10, (1 - u) * 5);
    if (p === g.me && p.alive && Math.hypot(g.L.x - m.x, g.L.z - m.z) <= K.rad) { g.L.invisT = Math.max(g.L.invisT, 0.2); g.L.buffT = Math.max(g.L.buffT, 0.2); g.L.buffK = K; }
  });
  if (near) { spName(m.x, m.y + 2.9, m.z, K); noise(0.5, 0.15, 500); }
}
function lotusFlipFx(m, p, K) {
  const g = game;
  p.fighter.playAnim('throw', 0.4); petal(m.x, m.y + 1.3, m.z, m.yaw, K.len, 0.22, K.c); burst(m.x, m.y + 0.4, m.z, K.c, 14, 4, 0.4, 0.12, 3);
  if (p === g.me) g.L.hlMark = m.tg ? { id: m.tg, until: performance.now() / 1000 + m.d } : null;
  if (m.tg) {
    const o = g.players.get(m.tg) || g.mobs.get(m.tg);
    if (o) akaliMarkIcon(p, o, m.d, K.c);
    if (p === g.me) toast('🪷 Đã đánh dấu – bấm C lần nữa để lao tới!');
  }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) { spName(m.x, m.y + 2.9, m.z, K); sfx.dash(); }
}
// dấu ấn trên đầu mục tiêu trúng C: vòng xoay + kunai chĩa xuống + viên ngọc nhấp nháy
function akaliMarkIcon(p, o, d, c) {
  if (p.hlMarkFx) p.hlMarkFx.done = true;
  const st = p.hlMarkFx = { done: false }, grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthTest: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 28), mat), ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false }));
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), mat), kun = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 4), new THREE.MeshBasicMaterial({ color: '#dfe4ee', depthTest: false }));
  kun.rotation.x = Math.PI; kun.position.y = -0.38; kun.scale.z = 0.4; grp.add(ring, ring2, gem, kun); grp.renderOrder = 10;
  addFx(grp, d, (u) => {
    if (st.done || !o.alive) { grp.visible = false; return; }
    const t = u * d; grp.visible = true; grp.position.set(o.x, o.y + 3.2 + Math.sin(t * 5) * 0.08, o.z);
    ring.rotation.set(Math.PI / 2, 0, t * 4); ring2.rotation.set(Math.PI / 2 + 0.3, t * 3, 0); gem.rotation.y = t * 5; gem.scale.setScalar(1 + Math.sin(t * 12) * 0.15); mat.opacity = 0.7 + Math.sin(t * 10) * 0.25;
  });
}
// nội tại Akali: chiêu trúng → liềm kama xoay tròn quanh mục tiêu chém nhát chí mạng
function akaliSpinFx(m) {
  const g = game, p = g.players.get(m.id); if (p && p.fighter) p.fighter.playAnim('chainspin', 0.3);
  const kama = buildWeapon('thietphien'), inn = kama.userData.inner; inn.rotation.set(0, 0, Math.PI / 2); inn.position.set(0, 0, 0); kama.scale.setScalar(1.6);
  const pv = new THREE.Group(); pv.add(kama); kama.position.x = 0.9; pv.position.set(m.x, m.y + 1.1, m.z);
  addFx(pv, 0.32, (u) => { const o = ent(m.tg); if (o) pv.position.set(o.x, o.y + 1.1, o.z); pv.rotation.y = u * Math.PI * 4; kama.rotation.z = u * 8; pv.scale.setScalar(1 - u * 0.3); });
  for (let i = 0; i < 3; i++) later(0.07 * i, () => { if (game) crescent(m.x, m.y, m.z, i * 2.1, i === 1 ? '#ffffff' : '#7ad870', 1.5, 220, (i - 1) * 0.4, 0.22, 1.1); });
  later(0.23, () => { if (!game) return; burst(m.x, m.y + 1.2, m.z, '#ffffff', 10, 6, 0.3, 0.12, 0); burst(m.x, m.y + 1.2, m.z, '#5ed06a', 12, 5, 0.4, 0.13, 2); if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 40) sfx.swing(); });
}
function lotusLeapFx(m, p, K) {
  if (p.hlMarkFx) p.hlMarkFx.done = true;
  p.fighter.playAnim('dashslash', 0.4);
  for (let i = 0; i <= 6; i++) burst(m.x + (m.tx - m.x) * i / 6, m.y + 1.1, m.z + (m.tz - m.z) * i / 6, i % 2 ? '#ffffff' : K.c, 4, 2, 0.35, 0.11, 0);
  later(0.18, () => { if (!game) return; for (const a of [0.7, -0.7]) crescent(m.tx, m.ty, m.tz, p.yaw, K.c, 1.8, 200, a, 0.28, 1.1); if (Math.hypot(m.tx - game.L.x, m.tz - game.L.z) < 40) sfx.smash(); });
}
function twinDashFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw);
  if (m.n === 2) { // lần 2: lướt chém chí mạng
    const T = K.time2 / 1000;
    p.fighter.playAnim('dashslash', T + 0.2);
    lineWarn(m.x, m.z, m.yaw, m.len, K.w * 2, K.c, T + 0.12);
    for (let i = 0; i <= 10; i++) later((T * i) / 10, () => { if (game) burst(m.x + sx * m.len * i / 10, m.y + 1.1, m.z + sz * m.len * i / 10, i % 2 ? '#ffffff' : K.c, 4, 3, 0.4, 0.12, 0); });
    later(T * 0.6, () => { if (!game) return; const ex = m.x + sx * m.len, ez = m.z + sz * m.len; for (const a of [0.8, -0.8]) crescent(ex, m.y, ez, m.yaw, a > 0 ? '#ffffff' : K.c, 2.8, 190, a, 0.3, 1.1); burst(ex, m.y + 1.2, ez, '#ffffff', 16, 7, 0.4, 0.13, 0); if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.4); } });
    if (near) { spName(m.x, m.y + 2.9, m.z, { name: K.name + ' – Kết liễu', icon: '💥', c: K.c, ui: K.ui }); sfx.dash(); }
    return;
  }
  // lần 1: lộn nhào qua đầu mục tiêu, chém trúng thì choáng
  const T = K.time / 1000, o = m.tg ? ent(m.tg) : null;
  if (p !== g.me) p.fighter.playAnim('flip', T + 0.2);
  for (let i = 0; i <= 12; i++) later((T * i) / 12, () => { if (!game) return; const u = i / 12; burst(m.x + sx * m.len * u, m.y + 1.0 + Math.sin(u * Math.PI) * 2.0, m.z + sz * m.len * u, i % 2 ? '#ffffff' : K.c, 4, 2, 0.4, 0.12, 0); });
  later(T * 0.5, () => {
    if (!game) return; const tx = o ? o.x : m.x + sx * m.len * 0.6, tz = o ? o.z : m.z + sz * m.len * 0.6, ty = o ? o.y : m.y;
    for (const a of [1.2, -1.2]) crescent(tx, ty, tz, m.yaw, a > 0 ? '#ffffff' : K.c, 2.2, 200, a, 0.3, 1.3);
    burst(tx, ty + 1.3, tz, K.c, 18, 6, 0.4, 0.13, 0); burst(tx, ty + 2.2, tz, '#ffe680', 10, 3, 0.5, 0.1, 0);
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.3); }
  });
  if (near) { spName(m.x, m.y + 2.9, m.z, K); sfx.dash(); if (p === g.me) toast('⚔️ Sau 1 giây bấm Z lần nữa: lướt chém chí mạng'); }
}
// Tryndamere Q: kiếm toả hắc khí – sức mạnh đen tối bao quanh lưỡi kiếm trong m.d giây
function empowerFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45, dur = m.d || K.dur, end = performance.now() / 1000 + dur, tok = p.empTok = (p.empTok || 0) + 1;
  p.fighter.playAnim('smash', 0.4); groundRing(m.x, m.y, m.z, K.c, 2.4, 0.6); burst(m.x, m.y + 1.3, m.z, '#120818', 30, 5, 0.8, 0.2, -1.5); burst(m.x, m.y + 1.3, m.z, K.c, 20, 5, 0.6, 0.14, -1);
  const inn = p.fighter.wobj && (p.fighter.wobj.userData.inner || p.fighter.wobj), mat = addMat(K.c, 0.55), mat2 = new THREE.MeshBasicMaterial({ color: '#0a0410', transparent: true, opacity: 0.5, depthWrite: false });
  const au = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 0.16), mat), au2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.7, 0.22), mat2); au.position.set(0.1, 0.95, 0); au2.position.copy(au.position);
  if (inn) inn.add(au, au2);
  const v = new THREE.Vector3();
  addFx(new THREE.Group(), dur, (u) => {
    const on = p.empTok === tok && p.alive && performance.now() / 1000 < end; au.visible = au2.visible = on; if (!on || !inn) return;
    const t = u * dur; mat.opacity = 0.4 + Math.sin(t * 14) * 0.2; mat2.opacity = 0.35 + Math.sin(t * 9) * 0.15;
    for (let i = 0; i < 2; i++) { inn.localToWorld(v.set(0.1 + (Math.random() - 0.5) * 0.3, 0.3 + Math.random() * 1.4, 0)); burst(v.x, v.y, v.z, Math.random() < 0.65 ? '#120818' : K.c, 1, 0.8, 0.5, 0.16, -3); }
  });
  later(dur + 0.05, () => { if (au.parent) au.parent.remove(au, au2); });
  if (near) { spName(m.x, m.y + 2.9, m.z, K); tone(90, 0.6, 'sawtooth', 0.12, 160); }
}
// E: ngửa mặt lên trời gầm vang – sóng âm dội ra, đất rung
function tryndRoarFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, d = K.delay / 1000;
  p.fighter.playAnim('roarup', 0.9); if (near) { spName(m.x, m.y + 3.2, m.z, K); sfx.roar(); noise(0.7, 0.25, 220); }
  warnDisk(m.x, m.z, K.rad, d, K.c);
  for (let i = 0; i < 4; i++) later(d * 0.6 + i * 0.12, () => {
    if (!game) return; groundRing(p.x, p.y, p.z, i % 2 ? '#ffffff' : K.c, K.rad * (0.6 + i * 0.25), 0.5);
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : K.c, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }), ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 32), mat);
    ring.position.set(p.x, p.y + 2.5, p.z); ring.rotation.x = Math.PI / 2; addFx(ring, 0.5, (u) => { ring.scale.setScalar(1 + u * 4); ring.position.y = p.y + 2.5 + u * 1.5; mat.opacity = 0.45 * (1 - u); });
  });
  later(d, () => { if (!game) return; burst(m.x, m.y + 0.2, m.z, '#b09a78', 24, 7, 0.6, 0.18, 6); if (near) g.shake = Math.max(g.shake, 0.4); });
}
// C Xoáy kiếm: xoay chém 3 vòng dọc đường lướt
function spinDashFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), T = (m.d || K.time) / 1000, NR = K.rounds || 1, N = 4 * NR;
  p.fighter.playAnim(NR > 1 ? 'spin3' : 'chainspin', T + 0.1);
  for (let i = 0; i <= N; i++) later((T * i) / N, () => {
    if (!game) return;
    const x = m.x + sx * m.len * i / N, z = m.z + sz * m.len * i / N;
    crescent(x, m.y, z, i * (Math.PI / 2), i % 2 ? '#ffffff' : K.c, K.rad, 230, (i % 2 ? 0.15 : -0.15), 0.25, 1.0);
    burst(x, m.y + 0.3, z, '#9ab0c0', 4, 3, 0.4, 0.14, 5);
    if (near && i % 4 === 0) sfx.swing();
  });
  if (near) spName(m.x, m.y + 2.9, m.z, K);
}
// Z Bất tử cuồng nộ: người toả khí tức đỏ rực trong m.d giây
function undyingFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, dur = m.d || K.dur, end = performance.now() / 1000 + dur;
  p.fighter.playAnim('roarup', 0.8);
  for (let i = 0; i < 3; i++) later(i * 0.18, () => { if (!game) return; groundRing(p.x, p.y, p.z, i % 2 ? '#ff8a6a' : K.c, 2.5 + i * 1.2, 0.5); if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.25); } });
  burst(m.x, m.y + 1.2, m.z, K.c, 40, 7, 0.8, 0.18, -2);
  const mk = (r0, r1, h, op) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 18, 1, true), new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  const grp = new THREE.Group(), a1 = mk(0.55, 0.85, 2.5, 0.25), a2 = mk(0.3, 0.7, 3.2, 0.18); grp.add(a1, a2);
  addFx(grp, dur, () => {
    const on = p.alive && performance.now() / 1000 < end; grp.visible = on; if (!on) return;
    const t = performance.now() / 1000; grp.position.set(p.x, p.y + 1.25, p.z); a1.rotation.y += 0.08; a2.rotation.y -= 0.12;
    a1.material.opacity = 0.2 + Math.sin(t * 11) * 0.08; a2.material.opacity = 0.14 + Math.sin(t * 7) * 0.06; a2.scale.y = 1 + Math.sin(t * 9) * 0.1;
    for (let i = 0; i < 2; i++) burst(p.x + (Math.random() - 0.5) * 1.0, p.y + Math.random() * 2.0, p.z + (Math.random() - 0.5) * 1.0, Math.random() < 0.7 ? K.c : '#ffb090', 1, 1.2, 0.5, 0.14, -5);
  });
  if (near) { spName(m.x, m.y + 3.1, m.z, K); sfx.roar(); }
}
// Z Phong ấn số mệnh: lướt chém, dồn mục tiêu lại rồi hất tung
function tryFateSealed(K) {
  const g = game, L = g.L, me = g.me;
  if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return;
  const yaw = camYaw; L.zCd = g.demo ? 2 : K.cd; L.yaw = me.yaw = yaw; L.aimT = 1; L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  sendState(true); send({ t: 'z', y: +yaw.toFixed(3) });
  const len = S.lineLen(g.map, L.x, L.z, yaw, K.len), T = K.time / 1000; L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T;
  updateHud();
}
function fateSealedFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  if (m.hit) {
    groundRing(m.x, m.y, m.z, K.c, 3, 0.6); burst(m.x, m.y + 1.5, m.z, K.c, 30, 7, 0.6, 0.16, 4);
    if (m.n) { burst(m.x, m.y + 1.5, m.z, '#ffffff', 16, 5, 0.4, 0.12, 0); if (near) { g.shake = Math.max(g.shake, 0.4); sfx.smash(); } }
    return;
  }
  p.fighter.playAnim('dashslash', 0.45);
  lineWarn(m.x, m.z, m.yaw, m.len, K.w * 2, K.c, K.time / 1000 + 0.15);
  const sx = Math.sin(m.yaw), sz = Math.cos(m.yaw);
  for (let i = 0; i <= 10; i++) later((K.time / 1000) * (i / 10), () => { if (game) burst(m.x + sx * m.len * i / 10, m.y + 1.1, m.z + sz * m.len * i / 10, i % 2 ? '#ff3a4a' : '#4ab8ff', 4, 3, 0.4, 0.12, 0); });
  later(K.time / 1000, () => { if (game) crescent(m.x + sx * m.len, m.y, m.z + sz * m.len, m.yaw + Math.PI, K.c, 3, 160, 0.3, 0.3); });
  if (near) { spName(m.x, m.y + 2.9, m.z, K); sfx.dash(); }
}
function zedShadowMsg(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  const now = performance.now() / 1000;
  if (m.sw) { // đổi chỗ: Zed tới chỗ dư ảnh, dư ảnh về chỗ cũ của Zed
    const sh = zedShadowOf(p); if (!sh) return;
    blinkFx(sh.x, sh.y, sh.z); blinkFx(m.x, m.y, m.z);
    if (p !== g.me) { p.x = p.tx = sh.x; p.z = p.tz = sh.z; }
    Object.assign(sh, { x: m.x, y: m.y, z: m.z, swapped: 1 });
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 40) sfx.blink();
    return;
  }
  if (p.zsh) p.zsh.end = 0; // thay dư ảnh cũ
  const f = new Fighter(p.profile), body = new THREE.MeshBasicMaterial({ color: '#2a0838', transparent: true, opacity: 0.5, depthWrite: false }), rim = new THREE.MeshBasicMaterial({ color: '#ff1a2a', side: THREE.BackSide, transparent: true, opacity: 0.75, depthWrite: false });
  f.group.traverse((o) => { if (o.isMesh) { o.material = o.material && o.material.side === THREE.BackSide ? rim : body; o.castShadow = false; } });
  f.group.scale.setScalar(1.06);
  const eyeM = new THREE.MeshBasicMaterial({ color: '#ff2030' }); // hai mắt đỏ rực
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeM); e.scale.set(1.4, 0.6, 0.6); e.position.set(s * 0.095, 0.02, 0.262); f.headC.add(e); }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: '#12001a', transparent: true, opacity: 0.6, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.04; f.group.add(pool); // vũng bóng tối dưới chân
  const sh = { f, x: m.x, y: m.y, z: m.z, yaw: m.yaw, end: now + m.d, swapped: 0 };
  p.zsh = sh; f.group.position.set(m.x, m.y, m.z); f.group.rotation.y = m.yaw;
  blinkFx(m.x, m.y, m.z); burst(m.x, m.y + 1, m.z, '#ff2a2a', 16, 4, 0.5, 0.12, -1);
  let last = now;
  addFx(f.group, m.d + 0.3, () => {
    const t = performance.now() / 1000, dt = Math.min(0.05, t - last); last = t;
    if (p.zsh !== sh || t > sh.end) { if (!sh.gone) { sh.gone = 1; burst(sh.x, sh.y + 1, sh.z, '#2a1a2a', 18, 3, 0.6, 0.18, -1); } f.group.visible = false; return; }
    const o = p === g.me ? g.L : p; // dư ảnh luôn quay về hướng Zed đang nhìn
    f.group.position.set(sh.x, sh.y, sh.z); f.group.rotation.y = o.yaw; f.update(dt, { speed: 0, grounded: true });
    body.opacity = 0.45 + Math.sin(t * 9) * 0.1; rim.opacity = 0.6 + Math.sin(t * 13) * 0.2; pool.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
    if (Math.random() < 0.7) burst(sh.x + (Math.random() - 0.5) * 0.8, sh.y + Math.random() * 1.9, sh.z + (Math.random() - 0.5) * 0.8, Math.random() < 0.75 ? '#2a0838' : '#ff2a2a', 1, 0.8, 0.6, 0.13, -2);
  });
}
function tryZedShadow(K) {
  const g = game, L = g.L, me = g.me;
  if (L.stunT > 0 || L.freezeT > 0 || L.rootT > 0 || L.rush || L.chargeT > 0) return;
  if ((L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  const sh = zedShadowOf(me);
  if (sh && !sh.swapped) { // đổi chỗ với dư ảnh
    if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
    send({ t: 'sp', r: 1, y: +camYaw.toFixed(3) }); // gửi trước khi đổi vị trí: máy chủ đặt dư ảnh vào chỗ cũ
    blinkFx(L.x, L.y, L.z);
    L.x = sh.x; L.z = sh.z; L.y = S.groundAt(g.map, sh.x, sh.z, sh.y + 0.5); L.vx = L.vz = L.kx = L.kz = L.vy = 0; L.dashT = 0; L.hover = false;
    me.x = L.x; me.z = L.z; blinkFx(L.x, L.y, L.z); sfx.blink(); sendState(true); updateHud(); return;
  }
  if (L.rCd > 0) { toast('⏳ ' + K.name + ' hồi chiêu: ' + L.rCd.toFixed(1) + 's'); return; }
  L.rCd = g.demo ? 1.2 : K.cd; L.yaw = me.yaw = camYaw; L.invisT = 0;
  sendState(true); send({ t: 'sp', r: 1, y: +camYaw.toFixed(3) }); updateHud();
}
function zedSpinFx(m, p, K) {
  const g = game, sh = zedShadowOf(p);
  const spin = (x, y, z, f) => {
    f.playAnim('chainspin', 0.45);
    for (let i = 0; i < 3; i++) later(i * 0.06, () => { if (game) crescent(x, y, z, i * 2.1, i === 1 ? '#ffffff' : K.c, K.rad * (0.85 + i * 0.07), 200, (i - 1) * 0.15, 0.3, 1.0); });
    later(K.delay / 1000, () => { if (game) { groundRing(x, y, z, K.c, K.rad, 0.45); burst(x, y + 1, z, '#1a0a1a', 18, 6, 0.4, 0.14, 0); } });
  };
  spin(m.x, m.y, m.z, p.fighter);
  if (m.sh && sh) spin(sh.x, sh.y, sh.z, sh.f);
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 40) { sfx.swing(); later(0.08, () => sfx.swing()); }
}
function tryZedMark(K) {
  const g = game, L = g.L, me = g.me;
  if (L.stunT > 0 || L.freezeT > 0 || L.rush || L.chargeT > 0) return;
  if ((L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  const o = lsFoe(K.range + 1, camYaw, 1.3);
  if (!o) { toast('🎯 Không có kẻ địch trong ' + K.range + ' m phía trước'); return; }
  L.zCd = g.demo ? 1.2 : K.cd;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK; L.dashT = 0; L.godT = Math.max(L.godT || 0, K.god / 1000);
  // hiện ra ngay sau lưng mục tiêu (phía bên kia so với Zed)
  const dx = o.x - L.x, dz = o.z - L.z, d = Math.hypot(dx, dz) || 1, gap = 1.2 + (o.k === 'boss' ? 1.6 : 0);
  const b = { x: o.x + (dx / d) * gap, z: o.z + (dz / d) * gap }; S.resolveCircles(g.map, b, C.PLAYER_R);
  send({ t: 'z', tg: o.id }); // gửi trước khi dịch chuyển: dư ảnh ở lại chỗ cũ
  afterimage(me, L.x, L.y, L.z, L.yaw, K.c);
  L.x = b.x; L.z = b.z; L.y = S.groundAt(g.map, b.x, b.z, o.y + 0.5); L.vx = L.vz = L.kx = L.kz = L.vy = 0;
  L.yaw = me.yaw = camYaw = Math.atan2(o.x - L.x, o.z - L.z); me.x = L.x; me.z = L.z;
  L.chargeT = 0.35; sendState(true); updateHud();
}
function zedMarkFx(m, p, K) {
  const g = game, o = ent(m.tg), near = Math.hypot((o || m).x - g.L.x, (o || m).z - g.L.z) < 50;
  if (m.pop !== undefined) { // dấu ấn nổ
    if (!o) return;
    boom(o.x, o.y, o.z, 2.2, K.c, 1); burst(o.x, o.y + 1.2, o.z, '#ffffff', 26, 8, 0.5, 0.14, 0); burst(o.x, o.y + 1.2, o.z, K.c, 40, 7, 0.7, 0.16, -1);
    for (let i = 0; i < 3; i++) crescent(o.x, o.y, o.z, i * 1.05, i === 1 ? '#ffffff' : K.c, 1.6, 170, (i - 1) * 0.6, 0.35, 1.2);
    if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.4); }
    return;
  }
  if (near) { spName(m.x, m.y + 3, m.z, K); sfx.blink(); }
  blinkFx(m.x, m.y, m.z);
  if (p !== g.me && o) { const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz) || 1; p.x = p.tx = o.x + (dx / d) * 1.2; p.z = p.tz = o.z + (dz / d) * 1.2; }
  later(0.12, () => { if (game) p.fighter.playAnim('dualslash', 0.35); });
  later(0.26, () => { if (game && o) { crescent(o.x, o.y, o.z, p.yaw, K.c, 1.8, 160, 0.4, 0.25, 1.1); burst(o.x, o.y + 1.2, o.z, K.c, 18, 6, 0.4, 0.12, 0); } });
  if (!o) return;
  // dấu ấn tử thần trên đầu mục tiêu trong 4 giây
  const mk = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#ff1a2a', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 32), mat); mk.add(ring);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 3), mat); const pv = new THREE.Group(); pv.rotation.z = (i / 3) * Math.PI * 2; b.position.y = 0.2; pv.add(b); mk.add(pv); }
  const gr = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 32), mat); gr.rotation.x = -Math.PI / 2;
  addFx(mk, m.d, (u) => { if (!o.alive) { mk.visible = gr.visible = false; return; } mk.position.set(o.x, o.y + (o.k === 'boss' ? 5 : 2.6), o.z); mk.quaternion.copy(g.cam.quaternion); mk.rotateZ(u * 20); mat.opacity = 0.6 + 0.35 * Math.sin(u * m.d * (6 + u * 20)); gr.position.set(o.x, o.y + 0.06, o.z); });
  addFx(gr, m.d, () => {});
}
// ---- Độ Mixi
const cSkill = () => (game && game.me && (SPS[game.me.profile.outfit] || {}).kc) || null;
function tryC() {
  const g = game, L = g.L, K = cSkill(); if (!K || !(syReady() || (K.anyCc && g.me.alive && !g.over && performance.now() >= g.cdEnd))) return; // K.anyCc (Yuta: Phản chuyển thuật thức): dùng được cả khi đang bị choáng / đóng băng để tự giải trừ
  if (K.kind === 'flipmark') { tryLotusFlip(K); return; }
  if ((L.cCd || 0) > 0) return;
  if (heroTryC(K)) return;
  if (K.needTitan && !titanNow(g.me)) { toast('🗿 Cần hoá Titan (phím E) mới dùng được'); return; }
  if (K.kind === 'blinkslash') { tryBlinkC(K); return; }
  if (K.kind === 'spindash') { // Lốc đao: lướt xoay
    if (L.stunT > 0 || L.freezeT > 0 || L.rootT > 0 || L.chargeT > 0 || L.rush) return;
    const yaw = camYaw; L.cCd = g.demo ? 1.5 : K.cd; L.yaw = g.me.yaw = yaw; L.aimT = 1; L.blocking = false; g.me.flags &= ~C.F_BLOCK; sendState(true); send({ t: 'spc', y: +yaw.toFixed(3) });
    const len = S.lineLen(g.map, L.x, L.z, yaw, K.len), T = K.time / 1000; L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T; updateHud(); return;
  }
  if (K.kind === 'tojiblink') { tryTojiBlink(K); return; }
  if (K.kind === 'qinparry') { // Tần Thủy Hoàng: hạ tấn đỡ đòn K.win ms (đứng yên, đỡ trúng thì phản chấn ngay)
    if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return;
    L.cCd = g.demo ? 1.2 : K.cd; L.yaw = g.me.yaw = camYaw; L.chargeT = K.win / 1000; L.blocking = false; g.me.flags &= ~C.F_BLOCK;
    sendState(true); send({ t: 'spc', y: +camYaw.toFixed(3) }); updateHud(); return;
  }
  if (K.kind === 'titanpunch') {
    if (L.chargeT > 0) return;
    L.cCd = g.demo ? 1.5 : K.cd; L.yaw = g.me.yaw = camYaw; L.aimT = 1; L.chargeT = K.delay / 1000;
    send({ t: 'spc', y: +camYaw.toFixed(3) }); updateHud(); return;
  }
  if (K.kind === 'railine' || K.kind === 'godspeed' || K.kind === 'spiral' || K.kind === 'inferno' || K.kind === 'ekkodash' || K.kind === 'lancedash') {
    if (L.chargeT > 0) return;
    const yaw = camYaw; L.cCd = g.demo ? 2 : K.cd; L.yaw = g.me.yaw = yaw; L.aimT = 1; L.chargeT = K.charge / 1000 + 0.05; L.blocking = false; g.me.flags &= ~C.F_BLOCK;
    send({ t: 'spc', y: +yaw.toFixed(3) }); updateHud();
    later(K.charge / 1000, () => { if (!game || !g.me.alive) return; const inf = K.kind === 'inferno', len = S.lineLen(g.map, L.x, L.z, yaw, inf ? K.leap : K.len), T = (inf ? 250 : K.time) / 1000; L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T; L.chargeT = 0; });
    return;
  }
  if (K.kind === 'flipblast' && L.grounded && !L.veh) { L.vy = Math.sqrt(2 * 24 * K.jump); L.grounded = false; }
  L.cCd = g.demo ? 1.2 : K.cd; L.yaw = g.me.yaw = camYaw; send({ t: 'spc', y: +camYaw.toFixed(3) }); updateHud();
}
// Tanjiro E: thế thủ Tĩnh Thủy Lưu; bấm lần nữa trong lúc thế thủ để phản đòn lướt tới
function tryStance(K, second) {
  const g = game, L = g.L, me = g.me;
  if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return;
  const yaw = camYaw;
  if ((L.stanceT || 0) > 0) {
    L.stanceT = 0; L.rCd = K.cd; L.yaw = me.yaw = yaw; L.aimT = 1; sendState(true); send({ t: 'sp', r: 1, y: +yaw.toFixed(3) });
    const len = S.lineLen(g.map, L.x, L.z, yaw, K.clen), T = 0.2; L.dashT = T; L.dvx = Math.sin(yaw) * len / T; L.dvz = Math.cos(yaw) * len / T; updateHud(); return;
  }
  const cd = second ? L.rCd : L.spCd; if (cd > 0) { toast('⏳ ' + K.name + ' hồi chiêu: ' + cd.toFixed(1) + 's'); return; }
  if (second) L.rCd = K.cd; else L.spCd = K.cd;
  L.yaw = me.yaw = yaw; L.aimT = 1; L.blocking = false; me.flags &= ~C.F_BLOCK; sendState(true);
  send(second ? { t: 'sp', r: 1, y: +yaw.toFixed(3) } : { t: 'sp', y: +yaw.toFixed(3) }); updateHud();
}
// Toji (C): dịch chuyển + chém, K.charges lượt liên tiếp
function tryBlinkC(K) {
  const g = game, L = g.L, me = g.me;
  if ((L.cGap || 0) > 0 || L.stunT > 0 || L.freezeT > 0 || L.rush) return;
  if ((L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  const o = rushTarget(K);
  if (!o) { toast('🎯 Không có mục tiêu trong ' + K.range + ' m – hãy quay mặt về phía đối thủ'); return; }
  if (!(L.cCh > 0)) L.cCh = K.charges;
  L.cCh--; L.cGap = K.gap / 1000; if (L.cCh <= 0) L.cCd = g.demo ? 1.2 : K.cd;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK; L.dashT = 0;
  const b = behindPos(o, 0.9); blinkFx(L.x, L.y, L.z); L.x = b.x; L.z = b.z; L.y = S.groundAt(g.map, b.x, b.z, o.y + 0.5); blinkFx(L.x, L.y, L.z); sfx.blink();
  L.yaw = me.yaw = Math.atan2(o.x - L.x, o.z - L.z); me.x = L.x; me.z = L.z;
  L.rush = { tg: o.id, t: 0, dur: (K.time + (K.hits - 1) * K.every) / 1000, sx: L.x, sy: L.y, sz: L.z, tx: o.x, ty: o.y, tz: o.z, yaw: L.yaw, leap: 0, blink: 1 };
  sendState(true);
  send({ t: 'spc', tg: o.id, y: +L.yaw.toFixed(3) });
  updateHud();
}
// Toji C: dịch chuyển liên tiếp (không chém)
function tryTojiBlink(K) {
  const g = game, L = g.L, me = g.me;
  if ((L.cGap || 0) > 0 || L.stunT > 0 || L.freezeT > 0 || L.rootT > 0 || L.rush) return;
  if ((L.silT || 0) > 0) { toast('🔇 Đang bị câm lặng ' + L.silT.toFixed(1) + 's – không dùng được chiêu!'); return; }
  if (!(L.cCh > 0)) L.cCh = K.charges;
  L.cCh--; L.cGap = K.gap / 1000; if (L.cCh <= 0) L.cCd = g.demo ? 1.2 : K.cd;
  if (L.veh) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  const o = rushTarget(K); let nx, nz, ny;
  if (o) { const b = behindPos(o, 0.9); nx = b.x; nz = b.z; ny = S.groundAt(g.map, nx, nz, o.y + 0.5); }
  else { [nx, nz] = S.blinkDest(g.map, L.x, L.z, camYaw, K.dist); ny = S.groundAt(g.map, nx, nz, L.y + 0.5); }
  afterimage(me, L.x, L.y, L.z, L.yaw, K.c); blinkFx(L.x, L.y, L.z);
  L.x = nx; L.z = nz; L.y = ny; L.vx = L.vz = L.kx = L.kz = 0; L.dashT = 0; L.invisT = 0;
  L.yaw = me.yaw = o ? Math.atan2(o.x - nx, o.z - nz) : camYaw; if (o) camYaw = L.yaw;
  blinkFx(nx, ny, nz); sfx.blink(); me.x = nx; me.z = nz;
  send({ t: 'spc', y: +L.yaw.toFixed(3), x2: +nx.toFixed(2), z2: +nz.toFixed(2) }); sendState(true); updateHud();
}
// Gojo: bành trướng lãnh địa – vòm sao khép lại, giữ nguyên trong lúc kẻ địch bị choáng
function domainSelfFx(m, p, K) {
  const g = game, cx = Number.isFinite(m.x) ? m.x : p.x, cz = Number.isFinite(m.z) ? m.z : p.z, d = K.delay / 1000, hold = K.eff.stun / 1000;
  p.fighter.playAnim('kame', d + 0.5);
  warnDisk(cx, cz, K.rad, d, K.c);
  if (Math.hypot(cx - g.L.x, cz - g.L.z) < K.rad + 30) { sayLine(cx, p.y + 2.9, cz, K.say, K.c); spName(cx, p.y + 4.3, cz, K); tone(70, d + 0.6, 'sine', 0.16, 40); noise(d, 0.08, 300); }
  const mat = new THREE.MeshBasicMaterial({ color: '#05040e', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 60), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05;
  const stars = new THREE.Group(); for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.4; put(stars, new THREE.Mesh(G.sph(0.012, 4, 3), new THREE.MeshBasicMaterial({ color: i % 4 ? '#ffffff' : '#bfe8ff' })), Math.cos(a) * Math.cos(e) * 0.97, Math.sin(e) * 0.97, Math.sin(a) * Math.cos(e) * 0.97); }
  const grpD = new THREE.Group(); grpD.add(dome, rim, stars);
  addFx(grpD, d + hold, (u0) => { const t = u0 * (d + hold), u = Math.min(1, t / d), fade = t > d + hold - 0.8 ? Math.max(0, (d + hold - t) / 0.8) : 1; grpD.position.set(cx, 0, cz); const R = Math.max(0.5, K.rad * u); grpD.scale.set(R, R * 0.8, R); mat.opacity = 0.42 * u * fade; stars.rotation.y = t * 0.6; });
  later(d, () => { if (game) domainFx({ x: cx, z: cz, r: K.rad, c: K.c }); });
}
// Thor: kích hoạt thần sấm (mắt xanh, +50% sát thương) và các loạt sét giáng xuống
function thunderFx(m, p, K) {
  const g = game;
  if (m.bolts) {
    for (const [x, z] of m.bolts) {
      warnDisk(x, z, m.r, m.d, K.c);
      later(m.d, () => { if (!game) return; bolt(x, z, K.c); rockSmash(x, z, { rad: m.r }); groundRing(x, 0.1, z, '#ffffff', m.r * 1.3, 0.4); groundRing(x, 0.1, z, K.c, m.r, 0.6); if (Math.hypot(x - g.L.x, z - g.L.z) < 30) g.shake = Math.max(g.shake, 0.35); });
    }
    return;
  }
  p.powT = p.rageT = K.dur; p.rageCol = '#4ab8ff'; if (p === g.me) { g.L.powT = K.dur; g.L.powA = K.atk; }
  p.fighter.playAnim('raise', 0.9); groundRing(p.x, p.y, p.z, K.c, K.rad, 0.8); groundRing(p.x, p.y, p.z, '#ffffff', 3, 0.5); burst(p.x, p.y + 1.2, p.z, K.c, 30, 7, 0.7, 0.14, -2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; zigzag3(p.x, p.y + 1.2, p.z, p.x + Math.sin(a) * 2.2, p.y + 0.3 + Math.random() * 2, p.z + Math.cos(a) * 2.2, '#9ae0ff', 0.22); }
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { spName(p.x, p.y + 2.9, p.z, K); sfx.roar(); noise(0.4, 0.3, 3000); }
}
// Thor C: tia sét giáng thẳng xuống người, rồi điện chạy khắp thân trong m.d giây (giảm 90% sát thương), mắt sáng xanh
function thorArmorFx(m, p, K) {
  const g = game, f = p.fighter, d = m.d || K.dur, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50;
  bolt(m.x, m.z, K.c); f.playAnim('raise', 0.45);
  groundRing(m.x, m.y, m.z, K.c, 2.6, 0.5); groundRing(m.x, m.y, m.z, '#ffffff', 1.5, 0.35); burst(m.x, m.y + 1.2, m.z, '#dff6ff', 24, 6, 0.5, 0.12, 0);
  if (near) { spName(m.x, m.y + 3.2, m.z, K); tone(180, 0.35, 'sawtooth', 0.07, 600); }
  f.heroEye = { c: '#bfefff', until: g.t + d }; p.tArmEnd = performance.now() / 1000 + d; p.tArmDur = d;
  const mat = addMat(K.c, 0.2), shell = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
  addFx(shell, d, (u) => {
    const t = u * d, on = p.alive && f.group.visible; shell.visible = on; if (!on) return;
    const s = f.buffS || 1, out = Math.min(1, (d - t) / 0.3), r = 0.44 * s;
    shell.position.set(p.x, p.y + 0.95 * s, p.z); shell.scale.set(0.52 * s, 1.02 * s, 0.44 * s); shell.rotation.y = p.yaw || 0;
    mat.opacity = (0.12 + Math.random() * 0.1) * out; // quầng điện nhấp nháy ôm sát người
    if (Math.random() < 0.75) { // tia điện bò trên thân
      const a = Math.random() * 6.28, b = a + (Math.random() - 0.5) * 1.5, y = p.y + (0.1 + Math.random() * 1.75) * s;
      zigzag3(p.x + Math.sin(a) * r, y, p.z + Math.cos(a) * r, p.x + Math.sin(b) * r, y + (Math.random() - 0.5) * 0.7 * s, p.z + Math.cos(b) * r, Math.random() < 0.4 ? '#ffffff' : '#8adcff', 0.14);
    }
    if (Math.random() < 0.25) burst(p.x + (Math.random() - 0.5) * 0.8, p.y + Math.random() * 1.9 * s, p.z + (Math.random() - 0.5) * 0.8, '#bfefff', 1, 1.5, 0.25, 0.06, 0);
  });
}
// lời thoại: chữ trên đầu + đọc bằng giọng tiếng Việt nếu máy có
function sayLine(x, y, z, text, color) {
  dmgText(x, y, z, '💬 ' + text, 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', color);
  const sp = window.speechSynthesis, voice = sp && sp.getVoices().find((v) => /^vi/i.test(v.lang));
  if (voice) { const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; sp.speak(u); }
}
function onMixiCall(m) {
  const g = game, p = g.players.get(m.id), K = p && (SPS[p.profile.outfit] || {}).kc; if (!K) return;
  if (heroCFx(m, p, K)) return;
  if (m.beat !== undefined) { dmgText(p.x, p.y + 3.1, p.z, '🎵 NHỊP ÂM x' + m.beat, 'ammo'); groundRing(p.x, p.y, p.z, '#ff4aa8', 1.5 + m.beat * 0.5, 0.35); return; }
  if (m.k === 'yonew') { yoneSlashFx(m, p, K); return; }
  if (m.k === 'spindash') { spinDashFx(m, p, K); return; }
  if (m.k === 'lotusflip') { lotusFlipFx(m, p, K); return; }
  if (m.k === 'lotusleap') { lotusLeapFx(m, p, K); return; }
  if (m.k === 'counter') { counterStanceFx(m, p, K); return; }
  if (m.k === 'counterhit') { counterHitFx(m, p, K); return; }
  if (m.k === 'yoneshield') { lsShieldFx(m, p, K); yoneSoulDrain(m, p); return; }
  if (m.k === 'spiral') { spiralFx(m, p, K); return; }
  if (m.k === 'inferno') { infernoFx(m, p, K); return; }
  if (m.k === 'breath') { fireBreathFx(m, p, K); return; }
  if (m.k === 'leap') { leapSlashFx(m, p, K); return; }
  if (m.k === 'infzone') { infZoneFx(m, K); return; }
  if (m.k === 'zedspin') { zedSpinFx(m, p, K); return; }
  if (m.k === 'stomp') { stompFx(m, p, K); return; }
  if (m.k === 'tblink') { if (p !== game.me) { afterimage(p, m.x, m.y, m.z, p.yaw, K.c); blinkFx(m.x, m.y, m.z); blinkFx(m.x2, m.y, m.z2); p.x = p.tx = m.x2; p.z = p.tz = m.z2; if (Math.hypot(m.x - game.L.x, m.z - game.L.z) < 30) sfx.blink(); } else if (m.n > 0) dmgText(p.x, p.y + 3, p.z, '👣 còn ' + m.n + ' lần', 'ammo'); return; }
  if (m.k === 'sonic') { sonicBlastFx(m, p, K); return; }
  if (K.kind === 'ackerman') { ackermanFx(p, K); return; }
  if (K.kind === 'godki') { godKiFx(p, K); return; }
  if (m.k === 'flipblast') { flipBlastFx(m, p, K); return; }
  if (m.k === 'fireshot') { fireShotFx(m, p, K); return; }
  if (m.k === 'susasword') { susaSwordFx(m, p, K); return; }
  if (m.k === 'ekkodash') { ekkoDashFx(m, p, K); return; }
  if (m.k === 'lancedash') { lanceDashFx(m, p, K); return; }
  if (m.k === 'zshield') { zeusShieldFx(m, p, K); return; }
  if (m.k === 'hellgate') { hellGateFx(m, p, K); return; }
  if (m.k === 'qinparry') { qinParryFx(m, p, K); return; }
  if (K.kind === 'domain') { domainSelfFx(m, p, K); return; }
  if (m.k === 'tarmor') { thorArmorFx(m, p, K); return; } // Thor C: giáp sấm sét
  if (K.kind === 'blinkslash') { onRush(m, p, K); return; }
  if (K.kind === 'windwall') { windWallFx(m, p, K); return; }
  if (K.kind === 'lsshield') { lsShieldFx(m, p, K); return; }
  if (K.kind === 'hover') { hoverSet(p, !!m.on, K); return; }
  if (K.kind === 'titanpunch') { titanPunchFx(m, p, K); return; }
  if (K.kind === 'railine') { railFx(m, p, K); return; }
  if (K.kind === 'godspeed') { godspeedFx(m, p, K); return; }
  p.fighter.playAnim('scream', 1.2);
  const phone = new THREE.Group(); phone.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.06), bmat('#17161d')), new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.07), bmat(K.c)));
  addFx(phone, 1.4, () => { phone.visible = p.alive; phone.position.set(p.x + Math.cos(p.yaw) * 0.32, p.y + 1.75, p.z - Math.sin(p.yaw) * 0.32); phone.rotation.set(0, p.yaw, 0.3); });
  for (let i = 0; i < 4; i++) later(i * 0.18, () => groundRing(p.x, p.y, p.z, i % 2 ? '#ffffff' : K.c, K.rad, 0.6));
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { sayLine(p.x, p.y + 2.8, p.z, K.say, K.c); tone(900, 0.15, 'square', 0.08, 0); }
}
// Q: chày khổng lồ giáng xuống · E: ném hộp khô gà, bã mía
function mixiSkillFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45;
  if (K.kind === 'club') {
    const piv = new THREE.Group(), part = (r0, r1, h, c, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 18), bmat(c)); o.position.y = y; piv.add(o); };
    part(0.3, 0.26, 2.2, '#8a5a2a', 1.2); part(1.1, 0.35, 4.6, '#c8903c', 4.5); part(1.1, 1.1, 0.3, '#a8742c', 6.9); part(0.42, 0.42, 0.25, '#5a3a1a', 0.05);
    const dx = Math.sin(m.yaw), dz = Math.cos(m.yaw), fall = K.delay / 1000, dur = fall + 0.6;
    piv.position.set(m.lx - dx * 5, 0.5, m.lz - dz * 5); piv.rotation.order = 'YXZ'; piv.rotation.y = m.yaw;
    addFx(piv, dur, (u) => { const k = Math.min(1, (u * dur) / fall); piv.rotation.x = -0.5 + k * k * k * 2.0; });
    warnDisk(m.lx, m.lz, K.rad, fall, K.c);
    later(fall, () => { boom(m.lx, 0.4, m.lz, K.rad, K.c, 1); burst(m.lx, 0.3, m.lz, '#8a6a4a', 36, 9, 0.8, 0.22, 8); if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.6); } });
    if (near) sayLine(m.x, m.y + 2.9, m.z, K.say, K.c);
    return;
  }
  const fly = K.delay / 1000;
  for (const [x, z, kind] of m.pts) {
    const o = new THREE.Group(), add = (geo, c, px, py, rz = 0) => { const q = new THREE.Mesh(geo, bmat(c)); q.position.set(px, py, 0); q.rotation.z = rz; o.add(q); };
    if (kind) for (let i = -2; i <= 2; i++) add(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8), i % 2 ? '#d8c880' : '#a8a050', i * 0.09, (i % 2) * 0.06, i * 0.12); // bã mía
    else { add(new THREE.CylinderGeometry(0.3, 0.26, 0.4, 16), '#e8b060', 0, 0); add(new THREE.CylinderGeometry(0.33, 0.33, 0.09, 16), '#d8202a', 0, 0.24); add(new THREE.CylinderGeometry(0.305, 0.29, 0.16, 16), '#fff2c8', 0, 0); } // hộp khô gà
    o.scale.setScalar(1.3);
    addFx(o, fly, (u) => { o.position.set(m.x + (x - m.x) * u, m.y + 1.5 * (1 - u) + Math.sin(u * Math.PI) * 3 + 0.2, m.z + (z - m.z) * u); o.rotation.set(u * 9, u * 5, 0); });
    warnDisk(x, z, K.rad, fly, K.c);
    later(fly, () => { burst(x, 0.5, z, kind ? '#c8c060' : '#e08030', 20, 6, 0.6, 0.16, 8); if (near) dmgText(x, 1.4, z, kind ? 'Bã mía!' : 'Khô gà!', 'ammo'); });
  }
  if (near) { sfx.swing(); spName(m.x, m.y + 2.9, m.z, K); }
}
// ---- Sylas
const isSylas = () => !!(game && game.me && game.me.profile.outfit === 'sylas');
const syReady = () => { const g = game, L = g.L; return g.me.alive && !g.over && performance.now() >= g.cdEnd && !(L.stunT > 0) && !(L.freezeT > 0) && !L.rush; };
function syKing() {
  const g = game, L = g.L; if (!syReady() || L.wCd > 0) return;
  send({ t: 'syw', y: +camYaw.toFixed(3) });
}
function sySteal() {
  const g = game, L = g.L; if (!syReady() || (!g.stolen && L.tCd > 0)) return;
  send({ t: 'syt', y: +camYaw.toFixed(3) });
}
function syHud() {
  const g = game, L = g.L, on = isSylas();
  const slot = (id, key, icon, name, c, cd, max) => {
    const el = $(id); el.style.display = on ? 'flex' : 'none'; if (!on) return;
    if (el.dataset.k !== name) { el.dataset.k = name; el.innerHTML = `<kbd>${key}</kbd><span>${icon}</span><small>${esc(name)}</small><em></em><i></i>`; el.style.setProperty('--c', c); }
    el.classList.toggle('ready', cd <= 0); el.lastChild.style.height = Math.min(100, (cd / max) * 100) + '%'; el.querySelector('em').textContent = cd > 0 ? Math.ceil(cd) : '';
  };
  const W_ = SPS.sylas.w, T_ = SPS.sylas.t, st = on && g.stolen ? SPS[g.stolen].r : null;
  slot('slw', 'C', W_.icon, W_.name, W_.c, L.wCd || 0, W_.cd);
  slot('slh', 'Z', st ? st.icon : T_.icon, st ? st.name : T_.name, st ? st.c : T_.c, st ? 0 : L.tCd || 0, T_.cd);
}
function onSylasKing(m) {
  const g = game, p = g.players.get(m.id), K = SPS.sylas.w, o = ent(m.tg); if (!p || !o) return;
  if (p === g.me) { const L = g.L; L.wCd = K.cd; L.yaw = m.yaw; L.rush = { tg: m.tg, t: 0, dur: K.time / 1000, sx: L.x, sy: L.y, sz: L.z, tx: o.x, ty: o.y, tz: o.z, yaw: m.yaw, leap: 0 }; }
  p.fighter.playAnim('superpunch', K.time / 1000 + 0.35);
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 45) { spName(p.x, p.y + 3, p.z, K); sfx.dash(); }
  later(K.time / 1000, () => { const t = ent(m.tg); if (!t) return;
    boom(t.x, t.y + 0.5, t.z, 2, K.c, 0); for (let i = 0; i < 5; i++) crescent(t.x, t.y, t.z, m.yaw + (i - 2) * 1.1, i % 2 ? '#ffffff' : K.c, 2.8, 150, (i - 2) * 0.3, 0.4); sfx.smash(); if (p === g.me) g.shake = Math.max(g.shake, 0.5); });
}
function onSylasHeal(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  p.hp = m.hp; burst(p.x, p.y + 1.2, p.z, '#6aff9a', 30, 4, 0.9, 0.15, -3); dmgText(p.x, p.y + 2.4, p.z, '+' + m.h + ' ❤', 'heal'); updateHud();
}
function onSylasSteal(m) {
  const g = game, p = g.players.get(m.id); if (!p) return;
  if (p === g.me) { g.stolen = m.from || null; if (!m.from) g.L.tCd = SPS.sylas.t.cd; updateHud(); }
  if (!m.from) return;
  const o = ent(m.tg); if (!o) return;
  const K = SPS[m.from].r;
  chainFx(() => [p.x, p.y + 1.3, p.z], () => [o.x, o.y + 1.3, o.z], '#c88aff', 0.6, (u) => (u < 0.5 ? u * 2 : (1 - u) * 2));
  burst(o.x, o.y + 1.3, o.z, '#c88aff', 24, 5, 0.7, 0.15, 0);
  later(0.4, () => burst(p.x, p.y + 1.5, p.z, '#c88aff', 24, 4, 0.7, 0.15, -2));
  if (Math.hypot(p.x - g.L.x, p.z - g.L.z) < 50) { dmgText(p.x, p.y + 3.1, p.z, '🫳 Cướp: ' + K.name, 'spn'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', '#c88aff'); sfx.blink(); }
}
// dây xích nối 2 điểm: ext(u) = phần đã vươn ra (0..1)
function chainFx(from, to, color, dur, ext) {
  const grp = new THREE.Group(), links = [], mat = bmat('#9a9a9a'), tip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), bmat('#6e6e6e'));
  const geo = new THREE.TorusGeometry(0.13, 0.038, 6, 10);
  for (let i = 0; i < 112; i++) { const l = new THREE.Mesh(geo, mat); grp.add(l); links.push(l); }
  grp.add(tip);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), d = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  addFx(grp, dur, (u) => {
    A.set(...from()); B.set(...to()); d.copy(B).sub(A);
    const e = Math.max(0, Math.min(1, ext(u))), len = d.length() * e, n = Math.min(112, Math.ceil(len / 0.2)); d.normalize();
    links.forEach((l, i) => { l.visible = i < n; if (i >= n) return; l.position.copy(A).addScaledVector(d, (i + 0.5) * 0.2); l.quaternion.setFromUnitVectors(Z, d); l.rotateZ(i % 2 ? Math.PI / 2 : 0); l.rotateY(Math.PI / 2); });
    tip.position.copy(A).addScaledVector(d, len); tip.rotation.x += 0.3; tip.rotation.y += 0.2;
  });
}
// Q: hai sợi xích giáng xuống rồi nổ ở đầu · E: lướt / phóng xích đu tới
function sylasSkillFx(m, p, K) {
  const g = game, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45;
  if (K.kind === 'chainslam') {
    const ex = m.x + sx * m.len, ez = m.z + sz * m.len;
    for (const s of [-1, 1]) chainFx(() => [p.x + sz * s * 0.5, p.y + 1.6, p.z - sx * s * 0.5], () => [ex + sz * s * 0.25, 0.3, ez - sx * s * 0.25], K.c, 0.75, (u) => u * 2.8);
    lineWarn(m.x, m.z, m.yaw, m.len, K.wide * 2, K.c, K.delay / 1000);
    later(K.delay / 1000, () => { for (let d = 1.5; d <= m.len; d += 1.5) burst(m.x + sx * d, 0.4, m.z + sz * d, '#bfeaff', 8, 5, 0.4, 0.15, 4); if (near) { sfx.smash(); g.shake = Math.max(g.shake, 0.35); } });
    later(K.delay / 1000 + 0.45, () => { boom(ex, 0.8, ez, K.endR, K.c, 1); for (let i = 0; i < 3; i++) groundRing(ex, 0, ez, i % 2 ? '#ffffff' : K.c, K.endR - i, 0.5); });
    return;
  }
  if (m.step === 1) {
    if (p === g.me) { const L = g.L; L.dashT = 0.24; L.dvx = sx * (m.len / 0.24); L.dvz = sz * (m.len / 0.24); L.rCd = 0.35; L.syWin = K.window; }
    for (let i = 0; i < 6; i++) later(i * 0.04, () => burst(p.x, p.y + 0.9, p.z, K.c, 7, 2, 0.4, 0.14, 0));
    if (near) sfx.dash();
    return;
  }
  const fly = m.ms / 1000, o = m.tg ? ent(m.tg) : null;
  if (p === g.me) { g.L.rCd = K.cd; g.L.syWin = 0; }
  const end = () => (o && o.alive ? [o.x, o.y + 1.2, o.z] : [m.x + sx * m.len, 1.2, m.z + sz * m.len]);
  chainFx(() => [p.x, p.y + 1.4, p.z], end, K.c, fly + 0.3, (u) => (u * (fly + 0.3)) / Math.max(0.05, fly));
  if (near) sfx.swing();
  if (o) later(fly, () => {
    p.fighter.playAnim('jumpkick', 0.4); burst(o.x, o.y + 1.2, o.z, '#ffffff', 16, 6, 0.4, 0.15, 0);
    if (p === g.me && o.alive) { const L = g.L; L.rush = { tg: o.id, t: 0, dur: 0.22, sx: L.x, sy: L.y, sz: L.z, tx: o.x, ty: o.y, tz: o.z, yaw: m.yaw, leap: 1.2 }; }
  });
}
// chiêu cướp được: phần tự di chuyển / tự cường hoá vốn chạy lúc bấm phím nên làm ở đây
function stolenCast(m, K) {
  const g = game, L = g.L;
  if (K.kind === 'buff' && !K.stack) { L.buffT = K.dur; L.buffK = K; }
  if (K.god) L.godT = K.god / 1000;
  if (K.charge) L.chargeT = K.charge / 1000 + 0.05;
  L.yaw = g.me.yaw = m.yaw;
  if (K.spin) startSpin(K, m.yaw);
  else if (K.kind === 'dash') { const go = () => { const len = S.lineLen(g.map, L.x, L.z, m.yaw, K.len), T = (K.time || 240) / 1000; L.dashT = T; L.dvx = Math.sin(m.yaw) * len / T; L.dvz = Math.cos(m.yaw) * len / T; }; if (K.charge) later(K.charge / 1000, go); else go(); }
  if (K.kind === 'rush') { const o = ent(m.tg); if (o) L.rush = { tg: o.id, t: 0, dur: K.time / 1000, sx: L.x, sy: L.y, sz: L.z, tx: o.x, ty: o.y, tz: o.z, yaw: m.yaw, leap: K.leap || 0 }; }
}
function trySpecial(second) {
  const g = game, L = g.L, me = g.me; if (!me || !me.alive || g.over || performance.now() < g.cdEnd) return;
  const base = SPS[me.profile.outfit], K = second ? base && base.r : base;
  if (K && K.kind === 'rush') { tryRush(!!second); return; }
  if (heroTrySp(K, !!second)) return; // Jin-Woo Q: Ảnh Bộ (dịch chuyển ra sau lưng mục tiêu)
  if (K && K.kind === 'blink') { tryBlinkSp(K, !!second); return; }
  if (K && K.kind === 'stance') { tryStance(K, !!second); return; }
  if (K && K.kind === 'zedshadow') { tryZedShadow(K); return; }
  if (K && K.kind === 'soul') { trySoul(K); return; }
  if (K && K.kind === 'murad') { // cần kẻ địch trong vùng
    const L0 = g.L, any = [...g.players.values(), ...g.mobs.values()].some((o) => o.alive && o !== me && !isAlly(o) && !(o.mob && o.owner === net.id) && !(!o.mob && (o.flags & C.F_INVIS)) && Math.hypot(o.x - L0.x, o.z - L0.z) < K.rad);
    if (!any && !((second ? L0.rCd : L0.spCd) > 0)) { toast('🌩️ Không có kẻ địch trong ' + K.rad + ' m'); return; }
  }
  if (titanNow(me) && K && K.titan) { // bấm E lần nữa: chui ra khỏi gáy Titan
    if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0) return;
    L.yaw = me.yaw = camYaw; send({ t: 'sp', r: 1, y: +camYaw.toFixed(3) }); return;
  }
  if (titanNow(me) && K && K.kind === 'odmfly') { toast('🗿 Đang là Titan – không dùng được bộ cơ động'); return; }
  if (K && K.kind === 'odmfly') { tryFly(K, !!second); return; }
  if (K && K.kind === 'sonic' && L.lsMark) { if (performance.now() < L.lsMark.until) { tryResonate(K); return; } L.lsMark = null; }
  if (!K) { toast('👕 Trang phục này không có chiêu đặc biệt – hãy chọn trang phục cosplay.'); return; }
  const eq = !second && K.eqWin && performance.now() < (L.eqUntil || 0); // Yasuo: Q ngay sau E → xoay vòng, bỏ qua hồi chiêu
  const cd = second ? L.rCd : L.spCd;
  if (cd > 0 && !eq) { toast('⏳ ' + K.name + ' hồi chiêu: ' + cd.toFixed(1) + 's'); return; }
  if (K.charges && (L.blinkGap || 0) > 0) return; // chiêu nhiều lượt (Người Nhện đu tơ): giãn cách giữa 2 lượt
  if (L.stunT > 0 || L.freezeT > 0 || L.chargeT > 0 || L.rush) return;
  if (eq) L.eqUntil = 0;
  else if (second && K.stackQ) L.eqUntil = performance.now() + base.eqWin;
  let fz = null; // Cuồng loạn (Toji): tự quay về kẻ địch gần hướng nhìn nhất, lướt dừng ngay trước nó
  if (K.frenzy || K.stopAt || K.kind === 'stardash' || K.kind === 'smashkick') { // Toji Cuồng loạn · Châu Tinh Trì Q/E · Jotaro E: lướt tới đúng mục tiêu rồi dừng
    let bd = Infinity, bs = Infinity, small = null;
    for (const o of [...g.players.values(), ...g.mobs.values()]) {
      if (!o.alive || o === me || isAlly(o) || (o.mob && o.owner === net.id) || (!o.mob && (o.flags & C.F_INVIS)) || o.invisT > 0) continue;
      const d = Math.hypot(o.x - L.x, o.z - L.z); let da = Math.atan2(o.x - L.x, o.z - L.z) - camYaw; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      if (d >= K.len + 1.5 || da >= 0.9) continue;
      if (K.pass && o.mob && o.k !== 'boss' && o.k !== 'titan') { if (d < bs) { bs = d; small = o; } } // K.pass: ưu tiên người chơi / boss, quái nhỏ chỉ khi không còn ai
      else if (d < bd) { bd = d; fz = o; }
    }
    if (!fz) fz = small;
    if (fz) camYaw = Math.atan2(fz.x - L.x, fz.z - L.z);
  }
  let castYaw = camYaw; if (K.side) { L.zSide = L.zSide === 1 ? -1 : 1; castYaw = camYaw + 0.9 * L.zSide; } // Zenitsu: lướt né chéo, đổi bên mỗi lần
  if (K.charges) { const ck = second ? 'rCh' : 'spCh'; if (!(L[ck] > 0)) L[ck] = K.charges; L[ck]--; L.blinkGap = (K.gap || 0) / 1000; if (L[ck] <= 0) { if (second) L.rCd = K.cd; else L.spCd = heroQcd(K.cd); } } // K.charges lượt liên tiếp rồi mới hồi chiêu
  else if (second) L.rCd = K.cd; else L.spCd = heroQcd(K.cd);
  L.yaw = me.yaw = camYaw; L.aimT = 1; L.invisT = 0; L.blocking = false; me.flags &= ~C.F_BLOCK;
  if (L.veh && (K.kind === 'dash' || K.kind === 'buff')) { const vv = g.veh.get(L.veh); if (vv) vv.rider = 0; L.veh = 0; me.veh = 0; }
  sendState(true);
  send(second ? { t: 'sp', r: 1, y: +castYaw.toFixed(3) } : { t: 'sp', y: +castYaw.toFixed(3), ...(K.kind === 'hammer' ? { pw: +(hammerPw == null ? 0.6 : hammerPw).toFixed(2) } : {}) });
  if (K.charge) L.chargeT = K.charge / 1000 + 0.05;
  if (K.jump && L.grounded && !L.veh) { L.vy = K.jump; L.grounded = false; } // Anh Hoàng: bật nhảy rồi đập cầu
  if (K.kind === 'beam') L.aimT = K.charge / 1000 + 0.6;
  if (K.kind === 'buff' && !K.stack) { L.buffT = K.dur; L.buffK = K; }
  if (K.god) L.godT = K.god / 1000;
  if (K.spin) startSpin(K, camYaw);
  else if (K.q3 && !second && me.yaN >= 2 && performance.now() / 1000 < (me.yaEnd || 0)) { // Yone Q3: lướt
    const len = S.lineLen(g.map, L.x, L.z, castYaw, K.dlen), dur = K.dtime / 1000;
    L.dashT = dur; L.dvx = Math.sin(castYaw) * len / dur; L.dvz = Math.cos(castYaw) * len / dur;
  }
  else if (K.kind === 'dash' || K.kind === 'arckick' || K.kind === 'stardash' || K.kind === 'viegodash' || K.kind === 'smashkick' || K.kind === 'yutadash' || K.kind === 'sawdash') { // sawdash (Chainsaw Man Q) · viegodash (Viego E): tụ lực rồi lướt, tới nơi chém rồng khí // arckick (Deku Q): lướt rồi đá · stardash (Jotaro E): lướt siêu tốc rồi đấm
    const yaw = castYaw;
    const go = () => {
      if (!me.alive || L.freezeT > 0) return;
      let len = S.lineLen(g.map, L.x, L.z, yaw, K.len); const dur = K.kind === 'stardash' || K.kind === 'viegodash' || K.kind === 'smashkick' || K.kind === 'yutadash' || K.kind === 'sawdash' ? K.time / 1000 : 0.24;
      if (fz) len = Math.min(len, Math.max(0, Math.hypot(fz.x - L.x, fz.z - L.z) - (K.kind === 'stardash' || K.kind === 'smashkick' ? 1.15 : 1)));
      L.dashT = dur; L.dvx = Math.sin(yaw) * len / dur; L.dvz = Math.cos(yaw) * len / dur;
    };
    if (K.charge) later(K.charge / 1000, go); else go();
  }
  updateHud();
}
// hiệu ứng khi ai đó tung chiêu đặc biệt
// Anh Bảy: quả bóng lửa bay vút qua cả bản đồ
function fireKickFx(m) {
  const g = game, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), dur = 0.7;
  const ball = new THREE.Group(); ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), bmat('#fff2e0'))); ball.add(new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10), bmat(m.c, 0.55)));
  addFx(ball, dur, (u) => { const d = u * m.len; ball.position.set(m.x + sx * d, 1.6, m.z + sz * d); ball.rotation.x += 0.5; for (let i = 0; i < 3; i++) burst(ball.position.x, 1.6, ball.position.z, i ? '#ff6a1a' : '#ffd23a', 1, 3, 0.5, 0.22, -1); });
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60) { sfx.fire(); g.shake = Math.max(g.shake, 0.3); }
}
// Anh Bảy: tiếp đất "Siuuuu" – chữ to, sóng xung kích, tay dang rộng
function siuFx(m) {
  const g = game, b = g.mobs.get(m.id);
  if (b) b.fighter.playAnim('scream', 1.2);
  boom(m.x, 0, m.z, m.r, m.c, 1); groundRing(m.x, 0, m.z, '#ffffff', m.r + 1.5, 0.6);
  for (let i = 0; i < 3; i++) later(i * 0.15, () => groundRing(m.x, 0, m.z, i % 2 ? '#ffffff' : m.c, m.r * (1 - i * 0.15), 0.5));
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 70) { dmgText(m.x, 6.5, m.z, '⚽ SIUUUUUUUU!', 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', '#ffd23a'); }
  noise(0.8, 0.28, 1500); tone(420, 0.9, 'sawtooth', 0.14, 520); g.shake = Math.max(g.shake, 0.7);
}
// Thor: búa Mjölnir xoay bay đi, trúng thì sét nổ, rồi bay về tay người ném
function hammerFx(m, p, K) {
  const g = game, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), out = m.hm.ms / 1000, back = Math.max(0.35, out * 0.75), len = m.hm.len;
  const hm = buildWeapon('mjolnir'); hm.scale.setScalar(1.7);
  if (p.fighter.wobj) p.fighter.wobj.visible = false;
  const hx = m.x + sx * len, hz = m.z + sz * len;
  addFx(hm, out + back, (u) => {
    const T = u * (out + back);
    if (T < out) { const d = (T / out) * len; hm.position.set(m.x + sx * d, (m.y || 0) + 1.4, m.z + sz * d); }
    else { const k = (T - out) / back, px = p === g.me ? g.L.x : p.x, pz = p === g.me ? g.L.z : p.z; hm.position.set(hx + (px - hx) * k, (m.y || 0) + 1.4, hz + (pz - hz) * k); }
    hm.rotation.x = T * 20;
    if (Math.random() < 0.6) burst(hm.position.x, hm.position.y, hm.position.z, '#bfe8ff', 1, 2, 0.3, 0.1, 0);
  });
  later(out, () => { if (m.hm.hit) { bolt(hx, hz, K.c); boom(hx, 0.8, hz, 1.6, K.c, 0); } });
  later(out + back, () => { if (p.fighter.wobj) p.fighter.wobj.visible = true; });
}
// đấm đá: chớp va chạm, vòng áp lực hướng về trước, tia lửa văng và rung nhẹ
function impactFx(p, wk) {
  const g = game, yaw = p === g.me ? g.L.yaw : p.yaw, A = p.fighter.atk, kind = A ? A.kind : '';
  const high = kind === 'uppercut' || kind === 'highkick' ? 1.75 : /kick/.test(kind) ? 1.0 : 1.35;
  const side = /R$|kick$|uppercut/.test(kind) ? -0.32 : /L$/.test(kind) ? 0.32 : 0; // đòn tay phải / trái lệch sang bên tương ứng
  const x = p.x + Math.sin(yaw) * 1.25 + Math.cos(yaw) * side, y = p.y + high, z = p.z + Math.cos(yaw) * 1.25 - Math.sin(yaw) * side, col = W[wk].color || '#ffffff';
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 9), bmat('#ffffff', 0.9)); flash.position.set(x, y, z);
  addFx(flash, 0.12, (u) => { flash.scale.setScalar(0.5 + u * 1.2); flash.material.opacity = 0.9 * (1 - u); });
  for (let i = 0; i < 2; i++) {
    const mat = bmat(i ? col : '#ffffff', 0.85), ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045 - i * 0.015, 6, 28), mat);
    ring.rotation.y = yaw; if (kind === 'uppercut') ring.rotation.set(Math.PI / 2, 0, 0); ring.position.set(x, y, z);
    addFx(ring, 0.2 + i * 0.07, (u) => { ring.scale.setScalar(0.5 + u * (2.2 + i)); mat.opacity = 0.85 * (1 - u); });
  }
  burst(x, y, z, '#ffffff', 7, 8, 0.2, 0.09, 0); burst(x, y, z, col, 6, 6, 0.28, 0.12, 2);
  if (p === g.me) g.shake = Math.max(g.shake, kind === 'kick' || kind === 'uppercut' || kind === 'highkick' ? 0.2 : 0.11);
}
// đòn nhảy / lướt và đòn đánh khi đang đổi ngoại hình
function lookAttackFx(p, mv) {
  const g = game, yaw = p === g.me ? g.L.yaw : p.yaw, x = p.x, y = p.y, z = p.z, fx = Math.sin(yaw), fz = Math.cos(yaw), look = p.fighter.look;
  if (mv === 'air') { groundRing(x + fx * 1.4, 0, z + fz * 1.4, '#ffffff', 2.2, 0.35); burst(x + fx * 1.4, 0.3, z + fz * 1.4, '#d8d0c0', 14, 5, 0.45, 0.14, 4); }
  if (mv === 'dash') for (let i = 0; i < 4; i++) burst(x - fx * i * 0.7, y + 0.9, z - fz * i * 0.7, '#ffffff', 3, 1.5, 0.3, 0.13, 0);
  if (look === 'santoryu') for (let i = 0; i < 3; i++) crescent(x, y, z, yaw, i === 1 ? '#d8ffe8' : '#18c060', 4.2 - i * 0.4, 180, (i - 1) * 0.55, 0.32, 0.8 + i * 0.35);
  else if (look === 'gear2') for (let i = 0; i < 5; i++) later(i * 0.04, () => burst(x + fx * (1.2 + Math.random()), y + 0.9 + Math.random() * 0.8, z + fz * (1.2 + Math.random()), '#ffc0d0', 6, 3, 0.35, 0.15, -2));
  else if (look === 'gear3') { boom(x + fx * 2.4, y + 1, z + fz * 2.4, 1.6, '#ffc9a0', 0); g.shake = Math.max(g.shake, p === g.me ? 0.25 : 0); }
  else if (look === 'gear4') { crescent(x, y, z, yaw, '#2a1418', 3.2, 100, 0.2, 0.3, 1.1); burst(x + fx * 1.8, y + 1.1, z + fz * 1.8, '#ff3a2a', 14, 6, 0.4, 0.15, 0); }
  else if (look === 'gear5') { groundRing(x + fx * 2, y, z + fz * 2, '#ffffff', 2.6, 0.4); burst(x + fx * 2, y + 1.1, z + fz * 2, '#ffffff', 22, 7, 0.55, 0.2, -1); }
  if (p.susan) p.susanSwing = 0.45;
}
// Susanoo hoàn thể: khung giáp chakra tím khổng lồ trong suốt bao quanh người, tay phải cầm đại kiếm
function buildSusanoo() {
  const g = new THREE.Group();
  const mat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
  const A = mat('#5a14c8', 0.2), B = mat('#8a3af0', 0.42), E = mat('#fff2a0', 0.95);
  const add = (par, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); par.add(o); return o; };
  add(g, new THREE.CylinderGeometry(0.14, 0.2, 3.2, 10), B, 0, 2.2, -0.55);                                        // cột sống
  for (let i = 0; i < 5; i++) { const r = 1.0 + Math.sin((i / 4) * Math.PI) * 0.35; add(g, new THREE.TorusGeometry(r, 0.085, 8, 32, Math.PI * 1.55), B, 0, 1.6 + i * 0.42, 0, Math.PI / 2, 0, Math.PI * 0.725 + Math.PI); } // lồng ngực
  add(g, new THREE.SphereGeometry(0.62, 18, 14), A, 0, 4.35, -0.1).scale.set(1, 1.15, 1);                          // đầu
  add(g, new THREE.BoxGeometry(0.7, 0.28, 0.12), B, 0, 4.0, 0.46);                                                 // hàm giáp
  for (const s of [-1, 1]) {
    add(g, new THREE.ConeGeometry(0.14, 1.0, 6), B, s * 0.46, 5.05, -0.1, 0, 0, -s * 0.5);                          // sừng
    add(g, new THREE.SphereGeometry(0.085, 8, 6), E, s * 0.22, 4.42, 0.52);                                       // mắt
    add(g, new THREE.SphereGeometry(0.62, 14, 10), A, s * 1.5, 3.55, -0.1).scale.set(1.2, 0.75, 1);                 // giáp vai
    add(g, new THREE.ConeGeometry(0.18, 0.8, 5), B, s * 1.95, 3.95, -0.1, 0, 0, -s * 1.0);
    const wing = add(g, new THREE.ConeGeometry(0.9, 3.2, 3), A, s * 1.5, 3.1, -1.25, 0.25, 0, -s * 0.75); wing.scale.z = 0.08; // cánh
  }
  const arm = (s) => { const sh = new THREE.Group(); sh.position.set(s * 1.55, 3.4, 0); g.add(sh);
    add(sh, new THREE.CapsuleGeometry(0.27, 0.9, 4, 10), A, s * 0.2, -0.55, 0, 0, 0, s * 0.3);
    add(sh, new THREE.CapsuleGeometry(0.25, 0.9, 4, 10), B, s * 0.35, -1.25, 0.55, 1.0, 0, 0);
    const hand = new THREE.Group(); hand.position.set(s * 0.35, -1.55, 1.1); sh.add(hand); add(hand, new THREE.SphereGeometry(0.33, 12, 9), B, 0, 0, 0); return { sh, hand }; };
  const R = arm(-1); arm(1);
  add(R.hand, new THREE.BoxGeometry(0.32, 4.4, 0.08), B, 0, 2.3, 0); add(R.hand, new THREE.BoxGeometry(0.1, 4.7, 0.1), E, 0, 2.4, 0); add(R.hand, new THREE.BoxGeometry(0.9, 0.16, 0.25), B, 0, 0.18, 0); // đại kiếm
  add(g, new THREE.CylinderGeometry(1.35, 1.75, 1.9, 24, 1, true), A, 0, 0.95, 0);                                  // chân giáp
  g.userData.arm = R.sh;
  return g;
}
// lửa đen Amaterasu: bám theo mục tiêu, bùng cháy suốt thời gian chiêu
function amaterasuFx(m, K) {
  const g = game, root = new THREE.Group(), flames = [], dur = (300 + K.ticks * K.every) / 1000;
  const black = new THREE.MeshBasicMaterial({ color: '#06020a', transparent: true, opacity: 0.92, depthWrite: false });
  const rim = new THREE.MeshBasicMaterial({ color: '#5a0a8a', transparent: true, opacity: 0.45, depthWrite: false });
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, d = (i % 5) * 0.42, h = 1.1 + (i % 4) * 0.5, f = new THREE.Group();
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.34, h, 7), black), o = new THREE.Mesh(new THREE.ConeGeometry(0.46, h * 1.15, 7), rim);
    c.position.y = o.position.y = h / 2; f.add(o, c); f.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); f.userData.p = i * 0.7; root.add(f); flames.push(f);
  }
  let x = m.pt[0], z = m.pt[1], y = 0;
  addFx(root, dur, (u) => {
    const tg = m.tg ? ent(m.tg) : null; if (tg && tg.alive) { x = tg.x; z = tg.z; y = tg.y; }
    root.position.set(x, y, z);
    for (const f of flames) { const s = 0.75 + Math.abs(Math.sin(g.t * 11 + f.userData.p)) * 0.8; f.scale.set(1, s * (u > 0.85 ? (1 - u) / 0.15 : 1), 1); f.rotation.y = g.t * 3 + f.userData.p; }
    if (Math.random() < 0.8) burst(x + (Math.random() - 0.5) * 3, y + Math.random() * 2.6, z + (Math.random() - 0.5) * 3, Math.random() < 0.7 ? '#0a0210' : '#7a1ac0', 3, 2.5, 0.6, 0.22, -4);
  });
  groundRing(x, 0, z, '#2a0440', K.rad + 1, 0.8);
  if (Math.hypot(x - g.L.x, z - g.L.z) < 40) { sfx.fire(); noise(1.2, 0.18, 900); }
}
// bầy quạ đen bay tán loạn
function crowFx(x, y, z, n) {
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#0c0a12', side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), mat); body.rotation.x = Math.PI / 2; b.add(body);
    const wings = [-1, 1].map((s) => { const p = new THREE.Group(), w = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.17), mat); w.position.x = s * 0.18; w.rotation.x = -Math.PI / 2; p.add(w); b.add(p); return p; });
    const a = Math.random() * 6.28, sp = 3 + Math.random() * 5, vy = 1 + Math.random() * 3.5;
    addFx(b, 1.1 + Math.random() * 0.5, (u) => { b.position.set(x + Math.sin(a) * sp * u * 1.4, y + 1 + vy * u, z + Math.cos(a) * sp * u * 1.4); b.rotation.y = a; wings[0].rotation.z = Math.sin(u * 60) * 0.9; wings[1].rotation.z = -wings[0].rotation.z; });
  }
}
// mặt đất vỡ tung: đá tảng văng theo đường vòng cung rồi rơi, vết nứt toả ra, bụi mù
function rockSmash(x, z, K) {
  const g = game, geo = new THREE.DodecahedronGeometry(1, 0), cols = ['#8a7458', '#6a5844', '#a89070', '#5a5048'];
  for (let i = 0; i < 42; i++) {
    const a = Math.random() * 6.28, d = Math.random() * 1.6, v = 2 + Math.random() * 7, up = 5 + Math.random() * 9, size = 0.1 + Math.random() * 0.34, life = 1 + Math.random() * 0.7;
    const rock = new THREE.Mesh(geo, bmat(cols[i % 4])); rock.scale.setScalar(size);
    addFx(rock, life, (u) => { const t = u * life, y = up * t - 11 * t * t; rock.position.set(x + Math.sin(a) * (d + v * Math.min(t, 0.9)), Math.max(size * 0.5, y), z + Math.cos(a) * (d + v * Math.min(t, 0.9))); if (y > 0) { rock.rotation.x += 0.2; rock.rotation.z += 0.15; } rock.material.opacity = 1; });
  }
  const crack = new THREE.Group(), mat = bmat('#2a2018', 0.9);
  for (let i = 0; i < 11; i++) { let cx = 0, cz = 0, a = (i / 11) * 6.28; for (let j = 0; j < 4; j++) { const len = 0.7 + Math.random() * 1.1, seg = new THREE.Mesh(new THREE.BoxGeometry(0.17 - j * 0.035, 0.03, len), mat); a += (Math.random() - 0.5) * 0.9; seg.position.set(cx + Math.sin(a) * len / 2, 0, cz + Math.cos(a) * len / 2); seg.rotation.y = a; cx += Math.sin(a) * len; cz += Math.cos(a) * len; crack.add(seg); } }
  crack.position.set(x, 0.06, z); addFx(crack, 2.6, (u) => { mat.opacity = u < 0.6 ? 0.9 : 0.9 * (1 - u) / 0.4; });
  for (let i = 0; i < 3; i++) later(i * 0.08, () => groundRing(x, 0, z, i % 2 ? '#ffe0b0' : '#b09a78', K.rad - i * 1.5, 0.6));
  for (let i = 0; i < 20; i++) { const a = Math.random() * 6.28, d = Math.random() * K.rad * 0.7; burst(x + Math.sin(a) * d, 0.4, z + Math.cos(a) * d, '#c8b090', 5, 3, 0.9, 0.35, -1); }
  if (Math.hypot(x - g.L.x, z - g.L.z) < 50) { sfx.smash(); sfx.boom(1); noise(0.9, 0.3, 500); g.shake = Math.max(g.shake, 1.1); }
}
// laser mắt: hai tia đỏ từ mắt, quét theo hướng nhìn
function eyeBeamFx(m, p, K) {
  const g = game, dur = (K.delay + K.ticks * K.every) / 1000, eyes = p.fighter.glareEyes || [], up = new THREE.Vector3(0, 1, 0);
  eyes.forEach((e) => { e.visible = true; }); later(dur, () => eyes.forEach((e) => { e.visible = false; }));
  const rays = [-1, 1].map((side) => {
    const grp = new THREE.Group(), outer = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 1, 8), bmat(K.c, 0.65)), inner = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, 1, 6), bmat('#fff4e0', 0.95)); grp.add(outer, inner);
    const from = new THREE.Vector3(), to = new THREE.Vector3(), d = new THREE.Vector3();
    addFx(grp, dur, (u) => {
      grp.visible = u * dur >= K.delay / 1000 && p.alive; if (!grp.visible) return;
      const yaw = p === g.me ? g.L.yaw : p.yaw, e = eyes[side < 0 ? 0 : 1];
      if (e) e.getWorldPosition(from); else from.set(p.x, p.y + 1.7, p.z);
      const len = S.lineLen(g.map, p.x, p.z, yaw, K.len);
      to.set(p.x + Math.sin(yaw) * len + Math.cos(yaw) * side * 0.18, p.y + 0.7, p.z + Math.cos(yaw) * len - Math.sin(yaw) * side * 0.18);
      d.copy(to).sub(from); const L = d.length(); grp.position.copy(from).addScaledVector(d, 0.5); grp.quaternion.setFromUnitVectors(up, d.normalize()); grp.scale.set(1 + Math.sin(g.t * 50) * 0.15, L, 1);
      if (Math.random() < 0.7) burst(to.x, to.y, to.z, Math.random() < 0.5 ? '#ff6a1a' : '#ffd23a', 4, 4, 0.35, 0.13, 3);
    });
    return grp;
  });
  if (p === g.me) { g.L.aimT = dur; g.L.yaw = m.yaw; }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) { tone(900, dur, 'sawtooth', 0.06, 300); noise(dur, 0.1, 3200); }
}
// Thor: bật lên trời, giáng búa, sét đánh khắp vùng
function skySlamFx(m, p, K) {
  const g = game, dur = K.time / 1000;
  if (p === g.me) { const L = g.L; L.rush = { tg: 0, t: 0, dur, sx: L.x, sy: L.y, sz: L.z, tx: m.lx, ty: 0, tz: m.lz, yaw: m.yaw, leap: K.jump }; L.yaw = m.yaw; }
  warnDisk(m.lx, m.lz, K.rad, dur, K.c);
  if (K.rocks) { // Superman: đấm vỡ mặt đất, đất đá văng
    burst(m.x, 0.2, m.z, '#b09a78', 24, 6, 0.6, 0.18, 6);
    later(dur, () => rockSmash(m.lx, m.lz, K));
    return;
  }
  bolt(m.x, m.z, K.c);
  for (let i = 1; i <= 3; i++) later(dur * i * 0.22, () => bolt(p.x, p.z, '#ffffff'));
  later(dur, () => {
    for (let i = 0; i < 5; i++) later(i * 0.06, () => bolt(m.lx + (i - 2) * 0.35, m.lz + Math.sin(i) * 0.4, i % 2 ? '#ffffff' : K.c));
    for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, d = 2 + Math.random() * (K.rad - 2); later(0.04 + Math.random() * 0.55, () => { bolt(m.lx + Math.sin(a) * d, m.lz + Math.cos(a) * d, i % 3 ? K.c : '#ffffff'); burst(m.lx + Math.sin(a) * d, 0.3, m.lz + Math.cos(a) * d, '#bfe8ff', 6, 5, 0.4, 0.14, 4); }); }
    for (const r of [5, 10, K.rad]) groundRing(m.lx, 0, m.lz, r === 10 ? '#ffffff' : K.c, r, 0.7);
    if (Math.hypot(m.lx - g.L.x, m.lz - g.L.z) < 50) { sfx.smash(); sfx.boom(1); noise(1.1, 0.3, 700); g.shake = Math.max(g.shake, 1.1); }
  });
}
// Yasuo: Đâm thép / Lốc xoáy
function steelFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw);
  if (m.k === 'eq' || m.k === 'eqstorm') { // E + Q: lướt kiếm xoay vòng
    p.fighter.playAnim('chainspin', 0.45);
    if (near) spName(m.x, m.y + 2.9, m.z, { name: m.k === 'eqstorm' ? 'Lốc kiếm xoay' : 'Kiếm xoay', icon: '🌀', c: K.c });
    return;
  }
  p.fighter.playAnim('thrust', 0.38);
  if (m.k !== 'tornado') {
    const len = m.len || K.len, mat = new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0.85, depthWrite: false });
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, len, 8), mat); st.rotation.x = Math.PI / 2; st.position.z = len / 2;
    const pv = new THREE.Group(); pv.position.set(m.x, m.y + 1.25, m.z); pv.rotation.y = m.yaw; pv.add(st);
    later(K.delay / 1000, () => { if (!game) return; addFx(pv, 0.22, (u) => { mat.opacity = 0.85 * (1 - u); st.scale.set(1 - u * 0.6, 1, 1 - u * 0.6); });
      for (let i = 1; i <= len; i += 1.5) burst(m.x + sx * i, m.y + 1.2, m.z + sz * i, i % 3 ? K.c : '#ffffff', 2, 3, 0.35, 0.1, 0); if (near) sfx.swing(); });
    return;
  }
  const len = m.len || K.tlen, dur = len / (m.spd || K.tspeed);
  if (near) { spName(m.x, m.y + 2.9, m.z, { name: 'Lốc xoáy Thép', icon: '🌪️', c: K.c }); noise(dur, 0.18, 900); tone(220, dur, 'sawtooth', 0.08, 300); }
  const grp = new THREE.Group(), mats = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#9fe0ff', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }); mats.push(mat);
    const r = 0.35 + i * 0.28, c = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.28, r, 0.7, 14, 1, true), mat); c.position.y = 0.4 + i * 0.62; c.userData.s = 3 + i * 1.3; grp.add(c);
  }
  addFx(grp, dur, (u) => {
    const d = u * len; grp.position.set(m.x + sx * d, m.y, m.z + sz * d);
    grp.children.forEach((c, i) => { c.rotation.y += c.userData.s * 0.12; });
    if (Math.random() < 0.7) burst(grp.position.x + (Math.random() - 0.5) * 1.6, m.y + 0.5 + Math.random() * 3, grp.position.z + (Math.random() - 0.5) * 1.6, '#dff6ff', 1, 3, 0.4, 0.1, 2);
  });
}
// Yasuo E + Q: vòng kiếm quanh người, có lốc thì cuộn gió hất tung
function yaEqFx(m) {
  const g = game, c = '#7ad0ff';
  for (let i = 0; i < 6; i++) later(i * 0.03, () => crescent(m.x, m.y, m.z, i * 1.05, i % 2 ? '#ffffff' : c, m.r, 120, (i % 2 ? 0.2 : -0.2), 0.3, 0.8 + (i % 3) * 0.3));
  groundRing(m.x, m.y, m.z, c, m.r + 0.4, 0.45); burst(m.x, m.y + 0.9, m.z, '#dff6ff', 22, 8, 0.45, 0.13, 2);
  if (m.s) {
    const grp = new THREE.Group(), mats = [];
    for (let i = 0; i < 5; i++) { const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#9fe0ff', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }); mats.push(mat); const r = m.r * (0.45 + i * 0.14), cy = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.25, r, 0.6, 18, 1, true), mat); cy.position.y = 0.35 + i * 0.6; grp.add(cy); }
    grp.position.set(m.x, m.y, m.z);
    addFx(grp, 0.7, (u) => { grp.rotation.y += 0.45; grp.scale.set(1, 0.4 + u * 1.2, 1); for (const mt of mats) mt.opacity = 0.45 * (1 - u); });
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, d = Math.random() * m.r; burst(m.x + Math.sin(a) * d, m.y + 0.3, m.z + Math.cos(a) * d, '#dff6ff', 1, 3, 0.5, 0.1, 7); }
  }
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) { sfx.swing(); noise(0.35, 0.16, 1800); }
}
// Yasuo: Tường gió
function windWallFx(m, p, K) {
  const g = game, w = m.w || K.width, dur = m.d || K.dur, px = Math.cos(m.yaw), pz = -Math.sin(m.yaw), rise = m.rise !== undefined ? m.rise : (K.rise || 0) / 1000;
  // chém một đường kiếm từ dưới lên, luồng gió bốc theo lưỡi kiếm rồi dựng thành tường
  p.fighter.playAnim('upslash', rise + 0.3); if (p === g.me) g.L.yaw = m.yaw;
  const sx = p.x, sy = p.y, sz = p.z;
  later(rise * 0.55, () => {
    if (!game) return;
    for (let i = 0; i < 3; i++) crescent(sx, sy, sz, m.yaw, i === 1 ? '#ffffff' : K.c, 2.5 - i * 0.3, 170, Math.PI / 2 + (i - 1) * 0.12, 0.3, 1.05);
    for (let i = 0; i < 10; i++) burst(sx + Math.sin(m.yaw) * (0.6 + i * 0.22), sy + 0.2 + i * 0.32, sz + Math.cos(m.yaw) * (0.6 + i * 0.22), i % 2 ? '#ffffff' : '#bfe8ff', 2, 3, 0.4, 0.1, 4);
    if (Math.hypot(sx - g.L.x, sz - g.L.z) < 50) sfx.swing();
  });
  later(rise, () => { if (game) windWallBuild(m, p, K, w, dur, px, pz); });
}
function windWallBuild(m, p, K, w, dur, px, pz) {
  const g = game;
  const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#cfeeff', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, 4.2), mat); pl.position.y = 2.1; grp.add(pl);
  const em = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false });
  const bar = (y, h) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), em); b.position.y = y; grp.add(b); };
  bar(0.05, 0.1); bar(4.2, 0.1);
  const streaks = []; for (let i = 0; i < 14; i++) { const sm = new THREE.Mesh(new THREE.BoxGeometry(1.4 + Math.random() * 1.6, 0.05, 0.03), em); sm.userData = { o: Math.random(), y: 0.3 + Math.random() * 3.6, sp: 0.5 + Math.random() }; grp.add(sm); streaks.push(sm); }
  grp.position.set(m.x, S.groundAt(g.map, m.x, m.z, p.y + 0.5), m.z); grp.rotation.y = m.yaw;
  addFx(grp, dur, (u) => {
    const T = u * dur, f = Math.min(1, T / 0.25) * (T > dur - 0.4 ? Math.max(0, (dur - T) / 0.4) : 1);
    grp.scale.set(1, Math.max(0.01, f), 1); mat.opacity = 0.22 * f; em.opacity = 0.8 * f;
    for (const sm of streaks) { const k = (sm.userData.o + T * sm.userData.sp * 0.6) % 1; sm.position.set((k - 0.5) * w, sm.userData.y, 0); }
    if (Math.random() < 0.5) burst(m.x + px * (Math.random() - 0.5) * w, grp.position.y + 0.3 + Math.random() * 3.6, m.z + pz * (Math.random() - 0.5) * w, '#dff6ff', 1, 2, 0.4, 0.09, 1);
  });
  if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50) { spName(m.x, grp.position.y + 4.8, m.z, K); noise(0.8, 0.14, 1400); tone(500, 0.6, 'sine', 0.08, -200); }
}
function onSpecial(m) {
  const g = game, p = g.players.get(m.id); let K = m.r ? (SPS[m.o] || {}).r : SPS[m.o]; if (!p || !K) return;
  if (p.orbBall && p !== g.me) p.orbBall.stop = true;
  if (HERO_IDS.has(m.o)) heroSpecialFx(m, p, K); // hiệu ứng riêng của nhóm nhân vật mới (heroes.js), chạy thêm cùng hiệu ứng chung
  if (K.kind === 'soul') { yoneSoulFx(m, p, K); return; }
  if (K.kind === 'empower') { empowerFx(m, p, K); return; }
  if (K.kind === 'nova' && K.roarUp) { tryndRoarFx(m, p, K); return; }
  if (K.kind === 'smoke') { lotusSmokeFx(m, p, K); return; }
  if (K.kind === 'zeusbolt') { zeusBoltFx(m, p, K); return; }
  if (K.kind === 'yjslash') { yjSlashFx(m, p, K); return; }
  if (K.kind === 'yjeye') { yjEyeFx(m, p, K); return; }
  if (K.kind === 'zeusspear') { p.fighter.playAnim('thrust', 0.45); if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50) { spName(m.x, m.y + 3.4, m.z, K); tone(120, 0.4, 'sawtooth', 0.1, 600); } return; }
  if (m.o === 'monkeyking') { if (K.kind === 'ruyislam') ruyiSlamFx(m, p, K); else monkeyCloneFx(m, p, K); return; }
  if (K.kind === 'zedshadow') { p.fighter.playAnim('throw', 0.35); burst(m.x, m.y + 1.2, m.z, K.c, 14, 4, 0.4, 0.12, 0); if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) { spName(m.x, m.y + 2.9, m.z, K); sfx.blink(); } return; }
  if (m.sh && zedShadowOf(p)) zedShadowOf(p).f.playAnim(K.pose ? K.pose[0] : 'throw', K.pose ? K.pose[1] : 0.35);
  if (K.kind === 'chainslam' || K.kind === 'chaindash') sylasSkillFx(m, p, K);
  if (K.kind === 'club' || K.kind === 'snacks') { p.fighter.playAnim(K.pose[0], K.pose[1]); mixiSkillFx(m, p, K); return; }
  if (m.st && p === g.me) stolenCast(m, K);
  if (K.kind === 'spearthrow') { spearThrowFx(m, p, K); return; }
  if (K.kind === 'darkblade') { darkBladeFx(m, p, K); return; }
  if (K.kind === 'hadeschain') { hadesChainFx(m, p, K); return; }
  if (K.kind === 'chargeorb' && K.qin) qinPalmRelease(m, p, K);
  if (K.kind === 'skyslam') skySlamFx(m, p, K);
  if (K.kind === 'eyebeam') eyeBeamFx(m, p, K);
  if (K.kind === 'airpunch') for (let i = 0; i < K.n; i++) later(0.1 + (i * K.every) / 1000, () => { p.fighter.playAnim(i % 2 ? 'punchL' : 'thrust', 0.24); const y = p === g.me ? g.L.yaw : p.yaw; const hs = K.aim ? (i % 2 ? 0.4 : -0.4) : 0; burst(p.x + Math.sin(y) * 0.9 + Math.cos(y) * hs, p.y + 1.3, p.z + Math.cos(y) * 0.9 - Math.sin(y) * hs, i % 2 ? '#ffffff' : K.c, 8, 4, 0.3, 0.14, 0); });
  if (K.flurry) for (let i = 0; i < 26; i++) later(K.delay / 1000 * 0.7 + i * 0.05, () => { const a = Math.random() * 6.28, d = 1 + Math.random() * (K.rad - 1.5), x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d, c = ['#8ab8ff', '#ffffff', '#d09aff'][i % 3]; boom(x, 0.6 + Math.random() * 2, z, 1.1, c, 0); burst(x, 1.4, z, c, 14, 7, 0.5, 0.16, 3); });
  if (m.fc) K = { ...K, c: m.fc, w: m.fw, len: m.fl }; // chưởng Saiyan theo dạng biến hình
  if (m.re && p === g.me) g.L[m.r ? 'rCd' : 'spCd'] = (K.gap || 750) / 1000; // Chidori, Đạn quang, Quét kiếm: còn lượt
  if (K.kind === 'stance') { stanceFx(m, p, K); return; }
  if (K.kind === 'murad') { muradFx(m, p, K); return; }
  if (K.fx === 'waterwheel') waterWheelFx(m, p, K);
  if (K.fx === 'beat') for (let i = 0; i < K.hits; i++) later((K.delay + i * K.every) / 1000, () => { if (game) { const a = i * 2.2; crescent(p.x, p.y, p.z, a, i % 2 ? '#ffffff' : K.c, K.r, 150, (i % 2 ? 1 : -1) * 0.5, 0.25, 1 + (i % 3) * 0.25); p.fighter.playAnim(i % 2 ? 'slash' : 'sweep', 0.2); } });
  if (K.kind === 'steel') { if (m.k === 'q3') yoneQ3Fx(m, p, K); else steelFx(m, p, K); return; }
  if (K.kind === 'sonic') { sonicFx(m, p, K); return; }
  if (K.kind === 'beast') { beastFx(m, p, K); return; }
  if (K.slam) later(K.delay / 1000, () => { if (!game) return; rockSmash(m.x, m.z, { rad: K.rad }); groundRing(m.x, m.y, m.z, '#ffffff', K.rad, 0.5); groundRing(m.x, m.y, m.z, K.c, K.rad * 0.7, 0.7); burst(m.x, m.y + 0.3, m.z, '#d8c8a8', 30, 8, 0.7, 0.2, 5); if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 30) { sfx.smash(); g.shake = Math.max(g.shake, 0.45); } });
  if (K.gap && K.kind === 'orb') { // Đạn quang: loé sáng ở lòng bàn tay
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), x = m.x + fx * 0.8 - fz * 0.3, z = m.z + fz * 0.8 + fx * 0.3;
    p.fighter.playAnim('shoot', 0.3); burst(x, m.y + 1.3, z, K.c, 10, 4, 0.22, 0.09, 0);
    if (m.re && p === g.me) dmgText(m.x, m.y + 3.2, m.z, '✋ còn ' + m.re, 'ammo');
    if (Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) sfx.laser();
    return;
  }
  if (m.re && Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45) dmgText(m.x, m.y + 3.4, m.z, (K.kind === 'dash' ? '💨 còn ' : '⚡ còn ') + m.re, 'ammo');
  if (K.kind === 'amaterasu') amaterasuFx(m, K);
  if (K.kind === 'crow') { crowFx(m.x, m.y, m.z, 26); if (p === g.me) { g.L.invisT = K.dur / 1000; g.L.cloakT = K.dur / 1000; } }
  if (K.ccImm) { if (p === g.me) { const L = g.L; L.stunT = L.freezeT = L.slowT = L.rootT = 0; } groundRing(m.x, m.y, m.z, '#ffd23a', 3, 0.9); }
  if (K.kind === 'nova' && K.fire) for (let i = 0; i < (K.hits || 1); i++) later((K.delay + i * K.every) / 1000, () => { for (let k = 0; k < 3; k++) crescent(p.x, p.y, p.z, i * 2 + k * 2.1, k === 1 ? '#ffe07a' : '#ff6a1a', K.rad * 0.85, 200, (k - 1) * 0.35, 0.3, 0.6 + k * 0.4); });
  if (K.kind === 'rush') { onRush(m, p, K); return; }
  if (K.kind === 'odmfly') {
    if (p === g.me) { g.L[m.r ? 'rCh' : 'spCh'] = m.n; if (m.n <= 0) g.L[m.r ? 'rCd' : 'spCd'] = Math.max(g.L[m.r ? 'rCd' : 'spCd'], (g.demo ? 1.2 : K.cd) - 0.3); }
    odmFlyFx(m, p); return;
  }
  if (K.kind === 'blink') { // Thân thể bất phàm
    if (p !== g.me) { blinkFx(m.x, m.y, m.z); afterimage(p, m.x, m.y, m.z, m.yaw, K.c); blinkFx(m.x2, m.y, m.z2); p.x = p.tx = m.x2; p.z = p.tz = m.z2; if (Math.hypot(m.x2 - g.L.x, m.z2 - g.L.z) < 40) sfx.blink(); }
    else { g.L[m.r ? 'rCh' : 'spCh'] = m.n; if (m.n <= 0) g.L[m.r ? 'rCd' : 'spCd'] = Math.max(g.L[m.r ? 'rCd' : 'spCd'], K.cd - 0.3); }
    return;
  }
  const dist = Math.hypot(m.x - g.L.x, m.z - g.L.z), near = dist < 45;
  if (p === g.me) { if (m.hp) p.hp = m.hp; }
  if (m.hp) { p.hp = m.hp; if (!K.hpCost) burst(m.x, m.y + 1.2, m.z, '#6aff9a', 18, 4, 0.9, 0.14, -2); }
  groundRing(m.x, m.y, m.z, K.c, 3, 0.6); burst(m.x, m.y + 1.2, m.z, K.c, 22, 6, 0.7, 0.14, 0);
  if (near && !K.shout) spName(m.x, m.y + 2.9, m.z, K);
  const pose = { beam: ['kame', (K.charge || 0) / 1000 + 0.45], orb: ['throw', 0.5], nova: ['smash', (K.delay || 0) / 1000 + 0.45 + ((K.hits || 1) - 1) * (K.every || 0) / 1000], strikes: ['shoot', 0.9], buff: ['smash', 0.7], dash: K.charge ? ['kame', K.charge / 1000 + 0.3] : ['thrust', 0.45], cone: [m.o === 'strawhat' ? 'thrust' : 'sweep', 0.55] }[K.kind];
  const act = K.pose || pose || ['thrust', 0.4]; // kiểu chiêu không có tư thế riêng: động tác mặc định
  p.fighter.playAnim(act[0], act[1]);
  if (K.shout) {
    for (let i = 0; i < 4; i++) later((K.delay || 0) / 1000 * 0.6 + i * 0.12, () => {
      groundRing(m.x, m.y, m.z, i % 2 ? '#ffffff' : K.c, K.rad * (1 - i * 0.1), 0.55);
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : K.c, transparent: true, opacity: 0.85, depthWrite: false }), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 44), mat);
      ring.rotation.x = Math.PI / 2; addFx(ring, 0.6, (u) => { ring.position.set(m.x, m.y + 1.7 - u * 0.8, m.z); ring.scale.setScalar(0.5 + u * K.rad); mat.opacity = 0.85 * (1 - u); });
    });
    if (dist < 60) { dmgText(m.x, m.y + 2.7, m.z, '📢 ' + K.shout, 'spn shout'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', K.c); }
    if (near) { noise(0.7, 0.28, 1600); tone(480, 0.8, 'sawtooth', 0.14, 300); tone(720, 0.7, 'square', 0.06, -180); }
    if (dist < K.rad + 10) g.shake = Math.max(g.shake, 0.55);
  }
  if (m.o === 'satoru') satoruFx(m, p, K, near);
  if (m.o === 'anhhoang' && !m.r) later((K.at || 150) / 1000, () => { if (!game) return; burst(p.x + Math.sin(m.yaw) * 0.6, p.y + 2.3, p.z + Math.cos(m.yaw) * 0.6, '#ffffff', 18, 7, 0.4, 0.12, 0); burst(p.x, p.y + 2.3, p.z, K.c, 14, 5, 0.5, 0.12, 0); if (near) { sfx.smash(); noise(0.2, 0.25, 4000); } });
  if (K.kind === 'chaindash') { p.fighter.playAnim(m.step === 2 ? 'throw' : 'dashslash', 0.4); if (near) spName(m.x, m.y + 2.9, m.z, K); return; }
  if (m.o === 'anhhue' && !m.r) for (let i = 0; i < 4; i++) later(0.35 + i * 0.22, () => burst(p.x, p.y + 1.75, p.z, i % 2 ? '#fff6d8' : '#ffc63a', 10, 2.5, 0.7, 0.11, 6));
  if (m.o === 'foxninja' || m.o === 'avenger') ninjaFx(m, p, K, near);
  if ((K.kind === 'beam' || K.charge) && !K.endFx && !K.chidori) {
    const mat = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.85, depthWrite: false });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), mat), dur = (K.charge || 500) / 1000;
    addFx(ball, dur, (u) => { ball.position.set(p.x + Math.sin(m.yaw) * 0.6, p.y + 1.2, p.z + Math.cos(m.yaw) * 0.6); ball.scale.setScalar(0.2 + u * (K.kind === 'beam' ? 0.6 + K.w * 0.4 : 0.7) + Math.sin(u * 40) * 0.06); });
    if (K.kind === 'beam') lineWarn(m.x, m.z, m.yaw, S.lineLen(g.map, m.x, m.z, m.yaw, K.len), K.w * 2, K.c, dur);
    if (near) tone(280, dur, 'sine', 0.09, 700);
    if (m.o === 'prince' && K.ki === 2) { // Final Flash: hai quả cầu khí vàng – tím trong hai tay, tia sét vàng bắn quanh chân
      const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
      for (const [s, col] of [[-1, '#ffe27a'], [1, '#b45aff']]) {
        const om = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false }), orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 9), om);
        addFx(orb, dur, (u) => { orb.position.set(p.x + fz * s * 0.55 + fx * 0.3, p.y + 1.15, p.z - fx * s * 0.55 + fz * 0.3); orb.scale.setScalar(0.3 + u * 1.2 + Math.sin(u * 50) * 0.08); if (Math.random() < 0.5) burst(orb.position.x, orb.position.y, orb.position.z, col, 1, 2, 0.35, 0.1, 0); });
      }
      for (let i = 0; i < 8; i++) later(i * dur / 8, () => { if (game) { const a = Math.random() * 6.28; zigzag3(p.x + Math.sin(a) * 0.4, p.y + 0.1, p.z + Math.cos(a) * 0.4, p.x + Math.sin(a) * 1.8, p.y + 0.05 + Math.random() * 0.5, p.z + Math.cos(a) * 1.8, '#ffd84a'); } });
      groundRing(p.x, p.y, p.z, '#ffe27a', 3.5, dur);
    }
  }
  if (K.kind === 'hammer' && m.hm) hammerFx(m, p, K);
  if (K.kind === 'nova' && K.thunder) for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, d = 1.5 + Math.random() * (K.rad - 1.5); later((K.delay || 0) / 1000 * 0.55 + i * 0.05, () => bolt(m.x + Math.sin(a) * d, m.z + Math.cos(a) * d, K.c)); }
  if (K.final) finalExplosionFx(m, p, K, near);
  if (K.kind === 'timewinder') timewinderFx(m, p, K);
  if (K.kind === 'nova') { warnDisk(m.x, m.z, K.rad, Math.max(0.2, K.delay / 1000), K.c); if (false) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; crystal(m.x + Math.sin(a) * 3, m.z + Math.cos(a) * 3, K.c); } }
  if (K.kind === 'strikes') for (const [x, z] of m.pts) { warnDisk(x, z, K.rad, K.delay / 1000, K.c); if (K.susa) susanooArmFx(x, z, K, K.delay / 1000); else if (K.kirin) kirinFx(x, z, K, K.delay / 1000); else later(K.delay / 1000, () => bolt(x, z, K.c)); }
  if (K.kind === 'kaioken') { // Goku: cộng dồn cấp Kaioken – hào quang đỏ to dần theo cấp
    p.kaio = m.lv || 1; if (p === g.me) { g.L.kaio = p.kaio; updateHud(); }
    boom(m.x, m.y, m.z, 1.6 + p.kaio * 0.35, K.aura, 1); burst(m.x, m.y + 1.2, m.z, K.aura, 28 + p.kaio * 8, 6 + p.kaio, 0.8, 0.18, -2);
    if (near) { dmgText(m.x, m.y + 3.4, m.z, '🔴 KAIOKEN x' + p.kaio, 'ammo'); g.shake = Math.max(g.shake, 0.1 + p.kaio * 0.06); }
  }
  if (K.kind === 'buff' && K.stack) { p.powT = K.dur; if (p === g.me) { g.L.powT = K.dur; g.L.powA = K.atk || 0; } boom(m.x, m.y, m.z, 2, K.c, 1); burst(m.x, m.y + 1.2, m.z, K.c, 36, 7, 0.8, 0.2, -2); }
  else if (K.kind === 'buff') { p.buffT = K.dur; p.buffK = K; if (p === g.me) g.L.buffK = K; if (K.morph) morphBurst(m, K); if (K.bolt) titanBoltFx(m, p, K); if (K.aura) { boom(m.x, m.y, m.z, 2.2, K.aura, 1); burst(m.x, m.y + 1.2, m.z, K.aura, 40, 8, 0.9, 0.2, -1); } if (K.scale > 1) { burst(m.x, 1, m.z, '#ffffff', 40, 7, 1.1, 0.28, -1); boom(m.x, 0, m.z, 2.5, K.c, 1); } } // chỉ chiêu hoá khổng lồ mới nổ khói lớn
  if (near && !K.shout) { if (K.kind === 'buff' || K.kind === 'nova') sfx.roar(); else if (K.kind === 'dash') sfx.dash(); else sfx.fire(); }
}
// Vegeta Q – Final Explosion: hút khí vàng vào người, tia sét vàng quanh chân, rồi vòm nổ vàng – trắng bung ra
function finalExplosionFx(m, p, K, near) {
  const g = game, d = K.delay / 1000;
  for (let i = 0; i < 14; i++) later((i / 14) * d, () => {
    if (!game) return;
    for (let j = 0; j < 3; j++) { const a = Math.random() * 6.28, r = 2.2 + Math.random() * 1.6; const o = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), bmat(Math.random() < 0.3 ? '#ffffff' : K.c, 0.9)), y0 = 0.3 + Math.random() * 2.2;
      addFx(o, 0.35, (u) => o.position.set(p.x + Math.sin(a) * r * (1 - u), p.y + y0 + (1.1 - y0) * u, p.z + Math.cos(a) * r * (1 - u))); }
    if (i % 3 === 0) { const a = Math.random() * 6.28; zigzag3(p.x, p.y + 0.2, p.z, p.x + Math.sin(a) * 1.6, p.y + 0.1 + Math.random() * 1.4, p.z + Math.cos(a) * 1.6, '#ffe84a'); }
  });
  const am = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }), aura = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), am);
  addFx(aura, d, (u) => { aura.position.set(p.x, p.y + 1.1, p.z); aura.scale.set(0.9 + u * 0.5, 1.3 + u * 0.6, 0.9 + u * 0.5); am.opacity = 0.2 + u * 0.25 + Math.sin(u * 60) * 0.05; });
  if (near) tone(160, d, 'sawtooth', 0.08, 500);
  later(d, () => {
    if (!game) return;
    const dm = new THREE.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), dm);
    const cm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, depthWrite: false }), core = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), cm);
    addFx(dome, 1.0, (u) => { dome.position.set(m.x, m.y, m.z); dome.scale.setScalar(0.5 + Math.min(1, u * 3) * K.rad); dm.opacity = 0.85 * (1 - u); });
    addFx(core, 0.5, (u) => { core.position.set(m.x, m.y + 1, m.z); core.scale.setScalar(1 + u * K.rad * 0.5); cm.opacity = 1 - u; });
    for (let i = 0; i < 3; i++) later(i * 0.08, () => { if (game) groundRing(m.x, m.y, m.z, i % 2 ? '#ffffff' : K.c, K.rad * (1 + i * 0.15), 0.6); });
    burst(m.x, m.y + 1.2, m.z, K.c, 70, 14, 0.9, 0.22, -1); burst(m.x, m.y + 1.2, m.z, '#ffffff', 40, 10, 0.6, 0.16, 0);
    if (near) { sfx.smash(); noise(0.8, 0.35, 300); g.shake = Math.max(g.shake, 0.9); }
  });
}
function onSpecialHit(m) {
  const g = game, p = g.players.get(m.id), K = m.r ? (SPS[m.o] || {}).r : SPS[m.o]; if (!K) return;
  const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45;
  if (m.k === 'dash') {
    const len = Math.max(0.5, m.len);
    if (K.spin) { leviSpinFx(m, p, K); return; }
    const mat = new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    const trail = new THREE.Mesh(new THREE.CylinderGeometry(K.w * 0.55, K.w * 0.15, len, 12, 1, true), mat); trail.rotation.x = Math.PI / 2; trail.position.z = len / 2;
    const pv = new THREE.Group(); pv.position.set(m.x, m.y + 1.1, m.z); pv.rotation.y = m.yaw; pv.add(trail);
    addFx(pv, 0.5, (u) => { mat.opacity = 0.6 * (1 - u); trail.scale.set(1 - u * 0.7, 1, 1 - u * 0.7); });
    for (let i = 0; i <= len; i += 1) { burst(m.x + fx * i, m.y + 1.1, m.z + fz * i, i % 2 ? K.c : '#ffffff', 2, 3, 0.55, 0.13, 0); if (K.hits && i % 3 < 1) later(i / len * 0.3, () => crescent(m.x + fx * i, m.y, m.z + fz * i, m.yaw + i, K.c, 2.2, 300, (i % 2 ? 0.7 : -0.7), 0.3)); }
    if (m.o === 'threeblade') { // Sư tử ca ca: ba đường chém đậm, vệt kiếm khí xanh đen
      for (const [off, col, wd] of [[-0.9, '#0f7a3a', 0.28], [0, '#eafff2', 0.18], [0.9, '#0f7a3a', 0.28], [0, '#18d068', 0.75]]) {
        const mt = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false }), bar = new THREE.Mesh(new THREE.BoxGeometry(wd, 0.12, len), mt), hold = new THREE.Group();
        hold.position.set(m.x + Math.cos(m.yaw) * off, m.y + 1.1 + Math.abs(off) * 0.25, m.z - Math.sin(m.yaw) * off); hold.rotation.y = m.yaw; bar.position.z = len / 2; hold.add(bar);
        addFx(hold, 0.75, (u) => { mt.opacity = 0.85 * (1 - u * u); bar.scale.x = 1 - u * 0.6; });
      }
      for (let i = 1; i <= 5; i++) later(i * 0.05, () => { const d = (len * i) / 5; for (const s of [-1, 1]) crescent(m.x + fx * d, m.y, m.z + fz * d, m.yaw + s * 0.7, s > 0 ? '#18d068' : '#0a5a2a', 3.6, 220, s * 0.8, 0.45, 1.1); });
      g.shake = Math.max(g.shake, near ? 0.45 : 0);
    }
    if (m.o === 'qinshi' && p) qinDashFx(m, p, K, len);
    if (/avenger|copyninja|thunder/.test(m.o)) zigzag(m.x, m.y + 1.2, m.z, m.x + fx * len, m.z + fz * len, K.c);
    if (m.o === 'thunder') for (let i = 0; i < len; i += 2) later(i / len * 0.15, () => { if (game) { zigzag3(m.x + fx * i, 0.1, m.z + fz * i, m.x + fx * i + (Math.random() - 0.5) * 3, 1 + Math.random() * 2, m.z + fz * i + (Math.random() - 0.5) * 3, '#ffffff', 0.7); groundRing(m.x + fx * i, m.y, m.z + fz * i, K.c, 1.3, 0.35); } }); // Điện Phích Xung / Lôi Cầu Giới: vệt sét
    if (m.o === 'soundpillar') { for (let i = 1; i <= len; i += 2) later(i / len * 0.2, () => { if (!game) return; for (const t of [0.7, -0.7]) crescent(m.x + fx * i, m.y, m.z + fz * i, m.yaw, i % 4 > 1 ? '#ffffff' : K.c, 2.2, 200, t, 0.3, 1.1); }); later(0.2, () => { if (game) { groundRing(m.x + fx * len, m.y, m.z + fz * len, K.c, 3, 0.45); dmgText(m.x + fx * len, m.y + 2.4, m.z + fz * len, '🎵', 'ammo'); } }); if (near) tone(150, 0.3, 'sawtooth', 0.1, -60); } // Tengen: lướt chém sóng âm
    if (m.o === 'flamepillar') for (let i = 0; i <= len; i += 1) later(i / len * 0.2, () => { if (game) { burst(m.x + fx * i, m.y + 0.9, m.z + fz * i, i % 2 ? '#ff5a10' : '#ffc02a', 6, 4, 0.7, 0.3, -2); if (i % 3 === 0) groundRing(m.x + fx * i, m.y, m.z + fz * i, '#ff5a10', 1.8, 0.45); } }); // Bất Tri Hỏa: đuôi lửa
    if (K.endR) later(0.26, () => { if (game) groundRing(m.x + fx * len, m.y, m.z + fz * len, K.c, K.endR, 0.6); });
    if (K.frenzy) { // Toji Cuồng loạn: tới nơi là chém loạn xạ liên hoàn, mỗi nhát một góc khác nhau
      const ex = m.x + fx * len, ez = m.z + fz * len;
      for (let i = 0; i < K.frenzy; i++) later((240 + i * (K.every || 110)) / 1000, () => {
        if (!game) return;
        const pp = game.players.get(m.id); if (pp) pp.fighter.playAnim(['slash', 'sweep', 'chop', 'slash', 'sweep'][i % 5], 0.2);
        const a = m.yaw + (Math.random() - 0.5) * 2.4, tilt = (i % 2 ? 1 : -1) * (0.4 + Math.random() * 0.9);
        crescent(ex, m.y, ez, a, i % 2 ? '#ffffff' : K.c, K.frR * (0.85 + Math.random() * 0.3), 230, tilt, 0.26, 0.9 + Math.random() * 0.8);
        crescent(ex, m.y, ez, a + 0.5, '#4a1a8a', K.frR * 0.7, 160, -tilt, 0.22, 1.2);
        burst(ex, m.y + 1.2, ez, i % 2 ? '#e0c8ff' : K.c, 10, 7, 0.35, 0.12, 2);
        if (near) { sfx.swing(); noise(0.12, 0.18, 3000 + i * 300); }
        if (i === K.frenzy - 1) { groundRing(ex, m.y, ez, K.c, K.frR * 1.2, 0.5); if (Math.hypot(ex - game.L.x, ez - game.L.z) < 12) game.shake = Math.max(game.shake, 0.4); }
      });
    } else crescent(m.x + fx * len, m.y, m.z + fz * len, m.yaw, K.c, 2.4, 160, 0.5, 0.35);
    if (near) { sfx.swing(); noise(0.35, 0.2, 2600); }
  } else if (m.k === 'cone' && K.fan) {
    fanFx(m, p, K);
  } else if (m.k === 'cone') {
    if (m.o === 'strawhat' && !K.fx) { // cánh tay co giãn
      const GR = m.gear ? S.GEAR[m.gear] : null, fs = GR ? GR.fist : 1, AL = m.len || K.len;
      const skin = m.gear === 4 ? '#241216' : m.gear === 5 ? '#ffffff' : m.gear === 2 ? '#ff9a8a' : p ? p.fighter.profile.skin : '#ffdcc2', side = (Math.random() - 0.5) * 1.6, h = 0.9 + Math.random() * 0.8;
      const grp = new THREE.Group(); grp.position.set(m.x, m.y + h, m.z); grp.rotation.y = m.yaw + side * 0.13;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * Math.sqrt(fs), 0.11 * Math.sqrt(fs), 1, 8), bmat(skin)); arm.rotation.x = Math.PI / 2; grp.add(arm);
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.34 * fs, 14, 11), bmat(skin)); grp.add(fist);
      if (GR) burst(m.x + fx * AL * 0.8, m.y + h, m.z + fz * AL * 0.8, GR.c, 16, 7, 0.45, 0.2, 0);
      if (m.gear >= 3) later(0.1, () => { groundRing(m.x + fx * AL * 0.85, m.y, m.z + fz * AL * 0.85, m.gear === 4 ? '#ff3a2a' : '#ffffff', 2.4, 0.4); g.shake = Math.max(g.shake, near ? 0.3 : 0); });
      addFx(grp, 0.22, (u) => { const d = Math.max(0.3, Math.sin(u * Math.PI) * AL); arm.scale.y = d; arm.position.z = d / 2; fist.position.z = d; });
      burst(m.x + fx * AL * 0.8, m.y + h, m.z + fz * AL * 0.8, '#ffffff', 8, 4, 0.35, 0.13, 0);
    } else if (K.fx && slayerConeFx(m, p, K, near)) {
      // đã vẽ hiệu ứng riêng
    } else {
      for (let i = 0; i < 3; i++) crescent(m.x, m.y, m.z, m.yaw, i === 1 ? '#ffffff' : K.c, K.len * (1 - i * 0.18), K.arc, (i - 1) * 0.22, 0.45, 0.9 + i * 0.3);
      for (let i = 0; i < 40; i++) { const a = m.yaw + (Math.random() - 0.5) * K.arc * DEG, d = 1.5 + Math.random() * (K.len - 1.5); burst(m.x + Math.sin(a) * d, m.y + 0.7 + Math.random(), m.z + Math.cos(a) * d, i % 3 ? K.c : '#ffffff', 1, 2, 0.55, 0.18, 4); }
    }
    if (near) sfx.swing();
  }
}
// ================== Diệt quỷ: hiệu ứng chiêu mới ==================
function slayerConeFx(m, p, K, near) {
  const i = m.i || 0;
  if (K.fx === 'giantfist') { // Luffy E: cánh tay phình to vươn lên trời rồi giáng thẳng xuống
    const GR = m.gear ? S.GEAR[m.gear] : null, fs = (GR ? GR.fist || 1 : 1) * 1.6, AL = (m.len || K.len) * 0.7;
    const skin = m.gear === 4 ? '#241216' : m.gear === 3 ? '#4a1a30' : m.gear === 5 ? '#ffffff' : m.gear === 2 ? '#f08a7c' : p ? p.fighter.profile.skin : '#ffdcc2';
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), sx = m.x + fz * 0.35, sz = m.z - fx * 0.35, tx = m.x + fx * AL, tz = m.z + fz * AL;
    const grp = new THREE.Group(), arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * fs, 0.12, 1, 10), bmat(skin)), fist = new THREE.Mesh(new THREE.SphereGeometry(0.75 * fs, 16, 12), bmat(skin));
    const kn = []; for (let i = 0; i < 4; i++) { const k2 = new THREE.Mesh(new THREE.SphereGeometry(0.24 * fs, 10, 8), bmat(skin)); kn.push(k2); grp.add(k2); }
    grp.add(arm, fist);
    const up = (K.delay || 500) / 1000 * 0.75, dn = 0.16, tot = up + dn + 0.35, top = 6 + fs * 1.5;
    addFx(grp, tot, (u) => {
      const t = u * tot; let fxp, fyp, fzp;
      if (t < up) { const w = t / up; fxp = sx + (tx - sx) * 0.25 * w; fzp = sz + (tz - sz) * 0.25 * w; fyp = 1.6 + (top - 1.6) * Math.sin(w * Math.PI / 2); fist.scale.setScalar(0.3 + 0.7 * w); }
      else if (t < up + dn) { const w = (t - up) / dn; fxp = sx + (tx - sx) * (0.25 + 0.75 * w); fzp = sz + (tz - sz) * (0.25 + 0.75 * w); fyp = top + (0.8 * fs - top) * w * w; fist.scale.setScalar(1); }
      else { fxp = tx; fzp = tz; fyp = 0.8 * fs; const w = (t - up - dn) / 0.35; fist.scale.setScalar(1 - w * 0.6); }
      fist.position.set(fxp, fyp, fzp);
      const ax = sx, ay = 1.45, az = sz, dx = fxp - ax, dy = fyp - ay, dz = fzp - az, L2 = Math.hypot(dx, dy, dz) || 1;
      arm.position.set(ax + dx / 2, ay + dy / 2, az + dz / 2); arm.scale.set(1, L2, 1); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L2, dy / L2, dz / L2));
      kn.forEach((k2, i) => k2.position.set(fxp + fz * (i - 1.5) * 0.36 * fs, fyp - 0.45 * fs, fzp - fx * (i - 1.5) * 0.36 * fs));
      if (t < up && Math.random() < 0.4) burst(fxp, fyp, fzp, GR ? GR.c || '#ffffff' : '#ffffff', 2, 2, 0.4, 0.15, 0);
    });
    later(up + dn, () => {
      if (!game) return;
      rockSmash(tx, tz, { rad: K.len * 0.45 }); groundRing(tx, m.y, tz, '#ffffff', K.len * 0.55, 0.5); groundRing(tx, m.y, tz, K.c, K.len * 0.4, 0.7);
      burst(tx, m.y + 0.4, tz, '#d8c8a8', 34, 9, 0.8, 0.22, 6); if (m.gear === 4) burst(tx, m.y + 0.8, tz, '#ff3a2a', 20, 7, 0.5, 0.18, 0);
      if (near) { game.shake = Math.max(game.shake, 0.7 + (m.gear || 0) * 0.08); sfx.boom ? sfx.boom(0.8) : sfx.roar(); noise(0.4, 0.35, 600); }
    });
    if (near) tone(200, up, 'sine', 0.08, 300);
    return true;
  }
  if (K.fx === 'tiger') { // Viêm Hổ: đầu hổ lửa lao ra, quạt hình quạt
    if (p) p.fighter.playAnim('smash', 0.6);
    for (let k = 0; k < 3; k++) crescent(m.x, m.y, m.z, m.yaw, k === 1 ? '#ffe08a' : K.c, K.len * (1 - k * 0.15), K.arc, (k - 1) * 0.3, 0.5, 0.9 + k * 0.35);
    const T = new THREE.Group(), fl = (c, r, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bmat(c, 0.9)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); T.add(o); return o; };
    fl('#ff5a10', 0.9, 0, 0, 0, 1.2, 1, 1.1); fl('#ffc02a', 0.55, 0, -0.25, 0.7, 1, 0.8, 1.3); // đầu + mõm
    for (const sd of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 6), bmat('#ff5a10', 0.9)); ear.position.set(sd * 0.7, 0.8, -0.1); T.add(ear); fl('#ffffff', 0.12, sd * 0.38, 0.2, 0.72); for (const f of [-0.15, 0.15]) { const fg = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 5), bmat('#ffffff')); fg.position.set(sd * 0.25 + f * 0.3, -0.62, 0.95); fg.rotation.x = Math.PI; T.add(fg); } }
    const dur = 0.45;
    addFx(T, dur, (u) => { const d = 1 + u * K.len; T.position.set(m.x + Math.sin(m.yaw) * d, m.y + 1.3, m.z + Math.cos(m.yaw) * d); T.rotation.y = m.yaw; T.scale.setScalar(0.7 + u * 1.4); if (Math.random() < 0.8) burst(T.position.x, T.position.y, T.position.z, Math.random() < 0.5 ? '#ff5a10' : '#ffc02a', 3, 3, 0.5, 0.3, -2); });
    for (let k = 0; k < 40; k++) { const a = m.yaw + (Math.random() - 0.5) * K.arc * DEG, d = 1.5 + Math.random() * (K.len - 1.5); later(Math.random() * 0.3, () => game && burst(m.x + Math.sin(a) * d, m.y + 0.4 + Math.random() * 1.2, m.z + Math.cos(a) * d, k % 3 ? '#ff5a10' : '#ffc02a', 2, 3, 0.6, 0.3, -2)); }
    if (near) { sfx.roar(); g_shake(0.4, near); }
  } else if (K.fx === 'sonic') { // Nhất Trọng: sóng âm lan rộng
    if (p) p.fighter.playAnim('sweep', 0.5);
    for (let k = 0; k < 3; k++) crescent(m.x, m.y, m.z, m.yaw, k === 1 ? '#ffffff' : K.c, K.len * (1 - k * 0.12), K.arc, (k - 1) * 0.25, 0.45, 1 + k * 0.25);
    for (let k = 0; k < 4; k++) later(k * 0.07, () => { if (!game) return; const R = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40, Math.PI * 1.1), bmat(k % 2 ? '#ffffff' : K.c, 0.85)); R.rotation.set(0, 0, 0); const dur = 0.5; addFx(R, dur, (u) => { const d = 0.8 + u * K.len; R.position.set(m.x + Math.sin(m.yaw) * d, m.y + 1.2, m.z + Math.cos(m.yaw) * d); R.rotation.y = m.yaw; R.scale.setScalar(0.6 + u * 2.2); R.material = bmat(k % 2 ? '#ffffff' : K.c, 0.85 * (1 - u) + 0.05); }); });
    for (let k = 0; k < 5; k++) later(k * 0.08, () => game && dmgText(m.x + Math.sin(m.yaw + (k - 2) * 0.4) * (2 + k), m.y + 1.6 + (k % 2) * 0.6, m.z + Math.cos(m.yaw + (k - 2) * 0.4) * (2 + k), k % 2 ? '🎵' : '🎶', 'ammo'));
    if (near) { tone(110, 0.5, 'sawtooth', 0.14, -40); noise(0.3, 0.2, 700); g_shake(0.35, near); }
  } else return false;
  return true;
}
function g_shake(v, near) { if (near && game) game.shake = Math.max(game.shake, v); }
// Thủy Xa: vòng xoáy nước quanh thân
function waterWheelFx(m, p, K) {
  const g = game, d = K.delay / 1000;
  later(d, () => {
    if (!game) return;
    const cx = p.x, cz = p.z;
    groundRing(cx, p.y, cz, '#ffffff', K.r, 0.5); groundRing(cx, p.y, cz, K.c, K.r * 0.7, 0.7);
    for (let k = 0; k < 3; k++) crescent(cx, p.y, cz, p.yaw + k * 2.1, k % 2 ? '#ffffff' : K.c, K.r * 0.95, 200, 0.2 + k * 0.4, 0.6, 1 + k * 0.4);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.5, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
    addFx(col, 0.8, (u) => { col.position.set(p.x, p.y + 1.6 * (0.4 + u * 0.6), p.z); col.scale.set(K.r * (0.4 + u * 0.6), 3.6 * (0.4 + u * 0.8), K.r * (0.4 + u * 0.6)); col.rotation.y = u * 14; col.material.opacity = 0.4 * (1 - u); });
    for (let k = 0; k < 48; k++) later(k * 0.012, () => { if (!game) return; const a = k * 0.5, h = (k / 48) * 3, r = 1.2 + (k / 48) * (K.r - 1.5); burst(cx + Math.sin(a) * r, p.y + 0.3 + h, cz + Math.cos(a) * r, k % 3 ? '#8ad8ff' : '#ffffff', 2, 3, 0.7, 0.14, 1); });
    if (Math.hypot(cx - g.L.x, cz - g.L.z) < 40) { noise(0.5, 0.25, 1500); tone(260, 0.4, 'sine', 0.1, 400); g.shake = Math.max(g.shake, 0.3); }
  });
}
// Zoro C: bật nhảy cao rồi lao tới bổ ba kiếm xuống, mặt đất nứt toác
function leapSlashFx(m, p, K) {
  const g = game, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), tx = m.x + sx * m.len, tz = m.z + sz * m.len, near = Math.hypot(tx - g.L.x, tz - g.L.z) < 60;
  if (p === g.me) { // tự bay theo cú nhảy: lên cao K.h m, tới đúng điểm đáp khi chạm đất
    const L = g.L; L.vy = Math.sqrt(2 * 24 * m.h); L.grounded = false; L.dashT = m.air; L.dvx = sx * m.len / m.air; L.dvz = sz * m.len / m.air; L.yaw = p.yaw = m.yaw;
  }
  p.fighter.playAnim('jumpslash', m.air + 0.2); spName(m.x, m.y + 2.9, m.z, K);
  if (near) { sfx.dash(); tone(300, m.air, 'triangle', 0.06, 500); }
  const X = new THREE.Group(); // ba kiếm bắt chéo giơ cao trong lúc bay
  for (const a of [0, Math.PI / 3, -Math.PI / 3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.02), bmat('#e8eef6')); b.rotation.z = a; X.add(b); }
  addFx(X, m.air, (u) => { X.position.set(p.x, p.y + 2.3, p.z); X.rotation.set(0, m.yaw, u * 6); if (Math.random() < 0.5) burst(p.x, p.y + 2.3, p.z, K.c, 2, 2, 0.3, 0.1, 0); });
  warnDisk(tx, tz, m.r, m.air, K.c);
  later(m.air, () => {
    if (!game) return;
    p.fighter.playAnim('chop', 0.4);
    for (const t of [0.9, 0, -0.9]) crescent(tx, m.y, tz, m.yaw, t ? '#3affa0' : '#ffffff', m.r * 0.8, 160, 1.45 + t * 0.3, 0.4, 1.2);
    rockSmash(tx, tz, { rad: m.r });
    // vết nứt toả ra từ điểm chém
    for (let i = 0; i < 9; i++) {
      const a = m.yaw + (i / 9) * Math.PI * 2 + Math.random() * 0.3, L2 = m.r * (0.7 + Math.random() * 0.6), crack = new THREE.Group();
      let px = 0, pz = 0; for (let k = 0; k < 4; k++) { const seg = L2 / 4, aa = a + (Math.random() - 0.5) * 0.6, nx = px + Math.sin(aa) * seg, nz = pz + Math.cos(aa) * seg, b = new THREE.Mesh(new THREE.BoxGeometry(0.16 - k * 0.03, 0.02, seg), bmat('#1a1410')); b.position.set((px + nx) / 2, 0, (pz + nz) / 2); b.rotation.y = aa; crack.add(b); px = nx; pz = nz; }
      addFx(crack, 2.5, (u) => { crack.position.set(tx, 0.04, tz); crack.children.forEach((c) => { c.visible = u < 0.9 || Math.random() < 0.5; }); });
    }
    groundRing(tx, m.y, tz, '#ffffff', m.r, 0.45); groundRing(tx, m.y, tz, K.c, m.r * 0.7, 0.6); burst(tx, m.y + 0.3, tz, '#c8b8a0', 40, 9, 0.8, 0.22, 7);
    if (near) { g.shake = Math.max(g.shake, 0.8); sfx.smash(); noise(0.5, 0.35, 700); }
  });
}
// Zenitsu C: thế rút kiếm tụ sét rồi một nhát chém thần tốc
function godspeedFx(m, p, K) {
  const g = game, ch = m.ch, tm = m.tm, sx = Math.sin(m.yaw), sz = Math.cos(m.yaw), len = m.len, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 70;
  p.fighter.playAnim('chidori', ch + 0.1); spName(m.x, m.y + 2.9, m.z, K);
  if (near) { tone(400, ch, 'sawtooth', 0.07, 1400); noise(ch, 0.1, 5000); }
  lineWarn(m.x, m.z, m.yaw, len, K.w * 2, K.c, ch);
  for (let i = 0; i < 16; i++) later(i * ch / 16, () => { if (!game) return; const a = Math.random() * 6.28, r = 0.6 + Math.random() * 1.2; zigzag3(p.x + Math.sin(a) * r, p.y + 0.1, p.z + Math.cos(a) * r, p.x + Math.sin(a + 1) * r * 0.5, p.y + 0.4 + Math.random() * 1.6, p.z + Math.cos(a + 1) * r * 0.5, i % 3 ? K.c : '#ffffff', 0.7); groundRing(p.x, p.y, p.z, K.c, 0.8 + i / 16 * 2.2, 0.25); burst(p.x, p.y + 0.2, p.z, K.c, 3, 3, 0.4, 0.1, -3); });
  later(ch, () => {
    if (!game) return;
    p.fighter.playAnim('dashslash', 0.5); afterimage(p, m.x, m.y, m.z, m.yaw, K.c);
    const grp = new THREE.Group();
    for (const [w, c, o] of [[0.22, '#ffffff', 1], [0.7, K.c, 0.6], [1.6, '#ffb02a', 0.22]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.6, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); b.userData.o = o; grp.add(b); }
    addFx(grp, 0.7, (u) => { const L2 = len * Math.min(1, u / 0.15); grp.position.set(m.x + sx * L2 / 2, m.y + 1.0, m.z + sz * L2 / 2); grp.rotation.y = m.yaw; grp.children.forEach((b) => { b.scale.z = Math.max(0.1, L2); b.material.opacity = b.userData.o * (1 - u); }); });
    for (let i = 0; i < len; i += 1.5) later(i / len * tm, () => { if (!game) return; zigzag3(m.x + sx * i, m.y + 1, m.z + sz * i, m.x + sx * i + (Math.random() - 0.5) * 4, m.y + Math.random() * 3, m.z + sz * i + (Math.random() - 0.5) * 4, Math.random() < 0.5 ? '#ffffff' : K.c, 0.9); groundRing(m.x + sx * i, m.y, m.z + sz * i, K.c, 1.5, 0.4); });
    later(tm, () => { if (!game) return; const ex = m.x + sx * len, ez = m.z + sz * len; crescent(ex, m.y, ez, m.yaw + Math.PI, '#ffffff', 3.2, 200, 0.5, 0.4, 1.1); burst(ex, m.y + 1, ez, K.c, 30, 9, 0.6, 0.15, 0); });
    if (near) { g.shake = Math.max(g.shake, 0.7); noise(0.5, 0.4, 4500); tone(90, 0.6, 'square', 0.12, -40); sfx.dash(); }
  });
}
// Lôi Cầu Giới (kiểu chiêu cuối Murad): vùng sét, chớp chém qua lại giữa các mục tiêu rồi về chỗ cũ
function muradFx(m, p, K) {
  const g = game, me = p === g.me, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 50, ev = m.every;
  spName(m.x, m.y + 2.9, m.z, K); groundRing(m.x, m.y, m.z, K.c, K.rad, ev * m.ids.length + 0.3); groundRing(m.x, m.y, m.z, '#ffffff', K.rad, 0.4);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; later(i * 0.03, () => game && zigzag3(m.x + Math.sin(a) * K.rad, 0.1, m.z + Math.cos(a) * K.rad, m.x + Math.sin(a + 0.63) * K.rad, 0.1, m.z + Math.cos(a + 0.63) * K.rad, K.c, 0.8)); }
  afterimage(p, m.x, m.y, m.z, m.yaw, K.c);
  if (near) { noise(0.3, 0.3, 4000); tone(1200, 0.3, 'sawtooth', 0.06, -600); }
  let px = m.x, pz = m.z;
  m.ids.forEach((id, i) => later(0.08 + i * ev, () => {
    if (!game) return; const o = g.players.get(id) || g.mobs.get(id); if (!o) return;
    const a = (i % 2 ? 1 : -1) * 2.2 + i * 0.7, x = o.x + Math.sin(a) * 1.1, z = o.z + Math.cos(a) * 1.1;
    zigzag3(px, m.y + 1.1, pz, x, m.y + 1.1, z, i % 2 ? '#ffffff' : K.c, 1.2); px = x; pz = z;
    crescent(o.x, o.y, o.z, a + Math.PI, i % 2 ? '#ffffff' : K.c, 1.8, 220, (i % 2 ? 0.8 : -0.8), 0.25, 1.1); burst(o.x, o.y + 1.1, o.z, K.c, 10, 6, 0.35, 0.12, 0);
    p.fighter.playAnim(i % 2 ? 'dashslash' : 'slash', 0.18);
    if (me) { const L = g.L; L.dashT = 0; L.x = x; L.z = z; L.yaw = me && Math.atan2(o.x - x, o.z - z); p.x = x; p.z = z; sendState(true); }
    if (near) { sfx.swing(); noise(0.08, 0.2, 3500); }
  }));
  later(0.1 + m.ids.length * ev, () => {
    if (!game) return; zigzag3(px, m.y + 1.1, pz, m.x, m.y + 1.1, m.z, '#ffffff', 1.2); burst(m.x, m.y + 1, m.z, K.c, 20, 6, 0.5, 0.14, 0);
    if (me) { const L = g.L; L.x = m.x; L.z = m.z; p.x = m.x; p.z = m.z; sendState(true); }
  });
}
// Tĩnh Thủy Lưu: thế thủ nước + phản đòn
function stanceFx(m, p, K) {
  const g = game, near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 45;
  if (m.k === 'counter') {
    p.fighter.playAnim('dashslash', 0.35); afterimage(p, m.x, m.y, m.z, m.yaw, K.c);
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), len = m.len || K.clen;
    for (let i = 0; i <= len; i += 1) later(i / len * 0.18, () => { if (game) { burst(m.x + fx * i, m.y + 1.1, m.z + fz * i, i % 2 ? '#ffffff' : K.c, 4, 4, 0.5, 0.15, 0); if (i % 3 === 0) crescent(m.x + fx * i, m.y, m.z + fz * i, m.yaw + i, K.c, 2.2, 250, i % 2 ? 0.6 : -0.6, 0.3); } });
    groundRing(m.x + fx * len, m.y, m.z + fz * len, '#ffffff', 3, 0.5);
    if (near) { sfx.dash(); noise(0.25, 0.2, 2400); }
    return;
  }
  if (p === g.me) { g.L.stanceT = m.dur; toast('💧 Tĩnh Thủy Lưu: né 2 đòn, giảm sát thương – bấm E lần nữa để PHẢN ĐÒN'); }
  p.fighter.playAnim('raise', 0.6); spName(m.x, m.y + 2.9, m.z, K);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: K.c, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 6, 40), bmat('#ffffff', 0.8)); const grp = new THREE.Group(); grp.add(shell, ring);
  addFx(grp, m.dur, (u) => { grp.visible = p.alive; grp.position.set(p.x, p.y + 1, p.z); const pu = 1 + Math.sin(u * 40) * 0.04; shell.scale.setScalar(1.25 * pu); ring.rotation.set(Math.PI / 2 + Math.sin(u * 22) * 0.4, u * 20, 0); ring.scale.setScalar(1.3); shell.material.opacity = 0.22 * (u > 0.85 ? (1 - u) / 0.15 : 1); if (Math.random() < 0.5) burst(p.x + (Math.random() - 0.5) * 1.6, p.y + Math.random() * 2, p.z + (Math.random() - 0.5) * 1.6, '#cfeeff', 1, 1.5, 0.6, 0.1, -1); });
  if (near) tone(520, 0.5, 'sine', 0.08, 300);
}
// Hinokami Kagura: lao xoắn ốc rực lửa
function spiralFx(m, p, K) {
  const g = game, ch = m.ch, tm = m.tm, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60;
  p.fighter.playAnim('dashslash', ch + tm + 0.2); spName(m.x, m.y + 2.9, m.z, K);
  for (let i = 0; i < 12; i++) later(i * ch / 12, () => game && burst(p.x, p.y + 1.2, p.z, i % 2 ? '#ff7a1a' : '#ffd23a', 6, 3, 0.5, 0.2, -2));
  groundRing(m.x, m.y, m.z, '#ff7a1a', 2.6, ch + 0.2);
  const N = 30;
  for (let i = 0; i < N; i++) later(ch + i * tm / N, () => {
    if (!game) return; const d = m.len * i / N, a = i * 0.9, ox = Math.sin(a) * 1.2, oy = 1.1 + Math.cos(a) * 0.9;
    const x = m.x + fx * d + fz * ox, z = m.z + fz * d - fx * ox;
    burst(x, m.y + oy, z, i % 2 ? '#ff7a1a' : '#ffffff', 4, 3, 0.6, 0.22, -1); burst(m.x + fx * d, m.y + 1.1, m.z + fz * d, '#ffd23a', 2, 2, 0.5, 0.2, -1);
    if (i % 4 === 0) { crescent(m.x + fx * d, m.y, m.z + fz * d, m.yaw + a, i % 8 ? '#ff7a1a' : '#ffffff', 2.8, 260, Math.sin(a) * 0.9, 0.3, 1 + Math.cos(a) * 0.4); groundRing(m.x + fx * d, m.y, m.z + fz * d, '#ff7a1a', 2.4, 0.4); }
  });
  later(ch, () => { if (near) { sfx.dash(); noise(0.4, 0.2, 2600); tone(300, 0.5, 'sawtooth', 0.08, 500); } });
  later(ch + tm, () => game && groundRing(m.x + fx * m.len, m.y, m.z + fz * m.len, '#ffffff', 3.4, 0.5));
}
// Luyện Ngục: tụ lửa rồi bổ xuống
function infernoFx(m, p, K) {
  const g = game, ch = m.ch, fx = Math.sin(m.yaw), fz = Math.cos(m.yaw), near = Math.hypot(m.x - g.L.x, m.z - g.L.z) < 60, tx = m.x + fx * m.leap, tz = m.z + fz * m.leap;
  p.fighter.playAnim('raise', ch + 0.1); spName(m.x, m.y + 2.9, m.z, K);
  if (near) { tone(120, ch, 'sawtooth', 0.12, 260); noise(ch, 0.12, 700); }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), bmat('#ff5a10', 0.55)); const core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), bmat('#ffe08a', 0.9)); const grp = new THREE.Group(); grp.add(orb, core);
  addFx(grp, ch + 0.25, (u) => { const t = u * (ch + 0.25); grp.position.set(p.x, p.y + 2.6, p.z); const s = Math.min(1, t / ch); grp.scale.setScalar(0.3 + s * 1.5); if (t > ch) grp.visible = false; });
  for (let i = 0; i < 30; i++) later(i * ch / 30, () => { if (!game) return; const a = i * 0.8, r = 2.6 * (1 - i / 34); burst(p.x + Math.sin(a) * r, p.y + 0.2 + i * 0.07, p.z + Math.cos(a) * r, i % 2 ? '#ff5a10' : '#ffc02a', 3, 2, 0.6, 0.3, -3); if (i % 6 === 0) groundRing(p.x, p.y, p.z, '#ff5a10', 1.5 + i * 0.1, 0.5); });
  later(ch, () => { if (!game) return; p.fighter.playAnim('smash', 0.6); afterimage(p, m.x, m.y, m.z, m.yaw, K.c); for (let i = 0; i < 10; i++) later(i * 0.025, () => game && burst(m.x + fx * m.leap * i / 10, m.y + 1.2, m.z + fz * m.leap * i / 10, '#ff5a10', 8, 5, 0.6, 0.35, -2)); });
  later(ch + 0.25, () => {
    if (!game) return;
    for (let k = 0; k < 4; k++) crescent(tx, m.y, tz, m.yaw + k * 1.57, k % 2 ? '#ffe08a' : K.c, m.r, 200, 0.5, 0.6, 1 + k * 0.3);
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28, c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.4, 6), bmat(k % 2 ? '#ff5a10' : '#ffc02a', 0.85)); const d = m.r * 0.75; addFx(c, 0.9, (u) => { const h = Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * (1 - u * 0.6); c.position.set(tx + Math.sin(a) * d, m.y + 1.7 * h, tz + Math.cos(a) * d); c.scale.set(1, h + 0.05, 1); }); }
    groundRing(tx, m.y, tz, '#ffffff', m.r, 0.5); groundRing(tx, m.y, tz, K.c, m.r * 0.7, 0.8);
    if (Math.hypot(tx - g.L.x, tz - g.L.z) < 40) { g.shake = Math.max(g.shake, 0.8); sfx.roar(); noise(0.6, 0.35, 900); }
  });
}
function infZoneFx(m, K) {
  const cone = [];
  for (let k = 0; k < 18; k++) { const a = k * 2.4, d = Math.sqrt(k / 18) * m.r, c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.3, 6), bmat(k % 2 ? '#ff5a10' : '#ffc02a', 0.8)); const ph = Math.random() * 6; cone.push(c); addFx(c, m.dur, (u) => { const f = (0.5 + 0.5 * Math.sin(u * m.dur * 9 + ph)) * (u > 0.8 ? (1 - u) / 0.2 : 1); c.position.set(m.x + Math.sin(a) * d, 0.55 * f, m.z + Math.cos(a) * d); c.scale.set(1, f + 0.1, 1); }); }
  const disk = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: '#ff3a10', transparent: true, opacity: 0.35, depthWrite: false })); disk.rotation.x = -Math.PI / 2;
  addFx(disk, m.dur, (u) => { disk.position.set(m.x, 0.06, m.z); disk.scale.setScalar(m.r); disk.material.opacity = 0.35 * (u > 0.8 ? (1 - u) / 0.2 : 1) * (0.8 + Math.sin(u * m.dur * 12) * 0.2); });
  for (let i = 0; i < m.dur * 5; i++) later(i * 0.2, () => { if (!game) return; const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * m.r; burst(m.x + Math.sin(a) * d, 0.3, m.z + Math.cos(a) * d, '#ff7a20', 3, 3, 0.7, 0.28, -2); });
}
// Minh Âm Bạo Kích: song đao quay, lốc âm thanh, kích nổ
function sonicBlastFx(m, p, K) {
  const g = game, fly = m.fly, hold = m.hold, near = Math.hypot(m.tx - g.L.x, m.tz - g.L.z) < 60;
  p.fighter.playAnim('throw', 0.5); spName(m.x, m.y + 2.9, m.z, K);
  const blades = [];
  for (const sd of [-1, 1]) {
    const b = new THREE.Group(), bl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 1.0), bmat('#e8e8f4')), gold = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.16), bmat('#e7b94b')); gold.position.z = -0.5; bl.position.z = 0.1; b.add(bl, gold); blades.push(b);
    addFx(b, fly + hold + 0.1, (u) => {
      const t = u * (fly + hold + 0.1), f = Math.min(1, t / fly), x = m.x + (m.tx - m.x) * f, z = m.z + (m.tz - m.z) * f, y = m.y + 1.4 - 0.5 * f, orb = t > fly ? 1 : 0, a = t * 20 + sd * 3.14;
      b.position.set(x + Math.sin(a) * 1.6 * orb * sd, y + orb * 0.2, z + Math.cos(a) * 1.6 * orb * sd); b.rotation.set(0, a + 1.57, Math.sin(t * 6) * 0.3); if (t > fly + hold) b.visible = false;
      if (Math.random() < 0.5) burst(b.position.x, b.position.y, b.position.z, '#d84aff', 1, 1, 0.35, 0.12, 0);
    });
  }
  if (near) { tone(240, fly, 'square', 0.07, 700); }
  later(fly, () => {
    if (!game) return;
    for (let k = 0; k < 4; k++) { const R = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 36), bmat(k % 2 ? '#ffffff' : K.c, 0.8)); R.rotation.x = Math.PI / 2; const ph = k * 0.25; addFx(R, hold, (u) => { const w = (u + ph) % 1; R.position.set(m.tx, 0.2 + w * 3.4, m.tz); R.scale.setScalar(m.r * (0.35 + 0.65 * (1 - w * 0.4)) * (1 - u * 0.3)); R.rotation.z = u * 20; R.material = bmat(k % 2 ? '#ffffff' : K.c, 0.8 * (1 - u * 0.6)); }); }
    groundRing(m.tx, 0, m.tz, K.c, m.r, hold); warnDisk(m.tx, m.tz, m.r, hold, K.c);
    for (let i = 0; i < 12; i++) later(i * hold / 12, () => { if (!game) return; dmgText(m.tx + (Math.random() - 0.5) * m.r, 1.5 + Math.random() * 2, m.tz + (Math.random() - 0.5) * m.r, i % 2 ? '🎵' : '🎶', 'ammo'); if (near) tone(180 + i * 40, 0.12, 'sawtooth', 0.06, 0); });
  });
  later(fly + hold, () => {
    if (!game) return;
    for (let k = 0; k < 5; k++) groundRing(m.tx, 0, m.tz, k % 2 ? '#ffffff' : K.c, m.r * (0.5 + k * 0.28), 0.4 + k * 0.1);
    burst(m.tx, 1.2, m.tz, '#ffffff', 30, 11, 0.7, 0.2, 0); burst(m.tx, 1.2, m.tz, K.c, 40, 9, 0.8, 0.22, 0);
    if (near) { g.shake = Math.max(g.shake, 0.9); sfx.boom && sfx.boom(1); noise(0.7, 0.4, 500); tone(60, 0.7, 'sine', 0.2, -20); }
  });
}
function bolt(x, z, color) { zigzag3(x, 18, z, x, 0, z, color); zigzag3(x + 0.1, 18, z, x, 0, z, '#ffffff'); burst(x, 0.4, z, color, 18, 7, 0.5, 0.13, 5); if (Math.hypot(x - game.L.x, z - game.L.z) < 35) { noise(0.25, 0.3, 3500); tone(90, 0.3, 'sawtooth', 0.12, -40); } }
function zigzag(x1, y, z1, x2, z2, color) { for (let i = 0; i < 3; i++) zigzag3(x1, y + (i - 1) * 0.4, z1, x2, y, z2, i === 1 ? '#ffffff' : color); }
function zigzag3(x1, y1, z1, x2, y2, z2, color, k = 1) {
  const n = 12, grp = new THREE.Group(), pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n, j = i === 0 || i === n ? 0 : 0.8 * k; pts.push(new THREE.Vector3(x1 + (x2 - x1) * u + (Math.random() - 0.5) * j, y1 + (y2 - y1) * u + (Math.random() - 0.5) * j, z1 + (z2 - z1) * u + (Math.random() - 0.5) * j)); }
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { const d = pts[i + 1].clone().sub(pts[i]), l = d.length(); const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * k, 0.07 * k, l, 5), bmat(color)); seg.position.copy(pts[i]).addScaledVector(d, 0.5); seg.quaternion.setFromUnitVectors(up, d.normalize()); grp.add(seg); }
  addFx(grp, 0.28, (u) => { grp.visible = u < 0.4 || Math.sin(u * 40) > 0; });
}
function crystal(x, z, color) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 5), bmat(color, 0.7)); c.position.set(x, 0, z); c.rotation.z = (Math.random() - 0.5) * 0.7; addFx(c, 1.1, (u) => { c.position.y = u < 0.3 ? -0.9 + u / 0.3 * 1.7 : 0.8; c.scale.setScalar(u > 0.8 ? (1 - u) * 5 : 1); }); }
function spName(x, y, z, K) { dmgText(x, y, z, K.icon + ' ' + K.name + '!', 'spn'); const el = document.body.lastElementChild; if (el && el.classList.contains('spn')) el.style.setProperty('--c', K.ui || K.c); }
function swapWeapon(slot) {
  const g = game, L = g.L, me = g.me;
  if (!me.alive || slot === L.slot || me.fighter.attacking || L.stunT > 0 || L.freezeT > 0 || L.swapT > 0) return;
  L.slot = slot; me.slot = slot; me.fighter.setSlot(slot); L.swapT = 0.4; sendState(true); sfx.tick(); updateHud();
}
function tryDash() {
  const g = game, L = g.L, me = g.me;
  if (!me.alive || L.rush || L.veh || L.dashCd > 0 || L.stunT > 0 || L.freezeT > 0 || L.rootT > 0 || performance.now() < g.cdEnd || g.over) return;
  let dx = Math.hypot(L.vx, L.vz) > 0.5 ? L.vx : Math.sin(L.yaw), dz = Math.hypot(L.vx, L.vz) > 0.5 ? L.vz : Math.cos(L.yaw);
  const l = Math.hypot(dx, dz) || 1; L.dvx = (dx / l) * 18; L.dvz = (dz / l) * 18; L.dashT = 0.22; L.dashCd = 1.1 * ((S.PASSIVE[g.me.profile.outfit] || {}).dashCd || 1); sfx.dash();
  burst(L.x, L.y + 0.2, L.z, '#ffffff', 8, 3, 0.4, 0.13, 2);
  L.dashAt = g.t;
}

function updateRemote(p, dt) {
  const k = Math.min(1, dt * 14);
  p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k; p.yaw = lerpAngle(p.yaw, p.tyaw, k);
}
function updateGame(dt) {
  const g = game; g.t += dt;
  // đếm ngược
  const rem = (g.cdEnd - performance.now()) / 1000;
  const c = $('count');
  if (rem > 0) { const n = Math.ceil(rem); c.style.display = 'block'; c.textContent = n; if (n !== g.lastCount) { g.lastCount = n; sfx.tick(); } }
  else if (g.lastCount !== 0) { g.lastCount = 0; c.textContent = 'CHIẾN!'; sfx.go(); setTimeout(() => (c.style.display = 'none'), 900); }
  // timers
  for (let i = g.timers.length - 1; i >= 0; i--) { const t = g.timers[i]; t.t -= dt; if (t.t <= 0) { g.timers.splice(i, 1); try { t.fn(); } catch (e) { console.error(e); } if (!game) return; } }
  if (g.demo) { g.L.spCd = Math.min(g.L.spCd, 1.2); g.L.rCd = Math.min(g.L.rCd, 1.2); } // demo: hồi chiêu nhanh
  updateLocal(dt);
  const fpOn = view.fp && g.me && g.me.alive;
  for (const p of g.players.values()) {
    if (p !== g.me) updateRemote(p, dt);
    const f = p.fighter;
    const pv = p.veh && p.alive ? g.veh.get(p.veh) : null, PV = pv ? VEH[pv.k] : null;
    if (!p.alive && p.wchair) { p.wchair = false; if (p === g.me) g.L.wchair = false; } // gục thì rời xe lăn
    const chairOn = !!p.wchair && p.alive && !PV, horseOn = !!p.horse && p.alive && !PV; // Quan Vũ ngồi trên lưng Xích Thố
    f.group.position.set(p.x, p.y + (PV ? PV.seat - 0.84 : chairOn ? 0.53 - 0.83 * f.group.scale.y : horseOn ? 0.47 : 0), p.z); f.group.rotation.y = p.yaw;
    f.group.visible = true;
    // người khác đang tàng hình: ẩn hoàn toàn (đồng đội vẫn thấy mờ)
    if (p !== g.me && p.alive) {
      const inv = (p.flags & C.F_INVIS) > 0 && !isAlly(p); f.group.visible = !inv;
      if (inv && p.sp > 0.3 && Math.random() < 0.04) burst(p.x, p.y + 1, p.z, '#b08aff', 1, 1, 0.4, 0.08, 0);
    }
    if (p === g.me && fpOn) f.group.visible = false; // góc nhìn thứ nhất: ẩn thân mình
    const god = p.alive && (p === g.me ? g.L.godT > 0 : (p.flags & C.F_GOD) > 0);
    if (god && !f.bubble) {
      f.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffe07a', transparent: true, opacity: 0.28, depthWrite: false }));
      f.bubble.position.y = 1.05; if (f.big) { f.bubble.scale.setScalar(f.big.tag); f.bubble.position.y *= f.big.tag; } f.group.add(f.bubble);
    }
    if (f.bubble) { f.bubble.visible = god; if (god) { f.bubble.material.opacity = 0.22 + Math.sin(g.t * 8) * 0.08; f.bubble.rotation.y += dt * 2; } }
    if (p !== g.me && p.speedT > 0) { p.speedT -= dt; if (p.sp > 0.3 && Math.random() < 0.5 && f.group.visible) burst(p.x, p.y + 0.4 + Math.random(), p.z, '#ffe14d', 1, 1, 0.35, 0.12, 0); }
    const fxs = p === g.me ? g.L : p;
    if (p.profile && p.profile.outfit === 'ekko') ekkoShadowTick(p, dt);
    if (p !== g.me) for (const k of ['freezeT', 'bleedT', 'weakT', 'slowT']) if (p[k] > 0) p[k] -= dt;
    // biến hình: phóng to dần
    if (p !== g.me && p.buffT > 0) p.buffT -= dt;
    const bk = p === g.me ? g.L.buffK : p.buffK, on = p.alive && fxs.buffT > 0 && bk;
    const big = on ? bk.scale || 1 : 1;
    // Kaioken: hào quang đỏ hình ngọn lửa bùng cháy quanh người
    const auraC = (on && bk.aura) || (p.alive && p.kaio > 0 ? '#ff2a2a' : p.alive && p.divT > 0 ? '#a64aff' : null), aura = !!auraC && f.group.visible;
    if (aura && !f.kaio) {
      f.kaio = new THREE.Group(); f.group.add(f.kaio);
      for (const [w, h, o] of [[1, 1, 0.22], [0.78, 0.88, 0.34]]) { const pts = [[0.28, 0], [0.62, 0.35], [0.74, 0.95], [0.6, 1.6], [0.36, 2.15], [0.12, 2.55], [0, 2.75]].map(([x, y]) => new THREE.Vector2(x * w, y * h)); const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), new THREE.MeshBasicMaterial({ color: auraC, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.y = -0.05; f.kaio.add(m); }
    }
    if (f.kaio) { f.kaio.visible = !!aura; if (aura) { f.kaio.rotation.y += dt * 5; const k = 1 + Math.sin(g.t * 22) * 0.06; f.kaio.scale.set(k, 1 + Math.sin(g.t * 17) * 0.08, k); const lv = 1 + (p.kaio || 0) * 0.07; f.kaio.scale.multiplyScalar(lv); f.kaio.children.forEach((c, i) => { c.material.color.set(auraC); c.material.opacity = (i ? 0.34 : 0.22) + Math.sin(g.t * 30 + i) * 0.08; }); } }
    if (aura && Math.random() < dt * 30) burst(p.x + (Math.random() - 0.5) * 0.8, p.y + 0.2 + Math.random() * 2, p.z + (Math.random() - 0.5) * 0.8, Math.random() < 0.3 ? ((on && bk.auraHi) || (p.divT > 0 ? '#f0d8ff' : '#ffd0c0')) : auraC, 1, 1.4, 0.45, 0.12, -6);
    // Quái vật số 8: thay mô hình khi biến thân · Giải phóng sức mạnh: lửa cam bốc quanh người
    if (f.wobj) f.wobj.visible = !(on && bk.titan);
    const morph = (on && bk.morph) || null; if ((f.morphId || null) !== morph && f.setMorph) f.setMorph(morph);
    // Bản năng vô cực: người lả lướt qua lại, bạc lấp lánh
    const ui = !!(on && bk.dodgeAll);
    p.dodgeT = Math.max(0, (p.dodgeT || 0) - dt);
    if (ui) { f.lean.position.x = Math.sin(g.t * 4.2) * 0.16 + (p.dodgeS || 1) * Math.sin((p.dodgeT / 0.35) * Math.PI) * 0.8; f.lean.rotation.z = Math.sin(g.t * 3.1) * 0.13 - f.lean.position.x * 0.22; if (Math.random() < dt * 28) burst(p.x + (Math.random() - 0.5), p.y + Math.random() * 2.2, p.z + (Math.random() - 0.5), Math.random() < 0.5 ? '#ffffff' : '#bcd4ff', 1, 1.2, 0.5, 0.1, -3); f.uiOn = true; }
    else if (f.uiOn) { f.lean.position.x = 0; f.lean.rotation.z = 0; f.uiOn = false; }
    if (f.setLook) f.setLook(!p.alive ? null : (on && bk.look) || (p.profile.outfit === 'strawhat' && p.form ? 'gear' + (p.form + 1) : p.profile.outfit === 'foxninja' && p.form ? 'fox' + p.form : null)); // Tam kiếm phái · Gear 2–5 · Naruto
    const susOn = !!(on && bk.susanoo);
    if (susOn && !p.susan) { p.susan = buildSusanoo(); f.group.add(p.susan); p.susan.scale.setScalar(0.05); }
    if (p.susan) {
      if (!susOn) { f.group.remove(p.susan); p.susan = null; }
      else {
        const s = p.susan.scale.x + (1 - p.susan.scale.x) * Math.min(1, dt * 5); p.susan.scale.setScalar(s); p.susan.visible = f.group.visible;
        p.susanSwing = Math.max(0, (p.susanSwing || 0) - dt);
        const arm = p.susan.userData.arm; arm.rotation.x = p.susanSwing > 0 ? -2.0 + (1 - p.susanSwing / 0.45) * 2.6 : Math.sin(g.t * 2) * 0.05;
        if (Math.random() < dt * 25) burst(p.x + (Math.random() - 0.5) * 3, p.y + Math.random() * 4.5, p.z + (Math.random() - 0.5) * 3, Math.random() < 0.5 ? '#9a4aff' : '#d8a8ff', 1, 1.5, 0.6, 0.17, -4);
      }
    }
    if (p !== g.me && p.powT > 0) p.powT -= dt;
    if (p.divT > 0) p.divT -= dt;
    if (p.rageT > 0) { // Levi: sét đen quanh người, mắt đỏ
      p.rageT -= dt;
      if (p.alive && f.group.visible && Math.random() < dt * 16) { const a = Math.random() * 6.28, b = a + (Math.random() - 0.5) * 1.6, y = p.y + 0.15 + Math.random() * 1.8; zigzag3(p.x + Math.sin(a) * 0.55, y, p.z + Math.cos(a) * 0.55, p.x + Math.sin(b) * 0.62, y + (Math.random() - 0.5) * 0.8, p.z + Math.cos(b) * 0.62, p.rageCol === '#4ab8ff' ? '#9ae0ff' : '#050407', 0.16); }
    }
    const heroEye = f.heroEye && f.heroEye.until > g.t ? f.heroEye.c : null; // mắt phát sáng do heroes.js đặt (Deku Full Cowl)
    if (f.setRage) f.setRage(p.rageT > 0 || !!f.qinOn || !!heroEye, p.rageT > 0 ? p.rageCol : heroEye || '#ffffff'); // Tần Thủy Hoàng Z: mắt sáng trắng
    const nim = p.profile && p.profile.outfit === 'monkeyking';
    f.hover = !!p.hover && p.alive && !nim; // Ngộ Không: đứng trên mây, không nằm bay
    if (nim) nimbusTick(p, f, dt);
    if (f.hover && f.group.visible && Math.random() < dt * 45) { const s = Math.random() < 0.5 ? -0.13 : 0.13; burst(p.x + Math.cos(p.yaw) * s, p.y + 0.05, p.z - Math.sin(p.yaw) * s, Math.random() < 0.5 ? '#ffd27a' : '#9ae8ff', 1, 0.6, 0.25, 0.09, 14); }
    if (p.alive && fxs.powT > 0 && !(p.rageT > 0) && !(p.divT > 0) && f.group.visible && Math.random() < dt * 40) burst(p.x + (Math.random() - 0.5) * 1.1, p.y + 0.3 + Math.random() * 2.2 * (f.buffS || 1), p.z + (Math.random() - 0.5) * 1.1, Math.random() < 0.35 ? '#ffe14d' : '#ff6a1a', 1, 1.6, 0.5, 0.16, -7);
    f.buffS = (f.buffS || 1) + (big - (f.buffS || 1)) * Math.min(1, dt * 7);
    // to + vạm vỡ: chiêu cường hoá (bulk) và dạng biến hình (Gear 4, Ultra Ego…)
    const FM = p.form ? S.formsOf(p.profile.outfit)[p.form] || {} : {}, bulkT = ((on && bk.bulk) || 1) * (FM.bulk || 1);
    f.bulkS = (f.bulkS || 1) + (bulkT - (f.bulkS || 1)) * Math.min(1, dt * 7); f.formS = (f.formS || 1) + ((FM.scale || 1) - (f.formS || 1)) * Math.min(1, dt * 7);
    { const s = f.baseScale * f.buffS * f.formS; f.group.scale.set(s * f.bulkS, s, s * f.bulkS); }
    if (big > 1 && Math.random() < dt * 9) burst(p.x, p.y + Math.random() * 3, p.z, bk.c, 1, 1, 0.7, 0.16, -2);
    const iced = p.alive && fxs.freezeT > 0;
    if (iced && !f.ice) { f.ice = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 2.3, 7), new THREE.MeshBasicMaterial({ color: '#a8ecff', transparent: true, opacity: 0.42, depthWrite: false })); f.ice.position.y = 1.15; if (f.big) { f.ice.scale.setScalar(f.big.tag); f.ice.position.y *= f.big.tag; } f.group.add(f.ice); }
    if (f.ice) f.ice.visible = iced;
    if (p.alive && f.group.visible) {
      if (fxs.bleedT > 0 && Math.random() < dt * 14) burst(p.x, p.y + 0.9 + Math.random() * 0.6, p.z, '#c00c24', 1, 0.8, 0.5, 0.1, 9);
      if (fxs.weakT > 0 && Math.random() < dt * 8) burst(p.x, p.y + 1.9, p.z, '#a050f0', 1, 0.6, 0.6, 0.1, 3);
      if (p.form) formFx(p, dt);
    }
    f.update(iced ? 0 : dt, { speed: PV || chairOn || horseOn ? 0 : p.sp, grounded: PV ? true : p === g.me ? g.L.grounded : (p.flags & C.F_GROUND) > 0 || p.y < 0.1, blocking: !PV && (p.flags & C.F_BLOCK) > 0, dash: !PV && (p.flags & C.F_DASH) > 0, ride: PV ? (pv.k === 'car' ? 'car' : true) : chairOn ? 'chair' : horseOn ? true : false, wheel: p.sp });
    if (f.dragR && (f.dragK || 0) > 0.8 && p.sp > 0.3 && f.wobj && Math.random() < 0.45) { (f.wobj.userData.inner || f.wobj).localToWorld(_dragV.set(0.14, 1.65, 0)); if (_dragV.y < p.y + 0.7) burst(_dragV.x, Math.max(p.y, _dragV.y) + 0.05, _dragV.z, Math.random() < 0.5 ? '#ffd070' : '#5ae8ff', 2, 2.5, 0.25, 0.06, 8); } // kéo lê kiếm toé lửa
    updateWheelchair(p, chairOn, f);
  }
  // phương tiện: đi theo người cưỡi, xe trống nội suy theo server
  for (const v of g.veh.values()) {
    const r = v.rider && g.players.get(v.rider);
    if (r && r.alive) { v.x = r.x; v.z = r.z; v.yaw = r.yaw; v.y = r.y; }
    else { const kk = Math.min(1, dt * 10); v.x += (v.tx - v.x) * kk; v.z += (v.tz - v.z) * kk; v.yaw = lerpAngle(v.yaw, v.tyaw, kk); v.y = 0; }
    const spd = Math.hypot(v.x - v.px, v.z - v.pz) / Math.max(dt, 1e-3); v.px = v.x; v.pz = v.z;
    const sz = VEH[v.k].sz || 0;
    v.obj.position.set(v.x - Math.sin(v.yaw) * sz, v.y || 0, v.z - Math.cos(v.yaw) * sz); v.obj.rotation.y = v.yaw;
    v.obj.userData.update(dt, Math.min(spd, 25)); v.obj.userData.ring.visible = !v.rider;
    if (r && (v.k === 'moto' || v.k === 'car') && spd > 4 && Math.random() < 0.3) burst(v.x - Math.sin(v.yaw) * 1.5, 0.3, v.z - Math.cos(v.yaw) * 1.5, '#bbbbbb', 1, 1, 0.5, 0.14, -0.5);
  }
  // quái
  for (const o of [...g.mobs.values()]) {
    if (o.alive) updateRemote(o, dt);
    const f = o.fighter;
    f.group.position.set(o.x, o.y, o.z); f.group.rotation.y = o.yaw;
    if (o.spinT > 0) { // Kẻ Hủy Diệt Giấc Mơ xoay tròn chém
      o.spinT -= dt; f.group.rotation.y = o.yaw + g.t * 16;
      if (Math.random() < dt * 9 && !(o.invisT > 0)) crescent(o.x, 0, o.z, g.t * 16, Math.random() < 0.5 ? '#ff6aa8' : '#ffffff', 3.4, 140, (Math.random() - 0.5) * 0.8, 0.22, 1.6 + Math.random() * 1.4);
    }
    if (o.invisT > 0) { o.invisT -= dt; if (o.alive && o.sp > 0.3 && Math.random() < dt * 3) burst(o.x, 1.5 + Math.random() * 2, o.z, '#ffb7d0', 1, 1, 0.6, 0.12, 1); } // chỉ còn vài cánh hoa rơi
    f.group.visible = !(o.alive && o.invisT > 0);
    f.update(dt, { speed: o.sp, grounded: o.y < 0.1 });
    if (o.k === 'boss' && o.khomau && o.alive && Math.random() < dt * 14) burst(o.x + (Math.random() - 0.5) * 2, o.y + 0.5 + Math.random() * 3.5, o.z + (Math.random() - 0.5) * 2, Math.random() < 0.7 ? '#c0101a' : '#2a0a0a', 1, 1.5, 0.7, 0.2, -5); // khói máu bốc lên
    if (o.k === 'boss' && f.aura) { f.aura.rotation.y += dt; f.aura.scale.setScalar(1 + Math.sin(g.t * (o.enraged ? 10 : 4)) * 0.06); f.aura.visible = o.alive; }
    if (!o.alive && o.removeAt && g.t > o.removeAt) removeMob(o);
  }
  // vũ khí dưới đất + gợi ý nhặt
  g.nearDrop = null; g.nearVeh = null;
  let nd = 2.6, nv = 3.6;
  for (const d of g.drops.values()) {
    d.update(g.t);
    if (g.me && g.me.alive && !g.L.veh && !S.SIG_WEAPON[g.me.profile.outfit]) { const dd = Math.hypot(d.x - g.L.x, d.z - g.L.z); if (dd < nd) { nd = dd; g.nearDrop = d; } }
  }
  if (g.me && g.me.alive && !g.L.veh) for (const v of g.veh.values()) { if (v.rider) continue; const dd = Math.hypot(v.x - g.L.x, v.z - g.L.z) - (v.k === 'car' ? 1 : 0); if (dd < nv) { nv = dd; g.nearVeh = v; } }
  // rương vũ khí gần nhất (phải bấm R mới mở)
  g.nearChest = null; let nc = 2.4;
  const sigMe = g.me && S.SIG_WEAPON[g.me.profile.outfit];
  if (g.me && g.me.alive && !g.L.veh) for (const pk of g.pk.values()) { if (!pk.on || !(pk.k === 'mythic' || (pk.k === 'chest' && !sigMe))) continue; const dd = Math.hypot(pk.x - g.L.x, pk.z - g.L.z); if (dd < nc) { nc = dd; g.nearChest = pk; } }
  g.nearDropD = nd; g.nearVehD = nv; g.nearChestD = nc;
  const hint = $('hint');
  if (g.me && g.me.alive && g.L.veh) {
    hint.style.display = 'none'; // đang lái xe: không hiện nhắc "E xuống xe" nữa
  } else if (g.nearChest && nc <= nd && (!g.nearVeh || nc <= nv)) {
    const ws = g.me.profile.weapons, full = ws[0] !== 'fist' && ws[1] !== 'fist', cur = W[ws[g.L.slot]];
    hint.innerHTML = g.nearChest.k === 'mythic' ? '<kbd>F</kbd> Mở 🟥 <b>rương kỹ năng</b> (vào ô R / T)' : `<kbd>F</kbd> Mở 🎁 <b>rương vũ khí</b>` + (full ? ` <small>(thay ${weaponIcon(cur.key)} ${esc(cur.name)})</small>` : '');
    hint.style.display = 'block';
  } else if (g.nearDrop && (!g.nearVeh || nd <= nv)) {
    const w = W[g.nearDrop.w], ws = g.me.profile.weapons, full = ws[0] !== 'fist' && ws[1] !== 'fist';
    const cur = W[ws[g.L.slot]];
    const html = `<kbd>F</kbd> Nhặt ${weaponIcon(w.key)} <b>${esc(w.name)}</b>` + (w.type === 'ranged' ? ` · 🔸${g.nearDrop.a} đạn` : '') + (full ? ` <small>(thay ${weaponIcon(cur.key)} ${esc(cur.name)})</small>` : '');
    hint.innerHTML = html;
    hint.style.display = 'block';
  } else if (g.nearVeh) {
    const V = VEH[g.nearVeh.k];
    hint.innerHTML = `<kbd>F</kbd> Lên ${V.icon} <b>${esc(V.name)}</b>`; hint.style.display = 'block';
  } else hint.style.display = 'none';
  // đạn
  for (const [id, pr] of g.projs) {
    pr.vy -= pr.grav * dt; pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.z += pr.vz * dt; pr.life -= dt;
    pr.mesh.position.set(pr.x, pr.y, pr.z);
    if (pr.mesh.userData.trail && Math.random() < 0.7) burst(pr.x, pr.y, pr.z, pr.mesh.userData.trail, 1, 0.6, 0.45, 0.16, -0.5);
    if (pr.mesh.userData.spin) pr.mesh.userData.spin.rotation.y += dt * 30; else pr.mesh.lookAt(pr.x + pr.vx, pr.y + pr.vy, pr.z + pr.vz);
    if (pr.mesh.userData.pulse) pr.mesh.userData.pulse.forEach((h, i) => h.scale.setScalar(1 + Math.sin(g.t * 18 + i * 2) * 0.12));
    if (pr.mesh.userData.tick) pr.mesh.userData.tick(dt, pr);
    if (pr.life < -1) { g.scene.remove(pr.mesh); g.projs.delete(id); }
  }
  // fx + hạt
  for (let i = g.fxs.length - 1; i >= 0; i--) { const f = g.fxs[i]; f.t += dt; const u = Math.min(1, f.t / f.life); f.fn(u); if (u >= 1) { g.scene.remove(f.obj); g.fxs.splice(i, 1); } }
  for (let i = g.parts.length - 1; i >= 0; i--) {
    const p = g.parts[i]; p.life -= dt; p.vy -= p.grav * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
    p.m.scale.setScalar(Math.max(0.001, p.size * (p.life / p.max)));
    if (p.life <= 0 || p.m.position.y < 0) { g.scene.remove(p.m); g.parts.splice(i, 1); }
  }
  g.mapObj.update(g.t, dt);
  zombieUpdate(g, dt);
  const noChest = g.me && S.SIG_WEAPON[g.me.profile.outfit]; // nhân vật nguyên tác: ẩn rương vũ khí
  for (const pk of g.pk.values()) { pk.obj.visible = pk.on && !(noChest && (pk.k === 'chest' || pk.k === 'ammo')); if (pk.obj.visible && pk.obj.userData.update) pk.obj.userData.update(g.t); }
  updateCamera(dt); updateTags(); updateHud();
  if (g.focus) { g.mapObj.follow(g.focus.x, g.focus.z); g.mapObj.fadeHouses(g.focus.x, g.focus.z, g.cam.position.x, g.cam.position.z, dt, g.focus.y || 0, g.cam.position.y); }
  drawMini();
}
function updateCamera(dt) {
  const g = game, cam = g.cam; let target = g.me;
  if (!g.me || !g.me.alive) {
    let s = g.players.get(g.specId);
    if (!s || !s.alive) { s = [...g.players.values()].find((p) => p.alive) || g.me; g.specId = s ? s.id : 0; }
    target = s;
    if (s) $('spect').textContent = (g.respawnAt ? '⏳ Hồi sinh ở ' + (g.map.zm ? 'nhà an toàn' : 'tế đàn') + ' sau ' + Math.max(0, Math.ceil((g.respawnAt - performance.now()) / 1000)) + ' giây · ' : '') + '👁 Đang xem: ' + s.name + '  (nhấp chuột để đổi người)';
  }
  if (!target) return;
  g.focus = { x: target.x, z: target.z };
  // mức ngắm + zoom
  const mine = target === g.me && g.me.alive;
  view.aim += ((mine && g.L.aiming ? 1 : 0) - view.aim) * Math.min(1, dt * 12);
  const wk = g.me ? g.me.profile.weapons[g.L.slot] : '';
  view.zoom = (W[wk] && W[wk].scope) || 1.6;
  const zf = (2 * Math.atan(Math.tan((66 * Math.PI) / 360) / view.zoom) * 180) / Math.PI; // x6 ≈ 12.4°
  const fov = 66 + (zf - 66) * view.aim;
  if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  const tv = target.veh ? g.veh.get(target.veh) : null, seatUp = tv ? VEH[tv.k].seat - 0.84 : 0;
  const BG = target.fighter.big; g.bigK = (g.bigK || 0) + ((BG ? 1 : 0) - (g.bigK || 0)) * Math.min(1, dt * 6); if (BG) g.bigV = BG; // thân máy khổng lồ (Cyberskeleton): camera nâng lên, lùi ra
  const bigUp = g.bigV ? g.bigV.up * g.bigK : 0, bigBack = g.bigV ? g.bigV.back * g.bigK : 0;
  const px = target.x, py = target.y + 1.55 * (target.fighter.buffS || 1) + seatUp + bigUp, pz = target.z;
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx;
  g.shake = Math.max(0, g.shake - dt * 1.6);
  const sh = g.shake * 0.25;
  if (view.fp && mine) { // GÓC NHÌN THỨ NHẤT
    const pitch = -camElev, cpp = Math.cos(pitch), ey = py + 0.12;
    cam.position.set(px + fx * 0.28 + (Math.random() - 0.5) * sh, ey + (Math.random() - 0.5) * sh, pz + fz * 0.28 + (Math.random() - 0.5) * sh);
    cam.lookAt(cam.position.x + fx * cpp * 10, ey + Math.sin(pitch) * 10, cam.position.z + fz * cpp * 10);
  } else {
    view.dk += (CAM_DIST[view.dl].k - view.dk) * Math.min(1, dt * 6); // P: Gần / Xa / Xa hơn, đổi mượt
    const dist = ((tv ? (tv.k === 'car' ? 7.5 : 6.2) : 5.4) + (target.fighter.buffS > 1 ? (target.fighter.buffS - 1) * 3.5 : 0) + bigBack) * view.dk - 2.8 * view.aim, cp = Math.cos(camElev), sp = Math.sin(camElev);
    const off = target === g.me ? 0.8 + 0.2 * view.aim : 0.0;
    cam.position.set(px - fx * dist * cp + rx * off + (Math.random() - 0.5) * sh, Math.max(0.35, py + dist * sp) + (Math.random() - 0.5) * sh, pz - fz * dist * cp + rz * off + (Math.random() - 0.5) * sh);
    cam.lookAt(px + rx * off, py + 0.1, pz + rz * off);
  }
  $('scope').style.opacity = W[wk] && W[wk].scope && view.aim > 0.6 ? 1 : 0;
  $('scopez').textContent = 'x' + view.zoom;
  $('cross').className = view.aim > 0.4 ? 'aim' : '';
  g.flash = Math.max(0, g.flash - dt * 3); $('vig').style.opacity = g.flash;
}
// biểu tượng nội tại (Yasuo: lốc 6 giây) trên thanh máu
function buffHtml(p) {
  const nowS = performance.now() / 1000, left = (p.yaEnd || 0) - nowS;
  let h = '';
  if (p.armor > 0 && (p.armorEnd || 0) > nowS) h += `<b class="bf ls" title="Giáp Kim cang">🛡️<i>${Math.ceil(p.armor)}</i><s style="--f:${(((p.armorEnd - nowS) / 4)).toFixed(2)}"></s></b>`;
  if ((p.tArmEnd || 0) > nowS && p.alive !== false) h += `<b class="bf" title="Giáp sấm sét: giảm 90% sát thương">⚡<i>${Math.ceil(p.tArmEnd - nowS)}</i><s style="--f:${((p.tArmEnd - nowS) / (p.tArmDur || 3)).toFixed(2)}"></s></b>`;
  return h + yaBuff(p, left);
}
function yaBuff(p, left) {
  if (p.yaN >= 2 && left > 0) return `<b class="bf ya" title="Nội tại lốc: Q lốc xoáy, E hất tung">🌪️<i>${Math.ceil(left)}</i><s style="--f:${(left / 6).toFixed(2)}"></s></b>`;
  if (p.yaN === 1 && left > 0) return '<b class="bf ya dim" title="Nội tại lốc 1/2">🌪️<i>1/2</i></b>';
  return '';
}
const setBuff = (el, h) => { if (el && el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } };
function updateTags() {
  const g = game;
  if (g.me) { // nội tại của chính mình: trên thanh máu dưới màn hình và trên đầu nhân vật
    const h = g.me.alive ? buffHtml(g.me) : ''; setBuff($('pbuffs'), h);
    if (!g.myTag || !g.myTag.isConnected) { g.myTag = document.createElement('div'); g.myTag.className = 'ptag mine'; g.myTag.innerHTML = '<div class="pb"></div>'; $('tags').appendChild(g.myTag); }
    setBuff(g.myTag.firstChild, h);
    if (h) { tmpV.set(g.me.x, g.me.y + 2.45 * (g.me.fighter.buffS || 1) * (g.me.fighter.big ? g.me.fighter.big.tag : 1), g.me.z).project(g.cam); g.myTag.style.display = tmpV.z > 1 ? 'none' : 'block'; g.myTag.style.transform = `translate(-50%,0) translate(${((tmpV.x * 0.5 + 0.5) * innerWidth).toFixed(0)}px,${((-tmpV.y * 0.5 + 0.5) * innerHeight).toFixed(0)}px)`; }
    else g.myTag.style.display = 'none';
  }
  const place = (p, h, maxD, pct) => {
    tmpV.set(p.x, p.y + h, p.z).project(g.cam);
    const d = Math.hypot(p.x - g.cam.position.x, p.z - g.cam.position.z);
    if (tmpV.z > 1 || d > maxD) { p.tag.style.display = 'none'; return; }
    p.tag.style.display = 'block'; p.tag.style.transform = `translate(-50%,-100%) translate(${((tmpV.x * 0.5 + 0.5) * innerWidth).toFixed(0)}px,${((-tmpV.y * 0.5 + 0.5) * innerHeight).toFixed(0)}px)`;
    p.tag.firstChild.nextSibling.firstChild.style.width = Math.max(0, pct) + '%';
  };
  for (const p of g.players.values()) {
    if (p === g.me || !p.alive) continue;
    const ally = isAlly(p);
    if ((p.flags & C.F_INVIS) && !ally) { p.tag.style.display = 'none'; continue; }
    const pv = p.veh ? g.veh.get(p.veh) : null;
    place(p, 2.3 * (p.fighter.buffS || 1) * (p.fighter.big ? p.fighter.big.tag : 1) + (pv ? VEH[pv.k].seat - 0.84 : 0), ally ? 140 : 70, (p.hp / (p.mh || C.HP)) * 100);
    p.tag.classList.toggle('ally', ally);
    setBuff(p.tag.lastChild, buffHtml(p));
  }
  for (const o of g.mobs.values()) if (o.tag && o.alive) place(o, o.tagH || 2.2, 40, (o.hp / o.max) * 100);
  // thanh máu boss khi ở gần
  const b = g.boss, bb = $('bossbar');
  if (b && b.alive && g.focus && Math.hypot(b.x - g.focus.x, b.z - g.focus.z) < 45) {
    bb.style.display = 'block'; $('bossfill').style.width = Math.max(0, (b.hp / b.max) * 100) + '%';
    $('bosshp').textContent = Math.ceil(b.hp) + ' / ' + b.max; bb.classList.toggle('enraged', !!b.enraged);
  } else bb.style.display = 'none';
  // bảng chỉ số boss (góc phải màn hình): luôn hiện khi boss còn sống
  const bs = $('bossst');
  if (!(b && b.alive)) { bs.style.display = 'none'; return; }
  {
    const key = [b.id, Math.ceil(b.hp), b.enraged ? 1 : 0, b.khomau ? 1 : 0].join('|');
    bs.style.display = 'block';
    if (bs.dataset.k !== key) {
      bs.dataset.k = key; const red = b.def ? Math.round((1 - 100 / (100 + b.def)) * 100) : 0, tags = [];
      if (b.enraged) tags.push('<i style="color:#ff6a5a">🔥 Cuồng nộ: ra chiêu nhanh hơn</i>');
      if (b.khomau) tags.push('<i style="color:#ff4a4a">🩸 Khô máu: sát thương ×2</i>');
      bs.innerHTML = `<h4>${BS[b.bt] ? BS[b.bt].icon + ' ' + esc(BS[b.bt].name) : 'Boss'}</h4>`
        + `<div><span>❤️ Máu</span><b>${Math.max(0, Math.ceil(b.hp))} / ${b.max}</b></div>`
        + `<div><span>⚔️ Tấn công</span><b>${b.atk || '–'}${b.khomau ? ' <em>×2</em>' : ''}</b></div>`
        + `<div><span>🛡️ Phòng thủ</span><b>${b.def || 0}</b></div>`
        + `<div><span>📉 Giảm sát thương nhận</span><b>${red}%</b></div>` + tags.join('');
    }
  }
}
function updateHud() {
  const g = game; if (!g || !g.me) return;
  const me = g.me, L = g.L;
  const mh = me.mh || C.HP;
  $('hpfill').style.width = Math.max(0, (me.hp / mh) * 100) + '%'; $('hptxt').textContent = Math.max(0, Math.round(me.hp)) + ' / ' + mh;
  const st = me.st || { hp: 0, atk: 0, spd: 0, def: 0 };
  for (const k in ST) { const el = $('st-' + k); if (el) el.lastChild.textContent = ST[k].fmt(st[k] || 0); }
  // máu / tấn công theo chỉ số gốc thật của nhân vật (nhân vật nguyên tác cao hơn) – khớp với thanh máu
  $('st-hp').lastChild.textContent = mh;
  { const buffA = L.buffT > 0 && L.buffK ? L.buffK.atk || 0 : 0, powA = L.powT > 0 ? L.powA || 0 : 0;
    const atk = (S.baseAtk(me) + (st.atk || 0)) * (me.form ? S.formMul(me) : 1) * (1 + buffA) * (1 + powA) * (1 + (L.kaio || 0) * SPS.orangegi.r.atk), up = buffA > 0 || powA > 0 || me.form > 0 || L.kaio > 0;
    const el = $('st-atk').lastChild; el.textContent = Math.round(atk) + (up ? ' ▲' : ''); el.style.color = up ? '#ff7a5a' : ''; }
  $('shfill').style.width = Math.max(0, (me.sh / C.SHIELD) * 100) + '%'; $('shfill').classList.toggle('broken', L.broken);
  [0, 1].forEach((i) => {
    const w = W[me.profile.weapons[i]], el = $('sl' + i);
    if (!el.dataset.w || el.dataset.w !== me.profile.weapons[i]) { el.dataset.w = me.profile.weapons[i]; el.innerHTML = `<kbd>${i + 1}</kbd><span>${weaponIcon(w.key)}</span><small>${esc(w.name)}</small><b class="am"></b><i></i>`; }
    el.classList.toggle('on', L.slot === i);
    const am = el.querySelector('.am'), ranged = w.type === 'ranged';
    am.textContent = ranged ? '🔸' + g.ammo[i] : '';
    am.classList.toggle('empty', ranged && g.ammo[i] <= 0);
    el.lastChild.style.height = (L.slot === i ? Math.min(100, (L.cd / w.cd) * 100) : 0) + '%';
  });
  $('dashfill').style.width = (100 - Math.min(100, (L.dashCd / 1.1) * 100)) + '%';
  if (touch.on) { // nút ngắm chỉ dùng cho vũ khí tầm xa: đổi sang cận chiến thì tự tắt ngắm
    const rangedNow = W[me.profile.weapons[L.slot]].type === 'ranged';
    $('taim').classList.toggle('on', mouse.r); $('taim').classList.toggle('melee', !rangedNow);
  }
  // 2 ô kỹ năng thần thoại (F, G)
  syHud();
  (isSylas() ? [['slsk', 'Z'], ['slsk2', 'V']] : [['slsk', 'R'], ['slsk2', 'T']]).forEach(([id, key], sl) => {
    const sk = $(id), k = g.skills[sl] || '', cd = L.skCd[sl];
    if (sk.dataset.k !== k) {
      sk.dataset.k = k;
      sk.innerHTML = k ? `<kbd>${key}</kbd><span>${SK[k].icon}</span><small>${esc(SK[k].name)}</small><em></em><i></i>` : `<kbd>${key}</kbd><span style="opacity:.35">🔒</span><small>${g.map && g.map.aram ? 'Lõi' : 'Rương đỏ'}</small><em></em><i></i>`;
    }
    sk.classList.toggle('has', !!k); sk.classList.toggle('ready', !!k && cd <= 0);
    sk.lastChild.style.height = (k ? Math.min(100, (cd / C.SKILL_CD) * 100) : 0) + '%';
    sk.querySelector('em').textContent = k && cd > 0 ? cd.toFixed(1) : '';
  });
  { const el = $('slsp'), K = SPS[me.profile.outfit], key = me.profile.outfit, cd = L.spCd;
    if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = K ? `<kbd>Q</kbd><span>${skillIconHTML(K)}</span><small>${esc(K.name)}</small><em></em><i></i>` : '<kbd>Q</kbd><span style="opacity:.35">🔒</span><small>Cần cosplay</small><em></em><i></i>'; el.style.setProperty('--c', K ? K.c : '#777'); }
    el.classList.toggle('ready', !!K && cd <= 0);
    el.lastChild.style.height = (K ? Math.min(100, (cd / K.cd) * 100) : 0) + '%';
    el.querySelector('em').textContent = K && cd > 0 ? Math.ceil(cd) : ''; }
  { const el = $('slr'), base = SPS[me.profile.outfit], K = base && base.r, cd = L.rCd;
    el.style.display = K ? 'flex' : 'none'; document.body.classList.toggle('hasr', !!K);
    if (K) {
      if (el.dataset.k !== K.name) { el.dataset.k = K.name; el.innerHTML = `<kbd>E</kbd><span>${skillIconHTML(K)}</span><small>${esc(K.name)}</small><em></em><i></i>`; el.style.setProperty('--c', K.c); }
      el.classList.toggle('ready', cd <= 0);
      el.lastChild.style.height = Math.min(100, (cd / K.cd) * 100) + '%';
      el.querySelector('em').textContent = cd > 0 ? Math.ceil(cd) : K.charges ? '×' + (L.rCh > 0 ? L.rCh : K.charges) : '';
    } }
  { const el = $('slt'), on = !!SY.outfits[me.profile.outfit], cd = L.tfCd || 0; // T: biến hình Saiyan (chỉ hiện với nhân vật Saiyan)
    el.style.display = on ? 'flex' : 'none';
    if (on) {
      const FS = S.formsOf(me.profile.outfit), nf = (me.form || 0) >= FS.length - 1 ? 0 : (me.form || 0) + 1, F = FS[nf], key = 'f' + nf;
      if (el.dataset.k !== key) { el.dataset.k = key; el.innerHTML = `<kbd>C</kbd><span>${nf ? '⚡' : '💨'}</span><small>${esc(nf ? F.short : 'Thường')}</small><em></em><i></i>`; el.style.setProperty('--c', nf ? F.aura : '#cccccc'); }
      el.classList.toggle('ready', cd <= 0); el.lastChild.style.height = Math.min(100, (cd / SY.cd) * 100) + '%'; el.querySelector('em').textContent = cd > 0 ? Math.ceil(cd) : '';
    } }
  if (cSkill()) { const el = $('slt'), K = cSkill(), cd = L.cCd || 0; // C: chiêu riêng (Độ Mixi, Levi)
    el.style.display = 'flex';
    if (el.dataset.k !== K.name) { el.dataset.k = K.name; el.innerHTML = `<kbd>C</kbd><span>${skillIconHTML(K)}</span><small>${esc(K.name)}</small><em></em><i></i>`; el.style.setProperty('--c', K.c); }
    const lk = K.needTitan && !titanNow(g.me); el.classList.toggle('ready', cd <= 0 && !lk); el.style.opacity = lk ? 0.45 : ''; el.lastChild.style.height = Math.min(100, (cd / K.cd) * 100) + '%'; el.querySelector('em').textContent = lk ? '🔒' : cd > 0 ? Math.ceil(cd) : K.charges ? (L.cCh > 0 ? L.cCh : K.charges) : ''; }
  { const el = $('slz'), K = zSkill(), cd = L.zCd || 0;
    el.style.display = K ? 'flex' : 'none';
    if (K) { if (el.dataset.k !== K.name) { el.dataset.k = K.name; el.innerHTML = `<kbd>Z</kbd><span>${skillIconHTML(K)}</span><small>${esc(K.name)}</small><em></em><i></i>`; el.style.setProperty('--c', K.c); }
      const lk = K.needTitan && !titanNow(g.me); el.classList.toggle('ready', cd <= 0 && !lk); el.style.opacity = lk ? 0.45 : ''; el.lastChild.style.height = Math.min(100, (cd / K.cd) * 100) + '%'; el.querySelector('em').textContent = lk ? '🔒' : cd > 0 ? Math.ceil(cd) : ''; } }
  { const el = $('slf'), cd = L.beerCd || 0; // F: uống bia
    if (!el.dataset.k) { el.dataset.k = 1; el.innerHTML = '<kbd>X</kbd><span>🍺</span><small>Uống bia</small><em></em><i></i>'; el.style.setProperty('--c', '#ffc63a'); }
    el.classList.toggle('ready', cd <= 0); el.lastChild.style.height = Math.min(100, (cd / C.BEER_CD) * 100) + '%'; el.querySelector('em').textContent = cd > 0 ? Math.ceil(cd) : ''; }
  updateTeam();
  // trạng thái hiệu ứng
  const bf = [];
  if (isSylas() && g.pburst > 0) bf.push('⛓️ Quật xích ×' + g.pburst);
  if (L.kaio) bf.push('🔴 Kaioken x' + L.kaio + ' (+' + Math.round(L.kaio * SPS.orangegi.r.atk * 100) + '% tấn công)');
  if (L.powT > 0) bf.push('💥 Sức mạnh +' + Math.round((L.powA || 1) * 100) + '% ' + L.powT.toFixed(1) + 's');
  if (L.buffT > 0) bf.push(((L.buffK || SPS[g.me.profile.outfit] || {}).label || '💪 Biến hình') + ' ' + L.buffT.toFixed(1) + 's');
  if (g.me.form) bf.push('⚡ ' + S.formsOf(g.me.profile.outfit)[g.me.form].name + ' +' + Math.round(g.me.form * SY.per * 100) + '% chỉ số');
  if (L.stunT > 0) bf.push('💫 Choáng ' + L.stunT.toFixed(1) + 's');
  if (L.invisT > 0) bf.push('👻 Tàng hình ' + L.invisT.toFixed(1) + 's');
  if (L.speedT > 0) bf.push('⚡ Chạy nhanh ' + L.speedT.toFixed(1) + 's');
  if (L.godT > 0) bf.push('🔰 Bất bại ' + L.godT.toFixed(1) + 's');
  if (L.freezeT > 0) bf.push('🧊 Đóng băng ' + L.freezeT.toFixed(1) + 's');
  if (L.slowT > 0) bf.push('🐌 Bị làm chậm ' + Math.round((1 - (L.slowK || 0.5)) * 100) + '% ' + L.slowT.toFixed(1) + 's');
  if ((g.me.baseProfile || g.me.profile).outfit === 'david') bf.push('🦾 Cyberware ' + (L.cyber || 0) + '/100' + ((L.cyber || 0) >= 100 ? ' – chiêu kế tiếp CƯỜNG HOÁ' : ''));
  if (L.markT > 0 && L.bleedT > 0) bf.push('🗡️ Sát kiếm: −10% máu/giây ' + L.bleedT.toFixed(1) + 's – bấm F uống bia!');
  else if (L.bleedT > 0) bf.push('🩸 Chảy máu ' + L.bleedT.toFixed(1) + 's');
  if (L.weakT > 0) bf.push('🥀 Giảm tấn công ' + L.weakT.toFixed(1) + 's');
  if (L.rootT > 0) bf.push('⛓️ Đứng im ' + L.rootT.toFixed(1) + 's');
  if (L.silT > 0) bf.push('🔇 Câm lặng ' + L.silT.toFixed(1) + 's');
  if (view.fp) bf.push('👁 Góc nhìn thứ nhất (O)');
  $('buffs').textContent = bf.join('  ·  ');
  $('invisfx').style.opacity = L.invisT > 0 ? 1 : 0;
}

// bảng máu đồng đội (chỉ có ở chế độ đội)
function updateTeam() {
  const g = game, box = $('team'), mates = [...g.players.values()].filter(isAlly);
  box.style.display = mates.length ? 'flex' : 'none';
  const key = mates.map((p) => p.id).join(',');
  if (box.dataset.k !== key) {
    box.dataset.k = key;
    box.innerHTML = mates.map((p) => `<div class="tm" style="--c:${teamColor(p.team)}"><div><span>${esc(p.name)}</span><b></b></div><div class="hb"><i></i></div></div>`).join('');
  }
  mates.forEach((p, i) => {
    const el = box.children[i], mh = p.mh || C.HP, hp = p.alive ? Math.max(0, Math.round(p.hp)) : 0;
    const txt = p.alive ? hp + '/' + mh : '💀';
    const b = el.firstChild.lastChild;
    if (b.textContent !== txt) b.textContent = txt;
    el.lastChild.firstChild.style.width = Math.min(100, (hp / mh) * 100) + '%';
    el.classList.toggle('low', p.alive && hp / mh < 0.3);
    el.classList.toggle('dead', !p.alive);
  });
}

// nháy sáng 1 ô HUD (thay cho thông báo khi nhặt đồ)
function flashHud(id) { const el = $(id); if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

/* ============================================================ Khoá mục tiêu: V khoá / bấm lại đổi mục tiêu · B huỷ khoá */
const LOCK_R = 45, LOCK_KEEP = 60; // tầm khoá · quá tầm này thì tự huỷ
function lockOk(o, r) {
  const g = game, L = g.L;
  return !!o && o.alive && o !== g.me && !isAlly(o) && !(o.mob && o.owner === net.id) && !(!o.mob && (o.flags & C.F_INVIS)) && !(o.invisT > 0)
    && (g.players.get(o.id) === o || g.mobs.get(o.id) === o) && Math.hypot(o.x - L.x, o.z - L.z) <= r;
}
function lockFoes() {
  const g = game;
  return [...g.players.values(), ...g.mobs.values()].filter((o) => lockOk(o, LOCK_R));
}
function lockMarker() {
  const g = game; if (g.lockMk) return g.lockMk;
  const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#ff3a3a', transparent: true, opacity: 0.9, depthTest: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 32), mat); grp.add(ring);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 4), mat); cone.rotation.x = Math.PI; cone.position.y = 0.95; grp.add(cone);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.06), mat), a = (i * Math.PI) / 2; t.position.set(Math.sin(a) * 0.75, Math.cos(a) * 0.75, 0); t.rotation.z = -a; ring.add(t); }
  grp.renderOrder = 999; grp.traverse((m) => { m.renderOrder = 999; }); grp.visible = false;
  g.scene.add(grp); g.lockMk = grp; grp.userData.ring = ring; return grp;
}
function lockLabel(o) {
  let el = $('lockTag');
  if (!el) { el = document.createElement('div'); el.id = 'lockTag'; el.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);padding:4px 12px;border-radius:8px;background:rgba(0,0,0,.55);color:#ff6a6a;font:600 14px system-ui;pointer-events:none;z-index:20;display:none'; document.body.appendChild(el); }
  el.style.display = o ? 'block' : 'none'; if (o) el.textContent = '🎯 Đang khoá: ' + (o.name || 'Mục tiêu') + '   (V đổi · B huỷ)';
}
function lockNext() {
  const g = game, L = g.L; if (!g.me || !g.me.alive || g.over) return;
  const list = lockFoes(); if (!list.length) { lockClear(); return; }
  const cur = g.lockId ? ent(g.lockId) : null;
  let pick;
  if (!cur || !lockOk(cur, LOCK_KEEP)) { // khoá lần đầu: ưu tiên kẻ gần và nằm trước tầm nhìn
    const score = (o) => { let da = Math.atan2(o.x - L.x, o.z - L.z) - camYaw; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); return Math.hypot(o.x - L.x, o.z - L.z) + da * 12; };
    pick = list.sort((a, b) => score(a) - score(b))[0];
  } else { // đang khoá: chuyển sang kẻ kế tiếp theo khoảng cách (vòng lại từ đầu)
    const d = (o) => Math.hypot(o.x - L.x, o.z - L.z); list.sort((a, b) => d(a) - d(b));
    const others = list.filter((o) => o !== cur); if (!others.length) return;
    pick = list[(list.indexOf(cur) + 1) % list.length]; if (pick === cur || !pick) pick = others[0];
  }
  g.lockId = pick.id; lockMarker(); lockLabel(pick); sfx.blink();
}
function lockClear() { const g = game; if (!g) return; g.lockId = 0; if (g.lockMk) g.lockMk.visible = false; lockLabel(null); }
function lockTick(dt) {
  const g = game; if (!g || !g.lockId) return;
  const o = ent(g.lockId);
  if (!g.me || !g.me.alive || g.over || !lockOk(o, LOCK_KEEP)) { lockClear(); return; }
  const L = g.L, want = Math.atan2(o.x - L.x, o.z - L.z); let da = want - camYaw; da = Math.atan2(Math.sin(da), Math.cos(da));
  camYaw += da * Math.min(1, dt * 10); // camera (và hướng đánh) luôn bám theo mục tiêu
  const mk = lockMarker(), sc = (o.fighter && o.fighter.buffS) || 1, top = (o.k === 'boss' ? 4.6 : 2.3) * sc;
  mk.visible = true; mk.position.set(o.x, o.y + top + 0.35 + Math.sin(performance.now() / 200) * 0.08, o.z); mk.quaternion.copy(g.cam.quaternion);
  mk.userData.ring.rotation.z += dt * 2.5;
}

/* ============================================================ Input */
addEventListener('keydown', (e) => {
  if (!game) return;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  const L = game.L;
  if (!game.me) return;
  const V = L.veh && game.veh.get(L.veh) ? VEH[game.veh.get(L.veh).k] : null;
  if (e.code === 'Space' && locked() && game.me.alive && L.grounded && L.stunT <= 0 && !(L.freezeT > 0) && !(L.rootT > 0) && performance.now() >= game.cdEnd && (!V || V.jump) && !(L.wchair && !V)) { L.vy = V ? 10 : 8.3 * heroJumpMul(); L.grounded = false; L.airJ = 0; }
  else if (e.code === 'Space' && !e.repeat && locked() && game.me.alive && !L.grounded && !V && !L.airJ && !L.rush && !L.hover && L.stunT <= 0 && !(L.freezeT > 0) && !(L.rootT > 0) && !L.wchair && performance.now() >= game.cdEnd) { // nhảy lần 2 trên không
    L.airJ = 1; L.vy = 8.3 * heroJumpMul(); burst(L.x, L.y + 0.2, L.z, '#ffffff', 10, 4, 0.35, 0.1, 2); groundRing(L.x, L.y + 0.05, L.z, '#bfe6ff', 1.2, 0.3); if (!game.me.fighter.attacking) game.me.fighter.playAnim('flip', 0.45); sfx.jump();
  }
  if (e.code === 'KeyP') cycleCamDist();
  if (e.code === 'KeyO') { view.fp = !view.fp; if (!view.fp) camElev = Math.max(-0.3, camElev); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') tryDash();
  // 1/2 vũ khí · Q/E 2 chiêu nhân vật · F nhặt / mở rương / lên-xuống xe · R/T kỹ năng nhặt được · C kỹ năng đặc biệt (biến hình) · X uống bia · chuột phải khiên
  if (zombieKey(game, e.code)) return;
  if (game.coreOpts && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) { chooseCore(+e.code.slice(5) - 1); return; }
  if (e.code === 'Digit1') swapWeapon(0); if (e.code === 'Digit2') swapWeapon(1);
  if (e.code === 'Tab') swapWeapon(1 - L.slot);
  if (e.code === 'KeyF') tryPickup();
  if (e.code === 'KeyQ') { if (hammerK()) startHammer(); else castKey(() => trySpecial()); }
  if (e.code === 'KeyE') { if (orbK()) startOrb(); else castKey(() => skillR()); }
  const sy = isSylas(); // Sylas: C (Đồ vương) / Z (cướp chiêu) là chiêu của mình; 2 kỹ năng rương đỏ ở R / T (V vẫn là kỹ năng rương đỏ thứ hai)
  if (e.code === 'KeyZ') { if (sy) sySteal(); else castKey(() => tryZ()); } // Sylas: phím Z = cướp chiêu
  if (e.code === 'KeyV') { if (sy) trySkill(1); else lockNext(); } // V: khoá / đổi mục tiêu (Sylas: V vẫn là kỹ năng rương đỏ)
  if (e.code === 'KeyB') lockClear(); // B: huỷ khoá mục tiêu
  if (e.code === 'KeyR') castKey(() => trySkill(0));
  if (e.code === 'KeyT') castKey(() => trySkill(1));
  if (e.code === 'KeyL') toggleKda(); // bảng KDA
  if (e.code === 'KeyI' && game.demo) $('demobar').classList.toggle('mini'); // demo: thu gọn / hiện bảng chiêu
  if (e.code === 'KeyC') { if (sy) syKing(); else castKey(() => { if (cSkill()) tryC(); else tryTransform(); }); } // Sylas: phím C = Đồ vương
  if (e.code === 'KeyX') { if (game && game.me && game.me.profile.outfit === 'yasuo') tryWheelchair(); else if (game && game.me && game.me.profile.outfit === 'alistar') tryBell(); else tryBeer(); } // Yasuo: X = xe lăn
});
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyQ' && game && game.L && game.L.hamT) releaseHammer(); if (e.code === 'KeyE' && game && game.L && game.L.orbT) releaseOrb(); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; });
canvas.addEventListener('mousedown', (e) => {
  if (!game) return;
  if (document.pointerLockElement !== canvas) { if (!game.over) canvas.requestPointerLock(); return; }
  if (!game.me.alive) { cycleSpectate(); return; }
  if (e.button === 0) { mouse.l = true; tryAttack(); }
  if (e.button === 2) mouse.r = true;
});
addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
addEventListener('contextmenu', (e) => { if (game) e.preventDefault(); });
addEventListener('mousemove', (e) => {
  if (!game || document.pointerLockElement !== canvas) return;
  const sens = 1 + (1 / (view.zoom || 1.6) - 1) * view.aim;
  camYaw -= e.movementX * 0.0025 * sens; camElev = Math.max(view.fp ? -1.2 : -0.3, Math.min(1.2, camElev + e.movementY * 0.0022 * sens));
});
addEventListener('wheel', (e) => { if (game && game.me && document.pointerLockElement === canvas && !game.L.aiming) swapWeapon(1 - game.L.slot); }, { passive: true });
document.addEventListener('pointerlockchange', () => {
  if (!game) return;
  const locked = document.pointerLockElement === canvas;
  $('click2play').style.display = locked || game.over || game.demo ? 'none' : 'block';
  if (locked) { $('pause').style.display = 'none'; return; }
  // thoát khoá chuột (ESC / alt-tab) → hiện menu tạm dừng
  setTimeout(() => { if (game && document.pointerLockElement !== canvas && !game.over) $('pause').style.display = 'flex'; }, 80);
});
/* ============================================================ Cảm ứng */
// nửa trái: joystick di chuyển (xuất hiện tại chỗ chạm) · nửa phải: vuốt để xoay camera · nút bên phải: hành động
function goFullscreen() {
  if (!touch.on) return;
  const d = document.documentElement, rf = d.requestFullscreen || d.webkitRequestFullscreen;
  try { const p = rf && !document.fullscreenElement ? rf.call(d) : null; if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {}
}
if (touch.on) {
  const joy = $('joy'), knob = $('joyk'), JR = 55;
  canvas.addEventListener('touchstart', (e) => {
    if (!game) return;
    e.preventDefault(); audio();
    for (const t of e.changedTouches) {
      if (!game.me || !game.me.alive) { if (!game.over) cycleSpectate(); continue; }
      if (t.clientX < innerWidth * 0.45 && touch.joy === null) {
        touch.joy = t.identifier; touch.jox = t.clientX; touch.joz = t.clientY; touch.jx = touch.jy = 0;
        joy.style.display = 'block'; joy.style.left = t.clientX + 'px'; joy.style.top = t.clientY + 'px'; knob.style.transform = 'translate(-50%,-50%)';
      } else if (touch.look === null) { touch.look = t.identifier; touch.lx = t.clientX; touch.ly = t.clientY; }
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    if (!game) return;
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === touch.joy) {
        let dx = t.clientX - touch.jox, dy = t.clientY - touch.joz; const d = Math.hypot(dx, dy);
        if (d > JR) { dx *= JR / d; dy *= JR / d; }
        touch.jx = dx / JR; touch.jy = dy / JR;
        knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      } else if (t.identifier === touch.look) {
        const sens = 1 + (1 / (view.zoom || 1.6) - 1) * view.aim;
        camYaw -= (t.clientX - touch.lx) * 0.0065 * sens;
        camElev = Math.max(view.fp ? -1.2 : -0.3, Math.min(1.2, camElev + (t.clientY - touch.ly) * 0.0055 * sens));
        touch.lx = t.clientX; touch.ly = t.clientY;
      }
    }
  }, { passive: false });
  const endT = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === touch.joy) { touch.joy = null; touch.jx = touch.jy = 0; joy.style.display = 'none'; }
      if (t.identifier === touch.look) touch.look = null;
    }
  };
  canvas.addEventListener('touchend', endT); canvas.addEventListener('touchcancel', endT);
  // nút giữ: tấn công / ngắm / khiên
  document.querySelectorAll('#touchui [data-hold]').forEach((b) => {
    const set = (v) => {
      const a = b.dataset.hold;
      if (a === 'atk') { mouse.l = v; if (v && game && game.me && game.me.alive) tryAttack(); }
      else mouse.r = v; // nút khiên
      b.classList.toggle('on', v);
    };
    b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); audio(); set(true); }, { passive: false });
    b.addEventListener('touchend', (e) => { e.preventDefault(); set(false); }); b.addEventListener('touchcancel', () => set(false));
  });
  // nút bấm: giả lập phím
  document.querySelectorAll('#touchui [data-key]').forEach((b) => {
    const code = b.dataset.key;
    b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); audio(); b.classList.add('on'); dispatchEvent(new KeyboardEvent('keydown', { code })); }, { passive: false });
    const up = (e) => { if (e) e.preventDefault(); b.classList.remove('on'); dispatchEvent(new KeyboardEvent('keyup', { code })); };
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', () => up());
  });
  $('tfull').addEventListener('touchstart', (e) => { e.preventDefault(); goFullscreen(); }, { passive: false });
  // nút ngắm (mép phải): chạm để bật/tắt, ngón cái vẫn rảnh để vuốt ngắm
  $('taim').addEventListener('touchstart', (e) => {
    e.preventDefault(); e.stopPropagation(); audio();
    if (!game || !game.me) return;
    if (W[game.me.profile.weapons[game.L.slot]].type !== 'ranged') { toast('🎯 Chỉ ngắm được với vũ khí tầm xa'); return; }
    mouse.r = !mouse.r; updateHud();
  }, { passive: false });
  // chạm ô vũ khí để đổi vũ khí, chạm ô kỹ năng để dùng kỹ năng
  // chạm ô = bấm đúng phím như bàn phím (bấm xuống / thả ra): chiêu giữ để tụ lực (búa Thor, cầu Beerus), Sylas C/Z, phím X (xe lăn, chuông bò, bia)…
  [['slsp', 'KeyQ'], ['slr', 'KeyE'], ['slz', 'KeyZ'], ['slw', 'KeyC'], ['slh', 'KeyZ'], ['slt', 'KeyC'], ['slf', 'KeyX'], ['sl0', 'Digit1'], ['sl1', 'Digit2'], ['slsk', 'KeyR'], ['slsk2', 'KeyT']].forEach(([id, code]) => {
    const el = $(id);
    const up = () => { el.classList.remove('tap'); if (keys[code]) dispatchEvent(new KeyboardEvent('keyup', { code })); };
    el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); audio(); el.classList.add('tap'); if (game && game.me && game.me.alive) dispatchEvent(new KeyboardEvent('keydown', { code })); }, { passive: false });
    el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
  });
  $('tpause').addEventListener('touchstart', (e) => { e.preventDefault(); if (game && !game.over) $('pause').style.display = 'flex'; }, { passive: false });
  // vào trận → tự bật toàn màn hình (cần thao tác chạm của người chơi)
  for (const id of ['btn-quick', 'btn-create', 'btn-start', 'btn-join']) $(id).addEventListener('click', goFullscreen);
}
function cycleSpectate() {
  const alive = [...game.players.values()].filter((p) => p.alive); if (!alive.length) return;
  const i = alive.findIndex((p) => p.id === game.specId); game.specId = alive[(i + 1) % alive.length].id;
}

/* ============================================================ Vòng lặp chính */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (gfx.fps && now - last < 1000 / gfx.fps - 1.5) return; // giới hạn FPS: bỏ qua khung hình thừa
  fpsTick(now);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (game && screen === 'game') {
    try { updateGame(dt); hammerTick(dt); orbTick(); lockTick(dt); } catch (e) { console.error(e); }
    renderer.render(game.scene, game.cam);
  } else {
    if ($('lockTag')) lockLabel(null); // rời trận: ẩn nhãn khoá mục tiêu
    pivot.rotation.y = pvState.yaw; if (!pvState.drag) pvState.yaw += dt * 0.35;
    if (pFighter) pFighter.update(dt, { speed: pvState.run ? 1 : 0, grounded: true, blocking: pvState.block });
    pRing.material.color.setHSL((now / 6000) % 1, 0.8, 0.65);
    renderer.render(pScene, pCam);
    if (bossView.open) renderBossView(dt);
  }
}

/* ============================================================ Khởi động */
// nút ⚙️: bấm để mở bảng chọn chất lượng đồ hoạ
initZombie({ send, burst, groundRing, warnDisk, lineWarn, boom, addFx, later, sfx, tone, noise });
initHeroes({ game: () => game, canvas: () => renderer.domElement, camYaw: () => camYaw, isFoe: (o) => o.alive && o !== game.me && !isAlly(o) && !(o.mob && o.owner === net.id) && !(!o.mob && (o.flags & C.F_INVIS)),
  send, sendState, updateHud, toast, burst, groundRing, warnDisk, lineWarn, boom, addFx, later, crescent, spName, sayLine, afterimage, zigzag3, dmgText, sfx, tone, noise, bolt, glowArc, impactFx });
buildGfxPanel(); applyGfx();
$('gfxbtn').onclick = (e) => { e.stopPropagation(); $('gfxpanel').classList.toggle('open'); };
addEventListener('mousedown', (e) => { if (!e.target.closest || !e.target.closest('#gfxset')) $('gfxpanel').classList.remove('open'); });
buildMenu(); wireMenu(); wireBoss(); renderStats(); rebuildPreview(); onResize(); setNet(); renderRooms();
setScreen('menu');
connect();
if (location.hash === '#vinhdanh') openHall(); // link mở thẳng Điện vinh danh
requestAnimationFrame(frame);
window.__brawl = { get game() { return game; } };
