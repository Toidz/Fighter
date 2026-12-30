// Mặt vẽ theo ảnh mẫu cho Sung Jin-Woo, Saitama, David Martinez: vẽ trọn khuôn mặt (FACE_STYLE có own: 1), khung toạ độ 256 × 256.
// Nửa phải ảnh (x > 128) = bên trái nhân vật. X(d): điểm cách trục giữa d về mỗi phía.
const path = (g, pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 6 ? g.bezierCurveTo(...q) : q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
const line = (g, c, w, ...pts) => { path(g, pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
const fill = (g, c, ...pts) => { path(g, pts); g.closePath(); g.fillStyle = c; g.fill(); };
const both = (fn) => { for (const s of [-1, 1]) fn((d) => 128 + s * d, s); };
const soft = (g, x, y, rx, ry, rgb, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 1, 0, 0, rx); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
const INK = '#171016', LN = 'rgba(112,60,48,0.75)', SH = '140,74,56';

// một mắt: E = { in: [d, y] khoé trong, top: [d, y] đỉnh mí, out: [d, y] khoé ngoài, bot: [d, y] đáy, x, y, rx, ry tròng, iris: [viền, trên, dưới], pupil, lid: độ dày mí }
function eye(g, X, s, E) {
  const [i0, i1] = E.in, [t0, t1] = E.top, [o0, o1] = E.out, [b0, b1] = E.bot, shape = [[X(i0), i1], [X(i0 + 8), t1 + 4, X(t0), t1], [X(o0 - 5), t1 - 1, X(o0), o1], [X(o0 - 7), b1 - 1, X(b0), b1], [X(i0 + 9), b1, X(i0), i1]];
  soft(g, X((i0 + o0) / 2), t1 - 4, 40, 17, SH, 0.24); // hốc mắt
  path(g, shape); g.closePath(); g.fillStyle = '#fbfafb'; g.fill(); g.save(); g.clip();
  const x = X(E.x), y = E.y; g.fillStyle = E.iris[0]; g.beginPath(); g.ellipse(x, y, E.rx, E.ry, 0, 0, 7); g.fill();
  const q = g.createLinearGradient(0, y - E.ry, 0, y + E.ry); q.addColorStop(0, E.iris[1]); q.addColorStop(1, E.iris[2]); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, E.rx - 1.5, E.ry - 1.5, 0, 0, 7); g.fill();
  g.fillStyle = '#0c0a10'; g.beginPath(); g.ellipse(x, y, E.pupil, E.pupil * 1.15, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(40,24,44,0.3)'; g.fillRect(x - 60, t1 - 8, 120, 12); // bóng mí trên
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 3, y - E.ry * 0.36, E.rx * 0.24, 0, 7); g.fill(); g.restore();
  // mí trên thuôn: mảnh ở khoé trong, dày dần ra đuôi rồi vuốt nhọn
  const L = E.lid; fill(g, INK, [X(i0 - 3), i1 + 2], [X(i0 + 7), t1 + 1, X(t0), t1 - 2], [X(o0 - 3), t1 - 3.5, X(o0 + 6), o1 - 2], [X(o0 - 1), o1 + 1], [X(o0 - 7), t1 + L * 0.6, X(t0), t1 + L * 0.62], [X(i0 + 9), t1 + L, X(i0 - 3), i1 + 2]);
  line(g, 'rgba(60,34,40,0.8)', 1.8, [X(o0 - 1), o1 + 2], [X(o0 - 8), b1, X(b0), b1 + 0.5], [X(b0 - 10), b1 + 1, X(i0 + 12), b1 - 1.5]); // mí dưới
  line(g, LN, 1.6, [X(i0 + 9), t1 - 4], [X(t0), t1 - 10, X(o0 - 2), t1 - 5]); // nếp mí
}
function nose(g, tipY, side = 1) { // sống mũi thẳng: bóng một bên, chóp và cánh mũi
  fill(g, `rgba(${SH},0.2)`, [128 + side * 5, 128], [128 + side * 9, 150, 128 + side * 11, tipY - 5], [128 + side * 5, tipY + 1], [128 + side * 3, tipY - 16]);
  line(g, LN, 2, [128 + side * 6, tipY - 26], [128 + side * 11, tipY - 10, 128 + side * 11, tipY - 5]);
  line(g, LN, 2.2, [122, tipY], [128, tipY + 4, 134, tipY]); both((X) => line(g, LN, 1.8, [X(12), tipY - 7], [X(14.5), tipY - 1, X(8), tipY]));
}
export const REF_FACE = {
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
  // Saitama (mặt nghiêm): mày đen mảnh chau xếch, mí trên đậm kéo dài, lòng trắng to, tròng nhỏ tối, mũi dài, miệng mím hơi trễ, má hóp
  saitama(g) {
    both((X, s) => {
      eye(g, X, s, { in: [17, 144], top: [44, 128], out: [80, 127], bot: [52, 152], x: 44, y: 137, rx: 9, ry: 10.5, iris: ['#0e0a0c', '#1a1214', '#4a3a36'], pupil: 4.2, lid: 7.5 });
      fill(g, INK, [X(9), 129], [X(8), 122], [X(44), 108, X(88), 95], [X(89), 98.5], [X(48), 114, X(9), 129]);
      line(g, LN, 1.9, [X(24), 159], [X(44), 164, X(66), 158]); // bọng dưới mắt
      line(g, LN, 2, [X(6), 118], [X(8), 110, X(5), 103]);      // nếp chau
      fill(g, `rgba(${SH},0.17)`, [X(96), 158], [X(76), 184, X(60), 232], [X(80), 226, X(100), 190]); line(g, LN, 1.8, [X(84), 172], [X(72), 190, X(64), 212]); // má hóp
    });
    nose(g, 184); line(g, LN, 2, [121, 134], [118, 146, 120, 158]);
    line(g, '#40201e', 3.2, [108, 212], [118, 208, 128, 208.5], [139, 208, 149, 212]); line(g, LN, 2, [118, 222], [128, 224.5, 138, 222]); soft(g, 128, 222, 15, 5, SH, 0.3);
  },
  // Saitama tung chiêu nghiêm túc: mày dày hơn, hạ sát mắt, mắt nheo tròng nhỏ, bóng tối phủ hốc mắt, nghiến răng
  saitama_s(g) {
    both((X, s) => {
      soft(g, X(46), 128, 48, 26, '70,30,30', 0.34);
      eye(g, X, s, { in: [16, 146], top: [44, 133], out: [82, 128], bot: [52, 151], x: 43, y: 140, rx: 7.5, ry: 8.5, iris: ['#0e0a0c', '#1a1214', '#4a3a36'], pupil: 3.4, lid: 8 });
      fill(g, INK, [X(7), 137], [X(6), 126], [X(44), 112, X(90), 92], [X(92), 98], [X(50), 121, X(7), 137]);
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
};
REF_FACE.davidskel = REF_FACE.david;
