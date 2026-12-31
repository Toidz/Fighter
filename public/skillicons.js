// Icon chiêu vẽ riêng bằng canvas cho nhóm nhân vật mới (Quan Vũ, Ichigo, Saitama, Deku, Jotaro, Viego, Sung Jin-Woo, Chainsaw Man, Sukuna, Geto, Black Goku, Broly, Jiren, Goku SSJ4, Son Goku, Zoro, Luffy, Sanji) và chiêu mới của Sasuke, Itachi, Kakashi, Tanjiro.
// skillIcon(K) → ảnh dataURL (hoặc null: dùng emoji K.icon như cũ). skillIconHTML(K, cls) → <img> hoặc emoji.
const S = window.SHARED, SIZE = 128;
const TAU = Math.PI * 2;

/* ------------------------------------------------------------ nét vẽ dùng chung */
const glow = (g, c, b, fn) => { g.save(); g.shadowColor = c; g.shadowBlur = b; fn(); g.restore(); };
const ink = (g, w = 4) => { g.lineWidth = w; g.strokeStyle = '#140c1c'; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); };
const fill = (g, c) => { g.fillStyle = c; g.fill(); };
const grad = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, c]) => gr.addColorStop(t, c)); return gr; };
const rgrad = (g, x, y, r0, r1, stops) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([t, c]) => gr.addColorStop(t, c)); return gr; };
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// nền: đĩa tròn tối có vầng màu của chiêu
function disc(g, c) {
  g.beginPath(); g.arc(64, 64, 60, 0, TAU); g.fillStyle = rgrad(g, 64, 54, 6, 64, [[0, c + 'aa'], [0.55, c + '33'], [1, '#0c0814ee']]); g.fill();
  g.lineWidth = 3; g.strokeStyle = c + 'cc'; g.stroke();
}
// nắm đấm nhìn nghiêng: mặt trước sang phải. (x, y): tâm; s: cỡ; c: màu găng; cuff: màu cổ tay
function fist(g, x, y, s, c, cuff, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  rrect(g, -30, -8, 22, 22, 6); fill(g, cuff || c); ink(g, 3);                    // cổ tay
  rrect(g, -14, -20, 36, 38, 12); fill(g, c); ink(g, 3.5);                        // nắm tay
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(4, -10 + i * 10); g.lineTo(20, -10 + i * 10); g.lineWidth = 2.5; g.strokeStyle = '#140c1c88'; g.stroke(); } // khe ngón
  g.beginPath(); g.ellipse(-2, 12, 13, 7, -0.25, 0, TAU); fill(g, c); ink(g, 3);   // ngón cái
  g.beginPath(); g.ellipse(2, -12, 9, 4, 0, 0, TAU); g.fillStyle = '#ffffff55'; g.fill(); // vệt sáng
  g.restore();
}
function speedLines(g, x0, y0, len, n, c, gap = 9, w = 3) { g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i < n; i++) { g.lineWidth = w; g.beginPath(); const y = y0 + (i - (n - 1) / 2) * gap; g.moveTo(x0, y); g.lineTo(x0 - len * (0.6 + ((i * 37) % 10) / 25), y); g.stroke(); } }
// tia chớp zigzag từ (x0,y0) tới (x1,y1)
function bolt(g, x0, y0, x1, y1, c, w = 4, seg = 5, amp = 8) {
  g.beginPath(); g.moveTo(x0, y0);
  for (let i = 1; i < seg; i++) { const t = i / seg, nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1; const o = (i % 2 ? 1 : -1) * amp; g.lineTo(x0 + (x1 - x0) * t + nx / l * o, y0 + (y1 - y0) * t + ny / l * o); }
  g.lineTo(x1, y1); glow(g, c, 10, () => { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'miter'; g.stroke(); g.lineWidth = w * 0.4; g.strokeStyle = '#ffffff'; g.stroke(); });
}
// nhát chém hình lưỡi liềm từ góc a0 tới a1 quanh (x,y) bán kính r, dày w
function slash(g, x, y, r, a0, a1, w, c, core = '#ffffff') {
  g.beginPath(); g.arc(x, y, r, a0, a1); g.arc(x + Math.cos((a0 + a1) / 2) * w * 0.6, y + Math.sin((a0 + a1) / 2) * w * 0.6, r - w * 0.4, a1, a0, true); g.closePath();
  glow(g, c, 14, () => fill(g, grad(g, x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r, [[0, c + '00'], [0.6, c], [1, core]])));
}
// nhát chém thẳng (vệt nhọn hai đầu)
function cut(g, x0, y0, x1, y1, w, c) {
  const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx / l * w, my + ny / l * w, x1, y1); g.quadraticCurveTo(mx - nx / l * w * 0.3, my - ny / l * w * 0.3, x0, y0); g.closePath();
  glow(g, c, 12, () => { fill(g, c); });
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx / l * w * 0.45, my + ny / l * w * 0.45, x1, y1); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke();
}
// thanh kiếm Nhật: từ chuôi (x0,y0) tới mũi (x1,y1)
function katana(g, x0, y0, x1, y1, blade = '#e8eef8', hilt = '#2a2230', guard = '#d9b452', w = 6) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); g.rotate(a);
  g.beginPath(); g.moveTo(L * 0.28, -w / 2); g.quadraticCurveTo(L * 0.75, -w * 0.9, L, 0); g.lineTo(L * 0.28, w / 2); g.closePath(); fill(g, blade); ink(g, 2.5);
  g.beginPath(); g.moveTo(L * 0.3, w * 0.1); g.quadraticCurveTo(L * 0.75, -w * 0.25, L * 0.97, 0); g.lineWidth = 1.5; g.strokeStyle = '#ffffffcc'; g.stroke();
  rrect(g, 0, -w * 0.55, L * 0.24, w * 1.1, 2); fill(g, hilt); ink(g, 2.5);
  for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(i * L * 0.05, -w * 0.5); g.lineTo(i * L * 0.05 + 4, w * 0.5); g.lineWidth = 1.5; g.strokeStyle = '#ffffff55'; g.stroke(); }
  g.beginPath(); g.ellipse(L * 0.26, 0, 3.5, w * 1.2, 0, 0, TAU); fill(g, guard); ink(g, 2.5);
  g.restore();
}
function star(g, x, y, r0, r1, n, c) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r0 : r1; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); fill(g, c); }
function word(g, txt, x, y, size, c, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = size * 0.22; g.strokeStyle = '#140c1c'; g.strokeText(txt, 0, 0); g.fillStyle = c; g.fillText(txt, 0, 0); g.restore(); }
// đầu ngựa nhìn nghiêng, mặt sang phải
function horseHead(g, x, y, s, c, mane) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-26, 30); g.quadraticCurveTo(-30, -6, -6, -24); g.lineTo(4, -34); g.lineTo(8, -22); g.quadraticCurveTo(26, -14, 34, 4); g.quadraticCurveTo(38, 14, 28, 16); g.quadraticCurveTo(14, 12, 4, 6); g.quadraticCurveTo(-4, 18, 2, 30); g.closePath();
  fill(g, c); ink(g, 3.5);
  g.beginPath(); g.moveTo(-6, -24); g.quadraticCurveTo(-34, -10, -30, 30); g.lineTo(-22, 30); g.quadraticCurveTo(-24, 0, -2, -18); g.closePath(); fill(g, mane); ink(g, 2.5);
  g.beginPath(); g.arc(12, -10, 3, 0, TAU); fill(g, '#140c1c'); g.beginPath(); g.arc(30, 8, 2, 0, TAU); fill(g, '#140c1c');
  g.restore();
}
// đầu trọc Saitama nhìn chính diện
function baldHead(g, x, y, s, serious, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.ellipse(0, 0, 22, 26, 0, 0, TAU); fill(g, '#f6d2b0'); ink(g, 3);
  g.beginPath(); g.ellipse(-7, -14, 6, 3, -0.4, 0, TAU); g.fillStyle = '#ffffffaa'; g.fill();
  if (serious) { for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 4, -4); g.lineTo(sx * 16, -9); g.lineWidth = 3.5; g.strokeStyle = '#140c1c'; g.stroke(); g.beginPath(); g.ellipse(sx * 9, 1, 4, 2.6, 0, 0, TAU); fill(g, '#140c1c'); } g.beginPath(); g.moveTo(-7, 13); g.lineTo(7, 13); g.lineWidth = 3; g.stroke(); }
  else { for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 9, 0, 6, 4.5, 0, 0, TAU); fill(g, '#ffffff'); ink(g, 1.8); g.beginPath(); g.arc(sx * 9, 0.5, 1.3, 0, TAU); fill(g, '#140c1c'); } g.beginPath(); g.moveTo(-5, 13); g.lineTo(5, 13); g.lineWidth = 2.2; g.strokeStyle = '#7a3a38'; g.stroke(); }
  g.restore();
}

/* ------------------------------------------------------------ 24 icon */
const ART = {
  avenger: {
    Z(g) { disc(g, '#4a9cff');
      for (const [x, y, r] of [[32, 32, 15], [54, 25, 18], [80, 27, 17], [99, 36, 13]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.68, 0, 0, TAU); fill(g, '#2c3660'); }
      g.beginPath(); g.moveTo(90, 34); g.bezierCurveTo(14, 36, 118, 64, 66, 82); g.lineWidth = 18; g.strokeStyle = '#140c1c'; g.stroke(); glow(g, '#6ad0ff', 14, () => { g.lineWidth = 12; g.strokeStyle = '#3f8cff'; g.stroke(); }); g.lineWidth = 4; g.strokeStyle = '#eafaff'; g.setLineDash([2, 8]); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(80, 74); g.lineTo(52, 74); g.lineTo(38, 88); g.lineTo(44, 110); g.lineTo(54, 98); g.lineTo(64, 112); g.lineTo(80, 92); g.closePath(); fill(g, '#5ab4ff'); ink(g, 3); // đầu rồng cắm xuống
      g.beginPath(); g.arc(62, 86, 3.6, 0, TAU); fill(g, '#ffffff'); g.beginPath(); g.moveTo(80, 78); g.lineTo(98, 66); g.moveTo(78, 88); g.lineTo(98, 82); g.lineWidth = 4; g.strokeStyle = '#eafaff'; g.stroke();
      bolt(g, 26, 46, 22, 96, '#b8e8ff', 4); bolt(g, 104, 50, 100, 102, '#b8e8ff', 4); },
  },
  crowcloak: {
    E(g) { disc(g, '#8a1020'); for (const [x, y, s, a] of [[66, 70, 1.05, -0.15], [30, 34, 0.42, 0.3], [98, 30, 0.38, -0.4], [28, 100, 0.36, -0.1], [104, 98, 0.4, 0.35]]) crowFly(g, x, y, s, a); },
    C(g) { disc(g, '#c81e2a'); crowFly(g, 64, 42, 1.05, 0);
      g.beginPath(); g.arc(64, 84, 25, 0, TAU); glow(g, '#ff8a1e', 14, () => fill(g, rgrad(g, 58, 78, 3, 26, [[0, '#fffbe0'], [0.5, '#ffb03a'], [1, '#c0302a']]))); ink(g, 4); g.beginPath(); g.moveTo(50, 92); g.lineTo(66, 70); g.moveTo(60, 97); g.lineTo(76, 76); g.lineWidth = 4; g.strokeStyle = '#ffffffcc'; g.stroke(); }, // gương mặt trời
    Z(g) { disc(g, '#e0302a');
      g.lineWidth = 4; g.strokeStyle = '#ffc650'; g.beginPath(); g.arc(64, 64, 40, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(64 + Math.cos(a) * 43, 64 + Math.sin(a) * 43); g.lineTo(64 + Math.cos(a) * 55, 64 + Math.sin(a) * 55); g.stroke(); }
      g.save(); g.translate(24, 104); g.rotate(-Math.PI / 4); g.beginPath(); g.moveTo(14, 0); g.quadraticCurveTo(50, -24, 96, -9); g.lineTo(116, 0); g.lineTo(96, 9); g.quadraticCurveTo(50, 24, 14, 0); g.closePath(); glow(g, '#ff7a1c', 16, () => fill(g, '#ff7a1c'));
      g.beginPath(); g.moveTo(18, 0); g.quadraticCurveTo(52, -16, 94, -6); g.lineTo(108, 0); g.lineTo(94, 6); g.quadraticCurveTo(52, 16, 18, 0); g.closePath(); fill(g, '#341a2c'); ink(g, 2.5); g.beginPath(); g.moveTo(-8, 0); g.lineTo(102, 0); g.lineWidth = 4; g.strokeStyle = '#ffbe3c'; g.stroke();
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(30 + i * 15, 0); g.lineTo(42 + i * 15, s * 10); g.lineWidth = 2.5; g.strokeStyle = '#d8262e'; g.stroke(); } g.beginPath(); g.arc(14, 0, 8, 0, TAU); fill(g, '#ffbe3c'); ink(g, 2.5); g.restore(); },
  },
  copyninja: {
    Q(g) { disc(g, '#4ab8ff'); swirlBody(g, '#12306a', '#5ab8ff', '#e8fbff'); dragonIconHead(g, 74, 52, 0.95, ['#5ab8ff', '#2a6ad8', '#8fd4ff', '#ffffff']); bolt(g, 20, 26, 44, 60, '#bfeaff', 4); bolt(g, 108, 78, 92, 112, '#bfeaff', 4); bolt(g, 16, 88, 40, 112, '#bfeaff', 3); },
    E(g) { disc(g, '#6a5ae0'); kamuiIcon(g); },
    C(g) { disc(g, '#8ab4ff');
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 12, 40); g.lineTo(64 + s * 34, 14); g.lineTo(64 + s * 36, 50); g.closePath(); fill(g, '#5f86e0'); ink(g, 3); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(64 + s * 28, 48 + i * 9); g.lineTo(64 + s * (56 - i * 5), 56 + i * 15); g.lineTo(64 + s * 24, 66 + i * 8); g.closePath(); fill(g, i % 2 ? '#8fb4ff' : '#e2ecff'); ink(g, 2); } }
      g.beginPath(); g.moveTo(34, 46); g.quadraticCurveTo(64, 28, 94, 46); g.lineTo(84, 76); g.lineTo(74, 104); g.lineTo(54, 104); g.lineTo(44, 76); g.closePath(); fill(g, '#7fa4ee'); ink(g, 3.5);
      g.beginPath(); g.moveTo(56, 60); g.lineTo(72, 60); g.lineTo(74, 98); g.lineTo(54, 98); g.closePath(); fill(g, '#e2ecff'); g.beginPath(); g.ellipse(64, 99, 9, 6, 0, 0, TAU); fill(g, '#1c2450');
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 15, 62, 7, 3.4, s * 0.45, 0, TAU); glow(g, '#ffe89a', 8, () => fill(g, '#ffe89a')); } g.beginPath(); g.arc(64, 46, 7, 0.6, 5.6); g.lineWidth = 3.5; g.strokeStyle = '#fff6d8'; g.stroke(); },
    Z(g) { disc(g, '#3a5cff');
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = i % 2 ? 50 : 58; g.beginPath(); g.moveTo(64 + Math.cos(a - 0.1) * 36, 60 + Math.sin(a - 0.1) * 36); g.lineTo(64 + Math.cos(a) * r, 60 + Math.sin(a) * r); g.lineTo(64 + Math.cos(a + 0.1) * 36, 60 + Math.sin(a + 0.1) * 36); g.closePath(); fill(g, i % 2 ? '#6f9cff' : '#e2ecff'); }
      g.beginPath(); g.arc(64, 60, 33, 0, TAU); glow(g, '#e6efff', 18, () => fill(g, '#04050d')); g.lineWidth = 4; g.strokeStyle = '#e6efff'; g.stroke();
      g.beginPath(); g.moveTo(46, 26); g.quadraticCurveTo(84, 38, 66, 116); g.quadraticCurveTo(62, 60, 40, 44); g.closePath(); glow(g, '#5aa8ff', 14, () => fill(g, '#a8dcff')); ink(g, 2.5); g.beginPath(); g.moveTo(52, 34); g.quadraticCurveTo(72, 48, 66, 100); g.lineWidth = 3; g.strokeStyle = '#ffffff'; g.stroke(); },
  },
  waterblade: {
    Q(g) { disc(g, '#3aa8f0'); swirlBody(g, '#1550b0', '#3a9ef0', '#e6f8ff', '#ff6a1a', '#ffd24a'); flameTip(g, 98, 44, 20); dragonIconHead(g, 74, 52, 0.95, ['#ff6a1a', '#d0301a', '#ff8a2a', '#ffe08a']); },
    E(g) { disc(g, '#3aa8f0'); for (let i = 0; i < 3; i++) slash(g, 64, 64, 48, i * TAU / 3 - 0.5, i * TAU / 3 + 1.7, 34, i ? '#3aa8f0' : '#ff6a1a', i ? '#ffffff' : '#ffe08a'); katana(g, 40, 90, 92, 36, '#2a2a34', '#3a2a2a', '#d9b452', 7); },
    C(g) { disc(g, '#2a7ad8'); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(64, 34 + i * 20, 44 - Math.abs(i - 1.5) * 7, 11, -0.12, 0.25, TAU - 0.5); glow(g, i % 2 ? '#ff7a1c' : '#3aa8f0', 10, () => { g.lineWidth = 8; g.strokeStyle = i % 2 ? '#ff7a1c' : '#3aa8f0'; g.stroke(); }); g.lineWidth = 2.5; g.strokeStyle = i % 2 ? '#ffe89a' : '#ffffff'; g.stroke(); }
      g.beginPath(); g.moveTo(64, 36); g.lineTo(86, 46); g.quadraticCurveTo(88, 78, 64, 96); g.quadraticCurveTo(40, 78, 42, 46); g.closePath(); fill(g, grad(g, 40, 40, 88, 92, [[0, '#8fdcff'], [0.5, '#2f7ce0'], [0.52, '#ff8a2a'], [1, '#d0301a']])); ink(g, 4); },
    Z(g) { disc(g, '#ff5a1c'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; g.beginPath(); g.moveTo(64 + Math.cos(a - 0.16) * 34, 64 + Math.sin(a - 0.16) * 34); g.quadraticCurveTo(64 + Math.cos(a + 0.1) * 48, 64 + Math.sin(a + 0.1) * 48, 64 + Math.cos(a + 0.34) * 57, 64 + Math.sin(a + 0.34) * 57); g.lineTo(64 + Math.cos(a + 0.2) * 34, 64 + Math.sin(a + 0.2) * 34); g.closePath(); fill(g, i % 2 ? '#3aa8f0' : '#ffb03a'); ink(g, 2); } // 12 thức
      g.beginPath(); g.arc(64, 64, 33, 0, TAU); glow(g, '#ff7a1c', 16, () => fill(g, rgrad(g, 56, 54, 4, 34, [[0, '#fff6d0'], [0.45, '#ff9a2a'], [1, '#c8201a']]))); ink(g, 3.5); katana(g, 36, 94, 98, 30, '#2a2a34', '#3a2a2a', '#d9b452', 7); },
  },
  quanvu: {
    Q(g) { disc(g, '#2fbf7a'); slash(g, 64, 64, 44, -2.6, 1.2, 16, '#3ae0a0', '#eafff4'); katana(g, 26, 104, 104, 26, '#dfe8f0', '#7a1a10', '#d9b452', 9); g.beginPath(); g.moveTo(94, 30); g.quadraticCurveTo(112, 34, 104, 48); g.quadraticCurveTo(98, 38, 90, 40); g.closePath(); fill(g, '#e8eef8'); ink(g, 2.5); },
    E(g) { disc(g, '#ff5a3a'); speedLines(g, 44, 70, 34, 5, '#ffd0b8', 10, 3); horseHead(g, 70, 64, 1.1, '#b8281a', '#17141a'); },
    C(g) { disc(g, '#ff7a4a'); g.beginPath(); g.arc(64, 60, 32, Math.PI * 0.85, Math.PI * 2.15); g.lineWidth = 16; g.strokeStyle = '#d9b452'; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#140c1c'; g.beginPath(); g.arc(64, 60, 40, Math.PI * 0.85, Math.PI * 2.15); g.stroke(); g.beginPath(); g.arc(64, 60, 24, Math.PI * 0.85, Math.PI * 2.15); g.stroke(); for (let i = 0; i < 5; i++) { const a = Math.PI * (0.95 + i * 0.27); g.beginPath(); g.arc(64 + Math.cos(a) * 32, 60 + Math.sin(a) * 32, 3, 0, TAU); fill(g, '#7a5a1a'); } horseHead(g, 66, 70, 0.62, '#b8281a', '#17141a'); },
    Z(g) { disc(g, '#3ae0a0'); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, x = 64 + Math.cos(a + 1.6) * 6 * (i - 2); cut(g, x - 30 + i * 4, 22 + i * 3, x + 30 - i * 4, 106 - i * 3, 7, i % 2 ? '#eafff4' : '#3ae0a0'); } word(g, '五', 98, 100, 28, '#ffd24a'); },
  },
  ichigo: {
    Q(g) { disc(g, '#ff1a2e'); speedLines(g, 60, 64, 50, 5, '#ff6a70aa', 13, 3); slash(g, 44, 64, 56, -1.2, 1.2, 40, '#ff1a2e', '#ff8a8a'); g.beginPath(); g.arc(44, 64, 50, -1.05, 1.05); g.arc(62, 64, 37, 0.95, -0.95, true); g.closePath(); fill(g, '#0a0508'); g.lineWidth = 2.5; g.strokeStyle = '#ff4a5a'; g.stroke(); },
    E(g) { // Shunpo Trảm: ba bóng áo đen tóc cam lướt vút, nhiều nhát chém cắt ngang
      disc(g, '#ff4a5a'); speedLines(g, 60, 70, 46, 5, '#ffffff88', 9, 2.5);
      for (const [x, a] of [[32, 0.3], [54, 0.55], [80, 1]]) { g.save(); g.globalAlpha = a; g.translate(x, 66);
        g.beginPath(); g.moveTo(-12, -14); g.lineTo(12, -14); g.lineTo(18, 34); g.lineTo(-18, 34); g.closePath(); fill(g, '#17161d'); ink(g, 2.5);
        g.beginPath(); g.arc(0, -24, 10, 0, TAU); fill(g, '#f0c8a0'); ink(g, 2.5);
        for (let i = 0; i < 5; i++) { const b = -2.6 + i * 0.5; g.beginPath(); g.moveTo(Math.cos(b) * 8, -24 + Math.sin(b) * 8); g.lineTo(Math.cos(b) * 16, -26 + Math.sin(b) * 15); g.lineTo(Math.cos(b + 0.35) * 8, -24 + Math.sin(b + 0.35) * 8); g.closePath(); fill(g, '#f08a2a'); }
        g.restore(); }
      for (const [x0, y0, x1, y1] of [[28, 30, 108, 84], [104, 24, 34, 100], [22, 66, 112, 56]]) cut(g, x0, y0, x1, y1, 7, '#ff1a2e');
    },
    C(g) { // Linh áp: ngọn khí xanh bao quanh bóng người
      disc(g, '#5ad0ff'); glow(g, '#5ad0ff', 16, () => { g.beginPath(); g.moveTo(24, 106); g.quadraticCurveTo(14, 62, 36, 40); g.quadraticCurveTo(38, 52, 46, 48); g.quadraticCurveTo(46, 26, 66, 10); g.quadraticCurveTo(66, 32, 82, 42); g.quadraticCurveTo(88, 38, 90, 30); g.quadraticCurveTo(114, 62, 104, 106); g.closePath(); fill(g, '#2a9ae8cc'); });
      g.lineWidth = 3; g.strokeStyle = '#eaf8ff'; g.stroke();
      g.beginPath(); g.moveTo(50, 62); g.lineTo(78, 62); g.lineTo(86, 108); g.lineTo(42, 108); g.closePath(); fill(g, '#17161d'); ink(g, 2.5);
      g.beginPath(); g.moveTo(58, 62); g.lineTo(64, 78); g.lineTo(70, 62); g.lineWidth = 3; g.strokeStyle = '#f2efe6'; g.stroke();
      g.beginPath(); g.arc(64, 50, 11, 0, TAU); fill(g, '#f0c8a0'); ink(g, 2.5);
      for (let i = 0; i < 6; i++) { const b = -2.9 + i * 0.5; g.beginPath(); g.moveTo(64 + Math.cos(b) * 9, 50 + Math.sin(b) * 9); g.lineTo(64 + Math.cos(b + 0.15) * 19, 48 + Math.sin(b + 0.15) * 18); g.lineTo(64 + Math.cos(b + 0.4) * 9, 50 + Math.sin(b + 0.4) * 9); g.closePath(); fill(g, '#f08a2a'); }
      for (const r of [46, 54]) { g.beginPath(); g.ellipse(64, 100, r, 10, 0, 0, TAU); g.lineWidth = 2.5; g.strokeStyle = '#eaf8ffcc'; g.stroke(); }
    },
    Z(g) { // mặt nạ Hollow trước hai luồng kiếm khí chữ thập
      disc(g, '#ff1a2e'); for (const s of [1, -1]) { cut(g, 64 - s * 50, 14, 64 + s * 50, 114, 17, '#ff1a2e'); g.beginPath(); g.moveTo(64 - s * 42, 22); g.lineTo(64 + s * 42, 106); g.lineWidth = 7; g.strokeStyle = '#0a0508'; g.stroke(); }
      g.beginPath(); g.moveTo(36, 50); g.quadraticCurveTo(38, 24, 64, 24); g.quadraticCurveTo(90, 24, 92, 50); g.quadraticCurveTo(92, 76, 80, 94); g.quadraticCurveTo(64, 106, 48, 94); g.quadraticCurveTo(36, 76, 36, 50); g.closePath(); fill(g, '#f4f1ea'); ink(g, 3.5);
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 13, 58, 10, 7, s * 0.25, 0, TAU); fill(g, '#0a0508'); g.beginPath(); g.arc(64 + s * 12, 58, 3, 0, TAU); fill(g, '#ffd21a'); }
      for (const [x0, y0, x1, y1] of [[72, 25, 74, 48], [81, 29, 84, 50], [76, 68, 80, 88]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = 5; g.strokeStyle = '#c8141e'; g.stroke(); }
      g.lineWidth = 2; g.strokeStyle = '#140c1c'; g.beginPath(); g.moveTo(47, 84); g.lineTo(81, 84); g.stroke(); for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(49 + i * 5, 78); g.lineTo(49 + i * 5, 90); g.stroke(); }
    },
  },
  saitama: {
    Q(g) { disc(g, '#ffe27a'); for (const [x, y, a] of [[46, 40, 0.35], [52, 86, 0.35], [60, 62, 0.6]]) { g.save(); g.globalAlpha = a; fist(g, x, y, 0.9, '#d42828', '#f4c430'); g.restore(); } fist(g, 74, 62, 1.25, '#d42828', '#f4c430'); speedLines(g, 36, 62, 22, 5, '#ffffffaa', 9, 2.5); },
    E(g) { disc(g, '#ffe27a'); baldHead(g, 36, 62, 0.85, true, 0.35); baldHead(g, 92, 62, 0.85, true, 0.35); baldHead(g, 64, 62, 1.15, true); for (const sx of [-1, 1]) speedLines(g, 64 + sx * 52, 92, sx * 16, 3, '#ffffffaa', 7, 2.5); },
    C(g) { disc(g, '#fff4c0'); g.beginPath(); g.arc(64, 64, 44, 2.4, 5.6); g.lineWidth = 7; glow(g, '#ffffff', 10, () => { g.strokeStyle = '#ffffff'; g.stroke(); }); baldHead(g, 72, 64, 1.25, false); },
    Z(g) { disc(g, '#ff4a2a'); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(88, 64, 18 + i * 12, -1.2, 1.2); g.lineWidth = 4 - i; g.strokeStyle = '#ffffff' + ['ee', 'aa', '66'][i]; g.stroke(); } fist(g, 58, 64, 1.75, '#d42828', '#f4c430'); star(g, 104, 34, 5, 12, 5, '#ffe27a'); },
  },
  deku: {
    Q(g) { disc(g, '#7aff6a'); slash(g, 64, 70, 42, -3.0, 0.2, 14, '#7aff6a', '#eaffd8'); g.save(); g.translate(78, 56); g.rotate(-0.4); rrect(g, -26, -12, 44, 22, 9); fill(g, '#c0322a'); ink(g, 3); rrect(g, -26, 6, 46, 7, 3); fill(g, '#f2f0ea'); ink(g, 2.5); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-10 + i * 7, -10); g.lineTo(-6 + i * 7, -2); g.lineWidth = 2; g.strokeStyle = '#140c1c'; g.stroke(); } g.restore(); bolt(g, 30, 40, 52, 66, '#9aff8a', 3.5); bolt(g, 34, 92, 56, 72, '#9aff8a', 3.5); },
    E(g) { disc(g, '#5aff7a'); for (let i = 0; i < 4; i++) { const y = 40 + i * 16; g.beginPath(); g.moveTo(22, 64); g.bezierCurveTo(48, y - 30, 70, y + 26, 108, y - 6); glow(g, '#5aff7a', 10, () => { g.lineWidth = 7; g.strokeStyle = '#0e1a10'; g.stroke(); }); g.lineWidth = 2; g.strokeStyle = '#5aff7a'; g.stroke(); } g.beginPath(); g.arc(22, 64, 10, 0, TAU); fill(g, '#efe6d0'); ink(g, 3); },
    C(g) { disc(g, '#9aff8a'); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(80 + i * 12, 60, 8 + i * 5, 18 + i * 8, 0, -1.2, 1.2); g.lineWidth = 4; glow(g, '#9aff8a', 8, () => { g.strokeStyle = i ? '#9aff8a' : '#ffffff'; g.stroke(); }); }
      g.save(); g.translate(48, 66); rrect(g, -20, -12, 30, 32, 10); fill(g, '#efe6d0'); ink(g, 3); g.beginPath(); g.moveTo(8, -6); g.lineTo(26, -14); g.lineWidth = 9; g.strokeStyle = '#140c1c'; g.stroke(); g.lineWidth = 5.5; g.strokeStyle = '#efe6d0'; g.stroke(); g.restore(); },
    Z(g) { disc(g, '#7aff6a'); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; bolt(g, 64 + Math.cos(a) * 26, 64 + Math.sin(a) * 26, 64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54, i % 2 ? '#eaffd8' : '#7aff6a', 3, 3, 5); } fist(g, 66, 64, 1.55, '#efe6d0', '#1f6b5c'); },
  },
  jotaro: {
    Q(g) { disc(g, '#b48aff'); for (const [x, y, s, a] of [[40, 38, 0.65, 0.55], [44, 92, 0.65, 0.55], [58, 54, 0.8, 0.75], [56, 80, 0.8, 0.75]]) { g.save(); g.globalAlpha = a; fist(g, x, y, s, '#2e2838', '#ffd24a', 0.1); g.restore(); } fist(g, 80, 66, 1.15, '#2e2838', '#ffd24a'); word(g, 'ORA', 64, 108, 22, '#ffd24a', -0.08); },
    E(g) { disc(g, '#7a4aff'); const star = (r, k) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10 + 0.12, q = i % 2 ? r * k : r; g[i ? 'lineTo' : 'moveTo'](66 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); }; star(56, 0.46); glow(g, '#ffd24a', 14, () => fill(g, '#ffc21e')); ink(g, 3.5); star(42, 0.46); fill(g, '#fff6d0'); speedLines(g, 40, 64, 30, 4, '#ffffffcc', 9, 3); fist(g, 68, 66, 1.05, '#2e2838', '#ffd24a'); },
    C(g) { disc(g, '#b48aff'); g.beginPath(); g.moveTo(64, 22); g.quadraticCurveTo(100, 30, 100, 56); g.quadraticCurveTo(98, 92, 64, 108); g.quadraticCurveTo(30, 92, 28, 56); g.quadraticCurveTo(28, 30, 64, 22); g.closePath(); glow(g, '#b48aff', 12, () => fill(g, '#5a3aa8cc')); ink(g, 3.5);
      g.beginPath(); g.ellipse(64, 60, 30, 14, 0, Math.PI, TAU); g.lineTo(94, 66); g.quadraticCurveTo(64, 74, 34, 66); g.closePath(); fill(g, '#17161d'); ink(g, 3); g.beginPath(); g.moveTo(34, 66); g.quadraticCurveTo(64, 80, 98, 70); g.lineWidth = 5; g.strokeStyle = '#17161d'; g.stroke();
      rrect(g, 54, 50, 16, 10, 2); fill(g, '#d9b452'); ink(g, 2); g.beginPath(); g.arc(78, 56, 3.5, 0, TAU); fill(g, '#d9b452'); },
    Z(g) { disc(g, '#7a5aff'); g.beginPath(); g.arc(64, 64, 38, 0, TAU); fill(g, '#efe9ff'); ink(g, 4); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(64 + Math.cos(a) * 31, 64 + Math.sin(a) * 31); g.lineTo(64 + Math.cos(a) * 36, 64 + Math.sin(a) * 36); g.lineWidth = i % 3 ? 2 : 4; g.strokeStyle = '#2a1a48'; g.stroke(); }
      g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 38); g.lineWidth = 5; g.strokeStyle = '#2a1a48'; g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(82, 72); g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(64, 64, 4, 0, TAU); fill(g, '#7a5aff');
      for (const [x, y] of [[30, 30], [100, 96], [96, 28]]) { g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y + 3); g.lineTo(x, y - 9); g.closePath(); fill(g, '#c8b8ff'); } rrect(g, 46, 98, 12, 18, 2); fill(g, '#2a1a48'); rrect(g, 64, 98, 12, 18, 2); fill(g, '#2a1a48'); },
  },
};

// Viego: đại kiếm xanh ngọc · rồng đen · dải sương · nứt đất
const VG = '#3affc8';
function viegoSword(g, x0, y0, x1, y1, w = 9) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); g.rotate(a);
  rrect(g, 0, -3.5, L * 0.2, 7, 2); fill(g, '#1a1c20'); ink(g, 2.5);
  g.beginPath(); g.moveTo(L * 0.2, -w * 1.6); g.lineTo(L * 0.26, 0); g.lineTo(L * 0.2, w * 1.6); g.lineTo(L * 0.23, 0); g.closePath(); fill(g, '#15171b'); ink(g, 2.5);
  g.beginPath(); g.moveTo(L * 0.25, -w / 2); g.lineTo(L * 0.85, -w * 0.6); g.lineTo(L, 0); g.lineTo(L * 0.85, w * 0.6); g.lineTo(L * 0.25, w / 2); g.closePath();
  glow(g, VG, 12, () => fill(g, grad(g, L * 0.25, 0, L, 0, [[0, '#1ec8a0'], [1, '#b8fff0']]))); ink(g, 2.5);
  g.beginPath(); g.moveTo(L * 0.28, 0); g.lineTo(L * 0.92, 0); g.lineWidth = 2; g.strokeStyle = '#15171b'; g.stroke();
  g.beginPath(); g.arc(L * 0.22, 0, 3, 0, TAU); fill(g, VG);
  g.restore();
}
ART.viego = {
  Q(g) { disc(g, VG); speedLines(g, 50, 64, 30, 5, '#b8fff0aa', 9, 2.5); viegoSword(g, 18, 88, 112, 40); star(g, 106, 42, 4, 12, 4, '#ffffff'); },
  E(g) { disc(g, '#1ec8a0'); g.beginPath(); g.moveTo(16, 92); g.bezierCurveTo(40, 40, 60, 110, 84, 58); glow(g, VG, 12, () => { g.lineWidth = 16; g.strokeStyle = '#0c1412'; g.stroke(); }); g.lineWidth = 3; g.strokeStyle = VG; g.stroke();
    g.save(); g.translate(92, 50); g.rotate(-0.5); g.beginPath(); g.moveTo(-14, -10); g.lineTo(18, -6); g.lineTo(24, 2); g.lineTo(18, 8); g.lineTo(2, 6); g.lineTo(-14, 12); g.closePath(); fill(g, '#0c1412'); g.lineWidth = 3; g.strokeStyle = VG; g.stroke();
    g.beginPath(); g.arc(6, -2, 3, 0, TAU); fill(g, '#b8fff0'); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-8, s * 6); g.lineTo(-22, s * 18); g.lineTo(-4, s * 4); fill(g, '#0c1412'); } g.restore(); },
  C(g) { disc(g, '#5a8a7a'); for (let i = 0; i < 7; i++) { const x = 18 + i * 15, y = 64 + Math.sin(i * 1.3) * 10; g.beginPath(); g.arc(x, y, 16 + (i % 3) * 3, 0, TAU); fill(g, i % 2 ? '#16201ccc' : '#1e3a30cc'); }
    g.save(); g.globalAlpha = 0.45; g.beginPath(); g.ellipse(64, 56, 10, 22, 0, 0, TAU); fill(g, '#0c1412'); g.beginPath(); g.arc(64, 30, 9, 0, TAU); fill(g, '#e6ecee'); g.restore(); speedLines(g, 116, 98, 90, 2, VG + '88', 8, 2); },
  Z(g) { disc(g, VG); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; g.beginPath(); g.moveTo(64, 96); g.lineTo(64 + Math.cos(a) * 54, 96 + Math.sin(a) * 20); glow(g, VG, 8, () => { g.lineWidth = 4; g.strokeStyle = VG; g.stroke(); }); }
    g.beginPath(); g.ellipse(64, 96, 22, 7, 0, 0, TAU); fill(g, '#0c1412'); viegoSword(g, 64, 14, 64, 98, 8); },
};

// Sung Jin-Woo: song đao Kamish đỏ · lưỡi kiếm bóng tối · giáp bóng tối · đội quân bóng tối
const JWB = '#4a6aff', JWR = '#ff3a22', JWD = '#0c0a1e';
function kamish(g, x0, y0, x1, y1, w = 8) { // chuôi (x0,y0) → mũi (x1,y1): lưỡi cong rực đỏ, chân lưỡi đen gai
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); g.rotate(a);
  rrect(g, 0, -3, L * 0.24, 6, 2); fill(g, '#2a2430'); ink(g, 2.5);
  g.beginPath(); g.moveTo(L * 0.22, -w * 1.3); g.lineTo(L * 0.3, -w * 0.5); g.lineTo(L * 0.27, 0); g.lineTo(L * 0.3, w * 0.6); g.lineTo(L * 0.21, w * 1.2); g.lineTo(L * 0.24, 0); g.closePath(); fill(g, '#18121a'); ink(g, 2.5);
  g.beginPath(); g.moveTo(L * 0.28, -w * 0.5); g.quadraticCurveTo(L * 0.7, -w * 1.3, L, -w * 0.9); g.quadraticCurveTo(L * 0.7, w * 0.2, L * 0.28, w * 0.5); g.closePath();
  glow(g, JWR, 14, () => fill(g, grad(g, L * 0.28, 0, L, 0, [[0, '#c01406'], [0.6, JWR], [1, '#ffd0a0']]))); ink(g, 2.5);
  g.restore();
}
function shadowBlade(g, x0, y0, x1, y1, w = 6) { // lưỡi kiếm bóng tối viền xanh
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); g.rotate(a);
  g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(L * 0.8, -w * 0.6); g.lineTo(L, 0); g.lineTo(L * 0.8, w * 0.6); g.lineTo(0, w / 2); g.closePath();
  glow(g, JWB, 10, () => fill(g, '#141030')); g.lineWidth = 2; g.strokeStyle = '#8aa8ff'; g.stroke();
  g.restore();
}
function smoke(g, x, y, r, n, c) { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * (0.3 + (i % 3) * 0.25); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, r * (0.35 + (i % 2) * 0.15), 0, TAU); fill(g, c); } }
// hắc lôi: thân đen viền xanh tím
function jbolt(g, x0, y0, x1, y1, w = 6) { bolt(g, x0, y0, x1, y1, '#7a6aff', w * 1.7); bolt(g, x0, y0, x1, y1, '#07040f', w); }
ART.jinwoo = {
  Q(g) { disc(g, '#3a4aff'); // bốn nhát song đao đan chéo + hắc lôi
    jbolt(g, 18, 20, 58, 60, 7); jbolt(g, 110, 108, 70, 70, 7); jbolt(g, 112, 22, 78, 56, 5);
    cut(g, 14, 40, 112, 66, 9, JWB); cut(g, 20, 100, 104, 22, 9, '#dfe6ff'); cut(g, 46, 14, 78, 116, 9, JWB); cut(g, 14, 72, 116, 92, 9, '#dfe6ff');
    glow(g, '#ffffff', 14, () => star(g, 64, 64, 5, 16, 4, '#ffffff'));
    g.beginPath(); g.arc(100, 98, 15, 0, TAU); fill(g, '#0c0a1e'); g.lineWidth = 3; g.strokeStyle = '#8aa8ff'; g.stroke(); g.beginPath(); g.moveTo(92, 90); g.lineTo(108, 106); g.moveTo(108, 90); g.lineTo(92, 106); g.lineWidth = 4; g.strokeStyle = '#ff5a6a'; g.stroke(); }, // câm lặng
  E(g) { disc(g, JWB); // bóng đen lướt xuyên, hiện ra sau lưng chém chữ X
    for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = 0.35 + i * 0.3; g.translate(20 + i * 25, 66); g.transform(1, 0, -0.35, 1, 0, 0); g.beginPath(); g.ellipse(0, 8, 11, 27, 0, 0, TAU); fill(g, JWD); g.beginPath(); g.arc(0, -26, 10, 0, TAU); fill(g, JWD); if (i === 2) glow(g, '#9ad8ff', 10, () => { g.beginPath(); g.ellipse(4, -27, 5, 2.2, 0, 0, TAU); fill(g, '#cfeeff'); }); g.restore(); }
    jbolt(g, 8, 104, 78, 88, 6); speedLines(g, 58, 50, 40, 3, '#8aa8ffaa', 18, 3);
    cut(g, 76, 24, 120, 96, 9, '#dfe6ff'); cut(g, 120, 24, 76, 96, 9, JWB); jbolt(g, 98, 10, 98, 60, 6); },
  C(g) { disc(g, '#2a2a7a');
    smoke(g, 64, 100, 24, 8, '#0c0a1ecc');
    g.beginPath(); g.moveTo(64, 18); g.lineTo(100, 32); g.quadraticCurveTo(100, 80, 64, 108); g.quadraticCurveTo(28, 80, 28, 32); g.closePath();
    glow(g, JWB, 16, () => fill(g, grad(g, 64, 18, 64, 108, [[0, '#26245a'], [1, '#0a0818']]))); g.lineWidth = 4; g.strokeStyle = '#8aa8ff'; g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, 34); g.quadraticCurveTo(64 + s * 18, 58, 64 + s * 6, 90); g.lineWidth = 3; g.strokeStyle = '#4a6affaa'; g.stroke(); }
    kamish(g, 46, 88, 82, 34, 6); },
  Z(g) { disc(g, '#5a5aff');
    g.beginPath(); g.ellipse(64, 102, 54, 14, 0, 0, TAU); glow(g, JWB, 14, () => fill(g, JWD));
    const fig = (x, y, s, col) => { g.beginPath(); g.ellipse(x, y + 22 * s, 13 * s, 24 * s, 0, 0, TAU); fill(g, col); g.beginPath(); g.arc(x, y - 8 * s, 10 * s, 0, TAU); fill(g, col); };
    fig(16, 78, 0.6, '#161c30'); fig(112, 80, 0.6, '#161c30'); fig(34, 70, 0.8, '#161c30');  // lính bóng tối
    fig(98, 66, 0.95, '#121420'); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(98 + sd * 4, 52); g.quadraticCurveTo(98 + sd * 12, 38, 98 + sd * 20, 34); g.lineWidth = 2; g.strokeStyle = '#121420'; g.stroke(); } // Beru: râu
    fig(64, 58, 1.15, '#141622'); g.beginPath(); g.moveTo(64, 36); g.quadraticCurveTo(86, 26, 84, 62); g.lineWidth = 7; g.strokeStyle = '#d8201c'; g.stroke(); // Igris: chùm lông đỏ
    for (const [x, y, c] of [[16, 73, '#a4ecff'], [112, 75, '#a4ecff'], [34, 63, '#a4ecff'], [64, 49, '#8ad0ff'], [98, 59, '#8ad0ff']]) glow(g, c, 8, () => { g.beginPath(); g.ellipse(x, y, 6, 2, 0, 0, TAU); fill(g, c); });
    star(g, 64, 16, 4, 10, 4, '#cfd8ff'); },
};

// Chainsaw Man: lưỡi cưa máy · bão cưa · trái tim dây giật · đầu quỷ cưa
const CSO = '#ff6a1a', CSR = '#d01020';
function sawBar(g, x0, y0, x1, y1, w = 12) { // hộp máy (x0,y0) → mũi thanh dẫn (x1,y1)
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); g.rotate(a);
  rrect(g, -6, -w * 0.9, L * 0.26, w * 1.8, 4); fill(g, CSO); ink(g, 3);
  rrect(g, L * 0.2, -w / 2, L * 0.8, w, w / 2); fill(g, '#d8dde4'); ink(g, 3);
  g.fillStyle = '#2a2a32'; for (let t = L * 0.24; t < L * 0.97; t += 7) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(t, s * w / 2); g.lineTo(t + 3.5, s * (w / 2 + 5)); g.lineTo(t + 7, s * w / 2); g.fill(); }
  g.beginPath(); g.moveTo(L * 0.26, 0); g.lineTo(L * 0.94, 0); g.lineWidth = 2; g.strokeStyle = '#9aa2ac'; g.stroke();
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(L * (0.45 + i * 0.16), (i % 2 ? 2 : -2), 2.5, 0, TAU); fill(g, '#a00810'); }
  g.restore();
}
const sparks = (g, x, y, n, r) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * (0.4 + (i % 3) * 0.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); glow(g, '#ffd27a', 6, () => { g.lineWidth = 2.5; g.strokeStyle = '#ffd27a'; g.stroke(); }); } };
// Kokushibou
const MNT = '#e0142c', crescent = (g, x, y, r, rot, w = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.arc(0, 0, r, -1.9, 1.9); g.quadraticCurveTo(r * (1 - 0.9 * w), 0, Math.cos(-1.9) * r, Math.sin(-1.9) * r); g.closePath(); glow(g, MNT, 12, () => fill(g, '#17040a')); ink(g, 2); g.restore(); };
ART.moonblade = {
  Q(g) { disc(g, MNT); // bóng trăng lướt qua, lưỡi nguyệt nha toả ra
    speedLines(g, 60, 66, 46, 4, '#ff8a90aa', 14, 4); g.beginPath(); g.arc(50, 64, 27, 0, TAU); glow(g, '#ff4a5c', 14, () => fill(g, '#ffe2d8')); g.beginPath(); g.arc(59, 60, 23, 0, TAU); fill(g, '#22060f');
    for (let i = 0; i < 5; i++) { const a = -1.1 + i * 0.55; crescent(g, 62 + Math.cos(a) * 40, 64 + Math.sin(a) * 42, 13, a); } },
  E(g) { disc(g, '#ff4a5c'); // đầu rồng, thân bằng trăng khuyết
    for (let i = 0; i < 6; i++) crescent(g, 16 + i * 13, 104 - i * 10 + (i % 2) * 9, 11 + i * 2.6, -0.65);
    g.save(); g.translate(86, 42); g.rotate(-0.55); g.scale(1.25, 1.25); g.beginPath(); g.moveTo(-20, -10); g.lineTo(6, -13); g.lineTo(27, -7); g.lineTo(8, 0); g.lineTo(24, 11); g.lineTo(0, 15); g.lineTo(-20, 11); g.closePath(); glow(g, MNT, 14, () => fill(g, '#7a1024')); ink(g, 3); for (const y of [-12, -6]) { g.beginPath(); g.moveTo(-10, y); g.lineTo(-26, y - 10); g.lineWidth = 4; g.strokeStyle = '#ff8a90'; g.stroke(); } g.beginPath(); g.arc(2, -6, 3.2, 0, TAU); fill(g, '#ffd23a'); g.restore(); },
  C(g) { disc(g, '#7a0a1a'); // ba phân thân, chém chéo
    const man = (x, y, s, c) => { g.beginPath(); g.moveTo(x - 9 * s, y - 14 * s); g.lineTo(x + 5 * s, y - 34 * s); g.lineTo(x + 11 * s, y - 12 * s); g.closePath(); fill(g, c); g.beginPath(); g.arc(x, y - 8 * s, 10 * s, 0, TAU); fill(g, c); g.beginPath(); g.moveTo(x - 8 * s, y); g.lineTo(x + 8 * s, y); g.lineTo(x + 17 * s, y + 40 * s); g.lineTo(x - 17 * s, y + 40 * s); g.closePath(); fill(g, c); };
    g.save(); g.globalAlpha = 0.6; man(30, 58, 0.9, '#e0142c'); man(98, 58, 0.9, '#e0142c'); g.restore(); glow(g, MNT, 14, () => man(64, 54, 1.15, '#1a060e')); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 5, 45, 3, 1.6, 0, 0, TAU); fill(g, '#ffd23a'); }
    crescent(g, 40, 92, 22, 2.2); crescent(g, 90, 92, 22, 0.9); },
  Z(g) { disc(g, '#ff7a6a'); crescent(g, 60, 62, 46, -0.5, 0.55); g.beginPath(); g.ellipse(72, 68, 22, 13, -0.3, 0, TAU); glow(g, MNT, 16, () => fill(g, '#ffe6b0')); ink(g, 3); g.beginPath(); g.arc(72, 68, 9, 0, TAU); fill(g, MNT); g.beginPath(); g.ellipse(72, 68, 3, 9, 0, 0, TAU); fill(g, '#14060a'); },
};

ART.chainsawdevil = {
  Q(g) { disc(g, CSR); // hai lưỡi cưa bắt chéo lao trong vệt đỏ
    speedLines(g, 34, 66, 34, 6, '#ff9a80aa', 10, 3); sawBar(g, 22, 104, 106, 24, 13); sawBar(g, 106, 104, 22, 24, 13);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 - s * 52, 18); g.quadraticCurveTo(64, 60, 64 + s * 48, 112); g.lineWidth = 4; glow(g, '#ff2a1a', 12, () => { g.strokeStyle = '#ffd0c0'; g.stroke(); }); }
    sparks(g, 64, 62, 9, 24); },
  E(g) { disc(g, '#7a0a12'); // hàm cưa khổng lồ ngoạm vào giữa
    const jaw = (s) => { g.save(); g.translate(64, 64); g.scale(1, s);
      g.beginPath(); g.moveTo(-56, -10); g.quadraticCurveTo(-50, -56, 0, -56); g.quadraticCurveTo(50, -56, 56, -10); g.quadraticCurveTo(0, -30, -56, -10); g.closePath(); glow(g, '#ff2a1a', 12, () => fill(g, '#24242c')); ink(g, 3.5);
      g.beginPath(); g.moveTo(-52, -13); g.quadraticCurveTo(0, -33, 52, -13); g.lineWidth = 6; g.strokeStyle = '#d8dde4'; g.stroke();
      g.fillStyle = '#f4efe2'; for (let i = 0; i < 7; i++) { const x = -45 + i * 13, u = x / 52, b = -23 + u * u * 11; g.beginPath(); g.moveTo(x, b); g.lineTo(x + 6, b + (i % 3 ? 17 : 22)); g.lineTo(x + 12, b); g.fill(); } g.restore(); };
    g.beginPath(); g.ellipse(64, 64, 46, 24, 0, 0, TAU); fill(g, '#3a0408'); jaw(1); jaw(-1);
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 24, 24, 9, 4, s * 0.35, 0, TAU); glow(g, '#ff2a2a', 10, () => fill(g, '#ff4a3a')); } sparks(g, 64, 64, 9, 20); },
};
ART.chainsaw = {
  Q(g) { disc(g, CSO); speedLines(g, 40, 70, 30, 5, '#ffd0a0aa', 8, 2.5); sawBar(g, 20, 96, 110, 34, 12); sparks(g, 104, 38, 7, 18); },
  E(g) { disc(g, '#ffa04a');
    for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(64, 64, 40 - i * 12, i * 1.5, i * 1.5 + Math.PI * 1.5); glow(g, CSO, 10, () => { g.lineWidth = 9; g.strokeStyle = '#d8dde4'; g.stroke(); }); g.lineWidth = 2; g.strokeStyle = '#2a2a32'; g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]); }
    g.beginPath(); g.arc(64, 64, 11, 0, TAU); fill(g, CSO); ink(g, 3); sparks(g, 100, 40, 5, 14); sparks(g, 30, 92, 5, 14); },
  C(g) { disc(g, CSR);
    g.beginPath(); g.moveTo(64, 102); g.bezierCurveTo(20, 72, 26, 30, 52, 32); g.quadraticCurveTo(62, 34, 64, 46); g.quadraticCurveTo(66, 34, 76, 32); g.bezierCurveTo(102, 30, 108, 72, 64, 102); g.closePath();
    glow(g, CSR, 14, () => fill(g, grad(g, 64, 30, 64, 102, [[0, '#ff4a3a'], [1, '#8a0810']]))); ink(g, 3.5);
    g.beginPath(); g.moveTo(64, 60); g.lineTo(98, 22); g.lineWidth = 2.5; g.strokeStyle = '#e8dcc0'; g.stroke(); rrect(g, 90, 14, 20, 8, 3); fill(g, '#1a1a1a'); ink(g, 2);
    g.fillStyle = '#6aff9a'; rrect(g, 34, 66, 18, 6, 2); g.fill(); rrect(g, 40, 60, 6, 18, 2); g.fill(); },
  Z(g) { disc(g, '#ff3a1a');
    for (const [x0, y0, x1, y1] of [[40, 100, 8, 60], [88, 100, 120, 60], [44, 108, 14, 112], [84, 108, 114, 112]]) sawBar(g, x0, y0, x1, y1, 7);
    for (const x of [40, 52, 76, 88]) { g.beginPath(); g.moveTo(x - 6, 54); g.lineTo(x + (x - 64) * 0.35, 18); g.lineTo(x + 6, 54); fill(g, '#1b1b21'); ink(g, 2); }
    sawBar(g, 64, 50, 64, 6, 11);
    g.beginPath(); g.ellipse(64, 74, 34, 32, 0, 0, TAU); glow(g, '#ff2a2a', 12, () => fill(g, '#24242c')); ink(g, 3.5);
    g.beginPath(); g.ellipse(64, 86, 24, 10, 0, 0, TAU); fill(g, '#3a0808');
    g.fillStyle = '#f4efe2'; for (let i = 0; i < 7; i++) { const x = 44 + i * 6.5; g.beginPath(); g.moveTo(x, 77); g.lineTo(x + 3.2, 86); g.lineTo(x + 6.5, 77); g.fill(); g.beginPath(); g.moveTo(x + 3, 95); g.lineTo(x + 6.2, 87); g.lineTo(x + 9.5, 95); g.fill(); }
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 15, 64, 5, 3, s * 0.3, 0, TAU); glow(g, '#ff2a2a', 8, () => fill(g, '#ff4a3a')); } },
};

// Sukuna
// Kaido: chùy Hassaikai sấm sét · chùy xoay trong lốc gió · chùy chắn trước khiên Haki · rồng xanh cuộn lốc
function kanabo(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.beginPath(); g.moveTo(-6, 46); g.lineTo(-6, 12); g.quadraticCurveTo(-20, -10, -18, -38); g.quadraticCurveTo(-14, -54, 0, -54); g.quadraticCurveTo(14, -54, 18, -38); g.quadraticCurveTo(20, -10, 6, 12); g.lineTo(6, 46); g.closePath(); fill(g, grad(g, -20, 0, 20, 0, [[0, '#4a4c5c'], [0.45, '#2a2b36'], [1, '#121218']])); ink(g, 3.5);
  for (const [sx, sy, d] of [[-18, -40, -1], [18, -40, 1], [-19, -20, -1], [19, -20, 1], [-13, 0, -1], [13, 0, 1]]) { g.beginPath(); g.moveTo(sx, sy - 6); g.lineTo(sx + d * 13, sy); g.lineTo(sx, sy + 6); g.closePath(); fill(g, '#8a8ea0'); ink(g, 2.5); }
  for (const [sx, sy] of [[-6, -34], [7, -24], [-5, -12]]) star(g, sx, sy, 3, 7, 4, '#8a8ea0');
  g.beginPath(); g.arc(0, 53, 7, 0, TAU); g.lineWidth = 5; g.strokeStyle = '#4a4c5c'; g.stroke(); g.restore();
}
ART.kaido = {
  Q(g) { disc(g, '#8a4aff'); for (const [x0, y0, x1, y1, c] of [[18, 16, 46, 70, '#b48aff'], [110, 14, 92, 60, '#ff2a4a'], [70, 84, 112, 112, '#b48aff'], [40, 90, 14, 112, '#ff2a4a']]) bolt(g, x0, y0, x1, y1, c, 5, 6, 8); glow(g, '#8a4aff', 22, () => kanabo(g, 66, 62, 0.95, 0.75)); star(g, 34, 92, 7, 20, 7, '#ffffff'); },
  E(g) { disc(g, '#8a6ae8'); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(72, 106 - i * 22, 17 + i * 10, 6 + i * 2.5, -0.1, 0.5 + i * 0.5, i * 0.5 + 5.6); glow(g, '#b7a0ff', 10, () => { g.lineWidth = 7; g.strokeStyle = i % 2 ? '#e6dcff' : '#8a6ae8'; g.stroke(); }); }
    kanabo(g, 58, 64, 0.8, -0.95); star(g, 104, 98, 6, 17, 8, '#ffffff'); },
  C(g) { disc(g, '#8a4aff'); g.beginPath(); g.arc(64, 64, 46, 0, TAU); glow(g, '#8a4aff', 18, () => fill(g, rgrad(g, 64, 64, 10, 46, [[0, '#8a4aff33'], [0.8, '#3a1a6acc'], [1, '#b48aff']]))); kanabo(g, 64, 64, 0.88, 0); for (const [x0, y0, x1, y1, c] of [[24, 30, 34, 98, '#ff2a4a'], [104, 30, 94, 98, '#b48aff']]) bolt(g, x0, y0, x1, y1, c, 4, 7, 6); },
  Z(g) { disc(g, '#3d8fe0'); for (let i = 0; i < 5; i++) { const y = 106 - i * 17, r = 14 + i * 8.5; g.beginPath(); g.ellipse(64, y, r, 7 + i, -0.12, 0.25, TAU - 0.5); g.lineWidth = 13; g.strokeStyle = '#123a78'; g.stroke(); g.lineWidth = 9; g.strokeStyle = i % 2 ? '#3d8fe0' : '#6ab4f4'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#efe0b0'; g.stroke(); }
    g.save(); g.translate(94, 38); g.rotate(0.35); g.beginPath(); g.moveTo(-18, -10); g.lineTo(6, -12); g.lineTo(26, -2); g.lineTo(8, 4); g.lineTo(24, 10); g.lineTo(0, 14); g.lineTo(-18, 10); g.closePath(); fill(g, '#4a9cec'); ink(g, 3.5); for (const y of [-12, -6]) { g.beginPath(); g.moveTo(-10, y); g.lineTo(-30, y - 12); g.lineWidth = 4; g.strokeStyle = '#efe0b0'; g.stroke(); } g.beginPath(); g.arc(2, -5, 3.2, 0, TAU); fill(g, '#ffe14a'); g.restore(); },
};
// Kaido dạng rồng: rồng quấn thành lốc hút vào tâm · đầu rồng phóng luồng hủy diệt · vảy rồng phát sáng
ART.kaidodragon = {
  Q(g) { disc(g, '#3d8fe0'); for (let i = 0; i < 6; i++) { const y = 110 - i * 16, r = 8 + i * 8; g.beginPath(); g.ellipse(64, y, r, 5 + i * 1.4, -0.08, 0, TAU); glow(g, '#7ac0ff', 10, () => { g.lineWidth = 8; g.strokeStyle = i % 2 ? '#ffffff' : '#8ccaff'; g.stroke(); }); }
    for (let i = 1; i < 6; i += 2) { const y = 104 - i * 16, r = 11 + i * 8; g.beginPath(); g.ellipse(64, y, r, 7, -0.25, -0.2, Math.PI + 0.2); g.lineWidth = 11; g.strokeStyle = '#123a78'; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#3d8fe0'; g.stroke(); }
    for (const [x, y, a] of [[14, 96, 0.4], [112, 100, Math.PI - 0.4]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -4); g.lineTo(14, -4); g.lineTo(14, -10); g.lineTo(25, 0); g.lineTo(14, 10); g.lineTo(14, 4); g.lineTo(0, 4); g.closePath(); fill(g, '#ffffff'); ink(g, 2.5); g.restore(); } },
  E(g) { disc(g, '#ff5a1a'); g.beginPath(); g.moveTo(72, 62); g.lineTo(116, 92); g.lineTo(94, 114); g.lineTo(60, 76); g.closePath(); glow(g, '#ff7a2a', 18, () => fill(g, grad(g, 60, 64, 112, 108, [[0, '#ffffff'], [0.5, '#ffd23a'], [1, '#ff4a1a']])));
    g.save(); g.translate(46, 50); g.rotate(0.75); g.scale(1.2, 1.2); g.beginPath(); g.moveTo(-20, -10); g.lineTo(6, -13); g.lineTo(25, -8); g.lineTo(8, 0); g.lineTo(22, 12); g.lineTo(0, 15); g.lineTo(-20, 11); g.closePath(); fill(g, '#4a9cec'); ink(g, 3); for (const y of [-12, -6]) { g.beginPath(); g.moveTo(-10, y); g.lineTo(-24, y - 8); g.lineWidth = 4; g.strokeStyle = '#efe0b0'; g.stroke(); } g.beginPath(); g.arc(2, -6, 3, 0, TAU); fill(g, '#ffe14a'); g.restore(); },
  C(g) { disc(g, '#3d8fe0'); for (let r = 0; r < 5; r++) for (let i = 0; i < 5 - (r % 2); i++) { const x = 26 + i * 19 + (r % 2) * 9.5, y = 28 + r * 17; if (Math.hypot(x - 64, y - 62) > 46) continue; g.beginPath(); g.moveTo(x - 11, y - 8); g.quadraticCurveTo(x - 11, y + 9, x, y + 14); g.quadraticCurveTo(x + 11, y + 9, x + 11, y - 8); g.closePath(); glow(g, '#9ae0ff', 8, () => fill(g, grad(g, x, y - 8, x, y + 14, [[0, '#2560b8'], [1, '#bfeaff']]))); ink(g, 2.5); } },
};
ART.sukuna = {
  Q(g) { disc(g, '#ff2a3a'); for (const [x0, y0, x1, y1] of [[20, 100, 108, 24], [30, 110, 112, 40]]) cut(g, x0, y0, x1, y1, 5, '#ffffff'); g.save(); g.globalAlpha = 0.6; cut(g, 16, 86, 100, 16, 3, '#ff2a3a'); g.restore(); },
  E(g) { disc(g, '#ff2a3a'); for (let i = 0; i < 5; i++) slash(g, 28, 96, 70 + i * 6, -1.2 - i * 0.05, -0.1 + i * 0.05, 7, i % 2 ? '#ff2a3a' : '#ffffff', '#ffffff'); },
  C(g) { disc(g, '#c81e2a'); g.beginPath(); g.moveTo(64, 18); g.lineTo(100, 32); g.quadraticCurveTo(100, 80, 64, 108); g.quadraticCurveTo(28, 80, 28, 32); g.closePath(); glow(g, '#ff2a3a', 16, () => fill(g, grad(g, 64, 18, 64, 108, [[0, '#5a0a12'], [1, '#1a0004']]))); g.lineWidth = 4; g.strokeStyle = '#ff5a6a'; g.stroke();
    g.strokeStyle = '#ff2a3a'; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 6, 46); g.lineTo(64 + s * 24, 42); g.stroke(); g.beginPath(); g.moveTo(64 + s * 6, 64); g.lineTo(64 + s * 20, 66); g.stroke(); } },
  Z(g) { disc(g, '#d01828'); g.beginPath(); g.moveTo(24, 50); g.lineTo(64, 22); g.lineTo(104, 50); g.closePath(); fill(g, '#8a1018'); ink(g, 3); g.fillStyle = '#2a0a0e'; g.fillRect(34, 50, 60, 50); ink(g, 0);
    g.beginPath(); g.rect(34, 50, 60, 50); ink(g, 3); g.fillStyle = '#1a0004'; g.fillRect(42, 64, 44, 24); g.fillStyle = '#efe6d0'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(42 + i * 7.3, 64); g.lineTo(45.6 + i * 7.3, 72); g.lineTo(49.3 + i * 7.3, 64); g.fill(); g.beginPath(); g.moveTo(42 + i * 7.3, 88); g.lineTo(45.6 + i * 7.3, 80); g.lineTo(49.3 + i * 7.3, 88); g.fill(); }
    for (let i = 0; i < 4; i++) cut(g, 10 + i * 30, 112, 30 + i * 30, 96, 3, '#ff5a6a'); },
};

// Black Goku: nắm đấm thần khí đen · lưỡi hái hồng đen · giáp thần khí phản đòn · Super Saiyan Rosé
// Vegeta: Final Flash · Liên hoàn chưởng · Final Explosion
ART.prince = {
  Q(g) { disc(g, '#ffd23a'); g.beginPath(); g.moveTo(40, 54); g.lineTo(122, 24); g.lineTo(122, 104); g.lineTo(40, 74); g.closePath(); glow(g, '#ffe04a', 18, () => fill(g, grad(g, 40, 0, 122, 0, [[0, '#ffffff'], [0.5, '#fff2a0'], [1, '#ffc81a']])));
    g.beginPath(); g.moveTo(44, 60); g.lineTo(122, 48); g.lineTo(122, 80); g.lineTo(44, 68); g.closePath(); fill(g, '#ffffffcc'); g.beginPath(); g.arc(44, 64, 19, 0, TAU); glow(g, '#ffffff', 18, () => fill(g, '#ffffff')); fist(g, 26, 52, 0.55, '#f4f4f8', '#1f3070'); fist(g, 26, 78, 0.55, '#f4f4f8', '#1f3070'); },
  E(g) { disc(g, '#ffd23a'); for (const [x, y, r] of [[96, 34, 13], [104, 66, 15], [88, 96, 12], [66, 52, 10], [62, 82, 9]]) { speedLines(g, x - 34, y, 26, 3, '#ffe27a99', 5, 2.5); g.beginPath(); g.arc(x, y, r, 0, TAU); glow(g, '#ffd23a', 14, () => fill(g, rgrad(g, x, y, 1, r, [[0, '#ffffff'], [0.6, '#fff2a0'], [1, '#ffb81a']]))); } fist(g, 28, 48, 0.6, '#f4f4f8', '#1f3070'); fist(g, 28, 82, 0.6, '#f4f4f8', '#1f3070'); },
  Z(g) { disc(g, '#ffd23a'); g.beginPath(); for (let i = 0; i < 28; i++) { const a = i * TAU / 28, r = i % 2 ? 26 : i % 4 ? 46 : 58; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); glow(g, '#ffffff', 16, () => fill(g, rgrad(g, 64, 64, 6, 58, [[0, '#ffffff'], [0.5, '#fff2a0'], [1, '#ffb81a']])));
    g.beginPath(); g.moveTo(64, 36); g.lineTo(73, 50); g.lineTo(70, 58); g.lineTo(92, 52); g.lineTo(90, 60); g.lineTo(74, 68); g.lineTo(76, 94); g.lineTo(66, 80); g.lineTo(62, 80); g.lineTo(52, 94); g.lineTo(54, 68); g.lineTo(38, 60); g.lineTo(36, 52); g.lineTo(58, 58); g.lineTo(55, 50); g.closePath(); fill(g, '#1f3070'); ink(g, 2.5); },
};
ART.gokublack = {
  Q(g) { disc(g, '#ff4aa8'); g.save(); g.translate(64, 64); g.rotate(-0.7); // bàn tay hoá lưỡi dao năng lượng
    g.beginPath(); g.moveTo(-8, -15); g.quadraticCurveTo(34, -17, 60, 2); g.quadraticCurveTo(30, 14, -8, 13); g.closePath(); glow(g, '#ff4aa8', 18, () => fill(g, grad(g, -8, 0, 60, 0, [[0, '#ff4aa8'], [0.6, '#ff9ad0'], [1, '#ffffff']]))); ink(g, 2.5);
    rrect(g, -50, -11, 30, 22, 6); fill(g, '#141418'); ink(g, 3); rrect(g, -24, -14, 26, 28, 9); fill(g, '#f0d0b8'); ink(g, 3); g.restore(); },
  E(g) { disc(g, '#ff4aa8'); // các phân thân hồng lao vào tâm
    for (let i = 0; i < 6; i++) { g.save(); g.translate(64, 64); g.rotate(i * TAU / 6); g.translate(0, -40); glow(g, '#ff4aa8', 10, () => { g.beginPath(); g.arc(0, -7, 6.5, 0, TAU); fill(g, '#ffd0f0'); g.beginPath(); g.moveTo(-10, 2); g.lineTo(10, 2); g.lineTo(3, 24); g.lineTo(-3, 24); g.closePath(); fill(g, '#ff6ab8'); }); g.restore(); }
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 6 : 16; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); glow(g, '#ffffff', 14, () => fill(g, '#ffffff')); },
  C(g) { disc(g, '#ff4aa8'); for (const [x, y, r] of [[24, 40, 0.3], [34, 88, -0.4], [62, 104, 0.2], [92, 92, 0.6], [108, 62, -0.2], [90, 28, 0.4], [52, 22, -0.3]]) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(0, -15); g.lineTo(5, -2); g.lineTo(2, 3); g.lineTo(0, 15); g.lineTo(-5, 2); g.lineTo(-2, -4); g.closePath(); glow(g, '#ff4aa8', 8, () => fill(g, '#140a14')); g.lineWidth = 2; g.strokeStyle = '#ff9ad0'; g.stroke(); g.restore(); } // 7 vết nứt
    g.save(); g.translate(60, 68); g.rotate(-0.5); g.beginPath(); g.moveTo(-6, 42); g.lineTo(2, -34); g.lineWidth = 6; g.strokeStyle = '#140a14'; g.stroke();
    g.beginPath(); g.moveTo(2, -36); g.quadraticCurveTo(38, -42, 48, 0); g.quadraticCurveTo(30, -26, 0, -22); g.closePath(); glow(g, '#ff4aa8', 14, () => fill(g, grad(g, 0, -36, 48, 0, [[0, '#ff4aa8'], [1, '#ffffff']]))); ink(g, 2.5); g.restore(); },
  Z(g) { disc(g, '#2aa8ff'); g.beginPath(); g.moveTo(64, 8); g.quadraticCurveTo(108, 50, 98, 112); g.lineTo(30, 112); g.quadraticCurveTo(20, 50, 64, 8); fill(g, '#2aa8ff66');
    g.beginPath(); g.moveTo(40, 78); for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI, r = i % 2 ? 27 : 50; g.lineTo(64 + Math.cos(a) * r * 0.75, 76 + Math.sin(a) * r * 1.15); } g.closePath(); glow(g, '#ff4a4a', 12, () => fill(g, '#e0203a')); ink(g, 3);
    g.beginPath(); g.arc(64, 84, 21, 0, TAU); fill(g, '#f0d0b8'); ink(g, 3); g.lineWidth = 3; g.strokeStyle = '#2a9aff'; g.beginPath(); g.moveTo(52, 86); g.lineTo(60, 84); g.moveTo(76, 86); g.lineTo(68, 84); g.stroke(); },
};
// Geto Suguru: rồng trắng · quả cầu chú linh tím đen · chú linh quấn thân · luồng năng lượng đen Uzumaki
const curseFace = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.ellipse(0, 0, 30, 26, 0, 0, TAU); fill(g, '#6a5a7a'); ink(g, 3);
  g.beginPath(); g.ellipse(0, 8, 20, 11, 0, 0, TAU); fill(g, '#2a0a14'); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-16 + i * 6.4, 0); g.lineTo(-13 + i * 6.4, 7); g.lineTo(-10 + i * 6.4, 0); fill(g, '#f0ead8'); g.beginPath(); g.moveTo(-14 + i * 6.4, 17); g.lineTo(-11 + i * 6.4, 10); g.lineTo(-8 + i * 6.4, 17); fill(g, '#f0ead8'); }
  for (const [ex, ey, r] of [[-12, -12, 5], [11, -13, 6], [0, -19, 4], [-21, -3, 3.5], [21, -4, 3.5]]) { g.beginPath(); g.arc(ex, ey, r, 0, TAU); glow(g, '#ffe25a', 6, () => fill(g, '#ffe25a')); g.beginPath(); g.arc(ex, ey, r * 0.4, 0, TAU); fill(g, '#100808'); }
  g.restore(); };
ART.geto = {
  Q(g) { disc(g, '#7a9ae0');
    g.beginPath(); g.moveTo(20, 100); g.bezierCurveTo(30, 60, 70, 110, 80, 66); g.lineWidth = 20; g.strokeStyle = '#b8cdf2'; g.stroke(); g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
    g.save(); g.translate(86, 52); g.rotate(-0.5); g.beginPath(); g.ellipse(0, 0, 22, 15, 0, 0, TAU); fill(g, '#ffffff'); ink(g, 3); g.beginPath(); g.moveTo(6, 6); g.lineTo(26, 14); g.lineTo(4, 14); fill(g, '#2a0a14');
    g.beginPath(); g.arc(4, -5, 4, 0, TAU); glow(g, '#ffe25a', 6, () => fill(g, '#ffe25a')); g.beginPath(); g.moveTo(-10, -12); g.lineTo(-20, -30); g.lineTo(-4, -14); fill(g, '#b8cdf2'); ink(g, 2); g.restore(); },
  E(g) { disc(g, '#9a4aff'); speedLines(g, 10, 64, 40, 6, '#b46aff99', 9, 4);
    g.beginPath(); g.arc(74, 64, 38, 0, TAU); glow(g, '#9a4aff', 16, () => fill(g, rgrad(g, 74, 64, 4, 38, [[0, '#0c0416'], [0.6, '#1c0838'], [0.85, '#5a1ea8'], [1, '#b46aff']]))); ink(g, 3);
    for (const [x, y, s] of [[62, 50, 0.52], [90, 58, 0.46], [72, 82, 0.5]]) curseFace(g, x, y, s); g.lineWidth = 4; g.strokeStyle = '#e4ccff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(74, 64, 34 - i * 3, i * 2.1, i * 2.1 + 1.2); g.stroke(); } },
  C(g) { disc(g, '#5a3a8a'); g.beginPath(); g.ellipse(64, 70, 22, 34, 0, 0, TAU); fill(g, '#262a48'); ink(g, 3); g.beginPath(); g.arc(64, 34, 12, 0, TAU); fill(g, '#f0d6c0'); ink(g, 3);
    g.beginPath(); g.ellipse(64, 66, 46, 16, 0, 0, TAU); g.lineWidth = 12; g.strokeStyle = '#6a5a7a'; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#140c1c'; g.stroke();
    for (const [ex, ey] of [[22, 64], [44, 80], [84, 80], [106, 64]]) { g.beginPath(); g.arc(ex, ey, 4.5, 0, TAU); glow(g, '#ffe25a', 6, () => fill(g, '#ffe25a')); } },
  Z(g) { disc(g, '#9a6aff');
    g.beginPath(); g.moveTo(40, 58); g.lineTo(126, 26); g.lineTo(126, 102); g.lineTo(40, 70); g.closePath(); glow(g, '#b46aff', 14, () => fill(g, '#7a34e0')); g.beginPath(); g.moveTo(40, 61); g.lineTo(126, 38); g.lineTo(126, 90); g.lineTo(40, 67); g.closePath(); fill(g, '#07020e');
    g.lineWidth = 3; g.strokeStyle = '#d8b4ff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(58 + i * 18, 56 - i * 6); g.quadraticCurveTo(72 + i * 18, 64, 62 + i * 18, 73 + i * 6); g.stroke(); }
    g.beginPath(); g.arc(38, 64, 25, 0, TAU); fill(g, rgrad(g, 38, 64, 3, 25, [[0, '#07020e'], [0.65, '#1c0838'], [1, '#8a3af0']])); ink(g, 3); curseFace(g, 38, 64, 0.55); },
};

// Broly: nắm đấm lao tới · Eraser Cannon trong lòng bàn tay · gầm lên toả khí bảo hộ · Legendary Super Saiyan tóc xanh lục mắt trắng
ART.broly = {
  Q(g) { disc(g, '#3aa84a'); speedLines(g, 14, 64, 34, 5, '#8aff6a99', 10, 4);
    star(g, 92, 62, 16, 34, 8, '#d8ffb0'); glow(g, '#5aff3a', 16, () => { g.beginPath(); g.arc(88, 62, 24, 0, TAU); fill(g, rgrad(g, 88, 62, 2, 24, [[0, '#ffffff'], [0.5, '#5aff3a'], [1, '#5aff3a00']])); });
    fist(g, 70, 64, 1.15, '#e2b088', '#18181e'); },
  E(g) { disc(g, '#2a7a30');
    g.beginPath(); g.arc(70, 56, 34, 0, TAU); glow(g, '#5aff3a', 22, () => fill(g, rgrad(g, 70, 56, 3, 34, [[0, '#ffffff'], [0.35, '#d8ffb0'], [0.7, '#3ad82a'], [1, '#1e6a1a']]))); ink(g, 3);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3; g.beginPath(); g.moveTo(70 + Math.cos(a) * 40, 56 + Math.sin(a) * 40); g.lineTo(70 + Math.cos(a) * 52, 56 + Math.sin(a) * 52); g.lineWidth = 3; g.strokeStyle = '#b8ff9a'; g.stroke(); }
    g.beginPath(); g.ellipse(46, 102, 22, 14, -0.5, 0, TAU); fill(g, '#e2b088'); ink(g, 3);
    g.beginPath(); g.ellipse(30, 112, 12, 9, -0.5, 0, TAU); fill(g, '#18181e'); ink(g, 2.5); },
  C(g) { disc(g, '#1e4a22');
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(64, 64, 26 + i * 12, 0, TAU); g.lineWidth = 4 - i; glow(g, '#5aff3a', 10, () => { g.strokeStyle = i ? '#8aff6a' + (i === 1 ? 'aa' : '66') : '#d8ffb0'; g.stroke(); }); }
    g.beginPath(); g.moveTo(64, 34); g.quadraticCurveTo(92, 38, 92, 50); g.quadraticCurveTo(92, 82, 64, 98); g.quadraticCurveTo(36, 82, 36, 50); g.quadraticCurveTo(36, 38, 64, 34); g.closePath();
    fill(g, grad(g, 40, 34, 90, 98, [[0, '#5ad84a'], [1, '#1e6a1a']])); ink(g, 3.5);
    g.beginPath(); g.arc(64, 62, 9, 0, TAU); glow(g, '#b8ffb0', 8, () => fill(g, '#9aff8a')); ink(g, 2.5); },
  Z(g) { disc(g, '#5aff3a');
    g.beginPath(); for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.02 + i / 14 * 0.96), r = i % 2 ? 34 : 56; g.lineTo(64 + Math.cos(a) * r, 74 + Math.sin(a) * r * 1.05); } g.closePath();
    glow(g, '#5aff3a', 14, () => fill(g, grad(g, 64, 16, 64, 74, [[0, '#e8ff9a'], [1, '#7ad82a']]))); ink(g, 3);
    g.beginPath(); g.ellipse(64, 84, 24, 27, 0, 0, TAU); fill(g, '#e2b088'); ink(g, 3);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 4, 76); g.lineTo(64 + s * 18, 72); g.lineTo(64 + s * 17, 80); g.lineTo(64 + s * 5, 81); g.closePath(); glow(g, '#d8ffb0', 8, () => fill(g, '#ffffff')); ink(g, 2); g.beginPath(); g.moveTo(64 + s * 3, 70); g.lineTo(64 + s * 20, 64); g.lineWidth = 3.5; g.strokeStyle = '#5a8a1a'; g.stroke(); }
    g.beginPath(); g.moveTo(52, 92); g.quadraticCurveTo(64, 88, 76, 92); g.quadraticCurveTo(72, 104, 64, 104); g.quadraticCurveTo(56, 104, 52, 92); g.closePath(); fill(g, '#4a0e10'); ink(g, 2);
    g.beginPath(); g.moveTo(54, 93); g.quadraticCurveTo(64, 90, 74, 93); g.lineTo(73, 96); g.quadraticCurveTo(64, 93, 55, 96); g.closePath(); fill(g, '#ffffff'); },
};
// Jiren: nắm đấm phóng luồng khí đỏ · chùm năng lượng đỏ từ lòng bàn tay · khiên khí tối thượng · đầu Jiren giữa loạt đấm
function jirenHead(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.ellipse(0, -2, 26, 30, 0, 0, TAU); fill(g, '#dcd6e0'); ink(g, 3);
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 3, 6); g.quadraticCurveTo(k * 12, -8, k * 22, -7); g.quadraticCurveTo(k * 18, 8, k * 3, 6); g.closePath(); fill(g, '#16111c'); g.beginPath(); g.arc(k * 11, 1, 2.6, 0, TAU); fill(g, '#ffffff'); }
  g.beginPath(); g.moveTo(-7, 20); g.quadraticCurveTo(0, 16, 7, 20); g.lineWidth = 2.5; g.strokeStyle = '#4a3a5a'; g.stroke(); g.restore();
}
ART.jiren = {
  Q(g) { disc(g, '#e01c28'); speedLines(g, 14, 64, 26, 5, '#ff7a5a99', 10, 4);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(82 + i * 13, 64, 8 + i * 3, 22 + i * 11, 0, -1.3, 1.3); g.lineWidth = 6 - i; glow(g, '#ff2a2a', 10, () => { g.strokeStyle = i % 2 ? '#ffd8d0' : '#ff5a4a'; g.stroke(); }); }
    fist(g, 54, 64, 1.15, '#eeeaf4', '#d01c28'); },
  E(g) { disc(g, '#a01018');
    g.beginPath(); g.moveTo(40, 58); g.lineTo(126, 22); g.lineTo(126, 106); g.lineTo(40, 72); g.closePath(); glow(g, '#ff2a2a', 18, () => fill(g, grad(g, 40, 64, 126, 64, [[0, '#ffd8d0'], [0.45, '#ff3a3a'], [1, '#8a0a14']])));
    g.beginPath(); g.moveTo(44, 62); g.lineTo(126, 50); g.lineTo(126, 78); g.lineTo(44, 68); g.closePath(); fill(g, '#ffffffcc');
    g.beginPath(); g.arc(38, 65, 22, 0, TAU); glow(g, '#ff2a2a', 16, () => fill(g, rgrad(g, 38, 65, 2, 22, [[0, '#ffffff'], [0.45, '#ff8a7a'], [1, '#c01020']]))); ink(g, 3); },
  C(g) { disc(g, '#5a0610');
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(64, 66, 30 + i * 11, 38 + i * 9, 0, 0, TAU); g.lineWidth = 4 - i; glow(g, '#ff2a2a', 12, () => { g.strokeStyle = i ? '#ff5a4a' + (i === 1 ? 'aa' : '66') : '#ffd8d0'; g.stroke(); }); }
    jirenHead(g, 64, 66, 0.95); },
  Z(g) { disc(g, '#ff2a2a'); star(g, 64, 64, 30, 60, 12, '#c0101c');
    jirenHead(g, 64, 50, 0.8);
    fist(g, 38, 96, 0.9, '#eeeaf4', '#d01c28', -0.5); g.save(); g.translate(90, 96); g.scale(-1, 1); fist(g, 0, 0, 0.9, '#eeeaf4', '#d01c28', -0.5); g.restore(); },
};
// Goku SSJ4: cú đấm rồng · Kamehameha đỏ · hào quang đỏ Saiyan · Khỉ Đột Khổng Lồ (kèm bộ chiêu Q / E / C dạng khỉ)
function dragonIconHead(g, x, y, s, c = ['#ffc020', '#f09a14', '#ffcc2a', '#fff2b0']) { // c: hào quang, đậm, chính, sáng
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-26, -10); g.quadraticCurveTo(-6, -30, 14, -16); g.lineTo(34, -8); g.lineTo(30, 2); g.lineTo(8, 4); g.lineTo(28, 14); g.lineTo(18, 22); g.quadraticCurveTo(-8, 26, -26, 10); g.closePath();
  glow(g, c[0], 12, () => fill(g, grad(g, -26, -20, 34, 22, [[0, c[1]], [0.6, c[2]], [1, c[3]]]))); ink(g, 3);
  for (const [a, b, c, d] of [[-14, -20, -34, -38], [-4, -23, -16, -44]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineWidth = 4; g.strokeStyle = '#fff2b0'; g.stroke(); }
  g.beginPath(); g.arc(0, -10, 4, 0, TAU); glow(g, '#ff2a1a', 6, () => fill(g, '#ff2a1a'));
  g.restore();
}
ART.gokussj4 = {
  Q(g) { disc(g, '#ffb020'); g.beginPath(); g.moveTo(8, 100); g.bezierCurveTo(24, 40, 50, 112, 70, 58); g.lineWidth = 15; g.lineCap = 'round'; glow(g, '#ffc020', 12, () => { g.strokeStyle = '#ffcc2a'; g.stroke(); });
    dragonIconHead(g, 84, 48, 1.05); fist(g, 38, 98, 0.85, '#f2c8a0', '#3a8ad8', -0.6); },
  E(g) { disc(g, '#c01810');
    g.beginPath(); g.moveTo(44, 56); g.lineTo(126, 24); g.lineTo(126, 104); g.lineTo(44, 74); g.closePath(); glow(g, '#ff2a1a', 18, () => fill(g, grad(g, 44, 64, 126, 64, [[0, '#ffe0d8'], [0.5, '#ff3020'], [1, '#7a0a08']])));
    g.beginPath(); g.moveTo(48, 62); g.lineTo(126, 52); g.lineTo(126, 76); g.lineTo(48, 68); g.closePath(); fill(g, '#ffffffcc');
    for (const [x, y] of [[34, 48], [34, 82]]) { g.beginPath(); g.ellipse(x, y, 16, 10, x < 0 ? 0 : (y < 64 ? 0.5 : -0.5), 0, TAU); fill(g, '#f2c8a0'); ink(g, 3); }
    g.beginPath(); g.arc(44, 65, 18, 0, TAU); glow(g, '#ff2a1a', 16, () => fill(g, rgrad(g, 44, 65, 2, 18, [[0, '#ffffff'], [0.5, '#ff7a5a'], [1, '#c01020']]))); },
  C(g) { disc(g, '#6a0a1a');
    g.beginPath(); g.moveTo(64, 6); g.bezierCurveTo(92, 34, 118, 56, 104, 92); g.quadraticCurveTo(84, 122, 64, 118); g.quadraticCurveTo(44, 122, 24, 92); g.bezierCurveTo(10, 56, 36, 34, 64, 6); g.closePath();
    glow(g, '#ff2a3a', 20, () => fill(g, grad(g, 64, 8, 64, 118, [[0, '#ff7a5a55'], [1, '#ff2a3acc']])));
    g.beginPath(); for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.9 + i / 10 * 1.2), r = i % 2 ? 26 : 42; g.lineTo(64 + Math.cos(a) * r, 70 + Math.sin(a) * r); } g.lineTo(84, 100); g.lineTo(44, 100); g.closePath(); fill(g, '#141218'); ink(g, 3);
    g.beginPath(); g.ellipse(64, 76, 17, 21, 0, 0, TAU); fill(g, '#f2c8a0'); ink(g, 2.5);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 3, 74); g.lineTo(64 + s * 15, 68); g.lineTo(64 + s * 13, 77); g.closePath(); fill(g, '#c4182e'); g.beginPath(); g.arc(64 + s * 8, 74, 2.2, 0, TAU); fill(g, '#ffd23a'); } },
  Z(g) { disc(g, '#e08a10'); star(g, 64, 64, 34, 62, 12, '#8a4a08'); apeIconHead(g, 64, 66, 1.12, 0.5); },
};
// đầu khỉ vàng khổng lồ; jaw 0..1: độ há miệng
function apeIconHead(g, x, y, s, jaw = 0.4) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); for (let i = 0; i <= 22; i++) { const a = Math.PI * (0.78 + i / 22 * 1.44), r = i % 2 ? 34 : 50; g.lineTo(Math.cos(a) * r, Math.sin(a) * r + 4); } g.lineTo(26, 44); g.lineTo(-26, 44); g.closePath(); glow(g, '#ffd23a', 12, () => fill(g, '#ffd638')); ink(g, 3); // bờm
  for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 33, 0, 8, 11, d * 0.3, 0, TAU); fill(g, '#d8a078'); ink(g, 3); }
  g.beginPath(); g.ellipse(0, 4, 30, 32, 0, 0, TAU); fill(g, '#eabb22'); ink(g, 3);
  g.beginPath(); g.ellipse(0, -2, 23, 14, 0, 0, TAU); fill(g, '#e2ac84');
  const m = 10 + jaw * 14; g.beginPath(); g.ellipse(0, 20, 24, 10 + m, 0, 0, TAU); fill(g, '#e2ac84'); ink(g, 3); // mõm
  g.beginPath(); g.ellipse(0, 24, 17, m * 0.8, 0, 0, TAU); fill(g, '#4a0610'); ink(g, 2.5); g.beginPath(); g.ellipse(0, 24 + m * 0.4, 10, m * 0.28, 0, 0, TAU); fill(g, '#d8485a');
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 13, 24 - m * 0.55); g.lineTo(d * 6, 24 - m * 0.7); g.lineTo(d * 9, 24 + m * 0.05); g.closePath(); fill(g, '#fffbe8'); g.beginPath(); g.moveTo(d * 12, 24 + m * 0.55); g.lineTo(d * 6, 24 + m * 0.7); g.lineTo(d * 8.5, 24 + m * 0.05); g.closePath(); fill(g, '#fffbe8'); }
  for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 4, 7, 2.6, 1.8, 0, 0, TAU); fill(g, '#3a1010'); g.beginPath(); g.moveTo(d * 4, -3); g.lineTo(d * 19, -10); g.lineTo(d * 17, 0); g.closePath(); glow(g, '#ff2a1a', 8, () => fill(g, '#ff3a2a')); g.beginPath(); g.moveTo(d * 2, -5); g.lineTo(d * 22, -15); g.lineWidth = 6; g.strokeStyle = '#4a0612'; g.stroke(); }
  g.restore();
}
// Thanos: đại đao thiên thạch (chuôi ở (x, y), quay rot, cỡ s) · nắm đấm đá · lõi sao
function obCleaver(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  rrect(g, -4, -4, 8, 34, 3); fill(g, '#8c3a26'); ink(g, 3);
  g.beginPath(); g.moveTo(-9, -4); g.lineTo(-19, -18); g.lineTo(-20, -52); g.lineTo(-16, -74); g.lineTo(4, -92); g.lineTo(13, -76); g.lineTo(18, -60); g.lineTo(12, -48); g.lineTo(18, -34); g.lineTo(11, -20); g.lineTo(11, -4); g.closePath(); fill(g, '#4a5262'); ink(g, 3.5);
  g.beginPath(); g.moveTo(-9, -5); g.lineTo(-19, -18); g.lineTo(-20, -52); g.lineTo(-16, -74); g.lineTo(3, -91); g.lineWidth = 3.5; glow(g, '#b06aff', 10, () => { g.strokeStyle = '#d0a8ff'; g.stroke(); });
  g.beginPath(); g.moveTo(-3, -12); g.lineTo(3, -28); g.lineTo(-6, -42); g.lineTo(2, -58); g.lineTo(-3, -74); g.lineWidth = 2.5; glow(g, '#b06aff', 8, () => { g.strokeStyle = '#b06aff'; g.stroke(); });
  g.restore();
}
function obCore(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); glow(g, '#ffa62a', 22, () => fill(g, rgrad(g, x, y, 1, r, [[0, '#ffffff'], [0.45, '#fff0b8'], [1, '#ff9a1a']]))); }
function obRocks(g, list) { for (const [x, y, r] of list) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + x, q = r * (i % 2 ? 0.82 : 1.08); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); fill(g, '#4a505e'); ink(g, 2.5); } }
ART.obrakhan = {
  Q(g) { disc(g, '#b06aff'); slash(g, 34, 64, 62, -1.05, 1.05, 26, '#b06aff'); slash(g, 22, 64, 46, -0.9, 0.9, 14, '#d0a8ff'); obCleaver(g, 30, 96, 0.72, 0.55); speedLines(g, 92, 64, 26, 3, '#e8d4ff', 16, 4); }, // sóng kiếm ngang
  E(g) { disc(g, '#b06aff'); cut(g, 14, 40, 78, 112, 9, '#b06aff'); cut(g, 78, 30, 14, 104, 9, '#d0a8ff'); obCleaver(g, 104, 44, 0.86, -2.55); g.beginPath(); for (const [a, l] of [[-2.6, 34], [-1.9, 26], [-1.2, 26], [-0.5, 32]]) { g.moveTo(74, 112); g.lineTo(74 + Math.cos(a) * l, 112 + Math.sin(a) * l * 0.6); } g.lineWidth = 4; glow(g, '#b06aff', 8, () => { g.strokeStyle = '#e8d4ff'; g.stroke(); }); }, // chém chéo + bổ đao
  C(g) { disc(g, '#b06aff'); g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(64 + Math.cos(i / 6 * TAU) * 50, 62 + Math.sin(i / 6 * TAU) * 50); g.closePath(); fill(g, '#b06aff33'); g.lineWidth = 5; glow(g, '#b06aff', 12, () => { g.strokeStyle = '#e8d4ff'; g.stroke(); }); obCleaver(g, 64, 100, 0.92, 0); star(g, 92, 38, 6, 17, 4, '#ffffff'); }, // dựng đao trước khiên lục giác
  Z(g) { disc(g, '#ffc02a'); const SC = ['#ffd23a', '#b04aff', '#3a8aff', '#ff2a3a', '#ff8a1a', '#3aff6a']; glow(g, '#ffc02a', 14, () => fist(g, 64, 70, 1.8, '#d9a63a', '#a87a1e', Math.PI * 1.5)); SC.forEach((c, i) => { g.beginPath(); g.arc(34 + i * 12, i === 0 || i === 5 ? 52 : 44, 6.5, 0, TAU); glow(g, c, 10, () => fill(g, c)); ink(g, 2); }); }, // Găng Tay Vô Cực với sáu viên đá
};
ART.obrakhancore = {
  Q(g) { disc(g, '#a22cff'); g.beginPath(); g.ellipse(64, 104, 54, 14, 0, 0, TAU); fill(g, '#24103a'); ink(g, 3); for (const a of [-2.8, -2.25, -0.9, -0.35]) { g.beginPath(); g.moveTo(64 + Math.cos(a) * 22, 100 + Math.sin(a) * 12); g.lineTo(64 + Math.cos(a) * 60, 100 + Math.sin(a) * 56); g.lineWidth = 5; glow(g, '#a22cff', 12, () => { g.strokeStyle = '#e6c0ff'; g.stroke(); }); } obRocks(g, [[20, 50, 8], [108, 48, 9]]); glow(g, '#a22cff', 20, () => fist(g, 62, 62, 1.6, '#d9a63a', '#a87a1e', Math.PI / 2)); obCore(g, 62, 86, 9); }, // nắm đấm đá nện đất đỏ
  E(g) { disc(g, '#2a7aff'); for (let i = 0; i < 5; i++) { g.beginPath(); for (let j = 0; j <= 14; j++) { const k = j / 14, a = i / 5 * TAU + k * 2.3, r = 56 * (1 - k) + 14 * k; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.lineWidth = 5; glow(g, '#2a7aff', 10, () => { g.strokeStyle = i % 2 ? '#a8d8ff' : '#4a9aff'; g.stroke(); }); } g.beginPath(); g.arc(64, 64, 19, 0, TAU); glow(g, '#5aa8ff', 18, () => fill(g, '#020614')); g.lineWidth = 3.5; g.strokeStyle = '#a8d8ff'; g.stroke(); obRocks(g, [[26, 38, 7], [100, 92, 8], [98, 30, 6]]); }, // hố không gian xoáy
  C(g) { disc(g, '#ffa62a'); for (const [r, w, c] of [[54, 5, '#ff7a1a'], [42, 6, '#ffa62a'], [30, 6, '#fff0b8']]) { g.beginPath(); g.ellipse(64, 70, r, r * 0.62, 0, 0, TAU); g.lineWidth = w; glow(g, c, 12, () => { g.strokeStyle = c; g.stroke(); }); } obRocks(g, [[18, 38, 8], [110, 42, 9], [32, 110, 8], [98, 108, 9]]); obCore(g, 64, 62, 17); }, // sóng hủy diệt lan vòng
  Z(g) { disc(g, '#b06aff'); obCleaver(g, 78, 104, 0.95, -0.45); g.beginPath(); g.arc(50, 62, 34, 2.2, 5.4); g.lineWidth = 7; glow(g, '#b06aff', 10, () => { g.strokeStyle = '#d0a8ff'; g.stroke(); }); g.beginPath(); g.moveTo(64, 22); g.lineTo(80, 40); g.lineTo(57, 45); g.closePath(); fill(g, '#d0a8ff'); }, // trở về, cầm lại đại đao
};
ART.gokuape = {
  Q(g) { disc(g, '#ffb81a'); // chưởng từ miệng
    apeIconHead(g, 40, 50, 0.82, 0.9);
    g.beginPath(); g.moveTo(40, 62); g.lineTo(124, 72); g.lineTo(104, 122); g.lineTo(36, 78); g.closePath(); glow(g, '#ffb020', 18, () => fill(g, grad(g, 40, 68, 116, 100, [[0, '#fffbe0'], [0.45, '#ffc020'], [1, '#c07008']])));
    g.beginPath(); g.moveTo(42, 67); g.lineTo(118, 86); g.lineTo(110, 104); g.lineTo(40, 74); g.closePath(); fill(g, '#ffffffcc');
    g.beginPath(); g.arc(41, 70, 12, 0, TAU); glow(g, '#ffb020', 14, () => fill(g, rgrad(g, 41, 70, 1, 12, [[0, '#ffffff'], [0.6, '#ffe06a'], [1, '#ff9d12']]))); },
  E(g) { disc(g, '#ffa81a'); // đấm sập đất
    g.beginPath(); g.ellipse(64, 102, 54, 15, 0, 0, TAU); fill(g, '#5a3a2a'); ink(g, 3);
    for (const a of [-2.7, -2.2, -0.95, -0.45]) { g.beginPath(); g.moveTo(64 + Math.cos(a) * 26, 98 + Math.sin(a) * 14); g.lineTo(64 + Math.cos(a) * 60, 98 + Math.sin(a) * 54); g.lineWidth = 5; glow(g, '#ffb020', 10, () => { g.strokeStyle = '#fff08a'; g.stroke(); }); }
    for (const [px, py, r] of [[18, 54, 7], [110, 50, 8], [30, 32, 5], [100, 26, 5]]) { rrect(g, px - r, py - r, r * 2, r * 2, 3); fill(g, '#8a6a50'); ink(g, 2.5); }
    fist(g, 60, 66, 1.5, '#eabb22', '#b07e14', Math.PI / 2); },
  C(g) { disc(g, '#8a4a08'); // gầm, hào quang vàng
    g.beginPath(); g.moveTo(64, 2); g.bezierCurveTo(94, 30, 124, 56, 108, 94); g.quadraticCurveTo(86, 126, 64, 120); g.quadraticCurveTo(42, 126, 20, 94); g.bezierCurveTo(4, 56, 34, 30, 64, 2); g.closePath(); glow(g, '#ffb020', 22, () => fill(g, grad(g, 64, 4, 64, 120, [[0, '#fff08a88'], [1, '#ffc020cc']])));
    apeIconHead(g, 64, 66, 0.95, 1);
    for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(64, 90, 40 + i * 12, d > 0 ? -0.35 : Math.PI - 0.35, d > 0 ? 0.35 : Math.PI + 0.35); g.lineWidth = 4; g.strokeStyle = '#fff6c0'; g.stroke(); } },
};
/* ---- Goku: đầu Goku (tóc theo màu dạng biến hình), chưởng xanh, Meteor Combination, Kaioken, Bản năng vô cực */
function gokuIconHead(g, x, y, s, hair = '#1d1b22', eye = '#1a1a22', long = false) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (long) { g.beginPath(); g.moveTo(-28, -16); g.lineTo(-44, 46); g.lineTo(-28, 30); g.lineTo(-20, 54); g.lineTo(-6, 32); g.lineTo(6, 56); g.lineTo(16, 32); g.lineTo(34, 48); g.lineTo(28, -16); g.closePath(); fill(g, hair); ink(g, 3); }
  g.beginPath(); g.ellipse(0, 10, 20, 24, 0, 0, TAU); fill(g, '#f2c8a0'); ink(g, 3);
  // tóc gai: chỏm lớn vút lên, gai xoè hai bên, mái rủ xuống trán
  g.beginPath();
  for (const [px, py] of [[-22, 14], [-40, 12], [-28, 0], [-46, -14], [-28, -16], [-38, -38], [-16, -28], [-14, -52], [2, -32], [18, -50], [18, -28], [40, -36], [28, -16], [46, -8], [28, 0], [40, 14], [22, 14], [18, -6], [10, 6], [6, -10], [-2, 8], [-8, -10], [-16, 4], [-18, -6]]) g.lineTo(px, py);
  g.closePath(); fill(g, hair); ink(g, 3);
  for (const k of [-1, 1]) {
    g.beginPath(); g.moveTo(k * 3, 13); g.lineTo(k * 15, 9); g.lineTo(k * 14, 16); g.lineTo(k * 4, 17); g.closePath(); fill(g, '#ffffff'); ink(g, 1.6);
    g.beginPath(); g.arc(k * 8, 13.6, 2.6, 0, TAU); fill(g, eye);
    g.beginPath(); g.moveTo(k * 2, 9); g.lineTo(k * 16, 4); g.lineWidth = 3; g.strokeStyle = '#140c1c'; g.stroke();
  }
  g.beginPath(); g.moveTo(-5, 27); g.lineTo(5, 27); g.lineWidth = 2; g.strokeStyle = '#140c1c'; g.stroke();
  g.restore();
}
ART.orangegi = {
  // Kamehameha: hai bàn tay ôm quả cầu khí xanh, chùm chưởng phóng sang phải
  Q(g) { disc(g, '#3ab8ff');
    g.beginPath(); g.moveTo(52, 52); g.lineTo(126, 28); g.lineTo(126, 100); g.lineTo(52, 76); g.closePath(); glow(g, '#5ad8ff', 18, () => fill(g, grad(g, 52, 64, 126, 64, [[0, '#ffffff'], [0.45, '#7ae0ff'], [1, '#1a5ab8']])));
    g.beginPath(); g.moveTo(56, 58); g.lineTo(126, 50); g.lineTo(126, 78); g.lineTo(56, 70); g.closePath(); fill(g, '#ffffffcc');
    for (const [y, r] of [[40, 0.6], [88, -0.6]]) { g.beginPath(); g.ellipse(36, y, 22, 11, r, 0, TAU); fill(g, '#f2c8a0'); ink(g, 3); g.beginPath(); g.ellipse(20, y < 64 ? y - 9 : y + 9, 9, 8, r, 0, TAU); fill(g, '#2a4ab8'); ink(g, 3); }
    g.beginPath(); g.arc(50, 64, 21, 0, TAU); glow(g, '#5ad8ff', 18, () => fill(g, rgrad(g, 50, 64, 2, 21, [[0, '#ffffff'], [0.5, '#a8ecff'], [1, '#1a8ae8']]))); ink(g, 2.5); },
  // Meteor Combination: Goku lao tới giữa loạt vệt sao băng, nắm đấm trước mặt loé sao va chạm
  E(g) { disc(g, '#ff8a2a');
    for (const [x, y, l, w] of [[4, 28, 62, 7], [0, 58, 50, 9], [8, 98, 56, 7]]) { g.beginPath(); g.moveTo(x, y - w * 0.2); g.lineTo(x + l, y - w); g.lineTo(x + l, y + w); g.closePath(); glow(g, '#5ad8ff', 10, () => fill(g, grad(g, x, y, x + l, y, [[0, '#5ad8ff00'], [1, '#d8f6ff']]))); }
    gokuIconHead(g, 52, 62, 0.92);
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 15 : 32; g.lineTo(96 + Math.cos(a) * r, 82 + Math.sin(a) * r); } g.closePath(); glow(g, '#5ad8ff', 16, () => fill(g, rgrad(g, 96, 82, 3, 32, [[0, '#ffffff'], [0.5, '#a8ecff'], [1, '#2a9af0']]))); ink(g, 2.5);
    g.beginPath(); g.ellipse(88, 84, 15, 13, 0, 0, TAU); fill(g, '#f2c8a0'); ink(g, 3);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(91, 77 + i * 6); g.lineTo(101, 77 + i * 6); g.lineWidth = 2; g.strokeStyle = '#140c1c'; g.stroke(); }
    g.beginPath(); g.ellipse(72, 90, 8, 12, 0.2, 0, TAU); fill(g, '#2a4ab8'); ink(g, 3); },
  // Kaioken: Goku trong lửa đỏ
  G(g) { disc(g, '#ff2a2a');
    g.beginPath(); g.moveTo(64, 4); g.lineTo(82, 30); g.lineTo(100, 18); g.lineTo(100, 48); g.lineTo(122, 56); g.lineTo(104, 76); g.lineTo(114, 104); g.lineTo(84, 104); g.lineTo(64, 124); g.lineTo(44, 104); g.lineTo(14, 104); g.lineTo(24, 76); g.lineTo(6, 56); g.lineTo(28, 48); g.lineTo(28, 18); g.lineTo(46, 30); g.closePath();
    glow(g, '#ff2a2a', 16, () => fill(g, rgrad(g, 64, 70, 10, 64, [[0, '#ffb0a0'], [0.55, '#ff3a2a'], [1, '#8a0a10']])));
    gokuIconHead(g, 64, 68, 0.95, '#2a0a10', '#ff2a2a');
    g.globalAlpha = 0.28; g.beginPath(); g.arc(64, 66, 46, 0, TAU); fill(g, '#ff2a2a'); g.globalAlpha = 1; },
  // Bản năng vô cực: Goku tóc bạc mắt bạc, hai dư ảnh mờ phía sau
  Z(g) { disc(g, '#9ac4ff');
    for (const [dx, a] of [[-30, 0.28], [-16, 0.5]]) { g.save(); g.globalAlpha = a; gokuIconHead(g, 68 + dx, 66, 1.0, '#8ab4ff', '#ffffff'); g.restore(); }
    glow(g, '#e4f0ff', 14, () => gokuIconHead(g, 74, 66, 1.05, '#e8eef8', '#7a9ad8'));
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(8, 40 + i * 26); g.lineTo(30, 40 + i * 26); g.lineWidth = 3; g.strokeStyle = '#ffffffaa'; g.stroke(); } },
};
// nút biến hình C của Goku: đầu Goku với màu tóc của dạng sắp biến (F = null: trở về dạng thường)
const formCache = new Map();
export function formIconHTML(F, cls = 'wic sic') {
  const key = F ? F.name : 'base';
  if (!formCache.has(key)) {
    const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
    const col = F ? F.aura : '#c8c8d0', long = !!F && F.style === 'ss3';
    disc(g, col); if (F) star(g, 64, 66, 40, 60, 14, col + '88');
    gokuIconHead(g, 64, long ? 60 : 70, long ? 0.95 : 1.08, F ? F.hair || '#1d1b22' : '#1d1b22', F ? F.eye || '#1a1a22' : '#1a1a22', long);
    formCache.set(key, c.toDataURL('image/png'));
  }
  return `<img class="${cls}" src="${formCache.get(key)}" alt="">`;
}
/* ------------------------------------------------------------ tra cứu */
let byK = null;
const cache = new Map();
// Zoro: đầu hổ kiếm khí xanh và ba vết vuốt · Enma chém ngang ra lưỡi kiếm khí đen tím · Haki đen bọc kiếm có sét đỏ · ba kiếm chéo và nhát chém chữ thập
function tigerFace(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const half = [[0, -0.95], [0.32, -0.85], [0.55, -0.62], [0.78, -0.5], [1.0, -0.22], [0.9, -0.12], [1.06, 0.08], [0.88, 0.18], [0.9, 0.45], [0.78, 0.62], [0.84, 1.0], [0.5, 0.82], [0.25, 0.86], [0, 0.84]];
  g.beginPath(); half.forEach(([px, py], i) => (i ? g.lineTo(px * 30, -py * 30) : g.moveTo(px * 30, -py * 30))); half.slice().reverse().forEach(([px, py]) => g.lineTo(-px * 30, -py * 30)); g.closePath();
  glow(g, '#3affa0', 14, () => fill(g, grad(g, 0, -30, 0, 30, [[0, '#9affc8'], [1, '#18b060']]))); ink(g, 3);
  const tri = (pts, c) => { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px * 30, -py * 30) : g.moveTo(px * 30, -py * 30))); g.closePath(); fill(g, c); };
  for (const k of [-1, 1]) { tri([[0.18 * k, 0.8], [0.32 * k, 0.78], [0.24 * k, 0.55]], '#06301a'); tri([[1.02 * k, 0.02], [0.98 * k, 0.12], [0.6 * k, 0.04]], '#06301a'); tri([[0.94 * k, -0.28], [0.9 * k, -0.16], [0.56 * k, -0.2]], '#06301a'); tri([[0.14 * k, 0.3], [0.34 * k, 0.43], [0.56 * k, 0.36], [0.38 * k, 0.24]], '#fff6a0'); }
  tri([[-0.08, 0.8], [0.08, 0.8], [0, 0.5]], '#06301a'); tri([[-0.13, 0.04], [0.13, 0.04], [0, -0.12]], '#04140c'); tri([[-0.36, -0.28], [0.36, -0.28], [0.22, -0.7], [-0.22, -0.7]], '#04140c');
  for (const k of [-1, 1]) { tri([[0.3 * k, -0.28], [0.17 * k, -0.28], [0.24 * k, -0.54]], '#ffffff'); tri([[0.2 * k, -0.7], [0.08 * k, -0.7], [0.14 * k, -0.48]], '#ffffff'); }
  g.restore();
}
ART.threeblade = {
  Q(g) { disc(g, '#18a060'); for (const o of [-18, 0, 18]) cut(g, 18, 40 + o, 70, 22 + o, 7, o ? '#3affa0' : '#eafff2'); tigerFace(g, 80, 74, 1.05); },
  E(g) { disc(g, '#6a1aa0');
    g.beginPath(); g.ellipse(70, 64, 46, 50, 0, -1.25, 1.25); g.ellipse(52, 64, 34, 40, 0, 1.2, -1.2, true); g.closePath(); glow(g, '#a02aff', 18, () => fill(g, grad(g, 40, 64, 116, 64, [[0, '#1a0a24'], [0.6, '#3a0a5a'], [1, '#c070ff']]))); ink(g, 3);
    bolt(g, 92, 22, 104, 56, '#ff2a3a', 3, 4, 5); bolt(g, 100, 76, 90, 108, '#ff2a3a', 3, 4, 5);
    katana(g, 14, 92, 76, 58, '#d8b8ff', '#3a1a4a', '#d9b452', 7); },
  C(g) { disc(g, '#2a0a3a');
    g.beginPath(); g.ellipse(64, 66, 30, 44, 0, 0, TAU); glow(g, '#a02aff', 18, () => fill(g, rgrad(g, 64, 66, 6, 44, [[0, '#5a1a8a'], [0.7, '#24082e'], [1, '#a02aff']]))); ink(g, 3);
    katana(g, 64, 108, 64, 24, '#d8b8ff', '#3a1a4a', '#d9b452', 8);
    bolt(g, 30, 30, 42, 64, '#ff2a3a', 3, 4, 5); bolt(g, 98, 40, 88, 80, '#ff2a3a', 3, 4, 5); bolt(g, 40, 100, 30, 76, '#ff5a6a', 2.5, 3, 4); },
  Z(g) { disc(g, '#a02aff');
    cut(g, 16, 20, 112, 108, 9, '#e0b8ff'); cut(g, 112, 20, 16, 108, 9, '#e0b8ff');
    katana(g, 30, 100, 98, 30, '#e8eef8', '#2a2230', '#d9b452', 6); katana(g, 98, 100, 30, 30, '#e8eef8', '#2a2230', '#d9b452', 6); katana(g, 18, 70, 110, 70, '#d8b8ff', '#3a1a4a', '#d9b452', 7);
    bolt(g, 64, 14, 70, 44, '#ff2a3a', 3, 4, 5); },
};
// Luffy: tay cao su phóng nắm đấm khổng lồ · nắm đấm Haki đen sét đỏ giáng xuống đất · nắm đấm trắng Gear 5 nổ sao
ART.strawhat = {
  Q(g) { disc(g, '#e0402a'); speedLines(g, 10, 64, 40, 5, '#ffd0a099', 9, 4);
    g.beginPath(); g.moveTo(8, 70); g.quadraticCurveTo(36, 58, 58, 64); g.lineWidth = 11; g.strokeStyle = '#140c1c'; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#f8cfa8'; g.stroke();
    glow(g, '#ffffff', 12, () => fist(g, 84, 62, 1.55, '#f8cfa8', '#d8302a')); },
  E(g) { disc(g, '#8a1018');
    g.beginPath(); g.ellipse(64, 112, 52, 9, 0, 0, TAU); fill(g, '#6a4a3a'); for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; g.beginPath(); g.moveTo(64, 110); g.lineTo(64 + Math.cos(a) * 54, 112 + Math.sin(a) * 10); g.lineWidth = 2.5; g.strokeStyle = '#ff5a5a'; g.stroke(); }
    glow(g, '#ff2a3a', 16, () => fist(g, 64, 58, 1.75, '#24121a', '#d8302a', Math.PI / 2));
    bolt(g, 22, 22, 36, 60, '#ff2a3a', 3, 4, 5); bolt(g, 106, 26, 94, 66, '#ff2a3a', 3, 4, 5); },
  Z(g) { disc(g, '#f4f4f0');
    star(g, 88, 60, 18, 44, 8, '#ffffff'); glow(g, '#ffffff', 18, () => { g.beginPath(); g.arc(88, 60, 26, 0, TAU); fill(g, rgrad(g, 88, 60, 2, 26, [[0, '#ffffff'], [0.6, '#fff4e0'], [1, '#ffffff00']])); });
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.lineTo(30 + Math.cos(a) * (14 + (i % 2) * 6), 92 + Math.sin(a) * (10 + (i % 2) * 4)); } g.closePath(); fill(g, '#ffffff'); ink(g, 2.5);
    fist(g, 62, 62, 1.45, '#ffffff', '#b79ae0'); bolt(g, 44, 34, 60, 50, '#ff2a3a', 3, 4, 4); bolt(g, 50, 92, 72, 80, '#2a0a1a', 3, 4, 4); },
};
// Sanji: chân đá xoay lửa xanh · trồng chuối xoay hai chân thành lốc lửa · bước chân trên không · chân lửa xanh trắng giữa chuỗi đá
// quạ đen dang cánh bay, đầu nghiêng sang phải
function crowFly(g, x, y, s, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 5, -12); g.quadraticCurveTo(k * 22, -30, k * 48, -18); for (let i = 0; i < 5; i++) { g.lineTo(k * (54 - i * 9), 4 + i * 4); g.lineTo(k * (44 - i * 8), -2 + i * 3); } g.lineTo(k * 6, 12); g.closePath(); fill(g, '#15161f'); g.lineWidth = 2.5; g.strokeStyle = '#5a2030'; g.stroke(); }
  g.beginPath(); g.moveTo(-6, 14); g.lineTo(-11, 38); g.lineTo(0, 33); g.lineTo(11, 38); g.lineTo(6, 14); g.closePath(); fill(g, '#0e0f16'); // đuôi
  g.beginPath(); g.ellipse(0, 2, 9, 19, 0, 0, TAU); fill(g, '#1c1e2a'); g.beginPath(); g.arc(0, -19, 8.5, 0, TAU); fill(g, '#1c1e2a'); g.beginPath(); g.moveTo(3, -26); g.quadraticCurveTo(16, -26, 25, -17); g.lineTo(5, -14); g.closePath(); fill(g, '#5a5e70'); // thân, đầu, mỏ
  g.beginPath(); g.arc(2.5, -21, 2.6, 0, TAU); glow(g, '#ff2028', 6, () => fill(g, '#ff2028')); g.restore();
}
// thân rồng cuộn sau đầu: màu đậm, màu chính, màu sáng; có thêm hai màu cuối thì nửa sau hoá lửa
function swirlBody(g, deep, c, hi, c2, hi2) {
  const path = (a, b) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = a + (b - a) * i / 40, w = 0.6 + t * 4.6, r = 47 - t * 14; g[i ? 'lineTo' : 'moveTo'](60 + Math.cos(w) * r, 68 + Math.sin(w) * r); } };
  for (const [w, k] of [[24, 0], [18, 1], [6, 2]]) { path(0, 1); g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = [deep, c, hi][k]; glow(g, c, k === 1 ? 10 : 0, () => g.stroke()); if (c2) { path(0.55, 1); g.lineWidth = w; g.strokeStyle = ['#8a1a10', c2, hi2][k]; g.stroke(); } }
}
function flameTip(g, x, y, r) { for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; g.beginPath(); g.moveTo(x - 6, y - 8 + i * 4); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x - 6, y + i * 4); g.closePath(); fill(g, i % 2 ? '#ffd24a' : '#ff6a1a'); } }
function kamuiIcon(g) {
  for (let i = 0; i < 9; i++) { const a0 = i / 9 * TAU; g.beginPath(); for (const s of [0, 1]) for (let j = 0; j <= 20; j++) { const k = (s ? 20 - j : j) / 20, r = 8 + 48 * (1 - k), a = a0 + k * 4 + s * (1 - k) * 0.42; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); fill(g, ['#1a1238', '#6a5ae0', '#cdd4ff'][i % 3]); }
  g.beginPath(); g.arc(64, 64, 17, 0, TAU); glow(g, '#ff2028', 14, () => fill(g, '#c8141e')); ink(g, 3); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - Math.PI / 2; g.beginPath(); g.moveTo(64 + Math.cos(a - 0.5) * 5, 64 + Math.sin(a - 0.5) * 5); g.quadraticCurveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14, 64 + Math.cos(a + 0.9) * 16, 64 + Math.sin(a + 0.9) * 16); g.quadraticCurveTo(64 + Math.cos(a + 0.6) * 8, 64 + Math.sin(a + 0.6) * 8, 64 + Math.cos(a + 1) * 4, 64 + Math.sin(a + 1) * 4); g.closePath(); fill(g, '#0a0508'); } // Mangekyou
}
function sjLeg(g, x, y, s, rot, c = '#1b1b24') {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  rrect(g, -8, -40, 16, 44, 6); fill(g, c); ink(g, 3);                               // ống quần
  g.beginPath(); g.moveTo(-9, 2); g.lineTo(9, 2); g.lineTo(24, 12); g.quadraticCurveTo(26, 20, 16, 20); g.lineTo(-9, 18); g.closePath(); fill(g, '#2a1a14'); ink(g, 3); // giày da
  g.restore();
}
function blueFire(g, x, y, r) { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32, h = r * (0.8 + (i % 2) * 0.5); g.beginPath(); g.moveTo(x + Math.cos(a + 1.57) * r * 0.25, y); g.quadraticCurveTo(x + Math.cos(a) * h * 0.6, y + Math.sin(a) * h * 0.6, x + Math.cos(a) * h, y + Math.sin(a) * h); g.quadraticCurveTo(x, y - r * 0.2, x - Math.cos(a + 1.57) * r * 0.25, y); glow(g, '#4ab0ff', 10, () => fill(g, i % 2 ? '#9ad8ff' : '#4ab0ff')); } }
ART.cook = {
  Q(g) { disc(g, '#1a6ad8'); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(64, 70, 26 + i * 10, -2.6 + i * 0.3, 0.2 + i * 0.3); g.lineWidth = 6 - i * 1.5; glow(g, '#4ab0ff', 10, () => { g.strokeStyle = i ? '#9ad8ff' : '#e8f6ff'; g.stroke(); }); }
    blueFire(g, 86, 46, 16); sjLeg(g, 60, 74, 1.1, -2.2); },
  E(g) { disc(g, '#12468a'); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(64, 104 - i * 24, 20 + i * 11, 6 + i * 2.5, 0, i * 0.7, i * 0.7 + 4.9); glow(g, '#4ab0ff', 12, () => { g.strokeStyle = i % 2 ? '#e8f6ff' : '#4ab0ff'; g.lineWidth = 5; g.stroke(); }); }
    blueFire(g, 34, 44, 12); blueFire(g, 94, 44, 12); sjLeg(g, 40, 58, 0.95, 2.35); sjLeg(g, 88, 58, 0.95, -2.35); },
  C(g) { disc(g, '#2a7ad8'); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(40 + i * 24, 104 - i * 26, 14, 5, 0, 0, TAU); glow(g, '#4ab0ff', 12, () => { g.strokeStyle = '#9ad8ff'; g.lineWidth = 3; g.stroke(); }); }
    blueFire(g, 82, 52, 14); sjLeg(g, 76, 40, 1.0, 0.25); },
  Z(g) { disc(g, '#7ad8ff'); star(g, 64, 64, 22, 52, 10, '#e8f6ff'); blueFire(g, 64, 100, 30); sjLeg(g, 52, 70, 1.15, -1.0); sjLeg(g, 82, 70, 1.0, 1.1); },
};
function index() {
  byK = new Map();
  for (const id in ART) { const B = S.SPECIALS[id]; if (!B) continue; for (const [slot, K] of [['Q', B], ['E', B.r], ['C', B.kc], ['Z', B.z], ['G', B.g]]) if (K && ART[id][slot]) byK.set(K, id + '.' + slot); }
}
export function skillIcon(K) {
  if (!K) return null;
  if (!byK) index();
  const key = byK.get(K); if (!key) return null;
  if (cache.has(key)) return cache.get(key);
  const [id, slot] = key.split('.'), c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  try { ART[id][slot](g); } catch (e) { cache.set(key, null); return null; }
  const url = c.toDataURL('image/png'); cache.set(key, url); return url;
}
// ảnh nếu có icon vẽ riêng, không thì emoji như cũ
export function skillIconHTML(K, cls = 'wic sic') {
  const u = skillIcon(K);
  return u ? `<img class="${cls}" src="${u}" alt="${(K.icon || '').replace(/"/g, '')}">` : (K && K.icon) || '';
}
