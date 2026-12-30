// Dựng 6 bản đồ: bãi biển, khu phố, nghĩa trang, công viên, quán trà đá, công ty.
import * as THREE from 'three';
import { toon, M, G, put, geo, canvasTex, mergeStatic } from './gfx.js';

const S = window.SHARED;
const m = (g, c, o = {}) => M(g, c, { outline: false, ...o });
const DEG = Math.PI / 180;
const rnd = S.rng(777);

const THEMES = {
  neon:     { top: '#04020c', hor: '#2a0a48', fog: '#120a24', near: 30, far: 130, hemi: ['#c8a8ff', '#1a1030', 0.62], sun: ['#ff7ad8', 0.5, [-30, 50, 22]], ground: '#1c1a26', tile: 4 },
  space:    { top: '#000004', hor: '#0a1434', fog: '#0a1022', near: 45, far: 170, hemi: ['#dfe8ff', '#2a3040', 0.66], sun: ['#ffffff', 0.85, [30, 45, -20]], ground: '#5a6270', tile: 5 },
  zombie:   { top: '#2a1a1e', hor: '#c8744a', fog: '#7a5a50', near: 30, far: 120, hemi: ['#ffd8c0', '#3a3438', 0.6], sun: ['#ffb888', 0.7, [-35, 45, 25]], ground: '#4a463e', tile: 5 },
  tenkaichi: { top: '#2f8fe8', hor: '#cdeaff', fog: '#d4ecff', near: 60, far: 200, hemi: ['#ffffff', '#9ac870', 0.55], sun: ['#fff4d8', 0.85, [30, 55, 30]], ground: '#6cb04a', tile: 6 },
  italy:    { top: '#4a9ae6', hor: '#ffe9c4', fog: '#f4e2c4', near: 45, far: 165, hemi: ['#fff6e4', '#c8a070', 0.55], sun: ['#ffe4b0', 0.85, [35, 45, 20]], ground: '#a89a86', tile: 5 },
  beach:    { top: '#3d9bff', hor: '#cdeeff', fog: '#cfeaff', near: 45, far: 170, hemi: ['#ffffff', '#f0d9a0', 0.5], sun: ['#fff1cc', 0.8, [30, 55, 25]], ground: '#efd9a0', tile: 6 },
  street:   { top: '#080c26', hor: '#323a78', fog: '#20254f', near: 25, far: 115, hemi: ['#8d9cff', '#2a2a3a', 0.6], sun: ['#aab9ff', 0.55, [-25, 50, 20]], ground: '#2c2d33', tile: 5 },
  cemetery: { top: '#05050c', hor: '#2c2148', fog: '#151429', near: 8, far: 68, hemi: ['#6f7fb8', '#17171f', 0.5], sun: ['#9fb2ff', 0.6, [-30, 45, -25]], ground: '#2b3a2c', tile: 5 },
  park:     { top: '#4fa8ff', hor: '#e1f4ff', fog: '#dff2ff', near: 55, far: 190, hemi: ['#ffffff', '#9ad37a', 0.5], sun: ['#fff6df', 0.8, [-30, 60, 25]], ground: '#78bf5a', tile: 6 },
  tea:      { top: '#6f95dc', hor: '#ffc98a', fog: '#ffd8a8', near: 30, far: 125, hemi: ['#ffe9d0', '#d9a56a', 0.55], sun: ['#ffcf94', 0.8, [35, 32, -30]], ground: '#c8c0b0', tile: 4 },
  desert:   { top: '#3f97e8', hor: '#ffe2b0', fog: '#f6dcb0', near: 50, far: 170, hemi: ['#fff4e0', '#e0b070', 0.55], sun: ['#fff0d0', 0.9, [40, 60, 20]], ground: '#e3c07a', tile: 6 },
  forest:   { top: '#4f9ef0', hor: '#e9f7dc', fog: '#d6eccb', near: 38, far: 150, hemi: ['#ffffff', '#6fb855', 0.55], sun: ['#fff2d8', 0.82, [-30, 60, 25]], ground: '#5aa845', tile: 6 },
  jujutsu:  { top: '#2a1f5a', hor: '#ff9a6a', fog: '#c88aa0', near: 34, far: 140, hemi: ['#ffd8c8', '#5a4a6a', 0.6], sun: ['#ffb080', 0.75, [-40, 30, -30]], ground: '#8a8478', tile: 5 },
  stream:   { top: '#07041a', hor: '#3a1458', fog: '#1c0c30', near: 34, far: 135, hemi: ['#d8b0ff', '#2a1a40', 0.66], sun: ['#ffb8ec', 0.55, [-30, 50, 22]], ground: '#262033', tile: 4 },
  titan:    { top: '#1b1038', hor: '#d9854a', fog: '#6e4f78', near: 40, far: 150, hemi: ['#ffd2b0', '#46385a', 0.62], sun: ['#ffb070', 0.8, [-40, 34, 26]], ground: '#6e6275', tile: 5 },
  stadium:  { top: '#3f8fe8', hor: '#d8ecff', fog: '#dcecff', near: 70, far: 220, hemi: ['#ffffff', '#7ab85a', 0.55], sun: ['#fff6e0', 0.85, [30, 60, -20]], ground: '#4f9a3c', tile: 6 },
  aram:     { top: '#1c2c5a', hor: '#a8c8ea', fog: '#9ab8da', near: 50, far: 170, hemi: ['#eef6ff', '#4a5a7a', 0.68], sun: ['#e8f2ff', 0.8, [30, 55, -25]], ground: '#3a4660', tile: 5 },
  office:   { top: '#c4d2e6', hor: '#eef2f8', fog: '#e4e9f1', near: 34, far: 140, hemi: ['#ffffff', '#9aa4b8', 0.62], sun: ['#ffffff', 0.55, [18, 46, 14]], ground: '#8d97a8', tile: 4 },
};

function skyDome(t) {
  const tex = canvasTex(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, t.top); gr.addColorStop(0.55, t.hor); gr.addColorStop(1, t.hor);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(320, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  mesh.renderOrder = -10;
  return mesh;
}

function groundTexture(id, t) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = t.ground; g.fillRect(0, 0, w, h);
    const r = S.rng(id.length * 91);
    const dots = id === 'tea' ? 0 : 900;
    for (let i = 0; i < dots; i++) {
      const v = r() * 0.12 - 0.06;
      g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
    }
    if (id === 'tea') { // gạch lát vỉa hè
      g.strokeStyle = 'rgba(80,70,60,0.5)'; g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)'; g.fillRect(i * 64, j * 64, 64, 64); }
    }
    if (id === 'italy') { // đường lát đá cuội
      for (let j = 0; j < 10; j++) for (let i = -1; i < 9; i++) { const x = i * 32 + (j % 2) * 16, y = j * 25.6, v = r(); g.fillStyle = v < 0.5 ? `rgba(255,240,220,${v * 0.3})` : `rgba(60,45,35,${(v - 0.5) * 0.35})`; g.strokeStyle = 'rgba(70,55,42,0.55)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x + 1.5, y + 1.5, 29, 22.6, 8); g.fill(); g.stroke(); }
    }
    if (id === 'jujutsu') { // sân sỏi + đá lát
      for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(40,30,30,0.14)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 1.6, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(60,50,50,0.25)'; g.lineWidth = 2;
      for (let i = 0; i < 10; i++) { const x = r() * w, y = r() * h, s = 18 + r() * 20; g.strokeRect(x, y, s, s * 0.7); }
    }
    if (id === 'stream') { // sàn gạch đen bóng kẻ viền neon, vài ô LED sáng
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)'; g.fillRect(i * 64, j * 64, 64, 64); }
      const LED = ['rgba(255,58,200,0.28)', 'rgba(58,232,255,0.26)', 'rgba(160,90,255,0.24)'];
      for (let k = 0; k < 4; k++) { g.fillStyle = LED[k % 3]; g.fillRect(Math.floor(r() * 4) * 64 + 3, Math.floor(r() * 4) * 64 + 3, 58, 58); }
      g.strokeStyle = 'rgba(255,90,220,0.35)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    }
    if (id === 'neon') { // mặt đường ướt: vạch kẻ, vũng nước phản chiếu ánh neon hồng / xanh
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,240,180,0.35)'; for (let i = 0; i < 4; i++) g.fillRect(i * 64 + 30, 0, 4, h);
      const RF = ['rgba(255,58,200,0.22)', 'rgba(58,232,255,0.2)', 'rgba(160,90,255,0.18)'];
      for (let i = 0; i < 14; i++) { g.fillStyle = RF[i % 3]; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 22, 4 + r() * 8, 0, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let i = 0; i < 30; i++) { const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 6, h); g.stroke(); }
    }
    if (id === 'space') { // sàn thép tấm của trạm: ô vuông, đinh tán, vạch cảnh báo vàng đen
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'; g.fillRect(i * 64, j * 64, 64, 64); }
      g.strokeStyle = 'rgba(20,24,32,0.55)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
      g.fillStyle = 'rgba(30,34,44,0.6)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const [dx, dy] of [[6, 6], [58, 6], [6, 58], [58, 58]]) { g.beginPath(); g.arc(i * 64 + dx, j * 64 + dy, 2, 0, 7); g.fill(); }
      for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? 'rgba(255,200,40,0.4)' : 'rgba(20,20,20,0.4)'; g.fillRect(128 + k * 8, 124, 8, 8); }
    }
    if (id === 'office') { // thảm ô vuông
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(20,30,60,0.08)'; g.fillRect(i * 64, j * 64, 64, 64); }
      g.strokeStyle = 'rgba(40,48,70,0.3)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    }
    if (id === 'titan') { // đất nứt nẻ, vài vết nứt tím phát sáng
      g.strokeStyle = 'rgba(20,10,30,0.4)'; g.lineWidth = 2;
      for (let i = 0; i < 12; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(170,110,230,0.28)'; g.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
    }
    if (id === 'desert') { // gợn cát
      g.strokeStyle = 'rgba(160,110,50,0.22)'; g.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const y0 = r() * h; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x / 22 + i) * 5); g.stroke(); }
    }
    if (id === 'forest') { // cỏ non + cánh hoa rụng lác đác
      for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; g.strokeStyle = r() < 0.5 ? 'rgba(40,110,30,0.45)' : 'rgba(150,215,90,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 5 - r() * 5); g.stroke(); }
      const pc = ['rgba(255,170,205,0.85)', 'rgba(255,255,255,0.8)', 'rgba(255,220,80,0.8)', 'rgba(190,140,255,0.8)'];
      for (let i = 0; i < 70; i++) { g.fillStyle = pc[i % 4]; g.beginPath(); g.ellipse(r() * w, r() * h, 2.4, 1.4, r() * 3, 0, 7); g.fill(); }
    }
    if (id === 'street') { g.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 40; i++) g.fillRect(r() * w, r() * h, 20, 2); }
  }, 400 / 8 / (t.tile / 4));
}

const winTex = {};
function windowTex(kind) {
  if (winTex[kind]) return winTex[kind];
  const r = S.rng(kind * 17 + 3);
  winTex[kind] = canvasTex(128, 256, (g, w, h) => {
    const base = ['#8d6e63', '#607d8b', '#b0a090', '#7d8fa8', '#c9a27a'][kind % 5];
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      const lit = r() < 0.45;
      g.fillStyle = lit ? '#ffe9a0' : '#2c3550';
      g.fillRect(10 + x * 30, 14 + y * 30, 18, 20);
    }
  });
  return winTex[kind];
}
function building(w, h, d, kind, tint) {
  const t = windowTex(kind).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(h / 12)));
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshToonMaterial({ map: t, color: tint || '#ffffff', gradientMap: toon('#fff').gradientMap }));
  mesh.position.y = h / 2; mesh.castShadow = false; g.add(mesh);
  put(g, m(G.box(w + 0.6, 0.6, d + 0.6), '#555a66'), 0, h + 0.3, 0);
  return g;
}

/* --------------------------------------------------------------- Vật thể */
const OBJ = {};
const mk = (name, fn) => { OBJ[name] = fn; };

// ---- Cầu Băng (ARAM)
mk('icerock', (o) => { const g = new THREE.Group(); put(g, M(G.sph(o.r, 9, 7), '#cfe2f4', { outline: true }), 0, o.h * 0.35, 0).scale.set(1, (o.h * 0.9) / o.r, 0.85); put(g, M(G.sph(o.r * 0.6, 8, 6), '#ffffff', { outline: false }), o.r * 0.2, o.h * 0.75, 0).scale.set(1, 0.35, 0.8); return g; });
mk('icespike', (o) => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = i * 2.1, r = i ? o.r * 0.45 : 0; put(g, M(G.cone(o.r * (i ? 0.45 : 0.75), o.h * (i ? 0.6 : 1), 5), i ? '#bfe0ff' : '#9ac8f0', { outline: true, emissive: i ? '#2a5a8a' : '#1a3a6a' }), Math.sin(a) * r, o.h * (i ? 0.3 : 0.5), Math.cos(a) * r, Math.cos(a) * 0.25 * (i ? 1 : 0), 0, Math.sin(a) * 0.25 * (i ? 1 : 0)); } return g; });
mk('altar', (o) => { // tế đàn: bệ tròn bậc thang, vòng sáng màu đội, 4 cột pha lê
  const g = new THREE.Group(), c = (S.TEAMS[o.team] || {}).color || '#ffffff', A = S.ARAM;
  put(g, m(G.cyl(A.altarR, A.altarR + 0.4, 0.25, 40), '#c8d4e2', { cast: false }), 0, 0.12, 0); put(g, m(G.cyl(A.altarR * 0.55, A.altarR * 0.6, 0.4, 32), '#e8eef6', { cast: false }), 0, 0.2, 0);
  const ring = put(g, new THREE.Mesh(new THREE.TorusGeometry(A.altarR - 0.3, 0.12, 6, 64), new THREE.MeshBasicMaterial({ color: c })), 0, 0.3, 0, Math.PI / 2); ring.userData.glow = 1;
  for (const i of [1, 2]) { const a = i * Math.PI / 2 + Math.PI / 4, // chỉ 2 cột phía sau, không che tầm nhìn lúc hồi sinh
    x = Math.sin(a) * (A.altarR - 0.6), z = Math.cos(a) * (A.altarR - 0.6); put(g, M(G.cyl(0.35, 0.45, 3.2, 6), '#9aaabe', { outline: true }), x, 1.6, z); put(g, M(new THREE.OctahedronGeometry(0.5), c, { emissive: c, outline: true }), x, 3.8, z); }
  put(g, M(new THREE.OctahedronGeometry(1.1), c, { emissive: c, outline: true }), 0, 8.5, 0); // pha lê lơ lửng trên cao: mốc nhìn từ xa, không che camera lúc hồi sinh
  return g;
});
mk('palm', (o) => {
  const g = new THREE.Group(); let x = 0, y = 0; const H = o.h;
  for (let i = 0; i < 6; i++) { const sg = H / 6; put(g, m(G.cyl(0.2 - i * 0.015, 0.25 - i * 0.015, sg + 0.05, 8), i % 2 ? '#a07a50' : '#8f6b43'), x, y + sg / 2, 0, 0, 0, -0.04 * i); x += Math.sin(0.04 * i) * sg; y += sg; }
  for (let i = 0; i < 8; i++) {
    const pv = new THREE.Group(); pv.position.set(x, y, 0); pv.rotation.y = (i / 8) * Math.PI * 2; g.add(pv);
    const leaf = put(pv, m(G.cone(0.32, 3.0, 4), '#2f9e4f'), 1.25, -0.05, 0, 0, 0, -1.3); leaf.scale.z = 0.25;
  }
  for (let i = 0; i < 3; i++) put(g, m(G.sph(0.17, 8, 6), '#5a3b22'), x + Math.cos(i * 2) * 0.25, y - 0.25, Math.sin(i * 2) * 0.25);
  return g;
});
mk('umbrella', (o) => {
  const g = new THREE.Group(); const c = ['#ff5a5a', '#ffd24a', '#4ab0ff'][o.s % 3];
  put(g, m(G.cyl(0.04, 0.04, 2.5, 6), '#eeeeee'), 0, 1.25, 0, 0, 0, 0.12);
  put(g, m(G.cone(1.4, 0.6, 10), c), 0.15, 2.5, 0); put(g, m(G.cone(0.5, 0.28, 10), '#ffffff'), 0.15, 2.62, 0);
  put(g, m(G.box(1.2, 0.03, 1.8), c, { cast: false }), 1.3, 0.02, 0.4, 0, 0.4);
  return g;
});
mk('desk', (o) => { // bàn làm việc đôi: màn hình, bàn phím, vách ngăn
  const g = new THREE.Group();
  put(g, m(G.box(2.5, 0.1, 1.15), '#d8b890'), 0, 0.86, 0);
  for (const x of [-1.18, 0, 1.18]) put(g, m(G.box(0.09, 0.82, 1.05), '#5a6070'), x, 0.42, 0);
  put(g, m(G.box(2.5, 0.5, 0.08), ['#4a78b8', '#5a9a7a', '#8a6aa8'][o.s % 3]), 0, 1.14, -0.56);
  for (const x of [-0.62, 0.62]) {
    put(g, m(G.box(0.09, 0.2, 0.07), '#2a2e38'), x, 1.0, -0.22);
    put(g, m(G.box(0.8, 0.5, 0.06), '#22252e'), x, 1.32, -0.22);
    put(g, m(G.box(0.72, 0.42, 0.012), '#9ad8ff', { emissive: '#2a6a90', cast: false }), x, 1.32, -0.183);
    put(g, m(G.box(0.6, 0.035, 0.24), '#3a3f4a'), x, 0.93, 0.18);
    put(g, m(G.cyl(0.07, 0.06, 0.15, 8), x > 0 ? '#e24b4b' : '#f4f4f4'), x + 0.45, 0.99, 0.2);
  }
  return g;
});
mk('officechair', (o) => {
  const g = new THREE.Group(), c = ['#2a2f3e', '#7a2a34', '#23506a'][o.s % 3];
  put(g, m(G.cyl(0.3, 0.32, 0.06, 6), '#3a3f4a'), 0, 0.05, 0); put(g, m(G.cyl(0.05, 0.05, 0.42, 6), '#8a92a0'), 0, 0.28, 0);
  put(g, m(G.box(0.58, 0.12, 0.56), c), 0, 0.52, 0); put(g, m(G.box(0.54, 0.66, 0.1), c), 0, 0.96, -0.27);
  return g;
});
mk('cabinet', (o) => {
  const g = new THREE.Group();
  put(g, m(G.box(1.2, 2.3, 0.65), '#b8bfcc'), 0, 1.15, 0);
  for (let i = 0; i < 4; i++) { put(g, m(G.box(1.1, 0.03, 0.02), '#6a7282'), 0, 0.55 + i * 0.5, 0.33); put(g, m(G.box(0.24, 0.05, 0.03), '#3a3f4a'), 0, 0.36 + i * 0.5, 0.34); }
  for (let i = 0; i < 4; i++) put(g, m(G.box(0.16, 0.34, 0.45), ['#e24b4b', '#ffb020', '#4ab0ff', '#4cc27a'][(i + o.s) % 4]), -0.4 + i * 0.24, 2.48, 0);
  return g;
});
mk('rack', (o) => { // tủ máy chủ nhấp nháy đèn
  const g = new THREE.Group();
  put(g, m(G.box(1.15, 2.8, 0.85), '#1b1e27'), 0, 1.4, 0);
  for (let i = 0; i < 7; i++) { put(g, m(G.box(0.98, 0.26, 0.03), '#2f3442'), 0, 0.35 + i * 0.36, 0.43); for (let j = 0; j < 4; j++) { const col = (i * 3 + j + o.s) % 5 === 0 ? '#ff5a4a' : (i + j) % 3 === 0 ? '#4ab0ff' : '#4cff7a'; put(g, m(G.box(0.05, 0.05, 0.02), col, { emissive: col, cast: false }), -0.32 + j * 0.11, 0.35 + i * 0.36, 0.455); } }
  return g;
});
mk('sofa', (o) => {
  const g = new THREE.Group(), c = ['#3a5a8a', '#c0563a', '#4a4f5c'][o.s % 3];
  put(g, m(G.box(2.6, 0.42, 1.0), c), 0, 0.34, 0); put(g, m(G.box(2.6, 0.7, 0.26), c), 0, 0.8, -0.42);
  for (const x of [-1.3, 1.3]) put(g, m(G.box(0.26, 0.5, 1.05), c), x, 0.55, 0);
  for (const x of [-0.6, 0.6]) put(g, m(G.box(1.12, 0.14, 0.76), '#e8e4da'), x, 0.6, 0.08);
  return g;
});
mk('plant', (o) => {
  const g = new THREE.Group();
  put(g, m(G.cyl(0.33, 0.24, 0.55, 10), ['#f4f4f4', '#c8764a', '#4a4f5c'][o.s % 3]), 0, 0.28, 0);
  for (let i = 0; i < 7; i++) { const a = i * 0.9, l = put(g, m(G.sph(0.25, 8, 6), i % 2 ? '#3d9c52' : '#54b862'), Math.sin(a) * 0.2, 0.75 + i * 0.11, Math.cos(a) * 0.2); l.scale.set(0.8, 1.35, 0.8); }
  return g;
});
mk('watercooler', () => {
  const g = new THREE.Group();
  put(g, m(G.box(0.56, 1.05, 0.5), '#e8ecf2'), 0, 0.53, 0); put(g, m(G.cyl(0.23, 0.23, 0.5, 12), '#6ac8ff', { opacity: 0.8 }), 0, 1.36, 0); put(g, m(G.cyl(0.08, 0.2, 0.1, 10), '#6ac8ff'), 0, 1.07, 0);
  for (const x of [-0.1, 0.1]) put(g, m(G.box(0.07, 0.09, 0.06), x > 0 ? '#e24b4b' : '#2f78c9'), x, 0.8, 0.28);
  return g;
});
mk('printer', () => {
  const g = new THREE.Group();
  put(g, m(G.box(1.15, 0.68, 0.8), '#5a6070'), 0, 0.36, 0); put(g, m(G.box(1.2, 0.32, 0.85), '#e4e7ee'), 0, 0.86, 0);
  put(g, m(G.box(0.7, 0.025, 0.5), '#ffffff'), 0, 1.04, -0.05); put(g, m(G.box(0.3, 0.1, 0.03), '#4cff7a', { emissive: '#2a9a4a' }), 0.3, 0.9, 0.44);
  return g;
});
mk('pillar', () => {
  const g = new THREE.Group();
  put(g, m(G.box(1.2, 9, 1.2), '#dfe3ea'), 0, 4.5, 0); put(g, m(G.box(1.36, 0.3, 1.36), '#3a5a8a'), 0, 0.15, 0); put(g, m(G.box(1.24, 0.16, 1.24), '#3a5a8a'), 0, 3.2, 0);
  put(g, m(G.box(0.7, 0.9, 0.05), '#ffb020'), 0, 2.1, 0.62); put(g, m(G.box(0.55, 0.08, 0.03), '#3a2a10'), 0, 2.2, 0.66); put(g, m(G.box(0.4, 0.08, 0.03), '#3a2a10'), 0, 1.95, 0.66);
  return g;
});
mk('rock', (o) => {
  const g = new THREE.Group();
  const r = m(geo('dod', () => new THREE.DodecahedronGeometry(1, 0)), '#8a8f98'); r.scale.set(o.r, o.h * 0.6, o.r * 0.9); r.position.y = o.h * 0.3; g.add(r);
  const r2 = m(geo('dod', () => new THREE.DodecahedronGeometry(1, 0)), '#6f747d'); r2.scale.set(o.r * 0.55, o.h * 0.4, o.r * 0.5); r2.position.set(o.r * 0.7, o.h * 0.15, o.r * 0.3); g.add(r2);
  return g;
});
mk('lounger', (o) => {
  const g = new THREE.Group(); const c = ['#ff7a8a', '#5ac8fa', '#ffd24a'][o.s % 3];
  put(g, m(G.box(0.8, 0.12, 1.4), '#f2f2f2'), 0, 0.3, 0.2); put(g, m(G.box(0.8, 0.12, 0.7), '#f2f2f2'), 0, 0.55, -0.65, -0.6);
  put(g, m(G.box(0.7, 0.05, 1.3), c), 0, 0.38, 0.2); put(g, m(G.box(0.7, 0.05, 0.6), c), 0, 0.6, -0.62, -0.6);
  for (const x of [-0.35, 0.35]) put(g, m(G.box(0.06, 0.3, 0.06), '#d8d8d8'), x, 0.15, 0.8);
  return g;
});
mk('sandcastle', () => {
  const g = new THREE.Group(); const c = '#dcc27e';
  put(g, m(G.cyl(0.9, 1.05, 0.5, 12), c), 0, 0.25, 0);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; put(g, m(G.cyl(0.22, 0.26, 0.7, 8), c), Math.sin(a) * 0.6, 0.85, Math.cos(a) * 0.6); put(g, m(G.cone(0.28, 0.3, 8), '#e0786a'), Math.sin(a) * 0.6, 1.35, Math.cos(a) * 0.6); }
  put(g, m(G.cyl(0.35, 0.4, 0.5, 10), c), 0, 0.75, 0); put(g, m(G.cyl(0.015, 0.015, 0.5, 4), '#fff'), 0, 1.25, 0); put(g, m(G.box(0.25, 0.14, 0.01), '#ff4040'), 0.13, 1.4, 0);
  return g;
});
mk('hut', () => {
  const g = new THREE.Group();
  put(g, m(G.box(4.4, 0.25, 4.4), '#b58a5a'), 0, 0.12, 0);
  for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) put(g, m(G.cyl(0.14, 0.16, 3.0, 8), '#7b5230'), x, 1.6, z);
  const roof = put(g, m(G.cone(3.6, 1.8, 4), '#d8b04a'), 0, 3.9, 0, 0, Math.PI / 4, 0); roof.scale.y = 1;
  put(g, m(G.box(3.4, 1.0, 0.8), '#a8743f'), 0, 0.75, -1.6); put(g, m(G.box(3.6, 0.1, 1.0), '#6a4524'), 0, 1.3, -1.6);
  for (let i = 0; i < 5; i++) put(g, m(G.cyl(0.06, 0.06, 0.3, 6), ['#2fa84f', '#d9d3a0', '#c9382f'][i % 3]), -1.2 + i * 0.6, 1.5, -1.6);
  put(g, m(G.cyl(0.04, 0.04, 2.2, 5), '#eee'), 1.7, 1.2, 1.7); put(g, m(G.box(0.7, 0.4, 0.02), '#ff5a8a'), 2.05, 2.1, 1.7);
  return g;
});
mk('boat', () => {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon('#a8683a', { side: THREE.DoubleSide }));
  hull.scale.set(1.2, 0.9, 3.3); hull.position.y = 0.95; hull.castShadow = true; g.add(hull);
  put(g, m(G.box(1.8, 0.08, 4.6), '#c9915c'), 0, 0.9, 0).scale.z = 0.95;
  put(g, m(G.cyl(0.07, 0.09, 3.6, 6), '#6a4524'), 0, 2.6, 0.4);
  const sail = put(g, m(G.plane(1.6, 2.2), '#f4efe0', { side: THREE.DoubleSide }), 0.05, 2.7, 0.6, 0, 0.3, 0); sail.castShadow = false;
  g.rotation.z = 0.12;
  return g;
});
mk('car', (o) => {
  const g = new THREE.Group(); const c = ['#d63a3a', '#2f6fd6', '#e8c13a', '#e8e8ee', '#2a9d5c', '#7a3ad6'][(o.s * 2 + Math.floor(o.ry)) % 6];
  put(g, m(G.box(1.9, 0.75, 4.1), c), 0, 0.65, 0); put(g, m(G.box(1.7, 0.62, 2.2), c), 0, 1.3, -0.15);
  put(g, m(G.box(1.72, 0.45, 2.0), '#1d2a3a', { emissive: '#0a1220' }), 0, 1.33, -0.15);
  for (const [x, z] of [[-0.9, 1.3], [0.9, 1.3], [-0.9, -1.3], [0.9, -1.3]]) put(g, m(G.cyl(0.38, 0.38, 0.28, 12), '#16161a'), x, 0.38, z, 0, 0, Math.PI / 2);
  for (const x of [-0.65, 0.65]) { put(g, m(G.box(0.4, 0.18, 0.06), '#fff6c0', { emissive: '#fff0a0' }), x, 0.8, 2.07); put(g, m(G.box(0.4, 0.15, 0.06), '#ff3030', { emissive: '#aa1010' }), x, 0.8, -2.07); }
  return g;
});
mk('lamp', () => {
  const g = new THREE.Group();
  put(g, m(G.cyl(0.1, 0.16, 5, 8), '#2d2f38'), 0, 2.5, 0); put(g, m(G.box(0.9, 0.08, 0.08), '#2d2f38'), 0.4, 5.0, 0);
  put(g, m(G.sph(0.24, 10, 8), '#fff2b0', { emissive: '#ffd860', cast: false }), 0.8, 4.9, 0);
  return g;
});
mk('bin', (o) => {
  const g = new THREE.Group();
  put(g, m(G.cyl(0.38, 0.32, 0.95, 10), o.s % 2 ? '#2f7d4f' : '#3a5a96'), 0, 0.48, 0); put(g, m(G.cyl(0.42, 0.42, 0.08, 10), '#2a2a30'), 0, 1.0, 0);
  return g;
});
mk('crate', (o) => {
  const g = new THREE.Group(); const h = o.h || 1.2, wd = Math.min(1.4, o.r * 1.9);
  put(g, m(G.box(wd, h, wd), '#b4824f'), 0, h / 2, 0);
  for (const y of [0.06, h - 0.06]) put(g, m(G.box(wd + 0.04, 0.12, wd + 0.04), '#8a5d34'), 0, y, 0);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) put(g, m(G.box(0.1, h, 0.1), '#8a5d34'), x * wd / 2, h / 2, z * wd / 2);
  return g;
});
mk('cone', () => {
  const g = new THREE.Group();
  put(g, m(G.box(0.5, 0.05, 0.5), '#222'), 0, 0.03, 0); put(g, m(G.cone(0.2, 0.65, 10), '#ff7a1a'), 0, 0.38, 0); put(g, m(G.cyl(0.12, 0.15, 0.12, 10), '#ffffff'), 0, 0.3, 0);
  return g;
});
mk('dumpster', () => {
  const g = new THREE.Group();
  put(g, m(G.box(1.5, 1.2, 2.6), '#2d6a4f'), 0, 0.7, 0); put(g, m(G.box(1.6, 0.12, 2.7), '#1f4d38'), 0, 1.35, 0, 0.05);
  for (const z of [-0.9, 0.9]) put(g, m(G.cyl(0.12, 0.12, 0.1, 8), '#111'), 0.8, 0.12, z, 0, 0, Math.PI / 2);
  return g;
});
mk('planter', (o) => {
  const g = new THREE.Group();
  put(g, m(G.box(1.5, 0.6, 1.5), '#8c8f98'), 0, 0.3, 0); put(g, m(G.box(1.3, 0.05, 1.3), '#4b3626'), 0, 0.6, 0);
  put(g, m(G.cyl(0.1, 0.14, 1.3, 6), '#6b4a2b'), 0, 1.2, 0); put(g, m(G.sph(0.8, 10, 8), '#3d9c52'), 0, 2.1, 0);
  return g;
});
mk('grave', (o) => {
  const g = new THREE.Group(); const st = ['#9aa0a8', '#858b94', '#b0b4b8'][o.s % 3];
  put(g, m(G.box(0.9, 0.12, 1.8), '#3a3328'), 0, 0.06, 0.8);
  if (o.s === 0) { put(g, m(G.box(0.8, 0.9, 0.18), st), 0, 0.55, 0); put(g, m(G.cyl(0.4, 0.4, 0.18, 12), st), 0, 1.0, 0, Math.PI / 2); }
  else if (o.s === 1) { put(g, m(G.box(0.2, 1.4, 0.18), st), 0, 0.75, 0); put(g, m(G.box(0.75, 0.2, 0.18), st), 0, 1.0, 0); }
  else { put(g, m(G.box(0.7, 0.3, 0.5), st), 0, 0.2, 0); put(g, m(G.cone(0.28, 1.2, 4), st), 0, 0.95, 0, 0, Math.PI / 4); }
  return g;
});
mk('angel', () => {
  const g = new THREE.Group(); const c = '#b7bcc4';
  put(g, m(G.box(1.1, 0.9, 1.1), '#8d939c'), 0, 0.45, 0); put(g, m(G.cone(0.38, 1.3, 10), c), 0, 1.55, 0); put(g, m(G.sph(0.17, 10, 8), c), 0, 2.3, 0);
  for (const s of [-1, 1]) { const w = put(g, m(G.box(0.7, 1.1, 0.06), c), s * 0.5, 1.9, -0.15, 0, s * -0.4, s * 0.5); w.castShadow = true; }
  put(g, m(G.box(0.12, 0.5, 0.12), c), 0.22, 1.7, 0.2, -0.8);
  return g;
});
// ---- sa mạc
mk('cactus', (o) => {
  const g = new THREE.Group(), H = o.h, c = '#4f9a4a';
  put(g, M(G.cap(0.3, H - 0.6), c, { outline: true }), 0, H / 2, 0);
  for (const [s, y, l] of [[1, H * 0.45, 0.7], [-1, H * 0.6, 0.55]]) { put(g, M(G.cap(0.17, 0.5), c, { outline: true }), s * 0.42, y, 0, 0, 0, s * Math.PI / 2); put(g, M(G.cap(0.17, l), c, { outline: true }), s * 0.66, y + l / 2 + 0.1, 0); }
  put(g, m(G.sph(0.12, 8, 6), '#ff6a8a'), 0, H, 0);
  return g;
});
mk('sandrock', (o) => {
  const g = new THREE.Group();
  const r = m(geo('dod', () => new THREE.DodecahedronGeometry(1, 0)), '#c98a52'); r.scale.set(o.r, o.h * 0.6, o.r * 0.9); r.position.y = o.h * 0.3; g.add(r);
  const r2 = m(geo('dod', () => new THREE.DodecahedronGeometry(1, 0)), '#a86e3e'); r2.scale.set(o.r * 0.55, o.h * 0.4, o.r * 0.5); r2.position.set(o.r * 0.7, o.h * 0.15, o.r * 0.3); g.add(r2);
  return g;
});
mk('ruincol', (o) => { // cột đá cổ gãy
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.box(1.3, 0.35, 1.3), '#cdb58a'), 0, 0.17, 0); put(g, m(G.cyl(0.45, 0.5, H, 10), '#e0c99a'), 0, H / 2 + 0.3, 0, 0, 0, 0.04);
  for (let i = 0; i < 4; i++) put(g, m(G.box(0.06, H * 0.9, 0.06), '#b89c6a'), Math.sin(i * 1.57) * 0.46, H / 2 + 0.3, Math.cos(i * 1.57) * 0.46);
  put(g, m(G.box(0.7, 0.4, 0.5), '#d6bd8a'), 0.9, 0.2, 0.4, 0, 0.5, 0.2);
  return g;
});
mk('obelisk', (o) => {
  const g = new THREE.Group();
  put(g, m(G.box(2.2, 0.6, 2.2), '#bfa070'), 0, 0.3, 0); put(g, m(G.cyl(0.55, 0.85, o.h - 1.2, 4), '#e6cf9a'), 0, (o.h - 1.2) / 2 + 0.6, 0, 0, Math.PI / 4, 0);
  put(g, m(G.cone(0.6, 1.2, 4), '#ffd24a', { emissive: '#7a5a10' }), 0, o.h, 0, 0, Math.PI / 4, 0);
  for (let i = 0; i < 4; i++) put(g, m(G.box(0.3, 0.3, 0.05), '#3ae0c0', { emissive: '#1a7a6a' }), Math.sin(i * 1.57) * 0.62, 3.2, Math.cos(i * 1.57) * 0.62, 0, i * 1.57, 0);
  return g;
});
mk('neonpillar', (o) => { // cột đèn neon: thân đen, 3 vòng đèn xanh / hồng, quả cầu sáng trên đỉnh
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.cyl(0.55, 0.65, 0.3, 12), '#16141e'), 0, 0.15, 0); put(g, m(G.cyl(0.22, 0.26, H, 10), '#1e1b28'), 0, H / 2, 0);
  for (let i = 0; i < 3; i++) put(g, m(G.tor(0.26, 0.06, 18), i % 2 ? '#3ae8ff' : '#ff3ac8', { emissive: i % 2 ? '#1aa8c0' : '#c0208a', cast: false }), 0, H * (0.3 + i * 0.25), 0, Math.PI / 2);
  put(g, m(G.sph(0.4, 14, 10), '#ffd0f4', { emissive: '#ff6ad8', cast: false }), 0, H + 0.3, 0);
  return g;
});
mk('speakerstack', (o) => { // dàn loa thùng 2 tầng: màng loa, đèn viền
  const g = new THREE.Group(), cone = (x, y, z, r) => { put(g, m(G.cyl(r, r, 0.06, 18), '#2a2a32'), x, y, z, Math.PI / 2); put(g, m(G.cyl(r * 0.55, r * 0.55, 0.08, 14), '#111116'), x, y, z + 0.02, Math.PI / 2); put(g, m(G.tor(r, 0.03, 18), '#ff3ac8', { emissive: '#a0206a', cast: false }), x, y, z + 0.03); };
  put(g, m(G.box(1.9, 1.7, 1.3), '#141218'), 0, 0.85, 0); cone(-0.45, 0.85, 0.66, 0.36); cone(0.45, 0.85, 0.66, 0.36);
  put(g, m(G.box(1.6, 1.5, 1.2), '#18161e'), 0, 2.45, 0); cone(0, 2.55, 0.61, 0.52); cone(0, 1.92, 0.61, 0.15);
  put(g, m(G.box(1.62, 0.05, 0.05), '#3ae8ff', { emissive: '#1aa8c0', cast: false }), 0, 3.2, 0.62);
  return g;
});
mk('gamingdesk', (o) => { // bàn gaming: 2 màn hình cong, bàn phím RGB, ghế gaming
  const g = new THREE.Group();
  put(g, m(G.box(2.2, 0.08, 1.0), '#1a1a22'), 0, 0.78, 0); for (const x of [-1.0, 1.0]) put(g, m(G.box(0.08, 0.78, 0.9), '#24242e'), x, 0.39, 0);
  put(g, m(G.box(2.2, 0.03, 0.04), '#ff3ac8', { emissive: '#c0208a', cast: false }), 0, 0.76, 0.5);
  for (const x of [-0.5, 0.5]) { put(g, m(G.box(0.95, 0.55, 0.05), '#0e0e14'), x, 1.22, -0.3, 0, -x * 0.35); put(g, m(G.box(0.88, 0.48, 0.02), o.s % 2 ? '#5a9aff' : '#3ad8a0', { emissive: o.s % 2 ? '#2a5ac0' : '#1a906a', cast: false }), x, 1.22, -0.27, 0, -x * 0.35); }
  put(g, m(G.box(0.7, 0.03, 0.22), '#ff7ae0', { emissive: '#a0308a', cast: false }), 0, 0.84, 0.15);
  // ghế gaming
  put(g, m(G.box(0.6, 0.1, 0.6), '#1a1a22'), 0, 0.5, 0.95); put(g, m(G.box(0.6, 0.9, 0.1), '#ff3ac8'), 0, 1.0, 1.25, -0.12); put(g, m(G.box(0.34, 0.86, 0.11), '#1a1a22'), 0, 1.0, 1.24, -0.12);
  put(g, m(G.cyl(0.04, 0.04, 0.45, 6), '#444'), 0, 0.25, 0.95);
  return g;
});
mk('holo', (o) => { // tháp hologram: chân đế đen, cột sáng xanh trong suốt, khối đa diện hồng lơ lửng
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.cyl(1.1, 1.3, 0.5, 16), '#16141e'), 0, 0.25, 0); put(g, m(G.tor(1.15, 0.06, 32), '#3ae8ff', { emissive: '#1aa8c0', cast: false }), 0, 0.52, 0, Math.PI / 2);
  put(g, m(G.cyl(0.75, 0.75, H, 18, true), '#3ae8ff', { emissive: '#1aa8c0', opacity: 0.22, cast: false }), 0, H / 2 + 0.5, 0);
  for (let i = 1; i < 4; i++) put(g, m(G.tor(0.78, 0.03, 24), '#bff8ff', { emissive: '#3ae8ff', cast: false }), 0, 0.5 + H * i / 4, 0, Math.PI / 2);
  put(g, m(geo('ico', () => new THREE.IcosahedronGeometry(0.7, 0)), '#ff3ac8', { emissive: '#c0208a', cast: false }), 0, H + 1.3, 0);
  return g;
});
mk('vending', (o) => { // máy bán hàng tự động: khung đỏ / xanh, mặt kính sáng, các hàng lon nhiều màu
  const g = new THREE.Group(), C = [['#c8202a', '#ff6a6a'], ['#1a5ac8', '#6ab8ff'], ['#1a1a22', '#3aff9a']][o.s % 3];
  put(g, m(G.box(1.1, 2.1, 0.85), C[0]), 0, 1.05, 0);
  put(g, m(G.box(0.8, 1.3, 0.02), '#dff4ff', { emissive: C[1], opacity: 0.85, cast: false }), -0.08, 1.3, 0.43);
  const LC = ['#ff3a3a', '#ffd23a', '#3ae8ff', '#3aff6a', '#ff8a2a'];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) put(g, m(G.cyl(0.055, 0.055, 0.16, 8), LC[(r + c) % 5], { cast: false }), -0.35 + c * 0.18, 0.8 + r * 0.3, 0.38);
  put(g, m(G.box(0.18, 0.5, 0.03), '#2a2a32'), 0.42, 1.3, 0.43); put(g, m(G.box(0.6, 0.18, 0.04), '#111116'), -0.08, 0.35, 0.43);
  return g;
});
mk('neonsign', (o) => { // cột biển hiệu neon: bảng chữ phát sáng, viền đèn
  const g = new THREE.Group(), H = o.h, C = ['#ff3ac8', '#3ae8ff', '#ffd23a', '#a05aff', '#3aff9a'][o.s % 5];
  put(g, m(G.cyl(0.12, 0.15, H, 8), '#22202c'), 0, H / 2, 0);
  put(g, m(G.box(2.2, 1.0, 0.18), '#14121a'), 0.9, H - 0.7, 0);
  put(g, m(G.box(1.9, 0.7, 0.2), C, { emissive: C, cast: false, opacity: 0.9 }), 0.9, H - 0.7, 0);
  for (let i = 0; i < 3; i++) put(g, m(G.box(0.4, 0.08, 0.22), '#ffffff', { emissive: '#ffffff', cast: false }), 0.35 + i * 0.55, H - 0.7, 0.01);
  return g;
});
mk('reactor', (o) => { // lò phản ứng giữa trạm: bệ thép, lõi xanh phát sáng, vòng từ trường, ống dẫn
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.cyl(2.6, 2.9, 0.6, 24), '#6a7484'), 0, 0.3, 0);
  put(g, m(G.cyl(1.1, 1.1, H, 20), '#7ae8ff', { emissive: '#2ab8e0', opacity: 0.8, cast: false }), 0, H / 2 + 0.6, 0);
  for (let i = 0; i < 3; i++) put(g, m(G.tor(1.6, 0.14, 28), '#a8b4c4'), 0, 1.4 + i * 1.4, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; put(g, m(G.cyl(0.22, 0.22, H + 0.6, 10), '#8a94a8'), Math.sin(a) * 2.1, (H + 0.6) / 2, Math.cos(a) * 2.1); }
  put(g, m(G.cyl(1.6, 1.3, 0.5, 20), '#5a6270'), 0, H + 0.85, 0);
  return g;
});
mk('spacepillar', (o) => { // cột thép của trạm, dải đèn cam
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.box(1.5, 0.4, 1.5), '#5a6270'), 0, 0.2, 0); put(g, m(G.box(0.9, H, 0.9), '#aab4c2'), 0, H / 2, 0);
  for (const s of [-1, 1]) put(g, m(G.box(0.06, H * 0.8, 0.92), '#ff8a2a', { emissive: '#c05a10', cast: false }), s * 0.46, H / 2, 0);
  return g;
});
mk('spacecrate', (o) => { // thùng hàng vũ trụ: trắng xám, sọc cam, đèn trạng thái
  const g = new THREE.Group(), s = o.s % 2 ? 1.0 : 1.3;
  put(g, m(G.box(1.5 * s, 1.3 * s, 1.5 * s), '#d8dee6'), 0, 0.65 * s, 0);
  put(g, m(G.box(1.52 * s, 0.14, 1.52 * s), '#ff8a2a'), 0, 0.65 * s, 0);
  put(g, m(G.box(0.12, 0.12, 0.02), o.s % 3 ? '#3aff6a' : '#ff3a3a', { emissive: o.s % 3 ? '#1aa83a' : '#c01a1a', cast: false }), 0.5 * s, 1.1 * s, 0.76 * s);
  return g;
});
mk('console', (o) => { // bảng điều khiển: bàn nghiêng, màn hình xanh, nút bấm nhiều màu
  const g = new THREE.Group();
  put(g, m(G.box(1.5, 0.9, 0.8), '#5a6270'), 0, 0.45, 0);
  put(g, m(G.box(1.5, 0.08, 0.9), '#3a404c'), 0, 0.95, 0.05, -0.35);
  put(g, m(G.box(1.2, 0.5, 0.02), '#7ae8ff', { emissive: '#2a9ac0', cast: false }), 0, 1.3, -0.25, -0.2);
  for (let i = 0; i < 5; i++) put(g, m(G.box(0.12, 0.04, 0.12), ['#ff3a3a', '#ffd23a', '#3aff6a', '#3ae8ff', '#ff8a2a'][i], { emissive: '#333', cast: false }), -0.5 + i * 0.25, 1.0, 0.25, -0.35);
  return g;
});
mk('fueltank', (o) => { // bồn nhiên liệu: trụ tròn, đai thép, sọc cảnh báo
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.cyl(1.05, 1.05, H, 20), '#c8d0dc'), 0, H / 2, 0);
  for (const y of [0.3, H / 2, H - 0.3]) put(g, m(G.tor(1.07, 0.06, 28), '#5a6270'), 0, y, 0, Math.PI / 2);
  put(g, m(G.cyl(1.08, 1.08, 0.3, 20), '#ffc828'), 0, H * 0.72, 0); put(g, m(G.sph(1.05, 18, 10), '#c8d0dc'), 0, H, 0).scale.y = 0.35;
  return g;
});
mk('antenna', (o) => { // cột ăng-ten có chảo thu tín hiệu
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.cyl(0.1, 0.16, H, 8), '#aab4c2'), 0, H / 2, 0);
  put(g, m(new THREE.SphereGeometry(1.1, 18, 10, 0, Math.PI * 2, 0, 1.0), '#dfe6ee', { side: THREE.DoubleSide }), 0, H + 0.2, 0.2, -1.0);
  put(g, m(G.sph(0.12, 8, 6), '#ff3a3a', { emissive: '#c01a1a', cast: false }), 0, H + 0.4, 0.9);
  return g;
});
mk('ledcube', (o) => { // khối LED vuông phát sáng (dùng làm vật cản thấp)
  const g = new THREE.Group(), C = [['#ff3ac8', '#c0208a'], ['#3ae8ff', '#1aa8c0'], ['#a05aff', '#6a2ac0']][o.s % 3];
  put(g, m(G.box(1.2, 1.2, 1.2), '#18161e'), 0, 0.6, 0);
  put(g, m(G.box(1.0, 1.0, 1.24), C[0], { emissive: C[1], cast: false, opacity: 0.85 }), 0, 0.6, 0);
  put(g, m(G.box(1.24, 1.0, 1.0), C[0], { emissive: C[1], cast: false, opacity: 0.85 }), 0, 0.6, 0);
  return g;
});
mk('titanrock', (o) => { // đá tảng đen sắc nhọn của Titan
  const g = new THREE.Group();
  const r = m(geo('dod', () => new THREE.DodecahedronGeometry(1, 0)), '#4a3f58'); r.scale.set(o.r, o.h * 0.65, o.r * 0.9); r.position.y = o.h * 0.3; r.rotation.y = o.x; g.add(r);
  const r2 = m(geo('dod', () => new THREE.DodecahedronGeometry(1, 0)), '#322a40'); r2.scale.set(o.r * 0.5, o.h * 0.45, o.r * 0.5); r2.position.set(o.r * 0.7, o.h * 0.15, o.r * 0.3); g.add(r2);
  put(g, m(G.cone(o.r * 0.28, o.h * 0.9, 5), '#5a4d6a'), -o.r * 0.3, o.h * 0.65, 0.1, 0, 0, 0.12);
  return g;
});
mk('titanpillar', (o) => { // cột đá đen đổ nát, vết nứt tím phát sáng
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.box(1.5, 0.4, 1.5), '#3a3048'), 0, 0.2, 0); put(g, m(G.cyl(0.5, 0.6, H, 8), '#554866'), 0, H / 2 + 0.4, 0, 0, 0, 0.05);
  for (let i = 0; i < 3; i++) put(g, m(G.box(0.05, H * 0.5, 0.05), '#b07af0', { emissive: '#7a3ad0', cast: false }), Math.sin(i * 2.1) * 0.52, H * 0.45 + 0.4, Math.cos(i * 2.1) * 0.52);
  put(g, m(G.box(0.9, 0.5, 0.7), '#463a58'), 1.0, 0.25, 0.5, 0, 0.6, 0.15);
  return g;
});
mk('titancrystal', (o) => { // cụm tinh thể tím phát sáng
  const g = new THREE.Group(), H = o.h;
  put(g, m(G.cyl(o.r * 1.5, o.r * 1.9, 0.5, 7), '#3a3048'), 0, 0.25, 0);
  [[0, 0, 1, 0], [0.5, 0.2, 0.62, 0.35], [-0.45, -0.25, 0.55, -0.4], [0.2, -0.55, 0.45, 0.2], [-0.25, 0.5, 0.5, -0.25]].forEach(([x, z, s, t], i) => {
    const c = put(g, m(G.cone(o.r * 0.55 * s + 0.1, H * s, 5), i % 2 ? '#a06ad8' : '#c89aff', { emissive: i % 2 ? '#6a2ab8' : '#8a4ae0', cast: false }), x * o.r * 1.2, H * s * 0.5 + 0.4, z * o.r * 1.2, t * 0.3, 0, t * 0.4);
    c.material.transparent = true; c.material.opacity = 0.92;
  });
  return g;
});
mk('skull', () => { // sọ bò
  const g = new THREE.Group();
  put(g, M(G.sph(0.32, 10, 8), '#f2ead8', { outline: true }), 0, 0.3, 0).scale.set(1, 0.8, 1.3);
  for (const s of [-1, 1]) { put(g, M(G.cone(0.07, 0.6, 6), '#e8dcc0', { outline: true }), s * 0.45, 0.45, -0.1, 0, 0, -s * 1.1); put(g, m(G.sph(0.07, 6, 5), '#2a2018'), s * 0.13, 0.36, 0.3); }
  return g;
});
mk('barrel', () => {
  const g = new THREE.Group();
  put(g, M(G.cyl(0.42, 0.42, 1.05, 12), '#8a5a2e', { outline: true }), 0, 0.53, 0);
  for (const y of [0.18, 0.53, 0.88]) put(g, m(G.tor(0.425, 0.03, 14), '#3a3a40'), 0, y, 0, Math.PI / 2);
  return g;
});
mk('deadtree', (o) => {
  const g = new THREE.Group(); const c = '#2a2018', H = o.h;
  put(g, m(G.cyl(0.22, 0.45, H * 0.6, 7), c), 0, H * 0.3, 0, 0, 0, 0.05);
  put(g, m(G.cyl(0.15, 0.24, H * 0.5, 6), c), 0.1, H * 0.7, 0, 0, 0, -0.1);
  for (let i = 0; i < 6; i++) { const a = i * 1.1, y = H * (0.5 + 0.08 * i); put(g, m(G.cyl(0.03, 0.12, 2.2, 5), c), Math.cos(a) * 0.9, y, Math.sin(a) * 0.9, Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); }
  return g;
});
mk('crypt', () => {
  const g = new THREE.Group(); const c = '#7a7f88';
  put(g, m(G.box(3.8, 3.6, 6.2), c), 0, 1.8, 0); put(g, m(G.cone(3.2, 1.6, 4), '#5f636b'), 0, 4.2, 0, 0, Math.PI / 4).scale.z = 1.7;
  put(g, m(G.box(1.5, 2.3, 0.2), '#15151a'), 0, 1.15, 3.12); put(g, m(G.cyl(0.75, 0.75, 0.2, 12), '#15151a'), 0, 2.3, 3.12, Math.PI / 2);
  for (const x of [-1.2, 1.2]) put(g, m(G.cyl(0.2, 0.24, 3.3, 8), '#9aa0a8'), x, 1.65, 3.4);
  put(g, m(G.box(3.2, 0.3, 0.6), '#9aa0a8'), 0, 3.4, 3.4);
  put(g, m(G.box(0.12, 0.9, 0.12), '#9aa0a8'), 0, 5.4, 0); put(g, m(G.box(0.5, 0.12, 0.12), '#9aa0a8'), 0, 5.6, 0);
  return g;
});
mk('lantern', () => {
  const g = new THREE.Group();
  put(g, m(G.cyl(0.07, 0.1, 2.7, 6), '#222228'), 0, 1.35, 0); put(g, m(G.box(0.34, 0.44, 0.34), '#ffb347', { emissive: '#ff8a1a', cast: false }), 0, 2.85, 0);
  put(g, m(G.cone(0.3, 0.2, 4), '#222228'), 0, 3.15, 0, 0, Math.PI / 4);
  return g;
});
mk('fountain', () => {
  const g = new THREE.Group();
  put(g, m(G.cyl(3.5, 3.6, 0.7, 24), '#b9bec6'), 0, 0.35, 0); put(g, m(G.cyl(3.15, 3.15, 0.1, 24), '#4fb3ff', { emissive: '#1a5a9a', cast: false }), 0, 0.62, 0);
  put(g, m(G.cyl(0.35, 0.5, 1.7, 10), '#c9ced6'), 0, 1.3, 0); put(g, m(G.cyl(1.3, 0.5, 0.3, 16), '#c9ced6'), 0, 1.8, 0);
  put(g, m(G.cyl(1.15, 1.15, 0.05, 16), '#4fb3ff', { emissive: '#1a5a9a', cast: false }), 0, 1.95, 0);
  put(g, m(G.sph(0.25, 10, 8), '#e8edf3'), 0, 2.15, 0);
  return g;
});
// ---- chú thuật hồi chiến
mk('torii', (o) => { // cổng torii đỏ son, xà đen cong
  const g = new THREE.Group(), H = o.h, RED = '#c8281e';
  for (const s of [-1, 1]) { put(g, M(G.cyl(0.28, 0.34, H, 12), RED, { outline: true }), s * 2.3, H / 2, 0); put(g, m(G.cyl(0.42, 0.42, 0.5, 12), '#1a1414'), s * 2.3, 0.25, 0); }
  put(g, M(G.box(5.6, 0.32, 0.4), RED, { outline: true }), 0, H * 0.78, 0);
  put(g, M(G.box(6.6, 0.36, 0.55), '#1a1414', { outline: true }), 0, H + 0.1, 0);
  for (const s of [-1, 1]) put(g, m(G.box(0.8, 0.3, 0.56), '#1a1414'), s * 3.3, H + 0.22, 0, 0, 0, s * 0.25);
  put(g, M(G.box(0.3, H * 0.2, 0.3), RED, { outline: true }), 0, H * 0.9, 0);
  put(g, m(G.box(0.7, 0.5, 0.1), '#1a1414'), 0, H * 0.9, 0.2); // biển gỗ
  return g;
});
mk('stonelantern', () => { // đèn lồng đá tōrō
  const g = new THREE.Group(), S1 = '#9a968c', S2 = '#7a766c';
  put(g, m(G.box(0.9, 0.25, 0.9), S2), 0, 0.12, 0); put(g, m(G.cyl(0.16, 0.2, 1.0, 8), S1), 0, 0.75, 0);
  put(g, m(G.box(0.8, 0.18, 0.8), S2), 0, 1.3, 0); put(g, m(G.box(0.55, 0.45, 0.55), S1), 0, 1.6, 0);
  put(g, m(G.box(0.3, 0.25, 0.57), '#ffcf6a', { emissive: '#ff9a2a', cast: false }), 0, 1.6, 0);
  put(g, m(G.cone(0.72, 0.45, 4), S2), 0, 2.05, 0, 0, Math.PI / 4); put(g, m(G.sph(0.1, 8, 6), S1), 0, 2.32, 0);
  return g;
});
mk('sakura', (o) => { // anh đào
  const g = new THREE.Group(), H = o.h, C = ['#ffc8dc', '#ffb0cc', '#fff0f6'];
  put(g, m(G.cyl(0.18, 0.3, H * 0.55, 8), '#4a3030'), 0, H * 0.275, 0, 0, 0, 0.06);
  for (const s of [-1, 1]) put(g, m(G.cyl(0.08, 0.14, H * 0.35, 6), '#4a3030'), s * 0.5, H * 0.55, 0, 0, 0, -s * 0.6);
  for (const [x, y, z, r, c] of [[0, 0.8, 0, 1.8, 0], [1.3, 0.68, 0.3, 1.3, 1], [-1.3, 0.7, -0.4, 1.4, 2], [0.2, 0.92, 0.6, 1.1, 1], [-0.4, 0.66, 1.2, 1.0, 0]]) put(g, m(G.sph(r, 10, 8), C[c]), x, H * y, z);
  for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, d = rnd() * 2.2; put(g, m(G.box(0.14, 0.02, 0.1), '#ffd0e0', { cast: false }), Math.sin(a) * d, 0.03, Math.cos(a) * d, 0, a); }
  return g;
});
mk('bamboo', (o) => { // khóm tre
  const g = new THREE.Group(), H = o.h;
  for (let i = 0; i < 7; i++) {
    const a = rnd() * 6.28, d = rnd() * 0.7, h = H * (0.7 + rnd() * 0.3), x = Math.sin(a) * d, z = Math.cos(a) * d, tilt = (rnd() - 0.5) * 0.12;
    put(g, m(G.cyl(0.07, 0.08, h, 6), i % 2 ? '#6aa040' : '#7ab84a'), x, h / 2, z, tilt, 0, tilt);
    for (let k = 1; k < 5; k++) put(g, m(G.cyl(0.085, 0.085, 0.04, 6), '#4a7a2a', { cast: false }), x + tilt * h * k / 5, h * k / 5, z + tilt * h * k / 5);
    for (let k = 0; k < 3; k++) put(g, m(G.cone(0.35, 1.2, 4), '#4f9a3a', { cast: false }), x + tilt * h, h * (0.75 + k * 0.1), z + tilt * h, 1.2, rnd() * 6, 0).scale.z = 0.2;
  }
  return g;
});
mk('talisman', (o) => { // cọc gỗ dán bùa chú (kết giới)
  const g = new THREE.Group();
  put(g, M(G.box(0.22, o.h, 0.22), '#5a3a26', { outline: true }), 0, o.h / 2, 0);
  for (let i = 0; i < 3; i++) put(g, m(G.box(0.16, 0.42, 0.02), '#f4ecd0', { cast: false }), 0, o.h * 0.4 + i * 0.5, 0.125, 0, 0, (i - 1) * 0.15);
  for (let i = 0; i < 3; i++) put(g, m(G.box(0.05, 0.3, 0.025), '#b8201a', { cast: false }), 0, o.h * 0.4 + i * 0.5, 0.13);
  put(g, m(G.tor(0.2, 0.03, 10), '#e8e0c8'), 0, o.h * 0.85, 0, Math.PI / 2); // dây thừng shimenawa
  return g;
});
mk('tree', (o) => {
  const g = new THREE.Group(); const sakura = o.s === 1, c = sakura ? '#ffb7d0' : (o.s === 2 ? '#3f9a4a' : '#55b85a'), H = o.h;
  put(g, m(G.cyl(0.25, 0.4, H * 0.55, 8), '#7a5231'), 0, H * 0.275, 0);
  put(g, m(G.sph(2.0, 12, 9), c), 0, H * 0.7, 0); put(g, m(G.sph(1.5, 12, 9), c), 1.2, H * 0.62, 0.4); put(g, m(G.sph(1.4, 12, 9), c), -1.0, H * 0.6, -0.5);
  return g;
});
// ---- rừng hoa
const BLOOM = [['#b48cf0', '#9a6ae0', '#d8c2ff'], ['#ff5a3a', '#e8402a', '#ffb070'], ['#ffd23a', '#f2b81a', '#fff2a0'], ['#ffb7d0', '#ff8ab8', '#ffffff']]; // phượng tím, phượng vĩ, hoa vàng, anh đào
mk('ancient', (o) => { // cây cổ thụ khổng lồ: rễ nổi, tán nhiều tầng điểm hoa hồng
  const g = new THREE.Group(), H = o.h, BARK = '#6a4a30';
  put(g, M(G.cyl(0.9, 1.5, H * 0.6, 10), BARK, { outline: true, ot: 1.03 }), 0, H * 0.3, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; put(g, m(G.cone(0.45, 2.2, 6), BARK), Math.sin(a) * 1.4, 0.5, Math.cos(a) * 1.4, Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2); }
  for (const [x, z, rz] of [[1.2, 0.3, -0.9], [-1.1, -0.4, 0.95], [0.2, 1.1, 0]]) put(g, m(G.cyl(0.35, 0.5, 3.2, 7), BARK), x, H * 0.55, z, rz === 0 ? -0.9 : 0, 0, rz);
  const leaf = ['#2f7f3a', '#3f9a44', '#4aa84e'];
  for (const [x, y, z, r, c] of [[0, 0.78, 0, 4.2, 0], [3, 0.66, 0.6, 3.0, 1], [-2.8, 0.68, -0.8, 3.1, 2], [0.6, 0.7, 2.8, 2.8, 1], [-0.6, 0.72, -2.9, 2.8, 2], [0, 0.95, 0, 2.6, 2]]) put(g, m(G.sph(r, 12, 9), leaf[c]), x, H * y, z);
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, d = 2 + rnd() * 2.6; put(g, m(G.sph(0.55 + rnd() * 0.4, 8, 6), i % 3 ? '#ffb7d0' : '#ffffff', { cast: false }), Math.sin(a) * d, H * (0.62 + rnd() * 0.3), Math.cos(a) * d); }
  for (let i = 0; i < 5; i++) { const a = rnd() * 6.28; put(g, m(G.cyl(0.03, 0.03, 3 + rnd() * 2, 4), '#3a7a2a', { cast: false }), Math.sin(a) * 2.6, H * 0.5, Math.cos(a) * 2.6); } // dây leo
  return g;
});
mk('bloomtree', (o) => { // cây hoa: phượng tím / phượng vĩ / hoa vàng
  const g = new THREE.Group(), H = o.h, C = BLOOM[o.s % 3];
  put(g, m(G.cyl(0.2, 0.34, H * 0.55, 8), '#5a3a26'), 0, H * 0.275, 0, 0, 0, 0.05);
  for (const s of [-1, 1]) put(g, m(G.cyl(0.1, 0.16, H * 0.35, 6), '#5a3a26'), s * 0.5, H * 0.55, 0, 0, 0, -s * 0.6);
  for (const [x, y, z, r, c] of [[0, 0.78, 0, 1.9, 0], [1.4, 0.68, 0.3, 1.4, 1], [-1.3, 0.7, -0.4, 1.4, 1], [0.2, 0.92, 0.6, 1.2, 2], [-0.4, 0.66, 1.2, 1.1, 0]]) put(g, m(G.sph(r, 10, 8), C[c]), x, H * y, z);
  for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, d = rnd() * 2.2; put(g, m(G.box(0.16, 0.02, 0.12), C[2], { cast: false }), Math.sin(a) * d, 0.03, Math.cos(a) * d, 0, a); } // cánh hoa rụng
  return g;
});
mk('flowerbush', (o) => { // bụi hoa hồng / cẩm tú cầu
  const g = new THREE.Group(), R = o.r, c = [['#e8203a', '#ff5a6a'], ['#6aa0ff', '#a8c8ff'], ['#ff8ab8', '#ffffff'], ['#ffffff', '#ffe08a']][Math.floor(rnd() * 4)];
  put(g, m(G.sph(R, 10, 8), '#2f8a3a'), 0, R * 0.7, 0).scale.y = 0.85;
  put(g, m(G.sph(R * 0.7, 9, 7), '#3f9e44'), R * 0.6, R * 0.5, 0.2).scale.y = 0.8;
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, e = rnd() * 1.1; put(g, m(G.sph(0.13 + rnd() * 0.06, 7, 5), c[i % 2], { cast: false }), Math.cos(a) * Math.cos(e) * R * 0.98, R * 0.7 + Math.sin(e) * R * 0.8, Math.sin(a) * Math.cos(e) * R * 0.98); }
  return g;
});
mk('flowerarch', (o) => { // cổng vòm kết hoa
  const g = new THREE.Group(), H = o.h;
  for (const s of [-1, 1]) put(g, m(G.cyl(0.12, 0.14, H, 8), '#f4f0e8'), s * 1.7, H / 2, 0);
  put(g, M(G.tor(1.7, 0.13, 24, Math.PI), '#f4f0e8', { outline: true }), 0, H, 0);
  const cols = ['#ff8ab8', '#ffffff', '#ff5a7a', '#ffd23a', '#b48cf0'];
  for (let i = 0; i <= 26; i++) {
    const a = Math.PI * (1 - Math.min(1, Math.max(0, (i - 4) / 18))), x = i < 4 ? -1.7 : i > 22 ? 1.7 : Math.cos(a) * 1.7, y = i < 4 ? H * (i / 4) : i > 22 ? H * ((26 - i) / 4) : H + Math.sin(a) * 1.7;
    put(g, m(G.sph(0.22, 8, 6), '#3f9a44', { cast: false }), x + (rnd() - 0.5) * 0.2, y, (rnd() - 0.5) * 0.3);
    put(g, m(G.sph(0.14, 7, 5), cols[i % 5], { cast: false }), x + (rnd() - 0.5) * 0.3, y + 0.1, 0.18);
  }
  return g;
});
mk('log', () => { // khúc gỗ đổ có rêu
  const g = new THREE.Group();
  put(g, M(G.cyl(0.42, 0.45, 2.2, 10), '#6a4a30', { outline: true }), 0, 0.42, 0, Math.PI / 2);
  for (const z of [-1.1, 1.1]) put(g, m(G.cyl(0.36, 0.36, 0.02, 10), '#c8a070'), 0, 0.42, z, Math.PI / 2);
  for (let i = 0; i < 5; i++) put(g, m(G.sph(0.2, 7, 5), '#5aa040', { cast: false }), (rnd() - 0.5) * 0.4, 0.8, -0.9 + i * 0.45).scale.y = 0.5;
  put(g, m(G.sph(0.09, 6, 5), '#ffffff', { cast: false }), 0.2, 0.86, 0.3); put(g, m(G.sph(0.09, 6, 5), '#ffd23a', { cast: false }), -0.15, 0.84, -0.4);
  return g;
});
mk('mushroom', (o) => { // nấm đỏ chấm trắng
  const g = new THREE.Group(), H = o.h;
  put(g, M(G.cyl(0.12, 0.16, H, 8), '#f4ecdc', { outline: true }), 0, H / 2, 0);
  const cap = put(g, M(G.sph(0.42, 12, 8), '#e8302a', { outline: true }), 0, H, 0); cap.scale.y = 0.6;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; put(g, m(G.sph(0.06, 6, 5), '#ffffff', { cast: false }), Math.sin(a) * 0.28, H + 0.15, Math.cos(a) * 0.28); }
  return g;
});
mk('bench', () => {
  const g = new THREE.Group();
  put(g, m(G.box(1.6, 0.1, 0.5), '#8a5d34'), 0, 0.5, 0); put(g, m(G.box(1.6, 0.4, 0.08), '#8a5d34'), 0, 0.85, -0.25, -0.15);
  for (const x of [-0.7, 0.7]) put(g, m(G.box(0.08, 0.5, 0.5), '#2d2f38'), x, 0.25, 0);
  return g;
});
mk('flowerbed', () => {
  const g = new THREE.Group();
  put(g, m(G.cyl(1.4, 1.5, 0.5, 14), '#a8a29a'), 0, 0.25, 0); put(g, m(G.cyl(1.25, 1.25, 0.06, 14), '#4b3626'), 0, 0.5, 0);
  const cols = ['#ff6b8b', '#ffd24a', '#ffffff', '#b06aff', '#ff9a3c'];
  for (let i = 0; i < 20; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.1; put(g, m(G.sph(0.14, 6, 5), cols[i % 5], { cast: false }), Math.cos(a) * r, 0.65 + rnd() * 0.12, Math.sin(a) * r); put(g, m(G.cyl(0.015, 0.015, 0.2, 3), '#3a8a3a', { cast: false }), Math.cos(a) * r, 0.55, Math.sin(a) * r); }
  return g;
});
mk('kiosk', () => {
  const g = new THREE.Group();
  put(g, m(G.box(3.4, 2.4, 3.4), '#e8d9b8'), 0, 1.2, 0); put(g, m(G.box(3.8, 0.25, 3.8), '#a84a3a'), 0, 2.55, 0);
  for (let i = 0; i < 6; i++) put(g, m(G.box(0.64, 0.06, 0.9), i % 2 ? '#ffffff' : '#e24b4b'), -1.6 + i * 0.64, 2.2, 2.0, 0.25);
  put(g, m(G.box(2.2, 0.9, 0.04), '#2a3550'), 0, 1.5, 1.72); put(g, m(G.box(2.4, 0.1, 0.5), '#8a5d34'), 0, 1.0, 1.9);
  return g;
});
mk('statue', () => {
  const g = new THREE.Group(); const c = '#c3c8cf';
  put(g, m(G.box(1.6, 1.2, 1.6), '#9ba1a9'), 0, 0.6, 0); put(g, m(G.cyl(0.3, 0.45, 1.5, 10), c), 0, 1.95, 0); put(g, m(G.sph(0.25, 10, 8), c), 0, 2.95, 0);
  put(g, m(G.cyl(0.07, 0.07, 1.5, 6), c), 0.5, 2.3, 0.2, 0, 0, -0.35);
  return g;
});
mk('banyan', (o) => {
  const g = new THREE.Group(); const c = '#6a4a30';
  for (let i = 0; i < 5; i++) { const a = i * 1.25; put(g, m(G.cyl(0.35, 0.55, o.h * 0.6, 7), c), Math.cos(a) * 0.5, o.h * 0.3, Math.sin(a) * 0.5, Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); }
  for (const [x, y, z, r] of [[0, 8.5, 0, 3.4], [3, 7.6, 1.2, 2.8], [-3, 7.8, -1, 2.9], [1, 8.2, -3, 2.6], [-1.5, 8, 3, 2.7]]) put(g, m(G.sph(r, 12, 9), '#2f8a3f'), x, y, z);
  for (let i = 0; i < 12; i++) { const a = i * 0.53; put(g, m(G.cyl(0.04, 0.05, 4.5, 4), '#6a4a30', { cast: false }), Math.cos(a) * 2.8, 5.8, Math.sin(a) * 2.8); }
  put(g, m(G.box(0.7, 0.9, 0.5), '#b83a3a'), 1.0, 0.8, 0.9); // miếu nhỏ dưới gốc đa
  return g;
});
mk('teatable', () => {
  const g = new THREE.Group();
  put(g, m(G.cyl(0.55, 0.55, 0.06, 14), '#3d6fb5'), 0, 0.72, 0); put(g, m(G.cyl(0.07, 0.07, 0.7, 6), '#6b6f78'), 0, 0.36, 0); put(g, m(G.cyl(0.35, 0.4, 0.05, 12), '#6b6f78'), 0, 0.03, 0);
  put(g, m(G.cyl(0.1, 0.1, 0.3, 8), '#d83a3a'), 0.2, 0.9, 0.1); put(g, m(G.cyl(0.035, 0.03, 0.07, 8), '#ffffff'), -0.2, 0.78, 0.15); put(g, m(G.cyl(0.035, 0.03, 0.07, 8), '#ffffff'), -0.1, 0.78, -0.25);
  put(g, m(G.box(0.3, 0.02, 0.2), '#e8d9a8'), 0, 0.76, 0.2);
  return g;
});
mk('stool', (o) => {
  const g = new THREE.Group(); const c = ['#d83a3a', '#3a6fd8', '#2fa84f', '#e8b82a'][o.s % 4];
  put(g, m(G.cyl(0.24, 0.2, 0.4, 12), c), 0, 0.2, 0); put(g, m(G.cyl(0.22, 0.22, 0.05, 12), darkOf(c)), 0, 0.42, 0);
  return g;
});
const darkOf = (c) => '#' + new THREE.Color(c).multiplyScalar(0.8).getHexString();
mk('parasol', (o) => {
  const g = new THREE.Group(); const c = ['#e24b4b', '#2f78c9', '#e8b82a', '#2fa84f'][o.s % 4];
  put(g, m(G.cyl(0.05, 0.07, 3.2, 6), '#555b66'), 0, 1.6, 0); put(g, m(G.cone(2.3, 0.8, 12), c), 0, 3.3, 0); put(g, m(G.cone(1.1, 0.4, 12), '#ffffff'), 0, 3.5, 0);
  put(g, m(G.cyl(0.4, 0.5, 0.2, 8), '#444'), 0, 0.1, 0);
  return g;
});
mk('bike', (o) => {
  const g = new THREE.Group(); const c = ['#d83a3a', '#2f6fd6', '#2a2a2e', '#e8e8ee', '#2a9d5c', '#e8b82a'][o.s * 2 % 6];
  for (const z of [-0.55, 0.6]) put(g, m(G.cyl(0.33, 0.33, 0.14, 14), '#18181c'), 0, 0.33, z, 0, 0, Math.PI / 2);
  put(g, m(G.box(0.35, 0.3, 1.0), c), 0, 0.72, 0.1); put(g, m(G.box(0.3, 0.12, 0.7), '#1d1d22'), 0, 0.92, -0.25); put(g, m(G.box(0.2, 0.4, 0.15), '#3a3a42'), 0, 0.58, 0.55, 0.3);
  put(g, m(G.cyl(0.03, 0.03, 0.8, 5), '#888'), 0, 1.0, 0.65, 0.35, 0, Math.PI / 2).scale.set(1, 0.6, 1);
  put(g, m(G.sph(0.11, 8, 6), '#fff2b0', { emissive: '#ffe070', cast: false }), 0, 1.0, 0.8);
  return g;
});
mk('cooler', () => {
  const g = new THREE.Group();
  put(g, m(G.box(0.9, 0.7, 0.6), '#2f78c9'), 0, 0.35, 0); put(g, m(G.box(0.95, 0.12, 0.65), '#ffffff'), 0, 0.76, 0); put(g, m(G.box(0.3, 0.05, 0.05), '#222'), 0, 0.85, 0);
  return g;
});

/* --------------------------------------------------------------- Sân bóng */
const netTex = () => canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 3; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, 6);
mk('goal', () => { // khung thành 7,32 x 2,44 + lưới
  const g = new THREE.Group(), W = 7.32, H = 2.44, D = 2, post = (x, y, z, h, rx = 0, rz = 0) => put(g, m(G.cyl(0.07, 0.07, h, 12), '#f4f4f4'), x, y, z, rx, 0, rz);
  for (const s of [-1, 1]) { post(s * W / 2, H / 2, 0, H); post(s * W / 2, H / 2, -D, H); put(g, m(G.box(0.06, 0.06, D), '#dcdcdc'), s * W / 2, H, -D / 2); }
  post(0, H, 0, W, 0, Math.PI / 2); post(0, H, -D, W, 0, Math.PI / 2);
  const nm = new THREE.MeshBasicMaterial({ map: netTex(), transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  const net = (w, h, x, y, z, ry, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), nm); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); };
  net(W, H, 0, H / 2, -D, 0); net(W, D, 0, H, -D / 2, 0, Math.PI / 2); for (const s of [-1, 1]) net(D, H, s * W / 2, H / 2, -D / 2, Math.PI / 2);
  return g;
});
const ADS = [['ANIME BRAWL', '#1f3a8a'], ['SIUUUU!', '#c8102e'], ['WORLD CUP', '#0a7a3a'], ['GOAL!', '#111111'], ['CÀ PHÊ SỮA ĐÁ', '#7a3a1a'], ['TRÀ ĐÁ 5K', '#c87a10']];
const adTex = {};
mk('adboard', (o) => { // bảng quảng cáo LED dài 5,4 m
  const g = new THREE.Group(), i = Math.floor(Math.abs(o.x * 3 + o.z)) % ADS.length, [txt, bg] = ADS[i];
  const tex = adTex[i] || (adTex[i] = canvasTex(512, 96, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = 'bold 62px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + 3); }));
  put(g, m(G.box(0.25, 1.0, 5.4), '#1a1a20'), 0, 0.5, 0);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 0.9), new THREE.MeshBasicMaterial({ map: tex })); p.position.set(s * 0.13, 0.5, 0); p.rotation.y = s * Math.PI / 2; g.add(p); }
  return g;
});
mk('dugout', () => { // cabin dự bị: mái kính cong, ghế đỏ
  const g = new THREE.Group();
  put(g, m(G.box(1.8, 0.1, 6.4), '#2a2d36'), 0, 2.25, 0); put(g, m(G.box(0.1, 2.2, 6.4), '#3a3f4a'), -0.9, 1.1, 0);
  for (const z of [-3.15, 3.15]) put(g, m(G.box(1.8, 2.2, 0.1), '#9fd0ff', { opacity: 0.45 }), 0, 1.1, z);
  for (let i = 0; i < 7; i++) { put(g, m(G.box(0.55, 0.1, 0.55), '#c8102e'), -0.35, 0.55, -2.6 + i * 0.86); put(g, m(G.box(0.08, 0.6, 0.55), '#c8102e'), -0.65, 0.85, -2.6 + i * 0.86); }
  return g;
});
mk('cornerflag', () => { const g = new THREE.Group(); put(g, m(G.cyl(0.03, 0.03, 1.6, 8), '#f4f4f4'), 0, 0.8, 0); put(g, m(G.box(0.02, 0.35, 0.5), '#ffd23a'), 0, 1.42, 0.25); return g; });
mk('tvcamera', () => { // máy quay truyền hình trên chân ba càng
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; put(g, m(G.cyl(0.03, 0.03, 1.5, 6), '#2a2a30'), Math.sin(a) * 0.3, 0.7, Math.cos(a) * 0.3, Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); }
  put(g, m(G.box(0.4, 0.4, 0.8), '#1a1a20'), 0, 1.6, 0); put(g, m(G.cyl(0.14, 0.17, 0.4, 14), '#2a2a30'), 0, 1.62, 0.55, Math.PI / 2); put(g, m(G.box(0.12, 0.1, 0.1), '#ff2a2a', { emissive: '#aa0000' }), 0.12, 1.85, 0.2);
  return g;
});
mk('ballbag', () => { // túi lưới đựng bóng
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) put(g, m(G.sph(0.16, 12, 9), i % 2 ? '#f4f4f4' : '#1a1a1a'), Math.cos(i) * 0.16, 0.18 + (i % 3) * 0.12, Math.sin(i) * 0.16);
  put(g, m(G.cyl(0.36, 0.3, 0.6, 12, true), '#2a6ad0', { opacity: 0.35, side: THREE.DoubleSide }), 0, 0.3, 0);
  return g;
});
mk('fkwall', () => { // hàng rào hình nhân tập đá phạt
  const g = new THREE.Group();
  for (const z of [-0.9, 0, 0.9]) { put(g, m(G.cap(0.22, 1.1), '#ffd23a'), 0, 0.85, z); put(g, m(G.sph(0.17, 12, 9), '#ffd23a'), 0, 1.7, z); put(g, m(G.box(0.08, 0.5, 0.5), '#1a1a1a'), 0, 0.2, z); }
  return g;
});

/* --------------------------------------------------------------- Phố Ý */
mk('belltower', () => { // tháp chuông nhà thờ
  const g = new THREE.Group();
  put(g, m(G.box(4.4, 12, 4.4), '#d9a566'), 0, 6, 0); put(g, m(G.box(4.8, 0.4, 4.8), '#f0e2c4'), 0, 12.1, 0); put(g, m(G.box(4.8, 0.5, 4.8), '#b8956a'), 0, 0.25, 0);
  for (const x of [-1.8, 1.8]) for (const z of [-1.8, 1.8]) put(g, m(G.box(0.7, 3.2, 0.7), '#e8c48a'), x, 13.9, z);
  put(g, m(G.cyl(0.35, 0.9, 1.3, 14), '#a8823a'), 0, 14, 0); put(g, m(G.box(4.8, 0.45, 4.8), '#f0e2c4'), 0, 15.7, 0);
  put(g, m(G.cone(3.4, 3.2, 4), '#b04a2a'), 0, 17.5, 0, 0, Math.PI / 4); put(g, m(G.box(0.14, 1.1, 0.14), '#3a3a40'), 0, 19.6, 0); put(g, m(G.box(0.6, 0.14, 0.14), '#3a3a40'), 0, 19.8, 0);
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.rotation.y = i * Math.PI / 2; g.add(f);
    put(f, m(G.cyl(0.85, 0.85, 0.1, 24), '#fdf6e4'), 0, 10.3, 2.22, Math.PI / 2); put(f, m(G.box(0.08, 0.65, 0.04), '#222222'), 0, 10.55, 2.3); put(f, m(G.box(0.48, 0.08, 0.04), '#222222'), 0.2, 10.3, 2.3);
    for (const y of [3.4, 6.8]) { put(f, m(G.box(0.9, 1.6, 0.1), '#3a2a22'), 0, y, 2.22); put(f, m(G.cyl(0.45, 0.45, 0.1, 16), '#3a2a22'), 0, y + 0.8, 2.22, Math.PI / 2); } }
  return g;
});
mk('itarch', () => { // cổng vòm gạch bắc ngang lối đi
  const g = new THREE.Group();
  for (const x of [-3.1, 3.1]) { put(g, m(G.box(1.3, 4.2, 1.3), '#c9925a'), x, 2.1, 0); put(g, m(G.box(1.5, 0.35, 1.5), '#e8d6b0'), x, 4.2, 0); }
  for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; put(g, m(G.box(1.05, 0.55, 1.15), i % 2 ? '#e8d6b0' : '#b87a4a'), Math.cos(a) * 2.8, 4.2 + Math.sin(a) * 1.5, 0, 0, 0, Math.atan2(1.5 * Math.cos(a), -2.8 * Math.sin(a))); }
  put(g, m(G.box(7.6, 0.4, 1.4), '#e8c48a'), 0, 6.2, 0); put(g, m(G.box(7.9, 0.2, 1.7), '#b04a2a'), 0, 6.5, 0);
  return g;
});
mk('stall', (o) => { // sạp chợ rau quả, mái bạt sọc cờ Ý
  const g = new THREE.Group(), cc = [['#d8302a', '#ff8a1a'], ['#4a9a30', '#c8d83a'], ['#ffd23a', '#d8302a'], ['#7a2a7a', '#4a9a30']][Math.abs(Math.round(o.x)) % 4];
  put(g, m(G.box(2.6, 0.85, 1.3), '#8a5d34'), 0, 0.43, 0); put(g, m(G.box(2.7, 0.1, 1.4), '#b4824f'), 0, 0.9, 0);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) put(g, m(G.sph(0.15, 8, 6), cc[(i >> 2) % 2]), -1.05 + i * 0.3, 1.05, -0.35 + j * 0.34);
  for (const x of [-1.3, 1.3]) put(g, m(G.cyl(0.05, 0.05, 2.5, 6), '#5a3b22'), x, 1.25, -0.6);
  for (let i = 0; i < 9; i++) put(g, m(G.box(0.33, 0.07, 1.8), ['#1f8a4a', '#f4f0e4', '#c8302a'][i % 3]), -1.32 + i * 0.33, 2.55, -0.05, 0.22);
  return g;
});
mk('cypress', (o) => {
  const g = new THREE.Group(), h = o.h;
  put(g, m(G.cyl(0.14, 0.18, 0.9, 8), '#6a4524'), 0, 0.45, 0);
  put(g, m(G.sph(0.62, 12, 10), '#2f6a38'), 0, h * 0.46, 0).scale.set(1, h * 0.64, 1);
  put(g, m(G.cone(0.34, h * 0.28, 10), '#2f6a38'), 0, h * 0.88, 0);
  return g;
});
mk('clothesline', (o) => { // dây phơi quần áo
  const g = new THREE.Group(), c = ['#e24b4b', '#f4f0e4', '#4a8ad8', '#ffd24a', '#4cc27a'];
  for (const x of [-2.2, 2.2]) put(g, m(G.cyl(0.06, 0.08, 4.2, 6), '#5a3b22'), x, 2.1, 0);
  put(g, m(G.box(4.4, 0.03, 0.03), '#333333', { cast: false }), 0, 4.05, 0);
  for (let i = 0; i < 5; i++) put(g, m(G.box(0.55, 0.6 + (i % 2) * 0.3, 0.04), c[(i + o.s) % 5]), -1.55 + i * 0.78, 3.7 - (i % 2) * 0.15, 0);
  return g;
});

mk('dbflag', () => { // cờ giải đấu
  const g = new THREE.Group();
  put(g, m(G.cyl(0.08, 0.1, 6, 8), '#8a5d34'), 0, 3, 0); put(g, m(G.sph(0.16, 10, 8), '#ffc63a'), 0, 6.05, 0);
  put(g, m(G.box(0.06, 2.4, 1.1), '#e8501a'), 0, 4.5, 0.6); put(g, m(G.cyl(0.36, 0.36, 0.09, 20), '#ffffff'), 0, 4.8, 0.6, 0, 0, Math.PI / 2);
  return g;
});

/* --------------------------------------------------------------- Nhà */
const STY = {
  italy:     { wall: '#e9b96e', roof: '#b04a2a', floor: '#c9a47a', trim: '#2f6a4a' },
  streamroom: { wall: '#2e2a3e', roof: '#1c1828', floor: '#3a3448', trim: '#ff3ac8', flat: true },
  neonshop:  { wall: '#2a2a38', roof: '#18161f', floor: '#33303e', trim: '#3ae8ff', flat: true },
  spacepod:  { wall: '#c8d0dc', roof: '#8a94a8', floor: '#5a6270', trim: '#ff8a2a', flat: true },
  titanruin: { wall: '#4f4460', roof: '#352c44', floor: '#403650', trim: '#a06ad8', flat: true },
  adobe:     { wall: '#d9a86a', roof: '#b9824a', floor: '#c99a62', trim: '#8a5a30', flat: true },
  meeting:   { wall: '#dfe6ef', roof: '#8a94a8', floor: '#6a7488', trim: '#3a5a8a', flat: true },
  cabin:     { wall: '#b88a5a', roof: '#8a3b2a', floor: '#a8794a', trim: '#6a4524' },
  shop:      { wall: '#e8d9b8', roof: '#555a66', floor: '#c9c1b2', trim: '#b3261e', flat: true },
  chapel:    { wall: '#a8adb5', roof: '#4a4f5a', floor: '#8a8f98', trim: '#5a5f6a' },
  pavilion:  { wall: '#f0e6d0', roof: '#3d8a6a', floor: '#c9b08a', trim: '#8a5d34' },
  temple:    { wall: '#f2ead8', roof: '#2a2a33', floor: '#8a6a4a', trim: '#7a2a1e' },
  townhouse: { wall: '#e8c27a', roof: '#c0502a', floor: '#b89a70', trim: '#7a4a2a' },
};
mk('house', (o) => {
  const st = STY[o.style] || STY.cabin, w = o.w, d = o.d, h = o.h, g = new THREE.Group();
  const gm = toon('#fff').gradientMap;
  const mat = (c, extra = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: gm, transparent: true, opacity: 1, ...extra });
  const wallMat = mat(st.wall), trimMat = mat(st.trim), glassMat = mat('#9fd8ff', { emissive: new THREE.Color('#335577') });
  const fade = [{ m: wallMat, base: 1 }, { m: trimMat, base: 1 }, { m: glassMat, base: 0.9 }];
  const B = (mt, bw, bh, bd, x, y, z, ry = 0, cast = true) => { const mm = new THREE.Mesh(G.box(bw, bh, bd), mt); mm.position.set(x, y, z); mm.rotation.y = ry; mm.castShadow = cast; mm.receiveShadow = true; g.add(mm); return mm; };
  put(g, m(G.box(w + 0.2, 0.14, d + 0.2), st.floor, { cast: false }), 0, 0.07, 0).receiveShadow = true;
  // tường (chừa cửa chính rộng 2.6m ở mặt +Z)
  B(wallMat, w, h, 0.3, 0, h / 2, -d / 2); B(wallMat, 0.3, h, d, -w / 2, h / 2, 0); B(wallMat, 0.3, h, d, w / 2, h / 2, 0);
  const seg = (w - 2.6) / 2;
  B(wallMat, seg, h, 0.3, -(1.3 + seg / 2), h / 2, d / 2); B(wallMat, seg, h, 0.3, 1.3 + seg / 2, h / 2, d / 2); B(wallMat, 2.6, h - 2.7, 0.3, 0, 2.7 + (h - 2.7) / 2, d / 2);
  B(trimMat, w + 0.4, 0.25, d + 0.4, 0, 0.12, 0, 0, false); B(trimMat, 2.9, 0.18, 0.4, 0, 2.7, d / 2, 0, false);
  for (const sx of [-1, 1]) B(trimMat, 0.18, 2.7, 0.4, sx * 1.4, 1.35, d / 2, 0, false);
  // cửa sổ
  const win = (x, z, ry) => { B(glassMat, 1.5, 1.2, 0.12, x, 2.0, z, ry, false); B(trimMat, 1.7, 0.1, 0.16, x, 2.65, z, ry, false); B(trimMat, 1.7, 0.1, 0.16, x, 1.35, z, ry, false); };
  win(-w / 4, -d / 2 - 0.15, 0); win(w / 4, -d / 2 - 0.15, 0);
  for (const sx of [-1, 1]) { win(sx * (w / 2 + 0.15), -d / 4, Math.PI / 2); win(sx * (w / 2 + 0.15), d / 4, Math.PI / 2); }
  win(-(1.3 + seg / 2), d / 2 + 0.15, 0); win(1.3 + seg / 2, d / 2 + 0.15, 0);
  // cánh cửa mở
  B(trimMat, 1.25, 2.5, 0.08, -1.55, 1.25, d / 2 + 0.7, Math.PI / 2 - 0.15, false);
  // mái
  const roofG = new THREE.Group(); roofG.position.y = h; g.add(roofG);
  if (st.flat) {
    const r1 = m(G.box(w + 0.8, 0.35, d + 0.8), st.roof); r1.position.y = 0.17; roofG.add(r1);
    if (o.style !== 'adobe') { const sign = new THREE.Mesh(G.box(w * 0.7, 0.9, 0.2), new THREE.MeshToonMaterial({ color: st.trim, emissive: new THREE.Color('#401008'), gradientMap: gm })); sign.position.set(0, 0.9, d / 2 + 0.3); roofG.add(sign); }
    else for (let i = -2; i <= 2; i++) B(trimMat, 0.16, 0.16, 1.0, i * (w / 5), -0.25, d / 2 + 0.4, 0, false); // đầu xà gỗ nhô ra
    if (o.style === 'meeting') { // biển tên phòng, không có mái hiên
      const tex = canvasTex(512, 64, (c, cw, ch) => { c.fillStyle = '#1f3a6a'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#ffffff'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PHÒNG HỌP', cw / 2, ch / 2 + 2); });
      const label = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.68, 0.82), new THREE.MeshBasicMaterial({ map: tex })); label.position.set(0, 0.9, d / 2 + 0.41); roofG.add(label);
    } else if (o.style !== 'adobe') for (let i = 0; i < 8; i++) B(i % 2 ? trimMat : wallMat, (w * 0.8) / 8, 0.1, 2.2, -w * 0.4 + ((i + 0.5) * w * 0.8) / 8, 3.35, d / 2 + 1.1, 0, false).rotation.x = 0.28;
  } else {
    const rh = o.style === 'chapel' ? 3.0 : h * 0.6;
    const r1 = m(G.cone(0.7071, rh, 4), st.roof); r1.rotation.y = Math.PI / 4; r1.scale.set(w * 1.16, 1, d * 1.16); r1.position.y = rh / 2; roofG.add(r1);
    if (o.style === 'chapel') { roofG.add(put(new THREE.Group(), m(G.box(0.2, 1.4, 0.2), '#d8d8e0'), 0, rh + 0.5, 0)); roofG.add(put(new THREE.Group(), m(G.box(0.8, 0.2, 0.2), '#d8d8e0'), 0, rh + 0.8, 0)); }
    else if (o.style === 'temple') { // mái chùa: diềm đỏ, đầu đao cong vút, nóc có hoa văn
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(roofG, m(G.cone(0.25, 1.4, 5), st.roof), sx * w * 0.58, 0.35, sz * d * 0.58, sz * 0.9, 0, -sx * 0.9);
      put(roofG, m(G.box(w * 0.7, 0.35, 0.35), st.roof), 0, rh - 0.05, 0); put(roofG, m(G.box(0.5, 0.5, 0.5), '#c8a040'), 0, rh + 0.2, 0, 0, Math.PI / 4);
      B(trimMat, w + 0.6, 0.3, d + 0.6, 0, h - 0.1, 0, 0, false);
      for (const sx of [-1, 1]) B(trimMat, 0.35, h, 0.35, sx * (w / 2 + 0.3), h / 2, d / 2 + 0.3, 0, false);
    }
    else if (o.style !== 'pavilion') put(roofG, m(G.box(0.8, 1.6, 0.8), '#8a8f98'), w * 0.25, rh * 0.5, -d * 0.18);
  }
  // nội thất (không va chạm)
  const P = (gm2, c, x, y, z, ry = 0) => put(g, m(gm2, c), x, y, z, 0, ry, 0);
  P(G.sph(0.14, 8, 6), '#fff3c0', 0, h - 0.5, 0).material = toon('#fff3c0', { emissive: '#ffd860' });
  if (o.style === 'meeting') { // phòng họp: bàn dài, ghế, màn chiếu
    P(G.box(4.6, 0.12, 1.7), '#8a5d3a', 0, 0.8, -0.4); for (const x of [-1.8, 1.8]) P(G.box(0.16, 0.75, 1.2), '#3a3f4c', x, 0.4, -0.4);
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { P(G.box(0.6, 0.12, 0.6), '#2a2f3e', i * 1.45, 0.5, -0.4 + s * 1.35); P(G.box(0.6, 0.7, 0.1), '#2a2f3e', i * 1.45, 0.9, -0.4 + s * 1.65); }
    P(G.box(4.2, 1.7, 0.08), '#f4f6fa', 0, 2.0, -d / 2 + 0.22); for (let i = 0; i < 5; i++) P(G.box(0.34, 0.25 + i * 0.2, 0.04), ['#e24b4b', '#ffb020', '#4ab0ff', '#4cc27a', '#8a6aff'][i], -1.2 + i * 0.6, 1.5 + i * 0.1, -d / 2 + 0.28);
  } else if (o.style === 'cabin') {
    P(G.box(1.6, 0.4, 2.2), st.trim, -w / 2 + 1.2, 0.35, -d / 2 + 1.5); P(G.box(1.5, 0.2, 2.1), '#f4efe6', -w / 2 + 1.2, 0.65, -d / 2 + 1.5); P(G.box(1.1, 0.14, 0.5), '#d94a4a', -w / 2 + 1.2, 0.8, -d / 2 + 0.7);
    P(G.cyl(0.55, 0.55, 0.08, 12), '#c9915c', w / 2 - 1.8, 0.8, -d / 2 + 1.6); P(G.cyl(0.08, 0.08, 0.7, 6), st.trim, w / 2 - 1.8, 0.4, -d / 2 + 1.6);
    P(G.cyl(0.25, 0.22, 0.45, 8), '#7a4a2a', w / 2 - 2.8, 0.35, -d / 2 + 1.6); P(G.box(0.5, 1.8, 2.4), st.trim, w / 2 - 0.5, 1.0, 0.5);
  } else if (o.style === 'shop') {
    P(G.box(w * 0.6, 1.05, 0.9), st.trim, 0, 0.6, -d / 2 + 2.4); P(G.box(w * 0.64, 0.1, 1.0), '#f0e6d0', 0, 1.18, -d / 2 + 2.4);
    P(G.box(w - 1.2, 2.4, 0.5), '#6a4a2a', 0, 1.3, -d / 2 + 0.55);
    const cc = ['#e24b4b', '#ffd24a', '#4ab0ff', '#4cc27a', '#b06aff'];
    for (let i = 0; i < 12; i++) P(G.box(0.5, 0.4, 0.3), cc[i % 5], -w / 2 + 1.2 + i * ((w - 2.4) / 11), 0.9 + (i % 3) * 0.7, -d / 2 + 0.88);
    P(G.box(1.1, 1.0, 1.1), '#b4824f', w / 2 - 1.2, 0.55, d / 2 - 1.3); P(G.box(1.0, 0.8, 1.0), '#b4824f', -w / 2 + 1.2, 0.45, d / 2 - 1.3);
  } else if (o.style === 'chapel') {
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { P(G.box(2.4, 0.5, 0.6), '#7a4a2a', sx * 2.3, 0.4, -2.3 - i * 1.7); P(G.box(2.4, 0.9, 0.1), '#7a4a2a', sx * 2.3, 0.9, -2.65 - i * 1.7); }
    P(G.box(3.2, 1.0, 1.0), '#c9ced6', 0, 0.6, -d / 2 + 1.0); P(G.box(0.12, 1.0, 0.12), '#e7b94b', 0, 1.6, -d / 2 + 1.0); P(G.box(0.5, 0.12, 0.12), '#e7b94b', 0, 1.8, -d / 2 + 1.0);
    ['#ff5a7a', '#5ac8ff', '#ffd24a'].forEach((c, i) => put(g, m(G.box(0.8, 2.6, 0.06), c, { emissive: c, cast: false }), (i - 1) * 1.1, 2.7, -d / 2 + 0.2));
    for (const sx of [-1, 1]) P(G.cyl(0.06, 0.06, 0.6, 6), '#f4efe6', sx * 1.5, 1.4, -d / 2 + 1.0);
  } else if (o.style === 'pavilion') {
    for (const [x, z] of [[-w / 2 + 1.6, -d / 2 + 1.6], [w / 2 - 1.6, -d / 2 + 1.6], [-w / 2 + 1.6, d / 2 - 2], [w / 2 - 1.6, d / 2 - 2]]) {
      P(G.cyl(0.6, 0.6, 0.08, 12), '#f4efe6', x, 0.8, z); P(G.cyl(0.07, 0.07, 0.7, 6), '#555b66', x, 0.4, z);
      for (let k = 0; k < 2; k++) P(G.cyl(0.25, 0.22, 0.45, 8), ['#e24b4b', '#2f78c9'][k], x + (k ? 0.95 : -0.95), 0.35, z);
    }
    P(G.box(w * 0.5, 1.0, 0.8), st.trim, 0, 0.6, -d / 2 + 0.7);
  } else { // townhouse
    P(G.box(2.4, 0.6, 1.0), '#6a7fa8', -w / 2 + 1.5, 0.45, -d / 2 + 1.0); P(G.box(2.4, 0.8, 0.25), '#6a7fa8', -w / 2 + 1.5, 0.9, -d / 2 + 0.55);
    P(G.box(1.8, 1.0, 0.1), '#15151f', w / 2 - 2.2, 1.5, -d / 2 + 0.3); P(G.box(2.0, 0.5, 0.7), st.trim, w / 2 - 2.2, 0.35, -d / 2 + 0.7);
    P(G.cyl(0.6, 0.6, 0.08, 12), '#c9915c', w / 2 - 1.4, 0.7, d / 2 - 2); P(G.cyl(0.07, 0.07, 0.6, 6), st.trim, w / 2 - 1.4, 0.35, d / 2 - 2);
    P(G.cyl(0.3, 0.25, 0.5, 8), '#a8582a', -w / 2 + 1, 0.3, d / 2 - 1.2); P(G.sph(0.45, 8, 6), '#3d9c52', -w / 2 + 1, 0.95, d / 2 - 1.2);
  }
  g.userData = { fade, roof: roofG, w, d };
  return g;
});

/* ---- Zombie Apocalypse ---- */
const signTex = (text, sub, bg) => canvasTex(512, 160, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffe9a0'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 58px sans-serif'; c.fillText(text, w / 2, h * 0.4, w - 30); c.font = 'bold 30px sans-serif'; c.fillStyle = '#ffe9a0'; c.fillText(sub, w / 2, h * 0.76, w - 30); });
const sign = (g, text, sub, bg, y, w) => { const tex = signTex(text, sub, bg); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.3125), new THREE.MeshBasicMaterial({ map: tex })); p.position.set(0, y, s * 0.55); p.rotation.y = s > 0 ? 0 : Math.PI; g.add(p); } };
mk('zwall', (o) => { // tường bê tông phong toả có dây thép gai
  const g = new THREE.Group();
  put(g, m(G.box(o.len + 0.8, 5.4, 0.9), '#5c5f66'), 0, 2.7, 0);
  put(g, m(G.box(o.len + 1, 0.4, 1.2), '#3c3f46', { cast: false }), 0, 5.55, 0);
  for (let x = -o.len / 2; x <= o.len / 2; x += 5) put(g, m(G.box(0.5, 5.4, 1.15), '#46494f', { cast: false }), x, 2.7, 0);
  for (let x = -o.len / 2; x <= o.len / 2; x += 1.6) put(g, m(G.tor(0.34, 0.035, 8), '#8a8f98', { cast: false }), x, 6.0, 0, 0, Math.PI / 2, 0);
  return g;
});
mk('zgate', (o) => { // cổng khoá: song sắt + đèn đỏ
  const g = new THREE.Group();
  for (let x = -o.len / 2 + 0.4; x <= o.len / 2; x += 0.75) put(g, m(G.box(0.18, 5, 0.18), '#2a2c32', { cast: false }), x, 2.5, 0);
  for (const y of [0.5, 2.6, 4.8]) put(g, m(G.box(o.len, 0.25, 0.3), '#c8a030', { cast: false }), 0, y, 0);
  for (const s of [-1, 1]) { put(g, m(G.box(0.9, 6, 1.1), '#3c3f46'), s * (o.len / 2 + 0.2), 3, 0); put(g, m(G.sph(0.28, 8, 6), '#ff3030', { emissive: '#c01010', cast: false }), s * (o.len / 2 + 0.2), 6.2, 0); }
  sign(g, 'KHU VỰC BỊ KHOÁ', 'Hạ boss để mở cổng', '#7a1a1a', 3.6, 5.4);
  return g;
});
mk('ztower', (o) => { const g = new THREE.Group(), w = o.r * 1.45, b = building(w, o.h, w, o.s % 5, ['#8a8f9a', '#9a8a80', '#7a8a9a'][o.s % 3]); g.add(b); return g; });
mk('ztent', (o) => { const g = new THREE.Group(), c = o.s === 1 ? '#6a6a48' : '#4a5a3a'; const r = put(g, m(G.cone(o.r * 1.25, o.h, 4), c), 0, o.h / 2, 0, 0, Math.PI / 4, 0); r.scale.z = 1.25; put(g, m(G.box(1.1, 1.4, 0.1), '#1a1c14', { cast: false }), 0, 0.7, o.r * 1.02); return g; });
mk('zsandbag', () => { const g = new THREE.Group(); for (let row = 0; row < 3; row++) for (let i = -1; i <= 1; i++) put(g, M(G.sph(0.42, 8, 6), row % 2 ? '#a8966a' : '#9a8a60', { outline: true }), i * 0.68 + (row % 2) * 0.3, 0.22 + row * 0.33, 0).scale.set(1, 0.48, 0.75); return g; });
mk('ztrain', (o) => { // toa tàu điện hỏng
  const g = new THREE.Group(), L = o.r * 2;
  put(g, m(G.box(2.6, 2.7, L), '#7a808c'), 0, 1.75, 0); put(g, m(G.box(2.7, 0.3, L + 0.1), '#c8a030', { cast: false }), 0, 1.2, 0); put(g, m(G.box(2.4, 0.25, L - 0.4), '#4a4f5a', { cast: false }), 0, 3.2, 0);
  for (let z = -L / 2 + 0.8; z < L / 2 - 0.4; z += 1.4) for (const s of [-1, 1]) put(g, m(G.box(0.06, 0.8, 0.9), '#1a2430', { emissive: '#0a1420', cast: false }), s * 1.31, 2.2, z);
  for (const z of [-L / 3, L / 3]) put(g, m(G.cyl(0.4, 0.4, 2.2, 10), '#1c1c22', { cast: false }), 0, 0.4, z, 0, 0, Math.PI / 2);
  return g;
});
mk('zpillar', (o) => { const g = new THREE.Group(); put(g, m(G.box(1.2, o.h, 1.2), '#4a4a52'), 0, o.h / 2, 0); put(g, m(G.box(1.3, 0.35, 1.3), '#c8a030', { cast: false }), 0, 1.1, 0); if (o.s === 0) put(g, m(G.box(0.2, 0.4, 0.2), '#ffe9a0', { emissive: '#c8a040', cast: false }), 0.66, 3.2, 0); return g; });
mk('zvat', (o) => { // bể nuôi mẫu virus
  const g = new THREE.Group(), c = ['#7aff5a', '#5affd8', '#d8ff3a'][o.s % 3];
  put(g, m(G.cyl(1.15, 1.25, 0.5, 14), '#c8d0d8'), 0, 0.25, 0); put(g, m(G.cyl(1.15, 1.15, 0.35, 14), '#c8d0d8', { cast: false }), 0, o.h, 0);
  put(g, m(G.cyl(0.98, 0.98, o.h - 0.6, 14), c, { opacity: 0.38, emissive: c, cast: false }), 0, o.h / 2 + 0.1, 0);
  put(g, m(G.sph(0.42, 8, 6), '#4a6a2a', { cast: false }), 0, o.h * 0.5, 0).scale.y = 1.7;
  return g;
});
mk('zflesh', (o) => { // khối thịt nhiễm bệnh
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + o.s, rr = i ? o.r * 0.6 : 0; put(g, M(G.sph(o.r * (i ? 0.5 : 0.85), 8, 6), i % 2 ? '#8a2a3a' : '#5a1a2a', { outline: true }), Math.sin(a) * rr, o.r * (i ? 0.3 : 0.55), Math.cos(a) * rr).scale.y = 0.75; }
  put(g, m(G.cone(o.r * 0.25, o.h, 5), '#3a0a18'), 0, o.h / 2, 0, 0.2, 0, 0.15);
  put(g, m(G.sph(o.r * 0.22, 8, 6), '#ff4a5a', { emissive: '#c0102a', cast: false }), 0, o.r * 1.1, o.r * 0.5);
  return g;
});

export function makePickup(kind) {
  const g = new THREE.Group();
  const beam = (c, hgt) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, hgt, 16, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); b.position.y = hgt / 2; g.add(b); return b; };
  if (kind === 'hp') {
    const blood = M(G.sph(0.34, 14, 10), '#e0183c', { emissive: '#a00020', outline: true, ot: 1.12 }); blood.scale.set(1, 1.1, 1); blood.position.y = 1.1; g.add(blood);
    const tip = M(G.cone(0.2, 0.42, 12), '#e0183c', { emissive: '#a00020', outline: true, ot: 1.12 }); tip.position.y = 1.55; g.add(tip);
    const blobs = []; for (let i = 0; i < 3; i++) { const b = M(G.sph(0.11, 8, 6), '#ff4a68', { emissive: '#c01030', outline: false, cast: false }); g.add(b); blobs.push(b); }
    const hl = M(G.sph(0.08, 8, 6), '#ffd0d8', { emissive: '#ffb0c0', outline: false, cast: false }); hl.position.set(-0.13, 1.25, 0.25); g.add(hl);
    const ring = M(G.tor(0.75, 0.05, 28), '#ff4466', { emissive: '#ff2244', outline: false, cast: false }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    beam('#ff3355', 7);
    g.scale.setScalar(1.5); // cục máu to gấp 1,5 lần cho dễ thấy
    g.userData.update = (t) => { blood.position.y = 1.1 + Math.sin(t * 3) * 0.12; tip.position.y = blood.position.y + 0.45; hl.position.y = blood.position.y + 0.15; const sc = 1 + Math.sin(t * 6) * 0.05; blood.scale.set(sc, 1.1 / sc, sc); ring.scale.setScalar(1 + Math.sin(t * 4) * 0.08); blobs.forEach((b, i) => { const a = t * 2 + i * 2.09; b.position.set(Math.cos(a) * 0.65, 1.0 + Math.sin(t * 3 + i) * 0.2, Math.sin(a) * 0.65); }); };
  } else if (kind === 'ammo') { // hộp đạn cho vũ khí tầm xa
    const box = new THREE.Group(); g.add(box);
    const put3 = (m, x, y, z) => { m.position.set(x, y, z); box.add(m); return m; };
    put3(M(G.box(0.72, 0.4, 0.46), '#4f6b3a', { outline: true, ot: 1.07 }), 0, 0, 0);
    put3(M(G.box(0.76, 0.09, 0.5), '#ffb020', { emissive: '#6a4400', outline: false }), 0, -0.04, 0);
    for (let i = 0; i < 4; i++) {
      put3(M(G.cyl(0.058, 0.058, 0.24, 10), '#e7b94b', { emissive: '#6a5010', outline: true, ot: 1.15 }), -0.23 + i * 0.153, 0.3, 0);
      put3(M(G.cone(0.058, 0.13, 10), '#d8602a', { emissive: '#702000', outline: true, ot: 1.15 }), -0.23 + i * 0.153, 0.485, 0);
    }
    const ring = M(G.tor(0.68, 0.045, 28), '#ffa020', { emissive: '#c07000', outline: false, cast: false }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    beam('#ffa020', 3.5);
    g.userData.update = (t) => { box.position.y = 0.68 + Math.sin(t * 2.6) * 0.09; box.rotation.y = t * 1.2; ring.scale.setScalar(1 + Math.sin(t * 4) * 0.07); };
  } else if (kind === 'core') { // rương lõi (ARAM): pha lê tím xoay trên bệ đá
    const ped = M(G.cyl(0.5, 0.65, 0.5, 8), '#8a7aa8', { outline: true }); ped.position.y = 0.25; g.add(ped);
    const gem = M(new THREE.OctahedronGeometry(0.42), '#c8a0ff', { emissive: '#7a3ad0', outline: true, ot: 1.1 }); gem.position.y = 1.2; g.add(gem);
    const sm = []; for (let i = 0; i < 3; i++) { const q = M(new THREE.OctahedronGeometry(0.13), '#ffffff', { emissive: '#c8a0ff', outline: false }); g.add(q); sm.push(q); }
    const ring = M(G.tor(0.8, 0.05, 28), '#c8a0ff', { emissive: '#8a4ae0', outline: false, cast: false }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    beam('#b890ff', 5);
    g.userData.update = (t) => { gem.position.y = 1.2 + Math.sin(t * 2.4) * 0.15; gem.rotation.y = t * 1.6; sm.forEach((q, i) => { const a = t * 2 + i * 2.09; q.position.set(Math.sin(a) * 0.7, 1.2 + Math.sin(t * 3 + i) * 0.2, Math.cos(a) * 0.7); }); ring.scale.setScalar(1 + Math.sin(t * 4) * 0.07); };
  } else {
    // rương thường (vàng) hoặc rương thần thoại (đỏ)
    const my = kind === 'mythic', it = kind === 'item';
    const K = my
      ? { body: '#7a1418', lid: '#9a1c22', top: '#b82a30', band: '#2a1a1e', bandE: '#000000', lock: '#ff4a4a', lockE: '#c01010', fx: '#ff3a3a', fxE: '#d01818', sp: '#ffb0a0', spE: '#ff5040' }
      : it ? { body: '#2a3480', lid: '#3a46b0', top: '#5060d8', band: '#7af0ff', bandE: '#2a90b0', lock: '#d08aff', lockE: '#8030c0', fx: '#7ad8ff', fxE: '#3a90d0', sp: '#d0f4ff', spE: '#8ad8ff' }
      : { body: '#8a5a2b', lid: '#9a6632', top: '#a8723a', band: '#e7b94b', bandE: '#7a5a10', lock: '#ffd75a', lockE: '#a08010', fx: '#ffd75a', fxE: '#c09a20', sp: '#fff4b0', spE: '#ffe070' };
    const body = M(G.box(1.3, 0.7, 0.85), K.body, { outline: true, ot: 1.06 }); body.position.y = 0.45; g.add(body);
    const lid = M(G.box(1.34, 0.26, 0.9), K.lid, { outline: true, ot: 1.06 }); lid.position.y = 0.92; g.add(lid);
    const top = M(G.box(1.2, 0.14, 0.7), K.top, { outline: false }); top.position.y = 1.1; g.add(top);
    for (const x of [-0.45, 0.45]) { const band = M(G.box(0.14, 1.05, 0.95), K.band, { emissive: K.bandE, outline: false }); band.position.set(x, 0.72, 0); g.add(band); }
    const lock = M(G.box(0.2, 0.26, 0.08), K.lock, { emissive: K.lockE, outline: false }); lock.position.set(0, 0.8, 0.46); g.add(lock);
    const ring = M(G.tor(0.95, 0.05, 28), K.fx, { emissive: K.fxE, outline: false, cast: false }); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    beam(K.fx, my ? 14 : 8);
    let gem = null;
    if (my) { // viên ngọc đỏ lơ lửng + sừng
      gem = M(G.sph(0.2, 6, 4), '#ff3040', { emissive: '#ff1020', outline: true, ot: 1.15, cast: false }); g.add(gem);
      for (const x of [-0.62, 0.62]) { const h = M(G.cone(0.09, 0.38, 6), '#2a1a1e', { outline: true }); h.position.set(x, 1.15, 0); h.rotation.z = -Math.sign(x) * 0.5; g.add(h); }
      g.scale.setScalar(1.12);
    }
    if (it) { // biểu tượng chỉ số lơ lửng (dấu cộng)
      gem = new THREE.Group();
      gem.add(M(G.box(0.36, 0.11, 0.11), '#7af0ff', { emissive: '#3ab0e0', outline: true, ot: 1.12, cast: false }));
      gem.add(M(G.box(0.11, 0.36, 0.11), '#7af0ff', { emissive: '#3ab0e0', outline: true, ot: 1.12, cast: false }));
      g.add(gem); g.scale.setScalar(0.92);
    }
    const sp = []; for (let i = 0; i < (my ? 6 : 4); i++) { const c = M(G.cone(0.07, 0.2, 4), K.sp, { emissive: K.spE, outline: false, cast: false }); g.add(c); sp.push(c); }
    g.userData.update = (t) => {
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
      sp.forEach((c, i) => { const a = t * 1.5 + i * (6.28 / sp.length); c.position.set(Math.cos(a) * 0.75, 1.5 + Math.sin(t * 2.5 + i) * 0.25, Math.sin(a) * 0.55); c.rotation.y = t * 3; });
      if (gem) { gem.position.set(0, 1.75 + Math.sin(t * 2.4) * 0.15, 0); gem.rotation.y = t * 2; }
    };
  }
  return g;
}

/* --------------------------------------------------------------- Dựng bản đồ */
export function buildMap(scene, id) {
  const map = S.genMap(id), half = map.half, T = THEMES[id] || THEMES.beach;
  const grp = new THREE.Group(); scene.add(grp);
  const ups = [];
  scene.background = new THREE.Color(T.fog);
  scene.fog = new THREE.Fog(T.fog, T.near, T.far);
  grp.add(skyDome(T));

  // ánh sáng
  grp.add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2] * Math.PI));
  const sun = new THREE.DirectionalLight(T.sun[0], T.sun[1] * Math.PI);
  sun.position.set(...T.sun[2]); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; const e = 46; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 5; sc.far = 160; sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  grp.add(sun); grp.add(sun.target);
  const follow = (px, pz) => { sun.position.set(px + T.sun[2][0], T.sun[2][1], pz + T.sun[2][2]); sun.target.position.set(px, 0, pz); sun.target.updateMatrixWorld(); };
  follow(0, 0);

  // mặt đất
  const gt = groundTexture(id, T);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshToonMaterial({ map: gt, gradientMap: toon('#fff').gradientMap }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; grp.add(ground);

  const decal = (w, d, c, x, z, y = 0.02, ry = 0, o = {}) => { const mm = new THREE.Mesh(G.box(w, 0.04, d), toon(c, o)); mm.position.set(x, y, z); mm.rotation.y = ry; mm.receiveShadow = true; grp.add(mm); return mm; };
  const ringPosts = (post, rail, h, step) => { // hàng rào bao quanh
    const L = half + 0.6;
    for (let s = 0; s < 4; s++) {
      const ry = s * Math.PI / 2;
      for (let i = -L; i <= L; i += step) {
        const x = Math.sin(ry) * L + Math.cos(ry) * i, z = Math.cos(ry) * L - Math.sin(ry) * i;
        put(grp, m(G.cyl(0.07, 0.09, h, 6, false), post, { cast: false }), x, h / 2, z);
      }
      const r = put(grp, m(G.box(L * 2, 0.07, 0.07), rail, { cast: false }), Math.sin(ry) * L, h * 0.85, Math.cos(ry) * L, 0, ry, 0);
      const r2 = put(grp, m(G.box(L * 2, 0.07, 0.07), rail, { cast: false }), Math.sin(ry) * L, h * 0.45, Math.cos(ry) * L, 0, ry, 0);
    }
  };
  const buildingRing = (dist, kinds, hmin, hmax) => {
    for (let s = 0; s < 4; s++) {
      const ry = s * Math.PI / 2; let pos = -half - 20;
      while (pos < half + 20) {
        const w = 9 + rnd() * 9, h = hmin + rnd() * (hmax - hmin), d = 10;
        const b = building(w, h, d, Math.floor(rnd() * kinds), ['#ffffff', '#ffd9c0', '#c9e0ff', '#e0ffd9'][Math.floor(rnd() * 4)]);
        const lx = pos + w / 2, lz = dist + d / 2;
        b.position.set(Math.sin(ry) * lz + Math.cos(ry) * lx, 0, Math.cos(ry) * lz - Math.sin(ry) * lx);
        b.rotation.y = ry; grp.add(b); pos += w + 0.8;
      }
    }
  };
  let lights = 0;

  if (id === 'beach') {
    // biển + sóng bọt
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(500, 200), new THREE.MeshToonMaterial({ color: '#2aa6e0', gradientMap: toon('#fff').gradientMap, transparent: true, opacity: 0.93 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.0, half + 8 + 100); grp.add(sea);
    decal(500, 8, '#c9b07a', 0, half + 3, 0.015);
    const foam = decal(500, 0.6, '#ffffff', 0, half + 7, 0.03, 0, { opacity: 0.85 });
    for (const o of [sea, foam]) o.userData.dyn = true; ups.push((t) => { foam.position.z = half + 6.6 + Math.sin(t * 0.9) * 0.9; sea.position.y = Math.sin(t * 1.3) * 0.06; });
    ringPosts('#8a5d34', '#e8dcc0', 1.0, 6);
    for (let i = 0; i < 5; i++) { const bm = put(grp, m(G.cone(2.2, 2.2, 5), '#e8c48a', { cast: false }), -70 + i * 35, 1, -80); bm.scale.set(2.2, 0.7 + (i % 2) * 0.4, 1.2); }
  } else if (id === 'street') {
    const rw = 13;
    decal(rw + 6, 500, '#6b6c73', 0, 0, 0.012); decal(500, rw + 6, '#6b6c73', 0, 0, 0.013);
    decal(rw, 500, '#25262b', 0, 0, 0.02); decal(500, rw, '#25262b', 0, 0, 0.022);
    decal(rw, rw, '#25262b', 0, 0, 0.024);
    for (let i = -110; i <= 110; i += 5) {
      if (Math.abs(i) < rw / 2 + 1) continue;
      decal(0.25, 2.2, '#e8e8e8', 0, i, 0.03); decal(2.2, 0.25, '#e8e8e8', i, 0, 0.032);
    }
    for (let s = -1; s <= 1; s += 2) for (let i = -2; i <= 2; i++) {
      decal(0.7, 3.2, '#f0f0f0', i * 1.3, s * (rw / 2 + 2.2), 0.034); decal(3.2, 0.7, '#f0f0f0', s * (rw / 2 + 2.2), i * 1.3, 0.034);
    }
    buildingRing(half + 3, 5, 14, 30);
    for (const [x, z] of [[-9, -9], [9, 9]]) { put(grp, m(G.box(3.0, 0.15, 1.2), '#2d4a7a'), x, 2.6, z); }
    ringPosts('#444a55', '#444a55', 1.1, 8);
  } else if (id === 'cemetery') {
    decal(3.6, 120, '#3a3128', 0, 0, 0.02); decal(120, 3.6, '#3a3128', 0, 0, 0.022);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(10, 20, 16), new THREE.MeshBasicMaterial({ color: '#f4f1d8', fog: false }));
    moon.position.set(-90, 95, -140); grp.add(moon);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 16), new THREE.MeshBasicMaterial({ color: '#c9c6ff', transparent: true, opacity: 0.18, fog: false, depthWrite: false }));
    halo.position.copy(moon.position); grp.add(halo);
    const stars = new THREE.Group();
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, el = 0.25 + rnd() * 1.1; const st = new THREE.Mesh(G.sph(0.5, 4, 3), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })); st.position.set(Math.cos(a) * Math.cos(el) * 300, Math.sin(el) * 300, Math.sin(a) * Math.cos(el) * 300); stars.add(st); }
    grp.add(stars);
    // hàng rào sắt
    const L = half + 0.6;
    for (let s = 0; s < 4; s++) { const ry = s * Math.PI / 2; for (let i = -L; i <= L; i += 2.0) { const x = Math.sin(ry) * L + Math.cos(ry) * i, z = Math.cos(ry) * L - Math.sin(ry) * i; put(grp, m(G.cyl(0.04, 0.04, 2.2, 5), '#1d1d24', { cast: false }), x, 1.1, z); put(grp, m(G.cone(0.08, 0.25, 4), '#1d1d24', { cast: false }), x, 2.3, z); } put(grp, m(G.box(L * 2, 0.06, 0.06), '#1d1d24', { cast: false }), Math.sin(ry) * L, 1.8, Math.cos(ry) * L, 0, ry); put(grp, m(G.box(L * 2, 0.06, 0.06), '#1d1d24', { cast: false }), Math.sin(ry) * L, 0.5, Math.cos(ry) * L, 0, ry); }
    // sương mù thấp
    const mist = [];
    for (let i = 0; i < 30; i++) { const mm = new THREE.Mesh(G.plane(24, 24), new THREE.MeshBasicMaterial({ color: '#8a8fb8', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide })); mm.rotation.x = -Math.PI / 2; mm.position.set((rnd() * 2 - 1) * half, 0.5 + rnd() * 0.5, (rnd() * 2 - 1) * half); mm.userData.p = rnd() * 6; grp.add(mm); mist.push(mm); }
    for (const o of [...mist]) o.userData.dyn = true; ups.push((t) => { for (const mm of mist) { mm.position.x += Math.sin(t * 0.15 + mm.userData.p) * 0.004; mm.material.opacity = 0.08 + Math.sin(t * 0.5 + mm.userData.p) * 0.03; } });
  } else if (id === 'park') {
    decal(4.5, 500, '#dcd5c2', 0, 0, 0.015); decal(500, 4.5, '#dcd5c2', 0, 0, 0.016);
    const ring = new THREE.Mesh(new THREE.RingGeometry(7, 11, 40), toon('#dcd5c2')); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.receiveShadow = true; grp.add(ring);
    // hàng rào cây xanh
    const L = half + 1.2;
    for (let s = 0; s < 4; s++) { const ry = s * Math.PI / 2; for (let i = -L; i <= L; i += 2.6) { const x = Math.sin(ry) * L + Math.cos(ry) * i, z = Math.cos(ry) * L - Math.sin(ry) * i; put(grp, m(G.sph(1.35, 8, 6), '#3a8a45'), x, 0.8, z).scale.y = 0.95; } }
    // tòa nhà xa
    buildingRing(half + 22, 5, 12, 36);
    // mây
    const clouds = [];
    for (let i = 0; i < 9; i++) { const c = new THREE.Group(); for (let j = 0; j < 4; j++) put(c, new THREE.Mesh(G.sph(6 + rnd() * 5, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })), j * 7, rnd() * 2, rnd() * 4); c.position.set(-150 + i * 40, 70 + rnd() * 20, -120 + rnd() * 240); c.scale.y = 0.5; grp.add(c); clouds.push(c); }
    for (const o of [...clouds]) o.userData.dyn = true; ups.push((t, dt) => { for (const c of clouds) { c.position.x += dt * 1.5; if (c.position.x > 200) c.position.x = -200; } });
  } else if (id === 'jujutsu') {
    // tường rào gỗ đỏ + mái ngói bao quanh, núi xa và mặt trời hoàng hôn
    const L = half + 1.2;
    for (let s = 0; s < 4; s++) {
      const ry = s * Math.PI / 2;
      put(grp, m(G.box(L * 2, 2.6, 0.5), '#e8dcc4', { cast: false }), Math.sin(ry) * L, 1.3, Math.cos(ry) * L, 0, ry, 0);
      put(grp, m(G.box(L * 2 + 0.6, 0.35, 1.2), '#2a2a33', { cast: false }), Math.sin(ry) * L, 2.75, Math.cos(ry) * L, 0, ry, 0);
      for (let i = -L; i <= L; i += 6) put(grp, m(G.box(0.35, 2.6, 0.6), '#8a2a1e', { cast: false }), Math.sin(ry) * L + Math.cos(ry) * i, 1.3, Math.cos(ry) * L - Math.sin(ry) * i);
    }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, d = half + 60 + rnd() * 30; const mt = put(grp, m(G.cone(1, 1, 6), i % 2 ? '#4a3a5a' : '#5a4a6a', { cast: false }), Math.sin(a) * d, 0, Math.cos(a) * d); mt.scale.set(30 + rnd() * 20, 40 + rnd() * 30, 30 + rnd() * 20); mt.position.y = mt.scale.y / 2 - 6; }
    for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, d = half + 25 + rnd() * 20; put(grp, m(G.cyl(0.6, 1.0, 20, 6), '#3a3040', { cast: false }), Math.sin(a) * d, 10, Math.cos(a) * d); put(grp, m(G.cone(5, 3, 4), '#2a2a33', { cast: false }), Math.sin(a) * d, 20.5, Math.cos(a) * d, 0, Math.PI / 4); } // tháp chùa xa
    const sunM = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffb070', fog: false })); sunM.position.set(-150, 40, -180); grp.add(sunM);
    // lối đá lát chữ thập dẫn tới 4 cổng torii
    decal(3.4, 60, '#a8a296', 0, 0, 0.02); decal(60, 3.4, '#a8a296', 0, 0, 0.022);
    for (let i = -28; i <= 28; i += 2) { decal(3.0, 0.08, '#6a665c', 0, i, 0.03); decal(0.08, 3.0, '#6a665c', i, 0, 0.032); }
    // cánh anh đào rơi + đom đóm chú lực
    const petals = [], pmat = ['#ffc8dc', '#ffffff'].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    for (let i = 0; i < 80; i++) { const pt = new THREE.Mesh(G.plane(0.15, 0.1), pmat[i % 2]); pt.position.set((rnd() * 2 - 1) * half, rnd() * 12, (rnd() * 2 - 1) * half); pt.userData.p = rnd() * 6.28; pt.userData.v = 0.5 + rnd() * 0.7; grp.add(pt); petals.push(pt); }
    const wisps = []; for (let i = 0; i < 30; i++) { const w = new THREE.Mesh(G.sph(0.09, 6, 5), new THREE.MeshBasicMaterial({ color: i % 3 ? '#9a7aff' : '#7ab8ff', transparent: true, opacity: 0.8 })); w.position.set((rnd() * 2 - 1) * half, 1 + rnd() * 4, (rnd() * 2 - 1) * half); w.userData.p = rnd() * 6.28; grp.add(w); wisps.push(w); }
    for (const o of [...petals, ...wisps]) o.userData.dyn = true; ups.push((t, dt) => {
      for (const pt of petals) { const u = pt.userData; pt.position.y -= dt * u.v; pt.position.x += Math.sin(t * 0.8 + u.p) * dt * 0.8 + dt * 0.4; pt.rotation.set(t * 2 + u.p, t * 1.3 + u.p, 0); if (pt.position.y < 0.05) { pt.position.y = 9 + rnd() * 4; pt.position.x = (rnd() * 2 - 1) * half; } if (pt.position.x > half) pt.position.x = -half; }
      for (const w of wisps) { const u = w.userData.p; w.position.y += Math.sin(t * 1.5 + u) * dt * 0.5; w.position.x += Math.cos(t * 0.7 + u) * dt * 0.4; w.material.opacity = 0.5 + Math.sin(t * 3 + u) * 0.3; }
    });
  } else if (id === 'stream') {
    ringPosts('#1a1822', '#ff3ac8', 1.0, 6);
    // màn hình LED lớn 4 phía
    const screen = (text, sub, bg, x, z, ry) => {
      const tex = canvasTex(1024, 384, (c, cw, ch) => { const gr = c.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, bg); gr.addColorStop(1, '#120a24'); c.fillStyle = gr; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#ff3ac8'; c.lineWidth = 14; c.strokeRect(7, 7, cw - 14, ch - 14); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.font = 'bold 150px sans-serif'; c.fillText(text, cw / 2, ch * 0.42); c.fillStyle = '#7ae8ff'; c.font = 'bold 56px sans-serif'; c.fillText(sub, cw / 2, ch * 0.8); });
      const fr = new THREE.Group(); fr.position.set(x, 0, z); fr.rotation.y = ry; grp.add(fr);
      put(fr, m(G.box(17, 7, 0.5), '#0e0c14', { cast: false }), 0, 7.5, 0.3); for (const s of [-1, 1]) put(fr, m(G.box(0.5, 4, 0.5), '#1a1822', { cast: false }), s * 7, 2, 0.3);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 6.2), new THREE.MeshBasicMaterial({ map: tex })); pl.position.set(0, 7.5, 0.04); pl.rotation.y = Math.PI; fr.add(pl);
    };
    screen('🔴 LIVE', 'Phòng stream của Tú Sena', '#5a1060', 0, half + 1.5, 0);
    screen('DONATE', 'Ít thì 5 quả trứng, nhiều thì 1 quả tên lửa', '#6a4a10', 0, -half - 1.5, Math.PI);
    screen('DJ NIGHT', 'Chan đê!!!', '#10406a', half + 1.5, 0, Math.PI / 2);
    screen('LIÊN MINH', 'Highlight hôm nay', '#103a2a', -half - 1.5, 0, -Math.PI / 2);
    // sân khấu tròn giữa map: vòng neon + các ô LED nhấp nháy + đèn quét
    put(grp, m(G.cyl(9, 9, 0.06, 40), '#1a1424', { cast: false }), 0, 0.03, 0).receiveShadow = true;
    for (const [r, c] of [[9, '#ff3ac8'], [6, '#3ae8ff']]) put(grp, m(G.tor(r, 0.08, 64), c, { emissive: c, cast: false }), 0, 0.08, 0, Math.PI / 2);
    const tiles = [], TC = ['#ff3ac8', '#3ae8ff', '#a05aff', '#ffd23a'];
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if (Math.hypot(i, j) > 3.2 || (i + j) % 2) continue; const t = put(grp, new THREE.Mesh(G.box(1.6, 0.02, 1.6), new THREE.MeshBasicMaterial({ color: TC[(i + 3 + j + 3) % 4], transparent: true, opacity: 0.3 })), i * 2, 0.075, j * 2); t.userData.p = rnd() * 6; tiles.push(t); }
    const beams = [];
    for (let i = 0; i < 4; i++) { const pv = new THREE.Group(); pv.position.set(0, 16, 0); grp.add(pv); const bm = new THREE.Mesh(new THREE.ConeGeometry(2.2, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: TC[i], transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); bm.position.y = -8; pv.add(bm); pv.userData.p = i * 1.57; beams.push(pv); }
    const pl = new THREE.PointLight('#ff6ad8', 22 * Math.PI, 36, 2); pl.position.set(0, 8, 0); grp.add(pl); lights++;
    // toà nhà thành phố đêm phía xa
    buildingRing(half + 18, 5, 14, 40);
    for (const o of [...tiles, ...beams]) o.userData.dyn = true; ups.push((t) => {
      for (const tl of tiles) tl.material.opacity = 0.18 + 0.32 * Math.max(0, Math.sin(t * 4 + tl.userData.p));
      for (const b of beams) { const a = t * 0.7 + b.userData.p; b.rotation.set(Math.sin(a) * 0.55, 0, Math.cos(a * 1.3) * 0.55); }
      pl.color.setHSL((t * 0.08) % 1, 0.8, 0.6);
    });
  } else if (id === 'neon') {
    ringPosts('#1a1822', '#3ae8ff', 1.0, 6);
    buildingRing(half + 16, 5, 22, 56);
    // biển hiệu neon khổng lồ trên các toà nhà phía xa, nhấp nháy
    const SC = ['#ff3ac8', '#3ae8ff', '#ffd23a', '#a05aff', '#3aff9a'], signs = [];
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, d = half + 15, sg = new THREE.Mesh(G.box(5 + rnd() * 6, 1.2 + rnd() * 1.4, 0.3), new THREE.MeshBasicMaterial({ color: SC[i % 5], transparent: true, opacity: 1 })); sg.position.set(Math.sin(a) * d, 8 + rnd() * 22, Math.cos(a) * d); sg.rotation.y = a; sg.userData.p = rnd() * 9; grp.add(sg); signs.push(sg); }
    // mưa rơi
    const N = 900, rp = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { const x = (rnd() * 2 - 1) * half, y = rnd() * 22, z = (rnd() * 2 - 1) * half; rp.set([x, y, z, x + 0.04, y - 0.7, z], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#9ab8ff', transparent: true, opacity: 0.35 })); rain.frustumCulled = false; grp.add(rain);
    for (const [c, x, z] of [['#ff3ac8', -14, 10], ['#3ae8ff', 14, -10]]) { const pl = new THREE.PointLight(c, 18 * Math.PI, 34, 2); pl.position.set(x, 7, z); grp.add(pl); lights++; }
    for (const o of signs) o.userData.dyn = true; ups.push((t, dt) => {
      const a = rg.attributes.position.array;
      for (let i = 0; i < N; i++) { let y = a[i * 6 + 1] - dt * 26; if (y < 0) y += 22; a[i * 6 + 1] = y; a[i * 6 + 4] = y - 0.7; }
      rg.attributes.position.needsUpdate = true;
      for (const sg of signs) sg.material.opacity = Math.sin(t * 3 + sg.userData.p) > -0.85 ? 1 : 0.25;
    });
  } else if (id === 'space') {
    // vách trạm có dải cửa kính nhìn ra vũ trụ, Trái Đất khổng lồ, sao, tiểu hành tinh trôi
    const L = half + 1.2;
    for (let s = 0; s < 4; s++) {
      const ry = s * Math.PI / 2, wall = new THREE.Group(); wall.position.set(Math.sin(ry) * L, 0, Math.cos(ry) * L); wall.rotation.y = ry + Math.PI; grp.add(wall);
      put(wall, m(G.box(L * 2 + 1, 1.4, 0.6), '#8a94a8', { cast: false }), 0, 0.7, 0); put(wall, m(G.box(L * 2 + 1, 1.6, 0.6), '#8a94a8', { cast: false }), 0, 7.6, 0);
      put(wall, m(G.box(L * 2, 5.4, 0.08), '#7ab8ff', { opacity: 0.16, cast: false }), 0, 4.1, -0.05);
      for (let x = -L; x <= L + 0.1; x += L / 6) put(wall, m(G.box(0.5, 8.4, 0.7), '#b8c0cc', { cast: false }), x, 4.2, 0);
      put(wall, m(G.box(L * 2, 0.08, 0.1), '#ff8a2a', { emissive: '#c05a10', cast: false }), 0, 1.45, 0.32);
    }
    const earthTex = canvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#1a5ab8'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? '#3a8a4a' : '#a8905a'; c.beginPath(); c.ellipse(rnd() * w, h * 0.2 + rnd() * h * 0.6, 14 + rnd() * 40, 8 + rnd() * 22, rnd() * 3, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 30, 3 + rnd() * 6, rnd() * 0.5, 0, 7); c.fill(); }
      c.fillStyle = '#eef4ff'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14);
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(70, 40, 30), new THREE.MeshBasicMaterial({ map: earthTex, fog: false })); earth.position.set(150, -20, -230); grp.add(earth);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(75, 40, 30), new THREE.MeshBasicMaterial({ color: '#6ab8ff', transparent: true, opacity: 0.22, side: THREE.BackSide, fog: false })); atmo.position.copy(earth.position); grp.add(atmo);
    for (let i = 0; i < 160; i++) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.6, 4, 3), new THREE.MeshBasicMaterial({ color: i % 4 ? '#ffffff' : '#bfe0ff', fog: false })); const a = rnd() * 6.28, e = 0.1 + rnd() * 1.2; st.position.set(Math.cos(a) * 300 * Math.cos(e), 20 + Math.sin(e) * 260, Math.sin(a) * 300 * Math.cos(e)); grp.add(st); }
    const rocks = []; for (let i = 0; i < 9; i++) { const rk = put(grp, m(geo('dod', () => new THREE.DodecahedronGeometry(1, 0)), '#6a625a', { cast: false }), (rnd() - 0.5) * 300, 30 + rnd() * 60, -120 - rnd() * 120); rk.scale.setScalar(2 + rnd() * 5); rk.userData.v = 0.2 + rnd() * 0.5; rocks.push(rk); }
    const core = new THREE.PointLight('#7ae8ff', 20 * Math.PI, 30, 2); core.position.set(0, 4, 0); grp.add(core); lights++;
    for (const o of [earth, ...rocks]) o.userData.dyn = true; ups.push((t, dt) => { earth.rotation.y += dt * 0.01; for (const rk of rocks) { rk.rotation.x += dt * rk.userData.v; rk.rotation.y += dt * rk.userData.v * 0.7; rk.position.x += dt * rk.userData.v * 2; if (rk.position.x > 160) rk.position.x = -160; } core.intensity = (18 + Math.sin(t * 2.4) * 5) * Math.PI; });
  } else if (id === 'titan') {
    ringPosts('#2a2236', '#a06ad8', 1.0, 6);
    // trăng tím khổng lồ có vành đai + hành tinh cam xa + núi đá đen sắc nhọn + sao
    const moon = new THREE.Mesh(new THREE.SphereGeometry(48, 32, 24), new THREE.MeshBasicMaterial({ color: '#b48ad8', fog: false })); moon.position.set(-130, 100, -200); grp.add(moon);
    const mring = new THREE.Mesh(new THREE.TorusGeometry(78, 2.4, 3, 72), new THREE.MeshBasicMaterial({ color: '#e6c0ff', transparent: true, opacity: 0.55, fog: false })); mring.position.copy(moon.position); mring.rotation.set(1.25, 0.2, 0.3); grp.add(mring);
    const orange = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 18), new THREE.MeshBasicMaterial({ color: '#ff9a4a', fog: false })); orange.position.set(170, 70, -150); grp.add(orange);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, d = half + 45 + rnd() * 40, s = 0.8 + rnd() * 1.2; const mt = put(grp, m(G.cone(16 * s, 38 * s, 5), i % 2 ? '#2c2238' : '#3a2e48', { cast: false }), Math.sin(a) * d, 19 * s - 2, Math.cos(a) * d, 0, rnd() * 3, 0); mt.material = toon(i % 2 ? '#2c2238' : '#3a2e48'); }
    const stars = []; for (let i = 0; i < 90; i++) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.7, 4, 3), new THREE.MeshBasicMaterial({ color: i % 3 ? '#ffffff' : '#ffd0a0', fog: false })); const a = rnd() * 6.28, e = 0.25 + rnd() * 1.0; st.position.set(Math.cos(a) * 320 * Math.cos(e), 40 + Math.sin(e) * 260, Math.sin(a) * 320 * Math.cos(e)); grp.add(st); stars.push(st); }
    const debris = []; for (let i = 0; i < 10; i++) { const d = put(grp, m(geo('dod', () => new THREE.DodecahedronGeometry(1, 0)), '#4a3f58', { cast: false }), (rnd() - 0.5) * 2 * half, 14 + rnd() * 12, (rnd() - 0.5) * 2 * half); d.scale.set(1 + rnd() * 2, 0.8 + rnd(), 1 + rnd() * 2); d.userData.p = rnd() * 6.28; debris.push(d); }
    for (const o of [...debris]) o.userData.dyn = true; ups.push((t) => { for (const d of debris) { d.position.y += Math.sin(t * 0.6 + d.userData.p) * 0.01; d.rotation.y += 0.002; } });
  } else if (id === 'stadium') {
    // mặt cỏ kẻ sọc + vạch vôi
    for (let i = -9; i < 9; i++) decal(72, 6, i % 2 ? '#5ba646' : '#4c9438', 0, i * 6 + 3, 0.008);
    const W = '#f4f4f4', L = (w, d, x, z) => decal(w, d, W, x, z, 0.03);
    for (const s of [-1, 1]) {
      L(0.14, 104, s * 34, 0); L(68, 0.14, 0, s * 52);
      L(40.3, 0.14, 0, s * (52 - 16.5)); for (const t of [-1, 1]) L(0.14, 16.5, t * 20.15, s * (52 - 8.25));
      L(18.3, 0.14, 0, s * (52 - 5.5)); for (const t of [-1, 1]) L(0.14, 5.5, t * 9.15, s * (52 - 2.75));
      const sp = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: W })); sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.035, s * (52 - 11)); grp.add(sp);
    }
    L(68, 0.14, 0, 0);
    const ring = new THREE.Mesh(new THREE.RingGeometry(9.0, 9.15, 64), new THREE.MeshBasicMaterial({ color: W })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.035; grp.add(ring);
    const cs = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: W })); cs.rotation.x = -Math.PI / 2; cs.position.y = 0.035; grp.add(cs);
    decal(500, 500, '#3a7a5a', 0, 0, 0.002).position.y = -0.01;
    // khán đài 4 phía kín người + đèn pha
    const crowd = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#3a3a48'; c.fillRect(0, 0, w, h); const col = ['#c8102e', '#ffffff', '#1a7a3a', '#ffd23a', '#2a5ad0', '#e8c8a8', '#8a1020']; for (let i = 0; i < 520; i++) { c.fillStyle = col[Math.floor(rnd() * col.length)]; c.beginPath(); c.arc(rnd() * w, rnd() * h, 2 + rnd() * 1.5, 0, 7); c.fill(); } }, 1);
    crowd.wrapS = crowd.wrapT = THREE.RepeatWrapping;
    for (let side = 0; side < 4; side++) {
      const ry = side * Math.PI / 2, len = (side % 2 ? 128 : 160) + 40, base = (side % 2 ? 52 : 68) + 6;
      for (let k = 0; k < 7; k++) {
        const t = crowd.clone(); t.needsUpdate = true; t.repeat.set(len / 12, 1);
        const step = new THREE.Mesh(new THREE.BoxGeometry(len, 1.8, 3), [m(G.box(1, 1, 1), '#555a66').material, m(G.box(1, 1, 1), '#555a66').material, m(G.box(1, 1, 1), '#6a6f7a').material, m(G.box(1, 1, 1), '#6a6f7a').material, new THREE.MeshBasicMaterial({ map: t }), new THREE.MeshBasicMaterial({ map: t })]);
        const dd = base + k * 3, y = 0.9 + k * 1.8;
        step.position.set(Math.sin(ry) * dd, y, Math.cos(ry) * dd); step.rotation.y = ry; grp.add(step);
      }
      put(grp, m(G.box(len, 0.4, 14), '#e8ecf2', { cast: false }), Math.sin(ry) * (base + 12), 15.5, Math.cos(ry) * (base + 12), 0, ry, 0); // mái
    }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const px = x * 82, pz = z * 98;
      put(grp, m(G.cyl(0.6, 0.9, 34, 10), '#9aa2ae'), px, 17, pz);
      put(grp, m(G.box(7, 4, 0.6), '#2a2d36'), px, 35, pz, 0, Math.atan2(-px, -pz), 0);
      put(grp, m(G.box(6.4, 3.4, 0.2), '#ffffff', { emissive: '#fffbe8', cast: false }), px - Math.sin(Math.atan2(px, pz)) * 0.4, 35, pz - Math.cos(Math.atan2(px, pz)) * 0.4, 0, Math.atan2(-px, -pz), 0);
    }
    const sign = canvasTex(1024, 192, (c, w, h) => { c.fillStyle = '#0a1a40'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; c.font = 'bold 120px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚽ WORLD CUP ⚽', w / 2, h / 2 + 6); });
    for (const s of [-1, 1]) { const bd = new THREE.Mesh(new THREE.PlaneGeometry(28, 5.2), new THREE.MeshBasicMaterial({ map: sign })); bd.position.set(0, 20, s * 92); bd.rotation.y = s > 0 ? Math.PI : 0; grp.add(bd); }
  } else if (id === 'desert') {
    ringPosts('#8a5d34', '#c9a06a', 1.0, 6);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, d = half + 40 + rnd() * 30; const dn = put(grp, m(G.sph(1, 12, 8), i % 2 ? '#e8c27e' : '#dcb06a', { cast: false }), Math.sin(a) * d, -6, Math.cos(a) * d); dn.scale.set(30 + rnd() * 20, 14 + rnd() * 10, 22 + rnd() * 14); }
    for (const [x, z, s] of [[-110, -150, 1], [-60, -170, 0.7], [140, -120, 0.85]]) { const p = put(grp, m(G.cone(30 * s, 34 * s, 4), '#e2c084', { cast: false }), x, 17 * s, z, 0, Math.PI / 4, 0); p.material = toon('#e2c084'); }
    const sunD = new THREE.Mesh(new THREE.SphereGeometry(12, 20, 16), new THREE.MeshBasicMaterial({ color: '#fff6d0', fog: false })); sunD.position.set(120, 120, 60); grp.add(sunD);
    // gió cát
    const dust = []; for (let i = 0; i < 24; i++) { const mm = new THREE.Mesh(G.plane(16, 16), new THREE.MeshBasicMaterial({ color: '#f0d29a', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })); mm.rotation.x = -Math.PI / 2; mm.position.set((rnd() * 2 - 1) * half, 0.4 + rnd() * 0.6, (rnd() * 2 - 1) * half); mm.userData.p = rnd() * 6; grp.add(mm); dust.push(mm); }
    for (const o of [...dust]) o.userData.dyn = true; ups.push((t, dt) => { for (const mm of dust) { mm.position.x += dt * 2.2; if (mm.position.x > half) mm.position.x = -half; mm.material.opacity = 0.08 + Math.sin(t * 0.7 + mm.userData.p) * 0.04; } });
  } else if (id === 'forest') {
    ringPosts('#7a5232', '#9a6a40', 0.9, 5);
    // tường cây rậm rạp bao quanh (2 lớp) + đồi xa
    const leaf = ['#2f7f3a', '#3a8e40', '#4aa84e', '#ffb7d0', '#b48cf0'];
    for (const [L, sz] of [[half + 3.5, 1], [half + 9, 1.4]]) for (let s = 0; s < 4; s++) {
      const ry = s * Math.PI / 2;
      for (let i = -L; i <= L; i += 3.4 * sz) {
        const x = Math.sin(ry) * L + Math.cos(ry) * i, z = Math.cos(ry) * L - Math.sin(ry) * i, H = (6 + rnd() * 4) * sz;
        put(grp, m(G.cyl(0.3 * sz, 0.45 * sz, H * 0.6, 6), '#5a3a26', { cast: false }), x, H * 0.3, z);
        put(grp, m(G.sph(2.4 * sz, 8, 6), leaf[rnd() < 0.18 ? 3 + Math.floor(rnd() * 2) : Math.floor(rnd() * 3)], { cast: false }), x, H * 0.75, z);
      }
    }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, d = half + 45 + rnd() * 25; const hl = put(grp, m(G.sph(1, 12, 8), i % 2 ? '#4f9a48' : '#62ad52', { cast: false }), Math.sin(a) * d, -4, Math.cos(a) * d); hl.scale.set(28 + rnd() * 16, 16 + rnd() * 10, 22 + rnd() * 10); }
    const clouds = [];
    for (let i = 0; i < 8; i++) { const c = new THREE.Group(); for (let j = 0; j < 4; j++) put(c, new THREE.Mesh(G.sph(6 + rnd() * 5, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })), j * 7, rnd() * 2, rnd() * 4); c.position.set(-150 + i * 42, 75 + rnd() * 20, -120 + rnd() * 240); c.scale.y = 0.5; grp.add(c); clouds.push(c); }
    // thảm hoa dại: vẽ bằng InstancedMesh cho nhẹ (mỗi khóm 7 bông nhiều màu + lá)
    const patches = map.obstacles.filter((o) => o.k === 'flowerpatch'), per = 7, cols = ['#ff5a8a', '#ffffff', '#ffd23a', '#b48cf0', '#ff8a3a', '#ff2a4a', '#7ab8ff'];
    const heads = new THREE.InstancedMesh(G.sph(0.13, 7, 5), toon('#ffffff'), patches.length * per), mids = new THREE.InstancedMesh(G.sph(0.06, 5, 4), toon('#ffe14d'), patches.length * per), leaves = new THREE.InstancedMesh(G.sph(0.32, 7, 5), toon('#3f9a3a'), patches.length * 3);
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), lv = new THREE.Vector3(1, 0.45, 1), col = new THREE.Color();
    patches.forEach((p, k) => {
      const R = p.h, c0 = Math.floor(rnd() * cols.length);
      for (let i = 0; i < per; i++) {
        const a = rnd() * 6.28, d = Math.sqrt(rnd()) * R * 0.6, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, y = 0.3 + rnd() * 0.25;
        mx.compose(new THREE.Vector3(x, y, z), q, one); heads.setMatrixAt(k * per + i, mx); heads.setColorAt(k * per + i, col.set(cols[(c0 + (i % 3 === 0 ? 1 : 0)) % cols.length]));
        mx.compose(new THREE.Vector3(x, y + 0.06, z), q, one); mids.setMatrixAt(k * per + i, mx);
      }
      for (let i = 0; i < 3; i++) { const a = rnd() * 6.28, d = rnd() * R * 0.45; mx.compose(new THREE.Vector3(p.x + Math.sin(a) * d, 0.1, p.z + Math.cos(a) * d), q, lv); leaves.setMatrixAt(k * 3 + i, mx); }
    });
    for (const im of [heads, mids, leaves]) { im.castShadow = false; im.receiveShadow = true; grp.add(im); }
    // cánh hoa bay lượn khắp rừng
    const petals = [], pmat = ['#ffb7d0', '#ffffff', '#d8c2ff'].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
    for (let i = 0; i < 90; i++) { const pt = new THREE.Mesh(G.plane(0.16, 0.1), pmat[i % 3]); pt.position.set((rnd() * 2 - 1) * half, rnd() * 12, (rnd() * 2 - 1) * half); pt.userData.p = rnd() * 6.28; pt.userData.v = 0.6 + rnd() * 0.8; grp.add(pt); petals.push(pt); }
    for (const o of [...clouds, ...petals]) o.userData.dyn = true; ups.push((t, dt) => {
      for (const c of clouds) { c.position.x += dt * 1.2; if (c.position.x > 200) c.position.x = -200; }
      for (const pt of petals) { const u = pt.userData; pt.position.y -= dt * u.v; pt.position.x += Math.sin(t * 0.8 + u.p) * dt * 0.8 + dt * 0.5; pt.position.z += Math.cos(t * 0.6 + u.p) * dt * 0.5; pt.rotation.set(t * 2 + u.p, t * 1.3 + u.p, 0); if (pt.position.y < 0.05) { pt.position.y = 9 + rnd() * 4; pt.position.x = (rnd() * 2 - 1) * half; } if (pt.position.x > half) pt.position.x = -half; }
    });
  } else if (id === 'tea') {
    // dãy nhà phố (mặt tiền màu sắc, biển hiệu)
    const colors = ['#e8c27a', '#7ab7d9', '#d98a7a', '#9ac47a', '#d9c07a', '#b79ad9'];
    for (let s = 0; s < 4; s++) {
      const ry = s * Math.PI / 2; let pos = -half - 12;
      while (pos < half + 12) {
        const w = 6 + rnd() * 3, h = 11 + rnd() * 6, d = 9, c = colors[Math.floor(rnd() * colors.length)];
        const b = new THREE.Group();
        put(b, new THREE.Mesh(G.box(w, h, d), toon(c)), 0, h / 2, 0);
        for (let f = 0; f < 3; f++) { put(b, m(G.box(w * 0.55, 1.6, 0.1), '#2a3550', { emissive: '#caa860' }), 0, 3.5 + f * 3.4, d / 2 + 0.06); put(b, m(G.box(w * 0.7, 0.18, 0.9), '#555'), 0, 2.6 + f * 3.4, d / 2 + 0.4); }
        put(b, m(G.box(w * 0.8, 2.6, 0.1), '#1a1a22'), 0, 1.3, d / 2 + 0.06); put(b, m(G.box(w + 0.5, 0.4, d + 0.5), '#774'), 0, h + 0.2, 0);
        if (s === 0 && Math.abs(pos + w / 2) < 8) put(b, m(G.box(w * 0.9, 1.1, 0.15), '#c0392b', { emissive: '#601510' }), 0, 4.6, d / 2 + 0.25);
        const lx = pos + w / 2, lz = half + 5 + d / 2;
        b.position.set(Math.sin(ry) * lz + Math.cos(ry) * lx, 0, Math.cos(ry) * lz - Math.sin(ry) * lx); b.rotation.y = ry + Math.PI; grp.add(b); pos += w + 0.4;
      }
    }
    // biển hiệu lớn "QUÁN TRÀ ĐÁ"
    const sign = canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = '#b3261e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffe9a0'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#ffe9a0'; g.font = 'bold 68px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('QUÁN TRÀ ĐÁ', w / 2, h / 2 + 4);
    });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), new THREE.MeshBasicMaterial({ map: sign })); sg.position.set(0, 7.5, -half + 0.3); grp.add(sg);
    put(grp, m(G.box(9.4, 2.6, 0.3), '#2a1a10'), 0, 7.5, -half + 0.1); for (const x of [-4.6, 4.6]) put(grp, m(G.cyl(0.12, 0.14, 9, 6), '#2a1a10'), x, 4.5, -half + 0.1);
    // dây đèn lồng
    const lant = [];
    for (let row = -1; row <= 1; row++) {
      const z = row * 11;
      for (let i = 0; i <= 12; i++) {
        const x = -half + (i / 12) * half * 2, y = 5.2 - Math.sin((i / 12) * Math.PI) * 0.9;
        const l = put(grp, m(G.sph(0.24, 8, 6), i % 2 ? '#ff3b30' : '#ffb020', { emissive: i % 2 ? '#c01810' : '#c07a10', cast: false }), x, y, z); l.scale.y = 1.25; lant.push(l);
      }
      put(grp, m(G.box(half * 2, 0.03, 0.03), '#333', { cast: false }), 0, 5.0, z);
    }
    for (const o of [...lant]) o.userData.dyn = true; ups.push((t) => { lant.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.4 + i) * 0.1; }); });
    ringPosts('#8c6a40', '#8c6a40', 0.6, 7);
  }

  if (id === 'aram') {
    const hx = map.halfX, A = S.ARAM;
    // mặt cầu đá phủ tuyết, vạch giữa, hai mép lan can đá
    decal(hx * 2 + 1, half * 2, '#dfe7f0', 0, 0, 0.012);
    for (let z = -half + 2; z < half; z += 4) decal(hx * 2 - 1, 0.12, '#c6d2e0', 0, z, 0.018);
    for (let z = -half + 3; z < half; z += 6) decal(0.25, 3, '#b0c0d4', 0, z, 0.02);
    for (const sd of [-1, 1]) {
      for (let z = -half; z <= half; z += 2.6) { const h = 0.9 + (Math.abs(Math.sin(z * 1.7)) * 0.4); put(grp, m(G.box(0.8, h, 2.4), '#a8b8cc', { cast: false, outline: true }), sd * (hx + 0.45), h / 2, z); }
      // vách băng và núi tuyết hai bên vực
      for (let z = -half - 10; z <= half + 10; z += 7) { const h = 6 + rnd() * 10, r = 4 + rnd() * 4; put(grp, m(G.cone(r, h, 6), rnd() < 0.5 ? '#c8dcf0' : '#9ab4d4', { cast: false }), sd * (hx + 9 + rnd() * 10), h / 2 - 3, z); }
      for (let z = -half - 30; z <= half + 30; z += 18) { const h = 30 + rnd() * 30; put(grp, m(G.cone(14 + rnd() * 8, h, 7), '#e8f0fa', { cast: false }), sd * (hx + 40 + rnd() * 30), h / 2 - 6, z); }
    }
    // hai đầu cầu: tường thành băng phía sau tế đàn
    for (const team of [0, 1]) { const zz = A.sideZ(team, half + 1); put(grp, m(G.box(hx * 2 + 6, 7, 2), '#b8c8dc', { cast: false, outline: true }), 0, 3.5, zz); put(grp, m(G.box(hx * 2 + 6, 0.5, 2.4), (S.TEAMS[team] || {}).color || '#fff', { cast: false }), 0, 7.2, zz); }
    // vực sâu tối dưới chân cầu (ngoài mép)
    for (const sd of [-1, 1]) decal(60, half * 2 + 60, '#1a2238', sd * (hx + 31), 0, 0.01);
  }

  if (id === 'italy') {
    // dãy nhà phố Ý bao quanh: vách nhiều màu, mái ngói, cửa chớp xanh, ban công hoa
    const walls = ['#e9b96e', '#d9784a', '#f0dcae', '#c85a44', '#e8a07a', '#d8c08a'];
    for (let s = 0; s < 4; s++) {
      const side = new THREE.Group(); side.rotation.y = s * Math.PI / 2; grp.add(side);
      let pos = -half - 10;
      while (pos < half + 10) {
        const w = 8 + rnd() * 6, h = 8 + rnd() * 6, x = pos + w / 2, z = half + 1, wc = walls[Math.floor(rnd() * walls.length)];
        const box = (bw, bh, bd, c, bx, by, bz, rx = 0) => put(side, m(G.box(bw, bh, bd), c, { cast: false }), bx, by, bz, rx);
        box(w, h, 7, wc, x, h / 2, z + 3.5); box(w + 0.5, 0.4, 7.8, '#a8442a', x, h + 0.35, z + 3.4, -0.1); box(w, 1.1, 0.12, '#a89478', x, 0.55, z - 0.04);
        box(1.7, 2.6, 0.14, '#5a3b22', x, 1.3, z - 0.08);
        const n = Math.floor(w / 3);
        for (let y = 4.2; y < h - 1; y += 3) for (let i = 0; i < n; i++) {
          const wx = x - w / 2 + (i + 0.5) * w / n;
          box(1.0, 1.5, 0.1, '#3a3038', wx, y, z - 0.06);
          for (const k of [-1, 1]) box(0.42, 1.55, 0.14, '#2f6a4a', wx + k * 0.73, y, z - 0.08);
          if (rnd() < 0.3) { box(1.8, 0.14, 0.7, '#8a7a66', wx, y - 0.85, z - 0.35); for (let f = 0; f < 4; f++) box(0.24, 0.24, 0.24, f % 2 ? '#d8305a' : '#3d9c52', wx - 0.6 + f * 0.4, y - 0.66, z - 0.55); }
        }
        pos += w + 0.15;
      }
    }
    // quảng trường tròn giữa thị trấn
    for (const [rad, c, y] of [[11, '#8a7a68', 0.016], [10, '#c9b498', 0.02], [4, '#a86a4a', 0.024]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(rad, 48), toon(c)); d.rotation.x = -Math.PI / 2; d.position.y = y; d.receiveShadow = true; grp.add(d); }
  }

  if (id === 'tenkaichi') {
    const box = (w, h, d, c, x, y, z, par = grp) => put(par, m(G.box(w, h, d), c, { cast: false }), x, y, z);
    // sàn đấu lát đá vuông, viền gạch
    decal(62, 62, '#b8a888', 0, 0, 0.012); decal(60, 60, '#8a7a62', 0, 0, 0.016);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) decal(4.85, 4.85, (i + j) % 2 ? '#b9ad92' : '#a89a7e', -27.5 + i * 5, -27.5 + j * 5, 0.022);
    // tường trắng mái ngói đỏ + khán đài đông người
    const L = half + 0.8, shirts = ['#e24b4b', '#ffd24a', '#4ab0ff', '#4cc27a', '#b06aff', '#ff8a2a', '#f4f4f4'];
    for (let s = 0; s < 4; s++) {
      const side = new THREE.Group(); side.rotation.y = s * Math.PI / 2; grp.add(side);
      box(L * 2 + 1, 2.4, 0.8, '#f2ecdc', 0, 1.2, L, side); box(L * 2 + 1.4, 0.4, 1.4, '#c8442a', 0, 2.55, L, side);
      for (let x = -L; x <= L; x += 11) box(1.2, 3.1, 1.2, '#e8dcc0', x, 1.55, L, side);
      if (s === 0) continue; // phía bắc là đền
      for (let row = 0; row < 4; row++) {
        box(L * 2, 1.2, 2, '#b0a890', 0, 1.6 + row * 1.2, L + 2 + row * 2, side);
        for (let x = -L + 1; x < L; x += 1.7) { const y = 2.55 + row * 1.2, z = L + 2 + row * 2; box(0.7, 0.7, 0.45, shirts[Math.floor(rnd() * 7)], x + rnd() * 0.4, y, z, side); box(0.45, 0.45, 0.45, '#f0c8a0', x + rnd() * 0.4, y + 0.6, z, side); }
      }
    }
    // đền chính phía bắc (z dương): 2 tầng mái cong, cột đỏ
    const T0 = new THREE.Group(); T0.position.z = half + 9; grp.add(T0);
    box(40, 8, 8, '#f4ead2', 0, 4, 0, T0);
    for (let x = -18; x <= 18; x += 6) box(1, 8, 1, '#c8342a', x, 4, -4.4, T0);
    box(5, 5.5, 0.3, '#5a2418', 0, 2.75, -4.2, T0);
    const roof = (w, d, y) => { box(w, 0.7, d, '#d8601e', 0, y, 0, T0); box(w * 0.86, 0.9, d * 0.7, '#e8782a', 0, y + 0.7, 0, T0); box(w * 0.7, 0.6, 0.9, '#a83a14', 0, y + 1.4, 0, T0); for (const sx of [-1, 1]) put(T0, m(G.cone(0.8, 3, 4), '#d8601e', { cast: false }), sx * w / 2, y + 0.9, -d / 2 + 0.6, 0, 0, -sx * 0.9); };
    roof(46, 12, 8.4); box(22, 4.5, 6, '#f4ead2', 0, 12, 0, T0); roof(28, 9, 14.5);
    const tex = canvasTex(1024, 192, (g, w, h) => { g.fillStyle = '#fdf6e4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8281a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#1a1410'; g.font = 'bold 116px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('天下一武道会', w / 2, h / 2 + 4); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.4), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 7, half + 4.4); sign.rotation.y = Math.PI; grp.add(sign);
  }

  if (id === 'office') {
    // tường bao có dải cửa kính nhìn ra thành phố
    const L = half + 0.8;
    for (let s = 0; s < 4; s++) {
      const ry = s * Math.PI / 2, wall = new THREE.Group(); wall.position.set(Math.sin(ry) * L, 0, Math.cos(ry) * L); wall.rotation.y = ry + Math.PI; grp.add(wall);
      put(wall, m(G.box(L * 2 + 0.6, 1.2, 0.5), '#d5dbe6', { cast: false }), 0, 0.6, 0); put(wall, m(G.box(L * 2 + 0.6, 1.4, 0.5), '#d5dbe6', { cast: false }), 0, 6.7, 0);
      put(wall, m(G.box(L * 2, 4.8, 0.08), '#9ad0ff', { opacity: 0.28, cast: false }), 0, 3.6, -0.05);
      put(wall, m(G.box(L * 2, 0.14, 0.14), '#3a5a8a', { cast: false }), 0, 3.6, 0.1);
      for (let x = -L; x <= L + 0.1; x += L / 8) put(wall, m(G.box(0.34, 6.2, 0.6), '#aab4c6', { cast: false }), x, 3.1, 0);
    }
    buildingRing(half + 16, 5, 16, 34);
    // lối đi giữa văn phòng
    decal(5, half * 2, '#5a6478', 0, 0, 0.015); decal(half * 2, 5, '#5a6478', 0, 0, 0.016);
    for (const o of [-2.6, 2.6]) { decal(0.14, half * 2, '#ffc83a', o, 0, 0.022); decal(half * 2, 0.14, '#ffc83a', 0, o, 0.023); }
    // bảng hiệu công ty và khẩu hiệu
    const board = (text, sub, bg, w, x, z, ry) => {
      const tex = canvasTex(1024, 256, (g, cw, ch) => { g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(10, 10, cw - 20, ch - 20); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 104px sans-serif'; g.fillText(text, cw / 2, ch * 0.4); g.font = 'bold 48px sans-serif'; g.fillStyle = '#ffe9a0'; g.fillText(sub, cw / 2, ch * 0.75); });
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: tex })); sg.position.set(x, 5.2, z); sg.rotation.y = ry; grp.add(sg);
    };
    board('CÔNG TY', 'Phòng làm việc của Sếp Thuận', '#1f3a6a', 14, 0, -half - 0.4, 0);
    board('DEADLINE', 'Hôm nay phải xong!', '#a8222e', 11, 0, half + 0.4, Math.PI);
    board('HỌP GẤP', 'Tất cả vào phòng họp', '#1f5a4a', 11, -half - 0.4, 0, Math.PI / 2);
    board('KPI', 'Không đạt – không về', '#6a3a8a', 11, half + 0.4, 0, -Math.PI / 2);
    // đèn trần treo cao
    for (let x = -36; x <= 36; x += 18) for (let z = -36; z <= 36; z += 18) { put(grp, m(G.box(3.2, 0.14, 0.8), '#ffffff', { emissive: '#d8e4ff', cast: false }), x, 10.5, z); put(grp, m(G.box(0.04, 2.5, 0.04), '#8a92a0', { cast: false }), x, 11.8, z); }
  }

  if (id === 'zombie') {
    const ZM = S.ZM;
    const floors = ['#56604a', '#3a3d44', '#4a5040', '#26262c', '#aab4bc', '#3a1c20'];
    ZM.zones.forEach((Z, i) => {
      decal(59.5, 59.5, floors[i], Z.x, Z.z, 0.012 + i * 0.001);
      // nhà an toàn: vòng xanh, lều, biển
      const sg = new THREE.Group(); sg.position.set(Z.safe[0], 0, Z.safe[1]); grp.add(sg);
      put(sg, new THREE.Mesh(G.tor(5, 0.1, 48), new THREE.MeshBasicMaterial({ color: '#3aff8a' })), 0, 0.12, 0, Math.PI / 2);
      put(sg, m(G.cyl(5, 5, 0.04, 40), '#3a6a4a', { opacity: 0.45, cast: false }), 0, 0.05, 0);
      for (const sx of [-1, 1]) put(sg, m(G.box(0.14, 3.6, 0.14), '#3a3f46', { cast: false }), sx * 2.2, 1.8, -4.6);
      const board = new THREE.Group(); board.position.z = -4.6; sg.add(board); sign(board, '🏠 NHÀ AN TOÀN', Z.name + ' · ' + Z.vn, '#14603a', 3.6, 5.2);
    });
    // đường phố, vạch kẻ
    decal(8, 116, '#22242a', 0, -30, 0.024); decal(8, 56, '#22242a', 0, 30, 0.024); decal(116, 8, '#22242a', 0, 0, 0.026);
    for (let z = -86; z <= 56; z += 6) decal(0.25, 2.4, '#d8c860', 0, z, 0.034);
    for (let x = -56; x <= 56; x += 6) if (Math.abs(x) > 6) decal(2.4, 0.25, '#d8c860', x, 0, 0.034);
    // đường ray tàu điện ngầm
    for (const z of [-9, 9]) { for (const dz of [-0.7, 0.7]) decal(56, 0.16, '#8a8f98', 60, z + dz, 0.07); for (let x = 34; x <= 86; x += 1.6) decal(0.35, 2.3, '#4a3a28', x, z, 0.045); }
    // phòng thí nghiệm: gạch ô; căn cứ: bãi đáp trực thăng
    for (let k = -24; k <= 24; k += 6) { decal(0.1, 56, '#7a8890', -60 + k, 0, 0.03); decal(56, 0.1, '#7a8890', -60, k, 0.031); }
    const pad = new THREE.Mesh(new THREE.RingGeometry(7, 8, 40), toon('#e8e8e8')); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.04, 66); grp.add(pad);
    decal(0.8, 7, '#e8e8e8', -2.2, 66, 0.045); decal(0.8, 7, '#e8e8e8', 2.2, 66, 0.045); decal(4.4, 0.8, '#e8e8e8', 0, 66, 0.046);
    // biển cửa hàng ở trung tâm
    const shopSign = (x, z, text, sub, bg) => { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = Math.atan2(-x, -z); grp.add(b); sign(b, text, sub, bg, 5.6, 5.6); };
    shopSign(-13, 17, '🔫 CỬA HÀNG VŨ KHÍ', 'Đạn và súng', '#4a2a1a'); shopSign(14, -6, '🏥 BỆNH VIỆN', 'Thuốc men', '#8a1a2a');
    buildingRing(half + 6, 5, 8, 34);
    // tro tàn bay
    const ash = [], am = new THREE.MeshBasicMaterial({ color: '#c8b8a8', side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
    for (let i = 0; i < 160; i++) { const p = new THREE.Mesh(G.plane(0.1, 0.1), am); p.position.set((rnd() * 2 - 1) * half, rnd() * 10, (rnd() * 2 - 1) * half); p.userData.v = 0.3 + rnd() * 0.6; grp.add(p); ash.push(p); }
    for (const o of [...ash]) o.userData.dyn = true; ups.push((t, dt) => { for (const p of ash) { p.position.y -= dt * p.userData.v; p.position.x += dt * 0.5; p.rotation.set(t + p.userData.v, t * 2, 0); if (p.position.y < 0) p.position.y = 10; if (p.position.x > half) p.position.x = -half; } });
  }

  // vật thể
  const houses = [], gates = [];
  for (const o of map.obstacles) {
    const fn = OBJ[o.k]; if (!fn) continue;
    const g = fn(o); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry; grp.add(g);
    if (o.k === 'zgate') { gates[o.gate] = g; g.userData.nomerge = true; } // cổng mở được: giữ riêng
    if (o.k === 'house') { houses.push({ x: o.x, z: o.z, ry: o.ry, w: o.w, d: o.d, h: o.h, op: 1, obj: g, ...g.userData }); g.userData.roof.userData.nomerge = true; g.userData.nomerge = true; }
    if ((o.k === 'lantern' || o.k === 'stonelantern') && lights < 3) { const pl = new THREE.PointLight('#ffa040', 9 * Math.PI, 18, 2); pl.position.set(o.x, 3, o.z); grp.add(pl); lights++; }
    if (o.k === 'lamp' && id === 'street' && lights < 4 && lights % 1 === 0) { const pl = new THREE.PointLight('#ffd68a', 14 * Math.PI, 24, 2); pl.position.set(o.x + 0.8 * Math.cos(o.ry), 4.8, o.z - 0.8 * Math.sin(o.ry)); grp.add(pl); lights++; }
    if (o.k === 'fountain') {
      const drops = []; for (let i = 0; i < 16; i++) { const d = put(grp, m(G.sph(0.09, 6, 5), '#bfe6ff', { emissive: '#6aa8d0', cast: false }), o.x, 2, o.z); d.userData.a = (i / 16) * Math.PI * 2; d.userData.p = rnd(); drops.push(d); }
      for (const o of [...drops]) o.userData.dyn = true; ups.push((t) => { for (const d of drops) { const u = (t * 0.7 + d.userData.p) % 1; const r = u * 2.6; d.position.set(o.x + Math.cos(d.userData.a) * r, 2.2 + Math.sin(u * Math.PI) * 1.3 - u * 1.2, o.z + Math.sin(d.userData.a) * r); } });
    }
  }
  // gộp khối tĩnh cho nhẹ máy: cả bản đồ, rồi từng nhà (tường mờ đi, mái ẩn riêng)
  mergeStatic(grp);
  for (const H of houses) { mergeStatic(H.obj, true); mergeStatic(H.roof, true); }
  const inside = (H, px, pz, pad) => { const dx = px - H.x, dz = pz - H.z, c = Math.cos(H.ry), sn = Math.sin(H.ry); const lx = dx * c - dz * sn, lz = dx * sn + dz * c; return Math.abs(lx) < H.w / 2 + pad && Math.abs(lz) < H.d / 2 + pad; };
  // làm trong suốt tường + ẩn mái khi người chơi/camera ở trong nhà
  const fadeHouses = (px, pz, cx, cz, dt, py = 0, cy = 0) => { // py, cy: độ cao người chơi / camera – đứng trên nóc thì không tính là trong nhà
    for (const H of houses) {
      const inP = py < H.h - 0.3 && inside(H, px, pz, 0.2), inC = cy < H.h + 0.3 && inside(H, cx, cz, 0.2);
      H.roof.visible = !inP;
      const target = inP || inC ? 0.22 : 1;
      H.op += (target - H.op) * Math.min(1, dt * 8);
      for (const f of H.fade) f.m.opacity = f.base * H.op;
    }
  };
  return { group: grp, update: (t, dt) => { for (const f of ups) f(t, dt); }, sun, theme: T, map, follow, fadeHouses, houses, gates };
}

export function disposeGroup(g) {
  g.traverse((o) => { if (o.material && o.material.map && o.material.map.dispose && !o.material.userData?.shared) { /* texture cache giữ lại */ } });
  if (g.parent) g.parent.remove(g);
}
