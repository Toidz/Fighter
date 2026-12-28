// Icon chiêu vẽ riêng bằng canvas cho nhóm nhân vật mới (Quan Vũ, Ichigo, Saitama, Deku, Jotaro, Viego, Sung Jin-Woo, Chainsaw Man, Baki, Râu Trắng, Sukuna, Megumi, Geto, Black Goku).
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
  quanvu: {
    Q(g) { disc(g, '#2fbf7a'); slash(g, 64, 64, 44, -2.6, 1.2, 16, '#3ae0a0', '#eafff4'); katana(g, 26, 104, 104, 26, '#dfe8f0', '#7a1a10', '#d9b452', 9); g.beginPath(); g.moveTo(94, 30); g.quadraticCurveTo(112, 34, 104, 48); g.quadraticCurveTo(98, 38, 90, 40); g.closePath(); fill(g, '#e8eef8'); ink(g, 2.5); },
    E(g) { disc(g, '#ff5a3a'); speedLines(g, 44, 70, 34, 5, '#ffd0b8', 10, 3); horseHead(g, 70, 64, 1.1, '#b8281a', '#17141a'); },
    C(g) { disc(g, '#ff7a4a'); g.beginPath(); g.arc(64, 60, 32, Math.PI * 0.85, Math.PI * 2.15); g.lineWidth = 16; g.strokeStyle = '#d9b452'; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#140c1c'; g.beginPath(); g.arc(64, 60, 40, Math.PI * 0.85, Math.PI * 2.15); g.stroke(); g.beginPath(); g.arc(64, 60, 24, Math.PI * 0.85, Math.PI * 2.15); g.stroke(); for (let i = 0; i < 5; i++) { const a = Math.PI * (0.95 + i * 0.27); g.beginPath(); g.arc(64 + Math.cos(a) * 32, 60 + Math.sin(a) * 32, 3, 0, TAU); fill(g, '#7a5a1a'); } horseHead(g, 66, 70, 0.62, '#b8281a', '#17141a'); },
    Z(g) { disc(g, '#3ae0a0'); for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, x = 64 + Math.cos(a + 1.6) * 6 * (i - 2); cut(g, x - 30 + i * 4, 22 + i * 3, x + 30 - i * 4, 106 - i * 3, 7, i % 2 ? '#eafff4' : '#3ae0a0'); } word(g, '五', 98, 100, 28, '#ffd24a'); },
  },
  ichigo: {
    Q(g) { disc(g, '#5ad0ff'); slash(g, 52, 64, 48, -1.25, 1.25, 26, '#5ad0ff', '#ffffff'); g.beginPath(); g.arc(46, 64, 36, -1.0, 1.0); g.lineWidth = 5; g.strokeStyle = '#140c1c'; g.stroke(); },
    E(g) { disc(g, '#ff2a3a'); glow(g, '#ff2a3a', 16, () => katana(g, 30, 102, 100, 26, '#17141a', '#2a2230', '#2a2230', 9)); g.beginPath(); g.arc(46, 85, 9, 0, TAU); g.lineWidth = 4; g.strokeStyle = '#c8c8d0'; g.stroke(); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(30 - i * 3, 104 + i * 3, 3, 0, TAU); g.lineWidth = 2; g.strokeStyle = '#c8c8d0'; g.stroke(); } },
    C(g) { // Shunpo: dư ảnh bóng người áo đen lướt vút, tóc cam
      disc(g, '#bfe6ff'); speedLines(g, 70, 70, 50, 5, '#ffffffaa', 9, 2.5);
      for (const [x, a] of [[34, 0.25], [56, 0.5], [82, 1]]) { g.save(); g.globalAlpha = a; g.translate(x, 64);
        g.beginPath(); g.moveTo(-12, -14); g.lineTo(12, -14); g.lineTo(18, 34); g.lineTo(-18, 34); g.closePath(); fill(g, '#17161d'); ink(g, 2.5);
        g.beginPath(); g.moveTo(-5, -14); g.lineTo(0, 0); g.lineTo(5, -14); g.lineWidth = 3; g.strokeStyle = '#f2efe6'; g.stroke();
        g.beginPath(); g.arc(0, -24, 10, 0, TAU); fill(g, '#f0c8a0'); ink(g, 2.5);
        for (let i = 0; i < 5; i++) { const b = -2.6 + i * 0.5; g.beginPath(); g.moveTo(Math.cos(b) * 8, -24 + Math.sin(b) * 8); g.lineTo(Math.cos(b) * 16, -26 + Math.sin(b) * 15); g.lineTo(Math.cos(b + 0.35) * 8, -24 + Math.sin(b + 0.35) * 8); g.closePath(); fill(g, '#f08a2a'); }
        g.restore(); } },
    Z(g) { disc(g, '#ff4a5a'); g.beginPath(); g.moveTo(64, 18); g.quadraticCurveTo(100, 20, 98, 62); g.quadraticCurveTo(96, 96, 64, 108); g.quadraticCurveTo(32, 96, 30, 62); g.quadraticCurveTo(28, 20, 64, 18); fill(g, '#f4f1ea'); ink(g, 3.5);
      for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(64 + sx * 15, 58, 10, 7, sx * 0.25, 0, TAU); fill(g, '#0a0608'); g.beginPath(); g.arc(64 + sx * 15, 58, 2.5, 0, TAU); fill(g, '#ffd21a'); }
      for (const [x0, y0, x1, y1] of [[78, 22, 82, 46], [90, 30, 92, 70], [96, 52, 92, 84]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = 6; g.strokeStyle = '#c8141e'; g.stroke(); }
      g.beginPath(); g.moveTo(46, 86); g.lineTo(82, 86); g.lineWidth = 3; g.strokeStyle = '#0a0608'; g.stroke(); for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(48 + i * 5.5, 80); g.lineTo(48 + i * 5.5, 92); g.lineWidth = 2; g.stroke(); } },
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
    E(g) { disc(g, '#c8a0ff'); for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = 0.25 + i * 0.25; g.beginPath(); g.ellipse(36 + i * 18, 64, 12, 28, 0, 0, TAU); fill(g, '#b48aff'); g.restore(); } speedLines(g, 60, 64, 40, 5, '#ffffffcc', 9, 3); fist(g, 92, 64, 0.95, '#2e2838', '#ffd24a'); },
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
ART.jinwoo = {
  Q(g) { disc(g, JWB);
    g.save(); g.globalAlpha = 0.35; g.beginPath(); g.ellipse(36, 70, 13, 26, 0, 0, TAU); fill(g, JWD); g.beginPath(); g.arc(36, 38, 10, 0, TAU); fill(g, JWD); g.restore(); // dư ảnh mờ chỗ cũ
    smoke(g, 36, 92, 16, 6, '#0c0a1ecc'); smoke(g, 88, 94, 14, 6, '#0c0a1ecc');
    g.beginPath(); g.ellipse(88, 70, 13, 26, 0, 0, TAU); fill(g, JWD); g.beginPath(); g.arc(88, 38, 11, 0, TAU); fill(g, JWD);
    glow(g, '#9ad8ff', 10, () => { g.beginPath(); g.ellipse(92, 37, 4, 2, 0, 0, TAU); fill(g, '#cfeeff'); });
    speedLines(g, 70, 64, 22, 3, '#8aa8ffaa', 10, 2.5);
    cut(g, 70, 20, 118, 88, 8, JWR); cut(g, 118, 26, 72, 92, 6, JWB); },
  E(g) { disc(g, '#3a5aff');
    for (let i = 0; i < 5; i++) { const y = 26 + i * 18, x = 14 + (i % 2) * 10; speedLines(g, x + 16, y + 10, 16, 1, '#8aa8ff88', 0, 2); shadowBlade(g, x + 18, y + 14, x + 70, y - 2, 7); }
    glow(g, JWB, 12, () => { g.beginPath(); g.arc(106, 54, 12, 0, TAU); g.lineWidth = 3; g.strokeStyle = '#bfd0ff'; g.stroke(); g.beginPath(); g.arc(106, 54, 4, 0, TAU); fill(g, '#ffffff'); }); },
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

// Baki · Râu Trắng · Sukuna · Megumi
const crackAir = (g, x, y, r, c) => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; g.beginPath(); g.moveTo(x, y); let px = x, py = y; for (let k = 1; k <= 3; k++) { px = x + Math.cos(a + (k % 2 ? 0.2 : -0.2)) * r * k / 3; py = y + Math.sin(a + (k % 2 ? 0.2 : -0.2)) * r * k / 3; g.lineTo(px, py); } glow(g, c, 8, () => { g.lineWidth = 2.5; g.strokeStyle = '#ffffff'; g.stroke(); }); } };
ART.baki = {
  Q(g) { disc(g, '#ff8a3a'); for (let i = 0; i < 4; i++) { g.save(); g.globalAlpha = 0.35 + i * 0.2; fist(g, 34 + i * 14, 44 + (i % 2) * 34, 0.62, '#d8986a', '#f4f0e6'); g.restore(); } star(g, 104, 62, 6, 18, 8, '#ffe0a0'); },
  E(g) { disc(g, '#ffd23a'); g.beginPath(); g.arc(64, 70, 42, Math.PI * 1.05, Math.PI * 2.1); glow(g, '#ffd23a', 14, () => { g.lineWidth = 10; g.strokeStyle = '#fff2b0'; g.stroke(); });
    g.save(); g.translate(64, 70); g.rotate(-0.6); rrect(g, -8, -50, 20, 46, 9); fill(g, '#d8986a'); ink(g, 3); rrect(g, -10, -60, 24, 16, 7); fill(g, '#d8986a'); ink(g, 3); rrect(g, -8, -12, 20, 10, 3); fill(g, '#f4f0e6'); ink(g, 2); g.restore(); bolt(g, 96, 22, 112, 56, '#ffd23a', 3, 4, 5); },
  C(g) { disc(g, '#ffe0a0'); g.beginPath(); g.arc(64, 64, 38, 0, TAU); g.lineWidth = 5; g.strokeStyle = '#ffe0a0'; glow(g, '#ffe0a0', 12, () => g.stroke()); fist(g, 50, 58, 0.7, '#d8986a', '#f4f0e6', -0.4); g.save(); g.translate(86, 70); g.scale(-1, 1); fist(g, 0, 0, 0.6, '#d8986a', '#f4f0e6', -0.4); g.restore();
    g.beginPath(); g.moveTo(96, 24); g.quadraticCurveTo(118, 40, 104, 60); g.lineWidth = 4; g.strokeStyle = '#ff7a2a'; g.stroke(); g.beginPath(); g.moveTo(104, 60); g.lineTo(96, 52); g.lineTo(110, 50); g.closePath(); fill(g, '#ff7a2a'); },
  Z(g) { disc(g, '#ff2a1a'); g.beginPath(); g.ellipse(64, 66, 40, 46, 0, 0, TAU); fill(g, '#c0825a'); ink(g, 3);
    g.strokeStyle = '#5a0806'; g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 8, 48); g.quadraticCurveTo(64 + s * 24, 36, 64 + s * 36, 50); g.stroke(); g.beginPath(); g.ellipse(64 + s * 18, 56, 8, 5, s * 0.3, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(40, 86); g.quadraticCurveTo(64, 72, 88, 86); g.quadraticCurveTo(64, 104, 40, 86); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(48 + i * 10, 84); g.lineTo(52 + i * 10, 94); g.stroke(); } },
};
ART.whitebeard = {
  Q(g) { disc(g, '#8ac8ff'); crackAir(g, 84, 58, 40, '#cfe8ff'); g.beginPath(); g.arc(84, 58, 14, 0, TAU); glow(g, '#ffffff', 16, () => fill(g, '#ffffff')); fist(g, 50, 62, 0.85, '#d8a078', '#d8a078'); },
  E(g) { disc(g, '#cfe8ff'); g.beginPath(); g.moveTo(52, 10); g.lineTo(76, 10); g.lineTo(82, 50); g.lineTo(46, 50); g.closePath(); fill(g, '#ffffff66'); g.beginPath(); g.ellipse(64, 92, 52, 14, 0, 0, TAU); fill(g, '#5a4a3a');
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(64, 92); g.lineTo(64 + Math.cos(a) * 30, 92 + Math.sin(a) * 9); g.lineTo(64 + Math.cos(a) * 48, 92 + Math.sin(a) * 13); g.lineWidth = 3; g.strokeStyle = '#ffffff'; glow(g, '#cfe8ff', 8, () => g.stroke()); }
    fist(g, 64, 54, 0.85, '#d8a078', '#d8a078', Math.PI / 2); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(30 + i * 17, 74 - (i % 2) * 10, 4, 0, TAU); fill(g, '#8a7a6a'); } },
  C(g) { disc(g, '#cfe8ff'); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(64, 64, 22 + i * 13, 0, TAU); g.lineWidth = 4 - i; g.strokeStyle = '#ffffff' + ['ff', 'aa', '66'][i]; glow(g, '#cfe8ff', 10, () => g.stroke()); } crackAir(g, 64, 64, 34, '#cfe8ff'); g.beginPath(); g.arc(64, 64, 12, 0, TAU); fill(g, '#d8a078'); ink(g, 3); },
  Z(g) { disc(g, '#6ab0ff'); g.beginPath(); g.moveTo(14, 98); for (let x = 14; x <= 114; x += 10) g.quadraticCurveTo(x + 5, 70 + Math.sin(x) * 8, x + 10, 98); g.lineTo(114, 112); g.lineTo(14, 112); g.closePath(); fill(g, '#cfe8ff');
    crackAir(g, 64, 40, 44, '#cfe8ff'); g.save(); g.translate(64, 52); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 18, 0, 22, 6, s * -0.5, s > 0 ? Math.PI : 0, s > 0 ? TAU : Math.PI); g.lineWidth = 6; g.strokeStyle = '#f2f0e8'; g.stroke(); } g.restore(); },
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
ART.megumi = {
  Q(g) { disc(g, '#6a8aff'); g.beginPath(); g.ellipse(64, 100, 46, 10, 0, 0, TAU); fill(g, '#0a0a18');
    const dog = (x, c, s) => { g.save(); g.translate(x, 70); g.scale(s, 1); g.beginPath(); g.moveTo(-18, 22); g.lineTo(-14, -4); g.lineTo(-4, -22); g.lineTo(-2, -36); g.lineTo(6, -24); g.lineTo(16, -18); g.lineTo(10, -8); g.lineTo(12, 22); g.closePath(); fill(g, c); ink(g, 3); g.beginPath(); g.arc(4, -18, 2.5, 0, TAU); fill(g, '#8ad0ff'); g.restore(); };
    dog(42, '#f0f0f4', 1); dog(86, '#16161e', -1); },
  E(g) { disc(g, '#8ad8ff'); g.beginPath(); g.moveTo(64, 50); g.lineTo(14, 34); g.lineTo(30, 56); g.lineTo(64, 62); g.lineTo(98, 56); g.lineTo(114, 34); g.closePath(); fill(g, '#e8e8ee'); ink(g, 3); g.beginPath(); g.ellipse(64, 56, 8, 14, 0, 0, TAU); fill(g, '#2a2a3a'); ink(g, 2.5);
    bolt(g, 50, 70, 40, 112, '#8ad8ff', 4, 4, 6); bolt(g, 78, 70, 88, 112, '#8ad8ff', 4, 4, 6); },
  C(g) { disc(g, '#3a3a7a'); g.beginPath(); g.ellipse(64, 92, 44, 12, 0, 0, TAU); glow(g, '#6a8aff', 12, () => fill(g, '#0a0a18'));
    g.save(); g.globalAlpha = 0.6; g.beginPath(); g.ellipse(64, 70, 13, 22, 0, 0, TAU); fill(g, '#1e2438'); g.beginPath(); g.arc(64, 44, 10, 0, TAU); fill(g, '#141420'); g.restore(); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(38 + i * 13, 92); g.quadraticCurveTo(40 + i * 13, 70, 36 + i * 13, 56); g.lineWidth = 3; g.strokeStyle = '#0a0a18'; g.stroke(); } },
  Z(g) { disc(g, '#f4e8c0'); g.save(); g.translate(64, 40); g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.lineWidth = 5; g.strokeStyle = '#d8b040'; glow(g, '#ffe8a0', 12, () => g.stroke()); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(Math.cos(a) * 27, Math.sin(a) * 27, 4, 0, TAU); fill(g, '#d8b040'); } g.restore();
    g.beginPath(); g.ellipse(64, 96, 22, 26, 0, 0, TAU); fill(g, '#e8e0d0'); ink(g, 3); g.beginPath(); g.arc(64, 70, 12, 0, TAU); fill(g, '#e8e0d0'); ink(g, 3); },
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

/* ------------------------------------------------------------ tra cứu */
let byK = null;
const cache = new Map();
function index() {
  byK = new Map();
  for (const id in ART) { const B = S.SPECIALS[id]; if (!B) continue; for (const [slot, K] of [['Q', B], ['E', B.r], ['C', B.kc], ['Z', B.z]]) if (K && ART[id][slot]) byK.set(K, id + '.' + slot); }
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
