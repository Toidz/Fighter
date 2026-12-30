/* Anime Brawl 3D – server (Node.js, không cần cài thêm thư viện nào)
   - Phục vụ file tĩnh trong ./public
   - WebSocket tự cài đặt (RFC 6455) tại /ws
   - Server quyết định sát thương, đạn, khiên, cái chết (mỗi người 1 mạng), có bot.
   Chạy:  node server.js   (mặc định cổng 3000, đổi bằng PORT=8080 node server.js) */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const S = require('./public/shared.js');
const mapOf = (room) => S.genMap(room.mapKey || room.map); // map zombie: mỗi lần mở cổng là một biến thể khác
// chế độ dev (npm run dev = node --watch … server.js --dev): sửa file là server tự khởi động lại, trình duyệt tự tải lại trang
const DEV = process.argv.includes('--dev');

const PORT = parseInt(process.env.PORT || '3000', 10);
const PUB = path.join(__dirname, 'public');
const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

/* ------------------------------------------------------------------ HTTP */
const httpServer = http.createServer((req, res) => {
  let url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/') url = '/index.html';
  const file = path.normalize(path.join(PUB, url));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    if (url === '/index.html') {
      // nếu có three.module.js đặt trong public/lib thì chạy offline, ngược lại dùng CDN
      const local = fs.existsSync(path.join(PUB, 'lib', 'three.module.js'));
      data = Buffer.from(data.toString().replace('__THREE_URL__', local ? '/lib/three.module.js' : THREE_CDN));
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

/* ------------------------------------------------------------ WebSocket */
class Conn {
  constructor(socket, onMsg, onClose) {
    this.socket = socket; this.onMsg = onMsg; this.onClose = onClose;
    this.buf = Buffer.alloc(0); this.frag = null; this.fragOp = 0; this.closed = false;
    socket.on('data', (d) => { this.buf = Buffer.concat([this.buf, d]); try { this.parse(); } catch (e) { this.close(); } });
    socket.on('close', () => this.end());
    socket.on('error', () => this.end());
  }
  end() { if (this.closed) return; this.closed = true; this.onClose(); }
  close() { try { this.socket.end(); this.socket.destroy(); } catch (e) {} this.end(); }
  parse() {
    for (;;) {
      const b = this.buf;
      if (b.length < 2) return;
      const fin = !!(b[0] & 0x80), op = b[0] & 0x0f, masked = !!(b[1] & 0x80);
      let len = b[1] & 0x7f, off = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
      if (len > (1 << 20)) return this.close();
      const ml = masked ? 4 : 0;
      if (b.length < off + ml + len) return;
      let payload = b.subarray(off + ml, off + ml + len);
      if (masked) {
        const mk = b.subarray(off, off + 4), out = Buffer.alloc(len);
        for (let i = 0; i < len; i++) out[i] = payload[i] ^ mk[i & 3];
        payload = out;
      }
      this.buf = b.subarray(off + ml + len);
      if (op === 0x8) return this.close();
      if (op === 0x9) { this.frame(0xA, payload); continue; }
      if (op === 0xA) continue;
      if (op === 0x1 || op === 0x2) {
        if (fin) this.onMsg(payload.toString('utf8'));
        else { this.fragOp = op; this.frag = [payload]; }
      } else if (op === 0x0 && this.frag) {
        this.frag.push(payload);
        if (fin) { const full = Buffer.concat(this.frag); this.frag = null; this.onMsg(full.toString('utf8')); }
      }
    }
  }
  frame(op, payload) {
    if (this.closed) return;
    const n = payload.length;
    let h;
    if (n < 126) { h = Buffer.alloc(2); h[1] = n; }
    else if (n < 65536) { h = Buffer.alloc(4); h[1] = 126; h.writeUInt16BE(n, 2); }
    else { h = Buffer.alloc(10); h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
    h[0] = 0x80 | op;
    this.socket.write(Buffer.concat([h, payload]));
  }
  send(str) {
    if (this.closed || this.socket.writableLength > 2e6) return;
    this.frame(0x1, Buffer.from(str));
  }
  ping() { this.frame(0x9, Buffer.alloc(0)); }
}

httpServer.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (req.url !== '/ws' || !key) return socket.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  socket.setKeepAlive(true, 30000);
  newPlayer(socket);
});


/* ------------------------------------------------------------- Game state */
const { C, WEAPONS, SKILLS, SPECIALS, STATS, VEHICLES, MODES, SAIYAN } = S;
const players = new Map();
const rooms = new Map();
let nextPid = 1;
const now = () => Date.now();
const r2 = (v) => Math.round(v * 100) / 100;
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a) => a[Math.floor(Math.random() * a.length)];

// vũ khí trong rương (vũ khí hiếm ra ít hơn)
const LOOT = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].noLoot);
const RARE = LOOT.filter((k) => WEAPONS[k].rare);
const lootW = (k) => (WEAPONS[k].rare ? 0.45 : 1);
function rollWeapon() {
  let r = Math.random() * LOOT.reduce((s, k) => s + lootW(k), 0);
  for (const k of LOOT) { r -= lootW(k); if (r <= 0) return k; }
  return LOOT[0];
}
const SKILL_KEYS = Object.keys(SKILLS);
const STAT_KEYS = Object.keys(STATS);
const VEH_KEYS = Object.keys(VEHICLES);
const FISTS = () => ['fist', 'fist'];

// ===== BOSS: mỗi map 1 boss (S.BOSS_BY_MAP). Máu / tấn công / phòng thủ = tổng chỉ số người chơi trong map × hệ số tương ứng
const BOSS = { power: 1.5, hpMul: 1.5, atkMul: 1.3, defMul: 1.5, hpPer: 320, dmgPer: 0.15, grace: 25000, sight: 18 }; // grace: sau thời gian này boss tự đi săn khắp bản đồ
// Tuyệt kỹ (ult): sát thương chuẩn = ULT.pct máu tối đa của người chơi (bỏ qua khiên đỡ, phòng thủ, giáp xe)
const ULT = { pct: 0.7, mobDmg: 60, cd: 24000, first: 15000 };
const BLEED = { dmg: 4 * C.DMGX, every: 1000 };
const WEAK_MUL = 0.6;
const Q_LIFESTEAL = 0.05; // nhân vật anime (có vũ khí đặc trưng): sát thương chiêu Q hút 5% thành máu
// skills: k = loại kỹ năng, cd = hồi chiêu (ms), min/max = khoảng cách tới mục tiêu để dùng, warn = thời gian cảnh báo (ms)
const BOSS_TYPES = {
  demon: { hp: 600, rad: 1.15, h: 3.8, speed: 4.2, melee: { dmg: 28, range: 3.9, arc: 150, knock: 11, at: 600, cd: 1400, w: 'demonhammer' },
    eff: { bleed: 5000 }, heal: 0.02, // gây chảy máu, hút máu
    skills: [
      { k: 'slam', id: 'ult', ult: 'Diệt Thế Chấn', max: 13, r: 11, knock: 20, warn: 1800, c: '#ff1a1a' },
      { k: 'slam', cd: 6500, max: 6, r: 6.5, dmg: 24, knock: 15, warn: 900, c: '#ff5a2a' },
      { k: 'meteor', cd: 10000, max: 24, r: 2.8, dmg: 26, knock: 8, warn: 1300, n: 7, c: '#ff7a2a' },
      { k: 'charge', cd: 8500, min: 7, max: 20, los: 1, dmg: 30, knock: 16, warn: 600, dur: 650, speed: 21, c: '#ff2a2a' },
    ] },
  firedragon: { hp: 650, rad: 2.0, h: 4.6, speed: 4.6, melee: { dmg: 30, range: 4.8, arc: 110, knock: 12, at: 380, cd: 1300, w: 'bite' },
    eff: { bleed: 5000, weak: 4000 }, // bỏng rát (chảy máu), giảm tấn công
    skills: [
      { k: 'meteor', id: 'ult', ult: 'Thiên Hỏa Diệt Thế', max: 28, r: 3.8, knock: 14, warn: 1900, n: 14, c: '#ff2a0a' },
      { k: 'breath', cd: 7000, max: 13, los: 1, len: 14, arc: 70, dmg: 34, knock: 9, warn: 800, c: '#ff6a1a' },   // phun lửa
      { k: 'dive', cd: 9000, min: 7, max: 26, r: 5.5, dmg: 36, knock: 16, warn: 1300, c: '#ff4a1a' },           // bay lên bổ nhào
      { k: 'meteor', cd: 11000, max: 28, r: 3.0, dmg: 26, knock: 8, warn: 1300, n: 8, c: '#ff5a1a' },           // mưa cầu lửa
    ] },
  icedragon: { hp: 650, rad: 2.0, h: 4.6, speed: 4.4, melee: { dmg: 28, range: 4.8, arc: 110, knock: 12, at: 380, cd: 1300, w: 'bite' },
    eff: { slow: 2500 }, // mọi đòn làm chậm; hơi thở và vòng băng còn đóng băng
    skills: [
      { k: 'slam', id: 'ult', ult: 'Kỷ Băng Hà', max: 14, r: 12, knock: 10, warn: 1900, c: '#bff4ff', ice: 1, freeze: 2000 },
      { k: 'breath', cd: 7000, max: 13, los: 1, len: 14, arc: 70, dmg: 28, knock: 8, warn: 800, c: '#8ae8ff', ice: 1, freeze: 1500 },  // hơi thở băng (làm chậm)
      { k: 'slam', cd: 8000, max: 8, r: 8, dmg: 24, knock: 14, warn: 1000, c: '#9af0ff', ice: 1 },                       // vòng băng giá (nhảy để né)
      { k: 'meteor', cd: 10000, max: 28, r: 2.6, dmg: 24, knock: 6, warn: 1200, n: 9, c: '#bff4ff', ice: 1 },           // mưa băng nhọn
    ] },
  warrior: { hp: 520, rad: 0.9, h: 3.2, speed: 5.6, melee: { dmg: 24, range: 3.0, arc: 120, knock: 10, at: 260, cd: 850, w: 'goldgauntlet' },
    eff: { weak: 4000, slow: 1500 }, // giảm tấn công, giảm tốc chạy
    skills: [
      { k: 'beam', id: 'ult', ult: 'Chưởng Tối Thượng', max: 36, los: 1, len: 44, width: 3.2, knock: 20, warn: 1700, c: '#fff27a' },
      { k: 'beam', cd: 8000, max: 32, los: 1, len: 34, width: 1.5, dmg: 40, knock: 14, warn: 1000, c: '#ffe14d' },  // chưởng năng lượng
      { k: 'blink', cd: 5500, min: 6, max: 28, dmg: 30, knock: 14, warn: 380 },                                     // dịch chuyển ra sau lưng đấm
      { k: 'kiblast', cd: 7000, max: 32, n: 5, dmg: 16, knock: 6 },                                                 // loạt cầu năng lượng
    ] },
  wukong: { hp: 560, rad: 0.9, h: 3.2, speed: 5.3, melee: { dmg: 26, range: 5.0, arc: 200, knock: 12, at: 440, cd: 1100, w: 'ruyi' },
    eff: { slow: 2500 }, heal: 0.02, // làm chậm, hồi máu
    skills: [
      { k: 'meteor', id: 'ult', ult: 'Định Hải Thần Châm', max: 28, r: 4.0, knock: 14, warn: 1800, n: 10, c: '#ffcc33', rod: 1 },
      { k: 'clones', cd: 15000, max: 26, n: 4 },                                                                   // phân thân
      { k: 'slam', cd: 7000, max: 8, r: 7.5, dmg: 26, knock: 16, warn: 800, c: '#ffcc33' },                         // gậy như ý quét vòng
      { k: 'charge', cd: 8000, min: 7, max: 22, los: 1, dmg: 28, knock: 15, warn: 500, dur: 600, speed: 24, c: '#fff4c0', cloud: 1 }, // cân đẩu vân
    ] },
  thuan: { hp: 560, rad: 0.85, h: 4.1, speed: 5.0, melee: { dmg: 24, range: 3.4, arc: 130, knock: 10, at: 390, cd: 1100, w: 'bosslaptop' },
    eff: {}, heal: 0.025, rangedDef: 0.5, // cứ đánh trúng người chơi là hồi máu; giảm 50% sát thương vũ khí tầm xa
    skills: [
      { k: 'glare', id: 'ult', ult: 'Ánh Nhìn Chết Người', pct: 0.5, max: 22, los: 1, len: 24, arc: 46, knock: 4, warn: 1800, c: '#ff1020' }, // mất 50% máu
      { k: 'blink', first: 10000, cd: 10000, min: 5, max: 90, dmg: 28, knock: 12, warn: 420 },                                            // dịch chuyển áp sát mỗi 10 giây
      { k: 'secretaries', first: 6000, cd: 20000, max: 60, n: 4 },                                                                       // gọi 4 cô thư ký
      { k: 'laptop', cd: 6000, max: 28, los: 1, n: 3, spread: 0.2, dmg: 26, knock: 10, warn: 550, c: '#7ad8ff' },                          // ném màn hình laptop
      { k: 'scream', cd: 12000, max: 10, r: 11, stun: 2200, dmg: 12, knock: 3, warn: 900, c: '#ffb020' },                                  // hét làm bất động
    ] },
};
// thư ký của Anh Thuận: máu / sức đánh / tốc chạy / phòng thủ = 1/4 sếp; ném bút, sách, bình nước
const SEC = { frac: 0.25, rad: 0.45, h: 1.9, range: 16, heal: 0.3, healAfter: 20000, kinds: ['pen', 'book', 'bottle', 'pen'],
  proj: {
    pen:    { k: 'sp', speed: 32, life: 0.7, grav: 0, r: 0.35, count: 1, spread: 0, aoe: 0, c: '#2a5aff', shape: 'pen', size: 1 },
    book:   { k: 'sp', speed: 18, life: 1.5, grav: 12, lob: 4, r: 0.5, count: 1, spread: 0, aoe: 1.6, c: '#c8302a', shape: 'book', size: 1 },
    bottle: { k: 'sp', speed: 17, life: 1.6, grav: 12, lob: 4.5, r: 0.45, count: 1, spread: 0, aoe: 2.2, c: '#7ad8ff', shape: 'waterbottle', size: 1 },
  } };
// vũ công của Tú Sena: 5 cô gái nhảy múa – vừa nhảy vừa tung tiền, lại gần thì tát
const DANCER = { frac: 0.12, rad: 0.45, h: 2.0, range: 14, slap: 2.2, slapStun: 650, spd: 0.92, atkK: 0.3, danceCd: 6500, danceDur: 2400,
  money: { k: 'sp', speed: 20, life: 0.9, grav: 0, r: 0.45, count: 3, spread: 0.16, aoe: 0, c: '#3ad860', shape: 'money', size: 1 } };
BOSS_TYPES.ksante = { hp: 620, rad: 0.95, h: 3.7, speed: 5.0, melee: { dmg: 24, range: 3.4, arc: 140, knock: 12, at: 360, cd: 1050, w: 'ntofo' },
  eff: {},
  // Khô máu: máu dưới 50% thì đập 2 khiên Ntofo xuống đất (sóng chấn hất văng), đá vỡ lộ ra 2 lưỡi đao vàng – gấp đôi sát thương tới cuối trận
  khomau: { at: 0.5, mult: 2, r: 7, dmg: 40, knock: 24, delay: 800 },
  skills: [
    { k: 'allout', first: 15000, cd: 32000, max: 40, dur: 10000, mult: 3, spd: 1.35, c: '#ff4a3a' },                                   // Tất tay: hoá sát thủ
    { k: 'pathmaker', cd: 10000, max: 13, los: 1, warn: 1000, dur: 380, speed: 24, dmg: 30, knock: 26, stun: 1500, dr: 0.6, c: '#3ae0c0' }, // gồng rồi đẩy văng + choáng
    { k: 'shielddash', cd: 7000, min: 3, max: 14, los: 1, warn: 150, dur: 300, speed: 26, dmg: 16, knock: 8, armor: 0.12, armorDur: 4000, c: '#ffd24a' }, // lướt tạo giáp
  ] };
// Kẻ Hủy Diệt Giấc Mơ (emiu): kiếm sĩ nhanh nhẹn – nhảy chém 2 nhát (hạ gục thì hồi chiêu ngay), xoay kiếm có giáp ảo, tàng hình, sát kiếm
BOSS_TYPES.emiu = { hp: 580, rad: 0.8, h: 4.3, speed: 5.4, melee: { dmg: 22, range: 3.8, arc: 160, knock: 8, at: 190, cd: 850, w: 'emsword' },
  eff: {},
  skills: [
    { k: 'deathmark', first: 4000, cd: 10000, max: 6, len: 6.5, arc: 130, warn: 450, dmg: 18, knock: 6, mark: 4000, c: '#c0103a' },          // sát kiếm: mất 10% máu tối đa mỗi giây
    { k: 'leapslash', first: 2500, cd: 9000, min: 4, max: 20, warn: 650, r: 3.4, dmg: 26, knock: 10, gap: 400, c: '#ff4a8a' },               // nhảy tới chém 2 nhát
    { k: 'bladespin', first: 9000, cd: 15000, max: 26, dur: 5000, spd: 1.6, armor: 0.1, r: 3.6, dmg: 9, knock: 5, every: 450, c: '#ff6aa8' }, // xoay tròn chém 5 giây
    { k: 'vanish', first: 14000, cd: 18000, max: 40, dur: 5000 },                                                                         // tàng hình 5 giây
  ] };
// Chủ Nhiệm AI (Phố Neon): robot chiến đấu – laser, dịch chuyển lượng tử, đàn drone bắn đạn, pháo quỹ đạo
BOSS_TYPES.aiboss = { hp: 600, rad: 0.95, h: 4.3, speed: 5.3, melee: { dmg: 26, range: 3.3, arc: 130, knock: 12, at: 280, cd: 900, w: 'fist' },
  eff: { slow: 1500 }, // đòn đánh làm chậm
  skills: [
    { k: 'beam', id: 'ult', ult: 'Quá Tải Hệ Thống', max: 38, los: 1, len: 46, width: 3.4, knock: 20, warn: 1800, c: '#3ae8ff' },
    { k: 'beam', cd: 7500, max: 32, los: 1, len: 34, width: 1.3, dmg: 40, knock: 12, warn: 900, c: '#ff3ac8' },        // tia laser
    { k: 'blink', cd: 7000, min: 6, max: 30, dmg: 32, knock: 14, warn: 380 },                                         // dịch chuyển ra sau lưng đấm
    { k: 'kiblast', cd: 6500, max: 32, n: 6, dmg: 15, knock: 5 },                                                     // drone bắn loạt đạn
    { k: 'meteor', cd: 11000, max: 28, r: 3.0, dmg: 28, knock: 8, warn: 1300, n: 8, c: '#3ae8ff' },                    // pháo quỹ đạo
  ] };
// Dị Chủng X (Trạm Không Gian): sinh vật ngoài hành tinh – phun axit, vồ bổ nhào, rít chói tai, húc
BOSS_TYPES.xeno = { hp: 640, rad: 1.0, h: 4.0, speed: 5.6, melee: { dmg: 28, range: 3.6, arc: 140, knock: 10, at: 260, cd: 900, w: 'fist' },
  eff: { bleed: 4000 }, // axit: bỏng rát
  skills: [
    { k: 'slam', id: 'ult', ult: 'Bão Axit', max: 14, r: 12, knock: 14, warn: 1900, c: '#9aff3a' },
    { k: 'breath', cd: 7000, max: 12, los: 1, len: 13, arc: 70, dmg: 30, knock: 8, warn: 800, c: '#9aff3a' },          // phun axit
    { k: 'dive', cd: 9000, min: 7, max: 26, r: 5, dmg: 34, knock: 14, warn: 1200, c: '#7ae83a' },                    // vồ bổ nhào
    { k: 'scream', cd: 13000, max: 10, r: 11, stun: 1800, dmg: 12, knock: 3, warn: 900, c: '#c8ff6a' },              // tiếng rít
    { k: 'charge', cd: 8500, min: 7, max: 22, los: 1, dmg: 30, knock: 16, warn: 600, dur: 650, speed: 22, c: '#5ac83a' }, // húc
  ] };
const MARK = { pct: 0.1 }; // sát kiếm: mỗi giây mất 10% máu tối đa
const DECOY = { hp: 60, rad: 0.45, h: 1.8, speed: 5.4, life: 6000, melee: { dmg: 0, range: 1.8, arc: 110, knock: 0 } }; // ảo ảnh quạ: không gây sát thương
const CLONE = { hp: 120, rad: 0.5, h: 2.2, speed: 5.6, life: 20000, melee: { dmg: 14, range: 2.6, arc: 130, knock: 6 } };
const BEAR = { hp: 260, rad: 0.85, h: 2.2, speed: 8.2, life: 12000, melee: { dmg: 30, range: 3.0, arc: 140, knock: 9 } }; // gấu xám của Kakashi
const TITAN = { hp: 100, rad: 1.4, h: 6, speed: 7.2, life: 22000, stop: 3.0, melee: { dmg: 32, range: 4.2, arc: 140, knock: 12 } }; // khổng lồ triệu hồi của Eren (chỉ số từng loại: S.GIANTS)
const BLACKDOG = { hp: 1, rad: 0.7, h: 1.2, speed: 13.5, life: 20000, melee: { dmg: 62, range: 2.2, arc: 120, knock: 3 } }; // thần khuyển đen của Dương Tiễn: 40% chỉ số chủ
const SOULW = { hp: 90, rad: 0.5, h: 1.9, speed: 9.2, life: 12000, melee: { dmg: 24, range: 2.1, arc: 120, knock: 5 } }; // chiến binh linh hồn của Hades
const FLESH = { hp: 1, rad: 0.45, h: 1.9, speed: 9.6, life: 6000, melee: { dmg: 12, range: 2.3, arc: 120, knock: 3 } }; // phân thân máu thịt của Muzan: 70% công kích của chủ
const SHADOW = { hp: 100, rad: 0.5, h: 2.2, speed: 9, life: 14000, melee: { dmg: 12, range: 2.4, arc: 120, knock: 2 } }; // lính bóng tối của Sung Jin-Woo (chỉ số riêng từng con trong m.cfg)
const MIXI = { hp: 80, rad: 0.45, h: 1.8, speed: 8.8, life: 20000, melee: { dmg: 14, range: 1.8, arc: 120, knock: 4 } }; // anh em của Độ Mixi
const KI = { k: 'kiball', speed: 34, life: 2.2, grav: 0, r: 0.6, count: 1, spread: 0, aoe: 2.2 };
const SLOW = { icestaff: 1500 }; // vũ khí làm chậm (ms)
const ZOMBIE = { count: 7, hp: 35, rad: 0.42, h: 1.8, speed: 4.7, life: 16000, melee: { dmg: 14, range: 1.6, arc: 110, knock: 3 } };
const FIREBALL = { k: 'fireball', speed: 30, life: 1.8, grav: 0, r: 0.6, count: 1, spread: 0, aoe: 3.4 };
const KAME = { len: 38, width: 1.8, dmg: 95, knock: 22, charge: 700 }; // Kamehameha (rương đỏ): mạnh hơn, to hơn

// Gojo Satoru: Vô Hạ Hạn, Thương (hút), Hách (đẩy), Hư Thức: Tử; tuyệt kỹ Vô Lượng Không Xứ; bị hạ lần đầu thì hồi sinh và bắn Tử
BOSS_TYPES.gojo = { atkMul: 0.8, hp: 600, rad: 0.85, h: 4.2, speed: 5.5, melee: { dmg: 24, range: 3.2, arc: 140, knock: 13, at: 200, cd: 780, w: 'infinityfist' },
  eff: {},
  revive: { hp: 0.5, delay: 1800, warn: 1600, pct: 0.7, width: 2.8, c: '#a04aff' }, // hồi sinh 50% máu, khoá 1 người bất kỳ, trúng mất 70% máu
  skills: [
    { k: 'domain', id: 'ult', ult: 'Vô Lượng Không Xứ', pct: 0.4, max: 15, r: 15, knock: 2, warn: 2000, stun: 3000, c: '#8a6aff' },
    { k: 'infinity', first: 7000, cd: 16000, max: 30, dur: 5000, dr: 0.85, r: 3.4, dmg: 6, knock: 18, every: 600, c: '#bfe8ff' },
    { k: 'blue', cd: 9000, max: 24, warn: 700, r: 7, ticks: 6, every: 220, dmg: 6, pull: 11, endR: 3.6, endDmg: 28, endKnock: 6, c: '#3a8aff' },
    { k: 'red', cd: 7000, max: 30, los: 1, warn: 600, dmg: 40, knock: 34, aoe: 4.5, c: '#ff2a3a' },
    { k: 'purple', first: 12000, cd: 15000, max: 40, warn: 1500, len: 44, width: 2.6, dmg: 60, knock: 22, c: '#a04aff' },
  ] };
// Thanos: Lướt chém (đại đao), Giáng quyền xuống đất 50 m (hất tung), Khiên bất bại; bị hạ lần đầu thì hồi sinh 50% máu rồi búng tay: toàn bản đồ mất 70% máu
BOSS_TYPES.thanos = { hp: 760, rad: 1.05, h: 5.2, speed: 5.0, melee: { dmg: 30, range: 4.0, arc: 150, knock: 16, at: 300, cd: 1000, w: 'thanosblade' },
  eff: {},
  revive: { hp: 0.5, delay: 2200, warn: 2600, pct: 0.7, snap: 1, c: '#ffd23a' }, // hồi sinh 50% máu, búng tay: mọi mục tiêu còn sống mất 70% máu
  skills: [
    { k: 'charge', id: 'tslash', first: 5000, cd: 9000, min: 6, max: 34, warn: 650, dur: 650, speed: 34, dmg: 44, knock: 22, slash: 1, slashR: 5.5, slashDmg: 60, c: '#a06ad8' },
    { k: 'groundpunch', first: 12000, cd: 24000, max: 60, warn: 2400, r: 50, dmg: 50, knock: 12, launch: 17, c: '#ffd23a' },
    { k: 'stoneshield', first: 9000, cd: 20000, dur: 5000, r: 3.6, c: '#ffd23a' },
    { k: 'blink', id: 'tblink', first: 7000, cd: 11000, min: 7, max: 40, warn: 380, dmg: 40, knock: 22, punch: 1, c: '#3a8aff' }, // Đá Không gian: dịch chuyển tới sau lưng mục tiêu rồi đấm
  ] };
// Pha 2 (sau hồi sinh): ném đại đao đi, chỉ dùng Găng tay Vô Cực – lướt đấm, bắn chưởng từ xa, giáng quyền, hồi 10% máu mỗi 10 giây
BOSS_TYPES.thanos.p2 = { melee: { dmg: 36, range: 3.8, arc: 150, knock: 20, at: 260, cd: 850, w: 'fist' },
  skills: [
    { k: 'charge', id: 'tpunch', first: 2500, cd: 7000, min: 6, max: 36, warn: 600, dur: 600, speed: 36, dmg: 50, knock: 24, punch: 1, slashR: 4.5, slashDmg: 75, c: '#ffd23a' },
    { k: 'beam', id: 'tbeam', first: 3500, cd: 6500, min: 8, max: 60, los: 1, len: 70, width: 2.2, dmg: 62, knock: 18, warn: 1100, c: '#c070ff' },
    { k: 'groundpunch', first: 7000, cd: 24000, max: 60, warn: 2400, r: 50, dmg: 50, knock: 12, launch: 17, c: '#ffd23a' },
    { k: 'blink', id: 'tblink', first: 5000, cd: 8000, min: 7, max: 45, warn: 340, dmg: 46, knock: 24, punch: 1, c: '#3a8aff' },
    { k: 'gauntletheal', first: 10000, cd: 10000, dur: 1400, heal: 0.1, c: '#6aff9a' } ] };
// Anh Bảy: sút bóng lửa xuyên bản đồ, bật nhảy hô "Siuuu" (choáng 5 giây), vô lê 3 bóng vàng, truy sát (x2 tốc chạy, mắt đỏ, sút gây choáng)
BOSS_TYPES.bay = { hp: 620, rad: 0.85, h: 4.4, speed: 5.4, melee: { dmg: 26, range: 3.2, arc: 120, knock: 18, at: 280, cd: 900, w: 'goldboot' },
  eff: {},
  skills: [
    { k: 'rage', first: 22000, cd: 40000, max: 400, dur: 20000, spd: 2, kickStun: 1500, kickMul: 1.6, c: '#ff2a2a' },
    { k: 'siu', first: 9000, cd: 14000, min: 4, max: 26, warn: 800, r: 5.5, dmg: 30, knock: 10, stun: 5000, c: '#ffd23a' },
    { k: 'firekick', first: 5000, cd: 11000, max: 160, warn: 900, len: 160, width: 1.8, dmg: 55, knock: 26, c: '#ff6a1a' },
    { k: 'volley', first: 3000, cd: 8000, max: 36, los: 1, warn: 650, n: 3, spread: 0.12, dmg: 24, knock: 10, aoe: 2.6, c: '#ffd23a' },
  ] };
// Tú Sena: Chan đê (dội xô nước – sóng cuốn trôi), Đánh DJ (bàn DJ + trang phục Krixi: choáng, mất 20% máu trong 20 m),
// Donate cho tao (kéo mọi mục tiêu trong 30 m vào tầm đánh, choáng, hút 10% máu hồi cho hắn), Một chày (dịch chuyển tới vung chày)
BOSS_TYPES.tusena = { hp: 640, rad: 0.85, h: 4.3, speed: 5.2, melee: { dmg: 28, range: 3.6, arc: 140, knock: 16, at: 430, cd: 1050, w: 'tuchay' },
  eff: {},
  skills: [
    { k: 'dancers', first: 11000, cd: 32000, max: 60, n: 5 },
    { k: 'djset', first: 16000, cd: 28000, max: 20, r: 20, warn: 1200, dur: 5000, every: 1000, pct: 0.04, mobDmg: 8, stun: 1100, c: '#ff3ac8' }, // DJ 5 giây: mỗi giây choáng 1,1 s + mất 4% máu tối đa (đủ 5 nhịp = 20%)
    { k: 'donate', first: 9000, cd: 17000, max: 30, r: 30, warn: 1700, pct: 0.1, mobDmg: 30, stun: 1500, c: '#ffd23a' },
    { k: 'motchay', first: 4000, cd: 9000, min: 5, max: 40, warn: 520, dmg: 60, knock: 26, stun: 900, c: '#ff8a3a' },
    { k: 'chande', first: 6000, cd: 10000, max: 26, los: 1, warn: 900, len: 26, width: 3.2, dmg: 36, knock: 10, carry: 12, slow: 2500, c: '#3ab8ff' },
  ] };
/* ------------------------------------------------ Bảng vinh danh: người chơi tiêu diệt boss (lưu ra file) */
const HALL_FILE = process.env.HALL_FILE || path.join(__dirname, 'data', 'hall.json');
let hall = { players: {}, records: {}, recent: [], total: 0 };
try {
  const d = JSON.parse(fs.readFileSync(HALL_FILE, 'utf8'));
  if (d && typeof d === 'object' && d.players) hall = Object.assign(hall, d);
} catch (e) { /* chưa có file: bắt đầu bảng trống */ }
let hallTimer = null;
function saveHall() {
  if (hallTimer) return;
  hallTimer = setTimeout(() => {
    hallTimer = null;
    const tmp = HALL_FILE + '.tmp';
    fs.mkdir(path.dirname(HALL_FILE), { recursive: true }, () => {
      fs.writeFile(tmp, JSON.stringify(hall), (err) => { if (err) return console.error('hall save', err.message); fs.rename(tmp, HALL_FILE, () => {}); });
    });
  }, 800);
}
const hallKey = (name) => String(name || '').trim().toLowerCase().slice(0, 32);
function hallEntry(name) {
  const k = hallKey(name);
  const e = hall.players[k] || (hall.players[k] = { name, kills: 0, assists: 0, dmg: 0, bosses: {}, first: Date.now(), last: 0 });
  e.name = name; // giữ cách viết mới nhất
  return e;
}
const hallScore = (e) => e.kills * 100 + e.assists * 25 + Math.floor(e.dmg / 500);
function hallRanked() {
  return Object.values(hall.players).sort((a, b) => b.kills - a.kills || hallScore(b) - hallScore(a) || a.first - b.first);
}
function hallInfo() {
  const list = hallRanked();
  return { t: 'hall', total: hall.total, players: list.length, recent: hall.recent.slice(0, 15), records: hall.records,
    top: list.slice(0, 50).map((e) => ({ name: e.name, kills: e.kills, assists: e.assists, dmg: Math.round(e.dmg), score: hallScore(e), bosses: e.bosses, last: e.last })) };
}
// Boss gục: người ra đòn kết liễu được ghi công (nếu là bot thì nhường cho người gây nhiều sát thương nhất), còn lại là hỗ trợ
function recordBossKill(room, m, by) {
  const humans = (id) => { const p = room.players.get(id); return p && !p.bot ? p : null; };
  const dmgBy = m.dmgBy || {};
  let killer = humans(by);
  if (!killer) {
    const best = Object.keys(dmgBy).map(Number).filter((id) => humans(id)).sort((a, b) => dmgBy[b] - dmgBy[a])[0];
    killer = best ? humans(best) : null;
  }
  if (!killer) return;
  const t = Date.now(), ms = Math.max(0, now() - (m.spawnAt || room.goAt || now()));
  const kname = killer.profile.name;
  const ke = hallEntry(kname);
  ke.kills++; ke.bosses[m.bt] = (ke.bosses[m.bt] || 0) + 1; ke.last = t; ke.dmg += dmgBy[killer.id] || 0;
  const assists = [];
  for (const id of Object.keys(dmgBy)) {
    const p = humans(Number(id));
    if (!p || p === killer || hallKey(p.profile.name) === hallKey(kname)) continue;
    const e = hallEntry(p.profile.name); e.assists++; e.dmg += dmgBy[id]; e.last = t;
    assists.push(p.profile.name);
  }
  hall.total++;
  const prev = hall.records[m.bt];
  const firstEver = !prev;
  const record = !prev || ms < prev.ms;
  if (record) hall.records[m.bt] = { name: kname, ms, at: t };
  hall.recent.unshift({ name: kname, bt: m.bt, map: room.map, ms, at: t, assists: assists.slice(0, 5) });
  hall.recent.length = Math.min(hall.recent.length, 30);
  saveHall();
  const rank = hallRanked().findIndex((e) => e === ke) + 1;
  // thông báo vinh danh tới MỌI người đang online (cả người đang ở sảnh)
  const s = JSON.stringify({ t: 'slay', name: kname, pid: killer.id, bt: m.bt, map: room.map, ms, rank, kills: ke.kills, assists, record: record ? 1 : 0, first: firstEver ? 1 : 0 });
  for (const p of players.values()) if (!p.bot && p.conn) p.conn.send(s);
}

function send(p, obj) { if (p.conn) p.conn.send(JSON.stringify(obj)); }
function bcast(room, obj, except) {
  const s = JSON.stringify(obj);
  for (const p of room.players.values()) if (!p.bot && p !== except) p.conn.send(s);
}

function freshState(p) {
  Object.assign(p, { bare: false, kaio: 0, gCd: 0, sunM: null, sunZ: null, muzanRegen: null, tojiZ: null, rikaUntil: 0, yutaDom: null, yutaQ: null, shArmy: null, sawSpin: null, devilRegen: null, csm: null, bankai: null, reiatsu: null, wbShield: null, zGuard: null, getoWard: null, gbRift: null, sukDom: null, zenUntil: 0, sandeUntil: 0, sandeDash: false, slowImmUntil: 0, slowK: 0, cyber: 0, cyberEmpUntil: 0, ifrit: null, ifritUntil: 0, skelZ: 0, pburst: 0, horse: false, poss: null, sense: null, aegis: null, wolfG: null, dr: 0, drUntil: 0, drTxt: '', rage: 0, rageOnUntil: 0, cCd: 0, wCd: 0, tCd: 0, stolen: null, syWin: 0, zCd: 0, spCd: 0, rCd: 0, spCh: 0, rCh: 0, hover: false, wchair: false, soul: null, blinkGap: 0, silenceUntil: 0, rootUntil: 0, buffUntil: 0, buff: null, critUntil: 0, undyUntil: 0, hlMark: null, hlZ: null, powUntil: 0, pow: 0, blindUntil: 0, counterUntil: 0, qinZUntil: 0, qinParry: 0, ammo: [0, 0], weakUntil: 0, slowUntil: 0, freezeUntil: 0, freezeImm: 0, bleedUntil: 0, bleedNext: 0, bleedBy: 0,
    markUntil: 0, skills: [null, null], skillCd: [0, 0], skNext: 0, godUntil: 0, invisUntil: 0, speedUntil: 0, vy: 0, veh: 0, beerCd: 0, st: { hp: 0, atk: 0, spd: 0, def: 0 }, maxHp: C.HP, form: 0, tfCd: 0, rad: 0, h: 0 });
}

/* ------------------------------------------------------------------ Đội */
const teamCount = (room) => (MODES[room.mode] || MODES.solo).teams;
function balanceTeam(room, p) {
  const n = teamCount(room);
  if (!n) { p.team = -1; return; }
  const cnt = Array(n).fill(0);
  for (const q of room.players.values()) if (q !== p && q.team >= 0 && q.team < n) cnt[q.team]++;
  p.team = cnt.indexOf(Math.min(...cnt));
}
function reassignTeams(room) {
  for (const p of room.players.values()) p.team = -1;
  for (const p of room.players.values()) balanceTeam(room, p);
}

function newPlayer(socket) {
  const p = {
    id: nextPid++, conn: null, bot: false, room: null, name: 'Chiến binh', profile: S.cleanProfile({}), team: -1,
    x: 0, y: 0, z: 0, yaw: 0, sp: 0, flags: 0, slot: 0, hp: C.HP, shield: C.SHIELD, alive: false,
    nextAtk: 0, stunUntil: 0, lastAtkAt: 0, shieldBroken: false,
  };
  freshState(p);
  p.conn = new Conn(socket, (txt) => {
    let m; try { m = JSON.parse(txt); } catch (e) { return; }
    if (m && typeof m.t === 'string') { try { handle(p, m); } catch (e) { console.error('handler error', e); } }
  }, () => { leaveRoom(p); players.delete(p.id); });
  players.set(p.id, p);
  send(p, { t: 'welcome', id: p.id, dev: DEV ? 1 : 0, boss: { cfg: BOSS, ult: ULT, types: BOSS_TYPES } });
  send(p, { t: 'rooms', list: roomList() });
}

function roomList() {
  return [...rooms.values()].filter((r) => !r.demo).map((r) => ({ id: r.id, name: r.name, map: r.map, mode: r.mode, max: r.max, n: r.players.size, state: r.state }));
}
function pushRoomList() {
  const s = JSON.stringify({ t: 'rooms', list: roomList() });
  for (const p of players.values()) if (!p.room && !p.bot) p.conn.send(s);
}
function roomInfo(r) {
  return { t: 'room', id: r.id, name: r.name, map: r.map, mode: r.mode, max: r.max, host: r.host, state: r.state,
    players: [...r.players.values()].map((p) => ({ id: p.id, name: p.profile.name, profile: p.profile, bot: p.bot, team: p.team, roll: p.roll || '', offer: p.offer || [], ready: p.bot || !!p.ready })) };
}
function pushRoom(r) {
  if (isRandom(r)) for (const p of r.players.values()) if (p.bot ? !p.roll : isPick3(r) && !(p.offer && p.offer.length)) rollChar(r, p);
  bcast(r, roomInfo(r)); pushRoomList();
}
/* ------------------------------------------------------------ Random anime */
const isAramMap = (id) => !!(S.MAPS[id] || {}).aram;
const isRandom = (r) => !!(S.MAPS[r.map] || {}).randomAnime && !r.demo;
const isPick3 = (r) => !!(S.MAPS[r.map] || {}).pick3;
function rollChar(room, p) {
  if (isPick3(room)) { // võ đài: bốc 3 nhân vật cho người chơi chọn 1 (tránh trùng người khác nếu đủ nhân vật)
    const mine = p.offer || [], used = new Set();
    for (const x of room.players.values()) if (x !== p) { if (x.roll) used.add(x.roll); for (const o of x.offer || []) used.add(o); }
    let pool = S.ARENA_POOL.filter((id) => !used.has(id) && !mine.includes(id));
    if (pool.length < 3) pool = S.ARENA_POOL.filter((id) => !mine.includes(id));
    if (pool.length < 3) pool = S.ARENA_POOL.slice();
    const pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    p.offer = pick; p.roll = p.bot ? pick[0] || '' : '';
    return;
  }
  const used = new Set([...room.players.values()].map((x) => x.roll));
  let pool = S.ANIME_POOL.filter((id) => !used.has(id)); // không trùng người khác
  if (!pool.length) pool = S.ANIME_POOL;
  p.roll = rand(pool);
}
// hồ sơ người chơi gửi lên: trang phục thường (không có chiêu Q/E) đã bị bỏ → đổi sang Tanjiro
function playerProfile(raw) {
  const pr = S.cleanProfile(raw);
  return S.NPC_LOOKS.has(pr.outfit) ? animeProfile(pr, 'waterblade') : pr;
}
function animeProfile(base, id) {
  const o = S.OUTFITS.find((x) => x.id === id);
  return S.cleanProfile({ name: base.name, skin: '#ffdcc2', acc: 'none', ...o.preset, outfit: id, weapons: FISTS() });
}
// mọi người chơi (không tính bot) đã sẵn sàng thì tự bắt đầu
function tryAutoStart(r) {
  if (!isRandom(r) || r.state !== 'lobby' || r.players.size < 2) return;
  const all = [...r.players.values()];
  if (all.some((x) => !x.bot && !(x.ready && x.roll))) return;
  if (teamCount(r) && new Set(all.map((x) => x.team)).size < 2) return;
  startGame(r);
}

function handle(p, m) {
  const r = p.room;
  switch (m.t) {
    case 'list': send(p, { t: 'rooms', list: roomList() }); break;
    case 'hall': send(p, hallInfo()); break;
    case 'create': {
      if (r) leaveRoom(p);
      const id = String(1000 + Math.floor(Math.random() * 9000));
      const room = {
        id, name: String(m.name || 'Phòng của ' + S.cleanProfile(m.profile).name).replace(/[<>&"']/g, '').slice(0, 24),
        map: S.MAPS[m.map] ? m.map : 'beach', mode: MODES[m.mode] ? m.mode : 'solo', max: clamp(parseInt(m.max, 10) || 6, 2, 12),
        host: p.id, state: 'lobby', players: new Map(), projs: [], actions: [], seq: 0, goAt: 0, resetAt: 0,
        mobs: new Map(), drops: new Map(), veh: new Map(), dseq: 0, pkseq: 10000,
      };
      if (isAramMap(room.map)) { room.mode = 'team2'; room.max = 10; }
      rooms.set(id, room);
      p.profile = playerProfile(m.profile);
      joinRoom(p, room);
      if (m.quick) { // chơi nhanh với bot
        const want = clamp(parseInt(m.bots, 10) || 3, 1, room.max - 1);
        for (let i = 0; i < want; i++) addBot(room);
        if (isRandom(room)) pushRoom(room); else startGame(room); // random anime: vào phòng chờ để bấm random
      }
      break;
    }
    case 'demo': { // xem demo chiêu thức ở màn chọn nhân vật: phòng riêng, chỉ có mình + 2 hình nhân đứng yên
      if (r) leaveRoom(p);
      p.profile = playerProfile(m.profile);
      const id = 'demo' + nextPid++;
      const room = { id, demo: true, name: 'Demo', map: 'beach', mode: 'solo', max: 3, host: p.id, state: 'lobby', players: new Map(), projs: [], actions: [], seq: 0, goAt: 0, resetAt: 0,
        mobs: new Map(), drops: new Map(), veh: new Map(), dseq: 0, pkseq: 10000 };
      rooms.set(id, room);
      p.room = room; p.team = -1; room.players.set(p.id, p);
      startDemo(room, p);
      break;
    }
    case 'bdemo': { // xem demo chiêu của boss: phòng riêng ở map của boss, mình bất tử + 2 hình nhân làm mục tiêu
      const bt = String(m.bt || ''); if (!BOSS_TYPES[bt]) break;
      if (r) leaveRoom(p);
      p.profile = playerProfile(m.profile);
      const id = 'bdemo' + nextPid++, mapId = Object.keys(S.BOSS_BY_MAP).find((k) => S.BOSS_BY_MAP[k] === bt) || 'beach';
      const room = { id, demo: true, bossDemo: bt, name: 'Demo boss', map: mapId, mode: 'solo', max: 3, host: p.id, state: 'lobby', players: new Map(), projs: [], actions: [], seq: 0, goAt: 0, resetAt: 0,
        mobs: new Map(), drops: new Map(), veh: new Map(), dseq: 0, pkseq: 10000 };
      rooms.set(id, room);
      p.room = room; p.team = -1; room.players.set(p.id, p);
      startBossDemo(room, p);
      if (Number.isFinite(m.i)) room.actions.push({ at: now() + 1400, fn: () => bossDemoCast(room, m.i | 0) });
      break;
    }
    case 'bdcast': // demo boss: bấm nút chiêu → boss tung chiêu vào hình nhân
      if (r && r.bossDemo) bossDemoCast(r, m.i | 0);
      break;
    case 'join': {
      const room = rooms.get(String(m.room));
      if (!room) return send(p, { t: 'err', msg: 'Không tìm thấy phòng.' });
      if (room.state !== 'lobby') return send(p, { t: 'err', msg: 'Phòng đang trong trận, hãy đợi ván sau.' });
      if (room.players.size >= room.max) return send(p, { t: 'err', msg: 'Phòng đã đầy.' });
      if (r) leaveRoom(p);
      p.profile = playerProfile(m.profile);
      joinRoom(p, room);
      break;
    }
    case 'leave': leaveRoom(p); send(p, { t: 'left' }); send(p, { t: 'rooms', list: roomList() }); break;
    case 'profile':
      p.profile = playerProfile(m.profile);
      if (r && r.state === 'lobby') pushRoom(r);
      break;
    case 'cfg':
      if (r && r.host === p.id && r.state === 'lobby') {
        if (S.MAPS[m.map] && m.map !== r.map) { r.map = m.map; for (const q of r.players.values()) { q.roll = ''; q.offer = null; q.ready = false; } }
        if (MODES[m.mode] && m.mode !== r.mode) { r.mode = m.mode; reassignTeams(r); }
        if (m.max) r.max = clamp(parseInt(m.max, 10) || r.max, Math.max(2, r.players.size), 12);
        if (isAramMap(r.map)) { if (r.mode !== 'team2') { r.mode = 'team2'; reassignTeams(r); } r.max = 10; } // ARAM: luôn 5 đấu 5
        pushRoom(r);
      }
      break;
    case 'team': // đổi đội trong phòng chờ (chủ phòng có thể đổi đội cho bot)
      if (r && r.state === 'lobby' && teamCount(r)) {
        const tg = m.id && r.host === p.id ? r.players.get(m.id) : p;
        if (tg && (tg === p || tg.bot)) { tg.team = (tg.team + 1) % teamCount(r); pushRoom(r); }
      }
      break;
    case 'roll': // random anime: bốc nhân vật (đã sẵn sàng thì khoá)
      if (r && r.state === 'lobby' && isRandom(r) && !p.ready) { rollChar(r, p); pushRoom(r); }
      break;
    case 'pick': // võ đài: chọn 1 trong 3 nhân vật được bốc
      if (r && r.state === 'lobby' && isPick3(r) && !p.ready && (p.offer || []).includes(m.id)) { p.roll = m.id; pushRoom(r); }
      break;
    case 'core': // ARAM: chọn 1 trong 3 lõi
      if (r && r.aram && r.state === 'playing') pickCore(r, p, m.i | 0);
      break;
    case 'ready':
      if (r && r.state === 'lobby' && isRandom(r) && p.roll) { p.ready = !p.ready; pushRoom(r); tryAutoStart(r); }
      break;
    case 'addbot':
      if (r && r.host === p.id && r.state === 'lobby' && r.players.size < r.max) { addBot(r); pushRoom(r); tryAutoStart(r); }
      break;
    case 'rmbot':
      if (r && r.host === p.id && r.state === 'lobby') {
        const b = [...r.players.values()].reverse().find((x) => x.bot);
        if (b) { r.players.delete(b.id); pushRoom(r); }
      }
      break;
    case 'start':
      if (r && r.host === p.id && r.state === 'lobby' && !isRandom(r)) {
        if (r.players.size < 2 && !(S.MAPS[r.map] || {}).zm) return send(p, { t: 'err', msg: 'Cần ít nhất 2 người chơi (có thể thêm bot).' });
        if (teamCount(r) && new Set([...r.players.values()].map((x) => x.team)).size < 2) return send(p, { t: 'err', msg: 'Chế độ đội cần ít nhất 2 đội có người.' });
        startGame(r);
      }
      break;
    case 'st': { // trạng thái di chuyển từ client
      if (!r || r.state !== 'playing' || !p.alive) return;
      const map = mapOf(r);
      const lim = map.half;
      p.x = clamp(+m.x || 0, -lim, lim); p.z = clamp(+m.z || 0, -lim, lim); p.y = clamp(+m.y || 0, 0, 25);
      p.yaw = +m.yaw || 0; p.sp = clamp(+m.sp || 0, 0, 4.5);
      let f = (m.f | 0) & 7;
      if (now() < p.stunUntil || p.shieldBroken) f &= ~C.F_BLOCK;
      if (p.veh) {
        f &= ~C.F_BLOCK;
        const v = r.veh.get(p.veh);
        if (v) { v.x = p.x; v.z = p.z; v.yaw = p.yaw; const V = VEHICLES[v.k]; if (V.ram && p.sp > 1.2) ramCheck(r, p, v, V); }
      }
      p.flags = f; p.slot = m.s === 1 ? 1 : 0;
      break;
    }
    case 'pickup': // phím E: nhặt vũ khí dưới đất hoặc mở rương vũ khí, cái nào gần hơn
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt) {
        const ch = nearestChest(r, p, 2.4, isSig(p) ? ['mythic'] : ['chest', 'mythic']);
        let dd = 2.6; for (const d of r.drops.values()) dd = Math.min(dd, Math.hypot(d.x - p.x, d.z - p.z));
        if (ch && ch.d <= dd) openChest(r, p, ch.pk); else pickupDrop(r, p, 2.6);
      }
      break;
    case 'mount':
      if (r && r.state === 'playing' && p.alive && !p.veh) {
        const v = r.veh.get(m.id | 0);
        if (v && !v.rider && Math.hypot(v.x - p.x, v.z - p.z) < 3.8) { v.rider = p.id; p.veh = v.id; bcast(r, { t: 'ride', id: p.id, v: v.id }); }
      }
      break;
    case 'dismount':
      if (r && p.veh) dismount(r, p);
      break;
    case 'skill': { // m.s: 0 = phím F, 1 = phím G
      const sl = m.s === 1 ? 1 : 0;
      if (r && r.state === 'playing' && p.alive && p.skills[sl] && now() >= r.goAt && now() >= p.freezeUntil - 150 && now() >= p.skillCd[sl] - 300) useSkill(r, p, m, sl);
      break;
    }
    case 'sp': { // chiêu của trang phục: phím E, hoặc phím R (m.r = 1) nếu trang phục có chiêu thứ hai
      const second = m.r === 1;
      const eqOk = !second && p.yaDashAt && now() - p.yaDashAt < ((SPECIALS[p.profile.outfit] || {}).eqWin || 0); // Yasuo: Q ngay sau E không cần chờ hồi chiêu
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt && (eqOk || (second && titanOn(p)) || (second && zedCanSwap(p)) || (p.stanceUntil > now() && ((SPECIALS[p.profile.outfit] || {}).r || {}).kind === 'stance' && second) || now() >= (second ? p.rCd : p.spCd) - 300) && now() >= p.stunUntil - 100 && now() >= p.freezeUntil - 150) useSpecial(r, p, Number.isFinite(m.y) ? m.y : p.yaw, second, m.tg, m);
      if (r && r.demo) { p.spCd = Math.min(p.spCd, now() + DEMO_CD); p.rCd = Math.min(p.rCd, now() + DEMO_CD); p.spCh = p.rCh = 0; } // demo: hồi chiêu nhanh
      break;
    }
    case 'tf': // T (ẩn): biến hình Saiyan – chỉ Võ sĩ cam và Hoàng tử Saiyan
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt && now() >= (p.tfCd || 0) - 300 && now() >= p.stunUntil - 100 && now() >= p.freezeUntil - 150) transform(r, p);
      break;
    case 'beer': // F: uống bia – giải choáng, đóng băng, làm chậm, thiêu đốt (chảy máu), giảm tấn công
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt && now() >= (p.beerCd || 0) - 300) {
        p.beerCd = now() + C.BEER_CD * 1000;
        p.stunUntil = 0; p.freezeUntil = 0; p.slowUntil = 0; p.bleedUntil = 0; p.markUntil = 0; p.weakUntil = 0; p.shieldBroken = false;
        bcast(r, { t: 'beer', id: p.id });
      }
      break;
    case 'bell': // Alistar phím X: đứng gõ chuông bò (biểu cảm)
      if (r && r.state === 'playing' && p.alive && p.profile && p.profile.outfit === 'alistar' && now() >= (p.bellAt || 0)) { p.bellAt = now() + 1500; bcast(r, { t: 'bell', id: p.id }); }
      break;
    case 'wchair': // Yasuo phím X: ngồi xe lăn (bật / tắt)
      if (r && r.state === 'playing' && p.alive && p.profile && p.profile.outfit === 'yasuo') { p.wchair = !p.wchair; bcast(r, { t: 'wch', id: p.id, on: p.wchair ? 1 : 0 }); }
      break;
    case 'bare': // Kokushibou phím R: cởi / mặc lại áo (chỉ đổi ngoại hình)
      if (r && r.state === 'playing' && p.alive && p.profile && p.profile.outfit === 'moonblade' && !(p.poss && p.poss.until > now()) && now() >= (p.bareAt || 0)) { p.bareAt = now() + 600; p.bare = !p.bare; bcast(r, { t: 'bare', id: p.id, on: p.bare ? 1 : 0 }); }
      break;
    case 'kaio': // Goku phím G: Kaioken
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt && now() >= (p.gCd || 0) - 300 && now() >= p.stunUntil - 100 && now() >= p.freezeUntil - 150) kaioken(r, p);
      break;
    case 'syw': // Sylas phím C: Đồ vương
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt && now() >= p.stunUntil - 100 && now() >= p.freezeUntil - 150) sylasKing(r, p, Number.isFinite(m.y) ? m.y : p.yaw);
      break;
    case 'syt': // Sylas phím T: cướp chiêu / tung chiêu đã cướp
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt && now() >= p.stunUntil - 100 && now() >= p.freezeUntil - 150) sylasSteal(r, p, Number.isFinite(m.y) ? m.y : p.yaw);
      break;
    case 'zcraft':
      if (r && r.zm && r.state === 'playing' && p.alive && now() >= r.goAt) Z.craft(r, p, String(m.k));
      break;
    case 'spc': // phím C: Độ Mixi gọi điện · Levi thức tỉnh
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt && ((now() >= p.stunUntil - 100 && now() >= p.freezeUntil - 150) || ((SPECIALS[p.profile.outfit] || {}).kc || {}).anyCc)) useC(r, p, m); // anyCc: chiêu giải khống chế dùng được cả khi đang bị choáng
      break;
    case 'possess': // Viego: bấm F ở xác kẻ vừa bị hạ để nhập vào nó
      if (r && r.state === 'playing' && p.alive) H.possess(r, p, m);
      break;
    case 'z': // chiêu phím Z (Goku Bản năng vô cực, Akaza La châm)
      if (r && r.state === 'playing' && p.alive && now() >= r.goAt) useZ(r, p, m);
      break;
    case 'chg': // bắt đầu giữ phím tụ cầu / tụ chưởng: server tự tính thời gian giữ (off: huỷ tụ)
      if (r && r.state === 'playing' && p.alive) { p.chgAt = m.off ? 0 : now(); bcast(r, { t: 'chg', id: p.id, ...(m.r ? { r: 1 } : {}), ...(m.off ? { off: 1 } : {}) }, p); }
      break;
    case 'atk':
      if (r && r.state === 'playing' && p.alive) doAttack(r, p, m.s === 1 ? 1 : 0, +m.y || p.yaw, typeof m.p === 'number' && Number.isFinite(m.p) ? clamp(m.p, -1.4, 1.4) : undefined, m.mv === 'air' || m.mv === 'dash' ? m.mv : undefined);
      break;
  }
}

function joinRoom(p, room) {
  p.room = room; p.team = -1; room.players.set(p.id, p); balanceTeam(room, p);
  send(p, { t: 'joined', room: room.id });
  pushRoom(room);
}

function leaveRoom(p) {
  const r = p.room; if (!r) return;
  if (p.veh) dismount(r, p);
  p.room = null;
  r.players.delete(p.id);
  if (r.state === 'playing' && p.alive) { p.alive = false; bcast(r, { t: 'dead', id: p.id, by: 0, w: '' }); dropAll(r, p); checkEnd(r); }
  p.profile.weapons = FISTS(); freshState(p);
  p.roll = ''; p.offer = null; p.ready = false; p.baseProfile = null;
  const humans = [...r.players.values()].filter((x) => !x.bot);
  if (!humans.length) { rooms.delete(r.id); pushRoomList(); return; }
  if (r.host === p.id) r.host = humans[0].id;
  pushRoom(r);
  tryAutoStart(r);
}

const BOT_NAMES = ['Sakura', 'Kenji', 'Mika', 'Ryu', 'Hana', 'Daichi', 'Yuki', 'Taro', 'Akira', 'Rin', 'Sora', 'Mai'];
const HAIR_COLORS = ['#2b2b3a', '#ff7fb0', '#6a8dff', '#f5d04c', '#e8e8f0', '#d34040', '#5fd08d', '#9a5cff'];
function addBot(room) {
  const used = new Set([...room.players.values()].map((x) => x.profile.name));
  const name = BOT_NAMES.find((n) => !used.has(n + ' (bot)')) || 'Bot';
  const b = {
    id: nextPid++, conn: null, bot: true, room, team: -1, profile: S.cleanProfile({
      name: name + ' (bot)', gender: Math.random() < 0.5 ? 'f' : 'm', outfit: rand(S.OUTFITS.filter((o) => o.series !== 'friends')).id, hair: rand(S.HAIRS).id,
      hairColor: rand(HAIR_COLORS), accent: rand(['#2f4a8a', '#a83a3a', '#2f8a5a', '#7a3aa8', '#2b2b3a', '#d08a2a']),
      eye: rand(['#3aa0ff', '#ff6a8a', '#3adf8a', '#ffd23a', '#b06aff']), acc: rand(S.ACCS).id, weapons: FISTS(),
    }),
    x: 0, y: 0, z: 0, yaw: 0, sp: 0, flags: 0, slot: 0, hp: C.HP, shield: C.SHIELD, alive: false, nextAtk: 0, stunUntil: 0,
    lastAtkAt: 0, shieldBroken: false, ai: { strafe: 1, strafeT: 0, react: 0, blockUntil: 0 },
  };
  freshState(b);
  room.players.set(b.id, b);
  balanceTeam(room, b);
}

function mobInfo(m) { return { id: m.id, tm: m.team, k: m.kind, bt: m.bt || '', sw: m.sw || '', o: m.owner || 0, x: r2(m.x), z: r2(m.z), hp: Math.ceil(m.hp), max: m.maxHp, km: m.khomau ? 1 : 0, atk: m.kind === 'boss' ? Math.round(m.atk) : undefined, def: m.kind === 'boss' ? Math.round(m.def || 0) : undefined }; }
const vehInfo = (v) => ({ id: v.id, k: v.k, x: r2(v.x), z: r2(v.z), yaw: r2(v.yaw), rider: v.rider });

function startGame(room) {
  room.aram = isAramMap(room.map);
  if (room.aram) aramTeams(room);
  room.state = 'playing'; room.projs = []; room.actions = []; room.seq = 0; room.goAt = now() + 3600; room.kda = new Map();
  room.mobs = new Map(); room.drops = new Map(); room.veh = new Map(); room.dseq = 0; room.pkseq = 10000; room.bossKiller = 0; room.lastSideMsg = 0;
  room.mapKey = ''; room.zm = null;
  const zm = !!(S.MAPS[room.map] || {}).zm;
  const n = zm ? 0 : teamCount(room);
  if (!n) for (const p of room.players.values()) p.team = -1;
  else for (const p of room.players.values()) if (!(p.team >= 0 && p.team < n)) balanceTeam(room, p);
  if (zm) Z.setup(room);
  const map = mapOf(room);
  const order = [...Array(map.spawns.length).keys()].sort(() => Math.random() - 0.5);
  const base = Math.floor(Math.random() * map.spawns.length);
  const teamIdx = {};
  let i = 0;
  const list = [];
  room.pk = map.pickups.filter((p) => zm || p.k !== 'hp').map((p) => ({ id: p.id, k: p.k, x: p.x, z: p.z, on: true, at: 0 }));
  room.hpGoal = room.aram || zm ? 0 : room.players.size * hpk(room).per; room.hpAt = room.goAt + hpk(room).every; refillHp(room, false); // ARAM: không có cục máu
  for (const p of room.players.values()) {
    if (isRandom(room)) { if (!p.roll) { rollChar(room, p); if (!p.roll && p.offer) p.roll = p.offer[0]; } p.baseProfile = p.profile; p.profile = animeProfile(p.profile, p.roll); }
    p.profile.weapons = FISTS(); freshState(p); // không chọn trang bị trước trận: bắt đầu tay không
    const sig = S.SIG_WEAPON[p.profile.outfit]; // nhân vật cosplay: vào trận đã cầm vũ khí đặc trưng ở ô 1
    if (sig && WEAPONS[sig]) { p.profile.weapons[0] = sig; p.ammo[0] = startAmmo(sig); }
    p.dmgMul = 1; p.maxHp = maxHpOf(p); // nhân vật nguyên tác: máu 17000, tấn công 100 (SIG_STATS)
    let sx, sz, sy;
    if (room.aram) { const sp = map.spawns[p.team * S.ARAM.size + ((teamIdx[p.team] = (teamIdx[p.team] || 0) + 1) - 1) % S.ARAM.size]; sx = sp[0]; sz = sp[1]; sy = sp[2]; p.coreN = 0; p.coreOpts = null; }
    else if (n) { // cả đội xuất phát cạnh nhau
      const sp = map.spawns[(base + Math.round(p.team * map.spawns.length / n)) % map.spawns.length];
      const j = teamIdx[p.team] = (teamIdx[p.team] || 0) + 1;
      const off = (j % 2 ? 1 : -1) * Math.ceil((j - 1) / 2) * 2.4;
      sy = sp[2]; sx = sp[0] + Math.cos(sy) * off; sz = sp[1] - Math.sin(sy) * off;
    } else { const sp = map.spawns[order[i++ % order.length]]; sx = sp[0]; sz = sp[1]; sy = sp[2]; }
    Object.assign(p, { x: sx, y: 0, z: sz, yaw: sy, sp: 0, flags: 0, slot: 0, hp: p.maxHp, shield: C.SHIELD, alive: true, nextAtk: 0, stunUntil: 0, shieldBroken: false });
    S.resolveCircles(map, p, C.PLAYER_R);
    list.push({ id: p.id, name: p.profile.name, profile: p.profile, bot: p.bot, team: p.team, x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), mh: p.maxHp });
  }
  if (map.boss) spawnBoss(room, map.boss[0], map.boss[1], room.players.size);
  if (room.aram) aramStart(room);
  if (zm) Z.start(room);
  let vid = 0;
  for (const [x, z, yaw] of map.vspots) { vid++; room.veh.set(vid, { id: vid, k: rand(VEH_KEYS), x, z, yaw, rider: 0, ramAt: {} }); }
  bcast(room, { t: 'start', map: room.map, mode: room.mode, players: list, countdown: 3,
    pk: room.pk.map((p) => ({ id: p.id, k: p.k, x: p.x, z: p.z })), mobs: [...room.mobs.values()].map(mobInfo), veh: [...room.veh.values()].map(vehInfo) });
  pushRoomList();
}

// Phòng demo: nhân vật đứng trước 2 hình nhân (bot đứng yên, không chết), không boss, không rương, không đếm ngược
const DEMO_CD = 1200;
function startDemo(room, p) {
  room.state = 'playing'; room.goAt = now() + 300; room.pk = [];
  const map = mapOf(room), [bx, bz] = map.boss || [0, 0], list = [];
  const place = (q, x, z, yaw, mh) => {
    Object.assign(q, { x, y: 0, z, yaw, sp: 0, flags: C.F_GROUND, slot: 0, hp: mh, maxHp: mh, shield: C.SHIELD, alive: true, nextAtk: 0, stunUntil: 0, shieldBroken: false, dmgMul: 1 });
    S.resolveCircles(map, q, C.PLAYER_R); q.home = { x: q.x, z: q.z };
    list.push({ id: q.id, name: q.profile.name, profile: q.profile, bot: q.bot, team: -1, x: r2(q.x), z: r2(q.z), yaw: r2(q.yaw), mh: q.maxHp });
  };
  p.profile.weapons = FISTS(); freshState(p);
  const sig = S.SIG_WEAPON[p.profile.outfit];
  if (sig && WEAPONS[sig]) { p.profile.weapons[0] = sig; p.ammo[0] = startAmmo(sig); }
  place(p, bx, bz + 9, Math.PI, maxHpOf(p));
  [[-2.2, 0.5, '#c8303a'], [3, -3.5, '#2f6ad0']].forEach(([ox, oz, ac]) => {
    const b = { id: nextPid++, conn: null, bot: true, dummy: true, room, team: -1, profile: S.cleanProfile({ name: '🎯 Hình nhân', gender: 'm', outfit: 'sailor', hair: 'short', hairColor: '#3a3a44', accent: ac, weapons: FISTS() }),
      nextAtk: 0, lastAtkAt: 0, ai: { strafe: 1, strafeT: 0, react: 0, blockUntil: 0 } };
    freshState(b); room.players.set(b.id, b);
    place(b, bx + ox, bz + oz, 0, 3000);
  });
  bcast(room, { t: 'start', map: room.map, mode: room.mode, players: list, countdown: 0, demo: 1, pk: [], mobs: [], veh: [] });
}
// Phòng demo boss: boss đứng yên không tự đánh, chỉ ra chiêu khi người xem bấm; hình nhân gần (đánh thường) và xa (chiêu tầm xa)
function startBossDemo(room, p) {
  room.state = 'playing'; room.goAt = now() + 300; room.pk = [];
  const map = mapOf(room), [bx, bz] = map.boss || [0, 0], T = BOSS_TYPES[room.bossDemo], list = [];
  let dir = 0, best = -1; // hướng thoáng nhất quanh boss
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, l = S.lineLen(map, bx, bz, a, 20); if (l > best) { best = l; dir = a; } }
  const at = (d, side = 0) => ({ x: bx + Math.sin(dir) * d + Math.cos(dir) * side, z: bz + Math.cos(dir) * d - Math.sin(dir) * side });
  const place = (q, pos, yaw, mh) => {
    Object.assign(q, { x: pos.x, y: 0, z: pos.z, yaw, sp: 0, flags: C.F_GROUND, slot: 0, hp: mh, maxHp: mh, shield: C.SHIELD, alive: true, nextAtk: 0, stunUntil: 0, shieldBroken: false, dmgMul: 1 });
    S.resolveCircles(map, q, C.PLAYER_R); q.home = { x: q.x, z: q.z };
    list.push({ id: q.id, name: q.profile.name, profile: q.profile, bot: q.bot, team: -1, x: r2(q.x), z: r2(q.z), yaw: r2(q.yaw), mh: q.maxHp });
  };
  p.profile.weapons = FISTS(); freshState(p);
  place(p, at(T.rad + 15, 2), dir + Math.PI, maxHpOf(p)); p.godUntil = Infinity;
  [[T.rad + 2.6, -0.6, '#c8303a'], [T.rad + 9, 1.2, '#2f6ad0']].forEach(([d, side, ac]) => {
    const b = { id: nextPid++, conn: null, bot: true, dummy: true, room, team: -1, profile: S.cleanProfile({ name: '🎯 Hình nhân', gender: 'm', outfit: 'sailor', hair: 'short', hairColor: '#3a3a44', accent: ac, weapons: FISTS() }),
      nextAtk: 0, lastAtkAt: 0, ai: { strafe: 1, strafeT: 0, react: 0, blockUntil: 0 } };
    freshState(b); room.players.set(b.id, b);
    place(b, at(d, side), dir + Math.PI, 5000);
  });
  spawnBoss(room, bx, bz, 1);
  const B = [...room.mobs.values()].find((o) => o.kind === 'boss');
  if (B) { B.demo = true; B.godUntil = Infinity; B.yaw = dir; for (const k in B.next) B.next[k] = Infinity; }
  bcast(room, { t: 'start', map: room.map, mode: room.mode, players: list, countdown: 0, demo: 2, bdemo: room.bossDemo, pk: [], mobs: [...room.mobs.values()].map(mobInfo), veh: [] });
}
// i = -1: đánh thường; i >= 0: kỹ năng thứ i của boss
function bossDemoCast(room, i) {
  const B = [...room.mobs.values()].find((o) => o.kind === 'boss' && o.alive); if (!B) return;
  const T = BOSS_TYPES[B.bt], t = now(), map = mapOf(room), wk = 'boss_' + B.bt;
  if (t < (B.demoNext || 0) || B.charge || B.dive) return;
  B.demoNext = t + 700; B.busyUntil = 0;
  const K = i >= 0 ? T.skills[i] : null;
  const ds = [...room.players.values()].filter((q) => q.dummy && q.alive).map((q) => ({ q, d: Math.hypot(q.x - B.x, q.z - B.z) })).sort((a, b) => a.d - b.d);
  if (!ds.length) return;
  let tg = ds[0].q; // đánh thường: hình nhân gần; kỹ năng: hình nhân nằm trong tầm của chiêu (ưu tiên cái xa)
  if (K) { const ok = ds.filter((o) => (!K.max || o.d <= K.max) && (!K.min || o.d >= K.min)); tg = (ok.length ? ok[ok.length - 1] : ds[ds.length - 1]).q; }
  const want = Math.atan2(tg.x - B.x, tg.z - B.z); B.yaw = want;
  if (!K) {
    const ME = T.melee; B.nextAtk = t + ME.cd; B.lastAtkAt = t;
    bcast(room, { t: 'matk', id: B.id, w: ME.w });
    room.actions.push({ at: t + ME.at, fn: () => { if (B.alive) meleeHit(room, B, B.yaw, ME, wk); } });
    return;
  }
  bossSkill(room, B, K, tg, want, t, map, wk);
}
function endGame(room, msg) {
  room.state = 'ended'; room.resetAt = now() + 7000;
  bcast(room, { t: 'end', ...msg });
  pushRoomList();
}
// Có boss: trận chỉ kết thúc khi boss bị hạ (người kết liễu / đội của họ thắng),
// hoặc khi mọi người chơi đều đã chết (boss thắng). Không có boss: người/đội sống sót cuối cùng thắng.
function checkEnd(room) {
  if (room.zm) return Z.checkEnd(room);
  if (room.state !== 'playing' || room.demo || room.aram) return; // ARAM: chỉ kết thúc khi trụ chính bị phá
  const alive = [...room.players.values()].filter((p) => p.alive);
  const boss = [...room.mobs.values()].find((m) => m.kind === 'boss');
  const sides = new Set(alive.map((p) => (p.team >= 0 ? 't' + p.team : 'p' + p.id)));
  // Có boss: phải hạ boss VÀ là người/đội sống sót cuối cùng mới thắng
  if (boss) {
    if (!alive.length) { endGame(room, { w: null, team: -1, bossWin: boss.alive ? 1 : 0 }); return; }
    if (sides.size > 1) return;
    if (boss.alive) { // chỉ còn 1 phe: nhắc đi hạ boss (gửi 1 lần)
      if (!room.lastSideMsg) { room.lastSideMsg = 1; bcast(room, { t: 'lastside' }); }
      return;
    }
    const w = alive[0];
    endGame(room, { w: { id: w.id, name: w.profile.name }, team: w.team >= 0 ? w.team : -1, boss: 1 });
    return;
  }
  if (sides.size <= 1) {
    room.state = 'ended'; room.resetAt = now() + 7000;
    const w = alive[0];
    bcast(room, { t: 'end', w: w ? { id: w.id, name: w.profile.name } : null, team: w && w.team >= 0 ? w.team : -1 });
    pushRoomList();
  }
}

/* ------------------------------------------------------------ ARAM */
const AR = S.ARAM;
// mỗi đội đúng 5 người: thiếu thì thêm bot, người thật giữ đội đã chọn nếu còn chỗ
function aramTeams(room) {
  while (room.players.size < AR.size * 2) addBot(room);
  const cnt = [0, 0], list = [...room.players.values()].sort((a, b) => (a.bot ? 1 : 0) - (b.bot ? 1 : 0));
  for (const p of list) { if (!(p.team === 0 || p.team === 1) || cnt[p.team] >= AR.size) p.team = cnt[0] <= cnt[1] ? 0 : 1; cnt[p.team]++; }
}
function aramStart(room) {
  room.towers = [];
  for (const team of [0, 1]) for (const T of AR.towers) {
    const z = AR.sideZ(team, T.z);
    const m = { id: nextPid++, mob: true, kind: 'tower', sw: T.tk, tk: T.tk, team, x: 0, y: 0, z, yaw: team ? Math.PI : 0, sp: 0, flags: 0, hp: T.hp, maxHp: T.hp,
      rad: 1.6, h: 7, alive: true, home: { x: 0, z }, nextAtk: room.goAt, kx: 0, kz: 0, lastHitAt: 0, lastAtkAt: 0, dmgMul: 1, tg: 0, force: 0, forceUntil: 0, rgAt: 0 };
    room.mobs.set(m.id, m); room.towers.push(m);
  }
  room.waveAt = room.goAt + 4000; room.altarAt = 0;
}
// trụ phía sau chỉ bị đánh khi trụ phía trước (cùng đội) đã đổ: phụ ngoài → phụ trong → chính
function towerGuarded(room, tw) {
  const i = AR.towers.findIndex((T) => T.tk === tw.tk);
  return i > 0 && room.towers.some((o) => o.team === tw.team && o.alive && o.tk === AR.towers[i - 1].tk);
}
const enemyOf = (tw, o) => o && o.alive && o.team !== tw.team && (o.team === 0 || o.team === 1);
const inTower = (tw, o) => Math.hypot(o.x - tw.x, o.z - tw.z) < AR.range + (o.rad || C.PLAYER_R);
function towerAggro(room, att, vic, t) {
  for (const tw of room.towers || []) if (tw.alive && tw.team === vic.team && inTower(tw, vic) && inTower(tw, att)) { tw.force = att.id; tw.forceUntil = t + 3000; }
}
function towerThink(room, tw, t) {
  tw.x = tw.home.x; tw.z = tw.home.z; tw.kx = tw.kz = 0; tw.y = 0; tw.stunUntil = 0;
  if (tw.tk === 'main' && tw.hp < tw.maxHp && t >= tw.rgAt) { // trụ chính: không bị đánh trong 1 giây vừa qua thì hồi 5% máu
    tw.rgAt = t + 1000;
    if (t - (tw.lastHitAt || 0) >= 1000) { tw.hp = Math.min(tw.maxHp, tw.hp + tw.maxHp * AR.mainRegen); bcast(room, { t: 'mrg', id: tw.id, hp: Math.ceil(tw.hp) }); }
  }
  if (t < tw.nextAtk) return;
  const ok = (o) => enemyOf(tw, o) && inTower(tw, o) && !invis(o, t) && o.kind !== 'tower';
  let tg = null;
  if (tw.forceUntil > t) { const f = room.players.get(tw.force); if (ok(f)) tg = f; }
  if (!tg) { const cur = room.players.get(tw.tg) || room.mobs.get(tw.tg); if (ok(cur)) tg = cur; }
  if (!tg) { // ưu tiên lính địch trong tầm; không có lính mới bắn tướng
    let bd = Infinity;
    for (const o of room.mobs.values()) if (o.kind === 'aminion' && ok(o)) { const d = Math.hypot(o.x - tw.x, o.z - tw.z); if (d < bd) { bd = d; tg = o; } }
    if (!tg) for (const o of room.players.values()) if (ok(o)) { const d = Math.hypot(o.x - tw.x, o.z - tw.z); if (d < bd) { bd = d; tg = o; } }
  }
  if (!tg) { tw.tg = 0; return; }
  tw.tg = tg.id; tw.nextAtk = t + AR.shotEvery; tw.yaw = Math.atan2(tg.x - tw.x, tg.z - tw.z);
  bcast(room, { t: 'twr', id: tw.id, tg: tg.id });
  room.actions.push({ at: t + 380, fn: () => {
    if (!tw.alive || !tg.alive) return;
    const dx = tg.x - tw.x, dz = tg.z - tw.z, d = Math.hypot(dx, dz) || 1;
    if (tg.mob) damage(room, tw, tg, tg.maxHp * 0.4, dx / d, dz / d, 2, 'tower', { tr: 1, noEff: 1 });
    else damage(room, tw, tg, 1, dx / d, dz / d, 2, 'tower', { pct: AR.shotPct, noEff: 1 }); // 20% máu tối đa của mục tiêu
  } });
}
function towerDown(room, tw, by) {
  bcast(room, { t: 'twdown', id: tw.id, team: tw.team, tk: tw.tk, by });
  if (tw.tk !== 'main' || room.state !== 'playing') return;
  const win = 1 - tw.team, w = room.players.get(by) && room.players.get(by).team === win ? room.players.get(by) : [...room.players.values()].find((p) => p.team === win);
  endGame(room, { w: w ? { id: w.id, name: w.profile.name } : null, team: win, aram: 1 });
}
// lính: đi dọc cầu về phía nhà đối phương, gặp địch (lính, tướng, trụ) trong 7 m thì đánh
const AMIN = { hp: 2400, dmg: 25, towerDmg: 60, speed: 3.4, range: 1.6, aggro: 7, cd: 1100 };
function spawnWave(room, t) {
  for (const team of [0, 1]) for (let i = 0; i < AR.waveN; i++) {
    const m = { id: nextPid++, mob: true, kind: 'aminion', team, x: (i - (AR.waveN - 1) / 2) * 2, y: 0, z: AR.sideZ(team, 41), yaw: team ? Math.PI : 0, sp: 0, flags: 0,
      hp: AMIN.hp, maxHp: AMIN.hp, rad: 0.45, h: 1.6, alive: true, nextAtk: t + 500, kx: 0, kz: 0, lastAtkAt: 0, dmgMul: 1 };
    room.mobs.set(m.id, m); bcast(room, { t: 'mob', ...mobInfo(m) });
  }
}
function minionThink(room, m, dt, t, map) {
  m.x += m.kx * dt; m.z += m.kz * dt; const e = Math.exp(-dt * 6); m.kx *= e; m.kz *= e;
  if (t < (m.stunUntil || 0)) { m.sp = 0; return; }
  let tg = null, bd = AMIN.aggro;
  for (const o of targets(room)) {
    if (!enemyOf(m, o) || invis(o, t) || (o.kind === 'tower' && towerGuarded(room, o))) continue;
    const d = Math.hypot(o.x - m.x, o.z - m.z) - (o.rad || 0); if (d < bd) { bd = d; tg = o; }
  }
  const dir = m.team === 0 ? 1 : -1;
  if (!tg) { m.yaw = dir > 0 ? 0 : Math.PI; m.x += -m.x * Math.min(1, dt * 0.3); m.z += dir * AMIN.speed * dt; m.sp = 1; return; }
  m.yaw = Math.atan2(tg.x - m.x, tg.z - m.z);
  if (bd > AMIN.range) { m.x += Math.sin(m.yaw) * AMIN.speed * dt; m.z += Math.cos(m.yaw) * AMIN.speed * dt; m.sp = 1; return; }
  m.sp = 0;
  if (t < m.nextAtk) return;
  m.nextAtk = t + AMIN.cd; m.lastAtkAt = t;
  bcast(room, { t: 'matk', id: m.id, w: 'fist' });
  room.actions.push({ at: t + 250, fn: () => { if (!m.alive || !tg.alive) return; const dx = tg.x - m.x, dz = tg.z - m.z, d = Math.hypot(dx, dz) || 1;
    if (d - (tg.rad || C.PLAYER_R) < AMIN.range + 0.8) damage(room, m, tg, tg.kind === 'tower' ? AMIN.towerDmg : AMIN.dmg, dx / d, dz / d, 1, 'aminion'); } });
}
function aramTick(room, t) {
  if (t >= room.waveAt) { room.waveAt = t + AR.wave; spawnWave(room, t); }
  if (t < room.altarAt) return;
  room.altarAt = t + 500;
  for (const p of room.players.values()) { // tế đàn: hồi máu đội nhà, thiêu đốt kẻ địch xông vào
    if (!p.alive || !(p.team === 0 || p.team === 1)) continue;
    for (const team of [0, 1]) {
      if (Math.hypot(p.x, p.z - AR.sideZ(team, AR.altarZ)) > AR.altarR) continue;
      if (team === p.team) { if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * AR.heal / 2); bcast(room, { t: 'rg', id: p.id, hp: Math.ceil(p.hp) }); } }
      else { const nx = room.towers.find((o) => o.team === team && o.tk === 'main'); if (nx) damage(room, nx, p, 1, 0, 0, 0, 'tower', { pct: AR.burn / 2, noEff: 1 }); }
    }
  }
}
function aramRespawn(room, p) {
  if (room.state !== 'playing' || p.room !== room || p.alive) return;
  const map = mapOf(room), sp = map.spawns[p.team * AR.size + Math.floor(Math.random() * AR.size)];
  p.form = 0; p.maxHp = maxHpOf(p);
  if (p.csm || p.bankai) { p.csm = p.bankai = null; p.buffUntil = 0; } // gục giữa lúc biến hình: hồi sinh ở dạng thường
  Object.assign(p, { x: sp[0], y: 0, z: sp[1], yaw: sp[2], vy: 0, sp: 0, flags: 0, hp: p.maxHp, shield: C.SHIELD, alive: true, nextAtk: 0, stunUntil: 0, shieldBroken: false,
    freezeUntil: 0, slowUntil: 0, bleedUntil: 0, bleedNext: 0, markUntil: 0, weakUntil: 0, silenceUntil: 0, rootUntil: 0, airUntil: 0, hangUntil: 0, zMark: null, muzanRegen: null, sunZ: null, sunM: null, hover: false, horse: false, poss: null, sense: null, aegis: null, wolfG: null, rage: 0, rageOnUntil: 0, godUntil: now() + 1500, qinZUntil: 0, qinParry: 0 });
  bcast(room, { t: 'respawn', id: p.id, x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw), hp: p.maxHp, mh: p.maxHp });
}
// lõi: 3 lựa chọn ngẫu nhiên (chỉ số +10%, khiên bất tử 10 giây, hoặc kỹ năng thần thoại vào ô R/T)
const CORE_STATS = ['atk', 'hp', 'spd', 'def', 'god'];
function offerCore(room, p) {
  const pool = CORE_STATS.filter((k) => !(k === 'spd' && p.st.spd >= STATS.spd.max - 1e-6));
  const sks = SKILL_KEYS.filter((k) => !p.skills.includes(k)).sort(() => Math.random() - 0.5).slice(0, 4).map((k) => 'sk:' + k);
  const opts = [...pool, ...sks].sort(() => Math.random() - 0.5).slice(0, 3);
  p.coreOpts = opts;
  if (p.bot) pickCore(room, p, Math.floor(Math.random() * opts.length));
  else send(p, { t: 'coreopt', opts });
}
function pickCore(room, p, i) {
  const k = p.coreOpts && p.coreOpts[i]; if (!k) return;
  p.coreOpts = null;
  if (k.startsWith('sk:')) { // kỹ năng thần thoại: ô trống trước, đủ 2 ô thì thay lần lượt
    let sl = p.skills.indexOf(null); if (sl < 0) { sl = p.skNext; p.skNext = 1 - p.skNext; }
    p.skills[sl] = k.slice(3); p.skillCd[sl] = 0;
    bcast(room, { t: 'skset', id: p.id, s: sl, k: p.skills[sl] });
  } else if (k === 'god') p.godUntil = Math.max(p.godUntil || 0, now() + 10000);
  else if (k === 'spd') p.st.spd = Math.min(STATS.spd.max, Math.round((p.st.spd + 0.1) * 1000) / 1000);
  else { // máu / tấn công / phòng thủ: +10% chỉ số hiện tại
    const cur = (k === 'hp' ? S.baseHp(p) : k === 'atk' ? S.baseAtk(p) : C.DEF) + p.st[k], inc = Math.max(1, Math.round(cur * 0.1));
    p.st[k] += inc; if (k === 'hp') { p.maxHp = maxHpOf(p); p.hp = Math.min(p.maxHp, p.hp + inc); }
  }
  if (!k.startsWith('sk:')) bcast(room, { t: 'stat', id: p.id, k: k === 'god' ? 'hp' : k, st: p.st, mh: p.maxHp, hp: p.hp });
  bcast(room, { t: 'core', id: p.id, k });
}
// bot ARAM: máu thấp về tế đàn; không có địch gần thì nhặt rương lõi gần hoặc đi về phía trụ địch còn đứng
function aramBotGoal(room, b, tg, nearest) {
  const home = { x: 0, z: AR.sideZ(b.team, AR.altarZ) };
  if (b.hp < b.maxHp * 0.3 || (b.ai.home && b.hp < b.maxHp * 0.9)) { b.ai.home = 1; return home; }
  b.ai.home = 0;
  if (tg && Math.hypot(tg.x - b.x, tg.z - b.z) < 10) return null;
  const core = nearest(room.pk.filter((pk) => pk.k === 'core' && pk.on), 12); if (core) return core;
  if (tg) return null;
  const tw = (room.towers || []).filter((o) => o.alive && o.team !== b.team).sort((a, c) => Math.abs(a.z - b.z) - Math.abs(c.z - b.z))[0];
  return tw ? { x: tw.x + (b.id % 3 - 1) * 3, z: tw.z - (b.team === 0 ? 1 : -1) * 6 } : null;
}

function resetRoom(room) {
  room.aram = false; room.towers = []; room.zm = null; room.mapKey = '';
  room.state = 'lobby'; room.projs = []; room.actions = []; room.mobs = new Map(); room.drops = new Map(); room.veh = new Map();
  for (const p of room.players.values()) { if (p.baseProfile) { p.profile = p.baseProfile; p.baseProfile = null; } p.roll = ''; p.offer = null; p.ready = false; // ván sau bốc lại
    p.alive = false; p.hp = C.HP; p.shield = C.SHIELD; p.flags = 0; p.profile.weapons = FISTS(); freshState(p); }
  bcast(room, { t: 'lobby' });
  pushRoom(room);
}

/* ------------------------------------------------------------ Phương tiện */
function dismount(room, p) {
  const v = room.veh && room.veh.get(p.veh);
  if (v) { v.rider = 0; v.x = p.x; v.z = p.z; v.yaw = p.yaw; }
  p.veh = 0;
  bcast(room, { t: 'ride', id: p.id, v: 0 });
}
function ramCheck(room, p, v, V) {
  const t = now();
  for (const tg of targets(room)) {
    if (friendly(p, tg) || tg.y > 1.6) continue;
    const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz);
    if (d > V.r + (tg.rad || C.PLAYER_R) + 0.25) continue;
    if (t - (v.ramAt[tg.id] || 0) < 1000) continue;
    v.ramAt[tg.id] = t;
    damage(room, p, tg, Math.round(V.ram * Math.min(1.4, p.sp / 1.6)), dx / (d || 1), dz / (d || 1), 13, 'veh_' + v.k);
  }
}

/* --------------------------------------------------- Vũ khí rơi / rương */
const startAmmo = (wk) => (WEAPONS[wk] && WEAPONS[wk].type === 'ranged' ? C.AMMO_START : 0);
function sendAmmo(p, s, n) { if (!p.bot) send(p, { t: 'ammo', s, a: p.ammo[s], n: n || 0 }); }
function addDrop(room, wk, x, z, ammo) {
  return; // đã bỏ tính năng nhặt vũ khí: không còn vũ khí rơi trên bản đồ
  if (!WEAPONS[wk] || wk === 'fist') return; // eslint-disable-line no-unreachable
  const pos = { x, y: 0, z };
  S.resolveCircles(mapOf(room), pos, 0.5);
  const d = { id: ++room.dseq, w: wk, x: r2(pos.x), z: r2(pos.z), a: ammo === undefined ? startAmmo(wk) : ammo };
  room.drops.set(d.id, d);
  if (room.drops.size > 50) { const first = room.drops.keys().next().value; room.drops.delete(first); bcast(room, { t: 'dropx', id: first }); }
  bcast(room, { t: 'drop', id: d.id, w: d.w, x: d.x, z: d.z, a: d.a });
}
function dropAll(room, p) {
  p.profile.weapons.forEach((wk, i) => { if (wk !== 'fist' && !WEAPONS[wk].sig) addDrop(room, wk, p.x + (i ? 0.8 : -0.8), p.z + (Math.random() - 0.5), p.ammo[i]); });
}
// nhận vũ khí: ưu tiên ô trống; nếu đủ 2 vũ khí thì thay vũ khí đang cầm, vũ khí cũ rơi xuống đất
function give(room, p, wk, ammo) {
  const ws = p.profile.weapons;
  let sl;
  if (ws[p.slot] === 'fist') sl = p.slot;
  else if (ws[1 - p.slot] === 'fist') sl = 1 - p.slot;
  else { sl = p.slot; addDrop(room, ws[sl], p.x + Math.sin(p.yaw) * 1.2, p.z + Math.cos(p.yaw) * 1.2, p.ammo[sl]); }
  ws[sl] = wk;
  p.ammo[sl] = ammo === undefined ? startAmmo(wk) : ammo;
  bcast(room, { t: 'wset', id: p.id, s: sl, w: wk });
  sendAmmo(p, sl);
}
// cục máu: số cục = số người trong trận × HPK.per; cứ HPK.every ms lại bổ sung cho đủ, chỗ xuất hiện ngẫu nhiên
const HPK = { per: 3, every: 20000 };
const HPK_HEAL = 0.05; // mỗi cục hồi 5% máu tối đa của người nhặt, mọi map như nhau
const HPK_MAP = { titan: { per: 7, every: 10000 } }; // map Thanos (búng tay mất 70% máu): nhiều cục máu hơn, bổ sung nhanh hơn
const hpk = (room) => ({ ...HPK, ...(HPK_MAP[room.map] || {}) });
function refillHp(room, announce) {
  const map = mapOf(room);
  let have = room.pk.filter((k) => k.k === 'hp' && k.on).length;
  for (let tries = 0; have < room.hpGoal && tries < 600; tries++) {
    const x = (Math.random() * 2 - 1) * (map.half - 6), z = (Math.random() * 2 - 1) * (map.half - 6);
    if (map.cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.3)) continue;
    if (room.pk.some((k) => k.on && Math.hypot(k.x - x, k.z - z) < 4)) continue;
    if (map.boss && Math.hypot(map.boss[0] - x, map.boss[1] - z) < 5) continue;
    const pk = { id: room.pkseq++, k: 'hp', x: r2(x), z: r2(z), on: true, at: Infinity, once: true, dyn: true };
    room.pk.push(pk); have++;
    if (announce) bcast(room, { t: 'pkadd', id: pk.id, k: 'hp', x: pk.x, z: pk.z });
  }
}
// rương gần nhất trong tầm; kinds: loại rương được tính (rương vũ khí 'chest', rương kỹ năng 'mythic')
function nearestChest(room, p, maxD, kinds = ['chest']) {
  let best = null, bd = maxD;
  for (const pk of room.pk || []) { if (!kinds.includes(pk.k) || !pk.on) continue; const d = Math.hypot(pk.x - p.x, pk.z - p.z); if (d < bd) { bd = d; best = pk; } }
  return best ? { pk: best, d: bd } : null;
}
function openChest(room, p, pk) {
  if (pk.k === 'mythic') { // rương kỹ năng: bấm F mới nhận
    pk.on = false; pk.at = pk.once ? Infinity : now() + 90000;
    bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 2 });
    giveSkill(room, p); return;
  }
  if (isSig(p)) return;
  pk.on = false; pk.at = now() + 30000;
  bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 1 });
  give(room, p, rollWeapon());
}
function pickupDrop(room, p, maxD) {
  if (isSig(p)) return false;
  let best = null, bd = maxD;
  for (const d of room.drops.values()) { const dd = Math.hypot(d.x - p.x, d.z - p.z); if (dd < bd) { bd = dd; best = d; } }
  if (!best) return false;
  room.drops.delete(best.id);
  bcast(room, { t: 'dropx', id: best.id, by: p.id });
  give(room, p, best.w, best.a);
  return true;
}
// hộp đạn: nạp ngẫu nhiên 1..AMMO_PICK viên cho vũ khí tầm xa (ưu tiên vũ khí đang cầm)
function giveAmmo(room, p, pk) {
  const ok = (s) => WEAPONS[p.profile.weapons[s]].type === 'ranged' && p.ammo[s] < C.AMMO_MAX;
  const s = ok(p.slot) ? p.slot : ok(1 - p.slot) ? 1 - p.slot : -1;
  if (s < 0) return false;
  const n = Math.min(C.AMMO_MAX - p.ammo[s], 1 + Math.floor(Math.random() * C.AMMO_PICK));
  p.ammo[s] += n;
  bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 4, n });
  sendAmmo(p, s, n);
  return true;
}
// rương đỏ: kỹ năng mới vào ô trống (F trước, rồi G); đủ 2 ô thì thay luân phiên
function giveSkill(room, p) {
  const opts = SKILL_KEYS.filter((k) => !p.skills.includes(k));
  let sl = p.skills.indexOf(null);
  if (sl < 0) { sl = p.skNext; p.skNext = 1 - p.skNext; }
  p.skills[sl] = rand(opts); p.skillCd[sl] = 0;
  bcast(room, { t: 'skset', id: p.id, s: sl, k: p.skills[sl] });
}
// rương chỉ số: cộng ngẫu nhiên 1 chỉ số chưa đạt tối đa
const STAT_PCT = 0.1; // rương chỉ số: +10% chỉ số hiện tại
function giveStat(room, p) {
  const k = rand(STAT_KEYS.filter((s) => !(STATS[s].max && p.st[s] >= STATS[s].max - 1e-6))), d = STATS[k], boost = room.zm ? S.ZM.boost : 1; // tốc chạy tối đa +50%; map zombie: chỉ số gấp 1,5
  if (d.max) { p.st[k] = Math.min(d.max, Math.round((p.st[k] + d.step * boost) * 1000) / 1000); bcast(room, { t: 'stat', id: p.id, k, st: p.st, mh: p.maxHp, hp: p.hp }); return; }
  // máu / tấn công / phòng thủ: +10% chỉ số hiện tại (gốc của nhân vật + phần đã cộng từ rương)
  const cur = (k === 'hp' ? S.baseHp(p) : k === 'atk' ? S.baseAtk(p) : C.DEF) + p.st[k], inc = Math.max(1, Math.round(cur * STAT_PCT * boost));
  p.st[k] += inc;
  if (k === 'hp') { p.maxHp = maxHpOf(p); p.hp = Math.min(p.maxHp, p.hp + inc); }
  bcast(room, { t: 'stat', id: p.id, k, st: p.st, mh: p.maxHp, hp: p.hp, inc });
}

/* ------------------------------------------------------ Kỹ năng (phím F) */
function beamLen(map, x, z, yaw, max) {
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  for (let d = 0.8; d < max; d += 0.5) {
    const px = x + sx * d, pz = z + sz * d;
    if (Math.abs(px) > map.half || Math.abs(pz) > map.half) return d;
    for (const c of map.cols) if (c.h > 1.6 && Math.hypot(px - c.x, pz - c.z) < c.r) return d;
  }
  return max;
}
function beamHit(room, att, x, y, z, yaw, len, width, dmg, knock, wk, fx) {
  const sx = Math.sin(yaw), sz = Math.cos(yaw), hits = [];
  for (const tg of targets(room)) {
    if (friendly(att, tg)) continue;
    const dx = tg.x - x, dz = tg.z - z, along = dx * sx + dz * sz;
    if (along < 0 || along > len + (tg.rad || C.PLAYER_R)) continue;
    if (Math.abs(dx * sz - dz * sx) > width + (tg.rad || C.PLAYER_R) || tg.y - y > 2.2 || tg.y - y < -3.2) continue; // bắn từ trên cao xuống vẫn trúng
    hits.push(tg); damage(room, att, tg, dmg, sx, sz, knock, wk, fx);
  }
  return hits;
}
// ---- Yasuo: hất tung, tường gió
const isAir = (o) => o.y > 1.0 || (o.airUntil || 0) > now();
function knockUp(room, tg, ms, v) {
  const t = now(); if (tg.kind === 'tower' || !tg.alive || tg.ccImmUntil > t || tg.godUntil > t) return false;
  if (tg.kind === 'boss') ms *= 0.5;
  tg.airUntil = t + ms;
  if (tg.mob) { tg.hop = { start: t, end: t + ms }; tg.stunUntil = Math.max(tg.stunUntil || 0, t + ms); }
  else if (tg.bot) { tg.vy = v || 17.5; tg.y = Math.max(tg.y, 0.2); }
  else send(tg, { t: 'launch', v: v || 17.5 });
  return true;
}
const segX = (ax, az, bx, bz, cx, cz, dx, dz) => {
  const d1x = bx - ax, d1z = bz - az, d2x = dx - cx, d2z = dz - cz, den = d1x * d2z - d1z * d2x; if (Math.abs(den) < 1e-9) return false;
  const u = ((cx - ax) * d2z - (cz - az) * d2x) / den, v = ((cx - ax) * d1z - (cz - az) * d1x) / den; return u >= 0 && u <= 1 && v >= 0 && v <= 1;
};
function wallBlocks(room, att, tg) {
  const ws = room.walls; if (!ws || !ws.length || att === tg) return false;
  const t = now();
  for (let i = ws.length - 1; i >= 0; i--) {
    const w = ws[i]; if (w.until < t) { ws.splice(i, 1); continue; }
    const o = w.owner; if (att === o || friendly(o, att)) continue;
    if (tg !== o && !friendly(o, tg)) continue;
    if (segX(att.x, att.z, tg.x, tg.z, w.x1, w.z1, w.x2, w.z2)) return true;
  }
  return false;
}
const silenced = (p) => p.silenceUntil > now(); // bị câm lặng: không dùng được chiêu nhân vật, kỹ năng thần thoại, biến hình
function useSkill(room, p, m, sl) {
  if (silenced(p)) return;
  const t = now(), k = p.skills[sl], map = mapOf(room);
  p.skillCd[sl] = t + C.SKILL_CD * 1000;
  const yaw = m && Number.isFinite(+m.y) && m.y !== undefined ? +m.y : p.yaw;
  const msg = { t: 'skill', id: p.id, s: sl, k, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw) };
  switch (k) {
    case 'zombie':
      for (let i = 0; i < ZOMBIE.count; i++) { // vòng tròn quanh người triệu hồi
        const a = yaw + (i / ZOMBIE.count) * Math.PI * 2;
        spawnZombie(room, p, p.x + Math.sin(a) * 2.2, p.z + Math.cos(a) * 2.2, yaw);
      }
      break;
    case 'fireball':
      p.invisUntil = 0; p.yaw = yaw;
      room.actions.push({ at: t + 120, fn: () => { if (p.alive) fireWeapon(room, p, yaw, FIREBALL, 55, 10, 'fireball', 54); } });
      break;
    case 'kame':
      p.invisUntil = 0; p.yaw = yaw;
      msg.d = KAME.charge / 1000;
      room.actions.push({ at: t + KAME.charge, fn: () => {
        if (!p.alive) return;
        const len = beamLen(map, p.x, p.z, yaw, KAME.len);
        bcast(room, { t: 'kamex', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), len: r2(len), w: KAME.width, ki: 1 });
        beamHit(room, p, p.x, p.y, p.z, yaw, len, KAME.width, KAME.dmg, KAME.knock, 'kame');
      } });
      break;
    case 'invis': p.invisUntil = t + 5000; break;
    case 'god': p.godUntil = t + 5000; break;
    case 'speed': p.speedUntil = t + 4000; break;
    case 'jump': if (p.bot) p.vy = 17; break;
    case 'blink': {
      if (p.veh) dismount(room, p);
      let x2, z2;
      if (p.bot) [x2, z2] = S.blinkDest(map, p.x, p.z, yaw, 11);
      else { x2 = +m.x2; z2 = +m.z2; if (!Number.isFinite(x2) || !Number.isFinite(z2) || Math.hypot(x2 - p.x, z2 - p.z) > 14) { x2 = p.x; z2 = p.z; } }
      p.x = clamp(x2, -map.half, map.half); p.z = clamp(z2, -map.half, map.half);
      msg.x2 = r2(p.x); msg.z2 = r2(p.z);
      break;
    }
  }
  bcast(room, msg);
}

/* --------------------------------------------- Chiêu đặc biệt của trang phục */
// chiêu "rush": chọn mục tiêu (ưu tiên mục tiêu client đã khoá), lao/nhảy tới rồi gây sát thương
function useRush(room, p, id, K, yaw, second, want) {
  const t = now(), map = mapOf(room), wk = 'sp_' + id + (second ? '.r' : '');
  let tg = null, best = Infinity;
  for (const o of targets(room)) {
    if (friendly(p, o) || invis(o, t)) continue;
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
    if (d > K.range + (o.rad || 0) + 3 || (!K.leap && S.lineBlocked(map, p.x, p.z, o.x, o.z))) continue;
    const da = Math.abs(angDiff(Math.atan2(dx, dz), yaw));
    if (o.id === want) { tg = o; break; }
    if (da < 1.15 && da * 8 + d < best) { best = da * 8 + d; tg = o; }
  }
  if (!tg) return false; // không có mục tiêu: không tính hồi chiêu
  if (p.veh) dismount(room, p);
  p[second ? 'rCd' : 'spCd'] = t + K.cd * 1000; p.invisUntil = 0; p.lastAtkAt = t; p.nextAtk = t + K.time + 300;
  const ox = p.x, oz = p.z; p.yaw = Math.atan2(tg.x - ox, tg.z - oz);
  const w = WEAPONS[p.profile.weapons[p.slot || 0]] || WEAPONS.fist, dmg = Math.max(w.dmg * K.mult, K.min || 0); // chỉ số tấn công, hăng bia… được cộng trong damage()
  bcast(room, { t: 'sp', id: p.id, o: id, r: second ? 1 : 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw), tg: tg.id });
  if (K.god) p.godUntil = Math.max(p.godUntil || 0, t + K.god); // Toji: miễn nhiễm mọi sát thương
  if (K.blink) return blinkStrike(room, p, tg, K, dmg, wk, map), true;
  let lx = tg.x, ly = tg.y, lz = tg.z;
  room.actions.push({ at: t + K.time, fn: () => {
    if (!p.alive) return;
    const reach = tg.alive && Math.hypot(tg.x - ox, tg.z - oz) < K.range + (tg.rad || 0) + 6;
    if (reach) { lx = tg.x; ly = tg.y; lz = tg.z; }
    const dx = lx - ox, dz = lz - oz, d = Math.hypot(dx, dz) || 1;
    if (p.bot) { p.x = lx - (dx / d) * 1.2; p.z = lz - (dz / d) * 1.2; S.resolveCircles(map, p, C.PLAYER_R); }
    if (reach) damage(room, p, tg, dmg, dx / d, dz / d, K.knock, wk);
    if (K.launch && reach && tg.alive && !(tg.ccImmUntil > now())) { // hất mục tiêu bay lên
      if (tg.mob) tg.hop = { start: now(), end: now() + 900 };
      else if (tg.bot) { tg.vy = K.launch; tg.y = Math.max(tg.y, 0.2); }
      else send(tg, { t: 'launch', v: K.launch });
    }
    if (K.leap) { // đạp xuống: nổ sóng, kẻ đứng gần trúng lan
      bcast(room, { t: 'boom', x: r2(lx), y: r2(ly), z: r2(lz), r: K.rad, c: K.c, g: 1 });
      areaHit(room, p, lx, ly + 0.6, lz, K.rad, dmg, K.knock, wk, { skip: new Set([tg.id]) });
    }
  } });
  return true;
}
// điểm ngay sau lưng mục tiêu (theo hướng nó đang nhìn), không kẹt trong vật cản
function behindOf(map, tg, gap) {
  const yaw = tg.yaw || 0, d = gap + (tg.rad || C.PLAYER_R);
  const pos = { x: clamp(tg.x - Math.sin(yaw) * d, -map.half + 1, map.half - 1), y: 0, z: clamp(tg.z - Math.cos(yaw) * d, -map.half + 1, map.half - 1) };
  S.resolveCircles(map, pos, C.PLAYER_R);
  return pos;
}
// chiêu "rush" có blink: hiện ra sau lưng mục tiêu rồi chém K.hits nhát (cách nhau K.every ms)
function blinkStrike(room, p, tg, K, dmg, wk, map) {
  const t = now(), n = K.hits || 1, every = K.every || 0;
  p.nextAtk = t + K.time + (n - 1) * every + 300;
  if (p.bot) { const b = behindOf(map, tg, 0.9); p.x = b.x; p.z = b.z; p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z); }
  for (let i = 0; i < n; i++) room.actions.push({ at: t + K.time + i * every, fn: () => {
    if (!p.alive || !tg.alive) return;
    if (p.bot) { const b = behindOf(map, tg, 0.9); p.x = b.x; p.z = b.z; }
    const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d > 7 + (tg.rad || 0)) return; // mục tiêu đã chạy xa (bị đẩy văng / dịch chuyển)
    damage(room, p, tg, dmg, dx / d, dz / d, K.knock, wk);
  } });
}
// Thân thể bất phàm: dịch chuyển tức thời theo hướng nhìn, dùng liên tiếp K.charges lần rồi mới hồi chiêu
function useBlink(room, p, K, second, m) {
  const t = now(), ck = second ? 'rCh' : 'spCh', cdk = second ? 'rCd' : 'spCd', map = mapOf(room);
  if (t < (p.blinkGap || 0)) return false;
  if (!(p[ck] > 0)) p[ck] = K.charges; // đã hết hồi chiêu: nạp lại đủ lượt
  if (p.veh) dismount(room, p);
  let x2, z2;
  if (p.bot) [x2, z2] = S.blinkDest(map, p.x, p.z, p.yaw, K.dist);
  else { x2 = m ? +m.x2 : NaN; z2 = m ? +m.z2 : NaN; if (!Number.isFinite(x2) || !Number.isFinite(z2) || Math.hypot(x2 - p.x, z2 - p.z) > K.dist + 3) { x2 = p.x; z2 = p.z; } }
  const ox = p.x, oz = p.z;
  p.x = clamp(x2, -map.half, map.half); p.z = clamp(z2, -map.half, map.half);
  p[ck]--; p.blinkGap = t + 150; p.invisUntil = 0;
  if (p[ck] <= 0) p[cdk] = t + K.cd * 1000;
  bcast(room, { t: 'sp', id: p.id, o: p.profile.outfit, r: second ? 1 : 0, x: r2(ox), y: r2(p.y), z: r2(oz), x2: r2(p.x), z2: r2(p.z), yaw: r2(p.yaw), n: p[ck] });
  return true;
}
// Toji (phím C): dịch chuyển ra sau lưng mục tiêu gần nhất và chém liên hoàn, K.charges lượt rồi mới hồi chiêu
function useBlinkC(room, p, K, m) {
  const t = now(), map = mapOf(room), wk = 'sp_' + p.profile.outfit + '.c';
  if (t < (p.cGap || 0)) return false;
  let tg = m && m.tg != null ? (room.players.get(+m.tg) || room.mobs.get(+m.tg)) : null;
  if (!tg || !tg.alive || tg === p || friendly(p, tg) || invis(tg, t) || Math.hypot(tg.x - p.x, tg.z - p.z) > K.range + (tg.rad || 0) + 4) {
    tg = null; let best = Infinity;
    for (const o of targets(room)) { if (o === p || friendly(p, o) || !o.alive || invis(o, t)) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < K.range + (o.rad || 0) && d < best) { best = d; tg = o; } }
  }
  if (!tg) return false; // không có mục tiêu: không tính lượt
  if (!(p.cCh > 0)) p.cCh = K.charges;
  p.cCh--; p.cGap = t + K.gap; p.invisUntil = 0; p.lastAtkAt = t;
  if (p.cCh <= 0) p.cCd = t + (room.demo ? DEMO_CD : K.cd * 1000);
  if (p.veh) dismount(room, p);
  const ox = p.x, oz = p.z; p.yaw = Math.atan2(tg.x - ox, tg.z - oz);
  const w = WEAPONS[p.profile.weapons[p.slot || 0]] || WEAPONS.fist, dmg = Math.max(w.dmg * K.mult, K.min || 0);
  bcast(room, { t: 'spc', id: p.id, x: r2(ox), y: r2(p.y), z: r2(oz), yaw: r2(p.yaw), tg: tg.id, n: p.cCh });
  blinkStrike(room, p, tg, K, dmg, wk, map);
  return true;
}
// Toji C: chỉ dịch chuyển (ra sau lưng mục tiêu, hoặc tới trước mặt), K.charges lượt; người chơi tự đặt vị trí ở client
function useTojiBlink(room, p, K, m) {
  const t = now(), map = mapOf(room), lim = map.half - 1;
  if (t < (p.cGap || 0) - 100) return false;
  if (!(p.cCh > 0)) p.cCh = K.charges;
  p.cCh--; p.cGap = t + K.gap; p.invisUntil = 0;
  if (p.cCh <= 0) p.cCd = t + (room.demo ? DEMO_CD : K.cd * 1000);
  if (p.veh) dismount(room, p);
  const ox = p.x, oz = p.z; let nx, nz;
  if (p.bot) { [nx, nz] = S.blinkDest(map, p.x, p.z, p.yaw, K.dist); p.x = nx; p.z = nz; }
  else { nx = clamp(+(m && m.x2) || p.x, -lim, lim); nz = clamp(+(m && m.z2) || p.z, -lim, lim); }
  bcast(room, { t: 'spc', id: p.id, k: 'tblink', x: r2(ox), y: r2(p.y), z: r2(oz), x2: r2(nx), z2: r2(nz), n: p.cCh });
  return true;
}
// Levi: bay bằng bộ cơ động, K.charges lượt (client tự điều khiển chuyển động)
function useFly(room, p, id, K, second) {
  const t = now(), ck = second ? 'rCh' : 'spCh', cdk = second ? 'rCd' : 'spCd';
  if (p.bot || t < (p.blinkGap || 0) || t < (p[cdk] || 0) - 300) return false;
  if (!(p[ck] > 0)) p[ck] = K.charges;
  if (p.veh) dismount(room, p);
  p[ck]--; p.blinkGap = t + 200; p.invisUntil = 0;
  if (p[ck] <= 0) p[cdk] = t + (room.demo ? DEMO_CD : K.cd * 1000);
  bcast(room, { t: 'sp', id: p.id, o: id, r: second ? 1 : 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw), n: p[ck] });
  return true;
}
// khoá vũ khí của chiêu trang phục: 'sp_<id>' (phím E) hoặc 'sp_<id>.r' (phím R)
function spKey(wk) {
  if (!wk || !wk.startsWith('sp_')) return null;
  const k = wk.slice(3);
  if (k.endsWith('.c')) return (SPECIALS[k.slice(0, -2)] || {}).kc || null;
  if (k.endsWith('.z')) return (SPECIALS[k.slice(0, -2)] || {}).z || null;
  return k.endsWith('.r') ? (SPECIALS[k.slice(0, -2)] || {}).r || null : SPECIALS[k] || null;
}
// Biến hình Saiyan: gồng hét SAIYAN.charge ms rồi lên dạng kế tiếp (dạng cuối → về thường). Mỗi dạng +10% chỉ số
const isSig = (p) => !!(p.profile && S.SIG_WEAPON[p.profile.outfit]); // nhân vật nguyên tác: không nhặt vũ khí
function maxHpOf(p) { return Math.round((S.baseHp(p) + p.st.hp) * S.formMul(p)); }
function transform(room, p) {
  if (!SAIYAN.outfits[p.profile.outfit] || silenced(p)) return false;
  const t = now(), FS = S.formsOf(p.profile.outfit), next = (p.form || 0) >= FS.length - 1 ? 0 : (p.form || 0) + 1;
  p.tfCd = t + SAIYAN.cd * 1000 + SAIYAN.charge; p.invisUntil = 0; p.nextAtk = Math.max(p.nextAtk || 0, t + SAIYAN.charge);
  if (p.veh) dismount(room, p);
  bcast(room, { t: 'tfs', id: p.id, f: next, x: r2(p.x), y: r2(p.y), z: r2(p.z) });
  room.actions.push({ at: t + SAIYAN.charge, fn: () => {
    if (!p.alive) return;
    const old = p.maxHp; p.form = next; p.maxHp = maxHpOf(p);
    p.hp = p.maxHp > old ? p.hp + (p.maxHp - old) : Math.min(p.hp, p.maxHp);
    bcast(room, { t: 'tf', id: p.id, f: next, mh: p.maxHp, hp: Math.ceil(p.hp), x: r2(p.x), y: r2(p.y), z: r2(p.z) });
  } });
  return true;
}
// mục tiêu gần hướng nhìn nhất trong tầm; playersOnly: chỉ người chơi / bot
function aimFoe(room, p, yaw, range, playersOnly, accept) {
  const t = now(); let tg = null, best = Infinity;
  for (const o of targets(room)) {
    if ((playersOnly && o.mob) || friendly(p, o) || invis(o, t) || (accept && !accept(o))) continue;
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d > range + (o.rad || 0)) continue;
    const da = Math.abs(angDiff(Math.atan2(dx, dz), yaw));
    if (da < 1.15 && da * 8 + d < best) { best = da * 8 + d; tg = o; }
  }
  return tg;
}
function petricite(p, n) {
  p.pburst = Math.max(0, Math.min(3, (p.pburst || 0) + n));
  if (p.conn) send(p, { t: 'syp', n: p.pburst });
}
function sylasKing(room, p, yaw) {
  const K = p.profile.outfit === 'sylas' && SPECIALS.sylas.w, t = now();
  if (!K || t < (p.wCd || 0) - 300 || silenced(p)) return false;
  const tg = aimFoe(room, p, yaw, K.range);
  if (!tg) return false;
  if (p.veh) dismount(room, p);
  p.wCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0; p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z); p.nextAtk = t + K.time + 250;
  bcast(room, { t: 'syw', id: p.id, tg: tg.id, yaw: r2(p.yaw) });
  petricite(p, 1);
  room.actions.push({ at: t + K.time, fn: () => {
    if (!p.alive || !tg.alive) return;
    const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (p.bot) { p.x = tg.x - (dx / d) * 1.2; p.z = tg.z - (dz / d) * 1.2; }
    damage(room, p, tg, K.dmg, dx / d, dz / d, 6, 'sp_sylas');
    const heal = Math.round(p.maxHp * K.healBase + (p.maxHp - p.hp) * K.healMissing); // hồi theo máu đã mất
    p.hp = Math.min(p.maxHp, p.hp + heal);
    bcast(room, { t: 'syh', id: p.id, hp: Math.ceil(p.hp), h: heal });
  } });
  return true;
}
// chiêu E có thể cướp (bỏ chiêu của chính Sylas và các chiêu dịch chuyển đặc biệt)
const stealable = (outfit) => { const K = outfit !== 'sylas' && SPECIALS[outfit] && SPECIALS[outfit].r; return K && K.kind !== 'blink' && !K.blink && K.kind !== 'chaindash' ? K : null; };
function sylasSteal(room, p, yaw) {
  const T = p.profile.outfit === 'sylas' && SPECIALS.sylas.t, t = now();
  if (!T || silenced(p)) return false;
  if (p.stolen) { // đã cướp: tung chiêu
    const keepCd = p.rCd, own = p.profile.outfit, from = p.stolen;
    p.profile.outfit = from; p.castStolen = true;
    let ok = false;
    try { ok = useSpecial(room, p, yaw, true, undefined, {}); } finally { p.profile.outfit = own; p.castStolen = false; }
    p.rCd = keepCd;
    if (ok) { petricite(p, 1); p.stolen = null; p.tCd = t + (room.demo ? DEMO_CD : T.cd * 1000); bcast(room, { t: 'syst', id: p.id, from: '' }); }
    return ok;
  }
  if (t < (p.tCd || 0) - 300) return false;
  const tg = aimFoe(room, p, yaw, T.range, true, (o) => !!stealable(o.profile.outfit));
  if (!tg) return false;
  p.stolen = tg.profile.outfit;
  petricite(p, 1);
  bcast(room, { t: 'syst', id: p.id, from: p.stolen, tg: tg.id });
  return true;
}
// Phi Giáp: tên lửa đuổi theo kẻ địch gần nhất, nổ tại vị trí mục tiêu lúc chạm
function fireMissiles(room, p, K) {
  const t = now();
  let tg = null, bd = K.range;
  for (const o of targets(room)) { if (friendly(p, o) || invis(o, t)) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; tg = o; } }
  const ax = p.x + Math.sin(p.yaw) * 14, az = p.z + Math.cos(p.yaw) * 14; // không thấy địch: bắn thẳng phía trước
  bcast(room, { t: 'zsk', id: p.id, tg: tg ? tg.id : 0, x: r2(ax), z: r2(az) });
  for (let i = 0; i < K.n; i++) room.actions.push({ at: t + 750 + i * 140, fn: () => {
    const live = tg && tg.alive;
    explode(room, p, live ? tg.x : ax, (live ? tg.y : 0) + 0.9, live ? tg.z : az, K.rad, K.dmg, K.knock, 'sp_' + p.profile.outfit + '.z', K.c);
  } });
  return true;
}
// Nội tại lốc: trúng 2 lần → có lốc trong 6 giây (Q kế tiếp thành lốc xoáy, E hất tung mục tiêu)
const YA_MS = 6000;
const yaReady = (p) => (p.yaStk || 0) >= 2 && now() < (p.yaUntil || 0);
function yaStack(room, p) {
  const t = now(); if (yaReady(p)) return; // đang có lốc: không cộng dồn, không gia hạn
  if ((p.yaStk || 0) >= 2 || t - (p.yaAt || 0) > YA_MS) p.yaStk = 0;
  p.yaAt = t; p.yaStk = Math.min(2, (p.yaStk || 0) + 1);
  if (p.yaStk >= 2) p.yaUntil = t + YA_MS;
  bcast(room, { t: 'yaq', id: p.id, n: p.yaStk, d: p.yaStk >= 2 ? YA_MS / 1000 : 0 });
}
// giữ lơ lửng trên không (Yasuo Z): trả về true nếu đang bị giữ
function hangTick(b, dt) {
  if (!(b.hangUntil > now())) return false;
  b.y += (b.hangY - b.y) * Math.min(1, dt * 12); b.vy = 0; b.flags = 0; return true;
}
function yaClear(room, p) { if (!p.yaStk) return; p.yaStk = 0; p.yaUntil = 0; bcast(room, { t: 'yaq', id: p.id, n: 0, d: 0 }); }
// Yasuo (Z): cần có kẻ địch đang bị hất tung; dịch chuyển tới và chém 4 nhát lên mọi mục tiêu lơ lửng quanh đó
function useLastBreath(room, p, K, m) {
  const t = now(), map = mapOf(room), wk = 'sp_' + p.profile.outfit + '.z';
  let tg = null, best = Infinity;
  for (const o of targets(room)) { if (o === p || friendly(p, o) || !o.alive || invis(o, t) || !isAir(o)) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < K.range + (o.rad || 0) && d < best) { best = d; tg = o; } }
  if (!tg) return false;
  p.zCd = t + (room.demo ? DEMO_CD : K.cd * 1000);
  if (p.veh) dismount(room, p);
  const ox = p.x, oy = p.y, oz = p.z; p.invisUntil = 0; p.lastAtkAt = t;
  const total = K.time + (K.hits - 1) * K.every + 400;
  p.godUntil = Math.max(p.godUntil || 0, t + total);
  const hy = Math.max(tg.y, 2.6);
  for (const o of targets(room)) if (o.alive && !friendly(p, o) && isAir(o) && Math.hypot(o.x - tg.x, o.z - tg.z) < 6) { // giữ cả nhóm lơ lửng trên không suốt 4 nhát chém
    o.airUntil = Math.max(o.airUntil || 0, t + total);
    if (o.mob) { if (o.hop) o.hop.end = Math.max(o.hop.end, t + total); continue; }
    o.hangUntil = t + total; o.hangY = Math.max(o.y, hy);
    if (!o.bot) send(o, { t: 'hang', y: r2(o.hangY), d: total / 1000 });
  }
  p.yaw = Math.atan2(tg.x - ox, tg.z - oz);
  bcast(room, { t: 'zsk', id: p.id, x: r2(ox), y: r2(oy), z: r2(oz), yaw: r2(p.yaw), tg: tg.id });
  blinkStrike(room, p, tg, { ...K, knock: 0 }, 0, wk, map); // dịch chuyển bot + khoá thời gian ra đòn
  const hitAll = () => {
    if (!p.alive) return;
    for (const o of targets(room)) {
      if (!o.alive || friendly(p, o) || o === p || Math.hypot(o.x - tg.x, o.z - tg.z) > 6) continue;
      if (!isAir(o) && o !== tg) continue;
      const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1;
      damage(room, p, o, K.dmg, dx / d, dz / d, K.knock, wk, { eff: K.eff });
    }
  };
  for (let i = 0; i < K.hits; i++) room.actions.push({ at: t + K.time + i * K.every, fn: hitAll });
  return true;
}
// ---- Eren Titan Lôi Đình
const titanOn = (p) => !!(p.buff && p.buff.titan && p.buffUntil > now());
const aimYaw = (p, m) => (m && Number.isFinite(+m.y) && m.y !== undefined ? +m.y : p.yaw);
// E lần hai: Eren chui ra khỏi gáy Titan, thân Titan tan thành hơi nước
function endTitan(room, p) {
  const t = now();
  p.buffUntil = t; p.buff = null; p.ccImmUntil = Math.min(p.ccImmUntil || 0, t); p.rad = 0; p.h = 0;
  p.godUntil = Math.max(p.godUntil || 0, t + 700); p.nextAtk = Math.max(p.nextAtk || 0, t + 500);
  bcast(room, { t: 'titanexit', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw) });
  return true;
}
// C của Eren (đang là Titan): cú đấm thẳng nghiền nát phía trước kèm tiếng gầm
function titanPunch(room, p, K, m) {
  const t = now(), wk = 'sp_' + p.profile.outfit + '.c', yw = aimYaw(p, m);
  p.yaw = yw; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + K.delay + 350);
  bcast(room, { t: 'spc', id: p.id, k: 'titanpunch', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yw) });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (!p.alive) return;
    const hx = p.x + Math.sin(yw) * K.len * 0.55, hz = p.z + Math.cos(yw) * K.len * 0.55;
    bcast(room, { t: 'boom', x: r2(hx), y: 0, z: r2(hz), r: 5, c: K.c, g: 1 });
    coneHit(room, p, p.x, p.z, yw, K.len, K.arc, K.dmg, K.knock, wk);
  } });
  return true;
}
// Z của Eren: Tiếng gầm Thủy Tổ – sóng chấn động nghiền nát phía trước + triệu hồi Titan
function useFounding(room, p, K, m) {
  const t = now(), wk = 'sp_' + p.profile.outfit + '.z', yw = aimYaw(p, m), sx = p.x, sz = p.z;
  p.zCd = t + (room.demo ? DEMO_CD : K.cd * 1000);
  p.yaw = yw; p.lastAtkAt = t; p.invisUntil = 0; p.nextAtk = Math.max(p.nextAtk || 0, t + K.delay + 500);
  bcast(room, { t: 'zsk', id: p.id, k: 'founding', x: r2(sx), y: r2(p.y), z: r2(sz), yaw: r2(yw), d: K.delay / 1000, len: K.len });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (!p.alive) return;
    coneHit(room, p, sx, sz, yw, K.len, K.arc, K.dmg, K.knock, wk);
    areaHit(room, p, sx, p.y + 1, sz, K.rad, K.dmg * 0.6, K.knock * 0.6, wk, { flat: 1, maxY: 9 });
    summonTitans(room, p, K, yw);
  } });
  return true;
}
function summonTitans(room, p, K, yw) {
  const t = now(), map = mapOf(room);
  for (const o of room.mobs.values()) if (o.alive && o.kind === 'titan' && o.owner === p.id) { o.alive = false; o.deadAt = t; bcast(room, { t: 'mdead', id: o.id, by: 0, exp: 1 }); }
  const atkR = (S.baseAtk(p) + ((p.st && p.st.atk) || 0)) / C.ATK * (1 + (titanOn(p) ? p.buff.atk || 0 : 0));
  const n = K.giants.length, tok = p.giantTok = {};
  // lần lượt từng con, cách nhau K.gap ms; Eren gục hoặc gầm lại giữa chừng thì thôi gọi tiếp
  for (let i = 0; i < n; i++) room.actions.push({ at: t + i * K.gap, fn: () => {
    if (!p.alive || p.giantTok !== tok) return;
    const gk = K.giants[i], G = S.GIANTS[gk], a = yw + (i - (n - 1) / 2) * 0.95, d = 8 + (i % 2) * 2.5;
    const b = spawnMinion(room, p, 'titan', p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, a, gk, { cfg: G.cfg, atkMs: G.atkMs, hitMs: G.hitMs });
    b.maxHp = b.hp = Math.round(p.maxHp * K.mini * G.hp); // gốc 25% của Eren × hệ số từng loại
    b.dmgMul = atkR * K.mini * G.dmg;
    b.minDef = (C.DEF + ((p.st && p.st.def) || 0)) * K.mini;
    b.until = now() + K.life; b.nextAtk = now() + 900;
    bcast(room, { t: 'mob', ...mobInfo(b) });
  } });
}
// Kakashi C: ảnh phân thân + hai Raikiri nối thành đường sét dài – xẻ đôi kẻ địch, khống chế bất động
function raiLine(room, p, K, m) {
  const t = now(), map = mapOf(room), wk = 'sp_' + p.profile.outfit + '.c', yw = aimYaw(p, m);
  if (p.veh) dismount(room, p);
  p.yaw = yw; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + K.charge + K.time + 250);
  p.godUntil = Math.max(p.godUntil || 0, t + K.charge + K.time + 150);
  const len0 = S.lineLen(map, p.x, p.z, yw, K.len);
  bcast(room, { t: 'spc', id: p.id, k: 'railine', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yw), len: r2(len0), ch: K.charge / 1000, tm: K.time / 1000 });
  room.actions.push({ at: t + K.charge, fn: () => {
    if (!p.alive) return;
    const sx = p.x, sy = p.y, sz = p.z, len = S.lineLen(map, sx, sz, yw, K.len);
    const hits = beamHit(room, p, sx, sy, sz, yw, len, K.w, K.dmg, K.knock, wk);
    for (const tg of hits) if (tg.kind === 'boss' && tg.alive) damage(room, p, tg, K.dmg * (K.bossMul - 1), Math.sin(yw), Math.cos(yw), 0, wk); // vật thể lớn bị chém sâu hơn
    if (p.bot) { p.x = sx + Math.sin(yw) * len; p.z = sz + Math.cos(yw) * len; S.resolveCircles(map, p, C.PLAYER_R); }
  } });
  return true;
}
// Kakashi E: nhẫn thuật triệu hồi gấu xám – hiện ra trước mặt, giáng xuống làm văng kẻ địch rồi tự đi cắn xé
function summonBear(room, p, K, id, second, yaw) {
  const t = now(), map = mapOf(room), wk = 'sp_copyninja.r';
  p[second ? 'rCd' : 'spCd'] = t + K.cd * 1000; p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t; p.nextAtk = t + 500;
  for (const o of room.mobs.values()) if (o.alive && o.kind === 'bear' && o.owner === p.id) { o.alive = false; o.deadAt = t; bcast(room, { t: 'mdead', id: o.id, by: 0, exp: 1 }); }
  const d = S.lineLen(map, p.x, p.z, yaw, K.dist), x = p.x + Math.sin(yaw) * d, z = p.z + Math.cos(yaw) * d;
  bcast(room, { t: 'sp', id: p.id, o: id, r: second ? 1 : 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), bx: r2(x), bz: r2(z) });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (!p.alive) return;
    const b = spawnMinion(room, p, 'bear', x, z, yaw);
    b.dmgMul = (S.baseAtk(p) / C.ATK) * 0.8; // gấu mạnh theo chỉ số tấn công của người triệu hồi
    areaHit(room, p, x, 0.9, z, K.rad, K.dmg, K.knock, wk, { flat: 1 });
  } });
  return true;
}
// ---- Lee Sin
// Q Sóng âm: trúng thì trong K.win ms bấm lại để lao tới đá (Vang âm)
function lsCd(room, p, K) {
  const left = Math.max(0, (p.lsCastAt || 0) + (room.demo ? DEMO_CD : K.cd * 1000) - now());
  p.spCd = now() + left; send(p, { t: 'lsmark', tg: 0, cd: r2(left / 1000) });
}
function useSonic(room, p, K, yaw) {
  const t = now(), wk = 'sp_leesin', map = mapOf(room), mk = p.lsMark;
  if (mk && t < mk.until) {
    p.lsMark = null; lsCd(room, p, K);
    const tg = targets(room).find((o) => o.id === mk.id);
    if (!tg || !tg.alive) return true;
    if (p.veh) dismount(room, p);
    p.invisUntil = 0; p.lastAtkAt = t; p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z); p.nextAtk = t + K.rtime + 300;
    bcast(room, { t: 'sp', id: p.id, o: 'leesin', r: 0, k: 'kick', tg: tg.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw) });
    room.actions.push({ at: t + K.rtime, fn: () => {
      if (!p.alive || !tg.alive) return;
      if (p.bot) { const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1; p.x = tg.x - (dx / d) * 1.2; p.z = tg.z - (dz / d) * 1.2; S.resolveCircles(map, p, C.PLAYER_R); }
      const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (d > 4.5 + (tg.rad || 0)) return; // mục tiêu đã thoát
      damage(room, p, tg, K.rdmg, dx / d, dz / d, K.rknock, wk);
    } });
    return true;
  }
  p.lsMark = null; p.lsCastAt = t; p.spCd = t + K.cd * 1000; p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t; p.nextAtk = t + 400;
  bcast(room, { t: 'sp', id: p.id, o: 'leesin', r: 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw) });
  const onHit = (tg) => {
    if (!p.alive || p.lsMark) return;
    const until = now() + K.win; p.lsMark = { id: tg.id, until }; p.spCd = now();
    send(p, { t: 'lsmark', tg: tg.id, d: K.win / 1000 });
    bcast(room, { t: 'lsq', id: p.id, tg: tg.id, d: K.win / 1000 });
    if (p.bot) room.actions.push({ at: now() + 450, fn: () => { if (p.alive && p.lsMark) useSonic(room, p, K, p.yaw); } });
    room.actions.push({ at: until, fn: () => { if (p.lsMark && p.lsMark.until === until) { p.lsMark = null; lsCd(room, p, K); } } });
  };
  room.actions.push({ at: t + 120, fn: () => { if (p.alive) fireWeapon(room, p, yaw, { k: 'sp', speed: K.speed, life: K.life, grav: 0, lob: 0, r: K.hitR * 2, ghost: 0, count: 1, spread: 0, aoe: 0, c: K.c, shape: 'sonic', size: K.size, pierce: 0, onHit }, K.dmg, K.knock, wk, K.speed * K.life); } });
  return true;
}
// Z Vô ảnh cước: lao tới kẻ địch gần nhất phía trước, loạt cước nhanh rồi đá văng lên trời (hất tung)
function useDragonKick(room, p, K, m) {
  const t = now(), wk = 'sp_' + p.profile.outfit + '.z', map = mapOf(room), want = m && m.tg;
  let tg = null, best = Infinity;
  for (const o of targets(room)) {
    if (o === p || friendly(p, o) || !o.alive || invis(o, t)) continue;
    const d = Math.hypot(o.x - p.x, o.z - p.z) - (o.rad || 0); if (d > K.range + 1) continue;
    if (want && o.id === want) { tg = o; break; }
    const da = Math.abs(angDiff(Math.atan2(o.x - p.x, o.z - p.z), p.yaw)), sc = d + da * 4;
    if (da < 1.3 && sc < best) { best = sc; tg = o; }
  }
  if (!tg) return false;
  p.zCd = t + (room.demo ? DEMO_CD : K.cd * 1000);
  if (p.veh) dismount(room, p);
  p.invisUntil = 0; p.lastAtkAt = t; p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z);
  const total = 150 + K.kicks * K.every; p.nextAtk = t + total + 300;
  if (p.bot) { const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1; p.x = tg.x - (dx / d) * 1.3; p.z = tg.z - (dz / d) * 1.3; S.resolveCircles(map, p, C.PLAYER_R); }
  bcast(room, { t: 'zsk', id: p.id, tg: tg.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw) });
  for (let i = 0; i < K.kicks; i++) room.actions.push({ at: t + 150 + i * K.every, fn: () => {
    if (!p.alive || !tg.alive) return;
    const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d > K.range + 2 + (tg.rad || 0)) return;
    if (i < K.kicks - 1) { damage(room, p, tg, K.dmg, dx / d, dz / d, 0, wk, { eff: { stun: 350 } }); if (tg.mob) tg.stunUntil = Math.max(tg.stunUntil || 0, now() + 350); return; }
    const kb = K.fly ? K.fly * 6 / (tg.mob ? 0.7 : 1.3) : K.fknock; // văng xa đúng K.fly mét (người chơi: kx*1,3 giảm dần e^-6t; quái: kx*0,7)
    damage(room, p, tg, K.fdmg, dx / d, dz / d, kb, wk, { eff: { stun: K.air } });
    if (!wallBlocks(room, p, tg) && knockUp(room, tg, K.air, K.launch)) bcast(room, { t: 'yaup', id: p.id, ids: [tg.id], k: 'ls' });
  } });
  return true;
}
// ---- Zed: dư ảnh bóng tối (một dư ảnh mỗi lúc; E hoặc Z tạo mới thì thay dư ảnh cũ)
const zedSh = (p) => (p.zShadow && p.zShadow.until > now() ? p.zShadow : null);
const zedCanSwap = (p) => { const sh = zedSh(p); return !!(sh && !sh.swapped && p.profile.outfit === 'zed'); };
function zedShadowAt(room, p, x, z, yaw, ms) {
  const y = S.groundAt(mapOf(room), x, z, 3);
  p.zShadow = { x, y, z, yaw, until: now() + ms, swapped: 0 };
  bcast(room, { t: 'zsh', id: p.id, x: r2(x), y: r2(y), z: r2(z), yaw: r2(yaw), d: ms / 1000 });
}
function useZedShadow(room, p, K, yaw) {
  const t = now(), sh = zedSh(p), map = mapOf(room);
  if (sh && !sh.swapped) { // bấm lần 2: đổi chỗ với dư ảnh (người chơi tự dịch chuyển ở client)
    const ox = p.x, oz = p.z, oy = p.y;
    if (p.bot) { p.x = sh.x; p.z = sh.z; p.y = sh.y; }
    Object.assign(sh, { x: ox, y: S.groundAt(map, ox, oz, oy + 0.5), z: oz, swapped: 1 });
    bcast(room, { t: 'zsh', id: p.id, sw: 1, x: r2(sh.x), y: r2(sh.y), z: r2(sh.z), yaw: r2(sh.yaw), d: (sh.until - t) / 1000 });
    return true;
  }
  if (t < (p.rCd || 0) - 300) return false;
  p.rCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t;
  if (p.veh) dismount(room, p);
  const [x, z] = S.blinkDest(map, p.x, p.z, yaw, K.dist);
  bcast(room, { t: 'sp', id: p.id, o: p.profile.outfit, r: 1, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw) });
  zedShadowAt(room, p, x, z, yaw, K.dur);
  return true;
}
function useZedSpin(room, p, K) {
  const t = now(), wk = 'sp_zed.c', sh = zedSh(p);
  p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + K.delay + 200);
  bcast(room, { t: 'spc', id: p.id, k: 'zedspin', x: r2(p.x), y: r2(p.y), z: r2(p.z), sh: sh ? 1 : 0 });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (!p.alive) return;
    const hit = new Set(areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1 }).map((o) => o.id));
    const s2 = zedSh(p); if (s2) areaHit(room, p, s2.x, s2.y + 0.9, s2.z, K.rad, K.dmg, K.knock, wk, { flat: 1, skip: hit });
  } });
  return true;
}
function useZedMark(room, p, K, m) {
  const t = now(), wk = 'sp_zed.z', map = mapOf(room), want = m && m.tg;
  let tg = null, best = Infinity;
  for (const o of targets(room)) {
    if (o === p || friendly(p, o) || !o.alive || invis(o, t)) continue;
    const d = Math.hypot(o.x - p.x, o.z - p.z) - (o.rad || 0); if (d > K.range + 1) continue;
    if (want && o.id === want) { tg = o; break; }
    const da = Math.abs(angDiff(Math.atan2(o.x - p.x, o.z - p.z), p.yaw)), sc = d + da * 4;
    if (da < 1.3 && sc < best) { best = sc; tg = o; }
  }
  if (!tg) return false;
  p.zCd = t + (room.demo ? DEMO_CD : K.cd * 1000);
  if (p.veh) dismount(room, p);
  const ox = p.x, oz = p.z, yaw0 = p.yaw;
  p.invisUntil = 0; p.lastAtkAt = t; p.yaw = Math.atan2(tg.x - p.x, tg.z - p.z); p.nextAtk = t + 500;
  p.godUntil = Math.max(p.godUntil || 0, t + K.god); // không thể bị chọn làm mục tiêu lúc lao
  zedShadowAt(room, p, ox, oz, yaw0, K.shDur);
  if (p.bot) { const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1; p.x = tg.x + (dx / d) * 1.2; p.z = tg.z + (dz / d) * 1.2; S.resolveCircles(map, p, C.PLAYER_R); }
  tg.zMark = { by: p.id, sum: 0, until: t + K.delay };
  const mk = tg.zMark;
  bcast(room, { t: 'zsk', id: p.id, tg: tg.id, x: r2(ox), y: r2(p.y), z: r2(oz), yaw: r2(p.yaw), d: K.delay / 1000 });
  room.actions.push({ at: t + 260, fn: () => { if (!p.alive || !tg.alive) return; const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1; damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk); } });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (tg.zMark !== mk) return; tg.zMark = null;
    if (!tg.alive) return;
    const pop = Math.round(mk.sum * K.pct);
    bcast(room, { t: 'zsk', id: p.id, pop: pop, tg: tg.id });
    if (pop > 0) damage(room, p, tg, pop, 0, 0, 0, wk, { tr: 1 });
  } });
  return true;
}
// ---- Yone
// E Xuất hồn: xác đứng lại, hồn lướt đi; hết giờ (hoặc bấm lại) hồn về xác, gây thêm K.pct sát thương đã gây lên từng mục tiêu
function useSoul(room, p, K, yaw) {
  const t = now(), cur = p.soul;
  if (cur && !cur.done) { soulReturn(room, p, cur); return true; }
  if (t < (p.rCd || 0) - 300) return false;
  p.rCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t;
  if (p.veh) dismount(room, p);
  const map = mapOf(room), len = S.lineLen(map, p.x, p.z, yaw, K.dist);
  const so = p.soul = { x: p.x, y: p.y, z: p.z, yaw, until: t + K.dur, dealt: new Map(), done: 0 };
  bcast(room, { t: 'sp', id: p.id, o: p.profile.outfit, r: 1, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), len: r2(len), d: K.dur / 1000 });
  if (p.bot) { p.x += Math.sin(yaw) * len; p.z += Math.cos(yaw) * len; S.resolveCircles(map, p, C.PLAYER_R); }
  room.actions.push({ at: so.until, fn: () => { if (p.soul === so) soulReturn(room, p, so); } });
  return true;
}
function soulReturn(room, p, so) {
  if (so.done) return; so.done = 1; if (p.soul === so) p.soul = null;
  const K = (SPECIALS[p.profile.outfit] || {}).r || { pct: 0.2 }, wk = 'sp_' + p.profile.outfit + '.r';
  if (p.alive) {
    if (!p.mob && p.conn && !p.bot) send(p, { t: 'yank', x: r2(so.x), z: r2(so.z), d: 0.18 });
    else { p.x = so.x; p.z = so.z; }
  }
  let sum = 0; const ids = [];
  if (p.alive) for (const tg of targets(room)) {
    const dealt = so.dealt.get(tg.id); if (!dealt || !tg.alive) continue;
    const dmg = Math.round(dealt * K.pct); if (dmg <= 0) continue;
    sum += dmg; ids.push(tg.id);
    damage(room, p, tg, dmg, 0, 0, 0, wk, { tr: 1 });
  }
  bcast(room, { t: 'yone', id: p.id, k: 'back', x: r2(so.x), y: r2(so.y), z: r2(so.z), ids, sum });
}
// C Giáp hồn: chém rộng phía trước, trúng thì nhận giáp K.pct máu tối đa
function yoneSlash(room, p, K, m) {
  const t = now(), yaw = m && Number.isFinite(m.y) ? m.y : p.yaw, wk = 'sp_' + p.profile.outfit + '.c';
  p.yaw = yaw; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + K.delay + 250);
  bcast(room, { t: 'spc', id: p.id, k: 'yonew', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw) });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (!p.alive) return;
    const h = meleeHit(room, p, yaw, { dmg: K.dmg, range: K.range, arc: K.arc, knock: K.knock }, wk);
    if (!h.size) return;
    p.armor = Math.round(p.maxHp * K.pct); p.armorUntil = now() + K.dur * 1000;
    bcast(room, { t: 'spc', id: p.id, k: 'yoneshield', a: p.armor, d: K.dur, ids: [...h], x: r2(p.x), y: r2(p.y), z: r2(p.z) });
  } });
  return true;
}
// Akali E: màn sương – đứng trong sương thì tàng hình (vừa ra đòn thì lộ 0,9 giây)
function lotusSmoke(room, p, K) {
  const t = now(), x = p.x, y = p.y, z = p.z;
  p.rCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.lastAtkAt = t - 900;
  for (let at = 0; at < K.dur * 1000; at += 150) room.actions.push({ at: t + at, fn: () => {
    if (p.alive && now() - (p.lastAtkAt || 0) >= 900 && Math.hypot(p.x - x, p.z - z) <= K.rad) p.invisUntil = Math.max(p.invisUntil || 0, now() + 250);
  } });
  bcast(room, { t: 'sp', id: p.id, o: p.profile.outfit, r: 1, x: r2(x), y: r2(y), z: r2(z), yaw: r2(p.yaw), d: K.dur });
  return true;
}
// Akali C: phóng phi tiêu sen, trúng thì đánh dấu; bấm lần nữa để lao tới chém
function lotusFlip(room, p, K, m) {
  const t = now(), yaw = m && Number.isFinite(m.y) ? m.y : p.yaw, wk = 'sp_' + p.profile.outfit + '.c', sx = p.x, sy = p.y, sz = p.z;
  p.cCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t; p.hlMark = null;
  const h = beamHit(room, p, sx, sy, sz, yaw, K.len, K.w, K.dmg, 0, wk);
  const tg = h.filter((o) => o.alive).sort((a, b) => Math.hypot(a.x - sx, a.z - sz) - Math.hypot(b.x - sx, b.z - sz))[0];
  if (tg) p.hlMark = { id: tg.id, until: t + K.mark };
  if (p.bot) { const map = mapOf(room), l = S.lineLen(map, sx, sz, yaw + Math.PI, K.back); p.x = sx - Math.sin(yaw) * l; p.z = sz - Math.cos(yaw) * l; }
  bcast(room, { t: 'spc', id: p.id, k: 'lotusflip', x: r2(sx), y: r2(sy), z: r2(sz), yaw: r2(yaw), tg: tg ? tg.id : 0, d: K.mark / 1000 });
  return true;
}
function lotusLeap(room, p, K) {
  const t = now(), mk = p.hlMark, wk = 'sp_' + p.profile.outfit + '.c'; p.hlMark = null;
  const tg = targets(room).find((o) => o.id === mk.id);
  if (!tg || !tg.alive || Math.hypot(tg.x - p.x, tg.z - p.z) > K.len + 6) return false;
  p.invisUntil = 0; p.lastAtkAt = t;
  if (p.bot) { p.x = tg.x; p.z = tg.z; }
  bcast(room, { t: 'spc', id: p.id, k: 'lotusleap', x: r2(p.x), y: r2(p.y), z: r2(p.z), tx: r2(tg.x), ty: r2(tg.y || 0), tz: r2(tg.z) });
  room.actions.push({ at: t + 180, fn: () => { if (p.alive && tg.alive) damage(room, p, tg, K.dmg2, Math.sin(p.yaw), Math.cos(p.yaw), 3, wk, { eff: { stun: K.stun2 } }); } }); // lao tới chém, choáng
  return true;
}
// Akali Z: hai lần lao; lần 2 đau hơn theo máu đã mất của mục tiêu
function twinDash(room, p, K, m, second) {
  const t = now(), map = mapOf(room), wk = 'sp_' + p.profile.outfit + '.z', sx = p.x, sy = p.y, sz = p.z;
  p.invisUntil = 0; p.lastAtkAt = t;
  if (!second) { // lần 1: chọn mục tiêu, lộn nhào qua người nó – sát thương + choáng
    const aim = m && Number.isFinite(m.y) ? m.y : p.yaw;
    let tg = m && m.tg ? targets(room).find((o) => o.id === m.tg) : null;
    if (!tg || !tg.alive || friendly(p, tg) || invis(tg, t) || Math.hypot(tg.x - sx, tg.z - sz) > K.range + 2) tg = aimFoe(room, p, aim, K.range);
    if (!tg) return false;
    const yaw = Math.atan2(tg.x - sx, tg.z - sz), len = S.lineLen(map, sx, sz, yaw, Math.hypot(tg.x - sx, tg.z - sz) + K.over);
    p.yaw = yaw; p.nextAtk = t + K.time + 200; p.zCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.hlZ = { from: t + K.gap, until: t + K.window };
    if (p.bot) { p.x = sx + Math.sin(yaw) * len; p.z = sz + Math.cos(yaw) * len; S.resolveCircles(map, p, C.PLAYER_R); }
    bcast(room, { t: 'zsk', id: p.id, x: r2(sx), y: r2(sy), z: r2(sz), yaw: r2(yaw), len: r2(len), n: 1, tg: tg.id });
    room.actions.push({ at: t + K.time * 0.5, fn: () => { if (p.alive && tg.alive) damage(room, p, tg, K.dmg, Math.sin(yaw), Math.cos(yaw), 3, wk, { eff: { stun: K.stun } }); } });
    return true;
  }
  // lần 2: lướt thẳng, sát thương chí mạng – mục tiêu càng mất máu càng đau
  const yaw = m && Number.isFinite(m.y) ? m.y : p.yaw, len = S.lineLen(map, sx, sz, yaw, K.len2);
  p.yaw = yaw; p.nextAtk = t + K.time2 + 200; p.hlZ = null;
  if (p.bot) { p.x = sx + Math.sin(yaw) * len; p.z = sz + Math.cos(yaw) * len; S.resolveCircles(map, p, C.PLAYER_R); }
  bcast(room, { t: 'zsk', id: p.id, x: r2(sx), y: r2(sy), z: r2(sz), yaw: r2(yaw), len: r2(len), n: 2 });
  room.actions.push({ at: t + K.time2 * 0.6, fn: () => {
    if (!p.alive) return;
    for (const tg of targets(room)) {
      if (friendly(p, tg) || !tg.alive || invis(tg, now())) continue;
      const dx = tg.x - sx, dz = tg.z - sz, along = dx * Math.sin(yaw) + dz * Math.cos(yaw), side = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
      if (along < -0.5 || along > len + 1 || side > K.w + (tg.rad || C.PLAYER_R) || Math.abs(tg.y - sy) > 3) continue;
      damage(room, p, tg, K.dmg2 * (1 + K.exec * Math.max(0, 1 - tg.hp / tg.maxHp)), Math.sin(yaw), Math.cos(yaw), 3, wk, { crit: 1 });
    }
  } });
  return true;
}
// C Lốc đao: vừa lướt vừa xoay đại đao, mỗi mục tiêu trúng 1 lần
function spinDash(room, p, K, m) {
  const t = now(), map = mapOf(room), yaw = m && Number.isFinite(m.y) ? m.y : p.yaw, wk = 'sp_' + p.profile.outfit + '.c';
  p.yaw = yaw; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + K.time + 150);
  const sx = p.x, sz = p.z, sy = p.y, len = S.lineLen(map, sx, sz, yaw, K.len), once = new Set();
  bcast(room, { t: 'spc', id: p.id, k: 'spindash', x: r2(sx), y: r2(sy), z: r2(sz), yaw: r2(yaw), len: r2(len), d: K.time });
  if (p.bot) { p.x = sx + Math.sin(yaw) * len; p.z = sz + Math.cos(yaw) * len; S.resolveCircles(map, p, C.PLAYER_R); }
  const NR = K.rounds || 1, NT = 6 * NR, onces = Array.from({ length: NR }, () => new Set()); // mỗi vòng xoay chém trúng mỗi mục tiêu một lần
  for (let i = 0; i <= NT; i++) room.actions.push({ at: t + 30 + (K.time * i) / NT, fn: () => {
    const once = onces[Math.min(NR - 1, Math.floor(i / 6))];
    if (!p.alive) return;
    const cx = sx + Math.sin(yaw) * len * i / NT, cz = sz + Math.cos(yaw) * len * i / NT;
    for (const tg of targets(room)) {
      if (friendly(p, tg) || once.has(tg.id) || !tg.alive || invis(tg, now())) continue;
      const dx = tg.x - cx, dz = tg.z - cz, d = Math.hypot(dx, dz) || 1;
      if (d > K.rad + (tg.rad || C.PLAYER_R) || Math.abs(tg.y - sy) > 3) continue;
      once.add(tg.id); damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk);
    }
  } });
  return true;
}
// Z Phong ấn số mệnh: lướt thẳng, mục tiêu trúng bị kéo dồn về trước mặt Yone rồi hất tung
function useFateSealed(room, p, K, m) {
  const t = now(), map = mapOf(room), yaw = m && Number.isFinite(m.y) ? m.y : p.yaw, wk = 'sp_' + p.profile.outfit + '.z';
  p.zCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t; p.nextAtk = t + K.time + 300;
  if (p.veh) dismount(room, p);
  const sx = p.x, sz = p.z, sy = p.y, len = S.lineLen(map, sx, sz, yaw, K.len), ex = sx + Math.sin(yaw) * len, ez = sz + Math.cos(yaw) * len;
  p.godUntil = Math.max(p.godUntil || 0, t + K.time + 150); // không bị đánh lúc đang lướt
  bcast(room, { t: 'zsk', id: p.id, x: r2(sx), y: r2(sy), z: r2(sz), yaw: r2(yaw), len: r2(len) });
  if (p.bot) { p.x = ex; p.z = ez; S.resolveCircles(map, p, C.PLAYER_R); }
  room.actions.push({ at: t + K.time, fn: () => {
    if (!p.alive) return;
    const h = beamHit(room, p, sx, sy, sz, yaw, len, K.w, K.dmg, 0, wk, { eff: { stun: K.air } });
    const fx = ex + Math.sin(yaw) * 1.7, fz = ez + Math.cos(yaw) * 1.7;
    h.forEach((tg, i) => {
      if (!tg.alive) return;
      const a = i * 2.4, r = i ? 0.75 : 0; // dồn thành một cụm
      pullTo(room, tg, fx + Math.sin(a) * r, fz + Math.cos(a) * r, 200); // kéo cả boss
      knockUp(room, tg, K.air);
    });
    bcast(room, { t: 'zsk', id: p.id, hit: 1, x: r2(fx), y: r2(sy), z: r2(fz), n: h.length });
    if (h.length) bcast(room, { t: 'yaup', id: p.id, ids: h.map((o) => o.id) });
  } });
  return true;
}
function useZ(room, p, m) {
  const K = (SPECIALS[p.profile.outfit] || {}).z, t = now();
  { const r = H.zPre(room, p, K, m); if (r !== null) return r; } // David Cyberskeleton: Last Stand · Sanji: bấm Z lần nữa tung Boeuf Burst
  if (K && K.kind === 'twindash') {
    if (silenced(p)) return false;
    const second = !!(p.hlZ && p.hlZ.until > t);
    if (second ? t < p.hlZ.from - 200 : t < (p.zCd || 0) - 300) return false;
    return twinDash(room, p, K, m, second);
  }
  if (!K || t < (p.zCd || 0) - 300 || (silenced(p) && !K.cleanse)) return false; // K.cleanse (Alistar): dùng được cả khi bị câm lặng
  if (K.kind === 'lastbreath') return useLastBreath(room, p, K, m);
  if (K.kind === 'dragonkick') return useDragonKick(room, p, K, m);
  if (K.kind === 'zedmark') return useZedMark(room, p, K, m);
  if (K.kind === 'fatesealed') return useFateSealed(room, p, K, m);
  if (K.kind === 'undying') { // Z: không thể bị hạ gục, chạy nhanh (tốc độ do client tự tính)
    p.zCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.undyUntil = t + K.dur * 1000; p.lastAtkAt = t;
    bcast(room, { t: 'zsk', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), d: K.dur });
    return true;
  }
  if (K.needTitan && !titanOn(p)) return false; // Eren: Z chỉ dùng khi đang là Titan
  if (K.kind === 'founding') return useFounding(room, p, K, m);
  if (K.needForm && (S.formsOf(p.profile.outfit)[p.form || 0] || {}).name !== K.needForm) return false;
  p.zCd = t + (room.demo ? DEMO_CD : K.cd * 1000);
  if (H.z[K.kind]) return H.z[K.kind](room, p, K, m); // chiêu Z của nhóm nhân vật mới (heroes.js)
  if (K.kind === 'kagebunshin') return useKageBunshin(room, p, K, m);
  if (K.kind === 'blindbomb') return useBlindBomb(room, p, K, m);
  if (K.kind === 'chronobreak') return useChronobreak(room, p, K, m);
  if (K.kind === 'ruyispin') return useRuyiSpin(room, p, K, m);
  if (K.kind === 'buddhapalm') return useBuddhaPalm(room, p, K, m);
  if (K.kind === 'spearboost') return useSpearBoost(room, p, K);
  if (K.kind === 'stormcall') return useStormCall(room, p, K);
  if (K.kind === 'hellrealm') return useHellRealm(room, p, K);
  if (K.kind === 'yangdragon') return useYangDragon(room, p, K, m);
  if (K.kind === 'qinaura') return useQinAura(room, p, K);
  if (K.kind === 'thunder') return useThorThunder(room, p, K);
  if (K.kind === 'summon') { // Độ Mixi: gọi 5 anh em (gọi lại thì thay nhóm cũ)
    for (const o of room.mobs.values()) if (o.alive && o.kind === 'mixi' && o.owner === p.id) { o.alive = false; o.deadAt = t; bcast(room, { t: 'mdead', id: o.id, by: 0, exp: 1 }); }
    K.names.forEach((n, i) => { const a = p.yaw + (i / K.names.length) * Math.PI * 2; spawnMinion(room, p, 'mixi', p.x + Math.sin(a) * 2.2, p.z + Math.cos(a) * 2.2, p.yaw, n); });
    bcast(room, { t: 'zsk', id: p.id });
    return true;
  }
  if (K.kind === 'missiles') return fireMissiles(room, p, K);
  p.buff = K; p.buffUntil = t + K.dur * 1000;
  if (K.cc) { p.ccImmUntil = t + K.dur * 1000; p.stunUntil = 0; p.freezeUntil = 0; p.slowUntil = 0; p.rootUntil = 0; }
  if (K.invul) p.godUntil = Math.max(p.godUntil || 0, t + K.dur * 1000); // Superman: miễn mọi sát thương
  if (K.cleanse) { p.silenceUntil = 0; p.hangUntil = 0; p.airUntil = 0; p.weakUntil = 0; } // Alistar: giải trừ mọi khống chế
  bcast(room, { t: 'zsk', id: p.id });
  return true;
}
// Thor Z: Sức mạnh thần sấm – +K.atk sát thương K.dur giây, sét liên tục đánh xuống quanh người (ưu tiên kẻ địch), nhảy lên để né
function useThorThunder(room, p, K) {
  const t = now(), wk = 'sp_' + p.profile.outfit + '.z';
  p.pow = K.atk; p.powUntil = t + K.dur * 1000;
  bcast(room, { t: 'zsk', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z) });
  for (let at = 500; at < K.dur * 1000; at += K.every) room.actions.push({ at: t + at, fn: () => {
    if (!p.alive) return;
    const foes = targets(room).filter((o) => o !== p && !friendly(p, o) && o.alive && !invis(o, now()) && Math.hypot(o.x - p.x, o.z - p.z) < K.rad + (o.rad || 0)), pts = [];
    if (foes.length) { const o = rand(foes); pts.push([r2(o.x), r2(o.z)]); }
    while (pts.length < K.n) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * K.rad; pts.push([r2(p.x + Math.sin(a) * d), r2(p.z + Math.cos(a) * d)]); }
    bcast(room, { t: 'zsk', id: p.id, bolts: pts, r: K.boltR, d: K.delay / 1000 });
    room.actions.push({ at: now() + K.delay, fn: () => { if (p.alive) for (const [x, z] of pts) areaHit(room, p, x, 0.5, z, K.boltR, K.dmg, K.knock, wk, { flat: 1, maxY: 2.5 }); } });
  } });
  return true;
}
// ---- Diệt quỷ: hiệu ứng phụ của chiêu (hất tung, phá khiên, giảm giáp, mất nhịp) + tăng tốc
function afterHit(room, p, K, hits) {
  const t = now();
  for (const tg of hits) {
    if (!tg.alive) continue;
    if (K.up) knockUp(room, tg, K.up);
    if (K.sbreak) { tg.shieldBroken = true; tg.shield = 0; tg.armor = 0; if (!tg.mob) tg.flags &= ~C.F_BLOCK; }
    if (K.vuln) tg.vulnUntil = t + K.vuln;
    if (K.stagger) tg.nextAtk = Math.max(tg.nextAtk || 0, t + K.stagger);
  }
  if (K.up && hits.length) bcast(room, { t: 'yaup', id: p.id, ids: hits.map((o) => o.id) });
}
function setHaste(room, p, H) {
  const t = now();
  if (H.asp) { p.asp = H.asp; p.aspUntil = t + H.dur * 1000; }
  if (H.spd) { p.buff = { atk: 0, def: 0, spd: H.spd, dur: H.dur }; p.buffUntil = t + H.dur * 1000; }
  bcast(room, { t: 'haste', id: p.id, spd: H.spd || 0, asp: H.asp || 0, dur: H.dur });
}
// Zenitsu E (kiểu chiêu cuối Murad): chớp chém qua lại giữa các kẻ địch trong vùng, bất khả xâm phạm, rồi về chỗ cũ
function useMurad(room, p, K, id, second, yaw) {
  const t = now(), wk = 'sp_' + id + (second ? '.r' : ''), ck = second ? 'rCd' : 'spCd';
  const foes = targets(room).filter((o) => o !== p && !friendly(p, o) && o.alive && !invis(o, t) && Math.hypot(o.x - p.x, o.z - p.z) < K.rad + (o.rad || 0))
    .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  if (!foes.length) return false; // không có ai trong vùng: không tính hồi chiêu
  if (p.veh) dismount(room, p);
  const seq = []; for (let i = 0; i < K.n; i++) seq.push(foes[i % foes.length]);
  const dur = K.n * K.every + 150, ox = p.x, oz = p.z;
  p[ck] = t + K.cd * 1000; p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t; p.nextAtk = t + dur;
  p.godUntil = Math.max(p.godUntil || 0, t + dur); p.ccImmUntil = Math.max(p.ccImmUntil || 0, t + dur);
  bcast(room, { t: 'sp', id: p.id, o: id, r: second ? 1 : 0, x: r2(ox), y: r2(p.y), z: r2(oz), yaw: r2(yaw), k: 'murad', ids: seq.map((o) => o.id), every: K.every / 1000 });
  seq.forEach((tg, i) => room.actions.push({ at: t + 80 + i * K.every, fn: () => {
    if (!p.alive || !tg.alive) return;
    const dx = tg.x - ox, dz = tg.z - oz, d = Math.hypot(dx, dz) || 1;
    damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk);
  } }));
  room.actions.push({ at: t + dur, fn: () => { if (!p.alive) return; if (p.bot) { p.x = ox; p.z = oz; } if (K.haste) setHaste(room, p, K.haste); } });
  return true;
}
// Tanjiro E: thế thủ Tĩnh Thủy Lưu; bấm lần nữa để phản đòn lướt tới
function useStance(room, p, K, id, second, yaw) {
  const t = now(), map = mapOf(room), wk = 'sp_' + id + (second ? '.r' : ''), ck = second ? 'rCd' : 'spCd';
  p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t;
  if (p.stanceUntil > t) { // phản đòn
    p.stanceUntil = 0; p.stDodge = 0; p.stReduce = 0; p[ck] = t + K.cd * 1000; p.nextAtk = t + 450; p.godUntil = Math.max(p.godUntil || 0, t + 350);
    if (p.veh) dismount(room, p);
    const x = p.x, y = p.y, z = p.z, len = S.lineLen(map, x, z, yaw, K.clen);
    bcast(room, { t: 'sp', id: p.id, o: id, r: second ? 1 : 0, x: r2(x), y: r2(y), z: r2(z), yaw: r2(yaw), k: 'counter', len: r2(len) });
    room.actions.push({ at: t + 80, fn: () => { if (!p.alive) return; afterHit(room, p, K, beamHit(room, p, x, y, z, yaw, len, K.cw, K.cdmg, K.cknock, wk)); if (p.bot) { p.x = x + Math.sin(yaw) * len; p.z = z + Math.cos(yaw) * len; S.resolveCircles(map, p, C.PLAYER_R); } } });
    return true;
  }
  p[ck] = t + K.cd * 1000; p.stanceUntil = t + K.dur; p.stDodge = K.dodges; p.stReduce = K.reduce;
  bcast(room, { t: 'sp', id: p.id, o: id, r: second ? 1 : 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), k: 'stance', dur: K.dur / 1000 });
  return true;
}
// Tanjiro C: Vũ Điệu Hinokami – lao xoắn ốc, chém liên hoàn; mục tiêu đơn / cụm nhỏ nhận bạo kích
function useSpiral(room, p, K, m) {
  const t = now(), map = mapOf(room), wk = 'sp_' + p.profile.outfit + '.c', yw = aimYaw(p, m);
  if (p.veh) dismount(room, p);
  p.yaw = yw; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + K.charge + K.time + 250); p.godUntil = Math.max(p.godUntil || 0, t + K.charge + K.time);
  const len0 = S.lineLen(map, p.x, p.z, yw, K.len);
  bcast(room, { t: 'spc', id: p.id, k: 'spiral', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yw), len: r2(len0), ch: K.charge / 1000, tm: K.time / 1000 });
  room.actions.push({ at: t + K.charge, fn: () => {
    if (!p.alive) return;
    const sx = p.x, sz = p.z, sy = p.y, len = S.lineLen(map, sx, sz, yw, K.len), fx = Math.sin(yw), fz = Math.cos(yw);
    const foes = targets(room).filter((o) => !friendly(p, o) && o.alive && !invis(o, now()) && (() => { const dx = o.x - sx, dz = o.z - sz, al = dx * fx + dz * fz; return al > -1 && al < len + 2 && Math.abs(dx * fz - dz * fx) < K.rad + 1.5; })());
    const dm = K.dmg * (foes.length <= 2 ? K.crit : 1);
    for (let i = 0; i < K.hits; i++) room.actions.push({ at: now() + i * K.every, fn: () => {
      if (!p.alive) return;
      const d = len * (i + 1) / K.hits, a = i * 1.9, cx = sx + fx * d + Math.sin(a) * 0.8, cz = sz + fz * d + Math.cos(a) * 0.8;
      areaHit(room, p, cx, sy + 0.9, cz, K.rad, dm, K.knock, wk, { flat: 1 });
    } });
    if (p.bot) { p.x = sx + fx * len; p.z = sz + fz * len; S.resolveCircles(map, p, C.PLAYER_R); }
  } });
  return true;
}
// Zoro C: nhảy cao K.h mét rồi lao tới bổ xuống kẻ địch gần nhất phía trước, nứt đất ở điểm đáp
function useLeapSlash(room, p, K, m) {
  const t = now(), map = mapOf(room), wk = 'sp_' + p.profile.outfit + '.c';
  let yw = aimYaw(p, m), len = K.def, best = Infinity;
  for (const o of targets(room)) {
    if (o === p || friendly(p, o) || !o.alive || invis(o, t)) continue;
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d > K.range + (o.rad || 0)) continue;
    const da = Math.abs(angDiff(Math.atan2(dx, dz), yw)); if (da > 0.9) continue;
    if (d + da * 4 < best) { best = d + da * 4; yw = Math.atan2(dx, dz); len = Math.max(0, d - 0.8); }
  }
  if (p.veh) dismount(room, p);
  len = S.lineLen(map, p.x, p.z, yw, len);
  const air = (2 * Math.sqrt(2 * 24 * K.h)) / 24, x0 = p.x, z0 = p.z, y0 = p.y; // thời gian bay của cú nhảy cao K.h m (trọng lực 24)
  p.yaw = yw; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + air * 1000 + 250);
  bcast(room, { t: 'spc', id: p.id, k: 'leap', x: r2(x0), y: r2(y0), z: r2(z0), yaw: r2(yw), len: r2(len), air: r2(air), h: K.h, r: K.r });
  room.actions.push({ at: t + air * 1000, fn: () => {
    if (!p.alive) return;
    const cx = x0 + Math.sin(yw) * len, cz = z0 + Math.cos(yw) * len;
    explode(room, p, cx, y0 + 0.8, cz, K.r, K.dmg, K.knock, wk, K.c);
    if (p.bot) { p.x = cx; p.z = cz; S.resolveCircles(map, p, C.PLAYER_R); }
  } });
  return true;
}
// Sasuke C: Hỏa độn – thổi lửa liên tục theo hướng nhìn hiện tại
function useBreath(room, p, K, m) {
  const t = now(), wk = 'sp_' + p.profile.outfit + '.c';
  if (p.veh) dismount(room, p);
  p.yaw = aimYaw(p, m); p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + K.dur);
  bcast(room, { t: 'spc', id: p.id, k: 'breath', dur: K.dur / 1000 });
  for (let at = 300; at <= K.dur; at += K.every) room.actions.push({ at: t + at, fn: () => { if (p.alive) coneHit(room, p, p.x, p.z, p.yaw, K.len, K.arc, K.dmg, K.knock, wk); } });
  return true;
}
// Rengoku C: Luyện Ngục – tụ lửa rồi lao bổ chém diện rộng, để lại vùng nhiệt
function useInferno(room, p, K, m) {
  const t = now(), map = mapOf(room), wk = 'sp_' + p.profile.outfit + '.c', yw = aimYaw(p, m);
  if (p.veh) dismount(room, p);
  p.yaw = yw; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + K.charge + 900); p.godUntil = Math.max(p.godUntil || 0, t + K.charge + 500);
  bcast(room, { t: 'spc', id: p.id, k: 'inferno', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yw), ch: K.charge / 1000, leap: K.leap, r: K.r });
  room.actions.push({ at: t + K.charge + 250, fn: () => {
    if (!p.alive) return;
    const lp = S.lineLen(map, p.x, p.z, yw, K.leap), cx = p.x + Math.sin(yw) * lp, cz = p.z + Math.cos(yw) * lp, y = p.y;
    explode(room, p, cx, y + 0.8, cz, K.r, K.dmg, K.knock, wk, K.c);
    bcast(room, { t: 'spc', id: p.id, k: 'infzone', x: r2(cx), z: r2(cz), r: K.r * 0.8, dur: K.zoneDur / 1000 });
    for (let at = K.zoneEvery; at <= K.zoneDur; at += K.zoneEvery) room.actions.push({ at: now() + at, fn: () => { if (p.alive) areaHit(room, p, cx, y + 0.8, cz, K.r * 0.8, K.zoneDmg, 0, wk, { flat: 1, maxY: y + 2.5 }); } });
    if (p.bot) { p.x = cx; p.z = cz; S.resolveCircles(map, p, C.PLAYER_R); }
  } });
  return true;
}
// Tengen C: ẩn thân K.dur giây (ra đòn / dùng chiêu là lộ diện)
function useStealth(room, p, K) {
  const t = now();
  if (p.veh) dismount(room, p);
  p.invisUntil = t + K.dur * 1000;
  bcast(room, { t: 'spc', id: p.id, k: 'stealth', x: r2(p.x), y: r2(p.y), z: r2(p.z), d: K.dur });
  return true;
}
const zYaw = (p, m) => (m && m.y !== undefined && Number.isFinite(+m.y) ? +m.y : p.yaw);
// điểm nhắm: kẻ địch gần hướng nhìn nhất trong K.range, không có thì K.ahead m phía trước
function aimPoint(room, p, K, yaw) {
  const tg = aimFoe(room, p, yaw, K.range), d = tg ? 0 : S.lineLen(mapOf(room), p.x, p.z, yaw, K.ahead);
  return { tg, x: tg ? tg.x : p.x + Math.sin(yaw) * d, z: tg ? tg.z : p.z + Math.cos(yaw) * d };
}
// Naruto Z: K.n phân thân lao tới mục tiêu, lần lượt ném phi tiêu (mỗi phi tiêu trúng quanh K.rad m, bám theo mục tiêu)
function useKageBunshin(room, p, K, m) {
  const t = now(), yaw = zYaw(p, m), A = aimPoint(room, p, K, yaw);
  p.yaw = yaw;
  bcast(room, { t: 'zsk', id: p.id, tg: A.tg ? A.tg.id : 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), tx: r2(A.x), tz: r2(A.z), yaw: r2(yaw) });
  for (let i = 0; i < K.n; i++) room.actions.push({ at: t + K.dash + i * K.every, fn: () => {
    if (!p.alive) return;
    const on = A.tg && A.tg.alive, x = on ? A.tg.x : A.x, z = on ? A.tg.z : A.z, y = on ? A.tg.y || 0 : 0;
    areaHit(room, p, x, y + 0.9, z, K.rad, K.dmg, K.knock, 'sp_foxninja.z', { flat: 1 });
  } });
  return true;
}
// Tengen Z: ném K.n viên đạn mù quanh mục tiêu; nổ gây sát thương và làm mù
function useBlindBomb(room, p, K, m) {
  const t = now(), yaw = zYaw(p, m), A = aimPoint(room, p, K, yaw), pts = [];
  p.yaw = yaw; p.invisUntil = 0;
  for (let i = 0; i < K.n; i++) { const a = yaw + (i - 1) * Math.PI * 2 / (K.n - 1); pts.push(i ? [r2(A.x + Math.sin(a) * K.spread), r2(A.z + Math.cos(a) * K.spread)] : [r2(A.x), r2(A.z)]); }
  bcast(room, { t: 'zsk', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), pts });
  pts.forEach(([x, z], i) => room.actions.push({ at: t + K.fly + i * K.gap, fn: () => {
    bcast(room, { t: 'boom', x, y: 0.4, z, r: K.rad, c: K.c2, g: 1 });
    areaHit(room, p, x, 0.9, z, K.rad, K.dmg, K.knock, 'sp_soundpillar.z', { flat: 1 });
    blindArea(room, p, x, z, K.rad, K.blind);
  } }));
  return true;
}
// làm mù: người chơi tối màn hình; quái / boss / bot chỉ thấy kẻ đứng sát bên (nearestFoe). Không cộng dồn thời gian, boss nửa thời gian
function blindArea(room, p, x, z, r, ms, white) { // white: loá trắng (Vegeta) thay vì tối đen
  const t = now();
  for (const o of targets(room)) {
    if (o === p || !o.alive || friendly(p, o) || o.godUntil > t || o.ccImmUntil > t || o.blindUntil > t || (!white && o.profile && o.profile.outfit === 'soundpillar')) continue; // Tengen miễn nhiễm bom khói
    if (Math.hypot(o.x - x, o.z - z) > r + (o.rad || 0)) continue;
    const d = ms * (o.kind === 'boss' ? 0.5 : 1);
    o.blindUntil = t + d;
    bcast(room, { t: 'blind', id: o.id, d: d / 1000, ...(white ? { w: 1 } : {}) });
  }
}
// bắn trễ vào mục tiêu: Gojo C (bật cao, lộn người rồi bắn Hách) · Sanji C (đá sút cầu lửa)
function useFlipBlast(room, p, K, m) {
  const t = now(), yaw = zYaw(p, m);
  p.yaw = yaw; p.nextAtk = Math.max(p.nextAtk || 0, t + K.delay + 200);
  bcast(room, { t: 'spc', id: p.id, k: K.kind, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), d: K.delay / 1000 });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (!p.alive) return;
    const tg = aimFoe(room, p, p.yaw, K.range), y = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : p.yaw;
    fireWeapon(room, p, y, { k: 'sp', speed: K.speed, life: K.life, grav: 0, r: K.hitR || 0.9, count: 1, spread: 0, jit: 0, aoe: K.aoe, c: K.c, shape: K.shape || 'hach', size: K.size }, K.dmg, K.knock, 'sp_' + p.profile.outfit + '.c', K.range + 4);
  } });
  return true;
}
// Ekko C: lướt K.len m (client tự lướt) rồi gõ nổ ở điểm cuối
// Lucius C: lướt thẳng K.len m chém thương quét qua mọi kẻ địch trên đường, rồi chạy nhanh K.spd trong K.dur giây (client tự lướt)
function useLanceDash(room, p, K, m) {
  const t = now(), map = mapOf(room), yaw = zYaw(p, m), wk = 'sp_' + p.profile.outfit + '.c';
  const sx = p.x, sy = p.y, sz = p.z, len = S.lineLen(map, sx, sz, yaw, K.len), ex = sx + Math.sin(yaw) * len, ez = sz + Math.cos(yaw) * len, T = K.charge + K.time;
  p.cCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t; p.nextAtk = Math.max(p.nextAtk || 0, t + T + 200);
  if (p.veh) dismount(room, p);
  bcast(room, { t: 'spc', id: p.id, k: 'lancedash', x: r2(sx), y: r2(sy), z: r2(sz), yaw: r2(yaw), len: r2(len), d: T / 1000 });
  if (p.bot) { p.x = ex; p.z = ez; S.resolveCircles(map, p, C.PLAYER_R); }
  room.actions.push({ at: t + T, fn: () => {
    if (!p.alive) return;
    beamHit(room, p, sx, sy, sz, yaw, len, K.w, K.dmg, K.knock, wk);
    setHaste(room, p, { spd: K.spd, dur: K.dur });
  } });
  return true;
}
// Lucius Z: cường hoá thương – +K.atk (1 = gấp đôi) sát thương trong K.dur giây
// Zeus Z: bão sấm chớp – K.dur giây, mỗi K.every ms K.n tia sét đánh xuống trong K.rad m quanh Zeus (ưu tiên kẻ địch), trễ K.delay ms
function useStormCall(room, p, K) {
  const t = now(), wk = 'sp_' + p.profile.outfit + '.z';
  bcast(room, { t: 'zsk', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), d: K.dur });
  for (let at = 500; at < K.dur * 1000; at += K.every) room.actions.push({ at: t + at, fn: () => {
    if (!p.alive) return;
    const foes = targets(room).filter((o) => o !== p && !friendly(p, o) && o.alive && !invis(o, now()) && Math.hypot(o.x - p.x, o.z - p.z) < K.rad), pts = [];
    const pool = foes.slice();
    while (pts.length < K.n && pool.length) { const o = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; pts.push([r2(o.x), r2(o.z)]); }
    while (pts.length < K.n) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * K.rad; pts.push([r2(p.x + Math.sin(a) * d), r2(p.z + Math.cos(a) * d)]); }
    bcast(room, { t: 'zeus', k: 'bolts', id: p.id, pts, r: K.boltR, d: K.delay / 1000 });
    room.actions.push({ at: now() + K.delay, fn: () => { if (p.alive) for (const [x, z] of pts) areaHit(room, p, x, 0.5, z, K.boltR, K.dmg, K.knock, wk, { flat: 1, maxY: 2.5, fx: { eff: K.eff } }); } });
  } });
  return true;
}
// Hades Z: lãnh địa địa ngục – K.dur giây, vùng K.rad m quanh chỗ đứng: kẻ địch bị chậm, mỗi K.every ms linh hồn tấn công gây sát thương phép
function useHellRealm(room, p, K) {
  const t = now(), cx = p.x, cz = p.z, wk = 'sp_' + p.profile.outfit + '.z';
  bcast(room, { t: 'zsk', id: p.id, x: r2(cx), y: r2(p.y), z: r2(cz), d: K.dur });
  p.nextAtk = Math.max(p.nextAtk || 0, t + 500);
  for (let at = 400; at < K.dur * 1000; at += 250) room.actions.push({ at: t + at, fn: () => {
    if (!p.alive && at > 600) return;
    const tt = now(), foes = targets(room).filter((o) => o !== p && !friendly(p, o) && o.alive && Math.hypot(o.x - cx, o.z - cz) < K.rad + (o.rad || 0));
    for (const o of foes) { o.slowUntil = Math.max(o.slowUntil || 0, tt + K.slow); }
    if ((at - 400) % K.every === 0) {
      const pts = foes.slice(0, 6).map((o) => [r2(o.x), r2(o.z)]);
      bcast(room, { t: 'hades', k: 'souls', id: p.id, pts, x: r2(cx), z: r2(cz) });
      room.actions.push({ at: tt + 350, fn: () => { for (const o of foes) if (o.alive) damage(room, p, o, K.dmg, Math.sign(o.x - cx) * 0.3, Math.sign(o.z - cz) * 0.3, 2, wk, { flat: 1 }); } });
    }
  } });
  return true;
}
// Tần Thủy Hoàng Z: Thiên Nhãn Đế Uy – tháo bịt mắt (bất tử, miễn khống chế K.ifr ms), K.dur giây: đòn đánh thường thành chưởng bay xa,
// hút máu K.ls sát thương gây ra (sát thương tăng theo chỉ số Tấn công; quái thường chỉ hút một nửa)
function useQinAura(room, p, K) {
  const t = now();
  p.qinZUntil = t + K.dur * 1000;
  if (K.cdAfter && !room.demo) p.zCd = t + (K.dur + K.cd) * 1000; // hết thời gian hiệu lực mới bắt đầu hồi chiêu
  p.godUntil = Math.max(p.godUntil || 0, t + K.ifr); p.ccImmUntil = Math.max(p.ccImmUntil || 0, t + K.ifr); p.stunUntil = 0; p.freezeUntil = 0; p.rootUntil = 0; p.slowUntil = 0;
  bcast(room, { t: 'zsk', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw), d: K.dur });
  return true;
}
// Dương Tiễn C: Hao Thiên Khuyển lao tới cắn mục tiêu (ưu tiên kẻ bị đánh dấu), đuổi theo, trói chân, rồi chạy về bên chủ
function useYangDog(room, p, K, m) {
  const t = now();
  p.cCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0; p.lastAtkAt = t;
  for (const o of room.mobs.values()) if (o.alive && o.kind === 'blackdog' && o.owner === p.id) { o.alive = false; o.deadAt = t; bcast(room, { t: 'mdead', id: o.id, by: 0, exp: 1 }); }
  const a = p.yaw + 0.9, hp = Math.max(1, p.maxHp * K.stat);
  spawnMinion(room, p, 'blackdog', p.x + Math.sin(a) * 2, p.z + Math.cos(a) * 2, p.yaw, undefined, { until: t + K.life, hp, maxHp: hp, dmgMul: (S.baseAtk(p) / C.ATK) * K.stat });
  return true;
}
// Dương Tiễn Z: triệu Thần Long, cưỡi rồng lao tới vị trí chỉ định (client tự bay); rồng quét đường bay hất tung, đáp xuống nổ thần lực
function useYangDragon(room, p, K, m) {
  const t = now(), map = mapOf(room), yaw = zYaw(p, m), wk = 'sp_' + p.profile.outfit + '.z', tg = aimFoe(room, p, yaw, K.range);
  let lx, lz; if (tg) { lx = tg.x; lz = tg.z; } else { const d = S.lineLen(map, p.x, p.z, yaw, K.range * 0.75); lx = p.x + Math.sin(yaw) * d; lz = p.z + Math.cos(yaw) * d; }
  const sx = p.x, sy = p.y, sz = p.z, dist = Math.hypot(lx - sx, lz - sz), ay = Math.atan2(lx - sx, lz - sz); p.yaw = ay;
  if (p.veh) dismount(room, p);
  p.godUntil = Math.max(p.godUntil || 0, t + K.delay + 200); p.nextAtk = Math.max(p.nextAtk || 0, t + K.delay + 300);
  bcast(room, { t: 'zsk', id: p.id, x: r2(sx), y: r2(sy), z: r2(sz), lx: r2(lx), lz: r2(lz), yaw: r2(ay), d: K.delay / 1000 });
  if (p.bot) room.actions.push({ at: t + K.delay, fn: () => { if (p.alive) { p.x = lx; p.z = lz; S.resolveCircles(map, p, C.PLAYER_R); } } });
  room.actions.push({ at: t + K.delay * 0.55, fn: () => { if (!p.alive) return; const h = beamHit(room, p, sx, sy, sz, ay, dist, K.w, K.dmg, K.knock, wk); afterHit(room, p, { up: K.air }, h); } });
  room.actions.push({ at: t + K.delay, fn: () => { if (!p.alive) return; const h = areaHit(room, p, lx, 1, lz, K.rad, K.boom, K.knock2, wk, { flat: 1, maxY: 5 }); afterHit(room, p, { up: K.air }, h); } });
  room.actions.push({ at: t + K.delay + K.wave2Ms, fn: () => { if (!p.alive) return; areaHit(room, p, lx, 1, lz, K.rad * 1.25, K.boom * K.wave2, K.knock2, wk, { flat: 1, maxY: 5 }); bcast(room, { t: 'yj', k: 'wave2', x: r2(lx), z: r2(lz), r: K.rad * 1.25 }); } });
  return true;
}
function useSpearBoost(room, p, K) {
  const t = now(), wk = 'sp_' + p.profile.outfit + '.z'; p.spearN = K.n; p.spearUntil = t + K.dur * 1000; p.spearNext = t + 700; const gen = p.spearGen = (p.spearGen || 0) + 1;
  bcast(room, { t: 'lz', k: 'start', id: p.id, n: K.n, d: K.dur });
  const tick = () => {
    const tn = now();
    if (p.spearGen !== gen) return;
    if (!p.alive || tn >= p.spearUntil) { p.spearUntil = 0; bcast(room, { t: 'lz', k: 'end', id: p.id }); return; }
    if (p.spearN > 0 && tn >= p.spearNext) {
      let tg = null, best = K.range;
      for (const o of targets(room)) { if (friendly(p, o) || invis(o, tn) || o.godUntil > tn) continue; const d = Math.hypot(o.x - p.x, o.z - p.z) - (o.rad || 0) * 0.5; if (d < best) { best = d; tg = o; } }
      if (tg) {
        const idx = K.n - p.spearN; p.spearN--; p.spearNext = tn + K.every; p.lastAtkAt = tn;
        bcast(room, { t: 'lz', k: 'launch', id: p.id, i: idx, tg: tg.id, x: r2(tg.x), z: r2(tg.z) });
        room.actions.push({ at: tn + K.fly, fn: () => { if (!p.alive || !tg.alive) return; const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1; damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk, { flat: 1 }); bcast(room, { t: 'lz', k: 'hit', x: r2(tg.x), y: r2(tg.y || 0), z: r2(tg.z) }); } });
      }
    }
    room.actions.push({ at: tn + 80, fn: tick });
  };
  room.actions.push({ at: t + 80, fn: tick });
  return true;
}
function useEkkoDash(room, p, K, m) {
  const t = now(), yaw = zYaw(p, m), len = S.lineLen(mapOf(room), p.x, p.z, yaw, K.len), ex = p.x + Math.sin(yaw) * len, ez = p.z + Math.cos(yaw) * len;
  p.yaw = yaw; p.nextAtk = Math.max(p.nextAtk || 0, t + K.charge + K.time + 250);
  bcast(room, { t: 'spc', id: p.id, k: 'ekkodash', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), len: r2(len), d: (K.charge + K.time) / 1000 });
  room.actions.push({ at: t + K.charge + K.time, fn: () => { if (p.alive) areaHit(room, p, ex, p.y + 0.9, ez, K.rad, K.dmg, K.knock, 'sp_ekko.c', { flat: 1 }); } });
  return true;
}
// Ekko Z: client tự đưa Ekko về chỗ cái bóng (vị trí K.lag giây trước) và gửi toạ độ; server nổ đất K.rad m quanh đó, hồi K.hpPct máu
function useChronobreak(room, p, K, m) {
  const t = now(), x = +(m && m.px), z = +(m && m.pz);
  if (!Number.isFinite(x) || !Number.isFinite(z) || Math.hypot(x - p.x, z - p.z) > K.maxD) return false;
  const lim = mapOf(room).half, ox = p.x, oz = p.z;
  p.x = clamp(x, -lim, lim); p.z = clamp(z, -lim, lim); p.godUntil = Math.max(p.godUntil || 0, t + K.delay + 100);
  bcast(room, { t: 'zsk', id: p.id, ox: r2(ox), oz: r2(oz), x: r2(p.x), y: r2(p.y), z: r2(p.z), d: K.delay / 1000 });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (!p.alive) return;
    areaHit(room, p, p.x, p.y + 0.6, p.z, K.rad, K.dmg, K.knock, 'sp_ekko.z', { flat: 1 });
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * K.hpPct);
    bcast(room, { t: 'zsk', id: p.id, boom: 1, hp: Math.ceil(p.hp), x: r2(p.x), y: r2(p.y), z: r2(p.z) });
  } });
  return true;
}
// Ngộ Không E: tàng hình K.invis ms (đánh là lộ), để lại 1 phân thân tự chạy tới mục tiêu gần nhất đánh gậy trong K.life ms
function monkeyClone(room, p, K, yaw) {
  const t = now();
  for (const o of room.mobs.values()) if (o.alive && o.kind === 'clone' && o.owner === p.id) { o.alive = false; o.deadAt = t; bcast(room, { t: 'mdead', id: o.id, by: 0, exp: 1 }); } // gọi lại thì thay phân thân cũ
  const n = K.n || 1; // K.n phân thân xếp vòng cung phía trước
  for (let i = 0; i < n; i++) {
    const a = yaw + (n > 1 ? (i / (n - 1) - 0.5) * 2.4 : 0), cl = spawnMinion(room, p, 'clone', p.x + Math.sin(a) * 1.8, p.z + Math.cos(a) * 1.8, yaw, 'mk');
    cl.until = t + K.life; cl.dmgMul = K.mul; cl.nextAtk = t + 300 + i * 120;
  }
  p.invisUntil = t + K.invis;
}
// Ngộ Không Z: xoay gậy K.charge ms (client tự lướt), lướt K.len m quét trúng dọc đường, giáng gậy nổ K.endR m ở điểm đáp
function useRuyiSpin(room, p, K, m) {
  const t = now(), yaw = zYaw(p, m), map = mapOf(room), wk = 'sp_' + p.profile.outfit + '.z';
  if (p.veh) dismount(room, p);
  p.yaw = yaw; p.nextAtk = Math.max(p.nextAtk || 0, t + K.charge + K.time + 250); p.invisUntil = 0;
  bcast(room, { t: 'zsk', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw) });
  room.actions.push({ at: t + K.charge, fn: () => {
    if (!p.alive) return;
    const x = p.x, y = p.y, z = p.z, len = S.lineLen(map, x, z, yaw, K.len), ex = x + Math.sin(yaw) * len, ez = z + Math.cos(yaw) * len;
    beamHit(room, p, x, y + 0.9, z, yaw, len, K.w, K.dmg, K.knock, wk);
    if (p.bot) { p.x = ex; p.z = ez; S.resolveCircles(map, p, C.PLAYER_R); }
    room.actions.push({ at: now() + K.time + 40, fn: () => { if (p.alive) explode(room, p, ex, y + 0.8, ez, K.endR, K.endDmg, K.endKnock, wk, K.c, { vfx: 'ruyi' }); } });
  } });
  return true;
}
// Châu Tinh Trì C: đòn đầu tiên trúng người trong thế thủ bị vô hiệu → lướt tới (trong K.reach m) đánh trả kẻ ra đòn
function counterStrike(room, p, att, wk) {
  const K = (SPECIALS[p.profile.outfit] || {}).kc, t = now(); p.counterUntil = 0; if (!K) return;
  bcast(room, { t: 'hit', a: att.id, v: p.id, d: 0, b: 0, g: 1, hp: Math.ceil(p.hp), sh: Math.round(p.shield || 0), kx: 0, kz: 0, st: 0, w: wk, ps: '🔄 PHẢN ĐÒN' });
  const sx = p.x, sz = p.z, d = Math.hypot(att.x - sx, att.z - sz), yaw = Math.atan2(att.x - sx, att.z - sz);
  if (d > 1.6 && d <= K.reach) pullTo(room, p, att.x - Math.sin(yaw) * 1.3, att.z - Math.cos(yaw) * 1.3, 150);
  p.godUntil = Math.max(p.godUntil || 0, t + 500); p.yaw = yaw; p.nextAtk = Math.max(p.nextAtk || 0, t + 400);
  bcast(room, { t: 'spc', id: p.id, k: 'counterhit', x: r2(sx), y: r2(p.y), z: r2(sz), tx: r2(att.x), tz: r2(att.z), yaw: r2(yaw), far: d > K.reach ? 1 : 0 });
  room.actions.push({ at: t + 160, fn: () => { if (p.alive && att.alive) areaHit(room, p, att.x, (att.y || 0) + 0.9, att.z, K.rad, K.dmg, K.knock, 'sp_' + p.profile.outfit + '.c', { flat: 1 }); } });
}
// Tần Thủy Hoàng C: đòn đầu tiên trúng trong cửa sổ đỡ bị triệt tiêu (không mất máu, không dính khống chế), loé vàng tại điểm va chạm,
// sóng chấn động K.rad m quanh thân rồi chưởng phản công thẳng vào kẻ ra đòn (trong K.reach m, kể cả đánh từ xa)
function qinCounter(room, p, att, wk) {
  const K = SPECIALS.qinshi.kc, t = now(); p.qinParry = 0;
  bcast(room, { t: 'hit', a: att.id, v: p.id, d: 0, b: 0, g: 1, hp: Math.ceil(p.hp), sh: Math.round(p.shield || 0), kx: 0, kz: 0, st: 0, w: wk, ps: '🛡️ BÁ THỂ PHẢN CHẤN' });
  p.godUntil = Math.max(p.godUntil || 0, t + K.safe); p.ccImmUntil = Math.max(p.ccImmUntil || 0, t + K.safe); p.stunUntil = 0; p.freezeUntil = 0; p.rootUntil = 0; p.slowUntil = 0;
  const yaw = Math.atan2(att.x - p.x, att.z - p.z), d = Math.hypot(att.x - p.x, att.z - p.z); p.yaw = yaw; p.nextAtk = Math.min(p.nextAtk || 0, t + 250);
  bcast(room, { t: 'qin', k: 'parry', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), tx: r2(att.x), ty: r2(att.y || 0), tz: r2(att.z), yaw: r2(yaw), far: d > K.rad ? 1 : 0 });
  const wkc = 'sp_qinshi.c';
  room.actions.push({ at: t + 90, fn: () => {
    if (!p.alive) return;
    areaHit(room, p, p.x, (p.y || 0) + 0.9, p.z, K.rad, K.dmg, K.knock, wkc, { flat: 1, skip: new Set([att.id]) }); // sóng chấn động quanh thân
    if (att.alive && d <= K.reach && !friendly(p, att)) damage(room, p, att, K.ctr, Math.sin(yaw), Math.cos(yaw), K.knock, wkc); // chưởng phản công
  } });
}
// Châu Tinh Trì Z: Như Lai thần chưởng – bật cao, đạp con hạc, lao xuống (client tự nhảy/lao), bàn tay Phật giáng xuống quanh người: sát thương lớn + hất tung trong K.rad m
function useBuddhaPalm(room, p, K, m) {
  const t = now(), yaw = zYaw(p, m), x = p.x, z = p.z;
  p.yaw = yaw; p.nextAtk = Math.max(p.nextAtk || 0, t + K.delay + 300); p.godUntil = Math.max(p.godUntil || 0, t + K.delay);
  bcast(room, { t: 'zsk', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), tx: r2(x), tz: r2(z), yaw: r2(yaw), d: K.delay / 1000 });
  room.actions.push({ at: t + K.delay, fn: () => {
    if (!p.alive) return;
    const hs = areaHit(room, p, p.x, 1, p.z, K.rad, K.dmg, K.knock, 'sp_' + p.profile.outfit + '.z', { flat: 1, maxY: 8, fx: { eff: { stun: K.air } } }); // đáp xuống chỗ đang đứng
    for (const o of hs) if (o.alive) knockUp(room, o, K.air, K.launch); // hất tung K.air ms (bay lên rơi xuống đúng 2 giây)
  } });
  return true;
}
function useC(room, p, m) {
  { const r = asPossessed(p, () => useC(room, p, m)); if (r !== null) return r; }
  const K = (SPECIALS[p.profile.outfit] || {}).kc, t = now();
  if (!K || (silenced(p) && !K.anyCc)) return false;
  if (K.kind === 'flipmark' && p.hlMark && p.hlMark.until > t) return lotusLeap(room, p, K);
  if (t < (p.cCd || 0) - 300) return false;
  if (K.kind === 'flipmark') return lotusFlip(room, p, K, m);
  if (K.kind === 'blinkslash') return useBlinkC(room, p, K, m);
  if (K.kind === 'tojiblink') return useTojiBlink(room, p, K, m);
  if (K.charges && H.c[K.kind]) return H.c[K.kind](room, p, K, m); // chiêu C nhiều lượt của heroes.js (Akaza): tự đếm lượt, hết lượt mới hồi chiêu
  if (K.needTitan && !titanOn(p)) return false; // Eren: C chỉ dùng khi đang là Titan
  p.cCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0;
  if (H.c[K.kind]) return H.c[K.kind](room, p, K, m); // chiêu C của nhóm nhân vật mới (heroes.js)
  if (K.kind === 'flipblast' || K.kind === 'fireshot') return useFlipBlast(room, p, K, m);
  if (K.kind === 'counter') { p.counterUntil = t + K.dur; bcast(room, { t: 'spc', id: p.id, k: 'counter', x: r2(p.x), y: r2(p.y), z: r2(p.z), d: K.dur / 1000 }); return true; } // Châu Tinh Trì: thế phản đòn
  if (K.kind === 'ekkodash') return useEkkoDash(room, p, K, m);
  if (K.kind === 'titanpunch') return titanPunch(room, p, K, m);
  if (K.kind === 'yonew') return yoneSlash(room, p, K, m);
  if (K.kind === 'spindash') return spinDash(room, p, K, m);
  if (K.kind === 'lancedash') return useLanceDash(room, p, K, m);
  if (K.kind === 'yjdog') return useYangDog(room, p, K, m);
  if (K.kind === 'qinparry') { // Tần Thủy Hoàng C: thế Bá Thể – trong K.win ms, đòn đầu tiên trúng người bị triệt tiêu rồi phản chấn
    p.qinParry = t + K.win; p.nextAtk = Math.max(p.nextAtk || 0, t + K.win); p.flags &= ~C.F_BLOCK;
    bcast(room, { t: 'spc', id: p.id, k: 'qinparry', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw), d: K.win / 1000 });
    return true;
  }
  if (K.kind === 'hellgate') { // Hades C: mở cổng địa ngục, triệu hồi K.n chiến binh linh hồn (gọi lại thì thay nhóm cũ)
    p.cCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0;
    for (const o of room.mobs.values()) if (o.alive && o.kind === 'soulw' && o.owner === p.id) { o.alive = false; o.deadAt = t; bcast(room, { t: 'mdead', id: o.id, by: 0, exp: 1 }); }
    bcast(room, { t: 'spc', id: p.id, k: 'hellgate', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw) });
    for (let i = 0; i < K.n; i++) { const a = p.yaw + Math.PI * (0.35 + 0.65 * (i / Math.max(1, K.n - 1))) * (i % 2 ? 1 : -1) * 0.8 + 0.6; spawnMinion(room, p, 'soulw', p.x + Math.sin(a) * 2.4, p.z + Math.cos(a) * 2.4, p.yaw, String(i)); }
    return true;
  }
  if (K.kind === 'zeusshield') { // Zeus C: khiên sấm chớp chặn mọi sát thương K.dur giây
    p.cCd = t + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0; p.godUntil = Math.max(p.godUntil || 0, t + K.dur * 1000);
    bcast(room, { t: 'spc', id: p.id, k: 'zshield', x: r2(p.x), y: r2(p.y), z: r2(p.z), d: K.dur });
    return true;
  }
  if (K.kind === 'godspeed') return raiLine(room, p, K, m);
  if (K.kind === 'leapslash') return useLeapSlash(room, p, K, m);
  if (K.kind === 'spiral') return useSpiral(room, p, K, m);
  if (K.kind === 'inferno') return useInferno(room, p, K, m);
  if (K.kind === 'breath') return useBreath(room, p, K, m);
  if (K.kind === 'stealth') return useStealth(room, p, K);
  if (K.kind === 'zedspin') return useZedSpin(room, p, K);
  if (K.kind === 'hover') { p.hover = !p.hover; bcast(room, { t: 'spc', id: p.id, on: p.hover ? 1 : 0 }); return true; } // Phi Giáp: bật/tắt bay
  if (K.kind === 'stomp') { // Alistar: dậm chân – sát thương mọi mục tiêu quanh người K.rad m
    bcast(room, { t: 'spc', id: p.id, k: 'stomp', x: r2(p.x), y: r2(p.y), z: r2(p.z) });
    room.actions.push({ at: t + 120, fn: () => { if (p.alive) areaHit(room, p, p.x, p.y + 0.6, p.z, K.rad, K.dmg, K.knock, 'sp_' + p.profile.outfit + '.c', { flat: 1 }); } });
    return true;
  }
  if (K.kind === 'lsshield') { // Lee Sin: giáp bằng K.pct máu tối đa
    p.armor = Math.round(p.maxHp * K.pct); p.armorUntil = t + K.dur * 1000;
    bcast(room, { t: 'spc', id: p.id, a: p.armor, d: K.dur });
    return true;
  }
  if (K.kind === 'thorarmor') { // Thor C: sấm sét bao bọc cơ thể K.dur giây – giảm K.red mọi sát thương nhận vào (damage() đọc p.dr / p.drUntil)
    p.dr = K.red; p.drUntil = t + K.dur * 1000; p.drTxt = '⚡ GIÁP SẤM';
    bcast(room, { t: 'spc', id: p.id, k: 'tarmor', x: r2(p.x), y: r2(p.y), z: r2(p.z), d: K.dur });
    return true;
  }
  if (K.kind !== 'windwall') bcast(room, { t: 'spc', id: p.id, x: r2(p.x), z: r2(p.z) });
  const wkc = 'sp_' + p.profile.outfit + '.c';
  if (K.kind === 'domain') { // Gojo: bành trướng lãnh địa – sau K.delay ms vòm khép lại, kẻ địch trong bán kính K.rad bị nhồi thông tin (choáng + câm + đứng im)
    const cx = p.x, cz = p.z; p.godUntil = Math.max(p.godUntil || 0, t + K.delay + 400);
    room.actions.push({ at: t + K.delay, fn: () => { if (p.alive) areaHit(room, p, cx, p.y + 0.9, cz, K.rad, K.dmg, K.knock, wkc, { flat: 1, fx: undefined }); } });
    return true;
  }
  if (K.kind === 'windwall') { // Yasuo: tường gió chặn mọi sát thương bay qua
    const yw = Number.isFinite(+(m && m.y)) && m && m.y !== undefined ? +m.y : p.yaw, cx = p.x + Math.sin(yw) * K.dist, cz = p.z + Math.cos(yw) * K.dist, h = K.width / 2, px = Math.cos(yw), pz = -Math.sin(yw);
    p.yaw = yw; p.nextAtk = Math.max(p.nextAtk || 0, t + K.rise + 150);
    bcast(room, { t: 'spc', id: p.id, x: r2(cx), z: r2(cz), yaw: r2(yw), w: K.width, d: K.dur, rise: K.rise / 1000 }); // chém kiếm từ dưới lên → tường gió hiện ra
    room.actions.push({ at: t + K.rise, fn: () => { (room.walls = room.walls || []).push({ owner: p, x1: cx - px * h, z1: cz - pz * h, x2: cx + px * h, z2: cz + pz * h, until: now() + K.dur * 1000 }); } });
    return true;
  }
  if (K.kind === 'ackerman' || K.kind === 'godki') { p.pow = K.atk; p.powUntil = t + K.dur * 1000; if (K.spd) setHaste(room, p, { spd: K.spd, dur: K.dur }); return true; } // Levi: +100% tấn công · Beerus: +50% tấn công
  room.actions.push({ at: t + K.delay, fn: () => { if (p.alive) areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, 'sp_domixi.c', { flat: 1 }); } });
  return true;
}
// Viego đang nhập xác: tung chiêu Q / E / C theo nhân vật bị nhập (đổi tạm outfit như Sylas dùng chiêu cướp được)
function asPossessed(p, fn) {
  if (!p.poss || !p.poss.o || p.possIn || p.poss.until <= now()) return null;
  const own = p.profile.outfit; p.profile.outfit = p.poss.o; p.possIn = true;
  try { return fn(); } finally { p.profile.outfit = own; p.possIn = false; }
}
// Goku phím G – Kaioken: mỗi lần bấm +1 cấp (tối đa K.max), đốt máu; không hết hạn – mất khi bị hạ
function kaioken(room, p) {
  const K = (SPECIALS[p.profile.outfit] || {}).g;
  if (!K || K.kind !== 'kaioken' || silenced(p)) return;
  p.gCd = now() + (room.demo ? DEMO_CD : K.cd * 1000); p.invisUntil = 0;
  p.kaio = Math.min(K.max, (p.kaio || 0) + 1); p.hp = Math.max(1, p.hp - p.maxHp * K.hpCost);
  bcast(room, { t: 'kaio', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), lv: p.kaio, hp: Math.ceil(p.hp) });
}
function useSpecial(room, p, yaw, second, want, m) {
  { const r = asPossessed(p, () => useSpecial(room, p, yaw, second, want, m)); if (r !== null) return r; }
  const id = p.profile.outfit; let K = SPECIALS[id];
  if (K && second) K = K.r;
  if (!K || silenced(p)) return false;
  if (K.kind === 'rush') return useRush(room, p, id, K, yaw, second, want);
  if (K.kind === 'blink') return useBlink(room, p, K, second, m);
  if (K.kind === 'odmfly') return titanOn(p) ? false : useFly(room, p, id, K, second); // đang là Titan: không dùng bộ cơ động
  if (K.kind === 'buff' && K.titan && titanOn(p)) return endTitan(room, p); // bấm E lần nữa: Eren chui ra khỏi gáy Titan
  if (K.kind === 'sonic') return useSonic(room, p, K, yaw);
  if (K.kind === 'beast') return summonBear(room, p, K, id, second, yaw);
  if (K.kind === 'stance') return useStance(room, p, K, id, second, yaw);
  if (K.kind === 'murad') return useMurad(room, p, K, id, second, yaw);
  if (K.kind === 'zedshadow') return useZedShadow(room, p, K, yaw);
  if (K.kind === 'soul') return useSoul(room, p, K, yaw);
  if (K.kind === 'smoke') return lotusSmoke(room, p, K);
  if (H.sp[K.kind]) return H.sp[K.kind](room, p, K, yaw, second, m); // Q/E của nhóm nhân vật mới (heroes.js)
  const t = now(), map = mapOf(room), wk = 'sp_' + id + (second ? '.r' : '');
  p[second ? 'rCd' : 'spCd'] = t + K.cd * 1000; p.invisUntil = 0; p.yaw = yaw; p.lastAtkAt = t;
  if (K.stackQ) p.yaDashAt = t; // Yasuo E: bấm Q trong lúc lướt → Q xoay vòng
  if (p.veh && (K.kind === 'dash' || K.kind === 'buff')) dismount(room, p);
  const msg = { t: 'sp', id: p.id, o: id, r: second ? 1 : 0, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw) };
  if (p.castStolen) msg.st = 1;
  if (id === 'sylas') petricite(p, 1);
  if (K.kind === 'beam' && K.hold) { // chưởng giữ phím tụ lực (Goku phím Q, Goku SSJ4 phím E): pw 0..1 theo thời gian giữ, bot tụ vừa phải
    const pw = p.chgAt && t - p.chgAt < 60000 ? clamp((t - p.chgAt) / (K.hold * 1000), 0, 1) : p.bot ? 0.3 : 0, mix = (a, b) => a + (b - a) * pw; p.chgAt = 0;
    K = { ...K, dmg: Math.round(mix(K.dmg, K.dmgMax)), w: mix(K.w, K.wMax), knock: mix(K.knock, K.knockMax) };
    Object.assign(msg, { fc: K.c, fw: r2(K.w), fl: K.len, pw: r2(pw) });
  }
  if (K.kind === 'beam' && p.form && SAIYAN.outfits[id]) { // Saiyan: mỗi dạng chưởng to hơn, dài hơn, đổi màu theo hào quang
    const F = S.formsOf(id)[p.form];
    K = { ...K, c: F.aura, w: K.w * (1 + 0.35 * p.form), len: K.len + 5 * p.form, ki: Math.max(K.ki || 0, p.form >= 2 ? 2 : 1) };
    Object.assign(msg, { fc: K.c, fw: r2(K.w), fl: K.len });
  }
  if (K.formC && p.form && SAIYAN.outfits[id]) { K = { ...K, c: S.formsOf(id)[p.form].aura }; msg.fc = K.c; } // Vegeta E: chỉ đổi màu chưởng theo dạng
  const gear = id === 'strawhat' ? p.form || 0 : 0;
  if (gear && K.kind === 'cone') {
    const G = S.GEAR[gear];
    K = { ...K, dmg: K.dmg * (G.dmg || 1), knock: K.knock * (G.knock || 1), len: K.len + (G.len || 0), arc: K.arc * (G.arc || 1), hits: (K.hits || 1) + (K.fx === 'giantfist' ? 0 : G.hits || 0), every: (K.every || 0) * (G.every || 1) };
    msg.gear = gear;
  }
  if (K.ccImm) { p.ccImmUntil = t + K.ccImm; p.stunUntil = 0; p.freezeUntil = 0; p.slowUntil = 0; p.rootUntil = 0; }
  if (K.recast) { // Chidori: dùng liền K.recast lần rồi mới hồi chiêu
    if (t - (p.reAt || 0) > 6000) p.reN = 0;
    p.reAt = t; p.reN = (p.reN || 0) + 1;
    if (p.reN < K.recast) { p[second ? 'rCd' : 'spCd'] = t + (K.gap || 750); msg.re = K.recast - p.reN; } else p.reN = 0;
  }
  const later = (ms, fn) => room.actions.push({ at: now() + ms, fn: () => { if (p.alive) fn(); } });
  if (K.haste && K.kind !== 'dash') setHaste(room, p, K.haste);
  const heal = () => { if (K.heal || K.healPct) { p.hp = Math.min(p.maxHp, p.hp + (K.healPct ? p.maxHp * K.healPct : K.heal * C.DMGX)); msg.hp = p.hp; } };
  const times = (n, first, every, fn) => { for (let i = 0; i < n; i++) later(first + i * every, fn); };
  switch (K.kind) {
    case 'empower': // Tryndamere Q: mọi đòn chí mạng trong K.dur giây
      p.critUntil = t + K.dur * 1000; msg.d = K.dur;
      break;
    case 'buff':
      if (K.stack) { p.pow = K.atk; p.powUntil = t + K.dur * 1000; break; } // buff riêng (Kafka: +100% tấn công), cộng dồn với biến thân
      p.buff = K; p.buffUntil = t + K.dur * 1000; heal();
      if (K.cc) p.ccImmUntil = t + K.dur * 1000;
      if (K.titan) { p.rad = K.hitR; p.h = K.hitH; p.godUntil = Math.max(p.godUntil || 0, t + 900); p.hover = false; if (p.veh) dismount(room, p); } // Titan khổng lồ: hitbox to, bất tử lúc hoá thân
      if (K.burst) { bcast(room, { t: 'boom', x: r2(p.x), y: r2(p.y), z: r2(p.z), r: K.burst.r, c: K.c, g: 1 }); areaHit(room, p, p.x, p.y + 0.6, p.z, K.burst.r, K.burst.dmg, K.burst.knock, wk); } // Quái vật số 8: sóng chấn khi biến thân
      if (K.hpCost) { p.hp = Math.max(1, p.hp - p.maxHp * K.hpCost); msg.hp = Math.ceil(p.hp); } // đốt máu
      break;
    case 'timewinder': { // Ekko Q: thiết bị thời gian bay ra K.len m rồi quay về Ekko – trúng cả lượt đi lẫn lượt về
      const len = S.lineLen(map, p.x, p.z, yaw, K.len), x0 = p.x, z0 = p.z, ex = x0 + Math.sin(yaw) * len, ez = z0 + Math.cos(yaw) * len, out = (len / K.speed) * 1000;
      msg.len = r2(len);
      later(out, () => beamHit(room, p, x0, p.y + 0.9, z0, yaw, len, K.w, K.dmg, K.knock, wk));
      later(out + K.hold, () => later((Math.hypot(p.x - ex, p.z - ez) / K.speed) * 1000, () => {
        const dx = p.x - ex, dz = p.z - ez, d = Math.hypot(dx, dz);
        if (d > 0.3) beamHit(room, p, ex, p.y + 0.9, ez, Math.atan2(dx, dz), d, K.w, K.dmg, K.knock, wk);
      }));
      break;
    }
    case 'ekkozone': { // Ekko E: vùng K.rad m phía trước, chỉ Ekko thấy; sau K.arm ms, Ekko bước vào vùng (trong K.win ms) → giáp ảo, kẻ địch trong vùng bị choáng
      const d = S.lineLen(map, p.x, p.z, yaw, K.dist), cx = p.x + Math.sin(yaw) * d, cz = p.z + Math.cos(yaw) * d, until = t + K.arm + K.win;
      if (p.conn) send(p, { t: 'ekz', x: r2(cx), z: r2(cz), r: K.rad, arm: K.arm / 1000, win: K.win / 1000 });
      const check = () => {
        if (!p.alive) return;
        const tt = now();
        if (tt > until) { if (p.conn) send(p, { t: 'ekz', off: 1 }); return; }
        if (Math.hypot(p.x - cx, p.z - cz) > K.rad) { room.actions.push({ at: tt + 100, fn: check }); return; }
        p.armor = Math.round(p.maxHp * K.pct); p.armorUntil = tt + K.shield * 1000;
        bcast(room, { t: 'ekzx', id: p.id, x: r2(cx), z: r2(cz), r: K.rad, a: p.armor, d: K.shield });
        areaHit(room, p, cx, p.y + 0.9, cz, K.rad, K.dmg, K.knock, wk, { flat: 1 });
      };
      room.actions.push({ at: t + K.arm, fn: check });
      break;
    }
    case 'amaterasu': { // lửa đen bám theo mục tiêu, cháy dữ dội
      let tg = null, best = Infinity;
      for (const o of targets(room)) {
        if (friendly(p, o) || invis(o, t)) continue;
        const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d > K.range) continue;
        const da = Math.abs(angDiff(Math.atan2(dx, dz), yaw));
        if (da < 1.2 && da * 10 + d < best) { best = da * 10 + d; tg = o; }
      }
      let fx = tg ? tg.x : p.x + Math.sin(yaw) * 10, fz = tg ? tg.z : p.z + Math.cos(yaw) * 10;
      msg.tg = tg ? tg.id : 0; msg.pt = [r2(fx), r2(fz)];
      times(K.ticks, 300, K.every, () => {
        if (tg && tg.alive) { fx = tg.x; fz = tg.z; }
        areaHit(room, p, fx, 1, fz, K.rad, K.dmg, K.knock, wk, { maxY: 3 });
      });
      break;
    }
    case 'crow': { // phân thân quạ: ảo ảnh đánh lạc hướng + tàng hình
      p.invisUntil = t + K.dur; p.cloakUntil = t + K.dur;
      for (let i = 0; i < K.n; i++) { const a = yaw + (i - (K.n - 1) / 2) * (6.28 / K.n); spawnMinion(room, p, 'decoy', p.x + Math.sin(a) * 1.8, p.z + Math.cos(a) * 1.8, yaw); }
      break;
    }
    case 'chargeorb': { // Beerus: giữ càng lâu cầu càng to, tối đa 200% sát thương · Tần Thủy Hoàng: long chưởng 3 mốc tụ lực (thường · nửa · cực đại)
      let pw = p.chgAt && t - p.chgAt < 10000 ? clamp((t - p.chgAt) / (K.hold * 1000), 0, 1) : 0.5; p.chgAt = 0;
      if (K.stages) pw = pw >= 1 ? 1 : pw >= 0.5 ? 0.5 : 0;
      const zb = K.zMul && p.qinZUntil > t ? K.zMul : 1; // đang Thiên Nhãn: chưởng mạnh hơn, nổ rộng hơn
      const size = K.size0 ? (K.size0 + pw * K.sizeK) * (zb > 1 ? 1.2 : 1) : 1.1 + pw * 3.2; msg.pw = r2(pw); if (zb > 1) msg.zb = 1;
      const P = K.shape ? { k: 'sp', speed: K.speed + pw * 6, life: K.life, grav: 0, r: 0.5 * size, count: 1, spread: 0, aoe: K.aoe0 + pw * K.aoeK + (zb > 1 ? 1.5 : 0), c: K.c, shape: K.shape, size, pierce: 0 }
        : { k: 'sp', speed: 24 - pw * 8, life: 2.4, grav: 0, r: 0.45 * size, count: 1, spread: 0, aoe: 3.5 + pw * 6, c: K.c, shape: '', size, pierce: 0 };
      if (K.stages) p.nextAtk = t + 350;
      later(K.at || 180, () => fireWeapon(room, p, yaw, P, K.dmg * (1 + pw) * zb, K.knock * (1 + pw * 0.6), wk, K.shape ? K.speed * K.life : 50));
      break;
    }
    case 'yjslash': { // Dương Tiễn Q (3 lần như Aatrox): 1 chém cung · 2 đâm xuyên · 3 giáng thương hất tung; trúng tích Thần lực
      const st = K.recast - (msg.re || 0), emp = st === 2 && (p.yjEmp || 0) > t; msg.st = st; msg.emp = emp ? 1 : 0; p.nextAtk = t + 300;
      if (emp) p.yjEmp = 0;
      later(K.delay + (st === 3 ? 120 : 0), () => {
        const objs = (h) => [...h].map((x) => (typeof x === 'object' ? x : room.players.get(x) || room.mobs.get(x))).filter(Boolean);
        let hits;
        if (st === 1) hits = objs(meleeHit(room, p, yaw, { dmg: K.dmg, range: K.range, arc: K.arc, knock: K.knock }, wk));
        else if (st === 2) hits = objs(beamHit(room, p, p.x, p.y, p.z, yaw, emp ? K.len2 : K.thr.len, emp ? K.w2 : K.thr.w, K.dmg * (emp ? K.mult2 : K.thr.mult), K.knock + 3, wk));
        else { const fx = p.x + Math.sin(yaw) * K.slam.fwd, fz = p.z + Math.cos(yaw) * K.slam.fwd; hits = objs(areaHit(room, p, fx, 1, fz, K.slam.rad, K.dmg * K.slam.mult, K.knock + 6, wk, { flat: 1, maxY: 3 })); afterHit(room, p, { up: K.slam.up }, hits); }
        if (!hits.length) return;
        const tn = now(); p.yjPow = Math.min(5, ((p.yjPowUntil || 0) > tn ? p.yjPow || 0 : 0) + hits.length); p.yjPowUntil = tn + 8000;
        bcast(room, { t: 'yj', k: 'pow', id: p.id, n: p.yjPow });
        if (st === 1 && hits.some((h) => !h.mob)) { p.yjEmp = tn + K.empWin; bcast(room, { t: 'yj', k: 'emp', id: p.id, d: K.empWin / 1000 }); }
      });
      break;
    }
    case 'yjeye': { // Dương Tiễn E: Thiên Nhãn – thần quang xuyên thẳng, làm chậm và đánh dấu
      p.nextAtk = t + 500; msg.len = K.len;
      later(K.delay, () => {
        const hits = beamHit(room, p, p.x, p.y, p.z, yaw, K.len, K.w, K.dmg, K.knock, wk, { eff: K.eff }), tn = now();
        for (const h of hits) if (h.alive) { h.yjMark = tn + K.mark; h.yjBy = p.id; }
        if (hits.length) bcast(room, { t: 'yj', k: 'mark', ids: hits.filter((h) => h.alive).map((h) => h.id), d: K.mark / 1000 });
      });
      break;
    }
    case 'darkblade': { // Hades Q: cường hoá kiếm – hút K.pct sát thương gây ra trong K.dur giây
      p.lsUntil = t + K.dur * 1000; p.lsPct = K.pct; msg.d = K.dur;
      break;
    }
    case 'hadeschain': { // Hades E: xích ma thuật trói kẻ địch đầu tiên trên đường thẳng, kéo lại nếu bỏ chạy, hết giờ nổ
      let tg = null, best = Infinity;
      const sx = Math.sin(yaw), sz = Math.cos(yaw);
      for (const o of targets(room)) {
        if (friendly(p, o) || invis(o, t) || o.godUntil > t) continue;
        const dx = o.x - p.x, dz = o.z - p.z, along = dx * sx + dz * sz;
        if (along < 0 || along > K.range + (o.rad || 0) || Math.abs(dx * sz - dz * sx) > K.w + (o.rad || 0)) continue;
        if (along < best) { best = along; tg = o; }
      }
      msg.len = K.range; msg.tg = tg ? tg.id : 0;
      if (!tg) break;
      const ax = tg.x, az = tg.z, end = t + K.bind; msg.ax = r2(ax); msg.az = r2(az); msg.d = K.bind / 1000;
      p.hFocus = { id: tg.id, until: t + K.bind + 3000 };
      if (tg.mob) tg.stunUntil = Math.max(tg.stunUntil || 0, t + 300);
      const tick = () => {
        if (!tg.alive || !p.alive) return;
        const tt = now();
        if (tt >= end) { bcast(room, { t: 'hades', k: 'chainboom', x: r2(tg.x), z: r2(tg.z), r: K.rad }); areaHit(room, p, tg.x, (tg.y || 0) + 0.9, tg.z, K.rad, K.dmg, K.knock, wk, { flat: 1, fx: { eff: K.eff } }); return; }
        if (Math.hypot(tg.x - ax, tg.z - az) > K.leash) { pullTo(room, tg, ax, az, 220); bcast(room, { t: 'hades', k: 'yank', id: tg.id }); }
        room.actions.push({ at: tt + 120, fn: tick });
      };
      room.actions.push({ at: t + 120, fn: tick });
      break;
    }
    case 'zeusbolt': { // Zeus Q: ném tia sét vào kẻ địch gần hướng nhìn nhất → sau K.delay ms giật trúng, choáng
      const tg = aimFoe(room, p, yaw, K.range);
      let tx, tz;
      if (tg) { tx = tg.x; tz = tg.z; } else { const d = Math.min(K.range * 0.6, S.lineLen(map, p.x, p.z, yaw, K.range * 0.6)); tx = p.x + Math.sin(yaw) * d; tz = p.z + Math.cos(yaw) * d; }
      msg.tx = r2(tx); msg.tz = r2(tz); msg.tg = tg ? tg.id : 0; p.nextAtk = t + K.delay + 150;
      later(K.delay, () => {
        const ex = tg && tg.alive ? tg.x : tx, ez = tg && tg.alive ? tg.z : tz;
        areaHit(room, p, ex, tg && tg.alive ? tg.y + 0.9 : 0.9, ez, 1.6, K.dmg, K.knock, wk, { flat: 1, fx: { eff: K.eff } });
      });
      break;
    }
    case 'zeusspear': { // Zeus E: giữ phím tụ lực (p.chgAt), thả ra phi tia sét vàng kim xuyên thấu – tụ càng lâu tia càng to, sát thương chuẩn càng lớn
      const pw = p.chgAt && t - p.chgAt < 10000 ? clamp((t - p.chgAt) / (K.hold * 1000), 0, 1) : 0.35; p.chgAt = 0;
      const W = K.wMin + (K.wMax - K.wMin) * pw, D = Math.round(K.dmgMin + (K.dmgMax - K.dmgMin) * pw);
      p.nextAtk = t + 500; msg.pw = r2(pw);
      later(200, () => {
        if (!p.alive) return;
        const yy = p.bot ? yaw : p.yaw, x0 = p.x, z0 = p.z, len = S.lineLen(map, x0, z0, yy, K.len), sx = Math.sin(yy), sz = Math.cos(yy);
        bcast(room, { t: 'zeus', k: 'spear', id: p.id, x: r2(x0), y: r2(p.y), z: r2(z0), yaw: r2(yy), len: r2(len), w: r2(W), pw: r2(pw) });
        for (const tg of targets(room)) {
          if (friendly(p, tg)) continue;
          const dx = tg.x - x0, dz = tg.z - z0, along = dx * sx + dz * sz;
          if (along < 0 || along > len + (tg.rad || C.PLAYER_R) || Math.abs(dx * sz - dz * sx) > W + (tg.rad || C.PLAYER_R) || tg.y - p.y > 2.2 || tg.y - p.y < -3.2) continue;
          damage(room, p, tg, D, sx, sz, K.knock * (0.5 + pw), wk, { tr: 1 });
        }
      });
      break;
    }
    case 'spearthrow': { // Lucius E: bật nhảy, phi thương – thương hoá khổng lồ găm xuống chỗ mục tiêu đang đứng sau K.delay + K.fly ms (đất nứt, sát thương K.rad m); khi có Mưa thương (Z): phi 3 cây
      const tg = aimFoe(room, p, yaw, K.range), triple = (p.spearUntil || 0) > t;
      let lx, lz;
      if (tg) { lx = tg.x; lz = tg.z; } else { const d = S.lineLen(map, p.x, p.z, yaw, K.range); lx = p.x + Math.sin(yaw) * d; lz = p.z + Math.cos(yaw) * d; }
      const pts = [[lx, lz]];
      if (triple) {
        const others = targets(room).filter((o) => o !== tg && !friendly(p, o) && !invis(o, t) && Math.hypot(o.x - p.x, o.z - p.z) <= K.range).sort((a, b) => Math.hypot(a.x - lx, a.z - lz) - Math.hypot(b.x - lx, b.z - lz));
        for (const o of others.slice(0, 2)) pts.push([o.x, o.z]);
        const px = Math.cos(yaw), pz = -Math.sin(yaw); let k = 0;
        while (pts.length < 3) { const s = k++ % 2 ? 1 : -1; pts.push([lx + px * s * 3.6, lz + pz * s * 3.6]); }
      }
      msg.lx = r2(lx); msg.lz = r2(lz); msg.tg = tg ? tg.id : 0; p.nextAtk = t + K.delay + 300;
      if (triple) msg.ls = pts.map((q) => [r2(q[0]), r2(q[1])]);
      pts.forEach((q, i) => later(K.delay + K.fly + i * 120, () => { areaHit(room, p, q[0], 1, q[1], K.rad, triple ? K.dmg * K.e3 : K.dmg, K.knock, wk, { flat: 1, maxY: 4 }); }));
      break;
    }
    case 'skyslam': { // Thor: bật lên trời rồi giáng búa
      const d = S.lineLen(map, p.x, p.z, yaw, K.range), lx = p.x + Math.sin(yaw) * d, lz = p.z + Math.cos(yaw) * d;
      msg.lx = r2(lx); msg.lz = r2(lz); p.nextAtk = t + K.time + 300;
      later(K.time, () => {
        if (p.bot) { p.x = lx; p.z = lz; S.resolveCircles(map, p, C.PLAYER_R); }
        bcast(room, { t: 'boom', x: r2(lx), y: 0, z: r2(lz), r: 7, c: K.c, g: 1 });
        const h = areaHit(room, p, lx, 1, lz, K.rad, K.dmg, K.knock, wk, { maxY: 4 });
        if (K.up) afterHit(room, p, K, h); // Superman: hất tung mục tiêu
      });
      break;
    }
    case 'airpunch': { // Akaza: quyền áp bay liên tiếp
      p.nextAtk = t + K.n * K.every + 200;
      const lock = K.aim ? aimFoe(room, p, yaw, K.range) : null; if (lock) msg.tg = lock.id;
      times(K.n, 150, K.every, () => {
        const tg = lock && lock.alive ? lock : null, y = tg ? Math.atan2(tg.x - p.x, tg.z - p.z) : p.bot ? yaw : p.yaw;
        fireWeapon(room, p, y, { k: 'sp', speed: K.speed, life: K.life, grav: 0, r: 0.6, count: 1, spread: 0, jit: tg ? 0.04 : 0.12, aoe: K.aoe || 0, c: K.c, shape: K.shape || 'airfist', size: K.size || 1 }, K.dmg, K.knock, wk, K.speed * K.life);
      });
      break;
    }
    case 'monkeyclone': monkeyClone(room, p, K, yaw); msg.d = K.invis / 1000; break; // Ngộ Không E: phân thân + tàng hình
    case 'ruyislam': { // Ngộ Không Q: gậy như ý hoá lớn dài K.len m, đập xuống theo đường thẳng phía trước → nứt đất
      const len = S.lineLen(map, p.x, p.z, yaw, K.len), x = p.x, y = p.y, z = p.z;
      msg.len = r2(len); p.nextAtk = t + K.delay + 250;
      later(K.delay, () => beamHit(room, p, x, y + 0.9, z, yaw, len, K.w, K.dmg, K.knock, wk));
      break;
    }
    case 'club': { // Độ Mixi Q: chày khổng lồ giáng xuống mục tiêu (hoặc phía trước)
      const tg = aimFoe(room, p, yaw, K.range);
      const d = tg ? 0 : S.lineLen(map, p.x, p.z, yaw, K.ahead);
      const x = tg ? tg.x : p.x + Math.sin(yaw) * d, z = tg ? tg.z : p.z + Math.cos(yaw) * d;
      msg.lx = r2(x); msg.lz = r2(z); p.nextAtk = t + 500;
      later(K.delay, () => areaHit(room, p, x, 1, z, K.rad, K.dmg, K.knock, wk, { maxY: 4 }));
      break;
    }
    case 'snacks': { // Độ Mixi E: ném 5 hộp khô gà / bã mía ngẫu nhiên quanh mình
      const base = Math.random() * Math.PI * 2;
      msg.pts = Array.from({ length: K.n }, (_, i) => {
        const a = base + ((i + Math.random() * 0.7) / K.n) * Math.PI * 2, d = K.min + Math.random() * (K.max - K.min);
        return [r2(p.x + Math.sin(a) * d), r2(p.z + Math.cos(a) * d), Math.random() < 0.5 ? 0 : 1];
      });
      later(K.delay, () => { for (const [x, z] of msg.pts) explode(room, p, x, 0.5, z, K.rad, K.dmg, K.knock, wk, K.c); });
      break;
    }
    case 'chainslam': { // Sylas Q: quất xích theo đường thẳng rồi nổ ở đầu xích
      const len = S.lineLen(map, p.x, p.z, yaw, K.len), x0 = p.x, z0 = p.z, ex = x0 + Math.sin(yaw) * len, ez = z0 + Math.cos(yaw) * len;
      msg.len = r2(len); p.nextAtk = t + K.delay + 250;
      later(K.delay, () => beamHit(room, p, x0, p.y, z0, yaw, len, K.wide, K.dmg, K.knock, wk));
      later(K.delay + 450, () => explode(room, p, ex, 0.8, ez, K.endR, K.endDmg, K.knock + 6, wk, K.c));
      break;
    }
    case 'chaindash': { // Sylas E: lần 1 lướt, lần 2 phóng xích đu tới
      if (p.syWin > t) {
        p.syWin = 0;
        const sx = Math.sin(yaw), sz = Math.cos(yaw), range = S.lineLen(map, p.x, p.z, yaw, K.len);
        let tg = null, best = range;
        for (const o of targets(room)) {
          if (friendly(p, o) || invis(o, t) || Math.abs(o.y - p.y) > 3) continue;
          const dx = o.x - p.x, dz = o.z - p.z, al = dx * sx + dz * sz;
          if (al < 0.5 || al > best + (o.rad || C.PLAYER_R) || Math.abs(dx * sz - dz * sx) > K.w + (o.rad || C.PLAYER_R)) continue;
          best = al; tg = o;
        }
        const len = tg ? best : range, fly = Math.round((len / K.speed) * 1000);
        Object.assign(msg, { step: 2, len: r2(len), tg: tg ? tg.id : 0, ms: fly });
        later(fly, () => {
          if (!tg || !tg.alive) return;
          const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
          if (p.bot) { p.x = tg.x - (dx / d) * 1.3; p.z = tg.z - (dz / d) * 1.3; S.resolveCircles(map, p, C.PLAYER_R); }
          room.actions.push({ at: now() + 220, fn: () => { if (p.alive && tg.alive) damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk); } });
        });
      } else {
        const len = S.lineLen(map, p.x, p.z, yaw, K.dash), until = t + K.window * 1000;
        p.syWin = until; p.rCd = t + 350; Object.assign(msg, { step: 1, len: r2(len) });
        if (p.bot) { p.x += Math.sin(yaw) * len; p.z += Math.cos(yaw) * len; S.resolveCircles(map, p, C.PLAYER_R); }
        room.actions.push({ at: until, fn: () => { if (p.syWin === until) { p.syWin = 0; p.rCd = now() + K.cd * 1000; } } }); // không bấm lại: vào hồi chiêu
      }
      break;
    }
    case 'eyebeam': { // Superman: hai tia laser mắt, quét theo hướng đang nhìn
      p.nextAtk = t + K.delay + K.ticks * K.every;
      times(K.ticks, K.delay, K.every, () => { const y = p.bot ? yaw : p.yaw; beamHit(room, p, p.x, p.y, p.z, y, S.lineLen(map, p.x, p.z, y, K.len), K.wide, K.dmg, K.knock, wk); });
      break;
    }
    case 'hammer': { // Thor: ném búa – lực xoay (m.pw 0..1) quyết định tầm; trúng thì búa về tay và hồi chiêu ngay
      const pw = clamp(Number.isFinite(+(m && m.pw)) ? +m.pw : 0.6, 0, 1), range = S.lineLen(map, p.x, p.z, yaw, K.min + (K.max - K.min) * pw);
      const sx = Math.sin(yaw), sz = Math.cos(yaw); let tg = null, best = range;
      for (const o of targets(room)) {
        if (friendly(p, o) || invis(o, t) || Math.abs(o.y - p.y) > 3) continue;
        const dx = o.x - p.x, dz = o.z - p.z, al = dx * sx + dz * sz;
        if (al < 0.4 || al > best + (o.rad || C.PLAYER_R)) continue;
        if (Math.abs(dx * sz - dz * sx) > K.w + (o.rad || C.PLAYER_R)) continue;
        best = al; tg = o;
      }
      const len = tg ? Math.max(0.5, best - 0.3) : range, fly = Math.round((len / K.speed) * 1000);
      msg.hm = { len: r2(len), hit: tg ? 1 : 0, ms: fly }; p.nextAtk = t + 350;
      later(fly, () => {
        if (!tg || !tg.alive) return;
        damage(room, p, tg, K.dmg, sx, sz, K.knock, wk);
        p.spCd = now(); send(p, { t: 'cdr', s: 0 }); // trúng: hồi chiêu ngay
      });
      break;
    }
    case 'beam':
      p.nextAtk = t + K.charge + 200;
      later(K.charge, () => {
        const len = S.lineLen(map, p.x, p.z, yaw, K.len);
        bcast(room, { t: 'kamex', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), len: r2(len), c: K.c, w: K.w, ki: K.ki || 0 });
        beamHit(room, p, p.x, p.y, p.z, yaw, len, K.w, K.dmg, K.knock, wk);
      });
      break;
    case 'dash': {
      if (K.spin) { // Levi: xoay chém quanh người, người chơi tự lái hướng đi; bot thì lướt theo hướng ngắm
        bcast(room, { t: 'spfx', id: p.id, o: id, r: second ? 1 : 0, k: 'dash', x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), len: K.len });
        times(K.hits, 60, K.time / K.hits, () => {
          if (p.bot) { p.x += Math.sin(yaw) * K.len / K.hits; p.z += Math.cos(yaw) * K.len / K.hits; S.resolveCircles(map, p, C.PLAYER_R); }
          areaHit(room, p, p.x, p.y + 0.9, p.z, K.rad, K.dmg, K.knock, wk, { flat: 1 });
        });
        p.nextAtk = t + K.time;
        break;
      }
      if (p.buffUntil > t && p.buff && p.buff.triple) K = { ...K, w: K.w * 1.5, dmg: K.dmg }; // Tam kiếm phái: đường chém to hơn
      if (K.side && p.bot) yaw += (Math.random() < 0.5 ? -1 : 1) * 0.9; // Zenitsu: lướt né chéo
      if (K.startR) explode(room, p, p.x, p.y + 0.8, p.z, K.startR, K.startDmg, K.knock, wk, K.c); // vùng sét tại điểm xuất phát
      if (K.haste) later(250, () => setHaste(room, p, K.haste));
      let cdHit = !!K.cdHit;
      const go = () => {
        const x = p.x, z = p.z, y = p.y; let len = S.lineLen(map, x, z, yaw, K.len);
        if (K.frenzy || K.stopAt) { // Cuồng loạn / Châu Tinh Trì: dừng ngay trước kẻ địch gần hướng lướt nhất
          let best = Infinity;
          for (const o of targets(room)) { if (friendly(p, o) || invis(o, now())) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < K.len + 2 && d < best && Math.abs(angDiff(Math.atan2(o.x - x, o.z - z), yaw)) < 0.6) best = d; }
          if (best < Infinity) len = Math.min(len, Math.max(0, best - 1));
        }
        const ex = x + Math.sin(yaw) * len, ez = z + Math.cos(yaw) * len, hitLen = K.stopAt ? len + 1.6 : len; // dừng trước mục tiêu: vẫn với tới
        bcast(room, { t: 'spfx', id: p.id, o: id, r: second ? 1 : 0, k: 'dash', x: r2(x), y: r2(y), z: r2(z), yaw: r2(yaw), len: r2(len) });
        if (K.frenzy) times(K.frenzy, 240, K.every || 110, () => areaHit(room, p, ex, y + 0.8, ez, K.frR, K.dmg, K.knock, wk, { flat: 1 })); // Toji Cuồng loạn: chém liên hoàn ở điểm đến
        else times(K.hits || 1, 90, 110, () => {
          const storm = K.stackQ && yaReady(p), h = beamHit(room, p, x, y, z, yaw, hitLen, K.w, K.dmg, storm ? 0 : K.knock, wk, storm ? { eff: { stun: SPECIALS.yasuo.air } } : undefined);
          afterHit(room, p, K, h);
          if (cdHit && h.some((o) => !o.mob)) { cdHit = false; const ck = second ? 'rCd' : 'spCd'; p[ck] = Math.max(now(), p[ck] - K.cdHit * 1000); send(p, { t: 'cdr', s: second ? 1 : 0, v: K.cdHit }); } // Tanjiro Q: trúng tướng địch → hồi chiêu giảm
          if (storm) { for (const tg of h) if (!wallBlocks(room, p, tg)) knockUp(room, tg, SPECIALS.yasuo.air); if (h.length) bcast(room, { t: 'yaup', id: p.id, ids: h.map((o) => o.id) }); } // có lốc: E hất tung 1,5 giây
          else if (K.stackQ && h.length) yaStack(room, p);
        });
        if (K.endR) { const bx = ex + Math.sin(yaw) * (K.endFwd || 0), bz = ez + Math.cos(yaw) * (K.endFwd || 0); later(260, () => { const h = explode(room, p, bx, y + 0.8, bz, K.endR, K.endDmg, K.endKnock, wk, K.c, K.endFx ? { vfx: K.endFx } : undefined); if (K.endUp) for (const o of h || []) if (o.alive) knockUp(room, o, K.endUp, 16); }); } // endFwd: sóng nổ lệch ra trước nắm đấm
        if (p.bot) { p.x = ex; p.z = ez; S.resolveCircles(map, p, C.PLAYER_R); }
      };
      p.nextAtk = t + (K.charge || 0) + 450;
      if (K.charge) later(K.charge, go); else go();
      break;
    }
    case 'steel': { // Yasuo: đâm thép; trúng 2 lần → Q kế tiếp là lốc xoáy hất tung
      if ((p.yaStk || 0) >= 2 ? !yaReady(p) : t - (p.yaAt || 0) > K.stackMs) p.yaStk = 0;
      const storm = !K.noStorm && yaReady(p); // Yone: chỉ chọc thẳng, không tích lốc
      if (t - (p.yaDashAt || 0) < K.eqWin) { // E + Q: lướt kiếm xoay vòng quanh người (có lốc → hất tung)
        const at = Math.max(60, (p.yaDashAt || t) + 260 - t);
        p.yaDashAt = 0; msg.k = storm ? 'eqstorm' : 'eq'; msg.rad = K.eqR; p.nextAtk = t + at + 250;
        if (storm) yaClear(room, p);
        later(at, () => {
          const hits = [];
          for (const tg of targets(room)) {
            if (friendly(p, tg) || !tg.alive || invis(tg, now())) continue;
            const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz) || 1;
            if (d > K.eqR + (tg.rad || C.PLAYER_R) || Math.abs(tg.y - p.y) > 3) continue;
            hits.push(tg);
            if (storm && !wallBlocks(room, p, tg)) { damage(room, p, tg, K.tdmg, dx / d, dz / d, 0, wk, { eff: { stun: K.air } }); knockUp(room, tg, K.air); }
            else damage(room, p, tg, K.dmg, dx / d, dz / d, K.knock, wk);
          }
          bcast(room, { t: 'yaeq', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), r: K.eqR, s: storm ? 1 : 0 });
          if (storm && hits.length) bcast(room, { t: 'yaup', id: p.id, ids: hits.map((o) => o.id) });
          else if (!storm && hits.length) yaStack(room, p);
        });
        break;
      }
      if (storm && K.q3) { // Yone Q3: lướt chém, mục tiêu trên đường lướt bị hất tung
        yaClear(room, p); msg.n = 0;
        const sx = p.x, sz = p.z, sy = p.y, len = S.lineLen(map, sx, sz, yaw, K.dlen);
        msg.k = 'q3'; msg.len = r2(len); msg.d = K.dtime; p.nextAtk = t + K.dtime + 250;
        if (p.bot) { p.x = sx + Math.sin(yaw) * len; p.z = sz + Math.cos(yaw) * len; S.resolveCircles(map, p, C.PLAYER_R); }
        later(K.dtime * 0.6, () => {
          if (!p.alive) return;
          const h = beamHit(room, p, sx, sy, sz, yaw, len + 0.6, K.dw, K.tdmg, 0, wk, { eff: { stun: K.air } });
          for (const tg of h) knockUp(room, tg, K.air);
          if (h.length) bcast(room, { t: 'yaup', id: p.id, ids: h.map((o) => o.id) });
        });
        break;
      }
      msg.k = storm ? 'tornado' : 'stab'; msg.len = storm ? K.tlen : K.len; msg.spd = K.tspeed;
      p.nextAtk = t + 450;
      if (!storm) { later(K.delay, () => { const h = beamHit(room, p, p.x, p.y, p.z, yaw, K.len, K.wide, K.dmg, K.knock, wk); if (h.length && !K.noStorm) yaStack(room, p); }); break; }
      yaClear(room, p); msg.n = 0;
      const sx = p.x, sz = p.z, sy = p.y, len = S.lineLen(map, sx, sz, yaw, K.tlen), dur = len / K.tspeed * 1000, once = new Set();
      msg.len = r2(len);
      for (let at = 60; at <= dur + 60; at += 60) later(at, () => {
        const d = Math.min(len, K.tspeed * at / 1000), cx = sx + Math.sin(yaw) * d, cz = sz + Math.cos(yaw) * d;
        for (const tg of targets(room)) {
          if (friendly(p, tg) || once.has(tg.id) || !tg.alive || invis(tg, now())) continue;
          if (Math.hypot(tg.x - cx, tg.z - cz) > K.tr + (tg.rad || C.PLAYER_R) || Math.abs(tg.y - sy) > 3) continue;
          once.add(tg.id);
          if (wallBlocks(room, p, tg)) { damage(room, p, tg, K.tdmg, 0, 0, 0, wk); continue; }
          damage(room, p, tg, K.tdmg, Math.sin(yaw), Math.cos(yaw), K.tknock, wk, { eff: { stun: K.air } });
          knockUp(room, tg, K.air);
        }
      });
      break;
    }
    case 'nova':
      if (K.god) p.godUntil = t + K.god;
      heal();
      for (let i = 0; i < (K.hits || 1); i++) later(K.delay + i * (K.every || 0), () => {
        bcast(room, { t: 'boom', x: r2(p.x), y: r2(p.y), z: r2(p.z), r: K.rad, c: K.c, g: 1 });
        const last = i === (K.hits || 1) - 1, dm = K.beat && last ? K.dmg * (1 + 0.2 * (p.beat || 0)) : K.dmg;
        const h = areaHit(room, p, p.x, p.y + 0.6, p.z, K.rad, dm, K.knock, wk);
        afterHit(room, p, K, h);
        if (K.beat && h.length) { // Nhịp Âm: mỗi nhịp trúng cộng dồn tốc độ đánh
          p.beat = Math.min(5, (now() < (p.beatUntil || 0) ? p.beat || 0 : 0) + 1); p.beatUntil = now() + 6000;
          setHaste(room, p, { asp: 1 + 0.12 * p.beat, dur: 6 }); bcast(room, { t: 'spc', id: p.id, beat: p.beat });
        }
      });
      break;
    case 'cone':
      p.nextAtk = t + K.delay + (K.hits || 1) * (K.every || 0);
      for (let i = 0; i < (K.hits || 1); i++) later(K.delay + i * (K.every || 0), () => {
        bcast(room, { t: 'spfx', id: p.id, o: id, r: second ? 1 : 0, gear, len: r2(K.len), arc: K.arc, k: 'cone', i, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw) });
        afterHit(room, p, K, coneHit(room, p, p.x, p.z, yaw, K.len, K.arc, K.dmg, K.knock, wk));
      });
      break;
    case 'orb':
      if (K.jump && p.bot && p.y < 0.05) p.vy = K.jump; // bot cũng bật nhảy (người chơi tự nhảy ở client)
      p.nextAtk = Math.max(p.nextAtk || 0, t + (K.at || 150) + 200);
      if (K.zshadow) { const sh = zedSh(p); if (sh) { const tg = aimFoe(room, p, yaw, K.speed * K.life), sy = tg ? Math.atan2(tg.x - sh.x, tg.z - sh.z) : yaw; msg.sh = 1; later(K.at || 150, () => fireWeapon(room, { id: p.id, team: p.team, x: sh.x, y: sh.y, z: sh.z }, sy, { k: 'sp', speed: K.speed, life: K.life, grav: 0, r: K.hitR * 2, count: 1, spread: 0, aoe: 0, c: K.c, shape: K.shape, size: K.size, pierce: 1 }, K.dmg, K.knock, wk, K.speed * K.life)); } }
      later(K.at || 150, () => fireWeapon(room, p, yaw, { k: 'sp', speed: K.speed, life: K.life, grav: K.grav || 0, lob: K.lob || 0, r: K.hitR ? K.hitR * 2 : 0.45 * K.size + (K.shape === 'slash' ? 0.35 : 0), ghost: K.ghost || 0, count: K.count || 1, spread: K.spread || 0, aoe: K.aoe || 0, c: K.c, c2: K.c2, shape: K.shape || '', size: K.size, pierce: K.pierce || 0 }, K.dmg, K.knock, wk, K.speed * K.life));
      break;
    case 'strikes': {
      const list = targets(room).filter((o) => !friendly(p, o) && !invis(o, t) && Math.hypot(o.x - p.x, o.z - p.z) < K.range)
        .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, K.n);
      const pts = list.map((o) => [r2(o.x), r2(o.z)]);
      while (pts.length < K.n) { const a = yaw + (Math.random() - 0.5) * 1.4, d = 5 + Math.random() * 9; pts.push([r2(p.x + Math.sin(a) * d), r2(p.z + Math.cos(a) * d)]); }
      msg.pts = pts;
      if (K.sbreak) later(K.delay - 20, () => { for (const [x, z] of pts) afterHit(room, p, { sbreak: 1 }, targets(room).filter((o) => o !== p && !friendly(p, o) && o.alive && Math.hypot(o.x - x, o.z - z) < K.rad + (o.rad || 0))); }); // xuyên phòng ngự: phá khiên, giáp trước khi giật
      later(K.delay, () => { for (const [x, z] of pts) explode(room, p, x, 0.5, z, K.rad, K.dmg, K.knock, wk, K.c); });
      break;
    }
  }
  bcast(room, msg);
  return true;
}

/* ------------------------------------------------------------- Quái */
const minionCfg = (kind) => (kind === 'clone' ? CLONE : kind === 'decoy' ? DECOY : kind === 'mixi' ? MIXI : kind === 'soulw' ? SOULW : kind === 'blackdog' ? BLACKDOG : kind === 'bear' ? BEAR : kind === 'titan' ? TITAN : kind === 'flesh' ? FLESH : kind === 'shadow' ? SHADOW : ZOMBIE);
function spawnMinion(room, owner, kind, x, z, yaw, sw, init) {
  const t = now(), Z = minionCfg(kind);
  const m = { id: nextPid++, mob: true, kind, sw, owner: owner.id, team: owner.team, x, y: 0, z, yaw, sp: 0, flags: 0, hp: Z.hp * C.DMGX, maxHp: Z.hp * C.DMGX,
    rad: Z.rad, h: Z.h, alive: true, until: t + Z.life, nextAtk: t + 700, kx: 0, kz: 0, lastAtkAt: 0, dmgMul: owner.mob ? owner.dmgMul * 0.6 : 1 };
  if (init) Object.assign(m, init);
  S.resolveCircles(mapOf(room), m, m.rad);
  room.mobs.set(m.id, m);
  bcast(room, { t: 'mob', ...mobInfo(m) });
  return m;
}
const spawnZombie = (room, owner, x, z, yaw) => spawnMinion(room, owner, 'zombie', x, z, yaw);
function spawnBoss(room, x, z, nPlayers) {
  const bt = S.BOSS_BY_MAP[room.map] || 'demon', T = BOSS_TYPES[bt];
  const t = room.goAt, n = Math.max(1, nPlayers);
  // chỉ số boss = tổng chỉ số của mọi người chơi trong phòng (kể cả bot) × BOSS.hpMul / atkMul / defMul: máu, tấn công, phòng thủ
  const ps = [...room.players.values()], sum = (f) => ps.reduce((s, p) => s + f(p), 0);
  const hp = sum((p) => p.maxHp || C.HP) * BOSS.hpMul;
  const atk = Math.max(C.ATK, sum((p) => S.baseAtk(p) + ((p.st && p.st.atk) || 0)) * BOSS.atkMul);
  const def = sum((p) => C.DEF + ((p.st && p.st.def) || 0)) * BOSS.defMul;
  const next = {}; T.skills.forEach((K, i) => { next[K.id || K.k] = t + (K.ult ? ULT.first : K.first || i * 2500); });
  const m = { id: nextPid++, mob: true, kind: 'boss', bt, name: S.BOSSES[bt].name, team: -1, x, y: 0, z, yaw: 0, sp: 0, flags: 0, hp, maxHp: hp,
    atk, def, dmgMul: atk / C.ATK, rad: T.rad, h: T.h, alive: true, home: { x, z }, nextAtk: t, next,
    charge: null, dive: null, busyUntil: 0, kx: 0, kz: 0, lastHitAt: 0, lastAtkAt: 0, enraged: false, aggro: 0, rangedDef: T.rangedDef || 0, spawnAt: t, dmgBy: {} };
  room.mobs.set(m.id, m);
}

function targets(room) {
  const a = [];
  for (const p of room.players.values()) if (p.alive) a.push(p);
  for (const m of room.mobs.values()) if (m.alive) a.push(m);
  return a;
}
// cùng phe: chính mình, cùng đội, xác sống của mình/đồng đội
function friendly(att, tg) {
  if (tg === att || tg.id === att.id) return true;
  if (att.owner && (tg.id === att.owner || tg.owner === att.owner)) return true;
  if (tg.owner && tg.owner === att.id) return true;
  if (att.team >= 0 && att.team === tg.team) return true;
  return false;
}
const invis = (p, t) => p.invisUntil > t;

/* --------------------------------------------------------------- Combat */
function doAttack(room, att, slot, yaw, pitch, mv) {
  const t = now();
  if (t < room.goAt || t < att.nextAtk || t < att.stunUntil || t < att.freezeUntil) return;
  if (att.flags & C.F_BLOCK) return;
  if (att.veh) { const v = room.veh.get(att.veh); if (v && !VEHICLES[v.k].canAtk) return; }
  let wk = att.profile.weapons[slot], empty = 0;
  if (titanOn(att)) wk = 'titanfist'; // Eren Titan: đòn đánh thường là cú đấm khổng lồ
  if (WEAPONS[wk].type === 'ranged') {
    if (att.ammo[slot] > 0) { att.ammo[slot]--; sendAmmo(att, slot); }
    else { wk = 'fist'; empty = 1; sendAmmo(att, slot); }
  }
  const w = WEAPONS[wk];
  att.nextAtk = t + (w.cd * 1000) / ((att.aspUntil > t ? att.asp || 1 : 1) * H.aspMul(att)) - 30;
  att.lastAtkAt = t;
  att.yaw = yaw;
  att.slot = slot;
  if (room.zm && w.type === 'ranged') Z.noise(room, att);
  if (!(att.cloakUntil > t)) att.invisUntil = 0; // tấn công làm lộ diện (trừ khi đang ẩn trong bầy quạ)
  let pb = 0;
  if (wk === 'shackles' && att.pburst > 0) { pb = 1; petricite(att, -1); }
  bcast(room, { t: 'atk', id: att.id, w: wk, y: r2(yaw), na: empty, mv, pb }, att);
  room.actions.push({ at: t + w.dur * w.hit * 1000, pid: att.id, wk, yaw, pitch, mv, pb });
}

function executeAction(room, a) {
  if (a.fn) return a.fn();
  const att = room.players.get(a.pid);
  if (!att || !att.alive) return;
  const w = WEAPONS[a.wk];
  if (w.type === 'melee' && w.glove && att.qinZUntil > now() && att.profile.outfit === 'qinshi') { // Tần Thủy Hoàng Z: đòn thường thành chưởng bay xa
    const Kz = SPECIALS.qinshi.z, P = Kz.proj;
    fireWeapon(room, att, a.yaw, P, w.dmg * Kz.mult * (a.mv === 'air' ? 1.2 : 1), Math.max(w.knock || 0, Kz.knock), a.wk, P.speed * P.life, a.pitch); return; // chưởng trắng đẩy lùi mục tiêu
  }
  if (w.type === 'melee') {
    if (a.pb) { areaHit(room, att, att.x, att.y + 0.9, att.z, 4.5, w.dmg * 1.7, 11, a.wk, { maxY: att.y + 2.5 }); return; } // quật xích một vòng
    // nhảy đánh: +30% sát thương, hất mạnh · lướt đánh: +20% sát thương, xa hơn · Tam kiếm phái: quét rộng hơn
    let sp = w;
    if (a.mv === 'air') sp = { ...w, dmg: w.dmg * 1.3, knock: w.knock * 1.6 };
    else if (a.mv === 'dash') sp = { ...w, dmg: w.dmg * 1.2, range: w.range + 1.2, knock: w.knock * 1.4 };
    const B = att.buffUntil > now() ? att.buff : null;
    if (B && B.triple) sp = { ...sp, range: sp.range + 1.6, arc: Math.max(sp.arc, 170) };
    if (B && B.titan) sp = { ...sp, range: sp.range * 2.6, arc: 130 }; // Eren Titan: tầm đấm khổng lồ
    { const r = H.onMelee(room, att, a, sp); if (r === true) return; sp = r; } // Sandevistan lao tới · Zenitsu chém sấm (heroes.js)
    const hit = meleeHit(room, att, a.yaw, sp, a.wk, undefined, a.pitch);
    H.afterMelee(room, att, a, sp, hit); // sóng xung kích Cyberskeleton · cú đá lửa Ifrit Jambe
    if (B && B.asura) for (let i = 1; i <= B.asura; i++) room.actions.push({ at: now() + i * 75, fn: () => { if (att.alive) meleeHit(room, att, a.yaw, sp, a.wk, undefined, a.pitch); } }); // Asura: chín kiếm – mỗi đòn chém thêm nhiều nhát
    if (B && B.giant) { // Susanoo: nhát kiếm khổng lồ phía trước
      const gx = att.x + Math.sin(a.yaw) * 5, gz = att.z + Math.cos(a.yaw) * 5;
      bcast(room, { t: 'boom', x: r2(gx), y: 0, z: r2(gz), r: 4.8, c: B.c, g: 1 });
      areaHit(room, att, gx, 1, gz, 4.8, w.dmg * 1.6, 14, a.wk, { maxY: 4, skip: hit });
    }
    if (w.quake) { // sóng lửa của Búa Quỷ Vương
      const qx = att.x + Math.sin(a.yaw) * w.range * 0.7, qz = att.z + Math.cos(a.yaw) * w.range * 0.7;
      bcast(room, { t: 'boom', x: r2(qx), y: 0, z: r2(qz), r: w.quake, c: '#ff4a2a', g: 1 });
      areaHit(room, att, qx, 0.5, qz, w.quake, Math.round(w.dmg * 0.45), 8, a.wk, { maxY: 1.2, skip: hit });
    }
  } else fireWeapon(room, att, a.yaw, w.proj, w.dmg, w.knock, a.wk, w.range, a.pitch);
}

function meleeHit(room, att, yaw, spec, wk, fx, pitch) {
  const map = mapOf(room);
  if (pitch !== undefined && !att.mob && (att.hover || (att.y || 0) - S.groundAt(map, att.x, att.z, att.y || 0) > 0.8)) return meleeAim3d(room, att, yaw, pitch, spec, wk, fx, map);
  const vy = att.kind === 'boss' ? 3.4 : Math.max(1.7, (att.h || 0) * 0.6);
  const hit = new Set();
  for (const tg of targets(room)) {
    if (friendly(att, tg)) continue;
    const dx = tg.x - att.x, dz = tg.z - att.z, d = Math.hypot(dx, dz);
    const dyM = tg.y - att.y, hv = att.hover || tg.hover ? 3.4 : 0; // đang bay 3 m: vẫn đánh trúng / bị đánh từ mặt đất; đứng cao hơn (nhảy, đu) vẫn chém trúng mục tiêu bên dưới tới 3,2 m
    if (d - (tg.rad || C.PLAYER_R) > spec.range || dyM > vy + hv || dyM < -Math.max(vy + hv, 3.2)) continue;
    if (d > 0.9 + (tg.rad || 0) && Math.abs(angDiff(Math.atan2(dx, dz), yaw)) > (spec.arc * Math.PI) / 360) continue;
    if (d > 1.4 && S.lineBlocked(map, att.x, att.z, tg.x, tg.z)) continue;
    hit.add(tg.id);
    damage(room, att, tg, spec.dmg, dx / (d || 1), dz / (d || 1), spec.knock, wk, fx);
  }
  return hit;
}

// đánh cận chiến khi đang bay / trên không: đòn đi theo tia ngắm 3D của tâm màn hình (chúc xuống đánh được mục tiêu bên dưới)
function meleeAim3d(room, att, yaw, pitch, spec, wk, fx, map) {
  const cp = Math.cos(pitch), ux = Math.sin(yaw) * cp, uy = Math.sin(pitch), uz = Math.cos(yaw) * cp;
  const ox = att.x, oy = (att.y || 0) + 1.2, oz = att.z, reach = spec.range + 3.4, tanH = Math.tan(Math.min(spec.arc, 110) * Math.PI / 360);
  const hit = new Set();
  for (const tg of targets(room)) {
    if (friendly(att, tg)) continue;
    const r = tg.rad || C.PLAYER_R, vx = tg.x - ox, vy = (tg.y || 0) + (tg.kind === 'boss' ? 2 : 0.9) - oy, vz = tg.z - oz;
    const along = vx * ux + vy * uy + vz * uz; if (along < -0.4 || along > reach + r) continue;
    const perp = Math.hypot(vx - ux * along, vy - uy * along, vz - uz * along);
    if (perp > r + 0.7 + Math.max(0, along) * tanH * 0.5) continue;
    const dx = tg.x - att.x, dz = tg.z - att.z, d = Math.hypot(dx, dz);
    if (d > 1.4 && S.lineBlocked(map, att.x, att.z, tg.x, tg.z)) continue;
    hit.add(tg.id);
    damage(room, att, tg, spec.dmg, dx / (d || 1), dz / (d || 1), spec.knock, wk, fx);
  }
  return hit;
}
// pitch: có giá trị khi người chơi đang ngắm (bắn chính xác theo tâm, không hỗ trợ ngắm)
function fireWeapon(room, att, yaw, P, dmg, knock, wk, range, pitch) {
  const t = now();
  const mx = att.x + Math.sin(yaw) * 0.7, my = att.y + (att.veh ? 2.0 : att.kind === 'boss' ? 2.4 : 1.35), mz = att.z + Math.cos(yaw) * 0.7;
  let best = null;
  // đang ở trên cao (bay, nhảy lên rồi mới ra đòn): nón hỗ trợ ngắm rộng hơn, không có mục tiêu thì đạn chúc xuống ngang người dưới đất
  const gy0 = att.mob ? 0 : S.groundAt(mapOf(room), att.x, att.z, att.y || 0), high = !att.mob && (att.y || 0) - gy0 > 0.6;
  if (pitch === undefined) { // hỗ trợ ngắm: nếu có mục tiêu trong nón ~12° thì bắn hướng về mục tiêu
    let bestA = high ? 0.6 : 0.21;
    for (const tg of targets(room)) {
      if (friendly(att, tg) || invis(tg, t)) continue;
      const dx = tg.x - att.x, dz = tg.z - att.z;
      const d = Math.hypot(dx, dz); if (d > range) continue;
      const da = Math.abs(angDiff(Math.atan2(dx, dz), yaw));
      if (da < bestA) { bestA = da; best = { dx, dz, dy: tg.y + (tg.kind === 'boss' ? 2 : 1.1) - my, d }; }
    }
  }
  for (let i = 0; i < P.count; i++) {
    const jit = (Math.random() - 0.5) * (P.jit || 0) * (pitch !== undefined ? 0.4 : 1);
    const ang = (best ? Math.atan2(best.dx, best.dz) : yaw) + (i - (P.count - 1) / 2) * P.spread + jit;
    let hs = P.speed, vy;
    if (pitch !== undefined) { hs = P.speed * Math.cos(pitch); vy = P.speed * Math.sin(pitch) + (P.grav ? P.lob * 0.35 || 0 : 0); }
    else if (best) { const tt = best.d / P.speed; vy = best.dy / tt + 0.5 * P.grav * tt; }
    else if (high && !P.lob) { const reach = Math.max(4, Math.min(range || 20, hs * P.life) * 0.6), tt = reach / hs; vy = (gy0 + 1.1 - my) / tt + 0.5 * (P.grav || 0) * tt; }
    else vy = P.lob || (P.grav ? 2.2 : 0);
    if (P.ghost) vy = 0; // Hư thức: Tử – bay thẳng ngang, không rơi
    const pr = { sh: P.shape || '', ghost: P.ghost || 0, pierce: P.pierce ? new Set() : null, c: P.c || '', id: ++room.seq, k: P.k, owner: att.id, x: mx, y: P.ghost ? my + 0.9 : my, z: mz, vx: Math.sin(ang) * hs, vy, vz: Math.cos(ang) * hs, life: P.life, grav: P.grav, r: P.r, dmg, knock, wk, aoe: P.aoe || 0, onHit: P.onHit || null };
    room.projs.push(pr);
    bcast(room, { t: 'proj', c: P.c, c2: P.c2, sh: P.shape, sz: P.size, id: pr.id, k: pr.k, o: att.id, x: r2(pr.x), y: r2(pr.y), z: r2(pr.z), vx: r2(pr.vx), vy: r2(pr.vy), vz: r2(pr.vz), g: pr.grav, l: pr.life });
  }
}

// sát thương diện rộng. opt.maxY: chỉ trúng mục tiêu đứng thấp (nhảy để né); opt.skip: bỏ qua id đã trúng
function areaHit(room, att, x, y, z, r, dmg, knock, wk, opt) {
  const hits = [];
  for (const tg of targets(room)) {
    if (friendly(att, tg)) continue;
    if (opt && opt.skip && opt.skip.has(tg.id)) continue;
    if (opt && opt.maxY !== undefined && tg.y > opt.maxY) continue;
    const dx = tg.x - x, dz = tg.z - z, d = Math.hypot(dx, dz);
    if (d > r + (tg.rad || C.PLAYER_R) || Math.abs(tg.y + 0.9 - y) > r + 1.2) continue;
    const f = opt && opt.flat ? 1 : 1 - 0.5 * Math.min(1, d / r);
    const fx = opt && opt.fx;
    hits.push(tg); damage(room, att, tg, fx && fx.pct ? dmg : Math.round(dmg * f), dx / (d || 1), dz / (d || 1), knock, wk, fx);
  }
  return hits;
}
function explode(room, att, x, y, z, r, dmg, knock, wk, color, opt) {
  bcast(room, { t: 'boom', x: r2(x), y: r2(Math.max(0, y)), z: r2(z), r, c: color || '', fx: (opt && opt.vfx) || undefined });
  return areaHit(room, att, x, y, z, r, dmg, knock, wk, opt);
}

// fx: { pct: sát thương chuẩn theo % máu tối đa, tr: sát thương chuẩn cố định, eff: hiệu ứng thêm, once: Set (mỗi mục tiêu chỉ dính 1 lần), noEff }
const fx_pure = (fx) => !!(fx && (fx.tr || fx.pct));
// KDA trong trận: hạ gục (người chơi / bot), chết, hỗ trợ (đã gây sát thương lên nạn nhân trong 10 giây trước khi gục, không phải người hạ gục)
const kdaOf = (room, id) => { if (!room.kda) room.kda = new Map(); let e = room.kda.get(id); if (!e) room.kda.set(id, (e = { k: 0, d: 0, a: 0 })); return e; };
function kdaDeath(room, tg, by) {
  const t = now(); kdaOf(room, tg.id).d++;
  const killer = room.players.get(by);
  if (killer && killer !== tg) kdaOf(room, killer.id).k++;
  if (tg.hitBy) { for (const [id, at] of tg.hitBy) if (id !== by && id !== tg.id && t - at < 10000 && room.players.has(id)) kdaOf(room, id).a++; tg.hitBy.clear(); }
  bcast(room, { t: 'kda', s: [...room.kda].map(([id, e]) => [id, e.k, e.d, e.a]) });
}
// map zombie: số hạ gục trên bảng KDA là số zombie / boss đã diệt
function kdaKill(room, id) {
  if (!room.players.has(id)) return;
  kdaOf(room, id).k++;
  bcast(room, { t: 'kda', s: [...room.kda].map(([i, e]) => [i, e.k, e.d, e.a]) });
}
function damage(room, att, tg, dmg, dx, dz, knock, wk, fx) {
  if (!tg.alive || dmg <= 0) return;
  if (fx && fx.once) { if (fx.once.has(tg.id)) return; fx.once.add(tg.id); }
  const pure = !!(fx && (fx.tr || (fx.pct && !tg.mob)));
  if (!(fx && fx.noEff) && wallBlocks(room, att, tg)) { bcast(room, { t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: 0, kz: 0, st: 0, w: wk, ps: '🌬️ CHẮN' }); return; }
  const nullify = wk === 'invspear', soul = wk === 'splitsoul', pen = soul || !!(fx && fx.pen); // pen: xuyên giáp (bỏ qua phòng thủ, khiên đỡ)
  if (tg.kind === 'tower' && towerGuarded(room, tg)) { bcast(room, { t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: 0, kx: 0, kz: 0, st: 0, w: wk, ps: '🛡️ PHÁ TRỤ PHÍA TRƯỚC TRƯỚC' }); return; }
  if (tg.godUntil > now() && !nullify) { bcast(room, { t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: 0, kz: 0, st: 0, w: wk }); return; }
  // sức mạnh nội tại của nhân vật nguyên tác (PA: người đánh, PT: người nhận; wHit: đòn của vũ khí đặc trưng)
  const PA = !att.mob && att.profile ? S.PASSIVE[att.profile.outfit] : null, PT = !tg.mob && tg.profile ? S.PASSIVE[tg.profile.outfit] : null;
  const wHit = !!(PA && wk === S.SIG_WEAPON[att.profile.outfit]), ps = [];
  if (tg.stanceUntil > now() && !fx_pure(fx) && (tg.stDodge || 0) > 0) { tg.stDodge--; bcast(room, { t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: 0, kz: 0, st: 0, w: wk, ps: '🌊 NÉ' }); return; } // Tĩnh Thủy Lưu: né
  if (tg.counterUntil > now() && !fx_pure(fx) && !(fx && fx.noEff) && att && att !== tg && att.alive) { counterStrike(room, tg, att, wk); return; } // Châu Tinh Trì C: phản đòn
  if (tg.qinParry > now() && !fx_pure(fx) && !(fx && fx.noEff) && att && att !== tg && att.alive) { qinCounter(room, tg, att, wk); return; } // Tần Thủy Hoàng C: đỡ trúng → triệt tiêu, phản chấn
  { const r = H.preDamage(room, att, tg, dmg, dx, dz, wk, fx, pure); if (r === false) return; dmg = r; } // Người Nhện né · khiên Đội trưởng Mỹ · Nộ của Hulk (heroes.js)
  if (tg.buffUntil > now() && tg.buff && tg.buff.dodgeCh && !fx_pure(fx) && Math.random() < tg.buff.dodgeCh) { bcast(room, { t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: 0, kz: 0, st: 0, w: wk, ps: '💨 DƯ ẢNH' }); return; } // Saitama E: đánh trúng dư ảnh
  if (tg.buffUntil > now() && tg.buff && tg.buff.dodgeAll) { bcast(room, { t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: 0, kz: 0, st: 0, w: wk, ps: '💨 NÉ' }); return; } // Bản năng vô cực
  if (!pure && PT && PT.dodge && Math.random() < PT.dodge) { bcast(room, { t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: 0, kz: 0, st: 0, w: wk, ps: PT.dodgeTxt || '👁️ NÉ' }); return; } // Sharingan / Vô Hạ Hạn
  // chỉ số tấn công / boss mạnh theo số người / phòng thủ / giáp ô tô
  const BM = att.kind === 'boss' && BOSS_TYPES[att.bt] ? BOSS_TYPES[att.bt].atkMul || 1 : 1; // boss Gojo: giảm 20% mọi sát thương
  if (pure) dmg = (fx.pct ? (fx.cur ? tg.hp : tg.maxHp) * fx.pct : dmg) * BM; // fx.cur: theo % máu hiện tại
  else {
    dmg *= C.DMGX * (att.st ? (S.baseAtk(att) + (att.st.atk || 0)) / C.ATK : 1) * (att.dmgMul || 1) * BM;
    if (att.form) dmg *= S.formAtkMul(att); // biến hình Saiyan: +10% tấn công mỗi dạng (dạng có F.atk riêng: theo F.atk)
    if (tg.form) dmg /= S.formDefMul(tg);   // …và +10% phòng thủ mỗi dạng (F.def riêng: theo F.def)
    if (att.alloutUntil > now()) dmg *= att.alloutMult || 1; // K'Sante Tất tay
    if (att.khomau) dmg *= BOSS_TYPES[att.bt].khomau.mult;   // K'Sante Khô máu: gấp đôi sát thương
    if (tg.alloutUntil > now()) dmg *= 1.2;
    if (tg.drUntil > now() && !nullify) { dmg *= 1 - (tg.dr || 0); if (tg.drTxt) ps.push(tg.drTxt); } // boss gồng · Thor giáp sấm sét
    if (att.yjPowUntil > now()) dmg *= 1 + 0.04 * (att.yjPow || 0);             // Dương Tiễn: Thần lực +4% sát thương mỗi lớp
    if (att.weakUntil > now()) dmg *= WEAK_MUL;
    if (att.buffUntil > now()) dmg *= 1 + att.buff.atk;
    if (att.powUntil > now()) dmg *= 1 + att.pow;
    dmg *= H.dmgMul(att, tg, wk, ps); // David cường hoá · Sanji Ifrit (heroes.js)
    if (att.kaio) dmg *= 1 + att.kaio * SPECIALS.orangegi.g.atk; // Kaioken cộng dồn
    if (tg.buffUntil > now() && !pen) dmg *= 1 - tg.buff.def;
    if (tg.st && !pen) dmg *= 100 / (100 + C.DEF + (tg.st.def || 0));
    if (tg.minDef && !pen) dmg *= 100 / (100 + tg.minDef); // Titan của Eren: phòng thủ bằng 20% của Eren
    if (tg.kind === 'boss' && tg.def && !pen) dmg *= 100 / (100 + tg.def); // phòng thủ boss theo tổng phòng thủ người chơi
    if (tg.rangedDef && WEAPONS[wk] && WEAPONS[wk].type === 'ranged') dmg *= 1 - tg.rangedDef; // giáp chống đạn (Anh Thuận, thư ký)
    if (tg.veh) { const v = room.veh.get(tg.veh); if (v && VEHICLES[v.k].armor) dmg *= 1 - VEHICLES[v.k].armor; }
    if (PA && PA.dmgUp) dmg *= 1 + PA.dmgUp;                                    // Superman, Iron Man: +40% sát thương
    if (wHit && PA.lowHit && tg.hp < tg.maxHp * 0.5) dmg *= 1 + PA.lowHit;     // Zed: khinh thường kẻ yếu
    if (PA && PA.lowAtk && att.hp < att.maxHp * PA.low) dmg *= 1 + PA.lowAtk; // Zoro, Gohan: máu thấp đánh mạnh hơn
    if (wHit && PA.boss && tg.mob) dmg *= 1 + PA.boss;                         // Tanjiro: diệt quỷ
    if (att.critUntil > now() || (fx && fx.crit)) { dmg *= 1.8; ps.push('💥 CHÍ MẠNG'); }          // đại đao cường hóa
    else if (wHit && PA.crit && Math.random() < PA.crit) { dmg *= 1.8; ps.push('💥 CHÍ MẠNG'); } // Levi
    if (PT && PT.dr) dmg *= 1 - PT.dr;                                          // Titan nữ: da pha lê
    if (PT && PT.spDr && typeof wk === 'string' && wk.startsWith('sp_')) dmg *= 1 - PT.spDr; // Toji: thiên dữ chú phược
    if (PA && PA.spMul && typeof wk === 'string' && wk.startsWith('sp_')) dmg *= PA.spMul;  // Toji, Gojo: chiêu giảm 30% sát thương
    if (tg.pmarkUntil > now()) dmg *= 1.15;                                     // bị Itachi đánh dấu
    if (tg.stanceUntil > now()) dmg *= 1 - (tg.stReduce || 0);                  // Tĩnh Thủy Lưu: giảm sát thương
    if (tg.vulnUntil > now()) dmg *= 1.25;                                      // Thứ Xé Đôi: giảm giáp
    const SK = typeof wk === 'string' && wk.startsWith('sp_') ? spKey(wk) : null;
    if (SK && SK.lowBonus && (tg.hp < tg.maxHp * 0.5 || tg.stunUntil > now() || tg.slowUntil > now() || tg.rootUntil > now() || tg.freezeUntil > now())) dmg *= 1 + SK.lowBonus; // giảm máu / bị khống chế: thêm sát thương
  }
  if (wHit && PA.knockMul) knock *= PA.knockMul; // Sakura: hất văng gấp đôi
  dmg = Math.max(1, Math.round(dmg));
  let blocked = false, final = dmg, stun = 0;
  const t = now();
  const sure = !!(typeof wk === 'string' && wk.startsWith('sp_') && (spKey(wk) || {}).sure); // Vô lượng không xứ: tất trúng
  if (!pure && !pen && !sure && !(wHit && PA.pierce) && !tg.mob && (tg.flags & C.F_BLOCK) && t >= tg.stunUntil && !tg.shieldBroken) {
    const toAtt = Math.atan2(-dx, -dz);
    if (Math.abs(angDiff(toAtt, tg.yaw)) <= (C.BLOCK_ARC * Math.PI) / 360) blocked = true;
  }
  if (blocked) {
    final = Math.round(dmg * (1 - C.BLOCK_REDUCE));
    tg.shield = Math.max(0, tg.shield - dmg * 0.75);
    knock *= 0.35;
    if (tg.shield <= 0) { // vỡ khiên
      tg.shieldBroken = true; stun = 1.6; tg.stunUntil = t + 1600; tg.flags &= ~C.F_BLOCK;
      final = Math.round(dmg * 0.5);
    }
  }
  if (tg.veh) knock *= 0.3;
  let absorbed = 0;
  if (tg.armor > 0 && tg.armorUntil > t && !nullify) { // giáp của K'Sante chặn sát thương
    const ab = Math.min(tg.armor, final); tg.armor -= ab; final -= ab; absorbed = ab;
    if (!tg.mob) bcast(room, { t: 'arm', id: tg.id, a: Math.max(0, Math.ceil(tg.armor)) }); // giáp của người chơi (Lee Sin Kim cang)
    else if (tg.armor <= 0) bcast(room, { t: 'bsk', id: tg.id, k: 'armorbreak' });
  }
  if (wHit && PA.hakaiCh && !blocked && Math.random() < PA.hakaiCh) { final += Math.round(tg.hp * (tg.kind === 'boss' ? 0.02 : PA.hakai)); ps.push('☠️ HỦY DIỆT'); } // Beerus
  if (tg.kind === 'boss') { // ghi sát thương từng người lên boss (cho bảng vinh danh)
    const src = att.owner || att.id;
    if (room.players.has(src)) { tg.dmgBy = tg.dmgBy || {}; tg.dmgBy[src] = (tg.dmgBy[src] || 0) + Math.min(final, tg.hp); }
  }
  tg.hp = Math.max(tg.undyUntil > t ? Math.min(1, tg.hp) : 0, tg.hp - final); // bất tử: máu không xuống dưới 1
  if (tg.kind === 'tower') tg.lastHitAt = t;
  if (room.aram && !att.mob && !tg.mob && att.team !== tg.team && final > 0) towerAggro(room, att, tg, t); // đánh tướng địch ngay dưới trụ của nó: trụ nhắm vào kẻ đánh
  if (att.soul && !att.soul.done && tg !== att && final > 0) att.soul.dealt.set(tg.id, (att.soul.dealt.get(tg.id) || 0) + final); // Yone: hồn ghi lại sát thương đã gây
  if (tg.zMark && tg.zMark.by === (att.owner || att.id) && final > 0) tg.zMark.sum += final; // Zed: dấu ấn tử thần ghi lại sát thương
  if (final > 0 && (!tg.mob || tg.kind === 'boss') && att.profile && att.profile.outfit === 'zed' && typeof wk === 'string' && wk.startsWith('sp_zed') && att.rCd > t) { att.rCd -= 1000; send(att, { t: 'zcdr' }); } // mỗi đòn chiêu trúng tướng: E hồi nhanh 1 giây
  if (tg.dummy) { tg.lastHurt = now(); if (tg.hp <= 0) tg.hp = tg.maxHp; } // hình nhân demo: không bao giờ gục, đứng yên 3 giây thì hồi đầy máu
  if (tg.hp <= 0 && tg.kind === 'boss' && !tg.revived && BOSS_TYPES[tg.bt] && BOSS_TYPES[tg.bt].revive) bossRevive(room, tg); // Gojo: hồi sinh 1 lần
  const by = att.owner || att.id;
  if (!tg.mob && final > 0 && by !== tg.id && room.players.has(by)) (tg.hitBy || (tg.hitBy = new Map())).set(by, t); // KDA: ghi ai vừa đánh trúng (tính hỗ trợ)
  // hiệu ứng lên người chơi: boss (và phân thân) có hiệu ứng riêng; đỡ được bằng khiên thì không dính
  const BT = att.kind === 'boss' ? BOSS_TYPES[att.bt] : null;
  const eff = {};
  let healed = 0;
  if (tg.yjMark > t && final > 0 && !(fx && fx.noMark) && t >= (tg.yjBonusAt || 0)) { // Dương Tiễn: mục tiêu bị Thiên Nhãn đánh dấu chịu thêm sát thương chuẩn
    const yo = room.players.get(tg.yjBy);
    if (yo && yo.alive && (att === yo || att.owner === yo.id)) { tg.yjBonusAt = t + 250; const Kb = SPECIALS.yangjian.r.bonus; room.actions.push({ at: t + 60, fn: () => { if (yo.alive && tg.alive) damage(room, yo, tg, Kb, dx, dz, 0, 'sp_yangjian.m', { tr: 1, noMark: 1 }); } }); bcast(room, { t: 'yj', k: 'markhit', id: tg.id }); }
  }
  if (!att.mob && att.profile && att.profile.outfit === 'honglien' && final > 0 && tg !== att && typeof wk === 'string' && wk.startsWith('sp_honglien') && wk !== 'sp_honglien.p' && t >= (tg.hlSpinAt || 0)) { // Akali: chiêu trúng → xoay liềm chém thêm nhát chí mạng
    tg.hlSpinAt = t + 600; const PAk = S.PASSIVE.honglien;
    bcast(room, { t: 'hl', id: att.id, tg: tg.id, x: r2(tg.x), y: r2(tg.y || 0), z: r2(tg.z) });
    room.actions.push({ at: t + 230, fn: () => { if (att.alive && tg.alive) damage(room, att, tg, PAk.spin, dx, dz, 2, 'sp_honglien.p', { crit: 1 }); } });
  }
  if (att.lsUntil > t && final > 0 && att.alive && tg !== att) { const h = Math.min(att.maxHp - att.hp, Math.round(final * att.lsPct)); if (h > 0) { att.hp += h; healed += h; } } // Hades Q: hút máu
  if (att.qinZUntil > t && final > 0 && att.alive && tg !== att && !att.mob) { const h = Math.min(att.maxHp - att.hp, Math.round(final * SPECIALS.qinshi.z.ls * (tg.mob && tg.kind !== 'boss' ? 0.5 : 1))); if (h > 0) { att.hp += h; healed += h; } } // Tần Thủy Hoàng Z: hút máu
  if (!att.mob && att.profile && S.SIG_WEAPON[att.profile.outfit] && wk === 'sp_' + att.profile.outfit && final > 0 && att.alive && tg !== att) { const h = Math.min(att.maxHp - att.hp, Math.round(final * Q_LIFESTEAL)); if (h > 0) { att.hp += h; healed += h; } } // chiêu Q: hút máu
  if (!att.mob && att.profile && att.profile.outfit === 'viego' && final > 0 && tg !== att) { // Viego: Q đánh dấu 5 giây · đánh thường vào mục tiêu có dấu hồi 5% sát thương gây ra
    if (wk === 'sp_viego') { tg.vgMark = { by: att.id, until: t + 5000 }; bcast(room, { t: 'vmark', id: tg.id, by: att.id, d: 5 }); }
    else if (wHit && tg.vgMark && tg.vgMark.by === att.id && tg.vgMark.until > t && att.alive) { const h = Math.min(att.maxHp - att.hp, Math.round(final * 0.05)); if (h > 0) { att.hp += h; healed += h; } }
  }
  const pe = {}; // hiệu ứng nội tại khi đánh trúng bằng vũ khí đặc trưng
  if (wHit && !blocked) {
    if (PA.burn && (!PA.burnCh || Math.random() < PA.burnCh)) { pe.bleed = PA.burn; ps.push('🔥 BỎNG'); } // burnCh: tỉ lệ gây bỏng (Sanji)
    if (PA.bleed) pe.bleed = PA.bleed;
    if (PA.slow) pe.slow = PA.slow;
    if (PA.stunCh && Math.random() < PA.stunCh) { pe.stun = PA.stun; ps.push(PA.zap ? '🌩️ SÉT ĐÁNH' : '⚡ CHOÁNG'); }
    if (PA.combo) { att.comboN = (t - (att.comboAt || 0) < 2000 ? att.comboN || 0 : 0) + 1; att.comboAt = t; if (att.comboN % PA.combo === 0) { pe.bleed = PA.comboBurn; ps.push('🔥 HINOKAMI'); } }
    if (PA.mark) { if (!(tg.pmarkUntil > t)) ps.push('🎯 ĐÁNH DẤU'); tg.pmarkUntil = t + PA.mark; }
    if (PA.steal && att.alive) { const h = Math.min(att.maxHp - att.hp, Math.round(att.maxHp * PA.steal)); att.hp += h; healed += h; }
    if (tg.mob && pe.stun) tg.stunUntil = Math.max(tg.stunUntil || 0, t + pe.stun * (tg.kind === 'boss' ? 0.5 : 1));
  }
  if (!tg.mob && !blocked && !(fx && fx.noEff)) {
    if (SLOW[wk]) eff.slow = SLOW[wk];
    const spk = spKey(wk);
    if (spk && spk.eff) Object.assign(eff, spk.eff);
    if (BT) Object.assign(eff, BT.eff);
    if (att.kind === 'clone') eff.slow = 1200;
    if (fx && fx.eff) Object.assign(eff, fx.eff);
    Object.assign(eff, pe);
    if (eff.stun) { tg.stunUntil = Math.max(tg.stunUntil, t + eff.stun); tg.flags &= ~C.F_BLOCK; }
    if (eff.freeze && t < tg.freezeImm) delete eff.freeze;
    if (eff.mark) { eff.bleed = Math.max(eff.bleed || 0, eff.mark); tg.markUntil = t + eff.mark; } // sát kiếm: chảy máu nặng theo % máu
    if (eff.slow && tg.slowImmUntil > t) { delete eff.slow; delete eff.slowK; }
    if (eff.slow) { const k = eff.slowK || 0.5; tg.slowK = tg.slowUntil > t ? Math.min(tg.slowK || 0.5, k) : k; tg.slowUntil = t + eff.slow; }
    if (eff.weak) tg.weakUntil = t + eff.weak;
    if (tg.ccImmUntil > t) { delete eff.stun; delete eff.freeze; delete eff.slow; delete eff.silence; delete eff.root; knock = 0; tg.stunUntil = 0; } // miễn khống chế (Sanji, Susanoo)
    if (eff.silence) tg.silenceUntil = Math.max(tg.silenceUntil || 0, t + eff.silence);
    if (eff.root) { tg.rootUntil = Math.max(tg.rootUntil || 0, t + eff.root); if (tg.veh) dismount(room, tg); }
    if (eff.freeze) { tg.freezeUntil = t + eff.freeze; tg.freezeImm = t + eff.freeze + 5000; tg.flags &= ~C.F_BLOCK; }
    if (eff.bleed) { if (!(tg.bleedUntil > t)) tg.bleedNext = t + BLEED.every; tg.bleedUntil = t + eff.bleed; tg.bleedBy = att.id; tg.bleedPct = eff.bleedPct || 0; }
    if (BT && BT.heal && att.alive) { healed = Math.min(att.maxHp - att.hp, Math.round(att.maxHp * BT.heal)); att.hp += healed; }
  }
  if (tg.mob) {
    const spk = spKey(wk); // chiêu hét "Chan đê": choáng cả quái và boss (boss nửa thời gian)
    if (spk && spk.eff && spk.eff.silence) { const ms = spk.eff.silence * (tg.kind === 'boss' ? 0.5 : 1); tg.silenceUntil = Math.max(tg.silenceUntil || 0, t + ms); eff.silence = ms; }
    if (spk && spk.eff && spk.eff.root) { const ms = spk.eff.root * (tg.kind === 'boss' ? 0.5 : 1); tg.stunUntil = Math.max(tg.stunUntil || 0, t + ms); eff.root = ms; }
    if (spk && spk.mobStun && spk.eff && spk.eff.stun) tg.stunUntil = Math.max(tg.stunUntil || 0, t + spk.eff.stun * (tg.kind === 'boss' && !spk.full ? 0.5 : 1));
    const kf = tg.kind === 'boss' ? 0.12 : 0.7;
    tg.kx += dx * knock * kf; tg.kz += dz * knock * kf; tg.lastHitAt = t;
    if (tg.kind === 'boss' && room.players.has(by)) tg.aggro = by;
  }
  bcast(room, { t: 'hit', a: att.id, v: tg.id, d: final, b: blocked ? 1 : 0, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: r2(dx * knock), kz: r2(dz * knock), st: stun, w: wk, sl: (eff.slow || 0) / 1000, sk: eff.slow && eff.slowK ? eff.slowK : undefined, fr: (eff.freeze || 0) / 1000, wn: (eff.weak || 0) / 1000, bl: (eff.bleed || 0) / 1000, bh: healed, ah: healed ? Math.ceil(att.hp) : undefined, u: fx && fx.pct ? 1 : 0, es: (eff.stun || 0) / 1000, mk: (eff.mark || 0) / 1000, si: (eff.silence || 0) / 1000, rt: (eff.root || 0) / 1000, ps: ps.length ? ps.join(' ') : undefined, nf: nullify && (tg.godUntil > t || tg.drUntil > t || tg.armorUntil > t) ? 1 : 0 });
  if (final > 0 || absorbed > 0) H.postDamage(room, att, tg, final, wk, fx, wHit, absorbed); // hồi máu / phản đòn / điểm Cyberware (heroes.js)
  if (tg.hp <= 0) {
    tg.alive = false; tg.kaio = 0;
    if (tg.mob) {
      tg.deadAt = t;
      bcast(room, { t: 'mdead', id: tg.id, by, w: wk });
      if (room.zm) Z.onDeath(room, tg, by);
      else if (tg.kind === 'boss') { room.bossKiller = by; recordBossKill(room, tg, by); bossDefeated(room, tg); checkEnd(room); }
      if (tg.kind === 'tower') towerDown(room, tg, by);
    } else {
      if (tg.veh) dismount(room, tg);
      tg.form = 0; // chết thì mất trạng thái biến hình
      kdaDeath(room, tg, by);
      bcast(room, { t: 'dead', id: tg.id, by, w: wk, rs: room.aram ? S.ARAM.respawn / 1000 : room.zm && room.zm.lives > 0 ? 8 : 0, zm: room.zm ? 1 : 0 });
      if (room.aram) room.actions.push({ at: t + S.ARAM.respawn, fn: () => aramRespawn(room, tg) });
      H.onPlayerDeath(room, att, tg); // Viego: để lại linh hồn ở xác · kết thúc trạng thái nhập xác
      dropAll(room, tg);
      checkEnd(room);
    }
  }
}

// Thuật thức đảo chuyển: hồi sinh rồi khoá 1 người chơi bất kỳ và bắn Hư Thức: Tử (mất 70% máu tối đa)
function bossRevive(room, m) {
  const t = now(), R = BOSS_TYPES[m.bt].revive, wk = 'boss_' + m.bt;
  m.revived = true; m.hp = m.maxHp * R.hp; m.godUntil = t + R.delay + R.warn + 400; m.busyUntil = t + R.delay + R.warn + 500;
  m.charge = m.leap = m.dive = null; m.drUntil = 0; m.enraged = true;
  bcast(room, { t: 'bsk', id: m.id, k: 'revive', x: r2(m.x), z: r2(m.z), d: R.delay / 1000, hp: Math.ceil(m.hp) });
  bcast(room, { t: 'benrage', id: m.id });
  if (R.snap) { // Thanos: găng tay vô cực – búng tay, mọi mục tiêu còn sống mất R.pct máu HIỆN TẠI
    m.godUntil = t + R.delay + R.warn + 600; m.busyUntil = t + R.delay + R.warn + 900;
    room.actions.push({ at: t + R.delay, fn: () => {
      if (!m.alive) return;
      bcast(room, { t: 'ult', id: m.id, name: 'Búng tay – Găng tay Vô Cực', pct: Math.round(R.pct * 100), all: 1 });
      bcast(room, { t: 'bsk', id: m.id, k: 'snap', d: R.warn / 1000, c: R.c });
      room.actions.push({ at: now() + R.warn, fn: () => {
        if (!m.alive) return;
        bcast(room, { t: 'bskx', id: m.id, k: 'snap', c: R.c });
        areaHit(room, m, m.x, 1, m.z, 9999, ULT.mobDmg, 0, wk, { fx: { pct: R.pct, cur: 1, once: new Set() } });
        // sang pha 2: ném đại đao đi, chỉ dùng găng tay
        const T2 = BOSS_TYPES[m.bt].p2, tt = now(); m.p2 = 1; m.charge = null;
        m.next = {}; T2.skills.forEach((K2, i2) => { m.next[K2.id || K2.k] = tt + 2200 + (K2.first || i2 * 2500); });
        m.busyUntil = tt + 1500; m.nextAtk = tt + 2200;
        bcast(room, { t: 'bsk', id: m.id, k: 'swordthrow', x: r2(m.x), z: r2(m.z), yaw: r2(m.yaw), c: R.c });
      } });
    } });
    return;
  }
  room.actions.push({ at: t + R.delay, fn: () => {
    if (!m.alive) return;
    const list = [...room.players.values()].filter((p) => p.alive);
    if (!list.length) return;
    const tg = rand(list);
    bcast(room, { t: 'ult', id: m.id, name: 'Hư Thức: Tử', pct: Math.round(R.pct * 100) });
    bcast(room, { t: 'bsk', id: m.id, k: 'purplelock', tg: tg.id, d: R.warn / 1000, c: R.c });
    room.actions.push({ at: now() + R.warn, fn: () => {
      if (!m.alive || !tg.alive) return;
      const yaw = Math.atan2(tg.x - m.x, tg.z - m.z), len = Math.hypot(tg.x - m.x, tg.z - m.z) + 6; m.yaw = yaw;
      bcast(room, { t: 'kamex', id: m.id, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z), yaw: r2(yaw), len: r2(len), c: R.c, w: R.width, ki: 2, orb: 1 });
      const once = new Set();
      damage(room, m, tg, ULT.mobDmg, Math.sin(yaw), Math.cos(yaw), 22, wk, { pct: R.pct, once }); // mục tiêu bị khoá luôn trúng
      beamHit(room, m, m.x, m.y, m.z, yaw, len, R.width, ULT.mobDmg, 22, wk, { pct: R.pct, once });
    } });
  } });
}
function bossDefeated(room, m) {
  for (const o of room.mobs.values()) if ((o.kind === 'sec' || o.kind === 'dancer') && o.owner === m.id && o.alive) { o.alive = false; o.deadAt = now(); bcast(room, { t: 'mdead', id: o.id, by: 0 }); } // sếp gục, thư ký bỏ chạy
  // phần thưởng: vũ khí huyền thoại của boss + 1 vũ khí hiếm + 1 rương thần thoại (không hồi lại)
  addDrop(room, S.BOSSES[m.bt].drop, m.x, m.z);
  addDrop(room, rand(RARE), m.x + 2, m.z);
  const pos = { x: m.x, y: 0, z: m.z + 2.4 };
  S.resolveCircles(mapOf(room), pos, 1.2);
  const pk = { id: room.pkseq++, k: 'mythic', x: r2(pos.x), z: r2(pos.z), on: true, at: 0, once: true };
  room.pk.push(pk);
  bcast(room, { t: 'pkadd', id: pk.id, k: pk.k, x: pk.x, z: pk.z });
}

/* ----------------------------------------------- Tìm đường (A* trên lưới 0,5 m) cho boss và quái */
// Mọi vật cản trên map là hình tròn; ô bị chặn nếu tâm ô nằm trong vật cản đã nới thêm bán kính con quái.
const NAV = 0.5, navCache = new Map();
let navBudget = Infinity;
function navGrid(map, rad) {
  const key = map.id + '|' + rad.toFixed(2);
  let g = navCache.get(key); if (g) return g;
  const n = Math.ceil((map.half * 2) / NAV), o = -map.half, blk = new Uint8Array(n * n), lim = map.half - 0.6 - rad;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = o + (i + 0.5) * NAV, z = o + (j + 0.5) * NAV; if (Math.abs(x) > lim || Math.abs(z) > lim) blk[j * n + i] = 1; }
  for (const c of map.cols) {
    const R = c.r + rad - 0.12;
    const i0 = Math.max(0, Math.floor((c.x - R - o) / NAV)), i1 = Math.min(n - 1, Math.floor((c.x + R - o) / NAV));
    const j0 = Math.max(0, Math.floor((c.z - R - o) / NAV)), j1 = Math.min(n - 1, Math.floor((c.z + R - o) / NAV));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(o + (i + 0.5) * NAV - c.x, o + (j + 0.5) * NAV - c.z) < R) blk[j * n + i] = 1;
  }
  g = { n, o, blk }; navCache.set(key, g); return g;
}
const navCell = (g, x, z) => [clamp(Math.floor((x - g.o) / NAV), 0, g.n - 1), clamp(Math.floor((z - g.o) / NAV), 0, g.n - 1)];
const navFree = (g, x, z) => { const [i, j] = navCell(g, x, z); return !g.blk[j * g.n + i]; };
function navNear(g, i, j) {
  if (!g.blk[j * g.n + i]) return [i, j];
  for (let r = 1; r <= 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
    const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= g.n || b >= g.n) continue;
    if (!g.blk[b * g.n + a]) return [a, b];
  }
  return null;
}
// đi thẳng được không (bỏ qua 0,6 m đầu: quái có thể đang tì sát tường)
function navClear(g, x1, z1, x2, z2) {
  const d = Math.hypot(x2 - x1, z2 - z1), steps = Math.ceil(d / (NAV * 0.5));
  for (let s = 1; s <= steps; s++) {
    const u = s / steps; if (u * d < 0.6) continue;
    const [i, j] = navCell(g, x1 + (x2 - x1) * u, z1 + (z2 - z1) * u); if (g.blk[j * g.n + i]) return false;
  }
  return true;
}
function navPath(g, sx, sz, tx, tz) {
  const n = g.n, s = navNear(g, ...navCell(g, sx, sz)), e = navNear(g, ...navCell(g, tx, tz));
  if (!s || !e) return null;
  const S0 = s[1] * n + s[0], E = e[1] * n + e[0];
  if (!g.gs) { g.gs = new Float32Array(n * n); g.par = new Int32Array(n * n); g.seen = new Uint32Array(n * n); g.done = new Uint32Array(n * n); g.stamp = 0; }
  const st = ++g.stamp, { gs, par, seen, done, blk } = g, ex = e[0], ez = e[1];
  const h = (i) => { const dx = Math.abs((i % n) - ex), dz = Math.abs(((i / n) | 0) - ez); return dx + dz - 0.5858 * Math.min(dx, dz); };
  const hf = [], hi = [];
  const push = (f, i) => { let k = hf.length; hf.push(f); hi.push(i); while (k > 0) { const q = (k - 1) >> 1; if (hf[q] <= f) break; hf[k] = hf[q]; hi[k] = hi[q]; k = q; } hf[k] = f; hi[k] = i; };
  const pop = () => { const top = hi[0], lf = hf.pop(), li = hi.pop(); const L = hf.length; if (L) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= L) break; if (c + 1 < L && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hf[k] = hf[c]; hi[k] = hi[c]; k = c; } hf[k] = lf; hi[k] = li; } return top; };
  gs[S0] = 0; seen[S0] = st; par[S0] = -1; push(h(S0), S0);
  let found = S0 === E, it = 0;
  while (!found && hf.length && it++ < 60000) {
    const cur = pop(); if (done[cur] === st) continue; done[cur] = st;
    if (cur === E) { found = true; break; }
    const cx = cur % n, cz = (cur / n) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= n || nz >= n) continue;
      const ni = nz * n + nx; if (blk[ni] || done[ni] === st) continue;
      if (dx && dz && (blk[cz * n + nx] || blk[nz * n + cx])) continue; // không cắt góc tường
      const ng = gs[cur] + (dx && dz ? 1.4142 : 1);
      if (seen[ni] !== st || ng < gs[ni]) { seen[ni] = st; gs[ni] = ng; par[ni] = cur; push(ng + h(ni), ni); }
    }
  }
  if (!found) return null;
  const cells = []; for (let i = E; i !== -1; i = par[i]) cells.push(i); cells.reverse();
  const W = (i) => [g.o + ((i % n) + 0.5) * NAV, g.o + (((i / n) | 0) + 0.5) * NAV];
  // rút gọn đường: từ mỗi điểm đi thẳng tới điểm xa nhất còn đi thẳng được
  const out = []; let ax = sx, az = sz, k = 0;
  while (k < cells.length - 1) {
    let j = k + 1;
    while (j + 1 < cells.length) { const [x, z] = W(cells[j + 1]); if (!navClear(g, ax, az, x, z)) break; j++; }
    const p = W(cells[j]); out.push(p); ax = p[0]; az = p[1]; k = j;
  }
  out.push([tx, tz]);
  return out;
}
// hướng đi (vector đơn vị) tới (tx,tz): đi thẳng nếu không vướng, không thì theo đường A* (tính lại khi mục tiêu đổi chỗ)
function steer(m, tx, tz, t, map) {
  const g = navGrid(map, m.rad || 0.5);
  let dx = tx - m.x, dz = tz - m.z;
  if (navClear(g, m.x, m.z, tx, tz)) m.path = null;
  else {
    let P = m.path;
    const stale = !P || ((t - P.at > 900 || Math.hypot(P.tx - tx, P.tz - tz) > 2.5) && t - P.at > 250);
    if (stale && navBudget > 0) { navBudget--; P = m.path = { pts: navPath(g, m.x, m.z, tx, tz) || [[tx, tz]], i: 0, at: t, tx, tz }; }
    if (P) {
      while (P.i < P.pts.length - 1 && Math.hypot(P.pts[P.i][0] - m.x, P.pts[P.i][1] - m.z) < 0.55) P.i++;
      if (P.i < P.pts.length - 1 && navClear(g, m.x, m.z, P.pts[P.i + 1][0], P.pts[P.i + 1][1])) P.i++;
      dx = P.pts[P.i][0] - m.x; dz = P.pts[P.i][1] - m.z;
    }
  }
  const l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}
// chỗ đáp khi dịch chuyển áp sát: sau lưng mục tiêu, không kẹt tường và nhìn thấy mục tiêu
function blinkSpot(map, m, tg) {
  const g = navGrid(map, m.rad), base = (tg.yaw || 0) + Math.PI;
  for (const off of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
    for (const d of [1.9, 2.6]) {
      const a = base + off, x = tg.x + Math.sin(a) * d, z = tg.z + Math.cos(a) * d;
      if (navFree(g, x, z) && !S.lineBlocked(map, x, z, tg.x, tg.z)) return { x, y: 0, z };
    }
  }
  return null;
}

/* --------------------------------------------------------------- AI quái */
function zombieThink(room, m, dt, t) {
  if (m.kind === 'shadow') { const ow = room.players.get(m.owner); if (!ow || !ow.alive) m.until = 0; } // Jin-Woo gục: đội quân bóng tối tan biến
  const Z = m.cfg || minionCfg(m.kind), mwk = m.wk ? m.wk : m.kind === 'shadow' ? 'sp_jinwoo.z' : m.kind === 'clone' ? 'boss_wukong' : m.kind === 'mixi' ? 'mixi' : m.kind === 'bear' ? 'sp_copyninja.r' : m.kind === 'titan' ? 'titanfist' : m.kind === 'blackdog' ? 'sp_yangjian.c' : m.kind === 'flesh' ? 'sp_muzan.c' : 'zombie';
  if (t >= m.until) {
    m.alive = false; m.deadAt = t; bcast(room, { t: 'mdead', id: m.id, by: 0, exp: 1 });
    if (m.kind === 'soulw') { // hết giờ: phát nổ thành linh hồn gây sát thương diện rộng
      const ow = room.players.get(m.owner), KB = ((SPECIALS.hades || {}).kc || {}).boom;
      bcast(room, { t: 'hades', k: 'boom', x: r2(m.x), z: r2(m.z), r: KB.rad });
      if (ow && ow.alive) areaHit(room, ow, m.x, 0.9, m.z, KB.rad, KB.dmg, KB.knock, 'sp_hades.c', { flat: 1 });
    }
    return;
  }
  if (m.castUntil > t) return; // đang tung tuyệt kỹ (Igris · Beru): heroes.js tự dời vị trí
  let tg = nearestFoe(room, m, t, m.leash || 200);
  if (m.kind === 'soulw') { const ow = room.players.get(m.owner), f = ow && ow.hFocus && ow.hFocus.until > t ? room.players.get(ow.hFocus.id) || room.mobs.get(ow.hFocus.id) : null; if (f && f.alive && !friendly(m, f)) tg = f; }
  // khoảng cách tính tới mép mục tiêu (boss to hơn người)
  const bd = tg ? Math.hypot(tg.x - m.x, tg.z - m.z) - ((tg.rad || C.PLAYER_R) - C.PLAYER_R) : 1e9;
  let mx = 0, mz = 0;
  if (tg) {
    const want = Math.atan2(tg.x - m.x, tg.z - m.z);
    m.yaw += clamp(angDiff(want, m.yaw), -8 * dt, 8 * dt);
    const map = mapOf(room), wall = S.lineBlocked(map, m.x, m.z, tg.x, tg.z);
    if (bd > (Z.stop || (m.kind === 'bear' || m.kind === 'blackdog' ? 2.2 : 1.25)) || wall) [mx, mz] = steer(m, tg.x, tg.z, t, map);
    if (!wall && bd < Z.melee.range + 0.3 && t >= m.nextAtk && Math.abs(angDiff(want, m.yaw)) < 0.7 && Math.abs(tg.y - m.y) < 1.7) {
      m.nextAtk = t + 1000; m.lastAtkAt = t;
      if (m.atkMs) m.nextAtk = t + m.atkMs; else if (m.kind === 'blackdog') m.nextAtk = t + 750; else if (m.kind === 'flesh') m.nextAtk = t + 1200; else if (m.kind === 'bear') m.nextAtk = t + 1100; else if (m.kind === 'titan') m.nextAtk = t + 1500;
      bcast(room, { t: 'matk', id: m.id, w: m.w ? m.w : m.kind === 'flesh' ? 'muzanclaw' : m.kind === 'clone' ? 'ruyi' : m.kind === 'bear' || m.kind === 'blackdog' ? 'claw' : m.kind === 'titan' ? 'titanfist' : 'fist' });
      room.actions.push({ at: t + (m.hitMs ? m.hitMs : m.kind === 'flesh' ? 300 : m.kind === 'clone' ? 420 : m.kind === 'bear' || m.kind === 'blackdog' ? 380 : m.kind === 'titan' ? 520 : 180), fn: () => { if (!m.alive) return; const h = meleeHit(room, m, m.yaw, Z.melee, mwk); if (m.healPct && h && h.size) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * m.healPct); } });
    }
  } else {
    const o = room.players.get(m.owner) || room.mobs.get(m.owner);
    if (o && o.alive && Math.hypot(o.x - m.x, o.z - m.z) > 4) { const a = Math.atan2(o.x - m.x, o.z - m.z); m.yaw = a; mx = Math.sin(a); mz = Math.cos(a); }
  }
  for (const o of room.mobs.values()) {
    if (o === m || !o.alive) continue;
    const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), min = m.rad + o.rad + 0.1;
    if (d < min && d > 1e-3) { mx += (dx / d) * 1.2; mz += (dz / d) * 1.2; }
  }
  moveMob(m, mx, mz, Z.speed, dt, t, m.kind === 'mixi' || m.kind === 'bear' || m.kind === 'titan' || m.kind === 'soulw' || m.kind === 'blackdog' || m.kind === 'flesh' || m.kind === 'shadow' ? 1.3 : 0.75);
}
// mục tiêu gần nhất không cùng phe (kẻ tàng hình chỉ bị phát hiện khi ở sát)
function nearestFoe(room, m, t, maxD) {
  if (m.tauntUntil > t) { const o = room.players.get(m.tauntBy); if (o && o.alive && !friendly(m, o)) return o; } // Hulk gầm: bị khiêu khích
  let tg = null, bd = maxD;
  for (const o of targets(room)) {
    if (friendly(m, o)) continue;
    const d = Math.hypot(o.x - m.x, o.z - m.z);
    if ((invis(o, t) || m.blindUntil > t) && d > 3) continue; // tàng hình / bị mù (đạn mù của Tengen): chỉ thấy kẻ đứng sát bên
    if (d < bd) { bd = d; tg = o; }
  }
  return tg;
}
// đi theo hướng (mx,mz); nếu bị kẹt vào tường thì lách sang bên một lúc
function moveMob(m, mx, mz, speed, dt, t, sp) {
  if (Math.hypot(mx, mz) <= 0.01) { m.sp = 0; m.chk = 0; return; }
  if (!m.chk || t - m.chk > 800) {
    if (m.chk && Math.hypot(m.x - m.cx, m.z - m.cz) < speed * 0.25) { m.path = null; m.escUntil = t + 900; m.escAng = Math.atan2(mx, mz) + (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random() * 0.8); }
    m.chk = t; m.cx = m.x; m.cz = m.z;
  }
  if (t < (m.escUntil || 0)) { mx = Math.sin(m.escAng); mz = Math.cos(m.escAng); }
  const l = Math.hypot(mx, mz);
  m.x += (mx / l) * speed * dt; m.z += (mz / l) * speed * dt; m.sp = sp;
}

// sát thương hình nón (phun lửa / hơi thở băng)
function coneHit(room, att, x, z, yaw, len, arc, dmg, knock, wk, fx) {
  const hits = [];
  for (const tg of targets(room)) {
    if (friendly(att, tg) || tg.y > 3.5) continue;
    const dx = tg.x - x, dz = tg.z - z, d = Math.hypot(dx, dz);
    if (d > len + (tg.rad || C.PLAYER_R)) continue;
    if (d > 1.5 && Math.abs(angDiff(Math.atan2(dx, dz), yaw)) > (arc * Math.PI) / 360) continue;
    hits.push(tg); damage(room, att, tg, dmg, dx / (d || 1), dz / (d || 1), knock, wk, fx);
  }
  return hits;
}
const isDragon = (m) => m.bt === 'firedragon' || m.bt === 'icedragon';
// kéo / đẩy một mục tiêu tới (x, z) trong ms mili giây; người chơi thật tự trượt tới ở client, bot và quái dời thẳng
function pullTo(room, o, x, z, ms) {
  const t = now(); if (!o.alive || o.ccImmUntil > t || o.godUntil > t) return false;
  const map = mapOf(room), h = map.half - 1.5, pos = { x: clamp(x, -h, h), y: 0, z: clamp(z, -h, h) };
  S.resolveCircles(map, pos, o.rad || C.PLAYER_R);
  if (o.veh) dismount(room, o);
  if (!o.mob && o.conn) send(o, { t: 'yank', x: r2(pos.x), z: r2(pos.z), d: ms / 1000 });
  else { o.x = pos.x; o.z = pos.z; if (o.mob) { o.kx = o.kz = 0; o.path = null; } }
  return true;
}
// thực hiện 1 kỹ năng boss; trả về false nếu không dùng được lúc này
// kiểu boss theo pha: Thanos sau hồi sinh dùng bộ chiêu/đòn đánh riêng (p2)
const bossT = (m) => { const T = BOSS_TYPES[m.bt]; return m.p2 && T.p2 ? (T.p2c || (T.p2c = { ...T, ...T.p2 })) : T; };
function bossSkill(room, m, K, tg, want, t, map, wk) {
  const T = bossT(m);
  // tuyệt kỹ: sát thương chuẩn theo % máu, mỗi mục tiêu chỉ dính 1 lần
  const eff = K.freeze ? { freeze: K.freeze } : K.stun ? { stun: K.stun } : undefined;
  const fx = K.ult ? { pct: K.pct || ULT.pct, once: new Set(), eff } : eff ? { eff } : undefined;
  const dmg = K.ult ? ULT.mobDmg : K.dmg;
  if (K.ult) bcast(room, { t: 'ult', id: m.id, name: K.ult, pct: Math.round((K.pct || ULT.pct) * 100) });
  switch (K.k) {
    case 'slam': { // vòng sát thương quanh boss (nhảy lên để né)
      m.charge = null; m.busyUntil = t + K.warn + 350; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 400);
      bcast(room, { t: 'matk', id: m.id, w: isDragon(m) ? 'stomp' : T.melee.w });
      bcast(room, { t: 'bsk', id: m.id, k: 'slam', x: r2(m.x), z: r2(m.z), r: K.r, d: K.warn / 1000, c: K.c, ice: K.ice || 0 });
      room.actions.push({ at: t + K.warn, fn: () => { if (!m.alive) return; bcast(room, { t: 'boom', x: r2(m.x), y: 0, z: r2(m.z), r: K.r, c: K.c, g: 1 }); areaHit(room, m, m.x, 0.5, m.z, K.r, dmg, K.knock, wk, { maxY: 1.0, fx }); } });
      return true;
    }
    case 'meteor': { // mưa cầu lửa / băng rơi xuống chỗ người chơi
      m.busyUntil = t + (K.ult ? K.warn + 200 : 500);
      const pts = [];
      for (const p of room.players.values()) {
        if (!p.alive || invis(p, t) || Math.hypot(p.x - m.x, p.z - m.z) > K.max) continue;
        pts.push([r2(p.x + (Math.random() - 0.5) * 2), r2(p.z + (Math.random() - 0.5) * 2)]);
      }
      while (pts.length < K.n + (m.enraged ? 3 : 0)) { const a = Math.random() * 6.28, rr = 3 + Math.random() * 12; pts.push([r2(m.x + Math.sin(a) * rr), r2(m.z + Math.cos(a) * rr)]); }
      bcast(room, { t: 'bsk', id: m.id, k: 'meteor', pts, r: K.r, d: K.warn / 1000, c: K.c, ice: K.ice || 0, rod: K.rod || 0 });
      room.actions.push({ at: t + K.warn, fn: () => { if (!m.alive) return; for (const [x, z] of pts) explode(room, m, x, 0.3, z, K.r, dmg, K.knock, wk, K.c, { fx }); } });
      return true;
    }
    case 'groundpunch': { // Thanos: tích lực rồi đấm xuống đất – mọi mục tiêu trong K.r (50 m) chịu sát thương lớn và bị hất tung
      m.charge = null; m.busyUntil = t + K.warn + 800; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 900);
      bcast(room, { t: 'bsk', id: m.id, k: 'groundpunch', x: r2(m.x), z: r2(m.z), r: K.r, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        bcast(room, { t: 'bskx', id: m.id, k: 'groundpunch', x: r2(m.x), z: r2(m.z), r: K.r, c: K.c });
        for (const tg of targets(room)) {
          if (tg === m || friendly(m, tg) || !tg.alive) continue;
          if ((tg.y || 0) > (K.dodgeY || 0.6)) continue; // đang ở trên không (nhảy) → né được cú đấm đất
          const d = Math.hypot(tg.x - m.x, tg.z - m.z); if (d > K.r + (tg.rad || C.PLAYER_R)) continue;
          damage(room, m, tg, Math.round(K.dmg * (1 - 0.4 * Math.min(1, d / K.r))), (tg.x - m.x) / (d || 1), (tg.z - m.z) / (d || 1), K.knock, wk);
          if (tg.alive && !(tg.ccImmUntil > now()) && !(tg.godUntil > now())) { // hất tung
            if (tg.mob) tg.hop = { start: now(), end: now() + 900 };
            else if (tg.bot) { tg.vy = K.launch; tg.y = Math.max(tg.y, 0.2); }
            else send(tg, { t: 'launch', v: K.launch });
          }
        }
      } });
      return true;
    }
    case 'gauntletheal': { // dùng găng tay hồi máu: đứng gồng K.dur ms rồi hồi K.heal máu tối đa
      if (m.hp >= m.maxHp * 0.97) return false;
      m.charge = null; m.busyUntil = t + K.dur + 200; m.nextAtk = Math.max(m.nextAtk, t + K.dur + 300);
      bcast(room, { t: 'bsk', id: m.id, k: 'gheal', d: K.dur / 1000, c: K.c });
      room.actions.push({ at: t + K.dur, fn: () => {
        if (!m.alive) return;
        m.hp = Math.min(m.maxHp, m.hp + m.maxHp * K.heal);
        bcast(room, { t: 'mheal', id: m.id, hp: Math.ceil(m.hp) });
      } });
      return true;
    }
    case 'stoneshield': { // Khiên bất bại: miễn mọi sát thương K.dur ms
      m.godUntil = t + K.dur; m.busyUntil = t + 500;
      bcast(room, { t: 'bsk', id: m.id, k: 'stoneshield', d: K.dur / 1000, r: K.r, c: K.c });
      return true;
    }
    case 'charge': { // lao tới / cân đẩu vân
      m.yaw = want;
      m.charge = { yaw: want, start: t + K.warn, end: t + K.warn + K.dur, hit: new Set(), K };
      if (K.slash || K.punch) room.actions.push({ at: t + K.warn + K.dur, fn: () => { // kết thúc cú lướt: chém quét / đấm một nhát
        if (!m.alive) return;
        const sx = Math.sin(m.yaw), sz = Math.cos(m.yaw);
        bcast(room, { t: 'bskx', id: m.id, k: K.punch ? 'tpunch' : 'tslash', x: r2(m.x), z: r2(m.z), yaw: r2(m.yaw), r: K.slashR, c: K.c });
        areaHit(room, m, m.x + sx * 2, 1, m.z + sz * 2, K.slashR, K.slashDmg, K.knock, wk, { maxY: 3 });
      } });
      bcast(room, { t: 'bsk', id: m.id, k: 'charge', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: r2(K.speed * K.dur / 1000), d: K.warn / 1000, c: K.c, cloud: K.cloud || 0, sl: K.slash ? 1 : K.punch ? 2 : 0 });
      return true;
    }
    case 'laptop': { // ném loạt màn hình laptop theo đường vòng cung
      m.yaw = want; m.busyUntil = t + K.warn + 350; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 600);
      bcast(room, { t: 'bsk', id: m.id, k: 'laptop', d: K.warn / 1000 });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        const y = tg.alive ? Math.atan2(tg.x - m.x, tg.z - m.z) : m.yaw; m.yaw = y;
        fireWeapon(room, m, y, { k: 'sp', speed: 22, life: 2.6, grav: 10, r: 0.6, count: K.n + (m.enraged ? 2 : 0), spread: K.spread, aoe: 2.4, c: K.c, shape: 'laptop', size: 1.3 }, K.dmg, K.knock, wk, K.max);
      } });
      return true;
    }
    case 'scream': { // hét lớn: ai trong vùng bị bất động (nhảy không né được, đỡ khiên hoặc chạy ra xa)
      m.charge = null; m.busyUntil = t + K.warn + 600; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 300);
      bcast(room, { t: 'bsk', id: m.id, k: 'scream', x: r2(m.x), z: r2(m.z), r: K.r, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        bcast(room, { t: 'bskx', id: m.id, k: 'scream', x: r2(m.x), z: r2(m.z), r: K.r, c: K.c });
        areaHit(room, m, m.x, 1.5, m.z, K.r, dmg, K.knock, wk, { fx });
      } });
      return true;
    }
    case 'glare': // ánh nhìn chết người: vùng hình nón phía trước mắt
    case 'breath': { // phun lửa / hơi thở băng hình nón
      m.yaw = want; m.busyUntil = t + K.warn + 700;
      if (K.k === 'breath') bcast(room, { t: 'matk', id: m.id, w: isDragon(m) ? 'breath' : T.melee.w }); // boss dạng người (Dị Chủng X): diễn động tác đánh thường
      bcast(room, { t: 'bsk', id: m.id, k: K.k, x: r2(m.x), z: r2(m.z), yaw: r2(want), len: K.len, arc: K.arc, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        bcast(room, { t: 'bskx', id: m.id, k: K.k, x: r2(m.x), z: r2(m.z), yaw: r2(m.yaw), len: K.len, arc: K.arc, c: K.c });
        coneHit(room, m, m.x, m.z, m.yaw, K.len, K.arc, dmg, K.knock, wk, fx);
      } });
      return true;
    }
    case 'dive': { // bay lên cao rồi bổ nhào xuống chỗ mục tiêu
      const pos = { x: tg.x, y: 0, z: tg.z }; S.resolveCircles(map, pos, m.rad);
      m.dive = { fx: m.x, fz: m.z, tx: pos.x, tz: pos.z, start: t, end: t + K.warn, K };
      bcast(room, { t: 'bsk', id: m.id, k: 'dive', x: r2(pos.x), z: r2(pos.z), r: K.r, d: K.warn / 1000, c: K.c });
      return true;
    }
    case 'beam': { // chưởng năng lượng thẳng
      m.yaw = want; m.busyUntil = t + K.warn + 500; m.beamUntil = t + K.warn;
      const len = beamLen(map, m.x, m.z, want, K.len);
      bcast(room, { t: 'bsk', id: m.id, k: 'beam', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: r2(len), w: K.width, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        const L2 = beamLen(map, m.x, m.z, want, K.len);
        bcast(room, { t: 'kamex', id: m.id, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z), yaw: r2(want), len: r2(L2), c: K.c, w: K.width });
        beamHit(room, m, m.x, m.y, m.z, want, L2, K.width, dmg, K.knock, wk, fx);
      } });
      return true;
    }
    case 'blink': { // dịch chuyển ra sau lưng mục tiêu rồi đấm
      const pos = blinkSpot(map, m, tg) || { x: tg.x - Math.sin(tg.yaw) * 1.9, y: 0, z: tg.z - Math.cos(tg.yaw) * 1.9 }; S.resolveCircles(map, pos, m.rad); m.path = null;
      bcast(room, { t: 'bsk', id: m.id, k: 'blink', x: r2(m.x), z: r2(m.z), x2: r2(pos.x), z2: r2(pos.z), pn: K.punch || 0, c: K.c, d: K.warn / 1000 });
      m.x = pos.x; m.z = pos.z; m.yaw = Math.atan2(tg.x - m.x, tg.z - m.z);
      m.busyUntil = t + K.warn + 200; m.nextAtk = t + K.warn + 600;
      if (!K.punch) bcast(room, { t: 'matk', id: m.id, w: T.melee.w }); // Thanos: client tự diễn cú đấm (không đổi vũ khí)
      room.actions.push({ at: t + K.warn, fn: () => { if (m.alive) meleeHit(room, m, m.yaw, { dmg: K.dmg, range: K.punch ? 4.2 : 3.3, arc: 150, knock: K.knock }, wk); } });
      return true;
    }
    case 'kiblast': { // bắn loạt cầu năng lượng vào người chơi gần nhất
      const list = [...room.players.values()].filter((p) => p.alive && !invis(p, t) && Math.hypot(p.x - m.x, p.z - m.z) < K.max)
        .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z));
      if (!list.length) return false;
      m.busyUntil = t + K.n * 180 + 200;
      for (let i = 0; i < K.n; i++) {
        const p = list[i % list.length];
        room.actions.push({ at: t + i * 180, fn: () => { if (!m.alive || !p.alive) return; const y = Math.atan2(p.x - m.x, p.z - m.z); m.yaw = y; bcast(room, { t: 'matk', id: m.id, w: T.melee.w }); fireWeapon(room, m, y, KI, K.dmg, K.knock, wk, K.max); } });
      }
      return true;
    }
    case 'shielddash': case 'pathmaker': { // K'Sante: lướt tạo giáp / gồng rồi lao đẩy văng
      m.yaw = want;
      m.charge = { yaw: want, start: t + K.warn, end: t + K.warn + K.dur, hit: new Set(), K };
      if (K.armor) { m.armor = m.maxHp * K.armor; m.armorUntil = t + K.warn + K.armorDur; }
      if (K.dr) { m.dr = K.dr; m.drUntil = t + K.warn + K.dur; }
      bcast(room, { t: 'bsk', id: m.id, k: K.k, x: r2(m.x), z: r2(m.z), yaw: r2(want), len: r2(K.speed * K.dur / 1000), d: K.warn / 1000, c: K.c, a: K.armor ? (K.warn + K.armorDur) / 1000 : 0 });
      return true;
    }
    case 'allout': { // Tất tay: đổi dạng sát thủ
      m.alloutUntil = t + K.dur; m.alloutMult = K.mult; m.alloutSpd = K.spd; m.busyUntil = t + 700; m.armor = 0;
      bcast(room, { t: 'bsk', id: m.id, k: 'allout', d: K.dur / 1000, c: K.c });
      return true;
    }
    case 'leapslash': { // Kẻ Hủy Diệt Giấc Mơ: nhảy vọt tới mục tiêu rồi chém 2 nhát
      const pos = { x: tg.x, y: 0, z: tg.z }, d0 = Math.hypot(tg.x - m.x, tg.z - m.z) || 1;
      pos.x -= ((tg.x - m.x) / d0) * 1.4; pos.z -= ((tg.z - m.z) / d0) * 1.4; // đáp ngay trước mặt mục tiêu
      S.resolveCircles(map, pos, m.rad); m.charge = null; m.path = null;
      m.leap = { fx: m.x, fz: m.z, tx: pos.x, tz: pos.z, start: t, end: t + K.warn, K, tg: tg.id };
      bcast(room, { t: 'bsk', id: m.id, k: 'leapslash', x: r2(pos.x), z: r2(pos.z), r: K.r, d: K.warn / 1000, c: K.c });
      return true;
    }
    case 'bladespin': { // xoay tròn chém: chạy nhanh hơn, giáp ảo, chém quanh người liên tục
      m.spinUntil = t + K.dur; m.spinSpd = K.spd; m.armor = m.maxHp * K.armor; m.armorUntil = t + K.dur;
      bcast(room, { t: 'bsk', id: m.id, k: 'bladespin', d: K.dur / 1000, a: K.dur / 1000, r: K.r, c: K.c });
      for (let at = 250; at < K.dur; at += K.every) room.actions.push({ at: t + at, fn: () => { if (m.alive && m.spinUntil > now()) areaHit(room, m, m.x, m.y + 1.2, m.z, K.r, K.dmg, K.knock, wk); } });
      return true;
    }
    case 'vanish': { // tàng hình 5 giây
      if (m.invisUntil > t) return false;
      m.invisUntil = t + K.dur; m.busyUntil = t + 300; m.aggro = 0;
      bcast(room, { t: 'bsk', id: m.id, k: 'vanish', x: r2(m.x), z: r2(m.z), d: K.dur / 1000 });
      return true;
    }
    case 'deathmark': { // sát kiếm: chém hình quạt phía trước, kẻ trúng mất 10% máu tối đa mỗi giây
      m.yaw = want; m.busyUntil = t + K.warn + 300; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 500);
      bcast(room, { t: 'bsk', id: m.id, k: 'deathmark', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: K.len, arc: K.arc, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        bcast(room, { t: 'bskx', id: m.id, k: 'deathmark', x: r2(m.x), z: r2(m.z), yaw: r2(m.yaw), len: K.len, arc: K.arc, c: K.c });
        coneHit(room, m, m.x, m.z, m.yaw, K.len, K.arc, K.dmg, K.knock, wk, { eff: { mark: K.mark } });
      } });
      return true;
    }
    case 'domain': { // Gojo: bành trướng lãnh địa – vòm đen khép lại, ai bên trong bị choáng + mất % máu (chạy ra khỏi vòng để né)
      m.charge = null; m.busyUntil = t + K.warn + 700; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 500);
      bcast(room, { t: 'bsk', id: m.id, k: 'domain', x: r2(m.x), z: r2(m.z), r: K.r, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        bcast(room, { t: 'bskx', id: m.id, k: 'domain', x: r2(m.x), z: r2(m.z), r: K.r, c: K.c });
        areaHit(room, m, m.x, 1.5, m.z, K.r, dmg, K.knock, wk, { fx, maxY: 6 });
      } });
      return true;
    }
    case 'infinity': { // Vô Hạ Hạn: giảm sát thương nhận + đẩy văng kẻ đứng sát
      m.dr = K.dr; m.drUntil = t + K.dur; m.busyUntil = t + 400;
      bcast(room, { t: 'bsk', id: m.id, k: 'infinity', d: K.dur / 1000, r: K.r, c: K.c });
      for (let at = 300; at < K.dur; at += K.every) room.actions.push({ at: t + at, fn: () => { if (m.alive && m.drUntil > now()) areaHit(room, m, m.x, m.y + 1.2, m.z, K.r, K.dmg, K.knock, wk); } });
      return true;
    }
    case 'blue': { // Thương: quả cầu xanh tại chỗ mục tiêu, hút người xung quanh vào giữa rồi nổ
      const cx = tg.x, cz = tg.z; m.yaw = want; m.busyUntil = t + K.warn + 300;
      bcast(room, { t: 'bsk', id: m.id, k: 'blue', x: r2(cx), z: r2(cz), r: K.r, d: K.warn / 1000, a: (K.ticks * K.every) / 1000, c: K.c });
      for (let i = 0; i < K.ticks; i++) room.actions.push({ at: t + K.warn + i * K.every, fn: () => {
        if (!m.alive) return;
        for (const o of targets(room)) {
          if (friendly(m, o)) continue;
          const dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz);
          if (d > K.r || d < 0.6) continue;
          damage(room, m, o, K.dmg, dx / d, dz / d, K.pull * Math.min(1, d / 3), wk);
        }
      } });
      room.actions.push({ at: t + K.warn + K.ticks * K.every, fn: () => { if (m.alive) explode(room, m, cx, 1, cz, K.endR, K.endDmg, K.endKnock, wk, K.c); } });
      return true;
    }
    case 'red': { // Hách: búng quả cầu đỏ nổ đẩy văng cực mạnh
      m.yaw = want; m.busyUntil = t + K.warn + 300; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 500);
      bcast(room, { t: 'bsk', id: m.id, k: 'red', d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        const y = tg.alive ? Math.atan2(tg.x - m.x, tg.z - m.z) : m.yaw; m.yaw = y;
        fireWeapon(room, m, y, { k: 'sp', speed: 34, life: 1.2, grav: 0, r: 0.8, count: 1, spread: 0, aoe: K.aoe, c: K.c, shape: '', size: 1.7 }, K.dmg, K.knock, wk, K.max + 6);
      } });
      return true;
    }
    case 'purple': { // Hư Thức: Tử – khối cầu tím khổng lồ quét thẳng, xuyên mọi vật cản
      m.yaw = want; m.busyUntil = t + K.warn + 600; m.beamUntil = t + K.warn;
      bcast(room, { t: 'bsk', id: m.id, k: 'purple', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: K.len, w: K.width, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        bcast(room, { t: 'kamex', id: m.id, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z), yaw: r2(want), len: K.len, c: K.c, w: K.width, ki: 2, orb: 1 });
        beamHit(room, m, m.x, m.y, m.z, want, K.len, K.width, dmg, K.knock, wk, fx);
      } });
      return true;
    }
    case 'firekick': { // Anh Bảy: sút bóng lửa bay thẳng xuyên cả bản đồ (xuyên tường)
      m.yaw = want; m.busyUntil = t + K.warn + 500; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 600);
      bcast(room, { t: 'bsk', id: m.id, k: 'firekick', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: K.len, w: K.width, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        bcast(room, { t: 'bskx', id: m.id, k: 'firekick', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: K.len, c: K.c });
        beamHit(room, m, m.x, m.y, m.z, want, K.len, K.width, dmg, K.knock, wk, fx);
      } });
      return true;
    }
    case 'siu': { // bật nhảy tới mục tiêu, tiếp đất hô "Siuuu": choáng 5 giây quanh chỗ đáp
      const pos = { x: tg.x, y: 0, z: tg.z }, d0 = Math.hypot(tg.x - m.x, tg.z - m.z) || 1;
      pos.x -= ((tg.x - m.x) / d0) * 1.2; pos.z -= ((tg.z - m.z) / d0) * 1.2;
      S.resolveCircles(map, pos, m.rad); m.charge = null; m.path = null;
      m.leap = { fx: m.x, fz: m.z, tx: pos.x, tz: pos.z, start: t, end: t + K.warn, K, tg: tg.id };
      bcast(room, { t: 'bsk', id: m.id, k: 'siu', x: r2(pos.x), z: r2(pos.z), r: K.r, d: K.warn / 1000, c: K.c });
      return true;
    }
    case 'volley': { // bật nhảy vô lê 3 quả bóng vàng
      m.yaw = want; m.hop = { start: t, end: t + K.warn + 350 }; m.busyUntil = t + K.warn + 450; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 600);
      bcast(room, { t: 'bsk', id: m.id, k: 'volley', d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        const y = tg.alive ? Math.atan2(tg.x - m.x, tg.z - m.z) : m.yaw; m.yaw = y;
        bcast(room, { t: 'matk', id: m.id, w: T.melee.w });
        fireWeapon(room, m, y, { k: 'sp', speed: 30, life: 1.6, grav: 4, r: 0.55, count: K.n, spread: K.spread, aoe: K.aoe, c: K.c, shape: 'goldball', size: 1 }, dmg, K.knock, wk, K.max + 6);
      } });
      return true;
    }
    case 'rage': { // truy sát: x2 tốc chạy 20 giây, mắt rực đỏ, cú sút gây choáng
      m.rageUntil = t + K.dur; m.rageK = K; m.busyUntil = t + 600;
      bcast(room, { t: 'bsk', id: m.id, k: 'rage', d: K.dur / 1000, c: K.c });
      return true;
    }
    case 'chande': { // Tú Sena: dội xô nước – làn sóng lớn quét thẳng, kẻ trúng bị cuốn trôi theo dòng nước
      m.charge = null; m.yaw = want; m.busyUntil = t + K.warn + 500; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 600);
      bcast(room, { t: 'bsk', id: m.id, k: 'chande', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: K.len, w: K.width, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        const sx = Math.sin(want), sz = Math.cos(want);
        bcast(room, { t: 'bskx', id: m.id, k: 'chande', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: K.len, w: K.width, c: K.c });
        const hits = beamHit(room, m, m.x, m.y, m.z, want, K.len, K.width, dmg, K.knock, wk, { eff: { slow: K.slow } });
        for (const o of hits) if (o.alive && o !== m) pullTo(room, o, o.x + sx * K.carry, o.z + sz * K.carry, 750);
      } });
      return true;
    }
    case 'djset': { // Tú Sena: triệu hồi bàn DJ, cởi trần khoác đồ Krixi, bật nhạc – choáng + mất K.pct máu tối đa mọi mục tiêu trong K.r
      m.charge = null; m.yaw = want; m.busyUntil = t + K.warn + K.dur; m.nextAtk = Math.max(m.nextAtk, t + K.warn + K.dur + 100);
      bcast(room, { t: 'bsk', id: m.id, k: 'djset', x: r2(m.x), z: r2(m.z), yaw: r2(want), r: K.r, d: K.warn / 1000, a: (K.warn + K.dur) / 1000, c: K.c });
      const n = Math.round(K.dur / K.every);
      for (let i = 0; i < n; i++) room.actions.push({ at: t + K.warn + i * K.every, fn: () => { // nhạc chạy suốt K.dur: mỗi nhịp đánh lại cả vùng
        if (!m.alive) return;
        bcast(room, { t: 'bskx', id: m.id, k: 'djset', x: r2(m.x), z: r2(m.z), r: K.r, c: K.c, n: i });
        areaHit(room, m, m.x, 1.5, m.z, K.r, K.mobDmg, 2, wk, { fx: { pct: K.pct, once: new Set(), eff: { stun: K.stun } }, maxY: 8 });
        for (const o of room.mobs.values()) if (o.alive && o !== m && !friendly(m, o) && Math.hypot(o.x - m.x, o.z - m.z) < K.r) o.stunUntil = Math.max(o.stunUntil || 0, now() + K.stun * (o.kind === 'boss' ? 0.5 : 1));
      } });
      return true;
    }
    case 'donate': { // Tú Sena: xin donate – kéo mọi mục tiêu trong K.r vào tầm đánh, choáng, hút K.pct máu tối đa của từng người hồi cho hắn
      m.charge = null; m.busyUntil = t + K.warn + 700; m.nextAtk = Math.max(m.nextAtk, t + K.warn + 450);
      bcast(room, { t: 'bsk', id: m.id, k: 'donate', x: r2(m.x), z: r2(m.z), r: K.r, d: K.warn / 1000, c: K.c });
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        const fx = { pct: K.pct, once: new Set(), eff: { stun: K.stun } }, list = [], pts = [];
        for (const o of targets(room)) {
          if (o === m || friendly(m, o) || !o.alive) continue;
          if (Math.hypot(o.x - m.x, o.z - m.z) <= K.r + (o.rad || C.PLAYER_R)) list.push(o);
        }
        if (!list.length) return;
        let heal = 0;
        for (const o of list) {
          const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz), reach = m.rad + (o.rad || C.PLAYER_R) + 1.0;
          const a = d > 0.05 ? Math.atan2(dx, dz) : m.yaw;
          pts.push([r2(o.x), r2(o.z), o.id]);
          if (d > reach) pullTo(room, o, m.x + Math.sin(a) * reach, m.z + Math.cos(a) * reach, 380);
          const hp0 = o.hp; damage(room, m, o, K.mobDmg, 0, 0, 0, wk, fx); heal += Math.max(0, hp0 - o.hp);
          if (o.mob && o.alive) o.stunUntil = Math.max(o.stunUntil || 0, now() + K.stun * (o.kind === 'boss' ? 0.5 : 1));
        }
        if (heal > 0 && m.alive) { m.hp = Math.min(m.maxHp, m.hp + heal); bcast(room, { t: 'mheal', id: m.id, hp: Math.ceil(m.hp) }); }
        bcast(room, { t: 'bskx', id: m.id, k: 'donate', x: r2(m.x), z: r2(m.z), pts, h: Math.round(heal), c: K.c });
      } });
      return true;
    }
    case 'motchay': { // Tú Sena: dịch chuyển tới sát mục tiêu rồi phang một gậy bóng chày cực mạnh (hất văng + choáng ngắn)
      const pos = blinkSpot(map, m, tg) || { x: tg.x - Math.sin(tg.yaw || 0) * 1.9, y: 0, z: tg.z - Math.cos(tg.yaw || 0) * 1.9 }; S.resolveCircles(map, pos, m.rad);
      m.path = null; m.charge = null;
      bcast(room, { t: 'bsk', id: m.id, k: 'motchay', x: r2(m.x), z: r2(m.z), x2: r2(pos.x), z2: r2(pos.z), d: K.warn / 1000, c: K.c });
      m.x = pos.x; m.z = pos.z; m.yaw = Math.atan2(tg.x - m.x, tg.z - m.z);
      m.busyUntil = t + K.warn + 450; m.nextAtk = t + K.warn + 800;
      room.actions.push({ at: t + K.warn, fn: () => {
        if (!m.alive) return;
        if (tg.alive && Math.hypot(tg.x - m.x, tg.z - m.z) < 6) m.yaw = Math.atan2(tg.x - m.x, tg.z - m.z);
        bcast(room, { t: 'bskx', id: m.id, k: 'motchay', x: r2(m.x), z: r2(m.z), yaw: r2(m.yaw), c: K.c });
        meleeHit(room, m, m.yaw, { dmg: K.dmg, range: 4.6, arc: 170, knock: K.knock }, wk, { eff: { stun: K.stun } });
      } });
      return true;
    }
    case 'dancers': { // Tú Sena gọi 5 cô vũ công lên sân khấu (thay những cô đã gục)
      const have = [...room.mobs.values()].filter((o) => o.alive && o.kind === 'dancer' && o.owner === m.id).map((o) => o.slot);
      if (have.length >= K.n) return false;
      for (let i = 0; i < K.n; i++) {
        if (have.includes(i)) continue;
        const a = m.yaw + Math.PI + (i - (K.n - 1) / 2) * 0.62, pos = { x: m.x + Math.sin(a) * 3.2, y: 0, z: m.z + Math.cos(a) * 3.2 };
        S.resolveCircles(map, pos, DANCER.rad); spawnDancer(room, m, i, pos.x, pos.z, a + Math.PI);
      }
      bcast(room, { t: 'bsk', id: m.id, k: 'dancers', x: r2(m.x), z: r2(m.z) });
      m.busyUntil = t + 900;
      return true;
    }
    case 'secretaries': { // gọi thư ký (thay những cô đã gục)
      const have = [...room.mobs.values()].filter((o) => o.alive && o.kind === 'sec' && o.owner === m.id).map((o) => o.slot);
      if (have.length >= K.n) return false;
      for (let i = 0; i < K.n; i++) {
        if (have.includes(i)) continue;
        const a = m.yaw + Math.PI + (i - 1.5) * 0.7, pos = { x: m.x + Math.sin(a) * 2.8, y: 0, z: m.z + Math.cos(a) * 2.8 };
        S.resolveCircles(map, pos, SEC.rad); spawnSecretary(room, m, i, pos.x, pos.z, a + Math.PI);
      }
      bcast(room, { t: 'bsk', id: m.id, k: 'secretaries', x: r2(m.x), z: r2(m.z) });
      m.busyUntil = t + 700;
      return true;
    }
    case 'clones': { // phân thân: gọi K.n bản sao đi đánh người chơi
      let alive = 0; for (const o of room.mobs.values()) if (o.alive && o.kind === 'clone' && o.owner === m.id) alive++;
      if (alive >= K.n) return false;
      for (let i = 0; i < K.n - alive; i++) { const a = (i / K.n) * Math.PI * 2; spawnMinion(room, m, 'clone', m.x + Math.sin(a) * 2.6, m.z + Math.cos(a) * 2.6, a); }
      bcast(room, { t: 'bsk', id: m.id, k: 'clones', x: r2(m.x), z: r2(m.z) });
      m.busyUntil = t + 600;
      return true;
    }
  }
  return false;
}
function bossThink(room, m, dt, t, map) {
  const T = bossT(m), cdm = m.enraged ? 0.65 : 1, wk = 'boss_' + m.bt;
  if (!m.enraged && m.hp < m.maxHp * 0.4) { m.enraged = true; bcast(room, { t: 'benrage', id: m.id }); }
  if (T.khomau && !m.khomau && m.hp < m.maxHp * T.khomau.at) { // K'Sante: Khô máu
    const KM = T.khomau; m.khomau = true; m.busyUntil = t + KM.delay + 200; m.charge = null;
    bcast(room, { t: 'bsk', id: m.id, k: 'khomau', x: r2(m.x), z: r2(m.z), r: KM.r, d: KM.delay / 1000 });
    room.actions.push({ at: t + KM.delay, fn: () => { if (m.alive) areaHit(room, m, m.x, 0.5, m.z, KM.r, KM.dmg, KM.knock, wk, { maxY: 2 }); } });
    return;
  }
  if (t < room.goAt) return;
  if (m.dive) { // đang bay bổ nhào
    const d = m.dive, u = Math.min(1, (t - d.start) / (d.end - d.start));
    m.x = d.fx + (d.tx - d.fx) * u; m.z = d.fz + (d.tz - d.fz) * u; m.y = Math.sin(u * Math.PI) * 9; m.sp = 1.2;
    m.yaw = Math.atan2(d.tx - d.fx, d.tz - d.fz);
    if (u >= 1) {
      m.y = 0; m.dive = null; const K = d.K;
      bcast(room, { t: 'boom', x: r2(m.x), y: 0, z: r2(m.z), r: K.r, c: K.c, g: 1 });
      areaHit(room, m, m.x, 0.5, m.z, K.r, K.dmg, K.knock, wk, { maxY: 1.2 });
      m.busyUntil = t + 500;
    }
    return;
  }
  if (m.hop) { // Anh Bảy: bật nhảy vô lê tại chỗ
    const u = (t - m.hop.start) / (m.hop.end - m.hop.start);
    if (u >= 1) { m.y = 0; m.hop = null; } else m.y = Math.sin(Math.max(0, u) * Math.PI) * 3;
  }
  if (m.leap) { // Kẻ Hủy Diệt Giấc Mơ: đang nhảy vọt tới mục tiêu
    const d = m.leap, K = d.K, u = Math.min(1, (t - d.start) / (d.end - d.start));
    m.x = d.fx + (d.tx - d.fx) * u; m.z = d.fz + (d.tz - d.fz) * u; m.y = Math.sin(u * Math.PI) * 5; m.sp = 1.2;
    m.yaw = Math.atan2(d.tx - d.fx, d.tz - d.fz);
    if (u >= 1 && K.k === 'siu') { // tiếp đất: hô Siuuu, choáng mọi kẻ địch quanh chỗ đáp
      m.y = 0; m.leap = null; m.busyUntil = t + 900; m.nextAtk = Math.max(m.nextAtk, t + 1000);
      bcast(room, { t: 'bskx', id: m.id, k: 'siu', x: r2(m.x), z: r2(m.z), r: K.r, c: K.c });
      areaHit(room, m, m.x, 0.8, m.z, K.r, K.dmg, K.knock, wk, { fx: { eff: { stun: K.stun } }, maxY: 3 });
      return;
    }
    if (u >= 1) {
      m.y = 0; m.leap = null; m.busyUntil = t + K.gap + 450; m.nextAtk = Math.max(m.nextAtk, t + K.gap + 600);
      const slash = (n) => { // chém mạnh; hạ gục được ai thì chiêu hồi lại ngay
        if (!m.alive) return;
        const main = room.players.get(d.tg) || room.mobs.get(d.tg);
        if (main && main.alive) m.yaw = Math.atan2(main.x - m.x, main.z - m.z);
        const foes = targets(room).filter((o) => o !== m && !friendly(m, o));
        bcast(room, { t: 'bskx', id: m.id, k: 'bladeslash', x: r2(m.x), z: r2(m.z), yaw: r2(m.yaw), r: K.r, c: K.c, n });
        coneHit(room, m, m.x, m.z, m.yaw, K.r, 230, K.dmg, K.knock, wk);
        if (foes.some((o) => !o.alive) && m.alive) { m.next.leapslash = now() + 300; bcast(room, { t: 'bsk', id: m.id, k: 'leapreset' }); }
      };
      slash(1);
      room.actions.push({ at: t + K.gap, fn: () => slash(2) });
    }
    return;
  }
  if (m.charge) {
    const c = m.charge, K = c.K;
    if (t < c.start) { m.sp = 0; return; }
    if (t < c.end) {
      const sx = Math.sin(c.yaw), sz = Math.cos(c.yaw);
      m.x += sx * K.speed * dt; m.z += sz * K.speed * dt; m.yaw = c.yaw; m.sp = 1.3;
      for (const tg of targets(room)) {
        if (tg === m || friendly(m, tg) || c.hit.has(tg.id) || tg.y > 2.6) continue;
        if (Math.hypot(tg.x - m.x, tg.z - m.z) < m.rad + (tg.rad || C.PLAYER_R) + 0.4) { c.hit.add(tg.id); damage(room, m, tg, K.dmg, sx, sz, K.knock, wk, K.stun ? { eff: { stun: K.stun } } : undefined); }
      }
      return;
    }
    m.charge = null;
  }
  if (t < m.busyUntil) { m.sp = 0; return; }
  if (m.demo) { m.sp = 0; m.hp = m.maxHp; return; } // demo boss: đứng yên chờ người xem bấm chiêu
  // tự tìm mục tiêu gần nhất; đầu trận chỉ đánh kẻ lại gần (hoặc đã đánh nó) để người chơi kịp lấy đồ
  const hunting = t - room.goAt > BOSS.grace || t - m.lastHitAt < 8000 || m.rageUntil > t; // truy sát: săn khắp bản đồ
  const tg = nearestFoe(room, m, t, hunting ? 400 : BOSS.sight);
  if (!tg && m.blindUntil > t) { m.sp = 0; return; } // bị mù: đứng ngơ ngác, không về chỗ cũ hồi máu
  const bd = tg ? Math.hypot(tg.x - m.x, tg.z - m.z) : 1e9;
  const spd = T.speed * (m.enraged ? 1.3 : 1) * (m.alloutUntil > t ? m.alloutSpd : 1) * (m.spinUntil > t ? m.spinSpd : 1) * (m.rageUntil > t ? m.rageK.spd : 1);
  if (!tg) { // về chỗ cũ + hồi máu
    const dh = Math.hypot(m.home.x - m.x, m.home.z - m.z);
    if (dh > 1.5) { const [ux, uz] = steer(m, m.home.x, m.home.z, t, map); m.yaw = Math.atan2(ux, uz); moveMob(m, ux, uz, spd, dt, t, 0.7); }
    else m.sp = 0;
    if (t - m.lastHitAt > 5000) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.025 * dt);
    return;
  }
  const want = Math.atan2(tg.x - m.x, tg.z - m.z), df = angDiff(want, m.yaw);
  m.yaw += clamp(df, -(m.enraged ? 6 : 4) * dt, (m.enraged ? 6 : 4) * dt);
  m.sp = 0;
  if (!(m.silenceUntil > t)) for (const K of T.skills) { // bị câm lặng: không ra chiêu
    const key = K.id || K.k;
    if (t < (m.next[key] || 0)) continue;
    if ((K.max && bd > K.max) || (K.min && bd < K.min)) continue;
    if (K.los && S.lineBlocked(map, m.x, m.z, tg.x, tg.z)) continue;
    if (bossSkill(room, m, K, tg, want, t, map, wk)) { m.next[key] = t + (K.ult ? ULT.cd : K.cd) * cdm; if (m.bt === 'thuan') healSecretaries(room, m, t); return; }
  }
  const ME = T.melee, wall = S.lineBlocked(map, m.x, m.z, tg.x, tg.z);
  if (!wall && bd < ME.range + 0.3 && t >= m.nextAtk && Math.abs(df) < 0.5) {
    m.nextAtk = t + ME.cd * (m.enraged ? 0.7 : 1); m.lastAtkAt = t;
    bcast(room, { t: 'matk', id: m.id, w: ME.w });
    room.actions.push({ at: t + ME.at, fn: () => {
      if (!m.alive) return;
      if (m.rageUntil > now()) { const RK = m.rageK; meleeHit(room, m, m.yaw, { ...ME, dmg: ME.dmg * RK.kickMul, knock: ME.knock * 1.8 }, wk, { eff: { stun: RK.kickStun } }); } // cú sút truy sát: cực mạnh, gây choáng
      else meleeHit(room, m, m.yaw, ME, wk);
    } });
  } else if (wall || bd > ME.range * 0.65) { // bị tường chắn thì đi vòng (ra cửa) theo đường tìm được
    const [ux, uz] = steer(m, tg.x, tg.z, t, map);
    if (m.path) m.yaw += clamp(angDiff(Math.atan2(ux, uz), m.yaw), -8 * dt, 8 * dt);
    moveMob(m, ux, uz, spd, dt, t, 0.75);
  }
}
function spawnSecretary(room, boss, slot, x, z, yaw) {
  const T = BOSS_TYPES[boss.bt], t = now(), hp = Math.round(boss.maxHp * SEC.frac), sw = SEC.kinds[slot % SEC.kinds.length];
  const m = { id: nextPid++, mob: true, kind: 'sec', sw, slot, owner: boss.id, team: boss.team, x, y: 0, z, yaw, sp: 0, flags: 0, hp, maxHp: hp,
    rad: SEC.rad, h: SEC.h, alive: true, until: Infinity, born: t, nextAtk: t + 900, kx: 0, kz: 0, lastAtkAt: 0, dmgMul: boss.dmgMul,
    atk: T.melee.dmg * SEC.frac, speed: T.speed * SEC.frac, rangedDef: (T.rangedDef || 0) * SEC.frac };
  room.mobs.set(m.id, m);
  bcast(room, { t: 'mob', ...mobInfo(m) });
}
function spawnDancer(room, boss, slot, x, z, yaw) {
  const T = BOSS_TYPES[boss.bt], t = now(), hp = Math.round(boss.maxHp * DANCER.frac);
  const m = { id: nextPid++, mob: true, kind: 'dancer', sw: String(slot % 5), slot, owner: boss.id, team: boss.team, x, y: 0, z, yaw, sp: 0, flags: 0, hp, maxHp: hp,
    rad: DANCER.rad, h: DANCER.h, alive: true, until: Infinity, born: t, nextAtk: t + 800 + slot * 150, nextDance: t + 1500 + slot * 700, danceUntil: 0, kx: 0, kz: 0, lastAtkAt: 0, dmgMul: boss.dmgMul,
    atk: T.melee.dmg * DANCER.atkK, speed: T.speed * DANCER.spd, rangedDef: (T.rangedDef || 0) * DANCER.frac };
  room.mobs.set(m.id, m);
  bcast(room, { t: 'mob', ...mobInfo(m) });
}
function dancerThink(room, m, dt, t, map) {
  const boss = room.mobs.get(m.owner);
  if (!boss || !boss.alive) { m.alive = false; m.deadAt = t; bcast(room, { t: 'mdead', id: m.id, by: 0 }); return; }
  const wk = 'boss_tusena';
  if (t < m.danceUntil) { // đang nhảy: xoay người, rải tiền ra xung quanh
    m.yaw += dt * 7; m.sp = 0;
    if (t >= (m.nextSpray || 0)) {
      m.nextSpray = t + 600;
      fireWeapon(room, m, m.yaw, { ...DANCER.money, count: 6, spread: Math.PI / 3, life: 0.7 }, m.atk * 0.6, 3, wk, 0, 0);
    }
    return;
  }
  const tg = nearestFoe(room, m, t, 70);
  let mx = 0, mz = 0;
  if (tg) {
    const dx = tg.x - m.x, dz = tg.z - m.z, d = Math.hypot(dx, dz) - ((tg.rad || C.PLAYER_R) - C.PLAYER_R), want = Math.atan2(dx, dz);
    const wall = S.lineBlocked(map, m.x, m.z, tg.x, tg.z);
    m.yaw += clamp(angDiff(want, m.yaw), -9 * dt, 9 * dt);
    if (!wall && t >= m.nextAtk && Math.abs(angDiff(want, m.yaw)) < 0.6 && Math.abs(tg.y - m.y) < 2.5) {
      if (t >= m.nextDance && d < 18) { // nhảy múa tung tiền
        m.nextDance = t + DANCER.danceCd + Math.random() * 2500; m.danceUntil = t + DANCER.danceDur; m.nextSpray = t + 300; m.nextAtk = t + DANCER.danceDur + 400;
        bcast(room, { t: 'bsk', id: m.id, k: 'dance', d: DANCER.danceDur / 1000 });
        return;
      } else if (d < DANCER.slap) { // tát cháy má, choáng nhẹ (mỗi mục tiêu tối đa 1 lần choáng / 2,5 s)
        m.nextAtk = t + 1300; m.lastAtkAt = t;
        bcast(room, { t: 'bsk', id: m.id, k: 'slap' });
        room.actions.push({ at: t + 200, fn: () => {
          if (!m.alive) return;
          const st = now(), stun = tg.alive && !(tg.slapImm > st); if (stun) tg.slapImm = st + 2500;
          const hits = meleeHit(room, m, m.yaw, { dmg: m.atk, range: DANCER.slap + 0.2, arc: 120, knock: 5 }, wk, stun ? { eff: { stun: DANCER.slapStun } } : undefined);
          bcast(room, { t: 'bskx', id: m.id, k: 'slap', x: r2(m.x + Math.sin(m.yaw) * 1.1), z: r2(m.z + Math.cos(m.yaw) * 1.1), h: hits.size ? 1 : 0 });
        } });
      } else if (d < DANCER.range) { // ném xấp tiền
        m.nextAtk = t + 1700 + Math.random() * 800; m.lastAtkAt = t;
        bcast(room, { t: 'bsk', id: m.id, k: 'secthrow' });
        room.actions.push({ at: t + 240, fn: () => { if (m.alive) fireWeapon(room, m, tg.alive ? Math.atan2(tg.x - m.x, tg.z - m.z) : m.yaw, DANCER.money, m.atk, 4, wk, DANCER.range + 4); } });
      }
    }
    if (d > 1.4 || wall) [mx, mz] = steer(m, tg.x, tg.z, t, map);
  } else if (Math.hypot(boss.x - m.x, boss.z - m.z) > 4) [mx, mz] = steer(m, boss.x, boss.z, t, map);
  for (const o of room.mobs.values()) {
    if (o === m || !o.alive) continue;
    const ex = m.x - o.x, ez = m.z - o.z, e = Math.hypot(ex, ez), min = m.rad + o.rad + 0.1;
    if (e < min && e > 1e-3) { mx += (ex / e) * 1.2; mz += (ez / e) * 1.2; }
  }
  moveMob(m, mx, mz, m.speed, dt, t, 0.6);
}
// sếp ra chiêu: thư ký đã có mặt đủ 20 giây được hồi máu
function healSecretaries(room, boss, t) {
  for (const o of room.mobs.values()) {
    if (o.kind !== 'sec' || o.owner !== boss.id || !o.alive || t - o.born < SEC.healAfter || o.hp >= o.maxHp) continue;
    o.hp = Math.min(o.maxHp, o.hp + o.maxHp * SEC.heal);
    bcast(room, { t: 'mheal', id: o.id, hp: Math.ceil(o.hp) });
  }
}
function secThink(room, m, dt, t, map) {
  const boss = room.mobs.get(m.owner);
  if (!boss || !boss.alive) { m.alive = false; m.deadAt = t; bcast(room, { t: 'mdead', id: m.id, by: 0 }); return; }
  const tg = nearestFoe(room, m, t, 70);
  let mx = 0, mz = 0;
  if (tg) {
    const dx = tg.x - m.x, dz = tg.z - m.z, d = Math.hypot(dx, dz) - ((tg.rad || C.PLAYER_R) - C.PLAYER_R), want = Math.atan2(dx, dz);
    const wall = S.lineBlocked(map, m.x, m.z, tg.x, tg.z);
    m.yaw += clamp(angDiff(want, m.yaw), -8 * dt, 8 * dt);
    if (!wall && t >= m.nextAtk && Math.abs(angDiff(want, m.yaw)) < 0.6 && Math.abs(tg.y - m.y) < 2.5) {
      if (d < 2.1) { // tát / quật đồ đang cầm
        m.nextAtk = t + 1200; m.lastAtkAt = t;
        bcast(room, { t: 'matk', id: m.id, w: 'fist' });
        room.actions.push({ at: t + 180, fn: () => { if (m.alive) meleeHit(room, m, m.yaw, { dmg: m.atk, range: 2.1, arc: 120, knock: 4 }, 'boss_thuan'); } });
      } else if (d < SEC.range) { // ném bút / sách / bình nước
        m.nextAtk = t + 1800 + Math.random() * 700; m.lastAtkAt = t;
        bcast(room, { t: 'bsk', id: m.id, k: 'secthrow' });
        room.actions.push({ at: t + 260, fn: () => { if (m.alive) fireWeapon(room, m, tg.alive ? Math.atan2(tg.x - m.x, tg.z - m.z) : m.yaw, SEC.proj[m.sw], m.atk, 5, 'boss_thuan', SEC.range + 4); } });
      }
    }
    if (d > 1.5 || wall) [mx, mz] = steer(m, tg.x, tg.z, t, map);
  } else if (Math.hypot(boss.x - m.x, boss.z - m.z) > 4) [mx, mz] = steer(m, boss.x, boss.z, t, map);
  for (const o of room.mobs.values()) {
    if (o === m || !o.alive) continue;
    const ex = m.x - o.x, ez = m.z - o.z, e = Math.hypot(ex, ez), min = m.rad + o.rad + 0.1;
    if (e < min && e > 1e-3) { mx += (ex / e) * 1.2; mz += (ez / e) * 1.2; }
  }
  moveMob(m, mx, mz, m.speed, dt, t, 0.6);
}

function tickMobs(room, dt, t, map) {
  navBudget = 4; // tối đa 4 lần tìm đường mỗi nhịp, tránh giật server khi nhiều quái bị tường chắn
  for (const [id, m] of room.mobs) {
    if (!m.alive) { if (m.kind !== 'boss' && t - (m.deadAt || t) > 3000) room.mobs.delete(id); continue; }
    if (m.kind === 'tower') { towerThink(room, m, t); continue; }
    if (m.kind === 'aminion') { minionThink(room, m, dt, t, map); S.resolveCircles(map, m, m.rad); continue; }
    m.x += m.kx * dt; m.z += m.kz * dt; const e = Math.exp(-dt * 6); m.kx *= e; m.kz *= e;
    if (m.hop && m.airUntil) { const u = (t - m.hop.start) / (m.hop.end - m.hop.start); if (u >= 1) { m.y = 0; m.hop = null; } else m.y = Math.sin(Math.max(0, u) * Math.PI) * 3; }
    if (t < (m.stunUntil || 0)) m.sp = 0; // bị choáng: đứng yên
    else if (room.zm && (m.kind === 'zm' || m.kind === 'boss')) Z.think(room, m, dt, t, map);
    else if (m.kind === 'zombie' || m.kind === 'clone' || m.kind === 'decoy' || m.kind === 'mixi' || m.kind === 'bear' || m.kind === 'titan' || m.kind === 'soulw' || m.kind === 'blackdog' || m.kind === 'flesh' || m.kind === 'shadow') zombieThink(room, m, dt, t);
    else if (m.kind === 'sec') secThink(room, m, dt, t, map);
    else if (m.kind === 'dancer') dancerThink(room, m, dt, t, map);
    else bossThink(room, m, dt, t, map);
    if (m.alive) S.resolveCircles(map, m, m.rad);
  }
}

function tickRoom(room, dt) {
  const t = now();
  if (room.state === 'ended' && t >= room.resetAt) return resetRoom(room);
  if (room.state !== 'playing' && room.state !== 'ended') return;
  const map = mapOf(room);

  if (room.actions.length) {
    const due = [], rest = [];
    for (const a of room.actions) (t >= a.at ? due : rest).push(a);
    room.actions = rest;
    for (const a of due) executeAction(room, a);
  }

  // cục máu + rương vũ khí + rương chỉ số + rương thần thoại
  if (room.state === 'playing' && room.hpGoal && t >= room.hpAt) { room.hpAt = t + hpk(room).every; room.pk = room.pk.filter((k) => !(k.dyn && !k.on)); refillHp(room, true); }
  if (room.state === 'playing' && t >= room.goAt && room.pk) {
    for (const pk of room.pk) {
      if (!pk.on) { if (t >= pk.at) { pk.on = true; bcast(room, { t: 'pk', id: pk.id, on: 1 }); } continue; }
      for (const p of room.players.values()) {
        if (pk.k === 'chest' || pk.k === 'mythic') break; // rương vũ khí / kỹ năng: phải bấm F (xem case 'pickup')
        if (!p.alive || Math.hypot(p.x - pk.x, p.z - pk.z) > 1.5 + (p.veh ? 0.8 : 0) || p.y > 1.8) continue;
        if (pk.k === 'hp') {
          if (p.hp >= p.maxHp) continue;
          const hh = Math.round(p.maxHp * HPK_HEAL); p.hp = Math.min(p.maxHp, p.hp + hh); pk.on = false; pk.at = pk.dyn ? Infinity : t + 25000;
          bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, hp: p.hp, h: hh });
        } else if (pk.k === 'mythic') {
          pk.on = false; pk.at = pk.once ? Infinity : t + 90000;
          bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 2 });
          giveSkill(room, p);
        } else if (pk.k === 'ammo') {
          if (!giveAmmo(room, p, pk)) continue;
          pk.on = false; pk.at = t + 20000;
        } else if (pk.k === 'core') {
          pk.on = false; pk.at = t + S.ARAM.coreBack;
          p.coreN = (p.coreN || 0) + 1;
          bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 4, n: Math.min(p.coreN, S.ARAM.coreNeed) });
          if (p.coreN >= S.ARAM.coreNeed) { p.coreN = 0; offerCore(room, p); }
        } else if (pk.k === 'item') {
          pk.on = false; pk.at = t + 40000;
          bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 3 });
          giveStat(room, p);
        }
        break;
      }
    }
  }

  if (room.state === 'playing' && t >= room.goAt) for (const p of room.players.values()) if (p.bot && p.alive) {
    if (p.dummy) { // hình nhân: đứng yên, từ từ trở về chỗ cũ
      p.sp = 0; // bị hất tung vẫn bay lên rồi rơi theo trọng lực
      if (hangTick(p, dt)) { /* bị giữ trên không */ } else if (p.y > 0 || p.vy > 0) { p.vy -= 24 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } p.flags = 0; } else { p.y = 0; p.vy = 0; p.flags = C.F_GROUND; }
      p.x += (p.home.x - p.x) * Math.min(1, dt * 1.5); p.z += (p.home.z - p.z) * Math.min(1, dt * 1.5);
      if (t - (p.lastHurt || 0) > 3000 && p.hp < p.maxHp) p.hp = p.maxHp;
      continue;
    }
    botThink(room, p, dt, map);
  }
  if (room.state === 'playing') tickMobs(room, dt, t, map);
  if (room.state === 'playing' && room.aram && t >= room.goAt) aramTick(room, t);
  if (room.state === 'playing' && room.zm) Z.tick(room, dt, t);
  H.mapTick(room, t); // Phố Neon: mất điện · Trạm Không Gian: thủng vách

  for (const p of room.players.values()) {
    if (p.rad && !(p.alive && titanOn(p))) { p.rad = 0; p.h = 0; } // hết dạng Titan: trả hitbox về người thường
    if (!p.alive) continue;
    if (room.state === 'playing' && p.bleedNext && t >= p.bleedNext) {
      if (p.bleedNext <= p.bleedUntil) {
        const by = room.mobs.get(p.bleedBy) || room.players.get(p.bleedBy) || p, marked = p.markUntil >= p.bleedNext - 50;
        p.bleedNext += BLEED.every;
        damage(room, by, p, marked ? Math.round(p.maxHp * MARK.pct) : p.bleedPct ? Math.round(p.maxHp * p.bleedPct) : BLEED.dmg, 0, 0, 0, marked && by.bt ? 'boss_' + by.bt : 'bleed', { tr: 1, noEff: 1 });
      }
      else { p.bleedNext = 0; p.bleedPct = 0; }
      if (!p.alive) continue;
    }
    const PR = room.state === 'playing' && S.PASSIVE[p.profile.outfit]; // hồi máu nội tại mỗi giây
    if (PR && PR.regen && t >= (p.rgNext || 0)) {
      p.rgNext = t + 1000;
      if (p.hp < p.maxHp && (!PR.regenLow || p.hp < p.maxHp * PR.regenLow)) { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * PR.regen); bcast(room, { t: 'rg', id: p.id, hp: Math.ceil(p.hp) }); }
    }
    if (!(p.flags & C.F_BLOCK)) p.shield = Math.min(C.SHIELD, p.shield + dt * 9);
    else p.shield = Math.min(C.SHIELD, p.shield + dt * 2);
    if (p.shieldBroken && p.shield >= 22) p.shieldBroken = false;
  }

  if (room.projs.length) {
    const keep = [];
    const tl = targets(room);
    for (const pr of room.projs) {
      pr.life -= dt;
      const own = room.players.get(pr.owner) || room.mobs.get(pr.owner) || { id: pr.owner };
      let removed = pr.life <= 0, hitTg = null;
      const steps = Math.max(1, Math.ceil((Math.hypot(pr.vx, pr.vz) * dt) / 0.45));
      const sdt = dt / steps;
      for (let s = 0; s < steps && !removed; s++) {
        pr.vy -= pr.grav * sdt;
        pr.x += pr.vx * sdt; pr.y += pr.vy * sdt; pr.z += pr.vz * sdt;
        if (Math.abs(pr.x) > map.half + 2 || Math.abs(pr.z) > map.half + 2 || pr.y < 0) { removed = true; break; }
        if (!pr.ghost) for (const c of map.cols) if (pr.y < c.h && Math.abs(pr.x - c.x) < c.r && Math.abs(pr.z - c.z) < c.r && Math.hypot(pr.x - c.x, pr.z - c.z) < c.r) { removed = true; break; }
        if (removed) break;
        for (const tg of tl) {
          if (!tg.alive || friendly(own, tg) || (pr.pierce && pr.pierce.has(tg.id))) continue;
          if (Math.hypot(tg.x - pr.x, tg.z - pr.z) < (tg.rad || C.PLAYER_R) + pr.r * 0.5 + (tg.veh ? 0.4 : 0) && (pr.ghost ? Math.abs(tg.y + (tg.h || C.PLAYER_H) / 2 - pr.y) < pr.r * 0.5 + (tg.h || C.PLAYER_H) / 2 : pr.y > tg.y - 0.1 && pr.y < tg.y + (tg.h || C.PLAYER_H) + (tg.veh ? 0.8 : 0.1))) {
            if (pr.pierce) { pr.pierce.add(tg.id); const d = Math.hypot(pr.vx, pr.vz) || 1; damage(room, own, tg, pr.dmg, pr.vx / d, pr.vz / d, pr.knock, pr.wk); continue; }
            removed = true; hitTg = tg; break;
          }
        }
      }
      if (removed) {
        bcast(room, { t: 'projx', id: pr.id, x: r2(pr.x), y: r2(pr.y), z: r2(pr.z), hit: hitTg || pr.aoe ? 1 : 0 });
        if (pr.aoe) explode(room, own, pr.x, pr.y, pr.z, pr.aoe, pr.dmg, pr.knock, pr.wk, pr.k === 'fireball' ? '#ff7a2a' : pr.k === 'iceball' ? '#8ae8ff' : pr.k === 'kiball' ? '#ffe14d' : pr.c, pr.sh === 'rasenshuriken' ? { vfx: 'rasenshuriken' } : pr.sh === 'qpalm' ? { vfx: 'qpalm' } : undefined);
        else if (hitTg) { const d = Math.hypot(pr.vx, pr.vz) || 1; damage(room, own, hitTg, pr.dmg, pr.vx / d, pr.vz / d, pr.knock, pr.wk); if (pr.onHit) pr.onHit(hitTg); }
      } else keep.push(pr);
    }
    room.projs = keep;
  }
}

/* ------------------------------------------------------------------ Bot */
const gravOf = (room) => (S.MAPS[room.map] || {}).grav || 1; // Trạm Không Gian: trọng lực thấp
function botThink(room, b, dt, map) {
  const t = now();
  const ai = b.ai;
  if (t < b.freezeUntil || t < b.stunUntil) {
    b.sp = 0; b.flags = C.F_GROUND;
    if (hangTick(b, dt)) { /* bị giữ trên không */ } else if (b.y > 0 || b.vy > 0) { b.vy -= 24 * gravOf(room) * dt; b.y += b.vy * dt; const gy = S.groundAt(map, b.x, b.z, b.y); if (b.y <= gy) { b.y = gy; b.vy = 0; } b.flags = 0; } // bị hất tung vẫn rơi theo trọng lực
    return;
  }
  let tg = null, score = 1e9;
  for (const p of targets(room)) {
    if (friendly(b, p)) continue;
    let d = Math.hypot(p.x - b.x, p.z - b.z);
    if (room.zm && (d > 16 || S.lineBlocked(map, b.x, b.z, p.x, p.z))) continue;
    if (room.aram && (d > 16 || (p.kind === 'tower' && towerGuarded(room, p)))) continue; // ARAM: chỉ đánh kẻ ở gần, bỏ qua trụ còn được bảo vệ
    if ((invis(p, t) || b.blindUntil > t) && d > 2.5) continue; // bị mù: chỉ thấy kẻ đứng sát bên
    if (p.kind === 'boss') { if (d > 9 && p.aggro !== b.id) continue; d += 3; }
    if (d < score) { score = d; tg = p; }
  }
  if (!tg && !room.zm) for (const m of room.mobs.values()) if (m.kind === 'boss' && m.alive) tg = m;
  const ws = b.profile.weapons;
  const dry = (s) => WEAPONS[ws[s]].type === 'ranged' && b.ammo[s] <= 0; // súng hết đạn
  const useless = (s) => ws[s] === 'fist' || dry(s);
  if (useless(b.slot) && !useless(1 - b.slot)) b.slot = 1 - b.slot;
  else if (!useless(1 - b.slot) && Math.random() < dt * 0.12) b.slot = 1 - b.slot;
  const wk = dry(b.slot) ? 'fist' : ws[b.slot], w = WEAPONS[wk];
  const unarmed = useless(0) || useless(1);
  const needAmmo = (dry(0) || dry(1));
  const bd = tg ? Math.hypot(tg.x - b.x, tg.z - b.z) : 1e9;
  const want = tg ? Math.atan2(tg.x - b.x, tg.z - b.z) : b.yaw;
  const df = angDiff(want, b.yaw);
  b.yaw += clamp(df, -6 * dt, 6 * dt);
  const tr = tg ? (tg.rad || C.PLAYER_R) - C.PLAYER_R : 0;
  const ideal = w.type === 'melee' ? Math.max(1.3, w.range * 0.7) + tr : 10;
  let goal = null;
  const nearest = (list, maxD) => { let g = null, bdd = maxD; for (const o of list) { const dd = Math.hypot(o.x - b.x, o.z - b.z); if (dd < bdd) { bdd = dd; g = o; } } return g; };
  if (room.zm) { const lead = [...room.players.values()].find((q) => !q.bot && q.alive); if (lead && Math.hypot(lead.x - b.x, lead.z - b.z) > (tg ? 12 : 4)) goal = lead; }
  if (room.aram) goal = aramBotGoal(room, b, tg, nearest);
  else if (goal) {} else if (b.hp < b.maxHp * 0.7) goal = nearest(room.pk.filter((pk) => pk.k === 'hp' && pk.on), 32);
  if (!goal && needAmmo && bd > 5) goal = nearest(room.pk.filter((pk) => pk.k === 'ammo' && pk.on), 40);
  if (!goal && unarmed && bd > 5) goal = nearest([...room.pk.filter((pk) => pk.k === 'chest' && pk.on), ...room.drops.values()], 60);
  if (!goal && !b.skills[1] && bd > 10) goal = nearest(room.pk.filter((pk) => pk.k === 'mythic' && pk.on), 35);
  if (!goal && bd > 12) goal = nearest(room.pk.filter((pk) => pk.k === 'item' && pk.on), 25);
  if (!goal && !tg) goal = nearest(room.pk.filter((pk) => pk.on && pk.k !== 'hp' && pk.k !== 'ammo'), 200);
  if (unarmed && room.drops.size && (!room.zm || ws.includes('fist'))) pickupDrop(room, b, 1.6); // zombie: bot chỉ nhặt khi còn ô trống (khỏi nhặt – vứt liên tục)
  if (unarmed) { const ch = nearestChest(room, b, 1.6); if (ch) openChest(room, b, ch.pk); }
  { const mc = nearestChest(room, b, 1.8, ['mythic']); if (mc) openChest(room, b, mc.pk); } // bot tự mở rương kỹ năng khi tới nơi
  if (!tg && !goal) return;
  if (!ai.chk || t - ai.chk > 1000) { if (ai.cx !== undefined && Math.hypot(b.x - ai.cx, b.z - ai.cz) < 0.6 && (bd > ideal + 1 || goal)) { ai.escUntil = t + 1100; ai.escAng = Math.random() * 6.28; } ai.chk = t; ai.cx = b.x; ai.cz = b.z; }
  ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafe = Math.random() < 0.5 ? -1 : 1; ai.strafeT = 1 + Math.random() * 2; }
  let mx = 0, mz = 0;
  const fx = Math.sin(want), fz = Math.cos(want);
  if (t < (ai.escUntil || 0)) { mx += Math.sin(ai.escAng); mz += Math.cos(ai.escAng); }
  else if (goal) { const gl = Math.hypot(goal.x - b.x, goal.z - b.z) || 1; mx += (goal.x - b.x) / gl * 1.6; mz += (goal.z - b.z) / gl * 1.6; if (!tg) b.yaw = Math.atan2(goal.x - b.x, goal.z - b.z); }
  else if (bd > ideal + 0.8) { mx += fx; mz += fz; }
  else if (w.type === 'ranged' && bd < ideal - 3) { mx -= fx; mz -= fz; }
  if (tg) { mx += fz * ai.strafe * 0.45; mz -= fx * ai.strafe * 0.45; }
  const blocking = t < ai.blockUntil;
  const l = Math.hypot(mx, mz);
  const speed = 4.4 * S.spdMul(b) * (b.buffUntil > t ? 1 + b.buff.spd : 1) * (b.kaio ? 1 + b.kaio * SPECIALS.orangegi.g.spd : 1) * (b.slowUntil > t ? b.slowK || 0.5 : 1) * (blocking ? 0.5 : 1) * (b.speedUntil > t ? 1.8 : 1);
  if (l > 0.01 && !(b.rootUntil > t)) { b.x += (mx / l) * speed * dt; b.z += (mz / l) * speed * dt; }
  if (hangTick(b, dt)) { /* bị giữ trên không */ } else if (b.y > 0 || b.vy > 0) { b.vy -= 24 * gravOf(room) * dt; b.y += b.vy * dt; const gy = S.groundAt(map, b.x, b.z, b.y); if (b.y <= gy) { b.y = gy; b.vy = 0; } }
  S.resolveCircles(map, b, C.PLAYER_R);
  b.sp = l > 0.01 ? Math.min(1.6, speed / C.SPEED + 0.2) : 0;
  if (!tg) { b.flags = C.F_GROUND; return; }
  if (!blocking && tg.lastAtkAt && t - tg.lastAtkAt < 350 && bd < 5 && Math.random() < 0.04 && !b.shieldBroken) ai.blockUntil = t + 550;
  const ground = b.y > 0.05 ? 0 : C.F_GROUND;
  b.flags = (t < ai.blockUntil && t >= b.stunUntil && !b.shieldBroken) ? C.F_BLOCK | ground : ground;
  for (let sl = 0; sl < 2; sl++) {
    const k = b.skills[sl]; if (!k || t < b.skillCd[sl]) continue;
    let use = false;
    if (k === 'zombie') use = bd < 20 && tg.kind !== 'zombie';
    else if (k === 'fireball') use = bd < 22 && Math.abs(df) < 0.3 && !S.lineBlocked(map, b.x, b.z, tg.x, tg.z);
    else if (k === 'kame') use = bd < 26 && Math.abs(df) < 0.15 && !S.lineBlocked(map, b.x, b.z, tg.x, tg.z);
    else if (k === 'invis') use = b.hp < b.maxHp * 0.6 && bd < 15;
    else if (k === 'speed') use = bd > 12 || b.hp < b.maxHp * 0.35;
    else if (k === 'blink') use = bd > 10 && bd < 30 && Math.abs(df) < 0.3;
    else if (k === 'jump') use = bd < 4 && Math.random() < dt * 2;
    else if (k === 'god') use = b.hp < b.maxHp * 0.5 && bd < 12;
    if (use) { useSkill(room, b, { y: b.yaw }, sl); break; }
  }
  // bot Saiyan: thấy địch thì lần lượt biến hình lên tới dạng cuối
  if (SAIYAN.outfits[b.profile.outfit] && (b.form || 0) < S.formsOf(b.profile.outfit).length - 1 && t >= (b.tfCd || 0) && bd < 30 && Math.random() < dt * 0.6) { transform(room, b); return; }
  const fly = (SPECIALS[b.profile.outfit] || {}).kind === 'odmfly', SP = fly ? SPECIALS[b.profile.outfit].r : SPECIALS[b.profile.outfit]; // bot không bay: dùng thẳng chiêu E
  if (SP && t >= (fly ? b.rCd : b.spCd) && t >= b.stunUntil && Math.random() < dt * 1.5 && !S.lineBlocked(map, b.x, b.z, tg.x, tg.z)) {
    const max = SP.kind === 'beam' || SP.kind === 'omega' ? SP.len - 4 : SP.kind === 'powerimpact' ? SP.len - 2 : SP.kind === 'eranova' ? SP.range - 2 : SP.kind === 'webstrike' ? SP.range - 3 : SP.kind === 'thunderclap' || SP.kind === 'moonfan' ? SP.len - 2 : SP.kind === 'moondragon' ? SP.len - 6 : SP.kind === 'rampage' || SP.kind === 'tigerhunt' ? SP.len + 2 : SP.kind === 'dawnrocket' ? SP.len - 2 : SP.kind === 'boeufburst' ? SP.range : SP.kind === 'concasse' ? SP.range : SP.kind === 'bajrang' ? SP.range - 2 : SP.kind === 'steel' ? SP.len - 1 : SP.kind === 'dash' ? SP.len : SP.kind === 'cone' || SP.kind === 'orarush' || SP.kind === 'stardash' || SP.kind === 'smashkick' || SP.kind === 'phoenix' || SP.kind === 'yutadash' ? SP.len : SP.kind === 'rikapunch' ? SP.range - 1 : SP.kind === 'bloodwhip' ? SP.len - 1 : SP.kind === 'bloodpool' ? SP.rad - 1 : SP.kind === 'spinslash' || SP.kind === 'windspin' ? SP.rad - 0.6 : SP.kind === 'sandevistan' ? SP.range : SP.kind === 'firering' || SP.kind === 'gravcrush' ? SP.range - 2 : SP.kind === 'nova' ? SP.rad - 0.8 : SP.kind === 'orb' ? Math.min(18, SP.speed * SP.life) : SP.kind === 'strikes' ? SP.range - 2 : 14;
    if (bd - tr < max && (SP.kind === 'nova' || SP.kind === 'buff' || SP.kind === 'strikes' || Math.abs(df) < 0.2)) useSpecial(room, b, b.yaw, fly);
  }
  const reach = w.type === 'melee' ? w.range + 0.2 + tr : Math.min(30, w.range);
  if (t >= ai.react && !(b.flags & C.F_BLOCK) && bd < reach && Math.abs(df) < 0.35) {
    doAttack(room, b, b.slot, b.yaw);
    ai.react = t + 150 + Math.random() * 450;
  }
}

// chiêu riêng của nhóm nhân vật mới + sự kiện map Phố Neon / Trạm Không Gian
const H = require('./heroes.js')({ S, C, now, bcast, send, damage, areaHit, beamHit, coneHit, targets, friendly, invis, setHaste, pullTo, knockUp, mapOf, dismount, spawnMinion, maxHpOf, blindArea });
const Z = require('./zombie.js')({
  S, C, now, mapOf, WEAPONS, RARE, rollWeapon, rand, bcast, send, damage, areaHit, targets, friendly, steer, moveMob, nearestFoe, knockUp, mobInfo, addDrop,
  maxHpOf, startAmmo, sendAmmo, endGame, recordBossKill, kdaKill, nextId: () => nextPid++,
});

setInterval(() => {
  const dt = 0.033;
  for (const r of rooms.values()) tickRoom(r, dt);
}, 33);

setInterval(() => { // snapshot 20Hz
  const t = now();
  for (const r of rooms.values()) {
    if (r.state !== 'playing' && r.state !== 'ended') continue;
    const arr = [];
    for (const p of r.players.values()) arr.push([p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.sp), p.flags | (invis(p, t) ? C.F_INVIS : 0) | (p.godUntil > t ? C.F_GOD : 0), p.slot, p.hp, Math.round(p.shield), p.alive ? 1 : 0]);
    const mobs = [];
    for (const m of r.mobs.values()) if (m.alive) mobs.push([m.id, r2(m.x), r2(m.y), r2(m.z), r2(m.yaw), r2(m.sp), Math.ceil(m.hp)]);
    const veh = [];
    for (const v of r.veh.values()) veh.push([v.id, r2(v.x), r2(v.z), r2(v.yaw), v.rider]);
    bcast(r, { t: 'snap', p: arr, m: mobs, v: veh });
  }
}, 50);

setInterval(() => { for (const p of players.values()) if (p.conn) p.conn.ping(); }, 25000);

if (require.main === module) {
  httpServer.listen(PORT, () => {
    console.log('==============================================');
    console.log(' ANIME BRAWL 3D đang chạy!');
    console.log(' Mở trình duyệt:  http://localhost:' + PORT);
    const nets = require('os').networkInterfaces();
    for (const k in nets) for (const n of nets[k]) if (n.family === 'IPv4' && !n.internal) console.log(' Cùng mạng LAN:   http://' + n.address + ':' + PORT);
    console.log('==============================================');
  });
}
module.exports = { httpServer };
