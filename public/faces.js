// Mặt vẽ theo ảnh mẫu cho Sung Jin-Woo, Saitama, Dương Tiễn, David Martinez, Gojo, Toji, Sukuna, Geto, Yuta,
// Kaido, Tanjiro, Zenitsu, Muzan, Tengen, Itachi, Naruto, Sasuke: vẽ trọn khuôn mặt (FACE_STYLE có own: 1), khung toạ độ 256 × 256.
// Nửa phải ảnh (x > 128) = bên trái nhân vật. X(d): điểm cách trục giữa d về mỗi phía.
const path = (g, pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 6 ? g.bezierCurveTo(...q) : q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
const line = (g, c, w, ...pts) => { path(g, pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
const fill = (g, c, ...pts) => { path(g, pts); g.closePath(); g.fillStyle = c; g.fill(); };
const both = (fn) => { for (const s of [-1, 1]) fn((d) => 128 + s * d, s); };
const soft = (g, x, y, rx, ry, rgb, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 1, 0, 0, rx); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
const INK = '#171016', LN = 'rgba(112,60,48,0.75)', SH = '140,74,56';

// một mắt: E = { in: [d, y] khoé trong, top: [d, y] đỉnh mí, out: [d, y] khoé ngoài, bot: [d, y] đáy, x, y, rx, ry tròng, iris: [viền, trên, dưới], pupil, slit: [rx, ry, màu] đồng tử riêng (dọc / sáng), lid: độ dày mí, ink: màu mí }
function eye(g, X, s, E) {
  const [i0, i1] = E.in, [t0, t1] = E.top, [o0, o1] = E.out, [b0, b1] = E.bot, shape = [[X(i0), i1], [X(i0 + 8), t1 + 4, X(t0), t1], [X(o0 - 5), t1 - 1, X(o0), o1], [X(o0 - 7), b1 - 1, X(b0), b1], [X(i0 + 9), b1, X(i0), i1]];
  soft(g, X((i0 + o0) / 2), t1 - 4, 40, 17, SH, 0.24); // hốc mắt
  path(g, shape); g.closePath(); g.fillStyle = '#fbfafb'; g.fill(); g.save(); g.clip();
  const x = X(E.x), y = E.y; g.fillStyle = E.iris[0]; g.beginPath(); g.ellipse(x, y, E.rx, E.ry, 0, 0, 7); g.fill();
  const q = g.createLinearGradient(0, y - E.ry, 0, y + E.ry); q.addColorStop(0, E.iris[1]); q.addColorStop(1, E.iris[2]); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, E.rx - 1.5, E.ry - 1.5, 0, 0, 7); g.fill();
  g.fillStyle = '#0c0a10'; g.beginPath(); g.ellipse(x, y, E.pupil, E.pupil * 1.15, 0, 0, 7); g.fill();
  if (E.slit) { g.fillStyle = E.slit[2]; g.beginPath(); g.ellipse(x, y, E.slit[0], E.slit[1], 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(40,24,44,0.3)'; g.fillRect(x - 60, t1 - 8, 120, 12); // bóng mí trên
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 3, y - E.ry * 0.36, E.rx * 0.24, 0, 7); g.fill(); g.restore();
  // mí trên thuôn: mảnh ở khoé trong, dày dần ra đuôi rồi vuốt nhọn
  const L = E.lid; fill(g, E.ink || INK, [X(i0 - 3), i1 + 2], [X(i0 + 7), t1 + 1, X(t0), t1 - 2], [X(o0 - 3), t1 - 3.5, X(o0 + 6), o1 - 2], [X(o0 - 1), o1 + 1], [X(o0 - 7), t1 + L * 0.6, X(t0), t1 + L * 0.62], [X(i0 + 9), t1 + L, X(i0 - 3), i1 + 2]);
  line(g, 'rgba(60,34,40,0.8)', 1.8, [X(o0 - 1), o1 + 2], [X(o0 - 8), b1, X(b0), b1 + 0.5], [X(b0 - 10), b1 + 1, X(i0 + 12), b1 - 1.5]); // mí dưới
  line(g, LN, 1.6, [X(i0 + 9), t1 - 4], [X(t0), t1 - 10, X(o0 - 2), t1 - 5]); // nếp mí
}
function nose(g, tipY, side = 1) { // sống mũi thẳng: bóng một bên, chóp và cánh mũi
  fill(g, `rgba(${SH},0.2)`, [128 + side * 5, 128], [128 + side * 9, 150, 128 + side * 11, tipY - 5], [128 + side * 5, tipY + 1], [128 + side * 3, tipY - 16]);
  line(g, LN, 2, [128 + side * 6, tipY - 26], [128 + side * 11, tipY - 10, 128 + side * 11, tipY - 5]);
  line(g, LN, 2.2, [122, tipY], [128, tipY + 4, 134, tipY]); both((X) => line(g, LN, 1.8, [X(12), tipY - 7], [X(14.5), tipY - 1, X(8), tipY]));
}
// màu hex nhân độ sáng k
const tone = (h, k) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
// ba dấu phẩy Sharingan quanh đồng tử
function tomoe(g, cx, cy) {
  g.strokeStyle = 'rgba(20,6,10,0.75)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, 7.6, 0, 7); g.stroke(); g.fillStyle = '#12060a';
  for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.57, x = cx + Math.cos(a) * 7.6, y = cy + Math.sin(a) * 7.6; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); line(g, '#12060a', 1.6, [x, y], [x + Math.cos(a + 1) * 3.4, y + Math.sin(a + 1) * 3.4, x + Math.cos(a + 1.75) * 4.4, y + Math.sin(a + 1.75) * 4.4]); }
}
export const REF_FACE = {
  // Kaido: mắt hẹp lòng trắng tròng xám nhạt, mày đen rậm chau gắt, trán và đuôi mắt đầy nếp nhăn, mũi to dài, miệng trễ quạu cọ
  kaido(g) {
    both((X, s) => {
      eye(g, X, s, { in: [20, 149], top: [48, 134], out: [84, 132], bot: [54, 153], x: 46, y: 142.5, rx: 9.5, ry: 9.5, iris: ['#4a4650', '#8a8694', '#c8c6d0'], pupil: 3.4, lid: 6.5 });
      fill(g, '#15101a', [X(9), 141], [X(7), 128], [X(20), 122], [X(50), 116, X(92), 92], [X(88), 101], [X(103), 97], [X(66), 122, X(40), 130], [X(22), 134, X(9), 141]);
      soft(g, X(50), 124, 46, 14, SH, 0.22);
      for (const [a, b, c] of [[[6, 122], [9, 104], [5, 90]], [[14, 118], [20, 102], [17, 84]], [[27, 112], [38, 96], [58, 88]], [[24, 96], [36, 78], [62, 72]]]) line(g, 'rgba(120,64,46,0.8)', 2.2, [X(a[0]), a[1]], [X(b[0]), b[1], X(c[0]), c[1]]); // nếp chau giữa trán
      for (const [y, y1] of [[138, 130], [146, 146], [154, 162]]) line(g, 'rgba(120,64,46,0.7)', 1.8, [X(92), y], [X(101), (y + y1) / 2, X(110), y1]); // vết chân chim
      line(g, 'rgba(120,64,46,0.8)', 2.2, [X(24), 159], [X(46), 168, X(72), 160]); line(g, 'rgba(120,64,46,0.6)', 1.8, [X(34), 170], [X(54), 176, X(72), 172]);
      line(g, 'rgba(120,64,46,0.85)', 2.6, [X(23), 176], [X(42), 188, X(52), 212]); soft(g, X(66), 194, 20, 34, SH, 0.2); // rãnh má
    });
    fill(g, 'rgba(140,74,56,0.22)', [134, 118], [146, 150, 148, 180], [134, 190], [131, 150]); line(g, LN, 2.2, [137, 140], [147, 168, 148, 178]);
    both((X) => { line(g, 'rgba(100,50,38,0.9)', 2.6, [X(9), 178], [X(21), 172, X(20), 184], [X(14), 191, X(6), 187]); }); line(g, 'rgba(100,50,38,0.9)', 2.4, [120, 188], [128, 193, 136, 188]);
    line(g, '#4a2420', 4, [84, 228], [100, 208, 128, 208.5], [156, 208, 172, 228]); line(g, LN, 2.4, [106, 224], [128, 215, 150, 224]); soft(g, 128, 222, 26, 7, SH, 0.3);
  },
  // Tanjiro: mắt tròn to tròng đỏ rượu đồng tử sáng, mày mảnh hiền, mỉm cười nhẹ; sẹo ngọn lửa đỏ sẫm trên trán bên trái nhân vật
  waterblade(g) {
    both((X, s) => {
      eye(g, X, s, { in: [24, 144], top: [54, 116], out: [88, 135], bot: [57, 158], x: 56, y: 137, rx: 17, ry: 18.5, iris: ['#2c0c14', '#561824', '#c05060'], pupil: 7, lid: 6, slit: [3.2, 5.2, '#f6e4e0'] });
      fill(g, '#2c161a', [X(20), 104], [X(20), 99], [X(52), 84, X(92), 97], [X(54), 91, X(20), 104]);
    });
    fill(g, '#8c2c36', [150, -4], [146, 16], [158, 14], [154, 38], [166, 34], [168, 52], [152, 66], [172, 62], [180, 78], [188, 64], [198, 82], [208, 72], [226, 88], [228, 68], [246, 70], [238, 48], [254, 36], [240, 20], [244, -4]);
    fill(g, '#a8434a', [176, 14], [184, 30], [178, 46], [194, 42], [202, 60], [211, 44], [226, 52], [217, 32], [228, 16], [206, 22]); // mảng sáng giữa sẹo
    nose(g, 182); line(g, '#5a2c2c', 3, [98, 204], [112, 212, 128, 212.5], [144, 212, 158, 204]); line(g, LN, 1.9, [118, 222], [128, 225, 138, 222]);
  },
  // Zenitsu: mắt to hơi sụp tròng nâu hổ phách, mày cam ngắn chẻ ngọn nhướng buồn, miệng nhỏ trễ
  thunder(g) {
    both((X, s) => {
      eye(g, X, s, { in: [24, 143], top: [52, 118], out: [88, 137], bot: [57, 157], x: 55, y: 137, rx: 16.5, ry: 17.5, iris: ['#3a200e', '#6e4218', '#e8b050'], pupil: 7, lid: 6 });
      fill(g, '#e8862c', [X(17), 100], [X(12), 92], [X(22), 92], [X(18), 84], [X(32), 87], [X(56), 88, X(84), 104], [X(58), 100, X(17), 100]); line(g, '#9a4a16', 1.7, [X(17), 100], [X(12), 92], [X(22), 92], [X(18), 84], [X(32), 87], [X(56), 88, X(84), 104], [X(58), 100, X(17), 100]);
      line(g, '#b8601c', 1.4, [X(26), 95], [X(50), 92, X(68), 98]);
      line(g, LN, 1.7, [X(30), 165], [X(54), 171, X(76), 163]);
    });
    line(g, 'rgba(112,60,48,0.5)', 1.8, [122, 112], [120, 104]); line(g, 'rgba(112,60,48,0.5)', 1.8, [134, 112], [136, 104]);
    nose(g, 182); line(g, '#5a2c2c', 3, [106, 212], [116, 207, 128, 207], [140, 207, 150, 212]); line(g, LN, 2, [119, 221], [128, 223, 137, 221]);
  },
  // Muzan: mắt sắc tròng đỏ đồng tử dọc, mày đen mảnh chếch, bóng vành mũ phủ trán, môi mím lạnh
  muzan(g) {
    const sd = g.createLinearGradient(0, 40, 0, 132); sd.addColorStop(0, 'rgba(90,60,72,0.5)'); sd.addColorStop(1, 'rgba(90,60,72,0)');
    for (let x = 0; x < 256; x += 2) { g.globalAlpha = Math.sin(Math.PI * (x + 1) / 256); g.fillStyle = sd; g.fillRect(x, 20, 2, 112); } g.globalAlpha = 1;
    both((X, s) => {
      eye(g, X, s, { in: [22, 145], top: [52, 125], out: [88, 131], bot: [57, 152], x: 53, y: 137.5, rx: 13, ry: 14, iris: ['#5a0610', '#c8142a', '#ff5a62'], pupil: 0, lid: 6.5, slit: [2.6, 11, '#14060a'] });
      fill(g, '#121016', [X(17), 118], [X(17), 113], [X(52), 101, X(94), 101], [X(58), 106, X(17), 118]);
      line(g, LN, 1.6, [X(34), 158], [X(56), 162, X(76), 154]); soft(g, X(84), 194, 18, 36, SH, 0.1);
    });
    nose(g, 184); line(g, '#4a2428', 3, [104, 208], [116, 206.5, 128, 207.5], [140, 206.5, 152, 208]); line(g, 'rgba(150,84,88,0.8)', 2, [117, 219], [128, 222, 139, 219]); soft(g, 128, 219, 14, 5, '170,90,100', 0.35);
  },
  // Tengen: mắt dài tròng đỏ hồng, mày mảnh, mỉm cười tự tin; hoa văn đỏ quanh mắt trái: các chấm tròn có cuống nối vào viền mắt
  soundpillar(g) {
    const R = '#a81e2c', cx = 184, cy = 137;
    for (const [dx, dy, r] of [[-33, -20, 8], [-15, -33, 8.5], [7, -39, 9.5], [29, -30, 9], [44, -13, 7], [43, 9, 6], [32, 26, 9], [11, 33, 9], [-10, 30, 8.5], [-26, 20, 6], [18, -52, 5], [-2, 48, 4.5], [40, 40, 4.5]]) { g.fillStyle = R; g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, 7); g.fill(); if (Math.hypot(dx, dy) < 46) line(g, R, 4, [cx + dx * 0.55, cy + dy * 0.5], [cx + dx, cy + dy]); }
    both((X, s) => {
      eye(g, X, s, { in: [22, 144], top: [52, 125], out: [90, 131], bot: [57, 152], x: 54, y: 137.5, rx: 13, ry: 13.5, iris: ['#4a0c18', '#8c1c34', '#e06a7a'], pupil: 5, lid: 7 });
      fill(g, '#6a5a60', [X(18), 114], [X(18), 110], [X(52), 101, X(92), 105], [X(56), 106, X(18), 114]);
    });
    nose(g, 183); line(g, '#5a2c2c', 3, [98, 201], [112, 210, 128, 210], [146, 209.5, 160, 200]); line(g, LN, 1.9, [118, 220], [128, 222.5, 138, 220]); soft(g, 128, 220, 15, 5, SH, 0.28);
  },
  // Itachi: Sharingan, mắt dài lạnh, mày mảnh gần ngang, hai rãnh lệ dài chéo từ khoé trong xuống má
  crowcloak(g) {
    both((X, s) => {
      eye(g, X, s, { in: [21, 145], top: [52, 125], out: [88, 131], bot: [56, 152], x: 53, y: 137.5, rx: 13, ry: 13.5, iris: ['#2a0408', '#b0101c', '#f0403c'], pupil: 3.6, lid: 7 }); tomoe(g, X(53), 137.5);
      fill(g, '#17161c', [X(15), 119], [X(15), 113], [X(48), 106, X(92), 101], [X(54), 112, X(15), 119]);
      line(g, 'rgba(104,58,54,0.95)', 2.8, [X(19), 152], [X(32), 172, X(66), 192]); // rãnh lệ
    });
    nose(g, 184, -1); line(g, '#4e2826', 3, [106, 209], [117, 207, 128, 207.5], [139, 207, 150, 209]); line(g, LN, 1.9, [119, 219], [128, 221, 137, 219]); soft(g, 128, 219, 14, 5, SH, 0.28);
  },
  // Naruto: mắt tròn xanh biển, mày vàng nâu dày xếch, ba vạch râu cáo mỗi má, cười mỉm tự tin
  // các dạng biến hình đổi màu mắt theo p.eye
  foxninja(g, p) {
    const iris = !p.eye || p.eye === '#3aa0ff' ? ['#123a66', '#2a74b8', '#8ad0f6'] : [tone(p.eye, 0.35), tone(p.eye, 0.85), tone(p.eye, 1.45)];
    both((X, s) => {
      eye(g, X, s, { in: [24, 144], top: [53, 119], out: [88, 131], bot: [57, 156], x: 55, y: 137, rx: 16, ry: 17, iris, pupil: 6.5, lid: 6.5 });
      const b = [[X(15), 117], [X(17), 108], [X(52), 100, X(92), 90], [X(62), 106, X(15), 117]]; fill(g, '#c08a28', ...b); line(g, '#7a4e18', 1.5, ...b);
      for (const [y, d] of [[160, -6], [175, 1], [190, 8]]) line(g, '#7a4636', 2.8, [X(66), y], [X(88), y + d * 0.3, X(112), y + d]); // râu cáo
    });
    nose(g, 183); line(g, '#5a2c2c', 3.2, [94, 201], [110, 211, 128, 211], [146, 211, 162, 201]); line(g, LN, 2, [118, 221], [128, 223.5, 138, 221]); soft(g, 128, 221, 14, 5, SH, 0.26);
  },
  // Sasuke: mắt đen sắc lạnh, mày đen chau xuống sống mũi, môi mím thẳng
  avenger(g) {
    both((X, s) => {
      eye(g, X, s, { in: [21, 145], top: [51, 124], out: [89, 130], bot: [56, 153], x: 53, y: 137.5, rx: 13.5, ry: 14.5, iris: ['#0c0a10', '#16141c', '#4a4656'], pupil: 5, lid: 7.5 });
      fill(g, '#15161f', [X(12), 123], [X(12), 116], [X(48), 106, X(92), 96], [X(56), 111, X(12), 123]);
      soft(g, X(84), 194, 18, 34, SH, 0.09);
    });
    line(g, 'rgba(112,60,48,0.5)', 1.8, [122, 122], [121, 112]); line(g, 'rgba(112,60,48,0.5)', 1.8, [134, 122], [135, 112]);
    nose(g, 184); line(g, '#4e2826', 3, [106, 210], [117, 207, 128, 207.5], [139, 207, 150, 210]); line(g, LN, 1.9, [119, 219], [128, 221, 137, 219]); soft(g, 128, 219, 13, 5, SH, 0.28);
  },
  // Sung Jin-Woo: mắt dài hẹp lạnh lùng, tròng xanh ánh sáng, mày đen thon chếch xuống sống mũi, sống mũi cao, môi mím thẳng
  jinwoo(g) {
    both((X, s) => {
      eye(g, X, s, { in: [20, 143], top: [48, 127], out: [80, 131], bot: [54, 148.5], x: 48, y: 136, rx: 11, ry: 12, iris: ['#142a4c', '#2f74c8', '#a8e4ff'], pupil: 4, lid: 7 });
      soft(g, X(48), 137, 20, 12, '90,185,255', 0.22);
      fill(g, '#121118', [X(12), 126], [X(12), 118], [X(46), 107, X(90), 104], [X(62), 110, X(44), 116], [X(26), 122, X(12), 126]);
      soft(g, X(74), 188, 22, 34, SH, 0.13);
    });
    line(g, 'rgba(112,60,48,0.45)', 1.8, [124, 121], [123, 113]); line(g, 'rgba(112,60,48,0.45)', 1.8, [132, 121], [133, 113]);
    nose(g, 180); line(g, '#5a2c30', 3, [109, 207], [120, 205, 128, 206.5], [136, 205, 147, 207]); soft(g, 128, 217, 14, 5, SH, 0.32); line(g, LN, 1.8, [121, 217.5], [128, 219, 135, 217.5]);
  },
  // Saitama (mặt nghiêm, theo ảnh): mày đen mảnh xếch mạnh chụm vào nếp chau giữa trán, mí trên thẳng đậm, tròng nhỏ tối, mũi dài, miệng nhỏ trễ khoé, gân thái dương
  saitama(g) {
    both((X, s) => {
      eye(g, X, s, { in: [22, 145], top: [54, 131], out: [100, 125], bot: [64, 153], x: 54, y: 138.5, rx: 10, ry: 10.5, iris: ['#0e0a0c', '#1a1214', '#4a3a36'], pupil: 4.2, lid: 7 });
      fill(g, INK, [X(11), 132], [X(10), 124], [X(52), 114, X(108), 98], [X(108), 101], [X(58), 120, X(11), 132]);
      line(g, LN, 2.2, [X(9), 119], [X(9), 108, X(15), 96]); line(g, LN, 1.8, [X(20), 113], [X(21), 105, X(26), 99]); // nếp chau
      line(g, LN, 1.8, [X(114), 86], [X(109), 72, X(112), 54]); // gân thái dương
      line(g, LN, 1.7, [X(34), 159], [X(56), 163, X(78), 154]);
      soft(g, X(88), 196, 18, 38, SH, 0.13);
    });
    nose(g, 185); line(g, LN, 2, [121, 134], [118, 148, 121, 160]);
    line(g, '#40201e', 3.2, [104, 214], [115, 208, 128, 208.5], [141, 208, 152, 214]); line(g, LN, 2, [117, 223], [128, 226, 139, 223]); soft(g, 128, 223, 15, 5, SH, 0.3);
  },
  // Saitama tung chiêu nghiêm túc: mày dày hơn, hạ sát mắt, mắt nheo tròng nhỏ, bóng tối phủ hốc mắt, nghiến răng
  saitama_s(g) {
    both((X, s) => {
      soft(g, X(46), 128, 48, 26, '70,30,30', 0.34);
      eye(g, X, s, { in: [19, 147], top: [52, 134], out: [98, 127], bot: [62, 152], x: 51, y: 140.5, rx: 7.5, ry: 8.5, iris: ['#0e0a0c', '#1a1214', '#4a3a36'], pupil: 3.4, lid: 8 });
      fill(g, INK, [X(8), 138], [X(7), 127], [X(52), 114, X(106), 92], [X(108), 98], [X(58), 122, X(8), 138]);
      line(g, LN, 2.1, [X(22), 158], [X(44), 164, X(68), 156]);
      line(g, LN, 2.4, [X(6), 121], [X(9), 111, X(4), 101]); line(g, LN, 1.8, [X(15), 113], [X(17), 106, X(13), 99]); // nếp chau
      fill(g, `rgba(${SH},0.24)`, [X(98), 156], [X(74), 184, X(58), 234], [X(80), 228, X(102), 190]); line(g, LN, 2, [X(86), 170], [X(72), 190, X(63), 214]); // má hóp
      line(g, LN, 2, [X(17), 188], [X(31), 197, X(32), 212]); // rãnh mũi má
    });
    nose(g, 184); line(g, LN, 2, [121, 138], [118, 148, 120, 160]);
    const m = [[106, 207], [128, 200, 150, 207], [148, 218], [128, 214.5, 108, 218], [106, 207]]; fill(g, '#fbfafb', ...m); line(g, '#40201e', 2.8, ...m); // răng nghiến
    line(g, 'rgba(64,32,30,0.7)', 1.4, [108, 212.5], [128, 207.5, 148, 212.5]); for (const x of [115, 121.5, 128, 134.5, 141]) line(g, 'rgba(64,32,30,0.45)', 1.1, [x, 204], [x, 216]);
    soft(g, 128, 225, 16, 5, SH, 0.32);
  },
  // Dương Tiễn: mắt phượng hẹp điềm tĩnh tròng xám, mí trên dày, mày kiếm đậm chếch xuống sống mũi, mũi cao dài, môi ngang rộng khép kín
  yangjian(g) {
    both((X, s) => {
      eye(g, X, s, { in: [19, 144], top: [48, 128.5], out: [82, 133], bot: [54, 149], x: 48, y: 137.5, rx: 11.5, ry: 11.5, iris: ['#15161c', '#3c424e', '#a4adba'], pupil: 4.4, lid: 7.5 });
      fill(g, '#121117', [X(12), 125], [X(11), 114], [X(48), 104, X(82), 97], [X(98), 106], [X(80), 105.5, X(50), 114], [X(30), 121, X(12), 125]);
      line(g, LN, 1.7, [X(26), 156], [X(46), 160, X(64), 155]);
      soft(g, X(80), 186, 24, 38, SH, 0.2); line(g, 'rgba(112,60,48,0.35)', 1.6, [X(90), 170], [X(80), 192, X(66), 210]); // gò má, má hóp
    });
    line(g, 'rgba(112,60,48,0.45)', 1.8, [124, 122], [123, 113]); line(g, 'rgba(112,60,48,0.45)', 1.8, [132, 122], [133, 113]);
    nose(g, 182); line(g, '#5a2c30', 3.1, [102, 209], [116, 206, 122, 206.5], [128, 209, 134, 206.5], [140, 206, 154, 209]); line(g, LN, 1.8, [116, 219.5], [128, 222.5, 140, 219.5]); soft(g, 128, 221, 17, 5.5, SH, 0.34);
  },
  // David Martinez: mắt nâu xám nghiêm nghị, mày nâu sậm rậm hếch lên, môi mím; đường ghép cyberware chạy từ thái dương vòng qua má xuống hàm
  david(g) {
    both((X, s) => {
      eye(g, X, s, { in: [20, 143], top: [48, 124], out: [79, 131], bot: [52, 151], x: 48, y: 136, rx: 12, ry: 13, iris: ['#2a1c16', '#5a4232', '#b89a7e'], pupil: 4.6, lid: 7 });
      fill(g, '#2e1a12', [X(10), 127], [X(10), 116], [X(44), 104, X(80), 94], [X(94), 104], [X(78), 103, X(46), 113], [X(28), 121, X(10), 127]);
      soft(g, X(76), 190, 22, 34, SH, 0.14);
      const seams = [[[X(62), 40], [X(60), 58], [X(70), 66], [X(68), 80], [X(78), 88]], [[X(90), 136], [X(84), 150], [X(70), 156], [X(72), 170], [X(84), 178], [X(80), 204], [X(58), 226]]];
      for (const q of seams) { line(g, 'rgba(70,40,34,0.8)', 1.9, ...q); line(g, 'rgba(255,228,208,0.55)', 0.9, ...q.map(([x, y]) => [x + 1.4, y + 1.2])); } // rãnh + gờ sáng
    });
    line(g, LN, 1.9, [123, 121], [122, 111]); line(g, LN, 1.9, [133, 121], [134, 111]);
    nose(g, 180); line(g, '#5a2a26', 3.1, [108, 208], [119, 205.5, 128, 206.5], [137, 205.5, 148, 208]); soft(g, 128, 218, 14, 5, SH, 0.34); line(g, LN, 1.8, [120, 218], [128, 219.5, 136, 218]);
  },
  // Gojo: mắt xanh trời sáng rực viền mi trắng dài cả trên lẫn dưới, mày trắng xám mảnh, mũi nhỏ, cười nhẹ bình thản
  satoru(g) {
    both((X, s) => {
      eye(g, X, s, { in: [22, 143], top: [49, 124], out: [80, 132], bot: [54, 151], x: 50, y: 137.5, rx: 13, ry: 13.5, iris: ['#1c5c9c', '#2f9ee2', '#a6f0ff'], pupil: 4.4, lid: 5.5, ink: '#474860' });
      g.strokeStyle = 'rgba(214,250,255,0.75)'; g.lineWidth = 1.3; for (let i = 0; i < 10; i++) { const a = i * 0.628; g.beginPath(); g.moveTo(X(50) + Math.cos(a) * 6, 138.5 + Math.sin(a) * 6); g.lineTo(X(50) + Math.cos(a) * 10, 138.5 + Math.sin(a) * 10); g.stroke(); } // tia sáng trong tròng
      const lash = (x0, y0, x1, y1, w) => { const q = [[X(x0 - w), y0], [X((x0 + x1) / 2 - 1), (y0 + y1) / 2 + (y1 < y0 ? 1 : -1), X(x1), y1], [X((x0 + x1) / 2 + w), (y0 + y1) / 2, X(x0 + w), y0 + 1]]; line(g, '#8c8aa2', 1.5, ...q, [X(x0 - w), y0]); fill(g, '#ffffff', ...q); };
      for (const q of [[40, 126, 37, 120, 1.8], [50, 124.5, 49, 117.5, 1.8], [60, 124.5, 62, 117, 1.8], [69, 126, 74, 118.5, 2], [77, 129.5, 86, 122, 2.2], [81, 132.5, 92, 127, 2.2], [46, 151, 45, 155.5, 1.4], [56, 151, 57, 156, 1.4], [66, 148.5, 70, 153.5, 1.4], [74, 143, 81, 147, 1.4]]) lash(...q);
      line(g, '#f6f5fb', 2.4, [X(24), 140], [X(32), 126, X(49), 123.5], [X(72), 122, X(82), 131]);
      const brow = [[X(16), 115], [X(17), 109], [X(48), 101, X(88), 101], [X(62), 105, X(46), 107.5], [X(30), 111, X(16), 115]]; fill(g, '#c9c6d8', ...brow); line(g, '#83819a', 1.3, ...brow);
    });
    nose(g, 180); line(g, '#6a3634', 3, [103, 204], [114, 208.5, 128, 208.5], [142, 208.5, 153, 204]); line(g, LN, 1.8, [120, 218], [128, 220, 136, 218]); soft(g, 128, 218, 14, 5, SH, 0.26);
  },
  // Toji: mắt lờ đờ mí sụp, tròng nhỏ xám đen, mày mảnh chếch, mũi dài, nhếch mép rộng; sẹo dọc cắt qua khoé môi phải nhân vật
  toji(g) {
    both((X, s) => {
      eye(g, X, s, { in: [19, 141], top: [46, 131.5], out: [84, 132.5], bot: [54, 148], x: 47, y: 137, rx: 10, ry: 10, iris: ['#17181c', '#34373e', '#7c828c'], pupil: 4, lid: 6.5 });
      line(g, LN, 2, [X(22), 135], [X(46), 124.5, X(80), 126.5]); // mí nặng
      fill(g, '#15161c', [X(13), 122], [X(13), 116], [X(44), 109, X(88), 102], [X(62), 111, X(44), 115], [X(27), 119, X(13), 122]);
      line(g, LN, 1.9, [X(24), 153.5], [X(44), 158, X(66), 152]);
      soft(g, X(82), 192, 20, 34, SH, 0.1);
    });
    line(g, 'rgba(112,60,48,0.5)', 1.8, [123, 122], [122, 113]); line(g, 'rgba(112,60,48,0.5)', 1.8, [133, 122], [134, 113]);
    nose(g, 183, -1); line(g, '#4e2826', 3.2, [97, 206], [112, 210, 130, 209], [150, 207.5, 162, 201]); line(g, LN, 2, [160, 197], [165, 200, 164, 205]);
    line(g, LN, 1.9, [118, 219], [128, 221, 138, 218.5]); soft(g, 128, 220, 16, 5, SH, 0.32);
    fill(g, '#c07a68', [102, 188], [106.5, 204, 103.5, 226], [99.5, 206, 102, 188]); line(g, 'rgba(120,58,48,0.8)', 1.4, [102, 187], [106.5, 205, 103.5, 227]); // sẹo
  },
  // Sukuna: mắt đỏ, mày nâu xếch giận dữ, ấn giữa trán, vạch vắt ngang mũi, vằn gân cạnh mắt chạy dọc má theo hàm xuống cằm, mắt phụ dưới đuôi mắt, cười nhe răng nanh
  sukuna(g) {
    const T = '#23232f';
    both((X, s) => {
      eye(g, X, s, { in: [19, 144], top: [47, 129], out: [82, 130], bot: [53, 149.5], x: 47, y: 138, rx: 10, ry: 11, iris: ['#4c0a10', '#a81a22', '#f06a5a'], pupil: 3.8, lid: 7.5 });
      fill(g, '#4a2620', [X(10), 130], [X(10), 122], [X(44), 113, X(86), 98], [X(60), 114, X(44), 121], [X(26), 128, X(10), 130]);
      line(g, LN, 2, [X(7), 124], [X(10), 116, X(6), 108]);
      // ấn trán: ngọn lửa trong và ngoài
      fill(g, T, [X(7), 74], [X(17), 84, X(10), 106], [X(9), 92, X(4), 86], [X(8), 82, X(7), 74]);
      fill(g, T, [X(25), 72], [X(31), 84, X(23), 95], [X(18), 100, X(13), 111], [X(12), 98, X(18), 90], [X(15), 90, X(12), 84], [X(18), 86, X(21), 85], [X(25), 80, X(25), 72]);
      // mắt phụ
      fill(g, '#fbfafb', [X(62), 160], [X(74), 153, X(86), 155], [X(76), 163, X(62), 160]); g.fillStyle = '#a81a22'; g.beginPath(); g.arc(X(75), 157.3, 2.9, 0, 7); g.fill(); line(g, T, 2.2, [X(60), 160.5], [X(73), 152, X(88), 154.5]); line(g, T, 1.4, [X(64), 161.5], [X(76), 164, X(86), 157]);
      // vằn: nhánh cạnh mắt, vạch dọc má, bẻ theo hàm xuống cằm
      fill(g, T, [X(88), 140], [X(98), 146], [X(108), 143], [X(103), 151], [X(112), 158], [X(101), 157], [X(98), 168], [X(100), 196], [X(88), 212], [X(62), 233], [X(38), 246], [X(60), 227], [X(83), 207], [X(93), 193], [X(91), 166], [X(84), 168], [X(92), 157], [X(94), 150], [X(88), 140]);
      fill(g, T, [X(91), 178], [X(82), 184], [X(92), 186]); fill(g, T, [X(70), 217], [X(64), 212], [X(62), 224]);
      // vạch cằm hình chĩa
      fill(g, T, [X(11), 230], [X(17), 236, X(15), 250], [X(9), 247, X(11), 230]); fill(g, T, [X(23), 226], [X(28), 236, X(22), 249], [X(17), 240, X(23), 226]);
      line(g, LN, 2, [X(22), 180], [X(42), 188, X(49), 200]); // rãnh cười
    });
    fill(g, T, [128, 71], [134, 84, 128, 98], [122, 84, 128, 71]); // chấm giữa trán
    nose(g, 181); fill(g, T, [92, 167], [100, 157, 112, 157], [120, 157, 128, 152], [136, 157, 144, 157], [156, 157, 164, 167], [152, 162, 143, 164.5], [134, 164.5, 128, 160], [122, 164.5, 113, 164.5], [104, 162, 92, 167]); // vạch ngang mũi
    const m = [[82, 196], [104, 203, 128, 203], [152, 203, 174, 196], [166, 221, 128, 223.5], [90, 221, 82, 196]]; fill(g, '#fdfcfb', ...m); // răng
    line(g, 'rgba(70,34,32,0.8)', 1.5, [90, 207], [128, 214.5, 166, 207]); for (const x of [104, 114, 123.5, 132.5, 142, 152]) line(g, 'rgba(70,34,32,0.5)', 1.2, [x, 202], [x, 221]);
    both((X) => fill(g, '#fdfcfb', [X(33), 209], [X(29), 219], [X(24), 211])); both((X) => line(g, 'rgba(70,34,32,0.85)', 1.5, [X(34), 208], [X(29), 219], [X(23), 211])); // răng nanh
    line(g, '#3a1a1a', 3, ...m); both((X) => line(g, '#3a1a1a', 2.6, [X(44), 199], [X(49), 197, X(50), 192])); soft(g, 128, 229, 16, 4, SH, 0.3);
  },
  // Geto: mắt dài hẹp mí nặng, tròng đen, mày mảnh gần ngang, môi mỉm nhẹ điềm tĩnh
  geto(g) {
    both((X, s) => {
      eye(g, X, s, { in: [19, 142], top: [48, 131], out: [83, 132.5], bot: [54, 147.5], x: 48, y: 136.5, rx: 10, ry: 10, iris: ['#141318', '#2c2a32', '#77727a'], pupil: 4, lid: 6.5 });
      line(g, LN, 1.9, [X(24), 134], [X(48), 123.5, X(80), 126.5]);
      fill(g, '#15181e', [X(14), 119], [X(14), 113.5], [X(48), 106, X(92), 103.5], [X(64), 109, X(46), 112.5], [X(28), 116, X(14), 119]);
      line(g, LN, 1.8, [X(28), 154], [X(46), 158, X(66), 153]);
      soft(g, X(82), 192, 20, 34, SH, 0.09);
    });
    nose(g, 182); line(g, '#4e2826', 3, [100, 203], [112, 208.5, 128, 208.5], [144, 208.5, 156, 203]); line(g, LN, 1.9, [118, 219], [128, 221.5, 138, 219]); soft(g, 128, 220, 16, 5, SH, 0.32);
  },
  // Yuta: mắt tròn to lờ đờ tròng xám đen có đốm sáng, quầng thâm đậm dưới mắt, mày mảnh ngang, miệng nhỏ mím
  yuta(g) {
    both((X, s) => {
      soft(g, X(50), 152, 38, 17, '104,66,82', 0.55); soft(g, X(50), 124, 38, 13, '120,70,72', 0.26);
      eye(g, X, s, { in: [21, 141], top: [48, 122], out: [79, 134], bot: [52, 152], x: 49, y: 137, rx: 14, ry: 14, iris: ['#15161c', '#2b2f3a', '#6d7484'], pupil: 5.5, lid: 6 });
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(X(49) + 5, 143, 2.1, 0, 7); g.fill();
      line(g, 'rgba(92,52,66,0.85)', 2, [X(26), 155], [X(48), 165, X(74), 153]); line(g, 'rgba(92,52,66,0.45)', 1.6, [X(34), 163], [X(50), 169, X(66), 162]); // bọng mắt
      fill(g, '#171a22', [X(17), 113], [X(17), 107], [X(46), 101, X(80), 107], [X(50), 106.5, X(17), 113]);
      soft(g, X(82), 192, 20, 34, SH, 0.08);
    });
    nose(g, 180); line(g, '#5a2e2c', 2.8, [108, 208], [118, 206.5, 128, 207], [138, 206.5, 148, 208]); line(g, LN, 1.8, [121, 217.5], [128, 219, 135, 217.5]); soft(g, 128, 218, 13, 5, SH, 0.28);
  },
  // Aki: mắt xanh dương điềm tĩnh mí hơi sụp, mày đen mảnh ngang, mũi nhỏ thẳng, miệng mím phẳng
  aki(g) {
    both((X, s) => {
      eye(g, X, s, { in: [22, 141], top: [50, 122], out: [84, 132], bot: [54, 154], x: 51, y: 138, rx: 14, ry: 15, iris: ['#0e1c4a', '#1c3a8c', '#5aa8f0'], pupil: 5.5, lid: 6 });
      fill(g, '#14141c', [X(18), 112], [X(20), 107.5], [X(52), 101, X(86), 108], [X(52), 106, X(18), 112]);
    });
    nose(g, 180); line(g, '#6a3432', 2.8, [110, 209], [128, 207, 146, 209]); line(g, LN, 1.6, [120, 220], [128, 222, 136, 220]);
  },
};
REF_FACE.davidskel = REF_FACE.david;
