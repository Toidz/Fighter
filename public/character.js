// Nhân vật anime dựng bằng hình khối + cel-shading, khung xương thủ tục và animation theo từng vũ khí.
import * as THREE from 'three';
import { toon, M, G, put, outlined, canvasTex, headGeo, HEADS } from './gfx.js';
import { COSTUMES, dressCostume } from './costumes.js';
import { moonSword } from './moonblade.js';
import { kaidoClub } from './kaido.js';
import { REF_FACE } from './faces.js';
import { customHair, FACE_PAINT, ninBand, strawHat, strawScar } from './heads.js';

const S = window.SHARED;
const col = (c) => new THREE.Color(c);
const darker = (c, f = 0.7) => '#' + col(c).multiplyScalar(f).getHexString();

/* ---------------------------------------------------------------- Mặt anime */
// Nét mặt riêng theo nhân vật cosplay (giống nguyên tác):
// eye: round | sharp | narrow | wide · brow: flat | thick | angry | forked | curl · mouth: neutral | smile | grin | smirk | frown
// pupil: dot (đồng tử nhỏ) | sharingan · marks: scarL (sẹo dọc mắt trái, nhắm) | kakashi (sẹo dọc mắt trái, mắt mở sharingan) | lipscar | bags | tear
const FACE_STYLE = {
  threeblade: { eye: 'sharp', brow: 'angry', mouth: 'frown', marks: ['scarL'], eyeColor: '#1e1a1a', iris: 0.78, browColor: '#24402c' },
  strawhat: { eye: 'none', brow: 'none', mouth: 'none', px: 512 }, // mắt tròn, miệng cười và sẹo vẽ trong FACE_PAINT
  cook: { px: 512 }, // vẽ riêng trong sanjiFace
  scout: { eye: 'sharp', brow: 'angry', mouth: 'frown', iris: 1.16, browColor: '#2a1c14' },
  bladecaptain: { eye: 'narrow', brow: 'flat', mouth: 'frown', marks: ['bags'] },
  orangegi: { px: 512 }, // vẽ riêng trong gokuFaceRef (ảnh mặt nét gấp đôi)
  prince: { eye: 'sharp', brow: 'angry', mouth: 'frown' },
  foxninja: { own: 1, px: 512 }, avenger: { own: 1, px: 512 }, crowcloak: { own: 1, px: 512 }, // vẽ trọn mặt trong faces.js
  waterblade: { own: 1, px: 512 }, thunder: { own: 1, px: 512 }, muzan: { own: 1, px: 512 }, soundpillar: { own: 1, px: 512 },
  copyninja: { eye: 'none', brow: 'none', mouth: 'none', px: 512 }, // vẽ trong FACE_PAINT; miệng khuất sau khẩu trang
  muzandemon: { eye: 'sharp', brow: 'angry', mouth: 'smirk', eyeColor: '#ff1a2a', browColor: '#d8d8e2', iris: 1.0 }, // gân đỏ trên mặt vẽ trong FACE_PAINT
  moonblade: { eye: 'none', brow: 'none', mouth: 'none', px: 768 }, // sáu mắt vẽ trong moonFace (moonblade.js)
  moonbladex: { eye: 'none', brow: 'none', mouth: 'none', px: 768 },
  david: { own: 1, px: 512 }, davidskel: { own: 1, px: 512 }, // vẽ trọn mặt trong faces.js
  yuta: { own: 1, px: 512 },
  aki: { own: 1, px: 512 },
  toji: { own: 1, px: 512 },
  satoru: { own: 1, px: 512 },
  akaza: { eye: 'none', brow: 'none', mouth: 'none', px: 512 }, // vẽ hết trong FACE_PAINT; px: cỡ ảnh mặt (nét hơn để đọc được chữ trong mắt)
  sylas: { eye: 'sharp', brow: 'angry', mouth: 'none', browColor: '#1e120c' },
  yasuo: { eye: 'sharp', brow: 'flat', mouth: 'frown', browColor: '#14111a', iris: 1.05 },
  honglien: { eye: 'sharp', brow: 'flat', mouth: 'none', browColor: '#121016', iris: 1.08, eyeColor: '#5a3424' },
  thachphong: { eye: 'sharp', brow: 'angry', mouth: 'frown', browColor: '#2a140a', iris: 1.05 },
  yone: { eye: 'sharp', brow: 'angry', mouth: 'frown', browColor: '#17141c', iris: 1.05 },
  yangjian: { own: 1, px: 512 },
  qinshi: { eye: 'sharp', brow: 'flat', mouth: 'smirk', browColor: '#2a1c44' },
  lucius: { eye: 'sharp', brow: 'flat', mouth: 'neutral', browColor: '#9aa4b8', iris: 1.1, eyeColor: '#7f86a8' },
  ekko: { eye: 'sharp', brow: 'flat', mouth: 'grin', browColor: '#2a1a12', iris: 1.05 },
  chaukungfu: { eye: 'sharp', brow: 'flat', mouth: 'smirk', browColor: '#141216' },
  monkeyking: { eye: 'sharp', brow: 'flat', mouth: 'smirk', browColor: '#a8742a', iris: 1.1 },
  leesin: { eye: 'sharp', brow: 'angry', mouth: 'frown', browColor: '#1a1612' },
  quanvu: { eye: 'narrow', brow: 'thick', mouth: 'none', browColor: '#141014' },
  ichigo: { eye: 'sharp', brow: 'angry', mouth: 'frown', browColor: '#e0702a' },
  ichigobankai: { eye: 'sharp', brow: 'angry', mouth: 'frown', browColor: '#e0702a' },
  saitama: { own: 1, px: 512 }, // mặt nghiêm, vẽ trọn trong faces.js
  saitama_s: { own: 1, px: 512 }, // mặt nghiêm túc khi tung chiêu (Fighter.setExpr)
  deku: { eye: 'round', brow: 'thick', mouth: 'neutral', browColor: '#163a2c', iris: 1.22 }, // tàn nhang vẽ trong FACE_PAINT
  jotaro: { eye: 'sharp', brow: 'angry', mouth: 'neutral', browColor: '#141218' },
  captain: { eye: 'sharp', brow: 'flat', mouth: 'neutral', browColor: '#8a6a30', iris: 1.0 }, // mặt nạ xanh vẽ trong FACE_PAINT
  hulk: { eye: 'sharp', brow: 'angry', mouth: 'none', browColor: '#0e1a0c', eyeColor: '#2a8a1a', iris: 0.85 }, // miệng gầm vẽ trong FACE_PAINT
  viego: { eye: 'sharp', brow: 'flat', mouth: 'neutral', browColor: '#c8d2d6', eyeColor: '#3affc8', iris: 1.0 },
  sukuna: { own: 1, px: 512 },
  kaido: { own: 1, px: 512 },
  gokublack: { px: 512 }, // vẽ riêng trong gokuFaceRef(evil)
  broly: { px: 512 }, // vẽ riêng trong brolyFace
  jiren: { px: 512 }, // vẽ riêng trong jirenFace
  gokussj4: { px: 512 }, // vẽ riêng trong ssj4Face
  thor: { px: 512 }, // vẽ riêng trong thorFace
  geto: { own: 1, px: 512 },
  jinwoo: { own: 1, px: 512 }, // vẽ trọn mặt trong faces.js
  starplat: { eye: 'sharp', brow: 'angry', mouth: 'none', browColor: '#241c48', eyeColor: '#8ae8ff', iris: 0.85 }, // Stand của Jotaro: miệng gào vẽ trong FACE_PAINT
};
// thư ký của Anh Thuận: mắt đuôi mèo kẻ viền, phấn mắt, môi đỏ căng, nốt ruồi duyên
for (const k of ['sec_pen', 'sec_book', 'sec_bottle']) FACE_STYLE[k] = { eye: 'sharp', mouth: 'redlips', marks: ['shadow', 'wing', 'mole'], iris: 1.08 };
// mặt Goku theo ảnh mẫu: lông mày đen rất dày chau gắt (đầu mày trong chúi sát sống mũi), mí trên đen đậm vát xuống phía trong, lòng trắng to,
// đồng tử đen nhỏ (dạng biến hình: tròng màu + đồng tử đen), nếp chau giữa trán, mũi nhọn nét gãy, miệng nghiêm mím ngắn.
// Không lông mày (SSJ3): gờ chân mày nổi. mood 'smile' (Blue): nét mặt dịu lại, mỉm cười.
// evil (Black Goku, theo ảnh): mắt hẹp sắc lẹm, đồng tử nhỏ sát mí, mày chau gắt sát mắt, cười nhếch một bên ngạo nghễ, má đổ bóng
// mặt Goku SSJ4 (theo ảnh): mắt hẹp dài viền đỏ, tròng vàng nhỏ, lông mày đen rậm ép sát mắt, sống mũi thẳng, miệng mím nghiêm
function ssj4Face(g, p) {
  const INK = '#120c12', LN = 'rgba(112,56,38,0.78)', RED = '#b01c30';
  const path = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
  const poly = (pts, fill) => { path(pts); g.closePath(); g.fillStyle = fill; g.fill(); };
  const stroke = (c, w, ...pts) => { path(pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    poly([[X(10), 128], [X(92), 108], [X(96), 140], [X(72), 166, X(14), 160]], 'rgba(150,62,48,0.2)'); // hốc mắt sâu
    poly([[X(13), 154], [X(17), 140], [X(80), 122], [X(92), 126], [X(78), 154], [X(46), 165, X(13), 154]], RED); // viền đỏ quanh mắt
    const eye = [[X(20), 151], [X(24), 142], [X(78), 130], [X(68), 150], [X(44), 158, X(20), 151]];
    poly(eye, '#f6f1ec');
    g.save(); path(eye); g.closePath(); g.clip();
    const ex = X(46), ey = 145;
    g.fillStyle = darker(p.eye, 0.45); g.beginPath(); g.arc(ex, ey, 10.5, 0, 7); g.fill();
    g.fillStyle = p.eye; g.beginPath(); g.arc(ex, ey, 8.6, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(ex, ey, 4.2, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex - s * 2 - 1, ey - 4, 2, 0, 7); g.fill();
    g.restore();
    stroke(INK, 6.5, [X(17), 141], [X(46), 135], [X(82), 123]); // mí trên
    stroke(RED, 3.2, [X(13), 154], [X(46), 165, X(78), 154], [X(92), 127]); // mép đỏ dưới hất lên đuôi mắt
    stroke(INK, 2, [X(68), 150], [X(44), 158, X(22), 152]);
    poly([[X(8), 140], [X(5), 119], [X(34), 116], [X(82), 92], [X(101), 101], [X(94), 110], [X(56), 122], [X(18), 143]], INK); // lông mày
    stroke(LN, 2.2, [X(84), 168], [X(74), 196, X(62), 208]); // gò má
  }
  stroke(LN, 2.6, [120, 133], [117, 116]); stroke(LN, 2.6, [136, 133], [139, 116]); stroke(LN, 2, [112, 106], [128, 114, 144, 106]); // nếp chau mày
  stroke(LN, 2.4, [136, 146], [138, 172], [143, 182]); poly([[136, 148], [143, 180], [134, 184]], 'rgba(150,70,48,0.22)'); // sống mũi
  stroke(LN, 3, [116, 184], [122, 190, 128, 187]); stroke(LN, 3, [128, 187], [134, 190, 141, 183]); // chóp và cánh mũi
  stroke('#5a2622', 4, [106, 213], [117, 208], [128, 210]); stroke('#5a2622', 4, [128, 210], [139, 208], [150, 213]); // miệng mím
  poly([[114, 219], [128, 216, 142, 219], [128, 228, 114, 219]], 'rgba(160,70,55,0.3)'); // môi dưới
  stroke(LN, 2, [120, 236], [128, 239, 136, 236]);
}
// mặt Thor (theo ảnh): phong trần – mắt xanh xám sâu, mày rậm ngang, nếp trán, vết xước, râu quai nón lún phún và ria rậm
function thorFace(g, p) {
  const LN = 'rgba(112,58,40,0.7)', HAIR = '#8a6636';
  const path = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
  const poly = (pts, fill) => { path(pts); g.closePath(); g.fillStyle = fill; g.fill(); };
  const stroke = (c, w, ...pts) => { path(pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647; // ngẫu nhiên cố định cho sợi râu
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    poly([[X(8), 134], [X(48), 122, X(86), 132], [X(80), 164], [X(44), 172, X(10), 160]], 'rgba(135,70,55,0.2)'); // hốc mắt
    // râu quai nón: mảng màu rồi rắc sợi
    poly([[X(104), 150], [X(92), 190, X(68), 192], [X(44), 196, X(30), 206], [X(30), 226], [X(20), 236, 128, 234], [128, 256], [X(76), 256], [X(108), 214]], 'rgba(120,86,46,0.5)');
    for (let i = 0; i < 260; i++) {
      const u = rnd(), v = rnd(), x = 26 + u * 82, top = x > 60 ? 188 - (x - 60) * 0.8 : 232 - (x - 26) * 1.3, y = top + v * (256 - top);
      stroke(i % 4 ? 'rgba(112,78,40,0.75)' : 'rgba(208,172,110,0.8)', 1.3, [X(x), y], [X(x - 2), y + 5]);
    }
    const eye = [[X(24), 147], [X(44), 134, X(70), 144], [X(48), 157, X(24), 147]];
    poly(eye, '#f2ece8');
    g.save(); path(eye); g.closePath(); g.clip();
    g.fillStyle = darker(p.eye, 0.5); g.beginPath(); g.arc(X(46), 146, 9, 0, 7); g.fill();
    g.fillStyle = p.eye; g.beginPath(); g.arc(X(46), 146, 7.4, 0, 7); g.fill();
    g.fillStyle = '#14100e'; g.beginPath(); g.arc(X(46), 146, 3.6, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(46) - s * 2 - 1, 143, 1.8, 0, 7); g.fill();
    g.restore();
    stroke('#2e1a10', 4.4, [X(22), 147], [X(44), 133, X(73), 143]); // mí trên
    stroke(LN, 1.8, [X(68), 147], [X(48), 157, X(28), 150]);
    stroke('rgba(112,58,40,0.35)', 1.4, [X(32), 161], [X(48), 165, X(64), 158]); // bọng mắt
    poly([[X(10), 134], [X(12), 123], [X(48), 116, X(84), 121], [X(90), 130], [X(50), 126, X(14), 136]], '#6e4c24'); // lông mày
    for (let i = 0; i < 34; i++) { const t = rnd(), x = 12 + t * 72, y = 131 - 9 * t + rnd() * 4 - 2; stroke(i % 3 ? '#8a6432' : '#4e3418', 1.2, [X(x), y], [X(x + 7), y - 3]); }
    stroke('rgba(112,58,40,0.4)', 1.6, [X(18), 172], [X(28), 186, X(36), 194]); // rãnh mũi má
  }
  stroke(LN, 2.4, [119, 130], [116, 112]); stroke(LN, 2.4, [137, 130], [140, 112]); // nếp chau
  stroke('rgba(112,58,40,0.25)', 1.8, [92, 100], [128, 94, 164, 100]); // nếp trán
  stroke('rgba(150,40,36,0.8)', 2.6, [164, 78], [176, 96, 180, 112]); stroke('rgba(150,40,36,0.65)', 2, [62, 164], [72, 178]); // vết xước
  stroke(LN, 2.2, [120, 134], [117, 164, 114, 178]); stroke(LN, 3, [114, 180], [128, 190, 142, 180]); // sống và chóp mũi
  poly([[128, 196], [106, 195, 92, 216], [110, 209, 128, 209], [146, 209, 164, 216], [150, 195, 128, 196]], HAIR); // ria
  for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1, t = rnd(); stroke(i % 5 ? '#a8854c' : '#5e4320', 1.3, [128 + s * t * 34, 197 + t * t * 14 + rnd() * 7], [128 + s * (t * 34 + 9), 204 + t * t * 18 + rnd() * 6]); }
  stroke('#6a2e28', 3.4, [108, 217], [128, 213, 148, 217]); // môi mím
  poly([[112, 221], [128, 219, 144, 221], [128, 231, 112, 221]], '#b0685a');
  poly([[106, 232], [128, 228, 150, 232], [142, 256], [114, 256]], 'rgba(132,96,50,0.85)'); // râu dưới môi
}
function gokuFaceRef(g, p, evil = false) {
  const INK = '#150e16', LN = 'rgba(120,62,40,0.78)', smile = p.mood === 'smile', dark = new THREE.Color(p.eye).getHSL({}).l < 0.2;
  const brow = dark ? '#141018' : darker(p.hairColor, 0.62);
  const path = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
  const poly = (pts, fill) => { path(pts); g.closePath(); g.fillStyle = fill; g.fill(); };
  const stroke = (c, w, ...pts) => { path(pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const soft = (x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const lift = smile ? 4 : evil ? -7 : 0; // mặt dịu: mí và mày nâng lên, bớt chau · Black Goku: mí trên hạ xuống, mắt hẹp
  if (evil) poly([[34, 118], [50, 168], [70, 210], [98, 238], [62, 230], [38, 192]], 'rgba(160,80,45,0.12)'); // bóng đổ một bên má
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    poly([[X(14), 158], [X(22), 166], [X(70), 164], [X(90), 146], [X(84), 166], [X(40), 175, X(18), 168]], 'rgba(170,95,55,0.12)'); // hốc mắt
    // lòng trắng: góc trong vuông, mép trên vát xuống phía sống mũi, đáy cong
    const eb = evil ? 153 : 156, eye = [[X(16), eb], [X(18), 136 - lift], [X(82), 118 - lift], [X(87), 134], [X(64), evil ? 158 : 163, X(16), eb]];
    poly(eye, '#ffffff');
    g.save(); path(eye); g.closePath(); g.clip();
    const ex = X(44), ey = evil ? 146 : 144;
    if (dark) { g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey, evil ? 6.5 : 9.5, evil ? 8.5 : 13, 0, 0, 7); g.fill(); }
    else { // tròng màu viền tối, đồng tử đen nhỏ
      g.fillStyle = darker(p.eye, 0.45); g.beginPath(); g.ellipse(ex, ey, 12.5, 14.5, 0, 0, 7); g.fill();
      const gr = g.createLinearGradient(0, ey - 12, 0, ey + 12); gr.addColorStop(0, darker(p.eye, 0.6)); gr.addColorStop(0.55, p.eye); gr.addColorStop(1, '#ffffff');
      g.fillStyle = gr; g.beginPath(); g.ellipse(ex, ey, 10.8, 12.8, 0, 0, 7); g.fill();
      g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey - 1, 4.6, 6.6, 0, 0, 7); g.fill();
    }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex - s * 2 - 1, ey - (evil ? 4 : 6), evil ? 1.8 : 2.6, 0, 7); g.fill();
    g.fillStyle = 'rgba(60,40,70,0.28)'; g.fillRect(X(10) - 60, 112, 140, 16); // bóng mí trên đổ xuống lòng trắng
    g.restore();
    stroke(INK, 9, [X(11), 142], [X(17), 135 - lift], [X(88), 115 - lift]); // mí trên đen đậm
    stroke(INK, 3.4, [X(87), 117 - lift], [X(90), 127], [X(85), 138]); // đuôi mắt
    stroke(INK, 2.4, [X(83), evil ? 139 : 142], [X(64), evil ? 158 : 163, X(42), evil ? 157 : 162]); // mi dưới
    stroke(LN, 2, [X(24), 168], [X(44), 173, X(66), 168]); // nếp dưới mắt
    if (p.brows !== 0) { // lông mày dày gấp khúc: đầu trong thấp sát mắt, đuôi vút lên
      poly(smile ? [[X(10), 120], [X(10), 104], [X(52), 92], [X(96), 88], [X(94), 99], [X(50), 105], [X(18), 124]]
        : evil ? [[X(7), 132], [X(2), 116], [X(46), 99], [X(99), 85], [X(101), 97], [X(54), 111], [X(18), 135]]
        : [[X(7), 127], [X(3), 111], [X(46), 94], [X(98), 79], [X(100), 91], [X(54), 106], [X(18), 130]], brow);
    } else { // SSJ3: không lông mày, gờ chân mày nổi
      stroke('rgba(150,80,50,0.75)', 3.4, [X(6), 122], [X(40), 108, X(90), 104]);
      poly([[X(8), 124], [X(40), 110, X(90), 106], [X(84), 113], [X(40), 116, X(12), 130]], 'rgba(170,95,55,0.28)');
    }
  }
  if (!smile) { stroke(LN, 2.4, [121, 126], [119, 110]); stroke(LN, 2.4, [135, 126], [137, 110]); stroke(LN, 2, [128, 112], [128, 100]); } // nếp chau giữa trán
  stroke(LN, 2.6, [134, 160], [141, 177], [129, 182]); // bóng sống mũi
  if (evil) { // cười nhếch một bên: khoé trái nhân vật kéo cao, có lúm má
    stroke(INK, 3.6, [109, 208], [131, 212, 151, 198]); stroke(INK, 2.4, [149, 195], [156, 200]); stroke(INK, 2, [109, 206], [106, 209]);
    stroke(LN, 2.2, [158, 188], [163, 198]); stroke(LN, 2.2, [121, 221], [130, 223, 138, 219]);
  } else if (smile) { // mỉm cười nhẹ
    stroke(INK, 3.4, [110, 204], [128, 213, 148, 202]); stroke(INK, 2.2, [146, 199], [151, 203]); stroke(INK, 2.2, [110, 201], [107, 205]);
    stroke(LN, 2.2, [120, 222], [128, 225, 137, 222]);
  } else { // miệng nghiêm mím ngắn, khoé hơi trễ
    stroke(INK, 3.6, [111, 208], [128, 205, 145, 208]); stroke(INK, 2, [110, 207], [108, 211]); stroke(INK, 2, [146, 207], [148, 211]);
    stroke(LN, 2.4, [119, 221], [128, 223, 137, 221]);
  }
  soft(70, 184, 18, '255,120,110', 0.08); soft(186, 184, 18, '255,120,110', 0.08);
}
// mặt Broly theo ảnh: dạng thường – mày đen rậm chau, mắt sắc đồng tử đen, miệng mím; mood 'rage' (Legendary Super Saiyan) – mắt trắng dã không đồng tử
// phát sáng, mày chau gắt, nếp nhăn giận dữ trên trán và sống mũi, miệng há gầm lộ hai hàm răng
function brolyFace(g, p) {
  const rage = p.mood === 'rage', INK = '#140c0e', LN = 'rgba(110,55,30,0.8)', brow = rage ? darker(p.hairColor, 0.5) : '#141014';
  const path = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
  const poly = (pts, fill) => { path(pts); g.closePath(); g.fillStyle = fill; g.fill(); };
  const stroke = (c, w, ...pts) => { path(pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const soft = (x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    poly([[X(14), 160], [X(22), 168], [X(70), 166], [X(90), 148], [X(84), 168], [X(40), 177, X(18), 170]], 'rgba(150,75,40,0.14)'); // hốc mắt
    const eye = rage ? [[X(16), 152], [X(18), 141], [X(82), 126], [X(87), 137], [X(62), 158, X(16), 152]] : [[X(16), 154], [X(18), 139], [X(80), 123], [X(86), 136], [X(62), 160, X(16), 154]];
    poly(eye, '#ffffff');
    if (!rage) {
      g.save(); path(eye); g.closePath(); g.clip();
      g.fillStyle = INK; g.beginPath(); g.ellipse(X(44), 145, 8.5, 11.5, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(44) - s * 2 - 1, 139, 2.2, 0, 7); g.fill();
      g.fillStyle = 'rgba(60,40,60,0.26)'; g.fillRect(X(10) - 60, 116, 140, 14); g.restore();
    } else soft(X(48), 142, 30, '210,255,170', 0.4); // mắt trắng dã phát sáng
    stroke(INK, 9, [X(11), 144], [X(17), rage ? 139 : 137], [X(88), rage ? 123 : 120]); // mí trên
    stroke(INK, 3.2, [X(87), rage ? 124 : 121], [X(90), 130], [X(85), 140]);
    stroke(INK, 2.4, [X(84), 141], [X(64), rage ? 159 : 161, X(42), rage ? 158 : 160]);
    if (p.brows !== 0) poly(rage ? [[X(6), 136], [X(1), 118], [X(46), 100], [X(100), 86], [X(102), 99], [X(54), 114], [X(16), 139]]
      : [[X(7), 130], [X(3), 113], [X(46), 97], [X(98), 84], [X(100), 96], [X(54), 109], [X(18), 133]], brow);
    if (rage) { stroke(LN, 2.4, [X(20), 92], [X(56), 78, X(92), 80]); stroke(LN, 2, [X(98), 150], [X(92), 176], [X(78), 198]); } // nếp trán, nếp má căng
  }
  stroke(LN, 2.4, [121, 128], [118, 110]); stroke(LN, 2.4, [135, 128], [138, 110]); stroke(LN, 2, [128, 114], [128, 98]); // nếp chau giữa trán
  stroke(LN, 2.6, [134, 160], [141, 177], [129, 182]); // bóng sống mũi
  if (rage) { // miệng há gầm, lộ hai hàm răng
    stroke(LN, 2.2, [118, 160], [122, 170]); stroke(LN, 2.2, [138, 160], [134, 170]); // nếp nhăn sống mũi
    poly([[98, 196], [128, 190, 158, 196], [154, 232, 128, 236], [102, 232, 98, 196]], '#4a0e10');
    poly([[101, 197], [128, 192, 155, 197], [152, 207], [128, 204, 104, 207]], '#ffffff');
    poly([[106, 228], [128, 233, 150, 228], [148, 221], [128, 225, 108, 221]], '#f4f0ea');
    for (let i = 1; i < 6; i++) { const x = 104 + i * 8.4; stroke('rgba(120,90,80,0.6)', 1.2, [x, 199], [x, 206]); }
    poly([[112, 222], [128, 214, 144, 222], [128, 226]], '#a83a40');
    stroke(INK, 3, [98, 196], [128, 189, 158, 196]); stroke(INK, 2.6, [102, 232], [128, 238, 154, 232]);
  } else { // miệng mím, khoé hơi trễ
    stroke(INK, 3.6, [110, 208], [128, 206, 146, 209]); stroke(INK, 2, [109, 207], [107, 211]); stroke(INK, 2, [147, 208], [149, 212]);
    stroke(LN, 2.4, [119, 222], [128, 224, 137, 222]);
  }
}
// mặt Jiren theo ảnh: hai mắt đen to hình hạnh nhân xếch lên, đồng tử xám nhạt, gờ chân mày trũng (không lông mày), mũi chỉ hai khe nhỏ, miệng mím trễ
// Sanji (theo ảnh mẫu): mắt trái sắc mí nặng, lông mày xoắn ốc; mắt phải khuất sau mái tóc; ria lún phún, chòm râu nhọn dưới cằm, râu chân lún phún quanh hàm
function sanjiFace(g, p) {
  const INK = '#1a120c', LN = 'rgba(120,70,40,0.7)', BEARD = '#3a2814';
  const path = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
  const poly = (pts, fill) => { path(pts); g.closePath(); g.fillStyle = fill; g.fill(); };
  const stroke = (c, w, ...pts) => { path(pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  for (const s of [-1, 1]) { // s = 1: nửa phải ảnh = mắt trái nhân vật (lộ ra); s = -1: mắt phải (sau mái tóc)
    const X = (d) => 128 + s * d, eye = [[X(22), 141], [X(30), 129, X(52), 125], [X(70), 122, X(80), 131], [X(62), 146, X(24), 141]];
    poly(eye, '#ffffff');
    g.save(); path(eye); g.closePath(); g.clip();
    g.fillStyle = '#3a6ab8'; g.beginPath(); g.arc(X(50), 134, 7.5, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(X(50), 134, 4, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(50) - 2, 131, 1.8, 0, 7); g.fill();
    g.fillStyle = 'rgba(60,40,30,0.22)'; g.fillRect(X(0) - 90, 118, 180, 9); g.restore();
    stroke(INK, 5.5, [X(19), 140], [X(30), 126, X(52), 122], [X(72), 119, X(83), 129]); // mí trên dày
    stroke(INK, 2, [X(28), 143], [X(56), 146, X(76), 136]);                                 // mí dưới
    // lông mày: từ đuôi mắt vắt vào trong, đầu mày cuộn thành vòng xoắn ốc hướng lên trán
    path([[X(88), 113], [X(60), 101, X(34), 104]]); g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke();
    const cx = X(30), cy = 94; g.beginPath();
    for (let i = 0; i <= 50; i++) { const a = Math.PI * 0.5 + s * (i / 50) * Math.PI * 3.3, r = 10 - (i / 50) * 8.5, x = cx + Math.cos(a) * r * s, y = cy + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.lineWidth = 3; g.stroke();
  }
  stroke(LN, 2.2, [131, 146], [136, 168], [126, 172]);                       // sống mũi
  stroke(LN, 1.8, [200, 176], [192, 192]); stroke(LN, 1.8, [56, 176], [64, 192]); // nếp má
  stroke(INK, 3, [108, 204], [128, 201, 148, 205]);                           // miệng mím, hơi trễ
  stroke(LN, 2, [120, 213], [128, 215, 136, 213]);                            // môi dưới
  // râu chân lún phún quanh miệng và dọc hàm
  g.fillStyle = 'rgba(70,45,25,0.35)';
  for (let i = 0; i < 260; i++) { const a = Math.random() * Math.PI, r = 44 + Math.random() * 34, x = 128 + Math.cos(a) * r * 1.15, y = 196 + Math.sin(a) * r * 0.72; if (y > 196 && Math.abs(x - 128) > 10) g.fillRect(x, y, 1.6, 1.6); }
  for (let i = 0; i < 40; i++) { const x = 104 + Math.random() * 48, y = 194 + Math.random() * 5; if (Math.abs(x - 128) > 4) g.fillRect(x, y, 1.6, 1.6); } // ria mép
  // chòm râu: vạch mảnh dưới môi rồi bè ra thành mũi nhọn ở cằm
  poly([[126, 217], [130, 217], [131, 228], [140, 234], [128, 252], [116, 234], [125, 228]], BEARD);
  stroke('rgba(255,255,255,0.18)', 1.2, [128, 230], [128, 246]);
}
function jirenFace(g) {
  const INK = '#0e0a12', LN = 'rgba(92,76,112,0.85)';
  const path = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
  const poly = (pts, fill) => { path(pts); g.closePath(); g.fillStyle = fill; g.fill(); };
  const stroke = (c, w, ...pts) => { path(pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d;
    poly([[X(6), 140], [X(12), 124], [X(96), 92], [X(104), 130], [X(78), 170], [X(30), 172, X(6), 140]], 'rgba(105,86,135,0.2)'); // hốc mắt
    const eye = [[X(15), 152], [X(30), 126, X(92), 113], [X(90), 156, X(52), 167], [X(24), 170, X(15), 152]];
    poly(eye, '#6c6676');
    g.save(); path(eye); g.closePath(); g.clip();
    g.fillStyle = INK; g.beginPath(); g.ellipse(X(47), 147, 16, 19, 0, 0, 7); g.fill(); // tròng đen lớn
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(47) - s * 4 - 3, 143, 3, 0, 7); g.fill();
    g.restore();
    stroke(INK, 8, [X(13), 152], [X(30), 126, X(95), 110]); // mí trên
    stroke(INK, 3, [X(15), 153], [X(26), 171, X(52), 168], [X(90), 157, X(94), 112]);
    poly([[X(5), 138], [X(3), 122], [X(36), 112], [X(98), 86], [X(108), 96], [X(52), 122], [X(16), 144]], 'rgba(120,100,150,0.55)'); // gờ chân mày chau gắt
    stroke(LN, 3.6, [X(5), 139], [X(30), 122, X(108), 97]);
    stroke(LN, 2.2, [X(34), 180], [X(58), 182, X(84), 168]); // nếp dưới mắt
    stroke(LN, 2, [X(80), 186], [X(72), 208, X(54), 224]); // gò má
  }
  stroke(LN, 3, [118, 130], [113, 112], [116, 96]); stroke(LN, 3, [138, 130], [143, 112], [140, 96]); stroke(LN, 2, [128, 124], [128, 108]); // nếp chau
  stroke(LN, 2.2, [122, 140], [120, 168, 118, 184]); stroke(LN, 2.2, [134, 140], [136, 168, 138, 184]); // sống mũi
  stroke(LN, 3, [118, 188], [123, 191, 126, 188]); stroke(LN, 3, [130, 188], [133, 191, 138, 188]); // lỗ mũi
  stroke(INK, 3.6, [109, 213], [128, 205, 147, 213]); stroke(LN, 2.4, [118, 225], [128, 229, 138, 225]);
}
// mặt Vegeta theo ảnh: lông mày đen dày chau xếch sát mắt, mắt xếch hẹp lòng trắng to đồng tử nhỏ, nếp nhăn giữa trán, gò má sắc, nhếch mép ngạo nghễ
function vegetaFace(g, p) {
  const INK = '#171018', LN = 'rgba(110,58,36,0.85)', brow = darker(p.hairColor, 0.6);
  const path = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); };
  const poly = (pts, fill) => { path(pts); g.closePath(); g.fillStyle = fill; g.fill(); };
  const stroke = (c, w, ...pts) => { path(pts); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  for (const s of [-1, 1]) {
    const X = (d) => 128 + s * d, eye = [[X(17), 136], [X(84), 112], [X(80), 130, X(66), 141], [X(40), 149, X(22), 143]];
    poly([[X(74), 168], [X(92), 150], [X(96), 178], [X(80), 206]], 'rgba(170,95,50,0.2)'); // mảng tối dưới gò má
    poly([[X(17), 140], [X(24), 150], [X(66), 148], [X(82), 128], [X(74), 154], [X(40), 160, X(20), 152]], 'rgba(170,95,50,0.24)'); // hốc mắt
    poly(eye, '#ffffff');
    g.save(); path(eye); g.closePath(); g.clip();
    g.fillStyle = p.eye === '#1a1a1a' ? INK : p.eye; g.beginPath(); g.arc(X(42), 133, 9, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(X(42), 133, 4.6, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(42) - 3, 131, 2.2, 0, 7); g.fill();
    g.restore();
    stroke(INK, 6, [X(14), 138], [X(84), 112]); stroke(INK, 3, [X(84), 112], [X(80), 130, X(66), 141]); stroke(INK, 2.2, [X(62), 143], [X(40), 149, X(22), 143]);
    stroke(LN, 2.4, [X(20), 153], [X(38), 161, X(64), 154]); // nếp dưới mắt
    if (p.brows !== 0) poly([[X(8), 128], [X(14), 111], [X(60), 87], [X(98), 80], [X(92), 97], [X(56), 111], [X(16), 134]], brow);
    stroke(LN, 2.6, [X(6), 112], [X(10), 98], [X(7), 86]); stroke(LN, 2.2, [X(16), 100], [X(22), 88]); // chau mày
    stroke(LN, 2.6, [X(90), 160], [X(84), 178], [X(70), 196]); // gò má
  }
  poly([[128, 150], [143, 180], [130, 185]], 'rgba(170,95,50,0.28)'); stroke(LN, 3, [134, 150], [143, 180], [128, 185], [117, 180]); // mũi thẳng nhọn
  stroke(INK, 3.8, [100, 205], [112, 211], [134, 209], [160, 197]); stroke(INK, 2.6, [158, 190], [165, 196], [163, 203]); stroke(INK, 2.4, [97, 201], [101, 207]); // nhếch mép
  stroke(LN, 2.4, [116, 221], [129, 224, 142, 219]);
}
// tóc Goku: các gai nhọn lớn uốn cong. [hướng mọc x,y,z, dài, bán kính, độ cong, trục cong]
function gokuHair(head, color) {
  const R = 0.285, UP = new THREE.Vector3(0, 1, 0);
  const spike = (d, h, r, bend, axis = [1, 0, 0]) => {
    const v = new THREE.Vector3(...d).normalize(), geo = new THREE.ConeGeometry(r, h, 7, 10), pos = geo.attributes.position;
    const q = new THREE.Quaternion().setFromUnitVectors(UP, v), side = new THREE.Vector3(...axis).applyQuaternion(q.clone().invert());
    for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / h + 0.5, b = bend * t * t; pos.setXYZ(i, pos.getX(i) + side.x * b, pos.getY(i) + side.y * b, pos.getZ(i) + side.z * b); }
    geo.computeVertexNormals();
    const k = R - 0.05 + h / 2, m = put(head, M(geo, color, { outline: true, ot: 1.05 }), v.x * k, v.y * k, v.z * k);
    m.quaternion.copy(q);
    return m;
  };
  put(head, M(new THREE.SphereGeometry(0.294, 24, 16, 0, Math.PI * 2, 0, 1.0), color, { outline: true, ot: 1.04 }), 0, 0, 0, -0.1);
  put(head, M(new THREE.SphereGeometry(0.292, 24, 16, Math.PI, Math.PI, 0, 1.75), color, { outline: true, ot: 1.04 }), 0, 0, 0);
  // chỏm lớn cong vút lên bên phải của Goku và các gai trên đỉnh
  spike([-0.55, 1, -0.05], 0.68, 0.17, -0.2);
  spike([0.05, 1, -0.1], 0.46, 0.16, -0.13);
  spike([0.6, 0.85, -0.1], 0.36, 0.13, 0.06);
  // gai xoè hai bên (bên trái nhân vật 3 gai, bên phải 2 gai lớn)
  spike([1, 0.4, -0.12], 0.46, 0.13, 0.05, [0, 1, 0]);
  spike([1, -0.02, -0.2], 0.42, 0.12, 0.04, [0, 1, 0]);
  spike([0.85, -0.45, -0.35], 0.3, 0.1, 0.03, [0, 1, 0]);
  spike([-1, 0.34, -0.1], 0.52, 0.15, -0.09, [0, 1, 0]);
  spike([-1, -0.18, -0.2], 0.5, 0.13, -0.06, [0, 1, 0]);
  // sau gáy
  for (const [x, y, h, r] of [[0, 0.7, 0.42, 0.15], [-0.55, 0.45, 0.4, 0.13], [0.55, 0.45, 0.4, 0.13], [0, 0.1, 0.36, 0.13], [-0.45, -0.2, 0.3, 0.1], [0.45, -0.2, 0.3, 0.1]]) spike([x, y, -1], h, r, -0.05, [0, 1, 0]);
  // mái: các lọn dày rủ trước trán, lọn to nhất lệch phải nhân vật
  for (const [x, y, len, r, rz, bend] of [[-0.075, 0.2, 0.25, 0.082, 0.28, -0.05], [0.055, 0.215, 0.18, 0.068, -0.35, 0.04], [-0.18, 0.15, 0.2, 0.06, 0.75, -0.04], [0.17, 0.165, 0.19, 0.058, -0.85, 0.04], [0.0, 0.245, 0.13, 0.06, -0.05, 0]]) {
    const geo = new THREE.ConeGeometry(r, len, 6, 8), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / len + 0.5; pos.setX(i, pos.getX(i) - bend * t * t); }
    geo.computeVertexNormals();
    put(head, M(geo, color, { outline: true, ot: 1.06 }), x, y - len * 0.12, 0.262 - Math.abs(x) * 0.28, Math.PI - 0.38, 0, rz).scale.z = 0.45;
  }
}
const faceCache = new Map();
function faceTexture(p) {
  const st = FACE_STYLE[p.outfit] || {}, marks = st.marks || [];
  const key = [p.gender, p.eye, p.hairColor, p.brows === 0 ? 0 : 1, FACE_STYLE[p.outfit] ? p.outfit : '', p.mood || ''].join('|');
  if (faceCache.has(key)) return faceCache.get(key);
  const f = p.gender === 'f', px = st.px || 256;
  const tex = canvasTex(px, px, (g) => {
    g.scale(px / 256, px / 256);
    g.clearRect(0, 0, 256, 256);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (st.own) return REF_FACE[p.outfit](g, p);
    if (p.outfit === 'orangegi') return gokuFaceRef(g, p);
    if (p.outfit === 'gokublack') return gokuFaceRef(g, p, true);
    if (p.outfit === 'broly') return brolyFace(g, p);
    if (p.outfit === 'jiren') return jirenFace(g);
    if (p.outfit === 'cook') return sanjiFace(g, p);
    if (p.outfit === 'gokussj4') return ssj4Face(g, p);
    if (p.outfit === 'thor') return thorFace(g, p);
    if (p.outfit === 'prince') return vegetaFace(g, p);
    const soft = (x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const stroke = (c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q); g.stroke(); };
    for (const sx of [-1, 1]) soft(128 + sx * 66, 172, 24, '255,105,125', f ? 0.34 : st.mouth === 'grin' ? 0.2 : 0.13); // má hồng
    const E = st.eye || 'base';
    for (const sx of [-1, 1]) {
      const cx = 128 + sx * 51, cy = 135;
      let hw = f ? 30 : 27, up = f ? 30 : 20, dn = f ? 24 : 16, tilt = f ? 9 : 7, ir = f ? 20 : 14.5;
      if (E === 'round') { up *= 1.18; dn *= 1.12; tilt *= 0.4; ir *= 1.08; }
      else if (E === 'sharp') { up *= 0.72; dn *= 0.62; tilt *= 2.1; hw *= 1.06; ir *= 0.86; }
      else if (E === 'narrow') { up *= 0.55; dn *= 0.55; tilt *= 0.9; hw *= 1.04; ir *= 0.84; }
      else if (E === 'wide') { up *= 1.35; dn *= 1.25; tilt *= 0.6; ir *= 1.15; }
      ir *= st.iris || 1;
      const X = (d) => cx + sx * d; // d > 0: phía đuôi mắt
      if (marks.includes('shadow')) { soft(X(6), cy - 12, 36, '196,40,96', 0.42); soft(X(hw * 0.7), cy - 16, 20, '120,20,70', 0.35); } // phấn mắt
      const leftSide = sx > 0; // nửa ảnh bên phải = mắt trái của nhân vật
      if (E === 'none') { // mắt vẽ riêng trong FACE_PAINT
      } else if (leftSide && marks.includes('scarL')) { // Kiếm sĩ tam đao: mắt trái nhắm, sẹo dọc
        stroke('#2a1616', 3.2, [[X(-hw), cy + 2], [X(0), cy + 7, X(hw), cy + 1]]);
        stroke('#8a2a2a', 4.5, [[cx + 2, cy - 44], [cx - 1, cy, cx + 1, cy + 40]]); stroke('rgba(255,190,180,0.7)', 1.4, [[cx + 3, cy - 40], [cx, cy, cx + 2, cy + 36]]);
        for (let i = -3; i <= 3; i++) stroke('#8a2a2a', 2, [[cx - 6, cy + i * 11], [cx + 7, cy + i * 11 + 1]]);
      } else {
        const almond = () => { g.beginPath(); g.moveTo(X(-hw), cy + 5); g.bezierCurveTo(X(-hw * 0.7), cy - up, X(hw * 0.45), cy - up * 1.12, X(hw + 3), cy - tilt); g.bezierCurveTo(X(hw * 0.75), cy + dn * 0.9, X(-hw * 0.5), cy + dn * 1.12, X(-hw), cy + 5); g.closePath(); };
        const shar = st.pupil === 'sharingan' || (leftSide && marks.includes('kakashi'));
        const eyeC = leftSide && st.leftEye ? st.leftEye : st.eyeColor && (p.brows !== 0) ? st.eyeColor : p.eye;
        const iris = shar ? '#d0101a' : eyeC;
        g.save(); almond(); g.fillStyle = '#fbf7f6'; g.fill(); g.clip();
        const gr = g.createLinearGradient(0, cy - ir, 0, cy + ir);
        gr.addColorStop(0, '#140f1c'); gr.addColorStop(0.45, iris); gr.addColorStop(1, shar ? '#ff6a5a' : '#f4ecff');
        g.fillStyle = '#1c1420'; g.beginPath(); g.ellipse(cx, cy, ir + 1.5, ir * 1.14 + 1.5, 0, 0, 7); g.fill();
        g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, ir, ir * 1.14, 0, 0, 7); g.fill();
        if (shar) { // sharingan: vòng đen + 3 dấu phẩy
          g.strokeStyle = '#1a0a0a'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(cx, cy, ir * 0.58, ir * 0.66, 0, 0, 7); g.stroke();
          g.fillStyle = '#10080a'; g.beginPath(); g.arc(cx, cy, ir * 0.22, 0, 7); g.fill();
          for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.57, tx = cx + Math.cos(a) * ir * 0.58, ty = cy + Math.sin(a) * ir * 0.66; g.beginPath(); g.arc(tx, ty, ir * 0.15, 0, 7); g.fill(); stroke('#10080a', 2, [[tx, ty], [tx + Math.cos(a + 1.6) * ir * 0.3, ty + Math.sin(a + 1.6) * ir * 0.3]]); }
        } else if (st.pupil === 'sixeyes') { // Lục Nhãn: tròng xanh băng phát sáng, đồng tử bé, vân tia và đốm sao
          const rg = g.createRadialGradient(cx, cy, 1, cx, cy, ir * 1.1); rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.25, '#c8f6ff'); rg.addColorStop(0.6, eyeC); rg.addColorStop(1, leftSide && st.leftEye ? '#9a1a7a' : '#1a6ab8');
          g.fillStyle = rg; g.beginPath(); g.ellipse(cx, cy, ir, ir * 1.14, 0, 0, 7); g.fill();
          g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; g.beginPath(); g.moveTo(cx + Math.cos(a) * ir * 0.3, cy + Math.sin(a) * ir * 0.34); g.lineTo(cx + Math.cos(a) * ir * 0.9, cy + Math.sin(a) * ir); g.stroke(); }
          g.fillStyle = '#0a2a4a'; g.beginPath(); g.ellipse(cx, cy, ir * 0.17, ir * 0.22, 0, 0, 7); g.fill();
          g.fillStyle = '#ffffff'; for (const [dx, dy, r] of [[0.5, -0.1, 1.6], [-0.2, 0.55, 1.3], [-0.55, 0.15, 1.1]]) { g.beginPath(); g.arc(cx + dx * ir, cy + dy * ir, r, 0, 7); g.fill(); }
        } else {
          const pr = st.pupil === 'dot' ? 0.2 : 0.42;
          g.fillStyle = '#10101a'; g.beginPath(); g.ellipse(cx, cy, ir * pr, ir * (pr + 0.13), 0, 0, 7); g.fill();
          if (st.pupil === 'dot') { g.strokeStyle = '#e8401a'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, ir * 0.62, ir * 0.7, 0, 0, 7); g.stroke(); }
        }
        const sh = g.createLinearGradient(0, cy - up, 0, cy); sh.addColorStop(0, 'rgba(60,35,60,0.5)'); sh.addColorStop(1, 'rgba(60,35,60,0)'); g.fillStyle = sh; g.fillRect(cx - 40, cy - up - 4, 80, up + 4);
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx - ir * 0.36, cy - ir * 0.42, f ? 5.8 : E === 'sharp' || E === 'narrow' ? 3 : 4, 0, 7); g.fill(); g.beginPath(); g.arc(cx + ir * 0.4, cy + ir * 0.45, f ? 2.8 : 2, 0, 7); g.fill();
        g.restore();
        // mi trên (đậm ở đuôi), nếp mí, mi dưới
        g.fillStyle = '#241620'; g.beginPath(); g.moveTo(X(-hw), cy + 4); g.bezierCurveTo(X(-hw * 0.7), cy - up - 1, X(hw * 0.45), cy - up * 1.14, X(hw + (f ? 9 : 6)), cy - tilt - (f ? 4 : 2));
        g.lineTo(X(hw + 1), cy - tilt + 2); g.bezierCurveTo(X(hw * 0.4), cy - up * 0.86, X(-hw * 0.65), cy - up * 0.78, X(-hw), cy + 6); g.closePath(); g.fill();
        if (E !== 'sharp' && E !== 'narrow') { g.strokeStyle = 'rgba(120,70,75,0.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(-hw * 0.65), cy - up * 0.95); g.quadraticCurveTo(X(0), cy - up - 13, X(hw * 0.85), cy - up * 0.82); g.stroke(); }
        g.strokeStyle = 'rgba(70,40,50,0.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(hw * 0.85), cy + 2); g.quadraticCurveTo(X(hw * 0.35), cy + dn * 0.95, X(-hw * 0.25), cy + dn * 0.86); g.stroke();
        if (marks.includes('lashes')) { soft(cx, cy, 34, '120,220,255', 0.28); stroke(darker(p.hairColor, 0.82), 3, [[X(hw - 2), cy - tilt - 3], [X(hw + 10), cy - tilt - 9]]); stroke(darker(p.hairColor, 0.82), 2.4, [[X(hw * 0.5), cy - up - 1], [X(hw * 0.6), cy - up - 9]]); } // mi trắng dài, mắt toả sáng
        if (leftSide && marks.includes('kakashi')) { stroke('#7a2a2a', 3.5, [[cx + 4, cy - 46], [cx + 1, cy, cx + 3, cy + 38]]); }
      }
      if (marks.includes('bags')) stroke('rgba(90,60,80,0.55)', 2.2, [[X(-hw * 0.6), cy + dn + 7], [X(0), cy + dn + 12, X(hw * 0.7), cy + dn + 5]]);
      // lông mày
      const brow = p.brows === 0 ? 'none' : st.brow || 'base', bc = st.browColor || darker(p.hairColor, 0.7);
      if (marks.includes('wing')) { g.fillStyle = '#140a12'; g.beginPath(); g.moveTo(X(hw * 0.6), cy - tilt - up * 0.45); g.quadraticCurveTo(X(hw + 10), cy - tilt - 6, X(hw + 20), cy - tilt - 15); g.quadraticCurveTo(X(hw + 6), cy - tilt + 2, X(hw * 0.7), cy - tilt + 2); g.fill(); } // kẻ mắt đuôi mèo
      const by = cy - up - (f ? 22 : 18) + (E === 'sharp' || E === 'narrow' ? 6 : 0);
      g.fillStyle = bc;
      if (brow === 'base' || brow === 'flat' || brow === 'thick') {
        const th = brow === 'thick' ? 1.7 : 1, fl = brow === 'flat' ? 0.4 : 1;
        g.beginPath(); g.moveTo(X(-hw * 0.9), by + (f ? 5 : 6)); g.quadraticCurveTo(X(hw * 0.25), by - (f ? 9 : 7) * fl, X(hw + 7), by + (f ? 3 : -1) * fl);
        g.quadraticCurveTo(X(hw * 0.2), by - (f ? 3 : -1) * fl + 4 * (th - 1), X(-hw * 0.85), by + (f ? 9 : 14) * th); g.closePath(); g.fill();
      } else if (brow === 'angry') { // chau mày: đầu mày trong thấp xuống
        g.beginPath(); g.moveTo(X(-hw * 0.95), by + 14); g.lineTo(X(hw + 8), by - 6); g.lineTo(X(hw + 6), by + 1); g.lineTo(X(-hw * 0.85), by + 24); g.closePath(); g.fill();
      } else if (brow === 'forked') { // Viêm trụ: lông mày chẻ đôi
        for (const [o, w] of [[0, 8], [10, 6]]) { g.beginPath(); g.moveTo(X(-hw * 0.9), by + 8 + o); g.quadraticCurveTo(X(hw * 0.2), by - 8 + o, X(hw + 9), by - 2 + o * 0.6); g.lineTo(X(hw + 5), by + 3 + o * 0.6); g.quadraticCurveTo(X(hw * 0.2), by - 8 + o + w, X(-hw * 0.85), by + 8 + o + w * 0.6); g.closePath(); g.fill(); }
        g.fillStyle = '#e8401a'; g.beginPath(); g.arc(X(hw + 7), by + 2, 3, 0, 7); g.fill();
      } else if (brow === 'curl') { // Đầu bếp: lông mày xoắn
        stroke(bc, 5, [[X(-hw * 0.9), by + 6], [X(hw * 0.3), by - 6, X(hw + 6), by]]);
        g.strokeStyle = bc; g.lineWidth = 3.5; g.beginPath(); g.arc(X(-hw * 0.9) + sx * 5, by + 4, 6, 0, Math.PI * 1.6); g.stroke();
      }
    }
    // sống mũi + đầu mũi nhỏ
    g.strokeStyle = 'rgba(150,85,70,0.3)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(123, 148); g.quadraticCurveTo(121, 166, 123, 173); g.stroke();
    g.strokeStyle = 'rgba(130,65,55,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(121, 180); g.quadraticCurveTo(128, 184, 135, 180); g.stroke();
    // miệng
    const mo = st.mouth || 'base';
    if (mo === 'grin') { // cười toe lộ răng
      g.fillStyle = '#5a1a20'; g.beginPath(); g.moveTo(100, 201); g.quadraticCurveTo(128, 210, 156, 201); g.quadraticCurveTo(128, 240, 100, 201); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(103, 203); g.quadraticCurveTo(128, 211, 153, 203); g.quadraticCurveTo(128, 216, 103, 203); g.fill();
      g.fillStyle = '#e86a7a'; g.beginPath(); g.ellipse(128, 222, 13, 5, 0, 0, 7); g.fill();
      stroke('#5a1a20', 2.6, [[98, 200], [128, 209, 158, 200]]);
    } else if (mo === 'maniac') { // Gojo: cười tự tin ngạo nghễ – miệng cong rộng lệch một bên, lộ hàm răng trên, khoé miệng nhếch lên
      g.fillStyle = '#5a1a24'; g.beginPath(); g.moveTo(100, 199); g.quadraticCurveTo(130, 209, 160, 194); g.quadraticCurveTo(140, 228, 124, 226); g.quadraticCurveTo(106, 222, 100, 199); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(102, 200); g.quadraticCurveTo(130, 209, 158, 195); g.quadraticCurveTo(132, 216, 102, 200); g.fill(); // hàm răng trên
      g.fillStyle = '#e8808c'; g.beginPath(); g.ellipse(128, 220, 9, 3, 0, 0, 7); g.fill();
      stroke('#5a1a24', 2.6, [[97, 198], [130, 209, 163, 191]]);
      stroke('rgba(140,70,60,0.45)', 2, [[163, 189], [168, 194, 165, 200]]); // nếp nhếch mép bên phải
    } else if (mo === 'smirk') { // nhếch mép
      stroke('#6a3030', 3.6, [[108, 210], [130, 212, 150, 200]]); stroke('rgba(150,80,70,0.45)', 2.5, [[146, 197], [152, 201, 150, 206]]);
    } else if (mo === 'frown') {
      stroke('#6a3030', 3.6, [[110, 212], [128, 206, 146, 212]]);
    } else if (mo === 'smile' || (mo === 'base' && f)) {
      if (f) {
        g.fillStyle = '#d8606c'; g.beginPath(); g.moveTo(108, 207); g.quadraticCurveTo(119, 201, 124, 204); g.quadraticCurveTo(128, 206, 132, 204); g.quadraticCurveTo(137, 201, 148, 207); g.quadraticCurveTo(128, 212, 108, 207); g.fill();
        g.fillStyle = '#ee8a92'; g.beginPath(); g.moveTo(110, 208); g.quadraticCurveTo(128, 213, 146, 208); g.quadraticCurveTo(137, 220, 128, 220); g.quadraticCurveTo(119, 220, 110, 208); g.fill();
        g.strokeStyle = '#8a2f40'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(107, 206); g.quadraticCurveTo(128, 214, 149, 206); g.stroke();
        soft(124, 214, 5, '255,255,255', 0.6);
      } else { stroke('#7a3a38', 4, [[104, 203], [128, 218, 152, 203]]); }
    } else if (mo === 'redlips') { // môi đỏ căng mọng: môi trên hình cánh cung, môi dưới dày, bóng sáng
      g.fillStyle = '#b0081e'; g.beginPath(); g.moveTo(104, 207); g.quadraticCurveTo(114, 196, 123, 199); g.quadraticCurveTo(128, 202, 133, 199); g.quadraticCurveTo(142, 196, 152, 207); g.quadraticCurveTo(128, 211, 104, 207); g.fill();
      g.fillStyle = '#d8142e'; g.beginPath(); g.moveTo(105, 208); g.quadraticCurveTo(128, 212, 151, 208); g.quadraticCurveTo(144, 226, 128, 227); g.quadraticCurveTo(112, 226, 105, 208); g.fill();
      stroke('#6a0614', 2.2, [[103, 207], [128, 213, 153, 207]]);
      soft(121, 217, 7, '255,255,255', 0.75); soft(136, 202, 4, '255,220,220', 0.5);
    } else if (mo === 'none') { // miệng vẽ riêng trong FACE_PAINT
    } else if (mo === 'neutral') {
      stroke('#7a3a38', 3.4, [[112, 209], [128, 211, 144, 209]]);
    } else {
      g.strokeStyle = '#7a3a38'; g.lineWidth = 4; g.beginPath(); g.moveTo(105, 207); g.quadraticCurveTo(128, 214, 152, 204); g.stroke();
      g.strokeStyle = 'rgba(150,80,70,0.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(117, 220); g.quadraticCurveTo(128, 223, 139, 219); g.stroke();
    }
    if (marks.includes('mole')) { g.fillStyle = '#3a1a1a'; g.beginPath(); g.arc(152, 192, 2.6, 0, 7); g.fill(); } // nốt ruồi duyên
    if (marks.includes('lipscar')) { stroke('#b87a6a', 3, [[138, 190], [142, 205, 140, 224]]); stroke('rgba(255,220,200,0.6)', 1.2, [[139, 192], [143, 205, 141, 222]]); } // sẹo khoé miệng (Toji)
    if (FACE_PAINT[p.outfit]) FACE_PAINT[p.outfit](g, p);
  });
  faceCache.set(key, tex);
  return tex;
}

/* ---------------------------------------------------------------- Tóc */
// tóc Levi: undercut – gáy và hai bên cạo sát, mái đen thẳng rẽ ngôi lệch phủ xuống hai bên trán
function leviHair(head, color) {
  const R = 0.312;
  const stubble = new THREE.Color(color).lerp(new THREE.Color('#8a7a74'), 0.4).getStyle();
  put(head, M(new THREE.SphereGeometry(0.287, 24, 14, Math.PI * 0.92, Math.PI * 1.16, 1.2, 0.85), stubble), 0, 0, 0);
  put(head, M(new THREE.SphereGeometry(R, 26, 12, 0, Math.PI * 2, 0, 0.86), color, { outline: true, ot: 1.035 }), 0, 0.004, -0.004);
  put(head, M(new THREE.SphereGeometry(R - 0.004, 24, 14, Math.PI * 0.9, Math.PI * 1.2, 0.7, 0.68), color, { outline: true, ot: 1.035 }), 0, 0, 0);
  const mat = M(new THREE.BufferGeometry(), color).material.clone(); mat.side = THREE.DoubleSide;
  // lọn tóc dẹt ôm theo đầu: từ góc (phi0, th0) tới (phi1, th1), thuôn nhọn ở đuôi
  const lock = (f0, t0, f1, t1, w, lift = 0) => {
    const n = 12, pos = [], idx = [];
    const at = (u) => { const f = f0 + (f1 - f0) * Math.pow(u, 0.8), t = t0 + (t1 - t0) * u, r = R + 0.004 + lift - 0.012 * u * u; return new THREE.Vector3(r * Math.sin(t) * Math.sin(f), r * Math.cos(t), r * Math.sin(t) * Math.cos(f)); };
    for (let i = 0; i <= n; i++) {
      const u = i / n, c = at(u), tan = at(Math.min(1, u + 0.05)).sub(at(Math.max(0, u - 0.05))).normalize();
      const side = new THREE.Vector3().crossVectors(c.clone().normalize(), tan).normalize().multiplyScalar(w * (1 - Math.pow(u, 2.2)) / 2);
      for (const v of [c.clone().add(side), c.clone().sub(side)]) pos.push(v.x, v.y, v.z);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    head.add(new THREE.Mesh(geo, mat));
  };
  const P = 0.28; // đường ngôi lệch sang trái nhân vật
  // mái phải nhân vật (nhiều tóc): vắt chéo qua trán
  lock(P, 0.45, -0.1, 1.27, 0.1, 0.006); lock(P - 0.1, 0.5, -0.42, 1.36, 0.13, 0.002); lock(P - 0.3, 0.55, -0.74, 1.46, 0.13, 0.004); lock(P - 0.6, 0.6, -1.02, 1.66, 0.14); lock(P - 0.9, 0.65, -1.25, 1.55, 0.14, 0.003);
  lock(P, 0.5, 0.06, 1.17, 0.06, 0.009);
  // mái trái nhân vật
  lock(P, 0.45, 0.5, 1.28, 0.1, 0.005); lock(P + 0.12, 0.5, 0.82, 1.45, 0.13, 0.002); lock(P + 0.4, 0.55, 1.08, 1.66, 0.14); lock(P + 0.7, 0.65, 1.3, 1.55, 0.14, 0.003);
  for (const s of [-1, 1]) lock(s * 1.4, 0.6, s * 1.62, 1.45, 0.22, -0.002); // thái dương
  // phủ kín gốc mái
  for (let i = -5; i <= 5; i++) lock(P * 0.5 + i * 0.12, 0.2, i * 0.26 + (i < 0 ? -0.1 : 0.14), 0.98, 0.15, -0.001);
}
function buildHair(p, head) {
  if (customHair(p, head)) return;
  if (p.outfit === 'bladecaptain' && p.hair === 'undercut') return leviHair(head, p.hairColor);
  if ((p.outfit === 'orangegi' || p.outfit === 'gokublack') && p.hair === 'spiky') return gokuHair(head, p.hairColor);
  const hc = p.hairColor;
  const hm = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ot = 1.05) => put(head, M(g, hc, { outline: true, ot }), x, y, z, rx, ry, rz);
  const R = 0.292;
  hm(new THREE.SphereGeometry(R, 22, 14, 0, Math.PI * 2, 0, 1.05));
  const back = (theta, r = R) => hm(new THREE.SphereGeometry(r, 22, 14, Math.PI, Math.PI, 0, theta));
  const bangs = (n, size) => {
    for (let i = 0; i < n; i++) {
      // mái ôm trán, kết thúc trên lông mày để lộ mắt; lọn giữa và lệch ngắn dài xen kẽ
      const phi = Math.PI / 2 + (i - (n - 1) / 2) * (1.9 / n + 0.04), th = 0.9;
      const x = -R * Math.cos(phi) * Math.sin(th), z = R * Math.sin(phi) * Math.sin(th), y = R * Math.cos(th);
      const len = Math.min(0.145, size * 0.64) * (i % 2 ? 0.84 : 1);
      hm(G.cone(size * 0.43, len, 6), x * 1.02, y - len * 0.3, z + 0.01, Math.PI - 0.4, 0, -x * 1.5, 1.05).scale.z = 0.5;
    }
  };
  const dir = (g, d, len) => { // chùm tóc nhọn mọc theo hướng d
    const v = new THREE.Vector3(...d).normalize();
    const m = hm(g, v.x * (R - 0.01), v.y * (R - 0.01), v.z * (R - 0.01));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
  };
  const out = (g, d, h) => { // chùm tóc nhô hẳn ra ngoài (gốc nằm trên da đầu)
    const v = new THREE.Vector3(...d).normalize(), k = R - 0.03 + h / 2;
    const m = hm(g, v.x * k, v.y * k, v.z * k);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    return m;
  };
  switch (p.hair) {
    case 'flame': case 'flame2': { // Vegeta: chân tóc chữ M (chỏm nhọn giữa trán, hói hai bên thái dương), tóc dựng đứng thành một khối lửa cao
      const k = p.hair === 'flame2' ? 1.22 : 1; // SSJ2 / Ultra Ego: dựng cao và nhọn hơn
      back(1.45);
      hm(G.cone(0.085, 0.19, 5), 0, 0.19, 0.24, Math.PI + 0.5, 0, 0).scale.z = 0.5; // chỏm nhọn giữa trán
      for (const [x, z, h, r] of [[0, 0.05, 0.72, 0.14], [0.22, 0.15, 0.6, 0.12], [-0.22, 0.15, 0.6, 0.12], [0.45, 0, 0.54, 0.12], [-0.45, 0, 0.54, 0.12], [0.16, -0.32, 0.66, 0.13], [-0.16, -0.32, 0.66, 0.13],
        [0.6, -0.3, 0.46, 0.11], [-0.6, -0.3, 0.46, 0.11], [0, -0.6, 0.56, 0.13], [0.36, -0.65, 0.46, 0.11], [-0.36, -0.65, 0.46, 0.11], [0, 0.4, 0.5, 0.11], [0.75, 0.1, 0.36, 0.1], [-0.75, 0.1, 0.36, 0.1]])
        out(G.cone(r, h * k, 6), [x, 1, z], h * k);
      if (k > 1) for (const [x, z] of [[0.3, 0.2], [-0.3, 0.2], [0.5, -0.5], [-0.5, -0.5]]) out(G.cone(0.08, 0.36, 6), [x, 1, z], 0.36);
      for (const s of [-1, 1]) hm(G.cone(0.06, 0.16, 5), s * 0.27, 0.02, 0.1, 0, 0, s * 2.6); // tóc mai
      break;
    }
    case 'ssj2': // Goku SSJ2: tóc dựng thẳng đứng, cứng và nhọn hơn, chỉ còn đúng 1 lọn mái rủ xuống trán
      back(1.55);
      [[0, 1, 0.1, 0.6], [0.4, 1, 0.1, 0.52], [-0.4, 1, 0.1, 0.52], [0.18, 1, -0.4, 0.58], [-0.18, 1, -0.4, 0.58], [0.7, 0.85, -0.2, 0.46], [-0.7, 0.85, -0.2, 0.46], [0.95, 0.55, 0.15, 0.34], [-0.95, 0.55, 0.15, 0.34], [0, 0.8, -0.9, 0.48], [0.45, 0.7, -0.8, 0.42], [-0.45, 0.7, -0.8, 0.42], [0.3, 1, 0.55, 0.4], [-0.3, 1, 0.55, 0.4]]
        .forEach(([x, y, z, h]) => out(G.cone(0.1, h, 6), [x, y, z], h));
      hm(G.cone(0.045, 0.24, 5), -0.06, 0.12, 0.28, Math.PI - 0.25, 0, -0.35).scale.z = 0.5; // lọn mái tia chớp
      hm(G.cone(0.035, 0.12, 5), -0.1, 0.0, 0.3, Math.PI - 0.2, 0, 0.5).scale.z = 0.5;
      break;
    case 'nika': // Luffy Gear 5: tóc trắng bồng bềnh vút lên như mây lửa
      back(1.7);
      for (const [x, y, z, h, r] of [[0, 1, 0.15, 0.62, 0.16], [0.5, 1, 0.05, 0.56, 0.15], [-0.5, 1, 0.05, 0.56, 0.15], [0.2, 1, -0.45, 0.6, 0.16], [-0.2, 1, -0.45, 0.6, 0.16], [0.85, 0.7, -0.2, 0.46, 0.13], [-0.85, 0.7, -0.2, 0.46, 0.13], [0, 0.6, -1, 0.5, 0.15], [0.55, 0.5, -0.8, 0.42, 0.13], [-0.55, 0.5, -0.8, 0.42, 0.13], [1, 0.3, 0.2, 0.32, 0.1], [-1, 0.3, 0.2, 0.32, 0.1]]) {
        const m = out(G.cone(r, h, 7), [x, y, z], h); m.rotation.z += Math.sin(x * 7) * 0.25; // lọn tóc uốn lượn
      }
      for (const [x, y, z] of [[0.2, 0.33, 0.1], [-0.2, 0.33, 0.1], [0, 0.36, -0.12], [0.26, 0.24, -0.2], [-0.26, 0.24, -0.2]]) hm(G.sph(0.11, 10, 8), x, y, z);
      bangs(5, 0.26);
      break;
    case 'ssj': // Siêu Saiyan: dựng thẳng, nhọn và dài hơn
      back(1.6); bangs(3, 0.24);
      [[0, 1, 0.15, 0.52], [0.5, 1, 0.05, 0.46], [-0.5, 1, 0.05, 0.46], [0.2, 1, -0.5, 0.5], [-0.2, 1, -0.5, 0.5], [0.8, 0.8, -0.3, 0.4], [-0.8, 0.8, -0.3, 0.4], [1, 0.5, 0.1, 0.32], [-1, 0.5, 0.1, 0.32], [0, 0.7, -1, 0.42], [0.35, 0.9, 0.6, 0.36], [-0.35, 0.9, 0.6, 0.36]]
        .forEach(([x, y, z, h]) => out(G.cone(0.105, h, 6), [x, y, z], h));
      break;
    case 'ss3': // Siêu Saiyan 3: bờm dài chấm thắt lưng
      back(2.0); bangs(3, 0.26);
      [[0, 1, 0.1, 0.5], [0.55, 1, -0.05, 0.42], [-0.55, 1, -0.05, 0.42], [0.9, 0.6, -0.2, 0.36], [-0.9, 0.6, -0.2, 0.36]].forEach(([x, y, z, h]) => out(G.cone(0.12, h, 6), [x, y, z], h));
      [[0, -0.35, -1, 1.25, 0.2], [0.35, -0.5, -1, 1.1, 0.17], [-0.35, -0.5, -1, 1.1, 0.17], [0.65, -0.55, -0.8, 0.9, 0.14], [-0.65, -0.55, -0.8, 0.9, 0.14], [0.15, -0.2, -1, 1.35, 0.15], [-0.15, -0.2, -1, 1.35, 0.15]]
        .forEach(([x, y, z, h, r]) => out(G.cone(r, h, 6), [x, y, z], h));
      break;
    case 'spiky': // Goku: chùm tóc nhọn to xoè ra hai bên và ra sau, 4 lọn mái dày rủ trước trán (lọn lớn lệch trái)
      back(1.7);
      [[0.15, 1, 0.3, 0.42, 0.12], [-0.55, 0.95, 0.2, 0.5, 0.13], [0.55, 0.95, 0.2, 0.5, 0.13], [-1, 0.5, 0.05, 0.5, 0.13], [1, 0.5, 0.05, 0.5, 0.13], [-0.95, 0.1, -0.3, 0.42, 0.12], [0.95, 0.1, -0.3, 0.42, 0.12],
        [0, 0.75, -0.8, 0.46, 0.13], [-0.55, 0.55, -0.8, 0.44, 0.12], [0.55, 0.55, -0.8, 0.44, 0.12], [0, 0.15, -1, 0.4, 0.12], [-0.4, -0.1, -0.9, 0.34, 0.1], [0.4, -0.1, -0.9, 0.34, 0.1]]
        .forEach(([x, y, z, h, r]) => out(G.cone(r, h, 6), [x, y, z], h).scale.z = 0.75);
      for (const [x, len, rz, r] of [[-0.09, 0.26, 0.25, 0.07], [0.06, 0.2, -0.3, 0.06], [-0.19, 0.17, 0.7, 0.055], [0.17, 0.15, -0.75, 0.05]])
        hm(G.cone(r, len, 6), x, 0.17 - len * 0.25, 0.25, Math.PI - 0.4, 0, rz).scale.z = 0.5;
      break;
    case 'long':
      back(2.3); bangs(7, 0.22);
      hm(G.cyl(0.2, 0.12, 0.8, 12), 0, -0.5, -0.13, 0.08).scale.z = 0.6;
      hm(G.box(0.06, 0.5, 0.09), 0.265, -0.13, 0.03); hm(G.box(0.06, 0.5, 0.09), -0.265, -0.13, 0.03);
      break;
    case 'twin':
      back(1.8); bangs(7, 0.2);
      for (const s of [-1, 1]) {
        put(head, M(G.sph(0.05), p.accent, { outline: true }), s * 0.3, 0.13, -0.04);
        hm(G.cyl(0.1, 0.02, 0.7, 10), s * 0.36, -0.26, -0.06, 0, 0, s * 0.12);
      }
      break;
    case 'pony':
      back(1.9); bangs(7, 0.2);
      put(head, M(G.sph(0.05), p.accent, { outline: true }), 0, 0.14, -0.29);
      hm(G.cyl(0.1, 0.02, 0.72, 10), 0, -0.2, -0.36, -0.4);
      break;
    case 'bob':
      back(2.25, 0.31); bangs(7, 0.2);
      hm(G.box(0.07, 0.3, 0.2), 0.28, -0.05, -0.02); hm(G.box(0.07, 0.3, 0.2), -0.28, -0.05, -0.02);
      break;
    case 'buns':
      back(1.7); bangs(7, 0.2);
      for (const sd of [-1, 1]) { hm(new THREE.SphereGeometry(0.13, 12, 9), sd * 0.2, 0.31, -0.06); put(head, M(G.sph(0.045), p.accent, { outline: true }), sd * 0.2, 0.2, -0.05); }
      break;
    case 'braid':
      back(1.9); bangs(7, 0.2);
      for (let i = 0; i < 7; i++) hm(new THREE.SphereGeometry(0.1 - i * 0.008, 10, 8), 0.14, -0.1 - i * 0.14, -0.3 - i * 0.012);
      put(head, M(G.sph(0.055), p.accent, { outline: true }), 0.14, -0.1 - 7 * 0.14, -0.38);
      break;
    case 'topknot':
      back(1.6); bangs(5, 0.16);
      hm(new THREE.SphereGeometry(0.11, 10, 8), 0, 0.39, -0.08); put(head, M(G.box(0.14, 0.04, 0.14), p.accent, { outline: true }), 0, 0.3, -0.08);
      break;
    case 'wolf':
      back(2.1); bangs(7, 0.24);
      for (let i = 0; i < 9; i++) { const a = 1.1 + i * 0.5; hm(G.cone(0.09, 0.34, 5), Math.sin(a) * 0.29, -0.08, Math.cos(a) * 0.29, Math.PI + Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); }
      break;
    case 'curly':
      back(1.6);
      for (let i = 0; i < 22; i++) {
        const th = 0.3 + (i % 5) * 0.32, a = i * 2.4, x = Math.sin(th) * Math.cos(a) * 0.3, y = Math.cos(th) * 0.3, z = Math.sin(th) * Math.sin(a) * 0.3;
        if (z > 0.1 && y < 0.2) continue;
        hm(new THREE.SphereGeometry(0.1, 8, 6), x, y, z);
      }
      for (let i = -2; i <= 2; i++) hm(new THREE.SphereGeometry(0.075, 8, 6), i * 0.085, 0.2, 0.25);
      break;
    case 'mohawk':
      back(1.4);
      for (let i = 0; i < 7; i++) hm(G.cone(0.075, 0.34, 5), 0, 0.3, 0.2 - i * 0.1, -0.15);
      break;
    case 'hime':
      back(2.4);
      hm(G.box(0.5, 0.13, 0.05), 0, 0.15, 0.255, -0.1);
      hm(G.box(0.09, 0.65, 0.11), 0.27, -0.2, 0.1); hm(G.box(0.09, 0.65, 0.11), -0.27, -0.2, 0.1);
      hm(G.cyl(0.2, 0.17, 0.9, 12), 0, -0.5, -0.14).scale.z = 0.5;
      break;
    case 'sidepony':
      back(1.8); bangs(7, 0.2);
      put(head, M(G.sph(0.05), p.accent, { outline: true }), 0.25, 0.18, -0.05);
      hm(G.cyl(0.09, 0.02, 0.65, 10), 0.4, -0.1, -0.08, 0, 0, -0.5);
      break;
    case 'afro':
      hm(new THREE.SphereGeometry(0.42, 18, 14), 0, 0.12, -0.14); bangs(5, 0.14);
      break;
    case 'undercut':
      back(1.35); bangs(3, 0.12);
      hm(new THREE.SphereGeometry(0.2, 12, 9), 0, 0.3, 0.12).scale.set(1.1, 0.7, 1.3);
      break;
    case 'curtain': // bổ mái: rẽ ngôi giữa, hai lọn mái vắt sang hai bên, tóc mai dài qua tai
      back(1.95);
      hm(G.box(0.012, 0.06, 0.2), 0, 0.29, 0.12, -0.6, 0, 0, 1.0); // đường ngôi
      for (const s of [-1, 1]) {
        hm(G.cone(0.12, 0.3, 6), s * 0.12, 0.1, 0.232, Math.PI - 0.3, 0, s * 0.85).scale.z = 0.42;
        hm(G.cone(0.09, 0.27, 6), s * 0.215, 0.02, 0.18, Math.PI - 0.2, 0, s * 0.45).scale.z = 0.5;
        hm(G.box(0.065, 0.32, 0.17), s * 0.272, -0.07, 0.03, 0, 0, s * 0.06);
      }
      break;
    case 'toji': // tóc Toji: ngắn đen rối, mái lởm chởm rủ xuống trán, vài sợi lòa xòa giữa hai mắt, gáy hơi dài
      back(1.9); bangs(7, 0.25);
      for (const [x, y, z, h] of [[0.7, 0.6, 0.45, 0.1], [-0.65, 0.6, 0.4, 0.1], [0.4, 0.7, -0.5, 0.11], [-0.45, 0.7, -0.45, 0.11], [0.95, 0.35, -0.1, 0.1], [-0.95, 0.35, 0, 0.1], [0.15, 0.8, 0.35, 0.08]]) out(G.cone(0.085, h, 5), [x, y, z], h);
      for (const [x, len, rz] of [[-0.035, 0.15, 0.18], [0.03, 0.13, -0.25], [0.1, 0.12, -0.4], [-0.11, 0.13, 0.42]]) hm(G.cone(0.035, len, 5), x, 0.075 - len * 0.25, 0.272, Math.PI - 0.12, 0, rz, 1.1).scale.z = 0.5;
      for (const s of [-1, 0, 1]) hm(G.cone(0.07, 0.2, 5), s * 0.11, -0.2, -0.22, Math.PI + 0.45, 0, s * 0.25);
      for (const s of [-1, 1]) hm(G.cone(0.06, 0.19, 5), s * 0.262, -0.07, 0.07, Math.PI, 0, s * 0.12);
      break;
    case 'gojo': // Gojo tháo bịt mắt: tóc trắng bồng xù, chỏm dựng nhẹ ra sau, mái lởm chởm rủ xuống trán, vài lọn rơi giữa hai mắt
      back(1.85); bangs(8, 0.24);
      for (const [x, y, z, h, r] of [[0, 1, 0.2, 0.26, 0.11], [0.45, 0.9, 0.15, 0.22, 0.1], [-0.45, 0.9, 0.15, 0.22, 0.1], [0.25, 0.85, -0.45, 0.24, 0.11], [-0.25, 0.85, -0.45, 0.24, 0.11], [0, 0.6, -0.8, 0.22, 0.11],
        [0.8, 0.55, -0.2, 0.18, 0.09], [-0.8, 0.55, -0.2, 0.18, 0.09], [0.55, 0.45, -0.65, 0.18, 0.09], [-0.55, 0.45, -0.65, 0.18, 0.09], [0.95, 0.25, 0.15, 0.14, 0.08], [-0.95, 0.25, 0.15, 0.14, 0.08]]) out(G.cone(r, h, 6), [x, y, z], h);
      for (const [x, len, rz] of [[-0.02, 0.2, 0.1], [0.05, 0.17, -0.22], [0.13, 0.15, -0.45], [-0.12, 0.16, 0.4], [0.2, 0.12, -0.6], [-0.2, 0.12, 0.6]]) hm(G.cone(0.04, len, 5), x, 0.08 - len * 0.25, 0.272, Math.PI - 0.1, 0, rz, 1.1).scale.z = 0.5; // lọn mái rủ
      for (const s of [-1, 1]) hm(G.cone(0.065, 0.2, 5), s * 0.262, -0.06, 0.06, Math.PI, 0, s * 0.15); // tóc mai
      for (const s of [-1, 0, 1]) hm(G.cone(0.07, 0.17, 5), s * 0.12, -0.18, -0.22, Math.PI + 0.5, 0, s * 0.3); // gáy
      break;
    default: // short
      back(1.75); bangs(7, 0.21);
  }
}

/* ---------------------------------------------------------------- Phụ kiện */
function buildAcc(p, head) {
  const dark = '#2a2630';
  switch (p.acc) {
    case 'glasses':
      for (const s of [-1, 1]) put(head, M(G.tor(0.075, 0.011, 18), dark, { cast: false }), s * 0.105, -0.005, 0.268);
      put(head, M(G.box(0.07, 0.012, 0.012), dark, { cast: false }), 0, 0.01, 0.272);
      break;
    case 'headband':
      put(head, M(G.tor(0.272, 0.03, 28), p.accent, { outline: true, ot: 1.2 }), 0, 0.115, 0, Math.PI / 2);
      put(head, M(G.box(0.05, 0.22, 0.02), p.accent), 0.05, 0.1, -0.31, 0.2, 0, 0.3);
      put(head, M(G.box(0.05, 0.2, 0.02), p.accent), -0.05, 0.1, -0.31, 0.3, 0, -0.3);
      break;
    case 'cat':
      for (const s of [-1, 1]) {
        put(head, M(G.cone(0.1, 0.2, 4), p.hairColor, { outline: true }), s * 0.16, 0.3, 0, 0, Math.PI / 4, -s * 0.35);
        put(head, M(G.cone(0.055, 0.12, 4), '#ff9ab5'), s * 0.16, 0.285, 0.035, 0, Math.PI / 4, -s * 0.35);
      }
      break;
    case 'mask': case 'ninjamask': {
      const mk = new THREE.Mesh(headGeo(p.gender === 'f' ? 'f' : 'm', 0.279, 32, 10, 0, Math.PI * 2, 1.58, 0.75), toon(p.acc === 'mask' ? '#f4f4f8' : '#1d1d2b'));
      mk.scale.set(1, 1.04, 0.99); head.add(mk);
      break;
    }
    case 'nonla':
      put(head, M(G.cone(0.62, 0.34, 28), '#e9d79a', { outline: true, ot: 1.03 }), 0, 0.36, 0);
      put(head, M(G.tor(0.16, 0.012, 16, Math.PI), '#b83a3a', { cast: false }), 0, -0.12, 0.05, Math.PI * 0.9);
      break;
  }
}

/* ---------------------------------------------------------------- Mô hình vũ khí */
// Trục vũ khí = +Y (tay cầm ở gốc), mặt phẳng lưỡi = XY, độ dày theo Z. Với súng: nòng theo +Y, mặt trên là +Z.
const STEEL = '#d4dde8', EDGE = '#f3f7ff', GOLD = '#e7b94b', DARK = '#2e2a36', LEATHER = '#5a3424', WOOD = '#7b4e2d', RED = '#c9382f', IRON = '#59606b', GUNM = '#3a4049', BLACK = '#1d1b22';
const wgeo = new Map();
const gcache = (key, fn) => { if (!wgeo.has(key)) wgeo.set(key, fn()); return wgeo.get(key); };
// hình phẳng đùn nổi có vát cạnh. pts: [x,y] hoặc ['q', cx, cy, x, y] (đường cong). Trả về {g, cx, cy}: hình học đã căn giữa
function shapeGeo(key, pts, depth, bevel = 0.008) {
  return gcache('s:' + key, () => {
    const s = new THREE.Shape();
    pts.forEach((p, i) => { if (p[0] === 'q') s.quadraticCurveTo(p[1], p[2], p[3], p[4]); else if (i === 0) s.moveTo(p[0], p[1]); else s.lineTo(p[0], p[1]); });
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1, curveSegments: 10 });
    g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c);
    g.translate(-c.x, -c.y, -c.z); g.computeVertexNormals();
    return { g, cx: c.x, cy: c.y };
  });
}
// ống cong (dây cung, roi, cánh nỏ)
function tubeGeo(key, pts, r, seg = 40) {
  return gcache('t:' + key, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 8, false));
}
const latheGeo = (key, pts, seg = 14) => gcache('l:' + key, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
const octa = (r) => gcache('o' + r, () => new THREE.OctahedronGeometry(r, 0));

let SHIELD_TEX = null; // mặt khiên Đội trưởng Mỹ (vẽ một lần)
export function buildWeapon(key) {
  const g = new THREE.Group(); // gốc tại tay cầm
  const P = (geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}) => put(g, M(geo, c, { outline: o.outline !== false, ot: o.ot || 1.08, emissive: o.emissive, cast: o.cast }), x, y, z, rx, ry, rz);
  const SH = (info, c, x = 0, y = 0, z = 0, o = {}) => put(g, M(info.g, c, { outline: o.outline !== false, ot: o.ot || 1.05, emissive: o.emissive }), x + info.cx, y + info.cy, z);
  const glow = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0) => P(geo, c, x, y, z, rx, ry, rz, { outline: false, emissive: c, cast: false });
  // quấn cán: các vòng xen màu
  const wrap = (y0, y1, r, c1, c2 = DARK) => { P(G.cyl(r, r, y1 - y0, 10), c1, 0, (y0 + y1) / 2, 0); for (let y = y0 + 0.025; y < y1 - 0.01; y += 0.05) P(G.tor(r + 0.002, 0.009, 10), c2, 0, y, 0, Math.PI / 2, 0, 0.35, { outline: false }); };
  let grip = [Math.PI / 2 + 0.35, 0, 0];
  const GUN = () => { grip = [0, 0, Math.PI]; }; // nòng hướng ra trước, mặt trên (+Z) hướng lên
  const EDGE_FWD = () => { grip = [Math.PI / 2 + 0.35, -Math.PI / 2, 0]; }; // lưỡi/đầu búa quay xuống phía trước
  switch (key) {
    case 'sword': { EDGE_FWD();
      wrap(-0.1, 0.1, 0.028, LEATHER, GOLD); P(G.sph(0.045, 10, 8), GOLD, 0, -0.14);
      SH(shapeGeo('swguard', [[-0.18, 0.02], ['q', -0.1, -0.03, 0, 0.0], ['q', 0.1, -0.03, 0.18, 0.02], [0.16, 0.06], ['q', 0, 0.03, -0.16, 0.06]], 0.05), GOLD, 0, 0.1);
      P(G.sph(0.03, 8, 6), RED, 0, 0.13, 0.03, 0, 0, 0, { outline: false, emissive: '#600' });
      SH(shapeGeo('swblade', [[-0.048, 0], [-0.044, 0.82], [0, 1.0], [0.044, 0.82], [0.048, 0]], 0.012), STEEL, 0, 0.15, 0, { ot: 1.03 });
      P(G.box(0.014, 0.7, 0.03), '#a6b2c4', 0, 0.55, 0, 0, 0, 0, { outline: false });
      break;
    }
    case 'dao': { EDGE_FWD();
      wrap(-0.18, 0.14, 0.032, RED, GOLD); P(G.cyl(0.04, 0.03, 0.06, 10), GOLD, 0, -0.21);
      P(G.cyl(0.1, 0.1, 0.025, 16), GOLD, 0, 0.16); P(G.tor(0.1, 0.012, 16), DARK, 0, 0.16, 0, Math.PI / 2, 0, 0, { outline: false });
      SH(shapeGeo('daoblade', [[-0.06, 0], [-0.07, 0.75], ['q', -0.06, 1.12, 0.1, 1.24], ['q', 0.13, 1.0, 0.1, 0.7], [0.075, 0.1], [0.07, 0]], 0.014), STEEL, 0, 0.18, 0, { ot: 1.03 });
      P(G.box(0.02, 0.95, 0.035), IRON, -0.062, 0.62, 0, 0, 0, 0, { outline: false });
      for (let i = 0; i < 3; i++) P(G.cyl(0.008, 0.004, 0.22, 4), RED, 0.02 * (i - 1), -0.36, 0, 0, 0, (i - 1) * 0.15, { outline: false });
      break;
    }
    case 'mace': {
      P(G.cyl(0.033, 0.038, 0.85, 10), WOOD, 0, 0.38); wrap(-0.12, 0.12, 0.04, LEATHER, DARK); P(G.sph(0.05, 10, 8), GOLD, 0, -0.16);
      P(G.cyl(0.06, 0.05, 0.08, 10), GOLD, 0, 0.82);
      P(G.sph(0.14, 14, 10), IRON, 0, 1.0);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P(shapeGeo('flange', [[0, -0.16], [0.13, -0.08], ['q', 0.17, 0, 0.13, 0.1], [0, 0.17]], 0.03, 0.006).g, STEEL, Math.sin(a) * 0.1, 1.0, Math.cos(a) * 0.1, 0, a - Math.PI / 2, 0); }
      P(G.cone(0.045, 0.16, 8), STEEL, 0, 1.2); P(G.tor(0.15, 0.015, 16), GOLD, 0, 1.0, 0, Math.PI / 2, 0, 0, { outline: false });
      break;
    }
    case 'spear': {
      P(G.cyl(0.024, 0.026, 2.2, 10), WOOD, 0, 0.72);
      for (const y of [-0.2, 0.2, 1.5]) P(G.cyl(0.032, 0.032, 0.05, 10), GOLD, 0, y);
      wrap(-0.12, 0.12, 0.03, LEATHER, GOLD); P(G.cone(0.035, 0.12, 8), IRON, 0, -0.42, 0, Math.PI);
      P(G.cyl(0.035, 0.028, 0.12, 10), GOLD, 0, 1.86);
      SH(shapeGeo('spearhead', [[-0.012, 0], ['q', -0.09, 0.12, -0.02, 0.36], [0, 0.42], [0.02, 0.36], ['q', 0.09, 0.12, 0.012, 0]], 0.016), STEEL, 0, 1.9, 0, { ot: 1.04 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; P(G.cyl(0.012, 0.004, 0.22, 4), RED, Math.sin(a) * 0.03, 1.74, Math.cos(a) * 0.03, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3, { outline: false }); }
      grip = [Math.PI / 2 + 0.05, 0, 0];
      break;
    }
    case 'axe': { EDGE_FWD();
      P(G.cyl(0.03, 0.036, 1.05, 10), WOOD, 0, 0.42); wrap(-0.12, 0.14, 0.038, LEATHER, DARK); P(G.cyl(0.045, 0.04, 0.06, 10), IRON, 0, -0.14);
      P(G.box(0.08, 0.2, 0.08), IRON, 0, 0.88);
      SH(shapeGeo('axehead', [[0.02, 0.12], [0.14, 0.1], ['q', 0.24, 0.16, 0.33, 0.26], ['q', 0.44, 0.0, 0.33, -0.26], ['q', 0.24, -0.14, 0.14, -0.1], [0.02, -0.1]], 0.03, 0.01), STEEL, 0, 0.88 - 0.0, 0, { ot: 1.04 });
      P(G.cone(0.05, 0.2, 6), IRON, -0.14, 0.88, 0, 0, 0, Math.PI / 2);
      P(G.box(0.012, 0.42, 0.034), EDGE, 0.36, 0.88, 0, 0, 0, 0, { outline: false, emissive: '#334' });
      break;
    }
    case 'gun': GUN();
      P(G.box(0.07, 0.36, 0.08), GUNM, 0, 0.24, 0.03); P(G.box(0.06, 0.3, 0.06), DARK, 0, 0.2, -0.03);
      P(shapeGeo('pgrip', [[-0.035, 0], [0.035, 0], [0.05, -0.2], [-0.02, -0.22]], 0.07).g, '#3a2a24', 0, -0.02, -0.08, Math.PI / 2, 0, 0);
      P(G.cyl(0.02, 0.02, 0.06, 8), IRON, 0, 0.44, 0.03); P(G.tor(0.04, 0.008, 10, Math.PI), DARK, 0, 0.12, -0.07, 0, Math.PI / 2, 0, { outline: false });
      P(G.box(0.02, 0.025, 0.02), GOLD, 0, 0.4, 0.08); P(G.box(0.074, 0.2, 0.006), '#ffcf5a', 0, 0.24, 0.07, 0, 0, 0, { outline: false, emissive: '#7a5a10' });
      break;
    case 'bow': {
      const pts = [[0, -0.66, 0.28], [0, -0.56, 0.37], [0, -0.4, 0.18], [0, -0.2, 0.04], [0, 0, 0], [0, 0.2, 0.04], [0, 0.4, 0.18], [0, 0.56, 0.37], [0, 0.66, 0.28]];
      put(g, M(tubeGeo('bowlimb', pts, 0.024, 48), WOOD, { outline: true, ot: 1.15 }));
      for (const s of [-1, 1]) { P(G.sph(0.03, 8, 6), GOLD, 0, s * 0.66, 0.28); P(G.tor(0.032, 0.008, 10), GOLD, 0, s * 0.3, 0.09, 0.4 * s, 0, 0, { outline: false }); }
      wrap(-0.1, 0.1, 0.034, LEATHER, GOLD); P(G.sph(0.025, 8, 6), '#4ad0ff', 0, 0, -0.03, 0, 0, 0, { outline: false, emissive: '#1a80c0' });
      P(G.cyl(0.004, 0.004, 1.12, 4), '#f3efe0', 0, 0, 0.37, 0, 0, 0, { outline: false });
      grip = [Math.PI / 2, Math.PI, 0]; // dây cung quay về phía người bắn
      break;
    }
    case 'shuriken': {
      const st = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.05 : 0.17; st.push([Math.sin(a) * r, Math.cos(a) * r]); }
      const star = M(shapeGeo('star', st, 0.012, 0.005).g, STEEL, { outline: true, ot: 1.08 }); star.position.y = 0.06; star.rotation.x = 0.3; g.add(star);
      star.add(M(G.tor(0.03, 0.01, 12), GOLD, { outline: false }));
      P(shapeGeo('kunaiS', [[-0.022, 0], [-0.03, 0.14], [0, 0.24], [0.03, 0.14], [0.022, 0]], 0.008, 0.004).g, STEEL, 0.2, 0.05, 0, 0, 0, 0.1);
      break;
    }
    case 'soundcleaver': { EDGE_FWD(); // đao Âm trụ: lưỡi rộng đen ánh vàng, sống có khấc, cán quấn đỏ, chắn tay xanh, xích ở chuôi
      wrap(-0.16, 0.12, 0.032, '#8a1a1e', '#e8d8b0'); P(G.cyl(0.04, 0.03, 0.05, 10), GOLD, 0, -0.19);
      P(G.cyl(0.075, 0.075, 0.03, 14), '#2a8a6a', 0, 0.14); P(G.tor(0.075, 0.01, 14), GOLD, 0, 0.14, 0, Math.PI / 2, 0, 0, { outline: false });
      SH(shapeGeo('clvblade', [[-0.045, 0], [-0.05, 0.42], ['q', -0.02, 0.47, -0.052, 0.52], [-0.056, 0.7], ['q', -0.026, 0.75, -0.058, 0.8], [-0.05, 0.98], ['q', 0.04, 1.1, 0.14, 0.92], ['q', 0.17, 0.5, 0.1, 0.12], [0.06, 0]], 0.014), '#26262c', 0, 0.16, 0, { ot: 1.03 });
      SH(shapeGeo('clvedge', [[0.065, 0.06], ['q', 0.13, 0.4, 0.152, 0.72], [0.14, 0.9], [0.1, 0.94], ['q', 0.1, 0.55, 0.04, 0.12]], 0.018), '#e0b85a', 0, 0.16, 0, { outline: false });
      for (let i = 0; i < 4; i++) P(G.box(0.022, 0.03, 0.03), '#e8d8b0', -0.005, 0.32 + i * 0.07, 0, 0, 0, 0, { outline: false }); // chữ khắc
      for (let i = 0; i < 5; i++) P(G.tor(0.018, 0.005, 8), '#c8ccd6', 0, -0.23 - i * 0.04, 0, i % 2 ? 0 : Math.PI / 2, 0, 0, { outline: false }); // xích
      break;
    }
    case 'chainsawarm': { grip = [0, 0, 0]; // lưỡi cưa mọc dọc cẳng tay (+y hướng về khuỷu), xé thịt chĩa ra quá nắm tay
      P(G.sph(0.05, 8, 6), '#8a1010', 0, 0.12, 0, 0, 0, 0, { outline: false }).scale.set(1.1, 1.6, 1.1); // thịt rách nơi lưỡi cưa trồi ra
      P(G.box(0.05, 0.16, 0.12), '#e8641a', 0, 0.1, 0); // chân lưỡi cưa cam
      P(G.box(0.022, 0.86, 0.12), '#d4d8de', 0, -0.38, 0, 0, 0, 0, { ot: 1.04 });
      P(G.cyl(0.06, 0.06, 0.022, 14), '#d4d8de', 0, -0.81, 0, 0, 0, Math.PI / 2, { ot: 1.04 });
      P(G.box(0.026, 0.74, 0.05), '#9aa2ac', 0, -0.38, 0, 0, 0, 0, { outline: false });
      for (let i = 0; i < 15; i++) for (const s of [-1, 1]) P(G.cone(0.016, 0.042, 3), '#2a2a32', 0, 0.02 - i * 0.055, s * 0.068, s * Math.PI / 2, 0, 0, { outline: false });
      for (let i = 0; i < 5; i++) P(G.sph(0.02, 6, 5), '#a01010', (i % 2 ? 0.013 : -0.013), -0.1 - i * 0.14, (i % 3 - 1) * 0.03, 0, 0, 0, { outline: false }).scale.set(0.4, 2, 1); // vệt máu
      break;
    }
    case 'kamish': case 'kamish2': { EDGE_FWD(); // song đao Kamish: lưỡi cong dài rực đỏ phát sáng, chuôi quấn vảy đen; thanh phải chân lưỡi đen gai nhọn, thanh trái chắn gai màu xương
      const RD = '#ff3a22', RDE = '#c01406', BKK = '#18121a', BONE = '#efe2b8', two = key === 'kamish2';
      wrap(-0.16, 0.1, 0.026, '#2a2430', '#5a5266'); P(G.cone(0.03, 0.1, 6), BKK, 0, -0.22, 0, Math.PI); glow(G.sph(0.018, 6, 5), RD, 0, -0.27, 0);
      if (!two) {
        SH(shapeGeo('kmbase', [[-0.05, 0], [-0.085, 0.06], [-0.05, 0.1], [-0.08, 0.17], [-0.035, 0.2], [0, 0.34], [0.035, 0.2], [0.09, 0.15], [0.05, 0.1], [0.08, 0.04], [0.05, 0]], 0.03), BKK, 0, 0.1, 0, { ot: 1.04 });
        for (const s of [-1, 1]) P(G.cone(0.016, 0.12, 4), BKK, s * 0.09, 0.2, 0, 0, 0, -s * 0.9);
        SH(shapeGeo('kmblade', [[-0.035, 0], [-0.05, 0.3], ['q', -0.06, 0.62, 0.02, 0.86], ['q', 0.0, 0.55, 0.035, 0.25], [0.03, 0]], 0.016), RD, -0.005, 0.32, 0, { ot: 1.04, emissive: RDE });
        glow(G.box(0.012, 0.42, 0.024), '#ffd0a0', -0.01, 0.52, 0);
      } else {
        SH(shapeGeo('km2blade', [[-0.03, 0], [-0.08, 0.2], ['q', -0.1, 0.5, -0.02, 0.78], ['q', 0.05, 0.55, 0.06, 0.3], [0.04, 0]], 0.016), RD, 0, 0.22, 0, { ot: 1.04, emissive: RDE });
        SH(shapeGeo('km2bone', [[-0.06, 0], [-0.1, 0.04], [-0.07, 0.08], [-0.11, 0.13], [-0.06, 0.15], [-0.08, 0.22], [-0.02, 0.2], [0.0, 0.27], [0.03, 0.19], [0.09, 0.22], [0.06, 0.14], [0.1, 0.09], [0.05, 0.06], [0.08, 0.01]], 0.034), BONE, 0, 0.13, 0, { ot: 1.04 });
        P(G.cone(0.02, 0.14, 4), RD, 0.05, 0.36, 0, 0, 0, -0.5, { emissive: RDE });
        glow(G.box(0.012, 0.36, 0.024), '#ffd0a0', -0.02, 0.48, 0);
      }
      break;
    }
    case 'igrisblade': { EDGE_FWD(); // Igris: đại đao bản rộng, hai mép gai lượn, lõi xanh rực, vân nứt sáng
      wrap(-0.3, 0.1, 0.034, '#0c1020', '#3a7ad8'); P(G.cone(0.05, 0.16, 5), '#141c34', 0, -0.36, 0, Math.PI);
      for (const s of [-1, 1]) { P(G.cone(0.05, 0.3, 5), '#141c34', s * 0.15, 0.13, 0, 0, 0, -s * 1.25); P(G.cone(0.03, 0.2, 4), '#141c34', s * 0.1, 0.05, 0, 0, 0, -s * 2.2); }
      const half = [[0.07, 0], [0.19, 0.1], [0.12, 0.2], [0.24, 0.36], [0.15, 0.46], [0.22, 0.68], [0.14, 0.76], [0.2, 0.98], [0.13, 1.06], [0.15, 1.36]], tip = [0, 1.9];
      SH(shapeGeo('igblade2', [...half, tip, ...half.map(([x, y]) => [-x, y]).reverse()], 0.03), '#16264a', 0, 0.12, 0, { ot: 1.03 });
      const inn = half.map(([x, y]) => [x * 0.42, y + 0.06]); glow(shapeGeo('igcore', [...inn, [0, 1.72], ...inn.map(([x, y]) => [-x, y]).reverse()], 0.042).g, '#3aa0f0', 0, 0.12 + 0.89, 0);
      glow(G.box(0.014, 1.35, 0.064), '#d8f6ff', 0, 0.85, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) glow(G.box(0.01, 0.13, 0.052), '#9ae8ff', s * 0.07, 0.34 + i * 0.22, 0, 0, 0, -s * 0.7);
      break;
    }
    case 'shadowspear': { // lính bóng tối: thương dài mũi lá, viền sáng xanh
      P(G.cyl(0.022, 0.026, 2.1, 10), '#0e111c', 0, 0.6); for (const y of [-0.2, 0.25, 1.5]) glow(G.cyl(0.029, 0.029, 0.03, 10), '#7ad8ff', 0, y, 0); P(G.cone(0.035, 0.14, 6), '#1c2236', 0, -0.5, 0, Math.PI);
      SH(shapeGeo('shspearhead', [[-0.03, 0], [-0.1, 0.1], [-0.04, 0.16], ['q', -0.09, 0.28, 0, 0.55], ['q', 0.09, 0.28, 0.04, 0.16], [0.1, 0.1], [0.03, 0]], 0.02), '#1c2236', 0, 1.64, 0, { ot: 1.04 });
      glow(G.box(0.014, 0.4, 0.045), '#9fe6ff', 0, 1.88, 0); grip = [Math.PI / 2 + 0.05, 0, 0];
      break;
    }
    case 'shadowaxe': { EDGE_FWD(); // lính khiên thịt: rìu chiến hai lưỡi
      P(G.cyl(0.032, 0.036, 1.7, 10), '#0e111c', 0, 0.5); wrap(-0.2, 0.12, 0.042, '#141828', '#3a5aa8'); P(G.cone(0.05, 0.2, 5), '#1c2236', 0, 1.43);
      for (const s of [-1, 1]) { const q = SH(shapeGeo('shaxe' + s, [[0, -0.1], [s * 0.18, -0.12], ['q', s * 0.34, -0.3, s * 0.4, -0.34], ['q', s * 0.5, 0, s * 0.4, 0.34], ['q', s * 0.34, 0.2, s * 0.18, 0.12], [0, 0.1]], 0.03), '#1c2236', 0, 1.12, 0, { ot: 1.03 }); glow(shapeGeo('shaxee' + s, [[s * 0.4, -0.34], ['q', s * 0.5, 0, s * 0.4, 0.34], ['q', s * 0.44, 0, s * 0.4, -0.34]], 0.04).g, '#9fe6ff', s * 0.425, 1.12, 0); glow(G.box(0.16, 0.014, 0.055), '#7ad8ff', s * 0.13, 1.12, 0); }
      break;
    }
    case 'shadowblade': { EDGE_FWD(); // kiếm lính bóng tối
      wrap(-0.14, 0.06, 0.025, '#10121c', '#2a3a6a'); P(G.box(0.18, 0.035, 0.06), '#1a1c2a', 0, 0.08);
      SH(shapeGeo('shblade', [[-0.035, 0], [-0.04, 0.6], [0, 0.72], [0.04, 0.6], [0.035, 0]], 0.014), '#1e2232', 0, 0.1, 0, { ot: 1.04 });
      glow(G.box(0.01, 0.6, 0.02), '#6a8aff', 0, 0.42, 0);
      break;
    }
    case 'bellionwhip': { EDGE_FWD(); // Bellion: kiếm roi – chuỗi đốt lưỡi kiếm nối nhau uốn cong, ánh tím
      wrap(-0.2, 0.1, 0.034, '#1a1426', '#8a6ad8'); P(G.box(0.26, 0.05, 0.08), '#2a2040', 0, 0.13);
      const cv = new THREE.CatmullRomCurve3([[0, 0.16, 0], [0.02, 0.55, 0], [0.1, 0.95, 0], [0.26, 1.3, 0], [0.48, 1.55, 0], [0.74, 1.66, 0]].map((v) => new THREE.Vector3(...v)));
      const N = 11; for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, pt = cv.getPointAt(u), tn = cv.getTangentAt(u); const sg = P(G.cone(0.05 - i * 0.002, 0.2, 4), i % 2 ? '#2a2040' : '#3a2e58', pt.x, pt.y, pt.z); sg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tn); sg.scale.z = 0.3; }
      for (let i = 0; i < 6; i++) { const pt = cv.getPointAt((i + 0.5) / 6); glow(G.sph(0.022, 6, 5), '#c8a8ff', pt.x, pt.y, pt.z + 0.02); }
      break;
    }
    case 'zedblade': { EDGE_FWD(); // lưỡi dao cẳng tay của Zed: ốp thép đen trên nắm tay, hai lưỡi cong sắc vươn ra trước, viền đỏ
      P(G.box(0.1, 0.16, 0.12), '#26262e', 0, 0.02, 0); P(G.box(0.104, 0.03, 0.124), '#c81e28', 0, 0.08, 0, 0, 0, 0, { outline: false });
      SH(shapeGeo('zedbl1', [[-0.04, 0], [-0.03, 0.4], ['q', 0.0, 0.62, 0.1, 0.78], ['q', 0.08, 0.45, 0.05, 0]], 0.014), '#3a3c46', 0, 0.1, 0.025, { ot: 1.04 });
      SH(shapeGeo('zedbl2', [[-0.03, 0], [-0.02, 0.3], ['q', 0.01, 0.46, 0.08, 0.58], ['q', 0.06, 0.32, 0.04, 0]], 0.012), '#3a3c46', 0, 0.1, -0.03, { ot: 1.04 });
      SH(shapeGeo('zededge', [[0.05, 0.02], ['q', 0.08, 0.45, 0.1, 0.78], ['q', 0.055, 0.5, 0.035, 0.03]], 0.018), '#ff2a2a', 0, 0.1, 0.025, { outline: false, emissive: '#a00' });
      break;
    }
    case 'dualdao': {
      wrap(-0.1, 0.1, 0.03, DARK, RED); P(G.box(0.24, 0.035, 0.07), GOLD, 0, 0.12);
      for (const sd of [-1, 1]) {
        const b = M(shapeGeo('ddblade', [[-0.03, 0], [-0.035, 0.45], ['q', -0.02, 0.62, 0.05, 0.68], ['q', 0.06, 0.5, 0.035, 0.3], [0.03, 0]], 0.01).g, STEEL, { outline: true, ot: 1.04 });
        b.position.set(sd * 0.08, 0.47, 0); b.rotation.set(0, sd < 0 ? Math.PI : 0, -0.22); g.add(b);
      }
      break;
    }
    case 'greatsword': { EDGE_FWD();
      wrap(-0.2, 0.16, 0.038, LEATHER, GOLD); P(G.sph(0.06, 10, 8), GOLD, 0, -0.24); P(G.sph(0.04, 8, 6), RED, 0, -0.24, 0.035, 0, 0, 0, { outline: false, emissive: '#600' });
      SH(shapeGeo('gsguard', [[-0.3, 0.05], ['q', -0.16, -0.04, 0, 0.0], ['q', 0.16, -0.04, 0.3, 0.05], [0.26, 0.11], ['q', 0, 0.05, -0.26, 0.11]], 0.07), GOLD, 0, 0.16);
      SH(shapeGeo('gsblade', [[-0.1, 0], [-0.095, 1.3], [-0.06, 1.42], [0, 1.6], [0.06, 1.42], [0.095, 1.3], [0.1, 0]], 0.018), STEEL, 0, 0.23, 0, { ot: 1.025 });
      P(G.box(0.03, 1.2, 0.04), '#9aa8bc', 0, 0.85, 0, 0, 0, 0, { outline: false });
      for (let i = 0; i < 4; i++) glow(G.box(0.05, 0.03, 0.042), '#5ad8ff', 0, 0.4 + i * 0.22, 0);
      break;
    }
    case 'scythe': { grip = [Math.PI / 2 + 0.35, Math.PI / 2, 0]; // lưỡi hái vươn ra phía trước
      P(G.cyl(0.03, 0.032, 1.9, 10), '#3a2a2a', 0, 0.55); wrap(-0.15, 0.15, 0.036, DARK, '#8a4ad0'); P(G.cone(0.04, 0.14, 8), IRON, 0, -0.45, 0, Math.PI);
      P(G.box(0.1, 0.14, 0.08), IRON, 0, 1.46); P(G.sph(0.045, 8, 6), '#c08aff', 0, 1.46, 0.05, 0, 0, 0, { outline: false, emissive: '#7a2ad0' });
      SH(shapeGeo('scyblade', [[0.02, 0.06], ['q', -0.5, 0.36, -1.1, -0.06], ['q', -0.5, 0.12, 0.02, -0.06]], 0.02, 0.008), STEEL, -0.02, 1.47, 0, { ot: 1.025 });
      break;
    }
    case 'whip': {
      wrap(-0.14, 0.14, 0.035, LEATHER, GOLD); P(G.sph(0.05, 10, 8), GOLD, 0, -0.18);
      const pts = []; for (let i = 0; i <= 14; i++) pts.push([Math.sin(i * 0.55) * 0.1, 0.16 + i * 0.13, Math.cos(i * 0.45) * 0.08 - 0.08]);
      put(g, M(tubeGeo('whip', pts, 0.02, 60), '#7a4528', { outline: true, ot: 1.2 }));
      const e = pts[pts.length - 1]; glow(G.cone(0.03, 0.12, 6), '#ff7ab0', e[0], e[1] + 0.05, e[2]);
      break;
    }
    case 'nunchaku': {
      const stick = latheGeo('nunst', [[0, 0], [0.03, 0.0], [0.034, 0.05], [0.03, 0.27], [0.032, 0.5], [0.026, 0.55], [0, 0.55]]);
      P(stick, WOOD, 0, -0.12); P(G.tor(0.034, 0.008, 10), GOLD, 0, 0.0, 0, Math.PI / 2, 0, 0, { outline: false }); P(G.tor(0.034, 0.008, 10), GOLD, 0, 0.3, 0, Math.PI / 2, 0, 0, { outline: false });
      for (let i = 0; i < 4; i++) P(G.tor(0.016, 0.005, 8), IRON, 0.03 + i * 0.035, 0.45 + i * 0.03, 0, 0, i % 2 ? Math.PI / 2 : 0, 0, { outline: false });
      const s2 = M(stick, WOOD, { outline: true, ot: 1.08 }); s2.position.set(0.16, 0.6, 0); s2.rotation.z = -0.7; g.add(s2);
      break;
    }
    case 'warhammer': { EDGE_FWD();
      P(G.cyl(0.036, 0.042, 1.25, 10), WOOD, 0, 0.46); wrap(-0.15, 0.15, 0.045, LEATHER, IRON); P(G.cone(0.05, 0.14, 8), IRON, 0, -0.24, 0, Math.PI);
      SH(shapeGeo('whhead', [[-0.26, -0.16], [0.26, -0.16], [0.28, 0.16], [-0.28, 0.16]], 0.3, 0.03), IRON, 0, 1.12);
      for (const s of [-1, 1]) { P(G.box(0.05, 0.36, 0.36), GOLD, s * 0.2, 1.12, 0); P(G.box(0.06, 0.28, 0.28), STEEL, s * 0.33, 1.12, 0); }
      P(G.cone(0.08, 0.3, 4), STEEL, 0, 1.42, 0, 0, Math.PI / 4); P(G.sph(0.05, 8, 6), '#ff8a4a', 0, 1.12, 0.17, 0, 0, 0, { outline: false, emissive: '#a03010' });
      break;
    }
    case 'tuchay': { // Gậy bóng chày của Tú Sena: gỗ sáng, cán nhỏ quấn băng hồng, núm chặn cuối cán, thân thuôn dần ra đầu gậy to tròn
      const BAT = '#d8b07a';
      P(G.cyl(0.03, 0.03, 0.4, 10), BAT, 0, 0.05); wrap(-0.13, 0.17, 0.034, '#ff3ac8', DARK);
      P(G.cyl(0.055, 0.055, 0.035, 14), BAT, 0, -0.17); P(G.sph(0.055, 12, 8), BAT, 0, -0.19).scale.y = 0.45; // núm chặn
      P(G.cyl(0.062, 0.03, 0.5, 14), BAT, 0, 0.5);    // thân thuôn
      P(G.cyl(0.078, 0.062, 0.42, 16), BAT, 0, 0.96); // đầu gậy
      P(G.sph(0.078, 16, 10), BAT, 0, 1.17).scale.y = 0.42;
      P(G.cyl(0.0785, 0.0765, 0.05, 16), '#1a1a22', 0, 0.86, 0, 0, 0, 0, { outline: false }); // vạch logo
      for (let i = 0; i < 3; i++) P(G.tor(0.066 + i * 0.004, 0.003, 12), '#b08a58', 0, 0.62 + i * 0.12, 0, Math.PI / 2, 0, 0, { outline: false }); // vân gỗ
      break;
    }
    case 'bosslaptop': // Laptop của Sếp: cầm cạnh máy, màn hình sáng
      P(G.box(0.46, 0.4, 0.035), '#8a94a6', 0, 0.29, -0.015); P(G.box(0.46, 0.4, 0.025), '#2f3542', 0, 0.29, 0.028);
      P(G.box(0.4, 0.33, 0.008), '#7ad8ff', 0, 0.29, 0.045, 0, 0, 0, { outline: false, emissive: '#2a80c0' });
      for (let i = 0; i < 3; i++) P(G.box(0.26 - i * 0.05, 0.022, 0.006), '#ffffff', -0.04, 0.38 - i * 0.07, 0.052, 0, 0, 0, { outline: false });
      P(G.sph(0.03, 8, 6), '#d8dce8', 0, 0.29, -0.036, 0, 0, 0, { outline: false });
      break;
    case 'demonhammer': { EDGE_FWD(); // Búa Quỷ Vương: đầu búa đen-đỏ có vết dung nham phát sáng, gai và đầu lâu
      P(G.cyl(0.04, 0.048, 1.4, 10), '#2a1418', 0, 0.5); wrap(-0.18, 0.18, 0.05, '#4a0a10', GOLD); P(G.cone(0.06, 0.22, 6), '#2a1418', 0, -0.3, 0, Math.PI);
      for (let i = 0; i < 3; i++) P(G.tor(0.05, 0.012, 10), IRON, 0, 0.35 + i * 0.25, 0, Math.PI / 2, 0, 0, { outline: false });
      SH(shapeGeo('dhhead', [[-0.34, -0.2], [-0.2, -0.24], [0.2, -0.24], [0.34, -0.2], [0.38, 0.2], [0.2, 0.26], [-0.2, 0.26], [-0.38, 0.2]], 0.38, 0.03), '#2a1a20', 0, 1.24);
      for (const s of [-1, 1]) {
        P(G.box(0.06, 0.44, 0.44), '#5a0a12', s * 0.26, 1.24, 0);
        P(G.cone(0.12, 0.34, 6), '#1a1016', s * 0.52, 1.24, 0, 0, 0, -s * Math.PI / 2);
        for (const zz of [-0.12, 0.12]) glow(G.box(0.02, 0.36, 0.015), '#ff4a1a', s * 0.1, 1.24, zz * 1.7);
      }
      P(G.cone(0.07, 0.36, 6), '#1a1016', 0, 1.6); P(G.cone(0.05, 0.22, 6), '#1a1016', 0.16, 1.5, 0, 0, 0, -0.5); P(G.cone(0.05, 0.22, 6), '#1a1016', -0.16, 1.5, 0, 0, 0, 0.5);
      P(G.sph(0.09, 10, 8), '#e8e0d0', 0, 1.24, 0.22); glow(G.sph(0.025, 6, 5), '#ff2a10', -0.035, 1.26, 0.3); glow(G.sph(0.025, 6, 5), '#ff2a10', 0.035, 1.26, 0.3);
      glow(G.sph(0.06, 8, 6), '#ff6a20', 0, 1.24, -0.22);
      break;
    }
    case 'crossbow': GUN();
      P(shapeGeo('cbstock', [[-0.04, -0.3], [0.04, -0.3], [0.05, 0.6], [-0.05, 0.6]], 0.09, 0.01).g, WOOD, 0, 0.15, 0, 0, 0, 0);
      P(G.box(0.05, 0.14, 0.07), DARK, 0, -0.08, -0.08, 0.3);
      put(g, M(tubeGeo('cblimb', [[-0.5, 0.52, 0], [-0.3, 0.64, 0], [0, 0.68, 0], [0.3, 0.64, 0], [0.5, 0.52, 0]], 0.022, 30), IRON, { outline: true, ot: 1.2 }));
      P(G.box(0.08, 0.1, 0.1), GUNM, 0, 0.66, 0); P(G.cyl(0.004, 0.004, 1.0, 4), '#eeeeee', 0, 0.48, 0, 0, 0, Math.PI / 2, { outline: false });
      P(G.cyl(0.01, 0.01, 0.62, 5), '#e8dcc0', 0, 0.58, 0.07, 0, 0, 0, { outline: false }); P(G.cone(0.03, 0.09, 4), STEEL, 0, 0.93, 0.07);
      P(G.box(0.03, 0.06, 0.04), GOLD, 0, 0.3, 0.07);
      break;
    case 'shotgun': GUN();
      for (const sx of [-0.024, 0.024]) P(G.cyl(0.024, 0.024, 0.9, 10), GUNM, sx, 0.58, 0.02);
      P(G.box(0.1, 0.3, 0.07), WOOD, 0, 0.5, -0.04); P(G.box(0.09, 0.26, 0.1), DARK, 0, 0.12, 0);
      P(shapeGeo('sgstock', [[-0.05, 0], [0.05, 0], [0.06, -0.34], [-0.07, -0.38]], 0.08, 0.01).g, WOOD, 0, -0.18, -0.03);
      P(G.box(0.02, 0.03, 0.02), GOLD, 0, 1.0, 0.05); P(G.tor(0.04, 0.008, 10, Math.PI), DARK, 0, 0.05, -0.08, 0, Math.PI / 2, 0, { outline: false });
      break;
    case 'staff': {
      P(G.cyl(0.028, 0.034, 1.6, 10), WOOD, 0, 0.6);
      for (let i = 0; i < 6; i++) P(G.tor(0.034, 0.008, 10), GOLD, 0, 0.1 + i * 0.24, 0, Math.PI / 2, 0, 0, { outline: false });
      P(G.tor(0.16, 0.022, 16, Math.PI * 1.4), GOLD, 0, 1.6, 0, 0, 0, -Math.PI * 0.2);
      glow(octa(0.1), '#7aeaff', 0, 1.62, 0); P(G.sph(0.16, 12, 9), '#7aeaff', 0, 1.62, 0, 0, 0, 0, { outline: false, emissive: '#2a90c0' }).material = new THREE.MeshBasicMaterial({ color: '#7aeaff', transparent: true, opacity: 0.25, depthWrite: false });
      for (const sd of [-1, 1]) P(G.cone(0.025, 0.18, 4), GOLD, sd * 0.14, 1.8, 0, 0, 0, -sd * 0.3);
      break;
    }
    case 'kunai': {
      wrap(-0.06, 0.08, 0.022, '#e8e0d0', RED); P(G.tor(0.045, 0.012, 12), IRON, 0, -0.12, 0);
      SH(shapeGeo('kunai', [[-0.03, 0], [-0.06, 0.18], [0, 0.42], [0.06, 0.18], [0.03, 0]], 0.012, 0.006), STEEL, 0, 0.09);
      P(shapeGeo('kunai', [[-0.03, 0], [-0.06, 0.18], [0, 0.42], [0.06, 0.18], [0.03, 0]], 0.012, 0.006).g, STEEL, 0.14, 0.2, -0.02, 0, 0, -0.2).scale.setScalar(0.8);
      break;
    }
    // ---- súng: nòng theo +Y, mặt trên là +Z ----
    case 'pistol': case 'gunfiend': GUN();
      P(shapeGeo('rvgrip', [[-0.03, 0], [0.04, 0], ['q', 0.06, -0.12, 0.03, -0.22], [-0.04, -0.2], ['q', -0.02, -0.1, -0.03, 0]], 0.06).g, '#7a4a2a', 0, -0.06, -0.06, Math.PI / 2, 0, 0);
      P(G.box(0.07, 0.18, 0.1), IRON, 0, 0.08, 0.0);
      P(G.cyl(0.058, 0.058, 0.13, 6), STEEL, 0, 0.17, 0.02); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; P(G.cyl(0.012, 0.012, 0.131, 6), DARK, Math.sin(a) * 0.045, 0.17, 0.02 + Math.cos(a) * 0.045, 0, 0, 0, { outline: false }); }
      P(G.cyl(0.024, 0.024, 0.36, 8), STEEL, 0, 0.42, 0.05); P(G.box(0.03, 0.34, 0.016), IRON, 0, 0.42, 0.08);
      P(G.box(0.012, 0.03, 0.02), GOLD, 0, 0.58, 0.09); P(G.box(0.02, 0.06, 0.03), IRON, 0, 0.0, 0.06, -0.5); P(G.tor(0.035, 0.007, 10, Math.PI), DARK, 0, 0.05, -0.07, 0, Math.PI / 2, 0, { outline: false });
      break;
    case 'smg': GUN();
      P(G.box(0.07, 0.42, 0.1), GUNM, 0, 0.2, 0); P(G.box(0.072, 0.3, 0.012), '#5ad0ff', 0, 0.2, 0.056, 0, 0, 0, { outline: false, emissive: '#1a6080' });
      P(G.cyl(0.03, 0.03, 0.16, 10), BLACK, 0, 0.48, 0.0); P(G.cyl(0.018, 0.018, 0.06, 8), IRON, 0, 0.58, 0.0);
      P(G.box(0.05, 0.07, 0.26), DARK, 0, 0.26, -0.16, 0.12); P(G.box(0.05, 0.05, 0.12), DARK, 0, 0.38, -0.09);
      P(G.box(0.04, 0.2, 0.05), BLACK, 0, -0.1, 0.0); P(G.box(0.06, 0.04, 0.09), BLACK, 0, -0.2, -0.02);
      P(G.box(0.04, 0.08, 0.04), BLACK, 0, 0.24, 0.08); glow(G.sph(0.012, 6, 5), '#ff3a3a', 0, 0.24, 0.1);
      break;
    case 'rifle': GUN();
      P(shapeGeo('akstock', [[-0.03, 0], [0.04, 0], [0.06, -0.3], [-0.06, -0.32]], 0.07, 0.01).g, '#8a5030', 0, -0.08, -0.03);
      P(G.box(0.075, 0.42, 0.11), GUNM, 0, 0.22, 0); P(G.box(0.07, 0.24, 0.1), '#8a5030', 0, 0.54, -0.01);
      P(G.cyl(0.02, 0.02, 0.36, 8), IRON, 0, 0.82, 0.01); P(G.cyl(0.012, 0.012, 0.3, 6), IRON, 0, 0.6, 0.06);
      put(g, M(tubeGeo('akmag', [[0, 0.3, -0.06], [0, 0.32, -0.16], [0, 0.38, -0.27]], 0.032, 12), DARK, { outline: true, ot: 1.08 }));
      P(G.box(0.02, 0.04, 0.04), IRON, 0, 0.96, 0.05); P(G.box(0.02, 0.03, 0.03), GOLD, 0, 0.32, 0.07);
      break;
    case 'sniper': GUN();
      P(shapeGeo('snstock', [[-0.03, 0], [0.04, 0], [0.07, -0.34], [-0.07, -0.38], [-0.05, -0.16]], 0.08, 0.012).g, '#3e4a3a', 0, -0.1, -0.02);
      P(G.box(0.07, 0.5, 0.1), '#4a5a48', 0, 0.22, 0); P(G.cyl(0.022, 0.028, 0.9, 10), BLACK, 0, 0.9, 0.01);
      P(G.box(0.05, 0.1, 0.05), IRON, 0, 1.38, 0.01); for (const s of [-1, 1]) P(G.box(0.012, 0.06, 0.03), IRON, s * 0.028, 1.38, 0.01, 0, 0, 0, { outline: false });
      P(G.cyl(0.04, 0.04, 0.34, 12), DARK, 0, 0.26, 0.1); P(G.cyl(0.05, 0.04, 0.06, 12), DARK, 0, 0.45, 0.1); P(G.cyl(0.05, 0.04, 0.05, 12), DARK, 0, 0.08, 0.1, Math.PI);
      glow(G.cyl(0.042, 0.042, 0.01, 12), '#5ad8ff', 0, 0.48, 0.1); P(G.box(0.03, 0.05, 0.04), IRON, 0, 0.26, 0.15);
      P(G.box(0.05, 0.08, 0.14), IRON, 0, 0.18, -0.1); for (const s of [-1, 1]) P(G.cyl(0.008, 0.008, 0.3, 5), IRON, s * 0.03, 0.95, -0.04, 0.15, 0, 0, { outline: false });
      break;
    case 'rocket': GUN();
      P(G.cyl(0.1, 0.1, 1.1, 14), '#4a6a3a', 0, 0.3, 0.05); P(G.cyl(0.12, 0.1, 0.14, 14), DARK, 0, 0.88, 0.05); P(G.cyl(0.1, 0.13, 0.14, 14), DARK, 0, -0.28, 0.05);
      for (const y of [0.0, 0.55]) P(G.cyl(0.104, 0.104, 0.04, 14), '#ffd24a', 0, y, 0.05, 0, 0, 0, { outline: false });
      P(G.cone(0.075, 0.2, 10), RED, 0, 1.03, 0.05, 0, 0, 0, { emissive: '#601010' });
      P(G.box(0.04, 0.14, 0.12), DARK, 0, -0.02, -0.1); P(G.box(0.04, 0.12, 0.1), DARK, 0, 0.4, -0.09);
      P(G.box(0.06, 0.16, 0.06), IRON, 0, 0.35, 0.18); glow(G.sph(0.018, 6, 5), '#3aff6a', 0, 0.42, 0.21);
      break;
    case 'grenade': GUN();
      P(shapeGeo('gstock', [[-0.03, 0], [0.04, 0], [0.06, -0.24], [-0.05, -0.26]], 0.07, 0.01).g, WOOD, 0, -0.06, -0.02);
      P(G.cyl(0.11, 0.11, 0.18, 6), IRON, 0, 0.12, 0.02);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.52; P(G.cyl(0.03, 0.03, 0.19, 8), BLACK, Math.sin(a) * 0.075, 0.12, 0.02 + Math.cos(a) * 0.075, 0, 0, 0, { outline: false }); }
      P(G.cyl(0.065, 0.07, 0.48, 12), '#6a7a40', 0, 0.45, 0.03); P(G.cyl(0.075, 0.075, 0.05, 12), GOLD, 0, 0.68, 0.03);
      P(G.box(0.05, 0.1, 0.06), DARK, 0, 0.0, -0.09); P(G.box(0.04, 0.12, 0.08), DARK, 0, 0.4, -0.08);
      break;
    case 'laser': GUN();
      P(shapeGeo('lzgrip', [[-0.03, 0], [0.04, 0], [0.06, -0.18], [-0.02, -0.2]], 0.06).g, '#d8d8f0', 0, -0.04, -0.06, Math.PI / 2, 0, 0);
      P(G.box(0.08, 0.34, 0.12), '#e8e8ff', 0, 0.18, 0.02); P(G.box(0.084, 0.3, 0.014), '#ff5af0', 0, 0.18, 0.08, 0, 0, 0, { outline: false, emissive: '#c020b0' });
      P(G.cyl(0.035, 0.03, 0.3, 12), '#e8e8ff', 0, 0.46, 0.03);
      for (const y of [0.36, 0.46, 0.56]) glow(G.tor(0.042, 0.01, 12), '#ff5af0', 0, y, 0.03, Math.PI / 2);
      glow(G.sph(0.04, 10, 8), '#ffd0ff', 0, 0.63, 0.03); glow(G.sph(0.035, 8, 6), '#ff5af0', 0, 0.1, 0.1);
      break;
    case 'yjspear': { // Tam tiêm lưỡng nhận thương (Dương Tiễn): cán đen đai bạc, mũi bạc dài nhiều ngạnh, tua đỏ
      const SIL = '#d6dfee', DKS = '#2a2d38';
      P(G.cyl(0.025, 0.028, 2.4, 12), DKS, 0, 0.8);
      for (const y of [-0.3, 0.2, 0.7, 1.4, 1.75]) P(G.cyl(0.036, 0.036, 0.05, 12), SIL, 0, y);
      wrap(-0.12, 0.12, 0.034, '#1a1c24', SIL); P(G.cone(0.04, 0.2, 8), SIL, 0, -0.5, 0, Math.PI);
      P(G.cyl(0.05, 0.036, 0.16, 12), SIL, 0, 1.95);
      SH(shapeGeo('yjblade', [[-0.016, 0], ['q', -0.1, 0.2, -0.03, 0.62], [0, 1.0], [0.03, 0.62], ['q', 0.1, 0.2, 0.016, 0]], 0.02), '#eef3fb', 0, 2.03, 0, { ot: 1.04 });
      for (const sd of [-1, 1]) SH(shapeGeo('yjprong' + (sd > 0 ? 'r' : 'l'), [[0, 0], ['q', sd * 0.1, 0.05, sd * 0.13, 0.3], ['q', sd * 0.07, 0.15, 0, 0.12]], 0.018), SIL, sd * 0.03, 2.0, 0, { ot: 1.04 });
      for (let i = 0; i < 6; i++) P(G.cyl(0.013, 0.004, 0.3, 4), '#c8202e', Math.sin(i * 1.05) * 0.04, 1.92, Math.cos(i * 1.05) * 0.04, Math.cos(i * 1.05) * 0.4, 0, -Math.sin(i * 1.05) * 0.4, { outline: false });
      grip = [Math.PI / 2 + 0.05, 0, 0];
      break;
    }
    case 'thietphien': { EDGE_FWD(); // liềm kama của Akali: cán gỗ đỏ sẫm quấn dây, lưỡi thép cong quặp xuống, gai ngược sau sống
      const ST = '#dfe4ee', WD = '#5a2a1a';
      P(G.cyl(0.022, 0.026, 0.56, 10), WD, 0, 0.1);
      wrap(-0.16, 0.08, 0.03, '#2a1a12', '#7a5a3a');
      P(G.sph(0.034, 8, 6), '#3a2a20', 0, -0.19);
      P(G.cyl(0.034, 0.03, 0.05, 10), '#8a8f9a', 0, 0.37);
      SH(shapeGeo('kamablade', [[-0.03, 0.02], [0.08, 0.03], ['q', 0.4, 0.04, 0.6, -0.2], ['q', 0.38, -0.05, 0.07, -0.05], [-0.03, -0.04]], 0.016), ST, 0, 0.38, 0, { ot: 1.05 });
      SH(shapeGeo('kamaspike', [[0, 0.02], [-0.15, 0.04], [0, -0.03]], 0.014), ST, 0, 0.38, 0, { ot: 1.05 });
      break;
    }
    case 'daidao': { EDGE_FWD(); // kiếm Man Vương (Tryndamere): đại kiếm cong bản rộng, thép sẫm, mép lưỡi phát sáng lam, chắn kiếm gắn ngọc
      const ST = '#4a5868', ST2 = '#2a323e', CY = '#5ae8ff';
      wrap(-0.2, 0.12, 0.035, '#1a1418', '#4a3a30');
      P(G.sph(0.05, 10, 8), ST2, 0, -0.24);
      P(G.box(0.32, 0.07, 0.1), ST2, 0.03, 0.15);
      for (const s of [-1, 1]) P(G.cone(0.03, 0.12, 5), ST2, 0.03 + s * 0.2, 0.15, 0, 0, 0, s * -Math.PI / 2);
      glow(G.sph(0.035, 8, 6), CY, 0.03, 0.15, 0.055);
      SH(shapeGeo('tryndblade', [[-0.05, 0], [-0.06, 0.8], ['q', -0.05, 1.3, 0.12, 1.55], ['q', 0.32, 1.2, 0.28, 0.7], ['q', 0.22, 0.25, 0.07, 0]], 0.03), ST, 0, 0.19, 0, { ot: 1.04 });
      const edge = [[0.085, 0.2], [0.2, 0.45], [0.27, 0.75], [0.26, 1.1], [0.14, 1.52]].map(([x, y]) => new THREE.Vector3(x + 0.012, y + 0.19, 0));
      glow(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 24, 0.013, 5), CY, 0, 0, 0);
      for (let i = 0; i < 3; i++) glow(G.box(0.035, 0.09, 0.034), CY, 0.07 + i * 0.02, 0.5 + i * 0.3, 0);
      break;
    }
    case 'lucspear': { // Thương Băng Lam (Lucius): cán thép xanh sẫm khảm bạc, mũi thương dài sắc lẹm, ngọc lam phát sáng ở chân lưỡi
      const SIL = '#cdd8ec', NAVY = '#26396a', BLU = '#3a8fe0';
      P(G.cyl(0.026, 0.03, 2.3, 12), NAVY, 0, 0.75);
      for (const y of [-0.3, 0.1, 0.5, 1.3, 1.62]) P(G.cyl(0.04, 0.04, 0.05, 12), SIL, y > 1 ? 0 : 0, y);
      wrap(-0.12, 0.12, 0.034, '#1a2548', SIL);
      P(G.cone(0.04, 0.2, 8), SIL, 0, -0.5, 0, Math.PI);                                    // mũi đuôi
      P(G.cyl(0.05, 0.035, 0.16, 12), SIL, 0, 1.78);                                         // ống bịt cổ lưỡi
      for (const sd of [-1, 1]) P(G.cone(0.03, 0.34, 5), SIL, sd * 0.1, 1.74, 0, 0, 0, sd * -0.75); // hai cánh ngạnh
      glow(G.sph(0.05, 10, 8), BLU, 0, 1.9, 0);
      SH(shapeGeo('lucblade', [[-0.016, 0], ['q', -0.12, 0.2, -0.034, 0.7], [0, 1.15], [0.034, 0.7], ['q', 0.12, 0.2, 0.016, 0]], 0.02), '#e4ecf8', 0, 1.92, 0, { ot: 1.04 });
      P(G.box(0.012, 0.8, 0.026), BLU, 0, 2.35, 0, 0, 0, 0, { outline: false, emissive: '#2a6ab8' }); // sống lưỡi lam
      for (let i = 0; i < 5; i++) P(G.cyl(0.012, 0.004, 0.2, 4), BLU, Math.sin(i * 1.26) * 0.04, 1.7, Math.cos(i * 1.26) * 0.04, Math.cos(i * 1.26) * 0.35, 0, -Math.sin(i * 1.26) * 0.35, { outline: false }); // tua lam
      grip = [Math.PI / 2 + 0.05, 0, 0];
      break;
    }
    case 'ruyistaff': { // Như Ý Kim Cô Bổng (Ngộ Không): thân đỏ sẫm, hai đầu bịt vàng dài chạm hoa văn
      P(G.cyl(0.032, 0.032, 2.5, 12), '#8a1a16', 0, 0.5);
      for (const y of [-0.66, 1.66]) { P(G.cyl(0.046, 0.046, 0.42, 12), GOLD, 0, y); for (const d of [-0.15, 0, 0.15]) P(G.tor(0.048, 0.01, 12), '#fff0a0', 0, y + d, 0, Math.PI / 2, 0, 0, { outline: false }); }
      grip = [Math.PI / 2 + 0.05, 0, 0];
      break;
    }
    case 'ruyi': { // Gậy Như Ý: thân đỏ, hai đầu bịt vàng
      P(G.cyl(0.034, 0.034, 2.6, 12), '#b8201a', 0, 0.55);
      for (const y of [-0.75, 1.85]) { P(G.cyl(0.05, 0.05, 0.28, 12), GOLD, 0, y); P(G.tor(0.05, 0.012, 12), '#fff0a0', 0, y + (y < 0 ? 0.15 : -0.15), 0, Math.PI / 2, 0, 0, { outline: false }); }
      for (let i = 0; i < 5; i++) P(G.tor(0.036, 0.007, 10), GOLD, 0, -0.3 + i * 0.4, 0, Math.PI / 2, 0, 0, { outline: false });
      grip = [Math.PI / 2 + 0.05, 0, 0];
      break;
    }
    case 'infinityfist': // Găng Vô Hạ Hạn: găng đen, quả cầu xanh – đỏ – tím xoay quanh nắm tay
      P(G.sph(0.085, 12, 10), '#1a1c2a', 0, 0.02, 0, 0, 0, 0, { emissive: '#0a0a20' }).scale.set(1, 1.1, 1.2);
      P(G.cyl(0.07, 0.08, 0.16, 12), '#22263a', 0, -0.1);
      glow(G.tor(0.11, 0.012, 16), '#7ab8ff', 0, 0.02, 0, Math.PI / 2);
      glow(G.sph(0.035, 8, 6), '#3a8aff', 0.11, 0.06, 0.02); glow(G.sph(0.035, 8, 6), '#ff2a3a', -0.11, 0.06, 0.02); glow(G.sph(0.04, 8, 6), '#b05aff', 0, 0.02, 0.1);
      break;
    case 'goldgauntlet': // găng năng lượng ôm nắm tay
      P(G.sph(0.085, 12, 10), '#ffd700', 0, 0.02, 0, 0, 0, 0, { emissive: '#a07a00' }).scale.set(1, 1.1, 1.2);
      P(G.cyl(0.07, 0.08, 0.16, 12), '#c8a020', 0, -0.1);
      for (const x of [-0.045, -0.015, 0.015, 0.045]) P(G.box(0.022, 0.03, 0.05), '#fff4a0', x, 0.06, 0.07, 0, 0, 0, { outline: false, emissive: '#ffd700' });
      glow(G.sph(0.03, 8, 6), '#7af0ff', 0, 0.0, 0.095);
      break;
    case 'firestaff': case 'icestaff': { // trượng rồng: đầu rồng ngậm ngọc
      const fire = key === 'firestaff', c1 = fire ? '#7a1a10' : '#2a5a9a', gem = fire ? '#ff6a1a' : '#8ae8ff';
      P(G.cyl(0.03, 0.036, 1.65, 10), c1, 0, 0.6);
      for (let i = 0; i < 4; i++) P(G.tor(0.036, 0.008, 10), GOLD, 0, 0.1 + i * 0.32, 0, Math.PI / 2, 0, 0, { outline: false });
      P(G.cone(0.09, 0.3, 6), c1, 0, 1.52, 0.05, 0.5); P(G.box(0.12, 0.1, 0.22), c1, 0, 1.6, 0.12);
      for (const sx of [-1, 1]) P(G.cone(0.025, 0.2, 5), GOLD, sx * 0.05, 1.68, 0.0, -0.6, 0, sx * 0.2);
      glow(octa(0.09), gem, 0, 1.6, 0.27);
      P(G.sph(0.14, 10, 8), gem, 0, 1.6, 0.27, 0, 0, 0, { outline: false }).material = new THREE.MeshBasicMaterial({ color: gem, transparent: true, opacity: 0.3, depthWrite: false });
      break;
    }
    case 'ntofo': { // khiên đá Ntofo của K'Sante: phiến đá đẽo góc cạnh thật dày ôm cẳng tay, viền vàng, gai vàng, rãnh ngọc lam phát sáng
      const TE = '#3ae0c0', ST = '#4c525e', ST2 = '#363b45', GO = '#d9a63a';
      P(G.cyl(0.036, 0.036, 0.3, 8), '#5a3a20', 0, 0.02, 0.02, Math.PI / 2); // tay nắm
      for (const z of [-0.06, 0.1]) P(G.tor(0.04, 0.012, 8), GO, 0, 0.02, z, 0, 0, 0, { outline: false });
      const slab = [[-0.22, -0.5], [0.22, -0.5], [0.31, -0.3], [0.29, 0.52], [0.16, 0.76], [-0.16, 0.76], [-0.29, 0.52], [-0.31, -0.3]];
      SH(shapeGeo('ntofoRim', slab.map(([x, y]) => [x * 1.09, y * 1.06 + 0.008]), 0.1, 0.01), GO, 0, 0, -0.17, { ot: 1.04 }); // viền vàng phía sau
      SH(shapeGeo('ntofo', slab, 0.13, 0.018), ST, 0, 0, -0.12, { ot: 1.03 }); // phiến đá chính
      SH(shapeGeo('ntofoIn', slab.map(([x, y]) => [x * 0.72, y * 0.78 + 0.05]), 0.03, 0.006), ST2, 0, 0, -0.03, { outline: false }); // mặt đá khắc lõm
      for (const s of [-1, 1]) { // đá sứt góc + gai vàng ở hai vai khiên + đinh tán
        P(octa(0.07), ST2, s * 0.27, -0.42, -0.1, 0.4, 0.3, 0.2);
        P(G.cone(0.05, 0.24, 6), GO, s * 0.26, 0.74, -0.1, 0, 0, -s * 0.55);
        P(G.cone(0.035, 0.16, 6), GO, s * 0.33, 0.2, -0.1, 0, 0, -s * Math.PI / 2);
        for (const y of [-0.36, 0.06, 0.48]) P(G.sph(0.026, 8, 6), GO, s * 0.25, y, -0.02, 0, 0, 0, { outline: false });
      }
      P(G.cone(0.06, 0.3, 6), GO, 0, 0.92, -0.1); // gai giữa đỉnh
      P(G.box(0.5, 0.05, 0.16), GO, 0, -0.2, -0.1); P(G.box(0.46, 0.05, 0.16), GO, 0, 0.45, -0.1); // đai vàng ngang
      // rãnh ngọc lam: đường dọc + 3 viên ngọc hình thoi lớn + hoa văn chữ V
      glow(G.box(0.03, 0.95, 0.02), TE, 0, 0.13, -0.008);
      for (const y of [-0.3, 0.13, 0.56]) { glow(G.box(0.15, 0.15, 0.03), TE, 0, y, 0.0, 0, 0, Math.PI / 4); P(G.box(0.2, 0.2, 0.02), GO, 0, y, -0.012, 0, 0, Math.PI / 4, { outline: false }); }
      for (const s of [-1, 1]) for (const y of [-0.08, 0.34]) glow(G.box(0.15, 0.022, 0.02), TE, s * 0.1, y, -0.008, 0, 0, s * 0.6);
      P(G.sph(0.26, 10, 8), TE, 0, 0.13, -0.02, 0, 0, 0, { outline: false, cast: false }).material = new THREE.MeshBasicMaterial({ color: TE, transparent: true, opacity: 0.1, depthWrite: false });
      break;
    }
    case 'ntofoblade': { EDGE_FWD(); // K'Sante Khô máu: đá Ntofo vỡ lộ ra lưỡi đao vàng – tay cầm ngang kiểu tonfa, lưỡi dài viền ngọc lam, gai ngược ôm cẳng tay
      const GO = '#e7b94b', TE = '#3ae0c0';
      P(G.cyl(0.036, 0.036, 0.26, 8), '#3a2216', 0, 0, 0.0, Math.PI / 2); for (const z of [-0.09, 0.09]) P(G.tor(0.04, 0.012, 8), GO, 0, 0, z, 0, 0, 0, { outline: false });
      P(G.box(0.12, 0.16, 0.1), '#2a2e36', 0, 0.06, -0.08); glow(G.box(0.06, 0.06, 0.02), TE, 0, 0.06, -0.025, 0, 0, Math.PI / 4);
      SH(shapeGeo('ksblade', [[-0.06, 0], [-0.07, 0.6], ['q', -0.06, 0.92, 0.04, 1.08], ['q', 0.04, 0.8, 0.07, 0.55], [0.06, 0]], 0.03), GO, 0, 0.12, -0.08, { ot: 1.035 });
      glow(G.box(0.016, 0.78, 0.034), TE, -0.04, 0.55, -0.08); glow(G.box(0.01, 0.5, 0.034), '#c8fff0', 0.035, 0.45, -0.08);
      SH(shapeGeo('ksspike', [[-0.045, 0], [0, -0.38], [0.045, 0]], 0.026), GO, 0, -0.02, -0.08, { ot: 1.04 }); // gai ngược dọc cẳng tay
      for (const y of [0.3, 0.55, 0.8]) P(G.sph(0.022, 8, 6), TE, 0.0, y, -0.045, 0, 0, 0, { outline: false, emissive: TE });
      break;
    }
    case 'ksallblade': { EDGE_FWD(); // K'Sante Tất tay: đao cong dài lưỡi thép sẫm, mép lưỡi ánh cầu vồng (hồng – cam – ngọc lam), chuôi vàng ngọc
      const GO = '#e7b94b', TE = '#3ae0c0';
      wrap(-0.13, 0.11, 0.034, '#2a3a44', GO); P(G.sph(0.045, 10, 8), GO, 0, -0.16); glow(G.box(0.05, 0.05, 0.05), TE, 0, -0.16, 0.03, 0, 0, Math.PI / 4);
      SH(shapeGeo('ksallguard', [[-0.12, 0], ['q', 0, 0.06, 0.12, 0], [0.1, 0.06], ['q', 0, 0.1, -0.1, 0.06]], 0.06), GO, 0, 0.12, 0);
      // lưỡi cong như lưỡi liềm dài, cong về phía sống
      SH(shapeGeo('ksallblade', [[-0.05, 0], ['q', -0.09, 0.7, 0.12, 1.35], ['q', 0.2, 1.45, 0.16, 1.25], ['q', 0.06, 0.62, 0.07, 0]], 0.022), '#6a7a90', 0, 0.16, 0, { ot: 1.03 });
      const edge = tubeGeo('ksalledge', [[0.07, 0.17, 0], [0.08, 0.5, 0], [0.105, 0.85, 0], [0.15, 1.15, 0], [0.19, 1.38, 0]], 0.024);
      P(edge, '#ff6aa8', 0, 0, 0.012, 0, 0, 0, { outline: false, emissive: '#ff6aa8', cast: false });
      P(edge, TE, 0, 0, -0.012, 0, 0, 0, { outline: false, emissive: TE, cast: false });
      glow(G.box(0.012, 0.55, 0.03), '#ffb84a', 0.05, 0.55, 0, 0, 0, -0.06); glow(G.box(0.01, 0.35, 0.03), '#c8fff0', 0.1, 1.0, 0, 0, 0, -0.25);
      for (const y of [0.35, 0.7]) P(G.sph(0.022, 8, 6), GO, -0.01, y, 0, 0, 0, 0, { outline: false });
      break;
    }
    case 'starcleaver':
    case 'thanosblade': { // Đại đao hai lưỡi của Thanos: cán dài quấn vàng, hai lưỡi thép bản rộng, gờ tím phát sáng, quả cầu vàng ở hai đầu cán
      grip = [Math.PI / 2 + 0.35, -Math.PI / 2, 0];
      wrap(-0.28, 0.28, 0.034, '#3a2a18', GOLD);
      for (const y of [0.3, -0.3]) { P(G.tor(0.052, 0.014, 14), GOLD, 0, y, 0, Math.PI / 2); P(G.sph(0.05, 10, 8), GOLD, 0, y * 1.07, 0).scale.set(1.1, 0.7, 1.1); }
      P(G.sph(0.034, 8, 6), '#c8a0ff', 0, 0, 0.034, 0, 0, 0, { outline: false, emissive: '#8a4ae0' });
      SH(shapeGeo('thblade1b', [[-0.08, 0], [-0.13, 0.35], [-0.12, 0.72], ['q', -0.1, 1.08, 0, 1.3], ['q', 0.12, 1.06, 0.13, 0.7], [0.15, 0.32], [0.08, 0]], 0.026), '#aeb6c8', 0, 0.34, 0, { ot: 1.03 });
      SH(shapeGeo('thedge1', [[-0.012, 0], [-0.018, 0.7], ['q', -0.012, 1.0, 0, 1.12], ['q', 0.012, 1.0, 0.018, 0.7], [0.012, 0]], 0.03), '#5a5f72', 0, 0.4, 0, { outline: false }); // sống đao sẫm
      SH(shapeGeo('thblade2b', [[-0.08, 0], [-0.12, -0.3], [-0.11, -0.5], ['q', -0.09, -0.8, 0, -0.98], ['q', 0.1, -0.78, 0.12, -0.5], [0.13, -0.26], [0.08, 0]], 0.026), '#aeb6c8', 0, -0.34, 0, { ot: 1.03 });
      glow(G.box(0.02, 0.85, 0.034), '#b07aff', 0, 0.8, 0.0); glow(G.box(0.02, 0.6, 0.034), '#b07aff', 0, -0.64, 0.0);
      for (let i = 0; i < 3; i++) glow(G.sph(0.022, 6, 5), '#e0c0ff', 0, 0.5 + i * 0.28, 0.02);
      break;
    }
    case 'emsword': { EDGE_FWD(); // Kiếm Hoa Anh Đào của Kẻ Hủy Diệt Giấc Mơ: lưỡi cong dài, cán quấn hồng, chắn kiếm hình hoa, sống lưỡi phát sáng hồng
      wrap(-0.2, 0.12, 0.026, '#ff7ab0', '#2a1420'); P(G.sph(0.04, 10, 8), GOLD, 0, -0.24);
      P(G.cyl(0.007, 0.007, 0.16, 4), '#ffd0e4', 0, -0.32, 0, 0, 0, 0.3, { outline: false }); P(G.sph(0.03, 8, 6), '#ff7ab0', 0.03, -0.4, 0, 0, 0, 0, { outline: false });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; P(G.sph(0.055, 10, 8), '#ffb7d0', Math.sin(a) * 0.065, 0.145, Math.cos(a) * 0.065, 0, 0, 0, { ot: 1.1 }).scale.set(1, 0.4, 1); }
      P(G.sph(0.03, 8, 6), GOLD, 0, 0.16, 0, 0, 0, 0, { outline: false, emissive: '#7a5a10' });
      SH(shapeGeo('emblade', [[-0.034, 0], [-0.036, 0.9], ['q', -0.032, 1.38, 0.03, 1.62], ['q', 0.046, 1.3, 0.04, 0.9], [0.036, 0]], 0.012), '#eef2f8', 0, 0.18, 0, { ot: 1.03 });
      glow(G.box(0.012, 1.25, 0.02), '#ff6aa8', -0.028, 0.78, 0);
      for (let i = 0; i < 4; i++) glow(G.sph(0.022, 6, 5), '#ffd0e4', 0.005, 0.45 + i * 0.3, 0.012);
      break;
    }
    case 'tojidagger': { EDGE_FWD(); // Đao xích của Toji: lưỡi đao thẳng bản rộng ánh tím, chắn có móc ngược, chuôi quấn đen nối sợi xích dài buông thõng
      wrap(-0.2, 0.1, 0.026, '#1d1b22', '#6a4a9a'); P(G.cyl(0.034, 0.03, 0.05, 10), IRON, 0, -0.23);
      P(G.tor(0.04, 0.011, 10), '#9aa0aa', 0, -0.29, 0, 0, Math.PI / 2, 0, { outline: false }); // khoen nối xích
      P(G.box(0.2, 0.035, 0.065), '#3a3048', 0, 0.12);
      SH(shapeGeo('tjhook', [[0, 0], [0.03, 0.02], ['q', 0.1, 0.08, 0.08, 0.2], ['q', 0.06, 0.09, 0.0, 0.05]], 0.012), '#c8c0e0', 0.09, 0.12, 0, { ot: 1.04 }); // móc ngược
      SH(shapeGeo('tjblade', [[-0.048, 0], [-0.05, 0.72], ['q', -0.04, 0.86, 0.0, 0.94], ['q', 0.05, 0.8, 0.048, 0.6], [0.046, 0]], 0.013), '#d4c4f4', 0, 0.14, 0, { ot: 1.035 });
      glow(G.box(0.022, 0.76, 0.03), '#a040ff', -0.03, 0.52, 0); glow(G.box(0.01, 0.62, 0.03), '#e0b8ff', 0.022, 0.46, 0);
      // sợi xích: các mắt xích xoay xen kẽ dọc theo đường cong buông xuống từ chuôi
      const ch = new THREE.CatmullRomCurve3([[0, -0.3, 0], [0.04, -0.55, -0.06], [0.1, -0.8, -0.02], [0.06, -1.02, 0.1], [-0.06, -1.12, 0.16], [-0.16, -1.04, 0.08], [-0.2, -0.86, -0.04]].map((v) => new THREE.Vector3(...v)));
      const N = 22; for (let k = 1; k <= N; k++) { const u = k / N, pt = ch.getPointAt(u), tn = ch.getTangentAt(u); const l = P(G.tor(0.03, 0.012, 6, 10), k % 2 ? '#9aa0b0' : '#70768a', pt.x, pt.y, pt.z, 0, 0, 0, { outline: false }); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tn); if (k % 2) l.rotateOnAxis(new THREE.Vector3(0, 0, 1), Math.PI / 2); l.scale.set(1, 1.6, 1); }
      P(G.cone(0.035, 0.09, 6), IRON, -0.2, -0.84, -0.04, 0, 0, 0.3); // quả nặng cuối xích
      break;
    }
    case 'invspear': { grip = [Math.PI / 2 + 0.1, 0, 0]; // Thiên Nghịch Mâu: đoản mâu lưỡi đôi cong ngược, cán ngắn, dây xích dài
      wrap(-0.14, 0.14, 0.026, '#3a2e4a', '#b8a0ff'); P(G.cyl(0.035, 0.03, 0.05, 10), IRON, 0, -0.17);
      for (let i = 0; i < 6; i++) P(G.tor(0.022, 0.007, 8), '#9aa0aa', 0.02 * Math.sin(i), -0.22 - i * 0.045, 0, i % 2 ? Math.PI / 2 : 0, 0, 0, { outline: false });
      P(G.box(0.07, 0.05, 0.05), '#4a3a5a', 0, 0.17);
      SH(shapeGeo('invmain', [[-0.022, 0], [-0.03, 0.42], [0, 0.6], [0.03, 0.42], [0.022, 0]], 0.012), '#dcd8f0', 0, 0.2, 0, { ot: 1.04 });
      SH(shapeGeo('invhook', [[0, 0], [0.04, 0.03], ['q', 0.13, 0.12, 0.1, 0.3], ['q', 0.08, 0.13, 0.0, 0.07]], 0.012), '#dcd8f0', 0.06, 0.25, 0, { ot: 1.04 });
      glow(G.box(0.01, 0.5, 0.016), '#b8a0ff', 0, 0.45, 0);
      break;
    }
    case 'playcloud': { // Du Vân: tam tiết côn đỏ – 3 đoạn gậy nối xích, bịt đầu vàng
      for (let i = 0; i < 3; i++) {
        const y = i * 0.5, rz = i === 0 ? 0 : i === 1 ? 0.25 : -0.15, x = i === 2 ? 0.12 : 0;
        P(G.cyl(0.034, 0.034, 0.44, 10), '#c8201e', x, y + 0.08, 0, 0, 0, rz);
        P(G.cyl(0.04, 0.04, 0.05, 10), GOLD, x, y - 0.13, 0, 0, 0, rz); P(G.cyl(0.04, 0.04, 0.05, 10), GOLD, x, y + 0.29, 0, 0, 0, rz);
        for (let j = 0; j < 3; j++) P(G.box(0.07, 0.006, 0.072), '#8a1010', x, y - 0.02 + j * 0.12, 0, 0, 0, rz, { outline: false });
      }
      for (const y of [0.33, 0.82]) P(G.tor(0.025, 0.007, 8), IRON, 0.03, y, 0, 0, 0, 0, { outline: false });
      break;
    }
    case 'splitsoul': { EDGE_FWD(); // Thích Hồn Đao: katana chuôi quấn trắng, chắn tròn đen, lưỡi thẳng ánh xanh ngọc
      wrap(-0.2, 0.12, 0.025, '#f0ede4', '#1d1b22'); P(G.cyl(0.03, 0.026, 0.04, 10), IRON, 0, -0.22);
      P(G.cyl(0.075, 0.075, 0.022, 16), '#1d1b22', 0, 0.14); P(G.tor(0.075, 0.01, 16), GOLD, 0, 0.14, 0, Math.PI / 2, 0, 0, { outline: false });
      SH(shapeGeo('soulblade', [[-0.03, 0], [-0.032, 1.05], ['q', -0.028, 1.2, 0.03, 1.28], ['q', 0.036, 1.1, 0.034, 0.9], [0.032, 0]], 0.011), '#e8f4f0', 0, 0.16, 0, { ot: 1.03 });
      glow(G.box(0.008, 1.0, 0.016), '#7affc8', -0.022, 0.65, 0);
      break;
    }
    // ---- vũ khí đặc trưng của nhân vật cosplay ----
    case 'ekkoblade': { EDGE_FWD(); // Ekko: kiếm bản to xanh ngọc như mái chèo, chuôi quấn vải, vòng ngọc ở đuôi chuôi, khung kim loại kẹp lưỡi
      wrap(-0.24, 0.12, 0.027, '#5a5e66', '#c8c2b0');
      P(G.tor(0.06, 0.017, 14), '#3ac8b0', 0, -0.4, 0); P(G.cyl(0.03, 0.03, 0.05, 10), IRON, 0, -0.33);
      P(G.box(0.13, 0.1, 0.08), IRON, 0, 0.12); P(G.cyl(0.035, 0.035, 0.09, 12), '#3ac8b0', 0, 0.12, 0, Math.PI / 2, 0, 0, { outline: false });
      P(G.box(0.2, 1.0, 0.035), '#3ec8b4', 0, 0.68);
      P(G.box(0.141, 0.141, 0.035), '#3ec8b4', 0, 1.15, 0, 0, 0, Math.PI / 4).scale.set(1.0, 1.0, 1);
      glow(G.box(0.15, 0.9, 0.006), '#9af6e8', -0.01, 0.68, 0.02);
      for (const y of [0.4, 0.82]) { P(G.box(0.24, 0.05, 0.06), IRON, 0, y); P(G.cyl(0.02, 0.02, 0.062, 8), '#2a2e36', 0, y, 0, Math.PI / 2, 0, 0, { outline: false }); }
      break;
    }
    case 'guandao': { // Thanh Long Yển Nguyệt Đao: cán dài đỏ sẫm, lưỡi trăng khuyết bản to, đầu rồng vàng ngậm lưỡi, tua đỏ, mũi chuôi nhọn
      grip = [Math.PI / 2 + 0.05, 0, 0];
      P(G.cyl(0.028, 0.03, 2.3, 10), '#5a1a14', 0, 0.65); for (const y of [-0.3, 0.3, 1.55]) P(G.cyl(0.036, 0.036, 0.05, 10), GOLD, 0, y);
      P(G.cone(0.035, 0.18, 8), GOLD, 0, -0.58, 0, Math.PI);
      P(G.cyl(0.05, 0.035, 0.16, 10), GOLD, 0, 1.86); P(G.sph(0.07, 10, 8), GOLD, 0, 1.96, 0.02).scale.set(1, 0.8, 1.4); P(G.cone(0.03, 0.1, 6), GOLD, 0, 2.0, 0.1, 1.2);
      SH(shapeGeo('guandaoblade', [[-0.05, 0], [0.07, 0], ['q', 0.36, 0.25, 0.3, 0.66], ['q', 0.22, 0.95, -0.03, 1.02], ['q', 0.1, 0.62, -0.05, 0.2]], 0.016), STEEL, 0, 1.98, 0, { ot: 1.03 });
      glow(G.box(0.012, 0.62, 0.02), '#3ae0a0', 0.24, 2.4, 0, 0, 0, -0.25);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; P(G.cyl(0.014, 0.004, 0.26, 4), RED, Math.sin(a) * 0.035, 1.72, Math.cos(a) * 0.035, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3, { outline: false }); }
      break;
    }
    case 'capshield': { // khiên Vibranium: đĩa tròn vòng đỏ – trắng, lõi xanh sao trắng, mặt khiên hướng ra ngoài cánh tay
      grip = [0, 0, Math.PI / 2];
      const shieldTex = SHIELD_TEX || (SHIELD_TEX = canvasTex(256, 256, (c) => { const ring = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }; ring(126, '#c81e28'); ring(100, '#f4f4f8'); ring(76, '#c81e28'); ring(52, '#1e4aa8'); c.fillStyle = '#f4f4f8'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 19 : 46; c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.closePath(); c.fill(); const gr = c.createRadialGradient(90, 80, 5, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); }));
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.34, 40), new THREE.MeshToonMaterial({ map: shieldTex })); put(g, face, 0, 0, 0.045);
      P(G.cyl(0.345, 0.32, 0.08, 40), '#a8121c', 0, 0, 0, Math.PI / 2, 0, 0, { ot: 1.04 });
      P(G.box(0.05, 0.22, 0.04), '#5a3a20', 0, 0, -0.06, 0, 0, 0, { outline: false });
      break;
    }
    case 'viegoblade': { EDGE_FWD(); // đại kiếm Viego: lưỡi tinh thể xanh ngọc phát sáng, sống đen khắc vân, chắn kiếm đen gai nhọn đính ngọc, chuôi quấn đen, đốc gai
      wrap(-0.34, 0.1, 0.032, '#1a1c20', '#2e3a36'); P(G.cone(0.045, 0.12, 6), '#1a1c20', 0, -0.42, 0, Math.PI);
      P(G.box(0.5, 0.06, 0.07), '#15171b', 0, 0.14, 0, 0, 0, 0, { ot: 1.06 });
      for (const s of [-1, 1]) { P(G.cone(0.035, 0.22, 5), '#15171b', s * 0.3, 0.2, 0, 0, 0, -s * 0.9); P(G.cone(0.025, 0.14, 5), '#15171b', s * 0.16, 0.06, 0, Math.PI, 0, s * 0.4); }
      glow(G.sph(0.04, 10, 8), '#3affc8', 0, 0.14, 0.04);
      SH(shapeGeo('viegoblade', [[-0.1, 0], [0.1, 0], [0.12, 1.15], [0, 1.6], [-0.12, 1.15], [-0.1, 0]], 0.03), '#1ec8a0', 0, 0.17, 0, { emissive: '#0e7a62', ot: 1.04 });
      glow(G.box(0.05, 1.3, 0.036), '#b8fff0', 0, 0.82, 0);
      P(G.box(0.022, 1.0, 0.04), '#15171b', 0, 0.62, 0, 0, 0, 0, { outline: false });
      for (let i = 0; i < 5; i++) glow(G.box(0.012, 0.1, 0.04), '#3affc8', (i % 2 ? 0.06 : -0.06), 0.35 + i * 0.2, 0, 0, 0, i % 2 ? -0.5 : 0.5);
      break;
    }
    case 'zangetsu': { EDGE_FWD(); // Zangetsu: lưỡi bản to như dao phay, sống đen, mép bạc, không có chắn kiếm, chuôi quấn vải trắng có dải vải bay
      wrap(-0.3, 0.12, 0.03, '#f2efe6', '#c8c4b8'); P(G.tor(0.04, 0.012, 10), IRON, 0, -0.33, 0);
      SH(shapeGeo('zangetsublade', [[-0.08, 0], [0.15, 0], [0.15, 1.2], ['q', 0.13, 1.42, -0.08, 1.5], [-0.08, 0]], 0.016), '#1c1c22', 0, 0.14, 0, { ot: 1.03 });
      P(G.box(0.05, 1.18, 0.02), '#dfe6f0', 0.115, 0.74, 0, 0, 0, 0, { outline: false });
      glow(G.box(0.008, 1.1, 0.024), '#5ad0ff', 0.14, 0.72, 0);
      P(G.box(0.03, 0.5, 0.006), '#f2efe6', -0.04, -0.55, 0, 0, 0, 0.2, { outline: false });
      break;
    }
    case 'enma': case 'kusanagi': case 'akisword': case 'nichirin': case 'thunderblade': case 'yasuosword': case 'yonesword': case 'yutakatana': case 'tensazangetsu': { EDGE_FWD();
      // katana: [màu cán, màu quấn, màu chắn, màu lưỡi, màu ánh lưỡi, kiểu chắn, độ cong]
      const K = {
        enma:         ['#1a0e24', '#b04aff', '#2a1a3a', '#c79cff', '#8a2aff', 'oval', 0.05],
        kusanagi:     ['#1a1a1c', '#7a4ac0', '#d8d8e0', '#e8eef8', '#8ab8ff', 'none', 0.0],
        akisword:     ['#101014', '#3c3c48', '#2a2a30', '#d4dae6', '#ffffff', 'oval', 0.0],
        nichirin:     ['#141418', '#3a3a44', '#1a1a1a', '#1c1c22', '#4ab8ff', 'square', 0.04],
        thunderblade: ['#f5d040', '#ffffff', '#e8a01a', '#f4f0e0', '#ffe84a', 'oval', 0.04],
        yasuosword:   ['#2a2018', '#7ab8e0', '#8a6a3a', '#e8f0f8', '#7ad0ff', 'oval', 0.03],
        yonesword:    ['#1a1418', '#c8202e', '#2a2230', '#e8eef6', '#cfe0ff', 'square', 0.02],
        tensazangetsu: ['#141016', '#b01424', '#0c0a10', '#0e0c12', '#ff1a2e', 'manji', 0.03], // Ichigo Bankai: kiếm đen tuyền mảnh, chắn kiếm hình chữ vạn, xích đứt ở chuôi
        yutakatana:   ['#7a0c22', '#1c0a10', '#c8a040', '#e8eef6', '#c04aff', 'oval', 0.04],
      }[key];
      wrap(-0.24, 0.12, 0.026, K[0], K[1]); P(G.cyl(0.03, 0.026, 0.04, 10), GOLD, 0, -0.26);
      if (K[5] === 'oval') { P(G.cyl(0.08, 0.08, 0.024, 16), K[2], 0, 0.14).scale.set(1, 1, 0.75); }
      else if (K[5] === 'square') { P(G.box(0.15, 0.024, 0.15), K[2], 0, 0.14); for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(G.box(0.03, 0.026, 0.03), '#3a3a3a', sx * 0.05, 0.14, sz * 0.05, 0, 0, 0, { outline: false }); }
      else if (K[5] === 'flame') { P(G.cyl(0.075, 0.075, 0.024, 12), K[2], 0, 0.14, 0, 0, 0, 0, { emissive: '#8a2a00' }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; P(G.cone(0.03, 0.08, 5), '#ffb02a', Math.sin(a) * 0.08, 0.14, Math.cos(a) * 0.08, Math.cos(a) * 1.4, 0, -Math.sin(a) * 1.4, { outline: false, emissive: '#c05a00' }); } }
      else if (K[5] === 'manji') { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); P(G.box(0.035, 0.024, 0.11), K[2], s * 0.055, 0.14, c * 0.055, 0, a); P(G.box(0.08, 0.024, 0.03), K[2], s * 0.1 + c * 0.03, 0.14, c * 0.1 - s * 0.03, 0, a); } for (let i = 0; i < 6; i++) P(G.tor(0.022, 0.007, 8), '#3a3640', 0.01 * i, -0.3 - i * 0.036, 0, 0, i % 2 ? Math.PI / 2 : 0, 0, { outline: false }); }
      else P(G.cyl(0.032, 0.032, 0.04, 10), K[2], 0, 0.14);
      P(G.cyl(0.03, 0.03, 0.03, 10), GOLD, 0, 0.165);
      const cv = K[6];
      // mép sắc (phía lồi, +x) quay ra trước khi cầm, sống kiếm cong vào trong
      SH(shapeGeo('kt_' + key, [[0.03, 0], [0.032 + cv, 0.95], ['q', 0.03 + cv, 1.14, -0.032, 1.24], ['q', -0.036 + cv * 0.5, 1.05, -0.032 + cv * 0.3, 0.7], [-0.032, 0]], 0.011), K[3], 0, 0.18, 0, { ot: 1.03 });
      glow(G.box(0.008, 0.95, 0.016), K[4], 0.02, 0.66, 0);
      if (key === 'enma') { P(G.box(0.07, 1.0, 0.05), '#b04aff', 0, 0.68, 0, 0, 0, 0, { outline: false, cast: false }).material = new THREE.MeshBasicMaterial({ color: '#b04aff', transparent: true, opacity: 0.22, depthWrite: false }); for (let i = 0; i < 5; i++) glow(G.sph(0.02, 6, 5), '#d08aff', 0.01, 0.35 + i * 0.2, 0.012); P(G.tor(0.04, 0.008, 8), '#b04aff', 0, -0.32, 0, 0, 0, 0, { outline: false, emissive: '#6a1aa0' }); }
      if (key === 'thunderblade') for (let i = 0; i < 4; i++) glow(G.box(0.05, 0.012, 0.018), '#ffe84a', 0.0, 0.4 + i * 0.22, 0.004, 0, 0, i % 2 ? 0.7 : -0.7);
      if (key === 'nichirin') P(G.box(0.02, 0.9, 0.02), '#2a6aa8', -0.018, 0.62, 0, 0, 0, 0, { outline: false });
      if (key === 'yutakatana') { // Yuta: hoạ tiết thoi đỏ trên cán, dây tua đỏ ở chuôi, chú lực tím phủ lưỡi kiếm
        for (let y = -0.21; y < 0.1; y += 0.06) for (const sx of [-1, 1]) P(G.box(0.022, 0.022, 0.004), '#c8203a', 0, y, sx * 0.025, 0, Math.PI / 2, Math.PI / 4, { outline: false });
        P(G.box(0.07, 1.0, 0.05), '#b04aff', 0, 0.68, 0, 0, 0, 0, { outline: false, cast: false }).material = new THREE.MeshBasicMaterial({ color: '#b04aff', transparent: true, opacity: 0.2, depthWrite: false });
        for (let i = 0; i < 4; i++) glow(G.sph(0.018, 6, 5), '#d8a0ff', 0.012, 0.4 + i * 0.24, 0.012);
        P(G.cyl(0.006, 0.006, 0.16, 5), '#a8102a', 0.02, -0.34, 0, 0, 0, 0.35, { outline: false }); P(G.sph(0.016, 6, 5), '#a8102a', 0.048, -0.42, 0, 0, 0, 0, { outline: false });
      }
      break;
    }
    case 'hassaikai': kaidoClub(g); grip = [Math.PI / 2 + 0.05, 0, 0]; break; // chùy sắt đen đầy gai của Kaido (kaido.js)
    case 'moonblade': { EDGE_FWD(); moonSword(g); break; } // kiếm thịt hồng tím đầy mắt, ba nhánh cong (moonblade.js)
    case 'odmblades': { EDGE_FWD(); // tay cầm thiết bị cơ động + lưỡi kiếm mảnh thẳng dài, có vạch bẻ
      P(G.box(0.07, 0.24, 0.09), '#5a5e66', 0, -0.02); P(G.box(0.03, 0.12, 0.03), '#2a2c30', 0.045, -0.02, 0.0);
      P(G.box(0.08, 0.05, 0.1), '#8a8e96', 0, 0.12); P(G.cyl(0.012, 0.012, 0.16, 6), '#2a2c30', 0, -0.06, 0.07, Math.PI / 2);
      P(G.box(0.05, 1.1, 0.012), '#dde6f0', 0, 0.7, 0, 0, 0, 0, { ot: 1.03 });
      P(G.cone(0.025, 0.08, 4), '#dde6f0', 0.0, 1.29, 0, 0, Math.PI / 4, 0, { outline: false });
      for (let i = 0; i < 6; i++) P(G.box(0.052, 0.004, 0.014), '#8a96a8', 0, 0.3 + i * 0.16, 0, 0, 0, -0.3, { outline: false });
      break;
    }
    case 'ninjakunai': { // kunai cầm tay to hơn, vòng cuối chuôi, quấn vải trắng
      wrap(-0.08, 0.1, 0.024, '#e8e0d0', '#3a3a4a'); P(G.tor(0.05, 0.013, 12), IRON, 0, -0.14, 0);
      SH(shapeGeo('nkunai', [[-0.035, 0], [-0.075, 0.22], [0, 0.55], [0.075, 0.22], [0.035, 0]], 0.014, 0.007), '#5a5e6a', 0, 0.11);
      P(G.box(0.012, 0.38, 0.03), '#c8ccd8', 0, 0.3, 0, 0, 0, 0, { outline: false });
      break;
    }
    case 'climatact': { grip = [Math.PI / 2 + 0.05, 0, 0]; // gậy ba khúc xanh lam, đầu tròn, mây sấm
      for (let i = 0; i < 3; i++) { P(G.cyl(0.03, 0.03, 0.42, 10), i % 2 ? '#e8f4ff' : '#3a8ad8', 0, -0.2 + i * 0.44); P(G.cyl(0.036, 0.036, 0.04, 10), IRON, 0, 0.02 + i * 0.44); }
      P(G.sph(0.06, 10, 8), '#3a8ad8', 0, 1.12); glow(G.sph(0.035, 8, 6), '#7ae8ff', 0, 1.2, 0);
      P(G.sph(0.08, 10, 8), '#5a6a8a', 0.12, 1.32, 0, 0, 0, 0, { outline: false }).scale.set(1.4, 0.7, 1);
      glow(G.box(0.012, 0.14, 0.012), '#ffe84a', 0.14, 1.2, 0, 0, 0, 0.5);
      break;
    }
    case 'corefist':     case 'ssj4fist': case 'jirenfist': case 'brolyfist': case 'kigauntlet': case 'saiyanglove': case 'hakifist': case 'blackleg': case 'titanfist': case 'crystalfist': case 'medicglove': case 'hoofglove': case 'cowhoof': case 'infinityhand': case 'jetfist': case 'goldboot': case 'demonfist': case 'steelfist': case 'monkwrap': case 'kungfufist': case 'qingloves': case 'okfist': case 'ofafist': case 'orafist': case 'gammafist': case 'webfist': case 'beruclaw': case 'cursedhand': case 'getohand': case 'blackfist':
      break; // võ sĩ tay không theo nguyên tác (Goku, Vegeta, Luffy, Sanji, Sakura…): không cầm gì, chỉ dùng nắm đấm
    case 'mjolnir': { // búa Mjölnir: cán bọc da, đầu búa thép vuông khắc rãnh phát sáng, quai da ở chuôi
      P(G.cyl(0.034, 0.038, 0.52, 10), '#5a3a22', 0, 0.06); wrap(-0.16, 0.26, 0.04, '#4a2e1a', '#2a1a0e');
      P(G.box(0.24, 0.24, 0.46), '#7a828e', 0, 0.42, 0);
      for (const s of [-1, 1]) for (const z of [-0.12, 0, 0.12]) glow(G.box(0.014, 0.1, 0.05), '#6ac8ff', s * 0.124, 0.42, z); // rune sáng
      glow(G.box(0.2, 0.012, 0.012), '#6ac8ff', 0, 0.55, 0.0); glow(G.sph(0.03, 8, 6), '#6ac8ff', 0, 0.42, 0.24); // tia điện nhỏ
      P(G.cyl(0.04, 0.04, 0.05, 10), '#4a2e1a', 0, -0.2);
      for (const z of [-0.21, 0.21]) P(G.box(0.27, 0.27, 0.05), '#c8cfd8', 0, 0.42, z);
      for (const s of [-1, 1]) glow(G.box(0.012, 0.15, 0.3), '#9ad8ff', s * 0.122, 0.42, 0);
      P(G.tor(0.06, 0.012, 12), '#4a2e1a', 0, -0.24, 0, 0, Math.PI / 2, 0);
      break;
    }
    case 'shackles': break; // đấm bằng gông tay (gông và xích dựng trong trang phục)
    case 'fist': break; // tay không
  }
  if (key === 'thanosblade' || key === 'starcleaver') g.scale.setScalar(1.45); // đại đao Thanos: to bản, dài hơn hẳn vũ khí thường
  const w = new THREE.Group();
  g.rotation.set(...grip);
  if (key === 'lucspear' || key === 'yjspear' || key === 'guandao') g.position.set(0, -0.95 * Math.cos(grip[0]), -0.95 * Math.sin(grip[0])); // cầm ở giữa cán
  w.add(g);
  w.userData.inner = g;
  return w;
}

export function buildShield(accent) {
  const g = new THREE.Group();
  put(g, M(G.cyl(0.46, 0.46, 0.06, 20), '#dfe6f2', { outline: true }), 0, -0.1, 0);
  put(g, M(G.cyl(0.36, 0.36, 0.075, 20), accent, { outline: false }), 0, -0.1, 0);
  put(g, M(G.tor(0.46, 0.04, 22), GOLD, { outline: true }), 0, -0.1, 0, Math.PI / 2);
  put(g, M(G.sph(0.09, 10, 8), GOLD, { outline: true }), 0, -0.16, 0);
  const star = M(G.cone(0.18, 0.2, 5), '#ffffff', { outline: false }); star.scale.y = 0.05; put(g, star, 0, -0.14, 0, Math.PI);
  return g;
}

/* ---------------------------------------------------------------- Trang phục */
function outfitSpec(p) {
  const f = p.gender === 'f', a = p.accent;
  const o = { top: a, sleeve: a, sleeveShort: false, pants: '#262c3a', leg: '#262c3a', shin: null, shoe: '#17171d', skirt: null };
  if (COSTUMES[p.outfit]) return COSTUMES[p.outfit].spec({ ...p, f });
  switch (p.outfit) {
    case 'office':
      o.pants = o.leg = '#232a3a'; if (f) { o.leg = '#2d2a38'; o.skirt = { c: '#232a3a', r0: 0.16, r1: 0.28, h: 0.3 }; } break;
    case 'sailor':
      o.top = o.sleeve = '#f3f6fb'; o.pants = o.leg = '#f3f6fb'; o.shoe = '#f3f3f3';
      if (f) { o.sleeveShort = true; o.leg = p.skin; o.skirt = { c: a, r0: 0.16, r1: 0.3, h: 0.27 }; o.shin = '#f3f6fb'; } break;
    case 'school':
      o.top = a; o.sleeve = a; o.pants = o.leg = '#3b3f4d';
      if (f) { o.leg = p.skin; o.shin = '#222230'; o.skirt = { c: darker(a, 0.75), r0: 0.16, r1: 0.3, h: 0.27 }; } break;
    case 'ninja':
      o.top = o.sleeve = '#1d1d2b'; o.pants = o.leg = '#1d1d2b'; o.shin = a; o.shoe = '#101018'; break;
    case 'samurai':
      o.top = a; o.sleeve = a; o.pants = o.leg = '#27304d'; o.shoe = '#3b2a1c';
      o.skirt = { c: '#27304d', r0: 0.17, r1: 0.34, h: 0.85, y: -0.42 }; break;
    case 'aodai':
      o.top = a; o.sleeve = a; o.pants = o.leg = '#f6f3ee'; o.shoe = '#e9dfcb'; break;
    case 'maid':
      o.top = o.sleeve = '#1b1b26'; o.sleeveShort = true; o.pants = '#1b1b26'; o.leg = o.shin = '#f4f4f8'; o.shoe = '#14141a'; o.skirt = { c: '#1b1b26', r0: 0.16, r1: 0.31, h: 0.32 }; break;
    case 'knight':
      o.top = o.sleeve = '#9ba6b7'; o.pants = o.leg = '#6c7686'; o.shin = '#8c97a8'; o.shoe = '#4a5260'; break;
    case 'mage':
      o.top = o.sleeve = a; o.pants = o.leg = darker(a, 0.6); o.shoe = '#4a3322'; o.skirt = { c: darker(a, 0.8), r0: 0.18, r1: 0.36, h: 0.78, y: -0.38 }; break;
    case 'pirate':
      o.top = o.sleeve = '#efe5cf'; o.pants = o.leg = '#3a2a20'; o.shin = o.shoe = '#2a1d14'; break;
    case 'cyber':
      o.top = o.sleeve = '#14141f'; o.pants = o.leg = '#1b1b28'; o.shoe = '#0e0e16'; break;
    case 'kimono':
      o.top = o.sleeve = a; o.pants = o.leg = '#f2eee6'; o.shoe = '#3b2a1c'; o.skirt = { c: a, r0: 0.17, r1: 0.3, h: 0.82, y: -0.4 }; break;
    case 'chef':
      o.top = o.sleeve = '#f6f6f6'; o.pants = o.leg = '#454b58'; o.shoe = '#2a2a2a'; break;
    case 'doctor':
      o.top = '#4aa8b8'; o.sleeve = '#f4f8fb'; o.pants = o.leg = '#4aa8b8'; o.shoe = '#f4f4f4'; break;
    case 'racer':
      o.top = o.sleeve = a; o.pants = o.leg = '#1d1d26'; o.shoe = '#f2f2f2'; break;
    case 'idol':
      o.top = o.sleeve = a; o.sleeveShort = true; o.pants = o.leg = p.skin; o.shin = '#f0f0f8'; o.shoe = a; o.skirt = { c: a, r0: 0.17, r1: 0.34, h: 0.22 }; break;
    case 'strawhat':
      o.top = a; o.sleeve = p.skin; o.pants = o.leg = '#3a6ab8'; o.shin = p.skin; o.shoe = '#8a5a30'; break;
    case 'orangegi':
      o.top = '#f07a1e'; o.sleeve = p.skin; o.pants = o.leg = o.shin = '#f07a1e'; o.shoe = a; o.head = 'goku'; break;
    case 'threeblade':
      o.top = o.sleeve = '#eeece4'; o.sleeveShort = true; o.pants = o.leg = '#1e2a24'; o.shoe = '#141414'; break;
    case 'foxninja':
      o.top = o.sleeve = '#f58220'; o.pants = o.leg = o.shin = '#f58220'; o.shoe = a; o.head = 'slim'; break;
    case 'scout':
      o.top = '#e8e0cc'; o.sleeve = '#a8743e'; o.pants = o.leg = '#eceae2'; o.shin = '#4a2e1c'; o.shoe = '#3a2214'; break;
    default: // street
      o.top = a; o.sleeve = a; o.pants = o.leg = '#3a5a96'; o.shoe = '#f2f2f2'; break;
  }
  return o;
}

/* ---------------------------------------------------------------- Keyframe animation */
const IDLE = [-0.5, 0.2, -1.0, 0, 0, 0, -0.1, 0.15, -0.3]; // arx arz are ty tx lz alx alz ale
const KEYS = {
  bell: [[0, ...IDLE], [0.12, -1.15, 0.1, -1.35, 0, 0, 0, -1.45, 0.12, -0.35], [0.25, -0.55, 0.1, -0.7, 0, 0, 0, -1.45, 0.12, -0.35], [0.4, -1.15, 0.1, -1.35, 0, 0, 0, -1.45, 0.12, -0.35], [0.55, -0.55, 0.1, -0.7, 0, 0, 0, -1.45, 0.12, -0.35], [0.7, -1.15, 0.1, -1.35, 0, 0, 0, -1.45, 0.12, -0.35], [0.85, -0.55, 0.1, -0.7, 0, 0, 0, -1.45, 0.12, -0.35], [1, ...IDLE]], // Alistar: tay trái giơ chuông bò, tay phải gõ 3 nhịp
  // chém ngược tay (nhịp 2 của combo kiếm): kiếm vắt qua vai trái rồi quét ra phải
  backslash: [[0, ...IDLE], [0.3, -1.6, -0.9, -0.6, 0.8, -0.05, 0, -0.4, 0.4, -0.5], [0.55, -1.4, 1.0, -0.2, -0.8, 0.25, 0.25, -0.3, 0.5, -0.4], [0.8, -1.0, 0.6, -0.4, -0.4, 0.1, 0.1, -0.2, 0.3, -0.3], [1, ...IDLE]],
  // chém bằng tay trái (song kiếm)
  slashL: [[0, ...IDLE], [0.28, -0.6, 0.8, -0.5, 0.9, -0.12, 0.05, -2.7, 0.8, -0.8], [0.5, -0.2, 0.5, -0.4, -1.0, 0.35, -0.35, -0.9, -0.6, -0.3], [0.75, -0.1, 0.3, -0.3, -0.6, 0.2, -0.2, -0.7, -0.5, -0.4], [1, ...IDLE]],
  // song đao: hai tay giơ cao dang rộng rồi chém bắt chéo xuống cùng lúc
  dualslash: [[0, ...IDLE], [0.28, -2.6, 0.9, -0.7, 0, -0.15, 0, -2.6, 0.9, -0.7], [0.5, -0.8, -0.7, -0.3, 0, 0.35, 0.3, -0.8, -0.7, -0.3], [0.75, -0.6, -0.5, -0.4, 0, 0.2, 0.2, -0.6, -0.5, -0.4], [1, ...IDLE]],
  slash: [[0, ...IDLE], [0.28, -2.7, 0.8, -0.8, -0.9, -0.12, -0.05, -0.6, 0.8, -0.5], [0.5, -0.9, -0.6, -0.3, 1.0, 0.35, 0.35, -0.2, 0.5, -0.4], [0.75, -0.7, -0.5, -0.4, 0.6, 0.2, 0.2, -0.1, 0.3, -0.3], [1, ...IDLE]],
  // chém hất từ dưới lên (Yasuo tường gió): hạ kiếm sát đất phía sau rồi vung vút lên trời
  upslash: [[0, ...IDLE], [0.32, 0.8, 0.35, -0.2, -0.5, 0.4, 0.15, -0.4, 0.3, -0.6], [0.52, -2.95, 0.15, -0.1, 0.3, -0.28, 0.05, -0.5, 0.3, -0.6], [0.82, -2.8, 0.15, -0.15, 0.25, -0.22, 0.05, -0.5, 0.3, -0.6], [1, ...IDLE]],
  sweep: [[0, ...IDLE], [0.35, -1.45, 1.5, -0.4, -1.4, 0, -0.05, -0.8, 1.2, -0.3], [0.52, -1.4, -0.9, -0.2, 1.4, 0.15, 0.3, -0.3, 0.6, -0.3], [0.8, -1.3, -0.6, -0.3, 1.0, 0.1, 0.2, -0.2, 0.4, -0.3], [1, ...IDLE]],
  smash: [[0, ...IDLE], [0.55, -3.0, 0.2, -0.6, -0.1, -0.3, -0.1, -2.7, 0.2, -0.5], [0.63, -0.4, 0, -0.2, 0, 0.7, 0.5, -0.6, 0, -0.2], [0.85, -0.4, 0, -0.2, 0, 0.6, 0.45, -0.6, 0, -0.2], [1, ...IDLE]],
  thrust: [[0, ...IDLE], [0.3, 0.4, 0.2, -0.3, -0.6, -0.05, -0.2, -0.9, -0.3, -0.5], [0.47, -0.7, 0, -0.1, 0.3, 0.18, 0.6, -0.9, -0.3, -0.4], [0.75, -0.7, 0, -0.1, 0.3, 0.15, 0.55, -0.9, -0.3, -0.4], [1, ...IDLE]],
  chop: [[0, ...IDLE], [0.35, -2.9, 0.1, -0.5, 0, -0.3, -0.1, -2.5, 0.1, -0.5], [0.56, -0.7, 0, -0.3, 0, 0.5, 0.35, -0.7, 0.1, -0.3], [0.8, -0.7, 0, -0.3, 0, 0.4, 0.3, -0.5, 0.1, -0.3], [1, ...IDLE]],
  // Jotaro kéo vành mũ xuống: tay phải đưa lên vành mũ, giữ một lúc rồi hạ
  captip: [[0, ...IDLE], [0.22, -2.15, -0.35, -2.1, 0.12, 0.08, 0, -0.1, 0.15, -0.3], [0.8, -2.05, -0.3, -2.15, 0.12, 0.1, 0, -0.1, 0.15, -0.3], [1, ...IDLE]],
  shoot: [[0, -0.9, 0.1, -0.5, 0, 0, 0, -1.3, -0.3, -0.4], [0.1, -1.75, 0.05, -0.05, 0, -0.12, -0.05, -1.3, -0.3, -0.4], [0.35, -1.5, 0.1, -0.1, 0, 0, 0, -1.3, -0.3, -0.4], [1, -0.9, 0.1, -0.5, 0, 0, 0, -1.3, -0.3, -0.4]],
  bow: [[0, -0.5, 0.2, -1.0, -0.35, 0, 0, -1.55, 0.25, -0.05], [0.55, -1.5, 0.9, -2.4, -0.35, 0, 0, -1.55, 0.25, -0.05], [0.67, -1.5, 1.0, -1.7, -0.35, 0, 0, -1.55, 0.25, -0.05], [1, -0.5, 0.2, -1.0, 0, 0, 0, -0.9, 0.2, -0.5]],
  kame: [[0, ...IDLE], [0.35, 0.3, -0.5, -1.9, -0.6, -0.1, 0.3, 0.3, -0.5, -1.9], [0.62, 0.3, -0.5, -1.9, -0.6, -0.1, 0.3, 0.3, -0.5, -1.9], [0.72, -1.55, 0.25, -0.05, 0, 0.15, 0.35, -1.55, 0.25, -0.05], [0.95, -1.55, 0.25, -0.05, 0, 0.15, 0.35, -1.55, 0.25, -0.05], [1, ...IDLE]],
  glare: [[0, ...IDLE], [0.2, 0.45, 0.25, -0.5, 0, 0.12, 0.1, 0.45, 0.25, -0.5], [0.72, 0.45, 0.25, -0.5, 0, 0.26, 0.25, 0.45, 0.25, -0.5], [0.9, 0.4, 0.25, -0.5, 0, 0.22, 0.2, 0.4, 0.25, -0.5], [1, ...IDLE]],
  roarup: [[0, ...IDLE], [0.25, 0.3, 0.95, -1.3, 0, -0.3, 0, 0.3, 0.95, -1.3], [0.85, 0.35, 1.0, -1.3, 0, -0.32, 0, 0.35, 1.0, -1.3], [1, ...IDLE]],
  scream: [[0, ...IDLE], [0.3, 0.2, 0.7, -1.6, 0, 0.3, 0.1, 0.2, 0.7, -1.6], [0.5, 0.35, 1.25, -0.5, 0, -0.35, -0.1, 0.35, 1.25, -0.5], [0.85, 0.35, 1.25, -0.5, 0, -0.35, -0.1, 0.35, 1.25, -0.5], [1, ...IDLE]],
  armcannon: [[0, ...IDLE], [0.14, -1.56, 0.04, 0, 0.18, 0.08, 0.3, -1.3, -0.5, -0.7], [0.4, -1.56, 0.04, 0, 0.18, 0.1, 0.32, -1.3, -0.5, -0.7], [0.47, -2.15, 0.1, -0.3, 0.3, -0.24, -0.1, -1.0, -0.35, -0.9], [0.72, -1.7, 0.06, -0.05, 0.2, 0, 0.2, -1.1, -0.4, -0.8], [1, ...IDLE]],
  superpunch: [[0, ...IDLE], [0.26, 0.9, 0.35, -2.0, -0.95, 0.25, 0, -1.3, -0.2, -0.8], [0.45, -1.62, -0.05, 0, 0.85, 0.35, 0.65, 0.35, 0.35, -1.5], [0.82, -1.62, -0.05, 0, 0.8, 0.32, 0.6, 0.35, 0.35, -1.5], [1, ...IDLE]],
  corebeam: [[0, ...IDLE], [0.3, 0.35, 0.9, -0.5, 0, -0.2, 0, 0.35, 0.9, -0.5], [0.9, 0.35, 0.95, -0.5, 0, -0.18, 0, 0.35, 0.95, -0.5], [1, ...IDLE]],
  odmspin: [[0, ...IDLE], [0.08, -0.2, 1.5, -0.05, 0, 0.3, 0.2, -0.2, 1.5, -0.05], [0.92, -0.2, 1.5, -0.05, 0, 0.3, 0.2, -0.2, 1.5, -0.05], [1, ...IDLE]],
  chainspin: [[0, ...IDLE], [0.18, 0.2, 1.1, -0.9, -0.9, 0.2, 0, 0.2, 1.1, -0.9], [0.4, -0.2, 1.5, -0.05, 0.5, 0.15, 0.2, -0.2, 1.5, -0.05], [0.8, -0.2, 1.45, -0.05, 0.5, 0.12, 0.15, -0.2, 1.45, -0.05], [1, ...IDLE]],
  punchR: [[0, ...IDLE], [0.3, 0.85, 0.5, -2.3, -1.05, -0.05, 0, -1.35, -0.1, -1.35], [0.46, -1.65, -0.1, 0, 0.85, 0.36, 0.75, -0.35, 0.4, -2.2], [0.72, -1.62, -0.1, -0.03, 0.8, 0.33, 0.7, -0.35, 0.4, -2.2], [1, ...IDLE]],
  uppercut: [[0, ...IDLE], [0.3, 0.65, 0.35, -1.5, -0.85, 0.5, 0, -1.2, 0.1, -1.9], [0.46, -2.55, -0.05, -0.75, 0.7, -0.38, 0.5, 0.35, 0.45, -1.9], [0.72, -2.7, -0.05, -0.65, 0.65, -0.34, 0.45, 0.35, 0.45, -1.9], [1, ...IDLE]],
  highkick: [[0, ...IDLE], [0.28, -0.9, 0.5, -1.6, 0.45, 0.15, 0, -1.0, 0.4, -1.7], [0.46, 0.55, 0.75, -0.5, -0.35, -0.55, 0, -1.3, 0.35, -0.9], [0.72, 0.5, 0.7, -0.5, -0.3, -0.5, 0, -1.25, 0.35, -0.9], [1, ...IDLE]],
  // đòn tay không: đấm trái, đá xoay (chỉ dùng cho chiêu), nhảy đạp, lướt đấm; đòn kiếm: nhảy bổ, lướt đâm
  punchL: [[0, ...IDLE], [0.3, -1.3, 0.1, -1.5, 0.9, -0.05, 0, 0.75, 0.5, -2.3], [0.46, -0.35, 0.45, -2.2, -0.95, 0.34, 0.7, -1.65, -0.08, 0], [0.72, -0.35, 0.45, -2.2, -0.9, 0.31, 0.65, -1.62, -0.08, -0.03], [1, ...IDLE]],
  // Sanji E: chống hai tay xuống đất, lộn ngược người xoay tròn (hai tay duỗi thẳng quá đầu)
  // Quỷ Súng: hai tay duỗi thẳng ra trước xả đạn (súng bọc cẳng tay nên nòng hướng theo tay) · dang ngang hai tay xoay tít người
  gunfire: [[0, ...IDLE], [0.08, -1.42, 0.12, -0.05, 0, 0.1, 0, -1.42, 0.12, -0.05], [0.9, -1.38, 0.2, -0.05, 0, 0.14, 0, -1.38, 0.2, -0.05], [1, ...IDLE]],
  gunshot: [[0, -1.42, 0.12, -0.05, 0, 0.1, 0, -1.42, 0.12, -0.05], [0.25, -1.54, 0.12, -0.2, 0, 0.02, 0, -1.54, 0.12, -0.2], [1, -1.42, 0.12, -0.05, 0, 0.1, 0, -1.42, 0.12, -0.05]], // đánh thường: hai tay giữ thẳng, giật nhẹ mỗi phát
  gunspin: [[0, ...IDLE], [0.04, -0.12, 1.42, -0.05, 0, 0.06, 0, -0.12, 1.42, -0.05], [0.97, -0.12, 1.42, -0.05, 0, 0.06, 0, -0.12, 1.42, -0.05], [1, ...IDLE]],
  tablekick: [[0, ...IDLE], [0.1, -2.95, 0.3, -0.08, 0, 0, 0, -2.95, 0.3, -0.08], [0.9, -2.95, 0.3, -0.08, 0, 0, 0, -2.95, 0.3, -0.08], [1, ...IDLE]],
  // Kaido C: dựng chùy chắn trước mặt bằng hai tay
  kdguard: [[0, ...IDLE], [0.08, -1.15, -0.4, -0.75, -0.1, 0.1, 0.05, -1.3, -0.35, -0.75], [0.93, -1.15, -0.4, -0.75, -0.1, 0.12, 0.05, -1.3, -0.35, -0.75], [1, ...IDLE]],
  spinkick: [[0, ...IDLE], [0.2, -0.4, 0.9, -0.8, 0, -0.1, 0, -0.4, 0.9, -0.8], [0.5, -0.3, 1.2, -0.4, 0, -0.25, 0, -0.3, 1.2, -0.4], [0.85, -0.3, 1.0, -0.5, 0, -0.2, 0, -0.3, 1.0, -0.5], [1, ...IDLE]],
  risekick: [[0, ...IDLE], [0.3, 0.3, 0.7, -0.9, -0.2, 0.25, 0, 0.3, 0.7, -0.9], [0.5, 0.6, 0.9, -0.3, 0.2, -0.55, 0, 0.6, 0.9, -0.3], [0.8, 0.5, 0.8, -0.4, 0.1, -0.4, 0, 0.5, 0.8, -0.4], [1, ...IDLE]],
  jumpkick: [[0, ...IDLE], [0.25, -1.2, 0.8, -1.2, 0.2, -0.15, 0, -1.2, 0.8, -1.2], [0.5, 0.4, 1.0, -0.4, -0.2, -0.35, 0, -1.4, 0.4, -0.3], [0.85, 0.3, 0.9, -0.5, -0.15, -0.25, 0, -1.2, 0.4, -0.5], [1, ...IDLE]],
  dashpunch: [[0, ...IDLE], [0.2, 0.9, 0.35, -2.0, -0.9, 0.35, 0, -1.2, -0.2, -0.9], [0.45, -1.65, -0.05, 0, 0.8, 0.55, 0.7, 0.8, 0.5, -0.8], [0.8, -1.6, -0.05, 0, 0.75, 0.5, 0.65, 0.7, 0.45, -0.8], [1, ...IDLE]],
  jumpslash: [[0, ...IDLE], [0.35, -3.0, 0.2, -0.5, -0.3, -0.35, -0.1, -2.8, 0.2, -0.5], [0.55, -0.5, -0.2, -0.1, 0.3, 0.75, 0.5, -0.7, 0.1, -0.2], [0.85, -0.4, -0.2, -0.2, 0.2, 0.6, 0.4, -0.5, 0.1, -0.3], [1, ...IDLE]],
  // Ác Quỷ Cưa Máy Q: chúi người lao, hai tay cưa chém chéo liên tục (dang rộng ↔ bắt chéo)
  sawblitz: [[0, ...IDLE], [0.08, -1.9, 1.3, -0.5, 0.5, 0.6, 0.1, -1.9, 1.3, -0.5], ...Array.from({ length: 8 }, (_, i) => { const s = i % 2 ? 1 : -1, k = i % 2; return [0.16 + i * 0.095, k ? -2.2 : -1.0, k ? 1.2 : -0.8, k ? -0.7 : -0.15, s * 0.7, 0.6, s * 0.2, k ? -1.2 : -1.9, k ? 1.4 : -0.7, k ? -0.4 : -0.2]; }), [0.9, -0.7, 1.3, -0.2, 0, 0.5, 0, -0.7, 1.3, -0.2], [1, ...IDLE]],
  // Ác Quỷ Cưa Máy E: dang hai tay, sập lại ghì chặt, siết rung theo nhịp nghiền rồi giật xé sang hai bên
  sawdevour: [[0, -2.0, 1.4, -0.4, 0, 0.1, 0, -2.0, 1.4, -0.4], [0.1, -1.45, -0.25, -0.5, 0, 0.45, 0, -1.45, -0.25, -0.5], ...Array.from({ length: 9 }, (_, i) => { const s = i % 2 ? 1 : -1; return [0.16 + i * 0.06, -1.45 + s * 0.12, -0.3, -0.55 - s * 0.12, s * 0.14, 0.48 + s * 0.05, s * 0.06, -1.45 - s * 0.12, -0.3, -0.55 + s * 0.12]; }), [0.74, -1.9, -0.2, -1.2, 0, 0.1, 0, -1.9, -0.2, -1.2], [0.84, -1.2, 1.5, -0.1, 0, 0.6, 0, -1.2, 1.5, -0.1], [0.94, -1.0, 1.4, -0.2, 0, 0.4, 0, -1.0, 1.4, -0.2], [1, ...IDLE]],
  dashslash: [[0, ...IDLE], [0.22, 0.5, 0.9, -1.4, -1.0, 0.3, -0.2, -0.4, 0.5, -0.8], [0.48, -1.5, -0.7, -0.1, 1.2, 0.55, 0.65, 0.5, 0.7, -0.5], [0.8, -1.4, -0.6, -0.2, 1.0, 0.5, 0.6, 0.4, 0.6, -0.5], [1, ...IDLE]],
  kick: [[0, ...IDLE], [0.3, -0.6, 0.45, -0.9, 0.35, 0.12, 0, -0.7, 0.45, -0.9], [0.5, -0.2, 0.7, -0.6, -0.35, -0.22, 0, -0.5, 0.6, -0.8], [0.8, -0.3, 0.5, -0.7, -0.2, -0.1, 0, -0.5, 0.5, -0.8], [1, ...IDLE]],
  stomp: [[0, ...IDLE], [0.18, -2.5, 0.8, -0.4, 0, -0.22, 0, -2.5, 0.8, -0.4], [0.55, -2.2, 1.0, -0.3, 0, -0.3, 0, -2.2, 1.0, -0.3], [0.65, -0.35, 1.0, -0.4, 0, 0.45, 0.2, -0.35, 1.0, -0.4], [0.9, -0.35, 1.0, -0.4, 0, 0.4, 0.15, -0.35, 1.0, -0.4], [1, ...IDLE]],
  drink: [[0, ...IDLE], [0.22, -0.5, 0.2, -1.0, 0, -0.04, 0, -1.45, -0.6, -1.3], [0.42, -0.5, 0.25, -1.0, 0, -0.24, 0, -1.45, -0.6, -1.3], [0.8, -0.5, 0.25, -1.0, 0, -0.24, 0, -1.45, -0.6, -1.3], [1, ...IDLE]],
  // bật nhảy đập cầu: tay trái chỉ lên cầu, tay phải vung vợt từ sau gáy rồi đập mạnh xuống
  smashjump: [[0, ...IDLE], [0.3, -3.0, 0.35, -1.5, -0.55, -0.28, 0, -2.7, -0.25, -0.15], [0.4, -3.05, 0.3, -1.3, -0.6, -0.3, 0, -2.75, -0.25, -0.15], [0.48, -0.5, -0.35, -0.1, 0.85, 0.45, 0.25, -0.3, 0.15, -0.4], [0.78, -0.6, -0.3, -0.2, 0.6, 0.3, 0.15, -0.3, 0.15, -0.4], [1, ...IDLE]],
  dance: [[0, ...IDLE], [0.1, -2.8, 0.5, -0.4, 0.3, 0, 0, -2.8, 0.5, -0.4], [0.22, -2.6, 0.9, -0.9, -0.3, 0, 0, -2.9, 0.2, -0.2], [0.34, -2.8, 0.5, -0.4, 0.3, 0, 0, -2.8, 0.5, -0.4], [0.46, -2.9, 0.2, -0.2, -0.3, 0, 0, -2.6, 0.9, -0.9], [0.58, -2.8, 0.5, -0.4, 0.3, 0, 0, -2.8, 0.5, -0.4], [0.7, -2.6, 0.9, -0.9, -0.3, 0, 0, -2.9, 0.2, -0.2], [0.82, -2.8, 0.5, -0.4, 0.3, 0, 0, -2.8, 0.5, -0.4], [0.92, -2.9, 0.2, -0.2, -0.3, 0, 0, -2.6, 0.9, -0.9], [1, ...IDLE]], // vũ công: giơ hai tay lắc lư
  throw: [[0, ...IDLE], [0.3, -2.3, 0.7, -1.6, -0.8, -0.1, 0, -0.1, 0.15, -0.3], [0.47, -1.3, -0.2, -0.2, 0.8, 0.2, 0.3, -0.1, 0.15, -0.3], [0.7, -1.0, 0, -0.4, 0.3, 0.1, 0.1, -0.1, 0.15, -0.3], [1, ...IDLE]],
  // Rasengan: tay phải ngửa ra trước ngực, tay trái úp trên tụ cầu xoáy → lao tới ấn thẳng
  rasengan: [[0, ...IDLE], [0.2, -1.25, 0.1, -0.9, -0.35, 0.12, 0, -1.15, -0.55, -1.15], [0.62, -1.25, 0.1, -0.9, -0.35, 0.12, 0, -1.15, -0.55, -1.15], [0.74, -1.62, -0.05, 0, 0.6, 0.32, 0.5, -0.6, 0.3, -0.4], [0.92, -1.62, -0.05, 0, 0.6, 0.32, 0.5, -0.6, 0.3, -0.4], [1, ...IDLE]],
  // Chidori: khom người, tay phải chúc xuống ra sau toé sét, tay trái nắm cổ tay phải → lao tới đâm
  chidori: [[0, ...IDLE], [0.2, 0.45, 0.35, -0.5, -0.55, 0.35, 0, -0.85, -0.75, -1.25], [0.6, 0.45, 0.35, -0.5, -0.55, 0.35, 0, -0.85, -0.75, -1.25], [0.72, -1.62, -0.05, 0, 0.6, 0.35, 0.5, -0.6, 0.3, -0.4], [0.92, -1.62, -0.05, 0, 0.6, 0.35, 0.5, -0.6, 0.3, -0.4], [1, ...IDLE]],
  // giơ thẳng tay phải lên trời (tụ Rasen shuriken / gọi mây giông) rồi vung xuống
  flip: [[0, ...IDLE], [0.15, -1.3, 0.9, -0.3, 0, 0, 0, -1.3, -0.9, -0.3], [0.85, -1.3, 1.3, -0.1, 0, 0, 0, -1.3, -1.3, -0.1], [1, ...IDLE]],
  // Tần Thủy Hoàng: qguard hạ tấn hai tay chắn trước ngực · qcharge dồn khí hai tay bên hông · palmpush đẩy hai chưởng · palmR / palmL chưởng một tay · unblind tay đưa lên tháo bịt mắt rồi hất ra
  qguard: [[0, ...IDLE], [0.12, -1.45, -0.55, -1.75, 0, 0.14, 0, -1.45, -0.55, -1.75], [0.88, -1.45, -0.55, -1.75, 0, 0.14, 0, -1.45, -0.55, -1.75], [1, ...IDLE]],
  // Goku tụ Kamehameha: đứng tấn, xoay người, hai tay chụm bên hông phải (giữ suốt lúc tụ) · kamefire: đẩy hai tay ra trước
  kamecharge: [[0, ...IDLE], [0.008, -0.34, -0.03, -0.7, -0.75, 0.2, 0, -0.6, -0.87, -0.48], [1, -0.34, -0.03, -0.7, -0.75, 0.2, 0, -0.6, -0.87, -0.48]],
  kamefire: [[0, -0.34, -0.03, -0.7, -0.75, 0.2, 0, -0.6, -0.87, -0.48], [0.14, -1.55, 0.25, -0.05, 0, 0.18, 0.35, -1.55, 0.25, -0.05], [0.85, -1.55, 0.25, -0.05, 0, 0.18, 0.35, -1.55, 0.25, -0.05], [1, ...IDLE]],
  // Jiren Omegaheat Magnetron: giơ hai tay lên trời tụ khí rồi hạ xuống đẩy ra trước
  apebeam: [[0, ...IDLE], [0.12, 0.75, 0.55, -1.1, 0, 0.12, 0, 0.75, 0.55, -1.1], [0.36, 0.95, 0.75, -0.8, 0, -0.18, 0, 0.95, 0.75, -0.8], [0.44, 0.6, 0.95, -0.6, 0, 0.3, 0, 0.6, 0.95, -0.6], [0.94, 0.65, 0.95, -0.6, 0, 0.34, 0, 0.65, 0.95, -0.6], [1, ...IDLE]], // khỉ khổng lồ: lấy hơi rồi chồm tới phun chưởng từ miệng
  omegahold: [[0, ...IDLE], [0.008, -2.95, 0.22, -0.2, 0, -0.18, 0, -2.95, 0.22, -0.2], [1, -3.02, 0.18, -0.12, 0, -0.22, 0, -3.02, 0.18, -0.12]], // giữ phím tích năng lượng
  omegafire: [[0, -3.02, 0.18, -0.12, 0, -0.22, 0, -3.02, 0.18, -0.12], [0.14, -1.55, 0.2, -0.05, 0, 0.22, 0.3, -1.55, 0.2, -0.05], [0.85, -1.55, 0.2, -0.05, 0, 0.22, 0.3, -1.55, 0.2, -0.05], [1, ...IDLE]],
  qcharge: [[0, ...IDLE], [0.06, 0.3, -0.5, -1.9, -0.6, -0.1, 0.3, 0.3, -0.5, -1.9], [1, 0.3, -0.5, -1.9, -0.6, -0.1, 0.3, 0.3, -0.5, -1.9]],
  palmpush: [[0, 0.3, -0.5, -1.9, -0.6, -0.1, 0.3, 0.3, -0.5, -1.9], [0.25, -1.55, 0.25, -0.05, 0, 0.2, 0.35, -1.55, 0.25, -0.05], [0.75, -1.55, 0.25, -0.05, 0, 0.2, 0.35, -1.55, 0.25, -0.05], [1, ...IDLE]],
  palmR: [[0, ...IDLE], [0.15, -0.2, 0.3, -1.6, -0.25, 0, 0, -0.5, 0.15, -1.0], [0.35, -1.6, -0.05, 0, 0.3, 0.16, 0.2, -0.6, 0.2, -1.0], [0.7, -1.6, -0.05, 0, 0.3, 0.16, 0.2, -0.6, 0.2, -1.0], [1, ...IDLE]],
  palmL: [[0, ...IDLE], [0.15, -0.5, 0.15, -1.0, 0.25, 0, 0, -0.2, 0.3, -1.6], [0.35, -0.6, 0.2, -1.0, -0.3, 0.16, -0.2, -1.6, -0.05, 0], [0.7, -0.6, 0.2, -1.0, -0.3, 0.16, -0.2, -1.6, -0.05, 0], [1, ...IDLE]],
  unblind: [[0, ...IDLE], [0.25, -2.5, -0.55, -2.3, -0.1, -0.1, 0, -0.1, 0.15, -0.3], [0.45, -2.5, -0.55, -2.3, -0.1, -0.1, 0, -0.1, 0.15, -0.3], [0.62, -1.4, 0.9, -0.2, 0.2, 0.1, 0, -1.1, -0.6, -0.4], [0.88, -1.4, 0.9, -0.2, 0.2, 0.1, 0, -1.1, -0.6, -0.4], [1, ...IDLE]],
  rocketcharge: [[0, ...IDLE], [0.15, 1.1, 0.3, -0.1, 0.6, 0.1, 0, -1.2, 0.4, -1.2], [1, 1.1, 0.3, -0.1, 0.6, 0.1, 0, -1.2, 0.4, -1.2]], // Luffy: kéo tay phải ra sau
  clap: [[0, ...IDLE], [0.32, -1.45, 1.4, -0.25, 0, -0.22, 0, -1.45, 1.4, -0.25], [0.47, -1.55, -0.42, -0.2, 0, 0.3, 0.4, -1.55, -0.42, -0.2], [0.8, -1.5, -0.4, -0.25, 0, 0.26, 0.35, -1.5, -0.4, -0.25], [1, ...IDLE]], // Hulk: dang hai tay rồi vỗ mạnh
  iaicharge: [[0, ...IDLE], [0.1, 0.5, 0.9, -1.4, -1.0, 0.3, -0.2, -0.4, 0.5, -0.8], [1, 0.5, 0.9, -1.4, -1.0, 0.3, -0.2, -0.4, 0.5, -0.8]], // Zoro: thế bạt kiếm, kiếm thu về sau hông trái
  finalflash: [[0, ...IDLE], [0.14, -0.35, 1.4, -0.1, 0, -0.2, 0.15, -0.35, 1.4, -0.1], [0.66, -0.35, 1.5, -0.05, 0, -0.26, 0.2, -0.35, 1.5, -0.05], [0.75, -1.55, 0.2, -0.05, 0, 0.18, 0.4, -1.55, 0.2, -0.05], [0.95, -1.55, 0.2, -0.05, 0, 0.15, 0.35, -1.55, 0.2, -0.05], [1, ...IDLE]], // Vegeta: dang hai tay gồng rồi chắp lại đẩy ra
  gauntlet: [[0, ...IDLE], [0.15, -0.35, 0.3, -0.6, 0.3, -0.1, 0, -2.6, -0.25, -0.5], [0.85, -0.35, 0.3, -0.6, 0.3, -0.1, 0, -2.6, -0.25, -0.5], [1, ...IDLE]], // Thanos: giơ Găng Tay (tay trái) lên trước mặt
  raise: [[0, ...IDLE], [0.15, -3.05, 0.2, -0.1, -0.3, -0.12, 0, -0.35, 0.35, -0.5], [0.8, -3.05, 0.2, -0.1, -0.3, -0.12, 0, -0.35, 0.35, -0.5], [0.9, -1.2, -0.25, -0.2, 0.7, 0.28, 0.3, -0.2, 0.2, -0.4], [1, ...IDLE]],
};
function kf(keys, p) {
  if (p <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i];
      let u = (p - a[0]) / (b[0] - a[0]); u = u * u * (3 - 2 * u);
      return b.slice(1).map((v, j) => a[j + 1] + (v - a[j + 1]) * u);
    }
  }
  return keys[keys.length - 1].slice(1);
}
// chuỗi đòn đánh thường theo kiểu vũ khí
const COMBO = { slash: ['slash', 'backslash', 'chop'], sweep: ['sweep', 'backslash', 'chop'], chop: ['chop', 'sweep', 'chop'], thrust: ['thrust', 'slash', 'thrust'], dualslash: ['slash', 'slashL', 'dualslash'], smash: ['smash', 'sweep', 'smash'] };
const IDLE_BY = { soundcleaver: [-0.7, 0.35, -0.9, 0, 0, 0, -0.7, 0.35, -0.9], gun: [-0.9, 0.1, -0.5, 0, 0, 0, -1.2, -0.3, -0.5], bow: [-0.5, 0.2, -1.0, 0, 0, 0, -0.9, 0.2, -0.5], spear: [-0.5, 0.2, -1.0, 0, 0, 0, -0.8, -0.2, -0.9] };
for (const k of ['pistol', 'smg', 'rifle', 'sniper', 'rocket', 'grenade', 'laser']) IDLE_BY[k] = IDLE_BY.gun;
IDLE_BY.hassaikai = [-0.55, 0.12, -2.12, 0, 0, 0, -0.1, 0.28, -0.35]; // Kaido vác chùy trên vai phải
IDLE_BY.demonhammer = [-0.6, 0.3, -1.1, 0, 0.05, 0, -0.2, 0.15, -0.4];
IDLE_BY.ruyi = IDLE_BY.spear; IDLE_BY.goldgauntlet = IDLE_BY.infinityfist = [-0.7, 0.15, -1.9, 0, 0.05, 0, -0.7, 0.15, -1.9];
for (const k in S.WEAPONS) if (S.WEAPONS[k].glove) IDLE_BY[k] = IDLE_BY.goldgauntlet; // găng: thủ thế đấm
IDLE_BY.shackles = [-0.08, 0.34, -0.35, 0, 0.07, 0, -0.08, 0.34, -0.35]; // Sylas: tay buông cho xích rủ
IDLE_BY.fist = [-0.7, 0.15, -1.9, 0, 0.05, 0, -0.7, 0.15, -1.9]; // thủ thế đấm

/* ---------------------------------------------------------------- Fighter */
const HIDE_MAT = new THREE.MeshBasicMaterial({ visible: false });
export class Fighter {
  static GUARD = [-1.45, -0.55, -1.75]; // thế thủ tay bắt chéo: [nâng vai, khép vào giữa, gập khuỷu]
  constructor(profile) {
    this.profile = S.cleanProfile(profile);
    if (profile && profile.bossLook) this.profile.outfit = profile.bossLook; // ngoại hình riêng của boss (người chơi không chọn được)
    this.group = new THREE.Group();
    this.time = Math.random() * 10; this.phase = 0; this.blockT = 0;
    this.atk = null; this.hurtT = 0; this.stunT = 0; this.dead = false; this.deadT = 0; this.swapT = 0; this.dashT = 0;
    this.names = ['arx', 'arz', 'are', 'ty', 'tx', 'lz', 'alx', 'alz', 'ale', 'lrx', 'lrk', 'llx', 'llk', 'hx', 'by', 'lrz', 'llz'];
    this.cur = {}; this.tgt = {};
    for (const n of this.names) this.cur[n] = this.tgt[n] = 0;
    this.build();
    this.slot = 0; this.equip(this.profile.weapons[0]);
  }

  build() {
    const O = outfitSpec(this.profile);
    const p = O.skin ? { ...this.profile, skin: O.skin } : this.profile, f = p.gender === 'f', a = p.accent, skin = p.skin;
    const root = this.group; this.baseScale = 0.88 * (O.scale || 1); root.scale.setScalar(this.baseScale);
    this.lean = new THREE.Group(); root.add(this.lean);
    const body = this.body = new THREE.Group(); body.position.y = this.bodyY = 0.95; this.lean.add(body); // bodyY: chân dài hơn thì thân nâng cao
    const tp = this.torsoPivot = new THREE.Group(); body.add(tp);

    const tr = f ? 0.17 : 0.21, br = f ? 0.125 : 0.16, sx = f ? 0.235 : 0.285, lx = f ? 0.1 : 0.115;
    // thân
    const torso = M(G.cyl(tr, br, 0.6, 16), O.top, { outline: true, ot: 1.05 }); torso.scale.z = 0.64; put(tp, torso, 0, 0.3, 0);
    this.torsoMesh = torso; this.skinC = skin; this.topC = O.top; this.pantsC = O.pants; this.look = null;
    put(body, M(G.cyl(br * 1.02, br * 1.02, 0.2, 14), O.pants, { outline: true, ot: 1.05 }), 0, -0.02, 0).scale.z = 0.7;
    put(tp, M(G.cyl(0.05, 0.055, 0.12, 8), skin, { outline: true }), 0, 0.64, 0);
    // đầu
    const hp = this.head = new THREE.Group(); put(tp, hp, 0, 0.7, 0);
    hp.scale.setScalar(0.76); // đầu nhỏ cho cân với thân
    const shape = this.headShape = O.head || (f ? 'f' : 'm'), HW = HEADS[shape].w;
    const skull = M(headGeo(shape, 0.27), skin, { outline: true, ot: 1.04, soft: true }); skull.scale.set(1, 1.04, 0.98); put(hp, skull, 0, 0.27, 0);
    const hh = new THREE.Group(); hp.add(hh); hh.position.y = 0.27; this.headC = hh; // tâm đầu
    if (!O.noFace) {
      const face = new THREE.Mesh(headGeo(shape, 0.2735, 28, 22, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.75, 1.5),
        new THREE.MeshBasicMaterial({ map: faceTexture(p), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      face.scale.set(1, 1.04, 0.98); face.renderOrder = 2; hh.add(face); this.face = face;
      put(hh, M(G.sph(0.019, 10, 8), skin, { cast: false, soft: true }), 0, -0.068, 0.257).scale.set(0.8, 0.8, 0.85); // chóp mũi
    }
    if (!O.noEars) for (const s of [-1, 1]) put(hh, M(G.sph(0.045, 10, 8), skin, { outline: true, soft: true }), s * 0.27 * HW, -0.02, -0.005).scale.set(0.6, 1.2, 0.9);
    this.hairG = new THREE.Group(); hh.add(this.hairG); this.hairP = p; this.form = 0;
    if (!O.noHair) buildHair(p, this.hairG);
    const accP = p.outfit === 'ninja' && p.acc === 'none' ? { ...p, acc: 'ninjamask' } : p;
    buildAcc(accP, hh);

    // tay
    const mkArm = (side) => {
      const s = side === 'R' ? -1 : 1;
      const sh = new THREE.Group(); put(tp, sh, s * sx, 0.55, 0);
      put(sh, M(G.sph(0.075, 10, 8), O.sleeve, { outline: true }), 0, 0, 0);
      put(sh, M(G.cap(0.058, 0.2), O.sleeve, { outline: true, ot: 1.1 }), 0, -0.17, 0);
      const el = new THREE.Group(); put(sh, el, 0, -0.31, 0);
      put(el, M(G.cap(0.05, 0.18), O.sleeveShort ? skin : O.sleeve, { outline: true, ot: 1.1 }), 0, -0.14, 0);
      const hand = new THREE.Group(); put(el, hand, 0, -0.3, 0);
      put(hand, M(G.sph(0.058, 10, 8), skin, { outline: true }), 0, 0, 0);
      return { sh, el, hand };
    };
    this.R = mkArm('R'); this.L = mkArm('L');
    this.shield = buildShield(a); this.shield.visible = false; this.L.hand.add(this.shield);
    this.noShield = !!S.SIG_WEAPON[this.profile.outfit]; // nhân vật nguyên tác đỡ đòn bằng thế thủ tay, không có khiên

    // chân
    const mkLeg = (s) => {
      const hip = new THREE.Group(); put(body, hip, s * lx, -0.04, 0);
      put(hip, M(G.cap(f ? 0.078 : 0.088, 0.3), O.leg, { outline: true, ot: 1.08 }), 0, -0.22, 0);
      const knee = new THREE.Group(); put(hip, knee, 0, -0.45, 0);
      put(knee, M(G.cap(f ? 0.064 : 0.072, 0.3), O.shin || O.leg, { outline: true, ot: 1.08 }), 0, -0.22, 0);
      put(knee, M(G.box(0.13, 0.08, 0.27), O.shoe, { outline: true }), 0, -0.44, 0.05);
      return { hip, knee };
    };
    this.LR = mkLeg(-1); this.LL = mkLeg(1);

    if (O.skirt) {
      const k = O.skirt, sk = M(G.cyl(k.r0, k.r1, k.h, 18, true), k.c, { outline: false, side: THREE.DoubleSide });
      put(body, sk, 0, k.y !== undefined ? k.y : -0.1 - k.h / 2 + 0.14, 0).scale.z = 0.9;
    }
    this.upright = null; // vật cầm tay luôn dựng đứng (cốc bia)
    this.holdL = null;   // tư thế tay trái cố định [alx, alz, ale]
    if (COSTUMES[p.outfit]) dressCostume(p.outfit, { fighter: this, tp, body, hh, f, br, shape }, p);
    else this.dress(p, O, tp, body, hh, f, tr, br);

    // vầng sáng dưới chân (màu chủ đạo) + sao khi choáng
    this.ring = new THREE.Mesh(G.tor(0.62, 0.025, 28), new THREE.MeshBasicMaterial({ color: col(a), transparent: true, opacity: 0.7 }));
    this.ring.rotation.x = Math.PI / 2; this.ring.position.y = 0.03; root.add(this.ring);
    this.stars = new THREE.Group(); this.stars.visible = false; this.stars.position.y = 2.45 + this.bodyY - 0.95;
    for (let i = 0; i < 3; i++) this.stars.add(put(new THREE.Group(), M(G.sph(0.07, 6, 5), '#ffe14d', { emissive: '#aa8800', cast: false }), Math.cos(i * 2.1) * 0.4, 0, Math.sin(i * 2.1) * 0.4));
    root.add(this.stars);
  }

  dress(p, O, tp, body, hh, f, tr, br) {
    const a = p.accent;
    const B = (w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0, par = tp) => put(par, M(G.box(w, h, d), c, { outline: false }), x, y, z, rx, ry, rz);
    switch (p.outfit) {
      case 'office':
        B(0.12, 0.38, 0.02, '#ffffff', 0, 0.4, tr * 0.64 - 0.005);
        for (const s of [-1, 1]) B(0.07, 0.34, 0.02, darker(a, 0.7), s * 0.08, 0.38, tr * 0.64 + 0.005, 0, 0, s * 0.18);
        if (f) { B(0.05, 0.05, 0.02, RED, -0.04, 0.5, 0.13, 0, 0, 0.6); B(0.05, 0.05, 0.02, RED, 0.04, 0.5, 0.13, 0, 0, -0.6); }
        else { B(0.05, 0.3, 0.02, RED, 0, 0.35, 0.13); B(0.06, 0.06, 0.025, RED, 0, 0.52, 0.13); }
        break;
      case 'sailor':
        B(0.4, 0.22, 0.02, a, 0, 0.45, -tr * 0.64 - 0.005);
        for (const s of [-1, 1]) { B(0.1, 0.3, 0.02, a, s * 0.08, 0.44, 0.13, 0, 0, s * 0.35); B(0.012, 0.28, 0.022, '#ffffff', s * 0.09, 0.44, 0.133, 0, 0, s * 0.35); }
        B(0.07, 0.07, 0.03, RED, 0, 0.46, 0.13, 0, 0, 0.7); B(0.07, 0.07, 0.03, RED, 0, 0.46, 0.13, 0, 0, -0.7);
        if (!f) { // mũ lính thủy
          put(hh, M(G.cyl(0.29, 0.31, 0.12, 20), '#f6f8fc', { outline: true, ot: 1.05 }), 0, 0.27, 0);
          put(hh, M(G.cyl(0.31, 0.31, 0.04, 20), a, { outline: false }), 0, 0.2, 0);
          put(hh, M(G.cyl(0.25, 0.28, 0.1, 20), '#f6f8fc', { outline: true, ot: 1.05 }), 0, 0.34, 0);
        } else put(hh, M(G.cone(0.1, 0.12, 4), RED), 0.0, 0.27, 0.24, Math.PI / 2, 0, 0);
        break;
      case 'school':
        B(0.15, 0.36, 0.02, '#ffffff', 0, 0.4, 0.125);
        B(0.05, 0.3, 0.02, a, 0, 0.35, 0.135);
        if (f) { B(0.06, 0.06, 0.02, RED, -0.04, 0.5, 0.135, 0, 0, 0.6); B(0.06, 0.06, 0.02, RED, 0.04, 0.5, 0.135, 0, 0, -0.6); }
        break;
      case 'ninja':
        put(tp, M(G.tor(0.1, 0.04, 14), a, { outline: true }), 0, 0.62, 0, Math.PI / 2);
        B(0.1, 0.45, 0.03, a, 0.08, 0.36, -0.14, 0.15);
        put(body, M(G.cyl(br * 1.1, br * 1.1, 0.09, 14), a, { outline: false }), 0, 0.02, 0).scale.z = 0.7;
        put(hh, M(G.tor(0.272, 0.03, 28), '#1d1d2b', { outline: true, ot: 1.2 }), 0, 0.12, 0, Math.PI / 2);
        put(hh, M(G.box(0.14, 0.07, 0.02), STEEL, { outline: true }), 0, 0.12, 0.275);
        break;
      case 'samurai':
        B(0.1, 0.3, 0.02, '#f0eadc', 0, 0.45, 0.128, 0, 0, 0.1);
        put(body, M(G.cyl(br * 1.15, br * 1.15, 0.12, 14), RED, { outline: true, ot: 1.05 }), 0, 0.03, 0).scale.z = 0.72;
        B(0.1, 0.1, 0.02, RED, 0.08, 0.0, 0.16, 0, 0, 0, body);
        break;
      case 'aodai':
        B(0.27, 0.88, 0.025, a, 0, -0.32, 0.105, 0, 0, 0, body);
        B(0.27, 0.88, 0.025, a, 0, -0.32, -0.105, 0, 0, 0, body);
        put(tp, M(G.cyl(0.075, 0.08, 0.07, 10), a, { outline: true }), 0, 0.66, 0);
        B(0.04, 0.78, 0.028, '#f1d27a', 0, -0.32, 0.108, 0, 0, 0, body);
        break;
      case 'maid':
        B(0.2, 0.42, 0.02, '#ffffff', 0, 0.3, 0.13);
        for (const sd of [-1, 1]) B(0.1, 0.1, 0.03, '#ffffff', sd * 0.06, 0.15, -0.14, 0, 0, sd * 0.6);
        put(hh, M(G.tor(0.275, 0.028, 28), '#ffffff', { outline: true, ot: 1.2 }), 0, 0.2, 0, Math.PI / 2);
        B(0.12, 0.05, 0.03, a, 0, 0.5, 0.135);
        break;
      case 'knight':
        B(0.34, 0.4, 0.03, '#b9c3d3', 0, 0.35, 0.14); B(0.06, 0.42, 0.035, a, 0, 0.35, 0.14); B(0.34, 0.8, 0.03, a, 0, 0.2, -0.16, 0.1);
        for (const sd of [-1, 1]) put(tp, M(G.sph(0.12, 10, 8), '#aab4c4', { outline: true }), sd * (f ? 0.235 : 0.285), 0.58, 0);
        put(body, M(G.cyl(br * 1.15, br * 1.15, 0.08, 14), '#5a4020', { outline: true }), 0, 0.02, 0).scale.z = 0.72;
        put(hh, M(G.tor(0.275, 0.025, 28), '#e7b94b', { outline: true, ot: 1.2 }), 0, 0.14, 0, Math.PI / 2);
        put(hh, M(G.cone(0.05, 0.28, 6), a, { outline: true }), 0, 0.42, -0.02, -0.2);
        break;
      case 'mage':
        put(hh, M(G.cyl(0.46, 0.46, 0.03, 22), darker(a, 0.7), { outline: true }), 0, 0.2, 0);
        put(hh, M(G.cone(0.27, 0.75, 16), darker(a, 0.7), { outline: true }), 0, 0.58, 0, -0.15);
        put(hh, M(G.cyl(0.275, 0.285, 0.06, 18), '#e7b94b'), 0, 0.24, 0);
        put(tp, M(G.cone(0.08, 0.04, 5), '#ffe14d', { emissive: '#aa8800' }), 0, 0.4, 0.14, Math.PI / 2);
        put(body, M(G.cyl(br * 1.12, br * 1.12, 0.07, 14), '#e7b94b'), 0, 0.02, 0).scale.z = 0.72;
        break;
      case 'pirate':
        for (const sd of [-1, 1]) B(0.09, 0.4, 0.03, a, sd * 0.1, 0.33, 0.135);
        put(body, M(G.cyl(br * 1.15, br * 1.15, 0.12, 14), '#b8302a', { outline: true }), 0, 0.03, 0).scale.z = 0.72;
        put(hh, M(G.cyl(0.42, 0.42, 0.05, 3), '#1d1d24', { outline: true }), 0, 0.25, 0, 0, Math.PI / 6, 0);
        put(hh, M(G.cyl(0.25, 0.27, 0.14, 14), '#1d1d24', { outline: true }), 0, 0.3, 0);
        B(0.1, 0.07, 0.02, '#f2f2f2', 0, 0.3, 0.27, 0, 0, 0, hh);
        put(hh, M(G.box(0.13, 0.1, 0.02), '#111', { outline: false }), -0.105, 0.0, 0.27);
        break;
      case 'cyber': {
        const glow = (w, h, d, x, y, z, par = tp) => put(par, M(G.box(w, h, d), a, { emissive: a, outline: false, cast: false }), x, y, z);
        for (const sd of [-1, 1]) glow(0.03, 0.4, 0.02, sd * 0.1, 0.3, 0.135);
        glow(0.4, 0.04, 0.02, 0, 0.02, 0.0, body); body.children[body.children.length - 1].position.z = br * 0.72 + 0.01;
        put(hh, M(G.box(0.44, 0.1, 0.06), '#5ae8ff', { emissive: '#1ab8dd', outline: false, cast: false }), 0, 0.01, 0.255);
        for (const sd of [-1, 1]) { put(hh, M(G.cyl(0.09, 0.09, 0.08, 12), '#20202c', { outline: true }), sd * 0.285, 0, 0, 0, 0, Math.PI / 2); put(hh, M(G.cyl(0.05, 0.05, 0.09, 10), a, { emissive: a, outline: false, cast: false }), sd * 0.3, 0, 0, 0, 0, Math.PI / 2); put(tp, M(G.sph(0.1, 8, 6), '#20202c', { outline: true }), sd * (f ? 0.235 : 0.285), 0.6, 0); }
        break;
      }
      case 'kimono':
        put(body, M(G.cyl(br * 1.15, br * 1.15, 0.17, 14), '#e8c06a', { outline: true }), 0, 0.07, 0).scale.z = 0.74;
        B(0.3, 0.22, 0.08, '#e8c06a', 0, 0.06, -0.17, 0, 0, 0, body);
        for (const sd of [-1, 1]) B(0.1, 0.3, 0.02, '#ffffff', sd * 0.05, 0.45, 0.135, 0, 0, sd * 0.3);
        put(hh, M(G.sph(0.07, 8, 6), '#ff7aa8', { emissive: '#a03060', outline: false }), 0.2, 0.2, 0.1);
        break;
      case 'chef':
        put(hh, M(G.cyl(0.2, 0.2, 0.24, 16), '#ffffff', { outline: true }), 0, 0.4, 0);
        put(hh, M(G.sph(0.26, 12, 9), '#ffffff', { outline: true }), 0, 0.58, 0).scale.y = 0.7;
        put(hh, M(G.cyl(0.22, 0.22, 0.06, 16), '#eeeeee'), 0, 0.29, 0);
        for (let i = 0; i < 4; i++) put(tp, M(G.sph(0.018, 6, 5), '#333', { outline: false }), (i % 2 ? 0.05 : -0.05), 0.2 + (i >> 1) * 0.14, 0.14);
        B(0.2, 0.07, 0.02, a, 0, 0.58, 0.12);
        break;
      case 'doctor':
        for (const sd of [-1, 1]) B(0.15, 0.9, 0.03, '#f6fafd', sd * 0.1, -0.28, 0.125, 0, 0, 0, body);
        B(0.34, 0.9, 0.03, '#f6fafd', 0, -0.28, -0.125, 0, 0, 0, body);
        for (const sd of [-1, 1]) B(0.07, 0.3, 0.03, '#f6fafd', sd * 0.08, 0.5, 0.12, 0, 0, sd * 0.3);
        put(tp, M(G.tor(0.12, 0.012, 14, Math.PI * 1.4), '#2a2a30', { outline: false }), 0, 0.5, 0.08, 0, 0, Math.PI * 0.8);
        put(tp, M(G.sph(0.03, 8, 6), '#c9d0d8', { outline: false }), 0.06, 0.34, 0.15);
        B(0.05, 0.016, 0.016, '#d63a3a', -0.09, 0.4, 0.16); B(0.016, 0.05, 0.016, '#d63a3a', -0.09, 0.4, 0.16);
        put(hh, M(G.cyl(0.07, 0.07, 0.02, 12), '#d8dee6', { outline: false }), 0, 0.2, 0.27, Math.PI / 2);
        break;
      case 'racer':
        for (const sd of [-1, 1]) B(0.05, 0.58, 0.02, '#ffffff', sd * 0.09, 0.3, 0.135);
        B(0.1, 0.1, 0.02, '#ffd24a', 0, 0.45, 0.14);
        put(hh, M(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, 1.2), a, { outline: true, ot: 1.03 }), 0, 0.0, 0);
        put(hh, M(G.box(0.36, 0.03, 0.22), a, { outline: true }), 0, 0.13, 0.3, 0.15);
        break;
      case 'idol':
        put(body, M(G.cyl(0.15, 0.36, 0.16, 18, true), '#ffffff', { outline: false, side: THREE.DoubleSide }), 0, -0.12, 0).scale.z = 0.9;
        B(0.08, 0.08, 0.03, RED, -0.05, 0.5, 0.135, 0, 0, 0.6); B(0.08, 0.08, 0.03, RED, 0.05, 0.5, 0.135, 0, 0, -0.6);
        for (const sd of [-1, 1]) { put(hh, M(G.cone(0.09, 0.2, 4), a, { outline: true }), sd * 0.14, 0.34, 0, 0, 0, -sd * Math.PI / 2); put(tp, M(G.cone(0.06, 0.1, 5), '#ffe14d', { emissive: '#aa8800', outline: false }), sd * (f ? 0.235 : 0.285), 0.7, 0); }
        put(hh, M(G.sph(0.06, 8, 6), a, { outline: true }), 0, 0.34, 0);
        break;
      case 'strawhat': {
        B(0.17, 0.52, 0.022, p.skin, 0, 0.36, 0.132); // áo sơ mi đỏ mở toang để lộ ngực
        for (const sd of [-1, 1]) B(0.1, 0.5, 0.03, a, sd * 0.125, 0.36, 0.13, 0, 0, sd * 0.08, tp); // hai vạt áo
        for (let i = 0; i < 3; i++) put(tp, M(G.sph(0.018, 6, 5), '#ffd24a', { outline: false }), 0.17, 0.2 + i * 0.13, 0.15);
        // sẹo chữ X trên ngực + múi bụng
        strawScar(tp, 0.1445);
        for (const y of [0.18, 0.26]) B(0.14, 0.008, 0.01, '#d9a88c', 0, y, 0.14); B(0.008, 0.2, 0.01, '#d9a88c', 0, 0.2, 0.14);
        // tay áo đỏ 3/4 loe rộng ở cổ tay
        for (const arm of [this.L, this.R]) {
          put(arm.sh, M(G.cyl(0.088, 0.086, 0.32, 12), a, { outline: true }), 0, -0.16, 0);
          put(arm.el, M(G.cyl(0.086, 0.13, 0.22, 14), a, { outline: true }), 0, -0.09, 0);
        }
        // quần bò xanh bạc màu, gấu quần lông trắng; dép rơm
        for (const lg of [this.LL, this.LR]) { put(lg.knee, M(G.tor(0.115, 0.045, 14), '#f4f1ea', { outline: true }), 0, 0.0, 0, Math.PI / 2); put(lg.knee, M(G.box(0.13, 0.03, 0.2), '#a8844e', { outline: true }), 0, -0.42, 0.06); }
        put(body, M(G.cyl(br * 1.17, br * 1.17, 0.13, 14), '#ffcc33', { outline: true }), 0, 0.04, 0).scale.z = 0.72;
        B(0.08, 0.26, 0.025, '#ffcc33', -0.1, -0.12, 0.14, 0, 0, -0.15, body);
        strawHat(hh); // mũ rơm (heads.js)
        for (const r of [0.12, 0.2]) put(hh, M(G.tor(r, 0.007, 14), '#b8963a', { outline: false }), 0, 0.3 + (0.2 - r) * 0.2, -0.02, Math.PI / 2);
        break;
      }
      case 'orangegi':
        for (const sd of [-1, 1]) B(0.07, 0.2, 0.022, a, sd * 0.045, 0.54, 0.128, 0, 0, sd * 0.42); // áo lót xanh
        put(body, M(G.cyl(br * 1.17, br * 1.17, 0.12, 14), a, { outline: true }), 0, 0.04, 0).scale.z = 0.72;
        B(0.07, 0.24, 0.03, a, 0.09, -0.12, 0.14, 0, 0, 0.2, body); B(0.07, 0.2, 0.03, a, 0.16, -0.1, 0.13, 0, 0, 0.55, body);
        put(tp, M(G.cyl(0.062, 0.062, 0.015, 16), '#f6f6f6', { outline: false }), -0.09, 0.4, 0.136, Math.PI / 2);
        B(0.045, 0.045, 0.01, '#20202a', -0.09, 0.4, 0.148, 0, 0, Math.PI / 4);
        for (const arm of [this.L, this.R]) put(arm.el, M(G.cyl(0.066, 0.062, 0.12, 12), a, { outline: true }), 0, -0.22, 0);
        break;
      case 'threeblade': {
        put(body, M(G.cyl(br * 1.2, br * 1.2, 0.2, 14), a, { outline: true }), 0, 0.08, 0).scale.z = 0.74; // đai lưng xanh
        B(0.07, 0.22, 0.022, p.skin, 0, 0.5, 0.13); B(0.012, 0.26, 0.026, '#a85a4a', 0.0, 0.42, 0.132, 0, 0, 0.7);
        ['#f2f0ea', '#8a1a1a', '#1d1d24'].forEach((c, i) => { // 3 thanh kiếm bên hông
          const sw = new THREE.Group(); put(body, sw, 0.2 + i * 0.035, 0.06 - i * 0.02, 0.02 - i * 0.03, 1.05 + i * 0.12, 0, -0.12);
          put(sw, M(G.box(0.035, 0.74, 0.05), c, { outline: true, ot: 1.15 }), 0, -0.3, 0);
          put(sw, M(G.cyl(0.05, 0.05, 0.025, 10), GOLD, { outline: false }), 0, 0.08, 0);
          put(sw, M(G.cyl(0.024, 0.024, 0.24, 8), i === 1 ? RED : DARK, { outline: true, ot: 1.15 }), 0, 0.21, 0);
        });
        put(this.L.sh, M(G.cyl(0.068, 0.068, 0.09, 12), '#1e1e26', { outline: true }), 0, -0.2, 0); // khăn buộc tay
        for (let i = 0; i < 3; i++) put(hh, M(G.sph(0.016, 6, 5), '#ffd24a', { emissive: '#a08010', outline: false }), 0.285, -0.07 - i * 0.028, 0.01 * i);
        break;
      }
      case 'foxninja':
        for (const sd of [-1, 1]) { put(tp, M(G.sph(0.088, 10, 8), a, { outline: true }), sd * (f ? 0.235 : 0.285), 0.56, 0); B(0.15, 0.16, 0.022, a, sd * 0.09, 0.52, 0.128); }
        B(0.025, 0.5, 0.025, '#e8e8f0', 0, 0.33, 0.136);
        put(tp, M(G.tor(0.092, 0.035, 14), '#f4f4f8', { outline: true }), 0, 0.62, 0, Math.PI / 2);
        put(tp, M(G.tor(0.08, 0.016, 18, Math.PI * 1.7), '#d8302a', { outline: false }), 0, 0.37, -0.15);
        put(body, M(G.cyl(br * 1.13, br * 1.13, 0.08, 14), a, { outline: false }), 0, 0.03, 0).scale.z = 0.72;
        ninBand(hh, '#2c2830', { plate: 'leaf', tails: 0.62 });
        break;
      case 'scout': {
        for (const sd of [-1, 1]) { B(0.12, 0.34, 0.03, '#a8743e', sd * 0.12, 0.43, 0.126); B(0.022, 0.56, 0.026, '#4a2e1c', sd * 0.075, 0.3, 0.145); }
        B(0.34, 0.025, 0.03, '#4a2e1c', 0, 0.3, 0.146);
        put(body, M(G.cyl(br * 1.14, br * 1.14, 0.06, 14), '#4a2e1c', { outline: false }), 0, 0.06, 0).scale.z = 0.74;
        for (const sd of [-1, 1]) { // hộp thiết bị cơ động bên hông
          put(body, M(G.box(0.065, 0.15, 0.46), '#8a929e', { outline: true }), sd * (br + 0.085), -0.22, -0.1, -0.42);
          put(body, M(G.box(0.072, 0.02, 0.4), '#5a626e', { outline: false }), sd * (br + 0.085), -0.16, -0.08, -0.42);
          put(body, M(G.cyl(0.04, 0.04, 0.2, 10), IRON, { outline: true }), sd * 0.06, 0.02, -0.16, 0, 0, Math.PI / 2); // bình khí sau lưng
          for (const hip of [this.LL, this.LR]) if (sd > 0) put(hip.hip, M(G.tor(0.092, 0.012, 14), '#4a2e1c', { outline: false }), 0, -0.2, 0, Math.PI / 2);
        }
        B(0.46, 0.86, 0.025, a, 0, 0.17, -0.19, 0.12); // áo choàng
        B(0.1, 0.16, 0.02, '#f2f4f8', -0.045, 0.36, -0.23, 0.12, 0, 0.45); B(0.1, 0.16, 0.02, '#3a5ab0', 0.045, 0.36, -0.232, 0.12, 0, -0.45);
        put(tp, M(G.tor(0.09, 0.025, 14), a, { outline: true }), 0, 0.63, 0, Math.PI / 2); put(tp, M(G.sph(0.022, 6, 5), GOLD, { outline: false }), 0.02, 0.5, 0.16);
        break;
      }
      default: // street hoodie
        put(tp, M(G.sph(0.17, 10, 8), a, { outline: true }), 0, 0.64, -0.1).scale.set(1.1, 0.7, 0.8);
        B(0.2, 0.1, 0.03, darker(a, 0.8), 0, 0.12, 0.13);
        B(0.015, 0.2, 0.015, '#ffffff', -0.05, 0.5, 0.132); B(0.015, 0.2, 0.015, '#ffffff', 0.05, 0.5, 0.132);
    }
  }

  // biến hình Saiyan: đổi màu / kiểu tóc, màu mắt, lông mày và hào quang quanh người
  setForm(f) {
    const FS = S.formsOf(this.profile.outfit), F = FS[f] || FS[0], P = this.hairP;
    this.form = f;
    const base = P.hair, style = f ? (F.style === 'base' ? base : F.style || (F.slim || base === 'flame' ? base : 'ssj')) : base;
    const hp = f ? { ...P, hair: style, hairColor: F.hair || P.hairColor } : P;
    for (const c of [...this.hairG.children]) this.hairG.remove(c);
    buildHair(hp, this.hairG);
    if (this.formHide) for (const o of this.formHide) o.visible = !f; // Broly: giáp vỡ khi biến hình, lộ cơ bắp phình to
    if (this.formShow) for (const o of this.formShow) o.visible = !!f;
    if (this.face) {
      this.face.material.map = faceTexture(f ? { ...P, eye: F.eye || P.eye, hairColor: F.hair || P.hairColor, brows: F.brows, mood: F.mood } : P);
      this.face.material.needsUpdate = true;
    }
    if (!this.aura) {
      // hào quang hình ngọn lửa (tròn ở thân, vuốt nhọn lên đỉnh đầu)
      const prof = [[0.3, 0], [0.62, 0.25], [0.78, 0.8], [0.74, 1.5], [0.55, 2.15], [0.28, 2.7], [0.05, 3.15]].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = new THREE.LatheGeometry(prof, 22);
      const mk = (sx, sy, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.userData.s = [sx, sy]; m.position.y = -0.05; return m; };
      this.aura = new THREE.Group(); this.aura.add(mk(1, 1, 0.13), mk(0.78, 1.12, 0.11), mk(1.2, 0.8, 0.08));
      this.group.add(this.aura);
    }
    this.aura.visible = f > 0;
    if (f) for (const m of this.aura.children) m.material.color.set(F.aura);
    this.slim = F.slim ? 1 : 0;
  }

  // đổi mô hình (Quái vật số 8): dựng bộ mesh của dạng mới một lần, sau đó chỉ bật / tắt qua lại với thân người
  // keepHead: chỉ thay thân, giữ nguyên đầu (K'Sante Tất tay)
  setMorph(id, keepHead) {
    this.morphId = id || null;
    if (id && !this.morphSets) this.morphSets = {};
    if (id && !this.morphSets[id]) {
      const before = new Set(); this.body.traverse((o) => before.add(o));
      dressCostume(id, { fighter: this, tp: this.torsoPivot, body: this.body, hh: this.headC, f: false, br: 0.16, shape: this.headShape }, this.profile);
      const keep = new Set(); for (const r of [this.shield, this.wobj, this.lShield, keepHead ? this.head : null]) if (r) r.traverse((o) => keep.add(o));
      const added = []; this.body.traverse((o) => { if (o.isMesh && !before.has(o)) added.push(o); });
      if (!this.baseMeshes) { this.baseMeshes = []; for (const o of before) if (o.isMesh && !keep.has(o)) this.baseMeshes.push(o); }
      this.morphSets[id] = added;
    }
    if (this.baseMeshes) for (const o of this.baseMeshes) o.visible = !id;
    if (this.morphSets) for (const k in this.morphSets) for (const o of this.morphSets[k]) o.visible = k === id;
  }

  // đổi ngoại hình tạm thời (Tam kiếm phái, các Gear của Luffy): đổi màu / ẩn chi tiết / gắn thêm, rồi trả lại như cũ
  setLook(id) {
    if (this.look === (id || null)) return;
    if (this.lookSwap) for (const [o, mat] of this.lookSwap) o.material = mat;
    if (this.lookHide) for (const o of this.lookHide) o.visible = true;
    if (this.lookAdd) for (const o of this.lookAdd) if (o.parent) o.parent.remove(o);
    this.lookSwap = []; this.lookHide = []; this.lookAdd = [];
    this.look = id || null;
    if (!id) return;
    const skip = new Set(); for (const r of [this.wobj, this.shield, this.stars, this.ring, this.aura]) if (r) r.traverse((o) => skip.add(o));
    const hx = (c) => new THREE.Color(c).getHexString(), skin = this.skinC;
    const paint = (o, c) => { this.lookSwap.push([o, o.material]); o.material = toon(c); };
    const meshes = (g) => { const a = []; g.traverse((o) => { if (o.isMesh && !o.userData.outline && !skip.has(o) && o.material.color && o !== this.face) a.push(o); }); return a; };
    const add = (par, mesh) => { par.add(mesh); this.lookAdd.push(mesh); return mesh; };
    const P = (par, g, c, x, y, z, rx = 0, ry = 0, rz = 0, o = {}) => add(par, put(new THREE.Group(), M(g, c, { outline: o.outline !== false, emissive: o.emissive, opacity: o.opacity }), x, y, z, rx, ry, rz));
    const arms = [this.L, this.R];
    if (id === 'santoryu' || id === 'asura') {
      for (const o of this.torsoPivot.children) if (o.isMesh && o !== this.torsoMesh) { this.lookHide.push(o); o.visible = false; } // cởi áo
      paint(this.torsoMesh, skin);
      for (const a of arms) for (const o of meshes(a.sh)) if (o.material.color.getHexString() !== hx(skin)) paint(o, skin);
      for (const s of [-1, 1]) { const pc = P(this.torsoPivot, G.sph(0.095, 14, 10), skin, s * 0.085, 0.43, 0.085, 0, 0, 0, { outline: false }); pc.scale.set(1.1, 0.7, 0.55); for (let i = 0; i < 3; i++) P(this.torsoPivot, G.sph(0.036, 10, 8), skin, s * 0.038, 0.28 - i * 0.075, 0.11, 0, 0, 0, { outline: false }).scale.set(1, 0.8, 0.45); }
      P(this.torsoPivot, G.box(0.018, 0.42, 0.012), '#b8605a', 0.01, 0.34, 0.15, 0, 0, 0.75, { outline: false }); // sẹo chéo ngực
      P(this.body, G.cyl(0.178, 0.178, 0.14, 20), '#2f8a52', 0, 0.06, 0).scale.set(1, 1, 0.74); // đai bụng xanh
      P(this.headC, G.cyl(0.283, 0.283, 0.085, 28), '#16161a', 0, 0.125, 0); // khăn quấn đầu
      for (const s of [-1, 1]) P(this.headC, G.box(0.06, 0.26, 0.015), '#16161a', s * 0.045, -0.02, -0.285, 0.25, 0, s * 0.25);
      const sword = (par, x, y, z, rx, ry, rz) => { const g = new THREE.Group(); put(g, M(G.box(0.045, 0.92, 0.012), '#e8eef6', { outline: true }), 0, 0.56, 0); put(g, M(G.cyl(0.026, 0.026, 0.2, 8), '#1a1a22'), 0, 0, 0); put(g, M(G.cyl(0.06, 0.06, 0.02, 12), '#e7b94b'), 0, 0.105, 0); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); add(par, g); };
      sword(this.headC, -0.3, -0.14, 0.25, 0, 0, -Math.PI / 2);       // thanh ngậm miệng
      sword(this.L.hand, 0, 0, 0.02, Math.PI / 2 + 0.2, 0, 0);          // thanh tay trái
      if (id === 'asura') { // ảo ảnh ba đầu sáu tay, chín thanh kiếm
        const ghost = (g, c) => g.traverse((o) => { if (o.isMesh && !o.userData.outline) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.emissive && o.material.emissive.set(c); } });
        for (const s of [-1, 1]) {
          const h = new THREE.Group(); h.position.set(s * 0.33, 1.95, -0.05); h.rotation.y = s * 1.2; add(this.group, h);
          put(h, M(G.sph(0.2, 14, 10), skin), 0, 0, 0); put(h, M(new THREE.SphereGeometry(0.21, 14, 8, 0, Math.PI * 2, 0, 1.3), '#3aa06a'), 0, 0.03, 0); // đầu phụ tóc xanh
          sword(h, 0.18, -0.1, 0.12, 0, 0, -Math.PI / 2); ghost(h, '#5a0a1a');
          for (const yy of [0.42, 0.22]) { // hai cánh tay phụ mỗi bên, mỗi tay một kiếm
            const a = new THREE.Group(); a.position.set(s * 0.26, yy, -0.04); a.rotation.set(-0.9, 0, s * (yy > 0.3 ? 1.3 : 0.7)); add(this.torsoPivot, a);
            put(a, M(G.cyl(0.05, 0.045, 0.55, 8), skin), 0, -0.27, 0); put(a, M(G.sph(0.06, 8, 6), skin), 0, -0.55, 0);
            sword(a, 0, -0.56, 0, Math.PI / 2, 0, 0); ghost(a, '#5a0a1a');
          }
        }
      }
    } else if (id === 'fox1') { // Hiền nhân thuật: áo choàng đỏ cam viền lửa đen
      const CL = '#c8361a';
      P(this.torsoPivot, G.box(0.46, 0.95, 0.03), CL, 0, 0.15, -0.17, 0.06, 0, 0);
      for (const s of [-1, 1]) P(this.torsoPivot, G.box(0.13, 0.9, 0.03), CL, s * 0.17, 0.15, 0.15, -0.04, 0, s * 0.05);
      for (let i = 0; i < 6; i++) P(this.torsoPivot, G.cone(0.04, 0.12, 3), '#17161d', -0.2 + i * 0.08, -0.27, -0.19, 0, 0, 0, { outline: false });
      for (const s of [-1, 1]) P(this.headC, G.box(0.07, 0.03, 0.01), '#e8701a', s * 0.1, 0.03, 0.28, 0, 0, 0, { outline: false }); // viền mắt cam
    } else if (id === 'fox2' || id === 'fox3') { // Cửu Vĩ: toàn thân sáng vàng vân đen · Baryon: đỏ cam
      const headSet = new Set(); this.headC.traverse((o) => headSet.add(o)); this.head.traverse((o) => headSet.add(o));
      const body = id === 'fox2' ? '#ffc42a' : '#ff7a2a', line = id === 'fox2' ? '#1a1410' : '#4a1030';
      for (const o of meshes(this.body)) if (!headSet.has(o)) paint(o, body);
      for (const a of arms) for (let i = 0; i < 3; i++) P(i < 2 ? a.sh : a.el, G.tor(0.075, 0.012, 14), line, 0, -0.1 - i * 0.05, 0, Math.PI / 2, 0, 0, { outline: false });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P(this.torsoPivot, G.sph(0.03, 8, 6), line, Math.sin(a) * 0.09, 0.62, Math.cos(a) * 0.09, 0, 0, 0, { outline: false }); } // vòng ấn quanh cổ
      P(this.torsoPivot, G.tor(0.08, 0.012, 18), line, 0, 0.3, 0.16, 0, 0, 0, { outline: false }); P(this.torsoPivot, G.tor(0.08, 0.012, 18), line, 0, 0.35, -0.17, 0, 0, 0, { outline: false }); // ấn xoáy bụng + lưng
      for (const s of [-1, 1]) P(this.headC, G.cone(0.06, 0.22, 6), id === 'fox2' ? '#ffd23a' : '#ff8a3a', s * 0.17, 0.33, -0.02, 0, 0, -s * 0.45); // hai "sừng" tóc dựng
      if (id === 'fox3') for (let i = 0; i < 8; i++) P(this.torsoPivot, G.sph(0.07, 10, 8), '#c8a0ff', Math.sin(i) * 0.3, 0.7 + (i % 3) * 0.08, Math.cos(i) * 0.25 - 0.05, 0, 0, 0, { outline: false, opacity: 0.6 }); // khói tím Baryon
    } else if (id === 'gear2') { // da ửng hồng, bốc hơi
      for (const o of meshes(this.body)) if (o.material.color.getHexString() === hx(skin)) paint(o, '#f08a7c');
    } else if (id === 'gear3') { // nắm đấm và cẳng tay khổng lồ
      const HK = '#4a1a30'; // nắm đấm haki tím đen khổng lồ (theo bản thiết kế)
      for (const a of arms) { P(a.hand, G.sph(0.27, 18, 14), HK, 0, -0.06, 0.03).scale.set(1, 1.05, 1.1); for (let i = 0; i < 4; i++) P(a.hand, G.sph(0.085, 10, 8), HK, (i - 1.5) * 0.12, -0.2, 0.22); P(a.el, G.cap(0.12, 0.14), HK, 0, -0.14, 0); P(a.hand, G.box(0.3, 0.012, 0.012), '#2a0e1c', 0, -0.14, 0.27); }
    } else if (id === 'gear4') { // Boundman: tay + chân haki đen, hoa văn lửa đỏ, hình xăm ngực
      for (const lg of [this.LL, this.LR]) for (const o of [...meshes(lg.hip), ...meshes(lg.knee)]) if (o.material.color.getHexString() === hx(skin)) paint(o, '#241216');
      for (const sd of [-1, 1]) { P(this.torsoPivot, G.tor(0.05, 0.012, 12), '#241216', sd * 0.05, 0.56, 0.13, 0, 0, 0, { outline: false }); P(this.torsoPivot, G.box(0.1, 0.014, 0.01), '#241216', sd * 0.07, 0.5, 0.15, 0, 0, sd * 0.5, { outline: false }); }
      for (const a of arms) { for (const o of meshes(a.sh)) paint(o, '#241216'); P(a.hand, G.sph(0.17, 16, 12), '#241216', 0, -0.02, 0.02); for (let i = 0; i < 3; i++) P(a.el, G.tor(0.075 + i * 0.006, 0.014, 14), '#c81e28', 0, -0.06 - i * 0.08, 0, Math.PI / 2 + (i % 2 ? 0.3 : -0.3), 0, 0, { outline: false, emissive: '#701018' }); }
      for (const s of [-1, 1]) { P(this.torsoPivot, G.sph(0.13, 16, 12), '#241216', s * 0.17, 0.55, 0.0).scale.set(1.2, 0.85, 0.9); for (let i = 0; i < 3; i++) P(this.torsoPivot, G.box(0.09, 0.016, 0.01), '#241216', s * (0.05 + i * 0.035), 0.6 - i * 0.05, 0.142, 0, 0, s * (0.4 + i * 0.25), { outline: false }); } // hình xăm lửa đen trên ngực
    } else if (id === 'gear5') { // Nika: toàn thân trắng, khăn mây lượn quanh vai
      const headSet = new Set(); this.headC.traverse((o) => headSet.add(o)); // giữ nguyên mũ rơm, đầu
      const vv = new THREE.Vector3(); this.group.updateMatrixWorld(true);
      for (const o of meshes(this.body)) if (!headSet.has(o) && o.material.color.getHexString() !== hx(skin) && this.group.worldToLocal(o.getWorldPosition(vv)).y > 0.14) paint(o, o.material.color.getHexString() === 'ffcc33' ? '#b79ae0' : '#f6f6f2'); // khăn thắt lưng tím
      for (let i = 0; i < 16; i++) { const a = (i / 15) * Math.PI * 1.7 + Math.PI * 0.65; P(this.torsoPivot, G.sph(0.09 + (i % 3) * 0.025, 12, 9), '#ffffff', Math.sin(a) * 0.46, 0.66 + Math.sin(i * 1.3) * 0.07, Math.cos(a) * 0.34 - 0.04, 0, 0, 0, { outline: false, emissive: '#9a9aa8' }); }
    }
  }

  // xích gông tay: rủ thẳng xuống theo trọng lực rồi kéo lê dưới đất; đung đưa khi chạy; khi quật thì vung thẳng ra ngoài
  updateChains(speed) {
    const C_ = this.chains; if (!C_) return;
    const A = this.atk, spin = A && A.kind === 'chainspin' ? Math.sin(Math.min(1, A.t / A.dur) * Math.PI) : 0;
    this.group.updateMatrixWorld(true);
    const v = this.cv || (this.cv = new THREE.Vector3()), step = 0.1;
    C_.forEach((c, side) => {
      c.arm.hand.getWorldPosition(v); this.group.worldToLocal(v);
      const hx = v.x, hy = v.y, hz = v.z, out = Math.hypot(hx, hz) || 1, ox = hx / out, oz = hz / out;
      let x = hx, y = hy, z = hz;
      c.links.forEach((l, i) => {
        const sway = Math.sin(this.time * 6 + i * 0.45 + side * 2) * 0.012 * (0.4 + speed * 2);
        let dx, dy, dz;
        if (spin > 0.05) { dx = ox * spin; dz = oz * spin; dy = -(1 - spin) - 0.04; } // vung ngang
        else if (y > 0.07) { dx = sway * 2 + (side ? 0.02 : -0.02); dy = -1; dz = -speed * 0.75; }   // đang rủ xuống
        else { dx = (side ? 0.28 : -0.28) + sway * 5; dy = 0; dz = -1; }                               // lê trên đất ra sau
        const n = Math.hypot(dx, dy, dz) || 1, len = spin > 0.05 ? step * (1 + spin * 0.9) : step;
        x += (dx / n) * len; y = Math.max(0.045, y + (dy / n) * len); z += (dz / n) * len;
        l.position.set(x, y, z); l.rotation.set(y <= 0.07 ? Math.PI / 2 : 0, i % 2 ? Math.PI / 2 : 0, 0);
        l.scale.setScalar(spin > 0.05 ? 1.35 : 1); l.visible = !this.dead || y < 0.2;
      });
    });
  }

  // áo choàng: tấm vải nhiều đốt, phấp phới liên tục; chạy / bay thì tung ra sau
  updateCape(dt, speed) {
    const c = this.cape, g = c.mesh.geometry, p = g.attributes.position, base = c.base;
    c.lift += (((this.hover ? 0.75 : 0) + Math.min(1, speed) * 0.65) - c.lift) * Math.min(1, dt * 6);
    const t0 = this.time * (6 + c.lift * 5);
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], u = -y / c.h; // u: 0 ở vai → 1 ở gấu áo
      const wave = Math.sin(t0 - u * 5.5 + x * 5) * (0.035 + c.lift * 0.075) * u;
      p.setXYZ(i, x * (1 + u * (0.3 + c.lift * 0.25)) + Math.sin(t0 * 0.6 - u * 3) * 0.02 * u, y * (1 - c.lift * 0.3 * u), -u * (0.1 + c.lift * 0.8) + wave);
    }
    p.needsUpdate = true; g.computeVertexNormals();
  }

  equip(wkey) {
    const W = S.WEAPONS[wkey];
    if (this.wobj && this.wobj.parent) this.wobj.parent.remove(this.wobj);
    this.wkey = wkey; this.W = W;
    this.wobj = buildWeapon((this.wlook && this.wlook[wkey]) || wkey); // wlook: dạng biến hình đổi hình vũ khí (Ichigo Bankai)
    (W.hand === 'L' ? this.L : this.R).hand.add(this.wobj);
    if (this.wobj2 && this.wobj2.parent) this.wobj2.parent.remove(this.wobj2);
    this.wobj2 = W.dual ? buildWeapon(W.dual2 || wkey) : null; // song đao: tay trái cầm thanh thứ hai
    if (this.wobj2) this.L.hand.add(this.wobj2);
    if (this.hideW) for (const w of [this.wobj, this.wobj2]) if (w) w.traverse((o) => { if (o.isMesh) o.material = HIDE_MAT; }); // dạng quỷ: lưỡi cưa mọc sẵn trên tay
    this.idleVec = IDLE_BY[wkey] || IDLE;
  }
  setSlot(i, instant) {
    if (i === this.slot) return;
    this.slot = i;
    if (instant) this.equip(this.profile.weapons[i]);
    else { this.swapT = 0.36; this.swapTo = this.profile.weapons[i]; this.atk = null; }
  }

  // mv: 'air' đang nhảy · 'dash' vừa lướt. Tay không / găng võ thì đánh theo liên hoàn đấm – đấm – đá – đá xoay
  playAttack(wkey, mv) {
    const key = wkey || this.wkey, W = S.WEAPONS[key];
    if (wkey && wkey !== this.wkey) { this.swapT = 0; this.swapTo = null; this.equip(wkey); }
    const brawl = (key === 'fist' || W.glove) && !this.handBlade; // handBlade: Black Goku hoá tay thành lưỡi dao → đòn chém
    let kind = this.handBlade ? 'slash' : W.anim;
    if (W.type === 'melee') {
      if (mv === 'air') kind = brawl ? 'jumpkick' : 'jumpslash';
      else if (mv === 'dash') kind = brawl ? 'dashpunch' : 'dashslash';
      else if (brawl && this.qinOn) { this.combo = this.time - (this.comboAt || 0) < 1.1 ? (this.combo || 0) + 1 : 0; this.comboAt = this.time; kind = this.combo % 2 ? 'palmL' : 'palmR'; } // Tần Thủy Hoàng (Thiên Nhãn): đòn thường là chưởng
      else if (brawl) { // liên hoàn: thẳng phải – thẳng trái – móc hàm – đá tống (chân: đá tống – đá cao – đá tống – đá hất)
        this.combo = this.time - (this.comboAt || 0) < 1.1 ? (this.combo || 0) + 1 : 0; this.comboAt = this.time;
        kind = (key === 'blackleg' || key === 'goldboot' ? ['kick', 'highkick', 'kick', 'risekick'] : key === 'shackles' ? ['punchR', 'punchL', 'punchR', 'uppercut'] : ['punchR', 'punchL', 'punchR', 'punchL', 'uppercut', 'kick'])[this.combo % (key === 'blackleg' || key === 'goldboot' || key === 'shackles' ? 4 : 6)];
      } else if (COMBO[kind]) { // combo vũ khí cận chiến: mỗi nhịp một đường chém khác nhau, nhịp cuối mạnh nhất
        this.combo = this.time - (this.comboAt || 0) < 1.1 ? (this.combo || 0) + 1 : 0; this.comboAt = this.time;
        const ch = COMBO[kind]; kind = ch[this.combo % ch.length];
      }
    }
    this.atk = { kind, t: 0, dur: W.dur };
    return W.dur * W.hit;
  }
  // động tác không gắn với vũ khí (vd. chưởng Kamehameha)
  playAnim(kind, dur) { this.atk = { kind, t: 0, dur }; }
  // đổi nét mặt (vd. Saitama nghiêm túc): key = mục trong FACE_STYLE / FACE_PAINT, null = mặt thường
  setExpr(key) {
    if (!this.face || (this.expr || null) === key) return;
    this.expr = key;
    this.face.material.map = faceTexture(key ? { ...this.hairP, outfit: key } : this.hairP);
    this.face.material.needsUpdate = true;
  }
  // Kokushibou (phím R): cởi áo / mặc lại áo – robe: các mảnh áo, bareG: thân trần
  setBare(on) {
    if (!this.robe) return;
    this.bare = on;
    for (const g of this.robe) g.visible = !on;
    for (const g of this.bareG) g.visible = on;
  }
  // Levi thức tỉnh: mắt đổi đỏ và phát sáng
  setRage(on, col) {
    col = col || '#ff1414';
    if (!this.face || (!!this.rage === on && (!on || this.rageCol === col))) return;
    this.rage = on; this.rageCol = col;
    this.face.material.map = faceTexture(on ? { ...this.hairP, eye: col } : this.hairP);
    this.face.material.needsUpdate = true;
    if (!this.eyeGlow) {
      this.eyeGlow = new THREE.Group();
      for (const s of [-1, 1]) for (const [r, o] of [[0.022, 1], [0.045, 0.4]]) {
        const m = new THREE.Mesh(new THREE.CircleGeometry(r, 14), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.scale.y = 0.6; m.position.set(s * 0.1, 0.005, 0.292); m.rotation.y = s * 0.34; m.renderOrder = 3; this.eyeGlow.add(m);
      }
      this.face.parent.add(this.eyeGlow);
    }
    if (on) this.eyeGlow.children.forEach((m) => m.material.color.set(col));
    this.eyeGlow.visible = on;
  }
  get attacking() { return !!this.atk; }
  hurt() { this.hurtT = 0.3; }
  stun(sec) { this.stunT = sec; }
  die() { this.dead = true; this.deadT = 0; this.atk = null; }
  revive() { this.dead = false; this.deadT = 0; this.lean.rotation.x = 0; this.lean.position.y = 0; }
  worldPos(v) { return this.group.getWorldPosition(v); }

  update(dt, c) {
    this.time += dt;
    const T = this.tgt, cur = this.cur;
    const sp = this.cloud ? 0 : Math.min(1.3, c.speed || 0), grounded = this.cloud || c.grounded !== false; // đứng trên mây Cân Đẩu: không chạy, không tư thế rơi
    if (sp > 0.05) this.phase += dt * (5 + sp * 6);
    this.hurtT = Math.max(0, this.hurtT - dt); this.stunT = Math.max(0, this.stunT - dt);
    if (this.swapT > 0) { this.swapT -= dt; if (this.swapT <= 0.18 && this.swapTo) { this.equip(this.swapTo); this.swapTo = null; } }
    this.dashT = c.dash ? 1 : 0;
    const blocking = !!c.blocking && !this.dead;
    this.blockT += ((blocking ? 1 : 0) - this.blockT) * Math.min(1, dt * 14);

    let [arx, arz, are, ty, tx, lz, alx, alz, ale] = this.idleOv || this.idleVec; // idleOv: thế đứng riêng của trang phục (Cyberskeleton)
    let lrz = 0, llz = 0, lrx = 0, lrk = 0, llx = 0, llk = 0, hx = 0, by = Math.sin(this.time * 2.2) * 0.012;
    const ph = this.phase;
    if (grounded && sp > 0.05) {
      lrx = -Math.sin(ph) * 0.85 * sp; llx = Math.sin(ph) * 0.85 * sp;
      lrk = Math.max(0, Math.cos(ph)) * 1.0 * sp; llk = Math.max(0, -Math.cos(ph)) * 1.0 * sp;
      arx += Math.sin(ph) * 0.35 * sp; alx -= Math.sin(ph) * 0.6 * sp;
      are -= 0.3 * sp; ale -= 0.5 * sp;
      by += Math.abs(Math.cos(ph)) * 0.05 * sp; tx += 0.12 * sp;
    }
    this.flyT = (this.flyT || 0) + (((this.hover && !this.atk && !this.dead) ? Math.min(1, sp) : 0) - (this.flyT || 0)) * Math.min(1, dt * 5);
    if (this.hover) { // bay: đứng yên thì lơ lửng chân duỗi, dang nhẹ tay; lao đi thì nghiêng người ra trước, tay phải vươn thẳng
      const f = this.flyT;
      lrx = 0.14 * (1 - f) + 0.08 * f; llx = 0.04 * (1 - f) + 0.16 * f; lrk = 0.12 * (1 - f) + 0.05 * f; llk = 0.3 * (1 - f) + 0.35 * f;
      arz += 0.25 * (1 - f); alz += 0.25 * (1 - f);
      arx += (-2.85 - arx) * f; arz += (0.05 - arz) * f; are += (0 - are) * f;
      alx += (0.25 - alx) * f; alz += (0.18 - alz) * f; ale += (-0.15 - ale) * f;
      tx *= 1 - f; hx -= 0.9 * f; by += Math.sin(this.time * 4) * 0.03 * (1 - f * 0.6);
    }
    else if (!grounded) { lrx = -0.6; lrk = 0.9; llx = 0.3; llk = 0.6; arx -= 0.5; alx -= 0.7; by += 0.03; }
    if (c.ride) {
      by = 0; tx = 0.08;
      if (c.ride === 'car') { lrx = llx = -1.45; lrk = llk = 0.25; } else if (c.ride === 'chair') { lrx = llx = -1.5; lrk = llk = 1.45; } else { lrx = llx = -1.3; lrk = llk = 1.25; }
      if (c.ride === 'chair') { tx = 0.02; if (!this.atk) { const w = Math.sin(this.time * 6) * 0.35 * Math.min(1, c.wheel || 0); arx = alx = -0.15 + w; are = ale = -0.55; arz = alz = 0.32; } } // xe lăn: hai tay đẩy bánh
      else if (!this.atk) { arx = alx = -0.95; are = ale = -0.45; arz = alz = 0.12; }
    }
    if (c.dash && !c.ride) { tx = 0.55; lrx = -1.0; llx = 0.9; lrk = 0.2; llk = 0.3; arx = 0.8; alx = 0.8; are = -0.3; ale = -0.3; }
    if (this.blockT > 0.05 && this.noShield) { // nhân vật nguyên tác: không dùng khiên – hai tay bắt chéo che trước mặt
      const b = this.blockT, G2 = Fighter.GUARD;
      alx += (G2[0] - alx) * b; alz += (G2[1] - alz) * b; ale += (G2[2] - ale) * b;
      arx += (G2[0] - arx) * b; arz += (G2[1] - arz) * b; are += (G2[2] - are) * b;
      tx += 0.14 * b; by -= 0.1 * b; hx += 0.12 * b;
      if (sp < 0.05) { lrx += -0.35 * b; lrk += 0.55 * b; llx += 0.3 * b; llk += 0.45 * b; }
    } else if (this.blockT > 0.05) {
      const b = this.blockT;
      alx += (-1.5 - alx) * b; alz += (-0.35 - alz) * b; ale += (-0.05 - ale) * b;
      arx += (-0.7 - arx) * b; are += (-1.5 - are) * b;
      tx += 0.1 * b; by -= 0.08 * b;
      if (sp < 0.05) { lrx += -0.3 * b; lrk += 0.5 * b; llx += 0.25 * b; llk += 0.4 * b; }
    }
    if (this.atk) {
      const A = this.atk; A.t += dt;
      const pr = Math.min(1, A.t / A.dur);
      [arx, arz, are, ty, tx, lz, alx, alz, ale] = kf(KEYS[A.kind === 'spin3' ? 'chainspin' : A.kind] || KEYS.slash, pr);
      if (A.kind === 'roarup') hx = -0.8 * Math.sin(Math.min(1, pr / 0.25) * Math.PI / 2) * (pr > 0.85 ? (1 - pr) / 0.15 : 1); // ngửa mặt lên trời mà gầm
      if (sp < 0.05 && !c.ride) { lrx = -0.35 * Math.min(1, lz * 2 + 0.2); llx = 0.3; lrk = 0.2; llk = 0.2; }
      by -= 0.03;
      if (A.kind === 'spinkick') { lrx = -1.35; lrk = 0.05; llx = 0.1; llk = 0.25; }
      else if (A.kind === 'tablekick') { if (pr > 0.07 && pr < 0.93) { lrx = -1.4; llx = 1.35; lrk = 0.05; llk = 0.1; } else { lrx = llx = -0.7; lrk = llk = 1.2; } }
      else if (A.kind === 'odmspin') { lrx = -0.7; lrk = 1.3; llx = 0.2; llk = 1.0; }
      else if (A.kind === 'chainspin' || A.kind === 'spin3') { lrx = -0.5; lrk = 0.8; llx = 0.45; llk = 0.7; by -= 0.14; }
      else if (A.kind === 'risekick') { if (pr < 0.3) { lrx = 0.5; lrk = 1.4; } else { lrx = -2.35; lrk = 0.05; llx = 0.25; llk = 0.2; by += 0.1; } }
      else if (A.kind === 'jumpkick') { lrx = pr < 0.35 ? -0.6 : -1.5; lrk = pr < 0.35 ? 1.6 : 0.05; llx = 0.35; llk = 1.7; }
      else if (A.kind === 'dashpunch' || A.kind === 'dashslash' || A.kind === 'sawblitz') { lrx = -0.9; lrk = 0.9; llx = 0.85; llk = 0.35; by -= 0.14; }
      else if (A.kind === 'jumpslash') { lrx = -0.7; lrk = 1.4; llx = -0.2; llk = 1.2; }
      else if (A.kind === 'upslash') { if (pr < 0.4) { lrx = -0.75; lrk = 1.2; llx = 0.35; llk = 0.9; by -= 0.18; } else { lrx = -0.25; lrk = 0.2; llx = 0.3; llk = 0.25; by += 0.04; } }
      // chân khi ra đòn: bước dồn trọng tâm theo cú đấm, co gối rồi tống thẳng khi đá
      const wind = pr < 0.32, held = pr < 0.74;
      if (A.kind === 'kick') {
        if (wind) { lrx = -1.15; lrk = 2.0; llx = 0.1; llk = 0.3; }
        else if (held) { lrx = -1.72; lrk = 0; llx = 0.38; llk = 0.2; by -= 0.04; }
        else { lrx = -0.7; lrk = 1.0; llx = 0.15; llk = 0.25; }
      } else if (A.kind === 'highkick') {
        if (wind) { lrx = -1.3; lrk = 2.1; llx = 0.1; llk = 0.3; }
        else if (held) { lrx = -2.45; lrk = 0; llx = 0.35; llk = 0.1; }
        else { lrx = -1.0; lrk = 1.1; llx = 0.15; llk = 0.25; }
      } else if (sp < 0.6 && !c.ride && (A.kind === 'punchR' || A.kind === 'punchL')) {
        const s = A.kind === 'punchR' ? 1 : -1;
        const front = wind ? [0.3, 0.45] : held ? [0.62, 0.2] : [0.2, 0.25], lead = wind ? [-0.3, 0.45] : held ? [-0.75, 0.75] : [-0.3, 0.35];
        [lrx, lrk] = s > 0 ? front : lead; [llx, llk] = s > 0 ? lead : front; by -= wind ? 0.04 : held ? 0.11 : 0.04;
      } else if (sp < 0.6 && !c.ride && A.kind === 'uppercut') {
        if (wind) { lrx = llx = -0.65; lrk = llk = 1.25; by -= 0.24; }
        else if (held) { lrx = 0.15; lrk = 0.05; llx = -0.35; llk = 0.2; by += 0.13; }
      }
      if (A.kind === 'omegahold' || A.kind === 'apebeam' || A.kind === 'omegafire') { lrx = -0.35; lrk = 0.55; llx = 0.15; llk = 0.45; lrz = -0.3; llz = 0.3; by -= 0.08; }
      if (A.kind === 'kamecharge') { lrx = -0.5; lrk = 0.9; llx = -0.4; llk = 0.8; lrz = -0.36; llz = 0.36; by -= 0.13; } // thế tấn: dạng chân, khuỵu gối
      else if (A.kind === 'kamefire' && pr < 0.85) { lrx = -0.75; lrk = 0.95; llx = 0.5; llk = 0.2; lrz = -0.22; llz = 0.22; by -= 0.12; }
      if (A.kind === 'stomp') { // co chân khi bay, duỗi chân đạp xuống, rồi khuỵu gối tiếp đất
        if (pr < 0.4) { lrx = -1.2; lrk = 1.7; llx = -0.5; llk = 1.5; }
        else if (pr < 0.66) { lrx = -1.15; lrk = 0.05; llx = 0.35; llk = 1.6; }
        else { lrx = -0.95; lrk = 1.35; llx = 0.15; llk = 1.25; by -= 0.22; }
      }
      if (A.t >= A.dur) this.atk = null;
    }
    if (this.swapT > 0) { arx = -1.3; are = -1.3; arz = 0.4; }
    if (this.hurtT > 0) { tx -= 0.5 * (this.hurtT / 0.3); hx -= 0.3 * (this.hurtT / 0.3); }
    if (this.stunT > 0) { tx = 0.35; hx = 0.45; arx = 0.1; are = -0.2; alx = 0.1; ale = -0.2; ty = Math.sin(this.time * 3) * 0.25; }
    if (this.dead) { arx = -0.2; arz = 1.0; are = -0.3; alx = -0.3; alz = 1.0; ale = -0.2; lrx = -0.1; llx = -0.2; lrk = 0; llk = 0; tx = 0; ty = 0; }
    else if (this.holdL && this.stunT <= 0 && this.blockT < 0.05 && !c.ride) [alx, alz, ale] = this.holdL; // tay trái luôn giữ vật sát người (Yasuo: vỏ kiếm)
    const dragOn = !!this.dragR && !this.atk && !this.dead && this.stunT <= 0 && this.blockT < 0.05 && !c.ride && grounded; // Tryndamere: buông tay kéo lê kiếm
    if (dragOn) { arx = 0.3; arz = 0.25; are = -0.12; }

    // lao người theo đòn đánh: lùi nhẹ khi lấy đà, chồm mạnh tới lúc chạm
    { const A = this.atk, reach = A && !this.dead ? { punchR: 0.34, punchL: 0.3, uppercut: 0.24, kick: 0.2, highkick: 0.14 }[A.kind] || 0 : 0;
      let z = 0; if (reach) { const pr = Math.min(1, A.t / A.dur); z = pr < 0.3 ? -0.3 * reach * (pr / 0.3) : pr < 0.46 ? reach * (-0.3 + 1.3 * ((pr - 0.3) / 0.16)) : pr < 0.72 ? reach : reach * (1 - (pr - 0.72) / 0.28); }
      this.lean.position.z = z; }
    this.lean.rotation.y = !this.atk || this.dead ? 0 : this.atk.kind === 'gunspin' ? this.atk.t * 10 : this.atk.kind === 'odmspin' ? Math.min(1, this.atk.t / this.atk.dur) * Math.PI * 40 : this.atk.kind === 'tablekick' ? Math.min(1, this.atk.t / this.atk.dur) * Math.PI * 12 : this.atk.kind === 'spinkick' || this.atk.kind === 'chainspin' ? Math.min(1, this.atk.t / this.atk.dur) * Math.PI * 2 : this.atk.kind === 'spin3' ? Math.min(1, this.atk.t / this.atk.dur) * Math.PI * 6 : 0; // xoay trọn vòng (Levi: 10 vòng)
    if (this.atk && this.atk.kind === 'flip' && !this.dead) { // lộn ngược người trên không: xoay trọn một vòng quanh hông
      const u = Math.min(1, this.atk.t / this.atk.dur), e = u < 0.15 ? 0 : u > 0.85 ? 1 : (u - 0.15) / 0.7, ang = -e * Math.PI * 2;
      this.lean.rotation.x = ang; this.lean.position.y = 1.0 - Math.cos(ang) * 1.0 + Math.sin(Math.PI * e) * 0.5; this.flipOn = true;
    } else if (this.atk && this.atk.kind === 'tablekick' && !this.dead) { // trồng chuối: lật ngược, hai tay chạm đất
      const u = Math.min(1, this.atk.t / this.atk.dur), e = Math.min(1, u / 0.1, (1 - u) / 0.1), ang = -Math.PI * e * e * (3 - 2 * e);
      this.lean.rotation.x = ang; this.lean.position.y = (1 - Math.cos(ang)) * 1.1; this.flipOn = true;
    } else if (this.flipOn) { this.flipOn = false; this.lean.rotation.x = 0; this.lean.position.y = 0; }
    Object.assign(T, { arx, arz, are, ty, tx, lz, alx, alz, ale, lrx, lrk, llx, llk, hx, by, lrz, llz });
    const k = Math.min(1, dt * (this.atk ? 48 : 15)); // ra đòn: bám khung hình sát hơn cho dứt khoát
    for (const n of this.names) cur[n] += (T[n] - cur[n]) * k;
    if (this.chains) this.updateChains(sp);
    if (this.cape) this.updateCape(dt, sp);

    this.R.sh.rotation.set(cur.arx, 0, -cur.arz); this.R.el.rotation.x = cur.are;
    if (this.dragR && this.wobj) { this.dragK = (this.dragK || 0) + ((dragOn ? 1 : 0) - (this.dragK || 0)) * Math.min(1, dt * 10); this.wobj.rotation.x = this.dragK * 2.1; }
    this.L.sh.rotation.set(cur.alx, 0, cur.alz); this.L.el.rotation.x = cur.ale;
    if (this.upright) {
      const A = this.atk, sip = A && A.kind === 'drink' ? Math.max(0, Math.sin(Math.min(1, A.t / A.dur) * Math.PI)) : 0;
      this.upright.quaternion.copy(this.L.sh.quaternion).multiply(this.L.el.quaternion).invert(); this.upright.rotateX(-sip * 1.1);
      this.upright.visible = !this.shield.visible;
    }
    this.LR.hip.rotation.x = cur.lrx; this.LR.knee.rotation.x = cur.lrk; this.LR.hip.rotation.z = cur.lrz; this.LR.knee.rotation.z = -cur.lrz; // lrz/llz: dạng chân, cẳng chân vẫn thẳng đứng
    this.LL.hip.rotation.x = cur.llx; this.LL.knee.rotation.x = cur.llk; this.LL.hip.rotation.z = cur.llz; this.LL.knee.rotation.z = -cur.llz;
    if (this.stillPose) { // thế đứng yên riêng (Jiren khoanh tay): xoay đủ 3 trục vai, khuỷu; pha vào khi không đi, không ra đòn
      const still = sp < 0.05 && grounded && !c.ride && !this.atk && !this.dead && this.stunT <= 0 && this.blockT < 0.05 && this.swapT <= 0;
      this.stillK = (this.stillK || 0) + ((still ? 1 : 0) - (this.stillK || 0)) * Math.min(1, dt * (still ? 8 : 30));
      for (const [a, q] of [[this.R, this.stillPose.R], [this.L, this.stillPose.L]]) {
        const k = this.stillK, s = a.sh.rotation, e = a.el.rotation;
        s.set(s.x + (q[0] - s.x) * k, q[1] * k, s.z + (q[2] - s.z) * k); e.set(e.x + (q[3] - e.x) * k, 0, q[4] * k);
      }
    }
    this.torsoPivot.rotation.set(cur.tx, cur.ty, 0);
    this.head.rotation.set(cur.hx, -cur.ty * 0.5, 0);
    this.body.position.y = this.bodyY + cur.by;
    this.body.position.z = cur.lz * 0.45;
    this.body.rotation.x = (this.flyT || 0) * 1.25 + (this.flipX || 0); // bay: thân ngả gần nằm ngang theo hướng lao · flipX: lộn người (Gojo C)

    // khiên + vũ khí tay trái (cung) ẩn khi đỡ
    this.shield.visible = this.blockT > 0.2 && !this.noShield;
    if (this.W && this.W.hand === 'L' && this.wobj && this.wkey !== 'capshield') this.wobj.visible = this.blockT < 0.2; // khiên Đội trưởng Mỹ: đỡ đòn vẫn cầm khiên
    this.stars.visible = this.stunT > 0; if (this.stars.visible) this.stars.rotation.y += dt * 4;
    this.ring.visible = !this.dead;

    if (this.heroAura) { this.heroAura.visible = !this.dead; this.heroAura.rotation.y += dt; this.heroAura.scale.setScalar(1 + Math.sin(this.time * 4) * 0.06); }
    if (this.aura && this.aura.visible) { // hào quang bốc lên
      this.aura.visible = !this.dead;
      this.aura.children.forEach((m, i) => { const u = this.time * (6 + i * 2.3), [sx, sy] = m.userData.s; m.scale.set(sx * (1 + Math.sin(u) * 0.07), sy * (1 + Math.sin(u * 1.7 + i) * 0.12), sx * (1 + Math.cos(u) * 0.07)); m.rotation.y += dt * (i % 2 ? -3 : 3); m.material.opacity = [0.13, 0.11, 0.08][i] * (0.7 + Math.sin(u * 2.3) * 0.3) * (this.slim ? 0.65 : 1); });
    }
    if (this.stones) { // Găng tay Vô Cực: 6 viên đá nhấp nháy, sáng rực khi tụ lực
      this.stoneBoost = Math.max(0, (this.stoneBoost || 0) - dt * 0.5);
      const bst = this.stoneBoost > 0 ? Math.min(1, this.stoneBoost * 1.5) : 0;
      this.stones.forEach((s, i) => { const u = this.time * (3 + i * 0.7) + i, k = 1 + Math.sin(u) * 0.12 + bst * (1.6 + Math.sin(u * 5) * 0.4); s.halo.scale.setScalar(k); s.halo.material.opacity = 0.28 + Math.sin(u) * 0.08 + bst * 0.5; s.st.scale.setScalar(1 + bst * 0.5); });
    }
    if (this.arms2) { // Ác Quỷ Cưa Máy: hai tay dưới vung theo tay trên cùng bên, trễ nhịp, dang rộng hơn
      const q = Math.min(1, dt * 13);
      for (const b of this.arms2) {
        const A = b.a.sh.rotation, tx = A.x * 0.85 + 0.12 + Math.sin(this.time * 2.1 + b.s) * 0.05, tz = b.s * (Math.abs(A.z) * 0.6 + 0.72), te = b.a.el.rotation.x * 0.8 - 0.25;
        b.sh.rotation.x += (tx - b.sh.rotation.x) * q; b.sh.rotation.z += (tz - b.sh.rotation.z) * q; b.el.rotation.x += (te - b.el.rotation.x) * q;
      }
    }
    if (this.sways) for (const w of this.sways) { const u = this.time * (2.2 + sp * 3) + w.ph; w.g.rotation.x = Math.sin(u) * w.amp - (w.amp > 0.15 ? sp * 0.15 : 0); w.g.rotation.y = Math.cos(u * 0.8) * w.amp; }
    if (this.skelRig) { // Cyberskeleton: giáp cánh tay bung ra lúc biến hình, đung đưa theo tay và nhịp thở
      this.rigT = Math.min(1, (this.rigT || 0) + dt / 0.45);
      const u = this.rigT - 1, open = 1 + 2.2 * u * u * u + 1.2 * u * u; // vọt quá đà rồi về 1
      for (const r of this.skelRig) {
        r.g.scale.setScalar(Math.max(0.05, open));
        r.g.rotation.x = Math.max(-0.6, Math.min(0.35, (r.a.sh.rotation.x - 0.02) * 0.28));
        r.g.rotation.z = r.s * (Math.sin(this.time * 1.8) * 0.015 + (1 - this.rigT) * 0.9);
      }
    }
    if (this.mech) { // cơ giáp: xoè cánh khi bay, mở hộp tên lửa, lõi sáng dần khi tụ đại pháo
      const m = this.mech, k = Math.min(1, dt * 8);
      m.wingT += ((this.hover ? 1 : 0) - m.wingT) * k;
      for (const w of m.wings) { w.g.rotation.z = w.s * (-1.35 + m.wingT * 1.7); w.g.scale.setScalar(0.65 + m.wingT * 0.55); w.g.visible = m.wingT > 0.06; } // gập hẳn thì giấu cánh
      for (const f of m.flames) { f.visible = m.wingT > 0.5 && !this.dead; f.scale.y = 0.8 + Math.random() * 0.5; }
      m.podT = Math.max(0, m.podT - dt);
      for (const l of m.lids) l.rotation.x += ((m.podT > 0 ? -1.9 : 0) - l.rotation.x) * Math.min(1, dt * 14);
      const a = this.atk && this.atk.kind === 'corebeam' && !this.dead ? this.atk : null;
      m.glow.visible = !!a;
      if (a) m.glow.scale.setScalar(0.4 + Math.min(1, a.t / (a.dur * 0.47)) * 2 + Math.sin(this.time * 40) * 0.12);
    }
    // ngã khi chết
    if (this.dead) {
      this.deadT += dt;
      const u = Math.min(1, this.deadT / 0.45);
      this.lean.rotation.x += ((-1.5 * u) - this.lean.rotation.x) * Math.min(1, dt * 12);
      this.lean.position.y += ((0.18 * u) - this.lean.position.y) * Math.min(1, dt * 12);
    }
  }
}

