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
const { C, WEAPONS, SKILLS, STATS, VEHICLES, MODES } = S;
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

// thông số boss + xác sống (boss mạnh dần theo số người chơi)
const BOSS = {
  // power: hệ số sức mạnh chung của boss (nhân cả máu lẫn sát thương)
  name: 'Quỷ Vương', power: 2, hpBase: 600, hpPer: 320, dmgPer: 0.15, rad: 1.15, h: 3.8, speed: 4.2, leash: 30,
  melee: { dmg: 28, range: 3.9, arc: 150, knock: 11 },
  slam: { r: 6.5, dmg: 24, knock: 15, warn: 900, cd: 6500 },
  meteor: { r: 2.8, dmg: 26, knock: 8, warn: 1300, cd: 10000 },
  charge: { dmg: 30, knock: 16, warn: 600, dur: 650, speed: 21, cd: 8500 },
};
const ZOMBIE = { count: 7, hp: 35, rad: 0.42, h: 1.8, speed: 4.7, life: 16000, melee: { dmg: 9, range: 1.6, arc: 110, knock: 3 } };
const FIREBALL = { k: 'fireball', speed: 30, life: 1.8, grav: 0, r: 0.6, count: 1, spread: 0, aoe: 3.4 };
const KAME = { len: 32, width: 1.3, dmg: 46, knock: 14, charge: 700 };

function send(p, obj) { if (p.conn) p.conn.send(JSON.stringify(obj)); }
function bcast(room, obj, except) {
  const s = JSON.stringify(obj);
  for (const p of room.players.values()) if (!p.bot && p !== except) p.conn.send(s);
}

function freshState(p) {
  Object.assign(p, { skills: [null, null], skillCd: [0, 0], skNext: 0, godUntil: 0, invisUntil: 0, speedUntil: 0, vy: 0, veh: 0, st: { hp: 0, atk: 0, spd: 0, def: 0 }, maxHp: C.HP });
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
  send(p, { t: 'welcome', id: p.id });
  send(p, { t: 'rooms', list: roomList() });
}

function roomList() {
  return [...rooms.values()].map((r) => ({ id: r.id, name: r.name, map: r.map, mode: r.mode, max: r.max, n: r.players.size, state: r.state }));
}
function pushRoomList() {
  const s = JSON.stringify({ t: 'rooms', list: roomList() });
  for (const p of players.values()) if (!p.room && !p.bot) p.conn.send(s);
}
function roomInfo(r) {
  return { t: 'room', id: r.id, name: r.name, map: r.map, mode: r.mode, max: r.max, host: r.host, state: r.state,
    players: [...r.players.values()].map((p) => ({ id: p.id, name: p.profile.name, profile: p.profile, bot: p.bot, team: p.team })) };
}
function pushRoom(r) { bcast(r, roomInfo(r)); pushRoomList(); }

function handle(p, m) {
  const r = p.room;
  switch (m.t) {
    case 'list': send(p, { t: 'rooms', list: roomList() }); break;
    case 'create': {
      if (r) leaveRoom(p);
      const id = String(1000 + Math.floor(Math.random() * 9000));
      const room = {
        id, name: String(m.name || 'Phòng của ' + S.cleanProfile(m.profile).name).replace(/[<>&"']/g, '').slice(0, 24),
        map: S.MAPS[m.map] ? m.map : 'beach', mode: MODES[m.mode] ? m.mode : 'solo', max: clamp(parseInt(m.max, 10) || 6, 2, 12),
        host: p.id, state: 'lobby', players: new Map(), projs: [], actions: [], seq: 0, goAt: 0, resetAt: 0,
        mobs: new Map(), drops: new Map(), veh: new Map(), dseq: 0, pkseq: 10000,
      };
      rooms.set(id, room);
      p.profile = S.cleanProfile(m.profile);
      joinRoom(p, room);
      if (m.quick) { // chơi nhanh với bot
        const want = clamp(parseInt(m.bots, 10) || 3, 1, room.max - 1);
        for (let i = 0; i < want; i++) addBot(room);
        startGame(room);
      }
      break;
    }
    case 'join': {
      const room = rooms.get(String(m.room));
      if (!room) return send(p, { t: 'err', msg: 'Không tìm thấy phòng.' });
      if (room.state !== 'lobby') return send(p, { t: 'err', msg: 'Phòng đang trong trận, hãy đợi ván sau.' });
      if (room.players.size >= room.max) return send(p, { t: 'err', msg: 'Phòng đã đầy.' });
      if (r) leaveRoom(p);
      p.profile = S.cleanProfile(m.profile);
      joinRoom(p, room);
      break;
    }
    case 'leave': leaveRoom(p); send(p, { t: 'left' }); send(p, { t: 'rooms', list: roomList() }); break;
    case 'profile':
      p.profile = S.cleanProfile(m.profile);
      if (r && r.state === 'lobby') pushRoom(r);
      break;
    case 'cfg':
      if (r && r.host === p.id && r.state === 'lobby') {
        if (S.MAPS[m.map]) r.map = m.map;
        if (MODES[m.mode] && m.mode !== r.mode) { r.mode = m.mode; reassignTeams(r); }
        if (m.max) r.max = clamp(parseInt(m.max, 10) || r.max, Math.max(2, r.players.size), 12);
        pushRoom(r);
      }
      break;
    case 'team': // đổi đội trong phòng chờ (chủ phòng có thể đổi đội cho bot)
      if (r && r.state === 'lobby' && teamCount(r)) {
        const tg = m.id && r.host === p.id ? r.players.get(m.id) : p;
        if (tg && (tg === p || tg.bot)) { tg.team = (tg.team + 1) % teamCount(r); pushRoom(r); }
      }
      break;
    case 'addbot':
      if (r && r.host === p.id && r.state === 'lobby' && r.players.size < r.max) { addBot(r); pushRoom(r); }
      break;
    case 'rmbot':
      if (r && r.host === p.id && r.state === 'lobby') {
        const b = [...r.players.values()].reverse().find((x) => x.bot);
        if (b) { r.players.delete(b.id); pushRoom(r); }
      }
      break;
    case 'start':
      if (r && r.host === p.id && r.state === 'lobby') {
        if (r.players.size < 2) return send(p, { t: 'err', msg: 'Cần ít nhất 2 người chơi (có thể thêm bot).' });
        if (teamCount(r) && new Set([...r.players.values()].map((x) => x.team)).size < 2) return send(p, { t: 'err', msg: 'Chế độ đội cần ít nhất 2 đội có người.' });
        startGame(r);
      }
      break;
    case 'st': { // trạng thái di chuyển từ client
      if (!r || r.state !== 'playing' || !p.alive) return;
      const map = S.genMap(r.map);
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
        const ch = nearestChest(r, p, 2.4);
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
      if (r && r.state === 'playing' && p.alive && p.skills[sl] && now() >= r.goAt && now() >= p.skillCd[sl] - 300) useSkill(r, p, m, sl);
      break;
    }
    case 'atk':
      if (r && r.state === 'playing' && p.alive) doAttack(r, p, m.s === 1 ? 1 : 0, +m.y || p.yaw, typeof m.p === 'number' && Number.isFinite(m.p) ? clamp(m.p, -1.4, 1.4) : undefined);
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
  const humans = [...r.players.values()].filter((x) => !x.bot);
  if (!humans.length) { rooms.delete(r.id); pushRoomList(); return; }
  if (r.host === p.id) r.host = humans[0].id;
  pushRoom(r);
}

const BOT_NAMES = ['Sakura', 'Kenji', 'Mika', 'Ryu', 'Hana', 'Daichi', 'Yuki', 'Taro', 'Akira', 'Rin', 'Sora', 'Mai'];
const HAIR_COLORS = ['#2b2b3a', '#ff7fb0', '#6a8dff', '#f5d04c', '#e8e8f0', '#d34040', '#5fd08d', '#9a5cff'];
function addBot(room) {
  const used = new Set([...room.players.values()].map((x) => x.profile.name));
  const name = BOT_NAMES.find((n) => !used.has(n + ' (bot)')) || 'Bot';
  const b = {
    id: nextPid++, conn: null, bot: true, room, team: -1, profile: S.cleanProfile({
      name: name + ' (bot)', gender: Math.random() < 0.5 ? 'f' : 'm', outfit: rand(S.OUTFITS).id, hair: rand(S.HAIRS).id,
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

function mobInfo(m) { return { id: m.id, k: m.kind, o: m.owner || 0, x: r2(m.x), z: r2(m.z), hp: Math.ceil(m.hp), max: m.maxHp }; }
const vehInfo = (v) => ({ id: v.id, k: v.k, x: r2(v.x), z: r2(v.z), yaw: r2(v.yaw), rider: v.rider });

function startGame(room) {
  room.state = 'playing'; room.projs = []; room.actions = []; room.seq = 0; room.goAt = now() + 3600;
  room.mobs = new Map(); room.drops = new Map(); room.veh = new Map(); room.dseq = 0; room.pkseq = 10000; room.bossKiller = 0; room.lastSideMsg = 0;
  const map = S.genMap(room.map);
  const n = teamCount(room);
  if (!n) for (const p of room.players.values()) p.team = -1;
  else for (const p of room.players.values()) if (!(p.team >= 0 && p.team < n)) balanceTeam(room, p);
  const order = [...Array(map.spawns.length).keys()].sort(() => Math.random() - 0.5);
  const base = Math.floor(Math.random() * map.spawns.length);
  const teamIdx = {};
  let i = 0;
  const list = [];
  room.pk = map.pickups.map((p) => ({ id: p.id, k: p.k, x: p.x, z: p.z, on: true, at: 0 }));
  for (const p of room.players.values()) {
    p.profile.weapons = FISTS(); freshState(p); // không chọn trang bị trước trận: bắt đầu tay không
    let sx, sz, sy;
    if (n) { // cả đội xuất phát cạnh nhau
      const sp = map.spawns[(base + Math.round(p.team * map.spawns.length / n)) % map.spawns.length];
      const j = teamIdx[p.team] = (teamIdx[p.team] || 0) + 1;
      const off = (j % 2 ? 1 : -1) * Math.ceil((j - 1) / 2) * 2.4;
      sy = sp[2]; sx = sp[0] + Math.cos(sy) * off; sz = sp[1] - Math.sin(sy) * off;
    } else { const sp = map.spawns[order[i++ % order.length]]; sx = sp[0]; sz = sp[1]; sy = sp[2]; }
    Object.assign(p, { x: sx, y: 0, z: sz, yaw: sy, sp: 0, flags: 0, slot: 0, hp: C.HP, shield: C.SHIELD, alive: true, nextAtk: 0, stunUntil: 0, shieldBroken: false });
    S.resolveCircles(map, p, C.PLAYER_R);
    list.push({ id: p.id, name: p.profile.name, profile: p.profile, bot: p.bot, team: p.team, x: r2(p.x), z: r2(p.z), yaw: r2(p.yaw) });
  }
  if (map.boss) spawnBoss(room, map.boss[0], map.boss[1], room.players.size);
  let vid = 0;
  for (const [x, z, yaw] of map.vspots) { vid++; room.veh.set(vid, { id: vid, k: rand(VEH_KEYS), x, z, yaw, rider: 0, ramAt: {} }); }
  bcast(room, { t: 'start', map: room.map, mode: room.mode, players: list, countdown: 3,
    pk: room.pk.map((p) => ({ id: p.id, k: p.k, x: p.x, z: p.z })), mobs: [...room.mobs.values()].map(mobInfo), veh: [...room.veh.values()].map(vehInfo) });
  pushRoomList();
}

function endGame(room, msg) {
  room.state = 'ended'; room.resetAt = now() + 7000;
  bcast(room, { t: 'end', ...msg });
  pushRoomList();
}
// Có boss: trận chỉ kết thúc khi boss bị hạ (người kết liễu / đội của họ thắng),
// hoặc khi mọi người chơi đều đã chết (boss thắng). Không có boss: người/đội sống sót cuối cùng thắng.
function checkEnd(room) {
  if (room.state !== 'playing') return;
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

function resetRoom(room) {
  room.state = 'lobby'; room.projs = []; room.actions = []; room.mobs = new Map(); room.drops = new Map(); room.veh = new Map();
  for (const p of room.players.values()) { p.alive = false; p.hp = C.HP; p.shield = C.SHIELD; p.flags = 0; p.profile.weapons = FISTS(); freshState(p); }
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
function addDrop(room, wk, x, z) {
  if (!WEAPONS[wk] || wk === 'fist') return;
  const pos = { x, y: 0, z };
  S.resolveCircles(S.genMap(room.map), pos, 0.5);
  const d = { id: ++room.dseq, w: wk, x: r2(pos.x), z: r2(pos.z) };
  room.drops.set(d.id, d);
  if (room.drops.size > 50) { const first = room.drops.keys().next().value; room.drops.delete(first); bcast(room, { t: 'dropx', id: first }); }
  bcast(room, { t: 'drop', id: d.id, w: d.w, x: d.x, z: d.z });
}
function dropAll(room, p) {
  p.profile.weapons.forEach((wk, i) => { if (wk !== 'fist') addDrop(room, wk, p.x + (i ? 0.8 : -0.8), p.z + (Math.random() - 0.5)); });
}
// nhận vũ khí: ưu tiên ô trống; nếu đủ 2 vũ khí thì thay vũ khí đang cầm, vũ khí cũ rơi xuống đất
function give(room, p, wk) {
  const ws = p.profile.weapons;
  let sl;
  if (ws[p.slot] === 'fist') sl = p.slot;
  else if (ws[1 - p.slot] === 'fist') sl = 1 - p.slot;
  else { sl = p.slot; addDrop(room, ws[sl], p.x + Math.sin(p.yaw) * 1.2, p.z + Math.cos(p.yaw) * 1.2); }
  ws[sl] = wk;
  bcast(room, { t: 'wset', id: p.id, s: sl, w: wk });
}
function nearestChest(room, p, maxD) {
  let best = null, bd = maxD;
  for (const pk of room.pk || []) { if (pk.k !== 'chest' || !pk.on) continue; const d = Math.hypot(pk.x - p.x, pk.z - p.z); if (d < bd) { bd = d; best = pk; } }
  return best ? { pk: best, d: bd } : null;
}
function openChest(room, p, pk) {
  pk.on = false; pk.at = now() + 30000;
  bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 1 });
  give(room, p, rollWeapon());
}
function pickupDrop(room, p, maxD) {
  let best = null, bd = maxD;
  for (const d of room.drops.values()) { const dd = Math.hypot(d.x - p.x, d.z - p.z); if (dd < bd) { bd = dd; best = d; } }
  if (!best) return false;
  room.drops.delete(best.id);
  bcast(room, { t: 'dropx', id: best.id, by: p.id });
  give(room, p, best.w);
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
function giveStat(room, p) {
  const opts = STAT_KEYS.filter((k) => p.st[k] < STATS[k].max - 1e-6);
  let k = 'full';
  if (opts.length) {
    k = rand(opts); const d = STATS[k];
    p.st[k] = Math.min(d.max, Math.round((p.st[k] + d.step) * 1000) / 1000);
    if (k === 'hp') { p.maxHp = C.HP + p.st.hp; p.hp = Math.min(p.maxHp, p.hp + d.step); }
  } else p.hp = Math.min(p.maxHp, p.hp + 40);
  bcast(room, { t: 'stat', id: p.id, k, st: p.st, mh: p.maxHp, hp: p.hp });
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
function beamHit(room, att, x, y, z, yaw, len, width, dmg, knock, wk) {
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  for (const tg of targets(room)) {
    if (friendly(att, tg)) continue;
    const dx = tg.x - x, dz = tg.z - z, along = dx * sx + dz * sz;
    if (along < 0 || along > len + (tg.rad || C.PLAYER_R)) continue;
    if (Math.abs(dx * sz - dz * sx) > width + (tg.rad || C.PLAYER_R) || Math.abs(tg.y - y) > 2.2) continue;
    damage(room, att, tg, dmg, sx, sz, knock, wk);
  }
}
function useSkill(room, p, m, sl) {
  const t = now(), k = p.skills[sl], map = S.genMap(room.map);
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
      room.actions.push({ at: t + 120, fn: () => { if (p.alive) fireWeapon(room, p, yaw, FIREBALL, 34, 9, 'fireball', 54); } });
      break;
    case 'kame':
      p.invisUntil = 0; p.yaw = yaw;
      msg.d = KAME.charge / 1000;
      room.actions.push({ at: t + KAME.charge, fn: () => {
        if (!p.alive) return;
        const len = beamLen(map, p.x, p.z, yaw, KAME.len);
        bcast(room, { t: 'kamex', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(yaw), len: r2(len) });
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

/* ------------------------------------------------------------- Quái */
function spawnZombie(room, owner, x, z, yaw) {
  const t = now();
  const m = { id: nextPid++, mob: true, kind: 'zombie', owner: owner.id, team: owner.team, x, y: 0, z, yaw, sp: 0, flags: 0, hp: ZOMBIE.hp, maxHp: ZOMBIE.hp,
    rad: ZOMBIE.rad, h: ZOMBIE.h, alive: true, until: t + ZOMBIE.life, nextAtk: t + 700, kx: 0, kz: 0, lastAtkAt: 0 };
  S.resolveCircles(S.genMap(room.map), m, m.rad);
  room.mobs.set(m.id, m);
  bcast(room, { t: 'mob', ...mobInfo(m) });
}
function spawnBoss(room, x, z, nPlayers) {
  const t = room.goAt, n = Math.max(1, nPlayers);
  const hp = (BOSS.hpBase + BOSS.hpPer * n) * BOSS.power;
  const m = { id: nextPid++, mob: true, kind: 'boss', name: BOSS.name, team: -1, x, y: 0, z, yaw: 0, sp: 0, flags: 0, hp, maxHp: hp,
    dmgMul: Math.min(1.9, 1 + BOSS.dmgPer * (n - 1)) * BOSS.power, rad: BOSS.rad, h: BOSS.h, alive: true, home: { x, z }, nextAtk: t, nextSlam: t + 3000, nextMeteor: t + 6000, nextCharge: t + 4000,
    charge: null, busyUntil: 0, kx: 0, kz: 0, lastHitAt: 0, lastAtkAt: 0, enraged: false, aggro: 0 };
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
function doAttack(room, att, slot, yaw, pitch) {
  const t = now();
  if (t < room.goAt || t < att.nextAtk || t < att.stunUntil) return;
  if (att.flags & C.F_BLOCK) return;
  if (att.veh) { const v = room.veh.get(att.veh); if (v && !VEHICLES[v.k].canAtk) return; }
  const wk = att.profile.weapons[slot];
  const w = WEAPONS[wk];
  att.nextAtk = t + w.cd * 1000 - 30;
  att.lastAtkAt = t;
  att.yaw = yaw;
  att.slot = slot;
  att.invisUntil = 0; // tấn công làm lộ diện
  bcast(room, { t: 'atk', id: att.id, w: wk, y: r2(yaw) }, att);
  room.actions.push({ at: t + w.dur * w.hit * 1000, pid: att.id, wk, yaw, pitch });
}

function executeAction(room, a) {
  if (a.fn) return a.fn();
  const att = room.players.get(a.pid);
  if (!att || !att.alive) return;
  const w = WEAPONS[a.wk];
  if (w.type === 'melee') {
    const hit = meleeHit(room, att, a.yaw, w, a.wk);
    if (w.quake) { // sóng lửa của Búa Quỷ Vương
      const qx = att.x + Math.sin(a.yaw) * w.range * 0.7, qz = att.z + Math.cos(a.yaw) * w.range * 0.7;
      bcast(room, { t: 'boom', x: r2(qx), y: 0, z: r2(qz), r: w.quake, c: '#ff4a2a', g: 1 });
      areaHit(room, att, qx, 0.5, qz, w.quake, Math.round(w.dmg * 0.45), 8, a.wk, { maxY: 1.2, skip: hit });
    }
  } else fireWeapon(room, att, a.yaw, w.proj, w.dmg, w.knock, a.wk, w.range, a.pitch);
}

function meleeHit(room, att, yaw, spec, wk) {
  const map = S.genMap(room.map);
  const vy = att.kind === 'boss' ? 3.4 : 1.7;
  const hit = new Set();
  for (const tg of targets(room)) {
    if (friendly(att, tg)) continue;
    const dx = tg.x - att.x, dz = tg.z - att.z, d = Math.hypot(dx, dz);
    if (d - (tg.rad || C.PLAYER_R) > spec.range || Math.abs(tg.y - att.y) > vy) continue;
    if (d > 0.9 + (tg.rad || 0) && Math.abs(angDiff(Math.atan2(dx, dz), yaw)) > (spec.arc * Math.PI) / 360) continue;
    if (d > 1.4 && S.lineBlocked(map, att.x, att.z, tg.x, tg.z)) continue;
    hit.add(tg.id);
    damage(room, att, tg, spec.dmg, dx / (d || 1), dz / (d || 1), spec.knock, wk);
  }
  return hit;
}

// pitch: có giá trị khi người chơi đang ngắm (bắn chính xác theo tâm, không hỗ trợ ngắm)
function fireWeapon(room, att, yaw, P, dmg, knock, wk, range, pitch) {
  const t = now();
  const mx = att.x + Math.sin(yaw) * 0.7, my = att.y + (att.veh ? 2.0 : 1.35), mz = att.z + Math.cos(yaw) * 0.7;
  let best = null;
  if (pitch === undefined) { // hỗ trợ ngắm: nếu có mục tiêu trong nón ~12° thì bắn hướng về mục tiêu
    let bestA = 0.21;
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
    else vy = P.lob || (P.grav ? 2.2 : 0);
    const pr = { id: ++room.seq, k: P.k, owner: att.id, x: mx, y: my, z: mz, vx: Math.sin(ang) * hs, vy, vz: Math.cos(ang) * hs, life: P.life, grav: P.grav, r: P.r, dmg, knock, wk, aoe: P.aoe || 0 };
    room.projs.push(pr);
    bcast(room, { t: 'proj', id: pr.id, k: pr.k, o: att.id, x: r2(pr.x), y: r2(pr.y), z: r2(pr.z), vx: r2(pr.vx), vy: r2(pr.vy), vz: r2(pr.vz), g: pr.grav, l: pr.life });
  }
}

// sát thương diện rộng. opt.maxY: chỉ trúng mục tiêu đứng thấp (nhảy để né); opt.skip: bỏ qua id đã trúng
function areaHit(room, att, x, y, z, r, dmg, knock, wk, opt) {
  for (const tg of targets(room)) {
    if (friendly(att, tg)) continue;
    if (opt && opt.skip && opt.skip.has(tg.id)) continue;
    if (opt && opt.maxY !== undefined && tg.y > opt.maxY) continue;
    const dx = tg.x - x, dz = tg.z - z, d = Math.hypot(dx, dz);
    if (d > r + (tg.rad || C.PLAYER_R) || Math.abs(tg.y + 0.9 - y) > r + 1.2) continue;
    const f = 1 - 0.5 * Math.min(1, d / r);
    damage(room, att, tg, Math.round(dmg * f), dx / (d || 1), dz / (d || 1), knock, wk);
  }
}
function explode(room, att, x, y, z, r, dmg, knock, wk, color) {
  bcast(room, { t: 'boom', x: r2(x), y: r2(Math.max(0, y)), z: r2(z), r, c: color || '' });
  areaHit(room, att, x, y, z, r, dmg, knock, wk);
}

function damage(room, att, tg, dmg, dx, dz, knock, wk) {
  if (!tg.alive || dmg <= 0) return;
  if (tg.godUntil > now()) { bcast(room, { t: 'hit', a: att.id, v: tg.id, d: 0, b: 0, g: 1, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: 0, kz: 0, st: 0, w: wk }); return; }
  // chỉ số tấn công / boss mạnh theo số người / phòng thủ / giáp ô tô
  dmg *= (1 + ((att.st && att.st.atk) || 0)) * (att.dmgMul || 1);
  dmg *= 1 - ((tg.st && tg.st.def) || 0);
  if (tg.veh) { const v = room.veh.get(tg.veh); if (v && VEHICLES[v.k].armor) dmg *= 1 - VEHICLES[v.k].armor; }
  dmg = Math.max(1, Math.round(dmg));
  let blocked = false, final = dmg, stun = 0;
  const t = now();
  if (!tg.mob && (tg.flags & C.F_BLOCK) && t >= tg.stunUntil && !tg.shieldBroken) {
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
  tg.hp = Math.max(0, tg.hp - final);
  const by = att.owner || att.id;
  if (tg.mob) {
    const kf = tg.kind === 'boss' ? 0.12 : 0.7;
    tg.kx += dx * knock * kf; tg.kz += dz * knock * kf; tg.lastHitAt = t;
    if (tg.kind === 'boss' && room.players.has(by)) tg.aggro = by;
  }
  bcast(room, { t: 'hit', a: att.id, v: tg.id, d: final, b: blocked ? 1 : 0, hp: Math.ceil(tg.hp), sh: Math.round(tg.shield || 0), kx: r2(dx * knock), kz: r2(dz * knock), st: stun, w: wk });
  if (tg.hp <= 0) {
    tg.alive = false;
    if (tg.mob) {
      tg.deadAt = t;
      bcast(room, { t: 'mdead', id: tg.id, by, w: wk });
      if (tg.kind === 'boss') { room.bossKiller = by; bossDefeated(room, tg); checkEnd(room); }
    } else {
      if (tg.veh) dismount(room, tg);
      bcast(room, { t: 'dead', id: tg.id, by, w: wk });
      dropAll(room, tg);
      checkEnd(room);
    }
  }
}

function bossDefeated(room, m) {
  // phần thưởng: Búa Quỷ Vương + 1 vũ khí hiếm + 1 rương thần thoại (không hồi lại)
  addDrop(room, 'demonhammer', m.x, m.z);
  addDrop(room, rand(RARE), m.x + 2, m.z);
  const pos = { x: m.x, y: 0, z: m.z + 2.4 };
  S.resolveCircles(S.genMap(room.map), pos, 1.2);
  const pk = { id: room.pkseq++, k: 'mythic', x: r2(pos.x), z: r2(pos.z), on: true, at: 0, once: true };
  room.pk.push(pk);
  bcast(room, { t: 'pkadd', id: pk.id, k: pk.k, x: pk.x, z: pk.z });
}

/* --------------------------------------------------------------- AI quái */
function zombieThink(room, m, dt, t) {
  if (t >= m.until) { m.alive = false; m.deadAt = t; bcast(room, { t: 'mdead', id: m.id, by: 0, exp: 1 }); return; }
  let tg = null, bd = 45;
  for (const p of room.players.values()) {
    if (!p.alive || p.id === m.owner || (m.team >= 0 && p.team === m.team)) continue;
    const d = Math.hypot(p.x - m.x, p.z - m.z);
    if (invis(p, t) && d > 2.5) continue;
    if (d < bd) { bd = d; tg = p; }
  }
  let mx = 0, mz = 0;
  if (tg) {
    const want = Math.atan2(tg.x - m.x, tg.z - m.z);
    m.yaw += clamp(angDiff(want, m.yaw), -8 * dt, 8 * dt);
    if (bd > 1.25) { mx = Math.sin(want); mz = Math.cos(want); }
    if (bd < ZOMBIE.melee.range + 0.3 && t >= m.nextAtk && Math.abs(angDiff(want, m.yaw)) < 0.7 && Math.abs(tg.y - m.y) < 1.7) {
      m.nextAtk = t + 1000; m.lastAtkAt = t;
      bcast(room, { t: 'matk', id: m.id, w: 'fist' });
      room.actions.push({ at: t + 180, fn: () => { if (m.alive) meleeHit(room, m, m.yaw, ZOMBIE.melee, 'zombie'); } });
    }
  } else {
    const o = room.players.get(m.owner);
    if (o && o.alive && Math.hypot(o.x - m.x, o.z - m.z) > 4) { const a = Math.atan2(o.x - m.x, o.z - m.z); m.yaw = a; mx = Math.sin(a); mz = Math.cos(a); }
  }
  for (const o of room.mobs.values()) {
    if (o === m || !o.alive) continue;
    const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), min = m.rad + o.rad + 0.1;
    if (d < min && d > 1e-3) { mx += (dx / d) * 1.2; mz += (dz / d) * 1.2; }
  }
  const l = Math.hypot(mx, mz);
  if (l > 0.01) { m.x += (mx / l) * ZOMBIE.speed * dt; m.z += (mz / l) * ZOMBIE.speed * dt; }
  m.sp = l > 0.01 ? 0.75 : 0;
}

function bossThink(room, m, dt, t, map) {
  const B = BOSS, cdm = m.enraged ? 0.65 : 1;
  if (!m.enraged && m.hp < m.maxHp * 0.4) { m.enraged = true; bcast(room, { t: 'benrage', id: m.id }); }
  if (t < room.goAt) return;
  if (m.charge) {
    const c = m.charge;
    if (t < c.start) { m.sp = 0; return; }
    if (t < c.end) {
      const sx = Math.sin(c.yaw), sz = Math.cos(c.yaw);
      m.x += sx * B.charge.speed * dt; m.z += sz * B.charge.speed * dt; m.yaw = c.yaw; m.sp = 1.3;
      for (const tg of targets(room)) {
        if (tg === m || c.hit.has(tg.id) || tg.y > 2.6) continue;
        if (Math.hypot(tg.x - m.x, tg.z - m.z) < m.rad + (tg.rad || C.PLAYER_R) + 0.4) { c.hit.add(tg.id); damage(room, m, tg, B.charge.dmg, sx, sz, B.charge.knock, 'boss'); }
      }
      return;
    }
    m.charge = null;
  }
  if (t < m.busyUntil) { m.sp = 0; return; }
  let tg = null, bd = 1e9;
  const ag = m.aggro && room.players.get(m.aggro);
  if (ag && ag.alive && !invis(ag, t) && Math.hypot(ag.x - m.home.x, ag.z - m.home.z) < B.leash + 12) { tg = ag; bd = Math.hypot(ag.x - m.x, ag.z - m.z); }
  else {
    m.aggro = 0;
    for (const p of room.players.values()) {
      if (!p.alive) continue;
      const d = Math.hypot(p.x - m.x, p.z - m.z);
      if (invis(p, t) && d > 3) continue;
      if (Math.hypot(p.x - m.home.x, p.z - m.home.z) < 24 && d < bd) { bd = d; tg = p; }
    }
  }
  const spd = B.speed * (m.enraged ? 1.3 : 1);
  if (!tg) {
    const dh = Math.hypot(m.home.x - m.x, m.home.z - m.z);
    if (dh > 1.5) { const a = Math.atan2(m.home.x - m.x, m.home.z - m.z); m.yaw = a; m.x += Math.sin(a) * spd * dt; m.z += Math.cos(a) * spd * dt; m.sp = 0.7; }
    else m.sp = 0;
    if (t - m.lastHitAt > 5000) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.025 * dt);
    return;
  }
  const want = Math.atan2(tg.x - m.x, tg.z - m.z), df = angDiff(want, m.yaw);
  m.yaw += clamp(df, -(m.enraged ? 6 : 4) * dt, (m.enraged ? 6 : 4) * dt);
  m.sp = 0;
  if (t >= m.nextSlam && bd < 6) { // ĐẬP ĐẤT
    m.nextSlam = t + B.slam.cd * cdm; m.busyUntil = t + B.slam.warn + 350; m.nextAtk = Math.max(m.nextAtk, t + B.slam.warn + 400);
    bcast(room, { t: 'matk', id: m.id, w: 'demonhammer' });
    bcast(room, { t: 'bsk', id: m.id, k: 'slam', x: r2(m.x), z: r2(m.z), r: B.slam.r, d: B.slam.warn / 1000 });
    room.actions.push({ at: t + B.slam.warn, fn: () => { if (!m.alive) return; bcast(room, { t: 'boom', x: r2(m.x), y: 0, z: r2(m.z), r: B.slam.r, c: '#ff5a2a', g: 1 }); areaHit(room, m, m.x, 0.5, m.z, B.slam.r, B.slam.dmg, B.slam.knock, 'boss', { maxY: 1.0 }); } });
  } else if (t >= m.nextMeteor && bd < 24) { // MƯA THIÊN THẠCH
    m.nextMeteor = t + B.meteor.cd * cdm; m.busyUntil = t + 500;
    const pts = [];
    for (const p of room.players.values()) {
      if (!p.alive || invis(p, t) || Math.hypot(p.x - m.x, p.z - m.z) > 26) continue;
      pts.push([r2(p.x + (Math.random() - 0.5) * 2), r2(p.z + (Math.random() - 0.5) * 2)]);
    }
    while (pts.length < (m.enraged ? 10 : 7)) { const a = Math.random() * 6.28, rr = 3 + Math.random() * 11; pts.push([r2(m.x + Math.sin(a) * rr), r2(m.z + Math.cos(a) * rr)]); }
    bcast(room, { t: 'bsk', id: m.id, k: 'meteor', pts, r: B.meteor.r, d: B.meteor.warn / 1000 });
    room.actions.push({ at: t + B.meteor.warn, fn: () => { if (!m.alive) return; for (const [x, z] of pts) explode(room, m, x, 0.3, z, B.meteor.r, B.meteor.dmg, B.meteor.knock, 'boss', '#ff7a2a'); } });
  } else if (t >= m.nextCharge && bd > 7 && bd < 20 && !S.lineBlocked(map, m.x, m.z, tg.x, tg.z)) { // LAO TỚI
    m.nextCharge = t + B.charge.cd * cdm;
    m.yaw = want;
    m.charge = { yaw: want, start: t + B.charge.warn, end: t + B.charge.warn + B.charge.dur, hit: new Set() };
    bcast(room, { t: 'bsk', id: m.id, k: 'charge', x: r2(m.x), z: r2(m.z), yaw: r2(want), len: r2(B.charge.speed * B.charge.dur / 1000), d: B.charge.warn / 1000 });
  } else if (bd < B.melee.range + 0.3 && t >= m.nextAtk && Math.abs(df) < 0.5) { // BÚA
    m.nextAtk = t + (m.enraged ? 1000 : 1400); m.lastAtkAt = t;
    bcast(room, { t: 'matk', id: m.id, w: 'demonhammer' });
    room.actions.push({ at: t + 600, fn: () => { if (m.alive) meleeHit(room, m, m.yaw, B.melee, 'boss'); } });
  } else if (bd > 2.6) {
    m.x += Math.sin(want) * spd * dt; m.z += Math.cos(want) * spd * dt; m.sp = 0.75;
  }
}

function tickMobs(room, dt, t, map) {
  for (const [id, m] of room.mobs) {
    if (!m.alive) { if (m.kind === 'zombie' && t - (m.deadAt || t) > 3000) room.mobs.delete(id); continue; }
    m.x += m.kx * dt; m.z += m.kz * dt; const e = Math.exp(-dt * 6); m.kx *= e; m.kz *= e;
    if (m.kind === 'zombie') zombieThink(room, m, dt, t);
    else bossThink(room, m, dt, t, map);
    if (m.alive) S.resolveCircles(map, m, m.rad);
  }
}

function tickRoom(room, dt) {
  const t = now();
  if (room.state === 'ended' && t >= room.resetAt) return resetRoom(room);
  if (room.state !== 'playing' && room.state !== 'ended') return;
  const map = S.genMap(room.map);

  if (room.actions.length) {
    const due = [], rest = [];
    for (const a of room.actions) (t >= a.at ? due : rest).push(a);
    room.actions = rest;
    for (const a of due) executeAction(room, a);
  }

  // cục máu + rương vũ khí + rương chỉ số + rương thần thoại
  if (room.state === 'playing' && t >= room.goAt && room.pk) {
    for (const pk of room.pk) {
      if (!pk.on) { if (t >= pk.at) { pk.on = true; bcast(room, { t: 'pk', id: pk.id, on: 1 }); } continue; }
      for (const p of room.players.values()) {
        if (pk.k === 'chest') break; // rương vũ khí: phải bấm E (xem case 'pickup')
        if (!p.alive || Math.hypot(p.x - pk.x, p.z - pk.z) > 1.5 + (p.veh ? 0.8 : 0) || p.y > 1.8) continue;
        if (pk.k === 'hp') {
          if (p.hp >= p.maxHp) continue;
          p.hp = Math.min(p.maxHp, p.hp + 35); pk.on = false; pk.at = t + 25000;
          bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, hp: p.hp, h: 35 });
        } else if (pk.k === 'mythic') {
          pk.on = false; pk.at = pk.once ? Infinity : t + 90000;
          bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 2 });
          giveSkill(room, p);
        } else if (pk.k === 'item') {
          pk.on = false; pk.at = t + 40000;
          bcast(room, { t: 'pk', id: pk.id, on: 0, by: p.id, chest: 3 });
          giveStat(room, p);
        }
        break;
      }
    }
  }

  if (room.state === 'playing' && t >= room.goAt) for (const p of room.players.values()) if (p.bot && p.alive) botThink(room, p, dt, map);
  if (room.state === 'playing') tickMobs(room, dt, t, map);

  for (const p of room.players.values()) {
    if (!p.alive) continue;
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
        for (const c of map.cols) if (pr.y < c.h && Math.abs(pr.x - c.x) < c.r && Math.abs(pr.z - c.z) < c.r && Math.hypot(pr.x - c.x, pr.z - c.z) < c.r) { removed = true; break; }
        if (removed) break;
        for (const tg of tl) {
          if (!tg.alive || friendly(own, tg)) continue;
          if (Math.hypot(tg.x - pr.x, tg.z - pr.z) < (tg.rad || C.PLAYER_R) + pr.r * 0.5 + (tg.veh ? 0.4 : 0) && pr.y > tg.y - 0.1 && pr.y < tg.y + (tg.h || C.PLAYER_H) + (tg.veh ? 0.8 : 0.1)) {
            removed = true; hitTg = tg; break;
          }
        }
      }
      if (removed) {
        bcast(room, { t: 'projx', id: pr.id, x: r2(pr.x), y: r2(pr.y), z: r2(pr.z), hit: hitTg || pr.aoe ? 1 : 0 });
        if (pr.aoe) explode(room, own, pr.x, pr.y, pr.z, pr.aoe, pr.dmg, pr.knock, pr.wk, pr.k === 'fireball' ? '#ff7a2a' : '');
        else if (hitTg) { const d = Math.hypot(pr.vx, pr.vz) || 1; damage(room, own, hitTg, pr.dmg, pr.vx / d, pr.vz / d, pr.knock, pr.wk); }
      } else keep.push(pr);
    }
    room.projs = keep;
  }
}

/* ------------------------------------------------------------------ Bot */
function botThink(room, b, dt, map) {
  const t = now();
  const ai = b.ai;
  let tg = null, score = 1e9;
  for (const p of targets(room)) {
    if (friendly(b, p)) continue;
    let d = Math.hypot(p.x - b.x, p.z - b.z);
    if (invis(p, t) && d > 2.5) continue;
    if (p.kind === 'boss') { if (d > 9 && p.aggro !== b.id) continue; d += 3; }
    if (d < score) { score = d; tg = p; }
  }
  if (!tg) for (const m of room.mobs.values()) if (m.kind === 'boss' && m.alive) tg = m;
  const ws = b.profile.weapons;
  if (ws[b.slot] === 'fist' && ws[1 - b.slot] !== 'fist') b.slot = 1 - b.slot;
  else if (ws[1 - b.slot] !== 'fist' && Math.random() < dt * 0.12) b.slot = 1 - b.slot;
  const wk = ws[b.slot], w = WEAPONS[wk];
  const unarmed = ws[0] === 'fist' || ws[1] === 'fist';
  const bd = tg ? Math.hypot(tg.x - b.x, tg.z - b.z) : 1e9;
  const want = tg ? Math.atan2(tg.x - b.x, tg.z - b.z) : b.yaw;
  const df = angDiff(want, b.yaw);
  b.yaw += clamp(df, -6 * dt, 6 * dt);
  const tr = tg ? (tg.rad || C.PLAYER_R) - C.PLAYER_R : 0;
  const ideal = w.type === 'melee' ? Math.max(1.3, w.range * 0.7) + tr : 10;
  let goal = null;
  const nearest = (list, maxD) => { let g = null, bdd = maxD; for (const o of list) { const dd = Math.hypot(o.x - b.x, o.z - b.z); if (dd < bdd) { bdd = dd; g = o; } } return g; };
  if (b.hp < b.maxHp * 0.7) goal = nearest(room.pk.filter((pk) => pk.k === 'hp' && pk.on), 32);
  if (!goal && unarmed && bd > 5) goal = nearest([...room.pk.filter((pk) => pk.k === 'chest' && pk.on), ...room.drops.values()], 60);
  if (!goal && !b.skills[1] && bd > 10) goal = nearest(room.pk.filter((pk) => pk.k === 'mythic' && pk.on), 35);
  if (!goal && bd > 12) goal = nearest(room.pk.filter((pk) => pk.k === 'item' && pk.on), 25);
  if (!goal && !tg) goal = nearest(room.pk.filter((pk) => pk.on && pk.k !== 'hp'), 200);
  if (unarmed && room.drops.size) pickupDrop(room, b, 1.6);
  if (unarmed) { const ch = nearestChest(room, b, 1.6); if (ch) openChest(room, b, ch.pk); }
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
  const speed = 4.4 * (1 + b.st.spd) * (blocking ? 0.5 : 1) * (b.speedUntil > t ? 1.8 : 1);
  if (l > 0.01) { b.x += (mx / l) * speed * dt; b.z += (mz / l) * speed * dt; }
  if (b.y > 0 || b.vy > 0) { b.vy -= 24 * dt; b.y += b.vy * dt; const gy = S.groundAt(map, b.x, b.z, b.y); if (b.y <= gy) { b.y = gy; b.vy = 0; } }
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
    else if (k === 'speed') use = bd > 12 || b.hp < 35;
    else if (k === 'blink') use = bd > 10 && bd < 30 && Math.abs(df) < 0.3;
    else if (k === 'jump') use = bd < 4 && Math.random() < dt * 2;
    else if (k === 'god') use = b.hp < b.maxHp * 0.5 && bd < 12;
    if (use) { useSkill(room, b, { y: b.yaw }, sl); break; }
  }
  const reach = w.type === 'melee' ? w.range + 0.2 + tr : Math.min(30, w.range);
  if (t >= ai.react && !(b.flags & C.F_BLOCK) && bd < reach && Math.abs(df) < 0.35) {
    doAttack(room, b, b.slot, b.yaw);
    ai.react = t + 150 + Math.random() * 450;
  }
}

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
